// Self-test for TOKEN-1's body plan. Run: node js/game/token1-body-tests.js
const assert = require('assert');
const { test, done } = require('../test-kit.js');
const B = require('./token1-body.js');

const BOB_MAX = .18;

const worldY = (p) => B.PIVOTS[p.group][1] + p.at[1];
const HALF_HEIGHT = { sphere: (p) => p.r, cylinder: (p) => p.h / 2, rounded: (p) => p.size[1] / 2 + B.BEVEL * p.r };
const halfHeight = (p) => HALF_HEIGHT[p.shape](p);

test('every part a body plan needs is there: torso, head, two arms, the blinking tip', () => {
  const names = B.PARTS.map((p) => p.name);
  for (const n of ['torso', 'head', 'screen', 'tip']) assert(names.includes(n), n);
  assert.strictEqual(B.PARTS.filter((p) => p.group === 'armL').length, 1);
  assert.strictEqual(B.PARTS.filter((p) => p.group === 'armR').length, 1);
  assert.strictEqual(B.PARTS.filter((p) => p.name === 'tip').length, 1);
});

test('every rounded part can be rounded: its corner radius fits inside its face', () => {
  for (const p of B.PARTS.filter((q) => q.shape === 'rounded')) assert(p.r > 0 && p.r <= Math.min(p.size[0], p.size[1]) / 2, `${p.name}: r ${p.r} vs ${p.size}`);
});

test('the face reads: two eyes and a smile on the screen, in front of it', () => {
  const screen = B.PARTS.find((p) => p.name === 'screen'), front = screen.at[2] + screen.size[2] / 2;
  const face = B.PARTS.filter((p) => p.name === 'eye' || p.name === 'smile');
  assert.strictEqual(face.length, 3);
  for (const p of face) assert(p.group === 'head' && p.at[2] >= front, `${p.name} at z ${p.at[2]} vs screen front ${front}`);
});

test('the top of TOKEN-1 stays under the speech bubble, even at the top of his hover', () => {
  const top = Math.max(...B.PARTS.map((p) => worldY(p) + halfHeight(p))) + BOB_MAX;
  assert(top < B.HEAD, `top ${top.toFixed(3)} vs speech bubble ${B.HEAD}`);
});

test('in the lobby he is drawn a bit smaller than his built size (the battles keep their own framing)', () => {
  assert(B.LOBBY_SCALE > .6 && B.LOBBY_SCALE < 1, String(B.LOBBY_SCALE));
});

test('his feet hover just above the ground, never through it', () => {
  const feet = B.PARTS.filter((p) => p.name === 'foot');
  assert.strictEqual(feet.length, 2);
  for (const f of feet) { const bottom = worldY(f) - halfHeight(f); assert(bottom > 0 && bottom < .2, `foot bottom ${bottom}`); }
});

test('arms hang from the shoulders, inside the torso\'s height, one each side', () => {
  const torso = B.PARTS.find((p) => p.name === 'torso'), top = worldY(torso) + torso.size[1] / 2, bottom = worldY(torso) - torso.size[1] / 2;
  for (const g of ['armL', 'armR']) { const y = B.PIVOTS[g][1]; assert(y > bottom && y <= top + .01, `${g} shoulder ${y}`); }
  assert(B.PIVOTS.armL[0] < 0 && B.PIVOTS.armR[0] > 0);
});

test('every part uses a material the body knows', () => {
  for (const p of B.PARTS) assert(Object.keys(B.MATERIALS).includes(p.mat), `${p.name}: ${p.mat}`);
});

done();
