import test from 'node:test';
import assert from 'node:assert/strict';
import { costOf, DEEDS, PART, PARTS, PartKey, STARTS, TIERS } from '../src/data';
import { ACTIVE, ARMS, armOf, BONDS } from '../src/arms';
import { BATCHES, inBatch, MutKey, MUTS, newRun, opened, shutParts } from '../src/run';
import { binds, bondOf, bondFx } from '../src/war';
import { addPart, Bot, cloneGenome, fits, Genome, genomeCost, newGenome, Npc, oval, segCap, segCost, settle, Sim, sockets, spill, stats, taken } from '../src/sim';

const idle = { dx: 0, dy: 0, dash: false, shock: false };
const sea = (parts: [PartKey, number, number, -1 | 0 | 1][], tier = 4, muts: MutKey[] = []) => { const r = newRun(1, MUTS.map((m) => m.key), null), s = new Sim(newGenome('arrow'), 'normal', 0, r); r.draft = null; r.owed = []; r.muts = muts; s.tier = tier; s.tally(); const g = oval(newGenome('arrow'), tier); g.parts = []; g.segs = 3; for (const [k, z, at, side] of parts) assert.ok(addPart(g, tier, k, z, at, side), 'no room for ' + k); s.me = s.body(g, 0, 200, 120); s.npcs = []; s.food = []; s.brood = []; s.zoomLeft = 1; return s; };
const put = (s: Sim, dx: number, dy: number, hp = 400): Npc => { const n = s.spawn(s.T.peers.find((i) => s.spawn(i, 0, 0).b.life === 'swim')!, s.me.x + dx, s.me.y + dy); s.npcs = s.npcs.filter((q) => q === n || q.max > 300); n.hp = n.max = hp; n.seen = 5; n.hp = hp - 1; n.spine.forEach((p) => { p.x = n.x; p.y = n.y; }); n.stun = 9; if (!s.npcs.includes(n)) s.npcs.push(n); return n; };
const go = (s: Sim, sec: number, inp: object = idle) => { for (let i = 0; i < sec * 60; i++) { s.me.hurt = 1; s.step(1 / 60, { ...idle, ...inp }); } const e = s.evs; s.evs = []; return e; };
const MOUTH: [PartKey, number, number, 0] = ['comb', 1, 1, 0];

test('every weapon hurts something, each in its own way', () => {
  for (const k of Object.keys(ARMS) as PartKey[]) {
    const side = PART[k].belly ? 1 : -1, s = sea([MOUTH, [k, 2, k === 'club' ? 0.1 : 0.6, side]]), w = armOf(s.me.g.parts.find((p) => p.k === k)!)!, back = w.way === 'back', at: [number, number] = back ? [-195, 0] : w.way === 'front' || w.way === 'ram' ? [55, 0] : w.way === 'guard' ? [0, -100] : w.way === 'pass' ? [10, side * 45] : [0, side * 60]; if (w.way === 'near') { const q = s.at(s.me, 0.6, side); at[0] = q.x - s.me.x; at[1] = q.y - s.me.y + side * 25; }
    const n = put(s, ...at); let hurt = 0; for (let i = 0; i < 12 && !hurt; i++) { n.x = s.me.x + at[0]; n.y = s.me.y + at[1]; n.spine.forEach((p) => { p.x = n.x; p.y = n.y; }); if (w.way === "drop") { s.hands = true; s.me.g.keys = { mine: "l" }; } go(s, 0.5, { use: ['l'], dx: w.way === 'drop' || w.way === 'pass' || w.way === 'ram' || w.way === 'dash' ? 1 : 0.01, dash: i % 3 === 0 }); hurt = n.max - 1 - n.hp; if (w.way === 'drop' && s.mines.length) { const m = s.mines[0]; m.t = 10; n.x = m.x; n.y = m.y; s.lay(n); go(s, 0.1); hurt = n.max - 1 - n.hp; } }
    assert.ok(hurt > 0.2, `${k} did nothing (${hurt})`);
  }
});

test('a weapon left to itself never wakes what has not noticed you', () => {
  const s = sea([MOUTH, ['lash', 3, 0.5, -1], ['arc', 2, 0.3, -1], ['smash', 2, 0.8, 1]]), n = put(s, 40, -50); n.seen = 0; n.hp = n.max; n.state = 'calm'; n.b = { ...n.b, hunts: false }; s.hands = true; const e = go(s, 2); assert.equal(n.hp, n.max); assert.ok(!e.some((q) => q.k === 'arm'));
});

