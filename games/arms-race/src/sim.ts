/**
 * Evolution: Cambrian Explosion: the rules and the sea. No drawing and no browser in here, so the bots in tests/ play exactly this game.
 * World units: the player's body is about 100 long at the start of a stretch of time and 150 at its end; then the world is
 * rescaled round it (grow()), and what hunted it becomes food.
 */
import { ANSWERS, AnswerKey, BASIC, BEAST, Beast, BODIES, costOf, KIN, KitKey, kitsOf, LAST, MEMORY, NEED, PART, PartKey, Placed, PlanKey, POWER, RATIO, SCALE, SHORE, SITES, SPREAD, Start, START, STYLE, Tier, TIERS } from './data';
import { biteOf, COAT, eats, formOf, FORMS, powerOf, StatKey, tag } from './forms';
import { shapeOf, SHAPES } from './shapes';
import { COND, CondKey, CONDS, DEAL, FeatKey, From, MUT, MutKey, PACE, PAIRS, PairKey, pairOf, Relict, Run } from './run';
export type { Placed };

export const VIEW_H = 900, TOP = -1500, FLOOR = 1500, RANGE = 1900;
const { PI, sin, cos, hypot, abs, min, max, atan2, random, floor, pow, sign } = Math;
export const clamp = (v: number, a: number, b: number) => max(a, min(b, v));
const rnd = (a: number, b: number) => a + random() * (b - a);
const pick = <T,>(a: readonly T[]): T => a[floor(random() * a.length)];
export const angDiff = (a: number, b: number) => { let d = (a - b) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return d; };

// ── The body ─────────────────────────────────────────────────────────────────
/**
 * A part on the body: s runs 0 (tail tip) to 1 (snout); side -1 back, +1 belly, 0 one of the two ends. size 1 to 4 is also how many
 * sockets it covers. rot is added to the way the skin faces there.
 * first: the painted animal of the first generation. It carries no visible parts; it can do what its START says. as: which start, if not the plan's own.
 */
export interface Genome { plan: PlanKey; as?: string; first?: boolean; hue: number; len: number; girth: number[]; parts: Placed[]; /** The skin it wears, if not its plan's own, and how far its parts' second color is turned. */ skin?: string; trim?: number; /** Its outline, if not the oval. */ shape?: string; /** Sockets beyond the usual, on each side. */ more?: number }
/** The outline of the painted skin. */
export const rigOf = (g: Genome) => BODIES[g.skin ?? g.plan] ?? BODIES[g.plan];
export const newGenome = (start: string): Genome => ({ plan: START[start].key, ...(START[start].id === START[start].key ? {} : { as: start }), first: true, hue: 0, len: 1, girth: [1, 1, 1, 1, 1], parts: [] });
export const cloneGenome = (g: Genome): Genome => JSON.parse(JSON.stringify(g));
/** The animal this line began as. */
export const began = (g: Genome): Start => START[g.as ?? g.plan] ?? START[g.plan];
/** What a body can do: its parts, or for the first animal the ones it was born with. */
export const live = (g: Genome): Placed[] => g.first ? began(g).born : g.parts;
/** The plain oval that follows the first animal, with the same abilities, now as parts. */
export const oval = (g: Genome, tier: number): Genome => { if (!g.first) return settle(cloneGenome(g), tier); const n = cloneGenome(g); delete n.first; n.parts = JSON.parse(JSON.stringify(began(g).born)); const coat = COAT[began(g).id]; if (coat) n.skin = coat; return settle(n, tier); };
export const genomeCost = (g: Genome) => live(g).reduce((a, p) => a + costOf(p.k, p.size), 0);
const TAPER = (s: number) => 1.1 - 0.42 * pow(abs(2 * s - 1), 2.6);
export const girthAt = (g: Genome, s: number) => { const x = clamp(s, 0, 1) * 4, i = min(3, floor(x)), t = x - i, v = g.girth, p = v[max(0, i - 1)], q = v[i], r = v[i + 1], u = v[min(4, i + 2)]; return clamp(0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - u) * t * t + (3 * q - p - 3 * r + u) * t * t * t), 0.5, 1.85) * TAPER(clamp(s, 0, 1)); };
/** Distance from the middle line to the skin, as a share of body length. */
export function skin(g: Genome, s: number, side: number) {
  if (!side) return 0; if (g.first) return RATIO[began(g).beast] * 0.3;
  const r = rigOf(g), x = clamp(s, 0, 1) * 16, i = min(15, floor(x)), f = x - i, a = side < 0 ? r.top : r.bot, v = a[i] + (a[i + 1] - a[i]) * f;
  const o = shapeOf(g), t = o.top(s), b = o.bot(s), y = (v * (t + b) - t) / 2; return side * y * (r.h / r.w) * girthAt(g, s) / g.len;
}

// ── Sockets: where parts go ──────────────────────────────────────────────────
/** Sockets along the back, and as many along the belly. A bigger or longer body has more. The two ends are one socket each, for a part of any size. */
export const sockets = (g: Genome, tier: number) => max(4, Math.round((5 + tier) * (0.4 + 0.6 * g.len)) + (g.plan === 'mandi' ? 1 : 0) + (g.more ?? 0));
export const socketS = (n: number, i: number) => 0.09 + 0.82 * i / (n - 1);
const startOf = (p: { s: number; size: number }, n: number) => clamp(Math.round((p.s - 0.09) / 0.82 * (n - 1) - (p.size - 1) / 2), 0, max(0, n - p.size));
const centre = (n: number, i: number, size: number) => socketS(n, i + (size - 1) / 2);
/** Which part covers each socket of a side (index into g.parts, -1 free). */
export function taken(g: Genome, tier: number, side: number): number[] { const n = sockets(g, tier), a = Array(n).fill(-1); g.parts.forEach((p, i) => { if (p.side !== side) return; const o = startOf(p, n); for (let k = 0; k < p.size; k++) if (o + k < n) a[o + k] = i; }); return a; }
export const room = (g: Genome, tier: number) => { const n = sockets(g, tier); return { all: n * 2 + 2, used: g.parts.reduce((a, p) => a + (p.side ? p.size : 1), 0) }; };
/** Puts every part squarely on sockets again after the body changed size. Order along the body is kept. False when a side is overfull. */
export function fits(g: Genome, tier: number) { const n = sockets(g, tier); return [-1, 1].every((d) => g.parts.filter((p) => p.side === d).reduce((a, p) => a + p.size, 0) <= n); }
export function settle(g: Genome, tier: number): Genome {
  const n = sockets(g, tier); for (const d of [-1, 1]) {
    const row = g.parts.filter((p) => p.side === d).sort((a, b) => a.s - b.s), at = row.map((p) => startOf(p, n));
    for (let i = 1; i < row.length; i++) at[i] = max(at[i], at[i - 1] + row[i - 1].size); let end = n; for (let i = row.length - 1; i >= 0; i--) { at[i] = min(at[i], end - row[i].size); end = at[i]; }
    row.forEach((p, i) => { p.s = centre(n, max(0, at[i]), p.size); });
  } return g;
}
/** Why a part cannot go on that side, or ''. */
export const refuses = (k: PartKey, side: number) => PART[k].belly && side !== 1 ? `${PART[k].name} only work${PART[k].name.endsWith('s') ? '' : 's'} on the belly.` : PART[k].sides && !side ? 'Fins and flaps go along the back or the belly.' : '';
/** The nearest place on that side where a part of this size fits, or null. side 0: the nearer end. */
export function spotFor(g: Genome, tier: number, k: PartKey, size: number, s: number, side: -1 | 0 | 1): { s: number; side: -1 | 0 | 1 } | null {
  if (refuses(k, side)) return null; if (!side) { const e = s > 0.5 ? 1 : 0; return g.parts.some((p) => !p.side && p.s === e) ? null : { s: e, side: 0 }; }
  const n = sockets(g, tier), t = taken(g, tier, side), want = (s - 0.09) / 0.82 * (n - 1) - (size - 1) / 2; let best = -1, bd = 1e9;
  for (let i = 0; i + size <= n; i++) { let ok = true; for (let j = 0; j < size; j++) if (t[i + j] >= 0) ok = false; if (ok && abs(i - want) < bd) { bd = abs(i - want); best = i; } }
  return best < 0 ? null : { s: centre(n, best, size), side };
}
export function addPart(g: Genome, tier: number, k: PartKey, size: number, s: number, side: -1 | 0 | 1) { const q = spotFor(g, tier, k, size, s, side); if (!q) return false; g.parts.push({ k, size, rot: 0, ...q }); return true; }

/**
 * How well a way of swimming works at each size. To something small, water is syrup: hairs and whips row in it and a fin does nothing.
 * To something big it is thin: hairs do nothing and a fin throws it backward. (Low and high Reynolds number.)
 */
const SYRUP = [1, 0.92, 0.74, 0.56, 0.44, 0.36, 0.3, 0.26], THIN = [0.4, 0.5, 0.72, 0.86, 0.95, 1, 1, 1];
export interface Stats { speed: number; floor: number; turn: number; sight: number; smell: number; hp: number; heal: number; breathBack: number; gills: number; dash: number; bite: number; reach: number; food: number; plant: boolean; meat: boolean; hunts: boolean; spines: number; plates: number; slip: number; flinch: number; hide: number; shock: number; venom: number; drag: number; girth: number; kits: Set<KitKey>; stalk: boolean; feel: number; glow: number; enroll: number; helmet: number; ink: number; pouch: boolean; /** Seconds between bites, as a share of the usual. */ snap: number }
export function stats(g: Genome, tier: number): Stats {
  const parts = live(g), kits = kitsOf(parts), pw = (k: PartKey, f: (p: Placed) => number = () => 1) => parts.reduce((a, p) => p.k === k ? a + powerOf(p) * f(p) : a, 0);
  const syrup = SYRUP[tier] ?? 0.26, thin = THIN[tier] ?? 1, rear = (p: Placed) => p.s < 0.34 ? 1 : 0.35, front = (p: Placed) => p.s > 0.5 ? 1 : 0.5;
  const flag = pw('flagellum', rear) * 44 * syrup, cil = pw('cilia') * 24 * syrup, tail = pw('tail', rear) * 60 * thin, flap = pw('flaps') * 30 * thin, rib = pw('ribbon') * 16 * max(0.7, thin), bri = pw('bristle') * 15, oar = pw('paddle') * 68 * thin * thin, float = pw('chamber');
  const girth = g.first ? 1 : g.girth.reduce((a, v) => a + v, 0) / 5 * (0.5 + 0.5 * g.len);
  const drag = (float ? 0.5 : 1) * (pw('spine') * 0.011 + pw('plate') * 0.022 + pw('helmet') * 0.02 + (girth - 1) * 0.3 + (parts.length > 10 ? 0.003 * (parts.length - 10) : 0));
  const mouths = parts.filter((p) => PART[p.k].group === 'Mouths');
  const out: Stats = {
    speed: (142 + 165 * (1 - Math.exp(-(flag + cil + tail + flap + rib + bri + oar + pw('leg') * 5) / 140))) * (g.plan === 'chord' ? 1.12 : 1) * clamp(1 - drag, 0.55, 1.15), floor: 110 * (1 - Math.exp(-(pw('leg') * 38 + pw('bristle') * 22) / 110)),
    turn: 2.6 + 1.9 * (1 - Math.exp(-(pw('cilia') * 0.26 * syrup + pw('flaps') * 0.5 * thin + pw('ribbon') * 0.34 + pw('paddle') * 0.55 * thin) / 1.5)) - (g.len - 1) * 1.3,
    sight: 300 + 660 * (1 - Math.exp(-(min(220, pw('spot', front) * 75) + pw('eye', front) * 215 + pw('lens', front) * 330 + pw('stalk', front) * 250) / 480)), smell: pw('feeler') ? min(2300, 1100 + 400 * pw('feeler')) : 0,
    hp: 6 + tier + (g.plan === 'lobo' ? 2 : 0) + Math.round((girth - 1) * 6) + Math.round(pw('heart') * 1.7), heal: min(0.5, pw('heart') * 0.07), gills: pw('gill'),
    breathBack: (0.16 + 0.17 * (1 - Math.exp(-pw('gill') * 0.28 - float * 0.34))) * (g.plan === 'moll' ? 1.4 : 1), dash: (2.05 + 0.9 * (1 - Math.exp(-pw('siphon') * 0.3))) * (g.plan === 'arrow' ? 1.25 : 1),
    bite: g.plan === 'radio' ? 1.25 : 1, reach: g.plan === 'priap' ? 1.4 : 1, food: (1 + 0.45 * (1 - Math.exp(-pw('gut') * 0.22))) * (g.plan === 'bristle' ? 1.15 : 1),
    plant: mouths.some((p) => eats(p, 'plant')), meat: mouths.some((p) => eats(p, 'meat')), hunts: mouths.some((p) => biteOf(p)),
    spines: pw('spine'), plates: pw('plate'), slip: min(0.45, 1 - pow(0.91, pw('slime'))), flinch: min(0.4, 1 - pow(0.92, pw('hairs'))), hide: max(0.5, 1 - 0.12 * pw('pigment')), shock: pw('shock') / 1.8, venom: pw('venom') / 1.8, drag, girth, kits,
    stalk: pw('stalk') > 0, feel: pw('lateral') ? min(1700, 650 + 330 * pw('lateral')) : 0, glow: pw('glow'), enroll: pw('enroll'), helmet: pw('helmet'), ink: pw('ink'), pouch: pw('pouch') > 0, snap: 1,
  };
  // What the forms of the parts add and take.
  const ADD = new Set<StatKey>(['hp', 'spines', 'plates', 'slip', 'flinch', 'venom', 'feel']), sum: Partial<Record<StatKey, number>> = {};
  for (const p of parts) { const x = formOf(p)?.x; if (x) for (const k of Object.keys(x) as StatKey[]) sum[k] = (sum[k] ?? 0) + x[k]! * POWER[p.size] / 1.8; }
  if (!g.first) { const x = shapeOf(g).x; for (const k of Object.keys(x) as StatKey[]) sum[k] = (sum[k] ?? 0) + x[k]!; }
  for (const k of Object.keys(sum) as StatKey[]) if (ADD.has(k)) out[k] = k === 'feel' ? max(out.feel, min(1700, sum.feel!)) : max(k === 'hp' ? 3 : 0, k === 'hp' ? Math.round(out.hp + sum.hp!) : out[k] + sum[k]!); else out[k] *= clamp(1 + sum[k]!, 0.7, 1.35);
  out.flinch = min(0.45, out.flinch); out.hide = max(0.5, out.hide); if (kits.has('drive')) out.speed *= 1.1; if (kits.has('picture')) out.sight *= 1.25; return out;
}
/** Damage a second of every mouth, for the editor. */
export const biteRate = (g: Genome, tier: number, st = stats(g, tier)) => live(g).reduce((a, p) => { const b = biteOf(p); return b ? a + b[0] * POWER[p.size] / 1.8 / b[1] : a; }, 0) * st.bite / st.snap;

/** Seconds a hunter draws back before a strike, what a strike does, and how much more a spent hunter feels a bite. */
const COIL: Record<Difficulty, number> = { easy: 0.75, normal: 0.62, hard: 0.54 }, LOCK = 0.3, STRIKE = 3.8, OPEN = 1.6;

// ── Things in the water ──────────────────────────────────────────────────────
export interface V { x: number; y: number }
export const NODES = 14;
/** A body made of parts: the player, its mate, its brood. (x, y) is the snout; spine[0] the snout, the last one the tail. */
/** Seconds a mouthful takes from mouth to gut. Seconds your young take to grow up, and their size beside yours when they hatch and when they are grown. */
/** Your size beside a hunter's: from EVEN it lets you be, from RUNS it flees. */
export const EVEN = 1.02, RUNS = 1.15;
/** A drift line: where water meets water, what floats gathers in long winding rows. */
const line = (x: number, y: number, side: number, n: number) => { const w = rnd(45, 110), k = rnd(0.35, 0.6), o = rnd(0, 6.28), up = rnd(-12, 12); return Array.from({ length: n }, (_, i) => ({ x: x + side * i * 52 + rnd(-6, 6), y: clamp(y + up * i + w * (sin(o + i * k) - sin(o)) + rnd(-6, 6), TOP + 70, FLOOR - 70) })); };
export const GULP = 0.7, GROWN = 80, SMALL = 0.36, BIG = 0.72;
/** How hard a mouth pulls food in, and how far past its bite it reaches for it. */
export const DRAW = 190, GAPE = 52;
export interface Body { x: number; y: number; a: number; vx: number; vy: number; roll: number; len: number; g: Genome; st: Stats; hp: number; spine: V[]; phase: number; hurt: number; bite: number; cool: Record<number, number>; dashT: number; breath: number; charge: number; shockT: number; stun: number; poison: number; born: number; target?: V; alive: boolean;
  /** Mouthfuls on their way down: 0 at the mouth, 1 in the gut. big: how far each one swells the body. */
  gulps?: { k: number; big: number }[] }
export interface Npc { id: number; b: Beast; x: number; y: number; a: number; vx: number; vy: number; roll: number; len: number; hp: number; max: number; phase: number; state: 'calm' | 'flee' | 'hunt' | 'coil' | 'lunge' | 'tired'; t: number; hurt: number; stun: number; poison: number; bite: number; apex: boolean; tx: number; ty: number; peace: number; prey?: Npc; seen: number; frozen: boolean; slow: number;
  /** A shoal: the one it follows and its place beside that one. The one in front has none. kin: it belongs to a shoal. alarm: until when the whole shoal is in fright, and of what (nothing: of you). */
  lead?: Npc; ox?: number; oy?: number; kin?: boolean; feedingAt?: number; /** Surprised: until when it has not understood yet. */ late?: number; /** First bitten when it had not seen you: until when its death is a clean kill. */ clean?: number; brisk?: number; /** A hunter that has once run from you, and one that hunted you a sea ago. */ cowed?: boolean; was?: boolean; alarm?: number; from?: V;
  /** Seconds it is still gripped by your tentacles, and seconds a wound goes on bleeding. */
  held: number; bleed: number;
  /** Its own armor: what its kind has, or what its line has grown in answer to the player (wears). */
  hard: boolean; spiny: boolean; quick: boolean; wears: { shell: boolean; thorn: boolean };
  /** A giant's fight: which move, how long is left of it, how many strikes are left in it, the pause before the next, and the warning light. */
  move: '' | 'wind' | 'rush' | 'suck' | 'under' | 'burst' | 'fade' | 'reach' | 'haul'; mt: number; left: number; rest: number; tell: number; cling: number;
  /** The body as a chain from snout to tail. w: how fast it is turning. d: the side a walker or drifter faces. */
  spine: V[]; w: number; d: 1 | -1; mx: number; my: number;
  /** A lost line of the player's, gone wild: its body. */
  g?: Genome }
