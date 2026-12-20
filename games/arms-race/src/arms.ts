/**
 * Weapons, and what a mutation does with the parts it fits. Data only: sim.ts fires the weapons (arms) and sets off the bonds.
 */
import type { PartKey, Placed } from './data';
import type { MutKey } from './run';
import { formOf } from './forms';

// ── Weapons ──────────────────────────────────────────────────────────────────
/**
 * way: when it goes off. front: at the nearest thing ahead. near: at the nearest thing to it. back: at what follows you. dash: as you dash.
 * ram: into what you dash against. pass: on what you swim past. drop: leaves something behind you. guard: circles you.
 * dmg, every (seconds) and reach are those of a medium one on a body of ordinary size. many: how many things at once (0: all in reach). chain: jumps.
 */
export interface Arm { way: 'front' | 'near' | 'back' | 'dash' | 'ram' | 'pass' | 'drop' | 'guard'; dmg: number; every: number; reach: number; many?: number; stun?: number; push?: number; poison?: number; bleed?: number; slow?: number; pierce?: boolean; leech?: number; chain?: number }
export const ARMS: Partial<Record<PartKey, Arm>> = {
  greatarm: { way: 'front', dmg: 2.4, every: 1.3, reach: 250, stun: 0.5, pierce: true, bleed: 1 },
  ram: { way: 'ram', dmg: 2.6, every: 0.5, reach: 18, push: 420, stun: 0.6 },
  club: { way: 'back', dmg: 2.2, every: 1.5, reach: 78, many: 0, push: 320 },
  lash: { way: 'near', dmg: 0.9, every: 1, reach: 118, poison: 1.5 },
  dart: { way: 'front', dmg: 1.7, every: 2.1, reach: 330, pierce: true },
  quills: { way: 'dash', dmg: 1.3, every: 0.8, reach: 150, many: 0 },
  smash: { way: 'front', dmg: 3.4, every: 1.7, reach: 52, pierce: true, stun: 0.7 },
  popper: { way: 'front', dmg: 1.2, every: 2.6, reach: 210, many: 3, stun: 1.1 },
  blade: { way: 'pass', dmg: 1.3, every: 0.5, reach: 24, bleed: 2 },
  spray: { way: 'back', dmg: 0.9, every: 2.4, reach: 190, many: 0, poison: 3 },
  leech: { way: 'near', dmg: 0.6, every: 0.6, reach: 48, leech: 0.35, slow: 1 },
  boom: { way: 'front', dmg: 1, every: 3.6, reach: 260, many: 0, push: 520, stun: 0.5 },
  mine: { way: 'drop', dmg: 2.8, every: 3, reach: 105, many: 0, push: 220 },
  guard: { way: 'guard', dmg: 0.8, every: 0.7, reach: 95, poison: 1 },
  arc: { way: 'near', dmg: 1.1, every: 2.3, reach: 175, chain: 2, stun: 0.25 },
};
export const armOf = (p: Placed): Arm | undefined => { const a = ARMS[p.k]; return a && { ...a, ...formOf(p)?.arm }; };
export const WAYS: Record<Arm['way'], string> = { front: 'Fires at what is ahead of you', near: 'Strikes the nearest thing', back: 'Strikes what is behind you', dash: 'Goes off when you dash', ram: 'Hits what you dash into', pass: 'Cuts what you swim past', drop: 'Leaves one behind as you swim', guard: 'Circles you' };

// ── Buttons ──────────────────────────────────────────────────────────────────
/** What a part that can be fired by hand can be put on: the left or the right mouse button, two keys of its own, or nothing: then it fires by itself. */
export type Slot = 'l' | 'r' | 'q' | 'x' | 'auto';
export const SLOTS: Slot[] = ['l', 'r', 'q', 'x', 'auto'];
/** Parts that can be put on a button. The strikes take the left button by themselves; a dash is then on its key alone. */
export const ACTIVE: PartKey[] = ['smash', 'dart', 'popper', 'boom', 'shock', 'club', 'lash', 'arc', 'spray', 'mine', 'ink'], STRIKES: PartKey[] = ['smash', 'dart', 'popper', 'boom'];

