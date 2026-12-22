/** The rules of a counted run, one by one. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { newGenome, Sim } from '../src/sim';
import { COND, CONDS, FEATS, LADDER, ladderMeta, MUT, MutKey, MUTS, newMeta, newRun, opened, PAIRS, pairOf, Relict } from '../src/run';

const all = MUTS.map((m) => m.key);
const run = (muts: MutKey[] = [], level = 1, plan = 'radio', relict: Relict | null = null) => { const r = newRun(level, all, relict); r.owed = []; r.muts = [...muts]; const s = new Sim(newGenome(plan), 'normal', 0, r); s.npcs = []; return s; };
const give = (s: Sim, k: MutKey) => { s.run!.draft = { from: 'birth', picks: [k] }; s.take(k); };
const tick = (s: Sim, sec: number) => { for (let i = 0; i < sec * 30; i++) s.step(1 / 30, { dx: 0, dy: 0 }); };
const kill = (s: Sim) => { s.deadT = 0; s.me.hurt = 0; s.me.hp = 0.1; s.hurt(s.me, 99, 'a tester', s.me.x + 9, s.me.y, false); };

test('every mutation has a picture, a gift and a price, and every locked one has its own deed', () => {
  for (const m of MUTS) { assert.ok(existsSync(`public/art/m_${m.key}.webp`), m.key + ' has no picture'); assert.ok(m.gift && m.price && m.science, m.key); }
  const locked = MUTS.filter((m) => m.feat), src = readFileSync('src/sim.ts', 'utf8'); assert.equal(new Set(locked.map((m) => m.feat)).size, locked.length); assert.equal(Object.keys(FEATS).length, locked.length);
  for (const f of Object.keys(FEATS)) assert.ok(src.includes(`feat('${f}')`) || src.includes(`count('${f}'`), f + ' can never be done'); assert.equal(opened([]).length, all.length - locked.length - MUTS.filter((m) => m.batch).length);
  for (const k of all) assert.ok(src.includes(`'${k}'`), k + ' does nothing in the rules'); for (const p of PAIRS) assert.ok(src.includes(`'${p.key}'`), p.name + ' does nothing'); for (const c of CONDS) if (c.key !== 'calm') assert.ok(src.includes(`'${c.key}'`), c.name + ' does nothing');
});
test('no two halves of a pair shut each other out', () => { for (const p of PAIRS) { const s = run([p.of[0]], 1, 'mandi'); s.me.st = { ...s.me.st, hunts: true, plant: 1, meat: 1 }; assert.ok(s.fits(p.of[1]), p.name); assert.equal(pairOf(p.of[1], [p.of[0]])[0].key, p.key); give(s, p.of[1]); assert.ok(s.pairs.some((q) => q.key === p.key)); } });
test('a choice stops the sea, gives what it says, and can be let pass for DNA', () => {
  const s = new Sim(newGenome('radio'), 'normal', 0, newRun(1, opened([]))); assert.equal(s.run!.draft!.picks.length, 4); assert.equal(new Set(s.run!.draft!.picks).size, 4); const t = s.time; tick(s, 1); assert.equal(s.time, t, 'the sea moved on during a choice');
  for (const k of s.run!.draft!.picks) assert.ok(!MUT[k].feat, 'offered one that was never found'); s.take('twin'); assert.ok(s.run!.draft, 'took a card that was not on the table'); const d = s.dna; s.take(null); assert.equal(s.dna, d + 20); assert.equal(s.run!.muts.length, 0); tick(s, 0.2); assert.ok(s.time > t);
});
test('gifts and prices land on the body', () => {
  const base = run().me.st, st = (k: MutKey) => { const s = run(); give(s, k); return s.me; };
  assert.ok(st('giant').len > 110 && st('giant').st.hp > base.hp); assert.ok(st('dwarf').st.speed > base.speed && st('dwarf').st.hp < base.hp); assert.ok(st('jaw').st.hp < base.hp); assert.ok(st('reach').st.reach > base.reach); assert.ok(st('thick').st.speed < base.speed); assert.ok(st('hot').st.speed > base.speed * 1.15);
});
test('the first brood in a sea lays an egg, the second does not, and the nest has room for three', () => {
  const s = run(); kill(s); assert.equal(s.run!.eggs, 2); s.hatch(s.me.g); assert.equal(s.run!.eggs, 3); kill(s); s.hatch(s.me.g); assert.equal(s.run!.eggs, 2); const t = run(['eggs']); assert.equal(t.eggRoom, s.eggRoom + 1);
});
test('without eggs the line is over, and stays over', () => {
  const s = run(); for (let i = 0; i < 3; i++) { kill(s); assert.equal(s.run!.over, ''); assert.equal(s.run!.eggs, 2 - i); tick(s, 4); assert.ok(s.me.alive); s.brood = []; } kill(s); assert.equal(s.run!.over, 'lost'); assert.equal(s.run!.by, 'a tester'); assert.ok(s.evs.some((e) => e.k === 'extinct')); tick(s, 12); assert.equal(s.run!.over, 'lost'); assert.ok(s.run!.feats.includes('extinct'));
});
test('a tail saves you once in every sea', () => { const s = run(['tail']); kill(s); assert.equal(s.run!.eggs, 3); assert.ok(s.me.hp > 0); kill(s); assert.equal(s.run!.eggs, 2); });
test('what bites thorns is stabbed, and what bites bright colors thinks again', () => { for (const k of ['spite', 'warn'] as const) { const s = run([k]), n = s.spawn(s.T.giants[0] ?? 'arrow', 200, 300); n.hp = n.max = 50; s.hurt(s.me, 0.5, 'x', n.x, n.y, false, n as never); if (k === 'spite') assert.ok(n.hp < 50); else assert.ok(n.peace > 10); } });
test('leaving in the middle of a choice brings back the same choice, and the same line', () => {
  const s = new Sim(newGenome('radio'), 'normal', 0, newRun(2, opened([]))), back = Sim.load(JSON.parse(JSON.stringify(s.save()))); assert.deepEqual(back.run!.draft, s.run!.draft); back.take(back.run!.draft!.picks[0]); const again = Sim.load(JSON.parse(JSON.stringify(back.save()))); assert.deepEqual(again.run!.muts, back.run!.muts); assert.equal(again.me.st.hp, back.me.st.hp); assert.equal(again.run!.draft, null, 'a second birth gift for coming back');
});
test('leaving at the fork does not pay for the sea twice', () => {
  const s = run(); s.gain(9999, true); tick(s, 3); assert.equal(s.run!.draft?.from, 'sea'); s.take(null); assert.ok(s.fork); const b = Sim.load(JSON.parse(JSON.stringify(s.save()))); tick(b, 3); assert.equal(b.run!.draft, null); assert.deepEqual(b.fork, s.fork, 'the ways on changed for coming back');
});
test('every way on has its own weather, and at the top of the ladder no easy one', () => {
  for (let i = 0; i < 40; i++) for (const level of [1, 6]) { const s = run([], level); s.gain(9999, true); tick(s, 3); if (s.run!.draft) s.take(null); const c = s.fork!.map((w) => w.cond!); assert.ok(c.length > 1); assert.equal(new Set(c).size, c.length); if (level === 6) assert.ok(c.every((k) => !COND[k].easy), c.join()); s.go(s.fork![0]); assert.equal(s.cond, c[0]); }
});
test('a lost line comes back in the sea where it ended, and can be eaten', () => {
  const lost: Relict = { g: newGenome('arrow'), tier: 0, muts: ['ram', 'fat'], name: 'Protohertzina the unlucky', by: 'x', gens: 3, level: 1, min: 4 }, s = run([], 1, 'radio', lost); s.growth = s.need * 0.5; tick(s, 0.2); const n = s.npcs.find((n) => n.g)!; assert.ok(n, 'it never came'); assert.equal(n.b.name, lost.name); n.hp = 0.1; s.harm(n, 99, true, 0); tick(s, 2.5); assert.deepEqual(s.run!.draft!.picks.slice(0, 2), ['ram', 'fat']); assert.ok(s.run!.feats.includes('relict'));
});
test('each step of the ladder is at least as hard as the one below', () => { let was = 0; for (let l = 0; l < LADDER.length; l++) { const s = run([], l), d = s.D.hurt * s.D.speed; assert.ok(d >= was, LADDER[l].name); was = d; assert.ok(s.run!.eggs <= (l ? 3 : 5)); } });
test('the endless game knows nothing of any of this', () => {
  const s = new Sim(newGenome('radio'), 'normal'); assert.equal(s.run, null); for (let i = 0; i < 12; i++) { kill(s); tick(s, 4); s.brood = []; } assert.ok(s.me.alive); s.gain(9999, true); tick(s, 3); assert.ok(s.fork!.every((w) => !w.cond)); assert.ok(!s.evs.some((e) => ['draft', 'egg', 'extinct', 'feat', 'mut'].includes(e.k))); assert.equal(s.save().run, undefined);
});
test('a record or a run saved on the eight-rung ladder moves onto the five-rung one, once', () => {
  // Round 43: old Hard 1 to Hard 8 (levels 2..9) became Hard 1 to Hard 5 (levels 2..6). Nothing may point past the top, and a moved record is never moved twice.
  assert.equal(LADDER.length, 7);
  const old = { ...newMeta(), level: 9, top: 9, lines: [{ g: newGenome('radio'), tier: 3, muts: [], name: 'x', by: 'y', gens: 2, level: 7, min: 5 }] }, m = ladderMeta(JSON.parse(JSON.stringify(old)));
  assert.deepEqual([m.level, m.top, m.lines[0].level, m.ladder], [6, 6, 4, 2]); assert.deepEqual(ladderMeta(m).level, 6);
  for (let l = 0; l < 10; l++) { const n = ladderMeta({ ...newMeta(), level: l, top: l }); assert.ok(n.level >= 0 && n.level < LADDER.length && n.top >= 1 && n.top < LADDER.length, 'old level ' + l); }
  const s = run([], 1), save = JSON.parse(JSON.stringify(s.save())); save.run.level = 8; delete save.run.ladder; assert.equal(Sim.load(save).run!.level, 5);
  save.run.level = 5; save.run.ladder = 2; assert.equal(Sim.load(save).run!.level, 5);
});
