/**
 * Arms Race: the animals, the body parts, the starting lines and the eight stretches of time.
 * The first 81 animals, sizes and places come from the kids' game (Cambrian Monsters, where each was checked at a source); the species added
 * for this game were checked against their encyclopedia entries. Where the game departs from the record it says so in the note
 * (electric organs, venom outside jellyfish and their kin, rosters that outlive their rocks).
 */
import raw from './rigs.json';
import more from './more.json';

export interface Anim { l: number; t: number; w: number; h: number; secs: number }
export interface Rig { w: number; h: number; top: number[]; bot: number[] }
/** Animals with a painted 12-frame sheet. The others are one picture that the game bends and paddles itself. */
export const ANIMS = raw.anims as Record<string, Anim>;
export const RATIO = { ...raw.ratios, ...more.ratios } as Record<string, number>;
/** The plain oval bodies: their pictures' outlines. */
export const BODIES = more.bodies as Record<string, Rig>;
export const PART_RATIO = more.parts as Record<string, number>;

// ── Parts ────────────────────────────────────────────────────────────────────
export type PartKey = 'pore' | 'hooks' | 'rasp' | 'gnath' | 'probo' | 'comb' | 'mandible' | 'grasp' | 'cone'
  | 'spot' | 'hairs' | 'feeler' | 'eye' | 'lens'
  | 'cilia' | 'flagellum' | 'bristle' | 'leg' | 'ribbon' | 'flaps' | 'tail' | 'siphon'
  | 'slime' | 'spine' | 'plate' | 'pigment' | 'venom' | 'shock'
  | 'gut' | 'gill' | 'heart';
export type Group = 'Mouths' | 'Senses' | 'Movement' | 'Defense' | 'Organs';
export const GROUPS: Group[] = ['Mouths', 'Senses', 'Movement', 'Defense', 'Organs'];
/** bite: damage, seconds between bites and reach of a mouth that can bite. where: what the player is told about placing it. */
export interface Part { key: PartKey; name: string; group: Group; cost: number; does: string; where: string; science: string; plant?: boolean; meat?: boolean; bite?: [number, number, number]; belly?: boolean; sides?: boolean; maybe?: boolean }
const p = (key: PartKey, group: Group, name: string, cost: number, does: string, where: string, science: string, o: Partial<Part> = {}): Part => ({ key, group, name, cost, does, where, science, ...o });
export const PARTS: Part[] = [
  p('pore', 'Mouths', 'Mouth pore', 5, 'Swallows algae, plankton and scraps of meat. Cannot bite.', 'Works anywhere, best at the front.', 'The first mouths were a hole. Saccorhytus, half a billion years old, was little else.', { plant: true, meat: true }),
  p('hooks', 'Mouths', 'Grasping hooks', 15, 'Quick bites. Weak against shells unless you strike from behind.', 'Works anywhere, best at the front.', 'The oldest weapons in the record. Living arrow worms still snap shut on their prey with the same curved needles.', { meat: true, bite: [1.5, 0.45, 20] }),
  p('rasp', 'Mouths', 'Radula', 15, 'Grazes algae, and strips microbial mat twice as fast as any other mouth.', 'Works anywhere, best low at the front.', 'A ribbon of teeth that files food off rock. Snails still use one. Odontogriphus carried an early version.', { plant: true }),
  p('gnath', 'Mouths', 'Leg jaws', 20, 'Grind up plants and meat, shell and all, but only what is under you.', 'Belly only.', 'Gnathobases: the toothed bases of the legs, chewing as the animal walks. Trilobites and horseshoe crabs ate this way.', { plant: true, meat: true, bite: [1.7, 0.6, 22], belly: true }),
  p('probo', 'Mouths', 'Proboscis', 30, 'Plants and meat at long reach. Quick, weak bites.', 'Works anywhere, best at the front.', 'Opabinia hunted with a hose ending in a claw. Priapulid worms turn a spiny throat inside out.', { plant: true, meat: true, bite: [0.9, 0.3, 40] }),
  p('comb', 'Mouths', 'Filter comb', 25, 'Eats algae and sweeps in plankton from a wide area as you swim. The bigger, the wider.', 'Works anywhere, best at the front.', 'Tamisiocaris turned the arms of a hunter into sieves with a mesh about half a millimetre wide.', { plant: true }),
  p('mandible', 'Mouths', 'Mandibles', 30, 'Plants and meat. A short, strong bite that cracks shells.', 'Works anywhere, best at the front.', 'The jaws of insects, crabs and centipedes began as a pair of legs beside the mouth. Tokummia had them already.', { plant: true, meat: true, bite: [1.9, 0.6, 14] }),
  p('grasp', 'Mouths', 'Grasping arms', 30, 'Long reach and a hard bite. Shells turn it, unless you strike from behind.', 'Works anywhere, best at the front.', 'The spined front limbs of the radiodonts, found alone for a century and mistaken for headless shrimp.', { meat: true, bite: [2, 0.5, 28] }),
  p('cone', 'Mouths', 'Oral cone', 40, 'A slow, heavy bite that ignores shells.', 'Works anywhere, best at the front.', 'A ring of 32 overlapping tooth plates. It was first described as a jellyfish with a hole in it.', { meat: true, bite: [2.7, 0.85, 18] }),

  p('spot', 'Senses', 'Eyespot', 5, 'Tells light from dark. You see a little farther.', 'Half as good on the rear half.', 'A patch of pigment beside a nerve. One famous estimate takes it from here to a lens in under 400,000 generations.'),
  p('hairs', 'Senses', 'Touch bristles', 15, 'You feel the water move and flinch: some bites miss.', 'Works anywhere.', 'Stiff hairs on a nerve. A cockroach gets away from your foot the same way.'),
  p('feeler', 'Senses', 'Antenna', 20, 'Marks food and hunters beyond your sight at the edge of the screen. Bigger and more reach farther.', 'Works anywhere.', 'Chemical sense: smelling the water before you can see through it.'),
  p('eye', 'Senses', 'Compound eye', 20, 'You see much farther.', 'Half as good on the rear half.', 'Hundreds to thousands of lenses. Anomalocaris and its kin had some 16,000 or more in each eye.'),
  p('lens', 'Senses', 'Camera eye', 35, 'The farthest sight there is.', 'Half as good on the rear half.', 'One lens, one retina: your kind of eye. Metaspriggina, an early fish, already had a pair.'),

  p('cilia', 'Movement', 'Cilia', 10, 'Slow, smooth thrust and tight turns while you are tiny. Nearly useless once you are big.', 'Works anywhere.', 'Beating hairs. To something a millimetre long, water is as thick as syrup, and hairs can row in it.'),
  p('flagellum', 'Movement', 'Flagellum', 10, 'The first propeller. Strong while you are tiny, then it fades as you grow.', 'Full thrust only on the rear third.', 'A whip with motors along its length. Single cells swam with one for over a billion years before there were animals. Sperm still do.'),
  p('bristle', 'Movement', 'Bristle paddles', 15, 'Steady thrust at any size, and much more along the sea floor.', 'Belly only.', 'The chaetae of bristle worms: fleshy stubs with bundles of stiff hairs that grip mud and row through water.', { belly: true }),
  p('leg', 'Movement', 'Soft legs', 15, 'Fast along the sea floor. Little help in open water.', 'Belly only.', 'Lobopods: held stiff by water pressure, with claws at the tips. Every jointed leg on Earth comes from something like them.', { belly: true }),
  p('ribbon', 'Movement', 'Ribbon fin', 20, 'Tighter turns and some speed.', 'Back or belly, not the ends.', 'A fold of skin that ripples. Fins probably began like this, as a way not to roll over, long before they were engines.', { sides: true }),
  p('flaps', 'Movement', 'Swimming flaps', 30, 'Speed and the tightest turns. Needs some size to work.', 'Back or belly, not the ends.', 'Overlapping lobes that beat in a wave, front to back. Radiodonts flew rather than swam.', { sides: true }),
  p('tail', 'Movement', 'Tail fin', 40, 'The fastest thing in the sea, once you are big enough to push water instead of syrup.', 'Full thrust only on the rear third.', 'It needs a stiff rod, blocks of muscle on both sides and a brain to time them. Nothing swam like this until the first fish.'),
  p('siphon', 'Movement', 'Jet siphon', 30, 'A stronger, longer dash.', 'Works anywhere.', 'Water squeezed through a nozzle. The first cephalopods were learning it at the end of the Cambrian.'),

  p('slime', 'Defense', 'Slime glands', 10, 'Some bites slip off, and whatever bit you is slowed by a mouthful of it.', 'Works anywhere.', 'The cheapest armor there is. A hagfish can still choke a shark with it.'),
  p('spine', 'Defense', 'Spine', 15, 'Stabs what touches it, on the side you put it. Dash for double. Small ones cannot pierce a shell.', 'Put it where you expect trouble.', 'Hallucigenia wore seven pairs. It was first reconstructed upside down, walking on them.'),
  p('plate', 'Defense', 'Sclerite plate', 20, 'Often stops a bite landing near it. The bigger the plate, the more it covers. Heavy.', 'It only guards what it covers.', 'Mineral skeletons appear in many unrelated families within a few million years. Something was biting.'),
  p('pigment', 'Defense', 'Pigment cells', 20, 'Hunters have to come closer before they notice you.', 'Works anywhere.', 'Wiwaxia and Marrella shimmered, so color already mattered to something with eyes. Camouflage this good is a guess.', { maybe: true }),
  p('venom', 'Defense', 'Stinging cells', 35, 'A bite on you poisons the biter. Dashing leaves a toxic cloud.', 'Works anywhere.', 'Real in jellyfish and their kin, which were already here. On any other body it is speculation.', { maybe: true }),
  p('shock', 'Defense', 'Electric organ', 45, 'A discharge stuns and burns everything close. Recharges with time.', 'Works anywhere.', 'Speculation: no fossil shows one. Fish have since evolved it from muscle at least six separate times.', { maybe: true }),

  p('gut', 'Organs', 'Branched gut', 20, 'More growth and more DNA out of every mouthful.', 'Inside. Works anywhere.', 'Fossils of Leanchoilia and Naraoia still hold glands branching off the gut, for digesting big, rare meals.'),
  p('gill', 'Organs', 'Feathered gills', 20, 'Breath comes back faster, so you dash more. You last longer in dead water.', 'Works anywhere.', 'Oxygen was a fraction of today\'s. Big, fast bodies had to be paid for in gill.'),
  p('heart', 'Organs', 'Heart', 25, 'More health, and wounds close by themselves.', 'Inside. Works anywhere.', 'A pumping tube and its branches have been traced in Fuxianhuia, 518 million years old.'),
];
export const PART = Object.fromEntries(PARTS.map((x) => [x.key, x])) as Record<PartKey, Part>;
/** What every line can grow from the start. */
export const BASIC: PartKey[] = ['pore', 'spot', 'cilia', 'flagellum'];
/** Parts come in four sizes. A part covers as many sockets as its size: small ones give more for the room they take, big ones more for their DNA. */
export const POWER = [0, 1, 1.8, 2.5, 3.1], SCALE = [0, 0.62, 1, 1.38, 1.76], SIZES = ['', 'Small', 'Medium', 'Large', 'Huge'];
export const costOf = (k: PartKey, size: number) => Math.round(PART[k].cost * (0.5 + 0.5 * size));

