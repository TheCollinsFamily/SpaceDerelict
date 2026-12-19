/** Arms Race: everything drawn on a canvas. Painted animals play 12-frame swim sheets; your own body is one painted skin bent along its spine, with the parts on it. */
import { ANIMS, Beast, PART, PLAN, PartKey, RATIO, RIGS, TIERS } from './data';
import { Body, clamp, FLOOR, Food, Genome, girthAt, NODES, Npc, Placed, RANGE, rigKey, Sim, TOP, V, VIEW_H } from './sim';

const { PI, sin, cos, hypot, atan2, min, max, abs, floor, random } = Math;
type C2 = CanvasRenderingContext2D;

// ── Pictures ─────────────────────────────────────────────────────────────────
const pics = new Map<string, HTMLImageElement>();
export function pic(name: string): HTMLImageElement | null {
  let i = pics.get(name); if (!i) { i = new Image(); i.src = 'art/' + name + '.webp'; i.decode?.().catch(() => {}); pics.set(name, i); }
  return i.complete && i.naturalWidth ? i : null;
}
export function preload(names: string[]): Promise<void> {
  return Promise.all(names.map((n) => new Promise<void>((ok) => { pic(n); const i = pics.get(n)!; if (i.complete) ok(); else { i.addEventListener('load', () => ok()); i.addEventListener('error', () => ok()); } }))).then(() => {});
}
export const PARTS_ART = ['p_eye', 'p_spine', 'p_plate', 'p_tail', 'p_feeler', 'p_gill', 'p_claw', 'p_ring', 'p_dig'];
export function tierArt(t: number): string[] {
  const T = TIERS[t], ids = new Set([...T.small, ...T.peers, ...T.hunters, T.apex, ...T.fixed]);
  const out = ['bg_' + T.bg, ...T.props.map((p) => 's_' + p)]; ids.forEach((i) => { out.push('w_' + i); }); [...T.hunters, T.apex].forEach((i) => out.push('e_' + i)); giants(t).forEach((i) => out.push('a_' + i)); return out;
}
const made = new Map<string, HTMLCanvasElement>();
function make(key: string, w: number, h: number, go: (c: C2) => void): HTMLCanvasElement {
  let k = made.get(key); if (k) return k;
  if (made.size > 260) made.clear();
  k = document.createElement('canvas'); k.width = max(1, Math.ceil(w)); k.height = max(1, Math.ceil(h)); go(k.getContext('2d')!); made.set(key, k); return k;
}
function tinted(name: string, color: string, amount: number): HTMLCanvasElement | null {
  const i = pic(name); if (!i) return null;
  return make(name + color + amount, i.naturalWidth, i.naturalHeight, (c) => { c.drawImage(i, 0, 0); c.globalCompositeOperation = 'multiply'; c.globalAlpha = amount; c.fillStyle = color; c.fillRect(0, 0, i.naturalWidth, i.naturalHeight); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-in'; c.drawImage(i, 0, 0); });
}
const huedHsl = (g: Genome) => { const t = PLAN[g.plan].tint, n = parseInt(t.slice(1), 16), r = n >> 16, gr = (n >> 8) & 255, b = n & 255, mx = max(r, gr, b), mn = min(r, gr, b), d = mx - mn || 1; const h = (mx === r ? ((gr - b) / d + 6) % 6 : mx === gr ? (b - r) / d + 2 : (r - gr) / d + 4) * 60; return `hsl(${(Math.round(h + g.hue) + 360) % 360},${Math.round(d / (255 - abs(mx + mn - 255) || 1) * 80)}%,${Math.round((mx + mn) / 5.1)}%)`; };
function skinPic(g: Genome, tier: number, open: boolean): HTMLCanvasElement | null {
  const n = (open ? 'g_' : 'h_') + rigKey(g, tier), i = pic(n); if (!i) return null;
  return make(n + g.hue, i.naturalWidth, i.naturalHeight, (c) => { if (g.hue) c.filter = `hue-rotate(${g.hue}deg)`; c.drawImage(i, 0, 0); });
}

// ── Your body ────────────────────────────────────────────────────────────────
interface Pt { x: number; y: number; a: number }
const M = 46;
export interface Pose { spine: V[]; len: number; roll: number; phase: number; bite: number; g: Genome; amp?: number; dash?: number; hot?: number; charge?: number }
export const straight = (g: Genome, x: number, y: number, len: number, phase = 0): Pose => ({ g, len: len * g.len, roll: 1, phase, bite: 0, spine: Array.from({ length: NODES }, (_, i) => ({ x: x + len * g.len / 2 - i * len * g.len / (NODES - 1), y })) });
/** The spine as a smooth line of M+1 points from snout (0) to tail (M), with the swimming wave in it. */
function line(p: Pose): Pt[] {
  const out: Pt[] = [], n = p.spine.length, amp = (p.amp ?? 0.045) * p.len;
  const cr = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i <= M; i++) { const f = i / M * (n - 1), k = min(n - 2, floor(f)), t = f - k, A = p.spine[max(0, k - 1)], B = p.spine[k], C = p.spine[k + 1], D = p.spine[min(n - 1, k + 2)]; out.push({ x: cr(A.x, B.x, C.x, D.x, t), y: cr(A.y, B.y, C.y, D.y, t), a: 0 }); }
  const ang = () => { for (let i = 0; i <= M; i++) { const q = out[max(0, i - 1)], r = out[min(M, i + 1)]; out[i].a = atan2(q.y - r.y, q.x - r.x); } };
  ang(); for (let i = 0; i <= M; i++) { const u = i / M, w = sin(p.phase - u * 5.2) * amp * (0.12 + u * u * 1.3), o = out[i]; o.x += -sin(o.a) * w; o.y += cos(o.a) * w; } ang();
  return out;
}
const on = (L: Pt[], s: number): Pt => { const f = clamp(1 - s, 0, 1) * M, i = min(M - 1, floor(f)), k = f - i, a = L[i], b = L[i + 1]; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, a: a.a }; };
/** Skin offset in body lengths, as sim.skin but on the drawn shape. */
function edge(g: Genome, tier: number, s: number, side: number) { const r = RIGS[rigKey(g, tier)], x = clamp(s, 0, 1) * 16, i = min(15, floor(x)), f = x - i, a = side < 0 ? r.top : r.bot, v = a[i] + (a[i + 1] - a[i]) * f; return (side < 0 ? 0.5 - v : v - 0.5) * (r.h / r.w) * girthAt(g, s) / g.len; }

