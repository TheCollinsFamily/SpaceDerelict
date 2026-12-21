/** Draws the deep past (deep.ts): a world of molecules and single cells, the rewind into it, and its own small HUD. */
import { Deep, DeepEv, INVENT, STAGES, Thing } from './deep';
import { ORIGINS } from './origins';
type C2 = CanvasRenderingContext2D;
const { cos, sin, PI, min, max, hypot, random, floor } = Math, TAU = PI * 2;
const LETTER = ['#ff7a7a', '#ffd96a', '#7ae4ff', '#9dff86'];
interface Fx { x: number; y: number; t: number; k: 'spark' | 'ring' | 'hurt' | 'dart'; c: string; r: number; to?: { x: number; y: number } }
const motes = Array.from({ length: 90 }, () => ({ x: random() * 3000, y: random() * 2000, z: 0.3 + random() * 0.9, r: 0.6 + random() * 1.6 }));
/** Life too far off to touch: dim shapes drifting behind the play, so the water is full. */
const far = Array.from({ length: 46 }, (_, i) => ({ x: random() * 4000, y: random() * 3000, z: 0.25 + random() * 0.35, a: random() * 7, k: i % 4, s: 0.6 + random() }));

/** How long a division is seen, in seconds (round 34). */
export const SPLIT = 2.2;
export class DeepView {
  /** What is being swallowed (pulled in and shrinking), and what is being digested inside you (little bubbles that fade). */
  gulps: { k: Thing; t: number }[] = []; vac: { a: number; d: number; r: number; t: number; c: string }[] = [];
  /** Seconds left of a division being seen (SPLIT long), and the daughters that did not carry on, swimming off. */
  dt0 = 0; split = 0; gone: { x: number; y: number; a: number; t: number; name: string; st: number; r: number }[] = [];
  leave(d: Deep, names: string[]) { names.forEach((name, i) => this.gone.push({ x: d.me.x, y: d.me.y, a: d.me.a + PI + (i ? 0.7 : -0.7), t: 0, name, st: d.stage, r: d.me.r })); }
  fx: Fx[] = []; cam = { x: 0, y: 0 }; z = 1; shake = 0; say = ''; sayT = 0; /** Seconds left of the move out from the film's last frame, where the cell fills the middle of the screen. */ intro = 0;
  constructor(readonly cv: HTMLCanvasElement, readonly c: C2) {}
  /** What happened in the cell's world, drawn. */
  hear(e: DeepEv) {
    switch (e.k) {
      case 'eat': this.gulps.push({ k: { id: -1, k: e.kind, x: e.x, y: e.y, vx: 0, vy: 0, a: random() * 7, r: e.r, hp: 1, t: 0, got: 0, stuck: false, c: e.c }, t: 0 }); for (let i = 0; i < 3; i++) this.fx.push({ x: e.x, y: e.y, t: 0, k: 'spark', c: e.kind === 'base' ? LETTER[floor(random() * 4)] : '#fff2c0', r: random() * TAU }); break;
      case 'hurt': this.fx.push({ x: e.x, y: e.y, t: 0, k: 'hurt', c: '#ff5050', r: 0 }); this.shake = 8; break;
      case 'steal': if (random() < 0.4) this.fx.push({ x: e.x, y: e.y, t: 0, k: 'spark', c: e.mine ? '#ffe680' : '#ff7a50', r: random() * TAU }); break;
      case 'dart': this.fx.push({ x: e.x, y: e.y, t: 0, k: 'dart', c: '#e8f0ff', r: 0, to: e.to }); break;
      case 'divide': this.fx.push({ x: this.cam.x, y: this.cam.y, t: 0, k: 'ring', c: '#bff6ff', r: 0 }); break;
    }
  }
  draw(d: Deep, dt: number) {
    this.dt0 = dt;
    const { c, cv } = this, W = cv.width, H = cv.height, me = d.me, st = d.stage, t = d.time; const play = H * (st ? 0.055 : 0.056) / max(12, me.r), close = H * 0.17 / me.r, k = this.intro > 0 ? (this.intro -= dt, max(0, this.intro) / 4) : 0, e = k * k * (3 - 2 * k); this.z = play + (close - play) * e; if (k > 0) { this.cam.x = me.x; this.cam.y = me.y; }
    this.cam.x += (me.x - this.cam.x) * min(1, dt * 5); this.cam.y += (me.y - this.cam.y) * min(1, dt * 5); this.shake = max(0, this.shake - dt * 30);
    // Water.
    const g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, hypot(W, H) * 0.6); if (st) { g.addColorStop(0, '#16505a'); g.addColorStop(1, '#03141c'); } else { g.addColorStop(0, '#11414a'); g.addColorStop(1, '#03111a'); } c.fillStyle = g; c.fillRect(0, 0, W, H);
    // Soft out-of-focus specks and light from above, as in the films.
    c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const m = motes[i], x = ((m.x * 1.3 - this.cam.x * 0.08) % (W + 300) + W + 300) % (W + 300) - 150, y = ((m.y - this.cam.y * 0.08 + t * 3) % (H + 300) + H + 300) % (H + 300) - 150, R = (18 + m.r * 22) * H / 900, bg = c.createRadialGradient(x, y, 0, x, y, R); bg.addColorStop(0, 'rgba(170,220,230,.10)'); bg.addColorStop(0.7, 'rgba(170,220,230,.05)'); bg.addColorStop(1, 'rgba(170,220,230,0)'); c.fillStyle = bg; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); } c.restore();
    { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const x = ((i * 613 - this.cam.x * 0.15) % (W + 400) + W + 400) % (W + 400) - 200; c.fillStyle = `rgba(150,230,220,${0.025 + 0.015 * sin(t * 0.4 + i)})`; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 140, 0); c.lineTo(x + 320, H); c.lineTo(x + 60, H); c.fill(); } c.restore(); }
    for (const f of far) { const k = this.z * f.z, x = ((f.x - this.cam.x * f.z + t * 4 * f.s) % (W + 200) + W + 200) % (W + 200) - 100, y = ((f.y - this.cam.y * f.z) % (H + 200) + H + 200) % (H + 200) - 100, R = (st ? 14 : 8) * f.s * k * 1.6; c.save(); c.translate(x, y); c.rotate(f.a + t * 0.05 * f.s); c.globalAlpha = 0.13; c.fillStyle = st ? '#9fd8c8' : '#a8d8e0'; c.strokeStyle = c.fillStyle; c.lineWidth = 1.5; c.beginPath(); if (f.k === 0) c.roundRect(-R * 1.3, -R * 0.5, R * 2.6, R, R * 0.5); else if (f.k === 1) c.arc(0, 0, R, 0, TAU); else if (f.k === 2) { c.ellipse(0, 0, R * 1.6, R, 0, 0, TAU); } else { for (let j = 0; j <= 12; j++) { const xx = -R * 1.5 + j * R * 0.25, yy = sin(j * 1.2 + t * 3) * R * 0.3; j ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); c.restore(); continue; } c.fill(); c.restore(); }
    for (const m of motes) { const x = ((m.x - this.cam.x * m.z * 0.5) % W + W) % W, y = ((m.y - this.cam.y * m.z * 0.5 + t * 6 * m.z) % H + H) % H; c.fillStyle = `rgba(190,240,230,${0.12 * m.z})`; c.beginPath(); c.arc(x, y, m.r * m.z * 1.5, 0, TAU); c.fill(); }
    c.save(); c.translate(W / 2 + (random() - 0.5) * this.shake, H / 2 + (random() - 0.5) * this.shake); c.scale(this.z, this.z); c.translate(-this.cam.x, -this.cam.y);
    // Warm water.
    for (const v of d.vents) { const p = 0.85 + 0.15 * sin(t * 2 + v.x), vg = c.createRadialGradient(v.x, v.y, 0, v.x, v.y, v.r * 1.25); vg.addColorStop(0, `rgba(255,150,70,${0.34 * p})`); vg.addColorStop(0.6, `rgba(220,90,40,${0.14 * p})`); vg.addColorStop(1, 'rgba(200,60,20,0)'); c.fillStyle = vg; c.beginPath(); c.arc(v.x, v.y, v.r * 1.25, 0, TAU); c.fill(); c.strokeStyle = `rgba(255,190,120,${0.18 * p})`; c.lineWidth = 2; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + t * 0.1, q = ((t * 30 + i * 40) % v.r); c.beginPath(); c.arc(v.x + cos(a) * q * 0.6, v.y - q, 3 + q * 0.03, 0, TAU); c.stroke(); } }
    for (const q of d.things) if (!q.stuck) this.thing(q, d);
    // Swallowed: pulled into you, shrinking, then a bubble inside where it is digested.
    this.gulps = this.gulps.filter((g) => { g.t += dt; const k = min(1, g.t / 0.32), q = g.k; if (k >= 1) { if (q.k !== 'base') this.vac.push({ a: random() * TAU, d: random() * 0.5, r: min(me.r * 0.28, q.r * 0.55), t: 0, c: q.k === 'alga' || q.k === 'blue' ? '120,210,120' : q.k === 'fat' ? '250,220,140' : '210,180,150' }); return false; } c.save(); c.globalAlpha = 1 - k * 0.5; const x = q.x + (me.x - q.x) * k * k, y = q.y + (me.y - q.y) * k * k; c.translate(x, y); c.scale(1 - k * 0.6, 1 - k * 0.6); c.translate(-q.x, -q.y); this.thing(q, d); c.restore(); return true; });
    this.gone = this.gone.filter((q) => (q.t += dt) < 3.2); for (const q of this.gone) { const k = q.t / 3.2, x = q.x + cos(q.a) * q.t * 70, y = q.y + sin(q.a) * q.t * 70; c.save(); c.globalAlpha = 0.75 * (1 - k); c.translate(x, y);
      if (q.st === 0) this.bubble(q.r * 0.9, d.time, '#ffc860', 0); else { c.fillStyle = 'rgba(160,215,220,.18)'; c.strokeStyle = 'rgba(215,245,250,.8)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, q.r * 0.9, 0, TAU); c.fill(); c.stroke(); c.fillStyle = 'rgba(150,120,200,.5)'; c.beginPath(); c.arc(0, 0, q.r * 0.28, 0, TAU); c.fill(); }
      c.font = `${Math.round(13 / this.z)}px Georgia, serif`; c.textAlign = 'center'; c.fillStyle = '#f0e4c8'; c.fillText(q.name, 0, q.r + 18 / this.z); c.restore(); }
    this.cell(d);
    this.vac = this.vac.filter((v) => (v.t += dt) < 3.2); for (const v of this.vac) { const k = v.t / 3.2, x = me.x + cos(v.a + t * 0.3) * v.d * me.r, y = me.y + sin(v.a + t * 0.3) * v.d * me.r; c.fillStyle = `rgba(${v.c},${0.55 * (1 - k)})`; c.strokeStyle = `rgba(230,250,255,${0.5 * (1 - k)})`; c.lineWidth = 1; c.beginPath(); c.arc(x, y, v.r * (1 - k * 0.7) + 1, 0, TAU); c.fill(); c.stroke(); }
    for (const q of d.things) if (q.stuck) this.thing(q, d);
    // Effects.
    this.fx = this.fx.filter((f) => (f.t += dt) < 0.8); c.save(); c.globalCompositeOperation = 'lighter';
    for (const f of this.fx) { const k = f.t / 0.8; c.globalAlpha = 1 - k; if (f.k === 'spark') { c.fillStyle = f.c; c.beginPath(); c.arc(f.x + cos(f.r) * k * 40, f.y + sin(f.r) * k * 40, 3 * (1 - k) + 1, 0, TAU); c.fill(); } else if (f.k === 'ring') { c.strokeStyle = f.c; c.lineWidth = 4; c.beginPath(); c.arc(me.x, me.y, me.r + k * 260, 0, TAU); c.stroke(); } else if (f.k === 'hurt') { c.strokeStyle = f.c; c.lineWidth = 6; c.beginPath(); c.arc(me.x, me.y, me.r + 6 + k * 30, 0, TAU); c.stroke(); } else if (f.k === 'dart' && f.to) { c.strokeStyle = f.c; c.lineWidth = 2; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x + (f.to.x - f.x) * min(1, k * 4), f.y + (f.to.y - f.y) * min(1, k * 4)); c.stroke(); } }
    c.restore(); c.restore();
    // The edge of what a cell can feel.
    const R = d.sight() * this.z, vg = c.createRadialGradient(W / 2, H / 2, R * 0.55, W / 2, H / 2, R * 1.35); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,4,6,.88)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
    if (d.has.has('sense')) this.sense(d);
    this.hud(d, dt);
  }
  /** A division, seen. Progress e runs 0 to 1 over SPLIT seconds. */
  dividing(d: Deep) {
    const c = this.c, r = d.me.r, k = 1 - this.split / SPLIT, e = k * k * (3 - 2 * k), t = d.time, pull = max(0, (e - 0.45) / 0.55), sep = pull * r * 1.05, w = 1 - 0.22 * pull;
    if (d.stage === 0) {
      // A bubble of fat grows long, its strand copied, and pinches in two: as fatty-acid bubbles do in the lab.
      c.save(); c.scale(1 + 0.5 * min(1, e / 0.45) * (1 - pull), 1 - 0.2 * min(1, e / 0.45) * (1 - pull)); if (pull <= 0) this.bubble(r, t, '#ffc860', d.me.got); c.restore();
      if (pull > 0) for (const s of [-1, 1]) { c.save(); c.translate(s * sep, 0); this.bubble(r * w, t, '#ffc860', 6); c.restore(); }
      return;
    }
    // Mitosis: the chromosomes line up in the middle, are pulled to the two ends along the spindle, the cell pinches, two nuclei form.
    c.fillStyle = 'rgba(160,215,220,.2)'; c.strokeStyle = 'rgba(215,245,250,.85)'; c.lineWidth = 2.4;
    if (pull <= 0) { c.beginPath(); c.ellipse(0, 0, r * (1 + 0.25 * e / 0.45), r * (1 - 0.1 * e / 0.45), 0, 0, TAU); c.fill(); c.stroke(); }
    else for (const s of [-1, 1]) { c.beginPath(); c.arc(s * sep, 0, r * w, 0, TAU); c.fill(); c.stroke(); }
    const lined = min(1, e / 0.3), apart = min(1, max(0, (e - 0.3) / 0.35)), pole = r * 0.62 + sep;
    c.strokeStyle = 'rgba(205,185,255,.35)'; c.lineWidth = 1; if (e > 0.2 && e < 0.85) for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(-pole, 0); c.quadraticCurveTo(0, i * r * 0.16, pole, 0); c.stroke(); }
    if (e < 0.8) { c.fillStyle = '#c8a0ff'; for (let i = 0; i < 4; i++) { const y = (i - 1.5) * r * 0.16 * lined + (1 - lined) * sin(i * 2.1) * r * 0.25, x = (1 - lined) * cos(i * 1.7) * r * 0.25; for (const s of [-1, 1]) { c.save(); c.translate(x + s * (apart * pole * 0.85 + 2), y); c.rotate(0.3 * (1 - apart)); c.fillRect(-r * 0.09, -r * 0.03, r * 0.18, r * 0.06); c.restore(); } } }
    else { c.fillStyle = 'rgba(150,120,200,.55)'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * sep, 0, r * 0.28 * min(1, (e - 0.8) / 0.2 + 0.4), 0, TAU); c.fill(); } }
  }
  sense(d: Deep) { const { c, cv } = this, me = d.me, food = d.things.filter((q) => (q.k === 'base' || q.k === 'fat' || q.k === 'bact' || q.k === 'alga') && !d.vents.some((v) => hypot(q.x - v.x, q.y - v.y) < v.r)).sort((a, b) => hypot(a.x - me.x, a.y - me.y) - hypot(b.x - me.x, b.y - me.y)).slice(0, 3); c.save(); c.translate(cv.width / 2, cv.height / 2); for (const q of food) { const a = Math.atan2(q.y - me.y, q.x - me.x), R = (me.r + 34) * this.z; c.fillStyle = 'rgba(180,255,200,.5)'; c.beginPath(); c.moveTo(cos(a) * (R + 14), sin(a) * (R + 14)); c.lineTo(cos(a + 0.12) * R, sin(a + 0.12) * R); c.lineTo(cos(a - 0.12) * R, sin(a - 0.12) * R); c.fill(); } c.restore(); }
  thing(q: Thing, d: Deep) {
    const c = this.c, t = d.time + q.id; c.save(); c.translate(q.x, q.y); c.rotate(q.a);
    switch (q.k) {
      case 'base': { const col = LETTER[q.c]; c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 10; c.beginPath(); c.arc(0, 0, q.r, 0, TAU); c.fill(); c.shadowBlur = 0; c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.moveTo(q.r, 0); c.lineTo(q.r + 5, 0); c.stroke(); break; }
      case 'fat': { const g = this.c.createRadialGradient(-2, -2, 0, 0, 0, q.r); g.addColorStop(0, '#fff6c8'); g.addColorStop(1, 'rgba(230,190,80,.5)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, q.r, 0, TAU); c.fill(); break; }
      case 'cheat': { c.strokeStyle = '#ff4a5a'; c.shadowColor = '#ff2040'; c.shadowBlur = 8; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 10; i++) { const x = -12 + i * 2.6, y = sin(i * 1.2 + t * 9) * 4; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.fillStyle = '#ffb0b8'; c.beginPath(); c.arc(14, 0, 3, 0, TAU); c.fill(); break; }
      case 'rival': this.bubble(q.r, t, '#ffb08a', q.got); break;
      case 'kin': { const p = 0.5 + 0.5 * sin(t * 4); c.strokeStyle = `rgba(255,220,140,${0.35 + 0.35 * p})`; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.arc(0, 0, q.r * 1.8, 0, TAU); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(200,215,160,.22)'; c.strokeStyle = 'rgba(255,235,180,.9)'; c.lineWidth = 2.4; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = q.r * (1 + 0.04 * sin(a * 3 + t * 1.5)); i ? c.lineTo(cos(a) * r, sin(a) * r) : c.moveTo(cos(a) * r, sin(a) * r); } c.closePath(); c.fill(); c.stroke(); c.fillStyle = 'rgba(190,150,230,.6)'; c.beginPath(); c.arc(0, 0, q.r * 0.3, 0, TAU); c.fill(); break; }
      case 'purple': { const glow = d.open && d.stage === 0; if (glow) { c.strokeStyle = `rgba(220,160,255,${0.4 + 0.3 * sin(t * 4)})`; c.lineWidth = 2; c.setLineDash([5, 6]); c.beginPath(); c.arc(0, 0, q.r * 2.4, 0, TAU); c.stroke(); c.setLineDash([]); } this.rod(q.r, '#b874ff', '#e6c8ff'); break; }
      case 'bact': this.rod(q.r, '#7f9a4a', '#c8dc90'); break;
      case 'blue': { c.fillStyle = '#3fc6b0'; for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(i * q.r * 0.9, sin(i + t) * 2, q.r * 0.5, 0, TAU); c.fill(); } break; }
      case 'spiro': { c.strokeStyle = '#e0e8ff'; c.lineWidth = 2.2; c.beginPath(); for (let i = 0; i <= 24; i++) { const x = -q.r * 1.6 + i * q.r * 0.135, y = sin(i * 1.1 - t * 10) * q.r * 0.35; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); break; }
      case 'alga': { c.fillStyle = 'rgba(80,190,90,.55)'; c.strokeStyle = '#a8f0a0'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, q.r, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#2f8a3a'; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(cos(i * 1.6) * q.r * 0.45, sin(i * 1.6) * q.r * 0.45, q.r * 0.25, q.r * 0.14, i, 0, TAU); c.fill(); } break; }
      case 'prey': { c.fillStyle = 'rgba(200,230,240,.35)'; c.strokeStyle = '#d8f4ff'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, 0, q.r * 1.5, q.r, 0, 0, TAU); c.fill(); c.stroke(); this.hairs(q.r * 1.5, q.r, 18, t, 'rgba(220,245,255,.6)'); c.fillStyle = 'rgba(120,150,200,.6)'; c.beginPath(); c.arc(-2, 0, q.r * 0.35, 0, TAU); c.fill(); break; }
      case 'didi': { if (q.t % 3 > 2.2) { const w = (q.t % 3 - 2.2) / 0.8; c.strokeStyle = `rgba(255,90,70,${0.25 + 0.6 * w})`; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, q.r * (1.5 - 0.3 * w), 0, TAU); c.stroke(); c.fillStyle = `rgba(255,120,90,${0.5 * w})`; c.beginPath(); c.arc(q.r * 1.4, 0, q.r * 0.3, 0, TAU); c.fill(); } c.fillStyle = 'rgba(210,160,110,.55)'; c.strokeStyle = '#f0c890'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, q.r * 1.15, q.r, 0, 0, TAU); c.fill(); c.stroke(); for (const k of [-0.45, 0.35]) { c.strokeStyle = 'rgba(255,230,190,.8)'; c.lineWidth = 1.4; for (let i = -6; i <= 6; i++) { const y = i / 6 * q.r * 0.95, x = k * q.r * 1.15; c.beginPath(); c.moveTo(x, y); c.lineTo(x + sin(t * 14 + i) * 6, y); c.stroke(); } } c.fillStyle = '#f6d8b0'; c.beginPath(); c.moveTo(q.r * 1.1, -q.r * 0.25); c.lineTo(q.r * 1.6, 0); c.lineTo(q.r * 1.1, q.r * 0.25); c.fill(); break; }
      case 'amoeba': { c.rotate(-q.a); c.fillStyle = 'rgba(170,180,190,.32)'; c.strokeStyle = 'rgba(220,230,235,.7)'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = q.r * (1 + 0.22 * sin(a * 3 + t * 0.8) + 0.12 * sin(a * 5 - t * 1.3)); i ? c.lineTo(cos(a) * r, sin(a) * r) : c.moveTo(cos(a) * r, sin(a) * r); } c.closePath(); c.fill(); c.stroke(); c.fillStyle = 'rgba(90,100,120,.5)'; c.beginPath(); c.arc(q.r * 0.2, -q.r * 0.1, q.r * 0.28, 0, TAU); c.fill(); break; }
    }
    c.restore();
  }
  rod(r: number, a: string, b: string) { const c = this.c; c.fillStyle = a; c.strokeStyle = b; c.lineWidth = 1.5; c.beginPath(); c.roundRect(-r * 1.2, -r * 0.55, r * 2.4, r * 1.1, r * 0.55); c.fill(); c.stroke(); }
  hairs(rx: number, ry: number, n: number, t: number, col: string) { const c = this.c; c.strokeStyle = col; c.lineWidth = 1; for (let i = 0; i < n; i++) { const a = i / n * TAU, x = cos(a) * rx, y = sin(a) * ry, w = sin(t * 12 + i * 0.7) * 0.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + cos(a + w) * 7, y + sin(a + w) * 7); c.stroke(); } }
  /** A bubble of fat with RNA coiled inside: what you are in first life, and what your rivals are. */
  bubble(r: number, t: number, col: string, fill: number) {
    const c = this.c, g = c.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r); g.addColorStop(0, 'rgba(220,250,255,.22)'); g.addColorStop(0.85, 'rgba(120,200,215,.08)'); g.addColorStop(1, 'rgba(200,245,255,.35)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(210,245,255,.75)'; c.lineWidth = 2; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, r * 0.8, PI * 1.1, PI * 1.45); c.stroke();
    // The strand: a chain of glowing beads, one more for every letter taken in, as in the films.
    const n = 12 + min(14, floor(fill / 2)), b = r * 0.095; c.shadowColor = col; c.shadowBlur = 10; for (let i = 0; i < n; i++) { const k = i / (n - 1), y = (k - 0.5) * r * 1.15, x = sin(k * PI * 2.4 + t * 0.8) * r * 0.26; c.fillStyle = col; c.beginPath(); c.arc(x, y, b, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,250,220,.7)'; c.beginPath(); c.arc(x - b * 0.3, y - b * 0.3, b * 0.4, 0, TAU); c.fill(); } c.shadowBlur = 0;
  }
  cell(d: Deep) {
    const c = this.c, me = d.me, h = d.has, t = d.time, r = me.r; c.save(); c.translate(me.x, me.y);
    if (h.has('toxin')) { c.fillStyle = `rgba(190,90,255,${0.1 + 0.05 * sin(t * 3)})`; c.beginPath(); c.arc(0, 0, r * 1.5, 0, TAU); c.fill(); }
    if (me.wrap > 0) { c.strokeStyle = '#e6c8ff'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, r + 14, -PI / 2, -PI / 2 + TAU * min(1, me.wrap / 2.2)); c.stroke(); }
    c.rotate(me.a);
    if (this.split > 0) { this.split = max(0, this.split - this.dt0); this.dividing(d); c.restore(); return; }
    for (let i = 1; i < d.cells; i++) { const a = PI + (i % 2 ? 1 : -1) * (0.5 + 0.45 * Math.ceil(i / 2) - 0.45), q = r * (1.5 + 0.35 * floor((i - 1) / 2)), x = cos(a) * q, y = sin(a) * q, w = 0.05 * sin(t * 1.3 + i); c.fillStyle = 'rgba(160,215,220,.18)'; c.strokeStyle = 'rgba(215,245,250,.7)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, r * (0.82 + w), r * (0.82 - w), 0, 0, TAU); c.fill(); c.stroke(); c.strokeStyle = 'rgba(215,245,250,.35)'; c.beginPath(); c.moveTo(x * 0.62, y * 0.62); c.lineTo(x * 0.4, y * 0.4); c.stroke(); c.fillStyle = 'rgba(150,120,200,.45)'; c.beginPath(); c.arc(x, y, r * 0.22, 0, TAU); c.fill(); }
    // Tails and hairs first, so the body sits over them.
    if (h.has('motor')) { c.strokeStyle = 'rgba(230,250,255,.8)'; c.lineWidth = 2.4; c.beginPath(); for (let i = 0; i <= 26; i++) { const x = -r - i * 2.4, y = sin(i * 0.55 - me.spin * 8) * (2 + i * 0.25); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
    if (h.has('whip')) { const L = d.lv('whip'), wy = (i: number) => sin(i * 0.35 - me.spin * 10) * i * 0.35; c.strokeStyle = 'rgba(240,250,255,.85)'; c.lineWidth = L > 1 ? 3.4 : 2.6; c.beginPath(); for (let i = 0; i <= 34; i++) { const x = r + i * 2.6, y = wy(i); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
      if (L > 1) { c.strokeStyle = 'rgba(40,90,110,.8)'; c.lineWidth = 0.9; c.beginPath(); for (let i = 0; i <= 34; i++) { const x = r + i * 2.6, y = wy(i); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
        // The 9+2 seen end on, beside the root of the whip.
        const ax = r + 10, ay = -r * 0.75, ar = max(6, r * 0.28); c.fillStyle = 'rgba(15,40,50,.75)'; c.strokeStyle = 'rgba(240,250,255,.8)'; c.lineWidth = 1; c.beginPath(); c.arc(ax, ay, ar, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#e8f8ff'; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; for (const o of [-0.13, 0.13]) { c.beginPath(); c.arc(ax + cos(a + o) * ar * 0.7, ay + sin(a + o) * ar * 0.7, ar * 0.1, 0, TAU); c.fill(); } } for (const o of [-1, 1]) { c.beginPath(); c.arc(ax + o * ar * 0.16, ay, ar * 0.1, 0, TAU); c.fill(); } }
      if (L > 2) { c.strokeStyle = 'rgba(240,250,255,.55)'; c.lineWidth = 0.8; for (let i = 3; i <= 33; i += 2) { const x = r + i * 2.6, y = wy(i), dy = wy(i + 1) - y, n = hypot(2.6, dy), nx = -dy / n, ny = 2.6 / n; c.beginPath(); c.moveTo(x - nx * 5, y - ny * 5); c.lineTo(x + nx * 5, y + ny * 5); c.stroke(); } } }
    if (h.has('pili')) { c.strokeStyle = 'rgba(220,240,230,.6)'; c.lineWidth = 1; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3; c.beginPath(); c.moveTo(cos(a) * r, sin(a) * r); c.lineTo(cos(a) * (r + 16 + 6 * sin(t * 3 + i)), sin(a) * (r + 16)); c.stroke(); } }
    if (h.has('cilia')) { const L = d.lv('cilia'); if (L > 1) { c.strokeStyle = 'rgba(230,250,255,.75)'; c.lineWidth = 1; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, b = 0.5 * sin(a * 6 - t * 9); c.beginPath(); c.moveTo(cos(a) * r, sin(a) * r); c.lineTo(cos(a + b * 0.25) * (r + 8), sin(a + b * 0.25) * (r + 8)); c.stroke(); } c.fillStyle = 'rgba(230,250,255,.6)'; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; c.beginPath(); c.arc(cos(a) * r * 0.9, sin(a) * r * 0.9, 1, 0, TAU); c.fill(); } } else this.hairs(r, r, 40, me.spin, 'rgba(230,250,255,.7)');
      if (L > 2) { c.strokeStyle = 'rgba(240,250,255,.9)'; c.lineWidth = 2; c.lineCap = 'round'; for (let k = 0; k < 6; k++) { const a = PI / 2 + (k - 2.5) * 0.32, s = sin(t * 7 + k * 1.3) * 0.3; for (const side of [1, -1]) { const aa = side * a; c.beginPath(); c.moveTo(cos(aa) * r, sin(aa) * r); c.lineTo(cos(aa + s * side * 0.6) * (r + 10), sin(aa + s * side * 0.6) * (r + 10)); c.stroke(); } } c.lineCap = 'butt'; } }
    if (d.stage === 0) { this.bubble(r, t, '#ffc860', me.got); if (h.has('wall')) { c.strokeStyle = 'rgba(200,180,140,.8)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, r + 4, 0, TAU); c.stroke(); } if (h.has('pump')) { c.fillStyle = '#ffb070'; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; c.beginPath(); c.arc(cos(a) * r, sin(a) * r, 2.2, 0, TAU); c.fill(); } } if (h.has('dna')) { c.strokeStyle = 'rgba(150,200,255,.7)'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, r * 0.3, 0, TAU); c.stroke(); } }
    else {
      // A true cell: membrane, a nucleus, and what lives inside.
      const wob = h.has('pseudo') ? 0.12 : 0.03; c.fillStyle = 'rgba(160,215,220,.2)'; c.strokeStyle = 'rgba(215,245,250,.85)'; c.lineWidth = 2.4; c.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, q = r * (1 + wob * sin(a * 3 + t * 1.5) + wob * 0.6 * sin(a * 5 - t)); i ? c.lineTo(cos(a) * q, sin(a) * q) : c.moveTo(cos(a) * q, sin(a) * q); } c.closePath(); c.fill(); c.stroke();
      if (h.has('shell')) { const L = d.lv('shell'); c.strokeStyle = 'rgba(235,220,180,.85)'; c.lineWidth = 3;
        if (L > 1) { c.fillStyle = 'rgba(235,220,180,.12)'; for (let k = 0; k < 9; k++) { const a = PI * 0.35 + k * 0.62, q = r * (0.07 + k * 0.022), x = cos(a) * (r + 2), y = sin(a) * (r + 2); c.beginPath(); c.arc(x, y, q, 0, TAU); c.fill(); c.stroke(); } c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, r + 1, 0, TAU); c.stroke(); }
        else { c.beginPath(); c.arc(0, 0, r + 3, 0, TAU); c.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.moveTo(cos(a) * (r + 3), sin(a) * (r + 3)); c.lineTo(cos(a) * (r - 3), sin(a) * (r - 3)); c.stroke(); } }
        if (L > 2) { c.strokeStyle = 'rgba(240,230,200,.7)'; c.lineWidth = 1; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + 0.1; c.beginPath(); c.moveTo(cos(a) * (r + 4), sin(a) * (r + 4)); c.lineTo(cos(a) * (r + 34), sin(a) * (r + 34)); c.stroke(); c.fillStyle = 'rgba(200,240,220,.55)'; for (let k = 1; k < 4; k++) { const q = r + 4 + k * 8 + 2 * sin(t * 2 + i + k); c.beginPath(); c.arc(cos(a) * q, sin(a) * q, 1.2, 0, TAU); c.fill(); } } } }
      if (h.has('mouth')) { const L = d.lv('mouth'); c.fillStyle = 'rgba(10,30,35,.8)'; c.beginPath(); c.moveTo(r * 1.02, -r * 0.2); c.quadraticCurveTo(r * 0.55, 0, r * 1.02, r * 0.2); c.fill();
        if (L > 1) { c.strokeStyle = 'rgba(230,250,255,.8)'; c.lineWidth = 1.6; for (let k = 0; k < 7; k++) { const y = (k - 3) * r * 0.07, b = sin(t * 12 - k * 0.9) * r * 0.08; c.beginPath(); c.moveTo(r * 0.98, y * 1.4); c.lineTo(r * 0.7 + b, y); c.stroke(); } }
        if (L > 2) { const p = (t * 0.5) % 1; c.fillStyle = 'rgba(10,30,35,.8)'; c.beginPath(); c.arc(-r * 0.93, r * 0.12, r * 0.07, 0, TAU); c.fill(); c.strokeStyle = `rgba(200,180,140,${0.6 * (1 - p)})`; c.lineWidth = 1; c.beginPath(); c.arc(-r * 0.93 - p * 14, r * 0.12, 2 + p * 5, 0, TAU); c.stroke(); } }
      c.fillStyle = 'rgba(120,120,190,.45)'; c.strokeStyle = 'rgba(190,190,255,.7)'; c.lineWidth = 1.5; c.beginPath(); c.arc(-r * 0.12, 0, r * 0.32, 0, TAU); c.fill(); c.stroke();
      d.guests.forEach((g, i) => { const a = i * 2.1 + t * 0.4, q = r * 0.62; c.save(); c.translate(cos(a) * q, sin(a) * q); c.rotate(a * 2); if (g === 'mito') { c.fillStyle = '#c86aff'; c.beginPath(); c.ellipse(0, 0, r * 0.2, r * 0.1, 0, 0, TAU); c.fill(); c.strokeStyle = '#f0d0ff'; c.lineWidth = 1; c.beginPath(); for (let k = -3; k <= 3; k++) { c.moveTo(k * r * 0.045, -r * 0.07); c.lineTo(k * r * 0.045 + 2, r * 0.07); } c.stroke(); } else if (g === 'chloro') { c.fillStyle = '#3ccf6a'; c.beginPath(); c.ellipse(0, 0, r * 0.2, r * 0.12, 0, 0, TAU); c.fill(); } else { c.strokeStyle = '#ffffff'; c.lineWidth = 1.5; c.beginPath(); for (let k = 0; k <= 10; k++) { const x = -r * 0.2 + k * r * 0.04, y = sin(k * 1.4 + t * 8) * 3; k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } c.restore(); });
      if (h.has('eyespot')) { const L = d.lv('eyespot'), ex = r * 0.6, ey = -r * 0.3;
        if (L > 2) { c.fillStyle = 'rgba(20,10,30,.85)'; c.beginPath(); c.arc(ex - r * 0.05, ey, r * 0.17, PI * 0.5, PI * 1.5); c.fill(); c.fillStyle = 'rgba(220,250,255,.35)'; c.strokeStyle = 'rgba(240,255,255,.95)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(ex + r * 0.12, ey, r * 0.09, r * 0.13, 0, 0, TAU); c.fill(); c.stroke(); }
        if (L > 1) { c.strokeStyle = 'rgba(150,210,255,.95)'; c.lineWidth = 2.2; c.beginPath(); c.arc(ex - r * 0.02, ey, r * 0.15, PI * 0.55, PI * 1.45); c.stroke(); }
        c.fillStyle = '#ff3b3b'; c.shadowColor = '#ff3b3b'; c.shadowBlur = 10; c.beginPath(); c.arc(ex, ey, r * (L > 2 ? 0.07 : 0.1), 0, TAU); c.fill(); c.shadowBlur = 0; }
      if (h.has('vacuole')) { const L = d.lv('vacuole'); for (const [vx, vy, o] of (L > 2 ? [[-0.55, 0.35, 0], [0.3, 0.55, PI]] : [[-0.55, 0.35, 0]]) as [number, number, number][]) { const p = 0.6 + 0.4 * sin(t * 2 + o), x = vx * r, y = vy * r; c.strokeStyle = `rgba(200,240,255,${0.55 * p})`; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, r * 0.13 * p, 0, TAU); c.stroke();
        if (L > 1) { c.strokeStyle = `rgba(210,245,255,${0.45 + 0.4 * (1 - p)})`; c.lineWidth = 1.6; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.3; c.beginPath(); c.moveTo(x + cos(a) * r * 0.15, y + sin(a) * r * 0.15); c.lineTo(x + cos(a) * r * 0.34, y + sin(a) * r * 0.34); c.stroke(); } } } }
      if (h.has('darts')) { const L = d.lv('darts'), ready = 1 - max(0, me.cool) / d.reload, n = L > 1 ? 7 : 5;
        // The stinging capsules, docked along your front. They empty when you fire and fill again one by one: the reload, seen.
        for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.16, full = ready >= (i + 1) / n, x = cos(a) * r * 0.82, y = sin(a) * r * 0.82; c.save(); c.translate(x, y); c.rotate(a);
          c.fillStyle = full ? 'rgba(255,250,235,.85)' : 'rgba(255,250,235,.15)'; c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(0, 0, r * (L > 2 ? 0.11 : 0.08), r * 0.04, 0, 0, TAU); c.fill(); c.stroke();
          if (L > 2 && full) { c.strokeStyle = 'rgba(120,60,140,.9)'; c.beginPath(); for (let k = 0; k <= 8; k++) { const xx = -r * 0.08 + k * r * 0.02, yy = (k % 2 ? 1 : -1) * r * 0.025; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); } c.restore(); } }
      if (h.has('pseudo') && d.lv('pseudo') > 1) { c.strokeStyle = 'rgba(255,190,210,.45)'; c.lineWidth = 0.8; for (let k = 0; k < 14; k++) { const a = (k - 6.5) * 0.09, q = r * (0.78 + 0.12 * ((k * 7) % 3) / 2); c.beginPath(); c.moveTo(cos(a) * q, sin(a) * q); c.lineTo(cos(a + 0.18) * r * 0.97, sin(a + 0.18) * r * 0.97); c.moveTo(cos(a) * q, sin(a) * q); c.lineTo(cos(a - 0.15) * r * 0.97, sin(a - 0.15) * r * 0.97); c.stroke(); }
        if (d.lv('pseudo') > 2) { const fx = -r * 0.15, fy = r * 0.5; c.strokeStyle = 'rgba(200,240,255,.5)'; c.lineWidth = 1; c.beginPath(); c.arc(fx, fy, r * 0.14, 0, TAU); c.stroke(); c.fillStyle = '#ffd25a'; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + t * 0.6, q = r * (0.2 + 0.06 * sin(t * 2 + k)); c.beginPath(); c.arc(fx + cos(a) * q, fy + sin(a) * q, r * 0.035, 0, TAU); c.fill(); } } }
    }
    if (me.hurt > 0) { c.fillStyle = `rgba(255,60,60,${me.hurt * 0.4})`; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); }
    c.restore();
  }
  hud(d: Deep, dt: number) {
    const { c, cv } = this, W = cv.width, H = cv.height, u = H / 900, S = STAGES[d.stage], me = d.me; c.save(); c.textAlign = 'center'; c.fillStyle = '#e8dcc0'; c.font = `600 ${26 * u}px Georgia, serif`; c.fillText(`${S.title}`, W / 2, 46 * u); c.font = `${15 * u}px Georgia, serif`; c.fillStyle = 'rgba(232,220,192,.7)'; const o = ORIGINS.find((x) => x.key === d.origin); c.fillText(`${S.ma.toLocaleString('en')} million years ago \u00b7 ${!d.stage && o ? o.name + ', one idea of how it began' : S.where}`, W / 2, 70 * u);
    const bw = 360 * u, bx = W / 2 - bw / 2, by = 86 * u; c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(bx, by, bw, 10 * u); c.fillStyle = d.open ? '#e6c8ff' : '#9ff0ff'; c.fillRect(bx, by, bw * (d.open ? 1 : min(1, me.got / d.need)), 10 * u);
    c.font = `${14 * u}px Georgia, serif`; c.fillStyle = '#e8dcc0'; c.fillText(d.open ? (d.stage ? 'Ready: find a cell of your own kind' : 'Ready: now take in a purple bacterium alive') : `Divide ${d.div + 1} of ${d.divs}`, W / 2, by + 30 * u);
    // Life and breath, low left.
    c.textAlign = 'left'; for (let i = 0; i < me.max; i++) { c.fillStyle = i < me.hp ? '#ff8a7a' : 'rgba(255,255,255,.15)'; c.beginPath(); c.arc(40 * u + i * 22 * u, H - 60 * u, 7 * u, 0, TAU); c.fill(); } c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(32 * u, H - 40 * u, 160 * u, 6 * u); c.fillStyle = '#bfeaff'; c.fillRect(32 * u, H - 40 * u, 160 * u * me.breath, 6 * u);
    // What you have, low right.
    c.textAlign = 'right'; c.font = `${14 * u}px Georgia, serif`; const names = [...d.has].map((k) => [...INVENT[0], ...INVENT[1]].find((i) => i.key === k)!.name + ['', '', ' II', ' III'][d.lv(k)]), inner = d.guests.length ? [`Inside: ${d.guests.map((g) => ({ mito: 'mitochondrion', chloro: 'chloroplast', spiro: 'spirochete' })[g]).join(', ')}`] : []; [...names, ...inner].forEach((n, i, a) => { c.fillStyle = 'rgba(232,220,192,.75)'; c.fillText(n, W - 30 * u, H - 34 * u - (a.length - 1 - i) * 20 * u); });
    // One line of what to do, and news.
    c.textAlign = 'center'; c.font = `${16 * u}px Georgia, serif`; c.fillStyle = 'rgba(232,220,192,.8)'; c.fillText(this.tip(d), W / 2, H - 34 * u);
    if (this.sayT > 0) { this.sayT -= dt; c.globalAlpha = min(1, this.sayT); c.font = `600 ${22 * u}px Georgia, serif`; c.fillStyle = '#fff4d8'; c.fillText(this.say, W / 2, H * 0.19); }
    c.restore();
  }
  tell(s: string, t = 4) { this.say = s; this.sayT = t; }
  tip(d: Deep) {
    if (d.stage === 0) return d.open ? 'A purple bacterium glows nearby. Hold it against you for a moment to take it in alive.' : d.things.some((q) => q.stuck) ? 'A parasite strand is stuck to you, eating your letters. Dash (click) to shake it off.' : 'Eat the coloured letters: the bases RNA is written in. Red strands are selfish RNA, maybe the first viruses. Bigger bubbles take your fat.';
    return d.open ? 'A cell of your own kind glows nearby. Hold against it: you fuse, half of each, mixed. Until now every daughter was a copy.' : `Swallow what is smaller than you. Eaten bacteria may stay alive inside you. Ringed hunters strike: dash away. Room for organelles: ${d.held} of ${d.room}.`;
  }
}