test('buttons: one strike takes the left click, the spark the right, and a choice of yours beats both', () => {
  const g = sea([MOUTH, ['smash', 1, 0.8, 1], ['dart', 1, 0.6, -1], ['shock', 1, 0.4, 1]]).me.g; assert.deepEqual(binds(g), { smash: 'l', dart: 'auto', shock: 'r' }); g.keys = { dart: 'l', smash: 'q' }; assert.deepEqual(binds(g), { dart: 'l', smash: 'q', shock: 'r' }); assert.ok(ACTIVE.every((k) => PART[k]));
  const s = sea([MOUTH, ['smash', 2, 0.85, 1]]); s.hands = true; const n = put(s, 55, 0); go(s, 0.5); const was = n.hp; n.x = s.me.x + 55; n.y = s.me.y; n.spine.forEach((p) => { p.x = n.x; p.y = n.y; }); const e = go(s, 0.3, { use: ['l'], dx: 0.01 }); assert.equal(was, n.max - 1, 'it struck without the button'); assert.ok(e.some((q) => q.k === 'arm') && n.hp < was);
});

test('big end parts take the sockets beside them, and a small body has no room for that', () => {
  const g = oval(newGenome('arrow'), 2); g.parts = []; assert.ok(addPart(g, 2, 'grasp', 4, 1, 0)); assert.equal(spill(g, -1, 1) + spill(g, 1, 1), 3); const n = sockets(g, 2); assert.equal(taken(g, 2, -1).filter((x) => x >= 0).length, 2); while (addPart(g, 2, 'spine', 1, 0.9, -1)); assert.equal(g.parts.length, 1 + n - 2); assert.ok(fits(g, 2)); assert.ok(!addPart(g, 2, 'tail', 4, 0, 0), 'a huge tail with no room on either side');
});

test('body segments cost more each, give room and length, and are paid back', () => {
  const g = oval(newGenome('arrow'), 3), n = sockets(g, 3), c = genomeCost(g); g.segs = 2; assert.equal(sockets(g, 3), n + 2); assert.equal(genomeCost(g), c + segCost(2)); assert.ok(segCost(3) - segCost(2) > segCost(2) - segCost(1)); assert.ok(segCap(0) < segCap(5) && segCap(10) === 8); const s = new Sim(newGenome('arrow'), 'easy'); s.dna = 500; s.parts.add('spine'); assert.ok(new Bot().design(s).segs);
});

test('two kinds of mouth cost something on every mouthful; a plant eater gets a body to show for it', () => {
  const b = (ks: [PartKey, number, number, -1 | 0 | 1][], plan = 'arrow') => { const g = oval(newGenome(plan), 3); g.parts = []; for (const [k, z, at, side] of ks) addPart(g, 3, k, z, at, side); return stats(g, 3); };
  const both = b([['comb', 1, 1, 0], ['hooks', 1, 0.9, 1]]), plant = b([MOUTH]), meat = b([['hooks', 1, 1, 0]]), gut = b([['comb', 1, 1, 0], ['hooks', 1, 0.9, 1], ['gut', 3, 0.4, 1]]), born = b([['comb', 1, 1, 0], ['hooks', 1, 0.9, 1]], 'bristle');
  assert.ok(both.split > 0.2 && !plant.split && !meat.split); assert.ok(gut.split < both.split && born.split < both.split); assert.ok(plant.graze && !both.graze && plant.hp > meat.hp && plant.arms > meat.arms);
});

test('a grazer fills a stampede by grazing, cannot be bitten in it, and runs things down', () => {
  const s = sea([MOUTH, ['tail', 2, 0, 0]], 3); for (let i = 0; i < 40 && s.ire < 1; i++) s.eat(s.me, { ...s.addFood('algae', 0, 0), val: 2, bad: false }); assert.equal(s.ire, 1); const n = put(s, 90, 0); n.b = { ...n.b, hunts: true }; go(s, 0.2, { dx: 1, dash: true }); assert.ok(s.rush > 0 && s.ire === 0); const hp = s.me.hp; s.me.hurt = 0; s.hurt(s.me, 5, 'test', 0, 0, true, n); assert.equal(s.me.hp, hp); for (let i = 0; i < 20; i++) { n.x = s.me.x + 50; n.y = s.me.y; n.spine.forEach((p) => { p.x = n.x; p.y = n.y; }); s.step(1 / 60, { ...idle, dx: 1 }); } assert.ok(n.hp < n.max - 2); assert.ok((s.did.trample ?? 0) > 0);
});

