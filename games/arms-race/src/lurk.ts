/**
 * Round 142 (Collins, Dec 26 2026, among his Cambrian notes: "so far all threats are sort of samey ... what about large meat eating things tied to the
 * bottom and underground worms"): two hunters of the sea floor, each with a warning a player can read and a way out.
 *   snapstalk: a made-up animal (speculative: no fossil like it is known; sea anemones and stalked hunters do this today). Rooted in the floor, a
 *              tall stalk with a hooked crown. Something swims into its reach (the faint ring) and it REARS BACK, its hooks glowing red (the warning,
 *              REAR s), then strikes the spot you were in when it reared. Out of the ring, or a dash, and it misses; caught, it holds you and drags you down until you dash free.
 *   ottoia:    the real priapulid worm, an ambush hunter from under the mud. While you swim near the floor it tunnels after you: a line of mud puffs
 *              (the trail) follows you. Under you, the mud BULGES and cracks (the warning, RISE s); then its spiny throat bursts up. Swim up or aside.
 *              A worm that missed hangs out of its hole a moment: bite it then, and it leaves meat (high risk, high reward).
 * Rules in lurkTick (Sim calls it each step, outside forks); pictures in drawLurk (world space, beside the organs).
 */
import type { Sim } from './sim';
import { drawBeast, pic } from './draw';

export const SNAP = { reach: 2.4, rear: 0.75, strike: 0.22, hold: 1.4, cool: 2.6, dmg: 1.0, pull: 260, hit: 0.55 };
export const WORM = { near: 520, depth: 380, speed: 150, rise: 1.2, up: 0.55, hang: 1.6, cool: 6, dmg: 1.2, reach: 1.25, w: 0.3 };
export type LurkK = 'snap' | 'worm';
export interface Lurker { k: LurkK; id: number; x: number; y: number; len: number; st: 'idle' | 'rear' | 'strike' | 'hold' | 'cool' | 'hidden' | 'rise' | 'up' | 'hang' | 'sink'; t: number; ax: number; ay: number; told: boolean; hp: number; trail: { x: number; t: number }[] }
const { hypot, atan2, cos, sin, max, min, PI, abs } = Math, /* round 143: read live, for a run's seed (seed.ts) */ random = () => Math.random();
let ids = 1;

/** One of each near you on the floor, put out of sight ahead or behind (a sea with no floor to stand on keeps none). */
function keep(s: Sim, L: Lurker[], floor: number) {
  const me = s.me, far = (o: Lurker) => abs(o.x - me.x) > 2600;
  for (let i = L.length - 1; i >= 0; i--) if (far(L[i]) || L[i].hp <= 0) L.splice(i, 1);
  for (const k of ['snap', 'worm'] as const) if (!L.some((o) => o.k === k)) {
    const side = random() < 0.5 ? -1 : 1, x = me.x + side * (1100 + random() * 900), len = k === 'snap' ? 150 + random() * 60 : 120 + random() * 40;
    L.push({ k, id: ids++, x, y: floor, len, st: k === 'snap' ? 'idle' : 'hidden', t: 0, ax: x, ay: floor, told: false, hp: 3, trail: [] });
  }
}

