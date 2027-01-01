/** Round 112 (its own file: tests/shoal.test.ts is the older shoal tests) (R110d, the round 110 critic: "16 s of an animal hanging in mid-water with no threat and no movement"): a shoal crosses near a new player early in the first sea. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedRun, unseed } from '../src/seed';
import { type Food, newGenome, Sim } from '../src/sim';

test('in the first sea a shoal comes within the first seconds, once, and swims close', (t) => {
  t.after(unseed);
  seedRun('FISH0');
  const still = { dx: 0, dy: 0, dash: false, shock: false, use: [] };
  for (const plan of ['arrow', 'moll']) { const s = new Sim(newGenome(plan as never), 'normal'); let at = -1, schools = 0, closest = 1e9; const before = new Set(s.npcs);
    for (let k = 0; k < 60 * 20; k++) { s.step(1 / 60, still); for (const e of s.evs) if (e.k === 'event' && e.what === 'school') { schools++; if (at < 0) at = s.time; } s.evs = [];
      if (at >= 0) for (const n of s.npcs) if (!before.has(n)) closest = Math.min(closest, Math.hypot(n.x - s.me.x, n.y - s.me.y)); }
    assert.ok(at >= 4 && at < 6, plan + ': shoal at ' + at); assert.equal(schools, 1, plan + ': one shoal in 20 s'); assert.ok(closest < 450, plan + ': came within ' + Math.round(closest)); }
});

// Record only meat added by the killing hit. The end of a step also culls
// distant food, so the change in the whole sea's inventory can undercount.
test('the first shoal pays seven extra pieces once, and only to the biter', (t) => {
  t.after(unseed);
  const still = { dx: 0, dy: 0, dash: false, shock: false, use: [] as never[] };
  for (const [code, regular] of [
    ['FISH0', 2],
    ['FISH2', 2],
    ['FISH160', 1],
  ] as const) for (const plan of ['arrow', 'moll'] as const) {
    seedRun(code);
    const s = new Sim(newGenome(plan), 'normal');
    const harm = s.harm.bind(s), eat = s.eat.bind(s);
    const eaten = new Set<Food>();
    let spill: Food[] = [], ordinary: Food[] = [], bonus: Food[] = [], feasts = 0;
    s.harm = (...args) => {
      const start = s.food.length, alreadyCaught = s.firstCatch;
      harm(...args);
      if (!alreadyCaught && s.firstCatch) {
        spill = s.food.slice(start).filter(f => f.kind === 'meat');
        // Classify at birth, before the lifetimes tick down.
        ordinary = spill.filter(f => f.life === 40);
        bonus = spill.filter(f => f.life === 45);
        assert.ok(spill.every(f => f.beast === args[0].b.id), code);
      }
    };
    s.eat = (body, food) => {
      eat(body, food);
      if (body === s.me && spill.includes(food)) eaten.add(food);
    };

    for (let k = 0; k < 60 * 25; k++) {
      const shoal = s.npcs.filter(n => n.first && n.hp > 0);
      let inp = still;
      if (shoal.length) {
        const distance = (n: typeof shoal[number]) => Math.hypot(n.x - s.me.x, n.y - s.me.y);
        const prey = shoal.reduce((a, b) => distance(a) < distance(b) ? a : b);
        const d = distance(prey) || 1;
        inp = { ...still, dx: (prey.x - s.me.x) / d, dy: (prey.y - s.me.y) / d };
      }
      s.step(1 / 60, inp);
      for (const e of s.evs) if (e.k === 'firstcatch') {
        feasts++;
        assert.ok(s.time < 14, code + ' caught at ' + s.time);
        assert.equal(e.pieces, spill.length, code + ' announced catch');
      }
      s.evs = [];
    }
    assert.equal(feasts, plan === 'arrow' ? 1 : 0, code + ' ' + plan);
    if (plan === 'moll') {
      assert.equal(s.bait, null);
      assert.equal(spill.length, 0);
      continue;
    }
    assert.equal(spill.length, regular + 7, code + ' total meat');
    assert.equal(ordinary.length, regular, code + ' carcass');
    assert.equal(bonus.length, 7, code + ' bonus');
    // Drift depends on global object IDs even on a seeded run. Following
    // the next prey can leave a slice behind, so measure pickup separately.
    const meals = ordinary.filter(f => eaten.has(f)).length;
    const extras = bonus.filter(f => eaten.has(f)).length;
    t.diagnostic(`${code} eaten by 25s: ${meals}/${regular} ordinary, ${extras}/7 bonus`);
    assert.ok(extras > 0, code + ' player never tasted the bonus');
  }
});