export interface Food { id: number; kind: 'algae' | 'plankton' | 'mat' | 'meat' | 'part'; x: number; y: number; vx: number; vy: number; r: number; val: number; a: number; spin: number; life: number; beast?: string; slice?: number; part?: PartKey; left?: number; bad?: boolean }
export interface Cloud { x: number; y: number; r: number; t: number; ink?: boolean }
export type Ev =
  | { k: 'runs'; b: Beast; was: boolean } | { k: 'eat'; x: number; y: number; food: Food['kind']; val: number; row: number } | { k: 'bite'; x: number; y: number; n: number; by: 'you' | 'other'; clink?: boolean; blood: string }
  | { k: 'kill'; x: number; y: number; b: Beast; len: number; a: number; mine: boolean; apex: boolean } | { k: 'part'; part: PartKey; x: number; y: number; lost?: PartKey } | { k: 'log'; b: Beast }
  | { k: 'hurt'; x: number; y: number; n: number; by: string } | { k: 'block'; x: number; y: number; why: string } | { k: 'dash' } | { k: 'coil'; b: Beast } | { k: 'dodge'; x: number; y: number } | { k: 'shock'; x: number; y: number; r: number } | { k: 'die'; by: string; lost: number; swap: boolean }
  | { k: 'grow'; tier: number } | { k: 'call' } | { k: 'mate' } | { k: 'alarm'; b: Beast } | { k: 'event'; what: Happening } | { k: 'shore' } | { k: 'end'; last: boolean }
  | { k: 'fork' } | { k: 'answer'; up?: AnswerKey; down?: AnswerKey } | { k: 'giant'; b: Beast } | { k: 'note'; x: number; y: number; t: string } | { k: 'burst'; x: number; y: number }
  | { k: 'draft' } | { k: 'mut'; m: MutKey; pair?: PairKey } | { k: 'feat'; f: FeatKey } | { k: 'egg'; n: number } | { k: 'extinct'; by: string } | { k: 'relict'; name: string; dead?: boolean } | { k: 'tail' };
export type Happening = 'carcass' | 'slide' | 'bloom' | 'school';
export interface Snap { tier: number; gen: number; g: Genome }
export type Difficulty = 'easy' | 'normal' | 'hard';
export interface Input { dx: number; dy: number; dash: boolean; shock: boolean }
export interface Save { v: 2; g: Genome; tier: number; growth: number; dna: number; banked: number; gen: number; parts: PartKey[]; log: Record<string, number>; hist: Snap[]; diff: Difficulty; time: number; plant: number; meat: number; kills: number; deaths: number; done: boolean; sites?: number[]; giant?: string; answers?: Partial<Record<AnswerKey, number>>; press?: Partial<Record<AnswerKey, number>>; fork?: Way[]; run?: Run }
export interface Way { site: number; giant: string; cond?: CondKey }

const DIFF = { easy: { hurt: 0.5, speed: 0.88, lose: 0 }, normal: { hurt: 1.35, speed: 1.04, lose: 0.5 }, hard: { hurt: 1.7, speed: 1.12, lose: 1 } } as const;
let ids = 1;
export const SEGS = 9;
const HIT = 0.4, MISS = 4;
/** How far a giant cephalopod's arms go. */
export const ARMS = 620;
/** How far each joint of an animal bends: worms and fish a lot, radiodonts some, shells hardly. */
const BENDY = new Set(['Arrow worm kin', 'Bristle worm', 'Mud worm', 'Our side of the family']), SOME = new Set(['Radiodont', 'Opabiniid', 'Lobopodian', 'Mollusc kin', 'Garden animal']);
export const flex = (b: Beast) => b.hard ? 0.07 : BENDY.has(KIN[b.id]?.name) ? 0.26 : SOME.has(KIN[b.id]?.name) ? 0.17 : 0.11;

export class Sim {
  tier = 0; growth = 0; dna = 0; banked = 0; gen = 1; time = 0; plant = 0; meat = 0; kills = 0; deaths = 0; done = false; diff: Difficulty = 'normal';
  parts = new Set<PartKey>(); log: Record<string, number> = {}; hist: Snap[] = [];
  me: Body; mate: Body | null = null; brood: Body[] = []; npcs: Npc[] = []; food: Food[] = []; clouds: Cloud[] = []; evs: Ev[] = [];
  /** Which of the sites each step was spent in, the giant of this one, and the choice in front of the player, if any (the sea waits for it). */
  sites: number[] = [0]; giant = 'protohertzina'; fork: Way[] | null = null;
  /** The Cambrian is over and the player is reading about it: the sea waits for onward(). */
  ashore = false;
  /** How far each answer of the sea has got (0 to 3), and what is pushing it further since the last generation. */
  answers: Partial<Record<AnswerKey, number>> = {}; press: Partial<Record<AnswerKey, number>> = {};
  /** The counted run, or null in the endless game. */
  run: Run | null = null; private mu = new Set<MutKey>(); private pa = new Set<PairKey>(); private sea: Tier | null = null; private seaOf = '';
  /** Short-lived things a mutation keeps count of: all in seconds, but for the stack, the chain, the bites and the seas without a mate. */
  t = { stack: 0, lust: 0, rage: 0, toxin: 0, chain: 0, meal: 0, still: 0, calm: 0, spark: 0, bites: 0, wounded: false, sea: 0, alone: 0, adren: 0, molt: 0, nurse: 0 };
  get T(): Tier {
    const t = SITES[this.tier][this.sites[this.tier] ?? 0] ?? TIERS[this.tier]; if (!this.run) return t; const id = this.tier + t.key + this.cond; if (this.sea && this.seaOf === id) return this.sea;
    const w = t.water, c = this.cond, more = c === 'feast' ? 3 : c === 'hunted' ? 4 : c === 'mating' ? 2 : 0; this.seaOf = id;
    return this.sea = { ...t, murk: c === 'night' ? min(0.75, t.murk + 0.35) : t.murk, water: { ...w, hunters: (w.hunters ?? 0) + more, ...(c === 'feast' ? { algae: (w.algae ?? 1) * 2, plankton: (w.plankton ?? 1) * 2 } : {}), ...(c === 'lean' ? { algae: (w.algae ?? 1) * 0.5, plankton: (w.plankton ?? 1) * 0.5 } : {}), ...(c === 'glass' ? { notice: (w.notice ?? 1) * 1.25 } : {}), ...(c === 'thin' ? { breath: (w.breath ?? 1) * 0.5 } : {}), ...(c === 'storm' ? { tide: max(w.tide ?? 0, 95) } : {}) } };
  }
  get cond(): CondKey { return this.run?.conds[this.tier] ?? 'calm'; }
  m(k: MutKey) { return this.mu.has(k); }
  get look(): ReadonlySet<string> { return this.mu; }
  pair(k: PairKey) { return this.pa.has(k); }
  get pairs() { return PAIRS.filter((p) => this.pa.has(p.key)); }
  private tally() { this.mu = new Set(this.run?.muts ?? []); this.pa = new Set(PAIRS.filter((p) => p.of.every((k) => this.mu.has(k))).map((p) => p.key)); }
  /** How hard the sea is: the three settings of the endless game, or the step of the ladder. */
  /** Seconds a hunter draws back before it strikes: less of a warning higher up the ladder. */
  get coil() { const r = this.run; return r ? r.level === 0 ? COIL.easy : r.level >= 8 ? 0.42 : r.level >= 2 ? COIL.hard : COIL.normal : COIL[this.diff]; }
  get D(): { hurt: number; speed: number; lose: number } { const r = this.run; if (!r) return DIFF[this.diff]; return r.level === 0 ? DIFF.easy : { hurt: (r.level >= 8 ? 1.9 : 1.5) * (0.95 + 0.14 * this.tier), speed: r.level >= 2 ? 1.12 : 1.04, lose: r.level >= 6 ? 1 : 0.5 }; }
  /** Food needed to outgrow this sea. */
  get need() { return NEED[this.tier] * (this.run ? PACE[this.tier] * (this.m('hurry') ? 0.8 : 1) * (this.cond === 'thin' ? 0.75 : 1) : 1); }
  get memory() { return MEMORY + (this.m('junk') ? 8 : 0); }
  get eggRoom() { return (this.run?.level === 0 ? 5 : 3) + (this.m('eggs') ? 1 : 0) + (this.m('cuckoo') ? 1 : 0) + (this.me?.st.pouch ? 1 : 0); }
  /** Nothing notices a body that lies still long enough. */
  get hidden() { return this.t.still > 1.2; }
  /** What a body of this line can do: its parts, and what the line has become. */
  stat(g: Genome): Stats {
    if (!this.run) return stats(g, this.tier ?? 0); const m = (k: MutKey) => this.mu.has(k); let up = g;
    if (m('twin')) { up = cloneGenome(g); if (up.first) return this.mutate(stats(g, this.tier)); up.parts.forEach((p) => { p.size = min(4, p.size + 1); }); } return this.mutate(stats(up, this.tier));
  }
  private mutate(s: Stats): Stats {
    const m = (k: MutKey) => this.mu.has(k); let hp = s.hp, sp = 1, bite = 1;
    if (m('giant')) { hp += 3; bite *= 1.15; s.turn *= 0.75; s.hide *= 1.2; } if (m('dwarf')) { sp *= 1.18; s.turn *= 1.35; hp *= 0.75; } if (m('jaw')) { bite *= 1.6; hp *= 0.75; } if (m('thick')) sp *= 0.9; if (m('hot')) { sp *= 1.2; s.breathBack *= 1.35; }
    if (m('snap')) { s.snap *= 0.69; s.reach *= 0.9; } if (m('reach')) { s.reach *= 1.5; s.snap *= 1.15; } if (m('wind')) s.breathBack *= 0.8; if (m('still')) sp *= 0.93; if (m('dirty')) bite *= 0.85; if (m('carrion')) bite *= 0.88; if (m('current')) sp *= 0.93; if (m('static')) sp *= 0.93; if (m('fat')) sp *= 0.92;
    if (m('spite')) s.slip = s.flinch = 0; if (m('warn')) s.hide *= 1.15; if (m('ghost')) { s.hide *= 0.67; hp *= 0.75; } for (const [k, n] of [['pack', 2], ['clutch', 1], ['cornered', 1], ['tail', 1], ['ink', 1], ['hurry', 2]] as const) if (m(k)) hp -= n;
    if (m('float')) { sp /= clamp(1 - max(0, s.drag), 0.55, 1); s.turn *= 1.4; } if (m('echo')) { s.sight *= 1.45; s.feel = max(s.feel, 900); if (!this.pa.has('watcher')) s.hide *= 1.1; } if (this.pa.has('watcher')) s.hide *= 0.85; if (m('slow')) { hp += 5; sp *= 0.88; s.heal = max(s.heal, 0.07); }
    if (m('glue')) bite *= 0.92; if (m('stone')) sp *= 0.97; if (m('mimic')) sp *= 0.94; if (m('segs')) s.turn *= 0.9; if (m('adren')) s.breathBack *= 0.9; if (m('swallow')) bite *= 0.92; if (m('molt')) sp *= 0.94; if (m('trophy')) { const n = this.run!.n.trophy ?? 0; hp += n * 2; bite *= 1 + 0.06 * n; } for (const [k, n] of [['float', 1], ['scar', 1], ['split', 2], ['trophy', 1]] as const) if (m(k)) hp -= n;
    if (this.cond === 'warm') sp *= 1.12; if (this.cond === 'glass') s.sight *= 1.5; if (this.cond === 'cold') sp *= 0.88; if (this.cond === 'night') s.sight = max(300, s.sight * 0.67); s.hp = max(3, Math.round(hp)); s.speed *= sp; s.floor *= sp; s.bite *= bite; return s;
  }
  has(k: AnswerKey) { return this.answers[k] ?? 0; }
  push(k: AnswerKey, n = 1) { this.press[k] = (this.press[k] ?? 0) + n; }
  /** Rescaling after growing: what is still to be shrunk (1 = nothing). */
  zoomLeft = 1; anoxia = FLOOR + 400; /** What presses down from above in the last seas (the ice, or the open air): nothing can breathe over this line. */ lid = TOP - 400; unseen = false; slide: { t: number; top: number } | null = null; nextEvent = 45; moultT = 30; deadT = 0; shore = false; spawnT = 0; foodT = 0; quiet = 0;

  constructor(g: Genome, diff: Difficulty, site = 0, run: Run | null = null) {
    this.sites = [site]; this.diff = diff; this.run = run; this.tally(); this.me = this.body(g, 0, 300, 100);
    for (const k of [...BASIC, ...live(g).map((p) => p.k)]) this.parts.add(k);
    this.hist.push({ tier: 0, gen: 1, g: cloneGenome(g) });
    this.populate(true);
    // Something to bite, and something to graze, within sight of a body that has no eyes yet.
    for (let i = 0; i < 5; i++) this.spawn('saccorhytus', 170 + i * 45, 210 + (i % 3) * 80);
    for (let i = 0; i < 4; i++) this.addFood('algae', 120 + i * 34, 400 + (i % 2) * 30);
    if (run && run.level >= 5) this.answers[pick(ANSWERS).key] = 1;
    this.deal();
  }
  static load(old: Save): Sim {
    const s = upgrade(old);
    const m = new Sim(s.g, s.diff);
    Object.assign(m, { run: s.run ?? null, tier: s.tier, growth: s.growth, dna: s.dna, banked: s.banked, gen: s.gen, log: s.log, hist: s.hist, time: s.time, plant: s.plant, meat: s.meat, kills: s.kills, deaths: s.deaths, done: s.done && s.tier >= LAST, sites: s.sites ?? [], answers: s.answers ?? {}, press: s.press ?? {} }); m.giant = s.giant ?? m.T.giants[0]; m.tally();
    m.parts = new Set(s.parts); m.me = m.body(s.g, 0, 300, m.size()); m.npcs = []; m.food = []; m.populate(true); m.shore = !m.done && m.growth >= m.need && (m.tier === SHORE || m.tier === LAST);
    if (s.fork) { m.fork = s.fork; m.evs.push({ k: 'fork' }); } if (m.run?.draft) m.evs.push({ k: 'draft' }); else m.deal(); return m;
  }
  save(): Save { return { v: 2, g: this.me.g, tier: this.tier, growth: this.growth, dna: this.dna, banked: this.banked, gen: this.gen, parts: [...this.parts], log: this.log, hist: this.hist, diff: this.diff, time: this.time, plant: this.plant, meat: this.meat, kills: this.kills, deaths: this.deaths, done: this.done, sites: this.sites, giant: this.giant, answers: this.answers, press: this.press, ...(this.fork ? { fork: this.fork } : {}), ...(this.run ? { run: this.run } : {}) }; }

  /** How hard things bite at this step. It stops climbing so steeply once the Cambrian is over. */
  get might() { return min(7, this.tier) + max(0, this.tier - 7) * 0.35; }
  get bulk() { return (this.m('giant') ? 1.2 : 1) * (this.m('dwarf') ? 0.8 : 1); }
  size() { return (100 + 50 * clamp(this.growth / this.need, 0, 1)) * this.bulk; }
  /** How big you look to a hunter. A long body counts for a little. */
  heft() { return this.size() * pow(this.me.g.len, 0.4); }
  /** An ordinary hunter lets alone what is as big as itself, and runs from what is clearly bigger and can bite. Giants and lost lines fear nothing. */
  harmless(n: Npc) { return !n.apex && !n.g && this.heft() >= n.len * EVEN; }
  fears(n: Npc) { return !n.apex && !n.g && this.me.st.hunts && this.heft() >= n.len * RUNS; }
  /** The animal's real length now, in centimetres. */
  cm() { const t = TIERS[this.tier].cm, n = TIERS[this.tier + 1]?.cm ?? 150; return t * pow(n / t, clamp(this.growth / this.need, 0, 1)) * this.bulk; }
  body(g: Genome, x: number, y: number, len: number): Body {
    const st = this.stat(g);
    return { x, y, a: 0, vx: 0, vy: 0, roll: 1, len: len * g.len, g, st, hp: st.hp, spine: Array.from({ length: NODES }, (_, i) => ({ x: x - i * len * g.len / (NODES - 1), y })), phase: rnd(0, 6), hurt: 0, bite: 0, cool: {}, dashT: 0, breath: 1, charge: 1, shockT: 0, stun: 0, poison: 0, born: this.time ?? 0, alive: true };
  }
  /** Where a point of a body is in the water, and which way its skin faces there. */
  at(c: Body, s: number, side: number, out = 1): V & { a: number; n: number } {
    const f = clamp(1 - s, 0, 1) * (NODES - 1), i = min(NODES - 2, floor(f)), k = f - i, p = c.spine[i], q = c.spine[i + 1];
    const a = atan2(p.y - q.y, p.x - q.x), off = skin(c.g, s, side) * c.len * out * side * c.roll;
    const nx = -sin(a), ny = cos(a);
    return { x: p.x + (q.x - p.x) * k + nx * off, y: p.y + (q.y - p.y) * k + ny * off, a, n: side ? a + side * sign(c.roll || 1) * PI / 2 : s > 0.5 ? a : a + PI };
  }

