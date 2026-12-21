/** The cell stage's body (round 33): room for organelles, staying together, and what the first animal inherits from the cell. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CELL_TO, COLONY, Deep, INVENT, pilot, UPGRADE } from '../src/deep';
import { PART } from '../src/data';
import { newGenome, oval, Sim, sockets } from '../src/sim';

test('every organelle that names an organ names a real part, and the choice says so', () => {
  for (const [k, p] of Object.entries(CELL_TO)) { assert.ok(PART[p as keyof typeof PART], `${k} -> ${p}`); assert.ok([...INVENT[0], ...INVENT[1]].some((i) => i.key === k), k); }
  assert.ok(COLONY.does.length > 20 && COLONY.science.length > 60);
});

test('a cell holds two organelles; staying together makes room for two more and is always offered in the cell', () => {
  const d = new Deep(1); assert.equal(d.room, 2); d.choose('cilia'); d.choose('whip'); assert.equal(d.held, 2);
  const slow = d.speed; d.choose('eyespot'); assert.equal(d.held, 2, 'no room: it becomes staying together'); assert.equal(d.cells, 2); assert.equal(d.room, 4); assert.ok(d.speed < slow);
  d.me.got = d.need + 1; d.feed(0, false); assert.ok(d.pick?.some((i) => i.key === 'colony'));
});

test('first life played alone ends at its own end; in the campaign it goes on to the cell', () => {
  for (const only of [0, null] as const) { const d = new Deep(0); d.only = only; d.ending = 5.6; d.step(1 / 60, { dx: 0, dy: 0, dash: false }); assert.equal(only === 0 ? d.done : d.stage === 1, true, String(only)); }
});

test('the first animal inherits what matches, as parts on its body, free; the rest comes back as DNA; cells become segments', () => {
  const s = new Sim(newGenome('arrow'), 'normal', 0, null); const dna = s.dna, gen = s.gen, n = oval(s.me.g, 0).parts.length;
  const has = ['eyespot', 'darts', 'shell', 'mouth', 'vacuole', 'cilia', 'wall'], h = s.fromCell(has, 3, CELL_TO);
  console.log('placed', h.placed.map(([a, b]) => a + '>' + b).join(' '), '| refunded', h.refund.map(([a]) => a).join(' '), '| segments', h.extra, '| sockets', sockets(s.me.g, 0));
  assert.ok(h.placed.length >= 4, 'most organelles find a place: ' + h.refund.map(([a]) => a).join(' '));
  assert.ok(h.refund.some(([k]) => k === 'wall'), 'a wall has no organ'); assert.equal(h.placed.length + h.refund.length, has.length);
  s.takeCell(h); assert.equal(s.me.g.parts.length, n + h.placed.length); assert.equal(s.dna, dna + 30 * h.refund.length); assert.equal(s.gen, gen, 'a gift, not a generation');
  for (const [, p] of h.placed) assert.ok(s.parts.has(p) && s.me.g.parts.some((q) => q.k === p), p); assert.ok((s.me.g.segs ?? 0) >= 1);
});

test('a pilot still gets through the cell stage, and takes a colony on the way when it is full', () => {
  for (let r = 0; r < 4; r++) { const d = new Deep(1); let t = 0; while (!d.done && t < 60 * 60 * 12) { d.step(1 / 60, pilot(d)); t++; } assert.ok(d.done, 'done in ' + (t / 3600).toFixed(1) + ' min'); assert.ok(d.held <= d.room); }
});

// Round 35 (Collins: "upgrading an organelle should make it more complicated not larger").
test('every organelle of the cell can be made more intricate twice, each level with its own science', () => {
  for (const i of INVENT[1]) { const u = UPGRADE[i.key]; assert.ok(u, i.key); assert.deepEqual(u.map((x) => x.lv), [2, 3]); for (const x of u) { assert.equal(x.key, i.key); assert.ok(x.science.length > 60, x.name); assert.ok(x.does.length > 5); } }
});
test('an upgrade takes no room, makes the organelle work better, stops at level 3, and is offered when the cell is full', () => {
  const d = new Deep(1); d.choose('whip'); d.choose('darts'); assert.equal(d.held, 2); const fast = d.speed, reload = d.reload;
  d.choose('whip'); assert.equal(d.lv('whip'), 2); assert.equal(d.held, 2); assert.equal(d.cells, 1, 'an upgrade is not turned into staying together'); assert.ok(d.speed > fast);
  d.choose('darts'); assert.ok(d.reload < reload); d.choose('whip'); assert.equal(d.lv('whip'), 3); d.choose('whip'); assert.equal(d.lv('whip'), 3); assert.equal(d.cells, 2, 'past level 3 it is staying together');
  const e = new Deep(1); e.choose('cilia'); e.choose('eyespot'); e.me.got = e.need + 1; e.feed(0, false); const p = e.pick!;
  assert.equal(p.length, 3); assert.ok(p.slice(0, 2).every((i) => i.lv === 2), 'full: the offers are upgrades'); assert.equal(p[2].key, 'colony');
  const f = new Deep(1); f.choose('mouth'); f.me.got = f.need + 1; f.feed(0, false); assert.ok(!f.pick![0].lv && f.pick![1].lv === 2, 'room left: one new organelle and one upgrade');
});
