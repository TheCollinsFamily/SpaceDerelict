/**
 * Round 158 (the stand-in, on the 17:31 directions' "the meta game ... the cell only stage and the cambrian only stage making sure both cell
 * and cambrian can work as their own games, flesh out things like the menus and choices people expect in a game": "the run structure players
 * expect from the best roguelites ... a difficulty or 'heat' setting with named modifiers, and a seed or daily option ... an unlock tree ...
 * with new starting body plans ... In the Campaign, carry a cell lineage into the Cambrian start").
 *
 * Heat: named modifiers a player switches on at a run's start, each worth some heat, summed (Hades' Pact of Punishment). They open after the
 * game's first win, ride on top of the rung picked on the ladder, and pay: a run's fossils or microfossils grow a tenth for every point of heat.
 * The best heat a game was won at is kept. The daily run: one seed a day, the same for everyone, with two heat modifiers that day's seed picks.
 * Body plans: the ways a run can begin besides the plain body (Cambrian: made of round 157's body changes; the cell: round 157's shapes), each
 * bought in the Fossil record and chosen on the start screen. The campaign: the shape a cell ended its run as becomes the first animal's body.
 * Data and arithmetic only; Sim, Deep and the screens in main.ts read them.
 */
import type { CellForm } from './slots';

export type Game = 'c' | 's';
export interface Heat { key: string; name: string; does: string; heat: number }
/** The Cambrian's modifiers (Sim.heat reads them). */
export const SEA_HEAT: Heat[] = [
  { key: 'swift', name: 'Swift hunters', does: 'Every hunter swims 15% faster.', heat: 2 },
  { key: 'deep', name: 'Deep bites', does: 'Every bite on you does a quarter more.', heat: 2 },
  { key: 'lean', name: 'Lean seas', does: 'Food gives a fifth less DNA.', heat: 1 },
  { key: 'nocalm', name: 'No quiet corners', does: 'The map has no quiet corners: each one is a hunting ground.', heat: 1 },
  { key: 'clutch', name: 'A thin clutch', does: 'One egg fewer: one life fewer.', heat: 2 },
  { key: 'giants', name: 'Restless giants', does: 'Every giant has 40% more health.', heat: 3 },
];
/** The cell's modifiers (Deep.heat reads them). */
export const CELL_HEAT: Heat[] = [
  { key: 'swift', name: 'Swift hunters', does: 'Every hunter swims 15% faster.', heat: 2 },
  { key: 'teeth', name: 'Sharp teeth', does: 'Every bite on you does a quarter more.', heat: 2 },
  { key: 'hungry', name: 'Hungry division', does: 'Every division needs a fifth more food.', heat: 1 },
  { key: 'nocalm', name: 'No still water', does: 'The map has no still water: each is hunting water.', heat: 1 },
  { key: 'crowd', name: 'Crowded water', does: 'A third more hunters everywhere.', heat: 2 },
  { key: 'copy', name: 'One copy fewer', does: 'Your cell has one copy fewer (never fewer than one).', heat: 3 },
];
export const HEATS: Record<Game, Heat[]> = { c: CELL_HEAT, s: SEA_HEAT };
/**
 * Round 165 (the stand-in: "Each stage needs at least one run modifier you choose before starting ... so a new run begins with a real choice").
 * Heat opens only after a win, so a first run had nothing to choose. A run modifier is open from the first run: one at a time, each gives and
 * takes (Slay the Spire's Neow choices, Hades' Pact as a single card). One that is mostly harder pays like heat. Its key rides in the run's heat
 * list beside the heat keys, and Sim and Deep read it there. Starting kits: a part your run begins with, one free and the rest bought in the
 * Fossil record (fossils.ts KIT_BOONS).
 */
