/** Draws the deep past (deep.ts): a world of molecules and single cells, the rewind into it, and its own small HUD. */
import { Deep, DeepEv, DeepPart, INVENT, Kind, PURPLES, SOURCE, STAGES, Thing, partName } from './deep';
import { ORIGINS } from './origins';
import { pic, preload } from './draw';
/** Round 41: the painted cells (tools/art/cells.cjs), drawn through a dark-field microscope and cut so the black is see-through. */
const FAR = ['cl_prey', 'cl_bact', 'cl_amoeba', 'cl_alga'];
export const CELL_ART = ['cl_me', 'cl_nucleus', 'cl_prey', 'cl_alga', 'cl_foram', 'cl_amoeba', 'cl_didi', 'cl_purple', 'cl_bact', 'cl_blue'];
type C2 = CanvasRenderingContext2D;
const { cos, sin, PI, min, max, hypot, random, floor, abs } = Math, TAU = PI * 2;
const LETTER = ['#ff7a7a', '#ffd96a', '#7ae4ff', '#9dff86'];
interface Fx { x: number; y: number; t: number; k: 'spark' | 'ring' | 'hurt' | 'dart'; c: string; r: number; to?: { x: number; y: number } }
const motes = Array.from({ length: 90 }, () => ({ x: random() * 3000, y: random() * 2000, z: 0.3 + random() * 0.9, r: 0.6 + random() * 1.6 }));
/** Life too far off to touch: dim shapes drifting behind the play, so the water is full. */
const far = Array.from({ length: 46 }, (_, i) => ({ x: random() * 4000, y: random() * 3000, z: 0.25 + random() * 0.35, a: random() * 7, k: i % 4, s: 0.6 + random() }));

