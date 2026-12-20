/** Grazing is a thing you do well or badly: drift lines to follow, and a flow that breaks when you stop. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGenome, oval, Sim } from '../src/sim';

const still = { dx: 0, dy: 0, dash: false, shock: false };
function sea(plan = 'moll', t = 4) { const s = new Sim(newGenome(plan), 'normal'); s.tier = t; s.me = s.body(oval(s.me.g, t), 0, 0, s.size()); s.npcs = []; s.food = []; s.nextEvent = s.moultT = s.spawnT = s.foodT = 999; return s; }
const bite = (s: Sim, kind: any = 'algae', bad = false) => { const f = s.addFood(kind, s.me.x, s.me.y) as any ?? s.food[s.food.length - 1]; f.bad = bad; s.evs = []; s.eat(s.me, f); return s.evs.find((e) => e.k === 'eat') as any; };

test('ten in a row is full flow: each pays more, and a pause ends it', () => {
  const s = sea(); const first = bite(s); let e = first; for (let i = 0; i < 9; i++) { s.time += 0.5; e = bite(s); }
  assert.equal(e.row, 10); assert.equal(s.flow, 1); assert.ok(e.val / first.val > 1.1 && e.val / first.val < 1.5, 'pays ' + e.val / first.val);
  s.time += 2; assert.equal(s.flow, 0); assert.equal(bite(s).row, 1);
});
test('flow makes you swim faster, but not by much', () => {
  const far = (n: number) => { const s = sea(); s.row = n; s.rowT = 99; for (let i = 0; i < 90; i++) { s.step(1 / 60, { ...still, dx: 1 }); s.evs = []; s.food = []; s.spawnT = s.foodT = 999; } return s.me.x; };
  const k = far(10) / far(0); assert.ok(k > 1.05 && k < 1.3, 'faster by ' + k);
});
test('meat does not count, and bad algae break the row', () => { const s = sea('trilo'); for (let i = 0; i < 5; i++) bite(s); assert.equal(s.row, 5); bite(s, 'meat'); assert.equal(s.row, 5); bite(s, 'algae', true); assert.equal(s.row, 0); });
test('with nothing to graze in sight a drift line is laid out ahead, off the screen, with no more food than before', () => {
  for (let t = 1; t < 11; t++) for (const way of [1, -1]) {
    const s = sea('moll', t); for (let i = 0; i < 30; i++) s.addFood('algae', -way * (1300 + i * 10), 0); for (const f of s.food) f.bad = false; s.me.vx = 60 * way; const n = s.food.length; for (let i = 0; i < 3; i++) s.lead();
    const q = s.food.filter((f) => (f.x - s.me.x) * way > 0); assert.ok(q.length >= 6, 'no line in sea ' + t); assert.equal(s.food.length, n); assert.ok(q.every((f) => Math.abs(f.x - s.me.x) > s.half), 'food appeared on the screen in sea ' + t);
  }
});
test('a plate already full is left alone', () => { const s = sea(); for (let i = 0; i < 6; i++) s.addFood('algae', 60 + i * 30, 0); for (const f of s.food) f.bad = false; for (let i = 0; i < 20; i++) s.addFood('algae', 1400, 0); const at = s.food.map((f) => f.x); for (let i = 0; i < 9; i++) s.lead(); assert.deepEqual(s.food.map((f) => f.x), at); });
