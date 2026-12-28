/**
 * Round 141: the five organs a cell run carries into the Cambrian (WILD_TO in wild.ts) each get one move a player can see in a fight, the way the
 * cell's wild organelles do (round 140). Rules here (Sim calls organTick each step and the two hooks on a bite); the pictures in drawOrgans.
 *   lantern organ  (glow):     a hunter closes in and the lantern FLARES: every hunter near is dazzled and turns away for a while.
 *   slime glands   (slime):    whatever bites you is gummed: a glob sticks on its mouth, it is slowed and cannot bite again for a moment.
 *   tentacles      (tentacle): one shoots out ahead and SNARES an animal: a smaller one is reeled to your mouth, a bigger one held off.
 *   sclerite plate (plate):    a bite turned by the plate CRACKS a chip off it in a white burst and throws the biter back.
 *   striking muscle (muscle):  charges up (a red glow at your head); your next bite lands as a BLOW that knocks the animal flying.
 */
import type { PartKey } from './data';
import { FLOOR, type Npc, type Sim } from './sim';
import { pic } from './draw';

export const FLARE = { near: 230, r: 340, dazzle: 2.4, cool: 7, show: 0.9 };
export const SNARE = { reach: 230, hold: 1, cool: 3.5, reel: 320, push: 240 };
export const BLOW = { cool: 4, kick: 440, stun: 0.8, show: 0.7 };
export const PLATE_KICK = { push: 320, stun: 0.5, show: 0.8 };
export const GUM = { slow: 2.5, peace: 1.6 };

type MarkK = 'dazzle' | 'slime' | 'snare' | 'blow' | 'net';
export interface OrganFx { k: 'flare' | 'plate' | 'blow' | 'slime' | 'dust'; x: number; y: number; t: number; max: number; a: number; r: number }
export interface Organs { has: Set<PartKey>; fx: OrganFx[]; marks: { n: Npc; k: MarkK; t: number; m: number }[]; snare: { n: Npc; t: number; pull: boolean } | null; flareCool: number; snareCool: number; blowCool: number; used: Partial<Record<PartKey, number>>; /** round 143 */ lureCool: number; netCool: number; buryT: number; buried: boolean; decoys: Decoy[]; shots: { x: number; y: number; n: Npc; t: number }[] }
export const newOrgans = (): Organs => ({ has: new Set(), fx: [], marks: [], snare: null, flareCool: 0, snareCool: 0, blowCool: 0, used: {}, lureCool: 0, netCool: 0, buryT: 0, buried: false, decoys: [], shots: [] });
const { hypot, atan2, cos, sin, max, min, PI } = Math, /* round 143: read live, for a run's seed (seed.ts) */ random = () => Math.random();
const free = (n: Npc) => n.hp > 0 && !n.frozen && !n.puppet && n.b.life !== 'fixed';
const threat = (n: Npc) => !!n.b.hunts || n.state === 'hunt' || n.state === 'coil' || n.state === 'lunge';
function mark(o: Organs, n: Npc, k: MarkK, t: number) { const m = o.marks.find((q) => q.n === n && q.k === k); if (m) { m.t = max(m.t, t); m.m = max(m.m, t); } else o.marks.push({ n, k, t, m: t }); }
const use = (o: Organs, k: PartKey) => { o.used[k] = (o.used[k] ?? 0) + 1; };

