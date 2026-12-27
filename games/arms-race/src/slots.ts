/**
 * Round 156: the slots of a body, shared by both games.
 *
 * The stand-in for Collins: "At each moult (Cambrian) and each division (cell), you place parts into slots on the creature, shown large.
 * There are limited slots: head, back, belly, flanks and tail. Every part takes space, costs DNA and has a trade-off, and some pairs work
 * together ... Fit it into the body screen you already have and share the code between the two games."
 *
 * The animal has five places (head, back, belly, flanks, tail), the cell four (front, rear, skin, inside). Each place holds so many
 * parts; which places a part can go in is a rule of the part. This file holds the rules and the pieces of screen both builders use:
 * the row of slots, the list of pairs that work together, and the rings drawn on the large picture.
 */
import { kitsOf, KITS, PART, type PartKey, type Placed } from './data';
import type { Genome } from './sim';
import type { DeepPart } from './deep';

export interface SlotDef<K extends string> { key: K; name: string; hint: string; col: string }

// ── The animal ───────────────────────────────────────────────────────────────
export type SeaSlot = 'head' | 'back' | 'belly' | 'flanks' | 'tail';
export const SEA_SLOTS: SlotDef<SeaSlot>[] = [
  { key: 'head', name: 'Head', hint: 'Mouths, eyes and what meets the world first.', col: '#ffd34d' },
  { key: 'back', name: 'Back', hint: 'What a hunter sees from above: armour, sails, spines.', col: '#7fd0ff' },
  { key: 'belly', name: 'Belly', hint: 'Legs, scoops and what works along the floor.', col: '#ff9a62' },
  { key: 'flanks', name: 'Flanks', hint: 'Gills, organs and the senses along the side.', col: '#9dff8a' },
  { key: 'tail', name: 'Tail', hint: 'What drives you, and what you leave behind.', col: '#d79bff' },
];
/** Parts that sit on the flanks wherever they are along the middle of the body: what is inside, and what lines the side. */
export const FLANK = new Set<PartKey>(['gut', 'heart', 'muscle', 'adrenal', 'gill', 'lateral', 'pigment']);
/** How many parts each place holds: the back and the flanks grow in the later seas, and (round 157) the body decides the rest: segments
 *  make more flanks and back, a shield or a snout more head, legs more belly, a sail-fin swimmer more back (bodyRoom). */
export const seaCap = (tier: number, g?: Pick<Genome, 'segs' | 'shape' | 'shell' | 'sides'>): Record<SeaSlot, number> => { const r: Record<SeaSlot, number> = { head: 3, back: 3 + (tier >= 2 ? 1 : 0), belly: 3, flanks: 2 + (tier >= 3 ? 1 : 0), tail: 2 }; if (g) { const b = bodyRoom(g); for (const k of Object.keys(b) as SeaSlot[]) r[k] = Math.max(1, r[k] + (b[k] ?? 0)); } return r; };
/** What the body's build adds to each place (or takes away). */
export function bodyRoom(g: Pick<Genome, 'segs' | 'shape' | 'shell' | 'sides'>): Partial<Record<SeaSlot, number>> {
  const r: Partial<Record<SeaSlot, number>> = {}, add = (k: SeaSlot, n: number) => { r[k] = (r[k] ?? 0) + n; }, segs = g.segs ?? 0;
  if (segs >= 2) { add('flanks', Math.floor(segs / 2)); add('back', Math.floor(segs / 4)); add('belly', Math.floor(segs / 4)); }
  switch (g.shape) { case 'worm': add('flanks', 1); add('head', -1); break; case 'belly': add('belly', 1); add('flanks', 1); add('tail', -1); break; case 'leaf': add('belly', 1); add('back', -1); break; case 'fish': add('back', 1); add('belly', -1); break; case 'dome': add('back', 1); break; case 'head': add('head', 1); break; case 'snout': add('head', 1); add('flanks', -1); break; case 'waist': add('tail', 1); add('flanks', -1); break; }
  if (g.shell === 'shield' || g.shell === 'hood') add('head', 1); if (g.shell === 'dome' || g.shell === 'fold') add('back', -1);
  if (g.sides === 'leg') add('belly', 1); if (g.sides === 'lobe') add('back', 1); if (g.sides === 'spike') add('back', 1);
  return r;
}
/**
 * Round 157 (the stand-in: "let the moult change the body itself, not only what is bolted onto it ... more or fewer segments, long and thin
 * or short and wide, a flat crawler or a tall swimmer, a head shield or a long snout. Each change has a real trade-off in play, and the number
 * of slots follows the body"). Each is made of the body systems play already has (shapes.ts outlines, segments, bodies.ts shells and sides),
 * so its trade-off is the one those carry in stats(); `axis` says what it replaces, so two changes of one kind do not stack.
 */
