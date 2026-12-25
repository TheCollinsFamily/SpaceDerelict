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

/** Round 113: following the first shoal, a biter's first catch in it is a feast, once; a grazer, which cannot bite them, gets none. */
test('a biter that follows the first shoal catches one within seconds, and that first catch spills extra meat, once', () => {
  const still = { dx: 0, dy: 0, dash: false, shock: false, use: [] as never[] };
  for (const plan of ['arrow', 'moll']) for (let run = 0; run < 3; run++) { const s = new Sim(newGenome(plan as never), 'normal'); let caught = -1, feasts = 0, meat = 0;
    for (let k = 0; k < 60 * 25; k++) { const f = s.npcs.filter((n) => n.first && n.hp > 0); let inp = still;
      if (f.length) { const t = f.reduce((a, b) => Math.hypot(a.x - s.me.x, a.y - s.me.y) < Math.hypot(b.x - s.me.x, b.y - s.me.y) ? a : b), d = Math.hypot(t.x - s.me.x, t.y - s.me.y) || 1; inp = { ...still, dx: (t.x - s.me.x) / d, dy: (t.y - s.me.y) / d }; }
      const before = s.food.length; s.step(1 / 60, inp); for (const e of s.evs) if (e.k === 'firstcatch') { feasts++; caught = s.time; meat = s.food.length - before; } s.evs = []; }
    if (plan === 'arrow') { assert.equal(feasts, 1, 'one first catch'); assert.ok(caught < 14, 'caught at ' + caught.toFixed(1)); assert.ok(meat >= 7, 'spilled ' + meat); }
    else { assert.equal(feasts, 0, 'a grazer cannot catch them'); assert.equal(s.bait, null); } }
});
