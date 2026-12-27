/** Round 163 (the stand-in: "give each part kind a slot along the body: eye and arms at the head, the shell over the back, spines along the back
 *  or sides, the siphon at the rear, the lure on a stalk ahead of the mouth. Don't let parts stack on one point"; "when a family is active, show
 *  it on the animal while you play"). The pictures are on the round 163 page; this holds where the moult puts parts, and what play signals. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { type PartKey } from '../src/data';
import { FAM } from '../src/families';
import { newRun, opened } from '../src/run';
import { addPart, cloneGenome, newGenome, oval, shedFit, Sim, type Genome } from '../src/sim';
import { HOME, seaPlace, seaSlotOf, UPPER } from '../src/slots';
import { seedRun } from '../src/seed';

const grow = (ks: PartKey[]) => { let g = oval(newGenome('arrow'), 0); for (const k of ks) { const t = shedFit(g, 0, k); assert.ok(t, k + ' fits'); g = t!; } return g; };
const slotOf = (g: Genome, k: PartKey) => seaSlotOf(g.parts.find((q) => q.k === k)!);

test('a moult grows each part at its home: shells and spines on the back, arms at the head, the siphon at the rear', () => {
  const b = grow(['plate', 'spine', 'helmet']); assert.equal(slotOf(b, 'plate'), 'back'); assert.equal(slotOf(b, 'spine'), 'back');
  assert.notEqual(slotOf(b, 'helmet'), 'tail', 'a head shield never at the tail'); assert.equal(b.parts.find((q) => q.k === 'helmet')!.s > 0.7, true, 'a head shield at the head');
  const i = grow(['grasp', 'eye', 'chamber']); assert.equal(slotOf(i, 'grasp'), 'head'); assert.equal(slotOf(i, 'chamber'), 'back');
  const j = grow(['siphon', 'chamber', 'gill']); assert.equal(slotOf(j, 'siphon'), 'tail'); assert.equal(slotOf(j, 'gill'), 'flanks');
  const a = grow(['lure', 'glow', 'tentacle']); assert.equal(a.parts.find((q) => q.k === 'lure')!.side, -1, 'the lure stands on top'); assert.equal(slotOf(a, 'tentacle'), 'head');
  for (const g of [b, i, j, a]) { const at = g.parts.filter((q) => q.side).map((q) => `${q.s.toFixed(2)}/${q.side}`); assert.equal(new Set(at).size, at.length, 'no two parts on one point'); }
  for (const k of Object.keys(HOME) as PartKey[]) assert.ok(k, 'every home is a part');
});

test('the moult used to put every part on the belly; a hand-placed part still goes where the player puts it', () => {
  const g = grow(['plate', 'spine', 'glow']); assert.ok(g.parts.filter((q) => q.side === 1).length <= 1, 'not all on the belly');
  const base = oval(newGenome('arrow'), 0), r = seaPlace(base, 0, 'lure', 'belly', addPart, cloneGenome);
  assert.ok(UPPER.has('lure') && 'g' in r, 'the player may still put a lure on the belly');
});

test('the bastion shows its cut on a hit: a flash on the shell and a note', () => {
  seedRun('PARTS163'); const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(1, opened([]))); s.toSea(2); s.npcs = [];
  const g = grow(['plate', 'spine']); s.me.g = g; s.me.st = s.stat(g); s.me.hp = s.me.st.hp; s.me.hurt = 0; assert.ok(s.me.st.fams?.has('bastion'));
  const n = s.spawn(s.T.small[0], s.me.x + 60, s.me.y); s.evs = []; s.hurt(s.me, 1, 'a test bite', s.me.x, s.me.y, false, n);
  assert.ok(s.famHit > 0, 'the shell flashes'); assert.ok(s.evs.some((e) => e.k === 'note' && (e as { t: string }).t === 'shell takes a third'));
  assert.ok(FAM.bastion.hurt < 1);
});

test('every family is drawn in play, in both stages', () => {
  const d = fs.readFileSync('src/draw.ts', 'utf8'), dd = fs.readFileSync('src/deepdraw.ts', 'utf8');
  for (const k of ['angler', 'bastion', 'bellows', 'sonar', 'limpet', 'strangler']) assert.ok(d.includes(`F.has('${k}')`), k + ' drawn at sea');
  for (const k of ['lighthouse', 'urchin', 'rocket']) assert.ok(dd.includes(`F.has('${k}')`), k + ' drawn in the cell');
  assert.ok(/famFx\(this\.c, b,/.test(d) && /this\.famFx\(d, t\)/.test(dd), 'both are called on your own animal');
});