export interface BodyMove { key: string; name: string; does: string; axis: 'shape' | 'segs' | 'shell' | 'sides' | 'frame'; cost: number; tier: number; ok?: (g: Genome) => boolean; apply: (g: Genome) => void }
const setShape = (k: string) => (g: Genome) => { g.shape = k; };
export const BODY_MOVES: BodyMove[] = [
  { key: 'more', name: 'Two more segments', does: 'Longer, with more room along the flanks and back, and a little more health. A little heavier to turn.', axis: 'segs', cost: 24, tier: 0, apply: (g) => { g.segs = (g.segs ?? 0) + 2; g.len += 0.12; } },
  { key: 'fewer', name: 'Two fewer segments', does: 'Shorter and quicker to turn, with less room along the flanks.', axis: 'segs', cost: 12, tier: 0, ok: (g) => (g.segs ?? 0) >= 2, apply: (g) => { g.segs = (g.segs ?? 0) - 2; g.len = Math.max(0.8, g.len - 0.12); } },
  { key: 'thin', name: 'Long and thin', does: 'A worm\'s body: turns tighter, one less health. More flanks, less head.', axis: 'frame', cost: 20, tier: 0, apply: (g) => { g.shape = 'worm'; g.len += 0.15; g.girth = g.girth.map((x) => x * 0.85); } },
  { key: 'wide', name: 'Short and wide', does: 'A deep belly: food is worth more, but slower. More belly and flanks, less tail.', axis: 'frame', cost: 20, tier: 0, apply: (g) => { g.shape = 'belly'; g.len = Math.max(0.8, g.len - 0.1); g.girth = g.girth.map((x) => x * 1.15); } },
  { key: 'flat', name: 'Flat crawler', does: 'Flat as a mat, on a row of walking legs: breath comes back faster and dashes harder, but easier to see. More belly, less back.', axis: 'frame', cost: 34, tier: 1, apply: (g) => { g.shape = 'leaf'; g.sides = 'leg'; } },
  { key: 'tall', name: 'Tall swimmer', does: 'A torpedo with swimming lobes down each side: much faster, but turns wider. More back, less belly.', axis: 'frame', cost: 34, tier: 1, apply: (g) => { g.shape = 'fish'; g.sides = 'lobe'; } },
  { key: 'shield', name: 'Head shield', does: 'One hard shield over the head: stops six of ten bites there, turns wider. More room on the head.', axis: 'shell', cost: 30, tier: 1, apply: (g) => { g.shell = 'shield'; } },
  { key: 'snout', name: 'Long snout', does: 'A long tapering snout: sees and bites a little farther, turns wider. More room on the head, less on the flanks.', axis: 'shape', cost: 22, tier: 0, apply: setShape('snout') },
  { key: 'dome', name: 'High back', does: 'A tall domed back over a flat foot: two more health, slower. More room on the back.', axis: 'shape', cost: 20, tier: 0, apply: setShape('dome') },
  { key: 'spines', name: 'Spined back', does: 'Two rows of long spines down the back: they hurt what bites you. More room on the back.', axis: 'sides', cost: 28, tier: 2, apply: (g) => { g.sides = 'spike'; } },
];
export const BODY_MOVE: Record<string, BodyMove> = Object.fromEntries(BODY_MOVES.map((m) => [m.key, m]));
/** A frame sets the shape and maybe the sides: it clears both first, and a shape or sides move clears what it replaces. */
export function applyMoves(g: Genome, keys: string[]) { for (const k of keys) { const m = BODY_MOVE[k]; if (!m) continue; if (m.axis === 'frame' || m.axis === 'shape') delete g.shape; if (m.axis === 'frame' || m.axis === 'sides') delete g.sides; m.apply(g); } return g; }
/** The body changes a moult offers: three the body does not have yet, open in this sea. */
export function bodyOffer(g: Genome, tier: number, r: () => number, n = 3): string[] {
  const have = (m: BodyMove) => m.key === 'shield' ? g.shell === 'shield' : m.key === 'spines' ? g.sides === 'spike' : m.key === 'flat' ? g.shape === 'leaf' : m.key === 'tall' ? g.shape === 'fish' : m.key === 'thin' ? g.shape === 'worm' : m.key === 'wide' ? g.shape === 'belly' : m.key === 'snout' || m.key === 'dome' ? g.shape === m.key : false;
  const pool = BODY_MOVES.filter((m) => m.tier <= tier && !have(m) && (!m.ok || m.ok(g))).map((m) => m.key), out: string[] = []; while (pool.length && out.length < n) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]); return out;
}
const END = (k: PartKey) => k === 'tail' || k === 'flagellum';
/** Where a placed part is. Along the body s runs 0 (tail) to 1 (snout); side -1 is the back, +1 the belly. */
export function seaSlotOf(q: Pick<Placed, 'k' | 's' | 'side'>): SeaSlot {
  if (FLANK.has(q.k) && q.s > 0.2 && q.s < 0.74) return 'flanks';
  if (q.s >= 0.72) return 'head'; if (q.s <= 0.22) return 'tail'; return q.side === 1 ? 'belly' : q.side === -1 ? 'back' : 'flanks';
}
/** The places a part can be put. */
export function seaSlotsFor(k: PartKey): SeaSlot[] {
  const P = PART[k]; if (P.group === 'Mouths') return ['head']; if (END(k)) return ['tail']; if (FLANK.has(k)) return ['flanks'];
  if (k === 'crest') return ['head', 'back'] /* round 157: on top of the head, or behind it on the back when the top of the head is taken (mouth and eyes sit there); never under the chin */; if (k === 'sail') return ['back']; /* round 162 */ if (k === 'melon') return ['head']; if (k === 'skirt') return ['belly']; if (k === 'coil') return ['back', 'belly']; if (k === 'spinneret') return ['tail', 'belly'];
  if (P.belly) return ['belly', 'head'];
  switch (P.group) { case 'Senses': return ['head', 'back', 'belly']; case 'Weapons': return ['head', 'back', 'tail', 'belly']; case 'Defense': return ['back', 'belly', 'head', 'tail']; case 'Movement': return ['back', 'belly', 'tail']; default: return ['back', 'belly', 'head', 'tail']; }
}
/** The spots tried, in turn, when a part is put in a place. */
const SPOTS: Record<SeaSlot, [number, -1 | 0 | 1][]> = {
  head: [[0.86, -1], [0.86, 1], [0.78, -1], [0.78, 1], [0.94, -1], [0.94, 1]],
  tail: [[0.12, -1], [0.12, 1], [0.18, -1], [0.18, 1], [0.06, -1], [0.06, 1]],
  back: [[0.5, -1], [0.38, -1], [0.62, -1], [0.3, -1], [0.68, -1]],
  belly: [[0.5, 1], [0.38, 1], [0.62, 1], [0.3, 1], [0.68, 1]],
  flanks: [[0.48, 1], [0.48, -1], [0.36, 1], [0.36, -1], [0.6, 1], [0.6, -1]],
};
/** Parts that stand on top of the body: on the head they go on top or not at all (round 157: a crest under the chin was a bug). */
export const TOP = new Set<PartKey>(['crest', 'sail']);
/** Round 163: parts that read only from above (an eye, a head shield, a lure on its stalk, a melon): the moult puts them on top, never under the
 *  chin; when the top of the head is full they go on the back, as near the head as they fit. A player who picks the place by hand can still put
 *  them anywhere they go (seaPlace without `auto`). */
