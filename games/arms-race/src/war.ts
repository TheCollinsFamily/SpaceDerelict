/**
 * Weapons going off, and what mutations do together with the parts that fit them. Rules only, like sim.ts: no drawing in here.
 * What a weapon or a bond is, is in arms.ts; this file is how it happens.
 */
import { BEAST, PartKey, POWER, SCALE, TIERS, LAST } from './data';
import { Arm, armOf, ACTIVE, Bond, BondStat, BONDS, Slot, STRIKES } from './arms';
import { MutKey } from './run';
import { angDiff, Body, faceOf, FLOOR, Genome, live, Npc, Placed, Sim, TOP } from './sim';
import { limbOf } from './forms';

const { cos, sin, hypot, abs, min, max, atan2, PI } = Math;
/** T110 (round 111): read Math.random at each call, not a copy taken at load, so a seed set later (tests, tools/tick86.cjs) reaches the sim */
const random = () => Math.random();
const clamp = (v: number, a: number, b: number) => max(a, min(b, v));

/** A dart or a bubble on its way. */
export interface Shot { part: PartKey; x: number; y: number; vx: number; vy: number; t: number; dmg: number; arm: Arm; hit: Set<number>; f: number }
/** A bud lying in wait. */
export interface Mine { x: number; y: number; t: number; dmg: number; arm: Arm; r: number; f: number }
/** Blood in the water: where, how long ago, how much of it, and whether anything has come for it yet. */
export interface Scent { x: number; y: number; t: number; big: number; sent: number }

// ── Which part is on which button ────────────────────────────────────────────
/** What each part that can be fired by hand is bound to: what the player chose, or the usual: one strike on the left button, the electric organ on the right, the rest by themselves. */
export function binds(g: Genome): Partial<Record<PartKey, Slot>> {
  const worn = ACTIVE.filter((k) => live(g).some((p) => p.k === k)), out: Partial<Record<PartKey, Slot>> = {}; for (const k of worn) if (g.keys?.[k]) out[k] = g.keys[k];
  const free = (s: Slot) => !Object.values(out).includes(s); for (const k of worn) out[k] ??= STRIKES.includes(k) && free('l') ? 'l' : k === 'shock' && free('r') ? 'r' : 'auto'; return out;
}
/** Seconds until a part can go off again, and how long that takes in all: for the buttons on the screen. */
export function ready(s: Sim, k: PartKey): number {
  const me = s.me; if (k === 'shock') return me.charge; if (k === 'ink') return 1 - clamp((me.cool[102] ?? 0) / (me.st.kits.has('ghost') ? 5 : 10), 0, 1);
  let best = 0; live(me.g).forEach((p, i) => { if (p.k === k) best = max(best, 1 - clamp((me.cool[i] ?? 0) / pause(s, me, p), 0, 1)); }); return best;
}

// ── Firing ───────────────────────────────────────────────────────────────────
const pause = (s: Sim, c: Body, p: Placed) => armOf(p)!.every / c.st.rate * (p.k === 'mine' && c.st.kits.has('field') ? 0.5 : 1);
/** What a weapon does a hit, on a body of ordinary size. */
export const punch = (p: Placed) => armOf(p)!.dmg * 0.55 * POWER[p.size] / POWER[2];
/** Damage a second of every weapon, for the editor. */
export const armRate = (g: Genome, st: { arms: number; rate: number }) => live(g).reduce((a, p) => { const w = armOf(p); return w ? a + punch(p) / w.every * (w.chain ? 1.6 : 1) : a; }, 0) * st.arms * st.rate;
const alive = (n: Npc) => n.hp > 0 && !n.frozen && n.b.life !== 'fixed' && !n.puppet && !n.after;
/** What a weapon that fires by itself will fire at: what is after you, what you have already hurt, and hunters close by. It leaves alone what has not noticed you, or stealth would be impossible. */
const fair = (s: Sim, n: Npc, d: number) => n.b.hunts ? n.state !== 'calm' || n.seen > 0 || d < 160 : n.seen > 0 && n.hp < n.max;
const around = (s: Sim, x: number, y: number, r: number, hand: boolean) => s.npcs.filter((n) => alive(n) && s.touch(n, x, y, r) && (hand || fair(s, n, hypot(n.x - s.me.x, n.y - s.me.y)))).sort((a, b) => hypot(a.x - x, a.y - y) - hypot(b.x - x, b.y - y));

/** Every weapon of the player, and of the young where they have learned to use them. */
/** Round 156 (the stand-in: new parts, "each with its own silhouette and its own action in play"): the threat crest flares at a hunter closing
 *  in and it balks; the silk gland lays a thread behind you that slows and catches what swims through it. */
