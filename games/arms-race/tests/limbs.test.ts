/**
 * Dec 25 2026 (Collins: "appendages with modifiers, like an eye stalk with a modifier to perception"): the jointed limb comes in four kinds, and each
 * number in forms.ts (limb: len, sense, reach, hold) is read by the sim: how far an eye held on it sees, where its tip is, and how hard a grip on it holds.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartKey, Placed } from '../src/data';
import { LIMB, limbOf } from '../src/forms';
import { Genome, newGenome, oval, Sim, stats } from '../src/sim';

const arm = (f: number, hold?: PartKey): Placed => ({ k: 'limb', s: 0.7, side: -1, rot: 1, size: 2, f, ...(hold ? { hold: { k: hold, size: 2 } } : {}) });
const body = (...ps: Placed[]): Genome => { const g = oval(newGenome('trilo'), 6); g.parts = [{ k: 'pore', s: 1, side: 0, rot: 0, size: 1 }, ...ps]; return g; };

test('an eye held on an eye stalk sees farther than one on a plain limb, which sees farther than one on the body', () => {
  const sight = (g: Genome) => stats(g, 6).sight, onBody = sight(body({ k: 'eye', s: 0.7, side: -1, rot: 0, size: 2 })), plain = sight(body(arm(0, 'eye'))), stalk = sight(body(arm(1, 'eye')));
  assert.ok(plain > onBody, `${plain} vs ${onBody}`); assert.ok(stalk > plain * 1.05, `${stalk} vs ${plain}`);
  assert.ok(sight(body(arm(1))) > sight(body(arm(0))), 'an empty eye stalk still sees a little farther');
});

test('a long arm reaches its tip out farther, and a clasping arm less far', () => {
  const tip = (f: number) => { const s = new Sim(body(arm(f, 'dart')), 'easy'), me = s.me, p = s.me.g.parts.find((q) => q.k === 'limb')!, root = s.face(me, p), t = s.face(me, { ...p.hold!, s: p.s, side: p.side, rot: p.rot, on: p }); return Math.hypot(t.x - root.x, t.y - root.y); };
  const [plain, long, clasp] = [tip(0), tip(2), tip(3)]; assert.ok(Math.abs(long / plain - limbOf({ k: 'limb', f: 2 }).len) < 0.02, `${long / plain}`); assert.ok(Math.abs(clasp / plain - limbOf({ k: 'limb', f: 3 }).len) < 0.02, `${clasp / plain}`);
  assert.ok(limbOf({ k: 'limb', f: 2 }).reach > LIMB.reach && limbOf({ k: 'limb', f: 1 }).reach < LIMB.reach);
});

test('a grip on a clasping arm survives a pull that tears a plain limb loose, and holds a giant longer', () => {
  const pull = (f: number, apex = false, secs = 0.05) => { const s = new Sim(body(arm(f, 'pincer')), 'easy'), me = s.me, p = live(s), n = s.npcs.find((q) => q.b.life !== 'fixed')!; n.apex = apex; n.hp = n.max = 999;
    const hold = limbOf(p.on).hold, F = s.face(me, p), d = 10 + 4 * p.size + 120; n.spine.forEach((q) => { q.x = F.x + d; q.y = F.y; }); n.x = F.x + d; n.y = F.y;
    me.latch = { n, p, j: 0, t: 9, drip: 0, age: 0, hold }; for (let t = 0; t < secs; t += 0.05) s.tether(0.05); return !!me.latch; };
  const live = (s: Sim) => { const L = s.me.g.parts.find((q) => q.k === 'limb')!; return { ...L.hold!, s: L.s, side: L.side, rot: L.rot, on: L } as Placed; };
  assert.equal(pull(0), false, 'a plain limb tears loose'); assert.equal(pull(3), true, 'a clasping arm holds on');
  const giant = (f: number) => { let t = 0; const s = new Sim(body(arm(f, 'pincer')), 'easy'), me = s.me, p = live(s), n = s.npcs.find((q) => q.b.life !== 'fixed')!; n.apex = true; n.hp = n.max = 999; const F = s.face(me, p); n.spine.forEach((q) => { q.x = F.x; q.y = F.y; }); me.latch = { n, p, j: 0, t: 9, drip: 0, age: 0, hold: limbOf(p.on).hold }; while (me.latch && t < 9) { s.tether(0.05); t += 0.05; } return t; };
  assert.ok(giant(3) > giant(0) * 1.6, `${giant(3)} vs ${giant(0)}`); assert.ok(giant(0) > 0.6, 'a giant is not torn loose at once');
});