/** Each step, with the organs your animal wears now. */
export function organTick(s: Sim, o: Organs, dt: number, has: Set<PartKey>) {
  o.has = has; o.flareCool -= dt; o.snareCool -= dt; o.blowCool -= dt;
  for (const f of o.fx) f.t += dt; o.fx = o.fx.filter((f) => f.t < f.max);
  for (const m of o.marks) m.t -= dt; o.marks = o.marks.filter((m) => m.t > 0 && m.n.hp > 0);
  const me = s.me; if (!me.alive || s.deadT > 0) { o.snare = null; return; } const h = me.spine[0];
  if (has.has('glow') && o.flareCool <= 0 && s.npcs.some((n) => free(n) && threat(n) && hypot(n.x - me.x, n.y - me.y) < FLARE.near + n.len * 0.4)) {
    o.flareCool = FLARE.cool; o.fx.push({ k: 'flare', x: me.x, y: me.y, t: 0, max: FLARE.show, a: 0, r: FLARE.r }); use(o, 'glow');
    for (const n of s.npcs) if (free(n) && threat(n) && hypot(n.x - me.x, n.y - me.y) < FLARE.r + n.len * 0.4) { mark(o, n, 'dazzle', FLARE.dazzle); n.stun = max(n.stun, n.apex ? 0.5 : 0.7); if (!n.apex) { n.state = 'flee'; n.t = FLARE.dazzle; n.a = atan2(n.y - me.y, n.x - me.x); } }
    s.evs.push({ k: 'note', x: me.x, y: me.y - me.len * 0.6, t: 'dazzled' });
  }
  if (has.has('tentacle') && !o.snare && o.snareCool <= 0) {
    let best: Npc | null = null, bd = 1e9; for (const n of s.npcs) { if (!free(n) || n.apex) continue; const d = hypot(n.x - h.x, n.y - h.y) - n.len * 0.3; if (d > SNARE.reach + me.len * 0.2) continue; if (cos(atan2(n.y - h.y, n.x - h.x) - me.a) < 0.1) continue; if (d < bd) { bd = d; best = n; } }
    if (best) { o.snare = { n: best, t: SNARE.hold, pull: best.len < me.len * 0.9 }; o.snareCool = SNARE.cool; use(o, 'tentacle'); mark(o, best, 'snare', SNARE.hold); s.evs.push({ k: 'note', x: best.x, y: best.y - best.len * 0.5 - 20, t: o.snare.pull ? 'snared' : 'held off' }); }
  }
  if (o.snare) { const S = o.snare, n = S.n; S.t -= dt; if (S.t <= 0 || n.hp <= 0) o.snare = null; else { const a = atan2(h.y - n.y, h.x - n.x), d = hypot(h.x - n.x, h.y - n.y);
    if (S.pull) { if (d > me.len * 0.25) { n.vx = cos(a) * SNARE.reel; n.vy = sin(a) * SNARE.reel; } n.stun = max(n.stun, 0.3); }
    else { n.vx = -cos(a) * SNARE.push; n.vy = -sin(a) * SNARE.push; n.slow = max(n.slow, 2); n.peace = max(n.peace, 1); } } }
  tick143(s, o, dt, has);
}

/** Your bite landed on n (sim.ts, the mouth loop). */
export function organBite(s: Sim, o: Organs, n: Npc, x: number, y: number) {
  if (!o.has.has('muscle') || o.blowCool > 0 || !free(n)) return; const me = s.me, a = atan2(n.y - me.y, n.x - me.x), k = n.apex ? 0.25 : 1;
  o.blowCool = BLOW.cool; n.vx += cos(a) * BLOW.kick * k; n.vy += sin(a) * BLOW.kick * k; n.stun = max(n.stun, BLOW.stun * (n.apex ? 0.4 : 1)); mark(o, n, 'blow', 0.8); use(o, 'muscle');
  o.fx.push({ k: 'blow', x, y, t: 0, max: BLOW.show, a, r: me.len * 0.9 }); s.evs.push({ k: 'note', x, y: y - 40, t: 'knocked flying' });
}

