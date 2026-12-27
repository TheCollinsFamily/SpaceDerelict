/** Round 56 (Collins, Dec 23 2026: "making the start to the cell stage only or the cambrien stage only work as the own stand alone
 *  rouglites with unlocks and the like for people who strongly prefer one stage ... and for the way they display and work on the
 *  mudpuppy os"). The cell stage played on its own is a run: you pick a cell to start as (each one opened by a deed in the cell stage),
 *  and how deep the water is (finish on a water to open the next one down). The record of it is kept in the game's meta, for good. */
import type { Deep, Kind, RoadKey } from './deep';
import { WILDS, WILD_START, draft, type Wild, type WildKey } from './wild';
import { newPurse, type Purse } from './fossils';

export type StrainKey = 'plain' | 'crowned' | 'armoured' | 'swift' | 'sunproof' | 'hunter' | 'quick' | /* round 144 */ 'whip' | 'amoeboid';
export type CellDeedKey = 'stentor' | 'coleps' | 'neck' | 'torefree' | 'kills' | 'runs' | /* round 138: wild organelles */ 'near' | 'busy';
export interface Strain { key: StrainKey; name: string; gift: string; cost: string; color: string; deed?: { k: CellDeedKey; n: number; text: string } }
export const STRAINS: Strain[] = [
  { key: 'plain', name: 'Plain cell', gift: 'Nothing to start with: everything is still to win.', cost: '', color: '#7fd8d0' },
  { key: 'crowned', name: 'Crowned cell', gift: 'You start half way to your first division, with one more life.', cost: 'None: it is the Stentor\u2019s prize.', color: '#ffd36e', deed: { k: 'stentor', n: 1, text: 'Bring down the giant Stentor' } },
  { key: 'armoured', name: 'Armoured cell', gift: 'Coleps bites do half.', cost: 'You swim a little slower.', color: '#c9a36a', deed: { k: 'coleps', n: 4, text: 'Outgrow a pack of Coleps 4 times' } },
  { key: 'swift', name: 'Swift cell', gift: 'You start with cilia.', cost: 'One less life.', color: '#9fe39a', deed: { k: 'neck', n: 8, text: 'Make a swan cell miss 8 times' } },
  { key: 'sunproof', name: 'Sun-proof cell', gift: 'A sun cell\u2019s rays cannot hold you.', cost: 'One less life.', color: '#ffb86b', deed: { k: 'torefree', n: 5, text: 'Tear free of a sun cell 5 times' } },
  { key: 'hunter', name: 'Hunter cell', gift: 'You start with darts.', cost: 'Your first division needs a fifth more food.', color: '#ff9a8a', deed: { k: 'kills', n: 12, text: 'Eat 12 hunters from behind' } },
  /* round 144: the flagellate and the amoeba of round 143's start screen, now earned like every other cell (round 143 gave their parts free) */
  { key: 'whip', name: 'Flagellate', gift: 'You start with a whip.', cost: 'One less life.', color: '#8fe08a', deed: { k: 'runs', n: 5, text: 'Finish 5 cell runs' } },
  { key: 'amoeboid', name: 'Amoeba', gift: 'You start with false feet.', cost: 'One less life.', color: '#d6b2e8', deed: { k: 'kills', n: 25, text: 'Eat 25 hunters from behind' } },
  { key: 'quick', name: 'Quick cell', gift: 'Every division needs a fifth less food.', cost: 'One less life.', color: '#b9a6ff', deed: { k: 'runs', n: 3, text: 'Finish 3 cell runs' } },
];
export const STRAIN = Object.fromEntries(STRAINS.map((s) => [s.key, s])) as Record<StrainKey, Strain>;

/** How deep the water is: each one has its own rule and everything above it. Finish a run on the deepest open water to open the next. */
export const WATERS = [
  { name: 'Shallow water', rule: 'As it always was. Three copies of your cell: the third burst ends the run.' },
  { name: 'Busy water', rule: 'More hunters about, and their bites hurt half again as much. Three copies of your cell.' },
  { name: 'The angry giant', rule: 'The Stentor is angry from the first time it rises, and every hunter swims faster here and deeper. Three copies of your cell.' },
  { name: 'Thin water', rule: 'Every division needs a quarter more food, and one more hunter comes for it. Two copies of your cell.' },
  { name: 'Three lives', rule: 'You have three lives at most, and two copies of your cell.' },
  { name: 'One copy', rule: 'Burst once and the run is over.' },
] as const;

export interface CellMeta { /** Round 167: the synergies found (families.ts SYNERGIES), for the Codex. */ syn167?: string[]; /** Round 167: cell runs begun (runs counts the ones finished). */ begun?: number; /** Round 158: heat, the shape last chosen, and every gene a cell has carried (the codex). */ heat158?: import('./heat').HeatMeta; form158?: import('./slots').CellForm; seen158?: string[]; /** round 144: microfossils, and what they bought */ purse?: Purse; runs: number; wins: number; deeds: Partial<Record<CellDeedKey, number>>; open: StrainKey[]; top: number; best: Record<number, number>; last?: StrainKey; level?: number; /** round 138: the wild organelles open (WILD_START until one is earned) */ wild?: WildKey[]; /** round 138: the road aimed for last, and how often each was aimed for and reached */ aim?: RoadKey | null; roads?: Partial<Record<RoadKey, number>> }
/** Round 144: the cell stage's purse (src/fossils.ts). */
export const cellPurse = (m: CellMeta) => (m.purse ??= newPurse());
export const newCellMeta = (): CellMeta => ({ runs: 0, wins: 0, deeds: {}, open: ['plain'], top: 0, best: {} });
export const isOpen = (m: CellMeta, k: StrainKey) => k === 'plain' || m.open.includes(k);
export const progress = (m: CellMeta, s: Strain) => (s.deed ? Math.min(s.deed.n, Math.floor(m.deeds[s.deed.k] ?? 0)) : 0);

