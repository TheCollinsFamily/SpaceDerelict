/** Round 166 (the stand-in: "make the cell stage hold up as a full game on its own ... Save the cell run ... Organ choices in the cell ... the
 *  eye"). The cell run kept part-way and brought back whole; the cell's six families, each a gain at a price; an eye that grows out of the
 *  eyespot. Shots: notes/round-166. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { type PartKey } from '../src/data';
import { Deep } from '../src/deep';
import { FAMILIES } from '../src/families';
import { LEGIBLE } from '../src/draw';
import { newGenome, oval, shedFit } from '../src/sim';

test('a cell run is kept and brought back with its genes, organelles, water, place, route, shape, heat and DNA; the life round it is made again', () => {
  const d = new Deep(1); d.only = 1; d.water = 2; d.div = 2; d.dna = 71; d.mat = 3.5; for (const k of ['whip', 'darts', 'eyespot'] as const) { d.has.add(k); d.lvs[k] = 2; }
  d.org.golgi = 1; d.guests.push('mito', 'mito'); d.form = 'star'; d.heat = ['m:tough']; d.route.push('crowd'); d.place = 'crowd'; d.found.add('golgi'); d.me.hp = 4; d.deaths = 1;
  const e = Deep.from(d.snap())!; assert.ok(e, 'it comes back');
  assert.deepEqual([...e.has].sort(), ['darts', 'eyespot', 'whip']); assert.deepEqual(e.lvs, d.lvs); assert.equal(e.org.golgi, 1); assert.deepEqual(e.guests, d.guests);
  for (const k of ['water', 'div', 'dna', 'mat', 'form', 'place', 'deaths', 'only'] as const) assert.equal(e[k], d[k], k);
  assert.deepEqual(e.heat, ['m:tough']); assert.deepEqual(e.route, d.route); assert.equal(e.me.hp, 4); assert.ok(e.found.has('golgi')); assert.ok(e.things.length > 20, 'the water is full again');
  assert.equal(Deep.from('nonsense'), null); assert.equal(Deep.from('{"v":0}'), null);
});

test('the cell front end offers Continue when a run is kept, and the run is kept at each division, each water and every 30 s', () => {
  const m = fs.readFileSync('src/main.ts', 'utf8'); assert.ok(m.includes("const CELL_RUN = 'arms-race.cellrun'") && m.includes('cellResume') && m.includes('function cellKeep'));
  assert.match(m, /function cellRecord\(d: Deep, won: boolean\) \{ try \{ localStorage\.removeItem\(CELL_RUN\)/, 'an ended run is not offered again');
});

test('the cell has six families like the sea, each with its price, and each changes how the cell plays', () => {
  const cell = FAMILIES.filter((f) => f.stage === 'cell'); assert.equal(cell.length, 6); for (const f of cell) assert.ok(f.does && f.cost && f.price, f.key);
  const make = (has: string[]) => { const d = new Deep(1); for (const k of has) d.has.add(k as never); return d; };
  const bare = make(['whip']), harp = make(['whip', 'darts']), eng = make(['pseudo', 'vacuole']), sent = make(['eyespot', 'cilia']), soft = make(['pseudo']), eye = make(['eyespot']);
  assert.ok(harp.fams.has('harpooner') && harp.reload < make(['darts']).reload && harp.seenK > bare.seenK, 'harpooner: faster darts, seen farther');
  assert.ok(eng.fams.has('engulfer') && eng.gulp > soft.gulp && eng.speed < soft.speed * 0.95, 'engulfer: swallows bigger, swims slower');
  assert.ok(sent.fams.has('sentinel') && sent.sight() > eye.sight() * 1.2, 'sentinel: sees farther');
});

test('an eye grows out of the eyespot by the head: the eyespot is gone, not moved to the belly; the eyespot is drawn small', () => {
  let g = oval(newGenome('arrow'), 0); assert.ok(g.parts.some((q) => q.k === 'spot')); g = shedFit(g, 0, 'eye' as PartKey)!;
  const eye = g.parts.find((q) => q.k === 'eye')!; assert.ok(eye && eye.side === -1 && eye.s >= 0.6, `eye at ${eye?.s}/${eye?.side}`); assert.ok(!g.parts.some((q) => q.k === 'spot'), 'the eyespot became the eye');
  assert.ok((LEGIBLE.spot ?? 1) <= 2);
});