export const UPPER = new Set<PartKey>(['stalk', 'helmet', 'lure', 'melon']);
export const seaCount = (g: Genome) => { const n: Record<SeaSlot, number> = { head: 0, back: 0, belly: 0, flanks: 0, tail: 0 }; for (const q of g.parts) if (!q.loan) n[seaSlotOf(q)]++; return n; };
/**
 * Puts a part in a place, if it fits there: a free spot in that place, room on the body, and the place not full. `add` is sim.ts addPart
 * (passed in, so this file stays free of the simulation). Returns the new genome, or why it did not fit.
 */
export function seaPlace(g: Genome, tier: number, k: PartKey, slot: SeaSlot, add: (g: Genome, tier: number, k: PartKey, size: number, s: number, side: -1 | 0 | 1) => boolean, clone: (g: Genome) => Genome, /** round 163: placed by the game, not by the player's hand (UPPER parts go on top) */ auto = false): { g: Genome } | { why: string } {
  if (!seaSlotsFor(k).includes(slot)) return { why: `${PART[k].name} cannot go on the ${slot}.` };
  if (seaCount(g)[slot] >= seaCap(tier, g)[slot]) return { why: `Your ${slot} is full: take a part off it first, or change the body to make room.` };
  const up = auto && (UPPER.has(k) || EYES.has(k)) /* round 165: an eye goes on top of the head */, tries = (END(k) ? [[0, 0] as [number, 0]] : PART[k].group === 'Mouths' ? [[1, 0] as [number, 0], ...SPOTS.head] : SPOTS[slot]).filter(([, side]) => !(TOP.has(k) || up) || side === -1)
    /* round 163: an upper part kept off the head's top goes on the back as near the head as it fits */ .sort((a, b) => up && slot === 'back' ? b[0] - a[0] : 0);
  for (const [s, side] of tries) { const t = clone(g); if (!add(t, tier, k, 1, s, side)) continue; const q = t.parts[t.parts.length - 1]; if (q.k === k && seaSlotOf(q) === slot) return { g: t }; }
  return { why: TOP.has(k) ? `${PART[k].name} stands on top of the ${slot}, and the top of your ${slot} is taken: take a part off it there first.` : `No room on the ${slot}: the body is full there.` };
}
/**
 * Round 163 (the stand-in: "give each part kind a slot along the body: eye and arms at the head, the shell over the back, spines along the back
 * or sides, the siphon at the rear, the lure on a stalk ahead of the mouth"): the place a part grows first, when it fits there. Before, a moult
 * or an event's graft tried the belly first for everything, so a build bunched under the front half (round 162's bastion: plate, spine and head
 * shield all on the belly).
 */