/** How long a division is seen, in seconds (round 34). */
export const SPLIT = 2.2;
/** Round 40: points round the soft membrane, and small helpers for it. */
const NS = 40, sm = (x: number) => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }, gs = (x: number, w: number) => Math.exp(-(x * x) / (2 * w * w)), cl = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v;
const adiff = (a: number, b: number) => { let d = a - b; while (d > PI) d -= TAU; while (d < -PI) d += TAU; return d; };
export class DeepView {
  /** Round 40 (Collins: "the whole stage needs better graphics and liquid / blob effects"): your membrane is a soft body, NS points round
   *  you on springs; s is the squash along the swim, la the last heading, (sx, sy) how far the inside has sloshed. */
  sb = { off: new Float32Array(NS), vel: new Float32Array(NS), s: 1, la: 0, sx: 0, sy: 0, svx: 0, svy: 0 };
  /** Round 40 (Collins: "an effect on eating as a cell like a tiny indent then it takes it in more like a macrophage would"): what is being
   *  engulfed, in your own frame (a: its angle off your heading; T: seconds it takes, longer for bigger food), and the food vacuoles inside. */
  eats: { k: Thing; a: number; t: number; T: number }[] = []; fv: { k: Thing; a: number; d: number; t: number }[] = [];
  /** Drawing a picture (the fitting screen, the unlock card): a still, round cell with nothing being eaten. */
  still = false; private me: Deep['me'] | null = null;
  /** What is being swallowed (pulled in and shrinking), and what is being digested inside you (little bubbles that fade). */
  /** Seconds left of a division being seen (SPLIT long), and the daughters that did not carry on, swimming off. */
  dt0 = 0; split = 0; gone: { x: number; y: number; a: number; t: number; name: string; st: number; r: number }[] = [];
  leave(d: Deep, names: string[]) { names.forEach((name, i) => this.gone.push({ x: d.me.x, y: d.me.y, a: d.me.a + PI + (i ? 0.7 : -0.7), t: 0, name, st: d.stage, r: d.me.r })); }
  /** Round 39: a part whose genes you just took, shown at the top for a few seconds. */ pops: { part: DeepPart; lv: number; from: Kind; n: number; t: number }[] = [];
  fx: Fx[] = []; cam = { x: 0, y: 0 }; z = 1; shake = 0; say = ''; sayT = 0; /** Seconds left of the move out from the film's last frame, where the cell fills the middle of the screen. */ intro = 0;
  constructor(readonly cv: HTMLCanvasElement, readonly c: C2) { preload(CELL_ART); }
  /** A painted cell, centred, w wide (and h high, or by its own shape). False if it is not loaded yet, so the drawn stand-in is used. */
  spr(n: string, w: number, h?: number) { const i = pic(n); if (!i) return false; const hh = h ?? w * i.naturalHeight / i.naturalWidth; this.c.drawImage(i, -w / 2, -hh / 2, w, hh); return true; }
  /** Round 41: big hunters killed from behind, bursting: the flash, the torn membrane flying off, the insides spilling. */
  bursts: { x: number; y: number; r: number; t: number; a: number }[] = [];
  /** Round 39: the painted backdrops (tools/art/deepbg.cjs), softened and darkened once so the cells stand out, then tiled mirrored. */
  private floors = new Map<string, CanvasPattern | null>();
  /** Seamless without mirroring (the mirror showed as an inkblot). Round 38: the half-tile shift left its own seam through the middle of the
   *  tile (a light rectangle edge in play), so now each edge crossfades into the opposite one over a wide band: the tile is smaller than
   *  the picture by the band, and wraps onto itself with no seam anywhere. */
  floor(name: string) { if (this.floors.has(name)) return this.floors.get(name)!; const img = pic(name); if (!img) return null; const mk = (w: number, h: number) => { const v = document.createElement('canvas'); v.width = w; v.height = h; return v; };
    const wrap = (src: CanvasImageSource, w: number, h: number, across: boolean) => { const o = Math.round((across ? w : h) * 0.24), W = across ? w - o : w, H = across ? h : h - o, out = mk(W, H), x = out.getContext('2d')!; x.drawImage(src, 0, 0);
      const band = mk(across ? o : W, across ? H : o), b = band.getContext('2d')!; b.drawImage(src, across ? -W : 0, across ? 0 : -H); b.globalCompositeOperation = 'destination-in'; const g = across ? b.createLinearGradient(0, 0, o, 0) : b.createLinearGradient(0, 0, 0, o); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = g; b.fillRect(0, 0, band.width, band.height); x.drawImage(band, 0, 0); return out; };
    const a = wrap(img, img.naturalWidth, img.naturalHeight, true), t = wrap(a, a.width, a.height, false), w = t.width, h = t.height;
    const cv = mk(w, h), x = cv.getContext('2d')!; /* no blur: a blur reads empty space past the tile's edge and draws a line along every seam */ x.filter = 'brightness(0.5) saturate(0.9)'; x.drawImage(t, 0, 0); x.filter = 'none';
    x.fillStyle = name === 'bg_deep0' ? 'rgba(4,26,30,.38)' : 'rgba(4,30,34,.34)'; x.fillRect(0, 0, w, h); const p = this.c.createPattern(cv, 'repeat'); this.floors.set(name, p); return p; }
  /** Round 40: light through rippling water, as a net of bright lines (caustics), drawn twice drifting against each other. */
  private caus: CanvasPattern | null = null;
  caustics() { if (this.caus) return this.caus; const S = 512, v = document.createElement('canvas'); v.width = v.height = S; const x = v.getContext('2d')!; x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 2.2; x.lineJoin = 'round';
    for (let i = 0; i < 46; i++) { const cx = random() * S, cy = random() * S, R = 26 + random() * 44, ph = random() * 7; for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) { x.beginPath(); for (let j = 0; j <= 24; j++) { const a = j / 24 * TAU, q = R * (1 + 0.25 * sin(a * 3 + ph) + 0.12 * sin(a * 5 + ph * 2)); j ? x.lineTo(cx + ox + cos(a) * q, cy + oy + sin(a) * q) : x.moveTo(cx + ox + cos(a) * q, cy + oy + sin(a) * q); } x.stroke(); } }
    const u = document.createElement('canvas'); u.width = u.height = S; const y = u.getContext('2d')!; y.filter = 'blur(3px)'; y.drawImage(v, 0, 0); this.caus = this.c.createPattern(u, 'repeat'); return this.caus; }
  /** The membrane's distance from your middle at local angle a: squashed along the swim, the soft body's springs, and a slow wobble. */
  rad(a: number, r: number, t: number, wob: number) {
    const s = this.still ? 1 : this.sb.s, base = r / Math.sqrt((cos(a) / s) ** 2 + (sin(a) * s) ** 2); let o = 0;
    if (!this.still) { const f = (((a / TAU) % 1) + 1) % 1 * NS, i = floor(f), u = f - i; o = this.sb.off[i % NS] * (1 - u) + this.sb.off[(i + 1) % NS] * u; }
    return max(r * 0.35, base + o + r * (wob * sin(a * 3 + t * 1.5) + wob * 0.6 * sin(a * 5 - t) + 0.025 * sin(a * 7 + t * 2.3)));
  }
  memb(r: number, t: number, wob: number, k = 1) { const c = this.c; c.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU, q = k * this.rad(a, r, t, wob); i ? c.lineTo(cos(a) * q, sin(a) * q) : c.moveTo(cos(a) * q, sin(a) * q); } c.closePath(); }
  /** A soft blob outline for the other cells: an ellipse rx by ry that breathes. */
  blob(rx: number, ry: number, t: number, seed: number, amp: number) { const c = this.c; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, k = 1 + amp * (0.6 * sin(a * 3 + t * 2.1 + seed) + 0.4 * sin(a * 5 - t * 2.9 + seed * 2)); i ? c.lineTo(cos(a) * rx * k, sin(a) * ry * k) : c.moveTo(cos(a) * rx * k, sin(a) * ry * k); } c.closePath(); }
  /** One frame of the soft body: squash along the swim, a bulge on the outside of a turn, dents where things press and where food is taken
   *  in, two arms that flow round it and close, and the inside sloshing behind on a spring that overshoots when you stop. */
  soft(d: Deep, dt: number) {
    const b = this.sb, me = d.me, r = me.r; if (dt <= 0) return; dt = min(dt, 1 / 20);
    const v = hypot(me.vx, me.vy), fv = min(1, v / 260); b.s += (1 + 0.1 * fv + (me.dashT > 0 ? 0.14 : 0) - b.s) * min(1, dt * 8); const w = cl(adiff(me.a, b.la) / dt / 6, -1, 1); b.la = me.a;
    const tg = new Float32Array(NS); for (let i = 0; i < NS; i++) tg[i] = -r * 0.06 * w * sin(i / NS * TAU);
    for (const e of this.eats) { const k = e.t / e.T, f = e.k.r, dent = f * 0.6 * sm(k / 0.22) * (1 - sm((k - 0.7) / 0.3)), arm = (f * 0.9 + r * 0.12) * sm((k - 0.12) / 0.25) * (1 - sm((k - 0.78) / 0.22)), sp0 = min(1.1, 1.3 * f / r + 0.2), sp = sp0 * (1 - 0.65 * sm((k - 0.3) / 0.45)), wd = 0.12 + 0.35 * f / r;
      for (let i = 0; i < NS; i++) { const dd = adiff(i / NS * TAU, e.a); tg[i] += -dent * gs(dd, 0.14 + 0.45 * f / r) + arm * (gs(dd - sp, wd) + gs(dd + sp, wd)); } }
    for (const q of d.things) { if (q.stuck || q.k === 'base') continue; const dx = q.x - me.x, dy = q.y - me.y, ov = r + q.r - hypot(dx, dy); if (ov <= 0 || ov > q.r * 2) continue; const a = Math.atan2(dy, dx) - me.a; for (let i = 0; i < NS; i++) tg[i] -= min(r * 0.3, ov) * gs(adiff(i / NS * TAU, a), 0.35); }
    for (let i = 0; i < NS; i++) b.vel[i] += ((tg[i] - b.off[i]) * 170 - b.vel[i] * 10) * dt;
    const o = b.off.slice(); for (let i = 0; i < NS; i++) b.off[i] = o[i] + b.vel[i] * dt + 0.18 * ((o[(i + 1) % NS] + o[(i + NS - 1) % NS]) / 2 - o[i]);
    const ca = cos(-me.a), sa = sin(-me.a), lx = me.vx * ca - me.vy * sa, ly = me.vx * sa + me.vy * ca, tx = -lx * 0.035, ty = -ly * 0.035 + w * r * 0.06;
    b.svx += ((tx - b.sx) * 40 - b.svx * 4) * dt; b.svy += ((ty - b.sy) * 40 - b.svy * 4) * dt; b.sx = cl(b.sx + b.svx * dt, -r * 0.18, r * 0.18); b.sy = cl(b.sy + b.svy * dt, -r * 0.18, r * 0.18);
    this.eats = this.eats.filter((e) => { e.t += dt; if (e.t < e.T) return true; if (e.k.k !== 'base' || this.fv.length < 8) this.fv.push({ k: e.k, a: e.a, d: 0.42, t: 0 }); return false; }); this.fv = this.fv.filter((f) => (f.t += dt) < 3.6);
  }
  /** Food being taken in, in your frame: pressed into the dent, the arms flowing round it, then drawn inside in its own small bag of membrane. */
  engulf(d: Deep, r: number) {
    const c = this.c; for (const e of this.eats) { const k = e.t / e.T, f = e.k.r, inn = sm((k - 0.55) / 0.45), q = r + f * 0.25 - (r * 0.55 + f * 0.25) * inn, x = cos(e.a) * q, y = sin(e.a) * q;
      c.save(); c.translate(x, y); c.scale(1 - 0.25 * inn, 1 - 0.25 * inn); if (k > 0.5) { c.strokeStyle = `rgba(225,250,255,${0.7 * sm((k - 0.5) / 0.3)})`; c.lineWidth = 1.3; c.beginPath(); c.arc(0, 0, f * 1.25, 0, TAU); c.stroke(); } c.translate(-e.k.x, -e.k.y); this.thing(e.k, d); c.restore(); }
  }
  /** Food vacuoles: the bag of membrane round each meal, shrinking as it is digested, drifting in the slosh. */
  vacuoles(d: Deep, r: number) {
    const c = this.c, t = d.time; for (const f of this.fv) { const k = f.t / 3.6, a = f.a + t * 0.25 + f.k.id, q = r * (f.d - 0.2 * k), x = cos(a) * q, y = sin(a) * q, R = min(r * 0.3, f.k.r * 1.1) * (1 - 0.7 * k) + 1;
      c.save(); c.translate(x, y); c.fillStyle = `rgba(200,240,235,${0.18 * (1 - k)})`; c.strokeStyle = `rgba(230,252,255,${0.65 * (1 - k)})`; c.lineWidth = 1.1; this.blob(R, R, t, f.k.id, 0.08); c.fill(); c.stroke();
      c.globalAlpha = max(0, 1 - k * 1.2); const s = (R / max(1, f.k.r)) * 0.75; c.scale(s, s); c.translate(-f.k.x, -f.k.y); this.thing(f.k, d); c.restore(); }
  }
  /** A neck of membrane between two round bodies (a division pinching, a fusion joining), as one shape: stroked first, filled over. */
  neck(x1: number, y1: number, r1: number, x2: number, y2: number, r2: number, waist: number) {
    const c = this.c, dx = x2 - x1, dy = y2 - y1, L = hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, mx = (x1 + x2) / 2, my = (y1 + y2) / 2; c.beginPath();
    c.moveTo(x1 + nx * r1 * 0.72, y1 + ny * r1 * 0.72); c.quadraticCurveTo(mx + nx * waist, my + ny * waist, x2 + nx * r2 * 0.72, y2 + ny * r2 * 0.72); c.lineTo(x2 - nx * r2 * 0.72, y2 - ny * r2 * 0.72); c.quadraticCurveTo(mx - nx * waist, my - ny * waist, x1 - nx * r1 * 0.72, y1 - ny * r1 * 0.72); c.closePath();
  }
  /** What happened in the cell's world, drawn. */
  hear(e: DeepEv) {
    switch (e.k) {
      case 'eat': { const me = this.me; if (me) { const k: Thing = { id: -1 - floor(random() * 999), k: e.kind, x: 0, y: 0, vx: 0, vy: 0, a: random() * 7, r: e.r, hp: 1, t: 0, got: 0, stuck: false, c: e.c }; if (this.eats.length < 7) this.eats.push({ k, a: adiff(Math.atan2(e.y - me.y, e.x - me.x), me.a), t: 0, T: 0.45 + 1.1 * min(1, e.r / me.r) }); else this.fv.push({ k, a: random() * TAU, d: 0.42, t: 0 }); } } for (let i = 0; i < 3; i++) this.fx.push({ x: e.x, y: e.y, t: 0, k: 'spark', c: e.kind === 'base' ? LETTER[floor(random() * 4)] : '#fff2c0', r: random() * TAU }); break;
      /* Round 41: a big hunter eaten from behind bursts; it is not swallowed whole (the 'eat' just before it is taken back off). */
      case 'kill': { this.eats = this.eats.filter((x) => !(x.k.k === 'didi' && x.k.r === e.r)); this.bursts.push({ x: e.x, y: e.y, r: e.r, t: 0, a: random() * TAU }); this.shake = 12; break; }
      case 'hurt': this.fx.push({ x: e.x, y: e.y, t: 0, k: 'hurt', c: '#ff5050', r: 0 }); this.shake = 8; break;
      case 'steal': if (random() < 0.4) this.fx.push({ x: e.x, y: e.y, t: 0, k: 'spark', c: e.mine ? '#ffe680' : '#ff7a50', r: random() * TAU }); break;
      case 'dart': this.fx.push({ x: e.x, y: e.y, t: 0, k: 'dart', c: '#e8f0ff', r: 0, to: e.to }); break;
      case 'gene': this.pops.push({ part: e.part, lv: e.lv, from: e.from, n: e.n, t: 0 }); for (let i = 0; i < 3; i++) this.fx.push({ x: this.cam.x, y: this.cam.y, t: i * 0.12, k: 'ring', c: '#ffe680', r: 0 }); break;
      case 'purple': for (let i = 0; i < 8; i++) this.fx.push({ x: this.cam.x, y: this.cam.y, t: 0, k: 'spark', c: '#d9a8ff', r: random() * TAU }); break;
      case 'merge': for (let i = 0; i < 4; i++) this.fx.push({ x: 0, y: 0, t: i * 0.15, k: 'ring', c: '#e6c8ff', r: 0 }); break;
      case 'divide': this.fx.push({ x: this.cam.x, y: this.cam.y, t: 0, k: 'ring', c: '#bff6ff', r: 0 }); break;
    }
  }
  draw(d: Deep, dt: number) {
    this.dt0 = dt; this.me = d.me; this.soft(d, dt);
    const { c, cv } = this, W = cv.width, H = cv.height, me = d.me, st = d.stage, t = d.time; const play = H * (st ? 0.066 : 0.07) / max(12, me.r), close = H * 0.17 / me.r, k = this.intro > 0 ? (this.intro -= dt, max(0, this.intro) / 4) : 0, e = k * k * (3 - 2 * k); this.z = play + (close - play) * max(e, st === 0 && d.ending > 0 ? (() => { const q = min(1, d.ending / 1.6); return q * q * (3 - 2 * q) * 0.8; })() : 0); if (k > 0) { this.cam.x = me.x; this.cam.y = me.y; }
    this.cam.x += (me.x - this.cam.x) * min(1, dt * 5); this.cam.y += (me.y - this.cam.y) * min(1, dt * 5); this.shake = max(0, this.shake - dt * 30);
    // Water.
    const g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, hypot(W, H) * 0.6); if (st) { g.addColorStop(0, '#16505a'); g.addColorStop(1, '#03141c'); } else { g.addColorStop(0, '#11414a'); g.addColorStop(1, '#03111a'); } c.fillStyle = g; c.fillRect(0, 0, W, H);
    { const P = this.floor(st ? 'bg_deep1' : 'bg_deep0'); if (P) { const k = H / 864 * 1.7, m = new DOMMatrix([k, 0, 0, k, W / 2 - this.cam.x * this.z * 0.3, H / 2 - this.cam.y * this.z * 0.3]); P.setTransform(m); c.fillStyle = P; c.fillRect(0, 0, W, H); } }
    { const C = this.caustics(), s = H / 900; if (C) { c.save(); c.globalCompositeOperation = 'lighter'; for (const [k, sx, sy, a] of [[1.1, 9, 5, st ? 0.075 : 0.05], [1.6, -6, 7, st ? 0.05 : 0.035]]) { C.setTransform(new DOMMatrix([k * s, 0, 0, k * s, -this.cam.x * this.z * 0.45 + t * sx * 3, -this.cam.y * this.z * 0.45 + t * sy * 3])); c.globalAlpha = a; c.fillStyle = C; c.fillRect(0, 0, W, H); } c.restore(); } }
    // Soft out-of-focus specks and light from above, as in the films.
    c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const m = motes[i], x = ((m.x * 1.3 - this.cam.x * 0.08) % (W + 300) + W + 300) % (W + 300) - 150, y = ((m.y - this.cam.y * 0.08 + t * 3) % (H + 300) + H + 300) % (H + 300) - 150, R = (18 + m.r * 22) * H / 900, bg = c.createRadialGradient(x, y, 0, x, y, R); bg.addColorStop(0, 'rgba(170,220,230,.10)'); bg.addColorStop(0.7, 'rgba(170,220,230,.05)'); bg.addColorStop(1, 'rgba(170,220,230,0)'); c.fillStyle = bg; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); } c.restore();
    { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const x = ((i * 613 - this.cam.x * 0.15) % (W + 400) + W + 400) % (W + 400) - 200; /* soft-edged, along its own slant: a hard-edged beam read as a light rectangle over the mat (round 38) */ const al = 0.03 + 0.018 * sin(t * 0.4 + i), lg = c.createLinearGradient(-130, 0, 130, 0); lg.addColorStop(0, 'rgba(150,230,220,0)'); lg.addColorStop(0.5, `rgba(150,230,220,${al})`); lg.addColorStop(1, 'rgba(150,230,220,0)'); c.save(); c.translate(x + 70, 0); c.rotate(-Math.atan2(120, H)); c.fillStyle = lg; c.fillRect(-130, -40, 260, H * 1.2); c.restore(); } c.restore(); }
    for (const f of far) { const k = this.z * f.z, x = ((f.x - this.cam.x * f.z + t * 4 * f.s) % (W + 200) + W + 200) % (W + 200) - 100, y = ((f.y - this.cam.y * f.z) % (H + 200) + H + 200) % (H + 200) - 100, R = (st ? 14 : 8) * f.s * k * 1.6; c.save(); c.translate(x, y); c.rotate(f.a + t * 0.05 * f.s); if (st && pic(FAR[f.k])) { c.globalAlpha = 0.075; this.spr(FAR[f.k], R * 3.4); c.restore(); continue; } c.globalAlpha = 0.07; c.fillStyle = st ? '#9fd8c8' : '#a8d8e0'; c.strokeStyle = c.fillStyle; c.lineWidth = 1.5; c.beginPath(); if (f.k === 0) c.roundRect(-R * 1.3, -R * 0.5, R * 2.6, R, R * 0.5); else if (f.k === 1) c.arc(0, 0, R, 0, TAU); else if (f.k === 2) { c.ellipse(0, 0, R * 1.6, R, 0, 0, TAU); } else { for (let j = 0; j <= 12; j++) { const xx = -R * 1.5 + j * R * 0.25, yy = sin(j * 1.2 + t * 3) * R * 0.3; j ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); c.restore(); continue; } c.fill(); c.restore(); }
    for (const m of motes) { const x = ((m.x - this.cam.x * m.z * 0.5) % W + W) % W, y = ((m.y - this.cam.y * m.z * 0.5 + t * 6 * m.z) % H + H) % H; c.fillStyle = `rgba(190,240,230,${0.12 * m.z})`; c.beginPath(); c.arc(x, y, m.r * m.z * 1.5, 0, TAU); c.fill(); }
    c.save(); c.translate(W / 2 + (random() - 0.5) * this.shake, H / 2 + (random() - 0.5) * this.shake); c.scale(this.z, this.z); c.translate(-this.cam.x, -this.cam.y);
    // Warm water.
    for (const v of d.vents) { const p = 0.85 + 0.15 * sin(t * 2 + v.x), vg = c.createRadialGradient(v.x, v.y, 0, v.x, v.y, v.r * 1.25); vg.addColorStop(0, `rgba(255,150,70,${0.34 * p})`); vg.addColorStop(0.6, `rgba(220,90,40,${0.14 * p})`); vg.addColorStop(1, 'rgba(200,60,20,0)'); c.fillStyle = vg; c.beginPath(); c.arc(v.x, v.y, v.r * 1.25, 0, TAU); c.fill(); c.strokeStyle = `rgba(255,190,120,${0.18 * p})`; c.lineWidth = 2; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + t * 0.1, q = ((t * 30 + i * 40) % v.r); c.beginPath(); c.arc(v.x + cos(a) * q * 0.6, v.y - q, 3 + q * 0.03, 0, TAU); c.stroke(); } }
    // A fusion: the two membranes run together through a neck that widens as you hold on.
    if (st === 1 && me.wrap > 0) { const q = d.things.find((x) => x.k === 'kin' && hypot(x.x - me.x, x.y - me.y) < me.r + x.r + 70); if (q) { const k = min(1, me.wrap / 2.2); this.neck(me.x, me.y, me.r, q.x, q.y, q.r, min(me.r, q.r) * (0.25 + 0.6 * k)); c.strokeStyle = 'rgba(240,245,210,.9)'; c.lineWidth = 4.8; c.stroke(); c.fillStyle = 'rgba(120,170,160,.92)'; c.fill(); } }
    for (const q of d.things) if (!q.stuck) this.thing(q, d);
    // Swallowed: pulled into you, shrinking, then a bubble inside where it is digested.
    this.gone = this.gone.filter((q) => (q.t += dt) < 3.2); for (const q of this.gone) { const k = q.t / 3.2, x = q.x + cos(q.a) * q.t * 70, y = q.y + sin(q.a) * q.t * 70; c.save(); c.globalAlpha = 0.75 * (1 - k); c.translate(x, y);
      if (q.st === 0) this.bubble(q.r * 0.9, d.time, '#ffc860', 0); else if (pic('cl_me')) { c.save(); c.rotate(q.a); c.fillStyle = 'rgba(4,24,30,.5)'; c.beginPath(); c.arc(0, 0, q.r * 0.9, 0, TAU); c.fill(); c.clip(); this.spr('cl_me', q.r * 1.86); c.restore(); c.strokeStyle = 'rgba(215,250,255,.8)'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, q.r * 0.9, 0, TAU); c.stroke(); c.save(); c.translate(-q.r * 0.1, 0); this.spr('cl_nucleus', q.r * 0.6); c.restore(); } else { c.fillStyle = 'rgba(160,215,220,.18)'; c.strokeStyle = 'rgba(215,245,250,.8)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, q.r * 0.9, 0, TAU); c.fill(); c.stroke(); c.fillStyle = 'rgba(150,120,200,.5)'; c.beginPath(); c.arc(0, 0, q.r * 0.28, 0, TAU); c.fill(); }
      c.font = `${Math.round(13 / this.z)}px Georgia, serif`; c.textAlign = 'center'; c.fillStyle = '#f0e4c8'; c.fillText(q.name, 0, q.r + 18 / this.z); c.restore(); }
    this.cell(d);
    for (const q of d.things) if (q.stuck) this.thing(q, d);
    this.burst(dt);
    // Effects.
    this.fx = this.fx.filter((f) => (f.t += dt) < 0.8); c.save(); c.globalCompositeOperation = 'lighter';
    for (const f of this.fx) { const k = f.t / 0.8; c.globalAlpha = 1 - k; if (f.k === 'spark') { c.fillStyle = f.c; c.beginPath(); c.arc(f.x + cos(f.r) * k * 40, f.y + sin(f.r) * k * 40, 3 * (1 - k) + 1, 0, TAU); c.fill(); } else if (f.k === 'ring') { c.strokeStyle = f.c; c.lineWidth = 4; c.beginPath(); c.arc(me.x, me.y, me.r + k * 260, 0, TAU); c.stroke(); } else if (f.k === 'hurt') { c.strokeStyle = f.c; c.lineWidth = 6; c.beginPath(); c.arc(me.x, me.y, me.r + 6 + k * 30, 0, TAU); c.stroke(); } else if (f.k === 'dart' && f.to) { c.strokeStyle = f.c; c.lineWidth = 2; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x + (f.to.x - f.x) * min(1, k * 4), f.y + (f.to.y - f.y) * min(1, k * 4)); c.stroke(); } }
    c.restore(); c.restore();
    // The edge of what a cell can feel.
    const R = d.sight() * this.z, vg = c.createRadialGradient(W / 2, H / 2, R * 0.55, W / 2, H / 2, R * 1.35); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,4,6,.88)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
    if (d.has.has('sense')) this.sense(d);
    if (st === 0 && !d.ending) { const q = d.things.filter((x) => x.k === 'purple').sort((a, b) => hypot(a.x - me.x, a.y - me.y) - hypot(b.x - me.x, b.y - me.y))[0]; if (q && (abs((q.x - this.cam.x) * this.z) > W / 2 - 40 || abs((q.y - this.cam.y) * this.z) > H / 2 - 40)) { const a = Math.atan2(q.y - me.y, q.x - me.x), R = (me.r + 40) * this.z, p = 0.6 + 0.4 * sin(t * 5); c.save(); c.translate(W / 2, H / 2); c.fillStyle = `rgba(215,160,255,${0.55 + 0.35 * p})`; c.shadowColor = '#c890ff'; c.shadowBlur = 12; c.beginPath(); c.moveTo(cos(a) * (R + 22), sin(a) * (R + 22)); c.lineTo(cos(a + 0.16) * R, sin(a + 0.16) * R); c.lineTo(cos(a - 0.16) * R, sin(a - 0.16) * R); c.fill(); c.restore(); } }
    this.hud(d, dt);
  }
  /** The burst of a big hunter: a flash, a shock ring, shards of its torn membrane flying off, and its amber insides spilling out. */
  burst(dt: number) {
    const c = this.c; this.bursts = this.bursts.filter((b) => (b.t += dt) < 1.5); for (const b of this.bursts) { const k = b.t / 1.5, e = 1 - (1 - k) ** 3, R = b.r; c.save(); c.translate(b.x, b.y);
      { const g = c.createRadialGradient(0, 0, 0, 0, 0, R * (1.2 + 1.6 * e)); g.addColorStop(0, `rgba(200,120,40,${0.4 * (1 - k)})`); g.addColorStop(0.6, `rgba(170,90,30,${0.22 * (1 - k)})`); g.addColorStop(1, 'rgba(150,80,20,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * (1.2 + 1.6 * e), 0, TAU); c.fill(); }
      c.globalCompositeOperation = 'lighter'; if (k < 0.22) { const f = (0.22 - k) / 0.22, g = c.createRadialGradient(0, 0, 0, 0, 0, R * (1 + 2 * k)); g.addColorStop(0, `rgba(255,245,215,${0.9 * f})`); g.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * (1 + 2 * k), 0, TAU); c.fill(); }
      c.strokeStyle = `rgba(255,225,180,${0.35 * (1 - k)})`; c.lineWidth = 2.5 * (1 - k) + 0.5; c.beginPath(); c.arc(0, 0, R * (1 + 2.2 * e), 0, TAU); c.stroke();
      c.lineCap = 'round'; for (let i = 0; i < 10; i++) { const a = b.a + i / 10 * TAU + sin(i * 3.1) * 0.2, q = R * (0.95 + (1.6 + 0.8 * sin(i * 1.7)) * e), sp = 0.2 + 0.08 * sin(i * 2.3); c.strokeStyle = `rgba(255,205,140,${0.85 * (1 - k)})`; c.lineWidth = 2.6 * (1 - k * 0.6); c.beginPath(); c.arc(0, 0, q, a - sp * (1 - k * 0.5), a + sp * (1 - k * 0.5)); c.stroke(); }
      c.globalCompositeOperation = 'source-over'; for (let i = 0; i < 30; i++) { const a = b.a + i * 2.399, q = R * (0.2 + (0.6 + (i * 37 % 10) / 7) * e * 1.8), rr = 1.4 + (i % 4) * 0.8; c.fillStyle = i % 5 ? `rgba(240,180,90,${0.85 * (1 - k)})` : `rgba(255,240,200,${0.9 * (1 - k)})`; c.beginPath(); c.arc(cos(a) * q, sin(a) * q, rr * (1 - 0.4 * k), 0, TAU); c.fill(); }
      c.lineCap = 'butt'; c.restore(); }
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
    const art = !!pic('cl_me');
    if (pull <= 0) { const ex = r * (1 + 0.25 * e / 0.45), ey = r * (1 - 0.1 * e / 0.45); c.beginPath(); c.ellipse(0, 0, ex, ey, 0, 0, TAU); if (art) { c.save(); c.shadowColor = 'rgba(130,235,255,.5)'; c.shadowBlur = 22; c.fillStyle = 'rgba(4,24,30,.55)'; c.fill(); c.restore(); c.save(); c.clip(); this.spr('cl_me', ex * 2.06, ey * 2.06); c.restore(); } else c.fill(); c.stroke(); }
    else { // Round 40: one body pinching through a neck of membrane that thins and snaps, not two hard circles.
      const rr = r * w, waist = rr * 0.8 * (1 - pull) ** 0.8, joined = pull < 0.97; c.lineWidth = 4.8; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * sep, 0, rr, 0, TAU); c.stroke(); } if (joined) { this.neck(-sep, 0, rr, sep, 0, rr, waist); c.stroke(); }
      c.fillStyle = '#2f6f79'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * sep, 0, rr, 0, TAU); c.fill(); } if (joined) { this.neck(-sep, 0, rr, sep, 0, rr, waist); c.fill(); }
      if (art) for (const s of [-1, 1]) { c.save(); c.beginPath(); c.arc(s * sep, 0, rr, 0, TAU); c.clip(); c.translate(s * sep, 0); this.spr('cl_me', rr * 2.06); c.restore(); }
      for (const s of [-1, 1]) { const g = c.createRadialGradient(s * sep - rr * 0.35, -rr * 0.4, 0, s * sep, 0, rr); g.addColorStop(0, 'rgba(220,250,245,.35)'); g.addColorStop(1, 'rgba(220,250,245,0)'); c.fillStyle = g; c.beginPath(); c.arc(s * sep, 0, rr, 0, TAU); c.fill(); } c.lineWidth = 2.4; }
    const lined = min(1, e / 0.3), apart = min(1, max(0, (e - 0.3) / 0.35)), pole = r * 0.62 + sep;
    c.strokeStyle = 'rgba(205,185,255,.35)'; c.lineWidth = 1; if (e > 0.2 && e < 0.85) for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(-pole, 0); c.quadraticCurveTo(0, i * r * 0.16, pole, 0); c.stroke(); }
    if (e < 0.8) { c.fillStyle = '#c8a0ff'; for (let i = 0; i < 4; i++) { const y = (i - 1.5) * r * 0.16 * lined + (1 - lined) * sin(i * 2.1) * r * 0.25, x = (1 - lined) * cos(i * 1.7) * r * 0.25; for (const s of [-1, 1]) { c.save(); c.translate(x + s * (apart * pole * 0.85 + 2), y); c.rotate(0.3 * (1 - apart)); c.fillRect(-r * 0.09, -r * 0.03, r * 0.18, r * 0.06); c.restore(); } } }
    else { c.fillStyle = 'rgba(150,120,200,.55)'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * sep, 0, r * 0.28 * min(1, (e - 0.8) / 0.2 + 0.4), 0, TAU); c.fill(); } }
  }
  sense(d: Deep) { const { c, cv } = this, me = d.me, food = d.things.filter((q) => (q.k === 'base' || q.k === 'fat' || q.k === 'bact' || q.k === 'alga') && !d.vents.some((v) => hypot(q.x - v.x, q.y - v.y) < v.r)).sort((a, b) => hypot(a.x - me.x, a.y - me.y) - hypot(b.x - me.x, b.y - me.y)).slice(0, 3); c.save(); c.translate(cv.width / 2, cv.height / 2); for (const q of food) { const a = Math.atan2(q.y - me.y, q.x - me.x), R = (me.r + 34) * this.z; c.fillStyle = 'rgba(180,255,200,.5)'; c.beginPath(); c.moveTo(cos(a) * (R + 14), sin(a) * (R + 14)); c.lineTo(cos(a + 0.12) * R, sin(a + 0.12) * R); c.lineTo(cos(a - 0.12) * R, sin(a - 0.12) * R); c.fill(); } c.restore(); }
  thing(q: Thing, d: Deep) {
    const c = this.c, t = d.time + q.id; c.save(); c.translate(q.x, q.y); c.rotate(q.a); if (q.k !== 'base' && q.k !== 'fat' && q.k !== 'amoeba' && q.k !== 'foram') { const s = 1 + 0.16 * min(1, hypot(q.vx, q.vy) / 220); c.scale(s, 1 / s); }
    switch (q.k) {
      case 'base': if (d.stage) { const col = LETTER[q.c], g = c.createRadialGradient(-q.r * 0.3, -q.r * 0.3, 0, 0, 0, q.r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, col); g.addColorStop(1, 'rgba(40,40,60,.6)'); c.shadowColor = col; c.shadowBlur = 10; c.fillStyle = g; c.beginPath(); c.arc(0, 0, q.r * 0.8, 0, TAU); c.fill(); c.shadowBlur = 0; break; } { const col = LETTER[q.c]; c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 10; c.beginPath(); c.arc(0, 0, q.r, 0, TAU); c.fill(); c.shadowBlur = 0; c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.moveTo(q.r, 0); c.lineTo(q.r + 5, 0); c.stroke(); break; }
      case 'fat': if (d.stage) { c.rotate(-q.a); const g = c.createRadialGradient(-q.r * 0.35, -q.r * 0.35, 0, 0, 0, q.r); g.addColorStop(0, 'rgba(255,250,225,.95)'); g.addColorStop(0.45, 'rgba(248,206,110,.8)'); g.addColorStop(1, 'rgba(190,120,40,.75)'); c.shadowColor = 'rgba(255,200,110,.6)'; c.shadowBlur = 8; c.fillStyle = g; c.beginPath(); c.arc(0, 0, q.r, 0, TAU); c.fill(); c.shadowBlur = 0; c.strokeStyle = 'rgba(255,240,200,.7)'; c.lineWidth = 0.8; c.stroke(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(-q.r * 0.35, -q.r * 0.4, q.r * 0.28, q.r * 0.15, -0.6, 0, TAU); c.fill(); break; } { const g = this.c.createRadialGradient(-2, -2, 0, 0, 0, q.r); g.addColorStop(0, '#fff6c8'); g.addColorStop(1, 'rgba(230,190,80,.5)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, q.r, 0, TAU); c.fill(); break; }
      case 'cheat': { c.strokeStyle = '#ff4a5a'; c.shadowColor = '#ff2040'; c.shadowBlur = 8; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 10; i++) { const x = -12 + i * 2.6, y = sin(i * 1.2 + t * 9) * 4; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.fillStyle = '#ffb0b8'; c.beginPath(); c.arc(14, 0, 3, 0, TAU); c.fill(); break; }
      case 'rival': this.bubble(q.r, t, '#ffb08a', q.got, () => this.blob(q.r, q.r, t, q.id, 0.05)); break;
      case 'kin': if (this.painted(q, d, t)) break; { const p = 0.5 + 0.5 * sin(t * 4); c.strokeStyle = `rgba(255,220,140,${0.35 + 0.35 * p})`; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.arc(0, 0, q.r * 1.8, 0, TAU); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(200,215,160,.22)'; c.strokeStyle = 'rgba(255,235,180,.9)'; c.lineWidth = 2.4; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = q.r * (1 + 0.04 * sin(a * 3 + t * 1.5)); i ? c.lineTo(cos(a) * r, sin(a) * r) : c.moveTo(cos(a) * r, sin(a) * r); } c.closePath(); c.fill(); c.stroke(); c.fillStyle = 'rgba(190,150,230,.6)'; c.beginPath(); c.arc(0, 0, q.r * 0.3, 0, TAU); c.fill(); break; }
      case 'purple': { if (d.stage === 0) { const gg = c.createRadialGradient(0, 0, 0, 0, 0, q.r * 2.6); gg.addColorStop(0, `rgba(200,120,255,${0.35 + 0.15 * sin(t * 3)})`); gg.addColorStop(1, 'rgba(200,120,255,0)'); c.fillStyle = gg; c.beginPath(); c.arc(0, 0, q.r * 2.6, 0, TAU); c.fill(); } this.mito(q.r, t); break; }
      case 'bact': if (!this.spr('cl_bact', q.r * 2.7)) this.rod(q.r, '#7f9a4a', '#c8dc90'); break;
      case 'blue': if (this.spr('cl_blue', q.r * 5.4)) break; { c.fillStyle = '#3fc6b0'; for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(i * q.r * 0.9, sin(i + t) * 2, q.r * 0.5, 0, TAU); c.fill(); } break; }
      case 'spiro': if (d.stage) { const L = q.r * 1.7, n = 40; c.lineCap = 'round'; c.shadowColor = 'rgba(190,220,255,.6)'; c.shadowBlur = 6; for (const [o, col, lw] of [[0, 'rgba(150,175,230,.55)', 2.6], [PI, 'rgba(235,245,255,.85)', 1.6]] as [number, string, number][]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let i = 0; i <= n; i++) { const k = i / n, x = -L + k * L * 2, y = sin(k * PI * 7 - t * 10 + o) * q.r * 0.32 * sin(k * PI) ** 0.3; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } c.shadowBlur = 0; c.lineCap = 'butt'; break; } { c.strokeStyle = '#e0e8ff'; c.lineWidth = 2.2; c.beginPath(); for (let i = 0; i <= 24; i++) { const x = -q.r * 1.6 + i * q.r * 0.135, y = sin(i * 1.1 - t * 10) * q.r * 0.35; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); break; }
      case 'alga': if (this.painted(q, d, t)) break; { c.fillStyle = 'rgba(80,190,90,.55)'; c.strokeStyle = '#a8f0a0'; c.lineWidth = 1.5; this.blob(q.r * 1.15, q.r * 0.9, t, q.id, 0.06); c.fill(); c.stroke(); c.fillStyle = '#2f8a3a'; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(cos(i * 1.6) * q.r * 0.45, sin(i * 1.6) * q.r * 0.45, q.r * 0.25, q.r * 0.14, i, 0, TAU); c.fill(); } c.strokeStyle = 'rgba(220,255,220,.7)'; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i <= 14; i++) { const x = q.r + i * 1.6, y = sin(i * 0.6 - t * 9) * i * 0.3; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.fillStyle = '#ff3b3b'; c.beginPath(); c.arc(q.r * 0.55, -q.r * 0.2, q.r * 0.18, 0, TAU); c.fill(); break; }
      case 'foram': if (this.painted(q, d, t)) break; { c.rotate(-q.a + q.id); c.fillStyle = 'rgba(240,225,190,.55)'; c.strokeStyle = '#f4e6c4'; c.lineWidth = 1.3; for (let k = 0; k < 7; k++) { const a = k * 0.9, rr = q.r * (0.22 + k * 0.07), x = cos(a) * q.r * (0.1 + k * 0.08), y = sin(a) * q.r * (0.1 + k * 0.08); c.beginPath(); c.arc(x, y, rr, 0, TAU); c.fill(); c.stroke(); } c.strokeStyle = 'rgba(240,230,200,.35)'; c.lineWidth = 0.8; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; c.beginPath(); c.moveTo(cos(a) * q.r, sin(a) * q.r); c.lineTo(cos(a) * q.r * 1.7, sin(a) * q.r * 1.7); c.stroke(); } break; }
      case 'prey': if (this.painted(q, d, t)) break; { { const pg = c.createRadialGradient(-q.r * 0.4, -q.r * 0.3, 0, 0, 0, q.r * 1.5); pg.addColorStop(0, 'rgba(230,248,255,.5)'); pg.addColorStop(1, 'rgba(160,205,225,.3)'); c.fillStyle = pg; } c.strokeStyle = '#d8f4ff'; c.lineWidth = 1.5; this.blob(q.r * 1.5, q.r, t, q.id, 0.05); c.fill(); c.stroke(); c.fillStyle = 'rgba(120,150,200,.35)'; c.beginPath(); c.ellipse(q.r * 0.5, q.r * 0.25, q.r * 0.25, q.r * 0.14, 0.4, 0, TAU); c.fill(); this.hairs(q.r * 1.5, q.r, 18, t, 'rgba(220,245,255,.6)'); c.fillStyle = 'rgba(120,150,200,.6)'; c.beginPath(); c.arc(-2, 0, q.r * 0.35, 0, TAU); c.fill(); break; }
      case 'didi': if (this.painted(q, d, t)) break; { if (q.t % 3 > 2.2) { const w = (q.t % 3 - 2.2) / 0.8; c.strokeStyle = `rgba(255,90,70,${0.25 + 0.6 * w})`; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, q.r * (1.5 - 0.3 * w), 0, TAU); c.stroke(); c.fillStyle = `rgba(255,120,90,${0.5 * w})`; c.beginPath(); c.arc(q.r * 1.4, 0, q.r * 0.3, 0, TAU); c.fill(); } { const dg = c.createRadialGradient(-q.r * 0.4, -q.r * 0.4, 0, 0, 0, q.r * 1.2); dg.addColorStop(0, 'rgba(240,200,150,.7)'); dg.addColorStop(1, 'rgba(190,130,80,.5)'); c.fillStyle = dg; } c.strokeStyle = '#f0c890'; c.lineWidth = 2; this.blob(q.r * 1.15, q.r, t, q.id, 0.045); c.fill(); c.stroke(); for (const k of [-0.45, 0.35]) { c.strokeStyle = 'rgba(255,230,190,.8)'; c.lineWidth = 1.4; for (let i = -6; i <= 6; i++) { const y = i / 6 * q.r * 0.95, x = k * q.r * 1.15; c.beginPath(); c.moveTo(x, y); c.lineTo(x + sin(t * 14 + i) * 6, y); c.stroke(); } } c.fillStyle = '#f6d8b0'; c.beginPath(); c.moveTo(q.r * 1.1, -q.r * 0.25); c.lineTo(q.r * 1.6, 0); c.lineTo(q.r * 1.1, q.r * 0.25); c.fill(); break; }
      case 'amoeba': if (this.painted(q, d, t)) break; { c.rotate(-q.a); c.fillStyle = 'rgba(170,180,190,.32)'; c.strokeStyle = 'rgba(220,230,235,.7)'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = q.r * (1 + 0.22 * sin(a * 3 + t * 0.8) + 0.12 * sin(a * 5 - t * 1.3)); i ? c.lineTo(cos(a) * r, sin(a) * r) : c.moveTo(cos(a) * r, sin(a) * r); } c.closePath(); c.fill(); c.stroke(); c.fillStyle = 'rgba(90,100,120,.5)'; c.beginPath(); c.arc(q.r * 0.2, -q.r * 0.1, q.r * 0.28, 0, TAU); c.fill(); break; }
    }
    c.restore();
  }
  /** Round 41: the painted cells, each made to move as it lives: a dark lens under it so it reads on the mat, then the painting, then what
   *  moves (a Euglena's whip, an amoeba's flowing, a Paramecium's ripple, a foram's slow turn). The Didinium shows its mouth, glowing, at the
   *  front (the end that bites), and when it is bitten from behind it flinches, flashes, pales and shrinks, and its back tears open and leaks. */
  painted(q: Thing, d: Deep, t: number) {
    const c = this.c, r = q.r, lens = (rx: number, ry: number, x = 0, a = 0.32) => { c.fillStyle = `rgba(2,14,16,${a})`; c.beginPath(); c.ellipse(x, 0, rx, ry, 0, 0, TAU); c.fill(); };
    switch (q.k) {
      case 'prey': { if (!pic('cl_prey')) return false; lens(r * 1.55, r * 0.68); const b = 0.025 * sin(t * 5); c.scale(1 + b, 1 - b); return this.spr('cl_prey', r * 3.5); }
      case 'alga': { if (!pic('cl_alga')) return false; lens(r * 1.5, r * 0.42, 0, 0.25);
        // Euglena's one whip leads from the front and pulls.
        c.strokeStyle = 'rgba(220,255,215,.6)'; c.lineWidth = 1.1; c.beginPath(); for (let i = 0; i <= 20; i++) { const x = r * 1.55 + i * r * 0.11, y = sin(i * 0.5 - t * 11) * i * r * 0.018; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
        const b = 0.04 * sin(t * 1.7); c.scale(1 - b, 1 + b * 1.5); return this.spr('cl_alga', r * 3.3); }
      case 'foram': { if (!pic('cl_foram')) return false; c.rotate(-q.a + q.id + t * 0.04); lens(r * 1.05, r * 1.05, 0, 0.3); return this.spr('cl_foram', r * 4.6); }
      case 'amoeba': { if (!pic('cl_amoeba')) return false; c.rotate(-q.a + q.id * 0.7 + sin(t * 0.13) * 0.4); const b = 0.07 * sin(t * 0.7), e = 0.05 * sin(t * 1.1 + 1); lens(r * 1.0, r * 1.0, 0, 0.22); c.scale(1 + b, 1 - b + e); return this.spr('cl_amoeba', r * 2.7); }
      case 'kin': { if (!pic('cl_me')) return false; const p = 0.5 + 0.5 * sin(t * 4); c.strokeStyle = `rgba(255,220,140,${0.3 + 0.35 * p})`; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.arc(0, 0, r * 1.8, 0, TAU); c.stroke(); c.setLineDash([]);
        c.save(); c.shadowColor = 'rgba(255,215,140,.55)'; c.shadowBlur = 18; c.fillStyle = 'rgba(14,26,12,.45)'; this.blob(r, r, t, q.id, 0.04); c.fill(); c.restore(); c.save(); c.clip(); this.spr('cl_me', r * 2.08); c.fillStyle = 'rgba(255,200,110,.16)'; c.fillRect(-r, -r, r * 2, r * 2); c.restore();
        c.strokeStyle = 'rgba(255,232,180,.85)'; c.lineWidth = 1.6; c.stroke(); c.save(); c.translate(-r * 0.1, 0); c.rotate(t * 0.2); this.spr('cl_nucleus', r * 0.62); c.restore(); return true; }
      case 'didi': { if (!pic('cl_didi')) return false; const bit = q.bit ?? 0, ow = q.ow ?? 9, fl = ow < 0.4 ? sin(ow * 45) * (0.4 - ow) * 0.3 : 0, warn = q.t % 3 > 2.2 ? (q.t % 3 - 2.2) / 0.8 : 0, W = r * 3.1;
        c.scale(1 - 0.16 * bit + fl, 1 - 0.16 * bit - fl); lens(r * 1.3, r * 0.95, -r * 0.2, 0.36);
        // The striking end: a mouth that glows hot, brighter as it is about to strike, so you can read which end is dangerous.
        { const mx = r * 1.47, R = r * (0.42 + 0.35 * warn), p = 0.75 + 0.25 * sin(t * 6), g = c.createRadialGradient(mx, 0, 0, mx, 0, R); g.addColorStop(0, `rgba(255,90,60,${(0.5 + 0.45 * warn) * p})`); g.addColorStop(1, 'rgba(255,60,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(mx, 0, R, 0, TAU); c.fill(); }
        c.globalAlpha = 1 - 0.4 * bit; this.spr('cl_didi', W); c.globalAlpha = 1;
        { const mx = r * 1.47; c.fillStyle = 'rgba(40,6,4,.85)'; c.beginPath(); c.ellipse(mx, 0, r * 0.07, r * 0.13 + r * 0.05 * warn, 0, 0, TAU); c.fill(); c.strokeStyle = `rgba(255,150,110,${0.7 + 0.3 * warn})`; c.lineWidth = 1.2; c.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.32, L = r * (0.16 + 0.1 * warn); c.beginPath(); c.moveTo(mx + cos(a) * r * 0.12, sin(a) * r * 0.16); c.lineTo(mx + cos(a) * (r * 0.12 + L), sin(a) * (r * 0.16 + L)); c.stroke(); } c.lineCap = 'butt'; }
        if (warn > 0) { c.strokeStyle = `rgba(255,100,70,${0.25 + 0.6 * warn})`; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r * (1.75 - 0.25 * warn), -0.8, 0.8); c.stroke(); }
        if (ow < 0.2) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (0.2 - ow) / 0.2 * 0.55; this.spr('cl_didi', W); c.restore(); }
        if (bit > 0) { // The tear at the back, opening as it is eaten, and its insides leaking out of it.
          const bx = -r * 1.08, h = r * (0.16 + 0.4 * bit), w = r * (0.08 + 0.16 * bit), rent = () => { c.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, j = 1 + 0.16 * sin(i * 5.3 + q.id) + 0.1 * sin(i * 11.7), x = bx + cos(a) * w * j, y = sin(a) * h * j; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); };
          { const g = c.createRadialGradient(bx, 0, 0, bx, 0, h * 1.6); g.addColorStop(0, `rgba(120,40,10,${0.35 + 0.3 * bit})`); g.addColorStop(1, 'rgba(120,40,10,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(bx, 0, w * 2.6, h * 1.5, 0, 0, TAU); c.fill(); }
          rent(); const g2 = c.createRadialGradient(bx, 0, 0, bx, 0, h); g2.addColorStop(0, 'rgba(18,6,2,.85)'); g2.addColorStop(0.7, 'rgba(60,22,8,.7)'); g2.addColorStop(1, 'rgba(160,80,30,.5)'); c.fillStyle = g2; c.fill(); c.strokeStyle = 'rgba(255,214,160,.75)'; c.lineWidth = 1; c.stroke();
          c.strokeStyle = 'rgba(255,205,150,.6)'; c.lineWidth = 0.9; for (let k = 0; k < 5; k++) { const a = PI * 0.6 + k * 0.2, x = bx + cos(a) * w, y = sin(a) * h * (k % 2 ? 1 : -1); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - w * 0.8, y * 1.15, x - w * (1.2 + 0.4 * sin(t * 3 + k)), y * 1.05 + sin(t * 4 + k) * r * 0.03); c.stroke(); }
          for (let k = 0; k < 9; k++) { const ph = (t * 0.9 + k / 9) % 1, x = bx - ph * r * (0.6 + bit), y = sin(k * 2.3) * h * 0.8 + sin(k * 1.7) * ph * r * 0.5; c.fillStyle = `rgba(240,175,85,${(1 - ph) * (0.5 + 0.5 * bit)})`; c.beginPath(); c.arc(x, y, r * (0.035 + 0.025 * (k % 3)) * (1 - ph * 0.5), 0, TAU); c.fill(); } }
        return true; }
    }
    return false;
  }
  rod(r: number, a: string, b: string) { const c = this.c; c.fillStyle = a; c.strokeStyle = b; c.lineWidth = 1.5; c.beginPath(); c.roundRect(-r * 1.2, -r * 0.55, r * 2.4, r * 1.1, r * 0.55); c.fill(); c.stroke(); }
  hairs(rx: number, ry: number, n: number, t: number, col: string) { const c = this.c; c.strokeStyle = col; c.lineWidth = 1; for (let i = 0; i < n; i++) { const a = i / n * TAU, x = cos(a) * rx, y = sin(a) * ry, w = sin(t * 12 + i * 0.7) * 0.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + cos(a + w) * 7, y + sin(a + w) * 7); c.stroke(); } }
  /** A bubble of fat with RNA coiled inside: what you are in first life, and what your rivals are. */
  bubble(r: number, t: number, col: string, fill: number, path?: () => void, ox = 0, oy = 0) {
    const c = this.c, g = c.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r); g.addColorStop(0, 'rgba(220,250,255,.22)'); g.addColorStop(0.85, 'rgba(120,200,215,.08)'); g.addColorStop(1, 'rgba(200,245,255,.35)'); c.fillStyle = g; if (path) path(); else { c.beginPath(); c.arc(0, 0, r, 0, TAU); } c.fill();
    c.strokeStyle = 'rgba(210,245,255,.75)'; c.lineWidth = 2; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, r * 0.8, PI * 1.1, PI * 1.45); c.stroke(); c.save(); c.translate(ox, oy);
    // The strand: a chain of glowing beads, one more for every letter taken in, as in the films.
    const n = 12 + min(14, floor(fill / 2)), b = r * 0.095; c.shadowColor = col; c.shadowBlur = 10; for (let i = 0; i < n; i++) { const k = i / (n - 1), y = (k - 0.5) * r * 1.15, x = sin(k * PI * 2.4 + t * 0.8) * r * 0.26; c.fillStyle = col; c.beginPath(); c.arc(x, y, b, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,250,220,.7)'; c.beginPath(); c.arc(x - b * 0.3, y - b * 0.3, b * 0.4, 0, TAU); c.fill(); } c.shadowBlur = 0; c.restore();
  }
  cell(d: Deep) {
    const c = this.c, me = d.me, h = d.has, t = d.time, r = me.r; c.save(); c.translate(me.x, me.y);
    if (h.has('toxin')) { c.fillStyle = `rgba(190,90,255,${0.1 + 0.05 * sin(t * 3)})`; c.beginPath(); c.arc(0, 0, r * 1.5, 0, TAU); c.fill(); }
    if (me.wrap > 0) { c.strokeStyle = '#e6c8ff'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, r + 14, -PI / 2, -PI / 2 + TAU * min(1, me.wrap / 2.2)); c.stroke(); }
    c.rotate(me.a);
    if (this.split > 0) { this.split = max(0, this.split - this.dt0); this.dividing(d); c.restore(); return; }
    const wob = d.stage && h.has('pseudo') ? 0.12 : d.stage ? 0.03 : 0.02, R = (a: number) => this.rad(a, r, t, wob), art = d.stage === 1 && !!pic('cl_me') && !!pic('cl_nucleus');
    /* Round 41 (Collins saw this as "a second pale ghost cell"): each colony cell that stayed is a whole painted cell joined to you by a bridge
     * of membrane, as a choanoflagellate rosette is, touching you behind; not a faint disc floating loose. */
    if (art) for (let i = 1; i < d.cells; i++) { const a = PI + (i % 2 ? 1 : -1) * (0.5 + 0.45 * Math.ceil(i / 2) - 0.45), rr = r * 0.8, q = R(a) + rr * (0.82 + 0.45 * floor((i - 1) / 2)), x = cos(a) * q, y = sin(a) * q, w = 0.05 * sin(t * 1.3 + i);
      this.neck(0, 0, r * 0.9, x, y, rr, rr * (0.42 + 0.05 * sin(t * 2 + i))); c.fillStyle = 'rgba(60,140,150,.45)'; c.fill(); c.strokeStyle = 'rgba(215,250,255,.3)'; c.lineWidth = 1.2; c.stroke();
      c.save(); c.translate(x, y); c.rotate(t * 0.1 + i * 2); c.save(); c.shadowColor = 'rgba(130,235,255,.45)'; c.shadowBlur = 16; c.fillStyle = 'rgba(4,24,30,.55)'; this.blob(rr * (1 + w), rr * (1 - w), t, i * 3, 0.04); c.fill(); c.restore();
      c.save(); c.clip(); c.scale(1 + w, 1 - w); this.spr('cl_me', rr * 2.08); c.restore(); c.strokeStyle = 'rgba(210,250,255,.85)'; c.lineWidth = 1.6; c.stroke();
      if (h.has('cilia')) this.hairs(rr, rr, 60, me.spin + i, 'rgba(225,250,255,.4)'); c.translate(-rr * 0.1, 0); c.rotate(t * 0.15); this.spr('cl_nucleus', rr * 0.62); c.restore(); }
    else for (let i = 1; i < d.cells; i++) { const a = PI + (i % 2 ? 1 : -1) * (0.5 + 0.45 * Math.ceil(i / 2) - 0.45), q = r * (1.5 + 0.35 * floor((i - 1) / 2)), x = cos(a) * q, y = sin(a) * q, w = 0.05 * sin(t * 1.3 + i); c.fillStyle = 'rgba(160,215,220,.18)'; c.strokeStyle = 'rgba(215,245,250,.7)'; c.lineWidth = 2; c.save(); c.translate(x, y); this.blob(r * (0.82 + w), r * (0.82 - w), t, i * 3, 0.05); c.restore(); c.fill(); c.stroke(); c.strokeStyle = 'rgba(215,245,250,.35)'; c.beginPath(); c.moveTo(x * 0.62, y * 0.62); c.lineTo(x * 0.4, y * 0.4); c.stroke(); c.fillStyle = 'rgba(150,120,200,.45)'; c.beginPath(); c.arc(x, y, r * 0.22, 0, TAU); c.fill(); }
    // Tails and hairs first, so the body sits over them. Round 41: each starts on the soft membrane, wherever it is now.
    const bk = R(PI);
    if (h.has('motor')) { c.strokeStyle = 'rgba(230,250,255,.8)'; c.lineWidth = 2.4; c.beginPath(); for (let i = 0; i <= 26; i++) { const x = -bk - i * 2.4, y = sin(i * 0.55 - me.spin * 8) * (2 + i * 0.25); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
    /* Collins: "the cell is swimming in the direction of the flagella, which is super wrong": the whip trails behind and pushes (its wave runs away from the body), as in sperm and chytrids. */
    if (h.has('whip')) { const L = d.lv('whip'), wy = (i: number) => sin(i * 0.35 - me.spin * 10) * i * 0.35; c.strokeStyle = 'rgb(222,240,246)'; c.lineCap = 'round'; for (let i = 0; i < 34; i++) { c.lineWidth = (L > 1 ? 3.8 : 3) * (1 - i / 40); c.beginPath(); c.moveTo(-bk - i * 2.6, wy(i)); c.lineTo(-bk - (i + 1) * 2.6, wy(i + 1)); c.stroke(); } c.lineCap = 'butt';
      if (L > 1) { c.strokeStyle = 'rgba(40,90,110,.8)'; c.lineWidth = 0.9; c.beginPath(); for (let i = 0; i <= 34; i++) { const x = -bk - i * 2.6, y = wy(i); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
        // The 9+2 seen end on, beside the root of the whip.
        const ax = -bk - 8, ay = -r * 0.62, ar = max(4, r * 0.17); c.save(); c.globalAlpha *= 0.7; c.fillStyle = 'rgba(15,40,50,.75)'; c.strokeStyle = 'rgba(240,250,255,.8)'; c.lineWidth = 1; c.beginPath(); c.arc(ax, ay, ar, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#e8f8ff'; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; for (const o of [-0.13, 0.13]) { c.beginPath(); c.arc(ax + cos(a + o) * ar * 0.7, ay + sin(a + o) * ar * 0.7, ar * 0.1, 0, TAU); c.fill(); } } for (const o of [-1, 1]) { c.beginPath(); c.arc(ax + o * ar * 0.16, ay, ar * 0.1, 0, TAU); c.fill(); } c.restore(); }
      if (L > 2) { c.strokeStyle = 'rgba(240,250,255,.55)'; c.lineWidth = 0.8; for (let i = 3; i <= 33; i += 2) { const x = -bk - i * 2.6, y = wy(i), dy = wy(i + 1) - y, n = hypot(2.6, dy), nx = -dy / n, ny = 2.6 / n; c.beginPath(); c.moveTo(x - nx * 5, y - ny * 5); c.lineTo(x + nx * 5, y + ny * 5); c.stroke(); } } }
    if (h.has('pili')) { c.strokeStyle = 'rgba(220,240,230,.6)'; c.lineWidth = 1; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3; const q = R(a); c.beginPath(); c.moveTo(cos(a) * q, sin(a) * q); c.lineTo(cos(a) * (q + 16 + 6 * sin(t * 3 + i)), sin(a) * (q + 16)); c.stroke(); } }
    if (h.has('cilia')) { const L = d.lv('cilia'), n = L > 1 ? 160 : 120, len = r * (L > 1 ? 0.2 : 0.16) + 3, ph = me.spin * 12 + t * 2;
      /* Round 41: a fur of fine hairs standing on the soft membrane, each bending back and forth with the next a little behind it, so waves run round you (metachronal waves). */
      c.strokeStyle = L > 1 ? 'rgba(230,252,255,.6)' : 'rgba(225,250,255,.5)'; c.lineWidth = 0.8; c.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU, q = R(a) - 1, b = 0.6 * sin(a * 9 - ph), x = cos(a) * q, y = sin(a) * q; c.moveTo(x, y); c.quadraticCurveTo(x + cos(a + b * 0.3) * len * 0.55, y + sin(a + b * 0.3) * len * 0.55, x + cos(a + b) * len, y + sin(a + b) * len); } c.stroke();
      if (L > 1) { c.fillStyle = 'rgba(230,250,255,.5)'; for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, q = R(a) * 0.93; c.beginPath(); c.arc(cos(a) * q, sin(a) * q, 0.9, 0, TAU); c.fill(); } }
      if (L > 2) { c.strokeStyle = 'rgba(240,250,255,.9)'; c.lineWidth = 2; c.lineCap = 'round'; for (let k = 0; k < 6; k++) { const a = PI / 2 + (k - 2.5) * 0.32, sw = sin(t * 7 + k * 1.3) * 0.3; for (const side of [1, -1]) { const aa = side * a, q = R(aa); c.beginPath(); c.moveTo(cos(aa) * q, sin(aa) * q); c.lineTo(cos(aa + sw * side * 0.6) * (q + 12), sin(aa + sw * side * 0.6) * (q + 12)); c.stroke(); } } c.lineCap = 'butt'; } }
    if (d.stage === 0) { { const gg = c.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 1.7); gg.addColorStop(0, 'rgba(255,220,150,.16)'); gg.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = gg; c.beginPath(); c.arc(0, 0, r * 1.7, 0, TAU); c.fill(); } this.bubble(r, t, '#ffc860', me.got, () => this.memb(r, t, 0.02), this.still ? 0 : this.sb.sx, this.still ? 0 : this.sb.sy); if (!this.still) { this.engulf(d, r); c.save(); c.translate(this.sb.sx, this.sb.sy); this.vacuoles(d, r); c.restore(); } if (d.ending > 0) { const k = min(1, d.ending / 1.2), p = 0.6 + 0.4 * sin(t * 5), gg = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.6); gg.addColorStop(0, `rgba(210,140,255,${0.55 * k * p})`); gg.addColorStop(1, 'rgba(210,140,255,0)'); c.fillStyle = gg; c.beginPath(); c.arc(0, 0, r * 1.6, 0, TAU); c.fill(); c.save(); c.translate(r * 0.6 * (1 - k), r * 0.15); c.rotate(t * 0.6); c.shadowColor = '#d9a8ff'; c.shadowBlur = 16 * k; this.mito(r * 0.3, t); c.shadowBlur = 0; c.restore(); } if (h.has('wall')) { c.strokeStyle = 'rgba(200,180,140,.8)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, r + 4, 0, TAU); c.stroke(); } if (h.has('pump')) { c.fillStyle = '#ffb070'; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; c.beginPath(); c.arc(cos(a) * r, sin(a) * r, 2.2, 0, TAU); c.fill(); } } if (h.has('dna')) { c.strokeStyle = 'rgba(150,200,255,.7)'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, r * 0.3, 0, TAU); c.stroke(); } }
    else {
      // A true cell: membrane, a nucleus, and what lives inside.
      const edge = (k: number) => this.memb(r, t, wob, k);
      if (art) { /* Round 41: the painted cell, squashed as the soft body is and cut to its outline, over a dark lens so it reads on the mat; lit from
         * the upper left of the screen whichever way you face (a sheen, a glint, a bright rim on that side). */
        const sq = this.still ? 1 : this.sb.s, lx = cos(me.a) * -0.7 + sin(me.a) * -0.7, ly = -sin(me.a) * -0.7 + cos(me.a) * -0.7;
        c.save(); c.shadowColor = 'rgba(130,235,255,.5)'; c.shadowBlur = 22; c.fillStyle = 'rgba(4,24,30,.55)'; edge(1); c.fill(); c.restore();
        c.save(); edge(1); c.clip(); { const cg = c.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.5); cg.addColorStop(0, 'rgba(60,140,150,.3)'); cg.addColorStop(1, 'rgba(110,200,205,.55)'); c.fillStyle = cg; c.fillRect(-r * 2, -r * 2, r * 4, r * 4); } c.save(); c.scale(sq, 1 / sq); this.spr('cl_me', r * 2.2); c.restore();
        const sg = c.createRadialGradient(lx * r * 0.6, ly * r * 0.6, 0, lx * r * 0.6, ly * r * 0.6, r); sg.addColorStop(0, 'rgba(235,255,255,.2)'); sg.addColorStop(1, 'rgba(235,255,255,0)'); c.fillStyle = sg; c.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 3.2);
        const dg = c.createRadialGradient(-lx * r * 0.7, -ly * r * 0.7, 0, -lx * r * 0.7, -ly * r * 0.7, r * 0.9); dg.addColorStop(0, 'rgba(0,18,24,.3)'); dg.addColorStop(1, 'rgba(0,18,24,0)'); c.fillStyle = dg; c.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 3.2); c.restore();
        const rg = c.createLinearGradient(lx * r, ly * r, -lx * r, -ly * r); rg.addColorStop(0, 'rgba(235,255,255,.95)'); rg.addColorStop(0.5, 'rgba(170,235,245,.55)'); rg.addColorStop(1, 'rgba(120,210,230,.35)'); c.strokeStyle = rg; c.lineWidth = 2; edge(1); c.stroke();
        c.save(); c.translate(lx * r * 0.62, ly * r * 0.62); c.rotate(Math.atan2(ly, lx) + PI / 2); c.fillStyle = 'rgba(255,255,255,.42)'; c.beginPath(); c.ellipse(0, 0, r * 0.2, r * 0.055, 0, 0, TAU); c.fill(); c.restore(); }
      else {      { c.save(); c.shadowColor = 'rgba(150,240,255,.45)'; c.shadowBlur = 18; const cg = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.05, 0, 0, r * 1.05); cg.addColorStop(0, 'rgba(215,250,245,.42)'); cg.addColorStop(0.6, 'rgba(140,205,210,.26)'); cg.addColorStop(1, 'rgba(90,170,190,.34)'); c.fillStyle = cg; edge(1); c.fill(); c.restore(); }
      c.strokeStyle = 'rgba(225,252,255,.92)'; c.lineWidth = 2.4; edge(1); c.stroke(); c.strokeStyle = 'rgba(170,230,240,.3)'; c.lineWidth = 1.2; edge(0.92); c.stroke(); } if (!this.still) this.engulf(d, r);
      if (h.has('shell')) this.test(r, t, wob, d.lv('shell'));
      if (h.has('mouth')) { const L = d.lv('mouth'), fr = R(0); c.fillStyle = 'rgba(10,30,35,.8)'; c.beginPath(); c.moveTo(fr * 1.01, -r * 0.2); c.quadraticCurveTo(fr - r * 0.45, 0, fr * 1.01, r * 0.2); c.fill();
        if (L > 1) { c.strokeStyle = 'rgba(230,250,255,.5)'; c.lineWidth = 0.9; for (let k = 0; k < 7; k++) { const y = (k - 3) * r * 0.07, b = sin(t * 12 - k * 0.9) * r * 0.08; c.beginPath(); c.moveTo(fr * 0.97, y * 1.4); c.lineTo(fr - r * 0.3 + b, y); c.stroke(); } }
        if (L > 2) { const p = (t * 0.5) % 1; c.fillStyle = 'rgba(10,30,35,.8)'; c.beginPath(); c.arc(-r * 0.93, r * 0.12, r * 0.07, 0, TAU); c.fill(); c.strokeStyle = `rgba(200,180,140,${0.6 * (1 - p)})`; c.lineWidth = 1; c.beginPath(); c.arc(-r * 0.93 - p * 14, r * 0.12, 2 + p * 5, 0, TAU); c.stroke(); } }
      const slo = !this.still; if (slo) { c.save(); c.translate(this.sb.sx, this.sb.sy); this.vacuoles(d, r); }
      if (!art) {
      c.fillStyle = 'rgba(230,255,250,.35)'; for (let i = 0; i < 18; i++) { const a = i * 2.39 + t * 0.05 * (i % 3 - 1), q = r * (0.45 + 0.4 * ((i * 37) % 10) / 10); c.beginPath(); c.arc(cos(a) * q, sin(a) * q, 0.6 + (i % 3) * 0.4, 0, TAU); c.fill(); }
      c.strokeStyle = 'rgba(190,200,255,.28)'; c.lineWidth = 1; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-r * 0.12, 0, r * (0.4 + i * 0.06), -0.9 + i * 0.3, 0.9 + i * 0.4); c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.ellipse(-r * 0.42, -r * 0.5, r * 0.28, r * 0.1, -0.6, 0, TAU); c.fill();
      }
      if (art) { c.save(); c.translate(-r * 0.12, 0); c.rotate(t * 0.1); this.spr('cl_nucleus', r * 0.7); c.restore(); }
      else { const nx = -r * 0.12, ng = c.createRadialGradient(nx - r * 0.1, -r * 0.1, 0, nx, 0, r * 0.33); ng.addColorStop(0, 'rgba(175,165,240,.75)'); ng.addColorStop(1, 'rgba(95,90,170,.6)'); c.fillStyle = ng; c.strokeStyle = 'rgba(205,200,255,.85)'; c.lineWidth = 1.5; c.beginPath(); c.arc(nx, 0, r * 0.32, 0, TAU); c.fill(); c.stroke(); c.strokeStyle = 'rgba(205,200,255,.35)'; c.lineWidth = 0.8; c.beginPath(); c.arc(nx, 0, r * 0.28, 0, TAU); c.stroke();
        c.strokeStyle = 'rgba(230,220,255,.35)'; c.beginPath(); for (let i = 0; i <= 16; i++) { const a = i * 1.9, q = r * 0.2 * ((i * 7) % 10) / 10; i ? c.lineTo(nx + cos(a) * q, sin(a) * q) : c.moveTo(nx + cos(a) * q, sin(a) * q); } c.stroke(); c.fillStyle = 'rgba(60,40,120,.8)'; c.beginPath(); c.arc(nx + r * 0.06, -r * 0.05, r * 0.08, 0, TAU); c.fill(); }
      d.guests.forEach((g, i) => { const a = i * 2.1 + t * 0.4, q = r * 0.62; c.save(); c.translate(cos(a) * q, sin(a) * q); c.rotate(a * 2); if (g === 'mito') { c.shadowColor = '#d9a8ff'; c.shadowBlur = 8; this.mito(r * 0.14, t + i); c.shadowBlur = 0; } else if (g === 'chloro') { c.fillStyle = '#3ccf6a'; c.strokeStyle = '#b8ffc8'; c.lineWidth = 1; c.beginPath(); c.ellipse(0, 0, r * 0.2, r * 0.12, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#1f7a3e'; for (let k = -2; k <= 2; k++) c.fillRect(k * r * 0.07 - r * 0.02, -r * 0.06, r * 0.04, r * 0.12); } else { c.strokeStyle = '#ffffff'; c.lineWidth = 1.5; c.beginPath(); for (let k = 0; k <= 10; k++) { const x = -r * 0.2 + k * r * 0.04, y = sin(k * 1.4 + t * 8) * 3; k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } c.restore(); });
      if (h.has('eyespot')) { const L = d.lv('eyespot'), ex = r * 0.6, ey = -r * 0.3;
        if (L > 2) { c.fillStyle = 'rgba(20,10,30,.85)'; c.beginPath(); c.arc(ex - r * 0.05, ey, r * 0.17, PI * 0.5, PI * 1.5); c.fill(); c.fillStyle = 'rgba(220,250,255,.35)'; c.strokeStyle = 'rgba(240,255,255,.95)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(ex + r * 0.12, ey, r * 0.09, r * 0.13, 0, 0, TAU); c.fill(); c.stroke(); }
        if (L > 1) { c.strokeStyle = 'rgba(150,210,255,.95)'; c.lineWidth = 2.2; c.beginPath(); c.arc(ex - r * 0.02, ey, r * 0.15, PI * 0.55, PI * 1.45); c.stroke(); }
        c.fillStyle = '#ff3b3b'; c.shadowColor = '#ff3b3b'; c.shadowBlur = 10; c.beginPath(); c.arc(ex, ey, r * (L > 2 ? 0.07 : 0.1), 0, TAU); c.fill(); c.shadowBlur = 0; }
      if (h.has('vacuole')) { const L = d.lv('vacuole'); for (const [vx, vy, o] of (L > 2 ? [[-0.55, 0.35, 0], [0.3, 0.55, PI]] : [[-0.55, 0.35, 0]]) as [number, number, number][]) { const p = 0.6 + 0.4 * sin(t * 2 + o), x = vx * r, y = vy * r; c.strokeStyle = `rgba(200,240,255,${0.55 * p})`; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, r * 0.13 * p, 0, TAU); c.stroke();
        if (L > 1) { c.strokeStyle = `rgba(210,245,255,${0.45 + 0.4 * (1 - p)})`; c.lineWidth = 1.6; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.3; c.beginPath(); c.moveTo(x + cos(a) * r * 0.15, y + sin(a) * r * 0.15); c.lineTo(x + cos(a) * r * 0.34, y + sin(a) * r * 0.34); c.stroke(); } } } }
      if (h.has('darts')) { const L = d.lv('darts'), ready = 1 - max(0, me.cool) / d.reload, n = L > 1 ? 7 : 5;
        // The stinging capsules, docked along your front. They empty when you fire and fill again one by one: the reload, seen.
        for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.16, full = ready >= (i + 1) / n, x = cos(a) * r * 0.82, y = sin(a) * r * 0.82; c.save(); c.translate(x, y); c.rotate(a);
          c.fillStyle = full ? 'rgba(250,226,190,.7)' : 'rgba(250,226,190,.12)'; c.strokeStyle = 'rgba(150,95,60,.6)'; c.lineWidth = 0.7; c.beginPath(); c.ellipse(0, 0, r * (L > 2 ? 0.11 : 0.08), r * 0.04, 0, 0, TAU); c.fill(); c.stroke();
          if (L > 2 && full) { c.strokeStyle = 'rgba(120,60,140,.9)'; c.beginPath(); for (let k = 0; k <= 8; k++) { const xx = -r * 0.08 + k * r * 0.02, yy = (k % 2 ? 1 : -1) * r * 0.025; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); } c.restore(); } }
      if (h.has('pseudo') && d.lv('pseudo') > 1) { c.strokeStyle = 'rgba(255,190,210,.45)'; c.lineWidth = 0.8; for (let k = 0; k < 14; k++) { const a = (k - 6.5) * 0.09, q = r * (0.78 + 0.12 * ((k * 7) % 3) / 2); c.beginPath(); c.moveTo(cos(a) * q, sin(a) * q); c.lineTo(cos(a + 0.18) * r * 0.97, sin(a + 0.18) * r * 0.97); c.moveTo(cos(a) * q, sin(a) * q); c.lineTo(cos(a - 0.15) * r * 0.97, sin(a - 0.15) * r * 0.97); c.stroke(); }
        if (d.lv('pseudo') > 2) { const fx = -r * 0.15, fy = r * 0.5; /* lysosomes */ c.strokeStyle = 'rgba(200,240,255,.5)'; c.lineWidth = 1; c.beginPath(); c.arc(fx, fy, r * 0.14, 0, TAU); c.stroke(); c.fillStyle = '#ffd25a'; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + t * 0.6, q = r * (0.2 + 0.06 * sin(t * 2 + k)); c.beginPath(); c.arc(fx + cos(a) * q, fy + sin(a) * q, r * 0.035, 0, TAU); c.fill(); } } }
      if (slo) c.restore();
    }
    if (me.hurt > 0) { c.fillStyle = `rgba(255,60,60,${me.hurt * 0.4})`; this.memb(r, t, wob, 1); c.fill(); }
    c.restore();
  }
  /** Round 41 (Collins: the shell was "a separate circle off-centre from the body ... a misplaced sticker"): a foram's chambered test built ON
   *  your membrane. Its chambers follow your soft outline round your back and sides, shingled one over the next, open at the front where you
   *  feed; ivory glass pitted with pores, lit on the outside. II: the chambers grow as they go round, as a foram's do. III: glass needles with
   *  threads streaming along them. */
  test(r: number, t: number, wob: number, L: number) {
    const c = this.c, a0 = 0.72, span = TAU - 2 * a0, n = L > 1 ? 11 : 9, M = 132, R = (a: number) => this.rad(a, r, t, wob);
    // How thick the test is at u (0 to 1 round it): each chamber swells in the middle; at II they grow as they go round; the ends taper to the mouth.
    const thick = (u: number) => { const f = u * n % 1, g = L > 1 ? 0.62 + 0.75 * u : 1, end = min(1, u * 7, (1 - u) * 7) ** 0.6; return r * 0.17 * g * end * (0.72 + 0.28 * sin(f * PI)); };
    const pt = (u: number, k: number) => { const aa = a0 + span * u, q = R(aa) + k; return [cos(aa) * q, sin(aa) * q]; };
    // The band: from the membrane a little inside to the scalloped outer wall, one shape.
    c.beginPath(); for (let i = 0; i <= M; i++) { const u = i / M, [x, y] = pt(u, thick(u) * 0.85); i ? c.lineTo(x, y) : c.moveTo(x, y); } for (let i = M; i >= 0; i--) { const u = i / M, [x, y] = pt(u, -thick(u) * 0.75); c.lineTo(x, y); } c.closePath();
    const gr = c.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.25); gr.addColorStop(0, 'rgba(120,84,40,.75)'); gr.addColorStop(0.45, 'rgba(226,196,140,.72)'); gr.addColorStop(0.75, 'rgba(250,238,208,.8)'); gr.addColorStop(1, 'rgba(255,250,235,.85)');
    c.save(); c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 5; c.fillStyle = gr; c.fill(); c.restore(); c.strokeStyle = 'rgba(96,64,28,.7)'; c.lineWidth = 0.9; c.stroke();
    // The sutures between chambers, curved like a foram's, and the pores.
    c.strokeStyle = 'rgba(100,66,30,.7)'; c.lineWidth = 1; for (let i = 1; i < n; i++) { const u = i / n, th = thick(u), [x0, y0] = pt(u - 0.012, -th * 0.75), [x1, y1] = pt(u + 0.01, th * 0.85), [xm, ym] = pt(u + 0.018, 0); c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(xm, ym, x1, y1); c.stroke(); }
    c.fillStyle = 'rgba(96,62,28,.45)'; for (let i = 0; i < n * 8; i++) { const u = (i + 0.5) / (n * 8), th = thick(u), [x, y] = pt(u, th * (((i * 5) % 7) / 7 * 1.2 - 0.55)); c.beginPath(); c.arc(x, y, max(0.5, r * 0.012), 0, TAU); c.fill(); }
    // Glassy sheen along the outer wall of each chamber.
    c.strokeStyle = 'rgba(255,253,242,.85)'; c.lineWidth = 1.2; c.lineCap = 'round'; for (let i = 0; i < n; i++) { c.beginPath(); for (let j = 0; j <= 6; j++) { const u = (i + 0.2 + 0.6 * j / 6) / n, [x, y] = pt(u, thick(u) * 0.55); j ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } c.lineCap = 'butt';
    if (L > 2) { c.lineCap = 'round'; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, aa = a0 + span * u, q0 = R(aa) + thick(u) * 0.8, q1 = q0 + r * 0.7; c.strokeStyle = 'rgba(250,240,210,.8)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(cos(aa) * q0, sin(aa) * q0); c.lineTo(cos(aa) * q1, sin(aa) * q1); c.stroke();
      c.fillStyle = 'rgba(210,245,225,.6)'; for (let k = 0; k < 3; k++) { const f = ((t * 0.35 + k / 3 + i * 0.13) % 1), q = q0 + (q1 - q0) * f; c.beginPath(); c.arc(cos(aa) * q, sin(aa) * q, 1.3, 0, TAU); c.fill(); } } c.lineCap = 'butt'; }
  }
  hud(d: Deep, dt: number) {
    const { c, cv } = this, W = cv.width, H = cv.height, u = H / 900, S = STAGES[d.stage], me = d.me; c.save(); c.textAlign = 'center'; c.fillStyle = '#e8dcc0'; c.font = `600 ${26 * u}px Georgia, serif`; c.fillText(`${S.title}`, W / 2, 46 * u); c.font = `${15 * u}px Georgia, serif`; c.fillStyle = 'rgba(232,220,192,.7)'; const o = ORIGINS.find((x) => x.key === d.origin); c.fillText(`${S.ma.toLocaleString('en')} million years ago \u00b7 ${!d.stage && o ? o.name + ', one idea of how it began' : S.where}`, W / 2, 70 * u);
    const by = 86 * u;
    if (d.stage === 0) { this.purpleCount(d, W / 2, by + 8 * u, u); c.font = `${15 * u}px Georgia, serif`; c.fillStyle = '#e8dcc0'; c.textAlign = 'center'; c.fillText(d.ending > 0 ? 'The tenth one is still alive inside you' : `Purple bacteria eaten: ${d.purples} of ${PURPLES}`, W / 2, by + 42 * u); }
    else { const bw = 360 * u, bx = W / 2 - bw / 2; c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(bx, by, bw, 10 * u); c.fillStyle = d.open ? '#e6c8ff' : '#9ff0ff'; c.fillRect(bx, by, bw * (d.open ? 1 : min(1, me.got / d.need)), 10 * u);
    c.font = `${14 * u}px Georgia, serif`; c.fillStyle = '#e8dcc0'; c.fillText(d.open ? 'Ready: find a cell of your own kind' : `Grow to divide: ${d.div + 1} of ${d.divs}${d.fresh.length ? ` · ${d.fresh.length} new part${d.fresh.length > 1 ? 's' : ''} to fit` : ''}`, W / 2, by + 30 * u); this.genes(d, u); }
    // Life and breath, low left.
    c.textAlign = 'left'; for (let i = 0; i < me.max; i++) { c.fillStyle = i < me.hp ? '#ff8a7a' : 'rgba(255,255,255,.15)'; c.beginPath(); c.arc(40 * u + i * 22 * u, H - 60 * u, 7 * u, 0, TAU); c.fill(); } c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(32 * u, H - 40 * u, 160 * u, 6 * u); c.fillStyle = '#bfeaff'; c.fillRect(32 * u, H - 40 * u, 160 * u * me.breath, 6 * u);
    // What you have, low right.
    c.textAlign = 'right'; c.font = `${14 * u}px Georgia, serif`; const names = [...d.has].map((k) => [...INVENT[0], ...INVENT[1]].find((i) => i.key === k)!.name + ['', '', ' II', ' III'][d.lv(k)]), inner = d.guests.length ? [`Inside: ${d.guests.map((g) => ({ mito: 'mitochondrion', chloro: 'chloroplast', spiro: 'spirochete' })[g]).join(', ')}`] : []; [...names, ...inner].forEach((n, i, a) => { c.fillStyle = 'rgba(232,220,192,.75)'; c.fillText(n, W - 30 * u, H - 34 * u - (a.length - 1 - i) * 20 * u); });
    // One line of what to do, and news.
    c.textAlign = 'center'; c.font = `${16 * u}px Georgia, serif`; c.fillStyle = 'rgba(232,220,192,.8)'; c.fillText(this.tip(d), W / 2, H - 34 * u);
    this.popUp(d, dt, u);
    if (this.sayT > 0) { this.sayT -= dt; c.globalAlpha = min(1, this.sayT); c.font = `600 ${22 * u}px Georgia, serif`; c.fillStyle = '#fff4d8'; c.fillText(this.say, W / 2, this.pops.length ? H * 0.17 + 168 * u : H * 0.19); }
    c.restore();
  }
  /** First life's goal, seen: ten purple bacteria, lit as they are eaten. */
  purpleCount(d: Deep, x: number, y: number, u: number) { const c = this.c, gap = 30 * u; for (let i = 0; i < PURPLES; i++) { const on = i < d.purples || d.ending > 0, last = i === PURPLES - 1; c.save(); c.translate(x + (i - (PURPLES - 1) / 2) * gap, y); c.scale(u, u); if (on) { c.shadowColor = '#d9a8ff'; c.shadowBlur = last && d.ending > 0 ? 20 : 8; } c.globalAlpha = on ? 1 : 0.28; this.mito(9, d.time + i, on ? 1 : 0.4); c.restore(); } }
  /** Round 39: what you eat decides what you can grow. Each kind of cell with genes to give, low left: its picture, how many more to eat, and the part it gives next. */
  genes(d: Deep, u: number) {
    const c = this.c, H = this.cv.height, ks = Object.keys(SOURCE) as Kind[], x0 = 30 * u, row = 44 * u, y0 = H - 110 * u - ks.length * row; c.save(); c.textAlign = 'left';
    c.fillStyle = 'rgba(2,12,16,.55)'; c.beginPath(); c.roundRect(x0 - 12 * u, y0 - 34 * u, 330 * u, ks.length * row + 44 * u, 10 * u); c.fill(); c.font = `600 ${14 * u}px Georgia, serif`; c.fillStyle = '#ffe9a8'; c.fillText('Eat these to take their genes', x0, y0 - 12 * u);
    ks.forEach((k, i) => { const s = SOURCE[k]!, n = d.next(k), y = y0 + i * row + row / 2; c.save(); c.translate(x0 + 16 * u, y); c.scale(u * 1.1, u * 1.1); this.thing({ id: 3 + i, k, x: 0, y: 0, vx: 0, vy: 0, a: 0, r: k === 'didi' || k === 'amoeba' ? 11 : 9, hp: 1, t: 0, got: 0, stuck: false, c: 0 }, d); c.restore();
      c.font = `${14 * u}px Georgia, serif`; c.fillStyle = '#e8dcc0'; c.fillText(s.name, x0 + 40 * u, y - 4 * u); c.font = `${12 * u}px Georgia, serif`; c.fillStyle = n ? '#9ff0ff' : 'rgba(232,220,192,.5)'; c.fillText(n ? `${n.left} more: ${partName(n.k, n.lv)}` : 'All its genes are yours', x0 + 40 * u, y + 12 * u);
      if (n) for (let j = 0; j < n.of; j++) { c.fillStyle = j < n.got ? '#ffe680' : 'rgba(255,255,255,.18)'; c.beginPath(); c.arc(x0 + 268 * u + j * 13 * u, y, 4.5 * u, 0, TAU); c.fill(); } });
    c.restore();
  }
  /** Round 39: the moment a part's genes are taken. A card drops in at the top: the part drawn on a cell, what it is, and why you got it. */
  popUp(d: Deep, dt: number, u: number) {
    const p = this.pops[0]; if (!p) return; p.t += dt; const L = 4.6; if (p.t > L) { this.pops.shift(); return; } const c = this.c, W = this.cv.width, H = this.cv.height, k = min(1, p.t / 0.35, (L - p.t) / 0.4), w = 560 * u, h = 132 * u, x = W / 2 - w / 2, y = H * 0.17 - (1 - k) * 60 * u, s = SOURCE[p.from]!;
    c.save(); c.globalAlpha = max(0, k); c.fillStyle = 'rgba(8,34,40,.94)'; c.strokeStyle = '#ffe680'; c.lineWidth = 2 * u; c.beginPath(); c.roundRect(x, y, w, h, 12 * u); c.fill(); c.stroke();
    c.save(); c.beginPath(); c.roundRect(x + 8 * u, y + 8 * u, h - 16 * u, h - 16 * u, 8 * u); c.clip(); c.fillStyle = '#0d3a42'; c.fillRect(x, y, h, h); this.mini(d, new Set([p.part]), { [p.part]: p.lv }, x + h / 2, y + h / 2, 40 * u * (1 + 0.06 * sin(p.t * 6))); c.restore();
    c.textAlign = 'left'; c.fillStyle = '#ffe680'; c.font = `600 ${13 * u}px Georgia, serif`; c.fillText(p.lv > 1 ? 'A BETTER PART' : 'A NEW PART', x + h + 4 * u, y + 28 * u); c.fillStyle = '#fff4d8'; c.font = `600 ${22 * u}px Georgia, serif`; c.fillText(partName(p.part, p.lv), x + h + 4 * u, y + 56 * u);
    c.fillStyle = '#e8dcc0'; c.font = `${15 * u}px Georgia, serif`; c.fillText(`You ate ${p.n} ${s.many}, and kept their genes for ${p.lv > 1 ? 'better ' : ''}${s.what[p.part]}.`, x + h + 4 * u, y + 84 * u); c.fillStyle = '#9ff0ff'; c.fillText('Fit it on your cell when you next divide.', x + h + 4 * u, y + 108 * u); c.restore();
  }
  /** A cell drawn with only these parts, at (x, y) on the screen with radius R: the pop's picture and the fitting screen's. */
  mini(d: Deep, has: Set<DeepPart>, lvs: Partial<Record<DeepPart, number>>, x: number, y: number, R: number, cells = 1) {
    const f = Object.create(d) as Deep; f.has = has; f.lvs = lvs; f.cells = cells; f.stage = 1; const k = min(1.8, R / 22); f.me = { ...d.me, x: 0, y: 0, a: -PI / 2, r: R / k, wrap: 0, hurt: 0, cool: 0 }; Object.defineProperty(f, 'ending', { value: 0 }); const sp = this.split, was = this.still; this.split = 0; this.still = true; const c = this.c; c.save(); c.translate(x, y); c.scale(k, k); this.cell(f); c.restore(); this.split = sp; this.still = was;
  }
  /** A mitochondrion-shaped bacterium: a purple oval with folds inside (the cristae), as the ones that stayed still look. */
  mito(r: number, t: number, a = 1) {
    if (pic('cl_purple')) { const c = this.c, b = 0.03 * sin(t * 2); c.save(); c.globalAlpha *= a; c.scale(1 + b, 1 - b); this.spr('cl_purple', r * 2.9); c.restore(); return; }
    const c = this.c,w = r * 1.35, h = r * 0.75, g = c.createRadialGradient(-w * 0.3, -h * 0.4, 0, 0, 0, w); g.addColorStop(0, `rgba(236,196,255,${a})`); g.addColorStop(0.55, `rgba(176,100,240,${a})`); g.addColorStop(1, `rgba(110,50,170,${a})`);
    c.fillStyle = g; c.strokeStyle = `rgba(245,225,255,${0.9 * a})`; c.lineWidth = max(1, r * 0.13); this.blob(w, h, t, r, 0.04); c.fill(); c.stroke();
    c.strokeStyle = `rgba(250,230,255,${0.75 * a})`; c.lineWidth = max(0.8, r * 0.09); c.beginPath(); for (let i = 0; i <= 18; i++) { const x = -w * 0.78 + i * w * 1.56 / 18, y = (i % 2 ? 1 : -1) * h * 0.55 * (1 - (2 * i / 18 - 1) ** 4) + sin(t * 2 + i) * r * 0.03; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    c.fillStyle = `rgba(255,255,255,${0.35 * a})`; c.beginPath(); c.ellipse(-w * 0.35, -h * 0.45, w * 0.3, h * 0.16, -0.15, 0, TAU); c.fill();
  }
  tell(s: string, t = 4) { this.say = s; this.sayT = t; }
  tip(d: Deep) {
    if (d.stage === 0) return d.ending > 0 ? '' : d.things.some((q) => q.stuck) ? 'A parasite strand is stuck to you, eating your letters. Dash (click) to shake it off.' : d.purples ? 'Eat the purple bacteria. Something happens on the tenth.' : 'Swim into the glowing purple bacteria to eat them. Watch out: red strands stick, bigger bubbles take your fat.';
    return d.open ? 'A cell of your own kind glows nearby. Hold against it: you fuse, half of each, mixed. Until now every daughter was a copy.' : 'Swallow what is smaller than you. What you eat gives you its genes. Ringed hunters bite with their front: get behind one and eat it.';
  }
}

