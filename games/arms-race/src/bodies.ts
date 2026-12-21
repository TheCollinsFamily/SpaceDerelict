/**
 * What a body is built like, beyond its outline: what covers it, what lies over the top, and what is repeated or branches along its sides. One of each.
 * They open sea by sea and cost DNA. Some combinations are plans that real animals had; those have a name, and do more. Data only.
 */
import type { StatKey } from './forms';
type X = Partial<Record<StatKey, number>>;
export type Layer = 'cover' | 'shell' | 'sides';
export interface Build { key: string; layer: Layer; name: string; does: string; science: string; cost: number; /** The first sea it is open in, from 0. */ tier: number; x: X;
  /** How much of the swimming wave is left in the body. */ bend?: number;
  /** Bites that land from here to here along the body (0 tail, 1 snout) are stopped so often. */ guard?: [number, number, number];
  /** Where a shell's picture lies: its middle and width in body lengths, and how far down the flank its lower edge is (0 the middle line, 1 the belly). */ lie?: [number, number, number];
  /** A shell's upper outline from its left to its right end, as shares of its height. */ top?: number[] }
const b = (layer: Layer, key: string, name: string, tier: number, cost: number, does: string, science: string, x: X, o: Partial<Build> = {}): Build => ({ key, layer, name, tier, cost, does, science, x, ...o });
export const BUILDS: Build[] = [
  b('cover', 'goo', 'Clear jelly', 0, 18, 'Bites slip off it, and it is hard to see. Two less health.', 'Comb jellies are more than 95% water. You can watch their last meal through the side.', { slip: 0.14, hide: -0.16, hp: -2 }, { bend: 1.7 }),
  b('cover', 'rings', 'Soft rings', 0, 18, 'Turns tighter, and digests better. One less health.', 'Velvet worms still wear the ringed, warty skin of the Cambrian lobopodians.', { turn: 0.1, food: 0.05, hp: -1 }, { bend: 1.25 }),
  b('cover', 'scales', 'Leaf scales', 1, 26, 'Two more health, and it hurts to bite. A little slower.', 'Wiwaxia was covered in overlapping scales with ribs so fine that they may have shone in colors.', { hp: 2, spines: 0.8, speed: -0.04 }, { bend: 0.8 }),
  b('cover', 'armor', 'Jointed armor', 2, 38, 'Four more health, and it stops one bite in seven. Stiff: it turns wider.', 'A hard skin in rings that slide into each other. About four of every five known animal species wear one.', { hp: 4, turn: -0.12, speed: -0.04 }, { bend: 0.4, guard: [0, 1, 0.14] }),
  b('cover', 'knobs', 'Knobbed hide', 2, 34, 'Six more health. Slower.', 'Sea stars and their kin build their skin out of small plates of crystal, each one honeycombed with holes.', { hp: 6, speed: -0.09 }, { bend: 0.65 }),
  b('shell', 'dome', 'Dome', 1, 30, 'Covers the back: stops half of the bites that land there. Slower.', 'Limpets have kept this shape for hundreds of millions of years. Waves and beaks slide off it.', { hp: 2, speed: -0.07 }, { guard: [0.18, 0.8, 0.5], lie: [0.48, 0.64, 0.15], top: [0.12, 0.43, 0.59, 0.72, 0.83, 0.92, 1.0, 0.91, 0.82, 0.71, 0.59, 0.4, 0.11] }),
  b('shell', 'shield', 'Head shield', 2, 34, 'Covers the head: stops six of ten bites there. Turns wider.', 'A trilobite\'s head was one hard shield, often drawn out into long spines at the corners.', { hp: 2, turn: -0.07 }, { guard: [0.56, 1, 0.6], lie: [0.75, 0.6, 0.95], top: [0.02, 0.07, 0.11, 0.14, 0.17, 0.23, 0.99, 1.0, 0.97, 0.92, 0.85, 0.72, 0.42] }),
  b('shell', 'fold', 'Folded shield', 2, 36, 'Covers the front two thirds: stops half of the bites there. A little slower.', 'Canadaspis and Odaraia swam inside a shield folded over the back, like a shrimp in a taco.', { hp: 2, speed: -0.05 }, { guard: [0.28, 0.95, 0.5], lie: [0.6, 0.74, 1.02], top: [0.19, 0.57, 0.74, 0.85, 0.93, 0.98, 1.0, 0.99, 0.94, 0.86, 0.7, 0.49, 0.3] }),
  b('shell', 'spiral', 'Coiled shell', 3, 46, 'Seven more health, and it stops seven of ten bites from behind. Much slower.', 'A coil is the way to carry a long shell on a short animal. Snails and their kin found it in the Cambrian.', { hp: 7, speed: -0.14, turn: -0.04 }, { guard: [0, 0.6, 0.7], lie: [0.4, 0.46, 0.2], top: [0.6, 0.81, 0.9, 0.95, 0.99, 1.0, 0.99, 0.97, 0.93, 0.86, 0.75, 0.53, 0.27] }),
  b('shell', 'hood', 'Pointed hood', 3, 46, 'Bites harder and goes faster. Turns wider.', 'Titanokorys carried a head shield as long as half its body, perhaps to plow through the mud.', { bite: 0.14, speed: 0.06, turn: -0.1 }, { guard: [0.6, 1, 0.35], lie: [0.86, 0.6, 0.85], top: [0.73, 0.99, 0.96, 0.93, 0.87, 0.79, 0.69, 0.61, 0.53, 0.46, 0.4, 0.35, 0.31] }),
  b('shell', 'cone', 'Straight cone', 4, 52, 'Faster, and stops seven of ten bites from behind. Turns much wider.', 'In the Ordovician, cousins of the squid lived in straight shells, some of them longer than a car.', { speed: 0.12, hp: 3, turn: -0.17 }, { guard: [0, 0.6, 0.7], lie: [0.16, 1, 1.35], top: [0.52, 0.58, 0.63, 0.67, 0.71, 0.75, 0.79, 0.83, 0.88, 0.91, 0.95, 0.99, 0.61] }),
  b('sides', 'lobe', 'Swimming lobes', 1, 30, 'A row of flaps down each side. Faster, and turns tighter.', 'Anomalocaris rowed with a wave running along its flaps, much as a cuttlefish does with its fin.', { speed: 0.13, turn: 0.08 }),
  b('sides', 'leg', 'Walking legs', 1, 28, 'A row of jointed legs, each with a gill. Breath comes back faster, and it dashes harder.', 'Every trilobite leg had two branches: one to walk on, and one like a feather that breathed.', { breathBack: 0.16, dash: 0.08 }),
  b('sides', 'frond', 'Fronds', 0, 26, 'It branches, and the branches branch. Food is worth more. Slower.', 'Rangeomorphs, among the first big living things, were built from one branching pattern repeated at every size.', { food: 0.14, breathBack: 0.08, speed: -0.08 }),
  b('sides', 'spike', 'Long spines', 2, 32, 'Two rows of spines on the back. They hurt what bites you.', 'Hallucigenia was first drawn upside down, walking on these.', { spines: 2.2, hp: 1, turn: -0.04 }),
  b('sides', 'branch', 'Branching body', 3, 42, 'The body itself divides into arms. Four more health, food is worth more, and more bites miss.', 'Sea lilies and basket stars grow arms that fork, and the forks fork again. A lost arm can grow back.', { hp: 4, food: 0.08, flinch: 0.1, speed: -0.07 }),
];
export const BUILD: Record<string, Build> = Object.fromEntries(BUILDS.map((x) => [x.layer + ':' + x.key, x]));
export interface Built { cover?: string; shell?: string; sides?: string; gift?: string[] }
/** Round 37: a build a sea gave you (its mark) is a first rough version, GIFT as strong as the same build made in the editor. Measured on fair runs
 *  (64 each): no marks 35 won; full strength 46; half 43; 0.3 won 35 and 40 (59%), deaths a minute back to the no-mark 0.30. */
