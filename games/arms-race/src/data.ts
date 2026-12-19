/**
 * Arms Race: the animals, the body parts and the eight stretches of time.
 * Animals, sizes and places come from the kids' game (Cambrian Monsters, where each was checked at a source); the notes are rewritten for adults.
 * Where the game departs from the record it says so in the note (venom outside jellyfish, electric organs, rosters that outlive their rocks).
 */
import raw from './rigs.json';

export interface Anim { l: number; t: number; w: number; h: number; secs: number }
export interface Rig { w: number; h: number; top: number[]; bot: number[] }
export const ANIMS = raw.anims as Record<string, Anim>;
export const RIGS = raw.rigs as Record<string, Rig>;
export const RATIO = raw.ratios as Record<string, number>;

// ── Parts ────────────────────────────────────────────────────────────────────
export type PartKey = 'rasp' | 'comb' | 'grasp' | 'cone' | 'probo' | 'eye' | 'feeler' | 'tail' | 'flaps' | 'siphon' | 'gill' | 'spine' | 'plate' | 'venom' | 'shock';
export interface Part { key: PartKey; name: string; group: 'Mouths' | 'Senses' | 'Movement' | 'Weapons and armor'; cost: number; does: string; science: string; plant?: boolean; meat?: boolean; maybe?: boolean }
export const PARTS: Part[] = [
  { key: 'rasp', name: 'Radula', group: 'Mouths', cost: 15, plant: true, does: 'Eats algae and microbial mat. Cannot bite animals.', science: 'A ribbon of teeth that files food off rock. Snails still use one; Odontogriphus carried an early version.' },
  { key: 'comb', name: 'Filter combs', group: 'Mouths', cost: 25, plant: true, does: 'Eats algae and sweeps in plankton from a wide area as you swim.', science: 'Tamisiocaris turned the arms of a hunter into sieves with a mesh about half a millimetre wide.' },
  { key: 'grasp', name: 'Grasping arms', group: 'Mouths', cost: 15, meat: true, does: 'Bites whatever it touches. Weak against shells, unless you strike from behind.', science: 'The spined frontal limbs of the radiodonts, found alone for a century and mistaken for headless shrimp.' },
  { key: 'cone', name: 'Oral cone', group: 'Mouths', cost: 35, meat: true, does: 'A slow, heavy bite that ignores shells.', science: 'A ring of 32 overlapping tooth plates. It was first described as a jellyfish with a hole in it.' },
  { key: 'probo', name: 'Proboscis', group: 'Mouths', cost: 30, meat: true, plant: true, does: 'Eats plants and meat. Long reach, quick, weak bite.', science: 'Opabinia hunted with a hose ending in a claw; priapulid worms turn a spiny throat inside out.' },
  { key: 'eye', name: 'Compound eye', group: 'Senses', cost: 15, does: 'You see farther. With none, the sea is a fog. Three is as good as it gets.', science: 'Vision may have started the whole arms race. Anomalocaris had 16,000 lenses an eye.' },
  { key: 'feeler', name: 'Antenna', group: 'Senses', cost: 15, does: 'Marks food and hunters beyond your sight at the edge of the screen. A second reaches farther.', science: 'Chemical sense: smelling the water before you can see through it.' },
  { key: 'tail', name: 'Tail fluke', group: 'Movement', cost: 15, does: 'Speed. Full thrust only on the rear third of the body.', science: 'Myllokunmingia and its kin drove a fin with blocks of V-shaped muscle, the ones you see in a fillet of fish.' },
  { key: 'flaps', name: 'Swimming flaps', group: 'Movement', cost: 20, does: 'Tighter turns and a little speed.', science: 'Overlapping lobes that beat in a wave, front to back. Radiodonts flew rather than swam.' },
  { key: 'siphon', name: 'Jet siphon', group: 'Movement', cost: 30, does: 'A stronger, longer dash.', science: 'Water squeezed through a nozzle. The first cephalopods were learning it at the end of the Cambrian.' },
  { key: 'gill', name: 'Feathered gills', group: 'Movement', cost: 20, does: 'Breath comes back faster, so you dash more. You last longer in dead water.', science: 'Oxygen was a fraction of today\'s. Big, fast bodies had to be paid for in gill.' },
  { key: 'spine', name: 'Spine', group: 'Weapons and armor', cost: 15, does: 'Stabs what touches it, on the side you put it. Dash into something for double.', science: 'Hallucigenia wore seven pairs. It was first reconstructed upside down, walking on them.' },
  { key: 'plate', name: 'Sclerite plate', group: 'Weapons and armor', cost: 20, does: 'Often stops a bite landing on that part of the body. Heavy.', science: 'Mineral skeletons appear in many unrelated families within a few million years. Something was biting.' },
  { key: 'venom', name: 'Stinging cells', group: 'Weapons and armor', cost: 35, does: 'A bite on you poisons the biter. Dashing leaves a toxic cloud.', science: 'Real in jellyfish, which were already here. On any other body it is speculation.', maybe: true },
  { key: 'shock', name: 'Electric organ', group: 'Weapons and armor', cost: 45, does: 'A discharge stuns and burns everything close. Recharges with time.', science: 'Speculation: no fossil shows one. Fish have since evolved it from muscle at least six separate times.', maybe: true },
];
export const PART = Object.fromEntries(PARTS.map((p) => [p.key, p])) as Record<PartKey, Part>;

