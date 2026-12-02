// Self-test for the username rules and suggestions (the parts that need no server). Run: node launcher/username-service-tests.js
const assert = require('assert');
const { test, done } = require('../js/test-kit.js');
const N = require('./username-service.js');

test('a good name passes, trimmed', () => {
  for (const n of ['sahil.r', 'Riya_2', 'abc', 'a1234567890bcdef']) assert.deepStrictEqual(N.validate(n), { ok: true, name: n }, n);
  assert.deepStrictEqual(N.validate('  aditya.v  '), { ok: true, name: 'aditya.v' });
});

test('each broken rule says which one', () => {
  const why = (n) => N.validate(n).reason;
  assert.strictEqual(why(''), 'empty'); assert.strictEqual(why('   '), 'empty'); assert.strictEqual(why(null), 'empty');
  assert.strictEqual(why('ab'), 'short');
  assert.strictEqual(why('a'.repeat(N.MAX + 1)), 'long');
  assert.strictEqual(why('1sahil'), 'start'); assert.strictEqual(why('_sahil'), 'start');
  assert.strictEqual(why('sahil r'), 'chars'); assert.strictEqual(why('sahil-r'), 'chars'); assert.strictEqual(why('sähil'), 'chars');
  assert.strictEqual(why('sahil..r'), 'edge'); assert.strictEqual(why('sahil._r'), 'edge'); assert.strictEqual(why('sahil.'), 'edge');
});

test('suggestions are three valid names that are not taken', () => {
  const taken = new Set(['riya', 'riya_saanvi']), isTaken = (n) => taken.has(n.toLowerCase());
  const s = N.suggest('riya', 'saanvi', isTaken);
  assert.strictEqual(s.length, 3);
  for (const n of s) { assert(N.validate(n).ok, n); assert(!isTaken(n), n); }
  assert.strictEqual(new Set(s).size, 3);
});

test('suggestions stay within the length limit and the rules for any input', () => {
  for (const raw of ['a'.repeat(30), 'x', '__', 'Sahil.R.', '...', 'émile']) for (const n of N.suggest(raw, 'mehta', () => false)) assert(N.validate(n).ok && n.length <= N.MAX, `${raw} → ${n}`);
});

done();