// ── Where you begin ──────────────────────────────────────────────────────────
export type PlanKey = 'arrow' | 'radio' | 'priap' | 'moll' | 'chord' | 'lobo' | 'trilo' | 'bristle' | 'mandi';
export type Diet = 'meat' | 'plant' | 'both';
export interface Placed { k: PartKey; s: number; side: -1 | 0 | 1; size: number; rot: number }
/** beast: the painted animal you are until you first mate. born: what that animal can do, and the parts your new body starts with. */
export interface Plan { key: PlanKey; beast: string; name: string; kin: string; diet: Diet; eats: string; line: string; perk: string; skin: string; blood: string; tint: string; fate: string; born: Placed[] }
const born = (mouth: PartKey, mover: PartKey): Placed[] => [
  mouth === 'gnath' ? { k: mouth, s: 0.8, side: 1, size: 2, rot: 0 } : { k: mouth, s: 1, side: 0, size: 2, rot: 0 }, { k: mover, s: 0, side: 0, size: 2, rot: 0 }, { k: 'spot', s: 0.86, side: -1, size: 1, rot: 0 }];
export const DIETS: { key: Diet; name: string; line: string }[] = [
  { key: 'meat', name: 'Carnivores', line: 'Bite animals, then eat the pieces.' },
  { key: 'plant', name: 'Herbivores', line: 'Graze algae, mats and plankton.' },
  { key: 'both', name: 'Omnivores', line: 'Eat whatever is there.' },
];
export const PLANS: Plan[] = [
  { key: 'arrow', beast: 'protohertzina', name: 'Protohertzina', kin: 'Arrow worm', diet: 'meat', eats: 'Small animals, snatched in open water', line: 'A glass needle with a bundle of hooks for a face. One of the first hunters that swam.', perk: 'Dashes 25% faster', skin: 'striped glass', blood: '#cfd8c8', tint: '#a9c4dc', fate: 'You never left the story. Arrow worms are still among the most numerous hunters in the sea, half a billion years on, with the same hooks.', born: born('hooks', 'flagellum') },
  { key: 'radio', beast: 'stanleycaris', name: 'Stanleycaris', kin: 'Radiodont', diet: 'meat', eats: 'Anything it can hold', line: 'Three eyes, two clawed arms and a ring of teeth. From the family of the first giants.', perk: 'Bites 25% harder', skin: 'tiger bands', blood: '#2f7fc4', tint: '#e58a5a', fate: 'Your line ruled the sea, shrank to filter feeders and stragglers, and was gone by the Devonian. Nothing alive descends from it.', born: born('hooks', 'cilia') },
  { key: 'priap', beast: 'ottoia', name: 'Ottoia', kin: 'Priapulid worm', diet: 'meat', eats: 'Shellfish, worms, sometimes its own kind', line: 'A muscular tube that throws its own spiny throat at things. Its last meals are still inside the fossils.', perk: 'Mouths reach 40% farther', skin: 'fine rings', blood: '#b0559a', tint: '#c98a94', fate: 'Some twenty species of you are left, in cold mud, doing what you did here. It is not a glamorous way to outlast the dinosaurs.', born: born('hooks', 'cilia') },
  { key: 'moll', beast: 'kimberella', name: 'Kimberella', kin: 'Early mollusc', diet: 'plant', eats: 'Microbial mat, scraped off the sea floor', line: 'A soft dome with a frilled foot and a rake. Its feeding scratches are among the oldest there are.', perk: 'Breath returns 40% faster', skin: 'leopard blotches', blood: '#2f7fc4', tint: '#e2c3a0', fate: 'Shells, then squid, then the octopus: the closest thing to an alien mind this planet has made, out of a snail.', born: born('rasp', 'cilia') },
  { key: 'chord', beast: 'haikouichthys', name: 'Haikouichthys', kin: 'Chordate', diet: 'plant', eats: 'Plankton and algae, strained through its gills, as far as anyone can tell', line: 'A fish the length of a paperclip: no jaws, no bones, a stiff rod down its back.', perk: 'Swims 12% faster', skin: 'chevrons', blood: '#b3202a', tint: '#f0b59a', fate: 'The rod became a spine. Your line is every fish, frog, dinosaur, bird and whale, and whoever is reading this.', born: born('comb', 'flagellum') },
  { key: 'lobo', beast: 'luolishania', name: 'Luolishania', kin: 'Lobopodian', diet: 'plant', eats: 'Plankton, combed from the current with feathered legs', line: 'A soft walking tube that stood on its back legs and fished with the front ones.', perk: '+2 health', skin: 'velvet rings', blood: '#2f7fc4', tint: '#b79ad8', fate: 'Your cousins never left: velvet worms still hunt the rainforest floor on the same soft legs, and tardigrades went to space.', born: born('comb', 'cilia') },
  { key: 'trilo', beast: 'fallotaspis', name: 'Fallotaspis', kin: 'Trilobite', diet: 'both', eats: 'Worms, scraps and whatever its legs turn up', line: 'One of the earliest trilobites. It chews with the bases of its legs, so food goes in from below.', perk: 'Shrugs off one bite in five', skin: 'banded plates', blood: '#2f7fc4', tint: '#9fb4c8', fate: 'Some 270 million years and over twenty thousand species, then nothing. The end-Permian extinction took the last of you.', born: born('gnath', 'flagellum') },
  { key: 'bristle', beast: 'kootenayscolex', name: 'Kootenayscolex', kin: 'Bristle worm', diet: 'both', eats: 'Mud, and everything living or dead in it', line: 'A segmented worm rowing on bundles of golden hairs. Its gut is full of sediment.', perk: 'Every meal is worth 15% more', skin: 'fine segments', blood: '#b3202a', tint: '#e08a9c', fate: 'Lugworms, leeches and the earthworm. Your line ended up eating the land itself, and a great deal of the soil on Earth has been through it.', born: born('probo', 'cilia') },
  { key: 'mandi', beast: 'canadaspis', name: 'Canadaspis', kin: 'Mandibulate', diet: 'both', eats: 'Scraps stirred out of the mud', line: 'A shrimp-like body under a folded shell, from the branch of life that grew real jaws.', perk: 'Two extra sockets', skin: 'speckled terracotta', blood: '#2f7fc4', tint: '#d99a78', fate: 'Crabs, shrimp, centipedes, and then the insects: most of the animal species ever named. If anything won, it was you.', born: born('mandible', 'flagellum') },
];
export const PLAN = Object.fromEntries(PLANS.map((x) => [x.key, x])) as Record<PlanKey, Plan>;

// ── Animals ──────────────────────────────────────────────────────────────────
export type Life = 'fixed' | 'crawl' | 'swim' | 'drift';
export interface Beast { id: string; name: string; cm: number; ma: number; where: string; life: Life; hunts?: boolean; hard?: boolean; spiny?: boolean; blood: string; parts: PartKey[]; note: string }
const BLUE = '#2f7fc4', RED = '#b3202a', VIOLET = '#b0559a', PALE = '#cfd8c8';
const b = (id: string, name: string, cm: number, ma: number, where: string, life: Life, flags: string, blood: string, parts: PartKey[], note: string): Beast =>
  ({ id, name, cm, ma, where, life, hunts: flags.includes('H'), hard: flags.includes('A'), spiny: flags.includes('S'), blood, parts, note });
