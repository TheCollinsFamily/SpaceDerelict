/** Draws the deep past (deep.ts): a world of molecules and single cells, the rewind into it, and its own small HUD. */
import { LADDER, LACRY, VORTEX, DEEP_GIANTS, COPY_AT, DIDI, DIE, Deep, DeepEv, DeepPart, INVENT, Kind, Meal, PURPLES, SOURCE, STAGES, Thing, partName } from './deep';
import { ORIGINS } from './origins';
import { pic, preload } from './draw';
/** Round 41: the painted cells (tools/art/cells.cjs), drawn through a dark-field microscope and cut so the black is see-through. */
const FAR = ['cl_prey', 'cl_bact', 'cl_amoeba', 'cl_alga'];
export const CELL_ART = ['cl_me', 'cl_nucleus', 'cl_prey', 'cl_alga', 'cl_foram', 'cl_amoeba', 'cl_didi', 'cl_purple', 'cl_bact', 'cl_blue', 'cl_proto', 'cl_lipid', 'cl_cheat', /* round 53 */ 'cl_dilep', 'cl_lacry', 'cl_helio', 'cl_coleps', 'cl_stentor'];
type C2 = CanvasRenderingContext2D;
import { readAloud } from './read';
const { cos, sin, PI, min, max, hypot, random, floor, abs } = Math, TAU = PI * 2;
/** Round 47: a walled cell's outline, a rounded box (superellipse, n 3.2), scaled so its flat sides sit at BOX0 of the radius and its area is about the round cell's. */
const BOX0 = 0.93, boxK = (a: number) => BOX0 / (abs(cos(a)) ** 3.2 + abs(sin(a)) ** 3.2) ** (1 / 3.2);
const LETTER = ['#ff7a7a', '#ffd96a', '#7ae4ff', '#9dff86'];
interface Fx { x: number; y: number; t: number; k: 'spark' | 'ring' | 'hurt' | 'dart' | 'wake' | 'puff' | 'snap' | 'bitten' | 'bump' | 'gold'; c: string; r: number; to?: { x: number; y: number } }
/** Round 42: how one meal of d.meals (deep.ts, the one source) is drawn: its bag's place in your cytoplasm (x, y in radii, carried round by
 *  the streaming), how far it has come into view (vis: the swallow is still closing over it), a squeeze spring (sq, sqv), the first thing
 *  swallowed into it (seen inside, fading as it is digested), its radius now (R, radii), and gone: seconds since it was digested (it pops shut). */
interface MealView { x: number; y: number; vis: number; sq: number; sqv: number; q: Thing | null; k: Kind; R: number; gone: number; m: Meal | null }
const motes = Array.from({ length: 90 }, () => ({ x: random() * 3000, y: random() * 2000, z: 0.3 + random() * 0.9, r: 0.6 + random() * 1.6 }));
/** Life too far off to touch: dim shapes drifting behind the play, so the water is full. */
const far = Array.from({ length: 46 }, (_, i) => ({ x: random() * 4000, y: random() * 3000, z: 0.25 + random() * 0.35, a: random() * 7, k: i % 4, s: 0.6 + random() }));
/** Round 44 (Collins: "blurred out-of-focus cells in the background and foreground"): big cells far below the play, out of focus, carried more
 *  slowly than you (the water near the mat is slower); and a few huge ones passing close to the lens, very blurred, over everything. Each is a
 *  painting blurred once (DeepView.blurred), so a tablet draws it as one picture. */
const deepCells = Array.from({ length: 13 }, (_, i) => ({ x: random() * 4000, y: random() * 3000, p: 0.3 + random() * 0.2, k: ['cl_prey', 'cl_alga', 'cl_amoeba', 'cl_foram', 'cl_prey', 'cl_alga', 'cl_bact'][i % 7], s: 90 + random() * 150, a: random() * 7, v: (random() - 0.5) * 0.12 }));
/** Round 47 (Collins: "a living drop under a microscope: depth, other tiny things moving in the background, the light actually doing
 *  something"): life at the other depths of the drop, out of focus, glowing as things do in a dark-field microscope, and SWIMMING: each on
 *  its own slow course (speed sp, screen pixels a second at 900 high), turning as it goes. b: how out of focus (the blur); p: parallax. The
 *  last two are giants above the focus, near the lens, very soft, that slide across now and then. Placed by a hash, so the sea's own dice are untouched. */
const GHOST_K = ['cl_prey', 'cl_proto', 'cl_amoeba', 'cl_alga', 'cl_foram', 'cl_stentor', 'cl_blue', 'cl_lacry', 'cl_alga', 'cl_helio', 'cl_prey', 'cl_dilep', 'cl_alga', 'cl_coleps', 'cl_prey', 'cl_amoeba'];
const ghosts = Array.from({ length: 9 } /* round 47 frame rate, measured on the tablet: 5 middle, 3 deep, 1 near the lens (16 cost 10 fps) */, (_, i) => { const h = (k: number) => { const v = Math.sin(i * 91.7 + k * 47.3) * 24634.6345; return v - Math.floor(v); }, near = i >= 8, deep = i >= 5 && !near; return { x: h(1) * 4000, y: h(2) * 3000, p: near ? 1.35 : deep ? 0.2 + h(3) * 0.1 : 0.36 + h(3) * 0.2, k: GHOST_K[i], s: near ? 320 + h(4) * 120 : deep ? 200 + h(4) * 160 : 110 + h(4) * 150, a: h(5) * 7, sp: near ? 26 + h(6) * 14 : deep ? 5 + h(6) * 7 : 10 + h(6) * 18, turn: (h(7) - 0.5) * 0.16, b: near ? 14 : deep ? 9 : 4, al: near ? 0.15 : deep ? 0.22 + h(8) * 0.1 : 0.34 + h(8) * 0.14 }; });
/** Round 49: the layer below (see LADDER in deep.ts). Its own dice, so the sea's are untouched. */
let bseed = 90731; const brr = () => (bseed = (bseed * 16807) % 2147483647) / 2147483647;
interface Below { x: number; y: number; a: number; tA: number; turnT: number; sp: number; k: string; s: number; born: number; up: number; pulse: number }
interface Morsel { x: number; y: number; k: string; s: number; by: Below; eat: number; age: number }
const PREDS = new Set(['cl_didi', 'cl_amoeba', 'cl_proto', 'cl_dilep', 'cl_lacry', 'cl_helio', 'cl_coleps', 'cl_stentor', 'a_skara', 'a_rehbachiella', 'a_bredocaris', 'a_saccorhytus']);
const nearCells = Array.from({ length: 3 }, (_, i) => ({ x: i * 1400 + random() * 600, y: random() * 3000, p: 1.9 + random() * 0.5, k: ['cl_prey', 'cl_alga', 'cl_foram'][i], s: 420 + random() * 260, a: random() * 7 }));
/** Round 44: debris drifting at middle depths: flakes of dead mat, shell grit, threads of slime, each its own ragged shape, turning as it goes. */
const debris = Array.from({ length: 64 }, (_, i) => { const n = 5 + floor(random() * 3); return { x: random() * 4000, y: random() * 3000, p: 0.55 + random() * 0.5, r: 2.5 + random() * 6.5, a: random() * 7, w: (random() - 0.5) * 0.9, pts: Array.from({ length: n }, (_, j) => { const a = j / n * TAU + random() * 0.5, q = 0.5 + random() * 0.5; return [cos(a) * q, sin(a) * q] as [number, number]; }), c: ['150,128,88', '118,158,108', '196,206,188', '170,140,110'][i % 4], al: 0.28 + random() * 0.32, th: i % 9 === 0, path: null as Path2D | null }; });
/** Round 45: each debris flake's outline at unit size, made once (it was rebuilt every frame). */
const flake = (b: (typeof debris)[number]) => { if (!b.path) { const p = new Path2D(); b.pts.forEach(([px, py], j) => j ? p.lineTo(px, py) : p.moveTo(px, py)); p.closePath(); b.path = p; } return b.path; };
const DEB_FILL = ['150,128,88', '118,158,108', '196,206,188', '170,140,110'].map((k) => `rgba(${k},.85)`), DEB_LINE = ['150,128,88', '118,158,108', '196,206,188', '170,140,110'].map((k) => `rgba(${k},.8)`);
/** Round 44: threads of the current at the play's own depth: specks the water carries (moved by Deep.flow, so the eddies show), drawn as short streaks along it. */
const curP = Array.from({ length: 36 }, () => ({ x: 0, y: 0, life: -1 - random() * 4 }));
const CUR_STEP = [0.02, 0.05, 0.085, 0.115].map((a) => `rgba(200,240,235,${a})`);
/** Round 42 (Collins: "does the mat feel alive ... give the scene some depth"): marine snow at two depths between the mat and you (p: how
 *  fast it moves with the camera, under 1 is below you), and a few big blurred specks above you, near the lens, that move faster. */
const snow = Array.from({ length: 190 }, (_, i) => { const deep = i < 120; return { x: random() * 4000, y: random() * 4000, p: deep ? 0.3 + random() * 0.15 : 0.6 + random() * 0.25, r: deep ? 0.9 + random() * 1.1 : 1.6 + random() * 2.2, ph: random() * 7, a: 0.35 + random() * 0.5 }; });
/** Round 46: pond water in focus at your depth: fine specks and tiny rods (placed by a hash, not random(), so the sea's own dice are untouched). */
const grains = Array.from({ length: 30 }, (_, i) => { const h = (k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }; return { x: h(1) * 3000, y: h(2) * 3000, r: 0.7 + h(3) * 1.5, ph: h(4) * 7, rod: i % 5 === 0, a: h(5) * 7 }; });
const lens = Array.from({ length: 8 }, () => ({ x: random() * 4000, y: random() * 4000, r: 40 + random() * 110, p: 1.45 + random() * 0.5, ph: random() * 7 }));
/** Round 47: the page is the children's (?kids, src/kids.ts): the stage speaks in pictures, not words. */
const KIDS = typeof location !== 'undefined' && /[?&]kids(=|&|$)/.test(location.search);
/** How big your cell is in play, as a share of the screen's height per unit of radius. Round 42 made it 0.128 (about 230 px across at 1600 by
 *  900): the screen then held only about 170 units of water top to bottom, less than the 260 at which a big hunter notices you and barely
 *  the 190 of its lunge, so it struck from off screen. Round 43 (Collins: "way too zoomed in on the cell ... you have no time to react, it's
 *  just luck"): 0.052, about 420 units top to bottom at the start of the stage (a lunge's whole wind-up and strike on screen), about 95 px
 *  across at 900 high, 150 at 1440. */
export const PLAY_Z = 0.052;
/** Round 45: the half-width (radians from where you face) of the shell's opening; test() leaves 0.72 open. */
const SHELL_GAP = 0.6;
const wrapv = (v: number, m: number) => ((v % m) + m) % m, frac = (v: number) => v - floor(v);

/** How long a division is seen, in seconds (round 34). */
export const SPLIT = 2.2;
/** Round 40: points round the soft membrane, and small helpers for it. */
const NS = 40, sm = (x: number) => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }, gs = (x: number, w: number) => Math.exp(-(x * x) / (2 * w * w)), cl = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v;
const adiff = (a: number, b: number) => { let d = a - b; while (d > PI) d -= TAU; while (d < -PI) d += TAU; return d; };
export class DeepView {
  /** Round 40 (Collins: "the whole stage needs better graphics and liquid / blob effects"): your membrane is a soft body, NS points round
   *  you on springs; s is the squash along the swim, la the last heading, (sx, sy) how far the inside has sloshed. */
  sb = { off: new Float32Array(NS), vel: new Float32Array(NS), s: 1, la: 0, sx: 0, sy: 0, svx: 0, svy: 0, px: 0, py: 0, pvx: 0, pvy: 0 };
  /** Round 46: breathing (a slow swell), how idle you are (0 swimming hard, 1 still), and a big hunter's arrival, seen at the screen edge. */
  brth = 0; idle = 1; loomT = 0; loomA = 0; /** Round 47: seconds since your nucleus copied itself (-1: one nucleus); seconds of the fade from the boot water. */ cpT = -1; bootT = 0;
  /** Round 40 (Collins: "an effect on eating as a cell like a tiny indent then it takes it in more like a macrophage would"): what is being
   *  engulfed, in your own frame (a: its angle off your heading; T: seconds it takes, longer for bigger food), and the food vacuoles inside. */
  eats: { k: Thing; a: number; t: number; T: number; mid?: number; s?: number }[] = [];
  /** Round 42: the meals being digested (cell stage), by meal id; and the view's own clock (stops while a card is up). full: the flash of
   *  the bags squeezing when food bumps off a full cell. nucG: the nucleus lit by what has just been digested. */
  private mv = new Map<number, MealView>(); vt = 0; fullF = 0; nucG = 0;
  /** Round 42 (Collins: "whether growing a size feels like a payoff"): a division that made you bigger. was/r: radius before and after;
   *  fits: kinds that fit in you now; at: the view clock when the payoff began (after the split and the fitting card), -1 until then. */
  grew: { was: number; r: number; fits: Set<Kind>; at: number } | null = null;
  /** Round 42: the help line at the bottom. tipT: seconds it still shows; tipA: its fade; tipS: a line that overrides it (the first big
   *  hunter, the first time full); seen: what has already been explained once; pst2: the stage it was last shown for. */
  private dq: Thing | null = null;
  /** Round 42: the moment you swim on out of a division bigger: your membrane rings out, you swell and settle, and an outline of the size you
   *  were shows inside you and fades (grown() draws it), so the step up is seen. */
  payoff(me: Deep['me']) { for (let i = 0; i < NS; i++) this.sb.vel[i] += me.r * (5 + 2 * sin(i / NS * TAU * 3)); this.swv += 1.6; for (let i = 0; i < 2; i++) this.fx.push({ x: me.x, y: me.y, t: i * 0.2, k: 'ring', c: 'rgba(200,255,240,.9)', r: 0 }); }
  /** Round 42: after growing a size, in the world: the outline of the size you were, inside you, fading; and each thing near you that fits
   *  in you now (deep.ts grown.fits) glints with a gold ring for a few seconds: "I can eat those now". */
  grown(d: Deep) {
    const g = this.grew; if (!g || g.at < 0) return; const c = this.c, k = this.vt - g.at, me = d.me; if (k > 8) return;
    if (k < 2.2) { const a = (1 - sm(k / 2.2)) * min(1, k / 0.15); c.save(); c.translate(me.x, me.y); c.setLineDash([me.r * 0.12, me.r * 0.09]); c.strokeStyle = `rgba(235,255,250,${0.7 * a})`; c.lineWidth = me.r * 0.025; c.beginPath(); c.arc(0, 0, g.was * (1 - 0.05 * sm(k / 2.2)), 0, TAU); c.stroke(); c.setLineDash([]); c.restore(); }
    if (!g.fits.size) return; const al = min(1, k / 0.4) * (1 - sm((k - 6.5) / 1.5)); let near: Thing | null = null, nd = 1e9;
    for (const q of d.things) { const qd = hypot(q.x - me.x, q.y - me.y); if (!g.fits.has(q.k) || q.hp <= 0 || q.r > me.r * d.gulp || qd > 1300) continue; if (qd < nd) { nd = qd; near = q; } const p = 0.6 + 0.4 * sin(this.vt * 5 + q.id), R = q.r * (q.k === 'amoeba' ? 1.5 : 1.9) * (1 + 0.08 * p);
      c.save(); c.translate(q.x, q.y); c.strokeStyle = `rgba(255,226,120,${0.85 * al * (0.7 + 0.3 * p)})`; c.lineWidth = me.r * 0.05; c.beginPath(); c.arc(0, 0, R * 1.05, 0, TAU); c.stroke(); c.restore();
      c.save(); c.translate(q.x, q.y); c.globalCompositeOperation = 'lighter'; const gg = c.createRadialGradient(0, 0, R * 0.75, 0, 0, R * 1.25); gg.addColorStop(0, 'rgba(255,225,130,0)'); gg.addColorStop(0.5, `rgba(255,225,130,${0.5 * al * p})`); gg.addColorStop(1, 'rgba(255,225,130,0)'); c.fillStyle = gg; c.beginPath(); c.arc(0, 0, R * 1.25, 0, TAU); c.fill();
      const sa = this.vt * 2 + q.id; c.fillStyle = `rgba(255,250,220,${0.9 * al})`; c.beginPath(); c.arc(cos(sa) * R, sin(sa) * R, me.r * 0.035, 0, TAU); c.fill(); c.restore(); }
    // A dotted gold line from you to the nearest one, with an arrowhead: that one, you can eat now.
    if (near && al > 0.02) { const a = Math.atan2(near.y - me.y, near.x - me.x), r0 = (this.rcap || me.r) * 1.25, r1 = max(r0 + 10, nd - near.r * 2.1), x0 = me.x + cos(a) * r0, y0 = me.y + sin(a) * r0, x1 = me.x + cos(a) * r1, y1 = me.y + sin(a) * r1, fl = (this.vt * 40) % (me.r * 0.5);
      c.save(); c.strokeStyle = `rgba(255,226,120,${0.8 * al})`; c.lineWidth = me.r * 0.05; c.lineCap = 'round'; c.setLineDash([me.r * 0.12, me.r * 0.38]); c.lineDashOffset = -fl; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]); c.fillStyle = `rgba(255,226,120,${0.9 * al})`; c.beginPath(); c.moveTo(x1 + cos(a) * me.r * 0.3, y1 + sin(a) * me.r * 0.3); c.lineTo(x1 + cos(a + 2.5) * me.r * 0.22, y1 + sin(a + 2.5) * me.r * 0.22); c.lineTo(x1 + cos(a - 2.5) * me.r * 0.22, y1 + sin(a - 2.5) * me.r * 0.22); c.fill(); c.restore(); }
  }
  /** Round 42: a line for the help line at the bottom, once (the first big hunter, the first time you are full). */
  cue(key: string, s: string, secs: number) { if (this.seen.has(key)) return; this.seen.add(key); this.tipS = s; this.tipT = max(this.tipT, secs); }
  tipT = 30; tipA = 1; tipS = ''; private seen = new Set<string>(); private pst2 = -1; private tipD: Deep | null = null; private wasOpen = false; dread = 0; private dreadA = 0; fv: { k: Thing; a: number; d: number; t: number; x?: number; y?: number; n?: number }[] = [];
  /** Round 41 (Collins: eating a kill's spill "fills your cell with many small coloured clouds, which is busy"): spill bits swallowed within a
   *  second of each other join one shared meal bag, one amber cloud that grows as you eat (n: how many bits it holds). */
  private bag: { f: DeepView['fv'][number]; at: number } | null = null;
  fvAdd(k: Thing, a: number) { const tm = this.dref?.time ?? 0, spill = this.since < 8 && (k.k === 'fat' || k.k === 'base');
    if (spill && this.bag && tm - this.bag.at < 1 && this.fv.includes(this.bag.f)) { const f = this.bag.f; f.n = (f.n ?? 1) + 1; f.k = { ...f.k, r: min(f.k.r + k.r * 0.3, 14) }; f.t = min(f.t, 0.5); this.bag.at = tm; return; }
    if (!spill && k.k === 'base' && this.fv.length >= 8) return; const f = { k: spill ? { ...k, k: 'fat' as Kind } : k, a, d: 0.42, t: 0, n: spill ? 1 : undefined }; this.fv.push(f); if (spill) this.bag = { f, at: tm }; }
  /** Drawing a picture (the fitting screen, the unlock card): a still, round cell with nothing being eaten. */
  still = false; private me: Deep['me'] | null = null;
  /** What is being swallowed (pulled in and shrinking), and what is being digested inside you (little bubbles that fade). */
  /** Seconds left of a division being seen (SPLIT long), and the daughters that did not carry on, swimming off. */
  dt0 = 0; split = 0; gone: { x: number; y: number; a: number; t: number; name: string; st: number; r: number; wall?: boolean }[] = [];
  leave(d: Deep, names: string[]) { names.forEach((name, i) => { const a = d.me.a + PI + (i ? 0.9 : -0.9); this.gone.push({ x: d.me.x + cos(a) * d.me.r * 2.3, y: d.me.y + sin(a) * d.me.r * 2.3, a, t: 0, name, st: d.stage, r: d.me.r, wall: d.stage === 1 && d.has.has('shell') }); }); }
  /** Round 39: a part whose genes you just took, shown at the top for a few seconds. */ pops: { part: DeepPart; lv: number; from: Kind; n: number; t: number }[] = [];
  /** Round 54: the red pulse round the screen while you are down to your last life. */ pipFx = 0;
  /** round 54: smoothed frame rate, and how much of the drifting background life to draw (0.3 to 1) */ fpsE = 60; fxK = 1; fxT = 6;
  /** round 55: the swell when you outgrow a pack, seconds left (1.6 at the start) */ bigP = 0;
  fx: Fx[] = []; cam = { x: 0, y: 0 }; z = 1; /** Round 48: the zoom asked for by the moment (Deep.zoom), eased. */ zf = 1; deadC = new Map<string, HTMLCanvasElement | null>(); flashT = 0; shake = 0; say = ''; sayT = 0; /** Seconds left of the move out from the film's last frame, where the cell fills the middle of the screen; round 47: and how long it was (it was always 4). */ intro = 0; intro0 = 0;
  constructor(readonly cv: HTMLCanvasElement, readonly c: C2) { preload(CELL_ART);
    /* round 47: the ghost finger waits for the child's own finger */ if (KIDS && typeof addEventListener === 'function' && !DeepView.heard) { DeepView.heard = true; addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { DeepView.down = true; DeepView.touched = true; } }, true); const up = () => { DeepView.down = false; DeepView.upAt = performance.now(); }; addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true); } }
  /** Round 47: the child's finger (kids only): ever on the glass, on it now, and when it last lifted. */
  static heard = false; static touched = false; static down = false; static upAt = 0;
  /** Round 47: sparks flying from a bite to the goal (screen pixels, seconds), and how bright each goal picture is from the last one that landed. */
  sparks: { x: number; y: number; t: number; to: number }[] = []; gp = [0, 0, 0]; fing = 0;
  /** Round 41, measured in the desktop game at 3440x1440: first life opened with a 300 ms and a 250 ms frame, the main thread idle, while the
   *  blurred mat was built and each big painting went up to the graphics card on first draw. Done here instead, while the title is up:
   *  every painting drawn once, one pixel at near-zero alpha (drawn over by the next frame), and the mat built. */
  warm(): Promise<void> { return preload([...CELL_ART, 'bg_deep1']).then(() => { const c = this.c; c.save(); c.globalAlpha = 0.004; for (const n of CELL_ART) { const i = pic(n); if (i) c.drawImage(i, 0, 0, 2, 2); } this.floor('bg_deep1'); c.restore(); }); }
  /** A painted cell, centred, w wide (and h high, or by its own shape). False if it is not loaded yet, so the drawn stand-in is used. */
  spr(n: string, w: number, h?: number) { const i = pic(n); if (!i) return false; const hh = h ?? w * i.naturalHeight / i.naturalWidth; this.c.drawImage(i, -w / 2, -hh / 2, w, hh); return true; }
  /** Round 43 (Collins: "the membrane should wobble and dent when you bump things"): a painted cell bent with the soft membrane. Until now the
   *  painting was only cut to the membrane's outline, so a dent nibbled its edge and nothing could bulge past it: the cell read as a hard disc.
   *  The picture is cut into a fan of wedges; the middle stays as painted, the outer ring is carried to wherever the membrane is (k(a): the
   *  membrane's radius at angle a over the resting radius), so a dent pushes the painting in and a bulge carries it out. rot turns the picture. */
  warp(n: string, w: number, rot: number, k: (a: number) => number) {
    const i = pic(n); if (!i) return false; const c = this.c, iw = i.naturalWidth, ih = i.naturalHeight, h = w * ih / iw, ps = iw / w, W2 = w / 2, N = 20, r1 = 0.5; /* round 45: 20 wedges (was 40): two thirds of the tablet's frame went to 120 clipped draws */
    const ks: number[] = []; for (let j = 0; j <= N; j++) ks.push(k(j / N * TAU));
    const src = (a: number, q: number): [number, number] => [iw / 2 + cos(a - rot) * q * W2 * ps, ih / 2 + sin(a - rot) * q * W2 * ps * (iw / ih) * (h / w)];
    const tri = (d0: number[], d1: number[], d2: number[], s0: number[], s1: number[], s2: number[]) => {
      const dx1 = s1[0] - s0[0], dy1 = s1[1] - s0[1], dx2 = s2[0] - s0[0], dy2 = s2[1] - s0[1], det = dx1 * dy2 - dx2 * dy1; if (abs(det) < 1e-6) return;
      const du1 = d1[0] - d0[0], dv1 = d1[1] - d0[1], du2 = d2[0] - d0[0], dv2 = d2[1] - d0[1];
      const A = (du1 * dy2 - du2 * dy1) / det, C = (du2 * dx1 - du1 * dx2) / det, B = (dv1 * dy2 - dv2 * dy1) / det, D = (dv2 * dx1 - dv1 * dx2) / det, E = d0[0] - A * s0[0] - C * s0[1], F = d0[1] - B * s0[0] - D * s0[1];
      // the triangle grown a little from its middle, so neighbours overlap and no seam shows
      const mx = (d0[0] + d1[0] + d2[0]) / 3, my = (d0[1] + d1[1] + d2[1]) / 3, g = (p: number[]) => { const ex = p[0] - mx, ey = p[1] - my, l = hypot(ex, ey) || 1; return [p[0] + ex / l * W2 * 0.02, p[1] + ey / l * W2 * 0.02]; };
      const [p0, p1, p2] = [g(d0), g(d1), g(d2)];
      const x0 = max(0, floor(min(s0[0], s1[0], s2[0])) - 2), y0 = max(0, floor(min(s0[1], s1[1], s2[1])) - 2), x1 = min(iw, Math.ceil(max(s0[0], s1[0], s2[0])) + 2), y1 = min(ih, Math.ceil(max(s0[1], s1[1], s2[1])) + 2); if (x1 <= x0 || y1 <= y0) return;
      c.save(); c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.lineTo(p2[0], p2[1]); c.closePath(); c.clip(); c.transform(A, B, C, D, E, F); c.drawImage(i, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0); c.restore(); };
    const P = (a: number, q: number, f: number) => [cos(a) * q * W2 * f, sin(a) * q * W2 * f];
    for (let j = 0; j < N; j++) { const a0 = j / N * TAU, a1 = (j + 1) / N * TAU, k0 = ks[j], k1 = ks[j + 1], m0 = 1 + (k0 - 1) * 0.45, m1 = 1 + (k1 - 1) * 0.45;
      const c0 = [0, 0], i0 = P(a0, r1, m0), i1 = P(a1, r1, m1), o0 = P(a0, 1, k0), o1 = P(a1, 1, k1);
      tri(c0, i0, i1, src(0, 0), src(a0, r1), src(a1, r1)); tri(i0, o0, o1, src(a0, r1), src(a0, 1), src(a1, 1)); tri(i0, o1, i1, src(a0, r1), src(a1, 1), src(a1, r1)); }
    return true; }
  /** Round 41: big hunters killed from behind, bursting: the flash, the torn membrane flying off, the insides spilling. */
  bursts: { x: number; y: number; r: number; t: number; a: number; s: number; px: number; py: number; vd: number }[] = [];
  /** Round 41 (Collins: "hunter and your cell overlap under the kill flash ... it can't look like two sprites clipping"): where each big hunter
   *  was last drawn, pushed off you so its body meets your membrane rather than sinking into it (the rules let the two overlap while you
   *  chomp); the burst starts there. And low: the heartbeat while you are on your last life point; dire, the flash of the hit that put you there. */
  private doff = new Map<number, { x: number; y: number; dx: number; dy: number }>(); low = 0; dire = 0; drip = 0; wa = 0;
  /** Round 41 (Collins: "show a straight cut from the last first-life frame to the first cell-stage frame"): first life ends in a lilac light
   *  (main.ts); the cell stage opens in the same light, which clears over a second, under the card, so the cut does not jump from light to dark. */
  private pst = -1; private dawn0 = 0;
  /** Round 42: each bite you take of a hunter, where it landed (a: the way from you to it), for its splash; your cell's gulp (a spring:
   *  sw how much bigger you are drawn, swv its speed); fed, a warm glow while you eat a spill; since, seconds since the last kill. */
  hits: { x: number; y: number; t: number; a: number; s: number; mine?: boolean }[] = []; sw = 0; swv = 0; fed = 0; since = 99;
  /** Round 43 (Collins: "a snap when you catch something and a recoil when you get bitten"): stop, seconds the world holds still (a hit-stop:
   *  main.ts skips the rules while it runs); jolt/jv, a twist of your whole cell on a spring when you are bitten; tch, what was touching you
   *  last frame, so a new bump dents the membrane once with the speed it came in at. */
  stop = 0; jolt = 0; jv = 0; private tch = new Set<number>();
  /** Round 40: a bite on you jolts the camera in (punch, easing out); your size over the last second and a half (rh), so the camera breathes
   *  out a beat after you grow rather than with it; lr, the size at the last growth ripple. */
  punch = 0; rh: { t: number; r: number }[] = []; lr = 0; private dref: Deep | null = null;
  /** How a hunter that has you in its sights is drawn: eased per hunter, so its glow comes and goes smoothly. */
  private hunt = new WeakMap<Thing, number>();
  /** Lines in the world are thickened by less than the zoom (round 42: the camera came in about twice as close, and hairs drawn twice as
   *  thick read as quills). 1 on cards and the HUD. */
  lk = 1; zr = 0;
  private dotC: HTMLCanvasElement | null = null; private bokC: HTMLCanvasElement | null = null;
  /** A soft round speck, made once and drawn scaled: marine snow. And a blurred disc with a faint bright edge: a speck too near the lens. */
  private blurC = new Map<string, HTMLCanvasElement | ImageBitmap | null>();
  /** Round 44: a painting, blurred once (b px at 160 px across) and kept: the out-of-focus cells. */
  blurred(name: string, b: number, S0 = 160, fx = '') { const key = name + ':' + b + ':' + S0 + fx; if (this.blurC.has(key)) return this.blurC.get(key)!; const img = pic(name); if (!img || !img.naturalWidth) return null; const S = S0, v = document.createElement('canvas'); v.width = v.height = S + 6 * b; const x = v.getContext('2d')!; x.filter = `blur(${b}px)${fx}`; const k = S / max(img.naturalWidth, img.naturalHeight); x.drawImage(img, (v.width - img.naturalWidth * k) / 2, (v.height - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k); this.blurC.set(key, v); /* round 47: kept as a GPU image once made */ if (typeof createImageBitmap === 'function') createImageBitmap(v).then((bm) => this.blurC.set(key, bm), () => { /* keep the canvas */ }); return v; }
  /** Round 44: how far the water at the camera has carried things (Deep.flow, summed), for the layers that ride the current. */
  dfx = 0; dfy = 0; private toldFlow = false; private toldDrain = false;
  sprite(bokeh: boolean) { const have = bokeh ? this.bokC : this.dotC; if (have) return have; const v = document.createElement('canvas'); v.width = v.height = 64; const x = v.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    if (bokeh) { g.addColorStop(0, 'rgba(200,240,235,.5)'); g.addColorStop(0.7, 'rgba(200,240,235,.6)'); g.addColorStop(0.86, 'rgba(220,250,245,.75)'); g.addColorStop(1, 'rgba(220,250,245,0)'); } else { g.addColorStop(0, 'rgba(235,252,245,1)'); g.addColorStop(0.3, 'rgba(210,242,236,.6)'); g.addColorStop(1, 'rgba(200,240,235,0)'); }
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); if (bokeh) { const y = document.createElement('canvas'); y.width = y.height = 64; const q = y.getContext('2d')!; q.filter = 'blur(3px)'; q.drawImage(v, 0, 0); return this.bokC = y; } return this.dotC = v; }
  /** Round 39: the painted backdrops (tools/art/deepbg.cjs), softened and darkened once so the cells stand out, then tiled mirrored. */
  private floors = new Map<string, CanvasPattern | null>();
  /** Seamless without mirroring (the mirror showed as an inkblot). Round 38: the half-tile shift left its own seam through the middle of the
   *  tile (a light rectangle edge in play), so now each edge crossfades into the opposite one over a wide band: the tile is smaller than
   *  the picture by the band, and wraps onto itself with no seam anywhere. */
  floor(name: string) { if (this.floors.has(name)) return this.floors.get(name)!; const img = pic(name); if (!img) return null; const mk = (w: number, h: number) => { const v = document.createElement('canvas'); v.width = w; v.height = h; return v; };
    const wrap = (src: CanvasImageSource, w: number, h: number, across: boolean) => { const o = Math.round((across ? w : h) * 0.24), W = across ? w - o : w, H = across ? h : h - o, out = mk(W, H), x = out.getContext('2d')!; x.drawImage(src, 0, 0);
      const band = mk(across ? o : W, across ? H : o), b = band.getContext('2d')!; b.drawImage(src, across ? -W : 0, across ? 0 : -H); b.globalCompositeOperation = 'destination-in'; const g = across ? b.createLinearGradient(0, 0, o, 0) : b.createLinearGradient(0, 0, 0, o); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = g; b.fillRect(0, 0, band.width, band.height); x.drawImage(band, 0, 0); return out; };
    const a = wrap(img, img.naturalWidth, img.naturalHeight, true), t = wrap(a, a.width, a.height, false), w = t.width, h = t.height;
    /* Round 42: the mat is far below, so it is a little out of focus. A blur of the tile alone reads empty space past its edge and draws a
     * line along every seam, so the tile is laid three by three, blurred whole, and its middle copy kept: seamless. */
    const cv = mk(w, h), x = cv.getContext('2d')!, big = mk(w * 3, h * 3), bx = big.getContext('2d')!; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) bx.drawImage(t, i * w, j * h);
    x.filter = 'blur(2px) brightness(0.56) saturate(0.9)'; x.drawImage(big, -w, -h); x.filter = 'none';
    x.fillStyle = 'rgba(4,30,34,.34)'; x.fillRect(0, 0, w, h); const p = this.c.createPattern(cv, 'repeat'); this.floors.set(name, p); return p; }
  /** Round 40: light through rippling water, as a net of bright lines (caustics), drawn twice drifting against each other. */
  private caus: CanvasPattern | null = null;
  caustics() { if (this.caus) return this.caus; const S = 512, v = document.createElement('canvas'); v.width = v.height = S; const x = v.getContext('2d')!; x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 2.2; x.lineJoin = 'round';
    for (let i = 0; i < 46; i++) { const cx = random() * S, cy = random() * S, R = 26 + random() * 44, ph = random() * 7; for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) { x.beginPath(); for (let j = 0; j <= 24; j++) { const a = j / 24 * TAU, q = R * (1 + 0.25 * sin(a * 3 + ph) + 0.12 * sin(a * 5 + ph * 2)); j ? x.lineTo(cx + ox + cos(a) * q, cy + oy + sin(a) * q) : x.moveTo(cx + ox + cos(a) * q, cy + oy + sin(a) * q); } x.stroke(); } }
    const u = document.createElement('canvas'); u.width = u.height = S; const y = u.getContext('2d')!; y.filter = 'blur(3px)'; y.drawImage(v, 0, 0); this.caus = this.c.createPattern(u, 'repeat'); return this.caus; }
  /** The membrane's distance from your middle at local angle a: squashed along the swim, the soft body's springs, and a slow wobble. */
  rad(a: number, r: number, t: number, wob: number) {
    const s = this.still ? 1 : this.sb.s, base = r * (this.still ? 1 : 1 + this.brth + 0.022 * this.idle * sin(a * 2 + this.vt * 1.3)) / Math.sqrt((cos(a) / s) ** 2 + (sin(a) * s) ** 2); let o = 0;
    if (!this.still) { const f = (((a / TAU) % 1) + 1) % 1 * NS, i = floor(f), u = f - i; o = this.sb.off[i % NS] * (1 - u) + this.sb.off[(i + 1) % NS] * u; }
    return max(r * 0.35, base * (this.boxy ? boxK(a) : 1) + o + r * (wob * sin(a * 3 + t * 2.1) + wob * 0.6 * sin(a * 5 - t * 1.5) + 0.03 * sin(a * 7 + t * 2.9)) + (this.lobes ? r * 0.17 * max(0, sin(a * 3 - t * 0.55)) ** 2 : 0) /* round 45: false feet pour out in three slow lobes */);
  }
  memb(r: number, t: number, wob: number, k = 1) { const c = this.c; c.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU, q = k * this.rad(a, r, t, wob); i ? c.lineTo(cos(a) * q, sin(a) * q) : c.moveTo(cos(a) * q, sin(a) * q); } c.closePath(); }
  /** A soft blob outline for the other cells: an ellipse rx by ry that breathes. */
  blob(rx: number, ry: number, t: number, seed: number, amp: number) { const c = this.c; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, k = 1 + amp * (0.6 * sin(a * 3 + t * 2.1 + seed) + 0.4 * sin(a * 5 - t * 2.9 + seed * 2)); i ? c.lineTo(cos(a) * rx * k, sin(a) * ry * k) : c.moveTo(cos(a) * rx * k, sin(a) * ry * k); } c.closePath(); }
  /** One frame of the soft body: squash along the swim, a bulge on the outside of a turn, dents where things press and where food is taken
   *  in, two arms that flow round it and close, and the inside sloshing behind on a spring that overshoots when you stop. */
  soft(d: Deep, dt: number) {
    const b = this.sb, me = d.me, r = me.r; if (dt <= 0) return; dt = min(dt, 1 / 20);
    const v = hypot(me.vx, me.vy), fv = min(1, v / 260); /* round 46 (Collins: "does it breathe, wobble and drift, or sit there like a sticker?"): at rest it breathes, a slow swell */ this.idle += (1 - min(1, v / 90) - this.idle) * min(1, dt * 2); this.brth = 0.03 * sin(this.vt * 1.8) * (0.35 + 0.65 * this.idle); const wh = d.stage === 1 && d.has.has('whip') && me.stroke !== undefined;
    /* Round 42 (Collins: "the whip pushing you"): each power stroke (deep.ts me.stroke) shoves you from behind, so the body squashes short
     * along the swim on the stroke and springs back long on the recovery. */
    const sk = wh ? sin(me.stroke!) * (0.35 + 0.65 * min(1, v / 80)) : 0; b.s += (1 + 0.1 * fv + (me.dashT > 0 ? 0.14 : 0) - 0.12 * max(0, sk) + 0.05 * max(0, -sk) - b.s) * min(1, dt * (wh ? 16 : 8));
    this.vt += dt; if (wh) { const s0 = me.stroke!, s1 = s0 - dt * TAU * 3.2; if (sin(s0) >= 0.97 && sin(s1) < 0.97 && cos(s0) <= 0.3) { /* the push: a puff of water thrown back off the whip */ const L = r * 2.3; this.fx.push({ x: me.x - cos(me.a) * L, y: me.y - sin(me.a) * L, t: 0, k: 'wake', c: '', r: me.a }); } }
    // The contractile vacuole empties with a twitch: the membrane kicks out where it squirts and a puff of water leaves the cell.
    for (const o of this.cvs(d)) { const P = o.P, ph = (this.vt / P + o.o) % 1, pp = ((this.vt - dt) / P + o.o) % 1; if (pp < 0.86 && ph >= 0.86) { const la = Math.atan2(o.y, o.x); for (let i = 0; i < NS; i++) this.sb.vel[i] += r * 3.2 * gs(adiff(i / NS * TAU, la), 0.3); const wa = me.a + la; this.fx.push({ x: me.x + cos(wa) * r * 1.05, y: me.y + sin(wa) * r * 1.05, t: 0, k: 'puff', c: '', r: wa }); } } const w = cl(adiff(me.a, b.la) / dt / 6, -1, 1); b.la = me.a;
    /* round 46: a hard turn squashes the body (short along the swim) and throws the outside of the curve out */ b.s -= 0.12 * abs(w) * min(1, dt * 10); const tg = new Float32Array(NS); for (let i = 0; i < NS; i++) tg[i] = -r * 0.17 * w * sin(i / NS * TAU);
    const many = 1 / Math.sqrt(max(1, this.eats.length)); let ei = 0; for (const e of this.eats) { /* round 41: only the first two swallows at a time reach out with arms (many at once pushed out a teal lobe) */ const k = e.t / e.T, f = e.k.r * many * (e.s ?? 1), dent = f * 0.6 * sm(k / 0.22) * (1 - sm((k - 0.7) / 0.3)), arm = (ei++ < 2 ? 1 : 0) * (f * 0.9 + r * 0.12) * sm((k - 0.12) / 0.25) * (1 - sm((k - 0.78) / 0.22)), sp0 = min(1.1, 1.3 * f / r + 0.2), sp = sp0 * (1 - 0.65 * sm((k - 0.3) / 0.45)), wd = 0.12 + 0.35 * f / r;
      /* round 43 (Collins: "swallowing should have weight: a gulp, a stretch, a little lag"): as the meal is drawn in, it pushes the membrane out in a lump that sinks back */ const lump = f * 0.95 * sm((k - 0.56) / 0.12) * (1 - sm((k - 0.74) / 0.26));
      for (let i = 0; i < NS; i++) { const dd = adiff(i / NS * TAU, e.a); tg[i] += -dent * gs(dd, 0.14 + 0.45 * f / r) + arm * (gs(dd - sp, wd) + gs(dd + sp, wd)) + lump * gs(dd, 0.2 + 0.35 * f / r); } }
    const now = new Set<number>(); let ptx = 0, pty = 0;
    for (const q of d.things) { if (q.stuck || q.k === 'base') continue; const dx = q.x - me.x, dy = q.y - me.y, dist = hypot(dx, dy) || 1, ov = r + q.r - dist, a = Math.atan2(dy, dx) - me.a;
      /* round 43: food you can take, close by: the membrane reaches out for it, a pseudopod's start */
      if (d.stage === 1 && ov <= 0 && ov > -r * 0.8 && q.hp > 0 && q.r <= me.r * d.gulp && q.k !== 'cheat' && q.k !== 'rival' && q.k !== 'kin' && !(q.k === 'didi' && q.r > 20) && d.canSwallow(q.k)) { const g = 1 + ov / (r * 0.8); for (let i = 0; i < NS; i++) tg[i] += r * 0.17 * g * g * gs(adiff(i / NS * TAU, a), 0.18 + 0.4 * q.r / r); }
      if (ov <= 0 || ov > q.r * 2) continue; now.add(q.id);
      /* round 43: a new bump dents you as hard as it came in, and the dent rings round the membrane */
      if (!this.tch.has(q.id)) { const cv = max(0, -((q.vx - me.vx) * dx + (q.vy - me.vy) * dy) / dist), kk = r * min(24, 7 + cv / 12) * min(1, q.r / (r * 0.4)); for (let i = 0; i < NS; i++) { const dd = adiff(i / NS * TAU, a); b.vel[i] += kk * (-gs(dd, 0.48) + 0.4 * gs(abs(dd) - PI, 0.7)); }
        /* round 46 (Collins: "a soft membrane that squishes when it bumps things"): the whole body is knocked aside and springs back, the inside sloshes away from the knock, and a ripple rings out where it touched */ const ka = min(1.4, kk / (r * 12)); b.svx -= cos(a) * r * 3 * ka; b.svy -= sin(a) * r * 3 * ka; b.pvx -= cos(a) * r * 4 * ka; b.pvy -= sin(a) * r * 4 * ka; if (kk > r * 6 && !this.still) this.fx.push({ x: me.x + cos(a + me.a) * r, y: me.y + sin(a + me.a) * r, t: 0, k: 'bump', c: '', r: a + me.a }); }
      /* round 46: pressed on, you are squashed flat against it and pushed aside for as long as it presses */ ptx -= cos(a) * min(r * 0.28, ov * 0.45); pty -= sin(a) * min(r * 0.28, ov * 0.45); { const dn = min(r * 0.5, ov * 1.25); for (let i = 0; i < NS; i++) { const dd = adiff(i / NS * TAU, a); tg[i] += -dn * gs(dd, 0.42) + 0.3 * dn * gs(abs(dd) - PI, 0.8); } } }
    this.tch = now;
    for (let i = 0; i < NS; i++) { tg[i] = cl(tg[i], -r * 0.5, r * 0.22) /* round 41: no lobe out past about 1.12 r; round 43: 1.22 r, now the painting bends out with it */; b.vel[i] += ((tg[i] - b.off[i]) * 170 - b.vel[i] * 7.5) * dt; } /* round 46: less damping, so a knock jiggles */
    const o = b.off.slice(); for (let i = 0; i < NS; i++) { b.off[i] = o[i] + b.vel[i] * dt + 0.18 * ((o[(i + 1) % NS] + o[(i + NS - 1) % NS]) / 2 - o[i]); /* round 41: whatever kicks it (a bite, growth ripples, many swallows), the membrane never bulges out past about 1.12 r: beyond the painting it showed as a bare teal lobe */ if (b.off[i] > r * 0.22) { b.off[i] = r * 0.22; if (b.vel[i] > 0) b.vel[i] *= 0.3; } else if (b.off[i] < -r * 0.45) { b.off[i] = -r * 0.45; if (b.vel[i] < 0) b.vel[i] *= 0.3; } }
    const ca = cos(-me.a), sa = sin(-me.a), lx = me.vx * ca - me.vy * sa, ly = me.vx * sa + me.vy * ca, tx = -lx * 0.05 + r * 0.03 * this.idle * sin(this.vt * 0.7), ty = -ly * 0.05 + w * r * 0.16 + r * 0.025 * this.idle * sin(this.vt * 0.53 + 1);
    /* round 46: a softer spring with less damping: the inside lags a beat behind the outline and swings past */ b.svx += ((tx - b.sx) * 24 - b.svx * 2.6) * dt; b.svy += ((ty - b.sy) * 24 - b.svy * 2.6) * dt; b.sx = cl(b.sx + b.svx * dt, -r * 0.24, r * 0.24); b.sy = cl(b.sy + b.svy * dt, -r * 0.24, r * 0.24);
    b.pvx += ((cl(ptx, -r * 0.3, r * 0.3) - b.px) * 90 - b.pvx * 8) * dt; b.pvy += ((cl(pty, -r * 0.3, r * 0.3) - b.py) * 90 - b.pvy * 8) * dt; b.px = cl(b.px + b.pvx * dt, -r * 0.35, r * 0.35); b.py = cl(b.py + b.pvy * dt, -r * 0.35, r * 0.35);
    this.eats = this.eats.filter((e) => { e.t += dt; if (e.t < e.T) return true; if (e.mid !== undefined) { const m = this.mv.get(e.mid); if (m) { m.sqv += 7; m.vis = max(m.vis, 0.05); } } else if (d.stage === 0) this.fvAdd(e.k, e.a); return false; }); this.fv = this.fv.filter((f) => (f.t += dt) < 3.6);
    this.meals(d, dt, r);
    /* Round 41 (Collins: "seven meals at once turns into one warm smear"): each meal digesting keeps its own place in the cytoplasm: bags push
     * each other apart, keep off the nucleus and inside the membrane, and all drift slowly round together. Positions in radii. */
    { const n = this.fv.length, sc = min(1, Math.sqrt(4 / max(1, n))), br = (f: { k: Thing; t: number; n?: number }) => ((min(r * (0.28 + 0.03 * min(6, (f.n ?? 1) - 1)), f.k.r * 1.35) + 2) * (1 - 0.5 * f.t / 3.6) * sc) / r;
      for (const f of this.fv) if (f.x === undefined) { f.x = cos(f.a) * f.d; f.y = sin(f.a) * f.d; }
      for (let it = 0; it < 3; it++) for (let i = 0; i < n; i++) { const A = this.fv[i], ra = br(A); let ax = A.x!, ay = A.y!;
        for (let j = 0; j < n; j++) { if (j === i) continue; const B = this.fv[j], dx = ax - B.x!, dy = ay - B.y!, dd = hypot(dx, dy) || 1e-3, want = (ra + br(B)) * 1.12; if (dd < want) { const m = (want - dd) * 0.25; ax += dx / dd * m; ay += dy / dd * m; } }
        { const dx = ax + 0.12, dy = ay, dd = hypot(dx, dy) || 1e-3, want = 0.37 + ra; if (dd < want) { ax += dx / dd * (want - dd) * 0.5; ay += dy / dd * (want - dd) * 0.5; } }
        { const dd = hypot(ax, ay), lim = max(0.2, 0.8 - ra); if (dd > lim) { ax *= lim / dd; ay *= lim / dd; } }
        const ca = cos(dt * 0.07), sa = sin(dt * 0.07); A.x = ax * ca - ay * sa; A.y = ax * sa + ay * ca; } }
  }
  /** Food being taken in, in your frame: pressed into the dent, the arms flowing round it, then drawn inside in its own small bag of membrane. */
  engulf(d: Deep, r: number) {
    const c = this.c, sh = d.stage === 1 && d.has.has('shell'); for (const e of this.eats) { const k = e.t / e.T, f = e.k.r; let inn = sm((k - 0.55) / 0.45), q = r + f * 0.25 - (r * 0.55 + f * 0.25) * inn, aa = e.a;
      /* round 45: through a shell only at the opening: carried round the outside on a thread, then in */ if (sh && abs(e.a) > SHELL_GAP) { const to = Math.sign(e.a) * SHELL_GAP * 0.55, out = r * 1.24 + f * 0.45; if (k < 0.5) { aa = e.a + (to - e.a) * sm(k / 0.5); q = out; const ox = cos(to) * r * 1.02, oy = sin(to) * r * 1.02; c.strokeStyle = 'rgba(225,245,215,.55)'; c.lineWidth = this.lk * 1.1; c.beginPath(); c.moveTo(ox, oy); c.quadraticCurveTo(cos((aa + to) / 2) * out * 1.08, sin((aa + to) / 2) * out * 1.08, cos(aa) * q, sin(aa) * q); c.stroke(); } else { aa = to; inn = sm((k - 0.5) / 0.5); q = out - (out - r * 0.45) * inn; } }
      const x = cos(aa) * q, y = sin(aa) * q;
      const sc0 = (1 - 0.3 * inn) * (e.s ?? 1), ba = sm((k - 0.4) / 0.3), Rb = f * 1.35; c.save(); c.translate(x, y); c.scale(sc0, sc0); /* round 46 (Collins: "it sits as a little bubble inside"): once the arms close, the food is in its own bubble of membrane */ if (k > 0.4) { const g = c.createRadialGradient(0, 0, f * 0.55, 0, 0, Rb); g.addColorStop(0, 'rgba(200,245,240,0)'); g.addColorStop(0.78, `rgba(205,245,240,${0.2 * ba})`); g.addColorStop(1, `rgba(228,252,248,${0.42 * ba})`); c.fillStyle = g; c.beginPath(); c.arc(0, 0, Rb, 0, TAU); c.fill(); } if (false) { /* round 41 (Collins: "white ring round food late in a swallow ... find what draws it and kill it"): this stroked a white circle round the food; now the membrane closing over it is a faint soft bag with no edge */ const ba = 0.16 * sm((k - 0.5) / 0.3), g = c.createRadialGradient(0, 0, f * 0.7, 0, 0, f * 1.35); g.addColorStop(0, 'rgba(200,245,240,0)'); g.addColorStop(0.7, `rgba(205,245,240,${ba})`); g.addColorStop(1, 'rgba(205,245,240,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, f * 1.35, 0, TAU); c.fill(); } c.translate(-e.k.x, -e.k.y); this.thing(e.k, d); c.restore();
      if (k > 0.4) { c.save(); c.translate(x, y); c.scale(sc0, sc0); c.strokeStyle = `rgba(230,252,248,${0.38 * ba})`; c.lineWidth = this.lk * 1.2; c.beginPath(); c.arc(0, 0, Rb, 0, TAU); c.stroke(); c.fillStyle = `rgba(255,255,255,${0.6 * ba})`; c.beginPath(); c.ellipse(-Rb * 0.42, -Rb * 0.5, Rb * 0.24, Rb * 0.09, -0.7, 0, TAU); c.fill(); c.restore(); } }
  }
  /** Food vacuoles: the bag of membrane round each meal, shrinking as it is digested, drifting in the slosh. */
  vacuoles(d: Deep, r: number) {
    /* Round 40 (Collins: "the orange marbles inside the cell should look like food being broken down: soft, translucent, shrinking and fading
     * as it digests, maybe drifting in the cytoplasm"): a meal is seen whole only for a moment (a living cell eaten, fading fast); then it is a
     * soft cloud of its own colour in a thin bag, breaking into crumbs that drift apart, shrink and fade as the bag closes in. */
    const c = this.c, t = d.time, sc = min(1, Math.sqrt(4 / max(1, this.fv.length))); for (const f of this.fv) { const k = f.t / 3.6, x = ((f.x ?? cos(f.a) * f.d) + 0.03 * sin(t * 0.9 + f.k.id * 2)) * r, y = ((f.y ?? sin(f.a) * f.d) + 0.03 * cos(t * 0.8 + f.k.id)) * r, R0 = (min(r * (0.28 + 0.03 * min(6, (f.n ?? 1) - 1)), f.k.r * 1.35) + 2) * sc, R = R0 * (1 - 0.5 * k), j = frac(f.k.id * 0.618 + 0.3) - 0.5, [c0, g0, b0] = this.tint(f.k), cr = cl(Math.round(c0 + j * 60), 0, 255), cg = cl(Math.round(g0 - j * 40), 0, 255), cb = cl(Math.round(b0 + j * 70), 0, 255), fa = (1 - k) ** 1.2, edge = sm(f.t / 0.35);
      c.save(); c.translate(x, y);
      if (f.k.k !== 'fat' && f.k.k !== 'base' && k < 0.3) { c.save(); c.globalAlpha = (1 - k / 0.3) * 0.6; const s2 = (R / max(1, f.k.r)) * 0.7; c.scale(s2, s2); c.translate(-f.k.x, -f.k.y); this.thing(f.k, d); c.restore(); }
      { const g = c.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, `rgba(${cr},${cg},${cb},${0.72 * fa})`); g.addColorStop(0.6, `rgba(${cr},${cg},${cb},${0.4 * fa})`); g.addColorStop(1, `rgba(${cr},${cg},${cb},${0.06 * fa})`); c.fillStyle = g; this.blob(R * 1.08, R * 1.08, t, f.k.id, 0.07); c.fill(); }
      for (let i = 0; i < 6; i++) { const aa = i * 1.05 + f.k.id * 0.7 + t * (0.25 + 0.1 * (i % 3)), qq = R * (0.1 + 0.65 * k) * (0.55 + 0.45 * frac(i * 0.37 + f.k.id * 0.13)), rr = R * (0.3 - 0.18 * k) * (0.65 + 0.35 * ((i * 7) % 3) / 2), cx = cos(aa) * qq, cy = sin(aa) * qq, g = c.createRadialGradient(cx, cy, 0, cx, cy, rr);
        g.addColorStop(0, `rgba(${min(255, cr + 35)},${min(255, cg + 35)},${min(255, cb + 35)},${0.8 * fa})`); g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, rr, 0, TAU); c.fill(); }
      // Its own bag: a darker line just outside and a bright one just inside, so bags side by side read as separate clouds.
      this.blob(R * 1.12, R * 1.12, t, f.k.id, 0.07); c.strokeStyle = `rgba(4,26,32,${0.42 * fa * edge})`; c.lineWidth = r * 0.03; c.stroke(); c.strokeStyle = `rgba(230,252,248,${0.5 * fa * edge})`; c.lineWidth = r * 0.011; this.blob(R * 1.06, R * 1.06, t, f.k.id, 0.07); c.stroke();
      c.restore(); }
  }
  /** Round 42: where the nucleus sits now (it drifts gently in the cytoplasm), in your frame. */
  nucAt(r: number): [number, number] { const t = this.still ? 0 : this.vt; return [-r * 0.12 + r * 0.05 * sin(t * 0.31), r * 0.045 * sin(t * 0.23 + 1)]; }
  /** Round 42: your contractile vacuoles (every cell in fresh water bails itself out): where (in radii, your frame), the seconds a fill and
   *  squirt takes (faster with the part, which heals), and its phase offset. Two at level III. */
  cvs(d: Deep) { if (d.stage !== 1) return []; const L = d.lv('vacuole'), P = L ? 2.3 - 0.25 * (L - 1) : 3.4; return L > 2 ? [{ x: -0.5, y: 0.4, P, o: 0 }, { x: 0.28, y: 0.55, P, o: 0.5 }] : [{ x: -0.5, y: 0.4, P, o: 0 }]; }
  /** Round 42: keep the drawn bags in step with d.meals: a new meal gets a bag, a digested one pops shut, and the bags push apart, keep off
   *  the nucleus and inside you, and are carried slowly round by the streaming of the cytoplasm (cyclosis). */
  meals(d: Deep, dt: number, r: number) {
    if (d.stage !== 1) { this.mv.clear(); return; } const live = new Set<number>();
    for (const m of d.meals) { live.add(m.id); let v = this.mv.get(m.id); if (!v) { const a = random() * TAU; v = { x: cos(a) * 0.42, y: sin(a) * 0.42, vis: 0, sq: 0, sqv: 0, q: null, k: m.k, R: 0.2, gone: -1, m }; this.mv.set(m.id, v); } v.m = m;
      const pend = this.eats.some((e) => e.mid === m.id); if (!pend || v.vis > 0.04) v.vis = min(1, v.vis + dt * 4); v.R = min(0.38, 0.16 + 0.06 * Math.sqrt(m.v)) * (0.35 + 0.65 * Math.sqrt(max(0, m.left) / m.v)); }
    for (const [id, v] of this.mv) { if (!live.has(id) && v.gone < 0) v.gone = 0; if (v.gone >= 0) { v.gone += dt; if (v.gone > 0.45) this.mv.delete(id); } v.sqv += (-v.sq * 220 - v.sqv * 9) * dt; v.sq += v.sqv * dt; }
    this.fullF = max(0, this.fullF - dt * 1.5); this.nucG = max(0, this.nucG - dt * 1.2);
    const all = [...this.mv.values()], n = all.length; for (let it = 0; it < 3; it++) for (const A of all) { let ax = A.x, ay = A.y; const ra = A.R;
      for (const B of all) { if (B === A) continue; const dx = ax - B.x, dy = ay - B.y, dd = hypot(dx, dy) || 1e-3, want = (ra + B.R) * 1.15; if (dd < want) { const m = (want - dd) * 0.25; ax += dx / dd * m; ay += dy / dd * m; } }
      { const [nx, ny] = this.nucAt(1), dx = ax - nx, dy = ay - ny, dd = hypot(dx, dy) || 1e-3, want = 0.37 + ra; if (dd < want) { ax += dx / dd * (want - dd) * 0.5; ay += dy / dd * (want - dd) * 0.5; } }
      { const dd = hypot(ax, ay), lim = max(0.2, 0.8 - ra); if (dd > lim) { ax *= lim / dd; ay *= lim / dd; } }
      const ca = cos(dt * 0.12), sa = sin(dt * 0.12); A.x = ax * ca - ay * sa; A.y = ax * sa + ay * ca; } void n;
  }
  /** Round 42 (Collins: "the biology should be something you feel while playing: the swallow, the meal bags breaking down"): each meal in
   *  its food vacuole, drawn from deep.ts's Meal. The bag shrinks as the meal is digested; what was swallowed is seen inside it at first and
   *  fades as it breaks down into a cloud of crumbs; dark lysosomes (level III false feet) swim to it and fuse; when it is all digested the
   *  bag pops shut and its last drops scatter. The stream from each bag to the nucleus is drawn after the nucleus (stream()). */
  bags(d: Deep, r: number) {
    const c = this.c, t = this.vt, lys = d.lv('pseudo') >= 3;
    for (const [id, v] of this.mv) { if (v.vis <= 0.01) continue; const m = v.m, left = m ? max(0, m.left) / m.v : 0, cg0 = v.gone >= 0 ? 1 - sm(v.gone / 0.3) : 1, R = v.R * r * cg0 * (1 + 0.08 * v.sq), x = v.x * r + 0.02 * r * sin(t * 0.9 + id * 2), y = v.y * r + 0.02 * r * cos(t * 0.8 + id),
        j = frac(id * 0.618 + 0.3) - 0.5, [c0, g0, b0] = this.tint(v.q ?? ({ k: v.k, c: 0 } as Thing)), cr = cl(Math.round(c0 + j * 50), 0, 255), cgg = cl(Math.round(g0 - j * 35), 0, 255), cb = cl(Math.round(b0 + j * 60), 0, 255), fa = v.vis * (0.65 + 0.35 * left), p = 1 - left;
      c.save(); c.translate(x, y); c.rotate(id); c.scale(1 + 0.16 * v.sq, 1 - 0.16 * v.sq); c.rotate(-id);
      if (v.gone >= 0) { // Digested: the bag pops shut, a bright rim closing, its last drops thrown into the cytoplasm.
        const k = v.gone / 0.45; c.strokeStyle = `rgba(240,255,250,${0.8 * (1 - k)})`; c.lineWidth = r * 0.022 * (1 - k); c.beginPath(); c.arc(0, 0, max(0.1, R), 0, TAU); c.stroke();
        for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + id, q = r * (0.05 + 0.22 * sm(k)) ; c.fillStyle = `rgba(${min(255, cr + 50)},${min(255, cgg + 50)},${min(255, cb + 50)},${0.85 * (1 - k)})`; c.beginPath(); c.arc(cos(a) * q, sin(a) * q, r * 0.025 * (1 - 0.6 * k), 0, TAU); c.fill(); } c.restore(); continue; }
      // What was swallowed, still whole at first, fading as it is broken down.
      if (v.q && v.k !== 'fat' && v.k !== 'base' && left > 0.25) { c.save(); c.globalAlpha = 0.75 * v.vis * ((left - 0.25) / 0.75) ** 1.3; const s2 = R * 1.15 / max(1, v.q.r) * (0.75 + 0.25 * left); c.rotate(id * 1.3); c.scale(s2, s2); c.translate(-v.q.x, -v.q.y); this.thing(v.q, d); c.restore(); }
      { const g = c.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, `rgba(${cr},${cgg},${cb},${0.88 * fa})`); g.addColorStop(0.65, `rgba(${cr},${cgg},${cb},${0.58 * fa})`); g.addColorStop(1, `rgba(${cr},${cgg},${cb},${0.16 * fa})`); c.fillStyle = g; this.blob(R * 1.06, R * 1.06, t, id, 0.07); c.fill(); }
      // Crumbs: the meal breaking apart, drifting out from the middle and dissolving.
      for (let i = 0; i < 7; i++) { const aa = i * 0.9 + id * 0.7 + t * (0.25 + 0.1 * (i % 3)), qq = R * (0.1 + 0.6 * p) * (0.55 + 0.45 * frac(i * 0.37 + id * 0.13)), rr = R * (0.32 - 0.2 * p) * (0.65 + 0.35 * ((i * 7) % 3) / 2), cx = cos(aa) * qq, cy = sin(aa) * qq, g = c.createRadialGradient(cx, cy, 0, cx, cy, rr);
        g.addColorStop(0, `rgba(${min(255, cr + 35)},${min(255, cgg + 35)},${min(255, cb + 35)},${0.8 * fa})`); g.addColorStop(1, `rgba(${cr},${cgg},${cb},0)`); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, rr, 0, TAU); c.fill(); }
      // Its own bag of membrane: dark just outside, bright just inside. Flashes when it is squeezed (full).
      const ff = this.fullF; this.blob(R * 1.12, R * 1.12, t, id, 0.07); c.strokeStyle = `rgba(4,26,32,${0.22 * v.vis})`; c.lineWidth = r * 0.022; c.stroke(); c.strokeStyle = ff > 0 ? `rgba(255,${Math.round(252 - 60 * ff)},${Math.round(248 - 120 * ff)},${0.5 * v.vis + 0.4 * ff})` : `rgba(230,252,248,${0.5 * v.vis})`; c.lineWidth = r * (0.011 + 0.012 * ff); this.blob(R * 1.06, R * 1.06, t, id, 0.07); c.stroke();
      c.restore();
      // Lysosomes: small dark sacs of enzymes swim in from the cytoplasm and fuse with the bag, each with a little flash.
      if (lys && m && v.vis > 0.5) for (let i = 0; i < 2; i++) { const ph = frac(t * 0.42 + i * 0.5 + id * 0.31), s0 = id * 2.3 + i * 2.9 + t * 0.1, sx = cos(s0) * r * 0.6, sy = sin(s0) * r * 0.6, dx = x - sx, dy = y - sy, dd = hypot(dx, dy) || 1, ex = x - dx / dd * R * 1.05, ey = y - dy / dd * R * 1.05, k = sm(ph / 0.85), px = sx + (ex - sx) * k, py = sy + (ey - sy) * k;
        if (ph < 0.85) { c.fillStyle = 'rgba(70,26,52,.85)'; c.strokeStyle = 'rgba(255,205,225,.6)'; c.lineWidth = r * 0.01; c.beginPath(); c.arc(px, py, r * 0.045, 0, TAU); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,190,120,.7)'; c.beginPath(); c.arc(px, py, r * 0.016, 0, TAU); c.fill(); }
        else { const f = 1 - (ph - 0.85) / 0.15, g = c.createRadialGradient(ex, ey, 0, ex, ey, r * 0.08); g.addColorStop(0, `rgba(255,220,170,${0.7 * f})`); g.addColorStop(1, 'rgba(255,220,170,0)'); c.fillStyle = g; c.beginPath(); c.arc(ex, ey, r * 0.08, 0, TAU); c.fill(); } }
    }
    // Lysosomes waiting, with nothing to digest: a few dark sacs drifting in the cytoplasm.
    if (lys && !this.mv.size) for (let i = 0; i < 4; i++) { const a = i * 1.7 + t * 0.12, q = r * (0.45 + 0.15 * sin(t * 0.5 + i)); c.fillStyle = 'rgba(70,26,52,.8)'; c.strokeStyle = 'rgba(255,205,225,.55)'; c.lineWidth = r * 0.01; c.beginPath(); c.arc(cos(a) * q, sin(a) * q + r * 0.2, r * 0.042, 0, TAU); c.fill(); c.stroke(); }
  }
  /** Round 42: the meal turning into you, seen: from each digesting bag a stream of bright motes flows through the cytoplasm into the
   *  nucleus, thicker the faster it digests, and the nucleus glows with what reaches it. */
  stream(d: Deep, r: number) {
    const c = this.c, t = this.vt, [nx, ny] = this.nucAt(r); let tot = 0; const lys = d.lv('pseudo') >= 3 ? 2 : 1;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const [id, v] of this.mv) { const m = v.m; if (!m || v.gone >= 0 || v.vis < 0.3 || m.left <= 0) continue; const rate = m.v / m.T * lys; tot += rate; const x = v.x * r, y = v.y * r, dx = nx - x, dy = ny - y, L = hypot(dx, dy) || 1, px = -dy / L, py = dx / L, bend = (id % 2 ? 1 : -1) * L * 0.28, n = 5 + min(9, floor(rate * 3)), [c0, g0, b0] = this.tint(v.q ?? ({ k: v.k, c: 0 } as Thing)), col = `${min(255, c0 + 60)},${min(255, g0 + 60)},${min(255, b0 + 60)}`;
      for (let i = 0; i < n; i++) { const p = frac(t * (0.5 + 0.08 * rate) + i / n + id * 0.37), u = 0.1 + 0.9 * p, mx = x + dx * 0.5 + px * bend, my = y + dy * 0.5 + py * bend, qx = (1 - u) ** 2 * x + 2 * (1 - u) * u * mx + u * u * nx + sin(t * 3 + i * 2.1) * r * 0.015, qy = (1 - u) ** 2 * y + 2 * (1 - u) * u * my + u * u * ny + cos(t * 2.6 + i) * r * 0.015, a = sin(PI * p) * 0.9 * v.vis, rr = r * 0.027 * (1 - 0.45 * p);
        c.fillStyle = `rgba(${col},${0.22 * a})`; c.beginPath(); c.arc(qx, qy, rr * 2.6, 0, TAU); c.fill(); c.fillStyle = `rgba(${col},${a})`; c.beginPath(); c.arc(qx, qy, rr, 0, TAU); c.fill(); } }
    const gl = min(0.5, 0.12 * tot) * (0.8 + 0.2 * sin(t * 6)) + 0.45 * this.nucG; if (gl > 0.01) { const g = c.createRadialGradient(nx, ny, r * 0.15, nx, ny, r * 0.48); g.addColorStop(0, `rgba(255,236,190,${gl})`); g.addColorStop(1, 'rgba(255,236,190,0)'); c.fillStyle = g; c.beginPath(); c.arc(nx, ny, r * 0.48, 0, TAU); c.fill(); }
    c.restore();
  }
  /** Round 42 (Collins: "I want the cell to feel alive the whole time"): the inside always moving. Granules and bits of reticulum carried
   *  round the cell by the streaming of the cytoplasm (cyclosis), and the contractile vacuole: a star of canals that swells with water,
   *  drains into the vacuole, which fills and then squirts it out of the cell with a twitch (soft()). */
  alive(d: Deep, r: number) {
    const c = this.c, t = this.still ? 0 : this.vt;
    /* Round 42 follow-up (a kid should see the inside moving at a glance): the stream goes round in about 7 s; granules with a dark rim so they
     * stand off the painting, and bigger bodies riding it: green plastids and yellow oil drops. */
    const lap = TAU / 7; for (let i = 0; i < 30; i++) { const lane = frac(i * 0.7548 + 0.31 + 0.37 * sin(i * 1.7)), a = i * 2.4 + t * lap * (0.75 + 0.3 * lane), q = r * (0.5 + 0.3 * lane) * (1 + 0.05 * sin(a * 2 + i)), x = cos(a) * q, y = sin(a) * q * 0.92;
      if (i % 5 === 0) { c.strokeStyle = 'rgba(8,40,44,.45)'; c.lineWidth = r * 0.026; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + cos(a + 1.6) * r * 0.05, y + sin(a + 1.6) * r * 0.05, x + cos(a + PI / 2) * r * 0.11, y + sin(a + PI / 2) * r * 0.11); c.stroke(); c.strokeStyle = 'rgba(235,255,250,.8)'; c.lineWidth = r * 0.012; c.stroke(); c.lineCap = 'butt'; }
      else { const gr = r * (0.014 + 0.008 * (i % 3)); c.fillStyle = 'rgba(6,34,38,.38)'; c.beginPath(); c.arc(x, y, gr * 1.45, 0, TAU); c.fill(); c.fillStyle = i % 3 ? 'rgba(230,252,245,.68)' : 'rgba(255,228,160,.72)'; c.beginPath(); c.arc(x, y, gr, 0, TAU); c.fill(); } }
    for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.5 + t * lap, q = r * (0.63 + 0.05 * sin(a * 2 + i)), x = cos(a) * q, y = sin(a) * q * 0.92; c.save(); c.translate(x, y); c.rotate(a + PI / 2);
      c.fillStyle = 'rgba(4,30,34,.55)'; c.beginPath(); c.ellipse(0, 0, r * (i % 2 ? 0.075 : 0.105), r * (i % 2 ? 0.075 : 0.06), 0, 0, TAU); c.fill();
      if (i % 2 === 0) { const g = c.createLinearGradient(0, -r * 0.05, 0, r * 0.05); g.addColorStop(0, '#9ff08a'); g.addColorStop(1, '#2f9a48'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, r * 0.09, r * 0.048, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(20,90,40,.8)'; c.lineWidth = r * 0.008; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(k * r * 0.03, -r * 0.035); c.lineTo(k * r * 0.03, r * 0.035); c.stroke(); } }
      else { const g = c.createRadialGradient(-r * 0.02, -r * 0.02, 0, 0, 0, r * 0.062); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.5, '#ffd25a'); g.addColorStop(1, '#c98a1e'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 0.062, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(-r * 0.022, -r * 0.022, r * 0.016, 0, TAU); c.fill(); }
      c.restore(); }
    const L = d.lv('vacuole');
    for (const o of this.cvs(d)) { const ph = (t / o.P + o.o) % 1, x = o.x * r, y = o.y * r, fill = ph < 0.86 ? sm(ph / 0.86) : 1 - sm((ph - 0.86) / 0.06), canal = ph < 0.6 ? sm(ph / 0.3) : 1 - sm((ph - 0.6) / 0.26), n = L > 1 ? 8 : 6, cl0 = r * (L > 1 ? 0.3 : 0.22), R = r * (0.025 + (L ? 0.11 : 0.085) * fill);
      if (canal > 0.02) for (let k = 0; k < n; k++) { const a = k / n * TAU + 0.3, w = r * (0.006 + 0.016 * canal), x0 = x + cos(a) * R * 0.85, y0 = y + sin(a) * R * 0.85, x2 = x + cos(a + 0.22) * cl0, y2 = y + sin(a + 0.22) * cl0, mx = x + cos(a + 0.05) * cl0 * 0.55, my = y + sin(a + 0.05) * cl0 * 0.55; c.fillStyle = `rgba(205,242,255,${0.45 * canal})`; c.beginPath(); c.moveTo(x0 - sin(a) * w, y0 + cos(a) * w); c.quadraticCurveTo(mx - sin(a) * w * 0.8, my + cos(a) * w * 0.8, x2, y2); c.quadraticCurveTo(mx + sin(a) * w * 0.8, my - cos(a) * w * 0.8, x0 + sin(a) * w, y0 - cos(a) * w); c.closePath(); c.fill(); }
      const g = c.createRadialGradient(x - R * 0.3, y - R * 0.3, 0, x, y, R); g.addColorStop(0, `rgba(230,250,255,${0.3 + 0.2 * fill})`); g.addColorStop(1, `rgba(170,225,245,${0.12 + 0.1 * fill})`); c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); c.strokeStyle = `rgba(225,250,255,${0.45 + 0.35 * fill})`; c.lineWidth = r * 0.012; c.stroke(); }
  }
  /** The colour a meal breaks down to inside you. */
  tint(q: Thing): [number, number, number] { switch (q.k) { case 'fat': return [245, 196, 110]; case 'base': return ([[255, 140, 130], [255, 220, 120], [130, 225, 255], [160, 255, 140]] as [number, number, number][])[q.c] ?? [230, 210, 160]; case 'bact': return [160, 200, 100]; case 'alga': return [120, 210, 110]; case 'blue': return [80, 210, 190]; case 'purple': return [200, 140, 245]; case 'spiro': return [205, 220, 255]; case 'prey': return [190, 220, 235]; case 'didi': return [235, 165, 85]; case 'lacry': return [140, 220, 190]; case 'helio': return [240, 215, 140]; case 'coleps': return [200, 170, 90]; case 'amoeba': return [200, 195, 220]; case 'foram': return [240, 225, 190]; default: return [225, 220, 200]; } }
  /** A neck of membrane between two round bodies (a division pinching, a fusion joining), as one shape: stroked first, filled over. */
  neck(x1: number, y1: number, r1: number, x2: number, y2: number, r2: number, waist: number) {
    const c = this.c, dx = x2 - x1, dy = y2 - y1, L = hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, mx = (x1 + x2) / 2, my = (y1 + y2) / 2; c.beginPath();
    c.moveTo(x1 + nx * r1 * 0.72, y1 + ny * r1 * 0.72); c.quadraticCurveTo(mx + nx * waist, my + ny * waist, x2 + nx * r2 * 0.72, y2 + ny * r2 * 0.72); c.lineTo(x2 - nx * r2 * 0.72, y2 - ny * r2 * 0.72); c.quadraticCurveTo(mx - nx * waist, my - ny * waist, x1 - nx * r1 * 0.72, y1 - ny * r1 * 0.72); c.closePath();
  }
  /** What happened in the cell's world, drawn. */
  hear(e: DeepEv) {
    /* round 45: the gulp leans toward what was eaten (with a shell, toward the opening it goes in by) */ if (e.k === 'eat' && this.me) { const sh = this.dref?.stage === 1 && this.dref.has.has('shell'), ga = adiff(Math.atan2(e.y - this.me.y, e.x - this.me.x), this.me.a); this.gA = sh && abs(ga) > SHELL_GAP ? 0 : ga; this.gT = 0.4; }
    if (KIDS && e.k === 'eat' && this.dref?.stage === 1 && this.sparks.length < 14) { const W = this.cv.width, H = this.cv.height, d = this.dref, k = d.copy ? 1 : 0; for (let i = 0; i < 3; i++) this.sparks.push({ x: W / 2 + (e.x - this.cam.x) * this.z, y: H / 2 + (e.y - this.cam.y) * this.z, t: -i * 0.06, to: k }); }
    if (e.k === 'copy') { this.cpT = 0; this.gp[1] = 1.4; if (this.me) this.fx.push({ x: this.me.x, y: this.me.y, t: 0, k: 'gold', c: '#d8b8ff', r: 0 }); }
    if (e.k === 'divide') { this.cpT = -1; this.gp[2] = 1.4; }
    switch (e.k) {
      case 'eat': { const me = this.me; if (me) { const k: Thing = { id: -1 - floor(random() * 999), k: e.kind, x: 0, y: 0, vx: 0, vy: 0, a: random() * 7, r: e.r, hp: 1, t: 0, got: 0, stuck: false, c: e.c }; const a = adiff(Math.atan2(e.y - me.y, e.x - me.x), me.a), dd = this.dref, m = dd && dd.stage === 1 && !(e.kind === 'didi' && e.r > 20) ? dd.meals[dd.meals.length - 1] : undefined, v = m ? this.mv.get(m.id) : undefined;
          /* round 42: the swallow closes over its food into that meal's bag (deep.ts made it, or the spill's bag it joined) */ if (m && v && v.vis === 0 && !this.eats.some((x) => x.mid === m.id)) { v.x = cos(a) * 0.42; v.y = sin(a) * 0.42; } if (v && !v.q) v.q = k;
          const join = m ? this.eats.find((x) => x.mid === m.id && x.t < x.T * 0.75) : undefined, busy = this.eats.filter((x) => x.t < x.T * 0.8).length;
          /* round 42 follow-up: a swallow into a bag that is still closing joins that swallow (it swells a little); a third at once is drawn small and quick */ if (join) { join.k = { ...join.k, r: min(join.k.r * 1.06, me.r * 0.5) }; join.T = max(join.T, join.t + 0.35); } else if (this.eats.length < 7) this.eats.push({ k, a, t: 0, T: (busy >= 2 ? 0.6 : 0.85 + 1.1 * min(1, e.r / me.r)) /* round 46: slow enough to watch the wrap */ + (dd?.stage === 1 && dd.has.has('shell') && abs(a) > SHELL_GAP ? 0.45 : 0) /* round 45: the way round the shell */, mid: m?.id, s: busy >= 2 ? 0.55 : busy === 1 ? 0.75 : 1 }); else if (dd?.stage === 0) this.fvAdd(k, random() * TAU); else if (v) v.vis = max(v.vis, 0.05); } } for (let i = 0; i < 3; i++) this.fx.push({ x: e.x, y: e.y, t: 0, k: 'spark', c: e.kind === 'base' ? LETTER[floor(random() * 4)] : '#fff2c0', r: random() * TAU });
        /* Round 42: every swallow is a little gulp; the spill of a kill a big one, and you glow warm while you eat it (Collins: "a big pile of food I can feel myself grow from"). */
        if (e.kind !== 'didi' || e.r < 20) { const spill = this.since < 8; this.swv += spill ? 1.5 : 0.45; if (spill) this.fed = min(1.4, this.fed + 0.35); }
        /* Round 43: a swallow has weight (the inside lurches toward the meal and swings back), and catching something that swims is a snap: the
         * world holds still for three frames, your front lunges out round it, and the water cracks where it was taken. */
        { const m2 = this.me; if (m2 && this.dref?.stage === 1 && (e.kind !== 'didi' || e.r < 20)) { const a = Math.atan2(e.y - m2.y, e.x - m2.x), la = adiff(a, m2.a), big = min(1, e.r / m2.r * 1.6); this.sb.svx += cos(la) * m2.r * 2.4 * big; this.sb.svy += sin(la) * m2.r * 2.4 * big;
          if (e.kind === 'prey' || e.kind === 'amoeba' || e.kind === 'didi' || e.kind === 'foram') { this.stop = max(this.stop, 0.055); this.punch = max(this.punch, 0.3); for (let i = 0; i < NS; i++) this.sb.vel[i] += m2.r * 12 * gs(adiff(i / NS * TAU, la), 0.3); this.fx.push({ x: e.x, y: e.y, t: 0, k: 'snap', c: '', r: a }); } } }
        break;
      /* Round 41: a big hunter eaten from behind bursts; it is not swallowed whole (the 'eat' just before it is taken back off). Round 42: it
       * tears open on the side you bit, the side away from its mouth, so it faced away from you: its heading is from you to it. */
      case 'kill': { this.eats = this.eats.filter((x) => !(x.k.k === 'didi' && x.k.r === e.r)); const me = this.me; let ox = 0, oy = 0, bd = 12; for (const o of this.doff.values()) { const n = hypot(o.x - e.x, o.y - e.y); if (n < bd) { bd = n; ox = o.dx; oy = o.dy; } } this.doff.clear();
        /* Round 41: knocked off your mouth by the last bite, and your front wraps where it was (a dent, then the membrane flows back). */
        const away = me ? Math.atan2(e.y + oy - me.y, e.x + ox - me.x) : 0, ba = e.a ?? away; let push = e.r * 0.6; if (me) { const bx0 = e.x + ox, by0 = e.y + oy, dd = hypot(bx0 - me.x, by0 - me.y), ph = Math.atan2(me.y - by0, me.x - bx0) - ba, ext = 1 / Math.sqrt((cos(ph) / (e.r * 1.62)) ** 2 + (sin(ph) / (e.r * 0.88)) ** 2); push = max(push, me.r * 1.35 + ext - dd + e.r * 0.15); }
        /* and it keeps going, a little faster than you were swimming into it, so you do not swim through it */ const vd = me ? max(0, me.vx * cos(away) + me.vy * sin(away)) * 1.25 + 70 : 70;
        this.bursts.push({ x: e.x + ox, y: e.y + oy, r: e.r, t: 0, a: ba, s: random() * 9, px: cos(away) * push, py: sin(away) * push, vd });
        if (me) { const la = adiff(away, me.a); for (let i = 0; i < NS; i++) { const dd = adiff(i / NS * TAU, la); this.sb.vel[i] += me.r * (-9 * gs(dd, 0.45) + 4 * gs(abs(dd) - PI, 0.8)); } } this.punch = max(this.punch, 0.7); this.shake = 9; this.since = 0; this.swv += 1.2; /* round 43: the kill holds the world still a moment */ this.stop = max(this.stop, 0.12); break; }
      case 'hurt': { this.fx.push({ x: e.x, y: e.y, t: 0, k: 'hurt', c: '#ff5050', r: 0 }); this.shake = 10; this.punch = 1; const me = this.me, d = this.dref; if (!me) break;
        /* Round 40 (Collins: "when you ... get bitten ... does the game answer you?"): it caves in where it was hit and bulges out opposite, ripples run round the membrane, and your own cytoplasm puffs out of the wound. */
        let a = Math.atan2(-me.vy, -me.vx), best = 1e9; if (d) for (const q of d.things) if (q.k === 'didi' || q.k === 'amoeba' || q.k === 'rival') { const n = hypot(q.x - me.x, q.y - me.y) - q.r; if (n < best && n < me.r + 40) { best = n; a = Math.atan2(q.y - me.y, q.x - me.x); } }
        const la = adiff(a, me.a); for (let i = 0; i < NS; i++) { const dd = adiff(i / NS * TAU, la); this.sb.vel[i] += me.r * (-16 * gs(dd, 0.42) + 7 * gs(abs(dd) - PI, 0.7) + 5 * cos(dd * 5) * gs(dd, 1.1)); }
        /* round 43: a bite stops the world for a beat, twists you off it, and a red crescent flares where it bit */ this.stop = max(this.stop, me.hp <= 1.01 ? 0.14 : 0.085); this.jv += (la > 0 ? -1 : 1) * 7; this.fx.push({ x: me.x, y: me.y, t: 0, k: 'bitten', c: '', r: a });
        this.swv -= 0.9; this.hits.push({ x: me.x + cos(a) * me.r * 0.9, y: me.y + sin(a) * me.r * 0.9, t: 0, a: a + PI * 0.15, s: random() * 9, mine: true }); this.wa = la;
        /* Round 41 (Collins: "what happens on the frame you take damage hard enough to nearly die?"): the hit that leaves you on your last point
         * lands twice as hard: a deeper cave-in, a bigger burst of your cytoplasm, the screen jolts and goes dark red, and from then on you leak. */
        if (me.hp <= 1.01) { this.dire = 1; this.shake = 18; this.punch = 1.6; for (let i = 0; i < NS; i++) { const dd = adiff(i / NS * TAU, la); this.sb.vel[i] += me.r * (-14 * gs(dd, 0.5) + 6 * gs(abs(dd) - PI, 0.8)); } for (let i = 0; i < 2; i++) this.hits.push({ x: me.x + cos(a + (i - 0.5) * 0.5) * me.r * 0.9, y: me.y + sin(a + (i - 0.5) * 0.5) * me.r * 0.9, t: 0, a: a + (i - 0.5) * 0.8, s: random() * 9, mine: true }); } break; }
      /* Round 42 (Collins: "each bite to hit hard: a squish, the hunter flinching, a pulse"): your bite dents your own front in, splashes, and
       * shakes the screen a little; the hunter's flinch and the ring through its insides are drawn from its own ow. */
      case 'steal': { const me = this.me; if (e.mine && me) { const a = Math.atan2(e.y - me.y, e.x - me.x), la = adiff(a, me.a); this.hits.push({ x: e.x, y: e.y, t: 0, a, s: random() * 9 }); for (let i = 0; i < NS; i++) this.sb.vel[i] -= me.r * 7 * gs(adiff(i / NS * TAU, la), 0.38); this.swv += 0.35; this.shake = max(this.shake, 4); } else if (random() < 0.4) this.fx.push({ x: e.x, y: e.y, t: 0, k: 'spark', c: '#ff7a50', r: random() * TAU }); break; }
      case 'dart': this.fx.push({ x: e.x, y: e.y, t: 0, k: 'dart', c: '#e8f0ff', r: 0, to: e.to }); break;
      case 'gene': /* round 46 (Collins: "a part is earned ... a clear visual hit"): the body pops, swells and wobbles, and gold rays burst out of it */ if (this.me) { this.payoff(this.me); this.swv += 1.4; this.stop = max(this.stop, 0.07); for (let i = 0; i < 16; i++) this.fx.push({ x: this.me.x, y: this.me.y, t: 0, k: 'gold', c: '', r: i / 16 * TAU }); } this.pops.push({ part: e.part, lv: e.lv, from: e.from, n: e.n, t: 0 }); for (let i = 0; i < 3; i++) this.fx.push({ x: this.cam.x, y: this.cam.y, t: i * 0.12, k: 'ring', c: '#ffe680', r: 0 }); break;
      case 'purple': for (let i = 0; i < 8; i++) this.fx.push({ x: this.cam.x, y: this.cam.y, t: 0, k: 'spark', c: '#d9a8ff', r: random() * TAU }); break;
      case 'merge': for (let i = 0; i < 4; i++) this.fx.push({ x: 0, y: 0, t: i * 0.15, k: 'ring', c: '#e6c8ff', r: 0 }); break;
      case 'clamp': this.cue('veil', 'Your veil is on it! Hold on while it melts. Swim away to let go.', 4); break;
      case 'melt': for (let i = 0; i < 16; i++) this.fx.push({ x: e.x + (random() - 0.5) * e.r, y: e.y + (random() - 0.5) * e.r, t: 0, k: 'spark', c: '#ffd0ee', r: random() * TAU }); this.cue('melt', 'It broke down: a huge meal!', 3); break;
      case 'tricho': this.trs.push({ x: e.x, y: e.y, a: e.a, t: 0 }); this.cue('tricho', 'Your spring threads fired! The hunter is shoved off.', 4); break;
      case 'divide': break; /* round 42: no ring; the division itself is the event */
      /* Round 42: digestion, from deep.ts's meals. A new bag (its place is set by the swallow, in 'eat'); one digested pops shut and lights the nucleus. */
      case 'vacuole': { if (!this.mv.has(e.id)) { const q = random() * TAU; this.mv.set(e.id, { x: cos(q) * 0.42, y: sin(q) * 0.42, vis: 0, sq: 0, sqv: 0, q: null, k: e.kind, R: 0.2, gone: -1, m: null }); } break; }
      case 'digested': { const v = this.mv.get(e.id); if (v && v.gone < 0) v.gone = 0; this.nucG = 1; this.swv += 0.25; break; }
      /* Full: the food presses a dent into you and is pushed back out, and the bags inside squeeze. */
      case 'full': { const me = this.me; if (me) { const la = adiff(Math.atan2(e.y - me.y, e.x - me.x), me.a); for (let i = 0; i < NS; i++) this.sb.vel[i] -= me.r * 8 * gs(adiff(i / NS * TAU, la), 0.3); } for (const v of this.mv.values()) v.sqv += 10; this.fullF = 1; this.cue('full', 'Full: wait for your food vacuoles to digest before you swallow more.', 7); break; }
      case 'close': this.flashT = 0.12; this.shake = max(this.shake, 6); break;
      case 'giant': this.shake = max(this.shake, 4); break;
      case 'gulped': this.shake = max(this.shake, 16); break;
      case 'surface': this.shake = max(this.shake, 7); break;
      case 'made': this.flashT = e.boss ? 0.2 : 0.1; this.shake = max(this.shake, e.boss ? 10 : 5); break;
      case 'revenge': this.flashT = e.boss ? 0.4 : 0.22; this.shake = max(this.shake, e.boss ? 34 : 20); this.punch = 1; break;
      case 'pinch': this.loomT = 0; break;
      case 'lap': this.flashT = 0.3; this.shake = max(this.shake, 22); this.punch = 1; this.loomT = 0; break;
      case 'scar': this.punch = 0.6; break;
      /* round 54: the turn-arounds hit */ case 'outgrow': this.flashT = 0.18; this.shake = max(this.shake, 10); this.punch = 0.8; this.bigP = 1.6; break;
      case 'rematch': this.flashT = 0.25; this.shake = max(this.shake, 14); break;
      case 'bossgone': this.shake = max(this.shake, 8); break;
      case 'scatgulp': this.punch = 0.35 + 0.1 * min(3, e.n); this.hits.push({ x: e.x, y: e.y, t: 0, a: 0, s: random() * 9 }); break;
      case 'neckstuck': this.flashT = 0.08; break;
      case 'neckbite': this.flashT = 0.15; this.shake = max(this.shake, 12); this.punch = 0.9; this.hits.push({ x: e.x, y: e.y, t: 0, a: 0, s: random() * 9 }); break;
      case 'thrash': this.shake = max(this.shake, 7); break;
      case 'torefree': this.flashT = 0.14; this.shake = max(this.shake, 12); this.punch = 0.7; break;
      case 'vortex': if (!e.first) this.shake = max(this.shake, 4); break;
      case 'closecall': this.flashT = 0.1; this.shake = max(this.shake, 8); break;
      case 'weak': this.hits.push({ x: e.x, y: e.y, t: 0, a: 0, s: random() * 9 }); this.punch = 0.5; break;
      case 'trophy': this.flashT = 0.3; this.punch = 1; break;
      case 'lastpip': this.shake = max(this.shake, 14); this.pipFx = 1; break;
      case 'pipsafe': this.flashT = 0.12; this.pipFx = 0; break;
      /* round 53: the swan cell's neck hits you; a sun cell's ray stings */ case 'neck': this.shake = max(this.shake, 9); this.punch = 0.5; this.hits.push({ x: e.x, y: e.y, t: 0, a: 0, s: random() * 9 }); break;
      case 'sting': this.shake = max(this.shake, 3); break;
      case 'torn': this.tornT = 0.9; this.tornAt = { x: e.x, y: e.y, a: e.a, r: e.r }; this.flashT = 0.18; this.shake = max(this.shake, 16); this.punch = 1; break;
      case 'shadow': if (e.boss) this.shake = max(this.shake, 6); break;
      case 'latch': this.stop = max(this.stop, 0.06); break;
      case 'loom': { const me = this.me; if (this.dref && (this.dref.splitT > 0 || this.dref.risers.length || this.dref.lapT > 0)) break; /* round 51: while a hunter from below is on you, the only red is round you and its mouth */ if (me) { /* round 46 (Collins: "a hunter shows up"): red waves roll in from the side it comes from, and you flinch away from it */ const a = Math.atan2(e.y - me.y, e.x - me.x), la = adiff(a, me.a); for (let i = 0; i < NS; i++) { const dd = adiff(i / NS * TAU, la); this.sb.vel[i] += me.r * (-9 * gs(dd, 0.5) + 3.5 * gs(abs(dd) - PI, 0.8)); } this.sb.svx -= cos(la) * me.r * 2.2; this.sb.svy -= sin(la) * me.r * 2.2; this.sb.pvx -= cos(la) * me.r * 3; this.sb.pvy -= sin(la) * me.r * 3; this.jv += (la > 0 ? -1 : 1) * 5; this.shake = max(this.shake, 6); this.loomT = 1.8; this.loomA = a; } } this.cue('loom', 'A big hunter bites with its glowing front. Swim round behind it and eat it from the back.', 9); break;
      case 'grown': this.grew = { was: e.was, r: e.r, fits: new Set(e.fits), at: -1 }; break;
    }
  }
  /** Round 48: a dead animal's picture, darkened and drained the way a body is after a day on the mat, with pale patches of rot. */
  dead(name: string, tint: string, rot: boolean) { const key = name + tint; if (this.deadC.has(key)) return this.deadC.get(key)!; const img = pic(name); if (!img || !img.naturalWidth) return null;
    const w = min(900, img.naturalWidth), h = Math.round(w * img.naturalHeight / img.naturalWidth), v = document.createElement('canvas'); v.width = w; v.height = h; const x = v.getContext('2d')!; x.drawImage(img, 0, 0, w, h);
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = tint; x.fillRect(0, 0, w, h); if (rot) for (let i = 0; i < 26; i++) { const px = random() * w, py = h * (0.3 + 0.4 * random()), R = (0.02 + random() * 0.06) * w, g = x.createRadialGradient(px, py, 0, px, py, R); g.addColorStop(0, 'rgba(215,225,195,.35)'); g.addColorStop(1, 'rgba(215,225,195,0)'); x.fillStyle = g; x.fillRect(px - R, py - R, 2 * R, 2 * R); }
    this.deadC.set(key, v); return v; }
  /** Round 48: the carcass on the mat (world units), on its back; its wounds, glowing while there is food in them. */
  carcass(d: Deep, k: import('./deep').Carcass, t: number) {
    const c = this.c, img = this.dead(k.art, 'rgba(46,40,30,.58)', true); if (!img) return; const L = k.L, h = L * img.height / img.width;
    c.save(); c.translate(k.x, k.y); c.rotate(k.a); c.save(); c.translate(L * 0.03, L * 0.04); c.scale(1, h * 0.36 / (L * 0.48)); { const sg = c.createRadialGradient(0, 0, L * 0.15, 0, 0, L * 0.48); sg.addColorStop(0, 'rgba(0,8,8,.32)'); sg.addColorStop(1, 'rgba(0,8,8,0)'); c.fillStyle = sg; c.beginPath(); c.arc(0, 0, L * 0.48, 0, TAU); c.fill(); } c.restore(); c.scale(1, -1); c.drawImage(img, -L / 2, -h / 2, L, h); c.restore();
    for (const w of k.wounds) { const p = d.woundAt(k, w), f = w.max > 0 ? w.food / w.max : 0, R = 24 + 10 * f, pu = 0.75 + 0.25 * sin(t * 3 + w.u * 9);
      if (f > 0) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(p.x, p.y, R * 0.4, p.x, p.y, R * 2.6); g.addColorStop(0, `rgba(255,160,90,${0.32 * f * pu})`); g.addColorStop(1, 'rgba(255,120,60,0)'); c.fillStyle = g; c.fillRect(p.x - R * 2.6, p.y - R * 2.6, R * 5.2, R * 5.2); c.restore(); }
      c.save(); c.translate(p.x, p.y); c.rotate(k.a + 0.4 + w.u * 2); const torn = () => { c.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, rr = R * (0.86 + 0.09 * sin(i * 3.1 + w.v * 50) + 0.05 * sin(i * 7.3 + w.u * 30)); c.lineTo(cos(a) * rr * 1.45, sin(a) * rr * 0.62); } c.closePath(); };
      /* the bruised flesh round it */ { const bg = c.createRadialGradient(0, 0, R * 0.5, 0, 0, R * 1.9); bg.addColorStop(0, f > 0 ? 'rgba(120,40,28,.55)' : 'rgba(60,40,30,.4)'); bg.addColorStop(1, 'rgba(90,40,30,0)'); c.fillStyle = bg; c.beginPath(); c.ellipse(0, 0, R * 2.4, R * 1.3, 0, 0, TAU); c.fill(); }
      /* the opening: deep inside, dark; the raw edge lighter */ torn(); const ig = c.createRadialGradient(0, 0, 0, 0, 0, R * 1.3); ig.addColorStop(0, f > 0 ? 'rgba(28,4,4,.96)' : 'rgba(22,14,12,.85)'); ig.addColorStop(0.65, f > 0 ? 'rgba(96,22,16,.95)' : 'rgba(50,32,26,.8)'); ig.addColorStop(1, f > 0 ? 'rgba(170,70,50,.9)' : 'rgba(90,70,58,.7)'); c.fillStyle = ig; c.fill();
      c.strokeStyle = f > 0 ? 'rgba(225,150,120,.5)' : 'rgba(130,110,95,.35)'; c.lineWidth = this.lk * 1.2; c.stroke(); if (f > 0) { c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,190,140,${0.22 * f * pu})`; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(cos(i * 2.1) * R * 0.55, sin(i * 1.7) * R * 0.2, R * 0.09, 0, TAU); c.fill(); } } c.restore(); }
  }
  /** Round 48: inside something (the wound's torn rim or the Paramecium's skin over you); where you can latch; your latch filling. */
  /** Round 50: the hunter from below. Its shadow passes over you (a dark shape between you and the light, bigger than it, soft), the split
   *  under threat (a furrow pinching across you, a red rim, the time left as an arc), and the hit when you swallow it. World coordinates. */
  riserFx(d: Deep, t: number) {
    const c = this.c, me = d.me; this.tornT = max(0, this.tornT - this.dt0);
    /* round 52: the victory lap: a gold ring round you that runs down, and every runner marked with an arrow from you */
    if (d.lapT > 0) { const f = d.lapT / 18, p = 0.5 + 0.5 * sin(t * 8); c.save(); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,214,110,.25)'; c.lineWidth = me.r * 0.09; c.beginPath(); c.arc(me.x, me.y, me.r * 1.3, 0, TAU); c.stroke();
      c.strokeStyle = `rgba(255,220,120,${0.75 + 0.25 * p})`; c.shadowColor = '#ffd56a'; c.shadowBlur = 18; c.beginPath(); c.arc(me.x, me.y, me.r * 1.3, -PI / 2, -PI / 2 + TAU * f); c.stroke(); c.restore();
      for (const q of d.things) { if (!q.lapper || q.hp <= 0) continue; const a = Math.atan2(q.y - me.y, q.x - me.x), dd = Math.hypot(q.x - me.x, q.y - me.y); if (dd < me.r * 1.6) continue; const x = me.x + cos(a) * me.r * 1.55, y = me.y + sin(a) * me.r * 1.55, s = me.r * 0.16;
        c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = `rgba(255,226,140,${0.6 + 0.3 * p})`; c.beginPath(); c.moveTo(s * 1.4, 0); c.lineTo(-s * 0.6, -s); c.lineTo(-s * 0.2, 0); c.lineTo(-s * 0.6, s); c.closePath(); c.fill(); c.restore(); } }
    for (const R of d.risers) {
      /* round 51: its shadow is its own shape, its real size, nose toward you, darkening as it nears the top */
      if (R.phase === 'below') { const O = this.farB(R.skin ?? 'cl_didi'); if (O) { const k = min(1, R.t / 0.6) * (R.t > 2.4 ? max(0.35, 1 - (R.t - 2.4) / 1.2) : 1), S = R.r * 3.1 * 1.12; c.save(); c.translate(R.x, R.y); c.rotate(R.a); c.globalAlpha = 0.78 * k; c.drawImage(O, -S / 2, -S / 2, S, S); c.restore(); } continue; }
      const q = d.things.find((o) => o.id === R.id && o.hp > 0); if (!q) continue;
      /* the tell before it lunges: a red path from its mouth to you while it winds up facing you */
      if (R.phase === 'up' && q.sated === undefined && q.lg !== undefined && q.lg < DIDI.wind) { const k = q.lg / DIDI.wind, mx = q.x + cos(q.a) * q.r * 1.5, my = q.y + sin(q.a) * q.r * 1.5, dd = hypot(me.x - mx, me.y - my); if (dd < 520) { const a = Math.atan2(me.y - my, me.x - mx), w = q.r * 0.9;
        c.save(); c.translate(mx, my); c.rotate(a); const g = c.createLinearGradient(0, 0, dd, 0); g.addColorStop(0, `rgba(255,40,30,${0.55 * k})`); g.addColorStop(1, `rgba(255,40,30,${0.12 * k})`); c.fillStyle = g; c.beginPath(); c.moveTo(0, -w * 0.5); c.lineTo(dd, -me.r * 1.1); c.lineTo(dd, me.r * 1.1); c.lineTo(0, w * 0.5); c.closePath(); c.fill(); c.restore(); } }
      /* running: a gold ring round it (yours to catch), and a bar of how close it is to dying */
      if (R.phase === 'spent') { const p = 0.5 + 0.5 * sin(t * 6); c.save(); c.strokeStyle = `rgba(255,220,120,${0.35 + 0.4 * p})`; c.lineWidth = this.lk * 3; c.setLineDash([7 * this.lk, 6 * this.lk]); c.beginPath(); c.arc(q.x, q.y, q.r * 1.45, 0, TAU); c.stroke(); c.setLineDash([]);
        const b = min(1, q.bit ?? 0); c.strokeStyle = 'rgba(255,240,200,.95)'; c.lineWidth = this.lk * 5; c.beginPath(); c.arc(q.x, q.y, q.r * 1.65, -PI / 2, -PI / 2 + TAU * b); c.stroke(); c.restore(); }
    }
    /* the split under threat: a furrow across you, a red rim close round you, a ring that fills */
    if (d.splitT > 0) { const L = d.risers[0]?.boss ? 2.4 : 1.8, k = 1 - d.splitT / L, p = 0.5 + 0.5 * sin(t * 14); c.save(); c.translate(me.x, me.y); c.rotate(me.a + PI / 2);
      c.strokeStyle = `rgba(40,8,8,${0.5 + 0.4 * k})`; c.lineWidth = me.r * (0.1 + 0.25 * k); c.beginPath(); c.moveTo(-me.r * 1.05, 0); c.quadraticCurveTo(0, me.r * 0.3 * k, me.r * 1.05, 0); c.stroke();
      c.strokeStyle = `rgba(255,60,50,${0.5 + 0.4 * p})`; c.lineWidth = me.r * 0.12; c.beginPath(); c.arc(0, 0, me.r * 1.12, 0, TAU); c.stroke();
      c.strokeStyle = 'rgba(255,235,200,.95)'; c.lineWidth = me.r * 0.1; c.beginPath(); c.arc(0, 0, me.r * 1.3, -PI / 2, -PI / 2 + TAU * k); c.stroke(); c.restore(); }
    /* the failed split: your other half, torn away, carried off in its mouth as it goes back down */
    for (const q of d.things) { if (q.sated === undefined || q.hp <= 0 || !this.tornAt) continue; const T = this.tornAt, k = min(1, q.sated / 0.5), fade = max(0, 1 - max(0, q.sated - 1.6) / 1.4), mx = q.x + cos(q.a + PI) * 0 + cos(q.a) * q.r * 1.55, my = q.y + sin(q.a) * q.r * 1.55, x = T.x + (mx - T.x) * k, y = T.y + (my - T.y) * k, rr = T.r * (0.9 - 0.25 * k);
      c.save(); c.globalAlpha = 0.9 * fade; c.translate(x, y); c.rotate(q.a); if (pic('cl_me')) { c.save(); c.beginPath(); c.rect(-rr * 1.2, -rr * 1.2, rr * 1.2, rr * 2.4); c.clip(); this.spr('cl_me', rr * 2.2); c.restore(); }
      c.strokeStyle = 'rgba(255,70,55,.95)'; c.lineWidth = rr * 0.1; c.beginPath(); c.moveTo(0, -rr); for (let i = 1; i <= 8; i++) c.lineTo((i % 2 ? 1 : -1) * rr * 0.12, -rr + i * rr / 4); c.stroke(); c.restore(); }
  }
  /** Round 51: the torn half in flight (seconds left), and where it was torn from. */
  tornT = 0; tornAt: { x: number; y: number; a: number; r: number } | null = null;
  latchFx(d: Deep, t: number) {
    const c = this.c, me = d.me, I = d.inside;
    if (I) { c.save(); c.translate(me.x, me.y); if (I.k === 'wound') { c.fillStyle = 'rgba(80,20,12,.42)'; c.beginPath(); c.arc(0, 0, me.r * 1.02, 0, TAU); c.fill(); c.strokeStyle = 'rgba(150,50,35,.9)'; c.lineWidth = me.r * 0.35; c.beginPath(); for (let i = 0; i <= 18; i++) { const a = i / 18 * TAU, rr = me.r * (1.05 + 0.12 * sin(i * 2.3 + t * 2)); c.lineTo(cos(a) * rr, sin(a) * rr); } c.stroke(); }
      c.restore(); if (I.k === 'prey') { const q = d.things.find((x) => x.id === I.id); if (q) { c.save(); c.globalAlpha = 0.62 - 0.3 * (q.dig ?? 0); this.thing(q, d); c.restore(); } } return; }
    for (const q of d.things) { if (q.k !== 'prey' || q.hp <= 0 || q.r <= me.r * d.gulp || q.r >= me.r * 3.6 || hypot(q.x - me.x, q.y - me.y) > 520) continue; const p = d.mouthOf(q), pu = 0.6 + 0.4 * sin(t * 4 + q.id); c.strokeStyle = `rgba(255,228,150,${0.55 * pu})`; c.lineWidth = this.lk * 2; c.beginPath(); c.arc(p.x, p.y, me.r * 0.55, 0, TAU); c.stroke(); }
    if (d.latchT > 0) { c.strokeStyle = 'rgba(255,236,170,.95)'; c.lineWidth = this.lk * 3; c.beginPath(); c.arc(me.x, me.y, me.r * 1.3, -PI / 2, -PI / 2 + TAU * min(1, d.latchT / 0.4)); c.stroke(); }
  }
  /** Round 48: the giant, over everything (screen space): huge, dark, a little out of focus above the focal plane; the water rushing into its mouth;
   *  the dark it brings. And slow motion: the colour drains and the edges close in. */
  bl: Below[] = []; blDiv = -1; morsels: Morsel[] = []; morT = 4; gb: { k: string; x: number; y: number; px: number; py: number; dir: number; L: number; sp: number; yv: number; tilt: number } | null = null; gbNext = 5;
  /** Round 49 (Collins: "not a lot of giant things passing behind, which is one of the keys of that first stage of Spore"): the layer below.
   *  Always two or three things bigger than you swimming their own way below the play, clear enough to read, now and then catching and
   *  swallowing something; when you divide and grow they rise toward you and dissolve into your layer, and the next size up appears below.
   *  Behind everything, every 20 to 35 seconds, an animal of the next stage passes, far off, filling the screen. Replaces the old dim shapes
   *  (46 drawings a frame) with about six. */
  fgT = -1; blT = -1; blRise = -9;
  /** The animal passing far behind (part of the far background, which the tablet paints every other frame: so its own clock, from vt). */
  farGiant(W: number, H: number) {
    const c = this.c, P = this.cam, Z = this.z, dt = this.still || this.fgT < 0 ? 0 : min(0.1, max(0, this.vt - this.fgT)); this.fgT = this.vt; this.gbNext -= dt;
    if (!this.gb && this.gbNext <= 0) { const dir = brr() < 0.5 ? 1 : -1, L = H * (1.1 + brr() * 0.6); this.gb = { k: DEEP_GIANTS[floor(brr() * DEEP_GIANTS.length)], x: dir > 0 ? -L * 0.62 : W + L * 0.62, y: H * (0.3 + brr() * 0.4), px: P.x, py: P.y, dir, L, sp: (W + L * 1.25) / (18 + brr() * 8), yv: (brr() - 0.5) * 10, tilt: (brr() - 0.5) * 0.25 }; }
    const g = this.gb; if (g) { g.x += g.dir * g.sp * dt; g.y += g.yv * dt; const B = this.farB(g.k), sx = g.x - (P.x - g.px) * Z * 0.1, sy = g.y - (P.y - g.py) * Z * 0.1;
      if (B) { const h = g.L * 0.75, k = min(1, min(sx + g.L * 0.62, W + g.L * 0.62 - sx) / (g.L * 0.4)); c.save(); c.globalAlpha = 0.82 * max(0, k); c.translate(sx, sy + sin(this.vt * 0.5) * 6); c.rotate(g.tilt + sin(this.vt * 0.7) * 0.03); c.scale(g.dir, 1); c.drawImage(B, -g.L / 2, -h / 2 - (g.L - h) / 2, g.L, g.L); c.restore(); }
      if ((g.dir > 0 && sx > W + g.L * 0.65) || (g.dir < 0 && sx < -g.L * 0.65)) { this.gb = null; this.gbNext = 14 + brr() * 14; } }
  }
  below(d: Deep, W: number, H: number) {
    const c = this.c, P = this.cam, Z = this.z, dt = this.still || this.blT < 0 ? 0 : min(0.1, max(0, this.vt - this.blT)), p = 0.55, lad = LADDER[min(d.div, LADDER.length - 1)], diag = hypot(W, H) / 2; this.blT = this.vt;
    /* growing: what was below rises into your layer, once the split and the parts are behind you */ if (this.blDiv !== d.div && this.split <= 0 && !d.fit && !(this.grew && this.grew.at < 0)) { if (this.blDiv >= 0 && d.div > this.blDiv) { for (const b of this.bl) b.up = max(b.up, 0.001); this.blRise = this.vt; } else if (d.div < this.blDiv) this.bl = []; this.blDiv = d.div; }
    const cx = P.x * p, cy = P.y * p, far = (q: Below) => hypot(q.x - cx, q.y - cy) * Z;
    const want = W < 900 ? 2 : 3; if (this.bl.filter((b) => !b.up).length < want && dt > 0) { const k = lad[floor(brr() * lad.length)], animal = k.startsWith('a_'), s = (22 + 4 * min(d.div + 1, 4)) * (animal ? 4.2 + brr() * 1.8 : 3.2 + brr() * 1.8), first = (this.bl.length === 0 && this.vt < 3) || this.vt - this.blRise < 2.5 /* the next size up fades in where you can see it */, a0 = brr() * TAU, R = first ? brr() * diag * 0.7 / Z : (diag + s * 2 * Z) / Z, x = cx + cos(a0) * R, y = cy + sin(a0) * R, head = Math.atan2(cy - y, cx - x) + (brr() - 0.5) * 1.1; this.bl.push({ x, y, a: head, tA: head, turnT: 3 + brr() * 4, sp: (animal ? 34 : 22) + brr() * 18, k, s, born: this.vt, up: 0, pulse: 0 }); }
    /* now and then one of them catches something */ this.morT -= dt; if (this.morT <= 0 && this.morsels.length < 2) { this.morT = 6 + brr() * 6; const hunters = this.bl.filter((b) => !b.up && PREDS.has(b.k) && far(b) < diag * 0.9); if (hunters.length) { const b = hunters[floor(brr() * hunters.length)], side = (brr() - 0.5) * 1.4; this.morsels.push({ x: b.x + cos(b.a + side) * b.s * 3.2, y: b.y + sin(b.a + side) * b.s * 3.2, k: brr() < 0.6 ? 'cl_prey' : 'cl_bact', s: b.s * (0.22 + brr() * 0.1), by: b, eat: 0, age: 0 }); } }
    c.save(); c.translate(W / 2, H / 2); c.scale(Z, Z); c.translate(-cx, -cy);
    for (const m of this.morsels) { m.age += dt; const b = m.by, q = hypot(m.x - b.x, m.y - b.y); if (!m.eat) { b.tA = Math.atan2(m.y - b.y, m.x - b.x); const fl = Math.atan2(m.y - b.y, m.x - b.x); m.x += cos(fl) * 14 * dt; m.y += sin(fl) * 14 * dt; if (q < b.s * 0.5) { m.eat = 0.001; b.pulse = 1; } } else { m.eat += dt / 0.7; m.x += (b.x + cos(b.a) * b.s * 0.15 - m.x) * min(1, dt * 6); m.y += (b.y + sin(b.a) * b.s * 0.15 - m.y) * min(1, dt * 6); }
      const B = this.blurred(m.k, 2, 120); if (!B) continue; const S = m.s * 2 * (1 - 0.8 * min(1, m.eat)); c.save(); c.globalAlpha = 0.5 * (1 - min(1, m.eat)); c.translate(m.x, m.y); c.rotate(m.age * 0.8); c.drawImage(B, -S / 2, -S / 2, S, S); c.restore(); }
    this.morsels = this.morsels.filter((m) => m.eat < 1 && m.age < 14 && !m.by.up && this.bl.includes(m.by));
    for (const b of this.bl) { const hunting = this.morsels.some((m) => m.by === b && !m.eat); b.turnT -= dt; if (b.turnT <= 0 && !hunting) { b.turnT = 3 + brr() * 5; b.tA = b.a + (brr() - 0.5) * 1.6; } let da = b.tA - b.a; da = Math.atan2(sin(da), cos(da)); b.a += da * min(1, dt * 0.9); const v = b.sp * (hunting ? 1.7 : 1) * (1 + 0.15 * sin(this.vt * 2.2 + b.s)); b.x += cos(b.a) * v * dt; b.y += sin(b.a) * v * dt; b.pulse = max(0, b.pulse - dt * 1.5);
      if (b.up) b.up += dt / 1.8; const k = min(1, b.up), fadeIn = min(1, (this.vt - b.born) / 1.5), al = 0.62 * fadeIn * (b.up ? 1 - k * k : 1), S = b.s * 2 * (1 + 0.06 * sin(b.pulse * PI)) * (1 + 0.45 * k), animal = b.k.startsWith('a_');
      c.save(); c.translate(b.x, b.y); c.rotate(animal ? b.a : b.a + PI / 2 * 0); if (animal && cos(b.a) < 0) { c.rotate(PI); c.scale(-1, 1); }
      /* round 50: read as an animal, not smoke: a dark outline round a clear body, dimmed for depth (soft and pale it read as a smear) */ const O = this.farB(b.k), B = this.blurred(b.k, 1.1, 280, ' saturate(0.6) brightness(0.5)') /* round 51: sharp and bright they read as in your own layer */; if (O) { c.globalAlpha = al * 1.1 * (1 - 0.7 * k); const So = S * 1.07; c.drawImage(O, -So / 2, -So / 2, So, So); } if (B) { c.globalAlpha = min(1, al * 1.0) * (1 - 0.7 * k); c.drawImage(B, -S / 2, -S / 2, S, S); }
      if (k > 0) { const sharp = this.blurred(b.k, 0.5, 240); if (sharp) { c.globalAlpha = al * min(1, k * 2.5); c.drawImage(sharp, -S / 2, -S / 2, S, S); } }
      c.restore(); }
    c.restore();
    this.bl = this.bl.filter((b) => b.up < 1 && !(this.vt - b.born > 4 && far(b) > (diag + b.s * 2.6 * Z) * 1.25));
  }
  /** Round 49: an animal far behind, as the water shows it: darkened toward the water's colour, a little soft, its shape still clear (the first try, blurred hard and in its own colours, read as an orange smear). Made once. */
  farB(name: string) { const key = 'far:' + name; if (this.blurC.has(key)) return this.blurC.get(key)!; const img = pic(name); if (!img || !img.naturalWidth) return null; const S = 480, v = document.createElement('canvas'); v.width = v.height = S + 12; const x = v.getContext('2d')!; x.filter = 'blur(2px) saturate(0.3) brightness(0.3)'; const k = S / max(img.naturalWidth, img.naturalHeight); x.drawImage(img, (v.width - img.naturalWidth * k) / 2, (v.height - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k); x.filter = 'none'; x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(2,16,22,.6)'; x.fillRect(0, 0, v.width, v.height); this.blurC.set(key, v); if (typeof createImageBitmap === 'function') createImageBitmap(v).then((bm) => this.blurC.set(key, bm), () => { /* keep the canvas */ }); return v; }
  giant(d: Deep, W: number, H: number, t: number) {
    const c = this.c, P = this.cam, Z = this.z, g = d.giant;
    if (g) { const img = this.dead(g.art, 'rgba(6,26,34,.5)', false), dist = hypot(g.x - d.me.x, g.y - d.me.y), near = max(0, 1 - max(0, dist - g.L * 0.5) / 1800);
      c.save(); c.fillStyle = `rgba(0,6,10,${0.42 * near})`; c.fillRect(0, 0, W, H);
      if (img) { const L = g.L * Z, h = L * img.height / img.width; c.translate(W / 2 + (g.x - P.x) * Z, H / 2 + (g.y - P.y) * Z); c.rotate(g.a); c.globalAlpha = 0.93; c.drawImage(img, -L / 2, -h / 2, L, h); c.globalAlpha = 1;
        /* the water rushing into its mouth */ const mx = L * 0.44; c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(190,235,240,.35)'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 34; i++) { const a = i * 2.39996, q = ((t * 0.8 + i * 0.137) % 1), rr = 560 * Z * (1 - q), x = mx + cos(a) * rr, y = sin(a) * rr; c.moveTo(x, y); c.lineTo(mx + cos(a) * rr * 0.86, sin(a) * rr * 0.86); } c.stroke(); }
      c.restore(); }
    /* round 54: down to your last life: the screen's edge beats red, like a heart, until you get away */ if (d.pipT > 0 && d.me.hp > 0) { const hb = (d.time * 1.6) % 1, pulse = 0.35 + 0.5 * (hb < 0.15 ? hb / 0.15 : Math.exp(-(hb - 0.15) * 5)); c.save(); const vg = c.createRadialGradient(W / 2, H / 2, min(W, H) * 0.3, W / 2, H / 2, hypot(W, H) * 0.6); vg.addColorStop(0, 'rgba(180,0,0,0)'); vg.addColorStop(1, `rgba(190,10,10,${0.55 * pulse})`); c.fillStyle = vg; c.fillRect(0, 0, W, H); c.restore(); }
    if (d.slowT > 0 || this.flashT > 0) { const k = min(1, d.slowT / 0.3); this.flashT = max(0, this.flashT - 1 / 60); c.save(); c.globalCompositeOperation = 'saturation'; c.fillStyle = `rgba(128,128,128,${0.75 * k})`; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; const v = c.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, hypot(W, H) * 0.55); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${0.6 * k})`); c.fillStyle = v; c.fillRect(0, 0, W, H); if (this.flashT > 0) { c.fillStyle = `rgba(255,255,255,${this.flashT * 2})`; c.fillRect(0, 0, W, H); } c.restore(); }
  }
  draw(d: Deep, dt: number) {
    this.dt0 = dt; /* round 54, the 41 vs 46 fps question: the drifting background life thins itself when the frame rate falls under 50, and comes back above 58 (a fast PC keeps it all, a tablet gets its frames) */ { const f = dt > 0.001 && dt < 0.25 ? 1 / dt : this.fpsE; this.fpsE += (f - this.fpsE) * min(1, dt * 0.7); this.fxT -= dt; if (this.fxT <= 0) { if (this.fpsE < 50 && this.fxK > 0.35) { this.fxK = max(0.3, this.fxK - 0.2); this.fxT = 4; } else if (this.fpsE > 58 && this.fxK < 1) { this.fxK = min(1, this.fxK + 0.2); this.fxT = 10; } else this.fxT = 1; } }
    this.me = d.me; this.dref = d; if (d.stage === 1 && d.copy) this.cpT = this.cpT < 0 ? 9 : this.cpT + (this.still ? 0 : dt); else if (!d.copy) this.cpT = -1; this.soft(d, dt); if (this.pst === 0 && d.stage === 1 && !this.still) this.dawn0 = performance.now(); if (!this.still) this.pst = d.stage;
    const { cv } = this, W = cv.width, H = cv.height, me = d.me, st = d.stage, t = d.time; let c = this.c; const main = c;
    /* Round 42 (Collins: "make my cell big enough on screen at normal play that the painting, cilia and shell read"): the camera is about
     * twice as close as before, your cell about 230 px across at 1600 by 900, whatever its size; it looks a little ahead of where you swim,
     * and hunters out of sight are marked at the edge (threats). */
    /* The camera follows your size slowly and only part way, so growing is seen: after a kill's spill you are drawn bigger, and the view
     * widens over the next seconds (zr: the size the camera has caught up to). */
    const base = st ? 22 : 16; /* round 42: a stage started again runs its clock from 0: forget the old one (this list grew 60 a second for good) */ if (this.rh.length && this.rh[this.rh.length - 1].t > t) this.rh = []; this.rh.push({ t, r: me.r }); if (this.doff.size > 6) { const live = new Set(d.things.map((q) => q.id)); for (const k of [...this.doff.keys()]) if (!live.has(k)) this.doff.delete(k); } while (this.rh.length > 2 && this.rh[1].t <= t - 1.1) this.rh.shift(); const was = this.rh[0].t <= t - 1.1 ? this.rh[0].r : this.zr || me.r;
    /* Round 42 (Collins: "whether growing a size feels like a payoff"): after a division that made you bigger the camera stays framed for the
     * size you were (it comes in close on the division), holds a beat once you swim again so you fill more of the screen, then eases out. */
    const g0 = this.grew; if (g0 && g0.at < 0 && this.split <= 0 && dt > 0 && !d.fit) { g0.at = this.vt; this.payoff(me); if (this.held) { const [hs, ht] = this.held; this.held = null; this.tell(hs, ht); } } const hold = g0 ? (g0.at < 0 ? 1 : 1 - sm((this.vt - g0.at - 0.7) / 1.6)) : 0; if (g0 && g0.at >= 0 && this.vt - g0.at > 8.5) this.grew = null;
    const zt = hold > 0 ? g0!.was + (min(was, me.r + 0.5) - g0!.was) * (1 - hold) : min(was, me.r + 0.5);
    if (!(this.zr > 0) || abs(this.zr - me.r) > me.r) this.zr = me.r; else this.zr += (zt - this.zr) * min(1, dt * (hold > 0 ? 3 : 1.6));
    /* Round 42 (Collins: "whether a big hunter coming in feels scary"): one that has noticed you and is coming (deep.ts loom): dread rises as it
     * nears, the camera draws back a little so you see it come, the light dims on its side and its shadow falls across the mat from there. */
    { let best = 0, ba = 0, bq: Thing | null = null; if (st === 1 && !this.still) for (const q of d.things) { if (q.k !== 'didi' || q.r <= 20 || !q.loom || me.r >= q.r * 1.25 || q.hp <= 0) continue; const n = hypot(q.x - me.x, q.y - me.y), v = sm((860 - n) / 560); if (v > best) { best = v; ba = Math.atan2(q.y - me.y, q.x - me.x); bq = q; } }
      this.dread += (best - this.dread) * min(1, dt * 1.5); if (bq) { this.dreadA = ba; this.dq = bq; } else if (this.dread < 0.02) this.dq = null; }
    if (!(this.lr > 0) || me.r < this.lr - 4) this.lr = me.r; if (me.r - this.lr > 0.45 && dt > 0) { this.lr = me.r; for (let i = 0; i < NS; i++) this.sb.vel[i] += me.r * (2.2 + 1.6 * sin(i / NS * TAU * 4 + t * 5)); }
    const play = H * PLAY_Z / (max(12, this.zr) ** 0.6 * base ** 0.4), close = H * 0.2 / me.r, k = this.intro > 0 ? (this.intro0 = max(this.intro0, this.intro), this.intro -= dt, max(0, this.intro) / this.intro0) : (this.intro0 = 0), e = k * k * (3 - 2 * k); this.z = play + (close - play) * max(e, st === 0 && d.ending > 0 ? (() => { const q = min(1, d.ending / 1.6); return q * q * (3 - 2 * q) * 0.8; })() : 0); if (k > 0) { this.cam.x = me.x; this.cam.y = me.y; } if (st === 1) { const zw = d.zoom; this.zf += (zw - this.zf) * min(1, dt * (zw < this.zf ? 0.8 : 3)); this.z *= this.zf; }
    const ahead = 0.16 * (1 - e), lx = cl(me.vx * ahead, -50, 50), ly = cl(me.vy * ahead, -30, 30); this.cam.x += (me.x + lx - this.cam.x) * min(1, dt * 4.5); this.cam.y += (me.y + ly - this.cam.y) * min(1, dt * 4.5); this.shake = max(0, this.shake - dt * 30);
    this.punch = max(0, this.punch - dt * 2.5); this.z *= (1 + 0.06 * sm(this.punch)) * (1 - 0.2 * this.dread);
    /* Round 41: on your last life point the cell beats like a heart (a double beat about once a second): it swells and flushes, the edge of
     * the screen darkens red with it, and your cytoplasm drips from the wound. */
    const lowNow = me.hp > 0 && me.hp <= 1.01 && me.max > 1 && !this.still; this.low = lowNow ? this.low + dt : 0; this.dire = max(0, this.dire - dt * 1.6);
    if (lowNow) { const ph = this.low % 1.05, pp = (this.low - dt) % 1.05; if (dt > 0 && (pp > ph || (pp < 0.08 && ph >= 0.08) || (pp < 0.3 && ph >= 0.3))) { this.swv += 0.55; for (let i = 0; i < NS; i++) this.sb.vel[i] += me.r * 1.2; }
      this.drip += dt; if (this.drip > 0.45 && dt > 0) { this.drip = 0; const a = me.a + this.wa + (random() - 0.5) * 0.5; this.hits.push({ x: me.x + cos(a) * me.r * 0.95, y: me.y + sin(a) * me.r * 0.95, t: 0.25, a, s: random() * 9, mine: true }); } }
    this.lk = Math.sqrt(H * 0.066 / max(12, me.r) / this.z);
    // Your gulp: a spring that a swallow kicks, so you swell and settle. And the warm glow of a spill.
    if (dt > 0) { const h = min(dt, 1 / 30); this.swv += (-this.sw * 140 - this.swv * 9) * h; this.sw = cl(this.sw + this.swv * h, -0.12, 0.3); this.jv += (-this.jolt * 150 - this.jv * 10) * h; this.jolt = cl(this.jolt + this.jv * h, -0.45, 0.45); this.fed = max(0, this.fed - dt * 0.45); this.since += dt; }
    const P = this.cam, Z = this.z, u = H / 900; if (st === 1 && !this.still) d.view = [W / 2 / Z, H / 2 / Z];
    /* round 44: the current at the camera, summed: the layers below ride part of it, the water at your depth all of it */ if (!this.still && st === 1) { const [fx, fy] = d.flow(P.x, P.y); this.dfx += fx * dt; this.dfy += fy * dt; if (!this.toldFlow && d.time > 40 && hypot(fx, fy) > 27) { this.toldFlow = true; this.tell('A current is carrying you, and everything else in the water.', 5); } }
    /* round 45: on the tablet the far background is painted at half resolution (a quarter of the pixels), then scaled up in one draw */ const half = st === 1 && this.halfBg(); if (half) { const bw = Math.ceil(W / 2), bh = Math.ceil(H / 2); let fresh = false; if (!this.bgCv || this.bgCv.width !== bw || this.bgCv.height !== bh) { this.bgCv = document.createElement('canvas'); this.bgCv.width = bw; this.bgCv.height = bh; fresh = true; } this.bgN++; this.bgKeep = !fresh && !this.still && dt > 0 && this.bgN % 2 === 1; c = this.bgCv.getContext('2d')!; c.setTransform(0.5, 0, 0, 0.5, 0, 0); (this as unknown as { c: C2 }).c = c; this.bs = 0.5; }
    /* round 45: on the tablet, every other frame keeps the last background (it moves at a quarter of the camera's speed or less) */ if (!(half && this.bgKeep)) {
    // Water: lit from the surface above, darker toward the deep.
    { const g = c.createRadialGradient(W / 2, H * 0.3, 0, W / 2, H / 2, hypot(W, H) * 0.62); /* round 40: first life's water is the cell's, so the crossing does not jump in tone */ g.addColorStop(0, st ? '#0f3e48' : '#1a5560'); if (st) g.addColorStop(0.5, '#06222b'); g.addColorStop(1, st ? '#00070a' : '#03141c'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    // The mat, far below: out of focus, moving slowest. Caustics play on it, fixed to it.
    const FP = 0.24; { const F = this.floor('bg_deep1'); /* round 41: first life on the cell stage's mat (the vent painting was blotchier: the crossing jumped) */ if (F) { const s = H / 864 * 1.7; F.setTransform(new DOMMatrix([s, 0, 0, s, W / 2 - P.x * Z * FP, H / 2 - P.y * Z * FP])); c.fillStyle = F; /* round 47: far below the focus, the mat is a dim texture, not the scene */ if (st === 1) c.globalAlpha = 0.3; c.fillRect(0, 0, W, H); c.globalAlpha = 1; } }
    { const C = this.caustics(), s = H / 900; if (C) { c.save(); c.globalCompositeOperation = 'lighter'; for (const [k, sx, sy, a] of [[1.1, 9, 5, 0.11], [1.6, -6, 7, 0.075]]) { C.setTransform(new DOMMatrix([k * s, 0, 0, k * s, -P.x * Z * FP + t * sx * 3, -P.y * Z * FP + t * sy * 3])); c.globalAlpha = a; c.fillStyle = C; c.fillRect(0, 0, W, H); } c.restore(); } }
    /* Round 42: a big hunter coming for you. The light dims on its side of the screen, and its shadow, far bigger than it and soft (it is
     * high above the mat), slides across the mat ahead of it from that side. */
    if (this.dread > 0.01) { const dr = this.dread, a = this.dreadA, ex = W / 2 + cos(a) * W * 0.55, ey = H / 2 + sin(a) * H * 0.55, sees = d.stage !== 1 || d.has.has('eyespot'); let g: CanvasGradient; if (sees) { g = c.createLinearGradient(ex, ey, W / 2 - cos(a) * W * 0.1, H / 2 - sin(a) * H * 0.1); g.addColorStop(0, `rgba(1,6,22,${0.94 * dr})`); g.addColorStop(0.35, `rgba(2,10,30,${0.66 * dr})`); g.addColorStop(0.75, `rgba(4,14,36,${0.22 * dr})`); g.addColorStop(1, 'rgba(4,14,36,0)'); } else { /* round 43: no eyespot, no direction: the dark closes in from every side */ g = c.createRadialGradient(W / 2, H / 2, H * 0.22, W / 2, H / 2, hypot(W, H) * 0.56); g.addColorStop(0, 'rgba(4,14,36,0)'); g.addColorStop(0.45, `rgba(4,14,36,${0.2 * dr})`); g.addColorStop(0.8, `rgba(2,10,30,${0.6 * dr})`); g.addColorStop(1, `rgba(1,6,22,${0.85 * dr})`); } c.fillStyle = g; c.fillRect(0, 0, W, H);
      /* and colder: the warm greens of the mat drained toward blue on that side */ { const g2 = c.createLinearGradient(ex, ey, W / 2 + cos(a) * W * 0.05, H / 2 + sin(a) * H * 0.05); g2.addColorStop(0, `rgba(70,110,210,${0.75 * dr})`); g2.addColorStop(1, 'rgba(255,255,255,0)'); c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = g2; c.fillRect(0, 0, W, H); c.restore(); }
      const q = this.dq; if (q) { const sx = (q.x - P.x) * Z, sy = (q.y - P.y) * Z, L = hypot(sx, sy) || 1, lim = hypot(W, H) * 0.42, f = min(1, lim / L), px = W / 2 + sx * f + 40 * u, py = H / 2 + sy * f + 70 * u, R = q.r * Z * 3.4; c.save(); c.translate(px, py); c.rotate(q.a); c.scale(1.55, 0.95); const sg = c.createRadialGradient(0, 0, 0, 0, 0, R); sg.addColorStop(0, `rgba(0,3,10,${0.9 * dr})`); sg.addColorStop(0.6, `rgba(0,3,10,${0.6 * dr})`); sg.addColorStop(1, 'rgba(0,4,6,0)'); c.fillStyle = sg; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); c.restore(); } }
    // The water between: a haze that thickens with depth, so the mat sits back.
    { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(14,62,68,.08)'); g.addColorStop(1, 'rgba(2,22,28,.26)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    /* round 46 (Collins: "a drop of pond water under a microscope"): the light comes up through the drop, brightest in the middle of the field */ if (st === 1) { const lx = W * (0.5 + 0.06 * sin(t * 0.13)), ly = H * (0.46 + 0.05 * cos(t * 0.1)), g = c.createRadialGradient(lx, ly, 0, lx, ly, H * 0.78); /* round 47: the lamp breathes and its bright middle wanders */ g.addColorStop(0, `rgba(170,235,225,${0.1 + 0.04 * sin(t * 0.45)})`); g.addColorStop(0.55, 'rgba(160,220,205,.05)'); g.addColorStop(1, 'rgba(160,220,205,0)'); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore(); }
    /* round 47: a ripple of light crossing the whole drop, the way the light plays through a drop's moving surface: two nets of caustics over the water itself, drifting against each other, brighter where they cross */ if (st === 1) { const C = this.caustics(), s0 = H / 900; if (C) { c.save(); c.globalCompositeOperation = 'lighter'; for (const [k, sx, sy, a, pp] of [[2.6, 12, -5, 0.095, 0.6]]) { /* one net (two cost 3 fps on the tablet); it plays against the mat's own two */ C.setTransform(new DOMMatrix([k * s0, 0, 0, k * s0, -P.x * Z * pp + t * sx, -P.y * Z * pp + t * sy])); c.globalAlpha = a * (0.75 + 0.25 * sin(t * 0.37 + k)); c.fillStyle = C; c.fillRect(0, 0, W, H); } c.restore(); } }
    /* round 47: a broad soft band of light sweeps across the drop now and then */ if (st === 1) { const P0 = 13, k = (t % P0) / 3.6; if (k < 1) { const x = -W * 0.5 + k * W * 2, g = c.createLinearGradient(x - W * 0.3, 0, x + W * 0.3, H * 0.35); g.addColorStop(0, 'rgba(150,230,220,0)'); g.addColorStop(0.5, `rgba(170,240,225,${0.11 * sin(k * PI)})`); g.addColorStop(1, 'rgba(150,230,220,0)'); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; { const x0 = max(0, x - W * 0.62), x1 = min(W, x + W * 0.62); if (x1 > x0) c.fillRect(x0, 0, x1 - x0, H); } c.restore(); } }
    /* round 49 */ if (st === 1) this.farGiant(W, H);
    /* round 47: life at the other depths, out of focus, swimming its own way and glowing as in a dark-field microscope */ if (st === 1) { c.save(); c.globalCompositeOperation = 'lighter'; for (let gi = 0, gn = Math.ceil(ghosts.length * this.fxK); gi < gn; gi++) { const f = ghosts[gi]; if (f.p > 1) continue; const B = this.blurred(f.k, f.b); if (!B) continue; const S = f.s * u * 1.6, hd = f.a + t * f.turn, x = wrapv(f.x + cos(hd) * f.sp * u * t - (P.x - this.dfx * 0.45) * Z * f.p, W + S * 2) - S, y = wrapv(f.y + sin(hd) * f.sp * u * t - (P.y - this.dfy * 0.45) * Z * f.p, H + S * 2) - S; c.globalAlpha = f.al * (0.7 + 0.3 * sin(t * 0.21 + f.a * 3)); c.translate(x, y); c.rotate(hd); c.drawImage(B, -S / 2, -S / 2, S, S); c.setTransform(this.bs, 0, 0, this.bs, 0, 0); } c.restore(); }
    /* round 44: big cells far below, out of focus, riding the slower water near the mat */ if (st === 1) { c.save(); for (let di = 0, dn = Math.ceil(deepCells.length * this.fxK); di < dn; di++) { const f = deepCells[di]; const B = this.blurred(f.k, 5); if (!B) continue; const S = f.s * u * 1.6, x = wrapv(f.x - (P.x - this.dfx * 0.45) * Z * f.p, W + S * 2) - S, y = wrapv(f.y - (P.y - this.dfy * 0.45) * Z * f.p, H + S * 2) - S; c.globalAlpha = 0.2 + 0.06 * sin(t * 0.3 + f.a); c.translate(x, y); c.rotate(f.a + t * f.v); c.drawImage(B, -S / 2, -S / 2, S, S); c.setTransform(this.bs, 0, 0, this.bs, 0, 0); } c.restore(); }
    // Soft out-of-focus specks and light from above, as in the films. The beams sway slowly.
    c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0, mn = Math.ceil(14 * this.fxK); i < mn; i++) { const m = motes[i], x = wrapv(m.x * 1.3 - P.x * Z * 0.3 + t * 2, W + 300) - 150, y = wrapv(m.y - P.y * Z * 0.3 + t * 3, H + 300) - 150, R = (18 + m.r * 22) * u, bg = c.createRadialGradient(x, y, 0, x, y, R); bg.addColorStop(0, 'rgba(170,220,230,.09)'); bg.addColorStop(0.7, 'rgba(170,220,230,.045)'); bg.addColorStop(1, 'rgba(170,220,230,0)'); c.fillStyle = bg; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); } c.restore();
    { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const x = wrapv(i * 557 - P.x * Z * 0.12, W + 400) - 200; /* soft-edged, along its own slant: a hard-edged beam read as a light rectangle over the mat (round 38). Round 44: about twice as bright, and each breathes slowly */ const al = (0.17 + 0.07 * sin(t * 0.4 + i)) * (st === 1 ? 0.55 : 0.5) /* round 46: brighter; round 47: the drop's own light leads now, the shafts sit back */, lg = c.createLinearGradient(-130, 0, 130, 0); lg.addColorStop(0, 'rgba(170,240,220,0)'); lg.addColorStop(0.5, `rgba(185,245,215,${al})`); lg.addColorStop(1, 'rgba(170,240,220,0)'); c.save(); c.translate(x + 70, 0); c.scale(1.5 * u * (0.8 + 0.4 * ((i * 7) % 3) / 2), 1); c.rotate(-Math.atan2(120, H) + 0.09 * sin(t * 0.13 + i * 1.7)); c.fillStyle = lg; c.fillRect(-130, -200, 260, H * 1.6); c.restore(); } c.restore(); }
    // Life too far off to touch, drifting below.
    /* round 49: in the cell the layer below takes their place */ if (st !== 1) for (const f of far) { const k = Z * 0.6 * f.z, x = wrapv(f.x - P.x * Z * f.z + t * 4 * f.s, W + 200) - 100, y = wrapv(f.y - P.y * Z * f.z, H + 200) - 100, R = (st ? 14 : 8) * f.s * k * 1.6; c.save(); c.translate(x, y); c.rotate(f.a + t * 0.05 * f.s); if (st && pic(FAR[f.k])) { c.globalAlpha = 0.11; this.spr(FAR[f.k], R * 3.4); c.restore(); continue; } c.globalAlpha = 0.07; c.fillStyle = st ? '#9fd8c8' : '#a8d8e0'; c.strokeStyle = c.fillStyle; c.lineWidth = this.lk * (1.5); c.beginPath(); if (f.k === 0) c.roundRect(-R * 1.3, -R * 0.5, R * 2.6, R, R * 0.5); else if (f.k === 1) c.arc(0, 0, R, 0, TAU); else if (f.k === 2) { c.ellipse(0, 0, R * 1.6, R, 0, 0, TAU); } else { for (let j = 0; j <= 12; j++) { const xx = -R * 1.5 + j * R * 0.25, yy = sin(j * 1.2 + t * 3) * R * 0.3; j ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); c.restore(); continue; } c.fill(); c.restore(); }
    // Marine snow at two depths, each drifting with the current at its own speed, wobbling as it sinks.
    { const D = this.sprite(false); c.save(); for (const s of snow) { const w = 0.45 + 0.5 * s.p, x = wrapv(s.x - (P.x - this.dfx * w) * Z * s.p + t * (2 + 5 * s.p) + sin(t * 0.4 + s.ph) * 6, W + 60) - 30, y = wrapv(s.y - (P.y - this.dfy * w) * Z * s.p + t * (1 + 3 * s.p), H + 60) - 30, R = s.r * (0.7 + s.p) * u * 1.6; c.globalAlpha = s.a * (0.3 + 0.55 * s.p); c.drawImage(D, x - R, y - R, R * 2, R * 2); } c.restore(); }
    /* round 44: debris at middle depths, turning as the current carries it */ if (st === 1) { c.save(); for (const b of debris) { const x = wrapv(b.x - (P.x - this.dfx * 0.8) * Z * b.p + sin(t * 0.3 + b.a) * 8, W + 80) - 40, y = wrapv(b.y - (P.y - this.dfy * 0.8) * Z * b.p + cos(t * 0.25 + b.a) * 8, H + 80) - 40, R = b.r * u * (0.7 + b.p); c.translate(x, y); c.rotate(b.a + t * b.w); c.globalAlpha = b.al; const ci = ['150,128,88', '118,158,108', '196,206,188', '170,140,110'].indexOf(b.c); if (b.th) { c.strokeStyle = DEB_LINE[ci]; c.lineWidth = 1.2 * u; c.beginPath(); c.moveTo(-R * 2, 0); c.quadraticCurveTo(0, R * sin(t + b.a), R * 2, 0); c.stroke(); } else { c.fillStyle = DEB_FILL[ci]; c.scale(R, R); c.fill(flake(b)); if (b.r > 5) { c.fillStyle = 'rgba(255,255,240,.25)'; c.beginPath(); c.arc(-0.2, -0.2, 0.3, 0, TAU); c.fill(); } } c.setTransform(this.bs, 0, 0, this.bs, 0, 0); } c.restore(); }
    }
    if (half) { (this as unknown as { c: C2 }).c = main; c = main; this.bs = 1; c.drawImage(this.bgCv!, 0, 0, W, H); }
    /* round 49: the layer below, at full rate (it is nearer, and moves) */ if (st === 1) this.below(d, W, H);
    /* round 46 (Collins: "depth, drifting specks, a little parallax"): specks and tiny rods at your own depth, in focus, jiggling in place as things do in a drop of pond water, carried by the current */ if (st === 1) { const D = this.sprite(false); c.save(); for (const g of grains) { const x = wrapv(g.x - (P.x - this.dfx) * Z + sin(t * 3.1 + g.ph) * 1.6 * u + sin(t * 0.3 + g.ph) * 10 * u, W + 40) - 20, y = wrapv(g.y - (P.y - this.dfy) * Z + cos(t * 2.7 + g.ph * 1.3) * 1.6 * u + t * 3 * u, H + 40) - 20; const tw = 0.55 + 0.45 * max(0, sin(t * 1.9 + g.ph * 4)) ** 6 /* round 47: a glint as it turns */; if (g.rod) { const a = g.a + 0.4 * sin(t * 0.7 + g.ph), L = 5.5 * u; c.globalAlpha = 0.75 * tw + 0.2; c.strokeStyle = 'rgba(205,240,215,1)'; c.lineWidth = 2 * u; c.beginPath(); c.moveTo(x - cos(a) * L, y - sin(a) * L); c.lineTo(x + cos(a) * L, y + sin(a) * L); c.stroke(); } else { const R = g.r * u * 2.6 * (0.85 + 0.35 * tw); c.globalAlpha = 0.6 + 0.4 * tw; c.drawImage(D, x - R, y - R, R * 2, R * 2); } } c.restore(); }
    c.save(); c.translate(W / 2 + (random() - 0.5) * this.shake, H / 2 + (random() - 0.5) * this.shake); c.scale(Z, Z); c.translate(-P.x, -P.y);
    // Warm water.
    for (const v of d.vents) { const p = 0.85 + 0.15 * sin(t * 2 + v.x), vg = c.createRadialGradient(v.x, v.y, 0, v.x, v.y, v.r * 1.25); vg.addColorStop(0, `rgba(255,150,70,${0.34 * p})`); vg.addColorStop(0.6, `rgba(220,90,40,${0.14 * p})`); vg.addColorStop(1, 'rgba(200,60,20,0)'); c.fillStyle = vg; c.beginPath(); c.arc(v.x, v.y, v.r * 1.25, 0, TAU); c.fill(); c.strokeStyle = `rgba(255,190,120,${0.18 * p})`; c.lineWidth = this.lk * (2); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + t * 0.1, q = ((t * 30 + i * 40) % v.r); c.beginPath(); c.arc(v.x + cos(a) * q * 0.6, v.y - q, 3 + q * 0.03, 0, TAU); c.stroke(); } }
    /* round 48 */ if (st === 1 && d.carcass) this.carcass(d, d.carcass, t);
    /* round 44: threads of the current at your depth: specks carried by the water itself (Deep.flow), streaked along it, so the eddies show */ if (st === 1 && !this.still) { const hw = W / 2 / Z * 1.15, hh = H / 2 / Z * 1.15; c.save(); c.lineCap = 'round'; c.lineWidth = 1.5 * u / Z; const steps: number[][] = [[], [], [], []]; for (const p of curP) { p.life += dt; if (p.life > 4.5 || abs(p.x - P.x) > hw || abs(p.y - P.y) > hh) { if (p.life >= 0 || p.life > 4.5) { p.x = P.x + (random() * 2 - 1) * hw; p.y = P.y + (random() * 2 - 1) * hh; p.life = 0; } continue; } if (p.life < 0) continue; const [fx, fy] = d.flow(p.x, p.y); p.x += fx * dt; p.y += fy * dt; steps[min(3, floor(4 * sin(PI * p.life / 4.5)))].push(p.x - fx * 0.55, p.y - fy * 0.55, p.x, p.y); } /* round 45: one stroke per brightness step */ steps.forEach((s, k) => { if (!s.length) return; c.strokeStyle = CUR_STEP[k]; c.beginPath(); for (let j = 0; j < s.length; j += 4) { c.moveTo(s[j], s[j + 1]); c.lineTo(s[j + 2], s[j + 3]); } c.stroke(); }); c.restore(); }
    // A fusion: the two membranes run together through a neck that widens as you hold on.
    if (st === 1 && me.wrap > 0) { const q = d.things.find((x) => x.k === 'kin' && hypot(x.x - me.x, x.y - me.y) < me.r + x.r + 70); if (q) { const k = min(1, me.wrap / 2.2); this.neck(me.x, me.y, me.r, q.x, q.y, q.r, min(me.r, q.r) * (0.25 + 0.6 * k)); c.strokeStyle = 'rgba(240,245,210,.9)'; c.lineWidth = this.lk * (4.8); c.stroke(); c.fillStyle = 'rgba(120,170,160,.92)'; c.fill(); } }
    this.burst(dt, true);
    for (const q of d.things) if (!q.stuck) this.thing(q, d);
    // Swallowed: pulled into you, shrinking, then a bubble inside where it is digested.
    /* round 45: while you burst the sea goes dark round you */ if (d.dying > 0 && !this.still) { const k = 1 - d.dying / DIE; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = `rgba(16,0,6,${0.5 * sm(k / 0.25)})`; c.fillRect(0, 0, W, H); c.restore(); }
    /* round 45: the feeding veil spread over the big cell you cling to */ if (me.clamp) { const q = d.things.find((x) => x.id === me.clamp); if (q) { const k = q.dig ?? 0, w = 1 + 0.06 * sin(d.time * 3), long = q.k === 'prey' ? [1.62, 0.76] : [1.1, 1.1]; /* the sheet takes the shape of what it covers (a Paramecium is long) */ c.save(); c.globalAlpha = 0.25 + 0.45 * k; c.fillStyle = 'rgba(255,170,215,1)'; c.beginPath(); c.ellipse(q.x, q.y, q.r * long[0] * w, q.r * long[1] * w, q.a, 0, TAU); c.fill(); c.globalAlpha = 1; c.strokeStyle = 'rgba(255,225,245,.9)'; c.lineWidth = 2 * this.lk; c.setLineDash([6 * this.lk, 5 * this.lk]); c.lineDashOffset = -d.time * 30; c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(255,240,250,.8)'; for (let i = 0; i < 8; i++) { const a = i * 2.4 + d.time * 0.7, b = q.r * (0.3 + 0.6 * frac(i * 0.37 + d.time * 0.4)); c.beginPath(); c.arc(q.x + cos(a) * b, q.y + sin(a) * b, q.r * 0.05, 0, TAU); c.fill(); } c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 5 * this.lk; c.beginPath(); c.arc(q.x, q.y, q.r * 1.25, -PI / 2, -PI / 2 + TAU * k); c.stroke(); c.restore(); } }
    this.cell(d); this.grown(d); /* round 48 */ if (st === 1 && !this.still) this.latchFx(d, t); /* round 50 */ if (st === 1) this.riserFx(d, t);
    /* round 45: spring threads firing: a fan of long straight threads shot out at the biter */ this.trs = this.trs.filter((q) => (q.t += dt) < 0.6); for (const q of this.trs) { const k = q.t / 0.6, e = 1 - (1 - min(1, k * 3)) ** 2, R0 = me.r; c.save(); c.globalAlpha = 1 - k; c.strokeStyle = 'rgba(255,250,215,.95)'; c.lineWidth = 1.6 * this.lk; c.beginPath(); for (let i = 0; i < 16; i++) { const a = q.a + (i - 7.5) * 0.09, L = R0 * (1.2 + 2.2 * e) * (0.7 + 0.3 * frac(i * 0.618)); c.moveTo(me.x + cos(a) * R0, me.y + sin(a) * R0); c.lineTo(me.x + cos(a) * (R0 + L), me.y + sin(a) * (R0 + L)); } c.stroke(); c.restore(); }
    /* round 42 follow-up: your sister, swimming off, is drawn over your whip (it crossed over her) */
    this.gone = this.gone.filter((q) => (q.t += dt) < 3.2); for (const q of this.gone) { const k = q.t / 3.2, mv = q.t * 70 + 150 * (1 - Math.exp(-q.t * 3)), x = q.x + cos(q.a) * mv, y = q.y + sin(q.a) * mv; c.save(); c.globalAlpha = 0.75 * (1 - k); c.translate(x, y);
      /* round 48 (the promo films: a walled cell's sister swam off round and soft): she keeps the wall she was born with */ if (q.wall) { c.save(); c.rotate(q.a); const hw = q.r * 0.8 * BOX0; this.wallCell(0, 0, hw, hw * 0.92, d.time, 7, true); c.restore(); } else if (q.st === 0) this.bubble(q.r * 0.9, d.time, '#ffc860', 0); else if (pic('cl_me')) { c.save(); c.rotate(q.a); c.fillStyle = 'rgba(4,24,30,.5)'; c.beginPath(); c.arc(0, 0, q.r * 0.9, 0, TAU); c.fill(); c.clip(); this.spr('cl_me', q.r * 1.86); c.restore(); c.strokeStyle = 'rgba(215,250,255,.8)'; c.lineWidth = this.lk * (1.6); c.beginPath(); c.arc(0, 0, q.r * 0.9, 0, TAU); c.stroke(); c.save(); c.translate(-q.r * 0.1, 0); this.spr('cl_nucleus', q.r * 0.6); c.restore(); } else { c.fillStyle = 'rgba(160,215,220,.18)'; c.strokeStyle = 'rgba(215,245,250,.8)'; c.lineWidth = this.lk * (2); c.beginPath(); c.arc(0, 0, q.r * 0.9, 0, TAU); c.fill(); c.stroke(); c.fillStyle = 'rgba(150,120,200,.5)'; c.beginPath(); c.arc(0, 0, q.r * 0.28, 0, TAU); c.fill(); }
      c.font = `${Math.round(13 / this.z)}px Georgia, serif`; c.textAlign = 'center'; c.fillStyle = '#f0e4c8'; c.fillText(q.name, 0, q.r + 18 / this.z); c.restore(); }
    for (const q of d.things) if (q.stuck) this.thing(q, d);
    this.burst(dt, false); this.splash(dt);
    // Effects.
    this.fx = this.fx.filter((f) => (f.t += dt) < 0.8); c.save(); c.globalCompositeOperation = 'lighter';
    for (const f of this.fx) { const k = f.t / 0.8; c.globalAlpha = 1 - k; if (f.k === 'spark') { const x = f.x + cos(f.r) * (1 - (1 - k) ** 2) * 14, y = f.y + sin(f.r) * (1 - (1 - k) ** 2) * 14, rr = 1.2 + 1.4 * k, g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, f.c); g.addColorStop(1, 'rgba(255,255,255,0)'); c.save(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.55 * (1 - k); c.fillStyle = g; c.beginPath(); c.arc(x, y, rr, 0, TAU); c.fill(); c.restore(); } else if (f.k === 'ring') { const g = c.createRadialGradient(me.x, me.y, me.r * 0.5, me.x, me.y, me.r * (1.2 + k * 2.4)); g.addColorStop(0, 'rgba(255,240,170,0)'); g.addColorStop(0.75, f.c); g.addColorStop(1, 'rgba(255,240,170,0)'); c.globalAlpha = 0.35 * (1 - k); c.fillStyle = g; c.beginPath(); c.arc(me.x, me.y, me.r * (1.2 + k * 2.4), 0, TAU); c.fill(); } else if (f.k === 'hurt') { const R0 = me.r * (1.25 + k * 0.5), g = c.createRadialGradient(me.x, me.y, me.r * 0.7, me.x, me.y, R0); g.addColorStop(0, 'rgba(255,60,50,0)'); g.addColorStop(0.6, 'rgba(255,60,50,.55)'); g.addColorStop(1, 'rgba(255,60,50,0)'); c.fillStyle = g; c.beginPath(); c.arc(me.x, me.y, R0, 0, TAU); c.fill(); } else if (f.k === 'wake' || f.k === 'puff') { /* round 42: water thrown back by a stroke of the whip, or squirted out by the contractile vacuole */ const wk = f.k === 'wake', kk = min(1, f.t / (wk ? 0.6 : 0.5)), dx = cos(f.r), dy = sin(f.r), mv = (wk ? -1 : 1) * me.r * (wk ? 0.9 : 0.5) * sm(kk), x = f.x + dx * mv, y = f.y + dy * mv, R = me.r * (wk ? 0.25 + 0.5 * kk : 0.08 + 0.25 * kk); c.save(); c.globalAlpha = (wk ? 0.16 : 0.22) * (1 - kk); c.strokeStyle = 'rgba(210,245,250,1)'; c.lineWidth = me.r * (wk ? 0.035 : 0.025) * (1 - kk * 0.6); c.translate(x, y); c.rotate(f.r); c.scale(wk ? 0.55 : 1, 1); c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke(); c.restore(); }
      else if (f.k === 'snap') { /* round 43: the water cracks where a catch was taken: a bright ring snapping out and shards flung off */ const k2 = min(1, f.t / 0.32); if (k2 < 1) { c.save(); c.globalAlpha = 0.75 * (1 - k2); c.strokeStyle = 'rgba(235,255,250,1)'; c.lineWidth = me.r * 0.07 * (1 - k2); c.beginPath(); c.arc(f.x, f.y, me.r * (0.2 + 0.75 * sm(k2)), 0, TAU); c.stroke(); c.lineWidth = me.r * 0.035 * (1 - k2); for (let j = 0; j < 7; j++) { const a = f.r + PI + (j - 3) * 0.42, q0 = me.r * (0.3 + 0.9 * k2), q1 = q0 + me.r * 0.28 * (1 - k2); c.beginPath(); c.moveTo(f.x + cos(a) * q0, f.y + sin(a) * q0); c.lineTo(f.x + cos(a) * q1, f.y + sin(a) * q1); c.stroke(); } c.restore(); } }
      else if (f.k === 'bitten') { /* round 43: a red crescent flaring on the side that was bitten, and streaks thrown off it */ const k2 = min(1, f.t / 0.45); if (k2 < 1) { c.save(); c.globalAlpha = 0.85 * (1 - k2); const R0 = me.r * (1.08 + 0.3 * sm(k2)); c.strokeStyle = 'rgba(255,70,60,1)'; c.lineWidth = me.r * 0.16 * (1 - k2); c.beginPath(); c.arc(me.x, me.y, R0, f.r - 0.9, f.r + 0.9); c.stroke(); c.lineWidth = me.r * 0.05 * (1 - k2); for (let j = 0; j < 5; j++) { const a = f.r + (j - 2) * 0.3, q0 = R0 + me.r * 0.1, q1 = q0 + me.r * (0.2 + 0.5 * k2); c.beginPath(); c.moveTo(me.x + cos(a) * q0, me.y + sin(a) * q0); c.lineTo(me.x + cos(a) * q1, me.y + sin(a) * q1); c.stroke(); } c.restore(); } }
      else if (f.k === 'gold') { const e2 = 1 - (1 - k) ** 2, q0 = me.r * (1.05 + 1.7 * e2), q1 = q0 + me.r * 0.55 * (1 - k); c.strokeStyle = 'rgba(255,226,120,1)'; c.lineWidth = me.r * 0.08 * (1 - k) + 0.5; c.beginPath(); c.moveTo(me.x + cos(f.r) * q0, me.y + sin(f.r) * q0); c.lineTo(me.x + cos(f.r) * q1, me.y + sin(f.r) * q1); c.stroke(); }
      else if (f.k === 'bump') { const k2 = min(1, f.t / 0.4); if (k2 < 1) { c.globalAlpha = 0.55 * (1 - k2); c.strokeStyle = 'rgba(220,250,255,1)'; c.lineWidth = me.r * 0.05 * (1 - k2) + 0.4; c.beginPath(); c.arc(f.x, f.y, me.r * (0.12 + 0.5 * sm(k2)), 0, TAU); c.stroke(); } }
      else if (f.k === 'dart' && f.to) { c.strokeStyle = f.c; c.lineWidth = 2 * this.lk; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x + (f.to.x - f.x) * min(1, k * 4), f.y + (f.to.y - f.y) * min(1, k * 4)); c.stroke(); } }
    c.restore(); c.restore();
    // Near the lens: a few big blurred specks drifting past, faster than anything, over the play.
    { const B = this.sprite(true); c.save(); c.globalCompositeOperation = 'lighter'; for (const n of lens) { const x = wrapv(n.x - P.x * Z * n.p + t * 16, W + 500) - 250, y = wrapv(n.y - P.y * Z * n.p + t * 10 + sin(t * 0.2 + n.ph) * 24, H + 500) - 250, R = n.r * u; c.globalAlpha = 0.09 + 0.04 * sin(t * 0.5 + n.ph); c.drawImage(B, x - R, y - R, R * 2, R * 2); } c.restore(); }
    /* round 44: now and then a huge cell drifts across close to the lens, far out of focus, over everything */ if (st === 1 && !this.still) { c.save(); for (const f of nearCells) { const B = this.blurred(f.k, 12); if (!B) continue; const S = f.s * u * 1.6, x = wrapv(f.x - (P.x - this.dfx * 1.1) * Z * f.p + t * 14 * u, W * 2.4 + S * 2) - S, y = wrapv(f.y - (P.y - this.dfy * 1.1) * Z * f.p, H + S * 2) - S; if (x < -S || x > W + S) continue; c.globalAlpha = 0.22; c.translate(x, y); c.rotate(f.a + t * 0.03); c.drawImage(B, -S / 2, -S / 2, S, S); c.setTransform(1, 0, 0, 1, 0, 0); } c.restore(); }
    /* round 48 */ if (st === 1 && !this.still) this.giant(d, W, H, t);
    // Light from the surface at the top, the dark of the deep at the bottom and round the edge: what a cell can feel reaches farther with an eye.
    { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(150,230,215,.07)'); g.addColorStop(0.45, 'rgba(150,230,215,0)'); g.addColorStop(1, 'rgba(0,6,10,.22)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const s = cl(d.sight() / 560, 0.8, 2), vg = c.createRadialGradient(W / 2, H / 2, H * 0.36 * Math.sqrt(s), W / 2, H / 2, hypot(W, H) * 0.62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,4,6,${0.8 / s})`); c.fillStyle = vg; c.fillRect(0, 0, W, H); }
    if (this.low > 0 || this.dire > 0) { const ph = this.low % 1.05, bt = this.low > 0 ? gs(ph - 0.08, 0.05) + 0.7 * gs(ph - 0.3, 0.06) : 0, al = min(0.75, 0.22 + 0.3 * bt + 0.45 * this.dire), vg = c.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, hypot(W, H) * 0.6); vg.addColorStop(0, 'rgba(120,0,10,0)'); vg.addColorStop(1, `rgba(120,6,14,${al})`); c.fillStyle = vg; c.fillRect(0, 0, W, H); if (this.dire > 0) { c.fillStyle = `rgba(90,0,8,${0.2 * this.dire})`; c.fillRect(0, 0, W, H); } }
    /* round 46: a hunter has come: red waves roll in from its side of the screen */ if (this.loomT > 0) { this.loomT = max(0, this.loomT - dt); const k0 = 1 - this.loomT / 1.8, a = this.loomA, ex = W / 2 + cos(a) * W * 0.6, ey = H / 2 + sin(a) * H * 0.6; c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const k = k0 * 1.5 - i * 0.25; if (k <= 0 || k >= 1) continue; c.strokeStyle = `rgba(255,70,55,${0.75 * (1 - k)})`; c.lineWidth = (16 - 11 * k) * u; c.beginPath(); c.arc(ex, ey, (0.12 + 0.7 * sm(k)) * H, 0, TAU); c.stroke(); } const g = c.createRadialGradient(ex, ey, 0, ex, ey, H * 0.6); g.addColorStop(0, `rgba(255,40,30,${0.3 * (1 - k0)})`); g.addColorStop(1, 'rgba(255,40,30,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore(); }
    if (this.dawn0) { const k = (performance.now() - this.dawn0) / 1400; if (k < 1) { c.fillStyle = `rgba(235,215,255,${0.85 * (1 - sm(k))})`; c.fillRect(0, 0, W, H); } else this.dawn0 = 0; }
    this.lk = 1;
    this.threats(d);
    if (st === 1 && d.has.has('taste') && !(d.dying > 0)) this.taste(d);
    if (d.has.has('sense')) this.sense(d);
    if (st === 0 && !d.ending) { const q = d.things.filter((x) => x.k === 'purple').sort((a, b) => hypot(a.x - me.x, a.y - me.y) - hypot(b.x - me.x, b.y - me.y))[0]; if (q && (abs((q.x - this.cam.x) * this.z) > W / 2 - 40 || abs((q.y - this.cam.y) * this.z) > H / 2 - 40)) { /* round 41: a small painted purple bacterium glowing beside you on its side (it was a flat purple shard) */ const a = Math.atan2(q.y - me.y, q.x - me.x), R = (me.r + 46) * this.z, p = 0.6 + 0.4 * sin(t * 4), ex = W / 2 + cos(a) * R, ey = H / 2 + sin(a) * R, gr = c.createRadialGradient(ex, ey, 0, ex, ey, 34 * u); gr.addColorStop(0, `rgba(205,130,255,${0.35 * p})`); gr.addColorStop(1, 'rgba(205,130,255,0)'); c.save(); c.fillStyle = gr; c.beginPath(); c.arc(ex, ey, 34 * u, 0, TAU); c.fill(); c.translate(ex, ey); c.rotate(a); c.globalAlpha = 0.75 + 0.25 * p; this.mito(9 * u, t); c.globalAlpha = 0.55 * p; c.fillStyle = 'rgba(225,180,255,1)'; c.beginPath(); c.moveTo(30 * u, 0); c.lineTo(22 * u, 5 * u); c.lineTo(22 * u, -5 * u); c.fill(); c.restore(); } }
    if (st === 1) this.lensField(d, W, H, t);
    this.hud(d, dt);
    /* round 47: the children's page fades from its boot water (index.html) into the stage over 0.8 s, so the first painted frame does not jump */ const bs = KIDS ? (window as unknown as { __bootShot?: HTMLCanvasElement }).__bootShot : undefined; if (bs) { this.bootT += this.still ? 0 : min(dt, 1 / 30); const a = 1 - this.bootT / 0.8; if (a <= 0) (window as unknown as { __bootShot?: HTMLCanvasElement }).__bootShot = undefined; else { c.save(); c.globalAlpha = a * a * (3 - 2 * a); c.drawImage(bs, 0, 0, W, H); c.restore(); } }
  }
  /** Round 40 (Collins: "replace the grey star with something that reads as that creature at a glance"): an amoeba as a child would draw
   *  one, alive: a pale see-through blob pouring out slow round lobes, a dark nucleus and grains inside, rimmed in the hunter marker's red. */
  /** calm: the gene list's icon (round 40: the painting shrunk to icon size read as a grey star), without the red danger glow of the edge marker. */
  amoebaMark(R: number, t: number, calm = false) {
    const c = this.c, path = (k: number) => { c.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, f = 1 + 0.34 * max(0, sin(a * 3 + t * 0.8)) ** 2 + 0.16 * max(0, sin(a * 2 - t * 0.55 + 1)) ** 3 + 0.05 * sin(a * 7 + t * 1.6), x = cos(a) * R * f * k, y = sin(a) * R * f * k * 0.9; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); };
    c.save(); c.shadowColor = calm ? 'rgba(200,190,240,.5)' : 'rgba(255,70,50,.9)'; c.shadowBlur = calm ? 6 : 14; path(1); const g = c.createRadialGradient(-R * 0.2, -R * 0.2, R * 0.1, 0, 0, R * 1.3); g.addColorStop(0, 'rgba(240,232,250,.9)'); g.addColorStop(1, 'rgba(185,170,215,.6)'); c.fillStyle = g; c.fill(); c.restore();
    c.strokeStyle = calm ? 'rgba(230,225,250,.9)' : 'rgba(255,175,160,.9)'; c.lineWidth = 1.6; path(1); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; path(0.8); c.stroke();
    c.fillStyle = 'rgba(120,95,165,.75)'; for (let i = 0; i < 7; i++) { const a = i * 2.4 + t * 0.2, q = R * (0.3 + 0.35 * frac(i * 0.37)); c.beginPath(); c.arc(cos(a) * q, sin(a) * q * 0.85, R * 0.05, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(95,70,140,.9)'; c.beginPath(); c.ellipse(R * 0.12, -R * 0.08, R * 0.26, R * 0.22, 0.4, 0, TAU); c.fill(); c.fillStyle = 'rgba(60,40,100,.9)'; c.beginPath(); c.arc(R * 0.15, -R * 0.1, R * 0.08, 0, TAU); c.fill();
  }
  /** Round 42: with the camera close, a hunter is out of sight until it is nearly on you. Each big one near enough to come for you shows at
   *  the edge of the screen where it is: a red glow, brighter the nearer it is and beating fast while it comes at you, and its own picture
   *  turned the way it swims. */
  threats(d: Deep) {
    /* Round 43 (Collins: "you can detect off screen threats by default, I would make that an upgrade"): only an eyespot shows them, and each
     * level of it from farther off. Without one you only feel that something has noticed you (the dread darkens all round, not on its side). */
    const eye = d.stage === 1 ? d.lv('eyespot') : 1; if (!eye) return; const reach = 1 + 0.3 * (eye - 1);
    const { c, cv } = this, W = cv.width, H = cv.height, me = d.me, Z = this.z, t = d.time, u = H / 900, m = 70 * u;
    for (const q of d.things) { const big = (q.k === 'didi' && q.r > 20 && me.r < q.r * 1.25) || (q.k === 'amoeba' && me.r < q.r * 0.95); if (!big) continue;
      const lm = q.k === 'didi' && !!q.loom, far = (lm ? 880 : 720) * reach, sx = (q.x - this.cam.x) * Z, sy = (q.y - this.cam.y) * Z, dist = hypot(q.x - me.x, q.y - me.y), Rs = q.r * Z * 0.6; if (dist > far || (abs(sx) < W / 2 + Rs * 0.2 && abs(sy) < H / 2 + Rs * 0.2)) continue;
      const f = min((W / 2 - m) / max(1, abs(sx)), (H / 2 - m) / max(1, abs(sy))), ex = W / 2 + sx * f, ey = cl(H / 2 + sy * f, 205 * u, H - 120 * u), near = max(0, 1 - dist / far), sp = hypot(q.vx, q.vy) || 1, come = cl(((me.x - q.x) * q.vx + (me.y - q.y) * q.vy) / (dist * sp), 0, 1) * min(1, sp / 60);
      /* Round 42 (Collins: "whether a big hunter coming in feels scary"): one stalking you beats like a slow heart at the edge, a double thump
       * that quickens and grows as it comes. */
      const hb = lm ? (() => { const per = 1.5 - 0.7 * near, ph = (t % per) / per; return gs(ph - 0.1, 0.045) + 0.65 * gs(ph - 0.3, 0.05); })() : 0, bsc = lm ? (1 + 0.55 * near) * (1 + 0.16 * hb) : 1;
      c.save(); c.translate(ex, ey); c.scale(bsc, bsc); c.translate(-ex, -ey);
      const p = lm ? 0.55 + 0.45 * hb : 0.65 + 0.35 * sin(t * (3 + 9 * come)), R = (70 + 60 * near) * u, g = c.createRadialGradient(ex, ey, 0, ex, ey, R); g.addColorStop(0, `rgba(255,70,50,${(0.18 + 0.32 * near) * p * (0.5 + 0.5 * come)})`); g.addColorStop(1, 'rgba(255,60,40,0)'); c.save(); c.fillStyle = g; c.beginPath(); c.arc(ex, ey, R, 0, TAU); c.fill();
      c.translate(ex, ey); c.globalAlpha = 0.55 + 0.4 * near; c.rotate(q.k === 'didi' ? q.a : 0); if (q.k === 'didi') this.spr('cl_didi', 62 * u); else this.amoebaMark(25 * u, t + q.id); c.rotate(q.k === 'didi' ? -q.a : 0);
      const a = Math.atan2(sy, sx), L = 40 * u; c.fillStyle = `rgba(255,120,95,${0.5 + 0.4 * p})`; c.shadowColor = '#ff4030'; c.shadowBlur = 10; c.beginPath(); c.moveTo(cos(a) * (L + 12 * u), sin(a) * (L + 12 * u)); c.lineTo(cos(a + 0.35) * L, sin(a + 0.35) * L); c.lineTo(cos(a - 0.35) * L, sin(a - 0.35) * L); c.fill(); c.restore(); c.restore(); }
  }
  /** Round 42 (Collins: "get rid of the shard ring that looks like UI. Make it organic: the membrane tearing, cytoplasm and food spilling
   *  out"): a hunter killed from behind tears open at its back, where you bit. The tear widens, its edges peel back as flaps, its amber
   *  insides pour out as a cloud with grains in it, and the emptied body sags and fades. under: the cloud, drawn below everything; then the
   *  body, the flaps and the grains, drawn over you. No rings, no arcs. */
  burst(dt: number, under: boolean) {
    const c = this.c, T = 2.8; if (under) this.bursts = this.bursts.filter((b) => (b.t += dt) < T);
    for (const b of this.bursts) { const R = b.r, tt = b.t, k = tt / T, bx = -R * 1.4, open = sm(tt / 0.5), sag = sm((tt - 0.2) / 1.3); const kp = 1, pl = hypot(b.px, b.py) || 1, dr = b.vd * (1 - Math.exp(-tt * 0.6)) / 0.6, wx = b.x + b.px * kp + b.px / pl * dr, wy = b.y + b.py * kp + b.py / pl * dr, me = this.me, near = me ? 1 - cl((hypot(me.x - wx, me.y - wy) - me.r * 0.6) / (R * 1.7), 0, 1) : 0;
      c.save(); c.translate(wx, wy); c.rotate(b.a);
      if (under) { // The cloud: soft amber puffs, most pouring out of the tear behind, some seeping all round, slowing as they spread.
        for (let i = 0; i < 14; i++) { const sd = i * 2.399 + b.s, back = i % 4 !== 0, ang = back ? PI + sin(sd) * 1.05 : sd, sp = (0.6 + 0.7 * frac(sd * 3.7)) * R * (back ? 2.2 : 1.2), q = sp * (1 - Math.exp(-tt * 1.9)), x0 = back ? bx * 0.85 : -R * 0.45, x = x0 + cos(ang) * q, y = sin(ang) * q * 0.9, rr = R * (0.3 + 0.7 * sm(tt / 1.8)) * (0.6 + 0.6 * frac(sd * 5.1)), a = 0.32 * sm(tt / 0.25) * (1 - sm((tt - 0.5) / 1.9));
          if (a <= 0.003) continue; const g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, `rgba(236,168,74,${a})`); g.addColorStop(0.55, `rgba(214,138,52,${a * 0.55})`); g.addColorStop(1, 'rgba(190,110,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, rr, 0, TAU); c.fill(); } }
      else { // Over you: only the warm soft light of the moment it gives. Round 41: the body, its flaps and grains are all under your cell.
        if (tt < 0.35) { const f = 1 - tt / 0.35, g = c.createRadialGradient(bx, 0, 0, bx, 0, R * 1.3); g.addColorStop(0, `rgba(255,226,170,${0.3 * f})`); g.addColorStop(1, 'rgba(255,190,110,0)'); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.beginPath(); c.arc(bx, 0, R * 1.3, 0, TAU); c.fill(); }
        c.restore(); continue; }
      // The body, emptying: it sags flat and fades, cut open at the back by a ragged tear that widens.
      if (sag < 1 && pic('cl_didi')) { c.save(); c.globalAlpha = (1 - sag) * (1 - 0.85 * near); c.translate(R * 0.25 * sag, 0); c.scale(1 - 0.22 * sag, 1 - 0.5 * sag); c.beginPath();
        for (let i = 0; i <= 90; i++) { const th = i / 90 * TAU, dd = abs(adiff(th, PI)), w = 0.62 * open, ex = cos(th) * R * 1.62, ey = sin(th) * R * 0.88; let f = 1; if (dd < w) f = 1 - 0.72 * open * (1 - dd / w) ** 0.8 * (1 + 0.18 * sin(i * 7.3 + b.s)); i ? c.lineTo(ex * f, ey * f) : c.moveTo(ex * f, ey * f); }
        c.closePath(); c.clip(); this.spr('cl_didi', R * 3.1); c.fillStyle = `rgba(70,26,6,${0.35 * sag + 0.15 * open})`; c.fillRect(-R * 2, -R, R * 4, R * 2); c.restore(); }
      // The flaps: the torn edges of membrane peel back and curl out, thin and ragged, then fade.
      { const fa = (1 - sm((tt - 0.6) / 1.6)) * sm(tt / 0.12); if (fa > 0) for (const side of [-1, 1]) for (let j = 0; j < 2; j++) { const th = PI - side * 0.62 * open * (1 + 0.25 * j), x0 = cos(th) * R * 1.55 * (1 - 0.3 * sag), y0 = sin(th) * R * 0.86 * (1 - 0.5 * sag), dir = th + side * (0.4 + 1.3 * open) * (j ? 0.7 : 1), curl = side * (0.9 + 1.6 * sm(tt / 1.2)), L = R * (0.35 + 0.35 * open) * (j ? 0.65 : 1);
        let px = x0, py = y0; c.lineCap = 'round'; for (let s = 1; s <= 8; s++) { const f = s / 8, a = dir + curl * f, x = px + cos(a) * L / 8 * (1 + 0.15 * sin(s * 3.1 + b.s)), y = py + sin(a) * L / 8; c.strokeStyle = `rgba(248,212,150,${0.8 * fa * (1 - f * 0.55)})`; c.lineWidth = this.lk * R * 0.1 * (1 - f * 0.75); c.beginPath(); c.moveTo(px, py); c.lineTo(x, y); c.stroke(); px = x; py = y; } c.lineCap = 'butt'; } }
      // The grains of its insides, spilling out of the tear with the cloud and slowing.
      for (let i = 0; i < 30; i++) { const sd = i * 1.618 + b.s, ang = PI + sin(sd * 2.3) * (i % 3 ? 0.9 : 2.6), sp = R * (1.2 + 2.6 * frac(sd * 7.9)), q = sp * (1 - Math.exp(-tt * 2.4)), x = bx * 0.8 + cos(ang) * q, y = sin(ang) * q, a = sm(tt / 0.15) * (1 - sm((tt - 1.2) / 1.5)), rr = R * (0.035 + 0.03 * frac(sd * 3.3));
        if (a <= 0) continue; c.fillStyle = i % 5 ? `rgba(244,186,96,${0.85 * a})` : `rgba(255,240,205,${0.9 * a})`; c.beginPath(); c.arc(x, y, rr, 0, TAU); c.fill(); }
      c.restore(); }
  }
  /** Round 42: where each of your bites lands on a hunter: a quick soft flash at the contact, and amber droplets of its insides thrown off. */
  splash(dt: number) {
    const c = this.c; this.hits = this.hits.filter((h) => (h.t += dt) < 0.7); const r = this.me?.r ?? 20;
    for (const h of this.hits) { const k = h.t / 0.7; c.save(); c.translate(h.x, h.y);
      { const R = r * (0.45 + 0.5 * k), g = c.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, h.mine ? `rgba(200,255,245,${0.45 * (1 - k) ** 2})` : `rgba(255,236,196,${0.5 * (1 - k) ** 2})`); g.addColorStop(1, h.mine ? 'rgba(150,230,220,0)' : 'rgba(255,200,130,0)'); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); c.restore(); }
      for (let i = 0; i < 7; i++) { const sd = h.s + i * 2.1, a = h.a + sin(sd) * 1.1, q = r * (0.25 + (0.6 + 0.9 * frac(sd * 4.3)) * (1 - (1 - k) ** 3)), rr = r * (0.04 + 0.035 * frac(sd * 2.7)) * (1 - 0.5 * k); c.fillStyle = h.mine ? `rgba(130,215,210,${0.85 * (1 - k)})` : `rgba(240,176,84,${0.9 * (1 - k)})`; c.beginPath(); c.arc(cos(a) * q, sin(a) * q, rr, 0, TAU); c.fill(); c.fillStyle = `rgba(255,245,220,${0.7 * (1 - k)})`; c.beginPath(); c.arc(cos(a) * q - rr * 0.3, sin(a) * q - rr * 0.3, rr * 0.35, 0, TAU); c.fill(); }
      c.restore(); }
  }
  /** Round 42 (Collins: "make the split look like one cell pinching in two, not two pictures stacked"): the outline of a cell dividing, as
   *  one membrane. Two soft centres s either side of the middle pull the membrane (a field like metaballs, each rho strong): close together
   *  it is one round cell, then a peanut with a narrowing waist (the cleavage furrow), and past s = rho * sqrt 2 the waist snaps and there
   *  are two. Returned as one loop, or two, of points. */
  furrow(s: number, rho: number): [number, number][][] {
    const F = (x: number, y: number) => rho * rho / ((x - s) ** 2 + y * y + 1e-6) + rho * rho / ((x + s) ** 2 + y * y + 1e-6), N = 120, top = rho * 2.4 + s;
    const loop = (cx: number) => { const pts: [number, number][] = []; for (let i = 0; i < N; i++) { const a = i / N * TAU, ca = cos(a), sa = sin(a); let hi = top; if (cx && ca * cx < 0) hi = min(hi, abs(cx) / max(1e-3, abs(ca)) - 1e-3);
      const step = hi / 48; let lo = 0; for (let j = 48; j >= 0; j--) { const q = j * step; if (F(cx + ca * q, sa * q) >= 1) { lo = q; hi = min(hi, q + step); break; } }
      for (let b = 0; b < 12; b++) { const m = (lo + hi) / 2; if (F(cx + ca * m, sa * m) >= 1) lo = m; else hi = m; } pts.push([cx + ca * lo, sa * lo]); } return pts; };
    return 2 * rho * rho >= s * s ? [loop(0)] : [loop(-s), loop(s)];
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
    /* round 47: a walled cell cannot pinch in two: it grows long and builds a new wall across its middle */ if (d.has.has('shell')) { this.wallSplit(d, r, e, t); return; }
    // Mitosis, as one membrane: the chromosomes line up and are pulled to the two ends, and the cell pinches through a narrowing waist and parts.
    const go = sm(min(1, e / 0.92)), s = r * 1.5 * go + (this.partT > 0 ? r * 0.14 * sin(this.partT * 11) * Math.exp(-this.partT * 3.2) : 0) /* round 46: the halves spring apart past where they rest and back */, rho = r * (0.7071 + 0.09 * go), loops = this.furrow(s, rho), joined = loops.length === 1, lobe = r * (1 - 0.2 * go), me = d.me, h = d.has;
    /* round 46 (Collins: "the two halves wobble apart"): the membrane keeps its wobble all through, shivers as the waist draws in, and each half jiggles (long, then squat, then settling) once they part */ const jig = joined ? 0.045 * go * sin(t * 13) : 0.17 * Math.exp(-max(0, this.partT) * 3) * sin(max(0, this.partT) * 16); { for (const L of loops) { const mx = L.reduce((m, p) => m + p[0], 0) / L.length; for (const p of L) { const dx = p[0] - mx, a = Math.atan2(p[1], dx), wv = 1 + 0.045 * sin(a * 3 + t * 2.1) + 0.03 * sin(a * 5 - t * 1.5); p[0] = mx + dx * wv * (1 + jig); p[1] = p[1] * wv * (1 - jig); } } }
    const path = (L: [number, number][]) => { c.beginPath(); L.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
    const lx = cos(me.a) * -0.7 + sin(me.a) * -0.7, ly = -sin(me.a) * -0.7 + cos(me.a) * -0.7, art = !!pic('cl_me');
    // Hairs and the whip under the body, on the membrane wherever it is now.
    if (h.has('whip')) { const back = loops[0].reduce((m, p) => p[0] < m[0] ? p : m, loops[0][0]); this.flagellum(back[0] + r * 0.08, back[1], PI, r, d.lv('whip'), me.spin * 10); }
    if (h.has('cilia')) { const len = r * 0.16 + 3, ph = me.spin * 12 + t * 2; c.strokeStyle = 'rgba(225,250,255,.5)'; c.lineWidth = 0.8 * this.lk; c.beginPath(); for (const L of loops) for (let i = 0; i < L.length; i++) { const [x, y] = L[i], [x0, y0] = L[(i + L.length - 1) % L.length], [x1, y1] = L[(i + 1) % L.length], nx = y1 - y0, ny = -(x1 - x0), n = hypot(nx, ny) || 1, a = Math.atan2(-ny / n, -nx / n) + PI, b = 0.6 * sin(i * 0.47 - ph); c.moveTo(x, y); c.quadraticCurveTo(x + cos(a + b * 0.3) * len * 0.55, y + sin(a + b * 0.3) * len * 0.55, x + cos(a + b) * len, y + sin(a + b) * len); } c.stroke(); }
    // A dark lens under it so it reads on the mat, glowing at the edge as the cell does.
    for (const L of loops) { c.save(); c.shadowColor = 'rgba(130,235,255,.5)'; c.shadowBlur = 22; c.fillStyle = 'rgba(4,24,30,.55)'; path(L); c.fill(); c.restore(); }
    // The inside: each half of the one painting carried toward its own end, so nothing is drawn twice over itself.
    for (const L of loops) for (const side of [-1, 1]) { if (!joined && Math.sign(L[0][0] + L[60][0]) !== side) continue; c.save(); path(L); c.clip(); c.beginPath(); c.rect(side < 0 ? -r * 4 : 0, -r * 3, r * 4, r * 6); c.clip();
      /* round 46: once parted, each half's painting sits on its own outline's middle and fills it (it sat off to one side: a second rim showed) */ const mxL = joined ? 0 : L.reduce((m, p) => m + p[0], 0) / L.length, rL = joined ? lobe : L.reduce((m, p) => m + hypot(p[0] - mxL, p[1]), 0) / L.length, cx = joined ? side * s * 0.92 : mxL, cg = c.createRadialGradient(cx, 0, lobe * 0.5, cx, 0, lobe * 1.5); cg.addColorStop(0, 'rgba(60,140,150,.3)'); cg.addColorStop(1, 'rgba(110,200,205,.55)'); c.fillStyle = cg; c.fillRect(-r * 4, -r * 3, r * 8, r * 6);
      if (art) { c.save(); c.translate(cx, 0); c.scale(1 + jig, 1 - jig); this.spr('cl_me', joined ? lobe * 2.2 : rL * 2.1); c.restore(); }
      const sg = c.createRadialGradient(cx + lx * lobe * 0.6, ly * lobe * 0.6, 0, cx + lx * lobe * 0.6, ly * lobe * 0.6, lobe); sg.addColorStop(0, 'rgba(235,255,255,.2)'); sg.addColorStop(1, 'rgba(235,255,255,0)'); c.fillStyle = sg; c.fillRect(-r * 4, -r * 3, r * 8, r * 6); c.restore(); }
    // The furrow: the waist shaded as it draws in, a crease of membrane folding inward top and bottom.
    if (joined && go > 0.05) { const L = loops[0], yN = abs(L[30][1]), yS = abs(L[90][1]), wd = r * 0.5; c.save(); path(L); c.clip(); const g = c.createLinearGradient(-wd, 0, wd, 0); g.addColorStop(0, 'rgba(0,20,26,0)'); g.addColorStop(0.5, `rgba(0,20,26,${0.4 * go})`); g.addColorStop(1, 'rgba(0,20,26,0)'); c.fillStyle = g; c.fillRect(-wd, -r * 2, wd * 2, r * 4);
      for (const [y, sg] of [[-yN, 1], [yS, -1]] as [number, number][]) { const q = c.createRadialGradient(0, y, 0, 0, y, r * 0.35); q.addColorStop(0, `rgba(0,12,16,${0.45 * go})`); q.addColorStop(1, 'rgba(0,12,16,0)'); c.fillStyle = q; c.beginPath(); c.arc(0, y + sg * r * 0.05, r * 0.35, 0, TAU); c.fill(); } c.restore(); }
    // The membrane, lit from the upper left as your cell is.
    for (const L of loops) { const mx = L.reduce((m, p) => m + p[0], 0) / L.length, rg = c.createLinearGradient(mx + lx * lobe, ly * lobe, mx - lx * lobe, -ly * lobe); rg.addColorStop(0, 'rgba(235,255,255,.9)'); rg.addColorStop(0.5, 'rgba(170,235,245,.55)'); rg.addColorStop(1, 'rgba(120,210,230,.35)'); c.strokeStyle = rg; c.lineWidth = 2.4 * this.lk; path(L); c.stroke(); }
    /* round 46: the cinch: a bright drawstring across the waist, pulled tight */ if (joined && go > 0.15) { const L = loops[0], yN = L[30][1], yS = L[90][1]; c.strokeStyle = `rgba(235,255,250,${0.55 * sm((go - 0.15) / 0.4)})`; c.lineWidth = 2 * this.lk; c.beginPath(); c.moveTo(L[30][0], yN); c.quadraticCurveTo(r * 0.06 * sin(t * 9), 0, L[90][0], yS); c.stroke(); }
    // The nucleus: it fades as the chromosomes line up, they are pulled apart along the spindle, and two nuclei form, one in each half.
    /* round 47: the nucleus copied itself before the split (Deep.copy, nuclei()): the two, already apart, are pulled into the halves along a faint spindle */
    { const pole = max(r * 0.3, s * 0.95); if (joined && e < 0.8) { c.strokeStyle = 'rgba(205,185,255,.28)'; c.lineWidth = this.lk; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(-pole, 0); c.quadraticCurveTo(0, i * r * 0.12, pole, 0); c.stroke(); } }
      if (art) for (const sd of [-1, 1]) { c.save(); c.translate(sd * pole, 0); c.rotate(t * 0.1 + sd); this.spr('cl_nucleus', r * 0.52 + (lobe * 0.66 - r * 0.52) * min(1, e)); c.restore(); } }
    /* round 45: the parting */ if (joined) this.partT = -1; else if (this.partT < 0) this.partT = 0;
    if (this.partT >= 0 && this.partT < 0.55) { this.partT += this.still ? 0 : this.dt0; const q = min(1, this.partT / 0.55), o = 1 - (1 - q) ** 3; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - q;
      const g = c.createLinearGradient(-r * 0.4, 0, r * 0.4, 0); g.addColorStop(0, 'rgba(200,255,250,0)'); g.addColorStop(0.5, 'rgba(235,255,250,.9)'); g.addColorStop(1, 'rgba(200,255,250,0)'); void g;
      c.strokeStyle = 'rgba(225,255,250,1)'; c.lineWidth = r * 0.1 * (1 - q) + 1; c.beginPath(); c.ellipse(0, 0, r * (0.15 + 0.45 * o), r * (0.3 + 0.8 * o), 0, 0, TAU); c.stroke();
      c.fillStyle = 'rgba(240,255,235,1)'; for (let i = 0; i < 14; i++) { const sg = i % 2 ? 1 : -1, a = sg * PI / 2 + (frac(i * 0.618) - 0.5) * 1.1, q2 = r * (0.3 + (1.2 + frac(i * 0.37)) * o); c.beginPath(); c.arc(cos(a) * q2, sin(a) * q2, r * 0.035 * (1 - q) + 0.6, 0, TAU); c.fill(); } c.restore(); }
  }
  /** Round 45: seconds since the two cells of a division parted (-1 while joined). */
  partT = -1;
  /** Round 47: the cell has a wall: rad() draws a rounded box. */
  boxy = false;
  /** Round 47: a rounded box from cx-hw to cx+hw, cy-hh to cy+hh. */
  boxPath(cx: number, cy: number, hw: number, hh: number) { const c = this.c; c.beginPath(); for (let i = 0; i <= 56; i++) { const a = i / 56 * TAU, k = boxK(a) / BOX0; i ? c.lineTo(cx + cos(a) * hw * k, cy + sin(a) * hh * k) : c.moveTo(cx + cos(a) * hw * k, cy + sin(a) * hh * k); } c.closePath(); }
  /** Round 47: one walled cell: dark lens, cytoplasm, the painting clipped inside, the wall, the nucleus. */
  wallCell(cx: number, cy: number, hw: number, hh: number, t: number, seed: number, nuc = true) {
    const c = this.c, m = min(hw, hh); this.boxPath(cx, cy, hw, hh); c.save(); c.shadowColor = 'rgba(130,235,255,.4)'; c.shadowBlur = 14; c.fillStyle = 'rgba(4,24,30,.6)'; c.fill(); c.restore();
    c.save(); this.boxPath(cx, cy, hw, hh); c.clip(); const g = c.createRadialGradient(cx, cy, m * 0.4, cx, cy, m * 1.5); g.addColorStop(0, 'rgba(60,140,150,.3)'); g.addColorStop(1, 'rgba(110,200,205,.55)'); c.fillStyle = g; c.fillRect(cx - hw * 1.2, cy - hh * 1.2, hw * 2.4, hh * 2.4);
    if (pic('cl_me')) { c.translate(cx, cy); c.rotate(seed * 2.1 + t * 0.05); this.spr('cl_me', max(hw, hh) * 2.25); } c.restore();
    this.boxPath(cx, cy, hw * 1.04, hh * 1.04); c.strokeStyle = 'rgba(236,216,168,.9)'; c.lineWidth = m * 0.17; c.stroke(); c.strokeStyle = 'rgba(96,64,28,.6)'; c.lineWidth = this.lk * 0.9; this.boxPath(cx, cy, hw * 1.12, hh * 1.12); c.stroke();
    c.fillStyle = 'rgba(96,62,28,.45)'; for (let i = 0; i < 22; i++) { const a = (i + 0.5) / 22 * TAU, k = boxK(a) / BOX0 * 1.04; c.beginPath(); c.arc(cx + cos(a) * hw * k, cy + sin(a) * hh * k, max(0.5, m * 0.018), 0, TAU); c.fill(); }
    if (nuc && pic('cl_nucleus')) { c.save(); c.translate(cx - hw * 0.08, cy); c.rotate(t * 0.12 + seed); this.spr('cl_nucleus', m * 0.62); c.restore(); }
  }
  /** Round 47: how far back the walled strand reaches (own back edge, then each mate). */
  wallEnd(d: Deep, r: number, back: number) { return back + r * 0.8 * BOX0 * 2 * (d.cells - 1) + r * 0.05 * (d.cells - 1); }
  /** Round 47: walled colony mates, glued wall to wall in a strand behind you, rocking a little together. */
  wallMates(d: Deep, r: number, t: number, back: number) { const hw = r * 0.8 * BOX0; for (let i = 1; i < d.cells; i++) { const cx = -(back + r * 0.05 * i + hw * (2 * i - 1)), cy = r * 0.05 * sin(t * 0.9 - i * 0.8) * i; this.wallCell(cx, cy, hw, hw * (1 + 0.04 * sin(t * 1.1 + i)), t, i); } }
  /** Round 47: a walled cell divides: it grows long, its nucleus (copied already) goes to both ends, a new wall (the cell plate) grows
   *  across the middle from the centre out, and the two walled daughters ease apart. */
  wallSplit(d: Deep, r: number, e: number, t: number) {
    const c = this.c, hh = r * BOX0, grow = sm(min(1, e / 0.45)), hd = r * BOX0 * (1 + 0.85 * grow) / 2, plate = sm((e - 0.35) / 0.35), part = sm((e - 0.78) / 0.22), gap = r * 0.22 * part;
    if (plate < 1) { const W2 = hd * 2; this.boxPath(0, 0, W2, hh); c.save(); c.shadowColor = 'rgba(130,235,255,.4)'; c.shadowBlur = 16; c.fillStyle = 'rgba(4,24,30,.6)'; c.fill(); c.restore();
      c.save(); this.boxPath(0, 0, W2, hh); c.clip(); const g = c.createRadialGradient(0, 0, hh * 0.4, 0, 0, W2 * 1.3); g.addColorStop(0, 'rgba(60,140,150,.3)'); g.addColorStop(1, 'rgba(110,200,205,.55)'); c.fillStyle = g; c.fillRect(-W2 * 1.2, -hh * 1.2, W2 * 2.4, hh * 2.4);
      if (pic('cl_me')) for (const s of [-1, 1]) { c.save(); c.beginPath(); c.rect(s < 0 ? -W2 * 1.3 : 0, -hh * 1.3, W2 * 1.3, hh * 2.6); c.clip(); c.translate(s * hd * grow, 0); this.spr('cl_me', hh * 2.25); c.restore(); } c.restore();
      this.boxPath(0, 0, W2 * 1.02, hh * 1.04); c.strokeStyle = 'rgba(236,216,168,.9)'; c.lineWidth = hh * 0.17; c.stroke(); c.strokeStyle = 'rgba(96,64,28,.6)'; c.lineWidth = this.lk * 0.9; this.boxPath(0, 0, W2 * 1.06, hh * 1.12); c.stroke();
      /* the cell plate: a bright new wall growing from the middle out to the old wall */ if (plate > 0) { const y = hh * 1.02 * plate; c.save(); c.shadowColor = 'rgba(255,240,190,.9)'; c.shadowBlur = 10; c.strokeStyle = 'rgba(245,228,180,.95)'; c.lineWidth = hh * 0.15; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -y); c.lineTo(0, y); c.stroke(); c.restore();
        c.fillStyle = 'rgba(255,248,220,.9)'; for (const s of [-1, 1]) { c.beginPath(); c.arc(0, s * y, hh * 0.07 * (1 - plate) + 1, 0, TAU); c.fill(); } }
      /* the two nuclei, pulled to the ends */ if (pic('cl_nucleus')) for (const s of [-1, 1]) { c.save(); c.translate(s * hd * (0.3 + 0.7 * grow), 0); c.rotate(t * 0.1 + s); this.spr('cl_nucleus', hh * 0.6); c.restore(); }
      this.partT = -1; return; }
    /* walled, the two ease apart (a little: walled daughters often stay glued) */ for (const s of [-1, 1]) this.wallCell(s * (hd + gap), 0, hd * 0.98, hh, t, s);
    if (this.partT < 0) this.partT = 0;
  }
  sense(d: Deep) { const { c, cv } = this, me = d.me, food = d.things.filter((q) => (q.k === 'base' || q.k === 'fat' || q.k === 'bact' || q.k === 'alga') && !d.vents.some((v) => hypot(q.x - v.x, q.y - v.y) < v.r)).sort((a, b) => hypot(a.x - me.x, a.y - me.y) - hypot(b.x - me.x, b.y - me.y)).slice(0, 3); c.save(); c.translate(cv.width / 2, cv.height / 2); for (const q of food) { const a = Math.atan2(q.y - me.y, q.x - me.x), R = (me.r + 34) * this.z; c.fillStyle = 'rgba(180,255,200,.5)'; c.beginPath(); c.moveTo(cos(a) * (R + 14), sin(a) * (R + 14)); c.lineTo(cos(a + 0.12) * R, sin(a + 0.12) * R); c.lineTo(cos(a - 0.12) * R, sin(a - 0.12) * R); c.fill(); } c.restore(); }
  thing(q: Thing, d: Deep) {
    const c = this.c, t = d.time + q.id; let ox = 0, oy = 0; if (q.k === 'didi' && q.r > 20 && this.me && !this.still && d.stage) { const me = this.me, dx = q.x - me.x, dy = q.y - me.y, dd = hypot(dx, dy) || 1, ph = Math.atan2(-dy, -dx) - q.a, ext = 1 / Math.sqrt((cos(ph) / (q.r * 1.5)) ** 2 + (sin(ph) / (q.r * 0.86)) ** 2), ov = me.r * 0.8 + ext - dd; if (ov > 0) { const m = min(ov, q.r * 1.4); ox = dx / dd * m; oy = dy / dd * m; } this.doff.set(q.id, { x: q.x, y: q.y, dx: ox, dy: oy }); }
    c.save(); c.translate(q.x + ox, q.y + oy); c.rotate(q.a); /* round 51: the last division's giant is a darker, blood-red one, not one more of the same */ if (q.boss) c.filter = 'hue-rotate(-22deg) saturate(1.6) brightness(0.72) contrast(1.25)'; if (q.k !== 'base' && q.k !== 'fat' && q.k !== 'amoeba' && q.k !== 'foram') { const s = 1 + 0.16 * min(1, hypot(q.vx, q.vy) / 220); c.scale(s, 1 / s); }
    switch (q.k) {
      case 'base': { /* round 40: a soft grain of its colour, not a glossy bead; round 41: in first life too (they were lollipops), with a faint glow so they read as food */ if (!d.stage) { const [hr, hg, hb] = this.tint(q), hg2 = c.createRadialGradient(0, 0, 0, 0, 0, q.r * 2.4); hg2.addColorStop(0, `rgba(${hr},${hg},${hb},.22)`); hg2.addColorStop(1, `rgba(${hr},${hg},${hb},0)`); c.fillStyle = hg2; c.beginPath(); c.arc(0, 0, q.r * 2.4, 0, TAU); c.fill(); } const [cr, cg, cb] = this.tint(q), g = c.createRadialGradient(0, 0, 0, 0, 0, q.r * 1.1); g.addColorStop(0, `rgba(${min(255, cr + 40)},${min(255, cg + 40)},${min(255, cb + 40)},.85)`); g.addColorStop(0.45, `rgba(${cr},${cg},${cb},.55)`); g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`); c.fillStyle = g; this.blob(q.r * 1.1, q.r * 0.9, t, q.id, 0.12); c.fill(); c.fillStyle = `rgba(${min(255, cr + 70)},${min(255, cg + 70)},${min(255, cb + 70)},.8)`; c.beginPath(); c.arc(0, 0, q.r * 0.22, 0, TAU); c.fill(); break; }
      case 'fat': if (d.stage) { /* round 40 (Collins: the spill "drawn as big glossy gold balls, not grains"): a soft translucent clot of the hunter's insides, a few grains in it */ c.rotate(-q.a + q.id); const g = c.createRadialGradient(0, 0, 0, 0, 0, q.r * 1.2); g.addColorStop(0, 'rgba(255,226,160,.75)'); g.addColorStop(0.5, 'rgba(236,172,86,.45)'); g.addColorStop(1, 'rgba(210,130,50,0)'); c.fillStyle = g; this.blob(q.r * 1.2, q.r * 0.95, t, q.id, 0.14); c.fill();
        c.fillStyle = 'rgba(255,236,190,.7)'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(cos(i * 2.1 + q.id) * q.r * 0.35, sin(i * 2.1 + q.id) * q.r * 0.3, q.r * 0.16, 0, TAU); c.fill(); } break; } /* round 41: first life's fat is a painted oil droplet, glassy, not a glossy ball */ c.rotate(-q.a + q.id); if (this.spr('cl_lipid', q.r * 2.3)) break; { const g = this.c.createRadialGradient(0, 0, 0, 0, 0, q.r); g.addColorStop(0, 'rgba(255,240,190,.7)'); g.addColorStop(1, 'rgba(230,190,80,.25)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, q.r, 0, TAU); c.fill(); break; }
      case 'cheat': { if (this.strand(q.r, t)) break; c.strokeStyle = '#ff4a5a'; c.shadowColor = '#ff2040'; c.shadowBlur = 8; c.lineWidth = this.lk * (3); c.beginPath(); for (let i = 0; i <= 10; i++) { const x = -12 + i * 2.6, y = sin(i * 1.2 + t * 9) * 4; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.fillStyle = '#ffb0b8'; c.beginPath(); c.arc(14, 0, 3, 0, TAU); c.fill(); break; }
      case 'rival': this.bubble(q.r, t, '#ffb08a', q.got, () => this.blob(q.r, q.r, t, q.id, 0.05)); break;
      case 'kin': if (this.painted(q, d, t)) break; { const p = 0.5 + 0.5 * sin(t * 4); c.strokeStyle = `rgba(255,220,140,${0.35 + 0.35 * p})`; c.lineWidth = this.lk * (2); c.setLineDash([6, 6]); c.beginPath(); c.arc(0, 0, q.r * 1.8, 0, TAU); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(200,215,160,.22)'; c.strokeStyle = 'rgba(255,235,180,.9)'; c.lineWidth = this.lk * (2.4); c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = q.r * (1 + 0.04 * sin(a * 3 + t * 1.5)); i ? c.lineTo(cos(a) * r, sin(a) * r) : c.moveTo(cos(a) * r, sin(a) * r); } c.closePath(); c.fill(); c.stroke(); c.fillStyle = 'rgba(190,150,230,.6)'; c.beginPath(); c.arc(0, 0, q.r * 0.3, 0, TAU); c.fill(); break; }
      case 'purple': { if (d.stage === 0) { const gg = c.createRadialGradient(0, 0, 0, 0, 0, q.r * 2.6); gg.addColorStop(0, `rgba(200,120,255,${0.35 + 0.15 * sin(t * 3)})`); gg.addColorStop(1, 'rgba(200,120,255,0)'); c.fillStyle = gg; c.beginPath(); c.arc(0, 0, q.r * 2.6, 0, TAU); c.fill(); } this.mito(q.r, t); break; }
      case 'bact': if (!this.spr('cl_bact', q.r * 2.7)) this.rod(q.r, '#7f9a4a', '#c8dc90'); break;
      case 'blue': if (this.spr('cl_blue', q.r * 5.4)) break; { c.fillStyle = '#3fc6b0'; for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(i * q.r * 0.9, sin(i + t) * 2, q.r * 0.5, 0, TAU); c.fill(); } break; }
      case 'spiro': if (d.stage) { const L = q.r * 1.7, n = 40; c.lineCap = 'round'; c.shadowColor = 'rgba(190,220,255,.6)'; c.shadowBlur = 6; for (const [o, col, lw] of [[0, 'rgba(150,175,230,.55)', 2.6], [PI, 'rgba(235,245,255,.85)', 1.6]] as [number, string, number][]) { c.strokeStyle = col; c.lineWidth = this.lk * (lw); c.beginPath(); for (let i = 0; i <= n; i++) { const k = i / n, x = -L + k * L * 2, y = sin(k * PI * 7 - t * 10 + o) * q.r * 0.32 * sin(k * PI) ** 0.3; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } c.shadowBlur = 0; c.lineCap = 'butt'; break; } { c.strokeStyle = '#e0e8ff'; c.lineWidth = this.lk * (2.2); c.beginPath(); for (let i = 0; i <= 24; i++) { const x = -q.r * 1.6 + i * q.r * 0.135, y = sin(i * 1.1 - t * 10) * q.r * 0.35; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); break; }
      case 'alga': if (this.painted(q, d, t)) break; { c.fillStyle = 'rgba(80,190,90,.55)'; c.strokeStyle = '#a8f0a0'; c.lineWidth = this.lk * (1.5); this.blob(q.r * 1.15, q.r * 0.9, t, q.id, 0.06); c.fill(); c.stroke(); c.fillStyle = '#2f8a3a'; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(cos(i * 1.6) * q.r * 0.45, sin(i * 1.6) * q.r * 0.45, q.r * 0.25, q.r * 0.14, i, 0, TAU); c.fill(); } c.strokeStyle = 'rgba(220,255,220,.7)'; c.lineWidth = this.lk * (1.2); c.beginPath(); for (let i = 0; i <= 14; i++) { const x = q.r + i * 1.6, y = sin(i * 0.6 - t * 9) * i * 0.3; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.fillStyle = '#ff3b3b'; c.beginPath(); c.arc(q.r * 0.55, -q.r * 0.2, q.r * 0.18, 0, TAU); c.fill(); break; }
      case 'foram': if (this.painted(q, d, t)) break; { c.rotate(-q.a + q.id); c.fillStyle = 'rgba(240,225,190,.55)'; c.strokeStyle = '#f4e6c4'; c.lineWidth = this.lk * (1.3); for (let k = 0; k < 7; k++) { const a = k * 0.9, rr = q.r * (0.22 + k * 0.07), x = cos(a) * q.r * (0.1 + k * 0.08), y = sin(a) * q.r * (0.1 + k * 0.08); c.beginPath(); c.arc(x, y, rr, 0, TAU); c.fill(); c.stroke(); } c.strokeStyle = 'rgba(240,230,200,.35)'; c.lineWidth = this.lk * (0.8); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; c.beginPath(); c.moveTo(cos(a) * q.r, sin(a) * q.r); c.lineTo(cos(a) * q.r * 1.7, sin(a) * q.r * 1.7); c.stroke(); } break; }
      case 'prey': if (this.painted(q, d, t)) break; { { const pg = c.createRadialGradient(-q.r * 0.4, -q.r * 0.3, 0, 0, 0, q.r * 1.5); pg.addColorStop(0, 'rgba(230,248,255,.5)'); pg.addColorStop(1, 'rgba(160,205,225,.3)'); c.fillStyle = pg; } c.strokeStyle = '#d8f4ff'; c.lineWidth = this.lk * (1.5); this.blob(q.r * 1.5, q.r, t, q.id, 0.05); c.fill(); c.stroke(); c.fillStyle = 'rgba(120,150,200,.35)'; c.beginPath(); c.ellipse(q.r * 0.5, q.r * 0.25, q.r * 0.25, q.r * 0.14, 0.4, 0, TAU); c.fill(); this.hairs(q.r * 1.5, q.r, 18, t, 'rgba(220,245,255,.6)'); c.fillStyle = 'rgba(120,150,200,.6)'; c.beginPath(); c.arc(-2, 0, q.r * 0.35, 0, TAU); c.fill(); break; }
      case 'didi': if (this.painted(q, d, t)) break; { if (q.t % 3 > 2.2) { const w = (q.t % 3 - 2.2) / 0.8; c.strokeStyle = `rgba(255,90,70,${0.25 + 0.6 * w})`; c.lineWidth = this.lk * (3); c.beginPath(); c.arc(0, 0, q.r * (1.5 - 0.3 * w), 0, TAU); c.stroke(); c.fillStyle = `rgba(255,120,90,${0.5 * w})`; c.beginPath(); c.arc(q.r * 1.4, 0, q.r * 0.3, 0, TAU); c.fill(); } { const dg = c.createRadialGradient(-q.r * 0.4, -q.r * 0.4, 0, 0, 0, q.r * 1.2); dg.addColorStop(0, 'rgba(240,200,150,.7)'); dg.addColorStop(1, 'rgba(190,130,80,.5)'); c.fillStyle = dg; } c.strokeStyle = '#f0c890'; c.lineWidth = this.lk * (2); this.blob(q.r * 1.15, q.r, t, q.id, 0.045); c.fill(); c.stroke(); for (const k of [-0.45, 0.35]) { c.strokeStyle = 'rgba(255,230,190,.8)'; c.lineWidth = this.lk * (1.4); for (let i = -6; i <= 6; i++) { const y = i / 6 * q.r * 0.95, x = k * q.r * 1.15; c.beginPath(); c.moveTo(x, y); c.lineTo(x + sin(t * 14 + i) * 6, y); c.stroke(); } } c.fillStyle = '#f6d8b0'; c.beginPath(); c.moveTo(q.r * 1.1, -q.r * 0.25); c.lineTo(q.r * 1.6, 0); c.lineTo(q.r * 1.1, q.r * 0.25); c.fill(); break; }
      case 'lacry': case 'helio': case 'coleps': if (this.painted(q, d, t)) break; { const [R0, G0, B0] = this.tint(q); c.fillStyle = `rgba(${R0},${G0},${B0},.5)`; c.beginPath(); c.arc(0, 0, q.r, 0, TAU); c.fill(); } break;
      case 'amoeba': if (this.painted(q, d, t)) break; { c.rotate(-q.a); c.fillStyle = 'rgba(170,180,190,.32)'; c.strokeStyle = 'rgba(220,230,235,.7)'; c.lineWidth = this.lk * (2); c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = q.r * (1 + 0.22 * sin(a * 3 + t * 0.8) + 0.12 * sin(a * 5 - t * 1.3)); i ? c.lineTo(cos(a) * r, sin(a) * r) : c.moveTo(cos(a) * r, sin(a) * r); } c.closePath(); c.fill(); c.stroke(); c.fillStyle = 'rgba(90,100,120,.5)'; c.beginPath(); c.arc(q.r * 0.2, -q.r * 0.1, q.r * 0.28, 0, TAU); c.fill(); break; }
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
        c.strokeStyle = 'rgba(220,255,215,.6)'; c.lineWidth = this.lk * (1.1); c.beginPath(); for (let i = 0; i <= 20; i++) { const x = r * 1.55 + i * r * 0.11, y = sin(i * 0.5 - t * 11) * i * r * 0.018; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
        const b = 0.04 * sin(t * 1.7); c.scale(1 - b, 1 + b * 1.5); return this.spr('cl_alga', r * 3.3); }
      /* Round 53: the other hunters. A big one wears the same dark red rim as a big Didinium (round 44), so a child reads "this eats me" from any of them. */
      case 'lacry': { if (!pic('cl_lacry')) return false; const big = !!this.me && r > this.me.r * d.gulp, nk = q.nk ?? -1, P = LACRY, wind = nk >= 0 && nk < P.wind ? nk / P.wind : 0, nl = q.nl ?? 0, hx = r * 1.55 + max(0, nl);
        if (big) { c.save(); c.shadowColor = 'rgba(255,50,30,.6)'; c.shadowBlur = 26; c.fillStyle = 'rgba(60,8,4,.22)'; c.beginPath(); c.ellipse(-r * 0.4, 0, r * 1.15, r * 0.95, 0, 0, TAU); c.fill(); c.restore(); }
        lens(r * 1.2, r * 0.95, -r * 0.4); c.save(); c.translate(-r * 0.2 - wind * r * 0.15, 0); const b = 0.03 * sin(t * 3); c.scale(1 + b + 0.06 * wind, 1 - b + 0.05 * wind); this.spr('cl_lacry', r * 3.6); c.restore();
        /* the neck shooting out: a long pale-jade line from the painted head, a crowned knob at its end; a red glow on the head while it aims (the tell) */
        /* round 54: a missed neck hangs out, its head limp and glowing gold: bite it */ if ((q.stk ?? 0) > 0) { const pp = 0.6 + 0.4 * sin(t * 12); c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(255,220,110,${0.85 * pp})`; c.lineWidth = r * 0.07; c.beginPath(); c.arc(hx, 0, r * (0.42 + 0.08 * pp), 0, TAU); c.stroke(); c.restore(); }
        if (nl > 1) { c.save(); c.strokeStyle = (q.stk ?? 0) > 0 ? 'rgba(220,240,200,.7)' : 'rgba(170,240,210,.85)'; c.lineCap = 'round'; c.lineWidth = r * 0.12; c.shadowColor = 'rgba(160,255,220,.6)'; c.shadowBlur = 10; c.beginPath(); c.moveTo(r * 1.3, 0); for (let i = 1; i <= 12; i++) { const x = r * 1.3 + (hx - r * 1.3) * i / 12; c.lineTo(x, sin(i * 0.9 + t * 9) * r * 0.06 * (1 - i / 12)); } c.stroke(); c.restore(); }
        { const gl = (q.stk ?? 0) > 0 ? 0 : max(wind, nl > 1 ? 0.7 : 0), g = c.createRadialGradient(hx, 0, 0, hx, 0, r * (0.35 + 0.5 * gl)); g.addColorStop(0, big ? `rgba(255,90,60,${0.35 + 0.6 * gl})` : 'rgba(200,255,230,.4)'); g.addColorStop(1, 'rgba(255,80,60,0)'); c.fillStyle = g; c.beginPath(); c.arc(hx, 0, r * (0.35 + 0.5 * gl), 0, TAU); c.fill();
          c.fillStyle = 'rgba(210,255,235,.9)'; c.beginPath(); c.arc(hx, 0, r * 0.13, 0, TAU); c.fill(); c.strokeStyle = 'rgba(230,255,240,.75)'; c.lineWidth = this.lk; for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.33; c.beginPath(); c.moveTo(hx + cos(a) * r * 0.13, sin(a) * r * 0.13); c.lineTo(hx + cos(a) * r * 0.3, sin(a) * r * 0.3 + sin(t * 14 + i) * r * 0.03); c.stroke(); } }
        return true; }
      case 'helio': { if (!pic('cl_helio')) return false; const big = !!this.me && r > this.me.r * d.gulp, me = this.me, held = big && me ? sm((r * 2.4 + me.r - hypot(me.x - q.x, me.y - q.y)) / (r * 0.6)) : 0; c.rotate(-q.a + q.id * 0.9 + t * 0.03);
        if (big) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 2.3); g.addColorStop(0, `rgba(255,120,60,${0.1 + 0.25 * held})`); g.addColorStop(1, 'rgba(255,90,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 2.3, 0, TAU); c.fill(); c.restore(); }
        lens(r * 1.05, r * 1.05, 0, 0.3); const shy = q.shy ?? 0, pin = shy > 0 ? min(1, shy * 3, (4.5 - shy) * 4) : 0, b = (1 + 0.02 * sin(t * 1.3)) * (1 - 0.38 * pin); c.scale(b, b); this.spr('cl_helio', r * 4.5);
        /* round 54: rays pulled in, it is soft: a gold ring says bite it */ if (pin > 0) { const pp = 0.6 + 0.4 * sin(t * 9); c.strokeStyle = `rgba(255,220,110,${0.8 * pin * pp})`; c.lineWidth = r * 0.08; c.beginPath(); c.arc(0, 0, r * 1.25 / b, 0, TAU); c.stroke(); } return true; }
      case 'coleps': { if (!pic('cl_coleps')) return false; const big = !!this.me && r > this.me.r * d.gulp;
        if (big) { c.save(); c.shadowColor = 'rgba(255,60,30,.55)'; c.shadowBlur = 16; c.fillStyle = 'rgba(60,10,4,.25)'; c.beginPath(); c.ellipse(0, 0, r * 1.45, r * 0.95, 0, 0, TAU); c.fill(); c.restore(); }
        lens(r * 1.4, r * 0.85); const b = 0.04 * sin(t * 9 + q.id); c.rotate(b * 0.5); this.spr('cl_coleps', r * 3.1); return true; }
      case 'foram': { if (!pic('cl_foram')) return false; c.rotate(-q.a + q.id + t * 0.04); lens(r * 1.05, r * 1.05, 0, 0.3); return this.spr('cl_foram', r * 4.6); }
      case 'amoeba': { if (!pic('cl_amoeba')) return false; const rot = q.id * 0.7 + sin(t * 0.13) * 0.4; c.rotate(-q.a + rot);
        /* round 44: one big enough to swallow you reaches for you: arms of itself flowing out toward you, dark violet and rimmed, before it ever touches you */ { const me = this.me; if (me && me.r < r * 0.95 && !this.still) { const dd = hypot(me.x - q.x, me.y - q.y); if (dd < 420) { const la = Math.atan2(me.y - q.y, me.x - q.x) - rot, k = sm((420 - dd) / 200); c.save(); c.shadowColor = 'rgba(200,60,255,.55)'; c.shadowBlur = 18; for (const [o, s] of [[0, 1], [0.45, 0.7], [-0.4, 0.75]] as [number, number][]) { const a = la + o + 0.08 * sin(t * 1.3 + o * 5), L = r * (0.9 + 0.55 * k * s + 0.12 * sin(t * 1.7 + o * 3)); c.fillStyle = 'rgba(120,70,170,.42)'; c.beginPath(); c.ellipse(cos(a) * L * 0.55, sin(a) * L * 0.55, L * 0.62, r * 0.26 * s, a, 0, TAU); c.fill(); } c.restore(); } } } const b = 0.07 * sin(t * 0.7), e = 0.05 * sin(t * 1.1 + 1); lens(r * 1.0, r * 1.0, 0, 0.22); c.scale(1 + b, 1 - b + e); const ok = this.spr('cl_amoeba', r * 2.7); { const me = this.me; if (me && me.r < r * 0.95) { c.strokeStyle = 'rgba(210,120,255,.5)'; c.lineWidth = this.lk * 2; this.blob(r * 1.02, r * 1.02, t, q.id, 0.08); c.stroke(); } } return ok; }
      case 'kin': { if (!pic('cl_me')) return false; const p = 0.5 + 0.5 * sin(t * 4); /* round 51: your daughter in the fight has no join-me ring */ if (!q.ally) { c.strokeStyle = `rgba(255,220,140,${0.3 + 0.35 * p})`; c.lineWidth = this.lk * (2); c.setLineDash([6, 6]); c.beginPath(); c.arc(0, 0, r * 1.8, 0, TAU); c.stroke(); c.setLineDash([]); }
        c.save(); c.shadowColor = 'rgba(255,215,140,.55)'; c.shadowBlur = 18; c.fillStyle = 'rgba(14,26,12,.45)'; this.blob(r, r, t, q.id, 0.04); c.fill(); c.restore(); c.save(); c.clip(); this.spr('cl_me', r * 2.08); c.fillStyle = 'rgba(255,200,110,.16)'; c.fillRect(-r, -r, r * 2, r * 2); c.restore();
        c.strokeStyle = q.scar ? 'rgba(235,120,120,.9)' : 'rgba(255,232,180,.85)'; c.lineWidth = this.lk * (q.scar ? 2.4 : 1.6); c.stroke(); c.save(); c.translate(-r * 0.1, 0); c.rotate(t * 0.2); this.spr('cl_nucleus', r * 0.62); c.restore();
        if (q.scar) { /* round 52: the one made after a daughter was taken: a healed tear across her, stitched, so the child remembers */ c.save(); c.fillStyle = 'rgba(200,40,60,.22)'; this.blob(r, r, t, q.id, 0.04); c.fill(); c.strokeStyle = 'rgba(120,10,30,.95)'; c.lineWidth = r * 0.11; c.lineCap = 'round'; c.beginPath(); c.moveTo(-r * 0.75, -r * 0.55); c.quadraticCurveTo(-r * 0.05, -r * 0.1, r * 0.7, r * 0.5); c.stroke(); c.strokeStyle = 'rgba(255,170,170,.9)'; c.lineWidth = r * 0.04; for (let i = 0; i < 5; i++) { const k = (i + 0.5) / 5, x = -r * 0.75 + r * 1.45 * k, y = -r * 0.55 + r * 1.05 * k + sin(k * PI) * r * 0.08; c.beginPath(); c.moveTo(x - r * 0.08, y + r * 0.1); c.lineTo(x + r * 0.08, y - r * 0.1); c.stroke(); } c.restore(); }
        return true; }
      case 'didi': { if (!pic('cl_didi')) return false; const SK = q.skin && pic(q.skin) ? q.skin : 'cl_didi', SKW = SK === 'cl_dilep' ? 1.4 : SK === 'cl_stentor' ? 1.2 : SK === 'cl_lacry' ? 1.15 : 1, bit = q.bit ?? 0, ow = q.ow ?? 9, lg = q.lg, W = r * 3.1, rest = DIDI.wind + DIDI.strike + DIDI.rest, after = lg !== undefined && lg >= DIDI.wind + DIDI.strike && lg < rest ? 1 : 0,
          /* Round 42, on the hunt clock (deep.ts DIDI): the wind-up draws it back and flares its mouth (the warning), the lunge stretches it, and after it it hangs slack (the opening). */
          warn = lg !== undefined ? (lg < DIDI.wind ? sm(lg / DIDI.wind) : 0) : q.t % 3 > 2.2 ? (q.t % 3 - 2.2) / 0.8 : 0, lunge = lg !== undefined ? (lg >= DIDI.wind && lg < DIDI.wind + DIDI.strike ? 1 - (lg - DIDI.wind) / DIDI.strike : 0) : q.t > 0 && q.t % 3 < 0.5 ? 1 - (q.t % 3) / 0.5 : 0;
        /* Round 42 (Collins: "the hunter visibly turning to chase me, so I can see it's dangerous"): a big one with you ahead of its mouth and
         * near is hunting you. It glows red round its body, its mouth flares, and its two girdles of cilia beat hard. Eased per hunter. */
        let hunt = 0; { const me = this.me; if (me && r > 20 && !this.still && me.r < r * 1.25) { const dx = me.x - q.x, dy = me.y - q.y, dd = hypot(dx, dy) || 1, aim = (cos(q.a) * dx + sin(q.a) * dy) / dd; hunt = lg === undefined ? sm((aim - 0.35) / 0.5) * sm((480 - dd) / 180) : abs(lg - rest) < 1e-4 ? 0 : after ? 0.3 : lg < rest ? 1 : 0.55 + 0.45 * sm((aim - 0.3) / 0.5);
            /* round 42: stalking you from farther off (deep.ts loom), it already glows and its cilia already beat hard */ if (q.loom) hunt = max(hunt, 0.7 * sm((860 - dd) / 420)); }
          const was = this.hunt.get(q) ?? 0; hunt = was + (hunt - was) * min(1, this.dt0 * 4); this.hunt.set(q, hunt); }
        /* Its body as it moves: a wind-up (it draws back, fat and short) before a lunge (long and thin). Round 42 (Collins: "each bite to hit
         * hard ... the hunter flinching"): a bite from behind jolts it forward, squashes it short and lets it spring back, and it is drawn a
         * little smaller and paler the more it is eaten. */
        const fl = ow < 0.7 ? Math.exp(-ow * 7) : 0, wob = fl * cos(ow * 30), sz = 1 - 0.16 * bit;
        c.translate(r * (0.18 * fl - 0.1 * warn + 0.08 * lunge), 0); c.scale(sz * (1 - 0.2 * wob - 0.12 * warn + 0.14 * lunge), sz * (1 + 0.12 * wob + 0.08 * warn - 0.07 * lunge));
        /* round 44 (Collins: "a kid can tell a big hunter is dangerous from its silhouette before it ever lunges"): one big enough to eat you always
         * wears a dark red rim and a crown of hooked teeth round its mouth, whatever it is doing; hunting you, they flare. */
        const big = r > 20 && !!this.me && this.me.r < r * 1.25, rim = max(big ? 0.45 : 0, hunt);
        if (rim > 0.02) { c.save(); c.shadowColor = `rgba(255,50,30,${0.75 * rim})`; c.shadowBlur = 34 * rim; c.fillStyle = `rgba(60,8,4,${0.3 * rim})`; c.beginPath(); c.ellipse(-r * 0.35, 0, r * 1.15, r * 0.8, 0, 0, TAU); c.fill(); c.restore(); }
        if (big) { const mx = r * 1.45, n = 11, fl = 1 + 0.35 * max(warn, hunt); c.save(); for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.24, L = r * (0.34 + 0.08 * ((i * 7) % 3)) * fl, bx = mx + cos(a) * r * 0.12, by = sin(a) * r * 0.36, tx = bx + cos(a) * L, ty = by + sin(a) * L * 1.1, hk = (i < n / 2 ? -1 : 1) * r * 0.08; c.fillStyle = 'rgba(70,14,8,.95)'; c.strokeStyle = `rgba(255,${120 - 60 * hunt},90,${0.55 + 0.4 * hunt})`; c.lineWidth = this.lk * 1; c.beginPath(); c.moveTo(bx - sin(a) * r * 0.06, by + cos(a) * r * 0.06); c.quadraticCurveTo(tx - hk * 0.2, ty - hk, tx + hk * 0.5, ty + hk * 0.6); c.lineTo(bx + sin(a) * r * 0.06, by - cos(a) * r * 0.06); c.closePath(); c.fill(); c.stroke(); } c.restore(); }
        lens(r * 1.3, r * 0.95, -r * 0.2, 0.36);
        if (lunge > 0) { c.strokeStyle = `rgba(200,240,235,${0.22 * lunge})`; c.lineWidth = r * 0.05 * this.lk; c.lineCap = 'round'; for (let i = -2; i <= 2; i++) { const y = i * r * 0.3; c.beginPath(); c.moveTo(-r * 1.55, y); c.lineTo(-r * (1.6 + 1.4 * lunge * (1 - abs(i) * 0.15)), y * 1.15); c.stroke(); } c.lineCap = 'butt'; }
        // The striking end: a mouth that glows hot, brighter as it is about to strike or while it hunts you, so you can read which end is dangerous.
        { const mx = r * 1.47, R = r * (0.42 + 0.35 * warn + 0.4 * hunt), p = 0.75 + 0.25 * sin(t * (6 + 8 * hunt)), g = c.createRadialGradient(mx, 0, 0, mx, 0, R); g.addColorStop(0, `rgba(255,80,50,${min(1, (0.5 + 0.45 * warn + 0.4 * hunt) * p)})`); g.addColorStop(1, 'rgba(255,60,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(mx, 0, R, 0, TAU); c.fill(); }
        c.globalAlpha = 1 - 0.4 * bit; this.spr(SK, W * SKW); c.globalAlpha = 1;
        /* round 54: the Stentor: its foot glows gold (bite there), its crown spins up before it sucks (the warning), and the water's pull is drawn as streaks into its mouth */
        if (q.boss && SK === 'cl_stentor') { const fp = ((q.stun ?? 0) > 0.3 && q.suck === undefined ? 1.6 : 1) * (0.6 + 0.4 * sin(t * ((q.stun ?? 0) > 0.3 ? 12 : 6))), fx0 = -r * 1.75; c.save(); c.globalCompositeOperation = 'lighter'; const fg = c.createRadialGradient(fx0, 0, 0, fx0, 0, r * 0.55); fg.addColorStop(0, `rgba(255,220,120,${0.55 * fp})`); fg.addColorStop(1, 'rgba(255,200,90,0)'); c.fillStyle = fg; c.beginPath(); c.arc(fx0, 0, r * 0.55, 0, TAU); c.fill(); c.strokeStyle = `rgba(255,230,150,${0.8 * fp})`; c.lineWidth = r * 0.04; c.beginPath(); c.arc(fx0, 0, r * (0.32 + 0.06 * fp), 0, TAU); c.stroke(); c.restore();
          const su = q.suck; if (su !== undefined) { const spin = min(1, su / VORTEX.spin), pull = su > VORTEX.spin && su < VORTEX.spin + VORTEX.pull ? 1 : 0, mx = r * 1.55; c.save(); c.globalCompositeOperation = 'lighter';
            const cg = c.createRadialGradient(mx, 0, 0, mx, 0, r * (0.6 + 0.5 * spin)); cg.addColorStop(0, `rgba(255,90,60,${0.25 + 0.45 * spin})`); cg.addColorStop(1, 'rgba(255,60,40,0)'); c.fillStyle = cg; c.beginPath(); c.arc(mx, 0, r * (0.6 + 0.5 * spin), 0, TAU); c.fill();
            if (pull) { c.strokeStyle = 'rgba(200,240,255,.38)'; c.lineCap = 'round'; c.lineWidth = r * 0.035; for (let i = 0; i < 18; i++) { const a0 = i / 18 * TAU + t * 2.2, ph = ((t * 1.6 + i * 0.37) % 1), R0 = r * (1.2 + 4.2 * (1 - ph)); c.beginPath(); for (let j = 0; j <= 6; j++) { const R = R0 - j * r * 0.18, a = a0 + j * 0.16; if (R < r * 0.2) break; const x = mx + cos(a) * R, y = sin(a) * R; if (j) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); } }
            c.restore(); } }
        // Its two girdles of cilia, beating: faster and brighter while it hunts you.
        { const f = 8 + 24 * hunt, L = r * (0.2 + 0.1 * hunt); c.strokeStyle = `rgba(255,236,200,${0.3 + 0.45 * hunt})`; c.lineWidth = r * 0.025 * this.lk; c.beginPath(); const nh = r > 20 ? 14 : 8; for (const gx of [-0.76, 0.39]) for (const sd of [-1, 1]) for (let i = 0; i < nh; i++) { const x = r * (gx + (i - (nh - 1) / 2) * 0.03 * 8 / nh), y = sd * r * (gx < 0 ? 0.76 : 0.7), b = 0.7 * sin(t * f - i * 0.8); c.moveTo(x, y); c.lineTo(x + sin(b) * L, y + sd * cos(b) * L); } c.stroke(); }
        { const mx = r * 1.47; c.fillStyle = 'rgba(40,6,4,.85)'; c.beginPath(); c.ellipse(mx, 0, r * 0.07, r * 0.13 + r * 0.05 * max(warn, hunt), 0, 0, TAU); c.fill(); c.strokeStyle = `rgba(255,150,110,${min(1, 0.7 + 0.3 * max(warn, hunt))})`; c.lineWidth = this.lk * (1.2); c.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.32, L = r * (0.16 + 0.1 * warn + 0.08 * hunt); c.beginPath(); c.moveTo(mx + cos(a) * r * 0.12, sin(a) * r * 0.16); c.lineTo(mx + cos(a) * (r * 0.12 + L), sin(a) * (r * 0.16 + L)); c.stroke(); } c.lineCap = 'butt';
          /* round 42: the mouth ring glows while it hunts or stalks you: you always see which end bites */ if (hunt > 0.05) { const pp = 0.7 + 0.3 * sin(t * 7); c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,120,80,' + (0.75 * hunt * pp) + ')'; c.lineWidth = r * 0.05; c.beginPath(); c.ellipse(mx, 0, r * 0.13, r * 0.24, 0, 0, TAU); c.stroke(); c.restore(); } }
        if (ow < 0.2) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (0.2 - ow) / 0.2 * 0.55; this.spr(SK, W * SKW); c.restore(); }
        // The bite's pulse: a ring of light runs through its insides from the back where you bit it.
        if (ow < 0.5) { const kk = ow / 0.5; c.save(); c.beginPath(); c.ellipse(-r * 0.45, 0, r * 1.08, r * 0.8, 0, 0, TAU); c.clip(); c.globalCompositeOperation = 'lighter'; const R = r * (0.15 + 2.3 * kk), g = c.createRadialGradient(-r * 1.4, 0, R * 0.7, -r * 1.4, 0, R); g.addColorStop(0, 'rgba(255,220,160,0)'); g.addColorStop(0.75, `rgba(255,220,160,${0.5 * (1 - kk)})`); g.addColorStop(1, 'rgba(255,220,160,0)'); c.fillStyle = g; c.fillRect(-r * 2, -r, r * 4, r * 2); c.restore(); }
        if (bit > 0) { // The tear at the back, opening as it is eaten, and its insides leaking out of it.
          const bx = -r * 1.3, h = r * (0.16 + 0.4 * bit), w = r * (0.08 + 0.16 * bit), rent = () => { c.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, j = 1 + 0.16 * sin(i * 5.3 + q.id) + 0.1 * sin(i * 11.7), x = bx + cos(a) * w * j, y = sin(a) * h * j; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); };
          { const g = c.createRadialGradient(bx, 0, 0, bx, 0, h * 1.6); g.addColorStop(0, `rgba(120,40,10,${0.35 + 0.3 * bit})`); g.addColorStop(1, 'rgba(120,40,10,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(bx, 0, w * 2.6, h * 1.5, 0, 0, TAU); c.fill(); }
          rent(); const g2 = c.createRadialGradient(bx, 0, 0, bx, 0, h); g2.addColorStop(0, 'rgba(18,6,2,.85)'); g2.addColorStop(0.7, 'rgba(60,22,8,.7)'); g2.addColorStop(1, 'rgba(160,80,30,.5)'); c.fillStyle = g2; c.fill(); c.strokeStyle = 'rgba(255,214,160,.75)'; c.lineWidth = this.lk * (1); c.stroke();
          c.strokeStyle = 'rgba(255,205,150,.6)'; c.lineWidth = this.lk * (0.9); for (let k = 0; k < 5; k++) { const a = PI * 0.6 + k * 0.2, x = bx + cos(a) * w, y = sin(a) * h * (k % 2 ? 1 : -1); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - w * 0.8, y * 1.15, x - w * (1.2 + 0.4 * sin(t * 3 + k)), y * 1.05 + sin(t * 4 + k) * r * 0.03); c.stroke(); }
          for (let k = 0; k < 9; k++) { const ph = (t * 0.9 + k / 9) % 1, x = bx - ph * r * (0.6 + bit), y = sin(k * 2.3) * h * 0.8 + sin(k * 1.7) * ph * r * 0.5; c.fillStyle = `rgba(240,175,85,${(1 - ph) * (0.5 + 0.5 * bit)})`; c.beginPath(); c.arc(x, y, r * (0.035 + 0.025 * (k % 3)) * (1 - ph * 0.5), 0, TAU); c.fill(); } }
        return true; }
    }
    return false;
  }
  /** Round 41 (Collins: "the flagella look pathetically small"): a flagellum as a real whip: thick where it grows out of the membrane, tapering to
   *  a fine tip, about 3.3 radii long (3.7 at II), its wave growing along it and running away from the body, so it pushes. Drawn from (x, y)
   *  along angle a, for a body of radius r; ph its beat. II has a darker core (the axoneme) and a stronger root, III fine hairs along it. */
  flagellum(x: number, y: number, a: number, r: number, L: number, ph: number, amp = 1) {
    const c = this.c, n = 44, len = r * (L > 1 ? 3.7 : 3.3), w0 = r * (L > 1 ? 0.15 : 0.115), lam = r * 1.3, pts: [number, number][] = [], nrm: [number, number][] = [];
    for (let i = 0; i <= n; i++) { const s = i / n, xx = s * len, A = r * 0.4 * amp * min(1, s * 1.5) ** 1.3; pts.push([xx, A * sin(xx / lam * TAU - ph)]); }
    for (let i = 0; i <= n; i++) { const [x0, y0] = pts[max(0, i - 1)], [x1, y1] = pts[min(n, i + 1)], dx = x1 - x0, dy = y1 - y0, m = hypot(dx, dy) || 1; nrm.push([-dy / m, dx / m]); }
    const hw = (i: number) => { const s = i / n; return w0 * (1 - s) ** 0.85 + r * 0.012 + w0 * 0.8 * max(0, 1 - s * 8) ** 2; };
    const side = (k: number, to = n) => { c.beginPath(); for (let i = 0; i <= to; i++) { const [px, py] = pts[i], [nx, ny] = nrm[i], h = hw(i) * k; i ? c.lineTo(px + nx * h, py + ny * h) : c.moveTo(px + nx * h, py + ny * h); } };
    c.save(); c.translate(x, y); c.rotate(a);
    c.beginPath(); for (let i = 0; i <= n; i++) { const [px, py] = pts[i], [nx, ny] = nrm[i], h = hw(i); i ? c.lineTo(px + nx * h, py + ny * h) : c.moveTo(px + nx * h, py + ny * h); } for (let i = n; i >= 0; i--) { const [px, py] = pts[i], [nx, ny] = nrm[i], h = hw(i); c.lineTo(px - nx * h, py - ny * h); } c.closePath();
    const g = c.createLinearGradient(0, 0, len, 0); g.addColorStop(0, 'rgba(190,238,245,.95)'); g.addColorStop(0.55, 'rgba(210,244,250,.85)'); g.addColorStop(1, 'rgba(230,250,255,.5)');
    c.save(); c.shadowColor = 'rgba(140,235,255,.55)'; c.shadowBlur = 10; c.fillStyle = g; c.fill(); c.restore();
    c.strokeStyle = 'rgba(250,255,255,.75)'; c.lineWidth = r * 0.02; side(0.65, Math.round(n * 0.9)); c.stroke();
    c.strokeStyle = L > 1 ? 'rgba(30,100,118,.6)' : 'rgba(60,130,140,.32)'; c.lineWidth = r * (L > 1 ? 0.032 : 0.022); side(-0.15, Math.round(n * 0.85)); c.stroke();
    if (L > 2) { c.strokeStyle = 'rgba(240,250,255,.5)'; c.lineWidth = r * 0.012; c.beginPath(); for (let i = 4; i < n - 2; i += 2) { const [px, py] = pts[i], [nx, ny] = nrm[i], h = hw(i) + r * 0.16; c.moveTo(px - nx * h, py - ny * h); c.lineTo(px + nx * h, py + ny * h); } c.stroke(); }
    { const g2 = c.createRadialGradient(0, 0, 0, 0, 0, w0 * 2.8); g2.addColorStop(0, 'rgba(225,250,255,.5)'); g2.addColorStop(1, 'rgba(225,250,255,0)'); c.fillStyle = g2; c.beginPath(); c.arc(0, 0, w0 * 2.8, 0, TAU); c.fill(); }
    c.restore();
  }
  rod(r: number, a: string, b: string) { const c = this.c; c.fillStyle = a; c.strokeStyle = b; c.lineWidth = this.lk * (1.5); c.beginPath(); c.roundRect(-r * 1.2, -r * 0.55, r * 2.4, r * 1.1, r * 0.55); c.fill(); c.stroke(); }
  hairs(rx: number, ry: number, n: number, t: number, col: string) { const c = this.c; c.strokeStyle = col; c.lineWidth = this.lk * (1); for (let i = 0; i < n; i++) { const a = i / n * TAU, x = cos(a) * rx, y = sin(a) * ry, w = sin(t * 12 + i * 0.7) * 0.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + cos(a + w) * 7, y + sin(a + w) * 7); c.stroke(); } }
  /** A bubble of fat with RNA coiled inside: what you are in first life, and what your rivals are. */
  bubble(r: number, t: number, col: string, fill: number, path?: () => void, ox = 0, oy = 0) {
    /* Round 41 (Collins: first life "basically just supposed to be a load-in explaining a concept; maybe a modification of the other art style"): a
     * painted lipid vesicle (tools/art/cells.cjs, cl_proto), over a dark lens, lit at the rim, with a faint inner layer. */
    const c = this.c, shape = () => { if (path) path(); else { c.beginPath(); c.arc(0, 0, r, 0, TAU); } };
    c.save(); c.shadowColor = 'rgba(130,235,255,.45)'; c.shadowBlur = 18; c.fillStyle = 'rgba(4,24,30,.5)'; shape(); c.fill(); c.restore();
    if (pic('cl_proto')) { const sq = path && !this.still ? this.sb.s : 1; c.save(); shape(); c.clip(); c.save(); c.scale(sq, 1 / sq); this.spr('cl_proto', r * 2.4); c.restore(); if (col !== '#ffc860') { c.fillStyle = 'rgba(255,150,100,.16)'; c.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4); } c.restore(); }
    else { const g = c.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r); g.addColorStop(0, 'rgba(220,250,255,.22)'); g.addColorStop(0.85, 'rgba(120,200,215,.08)'); g.addColorStop(1, 'rgba(200,245,255,.35)'); c.fillStyle = g; shape(); c.fill(); }
    c.strokeStyle = 'rgba(215,250,255,.8)'; c.lineWidth = this.lk * (1.8); shape(); c.stroke(); c.save(); c.scale(0.9, 0.9); c.strokeStyle = 'rgba(200,245,255,.12)'; c.lineWidth = this.lk * (1); shape(); c.stroke(); c.restore();
    // The strand: RNA as a coiled molecule, two backbones twisting round each other with rungs between, longer for every letter taken in.
    c.save(); c.translate(ox, oy); const n = 12 + min(14, floor(fill / 2)), len = r * (0.55 + 0.035 * n), N = 90, h = r * 0.07, cx = (s: number) => sin(s * PI * 1.5 + 0.4 * sin(t * 0.6)) * r * 0.2, mid0 = (s: number) => [cx(s), (s - 0.5) * len] as [number, number],
      /* round 41: the centre line is one smooth S and each backbone sits off it along its normal (the offset was sideways only, and with a tighter sine the line read as a lightning bolt) */
      nr = (s: number) => { const [x0, y0] = mid0(s - 0.01), [x1, y1] = mid0(s + 0.01), m = hypot(x1 - x0, y1 - y0) || 1; return [-(y1 - y0) / m, (x1 - x0) / m] as [number, number]; }, mid = (s: number) => mid0(s);
    c.lineJoin = 'round';
    for (const back of [true, false]) { c.save(); c.shadowColor = col; c.shadowBlur = back ? 0 : 8; c.strokeStyle = back ? 'rgba(200,140,60,.45)' : col; c.lineWidth = r * 0.035; c.lineCap = 'round';
      for (const o of [0, PI]) { c.beginPath(); let on = false; for (let i = 0; i <= N; i++) { const s = i / N, [x, y] = mid(s), tw = cos(s * TAU * 4.2 + t * 1.3 + o), front = sin(s * TAU * 4.2 + t * 1.3 + o) > 0; if (front === back) { on = false; continue; } const [nx, ny] = nr(s), x2 = x + nx * tw * h, y2 = y + ny * tw * h; on ? c.lineTo(x2, y2) : c.moveTo(x2, y2); on = true; } c.stroke(); }
      c.restore(); }
    c.strokeStyle = 'rgba(255,236,190,.55)'; c.lineWidth = r * 0.018; c.beginPath(); for (let i = 1; i < N; i += 3) { const s = i / N, [x, y] = mid(s), [nx, ny] = nr(s), tw = cos(s * TAU * 4.2 + t * 1.3); c.moveTo(x + nx * tw * h, y + ny * tw * h); c.lineTo(x - nx * tw * h, y - ny * tw * h); } c.stroke(); c.lineJoin = 'miter'; c.restore();
  }
  /** Round 41: a parasite strand in first life, painted (cl_cheat): a loose RNA strand, red, wriggling in slices along its length. */
  strand(r: number, t: number) { const i = pic('cl_cheat'); if (!i) return false; const c = this.c, w = r * 5.4, hh = w * i.naturalHeight / i.naturalWidth, n = 10, sw = i.naturalWidth / n;
    { const g = c.createRadialGradient(0, 0, 0, 0, 0, w * 0.6); g.addColorStop(0, 'rgba(255,60,80,.2)'); g.addColorStop(1, 'rgba(255,60,80,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, w * 0.6, w * 0.3, 0, 0, TAU); c.fill(); }
    for (let k = 0; k < n; k++) { const y = sin(k * 0.8 - t * 9) * r * 0.45; c.drawImage(i, k * sw, 0, sw + 1, i.naturalHeight, -w / 2 + k * w / n, -hh / 2 + y, w / n + 0.5, hh); } return true; }
  cell(d: Deep) {
    const c = this.c, me = d.me, h = d.has, t = d.time; if (this.rcap > 0 && (me.r <= this.rcap || this.still)) this.rcap = 0; const r = this.rcap > 0 ? this.rcap : me.r; c.save(); c.translate(me.x, me.y);
    /* Round 42: the gulp of each swallow, and a warm glow while you eat a hunter's spill (Collins: "a big pile of food I can feel myself grow from"). */
    if (!this.still) { if (this.bigP > 0) { /* round 55: "I'm the big one now": you puff up and settle, and a gold ring rolls out from you */ this.bigP = max(0, this.bigP - this.dt0); const k = 1 - this.bigP / 1.6, s = 1 + 0.42 * sin(PI * min(1, k * 2.2)) * (1 - k * 0.6); c.save(); c.strokeStyle = `rgba(255,214,120,${0.85 * (1 - k)})`; c.lineWidth = this.lk * (6 * (1 - k) + 1); c.beginPath(); c.arc(0, 0, r * (1.25 + 2.2 * k), 0, TAU); c.stroke(); c.restore(); c.scale(s, s); } if (this.sw) c.scale(1 + this.sw, 1 + this.sw); if (this.fed > 0.01) { const f = min(1, this.fed), g = c.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 1.9); g.addColorStop(0, `rgba(255,200,110,${0.3 * f})`); g.addColorStop(1, 'rgba(255,190,100,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.9, 0, TAU); c.fill(); } }
    if (h.has('toxin')) { c.fillStyle = `rgba(190,90,255,${0.1 + 0.05 * sin(t * 3)})`; c.beginPath(); c.arc(0, 0, r * 1.5, 0, TAU); c.fill(); }
    if (me.wrap > 0) { c.strokeStyle = '#e6c8ff'; c.lineWidth = this.lk * (4); c.beginPath(); c.arc(0, 0, r + 14, -PI / 2, -PI / 2 + TAU * min(1, me.wrap / 2.2)); c.stroke(); }
    c.rotate(me.a + (this.still ? 0 : this.jolt));
    /* round 46: knocked aside by a bump, and at rest a slow drift about where you are */ if (!this.still && d.stage === 1) c.translate(this.sb.px + r * 0.05 * this.idle * sin(this.vt * 0.6), this.sb.py + r * 0.04 * this.idle * sin(this.vt * 0.83 + 1));
    /* round 45: your burst, while the world holds still */ if (d.dying > 0 && !this.still) { this.burstMe(d, r); c.restore(); return; }
    /* round 45: the gulp: the body leans and stretches toward what it swallows, then settles */ if (!this.still) { this.gT = max(0, this.gT - this.dt0); if (this.gT > 0) { const g = sin(PI * this.gT / 0.4); c.rotate(this.gA); c.scale(1 + 0.17 * g, 1 - 0.1 * g); c.rotate(-this.gA); } }
    /* round 44: how you swim shows in your shape: with a whip you are drawn out long and narrow (a Euglena's or a sperm's shape), with cilia
     * a plump oval furred all round, bare a round blob */ if (d.stage === 1) { if (h.has('whip')) c.scale(1.2, 0.86); else if (h.has('cilia')) c.scale(1.07, 0.95); }
    if (this.split > 0) { this.split = max(0, this.split - this.dt0); this.dividing(d); /* round 46: the live cell fades into the dividing one over its first third of a second (it jumped from the lit, soft cell to a plain one) */ const fo = (SPLIT - this.split) / 0.3; if (fo < 1 && d.stage === 1 && !this.still) c.globalAlpha = 1 - fo * fo; else { c.restore(); /* round 42: she swims on at the size she split off at (the rules shrink a swollen cell to its new size over a second; drawn, it jumped back up to the swollen size and shrank) */ if (this.split <= 0 && d.stage === 1) this.rcap = me.r * 0.8; return; } }
    this.lobes = d.stage === 1 && h.has('pseudo') && !this.still;
    /* round 44: the membrane wobbles all the time (was 0.03: it read as a hard disc at the wider camera) */ /* round 47: a cell wall makes a rounded box, and stiff */ this.boxy = d.stage === 1 && h.has('shell'); const wob = d.stage && h.has('pseudo') ? 0.13 : this.boxy ? 0.022 : d.stage ? 0.058 : 0.02, R = (a: number) => this.rad(a, r, t, wob), art = d.stage === 1 && !!pic('cl_me') && !!pic('cl_nucleus');
    /* Round 41 (Collins: the whip looked "pathetically small ... when you have multiple cell bodies I would allow for one for each, smaller for the
     * smaller bodies"): each colony mate beats its own whip, scaled to it and a little out of step, all trailing behind; yours under them. */
    /* Round 42: the whip beats on deep.ts's stroke (each beat a push), throwing wider on the power stroke. */
    if (h.has('whip')) { const L = d.lv('whip'), st0 = me.stroke !== undefined && d.stage === 1 && !this.still ? me.stroke : me.spin * 10, amp = me.stroke !== undefined && !this.still ? 1 + 0.28 * sin(me.stroke) : 1; if (!this.boxy) for (let i = 1; i < d.cells; i++) { const a = PI + (i % 2 ? 1 : -1) * (0.5 + 0.45 * Math.ceil(i / 2) - 0.45), rr = art ? r * 0.8 : r * 0.82, q = art ? R(a) + rr * (0.82 + 0.45 * floor((i - 1) / 2)) : r * (1.5 + 0.35 * floor((i - 1) / 2)), x = cos(a) * q, y = sin(a) * q; this.flagellum(x - rr * 0.86, y, PI + 0.2 * Math.sign(y), rr, L, st0 + i * 1.7, amp); } this.flagellum((this.boxy && d.cells > 1 ? -this.wallEnd(d, r, R(PI)) : -R(PI)) + r * 0.08, 0, PI, r, L, st0, amp); }
    /* Round 41 (Collins saw this as "a second pale ghost cell"): each colony cell that stayed is a whole painted cell joined to you by a bridge
     * of membrane, as a choanoflagellate rosette is, touching you behind; not a faint disc floating loose. */
    /* round 47: walled colony cells stay glued wall to wall behind you, a strand like a filament of algae */ if (this.boxy && d.cells > 1) this.wallMates(d, r, t, R(PI));
    else if (art) for (let i = 1; i < d.cells; i++) { const a = PI + (i % 2 ? 1 : -1) * (0.5 + 0.45 * Math.ceil(i / 2) - 0.45), rr = r * 0.8, q = R(a) + rr * (0.82 + 0.45 * floor((i - 1) / 2)), x = cos(a) * q, y = sin(a) * q, w = 0.05 * sin(t * 1.3 + i);
      this.neck(0, 0, r * 0.9, x, y, rr, rr * (0.42 + 0.05 * sin(t * 2 + i))); c.fillStyle = 'rgba(60,140,150,.45)'; c.fill(); c.strokeStyle = 'rgba(215,250,255,.3)'; c.lineWidth = this.lk * (1.2); c.stroke();
      c.save(); c.translate(x, y); c.rotate(t * 0.1 + i * 2); c.save(); c.shadowColor = 'rgba(130,235,255,.45)'; c.shadowBlur = 16; c.fillStyle = 'rgba(4,24,30,.55)'; this.blob(rr * (1 + w), rr * (1 - w), t, i * 3, 0.04); c.fill(); c.restore();
      c.save(); c.clip(); c.scale(1 + w, 1 - w); this.spr('cl_me', rr * 2.08); c.restore(); c.strokeStyle = 'rgba(210,250,255,.85)'; c.lineWidth = this.lk * (1.6); c.stroke();
      if (h.has('cilia')) this.hairs(rr, rr, 60, me.spin + i, 'rgba(225,250,255,.4)'); c.translate(-rr * 0.1, 0); c.rotate(t * 0.15); this.spr('cl_nucleus', rr * 0.62); c.restore(); }
    else for (let i = 1; i < d.cells; i++) { const a = PI + (i % 2 ? 1 : -1) * (0.5 + 0.45 * Math.ceil(i / 2) - 0.45), q = r * (1.5 + 0.35 * floor((i - 1) / 2)), x = cos(a) * q, y = sin(a) * q, w = 0.05 * sin(t * 1.3 + i); c.fillStyle = 'rgba(160,215,220,.18)'; c.strokeStyle = 'rgba(215,245,250,.7)'; c.lineWidth = this.lk * (2); c.save(); c.translate(x, y); this.blob(r * (0.82 + w), r * (0.82 - w), t, i * 3, 0.05); c.restore(); c.fill(); c.stroke(); c.strokeStyle = 'rgba(215,245,250,.35)'; c.beginPath(); c.moveTo(x * 0.62, y * 0.62); c.lineTo(x * 0.4, y * 0.4); c.stroke(); c.fillStyle = 'rgba(150,120,200,.45)'; c.beginPath(); c.arc(x, y, r * 0.22, 0, TAU); c.fill(); }
    // Tails and hairs first, so the body sits over them. Round 41: each starts on the soft membrane, wherever it is now.
    const bk = R(PI);

    /* round 45 (Collins: "a kid should be able to glance at a friend's tablet and tell what they chose"): each new part its own silhouette */
    if (d.stage === 1 && h.has('rays')) { const L = d.lv('rays'), reach = r * (2.6 + 0.5 * (L - 1)), n = 14, ang = (i: number) => i / n * TAU + 0.12 + 0.04 * sin(t * 0.6 + i * 1.7);
      /* sticky rays: a sunburst of long stiff needles, beads of cytoplasm streaming out and back along them */ c.fillStyle = 'rgba(235,245,215,.6)'; c.beginPath(); for (let i = 0; i < n; i++) { const a = ang(i), q0 = R(a) * 0.96, q1 = reach * (0.94 + 0.06 * sin(t * 0.9 + i)), w = r * 0.04, px = -sin(a) * w, py = cos(a) * w; c.moveTo(cos(a) * q0 + px, sin(a) * q0 + py); c.lineTo(cos(a) * q1, sin(a) * q1); c.lineTo(cos(a) * q0 - px, sin(a) * q0 - py); } c.fill();
      c.fillStyle = 'rgba(255,250,220,.85)'; c.beginPath(); for (let i = 0; i < n; i++) { const a = ang(i), q0 = R(a); for (let k = 0; k < 3; k++) { const f = frac(t * 0.18 * (k % 2 ? -1 : 1) + k / 3 + i * 0.29), q = q0 + (reach - q0) * f; c.moveTo(cos(a) * q + r * 0.032, sin(a) * q); c.arc(cos(a) * q, sin(a) * q, r * 0.032, 0, TAU); } } c.fill();
      /* what a ray holds: a bright thread to it */ c.strokeStyle = 'rgba(255,250,200,.6)'; c.lineWidth = this.lk * 1.2; c.beginPath(); const ca = cos(-me.a), sa = sin(-me.a); for (const q of d.things) if (q.held !== undefined && d.time - q.held < 0.12) { const wx = q.x - me.x, wy = q.y - me.y, x = wx * ca - wy * sa, y = wx * sa + wy * ca, a = Math.atan2(y, x), q0 = R(a); c.moveTo(cos(a) * q0, sin(a) * q0); c.lineTo(x, y); } c.stroke(); }

    if (d.stage === 1 && h.has('veil') && !me.clamp) { /* a feeding veil, folded: a frilled sheet of membrane at your front, rippling */ c.fillStyle = 'rgba(255,190,230,.32)'; c.strokeStyle = 'rgba(255,215,240,.85)'; c.lineWidth = this.lk * 1.6; c.beginPath(); const n = 9; for (let i = 0; i <= n; i++) { const a = -0.85 + 1.7 * i / n, q = R(a) + r * (0.16 + 0.07 * sin(t * 4 + i * 1.3)); if (i) c.lineTo(cos(a) * q, sin(a) * q); else c.moveTo(cos(a) * q, sin(a) * q); } for (let i = n; i >= 0; i--) { const a = -0.85 + 1.7 * i / n, q = R(a) * 0.97; c.lineTo(cos(a) * q, sin(a) * q); } c.closePath(); c.fill(); c.stroke(); }
    if (d.stage === 1 && h.has('taste')) { const L = d.lv('taste'), len = r * (1.05 + 0.15 * (L - 1)); c.lineCap = 'round';
      /* a sense of taste: two long feelers at the front, twitching, their tips glowing */ for (const s of [-1, 1]) { const a = s * 0.42, q = R(a), x0 = cos(a) * q, y0 = sin(a) * q, tw = 0.25 * sin(t * 3.1 + s) + 0.12 * sin(t * 7.3 + s * 2), x2 = x0 + cos(a * 1.4 + tw * s) * len, y2 = y0 + sin(a * 1.4 + tw * s) * len, mx = x0 + cos(a * 0.6) * len * 0.55, my = y0 + sin(a * 0.6) * len * 0.55 + s * r * 0.08; c.strokeStyle = 'rgba(30,60,30,.5)'; c.lineWidth = this.lk * 3.6; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x2, y2); c.stroke(); c.strokeStyle = 'rgba(215,255,170,.95)'; c.lineWidth = this.lk * 1.9; c.stroke(); c.fillStyle = `rgba(200,255,120,${0.6 + 0.4 * sin(t * 4 + s)})`; c.beginPath(); c.arc(x2, y2, r * 0.075, 0, TAU); c.fill(); } c.lineCap = 'butt'; }
    if (d.stage === 1 && h.has('tricho')) { const L = d.lv('tricho'), ready = !(me.trc && me.trc > 0), full = ready ? 1 : 1 - (me.trc ?? 0) / [6, 4.5, 3.5][L - 1], n = L > 1 ? 40 : 30, len = r * (0.06 + 0.11 * full);
      /* spring threads: a ring of loaded capsules bristling all round, glowing at the tips when ready, short and dim while they reload */ c.strokeStyle = ready ? 'rgba(255,248,210,.9)' : 'rgba(255,248,210,.4)'; c.lineWidth = this.lk * 1.7; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.05, q = R(a); c.moveTo(cos(a) * (q - 1), sin(a) * (q - 1)); c.lineTo(cos(a) * (q + len), sin(a) * (q + len)); } c.stroke();
      if (ready) { c.fillStyle = `rgba(255,226,140,${0.7 + 0.3 * sin(t * 5)})`; c.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.05, q = R(a) + len; c.moveTo(cos(a) * q + r * 0.03, sin(a) * q); c.arc(cos(a) * q, sin(a) * q, r * 0.03, 0, TAU); } c.fill(); } c.lineCap = 'butt'; }
    if (d.stage === 1 && h.has('darts')) { const L = d.lv('darts'), ready = 1 - max(0, me.cool) / d.reload, n = L > 1 ? 7 : 5; c.lineCap = 'round';
      /* darts: loaded harpoons poking out of your front, violet-tipped; fired ones are gone until they reload */ for (let i = 0; i < n; i++) { if (ready < (i + 1) / n) continue; const a = (i - (n - 1) / 2) * 0.2, q = R(a), out = r * (0.32 + 0.06 * (i % 2)), tx = cos(a) * (q + out), ty = sin(a) * (q + out); c.strokeStyle = 'rgba(245,225,200,.95)'; c.lineWidth = this.lk * 2.1; c.beginPath(); c.moveTo(cos(a) * q * 0.9, sin(a) * q * 0.9); c.lineTo(tx, ty); c.stroke(); c.fillStyle = '#c45cff'; c.beginPath(); c.moveTo(tx + cos(a) * r * 0.1, ty + sin(a) * r * 0.1); c.lineTo(tx - sin(a) * r * 0.05, ty + cos(a) * r * 0.05); c.lineTo(tx + sin(a) * r * 0.05, ty - cos(a) * r * 0.05); c.closePath(); c.fill(); } c.lineCap = 'butt'; }
    if (h.has('motor')) { c.strokeStyle = 'rgba(230,250,255,.8)'; c.lineWidth = this.lk * (2.4); c.beginPath(); for (let i = 0; i <= 26; i++) { const x = -bk - i * 2.4, y = sin(i * 0.55 - me.spin * 8) * (2 + i * 0.25); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
    /* Collins: "the cell is swimming in the direction of the flagella, which is super wrong": the whip trails behind and pushes (its wave runs away from the body), as in sperm and chytrids. */
    if (h.has('whip') && d.lv('whip') > 1) { const L = d.lv('whip');
        // The 9+2 seen end on, beside the root of the whip.
        const ax = -bk - r * 0.35, ay = -r * 0.62, ar = max(4, r * 0.17); c.save(); c.globalAlpha *= 0.7; c.fillStyle = 'rgba(15,40,50,.75)'; c.strokeStyle = 'rgba(240,250,255,.8)'; c.lineWidth = this.lk * (1); c.beginPath(); c.arc(ax, ay, ar, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#e8f8ff'; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; for (const o of [-0.13, 0.13]) { c.beginPath(); c.arc(ax + cos(a + o) * ar * 0.7, ay + sin(a + o) * ar * 0.7, ar * 0.1, 0, TAU); c.fill(); } } for (const o of [-1, 1]) { c.beginPath(); c.arc(ax + o * ar * 0.16, ay, ar * 0.1, 0, TAU); c.fill(); } c.restore(); void L; }
    if (h.has('pili')) { c.strokeStyle = 'rgba(220,240,230,.6)'; c.lineWidth = this.lk * (1); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3; const q = R(a); c.beginPath(); c.moveTo(cos(a) * q, sin(a) * q); c.lineTo(cos(a) * (q + 16 + 6 * sin(t * 3 + i)), sin(a) * (q + 16)); c.stroke(); } }
    if (h.has('cilia')) { const L = d.lv('cilia'), n = L > 1 ? 160 : 120, len = r * (L > 1 ? 0.3 : 0.26) + 3, ph = me.spin * 12 + t * 2; /* round 44: longer and brighter, so the fur reads at the wider camera */
      /* Round 41: a fur of fine hairs standing on the soft membrane, each bending back and forth with the next a little behind it, so waves run round you (metachronal waves). */
      c.strokeStyle = L > 1 ? 'rgba(235,253,255,.8)' : 'rgba(228,252,255,.72)'; c.lineWidth = this.lk * (1.25); c.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU, q = R(a) - 1, b = 0.6 * sin(a * 9 - ph), x = cos(a) * q, y = sin(a) * q; c.moveTo(x, y); c.quadraticCurveTo(x + cos(a + b * 0.3) * len * 0.55, y + sin(a + b * 0.3) * len * 0.55, x + cos(a + b) * len, y + sin(a + b) * len); } c.stroke();
      if (L > 1) { c.fillStyle = 'rgba(230,250,255,.5)'; for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, q = R(a) * 0.93; c.beginPath(); c.arc(cos(a) * q, sin(a) * q, 0.9, 0, TAU); c.fill(); } }
      if (L > 2) { c.strokeStyle = 'rgba(240,250,255,.9)'; c.lineWidth = this.lk * (2); c.lineCap = 'round'; for (let k = 0; k < 6; k++) { const a = PI / 2 + (k - 2.5) * 0.32, sw = sin(t * 7 + k * 1.3) * 0.3; for (const side of [1, -1]) { const aa = side * a, q = R(aa); c.beginPath(); c.moveTo(cos(aa) * q, sin(aa) * q); c.lineTo(cos(aa + sw * side * 0.6) * (q + 12), sin(aa + sw * side * 0.6) * (q + 12)); c.stroke(); } } c.lineCap = 'butt'; } }
    if (d.stage === 0) { { const gg = c.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 1.7); gg.addColorStop(0, 'rgba(255,220,150,.16)'); gg.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = gg; c.beginPath(); c.arc(0, 0, r * 1.7, 0, TAU); c.fill(); } this.bubble(r, t, '#ffc860', me.got, () => this.memb(r, t, 0.02), this.still ? 0 : this.sb.sx, this.still ? 0 : this.sb.sy); if (!this.still) { this.engulf(d, r); c.save(); c.translate(this.sb.sx, this.sb.sy); this.vacuoles(d, r); c.restore(); } if (d.ending > 0) { const k = min(1, d.ending / 1.2), p = 0.6 + 0.4 * sin(t * 5), gg = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.6); gg.addColorStop(0, `rgba(210,140,255,${0.55 * k * p})`); gg.addColorStop(1, 'rgba(210,140,255,0)'); c.fillStyle = gg; c.beginPath(); c.arc(0, 0, r * 1.6, 0, TAU); c.fill(); c.save(); c.translate(r * 0.6 * (1 - k), r * 0.15); c.rotate(t * 0.6); /* round 41: a halo, not shadowBlur on every line of the mitochondrion (that cost 50 ms frames at 3440x1440) */ const hg = c.createRadialGradient(0, 0, 0, 0, 0, r * 0.62); hg.addColorStop(0, `rgba(217,168,255,${0.5 * k})`); hg.addColorStop(1, 'rgba(217,168,255,0)'); c.fillStyle = hg; c.beginPath(); c.arc(0, 0, r * 0.62, 0, TAU); c.fill(); this.mito(r * 0.3, t); c.restore(); } if (h.has('wall')) { c.strokeStyle = 'rgba(210,190,150,.32)'; c.lineWidth = r * 0.16; c.beginPath(); c.arc(0, 0, r * 1.06, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(235,220,185,.55)'; c.lineWidth = this.lk * (1); c.beginPath(); c.arc(0, 0, r * 1.13, 0, TAU); c.stroke(); } if (h.has('pump')) { /* round 41: glassy channels set in the membrane (they were flat orange dots) */ for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.15, q = this.rad(a, r, t, 0.02); c.save(); c.translate(cos(a) * q, sin(a) * q); c.rotate(a); const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 0.1); g.addColorStop(0, 'rgba(255,215,150,.75)'); g.addColorStop(1, 'rgba(255,180,110,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, r * 0.1, r * 0.06, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,235,200,.6)'; c.lineWidth = this.lk * 0.8; c.beginPath(); c.moveTo(-r * 0.06, -r * 0.025); c.lineTo(r * 0.06, -r * 0.025); c.moveTo(-r * 0.06, r * 0.025); c.lineTo(r * 0.06, r * 0.025); c.stroke(); c.restore(); } } if (h.has('dna')) { c.strokeStyle = 'rgba(150,200,255,.7)'; c.lineWidth = this.lk * (1.2); c.beginPath(); c.arc(0, 0, r * 0.3, 0, TAU); c.stroke(); } }
    else {
      // A true cell: membrane, a nucleus, and what lives inside.
      const edge = (k: number) => this.memb(r, t, wob, k);
      if (art) { /* Round 41: the painted cell, squashed as the soft body is and cut to its outline, over a dark lens so it reads on the mat; lit from
         * the upper left of the screen whichever way you face (a sheen, a glint, a bright rim on that side). */
        const sq = this.still ? 1 : this.sb.s, lx = cos(me.a) * -0.7 + sin(me.a) * -0.7, ly = -sin(me.a) * -0.7 + cos(me.a) * -0.7;
        c.save(); c.shadowColor = 'rgba(130,235,255,.5)'; c.shadowBlur = 22; c.fillStyle = 'rgba(4,24,30,.55)'; edge(1); c.fill(); c.restore();
        c.save(); edge(1); c.clip(); { const cg = c.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.5); cg.addColorStop(0, 'rgba(60,140,150,.3)'); cg.addColorStop(1, 'rgba(110,200,205,.55)'); c.fillStyle = cg; c.fillRect(-r * 2, -r * 2, r * 4, r * 4); } /* round 42: the cytoplasm turns slowly, carried round by its own streaming; round 43: the painting bends with the membrane */ if (this.still) { c.save(); c.scale(sq, 1 / sq); this.spr('cl_me', r * 2.2); c.restore(); } else this.warp('cl_me', r * 2.2, this.vt * 0.045, (a) => R(a) / r);
        const sg = c.createRadialGradient(lx * r * 0.6, ly * r * 0.6, 0, lx * r * 0.6, ly * r * 0.6, r); sg.addColorStop(0, 'rgba(235,255,255,.2)'); sg.addColorStop(1, 'rgba(235,255,255,0)'); c.fillStyle = sg; c.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 3.2);
        const dg = c.createRadialGradient(-lx * r * 0.7, -ly * r * 0.7, 0, -lx * r * 0.7, -ly * r * 0.7, r * 0.9); dg.addColorStop(0, 'rgba(0,18,24,.3)'); dg.addColorStop(1, 'rgba(0,18,24,0)'); c.fillStyle = dg; c.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 3.2); c.restore();
        const rg = c.createLinearGradient(lx * r, ly * r, -lx * r, -ly * r); rg.addColorStop(0, 'rgba(235,255,255,.95)'); rg.addColorStop(0.5, 'rgba(170,235,245,.55)'); rg.addColorStop(1, 'rgba(120,210,230,.35)'); c.strokeStyle = rg; c.lineWidth = this.lk * (2); edge(1); c.stroke();
        c.save(); c.translate(lx * r * 0.62, ly * r * 0.62); c.rotate(Math.atan2(ly, lx) + PI / 2); c.fillStyle = 'rgba(255,255,255,.42)'; c.beginPath(); c.ellipse(0, 0, r * 0.2, r * 0.055, 0, 0, TAU); c.fill(); c.restore(); this.light(d, r, edge); }
      else {      { c.save(); c.shadowColor = 'rgba(150,240,255,.45)'; c.shadowBlur = 18; const cg = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.05, 0, 0, r * 1.05); cg.addColorStop(0, 'rgba(215,250,245,.42)'); cg.addColorStop(0.6, 'rgba(140,205,210,.26)'); cg.addColorStop(1, 'rgba(90,170,190,.34)'); c.fillStyle = cg; edge(1); c.fill(); c.restore(); }
      c.strokeStyle = 'rgba(225,252,255,.92)'; c.lineWidth = this.lk * (2.4); edge(1); c.stroke(); c.strokeStyle = 'rgba(170,230,240,.3)'; c.lineWidth = this.lk * (1.2); edge(0.92); c.stroke(); } if (!this.still) this.engulf(d, r);
      if (h.has('shell')) this.test(r, t, wob, d.lv('shell'));
      if (h.has('mouth')) { const L = d.lv('mouth'), fr = R(0); c.fillStyle = 'rgba(10,30,35,.8)'; c.beginPath(); c.moveTo(fr * 1.01, -r * 0.3); c.quadraticCurveTo(fr - r * 0.66, 0, fr * 1.01, r * 0.3); c.fill(); /* round 45: a deeper funnel with lips, readable at a glance */ c.strokeStyle = 'rgba(235,250,240,.85)'; c.lineWidth = this.lk * 2; c.stroke();
        if (L > 1) { c.strokeStyle = 'rgba(230,250,255,.5)'; c.lineWidth = this.lk * (0.9); for (let k = 0; k < 7; k++) { const y = (k - 3) * r * 0.07, b = sin(t * 12 - k * 0.9) * r * 0.08; c.beginPath(); c.moveTo(fr * 0.97, y * 1.4); c.lineTo(fr - r * 0.3 + b, y); c.stroke(); } }
        if (L > 2) { const p = (t * 0.5) % 1; c.fillStyle = 'rgba(10,30,35,.8)'; c.beginPath(); c.arc(-r * 0.93, r * 0.12, r * 0.07, 0, TAU); c.fill(); c.strokeStyle = `rgba(200,180,140,${0.6 * (1 - p)})`; c.lineWidth = this.lk * (1); c.beginPath(); c.arc(-r * 0.93 - p * 14, r * 0.12, 2 + p * 5, 0, TAU); c.stroke(); } }
      const slo = !this.still; if (slo) { c.save(); c.translate(this.sb.sx, this.sb.sy); this.alive(d, r); this.bags(d, r); } else this.alive(d, r);
      if (!art) {
      c.fillStyle = 'rgba(230,255,250,.35)'; for (let i = 0; i < 18; i++) { const a = i * 2.39 + t * 0.05 * (i % 3 - 1), q = r * (0.45 + 0.4 * ((i * 37) % 10) / 10); c.beginPath(); c.arc(cos(a) * q, sin(a) * q, 0.6 + (i % 3) * 0.4, 0, TAU); c.fill(); }
      c.strokeStyle = 'rgba(190,200,255,.28)'; c.lineWidth = this.lk * (1); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-r * 0.12, 0, r * (0.4 + i * 0.06), -0.9 + i * 0.3, 0.9 + i * 0.4); c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.ellipse(-r * 0.42, -r * 0.5, r * 0.28, r * 0.1, -0.6, 0, TAU); c.fill();
      }
      /* round 42: the mitochondria ride the streaming and jiggle as they go, under the nucleus */ d.guests.forEach((g, i) => { const a = i * 2.1 + 1.2 + (this.still ? 0 : this.vt) * TAU / 7.5, q = r * 0.58, jx = sin(t * 9 + i * 3) * r * 0.014, jy = cos(t * 11.3 + i) * r * 0.014; c.save(); c.translate(cos(a) * q + jx, sin(a) * q + jy); c.rotate(a * 2 + 0.18 * sin(t * 5.3 + i)); if (g === 'mito') { c.shadowColor = '#d9a8ff'; c.shadowBlur = 8; this.mito(r * 0.14, t + i); c.shadowBlur = 0; } else if (g === 'chloro') { c.fillStyle = '#3ccf6a'; c.strokeStyle = '#b8ffc8'; c.lineWidth = this.lk * (1); c.beginPath(); c.ellipse(0, 0, r * 0.2, r * 0.12, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#1f7a3e'; for (let k = -2; k <= 2; k++) c.fillRect(k * r * 0.07 - r * 0.02, -r * 0.06, r * 0.04, r * 0.12); } else { c.strokeStyle = '#ffffff'; c.lineWidth = this.lk * (1.5); c.beginPath(); for (let k = 0; k <= 10; k++) { const x = -r * 0.2 + k * r * 0.04, y = sin(k * 1.4 + t * 8) * 3; k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } c.restore(); });
      const [nX, nY] = this.nucAt(r);
      if (art) this.nuclei(d, r, nX, nY, t);
      else { const nx = nX, ng = c.createRadialGradient(nx - r * 0.1, -r * 0.1, 0, nx, 0, r * 0.33); ng.addColorStop(0, 'rgba(175,165,240,.75)'); ng.addColorStop(1, 'rgba(95,90,170,.6)'); c.fillStyle = ng; c.strokeStyle = 'rgba(205,200,255,.85)'; c.lineWidth = this.lk * (1.5); c.beginPath(); c.arc(nx, 0, r * 0.32, 0, TAU); c.fill(); c.stroke(); c.strokeStyle = 'rgba(205,200,255,.35)'; c.lineWidth = this.lk * (0.8); c.beginPath(); c.arc(nx, 0, r * 0.28, 0, TAU); c.stroke();
        c.strokeStyle = 'rgba(230,220,255,.35)'; c.beginPath(); for (let i = 0; i <= 16; i++) { const a = i * 1.9, q = r * 0.2 * ((i * 7) % 10) / 10; i ? c.lineTo(nx + cos(a) * q, sin(a) * q) : c.moveTo(nx + cos(a) * q, sin(a) * q); } c.stroke(); c.fillStyle = 'rgba(60,40,120,.8)'; c.beginPath(); c.arc(nx + r * 0.06, -r * 0.05, r * 0.08, 0, TAU); c.fill(); }
      if (slo) this.stream(d, r);
      if (h.has('eyespot')) { const L = d.lv('eyespot'), ex = r * 0.6, ey = -r * 0.3;
        if (L > 2) { c.fillStyle = 'rgba(20,10,30,.85)'; c.beginPath(); c.arc(ex - r * 0.05, ey, r * 0.17, PI * 0.5, PI * 1.5); c.fill(); c.fillStyle = 'rgba(220,250,255,.35)'; c.strokeStyle = 'rgba(240,255,255,.95)'; c.lineWidth = this.lk * (1.2); c.beginPath(); c.ellipse(ex + r * 0.12, ey, r * 0.09, r * 0.13, 0, 0, TAU); c.fill(); c.stroke(); }
        if (L > 1) { c.strokeStyle = 'rgba(150,210,255,.95)'; c.lineWidth = this.lk * (2.2); c.beginPath(); c.arc(ex - r * 0.02, ey, r * 0.15, PI * 0.55, PI * 1.45); c.stroke(); }
        /* round 44: bigger and glowing, with a glint, so you see it from across the screen */ c.fillStyle = '#ff3b3b'; c.shadowColor = '#ff3b3b'; c.shadowBlur = 16; c.beginPath(); c.arc(ex, ey, r * (L > 2 ? 0.1 : 0.15), 0, TAU); c.fill(); c.shadowBlur = 0; c.fillStyle = 'rgba(255,235,225,.9)'; c.beginPath(); c.arc(ex - r * 0.04, ey - r * 0.04, r * 0.04, 0, TAU); c.fill(); }
      /* round 42: the contractile vacuole is drawn always, in alive(); the part makes it bigger and quicker */
      if (h.has('darts')) { const L = d.lv('darts'), ready = 1 - max(0, me.cool) / d.reload, n = L > 1 ? 7 : 5;
        // The stinging capsules, docked along your front. They empty when you fire and fill again one by one: the reload, seen.
        for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.16, full = ready >= (i + 1) / n, x = cos(a) * r * 0.82, y = sin(a) * r * 0.82; c.save(); c.translate(x, y); c.rotate(a);
          c.fillStyle = full ? 'rgba(250,226,190,.7)' : 'rgba(250,226,190,.12)'; c.strokeStyle = 'rgba(150,95,60,.6)'; c.lineWidth = this.lk * (0.7); c.beginPath(); c.ellipse(0, 0, r * (L > 2 ? 0.11 : 0.08), r * 0.04, 0, 0, TAU); c.fill(); c.stroke();
          if (L > 2 && full) { c.strokeStyle = 'rgba(120,60,140,.9)'; c.beginPath(); for (let k = 0; k <= 8; k++) { const xx = -r * 0.08 + k * r * 0.02, yy = (k % 2 ? 1 : -1) * r * 0.025; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); } c.restore(); } }
      if (h.has('pseudo') && d.lv('pseudo') > 1) { c.strokeStyle = 'rgba(255,190,210,.45)'; c.lineWidth = this.lk * (0.8); for (let k = 0; k < 14; k++) { const a = (k - 6.5) * 0.09, q = r * (0.78 + 0.12 * ((k * 7) % 3) / 2); c.beginPath(); c.moveTo(cos(a) * q, sin(a) * q); c.lineTo(cos(a + 0.18) * r * 0.97, sin(a + 0.18) * r * 0.97); c.moveTo(cos(a) * q, sin(a) * q); c.lineTo(cos(a - 0.15) * r * 0.97, sin(a - 0.15) * r * 0.97); c.stroke(); }
        /* round 42: lysosomes are drawn in bags(), fusing with each meal */ }
      if (slo) c.restore();
    }
    if (me.hurt > 0) { c.fillStyle = `rgba(255,60,60,${me.hurt * 0.4})`; this.memb(r, t, wob, 1); c.fill(); }
    /* round 44: being swallowed slowly shows: the cell flushes violet and throbs, and the side it is eaten from glows */ if ((me.drain ?? 0) > 0 && !this.still) { const p = 0.5 + 0.5 * sin(t * 13), k = min(1, (me.drain ?? 0) / 0.25); c.fillStyle = `rgba(200,80,255,${(0.16 + 0.22 * p) * k})`; this.memb(r, t, wob, 1); c.fill(); const a = (me.drainA ?? 0) - me.a; c.strokeStyle = `rgba(230,120,255,${(0.5 + 0.4 * p) * k})`; c.lineWidth = r * 0.14; c.beginPath(); c.arc(0, 0, r * 1.05, a - 0.8, a + 0.8); c.stroke(); if (!this.toldDrain) { this.toldDrain = true; this.tell('Something is swallowing you! Swim away from it!', 4); } }
    if (this.low > 0) { const ph = this.low % 1.05, bt = gs(ph - 0.08, 0.05) + 0.7 * gs(ph - 0.3, 0.06); c.fillStyle = `rgba(255,70,70,${0.08 + 0.2 * bt})`; this.memb(r, t, wob, 1); c.fill(); c.strokeStyle = `rgba(255,120,110,${0.25 + 0.5 * bt})`; c.lineWidth = this.lk * 2; this.memb(r, t, wob, 1); c.stroke(); }
    this.lobes = false;
    c.restore();
  }
  /** Round 41 (Collins: the shell was "a separate circle off-centre from the body ... a misplaced sticker"): a foram's chambered test built ON
   *  your membrane. Its chambers follow your soft outline round your back and sides, shingled one over the next, open at the front where you
   *  feed; ivory glass pitted with pores, lit on the outside. II: the chambers grow as they go round, as a foram's do. III: glass needles with
   *  threads streaming along them. */
  test(r: number, t: number, wob: number, L: number) {
    const c = this.c, a0 = 0.72, span = TAU - 2 * a0, n = L > 1 ? 11 : 9, M = 132, R = (a: number) => this.rad(a, r, t, wob);
    // How thick the test is at u (0 to 1 round it): each chamber swells in the middle; at II they grow as they go round; the ends taper to the mouth.
    const thick = (u: number) => { const end = min(1, u * 9, (1 - u) * 9) ** 0.5; return r * (L > 1 ? 0.15 : 0.12) * end; }; /* round 47: a cell wall, even all round (it was a foram's chambers) */
    const pt = (u: number, k: number) => { const aa = a0 + span * u, q = R(aa) + k; return [cos(aa) * q, sin(aa) * q]; };
    // The band: from the membrane a little inside to the scalloped outer wall, one shape.
    c.beginPath(); for (let i = 0; i <= M; i++) { const u = i / M, [x, y] = pt(u, thick(u) * 0.85); i ? c.lineTo(x, y) : c.moveTo(x, y); } for (let i = M; i >= 0; i--) { const u = i / M, [x, y] = pt(u, -thick(u) * 0.75); c.lineTo(x, y); } c.closePath();
    const gr = c.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.25); gr.addColorStop(0, 'rgba(120,84,40,.75)'); gr.addColorStop(0.45, 'rgba(226,196,140,.72)'); gr.addColorStop(0.75, 'rgba(250,238,208,.8)'); gr.addColorStop(1, 'rgba(255,250,235,.85)');
    c.save(); c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 5; c.fillStyle = gr; c.fill(); c.restore(); c.strokeStyle = 'rgba(96,64,28,.7)'; c.lineWidth = this.lk * (0.9); c.stroke();
    // The sutures between chambers, curved like a foram's, and the pores.
    c.strokeStyle = 'rgba(100,66,30,.35)'; c.lineWidth = this.lk * (0.8); if (L > 1) for (let i = 1; i < n; i++) { /* round 47: a thicker wall shows its layers */ const u = i / n, th = thick(u), [x0, y0] = pt(u - 0.012, -th * 0.75), [x1, y1] = pt(u + 0.01, th * 0.85), [xm, ym] = pt(u + 0.018, 0); c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(xm, ym, x1, y1); c.stroke(); }
    c.fillStyle = 'rgba(96,62,28,.45)'; for (let i = 0; i < n * 8; i++) { const u = (i + 0.5) / (n * 8), th = thick(u), [x, y] = pt(u, th * (((i * 5) % 7) / 7 * 1.2 - 0.55)); c.beginPath(); c.arc(x, y, max(0.5, r * 0.012), 0, TAU); c.fill(); }
    // Glassy sheen along the outer wall of each chamber.
    c.strokeStyle = 'rgba(255,253,242,.85)'; c.lineWidth = this.lk * (1.2); c.lineCap = 'round'; for (let i = 0; i < n; i++) { c.beginPath(); for (let j = 0; j <= 6; j++) { const u = (i + 0.2 + 0.6 * j / 6) / n, [x, y] = pt(u, thick(u) * 0.55); j ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } c.lineCap = 'butt';
    if (L > 2) { c.lineCap = 'round'; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, aa = a0 + span * u, q0 = R(aa) + thick(u) * 0.8, q1 = q0 + r * 0.7; c.strokeStyle = 'rgba(250,240,210,.8)'; c.lineWidth = this.lk * (1.3); c.beginPath(); c.moveTo(cos(aa) * q0, sin(aa) * q0); c.lineTo(cos(aa) * q1, sin(aa) * q1); c.stroke();
      c.fillStyle = 'rgba(210,245,225,.6)'; for (let k = 0; k < 3; k++) { const f = ((t * 0.35 + k / 3 + i * 0.13) % 1), q = q0 + (q1 - q0) * f; c.beginPath(); c.arc(cos(aa) * q, sin(aa) * q, 1.3, 0, TAU); c.fill(); } } c.lineCap = 'butt'; }
  }
  hud(d: Deep, dt: number) {
    if (KIDS && d.stage === 1) { this.kidHud(d, dt); return; }
    const { c, cv } = this, W = cv.width, H = cv.height, u = H / 900, S = STAGES[d.stage], me = d.me; c.save(); c.textAlign = 'center'; c.fillStyle = '#e8dcc0'; c.font = `600 ${26 * u}px Georgia, serif`; c.fillText(`${S.title}`, W / 2, 46 * u); c.font = `${15 * u}px Georgia, serif`; c.fillStyle = 'rgba(232,220,192,.7)'; const o = ORIGINS.find((x) => x.key === d.origin); c.fillText(`${S.ma.toLocaleString('en')} million years ago \u00b7 ${!d.stage && o ? o.name + ', one idea of how it began' : S.where}`, W / 2, 70 * u);
    const by = 86 * u;
    if (d.stage === 0) { this.purpleCount(d, W / 2, by + 8 * u, u); c.font = `${15 * u}px Georgia, serif`; c.fillStyle = '#e8dcc0'; c.textAlign = 'center'; c.fillText(d.ending > 0 ? 'The third one is still alive inside you' : `Purple bacteria eaten: ${d.purples} of ${PURPLES}`, W / 2, by + 42 * u); }
    else { const bw = 360 * u, bx = W / 2 - bw / 2; c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(bx, by, bw, 10 * u); c.fillStyle = d.open ? '#e6c8ff' : '#9ff0ff'; c.fillRect(bx, by, bw * (d.open ? 1 : min(1, me.got / d.need)), 10 * u);
    c.font = `${14 * u}px Georgia, serif`; c.fillStyle = '#e8dcc0'; c.fillText(d.open ? 'Ready: find a cell of your own kind' : `Grow to divide: ${d.div + 1} of ${d.divs}${d.fresh.length ? ` · ${d.fresh.length} new part${d.fresh.length > 1 ? 's' : ''} to fit` : ''}`, W / 2, by + 30 * u); this.genes(d, u); }
    // Life and breath, low left.
    c.textAlign = 'left'; for (let i = 0; i < me.max; i++) { c.fillStyle = i < me.hp ? '#ff8a7a' : 'rgba(255,255,255,.15)'; c.beginPath(); c.arc(40 * u + i * 22 * u, H - 60 * u, 7 * u, 0, TAU); c.fill(); } c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(32 * u, H - 40 * u, 160 * u, 6 * u); c.fillStyle = '#bfeaff'; c.fillRect(32 * u, H - 40 * u, 160 * u * me.breath, 6 * u);
    // What you have, low right.
    c.textAlign = 'right'; c.font = `${14 * u}px Georgia, serif`; const names = [...d.has].map((k) => [...INVENT[0], ...INVENT[1]].find((i) => i.key === k)!.name + ['', '', ' II', ' III'][d.lv(k)]), inner = d.guests.length ? [`Inside: ${d.guests.map((g) => ({ mito: 'mitochondrion', chloro: 'chloroplast', spiro: 'spirochete' })[g]).join(', ')}`] : []; [...names, ...inner].forEach((n, i, a) => { c.fillStyle = 'rgba(232,220,192,.75)'; c.fillText(n, W - 30 * u, H - 34 * u - (a.length - 1 - i) * 20 * u); });
    // One line of what to do, and news.
    /* Round 42 (Collins: text "sat on the play ... the long help line at the bottom never went away"): the help line shows for the first 30 s
     * of a stage, and again only when it says something new (a big hunter's first approach, the first time you are full, the way out
     * opening, a parasite stuck to you), then fades. */
    if (this.pst2 !== d.stage || this.tipD !== d) { if (this.tipD !== d) this.seen.clear(); this.tipD = d; this.pst2 = d.stage; this.tipT = 30; this.tipS = ''; } if (d.open && !this.wasOpen) { this.tipT = max(this.tipT, 12); this.tipS = ''; } this.wasOpen = d.open;
    const stuck = d.stage === 0 && d.things.some((q) => q.stuck); this.tipT -= dt; if (this.tipT <= 0) this.tipS = ''; this.tipA += ((this.tipT > 0 || stuck ? 1 : 0) - this.tipA) * min(1, dt * 2.5);
    if (this.tipA > 0.01) { c.textAlign = 'center'; c.font = `${16 * u}px Georgia, serif`; c.fillStyle = `rgba(232,220,192,${0.8 * this.tipA})`; c.fillText(stuck || !this.tipS ? this.tip(d) : this.tipS, W / 2, H - 34 * u); }
    this.popUp(d, dt, u);
    /* the news lines sit under the title and its bar, small, clear of the cell in the middle */ if (this.sayT > 0) { /* round 55: big enough for a 7-year-old on a tablet to read, on a dark plate, wrapped to two lines */ this.sayT -= dt; c.globalAlpha = min(1, this.sayT); const fs = (KIDS ? 46 : 38) * u, mw = W * 0.8; c.font = `700 ${fs}px Georgia, serif`; c.textAlign = 'center'; const lines: string[] = []; let ln = ''; for (const w of this.say.split(' ')) { const tr = ln ? ln + ' ' + w : w; if (ln && c.measureText(tr).width > mw) { lines.push(ln); ln = w; } else ln = tr; } if (ln) lines.push(ln); const lh = fs * 1.2, y0 = by + (d.stage ? 64 : 72) * u + fs * 0.55, bw = min(W * 0.9, max(...lines.map((l) => c.measureText(l).width)) + fs * 1.4), bh = lh * lines.length + fs * 0.45; c.fillStyle = 'rgba(4,16,20,.66)'; c.beginPath(); c.roundRect(W / 2 - bw / 2, y0 - fs * 1.02, bw, bh, fs * 0.45); c.fill(); c.fillStyle = '#fff4d8'; c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 6 * u; lines.forEach((l, i) => c.fillText(l, W / 2, y0 + i * lh)); c.shadowBlur = 0; c.globalAlpha = 1; }
    c.restore();
  }
  /** Round 47 (Collins: "When the cell first appears, what does a 5-year-old see that makes him stay? ... a visible goal"): the children's
   *  screen has no words. At the top, the goal in three pictures: your cell filling up with what you eat, the same cell with its nucleus
   *  copied (two inside), and two cells; each bite sends sparks flying up into the picture you are filling. Under them, a small cell for
   *  each of the four divisions, lit as you make them. Low left, your life. Until the child first puts a finger on the glass (and again
   *  after 9 s with none), a ghost finger presses on the cell and drags it to the nearest food. */
  kidHud(d: Deep, dt: number) {
    const { c, cv } = this, W = cv.width, H = cv.height, u = H / 900, me = d.me, t = this.vt, f = min(1, me.got / d.need), f1 = min(1, f / COPY_AT), f2 = d.copy ? max(0, (f - COPY_AT) / (1 - COPY_AT)) : 0;
    const R = 40 * u, gap = 150 * u, y0 = 74 * u, xs = [W / 2 - gap, W / 2, W / 2 + gap], on = [1, d.copy ? 1 : 0.35, d.open || f2 > 0.98 ? 1 : 0.35];
    c.save();
    // The panel.
    c.fillStyle = 'rgba(2,16,20,.55)'; c.beginPath(); c.roundRect(W / 2 - gap - R * 1.9, y0 - R * 1.55, gap * 2 + R * 3.8, R * 3.1 + 26 * u, 26 * u); c.fill();
    const cell = (x: number, y: number, rr: number, a: number, fillK: number, nuc: number, pulse: number) => {
      c.save(); c.translate(x, y); c.globalAlpha = a; const g = c.createRadialGradient(-rr * 0.3, -rr * 0.35, rr * 0.1, 0, 0, rr); g.addColorStop(0, 'rgba(200,250,245,.55)'); g.addColorStop(1, 'rgba(90,170,190,.45)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, rr, 0, TAU); c.fill();
      if (fillK > 0) { c.save(); c.beginPath(); c.arc(0, 0, rr * 0.94, 0, TAU); c.clip(); const lv = rr - 2 * rr * fillK, wv = rr * 0.06 * sin(t * 4); c.fillStyle = 'rgba(255,206,96,.78)'; c.beginPath(); c.moveTo(-rr, lv); c.quadraticCurveTo(-rr * 0.5, lv - wv, 0, lv); c.quadraticCurveTo(rr * 0.5, lv + wv, rr, lv); c.lineTo(rr, rr); c.lineTo(-rr, rr); c.fill(); c.restore(); }
      for (let i = 0; i < nuc; i++) { const nx = nuc > 1 ? (i ? 1 : -1) * rr * 0.36 : 0, ng = c.createRadialGradient(nx - rr * 0.08, -rr * 0.08, 0, nx, 0, rr * 0.32); ng.addColorStop(0, '#cfc2ff'); ng.addColorStop(1, '#6f5cc0'); c.fillStyle = ng; c.beginPath(); c.arc(nx, 0, rr * (nuc > 1 ? 0.25 : 0.3), 0, TAU); c.fill(); }
      c.strokeStyle = `rgba(235,255,255,${0.75 + 0.25 * pulse})`; c.lineWidth = (2.5 + 3 * pulse) * u; c.beginPath(); c.arc(0, 0, rr, 0, TAU); c.stroke();
      if (pulse > 0.02) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * 0.5 * pulse; c.fillStyle = '#fff0b8'; c.beginPath(); c.arc(0, 0, rr * (1.1 + 0.3 * (1 - pulse)), 0, TAU); c.fill(); }
      c.restore(); };
    for (let i = 0; i < 3; i++) this.gp[i] = max(0, this.gp[i] - dt * 2.2);
    const now = d.copy ? (d.open ? 2 : 1) : 0, beat = 0.5 + 0.5 * sin(t * 4);
    // The arrows between them.
    for (let i = 0; i < 2; i++) { const xa = xs[i] + R * 1.25, xb = xs[i + 1] - R * 1.25, lit = now > i; c.strokeStyle = lit ? 'rgba(255,230,150,.95)' : 'rgba(232,220,192,.35)'; c.lineWidth = 4 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(xa, y0); c.lineTo(xb, y0); c.moveTo(xb - 10 * u, y0 - 9 * u); c.lineTo(xb, y0); c.lineTo(xb - 10 * u, y0 + 9 * u); c.stroke(); }
    cell(xs[0], y0, R * (1 + 0.04 * this.gp[0]), on[0], d.copy ? 1 : f1, 1, max(this.gp[0], now === 0 ? 0.15 * beat : 0));
    cell(xs[1], y0, R, on[1], f2, 2, max(this.gp[1], now === 1 ? 0.15 * beat : 0));
    { const a = on[2], pulse = max(this.gp[2], f2 > 0.8 ? 0.4 * beat : 0); cell(xs[2] - R * 0.52, y0, R * 0.62, a, 0, 1, pulse); cell(xs[2] + R * 0.52, y0, R * 0.62, a, 0, 1, pulse); }
    // The four divisions.
    for (let i = 0; i < d.divs; i++) { const x = W / 2 + (i - (d.divs - 1) / 2) * 30 * u, y = y0 + R * 1.55 + 4 * u, lit = i < d.div; c.fillStyle = lit ? '#9ff0ff' : 'rgba(232,220,192,.22)'; c.beginPath(); c.arc(x, y, 8 * u, 0, TAU); c.fill(); if (lit) { c.strokeStyle = '#e8fffb'; c.lineWidth = 1.5 * u; c.stroke(); } }
    // The sparks: from where the meal was, in an arc up into the picture being filled.
    for (const p of this.sparks) { p.t += this.still ? 0 : dt; if (p.t < 0) continue; const k = min(1, p.t / 0.7), e = k * k * (3 - 2 * k), tx = xs[p.to], ty = y0, mx = (p.x + tx) / 2 + (p.x < tx ? -60 : 60) * u, my = min(p.y, ty) - 80 * u, x = (1 - e) * (1 - e) * p.x + 2 * (1 - e) * e * mx + e * e * tx, y = (1 - e) * (1 - e) * p.y + 2 * (1 - e) * e * my + e * e * ty;
      c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,220,120,${0.9 * (1 - 0.5 * k)})`; c.beginPath(); c.arc(x, y, (7 - 3 * k) * u, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,250,220,.9)'; c.beginPath(); c.arc(x, y, 3 * u, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over';
      if (k >= 1) this.gp[p.to] = 1; }
    this.sparks = this.sparks.filter((p) => p.t < 0.7);
    // Life, low left.
    for (let i = 0; i < me.max; i++) { c.fillStyle = i < me.hp ? '#ff8a7a' : 'rgba(255,255,255,.15)'; c.beginPath(); c.arc(40 * u + i * 26 * u, H - 50 * u, 9 * u, 0, TAU); c.fill(); }
    this.popUp(d, dt, u);
    c.restore();
    this.ghost(d, dt);
  }
  /** Round 47: what lies between you and the eyepiece: now and then a giant above the focus slides across, a soft glow, and the round
   *  field of the microscope, dark past its edge, with a faint coloured fringe at the rim, as an eyepiece shows. */
  lensField(d: Deep, W: number, H: number, t: number) {
    const c = this.c, u = H / 900, P = this.cam, Z = this.z;
    c.save(); c.globalCompositeOperation = 'lighter'; for (const f of ghosts) { if (f.p < 1) continue; const B = this.blurred(f.k, f.b); if (!B) continue; const S = f.s * u * 1.6, hd = f.a + t * f.turn, span = W + S * 6, x = wrapv(f.x + cos(hd) * f.sp * u * t * 2.2 - P.x * Z * f.p, span) - S * 3, y = wrapv(f.y + sin(hd) * f.sp * u * t * 2.2 - P.y * Z * f.p, H + S * 2) - S; if (x < -S || x > W + S) continue; c.globalAlpha = f.al; c.translate(x, y); c.rotate(hd); c.drawImage(B, -S / 2, -S / 2, S, S); c.setTransform(1, 0, 0, 1, 0, 0); } c.restore();
    /* the eyepiece edge, made once per screen size as a quarter-size picture and stretched over the screen (round 47 frame rate) */ if (!this.fieldG || this.fieldW !== W || this.fieldH !== H) { this.fieldW = W; this.fieldH = H; const q = 4, w = Math.ceil(W / q), h = Math.ceil(H / q), v = document.createElement('canvas'); v.width = w; v.height = h; const x = v.getContext('2d')!, D = hypot(w, h), R0 = D * 0.36, R1 = D * 0.56, g = x.createRadialGradient(w / 2, h / 2, R0, w / 2, h / 2, R1); g.addColorStop(0, 'rgba(0,6,9,0)'); g.addColorStop(0.55, 'rgba(0,6,9,.32)'); g.addColorStop(1, 'rgba(0,4,6,.82)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.lineWidth = 7 * u / q; x.strokeStyle = 'rgba(90,170,255,.07)'; x.beginPath(); x.arc(w / 2, h / 2, D * 0.43, 0, TAU); x.stroke(); x.strokeStyle = 'rgba(255,170,90,.05)'; x.beginPath(); x.arc(w / 2, h / 2, D * 0.43 + 6 * u / q, 0, TAU); x.stroke();
      this.fieldG = v; if (typeof createImageBitmap === 'function') createImageBitmap(v).then((bm) => { if (this.fieldW === W && this.fieldH === H) this.fieldG = bm; }, () => { /* keep the canvas */ }); }
    c.drawImage(this.fieldG, 0, 0, W, H);
  }
  fieldG: HTMLCanvasElement | ImageBitmap | null = null; fieldW = 0; fieldH = 0;
  /** Round 47: the ghost finger (see kidHud). */
  ghost(d: Deep, dt: number) {
    const idle = !DeepView.down && (DeepView.touched ? performance.now() - DeepView.upAt > 9000 : d.time > 0.6), want = idle && !(d.dying > 0) && !this.split ? 1 : 0;
    this.fing += (want - this.fing) * min(1, dt * (want ? 2.5 : 8)); if (this.fing < 0.02) return;
    const { c, cv } = this, W = cv.width, H = cv.height, u = H / 900, me = d.me; let best: Thing | null = null, bd = 1e9;
    for (const q of d.things) { if (q.hp <= 0 || q.stuck || q.r > me.r * d.gulp || !['alga', 'bact', 'blue', 'purple', 'spiro'].includes(q.k)) continue; const dd = hypot(q.x - me.x, q.y - me.y) - (q.lure !== undefined ? 60 : 0); if (dd > me.r * 1.6 && dd < bd) { bd = dd; best = q; } }
    if (!best) return; const sx = W / 2 + (me.x - this.cam.x) * this.z, sy = H / 2 + (me.y - this.cam.y) * this.z, ex = W / 2 + (best.x - this.cam.x) * this.z, ey = H / 2 + (best.y - this.cam.y) * this.z;
    const P = 1.7, k = (this.vt % P) / P, press = sm(k / 0.15) * (1 - sm((k - 0.85) / 0.15)), go = sm((k - 0.15) / 0.65), x = sx + (ex - sx) * go * 0.9, y = sy + (ey - sy) * go * 0.9, A = this.fing * press;
    c.save(); c.globalAlpha = A;
    // the path it shows, dotted
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3 * u; c.setLineDash([2 * u, 12 * u]); c.lineCap = 'round'; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + (ex - sx) * 0.9, sy + (ey - sy) * 0.9); c.stroke(); c.setLineDash([]);
    // the press ring
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 3 * u; c.beginPath(); c.arc(x, y, (26 + 14 * (1 - press)) * u, 0, TAU); c.stroke();
    // the finger: a soft white tip and the finger behind it, coming from the lower right
    c.translate(x, y); c.rotate(-0.6); c.fillStyle = 'rgba(255,250,240,.82)'; c.beginPath(); c.roundRect(-15 * u, 0, 30 * u, 120 * u, 15 * u); c.fill(); c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.ellipse(0, 12 * u, 9 * u, 7 * u, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(60,90,100,.5)'; c.lineWidth = 2 * u; c.beginPath(); c.roundRect(-15 * u, 0, 30 * u, 120 * u, 15 * u); c.stroke();
    c.restore();
  }
  /** Round 47 (Collins: "Where's the learning? ... build the first piece of it into the play. It shouldn't be a text box"): your nucleus grows
   *  as you eat, glows as it copies what it holds, and at COPY_AT of the way to a division it stretches and pinches in two (Deep.copy): two
   *  nuclei sit inside you, fore and aft, until you split and one goes into each half. The goal at the top shows the same three steps. */
  nuclei(d: Deep, r: number, nX: number, nY: number, t: number) {
    const c = this.c, fill = d.stage === 1 ? min(1, d.me.got / (d.need * COPY_AT)) : 0, k = this.cpT < 0 ? -1 : min(1, this.cpT / 1.1);
    if (k < 0) { const sz = r * 0.7 * (0.9 + 0.2 * fill); c.save(); c.translate(nX, nY); c.rotate(t * 0.1);
      /* copying: a glow that swells as it fills */ if (fill > 0.35) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.35 * (fill - 0.35) / 0.65 * (0.75 + 0.25 * sin(t * 5)); this.spr('cl_nucleus', sz * 1.12); c.restore(); }
      this.spr('cl_nucleus', sz); c.restore(); return; }
    const e = 1 - (1 - k) ** 3, sep = r * 0.3 * e, sz = r * 0.7 * (1.1 - 0.36 * e);
    // The neck between them while they part, thinning to nothing; a spark where it snaps.
    if (k < 0.7) { const th = sz * 0.36 * (1 - k / 0.7); c.save(); c.translate(nX, nY); c.fillStyle = 'rgba(178,150,236,.85)'; c.beginPath(); c.ellipse(0, 0, sep + sz * 0.15, th, 0, 0, TAU); c.fill(); c.restore(); }
    else if (k < 0.95) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - (k - 0.7) / 0.25; c.fillStyle = '#efe0ff'; c.beginPath(); c.arc(nX, nY, r * 0.1 * (1 + (k - 0.7) * 3), 0, TAU); c.fill(); c.restore(); }
    for (const sd of [-1, 1]) { c.save(); c.translate(nX + sd * sep, nY); c.rotate(t * 0.1 + sd); c.scale(1 + 0.12 * (1 - e) , 1 - 0.1 * (1 - e)); this.spr('cl_nucleus', sz); c.restore(); }
  }
  /** First life's goal, seen: three purple bacteria (round 41: it was ten), lit as they are eaten. */
  purpleCount(d: Deep, x: number, y: number, u: number) { const c = this.c, gap = 30 * u; for (let i = 0; i < PURPLES; i++) { const on = i < d.purples || d.ending > 0, last = i === PURPLES - 1; c.save(); c.translate(x + (i - (PURPLES - 1) / 2) * gap, y); c.scale(u, u); if (on) { c.shadowColor = '#d9a8ff'; c.shadowBlur = last && d.ending > 0 ? 20 : 8; } c.globalAlpha = on ? 1 : 0.28; this.mito(9, d.time + i, on ? 1 : 0.4); c.restore(); } }
  /** Round 39: what you eat decides what you can grow. Each kind of cell with genes to give, low left: its picture, how many more to eat, and the part it gives next. */

  /** Round 45: gulp: which way the last swallow was (relative to where you face) and its seconds left; lobes: false feet bulge the membrane;
   *  trs: spring threads firing. */
  gA = 0; gT = 0; lobes = false; trs: { x: number; y: number; a: number; t: number }[] = [];
  /** Round 45 (Collins: "the cell itself should be the best-looking thing in the sea ... real membrane light"): the surface's rippling light
   *  playing through you, a band of light caught just inside the membrane, and the gulp: a ring drawn in from the side you ate on. */
  light(d: Deep, r: number, edge: (k: number) => void) {
    if (this.still) return; const c = this.c, me = d.me, t = d.time;
    c.save(); edge(1); c.clip(); c.globalCompositeOperation = 'lighter';
    const C = this.caustics(); if (C) { c.globalAlpha = 0.22; C.setTransform(new DOMMatrix([0.42, 0, 0, 0.42, -me.x * 0.3 + t * 9, -me.y * 0.3 + t * 5])); c.fillStyle = C; c.fillRect(-r * 1.5, -r * 1.5, r * 3, r * 3); c.globalAlpha = 1; }
    const g = c.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.06); g.addColorStop(0, 'rgba(150,255,240,0)'); g.addColorStop(0.72, 'rgba(150,255,240,.14)'); g.addColorStop(1, 'rgba(215,255,250,.46)'); c.fillStyle = g; c.fillRect(-r * 1.5, -r * 1.5, r * 3, r * 3);
    if (this.gT > 0) { const k = 1 - this.gT / 0.4, a = this.gA, q = r * 0.9 * (1 - 0.65 * k); c.strokeStyle = `rgba(230,255,250,${0.8 * (1 - k)})`; c.lineWidth = r * 0.09 * (1 - k) + 1; c.beginPath(); c.arc(cos(a) * q, sin(a) * q, r * (0.36 - 0.22 * k), 0, TAU); c.stroke(); }
    c.restore();
  }
  /** Round 45 (Collins: "a death that reads clearly"): the world holds still (Deep.dying) while your cell swells red, trembles, and tears: a
   *  flash, the membrane flung out in twelve pieces, the insides spilling, the nucleus drifting out and going dark. */
  burstMe(d: Deep, r: number) {
    const c = this.c, k = 1 - d.dying / DIE, t = d.time, sw = sm(k / 0.2), open = max(0, (k - 0.2) / 0.8), e = 1 - (1 - open) ** 3;
    if (open <= 0) { const s = 1 + 0.2 * sw, tr = sin(k * 140) * r * 0.035 * sw; c.save(); c.translate(tr, -tr); c.scale(s, s); this.memb(r, t, 0.09, 1); c.save(); c.clip(); if (pic('cl_me')) this.spr('cl_me', r * 2.2); c.fillStyle = `rgba(255,70,60,${0.25 + 0.4 * sw})`; c.fillRect(-r * 1.5, -r * 1.5, r * 3, r * 3); c.restore(); this.memb(r, t, 0.09, 1); c.strokeStyle = 'rgba(255,235,225,.95)'; c.lineWidth = this.lk * 3; c.stroke(); c.restore(); return; }
    c.save(); c.globalCompositeOperation = 'lighter'; const fl = max(0, 1 - open * 4); if (fl > 0) { const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 2.6); g.addColorStop(0, `rgba(255,240,220,${0.9 * fl})`); g.addColorStop(1, 'rgba(255,120,90,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 2.6, 0, TAU); c.fill(); }
    c.strokeStyle = `rgba(255,200,180,${0.8 * (1 - open)})`; c.lineWidth = r * 0.08 * (1 - open) + 1; c.beginPath(); c.arc(0, 0, r * (1.1 + 2.4 * e), 0, TAU); c.stroke(); c.restore();
    const n = 12; c.lineCap = 'round'; for (let i = 0; i < n; i++) { const a0 = i / n * TAU + 0.1 * sin(i * 3.1), a1 = a0 + TAU / n * 0.8, am = (a0 + a1) / 2, fly = r * (0.15 + (1.4 + 0.6 * frac(i * 0.618)) * e); c.save(); c.translate(cos(am) * fly, sin(am) * fly); c.rotate((frac(i * 0.37) - 0.5) * 2.6 * e); c.globalAlpha = 1 - open ** 1.5; c.strokeStyle = 'rgba(225,252,255,.95)'; c.lineWidth = this.lk * (3 - 1.4 * e); c.beginPath(); c.arc(-cos(am) * r, -sin(am) * r, r * (1 - 0.25 * e), a0, a1); c.stroke(); c.restore(); } c.lineCap = 'butt';
    for (let i = 0; i < 46; i++) { const a = i * 2.39996 + 0.3 * sin(i), sp = 0.4 + frac(i * 0.7548), q = r * (0.2 + 0.5 * frac(i * 0.33)) + r * 2.6 * sp * e, gr = r * (0.025 + 0.035 * frac(i * 0.21)); c.globalAlpha = (1 - open) ** 0.8; c.fillStyle = i % 4 === 0 ? 'rgba(255,214,120,.9)' : i % 4 === 1 ? 'rgba(150,235,140,.85)' : 'rgba(200,245,240,.8)'; c.beginPath(); c.arc(cos(a) * q, sin(a) * q, gr, 0, TAU); c.fill(); }
    if (pic('cl_nucleus')) { c.globalAlpha = 1 - open; c.save(); c.translate(-r * 0.12 + r * 0.6 * e, r * 0.3 * e); c.rotate(e * 1.4); this.spr('cl_nucleus', r * 0.7 * (1 - 0.3 * e)); c.restore(); }
    c.globalAlpha = 1;
  }
  /** Round 45: a sense of taste: an arrow at the edge of the screen toward the nearest cell of each kind whose genes you still need, with
   *  that cell drawn in it; at level 3, how far. */
  taste(d: Deep) {
    const { c, cv } = this, W = cv.width, H = cv.height, me = d.me, Z = this.z, t = d.time, u = H / 900, L = d.lv('taste'), far = L > 1 ? 1700 : 1000, m = 60 * u;
    for (const k of Object.keys(SOURCE) as Kind[]) { if (!d.next(k)) continue; let best: Thing | null = null, bd = far; for (const q of d.things) if (q.k === k && q.hp > 0 && !(k === 'didi' && q.r > 20) && !(k === 'amoeba' && q.r > me.r * 0.95)) { const dd = hypot(q.x - me.x, q.y - me.y); if (dd < bd) { bd = dd; best = q; } } if (!best) continue;
      const sx = (best.x - this.cam.x) * Z, sy = (best.y - this.cam.y) * Z; if (abs(sx) < W / 2 - m && abs(sy) < H / 2 - m) continue;
      const f = min((W / 2 - m) / max(1, abs(sx)), (H / 2 - m) / max(1, abs(sy))), ex = W / 2 + sx * f, ey = cl(H / 2 + sy * f, 150 * u, H - 90 * u), a = Math.atan2(sy, sx);
      c.save(); c.translate(ex, ey); c.globalAlpha = 0.8 + 0.2 * sin(t * 3 + best.id); c.fillStyle = 'rgba(8,30,12,.65)'; c.beginPath(); c.arc(0, 0, 26 * u, 0, TAU); c.fill(); c.strokeStyle = '#c8ff78'; c.lineWidth = 2.5 * u; c.stroke();
      c.save(); c.rotate(a); c.fillStyle = '#c8ff78'; c.beginPath(); c.moveTo(40 * u, 0); c.lineTo(28 * u, -9 * u); c.lineTo(28 * u, 9 * u); c.closePath(); c.fill(); c.restore();
      c.save(); c.scale(u * 1.3, u * 1.3); if (k === 'amoeba') this.amoebaMark(9, t, true); else this.thing({ ...best, x: 0, y: 0, a: 0, r: k === 'didi' ? 11 : 9, stuck: false }, d); c.restore();
      if (L > 2) { c.font = `${12 * u}px Georgia, serif`; c.textAlign = 'center'; c.fillStyle = '#e8ffd0'; c.fillText(`${max(1, Math.round(bd / (me.r * 2)))} of you away`, 0, 44 * u); }
      c.restore(); }
  }
  /** Round 45: background frames painted, and whether this frame reuses the last. */ private bgN = 0; private bgKeep = false;
  private gCv: HTMLCanvasElement | null = null; private gKey = '';
  /** Round 45: the half-resolution background on the tablet (?kids): its canvas, and the scale the background is drawn at (1 or 0.5). */
  private bgCv: HTMLCanvasElement | null = null; bs = 1; private hb: boolean | null = null;
  halfBg() { if (this.hb === null) this.hb = typeof document !== 'undefined' && document.documentElement.classList.contains('kids'); return this.hb; }
  /** Round 45: the panel is drawn into its own canvas and only redrawn when what it says changes (it cost a ninth of the tablet's frame). */
  genes(d: Deep, u: number) {
    const ks = Object.keys(SOURCE) as Kind[], H = this.cv.height, x0 = 30 * u, row = 44 * u, y0 = H - 110 * u - ks.length * row, ox = x0 - 14 * u, oy = y0 - 36 * u, w = 334 * u, h = ks.length * row + 48 * u;
    const key = [u, H, ...ks.map((k) => { const n = d.next(k); return n ? `${n.left}.${n.k}.${n.lv}.${n.got}.${n.of}` : '-'; })].join('|');
    if (key !== this.gKey || !this.gCv) { const v = this.gCv ?? document.createElement('canvas'); v.width = Math.ceil(w); v.height = Math.ceil(h); const x = v.getContext('2d')!, keep = this.c; (this as unknown as { c: C2 }).c = x; x.translate(-ox, -oy); try { this.genesDraw(d, u); } finally { (this as unknown as { c: C2 }).c = keep; } this.gCv = v; this.gKey = key; }
    this.c.drawImage(this.gCv, ox, oy);
  }
  genesDraw(d: Deep, u: number) {
    const c = this.c, H = this.cv.height, ks = Object.keys(SOURCE) as Kind[], x0 = 30 * u, row = 44 * u, y0 = H - 110 * u - ks.length * row; c.save(); c.textAlign = 'left';
    c.fillStyle = 'rgba(2,12,16,.55)'; c.beginPath(); c.roundRect(x0 - 12 * u, y0 - 34 * u, 330 * u, ks.length * row + 44 * u, 10 * u); c.fill(); c.font = `600 ${14 * u}px Georgia, serif`; c.fillStyle = '#ffe9a8'; c.fillText('Eat these to take their genes', x0, y0 - 12 * u);
    ks.forEach((k, i) => { const s = SOURCE[k]!, n = d.next(k), y = y0 + i * row + row / 2; c.save(); c.translate(x0 + 16 * u, y); c.scale(u * 1.1, u * 1.1); if (k === 'amoeba') this.amoebaMark(9, d.time, true); else this.thing({ id: 3 + i, k, x: 0, y: 0, vx: 0, vy: 0, a: 0, r: k === 'didi' ? 11 : 9, hp: 1, t: 0, got: 0, stuck: false, c: 0 }, d); c.restore();
      c.font = `${14 * u}px Georgia, serif`; c.fillStyle = '#e8dcc0'; c.fillText(s.name, x0 + 40 * u, y - 4 * u); c.font = `${12 * u}px Georgia, serif`; c.fillStyle = n ? '#9ff0ff' : 'rgba(232,220,192,.5)'; c.fillText(n ? `${n.left} more: ${partName(n.k, n.lv)}` : 'All its genes are yours', x0 + 40 * u, y + 12 * u);
      if (n) for (let j = 0; j < n.of; j++) { c.fillStyle = j < n.got ? '#ffe680' : 'rgba(255,255,255,.18)'; c.beginPath(); c.arc(x0 + 268 * u + j * 13 * u, y, 4.5 * u, 0, TAU); c.fill(); } });
    c.restore();
  }
  /** Round 39: the moment a part's genes are taken. A card drops in at the top: the part drawn on a cell, what it is, and why you got it. */
  popUp(d: Deep, dt: number, u: number) {
    /* Round 42 (Collins: the card was "drawn over the cell itself"): it slides in at the top right, out of the middle of the play. */
    const p = this.pops[0]; if (!p) return; p.t += dt; const L = 4.6; if (p.t > L) { this.pops.shift(); return; } const c = this.c, W = this.cv.width, k = min(1, p.t / 0.35, (L - p.t) / 0.4), w = 470 * u, h = 112 * u, tx0 = h + 2 * u, x = W - w - 28 * u + (1 - k) * 80 * u, y = 24 * u, s = SOURCE[p.from]!;
    c.save(); c.font = `${13 * u}px Georgia, serif`; const body = `You ate ${p.n} ${s.many}, and kept their genes for ${p.lv > 1 ? 'better ' : ''}${s.what[p.part]}.`, lines: string[] = []; let cur = ''; for (const wd of body.split(' ')) { const tr = cur ? cur + ' ' + wd : wd; if (c.measureText(tr).width > w - tx0 - 14 * u && cur) { lines.push(cur); cur = wd; } else cur = tr; } if (cur) lines.push(cur); const hh = max(h, 72 * u + lines.length * 17 * u + 22 * u);
    c.globalAlpha = max(0, k); c.fillStyle = 'rgba(8,34,40,.94)'; c.strokeStyle = '#ffe680'; c.lineWidth = 2 * u; c.beginPath(); c.roundRect(x, y, w, hh, 12 * u); c.fill(); c.stroke();
    c.save(); c.beginPath(); c.roundRect(x + 8 * u, y + 8 * u, h - 16 * u, h - 16 * u, 8 * u); c.clip(); c.fillStyle = '#0d3a42'; c.fillRect(x, y, h, h); this.mini(d, new Set([p.part]), { [p.part]: p.lv }, x + h / 2, y + h / 2, 34 * u * (1 + 0.06 * sin(p.t * 6))); c.restore();
    c.textAlign = 'left'; c.fillStyle = '#ffe680'; c.font = `600 ${12 * u}px Georgia, serif`; c.fillText(p.lv > 1 ? 'A BETTER PART' : 'A NEW PART', x + tx0, y + 26 * u); c.fillStyle = '#fff4d8'; c.font = `600 ${20 * u}px Georgia, serif`; c.fillText(partName(p.part, p.lv), x + tx0, y + 52 * u);
    c.fillStyle = '#e8dcc0'; c.font = `${13 * u}px Georgia, serif`; lines.forEach((l, i) => c.fillText(l, x + tx0, y + 76 * u + i * 17 * u)); c.fillStyle = '#9ff0ff'; c.fillText('Fit it on your cell when you next divide.', x + tx0, y + 76 * u + lines.length * 17 * u + 4 * u); c.restore();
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
  /** Round 42: news that comes while a division is being seen waits until you swim out of it ("You came out of it bigger" was said while you were still one cell). */
  private held: [string, number] | null = null;
  /** Round 42: the radius you are drawn at just after a division (0 when it is me.r). */
  rcap = 0;
  tell(s: string, t = 4) { if (this.split > 0 || (this.grew && this.grew.at < 0)) { this.held = [s, t]; return; } this.say = s; this.sayT = t; /* round 47: read aloud, for everyone (not by the hidden warm-up copy) */ if (!this.quiet) readAloud(s); }
  /** Round 47: a hidden copy drawn only to warm the graphics card (main.ts) reads nothing aloud. */
  quiet = false;
  tip(d: Deep) {
    if (d.stage === 0) return d.ending > 0 ? '' : d.things.some((q) => q.stuck) ? 'A parasite strand is stuck to you, eating your letters. Dash (click) to shake it off.' : d.purples ? 'Eat the purple bacteria. Something happens on the third.' : 'Swim into the glowing purple bacteria to eat them. Watch out: red strands stick, bigger bubbles take your fat.';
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
