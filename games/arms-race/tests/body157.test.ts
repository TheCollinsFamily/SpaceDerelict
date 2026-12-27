/** Round 157 (the stand-in: "let the moult change the body itself, not only what is bolted onto it ... Each change has a real trade-off in
 *  play, and the number of slots follows the body ... The cell gets the same kind of change, with shape choices like rod, star, flat or
 *  long-tailed, and its slot limits follow the shape ... A crest grown on the underside when the head is full is a bug: refuse the placement
 *  and say why"). The screens are checked by eye on notes/round-157/index.html. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Deep } from '../src/deep';
import { PLACE_START } from '../src/places';
import { cellMap, wearGene } from '../src/routeev';
import { seedRun } from '../src/seed';
import { newRun, opened } from '../src/run';
import { addPart, cloneGenome, newGenome, oval, Sim, stats } from '../src/sim';
import { applyMoves, BODY_MOVES, bodyOffer, CELL_FORMS, cellCap, cellFit, formK, seaCap, seaPlace } from '../src/slots';

const sea = () => { seedRun('BODY157'); const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(1, opened([]))); s.toSea(2); s.npcs = []; return s; };
const cellRun = () => { const d = new Deep(1); d.branches = true; d.placesOpen = [...PLACE_START]; d.map = cellMap(d); return d; };
const KEYS = ['speed', 'turn', 'hp', 'sight', 'bite', 'food', 'breathBack', 'dash', 'spines', 'hide'] as const;

test('every body change has a real trade-off: something better and something worse, in play or in room', () => {
  const s = sea(), g0 = oval(s.me.g, s.tier), a = stats(g0, s.tier) as unknown as Record<string, number>, c0 = seaCap(s.tier, g0);
  for (const m of BODY_MOVES) { const g = applyMoves(cloneGenome(g0), m.key === 'fewer' ? ['more', 'fewer'] : [m.key]), b = stats(g, s.tier) as unknown as Record<string, number>, c1 = seaCap(s.tier, g);
    const d = KEYS.map((k) => (k === 'hide' ? -1 : 1) * ((b[k] ?? 0) - (a[k] ?? 0))), room = Object.keys(c0).map((k) => c1[k as keyof typeof c1] - c0[k as keyof typeof c0]);
    if (m.key === 'fewer') continue; /* fewer undoes more: its own test below */
    assert.ok([...d, ...room].some((v) => v > 1e-6), `${m.key} gains nothing`); assert.ok([...d, ...room].some((v) => v < -1e-6), `${m.key} gives nothing up`); }
  const more = applyMoves(cloneGenome(g0), ['more']), fewer = applyMoves(cloneGenome(more), ['fewer']); assert.ok(seaCap(s.tier, more).flanks > seaCap(s.tier, fewer).flanks, 'fewer segments, fewer flanks');
});

test('the places follow the body: segments make flanks, a shield makes head room, legs make belly', () => {
  const s = sea(), g0 = oval(s.me.g, s.tier), c = seaCap(s.tier, g0);
  assert.ok(seaCap(s.tier, applyMoves(cloneGenome(g0), ['more', 'more'])).flanks >= c.flanks + 2);
  assert.equal(seaCap(s.tier, applyMoves(cloneGenome(g0), ['shield'])).head, c.head + 1);
  assert.ok(seaCap(s.tier, applyMoves(cloneGenome(g0), ['flat'])).belly > c.belly);
  // and a place the body made can be filled: a shield head takes a fourth part
  let g = applyMoves(cloneGenome(g0), ['shield']); const cap = seaCap(s.tier, g).head; let n = 0;
  for (const k of ['eye', 'feeler', 'glow', 'crest', 'lens']) { const r = seaPlace(g, s.tier, k as never, 'head', addPart, cloneGenome); if ('g' in r) { g = r.g; n++; } }
  assert.ok(n >= 1 && n <= cap);
});

test('two changes of one kind do not stack, and the offer is only changes the body does not have', () => {
  const s = sea(), g0 = oval(s.me.g, s.tier), g = applyMoves(cloneGenome(g0), ['thin', 'tall']); assert.equal(g.shape, 'fish'); assert.equal(g.sides, 'lobe');
  const h = applyMoves(cloneGenome(g0), ['tall', 'snout']); assert.equal(h.shape, 'snout');
  const o = bodyOffer(applyMoves(cloneGenome(g0), ['shield']), 2, () => 0.3, 9); assert.ok(!o.includes('shield')); assert.ok(o.length >= 3); assert.ok(!bodyOffer(g0, 0, () => 0.3, 9).includes('spines'), 'spines open from the third sea');
});

test('a crest stands on top of the head or not at all, and says why', () => {
  const s = sea(); let g = oval(s.me.g, s.tier);
  for (const k of ['eye', 'feeler', 'lens', 'glow']) { const r = seaPlace(g, s.tier, k as never, 'head', addPart, cloneGenome); if ('g' in r) g = r.g; }
  const r = seaPlace(g, s.tier, 'crest', 'head', addPart, cloneGenome);
  if ('g' in r) assert.equal(r.g.parts[r.g.parts.length - 1].side, -1, 'on top'); else assert.ok(/top|full/.test(r.why), r.why);
  for (let i = 0; i < 30; i++) { const t = applyMoves(cloneGenome(oval(s.me.g, s.tier)), i % 2 ? ['shield'] : []); const q = seaPlace(t, s.tier, 'crest', 'head', addPart, cloneGenome); if ('g' in q) assert.equal(q.g.parts[q.g.parts.length - 1].side, -1); }
});

test('the cell\'s shape: drawn, felt in play, and its places follow it', () => {
  assert.ok(formK('star', 0) > 1.2 && formK('star', Math.PI / 5) < 0.85, 'a star has arms'); assert.ok(formK('rod', 0) > formK('rod', Math.PI / 2) * 1.6, 'a rod is long'); assert.ok(formK('tail', Math.PI) > 2, 'a tail behind');
  const r = cellRun(), rod = cellRun(), star = cellRun(); rod.form = 'rod'; star.form = 'star';
  assert.ok(rod.speed > r.speed * 1.08 && rod.turn < r.turn * 0.9, 'a rod: faster, turns wider');
  for (const d of [r, star]) { d.me.hurt = 0; d.me.hp = 10; d.harm(2, d.me.x + d.me.r, d.me.y, true); } assert.ok(10 - star.me.hp < (10 - r.me.hp) * 0.9, 'a star is bitten less');
  assert.equal(cellCap(1, 'rod').rear, cellCap(1).rear + 1); assert.equal(cellCap(1, 'star').skin, cellCap(1).skin + 2);
  assert.deepEqual(cellFit(['whip', 'jet'], 1, 'round'), ['whip']); assert.deepEqual(cellFit(['whip', 'jet'], 1, 'rod'), ['whip', 'jet']);
  const d = cellRun(); d.form = 'rod'; for (const k of ['whip', 'jet'] as const) d.unlock(k, 1); d.apply(['whip', 'jet']); assert.ok(d.has.has('jet'), 'a rod divides with both at the rear');
  for (const f of CELL_FORMS) assert.ok(f.does.length > 10 && f.science.length > 40, f.key);
  const t = cellRun(), u = cellRun(); t.form = 'tail'; for (const x of [t, u]) { x.me.breath = 1; x.step(1 / 60, { dx: 1, dy: 0, dash: true } as never); } assert.ok(t.me.dashT > u.me.dashT * 1.1, 'a tail dashes farther');
  const w = cellRun(); wearGene(w, 'whip'); assert.ok(w.has.has('whip'));
});
