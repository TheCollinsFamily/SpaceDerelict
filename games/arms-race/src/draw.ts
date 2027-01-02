/** Evolution: Cambrian Explosion: everything drawn on a canvas. Every animal is a painted picture cut into strips and laid along its spine, so it bends as it turns. Your own body is one painted skin laid the same way, with the parts on it. */
import { encounterCards, encounterLine, Sightings } from './encounters';
import { guards } from './war';
import { drawBuried, drawOrgans, LURE_SHOWN } from './organs';
import { drawLurk } from './lurk';
import { ANIMS, Beast, BEAST, KIN, LAST, PART, PART_RATIO, STARTS, PartKey, Placed, RATIO, SCALE, SITES, TIERS } from './data';
import { COAT, FORMS, formsOf, limbOf, Mark, PAINTS, SKIN, SKINS, TRIMS } from './forms';
import TRUNKS from './trunks.json';
import type { CondKey } from './run';
import { ease, feel, lean, Life, wounds } from './life';
import { close, far, near, seen } from './dread';
import { bodyAt, bodyKind, drawnSegs, drawnSide, joinAt, shapeOf } from './shapes';
import { buildOf, BUILDS } from './bodies';
import { ARMS as GUNS } from './arms';
import { live, ARMS, began, Body, DUSK, LIMB_LEN, Scar, clamp, FLOOR, Food, Genome, girthAt, NODES, Npc, preyOf, RANGE, rigOf, SEGS, shellBox, Sim, skin, TOP, V, VIEW_H } from './sim';

const { PI, sin, cos, hypot, atan2, min, max, abs, floor, random } = Math;
type C2 = CanvasRenderingContext2D;

// ── Pictures ─────────────────────────────────────────────────────────────────
const pics = new Map<string, HTMLImageElement>();
export function pic(name: string): HTMLImageElement | null {
  let i = pics.get(name); if (!i) { i = new Image(); i.src = 'art/' + name + '.webp'; i.decode?.().catch(() => {}); pics.set(name, i); }
  return i.complete && i.naturalWidth ? i : null;
}
/** Fetches pictures and unpacks them, so that the first time one is drawn does not stop the game. Round 57: `each` is told after every
 * picture is in (how many, of how many), for the loading screen's bar. */
export function preload(names: string[], each?: (done: number, all: number) => void): Promise<void> {
  const list = [...new Set(names)]; let done = 0;
  return Promise.all(list.map((n) => { pic(n); return pics.get(n)!.decode().catch(() => {}).then(() => { each?.(++done, list.length); }); })).then(() => {});
}
/** Round 64 (R63a): the starting animals whose trunk is painted for the body (public/art/tr_<beast>.webp, tools/art/trunkskin.cjs). Only those that
 *  beat the stretched band with blind AI readers on BOTH questions: does it look painted, and is it the same animal as its painting. */
export const PAINTED_TRUNK = new Set<string>([]); /* Round 65: empty. Two AI readers per animal, blind, in the sea: no painted trunk (round 65's, all 27) beat round 63's band on both 'painted' and 'the same animal'; round 64's Protohertzina scored 1 and 2 on 'the same animal' (the band 3 and 4), so it came out too. notes/round-65/index.html */
/** Pictures every sea uses. */
export const COMMON = ['f_algae', 'f_algae2', 'f_toxic', 'f_plankton', 'f_plankton2', 'f_mat', 'f_meat', 'f_meat2', 'u_puff', 'u_ice'];
export const PARTS_ART = [...COMMON, ...BUILDS.filter((x) => x.layer === 'cover').map((x) => 'b_c' + x.key), 'p_eye', 'p_spine', 'p_plate', 'p_tail', 'p_feeler', 'p_gill', 'p_claw', 'p_ring', 'p_dig', ...Object.keys(PART_RATIO).map((k) => 'p_' + k)];
export const BODY_ART = [...new Set(STARTS.flatMap((p) => ['b_' + p.key, 'a_' + p.beast, ...(PAINTED_TRUNK.has(p.beast) ? ['tr_' + p.beast] : []), ...(ANIMS[p.beast] ? ['w_' + p.beast] : []), ...(BEAST[p.beast].hunts ? ['e_' + p.beast] : [])]))];
/** Every skin there is, for the editor. */
export const SKIN_ART = SKINS.map((x) => 'b_' + x.key);
export const beastArt = (id: string) => ['a_' + id, ...(PAINTED_TRUNK.has(id) ? ['tr_' + id] : []), ...(ANIMS[id] ? ['w_' + id] : []), ...(BEAST[id].hunts ? ['e_' + id] : [])];
export function tierArt(t: number, site?: number): string[] {
  if (site === undefined) return SITES[t].flatMap((_, i) => tierArt(t, i)); const T = SITES[t][site] ?? TIERS[t], ids = new Set([...T.small, ...T.peers, ...T.hunters, T.apex, ...T.fixed]);
  const out = ['bg_' + T.bg, 'mi_' + T.bg, 'fl_' + T.bg, ...T.props.map((p) => 's_' + p)]; ids.forEach((i) => { out.push((ANIMS[i] ? 'w_' : 'a_') + i); }); T.giants.forEach((i) => ids.add(i)); [...T.hunters, ...T.giants].forEach((i) => out.push('e_' + i)); T.giants.forEach((i) => out.push((ANIMS[i] ? 'w_' : 'a_') + i)); giants(t).forEach((i) => out.push('a_' + i)); return out;
}
const made = new Map<string, HTMLCanvasElement>();
function make(key: string, w: number, h: number, go: (c: C2) => void): HTMLCanvasElement {
  let k = made.get(key); if (k) return k;
  if (made.size > 420) made.clear();
  k = document.createElement('canvas'); k.width = max(1, Math.ceil(w)); k.height = max(1, Math.ceil(h)); go(k.getContext('2d')!); made.set(key, k); return k;
}
function tinted(name: string, color: string, amount: number): HTMLCanvasElement | null {
  const i = pic(name); if (!i) return null;
  return make(name + color + amount, i.naturalWidth, i.naturalHeight, (c) => { c.drawImage(i, 0, 0); c.globalCompositeOperation = 'multiply'; c.globalAlpha = amount; c.fillStyle = color; c.fillRect(0, 0, i.naturalWidth, i.naturalHeight); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-in'; c.drawImage(i, 0, 0); });
}
/** The two colors of a body's parts: where they meet the skin, and where they end. */
export interface Dye { base: string; trim: string }
export const turned = (hex: string, by: number) => { if (!by) return hex; const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255, mx = max(r, g, b), mn = min(r, g, b), d = mx - mn, l = (mx + mn) / 2, h = !d ? 0 : (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60; return `hsl(${Math.round(h + by + 720) % 360},${Math.round(d / (1 - abs(2 * l - 1) || 1) * 100)}%,${Math.round(l * 100)}%)`; };
export const dyeOf = (g: Genome): Dye => { const k = SKIN[g.skin ?? g.plan] ?? SKIN.arrow; return { base: turned(k.base, g.hue), trim: g.trim ? TRIMS[g.trim] : turned(k.trim, g.hue) }; };
const BONE: Dye = { base: '#a87c54', trim: '#f2e4c8' };
/** A part in its body's colors: the body's own at the root (rx, ry of the picture), so it grows out of the skin, turning into the second color at the tip. */
function dyed(name: string, d: Dye, t: number, rx: number, ry: number): HTMLCanvasElement | null {
  const i = pic(name); if (!i) return null; rx = Math.round(clamp(rx, 0, 1) * 20) / 20; ry = Math.round(clamp(ry, 0, 1) * 20) / 20; const w = i.naturalWidth, h = i.naturalHeight;
  return make([name, d.base, d.trim, t, rx, ry].join(), w, h, (c) => {
    const R = max(hypot(rx * w, ry * h), hypot((1 - rx) * w, ry * h), hypot(rx * w, (1 - ry) * h), hypot((1 - rx) * w, (1 - ry) * h)), fill = (op: GlobalCompositeOperation, al: number, stops: [number, string][]) => { const g = c.createRadialGradient(rx * w, ry * h, 0, rx * w, ry * h, R); for (const [k, col] of stops) g.addColorStop(k, col); c.globalCompositeOperation = op; c.globalAlpha = al; c.fillStyle = g; c.fillRect(0, 0, w, h); };
    c.drawImage(i, 0, 0); const deep = t >= 0.8; fill('color', min(0.95, 0.62 + t * 0.5), [[0, d.base], [0.3, d.base], [0.85, d.trim], [1, d.trim]]); fill('multiply', 0.3 + t * 0.55, [[0, d.base], [0.22, d.base], [0.6, '#ffffff'], [1, '#ffffff']]); fill('multiply', 0.2 + t * 0.35, [[0, d.trim], [1, d.trim]]); if (deep) fill('multiply', 0.5, [[0, '#4a3a44'], [1, '#4a3a44']]);
    c.globalAlpha = 1; c.globalCompositeOperation = 'destination-in'; c.drawImage(i, 0, 0);
    // What stands on the skin sinks into it instead of ending in a line.
    if (ry >= 0.6 && !PATCH.has(name)) { const g = c.createLinearGradient(0, h * (ry > 0.75 ? 0.84 : 0.7), 0, h); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    if (PATCH.has(name)) { c.setTransform(w / 2, 0, 0, h / 2, w / 2, h / 2); const g = c.createRadialGradient(0, 0, 0.45, 0, 0, 1.02); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); }
  });
}
/** Patches of skin: they fade out at the edge instead of ending. */
const PATCH = new Set(['p_pigment_0', 'p_pigment_1', 'p_lateral', 'p_lateral_1', 'p_lateral_2']);
/** Round 62 (a fresh critic, Dec 24 2026: "The moment you first edit your animal, it stops being a creature from this world: the painted
 *  Protohertzina becomes a glossy blue-striped sausage ... Make the edited body look like it belongs in the painted world"): the plan's own
 *  skin is no longer a separate glossy picture. It is the first animal's own painting: the middle of its trunk (where the painting is solid,
 *  away from head and tail), stretched over the plan skin's outline and shaded round, so the body you build is still the animal you were.
 *  Chosen skins (Looks) and covers are drawn as before. */
/** The solid band of each starting animal's trunk, as fractions of its painting [x, y, w, h]: measured by tools/art/trunks.cjs (a game run from files may not read pixels). */
const trunkOf = (b: string) => (TRUNKS as Record<string, number[]>)[b];
function paintedSkin(g: Genome, outline: HTMLImageElement): HTMLCanvasElement | null {
  const b = began(g).beast, t = PAINTED_TRUNK.has(b) ? pic('tr_' + b) : null, a = pic('a_' + b), f = trunkOf(b), i = t ?? a; if (!i || (!t && !f)) return null; const W = i.naturalWidth, H = i.naturalHeight, w = outline.naturalWidth, h = outline.naturalHeight;
  /* Round 64 (R63a): the trunk painted for the body (tools/art/trunkskin.cjs: the animal's own painting redrawn as only its trunk, in the same hand, matte), whole; the band of the painting stretched is only the fallback while it loads */
  const r = t ? { x: 0, y: 0, w: W, h: H } : { x: f![0] * W, y: f![1] * H, w: f![2] * W, h: f![3] * H };
  /* Round 63 (Dec 24 2026, on round 62's version: "still a symmetric pale-blue lozenge with a hard white highlight along the top ... the
   * even edge-to-edge shading"): no light or shade of ours at all, only the painting's own; and the band is the body's whole depth, its own
   * soft, uneven, see-through edge kept (its alpha), so the body's edge is the painting's edge. The outline only trims what would spill past
   * the body's shape, softly. */
  return make((t ? 'painted64t' : 'painted63e') + b + g.plan + g.hue, w, h, (c) => {
    const hue = g.hue ? `hue-rotate(${g.hue}deg) ` : '';
    c.filter = hue + 'saturate(.92)'; c.drawImage(i, r.x, r.y, r.w, r.h, 0, 0, w, h);
    /* matte: the painting's thin wet highlights, stretched three times their size on a bigger body, read as chrome (an AI reader: "a bright
     * specular highlight on every segment, like chrome or a toy"). Each pixel keeps the darker of itself and a softened copy: a thin bright
     * streak goes, broad shapes and the painting's texture stay. */
    c.globalCompositeOperation = 'darken'; c.filter = hue + 'saturate(.92) blur(' + Math.round(h * 0.035) + 'px)'; c.drawImage(i, r.x, r.y, r.w, r.h, 0, 0, w, h); c.filter = 'none';
    /* the outline, drawn half again as tall, only tapers the two ends: the top and the belly are the painting's own uneven edge, not the plan's smooth curve (an AI reader on the clipped one: "a clean vector outline") */
    c.globalCompositeOperation = 'destination-in'; c.filter = 'blur(4px)'; c.drawImage(outline, 0, -h * 0.25, w, h * 1.5); c.filter = 'none';
  });
}
function skinPic(g: Genome): HTMLCanvasElement | null { const n = 'b_' + (SKIN[g.skin ?? ''] ? g.skin : g.plan), i = pic(n); if (!i) return null; const over = g.cover ? pic('b_c' + g.cover) : null;
  /* the plan's own skin, or the coat the first animal came with (forms.ts COAT): the painting; a skin picked in Looks is its own picture */ if (!over && (!SKIN[g.skin ?? ''] || g.skin === COAT[began(g).id])) { const p = paintedSkin(g, i); if (p) return p; }
  if (over) return make(n + g.hue + g.cover, over.naturalWidth, over.naturalHeight, (c) => {
    // The cover's own light and shade, in the colors and the pattern of the skin.
    const w = over.naturalWidth, h = over.naturalHeight, goo = g.cover === 'goo', put = (op: GlobalCompositeOperation, a: number) => { c.globalCompositeOperation = op; c.globalAlpha = a; c.filter = g.hue ? `hue-rotate(${g.hue}deg)` : 'none'; c.drawImage(i, 0, 0, w, h); c.filter = 'none'; };
    c.drawImage(over, 0, 0); put('color', goo ? 0.7 : 0.92); put('multiply', goo ? 0.12 : 0.34); put('overlay', goo ? 0.25 : 0.4); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-in'; c.drawImage(over, 0, 0);
    if (goo) { c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 0.24; c.fillRect(0, 0, w, h); }
  });
  return make(n + g.hue, i.naturalWidth, i.naturalHeight, (c) => { if (g.hue) c.filter = `hue-rotate(${g.hue}deg)`; c.drawImage(i, 0, 0); }); }

// ── Your body ────────────────────────────────────────────────────────────────
interface Pt { x: number; y: number; a: number }
const M = 46;
export interface Pose { /** Round 160: a dark soft shadow under the body (your own animal, in play). */ halo?: boolean; /** Round 154: drawn to be read (your own animal, the body screen): parts bigger, in their own colours, ringed in their kind's colour, weapons and senses over the skin. */ legible?: boolean; scars?: Body['scars']; time?: number; spine: V[]; len: number; roll: number; phase: number; bite: number; g: Genome; gulps?: { k: number; big: number }[]; amp?: number; dash?: number; hot?: number; charge?: number; /** How lately each weapon went off: 1 just now, 0 long ago. */ kick?: Partial<Record<PartKey, number>>; /** What it feels, and how many wounds it carries: src/life.ts. */ life?: Life; hurts?: number;
  /** Mutations that show. */
  look?: ReadonlySet<string> }
export const straight = (g: Genome, x: number, y: number, len: number, phase = 0): Pose => ({ g, len: len * g.len, roll: 1, phase, bite: 0, spine: row(x, y, len * g.len, NODES) });
const row = (x: number, y: number, len: number, n: number): V[] => Array.from({ length: n }, (_, i) => ({ x: x + len / 2 - i * len / (n - 1), y }));
/** A chain of joints as a smooth line of M+1 points from snout (0) to tail (M), with the swimming wave in it. */
function line(spine: V[], len: number, phase: number, ampl: number): Pt[] {
  const out: Pt[] = [], n = spine.length, amp = ampl * len;
  const cr = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i <= M; i++) { const f = i / M * (n - 1), k = min(n - 2, floor(f)), t = f - k, A = spine[max(0, k - 1)], B = spine[k], C = spine[k + 1], D = spine[min(n - 1, k + 2)]; out.push({ x: cr(A.x, B.x, C.x, D.x, t), y: cr(A.y, B.y, C.y, D.y, t), a: 0 }); }
  const ang = () => { for (let i = 0; i <= M; i++) { const q = out[max(0, i - 1)], r = out[min(M, i + 1)]; out[i].a = atan2(q.y - r.y, q.x - r.x); } };
  ang(); if (amp) { for (let i = 0; i <= M; i++) { const u = i / M, w = sin(phase - u * 5.2) * amp * (0.12 + u * u * 1.3), o = out[i]; o.x += -sin(o.a) * w; o.y += cos(o.a) * w; } ang(); }
  return out;
}
const on = (L: Pt[], s: number): Pt => { const f = clamp(1 - s, 0, 1) * M, i = min(M - 1, floor(f)), k = f - i, a = L[i], b = L[i + 1]; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, a: a.a }; };
/** Like on(), but carries on in a straight line past either end. */
const past = (L: Pt[], s: number): Pt => { const p = on(L, s), o = s > 1 ? s - 1 : s < 0 ? s : 0; if (!o) return p; const e = s > 1 ? 0 : M - 3, d = hypot(L[e].x - L[e + 3].x, L[e].y - L[e + 3].y) * M / 3, a = atan2(L[e].y - L[e + 3].y, L[e].x - L[e + 3].x); return { x: p.x + cos(a) * d * o, y: p.y + sin(a) * d * o, a: p.a }; };
interface Cut { sx: number; sy: number; sw: number; sh: number; x0: number; x1: number; y0: number; h: number; roll: number; n: number; tall?: (s: number) => number; /** Back and belly by themselves, as shares of half the height. */ sides?: [(s: number) => number, (s: number) => number]; paddle?: number; phase?: number }
/**
 * Lays a picture along a line, strip by strip. The picture covers the line from x0 to x1 (0 tail, 1 snout) and stands y0 above its middle, h tall.
 * roll 1 upright, -1 upside down; between the two the far side fades in, so a body rolls over instead of folding flat like a card.
 */
function lay(c: C2, img: CanvasImageSource, L: Pt[], o: Cut) {
  const alpha = c.globalAlpha, r = abs(o.roll), squash = 0.62 + 0.38 * r, mix = clamp(1 - r / 0.45, 0, 1) * 0.5;
  for (const pass of mix > 0.02 ? [0, 1] : [0]) {
    const up = (o.roll < 0 ? -1 : 1) * (pass ? -1 : 1); c.globalAlpha = alpha * (pass ? mix : 1); const w = o.sw / o.n; let P = past(L, o.x0), an = 0;
    for (let i = 0; i < o.n; i++) {
      const s1 = o.x0 + (o.x1 - o.x0) * (i + 1) / o.n, Q = past(L, s1), dx = Q.x - P.x, dy = Q.y - P.y, d = hypot(dx, dy) || 1e-3, a = atan2(dy, dx), bend = i ? min(0.5, abs(sin(a - an))) : 0; an = a;
      const sm = s1 - (o.x1 - o.x0) / o.n / 2, tt = o.sides?.[0](sm) ?? 1, bb = o.sides?.[1](sm) ?? 1, full = o.h * squash * (o.tall?.(sm) ?? 1), H = full * (tt + bb) / 2, nx = -dy / d * up, ny = dx / d * up, ex = min(w * 0.9, (0.7 + bend * H * 0.5) * w / d), y0 = o.sides ? -full * tt / 2 : o.y0 * H / o.h, sx = max(o.sx, o.sx + i * w - ex), ex1 = min(o.sx + o.sw, o.sx + (i + 1) * w + ex), k = H / o.sh;
      c.save(); c.transform(dx / w, dy / w, nx * k, ny * k, P.x + nx * y0, P.y + ny * y0);
      if (o.paddle) { const j = o.sh * 0.56; c.drawImage(img, sx, o.sy, ex1 - sx, j + 1, sx - o.sx - i * w, 0, ex1 - sx, j + 1); c.transform(1, 0, sin((o.phase ?? 0) * 7 + s1 * 17) * o.paddle, 1, -sin((o.phase ?? 0) * 7 + s1 * 17) * o.paddle * j, 0); c.drawImage(img, sx, o.sy + j, ex1 - sx, o.sh - j, sx - o.sx - i * w, j, ex1 - sx, o.sh - j); }
      else c.drawImage(img, sx, o.sy, ex1 - sx, o.sh, sx - o.sx - i * w, 0, ex1 - sx, o.sh);
      c.restore(); P = Q;
    }
  }
  c.globalAlpha = alpha;
}
/** Skin offset in body lengths, as sim.skin. */
/** Round 72: as the body is drawn (shapes.ts joinAt, drawnSide), so parts sit on the drawn skin; skin() itself, and so every stat, is unchanged. */
const edge = (g: Genome, s: number, side: number, under = false) => skin(g, s, side, under) * (g.first || !side ? 1 : joinAt(s) * drawnSide(g, s, side) * bodyAt(g, s));
/** What is repeated along the body, or branches off it. far: the row on the other side, drawn first and darker. */
function along(c: C2, g: Genome, L: Pt[], W: number, wide: number, roll: number, ph: number, far: boolean, img: HTMLCanvasElement | null, H: number) {
  const k = g.sides!, U = W / g.len, n = (k === 'lobe' ? 9 : k === 'leg' ? 8 : k === 'spike' ? 7 : 6) + (g.segs ?? 0);
  if (k === 'branch') {
    if (!far || !img) return; const arm = (x: number, y: number, a: number, len: number, w: number, i: number, deep: number) => {
      const P: Pt[] = [], st = len / M; let h = a, q = { x, y }, at = q, ah = a;
      for (let j = 0; j <= M; j++) { P.push({ x: q.x, y: q.y, a: h + PI }); if (j === 22) { at = q; ah = h; } h += sin(ph * 0.5 - j * 0.09 + i * 1.9) * 0.02 + (i % 2 ? 0.006 : -0.006); q = { x: q.x + cos(h) * st, y: q.y + sin(h) * st }; }
      if (deep) for (const d of [-1, 1]) arm(at.x, at.y, ah + d * 0.62, len * 0.6, w * 0.66, i + d * 0.4, deep - 1);
      lay(c, img, P, { sx: 0, sy: 0, sw: img.width, sh: img.height, x0: 0, x1: 1, y0: -w / 2, h: w, roll: 1, n: 22, tall: (s) => 0.4 + 0.62 * s });
    };
    for (let i = 0; i < 6; i++) { const s = 0.1 + 0.14 * i + (i % 2) * 0.03, d = i % 2 ? 1 : -1, p = on(L, s), e = edge(g, s, d, true) * W * wide * 0.5 * d * roll; arm(p.x - sin(p.a) * e, p.y + cos(p.a) * e, p.a + PI - d * (roll < 0 ? -1 : 1) * (0.95 + 0.1 * i), U * (0.3 + 0.1 * sin(PI * (i + 1) / 7)), H * 0.36, i, 1); } return;
  }
  const both = k === 'frond', i = dyed(`p_side_${k}`, dyeOf(g), both ? 0.45 : far ? 0.82 : k === 'lobe' ? 0.42 : 0.5, 0.5, 0); if (!i || (!far && both)) return; const R = PART_RATIO[`side_${k}`];
  for (let j = 0; j < n; j++) for (const d of both ? [-1, 1] : [k === 'spike' ? -1 : 1]) {
    const u = j / (n - 1), s = (k === 'lobe' ? 0.13 + 0.63 * u : k === 'leg' ? 0.16 + 0.56 * u : 0.14 + 0.64 * u) + (far && !both ? 0.022 : 0), q = on(L, s), big = k === 'lobe' ? 0.5 + 0.5 * sin(PI * (0.14 + 0.72 * u)) : 0.62 + 0.38 * sin(PI * (0.12 + 0.76 * u));
    const h = U * (k === 'frond' || k === 'spike' ? 0.36 : 0.2) * big * (k === 'lobe' ? 1 : clamp(8 / n, 0.8, 1)), w = h / R * (k === 'lobe' ? 1.1 : k === 'spike' ? 1.5 : 1.2), e = edge(g, s, d, true) * W * wide * (k === 'lobe' ? far ? 0.6 : 0.42 : k === 'spike' && !far ? 0.4 : 0.82), beat = sin(ph * 1.15 + j * 0.75 + (far ? 1.2 : 0));
    c.save(); c.transform(cos(q.a), sin(q.a), -sin(q.a) * roll, cos(q.a) * roll, q.x, q.y); c.translate(0, e * d); if (d < 0) c.scale(1, -1);
    c.rotate(k === 'lobe' ? 0.22 + beat * 0.3 : k === 'leg' ? 0.1 + beat * 0.3 : k === 'frond' ? 0.5 - u * 0.75 + beat * 0.09 : 0.3 - 0.35 * u + beat * 0.03); if (k === 'lobe') c.scale(1, 0.92 + 0.14 * cos(ph * 1.15 + j * 0.75));
    c.drawImage(i, -w / 2, -h * 0.04, w, h); c.restore();
  }
}
/** The shell, in one stiff piece. */
function shellOn(c: C2, g: Genome, L: Pt[], W: number, wide: number, roll: number) {
  const b = shellBox(g), i = b && dyed(`p_shell_${b.key}`, dyeOf(g), 0.34, 0.5, 1); if (!b || !i) return; const m = b.x + b.w / 2, a = past(L, m - b.w * 0.3), z = past(L, m + b.w * 0.3), q = past(L, m), an = atan2(z.y - a.y, z.x - a.x), w = b.w * W, h = b.h * W * wide, low = b.low * W * wide, al = c.globalAlpha;
  c.save(); c.transform(cos(an), sin(an), -sin(an) * roll, cos(an) * roll, q.x, q.y); if (b.key === 'dome' || b.key === 'spiral') { c.globalAlpha = al * 0.55; c.drawImage(puff('#140806'), -w * 0.46, low - h * 0.16, w * 0.92, h * 0.24); c.globalAlpha = al; }
  /* Round 73 (R65a, the shelled body: round 72 left a shelled body's outline as it was, shell and legs): a shell that is not a coil or a cone is laid in
   * plates, one to a segment, each lapping over the one behind it with its front edge lifted, as a chiton's are; so its top line steps, and a
   * segment bought in the editor is one more plate. Drawn only: shellBox(), and what the shell stops, are unchanged. */
  /* Round 74: under a shell, a mantle skirt in the body's own skin, wider than the shell and the legs, so a shelled grazer reads short, domed and skirted */
  /* Round 90 (R86d, the round 86 critic: "a flat grey lens shape cuts through the player's body ... looks like a rendering bug on the hero"): the skirt is a crawling grazer's foot. A swimmer that wears a shell (fin lobes, or a fish shape; round 83's line had a dome given by a deed) has no foot, and the skirt lay across its middle as a grey lens. */
  if (bodyKind(g) === 'shell' && g.sides !== 'lobe' && g.shape !== 'fish') { const d = dyeOf(g), sw = w * 0.8, sh = h * 0.2; c.save(); c.beginPath(); c.ellipse(0, low, sw, sh, 0, 0, 7); const gr = c.createLinearGradient(0, low - sh, 0, low + sh); gr.addColorStop(0, d.base); gr.addColorStop(1, d.trim); c.fillStyle = gr; c.fill(); c.save(); c.clip(); c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(60,40,30,.3)'; c.fillRect(-sw, low - sh, sw * 2, sh * 2); c.restore(); c.strokeStyle = 'rgba(30,18,12,.55)'; c.lineWidth = max(1.2, h * 0.025); c.stroke(); c.restore(); }
  if (b.key === 'spiral' || b.key === 'cone') c.drawImage(i, -w / 2, low - h, w, h); else { const n = drawnSegs(g), iw = i.width, ih = i.height, pw = w / n, lift = h * 0.1; for (let j = 0; j < n; j++) { c.save(); c.transform(1, -lift / pw, 0, 1, -w / 2 + pw * j, 0); c.drawImage(i, iw * j / n, 0, iw / n * (j < n - 1 ? 1.12 : 1), ih, 0, low - h, pw * (j < n - 1 ? 1.12 : 1), h); c.restore(); } }
  c.restore();
}

/** Dec 25 2026 (turning now aims a part, sim.ts faceOf): on the body, a part's picture turns the way the sim turns it, toward the head on either side.
 * On the belly some pictures are not mirrored, so their turn is. A weapon that fires ahead lies along the flank pointing ahead until it is turned. */
const aimed = (q: Placed): Placed => { if (!q.side) return q; const fl = q.side > 0 && (NATIVE.has(q.k) || (PART[q.k].group === 'Mouths' && q.k !== 'gnath' && q.k !== 'rasp' && q.s <= 0.8)), r = (q.rot || 0) + (GUNS[q.k]?.way === 'front' ? PI / 2 : 0); return fl || r !== q.rot ? { ...q, rot: fl ? -r : r } : q; };
/** Dec 25 2026: organs that lie inside the body, drawn as if seen through its wall. */
const INSIDE = new Set<PartKey>(['gut', 'heart', 'muscle', 'adrenal']);
/** Round 154 (the stand-in: "each graftable part needs its own clear shape, size and colour at normal play zoom"; Spore's parts read from across
 *  the screen): how much bigger each part is drawn on a body drawn to be read, and the colour of the ring round each kind. */
/* round 166 (the stand-in on round 165: "Protohertzina's eye is still a dark-red dot in the middle of the body"): the eyespot was raised 4x, a dark ball; now 2x, a small red pigment spot */
export const LEGIBLE: Partial<Record<PartKey, number>> = { spot: 2, eye: 2.3, lens: 2.1, lenses: 1.9, hooks: 2.1, leech: 4, guard: 4.4, crest: 1.6, sail: 1.15, spinneret: 2, venom: 2.8, plate: 1.9, helmet: 1.5, glow: 2, rasp: 2.3, spine: 2, quills: 1.9, feeler: 1.5, hairs: 2.2, nose: 2.6, lateral: 1.5, pore: 2.6, cone: 1.8, comb: 1.6, dart: 2.2, mine: 2.2, slime: 2, pigment: 1.8, ink: 2, mandible: 1.7, grasp: 1.5, probo: 1.5, ram: 1.7, club: 1.6, lash: 1.6, smash: 1.6, popper: 1.6, blade: 1.7, spray: 2.2, boom: 1.8, arc: 1.8, shock: 2, valve: 1.5, enroll: 1.4, stalk: 1.6, pincer: 1.5, shears: 1.7, tentacle: 1.3, maw: 1.4, gnath: 1.6, sieve: 1.3, web: 1.8, greatarm: 1.2, pouch: 1.5, muscle: 1.5, gill: 1.4 /* round 159: organs the new events grow */, chamber: 1.7, lure: 1.7, siphon: 1.4, cilia: 1.3 /* round 162 */ };
/** Round 162 (the stand-in: "every part and inherited organ should change the animal's outline at play zoom ... drawing the parts properly at full
 *  strength, not by shrinking them or hiding them"): a part on your own animal is drawn at least at medium size (a new part is small, 0.6 of
 *  medium), and a fifth bigger again. Round 163 (the stand-in on round 162: "the shell is bigger than the body ... the body looks shorter and
 *  pinched"): no fifth bigger, a floor of medium, no floor for fins and tails (a part with no LEGIBLE entry had been given 1.4, which drew
 *  the whip tail half again as long and made the body look short). */
export const OWN_GROW = 1, OWN_FLOOR = 1;
/** Round 162: your own body's colour at play zoom: deeper and with more contrast, so a pale skin is not a ghost on the floor. */
export const OWN_LOOK = 'saturate(1.6) contrast(1.25) brightness(.95)';
export const KIND_COL: Record<string, string> = { Mouths: '#ff9a3c', Weapons: '#ff4d4d', Senses: '#ffe45c', Movement: '#56c8ff', Defense: '#9dff6a', Organs: '#ff86dc' };
const OVER_SKIN = new Set(['Weapons', 'Defense', 'Senses']);
const FRONT = new Set<PartKey>(['eye', 'lens', 'spot', 'plate', 'hooks', 'mandible', 'grasp', 'cone', 'probo', 'pore', 'rasp', 'comb', 'slime', 'venom', 'shock', 'pigment', 'gut', 'heart', 'tentacle', 'shears', 'pincer', 'lateral', 'glow', 'enroll', 'helmet', 'ink', 'valve', 'nose', 'muscle', 'adrenal', 'leech', 'quills', 'boom']);
/** How much a mouthful on its way down swells the body at s (0 tail, 1 snout). */
export const swell = (gulps: Pose['gulps'], s: number) => { let k = 1; if (gulps) for (const q of gulps) { const u = (s - (0.9 - 0.55 * q.k)) / 0.075; k += q.big * Math.exp(-u * u) * min(1, (1 - q.k) * 3); } return min(k, 1.42); };
/** Round 163: parts that sway with the swim on your own animal, and the collar where a part meets the skin: the body's colour, solid at the root,
 *  fading out along the part and into the body, a little wider than it is tall. */
const SWAY = new Set<PartKey>(['grasp', 'tentacle', 'lure', 'feeler', 'stalk', 'greatarm', 'pincer']);
/** Round 165 (the stand-in on round 164: "the eye is a large dark-red ball in the middle of the body"): eyes on your own animal at their own size,
 *  not raised to medium (the floor made a first eyespot a ball half the body's height). */
const REAL_SIZE = new Set<PartKey>(['eye', 'spot']);
/** Round 165 (the same: "the glow organ is a blue bead sitting on the back like a sticker. ... blend the glow organ into the body"): on your own
 *  animal the lantern is light under the skin: drawn faint in screen light, over a soft glow of its own colour, with no collar. */
const UNDER_SKIN = new Set<PartKey>(['glow']);
function joint(c: C2, col: string, r: number, side: number) {
  /* round 163 second look: a solid collar read as a blue sticker of its own; now it fades from the middle, and a thin shadow under the root
   * gives the join depth */ const gr = c.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
  c.save(); c.translate(0, side * r * 0.35); c.scale(1.7, 0.6); c.globalAlpha *= 0.7; c.fillStyle = gr; c.beginPath(); c.arc(0, 0, r, 0, PI * 2); c.fill();
  const sh = c.createRadialGradient(0, -side * r * 0.5, 0, 0, -side * r * 0.5, r * 0.9); sh.addColorStop(0, 'rgba(10,20,26,.45)'); sh.addColorStop(1, 'rgba(10,20,26,0)'); c.fillStyle = sh; c.beginPath(); c.arc(0, -side * r * 0.5, r * 0.9, 0, PI * 2); c.fill(); c.restore();
}
/** Round 164 (the stand-in on round 163: "the round 163 lure and glow read as a yellow-white smear on the back. A lure should be a stalk ahead of the
 *  mouth with a lit bulb"): on your own animal the decoy lure is a fishing rod grown from its socket, arching up and forward past the snout, with a
 *  pale bulb at the tip that sways with the swim. The painted lure is not drawn there. Root, bend and tip; famFx lights the tip. */
const lureArc = (g: Genome, L: Pt[], W: number, roll: number, q: Placed, phase: number) => {
  const a = on(L, q.s), up = (p: Pt, d: number) => ({ x: p.x - sin(p.a) * roll * d * q.side, y: p.y + cos(p.a) * roll * d * q.side }), root = up(a, edge(g, q.s, q.side) * W * 0.85);
  const h = past(L, 1.16 + 0.015 * sin(phase * 0.8)), tip = up(h, W * (0.2 + 0.02 * sin(phase * 0.8 + 1))), mid = up(on(L, Math.min(1, (q.s + 1) / 2)), W * 0.34);
  return { root, mid, tip };
};
function illicium(c: C2, g: Genome, L: Pt[], W: number, roll: number, q: Placed, phase: number, col: string) {
  const { root, mid, tip } = lureArc(g, L, W, roll, q, phase), gone = LURE_SHOWN.gone, u = W / g.len;
  c.save(); c.lineCap = 'round'; c.beginPath(); c.moveTo(root.x, root.y); c.quadraticCurveTo(mid.x, mid.y, gone ? (root.x + mid.x) / 2 : tip.x, gone ? (root.y + mid.y) / 2 : tip.y);
  c.strokeStyle = 'rgba(4,10,14,.9)'; c.lineWidth = max(3, u * 0.034); c.stroke(); c.strokeStyle = col; c.lineWidth = max(1.6, u * 0.02); c.stroke();
  if (!gone) { const R = max(3, u * 0.042), gr = c.createRadialGradient(tip.x - R * 0.3, tip.y - R * 0.3, 0, tip.x, tip.y, R); gr.addColorStop(0, '#fffbe0'); gr.addColorStop(0.55, '#ffd45a'); gr.addColorStop(1, '#c9781e');
    c.beginPath(); c.arc(tip.x, tip.y, R, 0, PI * 2); c.fillStyle = gr; c.fill(); c.strokeStyle = 'rgba(4,10,14,.9)'; c.lineWidth = max(1.2, u * 0.01); c.stroke(); }
  c.restore();
}
/** Where your lure's bulb is, for the angler's glow (famFx). */
export const lureTip = (p: Pose, q: Placed) => { const L = line(p.spine, p.len, p.phase, p.amp ?? 0.045), roll = abs(p.roll) < 0.3 ? 0.3 * (p.roll < 0 ? -1 : 1) : p.roll; return lureArc(p.g, L, p.len, roll, q, p.phase).tip; };
/** Round 72: the back and belly lines lay() draws (shapes.ts drawnSide). */
const drawnSides = (g: Genome): [(s: number) => number, (s: number) => number] => { const o = shapeOf(g); return [(s) => o.top(s) * drawnSide(g, s, -1), (s) => o.bot(s) * drawnSide(g, s, 1)]; };
export function drawBody(c: C2, p: Pose, _tier: number, hover = -1) {
  const g = p.g, has = (k: string) => !!p.look?.has(k);
  if (g.first) { if (has('ghost')) c.globalAlpha *= 0.5; const b = began(g).beast; const track = line(p.spine, p.len, p.phase, ANIMS[b] ? (p.amp ?? 0.03) * 0.5 : p.amp ?? 0.03); beast(c, b, track, p.len, p.roll, p.phase * 0.16, p.bite > 0, undefined, undefined, g.hue); scars(c, track, p.scars, p.time ?? 0, p.len, p.roll, () => p.len * RATIO[b] * 0.23, true); if (p.hot) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= 0.6; beast(c, b, line(p.spine, p.len, p.phase, (p.amp ?? 0.03) * 0.5), p.len, p.roll, p.phase * 0.16, p.bite > 0); c.restore(); } return; }
  const L = line(p.spine, p.len, p.phase, (p.amp ?? 0.045) * (buildOf(g, 'cover')?.bend ?? 1) * (g.shell === 'cone' || g.shell === 'spiral' ? 0.6 : 1)), r = rigOf(g), W = p.len, dye = dyeOf(g), roll = abs(p.roll) < 0.3 ? 0.3 * (p.roll < 0 ? -1 : 1) : p.roll;
  const wide = has('fat') ? 1.25 : 1; if (p.legible && p.halo) halo(c, g, L, W, wide, roll); if (has('spite')) thorns(c, g, L, W * wide, roll);
  const put = (q: Placed, i: number) => {
    const a = on(L, q.s), e = edge(g, q.s, q.side) * W * wide;
    c.save(); c.transform(cos(a.a), sin(a.a), -sin(a.a) * roll, cos(a.a) * roll, a.x, a.y); c.translate(0, e * q.side * (PART[q.k].group === 'Organs' && q.k !== 'gill' ? 0.3 : 0.9));
    if (i === hover) { c.shadowColor = '#ffe9a8'; c.shadowBlur = 18; } else if (p.legible && !INSIDE.has(q.k) && PART[q.k].group !== 'Movement' /* fins and tails are big already; ringed, the whole body glowed */) { const kk = p.kick?.[q.k] ?? 0; if (kk > 0.05) { c.shadowColor = KIND_COL[PART[q.k].group] ?? '#fff'; c.shadowBlur = 16 * min(1, kk) /* round 160: an event's new part is lit longer, never brighter */; } /* round 154 ringed each part in its kind's colour; round 156 (the stand-in: "lower the part glow so the body outline stays sharp. Glow only during an action"): only while it acts */ }
    if (PART[q.k].group === 'Mouths') { if (has('jaw')) c.scale(1.5, 1.5); if (has('reach')) c.scale(1.4, 1.05); }
    // Where it meets the skin it presses a soft shadow into it.
    if (q.side && FRONT.has(q.k) && PART[q.k].group !== 'Organs') { const u = W / g.len * SCALE[q.size] * 0.075, al = c.globalAlpha; c.globalAlpha = al * 0.5; c.drawImage(puff('#1a0a08'), -u, -u * 0.55 - q.side * u * 0.28, u * 2, u * 1.1); c.globalAlpha = al; }
    /* Dec 25 2026 (Collins: "internal organs should look like they are inside you"; they were drawn whole on top of the skin, like stickers): the gut, heart,
     * muscle and panic gland are seen through the body wall: their shape darkens the skin (multiply), with a faint wash of their own colour over it.
     * The gills and the brood pouch sit outside and stay as they were. In the editor, the one under the pointer shows whole, to see what it is. */
    if (INSIDE.has(q.k) && i !== hover) { const al = c.globalAlpha, rim = CURVED.has(q.k) ? rimOf(g, q, W, wide) : undefined; c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = al * 0.75; drawPart(c, q, W / g.len, dye, p, a.a, roll, rim); c.restore(); c.save(); c.globalAlpha = al * 0.3; drawPart(c, q, W / g.len, dye, p, a.a, roll, rim); c.restore(); c.restore(); return; }
    const own = p.legible && !!q.side && PART[q.k].group !== 'Movement' && !CURVED.has(q.k);
    if (own && UNDER_SKIN.has(q.k)) { const R = W / g.len * SCALE[2] * 0.16, al = c.globalAlpha; c.globalCompositeOperation = 'screen'; c.globalAlpha = al * (0.5 + 0.12 * sin(p.phase * 0.6)); c.drawImage(puff('#9fe8ff'), -R, -R * 0.75 + q.side * R * 0.15, R * 2, R * 1.5); c.globalAlpha = al * 0.55; drawPart(c, aimed(q), W / g.len, dye, p, a.a, roll); c.restore(); return; }
    /* round 164: your own lure is the rod illicium() draws after the parts; here only its base */ if (own && q.k === 'lure') { joint(c, dye.base, W / g.len * SCALE[2] * 0.055, q.side); c.restore(); return; }
    /* round 163 (the stand-in: "arms and the lure should move a little with the swim"): on your own animal they sway with the stroke */ if (own && SWAY.has(q.k)) c.rotate(sin(p.phase * 0.8 + q.s * 7) * 0.13 * -q.side);
    drawPart(c, aimed(q), W / g.len, dye, p, a.a, roll, CURVED.has(q.k) ? rimOf(g, q, W, wide) : undefined);
    /* round 163 (the stand-in: "where a part meets the body, draw a short base or shade it into the body colour, so it doesn't read as a cut-out
     * sticker"): a collar of the body's own colour over the part's root, fading out, so the part grows out of the skin */ if (own) joint(c, dye.base, W / g.len * SCALE[2] * 0.055, q.side);
    c.restore();
  };
  const img = skinPic(g), HH = r.h / r.w * W / g.len; if (g.sides) along(c, g, L, W, wide, roll, p.phase, true, img, HH);
  const over = (q: Placed) => FRONT.has(q.k) || (!!p.legible && OVER_SKIN.has(PART[q.k].group)) /* round 154: on your own animal, weapons, armour and senses sit over the skin, not behind it */;
  g.parts.forEach((q, i) => { if (!over(q)) put(q, i); });
  let skinCut: Cut | null = null;
  if (img) {
    const H = r.h / r.w * W / g.len, o: Cut = skinCut = { sx: 0, sy: 0, sw: img.width, sh: img.height, x0: 0, x1: 1, y0: -H / 2, h: H, roll: p.roll, n: clamp(Math.round(W / (g.shape ? 1.3 : 2.5)), 40, 480), tall: (s) => (g.shell === 'cone' && s < 0.62 ? 0.72 : 1) * girthAt(g, s) * joinAt(s) * bodyAt(g, s) * wide * swell(p.gulps, s) * (1 - 0.1 * (p.life?.dash ?? 0)) * (g.cover === 'goo' ? 1 + 0.05 * sin(p.phase * 1.4 - s * 9) : 1), sides: drawnSides(g) }; if (has('ghost')) { c.save(); c.globalAlpha *= 0.34; } lay(c, img, L, o); if (has('ghost')) c.restore(); if (g.sides) along(c, g, L, W, wide, roll, p.phase, false, img, HH); marks(c, g, L, W, wide, roll, has, p.phase); darkBack(c, g, L, W * wide, roll); if (p.hurts) sores(c, g, L, W * wide, roll, p.hurts);
    if (p.hot) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= 0.6; lay(c, img, L, o); c.restore(); }
  }
  if (img && g.paint) paintOn(c, g, L, W, roll);
  if (g.shell) shellOn(c, g, L, W, wide, roll);
  scars(c, L, p.scars, p.time ?? 0, W, roll, q => edge(g, q.s, q.side) * W * wide);
  // Out of the mouth of a straight shell comes the front of the body.
  if (g.shell === 'cone' && img) { const H = r.h / r.w * W / g.len, f = 0.6; lay(c, img, L, { sx: img.width * f, sy: 0, sw: img.width * (1 - f), sh: img.height, x0: f, x1: 1, y0: -H / 2, h: H, roll: p.roll, n: clamp(Math.round(W / 3), 20, 200), tall: (s) => girthAt(g, s) * wide * swell(p.gulps, s) * joinAt(s) * bodyAt(g, s), sides: drawnSides(g) }); }
  /* round 160: every own body has its outline, under the parts that sit over the skin (a long body's goes over them, below) */ if (p.legible && img && bodyKind(g) !== 'long') outline(c, g, L, W, wide, roll);
  g.parts.forEach((q, i) => { if (over(q)) put(q, i); });
  if (p.legible) for (const q of g.parts) if (q.k === 'lure' && q.side) illicium(c, g, L, W, roll, q, p.phase, dye.base);
  /* round 159 (the stand-in: "in-play parts are drawn on top of the body. At play zoom, draw the body's outline over its parts ... so you can see the
   * serpent"): on your own long body, the skin again, faint, over the parts, and its outline drawn clear over everything */
  if (p.legible && img && skinCut && bodyKind(g) === 'long') { c.save(); c.globalAlpha *= 0.42; lay(c, img, L, skinCut); c.restore(); outline(c, g, L, W, wide, roll); }
  /* round 154 (the stand-in: "Losing a part should leave a visible scar or stump"): where an event took a part, a torn stump on the skin */
  for (const q of (g.lost ?? []).slice(-4)) { const a = on(L, q.s), e = edge(g, q.s, q.side || 1) * W * wide * (q.side ? q.side : 0), u = W / g.len * 0.045; c.save(); c.transform(cos(a.a), sin(a.a), -sin(a.a) * roll, cos(a.a) * roll, a.x, a.y); c.translate(0, e * 0.9);
    c.fillStyle = '#5a1418'; c.strokeStyle = '#ffc4b8'; c.lineWidth = u * 0.22; c.beginPath(); c.ellipse(0, 0, u * 1.1, u * 0.75, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#8c2a26'; c.beginPath(); c.ellipse(0, -u * 0.15 * (q.side || 1), u * 0.55, u * 0.35, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,214,200,.85)'; c.lineWidth = u * 0.14; c.beginPath(); for (const j of [-1, 0, 1]) { c.moveTo(j * u * 0.55, -u * 0.95); c.lineTo(j * u * 0.55 + u * 0.12, u * 0.95); } c.stroke(); c.restore(); }
}
/** Round 159: the body's outline, both edges and round the ends, as the skin is drawn: a dark line under a pale one, so it reads on any sea. */
function bodyPath(c: C2, g: Genome, L: Pt[], W: number, wide: number, roll: number, grow = 1) {
  const N = 36; c.beginPath(); let first = true;
  for (const side of [-1, 1]) for (let i = 0; i <= N; i++) { const s = side < 0 ? 0.02 + i * 0.96 / N : 0.98 - i * 0.96 / N, a = on(L, s), e = edge(g, s, side) * W * wide * side * grow, x = a.x - sin(a.a) * roll * e, y = a.y + cos(a.a) * roll * e; if (first) c.moveTo(x, y); else c.lineTo(x, y); first = false; }
  c.closePath();
}
function outline(c: C2, g: Genome, L: Pt[], W: number, wide: number, roll: number) {
  const u = W / g.len; c.save(); c.lineJoin = 'round'; bodyPath(c, g, L, W, wide, roll);
  c.strokeStyle = 'rgba(4,10,14,.95)'; c.lineWidth = Math.max(3, u * 0.032); c.stroke(); c.strokeStyle = 'rgba(255,250,236,.95)'; c.lineWidth = Math.max(1.2, u * 0.011); c.stroke(); c.restore();
}
/** Round 160 (the stand-in: "the shield crawler is a pale, see-through ghost against the sea floor ... Give your own animal enough contrast to stand
 *  out at play zoom"): a dark, soft shadow round your own body, drawn under it, so a pale animal reads on a pale floor. One fill, blurred. */
function halo(c: C2, g: Genome, L: Pt[], W: number, wide: number, roll: number) {
  /* Round 180 (the stand-in on r180-end-phone.jpg: "a dark rectangular smudge just left of your animal's body"): drawn with c.filter = blur(), Chrome
   * cut the blurred fill off at a straight-edged box once the body was turned and scaled. Now a shadow: the body is filled far off the canvas, and only
   * its blurred shadow, set back by the same distance in screen pixels (which the transform does not touch), lands under the body. Same darkness and softness. */
  const u = W / g.len, m = c.getTransform(), K = 20000, sigma = Math.max(3, u * 0.045); c.save(); c.setTransform(m.a, m.b, m.c, m.d, m.e - K, m.f);
  c.shadowColor = 'rgba(2,8,12,.8)'; c.shadowBlur = sigma * 2 /* shadowBlur is twice the blur's spread */; c.shadowOffsetX = K; c.fillStyle = '#000'; bodyPath(c, g, L, W, wide, roll, 1.4); c.fill(); c.restore();
}
/** Round 154: where each part of a posed body sits (as drawBody puts it), for the body screen's labels. */
export function partSpots(p: Pose): { q: Placed; x: number; y: number }[] {
  const g = p.g, L = line(p.spine, p.len, p.phase, p.amp ?? 0), W = p.len, roll = p.roll;
  return g.parts.map((q) => { const a = on(L, q.s), t = edge(g, q.s, q.side) * W * q.side * (PART[q.k].group === 'Organs' && q.k !== 'gill' ? 0.3 : 0.9); return { q, x: a.x - sin(a.a) * roll * t, y: a.y + cos(a.a) * roll * t }; });
}
/**
 * Round 163 (the stand-in: "when a family is active, show it on the animal while you play, for example the angler's lure glowing, small prey
 * drifting toward you, or the fortress showing its bite cut on a hit. Right now it only shows on the moult screen"). Drawn over your own animal:
 *   angler: the lure's bulb glows and pulses, brighter while it draws animals in;  bastion: the shell flashes white when it cuts a bite (with the
 *   note "shell takes a third", sim.ts hurt);  jet bellows: a jet of bubbles from the rear in a dash;  sonar: a ring of clicks from the head
 *   every 1.6 s;  limpet: near the floor, a ring of suckers pressed to it;  strangler: a faint ring round the coils.
 */
export function famFx(c: C2, b: { g: Genome; st: { fams?: Set<string> }; spine: { x: number; y: number }[]; len: number; roll: number; phase: number; dashT: number; y: number; a: number }, time: number, hit: number, lured: number) {
  const F = b.st.fams!, spots = partSpots({ g: b.g, spine: b.spine, len: b.len, roll: b.roll, phase: b.phase } as Pose), at = (k: PartKey) => spots.find((s) => s.q.k === k), r = b.len;
  c.save(); c.globalCompositeOperation = 'lighter';
  if (F.has('angler')) { const l = at('lure'), s = l && l.q.side && !LURE_SHOWN.gone ? lureTip({ g: b.g, spine: b.spine, len: b.len, roll: b.roll, phase: b.phase } as Pose, l.q) : null; if (s) { const k = 0.55 + 0.25 * sin(time * 4) + min(0.35, lured * 0.08), R = r * (0.13 + 0.03 * sin(time * 4)); c.globalAlpha = k; c.drawImage(puff('#ffd86a'), s.x - R, s.y - R, R * 2, R * 2); } }
  if (F.has('bastion') && hit > 0) for (const k of ['plate', 'valve', 'helmet', 'enroll'] as PartKey[]) { const s = at(k); if (!s) continue; const R = r * 0.32 * (1.3 - hit * 0.5); c.globalAlpha = min(1, hit * 1.6); c.drawImage(puff('#eef8ff'), s.x - R, s.y - R, R * 2, R * 2); }
  if (F.has('bellows') && b.dashT > 0) { const t = b.spine[b.spine.length - 1], u = b.spine[b.spine.length - 2] ?? t, a = atan2(t.y - u.y, t.x - u.x); for (let i = 0; i < 7; i++) { const d = r * (0.08 + i * 0.09), R = r * (0.05 + 0.025 * i); c.globalAlpha = 0.55 * (1 - i / 7) * min(1, b.dashT * 4); c.drawImage(puff('#bfeaff'), t.x + cos(a) * d - R + sin(time * 30 + i) * 3, t.y + sin(a) * d - R, R * 2, R * 2); } }
  if (F.has('sonar')) { const h = b.spine[0], k = (time % 1.6) / 1.6; c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.5 * (1 - k); c.strokeStyle = '#bfe8ff'; c.lineWidth = 2.5; c.beginPath(); c.arc(h.x, h.y, r * (0.2 + k * 1.6), b.a - 0.7, b.a + 0.7); c.stroke(); }
  if (F.has('limpet')) { const s = at('skirt'); if (s && b.y > FLOOR - 220) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.55; c.strokeStyle = '#ffe9c8'; c.setLineDash([3, 4]); c.lineWidth = 2; c.beginPath(); c.ellipse(s.x, s.y + r * 0.04, r * 0.22, r * 0.06, 0, 0, PI * 2); c.stroke(); c.setLineDash([]); } }
  if (F.has('strangler')) { const s = at('coil'); if (s) { c.globalAlpha = 0.3 + 0.15 * sin(time * 3); c.drawImage(puff('#ffb08a'), s.x - r * 0.2, s.y - r * 0.2, r * 0.4, r * 0.4); } }
  c.restore();
}
/** Round 168: the Cambrian's synergies (families.ts SEA_SYNERGIES), each drawn on your animal while it holds, so a build reads in play:
 *  ambush engine: a red glow pulsing at the jaws;  deep breather: a stream of bubbles back from the gills;  filter gut: green specks spiralling
 *  into the mouth;  living fortress: the armour glowing red on each heartbeat (a double beat);  panic jet: a blue streak behind each dash. */
export function synFx(c: C2, b: { g: Genome; st: { syns?: Set<string> }; spine: { x: number; y: number }[]; len: number; roll: number; phase: number; dashT: number; a: number }, time: number) {
  const Y = b.st.syns!, spots = partSpots({ g: b.g, spine: b.spine, len: b.len, roll: b.roll, phase: b.phase } as Pose), at = (ks: string[]) => spots.find((s) => ks.includes(s.q.k)), r = b.len, h = b.spine[0], t = b.spine[b.spine.length - 1], mid = b.spine[b.spine.length >> 1];
  const glow = (x: number, y: number, R: number, col: string, a: number) => { c.globalAlpha = max(0, min(1, a)); c.drawImage(puff(col), x - R, y - R, R * 2, R * 2); };
  c.save(); c.globalCompositeOperation = 'lighter';
  if (Y.has('ambush')) { const s = at(['mandible', 'shears', 'pincer', 'maw', 'gnath', 'smash', 'popper']) ?? { x: h.x, y: h.y }; const k = 0.5 + 0.5 * sin(time * 5); glow(s.x, s.y, r * (0.26 + 0.08 * k), '#ff3a1a', 0.55 + 0.4 * k); glow(s.x, s.y, r * 0.1, '#ffd0a0', 0.5 + 0.4 * k); }
  if (Y.has('breather')) { const s = at(['gill']) ?? b.spine[2], a = b.a + PI; c.globalCompositeOperation = 'source-over'; for (let i = 0; i < 9; i++) { const f = ((time * 0.8 + i / 9) % 1), d = r * (0.05 + f * 0.85), R = r * (0.045 + 0.04 * (1 - f)), x = s.x + cos(a) * d + sin(time * 3 + i * 2) * r * 0.05, y = s.y + sin(a) * d - f * r * 0.3; c.globalAlpha = 0.85 * (1 - f); c.fillStyle = 'rgba(220,245,255,.35)'; c.strokeStyle = '#f2fbff'; c.lineWidth = max(1.5, r * 0.012); c.beginPath(); c.arc(x, y, R, 0, PI * 2); c.fill(); c.stroke(); } c.globalCompositeOperation = 'lighter'; glow(s.x, s.y, r * 0.2, '#bfeaff', 0.45); }
  if (Y.has('filtergut')) { const s = at(['comb', 'sieve', 'pore', 'cone']) ?? h; glow(s.x, s.y, r * 0.22, '#7ff06a', 0.45 + 0.15 * sin(time * 3)); for (let i = 0; i < 12; i++) { const f = ((time * 0.55 + i / 12) % 1), d = r * 0.7 * (1 - f), a = b.a + (i - 5.5) * 0.2 + f * 1.4; glow(s.x + cos(a) * d, s.y + sin(a) * d, r * 0.06, '#b6ff8a', 0.95 * f); } }
  if (Y.has('fortress')) { const p = time % 1.1, beat = max(0, 1 - abs(p - 0.08) * 7) + 0.7 * max(0, 1 - abs(p - 0.32) * 7); glow(mid.x, mid.y, r * (0.45 + 0.08 * beat), '#ff3a3a', 0.18 + 0.4 * beat); for (const s of spots.filter((q) => ['plate', 'helmet', 'valve', 'enroll'].includes(q.q.k))) glow(s.x, s.y, r * 0.38, '#ff5a5a', 0.35 + 0.6 * beat); }
  if (Y.has('panicjet')) { const u = b.spine[b.spine.length - 2] ?? t, a = atan2(t.y - u.y, t.x - u.x), k = b.dashT > 0 ? min(1, b.dashT * 4) : 0.35 + 0.1 * sin(time * 4); for (let i = 0; i < 12; i++) glow(t.x + cos(a) * r * i * (b.dashT > 0 ? 0.14 : 0.06), t.y + sin(a) * r * i * (b.dashT > 0 ? 0.14 : 0.06), r * (0.13 - i * 0.008), '#4aa8ff', 0.85 * (1 - i / 12) * k); const s = at(['siphon', 'flagellum']); if (s) glow(s.x, s.y, r * 0.16, '#7fc8ff', 0.45 + 0.2 * sin(time * 3)); }
  c.restore();
}
/** How many tints a body takes: the body it began with and each segment bought. */
export const segTints = (g: Genome) => 1 + (g.segs ?? 0);
/** A Looks colour as this line wears it: turned with the line's shade, as the skin is, so the colour the sea selects (select.ts) still shows on a painted body. */
export const paintCol = (g: Genome, i: number) => turned(PAINTS[i], g.hue);
/** Looks (Genome.paint) laid over the skin, inside the body's own outline: colour turns the painting's hue and keeps its light and shade; the pattern darkens it. */
function paintOn(c: C2, g: Genome, L: Pt[], W: number, roll: number) {
  const P = g.paint!, n = 26, area = (s0: number, s1: number, v0: number, v1: number) => { c.beginPath(); for (let i = 0; i <= n; i++) { const q = flank(g, L, W, roll, s0 + (s1 - s0) * i / n, v0); i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); } for (let i = n; i >= 0; i--) { const q = flank(g, L, W, roll, s0 + (s1 - s0) * i / n, v1); c.lineTo(q.x, q.y); } c.closePath(); };
  c.save(); area(0.02, 0.98, -0.98, 0.98); c.clip();
  const soft = 'blur(' + max(1, W * 0.012).toFixed(1) + 'px)', tint = (col: string, a: number) => { c.globalCompositeOperation = 'color'; c.globalAlpha = a; c.fillStyle = col; c.filter = soft; c.fill(); c.filter = 'none'; };
  /* a segment's own tint wins on that segment (round 135: a pink first segment read purple under a blue back): back and belly are laid only on the segments without one */
  const k = segTints(g), cut = (i: number) => 0.02 + 0.96 * i / k, own = (i: number) => !!P.seg?.[i] && i < k;
  for (let i = 0; i < k; i++) { if (own(i)) continue; const s0 = i ? cut(i) : 0, s1 = i < k - 1 ? cut(i + 1) : 1; if (P.back) { area(s0, s1, -1.1, -0.02); tint(paintCol(g, P.back), 0.55); } if (P.belly) { area(s0, s1, 0.02, 1.1); tint(paintCol(g, P.belly), 0.55); } }
  for (let i = 0; i < k; i++) if (own(i)) { area(i ? cut(i) : 0, i < k - 1 ? cut(i + 1) : 1, -1.1, 1.1); tint(paintCol(g, P.seg![i]), 0.7); }
  c.globalCompositeOperation = 'multiply'; c.fillStyle = '#2a1c14';
  if (P.pat === 'stripes') for (let i = 0; i < 13; i++) { const s = 0.1 + i * 0.065; c.globalAlpha = 0.6; c.beginPath(); for (let j = 0; j <= 8; j++) { const q = flank(g, L, W, roll, s + 0.012 * Math.sin(j), -1.05 + j * 0.24); j ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); } for (let j = 8; j >= 0; j--) { const q = flank(g, L, W, roll, s + 0.02 - 0.014 * (abs(j - 4) / 4) + 0.012 * Math.sin(j), -1.05 + j * 0.24); c.lineTo(q.x, q.y); } c.fill(); }
  else if (P.pat === 'bands') for (let i = 0; i < 4; i++) { area(0.16 + i * 0.2, 0.25 + i * 0.2, -1.1, 1.1); c.globalAlpha = 0.72; c.filter = soft; c.fill(); c.filter = 'none'; }
  else if (P.pat === 'spots') { const r = max(1.2, W * 0.016); for (let i = 0; i < 9; i++) for (const v of [-0.62, -0.25, 0.2]) { const q = flank(g, L, W, roll, 0.12 + i * 0.09 + (v > -0.3 && v < 0 ? 0.045 : 0), v); c.globalAlpha = 0.62; c.beginPath(); c.ellipse(q.x, q.y, r * (v > 0 ? 0.75 : 1.1), r * (v > 0 ? 0.6 : 0.9) * abs(roll), q.a, 0, 7); c.fill(); } }
  c.restore();
}
/** Round 74 (the AI reader: "the pale hunter fades into the water"): a darker back, as most animals in open water have, and a fainter dark belly line, so the trunk's outline holds against the sea. Not under a shell, which is the back. */
function darkBack(c: C2, g: Genome, L: Pt[], W: number, roll: number) { c.save(); c.lineCap = c.lineJoin = 'round'; c.globalCompositeOperation = 'multiply';
  for (const [v, a, w] of (g.shell ? [[0.9, 0.4, 0.012]] : [[-0.86, 0.62, 0.03], [0.9, 0.4, 0.012]]) as [number, number, number][]) { c.strokeStyle = `rgba(16,30,44,${a})`; c.lineWidth = max(1.4, W * w); c.beginPath(); for (let i = 0; i <= 30; i++) { const q = flank(g, L, W, roll, 0.05 + 0.88 * i / 30, v); i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); } c.stroke(); }
  c.restore(); }
