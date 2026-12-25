/**
 * Dec 25 2026 (Collins: "adding parts options and customisation"): six more forms of mouths, weapons and senses, drawn in code over the plain painting
 * (forms.ts mark). Each one's numbers are read by the sim: a bite that leaves a wound or poison, a weapon hit that bleeds or slows, a sense that sees
 * farther or makes food worth more.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PART, PartKey, Placed } from '../src/data';
import { biteOf, FORMS } from '../src/forms';
import { armOf } from '../src/arms';
import { strike } from '../src/war';
import { Genome, newGenome, Npc, oval, Sim, stats } from '../src/sim';

const at = (k: PartKey, name: string) => { const f = (FORMS[k] ?? []).findIndex((x) => x.name === name) + 1; assert.ok(f > 0, name); return f; };
const body = (p: Placed): Genome => { const g = oval(newGenome('trilo'), 6); g.parts = PART[p.k].group === 'Mouths' ? [p] : [{ k: 'pore', s: 1, side: 0, rot: 0, size: 1 }, p]; return g; };
const prey = (s: Sim): Npc => { const n = s.npcs.find((q) => q.b.life !== 'fixed' && !q.apex)!; n.hard = false; n.hp = n.max = 999; n.bleed = 0; n.poison = 0; n.slow = 0; return n; };

/** One bite by a medium mouth of this form, on a soft animal put right in front of it. */
const bite = (k: PartKey, f: number) => {
  const s = new Sim(body({ k, s: 1, side: 0, rot: 0, size: 2, f }), 'easy'), me = s.me, n = prey(s), F = s.face(me, me.g.parts[0], 0.6);
  for (const q of n.spine) { q.x = F.x + Math.cos(F.dir) * 6; q.y = F.y + Math.sin(F.dir) * 6; } n.x = n.spine[0].x; n.y = n.spine[0].y; s.npcs = [n]; me.cool = {};
  (s as unknown as { mouths: (c: typeof me, dt: number) => void }).mouths(me, 0.016); return n;
};

test('serrated hooks leave a bleeding wound and venom jaws leave poison; the plain ones do neither', () => {
  const plain = bite('hooks', 0), serr = bite('hooks', at('hooks', 'Serrated hooks'));
  assert.ok(plain.hp < 999 && serr.hp < 999, 'both bit'); assert.equal(plain.bleed, 0); assert.ok(serr.bleed >= 4, `bleed ${serr.bleed}`);
  const jaws = bite('mandible', 0), venom = bite('mandible', at('mandible', 'Venom jaws')); assert.equal(jaws.poison, 0); assert.ok(venom.poison >= 3.4, `poison ${venom.poison}`);
  /* how hard a real bite lands varies (prey caught unaware bites double), so softer is checked on the bite itself */ assert.ok(biteOf({ k: 'hooks', f: at('hooks', 'Serrated hooks') })![0] < biteOf({ k: 'hooks' })![0], 'serrated bites softer');
});

test('a barbed dart leaves a wound and a grabbing lash slows instead of poisoning', () => {
  const hit = (k: PartKey, f: number) => { const s = new Sim(body({ k, s: 0.6, side: -1, rot: 0, size: 2, f }), 'easy'), n = prey(s), a = armOf({ k, s: 0.6, side: -1, rot: 0, size: 2, f })!; strike(s, s.me, n, a.dmg, 0, a, n.x, n.y); return n; };
  const dart = hit('dart', 0), barbed = hit('dart', at('dart', 'Barbed dart')); assert.equal(dart.bleed, 0); assert.equal(barbed.bleed, 3);
  const lash = hit('lash', 0), grab = hit('lash', at('lash', 'Grabbing lash')); assert.ok(lash.poison > 0 && grab.poison === 0); assert.ok(grab.slow >= 2.5 && lash.slow < 2.5);
});

test('a glowing eye sees farther and gives you away; tasting pits make food worth more and smell less far', () => {
  const st = (k: PartKey, f: number) => stats(body({ k, s: 0.85, side: -1, rot: 0, size: 2, f }), 6);
  const eye = st('eye', 0), glow = st('eye', at('eye', 'Glowing eye')); assert.ok(glow.sight > eye.sight); assert.ok(glow.hide > eye.hide, 'seen from farther');
  const nose = st('nose', 0), pits = st('nose', at('nose', 'Tasting pits')); assert.ok(pits.food > nose.food); assert.ok(pits.scent < nose.scent, 'smells less far');
});

test('movement and defense: a fringed tail dashes harder, spined flaps stab, a heavy plate covers more and slows you, light armor is quicker', () => {
  const st = (k: PartKey, f: number, side: -1 | 1 = -1, s = 0.5) => stats(body({ k, s, side, rot: 0, size: 2, f }), 6);
  const tail = st('tail', 0, -1, 0.05), fringe = st('tail', at('tail', 'Fringed tail'), -1, 0.05); assert.ok(fringe.dash > tail.dash, 'dash'); assert.ok(fringe.speed < tail.speed, 'less thrust');
  const flaps = st('flaps', 0), spined = st('flaps', at('flaps', 'Spined flaps')); assert.equal(flaps.spines, 0); assert.ok(spined.spines > 0.7, `spines ${spined.spines}`);
  const plate = st('plate', 0), heavy = st('plate', at('plate', 'Heavy plate')); assert.ok(heavy.plates > plate.plates * 1.3, 'covers more'); assert.ok(heavy.speed < plate.speed, 'slower');
  const armor = st('enroll', 0, 1), light = st('enroll', at('enroll', 'Light armor'), 1); assert.ok(light.speed > armor.speed, 'faster'); assert.ok(light.enroll < armor.enroll, 'closed less long');
});