export interface Mod { key: string; name: string; gives: string; takes: string; pay: number }
export const MODS: Record<Game, Mod[]> = {
  s: [
    { key: 'm:rich', name: 'Rich water', gives: 'Food gives a quarter more DNA.', takes: 'Every hunter swims 15% faster.', pay: 0 },
    { key: 'm:iron', name: 'Iron sea', gives: 'Every bite on you does a fifth less.', takes: 'Food gives a fifth less DNA.', pay: 0 },
    { key: 'm:titans', name: 'Sea of giants', gives: 'Each run pays as if it had 3 heat.', takes: 'Every giant has 60% more health.', pay: 3 },
  ],
  c: [
    { key: 'm:broth', name: 'Rich broth', gives: 'Each division needs a fifth less food.', takes: 'A third more hunters everywhere.', pay: 0 },
    { key: 'm:tough', name: 'Tough membrane', gives: 'Every bite on you does a fifth less.', takes: 'Each division needs a fifth more food.', pay: 0 },
    { key: 'm:swarm', name: 'Swarming water', gives: 'Each run pays as if it had 3 heat.', takes: 'Half again as many hunters everywhere.', pay: 3 },
  ],
};
export interface Kit { key: string; name: string; part: string; does: string; cost: number; art: string }
export const KITS: Record<Game, Kit[]> = {
  s: [
    { key: 'scout', name: 'Scout', part: 'eye', does: 'Begin with a compound eye: you see hunters coming.', cost: 0, art: 'pk_eye' },
    { key: 'spiker', name: 'Spiker', part: 'spine', does: 'Begin with a spine: a biter pricks itself on you.', cost: 25, art: 'pk_spine' },
    { key: 'armour', name: 'Armoured', part: 'plate', does: 'Begin with a sclerite plate: bites on the back do less.', cost: 30, art: 'pk_plate' },
    { key: 'grabber', name: 'Grabber', part: 'grasp', does: 'Begin with grasping arms: hold what tries to swim off.', cost: 35, art: 'pk_grasp' },
  ],
  c: [
    { key: 'seer', name: 'Seer', part: 'eyespot', does: 'Begin with an eyespot: see farther in the dark water.', cost: 0, art: 'pc_eyespot' },
    { key: 'shelled', name: 'Shelled', part: 'shell', does: 'Begin with a shell: bites do less.', cost: 20, art: 'pc_shell' },
    { key: 'darter', name: 'Darter', part: 'darts', does: 'Begin with darts: shoot what hunts you.', cost: 25, art: 'pc_darts' },
    { key: 'floater', name: 'Floater', part: 'gas', does: 'Begin with gas vesicles: rise out of danger.', cost: 30, art: 'pc_gas' },
  ],
};
export const modOf = (g: Game, keys: readonly string[]) => MODS[g].find((m) => keys.includes(m.key));
export const heatOf = (g: Game, keys: readonly string[]) => HEATS[g].filter((h) => keys.includes(h.key)).reduce((a, h) => a + h.heat, 0) + (modOf(g, keys)?.pay ?? 0);
/** What heat pays: a tenth more fossils for every point. */
export const heatPay = (n: number, heat: number) => Math.round(n * (1 + 0.1 * heat));
/** Heat opens after a game's first win. */
export const heatOpen = (wins: number) => wins > 0;
/** The heat record kept between runs, one per game: the best heat won at, and the last chosen. */
export interface HeatMeta { best: number; on: string[]; /** round 165: the run modifier and the starting kit chosen */ mod?: string; kit?: string; daily?: Record<string, { best: number; won: boolean }> }
export const newHeatMeta = (): HeatMeta => ({ best: -1, on: [] });

// ── The daily run ───────────────────────────────────────────────────────────
/** The day's seed: D + year, month and day (D261226): the same for everyone on that day. */
export const dailyCode = (d: Date = new Date()) => `D${String(d.getFullYear() % 100).padStart(2, '0')}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
/** The day's two heat modifiers, picked from its seed (so a daily run is the same run for everyone that day). */
export function dailyHeat(g: Game, code: string): string[] {
  let h = 2166136261; for (const c of code + g) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const L = HEATS[g].map((x) => x.key), a = L.splice(h % L.length, 1)[0], b = L[(h >>> 8) % L.length]; return [a, b];
}
export const isDaily = (code: string) => /^D\d{6}$/.test(code);

// ── Body plans to begin with ────────────────────────────────────────────────
/** A Cambrian body plan: the body changes (src/slots.ts BODY_MOVES) the first animal is grown into when its own body becomes yours. */
export interface Plan { key: string; name: string; does: string; moves: string[]; cost: number; needs?: string; art?: string }
export const SEA_PLANS: Plan[] = [
  { key: 'plain', name: 'Its own body', does: 'The animal as it was found.', moves: [], cost: 0 },
  { key: 'serpent', name: 'Sea serpent', does: 'Long and thin, two more segments: turns tight, more flanks, less head.', moves: ['thin', 'more'], cost: 25 },
  { key: 'crawler', name: 'Shield crawler', does: 'Flat on legs under a head shield: breath back faster, more belly and head room, easier to see.', moves: ['flat', 'shield'], cost: 30, needs: 'serpent' },
  { key: 'torpedo', name: 'Torpedo', does: 'Tall with swimming lobes and a long snout: fast, sees and bites farther, turns wide.', moves: ['tall', 'snout'], cost: 35, needs: 'crawler' },
];
export const SEA_PLAN = Object.fromEntries(SEA_PLANS.map((p) => [p.key, p])) as Record<string, Plan>;
/** A cell shape to begin with (bought; round 157's shapes, which a division can still change). */
export const CELL_START_FORMS: { key: CellForm; cost: number; needs?: CellForm }[] = [
  { key: 'round', cost: 0 }, { key: 'rod', cost: 20 }, { key: 'star', cost: 25, needs: 'rod' }, { key: 'flat', cost: 25, needs: 'star' }, { key: 'tail', cost: 30, needs: 'flat' },
];

// ── The campaign: the cell's shape becomes the animal's body ────────────────
/** What each cell shape grows into when the line comes up into the Cambrian (the first animal's body as it becomes yours). */
export const CARRY: Record<CellForm, { moves: string[]; line: string }> = {
  round: { moves: [], line: 'A round cell: the animal keeps its own body.' },
  rod: { moves: ['tall'], line: 'A rod-shaped cell: your animal is a tall swimmer, fast and wide-turning.' },
  star: { moves: ['spines'], line: 'A star-shaped cell: your animal grows a row of spines down its back.' },
  flat: { moves: ['flat'], line: 'A flat cell: your animal is a flat crawler on rows of legs.' },
  tail: { moves: ['thin'], line: 'A long-tailed cell: your animal is long and thin.' },
};
