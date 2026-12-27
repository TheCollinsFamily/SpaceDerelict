/** Round 72 (R65a): the edited body is DRAWN with an uneven outline (shapes.ts: segment grooves, a back that differs from the belly, a waist
 *  before the tail, a neck and a head), and what it MEASURES is untouched: three bodies built in the editor (tools/shape72.cjs) keep the
 *  stats and the skin() distances round 71's build gave them, pinned here from that build (commit 99e776c3). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGenome, oval, skin, Sim, type Genome } from '../src/sim';
import { bodyAt, bodyKind, drawnSegs, drawnSide, grooveAt, joinAt } from '../src/shapes';
const G: Record<string, Partial<Genome>> = {
  hunter: { plan: 'arrow', shape: 'worm', sides: 'spike', segs: 3, len: 1, girth: [1, 0.84, 0.84, 0.84, 1] },
  grazer: { plan: 'moll', shape: 'dome', shell: 'dome', sides: 'leg', len: 0.85, girth: [1, 1.34, 1.47, 1.34, 1] },
  swimmer: { plan: 'chord', shape: 'fish', sides: 'lobe', segs: 1, len: 0.7, girth: [1, 1, 1, 1.22, 1] },
};
const ROUND71 = {"hunter":{"stat":{"speed":179.698032,"floor":0,"turn":2.912,"sight":386.582063,"smell":0,"hp":12,"heal":0,"gills":0,"breathBack":0.16,"dash":2.5625,"bite":1,"arms":1,"rate":1,"trail":0,"scent":0,"panic":0,"valve":0,"split":0,"prick":2.2,"reach":1,"food":1,"spines":2.2,"plates":0,"slip":0,"flinch":0,"hide":1,"shock":0,"venom":0,"drag":-0.0288,"girth":0.904,"feel":0,"glow":0,"enroll":0,"helmet":0,"ink":0,"snap":1},"skin":[0.035957,0.035674,0.059045,0.059174,0.069549,0.069549,0.063537,0.06129,0.043107,0.040769]},"grazer":{"stat":{"speed":132.49764,"floor":0,"turn":3.01268,"sight":386.582063,"smell":0,"hp":20,"heal":0,"gills":0,"breathBack":0.25984,"dash":2.214,"bite":1,"arms":1.3,"rate":1,"trail":0,"scent":0,"panic":0,"valve":0,"split":0,"prick":0,"reach":1,"food":1,"spines":0,"plates":0,"slip":0,"flinch":0,"hide":1,"shock":0,"venom":0,"drag":0.041325,"girth":1.13775,"feel":0,"glow":0,"enroll":0,"helmet":0,"ink":0,"snap":1},"skin":[0.069545,0.050844,0.236707,0.107182,0.461541,0.141416,0.259147,0.108866,0.076535,0.051055]},"swimmer":{"stat":{"speed":244.705586,"floor":0,"turn":2.9302,"sight":386.582063,"smell":0,"hp":15,"heal":0,"gills":0,"breathBack":0.16,"dash":2.05,"bite":1,"arms":1.3,"rate":1,"trail":0,"scent":0,"panic":0,"valve":0,"split":0,"prick":0,"reach":1,"food":1,"spines":0,"plates":0,"slip":0,"flinch":0,"hide":1,"shock":0,"venom":0,"drag":-0.03378,"girth":0.8874,"feel":0,"glow":0,"enroll":0,"helmet":0,"ink":0,"snap":1},"skin":[0.031202,0.030334,0.074579,0.06914,0.202976,0.18787,0.260432,0.228287,0.097464,0.085676]}};
const measure = (v: Partial<Genome>) => { const s = new Sim(newGenome(v.plan!), 'normal'); s.tier = 5; const g = { ...oval(s.me.g, 5), ...v } as Genome; delete g.first; const st = s.stat(g); return { stat: Object.fromEntries(Object.entries(st).filter(([, x]) => typeof x === 'number').map(([a, x]) => [a, Math.round((x as number) * 1e6) / 1e6])), skin: [0.05, 0.2, 0.5, 0.8, 0.95].flatMap((q) => [-1, 1].map((d) => Math.round(skin(g, q, d) * 1e6) / 1e6)) }; };
test('the new outline is only drawn: stats and skin() are what round 71 measured', () => { for (const [k, v] of Object.entries(G)) assert.deepEqual(measure(v), (ROUND71 as Record<string, unknown>)[k], k); });
test('the drawn outline is uneven: grooves for every segment, back unlike belly, a waist and a head', () => {
  const g = { segs: 3, shape: 'worm' }, n = drawnSegs(g); let back = 0, belly = 0; for (let i = 1; i < 2000; i++) { const s = i / 2000, d = 1 / 2000; for (const side of [-1, 1]) { const a = grooveAt(g, s - d, side), b = grooveAt(g, s, side), c = grooveAt(g, s + d, side); if (b < a && b < c && b < 0.97) side < 0 ? back++ : belly++; } }
  assert.ok(back >= n - 2 && belly >= n - 2, `grooves: ${back} on the back, ${belly} on the belly, for ${n} segments`);
  assert.notEqual(Math.round(drawnSide(g, 0.4, -1) * 100), Math.round(drawnSide(g, 0.4, 1) * 100), 'back and belly differ');
  /* round 164: the tail end is a lozenge's (the stand-in on round 163's "pinched, wavy ribbon"), not a carrot's point */ assert.ok(joinAt(0.05) < 0.7 && joinAt(0.05) > 0.5 && joinAt(0.5) > 0.95, 'narrower before the tail, not a point'); assert.ok(joinAt(0.75) < joinAt(0.89), 'a neck, then the head');
  assert.equal(drawnSide({ shell: 'dome' }, 0.5, -1), 1, 'under a shell the back is the shell');
});

test('round 74: the build sets the proportions: long tapers, swim is deep, shell gets a skirt', () => {
  const hunter = G.hunter as Genome, grazer = G.grazer as Genome, swimmer = G.swimmer as Genome;
  assert.equal(bodyKind(hunter), 'long'); assert.equal(bodyKind(grazer), 'shell'); assert.equal(bodyKind(swimmer), 'swim');
  assert.ok(bodyAt(hunter, 0.1) < 0.6 * bodyAt(hunter, 0.85), 'the hunter thin at the tail, full at the head');
  assert.ok(bodyAt(swimmer, 0.56) > 1.4, 'the swimmer deep in the middle'); assert.equal(bodyAt(grazer, 0.5), 1, 'the grazer\'s trunk as it was, under its skirt');
});
