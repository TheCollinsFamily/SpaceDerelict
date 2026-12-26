/** Round 143 (the 17:31 directions: the choices people expect in a game): a run's seed gives the same chance every time, and the cell stage's
 *  difficulty from its new start screen scales every harm. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clean, seedRun, unseed, runSeed } from '../src/seed';
import { Deep } from '../src/deep';

test('a seed gives the same numbers every time; another seed gives others; a random run gets a six-letter code', () => {
  const take = (c: string) => { seedRun(c); return Array.from({ length: 6 }, () => Math.random()); };
  assert.deepEqual(take('REEF42'), take('reef-42'), 'typed any way, the same seed'); assert.notDeepEqual(take('REEF42'), take('REEF43'));
  const code = seedRun(''); assert.match(code, /^[A-HJ-NP-Z2-9]{6}$/); assert.equal(runSeed(), code);
  assert.equal(clean(' a-b c!123456789 '), 'ABC12345'); unseed(); assert.equal(runSeed(), null);
});

test('the cell stage: Easy takes 40% off every harm, Hard adds 40%', () => {
  const hit = (k: number) => { const d = new Deep(1); d.hurtK = k; d.me.hurt = 0; const hp = d.me.hp; d.harm(1, d.me.x + 10, d.me.y, false); return hp - d.me.hp; };
  const n = hit(1); assert.ok(n > 0); assert.ok(Math.abs(hit(0.6) - n * 0.6) < 1e-9); assert.ok(Math.abs(hit(1.4) - n * 1.4) < 1e-9);
});
