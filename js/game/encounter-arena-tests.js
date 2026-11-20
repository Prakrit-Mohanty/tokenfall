// Self-test for the battle arena's rules (the scene itself needs a browser). Run: node js/game/encounter-arena-tests.js
const assert = require('assert');
const { test, done } = require('../test-kit.js');
const A = require('./encounter-arena.js');

const IDLE = { start: 8, frames: 4 };

test('the colleague\'s idle frame steps every FRAME_MS and loops', () => {
  assert.strictEqual(A.frameAt(0, IDLE), 8);
  assert.strictEqual(A.frameAt(A.FRAME_MS * 1.5, IDLE), 9);
  assert.strictEqual(A.frameAt(A.FRAME_MS * 4, IDLE), 8);
});

test('a frame time from before the arena opened (the first frame can carry an earlier timestamp) shows the first frame, never a missing one', () => {
  for (const ms of [-1, -16, -A.FRAME_MS * 3]) assert.strictEqual(A.frameAt(ms, IDLE), 8, String(ms));
});

test('frames follow the art\'s own durations when the sprite data gives them', () => {
  const anim = { start: 0, frames: 3, durations: [100, 300, 50] };
  assert.deepStrictEqual([0, 99, 100, 399, 400, 449, 450].map((ms) => A.frameAt(ms, anim)), [0, 0, 1, 1, 2, 2, 0]);
});

test('a single-frame idle always shows that frame', () => {
  for (const ms of [0, 500, 99999]) assert.strictEqual(A.frameAt(ms, { start: 0, frames: 1 }), 0);
});

test('a colleague is drawn with the sprite sheet their character uses', () => {
  const CHARS = { aditya: { rects: ['a'] }, riya: { rects: ['r'] } };
  assert.strictEqual(A.lookFor({ rects: CHARS.riya.rects }, CHARS), 'riya');
});

test('a colleague who is not in the world (or uses an unknown sheet) falls back to a default sheet that exists', () => {
  const CHARS = { aditya: { rects: [] }, sudhanshu: { rects: [] } };
  assert.strictEqual(A.lookFor(undefined, CHARS), A.FALLBACK_LOOK);
  assert.strictEqual(A.lookFor({ rects: ['other'] }, CHARS), A.FALLBACK_LOOK);
  assert(A.FALLBACK_LOOK in CHARS);
});

test('pop-in: starts nearly invisible (never exactly 0, which three.js cannot invert), overshoots, lands on 1', () => {
  assert(A.pop(0) > 0 && A.pop(0) < .01);
  assert(A.pop(-1) === A.pop(0));
  assert.strictEqual(A.pop(1), 1);
  assert.strictEqual(A.pop(2), 1);
  assert(Math.max(...[.6, .7, .8, .9].map(A.pop)) > 1, 'overshoots before settling');
});

test('the glitch stands behind TOKEN-1, on the other side of the arena', () => {
  assert(A.PLACES.foe[2] < A.PLACES.me[2], 'further from the camera');
  assert(A.PLACES.foe[0] > 0 && A.PLACES.me[0] < 0, 'right and left');
});

done();
