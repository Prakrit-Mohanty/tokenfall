// Self-test for the light ribbon's rules (guide.js): the on/off setting, and the course it draws from the minimap's route.
// Run: node js/game/guide-tests.js
const assert = require('assert');
const { test, done } = require('../test-kit.js');
const G = require('./guide.js');

const hero = { x: 0, z: 0 };
const line = (n) => Array.from({ length: n }, (_, i) => [i + 1, 0]);

test('the setting: on, off, or not asked yet; anything else counts as not asked', () => {
  assert.strictEqual(G.readSetting('1'), 'on');
  assert.strictEqual(G.readSetting('0'), 'off');
  for (const raw of [null, undefined, '', 'yes', 'true', '2', '{}']) assert.strictEqual(G.readSetting(raw), 'unasked', String(raw));
  assert.strictEqual(G.writeSetting(true), '1');
  assert.strictEqual(G.writeSetting(false), '0');
});

test('the course starts at your feet and follows the route to its end', () => {
  assert.deepStrictEqual(G.course(hero, line(4)), [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]]);
});

test('points of the route you have already walked past are dropped, so the ribbon never doubles back', () => {
  const c = G.course({ x: 2.1, z: 0 }, line(5));
  assert.deepStrictEqual(c[0], [2.1, 0]);
  assert(c.slice(1).every(([x]) => x > 2.1), JSON.stringify(c));
  assert.deepStrictEqual(c[c.length - 1], [5, 0]);
});

test('no route (none found, or not worked out yet): no course', () => {
  assert.strictEqual(G.course(hero, null), null);
  assert.strictEqual(G.course(hero, undefined), null);
  assert.strictEqual(G.course(hero, []), null);
});

test('a single far point is the route-finder giving up (a straight line through walls): no course', () => {
  assert.strictEqual(G.course(hero, [[30, 0]]), null);
});

test('a single near point is a real last step: a short course to it', () => {
  assert.deepStrictEqual(G.course(hero, [[1.5, 0]]), [[0, 0], [1.5, 0]]);
});

test('standing on the last point: nothing left to draw', () => {
  assert.strictEqual(G.course({ x: 4, z: 0 }, line(4)), null);
});

test('the route it was given is never changed', () => {
  const p = line(3), copy = JSON.stringify(p);
  G.course({ x: 1, z: 0 }, p);
  assert.strictEqual(JSON.stringify(p), copy);
});

done();
