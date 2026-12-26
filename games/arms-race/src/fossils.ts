/**
 * Round 144: what a line leaves when it ends, kept between runs and spent on lasting unlocks (the 17:31 directions: "the rogue light elements";
 * the stand-in's ask: "something you keep from a run that dies ... it should take a few runs to fill, and a screen should show what's still
 * locked and how to get it"). Two purses, one per game, so each stands on its own: fossils from the Cambrian, microfossils from the cell stage.
 * Every run pays, a lost one too, more the farther it got. What they buy is never raw strength in a sea: ways to begin (animals, cells, parts
 * known from birth, places to drift to) and a little more room (an egg, a life, a third way on). What a deed opens can also be bought, and a
 * deed still opens it free. Data and the arithmetic only: the screens are in main.ts.
 */
import type { PartKey } from './data';
import type { PlaceKey } from './places';
import type { StrainKey } from './cellrun';

export interface Purse { have: number; all: number; got: string[] }
export const newPurse = (): Purse => ({ have: 0, all: 0, got: [] });
export const owns = (p: Purse | undefined, key: string) => !!p?.got.includes(key);

/** kind: what it is, for how the screen draws it. what: the part, place, strain or animal it opens. */
export interface Boon { key: string; name: string; does: string; cost: number; kind: 'part' | 'egg' | 'dna' | 'animal' | 'life' | 'look' | 'place' | 'strain'; what?: string }

/** A Cambrian run's fossils: something for dying in the first sea, three for every sea lived through, one for every species new to the
 *  book this run (at most ten), and a share for outliving the ice. A first run that dies in the second sea leaves about ten. */
export const fossilsFor = (o: { tier: number; won: boolean; fresh: number }) => 4 + 3 * o.tier + Math.min(10, o.fresh) + (o.won ? 20 : 0);
/** A cell run's microfossils: something for bursting at once, four for every division, two for every step down the waters, ten for coming
 *  out the other side, and two for every danger dot above one of the places it went on to (risk: their sum; round 144's two real runs on one
 *  seed, one safe and one risky, left the same 29, and the risky way paid nothing). A first run that bursts after one division leaves seven. */
export const microFor = (o: { div: number; won: boolean; water: number; risk?: number }) => 3 + 4 * o.div + 2 * o.water + (o.won ? 10 : 0) + 2 * (o.risk ?? 0);

/** The Cambrian's boons that are not animals (each locked animal is a boon of its own, ANIMAL_COST, built from STARTS in main.ts). */
export const FOSSIL_BOONS: Boon[] = [
  { key: 'egg', kind: 'egg', name: 'A bigger clutch', does: 'Every run begins with one more egg: one more life.', cost: 40 },
  { key: 'dna', kind: 'dna', name: 'A full yolk', does: 'Every run begins with 30 DNA to spend.', cost: 25 },
  { key: 'know:plate', kind: 'part', what: 'plate', name: 'Known from birth: sclerite plates', does: 'Armour plates are in your editor from the first sea, before any animal has given them.', cost: 20 },
  { key: 'know:shovel', kind: 'part', what: 'shovel', name: 'Known from birth: the digging scoop', does: 'Dig in by the floor and hide, from the first sea.', cost: 20 },
  { key: 'know:muscle', kind: 'part', what: 'muscle', name: 'Known from birth: striking muscle', does: 'A faster strike, from the first sea.', cost: 30 },
  { key: 'know:venom', kind: 'part', what: 'venom', name: 'Known from birth: stinging cells', does: 'Stings that burn what touches you, from the first sea.', cost: 35 },
];
/** What waking one locked animal costs (its deed still opens it free). */
export const ANIMAL_COST = 35;

/** The cell stage's boons that are not cells (each locked cell is a boon of its own, STRAIN_COST). */
export const MICRO_BOONS: Boon[] = [
  { key: 'life', kind: 'life', name: 'A thicker membrane', does: 'Every cell run begins with one more life.', cost: 30 },
  { key: 'look', kind: 'look', name: 'Feel the water', does: 'After each division, three ways on to choose from instead of two.', cost: 20 },
  { key: 'place:vent', kind: 'place', what: 'vent', name: 'A new place: a warm seep', does: 'Warm water thick with bacteria, and with suctorians.', cost: 20 },
  { key: 'place:dark', kind: 'place', what: 'dark', name: 'A new place: under the mat\u2019s edge', does: 'Dim water full of amoebas and forams: walls, rays and false feet.', cost: 25 },
];
/** What opening a locked cell early costs (its deed still opens it free). */
export const STRAIN_COST: Partial<Record<StrainKey, number>> = { swift: 20, whip: 20, armoured: 25, sunproof: 25, hunter: 30, amoeboid: 30, quick: 35, crowned: 40 };

/** Pays a run into the purse. */
export function earn(p: Purse, n: number) { p.have += n; p.all += n; return n; }
/** Spends on a boon. False (and nothing spent) if it is owned or the purse is short. */
export function spend(p: Purse, key: string, cost: number): boolean { if (owns(p, key) || p.have < cost) return false; p.have -= cost; p.got.push(key); return true; }

export const knownParts = (p: Purse | undefined) => FOSSIL_BOONS.filter((b) => b.kind === 'part' && owns(p, b.key)).map((b) => b.what as PartKey);
export const openPlaces = (p: Purse | undefined, start: PlaceKey[]) => [...start, ...MICRO_BOONS.filter((b) => b.kind === 'place' && owns(p, b.key)).map((b) => b.what as PlaceKey)];
