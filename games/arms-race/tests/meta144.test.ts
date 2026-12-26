/** Round 144 (the 17:31 directions: "the rogue light elements and choices of the campaign ... both cell and cambrian can work as their own
 *  games"): what a run leaves for the next ones, what it buys, and the cell stage's branches: where the cell drifts after a division changes who
 *  lives in its water and how hard they bite. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newPurse, earn, spend, owns, fossilsFor, microFor, FOSSIL_BOONS, MICRO_BOONS, STRAIN_COST, openPlaces, knownParts } from '../src/fossils';
import { PLACES, PLACE_START, placeDraw, type PlaceKey } from '../src/places';
import { STRAINS, newCellMeta, startRun } from '../src/cellrun';
import { Deep } from '../src/deep';

test('every run pays, a lost one too, more the farther it got; a boon is bought once, and never on credit', () => {
  assert.ok(fossilsFor({ tier: 0, won: false, fresh: 0 }) > 0, 'a line that dies in the first sea still leaves fossils');
  assert.ok(fossilsFor({ tier: 4, won: false, fresh: 3 }) > fossilsFor({ tier: 1, won: false, fresh: 3 }));
  assert.ok(microFor({ div: 0, won: false, water: 0 }) > 0); assert.ok(microFor({ div: 3, won: false, water: 0 }) > microFor({ div: 1, won: false, water: 0 }));
  assert.ok(microFor({ div: 4, won: true, water: 0, risk: 5 }) > microFor({ div: 4, won: true, water: 0, risk: 1 }), 'the dangerous way pays more');
  const p = newPurse(); earn(p, 30); assert.equal(spend(p, 'egg', 40), false, 'short: nothing bought'); assert.equal(p.have, 30);
  assert.equal(spend(p, 'dna', 25), true); assert.equal(p.have, 5); assert.ok(owns(p, 'dna')); earn(p, 50); assert.equal(spend(p, 'dna', 25), false, 'owned: not bought twice'); assert.equal(p.have, 55); assert.equal(p.all, 80);
});

test('it takes a few runs: the first thing is bought within three ordinary runs, and not all of it', () => {
  const camb = fossilsFor({ tier: 2, won: false, fresh: 4 }), cell = microFor({ div: 2, won: false, water: 0 });
  const cheap = (l: { cost: number }[]) => Math.min(...l.map((b) => b.cost)), sum = (l: { cost: number }[]) => l.reduce((a, b) => a + b.cost, 0);
  assert.ok(cheap(FOSSIL_BOONS) <= 3 * camb, `Cambrian: ${camb} a run, the cheapest ${cheap(FOSSIL_BOONS)}`); assert.ok(sum(FOSSIL_BOONS) > 6 * camb, 'and the Cambrian boons take more than six runs');
  const cellAll = [...MICRO_BOONS, ...Object.values(STRAIN_COST).map((cost) => ({ cost: cost! }))];
  assert.ok(cheap(cellAll) <= 3 * cell, `cell: ${cell} a run, the cheapest ${cheap(cellAll)}`); assert.ok(sum(cellAll) > 6 * cell);
  for (const s of STRAINS) if (s.key !== 'plain') assert.ok(STRAIN_COST[s.key], `${s.name} has a price as well as its deed`);
  const p = newPurse(); earn(p, 100); spend(p, 'place:dark', 25); spend(p, 'know:plate', 20);
  assert.deepEqual(openPlaces(p, PLACE_START), [...PLACE_START, 'dark']); assert.deepEqual(knownParts(p), ['plate']);
});

test('the ways on: distinct, never the place the cell is in, as many as asked while there are enough', () => {
  let s = 1; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 200; i++) { const w = placeDraw(PLACE_START, 'sun', 2, r); assert.equal(w.length, 2); assert.equal(new Set(w).size, 2); assert.ok(!w.includes('sun')); }
  assert.equal(placeDraw(['mat', 'sun'], 'mat', 3, r).length, 1, 'only what is open');
});

/** A cell run's water filled as a place: how many of a kind live round the cell. */
const census = (k: PlaceKey) => { const d = new Deep(1); d.branches = true; d.goPlace(k); const n: Record<string, number> = {}; for (const t of d.things) n[t.k] = (n[t.k] ?? 0) + 1; return n; };
test('a place changes who lives there: the sunlit shallows are green, the dark under the mat is full of amoebas and forams', () => {
  const sun = census('sun'), dark = census('dark'), mat = census('mat'), clear = census('clear');
  assert.ok((sun.alga ?? 0) > 2 * (dark.alga ?? 0), `algae: sun ${sun.alga}, dark ${dark.alga}`);
  assert.ok((dark.amoeba ?? 0) > (mat.amoeba ?? 0) && (dark.foram ?? 0) > (mat.foram ?? 0), `amoebas ${dark.amoeba} vs ${mat.amoeba}, forams ${dark.foram} vs ${mat.foram}`);
  const hunters = (n: Record<string, number>) => ['didi', 'lacry', 'helio', 'coleps', 'suct', 'vamp', 'amoeba'].reduce((a, k) => a + (n[k] ?? 0), 0);
  assert.ok(hunters(clear) < hunters(mat), `hunters in open water ${hunters(clear)}, over the mat ${hunters(mat)}`);
});

test('a place changes how hard it bites; a division in a branching run offers the ways on, and the pilot takes one', () => {
  const hit = (k: PlaceKey) => { const d = new Deep(1); d.place = k; d.me.hurt = 0; const hp = d.me.hp; d.harm(1, d.me.x + 10, d.me.y, false); return hp - d.me.hp; };
  assert.ok(Math.abs(hit('crowd') - hit('mat') * PLACES.crowd.hurt) < 1e-9); assert.ok(hit('clear') < hit('mat'));
  const d = new Deep(1); d.branches = true; d.ways = 3; d.divide(); assert.equal(d.placeOffer?.length, 3); assert.ok(!d.placeOffer!.includes('mat'));
  d.autoPlace = 1; const want = d.placeOffer![1]; d.autoFit(); assert.equal(d.place, want); assert.deepEqual(d.route, ['mat', want]); assert.equal(d.placeOffer, null);
  const kid = new Deep(1); kid.divide(); assert.equal(kid.placeOffer, null, 'no branches unless the run asks (the children\u2019s page never does)');
});

test('the two new cells start with their part, a life less, and the bought life back', () => {
  for (const [k, part] of [['whip', 'whip'], ['amoeboid', 'pseudo']] as const) { const d = new Deep(1), base = new Deep(1); startRun(base, 'plain', 0); startRun(d, k, 0); assert.ok(d.has.has(part)); assert.equal(d.me.max, base.me.max - 1); const e = new Deep(1); e.lifeK = 1; startRun(e, k, 0); assert.equal(e.me.max, base.me.max); }
  assert.deepEqual(newCellMeta().open, ['plain'], 'only the plain cell is open on a first run');
});
