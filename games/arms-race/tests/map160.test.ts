/** Round 160 (the stand-in: "Build it out in both games the way Slay the Spire's map works: several lanes that branch and rejoin ... every stop name
 *  and icon in both games' maps is readable with no overlap ... some event picks should leave something that shows on the map later ... a parasite
 *  you carried becomes a later stop, the eggs you stole bring a hunting parent onto your path, or a colony cell opens a new branch"). How the maps
 *  look at 1024 x 768 is checked on the proof page (no two stops' faces or names overlap there); this holds what that rests on. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Deep } from '../src/deep';
import { newPurse, shutSeas } from '../src/fossils';
import { PLACE_START } from '../src/places';
import { CELL_EVENTS, SEA_EVENTS, CELL_EVENT_KEYS, SEA_EVENT_KEYS, cellMap, seaMap, eventCard, graft, seaArrive, MARKS, addBranch } from '../src/routeev';
import { choices, mapHtml, reach, take } from '../src/route';
import { newRun, opened } from '../src/run';
import { seedRun } from '../src/seed';
import { live, newGenome, Sim } from '../src/sim';

const seaRun = () => { const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(1, opened([]))); s.shutSeas = shutSeas({ ...newPurse(), have: 999 }); s.run!.map = seaMap(s); return s; };
const cellRun = () => { const d = new Deep(1); d.branches = true; d.placesOpen = [...PLACE_START]; d.map = cellMap(d); return d; };
const pick = <T,>(e: { picks: (x: T) => { label: string; do: (x: T) => void }[] }, x: T, re: RegExp) => { const p = e.picks(x).find((q) => re.test(q.label)); assert.ok(p, `a pick like ${re}`); p!.do(x); };
const sound = (R: { nodes: { col: number; lane: number; next: number[] }[]; cols: number }) => {
  const seen = new Set<string>(); for (const n of R.nodes) { const k = n.col + ':' + n.lane; assert.ok(!seen.has(k), `two stops at ${k}`); seen.add(k); }
  for (const n of R.nodes) if (n.col < R.cols - 1) assert.ok(n.next.length >= 1, 'every stop leads on');
};

test('the cell map has four lanes; most columns offer three or four stops, and paths branch and rejoin', () => {
  let wide = 0, joins = 0;
  for (let i = 0; i < 40; i++) { seedRun('LANES' + i); const d = cellRun(), R = d.map!; assert.equal(R.lanes, 4); sound(R);
    for (let c = 0; c < R.cols; c++) if (R.nodes.filter((n) => n.col === c).length >= 3) wide++;
    for (const n of R.nodes) if (R.nodes.filter((m) => m.next.includes(n.id)).length >= 2) joins++; }
  assert.ok(wide >= 80, `columns of three or four: ${wide} of 120`); assert.ok(joins >= 80, `stops two paths rejoin at: ${joins}`);
  seedRun('LANES3'); const s = seaRun(); assert.equal(s.run!.map!.lanes, 3); sound(s.run!.map!);
});

test('a map is drawn as tall as its lanes need, with no stop pushed off its lane, and a stop an earlier pick left carries its tag', () => {
  seedRun('HTML'); const d = cellRun(), R = d.map!; R.nodes[R.nodes.length - 1].mark = 'bloom';
  const h = mapHtml(R, { game: 'c', pick: true, label: () => 'x', mark: (n) => MARKS[n.mark!].short, start: { name: 's', art: '' }, end: { name: 'e', art: '' } });
  assert.match(h, /--lanes:4/); assert.match(h, /class="rmark">Parasite</);
  for (const m of h.matchAll(/class="rn [^"]*" data-n="(\d+)" style="left:[\d.]+%;top:([\d.]+)%/g)) { const n = R.nodes[+m[1]]; assert.ok(Math.abs(+m[2] - ((n.lane + 0.5) / R.lanes) * 100) < 1e-6, 'on its lane'); }
  const css = fs.readFileSync('public/style.css', 'utf8'); assert.match(css, /\.rmap \{[^}]*height: calc\(var\(--lanes, 3\) \* var\(--lh\)/);
});

test('eating another animal\u2019s eggs puts her mother on a stop two seas on that you can still reach; her stop says so', () => {
  seedRun('MOTHER'); const s = seaRun(), R = s.run!.map!; pick(SEA_EVENTS.clutch, s, /^Eat them/);
  const m = R.nodes.filter((n) => n.mark === 'mother'); assert.equal(m.length, 1); assert.equal(m[0].kind, 'danger'); assert.equal(m[0].sub, 'hunted'); assert.equal(m[0].col, 1); assert.ok(reach(R).has(m[0].id));
  const a = seaArrive(s, m[0], 'Chengjiang')!; assert.equal(a.name, 'The eggs\u2019 mother'); assert.match(a.line, /mother of the eggs you ate/);
  assert.match(eventCard(SEA_EVENTS.clutch, seaRun()).picks[0].cost, /two seas on, a hunting ground on your map is hers/);
});

test('the fluke you carry gets off two seas on, and letting it go takes the part it grew', () => {
  seedRun('FLUKE'); const s = seaRun(), R = s.run!.map!; pick(SEA_EVENTS.fluke, s, /^Carry it/);
  const grew = s.run!.fluke; assert.ok(grew && live(s.me.g).some((q) => q.k === grew), `it grew ${grew}`);
  const m = R.nodes.find((n) => n.mark === 'fluke')!; assert.equal(m.kind, 'strange'); assert.equal(m.ev, 'flukeout');
  const via = choices(R).find((n) => n.next.includes(m.id))!; take(R, via.id); take(R, m.id);
  const a = eventCard(SEA_EVENTS.flukeout, s); a.picks[0].do(s); assert.ok(!live(s.me.g).some((q) => q.k === grew), 'the part went with it');
});

test('the burst giant\u2019s parasite blooms in you two waters on; the follow-on events are never dealt at random', () => {
  seedRun('BLOOM'); const d = cellRun(), R = d.map!; pick(CELL_EVENTS.broth, d, /^Gorge/);
  const m = R.nodes.find((n) => n.mark === 'bloom')!; assert.equal(m.kind, 'strange'); assert.equal(m.ev, 'bloomout'); assert.ok(reach(R).has(m.id));
  assert.ok(!CELL_EVENT_KEYS.includes('bloomout') && !SEA_EVENT_KEYS.includes('flukeout'));
  for (let i = 0; i < 30; i++) { seedRun('DEAL' + i); for (const n of [...cellRun().map!.nodes, ...seaRun().run!.map!.nodes]) assert.ok(n.ev !== 'bloomout' && n.ev !== 'flukeout'); }
  for (const k of ['ev_bloomout', 'ev_flukeout']) assert.ok(fs.existsSync(`public/art/${k}.webp`), k);
});

test('a colony cell opens a new branch: a rich water joined from where the cell is, leading on', () => {
  seedRun('COLONY'); const d = cellRun(), R = d.map!; const first = choices(R)[0]; d.goNode(first.id); d.form = 'star';
  const before = R.nodes.length; pick(CELL_EVENTS.mate, d, /lock arms/);
  assert.equal(R.nodes.length, before + 1); const n = R.nodes[before]; assert.equal(n.mark, 'colony'); assert.equal(n.kind, 'feast'); assert.equal(n.col, first.col + 1);
  assert.ok(choices(R).some((x) => x.id === n.id), 'it is a way on from here'); assert.ok(n.next.length >= 1, 'and it leads on'); sound(R);
  seedRun('COLONY2'); const e = cellRun(); assert.ok(addBranch(e), 'from the start too'); sound(e.map!);
});
