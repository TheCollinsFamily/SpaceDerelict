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
import type { Npc, Sim } from './sim';

export const FLARE = { near: 230, r: 340, dazzle: 2.4, cool: 7, show: 0.9 };
export const SNARE = { reach: 230, hold: 1, cool: 3.5, reel: 320, push: 240 };
export const BLOW = { cool: 4, kick: 440, stun: 0.8, show: 0.7 };
export const PLATE_KICK = { push: 320, stun: 0.5, show: 0.8 };
export const GUM = { slow: 2.5, peace: 1.6 };

type MarkK = 'dazzle' | 'slime' | 'snare' | 'blow';
export interface OrganFx { k: 'flare' | 'plate' | 'blow' | 'slime'; x: number; y: number; t: number; max: number; a: number; r: number }
export interface Organs { has: Set<PartKey>; fx: OrganFx[]; marks: { n: Npc; k: MarkK; t: number; m: number }[]; snare: { n: Npc; t: number; pull: boolean } | null; flareCool: number; snareCool: number; blowCool: number; used: Partial<Record<PartKey, number>> }
export const newOrgans = (): Organs => ({ has: new Set(), fx: [], marks: [], snare: null, flareCool: 0, snareCool: 0, blowCool: 0, used: {} });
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
export function drawOrgans(c: C2, s: Sim, now: number) {
  /* Dec 26 2026: a moulting animal (sim.ts event 'moult'): a pale shimmer along its new soft skin while it lasts */ for (const n of s.npcs) { const left = (n.soft ?? 0) - s.time; if (left <= 0 || n.hp <= 0) continue; const k = Math.min(1, left / 2) * (0.55 + 0.45 * Math.sin(now * 5)); c.save(); c.translate(n.x, n.y); c.rotate(n.a); c.strokeStyle = `rgba(255,240,200,${0.6 * k})`; c.lineWidth = 5; c.setLineDash([14, 10]); c.lineDashOffset = -now * 40; c.beginPath(); c.ellipse(0, 0, n.len * 0.62, n.len * 0.3, 0, 0, Math.PI * 2); c.stroke(); c.restore(); }
  const o = s.organs; if (!o) return; const me = s.me, L = me.len, h = me.spine[0]; c.save(); c.lineCap = 'round';
  /* the muscle, charged: a beating red glow at your head */
  if (o.has.has('muscle') && o.blowCool <= 0 && me.alive && s.deadT <= 0) { const k = 0.55 + 0.45 * sin(now * 7), r = L * 0.32; c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(h.x, h.y, 0, h.x, h.y, r * 1.6); g.addColorStop(0, `rgba(255,120,70,${0.55 * k})`); g.addColorStop(1, 'rgba(255,80,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(h.x, h.y, r * 1.6, 0, 7); c.fill(); c.strokeStyle = `rgba(255,150,90,${0.9 * k})`; c.lineWidth = 4; c.beginPath(); c.arc(h.x, h.y, r, 0, 7); c.stroke(); c.globalCompositeOperation = 'source-over'; }
  for (const f of o.fx) { const k = f.t / f.max, e = 1 - (1 - k) * (1 - k);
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
  for (const m of o.marks) { const n = m.n, k = min(1, m.t / 0.4), R = max(24, n.len * 0.5); c.globalAlpha = k;
    if (m.k === 'dazzle') { c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(n.x, n.y, 0, n.x, n.y, R * 1.3); g.addColorStop(0, 'rgba(255,240,180,.55)'); g.addColorStop(1, 'rgba(255,220,130,0)'); c.fillStyle = g; c.beginPath(); c.arc(n.x, n.y, R * 1.3, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; stars(c, n, now, '#fff0b0', k); }
    if (m.k === 'slime') { const fh = n.spine[0]; c.fillStyle = 'rgba(120,210,100,.55)'; c.strokeStyle = 'rgba(200,255,170,.85)'; c.lineWidth = 3; for (let i = 0; i < 5; i++) { const a = now * 1.3 + i * 1.26, r = R * (0.32 + 0.08 * sin(now * 4 + i)); c.beginPath(); c.arc(fh.x + cos(a) * R * 0.22, fh.y + sin(a) * R * 0.22, r, 0, 7); c.fill(); } c.beginPath(); c.arc(fh.x, fh.y, R * 0.5, 0, 7); c.stroke(); c.strokeStyle = 'rgba(170,240,140,.7)'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { const p = n.spine[Math.min(n.spine.length - 1, 2 + i * 2)]; c.beginPath(); c.moveTo(fh.x, fh.y); c.quadraticCurveTo((fh.x + p.x) / 2 + sin(now * 3 + i) * 10, (fh.y + p.y) / 2 + 12, p.x, p.y); c.stroke(); } stars(c, n, now, '#b8ff9a', k); }
    if (m.k === 'snare') stars(c, n, now, '#ffb0c4', k);
    if (m.k === 'blow') { const sp = hypot(n.vx, n.vy) || 1; c.fillStyle = 'rgba(255,170,110,.22)'; for (let i = 1; i <= 5; i++) { c.beginPath(); c.arc(n.x - n.vx / sp * i * R * 0.45, n.y - n.vy / sp * i * R * 0.45, R * (0.9 - i * 0.1), 0, 7); c.fill(); } stars(c, n, now, '#ffb27a', k); }
    c.globalAlpha = 1; }
  c.restore();
}