export const HOME: Partial<Record<PartKey, SeaSlot>> = {
  eye: 'head', lens: 'head', lenses: 'head', spot: 'head', stalk: 'head', feeler: 'head', nose: 'head', melon: 'head', crest: 'head', helmet: 'head',
  grasp: 'head', tentacle: 'head', pincer: 'head', hooks: 'head', lure: 'head', guard: 'head',
  plate: 'back', valve: 'back', chamber: 'back', enroll: 'back', spine: 'back', quills: 'back', sail: 'back', glow: 'back', pigment: 'back', slime: 'back', ink: 'back', venom: 'back',
  siphon: 'tail', tail: 'tail', lash: 'tail', club: 'tail', mine: 'tail',
  gill: 'flanks', pouch: 'belly', skirt: 'belly', leg: 'belly', bristle: 'belly', shovel: 'belly', coil: 'back',
};
/** Round 164: small parts that read as well from below, and give the top of the body up to an upper part (seaBest). */
const SIDEWAYS = new Set<PartKey>(['spot', 'pigment', 'slime', 'ink', 'venom', 'glow']);
/** Round 165: eyes, which belong at the head (seaBest). */
const EYES = new Set<PartKey>(['eye', 'lens', 'lenses'].filter((k) => k in PART) as PartKey[]);
const NEAR_HEAD: SeaSlot[] = ['head', 'back', 'flanks', 'belly', 'tail'];
/** A part's places, its home first. */
export const homeSlots = (k: PartKey): SeaSlot[] => { const all = seaSlotsFor(k), h = HOME[k]; return h && all.includes(h) ? [h, ...all.filter((x) => x !== h)] : all; };
/** The best place for a part: the first of its places that it fits in, its home first (round 163). */
export function seaBest(g: Genome, tier: number, k: PartKey, add: Parameters<typeof seaPlace>[4], clone: (g: Genome) => Genome): { g: Genome; slot: SeaSlot } | { why: string } {
  let why = ''; const all = homeSlots(k);
  /* round 163: an upper part first on the top of the head or the back near it, then wherever it goes, nearest the head first */
  /* round 164 (the stand-in on round 163: "the shell hangs under the chin"): when the top is full, an upper part takes the top place nearest the head
   * from a small part that reads as well from below (an eyespot, a gland, a pigment patch), and that part moves to the same place underneath */
  const swapIn = (from: number) => { for (const q of g.parts.filter((x) => x.side === -1 && !x.loan && SIDEWAYS.has(x.k) && x.s >= from).sort((a, b) => b.s - a.s)) {
    const t = clone(g), i = g.parts.indexOf(q); t.parts.splice(i, 1); if (!add(t, tier, k, 1, q.s, -1)) continue; const n = t.parts[t.parts.length - 1]; if (n.k !== k || n.side !== -1) continue;
    if (!add(t, tier, q.k, q.size, q.s, 1)) continue; const m = t.parts.pop()!; t.parts.push({ ...q, s: m.s, side: m.side }); const sl = seaSlotOf(n); if (sl === 'head' || sl === 'back') return { g: t, slot: sl }; } return null; };
  /* round 165 (the stand-in on round 164: "the eye is a large dark-red ball in the middle of the body ... Move the eye to the head"): an eye takes the
   * top of the head, or the eyespot's place by the head (the eyespot moves under), before it would go mid-back */
  /* round 166 (the stand-in on round 165: on the fork screen "Protohertzina's eye is still a dark-red dot in the middle of the body": the eyespot,
   * moved under by the round 165 swap): an eye grows OUT of the eyespot by the head, as eyes did, so the eyespot becomes it and is gone */
  if (EYES.has(k)) { const q = g.parts.find((x) => x.k === 'spot' && !x.loan && x.s >= 0.5); if (q) { const t = clone(g); t.parts.splice(g.parts.indexOf(q), 1); if (add(t, tier, k, 1, q.s, q.side === 1 ? -1 : q.side)) { const n = t.parts[t.parts.length - 1]; if (n.k === k) return { g: t, slot: (seaSlotOf(n) === 'back' ? 'back' : 'head') as SeaSlot }; } } }
  if (EYES.has(k)) { const r = seaPlace(g, tier, k, 'head', add, clone, true); if ('g' in r) return { ...r, slot: 'head' as SeaSlot }; const w = swapIn(0.6); if (w) return w; }
  if (UPPER.has(k)) for (const sl of all.filter((x) => x === 'head' || x === 'back')) { const r = seaPlace(g, tier, k, sl, add, clone, true); if ('g' in r) return { ...r, slot: sl }; }
  if (UPPER.has(k)) { const w = swapIn(0); if (w) return w; }
  for (const sl of UPPER.has(k) ? [...all].sort((a, b) => NEAR_HEAD.indexOf(a) - NEAR_HEAD.indexOf(b)) : all) { const r = seaPlace(g, tier, k, sl, add, clone); if ('g' in r) return { ...r, slot: sl }; why ||= r.why; } return { why: why || 'No room on the body.' };
}
/** The pairs that work together, each lit when the body has both halves, or half lit (1 of 2) when it has one. */
export function seaKits(g: Genome): Kit[] {
  const on = new Set(g.parts.filter((q) => !q.loan).map((q) => q.k)), lit = new Set(kitsOf(g.parts.filter((q) => !q.loan)));
  return KITS.map((k) => ({ name: k.name, does: k.does, on: lit.has(k.key), have: k.need.filter((n) => n.some((x) => on.has(x))).length, of: k.need.length, need: k.need.map((n) => n.map((x) => PART[x]?.name ?? x).slice(0, 2).join(' or ')) }))
    .filter((k) => k.have > 0).sort((a, b) => +b.on - +a.on || b.have - a.have);
}

