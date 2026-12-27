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
import { CELL_START_FORMS, KITS, SEA_PLANS } from './heat';
import { CELL_FORM } from './slots';

export interface Purse { have: number; all: number; got: string[] }
export const newPurse = (): Purse => ({ have: 0, all: 0, got: [] });
export const owns = (p: Purse | undefined, key: string) => !!p?.got.includes(key);

/** kind: what it is, for how the screen draws it. what: the part, place, strain or animal it opens. */
export interface Boon { key: string; name: string; does: string; cost: number; kind: 'part' | 'egg' | 'dna' | 'animal' | 'life' | 'look' | 'place' | 'strain' | 'pool' | 'sea' | 'more' | 'plan' | 'shape' /* round 158 */ | 'kit' /* round 165 */; what?: string;
  /** Round 151 (the stand-in: "fossils are spent on a visible unlock tree ... model it on the best of the genre: the Hades mirror, or Dead Cells'
   *  blueprints"): its row of the tree, and the boon before it in that row (bought first). */ branch?: string; needs?: string;
  /** Round 151: what a pool lets into the drafts (Cambrian parts at the moult, or cell parts at a division). */ pool?: string[]; /** Round 151: its painted card, public/art/<art>.webp */ art?: string }
/** Round 151: a row of the tree. */ export interface Branch { key: string; name: string; line: string }

/** A Cambrian run's fossils: something for dying in the first sea, three for every sea lived through, one for every species new to the
 *  book this run (at most ten), and a share for outliving the ice. A first run that dies in the second sea leaves about ten. */
export const fossilsFor = (o: { tier: number; won: boolean; fresh: number }) => 4 + 3 * o.tier + Math.min(10, o.fresh) + (o.won ? 20 : 0);
/** A cell run's microfossils: something for bursting at once, four for every division, two for every step down the waters, ten for coming
 *  out the other side, and two for every danger dot above one of the places it went on to (risk: their sum; round 144's two real runs on one
 *  seed, one safe and one risky, left the same 29, and the risky way paid nothing). A first run that bursts after one division leaves seven. */
export const microFor = (o: { div: number; won: boolean; water: number; risk?: number }) => 3 + 4 * o.div + 2 * o.water + (o.won ? 10 : 0) + 2 * (o.risk ?? 0);

