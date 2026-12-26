/**
 * Round 144 (the 17:31 directions: "the rogue light elements and choices of the campaign ... making sure both cell and cambrian can work as
 * their own games"; the cell stage had "just not a lot of choices"): the cell stage's branches. After each of the first three divisions the
 * cell drifts on, and the player picks where to: each place changes what lives there (so which genes can be taken, by who is common), and how
 * dangerous it is. Two places open by microfossils (src/fossils.ts). Data only: Deep.fill scales its counts by `mul`, Deep.harm by `hurt`.
 */
import type { Kind } from './deep';

export type PlaceKey = 'mat' | 'sun' | 'crowd' | 'clear' | 'vent' | 'dark';
/** mul: how many of each kind live here, against the mat. hurt: every harm times this. tint: laid over the water. genes: who is common, so
 *  which genes come quickly. art: the cell painting shown on its card (what lives there most). */
export interface Place { key: PlaceKey; name: string; line: string; risk: string; prize: string; mul: Partial<Record<Kind, number>>; hurt: number; tint: string; art: string; danger: 1 | 2 | 3 }
export const PLACES: Record<PlaceKey, Place> = {
  mat: { key: 'mat', name: 'Over the mat', line: 'The shallow water as it always was.', risk: 'A little of every hunter.', prize: 'A little of every gene.', mul: {}, hurt: 1, tint: 'rgba(0,0,0,0)', art: 'cl_prey', danger: 2 },
  sun: { key: 'sun', name: 'Sunlit shallows', line: 'Bright water near the top, green with Euglena.', risk: 'Sun cells everywhere, with their sticky rays.', prize: 'Euglena all round: the eyespot and the whip come quickly.', mul: { alga: 2.4, blue: 2, helio: 1.8, didi: 0.7, amoeba: 0.6 }, hurt: 1, tint: 'rgba(255,214,110,.13)', art: 'cl_alga', danger: 2 },
  crowd: { key: 'crowd', name: 'A crowded bloom', line: 'A bloom of bacteria, and everything that eats them, and everything that eats those.', risk: 'Packs of Coleps and more Didinia, and every bite is 15% harder.', prize: 'Food everywhere, and the Didinium\u2019s darts to take.', mul: { bact: 1.6, prey: 1.9, coleps: 1.7, didi: 1.7 }, hurt: 1.15, tint: 'rgba(110,210,90,.12)', art: 'cl_didi', danger: 3 },
  clear: { key: 'clear', name: 'Open water', line: 'Clear water away from the mat, with little in it.', risk: 'Little food: the next division comes slowly.', prize: 'Few hunters, and their bites are 15% softer.', mul: { bact: 0.55, alga: 0.6, prey: 0.6, foram: 0.6, didi: 0.45, lacry: 0.45, helio: 0.45, coleps: 0.45, suct: 0.3, vamp: 0.3, amoeba: 0.5 }, hurt: 0.85, tint: 'rgba(170,230,255,.10)', art: 'cl_me', danger: 1 },
  vent: { key: 'vent', name: 'A warm seep', line: 'Warm water seeping up through the mat, thick with bacteria.', risk: 'Suctorians on every grain, and swan cells.', prize: 'Bacteria for the taking: the next division comes fast.', mul: { bact: 2.3, purple: 2.5, spiro: 2, suct: 2.5, lacry: 1.7 }, hurt: 1, tint: 'rgba(255,120,60,.13)', art: 'cl_purple', danger: 2 },
  dark: { key: 'dark', name: 'Under the mat\u2019s edge', line: 'Dim water under the overhang of the mat, where nothing green grows.', risk: 'Amoebas, and vampire amoebas, in the dark. Bites 10% harder.', prize: 'Forams and amoebas: walls, rays and false feet.', mul: { alga: 0.25, blue: 0.25, amoeba: 2.3, foram: 2.3, vamp: 2, prey: 0.7, helio: 0.5 }, hurt: 1.1, tint: 'rgba(2,8,26,.42)', art: 'cl_foram', danger: 3 },
};
/** Open from the first cell run. The rest are bought with microfossils. */
export const PLACE_START: PlaceKey[] = ['mat', 'sun', 'crowd', 'clear'];
/** How many ways on are offered at a division (one more with the "look" boon). */
export const WAYS = 2;
/** n distinct places to go on to, never the one the cell is in now (or it is no choice). r: the run's random. */
export function placeDraw(open: PlaceKey[], here: PlaceKey, n: number, r: () => number): PlaceKey[] {
  const pool = open.filter((k) => k !== here), out: PlaceKey[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return out;
}
