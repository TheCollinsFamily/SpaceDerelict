/** The pictures of the terrors (rules: terror.ts). Three layers: behind the water's animals, among them, and the dark laid over all. */
import { pic } from './draw';
import { eyes, GRACE, LONG, mouthOf, out, Terror, WIDE } from './terror';
import { clamp, FLOOR, TOP } from './sim';

const { abs, max, min, sin, PI } = Math, AGE = 8;
export const DREAD = ['t_pass', 't_chase', 't_chase2', 't_arms', 't_arms2', 't_maw', 't_face'];
interface View { c: CanvasRenderingContext2D; z: number; now: number; L: number; R: number; U: number; D: number; tier: number }
/** 0 to 1: how far the dark of it has come down, and lifts again. */
export const gloom = (q: Terror) => clamp(q.t / 2.4, 0, 1) * (q.w === 'go' ? clamp(1 - q.wt / 1.5, 0, 1) : 1);

/** What stands in the far dark and looks. Screen units. */
export function far(c: CanvasRenderingContext2D, q: Terror, W: number, H: number, now: number) {
  const g = gloom(q); if (q.k !== 'stare') { c.save(); c.globalAlpha = 0.42 * g; c.fillStyle = '#020b12'; c.fillRect(0, 0, W, H); c.restore(); return; }
  c.save(); c.globalAlpha = 0.93 * g; c.fillStyle = '#01060b'; c.fillRect(0, 0, W, H); const i = pic('t_face'); if (!i) { c.restore(); return; }
  const o = eyes(q), lid = q.w === 'hit' ? clamp(o / 0.22, 0, 1) * (q.struck ? 1 : clamp((3 - o) / 0.2, 0, 1)) : 0, lunge = q.struck && q.w === 'hit' ? 1.22 : 1, w = W * (0.62 + 0.05 * q.n + 0.02 * min(6, q.t)) * lunge, h = w * i.naturalHeight / i.naturalWidth, x = W / 2 + sin(now * 0.4) * W * 0.012, y = H * 0.43 + sin(now * 0.7) * H * 0.012;
  c.globalAlpha = g * clamp((q.t - 1.2) / 2, 0, 1) * (0.2 + 0.5 * lid); c.drawImage(i, x - w / 2, y - h / 2, w, h);
  for (const u of [0.163, 0.852]) {
    const ex = x + (u - 0.5) * w, ey = y + (0.142 - 0.5) * h, r = w * 0.082; c.globalCompositeOperation = 'source-over';
    if (lid < 1) { c.globalAlpha = g * clamp((q.t - 1.2) / 2, 0, 1); c.fillStyle = '#05090c'; c.beginPath(); c.ellipse(ex, ey, r * 1.02, r * (1.02 - lid), 0, 0, 7); c.fill(); }
    if (lid > 0) { c.globalCompositeOperation = 'lighter'; const a = c.createRadialGradient(ex, ey, r * 0.1, ex, ey, r * 3.4), hot = q.struck ? '255,70,30' : '255,176,60'; a.addColorStop(0, `rgba(${hot},${0.75 * lid})`); a.addColorStop(0.3, `rgba(${hot},${0.34 * lid})`); a.addColorStop(1, `rgba(${hot},0)`); c.globalAlpha = g; c.fillStyle = a; c.beginPath(); c.arc(ex, ey, r * 3.4, 0, 7); c.fill(); }
  }
  // Its look falls across the water.
  if (lid > 0) { c.globalCompositeOperation = 'lighter'; const b = c.createRadialGradient(W / 2, H * 0.35, 0, W / 2, H * 0.55, H * 1.1); b.addColorStop(0, `rgba(190,120,40,${0.2 * lid})`); b.addColorStop(1, 'rgba(190,120,40,0)'); c.globalAlpha = g; c.fillStyle = b; c.fillRect(0, 0, W, H); }
  c.restore();
}