  // ── Filling the sea ───────────────────────────────────────────────────────
  /** How long an animal is drawn beside the player: its real size, gently squeezed so a stretch of time holds both prey and giants. */
  static len(b: Beast, tier: number) { return 112 * clamp(pow(b.cm / TIERS[tier].cm, 0.6), 0.34, 4.6); }
  spawn(id: string, x?: number, y?: number, apex = false): Npc {
    const b = BEAST[id], t = this.tier;
    let len = Sim.len(b, t) * rnd(0.9, 1.1);
    if (apex) len = max(len, 330);
    if (this.T.small.includes(id)) len = min(len, 62) * rnd(0.85, 1.1);
    else if (this.T.hunters.includes(id) && !apex) len = rnd(112, max(170, clamp(len, 115, 215) * 1.1));
    else if (!apex) len = clamp(len, 70, 300);
    const ang = rnd(0, 2 * PI), d = rnd(RANGE * 0.62, RANGE * 0.95);
    const X = x ?? this.me.x + cos(ang) * d, low = b.life === 'crawl' || b.life === 'fixed';
    const Y = y ?? (low ? FLOOR - len * (b.life === 'fixed' ? 0.35 : RATIO[id] * 0.4) : clamp(this.me.y + sin(ang) * d, max(TOP, this.lid) + 150, FLOOR - 160));
    const hp = apex ? (14 + t * 12 - max(0, t - 7) * 6) * (this.cond === 'old' ? 1.5 : 1) * ((this.run?.level ?? 0) >= 4 ? 1.33 : 1) * (this.cond === 'sick' ? 0.67 : 1) : b.life === 'fixed' ? 3 + t * 0.6 : max(1, Math.round(pow(len / 100, 1.5) * (2.6 + t * 0.55) * (b.hunts && this.cond === 'sick' ? 0.67 : 1)));
    const n: Npc = { id: ids++, b, x: X, y: Y, a: random() < 0.5 ? 0 : PI, vx: 0, vy: 0, roll: 1, len, hp, max: hp, phase: rnd(0, 9), state: 'calm', t: rnd(0, 3), hurt: 0, stun: 0, poison: 0, bite: 0, apex, tx: X, ty: Y, peace: 0, seen: 0, frozen: false, slow: 0, held: 0, bleed: 0, hard: !!b.hard, spiny: !!b.spiny, quick: false, wears: { shell: false, thorn: false }, move: '', mt: 0, left: 0, rest: 1.5, tell: 0, cling: 0, spine: [], w: 0, d: 1, mx: X, my: Y };
    n.d = n.roll = cos(n.a) >= 0 ? 1 : -1; this.lay(n); this.adapt(n); this.npcs.push(n); return n;
  }
  /** What its line has grown because of the player. */
  adapt(n: Npc) {
    if (n.b.hunts || n.b.life === 'fixed' || n.b.life === 'drift') return; const has = (k: AnswerKey) => random() < SPREAD[this.has(k)];
    if (!n.hard && (has('shell') || random() < (this.T.water.shelled ?? 0))) n.hard = n.wears.shell = true; if (!n.spiny && has('thorn')) n.spiny = n.wears.thorn = true; if (has('swift')) n.quick = true;
  }
  addFood(kind: Food['kind'], x: number, y: number, o: Partial<Food> = {}) {
    const val = { algae: 1.8, plankton: 1.2, mat: 3.5, meat: 3, part: 0 }[kind];
    const f: Food = { id: ids++, kind, x, y, vx: 0, vy: 0, ...(kind === 'algae' && random() < SPREAD[this.has('toxin')] * 0.6 ? { bad: true } : {}), r: { algae: 13, plankton: 7, mat: 34, meat: 14, part: 22 }[kind], val, a: rnd(0, 6), spin: rnd(-0.6, 0.6), life: 1e9, ...o };
    this.food.push(f); return f;
  }
  populate(all = false) {
    const t = this.T, w = t.water, me = this.me, count = (f: (n: Npc) => boolean) => this.npcs.filter(f).length;
    const want = (n: number, have: number, go: () => void) => { for (let i = have; i < n; i++) { go(); if (!all) break; } };
    const spot = (): [number, number] | [] => { if (!all) return []; const a = rnd(0, 6.28), d = rnd(480, RANGE); return [me.x + cos(a) * d, clamp(me.y + sin(a) * d, TOP + 120, FLOOR - 140)]; };
    const put = (id: string) => { const p = spot(), b = BEAST[id]; if (p.length && (b.life === 'crawl' || b.life === 'fixed')) { const n = this.spawn(id, p[0]); return n; } return this.spawn(id, p[0], p[1]); };
    want(Math.round(26 * min(1.15, w.small ?? 1)), count((n) => t.small.includes(n.b.id)), () => { const id = pick(t.small), n = put(id), c = floor(rnd(1, 4)); for (let i = 0; i < c; i++) this.spawn(id, n.x + rnd(-110, 110), n.b.life === 'crawl' ? undefined : n.y + rnd(-80, 80)); });
    want(14, count((n) => t.peers.includes(n.b.id)), () => put(pick(t.peers)));
    // Open water gets its own count, in schools, or everything ends up on the floor.
    if (all) this.lonely = 0; const swims = (b: Beast) => b.life !== 'crawl' && b.life !== 'fixed' && !b.hunts, open = [...t.small, ...t.peers].filter((i) => swims(BEAST[i]));
    if (open.length) for (let i = 0, have = count((n) => swims(n.b)); have < 42 && i < (all ? 30 : 2); i++) { const id = pick(open), n = put(id); have += this.shoal(n, t.small.includes(id) ? floor(rnd(5, 10)) : floor(rnd(0, 2))); }
    if (open.length) this.company(open);
    want(this.tier === 0 ? 0 : Math.round((2 + min(5, Math.ceil(this.tier / 2)) + (this.tier >= 3 ? 1 : 0) + (w.hunters ?? 0) + (this.me.st.hunts ? 2 : 0) + (this.run && this.run.level ? floor(this.tier / 2) : 0)) * (this.cond === 'refuge' ? 0.5 : 1)), max(count((n) => t.hunters.includes(n.b.id) && !n.apex && !this.harmless(n)), count((n) => t.hunters.includes(n.b.id) && !n.apex) - 4), () => put(pick(t.hunters)));
    want(18, count((n) => n.b.life === 'fixed'), () => put(pick(t.fixed)));
    want(this.cond === 'away' ? 0 : this.cond === 'two' || (this.run && this.run.level >= 9) ? 2 : 1, count((n) => n.apex), () => { if (this.growth < this.need * 0.18 && this.quiet <= 0) return; if (this.quiet <= 0) this.spawn(this.giant, undefined, undefined, true); });
  }
  /** Gives an animal c followers, each with a place of its own beside it. Returns how many animals that makes. */
  shoal(n: Npc, c: number) {
    if (c) n.kin = true; const w = n.len * 0.7 + 10;
    for (let i = 0; i < c; i++) { const row = floor(i / 2) + 1, side = i % 2 ? 1 : -1, ox = -row * w * 0.72 + rnd(-0.3, 0.3) * w, oy = side * (0.45 + 0.32 * (row % 3)) * w + rnd(-0.2, 0.2) * w, m = this.spawn(n.b.id, n.x + ox * cos(n.a), clamp(n.y + oy, TOP + 60, FLOOR - 60)); m.kin = true; m.lead = n; m.ox = ox; m.oy = oy; m.a = n.a; m.len *= rnd(0.82, 1); this.lay(m); m.mx = m.x; m.my = m.y; }
    return 1 + c;
  }
  /** Looks (0.7 s apart) at which next to nothing moved around you. */
  lonely = 0;
  /** Half the width of the water on the screen. The page says how wide the window is. */
  half = 615;
  /** When the water around you has run empty, a shoal from far off, out of sight, comes by instead: the sea holds no more animals than before, but they are where you are. */
  company(open: string[]) {
    const me = this.me, near = this.npcs.filter((n) => n.b.life !== 'fixed' && !n.frozen && abs(n.x - me.x) < this.half && abs(n.y - me.y) < 360).length;
    if (near >= 6) { this.lonely = 0; return; } if (++this.lonely < (near < 2 ? 1 : 3)) return; this.lonely = 0;
    const side = abs(me.vx) > 30 ? sign(me.vx) : random() < 0.5 ? -1 : 1, x = me.x + side * (this.half + rnd(90, 150) + max(0, me.vx * side) * 0.5), y = clamp(me.y + me.vy * 1.5 + rnd(-200, 200), max(TOP, this.lid) + 150, min(FLOOR, this.anoxia) - 160);
    const far = this.npcs.filter((n) => n.kin && !n.lead && n.state === 'calm' && n.hp > 0 && hypot(n.x - me.x, n.y - me.y) > 1250), n = far.length ? pick(far) : this.spawn(pick(open), x, y);
    if (!far.length) this.shoal(n, this.T.small.includes(n.b.id) ? 6 : 1);
    for (const m of far.length ? this.npcs.filter((o) => o === n || o.lead === n) : []) { m.x = n === m ? x : x - side * (m.ox ?? 0); m.y = n === m ? y : clamp(y + (m.oy ?? 0), TOP + 60, FLOOR - 60); m.a = side > 0 ? PI : 0; m.vx = m.vy = 0; m.roll = m.d = -side as 1 | -1; this.lay(m); m.mx = m.x; m.my = m.y; m.state = 'calm'; }
    n.tx = me.x - side * 500 + me.vx * 1.5; n.ty = clamp(me.y + me.vy * 1.5 + rnd(-150, 150), TOP + 150, FLOOR - 160); n.t = 9; n.brisk = 3;
  }
  /** Looks (0.4 s apart) at which a grazer had nothing to eat in front of it. */
  bare = 0;
  /** Nothing to graze on the screen: algae from far off, out of sight, are laid out as a drift line on the way you are going. No more food than before. */
  lead() {
    const me = this.me, ok = (f: Food) => f.kind === 'plankton' || (f.kind === 'algae' && !f.bad); let n = 0; for (const f of this.food) if (ok(f) && abs(f.x - me.x) < this.half && abs(f.y - me.y) < 340) n++;
    if (n >= 4) { this.bare = 0; return; } if (++this.bare < 3) return; this.bare = 0;
    const far = this.food.filter((f) => f.kind === 'algae' && hypot(f.x - me.x, f.y - me.y) > 1150).slice(0, 13); if (far.length < 6) return;
    const side = abs(me.vx) > 20 ? sign(me.vx) : random() < 0.5 ? -1 : 1, lo = max(TOP, this.lid) + 130, hi = min(FLOOR, this.anoxia) - 110, q = line(me.x + side * (this.half + 50), clamp(me.y + me.vy * 1.2 + rnd(-90, 90), lo, hi), side, far.length);
    far.forEach((f, i) => { f.x = q[i].x; f.y = clamp(q[i].y, lo, hi); f.vx = f.vy = 0; });
  }
  /** Plants eaten without a pause: how many, and until when the next one still counts. */
  row = 0; rowT = 0;
  get flow() { return this.time < this.rowT ? min(this.row, 10) / 10 : 0; }
  populateFood(all = false) {
    const me = this.me, w = this.T.water; let alg = 0, pl = 0, mat = 0;
    for (const f of this.food) { if (f.kind === 'algae') alg++; else if (f.kind === 'plankton') pl++; else if (f.kind === 'mat') mat++; }
    const spot = () => { const a = rnd(0, 6.28), d = all ? rnd(130, RANGE) : rnd(950, RANGE); return [me.x + cos(a) * d, clamp(me.y + sin(a) * d, TOP + 60, FLOOR - 60)]; };
    const tries = all ? 999 : 2;
    for (let i = 0; alg < 34 * (w.algae ?? 1) && i < tries; i++) { const [x, y] = spot(); if (random() < 0.45) { const q = line(x, y, random() < 0.5 ? -1 : 1, floor(rnd(8, 13))); for (const p of q) this.addFood('algae', p.x, p.y); alg += q.length; continue; } const c = floor(rnd(2, 5)); for (let j = 0; j < c; j++, alg++) this.addFood('algae', x + rnd(-60, 60), y + rnd(-60, 60)); }
    if (!all && me.st.plant && this.deadT <= 0) this.lead();
    for (let i = 0; pl < 46 * (w.plankton ?? 1) && i < tries; i++) { const [x, y] = spot(); for (let j = 0; j < 6; j++, pl++) this.addFood('plankton', x + rnd(-90, 90), y + rnd(-70, 70)); }
    for (; mat < 9 * (w.mats ?? 1); mat++) this.addFood('mat', me.x + rnd(all ? 150 : 1000, RANGE) * (random() < 0.5 ? -1 : 1), FLOOR - 16, { left: 5 });
  }

  // ── One step ──────────────────────────────────────────────────────────────
  step(dt: number, inp: Input) {
    if (this.fork || this.ashore || this.run?.draft) return;
    this.time += dt;
    if (this.quiet > 0) this.quiet -= dt;
    if (this.run?.owed.length && this.deadT <= 0 && this.zoomLeft >= 1 && (this.dealT -= dt) <= 0) this.deal();
    if (this.zoomLeft < 1) this.rescale(dt);
    const me = this.me;
    if (this.deadT > 0) { if (this.run?.over !== 'lost') this.deadT -= dt; if (this.deadT <= 0) this.rebirth(); }
    else { this.swim(me, dt, inp.dx, inp.dy, inp.dash, true); if (inp.shock) this.discharge(); this.mouths(me, dt); if (this.run) this.stepRun(dt); }
    this.stepKin(dt);
    for (const n of this.npcs) this.stepNpc(n, dt);
    this.contacts(dt);
    this.stepFood(dt);
    this.stepWorld(dt); if (this.T.water.tide) this.tide(dt);
    this.npcs = this.npcs.filter((n) => n.hp > 0 && hypot(n.x - me.x, (n.y - me.y) * 0.8) < RANGE * 1.35);
    this.food = this.food.filter((f) => f.life > 0 && hypot(f.x - me.x, (f.y - me.y) * 0.8) < RANGE * 1.2);
    if ((this.spawnT -= dt) <= 0) { this.spawnT = 0.7; this.populate(); }
    if ((this.foodT -= dt) <= 0) { this.foodT = 0.4; this.populateFood(); }
  }

  swim(c: Body, dt: number, dx: number, dy: number, dash: boolean, mine = false) {
    const m = min(1, hypot(dx, dy)), st = c.st;
    c.hurt = max(0, c.hurt - dt); c.bite = max(0, c.bite - dt); c.stun = max(0, c.stun - dt); c.shockT = max(0, c.shockT - dt); if (c.gulps?.length) { for (const q of c.gulps) q.k += dt / GULP; c.gulps = c.gulps.filter((q) => q.k < 1); } c.charge = min(1, c.charge + dt * 0.09 * max(1, st.shock) * (st.kits.has('wire') ? 2 : 1)); if (st.heal && c.alive && c.hp < st.hp) c.hp = min(st.hp, c.hp + st.heal * dt);
    for (const k in c.cool) c.cool[k] -= dt;
    const cost = mine && this.pair('overdrive') && this.t.adren > 0 ? 0 : (this.m('ram') ? 0.41 : 0.34) * (this.m('bubble') ? 1.1 : 1); if (dash && c.dashT <= 0 && c.breath >= cost && c.stun <= 0 && m > 0.05) { c.dashT = 0.42; c.breath -= cost; if (mine && this.pair('plague')) this.clouds.push({ x: c.spine[6].x, y: c.spine[6].y, r: 60, t: 5 }); if (mine) { this.evs.push({ k: 'dash' }); if (this.m('bubble')) for (const n of this.npcs) if (n.b.life !== 'fixed' && !n.apex && n.len < c.len && hypot(n.x - c.x, n.y - c.y) < 240) n.stun = max(n.stun, 1.6); } if (st.ink && (c.cool[102] ?? 0) <= 0) this.squirt(c); if (st.venom) for (let i = 0; i < 3; i++) this.clouds.push({ x: c.spine[NODES - 1].x + rnd(-14, 14), y: c.spine[NODES - 1].y + rnd(-14, 14), r: 34 + st.venom * 8, t: 4 }); }
    c.dashT = max(0, c.dashT - dt); c.breath = min(1, c.breath + st.breathBack * (this.T.water.breath ?? 1) * dt);
    if (m > 0.02 && c.stun <= 0) { const d = angDiff(atan2(dy, dx), c.a); c.a += clamp(d, -st.turn * dt * (c.dashT > 0 ? 0.6 : 1.15), st.turn * dt * (c.dashT > 0 ? 0.6 : 1.15)); }
    const sp = (st.speed + (c.y > FLOOR - 230 ? st.floor : 0)) * (c.dashT > 0 ? st.dash : m) * (c.stun > 0 ? 0.15 : 1) * (mine ? (this.run ? this.haste : 1) * (1 + 0.15 * this.flow) : 1), k = 1 - pow(0.02, dt);
    c.vx += (cos(c.a) * sp - c.vx) * k * 1.4; c.vy += (sin(c.a) * sp - c.vy) * k * 1.4;
    c.x += c.vx * dt; c.y += c.vy * dt; c.phase += dt * (3 + hypot(c.vx, c.vy) / 26);
    const pad = c.len * 0.12; if (c.y < TOP + pad) { c.y = TOP + pad; c.vy = max(0, c.vy); } if (c.y > FLOOR - pad) { c.y = FLOOR - pad; c.vy = min(0, c.vy); }
    const want = cos(c.a) > 0.15 ? 1 : cos(c.a) < -0.15 ? -1 : sign(c.roll); c.roll = clamp(c.roll + sign(want - c.roll) * dt * 7, -1, 1); if (abs(want - c.roll) < 0.1) c.roll = want;
    this.follow(c);
  }
  /** A dark cloud where the body was: whatever was after it goes on looking there. */
  squirt(c: Body) {
    const p = c.spine[8]; c.cool[102] = c.st.kits.has('ghost') ? 5 : 10; for (let i = 0; i < 4; i++) this.clouds.push({ x: p.x + rnd(-40, 40), y: p.y + rnd(-34, 34), r: 60 + c.st.ink * 12, t: 5, ink: true });
    for (const n of this.npcs) if (n.b.hunts && !n.apex && hypot(n.x - p.x, n.y - p.y) < 620) { n.state = 'calm'; n.peace = 2.6 + c.st.ink * 0.5; n.t = 2.5; n.tx = p.x; n.ty = p.y; } if (c === this.me && c.st.kits.has('ghost')) this.unseen = true;
  }
  follow(c: Body) {
    const seg = c.len / (NODES - 1); c.spine[0].x = c.x; c.spine[0].y = c.y;
    // The first two nodes lie along the heading, so the mouth is where the player points it.
    for (let i = 1; i < NODES; i++) {
      const p = c.spine[i - 1], q = c.spine[i];
      if (i <= 2) { q.x = p.x - cos(c.a) * seg; q.y = p.y - sin(c.a) * seg; continue; }
      const prev = c.spine[i - 2], back = atan2(p.y - prev.y, p.x - prev.x); let a = atan2(q.y - p.y, q.x - p.x); const d = angDiff(a, back); if (abs(d) > 0.21) a = back + sign(d) * 0.21;
      q.x = p.x + cos(a) * seg; q.y = p.y + sin(a) * seg;
    }
  }

