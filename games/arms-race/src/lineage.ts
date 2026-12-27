/**
 * Round 161 (the stand-in, on the 17:31 directions' "the meta game ... choices of the campaign": "the Campaign as its own full mode ... Play a
 * cell run, then carry its lineage into the Cambrian start so the cell you built shapes the animal you begin with ... the cell's shape, its
 * organelles and the choices you made (colony, parasite farmed, cold light) each give a named Cambrian starting trait ... pick a lineage goal
 * or a hardship at the start, and keep a lineage record across stages: ancestors and how they died. The end screen shows the whole family line").
 *
 * A campaign line: the goal and hardship chosen on its first screen, the traits the cell handed on, and every forebear, cell and animal, with how
 * it ended. Data and arithmetic only: Deep and Sim add forebears; main.ts draws the screens.
 */
import type { CellForm } from './slots';

export type GoalKey = 'far' | 'kin' | 'hunt';
export type HardKey = 'none' | 'hunted' | 'lean' | 'thin';
export interface Goal { key: GoalKey; name: string; need: string; pay: number }
/** What the line is for. Met at its end, it pays fossils. */
export const GOALS: Goal[] = [
  { key: 'far', name: 'Outlive the Cambrian', need: 'Reach the eighth sea, the Ordovician, with any animal of the line.', pay: 30 },
  { key: 'kin', name: 'A long family', need: 'Eight generations of animals before the line ends. A cell dividing is not a generation: it copies itself.', pay: 20 },
  { key: 'hunt', name: 'A line of hunters', need: 'Kill 40 animals across the line\u2019s seas.', pay: 25 },
];
export const GOAL = Object.fromEntries(GOALS.map((g) => [g.key, g])) as Record<GoalKey, Goal>;
export interface Hard { key: HardKey; name: string; does: string; cell: string[]; sea: string[] }
/** A hardship lies on both stages: one heat modifier in the cell and one in the Cambrian (src/heat.ts), which pay as heat does. */
export const HARDS: Hard[] = [
  { key: 'none', name: 'No hardship', does: 'The line meets the world as it is.', cell: [], sea: [] },
  { key: 'hunted', name: 'A hunted line', does: 'A third more hunters in the cell\u2019s waters; every hunter in the Cambrian swims 15% faster.', cell: ['crowd'], sea: ['swift'] },
  { key: 'lean', name: 'Lean times', does: 'Every division needs a fifth more food; in the Cambrian food gives a fifth less DNA.', cell: ['hungry'], sea: ['lean'] },
  { key: 'thin', name: 'A thin line', does: 'One copy fewer in the cell, and one egg fewer in the Cambrian.', cell: ['copy'], sea: ['clutch'] },
];
export const HARD = Object.fromEntries(HARDS.map((h) => [h.key, h])) as Record<HardKey, Hard>;

/** One ancestor: a cell that divided or burst, an animal that bred or was eaten. */
export interface Forebear { stage: 'cell' | 'sea'; at: string; end: string; died: boolean; t: number }
/** A trait the cell handed on, named, with where it came from and what it does in the Cambrian. */
export interface Trait { key: string; name: string; from: string; gives: string; kind: 'plan' | 'part' | 'gift' }
export interface CellSum { form: CellForm; strain: string; water: string; cells: number; has: string[]; guests: string[] }
export interface Lineage { goal: GoalKey; hard: HardKey; fore: Forebear[]; traits: Trait[]; cell?: CellSum; ended?: string }
/** Round 162: the generations that count for the goal: the animals of the line, each one a parent and its young; never a cell's divisions. */
export const KIN_GENS = 8;
export const seaGens = (L: Lineage) => L.fore.filter((f) => f.stage === 'sea').length;
export const cellDivs = (L: Lineage) => L.fore.filter((f) => f.stage === 'cell').length;
export const newLine = (goal: GoalKey, hard: HardKey): Lineage => ({ goal, hard, fore: [], traits: [] });

/** The cell's shape, as the animal's body: names for round 158's CARRY. */
export const FORM_TRAIT: Record<CellForm, { name: string; gives: string } | null> = {
  round: null,
  rod: { name: 'Swimmer\u2019s frame', gives: 'A tall body: fast, but turns wide.' },
  star: { name: 'Spined back', gives: 'A row of spines down the back.' },
  flat: { name: 'Crawler\u2019s body', gives: 'Flat, on rows of legs.' },
  tail: { name: 'Long body', gives: 'Long and thin: turns tight.' },
};
/** What a choice in the cell run hands on (on top of its parts): the key, and what the Cambrian does with it (Sim.stat reads Run.legacy). */
export const CHOICE_TRAIT: Record<string, { name: string; from: string; gives: string }> = {
  colony: { name: 'Many-celled body', from: 'You stayed together as a colony', gives: 'More body segments: room for more parts.' },
  lodgers: { name: 'Gut lodgers', from: 'You walled in your parasite and farmed it', gives: 'Food goes 15% further.' },
  light: { name: 'Cold light', from: 'You took a foram\u2019s cold light', gives: 'A glowing organ: a bite on you makes you flash.' },
  hardy: { name: 'Hardy line', from: 'No copy of your cell burst', gives: '10% more health.' },
  heat: { name: 'Heat-hardy', from: 'Your cell made heat-shock proteins', gives: 'Wounds close 15% faster: proteins that hold their shape.' },
  bloodied: { name: 'Hard-won line', from: 'Copies of your cell burst and the line went on', gives: 'You see 10% farther: the line learned to watch.' },
};
/** What Run.legacy keys do to an animal's numbers. */
export function legacyStats<S extends { food: number; hp: number; sight: number; heal: number }>(s: S, keys: readonly string[] | undefined): S {
  if (!keys?.length) return s;
  return { ...s, food: s.food * (keys.includes('lodgers') ? 1.15 : 1), hp: s.hp * (keys.includes('hardy') ? 1.1 : 1), sight: s.sight * (keys.includes('bloodied') ? 1.1 : 1), heal: s.heal * (keys.includes('heat') ? 1.15 : 1) };
}
/** Did the line meet its goal? */
export function goalMet(L: Lineage, at: { tier: number; won: boolean; kills: number }) {
  return L.goal === 'far' ? at.won || at.tier >= 7 : L.goal === 'kin' ? seaGens(L) >= KIN_GENS : at.kills >= 40;
}
/** One forebear as a line of the family record. */
export const foreLine = (f: Forebear) => `${f.end}, ${f.at}`;
const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
export const foreTime = (f: Forebear) => (f.stage === 'cell' ? mmss(f.t) : `${Math.max(1, Math.round(f.t / 60))} min`);
