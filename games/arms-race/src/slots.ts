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
/** How many parts each place holds; the back and the flanks grow in the later seas. */
export const seaCap = (tier: number): Record<SeaSlot, number> => ({ head: 3, back: 3 + (tier >= 2 ? 1 : 0), belly: 3, flanks: 2 + (tier >= 3 ? 1 : 0), tail: 2 });
const END = (k: PartKey) => k === 'tail' || k === 'flagellum';
/** Where a placed part is. Along the body s runs 0 (tail) to 1 (snout); side -1 is the back, +1 the belly. */
export function seaSlotOf(q: Pick<Placed, 'k' | 's' | 'side'>): SeaSlot {
  if (FLANK.has(q.k) && q.s > 0.2 && q.s < 0.74) return 'flanks';
  if (q.s >= 0.72) return 'head'; if (q.s <= 0.22) return 'tail'; return q.side === 1 ? 'belly' : q.side === -1 ? 'back' : 'flanks';
}
/** The places a part can be put. */
export function seaSlotsFor(k: PartKey): SeaSlot[] {
  const P = PART[k]; if (P.group === 'Mouths') return ['head']; if (END(k)) return ['tail']; if (FLANK.has(k)) return ['flanks'];
  if (k === 'crest') return ['head']; if (k === 'sail') return ['back']; if (k === 'spinneret') return ['tail', 'belly'];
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
export const seaCount = (g: Genome) => { const n: Record<SeaSlot, number> = { head: 0, back: 0, belly: 0, flanks: 0, tail: 0 }; for (const q of g.parts) if (!q.loan) n[seaSlotOf(q)]++; return n; };
/**
 * Puts a part in a place, if it fits there: a free spot in that place, room on the body, and the place not full. `add` is sim.ts addPart
 * (passed in, so this file stays free of the simulation). Returns the new genome, or why it did not fit.
 */
export function seaPlace(g: Genome, tier: number, k: PartKey, slot: SeaSlot, add: (g: Genome, tier: number, k: PartKey, size: number, s: number, side: -1 | 0 | 1) => boolean, clone: (g: Genome) => Genome): { g: Genome } | { why: string } {
  if (!seaSlotsFor(k).includes(slot)) return { why: `${PART[k].name} cannot go on the ${slot}.` };
  if (seaCount(g)[slot] >= seaCap(tier)[slot]) return { why: `Your ${slot} is full: take a part off it first.` };
  const tries = END(k) ? [[0, 0] as [number, 0]] : PART[k].group === 'Mouths' ? [[1, 0] as [number, 0], ...SPOTS.head] : SPOTS[slot];
  for (const [s, side] of tries) { const t = clone(g); if (!add(t, tier, k, 1, s, side)) continue; const q = t.parts[t.parts.length - 1]; if (q.k === k && seaSlotOf(q) === slot) return { g: t }; }
  return { why: `No room on the ${slot}: the body is full there.` };
}
/** The best place for a part: the first of its places that it fits in. */
export function seaBest(g: Genome, tier: number, k: PartKey, add: Parameters<typeof seaPlace>[4], clone: (g: Genome) => Genome) {
  let why = ''; for (const sl of seaSlotsFor(k)) { const r = seaPlace(g, tier, k, sl, add, clone); if ('g' in r) return { ...r, slot: sl }; why ||= r.why; } return { why: why || 'No room on the body.' };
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
export const cellCap = (cells: number): Record<CellSlot, number> => { const m = Math.min(2, Math.max(0, cells - 1)); return { front: 2 + m, rear: 1 + m, skin: 2 + m, inside: 2 + m }; };
export const cellCount = (ks: Iterable<DeepPart>) => { const n: Record<CellSlot, number> = { front: 0, rear: 0, skin: 0, inside: 0 }; for (const k of ks) n[CELL_SLOT[k]]++; return n; };
/** Keeps the genes that fit their places, first come first kept: the slots hold for the player, the bots and the tests alike. */
export function cellFit(ks: DeepPart[], cells: number): DeepPart[] { const cap = cellCap(cells), n = cellCount([]), out: DeepPart[] = []; for (const k of ks) { const s = CELL_SLOT[k]; if (n[s] < cap[s]) { n[s]++; out.push(k); } } return out; }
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
export interface Zone<K extends string> { key: K; x: number; y: number; r: number }
export function drawZones<K extends string>(x: CanvasRenderingContext2D, defs: SlotDef<K>[], zones: Zone<K>[], lit: Set<K>, hot: K | null, n: Record<K, number>, cap: Record<K, number>, t: number) {
  x.save(); x.font = 'bold 17px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const z of zones) { const d = defs.find((q) => q.key === z.key)!, on = lit.has(z.key), h = hot === z.key;
    x.globalAlpha = on ? 0.95 : 0.4; x.strokeStyle = d.col; x.lineWidth = h ? 5 : on ? 3.5 : 2; x.setLineDash(h ? [] : [9, 7]); x.lineDashOffset = on ? -t * 30 : 0; x.beginPath(); x.arc(z.x, z.y, z.r * (h ? 1.06 : 1), 0, 7); x.stroke();
    if (on) { x.fillStyle = d.col; x.globalAlpha = h ? 0.2 : 0.09; x.fill(); }
    x.setLineDash([]); x.globalAlpha = on ? 1 : 0.7; const ly = z.y - z.r - 14, lbl = `${d.name} ${n[z.key]}/${cap[z.key]}`, w = x.measureText(lbl).width + 16; x.fillStyle = 'rgba(6,14,18,.82)'; x.beginPath(); x.roundRect(z.x - w / 2, ly - 13, w, 26, 13); x.fill(); x.fillStyle = d.col; x.fillText(lbl, z.x, ly + 1); }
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