  /** Reach of each mouth, and what it does to what is there. */
  mouths(c: Body, dt: number) {
    const st = c.st;
    live(c.g).forEach((p, i) => {
      const P = PART[p.k]; if (P.group !== 'Mouths') return;
      const at = this.at(c, p.s, p.side, 0.6), dir = p.s > 0.8 && p.k !== 'gnath' ? at.a : at.n, size = c.len / 110, comb = p.k === 'comb';
      const B = biteOf(p), reach = (B?.[2] ?? { pore: 12, rasp: 18, comb: 22 }[p.k as 'rasp']) * size * SCALE[p.size] * st.reach;
      const x = at.x + cos(dir) * reach * 0.7, y = at.y + sin(dir) * reach * 0.7, r = reach + 8;
      for (const f of this.food) {
        if (f.life <= 0) continue; const plant = f.kind !== 'meat' && f.kind !== 'part'; let d = hypot(f.x - x, f.y - y);
        // Opening a mouth under water pulls water in, and what floats in it. Poison is never pulled in.
        if (c === this.me && f.kind !== 'mat' && d > 1) { const R = r + f.r + GAPE * size; if (d < R && (f.kind === 'part' || (plant ? eats(p, 'plant') && (!f.bad || this.m('toxin')) : eats(p, 'meat'))) && abs(angDiff(atan2(f.y - at.y, f.x - at.x), dir)) < 1.25) { const q = min(d, DRAW * (0.35 + 0.65 * (1 - d / R)) * dt); f.x += (x - f.x) / d * q; f.y += (y - f.y) / d * q; d -= q; } }
        if (f.kind === 'part' ? d < r + f.r + 16 : (plant ? eats(p, 'plant') : eats(p, 'meat')) && d < r + f.r * 0.8 + ((comb || tag(p, 'wide')) && (f.kind === 'plankton' || (f.kind === 'algae' && !f.bad && st.kits.has('sweep'))) ? (st.kits.has('sweep') ? 105 : 58) * (comb && tag(p, 'wide') ? 1.5 : comb ? 1 : 0.6) * size * SCALE[p.size] : 0)) {
          if (f.kind === 'mat') { if (comb || (c.cool[100] ?? 0) > 0) continue; c.cool[100] = p.k === 'rasp' ? 0.22 : 0.45; f.left!--; if (f.left! <= 0) f.life = 0; } else f.life = 0;
          this.eat(c, f);
        }
      }
      if (!B || (c.cool[i] ?? 0) > 0) return;
      for (const n of this.npcs) {
        if (n.hp <= 0 || n.frozen) continue; const hit = this.touch(n, x, y, r); if (!hit) continue;
        const behind = cos(angDiff(atan2(y - n.y, x - n.x), n.a)) < -0.35, soft = !n.hard || behind || tag(p, 'pierce') || n.stun > 0 || this.m('stone') || this.cond === 'molting', cracks = tag(p, 'crack'), sneak = c === this.me && (this.unseen || this.hidden || this.unaware(n)), weak = n.stun > 0 || n.state === 'tired' || n.held > 0;
        let dmg = B[0] * POWER[p.size] / 1.8 * st.bite * (soft ? 1 : cracks ? 0.75 : 0.35) * (c.dashT > 0 ? 1.35 : 1) * (st.kits.has('mill') && c.y > FLOOR - 260 ? 1.5 : 1) * (sneak ? this.pair('nothing') || st.kits.has('ambush') ? 3 : 2 : 1) * (this.run ? this.fury(c, n) : 1) * (tag(p, 'weak') && weak ? 2 : 1) * (!tag(p, 'hold') && n.held > 0 && st.kits.has('grapple') ? 1.5 : 1); if (c === this.me) { if (this.unaware(n)) { n.clean = this.time + 1.5; this.evs.push({ k: 'note', x, y: y - 24, t: 'caught unawares' }); } this.unseen = false; }
        if (c === this.me && this.m('swallow') && !n.apex && !n.g && n.b.life !== 'fixed' && n.len < c.len * (this.pair('bottomless') ? 0.5 : 0.34)) { dmg = max(dmg, n.hp + 1); this.evs.push({ k: 'note', x, y: y - 26, t: 'whole' }); }
        if (tag(p, 'hold') && n.b.life !== 'fixed') { n.held = (1.6 + 0.5 * p.size) * (tag(p, 'grip') ? 2 : 1); n.slow = max(n.slow, n.held); const pull = n.apex ? 0 : 130; n.vx = n.vx * 0.3 + cos(c.a + PI) * pull; n.vy = n.vy * 0.3 + sin(c.a + PI) * pull; } if (tag(p, 'bleed') && soft && n.b.life !== 'fixed') { n.bleed = max(n.bleed, (2 + p.size) * (tag(p, 'gash') ? 2 : 1)); if (st.kits.has('wound')) n.poison = max(n.poison, 3); } if (tag(p, 'poison') && soft) n.poison = max(n.poison, 2 + p.size * 0.7);
        c.cool[i] = B[1] * st.snap; c.bite = 0.22; if (c === this.me && this.run) { this.t.still = 0; if (n.b.life !== 'fixed') { if (this.m('glue')) { n.slow = max(n.slow, 3); if (this.pair('flytrap') && !n.apex) n.stun = max(n.stun, 0.7); } if (this.m('dirty')) n.bleed = max(n.bleed, 4); if (this.m('toxin') && (this.t.toxin > 0 || this.pair('plague'))) n.poison = max(n.poison, 3); } if (this.m('drink')) c.hp = min(max(c.hp, st.hp), c.hp + min(n.hp, dmg) * 0.25); }
        this.evs.push({ k: 'bite', x, y, n: dmg, by: c === this.me ? 'you' : 'other', clink: !soft && !cracks, blood: n.b.blood });
        if (sneak && n.clean !== this.time + 1.5) this.evs.push({ k: 'note', x, y: y - 26, t: 'unseen' });
        this.harm(n, dmg, c === this.me || this.m('pack'), atan2(n.y - y, n.x - x), c.dashT > 0 ? 'swift' : cracks || tag(p, 'pierce') ? 'thorn' : 'shell');
        // Biting a spiny animal anywhere but the rear costs something, unless you do it from a distance.
        if (n.spiny && !behind && n.hp > 0 && (n.len > 90 || n.wears.thorn) && p.k !== 'probo' && random() < 0.4) this.hurt(c, 1, n.b.name, n.x, n.y, false);
        break;
      }
    });
  }
  eat(c: Body, f: Food) {
    if (f.kind === 'part') { if ((c === this.me || this.m('pack')) && f.part) this.learn(f.part, f.x, f.y); return; }
    if (c !== this.me && !this.m('pack')) return;
    if (f.kind === 'algae' || f.kind === 'mat' || f.kind === 'plankton') this.push('toxin', f.val * 0.1);
    if (f.bad && this.m('toxin')) { this.t.toxin = 20; f.val *= 2.7; } else if (f.bad && !c.st.kits.has('larder') && c.st.food < 1.1) { this.count('toxic', 1, 5); this.gain(0.6, false); this.evs.push({ k: 'note', x: f.x, y: f.y - 16, t: 'toxic' }); this.row = 0; this.hurt(c, 1, 'toxic algae', f.x, f.y, false); return; }
    const floats = c === this.me && (f.kind === 'algae' || f.kind === 'plankton'); if (floats) { this.row = this.time < this.rowT ? this.row + 1 : 1; this.rowT = this.time + 1.5; }
    const v = (floats ? 0.65 + 0.25 * this.flow : 1) * f.val * c.st.food * (f.kind === 'plankton' && c.st.kits.has('lantern') ? 2 : 1) * (f.kind === 'mat' && c.st.kits.has('mill') ? 2 : 1) * ((f.kind === 'algae' || f.kind === 'mat') && c.st.kits.has('compost') ? 1.33 : 1) * (this.run ? this.worth(f) * (c === this.me ? 1 : 0.35) : 1); this.gain(v, f.kind === 'meat'); (c.gulps ??= []).push({ k: 0, big: clamp(f.r / c.len * 3.2, 0.14, 0.5) }); if (c.gulps.length > 5) c.gulps.shift(); this.evs.push({ k: 'eat', x: f.x, y: f.y, food: f.kind, val: v, row: floats ? this.row : 0 });
    if (this.m('drink') || this.m('regrow')) return; const room = c.st.hp + (this.m('fat') && c === this.me ? 6 : 0); if (c.hp < room) c.hp = min(room, c.hp + f.val * (c.st.kits.has('larder') ? 0.36 : 0.12) * (this.cond === 'sick' ? 0.5 : 1));
  }
  gain(v: number, meat: boolean) { const r = this.run; if (this.cond === 'lean') v *= 1.4; this.dna += v * (this.m('hoard') ? 0.9 : 1) * (this.m('decor') ? 0.9 : 1) * (r ? 1.1 * (this.m('junk') ? 1.25 : 1) * (this.m('twin') ? 0.7 : 1) * (this.cond === 'red' ? 1.4 : this.cond === 'refuge' ? 0.67 : 1) : 1); if (r && !meat) this.count('grazer', v, 250); if (meat) this.meat += v; else this.plant += v; if (this.zoomLeft >= 1) this.growth += v * (this.me.st.hunts ? 1 : 1.2) * (this.m('eggs') ? 0.9 : 1) * (this.m('junk') ? 0.92 : 1) * (this.m('nurse') ? 0.93 : 1); this.checkGrow(); }
  learn(p: PartKey, x: number, y: number) { if (this.parts.has(p)) { this.dna += 8; return; } if (this.pair('nest')) this.dna += 25; else if (this.m('decor')) this.dna += 10; this.parts.add(p); this.evs.push({ k: 'part', part: p, x, y, lost: this.forget(p) }); }
  /** The next kind of part to be lost when the line is full: the one longest unused. */
  fading(not?: PartKey): PartKey | undefined { const worn = new Set(live(this.me.g).map((p) => p.k)); return [...this.parts].find((k) => !BASIC.includes(k) && !worn.has(k) && k !== not); }
  get kinds() { return [...this.parts].filter((k) => !BASIC.includes(k)).length; }
  forget(not: PartKey) { if (this.kinds <= this.memory) return undefined; const k = this.fading(not); if (k) this.parts.delete(k); return k; }

  /** Circles along an animal: does a circle at (x, y) touch it? */
  touch(n: Npc, x: number, y: number, r: number): boolean {
    if (abs(n.x - x) > n.len || abs(n.y - y) > n.len) return false;
    const h = n.len * RATIO[n.b.id];
    if (h > n.len) { const R = n.len * 0.4, span = (h - n.len) / 2, c = max(1, Math.ceil(span / max(6, R))); for (let i = -c; i <= c; i++) if (hypot(n.x - x, n.y + span * i / c - y) < R + r) return true; return false; }
    const R = h * 0.4; for (let i = 0; i < SEGS; i++) { const u = i / (SEGS - 1), k = u < 0.1 || u > 0.9 ? 0.6 : 1, p = n.spine[i]; if (hypot(p.x - x, p.y - y) < max(R * k, n.len * 0.05) + r) return true; }
    return false;
  }
  harm(n: Npc, dmg: number, mine: boolean, dir: number, how?: AnswerKey) {
    if (n.hp <= 0) return; // Dead already this instant: it dies, and pays, once.
    if (n.apex && mine) dmg *= n.state === 'tired' || n.stun > 0 ? 1.5 : 0.1; else if (mine && n.b.hunts && n.state === 'tired') dmg *= OPEN; n.hp -= dmg; n.hurt = 0.25; n.peace = 0; n.seen = 3;
    if (n.b.life !== 'fixed') { const push = 60 / (n.len / 90); n.vx += cos(dir) * push; n.vy += sin(dir) * push; if (n.b.hunts) { if (n.state !== 'lunge' && n.state !== 'coil' && n.state !== 'tired' && !n.move) { n.state = n.hp < n.max * 0.22 && !n.apex ? 'flee' : 'hunt'; n.t = 4; } } else { n.state = 'flee'; n.t = 4; } }
    if (n.hp > 0) return;
    n.hp = 0; if (n.kin && mine && (n.clean ?? 0) <= this.time) { const h = n.lead ?? this.npcs.find((o) => o.lead === n); if (h) { h.alarm = this.time + 0.3; h.from = { x: n.x, y: n.y }; } }
    if (n.g) { this.lostLine(n); return; } this.evs.push({ k: 'kill', x: n.x, y: n.y, b: n.b, len: n.len, a: n.a, mine, apex: n.apex });
    // Nothing is lost in a struggle: a clean kill leaves more.
    const c = clamp(Math.round(n.len / 30), 1, n.apex ? 16 : 8) + (mine && (n.clean ?? 0) > this.time ? 2 + Math.round(n.len / 60) : 0);
    for (let i = 0; i < c; i++) { const o = (i + 0.5) / c - 0.5; this.addFood('meat', n.x + cos(n.a) * o * n.len * 0.8, n.y + sin(n.a) * o * n.len * 0.8, { vx: n.vx * 0.3 + rnd(-30, 30), vy: n.vy * 0.3 + rnd(-30, 30), r: clamp(n.len * 0.1, 9, 34), beast: n.b.id, slice: i / c, a: n.a, life: 40, val: n.b.life === 'fixed' ? 1 : n.apex ? 5 : n.len < 60 ? 2 : 3 }); }
    if (!mine) return;
    if (n.was) { this.dna += 4; this.evs.push({ k: 'note', x: n.x, y: n.y - 30, t: 'it used to hunt you' }); }
    this.kills++; if (this.run) this.killed(n); if (how && !n.b.hunts && n.b.life !== 'fixed') this.push(how);
    if (!this.log[n.b.id]) { this.dna += 5; this.evs.push({ k: 'log', b: n.b }); }
    this.log[n.b.id] = (this.log[n.b.id] ?? 0) + 1;
    const fresh = n.b.parts.filter((p) => !this.parts.has(p) && !this.food.some((f) => f.part === p));
    if (fresh.length && (n.apex || random() < (n.len < 70 ? 0.16 : 0.45) * (this.run ? (this.cond === 'night' ? 2.6 : 1.5) * (this.m('decor') ? 2 : 1) : 1))) this.addFood('part', n.x, n.y, { part: pick(fresh), vy: -20, life: 60 });
    if (n.apex) { this.dna += 30; this.quiet = 60; this.me.hp = this.me.st.hp; this.gain(this.need * 0.2, true); }
  }

  hurt(c: Body, n: number, by: string, x: number, y: number, blockable = true, biter?: Npc) {
    if (c.hurt > 0 || !c.alive || (c === this.me && (this.deadT > 0 || this.zoomLeft < 1))) return;
    const mine = c === this.me;
    if (blockable) {
      // A plate works where it is: the bite has to land near it.
      const near = live(c.g).some((p) => { if (p.k !== 'plate') return false; const a = this.at(c, p.s, p.side); return hypot(a.x - x, a.y - y) < c.len * (0.14 + 0.1 * p.size); });
      const soft = 1 - 0.2 * this.has('crack'), why = mine && biter && this.m('mimic') && random() < 0.25 ? 'wrong end' : random() < c.st.flinch || (biter?.state === 'lunge' && c.st.kits.has('nerve') && random() < 0.33) ? 'flinched' : (near && random() < 0.55 * soft) || (c.st.helmet && hypot(c.spine[2].x - x, c.spine[2].y - y) < c.len * 0.34 && random() < min(0.85, 0.6 + 0.07 * c.st.helmet) * soft) || (c.g.plan === 'trilo' && random() < 0.2) ? 'blocked' : random() < c.st.slip * soft ? 'slipped off' : '';
      if (biter && c.st.slip) biter.slow = 2.5; if (biter && c.st.kits.has('coat')) biter.poison = max(biter.poison, 4.4 * c.st.venom);
      if (why) { c.hurt = 0.45; if (mine) this.count('blocks', 1, 20); if (c.st.kits.has('bell')) c.breath = min(1, c.breath + 0.34); if (mine && why !== 'flinched') this.push('crack', 1.3); if (mine) this.evs.push({ k: 'block', x: c.x, y: c.y, why }); return; }
    }
    // A line that eats only plants is not smelled from as far, and is built to be bitten.
    const d = n * (mine ? this.D.hurt * (c.st.hunts ? 1 : 0.75) * (this.m('thick') ? 0.75 : 1) * (biter && this.cond === 'molting' ? 1.2 : 1) * (this.m('school') ? this.brood.filter((b) => b.alive).length >= 2 ? this.pair('shoal') ? 0.5 : 0.7 : 1.12 : 1) * (this.pair('leviathan') && biter && !biter.apex && biter.state !== 'lunge' ? 0.5 : 1) : 1); c.hp -= d; c.hurt = 0.75 + (c.st.enroll ? min(1.6, 0.6 + 0.2 * c.st.enroll) : 0);
    if (c.st.kits.has('fortress') && c.hp > 0) { c.hp = min(c.st.hp, c.hp + d * 0.3); if (biter && !biter.apex) biter.stun = max(biter.stun, 1.2); } if (mine && c.st.enroll && c.hp > 0) this.evs.push({ k: 'note', x: c.x, y: c.y - 44, t: 'curled up' });
    const a = atan2(c.y - y, c.x - x); c.vx += cos(a) * 190; c.vy += sin(a) * 190;
    if (mine) this.evs.push({ k: 'hurt', x: c.x, y: c.y, n: d, by }); if (mine && this.run) this.wounded(c, biter);
    if (c.hp <= 0) { c.alive = false; if (mine) this.die(by); else { this.scatter(c); if (this.m('throes')) { this.clouds.push({ x: c.spine[6].x, y: c.spine[6].y, r: 95, t: 7 }); for (const n of this.npcs) if (n.hp > 0 && n.b.life !== 'fixed' && !n.frozen && hypot(n.x - c.x, n.y - c.y) < 190 + n.len * 0.3) this.harm(n, 3 + this.tier * 1.2, true, atan2(n.y - c.y, n.x - c.x), 'hardy'); } } }
  }
  scatter(c: Body) { for (let i = 0; i < 4; i++) { const p = c.spine[2 + i * 3]; this.addFood('meat', p.x, p.y, { r: 13, life: 30, vx: rnd(-25, 25), vy: rnd(-25, 25) }); } }
  die(by: string) {
    const loose = this.m('hoard') ? 0 : max(0, this.dna - this.banked), lost = min(loose, Math.round(loose * this.D.lose * (this.me.st.pouch ? 0.5 : 1))); this.dna -= lost; this.deaths++;
    this.scatter(this.me); const r = this.run; if (r) { this.count('deaths', 1, 5); this.t.stack = 0; const two = this.m('split') && r.n.split !== this.tier + 1 && this.brood.some((k) => k.alive); if (two) { r.n.split = this.tier + 1; if (this.pair('ever')) for (let i = 0; i < 3; i++) this.brood.push(this.young(i)); this.evs.push({ k: 'note', x: this.me.x, y: this.me.y - 40, t: 'it split in two' }); } else if (r.eggs <= 0) { r.over = 'lost'; r.by = by; this.mate = null; this.deadT = 9; this.feat('extinct'); this.evs.push({ k: 'die', by, lost, swap: false }, { k: 'extinct', by }); return; } else { r.eggs--; this.evs.push({ k: 'egg', n: -1 }); } }
    const swap = this.brood.some((k) => k.alive);
    this.deadT = swap ? 1.6 : 2.8; this.mate = null; this.evs.push({ k: 'die', by, lost, swap });
  }
  /** You go on as one of the brood if one still lives, or hatch from an egg somewhere quieter. */
  rebirth() {
    const k = this.brood.find((b) => b.alive);
    if (k) { this.brood = this.brood.filter((b) => b !== k); k.len = this.size() * k.g.len; k.hp = k.st.hp; k.hurt = 1.6; this.me = k; }
    else { const x = this.me.x + (random() < 0.5 ? -1 : 1) * 2600; this.me = this.body(this.me.g, x, rnd(-300, 600), this.size()); this.me.hurt = 2; this.npcs = []; this.food = []; this.populate(true); this.populateFood(true); this.npcs = this.npcs.filter((n) => !n.b.hunts || hypot(n.x - x, n.y - this.me.y) > 1000); }
  }