const CJ = 'Chengjiang, China', SP = 'Sirius Passet, Greenland', EB = 'Emu Bay, Australia', BS = 'Burgess Shale, Canada', MC = 'Marble Canyon, Canada';
export const BEASTS: Beast[] = [
  b('dickinsonia', 'Dickinsonia', 60, 558, 'Russia and Australia', 'crawl', '', PALE, ['slime'], 'A quilted mat up to the size of a doormat. Cholesterol in its fossils settled a seventy-year argument: it was an animal.'),
  b('charnia', 'Charnia', 30, 560, 'England', 'fixed', '', PALE, ['pore'], 'Looks like a fern, lived below the light. A schoolgirl saw it first and was told there were no fossils in rock that old.'),
  b('funisia', 'Funisia', 25, 555, 'South Australia', 'fixed', '', PALE, ['pore'], 'Ropes packed in crowds of the same age and size. The best early evidence of animals having sex.'),
  b('tribrachidium', 'Tribrachidium', 4, 555, 'South Australia', 'fixed', '', PALE, ['cilia'], 'Three-fold symmetry, a plan no living animal uses. Flow models say it fed on what settled into its arms.'),
  b('kimberella', 'Kimberella', 12, 555, 'White Sea, Russia', 'crawl', '', BLUE, ['rasp', 'slime'], 'Left fan-shaped scratches in the mat as it fed. Probably near the base of the molluscs.'),
  b('spriggina', 'Spriggina', 4, 550, 'South Australia', 'crawl', '', PALE, ['bristle', 'hairs'], 'Something like a head, something like segments. Nobody agrees what it was.'),
  b('cloudina', 'Cloudina', 4, 548, 'Namibia', 'fixed', 'A', PALE, ['plate'], 'One of the first animals to build a skeleton, and one of the first found with holes drilled in it.'),
  b('saccorhytus', 'Saccorhytus', 0.1, 535, 'Shaanxi, China', 'drift', '', BLUE, ['slime'], 'A millimetre of bag and mouth. Once hailed as our oldest ancestor; better scans moved it over to the moulting animals.'),
  b('aldanella', 'Aldanella', 0.3, 530, 'Siberia', 'crawl', 'A', BLUE, ['rasp', 'plate'], 'A snail-like coil the size of a pinhead, from the first wave of small shells.'),
  b('anabarites', 'Anabarites', 1, 535, 'Siberia', 'fixed', 'A', PALE, ['plate'], 'Three-sided tubes from the very start of the Cambrian. Likely a relative of jellyfish.'),
  b('treptichnus', 'Treptichnus', 6, 539, 'Newfoundland', 'crawl', '', VIOLET, ['probo', 'slime'], 'Named from its burrow, not its body. The first appearance of this trace defines the start of the Cambrian.'),
  b('protohertzina', 'Protohertzina', 4, 535, 'Worldwide', 'swim', 'H', PALE, ['hooks', 'ribbon', 'hairs'], 'Known from its grasping hooks, which match those of living arrow worms. One of the first hunters in open water.'),
  b('eccentrotheca', 'Eccentrotheca', 3, 520, 'South Australia', 'fixed', 'AS', PALE, ['plate', 'spine'], 'A tube built from irregular mineral collars. A stem relative of the lamp shells.'),
  b('archaeocyathus', 'Archaeocyathus', 14, 520, 'Worldwide', 'fixed', 'A', PALE, ['plate'], 'Sponges that built the first animal reefs, and were nearly all dead within fifteen million years.'),
  b('fallotaspis', 'Fallotaspis', 6, 520, 'Morocco', 'crawl', 'AS', BLUE, ['gnath', 'eye', 'spine', 'plate'], 'Among the earliest trilobites. They arrive in the record with complex eyes already finished.'),
  b('haikouichthys', 'Haikouichthys', 2.5, 518, CJ, 'swim', '', RED, ['tail', 'gill', 'heart'], 'A fish the length of a paperclip, with a skull of cartilage, gills and eyes. Close to your direct line.'),
  b('myllokunmingia', 'Myllokunmingia', 2.8, 518, CJ, 'swim', '', RED, ['tail', 'gill'], 'The other candidate for oldest fish. No jaws, no bones, no teeth.'),
  b('vetulicola', 'Vetulicola', 9, 518, CJ, 'swim', '', PALE, ['tail', 'gill'], 'A box with a mouth at one end and a tail at the other. Possibly our cousin, probably embarrassed.'),
  b('yunnanozoon', 'Yunnanozoon', 4, 518, CJ, 'swim', '', RED, ['gill', 'ribbon'], 'Has been called a chordate, a worm and an early vertebrate. Its gill bars are the argument.'),
  b('fuxianhuia', 'Fuxianhuia', 10, 518, CJ, 'crawl', 'A', BLUE, ['heart', 'gill', 'feeler'], 'So well preserved that its brain and blood vessels have been mapped, and disputed.'),
  b('microdictyon', 'Microdictyon', 7, 518, CJ, 'crawl', 'S', BLUE, ['leg', 'spine'], 'For years only its net-like plates were known. They turned out to be shoulder pads on a legged worm.'),
  b('eoredlichia', 'Eoredlichia', 8, 518, CJ, 'crawl', 'AS', BLUE, ['eye', 'feeler', 'plate'], 'A common early trilobite, sometimes fossilised with its antennae and gut in place.'),
  b('naraoia', 'Naraoia', 4, 518, CJ, 'crawl', '', BLUE, ['feeler', 'gut'], 'A trilobite cousin that never hardened its shell. Its kind outlasted the Cambrian by more than sixty million years.'),
  b('maotianshania', 'Maotianshania', 4, 518, CJ, 'crawl', '', VIOLET, ['probo'], 'A hooked mud worm found by the thousand. Chengjiang\'s locals named the hill; the hill named the worm.'),
  b('kylinxia', 'Kylinxia', 5, 518, CJ, 'swim', 'HA', BLUE, ['grasp', 'eye', 'spine'], 'Named for the chimera of Chinese myth: the eyes of Opabinia, the arms of Anomalocaris, the body of an arthropod.'),
  b('houcaris', 'Houcaris', 60, 518, CJ, 'swim', 'H', BLUE, ['grasp', 'flaps'], 'A large radiodont known mostly from its arms, spined for holding what struggles.'),
  b('omnidens', 'Omnidens', 150, 518, CJ, 'crawl', 'H', BLUE, ['cone', 'spine', 'leg'], '"All teeth." Known from a mouth as wide as a saucer. If the rest matched, it was the largest animal of the Cambrian.'),
  b('luolishania', 'Luolishania', 1.8, 518, CJ, 'crawl', 'S', BLUE, ['comb', 'spine', 'leg'], 'Stood on its back legs and sieved the current with the feathered front ones.'),
  b('halkieria', 'Halkieria', 6, 518, SP, 'crawl', 'AS', BLUE, ['plate', 'slime'], 'A slug in chain mail: about two thousand sclerites, with a clam-like shell at each end.'),
  b('kerygmachela', 'Kerygmachela', 17, 518, SP, 'swim', 'H', BLUE, ['grasp', 'flaps', 'gill'], 'Part velvet worm, part Anomalocaris. Its preserved brain is a single lobe.'),
  b('pambdelurion', 'Pambdelurion', 50, 518, SP, 'swim', 'H', BLUE, ['cone', 'flaps', 'leg'], 'Half a metre of flaps and bristled arms over a ring mouth. The gentle end of the giant lobopodians.'),
  b('tamisiocaris', 'Tamisiocaris', 70, 518, SP, 'swim', '', BLUE, ['comb', 'flaps'], 'A whale before whales: a giant descended from hunters that went over to eating plankton.'),
  b('timorebestia', 'Timorebestia', 30, 518, SP, 'swim', 'H', PALE, ['hooks', 'ribbon', 'feeler'], '"Terror beast." An arrow worm the length of your forearm, with swimming arthropods still in its gut.'),
  b('kiisortoqia', 'Kiisortoqia', 5, 518, SP, 'swim', 'HA', BLUE, ['grasp', 'gill'], 'An arthropod that turned its antennae into weapons.'),
  b('redlichia', 'Redlichia rex', 30, 514, EB, 'crawl', 'HAS', BLUE, ['gnath', 'spine', 'plate'], 'A trilobite that ate trilobites. The dung around it is full of crushed shell.'),
  b('daleyae', 'Anomalocaris daleyae', 50, 514, EB, 'swim', 'H', BLUE, ['grasp', 'eye', 'flaps'], 'Over 24,000 lenses in each eye, among the sharpest compound eyes known, living or dead.'),
  b('echidnacaris', 'Echidnacaris', 35, 514, EB, 'swim', '', BLUE, ['comb', 'eye', 'flaps'], 'Eyes fixed flat against the head, adapted to dim water. Its arms are built for sieving.'),
  b('isoxys', 'Isoxys', 4, 514, EB, 'swim', 'S', BLUE, ['eye', 'spine'], 'A bivalved shell with a spike at each end and huge eyes. It swam in nearly every Cambrian ocean.'),
  b('tuzoia', 'Tuzoia', 18, 514, EB, 'swim', 'AS', BLUE, ['plate', 'spine', 'eye'], 'A spined, netted shell the size of a hand, for decades found empty.'),
  b('wronascolex', 'Wronascolex', 8, 514, EB, 'crawl', '', VIOLET, ['probo'], 'A ringed worm with a spiny throat, armored in rows of tiny plates.'),
  b('emucaris', 'Emucaris', 4, 514, EB, 'crawl', '', BLUE, ['feeler', 'plate'], 'A soft-shelled relative of the trilobites, found only on Kangaroo Island.'),
  b('nesonektris', 'Nesonektris', 12, 514, EB, 'swim', '', PALE, ['tail', 'shock'], 'A vetulicolian with a stiff rod in its tail. It may be a notochord, which would make it family. The electric organ is our invention.'),
  b('estaingia', 'Estaingia', 2.5, 514, EB, 'crawl', 'A', BLUE, ['eye', 'plate'], 'The most common fossil at Emu Bay, often caught mid-moult.'),
  b('anomalocaris', 'Anomalocaris', 40, 508, BS, 'swim', 'H', BLUE, ['grasp', 'eye', 'flaps'], '"Strange shrimp." It was named three times, as a shrimp, a jellyfish and a sea cucumber, before anyone put the pieces together.'),
  b('opabinia', 'Opabinia', 6, 508, BS, 'swim', 'H', BLUE, ['probo', 'eye', 'flaps'], 'Five eyes and a clawed hose. When it was first shown at a conference, the room laughed.'),
  b('hallucigenia', 'Hallucigenia', 3, 508, BS, 'crawl', 'S', BLUE, ['spine', 'leg'], 'First published upside down and back to front. The blob at the end was not its head.'),
  b('wiwaxia', 'Wiwaxia', 4, 508, BS, 'crawl', 'AS', BLUE, ['rasp', 'spine', 'plate', 'pigment'], 'A scaled slug with two rows of blades. Many blades are broken, so something tried.'),
  b('pikaia', 'Pikaia', 5, 508, BS, 'swim', '', RED, ['tail', 'ribbon', 'shock'], 'The old poster child for our ancestry. It had the muscle blocks, and the electric organ only in this game.'),
  b('marrella', 'Marrella', 2, 508, BS, 'swim', 'S', BLUE, ['feeler', 'spine', 'gill', 'pigment'], 'The most common arthropod in the Burgess Shale. Ridges on its horns split light: it shimmered.'),
  b('ottoia', 'Ottoia', 9, 508, BS, 'crawl', 'H', VIOLET, ['hooks', 'probo'], 'A priapulid. Its gut holds its neighbours, and sometimes its own kind.'),
  b('sidneyia', 'Sidneyia', 13, 508, BS, 'crawl', 'HA', BLUE, ['gnath', 'plate', 'gill'], 'Crushed trilobites and shells between spiked legs. Named for the discoverer\'s teenage son, who found the first one.'),
  b('peytoia', 'Peytoia', 30, 508, BS, 'swim', 'H', BLUE, ['cone', 'flaps'], 'The "jellyfish" that turned out to be a predator\'s mouth.'),
  b('hurdia', 'Hurdia', 25, 508, BS, 'swim', 'HA', BLUE, ['cone', 'gill', 'plate'], 'A radiodont with a long hollow helmet jutting from its head. Nobody is sure what the helmet was for.'),
  b('aysheaia', 'Aysheaia', 4, 508, BS, 'crawl', '', BLUE, ['leg'], 'A walking worm found beside sponges, which it probably ate.'),
  b('olenoides', 'Olenoides', 8, 508, BS, 'crawl', 'AS', BLUE, ['gnath', 'plate', 'spine', 'feeler'], 'Legs armed with spines to shred food on its way forward. Some carry half-healed, W-shaped wounds.'),
  b('canadaspis', 'Canadaspis', 5, 508, BS, 'crawl', 'A', BLUE, ['mandible', 'gill', 'plate'], 'Found in thousands, stirring the mud for scraps.'),
  b('waptia', 'Waptia', 7, 508, BS, 'swim', '', BLUE, ['mandible', 'eye', 'feeler'], 'Carried its eggs under its shell: some of the oldest brood care on record.'),
  b('leanchoilia', 'Leanchoilia', 6, 508, BS, 'swim', 'A', BLUE, ['feeler', 'grasp', 'gut'], 'Great arms ending in long whips. Predator, sensor or both.'),
  b('nectocaris', 'Nectocaris', 4, 508, BS, 'swim', '', BLUE, ['siphon', 'lens', 'ribbon', 'pigment'], 'Claimed as the first squid, then as an arrow-worm relative. The funnel under its head is what the fight is about.'),
  b('odontogriphus', 'Odontogriphus', 8, 508, BS, 'crawl', '', BLUE, ['rasp'], '"Toothed riddle." A flat grazer with a radula and no shell.'),
  b('dinomischus', 'Dinomischus', 8, 508, BS, 'fixed', '', PALE, ['cilia'], 'A goblet on a stalk. Likely an early relative of the comb jellies, from before they let go of the floor.'),
  b('vauxia', 'Vauxia', 9, 508, BS, 'fixed', '', PALE, ['pore'], 'A branching sponge with a skeleton of something like chitin.'),
  b('burgessomedusa', 'Burgessomedusa', 20, 508, BS, 'drift', 'S', PALE, ['venom', 'siphon'], 'The oldest clear free-swimming jellyfish: a bell with over ninety stinging tentacles.'),
  b('titanokorys', 'Titanokorys', 50, 506, MC, 'swim', 'HA', BLUE, ['cone', 'plate', 'comb'], 'A half-metre animal that was mostly helmet. It raked the sea floor and ate what came up.'),
  b('cambroraster', 'Cambroraster', 30, 506, MC, 'swim', 'HA', BLUE, ['comb', 'plate', 'cone'], 'Nicknamed for a starship in a film about star wars. Its arms are rakes.'),
  b('tokummia', 'Tokummia', 10, 506, MC, 'crawl', 'HA', BLUE, ['mandible', 'grasp', 'plate'], 'Can-opener pincers and true mandibles: the line that leads to insects and crabs.'),
  b('balhuticaris', 'Balhuticaris', 24, 506, MC, 'swim', 'A', BLUE, ['flaps', 'gill', 'eye'], 'Over a hundred body segments and some two hundred legs. It swam on its back.'),
  b('metaspriggina', 'Metaspriggina', 6, 506, MC, 'swim', '', RED, ['lens', 'tail', 'gill'], 'An early fish whose first gill bar is thicker than the rest. Give it a hundred million years and it is a jaw.'),
  b('yawunik', 'Yawunik', 13, 506, MC, 'swim', 'HA', BLUE, ['grasp', 'feeler'], 'Its front claws carried teeth and whips at once, for catching and for feeling.'),
  b('stanleycaris', 'Stanleycaris', 8, 506, 'Stanley Glacier, Canada', 'swim', 'H', BLUE, ['eye', 'grasp', 'flaps'], 'A radiodont with a third, large eye in the middle of its face.'),
  b('kootenayscolex', 'Kootenayscolex', 2.5, 506, MC, 'crawl', '', RED, ['bristle', 'feeler', 'spot'], 'A bristle worm, kin to the earthworm, with a pair of feelers on its head.'),
  b('mollisonia', 'Mollisonia', 3, 506, MC, 'crawl', 'A', BLUE, ['gill', 'grasp', 'eye'], 'Tiny pincers in front of its mouth: the first hint of spiders and scorpions.'),
  b('elrathia', 'Elrathia', 3.5, 505, 'Utah', 'crawl', 'A', BLUE, ['plate', 'eye'], 'The trilobite in every museum shop. It lived in water with almost no oxygen in it.'),
  b('agnostus', 'Agnostus', 0.8, 500, 'Sweden', 'drift', 'A', BLUE, ['plate', 'hairs'], 'Blind, two-segmented, and able to fold shut like a locket.'),
  b('plectronoceras', 'Plectronoceras', 1.8, 490, 'North China', 'crawl', 'A', BLUE, ['siphon', 'plate'], 'The first undisputed cephalopod. One thumbnail shell, and behind it every squid there will ever be.'),
  b('skara', 'Skara', 0.1, 497, 'Sweden', 'swim', '', BLUE, ['comb', 'hairs'], 'A crustacean the size of a grain of sand, preserved in three dimensions down to the hairs.'),
  b('mosineia', 'Mosineia', 9, 500, 'Wisconsin', 'crawl', 'A', BLUE, ['gill', 'plate'], 'Lived on a tidal flat. It or its close kin made the oldest footprints on land we know of, a puzzle for 150 years.'),
  b('cambropachycope', 'Cambropachycope', 0.15, 497, 'Sweden', 'swim', '', BLUE, ['eye', 'hairs'], 'One and a half millimetres long and mostly a single compound eye.'),
  b('conodont', 'Conodont', 4, 495, 'Worldwide', 'swim', 'H', RED, ['lens', 'tail', 'shock'], 'For 130 years only its teeth were known. They were the first things in our family line that could bite.'),
  b('aglaspis', 'Aglaspis', 8, 495, 'Wisconsin', 'crawl', 'AS', BLUE, ['spine', 'plate'], 'A horseshoe-crab lookalike with a shell of phosphate, the same mineral as your bones.'),
  // ── Added for this game ──
  b('yorgia', 'Yorgia', 25, 555, 'White Sea, Russia', 'crawl', '', PALE, ['slime', 'hairs'], 'It left a trail of its own outlines in the mat: each print is a place where it lay and dissolved its dinner.'),
  b('parvancorina', 'Parvancorina', 2, 555, 'South Australia', 'crawl', '', PALE, ['ribbon', 'slime'], 'A little shield with an anchor on its back. The fossils tend to face into the current, so it could turn itself.'),
  b('ikaria', 'Ikaria', 0.5, 555, 'South Australia', 'crawl', '', PALE, ['gut', 'slime'], 'The size and shape of a grain of rice, with a front, a back and probably a hole at each end. It may be the oldest animal we know with that plan, which is yours.'),
  b('eoandromeda', 'Eoandromeda', 4, 555, 'South Australia and China', 'fixed', '', PALE, ['cilia'], 'Eight arms in a spiral, like a small galaxy. One reading makes it an early comb jelly.'),
  b('swartpuntia', 'Swartpuntia', 15, 543, 'Namibia', 'fixed', '', PALE, ['pore'], 'One of the last of its kind: three quilted sails on a stalk, still standing when the Cambrian was nearly here.'),
  b('namacalathus', 'Namacalathus', 2, 548, 'Namibia', 'fixed', 'A', PALE, ['plate'], 'A stony goblet with windows, on a stem. It was growing a skeleton millions of years before the Cambrian made that fashionable.'),
  b('rangea', 'Rangea', 10, 547, 'Namibia', 'fixed', '', PALE, ['pore'], 'The first complex fossil from before the Cambrian ever described. Every branch is made of smaller copies of itself.'),
  b('auroralumina', 'Auroralumina', 20, 560, 'Charnwood, England', 'fixed', 'S', PALE, ['venom', 'spine'], 'Two goblets full of tentacles, related to jellyfish, and possibly the first animal that ate other animals. It is named for David Attenborough, who hunted fossils nearby as a boy and skipped these rocks because they were known to be too old.'),
  b('quaestio', 'Quaestio', 4, 555, 'South Australia', 'crawl', '', PALE, ['bristle', 'slime'], 'It has a question mark on its back. It is also the oldest animal known whose left and right sides do not match.'),
  b('olivooides', 'Olivooides', 0.1, 535, 'Shaanxi, China', 'fixed', '', PALE, ['venom', 'pore'], 'We have its eggs, its embryos and its hatchlings, all under a millimetre. Few living animals have a childhood this well recorded.'),
  b('latouchella', 'Latouchella', 0.4, 530, 'Siberia', 'crawl', 'A', BLUE, ['rasp', 'plate'], 'A curled cap a few millimetres across, from the first crowd of small shells. Probably a mollusc, possibly a snail.'),
  b('eokinorhynchus', 'Eokinorhynchus', 0.2, 535, 'Sichuan, China', 'crawl', 'S', VIOLET, ['spine', 'hairs'], 'A mud dragon: an armored, spiny worm about as long as a sesame seed. Its relatives still live between grains of sea mud.'),
  b('haplophrentis', 'Haplophrentis', 3, 508, BS, 'crawl', 'A', BLUE, ['plate', 'cilia'], 'A hyolith: an ice cream cone with a lid and two curved stilts to hold its mouth off the mud. It took 175 years to work out what its family was related to.'),
  b('lingulella', 'Lingulella', 3, 508, BS, 'fixed', 'A', BLUE, ['cilia', 'plate'], 'A lamp shell on a stalk. Put it beside a living Lingula and most people would not see half a billion years.'),
  b('xianguangia', 'Xianguangia', 6, 518, CJ, 'fixed', 'S', PALE, ['cilia', 'venom'], 'It was filed as a sea anemone until someone looked hard at its combs. Now it is a comb jelly that had not let go of the floor.'),
  b('maotianoascus', 'Maotianoascus', 7, 518, CJ, 'drift', '', PALE, ['cilia', 'pigment'], 'A comb jelly with eight fat lobes. Comb jellies are the largest animals that swim by beating hairs, then and now.'),
  b('collinsium', 'Collinsium', 8, 515, 'Xiaoshiba, China', 'crawl', 'S', BLUE, ['comb', 'spine', 'leg'], 'The Hairy Collins\' Monster, after Desmond Collins, who found something like it decades before. Up to 72 spikes, and it strained soup for a living.'),
  b('diania', 'Diania', 6, 518, CJ, 'crawl', 'S', BLUE, ['leg', 'spine'], 'The walking cactus. For a few months in 2011 its thick, thorny legs were the missing step between worms and crabs. Then they were looked at again.'),
  b('jianfengia', 'Jianfengia', 2, 518, CJ, 'swim', '', BLUE, ['feeler', 'eye', 'gill'], 'A thin swimmer with a great many pairs of legs and one pair of clawed arms held out in front.'),
  b('haikoucaris', 'Haikoucaris', 4, 518, CJ, 'swim', 'HA', BLUE, ['grasp', 'gill'], 'A small hunter whose clawed front limbs look a good deal like the fangs of a spider, before there was anything to call a spider.'),
  b('amplectobelua', 'Amplectobelua', 50, 518, CJ, 'swim', 'H', BLUE, ['grasp', 'flaps', 'tail'], 'The name means "embracing beast". One spine near the base of each arm is so long that the arm shuts on it like pliers.'),
  b('lyrarapax', 'Lyrarapax', 8, 518, CJ, 'swim', 'H', BLUE, ['grasp', 'flaps', 'eye'], 'Its brain is preserved, and it is laid out much like that of a living velvet worm.'),
  b('retifacies', 'Retifacies', 12, 518, CJ, 'crawl', 'A', BLUE, ['plate', 'feeler'], 'Named for the net pattern stamped all over its shield. A flat, quiet thing the size of a hand.'),
  b('cindarella', 'Cindarella', 10, 518, CJ, 'crawl', '', BLUE, ['eye', 'gut', 'gill'], 'A soft cousin of the trilobites with more than 2,000 lenses in each stalked eye. Enough to live by daylight in clear water.'),
  b('cricocosmia', 'Cricocosmia', 5, 518, CJ, 'crawl', '', VIOLET, ['probo', 'plate'], 'Two rows of studs down its sides and a burrow with neighbors on every side. It ate mud.'),
  b('kunmingella', 'Kunmingella', 0.5, 518, CJ, 'swim', '', BLUE, ['hairs', 'mandible'], 'A double shell the size of a lentil. Some specimens still carry their eggs on their back legs, 518 million years overdue.'),
  b('yohoia', 'Yohoia', 2.3, 508, BS, 'swim', '', BLUE, ['grasp', 'eye', 'gill'], 'An elbowed arm ending in four spines, folded under its head like a mantis shrimp\'s. It may have struck the same way.'),
  b('buenellus', 'Buenellus', 5, 518, SP, 'crawl', 'A', BLUE, ['plate', 'eye'], 'The trilobite of Sirius Passet, in a place crowded with things that were not trilobites.'),
  b('sirilorica', 'Sirilorica', 8, 518, SP, 'crawl', 'A', VIOLET, ['plate', 'probo'], 'A worm in a case of long plates. Its living relatives, the loriciferans, are microscopic, and one kind may never need oxygen at all.'),
  b('arthroaspis', 'Arthroaspis', 21, 518, SP, 'crawl', '', BLUE, ['gill', 'feeler'], 'One of the big, common animals of its cold sea: a broad shield and fourteen smooth plates.'),
  b('phragmochaeta', 'Phragmochaeta', 2, 518, SP, 'crawl', '', RED, ['bristle', 'spine'], 'Among the oldest bristle worms known, already wearing a coat of bristles as well as walking on them.'),
  b('kangacaris', 'Kangacaris', 3, 514, EB, 'crawl', '', BLUE, ['feeler', 'gut'], 'A soft trilobite cousin from Kangaroo Island, named accordingly.'),
  b('balcoracania', 'Balcoracania', 1.5, 514, EB, 'crawl', 'A', BLUE, ['plate', 'eye', 'leg'], 'Up to 103 segments in an animal the length of a fingernail: the record for a trilobite.'),
  b('wisangocaris', 'Wisangocaris', 6, 514, EB, 'crawl', 'HA', BLUE, ['gnath', 'plate', 'eye'], 'Its stomach holds broken trilobite. It is an early cousin of scorpions and horseshoe crabs.'),
  b('amiskwia', 'Amiskwia', 2.5, 508, BS, 'swim', 'H', PALE, ['hooks', 'ribbon', 'feeler'], 'It was taken for an arrow worm, then a ribbon worm, then nothing in particular. In 2019 jaws were found inside its head.'),
  b('eldonia', 'Eldonia', 10, 508, BS, 'drift', '', PALE, ['gut', 'pigment'], 'A soft disc with a coiled gut, found by the hundred in one layer. It looks like a jellyfish and is closer to a starfish.'),
  b('thaumaptilon', 'Thaumaptilon', 20, 508, BS, 'fixed', '', PALE, ['cilia'], 'A leaf-shaped thing that looks as if it should have died out thirty million years earlier. Some think it is a survivor of the Quiet Garden.'),
  b('emeraldella', 'Emeraldella', 6, 508, BS, 'crawl', 'A', BLUE, ['feeler', 'gnath', 'spine'], 'Long sweeping antennae at one end, a long spine at the other. Rare: the great quarry gave up about twenty.'),
  b('habelia', 'Habelia', 3, 508, BS, 'crawl', 'HAS', BLUE, ['gnath', 'spine', 'plate'], 'A spider cousin with the bite of a nutcracker. It crushed shells with the bases of its legs and wore thorns while doing it.'),
  b('helmetia', 'Helmetia', 19, 508, BS, 'swim', 'S', BLUE, ['plate', 'spine', 'gill'], 'Broad as a dinner plate and thin as a leaf, with two spikes at the front.'),
  b('odaraia', 'Odaraia', 15, 508, BS, 'swim', 'A', BLUE, ['mandible', 'eye', 'comb'], 'It swam inside its own shell like the filling of a taco, probably on its back, with a three-bladed tail to steer.'),
  b('canadia', 'Canadia', 4.5, 508, BS, 'crawl', '', RED, ['bristle', 'pigment', 'feeler'], 'A bristle worm whose bristles are finely ridged and split light like a compact disc. It glittered as it moved.'),
  b('selkirkia', 'Selkirkia', 4, 508, BS, 'crawl', 'A', VIOLET, ['probo', 'plate'], 'A hunting worm that lived in a tube it made itself. One tube in five still has its owner inside.'),
  b('oesia', 'Oesia', 10, 508, BS, 'fixed', '', PALE, ['pore', 'cilia'], 'The tall tube with holes was called a seaweed for a century. Then the animal was found inside, a distant relative of ours.'),
  b('siphusauctum', 'Siphusauctum', 20, 508, 'Mount Stephen, Canada', 'fixed', '', PALE, ['cilia', 'gut'], 'The tulip animal. It pumped water through its own bulb, and one slab holds more than sixty of them.'),
  b('gogia', 'Gogia', 6, 508, 'Utah and Canada', 'fixed', 'A', PALE, ['plate', 'cilia'], 'A plated vase with a crown of thin arms. An early member of the family that went on to sea urchins and starfish.'),
  b('choia', 'Choia', 5, 508, BS, 'fixed', 'S', PALE, ['spine'], 'A sponge shaped like a sunburst, propped off the mud on its own glass needles.'),
  b('chancelloria', 'Chancelloria', 10, 508, BS, 'fixed', 'S', PALE, ['spine', 'plate'], 'A bag covered in star-shaped spines. Too simple for an animal with organs, too well armed for a sponge. Nobody is sure.'),
  b('tegopelte', 'Tegopelte', 27, 508, BS, 'crawl', '', BLUE, ['gill', 'leg', 'gut'], 'One of the largest animals of the Burgess Shale. Two bodies are known, and some footprints that fit it, made at speed.'),
  b('herpetogaster', 'Herpetogaster', 5, 508, BS, 'fixed', '', PALE, ['comb', 'gut'], 'A curled body on a stalk with two branching arms. Its species name is for Desmond Collins too.'),
  b('capinatator', 'Capinatator', 10, 508, BS, 'swim', 'H', PALE, ['hooks', 'ribbon', 'hairs'], 'An arrow worm with about fifty grasping spines on its head. Its living relatives are mostly smaller and make do with fewer.'),
  b('mosura', 'Mosura', 6, 506, 'Burgess Shale, Canada', 'swim', 'H', BLUE, ['grasp', 'eye', 'gill', 'flaps'], 'The "sea moth", named for the film monster. Three eyes, clawed arms, and a rear end packed with gills. Described in 2025.'),
  b('sanctacaris', 'Sanctacaris', 9, 508, 'Mount Stephen, Canada', 'swim', 'HA', BLUE, ['grasp', 'plate', 'gill'], 'Its finders called it Santa Claws, for the bundle of grabbing limbs under its head. It sits near the root of the spiders.'),
  b('bredocaris', 'Bredocaris', 0.1, 500, 'Sweden', 'swim', '', BLUE, ['hairs', 'cilia'], 'An adult less than a millimetre long that never finished looking like a larva, kept down to the hairs.'),
  b('olenus', 'Olenus', 2.5, 500, 'Sweden', 'crawl', 'A', BLUE, ['gill', 'plate'], 'It thrived in foul mud with almost no air, where little else could. One idea is that it farmed sulfur bacteria on its gills.'),
  b('paradoxides', 'Paradoxides', 37, 505, 'Around the old Atlantic', 'crawl', 'HAS', BLUE, ['gnath', 'spine', 'plate', 'eye'], 'A trilobite as long as your forearm. The same species lie in Wales and in Newfoundland, which were neighbors then.'),
  b('climactichnites', 'The Climactichnites animal', 60, 500, 'Wisconsin and Quebec', 'crawl', '', BLUE, ['rasp', 'slime'], 'Known only by its trails, like tire tracks across a Cambrian beach. Probably a very large slug. This body is a guess.'),
  b('dikelocephalus', 'Dikelocephalus', 50, 490, 'Wisconsin', 'crawl', 'A', BLUE, ['plate', 'eye', 'gut'], 'A trilobite up to half a metre long, from the last three million years of the Cambrian.'),
  b('utaurora', 'Utaurora', 3, 500, 'Utah', 'swim', 'H', BLUE, ['probo', 'flaps', 'tail'], 'For over a century Opabinia had no certain relatives. In 2022 it got one: a fossil that had been filed as a radiodont.'),
  b('pahvantia', 'Pahvantia', 24, 500, 'Utah', 'swim', 'HA', BLUE, ['comb', 'plate', 'cone'], 'It was read as a filter feeder with an extremely fine mesh. Read again later, the mesh was a piece of its body.'),
  b('buccaspinea', 'Buccaspinea', 25, 500, 'Utah', 'swim', 'H', BLUE, ['cone', 'gill', 'flaps'], 'The name means a spiny mouth. The best fossil has lost its head but kept the mouth, which is the part that would worry you.'),
];
export const BEAST: Record<string, Beast> = Object.fromEntries(BEASTS.map((x) => [x.id, x]));