function display(s: Sim, dt: number) {
  const me = s.me, parts = live(me.g), crest = parts.filter((p) => p.k === 'crest').length, silk = parts.some((p) => p.k === 'spinneret');
  if (crest && s.deadT <= 0 && (s.crestT -= dt) <= 0) { const h = me.spine[0], R = 150 + me.len * 0.4, n = s.npcs.find((n) => alive(n) && n.b.hunts && !n.frozen && (n.state === 'hunt' || n.state === 'lunge' || n.state === 'coil') && hypot(n.x - h.x, n.y - h.y) < R + n.len * 0.3);
    if (n) { s.crestT = 6.5 - 1.5 * min(2, crest - 1); n.stun = max(n.stun, n.apex ? 0.3 : 0.9); s.evs.push({ k: 'arm', part: 'crest', x: h.x, y: h.y, a: atan2(n.y - h.y, n.x - h.x), r: R, to: [{ x: n.x, y: n.y }], f: 0 }); } }
  if (!silk) { s.thread = []; return; } const end = me.spine[me.spine.length - 1]; s.threadT -= dt;
  if (s.deadT <= 0 && s.threadT <= 0 && hypot(me.vx, me.vy) > 25) { s.threadT = 0.07; s.thread.push({ x: end.x, y: end.y, t: s.time }); } s.thread = s.thread.filter((q) => s.time - q.t < 4).slice(-70);
  for (const n of s.npcs) { if (!alive(n) || n.b.life === 'fixed' || (n.caught ?? 0) > s.time) continue; const R = 12 + n.len * 0.14, hit = s.thread.find((q) => hypot(q.x - n.x, q.y - n.y) < R); if (!hit) continue;
    n.slow = max(n.slow, 2.2); n.caught = s.time + 2.2; s.thread = s.thread.filter((q) => hypot(q.x - hit.x, q.y - hit.y) > R * 1.6); s.evs.push({ k: 'arm', part: 'spinneret', x: hit.x, y: hit.y, a: 0, r: R, f: 0 }); }
}
export function stepArms(s: Sim, dt: number) {
  const me = s.me; display(s, dt);
  for (const q of s.later) q.t -= dt; for (const q of s.later.filter((q) => q.t <= 0)) q.go(); s.later = s.later.filter((q) => q.t > 0);
  if (s.deadT <= 0) {
    const on = binds(me.g); if (s.hands) { if (on.shock && (on.shock === 'auto' ? s.npcs.filter((n) => alive(n) && n.b.hunts && n.state !== 'calm' && n.state !== 'flee' && hypot(n.x - me.x, n.y - me.y) < 230).length : s.use.has(on.shock))) s.discharge(); if (on.ink && on.ink !== 'auto' && s.use.has(on.ink) && (me.cool[102] ?? 0) <= 0) s.squirt(me); }
    live(me.g).forEach((p, i) => { const a = armOf(p); if (!a) return; const slot = s.hands && ACTIVE.includes(p.k) ? on[p.k] ?? 'auto' : 'auto'; if (slot !== 'auto' && !s.use.has(slot)) return; fire(s, me, p, i, a, slot !== 'auto', 1); });
    if (s.m('choir')) { const k = 0.35 + 0.1 * s.bond('choir'); for (const b of s.brood) if (b.alive) live(b.g).forEach((p, i) => { const a = armOf(p); if (a && ['front', 'near', 'back'].includes(a.way)) fire(s, b, p, i, a, false, k); }); }
  }
  for (const q of s.shots) {
    q.x += q.vx * dt; q.y += q.vy * dt; q.t -= dt; const n = s.npcs.find((n) => alive(n) && !q.hit.has(n.id) && s.touch(n, q.x, q.y, q.part === 'popper' ? 16 : 7));
    if (q.part === 'popper') { if (n || q.t <= 0) { q.t = 0; const all = s.npcs.filter((n) => alive(n) && s.touch(n, q.x, q.y, 74)).slice(0, q.arm.many || 99); s.evs.push({ k: 'arm', part: 'popper', x: q.x, y: q.y, a: 0, r: 80, end: true }); for (const o of all) strike(s, s.me, o, q.dmg, atan2(o.y - q.y, o.x - q.x), q.arm, q.x, q.y); } }
    else if (n) { q.hit.add(n.id); strike(s, s.me, n, q.dmg, atan2(q.vy, q.vx), q.arm, q.x, q.y); if (!q.arm.pierce) q.t = 0; }
  }
  s.shots = s.shots.filter((q) => q.t > 0 && q.y > TOP && q.y < FLOOR);
  for (const m of s.mines) { m.t -= dt; const n = m.t < 24 && s.npcs.find((n) => alive(n) && s.touch(n, m.x, m.y, 26)); if (n) { m.t = 0; s.evs.push({ k: 'arm', part: 'mine', x: m.x, y: m.y, a: 0, r: m.r, end: true }); for (const o of s.npcs.filter((o) => alive(o) && s.touch(o, m.x, m.y, m.r))) strike(s, s.me, o, m.dmg, atan2(o.y - m.y, o.x - m.x), m.arm, o.x, o.y); } }
  s.mines = s.mines.filter((m) => m.t > 0);
  s.dashed = false;
}