  stepKin(dt: number) {
    const me = this.me;
    this.brood = this.brood.filter((b) => b.alive && hypot(b.x - me.x, b.y - me.y) < RANGE * 1.5);
    this.brood.forEach((b, i) => {
      let tx = me.spine[8].x + cos(i * 2.1 + this.time * 0.3) * 150 - cos(me.a) * 60, ty = me.spine[8].y + sin(i * 2.1 + this.time * 0.3) * 120;
      const danger = this.npcs.find((n) => n.b.hunts && n.state !== 'calm' && hypot(n.x - b.x, n.y - b.y) < 320); if (danger) { tx = b.x * 2 - danger.x; ty = b.y * 2 - danger.y; }
      let prey: Npc | undefined; if (this.m('pack') && this.deadT <= 0) { let bd = 520; for (const n of this.npcs) { if (n.hp <= 0 || n.frozen || n.b.life === 'fixed' || n.seen <= 0 || (n.apex && n.state !== 'tired')) continue; const q = hypot(n.x - me.x, n.y - me.y); if (q < bd && (n.hurt > 0 || n.hp < n.max)) { bd = q; prey = n; } } if (prey) { tx = prey.x; ty = prey.y; } this.mouths(b, dt); }
      const d = hypot(tx - b.x, ty - b.y); this.swim(b, dt, (tx - b.x) / max(60, d) * min(1, d / 120), (ty - b.y) / max(60, d) * min(1, d / 120), prey ? random() < 0.03 : !!danger && random() < 0.02); b.len = this.size() * b.g.len * this.grown(b);
      if (b.y > this.anoxia || b.y < this.lid) this.hurt(b, 1, 'the dead water', b.x, b.y + (b.y < this.lid ? -50 : 50), false);
    });
    const w = this.mate;
    if (w) { const d = hypot(me.x - w.x, me.y - w.y), near = d < 600; this.swim(w, dt, (near ? me.x - w.x : cos(this.time * 0.4)) / (near ? d : 3), (near ? me.y - w.y : sin(this.time * 0.6)) / (near ? d : 3), false); if (this.deadT <= 0 && me.spine.some((p) => hypot(p.x - w.x, p.y - w.y) < 70)) { this.mate = null; this.respond(); this.evs.push({ k: 'mate' }); } }
  }

  /** Lays an animal out straight along its heading. */
  lay(n: Npc) { const seg = n.len / (SEGS - 1); n.spine = Array.from({ length: SEGS }, (_, i) => ({ x: n.x + cos(n.a) * (n.len / 2 - i * seg), y: n.y + sin(n.a) * (n.len / 2 - i * seg) })); n.mx = n.x; n.my = n.y; }
  feeding(n: Npc) {
    return n.kin && !n.b.hunts && n.hp > 0 && (n.feedingAt ?? 0) <= this.time;
  }
  /** How much of you an animal takes in, 1 down to about a quarter: it sees ahead and poorly behind, slow water tells it little, and a dash tells it everything. */
  shown(n: Npc) {
    const me = this.me; if (me.dashT > 0) return 1; const c = n.b.life === 'drift' ? 1 : this.angle(n);
    return (0.45 + 0.55 * clamp((c + 0.6) / 0.8, 0, 1)) * clamp(0.5 + 0.7 * hypot(me.vx, me.vy) / me.st.speed, 0.55, 1);
  }
  /** Where you are from it: 1 straight ahead of it, -1 straight behind. */
  angle(n: Npc) { return cos(angDiff(atan2(this.me.y - n.y, this.me.x - n.x), n.a)); }
  /** How near you can come before this swimmer bolts. 0: it does not mind you. */
  wary(n: Npc) {
    const me = this.me; if (n.b.hunts || n.b.life === 'fixed' || !me.st.hunts || me.len / n.len <= 0.55) return 0;
    return max((210 * this.shown(n) + (me.dashT > 0 ? 120 : 0)) * (this.m('stench') ? 1.6 : 1), n.len * 0.4 + 14);
  }
  /** It has no idea that you are there. */
  unaware(n: Npc) { return n.state === 'calm' && n.seen <= 0 && !n.apex && !n.g && !n.frozen && n.b.life !== 'fixed' && n.b.life !== 'drift'; }
  stepNpc(n: Npc, dt: number) {
    const b = n.b, me = this.me;
    if (abs(n.x - n.mx) + abs(n.y - n.my) > 0.01) { for (const p of n.spine) { p.x += n.x - n.mx; p.y += n.y - n.my; } }
    n.phase += dt * (0.6 + hypot(n.vx, n.vy) / 130); n.hurt = max(0, n.hurt - dt); n.bite = max(0, n.bite - dt); n.stun = max(0, n.stun - dt); n.slow = max(0, n.slow - dt); n.t -= dt; n.seen = max(0, n.seen - dt); n.peace = max(0, n.peace - dt);
    if (n.poison > 0) { n.poison -= dt; n.hp -= dt * 0.9 * (b.hunts ? 1 : 1 - 0.27 * this.has('hardy')); if (n.hp <= 0) { n.hp = 0.01; this.harm(n, 1, true, 0, 'hardy'); return; } }
    n.held = max(0, n.held - dt); if (n.bleed > 0) { n.bleed -= dt; n.hp -= dt * (n.apex ? 0.5 : 0.75) * (this.m('dirty') ? 1 + this.tier * 0.22 : 1); if (this.pair('thread') && this.deadT <= 0 && this.me.hp < this.me.st.hp) this.me.hp += dt * 0.22; if (random() < dt * 5) this.evs.push({ k: 'bite', x: n.x, y: n.y, n: 0, by: 'other', blood: b.blood }); if (n.hp <= 0) { n.hp = 0.01; this.harm(n, 1, true, 0); return; } }
    if (b.life === 'fixed') { n.mx = n.x; n.my = n.y; return; }
    if (n.stun > 0) { n.vx *= pow(0.1, dt); n.vy *= pow(0.1, dt); n.x += n.vx * dt; n.y += n.vy * dt; for (const p of n.spine) { p.x += n.vx * dt; p.y += n.vy * dt; } n.mx = n.x; n.my = n.y; return; }
    const D = this.D, alive = this.deadT <= 0 && !(this.hidden && n.state !== 'hunt' && n.state !== 'coil' && n.state !== 'lunge'), dx = me.x - n.x, dy = me.y - n.y, d = hypot(dx, dy), sight = (n.apex ? 620 : 470) * (me.st.hunts ? 1 : 0.8) * me.st.hide * (me.st.stalk && me.y > FLOOR - 280 ? me.st.kits.has('low') ? 0.4 : 0.62 : 1) * (me.st.glow ? 1.1 : 1) * (this.T.water.notice ?? 1) * (1 + 0.13 * this.has('aim')) * (n.apex || n.state !== 'calm' ? 1 : 0.4 + 0.6 * this.shown(n)), mine = me.len / n.len;
    const base = clamp(95 + 45 * pow(n.len / 100, 0.3) + this.tier * 4, 70, 190) * (this.cond === 'cold' && b.hunts ? 0.78 : 1) * (this.cond === 'warm' && b.hunts ? 1.05 : 1);
    if (this.m('stench') && b.hunts && !n.apex && !n.g && alive && d < 380 && mine > 0.87 && n.state !== 'flee' && n.state !== 'lunge') { n.state = 'flee'; n.t = 2; }
    let tx = n.tx, ty = n.ty, sp = base * 0.45, turn = b.hunts ? 2.9 : 2.2;
    const g = n.apex ? this.fight(n, dt, d, alive, base) : null; if (g === 'held') { n.mx = n.x; n.my = n.y; return; }
    if (g) ({ tx, ty, sp, turn } = g);
    else if (b.hunts) {
      // Before it strikes it draws back, and everyone can see it. For the last part of that it has chosen its line, and moving then is what saves you.
      if (n.state === 'coil') { sp = -base * 0.5; turn = 2.4; if (!alive) { n.state = 'calm'; n.t = 1; } else if (n.t > LOCK) { tx = me.spine[3].x; ty = me.spine[3].y; } else { tx = n.x + cos(n.a) * 300; ty = n.y + sin(n.a) * 300; n.w *= 0.8; } if (n.t <= 0 && n.state === 'coil') { n.state = 'lunge'; n.t = 0.62; const v = base * 1.5 * D.speed; n.vx = cos(n.a) * v; n.vy = sin(n.a) * v; } }
      else if (n.state === 'lunge') { sp = base * 2.35 * D.speed; const aim = this.has('aim'); turn = 1.3 + 0.6 * aim; tx = n.x + cos(n.a) * 100; ty = n.y + sin(n.a) * 100; if (aim && alive) { tx = me.spine[3].x; ty = me.spine[3].y; } if (n.t <= 0) { n.state = 'tired'; n.t = (n.apex ? 1.7 : 2.1) - 0.2 * aim; if (alive && d < n.len * 0.5 + 260) { this.push('aim', 0.8); if (!n.apex) this.dodged(n); } } }
      else if (n.state === 'tired') { sp = base * 0.22; if (n.t <= 0) { n.state = 'calm'; n.t = 1; } }
      else if (n.state === 'flee') { tx = n.x - dx; ty = n.y - dy; sp = base * (n.cowed && n.t < 0.6 ? 0.95 : 1.2); if (n.cowed) { const off = angDiff(atan2(ty - n.y, tx - n.x), n.a); turn = 5; if (abs(off) > 1.2) { sp *= -0.25; const a = n.a + (n.id % 2 ? 1.5 : -1.5) * (abs(off) > 2.6 ? 1 : 0) + (abs(off) > 2.6 ? 0 : off); tx = n.x + cos(a) * 300; ty = n.y + sin(a) * 300; } } if (n.t <= 0) n.state = 'calm'; }
      else if (alive && d < 310 + n.len * 0.3 && this.fears(n)) { n.state = 'flee'; n.t = 1.6; n.prey = undefined; tx = n.x - dx; ty = n.y - dy; if (!n.cowed) { n.cowed = true; this.evs.push({ k: 'runs', b, was: !!n.was }); } }
      else if (alive && n.peace <= 0 && d < sight * (n.state === 'hunt' ? 1.5 : 1) && (n.apex ? mine < 2 : !this.harmless(n))) {
        if (n.state !== 'hunt') { n.state = 'hunt'; if (n.seen <= 0) this.evs.push(n.apex ? { k: 'giant', b } : { k: 'alarm', b }); }
        n.seen = 6; const aim = me.spine[4]; tx = aim.x + me.vx * 0.25; ty = aim.y + me.vy * 0.25; sp = base * 1.06 * D.speed;
        // A giant fights in its own way only, except a digger whose prey is too far above the sand to come up under.
        if ((!n.apex || (STYLE[b.id] === 'burrow' && me.y <= FLOOR - 950)) && d < n.len * 0.5 + 170 && abs(angDiff(atan2(ty - n.y, tx - n.x), n.a)) < 0.4) { n.state = 'coil'; n.t = this.coil; n.seen = 6; this.evs.push({ k: 'coil', b }); }
      } else {
        n.state = 'calm';
        if (!n.prey || n.prey.hp <= 0 || hypot(n.prey.x - n.x, n.prey.y - n.y) > 700) n.prey = random() < dt * 0.35 ? this.npcs.find((o) => o !== n && !o.b.hunts && o.b.life !== 'fixed' && !o.hard && o.len < n.len * 0.8 && hypot(o.x - n.x, o.y - n.y) < 520) : undefined;
        if (n.prey) { tx = n.prey.x; ty = n.prey.y; sp = base * 1.05; n.prey.state = 'flee'; n.prey.t = 1; n.prey.from = { x: n.x, y: n.y }; n.prey.tx = n.prey.x * 2 - n.x; n.prey.ty = n.prey.y * 2 - n.y; if (this.touch(n.prey, n.x + cos(n.a) * n.len * 0.45, n.y + sin(n.a) * n.len * 0.45, n.len * 0.13) && n.bite <= 0) { n.bite = 0.8; this.evs.push({ k: 'bite', x: n.prey.x, y: n.prey.y, n: 1, by: 'other', blood: n.prey.b.blood }); this.harm(n.prey, 2.5, false, n.a); n.peace = 3; } }
        else if (n.t <= 0) this.wander(n);
      }
    } else {
      // A grazer cuts a lane through the shoal. Only swimmers in that lane
      // surrender their feeding patch. The rest can be taken on a second pass.
      if (alive && me.st.plant && me.dashT > 0 && d < 115 && this.feeding(n)) {
        n.feedingAt = this.time + 30;
        n.state = 'flee'; n.t = 1.4; n.from = undefined;
        this.addFood('plankton', n.x, n.y, { r: 11, life: 9, vx: n.vx * 0.3, vy: n.vy * 0.3 });
      }
      const scary = alive && d < this.wary(n);
      // A pounce from where it was not looking: it needs a moment to understand.
      if (scary && n.state === 'calm' && me.dashT > 0 && (n.late ?? -9) < this.time - 2 && this.unaware(n) && this.angle(n) < 0.1) n.late = this.time + 0.6;
      const woke = n.late !== undefined && n.late <= this.time && n.late > this.time - 0.1 && d < 420; // the dash is over, but now it has understood
      if ((scary || (alive && woke)) && n.state !== 'flee' && (n.late ?? 0) <= this.time) { n.state = 'flee'; n.t = 1.4; n.from = undefined; }
      let lead = n.lead; if (lead && (lead.hp <= 0 || hypot(lead.x - me.x, lead.y - me.y) > RANGE * 1.3)) { const old = lead; n.lead = lead = undefined; n.alarm = old.alarm; for (const o of this.npcs) if (o.lead === old) o.lead = n; }
      // One that takes fright frightens the shoal: it bursts, and closes up again once the danger is past.
      if (n.kin) { const h = lead ?? n; if (n.state === 'flee' && n.t > 0.9) { h.alarm = this.time + 0.25; h.from = n.from; } else if (n.state !== 'flee' && (h.alarm ?? 0) > this.time && (n.late ?? 0) <= this.time) { n.state = 'flee'; n.t = rnd(0.5, 0.85); n.from = h.from; } }
      if (n.state === 'flee') { if (n.from) { tx = n.x * 2 - n.from.x; ty = n.y * 2 - n.from.y; } else if (d < 520) { tx = n.x - dx; ty = n.y - dy; } else { tx = n.tx; ty = n.ty; } if (n.kin) { const a = atan2(ty - n.y, tx - n.x) + (n.id % 7 - 3) * 0.3; tx = n.x + cos(a) * 300; ty = n.y + sin(a) * 300; turn = 4.5; } sp = base * (n.len < 70 ? 1.12 : 0.92) * (n.quick ? 1.4 : 1); if (n.t <= 0) { n.state = 'calm'; n.from = undefined; this.wander(n); } }
      else if (lead) { const c = cos(lead.a), q = sin(lead.a); tx = lead.x + n.ox! * c - n.oy! * q + c * 70; ty = lead.y + n.ox! * q + n.oy! * c + q * 70; const gap = hypot(tx - n.x, ty - n.y); sp = base * clamp(((lead.brisk ?? 0) > 0 ? 0.95 : 0.5) + (gap - 70) / 260, 0.3, 1.2); turn = 3; }
      else if (n.t <= 0) { this.wander(n); if (n.kin) { n.t = rnd(5, 9); n.tx = n.x + (random() < 0.8 ? sign(cos(n.a)) : -sign(cos(n.a))) * rnd(500, 1000); } }
      if (n.kin && !lead && n.state === 'calm') { sp = base * ((n.brisk ?? 0) > 0 ? 1 : 0.55); n.brisk = max(0, (n.brisk ?? 0) - dt); }
    }
    if (b.life === 'drift') { sp *= 0.5; turn = 1; }
    if (b.life === 'crawl') { const g = FLOOR - n.len * RATIO[b.id] * 0.42; if (!b.hunts || n.state === 'calm' || n.state === 'tired') ty = g + (n.state === 'flee' ? -120 : 0); else sp *= 0.95; if (!b.hunts) sp *= 0.6; if (n.y > g) { n.y = g; n.vy = min(0, n.vy); } }
    if (n.slow > 0) sp *= 0.5;
    const k = min(1, dt * 3.2), walks = b.life === 'crawl' && !(b.hunts && n.state !== 'calm' && n.state !== 'tired');
    if (b.life === 'drift') {
      // Drifters have no front to speak of: the water takes them either way, and they never turn round.
      const go = tx - n.x, lean = clamp(n.vx / 260, -0.16, 0.16), flat = n.d > 0 ? 0 : PI; n.a += angDiff(flat + lean, n.a) * min(1, dt * 2); n.roll = n.d;
      n.vx += (sign(go) * min(sp, abs(go)) - n.vx) * k; n.vy += (clamp((ty - n.y) * 0.6, -30, 30) - n.vy) * k; n.x += n.vx * dt; n.y = clamp(n.y + n.vy * dt, TOP + 40, FLOOR - n.len * RATIO[b.id] * 0.3); this.lay(n);
    } else {
      // Everything else leads with the head, and the rest of the body follows it, joint by joint. A walker keeps level with the floor, and turns by pushing off it and going up and over.
      let round = 0; if (walks) { if (n.d > 0 ? tx < n.x - 24 : tx > n.x + 24) n.d = -n.d as 1 | -1; const h = n.spine[0]; if (cos(n.a) * n.d < 0.35) { round = n.d; turn = 3.4; sp *= 1.5; } tx = h.x + n.d * 150; ty = h.y + clamp(ty - h.y, -90, 90); }
      const h = n.spine[0], want = atan2(clamp(ty, TOP + 60, FLOOR - 40) - h.y, tx - h.x), o0 = angDiff(want, n.a), d = round ? round * max(0.9, abs(o0)) : o0, top = turn * clamp(1.25 - n.len / 700, 0.6, 1.1);
      n.w += (clamp(d * 3.2, -top, top) - n.w) * min(1, dt * 6); n.a += n.w * dt;
      n.vx += (cos(n.a) * sp - n.vx) * k; n.vy += (sin(n.a) * sp - n.vy) * k; h.x += n.vx * dt; h.y = clamp(h.y + n.vy * dt, TOP + 40, FLOOR - n.len * RATIO[b.id] * 0.3);
      const seg = n.len / (SEGS - 1), most = flex(b);
      for (let i = 1; i < SEGS; i++) { const p = n.spine[i - 1], q = n.spine[i], back = i === 1 ? n.a + PI : atan2(p.y - n.spine[i - 2].y, p.x - n.spine[i - 2].x); let a = atan2(q.y - p.y, q.x - p.x); const o = angDiff(a, back), m = i === 1 ? most * 0.4 : most; if (abs(o) > m) a = back + sign(o) * m; q.x = p.x + cos(a) * seg; q.y = p.y + sin(a) * seg; if (walks) q.y = min(q.y, FLOOR - n.len * RATIO[b.id] * 0.3); }
      const mid = n.spine[(SEGS - 1) / 2]; n.x = mid.x; n.y = mid.y;
      const w = cos(n.a) > 0.2 ? 1 : cos(n.a) < -0.2 ? -1 : sign(n.roll); n.roll = clamp(n.roll + sign(w - n.roll) * dt * 4.5, -1, 1); if (abs(w - n.roll) < 0.1) n.roll = w;
    }
    n.mx = n.x; n.my = n.y; if (n.y > this.anoxia && b.life !== 'crawl') n.ty = n.y - 500; if (n.y < this.lid + 60) { n.ty = this.lid + 420; n.vy += 260 * dt; n.y += 60 * dt; }
  }
  /** A strike that went past: the dash is paid back, and a line that bites nothing back is let go. */
  dodged(n: Npc) { const me = this.me; me.breath = min(1, me.breath + 0.34); n.t += 0.5; if (!me.st.hunts) { n.peace = 6; } this.evs.push({ k: 'dodge', x: me.x, y: me.y }); }
  wander(n: Npc) { n.t = rnd(2, 6); const a = rnd(0, 6.28), d = rnd(150, 520); n.tx = n.x + cos(a) * d; n.ty = clamp(n.y + sin(a) * d * 0.6, max(TOP, this.lid) + 150, min(FLOOR - 160, this.anoxia - 120)); }