/** The Cambrian's boons that are not animals (each locked animal is a boon of its own, ANIMAL_COST, built from STARTS in main.ts). */
export const FOSSIL_BRANCHES: Branch[] = [
  { key: 'born', name: 'Born with', line: 'Parts in your body editor from the first sea, before any animal has given them.' },
  { key: 'moult', name: 'The moult', line: 'New kinds of part that can grow when your skin splits.' },
  { key: 'seas', name: 'New seas', line: 'Seas that can open at a fork, each with its own animals.' },
  { key: 'clutch', name: 'The clutch', line: 'What every Cambrian run begins with.' },
  { key: 'plans', name: 'Body plans', line: 'Bodies your first animal can grow into, chosen as a run starts.' },
  /* round 165 */ { key: 'kits', name: 'Starting kits', line: 'A part your first animal is born with, chosen as a run starts.' },
];
export const FOSSIL_BOONS: Boon[] = [
  { key: 'know:plate', kind: 'part', what: 'plate', name: 'Known from birth: sclerite plates', does: 'Armour plates are in your editor from the first sea, before any animal has given them.', cost: 20, branch: 'born', art: 'pk_plate' },
  { key: 'know:shovel', kind: 'part', what: 'shovel', name: 'Known from birth: the digging scoop', does: 'Dig in by the floor and hide, from the first sea.', cost: 20, branch: 'born', needs: 'know:plate', art: 'pk_shovel' },
  { key: 'know:muscle', kind: 'part', what: 'muscle', name: 'Known from birth: striking muscle', does: 'A faster strike, from the first sea.', cost: 30, branch: 'born', needs: 'know:shovel', art: 'mt_muscle' },
  { key: 'know:venom', kind: 'part', what: 'venom', name: 'Known from birth: stinging cells', does: 'Stings that burn what touches you, from the first sea.', cost: 35, branch: 'born', needs: 'know:muscle', art: 'pk_venom' },
  { key: 'pool:lights', kind: 'pool', name: 'Lights and colours', does: 'A decoy lure, pigment cells, a lantern organ and a camera eye can grow at a moult.', cost: 25, branch: 'moult', pool: ['lure', 'pigment', 'glow', 'lens'], art: 'mt_lights' },
  { key: 'pool:grip', kind: 'pool', name: 'Arms and grips', does: 'Tentacles, grasping arms, pincers and a net gland can grow at a moult.', cost: 30, branch: 'moult', needs: 'pool:lights', pool: ['tentacle', 'grasp', 'pincer', 'web'], art: 'mt_grip' },
  { key: 'pool:odd', kind: 'pool', name: 'Strange weapons', does: 'A sound organ, spore mines, a snapping claw and a lightning organ can grow at a moult.', cost: 40, branch: 'moult', needs: 'pool:grip', pool: ['boom', 'mine', 'popper', 'arc'], art: 'mt_odd' },
  { key: 'more:moult', kind: 'more', name: 'A deeper moult', does: 'Four parts to choose from at every moult instead of three.', cost: 45, branch: 'moult', needs: 'pool:odd', art: 'mt_more' },
  { key: 'sea:Guanshan', kind: 'sea', what: 'Guanshan', name: 'A new sea: Guanshan', does: 'Guanshan can be offered as a way on from the fourth sea: mud-floor arthropods in olive water.', cost: 25, branch: 'seas', art: 'mt_sea1' },
  { key: 'sea:The Spence Shale', kind: 'sea', what: 'The Spence Shale', name: 'A new sea: the Spence Shale', does: 'The Spence Shale can be offered as a way on from the fifth sea: a deep, cold basin of dark mud.', cost: 30, branch: 'seas', needs: 'sea:Guanshan', art: 'mt_sea2' },
  { key: 'sea:Linyi', kind: 'sea', what: 'Linyi', name: 'A new sea: Linyi', does: 'Linyi can be offered as a way on from the sixth sea: sunlit shallows crowded with trilobites.', cost: 35, branch: 'seas', needs: 'sea:The Spence Shale', art: 'mt_sea3' },
  { key: 'dna', kind: 'dna', name: 'A full yolk', does: 'Every run begins with 30 DNA to spend.', cost: 25, branch: 'clutch', art: 'mt_yolk' },
  { key: 'egg', kind: 'egg', name: 'A bigger clutch', does: 'Every run begins with one more egg: one more life.', cost: 40, branch: 'clutch', needs: 'dna', art: 'mt_egg' },
];
/* round 158 (the stand-in: "an unlock tree ... with new starting body plans"): the body plans and the cell's starting shapes */
FOSSIL_BOONS.push(...SEA_PLANS.filter((p) => p.cost).map((p): Boon => ({ key: 'plan:' + p.key, kind: 'plan', what: p.key, name: 'Body plan: ' + p.name.toLowerCase(), does: p.does, cost: p.cost, branch: 'plans', needs: p.needs ? 'plan:' + p.needs : undefined, art: 'mt_bp_' + p.key })));
/** What waking one locked animal costs (its deed still opens it free). */
export const ANIMAL_COST = 35;

