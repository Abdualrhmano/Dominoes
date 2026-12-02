// js/ui.js
export default class UI {
  constructor() {
    this.root = document.getElementById('app');
    this.trainWrap = document.getElementById('train-wrap');
    this.playerHandEl = document.getElementById('player-hand');
    this.boneyardCountEl = document.getElementById('boneyard-count');
    this.playerScoreEl = document.getElementById('player-score');
    this.aiScoreEl = document.getElementById('ai-score');
    this.roundNumberEl = document.getElementById('round-number');
    this.statusEl = document.getElementById('status');
    this.liveAnnouncer = document.getElementById('live-announcer');
    this.boneStack = document.getElementById('bone-stack');
    this.drawBtn = document.getElementById('draw-btn');
    this.endTurnBtn = document.getElementById('end-turn-btn');
    this.hintLeft = document.getElementById('hint-left');
    this.hintRight = document.getElementById('hint-right');
    this.sideChoiceEl = null;
    this.aiBacksEl = document.getElementById('ai-hand-backs');
    this.aiCountEl = document.getElementById('ai-count');
    this.endLeftEl = document.getElementById('end-left');
    this.endRightEl = document.getElementById('end-right');
    this.playerProgressEl = document.getElementById('player-progress');
    this.aiProgressEl = document.getElementById('ai-progress');
    this.soundBtn = document.getElementById('sound-btn');
    this.soundOn = true;
    this.lastTrainLength = 0;
    this.onHint = null;
    this.onToggleSound = null;

    this.onTileClick = null;
    this.onDraw = null;
    this.onEndTurn = null;
    this.onResetMatch = null;
    this.onAIModeChange = null;

    this._bindControls();
  }

  _bindControls() {
    const drawBtn = document.getElementById('draw-btn');
    const endBtn = document.getElementById('end-turn-btn');
    const resetMatch = document.getElementById('reset-match');
    const aiMode = document.getElementById('ai-mode');
    const boneStack = this.boneStack;

    if (drawBtn) drawBtn.addEventListener('click', () => this.onDraw && this.onDraw());
    if (endBtn) endBtn.addEventListener('click', () => this.onEndTurn && this.onEndTurn());
    if (resetMatch) resetMatch.addEventListener('click', () => this.onResetMatch && this.onResetMatch());
    if (aiMode) aiMode.addEventListener('change', (e) => this.onAIModeChange && this.onAIModeChange(e.target.value));
    if (boneStack) boneStack.addEventListener('click', () => this.onDraw && this.onDraw());
    const hintBtn = document.getElementById('hint-btn');
    if (hintBtn) hintBtn.addEventListener('click', () => this.onHint && this.onHint());
    if (this.soundBtn) this.soundBtn.addEventListener('click', () => this.onToggleSound && this.onToggleSound());
  }

  setAIMode(mode) {
    const sel = document.getElementById('ai-mode');
    if (sel) sel.value = mode;
    const selLanding = document.getElementById('ai-mode-landing');
    if (selLanding) selLanding.value = mode;
  }

  updateScoreboard(scores = { player: 0, ai: 0 }, round = 1) {
    if (this.playerScoreEl) this.playerScoreEl.textContent = String(scores.player || 0);
    if (this.aiScoreEl) this.aiScoreEl.textContent = String(scores.ai || 0);
    if (this.roundNumberEl) this.roundNumberEl.textContent = String(round || 1);
    if (this.playerProgressEl) this.playerProgressEl.style.width = `${Math.min(100, ((scores.player || 0) / 101) * 100)}%`;
    if (this.aiProgressEl) this.aiProgressEl.style.width = `${Math.min(100, ((scores.ai || 0) / 101) * 100)}%`;
  }

  renderOpponent(count = 0) {
    if (this.aiBacksEl) {
      this.aiBacksEl.innerHTML = '';
      for (let i = 0; i < count; i++) {
        const back = document.createElement('span');
        back.className = 'ai-back';
        this.aiBacksEl.appendChild(back);
      }
    }
    if (this.aiCountEl) this.aiCountEl.textContent = `${count} قطعة`;
  }