/** What each animal belongs to, and a line on that family for its card. */
const KINS: [string, string, string][] = [
  ['Garden animal', 'Animals from before the Cambrian, built on plans that mostly went nowhere. No eyes, no jaws, no legs.', 'dickinsonia yorgia spriggina parvancorina tribrachidium quaestio ikaria eoandromeda'],
  ['Frond', 'Quilted leaves and ropes that stood on the sea floor and soaked up food through their skin.', 'charnia funisia swartpuntia rangea thaumaptilon'],
  ['Early shell-builder', 'Part of the first rush to wear minerals. Many left only their tubes, so what lived inside is argued over.', 'cloudina anabarites namacalathus eccentrotheca haplophrentis lingulella'],
  ['Sponge or sponge-like', 'No mouth, no nerves, no gut: a wall of cells that drinks the sea. An old way to be an animal, and still a good one.', 'archaeocyathus vauxia choia chancelloria'],
  ['Jellyfish kin', 'Cnidarians: stinging cells, one opening, no head. They invented venom.', 'auroralumina olivooides burgessomedusa'],
  ['Comb jelly kin', 'Ctenophores and their stalked ancestors, which may be the first branch of the whole animal tree.', 'xianguangia maotianoascus dinomischus siphusauctum'],
  ['Mollusc kin', 'On or near the line of snails, clams and squid.', 'kimberella aldanella latouchella halkieria wiwaxia odontogriphus plectronoceras climactichnites'],
  ['Bristle worm', 'Annelids: segmented worms, the line of earthworms and leeches.', 'kootenayscolex phragmochaeta canadia'],
  ['Mud worm', 'Priapulids and their relatives: moulting worms, most with a throat full of hooks. They ran the sea floor. About twenty species of priapulid are left.', 'treptichnus maotianshania wronascolex ottoia cricocosmia selkirkia sirilorica eokinorhynchus saccorhytus'],
  ['Arrow worm kin', 'Chaetognaths: see-through hunters with hooks for jaws. They got here early and they are still here.', 'protohertzina timorebestia amiskwia capinatator nectocaris'],
  ['Lobopodian', 'Worms that grew soft legs. Velvet worms, water bears and every animal with jointed limbs come out of this group.', 'microdictyon luolishania hallucigenia aysheaia collinsium diania kerygmachela pambdelurion omnidens'],
  ['Radiodont', 'Stem arthropods with two front arms, a round mouth and flaps. The first big predators on Earth, gone by the Devonian.', 'houcaris tamisiocaris daleyae echidnacaris anomalocaris peytoia hurdia titanokorys cambroraster stanleycaris amplectobelua lyrarapax mosura pahvantia buccaspinea'],
  ['Opabiniid', 'One nozzle, five eyes. A side branch near the root of the arthropods with two certain members.', 'opabinia utaurora'],
  ['Trilobite', 'Armored, many-legged, with eyes of solid calcite. They lasted some 270 million years.', 'fallotaspis eoredlichia redlichia estaingia olenoides elrathia agnostus buenellus balcoracania olenus paradoxides dikelocephalus'],
  ['Trilobite cousin', 'Built like trilobites without the mineral shell, so they fossilize only in the best rocks.', 'naraoia emucaris sidneyia retifacies cindarella arthroaspis kangacaris emeraldella helmetia tegopelte aglaspis'],
  ['Great-arm arthropod', 'Arthropods with one pair of large clawed limbs at the front, a design that may have ended up as the fangs of spiders.', 'leanchoilia yawunik jianfengia haikoucaris yohoia kylinxia kiisortoqia'],
  ['Spider kin', 'Early relatives of spiders, scorpions and horseshoe crabs.', 'mollisonia habelia sanctacaris wisangocaris'],
  ['Early arthropod', 'Jointed limbs and a shield, often folded like a book. Somewhere among these is the start of crabs, centipedes and insects.', 'fuxianhuia isoxys tuzoia canadaspis waptia tokummia balhuticaris odaraia kunmingella mosineia marrella'],
  ['Crustacean kin', 'Relatives of shrimp and barnacles, most of them small enough to live between grains of sand.', 'skara cambropachycope bredocaris'],
  ['Our side of the family', 'Animals with a stiff rod or gill slits, or cousins of those that have them. Fish, frogs and you are on this branch.', 'haikouichthys myllokunmingia yunnanozoon vetulicola nesonektris pikaia metaspriggina conodont'],
  ['Starfish and acorn worm kin', 'Closer to us than any insect is, though it does not show.', 'eldonia oesia herpetogaster gogia'],
];
export const KIN: Record<string, { name: string; line: string }> = Object.fromEntries(KINS.flatMap(([name, line, ids]) => ids.split(' ').map((i) => [i, { name, line }])));