/** Where a guard polyp is just now. */
export function guards(s: Sim): { x: number; y: number; f: number; size: number; i: number; a: Arm; p: Placed }[] {
  const me = s.me, out: ReturnType<typeof guards> = []; live(me.g).forEach((p, i) => { if (p.k !== 'guard') return; const a = armOf(p)!, n = p.size > 2 ? 2 : 1, mid = me.spine[6]; for (let j = 0; j < n; j++) { const t = s.time * 2.1 + i * 1.9 + j * PI; out.push({ x: mid.x + cos(t) * (a.reach + me.len * 0.22), y: mid.y + sin(t) * (a.reach + me.len * 0.1), f: p.f ?? 0, size: p.size, i, a, p }); } }); return out;
}

function fire(s: Sim, c: Body, p: Placed, i: number, a: Arm, hand: boolean, share: number, again = false) {
  const mine = c === s.me, st = c.st; if (!again && (c.cool[i] ?? 0) > 0) return; if (c.stun > 0) return;
  const root = c.len / 110, R = a.reach * (0.65 + 0.35 * SCALE[p.size]) * Math.sqrt(root) * (st.kits.has('sniper') && (p.k === 'dart' || p.k === 'popper') ? 1.5 : 1) * (p.on ? limbOf(p.on).reach /* Dec 25 2026: held out on a limb, it reaches farther; on a long arm, farther still */ : 1);
  let dmg = punch(p) * st.arms * share * (hand ? 1.35 : 1) * (s.run && mine ? s.heat : 1), done = false; /* Dec 25 2026: from where it is and the way it is turned (sim.ts face); held by a limb, from the limb's tip */ const F = s.face(c, p), at = { x: F.x, y: F.y, n: F.dir };
  const ev = (x: number, y: number, dir: number, r: number, to?: { x: number; y: number }[]) => { s.evs.push({ k: 'arm', part: p.k, x, y, a: dir, r, ...(to ? { to } : {}), f: p.f ?? 0, ...(mine ? {} : { npc: true }) }); };
  const hit = (n: Npc, k = 1, x = at.x, y = at.y) => strike(s, c, n, dmg * k, atan2(n.y - y, n.x - x), a, n.x, n.y);
  switch (a.way) {
    case 'front': {
      /* Dec 25 2026: a weapon that fires ahead fires from where it is and the way it points; on the nose and not turned, from the head, straight ahead, as before */ const own = !!(p.on || (p.side ? Math.abs(faceOf(p)) > 0.6 /* lying along the flank pointing ahead, it strikes past the snout, from the head; turned outward, from where it is */ : p.rot)), head = own ? { x: F.x, y: F.y } : c.spine[0], ahead = own ? F.dir : c.a, aim = hand && s.aim !== null ? ahead + clamp(angDiff(s.aim, ahead), -0.9, 0.9) : ahead, wide = p.k === 'boom' ? 0.75 : p.k === 'smash' ? 0.9 : 0.3;
      const seen = around(s, head.x, head.y, R, hand).filter((n) => { const q = angDiff(atan2(n.y - head.y, n.x - head.x), aim); return abs(q) < wide + (n.len * 0.25) / max(40, hypot(n.x - head.x, n.y - head.y)); });
      if (!seen.length && !hand) return; done = true;
      if (p.k === 'smash') { ev(head.x, head.y, aim, R); for (const n of seen.slice(0, 2)) { hit(n, n === seen[0] ? 1 : 0.5, head.x, head.y); if (st.kits.has('bully')) for (const o of s.npcs) if (o !== n && alive(o) && hypot(o.x - n.x, o.y - n.y) < 110) strike(s, c, o, dmg * 0.5, aim, {} as Arm, o.x, o.y); } if (mine) { c.vx += cos(aim) * 130; c.vy += sin(aim) * 130; } }
      else if (p.k === 'boom') { ev(head.x, head.y, aim, R); for (const n of seen) hit(n, 1, head.x, head.y); }
      else { const n = p.k === 'dart' ? a.many ?? 1 : 1, v = p.k === 'dart' ? 1050 : 620; for (let j = 0; j < n; j++) { const t = seen[min(j, seen.length - 1)], dir = (t && !hand ? atan2(t.y + t.vy * 0.12 - head.y, t.x + t.vx * 0.12 - head.x) : aim) + (n > 1 ? (j - (n - 1) / 2) * 0.13 : 0); s.shots.push({ part: p.k, x: head.x, y: head.y, vx: cos(dir) * v, vy: sin(dir) * v, t: R / v, dmg, arm: a, hit: new Set(), f: p.f ?? 0 }); } ev(head.x, head.y, aim, 30); }
      break;
    }
    case 'near': {
      const seen = around(s, at.x, at.y, p.k === 'leech' ? R * 0.8 : R, hand); if (!seen.length) { if (!hand) return; done = true; ev(at.x, at.y, at.n, R, []); break; } done = true;
      if (a.chain !== undefined) { const got: Npc[] = []; let n: Npc | undefined = seen[0], k = 1; for (let j = 0; n && j <= a.chain + (st.kits.has('thunder') ? 3 : 0); j++) { got.push(n); const w: Npc = n; n = s.npcs.filter((o) => alive(o) && !got.includes(o) && hypot(o.x - w.x, o.y - w.y) < 210).sort((x, y) => hypot(x.x - w.x, x.y - w.y) - hypot(y.x - w.x, y.y - w.y))[0]; } ev(at.x, at.y, at.n, R, got.map((g) => ({ x: g.x, y: g.y }))); for (const g of got) { hit(g, k); k *= 0.8; } }
      else { const got = seen.slice(0, a.many ?? 1); ev(at.x, at.y, at.n, R, got.map((g) => { const q = g.spine[4]; return { x: q.x, y: q.y }; })); for (const n of got) hit(n); }
      break;
    }
    case 'back': {
      const tail = c.spine[p.k === 'club' ? 12 : 13], dir = c.a + PI, seen = around(s, tail.x, tail.y, R, hand).filter((n) => p.k === 'club' || abs(angDiff(atan2(n.y - tail.y, n.x - tail.x), dir)) < 1.3); if (!seen.length && !hand) return; done = true; ev(tail.x, tail.y, dir, R);
      for (const n of seen.slice(0, a.many || 99)) hit(n, 1, tail.x, tail.y); break;
    }
    case 'dash': { if (!s.dashed && !again) return; done = true; const mid = c.spine[6]; ev(mid.x, mid.y, 0, R); for (const n of s.npcs) if (alive(n) && s.touch(n, mid.x, mid.y, R)) hit(n, 1, mid.x, mid.y); break; }
    case 'ram': { if (c.dashT <= 0 && s.rush <= 0) return; const n = s.npcs.find((n) => alive(n) && s.touch(n, c.x, c.y, R)); if (!n) return; done = true; ev(c.x, c.y, c.a, 40); dmg *= st.dash / 2.05; strike(s, c, n, dmg, c.a, a, c.x, c.y); if (st.kits.has('bully')) for (const o of s.npcs) if (o !== n && alive(o) && hypot(o.x - n.x, o.y - n.y) < 110) strike(s, c, o, dmg * 0.5, c.a, {} as Arm, o.x, o.y); break; }
    case 'pass': { if (hypot(c.vx, c.vy) < st.speed * 0.6) return; const L = c.len * 0.2 * SCALE[p.size], x = at.x + cos(at.n) * L * 0.7, y = at.y + sin(at.n) * L * 0.7, n = s.npcs.find((n) => alive(n) && s.touch(n, x, y, 12)); if (!n) return; done = true; ev(x, y, at.n, 30); strike(s, c, n, dmg * (c.dashT > 0 ? 1.5 : 1), c.a, a, x, y); break; }
    case 'drop': { if (!hand && (hypot(c.vx, c.vy) < 60 || !s.npcs.some((n) => n.b.hunts && alive(n) && n.state !== 'calm' && hypot(n.x - c.x, n.y - c.y) < 700))) return; done = true; const q = c.spine[13]; s.mines.push({ x: q.x, y: q.y, t: 25, dmg, arm: a, r: R * (st.kits.has('field') ? 1.5 : 1), f: p.f ?? 0 }); if (s.mines.length > (st.kits.has('field') ? 12 : 7)) s.mines.shift(); ev(q.x, q.y, 0, 20); break; }
    case 'guard': { for (const g of guards(s)) if (g.i === i) { const n = s.npcs.find((n) => alive(n) && s.touch(n, g.x, g.y, 18 * SCALE[p.size]) && (n.b.hunts ? n.state !== 'calm' : n.seen > 0)); if (n) { done = true; strike(s, c, n, dmg, atan2(n.y - c.y, n.x - c.x), a, g.x, g.y); /* round 155 (the stand-in: "polyps flash and sting what touches them, with a hit mark on the hunter") */ if (c === s.me) { n.stung = s.time + 2.4; if (c.st.kits.has('crown')) n.stun = max(n.stun, n.apex ? 0.2 : 0.7) /* round 156: the stinging crown */; s.evs.push({ k: 'arm', part: 'guard', x: g.x, y: g.y, a: atan2(n.y - g.y, n.x - g.x), r: 0, to: [{ x: n.x, y: n.y }], f: 0 }); } break; } } if (!done) return; break; }
  }
  if (!done || again) return; c.cool[i] = pause(s, c, p) * (a.way === 'near' && hand && !around(s, at.x, at.y, R, true).length ? 0.35 : 1);
  if (mine && s.m('echoes')) s.later.push({ t: 0.5, go: () => { if (s.deadT <= 0 && s.me === c) fire(s, c, p, i, a, hand, share * 0.5, true); } });
}

