/**
 * Evolution: Cambrian Explosion: the rules and the sea. No drawing and no browser in here, so the bots in tests/ play exactly this game.
 * World units: the player's body is about 100 long at the start of a stretch of time and 150 at its end; then the world is
 * rescaled round it (grow()), and what hunted it becomes food.
 */
import { keepLine, marchStep, struck, type Line } from './march';
import { ASKS, HUNTER_SPREAD, PARTS, RIVALS, rivalsOf, ANSWERS, AnswerKey, BASIC, BEAST, Beast, BODIES, BEST, costOf, DeedKey, KIN, KitKey, kitsOf, LAST, MEMORY, NEED, PART, PartKey, Placed, PlanKey, POWER, PART_RATIO, RATIO, SCALE, SHORE, SITES, SPREAD, Start, START, STYLE, Tier, TIERS } from './data';
import { biteOf, COAT, eats, formOf, FORMS, limbOf, powerOf, StatKey, tag } from './forms';
import { ARMS as GUNS, Slot } from './arms';
import { bondFx, bondOf, bondStats, driven, follow, help, Mine, Scent, Shot, stepArms, stepScent } from './war';
import { sense, startTerror, stepTerror, Terror, TerrorEv, TerrorKey } from './terror';
import { bodyAt, joinAt, shapeOf, SHAPES } from './shapes';
import { applyMoves, seaBest } from './slots';
import { newOrgans, organBite, organBitten, organDecoy, organTick, type Organs } from './organs';
import { lurkTick, type Lurker, type LurkK } from './lurk';
import { BODY_PLANS, BUILD, buildCost, buildOf, buildStats, guardAt, Layer } from './bodies';
import type { Guest } from './deep';
import { builtLine, camouflage, type Lived } from './select';
/** One change a sea selected: what it is (short, for the row of ancestors), why, and the build it gave, if one. */
export interface Change { short: string; why: string; part?: string; /** Round 38: one short line a 7-year-old can read. */ kid?: string; /** How the ones without it died: caught, or went hungry. */ how?: 'eat' | 'starve'; /** A colour change: how far the hue moved. */ moved?: number }
export interface SeaMark { tier: number; sea: string; changes: Change[]; lines: string[] }
import { ageOf, PART_AGE } from './ages';
import { choices as mapChoices, take as mapTake } from './route';
import { legacyStats } from './lineage';
import { FAM, FAMILIES, FAMILY, famTick, PRICE_NAME, SEA_SYN_K, seaFams, seaSyns } from './families';
import { COND, CondKey, CONDS, DEAL, FeatKey, From, ladderRun, MUT, MutKey, PACE, PAIRS, PairKey, pairOf, Relict, Run } from './run';
export type { Placed };

/** Round 125: meat torn off the spent first-sea giant by each bite that lands. */
export const SPILL = 3, RICH = 6, TEARS = 3;
/** Round 126 (the round 126 cold critic: the giant was spent "well apart from me" and its window closed before it got there): the first-sea giant stays spent this much longer, so you can reach it from where you see it tire. A full sea holds for it only the first MISS seconds of it (giantTick), or round 124's worst wait went 11.9 to 18.0 s. */
export const FIRST_SPENT = 1.6;
/** Round 168: the end-of-sea giant gives up after this many seconds of you alive near it. */ /** Round 169: a fight giant's health beside its health in the open sea, from 25 bot runs that stayed near it: these died in a median 8 to 15 s (Cameroceras and Endoceras 8, Pambdelurion 9, Redlichia rex 10, Amplectobelua 15). */
export const BOUT_HP: Record<string, number> = { cameroceras: 1.6 /* at 2.2 killed 0 times in 4 */, endoceras: 1.6, pambdelurion: 1.5 /* at 2, killed 3 times in 7 */, redlichia: 1.1 /* at 2 killed 2 times in 8, at 1.4 none in 7 */, kerygmachela: 0.8 /* the fourth sea's wall: at 1, killed 1 time in 5 */, amplectobelua: 1.5, pentecopterus: 1.6 /* 12 s */ };
export const BOUT = { hold: 40, after: 3, /** round 169: the clock runs only while you are this near it (its doc always said "alive near it"; 25 bot runs found Redlichia rex and Paradoxides, floor crawlers, outlasted from 2,200 away with all their health) */ near: 900 };
export const VIEW_H = 900, TOP = -1500, FLOOR = 1500, RANGE = 1900;
const { PI, sin, cos, hypot, abs, min, max, atan2, floor, pow, sign } = Math;
/** T110 (round 111): read Math.random at each call, not a copy taken at load, so a seed set later (tests, tools/tick86.cjs) reaches the sim */
const random = () => Math.random();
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
/** Dec 25 2026 (Collins, 15:22: more customisation): a pattern over the skin, colours for back and belly, a tint for each body segment. Indexes into PAINTS (draw.ts); 0 or missing is the skin's own. Looks only: they cost nothing and change nothing. */
export interface Paint { pat?: 'stripes' | 'spots' | 'bands'; back?: number; belly?: number; seg?: number[] }
export interface Genome { /** Round 158: the body changes (src/slots.ts BODY_MOVES) a first animal grows into as its body becomes yours (a body plan bought in the Fossil record, or a cell's shape carried up in the campaign). */ grow0?: string[]; /** Round 154: parts an event took (a stump is drawn where each stood). */ lost?: { k: PartKey; s: number; side: -1 | 0 | 1 }[]; plan: PlanKey; as?: string; first?: boolean; hue: number; len: number; girth: number[]; parts: Placed[]; /** The skin it wears, if not its plan's own, and how far its parts' second color is turned. */ skin?: string; trim?: number; paint?: Paint; /** Its outline, if not the oval. */ shape?: string; /** What covers it, what lies over it, what repeats along it: bodies.ts. */ cover?: string; shell?: string; sides?: string; /** Builds given by a sea, as layer:key (round 36). */ gift?: string[]; /** Sockets beyond the usual, on each side. */ more?: number; /** Body segments bought: each is longer by a little, and has a socket on the back and one on the belly. */ segs?: number; /** Which button each part that can be fired by hand is on, where the player has chosen. */ keys?: Partial<Record<PartKey, Slot>> }
/** The outline of the painted skin. */
export const rigOf = (g: Genome) => (g.cover && BODIES['c' + g.cover]) || (BODIES[g.skin ?? g.plan] ?? BODIES[g.plan]);
export const newGenome = (start: string): Genome => ({ plan: START[start].key, ...(START[start].id === START[start].key ? {} : { as: start }), first: true, hue: 0, len: 1, girth: [1, 1, 1, 1, 1], parts: [] });
export const cloneGenome = (g: Genome): Genome => JSON.parse(JSON.stringify(g));
/** The animal this line began as. */
export const began = (g: Genome): Start => START[g.as ?? g.plan] ?? START[g.plan];
/** What a body can do: its parts, or for the first animal the ones it was born with. */
export const live = (g: Genome): Placed[] => { const ps = g.first ? g.parts.length ? [...began(g).born, ...g.parts] : began(g).born : g.parts; /* Dec 25 2026: a part held by a jointed limb counts as a part of the body, at the limb's place, after all the others (so the others keep their numbers) */ return ps.some((p) => p.hold) ? [...ps, ...ps.filter((p) => p.hold).map((p): Placed => ({ ...p.hold!, s: p.s, side: p.side, rot: p.rot, on: p }))] : ps; };
/** Dec 25 2026: how long a jointed limb is, as a share of the body. */
export const LIMB_LEN = (size: number) => 0.12 + 0.05 * size;
/** What a jointed limb can hold: a mouth, a weapon or a sense, small or medium. */
export const holds = (k: PartKey) => k !== 'limb' && ['Mouths', 'Weapons', 'Senses'].includes(PART[k].group);
/** Mouths that grip: on a limb, what they bite stays tied to you (Sim.tether). */
const GRIP = new Set<PartKey>(['grasp', 'pincer', 'tentacle', 'hooks', 'shears', 'mandible']);
/**
 * Dec 25 2026 (Collins: "you can't reorient the directionality of an organ, which is very important for mouths and weapons"; the turn buttons only
 * turned the picture). Which way a part on a side points: the angle from straight ahead toward its own side (0 ahead, PI/2 straight out, PI back),
 * its turn (rot, toward the head) counted. A weapon that fires ahead lies along the flank pointing ahead until it is turned; a limb points out.
 */
export const faceOf = (p: Placed) => { const L = p.on ?? p, base = !L.side ? 0 : L.k === 'limb' ? PI / 2 : PART[L.k].group === 'Mouths' ? (L.s > 0.8 && L.k !== 'gnath' ? 0 : PI / 2) : GUNS[L.k]?.way === 'front' ? 0 : PI / 2; return base - (L.rot || 0); };
/** How far a part can be turned: on a side, from a little across the front to straight back (a limb a little more); at an end, about 57 degrees either way. */
export const turnRange = (p: Placed): [number, number] => { if (!p.side) return [-1, 1]; const b = faceOf({ ...p, rot: 0, on: undefined }), lo = p.k === 'limb' ? -0.6 : -0.3, hi = p.k === 'limb' ? PI + 0.3 : PI; return [b - hi, b - lo]; };
/** Without the organs it has only borrowed. */
/** The rivals of k that this body carries (not lent ones). */
export const rivalsOn = (g: Genome, k: PartKey) => rivalsOf(k).filter((r) => g.parts.some((p) => p.k === r.k && !p.loan));
/** The body as it would be once k goes on: its rivals taken off. */
export const clearFor = (g: Genome, k: PartKey): Genome => { const off = new Set(rivalsOn(g, k).map((r) => r.k)), n = cloneGenome(g); if (off.size) n.parts = n.parts.filter((p) => p.loan || !off.has(p.k)); return n; };
export const bare = (g: Genome): Genome => { const n = cloneGenome(g); n.parts = n.parts.filter((p) => !p.loan); return n; };
/** Segments: how many a body can have, and what so many cost. */
/** Round 24: how many parts a body carries before each one more costs real speed; past it you give something up. */
export const roomFor = (tier: number) => 14 + 2 * tier, CROWD = 0.03;
export const segCap = (tier: number) => min(8, 3 + tier), segCost = (n: number) => 18 * n + 6 * n * (n - 1);
/** The plain oval that follows the first animal, with the same abilities, now as parts. */
/** Round 38: the sea scorpions were near unbeatable even fought well (Megalograptus in the Ice won 0 to 1 of 12 duels, Pentecopterus 1 to 3), so the giants check failed by chance. Less health for them, except at the top of the ladder (Hard 8), which kept them whole: with them weakened there too, Hard 8 came within chance of Fair (deaths a minute 0.38 against 0.31). */
const GIANT_HP: Record<string, number> = { megalograptus: 0.7, pentecopterus: 0.75 };
export const oval = (g: Genome, tier: number): Genome => { if (!g.first) return settle(bare(g), tier); const n = bare(g); delete n.first; n.parts = JSON.parse(JSON.stringify(began(g).born)); const coat = COAT[began(g).id]; if (coat) n.skin = coat; if (g.grow0?.length) { keepWidth(applyMoves(n, g.grow0)); delete n.grow0; } /* round 158 */ return settle(n, tier); };
/** Builds a sea gave the line (round 36) cost nothing, so they sell for nothing. */
export const gifted = (g: Genome) => (g.gift ?? []).reduce((a, x) => { const [l, k] = x.split(':') as [Layer, string]; return a + (g[l] === k ? BUILD[x]?.cost ?? 0 : 0); }, 0);
export const genomeCost = (g: Genome) => live(g).reduce((a, p) => a + (p.loan ? 0 : costOf(p.k, p.size)), 0) + segCost(g.segs ?? 0) + buildCost(g) - gifted(g);
/** Where the shell lies, in body lengths: its left end, width, height, and how far its lower edge is under the middle line. */
export function shellBox(g: Genome) {
  const o = g.first ? undefined : buildOf(g, 'shell'); if (!o?.lie || !o.top) return null; const [mid, w, low] = o.lie, m = clamp(mid, 0.2, 0.85), h = w * PART_RATIO['shell_' + o.key] * clamp(pow(skin(g, m, -1, true) / 0.12, 0.8), 0.7, 1.7);
  return { key: o.key, x: mid - w / 2, w, h, low: skin(g, m, 1, true) * low, top: o.top };
}
const TAPER = (s: number) => 1.1 - 0.42 * pow(abs(2 * s - 1), 2.6);
export const girthAt = (g: Genome, s: number) => { const x = clamp(s, 0, 1) * 4, i = min(3, floor(x)), t = x - i, v = g.girth, p = v[max(0, i - 1)], q = v[i], r = v[i + 1], u = v[min(4, i + 2)]; return clamp(0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - u) * t * t + (3 * q - p - 3 * r + u) * t * t * t), 0.5, 1.85) * TAPER(clamp(s, 0, 1)); };
/** Distance from the middle line to the skin, as a share of body length. */
export function skin(g: Genome, s: number, side: number, under = false): number {
  // What sits on the back of an animal with a shell sits on the shell. under: the body itself.
  if (side < 0 && g.shell && !under) { const e = skin(g, s, side, true), b = shellBox(g); if (!b || s <= b.x || s >= b.x + b.w) return e; const u = (s - b.x) / b.w * 12, i = min(11, floor(u)), t = b.top[i] + (b.top[i + 1] - b.top[i]) * (u - i); return max(e, (t * b.h - b.low) * (b.key === 'shield' || b.key === 'fold' ? 0.72 : 1)); }
  if (!side) return 0; if (g.first) return RATIO[began(g).beast] * 0.3;
  const r = rigOf(g), x = clamp(s, 0, 1) * 16, i = min(15, floor(x)), f = x - i, a = side < 0 ? r.top : r.bot, v = a[i] + (a[i + 1] - a[i]) * f;
  const o = shapeOf(g), t = o.top(s), b = o.bot(s), y = (v * (t + b) - t) / 2; return side * y * (r.h / r.w) * girthAt(g, s) / g.len;
}

// ── Sockets: where parts go ──────────────────────────────────────────────────
/** Sockets along the back, and as many along the belly. A bigger body has more, and one with more segments. The two ends are one socket each; a part there that is bigger than that takes the sockets next to it too. */
export const sockets = (g: Genome, tier: number) => max(4, 5 + tier + (g.segs ?? 0) + (g.plan === 'mandi' ? 1 : 0) + (g.more ?? 0));
export const socketS = (n: number, i: number) => 0.09 + 0.82 * i / (n - 1);
/** Sockets of a side that the part at an end (1 the nose, 0 the tail) spreads over. The nose takes the back first, the tail the belly. */
export const spill = (g: Genome, side: number, end: number) => g.parts.reduce((a, p) => p.side || p.s !== end || p.loan ? a : a + ((end === 1) === (side < 0) ? Math.ceil((p.size - 1) / 2) : floor((p.size - 1) / 2)), 0);
const startOf = (p: { s: number; size: number }, n: number) => clamp(Math.round((p.s - 0.09) / 0.82 * (n - 1) - (p.size - 1) / 2), 0, max(0, n - p.size));
const centre = (n: number, i: number, size: number) => socketS(n, i + (size - 1) / 2);
/** Which part covers each socket of a side (index into g.parts, -1 free). */
export function taken(g: Genome, tier: number, side: number): number[] { const n = sockets(g, tier), a = Array(n).fill(-1); g.parts.forEach((p, i) => { if (!p.side) { const k = min(n, spill(g, side, p.s)); for (let j = 0; j < k; j++) a[p.s ? n - 1 - j : j] = i; } }); g.parts.forEach((p, i) => { if (p.side !== side || p.loan) return; const o = startOf(p, n); for (let k = 0; k < p.size; k++) if (o + k < n) a[o + k] = i; }); return a; }
export const room = (g: Genome, tier: number) => { const n = sockets(g, tier); return { all: n * 2 + 2, used: g.parts.reduce((a, p) => a + (p.loan ? 0 : p.size), 0) }; };
/** Puts every part squarely on sockets again after the body changed size. Order along the body is kept. False when a side is overfull. */
export function fits(g: Genome, tier: number) { const n = sockets(g, tier); return [-1, 1].every((d) => g.parts.filter((p) => p.side === d && !p.loan).reduce((a, p) => a + p.size, 0) <= n - spill(g, d, 0) - spill(g, d, 1)); }
export function settle(g: Genome, tier: number): Genome {
  const n = sockets(g, tier); for (const d of [-1, 1]) {
    const lo = spill(g, d, 0), row = g.parts.filter((p) => p.side === d && !p.loan).sort((a, b) => a.s - b.s), at = row.map((p) => startOf(p, n));
    for (let i = 0; i < row.length; i++) at[i] = max(at[i], i ? at[i - 1] + row[i - 1].size : lo); let end = n - spill(g, d, 1); for (let i = row.length - 1; i >= 0; i--) { at[i] = min(at[i], end - row[i].size); end = at[i]; }
    row.forEach((p, i) => { p.s = centre(n, max(0, at[i]), p.size); });
  } return g;
}
/** Why a part cannot go on that side, or ''. */
export const refuses = (k: PartKey, side: number) => PART[k].belly && side !== 1 ? `${PART[k].name} only work${PART[k].name.endsWith('s') ? '' : 's'} on the belly.` : PART[k].sides && !side ? 'Fins and flaps go along the back or the belly.' : '';
/** The nearest place on that side where a part of this size fits, or null. side 0: the nearer end. */
export function spotFor(g: Genome, tier: number, k: PartKey, size: number, s: number, side: -1 | 0 | 1): { s: number; side: -1 | 0 | 1 } | null {
  if (PART[k].frame && PART[k].frame !== g.shape) return null; /* round 162: an organ of one body frame */
  if (refuses(k, side)) return null; if (!side) { const e = s > 0.5 ? 1 : 0; if (g.parts.some((p) => !p.side && p.s === e)) return null; const t = cloneGenome(g); t.parts.push({ k, size, s: e, side: 0, rot: 0 }); return fits(t, tier) ? { s: e, side: 0 } : null; }
  const n = sockets(g, tier), t = taken(g, tier, side), want = (s - 0.09) / 0.82 * (n - 1) - (size - 1) / 2; let best = -1, bd = 1e9;
  for (let i = 0; i + size <= n; i++) { let ok = true; for (let j = 0; j < size; j++) if (t[i + j] >= 0) ok = false; if (ok && abs(i - want) < bd) { bd = abs(i - want); best = i; } }
  return best < 0 ? null : { s: centre(n, best, size), side };
}
/** Where a part from the cell goes on the first animal: along the body (0 tail, 1 head), and which side (round 33). */
const CELL_SPOT: Record<string, [number, -1 | 0 | 1]> = { venom: [0.5, -1], eye: [0.86, -1], cilia: [0.3, 1], flagellum: [0.1, -1], grasp: [1, 0], gut: [0.6, 1], gill: [0.55, 1], plate: [0.45, -1], feeler: [0.9, -1], spray: [0.1, 1], hairs: [0.7, -1], /* round 140: the wild organelles' organs (WILD_TO in wild.ts): with no spot here they all came back as DNA */ glow: [0.75, -1], slime: [0.35, 1], tentacle: [0.95, 1], muscle: [0.5, 0], /* round 161 */ quills: [0.4, -1], chamber: [0.3, -1], lure: [0.98, -1], siphon: [0.15, 1] };
export function addPart(g: Genome, tier: number, k: PartKey, size: number, s: number, side: -1 | 0 | 1) { const q = spotFor(g, tier, k, size, s, side); if (!q) return false; g.parts.push({ k, size, rot: 0, ...q }); if (!q.side && size > 1) settle(g, tier); return true; }

/**
 * How well a way of swimming works at each size. To something small, water is syrup: hairs and whips row in it and a fin does nothing.
 * To something big it is thin: hairs do nothing and a fin throws it backward. (Low and high Reynolds number.)
 */
const SYRUP = [1, 0.92, 0.74, 0.56, 0.44, 0.36, 0.3, 0.26], THIN = [0.4, 0.5, 0.72, 0.86, 0.95, 1, 1, 1];
export interface Stats { /** round 168: the synergies formed (families.ts SEA_SYNERGIES) */ syns?: Set<string>; /** round 162: constrictor coils, suction skirt, the families worn (families.ts), a dash's breath */ coil?: number; skirt?: number; fams?: Set<string>; puff?: number; speed: number; floor: number; turn: number; sight: number; smell: number; hp: number; heal: number; breathBack: number; gills: number; dash: number; bite: number; reach: number; food: number; plant: boolean; meat: boolean; hunts: boolean; spines: number; plates: number; slip: number; flinch: number; hide: number; shock: number; venom: number; drag: number; girth: number; kits: Set<KitKey>; stalk: boolean; feel: number; glow: number; enroll: number; helmet: number; ink: number; pouch: boolean; /** Weapons: how hard, and how often, as shares of the usual. */ arms: number; rate: number; /** What each wound already in an animal adds to the next blow, and how far blood is smelled. */ trail: number; scent: number; panic: number; valve: number; /** Eats plants and nothing else. */ graze: boolean; /** How much the body itself hurts what bites it. */ prick: number; /** What a mouth for everything costs: the share lost of every mouthful. */ split: number; /** Seconds between bites, as a share of the usual. */ snap: number }
export function stats(g: Genome, tier: number): Stats {
  const parts = live(g), kits = kitsOf(parts), pw = (k: PartKey, f: (p: Placed) => number = () => 1) => parts.reduce((a, p) => p.k === k ? a + powerOf(p) * f(p) * (p.on && PART[k].group === 'Senses' ? limbOf(p.on).sense /* Dec 25 2026: a sense held up on a limb reaches farther; on an eye stalk, twice as far */ : 1) : a, 0);
  const syrup = SYRUP[tier] ?? 0.26, thin = THIN[tier] ?? 1, rear = (p: Placed) => p.s < 0.34 ? 1 : 0.35, front = (p: Placed) => p.s > 0.5 ? 1 : 0.5;
  const flag = (pw('flagellum', rear) * 44 + pw('fluke', rear) * 120) * syrup / (pw('fluke') ? syrup : 1), cil = pw('cilia') * 24 * syrup, tail = pw('tail', rear) * 60 * thin, flap = pw('flaps') * 30 * thin, rib = pw('ribbon') * 16 * max(0.7, thin), bri = pw('bristle') * 15, oar = pw('paddle') * 68 * thin * thin, float = pw('chamber');
  const girth = g.first ? 1 : g.girth.reduce((a, v) => a + v, 0) / 5 * (0.5 + 0.5 * g.len);
  const drag = (float ? 0.5 : 1) * (pw('spine') * 0.011 + pw('plate') * 0.022 + pw('helmet') * 0.02 + (girth - 1) * 0.3 + (parts.length > 10 ? 0.003 * (parts.length - 10) : 0) + CROWD * max(0, parts.length - roomFor(tier)));
  const mouths = parts.filter((p) => PART[p.k].group === 'Mouths'), plant = mouths.some((p) => eats(p, 'plant')), meat = mouths.some((p) => eats(p, 'meat')), hunts = mouths.some((p) => biteOf(p)), graze = plant && !meat && !hunts, segs = g.segs ?? 0;
  // A gut for leaves and a gut for flesh are two guts. A line that began on both is used to it, and a long branched one makes up for some of it.
  const split = plant && meat ? max(0, (began(g).diet === 'both' ? 0.12 : 0.27) - 0.035 * pw('gut')) : 0, brawn = min(1.8, 1 + 0.11 * pw('muscle'));
  const out: Stats = {
    speed: (142 + 165 * (1 - Math.exp(-(flag + cil + tail + flap + rib + bri + oar + pw('leg') * 5) / 140))) * (g.plan === 'chord' ? 1.12 : 1) * clamp(1 - drag, 0.55, 1.15), floor: 110 * (1 - Math.exp(-(pw('leg') * 38 + pw('bristle') * 22) / 110)),
    turn: 2.6 + 1.9 * (1 - Math.exp(-(pw('cilia') * 0.26 * syrup + pw('flaps') * 0.5 * thin + pw('ribbon') * 0.34 + pw('paddle') * 0.55 * thin) / 1.5)) - (g.len - 1) * 1.3,
    sight: 300 + 660 * (1 - Math.exp(-(min(220, pw('spot', front) * 75) + pw('eye', front) * 215 + pw('lens', front) * 330 + pw('stalk', front) * 250 + pw('lenses', front) * 700) / 480)), smell: pw('feeler') ? min(2300, 1100 + 400 * pw('feeler')) : 0,
    hp: 6 + tier + (g.plan === 'lobo' ? 2 : 0) + Math.round((girth - 1) * 6 + segs * 0.4) + Math.round(pw('heart') * 1.7) + (graze ? 2 + floor(tier / 2) : 0), heal: min(0.5, pw('heart') * 0.07), gills: pw('gill'),
    breathBack: (0.16 + 0.17 * (1 - Math.exp(-pw('gill') * 0.28 - float * 0.34))) * (g.plan === 'moll' ? 1.4 : 1), dash: (2.05 + 0.9 * (1 - Math.exp(-pw('siphon') * 0.3)) + 0.35 * min(2, pw('fluke'))) * (g.plan === 'arrow' ? 1.25 : 1),
    bite: (g.plan === 'radio' ? 1.25 : 1) * brawn, arms: brawn * (graze ? 1.3 : 1), rate: kits.has('juggler') ? 1.25 : 1, trail: 0.07 * pw('nose'), scent: pw('nose') ? 1300 + 450 * pw('nose') : 0, panic: pw('adrenal'), valve: pw('valve'), graze, split, prick: g.first ? 0 : buildStats(g).reduce((a, x) => a + (x.spines ?? 0), 0), reach: g.plan === 'priap' ? 1.4 : 1, food: (1 + 0.45 * (1 - Math.exp(-pw('gut') * 0.22))) * (g.plan === 'bristle' ? 1.15 : 1),
    plant, meat, hunts,
    spines: pw('spine'), plates: pw('plate'), slip: min(0.45, 1 - pow(0.91, pw('slime'))), flinch: min(0.4, 1 - pow(0.92, pw('hairs'))), hide: max(0.5, 1 - 0.12 * pw('pigment')), shock: pw('shock') / 1.8, venom: pw('venom') / 1.8, drag, girth, kits,
    stalk: pw('stalk') > 0, feel: pw('lateral') ? min(1700, 650 + 330 * pw('lateral')) : 0, glow: pw('glow'), enroll: pw('enroll'), helmet: pw('helmet'), ink: pw('ink'), pouch: pw('pouch') > 0, snap: 1,
  };
  // What the forms of the parts add and take.
  const ADD = new Set<StatKey>(['hp', 'spines', 'plates', 'slip', 'flinch', 'venom', 'feel']), sum: Partial<Record<StatKey, number>> = {};
  for (const p of parts) { const x = formOf(p)?.x; if (x) for (const k of Object.keys(x) as StatKey[]) sum[k] = (sum[k] ?? 0) + x[k]! * POWER[p.size] / 1.8; }
  if (!g.first) for (const x of [shapeOf(g).x, ...buildStats(g)]) for (const k of Object.keys(x) as StatKey[]) sum[k] = (sum[k] ?? 0) + x[k]!;
  for (const k of Object.keys(sum) as StatKey[]) if (ADD.has(k)) out[k] = k === 'feel' ? max(out.feel, min(1700, sum.feel!)) : max(k === 'hp' ? 3 : 0, k === 'hp' ? Math.round(out.hp + sum.hp!) : out[k] + sum[k]!); else out[k] *= clamp(1 + sum[k]!, 0.7, 1.35);
  out.flinch = min(0.45, out.flinch); out.hide = max(0.5, out.hide); if (kits.has('drive')) out.speed *= 1.1; if (kits.has('picture')) out.sight *= 1.25; /* round 156 */ if (kits.has('beacon')) out.sight *= 1.33;
  /* round 162: the organs of one frame, and the families with their price (families.ts) */ if (pw('coil')) out.coil = pw('coil'); if (pw('skirt')) out.skirt = pw('skirt'); if (pw('melon')) { out.sight *= 1.25; out.feel = max(out.feel ?? 0, 600); } const fams = seaFams(parts.map((p) => p.k), g.shape); if (fams.size) out.fams = fams;
  if (fams.has('angler')) out.hide *= FAM.angler.seen; if (fams.has('bastion')) { out.speed *= FAM.bastion.slow; out.turn *= FAM.bastion.slow; } if (fams.has('bellows')) { out.dash *= FAM.bellows.dash; out.puff = FAM.bellows.puff; } if (fams.has('strangler')) out.speed *= FAM.strangler.slow;
  if (fams.has('limpet')) { out.speed *= FAM.limpet.slow; out.turn *= FAM.limpet.slow; } if (fams.has('sonar')) { out.sight *= FAM.sonar.sight; out.feel = max(out.feel ?? 0, FAM.sonar.feel); out.hide *= FAM.sonar.seen; }
  const sl = min(2, pw('sail')); if (sl) { out.speed *= 1 + 0.07 * sl; out.turn *= 1 - 0.1 * sl; }
  /* round 168: an organ inside with a part outside (families.ts SEA_SYNERGIES) */ const sy = g.first ? new Set<string>() : seaSyns(parts.map((p) => p.k)); if (sy.size) { out.syns = sy; if (sy.has('ambush')) out.bite *= SEA_SYN_K.ambush; if (sy.has('breather')) out.breathBack *= SEA_SYN_K.breather; if (sy.has('filtergut')) out.food *= SEA_SYN_K.filtergut; if (sy.has('fortress')) { out.hp += SEA_SYN_K.fortress; out.heal = min(0.6, out.heal + SEA_SYN_K.fortressHeal); } if (sy.has('panicjet')) out.dash *= SEA_SYN_K.panicjet; }
  return out;
}
/** Damage a second of every mouth, for the editor. */
export const biteRate = (g: Genome, tier: number, st = stats(g, tier)) => live(g).reduce((a, p) => { const b = biteOf(p); return b ? a + b[0] * POWER[p.size] / 1.8 / b[1] : a; }, 0) * st.bite / st.snap;

/** Seconds a hunter draws back before a strike, what a strike does, and how much more a spent hunter feels a bite. */
/** Jan 1 2027: what a hit that would have killed you from over half health leaves. */ export const SLIVER = 0.5;
/** Jan 2 2027: seconds of sea time before the warning hit can come again; a take-over after a death gives one at once (Sim.warnOk). Round 11 (the stand-in: find where the ease came from): the 90 s clock was the biggest single ease since 9fceb62d (bots 33 -> 39 of 48), a spare life every minute and a half for a line that eats back. Now once a life again; the last two lives keep theirs always. */ export const WARN_BACK = Infinity;
const COIL: Record<Difficulty, number> = { easy: 0.75, normal: 0.62, hard: 0.54 }, LOCK = 0.3, /** round 10: when a hunter with Better aim stops leading you; it strikes this long after */ AIM_LOCK = 0.5, /** round 10: how long an aimed leap takes to reach the strike point */ LEAP = 0.5, STRIKE = 3.8, OPEN = 1.6;

// ── Things in the water ──────────────────────────────────────────────────────

