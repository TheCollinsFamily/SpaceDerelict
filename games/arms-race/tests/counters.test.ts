/** Jan 2 2027, round 13 (the stand-in: "a player who builds the counter should feel it work in the water, not just read about it"): each counter the DNA
 *  panel names does something in the water. Shells (a cracking mouth) is in tests/shells.test.ts; Immunity is a tactic and has none. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedRun } from '../src/seed';
import { newRun, opened } from '../src/run';
import { newGenome, oval, Sim } from '../src/sim';
import type { PartKey } from '../src/data';

const MOUTHS = ['hooks', 'mandible', 'gnath', 'cone', 'rasp', 'probo', 'pincer', 'shears', 'grasp'];
/** A run in the first sea wearing these parts (a mouth given replaces the one there). */
const sea = (code: string, wear: PartKey[]) => {
  seedRun(code); const s = new Sim(oval(newGenome('arrow'), 2), 'normal', 0, newRun(1, opened([]))); s.run!.draft = null; s.run!.owed = []; s.toSea(1); s.run!.draft = null; s.npcs = [];
  const g = JSON.parse(JSON.stringify(s.me.g)); if (wear.some((k) => MOUTHS.includes(k))) g.parts = g.parts.filter((q: { k: string }) => !MOUTHS.includes(q.k));
  wear.forEach((k, i) => g.parts.push({ k, s: i, side: 0, size: 1, rot: 0 })); s.hatch(g); s.me.hurt = 0; s.brood = []; s.dna = 0 /* a hatch leaves 2.5 s of safety and a brood; a staged body starts plain */; return s;
};
const quiet = (s: Sim, keep?: (n: Sim['npcs'][number]) => boolean) => { s.terrorIn = 1e9; s.nextEvent = 1e9; s.fork = null; s.shed = null; s.mate = null; s.lurkers = []; s.clearTo = -1; if (keep) s.npcs = s.npcs.filter(keep); };
const pays = (s: Sim, kind: string) => (s.evs as { k: string; kind?: string }[]).filter((e) => e.k === 'pay' && e.kind === kind).length;

test('thorns: a proboscis on the thorned front folds the thorns for good and stings harder', () => {
  const run = (mouth: PartKey) => {
    const s = sea('FOLD', [mouth]), me = s.me; s.answers.thorn = 1; const n = s.spawn('kunmingella', me.x + 220, me.y); n.len = me.len * 0.7; n.hard = n.wears.shell = n.quick = false; n.spiny = n.wears.thorn = true; n.max = n.hp = 14; n.a = Math.PI; me.a = 0; s.lay(n);
    let folds = 0, lost = 0; const full = me.st.hp;
    for (let i = 0; i < 60 * 3; i++) { quiet(s, (q) => q === n); n.vx = n.vy = 0; n.state = 'calm'; n.a = Math.PI; const tx = n.x + Math.cos(n.a) * n.len * 0.45, ty = n.y, d = Math.hypot(tx - me.x, ty - me.y) || 1, was = me.hp; s.step(1 / 60, { dx: (tx - me.x) / d, dy: (ty - me.y) / d, dash: false, shock: false }); folds += pays(s, 'fold'); s.evs = []; lost += Math.max(0, was - me.hp); me.hp = full; }
    return { took: 14 - n.hp, folds, thorns: n.wears.thorn, lost };
  };
  const p = run('probo'), m = run('mandible');
  assert.equal(p.folds, 1, 'the proboscis folded them once: ' + JSON.stringify(p)); assert.equal(p.thorns, false, 'and they stay folded');
  assert.ok(p.took > m.took * 2 && p.lost === 0, 'the proboscis out-bites jaws on a thorned front and is not hurt: ' + JSON.stringify({ p, m }));
});

test('quick prey: a shock cramps a quick prey, and it cannot sprint again', () => {
  const s = sea('CRAMP', ['shock']), me = s.me; s.answers.swift = 1; const n = s.spawn('kunmingella', me.x + 120, me.y); n.quick = true; n.hard = n.spiny = false; s.lay(n); quiet(s, (q) => q === n);
  s.spark(1.4, true); const cramped = pays(s, 'cramp'); s.evs = [];
  assert.equal(cramped, 1, 'the shock cramped it'); assert.equal(n.quick, false, 'no more sprinting');
});