/** One weapon landing on one animal. */
export function strike(s: Sim, c: Body, n: Npc, dmg: number, dir: number, a: Arm, x: number, y: number) {
  if (n.hp <= 0) return; const mine = c === s.me, st = c.st, sneak = mine && (s.unseen || s.hidden || s.unaware(n));
  let k = dmg * (n.hp < n.max ? 1 + st.trail : 1) * (n.hard && !a.pierce && !a.push ? 0.6 : 1) * (sneak ? 1.6 : 1) * (mine ? s.blow() : 1);
  if (a.stun) { const t = a.stun * (n.apex ? 0.12 : 1); if (n.stun < t) { n.stun = t; if (mine) s.tell('stun'); } } if (a.push) { const f = a.push / clamp(n.len / 90, 0.7, 4) * (n.apex ? 0.15 : 1); n.vx += cos(dir) * f; n.vy += sin(dir) * f; for (const p of n.spine) { p.x += cos(dir) * f * 0.02; p.y += sin(dir) * f * 0.02; } }
  if (a.poison) n.poison = max(n.poison, a.poison); if (a.bleed) n.bleed = max(n.bleed, a.bleed); if (a.slow) n.slow = max(n.slow, a.slow); if (a.leech && c.hp < st.hp && c.alive) c.hp = min(st.hp, c.hp + min(n.hp, k) * a.leech * (st.kits.has('drink') ? 2 : 1)); /* round 155 (the stand-in: "the sucker latches on"): it is seen holding on */ if (a.leech && mine) n.sucked = s.time + (st.kits.has('drink') ? 2.6 : 1.3);
  s.evs.push({ k: 'bite', x, y, n: k, by: 'arm', blood: n.b.blood }); if (mine) s.tell('armhit'); n.held = min(n.held, 0.4);
  s.harm(n, k, true, dir, 'shell'); if (mine && n.hp <= 0) s.tell('armkill'); if (mine) bondFx(s, 'bite', { n, x: n.x, y: n.y, sneak });
}

