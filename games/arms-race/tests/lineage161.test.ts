/** Round 161 (the stand-in: "the Campaign as its own full mode ... the cell's shape, its organelles and the choices you made (colony, parasite
 *  farmed, cold light) each give a named Cambrian starting trait ... pick a lineage goal or a hardship at the start, and keep a lineage record across
 *  stages: ancestors and how they died"). The screens are on the round 161 page, from a played campaign; this holds what they rest on. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CELL_TO, Deep } from '../src/deep';
import { CARRY, CELL_HEAT, SEA_HEAT } from '../src/heat';
import { CHOICE_TRAIT, FORM_TRAIT, GOALS, goalMet, HARDS, legacyStats, newLine } from '../src/lineage';
import { PLACE_START } from '../src/places';
import { CELL_EVENTS, cellMap } from '../src/routeev';
import { newRun, opened } from '../src/run';
import { seedRun } from '../src/seed';
import { live, newGenome, Sim } from '../src/sim';
import { WILD_TO } from '../src/wild';

const sea = () => new Sim(newGenome('arrow'), 'normal', 0, newRun(1, opened([])));

test('every hardship lies on both stages as heat modifiers that exist; every goal says what it needs and pays', () => {
  const c = new Set(CELL_HEAT.map((h) => h.key)), s = new Set(SEA_HEAT.map((h) => h.key));
  for (const h of HARDS) { for (const k of h.cell) assert.ok(c.has(k), k); for (const k of h.sea) assert.ok(s.has(k), k); if (h.key !== 'none') assert.ok(h.cell.length && h.sea.length, h.key); }
  for (const g of GOALS) assert.ok(g.need.length > 20 && g.pay > 0, g.key);
  const L = newLine('kin', 'none'); assert.equal(goalMet(L, { tier: 1, won: false, kills: 0 }), false); for (let i = 0; i < 12; i++) L.fore.push({ stage: 'cell', at: 'x', end: 'Divided', died: false, t: i }); assert.equal(goalMet(L, { tier: 1, won: false, kills: 0 }), false, 'round 162: a cell dividing is not a generation'); for (let i = 0; i < 8; i++) L.fore.push({ stage: 'sea', at: 'x', end: 'Bred', died: false, t: i }); assert.ok(goalMet(L, { tier: 1, won: false, kills: 0 }));
  assert.ok(goalMet(newLine('far', 'none'), { tier: 7, won: false, kills: 0 })); assert.ok(goalMet(newLine('hunt', 'none'), { tier: 0, won: false, kills: 40 }));
});

test('every cell shape but round is a named body plan, and the shape is grown on the real hand-off (it was only listed before)', () => {
  for (const f of ['rod', 'star', 'flat', 'tail'] as const) assert.ok(FORM_TRAIT[f]?.name && CARRY[f].moves.length); assert.equal(FORM_TRAIT.round, null);
  const main = fs.readFileSync('src/main.ts', 'utf8'), calls = main.match(/sim\.fromCell\([^;]*?\{ \.\.\.CELL_TO, \.\.\.WILD_TO \}(, CARRY\[d\.form\]\.moves)?/g) ?? [];
  assert.equal(calls.length, 2, 'the card and the hand-off'); for (const c of calls) assert.match(c, /CARRY\[d\.form\]\.moves/);
});

test('the cold light comes up as a glowing organ; the choices hand on traits with numbers behind them', () => {
  assert.equal(CELL_TO.glow, 'glow'); const s = sea(), h = s.fromCell(['glow'], 1, { ...CELL_TO, ...WILD_TO }); assert.deepEqual(h.placed.map(([, p]) => p), ['glow']);
  for (const [k, p] of [['tricho', 'quills'], ['gas', 'chamber'], ['lure', 'lure'], ['jet', 'siphon']]) { const h2 = sea().fromCell([k], 1, { ...CELL_TO, ...WILD_TO }); assert.deepEqual(h2.placed.map(([, q]) => q), [p], k + ' comes up as an organ, not DNA back'); }
  for (const k of ['colony', 'lodgers', 'light', 'hardy', 'bloodied', 'heat']) assert.ok(CHOICE_TRAIT[k].name && CHOICE_TRAIT[k].gives, k);
  const b = { food: 1, hp: 10, sight: 100, heal: 1 }; const x = legacyStats(b, ['lodgers', 'hardy', 'bloodied', 'heat']); assert.equal(x.heal, 1.15); assert.equal(x.food, 1.15); assert.equal(x.hp, 11); assert.ok(Math.abs(x.sight - 110) < 1e-9);
  const r = sea(); const before = r.stat(r.me.g).food; r.run!.legacy = ['lodgers']; assert.ok(Math.abs(r.stat(r.me.g).food / before - 1.15) < 1e-9, 'Sim.stat reads them');
});

test('walling in the parasite is remembered for the hand-off (Gut lodgers)', () => {
  seedRun('LODGE'); const d = new Deep(1); d.branches = true; d.placesOpen = [...PLACE_START]; d.map = cellMap(d);
  const p = CELL_EVENTS.bloomout.picks(d).find((q) => /^Wall it in/.test(q.label))!; p.do(d); assert.equal(d.farmed, true);
});

test('the family line: a cell that divides and bursts, an animal that breeds and is eaten, each a forebear with where and how', () => {
  seedRun('LINE'); const d = new Deep(1), L = newLine('kin', 'lean'); d.line = L; d.divide(); assert.equal(L.fore.length, 1); assert.equal(L.fore[0].end, 'Divided'); assert.equal(L.fore[0].stage, 'cell');
  const s = sea(); s.run!.line161 = L; s.hatch(s.me.g); s.die('Anomalocaris');
  const [, bred, died] = L.fore; assert.equal(bred.end, 'Bred, and its young took over'); assert.equal(died.end, 'Killed by Anomalocaris'); assert.ok(died.died && !bred.died); assert.equal(died.at, s.T.title);
  assert.ok(live(s.me.g).length >= 0);
});

test('the campaign has its own screens: its first screen, the bridge, and the family line on the end screen', () => {
  const h = fs.readFileSync('public/index.html', 'utf8'); for (const id of ['camp', 'c-goals', 'c-hards', 'camp-go', 'bridge', 'b-traits', 'b-beast', 'b-go', 'g-family']) assert.match(h, new RegExp(`id="${id}"`), id);
  const m = fs.readFileSync('src/main.ts', 'utf8'); assert.match(m, /\['camp', m === 'camp'\], \['bridge', m === 'bridge'\]/); assert.match(m, /deepOnly = only === 1 && campNow \? null/);
});