// ── What a mutation does with the right parts ────────────────────────────────
export type BondStat = 'speed' | 'turn' | 'hp' | 'bite' | 'breathBack' | 'food' | 'heal' | 'arms' | 'rate' | 'dash';
export type FxKey = 'splash' | 'pull' | 'ramp' | 'infect' | 'web' | 'exec' | 'ambush' | 'poison' | 'arc' | 'giant' | 'heal' | 'breath' | 'blast' | 'quills' | 'cloud' | 'stun' | 'mob' | 'mend' | 'confuse' | 'grow' | 'spread' | 'burst' | 'dna' | 'shrapnel' | 'scare' | 'retail' | 'bud' | 'drag' | 'care' | 'soon' | 'light' | 'wash' | 'net' | 'vanish' | 'daze';
/** with: the parts it fits. The more of them, and the bigger, the stronger: up to four medium ones' worth. on and fx: what sets it off and what happens. st: what it adds for each. */
export interface Bond { with: PartKey[]; does: string; on?: 'bite' | 'dash' | 'hurt' | 'kill' | 'meat' | 'plant' | 'tick' | 'dodge'; fx?: FxKey; st?: Partial<Record<BondStat, number>>; /** Its effect is written out in sim.ts. */ own?: boolean }
export const BONDS: Record<MutKey, Bond> = {
  echoes: { with: ['dart', 'smash', 'popper', 'lash', 'arc'], does: 'They strike more often as well.', st: { rate: 0.06 } },
  crush: { with: ['ram', 'club', 'smash', 'muscle'], does: 'Every hit leaves its target dazed.', on: 'bite', fx: 'daze' },
  dynamo: { with: ['shock', 'arc', 'siphon', 'tail'], does: 'Every hit sends a spark on to the next animal.', on: 'bite', fx: 'arc' },
  overgrow: { with: ['leg', 'bristle', 'paddle', 'heart', 'plate'], does: 'A long body, well fitted out: more health.', st: { hp: 1 } },
  reflex: { with: ['feeler', 'hairs', 'eye', 'lateral'], does: 'Every strike that misses you throws the hunter back, hurt.', on: 'dodge', fx: 'blast' },
  choir: { with: ['pouch', 'guard', 'dart', 'lash'], does: 'Your young hit much harder.', own: true },
  cannibal: { with: ['shears', 'hooks', 'gut', 'nose'], does: 'Every sibling you eat is worth more.', own: true },
  widow: { with: ['grasp', 'pincer', 'cone', 'pouch'], does: 'Every mate you eat is worth more.', own: true },
  fused: { with: ['heart', 'slime', 'gut'], does: 'Two bodies on one bloodstream: more health.', st: { hp: 0.9 } },
  undying: { with: ['slime', 'pouch', 'chamber'], does: 'You keep more of what you had grown.', own: true },
  klepto: { with: ['gut', 'tentacle', 'venom', 'slime'], does: 'Stolen organs last longer, and are bigger.', own: true },
  puppet: { with: ['probo', 'leech', 'lash', 'venom'], does: 'Puppets last longer and bite harder.', own: true },
  alarm: { with: ['glow', 'lateral', 'spot'], does: 'You can call for help again sooner.', own: true },
  herd: { with: ['ram', 'helmet', 'spine', 'plate', 'club'], does: 'A body built to run things over: more health and stronger weapons.', st: { hp: 0.7, arms: 0.08 } },
  giant: { with: ['ram', 'club', 'helmet', 'plate'], does: 'Every dash ends in a shock wave that throws what is close.', on: 'dash', fx: 'blast' },
  dwarf: { with: ['cilia', 'flagellum', 'hairs'], does: 'Your hairs and whips go on working as if you were tiny: more speed and tighter turns.', st: { speed: 0.09, turn: 0.07 } },
  jaw: { with: ['cone', 'mandible', 'muscle', 'grasp'], does: 'Each bite hurts everything else close to it.', on: 'bite', fx: 'splash' },
  thick: { with: ['plate', 'slime', 'valve', 'enroll'], does: 'Whatever bites you breaks its teeth: it is stunned.', on: 'hurt', fx: 'stun' },
  hot: { with: ['tail', 'flaps', 'paddle', 'siphon'], does: 'Your dash leaves a scalding cloud in its wake.', on: 'dash', fx: 'cloud' },
  snap: { with: ['hooks', 'shears', 'popper', 'smash'], does: 'Every hit on the same animal lands harder than the last.', on: 'bite', fx: 'ramp' },
  reach: { with: ['probo', 'tentacle', 'grasp', 'lash', 'dart'], does: 'What you hit is dragged toward your mouth.', on: 'bite', fx: 'pull' },
  blood: { with: ['shears', 'pincer', 'blade', 'hooks'], does: 'A kill tears open everything near it: they bleed too.', on: 'kill', fx: 'spread' },
  pack: { with: ['guard', 'glow', 'feeler', 'pouch'], does: 'Your young bite much harder.', own: true },
  clutch: { with: ['pouch', 'heart', 'slime'], does: 'Your young hatch tougher.', own: true },
  spite: { with: ['spine', 'quills', 'hairs'], does: 'A wound fires every spine you have, all round you.', on: 'hurt', fx: 'quills' },
  drink: { with: ['leech', 'tentacle', 'hooks', 'shears'], does: 'Every hit gives health, weapons included.', on: 'bite', fx: 'heal' },
  toxin: { with: ['venom', 'gut', 'spray', 'lash'], does: 'What dies poisoned or bleeding bursts into a toxic cloud.', on: 'kill', fx: 'burst' },
  ram: { with: ['ram', 'helmet', 'siphon', 'muscle'], does: 'You dash farther, and weapons hit harder.', st: { dash: 0.07, arms: 0.1 } },
  wind: { with: ['siphon', 'gill', 'boom', 'club'], does: 'Your dash blasts away and stuns what is behind you.', on: 'dash', fx: 'wash' },
  still: { with: ['pigment', 'stalk', 'dart', 'tentacle'], does: 'Whatever you strike before it notices you is stunned.', on: 'bite', fx: 'ambush' },
  dirty: { with: ['blade', 'shears', 'pincer', 'slime'], does: 'The infection jumps from what you bite to the next animal.', on: 'bite', fx: 'infect' },
  carrion: { with: ['gut', 'leech', 'cone', 'gnath'], does: 'Meat heals you, whatever else you have become.', on: 'meat', fx: 'mend' },
  baleen: { with: ['comb', 'ribbon', 'flaps'], does: 'Every mouthful of plants gives you breath back.', on: 'plant', fx: 'breath' },
  fat: { with: ['gut', 'pouch', 'heart', 'plate'], does: 'A thicker body: more health.', st: { hp: 1.3 } },
  eggs: { with: ['pouch', 'slime', 'valve'], does: 'Every egg you keep in reserve makes you tougher.', own: true },
  regrow: { with: ['heart', 'slime', 'gill'], does: 'Wounds close all the time, fighting or not.', st: { heal: 0.06 } },
  warn: { with: ['venom', 'spray', 'pigment', 'lash'], does: 'Hunters that come close think better of it and turn away.', on: 'tick', fx: 'scare' },
  current: { with: ['comb', 'cilia', 'bristle', 'siphon'], does: 'The current takes hold of small animals too.', on: 'tick', fx: 'drag' },
  junk: { with: ['eye', 'spine', 'gut', 'flaps'], does: 'Every different kind of part you wear makes you faster and your weapons and bites stronger. This one counts them all.', st: { speed: 0.03, bite: 0.07, arms: 0.07 } },
  school: { with: ['guard', 'lateral', 'glow'], does: 'Whatever bites you is mobbed, and goes away bleeding.', on: 'hurt', fx: 'mob' },
  hoard: { with: ['chamber', 'pouch', 'valve'], does: 'Every kill pays extra DNA.', on: 'kill', fx: 'dna' },
  float: { with: ['plate', 'helmet', 'spine', 'club', 'smash'], does: 'Heavy things swing lightly: all weapons strike more often.', st: { rate: 0.07 } },
  echo: { with: ['lateral', 'boom', 'feeler', 'lens'], does: 'You hear where the heart is: bites and weapons hit harder.', st: { bite: 0.08, arms: 0.1 } },
  slow: { with: ['heart', 'enroll', 'chamber'], does: 'Part of every wound closes again at once.', on: 'hurt', fx: 'mend' },
  glue: { with: ['tentacle', 'slime', 'lash', 'leech'], does: 'The glue spreads: what is near your prey is stuck as well.', on: 'bite', fx: 'web' },
  stone: { with: ['gnath', 'mandible', 'smash', 'gut'], does: 'The shells you break burst, and cut what is near.', on: 'kill', fx: 'shrapnel' },
  mimic: { with: ['spot', 'eye', 'pigment'], does: 'Whatever bites you loses track of you.', on: 'hurt', fx: 'confuse' },
  segs: { with: ['leg', 'bristle', 'paddle', 'gnath'], does: 'More legs on more body: health and speed.', st: { hp: 0.7, speed: 0.04 } },
  adren: { with: ['adrenal', 'heart', 'gill'], does: 'A wound gives you breath for another dash.', on: 'hurt', fx: 'breath' },
  swallow: { with: ['gut', 'tentacle', 'cone', 'muscle'], does: 'Every kill heals you.', on: 'kill', fx: 'mend' },
  scar: { with: ['plate', 'valve', 'enroll', 'spine'], does: 'Every bite you survive adds to your health for good.', on: 'hurt', fx: 'grow' },
  bubble: { with: ['siphon', 'popper', 'gill', 'boom'], does: 'A wider net, that holds for longer and catches bigger things.', on: 'dash', fx: 'net' },
  split: { with: ['slime', 'pouch', 'ribbon', 'gut'], does: 'A wound can bud off one of your young, every twenty seconds.', on: 'hurt', fx: 'bud' },
  trophy: { with: ['ram', 'spine', 'grasp', 'pincer'], does: 'Worn as weapons, the trophies hit harder.', st: { arms: 0.13 } },
  yolk: { with: ['pouch', 'gut', 'heart'], does: 'You are better fed: more health, and more from food.', st: { hp: 0.6, food: 0.04 } },
  finish: { with: ['pincer', 'eye', 'lens', 'dart'], does: 'What is nearly dead dies at once.', on: 'bite', fx: 'exec' },
  nurse: { with: ['pouch', 'glow', 'guard'], does: 'You and your young heal near each other.', on: 'tick', fx: 'care' },
  decor: { with: ['plate', 'spine', 'chamber', 'valve'], does: 'Other animals\' armor on your own back: more health.', st: { hp: 1 } },
  slayer: { with: ['ram', 'smash', 'grasp', 'cone'], does: 'Hunters and giants take an extra blow from every hit.', on: 'bite', fx: 'giant' },
  stench: { with: ['venom', 'spray', 'helmet', 'boom'], does: 'A kill sends every hunter near you running.', on: 'kill', fx: 'scare' },
  larvae: { with: ['leech', 'probo', 'hooks'], does: 'Your bites leave something behind that eats them from inside.', on: 'bite', fx: 'poison' },
  cornered: { with: ['adrenal', 'spine', 'muscle'], does: 'A wound makes you lash out: what is close is thrown back and hurt.', on: 'hurt', fx: 'blast' },
  frenzy: { with: ['hooks', 'comb', 'rasp', 'shears'], does: 'Meat and plants both give you breath back.', on: 'meat', fx: 'breath' },
  virgin: { with: ['ribbon', 'cilia', 'glow'], does: 'On your own you travel light: speed and breath.', st: { speed: 0.05, breathBack: 0.08 } },
  throes: { with: ['venom', 'shock', 'mine', 'arc'], does: 'Your young go off with far more force.', own: true },
  tail: { with: ['tail', 'flagellum', 'club'], does: 'Kill a hunter and the tail grows back, ready to be lost again.', on: 'kill', fx: 'retail' },
  ink: { with: ['ink', 'siphon', 'spray'], does: 'The cloud is poisonous.', on: 'hurt', fx: 'cloud' },
  hurry: { with: ['gut', 'flagellum', 'tail'], does: 'A young body: quicker, and more out of every mouthful.', st: { speed: 0.04, food: 0.05 } },
  molt: { with: ['enroll', 'plate', 'slime', 'valve'], does: 'The next skin is ready much sooner.', on: 'tick', fx: 'soon' },
  sun: { with: ['ribbon', 'flaps', 'spot', 'chamber'], does: 'In the light your wounds close.', on: 'tick', fx: 'light' },
  static: { with: ['shock', 'arc', 'hairs', 'lateral'], does: 'Every hit sends a spark on to the next animal.', on: 'bite', fx: 'arc' },
  ghost: { with: ['ink', 'lens', 'ribbon', 'pigment'], does: 'You vanish when you dash: hunters lose you, and the next bite counts as unseen.', on: 'dash', fx: 'vanish' },
  cuckoo: { with: ['eye', 'siphon', 'blade', 'dart'], does: 'Nobody to look after: faster, and all weapons strike more often.', st: { speed: 0.03, rate: 0.05 } },
  twin: { with: ['ram', 'dart', 'smash', 'spine', 'lash', 'club', 'blade', 'mine', 'guard', 'arc'], does: 'Doubled weapons strike more often.', st: { rate: 0.06 } },
};