// ── The eight stretches of time ──────────────────────────────────────────────
/** What is special about a sea: numbers multiply the usual amount (hunters is added). */
export interface Water { small?: number; hunters?: number; algae?: number; plankton?: number; mats?: number; notice?: number; breath?: number; tide?: number; shelled?: number; slides?: boolean }
export interface Tier { key: string; giants: string[]; twist: string; water: Water; ma: number; title: string; where: string; bg: string; cm: number; small: string[]; peers: string[]; hunters: string[]; apex: string; fixed: string[]; props: string[]; line: string; tint: string; murk: number }
export const TIERS: Tier[] = [
  { key: 'garden', giants: ['protohertzina'], twist: 'Nothing here hunts yet.', water: {}, ma: 545, title: 'The Quiet Garden', where: 'Ediacaran sea floor', bg: 'garden', cm: 0.5, small: ['saccorhytus', 'ikaria', 'aldanella', 'latouchella'], peers: ['aldanella', 'spriggina', 'kimberella', 'parvancorina', 'quaestio', 'yorgia', 'dickinsonia'], hunters: [], apex: 'protohertzina', fixed: ['cloudina', 'anabarites', 'tribrachidium', 'funisia', 'charnia', 'eoandromeda', 'swartpuntia', 'namacalathus', 'rangea', 'auroralumina'], props: ['mat', 'mat', 'frond'], line: 'Soft animals on a carpet of slime. Almost nothing here has ever been hunted. You are about to change that.', tint: '#2d6f7a', murk: 0 },
  { key: 'mud', giants: ['timorebestia', 'capinatator'], twist: 'The mats are nearly gone. Worms everywhere.', water: { mats: 0.5 }, ma: 535, title: 'The Substrate War', where: 'Siberia and Newfoundland', bg: 'mud', cm: 1, small: ['skara', 'latouchella', 'bredocaris', 'cambropachycope', 'agnostus'], peers: ['treptichnus', 'kootenayscolex', 'fallotaspis', 'haplophrentis'], hunters: ['protohertzina', 'amiskwia'], apex: 'timorebestia', fixed: ['archaeocyathus', 'eccentrotheca', 'anabarites', 'olivooides', 'choia', 'chancelloria'], props: ['cups', 'shells', 'mat'], line: 'Worms are tearing up the mats. The ground itself is being eaten.', tint: '#5c7444', murk: 0.1 },
  { key: 'china', giants: ['amplectobelua', 'houcaris'], twist: 'Crowded, rich and well armed: one hunter more than usual.', water: { hunters: 1 }, ma: 518, title: 'Chengjiang', where: 'Yunnan, China', bg: 'china', cm: 2, small: ['luolishania', 'myllokunmingia', 'haikouichthys', 'kunmingella', 'jianfengia'], peers: ['yunnanozoon', 'naraoia', 'maotianshania', 'microdictyon', 'eoredlichia', 'fuxianhuia', 'vetulicola', 'cindarella', 'collinsium', 'diania', 'cricocosmia', 'retifacies', 'maotianoascus'], hunters: ['kylinxia', 'haikoucaris', 'lyrarapax', 'houcaris'], apex: 'amplectobelua', fixed: ['archaeocyathus', 'dinomischus', 'xianguangia', 'lingulella'], props: ['algae', 'tree', 'weed'], line: 'Eyes, jaws, shells and the first fish, inside twenty million years. Everyone is armed now.', tint: '#2f7f68', murk: 0 },
  { key: 'greenland', giants: ['pambdelurion', 'kerygmachela'], twist: 'Dark water. Eyes count for less.', water: {}, ma: 516, title: 'Sirius Passet', where: 'North Greenland', bg: 'greenland', cm: 4, small: ['luolishania', 'isoxys', 'nectocaris', 'buenellus', 'phragmochaeta'], peers: ['halkieria', 'vetulicola', 'fuxianhuia', 'burgessomedusa', 'sirilorica', 'arthroaspis', 'tamisiocaris'], hunters: ['kiisortoqia', 'kerygmachela', 'timorebestia'], apex: 'pambdelurion', fixed: ['dinomischus', 'archaeocyathus', 'choia', 'lingulella'], props: ['barrel', 'rock', 'weed'], line: 'A cold slope on the edge of dead water. What lives here has learned to hunt in the dark.', tint: '#1b3c66', murk: 0.45 },
  { key: 'emu', giants: ['daleyae', 'redlichia'], twist: 'So clear that hunters notice you from farther off.', water: { notice: 1.3 }, ma: 514, title: 'Emu Bay', where: 'Kangaroo Island, Australia', bg: 'emu', cm: 7, small: ['estaingia', 'isoxys', 'emucaris', 'balcoracania', 'kangacaris'], peers: ['nesonektris', 'wronascolex', 'tuzoia', 'echidnacaris', 'eldonia'], hunters: ['ottoia', 'redlichia', 'wisangocaris'], apex: 'daleyae', fixed: ['archaeocyathus', 'vauxia', 'chancelloria', 'gogia'], props: ['algae', 'weed', 'shells'], line: 'Clear, bright water. Nothing you do here goes unseen.', tint: '#237f98', murk: 0 },
  { key: 'burgess', giants: ['anomalocaris', 'hurdia'], twist: 'Mudslides come down the cliff without warning.', water: { slides: true }, ma: 508, title: 'The Burgess Shale', where: 'British Columbia', bg: 'burgess', cm: 12, small: ['marrella', 'hallucigenia', 'pikaia', 'canadaspis', 'wiwaxia', 'nectocaris', 'yohoia', 'canadia', 'selkirkia'], peers: ['olenoides', 'waptia', 'odontogriphus', 'leanchoilia', 'burgessomedusa', 'aysheaia', 'emeraldella', 'odaraia', 'helmetia', 'eldonia'], hunters: ['opabinia', 'sidneyia', 'hurdia', 'habelia', 'capinatator', 'sanctacaris'], apex: 'anomalocaris', fixed: ['vauxia', 'dinomischus', 'thaumaptilon', 'oesia', 'siphusauctum', 'gogia', 'choia', 'chancelloria', 'lingulella'], props: ['tree', 'barrel', 'weed'], line: 'At the foot of a limestone cliff, where the mud comes down without warning and keeps whatever it buries.', tint: '#1a4674', murk: 0.2 },
  { key: 'marble', giants: ['titanokorys', 'peytoia'], twist: 'One hunter more than usual, and most of them are big.', water: { hunters: 1 }, ma: 506, title: 'Marble Canyon', where: 'British Columbia', bg: 'marble', cm: 22, small: ['metaspriggina', 'mollisonia', 'waptia', 'canadia', 'selkirkia'], peers: ['balhuticaris', 'tuzoia', 'burgessomedusa', 'olenoides', 'odaraia', 'helmetia', 'tegopelte'], hunters: ['yawunik', 'tokummia', 'cambroraster', 'peytoia', 'mosura', 'stanleycaris'], apex: 'titanokorys', fixed: ['vauxia', 'dinomischus', 'herpetogaster', 'siphusauctum', 'oesia'], props: ['rock', 'barrel', 'tree'], line: 'You are the shadow other things look up at. So are the rakers.', tint: '#1b4a4c', murk: 0.3 },
  { key: 'last', giants: ['omnidens'], twist: 'Dead water rises from below.', water: {}, ma: 490, title: 'The Last Cambrian Sea', where: 'Everywhere, running out of air', bg: 'last', cm: 40, small: ['aglaspis', 'mosineia', 'elrathia', 'olenus', 'plectronoceras'], peers: ['tamisiocaris', 'echidnacaris', 'balhuticaris', 'climactichnites', 'dikelocephalus'], hunters: ['paradoxides', 'conodont', 'pahvantia', 'buccaspinea', 'utaurora', 'hurdia', 'anomalocaris'], apex: 'omnidens', fixed: ['vauxia', 'gogia', 'choia'], props: ['rock', 'shells', 'algae'], line: 'The deep water has no oxygen left, and it is rising.', tint: '#7a5040', murk: 0.15 },
];
/** The other way through: a second real fossil site for each step between the garden and the last sea. Rosters lean on what each site is known for, with guests. */
const OTHER: Record<number, Tier> = {
  1: { key: 'phosphate', giants: ['capinatator', 'timorebestia'], twist: 'Swarms of tiny animals, and few hunters.', water: { small: 1.6, hunters: -1 }, ma: 535, title: 'The Phosphate Shallows', where: 'Shaanxi, China', bg: 'phosphate', cm: 1, small: ['saccorhytus', 'eokinorhynchus', 'ikaria', 'kunmingella', 'aldanella'], peers: ['treptichnus', 'phragmochaeta', 'maotianshania', 'maotianoascus', 'halkieria'], hunters: ['protohertzina'], apex: 'capinatator', fixed: ['olivooides', 'olivooides', 'anabarites', 'eccentrotheca', 'xianguangia'], props: ['shells', 'mat', 'shells'], line: 'Warm water over phosphate mud, which will copy what dies here down to the single cell.', tint: '#7d7434', murk: 0.1 },
  2: { key: 'qingjiang', giants: ['houcaris', 'amplectobelua'], twist: 'Drifting jellies that sting, thick plankton, little algae.', water: { plankton: 1.7, algae: 0.5 }, ma: 518, title: 'Qingjiang', where: 'Hubei, China', bg: 'qingjiang', cm: 2, small: ['haikouichthys', 'nectocaris', 'isoxys'], peers: ['maotianoascus', 'burgessomedusa', 'burgessomedusa', 'leanchoilia', 'yunnanozoon', 'wronascolex', 'waptia'], hunters: ['haikoucaris', 'capinatator', 'timorebestia'], apex: 'houcaris', fixed: ['xianguangia', 'auroralumina', 'dinomischus', 'vauxia'], props: ['weed', 'rock', 'frond'], line: 'The same years as Chengjiang, farther out and a little deeper, and almost none of the same animals. This is the kingdom of jelly.', tint: '#4a458e', murk: 0.2 },
  3: { key: 'reef', giants: ['redlichia', 'pambdelurion'], twist: 'Half of everything wears a shell. Plenty to graze.', water: { shelled: 0.5, algae: 1.5 }, ma: 516, title: 'The First Reefs', where: 'Siberia and South Australia', bg: 'reef', cm: 4, small: ['estaingia', 'isoxys', 'buenellus', 'haplophrentis', 'kunmingella'], peers: ['halkieria', 'eoredlichia', 'microdictyon', 'tuzoia', 'vetulicola', 'nesonektris'], hunters: ['kiisortoqia', 'wisangocaris', 'capinatator'], apex: 'redlichia', fixed: ['archaeocyathus', 'archaeocyathus', 'archaeocyathus', 'chancelloria', 'eccentrotheca', 'lingulella'], props: ['cups', 'cups', 'shells'], line: 'Sponges have learned to build. For fifteen million years there will be reefs, and then there will not.', tint: '#2f93a8', murk: 0 },
  4: { key: 'xiaoshiba', giants: ['houcaris', 'amplectobelua'], twist: 'Murky. You see less, and so do the things looking for you.', water: { notice: 0.68 }, ma: 514, title: 'Xiaoshiba', where: 'Yunnan, China', bg: 'xiaoshiba', cm: 7, small: ['luolishania', 'estaingia', 'kunmingella', 'isoxys', 'buenellus'], peers: ['collinsium', 'collinsium', 'fuxianhuia', 'cindarella', 'retifacies', 'wronascolex', 'vetulicola', 'eldonia'], hunters: ['ottoia', 'lyrarapax', 'redlichia'], apex: 'houcaris', fixed: ['archaeocyathus', 'lingulella', 'dinomischus', 'choia'], props: ['weed', 'algae', 'rock'], line: 'Thick green water where hairy monsters stand in rows and comb the current.', tint: '#56683a', murk: 0.55 },
  5: { key: 'kaili', giants: ['hurdia', 'anomalocaris'], twist: 'A tide runs along the slope, one way and then the other.', water: { tide: 78, slides: true }, ma: 508, title: 'Kaili', where: 'Guizhou, China', bg: 'kaili', cm: 12, small: ['marrella', 'wiwaxia', 'isoxys', 'haplophrentis', 'balcoracania'], peers: ['eldonia', 'eldonia', 'olenoides', 'naraoia', 'tuzoia', 'microdictyon', 'arthroaspis', 'tegopelte'], hunters: ['ottoia', 'peytoia', 'redlichia'], apex: 'hurdia', fixed: ['gogia', 'gogia', 'gogia', 'choia', 'chancelloria', 'lingulella'], props: ['tree', 'rock', 'weed'], line: 'A slope planted with the first cousins of the starfish, under a sky of soft discs.', tint: '#41707c', murk: 0.15 },
  6: { key: 'utah', giants: ['peytoia', 'anomalocaris'], twist: 'Thin air: breath comes back slowly.', water: { breath: 0.62, small: 1.3 }, ma: 504, title: 'The House Range', where: 'Utah', bg: 'utah', cm: 22, small: ['elrathia', 'elrathia', 'agnostus', 'selkirkia', 'canadaspis'], peers: ['burgessomedusa', 'olenoides', 'tuzoia', 'eldonia', 'helmetia', 'odaraia', 'echidnacaris'], hunters: ['utaurora', 'pahvantia', 'buccaspinea', 'yawunik'], apex: 'peytoia', fixed: ['gogia', 'choia', 'vauxia', 'siphusauctum'], props: ['rock', 'barrel', 'shells'], line: 'Deep, stale water beside a drowned wall of limestone. Trilobites lie here by the million.', tint: '#2a5a6c', murk: 0.25 },
};
/** Where the line can go at each step. The first of each pair is the one the game began with. */
export const SITES: Tier[][] = TIERS.map((t, i) => OTHER[i] ? [t, OTHER[i]] : [t]);