test('toxic algae: a branched gut eats the red clumps, and they feed it', () => {
  const run = (wear: PartKey[]) => {
    const s = sea('GUT', wear), me = s.me; s.answers.toxin = 1; quiet(s, () => false); const f = s.food.filter((q) => q.kind === 'algae').sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0]; f.bad = true; f.x = me.x + Math.cos(me.a) * 60; f.y = me.y + Math.sin(me.a) * 60; const grew = s.growth, full = me.st.hp;
    let digest = 0, hurt = 0; for (let i = 0; i < 60 * 2; i++) { quiet(s, () => false); const d = Math.hypot(f.x - me.x, f.y - me.y) || 1, was = me.hp; s.step(1 / 60, { dx: (f.x - me.x) / d, dy: (f.y - me.y) / d, dash: false, shock: false }); digest += pays(s, 'digest'); s.evs = []; hurt += Math.max(0, was - me.hp); me.hp = full; }
    return { eaten: !s.food.includes(f), digest, grew: s.growth - grew, hurt };
  };
  const gut = run(['gut', 'mandible']), none = run(['mandible']) /* mandibles eat plants and meat */;
  assert.ok(gut.eaten && gut.digest === 1 && gut.hurt === 0, 'with a gut it is eaten, digested, no harm: ' + JSON.stringify(gut));
  assert.ok(none.digest === 0 && gut.grew > none.grew * 1.5, 'without one it is eaten as poison and feeds far less: ' + JSON.stringify({ gut, none }));
});

test('crushing jaws: dashing with a jet as it lunges leaves ink, it bites the cloud and loses you', () => {
  const run = (wear: PartKey[]) => {
    const s = sea('INK', wear), me = s.me; s.answers.crack = 1; const n = s.spawn('lyrarapax', me.x + 260, me.y); n.len = me.len * 1.3; n.crush = true; n.a = Math.PI; n.state = 'hunt'; n.t = 5; s.lay(n);
    let inks = 0, bites = 0; const full = me.st.hp; me.st.hp = me.hp = 40;
    for (let i = 0; i < 60 * 8; i++) { quiet(s, (q) => q === n); n.hp = n.max; const ax = n.x - me.x, ay = n.y - me.y, d = Math.hypot(ax, ay) || 1, go = n.state === 'lunge'; s.step(1 / 60, { dx: go ? ax / d : 0, dy: go ? ay / d : 0, dash: go, shock: false }) /* dashing at it as it lunges, so contact is sure: only the jet differs */; me.hp = me.st.hp; for (const e of s.evs as { k: string; b?: string; kind?: string }[]) { if (e.k === 'pay' && e.kind === 'ink') inks++; if (e.k === 'hurt' || e.k === 'die') bites++; } s.evs = []; }
    me.st.hp = full; return { inks, bites, state: n.state, seen: n.seen };
  };
  const jet = run(['siphon']), bare = run([]);
  assert.ok(jet.inks >= 1 && jet.bites === 0, 'with a jet: ink, and never bitten: ' + JSON.stringify(jet));
  assert.ok(bare.bites >= 1 && bare.inks === 0, 'the same dash without one is bitten: ' + JSON.stringify(bare));
});

test('better aim: with swimming flaps a late break leaves the leap, and it overshoots', () => {
  const run = (wear: PartKey[]) => {
    const s = sea('AIM1', wear), me = s.me; s.answers.aim = 1; const n = s.spawn('lyrarapax', me.x + 330, me.y); n.len = me.len * 1.3; n.aims = true; n.a = Math.PI; n.state = 'hunt'; n.t = 5; s.lay(n);
    let bitten = 0, over = 0, breakT = 0, sideA = 0; const full = me.st.hp;
    for (let i = 0; i < 60 * 12; i++) {
      quiet(s, (q) => q === n); n.hp = n.max; const ax = me.x - n.x, ay = me.y - n.y, d = Math.hypot(ax, ay) || 1; let dx = 0, dy = 0, dash = false;
      if (n.state === 'coil' && n.t <= 0.5 && breakT <= s.time) { breakT = s.time + 0.55; sideA = Math.atan2(ay, ax) - 1.3; }
      if (breakT > s.time) { dx = Math.cos(sideA); dy = Math.sin(sideA); dash = true; } else if (n.state !== 'coil' && n.state !== 'lunge') { const k = d > 420 ? -0.3 : 0.18; dx = ax / d * k; dy = ay / d * k; }
      s.step(1 / 60, { dx, dy, dash, shock: false }); for (const e of s.evs as { k: string; b?: string; kind?: string }[]) { if (e.k === 'hurt' && e.b === 'lyrarapax') bitten++; if (e.k === 'pay' && e.kind === 'overshoot') over++; } s.evs = []; me.hp = full;
    }
    return { bitten, over };
  };
  const fins = run(['flaps']), bare = run([]);
  assert.ok(fins.over >= 1, 'an aimed leap overshot: ' + JSON.stringify(fins));
  assert.ok(fins.bitten < bare.bitten || (fins.bitten === 0 && bare.bitten === 0), 'flaps are bitten less over 12 s: ' + JSON.stringify({ fins, bare }));
});