// ── Body plans ───────────────────────────────────────────────────────────────
export type PlanKey = 'back' | 'claw' | 'trilo' | 'lobo' | 'tent';
export interface Plan { key: PlanKey; name: string; line: string; perk: string; blood: string; tint: string; fate: string }
export const PLANS: Plan[] = [
  { key: 'back', name: 'Chordate', line: 'Soft, quick, with a stiff rod down the back.', perk: '+12% speed', blood: '#b3202a', tint: '#f0b59a', fate: 'The rod became a spine. Your line is every fish, frog, dinosaur, bird and whale, and whoever is reading this.' },
  { key: 'claw', name: 'Radiodont', line: 'Stem arthropod. The first large predators on Earth.', perk: 'Bites 25% harder', blood: '#2f7fc4', tint: '#d9916a', fate: 'Your line ruled the sea, shrank to filter feeders and stragglers, and was gone by the Devonian. Nothing alive descends from it.' },
  { key: 'trilo', name: 'Trilobite', line: 'Calcite shell, calcite eyes, many legs.', perk: 'Shrugs off one bite in five', blood: '#2f7fc4', tint: '#9fb4c8', fate: 'Some 270 million years and over twenty thousand species, then nothing. The end-Permian extinction took the last of you.' },
  { key: 'lobo', name: 'Lobopodian', line: 'A soft walking tube, hard to kill.', perk: '+2 health', blood: '#2f7fc4', tint: '#b79ad8', fate: 'Your cousins never left: velvet worms still hunt the rainforest floor on the same soft legs, and tardigrades went to space.' },
  { key: 'tent', name: 'Mollusc', line: 'Muscle in a shell, with arms where the face should be.', perk: 'Breath returns 40% faster', blood: '#2f7fc4', tint: '#e0a98e', fate: 'Shells, then squid, then the octopus: the closest thing to an alien mind this planet has made, out of a snail.' },
];
export const PLAN = Object.fromEntries(PLANS.map((p) => [p.key, p])) as Record<PlanKey, Plan>;

// ── Animals ──────────────────────────────────────────────────────────────────
export type Life = 'fixed' | 'crawl' | 'swim' | 'drift';
export interface Beast { id: string; name: string; cm: number; ma: number; where: string; life: Life; hunts?: boolean; hard?: boolean; spiny?: boolean; blood: string; parts: PartKey[]; note: string }
const BLUE = '#2f7fc4', RED = '#b3202a', VIOLET = '#b0559a', PALE = '#cfd8c8';
const b = (id: string, name: string, cm: number, ma: number, where: string, life: Life, flags: string, blood: string, parts: PartKey[], note: string): Beast =>
  ({ id, name, cm, ma, where, life, hunts: flags.includes('H'), hard: flags.includes('A'), spiny: flags.includes('S'), blood, parts, note });