const FRONT = new Set<PartKey>(['eye', 'plate', 'grasp', 'cone', 'probo', 'rasp', 'comb', 'venom', 'shock']);
export function drawBody(c: C2, p: Pose, tier: number, hover = -1) {
  const L = line(p), g = p.g, r = RIGS[rigKey(g, tier)], W = p.len;
  const tint = huedHsl(g);
  const put = (q: Placed, i: number) => {
    const a = on(L, q.s), e = q.k === 'tail' && q.s < 0.12 ? 0 : edge(g, tier, q.s, q.side) * W; // a fluke at the very tip sits on the middle line
    c.save(); c.transform(cos(a.a), sin(a.a), -sin(a.a) * p.roll, cos(a.a) * p.roll, a.x, a.y); c.translate(0, e * q.side * 0.86);
    if (i === hover) { c.shadowColor = '#ffe9a8'; c.shadowBlur = 18; }
    drawPart(c, q, W, tint, p); c.restore();
  };
  g.parts.forEach((q, i) => { if (!FRONT.has(q.k)) put(q, i); });
  const img = skinPic(g, tier, p.bite > 0);
  if (img) {
    const H = r.h / r.w * W / g.len, sw = img.width / M;
    if (p.hot) c.filter = `brightness(${1 + p.hot})`;
    for (let i = M - 1; i >= 0; i--) {
      const a = L[i], b = L[i + 1], s = 1 - (i + 0.5) / M, w = hypot(a.x - b.x, a.y - b.y), gi = girthAt(g, s), an = atan2(a.y - b.y, a.x - b.x);
      c.save(); c.transform(cos(an), sin(an), -sin(an) * p.roll, cos(an) * p.roll, (a.x + b.x) / 2, (a.y + b.y) / 2);
      const sx = (M - 1 - i) * sw, ex = 1.1; c.drawImage(img, max(0, sx - ex), 0, min(img.width - max(0, sx - ex), sw + ex * 2), img.height, -w / 2 - ex * w / sw, -H * gi / 2, w + 2 * ex * w / sw, H * gi); c.restore();
    }
    c.filter = 'none';
  }
  g.parts.forEach((q, i) => { if (FRONT.has(q.k)) put(q, i); });
}
/** One part in the body's own frame: +x forward, +y belly; the origin is the skin. */
export function drawPart(c: C2, q: Placed, W: number, tint: string, p: { phase: number; bite: number; dash?: number; charge?: number }) {
  const u = W * q.size, ph = p.phase, bite = p.bite > 0 ? sin(min(1, p.bite / 0.22) * PI) : 0;
  const im = (n: string, x: number, y: number, w: number, h: number, t = 0.55) => { const i = t ? tinted(n, tint, t) : pic(n); if (i) c.drawImage(i, x, y, w, h); };
  if (q.side > 0 && !['tail', 'grasp', 'cone', 'probo', 'flaps', 'rasp', 'comb'].includes(q.k)) c.scale(1, -1);
  switch (q.k) {
    case 'eye': {
      // A stalked compound eye: dark, wet, faceted. Not a cartoon eyeball.
      const r = u * 0.05; c.rotate(q.rot + 0.12); c.lineWidth = u * 0.006; c.strokeStyle = '#150c0a';
      const s = c.createLinearGradient(-r * 0.5, 0, r * 0.5, 0); s.addColorStop(0, '#3a1d16'); s.addColorStop(0.4, tint); s.addColorStop(1, '#2a1410'); c.fillStyle = s; c.beginPath(); c.moveTo(-r * 0.52, r * 0.5); c.quadraticCurveTo(-r * 0.3, -r * 0.5, -r * 0.42, -r * 1.2); c.lineTo(r * 0.42, -r * 1.2); c.quadraticCurveTo(r * 0.3, -r * 0.5, r * 0.52, r * 0.5); c.fill(); c.stroke();
      c.translate(r * 0.1, -r * 1.75); const g = c.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.05, 0, 0, r * 1.15); g.addColorStop(0, '#b7c9b2'); g.addColorStop(0.16, '#5a6f64'); g.addColorStop(0.5, '#1c2c30'); g.addColorStop(0.86, '#07090f'); g.addColorStop(1, '#4b2a1a'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, r * 1.14, r, 0, 0, 2 * PI); c.fill(); c.stroke();
      if (r > 9) { c.save(); c.clip(); c.strokeStyle = 'rgba(160,200,190,.17)'; c.lineWidth = 1; const d = r * 0.2; for (let y = -6; y <= 6; y++) for (let x = -7; x <= 7; x++) { c.beginPath(); c.arc((x + (y & 1) * 0.5) * d, y * d * 0.87, d * 0.5, 0, 7); c.stroke(); } c.restore(); }
      c.fillStyle = 'rgba(240,255,250,.75)'; c.beginPath(); c.ellipse(-r * 0.36, -r * 0.46, r * 0.2, r * 0.11, -0.6, 0, 2 * PI); c.fill(); break; }
    case 'spine': { const h = u * 0.24; c.rotate(q.rot); im('p_spine', -h * 0.18, -h * 0.94, h * 0.368, h); break; }
    case 'plate': { const w = u * 0.27; c.rotate(q.rot); im('p_plate', -w / 2, -w * 0.3, w, w * 0.415, 0.75); break; }
    case 'feeler': { const w = u * 0.34; c.rotate(q.rot + sin(ph * 0.6) * 0.1); im('p_feeler', -w * 0.04, -w * 0.67, w, w * 0.718); break; }
    case 'gill': { const w = u * 0.2; c.rotate(q.rot + 0.55 + sin(ph * 0.8) * 0.12); im('p_gill', -w * 0.95, -w * 0.5, w, w * 1.01, 0.4); break; }
    case 'tail': { const h = u * 0.27, far = q.s < 0.12; c.rotate(q.rot + (far ? 0 : -q.side * 0.5) ); c.scale(0.78 + 0.22 * cos(ph), 1); im('p_tail', -h * 0.84, -h / 2, h * 0.88, h); break; }
    case 'grasp': { const w = u * 0.26; for (const k of [1, 0]) { c.save(); c.translate(k * -w * 0.12, k * -w * 0.03); c.rotate(q.rot - 0.25 + bite * 0.9 + sin(ph * 0.5 + k) * 0.05); if (k) c.filter = 'brightness(0.6)'; im('p_claw', -w * 0.08, -w * 0.12, w, w * 0.944); c.restore(); } break; }
    case 'cone': { const w = u * 0.16 * (1 + bite * 0.35); c.rotate(q.rot); c.scale(0.62, 1); im('p_ring', -w * 0.5, -w * 0.6, w, w * 1.015); break; }
    case 'probo': { const w = u * 0.26 * (1 + bite * 0.7); c.rotate(q.rot + 0.12 + sin(ph * 0.5) * 0.08); im('p_dig', -w * 0.08, -w * 0.2, w, w * 0.4); break; }
    case 'rasp': { c.rotate(q.rot); const w = u * 0.13; const gr = c.createLinearGradient(0, -w * 0.3, 0, w * 0.5); gr.addColorStop(0, '#e0988c'); gr.addColorStop(1, '#74302e'); c.fillStyle = gr; c.strokeStyle = '#2a1410'; c.lineWidth = u * 0.006; c.beginPath(); c.ellipse(0, w * 0.1, w * 0.62, w * 0.36, 0.2, 0, 2 * PI); c.fill(); c.stroke(); c.fillStyle = '#efe6cf'; for (let i = 0; i < 7; i++) { const x = (i / 6 - 0.5) * w; c.beginPath(); c.moveTo(x - w * 0.07, w * 0.22); c.lineTo(x + w * 0.02, w * (0.52 + 0.1 * sin(ph * 2 + i))); c.lineTo(x + w * 0.08, w * 0.22); c.fill(); c.stroke(); } break; }
    case 'comb': {
      c.rotate(q.rot); const w = u * 0.3;
      for (const k of [1, 0]) { c.save(); c.translate(-k * w * 0.16, -k * w * 0.02); c.rotate(sin(ph * 0.5 + k * 0.6) * 0.14); c.lineCap = 'round';
        const P = (t: number): [number, number] => [w * (0.04 + t * 0.9), w * (0.02 + t * t * 0.62)];
        c.strokeStyle = k ? '#a3937a' : '#e6dac0'; c.lineWidth = w * 0.012; for (let i = 1; i < 17; i++) { const [x, y] = P(i / 17); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - w * 0.05, y + w * 0.2, x - w * (0.17 + 0.03 * sin(ph + i)), y + w * 0.36 * (1 - i / 30)); c.stroke(); }
        for (const [cl, lw] of [['#2a1f16', 0.085], [k ? '#8d7c66' : '#d8c8a8', 0.06]] as const) { c.strokeStyle = cl; for (let i = 0; i < 8; i++) { const [x0, y0] = P(i / 8), [x1, y1] = P((i + 0.8) / 8); c.lineWidth = w * lw * (1 - i * 0.08); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); } } c.restore(); } break; }
    case 'flaps': {
      c.rotate(q.side < 0 ? q.rot : q.rot); const w = u * 0.115; c.lineWidth = u * 0.005;
      for (let i = -2; i <= 2; i++) { c.save(); c.translate(i * w * 0.62, 0); c.rotate((q.side < 0 ? -1 : 1) * (0.55 + 0.5 * sin(ph * 1.6 - i * 0.8))); if (q.side < 0) c.scale(1, -1); const gr = c.createLinearGradient(0, 0, -w * 0.5, w * 1.3); gr.addColorStop(0, tint); gr.addColorStop(1, 'rgba(250,236,214,.9)'); c.fillStyle = gr; c.strokeStyle = 'rgba(30,14,8,.75)'; c.beginPath(); c.moveTo(-w * 0.34, -w * 0.1); c.quadraticCurveTo(-w * 0.75, w * 0.9, -w * 0.25, w * 1.35); c.quadraticCurveTo(w * 0.3, w * 1.1, w * 0.34, -w * 0.1); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = 'rgba(60,24,14,.35)'; for (let j = 0; j < 4; j++) { c.beginPath(); c.moveTo((j - 1.5) * w * 0.16, 0); c.lineTo((j - 2.4) * w * 0.17, w * 1.05); c.stroke(); } c.restore(); } break; }
    case 'siphon': { c.rotate(q.rot + 0.4); const w = u * 0.19, puff = (p.dash ?? 0) > 0 ? 1.25 : 1 + 0.04 * sin(ph); const gr = c.createLinearGradient(0, -w * 0.25, 0, w * 0.25); gr.addColorStop(0, '#fff0e0'); gr.addColorStop(0.6, tint); gr.addColorStop(1, '#8a4a38'); c.fillStyle = gr; c.strokeStyle = '#24100c'; c.lineWidth = u * 0.006; c.beginPath(); c.moveTo(w * 0.15, -w * 0.2); c.bezierCurveTo(-w * 0.3, -w * 0.26 * puff, -w * 0.5, -w * 0.1, -w * 0.95, -w * 0.17 * puff); c.lineTo(-w * 0.95, w * 0.15 * puff); c.bezierCurveTo(-w * 0.5, w * 0.1, -w * 0.3, w * 0.28 * puff, w * 0.15, w * 0.18); c.fill(); c.stroke(); c.fillStyle = '#1c0a08'; c.beginPath(); c.ellipse(-w * 0.95, -w * 0.01, w * 0.05, w * 0.15 * puff, 0, 0, 2 * PI); c.fill(); c.stroke(); break; }
    case 'venom': { c.rotate(q.rot); for (let i = 0; i < 5; i++) { const x = (i - 2) * u * 0.034, r = u * (0.021 + 0.008 * (i % 2)), y = -r * 0.3 - (i % 2) * u * 0.012; const gr = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); gr.addColorStop(0, '#f4ffd0'); gr.addColorStop(0.45, '#a6cf3f'); gr.addColorStop(1, '#3a5312'); c.fillStyle = gr; c.strokeStyle = '#1d2a08'; c.lineWidth = u * 0.004; c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.fill(); c.stroke(); } break; }
    case 'shock': { c.rotate(q.rot); const k = p.charge ?? 1; for (let i = 0; i < 6; i++) { const x = (i - 2.5) * u * 0.034; c.fillStyle = '#152634'; c.beginPath(); c.roundRect(x - u * 0.013, -u * 0.008, u * 0.026, u * 0.075, u * 0.01); c.fill(); c.fillStyle = `rgba(150,225,255,${0.25 + 0.7 * k * (0.7 + 0.3 * sin(ph * 2 + i))})`; c.beginPath(); c.roundRect(x - u * 0.007, 0, u * 0.014, u * 0.058, u * 0.007); c.fill(); } break; }
  }
}