/** A point of the flank: s from tail to snout, v from back (-1) to belly (1). */
const flank = (g: Genome, L: Pt[], W: number, roll: number, s: number, v: number) => { const a = on(L, s), e = edge(g, s, v < 0 ? -1 : 1, true) * W * v * roll; return { x: a.x - sin(a.a) * e, y: a.y + cos(a.a) * e, a: a.a }; };
/** Bites it has not got over: three or four short gashes side by side, as teeth leave them, always in the same place, so you can watch them come and heal. */
/** Paired tooth cuts close to a pale, puckered seam. No new sprite or random roll per frame. */
function scars(c: C2, L: Pt[], cuts: Body['scars'], time: number, len: number, roll: number, radius: (q: Scar) => number, painted = false) {
  if (!cuts) return;
  for (const cut of cuts) {
    const p = on(L, painted ? clamp(cut.s, 0.29, 0.71) : cut.s), healed = clamp((time - cut.time) / 6, 0, 1);
    const r = radius(cut), size = min(15, len * 0.062, r * 0.7);
    c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.scale(size, size * cut.side * (roll < 0 ? -1 : 1) * (0.62 + 0.38 * abs(roll)));
    c.translate(0, r * 0.65 / (size || 1)); c.lineJoin = c.lineCap = 'round';
    // A long tear and a shorter one beside it. The lips narrow as the tissue closes.
    for (const offset of [-0.36, 0.22]) {
      c.save(); c.translate(offset, 0); if (offset > 0) c.scale(0.78, 0.72);
      c.scale(1 - 0.48 * healed, 1);
      c.beginPath(); c.moveTo(-0.48, 0.78); c.quadraticCurveTo(-0.03, 0.16, 0.17, -0.9);
      c.quadraticCurveTo(0.37, 0.06, -0.48, 0.78);
      c.lineWidth = 0.17; c.strokeStyle = '#361c19'; c.stroke();
      c.fillStyle = '#ff8960'; c.fill();
      c.globalAlpha *= healed; c.fillStyle = '#fff2c9'; c.fill();
      c.restore();
    }
    c.restore();
  }
}
function sores(c: C2, g: Genome, L: Pt[], W: number, roll: number, n: number) {
  const al = c.globalAlpha; c.save(); c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const s = 0.2 + 0.62 * ((i * 0.618 + 0.45) % 1), v = (i % 2 ? 0.42 : -0.34) + 0.16 * sin(i * 2.4), p = flank(g, L, W, roll, s, v), r = W * 0.043 * clamp(edge(g, s, -1) * 9, 0.6, 1.2);
    c.save(); c.translate(p.x, p.y); c.rotate(p.a + (i % 2 ? 0.5 : -0.35) + i * 0.13); c.globalAlpha = al * 0.55; c.drawImage(puff('#2a0306'), -r * 1.9, -r * 1.5, r * 3.8, r * 3); c.globalAlpha = al;
    for (let j = 0; j < 3 + i % 2; j++) { const x = (j - 1.2) * r * 0.62, h = r * (1 - 0.22 * abs(j - 1.3)), b = r * 0.22; for (const [col, w] of [['rgba(255,205,180,.5)', 0.36], ['#4a0708', 0.27], ['#d42a30', 0.15]] as const) { c.strokeStyle = col; c.lineWidth = max(0.5, r * w); c.beginPath(); c.moveTo(x, -h); c.quadraticCurveTo(x + b, 0, x - b * 0.4, h); c.stroke(); } }
    c.restore();
  }
  c.restore();
}
function thorns(c: C2, g: Genome, L: Pt[], W: number, roll: number) { c.fillStyle = '#e9d9b4'; c.strokeStyle = 'rgba(40,20,10,.7)'; c.lineWidth = max(0.6, W * 0.004); for (let i = 0; i < 13; i++) for (const d of [-1, 1]) { const s = 0.08 + i * 0.068, p = flank(g, L, W, roll, s, d * 0.85), q = flank(g, L, W, roll, s + 0.03, d * 0.85), h = W * (0.055 + 0.03 * ((i * 7) % 3)), n = p.a + d * (roll < 0 ? -1 : 1) * PI * 0.62; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + cos(n) * h, p.y + sin(n) * h); c.lineTo(q.x, q.y); c.closePath(); c.fill(); c.stroke(); } }
/** What a mutation leaves on the skin. */
function marks(c: C2, g: Genome, L: Pt[], W: number, wide: number, roll: number, has: (k: string) => boolean, t: number) {
  const band = (s: number, col: string, w: number, bend = 0.02) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i <= 8; i++) { const v = -0.88 + i * 0.22, p = flank(g, L, W * wide, roll, s + bend * (1 - v * v), v); i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); } c.stroke(); };
  const spots = (n: number, col: string, r: number, seed: number) => { c.fillStyle = col; for (let i = 0; i < n; i++) { const p = flank(g, L, W * wide, roll, 0.08 + 0.84 * hash(i * 3.7 + seed), (hash(i * 9.1 + seed) - 0.5) * 1.35); c.beginPath(); c.arc(p.x, p.y, W * r * (0.5 + hash(i * 5.3 + seed)), 0, 7); c.fill(); } };
  c.save(); c.lineCap = 'round';
  if (has('thick')) for (let i = 0; i < 9; i++) { band(0.12 + i * 0.085, 'rgba(24,14,10,.55)', W * 0.016, 0.03); band(0.13 + i * 0.085, 'rgba(255,235,200,.22)', W * 0.008, 0.03); }
  if (has('warn')) for (let i = 0; i < 6; i++) { c.lineCap = 'butt'; c.globalCompositeOperation = 'hard-light'; band(0.14 + i * 0.13, 'rgba(255,200,20,.9)', W * 0.05); c.globalCompositeOperation = 'multiply'; band(0.2 + i * 0.13, 'rgba(30,16,10,.9)', W * 0.034); c.globalCompositeOperation = 'source-over'; }
  if (has('ink')) { c.globalCompositeOperation = 'multiply'; spots(26, 'rgba(26,18,48,.85)', 0.024, 4); c.globalCompositeOperation = 'source-over'; }
  if (has('toxin')) { c.globalCompositeOperation = 'lighter'; spots(16, 'rgba(255,50,30,.5)', 0.016, 9); c.globalCompositeOperation = 'source-over'; }
  if (has('sun')) { c.globalCompositeOperation = 'hard-light'; spots(44, 'rgba(50,170,40,.6)', 0.03, 1); c.globalCompositeOperation = 'source-over'; spots(14, 'rgba(190,255,120,.6)', 0.008, 6); }
  if (has('hot')) { c.globalCompositeOperation = 'lighter'; const k = 0.75 + 0.25 * sin(t * 1.3); for (const [w, a] of [[0.1, 0.16], [0.05, 0.24], [0.018, 0.5]]) { c.strokeStyle = `rgba(255,86,24,${a * k})`; c.lineWidth = W * w; c.beginPath(); for (let i = 0; i <= 10; i++) { const p = on(L, 0.14 + i * 0.072); i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); } c.stroke(); } }
  if (has('static')) { c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(150,215,255,.85)'; c.lineWidth = max(1, W * 0.009); for (let i = 0; i < 3; i++) { const p = flank(g, L, W * wide, roll, random() * 0.9, random() * 1.8 - 0.9); if (random() < 0.5) zig(c, p.x, p.y, W * 0.16); } }
  c.restore();
}
const OUTWARD = new Set<PartKey>(['eye', 'lens', 'spot', 'plate', 'hairs', 'slime', 'venom', 'pigment', 'spine', 'cilia', 'gill', 'shock', 'ribbon', 'stalk', 'lateral', 'glow', 'chamber', 'enroll', 'ram', 'club', 'lash', 'dart', 'quills', 'smash', 'popper', 'blade', 'spray', 'leech', 'boom', 'mine', 'guard', 'arc', 'valve', 'nose']), NATIVE = new Set<PartKey>(['tail', 'flagellum', 'grasp', 'hooks', 'mandible', 'cone', 'probo', 'pore', 'flaps', 'rasp', 'gnath', 'comb', 'leg', 'bristle', 'gut', 'heart', 'tentacle', 'shears', 'pincer', 'paddle', 'pouch', 'ink', 'muscle', 'adrenal']);
/**
 * One part in the body's own frame: +x forward, +y belly; the origin is the skin. W is the length of a body of normal proportions, so a part
 * keeps its own size when the body is stretched.
 */