// ── Bonds ────────────────────────────────────────────────────────────────────
/** How strongly a mutation works with what a body wears: 0 for nothing that fits, 1 for about one medium part, 4 at most. */
export function bondOf(k: MutKey, g: Genome): number {
  const parts = live(g), b = BONDS[k]; if (k === 'junk') return min(4, new Set(parts.map((p) => p.k)).size / 3.5);
  return min(4, parts.reduce((a, p) => b.with.includes(p.k) ? a + POWER[p.size] / POWER[2] : a, 0));
}
/** What the bonds add to a body's numbers. */
export function bondStats(muts: Iterable<MutKey>, g: Genome): Partial<Record<BondStat, number>> {
  const sum: Partial<Record<BondStat, number>> = {}; for (const k of muts) { const b: Bond = BONDS[k]; if (!b.st) continue; const q = bondOf(k, g); if (q) for (const t of Object.keys(b.st) as BondStat[]) sum[t] = (sum[t] ?? 0) + b.st[t]! * q; } return sum;
}
interface Ctx { n?: Npc; x: number; y: number; sneak?: boolean; dmg?: number; dt?: number; plant?: boolean }
let busy = false;
/** Sets off everything that answers to one kind of moment. What it sets off does not set off more. */
export function bondFx(s: Sim, on: NonNullable<Bond['on']>, x: Ctx) {
  if (!s.run || busy || s.deadT > 0) return; busy = true; try { for (const k of s.look as ReadonlySet<MutKey>) { const b = BONDS[k]; if (b.fx && (b.on === on || (k === 'frenzy' && on === 'plant'))) { const q = s.bond(k); if (q) effect(s, b.fx, q, x, k); } } } finally { busy = false; }
}
function effect(s: Sim, fx: string, q: number, x: Ctx, k: MutKey) {
  const me = s.me, n = x.n, T = 1 + s.tier * 0.14, heal = (v: number) => { if (me.hp < me.st.hp) me.hp = min(me.st.hp, me.hp + v); }, dt = x.dt ?? 0;
  const near = (px: number, py: number, r: number, not?: Npc) => s.npcs.filter((o) => o !== not && alive(o) && hypot(o.x - px, o.y - py) < r + o.len * 0.25), hurt = (o: Npc, d: number, px: number, py: number) => { s.evs.push({ k: 'bite', x: o.x, y: o.y, n: d, by: 'arm', blood: o.b.blood }); s.harm(o, d, true, atan2(o.y - py, o.x - px), 'hardy'); };
  const soft = (o: Npc) => o.apex ? 0.3 : 1, show = (px: number, py: number, r: number, color: string) => { s.evs.push({ k: 'bond', m: k, x: px, y: py, r, color }); };
  switch (fx) {
    case 'splash': { const l = near(x.x, x.y, 95, n); if (l.length) show(x.x, x.y, 95, '#ffb08a'); for (const o of l) hurt(o, 0.45 * q * T, x.x, x.y); break; }
    case 'pull': if (n && !n.apex && n.hp > 0) { const a = atan2(me.y - n.y, me.x - n.x), v = 110 * q / clamp(n.len / 90, 0.7, 3); n.vx += cos(a) * v; n.vy += sin(a) * v; } break;
    case 'ramp': if (n && n.hp > 0) { n.ramp = (n.rampT ?? 0) > s.time ? min(6, (n.ramp ?? 0) + 1) : 1; n.rampT = s.time + 3; if (n.ramp > 1) { s.evs.push({ k: 'note', x: n.x, y: n.y - 30, t: 'x' + n.ramp }); hurt(n, 0.22 * q * n.ramp * T, me.x, me.y); } } break;
    case 'infect': { const o = near(x.x, x.y, 170, n)[0]; if (o) { o.bleed = max(o.bleed, 1.6 * q); show(o.x, o.y, 40, '#c33a4a'); } break; }
    case 'web': for (const o of near(x.x, x.y, 140, n)) o.slow = max(o.slow, 1.2 + 0.7 * q); break;
    case 'exec': if (n && n.hp > 0 && !n.apex && n.hp < n.max * (0.1 + 0.06 * q)) { s.evs.push({ k: 'note', x: n.x, y: n.y - 34, t: 'finished' }); hurt(n, n.hp + 1, me.x, me.y); } break;
    case 'ambush': if (n && x.sneak) { n.stun = max(n.stun, 0.55 * q * soft(n)); s.tell('stun'); } break;
    case 'poison': if (n) n.poison = max(n.poison, 1 + q); break;
    case 'arc': { const o = near(x.x, x.y, 200, n)[0]; if (o) { s.evs.push({ k: 'arm', part: 'arc', x: x.x, y: x.y, a: 0, r: 200, to: [{ x: o.x, y: o.y }], f: 0 }); o.stun = max(o.stun, 0.18 * q * soft(o)); hurt(o, 0.5 * q * T, x.x, x.y); } break; }
    case 'giant': if (n && (n.b.hunts || n.apex) && n.hp > 0) hurt(n, 0.4 * q * T, me.x, me.y); break;
    case 'heal': heal(0.07 * q); break;
    case 'daze': if (n) n.stun = max(n.stun, 0.16 * q * soft(n)); break;
    case 'breath': me.breath = min(1, me.breath + (x.plant ? 0.02 : 0.07) * q); break;
    case 'blast': { const r = 125 + 16 * q; show(me.spine[4].x, me.spine[4].y, r, '#ffe0a0'); for (const o of near(me.spine[4].x, me.spine[4].y, r)) { const a = atan2(o.y - me.y, o.x - me.x); o.vx += cos(a) * 260 * soft(o); o.vy += sin(a) * 260 * soft(o); hurt(o, 0.6 * q * T, me.x, me.y); } break; }
    case 'quills': { const r = 150 + 10 * q, p = me.spine[6]; s.evs.push({ k: 'arm', part: 'quills', x: p.x, y: p.y, a: 0, r, f: 0 }); for (const o of near(p.x, p.y, r)) hurt(o, 0.8 * q * T, p.x, p.y); break; }
    case 'cloud': { const p = me.spine[11]; for (let i = 0; i < 2; i++) s.clouds.push({ x: p.x + (random() - 0.5) * 50, y: p.y + (random() - 0.5) * 40, r: 34 + 9 * q, t: 2.5 + 0.4 * q }); break; }
    case 'stun': if (n && n.hp > 0) { n.stun = max(n.stun, 0.45 * q * soft(n)); s.tell('stun'); } break;
    case 'mob': if (n) { n.bleed = max(n.bleed, 1.5 + q); for (let i = 0; i < 3; i++) s.evs.push({ k: 'bite', x: n.x + (random() - 0.5) * 60, y: n.y + (random() - 0.5) * 40, n: 1, by: 'other', blood: n.b.blood }); } break;
    case 'mend': heal(k === 'slow' ? (x.dmg ?? 1) * 0.1 * q : k === 'carrion' ? 0.07 * q : 0.3 * q); break;
    case 'confuse': if (n && !n.apex) { n.state = 'calm'; n.peace = 1 + q; n.seen = 0; } break;
    case 'grow': if (n) { const r = s.run!; r.n.grown = min(8, (r.n.grown ?? 0) + 0.12 * q); s.refresh(); } break;
    case 'spread': { const l = near(x.x, x.y, 190, n); if (l.length) show(x.x, x.y, 190, '#b3202a'); for (const o of l) o.bleed = max(o.bleed, 1.5 * q); break; }
    case 'burst': if (n && (n.poison > 0 || n.bleed > 0)) s.clouds.push({ x: n.x, y: n.y, r: 46 + 15 * q, t: 3.5 }); break;
    case 'dna': { const v = 1.5 * q + s.tier * 0.4; s.dna += v; break; }
    case 'shrapnel': if (n?.hard) { show(x.x, x.y, 150, '#e8dcc0'); for (const o of near(x.x, x.y, 150, n)) hurt(o, 0.9 * q * T, x.x, x.y); } break;
    case 'scare': { const r = x.n ? 260 + 60 * q : 130 + 35 * q; for (const o of near(me.x, me.y, r)) if (o.b.hunts && !o.apex && !o.g && o.state !== 'lunge' && o.state !== 'coil' && (x.n || random() < dt * q)) { o.state = 'flee'; o.t = 1.4; o.peace = 2; } break; }
    case 'retail': if (n?.b.hunts && s.run!.tail >= s.tier) { s.run!.tail = s.tier - 1; s.evs.push({ k: 'note', x: me.x, y: me.y - 44, t: 'the tail is back' }); } break;
    case 'bud': if (s.t.bud <= 0 && s.brood.length < 8) { s.t.bud = 24 - 3 * q; s.brood.push(s.young(s.brood.length)); s.evs.push({ k: 'note', x: me.x, y: me.y - 44, t: 'a piece of you swims off' }); } break;
    case 'drag': for (const o of near(me.x, me.y, 165 + 22 * q)) if (!o.b.hunts && o.len < me.len * 0.65) { const a = atan2(me.y - o.y, me.x - o.x); o.vx += cos(a) * 190 * q * dt; o.vy += sin(a) * 190 * q * dt; } break;
    case 'care': { let any = false; for (const b of s.brood) if (b.alive && hypot(b.x - me.x, b.y - me.y) < 320) { any = true; if (b.hp < b.st.hp) b.hp = min(b.st.hp, b.hp + 0.08 * q * dt); } if (any) heal(0.05 * q * dt); break; }
    case 'soon': s.t.molt = max(0, s.t.molt - dt * 0.35 * q); break;
    case 'light': if (me.y < (TOP + FLOOR) / 2) heal(0.05 * q * dt); break;
    case 'wash': { const p = me.spine[13], dir = me.a + PI; for (const o of near(p.x, p.y, 170)) if (abs(angDiff(atan2(o.y - p.y, o.x - p.x), dir)) < 1.1) { o.vx += cos(dir) * 340 * soft(o); o.vy += sin(dir) * 340 * soft(o); o.stun = max(o.stun, 0.25 * q * soft(o)); s.tell('stun'); } break; }
    case 'net': for (const o of near(me.x, me.y, 240)) if (!o.apex && o.len < me.len * (1 + 0.18 * q)) { o.stun = max(o.stun, 1.6 + 0.3 * q); s.tell('stun'); } break;
    case 'vanish': s.unseen = true; for (const o of near(me.x, me.y, 520)) if (o.b.hunts && !o.apex && o.state === 'hunt') { o.state = 'calm'; o.peace = 0.6 * q; } break;
  }
}