/** The way back: the animal you were falls back through time to the first life. t: seconds from 0 to about 7. */
export function rewind(c: C2, W: number, H: number, t: number) {
  const u = H / 900, k = min(1, t / 6), ma = Math.round(520 + (4000 - 520) * (k * k)); c.fillStyle = '#020608'; c.fillRect(0, 0, W, H);
  c.save(); c.translate(W / 2, H / 2); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 260; i++) { const a = i * 2.399 - t * (1 + k * 4), q = (i / 260) * hypot(W, H) * 0.6 * (1 - k * 0.97), x = cos(a) * q, y = sin(a) * q; c.fillStyle = `hsla(${180 + i % 60},70%,${60 + 20 * k}%,${0.5 * (1 - k * 0.5)})`; c.beginPath(); c.arc(x, y, (1.5 + (i % 5)) * u, 0, TAU); c.fill(); }
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 120 * u * (0.3 + k)); g.addColorStop(0, `rgba(190,250,255,${0.6 * k})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 160 * u, 0, TAU); c.fill(); c.restore();
  c.textAlign = 'center'; c.fillStyle = '#e8dcc0'; c.font = `600 ${48 * u}px Georgia, serif`; c.fillText(`${ma.toLocaleString('en')} million years ago`, W / 2, H * 0.78);
  const lines: [number, string][] = [[0.3, 'Every animal that ever lived goes back to one cell.'], [2.6, 'So does yours. The DNA you gathered remembers the way.'], [4.8, 'Go back to the beginning, and come forward again.']];
  c.font = `${22 * u}px Georgia, serif`; for (const [at, s] of lines) { const a = min(1, max(0, (t - at) / 0.8)) * min(1, max(0, (at + 2.4 - t) / 0.6 + (at === 4.8 ? 9 : 0))); c.fillStyle = `rgba(232,220,192,${a})`; c.fillText(s, W / 2, H * 0.18); }
}