/** Something bit at you (sim.ts, harm): turned is why it missed ('' if it landed); plate: the bite came down by a sclerite plate. */
export function organBitten(s: Sim, o: Organs, biter: Npc, x: number, y: number, turned: string, plate: boolean) {
  const me = s.me;
  if (o.has.has('plate') && plate && turned) { const a = atan2(biter.y - me.y, biter.x - me.x), k = biter.apex ? 0.3 : 1; biter.vx += cos(a) * PLATE_KICK.push * k; biter.vy += sin(a) * PLATE_KICK.push * k; biter.stun = max(biter.stun, PLATE_KICK.stun);
    o.fx.push({ k: 'plate', x, y, t: 0, max: PLATE_KICK.show, a, r: me.len * 0.5 }); use(o, 'plate'); s.evs.push({ k: 'note', x, y: y - 40, t: 'cracked a plate' }); }
  if (o.has.has('slime')) { biter.slow = max(biter.slow, GUM.slow); biter.peace = max(biter.peace, GUM.peace); mark(o, biter, 'slime', GUM.slow); use(o, 'slime'); const fh = biter.spine[0]; o.fx.push({ k: 'slime', x: fh.x, y: fh.y, t: 0, max: 0.6, a: atan2(fh.y - me.y, fh.x - me.x), r: biter.len * 0.4 }); }
}

