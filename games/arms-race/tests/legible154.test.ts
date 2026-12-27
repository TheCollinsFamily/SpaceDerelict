/** Round 154 (the stand-in: "make the parts on both creatures easy to read ... each graftable part needs its own clear shape, size and colour at
 *  normal play zoom ... Losing a part should leave a visible scar or stump"). The drawing itself is checked by eye on the proof page; this
 *  holds what it rests on: a lost part is remembered where it stood, and every part an event can give is drawn bigger on your own animal. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Deep } from '../src/deep';
import { PART } from '../src/data';
import { newPurse, shutSeas } from '../src/fossils';
import { PLACE_START } from '../src/places';
import { CELL_EVENTS, SEA_EVENTS, cellMap, eventCard, seaMap, graft, wearGene } from '../src/routeev';
import { newRun, opened } from '../src/run';
import { seedRun } from '../src/seed';
import { live, newGenome, Sim } from '../src/sim';

const seaRun = () => { const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(1, opened([]))); s.shutSeas = shutSeas({ ...newPurse(), have: 999 }); s.run!.map = seaMap(s); return s; };
const cellRun = () => { const d = new Deep(1); d.branches = true; d.placesOpen = [...PLACE_START]; d.map = cellMap(d); return d; };

test('a part an event takes leaves a stump where it stood (the Cambrian) or a scar (the cell), and the stump survives a saved copy', () => {
  seedRun('LOST'); const s = seaRun(); graft(s, 'hooks'); graft(s, 'eye'); eventCard(SEA_EVENTS.mat, s).picks[0].do(s);
  const lost = s.me.g.lost ?? []; assert.ok(lost.some((q) => q.k === 'hooks'), `the hooks' stump: ${JSON.stringify(lost)}`); for (const q of lost) assert.ok(q.s >= 0 && q.s <= 1);
  assert.deepEqual(JSON.parse(JSON.stringify(s.me.g)).lost, lost, 'kept in the genome, so a save keeps it');
  const d = cellRun(); wearGene(d, 'eyespot'); eventCard(CELL_EVENTS.drift, d).picks[0].do(d); assert.ok(d.scars.includes('eyespot'), 'the eyespot leaves a scar');
  const w = cellRun(); wearGene(w, 'whip'); eventCard(CELL_EVENTS.spiro, w).picks[0].do(w); assert.ok(w.scars.includes('whip') && w.guests.includes('spiro'));
});

test('every part an event can grow is drawn bigger and ringed on your own animal', () => {
  const src = fs.readFileSync('src/draw.ts', 'utf8'), m = /export const LEGIBLE[^=]*= \{([^}]*)\}/.exec(src); assert.ok(m, 'the LEGIBLE table');
  const leg = Object.fromEntries([...m![1].matchAll(/(\w+): ([\d.]+)/g)].map((x) => [x[1], +x[2]]));
  const given = new Set<string>(); for (const e of Object.values(SEA_EVENTS)) for (let i = 0; i < 2; i++) { const s = seaRun(); graft(s, 'hooks'); graft(s, 'feeler'); const before = new Set(live(s.me.g).map((q) => q.k)); eventCard(e, s).picks[i].do(s); for (const q of live(s.me.g)) if (!before.has(q.k)) given.add(q.k); }
  assert.ok(given.size >= 4, `parts events grow: ${[...given]}`);
  for (const k of given) { if (PART[k as never]?.group === 'Movement') continue; assert.ok((leg[k] ?? 1) >= 1.4, `${k} drawn at ${leg[k] ?? 1}x on your animal`); }
  for (const k of ['spot', 'leech', 'guard', 'glow', 'plate', 'hooks', 'rasp', 'eye']) assert.ok(leg[k] >= 1.4, `${k}: ${leg[k]}`);
  assert.match(src, /KIND_COL\[PART\[q\.k\]\.group\]/, 'each part ringed in its kind\u2019s colour');
});
