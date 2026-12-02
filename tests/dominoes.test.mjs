import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {}
};

const { default: GameEngine } = await import('../js/engine.js');
const { default: Tile } = await import('../js/tile.js');

class FakeUI {
  constructor() { this.announcements = []; }
  updateScoreboard() {}
  renderAll() {}
  renderTrain() {}
  renderHand() {}
  updateBoneyardCount() {}
  updateStatus() {}
  updateControls() {}
  announce(text) { this.announcements.push(text); }
  showTooltip() {}
  scrollTrainToEnd() {}
  showRoundModal() {}
  showMatchVictory() {}
}

function makeEngine() {
  const ui = new FakeUI();
  const engine = new GameEngine(ui, { targetScore: 101 });
  engine.scheduleAI = () => {};
  engine.motion.snapMs = 0;
  return { engine, ui };
}

function setupTrain(engine) {
  engine.state.train = [new Tile(2, 5)];
  engine.state.roundFirstMove = false;
  engine.state.highestDouble = null;
  engine.state.boneyard = [new Tile(4, 4)];
  engine.sm.phase = 'playing';
}

test('left-only tile is placed on the left even if right was requested', async () => {
  const { engine } = makeEngine();
  setupTrain(engine);
  const tile = new Tile(3, 2);
  engine.state.hands.player = [tile, new Tile(0, 0)];
  engine.state.hands.ai = [new Tile(0, 1)];
  engine.sm.turn = 'player';

  assert.deepEqual(engine.getValidSides(tile, 'player'), ['left']);
  assert.equal(await engine.placeTile(tile, 'player', 'right'), true);
  assert.equal(engine.state.train.length, 2);
  assert.equal(engine.state.train[0].b, engine.state.train[1].a);
});

test('AI plain-object move resolves to the real hand tile', async () => {
  const { engine } = makeEngine();
  setupTrain(engine);
  engine.state.hands.ai = [new Tile(5, 6)];
  engine.state.hands.player = [new Tile(0, 1)];
  engine.sm.turn = 'ai';

  assert.equal(await engine.placeTile({ a: 5, b: 6, id: '5-6' }, 'ai', 'right'), true);
  assert.equal(engine.state.hands.ai.length, 0);
  assert.equal(engine.state.train.length, 2);
  assert.equal(engine.state.train[0].b, engine.state.train[1].a);
});

test('player cannot end turn with a playable tile or while drawing is required', () => {
  const { engine } = makeEngine();
  setupTrain(engine);
  engine.sm.turn = 'player';
  engine.state.hands.ai = [new Tile(5, 6)];

  engine.state.hands.player = [new Tile(5, 6)];
  assert.equal(engine.endPlayerTurn(), false);
  assert.equal(engine.sm.turn, 'player');

  engine.state.hands.player = [new Tile(0, 1)];
  assert.equal(engine.endPlayerTurn(), false);
  assert.equal(engine.sm.turn, 'player');

  engine.state.boneyard = [];
  assert.equal(engine.endPlayerTurn(), true);
  assert.equal(engine.sm.turn, 'ai');
});

test('hint chooses a playable tile', () => {
  const { engine } = makeEngine();
  setupTrain(engine);
  engine.sm.turn = 'player';
  engine.state.hands.player = [new Tile(0, 1), new Tile(5, 6), new Tile(2, 2)];
  const hint = engine.getHintTile();
  assert.ok(hint);
  assert.ok(engine.isTilePlayable(hint, 'player'));
});