export function lurkTick(s: Sim, L: Lurker[], dt: number, floor: number) {
  keep(s, L, floor); const me = s.me; if (!me.alive || s.deadT > 0) return; const h = me.spine[0];
  /* Jan 1 2027 (a newcomer run in real time: three lives in 22 s in the Substrate War, two to an Ottoia, because round 137's clearing after a take-over calmed sim.npcs and never the floor): while the sea keeps its hunters off a young that took over, the floor starts no attack either */ const calm = s.time < s.clearTo;
  for (const o of L) { o.t += dt;
    if (o.k === 'snap') { const R = o.len * SNAP.reach, top = { x: o.x, y: o.y - o.len }, d = hypot(h.x - top.x, h.y - top.y);
      if (o.st === 'idle' && d < R && s.time > 3 && !calm) { o.st = 'rear'; o.t = 0; o.ax = h.x; o.ay = h.y; /* it aims where you are as it warns: the rear-back and the strike are your time to leave that spot */ s.evs.push({ k: 'lurk', what: 'snap', on: 'warn', x: top.x, y: top.y }); }
      else if (o.st === 'rear' && o.t >= SNAP.rear) { o.st = 'strike'; o.t = 0; }
      else if (o.st === 'strike' && o.t >= SNAP.strike) { const hit = hypot(h.x - o.ax, h.y - o.ay) < me.len * SNAP.hit && hypot(o.ax - top.x, o.ay - top.y) < R * 1.1;
        if (hit) { o.st = 'hold'; o.t = 0; s.hurt(me, SNAP.dmg, 'Snapstalk', o.ax, o.ay, true); s.evs.push({ k: 'lurk', what: 'snap', on: 'hit', x: o.ax, y: o.ay }); }
        else { o.st = 'cool'; o.t = 0; s.evs.push({ k: 'lurk', what: 'snap', on: 'miss', x: o.ax, y: o.ay }); } }
      else if (o.st === 'hold') { const a = atan2(top.y - h.y, top.x - h.x); me.vx = me.vx * 0.85 + cos(a) * SNAP.pull * 0.15; me.vy = me.vy * 0.85 + sin(a) * SNAP.pull * 0.15; o.ax = h.x; o.ay = h.y;
        if (me.dashT > 0 || o.t >= SNAP.hold) { o.st = 'cool'; o.t = 0; me.vx -= cos(a) * 300; me.vy -= sin(a) * 300; s.evs.push({ k: 'lurk', what: 'snap', on: 'free', x: h.x, y: h.y }); } }
      else if (o.st === 'cool' && o.t >= SNAP.cool) { o.st = 'idle'; o.t = 0; }
      continue; }
    /* the worm */ const near = abs(h.x - o.x) < WORM.near * 2.5 && h.y > o.y - WORM.depth - 200;
    if (o.st === 'hidden') { if (near && s.time > 3 && !calm) { const dx = h.x - o.x; o.x += Math.sign(dx) * min(abs(dx), WORM.speed * dt); if (random() < dt * 6) o.trail.push({ x: o.x, t: 0 });
        if (abs(dx) < 30 && h.y > o.y - WORM.depth) { o.st = 'rise'; o.t = 0; s.evs.push({ k: 'lurk', what: 'worm', on: 'warn', x: o.x, y: o.y }); } } }
    else if (o.st === 'rise' && o.t >= WORM.rise) { o.st = 'up'; o.t = 0; const top = o.y - o.len * WORM.reach;
      const hit = abs(h.x - o.x) < o.len * WORM.w + me.len * 0.2 && h.y > top - me.len * 0.2; if (hit) { s.hurt(me, WORM.dmg, 'Ottoia', o.x, h.y, true); me.vy += 220; s.evs.push({ k: 'lurk', what: 'worm', on: 'hit', x: o.x, y: h.y }); o.told = true; }
      else s.evs.push({ k: 'lurk', what: 'worm', on: 'miss', x: o.x, y: top }); }
    else if (o.st === 'up' && o.t >= WORM.up) { o.st = o.told ? 'sink' : 'hang'; o.t = 0; o.told = false; }
    else if (o.st === 'hang') { /* out of its hole, spent: its throat is soft; touch it with your mouth */ const top = o.y - o.len * 0.7; if (hypot(h.x - o.x, h.y - top) < me.len * 0.35 + o.len * 0.25 && o.t > 0.15) { o.hp--; for (let i = 0; i < 4; i++) s.addFood('meat', o.x + (i - 1.5) * 30, top + random() * 40, { vy: -10, life: 40, val: 3, r: 18 }); s.evs.push({ k: 'lurk', what: 'worm', on: 'bitten', x: o.x, y: top }); o.st = 'sink'; o.t = 0; }
      else if (o.t >= WORM.hang) { o.st = 'sink'; o.t = 0; } }
    else if (o.st === 'sink' && o.t >= 0.5) { o.st = 'cool'; o.t = 0; }
    else if (o.st === 'cool' && o.t >= WORM.cool) { o.st = 'hidden'; o.t = 0; }
    for (const p of o.trail) p.t += dt; o.trail = o.trail.filter((p) => p.t < 1.6);
  }
}

