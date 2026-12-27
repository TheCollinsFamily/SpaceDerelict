/** Round 152 (the stand-in: "make the route through a run a real choice in both games, the way roguelites with a branching map do it ... node
 *  types the player plans around: danger (more hunters but a rare part), a calm place to heal or regrow a lost life, a strange place with a
 *  speculative-biology event and a choice that has a price, a rival or elite, and a bought sea from the tree"). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SITES } from '../src/data';
import { Deep, INVENT, pilot } from '../src/deep';
import { FOSSIL_BOONS, newPurse, shutSeas, spend } from '../src/fossils';
import { PLACE_START, type PlaceKey } from '../src/places';
import { choices, done, KINDS, reach, take, type Route } from '../src/route';
import { CELL_EVENTS, SEA_EVENTS, autoPick, cellArrive, cellMap, seaArrive, seaMap } from '../src/routeev';
import { newRun, opened } from '../src/run';
import { seedRun } from '../src/seed';
import { newGenome, shedFor, Sim } from '../src/sim';

const cellRun = (places: PlaceKey[] = PLACE_START) => { const d = new Deep(1); d.branches = true; d.placesOpen = [...places]; d.map = cellMap(d); return d; };
const seaRun = (bought = false) => { const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(1, opened([]))); const p = { ...newPurse(), have: 999 }; if (bought) for (const b of FOSSIL_BOONS) spend(p, b.key, b.cost); s.shutSeas = shutSeas(p); s.run!.map = seaMap(s); return s; };

/** Checks one map: two or three stops a column, every stop reachable from the start and leading on to the end, no two paths crossing. */
function sound(R: Route, what: string) {
  for (let c = 0; c < R.cols; c++) { const col = R.nodes.filter((n) => n.col === c); assert.ok(col.length >= 2 && col.length <= 3, `${what}: column ${c} has ${col.length}`); }
  assert.equal(reach(R).size, R.nodes.length, `${what}: every stop can be reached`);
  for (const n of R.nodes) if (n.col < R.cols - 1) { assert.ok(n.next.length >= 1, `${what}: ${n.id} leads on`); for (const t of n.next) assert.equal(R.nodes[t].col, n.col + 1); }
  for (const a of R.nodes) for (const b of R.nodes) if (a.col === b.col && a.lane < b.lane) for (const x of a.next) for (const y of b.next) assert.ok(R.nodes[x].lane <= R.nodes[y].lane, `${what}: paths cross from ${a.id} and ${b.id}`);
  assert.ok(R.nodes.some((n) => n.kind === 'strange') && R.nodes.some((n) => n.kind === 'calm'), `${what}: a strange stop and a calm one`);
  assert.ok(R.nodes.filter((n) => n.col === R.cols - 1).some((n) => n.kind === 'rival'), `${what}: a rival before the end`);
  assert.ok(!R.nodes.some((n) => n.col === 0 && (n.kind === 'rival' || n.kind === 'calm')), `${what}: no rival or calm stop first`);
  const evs = R.nodes.filter((n) => n.kind === 'strange').map((n) => n.ev); assert.ok(evs.every(Boolean), `${what}: every strange stop has its event`);
}