/** The way back: the animal you were falls back through time to the first life. t: seconds from 0 to about 7. */
export function rewind(c: C2, W: number, H: number, t: number) {
  const u = H / 900, k = min(1, t / 6), ma = Math.round(520 + (4000 - 520) * (k * k)); c.fillStyle = '#020608'; c.fillRect(0, 0, W, H);
  c.save(); c.translate(W / 2, H / 2); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 260; i++) { const a = i * 2.399 - t * (1 + k * 4), q = (i / 260) * hypot(W, H) * 0.6 * (1 - k * 0.97), x = cos(a) * q, y = sin(a) * q; c.fillStyle = `hsla(${180 + i % 60},70%,${60 + 20 * k}%,${0.5 * (1 - k * 0.5)})`; c.beginPath(); c.arc(x, y, (1.5 + (i % 5)) * u, 0, TAU); c.fill(); }
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 120 * u * (0.3 + k)); g.addColorStop(0, `rgba(190,250,255,${0.6 * k})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 160 * u, 0, TAU); c.fill(); c.restore();
  c.textAlign = 'center'; c.fillStyle = '#e8dcc0'; c.font = `600 ${48 * u}px Georgia, serif`; c.fillText(`${ma.toLocaleString('en')} million years ago`, W / 2, H * 0.78);
  const lines: [number, string][] = [[0.3, 'How did we get here?'], [2.0, 'Every animal that ever lived goes back to one cell. So does yours.'], [4.0, 'Your DNA is kept. Go back to the beginning, and come forward again.']];
  c.font = `${22 * u}px Georgia, serif`; for (const [at, s] of lines) { const a = min(1, max(0, (t - at) / 0.8)) * min(1, max(0, (at + 2.4 - t) / 0.6 + (at === 4.8 ? 9 : 0))); c.fillStyle = `rgba(232,220,192,${a})`; c.fillText(s, W / 2, H * 0.18); }
}