test('blood brings scavengers, and they come to the meat', () => {
  const s = sea([['grasp', 2, 1, 0], ['tail', 2, 0, 0]], 4), n = put(s, 150, 0, 5); n.len = 300; s.lastScent = -99; s.harm(n, 99, true, 0); assert.equal(s.scents.filter((q) => q.big).length, 1); go(s, 3); const c = s.npcs.filter((q) => q.came); assert.ok(c.length >= 3, 'nobody came'); const d0 = Math.min(...c.map((q) => Math.abs(q.x - 150))); go(s, 5); assert.ok(Math.min(...c.filter((q) => q.hp > 0).map((q) => Math.abs(q.x - 150))) < d0);
});

test('every bond fits real parts and changes something', () => {
  for (const m of MUTS) {
    const B = BONDS[m.key]; assert.ok(B && B.does && B.with.length >= 2, m.key); for (const k of B.with) assert.ok(PART[k], k); assert.ok(B.own || B.st || (B.on && B.fx), m.key + ' does nothing'); if (m.key === 'junk') continue;
    const g: Genome = oval(newGenome('arrow'), 6); g.parts = []; g.segs = 8; const none = bondOf(m.key, g); for (const k of B.with.slice(0, 2)) g.parts.push({ k, size: 2, s: 0.5, side: 1, rot: 0 }); assert.equal(none, 0); assert.ok(bondOf(m.key, g) >= 1.2 && bondOf(m.key, g) <= 4, m.key);
    if (B.st) { const on = sea([], 6, [m.key]), v = on.stat(g) as unknown as Record<string, number>, w = sea([], 6, [m.key]).stat({ ...g, parts: [] }) as unknown as Record<string, number>; assert.ok(Object.keys(B.st).some((k) => v[k] !== w[k]), m.key); }
  }
});

test('what a bond sets off really goes off', () => {
  for (const m of MUTS) { const B = BONDS[m.key]; if (!B.fx || !B.on) continue; const s = sea([], 5, [m.key]); s.me.g.parts = B.with.map((k) => ({ k, size: 2, s: 0.5, side: 1 as const, rot: 0 })); s.me.st = s.stat(s.me.g); s.me.hp = s.me.st.hp / 2; s.me.breath = 0.2; s.brood = [s.young(0)]; s.brood[0].hp = 1; s.brood[0].x = s.me.x; s.brood[0].y = -300; s.t.molt = 20; s.run!.tail = s.tier; s.me.y = -300; s.me.spine.forEach((p) => { p.y = -300; });
    const n = put(s, 60, 0, 60), o = put(s, 120, 40, 60), l = put(s, 90, 60, 60); s.npcs = [n, o, l]; s.evs = []; for (const q of s.npcs) { q.stun = 0; q.state = 'hunt'; q.hard = true; q.b = { ...q.b, hunts: true }; q.poison = 1; if (B.fx === 'drag') { q.b = { ...q.b, hunts: false }; q.len = 30; } if (B.fx === 'wash') { q.x = s.me.spine[13].x - 70; q.y = s.me.spine[13].y; } if (B.fx === 'exec') q.hp = 5; }
    const look = () => JSON.stringify([s.me.hp, s.me.breath, s.dna, s.clouds.length, s.brood.length, s.brood[0]?.hp, s.t.molt, s.run!.tail, s.run!.n, s.unseen, s.npcs.map((q) => [q.hp, q.stun, q.vx, q.vy, q.slow, q.poison, q.bleed, q.state, q.ramp])]), was = look(); for (let i = 0; i < 6; i++) bondFx(s, B.on, { n, x: n.x, y: n.y, sneak: true, dmg: 3, dt: 0.5 }); assert.notEqual(look(), was, m.key); }
});

