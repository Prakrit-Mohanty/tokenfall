// Self-test for the route the player follows round the offices (route.js). Run: node js/game/route-tests.js
const assert = require('assert');
const { test, done } = require('../test-kit.js');
const R = require('./route.js');

const win = (game, extra = {}) => ({ game, phase: 'end', completed: true, stars: 2, ...extra });

test('the route runs Crescent Bay, ABZ, Bengaluru, then Pleasanton', () => {
  assert.deepStrictEqual(R.STOPS.map((s) => s.id), ['crescent', 'abz', 'blr', 'us']);
});

test('each office stamps on the minigame placed there: Carrom at Crescent Bay, the Glass Bridge at ABZ, Token Tower at Bengaluru', () => {
  assert.deepStrictEqual(R.STOPS.map((s) => [s.id, s.game, s.gameName]), [
    ['crescent', 'carrom', 'Carrom'], ['abz', 'bridge', 'The Glass Bridge'], ['blr', 'jenga', 'Token Tower'], ['us', null, null]]);
});

test('each stop names the place its game is in (or, with no game yet, the office itself), so the map can lead there', () => {
  assert.deepStrictEqual(R.STOPS.map((s) => [s.id, s.zone]), [['crescent', 'lab'], ['abz', 'abz'], ['blr', 'blr'], ['us', 'us']]);
});

test('with the placed games, winning them in order walks the route on to Pleasanton', () => {
  assert.strictEqual(R.progress(['carrom']).next.id, 'abz');
  assert.strictEqual(R.progress(['carrom', 'bridge']).next.id, 'blr');
  assert.strictEqual(R.progress(['carrom', 'bridge', 'jenga']).next.id, 'us');
});

test('only a finished run with at least one star counts as a win', () => {
  assert.strictEqual(R.isWin(win('carrom')), true);
  assert.strictEqual(R.isWin(win('carrom', { stars: 1 })), true);
  assert.strictEqual(R.isWin(win('carrom', { stars: null })), true, 'a game without stars counts once finished');
  assert.strictEqual(R.isWin(win('carrom', { stars: 0 })), false, 'finishing with no stars is not a win');
  assert.strictEqual(R.isWin(win('carrom', { completed: false })), false, 'quitting is not a win');
  assert.strictEqual(R.isWin({ game: 'carrom', phase: 'start', completed: false, stars: null }), false);
  assert.strictEqual(R.isWin({ game: 'carrom', phase: 'answer', correct: true }), false);
  for (const bad of [null, undefined, {}, { phase: 'end', completed: true }]) assert.strictEqual(R.isWin(bad), false, JSON.stringify(bad));
});

test('a new player is at the first stop with nothing stamped', () => {
  const p = R.progress([]);
  assert.strictEqual(p.done, 0);
  assert.strictEqual(p.next.id, 'crescent');
});

test('winning the first stop\'s game stamps it and opens the next', () => {
  const p = R.progress(['carrom']);
  assert.strictEqual(p.done, 1);
  assert.strictEqual(p.next.id, 'abz');
});

const PLACED = R.STOPS.map((s, i) => ({ ...s, game: `g${i}` }));

test('a stop only counts once every stop before it is stamped: winning later games first does not skip ahead', () => {
  assert.strictEqual(R.progressOf(PLACED, ['g1', 'g2', 'g3']).done, 0);
  assert.strictEqual(R.progressOf(PLACED, ['g0', 'g2', 'g3']).done, 1);
  assert.strictEqual(R.progressOf(PLACED, ['g3', 'g0', 'g1']).done, 2, 'the order they were won in does not matter');
});

test('a stop whose minigame is not placed yet holds the route there, whatever else is won', () => {
  const stops = PLACED.map((s, i) => (i === 1 ? { ...s, game: null } : s));
  const p = R.progressOf(stops, ['g0', 'g2', 'g3', 'null']);
  assert.strictEqual(p.done, 1);
  assert.strictEqual(p.next.id, 'abz');
  assert.strictEqual(R.progressOf(stops, ['g0', null, undefined]).done, 1, 'a stray empty value never stamps a stop with no game');
});

test('when every stop is stamped the route is complete and there is no next stop', () => {
  const p = R.progressOf(PLACED, ['g0', 'g1', 'g2', 'g3']);
  assert.strictEqual(p.done, 4);
  assert.strictEqual(p.next, null);
});

test('each stop is done, next or locked', () => {
  assert.deepStrictEqual([0, 1, 2, 3].map((i) => R.statusOf(i, 1)), ['done', 'next', 'locked', 'locked']);
  assert.deepStrictEqual([0, 1, 2, 3].map((i) => R.statusOf(i, 4)), ['done', 'done', 'done', 'done']);
});

test('recording a win adds the game once and never changes the list it was given', () => {
  const before = ['carrom'];
  assert.deepStrictEqual(R.addWin(before, 'jenga'), ['carrom', 'jenga']);
  assert.deepStrictEqual(R.addWin(before, 'carrom'), ['carrom']);
  assert.deepStrictEqual(before, ['carrom']);
});

test('saved wins load back; anything broken or tampered loads as no wins, never a crash', () => {
  assert.deepStrictEqual(R.loadWon('["carrom","jenga"]'), ['carrom', 'jenga']);
  for (const raw of [null, undefined, '', 'nope', '{}', '42', 'null', '[1,2]', '[null]']) assert.deepStrictEqual(R.loadWon(raw), [], String(raw));
  assert.deepStrictEqual(R.loadWon('["carrom",3,"carrom",""]'), ['carrom']);
});

done();