/** The cell stage's boons that are not cells (each locked cell is a boon of its own, STRAIN_COST). */
export const MICRO_BRANCHES: Branch[] = [
  { key: 'places', name: 'Places', line: 'Where a cell can drift to after a division.' },
  { key: 'organelles', name: 'Organelles', line: 'New parts that can be offered when your cell divides.' },
  { key: 'membrane', name: 'The membrane', line: 'What every cell run begins with.' },
  { key: 'shapes', name: 'Shapes', line: 'Shapes your cell can begin as, chosen as a run starts.' },
  /* round 165 */ { key: 'kits', name: 'Starting kits', line: 'A gene your cell begins with, chosen as a run starts.' },
];
export const MICRO_BOONS: Boon[] = [
  { key: 'place:vent', kind: 'place', what: 'vent', name: 'A new place: a warm seep', does: 'Warm water thick with bacteria, and with suctorians.', cost: 20, branch: 'places' },
  { key: 'place:dark', kind: 'place', what: 'dark', name: 'A new place: under the mat\u2019s edge', does: 'Dim water full of amoebas and forams: walls, rays and false feet.', cost: 25, branch: 'places', needs: 'place:vent' },
  { key: 'cpool:feed', kind: 'pool', name: 'Strange mouths', does: 'A feeding veil and sticky rays can be offered when you divide.', cost: 20, branch: 'organelles', pool: ['veil', 'rays'], art: 'mt_cfeed' },
  { key: 'cpool:odd', kind: 'pool', name: 'Strange organelles', does: 'A gas vacuole, sun-fed partners and a heat-proof skin can be offered when you divide.', cost: 30, branch: 'organelles', needs: 'cpool:feed', pool: ['gas', 'symb', 'heat'], art: 'mt_codd' },
  { key: 'more:div', kind: 'more', name: 'A richer division', does: 'Four parts to choose from at every division instead of three.', cost: 40, branch: 'organelles', needs: 'cpool:odd', art: 'mt_cmore' },
  { key: 'look', kind: 'look', name: 'Feel the water', does: 'After each division, three ways on to choose from instead of two.', cost: 20, branch: 'membrane', art: 'mt_look' },
  { key: 'life', kind: 'life', name: 'A thicker membrane', does: 'Every cell run begins with one more life.', cost: 30, branch: 'membrane', needs: 'look', art: 'mt_life' },
];
MICRO_BOONS.push(...CELL_START_FORMS.filter((f) => f.cost).map((f): Boon => ({ key: 'shape:' + f.key, kind: 'shape', what: f.key, name: 'Begin as: ' + CELL_FORM[f.key].name.toLowerCase(), does: CELL_FORM[f.key].does, cost: f.cost, branch: 'shapes', needs: f.needs ? 'shape:' + f.needs : undefined, art: 'mt_cf_' + f.key })));
/* round 165 (the stand-in: "Starting body plans and starting kits unlock there, so a new run begins with a real choice"): each bought kit opens the next */
const kitBoons = (g: 's' | 'c'): Boon[] => KITS[g].filter((k) => k.cost).map((k, i, a) => ({ key: 'kit:' + k.key, kind: 'kit', what: k.key, name: 'Starting kit: ' + k.name.toLowerCase(), does: k.does, cost: k.cost, branch: 'kits', needs: i ? 'kit:' + a[i - 1].key : undefined, art: k.art }));
FOSSIL_BOONS.push(...kitBoons('s')); MICRO_BOONS.push(...kitBoons('c'));
/** Round 165: the starting kits a purse has (the free one always). */
export const kitsOwned = (g: 's' | 'c', p: Purse | undefined) => KITS[g].filter((k) => !k.cost || owns(p, 'kit:' + k.key)).map((k) => k.key);
/** Round 158: the body plans and cell shapes a purse has (the plain body and the round cell always). */
export const plansOwned = (p: Purse | undefined) => SEA_PLANS.filter((x) => !x.cost || owns(p, 'plan:' + x.key)).map((x) => x.key);
export const shapesOwned = (p: Purse | undefined) => CELL_START_FORMS.filter((x) => !x.cost || owns(p, 'shape:' + x.key)).map((x) => x.key);
/** What opening a locked cell early costs (its deed still opens it free). */
export const STRAIN_COST: Partial<Record<StrainKey, number>> = { swift: 20, whip: 20, armoured: 25, sunproof: 25, hunter: 30, amoeboid: 30, quick: 35, crowned: 40 };

/** Pays a run into the purse. */
export function earn(p: Purse, n: number) { p.have += n; p.all += n; return n; }
/** Spends on a boon. False (and nothing spent) if it is owned or the purse is short. */
/** Round 151: a boon can be bought once the one before it in its row is owned. */
export const ready = (p: Purse | undefined, b: Boon) => !b.needs || owns(p, b.needs);
/** Round 151: what a purse still keeps out of the drafts (the pools not yet bought), the seas not yet open, and whether the extra card is owned. */
export const shutPool = (p: Purse | undefined, boons: Boon[]) => new Set(boons.filter((b) => b.kind === 'pool' && !owns(p, b.key)).flatMap((b) => b.pool ?? []));
export const shutSeas = (p: Purse | undefined) => new Set(FOSSIL_BOONS.filter((b) => b.kind === 'sea' && !owns(p, b.key)).map((b) => b.what!));
export function spend(p: Purse, key: string, cost: number): boolean { if (owns(p, key) || p.have < cost) return false; p.have -= cost; p.got.push(key); return true; }

export const knownParts = (p: Purse | undefined) => FOSSIL_BOONS.filter((b) => b.kind === 'part' && owns(p, b.key)).map((b) => b.what as PartKey);
export const openPlaces = (p: Purse | undefined, start: PlaceKey[]) => [...start, ...MICRO_BOONS.filter((b) => b.kind === 'place' && owns(p, b.key)).map((b) => b.what as PlaceKey)];