test('the strange ones: rivals, last supper, fused mates, stolen organs, starting over, puppets, help', () => {
  let s = sea([['hooks', 2, 1, 0]], 3, ['cannibal']); s.hatch(cloneGenome(s.me.g)); assert.equal(s.brood.length, 0); const r = s.npcs.filter((n) => n.sib); assert.ok(r.length >= 2); const d = s.dna, hp = s.me.st.hp; s.harm(r[0], 999, true, 0); assert.ok(s.dna > d + 10 && s.me.st.hp > hp);
  s = sea([['hooks', 2, 1, 0]], 3, ['widow', 'fused']); const d1 = s.dna, h1 = s.me.st.hp; s.wed(s.young(0)); assert.ok(s.dna > d1 + 20 && s.me.st.hp === h1 + 2);
  s = sea([['hooks', 2, 1, 0]], 3, ['klepto']); const n = put(s, 90, 0, 3), cost = genomeCost(s.me.g); s.harm(n, 99, true, 0); assert.ok(s.me.g.parts.some((p) => p.loan), 'nothing stolen'); assert.equal(genomeCost(s.me.g), cost); assert.ok(!s.save().g.parts.some((p) => p.loan)); s.unloan(); assert.ok(!s.me.g.parts.some((p) => p.loan));
  s = sea([['hooks', 2, 1, 0]], 3, ['undying']); const eggs = s.run!.eggs; s.growth = 100; s.me.hurt = 0; s.me.slivered = true /* a staged death: the warning hit is spent (Jan 1 2027) */; s.hurt(s.me, 999, 'test', 0, 0); assert.ok(s.me.alive && s.me.hp > 0 && s.growth < 80); s.me.hurt = 0; s.hurt(s.me, 999, 'test', 0, 0); assert.ok(s.deadT > 0 && s.run!.eggs === eggs - 1, 'twice in one sea');
  s = sea([['hooks', 2, 1, 0]], 3, ['alarm']); const b = put(s, 80, 0, 50); s.me.hurt = 0; s.hurt(s.me, 1.75 * (0.95 + 1.4 * s.tier) / s.D.hurt /* Dec 25 2026: at the damage it was written for, before the harder sea */, 'test', b.x, b.y, true, b); assert.ok(s.npcs.some((q) => q.after === b), 'nobody came'); go(s, 8); assert.ok(b.hp < 10, 'it never got there');
  s = sea([['hooks', 2, 1, 0]], 3, ['puppet']); const p = put(s, 80, 0, 80), o = put(s, 260, 0, 80); s.npcs = [p, o]; p.puppet = 12; p.stun = 0; o.stun = 99; go(s, 6); assert.ok(o.hp < 78, 'the puppet did nothing');
});

test('deeds and batches: each animal has one, each batch is shut until its own is done, and can be done', () => {
  for (const s of STARTS) assert.equal(!!s.locked, !!DEEDS[s.id], s.id); const all = BATCHES.flatMap((b) => b.parts); assert.equal(new Set(all).size, all.length); for (const b of BATCHES) { assert.ok(b.parts.length + inBatch(b.key).length >= 1, b.key); assert.ok(shutParts([]).length && !shutParts([b.key]).some((p) => b.parts.includes(p))); for (const k of inBatch(b.key)) { assert.ok(!opened([]).includes(k)); assert.ok(opened([], [b.key]).includes(k)); } }
  // Nothing that is shut may be dropped, by anything, in any sea.
  for (let t = 1; t < TIERS.length; t++) { const s = sea([['hooks', 2, 1, 0]], t); s.shut = new Set(shutParts([])); s.parts = new Set(PARTS.map((p) => p.key).filter((k) => !s.shut.has(k))); for (const id of [...s.T.small, ...s.T.peers, ...s.T.hunters]) s.harm(s.spawn(id, 0, 0), 9999, true, 0); for (let i = 0; i < 10; i++) s.event(); assert.ok(!s.food.some((f) => f.kind === 'part'), 'dropped ' + s.food.find((f) => f.kind === 'part')?.part); }
});

test('a save from before all this still opens, with room for what it wears', () => {
  const s = new Sim(newGenome('arrow'), 'normal'); s.tier = 2; const g = oval(newGenome('arrow'), 2); g.parts = []; for (let i = 0; i < 3; i++) g.parts.push({ k: 'spine', size: 2, s: 0.2 + i * 0.3, side: -1, rot: 0 }); for (let i = 0; i < 3; i++) g.parts.push({ k: 'leg', size: 2, s: 0.2 + i * 0.3, side: 1, rot: 0 }); g.parts.push({ k: 'grasp', size: 4, s: 1, side: 0, rot: 0 }, { k: 'tail', size: 4, s: 0, side: 0, rot: 0 }); const v = JSON.parse(JSON.stringify(s.save())); v.g = g; v.gen = 4; const b = Sim.load(v); assert.equal(b.me.g.parts.length, 8); assert.ok(fits(b.me.g, 2)); settle(b.me.g, 2); assert.ok(b.called); assert.ok(costOf('grasp', 4) > costOf('grasp', 3));
});