  /** Hunters' mouths on you and yours; your spines on everybody. */
  contacts(dt: number) {
    const bodies = this.deadT > 0 ? this.brood : [this.me, ...this.brood];
    for (const n of this.npcs) {
      if (n.hp <= 0) continue;
      const stings = n.b.spiny && !n.frozen && (n.b.life === 'fixed' || n.b.life === 'drift');
      if (!n.b.hunts && !stings && !this.me.st.spines && !this.me.st.helmet && !this.m('ram')) continue;
      for (const c of bodies) {
        if (!c.alive || abs(c.x - n.x) > n.len + c.len || abs(c.y - n.y) > n.len + c.len) continue;
        if (stings && n.stun <= 0 && n.bite <= 0 && this.touch(n, c.x, c.y, 5)) { n.bite = 1.2; this.hurt(c, 1, n.b.name, n.x, n.y); }
        if (n.b.hunts && n.bite <= 0 && n.stun <= 0 && (n.state === 'lunge' || n.state === 'hunt')) {
          const mx = n.spine[0].x - cos(n.a) * n.len * 0.06, my = n.spine[0].y - sin(n.a) * n.len * 0.06, r = clamp(n.len * RATIO[n.b.id] * 0.36, 12, 70);
          const hit = c.spine.find((p, i) => i % 2 === 0 && hypot(p.x - mx, p.y - my) < r + c.len * 0.06);
          if (hit) { n.bite = 1.1; this.hurt(c, (n.apex ? 0.88 * (n.move === 'burst' || (n.move === 'rush' && STYLE[n.b.id] !== 'dart') ? STYLE[n.b.id] === 'reach' ? 1.8 : 1.5 : 1.2) * (this.tier < 4 ? 0.85 : 1) : n.state === 'lunge' ? STRIKE : 1) * (1 + this.might * 0.14), n.b.name, mx, my, true, n); if (c.st.venom) { n.poison = max(n.poison, 2.2 * c.st.venom); } if (n.state === 'lunge') { n.state = 'tired'; n.t = 1.9; } }
        }
        if (c !== this.me) continue;
        if (c.st.helmet && c.dashT > 0 && n.b.life !== 'fixed' && !n.frozen && (c.cool[101] ?? 0) <= 0 && this.touch(n, c.x, c.y, 16)) { c.cool[101] = 0.6; n.stun = max(n.stun, (n.apex ? 0.5 : 1.2) + 0.15 * c.st.helmet); this.harm(n, 0.8 * c.st.helmet / 1.8, true, c.a, 'swift'); this.evs.push({ k: 'note', x: n.x, y: n.y - 30, t: 'stunned' }); }
        if (this.m('ram') && c.dashT > 0 && n.b.life !== 'fixed' && !n.frozen && (c.cool[103] ?? 0) <= 0 && this.touch(n, c.x, c.y, 14)) { const k = this.pair('cannon') ? 2 : 1; c.cool[103] = 0.4; if (k > 1) c.breath = min(1, c.breath + 0.41); n.stun = max(n.stun, n.apex ? 0.3 : 0.9); const q = (1.6 + this.tier * 0.75) * k * this.bulk; this.evs.push({ k: 'bite', x: c.x, y: c.y, n: q, by: 'you', blood: n.b.blood }); this.harm(n, q, true, c.a, 'swift'); }
        live(c.g).forEach((p, i) => {
          if (p.k !== 'spine' || (c.cool[i] ?? 0) > 0 || n.hp <= 0 || n.frozen || n.b.life === 'fixed') return;
          const a = this.at(c, p.s, p.side), L = c.len * 0.2 * SCALE[p.size], dir = a.n + p.rot * c.roll;
          if (this.touch(n, a.x + cos(dir) * L, a.y + sin(dir) * L, 5)) { c.cool[i] = 0.7; const ram = c.dashT > 0 && c.st.kits.has('ram'), dmg = (c.dashT > 0 ? 1.34 : 0.67) * (ram ? 1.6 : 1) * POWER[p.size] * (n.hard && !ram ? [0, 0.2, 0.6, 0.9, 1][p.size] : 1); this.evs.push({ k: 'bite', x: a.x + cos(dir) * L, y: a.y + sin(dir) * L, n: dmg, by: 'you', blood: n.b.blood }); this.harm(n, dmg, true, dir, c.dashT > 0 ? 'swift' : 'shell'); }
        });
      }
    }
  }
  discharge() {
    const c = this.me; if (!c.st.shock || c.charge < 1) return; c.charge = 0; this.spark(c.st.shock, true); }
  /** Everything close is stunned and burned. organ: by the part, not by a mutation. */
  spark(power: number, organ = false) {
    const c = this.me; c.shockT = 0.5; const mid = c.spine[6], r = 210 + 50 * power;
    this.evs.push({ k: 'shock', x: mid.x, y: mid.y, r });
    for (const n of this.npcs) if (n.hp > 0 && hypot(n.x - mid.x, n.y - mid.y) < r + n.len * 0.3) { if (n.frozen) continue; const tough = n.b.hunts ? 1 : 1 - 0.27 * this.has('hardy'); n.stun = (n.apex ? 1.2 : 2.4) * tough; if (organ && n.b.life !== 'fixed') this.count('shock', 1, 12); this.harm(n, (1.2 + power * 0.8) * tough * (organ ? 1 : 1 + this.tier * 0.2), true, atan2(n.y - mid.y, n.x - mid.x), 'hardy'); }
  }
  stepFood(dt: number) {
    for (const f of this.food) {
      f.life -= dt; if (f.kind === 'mat') continue; const G = this.me.st.glow; if (G && f.kind === 'plankton' && this.deadT <= 0) { const dx = this.me.x - f.x, dy = this.me.y - f.y, q = hypot(dx, dy) || 1, r = (260 + 50 * G) * (this.me.st.kits.has('lantern') ? 2 : 1); if (q < r) { f.vx += dx / q * 130 * dt; f.vy += dy / q * 130 * dt; } }
      if (this.m('current') && this.deadT <= 0 && (f.kind === 'part' || (f.kind === 'meat' ? this.me.st.meat : this.me.st.plant && (!f.bad || this.m('toxin'))))) { const dx = this.me.x - f.x, dy = this.me.y - f.y, q = hypot(dx, dy) || 1; if (q < 290) { f.vx += dx / q * 360 * dt; f.vy += dy / q * 360 * dt; } }
      f.vx *= pow(0.3, dt); f.vy = f.vy * pow(0.3, dt) + (f.kind === 'meat' ? 16 : f.kind === 'algae' ? 2 : 0) * dt; f.a += f.spin * dt;
      f.x += f.vx * dt + sin(this.time * 0.5 + f.id) * 5 * dt; f.y = min(FLOOR - 12, f.y + f.vy * dt + cos(this.time * 0.4 + f.id) * 4 * dt);
    }
    for (const c of this.clouds) { c.t -= dt; c.r += dt * (c.ink ? 16 : 9); if (!c.ink) for (const n of this.npcs) if (n.b.life !== 'fixed' && n.poison < 0.6 && hypot(n.x - c.x, n.y - c.y) < c.r + n.len * 0.2) n.poison = 1.4; }
    this.clouds = this.clouds.filter((c) => c.t > 0);
  }
  stepWorld(dt: number) {
    const me = this.me;
    if (this.tier === SHORE) { const y = FLOOR - 250 - 480 * (0.5 - 0.5 * cos(this.time * 0.06)) ; this.anoxia += (y - this.anoxia) * min(1, dt * 0.3); if (this.deadT <= 0 && me.y > this.anoxia) { me.breath = max(0, me.breath - dt * (0.55 / (1 + me.st.gills * 0.35))); if (me.breath <= 0) this.hurt(me, 1, 'the dead water', me.x, me.y + 40, false); } }
    else this.anoxia = FLOOR + 400;
    if (this.T.water.lid) {
      // It comes down slowly and goes back, and opens for good once the line has grown enough to leave.
      const y = this.shore || this.done ? TOP - 300 : TOP + 170 + 640 * (0.5 - 0.5 * cos(this.time * 0.055)); this.lid += (y - this.lid) * min(1, dt * 0.35);
      if (this.deadT <= 0 && me.y < this.lid) { me.breath = max(0, me.breath - dt * (0.55 / (1 + me.st.gills * 0.35))); if (me.breath <= 0) this.hurt(me, 1, this.T.water.lid === 'ice' ? 'the ice' : 'the open air', me.x, me.y - 40, false); }
    } else this.lid = TOP - 400;
    if (this.slide) { this.slide.t += dt; const s = this.slide; s.top = s.t < 3 ? FLOOR : s.t < 8 ? FLOOR - 720 * clamp((s.t - 3) / 1.6, 0, 1) : FLOOR - 720 * clamp(1 - (s.t - 8) / 3, 0, 1); if (s.t > 3 && this.deadT <= 0 && me.y > s.top + 60) this.hurt(me, 2, 'the mudslide', me.x, me.y + 60, false); if (s.t > 3 && s.t < 8) for (const n of this.npcs) if (n.b.life !== 'fixed' && n.y > s.top + 80 && random() < dt) this.harm(n, 4, false, -1.5); if (s.t > 11) this.slide = null; }
    if ((this.nextEvent -= dt) <= 0 && this.zoomLeft >= 1 && this.deadT <= 0) { this.nextEvent = rnd(55, 85) * (this.run ? 0.75 : 1); if ((this.m('carrion') || this.cond === 'storm') && random() < 0.55) { this.event('carcass'); this.nextEvent *= 0.7; } else this.event(); }
    if ((this.moultT -= dt) <= 0 && this.zoomLeft >= 1) { this.moultT = this.me.st.hunts ? rnd(80, 120) : rnd(42, 66); this.moult(); }
    if (this.shore && me.y < TOP + 130 && this.deadT <= 0) { this.shore = false; const last = this.tier >= LAST; if (this.run) this.left(); if (last && this.run) { this.run.over = 'won'; this.feat('won'); } if (last) this.done = true; else this.ashore = true; this.evs.push({ k: 'end', last }); }
  }
  /** Arthropods outgrow their skins and leave them behind. A shed one is how a grazer, who kills nothing, finds new parts. */
  moult() {
    if (this.food.some((f) => f.kind === 'part')) return; const t = this.T;
    const all = [...new Set([...t.small, ...t.peers, ...t.hunters].flatMap((i) => BEAST[i].parts))].filter((p) => !this.parts.has(p)); if (!all.length) return;
    this.addFood('part', this.me.x + (random() < 0.5 ? -1 : 1) * (this.me.st.hunts ? rnd(600, 1000) : rnd(380, 640)), clamp(this.me.y + rnd(-250, 250), TOP + 200, min(FLOOR - 60, this.anoxia - 150)), { part: pick(all), vy: 6, life: 55 });
  }
  event(kind?: Happening) {
    const t = this.T, me = this.me, k = kind ?? pick(t.water.slides ? ['carcass', 'slide', 'bloom', 'school'] as const : ['carcass', 'carcass', 'bloom', 'school'] as const);
    const x = me.x + (random() < 0.5 ? -1 : 1) * rnd(420, 640);
    if (k === 'carcass') {
      const next = TIERS[min(LAST, this.tier + 1)], ids = [this.giant, ...next.hunters, next.apex], b = BEAST[pick(ids)], y = clamp(me.y - 380, TOP + 100, FLOOR - 500);
      for (let i = 0; i < 9; i++) this.addFood('meat', x + (i - 4) * 46, y + rnd(-26, 26), { beast: b.id, slice: i / 9, r: 25, vy: 26, life: 60, val: 3, a: 0 });
      const all = [...new Set([...ids, ...t.peers, ...t.hunters, ...t.small].flatMap((i) => BEAST[i].parts))].filter((p) => !this.parts.has(p)); if (all.length) this.addFood('part', x, y, { part: pick(all), vy: 20, life: 70 });
      if (t.hunters.length) this.spawn(pick(t.hunters), x + 700, y);
    } else if (k === 'slide') this.slide = { t: 0, top: FLOOR };
    else if (k === 'school') { const open = [...t.small, ...t.peers].filter((i) => BEAST[i].life === 'swim' || BEAST[i].life === 'drift'); const id = pick(open.length ? open : t.small), side = x > me.x ? 1 : -1, y = clamp(me.y, TOP + 300, FLOOR - 400); for (let i = 0; i < 3; i++) { const n = this.spawn(id, me.x + side * rnd(760, 1100), y + (i - 1) * 150 + rnd(-40, 40)); n.a = side > 0 ? PI : 0; n.roll = n.d = -side as 1 | -1; n.len *= 0.85; this.lay(n); n.mx = n.x; n.my = n.y; n.tx = me.x - side * 900; n.ty = n.y; n.t = 9; this.shoal(n, i === 1 ? 8 : 6); } }
    else for (let i = 0; i < 40; i++) this.addFood(i % 3 ? 'plankton' : 'algae', x + rnd(-280, 280), me.y + rnd(-230, 230), { life: 50 });
    this.evs.push({ k: 'event', what: k });
  }

  // ── Growing, mating, the next generation ──────────────────────────────────
  checkGrow() {
    if (this.zoomLeft < 1) return; this.me.len = this.size() * this.me.g.len;
    if (this.growth < this.need) return;
    if (this.tier === SHORE || this.tier === LAST) { if (!this.done && !this.shore && !this.ashore) { this.shore = true; this.evs.push({ k: 'shore' }); } }
    else if (!this.fork) { if (this.run) this.left(); this.offer(); }
  }
  /** The ways on. Not the giant just left behind, and not the same one twice, or the choice is not a choice. */
  offer() {
    const opts: Way[] = []; SITES[this.tier + 1].forEach((t, site) => { const near = t.giants.filter((g) => g !== this.giant && !opts.some((o) => o.giant === g)), far = t.giants.filter((g) => !opts.some((o) => o.giant === g)); opts.push({ site, giant: pick(near.length ? near : far.length ? far : t.giants) }); });
    if (this.run) this.weather(opts);
    if (opts.length > 1) { this.fork = opts; if (this.run) { this.run.owed.push(this.cond === 'two' ? 'rare' : 'sea'); this.deal(); } this.evs.push({ k: 'fork' }); } else this.go(opts[0]);
  }
  /** From the end of the Cambrian into the next age. */
  onward() { if (!this.ashore) return; this.ashore = false; this.offer(); }
  /** On into the next sea. What answered the player mostly stays behind with the animals that grew it. */
  go(w: Way) {
    this.fork = null; this.tier++; this.sites[this.tier] = w.site; this.giant = w.giant; if (this.run) { this.run.conds[this.tier] = w.cond ?? 'calm'; Object.assign(this.t, { sea: 0, wounded: false, spark: 0 }); if (this.m('cuckoo')) this.lay1(); } for (const k of Object.keys(this.answers) as AnswerKey[]) { this.answers[k] = max(0, this.has(k) - 1); if (!this.answers[k]) delete this.answers[k]; }
    this.growth = this.m('yolk') ? this.need * (this.pair('ready') ? 0.36 : 0.2) : 0; if (this.run) this.run.again = 0; this.zoomLeft = 100 / 150 * 0.72; this.quiet = 25; this.me.st = this.stat(this.me.g); this.me.hp = this.me.st.hp; for (const b of this.brood) b.st = this.stat(b.g); this.evs.push({ k: 'grow', tier: this.tier });
  }
  /** A generation has passed for the sea as well: the strongest habit since the last one is answered, and an answer nobody needs any more fades. */
  respond() {
    const up = ANSWERS.map((a) => a.key).filter((k) => this.has(k) < 3 && (this.press[k] ?? 0) >= 7 + 5 * this.has(k)).sort((a, b) => (this.press[b] ?? 0) / (7 + 5 * this.has(b)) - (this.press[a] ?? 0) / (7 + 5 * this.has(a)))[0];
    const total = Object.values(this.press).reduce((a, v) => a + v, 0), down = total < 5 ? undefined : (Object.keys(this.answers) as AnswerKey[]).find((k) => k !== up && this.has(k) > 0 && (this.press[k] ?? 0) < 2.5);
    if (up) { this.answers[up] = this.has(up) + 1; this.press = {}; } if (down) { this.answers[down] = this.has(down) - 1; if (!this.answers[down]) delete this.answers[down]; if (!up) this.press = {}; }
    if (up || down) { this.evs.push({ k: 'answer', up, down }); for (const n of this.npcs) if (hypot(n.x - this.me.x, n.y - this.me.y) > 700) { n.hard = !!n.b.hard; n.spiny = !!n.b.spiny; n.quick = false; n.wears = { shell: false, thorn: false }; this.adapt(n); } }
  }
  /** Water that runs one way and then the other, less near the floor. */
  tide(dt: number) { const v = this.T.water.tide! * sin(this.time * 0.16), low = (y: number) => clamp((FLOOR - y) / 300, 0.15, 1); for (const c of [this.me, ...this.brood]) { const d = v * low(c.y) * dt; c.x += d; for (const p of c.spine) p.x += d; } for (const f of this.food) if (f.kind !== 'mat') f.x += v * low(f.y) * dt; for (const k of this.clouds) k.x += v * dt; }