/** Counts a deed; returns the cells it opened. */
export function countDeed(m: CellMeta, k: CellDeedKey, n = 1): Strain[] {
  m.deeds[k] = (m.deeds[k] ?? 0) + n; const got: Strain[] = [];
  for (const s of STRAINS) if (s.deed && s.deed.k === k && !isOpen(m, s.key) && (m.deeds[k] ?? 0) >= s.deed.n) { m.open.push(s.key); got.push(s); }
  return got;
}
/** The shut cell nearest to opening, to show as what is next. */
export const nextStrain = (m: CellMeta) => STRAINS.filter((s) => s.deed && !isOpen(m, s.key)).sort((a, b) => progress(m, b) / b.deed!.n - progress(m, a) / a.deed!.n)[0];

/** Sets a fresh cell-stage Deep up as this run's cell, in this water. */
/** Round 138: a road to aim for at the start of a cell run. Each is one meal ahead on the gene that opens it (both sources give theirs at the
 *  second meal), and the end card says whether the cell got there. need: what the road asks, in the picker's words. */
export const AIMS: Record<RoadKey, { kind: Kind; need: string }> = {
  hunt: { kind: 'amoeba', need: 'Stay soft: grow no cell wall. False feet are one Amoeba away.' },
  armour: { kind: 'foram', need: 'Grow a wall. It is one Foram away.' },
  garden: { kind: 'foram', need: 'A wall, then swallow blue-green bacteria. The wall is one Foram away.' },
};
export function startRun(d: Deep, strain: StrainKey, water: number, aim: RoadKey | null = null) {
  d.strain = strain; d.water = water; d.aim = aim; const me = d.me; if (aim) { const k = AIMS[aim].kind; d.ate[k] = Math.max(d.ate[k] ?? 0, 1); }
  if (strain === 'crowned') { me.max += 1; me.got = d.need * 0.5; }
  if (strain === 'swift') { d.ulv.cilia = Math.max(d.ulv.cilia ?? 0, 1); d.has.add('cilia'); d.lvs.cilia = d.ulv.cilia; d.org.centri = Math.max(d.org.centri ?? 1, 2) /* round 58: cilia stand on basal bodies */; me.max -= 1; }
  /* round 144 */ for (const [k, p] of [['whip', 'whip'], ['amoeboid', 'pseudo']] as const) if (strain === k) { d.ulv[p] = Math.max(d.ulv[p] ?? 0, 1); d.has.add(p); d.lvs[p] = d.ulv[p]; me.max -= 1; }
  if (strain === 'hunter') { d.ulv.darts = Math.max(d.ulv.darts ?? 0, 1); d.has.add('darts'); d.lvs.darts = d.ulv.darts; }
  if (strain === 'sunproof' || strain === 'quick') me.max -= 1;
  if (water >= 4) me.max = Math.min(me.max, 3);
  /* round 139: in the two deepest waters the wild organelle is offered as the run starts (careless runs there burst before the first division, so no pick could save one) */ if (water >= 4 && !d.wild.key && d.wild.open.length) d.wild.offer = draft(d.wild.open);
  me.max += d.lifeK; me.hp = me.max;
}
/** A finished run (or a lost one, in the deepest water): counted into the record. What it opened comes back. */
export function endRun(m: CellMeta, won: boolean, secs: number, water: number, aim: RoadKey | null = null, road: RoadKey | null = null) {
  m.runs++; const reached = !!aim && won && aim === road; if (reached) (m.roads ??= {})[aim!] = (m.roads[aim!] ?? 0) + 1; let deeper = false, best = false; const opened: Strain[] = [];
  if (won) { m.wins++; if (!(m.best[water] <= secs)) { m.best[water] = Math.round(secs); best = true; } if (water >= m.top && m.top < WATERS.length - 1) { m.top = water + 1; deeper = true; } opened.push(...countDeed(m, 'runs')); if (water >= 1) countDeed(m, 'busy'); }
  return { deeper, best, opened, wilds: openWilds(m), reached };
}
export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

/** Round 138: the wild organelles open now. */
export const wildOpen = (m: CellMeta): WildKey[] => [...new Set([...WILD_START, ...(m.wild ?? [])])];
export const wildProgress = (m: CellMeta, w: Wild) => (w.deed ? Math.min(w.deed.n, Math.floor(m.deeds[w.deed.k] ?? 0)) : 0);
/** Opens every wild organelle whose deed is done; returns the ones opened now. */
export function openWilds(m: CellMeta): Wild[] { const got: Wild[] = []; for (const w of WILDS) if (w.deed && !wildOpen(m).includes(w.key) && (m.deeds[w.deed.k] ?? 0) >= w.deed.n) { (m.wild ??= []).push(w.key); got.push(w); } return got; }