test('better aim reads a fast turner: on fins, dashing the way you face runs into its crosshair; holding, or a lateral line, escapes (round 15)', () => {
  /* the player drifts up (facing up) while a hunter to its right crouches; at the lock it dashes on the way it faces, or holds still */
  const run = (wear: PartKey[], up: boolean) => {
    const s = sea('AIM2', wear), me = s.me; s.answers.aim = 1; const n = s.spawn('lyrarapax', me.x + 300, me.y); n.len = me.len * 1.3; n.aims = true; n.a = Math.PI; n.state = 'hunt'; n.t = 5; s.lay(n); me.a = -Math.PI / 2;
    let bitten = 0, over = 0, brk = -1, side = 0; const full = me.st.hp;
    for (let i = 0; i < 60 * 4 && brk < 0 || (brk >= 0 && i < brk + 60 * 2); i++) {
      quiet(s, (q) => q === n); n.hp = n.max; let dx = 0, dy = -0.25, dash = false;
      if (brk < 0 && n.state === 'coil' && n.t <= 0.45) { brk = i; side = up ? -1 : 1; }
      if (brk >= 0 && i < brk + 33 && side < 0) { dx = 0; dy = -1; dash = true; } else if (brk >= 0) { dy = 0; }
      s.step(1 / 60, { dx, dy, dash, shock: false }); for (const e of s.evs as { k: string; b?: string; kind?: string }[]) { if (e.k === 'hurt' || e.k === 'die') bitten++; if (e.k === 'pay' && e.kind === 'overshoot') over++; } s.evs = []; me.hp = full;
    }
    return { bitten, over, broke: brk >= 0 };
  };
  const toward = run(['flaps'], true), away = run(['flaps'], false), hid = run(['flaps', 'lateral'], true);
  assert.ok(toward.broke && away.broke && hid.broke, 'it crouched and locked each time: ' + JSON.stringify({ toward, away, hid }));
  assert.ok(toward.bitten >= 1, 'fins breaking the way they face run into the crosshair: ' + JSON.stringify(toward));
  assert.ok(away.bitten === 0 && away.over >= 1, 'holding still leaves it to its crosshair, and it overshoots: ' + JSON.stringify(away));
  assert.ok(hid.bitten === 0, 'a lateral line: the same dash is not read: ' + JSON.stringify(hid));
});

test('crushing jaws learn: a jet gets you past each one once, an ink sac every time (round 16)', () => {
  const run = (wear: PartKey[]) => {
    const s = sea('INK2', wear), me = s.me; s.answers.crack = 1; const n = s.spawn('lyrarapax', me.x + 260, me.y); n.len = me.len * 1.3; n.crush = true; n.a = Math.PI; n.state = 'hunt'; n.t = 5; s.lay(n);
    let inks = 0, bites = 0, launches = 0, was = ''; const full = me.st.hp; me.st.hp = me.hp = 60;
    for (let i = 0; i < 60 * 14 && launches < 2; i++) {
      quiet(s, (q) => q === n); n.hp = n.max; me.breath = 1; const d = Math.hypot(n.x - me.x, n.y - me.y) || 1;
      s.step(1 / 60, { dx: d > 200 ? (n.x - me.x) / d * 0.3 : 0, dy: d > 200 ? (n.y - me.y) / d * 0.3 : 0, dash: false, shock: false }); me.hp = me.st.hp;
      for (const e of s.evs as { k: string; kind?: string }[]) { if (e.k === 'pay' && e.kind === 'ink') inks++; if (e.k === 'hurt' || e.k === 'die') bites++; } s.evs = [];
      if (was === 'coil' && n.state !== 'coil') launches++; was = n.state; if (launches >= 2 && n.state === 'tired') break;
    }
    for (let i = 0; i < 60 && launches >= 2; i++) { quiet(s, (q) => q === n); n.hp = n.max; s.step(1 / 60, { dx: 0, dy: 0, dash: false, shock: false }); for (const e of s.evs as { k: string; kind?: string }[]) { if (e.k === 'pay' && e.kind === 'ink') inks++; if (e.k === 'hurt' || e.k === 'die') bites++; } s.evs = []; me.hp = me.st.hp; }
    me.st.hp = full; return { inks, bites, launches, learned: !!n.learned };
  };
  const jet = run(['siphon']), sac = run(['ink']);
  assert.ok(jet.launches >= 2 && sac.launches >= 2, 'it launched twice each time: ' + JSON.stringify({ jet, sac }));
  assert.ok(jet.inks === 1 && jet.learned && jet.bites >= 1, 'a jet: inked once, then it learned and the second lunge landed: ' + JSON.stringify(jet));
  assert.ok(sac.inks >= 2 && sac.bites === 0, 'an ink sac: inked both times, never bitten: ' + JSON.stringify(sac));
});
