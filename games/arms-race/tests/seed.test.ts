/** T110 (round 111): the sim used a copy of Math.random taken at load, so no seed set later reached it and two "seeded" runs were two different seas. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGenome, Sim } from '../src/sim';

test('two runs seeded the same give the same sea, step for step', () => {
  const seeded = (n: number) => { let a = n >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let z = a; z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61); return ((z ^ (z >>> 14)) >>> 0) / 4294967296; }; };
  const R = Math.random, still = { dx: 0, dy: 0, dash: false, shock: false, use: [] };
  const run = () => { Math.random = seeded(42); const s = new Sim(newGenome('arrow'), 'normal'); for (let k = 0; k < 600; k++) s.step(1 / 60, still); return JSON.stringify([s.npcs.map((n) => [n.b.id, Math.round(n.x), Math.round(n.y)]), s.food.length, Math.round(s.me.x)]); };
  try { assert.equal(run(), run()); } finally { Math.random = R; }
});
