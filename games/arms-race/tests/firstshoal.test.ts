/** Round 112 (its own file: tests/shoal.test.ts is the older shoal tests) (R110d, the round 110 critic: "16 s of an animal hanging in mid-water with no threat and no movement"): a shoal crosses near a new player early in the first sea. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGenome, Sim } from '../src/sim';

test('in the first sea a shoal comes within the first seconds, once, and swims close', () => {
  const still = { dx: 0, dy: 0, dash: false, shock: false, use: [] };
  for (const plan of ['arrow', 'moll']) { const s = new Sim(newGenome(plan as never), 'normal'); let at = -1, schools = 0, closest = 1e9; const before = new Set(s.npcs);
    for (let k = 0; k < 60 * 20; k++) { s.step(1 / 60, still); for (const e of s.evs) if (e.k === 'event' && e.what === 'school') { schools++; if (at < 0) at = s.time; } s.evs = [];
      if (at >= 0) for (const n of s.npcs) if (!before.has(n)) closest = Math.min(closest, Math.hypot(n.x - s.me.x, n.y - s.me.y)); }
    assert.ok(at >= 4 && at < 6, plan + ': shoal at ' + at); assert.equal(schools, 1, plan + ': one shoal in 20 s'); assert.ok(closest < 450, plan + ': came within ' + Math.round(closest)); }
});
