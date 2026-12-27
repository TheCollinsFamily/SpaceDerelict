/** Round 153 (the stand-in: "make the strange stops into real choices about the body ... Every strange event changes the animal: it grafts on,
 *  swaps or loses a part ... Each option has a visible gain and a real price ... Map fixes: ... No sea name repeats within a run"). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Deep } from '../src/deep';
import { newPurse, shutSeas } from '../src/fossils';
import { PLACE_START } from '../src/places';
import { CELL_EVENTS, SEA_EVENTS, cellMap, eventCard, seaMap, graft, wearGene } from '../src/routeev';
import { SITES } from '../src/data';
import { newRun, opened } from '../src/run';
import { seedRun } from '../src/seed';
import { live, newGenome, Sim } from '../src/sim';

const cellRun = () => { const d = new Deep(1); d.branches = true; d.placesOpen = [...PLACE_START]; d.map = cellMap(d); return d; };
const seaRun = () => { const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(1, opened([]))); s.shutSeas = shutSeas({ ...newPurse(), have: 999 }); s.run!.map = seaMap(s); return s; };
/** What can be seen of a cell: the parts it wears, its lodgers, its size, its cells, its organelles. */
const cellLook = (d: Deep) => JSON.stringify({ has: [...d.has].sort(), g: [...d.guests].sort(), r: d.me.r.toFixed(2), cells: d.cells, org: d.org });
/** What can be seen of an animal: its parts and where they sit, its length and girth. */
const seaLook = (s: Sim) => JSON.stringify({ p: live(s.me.g).map((p) => p.k + p.side).sort(), len: s.me.g.len.toFixed(3), girth: s.me.g.girth.map((v) => v.toFixed(3)) });

test('every strange event, every pick, changes how the cell or the animal looks, and costs something', () => {
  const bodies: string[][] = [[], ['whip', 'eyespot'], ['shell', 'darts', 'taste'], ['pseudo', 'mouth']];
  for (const e of Object.values(CELL_EVENTS)) for (const genes of bodies) {
    const n = e.picks(cellRun()).length; assert.ok(n >= 2);
    for (let i = 0; i < n; i++) { seedRun('EV' + e.key + i); const d = cellRun(); for (const k of genes) wearGene(d, k as never); const a = eventCard(e, d), p = a.picks[i]; if (p.can && !p.can(d)) continue;
      assert.ok(p.gain && p.cost, `${e.key} ${p.label}: a gain and a price`); const was = cellLook(d), cyst = e.key === 'cyst' && i === 1; p.do(d);
      if (!cyst) assert.notEqual(cellLook(d), was, `${e.key} / ${p.label} on [${genes}]: the cell looks different`); else assert.ok(d.nextGiant > 0, 'the giant comes: it is on screen'); }
  }
  const kits: string[][] = [[], ['hooks', 'eye'], ['plate', 'feeler', 'spine'], ['mandible', 'stalk', 'flaps']];
  for (const e of Object.values(SEA_EVENTS)) for (const parts of kits) {
    const n = e.picks(seaRun()).length; assert.ok(n >= 2);
    for (let i = 0; i < n; i++) { seedRun('SE' + e.key + i); const s = seaRun(); for (const k of parts) graft(s, k as never); const a = eventCard(e, s), p = a.picks[i]; if (p.can && !p.can(s)) continue;
      assert.ok(p.gain && p.cost, `${e.key} ${p.label}: a gain and a price`); const was = seaLook(s); p.do(s); s.refresh();
      assert.notEqual(seaLook(s), was, `${e.key} / ${p.label} on [${parts}]: the animal looks different`); assert.ok(s.me.hp > 0); }
  }
});

test('a swap really swaps: the mat makes your mouth a radula, the drift writes over a gene, the twin mirrors a part', () => {
  const s = seaRun(); graft(s, 'hooks'); assert.ok(live(s.me.g).some((p) => p.k === 'hooks')); eventCard(SEA_EVENTS.mat, s).picks[0].do(s);
  const ks = live(s.me.g).map((p) => p.k); assert.ok(ks.includes('rasp') && !ks.includes('hooks'), `mouth swapped: ${ks}`);
  const d = cellRun(); wearGene(d, 'eyespot'); const a = eventCard(CELL_EVENTS.drift, d); assert.match(a.picks[0].cost, /eyespot/i); a.picks[0].do(d); assert.ok(!d.has.has('eyespot') && !d.ulv.eyespot, 'the eyespot is gone for good');
  const t = seaRun(); graft(t, 'hooks'); graft(t, 'flaps'); const tw = eventCard(SEA_EVENTS.twin, t).picks[1], nm = /a second (.+), on/.exec(tw.gain)?.[1]; assert.ok(nm, `the twin names its part: ${tw.gain}`); const n0 = live(t.me.g).length; tw.do(t); assert.equal(live(t.me.g).length, n0 + 1, `a second ${nm}`);
});

test('no sea name repeats within a run, over many maps; the cell may come back to a kind of water', () => {
  for (let i = 0; i < 200; i++) { seedRun('UNIQ' + i); const s = seaRun(); const names = s.run!.map!.nodes.map((n) => SITES[n.col + 1][+n.key.split(':')[0]].title); assert.equal(new Set(names).size, names.length, `run ${i}: ${names.join(', ')}`); }
});
