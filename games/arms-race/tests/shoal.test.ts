/** Shoals: they keep together, burst when frightened, close up again, and come to you when the water is empty. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGenome, oval, Npc, Sim } from '../src/sim';

const still = { dx: 0, dy: 0, dash: false, shock: false };
function sea(plan = 'radio') { const s = new Sim(newGenome(plan), 'normal'); s.tier = 4; s.me = s.body(oval(s.me.g, 4), 0, 0, 110); s.npcs = []; s.food = []; s.nextEvent = s.moultT = s.spawnT = s.foodT = 999; return s; }
const small = (s: Sim) => s.T.small.find((i) => s.spawn(i, 5000, 0).b.life === 'swim')!;
const spread = (q: Npc[]) => { const x = q.reduce((a, n) => a + n.x, 0) / q.length, y = q.reduce((a, n) => a + n.y, 0) / q.length; return q.reduce((a, n) => a + Math.hypot(n.x - x, n.y - y), 0) / q.length; };
const run = (s: Sim, t: number, each = () => {}) => { for (let i = 0; i < t * 60; i++) { each(); s.step(1 / 60, still); s.evs = []; s.spawnT = s.foodT = 999; } };

test('a shoal keeps together, bursts when one of it is frightened, and closes up again', () => {
  const s = sea('moll'), id = small(s); s.npcs = [];
  // Start upstream so the leader stays inside the simulated sea for the entire chase.
  const n = s.spawn(id, -600, 0); n.a = 0; s.lay(n); n.tx = 900; n.ty = 0; n.t = 30; s.shoal(n, 8); const q = [...s.npcs]; assert.equal(q.length, 9);
  run(s, 4); const calm = spread(q); assert.ok(calm < 130, 'it falls apart: ' + calm);
  const one = q[4]; one.state = 'flee'; one.t = 1.4; one.from = { x: q.reduce((sum, m) => sum + m.x, 0) / q.length, y: q.reduce((sum, m) => sum + m.y, 0) / q.length }; run(s, 0.2); assert.ok(q.filter((m) => m.state === 'flee').length >= 7, 'fright should run through all of it');
  let most = 0; run(s, 1.2, () => { most = Math.max(most, spread(q)); }); assert.ok(most > calm * 1.25, `it should burst: ${calm} to ${most}`); // Let the last alarm expire before setting the leader's travel timer.
  // Setting t during flight would instead force it to flee for 30 seconds.
  run(s, 0.5);
  assert.equal(n.state, 'calm');
  n.tx = n.x + 800; n.ty = n.y; n.t = 30; run(s, 7); assert.ok(spread(q) < most * 0.95 && spread(q) < 150, `it should close up: ${spread(q)}`);
});
test('when the one in front dies another takes its place', () => {
  const s = sea('moll'), id = small(s); s.npcs = []; const n = s.spawn(id, 600, 0); s.shoal(n, 5); s.harm(n, 99, false, 0); run(s, 0.5); const left = s.npcs.filter((m) => m.kin); assert.equal(left.length, 5); assert.equal(left.filter((m) => !m.lead).length, 1); assert.ok(left.filter((m) => m.lead).every((m) => m.lead === left.find((o) => !o.lead)));
});
test('empty water fills from outside the screen, with animals the sea already had', () => {
  const s = sea('moll'), id = small(s); s.npcs = []; const n = s.spawn(id, -1700, 200); s.shoal(n, 6); const before = s.npcs.length; s.company([id]); assert.equal(s.npcs.length, before, 'nobody new'); assert.ok(s.npcs.every((m) => Math.abs(m.x - s.me.x) > s.half), 'nothing may pop up on the screen');
  let seen = 0; run(s, 9, () => { seen = Math.max(seen, s.npcs.filter((m) => Math.abs(m.x - s.me.x) < s.half && Math.abs(m.y - s.me.y) < 346).length); }); assert.ok(seen >= 4, 'it should swim by: ' + seen);
  for (let i = 0; i < 6; i++) s.spawn(id, 100 + i * 20, 0); const x = s.npcs.map((m) => m.x); for (let i = 0; i < 6; i++) s.company([id]); assert.deepEqual(s.npcs.map((m) => m.x), x, 'busy water is left alone');
});

test('a grazer cuts a lane of plankton, with no second helping on the return dash', () => {
  const s = sea('moll'), id = small(s); s.npcs = [];
  const n = s.spawn(id, 85, 0); s.shoal(n, 2);
  const far = s.npcs[1]; far.x = 300;
  s.stepNpc(n, 1 / 60);
  assert.equal(s.food.length, 0);
  s.me.dashT = 0.4;
  for (const m of [n, far, n]) s.stepNpc(m, 1 / 60);
  assert.deepEqual(s.food.map(f => f.kind), ['plankton']);
  assert.equal(n.state, 'flee');
  assert.ok(s.feeding(far) && !s.feeding(n));
  s.time += 30;
  assert.ok(s.feeding(n));
  const before = s.plant;
  s.food[0].x = s.me.x; s.food[0].y = s.me.y;
  s.me.dashT = 0; run(s, 0.1);
  assert.ok(s.plant > before, 'the normal mouth must actually eat it');
});

test('a meat-only mouth cannot shake plankton loose', () => {
  const s = sea(), id = small(s); s.npcs = [];
  const n = s.spawn(id, 80, 0); s.shoal(n, 3);
  s.me.dashT = 0.4; s.stepNpc(n, 1 / 60);
  assert.equal(s.food.length, 0);
});