// ── Other animals ────────────────────────────────────────────────────────────
export function drawBeast(c: C2, id: string, x: number, y: number, a: number, roll: number, len: number, phase: number, open = false) {
  const R = RATIO[id], H = len * R, w = pic('w_' + id), an = ANIMS[id];
  c.save(); c.translate(x, y); c.rotate(a); c.scale(1, abs(roll) < 0.12 ? 0.12 : roll);
  const o = open ? pic('e_' + id) : null;
  if (o) c.drawImage(o, -len / 2, -H / 2, len, H);
  else if (w && an) { const f = floor((phase / an.secs * 12) % 12 + 12) % 12, fw = w.naturalWidth / 4, fh = w.naturalHeight / 3; c.drawImage(w, (f % 4) * fw, floor(f / 4) * fh, fw, fh, -len / 2 + an.l * len, -H / 2 + an.t * H, an.w * len, an.h * H); }
  else { const s = pic('a_' + id); if (s) c.drawImage(s, -len / 2, -H / 2, len, H); }
  c.restore();
}

// ── The scene ────────────────────────────────────────────────────────────────
function giants(t: number): string[] { const a = TIERS[min(7, t + 1)], b = TIERS[min(7, t + 2)]; return [...new Set([a.apex, a.hunters[0], b.apex, a.peers[0]])].filter(Boolean).slice(0, 4); }
interface Fx { x: number; y: number; vx: number; vy: number; r: number; t: number; max: number; color: string; kind: 'blood' | 'bubble' | 'spark' | 'ring' | 'text' | 'bit'; text?: string }
const hash = (n: number) => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };

export class Scene {
  cam = { x: 0, y: 0, shake: 0 }; fx: Fx[] = []; snow: { x: number; y: number; z: number }[] = []; big: { id: string; x: number; y: number; v: number; s: number; t: number }[] = []; tier = -1; fade = 0; old: string | null = null; z = 1; gore = true; dark = document.createElement('canvas'); flash = 0; sightNow = 300; mag = 1.3; shift = 0;
  constructor(readonly cv: HTMLCanvasElement, readonly c: C2) { for (let i = 0; i < 130; i++) this.snow.push({ x: random() * 2400, y: random() * 1400, z: 0.4 + random() * 1 }); }
  snap(s: Sim) { this.cam.x = s.me.x; this.cam.y = s.me.y; this.fx = []; }
  toWorld(px: number, py: number) { return { x: this.cam.x + (px - this.cv.width / 2) / this.z, y: this.cam.y + (py - this.cv.height / 2) / this.z }; }
  toScreen(x: number, y: number) { return { x: (x - this.cam.x) * this.z + this.cv.width / 2, y: (y - this.cam.y) * this.z + this.cv.height / 2 }; }

  blood(x: number, y: number, color: string, n: number, v = 60) { if (!this.gore) { color = '#cfe6e8'; } for (let i = 0; i < n; i++) { const a = random() * 6.28, s = random() * v; this.fx.push({ x, y, vx: cos(a) * s, vy: sin(a) * s, r: 5 + random() * 15, t: 0, max: 1.4 + random() * 2, color, kind: 'blood' }); } }
  bits(x: number, y: number, color: string, n: number, v = 160) { for (let i = 0; i < n; i++) { const a = random() * 6.28, s = 40 + random() * v; this.fx.push({ x, y, vx: cos(a) * s, vy: sin(a) * s, r: 1.5 + random() * 3, t: 0, max: 0.5 + random() * 0.6, color, kind: 'bit' }); } }
  bubbles(x: number, y: number, n: number) { for (let i = 0; i < n; i++) this.fx.push({ x: x + random() * 20 - 10, y: y + random() * 20 - 10, vx: random() * 40 - 20, vy: -20 - random() * 50, r: 2 + random() * 5, t: 0, max: 1 + random() * 1.4, color: '#d8f4ff', kind: 'bubble' }); }
  ring(x: number, y: number, r: number, color: string) { this.fx.push({ x, y, vx: 0, vy: 0, r, t: 0, max: 0.5, color, kind: 'ring' }); }
  text(x: number, y: number, text: string, color: string) { this.fx.push({ x, y, vx: 0, vy: -34, r: 17, t: 0, max: 1.1, color, kind: 'text', text }); }