// ── Pictures (world space: the Scene calls this between the weapons and your animal) ───────────────────────────
type C2 = CanvasRenderingContext2D;
function star(c: C2, x: number, y: number, r: number, a: number, col: string) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.38 : r, t = i * PI / 4; c.lineTo(cos(t) * q, sin(t) * q); } c.closePath(); c.fill(); c.restore(); }
function stars(c: C2, n: Npc, now: number, col: string, _k: number) { const R = max(26, n.len * 0.45), y = n.y - R - 18; for (let i = 0; i < 4; i++) { const a = now * 3 + i * PI / 2; star(c, n.x + cos(a) * R * 0.7, y + sin(a) * R * 0.22, 9 + R * 0.1, now * 4 + i, col); } }
export function drawOrgans(c: C2, s: Sim, now: number, clean = false) {
  /* Dec 26 2026: a moulting animal (sim.ts event 'moult'): a pale shimmer along its new soft skin while it lasts */ for (const n of s.npcs) { const left = (n.soft ?? 0) - s.time; if (left <= 0 || n.hp <= 0) continue; const k = Math.min(1, left / 2) * (0.55 + 0.45 * Math.sin(now * 5)); c.save(); c.translate(n.x, n.y); c.rotate(n.a); c.strokeStyle = `rgba(255,240,200,${0.6 * k})`; c.lineWidth = 5; c.setLineDash([14, 10]); c.lineDashOffset = -now * 40; c.beginPath(); c.ellipse(0, 0, n.len * 0.62, n.len * 0.3, 0, 0, Math.PI * 2); c.stroke(); c.restore(); }
  const o = s.organs; if (!o) return; const me = s.me, L = me.len, h = me.spine[0]; c.save(); c.lineCap = 'round';
  /* the muscle, charged: a beating red glow at your head */
  if (o.has.has('muscle') && o.blowCool <= 0 && me.alive && s.deadT <= 0) { const k = 0.55 + 0.45 * sin(now * 7), r = L * 0.32; c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(h.x, h.y, 0, h.x, h.y, r * 1.6); g.addColorStop(0, `rgba(255,120,70,${0.55 * k})`); g.addColorStop(1, 'rgba(255,80,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(h.x, h.y, r * 1.6, 0, 7); c.fill(); c.strokeStyle = `rgba(255,150,90,${0.9 * k})`; c.lineWidth = 4; c.beginPath(); c.arc(h.x, h.y, r, 0, 7); c.stroke(); c.globalCompositeOperation = 'source-over'; }
  /* round 175: a kept frame (clean) shows the animals, not the moment's bursts and marks */ for (const f of clean ? [] : o.fx) { const k = f.t / f.max, e = 1 - (1 - k) * (1 - k);
    if (f.k === 'flare') { c.globalCompositeOperation = 'lighter'; const R = f.r * e, g = c.createRadialGradient(me.x, me.y, 0, me.x, me.y, max(1, R)); g.addColorStop(0, `rgba(255,250,215,${0.85 * (1 - k)})`); g.addColorStop(0.7, `rgba(255,225,140,${0.35 * (1 - k)})`); g.addColorStop(1, 'rgba(255,210,120,0)'); c.fillStyle = g; c.beginPath(); c.arc(me.x, me.y, R, 0, 7); c.fill();
      c.strokeStyle = `rgba(255,240,190,${1 - k})`; c.lineWidth = 16 * (1 - k) + 3; c.beginPath(); c.arc(me.x, me.y, R, 0, 7); c.stroke(); c.lineWidth = 5 * (1 - k) + 1; for (let i = 0; i < 16; i++) { const a = i * PI / 8 + 0.2; c.beginPath(); c.moveTo(me.x + cos(a) * L * 0.4, me.y + sin(a) * L * 0.4); c.lineTo(me.x + cos(a) * R * 1.05, me.y + sin(a) * R * 1.05); c.stroke(); } c.globalCompositeOperation = 'source-over'; }
    if (f.k === 'plate') { c.globalCompositeOperation = 'lighter'; const R = f.r * (0.5 + e), g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, R); g.addColorStop(0, `rgba(255,255,255,${1 - k})`); g.addColorStop(1, 'rgba(255,255,240,0)'); c.fillStyle = g; c.beginPath(); c.arc(f.x, f.y, R, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over';
      c.strokeStyle = `rgba(255,255,245,${1 - k})`; c.lineWidth = 4; for (let i = 0; i < 7; i++) { const a = f.a + (i - 3) * 0.5, r1 = R * 0.9; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x + cos(a + 0.15) * r1 * 0.5, f.y + sin(a + 0.15) * r1 * 0.5); c.lineTo(f.x + cos(a) * r1, f.y + sin(a) * r1); c.stroke(); }
      c.fillStyle = `rgba(236,228,206,${1 - k * 0.8})`; c.strokeStyle = `rgba(90,80,60,${1 - k})`; c.lineWidth = 2; for (let i = 0; i < 6; i++) { const a = f.a + (i - 2.5) * 0.6, d = f.r * (0.3 + 1.6 * e) * (0.8 + 0.1 * i), w = max(10, L * 0.09); c.save(); c.translate(f.x + cos(a) * d, f.y + sin(a) * d); c.rotate(a + k * 6 + i); c.beginPath(); c.moveTo(-w, -w * 0.5); c.lineTo(w * 0.8, -w * 0.7); c.lineTo(w, w * 0.4); c.lineTo(-w * 0.6, w * 0.7); c.closePath(); c.fill(); c.stroke(); c.restore(); } }
    if (f.k === 'blow') { c.globalCompositeOperation = 'lighter'; for (const [m, w] of [[1, 14], [0.6, 8]] as const) { c.strokeStyle = `rgba(255,${140 + 60 * m},90,${1 - k})`; c.lineWidth = w * (1 - k) + 2; c.beginPath(); c.arc(f.x, f.y, f.r * e * m, 0, 7); c.stroke(); } c.lineWidth = 5 * (1 - k) + 1; for (let i = 0; i < 10; i++) { const a = f.a + (i - 4.5) * 0.22, r0 = f.r * 0.3 * e, r1 = f.r * (0.6 + 0.9 * e); c.beginPath(); c.moveTo(f.x + cos(a) * r0, f.y + sin(a) * r0); c.lineTo(f.x + cos(a) * r1, f.y + sin(a) * r1); c.stroke(); } c.globalCompositeOperation = 'source-over'; }
    if (f.k === 'slime') { c.fillStyle = `rgba(150,230,120,${0.7 * (1 - k)})`; for (let i = 0; i < 9; i++) { const a = f.a + (i - 4) * 0.35, d = f.r * (0.4 + 1.4 * e); c.beginPath(); c.arc(f.x + cos(a) * d, f.y + sin(a) * d, max(5, f.r * 0.12) * (1 - k * 0.5), 0, 7); c.fill(); } } }
  /* the tentacle, out: a thick arm from your head to what it holds, suckers along it */
  if (o.snare) { const n = o.snare.n, t = n.spine[Math.min(3, n.spine.length - 1)] ?? n, dx = t.x - h.x, dy = t.y - h.y, d = hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, wv = sin(now * 9) * d * 0.12, mx = (h.x + t.x) / 2 + nx * wv, my = (h.y + t.y) / 2 + ny * wv, W = max(9, L * 0.07);
    for (const [col, w] of [['rgba(60,20,40,.9)', W + 5], ['#d0708a', W], ['#f2a6b8', W * 0.35]] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(h.x, h.y); c.quadraticCurveTo(mx, my, t.x, t.y); c.stroke(); }
    c.fillStyle = '#ffe0e8'; for (let i = 1; i < 8; i++) { const q = i / 8, x = (1 - q) * (1 - q) * h.x + 2 * (1 - q) * q * mx + q * q * t.x, y = (1 - q) * (1 - q) * h.y + 2 * (1 - q) * q * my + q * q * t.y; c.beginPath(); c.arc(x, y, W * 0.22, 0, 7); c.fill(); }
    c.strokeStyle = '#d0708a'; c.lineWidth = W * 0.7; for (let i = 0; i < 2; i++) { c.beginPath(); c.ellipse(t.x, t.y, n.len * 0.28 + i * 8, n.len * 0.16 + i * 6, n.a + 1.4 + i * 0.5, 0, 7); c.stroke(); } }
  for (const m of clean ? [] : o.marks) { const n = m.n, k = min(1, m.t / 0.4), R = max(24, n.len * 0.5); c.globalAlpha = k;
    if (m.k === 'dazzle') { c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(n.x, n.y, 0, n.x, n.y, R * 1.3); g.addColorStop(0, 'rgba(255,240,180,.55)'); g.addColorStop(1, 'rgba(255,220,130,0)'); c.fillStyle = g; c.beginPath(); c.arc(n.x, n.y, R * 1.3, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; stars(c, n, now, '#fff0b0', k); }
    if (m.k === 'slime') { const fh = n.spine[0]; c.fillStyle = 'rgba(120,210,100,.55)'; c.strokeStyle = 'rgba(200,255,170,.85)'; c.lineWidth = 3; for (let i = 0; i < 5; i++) { const a = now * 1.3 + i * 1.26, r = R * (0.32 + 0.08 * sin(now * 4 + i)); c.beginPath(); c.arc(fh.x + cos(a) * R * 0.22, fh.y + sin(a) * R * 0.22, r, 0, 7); c.fill(); } c.beginPath(); c.arc(fh.x, fh.y, R * 0.5, 0, 7); c.stroke(); c.strokeStyle = 'rgba(170,240,140,.7)'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { const p = n.spine[Math.min(n.spine.length - 1, 2 + i * 2)]; c.beginPath(); c.moveTo(fh.x, fh.y); c.quadraticCurveTo((fh.x + p.x) / 2 + sin(now * 3 + i) * 10, (fh.y + p.y) / 2 + 12, p.x, p.y); c.stroke(); } stars(c, n, now, '#b8ff9a', k); }
    if (m.k === 'snare') stars(c, n, now, '#ffb0c4', k);
    if (m.k === 'blow') { const sp = hypot(n.vx, n.vy) || 1; c.fillStyle = 'rgba(255,170,110,.22)'; for (let i = 1; i <= 5; i++) { c.beginPath(); c.arc(n.x - n.vx / sp * i * R * 0.45, n.y - n.vy / sp * i * R * 0.45, R * (0.9 - i * 0.1), 0, 7); c.fill(); } stars(c, n, now, '#ffb27a', k); }
    c.globalAlpha = 1; }
  draw143(c, s, o, now);
  c.restore();
}

// ── Round 143: three new parts (data.ts lure, shovel, web), each a move seen in play ───────────────────────────────────────
/* The 17:31 directions: "flesh out parts that you can have organs and choices around stuff like that to make them interesting and diverse ...
   speculative biology is fine". Each changes how the animal looks (its own painted part, tools/art/round143.cjs) and how it plays:
     decoy lure (lure):     the first bite on your back half tears the lure off instead; it wriggles away and the biter chases it; regrows.
     digging scoop (shovel): by the floor, slow to a stop and you dig in: hunters lose you and you mend; swim off and you burst out.
     net gland (web):       a sticky net at the nearest animal ahead every few seconds: it crawls for a while. */
export const LURE = { cool: 20, rear: 0.45, chase: 2.6, fly: 260, giant: 1.1 };
export const DIG = { still: 45, take: 0.7, out: 95, mend: 0.25, lose: 700 };
export const NET = { reach: 320, cone: 0.75, slow: 3, cool: 6 };
export interface Decoy { x: number; y: number; vx: number; vy: number; t: number; n: Npc }
/** For drawPart: the player's lure is a bud while it grows back. */
export const LURE_SHOWN = { gone: false };

/** A bite on the back half, with the lure grown: the lure takes it. True when it did (no harm done). */
export function organDecoy(s: Sim, o: Organs, biter: Npc, x: number, y: number): boolean {
  if (!o.has.has('lure') || o.lureCool > 0) return false; const me = s.me, h = me.spine[0]; if (hypot(x - h.x, y - h.y) < me.len * LURE.rear) return false;
  o.lureCool = LURE.cool; const t = me.spine[me.spine.length - 1], a = atan2(t.y - h.y, t.x - h.x) + (random() - 0.5) * 0.8;
  o.decoys.push({ x: t.x, y: t.y, vx: cos(a) * LURE.fly, vy: sin(a) * LURE.fly, t: 0, n: biter }); biter.state = 'calm'; biter.peace = max(biter.peace, LURE.chase); /* a giant does not chase a lure: it only stops short (round 143, seen in play) */ if (biter.apex) biter.stun = max(biter.stun, LURE.giant); use(o, 'lure');
  s.evs.push({ k: 'note', x: t.x, y: t.y - 34, t: 'a decoy' }); return true;
}
function tick143(s: Sim, o: Organs, dt: number, has: Set<PartKey>) {
  const me = s.me, h = me.spine[0], L = me.len; o.lureCool -= dt; o.netCool -= dt; LURE_SHOWN.gone = o.lureCool > 0;
  for (const d of o.decoys) { d.t += dt; d.vx = d.vx * (1 - 0.9 * dt) + cos(d.t * 13) * 120 * dt; d.vy = d.vy * (1 - 0.9 * dt) + sin(d.t * 11) * 90 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.t < LURE.chase && d.n.hp > 0) { d.n.state = 'calm'; d.n.tx = d.x; d.n.ty = d.y; d.n.peace = max(d.n.peace, 0.3); } }
  o.decoys = o.decoys.filter((d) => d.t < LURE.chase + 0.8);
  /* the scoop */ const floor = min(FLOOR, s.anoxia), low = me.y > floor - L * 0.55 - 30, sp = hypot(me.vx, me.vy);
  if (!o.buried) { if (has.has('shovel') && low && sp < DIG.still) { o.buryT += dt; if (o.buryT > DIG.take) { o.buried = true; use(o, 'shovel'); o.fx.push({ k: 'dust', x: me.x, y: floor, t: 0, max: 0.9, a: 0, r: L }); s.evs.push({ k: 'note', x: me.x, y: me.y - L * 0.6, t: 'dug in' }); } } else o.buryT = 0; }
  else if (!has.has('shovel') || sp > DIG.out || !low) { o.buried = false; o.buryT = 0; o.fx.push({ k: 'dust', x: me.x, y: floor, t: 0, max: 0.9, a: 0, r: L * 1.3 }); s.evs.push({ k: 'note', x: me.x, y: me.y - L * 0.6, t: 'burst out' }); }
  else { me.vx *= 1 - 3 * dt; me.vy *= 1 - 3 * dt; me.hp = min(me.st.hp, me.hp + DIG.mend * dt); for (const n of s.npcs) if (free(n) && !n.apex && threat(n) && hypot(n.x - me.x, n.y - me.y) < DIG.lose) { n.state = 'calm'; n.peace = max(n.peace, 1.2); } }
  /* the net */ if (has.has('web') && o.netCool <= 0) { let best: Npc | null = null, bd = 1e9;
    for (const n of s.npcs) { if (!free(n) || n.apex) continue; const d = hypot(n.x - h.x, n.y - h.y); if (d > NET.reach + n.len * 0.3 || d >= bd) continue; const da = abs(atan2(sin(atan2(n.y - h.y, n.x - h.x) - me.a), cos(atan2(n.y - h.y, n.x - h.x) - me.a))); if (da > NET.cone) continue; best = n; bd = d; }
    if (best) { o.netCool = NET.cool; best.slow = max(best.slow, NET.slow); mark(o, best, 'net', NET.slow); o.shots.push({ x: h.x, y: h.y, n: best, t: 0 }); use(o, 'web'); s.evs.push({ k: 'note', x: best.x, y: best.y - best.len * 0.5, t: 'netted' }); } }
  for (const q of o.shots) q.t += dt; o.shots = o.shots.filter((q) => q.t < 0.4);
}
const abs = Math.abs;
/** Round 143: dug in, the mound is drawn over your animal (after it), so half of you is under the sand. */
export function drawBuried(c: C2, s: Sim) { const o = s.organs, me = s.me, L = me.len, mound = pic('x_heave'); if (!o) return;
  if (o.buried && mound) { const floor = min(FLOOR, s.anoxia), w = max(L * 1.6, 120), hh = w * mound.naturalHeight / mound.naturalWidth * 1.1, k = min(1, o.buryT); c.drawImage(mound, me.x - w / 2, floor - 14 - hh * k, w, hh * k + 14); } }
function web(c: C2, x: number, y: number, R: number, a: number, alpha: number) { c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha *= alpha; c.strokeStyle = 'rgba(235,245,220,.85)'; c.lineWidth = 2;
  for (let i = 0; i < 8; i++) { const b = i * PI / 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(cos(b) * R, sin(b) * R); c.stroke(); } for (const k of [0.35, 0.65, 0.95]) { c.beginPath(); for (let i = 0; i <= 8; i++) { const b = i * PI / 4, r = R * k * (0.92 + 0.08 * sin(i * 3)); if (i) c.lineTo(cos(b) * r, sin(b) * r); else c.moveTo(r, 0); } c.stroke(); } c.restore(); }
function draw143(c: C2, s: Sim, o: Organs, now: number) {
  const me = s.me, L = me.len, lure = pic('p_lure_0'), mound = pic('x_heave');
  for (const d of o.decoys) { const k = min(1, (LURE.chase + 0.8 - d.t) / 0.8), w = L * 0.16; c.save(); c.globalAlpha = k; c.translate(d.x, d.y); c.rotate(sin(d.t * 14) * 0.6); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(0, 0, 1, 0, 0, w * 1.6); g.addColorStop(0, 'rgba(255,230,150,.7)'); g.addColorStop(1, 'rgba(255,200,90,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, w * 1.6, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; if (lure) c.drawImage(lure, -w / 2, -w * 0.55, w, w * 1.1); c.restore(); }
  for (const q of o.shots) { const n = q.n, k = min(1, q.t / 0.25), x = q.x + (n.x - q.x) * k, y = q.y + (n.y - q.y) * k; c.strokeStyle = 'rgba(235,245,220,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(q.x, q.y); c.quadraticCurveTo((q.x + x) / 2, (q.y + y) / 2 - 30, x, y); c.stroke(); if (k < 1) web(c, x, y, 14 + 20 * k, q.t * 6, 1); }
  for (const m of o.marks) if (m.k === 'net') web(c, m.n.x, m.n.y, max(26, m.n.len * 0.5), m.n.a, min(1, m.t / 0.4));
  for (const f of o.fx) if (f.k === 'dust') { const k = f.t / f.max; c.fillStyle = `rgba(185,150,100,${0.55 * (1 - k)})`; for (let i = 0; i < 9; i++) { const a = PI + (i / 8) * PI, r = f.r * (0.3 + 0.7 * k); c.beginPath(); c.arc(f.x + cos(a) * r, f.y - 20 + sin(a) * r * 0.5, 8 + 14 * k, 0, 7); c.fill(); } }
  /* the mound over you: drawBuried, after your animal */
}
