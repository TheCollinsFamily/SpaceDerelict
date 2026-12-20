/** Feeding: the pull of a mouth, a mouthful going down, and young that grow up. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BIG, GROWN, GULP, newGenome, oval, Sim, SMALL } from '../src/sim';

const still = { dx: 0, dy: 0, dash: false, shock: false };
function water(plan: string) { const s = new Sim(newGenome(plan), 'normal'); s.tier = 5; s.me = s.body(oval(s.me.g, 5), 0, 0, 120); s.npcs = []; s.food = []; s.brood = []; s.nextEvent = s.spawnT = s.foodT = 999; return s; }
const quiet = (s: Sim) => { s.npcs = []; s.spawnT = s.foodT = 999; };
/** How near to the mouth one thing to eat comes in half a second, or -1 if it is swallowed. */
function pull(plan: string, kind: 'meat' | 'algae', x: number, o: object = {}) { const s = water(plan), f = s.addFood(kind, x, 0, o); let d = Math.hypot(f.x - s.me.x, f.y - s.me.y); const from = d; for (let i = 0; i < 30 && f.life > 0; i++) { quiet(s); s.step(1 / 60, still); d = Math.hypot(f.x - s.me.x, f.y - s.me.y); } return f.life <= 0 ? -1 : d - from; }

test('a mouth pulls in what it can eat, from just in front of it, and nothing else', () => {
  assert.equal(pull('radio', 'meat', 70), -1, 'meat in front of a hunter should go in');
  assert.ok(Math.abs(pull('radio', 'meat', 330)) < 12, 'far meat should stay where it is');
  assert.ok(Math.abs(pull('radio', 'meat', -190)) < 12, 'meat behind the tail should stay where it is');
  assert.ok(pull('radio', 'algae', 80) > -12, 'a hunter does not pull in plants');
});
test('poisonous algae are never pulled in', () => {
  const s = water('moll'); let clean = 0, bad = 0; for (const y of [0]) for (let x = 40; x < 130; x += 6) { const a = pull('moll', 'algae', x), b = pull('moll', 'algae', x, { bad: true }); if (a === -1) clean++; if (b === -1) bad++; }
  assert.ok(s.me.st.plant); assert.ok(clean > bad, `clean ${clean}, poisoned ${bad}`);
});
test('a mouthful goes down the body and is gone, and never piles up', () => {
  const s = water('radio'); for (let i = 0; i < 12; i++) s.addFood('meat', 20, 0); quiet(s); s.step(1 / 60, still); assert.ok(s.me.gulps!.length > 0 && s.me.gulps!.length <= 5); s.food = [];
  for (let i = 0; i < 60 * GULP + 3; i++) { quiet(s); s.food = []; s.step(1 / 60, still); } assert.equal(s.me.gulps!.length, 0);
});
test('young hatch small and grow up, and the one you go on as is full size', () => {
  const s = water('radio'); s.dna = 50; s.hatch(s.me.g); assert.ok(s.brood.length); const k = s.brood[0], full = s.size() * k.g.len; assert.ok(Math.abs(k.len / full - SMALL) < 0.02);
  k.born = s.time - GROWN / 2; quiet(s); s.step(1 / 60, still); assert.ok(k.len / full > SMALL + 0.1 && k.len / full < BIG - 0.1); k.born = s.time - GROWN * 3; quiet(s); s.step(1 / 60, still); assert.ok(Math.abs(k.len / full - BIG) < 0.01);
  s.rebirth(); assert.ok(Math.abs(s.me.len - full) < full * 0.01);
});