// ── Blood in the water ───────────────────────────────────────────────────────
/** Something big was killed: the smell spreads, and what lives on leftovers comes for it. A hunter may follow. */
export function stepScent(s: Sim, dt: number) {
  for (const q of s.scents) {
    q.t += dt; const near = hypot(q.x - s.me.x, q.y - s.me.y) < 1100;
    if (q.sent === 0 && q.t > 2.2 && near) {
      q.sent = 1; const pool = [...s.T.small, ...s.T.peers].filter((i) => BEAST[i].life === 'swim' && !BEAST[i].hunts); if (!pool.length) continue; s.evs.push({ k: 'scent', x: q.x, y: q.y, big: q.big });
      for (let i = 0; i < 3 + q.big; i++) { const side = i % 2 ? 1 : -1, n = s.spawn(pool[Math.floor(random() * pool.length)], s.me.x + side * (s.half + 60 + random() * 200), clamp(q.y + (random() - 0.5) * 420, TOP + 160, FLOOR - 120)); n.nose = q; n.came = true; n.a = side > 0 ? PI : 0; n.d = n.roll = -side as 1 | -1; s.lay(n); }
    }
    if (q.sent === 1 && q.big > 1 && q.t > 7 && near && s.T.hunters.length && s.tier > 0) { q.sent = 2; for (let i = 0; i < q.big - 1; i++) { const n = s.spawn(s.T.hunters[Math.floor(random() * s.T.hunters.length)], s.me.x + (random() < 0.5 ? -1 : 1) * (s.half + 160), clamp(q.y - 100 + random() * 200, TOP + 160, FLOOR - 160)); n.nose = q; n.came = true; } }
  }
  s.scents = s.scents.filter((q) => q.t < 26);
}
/** An animal that followed the smell: where it swims now. It eats what it finds, and does not look up while it does. */
export function follow(s: Sim, n: Npc): { x: number; y: number } | null {
  const q = n.nose; if (!q || q.t >= 26) { n.nose = undefined; return null; } let best: Sim['food'][number] | undefined, bd = 620; for (const f of s.food) if (f.kind === 'meat' && f.life > 0) { const d = hypot(f.x - n.x, f.y - n.y); if (d < bd && hypot(f.x - q.x, f.y - q.y) < 520) { bd = d; best = f; } }
  if (!best) return hypot(q.x - n.x, q.y - n.y) > 130 ? q : null; if (hypot(best.x - n.spine[0].x, best.y - n.spine[0].y) < best.r + n.len * 0.12 + 8) { best.life = 0; n.hp = min(n.max * 1.5, n.hp + 0.5); } return best;
}