  // ── Giants ────────────────────────────────────────────────────────────────
  /** A giant's own way of fighting. It always ends spent, and that is when to bite it: for long if it missed, hardly at all if it got you. null: it swims like any hunter just now. */
  fight(n: Npc, dt: number, d: number, alive: boolean, base: number): { tx: number; ty: number; sp: number; turn: number } | 'held' | null {
    const me = this.me, style = STYLE[n.b.id] ?? 'charge', rage = n.hp < n.max * 0.5, fast = this.D.speed, to = (sp: number, turn: number, x = me.spine[3].x, y = me.spine[3].y) => ({ tx: x, ty: y, sp, turn }), on = { tx: n.x + cos(n.a) * 200, ty: n.y + sin(n.a) * 200 };
    n.tell = max(0, n.tell - dt); const spent = (t: number) => { n.move = ''; n.frozen = false; n.state = 'tired'; n.t = t * (this.m('slayer') ? 1.33 : 1); n.rest = (rage ? 2 : 3) * (style === 'reach' ? 0.5 : 1); return null; };
    const wind = (t: number) => { n.move = 'wind'; n.mt = n.tell = t; n.state = 'hunt'; }, strike = (t: number) => { n.move = 'rush'; n.state = 'lunge'; n.mt = t; };
    // Clinging to it is no hiding place: unless it is spent, it thrashes and throws you off.
    if (alive && n.state !== 'tired' && n.stun <= 0 && !n.frozen) { const held = this.touch(n, me.x, me.y, 14); n.cling = held ? n.cling + dt : max(0, n.cling - dt); if (n.cling > 0.3) { n.cling = 0; this.hurt(me, 1.2 * (1 + this.might * 0.14), n.b.name, n.x, n.y, true, n); const a = atan2(me.y - n.y, me.x - n.x); me.vx += cos(a) * 520; me.vy += sin(a) * 520; this.evs.push({ k: 'note', x: me.x, y: me.y - 34, t: 'thrown off' }); } }
    if (!n.move) {
      if (n.state !== 'hunt' || !alive) return null; if ((n.rest -= dt) > 0 || d > 820) return null; n.held = 0;
      if (style === 'charge') { n.left = rage ? 2 : 1; wind(rage ? 0.85 : 1.15); } else if (style === 'suck') { n.left = 1; wind(0.55); } else if (style === 'reach') { n.left = rage ? 2 : 1; wind(rage ? 0.75 : 1); }
      else if (style === 'dart') { n.left = rage ? 4 : 3; n.move = 'fade'; n.mt = 1.5; n.d = random() < 0.5 ? 1 : -1; } else if (me.y > FLOOR - 950) { n.move = 'under'; n.mt = rage ? 1.9 : 2.6; n.frozen = true; this.evs.push({ k: 'burst', x: n.x, y: FLOOR }); } else return null;
    }
    if (!alive) return spent(1);
    n.mt -= dt; n.seen = 6;
    if (n.move === 'wind') { if (n.mt <= 0) { if (style === 'suck') { n.move = 'suck'; n.mt = rage ? 3 : 2.3; } else if (style === 'reach') { n.move = 'reach'; n.mt = 0.34; } else strike(style === 'dart' ? 0.5 : 1.05); } return to(style === 'charge' ? -base * 0.55 : base * 0.1, style === 'reach' && n.mt < 0.3 ? 0.3 : 5); }
    if (n.move === 'reach') { if (n.mt <= 0) { const h = n.spine[0], q = hypot(me.x - h.x, me.y - h.y); if (q < ARMS && abs(angDiff(atan2(me.y - h.y, me.x - h.x), n.a)) < (q < 270 ? 2.5 : 0.24 + 36 / max(60, q)) && (me.dashT <= 0 || q < 270)) { n.move = 'haul'; n.mt = 2; this.evs.push({ k: 'note', x: me.x, y: me.y - 40, t: 'caught: dash!' }); } else if (--n.left > 0) wind(0.6); else { this.push('aim', 0.8); return spent(3.6); } } return { ...on, sp: 0, turn: 0 }; }
    if (n.move === 'haul') { const h = n.spine[0], dx = h.x - me.x, dy = h.y - me.y, q = hypot(dx, dy) || 1; if (me.dashT > 0 || me.stun > 0 || q > ARMS + 160) { this.evs.push({ k: 'note', x: me.x, y: me.y - 40, t: 'free' }); return spent(1.9); } me.vx += (dx / q * 330 * fast - me.vx) * min(1, dt * 7); me.vy += (dy / q * 330 * fast - me.vy) * min(1, dt * 7); if (q < 90) strike(0.35); else if (n.mt <= 0) return spent(MISS); return to(0, 1.2); }
    if (n.move === 'rush') {
      if (n.state !== 'lunge') return spent(HIT); if (n.mt <= 0) { if (--n.left > 0) { if (style === 'dart') { n.move = 'fade'; n.mt = 0.9; n.d = -n.d as 1 | -1; n.state = 'hunt'; } else wind(0.5); } else { this.push('aim', 0.8); return spent(MISS); } }
      return { ...on, sp: base * (style === 'dart' ? 3.4 : 2.1 + 0.16 * min(6, this.tier)) * fast, turn: (style === 'dart' ? 0.1 : 0.25) + 0.35 * this.has('aim') };
    }
    if (n.move === 'fade') { if (n.mt <= 0) wind(this.tier < 4 ? 0.75 : 0.6); return to(base * 1.5, 4, me.x + n.d * 340, me.y - 50); }
    if (n.move === 'suck') {
      const m = n.spine[0], pull = (p: V, k: number) => { const dx = m.x - p.x, dy = m.y - p.y, q = hypot(dx, dy) || 1; if (q > 720 || cos(angDiff(atan2(-dy, -dx), n.a)) < 0.35) return null; const f = k * (1.15 - q / 900); return { x: dx / q * f, y: dy / q * f }; };
      const f = pull(me, 1050 * fast); if (f) { me.vx += f.x * dt; me.vy += f.y * dt; } for (const o of this.food) { const q = pull(o, 900); if (q) { o.vx += q.x * dt; o.vy += q.y * dt; } }
      if (hypot(me.x - m.x, me.y - m.y) < 95) strike(0.3); else if (n.mt <= 0) return spent(MISS); return to(base * 0.3, 1.7);
    }
    if (n.move === 'under') {
      if (n.mt > 0.65) n.x += clamp(me.x + me.vx * 0.4 - n.x, -250 * dt * fast, 250 * dt * fast); else n.tell = 0.2; n.a = -PI / 2; n.vx = n.vy = 0; n.y = FLOOR + n.len * 0.56; this.lay(n);
      if (n.mt <= 0) { n.move = 'burst'; n.mt = 0.95; n.frozen = false; n.state = 'lunge'; this.evs.push({ k: 'burst', x: n.x, y: FLOOR }); } return 'held';
    }
    const u = clamp((0.95 - n.mt) / 0.6, 0, 1), top = n.len * 0.5 + 520; n.y = FLOOR + n.len * 0.56 - top * sin(u * PI / 2); n.a = -PI / 2; this.lay(n); if (n.state !== 'lunge') return spent(HIT); if (n.mt <= 0) return spent(MISS); return 'held';
  }
  /** The sea shrinks round you, toward the floor; yesterday's giants come out small enough to eat. */
  rescale(dt: number) {
    const total = 100 / 150 * 0.72, f = pow(total, dt / 3), left = min(1, this.zoomLeft / f), k = this.zoomLeft / left, X = this.me.x, sc = (p: V) => { p.x = X + (p.x - X) * k; p.y = FLOOR - (FLOOR - p.y) * k; };
    this.zoomLeft = left > 0.999 ? 1 : left;
    for (const n of this.npcs) { sc(n); n.spine.forEach(sc); n.mx = n.x; n.my = n.y; n.len *= k; n.apex = false; n.move = ''; n.frozen = false; n.tell = 0; } for (const o of this.food) { sc(o); o.r *= k; } for (const c of this.clouds) sc(c); for (const c of this.brood) { sc(c); c.spine.forEach(sc); }
    const me = this.me, p = clamp((this.zoomLeft - total) / (1 - total), 0, 1), L = (150 - 50 * p) * me.g.len * this.bulk, r = L / me.len; me.len = L; me.spine.forEach((s) => { s.x = me.x + (s.x - me.x) * r; s.y = me.y + (s.y - me.y) * r; });
    if (this.zoomLeft >= 1) { this.npcs = this.npcs.filter((n) => n.len > 20); for (const n of this.npcs) { this.lay(n); n.max = n.hp = max(1, Math.round(pow(n.len / 100, 1.5) * 3)); if (n.b.hunts) n.was = true; } for (const o of this.food) o.r = max(o.r, 8); this.populate(true); this.npcs = this.npcs.filter((n) => hypot(n.x - me.x, n.y - me.y) > 380 || !n.b.hunts); this.yesterday(); }
  }
  /** What hunted you in the last sea is here too, and you have outgrown it. */
  yesterday() {
    if (!this.tier) return; const me = this.me, ids = SITES[this.tier - 1][this.sites[this.tier - 1] ?? 0].hunters; if (!ids.length) return;
    for (let i = 0; i < 4; i++) { const n = this.spawn(pick(ids), me.x + (i % 2 ? 1 : -1) * (this.half + rnd(60, 300)), clamp(me.y + rnd(-260, 260), TOP + 160, FLOOR - 120)); n.len = rnd(52, 76); n.max = n.hp = n.len > 66 ? 2 : 1; n.was = true; n.apex = false; n.tx = me.x + rnd(-200, 200); n.ty = me.y; n.t = 6; this.lay(n); n.mx = n.x; n.my = n.y; }
  }
  call() {
    if (this.mate || this.deadT > 0 || this.zoomLeft < 1) return; if (this.m('virgin')) { this.respond(); this.evs.push({ k: 'mate' }); return; } const me = this.me, a = rnd(-0.5, 0.5) + (random() < 0.5 ? 0 : PI), d = 1100;
    this.mate = this.body(cloneGenome(me.g), me.x + cos(a) * d, clamp(me.y + sin(a) * d, TOP + 200, min(FLOOR, this.anoxia) - 250), this.size()); this.evs.push({ k: 'call' });
  }
  /** Leave the editor: the new body hatches with its brood, and the DNA eaten so far is safe. */
  hatch(g: Genome) {
    this.dna -= genomeCost(g) - genomeCost(this.me.g); this.banked = this.dna; this.gen++;
    const m = this.me; g = oval(g, this.tier); this.me = this.body(cloneGenome(g), m.x, m.y, this.size()); this.me.hurt = 2.5; this.mate = null;
    const young = this.m('cuckoo') ? 0 : 3 + (this.me.st.pouch ? 2 : 0) + (this.m('clutch') ? 3 : 0) + (this.cond === 'mating' ? 2 : 0) - (this.m('virgin') ? 1 : 0) - (this.m('yolk') ? 1 : 0); this.kin = young; this.brood = Array.from({ length: young }, (_, i) => this.young(i));
    if (this.run) { if (young >= 6) this.feat('six'); if (this.me.st.kits.size >= 3) this.feat('kits'); this.t.alone = 0; if (this.gen >= 6) this.feat('old'); if (this.run.laid < this.tier && !this.m('cuckoo')) { this.run.laid = this.tier; this.lay1(); } }
    this.hist.push({ tier: this.tier, gen: this.gen, g: cloneGenome(g) }); for (const p of g.parts) if (this.parts.delete(p.k)) this.parts.add(p.k);
    for (const n of this.npcs) if (n.b.hunts) { n.peace = 4; n.state = 'calm'; }
  }
  /** Young hatch small and grow up beside you. */
  grown(b: Body) { return SMALL + (BIG - SMALL) * clamp((this.time - b.born) / GROWN, 0, 1); }
  /** How many young the last brood had. */
  kin = 0;
  young(i: number) { const m = this.me, b = this.body(cloneGenome(m.g), m.x - 90 + i % 6 * 60, m.y + (i % 2 ? 90 : -90), this.size() * SMALL); if (m.st.kits.has('cradle')) b.st = { ...b.st, hp: b.st.hp * 1.5 }; if (this.m('nurse')) b.st = { ...b.st, hp: b.st.hp * 2 }; b.hp = b.st.hp * (this.m('throes') ? 0.5 : 1); return b; }