test('every map is sound: each stop reached, each leading on, no crossing paths, something to plan around; every painting is there', () => {
  const kinds: Record<string, number> = {}; let crossBought = 0;
  for (let i = 0; i < 150; i++) {
    seedRun('MAP' + i); const d = cellRun(i % 2 ? [...PLACE_START, 'vent', 'dark'] : PLACE_START); sound(d.map!, 'cell ' + i);
    assert.equal(d.map!.cols, 3); if (i % 2 === 0) assert.ok(!d.map!.nodes.some((n) => n.kind === 'bought'), 'no bought stop with nothing bought'); else if (d.map!.nodes.some((n) => n.kind === 'bought')) crossBought++;
    const s = seaRun(i % 2 === 1); sound(s.run!.map!, 'sea ' + i); assert.equal(s.run!.map!.cols, 6);
    for (const n of s.run!.map!.nodes) { const [site, giant] = n.key.split(':'), T = SITES[n.col + 1][+site]; assert.ok(T && T.giants.includes(giant), `sea stop ${n.key} at ${n.col}`); assert.ok(n.sub, 'each sea stop has its year'); if (i % 2 === 0) assert.notEqual(n.kind, 'bought'); }
    for (const n of [...d.map!.nodes, ...s.run!.map!.nodes]) kinds[n.kind] = (kinds[n.kind] ?? 0) + 1;
  }
  console.log('stops of each kind over 300 maps:', JSON.stringify(kinds), '; cell maps with a bought place', crossBought, 'of 75');
  for (const k of KINDS) assert.ok(kinds[k] > 30, `${k} is dealt`); assert.ok(crossBought >= 40);
  for (const g of ['c', 's']) for (const k of KINDS) assert.ok(fs.existsSync(`public/art/rt_${g}_${k}.webp`), `rt_${g}_${k} painted`);
  for (const e of [...Object.values(CELL_EVENTS), ...Object.values(SEA_EVENTS)]) { assert.ok(fs.existsSync(`public/art/${e.art}.webp`), `${e.art} painted`); assert.ok(e.picks.length >= 2 && e.picks.some((p) => p.cost), `${e.key}: a choice with a price`); assert.ok(e.science, `${e.key}: its real biology`); }
});

test('a seeded run makes the same map', () => {
  seedRun('SAME1'); const a = JSON.stringify(cellRun().map); seedRun('SAME1'); assert.equal(JSON.stringify(cellRun().map), a);
  seedRun('SAME1'); const b = JSON.stringify(cellRun().map); seedRun('SAME2'); assert.notEqual(JSON.stringify(cellRun().map), b);
});

test('the cell walks its map: ways on come from the map, and each kind of stop does what its card says', () => {
  seedRun('CELLMAP'); const d = cellRun(); d.divide(); const c = choices(d.map!); assert.deepEqual(d.placeOffer, c.map((n) => n.key), 'the ways on are the map\u2019s');
  assert.throws(() => take(d.map!, d.map!.nodes.find((n) => n.col === 1)!.id), 'no skipping a column');
  /* danger: half again the hunters, a rare gene first at the next division */
  const D = cellRun(); D.map!.nodes[0].kind = 'danger'; D.divide(); D.draft = null; D.goNode(0); assert.equal(D.dangerK, 1.5); assert.ok(D.rare); assert.ok(cellArrive(D, D.arrive!)?.picks[0].gain.includes('rare'));
  D.divide(); assert.ok(D.rareCard && D.draft![0] === D.rareCard, `the rare gene leads the draft: ${D.draft}`); assert.ok(!D.rare);
  /* calm: few hunters; a spare copy */
  const C = cellRun(); C.map!.nodes[1].kind = 'calm'; C.map!.nodes[1].col = 0; C.divide(); C.goNode(1); assert.equal(C.dangerK, 0.6); const was = C.copies; cellArrive(C, C.arrive!)!.picks[1].do(C); assert.equal(C.copies, was + 1);
  /* rival: the Stentor rises early and angry; divide through it and the prize is paid */
  const R = cellRun(); R.map!.nodes[0].kind = 'rival'; R.divide(); R.goNode(0); assert.ok(R.elite); R.draft = null; R.fit = false; R.wild.offer = null; R.arrive = null; R.me.got = R.need * 0.5; R.calm = 0; R.giant = null; for (let i = 0; i < 30 && !R.risers.length; i++) R.step(1 / 30, { x: 0, y: 0, dash: false } as never); assert.ok(R.risers[0]?.boss && R.risers[0].angry, 'the boss rises, angry');
  R.risers = []; R.divide(); assert.equal(R.bonusMicro, 8); assert.ok(R.rareCard);
  /* the events: each pick changes the run as it says */
  const V = cellRun(); const m0 = V.me.max, n0 = Object.keys(V.ulv).length; CELL_EVENTS.virus.picks[0].do(V); assert.equal(V.me.max, m0 - 1); assert.ok(Object.keys(V.ulv).length > n0 || V.unlocked.length > 0, 'a gene written in');
  const G = cellRun(); const need = G.need, cards = G.cards; CELL_EVENTS.drift.picks[0].do(G); assert.equal(G.cards, cards + 1); assert.ok(G.need > need * 1.15);
  const L = cellRun(); const sp = L.speed; CELL_EVENTS.lodger.picks[0].do(L); assert.ok(L.speed < sp, 'slower with the lodger'); assert.ok(L.unlocked.includes('symb'));
  const Y = cellRun(); const cp = Y.copies; Y.me.got = 10; CELL_EVENTS.cyst.picks[1].do(Y); assert.equal(Y.copies, cp + 1); assert.equal(Y.me.got, 5);
  assert.ok(INVENT[1].some((i) => i.key === 'symb'));
});