// ── Puppets and helpers ──────────────────────────────────────────────────────
/** An animal that does not swim for itself just now: a puppet goes for the nearest other one, a helper for whatever bit you. Null when it has nothing to go for. */
export function driven(s: Sim, n: Npc, dt: number): { x: number; y: number; sp: number } | null {
  if (n.after) {
    const g = n.after; if (g.hp <= 0 || !s.npcs.includes(g)) { n.after = undefined; n.leave = 8; return null; }
    if (s.touch(g, n.spine[0].x, n.spine[0].y, n.len * 0.12)) { s.evs.push({ k: 'bite', x: g.x, y: g.y, n: 9, by: 'other', blood: g.b.blood }, { k: 'note', x: g.x, y: g.y - 40, t: 'taken' }); s.harm(g, g.apex ? g.max * 0.14 * (g.state === 'tired' ? 0.67 : 10) : g.hp + 1, true, n.a); n.after = undefined; n.leave = 8; } return { x: g.x, y: g.y, sp: 430 };
  }
  if ((n.leave ?? 0) > 0) { n.leave! -= dt; if (n.leave! <= 0 && hypot(n.x - s.me.x, n.y - s.me.y) > s.half) n.hp = 0; return { x: n.x + (n.x > s.me.x ? 900 : -900), y: n.y - 90, sp: 250 }; }
  if (!n.puppet) return null; n.puppet -= dt; if (n.puppet <= 0) { n.puppet = 0; n.state = 'flee'; n.t = 3; return null; }
  let g: Npc | undefined, bd = 700; for (const o of s.npcs) if (o !== n && alive(o) && !o.puppet) { const d = hypot(o.x - n.x, o.y - n.y) * (o.b.hunts && o.state !== 'calm' ? 0.4 : 1); if (d < bd) { bd = d; g = o; } } if (!g) return { x: s.me.x, y: s.me.y - 60, sp: 150 };
  if (n.bite <= 0 && s.touch(g, n.spine[0].x, n.spine[0].y, n.len * 0.1 + 8)) { n.bite = 0.7; const d = (1.6 + s.tier * 0.55) * (1 + 0.2 * s.bond('puppet')); s.evs.push({ k: 'bite', x: g.x, y: g.y, n: d, by: 'other', blood: g.b.blood }); s.harm(g, d, true, n.a); } return { x: g.x, y: g.y, sp: 235 };
}
/** Something far too big for this sea comes for whatever bit you. */
export function help(s: Sim, biter: Npc) {
  const t = TIERS[min(LAST, s.tier + 2)], id = t.hunters.find((i) => BEAST[i].life === 'swim') ?? t.apex, side = biter.x > s.me.x ? 1 : -1, n = s.spawn(id, s.me.x + side * (s.half + 190), clamp(biter.y - 60, TOP + 200, FLOOR - 220)); n.len = max(n.len, biter.apex ? 420 : 330); n.max = n.hp = 400; n.after = biter; n.a = side > 0 ? PI : 0; n.d = n.roll = -side as 1 | -1; s.lay(n);
}