const CJ = 'Chengjiang, China', SP = 'Sirius Passet, Greenland', EB = 'Emu Bay, Australia', BS = 'Burgess Shale, Canada', MC = 'Marble Canyon, Canada';
export const BEASTS: Beast[] = [
  b('dickinsonia', 'Dickinsonia', 60, 558, 'Russia and Australia', 'crawl', '', PALE, [], 'A quilted mat up to the size of a doormat. Cholesterol in its fossils settled a seventy-year argument: it was an animal.'),
  b('charnia', 'Charnia', 30, 560, 'England', 'fixed', '', PALE, [], 'Looks like a fern, lived below the light. A schoolgirl saw it first and was told there were no fossils in rock that old.'),
  b('funisia', 'Funisia', 25, 555, 'South Australia', 'fixed', '', PALE, [], 'Ropes packed in crowds of the same age and size. The best early evidence of animals having sex.'),
  b('tribrachidium', 'Tribrachidium', 4, 555, 'South Australia', 'fixed', '', PALE, [], 'Three-fold symmetry, a plan no living animal uses. Flow models say it fed on what settled into its arms.'),
  b('kimberella', 'Kimberella', 12, 555, 'White Sea, Russia', 'crawl', '', BLUE, ['rasp'], 'Left fan-shaped scratches in the mat as it fed. Probably near the base of the molluscs.'),
  b('spriggina', 'Spriggina', 4, 550, 'South Australia', 'crawl', '', PALE, ['flaps'], 'Something like a head, something like segments. Nobody agrees what it was.'),
  b('cloudina', 'Cloudina', 4, 548, 'Namibia', 'fixed', 'A', PALE, ['plate'], 'One of the first animals to build a skeleton, and one of the first found with holes drilled in it.'),
  b('saccorhytus', 'Saccorhytus', 0.1, 535, 'Shaanxi, China', 'drift', '', BLUE, ['rasp'], 'A millimetre of bag and mouth. Once hailed as our oldest ancestor; better scans moved it over to the moulting animals.'),
  b('aldanella', 'Aldanella', 0.3, 530, 'Siberia', 'crawl', 'A', BLUE, ['rasp', 'plate'], 'A snail-like coil the size of a pinhead, from the first wave of small shells.'),
  b('anabarites', 'Anabarites', 1, 535, 'Siberia', 'fixed', 'A', PALE, ['plate'], 'Three-sided tubes from the very start of the Cambrian. Likely a relative of jellyfish.'),
  b('treptichnus', 'Treptichnus', 6, 539, 'Newfoundland', 'crawl', '', VIOLET, ['probo'], 'Named from its burrow, not its body. The first appearance of this trace defines the start of the Cambrian.'),
  b('protohertzina', 'Protohertzina', 4, 535, 'Worldwide', 'swim', 'H', PALE, ['grasp', 'tail', 'eye'], 'Known from its grasping hooks, which match those of living arrow worms. One of the first hunters in open water.'),
  b('eccentrotheca', 'Eccentrotheca', 3, 520, 'South Australia', 'fixed', 'AS', PALE, ['plate', 'spine'], 'A tube built from irregular mineral collars. A stem relative of the lamp shells.'),
  b('archaeocyathus', 'Archaeocyathus', 14, 520, 'Worldwide', 'fixed', 'A', PALE, [], 'Sponges that built the first animal reefs, and were nearly all dead within fifteen million years.'),
  b('fallotaspis', 'Fallotaspis', 6, 520, 'Morocco', 'crawl', 'AS', BLUE, ['eye', 'spine', 'plate'], 'Among the earliest trilobites. They arrive in the record with complex eyes already finished.'),
  b('haikouichthys', 'Haikouichthys', 2.5, 518, CJ, 'swim', '', RED, ['tail', 'eye'], 'A fish the length of a paperclip, with a skull of cartilage, gills and eyes. Close to your direct line.'),
  b('myllokunmingia', 'Myllokunmingia', 2.8, 518, CJ, 'swim', '', RED, ['tail', 'gill'], 'The other candidate for oldest fish. No jaws, no bones, no teeth.'),
  b('vetulicola', 'Vetulicola', 9, 518, CJ, 'swim', '', PALE, ['tail', 'gill'], 'A box with a mouth at one end and a tail at the other. Possibly our cousin, probably embarrassed.'),
  b('yunnanozoon', 'Yunnanozoon', 4, 518, CJ, 'swim', '', RED, ['gill', 'tail'], 'Has been called a chordate, a worm and an early vertebrate. Its gill bars are the argument.'),
  b('fuxianhuia', 'Fuxianhuia', 10, 518, CJ, 'crawl', 'A', BLUE, ['gill', 'feeler'], 'So well preserved that its brain and blood vessels have been mapped, and disputed.'),
  b('microdictyon', 'Microdictyon', 7, 518, CJ, 'crawl', 'S', BLUE, ['spine'], 'For years only its net-like plates were known. They turned out to be shoulder pads on a legged worm.'),
  b('eoredlichia', 'Eoredlichia', 8, 518, CJ, 'crawl', 'AS', BLUE, ['eye', 'feeler', 'plate'], 'A common early trilobite, sometimes fossilised with its antennae and gut in place.'),
  b('naraoia', 'Naraoia', 4, 518, CJ, 'crawl', '', BLUE, ['feeler'], 'A trilobite cousin that never hardened its shell. Its kind outlasted the Cambrian by more than sixty million years.'),
  b('maotianshania', 'Maotianshania', 4, 518, CJ, 'crawl', '', VIOLET, ['probo'], 'A hooked mud worm found by the thousand. Chengjiang\'s locals named the hill; the hill named the worm.'),
  b('kylinxia', 'Kylinxia', 5, 518, CJ, 'swim', 'HA', BLUE, ['grasp', 'eye', 'spine'], 'Named for the chimera of Chinese myth: the eyes of Opabinia, the arms of Anomalocaris, the body of an arthropod.'),
  b('houcaris', 'Houcaris', 60, 518, CJ, 'swim', 'H', BLUE, ['grasp', 'flaps'], 'A large radiodont known mostly from its arms, spined for holding what struggles.'),
  b('omnidens', 'Omnidens', 150, 518, CJ, 'crawl', 'H', BLUE, ['cone', 'spine', 'flaps'], '"All teeth." Known from a mouth as wide as a saucer. If the rest matched, it was the largest animal of the Cambrian.'),
  b('luolishania', 'Luolishania', 1.8, 518, CJ, 'crawl', 'S', BLUE, ['comb', 'spine'], 'Stood on its back legs and sieved the current with the feathered front ones.'),
  b('halkieria', 'Halkieria', 6, 518, SP, 'crawl', 'AS', BLUE, ['plate', 'rasp'], 'A slug in chain mail: about two thousand sclerites, with a clam-like shell at each end.'),
  b('kerygmachela', 'Kerygmachela', 17, 518, SP, 'swim', 'H', BLUE, ['grasp', 'flaps', 'gill'], 'Part velvet worm, part Anomalocaris. Its preserved brain is a single lobe.'),
  b('pambdelurion', 'Pambdelurion', 50, 518, SP, 'swim', 'H', BLUE, ['cone', 'flaps'], 'Half a metre of flaps and bristled arms over a ring mouth. The gentle end of the giant lobopodians.'),
  b('tamisiocaris', 'Tamisiocaris', 70, 518, SP, 'swim', '', BLUE, ['comb', 'flaps'], 'A whale before whales: a giant descended from hunters that went over to eating plankton.'),
  b('timorebestia', 'Timorebestia', 30, 518, SP, 'swim', 'H', PALE, ['grasp', 'tail', 'feeler'], '"Terror beast." An arrow worm the length of your forearm, with swimming arthropods still in its gut.'),
  b('kiisortoqia', 'Kiisortoqia', 5, 518, SP, 'swim', 'HA', BLUE, ['grasp', 'gill'], 'An arthropod that turned its antennae into weapons.'),
  b('redlichia', 'Redlichia rex', 30, 514, EB, 'crawl', 'HAS', BLUE, ['cone', 'spine', 'plate'], 'A trilobite that ate trilobites. The dung around it is full of crushed shell.'),
  b('daleyae', 'Anomalocaris daleyae', 50, 514, EB, 'swim', 'H', BLUE, ['grasp', 'eye', 'flaps'], 'Over 24,000 lenses in each eye, among the sharpest compound eyes known, living or dead.'),
  b('echidnacaris', 'Echidnacaris', 35, 514, EB, 'swim', '', BLUE, ['comb', 'eye', 'flaps'], 'Eyes fixed flat against the head, adapted to dim water. Its arms are built for sieving.'),
  b('isoxys', 'Isoxys', 4, 514, EB, 'swim', 'S', BLUE, ['eye', 'spine', 'tail'], 'A bivalved shell with a spike at each end and huge eyes. It swam in nearly every Cambrian ocean.'),
  b('tuzoia', 'Tuzoia', 18, 514, EB, 'swim', 'AS', BLUE, ['plate', 'spine', 'eye'], 'A spined, netted shell the size of a hand, for decades found empty.'),
  b('wronascolex', 'Wronascolex', 8, 514, EB, 'crawl', '', VIOLET, ['probo'], 'A ringed worm with a spiny throat, armored in rows of tiny plates.'),
  b('emucaris', 'Emucaris', 4, 514, EB, 'crawl', '', BLUE, ['feeler', 'plate'], 'A soft-shelled relative of the trilobites, found only on Kangaroo Island.'),
  b('nesonektris', 'Nesonektris', 12, 514, EB, 'swim', '', PALE, ['tail', 'shock'], 'A vetulicolian with a stiff rod in its tail. It may be a notochord, which would make it family. The electric organ is our invention.'),
  b('estaingia', 'Estaingia', 2.5, 514, EB, 'crawl', 'A', BLUE, ['eye', 'plate'], 'The most common fossil at Emu Bay, often caught mid-moult.'),
  b('anomalocaris', 'Anomalocaris', 40, 508, BS, 'swim', 'H', BLUE, ['grasp', 'eye', 'flaps'], '"Strange shrimp." It was named three times, as a shrimp, a jellyfish and a sea cucumber, before anyone put the pieces together.'),
  b('opabinia', 'Opabinia', 6, 508, BS, 'swim', 'H', BLUE, ['probo', 'eye', 'flaps'], 'Five eyes and a clawed hose. When it was first shown at a conference, the room laughed.'),
  b('hallucigenia', 'Hallucigenia', 3, 508, BS, 'crawl', 'S', BLUE, ['spine'], 'First published upside down and back to front. The blob at the end was not its head.'),
  b('wiwaxia', 'Wiwaxia', 4, 508, BS, 'crawl', 'AS', BLUE, ['rasp', 'spine', 'plate'], 'A scaled slug with two rows of blades. Many blades are broken, so something tried.'),
  b('pikaia', 'Pikaia', 5, 508, BS, 'swim', '', RED, ['tail', 'shock'], 'The old poster child for our ancestry. It had the muscle blocks, and the electric organ only in this game.'),
  b('marrella', 'Marrella', 2, 508, BS, 'swim', 'S', BLUE, ['feeler', 'spine', 'gill'], 'The most common arthropod in the Burgess Shale. Ridges on its horns split light: it shimmered.'),
  b('ottoia', 'Ottoia', 9, 508, BS, 'crawl', 'H', VIOLET, ['probo', 'spine'], 'A priapulid. Its gut holds its neighbours, and sometimes its own kind.'),
  b('sidneyia', 'Sidneyia', 13, 508, BS, 'crawl', 'HA', BLUE, ['cone', 'plate', 'gill'], 'Crushed trilobites and shells between spiked legs. Named for the discoverer\'s teenage son, who found the first one.'),
  b('peytoia', 'Peytoia', 30, 508, BS, 'swim', 'H', BLUE, ['cone', 'flaps'], 'The "jellyfish" that turned out to be a predator\'s mouth.'),
  b('hurdia', 'Hurdia', 25, 508, BS, 'swim', 'HA', BLUE, ['cone', 'gill', 'plate'], 'A radiodont with a long hollow helmet jutting from its head. Nobody is sure what the helmet was for.'),
  b('aysheaia', 'Aysheaia', 4, 508, BS, 'crawl', '', BLUE, ['spine'], 'A walking worm found beside sponges, which it probably ate.'),
  b('olenoides', 'Olenoides', 8, 508, BS, 'crawl', 'AS', BLUE, ['plate', 'spine', 'feeler'], 'Legs armed with spines to shred food on its way forward. Some carry half-healed, W-shaped wounds.'),
  b('canadaspis', 'Canadaspis', 5, 508, BS, 'crawl', 'A', BLUE, ['gill', 'plate'], 'Found in thousands, stirring the mud for scraps.'),
  b('waptia', 'Waptia', 7, 508, BS, 'swim', '', BLUE, ['tail', 'eye', 'feeler'], 'Carried its eggs under its shell: some of the oldest brood care on record.'),
  b('leanchoilia', 'Leanchoilia', 6, 508, BS, 'swim', 'A', BLUE, ['feeler', 'grasp', 'eye'], 'Great arms ending in long whips. Predator, sensor or both.'),
  b('nectocaris', 'Nectocaris', 4, 508, BS, 'swim', '', BLUE, ['siphon', 'eye'], 'Claimed as the first squid, then as an arrow-worm relative. The funnel under its head is what the fight is about.'),
  b('odontogriphus', 'Odontogriphus', 8, 508, BS, 'crawl', '', BLUE, ['rasp'], '"Toothed riddle." A flat grazer with a radula and no shell.'),
  b('dinomischus', 'Dinomischus', 8, 508, BS, 'fixed', '', PALE, ['comb'], 'A goblet on a stalk. Likely an early relative of the comb jellies, from before they let go of the floor.'),
  b('vauxia', 'Vauxia', 9, 508, BS, 'fixed', '', PALE, [], 'A branching sponge with a skeleton of something like chitin.'),
  b('burgessomedusa', 'Burgessomedusa', 20, 508, BS, 'drift', 'S', PALE, ['venom', 'siphon'], 'The oldest clear free-swimming jellyfish: a bell with over ninety stinging tentacles.'),
  b('titanokorys', 'Titanokorys', 50, 506, MC, 'swim', 'HA', BLUE, ['cone', 'plate', 'comb'], 'A half-metre animal that was mostly helmet. It raked the sea floor and ate what came up.'),
  b('cambroraster', 'Cambroraster', 30, 506, MC, 'swim', 'HA', BLUE, ['comb', 'plate', 'cone'], 'Nicknamed for a starship in a film about star wars. Its arms are rakes.'),
  b('tokummia', 'Tokummia', 10, 506, MC, 'crawl', 'HA', BLUE, ['grasp', 'plate'], 'Can-opener pincers and true mandibles: the line that leads to insects and crabs.'),
  b('balhuticaris', 'Balhuticaris', 24, 506, MC, 'swim', 'A', BLUE, ['flaps', 'gill', 'siphon'], 'Over a hundred body segments and some two hundred legs. It swam on its back.'),
  b('metaspriggina', 'Metaspriggina', 6, 506, MC, 'swim', '', RED, ['tail', 'eye', 'gill'], 'An early fish whose first gill bar is thicker than the rest. Give it a hundred million years and it is a jaw.'),
  b('yawunik', 'Yawunik', 13, 506, MC, 'swim', 'HA', BLUE, ['grasp', 'feeler'], 'Its front claws carried teeth and whips at once, for catching and for feeling.'),
  b('stanleycaris', 'Stanleycaris', 8, 506, 'Stanley Glacier, Canada', 'swim', 'H', BLUE, ['eye', 'grasp', 'flaps'], 'A radiodont with a third, large eye in the middle of its face.'),
  b('kootenayscolex', 'Kootenayscolex', 2.5, 506, MC, 'crawl', '', RED, ['spine'], 'A bristle worm, kin to the earthworm, with a pair of feelers on its head.'),
  b('mollisonia', 'Mollisonia', 3, 506, MC, 'crawl', 'A', BLUE, ['gill', 'grasp'], 'Tiny pincers in front of its mouth: the first hint of spiders and scorpions.'),
  b('elrathia', 'Elrathia', 3.5, 505, 'Utah', 'crawl', 'A', BLUE, ['plate', 'eye'], 'The trilobite in every museum shop. It lived in water with almost no oxygen in it.'),
  b('agnostus', 'Agnostus', 0.8, 500, 'Sweden', 'drift', 'A', BLUE, ['plate', 'feeler'], 'Blind, two-segmented, and able to fold shut like a locket.'),
  b('plectronoceras', 'Plectronoceras', 1.8, 490, 'North China', 'crawl', 'A', BLUE, ['siphon', 'plate'], 'The first undisputed cephalopod. One thumbnail shell, and behind it every squid there will ever be.'),
  b('skara', 'Skara', 0.1, 497, 'Sweden', 'swim', '', BLUE, ['comb', 'feeler'], 'A crustacean the size of a grain of sand, preserved in three dimensions down to the hairs.'),
  b('mosineia', 'Mosineia', 9, 500, 'Wisconsin', 'crawl', 'A', BLUE, ['gill', 'plate'], 'Lived on a tidal flat. It or its close kin made the oldest footprints on land we know of, a puzzle for 150 years.'),
  b('cambropachycope', 'Cambropachycope', 0.15, 497, 'Sweden', 'swim', '', BLUE, ['eye', 'flaps'], 'One and a half millimetres long and mostly a single compound eye.'),
  b('conodont', 'Conodont', 4, 495, 'Worldwide', 'swim', 'H', RED, ['tail', 'grasp', 'shock'], 'For 130 years only its teeth were known. They were the first things in our family line that could bite.'),
  b('aglaspis', 'Aglaspis', 8, 495, 'Wisconsin', 'crawl', 'AS', BLUE, ['spine', 'plate'], 'A horseshoe-crab lookalike with a shell of phosphate, the same mineral as your bones.'),
];
export const BEAST: Record<string, Beast> = Object.fromEntries(BEASTS.map((x) => [x.id, x]));

