import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Bot, newGenome, Sim } from '../src/sim';

// Round 124 (round 123's cost: one seeded run sat in a full first sea for the 25 s cap). Seeds 1 to 20 in order, in one process (a run's seed alone
// does not repeat it: some state carries from run to run), eaten set to 72% when the giant appears, as the round measure does. In round 123's seed 14
// the bot swam away, the giant tired out 835 away (which did not count), then hunted again from far off: 24.9 s. Now its strikes begun at you, then
// spent anywhere, counts, and while the sea waits a far giant comes round 850 ahead of you. It must still have struck and be spent before you leave.
const seeded = (n: number) => { let a = n >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let z = a; z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61); return ((z ^ (z >>> 14)) >>> 0) / 4294967296; }; };
test('first sea: no full sea of 20 seeded runs waits out the 25 s cap, and the giant has struck and is spent before you leave', () => {
  const R = Math.random, waits: string[] = []; let worst = 0; try {
    for (let seed = 1; seed <= 20; seed++) {
      Math.random = seeded(seed); const s = new Sim(newGenome('arrow' as never), 'normal'), b = new Bot(); let forced = false, full = -1, left = -1;
      for (let k = 0; k < 60 * 180 && left < 0; k++) {
        s.step(1 / 60, b.input(s)); s.evs = [];
        if (!forced && s.npcs.some((n) => n.apex && n.hp > 0)) { forced = true; s.growth = Math.max(s.growth, s.need * 0.72); }
        if (full < 0 && s.growth >= s.need) full = s.time;
        if (s.fork || s.tier > 0) { left = s.time; if (left - full > 0.05) assert.ok(s.giantStruck && s.giantMet, `seed ${seed}: left ${(left - full).toFixed(1)} s after full before the giant had struck and was spent`); }
      }
      assert.ok(full >= 0 && left >= 0, `seed ${seed}: filled ${full}, left ${left}`); worst = Math.max(worst, left - full); waits.push((left - full).toFixed(1));
    }
  } finally { Math.random = R; }
  // round 126: 15 -> 20 s. The first-sea giant now stays spent 1.6x longer (the round 126 cold critic could not reach it in time), which slows its whole cycle: the worst forced wait went 11.9 -> 16.1 s, still well inside the 25 s cap this test guards
  assert.ok(worst < 20, `worst wait ${worst.toFixed(1)} s (${waits.join(', ')})`);
});