/** The trunk that runs on out of the picture: its last stretch, drawn again and again. */
function trunk(c: CanvasRenderingContext2D, i: HTMLImageElement, w: number, long: number, sway: number) {
  const W = i.naturalWidth, H = i.naturalHeight, h = w * H / W, s = 0.2, sh = h * s; c.drawImage(i, -w / 2, 0, w, h);
  for (let y = h - 2, k = 1; y < long; y += sh - 3, k++) c.drawImage(i, 0, H * (1 - s), W, H * s, -w / 2 + sin(k * 0.9 + sway) * 6, y, w, sh);
}
/** Among the animals. World units. */
export function near(v: View, q: Terror) {
  const { c, now } = v, old = v.tier >= AGE; c.save();
  if (q.k === 'pass') {
    const i = pic('t_pass'); if (i) { const h = LONG * i.naturalHeight / i.naturalWidth, n = 60, W = i.naturalWidth, H = i.naturalHeight, w = LONG / n; c.translate(q.x, q.y); c.scale(q.side, 1);
      // It swims: a slow wave runs back along it, strongest at the tail.
      for (let k = 0; k < n; k++) { const u = k / n, X = (u - 0.5) * LONG, wx = q.x + X * q.side; if (wx < v.L - w || wx > v.R + w) continue; const dy = sin(now * 1.5 + u * 5) * 60 * (1 - u) ** 1.4; c.drawImage(i, u * W, 0, W / n + 1.5, H, X, -h / 2 + dy, w + 1.6, h); }
      const m = mouthOf(q), mx = (m.x - q.x) * q.side, my = m.y - q.y; c.lineWidth = 3; c.lineCap = 'round'; for (let k = 0; k < 34; k++) { const a = k * 2.4, p = (now * 0.8 + k * 0.137) % 1, r = 780 * (1 - p) + 120; c.globalAlpha = 0.5 * p * (1 - p) * 2.4; c.strokeStyle = '#cfeaf0'; c.beginPath(); c.arc(mx, my, r, a + p * 1.2, a + p * 1.2 + 0.16 + 0.2 * p); c.stroke(); } }
  } else if (q.k === 'chase') {
    const i = pic(old ? 't_chase2' : 't_chase'), snap = 0.5 + 0.5 * sin(now * 7); if (i) { const w = 1500, h = w * i.naturalHeight / i.naturalWidth; c.translate(q.x, q.y); c.scale(q.side, 1); c.rotate(sin(now * 3.1) * 0.035); const u = old ? 0.78 : 0.66, n = 40; for (let k = 0; k < n; k++) { const f = k / n; c.globalAlpha = old ? 1 : clamp(f * 5, 0, 1); const open = 1 + (f > u ? 0.1 * snap : 0), dy = sin(now * 5 + f * 4) * 34 * (1 - f); c.drawImage(i, f * i.naturalWidth, 0, i.naturalWidth / n + 1.5, i.naturalHeight, (f - u) * w, -h / 2 * open + dy, w / n + 1.6, h * open); }
      c.globalAlpha = 0.35; c.strokeStyle = '#d8f0f4'; c.lineWidth = 3; for (let k = 0; k < 16; k++) { const p = (now * 1.6 + k * 0.31) % 1, y = (k / 16 - 0.5) * h * 1.2; c.globalAlpha = 0.3 * (1 - p); c.beginPath(); c.moveTo(-p * w, y); c.lineTo(-p * w - 190, y * 1.05); c.stroke(); } }
  } else if (q.k === 'maw' || q.k === 'arms') {
    const up = q.k === 'maw', wide = WIDE[q.k], o = out(q), edge = up ? FLOOR : TOP;
    if (q.w === 'warn') { const p = clamp(q.wt / 1.55, 0, 1), fixed = q.wt > 0.6, g = c.createLinearGradient(0, up ? FLOOR : q.y - 900, 0, up ? q.y : q.y + 60), col = up ? '214,150,80' : '4,10,16';
      g.addColorStop(0, `rgba(${col},${(up ? 0.62 : 0.86) * p})`); g.addColorStop(1, `rgba(${col},${(up ? 0.1 : 0.5) * p})`); c.fillStyle = g; const y0 = up ? q.y : TOP, hh = up ? FLOOR - q.y : q.y - TOP; c.fillRect(q.x - wide, y0, wide * 2, hh);
      if (fixed) { c.strokeStyle = `rgba(255,120,80,${0.5 + 0.4 * sin(now * 26)})`; c.lineWidth = 4; c.setLineDash([26, 18]); c.beginPath(); for (const s of [-1, 1]) { c.moveTo(q.x + s * wide, up ? FLOOR : TOP); c.lineTo(q.x + s * wide, q.y); } c.stroke(); c.setLineDash([]); }
      if (up) for (let k = 0; k < 46; k++) { const u = (k * 0.618) % 1, r = (now * (1.4 + u) + k * 0.23) % 1; c.globalAlpha = p * (1 - r) * 0.9; c.fillStyle = k % 3 ? '#c9a872' : '#8f7248'; c.beginPath(); c.arc(q.x + (u - 0.5) * wide * 2.3, FLOOR + 6 - sin(r * PI) * 150 * p * (0.4 + u), 4 + 8 * u, 0, 7); c.fill(); } }
    else if (o > 0) { const i = pic(up ? 't_maw' : old ? 't_arms2' : 't_arms'); if (i) { const w = wide * 2.75, end = edge + (q.y - edge) * o, long = abs(end - edge) + 500; c.beginPath(); c.rect(q.x - 900, up ? TOP - 400 : TOP - 500, 1800, FLOOR - TOP + (up ? 430 : 900)); c.clip(); c.translate(q.x, end); const sway = now * 2; if (up) { c.translate(0, -w * 0.12); trunk(c, i, w, long, sway); } else { c.scale(1, -1); flip(c, i, w, long); } } }
  }
  c.restore();
}
/** Arms from above: the picture hangs down, so its thick end is the one that runs on. */
function flip(c: CanvasRenderingContext2D, i: HTMLImageElement, w: number, long: number) { const W = i.naturalWidth, H = i.naturalHeight, h = w * H / W, s = 0.16, sh = h * s; c.scale(1, -1); c.drawImage(i, -w / 2, -h, w, h); for (let y = h - 2; y < long; y += sh - 3) c.drawImage(i, 0, 0, W, H * s, -w / 2, -y - sh + 3, w, sh); }