// ── The sea answers ──────────────────────────────────────────────────────────
/**
 * What the player does to the sea is selection, and the sea has generations too. Each answer builds up from one habit, is decided when the player
 * meets a mate (so the new body can be designed against it), and fades again once the habit stops.
 */
export type AnswerKey = 'shell' | 'thorn' | 'swift' | 'hardy' | 'crack' | 'aim' | 'toxin';
export interface Answer { key: AnswerKey; name: string; icon: PartKey; now: string; why: string; beat: string; gone: string }
export const ANSWERS: Answer[] = [
  { key: 'shell', name: 'Shells', icon: 'plate', now: 'Your prey is growing shells', why: 'You bit the soft ones. The hard ones had children.', beat: 'Crack them with mandibles, leg jaws or an oral cone, or strike from behind.', gone: 'Shells are costly. With nobody biting the soft ones, fewer grow them.' },
  { key: 'thorn', name: 'Thorns', icon: 'spine', now: 'Your prey is growing thorns', why: 'Jaws that crush have to come close. Now that hurts.', beat: 'Bite from behind, or use a proboscis and stay out of reach.', gone: 'Fewer jaws to fear, so fewer thorns.' },
  { key: 'swift', name: 'Quick prey', icon: 'tail', now: 'Your prey is getting faster', why: 'You ran down the slow ones.', beat: 'Do not chase. Come up unseen with pigment, or use venom or a shock.', gone: 'Speed burns food. The sprinters are losing out to the savers.' },
  { key: 'hardy', name: 'Immunity', icon: 'venom', now: 'Your prey is getting used to your poison', why: 'Stings and shocks left the tough ones alive.', beat: 'Finish them with your mouth.', gone: 'The resistant ones are no longer winning.' },
  { key: 'crack', name: 'Crushing jaws', icon: 'cone', now: 'Hunters are growing heavier jaws', why: 'Too many bites bounced off you.', beat: 'Armor and slime stop less. Be hard to find, or hard to catch.', gone: 'Heavy jaws are slow jaws. Fewer hunters carry them.' },
  { key: 'aim', name: 'Better aim', icon: 'eye', now: 'Hunters are learning to aim', why: 'The ones that missed you starved.', beat: 'They see farther and turn inside a lunge. Wear armor, or bite first.', gone: 'Easier meals elsewhere. Their aim is slipping.' },
  { key: 'toxin', name: 'Toxic algae', icon: 'gut', now: 'The algae is turning toxic', why: 'You grazed the harmless strains away.', beat: 'Leave the red clumps alone, or grow a branched gut and eat them anyway.', gone: 'Toxins cost energy. The green strains are coming back.' },
];
export const ANSWER = Object.fromEntries(ANSWERS.map((a) => [a.key, a])) as Record<AnswerKey, Answer>;
/** Share of animals that carry an answer, by its level. */
export const SPREAD = [0, 0.35, 0.6, 0.85];

