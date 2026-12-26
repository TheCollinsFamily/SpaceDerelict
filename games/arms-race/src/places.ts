/**
 * Round 144 (the 17:31 directions: "the rogue light elements and choices of the campaign ... making sure both cell and cambrian can work as
 * their own games"; the cell stage had "just not a lot of choices"): the cell stage's branches. After each of the first three divisions the
 * cell drifts on, and the player picks where to: each place changes what lives there (so which genes can be taken, by who is common), and how
 * dangerous it is. Two places open by microfossils (src/fossils.ts). Data only: Deep.fill scales its counts by `mul`, Deep.harm by `hurt`.
 */
import type { Kind } from './deep';

export type PlaceKey = 'mat' | 'sun' | 'crowd' | 'clear' | 'vent' | 'dark' | 'gather' /* round 147: the finale, never offered at a fork */;
/** mul: how many of each kind live here, against the mat. hurt: every harm times this. tint: laid over the water. genes: who is common, so
 *  which genes come quickly. art: the cell painting shown on its card (what lives there most). */
/** Round 145 (the stand-in: "make each cell-stage place look and play like its own place the moment you arrive"): how it looks. water: the
 *  three stops of the water's gradient; floor: its painting (public/art, null: none, far below) and how strongly it shows; murk: a fog over
 *  everything, creatures too; dark: how dark it is past the small circle you can see; beams: how strong the light shafts are; fx: its own
 *  particles (what kind, how many, their colour). */