/** Where the thing can be made out, whatever your eyes are worth: x, y, radius, in world units. */
export const seen = (q: Terror): [number, number, number, number][] => {
  if (q.k === 'pass') { const m = mouthOf(q); return [[m.x + q.side * 350, m.y - 80, 900, 0.8], [q.x - q.side * 300, q.y, 1000, 0.62], [q.x - q.side * 1000, q.y, 800, 0.5]]; }
  if (q.k === 'chase') return [[q.x, q.y, 720, 0.85]]; if (q.k === 'stare') return []; if (q.w === 'warn' || out(q) > 0) return q.k === 'maw' ? [[q.x, FLOOR - 60, 620, 0.85], [q.x, q.y, 520, 0.85]] : [[q.x, q.y - 380, 620, 0.8], [q.x, q.y, 520, 0.85]]; return [];
};
/** The edges close in. Screen units. */
export function close(c: CanvasRenderingContext2D, q: Terror, W: number, H: number, now: number) {
  const g = gloom(q), beat = q.k === 'stare' && q.w === 'hit' && q.wt > GRACE ? 0.12 * max(0, sin(now * 9)) : 0; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); const v = c.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.95); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,3,6,${(0.72 + beat) * g})`); c.fillStyle = v; c.fillRect(0, 0, W, H); c.restore();
}