  highlightHint(tileId) {
    if (!this.playerHandEl) return;
    this.playerHandEl.querySelectorAll('.tile').forEach(el => {
      el.classList.toggle('hint', el.getAttribute('data-id') === tileId);
    });
  }

  toggleSound() {
    this.soundOn = !this.soundOn;
    if (this.soundBtn) this.soundBtn.textContent = this.soundOn ? 'الصوت: يعمل' : 'الصوت: صامت';
    return this.soundOn;
  }

  _playClick() {
    if (!this.soundOn) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = this._audioCtx || (this._audioCtx = new AudioCtx());
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 660;
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + 0.1);
    } catch (e) {}
  }

  updateBoneyardCount(count = 0) {
    if (this.boneyardCountEl) this.boneyardCountEl.textContent = String(count);
  }

  updateStatus(text = '') {
    if (this.statusEl) this.statusEl.textContent = text;
  }

  announce(text = '') {
    if (this.liveAnnouncer) {
      this.liveAnnouncer.textContent = text;
      // briefly clear to allow repeated announcements
      setTimeout(() => { this.liveAnnouncer.textContent = ''; }, 1200);
    }
  }

  showTooltip(text) {
    // simple ephemeral tooltip using status area
    const prev = this.statusEl && this.statusEl.textContent;
    this.updateStatus(text);
    setTimeout(() => { this.updateStatus(prev || ''); }, 2500);
  }

  renderAll(state, playableIds = []) {
    this.renderTrain(state.train || []);
    this.renderHand(state.hands ? state.hands.player : [], playableIds);
    this.updateBoneyardCount(state.boneyard ? state.boneyard.length : (state.boneyardCount || 0));
    this.updateScoreboard(state.scores || { player: 0, ai: 0 }, state.round || 1);
    this.renderOpponent(state.hands && state.hands.ai ? state.hands.ai.length : 0);
  }

  renderTrain(train = []) {
    if (!this.trainWrap) return;
    this.trainWrap.innerHTML = '';
    for (let i = 0; i < train.length; i++) {
      const t = train[i];
      const el = this._createTileElement(t, false);
      el.classList.add('placed');
      this.trainWrap.appendChild(el);
    }
    if (this.endLeftEl) this.endLeftEl.textContent = train.length ? String(train[0].a) : '—';
    if (this.endRightEl) this.endRightEl.textContent = train.length ? String(train[train.length - 1].b) : '—';
    if (train.length > this.lastTrainLength) this._playClick();
    this.lastTrainLength = train.length;
    // scroll to end
    this.scrollTrainToEnd('right');
  }

  renderHand(hand = [], playableIds = []) {
    if (!this.playerHandEl) return;
    this.playerHandEl.innerHTML = '';
    const playable = new Set(playableIds);
    for (const tile of hand) {
      const el = this._createTileElement(tile, true);
      const isPlayable = playable.has(tile.id);
      el.classList.toggle('playable', isPlayable);
      el.classList.toggle('not-playable', !isPlayable);
      el.setAttribute('aria-disabled', isPlayable ? 'false' : 'true');
      el.title = isPlayable ? 'قطعة قابلة للعب' : 'لا تطابق طرفي السلسلة الآن';
      el.tabIndex = isPlayable ? 0 : -1;
      el.addEventListener('click', () => this.onTileClick && this.onTileClick(tile));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.onTileClick && this.onTileClick(tile);
        }
      });
      this.playerHandEl.appendChild(el);
    }
  }

  updateControls({ canDraw = false, canPass = false, isPlayerTurn = false, playableCount = 0 } = {}) {
    if (this.drawBtn) {
      this.drawBtn.disabled = !canDraw;
      this.drawBtn.textContent = canDraw ? 'سحب' : 'السحب غير متاح';
    }
    if (this.endTurnBtn) {
      this.endTurnBtn.disabled = !canPass;
      this.endTurnBtn.textContent = canPass ? 'تمرير الدور' : (playableCount > 0 ? 'العب قطعة أولاً' : 'إنهاء الدور');
    }
    if (this.boneStack) {
      this.boneStack.setAttribute('aria-disabled', canDraw ? 'false' : 'true');
      this.boneStack.classList.toggle('disabled', !canDraw);
    }
    if (!isPlayerTurn) this.hideSideChoice();
  }

  showSideChoice(tile, sides, onChoose) {
    this.hideSideChoice();
    const board = document.querySelector('.board');
    if (!board) return;
    if (this.hintLeft) this.hintLeft.classList.toggle('show', sides.includes('left'));
    if (this.hintRight) this.hintRight.classList.toggle('show', sides.includes('right'));
    const box = document.createElement('div');
    box.className = 'side-choice';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'اختر طرف اللعب');
    const label = document.createElement('span');
    label.textContent = `العب ${tile.id} على أي طرف؟`;
    box.appendChild(label);
    for (const side of sides) {
      const btn = document.createElement('button');
      btn.className = 'btn primary';
      btn.textContent = side === 'left' ? 'يسار' : 'يمين';
      btn.addEventListener('click', () => {
        this.hideSideChoice();
        onChoose && onChoose(side);
      });
      box.appendChild(btn);
    }
    const cancel = document.createElement('button');
    cancel.className = 'btn';
    cancel.textContent = 'إلغاء';
    cancel.addEventListener('click', () => this.hideSideChoice());
    box.appendChild(cancel);
    board.appendChild(box);
    this.sideChoiceEl = box;
  }

  hideSideChoice() {
    if (this.sideChoiceEl) this.sideChoiceEl.remove();
    this.sideChoiceEl = null;
    this.aiBacksEl = document.getElementById('ai-hand-backs');
    this.aiCountEl = document.getElementById('ai-count');
    this.endLeftEl = document.getElementById('end-left');
    this.endRightEl = document.getElementById('end-right');
    this.playerProgressEl = document.getElementById('player-progress');
    this.aiProgressEl = document.getElementById('ai-progress');
    this.soundBtn = document.getElementById('sound-btn');
    this.soundOn = true;
    this.lastTrainLength = 0;
    this.onHint = null;
    this.onToggleSound = null;
    if (this.hintLeft) this.hintLeft.classList.remove('show');
    if (this.hintRight) this.hintRight.classList.remove('show');
  }

  _createTileElement(tile, interactive = false) {
    const wrapper = document.createElement('div');
    wrapper.className = tile.a === tile.b ? 'tile double' : 'tile';
    wrapper.setAttribute('data-id', tile.id || `${tile.a}-${tile.b}`);
    wrapper.setAttribute('role', interactive ? 'button' : 'img');
    wrapper.setAttribute('aria-label', `قطعة ${tile.a} و ${tile.b}`);

    const left = document.createElement('div');
    left.className = 'half';
    const divider = document.createElement('div');
    divider.className = 'divider';
    const right = document.createElement('div');
    right.className = 'half';

    // render pips for left half and right half
    this._renderPips(left, tile.a);
    this._renderPips(right, tile.b);

    wrapper.appendChild(left);
    wrapper.appendChild(divider);
    wrapper.appendChild(right);

    return wrapper;
  }

  _renderPips(container, value) {
    container.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'pip-grid';
    const show = new Set(this._pipIndicesForValue(value));
    for (let i = 0; i < 9; i++) {
      const dot = document.createElement('div');
      dot.className = `pip pip-v${value}` + (show.has(i) ? ' on' : '');
      grid.appendChild(dot);
    }
    container.appendChild(grid);
  }

  _pipIndicesForValue(v) {
    // 3x3 layout: 0 1 2 / 3 4 5 / 6 7 8
    switch (v) {
      case 0: return [];
      case 1: return [4];
      case 2: return [0, 8];
      case 3: return [0, 4, 8];
      case 4: return [0, 2, 6, 8];
      case 5: return [0, 2, 4, 6, 8];
      case 6: return [0, 2, 3, 5, 6, 8];
      default: return [];
    }
  }

  scrollTrainToEnd(side = 'right') {
    if (!this.trainWrap) return;
    if (side === 'right') {
      this.trainWrap.scrollLeft = this.trainWrap.scrollWidth;
    } else {
      this.trainWrap.scrollLeft = 0;
    }
  }

  showRoundModal(winner, points, reason, scores) {
    const modalRoot = document.getElementById('modal-root');
    if (!modalRoot) return;
    modalRoot.innerHTML = '';

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    const modal = document.createElement('div');
    modal.className = 'modal';

    const title = document.createElement('h2');
    title.textContent = winner ? (winner === 'player' ? 'فاز اللاعب' : 'فازت وردتي') : 'تعادل';
    const body = document.createElement('p');
    body.textContent = winner ? `النقاط: ${points}` : 'الجولة انتهت بالتعادل';
    const scoreSummary = document.createElement('div');
    scoreSummary.className = 'muted';
    scoreSummary.textContent = `النتيجة الآن — لاعب: ${scores.player} — وردتي: ${scores.ai}`;

    const actions = document.createElement('div');
    actions.style.marginTop = '12px';
    const nextBtn = document.createElement('button');
    nextBtn.className = 'btn primary';
    nextBtn.textContent = 'الجولة التالية';
    nextBtn.addEventListener('click', () => {
      modalRoot.innerHTML = '';
      modalRoot.setAttribute('aria-hidden', 'true');
      document.dispatchEvent(new Event('nextRound'));
    });

    const matchBtn = document.createElement('button');
    matchBtn.className = 'btn';
    matchBtn.textContent = 'إعادة المباراة';
    matchBtn.addEventListener('click', () => {
      modalRoot.innerHTML = '';
      modalRoot.setAttribute('aria-hidden', 'true');
      document.dispatchEvent(new Event('playAgain'));
    });

    actions.appendChild(nextBtn);
    actions.appendChild(matchBtn);

    modal.appendChild(title);
    modal.appendChild(body);
    modal.appendChild(scoreSummary);
    modal.appendChild(actions);
    backdrop.appendChild(modal);
    modalRoot.appendChild(backdrop);
    modalRoot.setAttribute('aria-hidden', 'false');
  }

  showMatchVictory(champion, scores) {
    const modalRoot = document.getElementById('modal-root');
    if (!modalRoot) return;
    modalRoot.innerHTML = '';

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    const modal = document.createElement('div');
    modal.className = 'modal';

    const title = document.createElement('h2');
    title.textContent = champion === 'player' ? 'مبروك — فزت بالمباراة' : 'وردتي فازت بالمباراة';
    const body = document.createElement('p');
    body.textContent = `النتيجة النهائية — لاعب: ${scores.player} — وردتي: ${scores.ai}`;

    const actions = document.createElement('div');
    actions.style.marginTop = '12px';
    const playAgain = document.createElement('button');
    playAgain.className = 'btn primary';
    playAgain.textContent = 'العب مرة أخرى';
    playAgain.addEventListener('click', () => {
      modalRoot.innerHTML = '';
      modalRoot.setAttribute('aria-hidden', 'true');
      document.dispatchEvent(new Event('playAgain'));
    });

    actions.appendChild(playAgain);

    modal.appendChild(title);
    modal.appendChild(body);
    modal.appendChild(actions);
    backdrop.appendChild(modal);
    modalRoot.appendChild(backdrop);
    modalRoot.setAttribute('aria-hidden', 'false');

    // confetti (simple)
    this._fireConfetti();
  }

  _fireConfetti() {
    const canvas = document.getElementById('confetti');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.style.display = 'block';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const particles = [];
    for (let i = 0; i < 80; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: -Math.random() * 200,
        vx: (Math.random() - 0.5) * 6,
        vy: 2 + Math.random() * 4,
        size: 6 + Math.random() * 8,
        color: ['#ffd166','#00a6c7','#ff6b6b','#8ce99a'][Math.floor(Math.random()*4)],
        rot: Math.random() * Math.PI * 2
      });
    }
    let t = 0;
    const loop = () => {
      t++;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += 0.1;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size/2, -p.size/2, p.size, p.size);
        ctx.restore();
      }
      if (t < 120) requestAnimationFrame(loop);
      else {
        ctx.clearRect(0,0,canvas.width,canvas.height);
        canvas.style.display = 'none';
      }
    };
    loop();
  }
  }