/** A picture a form's root sits in differently from the plain one's: the share of its width and height where it meets the skin. */
const ROOT: Record<string, [number, number]> = { p_hooks_1: [0.03, 0.5], p_hooks_2: [0.03, 0.5], p_mandible_1: [0.1, 0.5], p_spine_2: [0.5, 0.96], p_spine_1: [0.5, 0.96], p_stalk_2: [0.5, 0.95], p_chamber_2: [0.62, 0.9], p_probo_2: [0.03, 0.5], p_probo_1: [0.06, 0.5] };
/** Pictures of a shape so unlike the plain one's that the same area reads too big or too small. */
const GROW: Record<string, number> = { p_stalk_1: 1.35, p_stalk_2: 2, p_spine_1: 0.78, p_spine_2: 1.45, p_siphon_1: 1.3, p_siphon_2: 1.5, p_chamber_2: 1.5, p_gut_2: 1.2, p_probo_2: 0.8, p_hooks_1: 1.1 };
/** Parts that lie on the skin, or stand on it in a row: they follow its curve, round the end of the body too. */
/** Of those, the ones that are one picture. */
const SKINNED = new Set<PartKey>(['hairs', 'slime', 'pigment', 'venom', 'shock', 'lateral', 'ribbon', 'enroll', 'plate']);
const CURVED = new Set<PartKey>(['cilia', 'hairs', 'slime', 'pigment', 'venom', 'shock', 'lateral', 'ribbon', 'enroll', 'plate', 'leg', 'bristle', 'flaps', 'paddle']);
/** A point of the skin, so far along it from the part's own place: x along, y away from outward (outward is -y), a the way the skin runs there. */
type Rim = (d: number) => { x: number; y: number; a: number };
/** The outline of a body as one closed line, back from tail to snout, then belly from snout to tail, with the length walked so far. */
const loops = new WeakMap<Genome, { key: string; P: [number, number, number][]; all: number }>(), HALF = 40;
function loop(g: Genome) {
  const key = `${g.girth}|${g.len}|${g.shape ?? ''}|${g.skin ?? ''}|${g.cover ?? ''}|${g.shell ?? ''}`, old = loops.get(g); if (old?.key === key) return old;
  const P: [number, number, number][] = []; let all = 0; const add = (x: number, y: number) => { const q = P[P.length - 1]; if (q) all += hypot(x - q[0], y - q[1]); P.push([x, y, all]); };
  // Closer together at the ends, where it turns.
  const at = (i: number) => (1 - cos(PI * i / HALF)) / 2; for (let i = 0; i <= HALF; i++) add(at(i), -edge(g, at(i), -1)); for (let i = HALF; i >= 0; i--) add(at(i), edge(g, at(i), 1)); add(P[0][0], P[0][1]); const o = { key, P, all }; loops.set(g, o); return o;
}
function rimOf(g: Genome, q: Placed, W: number, fat: number): Rim {
  const { P, all } = loop(g), walk = (t: number) => { t = ((t % all) + all) % all; let a = 0, b = P.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (P[m][2] <= t) a = m; else b = m; } const k = (t - P[a][2]) / max(1e-6, P[b][2] - P[a][2]); return [(P[a][0] + (P[b][0] - P[a][0]) * k) * W, (P[a][1] + (P[b][1] - P[a][1]) * k) * W * fat * 0.96]; };
  const near = (side: number) => { const lo = side < 0 ? 0 : HALF + 1; let best = lo, bd = 9; for (let i = lo; i <= lo + HALF; i++) { const d = abs(P[i][0] - q.s); if (d < bd) { bd = d; best = i; } } const j = P[best][0] < q.s === side < 0 ? min(best + 1, lo + HALF) : max(best - 1, lo), w = P[j][0] - P[best][0]; return P[best][2] + (w ? (q.s - P[best][0]) / w : 0) * (P[j][2] - P[best][2]); };
  const nose = q.s > 0.5, t0 = q.side ? near(q.side) : nose ? (P[HALF][2] + P[HALF + 1][2]) / 2 : (P[0][2] + P[0][2] + all + P[P.length - 2][2]) / 2, dir = q.side > 0 ? -1 : 1, ox = q.s * W, oy = edge(g, q.s, q.side || 1) * q.side * W * fat * 0.9;
  const loc = (d: number): [number, number] => { const [x, y] = walk(t0 + d / W * dir), X = x - ox, Y = y - oy; return q.side > 0 ? NATIVE.has(q.k) ? [X, Y] : [X, -Y] : q.side < 0 ? [X, Y] : nose ? [Y, -X] : [-Y, X]; };
  return (d) => { const e = W * 0.012, [x, y] = loc(d), a = loc(d - e), b = loc(d + e); return { x, y, a: atan2(b[1] - a[1], b[0] - a[0]) }; };
}
/** Dec 25 2026: blood too light to show against the sea by itself. */
const pale = (hex: string) => { const n = parseInt(hex.slice(1, 7), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) > 150; };
/** Dec 25 2026: what sets a form drawn in code apart, over the plain painting's box: a row of teeth along it, dots over it, drops at its end, a halo round it. */
function formMarks(c: C2, m: Mark, x: number, y: number, w: number, h: number, ph: number) {
  /* Dec 25 2026 (an AI reader: "the same painting tinted red, notches barely visible"): the marks change the outline, big enough to read at editor size. u runs along the part (0 is its outer end: the right of a lying part, the top of a standing one), v across it. */
  c.save(); const long = w >= h, L = long ? w : h, S = long ? h : w, at = (u: number, v: number): [number, number] => long ? [x + (1 - u) * w, y + v * h] : [x + v * w, y + u * h] /* a lying part (a mouth) ends at its right, a standing one (a weapon) at its top */, dark = 'rgba(20,8,6,.9)';
  const spike = (u: number, v: number, du: number, dv: number, b: number, col: string) => { const [ax, ay] = at(u - b, v), [bx, by] = at(u + b, v), [tx, ty] = at(u + du, v + dv); c.beginPath(); c.moveTo(ax, ay); c.lineTo(tx, ty); c.lineTo(bx, by); c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = max(0.8, S * 0.025); c.strokeStyle = dark; c.stroke(); };
  if (m.glow) { const [cx, cy] = at(0.5, 0.5), r = L * 0.8, g = c.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, m.glow + 'cc'); g.addColorStop(0.5, m.glow + '55'); g.addColorStop(1, m.glow + '00'); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.7 + 0.25 * sin(ph * 1.3); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    c.lineWidth = max(1.2, L * 0.05); c.strokeStyle = m.glow; c.beginPath(); c.arc(cx, cy, L * 0.42, 0, 7); c.stroke(); for (let i = 0; i < 8; i++) { const a = i * PI / 4 + ph * 0.2; c.beginPath(); c.moveTo(cx + cos(a) * L * 0.5, cy + sin(a) * L * 0.5); c.lineTo(cx + cos(a) * L * 0.66, cy + sin(a) * L * 0.66); c.stroke(); } }
  if (m.teeth) for (let i = 0; i < 7; i++) { const u = 0.14 + 0.72 * i / 6; spike(u, 0.12, 0.03, -0.32, 0.045, '#f4ead0'); spike(u, 0.88, 0.03, 0.32, 0.045, '#f4ead0'); }
  if (m.barbs) for (let i = 0; i < 4; i++) { const u = 0.1 + 0.13 * i; spike(u, 0.3, 0.16, -0.9, 0.035, m.barbs); spike(u, 0.7, 0.16, 0.9, 0.035, m.barbs); }
  if (m.dots) for (let i = 0; i < 7; i++) { const [px, py] = at(0.18 + 0.64 * i / 6, 0.5 + (i % 2 ? 0.16 : -0.16)), r = S * 0.11; c.fillStyle = m.dots; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill(); c.lineWidth = max(0.8, r * 0.35); c.strokeStyle = dark; c.stroke(); }
  if (m.drops) { /* two long fangs out past the jaws' front, curving in */ spike(0.06, 0.2, -0.38, 0.22, 0.08, '#f4ead0'); spike(0.06, 0.8, -0.38, -0.22, 0.08, '#f4ead0'); for (let i = 0; i < 3; i++) { const k = (ph * 0.4 + i / 3) % 1, [px, py] = at(-0.3 + 0.04 * i, 0.5 + 0.22 * (i - 1)), r = S * (0.15 - 0.05 * k); c.globalAlpha = 1 - k * 0.8; c.fillStyle = m.drops; c.beginPath(); c.arc(px, py + k * S * 0.6, r, 0, 7); c.fill(); c.lineWidth = max(0.8, r * 0.3); c.strokeStyle = dark; c.stroke(); } c.globalAlpha = 1; }
  if (m.fins) { /* rays fanning out past the outer end, with a thin skin between them */ const [ox, oy] = at(0.25, 0.5); c.globalAlpha = 0.45; c.fillStyle = m.fins; c.beginPath(); c.moveTo(ox, oy); for (let i = 0; i <= 6; i++) { const [tx, ty] = at(-0.45 + 0.08 * Math.abs(i - 3), 0.5 + (i - 3) * 0.32); c.lineTo(tx, ty); } c.closePath(); c.fill(); c.globalAlpha = 1; c.strokeStyle = m.fins; c.lineWidth = max(1, S * 0.04); for (let i = 0; i <= 6; i++) { const [tx, ty] = at(-0.45 + 0.08 * Math.abs(i - 3), 0.5 + (i - 3) * 0.32); c.beginPath(); c.moveTo(ox, oy); c.lineTo(tx, ty); c.stroke(); } }
  if (m.spikes) for (let i = 0; i < 6; i++) spike(0.12 + 0.15 * i, 0.08, 0.04, -0.6, 0.05, m.spikes);
  if (m.ridge) { /* two rows of rivets: a heavier build */ for (let j = 0; j < 2; j++) for (let i = 0; i < 5 - j; i++) { const [px, py] = at(0.18 + 0.16 * i + 0.08 * j, 0.45 + 0.25 * j), r = S * 0.065; c.fillStyle = m.ridge; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill(); c.lineWidth = max(0.8, r * 0.4); c.strokeStyle = dark; c.stroke(); } }
  if (m.bands) { c.strokeStyle = m.bands; c.lineWidth = max(1, L * 0.022); for (let i = 1; i < 6; i++) { const [a0, b0] = at(i / 6, 0.3), [a1, b1] = at(i / 6, 0.75); c.beginPath(); c.moveTo(a0, b0); c.lineTo(a1, b1); c.stroke(); } }
  c.restore();
}
export function drawPart(c: C2, q: Placed, W: number, dye: Dye, p: { phase: number; bite: number; dash?: number; charge?: number; life?: Life; kick?: Partial<Record<PartKey, number>>; legible?: boolean }, along = 0, roll = 1, rim?: Rim) {
  const u = W * (p.legible && PART[q.k].group !== 'Movement' && !REAL_SIZE.has(q.k) /* round 165 */ ? Math.max(SCALE[q.size], SCALE[2] * OWN_FLOOR) * OWN_GROW : SCALE[q.size]) * (p.legible ? LEGIBLE[q.k] ?? 1 : 1) /* round 162, round 163 */, ph = p.phase, mouth = PART[q.k].group === 'Mouths', L = p.life, snap = p.bite > 0 ? sin(min(1, p.bite / 0.22) * PI) : 0, /** Before the bite it opens: jaws the other way, tubes outward. */ bite = snap > 0.05 || !L ? snap : L.gape * (['cone', 'probo', 'tentacle'].includes(q.k) ? 0.7 : -0.9), open = L && snap <= 0.05 ? L.gape : 0, fear = L?.fear ?? 1, eye = L ? lean(L.look, along, roll, q.side) : 0;
  const tint = dye.base, F = q.f ?? 0, own = `p_${q.k}_${F}`, form = F > 0 && PART_RATIO[own.slice(2)] && pic(own) ? own : '', /** Dec 25 2026: a form with no painting of its own: the plain one, tinted and marked (forms.ts Mark) */ mk = F > 0 && !form ? FORMS[q.k]?.[F - 1]?.mark : undefined;
  /** Draws a picture of the part; a form's own picture takes the place of the plain one, with the same area and the same root. */
  const im = (n: string, x: number, y: number, w: number, h: number, t = 0.55, col?: string) => {
    let rx = -x / w, ry = -y / h; if (form) { const R = PART_RATIO[form.slice(2)], k = clamp(Math.sqrt(h / w / R), 0.6, 1.75) * (GROW[form] ?? 1), nw = w * k, nh = nw * R; if (ROOT[form]) [rx, ry] = ROOT[form]; x = -rx * nw; y = -ry * nh; w = nw; h = nh; n = form; if (!t) t = 0.35; }
    if (p.legible && !col) t = 0 /* round 154: its own colours, not the body's; round 162: none of the body's (on a pale body a third of its tint made every part pale) */; const tc = col ?? mk?.tint, i = t || tc ? dyed(n, tc ? { base: tc, trim: tc } : dye, t || 0.55, rx, ry) : pic(n); if (i) bend(i, x, y, w, h); if (mk) formMarks(c, mk, x, y, w, h, ph);
  };
  /** A picture laid on the curve of the skin, strip by strip; a plain picture where there is no skin under it. */
  const bend = (i: HTMLCanvasElement | HTMLImageElement, x: number, y: number, w: number, h: number, wave?: (k: number) => number) => {
    const iw = i.width, ih = i.height, n = rim && SKINNED.has(q.k) ? clamp(Math.round(w / 2.2), 10, 36) : wave ? 12 : 1; if (n === 1) { c.drawImage(i, x, y, w, h); return; }
    const sw = iw / n, dw = w / n; let last = rim?.(x + dw / 2).a ?? 0;
    for (let k = 0; k < n; k++) { const m = x + (k + 0.5) * dw, f = wave?.(k / (n - 1) * 11) ?? 1, P = rim?.(m) ?? { x: m, y: 0, a: 0 }, turn = abs(atan2(sin(P.a - last), cos(P.a - last))), more = min(dw * 1.6, 0.35 + turn * max(abs(y), abs(y + h)) * 0.5); last = P.a; const a = max(0, k * sw - more / dw * sw), b = min(iw, (k + 1) * sw + more / dw * sw); c.save(); c.translate(P.x, P.y); c.rotate(P.a); c.drawImage(i, a, 0, b - a, ih, -dw / 2 - (k * sw - a) / sw * dw, y * f, (b - a) / sw * dw, h * f); c.restore(); }
  };
  /** One thing of a row on the skin, d along it. lean: how far it turns with the skin. */
  const foot = (d: number, y: number) => { if (rim) { const P = rim(d); c.translate(P.x, P.y + y); c.rotate(P.a * 0.7 + q.rot); } else c.translate(d, y); };
  const each = (d: number, go: () => void, turn = 1) => { c.save(); if (rim) { const P = rim(d); c.translate(P.x, P.y); c.rotate(P.a * turn); } else c.translate(d, 0); go(); c.restore(); };
  /** A part whose plain picture stands on the skin by its lower edge. sunk: the share of it that is under the skin. */
  const stand = (w: number, sunk: number, t: number, a = 1) => { const n = q.k + '_0', R = PART_RATIO[n]; if (!R || !pic('p_' + n)) return false; c.globalAlpha *= a; im('p_' + n, -w / 2, -w * R * (1 - sunk), w, w * R, t); return true; };
  if (!q.side) { const nose = q.s > 0.5; if (OUTWARD.has(q.k)) c.rotate(nose ? PI / 2 : -PI / 2); else if (mouth ? !nose : nose && q.k !== 'feeler' && q.k !== 'helmet' && PART[q.k].group !== 'Organs') c.scale(-1, 1); else if (q.k === 'feeler' && !nose) c.scale(-1, 1); }
  else if (mouth && q.k !== 'gnath' && q.k !== 'rasp' && q.s <= 0.8) c.rotate(q.side * 1.25);
  else if (q.side > 0 && !NATIVE.has(q.k)) c.scale(1, -1);
  if (mouth && L) c.scale(1 + 0.14 * L.gape, 1 + 0.1 * L.gape);
  switch (q.k) {
    case 'tentacle': { const w = u * 0.36 * (1 + bite * 0.45), h = w * PART_RATIO.tentacle; for (const k of [1, 0]) { c.save(); c.translate(0, k * -w * 0.03); c.rotate(q.rot + (k ? -0.14 : 0.08) * (1 + 2 * open) + sin(ph * 0.55 + k * 1.4) * 0.09); c.scale(1, (k ? 0.8 : 1) * (1 + 0.09 * sin(ph * 0.8 + k)) * (1 - bite * 0.3)); im('p_tentacle', -w * 0.06, -h / 2, w, h, k ? 0.85 : 0.5); c.restore(); } break; }
    case 'shears': { const w = u * 0.19, h = w * PART_RATIO.shears; c.rotate(q.rot); c.scale(1, 1 - bite * 0.5 - 0.04 * sin(ph * 0.7)); im('p_shears', -w * 0.14, -h / 2, w, h, 0.3); break; }
    case 'pincer': { const w = u * 0.27, h = w * PART_RATIO.pincer; for (const k of [1, 0]) { c.save(); c.translate(k * -w * 0.1, k * -w * 0.04); c.rotate(q.rot + (k ? -0.22 : 0.06) * (1 + 1.6 * open) + bite * 0.35 + sin(ph * 0.5 + k * 1.7) * 0.07); im('p_pincer', -w * 0.06, -h * 0.72, w, h, k ? 0.85 : 0.5); c.restore(); } break; }
    case 'stalk': { const h = u * 0.2, w = h / PART_RATIO.stalk; for (const k of [1, 0]) { c.save(); c.translate(k * -w * 0.45, 0); c.rotate(q.rot + (k ? -0.2 : 0.12) + eye + sin(ph * 0.4 + k * 2) * 0.06); im('p_stalk', -w / 2, -h * 0.95, w, h, k ? 0.8 : 0.4); c.restore(); } break; }
    case 'lateral': { const w = u * 0.32, h = w * PART_RATIO.lateral; if (!rim) c.rotate(q.rot); im('p_lateral', -w / 2, h * 0.35, w, h, 0.6); break; }
    /* round 156: three parts drawn in code. The crest: a fan of bone rays with a red web, red-tipped, that spreads wide when it flares. */
    case 'crest': { const fl = p.kick?.crest ?? 0, n = 6, L = u * 0.3 * (1 + 0.45 * fl), sp = 1.25 + 0.7 * fl; c.rotate(q.rot); const tip = (i: number) => { const a = -PI / 2 + (i / (n - 1) - 0.5) * sp, b = L * (0.75 + 0.25 * sin(PI * i / (n - 1))); return [cos(a) * b, sin(a) * b] as const; };
      c.beginPath(); c.moveTo(0, 0); for (let i = 0; i < n; i++) { const [x, y] = tip(i); c.lineTo(x * 0.92, y * 0.92); } c.closePath(); c.fillStyle = `rgba(214,52,44,${0.62 + 0.3 * fl})`; c.fill();
      c.lineCap = 'round'; for (let i = 0; i < n; i++) { const [x, y] = tip(i); c.strokeStyle = '#3a1410'; c.lineWidth = u * 0.022; c.beginPath(); c.moveTo(0, 0); c.lineTo(x, y); c.stroke(); c.strokeStyle = '#f4e4c4'; c.lineWidth = u * 0.011; c.stroke(); c.fillStyle = '#ff3a26'; c.beginPath(); c.arc(x, y, u * 0.016, 0, 7); c.fill(); } break; }
    /* the sail: a tall membrane along the back on bone spines, a ripple running back along its edge, standing taller in a dash */
    case 'sail': { const D = (p.dash ?? 0) > 0 ? 1.25 : 1, Wd = u * 0.75, H = u * 0.34 * D, N = 9, top = (x: number) => -H * (0.3 + 0.7 * sin(PI * (x / Wd + 0.5))) * (1 + 0.07 * sin(ph * 3 - x / Wd * 9));
      c.beginPath(); c.moveTo(-Wd / 2, 0); for (let i = 0; i <= 24; i++) { const x = -Wd / 2 + Wd * i / 24; c.lineTo(x, top(x)); } c.lineTo(Wd / 2, 0); c.closePath(); const gg = c.createLinearGradient(0, -H, 0, 0); gg.addColorStop(0, 'rgba(120,90,220,.8)'); gg.addColorStop(1, 'rgba(60,200,210,.65)'); c.fillStyle = gg; c.fill(); c.strokeStyle = '#1c1840'; c.lineWidth = u * 0.01; c.stroke();
      c.strokeStyle = '#efe2c2'; c.lineWidth = u * 0.009; c.lineCap = 'round'; for (let i = 0; i < N; i++) { const x = -Wd / 2 + Wd * (i + 0.5) / N; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, top(x) * 1.04); c.stroke(); } break; }
    /* the silk gland: a pearly bulb with three spinning nozzles, and a thread leaving it */
    case 'spinneret': { const r = u * 0.075, sp2 = ph * 2; c.rotate(q.rot); c.fillStyle = '#efe6ff'; c.strokeStyle = '#5c4c82'; c.lineWidth = r * 0.14; c.beginPath(); c.ellipse(0, -r * 0.8, r, r * 0.8, 0, 0, 7); c.fill(); c.stroke(); c.strokeStyle = 'rgba(150,120,210,.7)'; c.lineWidth = r * 0.08; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(0, -r * 0.8, r * (0.3 + 0.22 * i), r * (0.24 + 0.17 * i), 0, 0, 7); c.stroke(); }
      for (let i = -1; i <= 1; i++) { const a = -PI / 2 + i * 0.5 + 0.1 * sin(sp2 + i); c.fillStyle = '#c9b6f2'; c.beginPath(); c.moveTo(cos(a - 0.2) * r * 1.5, -r * 0.8 + sin(a - 0.2) * r * 1.5); c.lineTo(cos(a) * r * 2.1, -r * 0.8 + sin(a) * r * 2.1); c.lineTo(cos(a + 0.2) * r * 1.5, -r * 0.8 + sin(a + 0.2) * r * 1.5); c.fill(); } break; }
    case 'glow': { const w = u * 0.105, h = w * PART_RATIO.glow, k = (0.75 + 0.25 * sin(ph * 0.7)) * (p.legible ? 0.55 : 1) /* round 156: on your own animal, a lamp and not a haze over the body */, gr = p.legible ? 0.75 : 1.5; c.rotate(q.rot); im('p_glow', -w / 2, -h * 0.8, w, h, 0.4); c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(0, -h * 0.5, 1, 0, -h * 0.5, w * gr); g.addColorStop(0, `rgba(150,255,226,${0.85 * k})`); g.addColorStop(0.3, `rgba(60,210,200,${0.4 * k})`); g.addColorStop(1, 'rgba(20,120,140,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, -h * 0.5, w * gr, 0, 7); c.fill(); c.restore(); break; }
    case 'paddle': { const h = u * 0.27, w = h / PART_RATIO.paddle; c.rotate(q.rot); for (const k of [1, 0]) { c.save(); foot(k * u * 0.05, -h * 0.07); c.rotate(0.45 + 0.6 * sin(ph * 1.1 - k * 1.1)); im('p_paddle', -w * 0.5, 0, w, h, k ? 0.85 : 0.55); c.restore(); } break; }
    case 'chamber': { const h = u * 0.25, w = h / PART_RATIO.chamber; c.rotate(q.rot); im('p_chamber', -w / 2, -h * 0.92, w, h, 0.45); break; }
    case 'enroll': { const w = u * 0.36, h = w * PART_RATIO.enroll; if (!rim) c.rotate(q.rot); im('p_enroll', -w / 2, -h * 0.42, w, h, 0.6); break; }
    case 'helmet': { const nose = !q.side && q.s > 0.5, w = u * (nose ? 0.27 : 0.2), h = w * PART_RATIO.helmet; c.rotate(q.rot); if (nose) im('p_helmet', -w * 0.78, -h / 2, w, h, 0.6); else im('p_helmet', -w / 2, -h * 0.5, w, h, 0.6); break; }
    case 'ink': { const w = u * 0.17, h = w * PART_RATIO.ink; c.rotate(q.rot); c.globalAlpha *= 0.92; im('p_ink', -w * 0.62, -h / 2, w, h, 0.8, '#5a4c78'); break; }
    case 'pouch': { const w = u * 0.18 * (1 + 0.03 * sin(ph * 0.5)), h = w * PART_RATIO.pouch; c.rotate(q.rot); im('p_pouch', -w / 2, -h * 0.16, w, h, 0.45); break; }
    case 'pore': { const w = u * 0.052; c.rotate(q.rot); const gr = c.createRadialGradient(0, 0, w * 0.3, 0, 0, w * 1.15); gr.addColorStop(0, '#1a0708'); gr.addColorStop(0.5, '#5a2320'); gr.addColorStop(0.72, tint); gr.addColorStop(1, '#3a1a14'); c.fillStyle = gr; c.strokeStyle = '#1c0c0a'; c.lineWidth = u * 0.005; c.beginPath(); c.ellipse(0, 0, w * (0.62 + 0.1 * sin(ph * 0.7)), w, 0, 0, 2 * PI); c.fill(); c.stroke(); break; }
    case 'hooks': { const w = u * 0.2; for (const k of [1, 0]) { c.save(); c.translate(-w * 0.06 * k, k * w * 0.08); c.rotate(q.rot - 0.12 + (k ? -0.2 : 0.1) * (1 + 1.6 * open) + bite * 0.5 + sin(ph * 0.5 + k) * 0.04); c.scale(1, 1 - bite * 0.45); im('p_hooks', -w * 0.06, -w * 0.2, w, w * PART_RATIO.hooks, k ? 0.8 : 0.35); c.restore(); } break; }
    case 'mandible': { const w = u * 0.15; c.rotate(q.rot); c.scale(1, 1 - bite * 0.42 - 0.04 * sin(ph * 0.6)); im('p_mandible', -w * 0.22, -w * PART_RATIO.mandible / 2, w, w * PART_RATIO.mandible, 0.5); break; }
    case 'gnath': { const w = u * 0.25; c.rotate(q.rot); c.transform(1, 0, sin(ph * 0.9) * 0.16 + bite * 0.3, 1, 0, 0); im('p_gnath', -w / 2, -w * 0.1, w, w * PART_RATIO.gnath, 0.5); break; }
    case 'spot': { const r = u * 0.024; const gr = c.createRadialGradient(-r * 0.2, r * 0.3, r * 0.1, 0, r * 0.5, r * 1.1); gr.addColorStop(0, '#ff6a3a'); gr.addColorStop(0.55, '#c8281a'); gr.addColorStop(1, 'rgba(160,30,20,0)') /* round 166: red pigment, not a dark ball */; c.fillStyle = gr; c.beginPath(); c.arc(0, r * 0.5, r * 1.1, 0, 7); c.fill(); c.fillStyle = 'rgba(255,240,220,.7)'; c.beginPath(); c.arc(-r * 0.25, r * 0.2, r * 0.17, 0, 7); c.fill(); break; }
    case 'hairs': { const back = sin(ph * 0.7) * 0.04 - (q.side ? 0.4 * (1 - fear) : 0); if (rim) c.transform(1, 0, -back, 1, 0, 0); else c.rotate(q.rot + back); if (stand(u * 0.17, 0.1, 0.5)) break; c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const x = (i - 4) * u * 0.016, l = u * (0.075 + 0.03 * ((i * 7) % 3)), b = sin(ph * 0.7 + i * 0.5) * l * 0.18 + (i - 4) * l * 0.08; for (const [cl, lw] of [['#1c100c', 0.0065], ['#efe0c2', 0.0034]] as const) { c.strokeStyle = cl; c.lineWidth = u * lw; c.beginPath(); c.moveTo(x, u * 0.006); c.quadraticCurveTo(x, -l * 0.6, x + b, -l); c.stroke(); } } break; }
    case 'lens': { const w = u * 0.1, h = w * PART_RATIO.lens; c.rotate(q.rot + eye * 0.5); im('p_lens', -w / 2, -h * 0.82, w, h, 0.2); break; }
    case 'cilia': { if (!rim) c.rotate(q.rot); c.lineCap = 'round'; const n = 12 + q.size * 5, gap = u * 0.0125 * 16 / n * (rim ? 1.25 : 1); for (let i = 0; i < n; i++) { const l = u * 0.056 * (0.86 + 0.14 * sin(i * 2.7)), b = sin(ph * 2.6 - i * 0.35), tx = b * l * 0.75, ty = -l * (0.9 - 0.25 * abs(b)); each((i - (n - 1) / 2) * gap, () => { if (rim) c.rotate(q.rot * 0.7); for (const [cl, lw] of [['rgba(28,16,12,.85)', 0.007], ['#f6ead0', 0.0038]] as const) { c.strokeStyle = cl; c.lineWidth = u * lw; c.beginPath(); c.moveTo(0, u * 0.006); c.quadraticCurveTo(-b * l * 0.2, ty * 0.6, tx, ty); c.stroke(); } }); } break; }
    case 'flagellum': { c.rotate(q.rot - (q.side ? q.side * 0.6 : 0)); c.lineCap = 'round'; const l = u * 0.44, f = (t: number): [number, number] => [-l * t, sin(ph * 2.2 - t * 7.5) * u * 0.05 * (0.25 + t * 0.9)]; for (const [cl, w0, w1] of [['#24130e', 0.026, 0.007], [tint, 0.018, 0.004], ['rgba(255,246,226,.55)', 0.006, 0.0015]] as const) { c.strokeStyle = cl; for (let i = 0; i < 30; i++) { const [x0, y0] = f(i / 30), [x1, y1] = f((i + 1) / 30); c.lineWidth = u * (w0 + (w1 - w0) * i / 30); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); } } break; }
    case 'bristle': { const h = u * 0.14, w = h / PART_RATIO.bristle; c.rotate(q.rot); for (let i = 1; i >= -1; i--) { c.save(); foot(i * u * 0.055, -h * 0.06); c.rotate(0.1 + 0.42 * sin(ph * 1.3 - i * 0.9)); im('p_bristle', -w * 0.62, 0, w, h, 0.4); c.restore(); } break; }
    case 'leg': { const h = u * 0.17, w = h / PART_RATIO.leg; c.rotate(q.rot); for (let i = 1; i >= -1; i--) { c.save(); foot(i * u * 0.07, -h * 0.08); c.rotate(0.34 * sin(ph * 0.9 - i * 1.5)); im('p_leg', -w * 0.45, 0, w, h, 0.65); c.restore(); } break; }
    case 'ribbon': { const w = u * (F === 1 ? 0.4 : 0.32), h = F ? w * PART_RATIO[own.slice(2)] * (F === 1 ? 1.5 : 0.8) : w * PART_RATIO.ribbon * 1.5, i = dyed(form || 'p_ribbon', dye, 0.6, 0.5, 1); if (!rim) c.rotate(q.rot); if (i && rim) bend(i, -w / 2, -h * 0.94, w, h, (k) => 0.8 + 0.28 * sin(ph * 1.5 + k * 0.6)); else if (i) for (let k = 0; k < 12; k++) { const d = h * (0.8 + 0.28 * sin(ph * 1.5 + k * 0.6)), sw = i.width / 12; c.drawImage(i, k * sw, 0, sw + 0.8, i.height, -w / 2 + k * w / 12, -d * 0.94, w / 12 + 0.4, d); } break; }
    case 'eye': {
      // A stalked compound eye: dark, wet, faceted. Not a cartoon eyeball.
      const r = u * 0.05; c.rotate(q.rot + 0.12 + eye); if (L) c.scale(1 + 0.16 * L.fear, 1 + 0.16 * L.fear); if (stand(u * 0.12, 0.1, 0.4)) break; c.lineWidth = u * 0.006; c.strokeStyle = '#150c0a';
      const s = c.createLinearGradient(-r * 0.5, 0, r * 0.5, 0); s.addColorStop(0, '#3a1d16'); s.addColorStop(0.4, tint); s.addColorStop(1, '#2a1410'); c.fillStyle = s; c.beginPath(); c.moveTo(-r * 0.52, r * 0.5); c.quadraticCurveTo(-r * 0.3, -r * 0.5, -r * 0.42, -r * 1.2); c.lineTo(r * 0.42, -r * 1.2); c.quadraticCurveTo(r * 0.3, -r * 0.5, r * 0.52, r * 0.5); c.fill(); c.stroke();
      c.translate(r * 0.1, -r * 1.75); const g = c.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.05, 0, 0, r * 1.15); g.addColorStop(0, '#b7c9b2'); g.addColorStop(0.16, '#5a6f64'); g.addColorStop(0.5, '#1c2c30'); g.addColorStop(0.86, '#07090f'); g.addColorStop(1, '#4b2a1a'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, r * 1.14, r, 0, 0, 2 * PI); c.fill(); c.stroke();
      if (r > 9) { c.save(); c.clip(); c.strokeStyle = 'rgba(160,200,190,.17)'; c.lineWidth = 1; const d = r * 0.2; for (let y = -6; y <= 6; y++) for (let x = -7; x <= 7; x++) { c.beginPath(); c.arc((x + (y & 1) * 0.5) * d, y * d * 0.87, d * 0.5, 0, 7); c.stroke(); } c.restore(); }
      c.fillStyle = 'rgba(240,255,250,.75)'; c.beginPath(); c.ellipse(-r * 0.36, -r * 0.46, r * 0.2, r * 0.11, -0.6, 0, 2 * PI); c.fill(); if (mk) formMarks(c, mk, -r * 1.3, -r * 1.3, r * 2.6, r * 2.6, ph); break; }
    // Weapons, organs and shells that stand on the skin by their lower edge. hit: the jerk when it goes off.
    case 'ram': case 'club': case 'lash': case 'dart': case 'quills': case 'smash': case 'popper': case 'blade': case 'spray': case 'leech': case 'boom': case 'mine': case 'guard': case 'arc': case 'valve': case 'nose': {
      const hit = p.kick?.[q.k] ?? 0, W = { ram: 0.13, club: 0.12, lash: 0.12, dart: 0.085, quills: 0.22, smash: 0.17, popper: 0.17, blade: 0.13, spray: 0.11, leech: 0.1, boom: 0.13, mine: 0.12, guard: 0.11, arc: 0.12, valve: 0.2 /* round 163: back from round 162's 0.3 on your own animal, which was bigger than the body */, nose: 0.1 }[q.k], sway = { lash: 0.16, club: 0.07, arc: 0.08, nose: 0.05, guard: 0.05, mine: 0.06 }[q.k as 'lash'] ?? 0.015;
      c.rotate(q.rot + sin(ph * 0.6 + q.s * 9) * sway + (q.k === 'club' ? sin(hit * PI) * 1.5 : q.k === 'smash' ? sin(hit * PI) * 0.9 : q.k === 'lash' ? sin(hit * 9) * 0.5 * hit : 0)); const grow = q.k === 'smash' || q.k === 'dart' || q.k === 'blade' ? 1 + 0.3 * sin(hit * PI) : q.k === 'boom' || q.k === 'spray' || q.k === 'leech' || q.k === 'quills' ? 1 + 0.16 * sin(hit * PI) : 1; c.scale(q.k === 'boom' || q.k === 'spray' ? 2 - grow : 1, grow); stand(u * W, 0.1, 0.5);
      if (q.k === 'arc') { const g = u * 0.16 * (1 + hit); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= 0.4 + 0.25 * sin(ph * 2) + 0.35 * hit; c.drawImage(puff('#8fe0ff'), -g / 2, -u * 0.14 - g / 2, g, g); c.restore(); } break; }
    case 'muscle': case 'adrenal': { const w = u * (q.k === 'muscle' ? 0.2 : 0.1), k = 1 + (q.k === 'muscle' ? 0.05 : 0.08) * sin(ph * 1.2), R = PART_RATIO[q.k + '_0'] ?? 1; c.globalAlpha *= 0.85; c.rotate(q.rot); im('p_' + q.k + '_0', -w / 2, -w * R / 2 * k, w, w * R * k, 0.75, q.k === 'muscle' ? '#c8504a' : '#e0a848'); break; }
    case 'spine': {
      /* round 164 (the stand-in on round 163: "one big horn sticks up from the back ... The spines should run along the back in a row"): on your own
       * animal a spine part is a row of four, raked back, tallest in the middle, standing a little into the skin */
      if (p.legible && q.side) { const h = u * 0.17 * (L ? 0.94 + 0.14 * fear : 1); for (const [dx, k] of [[-1.5, 0.7], [-0.5, 1], [0.5, 0.92], [1.5, 0.66]]) { c.save(); c.translate(dx * h * 0.42, h * 0.12); c.rotate(q.rot - 0.5 * (1 - fear)); im('p_spine', -h * k * 0.18, -h * k * 0.94, h * k * 0.368, h * k); c.restore(); } break; }
      const h = u * 0.24 * (L ? 0.94 + 0.14 * fear : 1); c.rotate(q.rot - (q.side ? 0.5 * (1 - fear) : 0)); im('p_spine', -h * 0.18, -h * 0.94, h * 0.368, h); break; }
    case 'plate': { const w = u * 0.27; if (!rim) c.rotate(q.rot); im('p_plate', -w / 2, -w * 0.3, w, w * 0.415, 0.75); break; }
    case 'limb': { /* Dec 25 2026 (Collins: appendages that point a part where you want it): two jointed segments out from the socket, the way it is turned; what it holds sits at the tip, pointing on */
      /* its kind (forms.ts limb): an eye stalk is one thin smooth stalk with an eye on the end; a long arm has a third joint; a clasping arm is short and thick, spined on the inside */
      const base = W * LIMB_LEN(q.size), l = base * limbOf(q).len, th = base * (F === 1 ? 0.075 : F === 3 ? 0.17 : 0.12), el = -l * 0.16 + sin(ph * 0.5) * l * 0.03, mid = -l * 0.52; c.rotate(q.rot + sin(ph * 0.45) * 0.05); c.lineCap = 'round'; c.lineJoin = 'round';
      const pts: [number, number][] = F === 2 ? [[0, th * 0.3], [el * 0.8, -l * 0.34], [-el * 0.5, -l * 0.68], [0, -l]] : [[0, th * 0.3], [el, mid], [0, -l]];
      for (const [col, w] of [[dye.trim, th * 1.45], [dye.base, th]] as [string, number][]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(0, th * 0.3); if (F === 1) c.quadraticCurveTo(el * 1.4, mid, 0, -l); else for (const [x, y] of pts.slice(1)) c.lineTo(x, y); c.stroke(); }
      c.fillStyle = dye.trim; if (F !== 1) for (let i = 1; i < pts.length - 1; i++) { const [x, y] = pts[i]; c.beginPath(); c.arc(x, y, th * 0.85, 0, 7); c.fill(); }
      if (F === 3) { c.fillStyle = '#efe3c4'; for (let i = 0; i < 4; i++) { const k = 0.2 + i * 0.2, [x0, y0] = k < 0.5 ? [el * k * 2, mid * k * 2] : [el * (2 - k * 2), mid + (-l - mid) * (k * 2 - 1)]; c.beginPath(); c.moveTo(x0 - th * 0.3, y0); c.lineTo(x0 + th * 1.1, y0 - th * 0.25); c.lineTo(x0 - th * 0.3, y0 - th * 0.5); c.fill(); } }
      if (!q.hold && F === 1) { c.fillStyle = '#f3ecd8'; c.beginPath(); c.arc(0, -l, th * 1.6, 0, 7); c.fill(); c.fillStyle = '#16100c'; c.beginPath(); c.arc(0, -l - th * 0.35, th * 0.9, 0, 7); c.fill(); }
      if (!q.hold && F === 3) { c.strokeStyle = '#efe3c4'; c.lineWidth = th * 0.55; c.beginPath(); c.moveTo(0, -l); c.quadraticCurveTo(th * 2.2, -l - th * 1.6, th * 1.8, -l + th * 0.6); c.stroke(); }
      if (q.hold) { c.save(); c.translate(0, -l); if (PART[q.hold.k].group === 'Mouths') c.rotate(1.25 - PI / 2); drawPart(c, { k: q.hold.k, size: q.hold.size, f: q.hold.f, s: 0.5, side: -1, rot: 0, on: q }, W, dye, p, along, roll); c.restore(); }
      break; }
    case 'feeler': { const w = u * 0.34; c.rotate(q.rot + sin(ph * 0.6) * 0.1); im('p_feeler', -w * 0.04, -w * 0.67, w, w * 0.718); break; }
    case 'gill': { const w = u * 0.2; c.rotate(q.rot + 0.55 + sin(ph * 0.8) * 0.12); im('p_gill', -w * 0.95, -w * 0.5, w, w * 1.01, 0.4); break; }
    case 'tail': { const h = u * 0.27, far = !q.side; c.rotate(q.rot + (far ? 0 : -q.side * 0.5) ); c.scale(0.78 + 0.22 * cos(ph), 1); im('p_tail', -h * 0.84, -h / 2, h * 0.88, h); break; }
    case 'grasp': { const w = u * 0.26; for (const k of [1, 0]) { c.save(); c.translate(k * -w * 0.12, k * -w * 0.03); c.rotate(q.rot - 0.25 + bite * 0.9 + (k ? 0.75 : -0.1) * open + sin(ph * 0.5 + k) * 0.05); if (k) c.filter = 'brightness(0.6)'; im('p_claw', -w * 0.08, -w * 0.12, w, w * 0.944); c.restore(); } break; }
    case 'cone': { const w = u * 0.16 * (1 + bite * 0.35); c.rotate(q.rot); c.scale(0.62, 1); im('p_ring', -w * 0.5, -w * 0.6, w, w * 1.015); break; }
    case 'probo': { const w = u * 0.26 * (1 + bite * 0.7); c.rotate(q.rot + 0.12 + sin(ph * 0.5) * 0.08); im('p_dig', -w * 0.08, -w * 0.2, w, w * 0.4); break; }
    case 'rasp': { const h = u * 0.17, w = h / PART_RATIO.radula; if (q.side < 0) c.scale(1, -1); if (!q.side) c.rotate(-0.95); c.rotate(q.rot + sin(ph * 0.8) * 0.16); im('p_radula', -w * 0.35, -h * 0.12, w, h * (1 + 0.1 * sin(ph * 1.6)), 0.5); break; }
    case 'comb': { const w = u * 0.27, h = w * PART_RATIO.comb; for (const k of [1, 0]) { c.save(); c.translate(-k * w * 0.14, -k * w * 0.02); c.rotate(q.rot + 0.06 + sin(ph * 0.5 + k * 0.6) * 0.13); im('p_comb', -w * 0.04, -h * 0.1, w, h, k ? 0.8 : 0.4); c.restore(); } break; }
    case 'flaps': {
      if (!rim) { c.rotate(q.rot); if (q.side < 0) c.scale(1, -1); } const h = u * 0.15, w = h / PART_RATIO.flap;
      for (let i = -2; i <= 2; i++) { c.save(); foot(i * u * 0.058, -h * 0.07); if (rim && q.side < 0) { c.translate(0, h * 0.07); c.scale(1, -1); c.translate(0, -h * 0.07); } c.rotate(0.3 + 0.42 * sin(ph * 1.6 - i * 0.8)); im('p_flap', -w * 0.5, 0, w, h, 0.65); c.restore(); } break; }
    case 'siphon': { c.rotate(q.rot + 0.4); const w = u * 0.16, h = w * PART_RATIO.siphon * 0.72 * ((p.dash ?? 0) > 0 ? 1.25 : 1 + 0.04 * sin(ph)); im('p_siphon', -w * 0.88, -h / 2, w, h, 0.6); break; }
    /* round 143: the three new parts; the lure shrinks to a bud while it grows back (organs.ts LURE_SHOWN) */
    case 'lure': { if (!rim) c.rotate(q.rot); if (L && LURE_SHOWN.gone) { c.globalAlpha *= 0.4; c.scale(0.45, 0.45); } stand(u * 0.2, 0.05, 0.4); break; }
    case 'shovel': { if (!rim) c.rotate(q.rot); stand(u * 0.24, 0.35, 0.5); break; }
    case 'web': { if (!rim) c.rotate(q.rot); stand(u * 0.2, 0.35, 0.5); break; }
    /* round 162: the organs of one body frame */ case 'coil': { if (!rim) c.rotate(q.rot); stand(u * 0.3, 0.3, 0.5); break; }
    case 'skirt': { if (!rim) c.rotate(q.rot); stand(u * 0.34, 0.45, 0.5); break; }
    case 'melon': { if (!rim) c.rotate(q.rot); stand(u * 0.22, 0.3, 0.5); break; }
    case 'slime': { if (!rim) c.rotate(q.rot); c.scale(1, 1 + 0.05 * sin(ph * 0.5)); if (stand(u * 0.22, 0.4, 0.45, 0.93)) break; for (let i = 0; i < 6; i++) { const x = (i - 2.5) * u * 0.028, r = u * (0.015 + 0.007 * ((i * 5) % 3)), d = u * 0.012 * (1 + sin(ph * 0.5 + i * 1.7)); const gr = c.createRadialGradient(x - r * 0.3, -r * 0.5, r * 0.1, x, 0, r * 1.5); gr.addColorStop(0, 'rgba(250,255,240,.95)'); gr.addColorStop(0.4, 'rgba(196,222,180,.75)'); gr.addColorStop(1, 'rgba(120,150,110,.35)'); c.fillStyle = gr; c.strokeStyle = 'rgba(40,60,40,.45)'; c.lineWidth = u * 0.003; c.beginPath(); c.ellipse(x, -r * 0.2 + d * 0.3, r, r * 1.1 + d, 0, 0, 7); c.fill(); c.stroke(); } break; }
    case 'pigment': { if (!rim) c.rotate(q.rot); if (stand(u * 0.24, F === 2 ? 0.35 : 0.8, 0.5)) break; for (let j = 0; j < 2; j++) for (let i = 0; i < 6 - j; i++) { const x = (i - 2.5 + j * 0.5) * u * 0.033, y = u * (0.012 + j * 0.026); c.fillStyle = `hsl(${(ph * 24 + i * 34 + j * 60) % 360},62%,58%)`; c.strokeStyle = 'rgba(20,12,30,.6)'; c.lineWidth = u * 0.003; c.beginPath(); c.ellipse(x, y, u * 0.018, u * 0.015, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(x - u * 0.005, y - u * 0.005, u * 0.006, u * 0.004, 0, 0, 7); c.fill(); } break; }
    case 'gut': { const w = u * 0.12; c.globalAlpha *= 0.82; c.rotate(q.rot + 0.2); const k = 1 + 0.03 * sin(ph * 0.4); im('p_gut', -w / 2 * k, -w * PART_RATIO.gut / 2 * k, w * k, w * PART_RATIO.gut * k, 0.75, '#d9a060'); break; }
    case 'heart': { const h = u * 0.15, k = 1 + 0.12 * max(0, sin(ph * 1.1)) ** 3, w = h / PART_RATIO.heart; c.globalAlpha *= 0.85; c.rotate(q.rot + PI / 2); im('p_heart', -w / 2 * k, -h / 2, w * k, h, 0.8, '#d8484a'); break; }
    case 'venom': { if (!rim) c.rotate(q.rot); c.scale(1 + 0.03 * sin(ph * 0.6), 1); if (stand(u * 0.16, 0.12, 0.6)) break; for (let i = 0; i < 5; i++) { const x = (i - 2) * u * 0.034, r = u * (0.021 + 0.008 * (i % 2)), y = -r * 0.3 - (i % 2) * u * 0.012; const gr = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); gr.addColorStop(0, '#f4ffd0'); gr.addColorStop(0.45, '#a6cf3f'); gr.addColorStop(1, '#3a5312'); c.fillStyle = gr; c.strokeStyle = '#1d2a08'; c.lineWidth = u * 0.004; c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.fill(); c.stroke(); } break; }
    case 'shock': { if (!rim) c.rotate(q.rot); const k = p.charge ?? 1; if (stand(u * 0.26, 0.8, 0.45)) { c.save(); c.globalCompositeOperation = 'lighter'; const g = u * 0.11; for (let i = 0; i < 3; i++) { c.globalAlpha = k * (0.35 + 0.3 * sin(ph * 2.3 + i * 2)); c.drawImage(puff('#7fd4ff'), (i - 1) * u * 0.08 - g / 2, -g * 0.1, g, g); } c.restore(); break; } for (let i = 0; i < 6; i++) { const x = (i - 2.5) * u * 0.034; c.fillStyle = '#152634'; c.beginPath(); c.roundRect(x - u * 0.013, -u * 0.008, u * 0.026, u * 0.075, u * 0.01); c.fill(); c.fillStyle = `rgba(150,225,255,${0.25 + 0.7 * k * (0.7 + 0.3 * sin(ph * 2 + i))})`; c.beginPath(); c.roundRect(x - u * 0.007, 0, u * 0.014, u * 0.058, u * 0.007); c.fill(); } break; }
  }
}