// ── The cell ─────────────────────────────────────────────────────────────────
export type CellSlot = 'front' | 'rear' | 'skin' | 'inside';
export const CELL_SLOTS: SlotDef<CellSlot>[] = [
  { key: 'front', name: 'Front', hint: 'What eats and senses: mouths, rays, the eyespot.', col: '#ffd34d' },
  { key: 'rear', name: 'Rear', hint: 'What drives you: a whip, a jet.', col: '#d79bff' },
  { key: 'skin', name: 'Skin', hint: 'What a biter meets: walls, threads, darts, charge.', col: '#7fd0ff' },
  { key: 'inside', name: 'Inside', hint: 'What works within: pumps, bubbles, lodgers.', col: '#9dff8a' },
];
export const CELL_SLOT: Record<DeepPart, CellSlot> = {
  mouth: 'front', rays: 'front', veil: 'front', pseudo: 'front', eyespot: 'front', taste: 'front', lure: 'front', sense: 'front',
  whip: 'rear', motor: 'rear', jet: 'rear', pili: 'rear',
  shell: 'skin', wall: 'skin', tricho: 'skin', darts: 'skin', zap: 'skin', cilia: 'skin', glow: 'skin', toxin: 'skin',
  vacuole: 'inside', gas: 'inside', symb: 'inside', heat: 'inside', pump: 'inside', dna: 'inside', copy: 'inside', colony: 'inside',
};
/** How many genes each place holds: one more in each for every cell of the colony past the first, up to two more. */
export const cellCap = (cells: number, form: CellForm = 'round'): Record<CellSlot, number> => { const m = Math.min(2, Math.max(0, cells - 1)), f = CELL_FORM[form].room, r = { front: 2 + m, rear: 1 + m, skin: 2 + m, inside: 2 + m }; for (const k of Object.keys(f) as CellSlot[]) r[k] = Math.max(1, r[k] + (f[k] ?? 0)); return r; };
/**
 * Round 157 (the stand-in: "The cell gets the same kind of change, with shape choices like rod, star, flat or long-tailed, and its slot limits
 * follow the shape"). The shape is drawn (deepdraw.ts formK bends the membrane, and the painting with it), changes how the cell swims and is
 * bitten (deep.ts), and changes how many genes each place holds.
 */