// ── The eight stretches of time ──────────────────────────────────────────────
export interface Tier { ma: number; title: string; where: string; bg: string; cm: number; small: string[]; peers: string[]; hunters: string[]; apex: string; fixed: string[]; props: string[]; line: string; tint: string; murk: number }
export const TIERS: Tier[] = [
  { ma: 545, title: 'The Quiet Garden', where: 'Ediacaran sea floor', bg: 'garden', cm: 0.5, small: ['saccorhytus', 'saccorhytus', 'aldanella'], peers: ['aldanella', 'spriggina', 'kimberella'], hunters: [], apex: 'protohertzina', fixed: ['cloudina', 'anabarites', 'tribrachidium', 'funisia', 'charnia'], props: ['mat', 'mat', 'frond'], line: 'Soft animals on a carpet of slime. Almost nothing here has ever been hunted. You are about to change that.', tint: '#2d6f7a', murk: 0 },
  { ma: 535, title: 'The Substrate War', where: 'Siberia and Newfoundland', bg: 'mud', cm: 1, small: ['skara', 'saccorhytus', 'aldanella'], peers: ['treptichnus', 'kootenayscolex', 'fallotaspis'], hunters: ['protohertzina'], apex: 'timorebestia', fixed: ['archaeocyathus', 'eccentrotheca', 'anabarites'], props: ['cups', 'shells', 'mat'], line: 'Worms are tearing up the mats. The ground itself is being eaten.', tint: '#5c7444', murk: 0.1 },
  { ma: 518, title: 'Chengjiang', where: 'Yunnan, China', bg: 'china', cm: 2, small: ['luolishania', 'myllokunmingia', 'haikouichthys', 'agnostus'], peers: ['yunnanozoon', 'naraoia', 'maotianshania', 'microdictyon', 'eoredlichia', 'fuxianhuia', 'vetulicola'], hunters: ['kylinxia'], apex: 'houcaris', fixed: ['archaeocyathus', 'dinomischus'], props: ['algae', 'tree', 'weed'], line: 'Eyes, jaws, shells and the first fish, inside twenty million years. Everyone is armed now.', tint: '#2f7f68', murk: 0 },
  { ma: 516, title: 'Sirius Passet', where: 'North Greenland', bg: 'greenland', cm: 4, small: ['luolishania', 'isoxys', 'nectocaris', 'plectronoceras'], peers: ['halkieria', 'vetulicola', 'fuxianhuia', 'burgessomedusa'], hunters: ['kiisortoqia', 'kerygmachela'], apex: 'pambdelurion', fixed: ['dinomischus', 'archaeocyathus'], props: ['barrel', 'rock', 'weed'], line: 'A cold slope on the edge of dead water. What lives here has learned to hunt in the dark.', tint: '#1b3c66', murk: 0.45 },
  { ma: 514, title: 'Emu Bay', where: 'Kangaroo Island, Australia', bg: 'emu', cm: 7, small: ['estaingia', 'isoxys', 'emucaris'], peers: ['nesonektris', 'wronascolex', 'tuzoia', 'echidnacaris'], hunters: ['ottoia', 'redlichia'], apex: 'daleyae', fixed: ['archaeocyathus', 'vauxia'], props: ['algae', 'weed', 'shells'], line: 'Clear, bright water. Nothing you do here goes unseen.', tint: '#237f98', murk: 0 },
  { ma: 508, title: 'The Burgess Shale', where: 'British Columbia', bg: 'burgess', cm: 12, small: ['marrella', 'hallucigenia', 'pikaia', 'canadaspis', 'wiwaxia', 'nectocaris'], peers: ['olenoides', 'waptia', 'odontogriphus', 'leanchoilia', 'burgessomedusa', 'aysheaia'], hunters: ['opabinia', 'sidneyia', 'hurdia'], apex: 'anomalocaris', fixed: ['vauxia', 'dinomischus'], props: ['tree', 'barrel', 'weed'], line: 'At the foot of a limestone cliff, where the mud comes down without warning and keeps whatever it buries.', tint: '#1a4674', murk: 0.2 },
  { ma: 506, title: 'Marble Canyon', where: 'British Columbia', bg: 'marble', cm: 22, small: ['metaspriggina', 'mollisonia', 'waptia', 'stanleycaris'], peers: ['balhuticaris', 'tuzoia', 'burgessomedusa', 'olenoides'], hunters: ['yawunik', 'tokummia', 'cambroraster', 'peytoia'], apex: 'titanokorys', fixed: ['vauxia', 'dinomischus'], props: ['rock', 'barrel', 'tree'], line: 'You are the shadow other things look up at. So are the rakers.', tint: '#1b4a4c', murk: 0.3 },
  { ma: 490, title: 'The Last Cambrian Sea', where: 'Everywhere, running out of air', bg: 'last', cm: 40, small: ['aglaspis', 'conodont', 'mosineia', 'elrathia'], peers: ['tamisiocaris', 'echidnacaris', 'balhuticaris'], hunters: ['hurdia', 'peytoia', 'anomalocaris'], apex: 'omnidens', fixed: ['vauxia'], props: ['rock', 'shells', 'algae'], line: 'The deep water has no oxygen left, and it is rising.', tint: '#7a5040', murk: 0.15 },
];
/** Growth needed to leave each tier. */
export const NEED = [100, 150, 200, 250, 290, 330, 370, 420];
