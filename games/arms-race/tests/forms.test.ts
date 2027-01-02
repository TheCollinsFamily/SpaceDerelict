import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BASIC, BODIES, costOf, PART, PART_RATIO, PARTS, PartKey, Placed, STARTS } from '../src/data';
import { biteOf, COAT, FORMS, formsOf, limbOf, SKIN, SKINS, tag, Tag, TRIMS } from '../src/forms';
import { armOf } from '../src/arms';
import { CONDS, MutKey, MUTS, newRun } from '../src/run';
import { cloneGenome, Genome, newGenome, oval, rigOf, Sim, stats } from '../src/sim';

const art = (n: string) => assert.ok(fs.existsSync('public/art/' + n + '.webp'), 'no picture ' + n);
const body = (p: Placed): Genome => { const g = oval(newGenome('trilo'), 6); g.parts = PART[p.k].group === 'Mouths' ? [p] : [{ k: 'pore', s: 1, side: 0, rot: 0, size: 1 }, p]; return g; };
const TAGS: Tag[] = ['crack', 'pierce', 'hold', 'grip', 'bleed', 'gash', 'weak', 'poison', 'wide', 'plant', 'meat'];
/** Everything about a part that a form can change, as numbers where more is better. */
const worth = (k: PartKey, f: number): Record<string, number> => {
  const p: Placed = { k, s: 0.5, side: PART[k].belly ? 1 : -1, rot: 0, size: 2, f }, s = stats(body(p), 6) as unknown as Record<string, unknown>, out: Record<string, number> = {}; for (const q of Object.keys(s)) if (typeof s[q] === 'number') out[q] = q === 'hide' || q === 'drag' || q === 'snap' ? -(s[q] as number) : s[q] as number;
  const w = armOf(p); if (w) for (const q of Object.keys(w) as (keyof typeof w)[]) { const v = w[q]; if (q === 'every') out.arm_every = -(v as number); else if (typeof v === 'number') out['arm_' + q] = q === 'many' && !v ? 9 : v; else if (typeof v === 'boolean') out['arm_' + q] = +v; } for (const q of ['dmg', 'every', 'reach', 'many', 'stun', 'push', 'poison', 'bleed', 'slow', 'pierce', 'leech', 'chain']) out['arm_' + q] ??= 0;
  const b = biteOf(p); out.hurts = b ? b[0] : 0; out.quick = b ? -b[1] : -9; out.reaches = b ? b[2] : 0; for (const t of TAGS) out[t] = tag(p, t) ? 1 : 0; if (k === 'limb') { const l = limbOf(p); for (const q of Object.keys(l) as (keyof typeof l)[]) out['limb_' + q] = l[q]; } return out;
};

test('every part past the basics has two more forms, drawn, described, and at the same price', () => {
  const basic = ['pore', 'spot', 'cilia', 'flagellum']; for (const p of PARTS) { const F = FORMS[p.key]; if (p.trophy) continue; if (p.key === 'limb' /* Dec 25 2026: the jointed limb and its three kinds are drawn in code, not painted */) { assert.equal(F?.length, 3); for (const f of F!) assert.ok(f.name && f.does && f.science && f.limb); continue; } if (basic.includes(p.key)) { assert.ok(!F); continue; } assert.ok(F, p.key); F.forEach((f, i) => { if (!f.mark /* drawn in code over the plain painting */) { art(`p_${p.key}_${i + 1}`); assert.ok(PART_RATIO[`${p.key}_${i + 1}`]); } assert.ok(f.name && f.does && f.science, p.key); }); assert.notEqual(F[0].name, F[1].name); }
  const names = PARTS.flatMap((p) => [p.name, ...(FORMS[p.key] ?? []).map((f) => f.name)]); assert.equal(new Set(names).size, names.length, 'two things with one name: ' + names.filter((n, i) => names.indexOf(n) !== i)); assert.ok(BASIC.length && costOf('eye', 1) > 0);
});

