import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Bot, newGenome, Sim } from '../src/sim';

// Round 118 (round 118's critic: "for 50 s the first sea has no threat at all"): in the first sea the giant, once it appears, finds you.
// Before, a bot met it within 600 in 3 runs of 10 in two minutes; the giant just roamed its own patch.
test('first sea: the giant comes within 600 of you within 30 s of appearing', () => {
  for (let r = 0; r < 4; r++) {
    const s = new Sim(newGenome('arrow' as never), 'normal'), b = new Bot(); let spawn = -1, near = -1;
    for (let k = 0; k < 60 * 90 && near < 0; k++) { s.step(1 / 60, b.input(s)); s.evs = []; const g = s.npcs.find((n) => n.apex && n.hp > 0); if (!g || s.tier !== 0) continue; if (spawn < 0) spawn = s.time; if (Math.hypot(g.x - s.me.x, g.y - s.me.y) < 600) near = s.time; }
    assert.ok(spawn >= 0, `run ${r}: no giant in 90 s`); assert.ok(near >= 0 && near - spawn <= 30, `run ${r}: appeared at ${spawn.toFixed(1)} s, within 600 at ${near.toFixed(1)} s`);
  }
});