export interface Look { water: [string, string, string]; floor: string; floorA: number; murk: number; dark: number; beams: number; fx: 'motes' | 'specks' | 'glitter' | 'rise' | 'glints' | 'streaks' | 'pulses'; fxN: number; fxCol: string }
export interface Place { key: PlaceKey; name: string; line: string; risk: string; prize: string; mul: Partial<Record<Kind, number>>; hurt: number; tint: string; art: string; danger: 1 | 2 | 3; /** round 145: what you play with here, in one line */ feature: string; look: Look }
export const PLACES: Record<PlaceKey, Place> = {
  mat: { key: 'mat', name: 'Over the mat', line: 'The shallow water as it always was.', risk: 'A little of every hunter.', prize: 'A little of every gene.', mul: {}, hurt: 1, tint: 'rgba(0,0,0,0)', art: 'cl_prey', danger: 2, feature: 'Suctorians on the mat, and from the first division vampire amoebas under it.', look: { water: ['#0f3e48', '#06222b', '#00070a'], floor: 'bg_deep1', floorA: 0.3, murk: 0, dark: 0, beams: 1, fx: 'motes', fxN: 14, fxCol: '170,220,230' } },
  sun: { key: 'sun', name: 'Sunlit shallows', line: 'Bright water near the top, green with Euglena.', risk: 'Sun cells everywhere, with their sticky rays.', prize: 'Euglena all round: the eyespot and the whip; sun cells carry green lodgers.', mul: { alga: 2.4, blue: 2, helio: 1.8, didi: 0.7, amoeba: 0.6 }, hurt: 1, tint: 'rgba(255,214,110,.13)', art: 'cl_alga', danger: 2, feature: 'Pools of sunlight drift over the sand: in one you warm and mend, and algae gather there, and sun cells.', look: { water: ['#6fb59a', '#2a6a55', '#0a2a20'], floor: 'bg_pl_sun', floorA: 0.42, murk: 0, dark: 0, beams: 2.6, fx: 'glitter', fxN: 40, fxCol: '255,226,140' } },
  crowd: { key: 'crowd', name: 'A crowded bloom', line: 'A bloom of bacteria, and everything that eats them, and everything that eats those.', risk: 'Packs of Coleps and more Didinia, and every bite is 15% harder.', prize: 'Food everywhere, and the Didinium\u2019s darts to take.', mul: { bact: 1.6, prey: 1.9, coleps: 1.7, didi: 1.7 }, hurt: 1.15, tint: 'rgba(110,210,90,.12)', art: 'cl_didi', danger: 3, feature: 'Rafts of bacteria float here: a feast, and suctorians sit round each one to guard it.', look: { water: ['#46602a', '#1f3212', '#070d04'], floor: 'bg_pl_crowd', floorA: 0.45, murk: 0.5, dark: 0, beams: 0.35, fx: 'specks', fxN: 120, fxCol: '170,200,90' } },
  clear: { key: 'clear', name: 'Open water', line: 'Clear water away from the mat, with little in it.', risk: 'Little food: the next division comes slowly.', prize: 'Few hunters, bites 15% softer, and blue-green bacteria: gas vesicles.', mul: { blue: 1.6 /* round 146: floating blue-green bacteria, with their gas vesicles */, bact: 0.45, alga: 0.45, prey: 0.4, foram: 0.45, didi: 0.35, lacry: 0.35, helio: 0.3, coleps: 0.3, suct: 0, vamp: 0, amoeba: 0.35 }, hurt: 0.85, tint: 'rgba(170,230,255,.10)', art: 'cl_me', danger: 1, feature: 'A strong current carries you, and everything else, across empty water.', look: { water: ['#4f9fc4', '#1b6a8c', '#07283a'], floor: 'bg_deep1', floorA: 0.05, murk: 0, dark: 0, beams: 1.6, fx: 'streaks', fxN: 26, fxCol: '220,245,255' } },
  vent: { key: 'vent', name: 'A warm seep', line: 'Warm water seeping up through the mat, thick with bacteria.', risk: 'Suctorians on every grain, and swan cells.', prize: 'Bacteria for the taking, and purple bacteria: heat-shock proteins.', mul: { bact: 2.3, purple: 2.5, spiro: 2, suct: 2.5, lacry: 1.7 }, hurt: 1, tint: 'rgba(255,120,60,.13)', art: 'cl_purple', danger: 2, feature: 'Hot seeps draw you in: they burn you, but feed your next division fast.', look: { water: ['#5a3020', '#2a140a', '#080302'], floor: 'bg_pl_vent', floorA: 0.42, murk: 0, dark: 0, beams: 0.3, fx: 'rise', fxN: 60, fxCol: '255,170,100' } },
  dark: { key: 'dark', name: 'Under the mat\u2019s edge', line: 'Dim water under the overhang of the mat, where nothing green grows.', risk: 'Amoebas, and vampire amoebas, in the dark. Bites 10% harder.', prize: 'Forams and amoebas: walls, rays, false feet, and a cold light.', mul: { alga: 0.25, blue: 0.25, amoeba: 2.3, foram: 2.3, vamp: 2, prey: 0.7, helio: 0.5 }, hurt: 1.1, tint: 'rgba(2,8,26,.42)', art: 'cl_foram', danger: 3, feature: 'You see only close by, and the Didinium finds you only close by too.', look: { water: ['#0b1622', '#04080e', '#000000'], floor: 'bg_pl_dark', floorA: 0.3, murk: 0, dark: 0.93, beams: 0, fx: 'glints', fxN: 30, fxCol: '90,255,220' } },
  /* Round 147 (the stand-in: "a final place with a finale ... the first merger into a multicellular colony"): after the last division the cell
   * drifts here, where cells of its own kind gather. Join one and the run is won; the hunters that follow them are the last danger. */
  gather: { key: 'gather', name: 'Where your kind gather', line: 'Dusk water where cells of your own kind drift together.', risk: 'The hunters follow your kind here: more Didinia, and every bite counts.', prize: 'Join one of your kind and the run is won: the first sex.', mul: { kin: 2, didi: 1.6, coleps: 0.6, suct: 0.5 }, hurt: 1.1, tint: 'rgba(150,90,200,.12)', art: 'cl_me', danger: 3, feature: 'Your own kind call from all round: find one, hold on to it, and your line goes on.', look: { water: ['#4a3d6a', '#22183c', '#07040f'], floor: 'bg_deep1', floorA: 0.18, murk: 0, dark: 0, beams: 0.8, fx: 'pulses', fxN: 7, fxCol: '230,170,255' } },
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