// ── Other animals ────────────────────────────────────────────────────────────
const PADDLES = new Set(['Trilobite', 'Trilobite cousin', 'Great-arm arthropod', 'Spider kin', 'Early arthropod', 'Crustacean kin', 'Lobopodian', 'Radiodont', 'Opabiniid']), WAVES = new Set(['Arrow worm kin', 'Bristle worm', 'Mud worm', 'Our side of the family']);
/** One painted animal along a line. t is its own time in seconds; a sheet plays, a single picture waves and paddles. */
function beast(c: C2, id: string, L: Pt[], len: number, roll: number, t: number, open = false, tall?: (s: number) => number, wash?: string, /** Round 38: the line's colour on a painted (never mated) body. */ hue = 0) {
  const H = len * RATIO[id], an = ANIMS[id], o = open ? pic('e_' + id) : null, w = an ? pic('w_' + id) : null, n = clamp(Math.round(len / 9), 8, 34); let img: HTMLImageElement | null, k: Cut;
  if (w && an && !o) { const f = floor((t / an.secs * 12) % 12 + 12) % 12, fw = w.naturalWidth / 4, fh = w.naturalHeight / 3; img = w; k = { sx: (f % 4) * fw, sy: floor(f / 4) * fh, sw: fw, sh: fh, x0: an.l, x1: an.l + an.w, y0: (an.t - 0.5) * H, h: an.h * H, roll, n, tall }; }
  else { img = o ?? pic('a_' + id); if (!img) return; k = { sx: 0, sy: 0, sw: img.naturalWidth, sh: img.naturalHeight, x0: 0, x1: 1, y0: -H / 2, h: H, roll, n, tall, phase: t, paddle: !an && PADDLES.has(KIN[id]?.name) ? 0.13 : 0 }; }
  const nm = img === w ? 'w_' + id : o ? 'e_' + id : 'a_' + id, im = img;
  lay(c, (wash && tinted(nm, wash, 0.55)) || (hue ? make(nm + '~' + Math.round(hue), im.naturalWidth, im.naturalHeight, (x) => { x.filter = `hue-rotate(${Math.round(hue)}deg)`; x.drawImage(im, 0, 0); }) : img), L, k);
}
/** A picture of an animal in a card: level, alive, not going anywhere. */
export function drawBeast(c: C2, id: string, x: number, y: number, len: number, t: number, open = false) {
  if (BEAST[id].life === 'fixed') { standing(c, id, x, y + len * RATIO[id] / 2, len, t); return; }
  beast(c, id, line(row(x, y, len, SEGS), len, t * 4, ANIMS[id] ? 0.006 : WAVES.has(KIN[id].name) ? 0.03 : 0.01), len, 1, t, open);
}
/** Things with roots. y is the sea floor under them. */
function standing(c: C2, id: string, x: number, y: number, len: number, t: number) {
  const an = ANIMS[id], w = an ? pic('w_' + id) : null, H = len * RATIO[id];
  if (w && an) { const f = floor((t / an.secs * 12) % 12), fw = w.naturalWidth / 4, fh = w.naturalHeight / 3;
    /* Round 100 (R99n): round 97 drew a sheet frame past 1.4x its size from a blurred copy, and round 98's critic called that "a worse trade than the steps it removed". Charnia's sheet is now twice the size (600 px frames) instead, and every sheet is drawn as it is */
    c.drawImage(w, (f % 4) * fw, floor(f / 4) * fh, fw, fh, x - len / 2 + an.l * len, y - H + an.t * H, an.w * len, an.h * H); return; }
  const i = pic('a_' + id); if (!i) return; const n = 14, sh = i.naturalHeight / n, kx = len / i.naturalWidth, ky = H / i.naturalHeight, at = (k: number) => { const up = 1 - k / n; return sin(t * 1.3 + x * 0.01 - up * 1.4) * up * up * H * 0.07; };
  for (let k = 0; k < n; k++) { const a = at(k), b = at(k + 1), over = k < n - 1 ? 1 / ky : 0; c.save(); c.transform(kx, 0, (b - a) / sh, ky, x - len / 2 + a, y - H + k * H / n); c.drawImage(i, 0, k * sh, i.naturalWidth, min(sh + over, i.naturalHeight - k * sh), 0, 0, i.naturalWidth, min(sh + over, i.naturalHeight - k * sh)); c.restore(); }
}

// ── The scene ────────────────────────────────────────────────────────────────
function giants(t: number): string[] { const a = TIERS[min(LAST, t + 1)], b = TIERS[min(LAST, t + 2)]; return [...new Set([a.apex, a.hunters[0], b.apex, a.peers[0]])].filter(Boolean).slice(0, 4); }
/** One weapon going off, as it is drawn. */
interface Blow { part: PartKey; x: number; y: number; a: number; r: number; to?: V[]; t: number; max: number; end?: boolean; f: number; npc?: boolean }
type FxPicture = string | HTMLCanvasElement;
interface Fx { wide?: number; a?: number; x: number; y: number; vx: number; vy: number; r: number; t: number; max: number; color: string; kind: 'blood' | 'bubble' | 'spark' | 'ring' | 'text' | 'bit' | 'wave'; text?: string; /** round 127: a picture left of the words (what was eaten, killed, or hurt you) */ pic?: FxPicture }
const hash = (n: number) => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };

/** A soft fan of light, pointing right: no edge anywhere. */
const beam = (rgb: string) => make('beam' + rgb, 270, 432, (c) => { c.filter = 'blur(16px)'; const g = c.createRadialGradient(32, 216, 6, 32, 216, 205); g.addColorStop(0, `rgba(${rgb},.95)`); g.addColorStop(0.45, `rgba(${rgb},.5)`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.beginPath(); c.moveTo(32, 216); c.arc(32, 216, 205, -0.85, 0.85); c.closePath(); c.fill(); c.filter = 'none'; });
export class Scene { /** round 150: when the dying sea's bloom began to part */ parted?: number; /** round 151: the dying sea's meter on the screen this frame (words are kept off it) */ meter?: { x: number; y: number; w: number; h: number };
  /** round 121: one 2D context to measure words with */ static ruler: CanvasRenderingContext2D | null = null;
  /** Round 85 (R82b, the round 82 critic: "you now: 40 cm" over the Baltic card, "Latouchella You bit it" beside the sea cards): false while a menu is over play; then no word of play is drawn on the sea behind it (floating words, the sizes at a crossing, the labels on animals). */
  words = true;
  /** Round 180: effects drawn though words are off (a replay). */ fxOnly = false;
  cam = { x: 0, y: 0, shake: 0 }; fx: Fx[] = []; snow: { x: number; y: number; z: number }[] = []; big: { id: string; x: number; y: number; v: number; s: number; t: number }[] = []; tier = -1; pull = 1; lift = 0; fade = 0; old: string | null = null; last = ''; z = 1; gore = true; dark = document.createElement('canvas'); flash = 0; /** round 119: seconds the first-sea giant stays in full view after it bites you */ struck = 0; meX = 0; meY = 0; now = 0; shoals: { id: string; x: number; y: number; v: number; n: number; s: number }[] = []; sightNow = 300; mag = 1.3; shift = 0;
  constructor(readonly cv: HTMLCanvasElement, readonly c: C2) { for (let i = 0; i < 130; i++) this.snow.push({ x: random() * 2400, y: random() * 1400, z: 0.4 + random() * 1 }); }
  /** The mutations of the lost line that is about. */
  ghost: ReadonlySet<string> = new Set();
  snap(s: Sim) { this.ghost = new Set(s.run?.relict?.muts ?? []); this.cam.x = s.me.x; this.cam.y = s.me.y; this.fx = []; }
  /** Round 171 (the stand-in: "make the big moments look like a film ... the shots where the camera moves"): one camera move of the sea, on the
   *  game clock: `zoom` times the usual magnification at its height (above 1 a push-in, below a pull-back), the camera drawn `mix` of the way to
   *  (fx, fy) if given, and letterbox bars of `bars` of the screen's height, all eased in over the first quarter and out over the last third. */
  shot: { k: string; t: number; T: number; zoom: number; fx?: number; fy?: number; mix: number; bars: number; took?: boolean; /** round 178: a cut, not a move: in at once, the camera on its subject until the way home */ hard?: boolean } | null = null; /** Round 174: called once a shot, at its height (0.45 of it), before its bars are drawn: the game keeps a frame for the run's epilogue (src/reel.ts) */ onPeak: ((k: string) => void) | null = null; /** Round 175 (the stand-in: "hide the floating body pieces and other clutter in kept frames, the same way the live shots hide the interface"): a frame drawn again to be kept, with no torn meat, sparks, rings, weapons' trails, hurt flicker, floating words or bars */ clean = false; /** Round 175: in a clean frame, the meat of this beast is kept (a fallen giant's body, in slices) */ keepMeat = ''; /** Round 176 (the stand-in: the kept frames should "look like the best stills in the game, not cut-down screen grabs"): while a frame is kept, the camera is put on its subject at this zoom, on a canvas the size of the frame, so the frame is drawn at full detail instead of cut out and enlarged. */ frame: { x: number; y: number; z: number } | null = null; /** the game's speed (1 for a player; the test hook's speed()) */ rate = 1; /** Round 172: the shot's zoom at this moment (1 with no shot). */ camK = 1;
  film(k: string, T: number, zoom: number, o: { x?: number; y?: number; mix?: number; bars?: number; hard?: boolean } = {}) { this.shot = { k, t: 0, T, zoom, fx: o.x, fy: o.y, mix: o.mix ?? 0.5, bars: o.bars ?? 0.11, hard: o.hard }; }
  /** How far into its move the shot is, 0 to 1 and back. */
  shotIn() { const h = this.shot; if (!h) return 0; const a = h.hard ? 1 : min(1, h.t / (h.T * 0.25)), b = min(1, (h.T - h.t) / (h.T * 0.33)), e = (x: number) => x * x * (3 - 2 * x); return e(max(0, min(a, b))); }
  toWorld(px: number, py: number) { return { x: this.cam.x + (px - this.cv.width / 2) / this.z, y: this.cam.y + (py - this.cv.height / 2) / this.z }; }
  toScreen(x: number, y: number) { return { x: (x - this.cam.x) * this.z + this.cv.width / 2, y: (y - this.cam.y) * this.z + this.cv.height / 2 }; }

  blood(x: number, y: number, color: string, n: number, v = 60) { if (!this.gore) { color = '#cfe6e8'; } for (let i = 0; i < n; i++) { const a = random() * 6.28, s = random() * v; this.fx.push({ x, y, vx: cos(a) * s, vy: sin(a) * s, r: 5 + random() * 15, t: 0, max: 1.4 + random() * 2, color, kind: 'blood' }); } }
  bits(x: number, y: number, color: string, n: number, v = 160) { for (let i = 0; i < n; i++) { const a = random() * 6.28, s = 40 + random() * v; this.fx.push({ x, y, vx: cos(a) * s, vy: sin(a) * s, r: 1.5 + random() * 3, t: 0, max: 0.5 + random() * 0.6, color, kind: 'bit' }); } }
  bubbles(x: number, y: number, n: number) { for (let i = 0; i < n; i++) this.fx.push({ x: x + random() * 20 - 10, y: y + random() * 20 - 10, vx: random() * 40 - 20, vy: -20 - random() * 50, r: 2 + random() * 5, t: 0, max: 1 + random() * 1.4, color: '#d8f4ff', kind: 'bubble' }); }
  blows: Blow[] = []; kick: Partial<Record<PartKey, number>> = {};
  /** A weapon goes off. */
  blow(e: { part: PartKey; x: number; y: number; a: number; r: number; to?: V[]; f?: number; end?: boolean; npc?: boolean }) { if (!e.end && !e.npc) this.kick[e.part] = 1;
    /* Round 89 (R86b: your own boom and club fire again and again by themselves, and each fire drew its own arcs, so three to five stacked into a wall round you): a fire of your boom or club while the last one is still being drawn merges into it (the drawing starts again from its start) instead of adding another set. One ring says "it fired" as well as five did. */
    if (!e.npc && (e.part === 'boom' || e.part === 'club')) { const was = this.blows.find((b) => b.part === e.part && !b.npc && b.t < b.max); if (was) { Object.assign(was, { x: e.x, y: e.y, a: e.a, r: e.r, t: Math.min(was.t, was.max * 0.35) }); return; } } this.blows.push({ ...e, f: e.f ?? 0, t: 0, max: { boom: 0.55, arc: 0.22, lash: 0.26, spray: 0.7, mine: 0.5, popper: 0.4, quills: 0.36, blade: 0.22 }[e.part as 'boom'] ?? 0.28 }); if (e.part === 'spray') this.blood(e.x + cos(e.a) * 60, e.y + sin(e.a) * 60, '#b8c83a', 9, 190); if (e.part === 'mine' && e.end) { this.blood(e.x, e.y, '#c2a24a', 10, 200); this.bits(e.x, e.y, '#f2dd9a', 26, 340); } if (e.part === 'popper' && e.end) this.bubbles(e.x, e.y, 16); if (['ram', 'smash', 'club'].includes(e.part)) this.bubbles(e.x + cos(e.a) * 30, e.y + sin(e.a) * 30, 7); if (this.blows.length > 40) this.blows.shift(); }
  /** A call through the water: faint all round, strong one way. */
  wave(x: number, y: number, a: number, near: number, color = '#ffc07a', r = 330) { /* Round 91 (R90a, the round 90 critic: "the first sea is still flooded with big white and pale arcs"): these are the mate call (your ping toward your mate, every 1.1-2 s, and its answer). It was three thick arcs and a full ring each, lit additively, so they read as white walls that hid your animal. Now one thin gold arc; the gold arrow at the screen's edge (main.ts marks()) already points to a mate out of view. */ for (let i = 0; i < 1; i++) this.fx.push({ x, y, vx: 0, vy: 0, r: r * (1 + near * 0.2), t: -i * 0.17, max: 1.5, color, kind: 'wave', a, wide: 0.45 + near * 0.15 }); }
  /** Round 155 (the stand-in: "make the parts do things you can see in play ... A part that only sits there is a stat"): what your parts are
   *  seen doing. hook: grasping hooks close on what you bite and tear a shred from it. sting: a guard polyp flashes and its sting jumps to the
   *  hunter. spark: hard plates turn a bite in a spray of sparks. Each is drawn in the water, under your animal, for under half a second. */
  acts: { k: 'hook' | 'sting' | 'spark' | 'flare' | 'snag'; x: number; y: number; a: number; t: number; max: number; tx?: number; ty?: number; r: number }[] = [];
  act(k: 'hook' | 'sting' | 'spark' | 'flare' | 'snag', x: number, y: number, a: number, r: number, to?: { x: number; y: number }) { if (this.acts.length > 24) this.acts.shift(); this.acts.push({ k, x, y, a, r, t: 0, max: k === 'hook' ? 0.5 : k === 'sting' ? 0.55 : k === 'flare' ? 0.7 : 0.42, ...(to ? { tx: to.x, ty: to.y } : {}) }); }
  /** Round 155: camera distance from Settings (0: the game's own, nearer from the third sea on, where your animal has the most parts). */
  camSet = 0; nearNow = 1;
  private acting(s: Sim, dt: number, over: boolean) {
    const c = this.c, me = s.me, L = me.len; if (!this.words) return; c.save(); if (!over) {
    /* the sucker holds on: a tube from the sucker to what it holds, a cup where it holds, and drops drawn back along it */
    const lc = live(me.g).find((q) => q.k === 'leech'); if (lc && s.deadT <= 0) for (const n of s.npcs) { if (!n.sucked || n.sucked < s.time || n.hp <= 0) continue; const i = Math.round((1 - lc.s) * (me.spine.length - 1)), p = me.spine[clamp(i, 0, me.spine.length - 1)], q = me.spine[clamp(i + 1, 0, me.spine.length - 1)], ang = atan2(p.y - q.y, p.x - q.x) + PI / 2 * (lc.side || 1), sx = p.x + cos(ang) * L * 0.08, sy = p.y + sin(ang) * L * 0.08;
      let tx = n.x, ty = n.y, bd = 1e9; for (const o of n.spine) { const e = hypot(o.x - sx, o.y - sy); if (e < bd) { bd = e; tx = o.x; ty = o.y; } } const k = min(1, (n.sucked - s.time) / 0.4);
      c.lineCap = 'round'; c.globalAlpha = k; c.strokeStyle = '#3a0f14'; c.lineWidth = L * 0.07; c.beginPath(); c.moveTo(sx, sy); c.lineTo(tx, ty); c.stroke(); c.strokeStyle = '#e0707a'; c.lineWidth = L * 0.035; c.stroke();
      c.strokeStyle = '#ffd0d4'; c.lineWidth = L * 0.018; c.beginPath(); c.arc(tx, ty, L * 0.06 * (1 + 0.15 * sin(this.now * 14)), 0, 7); c.stroke();
      c.fillStyle = '#ff3b4a'; for (let j = 0; j < 3; j++) { const u = (this.now * 1.6 + j / 3) % 1; c.beginPath(); c.arc(tx + (sx - tx) * u, ty + (sy - ty) * u, L * 0.022, 0, 7); c.fill(); } c.globalAlpha = 1; }
    /* round 156: your silk thread, glistening, fading as it ages, with dew beads along it; a caught animal shows threads wound on it */
    if (s.thread.length > 1) { c.lineCap = c.lineJoin = 'round'; for (let i = 1; i < s.thread.length; i++) { const a = s.thread[i - 1], b = s.thread[i], k = 1 - (s.time - a.t) / 4; if (hypot(b.x - a.x, b.y - a.y) > 60) continue; c.strokeStyle = `rgba(235,228,255,${0.75 * k})`; c.lineWidth = 2.2; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); if (i % 3 === 0) { c.fillStyle = `rgba(255,255,255,${0.9 * k})`; c.beginPath(); c.arc(b.x, b.y, 2.6, 0, 7); c.fill(); } } }
    for (const n of s.npcs) { if (!n.caught || n.caught < s.time || n.hp <= 0) continue; const k = min(1, (n.caught - s.time) / 0.6), R = n.len * 0.16; c.strokeStyle = `rgba(235,228,255,${0.85 * k})`; c.lineWidth = 1.6; for (let j = 0; j < 4; j++) { const o = n.spine[min(n.spine.length - 1, 1 + j * 2)]; c.beginPath(); c.ellipse(o.x, o.y, R, R * 0.35, j * 0.8 + this.now, 0, 7); c.stroke(); } }
    /* a guard polyp's sting stays on the hunter a moment: magenta welts with white rims */
    for (const n of s.npcs) { if (!n.stung || n.stung < s.time || n.hp <= 0) continue; const k = min(1, (n.stung - s.time) / 0.8), R = max(6, n.len * 0.07); for (let j = 0; j < 3; j++) { const o = n.spine[min(n.spine.length - 1, 1 + j * 2)], a = this.now * 2 + j * 2.1; c.save(); c.translate(o.x, o.y); c.rotate(a); c.globalAlpha = k; c.fillStyle = '#ff4fd8'; c.strokeStyle = '#ffffff'; c.lineWidth = R * 0.22; c.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? R * 0.45 : R; c.lineTo(cos(i * PI / 5) * rr, sin(i * PI / 5) * rr); } c.closePath(); c.fill(); c.stroke(); c.restore(); } }
    c.restore(); return; }
    /* over your animal: a bite at your mouth is under your head otherwise */ for (const f of this.acts) { f.t += dt; const k = f.t / f.max; if (k >= 1) continue; c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
      if (f.k === 'hook') { /* two curved hooks swing shut on the bite, then a shred is torn off and flung */ const shut = min(1, k * 2.6), R = f.r; c.translate(f.x, f.y); c.rotate(f.a); c.globalAlpha = 1 - max(0, k - 0.6) / 0.4;
        for (const sg of [-1, 1]) { const open = (1 - shut) * 0.9; c.save(); c.rotate(sg * (0.45 + open)); c.strokeStyle = '#1c0d08'; c.lineWidth = R * 0.2; c.beginPath(); c.moveTo(-R * 0.9, 0); c.quadraticCurveTo(-R * 0.1, -sg * R * 0.05, R * 0.25, -sg * R * 0.45); c.stroke(); c.strokeStyle = '#ffb35c'; c.lineWidth = R * 0.11; c.stroke(); c.restore(); }
        if (k > 0.3) { const u = (k - 0.3) / 0.7; c.fillStyle = '#9c1b22'; for (let i = 0; i < 4; i++) { const a = PI + (i - 1.5) * 0.35, d = R * (0.4 + 1.6 * u * (0.7 + 0.15 * i)); c.beginPath(); c.ellipse(cos(a) * d, sin(a) * d, R * 0.16, R * 0.08, a, 0, 7); c.fill(); } } }
      else if (f.k === 'sting') { /* the polyp flashes; its sting jumps to the hunter in a crooked line; a burst where it lands */ c.globalCompositeOperation = 'lighter'; const R = f.r, fl = 1 - k, g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, R * 2.2); g.addColorStop(0, `rgba(255,240,255,${fl})`); g.addColorStop(0.4, `rgba(255,90,220,${0.8 * fl})`); g.addColorStop(1, 'rgba(255,60,200,0)'); c.fillStyle = g; c.beginPath(); c.arc(f.x, f.y, R * 2.2, 0, 7); c.fill();
        if (f.tx !== undefined && f.ty !== undefined) { for (const [col, w] of [['rgba(255,80,220,.7)', R * 0.35], ['rgba(255,245,255,.95)', R * 0.12]] as const) { c.strokeStyle = col; c.lineWidth = w * fl; c.beginPath(); c.moveTo(f.x, f.y); for (let i = 1; i <= 5; i++) { const u = i / 5; c.lineTo(f.x + (f.tx - f.x) * u + (i < 5 ? sin(i * 7.3 + f.x) * R * 0.5 : 0), f.y + (f.ty - f.y) * u + (i < 5 ? cos(i * 5.1 + f.y) * R * 0.5 : 0)); } c.stroke(); }
          c.strokeStyle = `rgba(255,120,230,${fl})`; c.lineWidth = R * 0.25; c.beginPath(); c.arc(f.tx, f.ty, R * (0.5 + 1.8 * k), 0, 7); c.stroke(); } }
      else if (f.k === 'flare') { /* the threat crest: a red fan of rays thrown at the hunter, and a ring round it where it balks */ c.globalCompositeOperation = 'lighter'; const R = f.r * (0.3 + 0.7 * k); for (let i = -3; i <= 3; i++) { const a = f.a + i * 0.16; c.strokeStyle = `rgba(255,${80 + 20 * abs(i)},60,${0.8 * (1 - k)})`; c.lineWidth = 6 * (1 - k) + 1.5; c.beginPath(); c.moveTo(f.x + cos(a) * R * 0.25, f.y + sin(a) * R * 0.25); c.lineTo(f.x + cos(a) * R, f.y + sin(a) * R); c.stroke(); }
        if (f.tx !== undefined && f.ty !== undefined) { c.strokeStyle = `rgba(255,120,80,${0.9 * (1 - k)})`; c.lineWidth = 4; c.beginPath(); c.arc(f.tx, f.ty, 20 + 40 * k, 0, 7); c.stroke(); } }
      else if (f.k === 'snag') { /* the thread catches: a bright knot where it holds */ c.globalCompositeOperation = 'lighter'; const R = f.r * (0.6 + 1.2 * k); c.strokeStyle = `rgba(240,230,255,${1 - k})`; c.lineWidth = 2.5; for (let i = 0; i < 8; i++) { const a = i * PI / 4 + k; c.beginPath(); c.moveTo(f.x + cos(a) * R * 0.3, f.y + sin(a) * R * 0.3); c.lineTo(f.x + cos(a) * R, f.y + sin(a) * R); c.stroke(); } c.beginPath(); c.arc(f.x, f.y, R * 0.45, 0, 7); c.stroke(); }
      else { /* sparks off a plate: short bright streaks out from where the bite landed, and the plate's edge lit */ c.globalCompositeOperation = 'lighter'; const R = f.r; for (let i = 0; i < 12; i++) { const a = f.a + (i / 12 - 0.5) * 3.4 + sin(i * 9.1) * 0.2, d0 = R * (0.2 + 1.4 * k), d1 = d0 + R * 0.5 * (1 - k); c.strokeStyle = i % 3 ? `rgba(255,230,140,${1 - k})` : `rgba(255,255,255,${1 - k})`; c.lineWidth = R * 0.09; c.beginPath(); c.moveTo(f.x + cos(a) * d0, f.y + sin(a) * d0); c.lineTo(f.x + cos(a) * d1, f.y + sin(a) * d1); c.stroke(); }
        c.strokeStyle = `rgba(255,250,220,${0.9 * (1 - k)})`; c.lineWidth = R * 0.12; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + f.a; c.lineTo(f.x + cos(a) * R * 0.55, f.y + sin(a) * R * 0.55); } c.closePath(); c.stroke(); }
      c.restore(); }
    this.acts = this.acts.filter((f) => f.t < f.max); c.restore();
  }
  private war(s: Sim, dt: number) {
    const c = this.c; for (const k in this.kick) this.kick[k as PartKey] = max(0, this.kick[k as PartKey]! - dt * 3.4); if (!this.clean) this.acting(s, dt, false) /* round 175 */;
    /* round 55: the Stentor's crown: while the hunters still run from you, a gold ring of beating cilia round your head */ if (s.crownT > 0 && s.deadT <= 0) { const h = s.me.spine[0], R = s.me.len * 0.42, k = min(1, s.crownT / 3); c.save(); c.translate(h.x, h.y); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(255,212,110,${0.55 * k})`; c.lineWidth = 3; for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2 + this.now * 0.6, w = 0.22 * sin(this.now * 9 + i); c.beginPath(); c.moveTo(cos(a) * R, sin(a) * R); c.lineTo(cos(a + w) * R * 1.32, sin(a + w) * R * 1.32); c.stroke(); } c.strokeStyle = `rgba(255,226,150,${0.7 * k})`; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, R, 0, PI * 2); c.stroke(); c.restore(); }
    for (const m of s.mines) { c.save(); c.translate(m.x, m.y + sin(this.now * 1.6 + m.x) * 4); c.globalAlpha = min(1, m.t / 2); const g = 34 + 5 * sin(this.now * 5); c.globalCompositeOperation = 'lighter'; c.drawImage(puff('#e8b040'), -g, -g, g * 2, g * 2); c.globalCompositeOperation = 'source-over'; icon(c, 'mine', 40, this.now * 2, m.f); c.restore(); }
    if (s.deadT <= 0) for (const g of guards(s)) { const me = s.me.spine[6]; c.save(); c.translate(g.x, g.y); c.rotate(atan2(g.y - me.y, g.x - me.x) + PI / 2); const k = 1 + 0.35 * sin((this.kick.guard ?? 0) * PI); c.scale(k, k); icon(c, 'guard', 40 * SCALE[g.size], this.now * 4, g.f); c.restore(); }
    for (const q of s.shots) { c.save(); c.translate(q.x, q.y); c.rotate(atan2(q.vy, q.vx)); if (q.part === 'popper') { const r = 13 + 2 * sin(this.now * 30); c.globalCompositeOperation = 'lighter'; c.drawImage(puff('#bfeaff'), -r * 1.8, -r * 1.8, r * 3.6, r * 3.6); c.strokeStyle = 'rgba(235,252,255,.9)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); } else { const L = q.f === 2 ? 46 : q.f === 1 ? 26 : 36; c.globalAlpha = 0.35; c.fillStyle = '#e8f6ff'; c.beginPath(); c.moveTo(0, -2); c.lineTo(-L * 3, 0); c.lineTo(0, 2); c.fill(); c.globalAlpha = 1; c.fillStyle = '#f1e6cc'; c.strokeStyle = '#2a1a10'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(L * 0.5, 0); c.lineTo(L * 0.1, -L * 0.14); c.lineTo(L * 0.16, -2); c.lineTo(-L * 0.5, -1.6); c.lineTo(-L * 0.5, 1.6); c.lineTo(L * 0.16, 2); c.lineTo(L * 0.1, L * 0.14); c.closePath(); c.fill(); c.stroke(); } c.restore(); }
    for (const b of this.blows) {
      b.t += dt; const k = b.t / b.max; if (k >= 1) continue; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; /* Round 88: every weapon effect another animal fires is faint (round 87 did only the boom; a club's 26 px swing still walled you in) */ if (b.npc && b.part !== 'boom') c.globalAlpha = 0.3; const out = 1 - (1 - k) ** 2;
      if (b.part === 'arc') { let p = { x: b.x, y: b.y }; for (const q of b.to ?? []) for (const [col, w] of [['rgba(80,170,255,.5)', 9], ['rgba(235,250,255,.95)', 2.6]] as const) { c.strokeStyle = col; c.lineWidth = w * (1 - k); c.beginPath(); c.moveTo(p.x, p.y); for (let i = 1; i < 7; i++) c.lineTo(p.x + (q.x - p.x) * i / 7 + (random() - 0.5) * 32, p.y + (q.y - p.y) * i / 7 + (random() - 0.5) * 32); c.lineTo(q.x, q.y); c.stroke(); if (w < 5) p = q; } }
      else if (b.part === 'lash' || b.part === 'leech') { c.globalCompositeOperation = 'source-over'; for (const q of b.to ?? []) { const h = sin(min(1, k * 1.5) * PI), X = b.x + (q.x - b.x) * h, Y = b.y + (q.y - b.y) * h, n = hypot(q.x - b.x, q.y - b.y) * 0.3 * (1 - h), a = atan2(q.y - b.y, q.x - b.x) + PI / 2; for (const [col, w] of [['#2a1510', 9], [b.part === 'lash' ? '#e9c9d8' : '#d8a0a0', 5.5]] as const) { c.strokeStyle = col; c.lineWidth = w * (1 - k * 0.5); c.beginPath(); c.moveTo(b.x, b.y); c.quadraticCurveTo((b.x + X) / 2 + cos(a) * n, (b.y + Y) / 2 + sin(a) * n, X, Y); c.stroke(); } } }
      else if (b.part === 'boom') { /* Round 87 (R86b, the round 86 critic: "The white sound-wave arcs swamp the screen in most play frames and hide my animal"): five white arcs 12 px thick, from every animal that had a boom. Now yours: three, 6 px; another animal's: three thin faint ones, tinted, so they read as its shout and never cover you. */ /* Round 88: only you and your young fire weapons (war.ts stepArms), so these arcs are almost always YOUR boom, firing by itself: lighter still, and no arc inside 60 px of where it starts, so it never lies across your own head */ const n = 3, A = b.npc ? 0.28 : 0.42, Wd = b.npc ? 2.5 : 3.5; for (let i = 0; i < n; i++) { const q = out - i * 0.16; if (q <= 0 || b.r * q < 60) continue; c.strokeStyle = b.npc ? `rgba(170,215,235,${A * (1 - k)})` : `rgba(210,240,255,${A * (1 - k)})`; c.lineWidth = Wd * (1 - k) + 1; c.beginPath(); c.arc(b.x, b.y, b.r * q, b.a - 0.7, b.a + 0.7); c.stroke(); } }
      else if (b.part === 'club') { /* round 89: 26 px to 10, and fainter: the swing's edge, not a wall */ c.strokeStyle = `rgba(255,240,205,${0.5 * (1 - k)})`; c.lineWidth = 10 * (1 - k); c.beginPath(); c.arc(b.x, b.y, b.r * 0.75, b.a - 2 + out * 0.8, b.a - 2 + out * 4); c.stroke(); }
      else if (b.part === 'quills') { c.globalCompositeOperation = 'source-over'; for (let i = 0; i < 22; i++) { const a = b.a + i / 22 * 6.283, r0 = b.r * (0.2 + 0.75 * out), r1 = r0 + 30 * (1 - k * 0.6); c.strokeStyle = `rgba(30,16,10,${1 - k})`; c.lineWidth = 4.5; c.beginPath(); c.moveTo(b.x + cos(a) * r0, b.y + sin(a) * r0); c.lineTo(b.x + cos(a) * r1, b.y + sin(a) * r1); c.stroke(); c.strokeStyle = `rgba(244,234,208,${1 - k})`; c.lineWidth = 2.4; c.stroke(); } }
      else if (b.part === 'blade') { c.strokeStyle = `rgba(255,255,255,${1 - k})`; c.lineWidth = 7 * (1 - k); c.beginPath(); c.arc(b.x, b.y, 34, b.a - 1.5 + out, b.a + out); c.stroke(); }
      else if (b.end) { const R = b.r * out; c.globalAlpha = (1 - k) * 0.8; c.drawImage(puff(b.part === 'mine' ? '#ffcf6a' : '#d8f4ff'), b.x - R, b.y - R, R * 2, R * 2); c.globalAlpha = 1; c.strokeStyle = `rgba(255,255,255,${0.9 * (1 - k)})`; c.lineWidth = 7 * (1 - k); c.beginPath(); c.arc(b.x, b.y, R, 0, 7); c.stroke(); if (k < 0.3) this.star(b.x, b.y, 70, 0.3 - k); }
      else if (b.part === 'ram' || b.part === 'smash') { const X = b.x + cos(b.a) * b.r * 0.7, Y = b.y + sin(b.a) * b.r * 0.7; this.star(X, Y, b.part === 'smash' ? 78 : 60, (1 - k) * 0.9); c.strokeStyle = `rgba(255,250,230,${0.8 * (1 - k)})`; c.lineWidth = 6 * (1 - k); c.beginPath(); c.arc(X, Y, 52 * out + 8, 0, 7); c.stroke(); }
      c.restore();
    }
    this.blows = this.blows.filter((b) => b.t < b.max);
  }
  /** A flash with points: where something hit very hard. */
  star(x: number, y: number, r: number, a: number) { const c = this.c; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = clamp(a, 0, 1); c.fillStyle = '#fff6da'; c.beginPath(); for (let i = 0; i < 16; i++) { const q = i / 16 * 6.283, R = i % 2 ? r * 0.2 : r * (0.6 + 0.4 * hash(i + x)); c.lineTo(x + cos(q) * R, y + sin(q) * R); } c.closePath(); c.fill(); c.restore(); }
  /** Smelled, not seen: thin red trails from what is bleeding to a nose that can follow them. */
  trails(s: Sim, dt: number) {
    const R = s.me.st.scent; if (!R || s.deadT > 0) return; const me = s.me.spine[0], c = this.c, go: V[] = [...s.npcs.filter((n) => n.hp > 0 && (n.hp < n.max * 0.99 || n.bleed > 0) && n.b.life !== 'fixed'), ...s.scents].filter((p) => { const d = hypot(p.x - me.x, p.y - me.y); return d < R && d > 150; }).sort((a, b) => hypot(a.x - me.x, a.y - me.y) - hypot(b.x - me.x, b.y - me.y)).slice(0, 4);
    c.save(); for (const p of go) { const d = hypot(p.x - me.x, p.y - me.y), a = atan2(p.y - me.y, p.x - me.x), n = min(26, floor(d / 34)); for (let i = 1; i < n; i++) { const u = (i + (1 - (this.now * 0.9) % 1)) / n, q = u * min(d, 900), w = sin(u * 9 + this.now * 1.2 + p.x * 0.01) * 24 * u; c.globalAlpha = 0.34 * (1 - d / R * 0.6) * sin(min(1, u * 1.2) * PI); const r = 13 + 9 * sin(i * 1.7); c.drawImage(puff('#e0263a'), me.x + cos(a) * q - sin(a) * w - r, me.y + sin(a) * q + cos(a) * w - r, r * 2, r * 2); } } c.restore(); void dt;
  }
  ring(x: number, y: number, r: number, color: string) { this.fx.push({ x, y, vx: 0, vy: 0, r, t: 0, max: 0.5, color, kind: 'ring' }); }
  /** Round 70 (the critic: "the game keeps writing on top of itself ... '+1.4' floating numbers, 'not food for you' labels ... stack over the
   *  animal and over each other"): a number lands on one already rising near it and they become one sum; the same words within reach are
   *  not written twice; and nothing floats up while you outgrow a sea (its banner and your sizes are the words then). */
  /** Round 127 (R126a, the round 126 cold critic: "I often couldn't tell what I was eating, what I had killed or why my numbers changed"): a word with the picture
   *  of what it was (eaten, killed, or what hurt you), left of its number. Held out of the word pass and drawn last, over round 119's giant. */
  held: Fx[] = []; heldT?: DOMMatrix;
  // A sibling or lost line has no species plate. Freeze its own body at the hit,
  // so the portrait survives the attacker and costs one render per bite.
  attacker(g: Genome, sibling?: boolean) {
    const k = document.createElement('canvas'); k.width = 160; k.height = 100;
    drawBody(k.getContext('2d')!, { ...straight(g, 80, 50, 120 / g.len), amp: 0, look: sibling ? undefined : this.ghost }, 0);
    return k;
  }
  heldWords() { const c = this.c; /* round 151 (the stand-in on round 150: "keep the '+N eaten' labels off the meter"): a pill that would sit on the dying sea's meter goes just under it */ const M = this.meter, T = this.heldT ?? new DOMMatrix(); if (M) for (const f of this.held) { const p = T.transformPoint(new DOMPoint(f.x, f.y)); if (p.y > M.y - 34 && p.y < M.y + M.h + 30 && p.x > M.x - 160 && p.x < M.x + M.w + 160) f.y += (M.y + M.h + 34 - p.y) / (T.d || 1); }
    for (const f of this.held) { const k = f.t / f.max, i = typeof f.pic === 'string' ? pic(f.pic) : f.pic; c.save(); if (this.heldT) c.setTransform(this.heldT); c.globalAlpha = 1 - k * k; c.font = '600 17px Bahnschrift, "Segoe UI", sans-serif'; c.lineWidth = 4; c.strokeStyle = 'rgba(2,12,16,.75)'; const tw = c.measureText(f.text!).width, bw = 44, bh = 40, x0 = f.x - ((i ? bw + 8 : 0) + tw) / 2, cy = f.y - 6;
      /* a dark pill behind it, so it reads over busy rock and over the giant */ c.fillStyle = 'rgba(2,12,16,.72)'; c.beginPath(); c.roundRect(x0 - 8, cy - bh / 2 - 4, (i ? bw + 8 : 0) + tw + 16, bh + 8, 14); c.fill();
      /* Round 128 (R127a: in round 127 the picture was drawn UNDER the pill, a dark smudge, and a glass animal vanished): the picture sits on a pale disc of its own, drawn last, with a dark edge round its shape */
      if (i) { const ccx = x0 + bw / 2, g = c.createRadialGradient(ccx, cy, 4, ccx, cy, bh / 2 + 2); g.addColorStop(0, 'rgba(150,190,188,.95)'); g.addColorStop(0.75, 'rgba(92,136,140,.92)'); g.addColorStop(1, 'rgba(46,80,86,.9)'); c.fillStyle = g; c.beginPath(); c.arc(ccx, cy, bh / 2 + 2, 0, Math.PI * 2); c.fill();
        /* a very long animal (over 3 to 1: Protohertzina, 560 by 158) shows its head end, the right 55% of its picture (animals are drawn facing right) */ const sw0 = i.width / i.height > 3 ? i.width * 0.55 : i.width, sx0 = i.width - sw0;
        const s = Math.min(0.92 * bh / Math.sqrt(sw0 * i.height), 1.7 * bh / Math.max(sw0, i.height)) /* by its area, not its longest side: a long thin one stays big enough to see, its ends cut by the disc */, iw = sw0 * s, ih = i.height * s; c.save(); c.beginPath(); c.arc(ccx, cy, bh / 2 + 2, 0, Math.PI * 2); c.clip(); /* its shape outlined in dark first (a glass animal is pale on pale), then the picture twice, so a see-through one is not faint */ c.filter = 'brightness(0)'; c.globalAlpha *= 0.85; for (const [ox, oy] of [[-1.6, 0], [1.6, 0], [0, -1.6], [0, 1.6], [-1.1, -1.1], [1.1, 1.1], [-1.1, 1.1], [1.1, -1.1]]) c.drawImage(i, sx0, 0, sw0, i.height, ccx - iw / 2 + ox, cy - ih / 2 + oy, iw, ih); c.filter = 'none'; c.globalAlpha /= 0.85; for (let q = 0; q < 2; q++) c.drawImage(i, sx0, 0, sw0, i.height, ccx - iw / 2, cy - ih / 2, iw, ih); c.restore(); }
      c.textAlign = 'left'; const tx = x0 + (i ? bw + 8 : 0); c.strokeText(f.text!, tx, f.y); c.fillStyle = f.color; c.fillText(f.text!, tx, f.y); c.restore(); } this.held = []; }
  /** Round 128 (R127a: two words that came together overlapped, "+5 DNA" half under "+1 eaten", and "thrown off" crossed a pill): a word's box, a pill's
   *  taller than a plain word's; each frame, any two words whose boxes touch are pushed apart, the higher one up. */
  static box(f: Fx) { const m = (Scene.ruler ??= document.createElement('canvas').getContext('2d')!); m.font = '600 17px Bahnschrift, "Segoe UI", sans-serif'; const w = m.measureText(f.text ?? '').width + (f.pic ? 52 + 16 : 4); return { l: f.x - w / 2, r: f.x + w / 2, t: f.y - (f.pic ? 31 : 15), b: f.y + (f.pic ? 19 : 6) }; }
  apart() { const ws = this.fx.filter((f) => f.kind === 'text' && f.t < f.max).sort((a, b) => b.y - a.y); for (let k = 0; k < 3; k++) for (let i = 0; i < ws.length; i++) for (let j = i + 1; j < ws.length; j++) { const a = Scene.box(ws[i]), b = Scene.box(ws[j]); if (a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b) ws[j].y -= b.b - a.t + 3; } }
  /** Round 135 (a real-time run: '+29 eaten' and '+5 DNA' over 'Timorebestia killed you'): until this time no new words or pills, so the death's line reads alone. */ hushText = 0;
  /** Jan 2 2027 (a real-time run, frame 145: '+0.9 eaten' on 'Lyrarapax killed you', '+0.6 eaten' on Houcaris's bar): the page's boxes no word may sit on (main.ts gives the banner, the era line and the giant's bar while they show) */ keepOut: () => DOMRect[] = () => [];
  /** each frame: a word that touches a keepOut box goes just below it */ clearBands() {
    const boxes = this.keepOut(); if (!boxes.length) return; const cr = this.cv.getBoundingClientRect(); if (!cr.width) return; const k = this.cv.width / cr.width;
    for (const f of this.fx) { if (f.kind !== 'text' || f.t >= f.max) continue; const p = this.toScreen(f.x, f.y), hw = (f.pic ? 140 : 70) * k, hh = (f.pic ? 44 : 18) * k;
      for (const b of boxes) { const l = (b.left - cr.left) * k - 8 * k, r = (b.right - cr.left) * k + 8 * k, t = (b.top - cr.top) * k - 6 * k, bt = (b.bottom - cr.top) * k + 14 * k;
        if (p.x + hw > l && p.x - hw < r && p.y + hh > t && p.y - hh < bt) { p.y = bt + hh; f.y = this.toWorld(p.x, p.y).y; } } } }
  text(x: number, y: number, text: string, color: string, art?: FxPicture) { if ((this.sea?.crossT ?? 0) > 0 || performance.now() < this.hushText) return; const n = /^\+(\d+(?:\.\d+)?)( eaten)?$/.exec(text); /* round 105 (R102b): '+2 eaten' merges as '+2' did */
    /* round 78a: a word never lands on your own animal: one that would is set just above it, and no more than two words stay near it */ const me = this.sea?.me; if (me && this.sea!.deadT <= 0) { const m = me.spine[5], r = me.len * 0.55 + 16; if (Math.hypot(x - m.x, y - m.y) < r) y = m.y - r - 6; const near = this.fx.filter((f) => f.kind === 'text' && !f.pic && f.t < f.max && Math.hypot(f.x - m.x, f.y - m.y) < r + 160); /* round 127: a word with a picture (what you ate, killed, or what hurt you) is not ended by later words */ if (near.length >= 2) near.sort((a, b) => b.t - a.t)[0].t = near[0].max; }
    for (const f of this.fx) { if (f.kind !== 'text' || f.t > f.max * 0.7 || Math.hypot(f.x - x, f.y - y) > (n ? (art ? 220 : 90) : 220)) continue; /* round 128: a word with a picture may have been pushed up out of the way, so the same picture adds up from further */ const m = n && f.pic === art && /^\+(\d+(?:\.\d+)?)( eaten)?$/.exec(f.text ?? ''); /* round 127: only with the same picture */
      if (m) { f.x = x; f.y = y; /* round 129 (Collins, Dec 25 2026: "things are just popping when they are half way across the screen from me": round 128 let a bite add to a word up to 220 units off and restart it there, behind you): the word moves to the new bite */ const v = +m[1] + +n![1]; f.text = '+' + (v >= 10 ? Math.round(v) : +v.toFixed(1)) + (n![2] ?? ''); /* round 105: '+4', never '+4.0' */ f.t = Math.min(f.t, 0.25); return; } if (!n && f.text === text) return; }
    /* different words that would land on each other stack, one line above. Round 121 (R118c, round 118's critic: "two pop-ups printed on top of each other: 'Algae: not +2 eaten you'"): words are
       measured, not taken as 110 wide, so a long line and a short one beside it count as touching; a word in the way puts this one just above it, four times at most, and if it still has no room, the words in its way end now */
    const wide0 = (s: string) => { const m = (Scene.ruler ??= document.createElement('canvas').getContext('2d')!); m.font = '600 17px Bahnschrift, "Segoe UI", sans-serif'; return m.measureText(s).width; }, wide = (s: string, p?: FxPicture) => wide0(s) + (p ? 58 : 0) /* round 127: a word's picture is part of its width */, w = wide(text, art);
    const hits = () => this.fx.filter((f) => f.kind === 'text' && f.t < f.max && Math.abs(f.y - y) < (f.pic ? 26 : 11) + (art ? 26 : 11) && Math.abs(f.x - x) < (wide(f.text ?? '', f.pic) + w) / 2 + 10); /* round 128: a pill is taller */
    for (let i = 0, h = hits(); i < 4 && h.length; i++, h = hits()) y = Math.min(...h.map((f) => f.y - (f.pic ? 26 : 11))) - (art ? 26 : 11) - 4; const still = hits(); if (still.length) { for (const f of still) if (!f.pic) f.t = f.max; }
    this.fx.push({ x, y, vx: 0, vy: -34, r: 17, t: 0, max: art ? 1.6 : 1.1, color, kind: 'text', text, pic: art }); }

  draw(s: Sim, dt: number, o: { still?: boolean } = {}) {
    const { c, cv } = this, me = s.me, W = cv.width, H = cv.height, T = s.T; /* In an ice wave the camera pulls back, so the ice above and the dead water below are both on screen: you see the trap close. */ const crossing = !!s.fork && s.deadT <= 0; this.pull += ((crossing ? 0.6 : s.ice && !s.ice.calm ? 0.72 : 1) - this.pull) * min(1, dt * (crossing ? 1.6 : 0.7)); this.nearNow += ((this.camSet || (s.tier >= 2 ? 1.25 : 1)) - this.nearNow) * min(1, dt * 1.2); if (this.shot && (this.shot.t += dt * this.rate) >= this.shot.T) this.shot = null; const se = this.shotIn(); this.camK = this.shot ? 1 + (this.shot.zoom - 1) * se : 1; /* round 172 (the stand-in: "you still see a game screen, not a film shot"): through a shot the frame holds the animal and the water: no labels, cards of animals met, floating words or markers (main.ts fades the panels with body.cine) */ if (se > 0.1) this.words = false; const mag = this.mag * this.pull * this.nearNow * (this.shot ? 1 + (this.shot.zoom - 1) * se : 1) /* round 171: a shot's push-in or pull-back */ /* round 155 (the stand-in: "at about 150 px long, the animal is too small for its parts. Try a closer default camera in later seas"): Settings' Camera, or nearer from the third sea */; this.z = this.frame ? this.frame.z : H / VIEW_H * mag; const z = this.z;
    if (this.tier !== s.tier) { this.old = this.tier >= 0 && this.last ? this.last : null; this.last = T.bg; this.tier = s.tier; this.fade = this.old ? 1 : 0; this.big = giants(s.tier).map((id, i) => ({ id, x: i * 1500 - 1800 + random() * 500, y: -300 + random() * 500, v: (random() < 0.5 ? -1 : 1) * (14 + random() * 16), s: 620 + random() * 420, t: random() * 9 })); const small = [...T.small, ...T.peers].filter((i) => BEAST[i].life === 'swim' || BEAST[i].life === 'drift'); this.shoals = small.length ? [0, 1, 2].map((i) => ({ id: small[floor(random() * small.length)], x: i * 900 + random() * 400, y: -500 + random() * 700, v: (i % 2 ? -1 : 1) * (30 + random() * 24), n: 9 + floor(random() * 9), s: 12 + random() * 10 /* round 115 (R114a): far behind the play, so smaller than anything you can bite (was 26 to 50) */ })) : []; }
    this.sea = s; this.dt = dt; this.now += dt; this.meX = me.spine[3].x; this.meY = me.spine[3].y;
    this.fade = this.shot?.k === 'sea' ? 0 /* round 174 (the stand-in: in the wide shot the scenery looked "see-through, like a double exposure"): the old sea's painting was still dissolving away over the new one, and the middle distance came in under it; a new sea's held shot is a cut to it */ : max(0, this.fade - dt / 3); this.flash = max(0, this.flash - dt * 3); this.struck = max(0, this.struck - dt);
    if (!o.still) { const k = 1 - Math.pow(0.004, dt), mid = me.spine[5]; this.cam.x += (mid.x + me.vx * 0.28 - this.shift - this.cam.x) * k; this.cam.y += (mid.y + me.vy * 0.2 - this.cam.y) * k; if (hypot(mid.x - this.cam.x, mid.y - this.cam.y) > 1500) this.snap(s); if (this.shot?.fx !== undefined) { const m = this.shot.mix * se, tx = mid.x + (this.shot.fx - mid.x) * m, ty = mid.y + (this.shot.fy! - mid.y) * m; this.cam.x += (tx - this.cam.x) * min(1, k * 3); this.cam.y += (ty - this.cam.y) * min(1, k * 3); } /* round 171: a shot frames its subject with you */ }
    /* round 78a: on the floor the camera may go lower (the ground is drawn 300 below it), so your animal sits clear of the bottom fifth, where the health, the eaten bar, DNA and the hints are: it used to sit under them (s01a-mud) */ const hv = VIEW_H / 2 / mag; this.cam.y = clamp(this.cam.y, TOP + hv - 160, FLOOR - hv + max(150, min(280, hv * 0.46 + 40)));
    /* round 178: a cut holds its subject exactly, past the clamp (a pair at the seabed was pushed to the bottom edge) */ if (!this.frame && this.shot?.hard && this.shot.fx !== undefined && this.shot.t < this.shot.T * 0.67) { this.cam.x = this.shot.fx; this.cam.y = this.shot.fy!; }
    /* round 176: a kept frame is composed by the camera itself, on its subject */ if (this.frame) { this.cam.x = this.frame.x; this.cam.y = this.frame.y; } this.cam.shake = max(0, this.cam.shake - dt * 30); const sx = this.frame ? 0 : (random() - 0.5) * this.cam.shake, sy = this.frame ? 0 : (random() - 0.5) * this.cam.shake;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.imageSmoothingQuality = 'medium';
    this.back(T.bg, 1, W, H); if (this.old && this.fade > 0) this.back(this.old, this.fade, W, H);
    this.rays(W, H, 1 - T.murk * 1.1);
    // Giants of the time to come, far off in the water.
    const vw = W / z; c.save(); c.setTransform(z, 0, 0, z, W / 2, H / 2); const span = vw + 2600;
    for (const b of this.big) { b.t += dt; b.x += b.v * dt; const i = this.far(b.id, T.tint); if (!i) continue; let X = (b.x - this.cam.x * 0.3) % span; if (X < 0) X += span; X -= span / 2; const Y = b.y - this.cam.y * 0.25 + sin(b.t * 0.3) * 30, w = b.s, h = w * RATIO[b.id]; c.save(); c.globalAlpha = 0.34 * (1 - this.fade); c.translate(X, Y); c.rotate(sin(b.t * 0.5) * 0.05); c.scale(b.v < 0 ? -1 : 1, 1); c.drawImage(i, -w / 2 - w * 0.07, -h / 2 - w * 0.07, w * 1.14, h + w * 0.14); c.restore(); }
    this.school(dt, T.tint, span, vw); c.restore(); this.middle(T.bg, T.tint, 1 - this.fade, W, H); if (s.terror) { c.setTransform(1, 0, 0, 1, 0, 0); far(c, s.terror, W, H, this.now); }
    c.setTransform(z, 0, 0, z, W / 2 - (this.cam.x + sx) * z, H / 2 - (this.cam.y + sy) * z);
    const L = this.cam.x - vw / 2 - 60, R = this.cam.x + vw / 2 + 60, U = this.cam.y - hv - 60, D = this.cam.y + hv + 60;
    this.floor(T.props, L, R, D, s);
    if (U < TOP + 500) { const g = c.createLinearGradient(0, TOP - 100, 0, TOP + 480); g.addColorStop(0, 'rgba(235,255,250,.75)'); g.addColorStop(0.18, 'rgba(190,240,240,.28)'); g.addColorStop(1, 'rgba(190,240,240,0)'); c.fillStyle = g; c.fillRect(L, TOP - 300, R - L, 800); }
    if (U < TOP + 130) this.ripple(L, R);
    if (T.water.lid || s.ice) this.cover(s, T.water.lid || 'ice', L, R, U);
    this.motes(dt, vw);
    for (const f of s.food) if (!f.rich && !(this.clean && ((f.kind === 'meat' && f.beast !== this.keepMeat) || f.kind === 'part' /* round 176: a part's prize glow and rays read as pale see-through panes in a still */)) && f.x > L && f.x < R && f.y > U && f.y < D) this.food(f, s);
    for (const k of s.clouds) if (!k.ink) { this.cloud(k.x, k.y, k.r, '#8fb82e', 0.3 * min(1, k.t)); this.cloud(k.x + 9, k.y - 7, k.r * 0.6, '#d2ee7a', 0.22 * min(1, k.t)); }
    const vis = s.npcs.filter((n) => n.x > L - n.len && n.x < R + n.len && n.y > U - n.len && n.y < D + n.len).sort((a, b) => b.len - a.len);
    if (D > FLOOR - 40) { for (const n of vis) if (n.b.life !== 'fixed' && !n.frozen) this.shade(n.x, n.y, n.len); this.shade(me.spine[6].x, me.spine[6].y, me.len); }
    // The same painted plankton that drifts free when the swimmers scatter.
    if (s.me.st.plant) for (const n of vis) if (s.feeding(n)) {
      const i = pic(n.id % 2 ? 'f_plankton' : 'f_plankton2');
      if (!i) continue;
      const t = s.time * 2 + n.phase, x = n.x - cos(n.a) * n.len * 0.55, y = n.y - sin(n.a) * n.len * 0.55;
      c.save(); c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 0.42 + 0.2 * sin(t);
      c.drawImage(puff('#59eac1'), x - 38, y - 26, 76, 52);
      c.globalAlpha = 0.9;
      c.drawImage(i, x - 12 + 6 * sin(t), y - 12 + 8 * cos(t), 24, 24);
      c.restore();
    }
    this.gaze(s, vis);
    for (const q of s.scents) if (q.big && q.t < 20) for (let i = 0; i < 5; i++) this.cloud(q.x + cos(i * 2.2) * (30 + q.t * 9), q.y + sin(i * 1.7) * (20 + q.t * 5), 60 + q.big * 16 + q.t * 8, this.gore ? '#8e1420' : '#9fc0c4', 0.3 * (1 - q.t / 20));
    this.trails(s, dt);
    for (const n of vis) this.npc(n);
    // Round 126: meat torn off the spent first-sea giant (round 125) is drawn over the animals, on a warm glow, a third larger: under the giant's body it could not be seen
    for (const f of s.food) if (f.rich && !this.clean && f.x > L && f.x < R && f.y > U && f.y < D) { const t = s.time * 5 + f.id; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.55 + 0.2 * sin(t); c.drawImage(puff('#ff8a4a'), f.x - 34, f.y - 34, 68, 68); c.restore(); c.save(); c.translate(f.x, f.y); c.scale(1.35, 1.35); c.translate(-f.x, -f.y); this.food(f, s); c.restore(); }
    const targets = [];
    const k = VIEW_H / H * z, width = vw * k;
    const screen = (p: V) => ({ x: (p.x - this.cam.x - sx) * k + width / 2, y: (p.y - this.cam.y - sy) * k + VIEW_H / 2 });
    c.save(); c.font = '600 16px "Segoe UI", sans-serif'; c.textAlign = 'center';
    for (const n of vis) {
      const hit = me.attackers?.get(n);
      if ((hit == null && !n.scars) || n.hp <= 0 || n.move === 'fade') continue;
      const pos = screen(n);
      if (pos.x < 0 || pos.x > width || pos.y < 0 || pos.y > VIEW_H) continue;
      const turned = hit != null && s.outgrown(n);
      const sight = this.sightings.see(n, s.time, hit ?? n.scars![0].time, turned);
      if (!sight.left) continue;
      const rank = hit == null ? 0 : turned ? 1 : 2;
      const line = encounterLine(rank, n.hp, n.max);
      const half = max(c.measureText(line).width, c.measureText(n.b.name).width) / 2 + 15;
      const gap = n.len * RATIO[n.b.id] * k * 0.5 + 22;
      targets.push({ ...pos, n, sight, rank, line, half, gap });
    }
    if (this.words && targets.length && s.deadT <= 0) for (const card of encounterCards(targets, width, screen(me),
      vis.filter(n => n.hp > 0 && n.move !== 'fade' && n.len * k > 48)
        .map(n => ({ ...screen(n), rx: n.len * k / 2, ry: n.len * k * RATIO[n.b.id] / 2 })))) {
      const { n, sight, rank, line, half } = card.target, side = card.side;
      sight.shown = true;
      const color = ['#ffedc1', '#87ffda', '#ff9276'][rank];
      c.save(); c.translate(n.x, n.y); c.scale(1 / k, 1 / k);
      const x = card.x - card.target.x, y = card.y - card.target.y + side * 3 * sin(6 * sight.left);
      c.globalAlpha *= min(1, sight.left * 3);
      c.fillStyle = 'rgba(3,20,29,.88)'; c.beginPath(); c.roundRect(x - half, y - 24, half * 2, 48, 12); c.fill();
      c.fillStyle = color;
      const tip = clamp(0, x - half + 14, x + half - 14);
      c.beginPath(); c.moveTo(tip - 7, y - side * 24); c.lineTo(0, y - side * 34); c.lineTo(tip + 7, y - side * 24); c.fill();
      c.fillText(n.b.name, x, y - 5); c.fillStyle = '#fff'; c.fillText(line, x, y + 14); c.restore();
    }
    c.restore();
    for (const k of s.clouds) if (k.ink) this.cloud(k.x, k.y, k.r * 1.3, '#0d0a1c', 0.95 * min(1, k.t / 2));
    if (s.mate) { const m = s.mate, p = m.spine[6]; const g = c.createRadialGradient(p.x, p.y, 10, p.x, p.y, 160); g.addColorStop(0, 'rgba(255,190,120,.4)'); g.addColorStop(1, 'rgba(255,190,120,0)'); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, 160, 0, 7); c.fill(); this.kin(m, s.tier, s.look); }
    if (s.terror) near({ c, z, now: this.now, L, R, U, D, tier: s.tier }, s.terror);
    for (const b of s.brood) this.kin(b, s.tier, s.look);
    /* Round 37 (the critic: several copies of you and no way to tell which one you steer): a gold halo and a marker over the one you steer, whenever a mate or a brood is near. */ if (s.deadT <= 0 && this.words /* round 153: not under a menu, where it showed as a stray triangle on the route map */ && (s.mate || s.brood.some((b) => b.alive))) this.you(me);
    /* round 78a: weapons, rings, clouds and sparks first, then your animal on top of them, then the words */ if (!this.clean) { this.war(s, dt); this.particles(dt, L, R, U, D, 'under'); } drawOrgans(c, s, this.now, this.clean); drawLurk(c, s, s.lurkers, this.now) /* round 141: the carried-in organs' moves */;
    if (s.deadT <= 0) { if (this.clean) c.globalAlpha = 1; else if (me.hurt > 0 && me.hurt < 10 && floor(me.hurt * 12) % 2) c.globalAlpha = 0.55; else if (s.hidden) c.globalAlpha = 0.4; if (s.fork && this.words) this.grew(s); this.kin(me, s.tier, s.look); c.globalAlpha = 1; drawBuried(c, s); if (me.shockT > 0) this.arcs(me); }
    if (!this.clean) this.acting(s, dt, true); /* round 9: thorns bristling at you are drawn over your animal, which covers their roots */ if (!this.clean) for (const n of s.npcs) if ((n.bristle ?? 0) > s.time && n.hp > 0) this.bristled(n, s); if (!this.clean) { for (const n of s.npcs) if (n.aims && n.state === 'coil' && n.strike && n.hp > 0) this.aimLine(n, 0.5 /* sim.ts AIM_LOCK */); this.drawCrunches(dt); this.drawSplits(dt); this.drawPays(dt); } if (this.words && !this.clean) this.particles(dt, L, R, U, D, 'over');
    this.front(T.props, L, R, D, s);
    if (s.slide && s.slide.top < FLOOR) { const g = c.createLinearGradient(0, s.slide.top - 60, 0, s.slide.top + 260); g.addColorStop(0, 'rgba(96,74,48,0)'); g.addColorStop(0.4, 'rgba(96,74,48,.88)'); g.addColorStop(1, 'rgba(56,42,28,.98)'); c.fillStyle = g; c.beginPath(); c.moveTo(L, FLOOR + 300); for (let x = L; x <= R; x += 40) c.lineTo(x, s.slide.top - 40 + sin(x * 0.013 + s.time * 3) * 34 + sin(x * 0.04 - s.time * 5) * 12); c.lineTo(R, FLOOR + 300); c.fill(); }
    if (s.anoxia < D) { const g = c.createLinearGradient(0, s.anoxia - 70, 0, s.anoxia + 330); g.addColorStop(0, 'rgba(70,20,60,0)'); g.addColorStop(0.3, 'rgba(66,16,52,.55)'); g.addColorStop(1, 'rgba(18,4,18,.94)'); c.fillStyle = g; c.fillRect(L, s.anoxia - 70, R - L, FLOOR + 400 - s.anoxia); for (let k = floor(L / 170) - 1; k < R / 170 + 1; k++) this.cloud(k * 170 + sin(this.now * 0.3 + k) * 40, s.anoxia + 34 + sin(this.now * 0.5 + k * 2.1) * 22, 150, '#4a123c', 0.5); }
    /* round 150 (the stand-in on round 149: "at 45 seconds ... no dead water and no giant in view"): the dying sea's edge, a bright violet line with a haze above it, in the world */ if (s.dusk && s.anoxia < D + 200) { const y = s.anoxia, g = c.createLinearGradient(0, y - 320, 0, y); g.addColorStop(0, 'rgba(120,30,120,0)'); g.addColorStop(1, 'rgba(150,40,150,.42)'); c.fillStyle = g; c.fillRect(L, y - 320, R - L, 320); c.save(); c.shadowColor = 'rgba(230,90,255,.9)'; c.shadowBlur = 24 / z; c.strokeStyle = 'rgba(235,130,255,.85)'; c.lineWidth = 5 / z; c.beginPath(); for (let x = L; x <= R + 40; x += 40) { const yy = y + 9 * sin(x * 0.012 + this.now * 1.7) + 5 * sin(x * 0.031 - this.now * 2.3); if (x === L) c.moveTo(x, yy); else c.lineTo(x, yy); } c.stroke(); c.restore(); }
    /* round 150: the bloom choking the shallows until the way opens, then parting (it thins over 2 s) */ if (s.dusk && (!s.dusk.open || this.now - (this.parted ??= this.now) < 2) && U < TOP + DUSK.cap + 60) { const a = s.dusk.open ? max(0, 1 - (this.now - this.parted!) / 2) : 1, y = TOP + DUSK.cap, g = c.createLinearGradient(0, y - 360, 0, y + 30); g.addColorStop(0, `rgba(70,80,30,${0.9 * a})`); g.addColorStop(0.8, `rgba(110,120,40,${0.7 * a})`); g.addColorStop(1, 'rgba(110,120,40,0)'); c.fillStyle = g; c.fillRect(L, min(U, y - 360), R - L, y + 30 - min(U, y - 360)); c.fillStyle = `rgba(150,170,60,${0.55 * a})`; for (let x = floor(L / 70) * 70; x < R; x += 70) for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(x + 30 * sin(x * 0.7 + k * 2.1), y - 20 - k * 60 + 8 * sin(this.now * 1.3 + x * 0.05 + k), 9 + 5 * k, 0, 7); c.fill(); } }
    if (!s.dusk || !s.dusk.open) this.parted = undefined;
    this.mood(s, W, H);
    this.meter = undefined; if (s.dusk && !s.ashore && !s.done) this.dying(s, W, H) /* round 151: not behind the shore's screen */;
    this.murk(s, T, W, H, dt);
    /* round 116 (R114a, the stand-in on round 115: "the real prey there is still dark brown on dark"): in the first sea, what a biter can eat is drawn again over the dark beyond its sight, so food reads at the edges of the screen while the water round it stays dark */
    if (s.tier === 0 && s.me.st.hunts && s.deadT <= 0) { c.save(); c.setTransform(z, 0, 0, z, W / 2 - (this.cam.x + sx) * z, H / 2 - (this.cam.y + sy) * z); c.globalAlpha = 0.82; for (const n of s.npcs) if (preyOf(s, n) && n.x > L - 100 && n.x < R + 100 && n.y > U - 100 && n.y < D + 100) this.animal(n, n.b.id, n.phase); c.restore(); }
    /* round 119 (the stand-in on round 118: the giant now comes for you, but "the player now gets hit by something they never see"): in the first sea the giant is drawn again over the dark as well.
       Fading it stays all but invisible, a shimmer in the water only (its rush ends in a fade, so a bite would leave it unseen: the 1.3 s after a bite comes first); closing in it shows at half strength; winding up (its red glow), striking, spent, and for 1.3 s after it bites you, it shows whole. */
    if (s.tier === 0 && s.deadT <= 0) { const g = s.npcs.find((q) => q.apex && q.hp > 0 && q.x > L - 400 && q.x < R + 400 && q.y > U - 400 && q.y < D + 400); if (g) { c.save(); c.setTransform(z, 0, 0, z, W / 2 - (this.cam.x + sx) * z, H / 2 - (this.cam.y + sy) * z);
      if (g.move === 'fade' && this.struck <= 0) { c.globalCompositeOperation = 'lighter'; for (const k of [-1, 1]) { c.save(); c.globalAlpha = 0.09; c.translate(k * 3 * sin(this.now * 9 + k), k * 2 * cos(this.now * 7 + k)); this.animal(g, g.b.id, g.phase); c.restore(); } }
      else { const whole = g.move === 'wind' || g.move === 'rush' || g.state === 'lunge' || g.state === 'tired' || this.struck > 0; if (g.tell > 0) { const h = g.spine[0], Rr = g.len * 0.55, gr = c.createRadialGradient(h.x, h.y, 4, h.x, h.y, Rr); gr.addColorStop(0, `rgba(255,110,60,${0.35 + 0.3 * sin(this.now * 40)})`); gr.addColorStop(1, 'rgba(255,80,40,0)'); c.fillStyle = gr; c.beginPath(); c.arc(h.x, h.y, Rr, 0, 7); c.fill(); } c.globalAlpha = whole || s.waitsForGiant() /* round 123: a full first sea waits for it: it comes in whole */ ? 0.95 : 0.5; this.animal(g, g.b.id, g.phase); }
      c.restore(); } }
    if (s.terror) close(c, s.terror, W, H, this.now);
    if (this.held.length) this.heldWords(); /* round 128: after the terror close-up as well (round 127's hurt shot: the giant's body crossed the "−1.6" pill) */
    if (s.me.st.glow && s.deadT <= 0) { const p = this.toScreen(me.spine[4].x, me.spine[4].y), r = 300 * z * (1 + 0.12 * s.me.st.glow), g = c.createRadialGradient(p.x, p.y, 10, p.x, p.y, r), A = (0.1 + 0.22 * T.murk) * (0.9 + 0.1 * sin(this.now * 2.3)) /* round 156: dimmer, so the body's outline stays sharp in it */ /* round 155 (the stand-in: "the lantern lights a pool of water around you in darker seas"): the darker the sea, the brighter the pool */; g.addColorStop(0, `rgba(120,255,215,${A})`); g.addColorStop(0.6, `rgba(70,200,190,${A * 0.45})`); g.addColorStop(1, 'rgba(40,150,170,0)'); c.setTransform(1, 0, 0, 1, 0, 0); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(p.x - r, p.y - r, r * 2, r * 2); c.restore(); }
    if (this.flash > 0 && !this.clean) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = `rgba(150,10,16,${this.flash * 0.34})`; c.fillRect(0, 0, W, H); }
    if (this.shot && !this.shot.took && this.shot.t >= this.shot.T * 0.45) { this.shot.took = true; this.onPeak?.(this.shot.k); }
    /* round 171: a shot's letterbox */ if (!this.clean && this.shot && this.shot.bars > 0 && se > 0) { const b = H * this.shot.bars * se; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, W, b); c.fillRect(0, H - b, W, b); }
  }
  /** Round 150: the dying sea in the light and on the glass. The light darkens and reddens as the sea dies; the last giant, off screen, has an arrow at the edge; a meter says how long until the way up opens, then how far up the light is. */
  dying(s: Sim, W: number, H: number) {
    const c = this.c, D = s.dusk!, u = min(W / 1024, H / 768), p = D.open ? 1 : min(1, D.t / DUSK.open); c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgb(255,${Math.round(235 - 95 * p)},${Math.round(225 - 105 * p)})`; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
    const v = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.85); v.addColorStop(0, 'rgba(60,0,20,0)'); v.addColorStop(1, `rgba(60,0,20,${0.25 + 0.3 * p})`); c.fillStyle = v; c.fillRect(0, 0, W, H);
    const q = s.terror; if (q && s.deadT <= 0) { const t = this.toScreen(q.x, q.y), m = 46 * u, reach = 640 * this.z /* round 151 (the stand-in on round 150: "the giant's jaws fill the top and bottom of the screen while the arrow still points off to the right"): the arrow only while none of the giant can be on screen */; if (t.x < -reach || t.x > W + reach || t.y < -reach || t.y > H + reach) { const cx = W / 2, cy = H / 2, dx = t.x - cx, dy = t.y - cy, k = min((W / 2 - m) / max(1, abs(dx)), (H / 2 - m) / max(1, abs(dy))), x = cx + dx * k, y = cy + dy * k, a = atan2(dy, dx), pulse = 1 + 0.15 * sin(this.now * 8);
        c.save(); c.translate(x, y); c.rotate(a); c.scale(pulse, pulse); c.fillStyle = 'rgba(255,60,50,.95)'; c.shadowColor = 'rgba(255,0,0,.8)'; c.shadowBlur = 18 * u; c.beginPath(); c.moveTo(26 * u, 0); c.lineTo(-16 * u, -20 * u); c.lineTo(-8 * u, 0); c.lineTo(-16 * u, 20 * u); c.closePath(); c.fill(); c.restore();
        c.font = `700 ${Math.round(17 * u)}px "Segoe UI", sans-serif`; c.textAlign = 'center'; c.fillStyle = '#ffd0c8'; c.shadowColor = '#000'; c.shadowBlur = 6; c.fillText('The last giant', clamp(x - cos(a) * 70 * u, 80 * u, W - 80 * u), clamp(y - sin(a) * 50 * u, 30 * u, H - 20 * u)); c.shadowBlur = 0; } }
    const bw = 460 * u, bh = 26 * u, bx = W / 2 - bw / 2, by = 214 * u /* under the banner's two lines */; this.meter = { x: bx, y: by, w: bw, h: bh }; let f: number, label: string, col: string;
    if (D.open) { const from = D.from ?? s.me.y, top = TOP + 130; f = clamp((from - s.me.y) / max(1, from - top), 0, 1); label = `Swim up to the light: ${Math.max(0, Math.round((s.me.y - top) / 10))} m to go`; col = '#ffe7a0'; }
    else if (q) { f = p; label = 'The last giant hunts you: lose it or beat it, and the way up opens'; col = '#ff8a7a'; }
    else { f = p; label = D.giant ? `The way up opens in ${Math.ceil(DUSK.open - D.t)} s` : `The way up opens in ${Math.ceil(DUSK.open - D.t)} s, after the last giant`; col = '#d9b0ff'; }
    c.fillStyle = 'rgba(10,4,14,.72)'; c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.beginPath(); c.roundRect(bx, by, bw, bh, bh / 2); c.fill(); c.stroke();
    c.fillStyle = col; c.beginPath(); c.roundRect(bx + 3, by + 3, max(0, (bw - 6) * f), bh - 6, (bh - 6) / 2); c.fill();
    c.font = `700 ${Math.round(15 * u)}px "Segoe UI", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.shadowColor = '#000'; c.shadowBlur = 5; c.fillText(label, W / 2, by + bh / 2 + 1); c.shadowBlur = 0; c.textBaseline = 'alphabetic'; c.restore();
  }
  /** Where the nearest animal that has not seen you is looking: pale for prey, red for one that would hunt you. It fades in as you come near. */
  gaze(s: Sim, vis: Npc[]) {
    const me = s.me, c = this.c; if (s.deadT > 0) return; let best: Npc | undefined, near = 1e9;
    for (const n of vis) { if (!s.unaware(n) || !(n.b.hunts ? !s.harmless(n) : s.wary(n))) continue; const d = hypot(n.x - me.x, n.y - me.y) - (n.b.hunts ? 190 : 0); if (d < near) { near = d; best = n; } }
    this.shows = ''; if (best !== this.looks) { this.looks = best; this.look = 0; } if (!best) return; const n = best, hunter = n.b.hunts;
    this.look = min(1, this.look + 0.05); const R = hunter ? 330 : 215, a = this.look * clamp((390 - near) / 130, 0, 1) * (hunter ? 0.72 : 0.42); this.shows = a > 0.2 ? hunter ? 'hunter' : 'prey' : ''; if (a < 0.01) return;
    const i = beam(hunter ? '255,60,40' : '215,245,235'); c.save(); if (!hunter) c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.translate(n.spine[0].x, n.spine[0].y); c.rotate(n.a); c.drawImage(i, -R * 0.16, -R * 1.08, R * 1.35, R * 2.16); c.restore();
  }
  looks?: Npc; look = 0; /** Whose gaze can be seen now, for the hint. */ shows: '' | 'prey' | 'hunter' = '';
  back(bg: string, alpha: number, W: number, H: number) {
    const i = pic('bg_' + bg), c = this.c; if (!i) { if (alpha === 1) { c.fillStyle = '#06222c'; c.fillRect(0, 0, W, H); } return; }
    /* round 172: the painted sea closes in with a push-in. Round 173 (the stand-in: in the wide shot "the painted sea shows the same mound on the left and right, and a soft vertical join runs through the middle"): the paintings are narrow (about 5:4) and go on into themselves, so a pull-back that shrank them showed two copies and their join. Now in a pull-back the far painting does not shrink (the water and the animals before it do, as in a dolly shot); it grows just enough for one copy to fill the width, and slides to sit whole on the screen, so the shot is one sea with no join */
    const ar = i.naturalWidth / i.naturalHeight, wide = this.shot && this.camK < 1 ? this.shotIn() : 0, kb = this.camK >= 1 ? min(this.camK, 1.7) : 1 + (max(1, W * 1.02 / (H * 1.5 * ar)) - 1) * wide;
    c.globalAlpha = alpha; const h = H * 1.5 * kb, w = h * ar, f = clamp((this.cam.y - TOP) / (FLOOR - TOP), 0, 1), y = -(h - H) * f; let x = -((this.cam.x * 0.14 * this.z) % w); if (x > 0) x -= w;
    if (wide > 0) { const xc = (W - w) / 2; let d = (x - xc) % w; if (d > w / 2) d -= w; if (d < -w / 2) d += w; x = xc + d * (1 - wide); while (x > 0) x -= w; }
    for (; x < W; x += w) c.drawImage(i, x, y, w + 1, h); c.globalAlpha = 1; // the pictures are made to go on into themselves (tools/art/tile.py): never mirror them, a mirrored rock is a face
  }
  far(id: string, tint: string) { const i = pic('a_' + id); if (!i) return null; const w = 300, h = w * RATIO[id], m = 21; return make('far' + id + tint, w + m * 2, h + m * 2, (c) => { c.filter = 'blur(4px)'; c.drawImage(i, m, m, w, h); c.filter = 'none'; c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.72; c.fillStyle = tint; c.fillRect(0, 0, w + m * 2, h + m * 2); }); }
  floor(props: string[], L: number, R: number, D: number, s: Sim) {
    if (D < FLOOR - 420) return; const c = this.c;
    for (const [par, gap, sc, dark] of [[0.72, 330, 0.8, 0.5], [1, 420, 0.95, 1]] as const) {
      const off = this.cam.x * (1 - par), a = floor((L - off) / gap) - 1, b = floor((R - off) / gap) + 1;
      for (let k = a; k <= b; k++) { const r = hash(k * 3.1 + par * 77 + s.tier * 13), im = pic('s_' + props[floor(hash(k * 7.7 + par) * props.length)]); if (!im || r < 0.22) continue; const h = (90 + 190 * r) * sc * (im.naturalHeight > im.naturalWidth ? 1.1 : 0.7), w = h * im.naturalWidth / im.naturalHeight, x = k * gap + r * gap * 0.7 + off; const y = FLOOR + (par < 1 ? -24 : 30); if (dark < 1) { const t = this.sil('s_' + props[floor(hash(k * 7.7 + par) * props.length)], s.T.tint); if (t) { c.globalAlpha = 0.85; c.drawImage(t, x - w / 2, y - h, w, h); c.globalAlpha = 1; } } else { const n = this.sil('s_' + props[floor(hash(k * 7.7 + par) * props.length)], s.T.tint, 0.3); if (n) c.drawImage(n, x - w / 2, y - h, w, h); } }
      if (par < 1) { const g = c.createLinearGradient(0, FLOOR - 70, 0, FLOOR + 20); g.addColorStop(0, 'rgba(8,20,24,0)'); g.addColorStop(1, 'rgba(8,20,24,.5)'); c.fillStyle = g; c.fillRect(L, FLOOR - 70, R - L, 90); }
    }
    const t = s.T, im = pic('fl_' + t.bg);
    if (im) {
      const w = 1300, h = w * im.naturalHeight / im.naturalWidth, st = w * 0.86, i = make('floor176' + t.bg, im.naturalWidth, im.naturalHeight, (c) => { c.drawImage(im, 0, 0); c.globalCompositeOperation = 'destination-in'; const W = im.naturalWidth, g = c.createLinearGradient(W * 0.86, 0, W, 0); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, 9999); /* round 176 (the stand-in: "a hard horizontal edge runs across the whole frame ... where the far painting meets the seabed"): the seabed's far edge was cut straight; it now fades into the water behind it */ const v = c.createLinearGradient(0, 0, 0, im.naturalHeight); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.22, '#000'); c.fillStyle = v; c.fillRect(0, 0, W, 9999); });
      for (let k = floor(R / st); k * st + w > L; k--) c.drawImage(i, k * st, FLOOR - 12, w, h);
      const g = c.createLinearGradient(0, FLOOR - 4, 0, FLOOR + 170); g.addColorStop(0, 'rgba(2,12,16,0)'); g.addColorStop(1, 'rgba(2,12,16,.72)'); c.fillStyle = g; c.fillRect(L, FLOOR - 4, R - L, 420);
    } else { const g = c.createLinearGradient(0, FLOOR - 14, 0, FLOOR + 170); g.addColorStop(0, mix(SAND[t.bg] ?? '#9a8a5c', t.tint, 0.42, 1)); g.addColorStop(1, mix(SAND[t.bg] ?? '#9a8a5c', t.tint, 0.7, 0.16)); c.fillStyle = g; c.fillRect(L, FLOOR - 8, R - L, 420); }
    if (t.murk < 0.3) this.net(L, R, FLOOR - 10, 150, 0.34 * (1 - t.murk * 2.4));
  }
  /** Light through the waves, sliding over the bottom. */
  net(L: number, R: number, y: number, h: number, a: number) { const c = this.c, i = caustic(true), w = 420; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; for (const v of [17, -11]) { const o = this.now * v; for (let k = floor((L - o) / w); k * w + o < R; k++) c.drawImage(i, k * w + o, y, w + 1, h); } c.restore(); }
  /** The underside of the waves. */
  ripple(L: number, R: number) { const c = this.c, i = caustic(false), w = 620; c.save(); c.globalCompositeOperation = 'lighter'; for (const [v, a] of [[26, 0.5], [-15, 0.4]]) { const o = this.now * v; c.globalAlpha = a; for (let k = floor((L - o) / w); k * w + o < R; k++) c.drawImage(i, k * w + o, TOP - 190, w + 1, 300); } c.restore(); }
  /** Shafts of light that lean and fade. */
  rays(W: number, H: number, k: number) {
    const c = this.c, i = make('ray', 128, 256, (c) => { const g = c.createLinearGradient(0, 0, 128, 0); g.addColorStop(0, 'rgba(230,255,246,0)'); g.addColorStop(0.5, 'rgba(230,255,246,1)'); g.addColorStop(1, 'rgba(230,255,246,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 256); c.globalCompositeOperation = 'destination-in'; const v = c.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = v; c.fillRect(0, 0, 128, 256); }), f = clamp((this.cam.y - TOP) / (FLOOR - TOP), 0, 1), a = max(0.15, k) * (0.3 - 0.17 * f);
    c.save(); c.globalCompositeOperation = 'lighter'; for (let n = 0; n < 8; n++) { const w = W * (0.07 + 0.09 * hash(n * 3.3)), span = W * 1.5; let x = (hash(n * 9.7) * span - this.cam.x * 0.2 * this.z + sin(this.now * 0.1 + n) * W * 0.03) % span; if (x < 0) x += span; c.globalAlpha = a * (0.45 + 0.55 * sin(this.now * (0.25 + 0.2 * hash(n)) + n * 2.4)) ** 2; c.setTransform(1, 0, -0.36, 1, x - W * 0.1, -H * 0.06); c.drawImage(i, 0, 0, w, H * (1.25 - 0.4 * f)); } c.restore(); c.setTransform(1, 0, 0, 1, 0, 0);
  }
  /** The painted middle distance: slower than the floor, quicker than the backdrop. */
  middle(bg: string, tint: string, alpha: number, W: number, H: number) {
    const im = pic('mi_' + bg); if (!im) return; const c = this.c, z = this.z / min(1, this.camK) /* round 173: the middle distance keeps its size in a pull-back, as the far painting does (a dolly shot), or its mounds repeated across the wide shot */, i = make('mid' + bg, im.naturalWidth, im.naturalHeight, (c) => { c.drawImage(im, 0, 0); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.46; c.fillStyle = tint; c.fillRect(0, 0, 9999, 9999); c.globalAlpha = 1; const W = im.naturalWidth, g = c.createLinearGradient(0, im.naturalHeight * 0.35, 0, im.naturalHeight); g.addColorStop(0, 'rgba(4,20,26,0)'); g.addColorStop(1, 'rgba(4,20,26,.6)'); c.fillStyle = g; c.fillRect(0, 0, 9999, 9999); c.globalCompositeOperation = 'destination-in'; const e = c.createLinearGradient(0, 0, W, 0); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(0.16, '#000'); e.addColorStop(0.84, '#000'); e.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = e; c.fillRect(0, 0, W, 9999); });
    const hv = VIEW_H / 2 / this.mag / this.pull, low = FLOOR - hv + 150, w = 1300 * z, st = w * 0.84, h = w * im.naturalHeight / im.naturalWidth * 0.82, y0 = H - 112 * z + (low - this.cam.y) * 0.55 * z - h, y = Math.max(y0, this.toScreen(0, FLOOR + 60).y - h) /* round 177: its bottom edge never above the seabed's (faded) top: with the camera lower than play takes it (a cutaway's push-in, a kept frame) the tiles' straight bottom rose over the water and cut across the frame (the seam of rounds 175-176 at Emu Bay) */; if (y > H) return; const o = -this.cam.x * 0.38 * z + W / 2;
    c.save(); c.globalAlpha = alpha; for (let k = floor(-o / st) - 1; k * st + o < W; k++) { const q = 0.82 + 0.3 * hash(k * 1.9); c.drawImage(i, k * st + o, y + h * (1 - q), w, h * q); } c.restore();
  }
  /** Shoals of this sea's own animals, far behind the play. */
  school(dt: number, tint: string, span: number, vw: number) {
    const c = this.c; for (const q of this.shoals) { q.x += q.v * dt; const im = this.far(q.id, tint); if (!im) continue; let X = (q.x - this.cam.x * 0.5) % span; if (X < 0) X += span; X -= span / 2; if (abs(X) > vw / 2 + 400) continue; const Y = q.y - this.cam.y * 0.45, d = q.v < 0 ? -1 : 1; c.globalAlpha = 0.3 /* round 115 (R114a): was 0.6, and read as prey */ * (1 - this.fade); for (let i = 0; i < q.n; i++) { const a = hash(i * 5.1) * 6.28, r = 40 + 170 * hash(i * 2.3), w = q.s * (0.7 + 0.6 * hash(i)); c.save(); c.translate(X + cos(a) * r * 1.5 + sin(this.now * 0.7 + i) * 12, Y + sin(a) * r * 0.6 + sin(this.now * 1.1 + i * 2) * 8); c.rotate(sin(this.now + i) * 0.12); c.scale(d, 1); c.drawImage(im, -w / 2, -w * RATIO[q.id] / 2, w, w * RATIO[q.id]); c.restore(); } } c.globalAlpha = 1;
  }
  /** Things so near the eye that they are only dark shapes. */
  front(props: string[], L: number, R: number, D: number, s: Sim) {
    if (D < FLOOR - 60) return; const c = this.c, gap = 1250, off = -this.cam.x * 0.45; for (let k = floor((L - off) / gap) - 1; k * gap + off < R + 300; k++) { const r = hash(k * 5.3 + s.tier * 7); if (r < 0.35) continue; const n = 's_' + props[floor(hash(k * 3.9) * props.length)], im = pic(n); if (!im) continue; const i = make('near' + n, 260, 260 * im.naturalHeight / im.naturalWidth, (c) => { const w = c.canvas.width, h = c.canvas.height; c.filter = 'blur(5px)'; c.drawImage(im, 12, 12, w - 24, h - 12); c.filter = 'none'; c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(2,13,17,.9)'; c.fillRect(0, 0, w, h); }); const w = 250 + 170 * r, h = w * i.height / i.width, y = FLOOR + 190 + (FLOOR + 150 - D) * 0.4; c.globalAlpha = 0.88; c.drawImage(i, k * gap + off + r * 500, y - min(h, 210), w, h); } c.globalAlpha = 1;
  }
  /** A soft round cloud of one color. */
  cloud(x: number, y: number, r: number, color: string, a: number) { const c = this.c; if (a <= 0) return; c.save(); c.globalAlpha = min(1, a); c.translate(x, y); c.rotate(x * 0.01 + this.now * 0.12); c.drawImage(puff(color), -r * 1.35, -r * 1.35, r * 2.7, r * 2.7); c.restore(); }
  shade(x: number, y: number, len: number) { const up = FLOOR - y; if (up > 330 || up < 0) return; const c = this.c, w = len * (0.42 + up * 0.0006); c.fillStyle = `rgba(0,8,12,${0.34 * (1 - up / 330)})`; c.beginPath(); c.ellipse(x, FLOOR + 9, w, max(5, w * 0.11), 0, 0, 7); c.fill(); }
  /** What closes the sea from above: glacier ice, or the air over a sea that is draining. */
  cover(s: Sim, kind: 'ice' | 'air', L: number, R: number, U: number) {
    if (s.lid < U - 60) return; const c = this.c;
    if (kind === 'air') { const g = c.createLinearGradient(0, s.lid - 420, 0, s.lid); g.addColorStop(0, '#f3e2b0'); g.addColorStop(0.7, '#e9c98a'); g.addColorStop(1, '#fff3cf'); c.fillStyle = g; c.globalAlpha = 0.94; c.beginPath(); c.moveTo(L, TOP - 600); for (let x = L; x <= R + 24; x += 24) c.lineTo(x, s.lid + sin(x * 0.012 + this.now * 1.3) * 7 + sin(x * 0.031 - this.now * 2) * 3); c.lineTo(R + 24, TOP - 600); c.fill(); c.globalAlpha = 1; c.strokeStyle = 'rgba(255,255,240,.9)'; c.lineWidth = 4; c.beginPath(); for (let x = L; x <= R + 24; x += 24) c.lineTo(x, s.lid + sin(x * 0.012 + this.now * 1.3) * 7 + sin(x * 0.031 - this.now * 2) * 3); c.stroke(); const b = c.createLinearGradient(0, s.lid, 0, s.lid + 130); b.addColorStop(0, 'rgba(255,250,214,.5)'); b.addColorStop(1, 'rgba(255,250,214,0)'); c.fillStyle = b; c.fillRect(L, s.lid + 4, R - L, 130); return; }
    const im = pic('u_ice'); if (!im) return; const w = 1300, h = w * im.naturalHeight / im.naturalWidth, y = s.lid + 46 - h; c.fillStyle = '#a9d3e6'; c.fillRect(L, TOP - 700, R - L, max(0, y + 6 - TOP + 700)); for (let k = floor(L / w); k * w < R; k++) { c.save(); if (k & 1) { c.translate((k + 1) * w, 0); c.scale(-1, 1); } else c.translate(k * w, 0); c.drawImage(im, -0.5, y, w + 1, h); c.restore(); }
    const b = c.createLinearGradient(0, s.lid, 0, s.lid + 240); b.addColorStop(0, 'rgba(190,230,250,.34)'); b.addColorStop(1, 'rgba(190,230,250,0)'); c.fillStyle = b; c.fillRect(L, s.lid, R - L, 240);
  }
  sil(name: string, tint: string, k = 0.68) { const i = pic(name); if (!i) return null; return make('sil' + name + tint + k, i.naturalWidth, i.naturalHeight, (c) => { c.drawImage(i, 0, 0); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = k; c.fillStyle = tint; c.fillRect(0, 0, 999, 999); c.globalAlpha = k * 0.5; c.fillStyle = '#021014'; c.fillRect(0, 0, 999, 999); }); }
  motes(dt: number, vw: number) { const c = this.c, w = vw + 100, h = VIEW_H + 100; c.fillStyle = '#dff5ee'; for (const p of this.snow) { p.y += dt * 8 * p.z; p.x += dt * 5; let x = (p.x * 1.3 - this.cam.x * p.z) % w, y = (p.y - this.cam.y * p.z) % h; if (x < 0) x += w; if (y < 0) y += h; c.globalAlpha = 0.1 + 0.2 * p.z; c.beginPath(); c.arc(this.cam.x - w / 2 + x, this.cam.y - h / 2 + y, 0.9 + p.z * 1.3, 0, 7); c.fill(); } const o = make('bokeh', 64, 64, (c) => { const g = c.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(225,250,240,.9)'); g.addColorStop(0.7, 'rgba(225,250,240,.55)'); g.addColorStop(1, 'rgba(225,250,240,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }); for (let i = 0; i < 16; i++) { const p = this.snow[i], r = 7 + 15 * hash(i * 4.4); let x = (p.x * 1.7 - this.cam.x * 1.6) % w, y = (p.y * 1.3 - this.cam.y * 1.6) % h; if (x < 0) x += w; if (y < 0) y += h; c.globalAlpha = 0.07 + 0.07 * sin(this.now * 0.6 + i); c.drawImage(o, this.cam.x - w / 2 + x - r, this.cam.y - h / 2 + y - r, r * 2, r * 2); } c.globalAlpha = 1; if (random() < dt * 0.5) this.bubbles(this.cam.x + (random() - 0.5) * vw, FLOOR - 10, 5); }
  food(f: Food, s: Sim) {
    const c = this.c, eats = f.kind === 'meat' ? s.me.st.meat : f.kind === 'part' ? true : s.me.st.plant; c.save(); c.translate(f.x, f.y); if (!eats) c.globalAlpha = 0.4;
    if (f.kind === 'part') { const t = 1 + 0.08 * sin(s.time * 4); const g = c.createRadialGradient(0, 0, 4, 0, 0, 62 * t); g.addColorStop(0, 'rgba(255,226,140,.75)'); g.addColorStop(1, 'rgba(255,200,90,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 62 * t, 0, 7); c.fill(); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= 0.5; c.fillStyle = '#ffdf90'; for (let i = 0; i < 8; i++) { const a = i * 0.785 + s.time * 0.5, w = 0.1, R = (i % 2 ? 96 : 130) * t; c.beginPath(); c.moveTo(0, 0); c.lineTo(cos(a - w) * R, sin(a - w) * R); c.lineTo(cos(a + w) * R, sin(a + w) * R); c.globalAlpha = 0.13; c.fill(); } c.restore(); icon(c, f.part!, 56, s.time); }
    else if (f.kind === 'algae') { const i = pic(f.bad ? 'f_toxic' : f.id % 3 ? 'f_algae' : 'f_algae2'); c.rotate(f.a); if (i) c.drawImage(i, -f.r * 1.25, -f.r * 1.25, f.r * 2.5, f.r * 2.5); }
    else if (f.kind === 'plankton') { const i = pic(f.id % 2 ? 'f_plankton' : 'f_plankton2'), r = f.r * 1.7; c.rotate(f.a); if (i) c.drawImage(i, -r, -r, r * 2, r * 2); }
    else if (f.kind === 'mat') { const i = pic('f_mat'), k = 0.4 + 0.6 * (f.left ?? 5) / 5, w = 150 * k; if (i) { if (f.id % 2) c.scale(-1, 1); const h = w * i.naturalHeight / i.naturalWidth; c.drawImage(i, -w / 2, 24 - h, w, h); } }
    else { const b = f.beast, w = b ? pic('a_' + b) ?? (ANIMS[b] ? pic('w_' + b) : null) : null; if (!w || !b) { const i = pic(f.id % 2 ? 'f_meat' : 'f_meat2'), r = f.r * 1.25; c.rotate(f.a); if (i) c.drawImage(i, -r, -r, r * 2, r * 2); } else { const pc = chunk(b, f.slice ?? 0, f.id % 5); c.rotate(f.a); const k = f.r * 3 / max(pc?.width ?? 1, pc?.height ?? 1); if (pc) c.drawImage(pc, -pc.width * k / 2, -pc.height * k / 2, pc.width * k, pc.height * k); } if (f.life < 4) c.globalAlpha = f.life / 4; }
    c.restore();
  }
  npc(n: Npc) {
    const c = this.c, id = n.b.id, t = n.phase;
    if (n.frozen) { this.digging(n); return; }
    // Yours for now: pale threads to you. Swims with you: a green shimmer. Comes for what bit you: cold light.
    if (n.puppet || n.herd || n.after) { const R = n.len * 0.75, q = n.puppet ? '#e8e0ff' : n.herd ? '#9be07a' : '#6fc8ff'; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = n.after ? 0.6 : 0.34 + 0.1 * sin(t * 3); c.drawImage(puff(q), n.x - R, n.y - R * 0.7, R * 2, R * 1.4); if (n.puppet && this.sea) { const m = this.sea.me.spine[2]; c.globalAlpha = 0.5; c.strokeStyle = '#efe8ff'; c.lineWidth = 1.3; for (let i = 0; i < 3; i++) { const p = n.spine[1 + i * 2]; c.beginPath(); c.moveTo(p.x, p.y); c.quadraticCurveTo((p.x + m.x) / 2 + sin(this.now * 2 + i) * 40, (p.y + m.y) / 2 + 50 + i * 16, m.x, m.y); c.stroke(); } } c.restore(); }
    // Drawing back to strike: the same warning light a giant gives. Spent: a slow pale ring, the moment to bite.
    if (n.state === 'coil') { const h = n.spine[0], k = 1 - clamp(n.t / 0.5, 0, 1), R = clamp(n.len * 0.5, 60, 230) * (0.7 + 0.4 * k); c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(h.x, h.y, 2, h.x, h.y, R); g.addColorStop(0, `rgba(255,120,50,${0.35 + 0.5 * k})`); g.addColorStop(1, 'rgba(255,70,30,0)'); c.fillStyle = g; c.beginPath(); c.arc(h.x, h.y, R, 0, 7); c.fill(); c.restore(); }
    if (n.state === 'tired' && !n.apex && n.b.hunts) { const R = n.len * 0.62, g = c.createRadialGradient(n.x, n.y, R * 0.25, n.x, n.y, R), a = min(1, n.t) * (0.62 + 0.2 * sin(this.now * 7)); g.addColorStop(0, `rgba(255,224,130,${a})`); g.addColorStop(0.6, `rgba(255,214,110,${a * 0.4})`); g.addColorStop(1, 'rgba(255,210,100,0)'); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.beginPath(); c.arc(n.x, n.y, R, 0, 7); c.fill(); c.restore(); if (random() < 0.12) this.bubbles(n.spine[0].x, n.spine[0].y, 1); }
    if (n.apex && n.tell > 0) { const h = n.spine[0], R = n.len * 0.55, g = c.createRadialGradient(h.x, h.y, 4, h.x, h.y, R); g.addColorStop(0, `rgba(255,110,60,${0.35 + 0.3 * sin(t * 40)})`); g.addColorStop(1, 'rgba(255,80,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(h.x, h.y, R, 0, 7); c.fill(); }
    if (n.move === 'suck') this.inhale(n); if (n.move === 'reach' || n.move === 'haul') this.arms(n);
    if (n.g) { const R = n.len * 0.9, g = c.createRadialGradient(n.x, n.y, 10, n.x, n.y, R); g.addColorStop(0, 'rgba(255,120,90,.3)'); g.addColorStop(1, 'rgba(255,80,60,0)'); c.fillStyle = g; c.beginPath(); c.arc(n.x, n.y, R, 0, 7); c.fill(); drawBody(c, { g: n.g, spine: n.spine, len: n.len, roll: n.roll, phase: t * 3, bite: n.state === 'lunge' ? 0.2 : 0, look: n.sib ? undefined : this.ghost }, 0); }
    /* round 115 (R114a, the round 114 critic: "dim grey blobs I couldn't tell were food"): in the first sea, what a biter can catch and eat has a faint warm light behind it, so it stands out from the shoals far behind the play */
    const sea = this.sea; if (sea && sea.tier === 0 && preyOf(sea, n) && hypot(n.x - sea.me.x, n.y - sea.me.y) < 1100) { const R = n.len * 0.85 + 18; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.3 + 0.06 * sin(this.now * 2.2 + n.id); c.drawImage(puff('#ffd39a'), n.x - R, n.y - R * 0.75, R * 2, R * 1.5); c.restore(); }
    c.save(); if (n.move === 'burst') { c.beginPath(); c.rect(n.x - 2000, TOP - 400, 4000, FLOOR + 10 - TOP + 400); c.clip(); } c.globalAlpha = (n.move === 'fade' ? 0.14 : 1) * this.sheer(n); if (!n.g) this.animal(n, id, t); c.restore(); if (sea && (n.shut ?? 0) > sea.time) this.clamp(n, sea); if (sea && (n.shrug ?? 0) > sea.time) this.shrugged(n, sea);
    if (n.stun > 0 && !this.clean) { c.strokeStyle = 'rgba(170,230,255,.8)'; c.lineWidth = 2; for (let i = 0; i < 3; i++) zig(c, n.x + (random() - 0.5) * n.len * 0.7, n.y + (random() - 0.5) * n.len * 0.3, 40); }
    if (n.hp < n.max && n.hp > 0 && n.seen > 0 && !n.apex && !this.clean) { const w = clamp(n.len * 0.5, 34, 130), y = n.y - n.len * RATIO[n.b.id] * 0.5 - 16; c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(n.x - w / 2, y, w, 4); c.fillStyle = '#e8dcc0'; c.fillRect(n.x - w / 2, y, w * clamp(n.hp / n.max, 0, 1), 4); }
  }
  /** Jan 2 2027 (the stand-in, on a real-time run's minute 16 in The Phosphate Shallows: "about twenty huge comb jellies overlap across the whole
   *  screen. The sea floor, the prey and any hunter are all hidden behind them, and the player's animal is a small shape lost in the middle"):
   *  how solid a big animal that is no threat is drawn. A drifting jelly much bigger than you is see-through (comb jellies are nearly all water),
   *  and where one lies over you, or over a hunter near you, it thins to a glassy outline, so you, your prey and what hunts you read through it.
   *  A stinging jelly stays more solid: it is the danger. Any other big harmless animal lying over you thins too. Eased, so nothing blinks. */
  private sheers = new WeakMap<Npc, number>();
  sheer(n: Npc) {
    const sea = this.sea; if (!sea || this.clean || n.apex || n.g || n.b.hunts) return 1; const me = sea.me, m = me.spine[4] ?? me;
    let want = 1; if (n.len > me.len * 1.6) { const drift = n.b.life === 'drift', sting = Sim.stinger(n), reach = n.len * 0.6, over = hypot(n.x - m.x, n.y - m.y) < reach + me.len * 0.35 || sea.npcs.some((h) => h.b.hunts && h.hp > 0 && !h.frozen && hypot(h.x - n.x, h.y - n.y) < reach && hypot(h.x - m.x, h.y - m.y) < 1100);
      want = drift ? (over ? (sting ? 0.62 : 0.34) : sting ? 0.88 : 0.66) : over ? 0.55 : 1; }
    const was = this.sheers.get(n) ?? want, v = was + (want - was) * min(1, (this.dt || 1 / 60) * 5); this.sheers.set(n, v); return v;
  }
  /** Sand heaving over something under it. */
  digging(n: Npc) { const c = this.c, hot = n.tell > 0, w = clamp(n.len * 0.5, 90, 260); for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, h = (1 - u * u) * (hot ? 46 : 22) * (0.8 + 0.4 * random()); this.cloud(n.x + u * w, FLOOR - h * 0.3, w * 0.2 + h, hot ? '#d6aa6e' : '#968056', 0.75); } if (random() < 0.5) this.bits(n.x + (random() - 0.5) * w, FLOOR - 10, '#c8a86c', hot ? 4 : 1, hot ? 200 : 70); }
  /** A cephalopod's arms, thrown out and hauling in. */
  arms(n: Npc) {
    const c = this.c, h = n.spine[0], haul = n.move === 'haul', k = haul ? 1 : clamp(1 - n.mt / 0.3, 0, 1), tx = haul ? this.meX : h.x + cos(n.a) * ARMS * k, ty = haul ? this.meY : h.y + sin(n.a) * ARMS * k, d = hypot(tx - h.x, ty - h.y) || 1, nx = -(ty - h.y) / d, ny = (tx - h.x) / d, col = n.b.id === 'endoceras' ? ['#2c0c12', '#8c2f3c', '#e6a08c'] : ['#1c1c0e', '#8a7a3c', '#e8dca0'], wide = n.len * 0.05; c.lineCap = 'round';
    for (let i = 0; i < 6; i++) { const u = (i - 2.5) / 2.5, at = (f: number): [number, number] => { const w = (u * (1 - f * 0.75) * 70 + sin(this.now * 9 + i * 1.9 + f * 7) * 17 * (haul ? 0.5 : 1)) * sin(min(1, f * 1.25) * PI * 0.8 + 0.15); return [h.x + (tx - h.x) * f + nx * w, h.y + (ty - h.y) * f + ny * w]; }; for (const [cl, m] of [[col[0], 1.25], [col[1], 1], [col[2], 0.28]] as const) { c.strokeStyle = cl; for (let q = 0; q < 16; q++) { const [x0, y0] = at(q / 16), [x1, y1] = at((q + 1) / 16); c.lineWidth = max(1.2, wide * (1 - q / 17)) * m; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); } } }
  }
  /** Water going into a mouth. */
  inhale(n: Npc) { const c = this.c, h = n.spine[0]; c.lineWidth = 1.6; for (let i = 0; i < 22; i++) { const r0 = hash(i * 3.7), k = (hash(i * 9.1) + n.phase * (0.9 + r0)) % 1, a = n.a + (r0 - 0.5) * 2, R = 40 + (1 - k) * 600; c.strokeStyle = `rgba(214,244,244,${0.5 * sin(k * PI)})`; c.beginPath(); c.moveTo(h.x + cos(a) * R, h.y + sin(a) * R); c.lineTo(h.x + cos(a) * (R + 46 * (1 - k * 0.5)), h.y + sin(a) * (R + 46 * (1 - k * 0.5))); c.stroke(); } }
  /** Quick prey (the sea's answer to chasing): a wake of streaks off its tail. Round 31. */
  wake(n: Npc, L: Pt[]) { const c = this.c, tail = L[L.length - 1], sp = hypot(n.vx, n.vy); if (sp < 40) return; const a = atan2(n.vy, n.vx) + PI; c.save(); c.lineWidth = 1.4; for (let i = 0; i < 3; i++) { const o = (i - 1) * n.len * 0.06, k = (this.now * 2.4 + i * 0.33) % 1; c.strokeStyle = `rgba(220,246,240,${0.45 * (1 - k)})`; c.beginPath(); c.moveTo(tail.x - sin(a) * o, tail.y + cos(a) * o); c.lineTo(tail.x + cos(a) * n.len * (0.25 + 0.35 * k) - sin(a) * o, tail.y + sin(a) * n.len * (0.25 + 0.35 * k) + cos(a) * o); c.stroke(); } c.restore(); }
  /** The ring on an animal that carries the sea's new answer, while you are shown it. */
  mark(n: Npc) { const c = this.c, k = min(1, n.marked! / 1.5), r = n.len * 0.75 + 18 + sin(this.now * 5) * 5; c.save(); c.globalAlpha = 0.85 * k; c.strokeStyle = '#ffb060'; c.lineWidth = 3; c.setLineDash([10, 8]); c.lineDashOffset = -this.now * 30; c.beginPath(); c.arc(n.x, n.y, r, 0, PI * 2); c.stroke(); c.restore(); }
  /** Shells and thorns its line has grown since you came. */
  /** Jan 2 2027 (the stand-in, round 8: "the clamped shell is a few pixels on a 1 cm animal, so the clamp only reads through that text label"): a shelled prey
   *  that turned your bite is drawn clamped: a bright shell, as wide as the animal and never under 30 across, closed over the side that faces you; it snaps
   *  shut in the first 0.12 s (two halves meeting), and a glint runs along it while it holds. It fades out over its last 0.3 s, as it opens to run. */
  clamp(n: Npc, s: Sim) {
    const c = this.c, left = (n.shut ?? 0) - s.time, age = 1.5 - left, me = s.me, a = Math.atan2(me.y - n.y, me.x - n.x), R = max(n.len * 0.62, 30), snap = clamp(age / 0.12, 0, 1), open = (1 - snap) * 0.9, fade = clamp(left / 0.3, 0, 1);
    c.save(); c.translate(n.x, n.y); c.rotate(a); c.globalAlpha = fade; c.lineCap = 'round';
    c.strokeStyle = 'rgba(20,12,4,.75)'; c.lineWidth = max(9, R * 0.3); for (const k of [-1, 1]) { c.beginPath(); c.arc(0, 0, R, k < 0 ? -1.25 - open : open * 0.2, k < 0 ? -open * 0.2 : 1.25 + open); c.stroke(); }
    c.strokeStyle = '#f2dfae'; c.lineWidth = max(5, R * 0.18); for (const k of [-1, 1]) { c.beginPath(); c.arc(0, 0, R, k < 0 ? -1.25 - open : open * 0.2, k < 0 ? -open * 0.2 : 1.25 + open); c.stroke(); }
    c.strokeStyle = 'rgba(140,100,50,.8)'; c.lineWidth = max(1.5, R * 0.04); for (const q of [-0.8, -0.35, 0.35, 0.8]) { c.beginPath(); c.moveTo(cos(q) * R * 0.88, sin(q) * R * 0.88); c.lineTo(cos(q) * R * 1.12, sin(q) * R * 1.12); c.stroke(); }
    if (snap >= 1) { const g = -1.2 + ((age - 0.12) * 1.9 % 1) * 2.4; c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,255,240,.95)'; c.lineWidth = max(4, R * 0.14); c.beginPath(); c.arc(0, 0, R, g - 0.16, g + 0.16); c.stroke(); }
    if (age < 0.22) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - age / 0.22; c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(R, 0, R * 0.32, 0, 7); c.fill(); }
    c.restore();
  }
  /** Jan 2 2027 (the stand-in, round 9: thorns "should show on the animal itself: spines that bristle toward you"): a fan of long pale spines out of the thorned
   *  front, pointed at you, that jab out in 0.1 s and draw back over 0.9 s; each at least 26 long, so they read on a 1 cm animal */
  bristled(n: Npc, s: Sim) {
    const c = this.c, left = (n.bristle ?? 0) - s.time, age = 1 - left, h = n.spine[0], me = s.me, a = Math.atan2(me.y - h.y, me.x - h.x), L = max(n.len * 0.9, 44) * (age < 0.1 ? age / 0.1 : 1 - 0.35 * (age - 0.1) / 0.9), fade = clamp(left / 0.25, 0, 1);
    c.save(); c.translate(h.x, h.y); c.rotate(a); c.globalAlpha = fade; c.lineCap = 'round';
    /* each spine a thin tapering point, dark-edged, so it reads as a thorn and not a finger */ c.lineJoin = 'miter'; c.lineWidth = max(2, L * 0.05); c.strokeStyle = 'rgba(25,8,4,.85)'; c.fillStyle = '#fff0d6';
    for (let i = -3; i <= 3; i++) { const q = i * 0.4, r0 = n.len * 0.12, len = L * (1 - abs(i) * 0.1), b = max(4, L * 0.09), px = -sin(q), py = cos(q); c.beginPath(); c.moveTo(cos(q) * r0 + px * b, sin(q) * r0 + py * b); c.lineTo(cos(q) * (r0 + len), sin(q) * (r0 + len)); c.lineTo(cos(q) * r0 - px * b, sin(q) * r0 - py * b); c.closePath(); c.stroke(); c.fill(); }
    if (age < 0.18) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - age / 0.18; c.fillStyle = '#ff8a6a'; c.beginPath(); c.arc(n.len * 0.12 + L, 0, L * 0.35, 0, 7); c.fill(); }
    c.restore();
  }
  /** Jan 2 2027 (the stand-in, round 10): a crushing bite on your body: a white crack, jagged, out from where it bit, for 0.8 s */
  crunches: { x: number; y: number; t: number; seed: number }[] = [];
  crunch(x: number, y: number) { this.crunches.push({ x, y, t: 0, seed: Math.random() * 100 }); }
  /** Jan 2 2027 (round 12): a shell the sea grew, split by a mouth that cracks or pierces: a burst of amber shell plates flung out past the mouth, and a bright split line */
  splits: { x: number; y: number; a: number; t: number }[] = [];
  split(x: number, y: number, a: number) { this.splits.push({ x, y, a, t: 0 }); }
  drawSplits(dt: number) {
    const c = this.c; this.splits = this.splits.filter((k) => (k.t += dt) < 0.9);
    for (const k of this.splits) { const f = 1 - k.t / 0.9, e = 1 - (1 - min(1, k.t / 0.5)) ** 2; c.save(); c.translate(k.x, k.y); c.rotate(k.a);
      c.globalAlpha = f; c.strokeStyle = '#fff1c8'; c.lineWidth = 4; c.beginPath(); c.moveTo(-30, 0); c.lineTo(-10, -6); c.lineTo(4, 5); c.lineTo(22, -4); c.lineTo(40, 2); c.stroke();
      for (let i = 0; i < 7; i++) { const q = (i - 3) * 0.42, r = 18 + 78 * e * (0.7 + (i % 3) * 0.2); c.save(); c.translate(cos(q) * r, sin(q) * r); c.rotate(q + k.t * (i % 2 ? 7 : -6)); c.globalAlpha = f;
        c.fillStyle = '#e0a052'; c.strokeStyle = 'rgba(40,16,4,.9)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-11, -7); c.quadraticCurveTo(0, -13, 11, -7); c.lineTo(8, 6); c.lineTo(-8, 6); c.closePath(); c.fill(); c.stroke(); c.restore(); }
      c.globalCompositeOperation = 'lighter'; c.fillStyle = '#ffc070'; c.globalAlpha = f * 0.7; c.beginPath(); c.arc(0, 0, 22 * f + 6, 0, 7); c.fill(); c.restore(); }
  }
  /** Jan 2 2027 (round 13): what each counter does, seen in the water: thorns folding flat, a cramp, a toxin digested, an ink cloud, an aimed leap overshooting */
  pays: { kind: string; x: number; y: number; a: number; t: number; seed: number }[] = [];
  pay(kind: string, x: number, y: number, a: number) { this.pays.push({ kind, x, y, a, t: 0, seed: Math.random() * 1000 }); }
  drawPays(dt: number) {
    const c = this.c, L = { ink: 3.2, overshoot: 1.1, fold: 0.9, cramp: 1.0, digest: 1.0 } as Record<string, number>; this.pays = this.pays.filter((k) => (k.t += dt) < (L[k.kind] ?? 1));
    for (const k of this.pays) { const T = L[k.kind] ?? 1, f = 1 - k.t / T, e = 1 - (1 - min(1, k.t / (T * 0.45))) ** 2; c.save(); c.translate(k.x, k.y); c.rotate(k.a); c.globalAlpha = f;
      if (k.kind === 'ink') { /* round 14 (the stand-in: the ink was "a lump of flat, overlapping dark-purple discs ... like a placeholder next to the painted sea"): a plume of soft puffs, each feathered to nothing at its edge, pushed out at its own speed, curling, carried by the current, swelling and thinning as it goes */
        c.rotate(-k.a); const h = (i: number, j: number) => { const v = Math.sin(k.seed * 12.9898 + i * 78.233 + j * 37.719) * 43758.5453; return v - Math.floor(v); }, drift = 1 - Math.exp(-k.t * 1.7), fade = f ** 1.4;
        /* round 15 (the stand-in: it "reads as a tall dark pillar rising from the seabed"): squirted from your rear along one line, back at the hunter, flattened so it is wider than tall, and it drifts slowly where it was squirted; nothing rises */ c.scale(1, 0.6);
        for (let i = 0; i < 26; i++) { const q = k.a + (h(i, 1) - 0.5) * 1.3, sp = 30 + 150 * h(i, 2) ** 0.8, d = sp * drift, curl = Math.sin(k.t * 1.8 + i * 1.3) * 12 * drift, x = cos(q) * d - sin(q) * curl + 10 * k.t, y = (sin(q) * d + cos(q) * curl) / 0.6, R = 12 + 14 * h(i, 3) + 46 * drift * (0.5 + h(i, 4)), g = c.createRadialGradient(x, y, 0, x, y, R), a0 = (0.34 + 0.22 * h(i, 5)) * fade;
          g.addColorStop(0, `rgba(14,10,24,${a0})`); g.addColorStop(0.45, `rgba(26,18,40,${a0 * 0.6})`); g.addColorStop(1, 'rgba(30,22,46,0)'); c.globalAlpha = 1; c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); } }
      else if (k.kind === 'overshoot') { c.strokeStyle = '#ffffff'; c.lineCap = 'round'; for (let i = -1; i <= 1; i++) { c.globalAlpha = f * (i ? 0.45 : 0.8); c.lineWidth = i ? 2 : 4; c.beginPath(); c.moveTo(-160 * e, i * 16); c.lineTo(20, i * 7); c.stroke(); } c.fillStyle = '#ff6a5a'; c.globalAlpha = f; c.font = '800 30px Bahnschrift, "Segoe UI", sans-serif'; c.rotate(-k.a); c.textAlign = 'center'; c.fillText('\u2715', 0, 10); }
      else if (k.kind === 'fold') { c.strokeStyle = '#f4ecd0'; c.lineWidth = 3; c.lineCap = 'round'; for (let i = 0; i < 7; i++) { const q = (i - 3) * 0.3, r0 = 30, r1 = r0 + 40 * (1 - e); c.beginPath(); c.moveTo(cos(q) * r0, sin(q) * r0); c.lineTo(cos(q + 0.9 * e) * r1, sin(q + 0.9 * e) * r1); c.stroke(); } c.globalCompositeOperation = 'lighter'; c.fillStyle = '#c0f0ff'; c.globalAlpha = f * 0.5; c.beginPath(); c.arc(30, 0, 14 * f + 4, 0, 7); c.fill(); }
      else if (k.kind === 'cramp') { c.rotate(-k.a); c.strokeStyle = '#d8ff6a'; c.lineWidth = 3; for (let j = 0; j < 3; j++) { const R = 24 + j * 14 + 18 * e; c.beginPath(); for (let i = 0; i <= 24; i++) { const q = i / 24 * 6.283, rr = R + (i % 2 ? 6 : -6); i ? c.lineTo(cos(q) * rr, sin(q) * rr) : c.moveTo(cos(q) * rr, sin(q) * rr); } c.stroke(); } }
      else if (k.kind === 'digest') { c.strokeStyle = '#7dff9a'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 40; i++) { const q = i / 40 * 12.5, r = 4 + i * 0.9 * (0.6 + e); i ? c.lineTo(cos(q + k.t * 5) * r, sin(q + k.t * 5) * r) : c.moveTo(0, 0); } c.stroke(); }
      c.restore(); }
  }
  drawCrunches(dt: number) {
    const c = this.c; this.crunches = this.crunches.filter((k) => (k.t += dt) < 0.8);
    for (const k of this.crunches) { const f = 1 - k.t / 0.8, R = 46 * (0.7 + 0.3 * min(1, k.t / 0.08)); c.save(); c.translate(k.x, k.y); c.globalAlpha = f; c.lineJoin = 'miter';
      for (const [w, col] of [[7, 'rgba(30,8,2,.85)'], [3, '#fff3dc']] as const) { c.strokeStyle = col; c.lineWidth = w; for (let i = 0; i < 6; i++) { const a = i * 1.047 + k.seed; c.beginPath(); c.moveTo(0, 0); let px = 0, py = 0; for (let j = 1; j <= 3; j++) { const r = R * j / 3, q = a + sin(k.seed * 7 + i * 3 + j * 5) * 0.35; px = cos(q) * r; py = sin(q) * r; c.lineTo(px, py); } c.stroke(); } }
      c.globalCompositeOperation = 'lighter'; c.fillStyle = '#ffb070'; c.globalAlpha = f * 0.8; c.beginPath(); c.arc(0, 0, 14 * f + 4, 0, 7); c.fill(); c.restore(); }
  }
  /** Jan 2 2027 (round 10): a hunter with Better aim, crouched: a dashed red line from its mouth to where it will strike, and a ring there; it goes solid as it locks */
  aimLine(n: Npc, lock: number) {
    const c = this.c, h = n.spine[0], p = n.strike!, locked = n.t <= lock; c.save(); c.lineCap = 'round';
    c.strokeStyle = 'rgba(20,4,2,.7)'; c.lineWidth = 7; c.setLineDash(locked ? [] : [16, 12]); c.beginPath(); c.moveTo(h.x, h.y); c.lineTo(p.x, p.y); c.stroke();
    c.strokeStyle = locked ? '#ff5a3c' : 'rgba(255,120,90,.9)'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(h.x, h.y); c.lineTo(p.x, p.y); c.stroke(); c.setLineDash([]);
    c.lineWidth = 4; c.beginPath(); c.arc(p.x, p.y, 26, 0, 7); c.stroke(); c.beginPath(); c.moveTo(p.x - 36, p.y); c.lineTo(p.x - 16, p.y); c.moveTo(p.x + 16, p.y); c.lineTo(p.x + 36, p.y); c.moveTo(p.x, p.y - 36); c.lineTo(p.x, p.y - 16); c.moveTo(p.x, p.y + 16); c.lineTo(p.x, p.y + 36); c.stroke(); c.restore();
  }
  /** Jan 2 2027 (round 8, Immunity rebuilt): an immune prey shaking off your sting or shock: a pale green halo, pulsing, round it while it bolts */
  shrugged(n: Npc, s: Sim) {
    const c = this.c, left = (n.shrug ?? 0) - s.time, R = max(n.len * 0.7, 30), k = clamp(left / 1.2, 0, 1);
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.85 * k; c.strokeStyle = '#c8ff9a'; c.lineWidth = max(3, R * 0.1); c.setLineDash([R * 0.22, R * 0.16]); c.lineDashOffset = -s.time * R * 2; c.beginPath(); c.arc(n.x, n.y, R * (1.25 - 0.25 * k), 0, 7); c.stroke(); c.restore();
  }
  grown(n: Npc, L: Pt[]) {
    const c = this.c, H = n.len * RATIO[n.b.id], roll = abs(n.roll) < 0.3 ? 0.3 * (n.roll < 0 ? -1 : 1) : n.roll, plate = tinted('p_plate', '#b9ad8c', 0.6), spine = pic('p_spine');
    for (let i = 0; i < 4; i++) { const s = 0.24 + 0.17 * i, a = on(L, s); c.save(); c.transform(cos(a.a), sin(a.a), -sin(a.a) * roll, cos(a.a) * roll, a.x, a.y); c.translate(0, -H * 0.27); if (n.wears.thorn && spine) { const h = max(n.len * 0.17, H * 0.34, 16); c.drawImage(spine, -h * 0.18, -h * 0.9, h * 0.368, h); } if (n.wears.shell && plate) { const w = max(n.len * 0.27, 22); // at least 22: on a small worm 27% of its length was a speck (round 31)
 c.drawImage(plate, -w / 2, -w * 0.2, w, w * 0.415); } c.restore(); }
  }
  animal(n: Npc, id: string, t: number) {
    const c = this.c;
    if (n.b.life === 'fixed') { const H = n.len * RATIO[id]; n.y = FLOOR - H * 0.5; const go = () => standing(c, id, n.x, FLOOR + 8, n.len, t); go(); if (n.hurt > 0.12) this.glow(go); }
    else {
      let tall: ((s: number) => number) | undefined; const fish = !ANIMS[id] && WAVES.has(KIN[id]?.name), L = line(n.spine, n.len, t * (fish ? 5 : 4), (fish ? 0.035 : ANIMS[id] ? 0.008 : 0.014) + (n.state === 'tired' ? 0.02 : n.state === 'coil' ? 0.06 * (1 - clamp(n.t / 0.5, 0, 1)) : 0) + min(0.02, abs(n.w) * 0.008));
      if (n.b.life === 'drift') { const k = 1 + 0.05 * sin(t * 3.4); tall = () => k; }
      const open = !!n.b.hunts && (n.state === 'lunge' || n.state === 'coil' || n.bite > 0.75), go = () => beast(c, id, L, n.len, n.roll, t, open, tall, n.poison > 0 ? '#a6dc50' : undefined); go(); if (n.wears.shell || n.wears.thorn) this.grown(n, L); scars(c, L, n.scars, this.sea?.time ?? 0, n.len, n.roll, () => n.len * RATIO[id] * 0.23, true); if (n.quick) this.wake(n, L); if (n.marked) this.mark(n); if (n.hurt > 0.12) this.glow(go);
    }
  }
  /** The same drawing again, added on top: a flash exactly the shape of the animal. */
  glow(go: () => void) { const c = this.c; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6; go(); c.restore(); }
  private sightings = new Sightings<Npc>();
  private lives = new WeakMap<Body, Life>(); private sea?: Sim; private dt = 0;
  /** An animal you built, as it feels now. */
  /** Outgrowing a sea (round 32): a pale ghost of you as you hatched swims under you, each named with its size, so the growth is seen. */
  grew(s: Sim) {
    const me = s.me, c = this.c, t = clamp((2.6 - s.crossT) / 0.9, 0, 1); if (t <= 0) return; /* round 70: the words in the air when you outgrew the sea go, so the banner and your sizes are the only words */ if (this.fx.some((f) => f.kind === 'text')) this.fx = this.fx.filter((f) => f.kind !== 'text');
    const L = 100 * s.bulk, small = straight(s.mark?.before ?? me.g, 0, 0, L, this.now * 4), w = L * me.g.len, x = me.x - w / 2, y = me.y + me.len * 0.75 + 30;
    const sz = (cm: number) => cm < 1 ? `${(cm * 10).toFixed(1)} mm` : cm < 10 ? `${cm.toFixed(1)} cm` : `${Math.round(cm)} cm`;
    c.save(); c.globalAlpha = 0.6 * t; c.translate(x - small.spine[0].x + w, y - small.spine[0].y); c.filter = 'brightness(1.2)'; drawBody(c, small, s.tier); c.restore();
    c.save(); c.globalAlpha = t; c.textAlign = 'left'; c.shadowColor = '#000'; c.shadowBlur = 8; c.fillStyle = '#f0e4c8'; const z = this.z, f = Math.round(15 / z * 1.6);
    c.font = `${f}px Georgia, serif`; c.fillText('when you hatched: ' + sz(TIERS[s.tier].cm * s.bulk * me.g.len), me.x + w / 2 + 30, y + 0.35 * f);
    /* Round 38: what the sea chose, on the animal that carries it. Round 70: not any more: the banner's own line says it, and the two sat on each other ("the ones that lived: now blue" across "It left its mark on your line") */ const ch: { short: string }[] = []; if (ch.length) { c.fillStyle = '#ffd36e'; c.font = `600 ${Math.round(f * 1.05)}px Georgia, serif`; c.fillText('the ones that lived: ' + ch.map((q) => q.short).join(', '), me.x - w / 2, me.y - me.len * 0.7 - f); }
    c.font = `bold ${Math.round(f * 1.25)}px Georgia, serif`; c.fillStyle = '#ffe08a'; c.fillText('you now: ' + sz(s.cm() * me.g.len), me.x + me.len * 0.55 + 30, me.y + 0.4 * f); c.restore();
  }
  kin(b: Body, tier: number, look?: ReadonlySet<string>) {
    let life = this.lives.get(b); if (this.sea && !b.g.first) { const f = feel(this.sea, b); life = life ? ease(life, f, this.dt) : f; this.lives.set(b, life); }
    // Mates that never left: each a small body grown into your flank.
    const own = this.sea?.me === b, mates = own ? this.sea!.run?.n.fused ?? 0 : 0; if (mates && !b.g.first) for (let i = 0; i < mates; i++) { const p = b.spine[5 + i], q = b.spine[6 + i], a = atan2(p.y - q.y, p.x - q.x), side = i % 2 ? -1 : 1, d = b.len * 0.1; this.c.save(); this.c.translate(p.x - sin(a) * d * side, p.y + cos(a) * d * side); this.c.rotate(a + side * 0.6 + 0.1 * sin(this.now * 1.4 + i)); drawBody(this.c, { ...straight({ ...b.g, parts: b.g.parts.filter((x) => PART[x.k].group === 'Mouths' || x.k === 'eye' || x.k === 'spot').slice(0, 2) }, 0, 0, b.len * 0.36, this.now * 4), roll: b.roll }, tier); this.c.restore(); }
    if (own) this.c.filter = OWN_LOOK; /* round 162 */
    drawBody(this.c, { legible: own, halo: own, look, kick: own ? this.kick : undefined, life, scars: b.scars, time: this.sea?.time, hurts: wounds(b), gulps: b.gulps, spine: b.spine, len: b.len, roll: b.roll, phase: b.phase, bite: b.bite, g: b.g, dash: b.dashT, hot: b.hurt > 0.6 && b.hurt < 0.76 ? 0.9 : 0, charge: b.charge, amp: 0.028 + min(0.05, hypot(b.vx, b.vy) / 5200) }, tier);
    if (own) this.c.filter = 'none'; /* round 162 */
    if (own && this.sea && b.st.fams?.size && !b.g.first) famFx(this.c, b, this.sea.time, this.sea.famHit, this.sea.lured);
    /* round 168 */ if (own && this.sea && b.st.syns?.size && !b.g.first) synFx(this.c, b, this.sea.time);
    /* Dec 25 2026 (Collins: a grabbing claw that pulls you along): what a gripping limb holds is tied to its tip by a taut, bloodied strand */ const L = own ? b.latch : undefined; if (L && this.sea) { const F = this.sea.face(b, L.p), n = L.n.spine[L.j] ?? L.n, c = this.c, mx = (F.x + n.x) / 2, my = (F.y + n.y) / 2 + 3; c.save(); c.lineCap = 'round'; for (const [col, w] of [['rgba(20,6,6,.7)', 4.5], [L.n.b.blood, 2.2]] as [string, number][]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(F.x, F.y); c.quadraticCurveTo(mx, my, n.x, n.y); c.stroke(); } /* Dec 25 2026 (the hold could not be seen: the claw sits on the wound): a clamp drawn round the held spot, two dark jaws closing on a ring of the held one's blood, dark-rimmed so pale blood shows, and a flash as it bites in */ const ang = F.dir, R = 9 + 3 * L.p.size, sq = 1 - 0.12 * sin(this.now * 14); c.lineWidth = 5; c.strokeStyle = 'rgba(16,4,4,.85)'; c.beginPath(); c.arc(n.x, n.y, R, 0, 7); c.stroke(); c.lineWidth = 2.4; c.strokeStyle = L.n.b.blood; c.beginPath(); c.arc(n.x, n.y, R, 0, 7); c.stroke();
      c.lineWidth = 4.5; c.strokeStyle = '#f2e6c8'; for (const k of [-1, 1]) { c.beginPath(); c.arc(n.x, n.y, R + 5, ang + PI + k * 0.35 * sq, ang + PI + k * 1.25 * sq, k < 0); c.stroke(); } if (L.age < 0.3) { const k = L.age / 0.3; c.globalAlpha = 1 - k; c.lineWidth = 3; c.strokeStyle = '#fff6d8'; c.beginPath(); c.arc(n.x, n.y, R + 6 + 22 * k, 0, 7); c.stroke(); c.globalAlpha = 1; } c.restore(); }
  }
  /** The one you steer: a soft gold halo round the body and a small gold marker over it that bobs, the same size on screen at any zoom. */
  you(b: Body) {
    const c = this.c, m = b.spine[4], k = 1 / this.z, top = b.spine.reduce((a, p) => Math.min(a, p.y), 1e9) - b.len * 0.3 - 34 * k - 5 * k * sin(this.now * 3), R = b.len * 0.62 + 30 * k;
    const g = c.createRadialGradient(m.x, m.y, R * 0.35, m.x, m.y, R); g.addColorStop(0, 'rgba(255,214,120,0)'); g.addColorStop(0.75, 'rgba(255,214,120,.2)'); g.addColorStop(1, 'rgba(255,214,120,0)'); c.save(); c.fillStyle = g; c.beginPath(); c.arc(m.x, m.y, R, 0, 7); c.fill(); c.lineWidth = 2.5 * k; c.strokeStyle = 'rgba(255,211,110,.35)'; c.beginPath(); c.arc(m.x, m.y, R * 0.86, 0, 7); c.stroke();
    c.translate(m.x, top); c.scale(k, k); c.beginPath(); c.moveTo(-20, -24); c.lineTo(20, -24); c.lineTo(0, 2); c.closePath(); c.lineWidth = 5; c.strokeStyle = 'rgba(5,23,33,.85)'; c.stroke(); c.fillStyle = '#ffd36e'; c.fill(); c.restore();
  }
  arcs(b: Body) { const c = this.c, m = b.spine[6]; c.strokeStyle = `rgba(190,235,255,${b.shockT * 2})`; c.lineWidth = 2.5; for (let i = 0; i < 9; i++) { const a = random() * 6.28, r = 90 + random() * 170; c.beginPath(); c.moveTo(m.x, m.y); for (let k = 1; k <= 6; k++) c.lineTo(m.x + cos(a) * r * k / 6 + (random() - 0.5) * 34, m.y + sin(a) * r * k / 6 + (random() - 0.5) * 34); c.stroke(); } }
  /** Round 78a (the critic: "I lost it in a pale blob under rings, clouds and five floating labels"): 'under' draws every effect but
   *  the words, before your animal, so rings, clouds and sparks sit under it; 'over' draws the words, after it. */
  static fxUnder = true;
  particles(dt: number, L: number, R: number, U: number, D: number, which: 'under' | 'over' | 'all' = 'all') {
    /* Round 86 (R79a: round 79 set a new word above your animal, but you swim up into words already rising: 7 to 6 on it): each frame a word inside
     * your animal's box is moved to just above it, so it rides over you and never sits on you. The box: the spine's ends, padded as tools/cover79.cjs measures. */
    const me = this.sea && this.sea.deadT <= 0 ? this.sea.me : null, sp = me?.spine ?? [], pad = me ? me.len * 0.16 : 0;
    const bx = me ? { l: Math.min(...sp.map((q) => q.x)) - pad - 30, r: Math.max(...sp.map((q) => q.x)) + pad + 30, t: Math.min(...sp.map((q) => q.y)) - pad, b: Math.max(...sp.map((q) => q.y)) + pad + 10 } : null;
    if (which !== 'under') { if (bx) for (const f of this.fx) if (f.kind === 'text' && f.x > bx.l && f.x < bx.r && f.y > bx.t - (f.pic ? 60 : 12) && f.y < bx.b) f.y = bx.t - (f.pic ? 60 : 12); /* round 127: a word with a picture rides a pill higher */ this.apart(); /* round 128: then words that touch are pushed apart */ this.clearBands(); /* Jan 2 2027: and none on the banner or the giant's bar */ }
    const c = this.c; for (const f of this.fx) {
      if (which !== 'all' && (f.kind === 'text') !== (which === 'over')) continue;
      /* round 154 (the stand-in: "the faint gold ring is still behind the middle of the map"): under a menu time stands still (dt 0), so a ring or a flash caught
       * half grown stayed on screen for as long as the menu was open, round your animal. Under a menu, no effects. */ if (!this.words && !(this.fxOnly && f.kind !== 'text')) continue; /* round 180: a replay has its blood and bits, and no words */
      f.t += dt; const k = f.t / f.max; if (k >= 1 || k < 0) continue;
      if (f.kind === 'wave') { const r = 46 + f.r * (1 - (1 - k) ** 1.6); c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.strokeStyle = f.color; for (const [w, a] of [[12, 0.16], [3.5, 0.75]] as const) { c.globalAlpha = a * (1 - k) * min(1, k * 6); c.lineWidth = w * (1 - k * 0.5); c.beginPath(); c.arc(f.x, f.y, r, f.a! - f.wide!, f.a! + f.wide!); c.stroke(); } c.restore(); continue; } f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= Math.pow(0.25, dt); if (f.kind !== 'bubble' && f.kind !== 'text') f.vy *= Math.pow(0.25, dt); if (f.x < L || f.x > R || f.y < U || f.y > D) continue;
      if (f.kind === 'blood') { c.globalAlpha = (f.color === '#cfd8c8' ? 0.26 : 0.42) * (1 - k) * min(1, 0.35 + k * 4); const r = f.r * (1 + k * 3.4) * 0.9; c.save(); c.translate(f.x, f.y); c.rotate(f.r * 5 + k); c.scale(1.35, 0.8); /* Dec 25 2026 (a held worm's pale blood vanished into the water): pale blood gets a dark rim under it, so it shows on any ground */ if (pale(f.color)) { const a = c.globalAlpha; c.globalAlpha = min(1, a * 1.6); c.drawImage(puff('#2a0c08'), -r * 1.5, -r * 1.5, r * 3, r * 3); c.globalAlpha = min(1, a * 1.5); } c.drawImage(puff(f.color), -r * 1.3, -r * 1.3, r * 2.6, r * 2.6); c.restore(); }
      else if (f.kind === 'bit') { /* Dec 23 2026: soft round flecks that shrink as they fade (they were hard squares, read as rendering artifacts) */ const r = f.r * 0.62 * (1 - k * 0.55); c.globalAlpha = 0.28 * (1 - k); c.fillStyle = f.color; c.beginPath(); c.arc(f.x, f.y, r * 2.1, 0, 7); c.fill(); c.globalAlpha = 0.9 * (1 - k); c.beginPath(); c.arc(f.x, f.y, r, 0, 7); c.fill(); }
      else if (f.kind === 'bubble') { c.globalAlpha = 0.85 * (1 - k); const r = f.r * 1.15; c.drawImage(make('bubble', 48, 48, (c) => { const g = c.createRadialGradient(24, 24, 4, 24, 24, 22); g.addColorStop(0, 'rgba(210,245,255,.05)'); g.addColorStop(0.75, 'rgba(190,235,250,.2)'); g.addColorStop(0.94, 'rgba(235,252,255,.9)'); g.addColorStop(1, 'rgba(235,252,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 48, 48); c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.ellipse(17, 15, 5, 3, -0.7, 0, 7); c.fill(); }), f.x - r + sin(f.t * 9 + f.r) * 2, f.y - r, r * 2, r * 2); }
      else if (f.kind === 'ring') { c.globalAlpha = 1 - k; c.strokeStyle = f.color; c.lineWidth = 5 * (1 - k) + 1; c.beginPath(); c.arc(f.x, f.y, f.r * (0.2 + 0.8 * k), 0, 7); c.stroke(); }
      else { c.globalAlpha = f.text?.includes(': ') ? min(1, (1 - k) / 0.3) /* round 11: advice holds full strength until its last 30%, as it was half faded by the time it mattered */ : 1 - k * k; c.font = '600 17px Bahnschrift, "Segoe UI", sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(2,12,16,.75)'; if (f.pic && which === 'over') { this.held.push(f); this.heldT = c.getTransform(); } /* round 127: drawn after the giant's overlay (heldWords) */
      else { /* Jan 2 2027 (the stand-in, round 9: "the thin red in-world labels sit on busy sand and sponges"): a word of advice (it has a ': ') sits on a dark band, as the banner does, bolder */ if (f.text!.includes(': ')) { c.font = '700 18px Bahnschrift, "Segoe UI", sans-serif'; const w = c.measureText(f.text!).width + 18, a = c.globalAlpha; c.globalAlpha = a * 0.78; c.fillStyle = '#04121a'; c.beginPath(); c.roundRect(f.x - w / 2, f.y - 16, w, 23, 7); c.fill(); c.globalAlpha = a; } c.strokeText(f.text!, f.x, f.y); c.fillStyle = f.text!.includes(': ') ? '#fff3e0' /* round 11 (the stand-in: "it aims ahead: turn late" was dim red on the band): advice reads light */ : f.color; c.fillText(f.text!, f.x, f.y); } }
    } c.globalAlpha = 1; if (which === 'under') return; this.fx = this.fx.filter((f) => f.t < f.max); if (this.fx.length > 500) this.fx.splice(0, this.fx.length - 500);
  }
  /** The year this sea is having, as you see it in the water. */
  mood(s: Sim, W: number, H: number) {
    const m = MOOD[s.cond]; if (!m) return; const c = this.c, z = this.z, a = 1 - this.fade, t = this.now; c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    for (const [op, col, al, at] of m.wash) { c.globalCompositeOperation = op; c.globalAlpha = al * a; if (at) { const g = c.createLinearGradient(0, at > 0 ? H : 0, 0, at > 0 ? 0 : H); g.addColorStop(0, col); g.addColorStop(1, op === 'multiply' ? '#ffffff' : 'rgba(0,0,0,0)'); c.fillStyle = g; } else c.fillStyle = col; c.fillRect(0, 0, W, H); }
    c.globalCompositeOperation = 'source-over'; const spot = (i: number, par: number, vx: number, vy: number, pad: number): [number, number] => { let x = (hash(i * 3.1 + 5) * 9999 + t * vx * z - this.cam.x * par * z) % (W + pad * 2), y = (hash(i * 7.3 + 2) * 9999 + t * vy * z - this.cam.y * par * z) % (H + pad * 2); if (x < 0) x += W + pad * 2; if (y < 0) y += H + pad * 2; return [x - pad, y - pad]; };
    if (m.puffs) { const im = puff(m.puffs[0]); for (let i = 0; i < 9; i++) { const R = (190 + 190 * hash(i * 2.9)) * z, [x, y] = spot(i, 0.7, (m.drift ?? 6) * (0.6 + hash(i)), 0, R); c.globalAlpha = m.puffs[1] * a * (0.7 + 0.3 * sin(t * 0.4 + i)); c.drawImage(im, x - R, y - R * 0.6, R * 2, R * 1.2); } }
    if (m.skins) { const ids = s.T.hunters.length ? s.T.hunters : s.T.peers; for (let i = 0; i < 7; i++) { const im = this.sil('a_' + ids[i % ids.length], '#efe6cc', 0.82); if (!im) continue; const w = (90 + 90 * hash(i * 4.1)) * z, [x, y] = spot(i, 0.85, 5, 9, w); c.save(); c.globalAlpha = 0.62 * a; c.translate(x, y); c.rotate(sin(t * 0.25 + i * 2) * 0.9 + i); c.drawImage(im, -w / 2, -w * im.height / im.width / 2, w, w * im.height / im.width); c.restore(); } }
    const q = m.bits; if (q) { c.fillStyle = c.strokeStyle = q.color; c.lineCap = 'round'; for (let i = 0; i < q.n; i++) { const k = 0.5 + hash(i * 1.7), [x, y] = spot(i, 0.5 + k * 0.6, q.vx * k, q.vy * k, 60), R = q.r * k * z, w = t * (0.4 + k) + i; c.globalAlpha = a * q.a * (0.55 + 0.45 * sin(w * 1.7)); c.beginPath(); if (q.kind === 'dot') { c.arc(x + sin(w) * 8 * z, y, R, 0, 7); c.fill(); } else if (q.kind === 'flake') { c.ellipse(x + sin(w) * 16 * z, y, R, R * (0.25 + 0.6 * abs(sin(w * 0.8))), w, 0, 7); c.fill(); } else if (q.kind === 'ice') { c.lineWidth = max(1, R * 0.22); for (let j = 0; j < 3; j++) { const b = w * 0.3 + j * PI / 3; c.moveTo(x - cos(b) * R, y - sin(b) * R); c.lineTo(x + cos(b) * R, y + sin(b) * R); } c.stroke(); } else { const v = s.T.water.tide ? sin(s.time * 0.16) : 1; c.lineWidth = max(1, 1.6 * k * z); c.moveTo(x, y); c.lineTo(x - v * 130 * k * z, y + 9 * z * k); c.stroke(); } } }
    c.restore();
  }
  /** What your eyes cannot reach. */
  murk(s: Sim, T: { murk: number }, W: number, H: number, dt: number) {
    const k = 8, d = this.dark, w = Math.ceil(W / k), h = Math.ceil(H / k); if (d.width !== w || d.height !== h) { d.width = w; d.height = h; } const g = d.getContext('2d')!;
    const deep = clamp((this.cam.y - TOP) / (FLOOR - TOP), 0, 1); this.sightNow += (s.me.st.sight * (1 - T.murk * 0.3) - this.sightNow) * min(1, dt * 1.5); const eyes = s.me.st.sight > 300, r = this.sightNow * this.z / k;
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); this.lift += (max(s.fork && s.deadT <= 0 ? 0.8 : 0, this.shot?.k === 'cut' ? 0.85 * this.shotIn() /* round 177: a cutaway is lit too: away from your animal the murk was black */ : 0, this.camK < 1 ? min(0.8, (1 - this.camK) * 1.6) : 0 /* round 172: a pulled-back shot lifts the dark, as a film crew lights the water, or the wide shot showed a ring of black */) - this.lift) * min(1, dt * 1.5); g.fillStyle = `rgba(2,12,17,${(eyes ? 0.8 + 0.08 * deep : 0.93) * (1 - this.lift)})`; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out';
    const hole = (x: number, y: number, R: number, a: number) => { const p = this.toScreen(x, y), q = g.createRadialGradient(p.x / k, p.y / k, R * 0.2, p.x / k, p.y / k, R); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(0.55, `rgba(0,0,0,${a * 0.86})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(p.x / k, p.y / k, R, 0, 7); g.fill(); };
    const m = s.me.spine[1]; hole(m.x, m.y, r * 1.18, 1); /* round 155 (the stand-in: "the eyespot shows a cone of what you can see"): eyes open a cone ahead of you, farther than the round light */ const cone = this.cone(s); if (cone) { const { x: hx, y: hy, a, len, w: hw } = cone, p = this.toScreen(hx, hy), R = len * this.z / k, q = g.createRadialGradient(p.x / k, p.y / k, 0, p.x / k, p.y / k, R); q.addColorStop(0, 'rgba(0,0,0,.95)'); q.addColorStop(0.75, 'rgba(0,0,0,.8)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(p.x / k, p.y / k); g.arc(p.x / k, p.y / k, R, a - hw, a + hw); g.closePath(); g.fill(); } if (s.me.st.glow) hole(m.x, m.y, (430 + 90 * s.me.st.glow) * this.z / k, 0.92); if (s.me.st.feel) for (const n of s.npcs) if (n.b.life !== 'fixed' && hypot(n.x - m.x, n.y - m.y) < s.me.st.feel && hypot(n.vx, n.vy) > 14) hole(n.x, n.y, (n.len * 0.75 + 30) * this.z / k, 0.6); if (s.mate) hole(s.mate.x, s.mate.y, 200 * this.z / k, 0.8); if (s.terror) { for (const [x, y, R, a] of seen(s.terror)) hole(x, y, R * this.z / k, a); if (s.terror.k === 'stare') { const q = this.toWorld(W / 2, H * 0.4); hole(q.x, q.y, H * 1.1 / k, 0.9); } } for (const f of s.food) if (f.kind === 'part') hole(f.x, f.y, 110 * this.z / k, 0.9); if (s.me.shockT > 0) hole(m.x, m.y, 900 * this.z / k, 1);
    // The ice lets the daylight through, and the dead water has a glow of its own: in a wave you see both close in, however dark it is.
    if (s.ice) { const band = (y: number, up: number, down: number, a: number) => { const t = this.toScreen(0, y).y / k, q = g.createLinearGradient(0, t - up, 0, t + down); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(up / (up + down), `rgba(0,0,0,${a})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, t - up, w, up + down); }; band(s.lid, 260 * this.z / k, 220 * this.z / k, 0.85); if (!s.ice.calm) band(s.anoxia, 120 * this.z / k, 260 * this.z / k, 0.6); }
    const c = this.c; c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(d, 0, 0, w * k, h * k);
    /* round 155: the cone's two edges, faint gold, so its shape reads in bright water too */ const cn = this.words ? this.cone(s) : null; if (cn) { const p = this.toScreen(cn.x, cn.y), R = cn.len * this.z; c.save(); c.strokeStyle = 'rgba(255,228,92,.32)'; c.lineWidth = 2; c.setLineDash([10, 9]); c.lineDashOffset = -this.now * 30; c.beginPath(); for (const sg of [-1, 1]) { c.moveTo(p.x + cos(cn.a + sg * cn.w) * R * 0.12, p.y + sin(cn.a + sg * cn.w) * R * 0.12); c.lineTo(p.x + cos(cn.a + sg * cn.w) * R * 0.85, p.y + sin(cn.a + sg * cn.w) * R * 0.85); } c.stroke(); c.restore(); }
  }
  /** Round 155: what your eyes see ahead: from the head, the way it faces, as long as your sight and a half; wider with more eyes. */
  cone(s: Sim): { x: number; y: number; a: number; len: number; w: number } | null { if (s.deadT > 0) return null; const n = live(s.me.g).filter((q) => q.k === 'spot' || q.k === 'eye' || q.k === 'lens' || q.k === 'lenses' || q.k === 'stalk').length; if (!n) return null; const h = s.me.spine[0], b = s.me.spine[2]; return { x: h.x, y: h.y, a: atan2(h.y - b.y, h.x - b.x), len: this.sightNow * 1.6 + s.me.len * 0.5, w: min(0.75, 0.36 + 0.1 * n) }; }
}
/** wash: how, color, how much, and where from (1 below, -1 above, else everywhere). */
interface Mood { wash: [GlobalCompositeOperation, string, number, number?][]; puffs?: [string, number]; drift?: number; skins?: boolean; bits?: { n: number; color: string; r: number; a: number; vx: number; vy: number; kind: 'dot' | 'flake' | 'ice' | 'streak' } }
const MOOD: Partial<Record<CondKey, Mood>> = {
  feast: { wash: [['soft-light', '#9be04a', 0.3]], puffs: ['#7fbf3a', 0.13], bits: { n: 110, color: '#c9f27a', r: 2.6, a: 0.6, vx: 8, vy: -5, kind: 'dot' } },
  warm: { wash: [['soft-light', '#ffa64c', 0.6], ['lighter', '#7a3c10', 0.6, -1]], bits: { n: 26, color: '#ffe2b0', r: 1.8, a: 0.5, vx: 26, vy: -16, kind: 'dot' } },
  away: { wash: [['soft-light', '#cfe9ff', 0.16]] },
  glass: { wash: [['soft-light', '#e8ffff', 0.42], ['lighter', '#103a44', 0.45, -1]] },
  molting: { wash: [['soft-light', '#e8d8a8', 0.2]], skins: true, bits: { n: 44, color: '#efe6cc', r: 4, a: 0.5, vx: 4, vy: 12, kind: 'flake' } },
  lean: { wash: [['color', '#8a8a84', 0.6]] },
  mating: { wash: [['soft-light', '#ff8aa8', 0.5], ['lighter', '#3a1424', 0.5, 1]], puffs: ['#ffb4c0', 0.12], bits: { n: 150, color: '#ffd0c4', r: 4, a: 0.85, vx: 5, vy: -12, kind: 'dot' } },
  sick: { wash: [['multiply', '#c8c87a', 0.55], ['color', '#8a8a30', 0.28]], puffs: ['#a8a23a', 0.2] },
  red: { wash: [['multiply', '#f08a70', 0.6, -1], ['soft-light', '#ff3a1c', 0.4]], puffs: ['#c22a18', 0.24], bits: { n: 70, color: '#ff8a5c', r: 2, a: 0.5, vx: 9, vy: 2, kind: 'dot' } },
  night: { wash: [['color', '#56606c', 0.4], ['multiply', '#8a90a4', 0.6]], bits: { n: 130, color: '#b4b2ae', r: 3.2, a: 0.7, vx: -7, vy: 26, kind: 'flake' } },
  thin: { wash: [['color', '#8a6a78', 0.5], ['multiply', '#b08a92', 0.7]], puffs: ['#6a4254', 0.34], drift: 3 },
  hunted: { wash: [['multiply', '#b08078', 0.6], ['color', '#5a4a5a', 0.25]] },
  cold: { wash: [['soft-light', '#b8e4ff', 0.45], ['lighter', '#16303e', 0.6, -1]], bits: { n: 60, color: '#e6f8ff', r: 5, a: 0.6, vx: 5, vy: 10, kind: 'ice' } },
  old: { wash: [['multiply', '#94a09a', 0.35]] },
  storm: { wash: [['multiply', '#9a9284', 0.5]], puffs: ['#a08a60', 0.34], drift: 60, bits: { n: 90, color: '#f0f4e4', r: 2, a: 0.6, vx: 30, vy: 3, kind: 'streak' } },
};
function zig(c: C2, x: number, y: number, r: number) { c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 4; i++) c.lineTo(x + (random() - 0.5) * r, y + (random() - 0.5) * r); c.stroke(); }
const puff = (color: string) => { const i = pic('u_puff'); return make('puff' + color + !!i, 128, 128, (c) => { if (!i) return; c.drawImage(i, 0, 0, 128, 128); c.globalCompositeOperation = 'source-in'; c.fillStyle = color; c.fillRect(0, 0, 128, 128); }); };
/** The moving net of light that waves throw, as a tile. floor: for the sea bed; otherwise for the surface seen from below, bright at the top. */
function caustic(floor: boolean) { return make('caustic' + floor, 256, 256, (c) => {
  const d = c.createImageData(256, 256), T = 2 * PI; for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const px = x / 256 * T - 250, py = y / 256 * T - 250; let i = px, j = py, v = 1; for (let n = 0; n < 5; n++) { const t = 3.2 * (1 - 3.5 / (n + 1)), a = px + cos(t - i) + sin(t + j); j = py + sin(t - j) + cos(t + i); i = a; v += 1 / hypot(px / (sin(i + t) / 0.005), py / (cos(j + t) / 0.005)); } v = 1.17 - Math.pow(v / 5, 1.4); const b = clamp(Math.pow(abs(v), 8), 0, 1), f = y / 255, k = floor ? sin(min(1, f * 5) * PI / 2) * (1 - f) : min(1, f * 3) * Math.pow(1 - f, 1.3), o = (y * 256 + x) * 4; d.data[o] = 235; d.data[o + 1] = 255; d.data[o + 2] = 240; d.data[o + 3] = 255 * b * k; } c.putImageData(d, 0, 0); }); }
const SAND: Record<string, string> = { garden: '#9a7a40', mud: '#a07f48', china: '#c8a860', greenland: '#7a8696', emu: '#d8bc82', burgess: '#5a6a7c', marble: '#6a7670', last: '#b98552', phosphate: '#c08a4c', qingjiang: '#6f6896', reef: '#dfe6dc', xiaoshiba: '#6e6a3a', kaili: '#9a8a5c', utah: '#4a4644' };
function mix(a: string, b: string, k: number, dark: number) { const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round((v + (y[i] - v) * k) * dark)).join()})`; }
/** A torn piece of a painted animal. */
function chunk(id: string, slice: number, v: number) { const i = pic('a_' + id), an = ANIMS[id], w = an ? pic('w_' + id) : null; if (!i && !(w && an)) return null; const W = i ? i.naturalWidth : w!.naturalWidth / 4, H = i ? i.naturalHeight : w!.naturalHeight / 3, sz = min(W * 0.2, 110), hh = min(H, sz * 1.5);
  return make('chunk' + id + floor(slice * 8) + v + !!i, sz, hh, (c) => { c.beginPath(); for (let k = 0; k < 11; k++) { const a = k / 11 * 6.28, r = 0.36 + 0.14 * hash(k * 5 + v * 31 + slice * 90); c.lineTo(sz / 2 + cos(a) * sz * r, hh / 2 + sin(a) * hh * r); } c.closePath(); c.save(); c.clip(); c.drawImage((i ?? w)!, min(W - sz, slice * W * 0.95), (H - hh) / 2, sz, hh, 0, 0, sz, hh); c.restore(); c.globalCompositeOperation = 'source-atop'; c.strokeStyle = 'rgba(190,50,60,.75)'; c.lineWidth = sz * 0.09; c.stroke(); }); }
/** A part by itself: a pickup in the water, a card in the editor. The numbers fit each into a square (tools/icons.cjs measures them). */
const FIT: Record<string, [number, number, number]> = { pore: [9.30, 0.012, 0.012], hooks: [4.71, -0.382, -0.194], hooks1: [4.21, -0.368, 0.068], hooks2: [2.74, -0.425, 0.051], rasp: [6.45, -0.355, -0.274], rasp1: [6.25, -0.391, -0.141], rasp2: [6.90, -0.397, -0.103], gnath: [4.00, -0.010, -0.135], gnath1: [5.00, -0.013, -0.219], gnath2: [5.33, -0.020, -0.247], probo: [3.88, -0.413, -0.015], probo1: [3.70, -0.435, -0.032], probo2: [4.04, -0.460, -0.005], comb: [3.42, -0.329, -0.308], comb1: [3.67, -0.317, -0.339], comb2: [3.70, -0.306, -0.380], mandible: [6.78, -0.280, 0.008], mandible1: [4.82, -0.392, 0.006], mandible2: [6.35, -0.278, 0.008], grasp: [3.13, -0.336, -0.195], grasp1: [3.15, -0.335, -0.197], grasp2: [3.15, -0.327, -0.185], cone: [6.67, 0.008, 0.133], cone1: [6.78, 0.008, 0.144], cone2: [6.78, 0.008, 0.144], tentacle: [2.60, -0.406, -0.039], tentacle1: [2.55, -0.398, -0.041], tentacle2: [2.55, -0.420, -0.041], shears: [5.26, -0.355, 0.007], shears1: [3.51, -0.360, 0.004], shears2: [5.06, -0.361, 0.006], pincer: [3.33, -0.350, 0.192], pincer1: [4.08, -0.286, 0.189], pincer2: [2.40, -0.368, 0.042], spine: [4.35, 0.000, 0.478], spine1: [3.85, 0.005, 0.500], spine2: [3.85, 0.005, 0.500], ram: [3.96, 0.005, 0.441], ram1: [4.82, 0.012, 0.440], ram2: [4.49, 0.017, 0.433], club: [3.36, 0.050, 0.433], club1: [3.64, 0.045, 0.427], club2: [3.15, 0.047, 0.429], lash: [2.42, 0.048, 0.421], lash1: [3.64, 0.123, 0.427], lash2: [2.55, 0.054, 0.424], dart: [3.15, 0.004, 0.437], dart1: [3.48, 0.004, 0.439], dart2: [3.23, 0.000, 0.435], quills: [4.55, 0.017, 0.443], quills1: [4.49, 0.017, 0.433], quills2: [4.55, 0.011, 0.432], smash: [3.39, 0.013, 0.432], smash1: [3.03, 0.004, 0.432], smash2: [3.25, 0.012, 0.435], popper: [3.28, 0.008, 0.434], popper1: [3.70, 0.014, 0.435], popper2: [3.33, 0.013, 0.433], blade: [2.82, 0.014, 0.437], blade1: [2.67, 0.003, 0.433], blade2: [3.33, 0.013, 0.433], spray: [5.80, 0.014, 0.442], spray1: [5.33, 0.007, 0.447], spray2: [6.25, 0.016, 0.438], leech: [5.48, 0.014, 0.445], leech1: [7.14, 0.018, 0.446], leech2: [6.35, 0.016, 0.437], boom: [4.82, 0.012, 0.440], boom1: [4.21, 0.005, 0.437], boom2: [4.65, 0.017, 0.442], mine: [6.78, 0.034, 0.449], mine1: [7.14, 0.018, 0.446], mine2: [6.35, 0.040, 0.437], guard: [8.70, 0.043, 0.435], guard1: [8.70, 0.043, 0.435], guard2: [6.67, 0.042, 0.433], arc: [4.88, 0.061, 0.439], arc1: [4.08, 0.031, 0.429], arc2: [4.94, 0.037, 0.451], venom: [6.15, 0.008, 0.377], venom1: [6.25, 0.008, 0.422], venom2: [5.88, 0.007, 0.426], shock: [3.88, 0.005, -0.112], shock1: [3.81, 0.005, -0.110], shock2: [4.55, 0.011, -0.119], spot: [21.05, 0.026, -0.211], hairs: [5.97, 0.007, 0.425], hairs1: [5.71, 0.000, 0.443], hairs2: [5.80, 0.007, 0.406], feeler: [2.88, -0.457, 0.306], feeler1: [3.42, -0.466, 0.432], feeler2: [3.39, -0.458, 0.428], nose: [7.84, 0.029, 0.441], nose1: [8.33, 0.042, 0.438], nose2: [9.09, 0.045, 0.443], eye: [5.80, -0.065, 0.413], eye1: [6.56, -0.041, 0.377], eye2: [5.13, -0.038, 0.410], lens: [10.26, 0.013, 0.321], lens1: [9.76, 0.012, 0.293], lens2: [10.81, 0.014, 0.351], stalk: [5.19, 0.032, 0.487], stalk1: [5.13, 0.064, 0.474], stalk2: [5.19, 0.058, 0.357], lateral: [3.48, 0.004, -0.143], lateral1: [4.40, 0.005, -0.231], lateral2: [4.60, 0.006, -0.259], glow: [5.33, 0.007, 0.253], glow1: [5.33, 0.007, 0.253], glow2: [5.33, 0.007, 0.253], cilia: [4.30, -0.059, 0.091], flagellum: [2.19, 0.473, -0.014], bristle: [4.00, 0.160, -0.235], bristle1: [4.00, 0.150, -0.210], bristle2: [4.00, 0.140, -0.210], leg: [3.70, -0.046, -0.255], leg1: [3.28, 0.000, -0.250], leg2: [3.54, -0.031, -0.261], ribbon: [3.15, 0.004, 0.173], ribbon1: [2.52, 0.003, 0.164], ribbon2: [3.15, 0.004, 0.185], flaps: [2.56, 0.071, -0.154], flaps1: [2.58, 0.113, -0.252], flaps2: [2.65, 0.056, -0.142], tail: [3.74, 0.393, 0.005], tail1: [3.54, 0.354, 0.004], tail2: [2.50, 0.456, 0.003], siphon: [6.35, 0.341, 0.079], siphon1: [5.33, 0.360, 0.127], siphon2: [5.06, 0.310, 0.032], paddle: [3.17, 0.206, -0.353], paddle1: [3.60, 0.167, -0.338], paddle2: [2.84, 0.223, -0.362], chamber: [4.17, 0.005, 0.458], chamber1: [5.33, 0.007, 0.413], chamber2: [2.90, 0.123, 0.156], slime: [4.60, 0.006, 0.075], slime1: [5.00, 0.013, 0.081], slime2: [4.40, 0.005, 0.066], plate: [3.74, 0.005, 0.112], plate1: [4.08, 0.010, 0.133], plate2: [3.67, 0.005, 0.106], pigment: [4.60, 0.006, -0.149], pigment1: [4.04, 0.005, -0.116], pigment2: [4.12, 0.005, 0.088], enroll: [2.80, 0.003, -0.031], enroll1: [2.92, 0.004, -0.033], enroll2: [2.84, 0.004, -0.032], helmet: [5.06, 0.006, 0.006], helmet1: [3.70, 0.009, 0.005], helmet2: [4.82, 0.006, 0.006], ink: [5.97, 0.127, 0.007], ink1: [6.15, 0.131, 0.008], ink2: [6.06, 0.121, 0.008], gut: [7.69, -0.010, 0.038], gut1: [7.14, 0.018, 0.000], gut2: [6.67, 0.008, 0.017], gill: [4.65, 0.390, 0.326], gill1: [4.35, 0.380, 0.283], gill2: [4.04, 0.242, 0.237], heart: [6.78, 0.008, 0.017], heart1: [8.89, 0.011, 0.011], heart2: [7.27, 0.009, 0.009], pouch: [5.48, 0.007, -0.322], pouch1: [4.94, 0.006, -0.340], pouch2: [5.33, 0.007, -0.300], muscle: [5.06, 0.006, 0.006], muscle1: [1.65, 0.002, 0.002], muscle2: [6.35, 0.008, 0.008], adrenal: [7.02, 0.009, 0.009], adrenal1: [7.55, 0.009, 0.009], adrenal2: [7.84, 0.010, 0.010], valve: [5.00, 0.013, 0.388], valve1: [5.26, 0.013, 0.421], valve2: [4.08, 0.005, 0.439] };
export function icon(c: C2, k: PartKey, size: number, time = 0, form = 0, dye = BONE) {
  const [f, x, y] = FIT[form ? k + form : k] ?? FIT[k] ?? [2.5, 0, 0], end = ['tail', 'flagellum'].includes(k) || (PART[k].group === 'Mouths' && k !== 'gnath'); c.save(); c.translate(x * size, y * size);
  drawPart(c, { k, s: end ? (PART[k].group === 'Mouths' ? 1 : 0) : 0.5, side: end ? 0 : PART[k].belly || k === 'flaps' ? 1 : -1, rot: 0, size: 2, f: form }, size * f, dye, { phase: time, bite: 0, charge: 1 }); c.restore();
}
/** Draws every part at a plain size and finds its edges (tools/icons.cjs). Never called in play. */
export function measure() {
  const out: string[] = []; for (const k of Object.keys(PART) as PartKey[]) for (const fm of formsOf(k)) {
    const key = fm ? k + fm : k, N = 1000, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d')!, old = FIT[key]; FIT[key] = [1, 0, 0]; c.translate(N / 2, N / 2); icon(c, k, 400, 0.6, fm); if (old) FIT[key] = old; else delete FIT[key];
    const d = c.getImageData(0, 0, N, N).data; let a = N, b = 0, e = N, f = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (d[(y * N + x) * 4 + 3] > 50) { a = min(a, x); b = max(b, x); e = min(e, y); f = max(f, y); }
    const z = 400 / max(b - a, f - e); out.push(`${key}: [${z.toFixed(2)}, ${(-((a + b) / 2 - N / 2) / 400 * z).toFixed(3)}, ${(-((e + f) / 2 - N / 2) / 400 * z).toFixed(3)}]`);
  } return '{ ' + out.join(', ') + ' }';
}
export const partName = (k: PartKey) => PART[k].name;
export type { Beast, V };
void RANGE;