type C2 = CanvasRenderingContext2D;
/** Round 143: the floor hunters painted (tools/art/round143.cjs: x_snapstalk, x_snapcrown, x_heave), after the stand-in called round 142's
 *  vector drawing "a flat salmon stick with red line-hooks" and "a plain brown dome". The stalk picture is bent along the stalk's curve slice by
 *  slice; the crown is turned to where it aims, squeezed shut as it rears and fanned open on the strike, burning red while it warns; the mound
 *  grows and shakes as the worm comes up, and stays broken round the hole while it is out. Until the pictures are in, the old drawing stands in. */
/** Round 179b (the stand-in, of r179-take-7-end-phone.jpg: a tube-mouthed worm across your animal and a stalked animal fanned out behind it, passed as
 *  "your animal alone" because neither is in sim.npcs): the world box a floor hunter takes up as drawLurk draws it, or null while it shows nothing
 *  above the mud (a worm hidden, or only its mound rising). */
export function lurkBox(o: Lurker): { x0: number; y0: number; x1: number; y1: number } | null {
  if (o.k === 'snap') { const reach = o.st === 'strike' || o.st === 'hold', up = o.y - o.len * 1.4; return { x0: Math.min(o.x - o.len * 0.6, reach ? o.ax : Infinity), y0: Math.min(up, reach ? o.ay : Infinity), x1: Math.max(o.x + o.len * 0.6, reach ? o.ax : -Infinity), y1: o.y }; }
  if (o.st === 'hidden' || o.st === 'rise') return null;
  return { x0: o.x - o.len * 0.5, y0: o.y - o.len * (WORM.reach + 1), x1: o.x + o.len * 0.5, y1: o.y };
}
export function drawLurk(c: C2, s: Sim, L: Lurker[], now: number) {
  const stalk = pic('x_snapstalk'), crown = pic('x_snapcrown'), heave = pic('x_heave'); if (!stalk || !crown || !heave) { drawFlat(c, s, L, now); return; }
  const me = s.me, h = me.spine[0];
  for (const o of L) { c.save();
    if (o.k === 'snap') { const R = o.len * SNAP.reach, rear = o.st === 'rear' ? min(1, o.t / SNAP.rear) : 0, strike = o.st === 'strike' ? min(1, o.t / SNAP.strike) : 0, holding = o.st === 'hold', glow = max(rear, strike, holding ? 1 : 0);
      const near = hypot(h.x - o.x, h.y - (o.y - o.len)) < R * 1.6;
      if (near && o.st !== 'cool') { c.strokeStyle = rear > 0 ? `rgba(255,90,70,${0.35 + 0.4 * rear})` : 'rgba(255,220,180,.18)'; c.lineWidth = 3; c.setLineDash([16, 12]); c.beginPath(); c.arc(o.x, o.y - o.len, R, PI, 2 * PI); c.stroke(); c.setLineDash([]); }
      const sway = sin(now * 0.9 + o.id) * 0.06; let cx = o.x + sin(sway) * o.len, cy = o.y - o.len * cos(sway);
      if (rear > 0) { const back = atan2(h.y - (o.y - o.len), h.x - o.x) + PI; cx = o.x + cos(back) * o.len * 0.25 * rear + sin(sway) * o.len * (1 - 0.3 * rear); cy = o.y - o.len * (1 - 0.2 * rear); }
      if (strike > 0 || holding) { const k = holding ? 1 : strike; cx = o.x + (o.ax - o.x) * k + sin(sway) * o.len * (1 - k); cy = (o.y - o.len) + (o.ay - (o.y - o.len)) * k; }
      /* the stalk: a quadratic from the holdfast to the crown, the picture laid along it in slices */
      const mx = o.x + (cx - o.x) * 0.2 + sway * 40, my = o.y - o.len * 0.45, at = (t: number) => ({ x: (1 - t) * (1 - t) * o.x + 2 * (1 - t) * t * mx + t * t * cx, y: (1 - t) * (1 - t) * (o.y + 8) + 2 * (1 - t) * t * my + t * t * cy });
      const n = 18, Wd = o.len * 0.42, sh = stalk.naturalHeight / n; let len = 0; for (let i = 0; i < n; i++) { const a = at(i / n), b = at((i + 1) / n); len += hypot(b.x - a.x, b.y - a.y); }
      for (let i = 0; i < n; i++) { const a = at(1 - i / n), b = at(1 - (i + 1) / n), ang = atan2(b.y - a.y, b.x - a.x) - PI / 2; c.save(); c.translate(a.x, a.y); c.rotate(ang); c.drawImage(stalk, 0, i * sh, stalk.naturalWidth, sh + 1, -Wd / 2, 0, Wd, len / n + 1.5); c.restore(); }
      /* the crown */ const aim = atan2(o.ay - (o.y - o.len), o.ax - o.x), facing = strike > 0 || holding ? aim + PI / 2 : sway * 1.5, open = 0.35 + 0.65 * max(strike, holding ? 1 : 0) - 0.25 * rear, S = o.len * 0.78;
      c.translate(cx, cy); c.rotate(facing); if (glow > 0.15) c.filter = `saturate(${1 + glow}) brightness(${1 + 0.3 * glow}) drop-shadow(0 0 ${10 + 14 * glow}px rgba(255,50,30,${0.9 * glow}))`;
      c.scale(0.7 + 0.5 * open + 0.03 * sin(now * 2 + o.id), 1 - 0.12 * rear); c.drawImage(crown, -S / 2, -S * 0.86, S, S); c.filter = 'none';
      c.restore(); continue; }
    const gy = o.y - 24;
    for (const p of o.trail) { const k = 1 - p.t / 1.6; c.fillStyle = `rgba(150,120,80,${0.5 * k})`; c.beginPath(); c.ellipse(p.x, gy - 4 - p.t * 14, 14 + p.t * 16, 7 + p.t * 6, 0, 0, 2 * PI); c.fill(); }
    const mound = (k: number, shake: number) => { const w = o.len * (1.1 + 0.9 * k), hh = w * heave.naturalHeight / heave.naturalWidth * (0.45 + 0.75 * k); c.drawImage(heave, o.x - w / 2 + shake, gy + 10 - hh, w, hh); };
    if (o.st === 'hidden') { c.restore(); continue; }
    if (o.st === 'rise') { const k = min(1, o.t / WORM.rise); mound(k, sin(now * 40) * 4 * k); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI + PI, r = (o.len * 0.3 + 40 * k) * (0.6 + 0.4 * sin(now * 7 + i)); c.fillStyle = 'rgba(170,140,95,.55)'; c.beginPath(); c.arc(o.x + cos(a) * r, gy - 16 * k + sin(a) * r * 0.7 * k, 4 + 4 * k, 0, 2 * PI); c.fill(); } c.restore(); continue; }
    const out = o.st === 'up' ? min(1, o.t / 0.12) : o.st === 'hang' ? 0.72 : o.st === 'sink' ? max(0, 0.72 * (1 - o.t / 0.5)) : 0; if (out <= 0 && o.st !== 'sink') { c.restore(); continue; }
    const H = o.len * WORM.reach * out; c.save(); c.beginPath(); c.rect(o.x - o.len, gy - H - o.len, o.len * 2, H + o.len); c.clip(); c.translate(o.x, gy - H + o.len * 0.5); c.rotate(-PI / 2); drawBeast(c, 'ottoia', 0, 0, o.len, now, o.st === 'up'); c.restore();
    mound(0.35, 0); /* the broken mound round its hole, in front of the worm's root */
    if (o.st === 'up') { c.strokeStyle = 'rgba(255,230,200,.7)'; c.lineWidth = 4; for (let i = 0; i < 6; i++) { const a = -PI / 2 + (i - 2.5) * 0.35; c.beginPath(); c.moveTo(o.x + cos(a) * 20, gy - H + sin(a) * 20); c.lineTo(o.x + cos(a) * 60, gy - H + sin(a) * 60); c.stroke(); } }
    if (o.st === 'hang') { const p = 0.6 + 0.4 * sin(now * 9); c.strokeStyle = `rgba(255,220,110,${0.8 * p})`; c.lineWidth = 4; c.beginPath(); c.arc(o.x, o.y - o.len * 0.7, o.len * 0.3, 0, 2 * PI); c.stroke(); }
    c.restore(); }
}

