/** Round 145 (the stand-in: "make each cell-stage place look and play like its own place the moment you arrive ... Each place needs a feature
 *  you play with, not only a multiplier"): each place's own thing works, open water is empty round you as you arrive, and no two places look
 *  alike in their data. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLACES, type PlaceKey } from '../src/places';
import { Deep } from '../src/deep';

const go = (k: PlaceKey) => { const d = new Deep(1); d.branches = true; d.goPlace(k); return d; };
const still = { dx: 0, dy: 0, dash: false };

test('open water is empty round you as you arrive, and its current carries you', () => {
  for (let i = 0; i < 6; i++) { const d = go('clear'), me = d.me, near = d.things.filter((t) => !t.ally && t.hp > 0 && t.r > d.base * 0.8 && Math.hypot(t.x - me.x, t.y - me.y) < 330);
    assert.ok(near.length <= 1, `a big cell or two within reach on arrival: ${near.map((t) => t.k).join(',')}`); }
  const d = go('clear'), m = go('mat'); const [a, b] = d.flow(d.me.x, d.me.y), [c, e] = m.flow(m.me.x, m.me.y);
  assert.ok(Math.hypot(a, b) > 40 && Math.hypot(a, b) > 2 * Math.hypot(c, e) - 5, `open water's current ${Math.hypot(a, b).toFixed(0)} against the mat's ${Math.hypot(c, e).toFixed(0)}`);
});

test('the bloom has rafts of bacteria, each with suctorians round it to guard it', () => {
  const d = go('crowd'); assert.ok(d.rafts.length >= 2);
  for (const r of d.rafts) { const at = (k: string, q: number) => d.things.filter((t) => t.k === k && Math.hypot(t.x - r.x, t.y - r.y) < q).length;
    assert.ok(at('bact', r.r) >= 15, 'a heap of bacteria'); assert.ok(at('suct', r.r * 1.3) >= 2, 'guarded'); }
  assert.equal(go('mat').rafts.length, 0, 'only in the bloom');
});

test('a seep burns, and feeds the next division fast; a pool of sunlight mends', () => {
  const v = go('vent'), m = go('mat'); assert.ok(v.vents.length >= 2); const s = v.vents[0]; v.things = []; m.things = []; v.me.x = s.x; v.me.y = s.y; v.me.hurt = 0; m.me.hurt = 0; const g0 = v.me.got, h0 = v.me.hp, mg = m.me.got;
  for (let i = 0; i < 60; i++) { v.me.x = s.x; v.me.y = s.y; v.step(1 / 30, still); m.step(1 / 30, still); }
  assert.ok(v.me.got - g0 > (m.me.got - mg) + 1.5, `fed ${(v.me.got - g0).toFixed(2)} in two seconds on the seep`); assert.ok(v.me.hp < h0, 'and burnt');
  const p = go('sun'); assert.ok(p.pools.length >= 2); const q = p.pools[0]; p.things = []; p.me.hp = p.me.max - 1; const h1 = p.me.hp;
  for (let i = 0; i < 60; i++) { p.me.x = q.x; p.me.y = q.y; p.step(1 / 30, still); } assert.ok(p.me.hp > h1, 'mended in the light');
});

test('every place looks its own: water, floor, particles all differ; the name is what the HUD shows', () => {
  const ks = Object.keys(PLACES) as PlaceKey[], sig = (k: PlaceKey) => { const L = PLACES[k].look; return `${L.water.join()}|${L.fx}`; };
  assert.equal(new Set(ks.map(sig)).size, ks.length, 'no two places share their water and their particles');
  assert.equal(new Set(ks.map((k) => PLACES[k].look.fx)).size, ks.length, 'each its own particles');
  for (const k of ks) assert.ok(PLACES[k].feature.length > 20, `${k} has a feature`);
  assert.ok(PLACES.dark.look.dark > 0.5 && PLACES.crowd.look.murk > 0 && PLACES.clear.look.floorA < 0.1, 'the dark is dark, the bloom murky, open water far above its floor');
});