test('no form is simply better or simply worse: each gains something and loses something', () => {
  for (const k of Object.keys(FORMS) as PartKey[]) { const a = formsOf(k).map((f) => worth(k, f)); for (const [x, y] of a.flatMap((_, i) => a.map((_, j) => [i, j]).filter(([i, j]) => i < j))) { const d = Object.keys(a[0]).map((q) => [q, a[y][q] - a[x][q]] as const); assert.ok(d.some(([, v]) => v > 1e-6), `${k} ${y} gains nothing over ${x}`); assert.ok(d.some(([, v]) => v < -1e-6), `${k} ${y} gives nothing up for ${x}`); } }
});

test('skins and second colors are free, drawn, and survive being saved', () => {
  assert.equal(new Set(SKINS.map((s) => s.name)).size, SKINS.length); for (const s of SKINS) { art('b_' + s.key); assert.ok(BODIES[s.key], s.key); } for (const k of Object.values(COAT)) assert.ok(SKIN[k]); for (const k of Object.keys(COAT)) assert.ok(STARTS.some((s) => s.id === k), k);
  const s = new Sim(newGenome('opabinia'), 'easy'), g = oval(s.me.g, 0), dna = s.dna; assert.equal(g.skin, COAT.opabinia); g.skin = 'koi'; g.trim = TRIMS.length - 1; g.parts[0].f = 2; s.hatch(g); assert.equal(s.dna, dna); assert.equal(rigOf(s.me.g), BODIES.koi); const b = Sim.load(JSON.parse(JSON.stringify(s.save()))); assert.equal(b.me.g.skin, 'koi'); assert.equal(b.me.g.trim, TRIMS.length - 1); assert.equal(b.me.g.parts[0].f, 2);
});

// ── The newer mutations and years ────────────────────────────────────────────
const run = (muts: MutKey[] = [], cond = 'calm') => { const r = newRun(1, MUTS.map((m) => m.key), null); r.owed = []; r.muts = [...muts]; const s = new Sim(newGenome('radio'), 'normal', 0, r); r.draft = null; r.owed = []; r.muts = [...muts]; r.conds[0] = cond as never; s.tally(); s.me.st = s.stat(s.me.g); s.me.hp = s.me.st.hp; s.npcs = []; s.food = []; return s; };
const still = { dx: 0, dy: 0, dash: false, shock: false };
const cut = (s: Sim, n: number, by = false) => { s.me.hurt = 0; if (n >= 999) s.me.slivered = true /* a staged death: this life's one warning hit is spent (Jan 1 2027) */; s.me.st = { ...s.me.st, plates: 0, slip: 0, flinch: 0 }; const h = s.me.hp, foe = by ? s.spawn(s.T.small[0], s.me.x + 60, s.me.y) : null; s.hurt(s.me, n * 1.75 * (0.95 + 1.4 * s.tier) / s.D.hurt /* Dec 25 2026: the sea was made harder (D.hurt); these tests check what a mutation does, at the damage they were written for */, 'test', s.me.x + 50, s.me.y, !!by, foe ?? undefined); return h - s.me.hp; };

test('every kind of year does something in the rules, and shows in the water or the sea itself', () => { const src = fs.readFileSync('src/sim.ts', 'utf8'); for (const c of CONDS) if (c.key !== 'calm') { assert.ok(src.includes(`'${c.key}'`), c.key); assert.ok(c.risk && c.prize, c.key); } assert.equal(CONDS.length, 18); });