// ── Parts that work together ─────────────────────────────────────────────────
export type KitKey = 'ambush' | 'coat' | 'ram' | 'mill' | 'sweep' | 'wire' | 'larder' | 'nerve';
/** need: one part out of each group. */
export interface Kit { key: KitKey; name: string; need: PartKey[][]; does: string }
export const KITS: Kit[] = [
  { key: 'ambush', name: 'Ambush', need: [['pigment'], ['hooks', 'grasp', 'probo', 'cone']], does: 'The first bite on an animal that has not noticed you does double.' },
  { key: 'coat', name: 'Poison coat', need: [['slime'], ['venom']], does: 'Whatever bites you is poisoned, even when the bite slips off, and for twice as long.' },
  { key: 'ram', name: 'Battering ram', need: [['plate'], ['spine'], ['tail', 'siphon']], does: 'In a dash your spines do 60% more and go through shells.' },
  { key: 'mill', name: 'Walking mill', need: [['gnath', 'mandible'], ['leg', 'bristle']], does: 'Near the sea floor you bite 50% harder and mats are worth double.' },
  { key: 'sweep', name: 'Basking giant', need: [['comb'], ['flaps', 'ribbon']], does: 'Your comb sweeps a far wider path and takes algae with it.' },
  { key: 'wire', name: 'Live wire', need: [['shock'], ['gill']], does: 'The electric organ recharges twice as fast.' },
  { key: 'larder', name: 'Deep larder', need: [['gut'], ['heart']], does: 'Food heals three times as much.' },
  { key: 'nerve', name: 'Raw nerve', need: [['feeler'], ['hairs']], does: 'You feel a lunge before it lands: one in three misses.' },
];
export const kitsOf = (parts: Placed[]) => new Set(KITS.filter((k) => k.need.every((g) => parts.some((p) => g.includes(p.k)))).map((k) => k.key));