export type CellForm = 'round' | 'rod' | 'star' | 'flat' | 'tail';
export interface FormDef { key: CellForm; name: string; does: string; science: string; room: Partial<Record<CellSlot, number>>; speed: number; turn: number; bite: number; dash: number }
export const CELL_FORMS: FormDef[] = [
  { key: 'round', name: 'Round', does: 'Nothing gained, nothing lost.', science: 'A sphere holds the most inside for the least skin: most free cells start round.', room: {}, speed: 1, turn: 1, bite: 1, dash: 1 },
  { key: 'rod', name: 'Rod', does: 'Long and narrow: a tenth faster, slower to turn. One more place at the front and the rear, one less inside.', science: 'Most bacteria that swim are rods: a long body slips through water with less drag for its size.', room: { front: 1, rear: 1, inside: -1 }, speed: 1.12, turn: 0.82, bite: 1, dash: 1 },
  { key: 'star', name: 'Star', does: 'Five stiff arms: bites do a fifth less, but slower. Two more places on the skin, one less inside.', science: 'Radiolarians and some diatoms grow into stars and spiked wheels: hard to swallow, hard to hold.', room: { skin: 2, inside: -1 }, speed: 0.88, turn: 1, bite: 0.8, dash: 1 },
  { key: 'flat', name: 'Flat', does: 'A wide thin disc: turns tighter, but slower. One more place on the skin and inside, one less at the rear.', science: 'Flat cells spread on a surface the way an amoeba does on glass, all skin and a thin inside.', room: { skin: 1, inside: 1, rear: -1 }, speed: 0.9, turn: 1.18, bite: 1, dash: 1 },
  { key: 'tail', name: 'Long-tailed', does: 'A drawn-out tail behind: dashes a fifth farther, turns wider. One more place at the rear.', science: 'Speculative: some sperm cells and a few protists drag a long tapering tail of the body itself behind them.', room: { rear: 1 }, speed: 1.04, turn: 0.9, bite: 1, dash: 1.2 },
];
export const CELL_FORM: Record<CellForm, FormDef> = Object.fromEntries(CELL_FORMS.map((f) => [f.key, f])) as Record<CellForm, FormDef>;
/** The membrane's radius at local angle a (0 the front), as a share of round. */
export function formK(form: CellForm | undefined, a: number): number {
  switch (form) { case 'rod': return 1 / Math.sqrt((Math.cos(a) / 1.42) ** 2 + (Math.sin(a) / 0.76) ** 2); case 'flat': return 1 / Math.sqrt((Math.cos(a) / 0.82) ** 2 + (Math.sin(a) / 1.3) ** 2) * (1 + 0.04 * Math.cos(a * 9));
    case 'star': return 0.8 + 0.55 * Math.max(0, Math.cos(a * 5)) ** 3; case 'tail': return 0.96 + 1.25 * Math.max(0, -Math.cos(a)) ** 10; default: return 1; }
}
export const cellCount = (ks: Iterable<DeepPart>) => { const n: Record<CellSlot, number> = { front: 0, rear: 0, skin: 0, inside: 0 }; for (const k of ks) n[CELL_SLOT[k]]++; return n; };
/** Keeps the genes that fit their places, first come first kept: the slots hold for the player, the bots and the tests alike. */
export function cellFit(ks: DeepPart[], cells: number, form: CellForm = 'round'): DeepPart[] { const cap = cellCap(cells, form), n = cellCount([]), out: DeepPart[] = []; for (const k of ks) { const s = CELL_SLOT[k]; if (n[s] < cap[s]) { n[s]++; out.push(k); } } return out; }
/** The cell's pairs (deep.ts CELL_KITS hold them and their rules). */
export interface CellKit { key: string; name: string; need: DeepPart[][]; does: string }
export function cellKits(list: CellKit[], has: Set<DeepPart>, name: (k: DeepPart) => string): Kit[] {
  return list.map((k) => { const have = k.need.filter((n) => n.some((x) => has.has(x))).length; return { name: k.name, does: k.does, on: have === k.need.length, have, of: k.need.length, need: k.need.map((n) => n.map(name).join(' or ')) }; }).filter((k) => k.have > 0).sort((a, b) => +b.on - +a.on);
}