test('the new mutations do what their cards say', () => {
  const plain = run(), st = plain.me.st, as = (k: MutKey) => run([k]).me.st;
  assert.equal(as('slow').hp, st.hp + 5); assert.ok(as('slow').speed < st.speed); assert.ok(as('float').turn > st.turn * 1.3); assert.equal(as('float').hp, st.hp - 1); assert.ok(as('echo').sight > st.sight * 1.4 && as('echo').feel >= 900);
  let s = run(['molt']); s.me.hp = s.me.st.hp; const full = s.me.hp; cut(s, full * 0.5, true); assert.ok(s.me.hp > full * 0.3 + 2, 'no new skin: ' + s.me.hp); const was = s.me.hp; cut(s, 1, true); assert.ok(s.me.hp < was, 'a second skin at once');
  s = run(['hoard']); s.dna = 100; s.banked = 0; s.run!.eggs = 2; cut(s, 999); assert.equal(s.dna, 100); s = run(); s.dna = 100; s.banked = 0; s.run!.eggs = 2; cut(s, 999); assert.ok(s.dna < 100);
  s = run(['split']); s.run!.eggs = 2; s.brood = [s.young(0)]; cut(s, 999); assert.equal(s.run!.eggs, 2); s.deadT = 0; s.me = s.brood[0] ?? s.me; s.me.alive = true; s.brood = [s.young(1)]; cut(s, 999); assert.equal(s.run!.eggs, 1, 'twice in one sea');
  s = run(['nurse']); s.brood = [s.young(0)]; s.kin = 3; assert.equal(s.brood[0].st.hp, s.me.st.hp * 2); for (let i = 0; i < 60 * 45; i++) { s.me.hurt = 1; s.stepRun(1 / 60); } assert.equal(s.brood.length, 2);
  s = run(['scar']); const d0 = s.dna; cut(s, 1, true); assert.ok(s.dna > d0); s = run(['adren']); cut(s, 1, true); assert.ok(s.haste >= 1.35);
  const hit = (k: MutKey[], low: boolean) => { const s = run(k); let sum = 0; const n = s.spawn(s.T.peers[0], s.me.x + 500, s.me.y); n.hp = n.max * (low ? 0.4 : 1); sum = s.fury(s.me, n); return sum; }; assert.ok(hit(['finish'], true) > hit([], true) * 1.6); assert.ok(hit(['finish'], false) < hit([], false)); assert.ok(hit(['finish', 'blood'], true) > hit(['finish'], true) * 1.2);
  s = run(['segs']); s.run!.muts = []; s.run!.draft = { from: 'sea', picks: ['segs'] } as never; s.take('segs'); assert.equal(s.me.g.more, 2); assert.equal(cloneGenome(s.me.g).more, 2);

});

test('looking again costs DNA, more each time, and deals other cards', () => {
  const s = new Sim(newGenome('radio'), 'normal', 0, newRun(1, MUTS.map((m) => m.key), null)); while (!s.run!.draft) s.step(1 / 60, still); s.dna = 500; const a = s.redeal, was = s.run!.draft.picks.join(); let other = false; assert.ok(s.deal2()); assert.equal(s.dna, 500 - a); assert.equal(s.redeal, a * 2); other = s.run!.draft!.picks.join() !== was; assert.ok(other); assert.equal(s.run!.draft!.picks.length, 4); s.dna = 1; assert.ok(!s.deal2()); assert.ok(s.run!.draft);
});

test('warm water is quicker, clear water shows more, and lean food counts for more', () => {
  const a = run(), w = run([], 'warm'), g = run([], 'glass'), l = run([], 'lean'); assert.ok(w.me.st.speed > a.me.st.speed * 1.1); assert.ok(g.me.st.sight > a.me.st.sight * 1.4); const v = (s: Sim) => { const d = s.dna; s.gain(5, true); return s.dna - d; }; assert.ok(v(l) > v(a) * 1.3); const y = run([], 'away'); for (let i = 0; i < 30; i++) { y.growth = y.need * 0.5; y.quiet = 0; y.populate(true); } assert.ok(!y.npcs.some((n) => n.apex), 'the giant is not away'); assert.ok(a.T.water && run([], 'sick').cond === 'sick');
});