/** Remember contact in body coordinates, so a turn or a growth spurt carries the notch along. */
export interface Scar { s: number; side: -1 | 1; time: number }
export function scar(b: Body | Npc, x: number, y: number, time: number) {
  const a = b.spine;
  let best = Infinity, s = 0, side: -1 | 1 = 1;
  for (let i = 1; i < a.length; i++) {
    const p = a[i], dx = a[i - 1].x - p.x, dy = a[i - 1].y - p.y;
    const u = clamp(((x - p.x) * dx + (y - p.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    const d = (x - p.x - u * dx) ** 2 + (y - p.y - u * dy) ** 2;
    if (d >= best) continue;
    best = d; s = clamp(1 - (i - u) / (a.length - 1), 0.12, 0.88);
    side = ((y - p.y) * dx - (x - p.x) * dy) * b.roll < 0 ? -1 : 1;
  }
  const cuts = b.scars ??= [];
  const old = cuts.findIndex(q => q.side === side && abs(q.s - s) < 0.1);
  if (old >= 0) cuts.splice(old, 1);
  cuts.push({ s, side, time });
  if (cuts.length > 5) cuts.shift();
}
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
export interface Body { /** Dec 25 2026: what a gripping mouth on a limb holds, and for how long */ latch?: { n: Npc; p: Placed; /** the spine node it holds */ j: number; t: number; drip: number; /** how long it has held, and how hard its limb holds (limbOf) */ age: number; hold: number }; attackers?: WeakMap<Npc, number>; scars?: Scar[]; x: number; y: number; a: number; vx: number; vy: number; roll: number; len: number; g: Genome; st: Stats; hp: number; spine: V[]; phase: number; hurt: number; bite: number; cool: Record<number, number>; dashT: number; breath: number; charge: number; shockT: number; stun: number; poison: number; born: number; target?: V; alive: boolean;
  /** Mouthfuls on their way down: 0 at the mouth, 1 in the gut. big: how far each one swells the body. */
  gulps?: { k: number; big: number }[] }
export interface Npc { /** Round 156: until when it is caught in your silk thread. */ caught?: number; /** Round 155 (the stand-in: parts read by what they do): until when a guard polyp's sting shows on it, and when your sucker holds it. */ stung?: number; sucked?: number; /** Dec 26 2026: until when it is soft from a moult (slow, and bites go in) */ soft?: number; /** round 125: when this spent window's first meat was torn off it, and how many times */ tornW?: number; torn?: number; tornAt?: number; scars?: Scar[]; id: number; b: Beast; x: number; y: number; a: number; vx: number; vy: number; roll: number; len: number; hp: number; max: number; phase: number; state: 'calm' | 'flee' | 'hunt' | 'coil' | 'lunge' | 'tired'; t: number; hurt: number; stun: number; poison: number; bite: number; apex: boolean; tx: number; ty: number; peace: number; prey?: Npc; seen: number; frozen: boolean; slow: number;
  /** A shoal: the one it follows and its place beside that one. The one in front has none. kin: it belongs to a shoal. alarm: until when the whole shoal is in fright, and of what (nothing: of you). */
  /** The blind march (march.ts): its line, and the one whose tail it follows. */ line?: Line; chain?: Npc;
  lead?: Npc; ox?: number; oy?: number; kin?: boolean; /** Round 113: one of the first sea's first shoal (Sim.firstShoal) */ first?: boolean; feedingAt?: number; /** Surprised: until when it has not understood yet. */ late?: number; /** First bitten when it had not seen you: until when its death is a clean kill. */ clean?: number; brisk?: number; /** A hunter that has once run from you, and one that hunted you a sea ago. */ cowed?: boolean; was?: boolean; /** It came for blood: whose, and that it did. It swims with you. Seconds it fights for you. What it came to eat, and seconds it takes to leave. A brother. Blows in a row, and until when the next one counts. Last run over. */ nose?: Scent; came?: boolean; herd?: boolean; puppet?: number; after?: Npc; leave?: number; sib?: boolean; ramp?: number; rampT?: number; ranAt?: number; alarm?: number; from?: V;
  /** Seconds it is still gripped by your tentacles, and seconds a wound goes on bleeding. */
  held: number; bleed: number;
  /** Its own armor: what its kind has, or what its line has grown in answer to the player (wears). */
  hard: boolean; spiny: boolean; quick: boolean; /** round 16: a crushing hunter that a jet or pigment got away from once: it will not fall for it again (an ink sac still fools it) */ learned?: boolean; /** round 13: the crosshair an aimed leap locked on, until it passes it */ mark?: { x: number; y: number }; /** Jan 2 2027: until when a shelled one holds shut after turning a bite */ shut?: number; shutOk?: number; /** Jan 2 2027 (round 8): it carries the sea's Immunity answer */ immune?: boolean; /** until when it is seen shaking off a sting or shock */ shrug?: number; /** Jan 2 2027 (round 9): until when its thorns are seen bristling at you */ bristle?: number; /** Jan 2 2027 (round 10): a hunter that carries the sea's Better aim: it leads its lunge to where you are going */ aims?: boolean; /** where it will strike (set while it crouches) */ strike?: { x: number; y: number }; /** round 10: the speed of its aimed leap, while it leaps */ leap?: number; /** round 10: a hunter that carries Crushing jaws: its bite goes through your armour */ crush?: boolean; wears: { shell: boolean; thorn: boolean };
  /** Seconds left of the mark the sea's answer puts on it, when you are shown the answer (round 31). */
  marked?: number;
  /** A giant's fight: which move, how long is left of it, how many strikes are left in it, the pause before the next, and the warning light. */
  move: '' | 'wind' | 'rush' | 'suck' | 'under' | 'burst' | 'fade' | 'reach' | 'haul'; mt: number; left: number; rest: number; tell: number; cling: number;
  /** The body as a chain from snout to tail. w: how fast it is turning. d: the side a walker or drifter faces. */
  spine: V[]; w: number; d: 1 | -1; mx: number; my: number;
  /** A lost line of the player's, gone wild: its body. */
  g?: Genome }
export interface Food { id: number; kind: 'algae' | 'plankton' | 'mat' | 'meat' | 'part'; x: number; y: number; vx: number; vy: number; r: number; val: number; a: number; spin: number; life: number; beast?: string; slice?: number; part?: PartKey; left?: number; bad?: boolean; /** round 125: DNA it pays on top, when you eat it (the first-sea giant's torn meat) */ rich?: number }
export interface Cloud { x: number; y: number; r: number; t: number; ink?: boolean }
export type Ev =
  | { k: 'runs'; b: Beast; was: boolean } | { k: 'firstcatch'; x: number; y: number; pieces: number } | { k: 'eat'; x: number; y: number; food: Food['kind']; val: number; row: number; /** round 71: what the bite added to "Eaten in this sea", the number the screen floats */ grew?: number; /** round 127: the animal the meat came from, and bad algae */ beast?: string; bad?: boolean } | { k: 'bite'; x: number; y: number; n: number; by: 'you' | 'other' | 'arm' | 'hold'; clink?: boolean; blood: string; /** round 155: your mouth that bit, and which way */ mouth?: PartKey; a?: number }
  | { k: 'glance'; x: number; y: number; a: number } | { k: 'shrug'; x: number; y: number } | { k: 'bristle'; x: number; y: number } | { k: 'crunch'; x: number; y: number } | { k: 'split'; x: number; y: number; a: number } | { k: 'pay'; kind: 'fold' | 'cramp' | 'digest' | 'ink' | 'overshoot'; x: number; y: number; a: number } | { k: 'syn'; key: string; x: number; y: number } | { k: 'bout'; on: 'come' | 'won' | 'fled'; name: string; x: number; y: number } | { k: 'kill'; x: number; y: number; b: Beast; len: number; a: number; mine: boolean; apex: boolean } | { k: 'part'; part: PartKey; x: number; y: number; lost?: PartKey; from?: string } | { k: 'log'; b: Beast; gift?: PartKey; /** round 127: where it was killed, and the DNA its first kill paid */ x?: number; y?: number; dna?: number }
  | { k: 'hurt'; x: number; y: number; n: number; /** Jan 2 2027: the bite's whole strength when the warning hit (SLIVER) took less; the badge shows this */ full?: number; by: string; /** round 127: the animal that did it */ b?: string; g?: Genome; sib?: boolean } | { k: 'block'; x: number; y: number; why: string; /** round 155: where the bite landed, and whether hard parts took it */ at?: { x: number; y: number }; hard?: boolean } | { k: 'dash' } | { k: 'coil'; b: Beast } | { k: 'dodge'; x: number; y: number } | { k: 'shock'; x: number; y: number; r: number } | { k: 'die'; by: string; lost: number; swap: boolean }
  | { k: 'grow'; tier: number } | { k: 'crown'; left: number } | { k: 'call' } | { k: 'mate' } | { k: 'alarm'; b: Beast } | TerrorEv | { k: 'lost'; x: number; y: number; left: number } | { k: 'event'; what: Happening; x?: number; y?: number; name?: string } | { k: 'shore' } | { k: 'end'; last: boolean } | { k: 'ice'; on: 'wave' | 'calm'; n: number }
  | { k: 'fork' } | { k: 'answer'; up?: AnswerKey; down?: AnswerKey } | { k: 'answered'; key: AnswerKey; at: { x: number; y: number }[] } | { k: 'giant'; b: Beast } | { k: 'note'; x: number; y: number; t: string } | { k: 'lurk'; what: LurkK; on: 'warn' | 'hit' | 'miss' | 'free' | 'bitten'; x: number; y: number } | { k: 'burst'; x: number; y: number }
  | { k: 'arm'; part: PartKey; x: number; y: number; a: number; r: number; to?: V[]; f?: number; end?: boolean; /** round 87: fired by another animal, not you */ npc?: boolean } | { k: 'bond'; m: MutKey; x: number; y: number; r: number; color: string } | { k: 'scent'; x: number; y: number; big: number } | { k: 'rush' } | { k: 'trample'; x: number; y: number } | { k: 'herd'; n: number } | { k: 'ping'; x: number; y: number; a: number; near: number } | { k: 'pong'; x: number; y: number } | { k: 'feast'; x: number; y: number; dna: number } | { k: 'loan'; part: PartKey } | { k: 'help'; x: number; y: number } | { k: 'again' } | { k: 'sib'; left: number }
  | { k: 'sliver'; x: number; y: number; by: string } | { k: 'draft' } | { k: 'shed' } | { k: 'dusk'; on: 'come' | 'giant' | 'open' } /* round 149 */ | { k: 'mut'; m: MutKey; pair?: PairKey } | { k: 'feat'; f: FeatKey } | { k: 'egg'; n: number } | { k: 'extinct'; by: string } | { k: 'relict'; name: string; dead?: boolean } | { k: 'tail' } | { k: 'nofood'; x: number; y: number; plant: boolean; what?: string };
export type Happening = 'carcass' | 'slide' | 'bloom' | 'school' /* Dec 26 2026 */ | 'moult';
export interface Snap { tier: number; gen: number; g: Genome }
export type Difficulty = 'easy' | 'normal' | 'hard';
/** use: the buttons with weapons on them that are down. */
export interface Input { dx: number; dy: number; dash: boolean; shock: boolean; use?: Slot[] }
export interface Save { v: 2; marks?: SeaMark[]; sexAt?: number; crown?: number; g: Genome; tier: number; growth: number; dna: number; banked: number; gen: number; parts: PartKey[]; log: Record<string, number>; hist: Snap[]; diff: Difficulty; time: number; plant: number; meat: number; kills: number; deaths: number; done: boolean; sites?: number[]; giant?: string; answers?: Partial<Record<AnswerKey, number>>; press?: Partial<Record<AnswerKey, number>>; fork?: Way[]; run?: Run; /** What lives inside the line's cells since the deep past: mitochondria, a chloroplast, a spirochete. */ inner?: Guest[] }
export interface Way { site: number; giant: string; cond?: CondKey; /** round 152: the route map's stop this way is */ node?: number }

const DIFF = { easy: { hurt: 0.5, speed: 0.88, lose: 0 }, normal: { hurt: 1.5, speed: 1.04, lose: 0.5 }, hard: { hurt: 2, speed: 1.12, lose: 1 } } as const;
let ids = 1;
export const SEGS = 9;
/** The share each living young adds to the DNA you take in. */
export const YOUNG = 0.05;
const HIT = 0.4, MISS = 4;
/** How far a giant cephalopod's arms go. */
export const ARMS = 620;
/** How far each joint of an animal bends: worms and fish a lot, radiodonts some, shells hardly. */
const BENDY = new Set(['Arrow worm kin', 'Bristle worm', 'Mud worm', 'Our side of the family']), SOME = new Set(['Radiodont', 'Opabiniid', 'Lobopodian', 'Mollusc kin', 'Garden animal']);
export const flex = (b: Beast) => b.hard ? 0.07 : BENDY.has(KIN[b.id]?.name) ? 0.26 : SOME.has(KIN[b.id]?.name) ? 0.17 : 0.11;

export class Sim {
  /** Round 141: the moves of the organs a cell run carries in (lantern, slime glands, tentacles, sclerite plate, striking muscle): organs.ts */
  organs: Organs = newOrgans();
  /** Round 142: the floor's hunters near you (lurk.ts): a snapstalk and an Ottoia worm */ lurkers: Lurker[] = [];
  /** Round 84 (R82a: by the fourth sea the body is full and 1,630 DNA has nothing left to buy): a growth spurt turns DNA into this sea's growth,
   *  30% of it, toward the next sea. It costs 300 + 150 a sea, half as much again for each one already bought in this sea, to the nearest 50. */
  spurts = 0; spurtTier = -1; /** round 137: until when the sea keeps its hunters off a young that took over */ clearTo = -1; /** Jan 2 2027: from when a hit that would kill you from over half health leaves SLIVER instead (WARN_BACK) */ warnOk = 0; /** round 137: when spines last said where they cut */ prickAt?: number; /** Jan 2 2027: when a bite last glanced off a shell, for its word */ glanceAt?: number; aimAt?: number; crushAt?: number; /** round 13: when each counter's line was last said */ payAt: Record<string, number> = {}; /** round 14: counted, for the bot runs' funnel: crushing lunges that reached you, with the counter worn and without; and crushing hunters that saw you */ crushLand = { worn: 0, bare: 0 }; crushTry = 0; /** round 13: you wear one of these parts */ wears(ks: PartKey[]) { return live(this.me.g).some((q) => ks.includes(q.k)); } /** round 12: when a shell was last split */ splitAt?: number; shrugAt?: number;
  spurtCost() { if (this.spurtTier !== this.tier) { this.spurtTier = this.tier; this.spurts = 0; } return Math.round((300 + 150 * this.tier) * 1.5 ** this.spurts / 50) * 50; }
  spurt() { const c = this.spurtCost(); if (this.dna < c || this.fork || this.deadT > 0) return false; this.dna -= c; this.banked = Math.min(this.banked, this.dna); this.spurts++; this.growth = Math.min(this.need, this.growth + this.need * 0.3); this.evs.push({ k: 'note', x: this.me.x, y: this.me.y - 50, t: 'growth spurt' }); return true; }
  /** Round 156: your silk thread (points with the time each was laid) and the threat crest's wait. */ thread: { x: number; y: number; t: number }[] = []; threadT = 0; crestT = 0;
  tier = 0; growth = 0; dna = 0; banked = 0; gen = 1; time = 0; noFoodAt = -9; crossT = 0; /** round 122: the first sea's giant has wound up or struck at you; and when the full sea began waiting for that */ giantMet = false; giantWait = -1; /** round 124: the first sea's giant has lunged at you, within 700 */ giantStruck = false; /** round 125: it has been spent after striking at you (its bite window open) */ giantSpent = false; /** round 126: since when the first-sea giant has been spent, this time (-1: it is not) */ giantTiredT = -1; /** round 124: your health at the last step, to see the giant's bite */ giantHp = -1; /** round 124: when the waiting giant last came round in the dark */ giantRound = -9; plant = 0; meat = 0; kills = 0; deaths = 0;
  /** Round 36: how this sea was lived (bites taken, seconds on the floor and in open water, food of each kind), and the mark it left. */
  lifeIn = { bit: 0, floor: 0, open: 0, plant: 0, meat: 0 }; mark: { what: string; /** round 85: the sea changed nothing */ same?: boolean; why: string; before: Genome; lines: string[]; changes: Change[]; sea: string; tier: number } | null = null; /** Round 38: what each sea selected, kept for the row of ancestors at the end of the Cambrian. */ marks: SeaMark[] = []; /** Round 38: the DNA the line had when it became sexual (back from the cell's first fusion); -1 if it never went. The mate question waits for 60 more. */ sexAt = -1; done = false; diff: Difficulty = 'normal';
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
  t = { stack: 0, lust: 0, rage: 0, toxin: 0, chain: 0, meal: 0, still: 0, calm: 0, spark: 0, bites: 0, wounded: false, sea: 0, alone: 0, adren: 0, molt: 0, nurse: 0, bud: 0, blow: 0, loan: 0, alarm: 0, ping: 0 };
  get T(): Tier {
    const t = SITES[this.tier][this.sites[this.tier] ?? 0] ?? TIERS[this.tier]; if (!this.run) return t; const id = this.tier + t.key + this.cond; if (this.sea && this.seaOf === id) return this.sea;
    const w = t.water, c = this.cond, more = c === 'feast' ? 3 : c === 'hunted' ? 4 : c === 'mating' ? 2 : 0; this.seaOf = id;
    /* Dec 25 2026 (Collins: "way harder and more punishing, it feels impossible to die"): on Fair and up the Quiet Garden is not quiet; small arrow worms, the giant's kind, hunt in it too. Gentle keeps it empty. */
    const hunters = this.tier === 0 && !t.hunters.length && this.run.level > 0 ? ['protohertzina'] : t.hunters;
    return this.sea = { ...t, hunters, murk: c === 'night' ? min(0.75, t.murk + 0.35) : t.murk, water: { ...w, hunters: (w.hunters ?? 0) + more, ...(c === 'feast' ? { algae: (w.algae ?? 1) * 2, plankton: (w.plankton ?? 1) * 2 } : {}), ...(c === 'lean' ? { algae: (w.algae ?? 1) * 0.5, plankton: (w.plankton ?? 1) * 0.5 } : {}), ...(c === 'glass' ? { notice: (w.notice ?? 1) * 1.25 } : {}), ...(c === 'thin' ? { breath: (w.breath ?? 1) * 0.5 } : {}), ...(c === 'storm' ? { tide: max(w.tide ?? 0, 95) } : {}) } };
  }
  get cond(): CondKey { return this.run?.conds[this.tier] ?? 'calm'; }
  m(k: MutKey) { return this.mu.has(k); }
  get look(): ReadonlySet<string> { return this.mu; }
  pair(k: PairKey) { return this.pa.has(k); }
  get pairs() { return PAIRS.filter((p) => this.pa.has(p.key)); }
  private tally() { this.mu = new Set(this.run?.muts ?? []); this.pa = new Set(PAIRS.filter((p) => p.of.every((k) => this.mu.has(k))).map((p) => p.key)); }
  /** How hard the sea is: the three settings of the endless game, or the step of the ladder. */
  /** Seconds a hunter draws back before it strikes: less of a warning higher up the ladder. */
  get coil() { const r = this.run; return r ? r.level === 0 ? COIL.easy : r.level >= 6 ? 0.36 : r.level >= 5 ? 0.42 : r.level >= 2 ? 0.46 : COIL.normal : COIL[this.diff]; }
  /** How hard a giant hits. Their fights are long and fair, so their blows grow more slowly than the hunters' do. */
  get weight() { const r = this.run; return r ? r.level === 0 ? DIFF.easy.hurt : (r.level >= 5 ? 1.9 : 1.5) * (0.95 + 0.14 * this.tier) : DIFF[this.diff].hurt * 0.88; }
  /** Round 43, the ladder (LADDER in run.ts), five Hard rungs: Hard 1 hunters faster (1.2) with less warning (0.46 s); Hard 3 bites 15% deeper and dying costs all unbanked DNA; Hard 4 bites 30% deeper, giants' blows 1.9, 0.42 s of warning; Hard 5 bites 40% deeper, hunters faster still (1.3), 0.36 s. Measured by the careful bot in tests/runs.test.ts. */
  /** Round 158: the ladder's rung, then the heat modifiers on (src/heat.ts SEA_HEAT): deep bites, swift hunters. */
  get D(): { hurt: number; speed: number; lose: number } { const d = this.D0, h = this.run?.heat; return h?.length ? { ...d, hurt: d.hurt * (h.includes('deep') ? 1.25 : 1) * (h.includes('m:iron') ? 0.8 : 1), speed: d.speed * (h.includes('swift') ? 1.15 : 1) * (h.includes('m:rich') ? 1.15 : 1) /* round 165: run modifiers (heat.ts MODS) */ } : d; }
  get D0(): { hurt: number; speed: number; lose: number } { const r = this.run; if (!r) return this.diff === 'easy' ? DIFF.easy : { ...DIFF[this.diff], hurt: DIFF[this.diff].hurt * (1 + 0.2 * this.tier) }; /* Dec 25 2026, Collins: "it should be way harder and more punishing, it feels impossible to die now" (Fair, 24 runs: the careless bot won half, no line ended in seas 1 or 2): the early seas bite harder (0.95 became 2.4 before the per-sea rise) and a death on Fair costs three quarters of the DNA not passed on (was half) */ return r.level === 0 ? DIFF.easy : { hurt: 1.75 * (r.level >= 6 ? 1.4 : r.level >= 5 ? 1.3 : r.level >= 4 ? 1.15 : 1) * (2.4 + 1.4 * this.tier), speed: r.level >= 6 ? 1.3 : r.level >= 2 ? 1.2 : 1.04, lose: r.level >= 4 ? 1 : 0.75 }; }
  /** Round 33: the cell's organelles become the animal's organs where one matches (CELL_TO), the rest come back as DNA, and every cell that
   *  stayed together is one more body segment. Worked out first, so the card can say it; takeCell then does it. */
  fromCell(has: string[], cells: number, to: Partial<Record<string, string>>, grow: string[] = [] /* round 158: the cell's shape, as body changes (src/heat.ts CARRY) */) {
    const t = this.tier, g = keepWidth(applyMoves(oval(cloneGenome(this.me.g), t), grow)), placed: [string, PartKey][] = [], refund: [string, number, string][] = []; /* the real first animal's own parts, then the cell's */
    for (const k of has) { const p = to[k] as PartKey | undefined, at = p && CELL_SPOT[p]; if (p && at && PART[p] && !g.parts.some((q) => q.k === p) && ([[at[0], at[1]], [at[0], (at[1] === -1 ? 1 : -1) as -1 | 1], [0.5, -1], [0.5, 1]] as [number, -1 | 0 | 1][]).some(([s, side]) => addPart(g, t, p, 1, s, side))) placed.push([k, p]); else refund.push([k, 30, !p ? 'it has no organ to become' : g.parts.some((q) => q.k === p) ? `your animal already has ${PART[p].name.toLowerCase()}` : `no room on your animal for ${PART[p].name.toLowerCase()}`]); }
    const extra = Math.max(0, Math.min(cells - 1, segCap(t) - (g.segs ?? 0))); if (extra) { g.segs = (g.segs ?? 0) + extra; g.len += 0.06 * extra; }
    return { g, placed, refund, extra };
  }
  /** Round 55: you brought down the Stentor: the first animal starts bigger, and the crown goes with it (see go()). */
  stentor() { this.crown = 2; this.growth = max(this.growth, this.need * 0.35); }
  /** Round 55: one sea of the crown: the hunters run from you for the first 30 s, and you start it a little grown. Called as your first animal is born and at each new sea. */
  wearCrown() { if (this.crown <= 0) return; this.growth = max(this.growth, this.need * 0.25); this.crownWait = true; }
  /** The crown waits for the first hunter of the sea: a sea with none (The Quiet Garden) does not use it up. */
  crownWait = false;
  crownSee() { if (!this.crownWait || this.crown <= 0) return; if (!this.npcs.some((n) => n.b.hunts && !n.apex && !n.g)) return; this.crownWait = false; this.crown--; this.dread = this.crownT = 30; this.evs.push({ k: 'crown', left: this.crown }); }
  /** Round 58: the first animal is a different one (the road the cell took into the Cambrian): born again here, as that start. */
  bornAs(id: string) { const g = newGenome(id), m = this.me; this.me = this.body(g, m.x, m.y, this.size()); for (const p of live(g)) this.parts.add(p.k); const h = this.hist[this.hist.length - 1]; if (h && h.gen === 1) h.g = cloneGenome(g); }
  takeCell(h: ReturnType<Sim['fromCell']>) { for (const [, k] of h.placed) this.parts.add(k); this.dna += h.refund.reduce((a, [, n]) => a + n, 0); this.banked = this.dna; const m = this.me; this.me = this.body(cloneGenome(oval(h.g, this.tier)), m.x, m.y, this.size()); }
  /** Food needed to outgrow this sea. */
  get need() { return NEED[this.tier] * (this.run ? PACE[this.tier] * (this.m('hurry') ? 0.8 : 1) * (this.cond === 'thin' ? 0.75 : 1) : 1); }
  get memory() { return MEMORY + (this.m('junk') ? 8 : 0); }
  get eggRoom() { return (this.run?.level === 0 ? 5 : (this.run?.level ?? 0) >= 6 ? 2 : 3) + (this.m('eggs') ? 1 : 0) + (this.m('cuckoo') ? 1 : 0) + (this.me?.st.pouch ? 1 : 0); }
  /** Nothing notices a body that lies still long enough. */
  get hidden() { return this.t.still > 1.2; }
  /** What a body of this line can do: its parts, and what the line has become. */
  stat(g: Genome): Stats {
    const s0 = this.stat0(g), s = legacyStats(this.run?.frost ? { ...s0, hp: s0.hp * 1.15 } : s0, this.run?.legacy) /* round 161 */, i = this.inner, mito = i.filter((x) => x === 'mito').length; if (!i?.length) return s;
    return { ...s, speed: s.speed * (1 + 0.04 * mito) * (i.includes('spiro') ? 1.05 : 1), breathBack: s.breathBack * (1 + 0.1 * mito), turn: s.turn * (i.includes('spiro') ? 1.15 : 1), heal: s.heal * (i.includes('chloro') ? 1.3 : 1), food: s.food * (i.includes('chloro') ? 1.1 : 1) };
  }
  private stat0(g: Genome): Stats {
    if (!this.run) return stats(g, this.tier ?? 0); const m = (k: MutKey) => this.mu.has(k); let up = g;
    if (m('twin')) { up = cloneGenome(g); if (up.first) return this.mutate(stats(g, this.tier), g); up.parts.forEach((p) => { p.size = min(4, p.size + 1); }); } return this.mutate(stats(up, this.tier), up);
  }
  private mutate(s: Stats, g: Genome): Stats {
    const m = (k: MutKey) => this.mu.has(k); let hp = s.hp, sp = 1, bite = 1;
    if (m('giant')) { hp += 3; bite *= 1.15; s.turn *= 0.75; s.hide *= 1.2; } if (m('dwarf')) { sp *= 1.18; s.turn *= 1.35; hp *= 0.75; } if (m('jaw')) { bite *= 1.6; hp *= 0.75; } if (m('thick')) sp *= 0.9; if (m('hot')) { sp *= 1.2; s.breathBack *= 1.35; }
    if (m('snap')) { s.snap *= 0.69; s.reach *= 0.9; } if (m('reach')) { s.reach *= 1.5; s.snap *= 1.15; } if (m('wind')) s.breathBack *= 0.8; if (m('still')) sp *= 0.93; if (m('dirty')) bite *= 0.85; if (m('carrion')) bite *= 0.88; if (m('current')) sp *= 0.93; if (m('static')) sp *= 0.93; if (m('fat')) sp *= 0.92;
    if (m('spite')) s.slip = s.flinch = 0; if (m('warn')) s.hide *= 1.15; if (m('ghost')) { s.hide *= 0.67; hp *= 0.75; } for (const [k, n] of [['pack', 2], ['clutch', 1], ['cornered', 1], ['tail', 1], ['ink', 1], ['hurry', 2]] as const) if (m(k)) hp -= n;
    if (m('float')) { sp /= clamp(1 - max(0, s.drag), 0.55, 1); s.turn *= 1.4; } if (m('echo')) { s.sight *= 1.45; s.feel = max(s.feel, 900); if (!this.pa.has('watcher')) s.hide *= 1.1; } if (this.pa.has('watcher')) s.hide *= 0.85; if (m('slow')) { hp += 5; sp *= 0.88; s.heal = max(s.heal, 0.07); }
    if (m('glue')) bite *= 0.92; if (m('stone')) sp *= 0.97; if (m('mimic')) sp *= 0.94; if (m('segs')) s.turn *= 0.9; if (m('adren')) s.breathBack *= 0.9; if (m('swallow')) bite *= 0.92; if (m('molt')) sp *= 0.94; if (m('trophy')) { const n = this.run!.n.trophy ?? 0; hp += n * 2; bite *= 1 + 0.06 * n; } for (const [k, n] of [['float', 1], ['scar', 1], ['split', 2], ['trophy', 1]] as const) if (m(k)) hp -= n;
    if (m('echoes')) bite *= 0.9; if (m('crush')) { s.arms *= 1.45; s.rate *= 0.8; } if (m('dynamo')) s.breathBack *= 0.92; if (m('overgrow')) { const k = 1 + 0.05 * (g.segs ?? 0); bite *= k; s.arms *= k; hp *= k; sp *= 1 + (k - 1) / 2; s.turn *= 0.92; } if (m('reflex')) hp -= 1; if (m('choir')) hp -= 2; if (m('fused')) { const n = this.run!.n.fused ?? 0; hp += 2 * n; sp *= 1 - 0.03 * n; }
    if (m('klepto')) bite *= 0.92; if (m('puppet')) bite *= 0.9; if (m('alarm')) s.hide *= 1.1; if (m('herd')) s.sight *= 0.92; if (m('eggs')) hp += 0.5 * this.run!.eggs * bondOf('eggs', g); hp += this.run!.n.grown ?? 0;
    const b = bondStats(this.mu, g); hp += b.hp ?? 0; sp *= 1 + (b.speed ?? 0); bite *= 1 + (b.bite ?? 0); s.arms *= 1 + (b.arms ?? 0); s.rate *= 1 + (b.rate ?? 0); s.turn *= 1 + (b.turn ?? 0); s.breathBack *= 1 + (b.breathBack ?? 0); s.food *= 1 + (b.food ?? 0); s.dash *= 1 + (b.dash ?? 0); s.heal += b.heal ?? 0;
    /* round 152: the route map's events */ const ek = this.run?.evK; if (ek) { hp *= ek.hp; sp *= ek.sp; } if (this.cond === 'warm') sp *= 1.12; if (this.cond === 'glass') s.sight *= 1.5; if (this.cond === 'cold') sp *= 0.88; if (this.cond === 'night') s.sight = max(300, s.sight * 0.67); s.hp = max(3, Math.round(hp)); s.speed *= sp; s.floor *= sp; s.bite *= bite; return s;
  }
  /** How well a mutation and the body go together (arms.ts): 0 to 4. */
  bond(k: MutKey) { if (this.bonds.g !== this.me.g || this.bonds.n !== this.me.g.parts.length) this.bonds = { g: this.me.g, n: this.me.g.parts.length, q: {} }; return this.m(k) ? this.bonds.q[k] ??= bondOf(k, this.me.g) : 0; }
  private bonds: { g?: Genome; n: number; q: Partial<Record<MutKey, number>> } = { n: 0, q: {} };
  /** The numbers of your body again, after something about it changed. */
  refresh() { const me = this.me; me.st = this.stat(me.g); me.hp = min(me.hp, max(me.st.hp, me.hp)); }
  // ── What the page adds to it ──────────────────────────────────────────────
  /** True while a person plays: then the weapons they put on buttons wait for the button. Bots let everything fire by itself. */
  hands = false; use: ReadonlySet<Slot> = new Set(); aim: number | null = null; dashed = false;
  /** Parts nothing drops yet (they come in batches, run.ts). */
  shut: ReadonlySet<PartKey> = new Set();
  /** A part that cannot be found here: shut in this run, or not yet evolved in this sea's age. */
  closed(p: PartKey) { return this.shut.has(p) || PART_AGE[p][0] > ageOf(this.T); }
  /** What was done since the page last looked, toward everything that can be opened. */
  did: Partial<Record<DeedKey, number>> = {};
  tell(k: DeedKey, n = 1) { this.did[k] = BEST.has(k) ? max(this.did[k] ?? 0, n) : (this.did[k] ?? 0) + n; }
  shots: Shot[] = []; mines: Mine[] = []; scents: Scent[] = []; later: { t: number; go: () => void }[] = []; lastScent = -99;
  /** Seconds for which every ordinary hunter keeps away: it has seen what you did to the giant. */
  dread = 0; /** Round 55: the Stentor's crown, won in the cell stage: how many seas with hunters are left in which they run from you at first, and the seconds left of it in this one. */ crown = 0; crownT = 0;
  /** A grazer's anger: how full it is (1: the next dash is a stampede), and how long the stampede still lasts. */
  ire = 0; rush = 0;
  get followers() { return this.npcs.filter((n) => n.herd && n.hp > 0); }
  /** What the next blow is worth: a charge or a dodge saved up, spent by the first that lands. */
  blow() { const k = this.t.blow || 1; this.t.blow = 0; return k; }
  /** How much harder you hit because of the state you are in. */
  get heat() { const me = this.me, low = clamp(1 - me.hp / (me.st.hp * 0.5), 0, 1); return (1 + 0.16 * me.st.panic * low) * (this.m('cornered') && (me.hp < me.st.hp / 3 || this.t.rage > 0) ? 2 : 1) * (this.m('blood') && this.t.stack ? 1 + 0.08 * this.t.stack : 1); }
  has(k: AnswerKey) { return this.answers[k] ?? 0; }
  /** The sea's newest answer, still to be shown in the water, and the sea it was last shown in (once a sea at most). Round 31. */
  owedAnswer: AnswerKey | null = null; shownAnswer = -1;
  push(k: AnswerKey, n = 1) { this.press[k] = (this.press[k] ?? 0) + n; }
  /** Rescaling after growing: what is still to be shrunk (1 = nothing). */
  inner: Guest[] = []; /** The end of the Ordovician: the ice comes in waves, and after each a crack opens to leave by. */ ice: { wave: number; t: number; calm: boolean; spawn: number; lid: number; floor: number } | null = null; zoomLeft = 1; anoxia = FLOOR + 400; /** What presses down from above in the last seas (the ice, or the open air): nothing can breathe over this line. */ lid = TOP - 400; unseen = false; slide: { t: number; top: number } | null = null; nextEvent = 45; moultT = 30; deadT = 0; shore = false; spawnT = 0; foodT = 0; quiet = 0;

  constructor(g: Genome, diff: Difficulty, site = 0, run: Run | null = null) {
    this.sites = [site]; this.diff = diff; this.run = run; this.tally(); this.me = this.body(g, 0, 300, 100);
    for (const k of [...BASIC, ...live(g).map((p) => p.k)]) this.parts.add(k);
    this.hist.push({ tier: 0, gen: 1, g: cloneGenome(g) });
    this.populate(true);
    // Something to bite, and something to graze, within sight of a body that has no eyes yet.
    for (let i = 0; i < 5; i++) this.spawn('saccorhytus', 170 + i * 45, 210 + (i % 3) * 80);
    for (let i = 0; i < 4; i++) this.addFood('algae', 120 + i * 34, 400 + (i % 2) * 30);
    // Hard 2 (round 43): the hunters have already learned to aim, and that answer never fades below its second level.
    if (run && run.level >= 3) this.answers.aim = 2;
    this.deal();
  }
  static load(old: Save): Sim {
    const s = upgrade(old); if (s.run) ladderRun(s.run);
    const m = new Sim(s.g, s.diff);
    Object.assign(m, { run: s.run ?? null, tier: s.tier, growth: s.growth, dna: s.dna, banked: s.banked, gen: s.gen, log: s.log, hist: s.hist, time: s.time, plant: s.plant, meat: s.meat, kills: s.kills, deaths: s.deaths, done: s.done && s.tier >= LAST, sites: s.sites ?? [], answers: s.answers ?? {}, press: s.press ?? {}, inner: s.inner ?? [], marks: s.marks ?? [], sexAt: s.sexAt ?? -1, crown: s.crown ?? 0 }); m.giant = s.giant ?? m.T.giants[0]; m.tally(); m.called = s.gen > 1; s.g = bare(s.g); if (!s.g.first) for (let i = 0; i < 14 && !fits(s.g, m.tier); i++) s.g.more = (s.g.more ?? 0) + 1;
    m.parts = new Set(s.parts); m.me = m.body(s.g, 0, 300, m.size()); m.npcs = []; m.food = []; m.populate(true); m.shore = !m.done && m.growth >= m.need && (m.tier === SHORE || m.tier === LAST);
    if (s.fork) { m.fork = s.fork; m.evs.push({ k: 'fork' }); } if (m.run?.draft) m.evs.push({ k: 'draft' }); else m.deal(); return m;
  }
  save(): Save { return { v: 2, g: bare(this.me.g), tier: this.tier, growth: this.growth, dna: this.dna, banked: this.banked, gen: this.gen, parts: [...this.parts], log: this.log, hist: this.hist, diff: this.diff, time: this.time, plant: this.plant, meat: this.meat, kills: this.kills, deaths: this.deaths, done: this.done, sites: this.sites, giant: this.giant, answers: this.answers, press: this.press, ...(this.fork ? { fork: this.fork } : {}), ...(this.run ? { run: this.run } : {}), ...(this.inner.length ? { inner: this.inner } : {}), ...(this.marks.length ? { marks: this.marks } : {}), ...(this.sexAt >= 0 ? { sexAt: this.sexAt } : {}), ...(this.crown ? { crown: this.crown } : {}) }; }

  /** How hard things bite at this step. It stops climbing so steeply once the Cambrian is over. */
  get might() { return min(7, this.tier) + max(0, this.tier - 7) * 0.35; }
  get bulk() { return (this.m('giant') ? 1.2 : 1) * (this.m('dwarf') ? 0.8 : 1); }
  size() { return (100 + 50 * clamp(this.growth / this.need, 0, 1)) * this.bulk; }
  /** How big you look to a hunter. A long body counts for a little. */
  heft() { return this.size() * pow(max(0.7, this.me.g.len - 0.06 * (this.me.g.segs ?? 0)), 0.4); }
  /** An ordinary hunter lets alone what is as big as itself, and runs from what is clearly bigger and can bite. Giants and lost lines fear nothing. */
  harmless(n: Npc) { return !n.apex && !n.g && (this.dread > 0 || !!n.puppet || !!n.after || this.heft() >= n.len * EVEN); }
  outgrown(n: Npc) { return !n.apex && !n.g && this.me.st.hunts && this.heft() >= n.len * RUNS; }
  fears(n: Npc) { return !n.apex && !n.g && (this.dread > 0 || this.rush > 0 || this.outgrown(n)); }
  /** The animal's real length now, in centimetres. */
  cm() { const t = TIERS[this.tier].cm, n = TIERS[this.tier + 1]?.cm ?? 150; return t * pow(n / t, clamp(this.growth / this.need, 0, 1)) * this.bulk; }
  body(g: Genome, x: number, y: number, len: number): Body {
    const st = this.stat(g);
    return { x, y, a: 0, vx: 0, vy: 0, roll: 1, len: len * g.len, g, st, hp: st.hp, spine: Array.from({ length: NODES }, (_, i) => ({ x: x - i * len * g.len / (NODES - 1), y })), phase: rnd(0, 6), hurt: 0, bite: 0, cool: {}, dashT: 0, breath: 1, charge: 1, shockT: 0, stun: 0, poison: 0, born: this.time ?? 0, alive: true };
  }
  /** Where a point of a body is in the water, and which way its skin faces there. */
  /** Dec 25 2026: where a part is and which way it points, its turn counted; a part held by a limb is at the limb's tip. */
  face(c: Body, p: Placed, out = 1): V & { dir: number } {
    const L = p.on ?? p, at = this.at(c, L.s, L.side, p.on ? 1 : out), sg = sign(c.roll || 1), r = L.rot || 0;
    const dir = !L.side ? (L.s > 0.5 ? at.a + sg * r : at.a + PI - sg * r) : at.a + L.side * sg * faceOf(L);
    if (!p.on) return { x: at.x, y: at.y, dir }; const l = c.len / (c.g.len || 1) * LIMB_LEN(L.size) * limbOf(L).len; return { x: at.x + cos(dir) * l, y: at.y + sin(dir) * l, dir };
  }
  /** Dec 25 2026 (Collins: "appendages could also allow for a grabbing claw to pull you along if something tries to move away"): what a gripping mouth on a
   * limb has bitten stays tied to its tip for a while. If it pulls away, the lighter of the two is dragged toward the other, and it bleeds where it is held. */
  tether(dt: number) {
    const me = this.me, L = me.latch; if (!L) return; L.t -= dt; L.age += dt; const n = L.n;
    if (L.t <= 0 || n.hp <= 0 || this.deadT > 0 || me.stun > 0 || !live(me.g).some((q) => q.on && q.k === L.p.k)) { me.latch = undefined; return; }
    /* Dec 25 2026, after a scripted hunt (a 300 px strand to the middle of a worm read as a spear): the claw holds the bitten spot itself. When the held one pulls, both are moved
     * back together, the lighter more; a pull too hard for the grip (or a giant, after a moment) tears free. */
    const f = this.face(me, L.p), P = n.spine[L.j] ?? n, dx = P.x - f.x, dy = P.y - f.y, d = hypot(dx, dy) || 1, slack = 10 + 4 * L.p.size;
    if (d > slack + 90 * L.hold || (n.apex && L.age > 1.2 * L.hold)) { me.latch = undefined; return; }
    n.held = max(n.held, 0.25); n.bleed = max(n.bleed, 0.6);
    if (d > slack) { const e = d - slack, w = n.apex ? 0.92 : clamp(n.len / (n.len + me.len), 0.12, 0.88), ux = dx / d, uy = dy / d, sh = (b: { x: number; y: number; spine: V[] }, k: number) => { b.x += ux * k; b.y += uy * k; for (const q of b.spine) { q.x += ux * k; q.y += uy * k; } };
      sh(me, e * w); sh(n, -e * (1 - w)); me.vx = me.vx * 0.9 + ux * e * w * 2; me.vy = me.vy * 0.9 + uy * e * w * 2; n.vx *= 0.6; n.vy *= 0.6; }
    if ((L.drip -= dt) <= 0) { L.drip = 0.3; this.evs.push({ k: 'bite', x: (f.x + P.x) / 2, y: (f.y + P.y) / 2, n: 0, by: 'hold', blood: n.b.blood }); }
  }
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
    const hp = apex ? (14 + t * 12 - max(0, t - 7) * 14) * ((this.run?.level ?? 0) >= 6 ? 1 : GIANT_HP[id] ?? 1) * (this.cond === 'old' ? 1.5 : 1) * (this.run?.heat?.includes('giants') ? 1.4 : 1) /* round 158: heat */ * (this.run?.heat?.includes('m:titans') ? 1.6 : 1) /* round 165 */ * ((this.run?.level ?? 0) >= 6 ? 1.33 : 1) * (this.cond === 'sick' ? 0.67 : 1) : b.life === 'fixed' ? 3 + t * 0.6 : max(1, Math.round(pow(len / 100, 1.5) * (2.6 + t * 0.55) * (b.hunts ? 1.2 + 0.2 * t : 1) * (b.hunts && this.cond === 'sick' ? 0.67 : 1)));
    const n: Npc = { id: ids++, b, x: X, y: Y, a: random() < 0.5 ? 0 : PI, vx: 0, vy: 0, roll: 1, len, hp, max: hp, phase: rnd(0, 9), state: 'calm', t: rnd(0, 3), hurt: 0, stun: 0, poison: 0, bite: 0, apex, tx: X, ty: Y, peace: 0, seen: 0, frozen: false, slow: 0, held: 0, bleed: 0, hard: !!b.hard, spiny: !!b.spiny, quick: false, wears: { shell: false, thorn: false }, move: '', mt: 0, left: 0, rest: 1.5, tell: 0, cling: 0, spine: [], w: 0, d: 1, mx: X, my: Y };
    n.d = n.roll = cos(n.a) >= 0 ? 1 : -1; this.lay(n); this.adapt(n); this.npcs.push(n); /* round 137: a hunter that comes into the sea during the clearing after a take-over keeps out of it too (the ice: Orthoceras 4.7 s after one, inside the clearing) */ if (n.b.hunts && this.clearTo > this.time) { n.peace = this.clearTo - this.time; n.state = 'calm'; } return n;
  }
  /** What its line has grown because of the player. */
  adapt(n: Npc) {
    const has = (k: AnswerKey) => random() < SPREAD[this.has(k)];
    /* Jan 2 2027 (the stand-in, round 10: the hunters' answers were "still just numbers"): they are carried by single hunters now, as a shell is by prey (no draw with the answer down, so seeded runs stay) */ if (n.b.hunts && !n.apex && !n.g) { const hunter = (k: AnswerKey) => random() < HUNTER_SPREAD[this.has(k)]; if (this.has('aim') && hunter('aim')) n.aims = true; if (this.has('crack') && hunter('crack')) n.crush = true; }
    if (n.b.hunts || n.b.life === 'fixed' || n.b.life === 'drift') return;
    if (!n.hard && (has('shell') || random() < (this.T.water.shelled ?? 0))) n.hard = n.wears.shell = true; if (!n.spiny && has('thorn')) n.spiny = n.wears.thorn = true; if (has('swift')) n.quick = true; if (this.has('hardy') && has('hardy')) n.immune = true; /* round 8: no draw when the sea has no Immunity, so seeded runs stay as they were */
  }
  addFood(kind: Food['kind'], x: number, y: number, o: Partial<Food> = {}) {
    const val = { algae: 1.8, plankton: 1.2, mat: 3.5, meat: 3, part: 0 }[kind];
    const f: Food = { id: ids++, kind, x, y, vx: 0, vy: 0, ...(kind === 'algae' && random() < SPREAD[this.has('toxin')] * 0.6 ? { bad: true } : {}), r: { algae: 13, plankton: 7, mat: 34, meat: 14, part: 22 }[kind], val, a: rnd(0, 6), spin: rnd(-0.6, 0.6), life: 1e9, ...o };
    this.food.push(f); return f;
  }
  /** The sea whose limb teachers were put near you (populate). */ limbNear = -1;
  populate(all = false) {
    const t = this.T, w = t.water, me = this.me, count = (f: (n: Npc) => boolean) => this.npcs.filter(f).length;
    const want = (n: number, have: number, go: () => void) => { for (let i = have; i < n; i++) { go(); if (!all) break; } };
    const spot = (): [number, number] | [] => { if (!all) return []; const a = rnd(0, 6.28), d = rnd(480, RANGE); return [me.x + cos(a) * d, clamp(me.y + sin(a) * d, TOP + 120, FLOOR - 140)]; };
    const put = (id: string) => { const p = spot(), b = BEAST[id]; if (p.length && (b.life === 'crawl' || b.life === 'fixed')) { const n = this.spawn(id, p[0]); return n; } return this.spawn(id, p[0], p[1]); };
    want(Math.round(26 * min(1.15, w.small ?? 1)), count((n) => t.small.includes(n.b.id)), () => { const id = pick(t.small), n = put(id), c = floor(rnd(1, 4)); for (let i = 0; i < c; i++) this.spawn(id, n.x + rnd(-110, 110), n.b.life === 'crawl' ? undefined : n.y + rnd(-80, 80)); });
    want(14, count((n) => t.peers.includes(n.b.id)), () => put(pick(t.peers)));
    /* Dec 25 2026 (a played run met no Bredocaris in the whole second sea): once in each sea (a new sea fills step by step, not all at once), a school of the small animal that teaches the jointed limb, while the line lacks it, swims near you, ahead and to one side */ if (this.run && this.limbNear !== this.tier && !this.parts.has('limb') && !this.closed('limb')) { this.limbNear = this.tier; const id = t.small.find((i) => BEAST[i].parts.includes('limb')); if (id) { const a = me.a + (random() < 0.5 ? 0.6 : -0.6), d = rnd(260, 380), x = me.x + cos(a) * d, y = clamp(me.y + sin(a) * d, TOP + 120, FLOOR - 140); for (let i = 0; i < 4; i++) this.spawn(id, x + rnd(-60, 60), y + rnd(-40, 40)); } }
    // Open water gets its own count, in schools, or everything ends up on the floor.
    if (all) this.lonely = 0; const swims = (b: Beast) => b.life !== 'crawl' && b.life !== 'fixed' && !b.hunts, open = [...t.small, ...t.peers].filter((i) => swims(BEAST[i]));
    if (open.length) for (let i = 0, have = count((n) => swims(n.b)); have < 42 && i < (all ? 30 : 2); i++) { const id = pick(open), n = put(id); have += this.shoal(n, t.small.includes(id) ? floor(rnd(5, 10)) : floor(rnd(0, 2))); }
    if (open.length) this.company(open);
    keepLine(this, all);
    want(this.tier === 0 ? (t.hunters.length && this.run && this.growth >= this.need * 0.05 /* the first meal in peace */ ? 2 + (this.run.level >= 4 ? 1 : 0) + (w.hunters ?? 0) : 0) : Math.round((2 + min(5, Math.ceil(this.tier / 2)) + (this.tier >= 3 ? 1 : 0) + (w.hunters ?? 0) + (this.me.st.hunts ? 2 : 0) + (this.run && this.run.level ? floor(this.tier * 0.8) + (this.run.level >= 6 ? 3 : this.run.level >= 2 ? 1 : 0) + 2 /* Dec 25 2026, Collins: "way harder": two more hunters in every sea after the first, on Fair and up */ : 0)) * (this.cond === 'refuge' ? 0.5 : 1)), max(count((n) => t.hunters.includes(n.b.id) && !n.apex && !this.harmless(n)), count((n) => t.hunters.includes(n.b.id) && !n.apex) - 4), () => { /* A sea is never left with nothing to fear: while no hunter here can hurt you, one that rolls too small for you is drawn again (up to 3 times). The suite found a full-grown animal in a sea of harmless hunters about 1 time in 50. */ for (let k = 0; ; k++) { const n = put(pick(t.hunters)); if (k === 3 || !this.harmless(n) || this.dread > 0 || this.npcs.some((o) => o !== n && t.hunters.includes(o.b.id) && !o.apex && !this.harmless(o))) return; this.npcs.splice(this.npcs.indexOf(n), 1); } });
    want(18, count((n) => n.b.life === 'fixed'), () => put(pick(t.fixed)));
    want(this.cond === 'away' ? 0 : this.cond === 'two' || (this.run && this.run.level >= 6) ? 2 : 1, count((n) => n.apex), () => { if (this.growth < this.need * 0.18 && this.quiet <= 0) return; if (this.quiet <= 0) this.spawn(this.giant, undefined, undefined, true); });
  }
  /** Gives an animal c followers, each with a place of its own beside it. Returns how many animals that makes. */
  shoal(n: Npc, c: number, spread = 1) {
    if (c) n.kin = true; const w = (n.len * 0.7 + 10) * spread;
    for (let i = 0; i < c; i++) { const row = floor(i / 2) + 1, side = i % 2 ? 1 : -1, ox = -row * w * 0.72 + rnd(-0.3, 0.3) * w, oy = side * (0.45 + 0.32 * (row % 3)) * w + rnd(-0.2, 0.2) * w, m = this.spawn(n.b.id, n.x + ox * cos(n.a), clamp(n.y + oy, TOP + 60, FLOOR - 60)); m.kin = true; m.lead = n; m.ox = ox; m.oy = oy; m.a = n.a; m.len *= rnd(0.82, 1); this.lay(m); m.mx = m.x; m.my = m.y; }
    return 1 + c;
  }
  /** Looks (0.7 s apart) at which next to nothing moved around you. */
  lonely = 0;
  /** Half the width of the water on the screen. The page says how wide the window is. */
  half = 615; /** Round 150: half the screen's height in the world (the dying sea keeps its edge in the bottom third of it). */ halfV = 461;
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
    /* Outgrowing a sea is swum through: for crossT seconds (set by the screen, never by bots) the sea goes on and nothing can hurt you. */
    if ((this.fork && this.crossT <= 0) || this.ashore || this.run?.draft) return;
    if (this.fork) this.crossT -= dt; else { const me = this.me; if (me.y > FLOOR - 230) this.lifeIn.floor += dt; else if (hypot(me.vx, me.vy) > 60) this.lifeIn.open += dt; }
    this.time += dt;
    if (this.quiet > 0) this.quiet -= dt;
    if (this.run?.owed.length && !this.terror && this.deadT <= 0 && this.zoomLeft >= 1 && (this.dealT -= dt) <= 0) this.deal();
    if (this.zoomLeft < 1) this.rescale(dt);
    const me = this.me; this.use = new Set(inp.use ?? []); this.aim = hypot(inp.dx, inp.dy) > 0.1 ? atan2(inp.dy, inp.dx) : null;
    if (!this.fork) organTick(this, this.organs, dt, new Set(live(me.g).map((p) => p.k)));
    /* round 168: a synergy told the first time it forms in a run */ if (this.me.st.syns && this.deadT <= 0) for (const k of this.me.st.syns) if (!this.synSeen.has(k)) { this.synSeen.add(k); this.evs.push({ k: 'syn', key: k, x: this.me.x, y: this.me.y }); }
    /* round 162: the angler draws small animals in */ this.lured = famTick(this, dt); this.famHit = max(0, this.famHit - dt);
    /* round 142: the floor's hunters, from the second sea on (the first is the garden nothing has hunted), not in the Ice, and only where the floor is living water */ if (!this.fork && this.tier >= 1 && !this.ice && !this.terror && this.anoxia >= FLOOR - 40) /* round 143: never during a terror's fight */ lurkTick(this, this.lurkers, dt, FLOOR); else this.lurkers.length = 0;
    if (this.deadT > 0) { if (this.run?.over !== 'lost') this.deadT -= dt; if (this.deadT <= 0) this.rebirth(); }
    else { this.swim(me, dt, inp.dx, inp.dy, inp.dash, true); if (inp.shock && !this.hands) this.discharge(); this.mouths(me, dt); this.tether(dt); this.stepHerd(dt); this.giantTick(); if (this.run) this.stepRun(dt); }
    this.stepKin(dt);
    for (const n of this.npcs) this.stepNpc(n, dt);
    this.contacts(dt); stepArms(this, dt); stepScent(this, dt);
    this.stepFood(dt);
    this.stepWorld(dt); stepTerror(this, dt); if (this.T.water.tide) this.tide(dt);
    this.npcs = this.npcs.filter((n) => n.hp > 0 && hypot(n.x - me.x, (n.y - me.y) * 0.8) < RANGE * 1.35);
    this.food = this.food.filter((f) => f.life > 0 && hypot(f.x - me.x, (f.y - me.y) * 0.8) < RANGE * 1.2);
    if ((this.spawnT -= dt) <= 0) { this.spawnT = 0.7; this.populate(); }
    if ((this.foodT -= dt) <= 0) { this.foodT = 0.4; this.populateFood(); }
  }

  swim(c: Body, dt: number, dx: number, dy: number, dash: boolean, mine = false) {
    const m = min(1, hypot(dx, dy)), st = c.st;
    c.hurt = max(0, c.hurt - dt); c.bite = max(0, c.bite - dt); c.stun = max(0, c.stun - dt); c.shockT = max(0, c.shockT - dt); if (c.gulps?.length) { for (const q of c.gulps) q.k += dt / GULP; c.gulps = c.gulps.filter((q) => q.k < 1); } c.charge = min(1, c.charge + dt * 0.09 * max(1, st.shock) * (st.kits.has('wire') || st.kits.has('thunder') ? 2 : 1)); if (st.heal && c.alive && c.hp < st.hp) c.hp = min(st.hp, c.hp + st.heal * dt);
    for (const k in c.cool) c.cool[k] -= dt;
    const cost = mine && this.pair('overdrive') && this.t.adren > 0 ? 0 : (this.m('ram') ? 0.41 : 0.34) * (this.m('bubble') ? 1.1 : 1) * (c.st.puff ?? 1) /* round 162: jet bellows */; if (dash && c.dashT <= 0 && c.breath >= cost && c.stun <= 0 && m > 0.05) { c.dashT = 0.42; c.breath -= cost; if (mine && this.pair('plague')) this.clouds.push({ x: c.spine[6].x, y: c.spine[6].y, r: 60, t: 5 }); if (mine) { this.evs.push({ k: 'dash' }); this.dashed = true; if (this.ire >= 1 && st.graze) { this.ire = 0; this.rush = this.m('herd') ? 9 : 4.5; this.evs.push({ k: 'rush' }); } if (this.m('dynamo')) this.t.blow = max(2, this.t.blow); bondFx(this, 'dash', { x: c.x, y: c.y }); if (this.m('bubble')) for (const n of this.npcs) if (n.b.life !== 'fixed' && !n.apex && n.len < c.len && hypot(n.x - c.x, n.y - c.y) < 240) n.stun = max(n.stun, 1.6); } if (st.ink && (c.cool[102] ?? 0) <= 0 && !(mine && this.hands && (c.g.keys?.ink ?? 'auto') !== 'auto')) this.squirt(c); if (st.venom) for (let i = 0; i < 3; i++) this.clouds.push({ x: c.spine[NODES - 1].x + rnd(-14, 14), y: c.spine[NODES - 1].y + rnd(-14, 14), r: 34 + st.venom * 8, t: 4 }); }
    c.dashT = max(0, c.dashT - dt); c.breath = min(1, c.breath + st.breathBack * (this.T.water.breath ?? 1) * dt);
    if (m > 0.02 && c.stun <= 0) { const d = angDiff(atan2(dy, dx), c.a); c.a += clamp(d, -st.turn * dt * (c.dashT > 0 ? 0.6 : 1.15), st.turn * dt * (c.dashT > 0 ? 0.6 : 1.15)); }
    const sp = (st.speed + (c.y > FLOOR - 230 ? st.floor : 0)) * (c.dashT > 0 ? st.dash : m) * (c.stun > 0 ? 0.15 : 1) * (mine ? (this.run ? this.haste : 1) * (1 + 0.15 * this.flow) * (this.rush > 0 ? 1.5 : 1) * (1 + 0.05 * st.panic * clamp(1 - c.hp / (st.hp * 0.5), 0, 1)) * (this.bleeds ? 1.15 : 1) : 1), k = 1 - pow(0.02, dt);
    c.vx += (cos(c.a) * sp - c.vx) * k * 1.4; c.vy += (sin(c.a) * sp - c.vy) * k * 1.4;
    c.x += c.vx * dt; c.y += c.vy * dt; c.phase += dt * (3 + hypot(c.vx, c.vy) / 26);
    const pad = c.len * 0.12; if (c.y < TOP + pad) { c.y = TOP + pad; c.vy = max(0, c.vy); } if (c.y > FLOOR - pad) { c.y = FLOOR - pad; c.vy = min(0, c.vy); }
    const want = cos(c.a) > 0.15 ? 1 : cos(c.a) < -0.15 ? -1 : sign(c.roll); c.roll = clamp(c.roll + sign(want - c.roll) * dt * 7, -1, 1); if (abs(want - c.roll) < 0.1) c.roll = want;
    this.follow(c);
  }
  /** Round 14 (the stand-in: "check the arms race happens in a real run"). Counted runs by bots that build what the DNA panel names: crushing hunters began 2.6 lunges a run at the player and 0.5 of them landed (a careful pilot steps aside), so ink that squirted only when a lunge LANDED showed in 14% of the runs where Crushing jaws came. Now a jet siphon or pigment cells squirt the ink as a crushing hunter launches at you from close by: it lunges into the cloud and loses you, and you jet clear, for the breath of one dash (none if you were dashing already), once in 5 s. */
  inkLaunch(n: Npc): boolean {
    const me = this.me, h = n.spine[0], d = hypot(me.x - h.x, me.y - h.y), sac = this.wears(['ink']); if (!n.crush || this.deadT > 0 || d > 300 || !(sac || (this.wears(['siphon', 'pigment']) && !n.learned)) || this.time - (this.payAt['reflex'] ?? -99) < (sac ? 2.5 : 5) /* an ink sac refills in 2.5 s */ || (me.dashT <= 0 && me.breath < 0.34)) return false;
    /* round 16 (the stand-in: Crushing jaws asked nothing in 86% of runs, a jet or pigment being worn by minute 7.7): a jet or pigment gets you past each crushing hunter ONCE, and it learns; only an ink sac hides you from it every time */ if (!sac) { n.learned = true; if (this.time - (this.payAt['learn'] ?? -99) > 20) { this.payAt['learn'] = this.time; this.evs.push({ k: 'note', x: h.x, y: h.y - 50, t: "it learned your trick: it won't fall for it twice" }); } }
    this.crushTry++; this.payAt['reflex'] = this.time; if (me.dashT <= 0) { me.breath -= 0.34; me.dashT = 0.42; } const q = d || 1; me.vx += (me.x - h.x) / q * 260; me.vy += (me.y - h.y) / q * 260;
    const rear = me.spine[me.spine.length - 1], x = rear.x, y = rear.y, v = 700; n.a = atan2(me.y - h.y, me.x - h.x); n.vx = cos(n.a) * v; n.vy = sin(n.a) * v; n.state = 'tired'; n.t = 2.2; n.seen = 0; n.leap = undefined; n.bite = 1.2;
    /* round 17: crushing jaws at its second level and up (the sea has met the ink sac): the hunter waits out the cloud, 1 s instead of 2.2, and comes again. The ink still beats every lunge; the player must swim clear while the cloud holds. */ if (sac && this.has('crack') >= 2) { n.t = 1; if (this.time - (this.payAt['wait'] ?? -99) > 20) { this.payAt['wait'] = this.time; this.evs.push({ k: 'note', x: h.x, y: h.y - 50, t: 'it waits out the cloud: swim clear' }); } }
    this.evs.push({ k: 'pay', kind: 'ink', x, y, a: atan2(h.y - y, h.x - x) /* squirted back at it */ }); if (this.time - (this.payAt['ink'] ?? -99) > 14) { this.payAt['ink'] = this.time; this.evs.push({ k: 'note', x: me.x, y: me.y + me.len * 0.4 + 46, t: 'ink: it bit the cloud and lost you' }); } return true;
  }
  /** A dark cloud where the body was: whatever was after it goes on looking there. */
  squirt(c: Body) { if (c === this.me) this.inkAt = this.time;
    const p = c.spine[8]; c.cool[102] = c.st.kits.has('ghost') ? 7.5 : 15 /* round 17: 10 s and 2.6 s calm were set when the ink sac opened only in the last sea; it opens with the arms race now */; for (let i = 0; i < 4; i++) this.clouds.push({ x: p.x + rnd(-40, 40), y: p.y + rnd(-34, 34), r: 60 + c.st.ink * 12, t: 5, ink: true });
    for (const n of this.npcs) if (n.b.hunts && !n.apex && hypot(n.x - p.x, n.y - p.y) < 620) { n.state = 'calm'; n.peace = 1.8 + c.st.ink * 0.5; n.t = 2.5; n.tx = p.x; n.ty = p.y; } if (c === this.me && c.st.kits.has('ghost')) this.unseen = true;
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
      const at = this.face(c, p, 0.6), dir = at.dir, size = c.len / 110, comb = p.k === 'comb' || p.k === 'sieve', far = p.k === 'sieve' ? 2.6 : 1;
      const B = biteOf(p), reach = (B?.[2] ?? { pore: 12, rasp: 18, comb: 22, sieve: 26 }[p.k as 'rasp']) * far * size * SCALE[p.size] * st.reach;
      const x = at.x + cos(dir) * reach * 0.7, y = at.y + sin(dir) * reach * 0.7, r = reach + 8;
      for (const f of this.food) {
        if (f.life <= 0) continue; const plant = f.kind !== 'meat' && f.kind !== 'part'; let d = hypot(f.x - x, f.y - y);
        // Opening a mouth under water pulls water in, and what floats in it. Poison is never pulled in.
        if (c === this.me && f.kind !== 'mat' && d > 1) { const R = r + f.r + GAPE * size; if (d < R && (f.kind === 'part' || (plant ? eats(p, 'plant') && (!f.bad || this.m('toxin') || this.wears(['gut'])) : eats(p, 'meat'))) && abs(angDiff(atan2(f.y - at.y, f.x - at.x), dir)) < 1.25) { const q = min(d, DRAW * (0.35 + 0.65 * (1 - d / R)) * dt); f.x += (x - f.x) / d * q; f.y += (y - f.y) / d * q; d -= q; } }
        if (f.kind === 'part' ? d < r + f.r + 16 : (plant ? eats(p, 'plant') : eats(p, 'meat')) && d < r + f.r * 0.8 + ((comb || tag(p, 'wide')) && (f.kind === 'plankton' || (f.kind === 'algae' && !f.bad && st.kits.has('sweep'))) ? (st.kits.has('sweep') ? 105 : 58) * (comb && tag(p, 'wide') ? 1.5 : comb ? 1 : 0.6) * size * SCALE[p.size] : 0)) {
          if (f.kind === 'mat') { if (comb || (c.cool[100] ?? 0) > 0) continue; c.cool[100] = p.k === 'rasp' ? 0.22 : 0.45; f.left!--; if (f.left! <= 0) f.life = 0; } else f.life = 0;
          this.eat(c, f);
        } else if (c === this.me && f.kind !== 'mat' && f.kind !== 'part' && d < r + f.r && !(plant ? eats(p, 'plant') : eats(p, 'meat')) && this.time - this.noFoodAt > 2.5) {
          /* A stranger's first animal could nose food it cannot eat for minutes with nothing happening: the mouth says no. */
          this.noFoodAt = this.time; this.evs.push({ k: 'nofood', x: f.x, y: f.y, plant, what: f.kind });
        }
      }
      if (!B || (c.cool[i] ?? 0) > 0) return;
      for (const n of this.npcs) {
        if (n.hp <= 0 || n.frozen || n.puppet || n.after) continue; const hit = this.touch(n, x, y, r); if (!hit) continue;
        const behind = cos(angDiff(atan2(y - n.y, x - n.x), n.a)) < -0.35, shut = (n.shut ?? 0) > this.time, soft = !n.hard || (behind && !shut) || tag(p, 'pierce') || n.stun > 0 || this.m('stone') || this.cond === 'molting', cracks = tag(p, 'crack'), sneak = c === this.me && (this.unseen || this.hidden || this.unaware(n)), weak = n.stun > 0 || n.state === 'tired' || n.held > 0;
        /* Jan 2 2027 (the stand-in: "whether prey growing shells really changes how you hunt"; measured in 32 Fair bot runs: 12% of bites met a shell
           and still did 35%, so the answer was a slower kill and a clink, the same hunt): a shell turns a bite from the front. It glances off (a tenth),
           you are thrown back, and the prey clamps shut: for a second and a half it holds still with its shell turned to you, turning as you circle (measured the first way, with the prey shoved off to bolt, it ran tail first into easy rear bites and died sooner than before). While it is shut the shell covers it all round; it opens and runs after 1.5 s, and cannot shut again for 2 s more: that is the moment, from behind. Or grow a mouth that cracks or pierces. */
        const glance = !soft && !cracks && c === this.me && n.b.life !== 'fixed' && !n.b.hunts && !n.apex && !n.g;
        /* Jan 2 2027 (the stand-in, round 12: "choosing [the counter] should feel like a counter-move ... the cracking mouth punching through a clamped shell"): a mouth that cracks or pierces
           splits a shell the sea grew (its Shells answer, n.wears.shell) at the first bite that meets it, clamped or not: full damage, the shell gone for good, the prey soft all round after.
           A shell of the animal's own (a trilobite's) keeps the old rule. On 9fceb62d a cracking bite did three quarters and left the shell on. */
        const split = c === this.me && !!n.wears?.shell && n.hard && (cracks || tag(p, 'pierce')) && !n.apex && !n.g && !n.b.hunts && n.b.life !== 'fixed';
        let dmg = B[0] * POWER[p.size] / 1.8 * st.bite * (soft || split ? 1 : cracks ? 0.75 : glance ? 0.1 : 0.35) * (c.dashT > 0 ? 1.35 : 1) * (st.kits.has('mill') && c.y > FLOOR - 260 ? 1.5 : 1) * (sneak ? this.pair('nothing') || st.kits.has('ambush') ? 3 : 2 : 1) * (this.run ? this.fury(c, n) : 1) * (c === this.me ? this.blow() * (1 + 0.16 * st.panic * clamp(1 - c.hp / (st.hp * 0.5), 0, 1)) : 1) * (n.hp < n.max ? 1 + st.trail : 1) * (tag(p, 'weak') && weak ? 2 : 1) * (!tag(p, 'hold') && n.held > 0 && st.kits.has('grapple') ? 1.5 : 1); if (c === this.me) { if (this.unaware(n)) { n.clean = this.time + 1.5; this.evs.push({ k: 'note', x, y: y - 24, t: 'caught unawares' }); } this.unseen = false; }
        /* round 156: the silk snare */ if (c === this.me && st.kits.has('snare') && (n.caught ?? 0) > this.time) dmg *= 1.5;
        /* round 162: constrictor coils */ if (st.coil && !n.apex && n.b.life !== 'fixed' && n.len < c.len) { if (st.fams?.has('strangler') && n.stun > 0) dmg *= FAM.strangler.squeeze; n.stun = max(n.stun, st.fams?.has('strangler') ? FAM.strangler.hold : 1); }
        if (c === this.me && this.m('swallow') && !n.apex && !n.g && n.b.life !== 'fixed' && n.len < c.len * (this.pair('bottomless') ? 0.5 : 0.34)) { dmg = max(dmg, n.hp + 1); this.evs.push({ k: 'note', x, y: y - 26, t: 'whole' }); }
        if (p.on && c === this.me && n.b.life !== 'fixed' && (tag(p, 'hold') || GRIP.has(p.k))) { let j = 0, bd = 1e9; n.spine.forEach((q, i) => { const e = hypot(q.x - x, q.y - y); if (e < bd) { bd = e; j = i; } }); const hold = limbOf(p.on).hold; c.latch = { n, p, j, t: (1.6 + 0.5 * p.size) * hold, drip: 0, age: 0, hold }; } if (tag(p, 'hold') && n.b.life !== 'fixed') { n.held = (1.6 + 0.5 * p.size) * (tag(p, 'grip') ? 2 : 1); n.slow = max(n.slow, n.held); const pull = n.apex ? 0 : 130; n.vx = n.vx * 0.3 + cos(c.a + PI) * pull; n.vy = n.vy * 0.3 + sin(c.a + PI) * pull; } if (tag(p, 'bleed') && soft && n.b.life !== 'fixed') { n.bleed = max(n.bleed, (2 + p.size) * (tag(p, 'gash') ? 2 : 1)); if (st.kits.has('wound')) n.poison = max(n.poison, 3); } if (tag(p, 'poison') && soft) n.poison = max(n.poison, 2 + p.size * 0.7); /* round 13: venom, or a bite it never saw coming, cramps a quick prey: it cannot sprint again */ if (c === this.me && n.quick && n.hp > 0 && (tag(p, 'poison') || sneak)) this.cramp(n);
        c.cool[i] = B[1] * st.snap; c.bite = 0.22; if (c === this.me && this.run) { this.t.still = 0; if (n.b.life !== 'fixed') { if (this.m('glue')) { n.slow = max(n.slow, 3); if (this.pair('flytrap') && !n.apex) n.stun = max(n.stun, 0.7); } if (this.m('dirty')) n.bleed = max(n.bleed, 4); if (this.m('toxin') && (this.t.toxin > 0 || this.pair('plague'))) n.poison = max(n.poison, 3); } if (this.m('drink')) c.hp = min(max(c.hp, st.hp), c.hp + min(n.hp, dmg) * 0.25); }
        const thorned = n.spiny && (n.len > 90 || n.wears.thorn) && p.k !== 'probo' && c === this.me && !n.b.hunts && !n.apex && !n.g && n.stun <= 0 && (n.soft ?? 0) <= this.time && n.b.life !== 'fixed' && n.b.life !== 'drift' /* a jelly has its own sting */ && cos(angDiff(atan2(y - n.y, x - n.x), n.a)) > 0.35; if (thorned) dmg = 0; /* round 9: see the thorn rule below */
        /* Jan 2 2027 (the stand-in, round 13: each counter pays off in the water): a proboscis slips between the thorns of a prey that grew them (the sea's answer) and stings: the thorns fold flat for good, and the sting is half again as hard */
        if (c === this.me && p.k === 'probo' && n.wears?.thorn && n.spiny && !n.apex && !n.g && !n.b.hunts && n.b.life !== 'fixed' && n.b.life !== 'drift') { n.spiny = n.wears.thorn = false; dmg *= 1.5; this.evs.push({ k: 'pay', kind: 'fold', x: n.x, y: n.y, a: n.a }); if (this.time - (this.payAt['fold'] ?? -99) > 14) { this.payAt['fold'] = this.time; this.evs.push({ k: 'note', x: n.x, y: n.y + n.len * 0.5 + 34, t: 'past the thorns: they fold' }); } }
        this.evs.push({ k: 'bite', x, y, n: dmg, by: c === this.me ? 'you' : 'other', clink: !soft && !cracks, blood: n.b.blood, ...(c === this.me ? { mouth: p.k, a: atan2(n.y - y, n.x - x) } : {}) }); if (c === this.me) organBite(this, this.organs, n, x, y);
        if (split) { /* the split is a blow: half again as hard, and the prey reels 0.8 s, so the next bites land */ this.harm(n, dmg * 0.6, true, atan2(n.y - y, n.x - x), 'thorn'); n.stun = max(n.stun, 0.8); n.hard = false; n.wears.shell = false; n.shut = 0; n.shutOk = 0; this.evs.push({ k: 'split', x, y, a: atan2(n.y - y, n.x - x) }); if (this.time - (this.splitAt ?? -99) > 14) { this.splitAt = this.time; this.evs.push({ k: 'note', x: n.x, y: n.y + n.len * 0.5 + 34, t: 'cracked: its shell is gone' }); } }
        if (sneak && n.clean !== this.time + 1.5) this.evs.push({ k: 'note', x, y: y - 26, t: 'unseen' });
        if (glance) { const a = atan2(n.y - c.y, n.x - c.x); if (!n.apex) { n.vx += cos(a) * 60; n.vy += sin(a) * 60; if ((n.shutOk ?? 0) <= this.time) { n.shut = this.time + 1.5; n.shutOk = this.time + 3.5; } } c.vx -= cos(a) * 170; c.vy -= sin(a) * 170; c.cool[i] = max(c.cool[i] ?? 0, 0.45); this.evs.push({ k: 'glance', x, y, a }); if (this.time - (this.glanceAt ?? -99) > 8) { this.glanceAt = this.time; this.evs.push({ k: 'note', x: n.x, y: n.y + n.len * 0.5 + 34, t: 'shell: bite it from behind' }); } }
        this.harm(n, dmg, c === this.me || this.m('pack'), atan2(n.y - y, n.x - x), c.dashT > 0 ? 'swift' : cracks || tag(p, 'pierce') ? 'thorn' : 'shell'); if (c === this.me && n.hp > 0 && !n.g && n.b.life !== 'fixed') scar(n, x, y, this.time);
        if (c === this.me) { this.tell('bite'); if (sneak) this.tell('unseen'); bondFx(this, 'bite', { n, x: n.x, y: n.y, sneak }); if (this.m('puppet') && n.hp > 0 && !n.apex && !n.g && n.b.life === 'swim' && ++this.t.bites % 4 === 0) { n.puppet = 12 + 2.5 * this.bond('puppet'); n.stun = n.poison = n.bleed = 0; this.evs.push({ k: 'note', x, y: y - 34, t: 'yours now' }); } }
        // Biting a spiny animal anywhere but the rear costs something, unless you do it from a distance.
        /* Round 137 (real time, Marble Canyon: "Helmetia killed you" twice, a grazer broad as a dinner plate; the line had chewed on its front until the spines took the last of it): spines cost, and say so where they cut, but a meal never takes the last of you */
        /* Jan 2 2027 (the stand-in, round 9: thorns were "half a change": 40% of front bites cost 1 health and the bite still landed, so you paid and ate). Now a thorned
         * front (the cone ahead of its head) stops the bite: it did its damage above, so it is given back, you are hurt and thrown off, and the spines bristle at you.
         * Come in from the side or behind, or use a proboscis. A stun or a moult leaves the thorns lying flat. The old rule stands for hunters and giants. */
        if (thorned && n.hp > 0) {
          /* a fifth of you a jab: 1 scaled by the sea's hurt (6.65 in sea 2) was always over your health, so the round 137 'never the last of you' spared every one, on 9fceb62d too */ this.hurt(c, c.st.hp * 0.22 / max(0.5, this.D.hurt), n.b.name, n.x, n.y, false, undefined, true); const a = atan2(c.y - n.y, c.x - n.x); c.vx += cos(a) * 240; c.vy += sin(a) * 240; c.cool[i] = max(c.cool[i] ?? 0, 0.6); n.bristle = this.time + 1; this.evs.push({ k: 'bristle', x: n.spine[0].x, y: n.spine[0].y });
          if (this.time - (this.prickAt ?? -99) > 10) { this.prickAt = this.time; this.evs.push({ k: 'note', x: n.x, y: n.y + n.len * 0.5 + 34, t: 'thorns: come in from the side' }); } }
        else if (n.spiny && !behind && n.hp > 0 && (n.len > 90 || n.wears.thorn) && p.k !== 'probo' && (n.b.hunts || n.apex || n.g || n.b.life === 'drift') && random() < 0.4) { this.hurt(c, 1, n.b.name, n.x, n.y, false, undefined, true); if (c === this.me && this.time - (this.prickAt ?? -99) > 12) { this.prickAt = this.time; this.evs.push({ k: 'note', x: n.x, y: n.y - 40, t: 'spines: bite from behind' }); } }
        break;
      }
    });
  }
  eat(c: Body, f: Food) {
    if (f.kind === 'part') { if ((c === this.me || this.m('pack')) && f.part) this.learn(f.part, f.x, f.y); return; }
    if (c !== this.me && !this.m('pack')) return;
    if (f.kind === 'algae' || f.kind === 'mat' || f.kind === 'plankton') this.push('toxin', f.val * 0.1);
    if (f.bad && this.m('toxin')) { this.t.toxin = 20; f.val *= 2.7; } else if (f.bad && c === this.me && this.wears(['gut'])) { /* round 13: a branched gut takes the toxin: the red clump is food, and rich (it was eaten only with the Toxin mutation before) */ f.val *= 1.8; this.evs.push({ k: 'pay', kind: 'digest', x: f.x, y: f.y, a: 0 }); if (this.time - (this.payAt['digest'] ?? -99) > 14) { this.payAt['digest'] = this.time; this.evs.push({ k: 'note', x: f.x, y: f.y - 30, t: 'your gut takes the toxin' }); } } else if (f.bad && !c.st.kits.has('larder') && c.st.food < 1.1) { this.count('toxic', 1, 5); this.gain(0.6, false); this.evs.push({ k: 'note', x: f.x, y: f.y - 16, t: 'toxic' }); this.row = 0; this.hurt(c, 1, 'toxic algae', f.x, f.y, false); return; }
    const floats = c === this.me && (f.kind === 'algae' || f.kind === 'plankton'); if (floats) { this.row = this.time < this.rowT ? this.row + 1 : 1; this.rowT = this.time + 1.5; }
    if (f.kind === 'meat' ? c === this.me : true) bondFx(this, f.kind === 'meat' ? 'meat' : 'plant', { x: f.x, y: f.y, plant: f.kind !== 'meat' }); if (c.st.graze && c === this.me && this.rush <= 0 && this.ire < 1) { this.ire = min(1, this.ire + f.val / (30 + this.tier * 10) * (this.m('herd') ? 1.5 : 1)); if (this.ire >= 1) this.evs.push({ k: 'note', x: c.x, y: c.y - 50, t: 'dash to stampede' }); }
    const v = (1 - c.st.split) * (floats ? 0.65 + 0.25 * this.flow : 1) * f.val * c.st.food * (f.kind === 'plankton' && c.st.kits.has('lantern') ? 2 : 1) * (f.kind === 'mat' && c.st.kits.has('mill') ? 2 : 1) * ((f.kind === 'algae' || f.kind === 'mat') && c.st.kits.has('compost') ? 1.33 : 1) * (this.run ? this.worth(f) * (c === this.me ? 1 : 0.35) : 1); const grew = this.gain(v, f.kind === 'meat'); if (f.rich && c === this.me) this.dna += f.rich; (c.gulps ??= []).push({ k: 0, big: clamp(f.r / c.len * 3.2, 0.14, 0.5) }); if (c.gulps.length > 5) c.gulps.shift(); this.evs.push({ k: 'eat', x: f.x, y: f.y, food: f.kind, val: v, row: floats ? this.row : 0, grew, beast: f.beast, bad: f.bad });
    if (this.m('drink') || this.m('regrow')) return; const room = c.st.hp + (this.m('fat') && c === this.me ? 6 : 0); if (c.hp < room) c.hp = min(room, c.hp + f.val * (c.st.kits.has('larder') ? 0.36 : c.st.graze ? 0.24 : 0.12) * (this.cond === 'sick' ? 0.5 : 1));
  }
  /** Returns what it added to growth ("Eaten in this sea"): round 71, the floating "+" is this, so it matches the counter. */
  gain(v: number, meat: boolean): number { let grew = 0; if (meat) this.lifeIn.meat += v; else this.lifeIn.plant += v; const r = this.run; if (this.cond === 'lean') v *= 1.4; if (r?.heat?.includes('lean')) v *= 0.8; /* round 158: heat */ if (r?.heat?.includes('m:rich')) v *= 1.25; if (r?.heat?.includes('m:iron')) v *= 0.8; /* round 165: run modifiers */ if (r?.evK) v *= r.evK.dna /* round 152 */; this.dna += v * (1 + YOUNG * this.helpers) * (this.m('hoard') ? 0.9 : 1) * (this.m('decor') ? 0.9 : 1) * (r ? 0.9 * (this.m('junk') ? 1.25 : 1) * (this.m('twin') ? 0.7 : 1) * (this.cond === 'red' ? 1.4 : this.cond === 'refuge' ? 0.67 : 1) : 1); if (r && !meat) this.count('grazer', v, 250); if (meat) this.meat += v; else this.plant += v; this.tell(meat ? 'meat' : 'plant', v); if (this.zoomLeft >= 1) { grew = v * (this.me.st.hunts ? 1 : 1.2) * (this.m('eggs') ? 0.9 : 1) * (this.m('junk') ? 0.92 : 1) * (this.m('nurse') ? 0.93 : 1); this.growth += grew; } this.checkGrow(); return grew; }
  learn(p: PartKey, x: number, y: number, from?: string) { if (this.parts.has(p)) { this.dna += 8; return; } if (this.pair('nest')) this.dna += 25; else if (this.m('decor')) this.dna += 10; this.parts.add(p); this.tell('part'); this.evs.push({ k: 'part', part: p, x, y, lost: this.forget(p), from }); }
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
    if (n.line) struck(this, n, { x: n.x - Math.cos(dir) * 120, y: n.y - Math.sin(dir) * 120 });
    if (n.hp <= 0) return; // Dead already this instant: it dies, and pays, once.
    if (mine && (n.soft ?? 0) > this.time) dmg *= n.apex ? 14 : 1.8; /* Dec 26 2026: a moulting animal's new skin is soft */
    if (n.apex && mine) dmg *= n.state === 'tired' ? 1.5 : n.stun > 0 ? 0.9 : 0.06; else if (mine && n.b.hunts && n.state === 'tired') dmg *= OPEN; if (n.sib && mine) dmg *= 1.5; n.hp -= dmg; n.hurt = 0.25;
    // Round 125 (R122a, the cold critic: the first sea "asks for no skill"): in the first sea, a bite that lands on the spent giant tears meat off it, there to eat: dodging its strikes and biting while it is spent now pays in play, not only at the kill
    // at most TEARS times a spent window (it lasts about 3 s), 0.3 s apart: holding the mouth on it chewed 3 bites in a frame and paid 168 DNA in 3 s
    if (n.apex && mine && n.state === 'tired' && this.tier === 0 && n.hp > 0) { if (n.tornW === undefined || this.time - n.tornW > 4) { n.tornW = this.time; n.torn = 0; n.tornAt = -9; } }
    if (n.apex && mine && n.state === 'tired' && this.tier === 0 && n.hp > 0 && (n.torn ?? 0) < TEARS && this.time - (n.tornAt ?? -9) >= 0.3 && ((n.torn = (n.torn ?? 0) + 1), (n.tornAt = this.time), true)) for (let i = 0; i < SPILL; i++) { /* round 126: thrown clear of its body, out to the sides (round 125's lay under it) */ const a = n.a + (i % 2 ? 1 : -1) * PI / 2 + rnd(-0.5, 0.5), v = rnd(220, 300), o = n.len * 0.18 + 30; this.addFood('meat', n.x + cos(a) * o, n.y + sin(a) * o, { r: 14, life: 25, val: 2, rich: RICH, vx: cos(a) * v, vy: sin(a) * v }); } if (mine && n.herd) n.herd = false; n.peace = 0; n.seen = 3;
    if (n.b.life !== 'fixed') { const push = 60 / (n.len / 90); n.vx += cos(dir) * push; n.vy += sin(dir) * push; if (n.b.hunts) { if (n.state !== 'lunge' && n.state !== 'coil' && n.state !== 'tired' && !n.move) { n.state = n.hp < n.max * 0.22 && !n.apex ? 'flee' : 'hunt'; n.t = 4; } } else { n.state = 'flee'; n.t = 4; } }
    if (n.hp > 0) return;
    n.hp = 0; if (n.kin && mine && (n.clean ?? 0) <= this.time) { const h = n.lead ?? this.npcs.find((o) => o.lead === n); if (h) { h.alarm = this.time + 0.3; h.from = { x: n.x, y: n.y }; } }
    if (n.sib) { this.sibling(n, mine); return; } if (n.g) { this.lostLine(n); return; } this.evs.push({ k: 'kill', x: n.x, y: n.y, b: n.b, len: n.len, a: n.a, mine, apex: n.apex });
    // Nothing is lost in a struggle: a clean kill leaves more.
    const c = clamp(Math.round(n.len / 30), 1, n.apex ? 16 : 8) + (mine && (n.clean ?? 0) > this.time ? 2 + Math.round(n.len / 60) : 0);
    for (let i = 0; i < c; i++) { const o = (i + 0.5) / c - 0.5; this.addFood('meat', n.x + cos(n.a) * o * n.len * 0.8, n.y + sin(n.a) * o * n.len * 0.8, { vx: n.vx * 0.3 + rnd(-30, 30), vy: n.vy * 0.3 + rnd(-30, 30), r: clamp(n.len * 0.1, 9, 34), beast: n.b.id, slice: i / c, a: n.a, life: 40, val: n.b.life === 'fixed' ? 1 : n.apex ? 5 : n.len < 60 ? 2 : 3 }); }
    if (!n.came && this.time > this.lastScent + 24 && n.b.life !== 'fixed' && (n.apex || n.len > this.me.len * 0.95) && hypot(n.x - this.me.x, n.y - this.me.y) < 900) { this.lastScent = this.time; this.scents.push({ x: n.x, y: n.y, t: 0, big: n.apex ? 3 : n.len > this.me.len * 1.35 ? 2 : 1, sent: 0 }); } else this.scents.push({ x: n.x, y: n.y, t: 0, big: 0, sent: 3 });
    if (mine && n.first && !this.firstCatch) { this.firstCatch = true; const k = 7; for (let i = 0; i < k; i++) { const a = i / k * PI * 2; this.addFood('meat', n.x + cos(a) * 34, n.y + sin(a) * 34, { vx: cos(a) * 70, vy: sin(a) * 70, r: 13, beast: n.b.id, slice: i / k, life: 45, val: 3 }); } this.evs.push({ k: 'firstcatch', x: n.x, y: n.y, pieces: c + k }); }
    if (!mine) return; this.tell('kill'); if (n.b.hunts) this.tell('hunter'); if (n.apex) { this.tell('giant'); this.dread = 20; } if (n.came) this.tell('scent');
    // What a grazer kills it cannot eat. What grows on it, it can.
    if (this.me.st.graze && n.b.life !== 'fixed') for (let i = 0; i < min(7, c + 1); i++) this.addFood('plankton', n.x + rnd(-50, 50), n.y + rnd(-40, 40), { r: 11, val: n.apex ? 6 : 2.4, life: 40 });
    if (this.me.attackers?.has(n)) this.evs.push({ k: 'note', x: n.x, y: n.y - 64, t: 'You killed the one that bit you' });
    if (n.was) { this.dna += 4; this.evs.push({ k: 'note', x: n.x, y: n.y - 30, t: 'it used to hunt you' }); }
    this.kills++; if (this.run) this.killed(n); if (how && !n.b.hunts && n.b.life !== 'fixed') this.push(how);
    const want = asked(this).flat(), fresh = n.b.parts.filter((p) => !this.parts.has(p) && !this.closed(p) && !this.food.some((f) => f.part === p)).sort((a, b) => +want.includes(b) - +want.includes(a)) /* round 16: the part the DNA panel asks for comes first ("kill a Nectocaris" gave its jet, not the ink sac the panel named) */, first = !this.log[n.b.id];
    // The first of a kind always gives its own organ, if the line lacks one of them.
    if (first) { const gift = fresh.shift(); this.dna += gift ? 5 : 15; this.evs.push({ k: 'log', b: n.b, gift, x: n.x, y: n.y, dna: gift ? 5 : 15 }); if (gift) this.learn(gift, n.x, n.y, n.b.id); }
    this.log[n.b.id] = (this.log[n.b.id] ?? 0) + 1;
    if (fresh.length && (n.apex || random() < (n.len < 70 ? 0.16 : 0.45) * (this.run ? (this.cond === 'night' ? 2.6 : 1.5) * (this.m('decor') ? 2 : 1) : 1))) this.addFood('part', n.x, n.y, { part: pick(fresh), vy: -20, life: 60 });
    if (n.apex) { this.dna += 30; this.quiet = 60; this.me.hp = this.me.st.hp; this.gain(this.need * 0.2, true); }
  }

  hurt(c: Body, n: number, by: string, x: number, y: number, blockable = true, biter?: Npc, /** round 137: never the last of you (spines you bit into) */ spare = false) {
    if (c.hurt > 0 || !c.alive || (c === this.me && (this.deadT > 0 || this.zoomLeft < 1 || this.fork))) return;
    // Hard 2 and Hard 3 (round 43): what is not a bite (stings, spines, toxic algae, bad water, the mudslide) hurts a fifth, then nearly half, more. These kill the careful bot most.
    const mine = c === this.me; if (mine && !biter) n *= (this.run?.level ?? 0) >= 4 ? 1.45 : (this.run?.level ?? 0) >= 3 ? 1.2 : 1;
    /* round 143: the decoy lure takes a bite on the back half */ if (mine && biter && !this.fork && organDecoy(this, this.organs, biter, x, y)) return;
    if (mine && this.rush > 0 && blockable && !biter?.apex) { if (biter) { biter.state = 'flee'; biter.t = 3; } return; }
    /* Jan 2 2027 (the stand-in, round 10: crushing jaws "beat your armour, or whatever defence the player has built"): a hunter that carries them bites through plates, guard, helmet, a valve and a skirt; only a flinch, a dash or not being there saves you */
    const crushed = mine && !!biter?.crush && biter.hp > 0; if (crushed) { this.evs.push({ k: 'crunch', x, y }); if (this.time - (this.crushAt ?? -99) > 14) { this.crushAt = this.time; this.evs.push({ k: 'note', x: c.x, y: c.y + c.len * 0.4 + 46, t: 'crushing jaws: armour won\'t hold, run' }); } if (random() < c.st.flinch) { c.hurt = 0.45; this.evs.push({ k: 'block', x: c.x, y: c.y, why: 'flinched', at: { x, y } }); return; } }
    if (blockable && !crushed) {
      if (c.st.valve && (c.cool[104] ?? 0) <= 0) { c.cool[104] = 17 / (0.55 + 0.25 * c.st.valve); c.hurt = 0.6; if (mine) { this.count('blocks', 1, 20); this.tell('block'); this.evs.push({ k: 'block', x: c.x, y: c.y, why: 'snapped shut' }); this.riot(); } return; }
      /* round 162: the suction skirt clamps to the floor (the limpet family: four in five fail) */ if (c.st.skirt && c.y > FLOOR - FAM.limpet.floor && random() < (c.st.fams?.has('limpet') ? FAM.limpet.fail : 0.5)) { c.hurt = 0.45; if (mine) { this.count('blocks', 1, 20); this.tell('block'); this.evs.push({ k: 'block', x: c.x, y: c.y, why: 'clamped', at: { x, y }, hard: true }); } return; }
      // A plate works where it is: the bite has to land near it.
      const near = live(c.g).some((p) => { if (p.k !== 'plate') return false; const a = this.at(c, p.s, p.side); return hypot(a.x - x, a.y - y) < c.len * (0.14 + 0.1 * p.size); });
      let spot = 0, sd = 1e9; c.spine.forEach((p, i) => { const d = hypot(p.x - x, p.y - y); if (d < sd) { sd = d; spot = i; } });
      const soft = 1 - 0.2 * this.has('crack') /* the old fifth more through armour, for every hunter, kept with the carriers' crunch (which skips blocking entirely) */, why = mine && biter && this.m('mimic') && random() < 0.25 ? 'wrong end' : random() < c.st.flinch || (biter?.state === 'lunge' && c.st.kits.has('nerve') && random() < 0.33) ? 'flinched' : (near && random() < 0.55 * soft) || random() < (c.g.first ? 0 : guardAt(c.g, 1 - spot / (c.spine.length - 1))) * soft || (c.st.helmet && hypot(c.spine[2].x - x, c.spine[2].y - y) < c.len * 0.34 && random() < min(0.85, 0.6 + 0.07 * c.st.helmet) * soft) || (c.g.plan === 'trilo' && random() < 0.2) ? 'blocked' : random() < c.st.slip * soft ? 'slipped off' : '';
      if (biter && c.st.slip) biter.slow = 2.5; if (mine && biter) organBitten(this, this.organs, biter, x, y, why || '', near);if (biter && c.st.kits.has('coat')) biter.poison = max(biter.poison, 4.4 * c.st.venom); if (biter && c.st.prick && c.hurt <= 0) { this.evs.push({ k: 'bite', x: biter.spine[0].x, y: biter.spine[0].y, n: 1, by: 'arm', blood: biter.b.blood }); this.harm(biter, c.st.prick * (0.5 + 0.22 * this.tier), mine, atan2(biter.y - c.y, biter.x - c.x), 'shell'); }
      if (why) { c.hurt = 0.45; if (mine) { this.count('blocks', 1, 20); this.tell('block'); this.riot(); } if (c.st.kits.has('bell')) c.breath = min(1, c.breath + 0.34); if (mine && why !== 'flinched') this.push('crack', 1.3); if (mine) this.evs.push({ k: 'block', x: c.x, y: c.y, why, at: { x, y }, hard: why === 'blocked' && live(c.g).some((q) => q.k === 'plate' || q.k === 'helmet' || q.k === 'quills') }); return; }
    }
    // A line that eats only plants is not smelled from as far, and is built to be bitten.
    let d = n * (biter?.sib ? 0.45 : 1) * (mine ? (biter?.apex ? this.weight : this.D.hurt) * (c.st.hunts ? 1 : 0.75) * (this.m('thick') ? 0.75 : 1) * (biter && this.cond === 'molting' ? 1.2 : 1) * (this.m('school') ? this.brood.filter((b) => b.alive).length >= 2 ? this.pair('shoal') ? 0.5 : 0.7 : 1.12 : 1) * (this.pair('leviathan') && biter && !biter.apex && biter.state !== 'lunge' ? 0.5 : 1) : 1); if (c.st.fams?.has('bastion') && biter) { d *= FAM.bastion.hurt; /* round 163: seen in play: the shell flashes and the bite is marked cut */ if (mine) { this.famHit = 0.6; this.evs.push({ k: 'note', x: c.x, y: c.y - 34, t: 'shell takes a third' }); } } /* round 162 */ if (spare && d >= c.hp - 0.5) return; /* Jan 1 2027 (two real-time newcomer runs each ended with four lives lost in about a minute: from the second sea a lunge on Fair does 35 to 45 against 8 health, so every hit from full health was a death the player had one chance at): a hit that would kill you while you are over half health leaves a sliver, shows it, and gives 1.2 s to get away. The hit is as hard as ever and the next one kills, so a lost life is two mistakes, each seen. Not for a giant's blow (its fight is the set piece) nor in a run with no ladder. */ if (mine && this.run && !biter?.apex && (this.run.eggs <= 0 /* round 11 (the stand-in: win back the ease since 9fceb62d): bisected, this net was all of it (bots 27 with it off; 33 once a body; 39 with a 90 s clock; 34 on the last two lives). Now only the line's LAST life gets it, the one-bite death from full health that ends the run; every other life plays as on 9fceb62d */ || this.time >= this.warnOk && false /* Jan 2 2027 (a real-time run: Lyrarapax bit a full-health animal on its second-to-last life dead, 86 s after the last warning): the line's last two lives always get it; the clock is for lines with eggs to spare */) && d >= c.hp && c.hp > c.st.hp * 0.5) { /* Not every time (measured Jan 1: given every time, eating back over half made a careful line nearly unkillable, Fair bots winning 14 of 16 from 9). Not once a body either (a real-time newcomer bred every 20 to 30 s in sea three and each child came with its own, five warnings and no deaths in ten minutes): once in WARN_BACK s, and again at once for a young that takes over after a death, which is the spiral it is for. */ this.warnOk = this.time + WARN_BACK; const full = d; d = c.hp - SLIVER; c.hp = SLIVER; c.hurt = max(c.hurt, 1.2); this.lifeIn.bit++; this.evs.push({ k: 'sliver', x: c.x, y: c.y, by }); const a2 = atan2(c.y - y, c.x - x); c.vx += cos(a2) * 380; c.vy += sin(a2) * 380; this.evs.push({ k: 'hurt', x: c.x, y: c.y, n: d, full, by, b: biter?.b.id, g: biter?.g, sib: biter?.sib }); if (biter && d > 0) { scar(c, x, y, this.time); (c.attackers ??= new WeakMap()).set(biter, this.time); } if (this.run) this.wounded(c, biter); return; } c.hp -= d; if (c === this.me) this.lifeIn.bit++; c.hurt = 0.75 + (c.st.enroll ? min(1.6, 0.6 + 0.2 * c.st.enroll) : 0);
    if (c.st.kits.has('fortress') && c.hp > 0) { c.hp = min(c.st.hp, c.hp + d * 0.3); if (biter && !biter.apex) biter.stun = max(biter.stun, 1.2); } if (mine && c.st.enroll && c.hp > 0) this.evs.push({ k: 'note', x: c.x, y: c.y - 44, t: 'curled up' });
    const a = atan2(c.y - y, c.x - x); c.vx += cos(a) * 190; c.vy += sin(a) * 190;
    if (mine && biter && d > 0 && c.hp > 0) {
      scar(c, x, y, this.time);
      (c.attackers ??= new WeakMap()).set(biter, this.time);
    }
    if (mine) this.evs.push({ k: 'hurt', x: c.x, y: c.y, n: d, by, b: biter?.b.id, g: biter?.g, sib: biter?.sib }); if (mine && this.run) this.wounded(c, biter); if (mine && this.run && c.hp > 0 && c.hp <= d) this.evs.push({ k: 'sliver', x: c.x, y: c.y, by }) /* Jan 2 2027: one more of the same kills you: said, whatever hit you (the jellies' two stings had no warning) */;
    if (c.hp <= 0) { c.alive = false; if (mine) this.die(by); else { this.scatter(c); if (this.brood.includes(c)) this.evs.push({ k: 'lost', x: c.x, y: c.y, left: this.helpers }); if (this.m('throes')) { const k = 1 + 0.22 * this.bond('throes'); this.clouds.push({ x: c.spine[6].x, y: c.spine[6].y, r: 95 * k, t: 7 }); for (const n of this.npcs) if (n.hp > 0 && n.b.life !== 'fixed' && !n.frozen && hypot(n.x - c.x, n.y - c.y) < 190 * k + n.len * 0.3) this.harm(n, (3 + this.tier * 1.2) * k, true, atan2(n.y - c.y, n.x - c.x), 'hardy'); } } }
  }
  /** A bite stopped sends a wave back, with the parts for it. */
  riot() { const me = this.me; if (!me.st.kits.has('riot')) return; this.evs.push({ k: 'shock', x: me.x, y: me.y, r: 190 }); for (const n of this.npcs) if (n.hp > 0 && n.b.life !== 'fixed' && !n.frozen && !n.puppet && hypot(n.x - me.x, n.y - me.y) < 190 + n.len * 0.3) { const a = atan2(n.y - me.y, n.x - me.x); n.vx += cos(a) * 420 * (n.apex ? 0.2 : 1); n.vy += sin(a) * 420 * (n.apex ? 0.2 : 1); n.stun = max(n.stun, n.apex ? 0.2 : 0.7); this.harm(n, 1 + this.tier * 0.3, true, a, 'hardy'); } }
  scatter(c: Body) { for (let i = 0; i < 4; i++) { const p = c.spine[2 + i * 3]; this.addFood('meat', p.x, p.y, { r: 13, life: 30, vx: rnd(-25, 25), vy: rnd(-25, 25) }); } }
  /** Who killed you last (rebirth: it is eating). */ killedBy = '';
  die(by: string) {
    const lost = this.atRisk(); this.dna -= lost; this.deaths++; this.killedBy = by; /* round 161: a forebear of the campaign's line */ this.run?.line161?.fore.push({ stage: 'sea', at: this.T.title, end: `Killed by ${by}`, died: true, t: this.time });
    this.scatter(this.me); const r = this.run; if (r) { this.count('deaths', 1, 5); this.t.stack = 0; const two = this.m('split') && r.n.split !== this.tier + 1 && this.brood.some((k) => k.alive); if (two) { r.n.split = this.tier + 1; if (this.pair('ever')) for (let i = 0; i < 3; i++) this.brood.push(this.young(i)); this.evs.push({ k: 'note', x: this.me.x, y: this.me.y - 40, t: 'it split in two' }); } else if (r.eggs <= 0) { r.over = 'lost'; r.by = by; this.mate = null; this.deadT = 9; this.feat('extinct'); this.evs.push({ k: 'die', by, lost, swap: false }, { k: 'extinct', by }); return; } else { r.eggs--; this.evs.push({ k: 'egg', n: -1 }); } }
    const swap = this.brood.some((k) => k.alive);
    this.deadT = swap ? 1.6 : 2.8; this.mate = null; this.evs.push({ k: 'die', by, lost, swap });
  }
  /** You go on as one of the brood if one still lives, or hatch from an egg somewhere quieter. */
  rebirth() {
    /* round 136 (real time in the Burgess Shale: a pack of Sanctacaris took three lives in 14 s, the young that took over each time in the middle of it): the young farthest from any hunter takes over */
    /* Jan 2 2027 (a 20-minute newcomer run in real time: its line ended in Qingjiang, three lives to Burgessomedusa in 100 s, each young taking over inside the swarm of jellies): stingers count as threats too, measured from the edge of their bell */
    const threat = (b: Body) => min(1e9, ...this.npcs.filter((n) => n.hp > 0 && (n.b.hunts || Sim.stinger(n))).map((n) => hypot(n.x - b.x, n.y - b.y) - (n.b.hunts ? 0 : n.len * 0.5)));
    const k = this.brood.filter((b) => b.alive).sort((a, b) => threat(b) - threat(a))[0]; this.warnOk = 0; /* Jan 2 2027: a young that takes over after a death gets the warning hit at once */
    if (k) { this.brood = this.brood.filter((b) => b !== k); k.len = this.size() * k.g.len; k.hp = k.st.hp * (this.run && this.run.level > 0 ? 0.6 : 1) /* Dec 25 2026 (Collins: "more punishing"): a young one that takes over is not fresh; on Fair and up it starts at 60% health */; k.hurt = 3 /* round 135: 1.6 s, and a second real-time run still lost three lives in 11 s, one to a jelly's sting that no calm stops */; this.me = k; /* round 135 (a real-time run: 'One of your young takes over, right here', and the same Timorebestia killed it 5 s later, then the next 5 s after): the hunter that killed you is eating, and those close by are drawn to it; a few seconds to get away, as after a hatch */ /* round 137 (real time, Marble Canyon after round 136: Stanleycaris 10.4 s and Cambroraster 6.5 s after take-overs; a sea of big hunters came in from past 700 px once the near ones had left): the clearing reaches 1,100 px */ this.clearTo = this.time + 5 + 0.5 * this.tier; for (const o of this.lurkers) if (o.st === 'rear' || o.st === 'strike' || o.st === 'hold' || o.st === 'rise') { o.st = o.k === 'snap' ? 'cool' : 'sink'; o.t = 0; } /* Jan 1 2027: a floor hunter mid-attack when you died does not finish it on the young */ for (const n of this.npcs) if (n.b.hunts && hypot(n.x - k.x, n.y - k.y) < 1100) { n.peace = max(n.peace ?? 0, 5 + 0.5 * this.tier + (n.b.name === this.killedBy || n.apex ? 2 : 0)); /* round 137, after: in the last sea (the ice) three lives went to sea scorpions 7.3, 8.9 and 13.7 s after take-overs, each just after 6 s of peace ran out: the later the sea, the longer the clearing (6.5 s in the fourth, 10 s in the last) */ if (n.apex) n.state = 'calm'; else { n.state = 'flee'; n.t = 3; } /* round 136: a pack that only calmed was back on the young in 5 s; they turn away */ } }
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
    if (w) { const d = hypot(me.x - w.x, me.y - w.y) || 1, near = d < 600; this.swim(w, dt, (near ? me.x - w.x : cos(this.time * 0.4)) / (near ? d : 3), (near ? me.y - w.y : sin(this.time * 0.6)) / (near ? d : 3), false); if (this.deadT <= 0 && (this.t.ping -= dt) <= 0) { this.t.ping = d < 500 ? 1.1 : 2; this.evs.push({ k: 'ping', x: me.spine[2].x, y: me.spine[2].y, a: atan2(w.y - me.y, w.x - me.x), near: clamp(1 - d / 1400, 0, 1) }); this.later.push({ t: 0.75, go: () => { if (this.mate) this.evs.push({ k: 'pong', x: this.mate.x, y: this.mate.y }); } }); }
      if (this.deadT <= 0 && me.spine.some((p) => hypot(p.x - w.x, p.y - w.y) < 70)) { this.mate = null; this.unloan(); this.wed(w); this.respond(); this.evs.push({ k: 'mate' }); } }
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
    return max((n.nose ? 0.45 : 1) * (210 * this.shown(n) + (me.dashT > 0 ? 120 : 0)) * (this.m('stench') ? 1.6 : 1), n.len * 0.4 + 14);
  }
  /** It has no idea that you are there. */
  unaware(n: Npc) { return n.state === 'calm' && n.seen <= 0 && !n.apex && !n.g && !n.frozen && n.b.life !== 'fixed' && n.b.life !== 'drift'; }
  stepNpc(n: Npc, dt: number) {
    const b = n.b, me = this.me;
    if (abs(n.x - n.mx) + abs(n.y - n.my) > 0.01) { for (const p of n.spine) { p.x += n.x - n.mx; p.y += n.y - n.my; } }
    n.phase += dt * (0.6 + hypot(n.vx, n.vy) / 130); n.hurt = max(0, n.hurt - dt); n.bite = max(0, n.bite - dt); if (n.marked) n.marked = max(0, n.marked - dt); n.stun = max(0, n.stun - dt); n.slow = max(0, n.slow - dt); n.t -= dt; n.seen = max(0, n.seen - dt); n.peace = max(0, n.peace - dt);
    if (n.poison > 0 && n.immune && !b.hunts) { n.poison = 0; this.shrug(n); } if (n.poison > 0 && n.quick && !b.hunts && n.hp > 0) this.cramp(n) /* round 13: any poison (fangs, a stinging-cell cloud) cramps a quick prey */;
    if (n.poison > 0) { n.poison -= dt; n.hp -= dt * 0.9; if (n.hp <= 0) { n.hp = 0.01; this.harm(n, 1, true, 0, 'hardy'); return; } }
    n.held = max(0, n.held - dt); if (n.bleed > 0) { n.bleed -= dt; n.hp -= dt * (n.apex ? 0.5 : 0.75) * (this.m('dirty') ? 1 + this.tier * 0.22 : 1); if (this.pair('thread') && this.deadT <= 0 && this.me.hp < this.me.st.hp) this.me.hp += dt * 0.22; if (random() < dt * 5) this.evs.push({ k: 'bite', x: n.x, y: n.y, n: 0, by: 'other', blood: b.blood }); if (n.hp <= 0) { n.hp = 0.01; this.harm(n, 1, true, 0); return; } }
    if (b.life === 'fixed') { n.mx = n.x; n.my = n.y; return; }
    if (n.stun > 0) { n.vx *= pow(0.1, dt); n.vy *= pow(0.1, dt); n.x += n.vx * dt; n.y += n.vy * dt; for (const p of n.spine) { p.x += n.vx * dt; p.y += n.vy * dt; } n.mx = n.x; n.my = n.y; return; }
    const D = this.D, alive = this.deadT <= 0 && !(this.hidden && n.state !== 'hunt' && n.state !== 'coil' && n.state !== 'lunge'), dx = me.x - n.x, dy = me.y - n.y, d = hypot(dx, dy), sight = (n.apex ? 620 : 470) * (me.st.hunts ? 1 : 0.8) * me.st.hide * (1 - 0.06 * this.crowd) * (me.st.stalk && me.y > FLOOR - 280 ? me.st.kits.has('low') ? 0.4 : 0.62 : 1) * (me.st.glow ? 1.1 : 1) * (this.T.water.notice ?? 1) * (1 + 0.13 * this.has('aim')) * (n.apex || n.state !== 'calm' ? 1 : 0.4 + 0.6 * this.shown(n)), mine = me.len / n.len;
    const base = clamp(95 + 45 * pow(n.len / 100, 0.3) + this.tier * 4, 70, 190) * (this.cond === 'cold' && b.hunts ? 0.78 : 1) * (this.cond === 'warm' && b.hunts ? 1.05 : 1);
    if (this.m('stench') && b.hunts && !n.apex && !n.g && alive && d < 380 && mine > 0.87 && n.state !== 'flee' && n.state !== 'lunge') { n.state = 'flee'; n.t = 2; }
    let tx = n.tx, ty = n.ty, sp = base * 0.45, turn = b.hunts ? 2.9 : 2.2, march: ReturnType<typeof marchStep> = null;
    const g = n.apex ? this.fight(n, dt, d, alive, base) : null; if (g === 'held') { n.mx = n.x; n.my = n.y; return; }
    const own = driven(this, n, dt); if (own) { tx = own.x; ty = own.y; sp = own.sp; turn = 4; n.state = 'calm'; }
    else if (g) ({ tx, ty, sp, turn } = g);
    else if (b.hunts) {
      // Before it strikes it draws back, and everyone can see it. For the last part of that it has chosen its line, and moving then is what saves you.
      if (n.state === 'coil') { sp = n.aims ? 0 : -base * 0.5 /* round 10: an aimer holds its ground in the crouch */; turn = 2.4; if (!alive) { n.state = 'calm'; n.t = 1; } else if (n.t > (n.aims ? AIM_LOCK : LOCK)) { tx = me.spine[3].x; ty = me.spine[3].y; if (n.aims) { /* round 10: where you will be when the lunge lands: your speed times the time to close, the crouch left included */ const T = min(1.2, n.t + LEAP) /* the rest of the crouch and the leap */; tx = me.spine[3].x + me.vx * T; ty = me.spine[3].y + me.vy * T; /* round 15 (the stand-in: "Better aim never asks the player for anything": in the funnel every body already wore fins or cilia when it came, and the counter line showed in 0-5% of runs): it reads a fast turner. On a body with fins or cilia it aims to the side that body faces, where a late break would carry it; a lateral line feels its crouch. The crosshair shows it: don't dash the way you face (hold, or turn back), or grow a lateral line, which feels its crouch and turns with it. */ if (this.wears(['flaps', 'paddle', 'cilia', 'ribbon']) && !this.wears(['lateral'])) { const lx = tx - n.x, ly = ty - n.y, q = hypot(lx, ly) || 1, px = -ly / q, py = lx / q, side = cos(me.a) * px + sin(me.a) * py >= 0 ? 1 : -1, R = 70 + me.len * 0.6; tx += px * side * R; ty += py * side * R; if (n.t <= AIM_LOCK + 0.05 && this.time - (this.payAt['read'] ?? -99) > 20) { this.payAt['read'] = this.time; this.evs.push({ k: 'note', x: tx, y: ty - 56, t: "it reads your turn: don't dash the way you face" }); } } n.strike = { x: tx, y: ty }; } } else { tx = n.x + cos(n.a) * 300; ty = n.y + sin(n.a) * 300; n.w *= 0.8; } if (n.t <= 0 && n.state === 'coil' && this.inkLaunch(n)) { /* round 14: inked as it launched */ } else if (n.t <= 0 && n.state === 'coil') { if (n.crush && alive && hypot(me.x - n.x, me.y - n.y) < 420) this.crushTry++; n.state = 'lunge'; const S = n.strike; n.strike = undefined; n.t = 0.62; /* round 10: an aimed lunge is a leap to the locked strike point, there in LEAP s whatever the distance (up to 700): where you were going when it locked */ if (n.aims && S) { const h = n.spine[0], q = hypot(S.x - h.x, S.y - h.y); n.a = atan2(S.y - h.y, S.x - h.x); n.leap = clamp(min(q, 700) / LEAP, 1250, 1500) /* faster than your dash: on its line you are run down */; n.mark = { x: S.x, y: S.y }; n.t = LEAP + 0.45 /* and on past the point, along the line */; n.vx = cos(n.a) * n.leap; n.vy = sin(n.a) * n.leap; n.w = 0; } else { const v = base * 1.5 * D.speed; n.vx = cos(n.a) * v; n.vy = sin(n.a) * v; } } }
      else if (n.state === 'lunge') { sp = base * 2.35 * D.speed; /* round 10: Better aim was a level that let every hunter home in mid-lunge (turn 1.3 + 0.6 a level): a number. Now a hunter that carries it aims AHEAD in its crouch and lunges straight there, a little faster: run straight and it meets you, break sideways after it locks and it misses. The others keep the old sharpening (they home a little inside the lunge, as on round 9): taking it away made the sea easier (bots 38-39 of 48 against 31). */ const aim = n.aims ? 0 : this.has('aim'); turn = 1.3 + 0.6 * aim; tx = n.x + cos(n.a) * 100; ty = n.y + sin(n.a) * 100; if (aim && alive) { tx = me.spine[3].x; ty = me.spine[3].y; } if (n.leap) { sp = n.leap; turn = 0; const h = n.spine[0], off = angDiff(atan2(me.spine[3].y - h.y, me.spine[3].x - h.x), n.a); const homing = alive && abs(off) < (me.dashT > 0 && this.wears(['flaps', 'paddle', 'cilia', 'ribbon']) ? 0.1 : 0.6) /* round 13: fins or cilia turn you out of its cone at once */; if (n.mark) { const M = n.mark; if (homing) n.mark = undefined; else if ((h.x - M.x) * cos(n.a) + (h.y - M.y) * sin(n.a) > 0) { n.mark = undefined; /* round 13: it flies through its crosshair and you are not there: shown where it happens, beside you, not 1,400 px on at the end of the leap */ if (alive) { this.evs.push({ k: 'pay', kind: 'overshoot', x: M.x, y: M.y, a: n.a }); if (this.wears(['flaps', 'paddle', 'cilia', 'ribbon']) && this.time - (this.payAt['overshoot'] ?? -99) > 14) { this.payAt['overshoot'] = this.time; this.evs.push({ k: 'note', x: M.x, y: M.y + 50, t: 'it overshot: your turn beat its aim' }); } } } } if (homing) { tx = me.spine[3].x; ty = me.spine[3].y; n.a += off; n.w = 0; turn = 0; sp = min(n.leap, max(320, hypot(tx - h.x, ty - h.y) * 6)) /* it closes in as a strike lands, rather than flying past */; } } /* the leap homes on you while you are in the cone ahead of it (0.6 rad each side): a straight run stays in it and is caught; a break to the side leaves it, and the leap flies on */ if (n.t <= 0) { n.leap = undefined; n.mark = undefined; n.state = 'tired'; n.t = ((n.apex ? 1.7 : 2.1) - 0.2 * aim) * (n.apex && this.tier === 0 ? FIRST_SPENT : 1); if (alive && d < n.len * 0.5 + 260) { this.push('aim', 0.8); if (!n.apex) this.dodged(n); } } }
      else if (n.state === 'tired') { sp = base * 0.22; if (n.t <= 0) { n.state = 'calm'; n.t = 1; } }
      else if (n.state === 'flee') { tx = n.x - dx; ty = n.y - dy; sp = base * (n.cowed && n.t < 0.6 ? 0.95 : 1.2); if (n.cowed) { const off = angDiff(atan2(ty - n.y, tx - n.x), n.a); turn = 5; if (abs(off) > 1.2) { sp *= -0.25; const a = n.a + (n.id % 2 ? 1.5 : -1.5) * (abs(off) > 2.6 ? 1 : 0) + (abs(off) > 2.6 ? 0 : off); tx = n.x + cos(a) * 300; ty = n.y + sin(a) * 300; } } if (n.t <= 0) n.state = 'calm'; }
      else if (alive && d < 310 + n.len * 0.3 && this.fears(n)) { n.state = 'flee'; n.t = 1.6; n.prey = undefined; tx = n.x - dx; ty = n.y - dy; if (!n.cowed) { n.cowed = true; this.evs.push({ k: 'runs', b, was: !!n.was }); } }
      else if (alive && n.peace <= 0 && d < sight * (n.state === 'hunt' ? 1.5 : 1) && (n.apex ? mine < 2 : !this.harmless(n))) {
        if (n.state !== 'hunt') { n.state = 'hunt'; if (n.seen <= 0) this.evs.push(n.apex ? { k: 'giant', b } : { k: 'alarm', b }); }
        n.seen = 6; const aim = me.spine[4]; tx = aim.x + me.vx * 0.25; ty = aim.y + me.vy * 0.25; sp = base * 1.06 * D.speed;
        // A giant fights in its own way only, except a digger whose prey is too far above the sand to come up under.
        if ((!n.apex || (STYLE[b.id] === 'burrow' && me.y <= FLOOR - 950)) && d < n.len * 0.5 + 170 && abs(angDiff(atan2(ty - n.y, tx - n.x), n.a)) < 0.4) { n.state = 'coil'; n.t = this.coil + (n.aims ? 0.4 : 0) /* round 10: an aimer crouches longer, and locks AIM_LOCK before it strikes: the line shows where */; n.seen = 6; this.evs.push({ k: 'coil', b }); if (n.aims && this.time - (this.aimAt ?? -99) > 14) { this.aimAt = this.time; this.evs.push({ k: 'note', x: me.x, y: me.y + me.len * 0.4 + 46, t: 'it aims ahead: turn late' }); } }
      } else {
        n.state = 'calm'; const to = follow(this, n); if (to) { tx = to.x; ty = to.y; sp = base; }
        // Round 118 (round 118's critic: "for 50 s the first sea has no threat at all"; the bot found the giant never within 600 of it in half its runs):
        // in the first sea a giant that cannot see you leaves small prey and drifts your way, slowly, until it can.
        // Round 122 (round 122's cold critic: "the giant can be skipped by accident ... either bring it to me or make leaving depend on it"): from 70% eaten, until it has gone for you once, it comes at full speed.
        else if (n.apex && (this.tier === 0 || this.bout?.id === n.id) && alive && n.peace <= 0 && d > sight * 0.9) { n.prey = undefined; tx = me.x - dx / d * 300; ty = me.y - dy / d * 300; sp = base * (this.waitsForGiant() || this.bout?.id === n.id ? 1.6 /* round 124: a full sea waits on it: faster than a worm that swims away (seed 4 fled for 7 s at 1.15) */ : !this.giantMet && this.growth >= this.need * 0.7 ? 1.15 : 0.7); }
        else if (!n.prey || n.prey.hp <= 0 || hypot(n.prey.x - n.x, n.prey.y - n.y) > 700) n.prey = random() < dt * 0.35 ? this.npcs.find((o) => o !== n && !o.b.hunts && o.b.life !== 'fixed' && !o.hard && o.len < n.len * 0.8 && hypot(o.x - n.x, o.y - n.y) < 520) : undefined;
        if (to) { /* at the carcass */ } else if (n.prey) { tx = n.prey.x; ty = n.prey.y; sp = base * 1.05; n.prey.state = 'flee'; n.prey.t = 1; n.prey.from = { x: n.x, y: n.y }; n.prey.tx = n.prey.x * 2 - n.x; n.prey.ty = n.prey.y * 2 - n.y; if (this.touch(n.prey, n.x + cos(n.a) * n.len * 0.45, n.y + sin(n.a) * n.len * 0.45, n.len * 0.13) && n.bite <= 0) { n.bite = 0.8; this.evs.push({ k: 'bite', x: n.prey.x, y: n.prey.y, n: 1, by: 'other', blood: n.prey.b.blood }); this.harm(n.prey, 2.5, false, n.a); n.peace = 3; } }
        else if (n.t <= 0) this.wander(n);
      }
    } else if (n.line && (march = marchStep(this, n, base))) { ({ tx, ty, sp, turn } = march); /* blind: what it cannot touch, it does not run from */ } else {
      // A grazer cuts a lane through the shoal. Only swimmers in that lane
      // surrender their feeding patch. The rest can be taken on a second pass.
      if (alive && me.st.plant && me.dashT > 0 && d < 115 && this.feeding(n)) {
        n.feedingAt = this.time + 30; if (n.herd) return;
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
      else if (n.herd) { const a = n.id * 2.4, q = me.spine[7]; tx = q.x + cos(a) * (95 + n.id % 3 * 34) + cos(me.a) * (this.rush > 0 ? 160 : 40); ty = q.y + sin(a) * (80 + n.id % 2 * 30); const gap = hypot(tx - n.x, ty - n.y); sp = min(this.rush > 0 ? 620 : 330, 40 + gap * 1.5); turn = 5; if (d > 900) n.herd = false; }
      else if (n.nose) { const to = follow(this, n); if (to) { tx = to.x; ty = to.y; sp = base * 1.15; turn = 3.4; } }
      else if (lead) { const c = cos(lead.a), q = sin(lead.a); tx = lead.x + n.ox! * c - n.oy! * q + c * 70; ty = lead.y + n.ox! * q + n.oy! * c + q * 70; const gap = hypot(tx - n.x, ty - n.y); sp = base * clamp(((lead.brisk ?? 0) > 0 ? 0.95 : 0.5) + (gap - 70) / 260, 0.3, 1.2); turn = 3; }
      else if (n.t <= 0) { this.wander(n); if (n.kin) { n.t = rnd(5, 9); n.tx = n.x + (random() < 0.8 ? sign(cos(n.a)) : -sign(cos(n.a))) * rnd(500, 1000); } }
      if (n.kin && !lead && n.state === 'calm') { sp = base * ((n.brisk ?? 0) > 0 ? 1 : 0.55); n.brisk = max(0, (n.brisk ?? 0) - dt); }
    }
    /* Jan 2 2027: a shelled prey whose shell just turned your bite clamps shut, its shell to you, turning slowly as you circle */ if ((n.shut ?? 0) > this.time && b.life !== 'drift') { tx = me.x; ty = me.y; sp = 0; turn = 1.5; }
    if (b.life === 'drift') { sp *= 0.5; turn = 1; }
    if ((n.soft ?? 0) > this.time) sp *= 0.55; /* Dec 26 2026: fresh out of its old skin, it can barely move */
    if (b.life === 'crawl') { const g = FLOOR - n.len * RATIO[b.id] * 0.42; if (!b.hunts || n.state === 'calm' || n.state === 'tired') ty = g + (n.state === 'flee' ? -120 : 0); else sp *= 0.95; if (!b.hunts) sp *= 0.6; if (n.y > g) { n.y = g; n.vy = min(0, n.vy); } }
    if (n.slow > 0) sp *= 0.5;
    if (n === this.lure || n === this.bait) sp *= 0.3;
    const k = min(1, dt * 3.2), walks = b.life === 'crawl' && !(b.hunts && n.state !== 'calm' && n.state !== 'tired');
    if (b.life === 'drift') {
      // Drifters have no front to speak of: the water takes them either way, and they never turn round.
      const go = tx - n.x, lean = clamp(n.vx / 260, -0.16, 0.16), flat = n.d > 0 ? 0 : PI; n.a += angDiff(flat + lean, n.a) * min(1, dt * 2); n.roll = n.d;
      n.vx += (sign(go) * min(sp, abs(go)) - n.vx) * k; n.vy += (clamp((ty - n.y) * 0.6, -30, 30) * (n === this.lure || n === this.bait ? 0.3 : 1) /* round 110: a held drifter bobs slowly too */ - n.vy) * k; n.x += n.vx * dt; n.y = clamp(n.y + n.vy * dt, TOP + 40, FLOOR - n.len * RATIO[b.id] * 0.3); this.lay(n);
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
  dodged(n: Npc) { const me = this.me; this.tell('dodge'); if (this.m('reflex')) this.t.blow = 3; bondFx(this, 'dodge', { n, x: me.x, y: me.y }); me.breath = min(1, me.breath + 0.34); n.t += 0.5; if (!me.st.hunts) { n.peace = 6; } this.evs.push({ k: 'dodge', x: me.x, y: me.y }); }
  wander(n: Npc) { n.t = rnd(2, 6); const a = rnd(0, 6.28), d = rnd(150, 520); n.tx = n.x + cos(a) * d; n.ty = clamp(n.y + sin(a) * d * 0.6, max(TOP, this.lid) + 150, min(FLOOR - 160, this.anoxia - 120)); }

  /** Hunters' mouths on you and yours; your spines on everybody. */
  /** Jan 2 2027: an animal that hurts by touch alone (a jelly's tentacles, a rooted spiny one) */ static stinger(n: Npc) { return !!n.b.spiny && !n.frozen && (n.b.life === 'fixed' || n.b.life === 'drift'); }
  contacts(dt: number) {
    const bodies = this.deadT > 0 ? this.brood : [this.me, ...this.brood];
    for (const n of this.npcs) {
      if (n.hp <= 0 || n.puppet || n.after || n.leave) continue;
      const stings = Sim.stinger(n);
      if (!n.b.hunts && !stings && !this.me.st.spines && !this.me.st.helmet && !this.m('ram')) continue;
      for (const c of bodies) {
        if (!c.alive || abs(c.x - n.x) > n.len + c.len || abs(c.y - n.y) > n.len + c.len) continue;
        if (stings && n.stun <= 0 && n.bite <= 0 && !(c === this.me && this.time < this.clearTo) /* Jan 2 2027: the peace after a take-over (round 137) holds for stingers too */ && this.touch(n, c.x, c.y, 5)) { n.bite = 1.2; if (n.b.life === 'drift') { /* Jan 2 2027: thrown clear of the tentacles, so a second sting means swimming back in (the 190 every hit gives left you inside a big bell) */ const a = atan2(c.y - n.y, c.x - n.x); c.vx += cos(a) * 300; c.vy += sin(a) * 300; } this.hurt(c, 1, n.b.name, n.x, n.y, true, undefined, n.b.life === 'fixed' /* Jan 1 2027 (a newcomer run in real time: the line died out in its second sea, three of its four deaths to Chancelloria and Eccentrotheca, rooted spiny animals it was eating): round 137's rule that a spiny meal never takes the last of you holds for the touch of a rooted one too; a drifting jelly's sting still can */); }
        if (n.b.hunts && n.bite <= 0 && n.stun <= 0 && (n.state === 'lunge' || n.state === 'hunt')) {
          const mx = n.spine[0].x - cos(n.a) * n.len * 0.06, my = n.spine[0].y - sin(n.a) * n.len * 0.06, r = clamp(n.len * RATIO[n.b.id] * 0.36, 12, 70);
          const hit = c.spine.find((p, i) => i % 2 === 0 && hypot(p.x - mx, p.y - my) < r + c.len * 0.06);
          /* round 13: a crushing lunge that meets you mid-dash while you wear a jet or pigment bites a cloud of ink: it loses you (tired, blind for a while) */
          if (hit && c === this.me && n.crush && n.state === 'lunge') this.crushLand[this.wears(['siphon', 'pigment']) ? 'worn' : 'bare']++;
          if (hit && c === this.me && n.crush && n.state === 'lunge' && (this.wears(['ink']) || (this.wears(['siphon', 'pigment']) && !n.learned)) && (c.dashT > 0 || (c.breath >= 0.34 && this.time - (this.payAt['reflex'] ?? -99) > 5))) { /* round 14 (the stand-in: "check the arms race happens in a real run"): in counted runs by bots that build what the panel names, the jet or pigment was built in 64% of runs where crushing jaws came, and the ink fired in 16%: it needed a dash at the very instant the lunge landed. Now the ink squirts by reflex when the bite lands and jets you clear, for the breath of one dash, once in 5 s (a second lunge lands); a dash you time yourself costs nothing more */ if (!this.wears(['ink'])) n.learned = true; if (c.dashT <= 0) { this.payAt['reflex'] = this.time; c.breath -= 0.34; c.dashT = 0.42; const q = hypot(c.x - n.x, c.y - n.y) || 1; c.vx += (c.x - n.x) / q * 260; c.vy += (c.y - n.y) / q * 260; } n.bite = 1.6; n.state = 'tired'; n.t = 2.2; n.seen = 0; n.leap = undefined; n.vx *= 0.3; n.vy *= 0.3; this.evs.push({ k: 'pay', kind: 'ink', x: c.spine[c.spine.length - 1].x, y: c.spine[c.spine.length - 1].y, a: n.a + Math.PI }); if (this.time - (this.payAt['ink'] ?? -99) > 14) { this.payAt['ink'] = this.time; this.evs.push({ k: 'note', x: c.x, y: c.y + c.len * 0.4 + 46, t: 'ink: it bit the cloud and lost you' }); } }
          else if (hit) { n.leap = undefined; n.bite = 1.1; this.hurt(c, (n.apex ? 0.88 * (n.move === 'burst' || (n.move === 'rush' && STYLE[n.b.id] !== 'dart') ? STYLE[n.b.id] === 'reach' ? 1.8 : 1.5 : 1.2) * (this.tier < 4 ? 0.85 : 1) : n.state === 'lunge' ? STRIKE : 1) * (1 + this.might * 0.14), n.b.name, mx, my, true, n); if (c.st.venom) { n.poison = max(n.poison, 2.2 * c.st.venom); } if (n.state === 'lunge') { n.state = 'tired'; n.t = 1.9; } }
        }
        if (c !== this.me) continue;
        if (c.st.helmet && c.dashT > 0 && n.b.life !== 'fixed' && !n.frozen && (c.cool[101] ?? 0) <= 0 && this.touch(n, c.x, c.y, 16)) { c.cool[101] = 0.6; n.stun = max(n.stun, (n.apex ? 0.5 : 1.2) + 0.15 * c.st.helmet); this.harm(n, 0.8 * c.st.helmet / 1.8, true, c.a, 'swift'); this.evs.push({ k: 'note', x: n.x, y: n.y - 30, t: 'stunned' }); }
        if (this.m('ram') && c.dashT > 0 && n.b.life !== 'fixed' && !n.frozen && (c.cool[103] ?? 0) <= 0 && this.touch(n, c.x, c.y, 14)) { const k = this.pair('cannon') ? 2 : 1; c.cool[103] = 0.4; if (k > 1) c.breath = min(1, c.breath + 0.41); n.stun = max(n.stun, n.apex ? 0.3 : 0.9); const q = (1.6 + this.tier * 0.75) * k * this.bulk; this.evs.push({ k: 'bite', x: c.x, y: c.y, n: q, by: 'you', blood: n.b.blood }); this.harm(n, q, true, c.a, 'swift'); }
        live(c.g).forEach((p, i) => {
          if (p.k !== 'spine' || (c.cool[i] ?? 0) > 0 || n.hp <= 0 || n.frozen || n.b.life === 'fixed') return;
          const a = this.at(c, p.s, p.side), L = c.len * 0.2 * SCALE[p.size], dir = a.n + p.rot * c.roll;
          if (this.touch(n, a.x + cos(dir) * L, a.y + sin(dir) * L, 5)) { c.cool[i] = 0.7; const ram = c.dashT > 0 && c.st.kits.has('ram'), dmg = (c.dashT > 0 ? 1.34 : 0.67) * (ram ? 1.6 : 1) * POWER[p.size] * (n.hard && !ram ? [0, 0.2, 0.6, 0.9, 1][p.size] : 1); this.evs.push({ k: 'bite', x: a.x + cos(dir) * L, y: a.y + sin(dir) * L, n: dmg, by: 'arm', blood: n.b.blood }); this.tell('spine'); this.harm(n, dmg * c.st.arms, true, dir, c.dashT > 0 ? 'swift' : 'shell'); if (n.hp <= 0) this.tell('armkill'); bondFx(this, 'bite', { n, x: n.x, y: n.y }); }
        });
      }
    }
  }
  /** round 13: a quick prey (the sea's Quick prey answer) cramps: no more sprinting, said once in a while */
  cramp(n: Npc) { if (!n.quick || n.immune) return; n.quick = false; n.slow = max(n.slow, 1.5); this.evs.push({ k: 'pay', kind: 'cramp', x: n.x, y: n.y, a: n.a }); if (this.time - (this.payAt['cramp'] ?? -99) > 14) { this.payAt['cramp'] = this.time; this.evs.push({ k: 'note', x: n.x, y: n.y + n.len * 0.5 + 34, t: 'cramped: it cannot sprint' }); } }
  discharge() {
    const c = this.me; if (!c.st.shock || c.charge < 1) return; c.charge = 0; this.spark(c.st.shock, true); }
  /** Everything close is stunned and burned. organ: by the part, not by a mutation. */
  spark(power: number, organ = false) {
    const c = this.me; c.shockT = 0.5; const mid = c.spine[6], r = 210 + 50 * power;
    this.evs.push({ k: 'shock', x: mid.x, y: mid.y, r });
    for (const n of this.npcs) if (n.hp > 0 && hypot(n.x - mid.x, n.y - mid.y) < r + n.len * 0.3) { if (n.frozen) continue; const tough = n.immune && !n.b.hunts ? 0.2 : 1; n.stun = (n.apex ? 1.2 : 2.4) * tough; if (n.quick && organ) this.cramp(n) /* round 13: a shock cramps a quick prey */; if (tough < 1) this.shrug(n); this.tell('stun'); if (organ && n.b.life !== 'fixed') this.count('shock', 1, 12); this.harm(n, (1.2 + power * 0.8) * tough * (organ ? 1 : 1 + this.tier * 0.2), true, atan2(n.y - mid.y, n.x - mid.x), 'hardy'); }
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
    /* round 149: the last Cambrian sea dying (Sim.dusk) */ if (this.dusk && !this.done) this.duskStep(dt);
    if (this.tier === SHORE) { const y = this.dusk ? this.dusk.floor : FLOOR - 250 - 480 * (0.5 - 0.5 * cos(this.time * 0.06)) ; this.anoxia += (y - this.anoxia) * min(1, dt * (this.dusk ? 2 : 0.3)); if (this.deadT <= 0 && me.y > this.anoxia) { me.breath = max(0, me.breath - dt * (0.55 / (1 + me.st.gills * 0.35))); if (me.breath <= 0) this.hurt(me, 1, 'the dead water', me.x, me.y + 40, false); } }
    else this.anoxia = FLOOR + 400;
    if (this.T.water.lid) {
      // It comes down slowly and goes back, and opens for good once the line has grown enough to leave.
      const y = this.shore || this.done ? TOP - 300 : TOP + 170 + 640 * (0.5 - 0.5 * cos(this.time * 0.055)); this.lid += (y - this.lid) * min(1, dt * 0.35);
      if (this.deadT <= 0 && me.y < this.lid) { me.breath = max(0, me.breath - dt * (0.55 / (1 + me.st.gills * 0.35))); if (me.breath <= 0) this.hurt(me, 1, this.T.water.lid === 'ice' ? 'the ice' : 'the open air', me.x, me.y - 40, false); }
    } else this.lid = TOP - 400;
    const ice = this.ice; if (ice && !this.done) {
      // Pressed from above by the ice and from below by the dead water, while everything starving comes for you.
      ice.t += dt; const long = 40 + 5 * ice.wave;
      if (!ice.calm) { const lo = TOP + min(1750, 1000 + 250 * ice.wave) + 120 * sin(this.time * 0.35), hi = max(lo + max(520, 820 - 70 * ice.wave), FLOOR - min(1400, 800 + 200 * ice.wave)); ice.lid += (lo - ice.lid) * min(1, dt * 0.3); ice.floor += (hi - ice.floor) * min(1, dt * 0.25);
        if ((ice.spawn -= dt) <= 0) { ice.spawn = max(1.4, 7 - 1.2 * ice.wave); this.starving(); }
        if (ice.t > long) { ice.calm = true; ice.t = 0; this.shore = true; if (this.run) this.run.ice = max(this.run.ice ?? 0, ice.wave); this.evs.push({ k: 'ice', on: 'calm', n: ice.wave }); } }
      else { ice.lid += (TOP - 300 - ice.lid) * min(1, dt * 0.5); ice.floor += (FLOOR + 400 - ice.floor) * min(1, dt * 0.3); if (ice.t > 30 && me.y > TOP + 400) this.wave(); }
      this.lid = ice.lid; this.anoxia = ice.floor;
      if (this.deadT <= 0 && !ice.calm && (me.y < this.lid || me.y > this.anoxia)) { me.breath = max(0, me.breath - dt * (0.55 / (1 + me.st.gills * 0.35))); if (me.breath <= 0) this.hurt(me, 1, me.y < this.lid ? 'the ice' : 'the dead water', me.x, me.y, false); }
    }
    if (this.slide) { this.slide.t += dt; const s = this.slide; s.top = s.t < 3 ? FLOOR : s.t < 8 ? FLOOR - 720 * clamp((s.t - 3) / 1.6, 0, 1) : FLOOR - 720 * clamp(1 - (s.t - 8) / 3, 0, 1); if (s.t > 3 && this.deadT <= 0 && me.y > s.top + 60) this.hurt(me, 2, 'the mudslide', me.x, me.y + 60, false); if (s.t > 3 && s.t < 8) for (const n of this.npcs) if (n.b.life !== 'fixed' && n.y > s.top + 80 && random() < dt) this.harm(n, 4, false, -1.5); if (s.t > 11) this.slide = null; }
    this.bait = null; if (this.firstShoal && !this.firstCatch && this.me.st.hunts) { let d = 380; for (const o of this.npcs) if (o.first && o.hp > 0) { const e = hypot(o.x - this.me.x, o.y - this.me.y); if (e < d) { d = e; this.bait = o; } } }
    if (!this.firstShoal && this.tier === 0 && this.time >= 4 && this.time < 30 && !this.terror && this.zoomLeft >= 1 && this.deadT <= 0) { this.firstShoal = true; this.event('school', true); }
    if ((this.nextEvent -= dt) <= 0 && !this.terror && this.zoomLeft >= 1 && this.deadT <= 0) { this.nextEvent = rnd(55, 85) * (this.run ? 0.75 : 1); if ((this.m('carrion') || this.cond === 'storm') && random() < 0.55) { this.event('carcass'); this.nextEvent *= 0.7; } else this.event(); }
    if ((this.moultT -= dt) <= 0 && this.zoomLeft >= 1) { this.moultT = this.me.st.hunts ? rnd(80, 120) : rnd(42, 66); this.moult(); }
    if (this.shore && me.y < TOP + 130 && this.deadT <= 0) { this.shore = false; const last = this.tier >= LAST; if (this.run) this.left(); if (last && this.run) { this.run.over = 'won'; this.feat('won'); } if (last) this.done = true; else this.ashore = true; this.evs.push({ k: 'end', last }); }
  }
  /** The ice begins: the last sea is grown, and instead of a way out comes the end of the Ordovician. */
  freeze() { this.ice = { wave: 0, t: 0, calm: false, spawn: 3, lid: this.lid, floor: FLOOR + 400 }; this.wave(); }
  wave() { const i = this.ice!; i.wave++; i.t = 0; i.calm = false; i.spawn = 2; this.shore = false; this.evs.push({ k: 'ice', on: 'wave', n: i.wave }); if (i.wave >= 2 && !this.terror) startTerror(this); }
  /** A hunter driven mad by the cold: it comes straight for you. */
  starving() { const me = this.me, hs = this.T.hunters.length ? this.T.hunters : this.T.peers, side = random() < 0.5 ? -1 : 1, n = this.spawn(hs[floor(random() * hs.length)], me.x + side * (this.half + 160), clamp(me.y + rnd(-200, 200), this.lid + 160, this.anoxia - 160)); n.state = 'hunt'; n.tx = me.x; n.ty = me.y; }
  /** Arthropods outgrow their skins and leave them behind. A shed one is how a grazer, who kills nothing, finds new parts. */
  moult() {
    if (this.food.some((f) => f.kind === 'part')) return; const t = this.T;
    const all = [...new Set([...t.small, ...t.peers, ...t.hunters].flatMap((i) => BEAST[i].parts))].filter((p) => !this.parts.has(p) && !this.closed(p)); if (!all.length) return;
    /* Dec 26 2026 (Collins: "I would have the floating new parts mostly next to big boss things (happened naturally and was really cool)"): three times in four it drifts by the biggest animal in reach, the giant first; a prize under its nose */
    const big = random() < 0.75 ? this.npcs.filter((n) => n.hp > 0 && !n.g && n.b.life !== 'fixed' && hypot(n.x - this.me.x, n.y - this.me.y) < 1600 && (n.apex || n.len >= 120)).sort((a, b) => (b.apex ? 1e4 : 0) + b.len - (a.apex ? 1e4 : 0) - a.len)[0] : undefined;
    if (big) { const a = random() * 2 * PI, d = big.len * 0.6 + rnd(60, 140); this.addFood('part', big.x + cos(a) * d, clamp(big.y + sin(a) * d, TOP + 200, min(FLOOR - 60, this.anoxia - 150)), { part: pick(all), vy: 6, life: 70 }); return; }
    this.addFood('part', this.me.x + (random() < 0.5 ? -1 : 1) * (this.me.st.hunts ? rnd(600, 1000) : rnd(380, 640)), clamp(this.me.y + rnd(-250, 250), TOP + 200, min(FLOOR - 60, this.anoxia - 150)), { part: pick(all), vy: 6, life: 55 });
  }
  /** Round 112 (R110d, the round 110 critic: "16 s of an animal hanging in mid-water with no threat and no movement"): once, early in the first sea, a shoal crosses close by; the first happening used to wait 45 s */
  firstShoal = false;
  /** Round 113: the first of the first shoal a biter catches is a feast (a ring of extra meat), once; until then the one nearest a biter's mouth is held like the hungry marker's (bait) */
  /** Round 168: the synergies already told in this run. */ synSeen = new Set<string>();
  /** Round 168 (the stand-in: "Each sea ends in a fight: put a named apex predator at the end of each sea, with its own attack pattern and a
   *  reward you pick from"): a grown sea of a run between the first and the last does not let you go until its giant has had its fight with you.
   *  Kill it and you choose a reward (main.ts boutCard); or last BOUT.hold seconds alive near it and it gives up, and you go on with nothing.
   *  The first sea has its own wait for its giant (round 122) and the last its dying water and last giant (round 149). */
  bout: { id: number; t: number; name: string; tier: number; /** round 169: you are too far from it for its clock to run */ far?: boolean; end?: 'won' | 'fled'; /** its reward chosen (routeev.ts boutCard) */ paid?: boolean; /** sea time it ended: the way opens BOUT.after s later, so what happened can be read */ at?: number } | null = null; boutDone = -1;
  boutOn() { return !!this.bout && !this.bout.end; }
  firstCatch = false; bait: Npc | null = null; /** Round 163: how long the bastion's shell still flashes after it cut a bite, and how many small animals the angler's bulb draws now (draw.ts famFx). */ famHit = 0; lured = 0;
  event(kind?: Happening, near = false) {
    const t = this.T, me = this.me, k = kind ?? pick(t.water.slides ? ['carcass', 'slide', 'bloom', 'school', 'moult'] as const : ['carcass', 'carcass', 'bloom', 'school', 'moult'] as const);
    const x = me.x + (random() < 0.5 ? -1 : 1) * rnd(420, 640);
    if (k === 'carcass') {
      const next = TIERS[min(LAST, this.tier + 1)], ids = [this.giant, ...next.hunters, next.apex], b = BEAST[pick(ids)], y = clamp(me.y - 380, TOP + 100, FLOOR - 500);
      for (let i = 0; i < 9; i++) this.addFood('meat', x + (i - 4) * 46, y + rnd(-26, 26), { beast: b.id, slice: i / 9, r: 25, vy: 26, life: 60, val: 3, a: 0 });
      const all = [...new Set([...ids, ...t.peers, ...t.hunters, ...t.small].flatMap((i) => BEAST[i].parts))].filter((p) => !this.parts.has(p) && !this.closed(p)); if (all.length) this.addFood('part', x, y, { part: pick(all), vy: 20, life: 70 });
      if (t.hunters.length) this.spawn(pick(t.hunters), x + 700, y);
    } else if (k === 'moult') { /* Dec 26 2026: the biggest animal in reach sheds its skin: for 18 s it is soft and slow, the one time a giant can be bitten like a small thing, and its old skin floats off with a part in it. Nothing big near: a carcass instead. */
      const n = this.npcs.filter((q) => q.hp > 0 && !q.g && q.b.life !== 'fixed' && q.b.life !== 'drift' && hypot(q.x - me.x, q.y - me.y) < 1400).sort((a, b) => (b.apex ? 1e4 : 0) + b.len - (a.apex ? 1e4 : 0) - a.len)[0];
      if (!n || n.len < 90) { this.event('carcass'); return; } n.soft = this.time + 18; const all = [...new Set([n.b.id, ...t.peers, ...t.hunters].flatMap((i) => BEAST[i]?.parts ?? []))].filter((p) => !this.parts.has(p) && !this.closed(p));
      if (all.length) this.addFood('part', n.x - cos(n.a) * n.len * 0.7, n.y - sin(n.a) * n.len * 0.7, { part: pick(all), vy: 8, life: 60 }); this.evs.push({ k: 'event', what: k, x: n.x, y: n.y, name: n.b.name }); return;
    } else if (k === 'slide') this.slide = { t: 0, top: FLOOR };
    else if (k === 'school') { const open = [...t.small, ...t.peers].filter((i) => BEAST[i].life === 'swim' || BEAST[i].life === 'drift'); const id = pick(open.length ? open : t.small), side = x > me.x ? 1 : -1, y = clamp(me.y, TOP + 300, FLOOR - 400); /* Jan 2 2027 (a real-time newcomer run, minute 16 in The Phosphate Shallows: the school was Maotianoascus, a comb jelly five times the player's length, 3 leaders and 20 followers packed at their own width, and the whole screen was bells: no floor, no prey, no hunter, the player a speck among them): a school of animals far bigger than you comes as a looser drift, fewer of them (three with each leader, twelve in all) and about twice as far apart, so there is water between the bells to see and swim through */ let huge = false; for (let i = 0; i < 3; i++) { const n = this.spawn(id, me.x + side * (near ? rnd(560, 720) : rnd(760, 1100)), y + (i - 1) * 150 + rnd(-40, 40)); n.a = side > 0 ? PI : 0; n.roll = n.d = -side as 1 | -1; n.len *= 0.85; if (i === 0) huge = n.len > me.len * 2.2; if (huge) n.y = clamp(y + (i - 1) * n.len * 1.3, TOP + 120, FLOOR - 160); this.lay(n); n.mx = n.x; n.my = n.y; n.tx = me.x - side * 900; n.ty = n.y; n.t = 9; this.shoal(n, huge ? 3 : i === 1 ? 8 : 6, huge ? 1.9 : 1); if (near) for (const o of this.npcs) if (o === n || o.lead === n) o.first = true; } }
    else for (let i = 0; i < 40; i++) this.addFood(i % 3 ? 'plankton' : 'algae', x + rnd(-280, 280), me.y + rnd(-230, 230), { life: 50 });
    this.evs.push({ k: 'event', what: k });
  }

  // ── Growing, mating, the next generation ──────────────────────────────────
  checkGrow() { if (this.terror) return;
    if (this.zoomLeft < 1) return; this.me.len = this.size() * this.me.g.len;
    /* round 149: halfway through a sea, the moult and its choice of a part (Sim.shed) */ if (this.run && this.shedAt !== this.tier && !this.shed && !this.fork && !this.ice && !this.mate && this.deadT <= 0 && this.growth >= this.need * (this.run.level >= 2 ? SHED_LATE : SHED_AT) /* round 151: from Hard 1 the moult comes later */) { this.shedAt = this.tier; const o = shedFor(this, random); if (o.length) { this.shed = o; this.evs.push({ k: 'shed' }); } }
    if (this.growth < this.need) return;
    /* round 122: the first sea is not left before its giant has gone for you once; it waits up to 25 s for that (the giant comes at full speed by then) */
    if (this.tier === 0 && !this.giantMet && this.deadT <= 0 && this.npcs.some((n) => n.apex && n.hp > 0)) { if (this.giantWait < 0) this.giantWait = this.time; if (this.time - this.giantWait < 25) return; }
    if (this.tier === LAST && this.run && !this.done) { if (!this.ice) this.freeze(); return; }
    /* round 149: a run's last Cambrian sea, grown, does not just let you go: it dies round you first (Sim.dusk) */ if (this.tier === SHORE && this.run && !this.done && !this.ashore) { if (!this.dusk) { this.dusk = { t: 0, spawn: 4, floor: this.anoxia, giant: false, open: false }; this.evs.push({ k: 'dusk', on: 'come' }); } return; }
    if (this.tier === SHORE || this.tier === LAST) { if (!this.done && !this.shore && !this.ashore) { this.shore = true; this.evs.push({ k: 'shore' }); } }
    else if (!this.fork) { if (this.run && this.tier > 0 && this.boutDone !== this.tier && !this.done) { if (!this.bout) this.boutStart(); return; } if (this.run) this.left(); this.offer(); }
  }
  boutStart() {
    const me = this.me; let n = this.npcs.filter((q) => q.apex && q.hp > 0).sort((a, b) => (a.b.id === this.giant ? -1 : 0) - (b.b.id === this.giant ? -1 : 0) || hypot(a.x - me.x, a.y - me.y) - hypot(b.x - me.x, b.y - me.y))[0];
    if (!n) { const side = random() < 0.5 ? -1 : 1; n = this.spawn(this.giant || this.T.giants[0], me.x + side * 950, clamp(me.y, TOP + 300, FLOOR - 300), true); }
    /* round 169 (25 bot runs: past the seventh sea a giant's health flattens while you keep growing, so the fight giants of Fezouata and the Drowned Crater died in a median 16 and 13 s, Endoceras in 6): a fight giant there is tougher */ { const k = (this.tier > 7 ? 1.1 + 0.55 * (this.tier - 7) : 1) * (BOUT_HP[n.b.id] ?? 1); n.max *= k; n.hp = n.max; }
    n.peace = 0; n.seen = max(n.seen, 3); this.bout = { id: n.id, t: 0, name: n.b.name, tier: this.tier }; this.evs.push({ k: 'bout', on: 'come', name: n.b.name, x: n.x, y: n.y });
  }
  boutStep(dt: number) {
    const B = this.bout; if (B?.end === 'won' && !B.paid) return; if (B?.end && this.time - (B.at ?? 0) < BOUT.after) return; if (B?.end) { /* over (and its card answered: the sea steps only in play): the way on opens */ if (this.boutDone === this.tier && !this.fork && !this.shed && this.growth >= this.need && this.deadT <= 0) this.checkGrow(); return; } if (!B) return; const n = this.npcs.find((q) => q.id === B.id);
    if (!n || n.hp <= 0) { B.end = 'won'; B.at = this.time; this.boutDone = this.tier; this.evs.push({ k: 'bout', on: 'won', name: B.name, x: n?.x ?? this.me.x, y: n?.y ?? this.me.y }); return; }
    if (this.deadT > 0) return; n.peace = 0; n.seen = max(n.seen, 1);
    B.far = hypot(n.x - this.me.x, n.y - this.me.y) > BOUT.near; if (!B.far) B.t += dt; if (B.t >= BOUT.hold) { B.end = 'fled'; B.at = this.time; this.boutDone = this.tier; n.peace = 9999; n.state = 'calm'; n.move = ''; n.tx = n.x + (n.x - this.me.x) * 4; n.ty = n.y; n.t = 30; this.evs.push({ k: 'bout', on: 'fled', name: B.name, x: n.x, y: n.y }); }
  }
  /** Round 149 (the stand-in: "a draft of body parts at each moult or growth step with art cards like the cell's ... limbs, eyes, armour and
   *  mouths that change both the look and the play"): halfway through each sea of a run the animal moults, and the new skin grows one of two or
   *  three parts (shedFor), chosen by the player: it is found for good, and grows on the body now, free (its DNA is not asked at the next mating,
   *  since the body already wears it). */
  shed: PartKey[] | null = null; shedAt = -1; sheds: PartKey[] = []; /** Round 151: what the Fossil record has not opened yet (main.ts fills them for a counted run; empty, everything is open) and how many cards a moult deals. */ shutParts = new Set<PartKey>(); shutSeas = new Set<string>(); moultCards = 3; /** round 152: the rare card a danger stop dealt, to mark it */ rareCard: PartKey | null = null;
  /** Round 156 (the stand-in: "At each moult ... you place parts into slots on the creature ... Every part takes space, costs DNA"): the moult's
   *  build screen hands back the body as the player laid it out, the parts it grew from the offer, and what that cost in DNA. */
  takeBuild(g: Genome, grew: PartKey[], cost: number) { this.shed = null; for (const k of grew) { this.parts.add(k); this.sheds.push(k); } this.dna = max(0, this.dna - cost); this.banked = min(this.banked, this.dna); this.me.g = g; this.refresh(); this.me.hp = min(this.me.st.hp, this.me.hp + 1); }
  takeShed(k: PartKey | null): boolean {
    const o = this.shed; this.shed = null; if (!k || !o?.includes(k)) return false; this.parts.add(k); this.sheds.push(k); const g = shedFit(this.me.g, this.tier, k); if (!g) return false;
    this.me.g = g; this.refresh(); this.me.hp = min(this.me.st.hp, this.me.hp + 1); return true;
  }
  /** Round 149 (the stand-in: the Cambrian needs "a finale that is a real climax"): the end of the Cambrian, as it was (the SPICE event: the deep
   *  water lost its oxygen and the trilobites died back), in three parts. The dead water rises from below and the starving hunters come; then
   *  the last giant (a terror, with its own way to beat it); only when it has gone does the way up to the light open, and the dead water keeps
   *  rising under you while you swim for it. Reaching the light is the end of the Cambrian (the shore screen). */
  dusk: { t: number; spawn: number; floor: number; giant: boolean; open: boolean; from?: number; /** round 150: seconds until the last giant comes back after it killed you */ back?: number; /** round 150: the last giant escaped or beaten */ past?: boolean } | null = null;
  /** Round 150, FOR TESTING ONLY (armsrace.finale, tests): walk a run's line to the last Cambrian sea as a player would at each sea (a moult part, a drafted mutation, the first way on), then stand grown there, so the dying sea begins at once. */
  /** Round 153, FOR TESTING ONLY: on to this sea, the first way each time, with no moult or mutation on the way (so a test's body is the one
   *  it gave), and a quiet start there. */
  toSea(t: number) {
    while (this.tier < t) { if (this.run) this.run.draft = null; this.evolve(); const T = SITES[this.tier + 1][0]; this.go({ site: 0, giant: T.giants[0] }); if (this.run) { this.run.draft = null; this.run.arrive = undefined; } }
    this.fork = null; this.shed = null; this.mate = null; this.npcs = []; this.food = []; this.populate(true); this.populateFood(true); this.me.st = this.stat(this.me.g); this.me.hp = this.me.st.hp; this.quiet = 999; this.nextEvent = 999; this.terrorIn = 999; this.zoomLeft = 1 /* round 154: settled at its size now, as toLastSea does, so a test's before and after shots are at one scale */; this.evs = [];
  }
  toLastSea() {
    while (this.tier < SHORE) {
      if (this.run) { this.shed = shedFor(this, random); this.takeShed(this.shed[0] ?? null); }
      if (this.run) { this.run.draft = null; this.run.owed = ['sea']; this.deal(); if (this.run.draft) this.take((this.run.draft as { picks: MutKey[] }).picks[0]); }
      this.evolve(); const t = SITES[this.tier + 1][0]; this.go({ site: 0, giant: t.giants[0] });
    }
    this.fork = null; this.shed = null; this.mate = null; this.npcs = []; this.food = []; this.populate(true); this.populateFood(true); this.me.st = this.stat(this.me.g); this.me.hp = this.me.st.hp; this.shedAt = SHORE; this.zoomLeft = 1; this.quiet = 999; this.nextEvent = 999; this.terrorIn = 999; this.growth = this.need; this.evs = [];
  }
  duskStep(dt: number) {
    const D = this.dusk!; D.t += dt;
    const me = this.me; /* the dead water closes in under you (from 1,400 below to DUSK.below over half a minute), so it is always in sight */ const near = clamp(this.halfV * DUSK.edge, 180, DUSK.below) /* round 150: its edge in the bottom third of the screen (two thirds of the way from the middle to the bottom), so the danger is in frame */, under = me.y + max(near, 1100 - 60 * D.t) /* in frame by about 13 s */;
    /* round 150: before the way opens the shallows are choked (an algal bloom, DUSK.cap under the surface): it pushes you back down, so the way up is a real climb with the dead water under you */ if (!D.open && me.y < TOP + DUSK.cap) { me.vy += (TOP + DUSK.cap - me.y) * 9 * dt; if (me.vy < 0) me.vy *= 1 - min(1, 6 * dt); if (me.y < TOP + DUSK.cap - 140) me.y = TOP + DUSK.cap - 140; }
    if (!D.open) { const hi = max(TOP + 700, min(FLOOR - min(DUSK.rise, 250 + 22 * D.t), under)); D.floor += (hi - D.floor) * min(1, dt * (hi < D.floor ? 3 : 0.25));
      if ((D.spawn -= dt) <= 0) { D.spawn = max(DUSK.most, DUSK.every - D.t * 0.05); this.starving(); }
      if (!D.giant && D.t > DUSK.giant) { D.giant = true; if (!this.terror) startTerror(this, 'chase') /* the enormous hunter: it comes for you across the screen */; this.evs.push({ k: 'dusk', on: 'giant' }); }
      /* round 150: a death sends a giant away; the last one comes back 6 s after you hatch again, and only escaping or beating it counts */ if (D.giant && !D.past && !this.terror) { if (this.deadT > 0) D.back = 6; else if (D.back !== undefined) { if ((D.back -= dt) <= 0) { D.back = undefined; startTerror(this, 'chase') /* round 151: no second "found you" banner when it comes back */; } } else D.past = true; }
      if (D.past && !this.terror && D.t > DUSK.open) { D.open = true; D.from = me.y; this.shore = true; this.evs.push({ k: 'dusk', on: 'open' }); } }
    else D.floor = max(TOP + 700, min(D.floor - dt * DUSK.chase, me.y + near));
  }
  /** The ways on. Not the giant just left behind, and not the same one twice, or the choice is not a choice. */
  offer() {
    this.evolve();
    /* round 152: a run with a route map takes its ways on from the map's stops joined to where it is */ const M = this.run?.map; if (M && this.tier < M.cols) { const ways = mapChoices(M).map((n) => { const [site, giant] = n.key.split(':'); return { site: +site, giant, cond: n.sub as CondKey, node: n.id }; }); if (ways.length > 1) { this.fork = ways; this.run!.owed.push(this.cond === 'two' ? 'rare' : 'sea'); this.deal(); this.evs.push({ k: 'fork' }); } else this.go(ways[0]); return; }
    const opts: Way[] = []; SITES[this.tier + 1].forEach((t, site) => { if (this.shutSeas.has(t.title)) return /* round 151: a sea not yet bought in the Fossil record */; const near = t.giants.filter((g) => g !== this.giant && !opts.some((o) => o.giant === g)), far = t.giants.filter((g) => !opts.some((o) => o.giant === g)); opts.push({ site, giant: pick(near.length ? near : far.length ? far : t.giants) }); });
    if (this.run) this.weather(opts);
    if (opts.length > 1) { this.fork = opts; if (this.run) { this.run.owed.push(this.cond === 'two' ? 'rare' : 'sea'); this.deal(); } this.evs.push({ k: 'fork' }); } else this.go(opts[0]);
  }
  /** What the sea just left leaves on the line: one build in an empty layer, chosen by how it was lived, free (a gift: it costs nothing and
   *  sells for nothing), and the colour drifting. The crossing shows the body before it beside the body now. */
  evolve() {
    const L = this.lifeIn, g = this.me.g, T = this.tier, before = cloneGenome(g), food = L.plant + L.meat || 1, on = L.floor / (L.floor + L.open || 1), want: [Layer, string, string, Lived][] = [];
    if (L.bit >= 8) want.push(['cover', 'armor', `you were bitten ${L.bit} times`, 'bites'], ['cover', 'scales', `you were bitten ${L.bit} times`, 'bites']);
    if (on >= 0.55) want.push(['sides', 'leg', 'most of your time there was on the floor', 'floor']); else if (L.plant / food >= 0.7) want.push(['sides', 'frond', 'you lived on plankton', 'plankton']); else if (L.meat / food >= 0.6) want.push(['sides', 'lobe', 'you hunted', 'hunt']); else want.push(['sides', 'lobe', 'you swam the open water', 'open']);
    if (L.bit >= 4) want.push(['shell', 'dome', `you were bitten ${L.bit} times`, 'bites']);
    /* Round 38: the colour is camouflage (select.ts): toward the colour of where the line lived, faster the more hunters found it. Every
       change is told as who lived (Collins: "tell the player in one short line what their sea selected for"). */
    const w = want.find(([l, k]) => !g[l] && BUILD[l + ':' + k] && BUILD[l + ':' + k].tier <= T);
    /* Round 38: an animal that never mated is drawn as its painting, which wears no build: a gift on it was invisible, so a kid who mostly swims
       saw nothing change. The gift makes it the built body the first mating would have made, wearing the gift. */
    if (w) for (const b of [this.me, ...this.brood]) if (b.g.first) b.g = oval(b.g, T);
    const c = camouflage(this.me.g, this.T.bg, on >= 0.55, L.bit);
    for (const b of [this.me, ...this.brood]) { b.g.hue = c.hue; if (w) { b.g[w[0]] = w[1]; b.g.gift = [...(b.g.gift ?? []).filter((x) => !x.startsWith(w[0] + ':')), w[0] + ':' + w[1]]; } b.st = this.stat(b.g); }
    const built = w && builtLine(BUILD[w[0] + ':' + w[1]].name, w[3], L.bit), name = w && BUILD[w[0] + ':' + w[1]].name.toLowerCase();
    const changes: Change[] = [...(built ? [{ short: built.short, why: built.why, part: w![0] + ':' + w![1], kid: built.kid, how: built.how }] : []), ...(c.moved ? [{ short: c.short, why: c.why, kid: c.kid, how: 'eat' as const, moved: c.moved }] : [])];
    this.mark = { what: built ? 'the first rough ' + name + (c.moved ? ' and a ' + c.colour + ' colour' : '') : c.moved ? 'a ' + c.colour + ' colour' : 'no change: it already fitted', same: !built && !c.moved, why: built ? w![2] : c.moved ? 'hunters found the ones that stood out' : c.why, before, lines: [...(built ? [built.line] : []), c.line], changes, sea: this.T.title, tier: T };
    this.marks.push({ tier: T, sea: this.T.title, changes, lines: this.mark.lines });
  }
  /** From the end of the Cambrian into the next age. */
  onward() { if (!this.ashore) return; this.ashore = false; this.offer(); }
  /** On into the next sea. What answered the player mostly stays behind with the animals that grew it. */
  go(w: Way) {
    this.me.scars = undefined; this.fork = null; this.dusk = null /* round 149 */; this.bout = null /* round 168 */; this.tier++; this.terror = null; this.terrorIn = 12 + random() * 22; this.tell('sea', this.tier + 1); this.ire = this.rush = this.dread = 0; this.scents = []; this.mines = []; this.shots = []; this.sites[this.tier] = w.site; this.giant = w.giant; if (this.run?.map && w.node !== undefined) { const n = mapTake(this.run.map, w.node); if (n.kind !== 'way') this.run.arrive = n.id; if (n.kind === 'danger') this.run.rareShed = true; } if (this.run) { this.run.conds[this.tier] = w.cond ?? 'calm'; Object.assign(this.t, { sea: 0, wounded: false, spark: 0 }); if (this.m('cuckoo')) this.lay1(); } for (const k of Object.keys(this.answers) as AnswerKey[]) { this.answers[k] = max(0, this.has(k) - 1); if (!this.answers[k]) delete this.answers[k]; }
    this.growth = this.m('yolk') ? this.need * (this.pair('ready') ? 0.36 : 0.2) : 0; if (this.run) this.run.again = 0; this.zoomLeft = 100 / 150 * 0.72; this.quiet = 25; this.lifeIn = { bit: 0, floor: 0, open: 0, plant: 0, meat: 0 }; this.me.st = this.stat(this.me.g); this.me.hp = this.me.st.hp; for (const b of this.brood) b.st = this.stat(b.g); this.evs.push({ k: 'grow', tier: this.tier }); this.wearCrown(); 
  }
  /** A generation has passed for the sea as well: the strongest habit since the last one is answered, and an answer nobody needs any more fades. */
  /** Jan 2 2027 (the stand-in, round 8: make each answer "make the player hunt in a different way, at full strength"). Immunity was a number: every prey took
   *  27% less from poison and from a shock for each level, so a stinger still stung and waited, a little longer. Now the ones that carry it (35/60/85% of new
   *  prey, as a shell) shake a sting or a shock off: 0.6 s of shaking, then they bolt. A sting no longer kills; it only opens the moment to bite. */
  shrug(n: Npc) {
    const fresh = (n.shrug ?? 0) < this.time; n.shrug = this.time + 1.2; if (!fresh) return; n.stun = max(n.stun, 0.6); n.state = 'flee'; n.t = max(n.t, 2.2); this.push('hardy', 0.4);
    this.evs.push({ k: 'shrug', x: n.x, y: n.y }); if (this.time - (this.shrugAt ?? -99) > 10) { this.shrugAt = this.time; this.evs.push({ k: 'note', x: n.x, y: n.y + n.len * 0.5 + 34, t: 'immune: bite it now' }); }
  }
  respond() {
    /* Jan 2 2027 (the stand-in, round 9: bots won 26 of 48 on 9fceb62d, 35-40 now; "pull wins back toward the baseline"). Measured: the hunters' answers (aim, crack)
     * were raised 0.04 and 0 times a run. One answer was raised a mating, the prey's pressure always won the pick, and every answer wiped all pressure, so a
     * dodge-and-bite line was never answered by its hunters. Now the sea answers on both sides: at most one prey answer and one hunters' answer a mating, and only
     * the raised answer's pressure is spent. */
    /* round 16 (the stand-in: keep Fair near 26 wins of 48; with every counter now worn and paying off, the panel-reading bots won 36-37): an answer the line has beaten, wearing its counter, escalates sooner (4 + 3 a level, not 7 + 5) and does not fade. The arms race goes on: more of them carry it, and the counter keeps mattering. */
    const on = live(this.me.g), beaten = (k: AnswerKey) => this.has(k) > 0 && !!ASKS[k]?.some((p) => on.some((q) => q.k === p)), need = (k: AnswerKey) => beaten(k) ? 4 + 3 * this.has(k) : 7 + 5 * this.has(k);
    const pick = (ks: AnswerKey[]) => ks.filter((k) => this.has(k) < 3 && (this.press[k] ?? 0) >= need(k)).sort((a, b) => (this.press[b] ?? 0) / need(b) - (this.press[a] ?? 0) / need(a))[0];
    const keys = ANSWERS.map((a) => a.key), hunt = (k: AnswerKey) => k === 'aim' || k === 'crack', up = pick(keys.filter((k) => !hunt(k))), upH = pick(keys.filter(hunt));
    if (upH) { this.answers[upH] = this.has(upH) + 1; delete this.press[upH]; this.evs.push({ k: 'answer', up: upH }); if (!up && this.shownAnswer !== this.tier) this.owedAnswer = upH; }
    const total = Object.values(this.press).reduce((a, v) => a + v, 0), down = total < 5 ? undefined : (Object.keys(this.answers) as AnswerKey[]).find((k) => k !== up && k !== upH && this.has(k) > 0 && !beaten(k) && (this.press[k] ?? 0) < 2.5 && !(k === 'aim' && this.has(k) <= 2 && (this.run?.level ?? 0) >= 3));
    if (up) { this.answers[up] = this.has(up) + 1; delete this.press[up]; if (this.shownAnswer !== this.tier) this.owedAnswer = up; } if (down) { this.answers[down] = this.has(down) - 1; if (!this.answers[down]) delete this.answers[down]; delete this.press[down]; }
    if (up || down) { this.evs.push({ k: 'answer', up, down }); for (const n of this.npcs) if (hypot(n.x - this.me.x, n.y - this.me.y) > 700) { n.hard = !!n.b.hard; n.spiny = !!n.b.spiny; n.quick = false; n.immune = false; n.aims = n.crush = false; n.wears = { shell: false, thorn: false }; this.adapt(n); } }
  }
  /**
   * Round 31: the answer was only a box in the editor, and the animals that grew it were put more than 700 away, so nobody saw the sea change.
   * Now, back in the water, the nearest animals that carry it are within sight and marked, and the screen names it. Once a sea at most.
   */
  showAnswer() {
    const k = this.owedAnswer; if (!k) return; this.owedAnswer = null; this.shownAnswer = this.tier; const me = this.me, near = (o: { x: number; y: number }) => hypot(o.x - me.x, o.y - me.y);
    let at: { x: number; y: number }[];
    if (k === 'toxin') { const a = this.food.filter((f) => f.kind === 'algae').sort((p, q) => near(p) - near(q)).slice(0, 4); for (const f of a) f.bad = true; at = a.map((f) => ({ x: f.x, y: f.y })); }
    else {
      const hunters = k === 'crack' || k === 'aim', pool = this.npcs.filter((n) => n.hp > 0 && !n.g && !n.apex && n.b.life !== 'fixed' && n.b.life !== 'drift' && !!n.b.hunts === hunters && n.b.id !== this.giant).sort((p, q) => near(p) * (!hunters && p.len > me.len * 1.2 ? 4 : 1) - near(q) * (!hunters && q.len > me.len * 1.2 ? 4 : 1)).slice(0, 3); // prey you could eat first, not a grazer twice your size
      pool.forEach((n, i) => {
        // Its whole shoal comes with it: a member steers back to its leader, so one moved alone swam straight home, off screen (round 31).
        if (near(n) > 400) { const a = (n.x < me.x ? PI : 0) + (i - 1) * 0.55, R = 290 + 45 * i, dx = me.x + cos(a) * R - n.x, dy = clamp(me.y + sin(a) * R, TOP + 120, FLOOR - 60) - n.y, head = n.lead ?? n;
          for (const o of this.npcs) if (o === head || o.lead === head || o === n) { o.x += dx; o.y += dy; if (o.mx !== undefined) o.mx += dx; if (o.my !== undefined) o.my += dy; for (const p of o.spine) { p.x += dx; p.y += dy; } } }
        if (k === 'shell') n.hard = n.wears.shell = true; else if (k === 'thorn') n.spiny = n.wears.thorn = true; else if (k === 'swift') n.quick = true; else if (k === 'hardy') n.immune = true; else if (k === 'aim') n.aims = true; else if (k === 'crack') n.crush = true;
        n.marked = 9;
      });
      at = pool.map((n) => ({ x: n.x, y: n.y }));
    }
    this.evs.push({ k: 'answered', key: k, at });
  }
  /** Water that runs one way and then the other, less near the floor. */
  tide(dt: number) { const v = this.T.water.tide! * sin(this.time * 0.16), low = (y: number) => clamp((FLOOR - y) / 300, 0.15, 1); for (const c of [this.me, ...this.brood]) { const d = v * low(c.y) * dt; c.x += d; for (const p of c.spine) p.x += d; } for (const f of this.food) if (f.kind !== 'mat') f.x += v * low(f.y) * dt; for (const k of this.clouds) k.x += v * dt; }

  // ── Giants ────────────────────────────────────────────────────────────────
  /** A giant's own way of fighting. It always ends spent, and that is when to bite it: for long if it missed, hardly at all if it got you. null: it swims like any hunter just now. */
  fight(n: Npc, dt: number, d: number, alive: boolean, base: number): { tx: number; ty: number; sp: number; turn: number } | 'held' | null {
    const me = this.me, style = STYLE[n.b.id] ?? 'charge', rage = n.hp < n.max * 0.5, fast = this.D.speed, to = (sp: number, turn: number, x = me.spine[3].x, y = me.spine[3].y) => ({ tx: x, ty: y, sp, turn }), on = { tx: n.x + cos(n.a) * 200, ty: n.y + sin(n.a) * 200 };
    n.tell = max(0, n.tell - dt); const spent = (t: number) => { n.move = ''; n.frozen = false; n.state = 'tired'; n.t = t * (this.m('slayer') ? 1.33 : 1) * (n.apex && this.tier === 0 ? FIRST_SPENT : 1); n.rest = (rage ? 2 : 3) * (style === 'reach' ? 0.5 : 1); return null; };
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
  /** Round 104 (R103a): what a death now would take, one rule for the death and the DNA box: the DNA not yet passed on, times the difficulty's share (Normal half, Hard all, Easy none), halved by a pouch; none with the hoard boon or a living brood. A mate's hatch passes it all on (banked). */
  atRisk() { const loose = this.m('hoard') || this.brood.some((k) => k.alive) ? 0 : max(0, this.dna - this.banked); return min(loose, Math.round(loose * this.D.lose * (this.me.st.pouch ? 0.5 : 1))); }
  call() {
    if (this.mate || this.deadT > 0 || this.zoomLeft < 1 || this.dusk /* round 150: no time to breed in a dying sea (a mate's coming also sent the last giant away) */) return; if (this.m('virgin')) { this.called = true; this.respond(); this.evs.push({ k: 'mate' }); return; } const me = this.me, a = rnd(-0.5, 0.5) + (random() < 0.5 ? 0 : PI), d = 1100;
    this.called = true; this.t.ping = 0; this.mate = this.body(bare(me.g), me.x + cos(a) * d, clamp(me.y + sin(a) * d, TOP + 200, min(FLOOR, this.anoxia) - 250), this.size()); this.evs.push({ k: 'call' });
  }
  /** Leave the editor: the new body hatches with its brood, and the DNA eaten so far is safe. */
  hatch(g: Genome) {
    this.dna -= genomeCost(g) - genomeCost(this.me.g); this.banked = this.dna; this.gen++; this.called = true; /* round 161 */ this.run?.line161?.fore.push({ stage: 'sea', at: this.T.title, end: 'Bred, and its young took over', died: false, t: this.time });
    const m = this.me; g = oval(g, this.tier); this.me = this.body(cloneGenome(g), m.x, m.y, this.size()); this.me.hurt = 2.5; this.mate = null;
    const young = this.clutch().n; const rivals = this.m('cannibal'); this.kin = rivals ? 0 : young; this.brood = rivals ? [] : Array.from({ length: max(0, young) }, (_, i) => this.young(i)); if (rivals) this.rivals(max(2, young));
    this.showAnswer();
    this.tell('gen', this.gen); this.tell('young', young); this.tell('mate'); this.tell('segs', g.segs ?? 0); this.tell('kits', this.me.st.kits.size);
    if (this.run) { if (young >= 6) this.feat('six'); if (this.me.st.kits.size >= 3) this.feat('kits'); this.t.alone = 0; if (this.gen >= 6) this.feat('old'); if (this.run.laid < this.tier && !this.m('cuckoo')) { this.run.laid = this.tier; this.lay1(); } }
    this.hist.push({ tier: this.tier, gen: this.gen, g: cloneGenome(g) }); for (const p of g.parts) if (this.parts.delete(p.k)) this.parts.add(p.k);
    for (const n of this.npcs) if (n.b.hunts) { n.peace = 4; n.state = 'calm'; }
  }
  /** Young hatch small and grow up beside you. */
  grown(b: Body) { return SMALL + (BIG - SMALL) * clamp((this.time - b.born) / GROWN, 0, 1); }
  /** The terror that is here, if any; those met so far, the seconds to the next one, and how many were lived through. */
  terror: Terror | null = null; terrors: TerrorKey[] = []; terrorIn = 40; lived = 0; beaten: TerrorKey[] = []; inkAt = -9;
  /** Young that live and swim with you, and what each is worth: it finds food of its own, and the line gets its share. */
  get helpers() { return this.brood.reduce((n, b) => n + (b.alive ? 1 : 0), 0); }
  /** How many young the next brood of such a body will have, and why. */
  clutch(st = this.me.st): { n: number; why: [string, number][] } {
    if (this.m('cuckoo')) return { n: 0, why: [['Cuckoo', -3]] }; const why: [string, number][] = []; if (st.pouch) why.push(['Brood pouch', 2]); if (this.m('clutch')) why.push(['Big clutch', 3]); if (this.cond === 'mating') why.push(['Mating season', 2]); if (this.m('virgin')) why.push(['Virgin birth', -1]); if (this.m('yolk')) why.push(['Big yolk', -1]); if (this.m('widow')) why.push(['Last supper', -2]);
    return { n: max(0, why.reduce((a, w) => a + w[1], 3)), why };
  }
  /** How many young the last brood had. */
  kin = 0;
  young(i: number) { const m = this.me, b = this.body(bare(m.g), m.x - 90 + i % 6 * 60, m.y + (i % 2 ? 90 : -90), this.size() * SMALL); if (m.st.kits.has('cradle')) b.st = { ...b.st, hp: b.st.hp * 1.5 }; if (this.m('nurse')) b.st = { ...b.st, hp: b.st.hp * 2 }; if (this.m('clutch')) b.st = { ...b.st, hp: b.st.hp * (1 + 0.2 * this.bond('clutch')) }; b.hp = b.st.hp * (this.m('throes') ? 0.5 : 1); return b; }

  // ── A counted run ─────────────────────────────────────────────────────────
  feat(f: FeatKey) { const r = this.run; if (!r || r.feats.includes(f)) return; r.feats.push(f); this.evs.push({ k: 'feat', f }); }
  /** Counts toward a feat, which is done at so many. */
  count(f: FeatKey, n: number, at: number) { const r = this.run; if (!r) return; const was = r.n[f] ?? 0; r.n[f] = was + n; if (was < at && was + n >= at) this.feat(f); }
  /** One more egg for the line, if there is room. */
  lay1() { const r = this.run!; if (r.eggs >= this.eggRoom) return; r.eggs++; this.evs.push({ k: 'egg', n: 1 }); }
  /** How much faster, and how much harder you bite, because of what is going on. */
  get haste() { return (1 + 0.04 * this.t.stack) * (this.t.adren > 0 ? 1.35 : 1) * (this.m('cornered') && (this.me.hp < this.me.st.hp / 3 || this.t.rage > 0) ? 1.25 : 1) * (this.m('sun') && this.me.y > (TOP + FLOOR) / 2 && !this.pair('reef') ? 0.92 : 1); }
  fury(c: Body, n: Npc) {
    if (c !== this.me) return (this.pair('swarm') ? 1 : 0.4) + 0.15 * this.bond('pack');
    let k = this.m('blood') ? (this.t.stack ? 1 + 0.08 * this.t.stack : 0.9) : 1; if (this.m('cornered') && (c.hp < c.st.hp / 3 || this.t.rage > 0)) k *= 2; if (this.m('slayer')) k *= n.apex ? 1.5 : 0.9; if (this.m('finish')) k *= n.hp < n.max * 0.5 ? this.pair('bloodhound') ? 2.5 : 1.7 : 0.9;
    if (this.pair('butcher') && ++this.t.bites % 4 === 0) { k *= 3; this.evs.push({ k: 'note', x: n.x, y: n.y - 30, t: 'torn' }); } return k;
  }
  /** What a mouthful is worth to this line. */
  worth(f: Food) {
    let k = 1; if (f.kind === 'meat') { if (this.m('carrion')) k *= 1.4; if (this.m('larvae')) k *= 0.85; } if (f.kind === 'algae' && !f.bad && this.m('toxin')) k *= 0.75; if (this.m('baleen')) k *= f.kind === 'plankton' ? 2.5 : 0.67;
    if (this.m('frenzy')) { const t = this.t; t.chain = t.meal > 0 ? min(this.pair('net') ? 28 : 16, t.chain + 1) : 0; t.meal = 1.5; k *= 0.67 + t.chain / 12; } return k;
  }
  /** Round 123: true while a full first sea waits for its giant. */
  waitsForGiant() { return this.tier === 0 && this.giantWait >= 0 && !this.giantMet && this.growth >= this.need && !this.fork; }
  /** Round 122: the first sea notes when its giant has gone for you, and a full sea that waits on that is looked at again every step. */
  giantTick() { if (this.tier !== 0) return; const me = this.me;
    // round 123 (R122f: the next-seas screen cut off the giant's strikes): it has gone for you once it has struck and is spent (all its strikes done), not when it first winds up.
    // Round 124: its strikes begun at you within 700, or its bite; then spent wherever it ends: a player who flees its darts left it spent 835 away, which did not count, and sat out the 25 s cap.
    if (!this.giantStruck && this.npcs.some((n) => n.apex && n.hp > 0 && (n.state === 'lunge' || (n.state === 'hunt' && n.move) ? hypot(n.x - me.x, n.y - me.y) < 700 : this.giantHp >= 0 && me.hp < this.giantHp && hypot(n.x - me.x, n.y - me.y) < 320))) this.giantStruck = true; // its strikes begun at you (fade, wind, rush), or a bite (it can bite while hunting)
    this.giantHp = me.hp;
    // Round 125 (R122a, "asks for no skill"): the full sea used to open its next-seas screen the moment the giant tired, just as its bar said "Spent. Bite now."; now it waits out that window while you are within 700 (bites on a spent giant do 1.5x, else 0.06x), and you leave once it has recovered, or you are away from it
    if (this.giantStruck && this.npcs.some((n) => n.apex && n.hp > 0 && n.state === 'tired')) this.giantSpent = true;
    const tired = this.npcs.some((n) => n.apex && n.hp > 0 && n.state === 'tired'); if (!tired) this.giantTiredT = -1; else if (this.giantTiredT < 0) this.giantTiredT = this.time;
    if (!this.giantMet && this.giantSpent && !(tired && this.time - this.giantTiredT < MISS && this.npcs.some((n) => n.apex && n.hp > 0 && n.state === 'tired' && hypot(n.x - me.x, n.y - me.y) < 700))) this.giantMet = true; // round 126: the hold is the first MISS (4) s of a window, as before FIRST_SPENT // within reach only: far off, there is no bite to wait for
    /* round 124: a worm that swims away kept the full sea waiting 27 s (seeded bot: 24.9). While it waits and the giant is far, every 4 s (at once past 2,000) it comes round in the dark: 850 ahead of where you swim, to one side, beyond what you can see */
    if (this.waitsForGiant() || this.boutOn()) { const g = this.npcs.find((n) => n.apex && n.hp > 0 && n.state !== 'lunge' && !n.move && (!this.boutOn() || n.id === this.bout!.id)), d = g ? hypot(g.x - me.x, g.y - me.y) : 0; if (g && d > 1100 && (this.time - this.giantRound > 4 || d > 2000 /* before the sea lets it go, past 2,565 */)) { this.giantRound = this.time; const f = hypot(me.vx, me.vy) > 20 ? atan2(me.vy, me.vx) : random() * 6.28, lo = max(TOP, this.lid) + 150, hi = min(FLOOR - 160, this.anoxia - 120), at = (s: number) => ({ x: me.x + cos(f + s * 0.9) * 850, y: clamp(me.y + sin(f + s * 0.9) * 850, lo, hi) }), s1 = random() < 0.5 ? -1 : 1, p1 = at(s1), p2 = at(-s1), p = abs(hypot(p1.x - me.x, p1.y - me.y) - 850) <= abs(hypot(p2.x - me.x, p2.y - me.y) - 850) ? p1 : p2, dx = p.x - g.x, dy = p.y - g.y; g.x += dx; g.y += dy; g.mx += dx; g.my += dy; g.tx = g.x; g.ty = g.y; for (const v of g.spine) { v.x += dx; v.y += dy; } g.vx = g.vy = 0; g.state = 'calm'; g.prey = undefined; } }
    if (this.giantWait >= 0 && !this.fork && this.growth >= this.need) this.checkGrow(); }
  /** What goes on by itself from moment to moment. */
  stepRun(dt: number) {
    this.boutStep(dt);
    const t = this.t, me = this.me, slow = hypot(me.vx, me.vy) < (this.pair('nothing') ? 75 : 28); t.sea += dt; t.toxin = max(0, t.toxin - dt); t.meal = max(0, t.meal - dt); t.calm += dt; t.spark = max(0, t.spark - dt); t.rage = max(0, t.rage - dt); if (t.stack && (t.lust -= dt) <= 0) t.stack = 0;
    t.bud = max(0, t.bud - dt); t.alarm = max(0, t.alarm - dt); if (t.loan > 0 && (t.loan -= dt) <= 0) this.unloan(); bondFx(this, 'tick', { x: me.x, y: me.y, dt });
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
    if (c.hp <= 0 && this.m('undying') && (this.run!.n.undying ?? 0) <= this.tier) { this.run!.n.undying = this.tier + 1; this.growth *= 0.5 + 0.08 * this.bond('undying'); c.hp = c.st.hp * 0.6; c.hurt = 3; c.len = this.size() * c.g.len; for (const n of this.npcs) if (n.b.hunts) { n.peace = 4; if (!n.apex) n.state = 'calm'; } this.evs.push({ k: 'again' }); }
    if (c.hp <= 0) return; bondFx(this, 'hurt', { n: biter && biter.hp > 0 ? biter : undefined, x: c.x, y: c.y, dmg: 2 }); if (this.m('alarm') && biter && biter.hp > 0 && t.alarm <= 0) { t.alarm = 30 - 4 * this.bond('alarm'); help(this, biter); this.evs.push({ k: 'help', x: c.x, y: c.y }); } if (this.m('adren')) t.adren = 4; if (this.m('scar') && biter) { this.dna += 7 + this.tier * 3; this.evs.push({ k: 'note', x: c.x, y: c.y - 60, t: '+' + (7 + this.tier * 3) }); } if (this.m('molt') && t.molt <= 0 && c.hp < c.st.hp / 2) { t.molt = 40; c.hp = min(c.st.hp, c.hp + 4); c.hurt = 2; this.evs.push({ k: 'note', x: c.x, y: c.y - 44, t: 'a new skin' }); } if (this.m('ink')) this.squirt(c);
    if (this.m('static') && t.spark <= 0) { t.spark = this.pair('storm') ? 3 : 7; this.spark(1.4); this.evs.push({ k: 'shock', x: c.x, y: c.y, r: 280 }); }
    if (!biter || biter.hp <= 0) return; if (this.m('spite')) { this.evs.push({ k: 'bite', x: biter.spine[0].x, y: biter.spine[0].y, n: 2, by: 'you', blood: biter.b.blood }); this.harm(biter, (2 + this.tier * 0.9) * (biter.apex && biter.state !== 'tired' ? 4 : 1), true, biter.a + PI, 'shell'); }
    if (this.m('warn') && !biter.apex && biter.hp > 0) { biter.state = 'calm'; biter.peace = 25; }
  }
  killed(n: Npc) {
    const r = this.run!, t = this.t, me = this.me; this.count('killer', 1, 60); if (n.b.hunts && me.hp < 2 && this.deadT <= 0) this.feat('brink');
    if (this.m('blood') && n.b.life !== 'fixed') { t.stack = min(6, t.stack + 1); t.lust = this.pair('engine') ? 30 : 15; } if (this.m('wind')) me.breath = 1; bondFx(this, 'kill', { n, x: n.x, y: n.y }); if (this.m('klepto') && n.b.life !== 'fixed') this.lend(n);
    if (this.m('larvae') && n.len > 55 && n.b.life !== 'fixed' && this.deadT <= 0 && this.brood.length < 8 && random() < 0.5) { const b = this.young(0); b.x = n.x; b.y = n.y; b.spine.forEach((p, i) => { p.x = n.x - i * 4; p.y = n.y; }); this.brood.push(b); this.evs.push({ k: 'note', x: n.x, y: n.y - 30, t: 'one of yours' }); }
    if (n.apex) { this.feat('giant'); this.count('giants', 1, 3); if (this.bout?.id !== n.id) r.owed.push('giant') /* round 168: the end-of-sea giant's draft is one of its reward's picks */; if (this.cond === 'old') { r.owed.push('giant'); this.feat('oldone'); } if (this.m('trophy')) { r.n.trophy = (r.n.trophy ?? 0) + 1; me.st = this.stat(me.g); me.hp = min(me.st.hp, me.hp + 2); } this.dealT = 1.6; }
  }
  /** One organ of what you killed, on loan. It sits where there is room or none, and goes before the next generation. */
  lend(n: Npc) {
    const me = this.me, k = pick(n.b.parts.filter((p) => !live(me.g).some((q) => q.k === p) && !this.closed(p))); if (!k) return; this.unloan(); const q = this.bond('klepto'), g = cloneGenome(me.g); g.parts.push({ k, size: 1 + min(3, Math.round(this.tier / 4 + q * 0.5)), s: 0.62, side: PART[k].belly ? 1 : -1, rot: 0, loan: true });
    me.g = g; me.st = this.stat(g); this.t.loan = 45 + 12 * q; this.evs.push({ k: 'loan', part: k });
  }
  unloan() { const me = this.me; this.t.loan = 0; if (!me.g.parts.some((p) => p.loan)) return; me.g = bare(me.g); me.st = this.stat(me.g); me.hp = min(me.hp, max(1, me.st.hp)); }
  /** What becomes of a mate, for lines that do more with them. */
  wed(w: Body) {
    const me = this.me, r = this.run; if (!r) return; if (this.m('widow')) { const v = Math.round((22 + this.tier * 9) * (1 + 0.2 * this.bond('widow'))); this.dna += v; me.hp = me.st.hp; this.evs.push({ k: 'feast', x: w.x, y: w.y, dna: v }); }
    if (this.m('fused') && (r.n.fused ?? 0) < 5) { r.n.fused = (r.n.fused ?? 0) + 1; this.refresh(); }
  }
  /** The brothers and sisters of a line that eats its own: they hunt you, and you them. */
  rivals(n: number) {
    const me = this.me; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + 0.5, q = this.spawn(this.T.small[0], me.x + cos(a) * 330, clamp(me.y + sin(a) * 260, TOP + 200, FLOOR - 120)); q.b = { id: 'relict', name: 'your own sibling', cm: 0, ma: this.T.ma, where: '', life: 'swim', hunts: true, blood: '#b3202a', parts: [], note: '' }; q.g = bare(me.g); delete q.g.first; q.sib = true; q.len = this.size() * 0.6 * q.g.len; q.max = q.hp = max(3, me.st.hp * 0.45); q.hard = q.spiny = false; q.wears = { shell: false, thorn: false }; q.peace = 2.5 + i * 2.2; this.lay(q); q.mx = q.x; q.my = q.y; }
  }
  sibling(n: Npc, mine: boolean) {
    this.evs.push({ k: 'kill', x: n.x, y: n.y, b: n.b, len: n.len, a: n.a, mine, apex: false }); for (let i = 0; i < 4; i++) this.addFood('meat', n.x + (i - 1.5) * 20, n.y, { r: 15, life: 40, val: 4 }); if (!mine) return; const v = Math.round((10 + this.tier * 4) * (1 + 0.25 * this.bond('cannibal'))), r = this.run!; this.dna += v; r.n.grown = min(12, (r.n.grown ?? 0) + 0.5); this.refresh(); this.me.hp = min(this.me.st.hp, this.me.hp + 1.5); this.evs.push({ k: 'note', x: n.x, y: n.y - 34, t: '+' + v }, { k: 'sib', left: this.npcs.filter((o) => o.sib && o !== n && o.hp > 0).length });
  }
  /** Anything bleeding close by, for a body that can follow it. */
  bleeds = false;
  /** Has this line ever called a mate? */
  called = false;
  /** Round 110 (the round 110 critic: the marker sat on one tube in a heap of them, which slipped off while a new player learned to bite): the animal the hungry pointer marks swims at a third of its speed until it is eaten or the pointer goes. Set by the player's screen, never by the bot. */
  lure: Npc | null = null;
  private herdT = 0;
  /** How many swim with you. */
  crowd = 0;
  /** Grazers keep company with one that only grazes. Together they are harder to pick from, and when the stampede comes they run in it. */
  stepHerd(dt: number) {
    const me = this.me, st = me.st; this.dread = max(0, this.dread - dt); this.crownT = max(0, this.crownT - dt); this.crownSee(); if (this.rush > 0) this.rush = max(0, this.rush - dt); if ((this.herdT -= dt) > 0) { if (this.rush > 0) this.trample(); return; } this.herdT = 0.5; if (this.rush > 0) this.trample();
    this.bleeds = st.kits.has('trail') && this.npcs.some((n) => n.bleed > 0 && hypot(n.x - me.x, n.y - me.y) < 700); const all = this.followers; this.crowd = all.length; if (!st.graze) { for (const n of all) n.herd = false; this.ire = 0; return; }
    if (this.flow < 0.3 || all.length >= 4 + (this.m('herd') ? 2 : 0)) return; const n = this.npcs.find((n) => !n.herd && n.hp > 0 && !n.b.hunts && n.b.life === 'swim' && n.state === 'calm' && !n.nose && !n.puppet && n.len > 48 && n.len < 190 && hypot(n.x - me.x, n.y - me.y) < 420); if (!n) return;
    n.herd = true; n.lead = undefined; for (const o of this.npcs) if (o.lead === n) o.lead = undefined; n.kin = false; this.evs.push({ k: 'herd', n: all.length + 1 });
  }
  /** Everything the stampede runs into. */
  trample() {
    const me = this.me, run: V[] = [me, me.spine[4], ...this.followers.map((n) => n.spine[0])]; for (const n of this.npcs) {
      if (n.hp <= 0 || n.frozen || n.herd || n.b.life === 'fixed' || (n.ranAt ?? -9) > this.time - 0.6 || !run.some((p, i) => this.touch(n, p.x, p.y, i < 2 ? me.len * 0.2 : 16))) continue;
      n.ranAt = this.time; const a = atan2(n.y - me.y, n.x - me.x) * 0.4 + me.a * 0.6, f = 560 * (n.apex ? 0.15 : 1); n.vx += cos(a) * f; n.vy += sin(a) * f - 60; n.stun = max(n.stun, n.apex ? 0.3 : 1.2); this.tell('trample'); this.evs.push({ k: 'trample', x: n.x, y: n.y }); this.harm(n, (2.6 + this.tier * 1.1) * (1 + 0.15 * me.st.spines), true, a, 'swift'); if (n.hp <= 0) this.tell('armkill');
    }
  }
  /** The pause between what earned a choice and the choice. */
  dealT = 0;
  /** The sea is behind you. */
  left() { const t = this.t, r = this.run!; if (t.sea < 80 && this.tier > 0) this.feat('fast'); if (!t.wounded && this.tier > 0) this.feat('clean'); if (++t.alone >= 3) this.feat('alone'); if (this.cond === 'hunted') this.lay1(); if (this.tier === SHORE) this.feat('shore'); r.n.seas = this.tier + 1; }
  /** Every way on has its own weather. With one place to go there are still two years to choose from. */
  weather(opts: Way[]) {
    /* Padded to three only with a place and ruler not already offered (round 29: the same sea and ruler twice, only the weather apart, read as a mistake). */
    for (let i = 0; opts.length < 3 && i < 2; i++) { const free = SITES[this.tier + 1].flatMap((t, site) => t.giants.filter((x) => !opts.some((o) => o.giant === x && o.site === site)).map((giant) => ({ site, giant }))).filter((w) => !opts.some((o) => o.giant === w.giant) && !this.shutSeas.has(SITES[this.tier + 1][w.site].title) /* round 151 */); if (!free.length) break; opts.push(pick(free)); }
    const hard = this.run!.level >= 4, bag = CONDS.filter((c) => !(hard && c.easy)).map((c) => c.key); for (const o of opts) { const want = random() < 0.4, kind = bag.filter((k) => !!COND[k].easy === want); o.cond = pick(kind.length ? kind : bag); bag.splice(bag.indexOf(o.cond), 1); }
  }
  /** Can this line have that mutation? */
  fits(k: MutKey) {
    const x = MUT[k], st = this.me.st, no = (a: MutKey[], b: MutKey[]) => (a.includes(k) && b.some((q) => this.m(q))) || (b.includes(k) && a.some((q) => this.m(q)));
    return !this.m(k) && (!x.for || (x.for === 'bite' ? st.hunts : x.for === 'meat' ? st.meat : st.plant)) && !no(['cuckoo'], ['pack', 'clutch', 'virgin', 'larvae', 'throes', 'school', 'nurse', 'split']) && !no(['cannibal'], ['pack', 'clutch', 'throes', 'nurse', 'school', 'choir', 'cuckoo', 'split', 'larvae']) && !no(['cuckoo'], ['choir']) && !no(['virgin'], ['widow', 'fused']) && (k !== 'herd' || st.graze) && (k !== 'overgrow' || (this.me.g.segs ?? 0) > 0 || this.gen < 3) && !no(['dwarf'], ['giant']) && !no(['regrow'], ['drink']);
  }
  /** Puts the next choice owed in front of the player. */
  deal() {
    const r = this.run; if (!r || r.draft || r.over || !r.owed.length) return; const from = r.owed.shift()!, rare = from === 'giant' || from === 'rare', bag = r.open.filter((k) => this.fits(k)), out: MutKey[] = []; if (from === 'relict' && r.relict) out.push(...r.relict.muts.filter((k) => this.fits(k)).slice(0, 3));
    const w = (k: MutKey) => { const x = MUT[k]; return (x.rare ? rare ? 5 : 0.35 : 1) * (pairOf(k, this.mu).length ? 2.6 : 1) * (1 + 0.5 * bondOf(k, this.me.g)) * (x.for ? 1.5 : 1) * (r.seen.slice(-6).includes(k) ? 0.3 : 1) * (rare && x.feat ? 1.6 : 1); };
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
      const full = me.hp / me.st.hp; r.muts.push(k); this.tally(); if (k === 'eggs') this.lay1(); if (k === 'segs') for (const b of [me, ...this.brood]) b.g.more = (b.g.more ?? 0) + 2; if (this.pa.size >= 2) this.feat('pairs'); for (const b of [me, ...this.brood]) { b.st = this.stat(b.g); b.hp = min(b.st.hp, max(1, b.hp)); } me.hp = max(me.hp, me.st.hp * full); if (k === 'cuckoo') this.brood = [];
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
    const fresh = n.b.parts.find((p) => !this.parts.has(p) && !this.closed(p)); if (fresh) this.addFood('part', n.x, n.y - 20, { part: fresh, life: 60 }); this.kills++; this.feat('relict'); this.run!.owed.push('relict'); this.dealT = 1.4;
  }
  diet(): 'hunter' | 'grazer' | 'omnivore' { const t = this.plant + this.meat || 1; return this.meat / t > 0.72 ? 'hunter' : this.meat / t < 0.28 ? 'grazer' : 'omnivore'; }
}

// ── A player made of rules, for the tests, the title screen and tuning ───────
/** Round 109 (R102d, the round 102 critic: "small animals never pointed out"): the nearest thing this mouth can eat, by the bot's own rules for food,
 *  for the first sea's pointer when a player has gone a while without eating. */
/** Round 115: what a biter can catch and eat now (the rule meal() has used since round 109): small, not a hunter, not the giant, alive, in the open water. */
export const preyOf = (s: Sim, n: Npc) => !!s.me.st.hunts && !(n.apex || n.frozen || n.b.hunts || n.b.life === 'fixed' || n.hp <= 0 || n.hp >= 9 || n.y > s.anoxia - 60 || n.y < s.lid + 90);
export function meal(s: Sim): { x: number; y: number; n?: Npc } | undefined {
  const me = s.me, scrapes = live(me.g).some((p) => PART[p.k].plant && p.k !== 'comb'); let best = 2400, out: { x: number; y: number; n?: Npc } | undefined;
  const at = (x: number, y: number, n?: Npc) => { const d = hypot(x - me.x, y - me.y); if (d < best) { best = d; out = { x, y, n }; } };
  for (const f of s.food) { if ((f.bad && me.st.food < 1.1) || f.kind === 'part' || f.y > s.anoxia - 60 || f.y < s.lid + 90 || (f.kind === 'mat' && !scrapes)) continue; if (f.kind === 'meat' ? me.st.meat : me.st.plant) at(f.x, f.y); }
  for (const n of s.npcs) if (preyOf(s, n)) at(n.x, n.y, n);
  return out;
}
/** Round 14: what the DNA panel asks for now: the counters to the sea's answers the body does not wear, strongest answer first. A bot reads it as a player does. */
export function asked(s: Sim): PartKey[][] { const on = live(s.me.g); return Object.entries(s.answers).filter(([k, lv]) => lv && ASKS[k as AnswerKey] && !on.some((p) => ASKS[k as AnswerKey]!.includes(p.k))).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0)).map(([k]) => ASKS[k as AnswerKey]!); }
export class Bot {
  t = 0; tx = 0; ty = 0;
  /** A shopper with its own taste: buys in a shuffled order (tests/builds.ts), to tell the game's favourites from the bot's habits. */
  wild = false;
  constructor(readonly care = 1) {}
  input(s: Sim): Input { const B = s.boutOn() ? s.npcs.find((n) => n.id === s.bout!.id) : undefined, me0 = s.me; if (B && s.deadT <= 0) { const x = B.x - me0.x, y = B.y - me0.y, q = hypot(x, y) || 1; if (q > BOUT.near * 0.8) return { dx: x / q, dy: y / q, dash: false, shock: false } /* round 169: in a giant's fight the clock runs only near it, so the bot goes back to it */; }
    return this.input0(s); }
  input0(s: Sim): Input {
    const me = s.me; let fx = 0, fy = 0; if (s.terror && (this.care >= 1 || s.terror.heed > 0.45)) { const q = sense(s); if (q) return q; }
    const hunters = s.npcs.filter((n) => n.b.hunts && n.state !== 'tired' && n.stun <= 0 && !s.harmless(n) && hypot(n.x - me.x, n.y - me.y) < min(me.st.sight, 330 * this.care + n.len * 0.4));
    let dash = false, shock = false;
    // A careful pilot steps out of the line of a strike, a quarter of a second after it sees it coming, and bites what is spent.
    if (this.care >= 1) {
      const at = s.npcs.filter((n) => n.b.hunts && !n.apex && n.stun <= 0 && hypot(n.x - me.x, n.y - me.y) < n.len * 0.5 + 330), up = at.find((n) => n.state === 'lunge' || (n.state === 'coil' && n.t < s.coil - 0.25));
      if (up) { const dx = up.x - me.x, dy = up.y - me.y, S0 = up.aims && s.wears(['flaps', 'paddle', 'cilia', 'ribbon']) && !s.wears(['lateral']) ? up.strike ?? up.mark : undefined /* round 15: only when it reads this body's turn does the pilot steer by its crosshair; otherwise it dodges as before */; let side = dx * sin(up.a) - dy * cos(up.a) > 0 ? 1 : -1; if (S0 && sin(up.a) * -side * (S0.x - me.x) + cos(up.a) * side * (S0.y - me.y) > 0) side = -side /* round 15: away from the crosshair it shows */; if (S0 && (S0.x - me.x) * cos(me.a) + (S0.y - me.y) * sin(me.a) > 0) { const q = hypot(S0.x - me.x, S0.y - me.y) || 1; return { dx: -(S0.x - me.x) / q, dy: -(S0.y - me.y) / q, dash: false, shock: up.state === 'coil' }; } /* the crosshair is ahead of where it faces: turn back, no dash (round 15) */ return { dx: sin(up.a) * -side, dy: cos(up.a) * side, dash: up.state === 'lunge' || up.t < 0.1, shock: up.state === 'coil' }; }
      const open = me.st.hunts && me.hp > me.st.hp * 0.4 ? at.find((n) => n.state === 'tired' && n.t > 0.4 && !at.some((o) => o !== n && o.state === 'hunt')) : undefined; if (open && !hunters.some((n) => n.apex)) { const p = open.spine[5], x = p.x - me.x, y = p.y - me.y, q = hypot(x, y) || 1; return { dx: x / q, dy: y / q, dash: q > 170 && me.breath > 0.7, shock: false }; }
    }
    for (const n of hunters) { const weak = me.st.hunts && n.hp < me.hp * 1.1 && !n.apex && me.hp > me.st.hp * 0.5; if (weak) continue; const d = hypot(n.x - me.x, n.y - me.y); fx += (me.x - n.x) / d * (500 / d); fy += (me.y - n.y) / d * (500 / d); if (n.state === 'lunge' || d < 150) { dash = random() < 0.1 * this.care; shock = d < 220; } }
    if (me.y < s.lid + 90 && !s.shore) fy += 5; if (me.y > s.anoxia - 80 || (s.slide && me.y > FLOOR - 820)) fy -= 5;
    if (hypot(fx, fy) > 0.2) return { dx: fx, dy: fy, dash, shock };
    let best = 1e9, x = me.x + cos(s.time * 0.1) * 400, y = me.y + sin(s.time * 0.13) * 300;
    let prey: Npc | undefined; const see = (px: number, py: number, v: number, who?: Npc) => { const d = hypot(px - me.x, py - me.y); if (d < me.st.sight * 1.1 + me.st.smell * 0.4 && d / v < best) { best = d / v; x = px; y = py; prey = who; } };
    const scrapes = live(me.g).some((p) => PART[p.k].plant && p.k !== 'comb');
    for (const f of s.food) { if (f.bad && me.st.food < 1.1 || f.y > s.anoxia - 60 || f.y < s.lid + 90 || (f.kind === 'mat' && !scrapes)) continue; if (f.kind === 'part') see(f.x, f.y, 9); else if (f.kind === 'meat' ? me.st.meat : me.st.plant) see(f.x, f.y, f.val); }
    const need = asked(s).filter((ks) => !ks.some((k) => s.parts.has(k))).flat() /* round 14: the panel's "next: find X: kill a Y" */;
    if (me.st.hunts) for (const n of s.npcs) { if (n.apex || n.frozen || n.b.life === 'fixed' || n.y > s.anoxia - 60 || n.y < s.lid + 90) continue; if (n.b.hunts && (n.hp > me.hp || me.hp < me.st.hp * 0.5)) continue; const carries = need.length && !s.log[n.b.id] && n.b.parts.some((p) => need.includes(p)); if (n.hp < 9 || carries) see(n.x - cos(n.a) * n.len * 0.3, n.y - sin(n.a) * n.len * 0.3, (carries ? 12 : 4) / max(1, n.hp * 0.6), n); }
    if (s.mate) { x = s.mate.x; y = s.mate.y; } else if (s.shore) { x = me.x; y = TOP; }
    const d = hypot(x - me.x, y - me.y) || 1;
    if (this.care >= 1 && prey && !s.mate && !s.shore && s.unaware(prey)) {
      const q = hypot(prey.x - me.x, prey.y - me.y), r = s.wary(prey); if (q < 330) { const front = cos(angDiff(atan2(me.y - prey.y, me.x - prey.x), prey.a)) > -0.2, off = front ? 150 : 0, gx = prey.x - cos(prey.a) * off, gy = prey.y - sin(prey.a) * off, g = hypot(gx - me.x, gy - me.y) || 1, go = q < r * 1.15 ? 1 : 0.75; return { dx: (gx - me.x) / g * go, dy: (gy - me.y) / g * go, dash: !front && q < prey.len * 0.5 + 105 && me.breath > 0.6, shock: false }; }
    }
    return { dx: (x - me.x) / d, dy: (y - me.y) / d, dash: me.st.hunts && d < 190 && d > 60 && me.breath > 0.8 && random() < 0.04, shock: false };
  }
  /** Which side of each rival pair this line is built round, chosen once, as a player would (round 30). */
  sides?: Set<PartKey>;
  /** Buys what the line can afford, in a sensible order for its size and diet. */
  design(s: Sim): Genome {
    const no = this.sides ??= new Set(RIVALS.map((r) => r[random() < 0.5 ? 0 : 1]));
    const t = s.tier, g = oval(s.me.g, t), bites = stats(g, t).hunts; let left = s.dna; const have = (k: PartKey) => g.parts.filter((p) => p.k === k).length;
    const swap = (from: PartKey[], to: PartKey, size: number) => { if (!s.parts.has(to) || have(to) || no.has(to) || rivalsOn(g, to).length) return; const i = g.parts.findIndex((p) => from.includes(p.k)), o = g.parts[i]; if (!o) return; const cost = costOf(to, size) - costOf(o.k, o.size); if (cost > left) return; g.parts.splice(i, 1); if (addPart(g, t, to, size, o.s, o.side)) left -= cost; else g.parts.push(o); };
    const MOUTH: PartKey[] = ['hooks', 'grasp', 'mandible', 'gnath', 'cone', 'probo', 'shears', 'pincer', 'rasp'], first: PartKey[] = []; for (const ks of asked(s)) { const k = ks.find((q) => s.parts.has(q)); if (!k) continue; /* round 15: the counter wins over the line's taste, and a rival it wears comes off for it (the panel says "drop your X for it") */ if (no.has(k)) { no.delete(k); for (const r of RIVALS) if (r[0] === k) no.add(r[1]); else if (r[1] === k) no.add(r[0]); } if (rivalsOn(g, k).length) g.parts = clearFor(g, k).parts; if (MOUTH.includes(k)) swap(MOUTH.filter((q) => q !== k), k, PART[k].plant && !bites ? 1 : 2); else first.push(k); } /* round 14: a player reads the panel and builds the counter it names */
    if (t >= 3) swap(['flagellum', 'cilia'], 'tail', 2); if (bites && s.has('shell')) { swap(['hooks', 'grasp'], 'cone', 2); swap(['hooks', 'grasp'], 'mandible', 2); } if (bites && t >= 2) swap(['hooks'], 'grasp', 2);
    const order: [PartKey, number, number, number, -1 | 0 | 1][] = [['eye', 1, 0.86, 1, -1], t < 2 ? ['flagellum', 1, 0.1, 1, -1] : ['tail', 1, 0.1, 1, -1], ['plate', 2, 0.45, 1, -1], ['spine', 2, 0.25, 1, -1], ['slime', 1, 0.4, 1, 1], ['heart', 1, 0.5, 1, 1], ['ribbon', 1, 0.4, 1, 1], ['flaps', 2, 0.5, 1, 1], ['gut', 1, 0.6, 1, 1], ['eye', 2, 0.8, 2, -1], ['spine', 2, 0.6, 2, -1], ['gill', 1, 0.68, 1, 1], ['hairs', 1, 0.7, 1, -1], ['feeler', 1, 0.93, 1, -1], ['shock', 2, 0.4, 1, 1], ['spine', 3, 0.15, 3, -1], ['siphon', 1, 0.2, 1, 1], ['venom', 1, 0.5, 1, 1], ['plate', 3, 0.7, 2, -1], ['paddle', 2, 0.3, t > 4 ? 1 : 0, 1], ['lateral', 1, 0.5, 1, -1], ['helmet', 2, 0.85, 1, -1], ['enroll', 1, 0.4, 1, -1], ['pouch', 1, 0.45, 1, 1], ['ink', 1, 0.2, 1, 1], ['chamber', 1, 0.4, 1, -1], ['spine', 2, 0.3, 4, 1]];
    if (bites) order.splice(3, 0, ['hooks', 1, 0.9, 2, 1], ['mandible', 1, 0.85, 1, 1], ['shears', 1, 0.8, 1, 1], ['pincer', 1, 0.75, 1, 1]);
    if (random() < 0.5) g.shape = pick(SHAPES).key;
    // A build: toward a plan an animal really had, a layer at a time.
    const goals = BODY_PLANS.filter((p) => (['cover', 'shell', 'sides'] as Layer[]).every((l) => !g[l] || p.need[l]?.includes(g[l]!))); if (goals.length) for (const [l, want] of Object.entries(pick(goals).need) as [Layer, string[] | null][]) { const o = want && BUILD[l + ':' + want[0]]; if (o && !g[l] && o.tier <= t && left > o.cost * 2.5) { g[l] = o.key; left -= o.cost; } }
    // Room first when there is plenty to put in it, then something to fight with: whatever the line has found.
    while ((g.segs ?? 0) < segCap(t) && left > 80 + 35 * (g.segs ?? 0)) { const n = g.segs ?? 0; left -= segCost(n + 1) - segCost(n); g.segs = n + 1; g.len += 0.06; }
    const guns = (Object.keys(GUNS) as PartKey[]).filter((k) => s.parts.has(k) && !have(k)).sort(() => random() - 0.5).slice(0, 2); order.splice(4, 0, ...guns.map((k): [PartKey, number, number, number, -1 | 0 | 1] => [k, t < 2 ? 1 : 2, k === 'club' ? 0.1 : 0.7, 1, PART[k].belly ? 1 : -1])); order.splice(9, 0, ['muscle', 1, 0.5, 1, 1], ['valve', 1, 0.5, 1, -1]);
    for (const [a, b] of RIVALS) for (const [x, y] of [[a, b], [b, a]] as const) { const i = order.findIndex((o) => o[0] === x); if (i >= 0 && no.has(x) && !order.some((o) => o[0] === y)) order.splice(i, 1, [y, order[i][1], PART[y].belly ? 0.5 : order[i][2], order[i][3], PART[y].belly ? 1 : order[i][4]]); }
    if (this.wild) order.sort(() => random() - 0.5);
    order.unshift(...first.map((k): [PartKey, number, number, number, -1 | 0 | 1] => [k, 1, PART[k].belly ? 0.5 : 0.6, 1, PART[k].belly ? 1 : -1]));
    for (const [k, size, at, n, side] of order) if (g.parts.length < roomFor(t) && s.parts.has(k) && !no.has(k) && !rivalsOn(g, k).length && left >= costOf(k, size) && have(k) < n && addPart(g, t, k, size, at, side)) { left -= costOf(k, size); if (FORMS[k]) g.parts[g.parts.length - 1].f = floor(random() * 3); }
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

/** Round 149: the moult's choice comes halfway through a sea. */
export const SHED_AT = 0.5; /** Round 151: the moult from Hard 1 on (LADDER's twist). */ export const SHED_LATE = 0.75;
const SHED_GROUPS = ['Mouths', 'Weapons', 'Senses', 'Movement', 'Defense'];
/** The body with part k grown on it (a first-generation painting becomes its built body first), or null when there is no room. */
export function shedFit(g0: Genome, tier: number, k: PartKey): Genome | null {
  const g = g0.first ? oval(g0, tier) : cloneGenome(g0);
  /* round 163: its home on the body first (slots.ts HOME: eyes and arms at the head, shells over the back, the siphon at the rear) */ const r = seaBest(g, tier, k, addPart, cloneGenome); if ('g' in r) return r.g;
  for (const side of [1, -1, 0] as const) for (const s of [0.5, 0.3, 0.7, 0.15, 0.85]) { const t = cloneGenome(g); if (addPart(t, tier, k, 1, s, side)) return t; }
  return null;
}
/** Two or three parts the moult can grow: open in this age, not worn, not a terror's trophy, no rival of what is worn, room for it on the body;
 *  each from a different group (a mouth, a weapon, an eye, a limb, armour), the ones not yet found first; sometimes two rivals side by side, so
 *  taking one shuts the other. */
export function shedFor(s: Sim, r: () => number): PartKey[] {
  const g = s.me.g, worn = new Set(live(g).map((p) => p.k));
  const ok = PARTS.filter((p) => SHED_GROUPS.includes(p.group) && !p.trophy && !s.shutParts.has(p.key) && !s.closed(p.key) && !worn.has(p.key) && !rivalsOn(g, p.key).length && shedFit(g, s.tier, p.key)).map((p) => p.key);
  const score = (k: PartKey) => r() + (s.parts.has(k) ? 0 : 0.6);
  const groups = SHED_GROUPS.slice().sort(() => r() - 0.5), out: PartKey[] = [];
  for (const gr of groups) { if (out.length >= s.moultCards) break; const c = ok.filter((k) => PART[k].group === gr && !out.includes(k)).sort((a, b) => score(b) - score(a))[0]; if (c) out.push(c); }
  if (out.length >= 2 && r() < 0.4) { const pair = RIVALS.find(([a, b]) => ok.includes(a) && ok.includes(b) && !out.includes(a) && !out.includes(b)); if (pair) { out.splice(0, 2, pair[0], pair[1]); /* round 169 (camb149 failed about 1 run in 4: plate, valve and crest, three armour cards): the third card is from another group than the pair */ const pg = PART[pair[0]].group; for (let i = 2; i < out.length; i++) if (PART[out[i]].group === pg) { const c = ok.filter((k) => PART[k].group !== pg && !out.some((o) => PART[o].group === PART[k].group)).sort((a, b) => score(b) - score(a))[0]; if (c) out[i] = c; else out.splice(i--, 1); } } }
  /* round 17 (the stand-in: crushing jaws asked in 90% of runs, but only 20% ever built an ink sac, carried by two animals): once crushing jaws is in the sea and the line has no ink sac, the moult offers one, first. Every player meets the moult halfway through each sea, so the answer comes to them; no hunt for a rare carrier. */
  if (s.has('crack') && !worn.has('ink') && !out.includes('ink') && !s.closed('ink') && !rivalsOn(g, 'ink').length && shedFit(g, s.tier, 'ink')) { out.unshift('ink'); if (out.length > s.moultCards) out.pop(); }
  /* round 152: a danger stop of the route map: the first card is a rare part, one the Fossil record has not opened if there is one */ if (s.run?.rareShed) { const all = PARTS.filter((p) => SHED_GROUPS.includes(p.group) && !p.trophy && !s.closed(p.key) && !worn.has(p.key) && !out.includes(p.key) && !rivalsOn(g, p.key).length && shedFit(g, s.tier, p.key)).map((p) => p.key), shut = all.filter((k) => s.shutParts.has(k)), q = shut.length ? shut : all.filter((k) => !s.parts.has(k)); if (q.length) { const k = q[Math.floor(r() * q.length)]; out.unshift(k); if (out.length > s.moultCards) out.pop(); s.rareCard = k; } s.run.rareShed = false; }
  return out;
}
/** A card's two lines: what the part gives (the first sentence of its own words) and what it costs this animal, measured: its speed, its turn,
 *  its health, how far it sees, against the same body without it; and the rival it shuts out. */
export function shedCard(s: Sim, k: PartKey): { gain: string; cost: string } {
  const P = PART[k], gain = (P.does.match(/^[^.]*\./)?.[0] ?? P.does).trim(), g1 = shedFit(s.me.g, s.tier, k), a = s.stat(s.me.g.first ? oval(s.me.g, s.tier) : s.me.g), b = g1 ? s.stat(g1) : a, out: string[] = [];
  const pct = (x: number, y: number) => Math.round((1 - y / x) * 100);
  if (pct(a.speed, b.speed) >= 3) out.push(`You swim ${pct(a.speed, b.speed)}% slower.`); if (pct(a.turn, b.turn) >= 3) out.push(`You turn ${pct(a.turn, b.turn)}% slower.`);
  if (b.hp < a.hp - 0.4) out.push(`${Math.round(a.hp - b.hp)} less health.`); if (pct(a.sight, b.sight) >= 5) out.push(`You see ${pct(a.sight, b.sight)}% less far.`);
  const rv = rivalsOf(k); if (rv.length) out.push(`Never with ${rv.map((q) => PART[q.k].name.toLowerCase()).join(' or ')}.`);
  if (!out.length) { /* nothing measured: the part's own words for its catch, where they give one */ const own = (P.does.match(/[^.]+\./g) ?? []).slice(1).find((x) => /\b(weak|cannot|useless|never|costs?|heavy|heavier|turns? it)\b/i.test(x)); if (own) out.push(own.trim()); }
  /* and where it names none: the room it takes, counted (a body has so many places for parts, and the moult fills one) */
  if (!out.length) { const g = s.me.g.first ? oval(s.me.g, s.tier) : s.me.g, r = room(g, s.tier), left = max(0, r.all - r.used - 1); out.push(left ? `Fills a place on your body: ${left} left after it.` : 'It fills the last place on your body.'); }
  /* round 162: the family it forms (its price first), or the one it is a part of */ const nf = [...(b.fams ?? [])].filter((f) => !a.fams?.has(f)).map((f) => FAMILY[f]); let fam = '';
  if (nf.length) { fam = `★ Forms the ${nf[0].name} family.`; out.unshift(`${PRICE_NAME[nf[0].price]}: ${nf[0].cost}`); } else { const f = FAMILIES.find((x) => x.stage === 'sea' && x.need.some((n) => n.includes(k))); if (f) fam = `Family: ${f.name}${f.frame ? ` (${FRAME_NAME[f.frame]} only)` : ''}.`; }
  return { gain: fam ? `${gain} ${fam}` : gain, cost: out.slice(0, 2).join(' ') };
}
/** Round 162: the body each frame organ and family needs, in words. */
export const FRAME_NAME: Record<string, string> = { worm: 'a sea serpent', leaf: 'a shield crawler', fish: 'a torpedo' };
/** Round 149: the dying sea (Sim.dusk): how high the dead water rises before the way opens, a starving hunter every few seconds (at most this
 *  often), when the last giant comes, the earliest the way up opens, and how fast the dead water follows you up after. */
export const DUSK = { rise: 1500, every: 7, most: 3, giant: 20, open: 60, chase: 45, below: 600, edge: 0.62, cap: 1050 };

/** Round 158 (the stand-in: "in play-s-n1 the thin body almost disappears behind its own parts ... Give it a readable minimum width"): the
 *  body's mean depth from s 0.2 to 0.8 against the plain oval's (its outline's depth times its girth, over its length, as the painting is laid).
 *  A body change (src/slots.ts applyMoves) that leaves the body under MIN_DEPTH of that is widened, all its girth evenly, back up to it: a long
 *  thin body is still long and thin, but never a line. */
export const depthOf = (g: Genome) => { const o = shapeOf(g); let d = 0; for (let i = 0; i <= 6; i++) { const s = 0.2 + i * 0.1; d += (o.top(s) + o.bot(s)) / 2 * girthAt(g, s) * joinAt(s) * bodyAt(g, s); } return d / 7 / g.len; } /* as draw.ts lays the painting: girth, the joints' pinch and a long body's taper to the tail */;
export const MIN_DEPTH = 0.62;
export function keepWidth(g: Genome): Genome {
  if (g.first) return g; const d = depthOf(g), ref = depthOf({ ...g, shape: undefined, len: 1, girth: [1, 1, 1, 1, 1], segs: 0, sides: undefined, shell: undefined }); if (!(d > 0) || d >= ref * MIN_DEPTH) return g;
  const k = Math.min(1.85 / Math.max(...g.girth) /* girthAt's own limit */, ref * MIN_DEPTH / d); g.girth = g.girth.map((x) => x * k); return g;
}