// ── Giants ───────────────────────────────────────────────────────────────────
export type Style = 'charge' | 'suck' | 'burrow' | 'dart';
export const STYLE: Record<string, Style> = { protohertzina: 'dart', timorebestia: 'dart', capinatator: 'dart', amplectobelua: 'charge', houcaris: 'charge', kerygmachela: 'charge', daleyae: 'charge', anomalocaris: 'charge', pambdelurion: 'suck', hurdia: 'suck', peytoia: 'suck', titanokorys: 'suck', redlichia: 'burrow', omnidens: 'burrow' };
export const FIGHTS: Record<Style, string> = {
  charge: 'It draws back, then charges in a straight line. Get out of the line, then bite while it is spent.',
  suck: 'It opens its ring mouth and the water goes with it. Swim away from the pull, then bite while it is spent.',
  burrow: 'It digs in under you and comes up. Watch the sand, move aside, then bite while it is spent.',
  dart: 'Clear as glass, it fades and strikes from the side, more than once. Keep moving, then bite while it is spent.',
};

// ── More ways to begin ───────────────────────────────────────────────────────
/** Opened by eating three of the animal, in any run. Same family and later body as the plan named by key; a better armed start. */
export interface Start extends Plan { id: string; locked?: boolean }
const also = (key: PlanKey, beast: string, name: string, eats: string, line: string, parts: [PartKey, number, -1 | 0 | 1, number][]): Start => ({ ...PLAN[key], id: beast, locked: true, beast, name, eats, line, born: parts.map(([k, s, side, size]) => ({ k, s, side, size, rot: 0 })) });
export const STARTS: Start[] = [...PLANS.map((p) => ({ ...p, id: p.key })),
  also('arrow', 'capinatator', 'Capinatator', 'Anything its fifty spines can close on', 'Twice the head of any arrow worm alive, and most of it is trap.', [['hooks', 1, 0, 3], ['flagellum', 0, 0, 2], ['spot', 0.86, -1, 1], ['hairs', 0.5, -1, 1]]),
  also('radio', 'lyrarapax', 'Lyrarapax', 'Whatever its two arms can reach', 'A small radiodont with a tail fin and a brain like a velvet worm\'s.', [['grasp', 1, 0, 2], ['cilia', 0, 0, 2], ['spot', 0.86, -1, 1]]),
  also('priap', 'selkirkia', 'Selkirkia', 'Small things on the mud', 'A hunting worm that never goes out without its tube.', [['hooks', 1, 0, 2], ['cilia', 0, 0, 2], ['spot', 0.86, -1, 1], ['plate', 0.4, -1, 1]]),
  also('moll', 'wiwaxia', 'Wiwaxia', 'Mat and algae, rasped off the floor', 'A slug in scale armor, with blades up its back for anyone who still wants to try.', [['rasp', 1, 0, 2], ['cilia', 0, 0, 2], ['spot', 0.86, -1, 1], ['spine', 0.45, -1, 1]]),
  also('chord', 'metaspriggina', 'Metaspriggina', 'Plankton, strained through seven pairs of gill bars', 'An early fish with the one thing Haikouichthys would have paid for: eyes that make a picture.', [['comb', 1, 0, 2], ['flagellum', 0, 0, 2], ['lens', 0.86, -1, 1]]),
  also('lobo', 'collinsium', 'Collinsium', 'Plankton, combed with feathered arms', 'The Hairy Collins\' Monster. Seventy-two spikes, and it lives on soup.', [['comb', 1, 0, 2], ['leg', 0.4, 1, 2], ['spot', 0.86, -1, 1], ['spine', 0.45, -1, 2]]),
  also('trilo', 'olenoides', 'Olenoides', 'Worms and soft animals, shredded on the way to its mouth', 'A big trilobite of the open shelf. Some of them carry healed bites.', [['gnath', 0.8, 1, 2], ['flagellum', 0, 0, 2], ['spot', 0.86, -1, 1], ['plate', 0.5, -1, 1]]),
  also('bristle', 'canadia', 'Canadia', 'What lies on the mud, living or dead', 'A bristle worm that glittered like a compact disc.', [['probo', 1, 0, 2], ['bristle', 0.4, 1, 2], ['spot', 0.86, -1, 1], ['pigment', 0.5, -1, 1]]),
  also('mandi', 'waptia', 'Waptia', 'Scraps, and small soft animals', 'Shrimp-shaped, quick, and one of the first mothers on record to carry her eggs.', [['mandible', 1, 0, 2], ['flagellum', 0, 0, 2], ['eye', 0.86, -1, 1]]),
];
export const START: Record<string, Start> = Object.fromEntries(STARTS.map((x) => [x.id, x]));
export const UNLOCK = 3;

/** Growth needed to leave each tier. */
export const NEED = [130, 270, 420, 540, 650, 750, 850, 950];
/** How many kinds of part a line can carry on beyond the four it was born with. Past that, the kind unused for longest is lost, as genes are. */
export const MEMORY = 12;