export const GIFT = 0.3;
const given = (g: Built, x: Build) => !!g.gift?.includes(x.layer + ':' + x.key);
const weaker = (x: X): X => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, (v ?? 0) * GIFT]));
export const LAYERS: [Layer, string, string][] = [['cover', 'Made of', 'Plain skin'], ['shell', 'Over the top', 'Nothing'], ['sides', 'Along the sides', 'Nothing']];
export const buildOf = (g: Built, l: Layer): Build | undefined => g[l] ? BUILD[l + ':' + g[l]] : undefined;
export const builds = (g: Built): Build[] => LAYERS.map(([l]) => buildOf(g, l)).filter((x): x is Build => !!x);
export const buildCost = (g: Built) => builds(g).reduce((a, x) => a + x.cost, 0);

/** A plan real animals had: what it takes (null: nothing there; a list: any of them), and what it gives on top. */
export interface BodyPlan { key: string; name: string; beast: string; does: string; x: X; need: { [k in Layer]?: string[] | null } }
export const BODY_PLANS: BodyPlan[] = [
  { key: 'trilobite', name: 'Trilobite', beast: 'olenoides', does: 'Three more health, and bites 8% harder.', x: { hp: 3, bite: 0.08 }, need: { cover: ['armor'], shell: ['shield'], sides: ['leg'] } },
  { key: 'radiodont', name: 'Radiodont', beast: 'titanokorys', does: 'Bites 14% harder.', x: { bite: 0.14 }, need: { shell: ['hood'], sides: ['lobe'] } },
  { key: 'opabinia', name: 'Opabiniid', beast: 'opabinia', does: 'Turns 12% tighter, and sees further.', x: { turn: 0.12, sight: 0.1 }, need: { cover: ['rings'], shell: null, sides: ['lobe'] } },
  { key: 'wiwaxiid', name: 'Wiwaxiid', beast: 'wiwaxia', does: 'Its spines hurt much more.', x: { spines: 2 }, need: { cover: ['scales'], shell: null, sides: ['spike'] } },
  { key: 'halkieriid', name: 'Halkieriid', beast: 'halkieria', does: 'Four more health.', x: { hp: 4 }, need: { cover: ['scales'], shell: ['dome'] } },
  { key: 'lobopodian', name: 'Armored lobopodian', beast: 'hallucigenia', does: 'Spines hurt more, and food is worth more.', x: { spines: 1.2, food: 0.07 }, need: { cover: ['rings'], shell: null, sides: ['spike'] } },
  { key: 'bivalved', name: 'Bivalved arthropod', beast: 'canadaspis', does: 'Dashes 12% harder.', x: { dash: 0.12 }, need: { shell: ['fold'], sides: ['leg'] } },
  { key: 'rangeomorph', name: 'Rangeomorph', beast: 'charnia', does: 'Food is worth 10% more.', x: { food: 0.1 }, need: { cover: null, shell: null, sides: ['frond'] } },
  { key: 'combjelly', name: 'Comb jelly', beast: 'ctenorhabdotus', does: 'Harder to see, and faster.', x: { hide: -0.1, speed: 0.06 }, need: { cover: ['goo'], shell: null, sides: ['lobe'] } },
  { key: 'snail', name: 'Sea snail', beast: 'cyclonema', does: 'Less slow under its shell.', x: { speed: 0.08, turn: 0.06 }, need: { cover: null, shell: ['spiral'], sides: null } },
  { key: 'nautiloid', name: 'Nautiloid', beast: 'endoceras', does: 'Dashes 14% harder.', x: { dash: 0.14 }, need: { shell: ['cone'], sides: null } },
  { key: 'sealily', name: 'Sea lily', beast: 'glyptocrinus', does: 'Five more health.', x: { hp: 5 }, need: { cover: ['knobs'], shell: null, sides: ['branch'] } },
];
type Need = [Layer, string[] | null][];
export const planOf = (g: Built): BodyPlan | undefined => BODY_PLANS.find((p) => (Object.entries(p.need) as Need).every(([l, want]) => want ? want.includes(g[l] ?? '') : !g[l]));
/** What has to change to become this plan. */
export const missing = (g: Built, p: BodyPlan): string[] => (Object.entries(p.need) as Need).flatMap(([l, want]) => want ? want.includes(g[l] ?? '') ? [] : [BUILD[l + ':' + want[0]].name.toLowerCase()] : g[l] ? ['no ' + buildOf(g, l)!.name.toLowerCase()] : []);
/** Everything the build adds and takes. */
export const buildStats = (g: Built): X[] => { const p = planOf(g); return [...builds(g).map((x) => given(g, x) ? weaker(x.x) : x.x), ...(p ? [p.x] : [])]; };
/** The chance that the build stops a bite that lands at s. */
export const guardAt = (g: Built, s: number) => 1 - builds(g).reduce((a, x) => x.guard && s >= x.guard[0] && s <= x.guard[1] ? a * (1 - x.guard[2] * (given(g, x) ? GIFT : 1)) : a, 1);
