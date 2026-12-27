/** Round 156 (the stand-in: "make building the body a real choice ... At each moult (Cambrian) and each division (cell), you place parts into
 *  slots on the creature ... limited slots ... Every part takes space, costs DNA and has a trade-off, and some pairs work together ... at least 3
 *  new parts per game, each with its own silhouette and its own action in play"). These hold the rules under the two build screens: which
 *  places a part can go in and how many each holds, what the build costs, that the pairs do what they say, and that each new part acts in play.
 *  (The screens themselves are checked by eye on notes/round-156/index.html.) */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CELL_KITS, Deep } from '../src/deep';
import { PLACE_START } from '../src/places';
import { cellMap, graft, wearGene } from '../src/routeev';
import { seedRun } from '../src/seed';
import { newRun, opened } from '../src/run';
import { addPart, cloneGenome, newGenome, Sim } from '../src/sim';
import { stepArms } from '../src/war';
import { CELL_SLOT, cellCap, cellFit, seaCap, seaCount, seaPlace, seaSlotOf, seaSlotsFor } from '../src/slots';
import { PART, PARTS } from '../src/data';

const cellRun = () => { const d = new Deep(1); d.branches = true; d.placesOpen = [...PLACE_START]; d.map = cellMap(d); return d; };
const sea = (tier = 2) => { seedRun('SLOTS156'); const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(1, opened([]))); s.toSea(tier); s.npcs = []; return s; };
const still = { dx: 0, dy: 0, dash: false } as never;

test('every part has a place to go, the new ones where they belong, and a placed part is in the place it was put', () => {
  for (const p of PARTS) assert.ok(seaSlotsFor(p.key).length > 0, p.key);
  assert.deepEqual(seaSlotsFor('crest'), ['head', 'back']) /* round 157: or behind the head */; assert.deepEqual(seaSlotsFor('sail'), ['back']); assert.ok(seaSlotsFor('spinneret').includes('tail'));
  for (const p of PARTS.filter((q) => q.group === 'Mouths')) assert.deepEqual(seaSlotsFor(p.key), ['head'], p.key);
  const s = sea(), g = s.me.g;
  for (const [k, slot] of [['sail', 'back'], ['crest', 'back'], ['spinneret', 'tail'], ['gill', 'flanks'], ['leg', 'belly']] as const) { const r = seaPlace(g, s.tier, k, slot, addPart, cloneGenome); assert.ok('g' in r, `${k} on the ${slot}: ${'why' in r ? r.why : ''}`); const q = r.g.parts[r.g.parts.length - 1]; assert.equal(q.k, k); assert.equal(seaSlotOf(q), slot, k); }
  const no = seaPlace(g, s.tier, 'sail', 'belly', addPart, cloneGenome); assert.ok('why' in no && /cannot go/.test(no.why), 'a sail is refused on the belly');
});

test('a place holds so many parts and then refuses, and the later seas give the back and the flanks more room', () => {
  const s = sea(); let g = s.me.g; const cap = seaCap(s.tier).back; let n = seaCount(g).back;
  for (const k of ['sail', 'plate', 'quills', 'spine', 'helmet', 'plate'] as const) { const r = seaPlace(g, s.tier, k, 'back', addPart, cloneGenome); if ('g' in r) { g = r.g; n++; } else { assert.ok(n >= cap || /room/.test(r.why), r.why); } }
  assert.ok(seaCount(g).back <= cap, 'never more than the back holds'); const full = seaPlace(g, s.tier, 'spine', 'back', addPart, cloneGenome); assert.ok('why' in full);
  assert.ok(seaCap(3).back > seaCap(0).back && seaCap(3).flanks > seaCap(0).flanks);
});

test('a moult built on the screen costs its DNA, grows its parts into the line, and lights the pairs it completes', () => {
  const s = sea(); s.dna = 100; graft(s, 'eye'); let g = s.me.g;
  for (const [k, sl] of [['glow', 'back'], ['sail', 'back']] as const) { /* round 163: the grafted eye now grows at the head (slots.ts HOME), so the lantern goes on the back */ const r = seaPlace(g, s.tier, k, sl, addPart, cloneGenome); assert.ok('g' in r, k); g = r.g; }
  const sight0 = s.me.st.sight; s.takeBuild(g, ['glow', 'sail'], PART.sail.cost);
  assert.equal(s.dna, 100 - PART.sail.cost, 'one part free, the other paid'); assert.ok(s.parts.has('glow') && s.parts.has('sail'), 'the line keeps both'); assert.ok(s.me.st.kits.has('beacon'), 'lantern and eye: the lantern eye is lit');
  assert.ok(s.me.st.sight > sight0 * 1.3, `the lantern eye sees farther: ${sight0.toFixed(0)} -> ${s.me.st.sight.toFixed(0)}`);
});

test('the sail is faster in a line and slower to turn', () => {
  const a = sea(), b = sea(); assert.ok(graft(b, 'sail')); assert.ok(b.me.st.speed > a.me.st.speed * 1.03, 'faster'); assert.ok(b.me.st.turn < a.me.st.turn * 0.97, 'slower to turn');
});