// ── The screen, for both games ───────────────────────────────────────────────
export interface Kit { name: string; does: string; on: boolean; have: number; of: number; need: string[] }
export interface Chip { id: string; label: string; fresh?: boolean; can?: boolean }
/** The row of places: each with how full it is, its parts as chips (✕ takes one off), lit when the part in hand can go there. */
export function slotBar<K extends string>(defs: SlotDef<K>[], chips: Record<K, Chip[]>, cap: Record<K, number>, lit: Set<K>, hot: K | null = null) {
  return `<div class="sl-bar">${defs.map((d) => { const c = chips[d.key] ?? [], full = c.length >= cap[d.key];
    return `<div class="sl-slot${lit.has(d.key) ? ' lit' : ''}${hot === d.key ? ' hot' : ''}${full ? ' full' : ''}" data-slot="${d.key}" style="--sc:${d.col}" title="${d.hint}"><b>${d.name} <em>${c.length}/${cap[d.key]}</em></b><span class="sl-chips">${c.map((x) => `<span class="sl-chip${x.fresh ? ' fresh' : ''}" data-id="${x.id}">${x.label}${x.can === false ? '' : `<button class="sl-x" data-id="${x.id}" title="Take it off">✕</button>`}</span>`).join('')}${Array.from({ length: Math.max(0, cap[d.key] - c.length) }, () => '<span class="sl-empty"></span>').join('')}</span></div>`; }).join('')}</div>`;
}
/** The places as one line of pills, for a screen with no room for the whole row (the division screen's caption). */
export const slotPills = <K extends string>(defs: SlotDef<K>[], n: Record<K, number>, cap: Record<K, number>, lit: Set<K>) => `<span class="sl-pills">${defs.map((d) => `<span class="sl-pill${lit.has(d.key) ? ' lit' : ''}${n[d.key] >= cap[d.key] ? ' full' : ''}" style="--sc:${d.col}">${d.name} <b>${n[d.key]}/${cap[d.key]}</b></span>`).join('')}</span>`;
/** The pairs in a line or two: the lit ones, then the half-done ones with what they lack. */
export const kitLine = (ks: Kit[]) => ks.length ? `<span class="sl-kline">${ks.slice(0, 2).map((k) => k.on ? `<b>★ ${k.name}:</b> ${k.does}` : `<i>${k.name}</i> needs ${k.need.join(' + ')}.`).join(' ')}</span>` : '';
/** The pairs: lit when both halves are worn, with what the missing half is when only one is. */
export const kitList = (ks: Kit[]) => ks.length ? `<div class="sl-kits"><h4>Pairs that work together</h4>${ks.slice(0, 5).map((k) => `<div class="sl-kit${k.on ? ' on' : ''}"><b>${k.on ? '★ ' : ''}${k.name}</b> <span>${k.on ? k.does : `Needs ${k.need.join(' + ')}. ${k.does}`}</span></div>`).join('')}</div>` : '<div class="sl-kits"><h4>Pairs that work together</h4><div class="sl-kit"><span>Some parts work better together: a lantern and an eye, hooks and a sucker.</span></div></div>';
/** Rings on the large picture, one per place: lit where the part in hand can go, bright where the pointer is. */
export interface Zone<K extends string> { key: K; x: number; y: number; r: number; /** Round 157: where its label stands, off the body, with a leader line to the ring. */ lx?: number; ly?: number }
export function drawZones<K extends string>(x: CanvasRenderingContext2D, defs: SlotDef<K>[], zones: Zone<K>[], lit: Set<K>, hot: K | null, n: Record<K, number>, cap: Record<K, number>, t: number) {
  x.save(); x.font = 'bold 17px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const z of zones) { const d = defs.find((q) => q.key === z.key)!, on = lit.has(z.key), h = hot === z.key;
    x.globalAlpha = on ? 0.95 : 0.4; x.strokeStyle = d.col; x.lineWidth = h ? 5 : on ? 3.5 : 2; x.setLineDash(h ? [] : [9, 7]); x.lineDashOffset = on ? -t * 30 : 0; x.beginPath(); x.arc(z.x, z.y, z.r * (h ? 1.06 : 1), 0, 7); x.stroke();
    if (on) { x.fillStyle = d.col; x.globalAlpha = h ? 0.2 : 0.09; x.fill(); }
    x.setLineDash([]); x.globalAlpha = on ? 1 : 0.7; const lx = z.lx ?? z.x, ly = z.ly ?? z.y - z.r - 14, lbl = `${d.name} ${n[z.key]}/${cap[z.key]}`, w = x.measureText(lbl).width + 16;
    if (z.lx !== undefined) { const a = Math.atan2(ly - z.y, lx - z.x); x.strokeStyle = d.col; x.lineWidth = 1.5; x.beginPath(); x.moveTo(z.x + Math.cos(a) * z.r, z.y + Math.sin(a) * z.r); x.lineTo(lx, ly); x.stroke(); }
    x.fillStyle = 'rgba(6,14,18,.85)'; x.beginPath(); x.roundRect(lx - w / 2, ly - 13, w, 26, 13); x.fill(); x.fillStyle = d.col; x.fillText(lbl, lx, ly + 1); }
  x.restore();
}
export const zoneAt = <K extends string>(zones: Zone<K>[], X: number, Y: number, only?: Set<K>) => { let best: K | null = null, bd = 1e9; for (const z of zones) { if (only && !only.has(z.key)) continue; const q = Math.hypot(z.x - X, z.y - Y) / z.r; if (q < 1.15 && q < bd) { bd = q; best = z.key; } } return best; };
export const SLOT_CSS = `
.sl-bar{display:flex;gap:6px;flex-wrap:wrap}
.sl-slot{flex:1 1 0;min-width:92px;border:2px solid color-mix(in srgb,var(--sc) 45%,transparent);border-radius:12px;padding:5px 7px;background:rgba(6,16,22,.7);cursor:pointer;transition:background .15s,border-color .15s}
.sl-slot b{display:flex;justify-content:space-between;color:var(--sc);font-size:.92rem}.sl-slot b em{font-style:normal;color:#cfe;opacity:.8}
.sl-slot.lit{border-color:var(--sc);background:color-mix(in srgb,var(--sc) 16%,rgba(6,16,22,.85));box-shadow:0 0 0 2px color-mix(in srgb,var(--sc) 35%,transparent)}
.sl-slot.hot{background:color-mix(in srgb,var(--sc) 30%,rgba(6,16,22,.85))}.sl-slot.full:not(.lit) b em{color:#ff9c8a}
.sl-chips{display:flex;flex-wrap:wrap;gap:3px;margin-top:4px}.sl-chip{font-size:.78rem;background:rgba(255,255,255,.1);border-radius:8px;padding:2px 4px 2px 7px;display:inline-flex;align-items:center;gap:3px;color:#e8f4f4}
.sl-chip.fresh{background:color-mix(in srgb,var(--sc) 40%,transparent);color:#fff;font-weight:600}.sl-empty{width:22px;height:18px;border:1.5px dashed rgba(255,255,255,.22);border-radius:8px}
.sl-x{border:0;background:none;color:#ffb0a0;font-size:.8rem;padding:0 3px;cursor:pointer;min-height:0}
.sl-pills{display:flex;gap:5px;justify-content:center;flex-wrap:wrap;margin:.15em 0 .25em}.sl-pill{font-size:.8rem;padding:1px 8px;border-radius:10px;border:1.5px solid color-mix(in srgb,var(--sc) 50%,transparent);color:var(--sc)}.sl-pill b{color:#e8f4f4}.sl-pill.lit{background:color-mix(in srgb,var(--sc) 30%,transparent);border-color:var(--sc)}.sl-pill.full b{color:#ff9c8a}
.sl-kline{display:block;font-size:.84rem;line-height:1.3}.sl-kline b{color:#ffe27a}.sl-kline i{color:#cfe}
.sl-kits h4{margin:6px 0 3px;font-size:.9rem;color:#bcd}.sl-kit{font-size:.82rem;opacity:.62;margin:2px 0;line-height:1.25}.sl-kit.on{opacity:1}.sl-kit.on b{color:#ffe27a}
`;