test('a cell run played by the pilot goes along its map from first stop to last and then to where its kind gather', () => {
  let won = 0; for (let r = 0; r < 4; r++) { seedRun('WALK' + r); const d = cellRun(); d.autoPlace = r; d.onArrive = (x) => { autoPick(cellArrive(x, x.arrive!), x); x.arrive = null; }; let t = 0;
    while (!d.done && !d.lost && t < 1200) { if (d.fit || d.draft || d.placeOffer || d.wild.offer || d.arrive) d.autoFit(); d.step(1 / 30, pilot(d, 1)); t += 1 / 30; d.evs = []; }
    if (d.lost) continue; won++; assert.ok(done(d.map!), `the map walked to its end: ${d.map!.path.join(' > ')}`); assert.equal(d.map!.path.length, 3); assert.equal(d.route[d.route.length - 1], 'gather'); }
  assert.ok(won >= 2, `${won} of 4 won`);
});

test('the Cambrian walks its map: forks are the map\u2019s stops, a danger stop deals a rare part at the moult, events change the line', () => {
  seedRun('SEAMAP'); const s = seaRun(); const c = choices(s.run!.map!); const d = c[0]; d.kind = 'danger'; d.sub = 'hunted'; s.offer(); assert.equal(s.fork!.length, c.length); assert.deepEqual(s.fork!.map((w) => w.node), c.map((n) => n.id));
  s.go(s.fork![0]); assert.equal(s.cond, 'hunted'); assert.equal(s.run!.arrive, d.id); assert.ok(s.run!.rareShed);
  const o = shedFor(s, Math.random); assert.ok(s.rareCard && o[0] === s.rareCard, `the rare part leads the moult: ${o}`); assert.ok(!s.run!.rareShed);
  assert.ok(seaArrive(s, d, 'x')!.picks[0].gain.includes('rare'));
  /* the rival stop is the old one; the calm one gives an egg back */
  const R = seaRun(); const n = choices(R.run!.map!)[1]; n.kind = 'calm'; n.sub = 'refuge'; R.offer(); R.go(R.fork!.find((w) => w.node === n.id)!); assert.equal(R.cond, 'refuge'); const eggs = R.run!.eggs; seaArrive(R, n, 'x')!.picks[0].do(R); assert.equal(R.run!.eggs, eggs + 1);
  for (const x of seaRun().run!.map!.nodes.filter((q) => q.kind === 'rival')) assert.equal(x.sub, 'old');
  /* events: health and DNA move as the card says, and stay with the run */
  const F = seaRun(); const hp = F.stat(F.me.g).hp; SEA_EVENTS.husk.picks[0].do(F); assert.ok(F.stat(F.me.g).hp > hp, 'plates: more health'); assert.ok(F.run!.evK!.sp < 1);
  const T = seaRun(); T.dna = 50; const e0 = T.run!.eggs; assert.ok(SEA_EVENTS.twin.picks[0].can!(T)); SEA_EVENTS.twin.picks[0].do(T); assert.equal(T.run!.eggs, e0 + 1); assert.equal(T.dna, 10); T.dna = 10; assert.ok(!SEA_EVENTS.twin.picks[0].can!(T), 'not without the DNA');
  const M = seaRun(); M.dna = 0; SEA_EVENTS.mat.picks[0].do(M); assert.equal(M.dna, 80);
  /* walked to the end, the map hands the last sea back to the old way */
  const W = seaRun(); for (let t = 0; t < 6; t++) { W.offer(); if (W.fork) W.go(W.fork[t % W.fork.length]); } assert.ok(done(W.run!.map!)); assert.equal(W.tier, 6); W.offer(); assert.ok(!W.fork || W.fork.every((w) => w.node === undefined), 'the last sea is not on the map');
});