  // ── A counted run ─────────────────────────────────────────────────────────
  feat(f: FeatKey) { const r = this.run; if (!r || r.feats.includes(f)) return; r.feats.push(f); this.evs.push({ k: 'feat', f }); }
  /** Counts toward a feat, which is done at so many. */
  count(f: FeatKey, n: number, at: number) { const r = this.run; if (!r) return; const was = r.n[f] ?? 0; r.n[f] = was + n; if (was < at && was + n >= at) this.feat(f); }
  /** One more egg for the line, if there is room. */
  lay1() { const r = this.run!; if (r.eggs >= this.eggRoom) return; r.eggs++; this.evs.push({ k: 'egg', n: 1 }); }
  /** How much faster, and how much harder you bite, because of what is going on. */
  get haste() { return (1 + 0.04 * this.t.stack) * (this.t.adren > 0 ? 1.35 : 1) * (this.m('cornered') && (this.me.hp < this.me.st.hp / 3 || this.t.rage > 0) ? 1.25 : 1) * (this.m('sun') && this.me.y > (TOP + FLOOR) / 2 && !this.pair('reef') ? 0.92 : 1); }
  fury(c: Body, n: Npc) {
    if (c !== this.me) return this.pair('swarm') ? 1 : 0.4;
    let k = this.m('blood') ? (this.t.stack ? 1 + 0.08 * this.t.stack : 0.9) : 1; if (this.m('cornered') && (c.hp < c.st.hp / 3 || this.t.rage > 0)) k *= 2; if (this.m('slayer')) k *= n.apex ? 1.5 : 0.9; if (this.m('finish')) k *= n.hp < n.max * 0.5 ? this.pair('bloodhound') ? 2.5 : 1.7 : 0.9;
    if (this.pair('butcher') && ++this.t.bites % 4 === 0) { k *= 3; this.evs.push({ k: 'note', x: n.x, y: n.y - 30, t: 'torn' }); } return k;
  }
  /** What a mouthful is worth to this line. */
  worth(f: Food) {
    let k = 1; if (f.kind === 'meat') { if (this.m('carrion')) k *= 1.4; if (this.m('larvae')) k *= 0.85; } if (f.kind === 'algae' && !f.bad && this.m('toxin')) k *= 0.75; if (this.m('baleen')) k *= f.kind === 'plankton' ? 2.5 : 0.67;
    if (this.m('frenzy')) { const t = this.t; t.chain = t.meal > 0 ? min(this.pair('net') ? 28 : 16, t.chain + 1) : 0; t.meal = 1.5; k *= 0.67 + t.chain / 12; } return k;
  }
  /** What goes on by itself from moment to moment. */
  stepRun(dt: number) {
    const t = this.t, me = this.me, slow = hypot(me.vx, me.vy) < (this.pair('nothing') ? 75 : 28); t.sea += dt; t.toxin = max(0, t.toxin - dt); t.meal = max(0, t.meal - dt); t.calm += dt; t.spark = max(0, t.spark - dt); t.rage = max(0, t.rage - dt); if (t.stack && (t.lust -= dt) <= 0) t.stack = 0;
    t.adren = max(0, t.adren - dt); t.molt = max(0, t.molt - dt); if (this.m('nurse') && this.brood.length < this.kin && (t.nurse += dt) > (this.pair('nursery') ? 15 : 40)) { t.nurse = 0; this.brood.push(this.young(this.brood.length)); }
    t.still = this.m('still') && slow && me.dashT <= 0 ? t.still + dt : 0;
    if (this.m('regrow') && t.calm > 5 && me.hp < me.st.hp) me.hp = min(me.st.hp, me.hp + dt * (1 + this.tier * 0.1));
    if (this.m('hot') && !this.pair('engine') && me.hp > me.st.hp / 2) me.hp -= dt * 0.09;
    if (this.m('sun') && this.zoomLeft >= 1 && (this.pair('reef') || me.y < (TOP + FLOOR) / 2)) { const k = this.pair('reef') ? 0.0015 : 0.0022; this.growth += this.need * k * dt; this.dna += this.need * k * 0.5 * dt; this.checkGrow(); }
    const r = this.run!; if (!r.met && r.relict && r.relict.tier === this.tier && this.growth > this.need * 0.3 && this.zoomLeft >= 1) this.haunt(r.relict);
  }
  /** A wound, and what it sets off. */
  wounded(c: Body, biter?: Npc) {
    const t = this.t; t.calm = 0; t.wounded = true;
    if (c.hp <= 0 && this.m('tail') && this.run!.tail < this.tier) {
      this.run!.tail = this.tier; c.hp = this.pair('last') ? max(2, c.st.hp / 3) : 1.5; if (this.pair('last')) t.rage = 12; c.hurt = 2.6; const p = c.spine[11]; for (let i = 0; i < 4; i++) this.addFood('meat', p.x + rnd(-20, 20), p.y + rnd(-20, 20), { r: 14, life: 30 });
      for (const n of this.npcs) if (n.b.hunts && !n.apex) { n.state = 'calm'; n.peace = 3.5; n.tx = p.x; n.ty = p.y; } this.evs.push({ k: 'tail' });
    }
    if (c.hp <= 0) return; if (this.m('adren')) t.adren = 4; if (this.m('scar') && biter) { this.dna += 7 + this.tier * 3; this.evs.push({ k: 'note', x: c.x, y: c.y - 60, t: '+' + (7 + this.tier * 3) }); } if (this.m('molt') && t.molt <= 0 && c.hp < c.st.hp / 2) { t.molt = 40; c.hp = min(c.st.hp, c.hp + 4); c.hurt = 2; this.evs.push({ k: 'note', x: c.x, y: c.y - 44, t: 'a new skin' }); } if (this.m('ink')) this.squirt(c);
    if (this.m('static') && t.spark <= 0) { t.spark = this.pair('storm') ? 3 : 7; this.spark(1.4); this.evs.push({ k: 'shock', x: c.x, y: c.y, r: 280 }); }
    if (!biter || biter.hp <= 0) return; if (this.m('spite')) { this.evs.push({ k: 'bite', x: biter.spine[0].x, y: biter.spine[0].y, n: 2, by: 'you', blood: biter.b.blood }); this.harm(biter, (2 + this.tier * 0.9) * (biter.apex && biter.state !== 'tired' ? 4 : 1), true, biter.a + PI, 'shell'); }
    if (this.m('warn') && !biter.apex && biter.hp > 0) { biter.state = 'calm'; biter.peace = 25; }
  }
  killed(n: Npc) {
    const r = this.run!, t = this.t, me = this.me; this.count('killer', 1, 60); if (n.b.hunts && me.hp < 2 && this.deadT <= 0) this.feat('brink');
    if (this.m('blood') && n.b.life !== 'fixed') { t.stack = min(6, t.stack + 1); t.lust = this.pair('engine') ? 30 : 15; } if (this.m('wind')) me.breath = 1;
    if (this.m('larvae') && n.len > 55 && n.b.life !== 'fixed' && this.deadT <= 0 && this.brood.length < 8 && random() < 0.5) { const b = this.young(0); b.x = n.x; b.y = n.y; b.spine.forEach((p, i) => { p.x = n.x - i * 4; p.y = n.y; }); this.brood.push(b); this.evs.push({ k: 'note', x: n.x, y: n.y - 30, t: 'one of yours' }); }
    if (n.apex) { this.feat('giant'); this.count('giants', 1, 3); r.owed.push('giant'); if (this.cond === 'old') { r.owed.push('giant'); this.feat('oldone'); } if (this.m('trophy')) { r.n.trophy = (r.n.trophy ?? 0) + 1; me.st = this.stat(me.g); me.hp = min(me.st.hp, me.hp + 2); } this.dealT = 1.6; }
  }
  /** The pause between what earned a choice and the choice. */
  dealT = 0;
  /** The sea is behind you. */
  left() { const t = this.t, r = this.run!; if (t.sea < 80 && this.tier > 0) this.feat('fast'); if (!t.wounded && this.tier > 0) this.feat('clean'); if (++t.alone >= 3) this.feat('alone'); if (this.cond === 'hunted') this.lay1(); if (this.tier === SHORE) this.feat('shore'); r.n.seas = this.tier + 1; }
  /** Every way on has its own weather. With one place to go there are still two years to choose from. */
  weather(opts: Way[]) {
    for (let i = 0; opts.length < 3 && i < 2; i++) { const t = SITES[this.tier + 1][opts[0].site], g = t.giants.filter((x) => !opts.some((o) => o.giant === x)); opts.push({ site: opts[0].site, giant: g.length ? pick(g) : opts[0].giant }); }
    const hard = this.run!.level >= 7, bag = CONDS.filter((c) => !(hard && c.easy)).map((c) => c.key); for (const o of opts) { const want = random() < 0.4, kind = bag.filter((k) => !!COND[k].easy === want); o.cond = pick(kind.length ? kind : bag); bag.splice(bag.indexOf(o.cond), 1); }
  }
  /** Can this line have that mutation? */
  fits(k: MutKey) {
    const x = MUT[k], st = this.me.st, no = (a: MutKey[], b: MutKey[]) => (a.includes(k) && b.some((q) => this.m(q))) || (b.includes(k) && a.some((q) => this.m(q)));
    return !this.m(k) && (!x.for || (x.for === 'bite' ? st.hunts : x.for === 'meat' ? st.meat : st.plant)) && !no(['cuckoo'], ['pack', 'clutch', 'virgin', 'larvae', 'throes', 'school', 'nurse', 'split']) && !no(['dwarf'], ['giant']) && !no(['regrow'], ['drink']);
  }
  /** Puts the next choice owed in front of the player. */
  deal() {
    const r = this.run; if (!r || r.draft || r.over || !r.owed.length) return; const from = r.owed.shift()!, rare = from === 'giant' || from === 'rare', bag = r.open.filter((k) => this.fits(k)), out: MutKey[] = []; if (from === 'relict' && r.relict) out.push(...r.relict.muts.filter((k) => this.fits(k)).slice(0, 3));
    const w = (k: MutKey) => { const x = MUT[k]; return (x.rare ? rare ? 5 : 0.35 : 1) * (pairOf(k, this.mu).length ? 2.6 : 1) * (x.for ? 1.5 : 1) * (r.seen.slice(-6).includes(k) ? 0.3 : 1) * (rare && x.feat ? 1.6 : 1); };
    while (out.length < DEAL) { const left = bag.filter((k) => !out.includes(k)); if (!left.length) break; let q = random() * left.reduce((a, k) => a + w(k), 0); out.push(left.find((k) => (q -= w(k)) <= 0) ?? left[0]); }
    if (!out.length) { this.deal(); return; } r.seen.push(...out); r.draft = { from, picks: out }; this.evs.push({ k: 'draft' });
  }
  /** What it costs to be dealt other ones: dearer every time in the same sea. */
  get redeal() { return (12 + this.tier * 6) * (1 + (this.run?.again ?? 0)); }
  deal2() { const r = this.run; if (!r?.draft || this.dna < this.redeal) return false; this.dna -= this.redeal; this.banked = min(this.banked, this.dna); r.again = (r.again ?? 0) + 1; r.owed.unshift(r.draft.from); r.draft = null; this.deal(); return true; }
  /** What letting a mutation pass is worth. */
  get pass() { return 20 + this.tier * 8; }
  /** Takes one of the mutations on offer, or null: lets them pass, for DNA. */
  take(k: MutKey | null) {
    const r = this.run; if (!r?.draft || (k && !r.draft.picks.includes(k))) return; r.draft = null; const had = new Set(this.pa), me = this.me;
    if (k) {
      const full = me.hp / me.st.hp; r.muts.push(k); this.tally(); if (k === 'eggs') this.lay1(); if (k === 'segs') for (const b of [me, ...this.brood]) b.g.more = 2; if (this.pa.size >= 2) this.feat('pairs'); for (const b of [me, ...this.brood]) { b.st = this.stat(b.g); b.hp = min(b.st.hp, max(1, b.hp)); } me.hp = max(me.hp, me.st.hp * full); if (k === 'cuckoo') this.brood = [];
      me.len = this.size() * me.g.len; this.follow(me); this.evs.push({ k: 'mut', m: k, pair: [...this.pa].find((p) => !had.has(p)) });
    } else this.dna += this.pass;
    me.hurt = max(me.hurt, 1.2); this.deal();
  }
  /** One of the player's own lost lines, gone wild, in the sea where it ended. */
  haunt(q: Relict) {
    const t = this.T, n = this.spawn(t.hunters[0] ?? t.peers[0], this.me.x + (random() < 0.5 ? -1 : 1) * 1000, clamp(this.me.y, TOP + 300, FLOOR - 300)), st = stats(q.g, this.tier), parts = live(q.g).map((p) => p.k); this.run!.met = true;
    n.b = { id: 'relict', name: q.name, cm: 0, ma: t.ma, where: '', life: 'swim', hunts: true, blood: '#b3202a', parts: [...new Set(parts)], note: '' }; n.g = cloneGenome(q.g); n.len = 165 * q.g.len; n.max = n.hp = st.hp * 1.3 + this.tier * 3; n.hard = n.spiny = false; n.wears = { shell: false, thorn: false }; n.seen = 4; this.lay(n); this.evs.push({ k: 'relict', name: q.name });
  }
  lostLine(n: Npc) {
    this.evs.push({ k: 'kill', x: n.x, y: n.y, b: n.b, len: n.len, a: n.a, mine: false, apex: false }, { k: 'relict', name: n.b.name, dead: true }); for (let i = 0; i < 6; i++) this.addFood('meat', n.x + (i - 2.5) * 24, n.y, { r: 18, life: 40, val: 4 });
    const fresh = n.b.parts.find((p) => !this.parts.has(p)); if (fresh) this.addFood('part', n.x, n.y - 20, { part: fresh, life: 60 }); this.kills++; this.feat('relict'); this.run!.owed.push('relict'); this.dealT = 1.4;
  }
  diet(): 'hunter' | 'grazer' | 'omnivore' { const t = this.plant + this.meat || 1; return this.meat / t > 0.72 ? 'hunter' : this.meat / t < 0.28 ? 'grazer' : 'omnivore'; }
}

// ── A player made of rules, for the tests, the title screen and tuning ───────
export class Bot {
  t = 0; tx = 0; ty = 0;
  constructor(readonly care = 1) {}
  input(s: Sim): Input {
    const me = s.me; let fx = 0, fy = 0;
    const hunters = s.npcs.filter((n) => n.b.hunts && n.state !== 'tired' && n.stun <= 0 && !s.harmless(n) && hypot(n.x - me.x, n.y - me.y) < min(me.st.sight, 330 * this.care + n.len * 0.4));
    let dash = false, shock = false;
    // A careful pilot steps out of the line of a strike, a quarter of a second after it sees it coming, and bites what is spent.
    if (this.care >= 1) {
      const at = s.npcs.filter((n) => n.b.hunts && !n.apex && n.stun <= 0 && hypot(n.x - me.x, n.y - me.y) < n.len * 0.5 + 330), up = at.find((n) => n.state === 'lunge' || (n.state === 'coil' && n.t < s.coil - 0.25));
      if (up) { const dx = up.x - me.x, dy = up.y - me.y, side = dx * sin(up.a) - dy * cos(up.a) > 0 ? 1 : -1; return { dx: sin(up.a) * -side, dy: cos(up.a) * side, dash: up.state === 'lunge' || up.t < 0.1, shock: up.state === 'coil' }; }
      const open = me.st.hunts && me.hp > me.st.hp * 0.4 ? at.find((n) => n.state === 'tired' && n.t > 0.4 && !at.some((o) => o !== n && o.state === 'hunt')) : undefined; if (open && !hunters.some((n) => n.apex)) { const p = open.spine[5], x = p.x - me.x, y = p.y - me.y, q = hypot(x, y) || 1; return { dx: x / q, dy: y / q, dash: q > 170 && me.breath > 0.7, shock: false }; }
    }
    for (const n of hunters) { const weak = me.st.hunts && n.hp < me.hp * 1.1 && !n.apex && me.hp > me.st.hp * 0.5; if (weak) continue; const d = hypot(n.x - me.x, n.y - me.y); fx += (me.x - n.x) / d * (500 / d); fy += (me.y - n.y) / d * (500 / d); if (n.state === 'lunge' || d < 150) { dash = random() < 0.1 * this.care; shock = d < 220; } }
    if (me.y < s.lid + 90 && !s.shore) fy += 5; if (me.y > s.anoxia - 80 || (s.slide && me.y > FLOOR - 820)) fy -= 5;
    if (hypot(fx, fy) > 0.2) return { dx: fx, dy: fy, dash, shock };
    let best = 1e9, x = me.x + cos(s.time * 0.1) * 400, y = me.y + sin(s.time * 0.13) * 300;
    let prey: Npc | undefined; const see = (px: number, py: number, v: number, who?: Npc) => { const d = hypot(px - me.x, py - me.y); if (d < me.st.sight * 1.1 + me.st.smell * 0.4 && d / v < best) { best = d / v; x = px; y = py; prey = who; } };
    const scrapes = live(me.g).some((p) => PART[p.k].plant && p.k !== 'comb');
    for (const f of s.food) { if (f.bad && me.st.food < 1.1 || f.y > s.anoxia - 60 || f.y < s.lid + 90 || (f.kind === 'mat' && !scrapes)) continue; if (f.kind === 'part') see(f.x, f.y, 9); else if (f.kind === 'meat' ? me.st.meat : me.st.plant) see(f.x, f.y, f.val); }
    if (me.st.hunts) for (const n of s.npcs) { if (n.apex || n.frozen || n.b.life === 'fixed' || n.y > s.anoxia - 60 || n.y < s.lid + 90) continue; if (n.b.hunts && (n.hp > me.hp || me.hp < me.st.hp * 0.5)) continue; if (n.hp < 9) see(n.x - cos(n.a) * n.len * 0.3, n.y - sin(n.a) * n.len * 0.3, 4 / max(1, n.hp * 0.6), n); }
    if (s.mate) { x = s.mate.x; y = s.mate.y; } else if (s.shore) { x = me.x; y = TOP; }
    const d = hypot(x - me.x, y - me.y) || 1;
    if (this.care >= 1 && prey && !s.mate && !s.shore && s.unaware(prey)) {
      const q = hypot(prey.x - me.x, prey.y - me.y), r = s.wary(prey); if (q < 330) { const front = cos(angDiff(atan2(me.y - prey.y, me.x - prey.x), prey.a)) > -0.2, off = front ? 150 : 0, gx = prey.x - cos(prey.a) * off, gy = prey.y - sin(prey.a) * off, g = hypot(gx - me.x, gy - me.y) || 1, go = q < r * 1.15 ? 1 : 0.75; return { dx: (gx - me.x) / g * go, dy: (gy - me.y) / g * go, dash: !front && q < prey.len * 0.5 + 105 && me.breath > 0.6, shock: false }; }
    }
    return { dx: (x - me.x) / d, dy: (y - me.y) / d, dash: me.st.hunts && d < 190 && d > 60 && me.breath > 0.8 && random() < 0.04, shock: false };
  }
  /** Buys what the line can afford, in a sensible order for its size and diet. */
  design(s: Sim): Genome {
    const t = s.tier, g = oval(s.me.g, t), bites = stats(g, t).hunts; let left = s.dna; const have = (k: PartKey) => g.parts.filter((p) => p.k === k).length;
    const swap = (from: PartKey[], to: PartKey, size: number) => { if (!s.parts.has(to) || have(to)) return; const i = g.parts.findIndex((p) => from.includes(p.k)), o = g.parts[i]; if (!o) return; const cost = costOf(to, size) - costOf(o.k, o.size); if (cost > left) return; g.parts.splice(i, 1); if (addPart(g, t, to, size, o.s, o.side)) left -= cost; else g.parts.push(o); };
    if (t >= 3) swap(['flagellum', 'cilia'], 'tail', 2); if (bites && s.has('shell')) { swap(['hooks', 'grasp'], 'cone', 2); swap(['hooks', 'grasp'], 'mandible', 2); } if (bites && t >= 2) swap(['hooks'], 'grasp', 2);
    const order: [PartKey, number, number, number, -1 | 0 | 1][] = [['eye', 1, 0.86, 1, -1], t < 2 ? ['flagellum', 1, 0.1, 1, -1] : ['tail', 1, 0.1, 1, -1], ['plate', 2, 0.45, 1, -1], ['spine', 2, 0.25, 1, -1], ['slime', 1, 0.4, 1, 1], ['heart', 1, 0.5, 1, 1], ['ribbon', 1, 0.4, 1, 1], ['flaps', 2, 0.5, 1, 1], ['gut', 1, 0.6, 1, 1], ['eye', 2, 0.8, 2, -1], ['spine', 2, 0.6, 2, -1], ['gill', 1, 0.68, 1, 1], ['hairs', 1, 0.7, 1, -1], ['feeler', 1, 0.93, 1, -1], ['shock', 2, 0.4, 1, 1], ['spine', 3, 0.15, 3, -1], ['siphon', 1, 0.2, 1, 1], ['venom', 1, 0.5, 1, 1], ['plate', 3, 0.7, 2, -1], ['paddle', 2, 0.3, t > 4 ? 1 : 0, 1], ['lateral', 1, 0.5, 1, -1], ['helmet', 2, 0.85, 1, -1], ['enroll', 1, 0.4, 1, -1], ['pouch', 1, 0.45, 1, 1], ['ink', 1, 0.2, 1, 1], ['chamber', 1, 0.4, 1, -1], ['spine', 2, 0.3, 4, 1]];
    if (bites) order.splice(3, 0, ['hooks', 1, 0.9, 2, 1], ['mandible', 1, 0.85, 1, 1], ['shears', 1, 0.8, 1, 1], ['pincer', 1, 0.75, 1, 1]);
    if (random() < 0.5) g.shape = pick(SHAPES).key;
    for (const [k, size, at, n, side] of order) if (s.parts.has(k) && left >= costOf(k, size) && have(k) < n && addPart(g, t, k, size, at, side)) { left -= costOf(k, size); if (FORMS[k]) g.parts[g.parts.length - 1].f = floor(random() * 3); }
    return g;
  }
  /** A mutation it can use at once: one that completes a pair first, else any of them. */
  choose(s: Sim): MutKey { const p = s.run!.draft!.picks, has = new Set<string>(s.run!.muts); return p.find((k) => pairOf(k, has).length) ?? pick(p); }
  wants(s: Sim) { const g = this.design(s); return genomeCost(g) > genomeCost(s.me.g) && (s.dna - s.banked > 35 || s.gen === 1); }
}

// ── Saves from the first version ─────────────────────────────────────────────
/** Version 1 had five bodies and parts placed freely. The line goes on, with its progress, as the nearest new body and as many of its parts as fit. */
export function upgrade(s: Save): Save {
  if (s.v === 2) return s;
  const map = { back: 'chord', claw: 'radio', trilo: 'trilo', lobo: 'lobo', tent: 'moll' } as Record<string, PlanKey>;
  const body = (g: Genome, tier: number): Genome => {
    const n: Genome = { plan: map[g.plan] ?? 'chord', hue: 0, len: g.len, girth: g.girth, parts: [] };
    for (const p of g.parts) if (PART[p.k]) { const end = p.s > 0.93 || p.s < 0.07, to: -1 | 0 | 1 = PART[p.k].belly ? 1 : end && !PART[p.k].sides ? 0 : p.side; if (!addPart(n, tier, p.k, 2, p.s, to) && !addPart(n, tier, p.k, 1, p.s, p.side || 1)) addPart(n, tier, p.k, 1, p.s, 1); }
    if (!n.parts.some((p) => PART[p.k].group === 'Mouths')) addPart(n, tier, 'pore', 1, 1, 0); return n;
  };
  const g = body(s.g, s.tier); return { ...s, v: 2, g, parts: [...new Set([...BASIC, ...s.parts.filter((k) => PART[k]), ...g.parts.map((p) => p.k)])], hist: s.hist.map((h) => ({ ...h, g: body(h.g, h.tier) })) };
}
/** How well a part works at a size, 1 being fully. Only ways of swimming change with size. */
export const works = (k: PartKey, tier: number) => k === 'cilia' || k === 'flagellum' ? SYRUP[tier] ?? 0.26 : k === 'tail' || k === 'flaps' ? THIN[tier] ?? 1 : k === 'paddle' ? (THIN[tier] ?? 1) ** 2 : k === 'ribbon' ? Math.max(0.7, THIN[tier] ?? 1) : 1;
