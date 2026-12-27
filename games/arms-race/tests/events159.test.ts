/** Round 159 (the stand-in: "at least 8 written events per game, each with 2–3 options. Every option has a visible cost and payoff ... Some options
 *  only appear for certain parts or body plans ... have each card say what that stop offers this run"). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Deep } from '../src/deep';
import { newPurse, shutSeas } from '../src/fossils';
import { PLACE_START } from '../src/places';
import { CELL_EVENTS, SEA_EVENTS, cellMap, eventCard, seaMap, graft, wearGene, CELL_EVENT_KEYS, SEA_EVENT_KEYS } from '../src/routeev';
import { newRun, opened } from '../src/run';
import { seedRun } from '../src/seed';
import { live, newGenome, Sim } from '../src/sim';

const seaRun = () => { const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(1, opened([]))); s.shutSeas = shutSeas({ ...newPurse(), have: 999 }); s.run!.map = seaMap(s); return s; };
const cellRun = () => { const d = new Deep(1); d.branches = true; d.placesOpen = [...PLACE_START]; d.map = cellMap(d); return d; };
const seaPrint = (s: Sim) => JSON.stringify([s.dna, Math.round(s.me.hp * 100), s.run!.eggs, s.run!.evK, live(s.me.g).map((p) => p.k).sort(), s.me.g.len, (s.me.g as any).lost?.length ?? 0]);
const cellPrint = (d: Deep) => JSON.stringify([Math.round(d.me.got * 100), d.me.hp, d.me.max, d.spK, d.needK, d.lifeK, d.cells, [...d.has].sort(), d.nextGiant, d.me.r, d.org]);

test('each game has at least 8 events, each with 2 or 3 choices, and every choice names what it gives and what it costs', () => {
  assert.ok(CELL_EVENT_KEYS.length >= 8, `cell: ${CELL_EVENT_KEYS}`); assert.ok(SEA_EVENT_KEYS.length >= 8, `sea: ${SEA_EVENT_KEYS}`);
  for (const k of SEA_EVENT_KEYS) { seedRun('EV' + k); const s = seaRun(); graft(s, 'gill'); graft(s, 'lure'); const a = eventCard(SEA_EVENTS[k], s);
    assert.ok(a.picks.length >= 2 && a.picks.length <= 3, `${k}: ${a.picks.length}`); for (const p of a.picks) { assert.ok(p.gain.length > 4, `${k} ${p.label}: gain`); assert.ok(p.cost.length > 4, `${k} ${p.label}: cost`); }
    assert.ok(fs.existsSync(`public/art/${SEA_EVENTS[k].art}.webp`), `${k}: its picture`); }
  for (const k of CELL_EVENT_KEYS) { seedRun('EV' + k); const d = cellRun(); wearGene(d, 'eyespot'); const a = eventCard(CELL_EVENTS[k], d);
    assert.ok(a.picks.length >= 2 && a.picks.length <= 3, `${k}: ${a.picks.length}`); for (const p of a.picks) { assert.ok(p.gain.length > 4, `${k} ${p.label}: gain`); assert.ok(p.cost.length > 4, `${k} ${p.label}: cost`); }
    assert.ok(fs.existsSync(`public/art/${CELL_EVENTS[k].art}.webp`), `${k}: its picture`); }
});

test('every choice of every event changes the run: what it says happens', () => {
  for (const k of SEA_EVENT_KEYS) { seedRun('DO' + k); const n = eventCard(SEA_EVENTS[k], seaRun()).picks.length; for (let i = 0; i < n; i++) { seedRun('DO' + k); const s = seaRun(); s.dna = 100; s.me.hp = s.me.st.hp * 0.9; const before = seaPrint(s); const a = eventCard(SEA_EVENTS[k], s); a.picks[i].do(s); assert.notEqual(seaPrint(s), before, `${k}: ${a.picks[i].label}`); } }
  for (const k of CELL_EVENT_KEYS) { seedRun('DO' + k); const n = eventCard(CELL_EVENTS[k], cellRun()).picks.length; for (let i = 0; i < n; i++) { seedRun('DO' + k); const d = cellRun(); wearGene(d, 'eyespot'); d.me.hp = d.me.max - 1; const before = cellPrint(d); const a = eventCard(CELL_EVENTS[k], d); a.picks[i].do(d); assert.notEqual(cellPrint(d), before, `${k}: ${a.picks[i].label}`); } }
});

test('a body plan or a part opens a choice only the animal that has it is dealt', () => {
  const labels = (k: string, set: (s: Sim) => void) => { seedRun('PL' + k); const s = seaRun(); set(s); return eventCard(SEA_EVENTS[k], s).picks.map((p) => p.label).join(' | '); };
  assert.doesNotMatch(labels('crevice', () => {}), /Shield crawler|Long body/);
  assert.match(labels('crevice', (s) => { s.run!.plan = 'crawler'; }), /Shield crawler: wedge in/);
  assert.match(labels('crevice', (s) => { s.run!.plan = 'serpent'; }), /Long body: slip through/);
  assert.match(labels('carcass', (s) => { s.run!.plan = 'crawler'; }), /Shield crawler: moult inside/);
  assert.doesNotMatch(labels('upwell', () => {}), /Gills/); assert.match(labels('upwell', (s) => { graft(s, 'gill'); }), /Gills: breathe/);
  assert.match(labels('clutch', (s) => { graft(s, 'lure'); }), /Lure: bait/); assert.match(labels('clutch', (s) => { s.run!.plan = 'torpedo'; }), /Torpedo: snatch/);
  const cl = (k: string, set: (d: Deep) => void) => { seedRun('PC' + k); const d = cellRun(); set(d); return eventCard(CELL_EVENTS[k], d).picks.map((p) => p.label).join(' | '); };
  assert.doesNotMatch(cl('swarm', () => {}), /lure/i); assert.match(cl('swarm', (d) => wearGene(d, 'lure')), /Sweet lure: call the swarm/);
  assert.match(cl('broth', (d) => wearGene(d, 'pseudo')), /False feet/); assert.match(cl('snare', (d) => wearGene(d, 'zap')), /Charged skin/);
  assert.doesNotMatch(cl('mate', () => {}), /lock arms/); assert.match(cl('mate', (d) => { d.form = 'star'; }), /Star shape: lock arms/);
});

test('a shed limb leaves a stump and makes you faster; the shield crawler wedges in and keeps every part', () => {
  seedRun('SHED'); const s = seaRun(); graft(s, 'hooks'); graft(s, 'eye'); const n = live(s.me.g).length, sp = s.run!.evK?.sp ?? 1; eventCard(SEA_EVENTS.crevice, s).picks[0].do(s);
  assert.equal(live(s.me.g).length, n - 1); assert.ok((s.me.g.lost ?? []).length >= 1); assert.ok(s.run!.evK!.sp > sp);
  seedRun('SHED'); const c = seaRun(); c.run!.plan = 'crawler'; graft(c, 'hooks'); const m = live(c.me.g).length; c.dna = 50; const a = eventCard(SEA_EVENTS.crevice, c), p = a.picks.find((x) => /wedge/.test(x.label))!; p.do(c);
  assert.ok(live(c.me.g).length >= m, 'no part lost'); assert.equal((c.me.g.lost ?? []).length, 0); assert.equal(c.dna, 25);
});