function drawFlat(c: C2, s: Sim, L: Lurker[], now: number) {
  const me = s.me, h = me.spine[0];
  for (const o of L) { c.save();
    if (o.k === 'snap') { const R = o.len * SNAP.reach, rear = o.st === 'rear' ? min(1, o.t / SNAP.rear) : 0, strike = o.st === 'strike' ? min(1, o.t / SNAP.strike) : 0, holding = o.st === 'hold';
      const near = hypot(h.x - o.x, h.y - (o.y - o.len)) < R * 1.6;
      /* its reach: a faint ring while you are near it, red as it rears */ if (near && o.st !== 'cool') { c.strokeStyle = rear > 0 ? `rgba(255,90,70,${0.35 + 0.4 * rear})` : 'rgba(255,220,180,.18)'; c.lineWidth = 3; c.setLineDash([16, 12]); c.beginPath(); c.arc(o.x, o.y - o.len, R, PI, 2 * PI); c.stroke(); c.setLineDash([]); }
      /* the stalk: from its holdfast up to the crown; it leans away as it rears, and whips to where it strikes */
      const sway = sin(now * 0.9 + o.id) * 0.06, tx = o.ax, ty = o.ay, aim = atan2(ty - (o.y - o.len), tx - o.x); let cx = o.x + sin(sway) * o.len, cy = o.y - o.len * cos(sway);
      if (rear > 0) { const back = atan2(h.y - (o.y - o.len), h.x - o.x) + PI; cx = o.x + cos(back) * o.len * 0.25 * rear + sin(sway) * o.len * (1 - 0.3 * rear); cy = o.y - o.len * (1 - 0.2 * rear); }
      if (strike > 0 || holding) { const k = holding ? 1 : strike; cx = o.x + (tx - o.x) * k + sin(sway) * o.len * (1 - k); cy = (o.y - o.len) + (ty - (o.y - o.len)) * k; }
      const g = c.createLinearGradient(o.x, o.y, cx, cy); g.addColorStop(0, '#5b3a2e'); g.addColorStop(1, '#c9785a'); c.strokeStyle = g; c.lineCap = 'round';
      c.lineWidth = o.len * 0.11; c.beginPath(); c.moveTo(o.x, o.y + 6); c.quadraticCurveTo(o.x + (cx - o.x) * 0.2 + sway * 40, o.y - o.len * 0.45, cx, cy); c.stroke();
      c.fillStyle = '#4a2f24'; c.beginPath(); c.ellipse(o.x, o.y + 4, o.len * 0.16, o.len * 0.06, 0, 0, 2 * PI); c.fill();
      /* the crown: a bulb with a ring of hooked arms; red hot while it rears, folded open on the strike */ c.translate(cx, cy); const facing = strike > 0 || holding ? aim : -PI / 2 + sway; c.rotate(facing + PI / 2);
      const glow = max(rear, strike, holding ? 1 : 0); if (glow > 0) { const gg = c.createRadialGradient(0, 0, 4, 0, 0, o.len * 0.5); gg.addColorStop(0, `rgba(255,80,60,${0.55 * glow})`); gg.addColorStop(1, 'rgba(255,80,60,0)'); c.fillStyle = gg; c.beginPath(); c.arc(0, 0, o.len * 0.5, 0, 2 * PI); c.fill(); }
      const open = 0.35 + 0.65 * max(strike, holding ? 1 : 0) - 0.25 * rear; c.lineWidth = o.len * 0.035; for (let i = 0; i < 9; i++) { const a = -PI / 2 + (i - 4) * (0.22 + 0.16 * open) + sin(now * 2 + i) * 0.05, L2 = o.len * (0.38 + 0.08 * sin(now * 1.7 + i)); c.strokeStyle = glow > 0.2 ? `rgb(255,${150 - 80 * glow},${120 - 70 * glow})` : '#e8b49a'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(cos(a) * L2 * 0.6, sin(a) * L2 * 0.6 - 6, cos(a) * L2, sin(a) * L2); c.lineTo(cos(a + 0.35) * L2 * 0.85, sin(a + 0.35) * L2 * 0.85); c.stroke(); }
      const bg = c.createRadialGradient(-4, -4, 2, 0, 0, o.len * 0.16); bg.addColorStop(0, '#f0b08e'); bg.addColorStop(1, '#8a4a36'); c.fillStyle = bg; c.beginPath(); c.ellipse(0, o.len * 0.06, o.len * 0.13, o.len * 0.17, 0, 0, 2 * PI); c.fill();
      c.restore(); continue; }
    /* the worm: under the mud, a trail of puffs; the warning, the mud heaving and cracking; then its spiny throat out of the hole. Drawn at the sand's
     * top as it is seen (gy): the scene's front strip of sand covers the true floor line, and hid the heave there */
    const gy = o.y - 24;
    for (const p of o.trail) { const k = 1 - p.t / 1.6; c.fillStyle = `rgba(120,96,70,${0.5 * k})`; c.beginPath(); c.ellipse(p.x, gy - 6 - p.t * 14, 14 + p.t * 16, 7 + p.t * 6, 0, 0, 2 * PI); c.fill(); }
    if (o.st === 'hidden') { c.restore(); continue; }
    if (o.st === 'rise') { const k = min(1, o.t / WORM.rise), q = sin(now * 40) * 3 * k; c.fillStyle = `rgba(105,82,58,${0.6 + 0.3 * k})`; c.beginPath(); c.ellipse(o.x + q, gy + 4, o.len * (0.4 + 0.25 * k), 14 + 34 * k, 0, PI, 2 * PI); c.fill();
      c.strokeStyle = `rgba(40,28,18,${0.8 * k})`; c.lineWidth = 4; for (let i = 0; i < 5; i++) { const a = PI + 0.3 + i * 0.6; c.beginPath(); c.moveTo(o.x, gy - 10 - 20 * k); c.lineTo(o.x + cos(a) * o.len * 0.4 * k, gy - 4 + sin(a) * 26 * k); c.stroke(); }
      for (let i = 0; i < 6; i++) { const a = (i / 6) * PI + PI, r = (o.len * 0.2 + 30 * k) * (0.6 + 0.4 * sin(now * 7 + i)); c.fillStyle = 'rgba(140,112,80,.6)'; c.beginPath(); c.arc(o.x + cos(a) * r, gy - 12 + sin(a) * r * 0.6 * k, 4 + 3 * k, 0, 2 * PI); c.fill(); }
      c.restore(); continue; }
    const out = o.st === 'up' ? min(1, o.t / 0.12) : o.st === 'hang' ? 0.72 : o.st === 'sink' ? max(0, 0.72 * (1 - o.t / 0.5)) : 0; if (out <= 0) { c.restore(); continue; }
    c.fillStyle = 'rgba(70,52,36,.85)'; c.beginPath(); c.ellipse(o.x, gy + 2, o.len * 0.3, 12, 0, 0, 2 * PI); c.fill();
    const H = o.len * WORM.reach * out; c.save(); c.beginPath(); c.rect(o.x - o.len, gy - H - o.len, o.len * 2, H + o.len); c.clip(); c.translate(o.x, gy - H + o.len * 0.5); c.rotate(-PI / 2); drawBeast(c, 'ottoia', 0, 0, o.len, now, o.st === 'up'); c.restore();
    if (o.st === 'up') { c.strokeStyle = 'rgba(255,230,200,.7)'; c.lineWidth = 4; for (let i = 0; i < 6; i++) { const a = -PI / 2 + (i - 2.5) * 0.35; c.beginPath(); c.moveTo(o.x + cos(a) * 20, gy - H + sin(a) * 20); c.lineTo(o.x + cos(a) * 60, gy - H + sin(a) * 60); c.stroke(); } }
    if (o.st === 'hang') { const p = 0.6 + 0.4 * sin(now * 9); c.strokeStyle = `rgba(255,220,110,${0.8 * p})`; c.lineWidth = 4; c.beginPath(); c.arc(o.x, gy - o.len * 0.7, o.len * 0.3, 0, 2 * PI); c.stroke(); }
    c.restore(); }
}
