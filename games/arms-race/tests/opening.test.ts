/** Round 47 (Dec 22 2026, Collins: "The first 10 seconds are the problem now"): the cell stage's opening, the Paramecium's true shape,
 *  and the nucleus that copies itself before a division. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bodyGap, COPY_AT, Deep, type Thing } from '../src/deep';
import { rng, seedRun, unseed } from '../src/seed';

const still = { dx: 0, dy: 0, dash: false };

const firstMeal = (d: Deep) => {
  let first = -1;
  for (let i = 0; i < 30 * 4 && first < 0; i++) { d.step(1 / 30, still); if (d.evs.some((e) => e.k === 'eat')) first = d.time; d.evs = []; }
  return first;
};

test('the opening: food drifts into reach and is eaten in the first two and a half seconds, with no finger on the glass', () => {
  for (let seed = 0; seed < 40; seed++) {
    const d = new Deep(1, null, seed), first = firstMeal(d);
    assert.ok(first >= 0 && first < 2.5, `seed ${seed}: first meal at ${first.toFixed(2)} s`);
  }
});

test('the opening: the same seed reproduces the exact same water, first food drift, and first meal time', () => {
  const snap = (d: Deep) => {
    const start = d.things.map((t) => [t.id, t.k, Math.round(t.x * 10), Math.round(t.y * 10), Math.round(t.r * 10)]);
    const first = firstMeal(d);
    return JSON.stringify({ start, first: +first.toFixed(4), me: [Math.round(d.me.x * 10), Math.round(d.me.y * 10)] });
  };
  const a = snap(new Deep(1, null, 19));
  firstMeal(new Deep(1, null, 999)); // another run in between must not shift IDs or RNG
  const b = snap(new Deep(1, null, 19));
  assert.equal(a, b);
  try {
    seedRun('OPEN19'); const c = snap(new Deep(1));
    seedRun('OTHER'); firstMeal(new Deep(1));
    seedRun('OPEN19'); const e = snap(new Deep(1));
    assert.equal(c, e);
  } finally { unseed(); }
});

test('the opening: a trail of food leads on ahead, and no hunter or big Paramecium is put close', () => {
  for (let seed = 0; seed < 40; seed++) {
    const d = new Deep(1, null, seed), me = d.me, lure = d.things.filter((t) => t.lure !== undefined);
    /* round 62: seven pieces of food, and a purple bacterium close (a new cell has no mitochondrion): its first one */ assert.equal(lure.length, 8); const pu = lure.filter((t) => t.k === 'purple'); assert.equal(pu.length, 1); assert.ok(Math.hypot(pu[0].x - me.x, pu[0].y - me.y) < 160, 'the purple bacterium is close');
    assert.ok(lure.every((t) => Math.hypot(t.x - me.x, t.y - me.y) < 500));
    for (const t of d.things) {
      if ((t.k === 'didi' && t.r > 20) || (t.k === 'amoeba' && t.r > 40)) assert.ok(Math.hypot(t.x - me.x, t.y - me.y) >= 790, `seed ${seed}: ${t.k} ${t.r.toFixed(0)} at ${Math.hypot(t.x - me.x, t.y - me.y).toFixed(0)}`);
      if (t.k === 'prey' && t.r > d.base * 1.4) assert.ok(Math.hypot(t.x - me.x, t.y - me.y) >= 250, `seed ${seed}: big prey ${t.r.toFixed(0)} at ${Math.hypot(t.x - me.x, t.y - me.y).toFixed(0)}`);
    }
  }
});

test("the Paramecium's oval: the gap is right on its axes, inside is negative, and it turns with the body", () => {
  const t = { x: 100, y: 50, a: 0, r: 40 }, A = 40 * 1.62, B = 40 * 0.76, rand = rng('OVAL');
  const near = (v: number, w: number, e = 0.01) => assert.ok(Math.abs(v - w) < e, `${v} vs ${w}`);
  near(bodyGap(t, 100 + A + 10, 50).gap, 10); near(bodyGap(t, 100, 50 + B + 7).gap, 7); near(bodyGap(t, 100, 50).gap, -B);
  const g = bodyGap(t, 100 - A - 3, 50); near(g.gap, 3); near(g.nx, -1); near(g.ny, 0);
  const r = { ...t, a: Math.PI / 2 }; near(bodyGap(r, 100, 50 + A + 10).gap, 10); near(bodyGap(r, 100 + B + 4, 50).gap, 4);
  // off the axes: the true nearest distance (checked against a fine walk round the oval)
  for (let i = 0; i < 200; i++) { const x = 100 + (rand() - 0.5) * 300, y = 50 + (rand() - 0.5) * 200; let best = 1e9; for (let k = 0; k < 4000; k++) { const th = k / 4000 * Math.PI * 2; best = Math.min(best, Math.hypot(100 + A * Math.cos(th) - x, 50 + B * Math.sin(th) - y)); } const g2 = bodyGap(t, x, y); near(Math.abs(g2.gap), best, 0.05); }
});

test('swimming hard into a big Paramecium, end on or side on, the cell never rides over its edge', () => {
  for (const from of [0, Math.PI / 2, Math.PI, 0.6, 2.2]) {
    const d = new Deep(1, null, 'OVAL_PUSH'), me = d.me; d.things = []; d.calm = 1e9;
    const p: Thing = { id: 1, k: 'prey', x: me.x, y: me.y, vx: 0, vy: 0, a: 0.3, r: d.base * 2.2, hp: 4, t: 0, got: 0, stuck: false, c: 0 };
    d.things.push(p); me.x = p.x + Math.cos(from) * 220; me.y = p.y + Math.sin(from) * 220;
    let worst = 1e9;
    for (let i = 0; i < 30 * 6; i++) { const dx = p.x - me.x, dy = p.y - me.y, L = Math.hypot(dx, dy) || 1; d.things = d.things.filter((t) => t.id === 1); d.step(1 / 30, { dx: dx / L, dy: dy / L, dash: i % 40 === 0 }); d.evs = []; if (!d.inside && p.hp > 0) worst = Math.min(worst, bodyGap(p, me.x, me.y).gap); /* round 48: pushed into its mouth, the cell may latch on and go in: that is entering, not riding over */ }
    assert.ok(worst > me.r * 0.75, `from ${from}: the cell's middle came to ${worst.toFixed(1)} of the oval (r ${me.r.toFixed(1)})`);
  }
});

test('the nucleus copies itself once, at COPY_AT of the way to a division, and is one again after the split', () => {
  const d = new Deep(1, null, 'COPY'); d.things = []; const copies = () => d.evs.filter((e) => e.k === 'copy').length; let n = 0;
  d.feed(d.need * (COPY_AT - 0.05), false); n += copies(); assert.equal(n, 0); assert.equal(d.copy, false);
  d.feed(d.need * 0.1, false); n += copies(); d.evs = []; assert.equal(n, 1); assert.equal(d.copy, true);
  d.feed(d.need * 0.1, false); assert.equal(copies(), 0);
  d.feed(d.need, false); assert.ok(d.evs.some((e) => e.k === 'divide')); assert.equal(d.copy, false);
});