  draw(s: Sim, dt: number, o: { still?: boolean } = {}) {
    const { c, cv } = this, me = s.me, W = cv.width, H = cv.height, T = TIERS[s.tier]; this.z = H / VIEW_H * this.mag; const z = this.z;
    if (this.tier !== s.tier) { this.old = this.tier >= 0 ? TIERS[this.tier].bg : null; this.tier = s.tier; this.fade = this.old ? 1 : 0; this.big = giants(s.tier).map((id, i) => ({ id, x: i * 1500 - 1800 + random() * 500, y: -300 + random() * 500, v: (random() < 0.5 ? -1 : 1) * (14 + random() * 16), s: 620 + random() * 420, t: random() * 9 })); }
    this.fade = max(0, this.fade - dt / 3); this.flash = max(0, this.flash - dt * 3);
    if (!o.still) { const k = 1 - Math.pow(0.004, dt), mid = me.spine[5]; this.cam.x += (mid.x + me.vx * 0.28 - this.shift - this.cam.x) * k; this.cam.y += (mid.y + me.vy * 0.2 - this.cam.y) * k; if (hypot(mid.x - this.cam.x, mid.y - this.cam.y) > 1500) this.snap(s); }
    const hv = VIEW_H / 2 / this.mag; this.cam.y = clamp(this.cam.y, TOP + hv - 160, FLOOR - hv + 150);
    this.cam.shake = max(0, this.cam.shake - dt * 30); const sx = (random() - 0.5) * this.cam.shake, sy = (random() - 0.5) * this.cam.shake;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.imageSmoothingQuality = 'medium';
    this.back(T.bg, 1, W, H); if (this.old && this.fade > 0) this.back(this.old, this.fade, W, H);
    // Giants of the time to come, far off in the water.
    const vw = W / z; c.save(); c.setTransform(z, 0, 0, z, W / 2, H / 2); const span = vw + 2600;
    for (const b of this.big) { b.t += dt; b.x += b.v * dt; const i = this.far(b.id, T.tint); if (!i) continue; let X = (b.x - this.cam.x * 0.3) % span; if (X < 0) X += span; X -= span / 2; const Y = b.y - this.cam.y * 0.25 + sin(b.t * 0.3) * 30, w = b.s, h = w * RATIO[b.id]; c.save(); c.globalAlpha = 0.34 * (1 - this.fade); c.translate(X, Y); c.rotate(sin(b.t * 0.5) * 0.05); c.scale(b.v < 0 ? -1 : 1, 1); c.drawImage(i, -w / 2 - w * 0.07, -h / 2 - w * 0.07, w * 1.14, h + w * 0.14); c.restore(); }
    c.restore();
    c.setTransform(z, 0, 0, z, W / 2 - (this.cam.x + sx) * z, H / 2 - (this.cam.y + sy) * z);
    const L = this.cam.x - vw / 2 - 60, R = this.cam.x + vw / 2 + 60, U = this.cam.y - hv - 60, D = this.cam.y + hv + 60;
    this.floor(T.props, L, R, D, s);
    if (U < TOP + 500) { const g = c.createLinearGradient(0, TOP - 100, 0, TOP + 480); g.addColorStop(0, 'rgba(235,255,250,.75)'); g.addColorStop(0.18, 'rgba(190,240,240,.28)'); g.addColorStop(1, 'rgba(190,240,240,0)'); c.fillStyle = g; c.fillRect(L, TOP - 300, R - L, 800); }
    this.motes(dt, vw);
    for (const f of s.food) if (f.x > L && f.x < R && f.y > U && f.y < D) this.food(f, s);
    for (const k of s.clouds) { const g = c.createRadialGradient(k.x, k.y, 2, k.x, k.y, k.r); g.addColorStop(0, `rgba(170,215,60,${0.5 * min(1, k.t)})`); g.addColorStop(1, 'rgba(120,170,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(k.x, k.y, k.r, 0, 7); c.fill(); }
    const vis = s.npcs.filter((n) => n.x > L - n.len && n.x < R + n.len && n.y > U - n.len && n.y < D + n.len).sort((a, b) => b.len - a.len);
    for (const n of vis) this.npc(n);
    if (s.mate) { const m = s.mate, p = m.spine[6]; const g = c.createRadialGradient(p.x, p.y, 10, p.x, p.y, 160); g.addColorStop(0, 'rgba(255,190,120,.4)'); g.addColorStop(1, 'rgba(255,190,120,0)'); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, 160, 0, 7); c.fill(); this.kin(m, s.tier); }
    for (const b of s.brood) this.kin(b, s.tier);
    if (s.deadT <= 0) { if (me.hurt > 0 && me.hurt < 10 && floor(me.hurt * 12) % 2) c.globalAlpha = 0.55; this.kin(me, s.tier); c.globalAlpha = 1; if (me.shockT > 0) this.arcs(me); }
    this.particles(dt, L, R, U, D);
    if (s.slide && s.slide.top < FLOOR) { const g = c.createLinearGradient(0, s.slide.top - 60, 0, s.slide.top + 260); g.addColorStop(0, 'rgba(96,74,48,0)'); g.addColorStop(0.4, 'rgba(96,74,48,.88)'); g.addColorStop(1, 'rgba(56,42,28,.98)'); c.fillStyle = g; c.beginPath(); c.moveTo(L, FLOOR + 300); for (let x = L; x <= R; x += 40) c.lineTo(x, s.slide.top - 40 + sin(x * 0.013 + s.time * 3) * 34 + sin(x * 0.04 - s.time * 5) * 12); c.lineTo(R, FLOOR + 300); c.fill(); }
    if (s.anoxia < D) { const g = c.createLinearGradient(0, s.anoxia - 70, 0, s.anoxia + 330); g.addColorStop(0, 'rgba(70,20,60,0)'); g.addColorStop(0.3, 'rgba(66,16,52,.55)'); g.addColorStop(1, 'rgba(18,4,18,.94)'); c.fillStyle = g; c.fillRect(L, s.anoxia - 70, R - L, FLOOR + 400 - s.anoxia); }
    this.murk(s, T, W, H, dt);
    if (this.flash > 0) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = `rgba(150,10,16,${this.flash * 0.34})`; c.fillRect(0, 0, W, H); }
  }
  back(bg: string, alpha: number, W: number, H: number) {
    const i = pic('bg_' + bg), c = this.c; if (!i) { if (alpha === 1) { c.fillStyle = '#06222c'; c.fillRect(0, 0, W, H); } return; }
    c.globalAlpha = alpha; const h = H * 1.5, w = h * i.naturalWidth / i.naturalHeight, f = clamp((this.cam.y - TOP) / (FLOOR - TOP), 0, 1), y = -(h - H) * f; let x = -((this.cam.x * 0.14 * this.z) % (2 * w)); if (x > 0) x -= 2 * w;
    for (let k = 0; x < W; k++, x += w) { if (x + w < 0) continue; c.save(); if (k % 2) { c.translate(x + w, y); c.scale(-1, 1); } else c.translate(x, y); c.drawImage(i, 0, 0, w + 1, h); c.restore(); } c.globalAlpha = 1;
  }
  far(id: string, tint: string) { const i = pic('a_' + id); if (!i) return null; const w = 300, h = w * RATIO[id], m = 21; return make('far' + id + tint, w + m * 2, h + m * 2, (c) => { c.filter = 'blur(4px)'; c.drawImage(i, m, m, w, h); c.filter = 'none'; c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.72; c.fillStyle = tint; c.fillRect(0, 0, w + m * 2, h + m * 2); }); }
  floor(props: string[], L: number, R: number, D: number, s: Sim) {
    if (D < FLOOR - 420) return; const c = this.c;
    for (const [par, gap, sc, dark] of [[0.72, 330, 0.8, 0.5], [1, 420, 0.95, 1]] as const) {
      const off = this.cam.x * (1 - par), a = floor((L - off) / gap) - 1, b = floor((R - off) / gap) + 1;
      for (let k = a; k <= b; k++) { const r = hash(k * 3.1 + par * 77 + s.tier * 13), im = pic('s_' + props[floor(hash(k * 7.7 + par) * props.length)]); if (!im || r < 0.22) continue; const h = (90 + 190 * r) * sc * (im.naturalHeight > im.naturalWidth ? 1.1 : 0.7), w = h * im.naturalWidth / im.naturalHeight, x = k * gap + r * gap * 0.7 + off; const y = FLOOR + (par < 1 ? -24 : 30); if (dark < 1) { const t = this.sil('s_' + props[floor(hash(k * 7.7 + par) * props.length)], TIERS[s.tier].tint); if (t) { c.globalAlpha = 0.85; c.drawImage(t, x - w / 2, y - h, w, h); c.globalAlpha = 1; } } else { const n = this.sil('s_' + props[floor(hash(k * 7.7 + par) * props.length)], TIERS[s.tier].tint, 0.3); if (n) c.drawImage(n, x - w / 2, y - h, w, h); } }
      if (par < 1) { const g = c.createLinearGradient(0, FLOOR - 70, 0, FLOOR + 20); g.addColorStop(0, 'rgba(8,20,24,0)'); g.addColorStop(1, 'rgba(8,20,24,.5)'); c.fillStyle = g; c.fillRect(L, FLOOR - 70, R - L, 90); }
    }
    const t = TIERS[s.tier], g = c.createLinearGradient(0, FLOOR - 14, 0, FLOOR + 170); g.addColorStop(0, mix(SAND[t.bg], t.tint, 0.42, 1)); g.addColorStop(0.2, mix(SAND[t.bg], t.tint, 0.55, 0.62)); g.addColorStop(1, mix(SAND[t.bg], t.tint, 0.7, 0.16)); c.fillStyle = g; c.beginPath(); c.moveTo(L, FLOOR + 400); for (let x = floor(L / 30) * 30; x <= R + 30; x += 30) c.lineTo(x, FLOOR - 2 + sin(x * 0.011) * 9 + sin(x * 0.037) * 4); c.lineTo(R, FLOOR + 400); c.fill();
    for (let k = floor(L / 23); k < R / 23; k++) { const h = hash(k * 1.7), x = k * 23 + h * 20, y = FLOOR + 8 + hash(k * 2.9) * 130, r = 1.5 + h * h * 9; c.fillStyle = h > 0.5 ? 'rgba(255,240,210,.09)' : 'rgba(0,8,12,.26)'; c.beginPath(); c.ellipse(x, y, r * 1.6, r * 0.7, 0, 0, 7); c.fill(); }
  }
  sil(name: string, tint: string, k = 0.68) { const i = pic(name); if (!i) return null; return make('sil' + name + tint + k, i.naturalWidth, i.naturalHeight, (c) => { c.drawImage(i, 0, 0); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = k; c.fillStyle = tint; c.fillRect(0, 0, 999, 999); c.globalAlpha = k * 0.5; c.fillStyle = '#021014'; c.fillRect(0, 0, 999, 999); }); }
  motes(dt: number, vw: number) { const c = this.c, w = vw + 100, h = VIEW_H + 100; c.fillStyle = '#dff5ee'; for (const p of this.snow) { p.y += dt * 8 * p.z; p.x += dt * 5; let x = (p.x * 1.3 - this.cam.x * p.z) % w, y = (p.y - this.cam.y * p.z) % h; if (x < 0) x += w; if (y < 0) y += h; c.globalAlpha = 0.1 + 0.2 * p.z; c.beginPath(); c.arc(this.cam.x - w / 2 + x, this.cam.y - h / 2 + y, 0.9 + p.z * 1.3, 0, 7); c.fill(); } c.globalAlpha = 1; }
  food(f: Food, s: Sim) {
    const c = this.c, eats = f.kind === 'meat' ? s.me.st.meat : f.kind === 'part' ? true : s.me.st.plant; c.save(); c.translate(f.x, f.y); if (!eats) c.globalAlpha = 0.4;
    if (f.kind === 'part') { const t = 1 + 0.08 * sin(s.time * 4); const g = c.createRadialGradient(0, 0, 4, 0, 0, 62 * t); g.addColorStop(0, 'rgba(255,226,140,.75)'); g.addColorStop(1, 'rgba(255,200,90,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 62 * t, 0, 7); c.fill(); icon(c, f.part!, 46, s.time); }
    else if (f.kind === 'algae') { const i = blob('algae' + f.id % 3); c.rotate(f.a); c.drawImage(i, -f.r * 1.5, -f.r * 1.5, f.r * 3, f.r * 3); }
    else if (f.kind === 'plankton') { const i = blob('plank' + f.id % 4); c.rotate(f.a); c.drawImage(i, -f.r * 1.6, -f.r * 1.6, f.r * 3.2, f.r * 3.2); }
    else if (f.kind === 'mat') { const i = blob('mat'); const k = 0.4 + 0.6 * (f.left ?? 5) / 5; c.drawImage(i, -62 * k, -16 * k, 124 * k, 38 * k); }
    else { const b = f.beast, w = b ? pic('a_' + b) ?? pic('w_' + b) : null; if (!w || !b) { c.rotate(f.a); c.drawImage(blob('meat' + f.id % 3), -f.r * 1.3, -f.r * 1.3, f.r * 2.6, f.r * 2.6); } else { const pc = chunk(b, f.slice ?? 0, f.id % 5); c.rotate(f.a); const k = f.r * 3 / max(pc?.width ?? 1, pc?.height ?? 1); if (pc) c.drawImage(pc, -pc.width * k / 2, -pc.height * k / 2, pc.width * k, pc.height * k); } if (f.life < 4) c.globalAlpha = f.life / 4; }
    c.restore();
  }
  npc(n: Npc) {
    const c = this.c; if (n.hurt > 0.12) c.filter = 'brightness(1.9)'; else if (n.poison > 0) c.filter = 'hue-rotate(50deg) saturate(1.4)';
    let a = n.a; if (n.b.life === 'fixed') { drawFixed(c, n); c.filter = 'none'; return; }
    if (n.state === 'tired') a += sin(n.phase * 3) * 0.06; drawBeast(c, n.b.id, n.x, n.y, a, n.roll, n.len, n.phase, n.state === 'lunge' || n.bite > 0.75); c.filter = 'none';
    if (n.stun > 0) { c.strokeStyle = 'rgba(170,230,255,.8)'; c.lineWidth = 2; for (let i = 0; i < 3; i++) zig(c, n.x + (random() - 0.5) * n.len * 0.7, n.y + (random() - 0.5) * n.len * 0.3, 40); }
    if (n.hp < n.max && n.hp > 0 && n.seen > 0) { const w = clamp(n.len * 0.5, 34, 130), y = n.y - n.len * RATIO[n.b.id] * 0.5 - 16; c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(n.x - w / 2, y, w, 4); c.fillStyle = '#e8dcc0'; c.fillRect(n.x - w / 2, y, w * clamp(n.hp / n.max, 0, 1), 4); }
  }
  kin(b: Body, tier: number) { drawBody(this.c, { spine: b.spine, len: b.len, roll: abs(b.roll) < 0.14 ? 0.14 : b.roll, phase: b.phase, bite: b.bite, g: b.g, dash: b.dashT, hot: b.hurt > 0.6 && b.hurt < 0.76 ? 0.9 : 0, charge: b.charge, amp: 0.028 + min(0.05, hypot(b.vx, b.vy) / 5200) }, tier); }
  arcs(b: Body) { const c = this.c, m = b.spine[6]; c.strokeStyle = `rgba(190,235,255,${b.shockT * 2})`; c.lineWidth = 2.5; for (let i = 0; i < 9; i++) { const a = random() * 6.28, r = 90 + random() * 170; c.beginPath(); c.moveTo(m.x, m.y); for (let k = 1; k <= 6; k++) c.lineTo(m.x + cos(a) * r * k / 6 + (random() - 0.5) * 34, m.y + sin(a) * r * k / 6 + (random() - 0.5) * 34); c.stroke(); } }
  particles(dt: number, L: number, R: number, U: number, D: number) {
    const c = this.c; for (const f of this.fx) {
      f.t += dt; const k = f.t / f.max; if (k >= 1) continue; f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= Math.pow(0.25, dt); if (f.kind !== 'bubble' && f.kind !== 'text') f.vy *= Math.pow(0.25, dt); if (f.x < L || f.x > R || f.y < U || f.y > D) continue;
      if (f.kind === 'blood') { c.globalAlpha = (f.color === '#cfd8c8' ? 0.4 : 0.85) * (1 - k); const r = f.r * (1.3 + k * 3.2); c.drawImage(puff(f.color, floor(f.r * 7) % 4), f.x - r, f.y - r, r * 2, r * 2); }
      else if (f.kind === 'bit') { c.globalAlpha = 1 - k; c.fillStyle = f.color; c.fillRect(f.x - f.r / 2, f.y - f.r / 2, f.r, f.r); }
      else if (f.kind === 'bubble') { c.globalAlpha = 0.6 * (1 - k); c.strokeStyle = f.color; c.lineWidth = 1.2; c.beginPath(); c.arc(f.x, f.y, f.r, 0, 7); c.stroke(); }
      else if (f.kind === 'ring') { c.globalAlpha = 1 - k; c.strokeStyle = f.color; c.lineWidth = 5 * (1 - k) + 1; c.beginPath(); c.arc(f.x, f.y, f.r * (0.2 + 0.8 * k), 0, 7); c.stroke(); }
      else { c.globalAlpha = 1 - k * k; c.font = '600 17px Bahnschrift, "Segoe UI", sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(2,12,16,.75)'; c.strokeText(f.text!, f.x, f.y); c.fillStyle = f.color; c.fillText(f.text!, f.x, f.y); }
    } c.globalAlpha = 1; this.fx = this.fx.filter((f) => f.t < f.max); if (this.fx.length > 500) this.fx.splice(0, this.fx.length - 500);
  }
  /** What your eyes cannot reach. */
  murk(s: Sim, T: { murk: number }, W: number, H: number, dt: number) {
    const k = 8, d = this.dark, w = Math.ceil(W / k), h = Math.ceil(H / k); if (d.width !== w || d.height !== h) { d.width = w; d.height = h; } const g = d.getContext('2d')!;
    const deep = clamp((this.cam.y - TOP) / (FLOOR - TOP), 0, 1); this.sightNow += (s.me.st.sight * (1 - T.murk * 0.3) - this.sightNow) * min(1, dt * 1.5); const eyes = s.me.st.sight > 300, r = this.sightNow * this.z / k;
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.fillStyle = `rgba(2,12,17,${eyes ? 0.8 + 0.08 * deep : 0.93})`; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out';
    const hole = (x: number, y: number, R: number, a: number) => { const p = this.toScreen(x, y), q = g.createRadialGradient(p.x / k, p.y / k, R * 0.2, p.x / k, p.y / k, R); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(0.55, `rgba(0,0,0,${a * 0.86})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(p.x / k, p.y / k, R, 0, 7); g.fill(); };
    const m = s.me.spine[1]; hole(m.x, m.y, r * 1.18, 1); if (s.mate) hole(s.mate.x, s.mate.y, 200 * this.z / k, 0.8); for (const f of s.food) if (f.kind === 'part') hole(f.x, f.y, 110 * this.z / k, 0.9); if (s.me.shockT > 0) hole(m.x, m.y, 900 * this.z / k, 1);
    const c = this.c; c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(d, 0, 0, w * k, h * k);
  }
}
function drawFixed(c: C2, n: Npc) { const id = n.b.id, w = pic('w_' + id), an = ANIMS[id], len = n.len, H = len * RATIO[id], y = FLOOR + 8 - H; if (!w || !an) return; const f = floor((n.phase / an.secs * 12) % 12), fw = w.naturalWidth / 4, fh = w.naturalHeight / 3; n.y = FLOOR - H * 0.5; c.drawImage(w, (f % 4) * fw, floor(f / 4) * fh, fw, fh, n.x - len / 2 + an.l * len, y + an.t * H, an.w * len, an.h * H); }
function zig(c: C2, x: number, y: number, r: number) { c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 4; i++) c.lineTo(x + (random() - 0.5) * r, y + (random() - 0.5) * r); c.stroke(); }
function puff(color: string, v = 0) { return make('puff' + color + v, 96, 96, (c) => { for (let i = 0; i < 16; i++) { const a = hash(i * 3 + v * 50) * 6.28, d = hash(i * 7 + v * 50) * 27, r = 9 + hash(i * 5 + v * 50) * 15, x = 48 + cos(a) * d, y = 48 + sin(a) * d, g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, color + '70'); g.addColorStop(1, color + '00'); c.fillStyle = g; c.fillRect(0, 0, 96, 96); } }); }
const SAND: Record<string, string> = { garden: '#9a7a40', mud: '#a07f48', china: '#c8a860', greenland: '#7a8696', emu: '#d8bc82', burgess: '#5a6a7c', marble: '#6a7670', last: '#b98552' };
function mix(a: string, b: string, k: number, dark: number) { const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round((v + (y[i] - v) * k) * dark)).join()})`; }
/** A torn piece of a painted animal. */
function chunk(id: string, slice: number, v: number) { const i = pic('a_' + id), w = pic('w_' + id), an = ANIMS[id]; if (!i && !w) return null; const W = i ? i.naturalWidth : w!.naturalWidth / 4, H = i ? i.naturalHeight : w!.naturalHeight / 3, sz = min(W * 0.2, 110), hh = min(H, sz * 1.5); if (!an) return null;
  return make('chunk' + id + floor(slice * 8) + v + !!i, sz, hh, (c) => { c.beginPath(); for (let k = 0; k < 11; k++) { const a = k / 11 * 6.28, r = 0.36 + 0.14 * hash(k * 5 + v * 31 + slice * 90); c.lineTo(sz / 2 + cos(a) * sz * r, hh / 2 + sin(a) * hh * r); } c.closePath(); c.save(); c.clip(); c.drawImage((i ?? w)!, min(W - sz, slice * W * 0.95), (H - hh) / 2, sz, hh, 0, 0, sz, hh); c.restore(); c.globalCompositeOperation = 'source-atop'; c.strokeStyle = 'rgba(190,50,60,.75)'; c.lineWidth = sz * 0.09; c.stroke(); }); }
function blob(k: string) { return make('blob' + k, 72, 72, (c) => {
  const seed = k.charCodeAt(k.length - 1); c.translate(36, 36);
  if (k.startsWith('algae')) { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + hash(i + seed), r = 11 + 10 * hash(i * 3 + seed), x = cos(a) * r, y = sin(a) * r, q = 6 + 5 * hash(i * 7 + seed), g = c.createRadialGradient(x - q * 0.3, y - q * 0.4, 1, x, y, q); g.addColorStop(0, '#e0f59a'); g.addColorStop(0.5, '#7fb53c'); g.addColorStop(1, '#2d5416'); c.fillStyle = g; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); } }
  else if (k.startsWith('plank')) { c.strokeStyle = '#f2e6b4'; c.lineWidth = 2; const n = 6 + seed % 4; for (let i = 0; i < n; i++) { const a = i / n * 6.28; c.beginPath(); c.moveTo(0, 0); c.lineTo(cos(a) * 27, sin(a) * 27); c.stroke(); } const g = c.createRadialGradient(-5, -5, 1, 0, 0, 15); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.6, '#d8b95a'); g.addColorStop(1, '#7a5a1c'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 14, 0, 7); c.fill(); }
  else if (k.startsWith('meat')) { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, x = cos(a) * 10, y = sin(a) * 9, q = 10 + 7 * hash(i + seed), g = c.createRadialGradient(x - 3, y - 4, 1, x, y, q); g.addColorStop(0, '#f2b0a0'); g.addColorStop(0.6, '#b4483f'); g.addColorStop(1, '#5c1a1c'); c.fillStyle = g; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); } }
  else { const g = c.createLinearGradient(0, -20, 0, 26); g.addColorStop(0, '#b5cf62'); g.addColorStop(0.35, '#6d8a34'); g.addColorStop(1, '#3a3218'); c.fillStyle = g; c.beginPath(); c.moveTo(-36, 24); for (let x = -36; x <= 36; x += 6) c.lineTo(x, -8 - 14 * hash(x) * cos(x / 24)); c.lineTo(36, 24); c.fill(); } }); }
/** A part by itself: a pickup in the water, a card in the editor. */
export function icon(c: C2, k: PartKey, size: number, time = 0) {
  c.save(); const s: Record<PartKey, [number, number, number]> = { rasp: [3.2, 0, -0.12], comb: [2.5, -0.42, -0.3], grasp: [2.9, -0.38, -0.36], cone: [4.6, 0, 0.1], probo: [2.8, -0.4, 0], eye: [4.4, 0, 0.36], feeler: [2.3, -0.4, 0.3], tail: [2.8, 0.32, 0], flaps: [1.9, 0, -0.1], siphon: [3.6, 0.3, 0.2], gill: [3.8, 0.28, 0.3], spine: [3.4, 0.02, 0.4], plate: [2.9, 0, 0.1], venom: [4.2, 0, 0.1], shock: [3.8, 0, -0.12] };
  const [f, x, y] = s[k]; c.translate(x * size, y * size); drawPart(c, { k, s: 0.5, side: k === 'flaps' ? 1 : -1, rot: 0, size: 1 }, size * f, '#d9c3a4', { phase: time, bite: 0, charge: 1 }); c.restore();
}
export const partName = (k: PartKey) => PART[k].name;
export type { Beast };