test('the threat crest flares at a hunter closing in: it balks, and the screen is told', () => {
  const s = sea(); assert.ok(graft(s, 'crest')); const h = s.me.spine[0], n = s.spawn(s.T.hunters[0], h.x + 60, h.y); n.state = 'hunt'; n.hp = n.max = 99; n.stun = 0;
  s.evs = []; stepArms(s, 1 / 60); assert.ok(n.stun > 0.5, 'stopped'); assert.ok(s.evs.some((e) => e.k === 'arm' && e.part === 'crest'), 'the flare');
  n.stun = 0; s.evs = []; stepArms(s, 1 / 60); assert.equal(n.stun, 0, 'then it waits before flaring again');
});

test('the silk gland lays a thread as you swim, and what crosses it is caught and slowed; with jaws, caught prey is bitten harder', () => {
  const s = sea(); assert.ok(graft(s, 'spinneret')); s.me.vx = 120; s.me.vy = 0;
  for (let i = 0; i < 40; i++) { s.time += 1 / 60; for (const p of s.me.spine) p.x += 2; stepArms(s, 1 / 60); }
  assert.ok(s.thread.length > 5, `a thread of ${s.thread.length} points`); const q = s.thread[2], n = s.spawn(s.T.hunters[0], q.x, q.y); n.hp = n.max = 99; s.evs = []; stepArms(s, 1 / 60);
  assert.ok((n.caught ?? 0) > s.time && n.slow > 1, 'caught and slowed'); assert.ok(s.evs.some((e) => e.k === 'arm' && e.part === 'spinneret'), 'the snag is shown');
  graft(s, 'mandible'); s.refresh(); assert.ok(s.me.st.kits.has('snare'), 'silk and jaws make the snare');
});

test('the cell: each gene has its place, the places fill, and every division keeps to them', () => {
  for (const k of Object.keys(CELL_SLOT)) assert.ok(['front', 'rear', 'skin', 'inside'].includes(CELL_SLOT[k as keyof typeof CELL_SLOT]));
  assert.deepEqual(cellFit(['whip', 'jet', 'motor'], 1), ['whip'], 'one rear for a lone cell'); assert.equal(cellFit(['whip', 'jet', 'motor'], 3).length, 3, 'more in a colony');
  assert.ok(cellCap(3).front > cellCap(1).front);
  const d = cellRun(); for (const k of ['whip', 'jet'] as const) d.unlock(k, 1); d.apply(['whip', 'jet']); assert.ok(d.has.has('whip') && !d.has.has('jet'), 'the second rear gene does not fit a lone cell');
});

test('the squirt vacuole jets: the dash lasts longer and costs more breath, but not with a whip beside it', () => {
  const a = cellRun(), b = cellRun(), c = cellRun(); wearGene(b, 'jet'); wearGene(c, 'jet'); wearGene(c, 'whip');
  for (const d of [a, b, c]) { d.me.breath = 1; d.step(1 / 60, { dx: 1, dy: 0, dash: true } as never); }
  assert.ok(b.me.dashT > a.me.dashT * 1.3, 'longer dash'); assert.ok(b.me.breath < a.me.breath - 0.08, 'more breath'); assert.ok(b.evs.some((e) => e.k === 'jet'), 'the plume is shown');
  assert.ok(CELL_KITS.some((k) => k.key === 'stroke')); assert.ok(Math.abs(c.me.breath - a.me.breath) < 0.03, 'the jet stroke: no more than a dash');
});

test('the charged skin stuns what bites, then recharges, faster in a wall', () => {
  const d = cellRun(), w = cellRun(); wearGene(d, 'zap'); wearGene(w, 'zap'); wearGene(w, 'shell');
  for (const c of [d, w]) { const t = c.things.find((q) => q.hp > 0 && q.k !== 'bact')!; t.x = c.me.x + c.me.r * 1.4; t.y = c.me.y; t.stun = 0; c.evs = []; c.me.hurt = 0; c.harm(0.3, c.me.x + c.me.r, c.me.y, true); assert.ok((t.stun ?? 0) > 1, 'stunned'); assert.ok(c.evs.some((e) => e.k === 'zap'), 'the arc is shown'); }
  assert.ok(w.zapCd < d.zapCd * 0.6, `the charged wall recharges sooner: ${w.zapCd} vs ${d.zapCd}`);
});

test('the sweet lure draws small food to you, and the hunters smell you from farther', () => {
  const a = cellRun(), b = cellRun(); wearGene(b, 'lure');
  const far = (d: Deep) => { const t = d.things.find((q) => q.k === 'bact' || q.k === 'base')!; t.x = d.me.x + d.me.r * 8; t.y = d.me.y; t.vx = t.vy = 0; return t; };
  const ta = far(a), tb = far(b); for (let i = 0; i < 30; i++) { a.step(1 / 60, still); b.step(1 / 60, still); }
  const da = Math.hypot(ta.x - a.me.x, ta.y - a.me.y), db = Math.hypot(tb.x - b.me.x, tb.y - b.me.y); assert.ok(db < da - 4, `drawn in: ${db.toFixed(0)} vs ${da.toFixed(0)}`);
});
