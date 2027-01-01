/**
 * The deep past: the two stages before the Cambrian. No drawing and no browser in here (deepdraw.ts draws it), so tests can play it.
 *   0  First life (4,000 million years ago, by one idea of it): a bubble of fat with RNA inside, in a warm pore of a vent chimney.
 *      Short and bare (Collins, Dec 21 2026): purple bacteria are the food; you eat them, and the last one (the third since round 41) does not die. It stays alive
 *      inside you, the first mitochondrion, and that is the crossing to the cell. No divisions, no choices here.
 *   1  The cell: what that merger made. It plays like the Cambrian with its own spin: what you EAT decides what you can grow. Each kind
 *      of cell you eat carries genes (horizontal gene transfer, a shortcut the game says is one): eat enough Paramecia and their cilia
 *      are yours to use, Euglenas give the eyespot and the whip, Didinia the darts. At each division you fit the parts you have taken on
 *      the daughter, as the Cambrian's mate fits the body. After four divisions a cell of your own kind comes near, and the way out is
 *      to fuse with it: half of each, mixed (meiosis and fertilisation), the first sex. From then on a line calls a mate.
 * Much of this is speculation, and says so: nobody knows how life began. The cells of stage 1 are modern stand-ins: the fossils of
 * single cells this old show little more than outlines.
 */
import type { OriginKey } from './origins';
import { CELL_FORM, cellFit, type CellForm, type CellKit } from './slots';
import { cellFams, FAM, SYNERGIES, SYN_K } from './families';
import { PLACES, PLACE_START, WAYS, placeDraw, type PlaceKey } from './places';
import { choices as mapChoices, take as mapTake, type RNode, type Route } from './route';
import { newWild, tick as wildTick, onDash as wildDash, onBite as wildBite, draft as wildDraft, choose as wildChoose, type WildState } from './wild';
import { rng } from './seed';
export type Stage = 0 | 1;
export type DeepPart = 'copy' | 'motor' | 'wall' | 'dna' | 'pump' | 'pili' | 'sense' | 'toxin' | 'cilia' | 'whip' | 'pseudo' | 'eyespot' | 'vacuole' | 'darts' | 'shell' | 'mouth' | 'tricho' | 'rays' | 'taste' | 'veil' | 'colony' | 'gas' | 'symb' | 'glow' | 'heat' /* round 146 */ | 'jet' | 'zap' | 'lure' /* round 156 */;
/** What lives inside: mitochondria, chloroplasts, and a spirochete that stayed. */
export type Guest = 'mito' | 'chloro' | 'spiro';
export interface Invention { key: DeepPart; name: string; does: string; science: string; guess?: boolean; /** An upgrade: the level it brings its organelle to. */ lv?: number }
const I = (key: DeepPart, name: string, does: string, science: string, guess = false): Invention => ({ key, name, does, science, guess });
export const INVENT: Record<Stage, Invention[]> = {
  0: [
    I('copy', 'A copying ribozyme', 'Every letter you take in counts half again.', 'A strand of RNA that copies RNA has been made in the lab, though none copies itself whole yet. The first one may have been the first gene.', true),
    I('motor', 'A rotary motor', 'A spinning tail: you swim twice as fast.', 'The bacterial flagellum is a true rotary motor, turning up to some 100,000 times a minute on a flow of protons.'),
    I('wall', 'A wall', 'Parasite strands can no longer stick, and you can take more heat.', 'Almost every bacterium has a wall outside its membrane. Penicillin works by stopping it being built.'),
    I('dna', 'Write it in DNA', 'Heat hurts you half as much, and parasites take half as much.', 'DNA is RNA with one oxygen taken off, and the change makes it far harder to break. Life seems to have started with RNA and moved its genes over.', true),
    I('pump', 'A proton pump', 'Warm water feeds you instead of hurting you.', 'Every living cell makes its energy from a difference of protons across a membrane. In alkaline vents that difference was there for free: perhaps that is where it was learnt.', true),
    I('pili', 'Grappling hairs', 'Dash farther, and get your breath back sooner.', 'Many bacteria throw out a hair, grip, and pull it back in, so that they jerk along a surface. It is called twitching.'),
    I('sense', 'A chemical sense', 'Arrows show you the nearest food.', 'E. coli swims straight while things get better and tumbles when they get worse. It is enough to find food.'),
    I('toxin', 'A poison of your own', 'What touches you is hurt: parasites die, rivals shrink.', 'Bacteria make bacteriocins, poisons for their own close relatives, the ones that want what they want.'),
  ],
  1: [
    I('cilia', 'Cilia', 'Beating hairs all round you: swim any way at once, slip round a hunter, sweep small food in. A whip or cilia, not both.', 'A Paramecium has thousands, beating in waves like wind over grass. Your windpipe is lined with the same.'),
    I('whip', 'A whip', 'One long beating flagellum: the fastest a cell can go, but it turns in wide arcs. A whip or cilia, not both.', 'Not the bacterial motor: a different whip, bent from inside by protein motors. Yours trails behind and pushes, as a sperm does. Euglena is the odd one out: its whip reaches forward and pulls.'),
    I('pseudo', 'False feet', 'A soft body: you flow round cells bigger than you and swallow them. False feet or a cell wall, not both.', 'An amoeba pours itself out in arms and wraps its food. Swallowing whole is what the merger made possible.'),
    I('eyespot', 'An eyespot', 'You sense big hunters coming from off screen, and which way they are. An eyespot or taste, not both.', 'Euglena has a red spot that shades a light sensor as it spins, and steers toward the sun.'),
    I('vacuole', 'A water pump', 'You heal by yourself.', 'Fresh water floods into a cell. A contractile vacuole fills and empties every few seconds, so the cell does not burst.'),
    I('darts', 'Darts', 'You fire poison threads at what is ahead. Darts or spring threads, not both.', 'Some ciliates fire harpoons out of their skin, toxicysts, and Didinium paralyses a Paramecium with them before swallowing it whole.'),
    I('shell', 'A cell wall', 'A hard wall outside your skin: bites on you do half, but it is heavy and you cannot stretch round big prey. A wall or false feet, not both.', 'Plants, fungi, seaweeds and most bacteria wrap their cells in a wall. It cannot stretch, so walled cells cannot swallow: they soak food in, and stay boxy, packed side by side.'),
    I('tricho', 'Spring threads', 'When something bites you, a hundred threads shoot out: the bite is stopped, and the biter is shoved off, stunned. Get round behind it! Then they reload. Spring threads or darts, not both.', 'A Paramecium has thousands of trichocysts docked under its skin. Touched by a hunter, it fires them: each springs out into a long thread in a few thousandths of a second.'),
    I('rays', 'Sticky rays', 'Long stiff rays all round you: food that touches one sticks and is drawn in, and a hunter that swims into them is slowed in the glue. They drag: you swim a little slower. A mouth, sticky rays or a feeding veil: one of the three.', 'Sun animalcules, the heliozoa, float with a hundred stiff rays called axopods. Prey that touches one sticks, and the cell flows along the ray to fetch it.'),
    I('taste', 'A sense of taste', 'Two feelers taste the water: arrows at the edge point to the cells whose genes you still need. A sense of taste or an eyespot, not both.', 'Cells smell. An amoeba follows the trail of what its prey leaks into the water, and slime moulds gather by following a chemical called cyclic AMP.'),
    I('veil', 'A feeding veil', 'Cling to a cell far bigger than you, throw a veil over it and pour in digestive juice. Hold on while it breaks down: a huge meal. Swim away to let go. A mouth, sticky rays or a feeding veil: one of the three.', 'Protoperidinium, a dinoflagellate, eats diatoms bigger than itself: it throws a veil of its own membrane, the pallium, over its prey and digests it outside its body.'),
    I('mouth', 'A mouth', 'Everything you eat counts for more. A mouth, sticky rays or a feeding veil: one of the three.', 'Ciliates have a fixed mouth, the cytostome, with a funnel of cilia sweeping food into it.'),
    /* round 146 (the 17:31 directions: "flesh out parts that you can have organs and choices around ... speculative biology is fine"): four
     * parts that change how the cell looks and plays, each with its price, each from a cell that is common in one place (src/places.ts). */
    I('gas', 'Gas vesicles', 'Hollow bubbles of protein make you light: you swim a tenth faster, but the current carries you nearly twice as hard, so you ride it and cannot hold still against it. Blue-green bacteria carry them; open water is full of them.', 'Many cyanobacteria float on gas vesicles, hollow spindles of protein that let gas in and keep water out. Trichodesmium rafts on them across the open ocean.'),
    I('symb', 'Green lodgers', 'Green algae live inside you and feed you in the light: a little food all the time, much more in a pool of sunlight, none in the dark. They keep a share: what you swallow counts 15% less. Sun cells carry them, in the sunlit shallows.', 'Paramecium bursaria and the sun animalcule Acanthocystis keep hundreds of green Chlorella cells inside them and share their sugar, a living solar panel.'),
    /* round 156 (the stand-in: "at least 3 new parts per game, each with its own silhouette and its own action in play. Speculative biology is fine") */
    I('jet', 'A squirt vacuole', 'A bag at your back that fills with water and squirts it out: your dash is a jet that goes half again as far. But each squirt costs more breath.', 'Some cells really move by squirting: the vorticellids and some dinoflagellates snap or jet. A jet bag on a free-swimming cell like this one is a guess.', true),
    I('zap', 'A charged skin', 'Your skin holds a charge, and a bite lets it go: the biter is stunned for a moment, though its bite still lands. Then it charges again. Spring threads, darts or a charged skin: one of the three.', 'Every cell keeps a voltage across its membrane, and purple bacteria pump protons to make theirs. A skin that discharges into a biter is a guess, but electric fish do it with cells stacked in rows.', true),
    I('lure', 'A sweet lure', 'You leak sugar from your front: bacteria and scraps drift to you from far off. But the hunters smell it too and find you from farther away.', 'Bacteria swim up a trail of sugar, a habit called chemotaxis. Some carnivorous plants and fungi use sweet lures; a cell that baits its own food this way is a guess.', true),
    I('glow', 'A cold light', 'You flash when bitten: the biter is startled, lets go and stops for a moment. In the dark you see twice as far by your own light. But you glow: the Didinium finds you from farther off. Forams carry it, and live thick under the mat.', 'Dinoflagellates flash blue when touched, from little sacs of luciferin; the burglar-alarm idea says the flash startles what bites and calls in what eats the biter. Radiolarians, cousins of forams, glow too. Getting it from a foram is a guess.', true),
    I('heat', 'Heat-shock proteins', 'Proteins that hold their shape in hot water: a seep no longer burns you and feeds you half again as fast. Tuned to heat, you are stiff in cool water: away from a seep you swim 8% slower. Purple bacteria carry them, thick at a warm seep.', 'Every cell makes chaperones, heat-shock proteins that refold proteins the heat has unfolded. Microbes of hot springs are full of them.', true),
  ],
};
/** Round 35: each organelle of the cell can be made more intricate twice, never bigger. Each level is a real structure, drawn, with its
 *  science. An upgrade takes no new room. */
const U = (key: DeepPart, lv: number, name: string, does: string, science: string, guess = false): Invention => ({ key, name, does, science, guess, lv });
export const UPGRADE: Partial<Record<DeepPart, [Invention, Invention]>> = {
  veil: [U('veil', 2, 'A wider veil', 'What you cling to breaks down faster.', 'The pallium can spread over a chain of diatoms many times the dinoflagellate\'s own size.'),
    U('veil', 3, 'Juice that numbs', 'What you cling to stops struggling sooner, and the meal is bigger.', 'Many predators of cells paralyse their prey first: the digestive juice works on a still meal.')],
  tricho: [U('tricho', 2, 'More threads, docked closer', 'They reload faster and stun longer.', 'The capsules are made in the Golgi and carried out to wait at the skin, each in its own socket, ready to fire.'),
    U('tricho', 3, 'A ring of threads', 'They reload faster still, and shove harder.', 'Some ciliates fire them all at once in a ring, a cloud of threads the hunter swims into.')],
  gas: [U('gas', 2, 'Stronger vesicles', 'You swim faster still.', 'The vesicle wall is one protein, GvpA, laid in a rib round a cone: the more ribs, the deeper it can go before it collapses.'),
    U('gas', 3, 'Vesicles you can collapse', 'The current takes you less: you can hold your place in it.', 'A cyanobacterium sinks by filling itself with sugar until the pressure crushes some of its vesicles; it rises again as it makes new ones.')],
  symb: [U('symb', 2, 'More lodgers', 'They feed you more, in any light.', 'A Paramecium bursaria can hold some seven hundred Chlorella, each in its own bubble of membrane, divided out between the two daughters when it splits.'),
    U('symb', 3, 'Lodgers that follow the light', 'They feed you more still, and steer you toward light.', 'Green Paramecia swim toward light: the algae inside them make the host chase what they need, and both are better fed.')],
  jet: [U('jet', 2, 'A stronger squirt', 'The jet goes farther still.', 'A contractile bag that fills faster squirts harder; the vorticellid stalk can contract in a few thousandths of a second, one of the fastest movements of any cell.'), U('jet', 3, 'Two squirt bags', 'The jet costs no more breath than a plain dash.', 'Two bags that fire in turn: one fills while the other squirts. Cells with two contractile vacuoles fire them in turn like this.')],
  zap: [U('zap', 2, 'A stronger charge', 'The stun lasts longer.', 'A bigger voltage across a bigger stretch of membrane: an electric eel stacks thousands of cells to reach six hundred volts.'), U('zap', 3, 'A quick recharge', 'The charge comes back in half the time.', 'Pumps that work faster put the charge back faster: the proton pumps of purple bacteria are driven by light, and turn over in thousandths of a second.')],
  lure: [U('lure', 2, 'A sweeter lure', 'Food comes from farther still.', 'A stronger trail draws bacteria from farther: they follow a gradient, and a steeper one reaches out more.'), U('lure', 3, 'A bitter edge', 'Hunters smell you no farther than before.', 'Some baits carry a bitter or poisonous note that puts off the eaters you do not want, while the ones you want still come.')],
  glow: [U('glow', 2, 'A brighter flash', 'The flash startles longer, and comes back sooner.', 'Each flash lasts a tenth of a second and comes from scintillons, tiny sacs at the edge of the cell that light when acid floods them.'),
    U('glow', 3, 'A light that calls the bigger hunters', 'The biter is startled longer still.', 'The burglar-alarm idea: a flash lights up the copepod that bit, so a fish sees and eats it. Experiments show copepods do get eaten more near glowing water.')],
  heat: [U('heat', 2, 'More chaperones', 'A seep feeds you faster still.', 'Some chaperones form barrels: an unfolded protein goes in, the lid shuts, and it comes out folded right. The cell makes many more of them when it gets hot.'),
    U('heat', 3, 'Membranes for the heat', 'You are no longer stiff in cool water.', 'Microbes of hot water build their membranes from tougher lipids; archaea in boiling springs use lipids that span the whole membrane in one piece.')],
  rays: [U('rays', 2, 'Rays with a stiff core', 'Longer rays: they catch from farther.', 'Each axopod is held straight by a bundle of microtubules, laid in a pattern of spirals you can see cut across.'),
    U('rays', 3, 'Rays that pull', 'Longer still, and they pull food in faster.', 'The bundle can collapse in a moment, so the ray shortens and drags its catch in.')],
  taste: [U('taste', 2, 'More taste receptors', 'You taste farther: arrows for food from much farther off.', 'Receptor proteins in the membrane each fit one kind of molecule, the way a key fits a lock.'),
    U('taste', 3, 'Tasting both sides', 'The arrows show how far away each one is.', 'A cell compares the taste now with a moment ago as it swims, and so knows if it is getting closer: how bacteria find food too.')],
  cilia: [U('cilia', 2, 'Cilia beating in waves', 'Faster, and you sweep food in from farther.', 'Each cilium stands on a basal body, and each beats a moment after its neighbour, so waves run over the cell like wind over grass: metachronal waves.'),
    U('cilia', 3, 'Cirri: cilia fused into legs', 'Faster still, and you sweep food in from farther still.', 'Euplotes fuses tufts of cilia into stiff cirri and walks on them over the bottom, like a tiny many-legged animal.')],
  whip: [U('whip', 2, 'Inside the whip: nine pairs and two', 'Faster, and your arcs are a little tighter.', 'Cut a whip across and there are nine pairs of tubes round two in the middle. Dynein motors walk along them and bend it. Your sperm and the cilia in your windpipe are built the same way.'),
    U('whip', 3, 'Hairs on the whip', 'Faster still.', 'Some algae grow stiff hairs, mastigonemes, along their whip. They turn the push around, so the whip in front pulls the cell along.')],
  pseudo: [U('pseudo', 2, 'A skeleton that builds itself', 'You can swallow bigger things.', 'Threads of actin grow at the front edge and push it out, and myosin squeezes the back forward. Your white blood cells crawl the same way.'),
    U('pseudo', 3, 'A cup that closes', 'You can swallow bigger things still.', 'An amoeba does not wait to touch its food: it throws a cup of membrane round it, and the cup closes behind. Your white blood cells eat bacteria the same way: phagocytosis.')],
  eyespot: [U('eyespot', 2, 'A light sensor beside the spot', 'You sense hunters from farther off.', 'The red spot is only a shade. The sensor beside it is made of rhodopsin, the same family of protein your own eyes see with.'),
    U('eyespot', 3, 'An eye in one cell', 'You sense hunters from much farther off.', 'Warnowiid dinoflagellates grow an ocelloid: a lens, a cornea-like layer and a dark retina-like cup, in a single cell. What it watches is not known.', true)],
  vacuole: [U('vacuole', 2, 'Collecting canals', 'You heal faster.', 'In Paramecium a star of canals gathers water from all over the cell and feeds it into the vacuole, which squeezes it out.'),
    U('vacuole', 3, 'A second pump', 'You heal faster still.', 'A Paramecium has two water pumps, one near each end, taking turns.')],
  darts: [U('darts', 2, 'Loaded and docked', 'Your darts reload faster and reach farther.', 'Each capsule is packed in the Golgi and waits docked under the skin, ready to fire at a touch. They are called extrusomes.'),
    U('darts', 3, 'A coiled harpoon', 'Your darts hit much harder.', 'Polykrikos, a single cell, fires coiled harpoons much like a jellyfish\'s stinging cells. A jellyfish\'s capsule fires at over five million times gravity: one of the fastest movements in life.')],
  shell: [U('shell', 2, 'A thicker wall', 'More life.', 'A wall is laid down in layers, each inside the last. Wood is the thick walls of cells that have died, and a walled cell divides by building a new wall across its middle.'),
    U('shell', 3, 'Spines and threads', 'Bites on you do even less.', 'Floating forams grow long spines and spread sticky threads of their cell along them, a net that catches food.')],
  mouth: [U('mouth', 2, 'A funnel of beating plates', 'Food counts for more.', 'Rows of cilia fused into plates, membranelles, beat round the mouth and pour food into it.'),
    U('mouth', 3, 'A way out', 'Food counts for more still.', 'Paramecium even has a fixed spot where waste leaves the cell: the cytoproct.')],
};
/** Round 33 (Collins: "one upgrade should be to add a cell to become multicellular and add more for more hard points"). */
export const COLONY: Invention = I('colony', 'Stay together', 'A daughter does not let go: one more cell in your colony, room for two more parts, and more life. A little slower. A colony of four brings a cell of your own kind: the first sex.', 'Choanoflagellates, the closest living relatives of animals, often stay joined after dividing, in rosettes of cells, and one of them, Salpingoeca rosetta, can also mate: two cells fuse and mix their genes. Animals may have begun as a colony like that.');
/** What each part of a cell becomes in the first animal, where one matches (round 33). The rest comes back as DNA. */
export const CELL_TO: Partial<Record<DeepPart, string>> = { /* round 161: the foram's cold light comes up as a glowing organ; spring threads as quills, gas vesicles as a chambered shell, the sweet lure as a decoy lure, the squirt vacuole as a jet siphon */ glow: 'glow', tricho: 'quills', gas: 'chamber', lure: 'lure', jet: 'siphon', darts: 'venom', eyespot: 'eye', cilia: 'cilia', whip: 'flagellum', motor: 'flagellum', pseudo: 'grasp', mouth: 'gut', vacuole: 'gill', shell: 'plate', sense: 'feeler', toxin: 'spray', pili: 'hairs' };
export const GUEST: Record<Guest, { name: string; from: string; does: string; science: string }> = {
  mito: { name: 'Mitochondria', from: 'purple bacteria', does: 'Energy: you swim faster and dash sooner.', science: 'Every mitochondrion in you was once a free bacterium. It still has its own small ring of DNA, passed down only from mothers.' },
  chloro: { name: 'A chloroplast', from: 'blue-green bacteria', does: 'You feed on light near the surface.', science: 'A cell swallowed a cyanobacterium and did not digest it. Every plant and seaweed descends from that meal.' },
  spiro: { name: 'A spirochete', from: 'spiral bacteria', does: 'It wriggles at your edge: you turn faster and swim faster.', science: 'Lynn Margulis thought the whips of cells came from spirochetes that moved in. Almost nobody agrees now. It might have happened anyway.' },
};
/** Round 58 (Collins, Dec 23 2026: "the whole cell game's point was to teach about organelles and what they do ... they are pictured but no way
 *  to upgrade them or get new ones"): the organelles of a true cell, each a real job that is also what it does in the game. Two ways in, as in
 *  real cells: mitochondria and chloroplasts were bacteria that were swallowed and stayed (endosymbiosis), so the first of each is swallowed,
 *  never built, and more of them come by their own dividing inside you; the rest are built out of what you take in (proteins and fats, the
 *  "building stuff"), at a division. Real cells of 1,800 million years ago already had all of them: the game has you grow each one, to learn
 *  what it does. how: 'start' (every true cell has it), 'built', 'eaten'. need: an organelle (or the wall) it is built from or needs. */
export type Org = 'nucleus' | 'ribo' | 'er' | 'golgi' | 'lyso' | 'perox' | 'centri' | 'mito' | 'chloro' /* Dec 26 2026 */ | 'cv';
export interface OrgDef { key: Org; name: string; one: string; /** round 59: its button's words on the division screen. Dec 23 2026 (Collins: "what does the nucleus do in terms of gameplay"): what it does for you in the game, never its biology (that is `job`, under the cell) */ short: string; job: string; does: [string, string, string]; science: string; how: 'start' | 'built' | 'eaten'; need?: Org | 'wall'; color: string }
export const ORGS: OrgDef[] = [
  { key: 'nucleus', short: 'Room for more parts', name: 'Nucleus', one: 'nucleus', color: '#a99cf0', how: 'start', job: 'The nucleus holds your genes: the plans for everything the cell makes.', does: ['Room for two parts in each cell.', 'Room for one more part: more genes kept ready.', 'Room for two more parts.'], science: 'Your DNA is wrapped in a double membrane with pores in it, through which messages go out to the rest of the cell. Most biologists think it grew from folds of the cell\'s own outer membrane.' },
  { key: 'ribo', short: 'Heals you over time', name: 'Ribosomes', one: 'ribosomes', color: '#f3d7a0', how: 'start', job: 'Ribosomes read the genes and build proteins: they are the cell\'s builders and its repair crew.', does: ['They build what the cell needs.', 'More of them: you mend by yourself, slowly.', 'Thousands more: you mend faster.'], science: 'A ribosome is a machine made of RNA and protein that strings amino acids together in the order a gene spells out. Every living thing has them, and they are older than any cell alive.' },
  { key: 'er', short: 'Stings and poison hurt less', name: 'Endoplasmic reticulum', one: 'ER', color: '#f2a2c0', how: 'built', job: 'The ER is a maze of folded membrane round the nucleus: the rough part makes proteins and new membrane, the smooth part breaks down poisons.', does: ['Stings, nibbles and poisons hurt you a fifth less.', 'They hurt you a third less.', 'They hurt you half as much.'], science: 'Rough ER is studded with ribosomes, which is why it looks rough. Smooth ER has none: in your own liver cells it is where drugs and poisons are broken down. It is joined to the nucleus\'s own membrane.' },
  { key: 'golgi', short: 'One more life', name: 'Golgi body', one: 'Golgi', color: '#ffc46a', how: 'built', need: 'er', job: 'The Golgi body packs what the cell makes into little bags and ships them where they are needed.', does: ['Darts and spring threads reload faster, and new membrane reaches your skin: one more life.', 'Faster still, and one more life.', 'Fastest, and one more life.'], science: 'A stack of flat membrane sacs, named after Camillo Golgi, who saw it in 1898. Proteins from the ER go in at one face, are finished and sorted, and leave at the other face in bubbles called vesicles.' },
  { key: 'lyso', short: 'Meals digest faster', name: 'Lysosomes', one: 'lysosomes', color: '#c77cff', how: 'built', need: 'golgi', job: 'Lysosomes are bags of digesting juice: they join your food vacuoles and break the meal down.', does: ['Meals digest 40% faster.', 'Meals digest 80% faster.', 'Meals digest more than twice as fast.'], science: 'The Golgi buds them off, filled with enzymes that work only in acid: the inside of a lysosome is kept sour, so a leak does the rest of the cell little harm.' },
  { key: 'perox', short: 'More food from fat', name: 'Peroxisomes', one: 'peroxisomes', color: '#d8f07a', how: 'built', need: 'er', job: 'Peroxisomes burn fats, and break down hydrogen peroxide, a poison the cell makes itself.', does: ['Fat feeds you a quarter more, and heals you more.', 'Fat feeds you half again as much.', 'Fat feeds you three quarters more.'], science: 'They are named after the hydrogen peroxide they make and destroy. Inside many of them sits a crystal of the enzyme catalase, which turns it back into water and oxygen.' },
  { key: 'centri', short: 'Turn faster; cilia grow from it', name: 'Centrioles', one: 'centrioles', color: '#8fe3ff', how: 'built', job: 'Centrioles are little bundles of tubes: they pull the copied genes apart when you divide, and every whip and cilium grows from one.', does: ['A pair of them: one whip can grow from a basal body, and you turn a little faster.', 'Hundreds of basal bodies under your skin: room for cilia. You turn faster.', 'A star of tubes through the cell: you turn faster still, and split sooner under a hunter.'], science: 'Each centriole is nine triplets of microtubules in a ring. Moved to the skin it is called a basal body, and a cilium or a whip is built up out of it, with the same nine-fold pattern inside.' },
  { key: 'cv', short: 'Drained less by suckers and drills', name: 'Contractile vacuole', one: 'contractile vacuole', color: '#7fd6ff', how: 'built', job: 'A star of little canals that fills with the water leaking into the cell and squirts it out through the skin, every few seconds, so the cell does not swell and burst.', does: ['A suctorian or a vampire amoeba drains you a fifth less.', 'They drain you a third less.', 'They drain you half as much.'], science: 'Pond water is less salty than the inside of a cell, so water seeps in all the time. A Paramecium has two of these pumps, one at each end; in fresh water each empties about every ten seconds. Stop them and the cell swells up and bursts.' },
  { key: 'mito', short: 'Swim and dash faster', name: 'Mitochondria', one: 'mitochondria', color: '#d9a8ff', how: 'eaten', job: 'Mitochondria burn food with oxygen to make the cell\'s energy.', does: ['Energy: you swim and dash.', 'Two of them: faster, and your breath comes back sooner.', 'Three: faster still.'], science: 'They were purple bacteria once, swallowed and not digested. They still have their own ring of DNA and still divide on their own, like the bacteria they were: a cell does not build a new one, it lets one split.' },
  { key: 'chloro', short: 'Food from sunlight', name: 'Chloroplasts', one: 'chloroplasts', color: '#5be08a', how: 'eaten', need: 'wall', job: 'Chloroplasts catch sunlight and turn it into food.', does: ['You feed on light.', 'More of them: more food from light.', 'A cell full of them: even more.'], science: 'A cell swallowed a blue-green bacterium and did not digest it: every plant and seaweed comes from that meal. Plants keep theirs in walled cells; in this game the wall is the way in, though a few soft cells (Euglena) and even animals (corals, the worm Convoluta) keep chloroplasts or algae too.' },
];
/** Dec 26 2026: how each built organelle is found (shown where it cannot be grown yet), and what the narrator says when it is: what it is, told as it happens. */
export const FIND = {
  er: 'the cell finds it the first time it is hurt or stung',
  perox: 'the cell finds them after it eats three fat droplets',
  centri: 'the cell finds them in the first Paramecium it eats',
  golgi: 'the cell finds it the first time it is too full to eat',
  lyso: 'the cell finds them the first time it dissolves a meal from inside',
  cv: 'the cell finds it the first time something sucks on it or drills into it',
} as const;
export const FOUND_LINE: Record<keyof typeof FIND, string> = {
  er: 'Hurt, the cell folds its own membrane into a maze round the nucleus: the endoplasmic reticulum. It mends, and it breaks down poisons. At the next division, it can grow.',
  perox: 'All that fat. Small bags appear to burn it, and to break down the poison burning makes: peroxisomes. At the next division, they can grow.',
  centri: 'Inside the Paramecium were thousands of tiny bundles of tubes, the roots of its cilia: centrioles. The cell has the plan for them now, and cilia grow from them.',
  golgi: 'Too full to eat. The cell begins to stack flat sacs of membrane to pack and ship what it makes: a Golgi body. At the next division, it can grow.',
  lyso: 'Dissolved from inside. Bags of digesting juice bud off: lysosomes. With them, every meal breaks down faster.',
  cv: 'Holed, the cell is flooding with water. A star of little canals gathers it and squirts it out again: a contractile vacuole. At the next division, it can grow.',
};
export const ORG = Object.fromEntries(ORGS.map((o) => [o.key, o])) as Record<Org, OrgDef>;
/** Building stuff to reach each level (level 1 of a built one is building it). */
export const ORG_COST = [0, 2, 3, 4];
/** How much building stuff each unit of food taken in gives. About 16 to 20 in a whole cell stage: five or six organelles built or grown. */
export const MAT = 0.055;
/** Round 58 (Collins: "the keeping daughter cells with you should be the trigger point for sexual evolution ... this idea of like a colony of
 *  cells getting bigger"): a colony of this many cells, once the four divisions are made (the giant has been met), brings a cell of your own
 *  kind and the first sex. A cell that keeps none waits until LONE divisions: single cells have sex too. */
export const COLONY_GOAL = 4, LONE = 6;
/** Round 59, the cell stage's stakes (the owner's reviewer: "what can I lose in the cell stage that makes a good run feel earned?"): a real
 *  bite (a blow of a whole life or more, after the wall) knocks a colony cell loose. She drifts off; swim into her within t seconds and she
 *  joins again, or she is gone and the colony is one smaller (the first sex needs COLONY_GOAL). A wall saves her (it halves a bite), spring
 *  threads save her (they stop it). Never once the way out is open. On the children's tablet (Deep.gentle) she has longer and swims back to
 *  you herself. cool: seconds before another can be knocked loose. */
export const LOOSE = { t: 7, kidsT: 16, push: 300, cool: 6 };
/** What you become in the Cambrian, from the wall and the chloroplasts you ended the cell stage with (round 58, Collins: "whether you took cell
 *  walls and chloroplasts should change the options you have on what sort of thing you become in the cambrian"). plans: the Plan keys
 *  (data.ts) of the starts on that road. */
export type RoadKey = 'hunt' | 'armour' | 'garden';
export const ROADS: Record<RoadKey, { name: string; why: string; line: string; science: string; plans: string[] }> = {
  hunt: { name: 'The hunter road', why: 'No wall: a soft cell that can stretch, swallow and change its shape.', line: 'Soft and free to change shape: your line becomes hunters and burrowers.', science: 'Animal cells have no wall. Our ancestors lost it, or never had it: a soft cell can crawl, swallow other cells whole and change its shape, and an animal is built of cells like that.', plans: ['arrow', 'radio', 'priap', 'bristle'] },
  armour: { name: 'The armoured road', why: 'A wall, and no chloroplasts: a cell that guards itself.', line: 'Your line keeps a hard outside: shells, plates and folded armour.', science: 'No animal cell has a wall, but animals learnt the same trick again with whole layers of cells: the shells of trilobites and snails are made by soft cells underneath, laying down chalk and chitin.', plans: ['trilo', 'mandi', 'moll'] },
  garden: { name: 'The garden road', why: 'A wall and chloroplasts: a cell that lives on light.', line: 'Your line grazes the light\'s green, or carries algae inside it.', science: 'Animals cannot make chloroplasts, but some keep algae inside them and live on their sugar: corals, giant clams, the sea slug Elysia, and the worm Convoluta, which is green all over and never eats as an adult.', plans: ['moll', 'chord', 'lobo'] },
};
/** Round 63 (R62a, a fresh critic: "Playing the 'intended' campaign leaves me four animals to pick from"): the cell's road is a gift, never a gate. Every
 *  first animal stays open; one on your road starts with this much more DNA to spend. */
export const ROAD_GIFT = 40;
export const onRoad = (rk: RoadKey, plan: string) => ROADS[rk].plans.includes(plan);
export const STAGES = [
  { title: 'First life', ma: 4000, where: 'A warm pore in a vent chimney, by one idea of it', need: [40, 56, 72], line: 'Nobody knows how life began. This is one guess, and the game tells you where it guesses.' },
  { title: 'The cell', ma: 1800, where: 'Shallow water over the microbial mats', need: [55, 66, 78, 90], line: 'The cells here are modern stand-ins. Fossil cells this old show little more than outlines.' },
];

/** First life ends on the third purple bacterium eaten: it stays. Collins (Dec 21 2026): "make it shorter, only 3 of the bacteria eaten; it's basically just supposed to be a load-in explaining a concept" (it was ten). */
export const PURPLES = 3;
/** Round 148: the finale (Deep.finale): how near the pack cuts you off, its size, the giant's ring round the stranger, how near counts as
 *  courting, seconds of courting it needs, how fast it drains when you are driven off, a wave of hunters every few seconds, at most this many. */
export const COURT = { bite: 4, cut: 700, pack: 3, ring: 380, range: 220, need: 30, drain: 0.25, every: 9, most: 4, wave: 1 };
/** Round 147: how many bursts a cell run from its start screen survives, by its water (src/cellrun.ts WATERS): the last one ends it. */
export const COPIES = [3, 3, 3, 2, 2, 1];
/** Round 152: the hunters a danger stop has more of (and a calm one fewer). */
export const HUNTERS: Kind[] = ['didi', 'amoeba', 'coleps', 'lacry', 'helio', 'vamp', 'suct'];
/** Round 146: how much light each place has, for green lodgers (a sun pool triples it). */
export const LIGHT: Record<PlaceKey, number> = { mat: 0.2, sun: 0.35, crowd: 0.08, clear: 0.28, vent: 0.05, dark: 0, gather: 0.15 };
/** Round 39: the cells of stage 1 whose genes you can take by eating them, what each gives in order, and how many to eat for each. */
export interface Source { name: string; many: string; gives: DeepPart[]; n: number; what: Partial<Record<DeepPart, string>> }
export const SOURCE: Partial<Record<Kind, Source>> = {
  prey: { name: 'Paramecium', many: 'Paramecia', gives: ['cilia', 'vacuole', 'tricho'], n: 3, what: { cilia: 'beating hairs', vacuole: 'a water pump', tricho: 'spring threads' } },
  alga: { name: 'Euglena', many: 'Euglenas', gives: ['eyespot', 'whip'], n: 3, what: { eyespot: 'a red eyespot', whip: 'a long whip' } },
  foram: { name: 'Foram', many: 'Forams', gives: ['shell', 'rays', 'glow'], n: 2, what: { shell: 'a cell wall', rays: 'sticky rays', glow: 'a cold light' } },
  /* round 146: one new part each from a cell common in one place */
  blue: { name: 'Blue-green bacterium', many: 'blue-green bacteria', gives: ['gas', 'jet'], n: 3, what: { gas: 'gas vesicles', jet: 'a squirt vacuole' } },
  helio: { name: 'Sun cell', many: 'sun cells', gives: ['symb', 'lure'], n: 2, what: { symb: 'green lodgers', lure: 'a sweet lure' } },
  purple: { name: 'Purple bacterium', many: 'purple bacteria', gives: ['heat', 'zap'], n: 3, what: { heat: 'heat-shock proteins', zap: 'a charged skin' } },
  amoeba: { name: 'Amoeba', many: 'Amoebas', gives: ['pseudo', 'taste'], n: 2, what: { pseudo: 'false feet', taste: 'a sense of taste' } },
  didi: { name: 'Didinium', many: 'Didinia', gives: ['darts', 'mouth', 'veil'], n: 2, what: { darts: 'poison darts', mouth: 'a mouth', veil: 'a feeding veil' } },
};
export const GENE_SCIENCE = 'A shortcut, but not made up: cells really do take in genes from what they eat and touch. It is called horizontal gene transfer. Bacteria do it all the time, and some of the genes in complex cells came that way.';
/** What a source gives, in order: every part at level 1, then every part at 2, then at 3. */
export const queue = (s: Source) => [1, 2, 3].flatMap((lv) => s.gives.map((k) => ({ k, lv })));
/** The name of a part at a level: its own name at 1, the upgrade's after. */
export const partName = (k: DeepPart, lv = 1) => lv > 1 ? UPGRADE[k]![lv - 2].name : [...INVENT[0], ...INVENT[1]].find((i) => i.key === k)!.name;
export const partDoes = (k: DeepPart, lv = 1) => lv > 1 ? UPGRADE[k]![lv - 2].does : INVENT[1].find((i) => i.key === k)?.does ?? '';
/** Round 158: what a feeding ground has more of. */
export const FOODS158: Kind[] = ['bact', 'alga', 'blue', 'purple', 'fat'];
export type Kind = 'base' | 'fat' | 'bact' | 'alga' | 'blue' | 'purple' | 'spiro' | 'cheat' | 'rival' | 'prey' | 'didi' | 'amoeba' | 'kin' | 'foram' /* round 53 */ | 'lacry' | 'helio' | 'coleps' /* Dec 26 2026 */ | 'suct' | 'vamp';
export interface Thing { /** Round 156: until when it drifts to your sweet lure. */ lured?: number; /** Round 148: the finale's stranger of your kind (the mate), and the giant that circles it (its angle round it). */ mate?: boolean; patrol?: number; /** Dec 26 2026: a suctorian's grip (0..1) and whether it was told; a vampire amoeba's seconds since it rose (-1: under the mat) and its hold on you */ grab?: number; told?: boolean; hx?: number; hy?: number; up?: number; hold?: number; /** round 59: a colony cell knocked loose by a bite: seconds left to swim back into her */ loose?: number; /** round 55: the Stentor back for a rematch */ angry?: boolean; /** round 55: a Coleps that has had its fill backs off until then; and its nibbles so far */ fullT?: number; nibN?: number; id: number; k: Kind; x: number; y: number; vx: number; vy: number; a: number; r: number; hp: number; t: number; got: number; stuck: boolean; c: number; /** A big hunter bitten from behind: 0 to 1, killed at 1. */ bit?: number; /** Round 45: seconds on your screen (big hunters and amoebas), remembered a while after it leaves; and seconds on it without a break. */ vis?: number; ons?: number; /** Round 45: when a sticky ray last held it (Deep.time). */ held?: number; /** Round 45: how far a feeding veil has broken it down, 0 to 1. */ dig?: number; /** Round 44: a big hunter coming for you this moment (stalking or hunting). */ chase?: boolean; /** Seconds since it was last bitten (for the flinch on screen). */ ow?: number; /** A big hunter's clock through wind-up, lunge, recovery and chase (seconds); its stun after a bite; time pressed to its back. */ lg?: number; stun?: number; chew?: number; /** Round 42: a big hunter that has noticed you (the dread starts here). */ loom?: boolean; /** Round 47: food of the opening trail: until this Deep.time it drifts toward you instead of fleeing. */ lure?: number; /** Round 48: the carcass this one lives on (scavengers) or guards (a big hunter); and a near miss already slowed this lunge. */ home?: number; nm?: boolean; /** Round 50: the hunter from below, after your division: smaller than you, fleeing, your food (and how big it was). */ spent?: boolean; r0?: number; /** round 51: came up from below (no edge waves: its shadow told you); the last division's giant; your daughter fighting beside you; full of your other half, going back down */ riser?: boolean; boss?: boolean; ally?: boolean; /** round 54: the boss, fighting on after your division */ fight?: boolean; /** round 53: a hunter from below drawn as another species (deepdraw) */ skin?: string; /** round 53: Lacrymaria's strike: seconds into it (-1 idle), its aim, the neck's length now and at full stretch, whether it has hit, its rest */ nk?: number; na?: number; nl?: number; nL?: number; nHit?: boolean; cool?: number; /** round 54: a missed neck stuck out (s left; -1 done this strike) */ stk?: number; /** round 54: sun cell: dashes while held, and how long its rays stay pulled in */ thr?: number; dsh?: boolean; shy?: number; /** round 54: a Coleps scattering from a cell that outgrew it */ scat?: boolean; /** round 54: the Stentor's vortex clock, its suck, how near its mouth you came */ vt?: number; suck?: number; nearM?: number; /** round 52: a daughter made after one was torn away: she carries a scar */ scar?: boolean; /** round 52: running from you on the victory lap */ lapper?: boolean; sated?: number }
/** Round 48 (Collins: "what about dead macro animals covered in scavangers that create like an envirment"): a Cambrian animal, dead on the
 *  mat. It is hundreds of times your size. Food leaks from it and small cells swarm it, big hunters patrol it, and its wounds are the way in:
 *  hold still in one and you sink inside and feed from within (Deep.inside), out of sight, until something comes sniffing. u, v: a wound's
 *  place along and across the body, as a share of its length; food: what is left in it. */
/** Round 50: the hunter that comes up from the layer below before a division (see Deep.rise). below: only its shadow, passing under you;
 *  up: a real big hunter (a Thing, id); spent: after your division, the same animal, now smaller than you and fleeing: your food. */
export interface Riser { x: number; y: number; a: number; r: number; t: number; id: number; phase: 'below' | 'up' | 'spent' | 'fight'; /** round 54: seconds the boss fight has run */ ft?: number; /** round 55: the rematch */ angry?: boolean; /** round 51: the last division's hunter */ boss?: boolean; /** round 52: one of a pair: the side of you it closes in on and comes up at, so the two come from opposite sides */ side?: number; /** round 53: which species it is */ skin?: string }
export interface Wound { u: number; v: number; food: number; max: number }
export interface Carcass { id: number; x: number; y: number; a: number; L: number; art: string; wounds: Wound[] }
/** Round 48 (Collins: "scale of something enormous"): an animal of the next stage swims past. Its mouth draws the water in. */
export interface Giant { x: number; y: number; a: number; L: number; art: string; t: number; sp: number; side: number }
export const CARCASS_ART = ['a_olenoides', 'a_redlichia', 'a_eoredlichia', 'a_sidneyia', 'a_leanchoilia'];
export const GIANT_ART = ['a_anomalocaris', 'a_amplectobelua', 'a_hurdia'];
/** Where a Paramecium's mouth (its oral groove) is, on the painting, along and across it as a share of its size r. */
export const MOUTH = { u: 0.25, v: 0.66 };
/** Round 49 (Collins: "not a lot of giant things passing behind, which is one of the keys of that first stage of Spore"). Spore's cell stage
 *  always shows, below the play and out of focus, life bigger than you; as you grow it comes up into your layer and becomes your peer, and
 *  the next size up appears below. LADDER[div] is what swims below you before division div+1: the cells you will be able to face after it,
 *  and at the top, the real sub-millimetre animals of the Cambrian (the Orsten animals of Sweden, Saccorhytus of China), the very next size
 *  up from a cell and a look ahead at the next stage. DEEP_GIANTS: the animals of that stage, passing far behind. */
export const LADDER: string[][] = [
  /* round 53: Stentor, Dileptus, swan cells, sun cells and Coleps below too, not the Didinium at every size */
  ['cl_stentor', 'cl_amoeba', 'cl_lacry', 'cl_prey', 'cl_dilep', 'cl_didi'],
  ['cl_amoeba', 'cl_stentor', 'cl_helio', 'cl_dilep', 'cl_foram', 'cl_lacry'],
  ['cl_stentor', 'cl_foram', 'cl_coleps', 'cl_helio', 'cl_amoeba', 'a_saccorhytus'],
  ['a_saccorhytus', 'a_skara', 'a_rehbachiella', 'cl_foram'],
  ['a_skara', 'a_rehbachiella', 'a_bredocaris', 'a_agnostus', 'a_saccorhytus'],
];
export const DEEP_GIANTS = ['a_anomalocaris', 'a_amplectobelua', 'a_hurdia', 'a_peytoia', 'a_titanokorys', 'a_cambroraster', 'a_opabinia', 'a_sidneyia', 'a_waptia', 'a_pikaia', 'a_nectocaris', 'a_marrella'];
export interface Vent { x: number; y: number; r: number }
export interface Cell { x: number; y: number; vx: number; vy: number; a: number; /** Round 43: how fast you are turning (radians a second): it eases toward the turn you ask for, it never jumps. */ av?: number; /** Round 44: seconds left of the "being swallowed" warning: set while something eats you slowly (a big amoeba, a bigger rival) rather than biting. */ drain?: number; /** Round 44: where it is eating you from. */ drainA?: number; /** Round 45: seconds until the spring threads have reloaded. */ trc?: number; /** Round 45: the id of the big cell your feeding veil clings to (0: none), and where on it (relative to its heading). */ clamp?: number; clampA?: number; r: number; hp: number; max: number; got: number; breath: number; dashT: number; hurt: number; cool: number; wrap: number; spin: number; /** Round 42: the whip's beat (radians): each stroke is a push, so the cell surges and coasts about three times a second. Drawn from this. */ stroke?: number }
export type DeepEv = /* round 167 */ { k: 'syn'; key: string } | /* round 156 */ { k: 'jet'; x: number; y: number; a: number } | { k: 'zap'; x: number; y: number; tx: number; ty: number } | /* round 155 */ { k: 'wallhit'; x: number; y: number } | { k: 'lodgerpay'; n: number } | { k: 'eat'; x: number; y: number; kind: Kind; r: number; c: number } | { k: 'hurt'; x: number; y: number } | { k: 'divide'; stage: Stage; n: number } | { k: 'guest'; g: Guest } | { k: 'merge' } | { k: 'place'; place: PlaceKey } | { k: 'colony' } | { k: 'fuse' } | { k: 'burst' } | { k: 'dying'; x: number; y: number; r: number; a: number } | { k: 'tricho'; x: number; y: number; a: number } | { k: 'clamp'; x: number; y: number } | { k: 'melt'; x: number; y: number; r: number; kind: Kind } | { k: 'kill'; x: number; y: number; r: number; a?: number } | { k: 'shake'; n: number } | { k: 'steal'; x: number; y: number; mine: boolean } | { k: 'dart'; x: number; y: number; to: { x: number; y: number } } | { k: 'purple'; n: number } | { k: 'gene'; part: DeepPart; lv: number; from: Kind; n: number }
  /* round 58 */ | { k: 'nochloro'; x: number; y: number } | { k: 'chlorolost' } | { k: 'opened'; colony: boolean; cells: number } | { k: 'built'; o: Org; lv: number } | { k: 'ciliagenes' }
  /* round 59 */ | { k: 'nearmiss' } | { k: 'loose'; x: number; y: number } | { k: 'rejoin'; x: number; y: number } | { k: 'lostcell'; x: number; y: number; a: number } | { k: 'ciliagot'; whip: boolean }
  /* round 42 */ | { k: 'full'; x: number; y: number } /* round 152 */ | { k: 'prize' } /* round 148 */ | { k: 'fin'; stage: 1 | 2 | 3 } /* round 146 */ | { k: 'courting' } /* round 169: half won over */ | { k: 'flash'; x: number; y: number } | { k: 'found'; o: Org } | { k: 'digested'; id: number; kind: Kind; first: boolean } | { k: 'vacuole'; id: number; kind: Kind; first: boolean } | { k: 'loom'; x: number; y: number; r: number } | { k: 'grown'; r: number; was: number; fits: Kind[] } /* round 47 */ | { k: 'copy'; x: number; y: number } /* round 48 */ | { k: 'latch'; x: number; y: number; on: 'wound' | 'prey' | 'hunter' } | { k: 'thrown'; x: number; y: number } | { k: 'unlatch'; full: boolean } | { k: 'close'; x: number; y: number } | { k: 'giant'; x: number; y: number } | { k: 'gulped'; x: number; y: number } | { k: 'carcass'; x: number; y: number } | { k: 'shadow'; x: number; y: number; r: number; n: number; boss: boolean; behind: boolean; name?: string } | { k: 'surface'; x: number; y: number; r: number } | { k: 'pinch'; boss: boolean } | { k: 'made'; boss: boolean } | { k: 'revenge'; x: number; y: number; r: number; boss: boolean } | { k: 'torn'; x: number; y: number; a: number; r: number } | { k: 'escaped' } /* round 54 */ | { k: 'outgrow'; x: number; y: number } | { k: 'nibbled' } | { k: 'feast' } | { k: 'colshake'; n: number; first: boolean } | { k: 'scatgulp'; x: number; y: number; n: number } | { k: 'neckstuck'; x: number; y: number } | { k: 'neckbite'; x: number; y: number } | { k: 'thrash'; x: number; y: number; n: number } | { k: 'torefree'; x: number; y: number } | { k: 'vortex'; x: number; y: number; first: boolean } | { k: 'closecall'; x: number; y: number } | { k: 'dizzy'; x: number; y: number } | { k: 'bossgone'; cost: number; back: boolean } | { k: 'rematch'; x: number; y: number } | { k: 'weak'; x: number; y: number } | { k: 'trophy'; dna: number } | { k: 'lastpip'; x: number; y: number } | { k: 'pipsafe' } /* round 53 */ | { k: 'meet'; kind: Kind } | { k: 'suckheld'; x: number; y: number } | { k: 'vampup'; x: number; y: number } | { k: 'vampgrab'; x: number; y: number } | { k: 'vampdown'; x: number; y: number } | { k: 'neckwind'; x: number; y: number } | { k: 'neck'; x: number; y: number } | { k: 'sting'; x: number; y: number } /* round 52 */ | { k: 'lap' } | { k: 'lapEnd'; n: number } | { k: 'scar' };
/** Round 42 (Collins: "the biology should be something you feel while playing: the swallow, the meal bags breaking down"). In the cell a
 *  swallowed meal is not food yet: it sits in a food vacuole (a bag of your membrane) and only what has been digested feeds you and grows you.
 *  v: its food; left: food not yet digested; T: seconds to digest all of it; age: seconds since anything joined it; n: how many bits it holds. */
export interface Meal { id: number; k: Kind; v: number; left: number; T: number; age: number; n: number; fat: boolean }
/** cap: food vacuoles you can hold at once (full, food bumps off you); join: seconds in which a second swallow of the same food shares the bag;
 *  digesting a meal takes base + per * food^0.7 seconds (a bacterium about 2.2 s, a Paramecium 3 s, a big hunter's whole spill about 5 s). */
export const DIGEST = { cap: 4, join: 1, base: 1.4, per: 0.55 };
export interface DeepInput { dx: number; dy: number; dash: boolean }

const { abs, atan2, cos, floor, hypot, max, min, sin, PI } = Math, /* round 143: read live, so a run's seed (seed.ts) reaches the cell stage */ random = () => Math.random(), clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v;
/** How far around you the world is kept: a little more than the screen, so that it is full. */
/** The big hunter (Didinium): how fast it turns to face you (radians a second), and its chase speed. Tuned with a kid-like bot (round 39): see tools/didi.cjs. */
const TAU = Math.PI * 2;
/* sense: how far it notices you. Since the round 39 camera (about 150 units each side of you on screen) it is just past the screen edge, so you see it turn to you; it lunges only from within reach. */
/** Round 44 (Collins: "a cell with flagella AND cilia when generally you would have one or the other"; "there are a number of choices like
 *  this, like cell wall vs ... an enhanced cell membrane"): parts that cannot go together, each pair a real either/or of cells. A whip pushes
 *  you fast in wide arcs, cilia take you any way at once (Deep.swim). A hard shell is armour, but a walled cell cannot stretch round its prey
 *  (that is why plants and fungi absorb their food); a naked soft body flows round cells as big as itself. */
/** Round 156 (the stand-in: "some pairs work together"): the cell's pairs. Each is a rule in this file, under its key. */
export const CELL_KITS: CellKit[] = [
  { key: 'charge', name: 'Charged wall', need: [['shell'], ['zap']], does: 'The wall holds the charge: it comes back in half the time.' },
  { key: 'stroke', name: 'Jet stroke', need: [['whip'], ['jet']], does: 'The whip refills the squirt bag as it beats: a jet costs no more breath than a dash.' },
  { key: 'bait', name: 'Bait and watch', need: [['lure'], ['eyespot', 'taste']], does: 'You sense where the sugar went: the lure draws from half as far again.' },
  { key: 'garden', name: 'Lit garden', need: [['glow'], ['symb']], does: 'Your own light feeds your lodgers: they pay out even in the dark.' },
];
export const cellKitOn = (has: Set<DeepPart>, key: string) => { const k = CELL_KITS.find((q) => q.key === key)!; return k.need.every((n) => n.some((x) => has.has(x))); };
export const EITHER: DeepPart[][] = [['whip', 'cilia'], ['shell', 'pseudo'], ['darts', 'tricho', 'zap'], ['mouth', 'rays', 'veil'], ['eyespot', 'taste']];
/** The parts that cannot go with k (the rest of its group), if any. */
/** Round 147: three parts to choose from at a division: when it can, two rivals of one either/or group (so the choice costs something), and
 *  one more; at most one of them a better level of a part already taken. */
export function draftFor(d: Deep, r: () => number): DeepPart[] | null {
  const keys = INVENT[1].map((i) => i.key).filter((k) => (d.ulv[k] ?? 0) < 3 && !d.shut.has(k) /* round 151: not yet opened in the Fossil record */), fresh = keys.filter((k) => !d.ulv[k]), up = keys.filter((k) => d.ulv[k]), take = <T,>(l: T[]) => l.splice(floor(r() * l.length), 1)[0], out: DeepPart[] = [];
  const groups = EITHER.map((g) => g.filter((k) => fresh.includes(k))).filter((g) => g.length >= 2); if (groups.length) { const g = [...groups[floor(r() * groups.length)]]; out.push(take(g), take(g)); }
  const rest = [...fresh.filter((k) => !out.includes(k))]; if (up.length && out.length < d.cards) out.push(take([...up])); while (out.length < d.cards && rest.length) out.push(take(rest));
  /* round 152: a danger or rival stop: the first card is a rare gene, one the Fossil record has not opened, or any not yet had */ if (d.rare) { const all = INVENT[1].map((i) => i.key).filter((k) => !d.ulv[k] && !out.includes(k)), shut = all.filter((k) => d.shut.has(k)), q = shut.length ? shut : all; if (q.length) { const k = q[floor(r() * q.length)]; out.unshift(k); if (out.length > d.cards) out.pop(); d.rareCard = k; } d.rare = false; }
  return out.length >= 2 ? out : null;
}
export const rivals = (k: DeepPart): DeepPart[] => EITHER.find((g) => g.includes(k))?.filter((x) => x !== k) ?? [];
/** Round 45: seconds a big hunter or amoeba must have been on your screen, without a break, before it can wind up, bite or swallow. */
export const SEEN = 1;
/** Round 45: seconds the world holds still while your skin bursts. */
export const DIE = 1.5;
export const DIDI = { stalk: 760, sense: 260, reach: 190, turn: 1.255, /* round 45: 1.27 -> 1.255 when hunters had to be on screen a second before a lunge (kills had fallen to 38%) */ chase: 125, lunge: 600, wind: 0.45, strike: 0.35, rest: 0.9, cycle: 2.8, /* round 42: 0.2 to 0.34 (three chomps, not five) when the big ones got bigger: kids' kills had fallen from 56% to 36% in 3 min */ chomp: 0.34, every: 0.22 };
/** Round 47: how far a point is outside a Paramecium's body as it is drawn (an oval 1.62 r long and 0.76 r wide, along its heading),
 *  negative inside, and the way out (a unit vector, the oval's outward normal at the nearest point). The nearest point is found by a few
 *  Newton steps on the oval's angle, in the first quarter (the oval is symmetric). */
export function bodyGap(t: { x: number; y: number; a: number; r: number }, x: number, y: number): { gap: number; nx: number; ny: number } {
  const A = t.r * 1.62, B = t.r * 0.76, ca = cos(t.a), sa = sin(t.a), dx = x - t.x, dy = y - t.y, lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca, px = abs(lx), py = abs(ly);
  /* three starts (a point inside can settle on the wrong end), the nearest kept */ let th = 0, bd = 1e18;
  for (const t0 of [Math.atan2(py * A, px * B), 0.02, PI / 2 - 0.02]) { let q = t0; for (let i = 0; i < 8; i++) { const c = cos(q), s = sin(q), fx = A * c - px, fy = B * s - py, ex = -A * s, ey = B * c, f = fx * ex + fy * ey, df = ex * ex + ey * ey - fx * A * c - fy * B * s; q = max(0, min(PI / 2, q - f / (abs(df) > 1e-9 ? df : 1))); } const dd = (A * cos(q) - px) ** 2 + (B * sin(q) - py) ** 2; if (dd < bd) { bd = dd; th = q; } }
  const ex = A * cos(th), ey = B * sin(th), inside = (px / A) ** 2 + (py / B) ** 2 < 1, dist = hypot(px - ex, py - ey);
  let nx = ex / (A * A), ny = ey / (B * B); const nl = hypot(nx, ny) || 1; nx = nx / nl * (lx < 0 ? -1 : 1); ny = ny / nl * (ly < 0 ? -1 : 1);
  return { gap: inside ? -dist : dist, nx: nx * ca - ny * sa, ny: nx * sa + ny * ca };
}
/** Round 47: how far to a division the nucleus copies (see Deep.copy). */
export const COPY_AT = 0.6;
/** Open water's few hunters: at most this many big ones within reach of you; one already in sight is never taken away. */
export const OPEN = { most: 2, reach: 1100, sight: 480 };
const SPAN = 950, FOOD: Partial<Record<Kind, number>> = { base: 1, fat: 1.4, bact: 1.5, alga: 2, blue: 1.6, purple: 1.6, spiro: 2, prey: 4, rival: 3, didi: 6, amoeba: 9, cheat: 0.6, foram: 2.2, lacry: 7, helio: 5, coleps: 3, suct: 6, vamp: 9 };
/** Dec 26 2026: the suctorian (its tentacles' reach in its radii, the pull, a suck every s, how long it keeps its tentacles in after a cell tears free) and the vampire amoeba (it wakes for a cell within wake radii, rises for rise s, holds hold s, drills every s, lies open for open s). */
export const SUCT = { reach: 3.2, pull: 520, every: 0.8, shy: 4.5 }, VAMP = { wake: 1.6, rise: 0.75, hold: 4, every: 0.85, open: 6 };
/** Round 53 (Collins: "a massive lack of diversity of threats at the cell stage, it's basically only those bottle-looking things across sizes"):
 *  Lacrymaria olor, the swan ciliate, sits and shoots its long neck out at what comes near: a wind-up (it aims and its head draws back), the
 *  strike, a moment held out, and the slow pull back. Its reach is REACH of its radius. Dodge sideways during the wind-up. */
/** Round 54: the Stentor's vortex: seconds of spin-up (the warning), of pull, of rest between; how far it reaches and how hard it pulls (px/s at its mouth). */
export const VORTEX = { spin: 1.0, pull: 2.4, rest: 4.0, range: 620, force: 150, /* then it is dizzy this long */ dizzy: 3 };
/** Round 55: the rematch: back angrier, it spins up faster, pulls harder and rests less. */
export const ANGRY = { ...VORTEX, spin: 0.7, rest: 2.6, force: 195 };
/** Round 55: Coleps armour: a pack can be swallowed only once you are this much wider than them (1.67x), so outgrowing one is a jump you see. */
export const COLEPS_ARMOR = 0.6;
export const LACRY = { wind: 0.75, shoot: 0.18, hold: 0.35, back: 0.7, cool: 1.4, reach: 6.5, /* round 54: long enough to turn round after a dodge and rush it */ stuck: 2.2 };
/** Round 53: the hunter that rises at each division, a different one each time, the giant last. */
export const RISER_SKIN = ['cl_didi', 'cl_dilep', 'cl_lacry', 'cl_stentor'], RISER_NAME = ['Didinium', 'Dileptus', 'swan cells', 'Stentor'];

/** The few words on an organelle's button that say why it cannot be had yet (Deep.can's reason, shortened). Round 66: 'Swallow' was
 *  tested for 'wall' first, and 'Swallow' has 'wall' in it, so the mitochondria said 'Wall first' (they come from eating a purple bacterium). */
export const whyShort = (why: string) => /^Swallow a /.test(why) ? why.replace(/^Swallow a /, 'Eat a ') : /cell wall/.test(why) ? 'Wall first' : /^Needs (.*) first$/.test(why) ? why.replace(/^Needs (.*) first$/, '$1 first') : why;

export class Deep {
  /** Round 138: the road aimed for at the start of a cell run (cellrun AIMS), or none. */ aim: RoadKey | null = null;
  /** Round 138: what last hurt you, and each burst with its time and cause (for the cell run's record and its playtests). */ hitBy = 'other'; bursts: { t: number; by: string }[] = []; /** Round 161: a campaign's family line (src/lineage.ts), and whether the parasite was walled in and farmed (the bloomout event). */ line: import('./lineage').Lineage | null = null; farmed = false;
  /** Round 138: this run's wild organelle (src/wild.ts): offered at the first division, one per run. */ wild: WildState = newWild();
  /** Round 154: the parts events took, for good (each leaves a scar where it stood: DeepView). */ scars: DeepPart[] = [];
  /** Round 157: the cell's shape (slots.ts CELL_FORMS), chosen at a division. */ form: CellForm = 'round';
  stage: Stage = 0; div = 0; has = new Set<DeepPart>(); guests: Guest[] = []; things: Thing[] = []; vents: Vent[] = []; evs: DeepEv[] = []; time = 0; dna = 0; deaths = 0; /** Round 44 (Collins: "give the 4-year-olds a quieter first minute"): while the stage clock is under this, no big hunter or big amoeba comes for you (they swim and feed). Set by the kids' tablet entry (src/kids.ts) for a child under six; 0 for everyone else. */ calm = 0;
  /** Round 45: how far the screen reaches from your cell, each way (world units). The drawing sets it every frame; without one it is the
   *  tablet's (a Tab A7 Lite at the stage's start). A big hunter or amoeba may only hurt you once it has been on it for SEEN s (Thing.vis). */
  view: [number, number] = [373, 210];
  /** The crossing: after the last division of the cell, its way out is open. ending: seconds into the film of it. */
  open = false; ending = 0; done = false; origin: OriginKey | null = null;
  /** Played alone (jumped into from the title), the stage ends at its own end. cells: the cell stage's colony, each one room for two organelles. */
  only: Stage | null = null; cells = 1; /** How intricate each organelle on you is: 1 when fitted, up to 3. */ lvs: Partial<Record<DeepPart, number>> = {};
  /** First life: purple bacteria eaten. The last (the third) stays. */
  purples = 0;
  /** Round 42: the meals in your food vacuoles (the cell only; first life eats at once). */
  meals: Meal[] = []; fullT = 0; firsts = new Set<string>();
  /** Round 42 (Collins: "whether growing a size feels like a payoff"): each division the cell lineage is bigger, so you come out of it bigger
   *  than you went in, not back where you started. 22, 26, 30, 34, 38: by the last ones the big amoebas fit in you. */
  get base() { return this.stage ? 22 + 4 * min(this.div, 4) : 16; }
  /** Round 39, the cell: how many of each kind you have eaten, how many unlocks each has given, the level of each part you have the genes
   *  for, and the ones taken since the last division. fit: a division waits for you to fit the daughter. */
  ate: Partial<Record<Kind, number>> = {}; took: Partial<Record<Kind, number>> = {}; ulv: Partial<Record<DeepPart, number>> = {}; fresh: DeepPart[] = []; fit = false;
  lv(k: DeepPart) { return this.has.has(k) ? this.lvs[k] ?? 1 : 0; }
  up(k: DeepPart, a: number) { return 1 + a * max(0, this.lv(k) - 1); }
  me: Cell = { x: 0, y: 0, vx: 0, vy: 0, a: 0, r: 16, hp: 5, max: 5, got: 0, breath: 1, dashT: 0, hurt: 0, cool: 0, wrap: 0, spin: 0 };
  private ids = 1;
  private rand: () => number = random;
  private rnd(a: number, b: number) { return a + this.rand() * (b - a); }
  constructor(stage: Stage = 0, origin: OriginKey | null = null, seed?: number | string) { if (seed !== undefined) this.rand = rng(seed); this.origin = origin; const give = ({ rna: 'copy', vent: 'pump', pyrite: 'wall' } as Partial<Record<OriginKey, DeepPart>>)[origin ?? 'soup'];
    if (give) this.has.add(give); if (origin === 'space') this.has.add(INVENT[0][floor(this.rand() * INVENT[0].length)].key); this.enter(stage); }
  /** The origin's gift, while still in first life. */
  is(o: OriginKey) { return this.origin === o && this.stage === 0; }
  /** The divisions to make: four; past the fourth, one more each time while the colony is short of COLONY_GOAL (round 58). */
  get divs() { return this.stage ? (this.open || this.div < 4 ? 4 : this.div + 1) : 0; }
  get room() { return this.stage ? 2 * this.cells + max(0, this.olv('nucleus') - 1) : 99; }
  /** Round 58: the organelles built (the eaten ones, mitochondria and chloroplasts, are counted in guests), and the building stuff in hand. */
  /** Dec 23 2026 (Collins: "the player must NOT start with all the organelles. They start with few, and gain each organelle as they play"):
   *  a new cell has its nucleus and its ribosomes, and nothing else. The centrioles and the rest are built at divisions; the first
   *  mitochondrion is a purple bacterium swallowed and not digested (Deep.eat); each first one is a wildlife-film moment (DeepView 'org'). */
  org: Partial<Record<Org, number>> = { nucleus: 1, ribo: 1 }; mat = 0;
  /** Round 59: the stakes (LOOSE): gentle (the children's tablet: she swims back to you), when the next may be knocked loose, cells lost and taken back this run; whether cilia have grown on you yet, and whether you wore a whip. */
  gentle = false; looseAt = 0; lostCells = 0; savedCells = 0; ciliaSeen = false; private hadWhip = false;
  /** Round 59, the run's story for the end card's brag (main.ts brag): escapes by a hair (nears), and when the first chloroplast stayed (symAt, the stage's seconds).
   *  A near miss is a lunge that misses by a hair, a slip out of a vortex's mouth, or getting away on your last life; its beat (the edge pulse, the music
   *  dropping out) comes at most once in NEAR_GAP seconds, but every one is counted. */
  nears = 0; nearT = -99; symAt = -1; static NEAR_GAP = 20;
  nearMiss() { if (this.stage !== 1 || this.dying > 0 || this.ending) return; this.nears++; if (this.time - this.nearT < Deep.NEAR_GAP) return; this.nearT = this.time; this.evs.push({ k: 'nearmiss' }); }
  /** The level of an organelle: what was built, or for mitochondria and chloroplasts how many live in you (at most 3). */
  olv(o: Org) { return o === 'mito' || o === 'chloro' ? min(3, this.guests.filter((g) => g === o).length) : this.org[o] ?? 0; }
  /** Building stuff for its next level (0 at the top). */
  cost(o: Org) { const l = this.olv(o); return l >= 3 ? 0 : ORG_COST[l + 1]; }
  /** Can its next level be had now, and if not, why (in a few words). */
  can(o: Org): { ok: boolean; why: string } { const D = ORG[o], l = this.olv(o); if (l >= 3) return { ok: false, why: 'As far as it goes' };
    if (D.how === 'built' && l === 0 && !this.found.has(o)) return { ok: false, why: 'Not found yet: ' + FIND[o as keyof typeof FIND] };
    if (D.need === 'wall' && !this.has.has('shell')) return { ok: false, why: 'Needs a cell wall' };
    if (D.need && D.need !== 'wall' && this.olv(D.need) < 1) return { ok: false, why: `Needs ${ORG[D.need].one} first` };
    if (l === 0 && D.how === 'eaten') return { ok: false, why: o === 'chloro' ? 'Swallow a blue-green bacterium' : 'Swallow a purple bacterium' };
    if (this.mat < this.cost(o)) return { ok: false, why: `Needs ${this.cost(o)} building stuff` }; return { ok: true, why: '' }; }
  /** Build one organelle, or its next level (grow one more mitochondrion or chloroplast: they divide inside you). */
  build(o: Org) { if (!this.can(o).ok) return false; this.mat -= this.cost(o); if (o === 'mito' || o === 'chloro') this.guests.push(o); else this.org[o] = (this.org[o] ?? 0) + 1; const me = this.me, L = this.olv(o); if (o === 'golgi') { me.max += 1; me.hp += 1; } this.evs.push({ k: 'built', o, lv: L }); return true; }
  /** Round 58: the road into the Cambrian the cell has taken: soft (no wall), walled, or walled with chloroplasts. */
  road(): RoadKey { return this.has.has('shell') ? this.olv('chloro') ? 'garden' : 'armour' : 'hunt'; }
  /** Take back a level built at this division (the fitting screen's second tap): its building stuff comes back. */
  unbuild(o: Org) { const l = this.olv(o); if (l < 1) return; if (o === 'mito' || o === 'chloro') { const i = this.guests.lastIndexOf(o); this.guests.splice(i, 1); } else this.org[o] = l - 1; this.mat += ORG_COST[l]; if (o === 'golgi') { this.me.max -= 1; this.me.hp = min(this.me.hp, this.me.max); } }
  /** What a player who does not think about it would build: the cheapest first, in the order a cell needs them; what it built. */
  autoBuild() { const order: Org[] = ['er', 'golgi', 'centri', 'lyso', 'mito', 'nucleus', 'ribo', 'perox', 'chloro'], got: Org[] = []; if (this.ulv.cilia && this.olv('centri') < 2) order.unshift('centri');
    for (let n = 0; n < 12; n++) { const o = order.filter((q) => this.can(q).ok).sort((a, b) => this.cost(a) - this.cost(b))[0]; if (!o) break; this.build(o); got.push(o); } return got; }
  get held() { return INVENT[1].filter((i) => this.has.has(i.key)).length; }
  /** Parts of the cell you have the genes for, in the order you took them. */
  get unlocked() { return INVENT[1].map((i) => i.key).filter((k) => this.ulv[k]); }
  get need() { return Math.round((this.heat.includes('hungry') ? 1.2 : 1) * (this.heat.includes('m:broth') ? 0.8 : this.heat.includes('m:tough') ? 1.2 : 1) /* round 165: run modifiers */ * (this.richK > 1 ? 0.8 : 1) * this.needK * STAGES[this.stage].need[min(STAGES[this.stage].need.length - 1, this.div)] * (this.is('pond') ? 0.8 : 1) * (this.stage === 1 ? (this.strain === 'quick' ? 0.8 : 1) * (this.strain === 'hunter' && this.div === 0 ? 1.2 : 1) * (this.water >= 3 ? 1.25 : 1) : 1)); }
  /** Round 162: the families the cell forms now (families.ts), and how far a big hunter notices it. */
  get fams() { return this.stage === 1 ? cellFams(this.has, this.form) : new Set<string>(); }
  /** Round 167: the synergies the cell has now (families.ts SYNERGIES): an organelle inside working with a part outside. synSeen: the ones
   *  already announced this run (each is told once, with its own flash, when it first forms). */
  get syns() { return this.stage === 1 ? new Set(SYNERGIES.filter((y) => this.olv(y.org[0] as Org) >= y.org[1] && y.part.some((k) => this.has.has(k as DeepPart))).map((y) => y.key)) : new Set<string>(); }
  synSeen = new Set<string>();
  get seenK() { const f = this.fams; return (f.has('lighthouse') ? FAM.lighthouse.seen : 1) * (f.has('harpooner') ? FAM.harpooner.seen : 1) /* round 166 */; }
  get speed() { const h = this.has, m = this.guests.filter((g) => g === 'mito').length; return this.spK * (this.fams.has('urchin') ? FAM.urchin.slow : 1) /* round 162 */ * (this.fams.has('engulfer') ? FAM.engulfer.slow : 1) /* round 166 */ * (this.stage ? CELL_FORM[this.form].speed : 1) /* round 157 */ * (this.stage && h.has('gas') ? 1.1 * this.up('gas', 0.06) : 1) * (this.stage && h.has('heat') && !this.warm && this.lv('heat') < 3 ? 0.92 : 1) /* round 146 */ * (this.stage && this.strain === 'armoured' ? 0.94 : 1) * (this.lapT > 0 ? 1.3 : 1) /* round 52: on the victory lap you are big and fast */ * (this.stage ? 150 : 95) * (this.stage && h.has('shell') ? 0.86 : 1) /* round 44: a shell is heavy (forams are slow) */ * (this.stage && h.has('rays') ? 0.9 : 1) /* round 45: rays drag */ * (h.has('motor') ? 2 : 1) * (h.has('cilia') ? 0.95 * this.up('cilia', 0.08) : 1) * (h.has('whip') ? 1.75 * this.up('whip', 0.1) : 1) * (1 + 0.1 * m) * (this.guests.includes('spiro') ? 1.12 : 1) * (1 - 0.045 * (this.cells - 1)) /* round 58: 0.06 -> 0.045, now that a colony is the way to the first sex */ * (this.splitT > 0 ? 0.42 : 1) /* round 50: half split, you can barely swim */; }
  /** Your turning speed, radians a second. Round 43 (Collins: "you turn the mouse and it snaps to the new position; turning speed is one of
   *  the factors you can traditionally upgrade"): it was 4.5 bare and 9 to 11 with cilia (half a turn in a third of a second, with no
   *  easing, so the cell snapped). Now about 180 degrees a second bare (3.2), and each part that moves you raises it: cilia most (and each of
   *  their levels), a whip and a spirochete a little. Still faster than a big hunter turns (DIDI.turn 1.45), so you can get behind one; the hunter's turning went 1.45 to 1.27 with it and the wider camera, to keep a kid's kills where they were (tools/didi.cjs, 240 kid bots that see only the screen, 3 min: 51% kill one, first kill 49 s, 5.0 bites, 0.49 deaths; round 42 was 53%, 9.8, 0.27). */
  /** Round 44: the slow current over the mat, units a second at (x, y). A broad drift that turns right round about every nine minutes, and
   *  slow eddies over it (from a stream function, so the water neither piles up nor empties anywhere), each about a screen across, drifting.
   *  Up to about 35 a second where the two add: a bare cell swims 150, so you feel it push you when you stop, and food and hunters ride it too.
   *  Only in the cell stage. */
  flow(x: number, y: number): [number, number] {
    if (this.stage !== 1) return [0, 0]; const t = this.time, A = t * 0.0117 + 0.8, k1 = 560, k2 = 470, E = 20, sx = sin(x / k1 + t * 0.045), cx = cos(x / k1 + t * 0.045), sy = sin(y / k2 - t * 0.038), cy = cos(y / k2 - t * 0.038);
    /* round 145: open water's own current, strong and steady, turning slowly */ const cur = this.place === 'clear' ? 72 : 0, A2 = t * 0.02 + this.curA;
    /* round 147: at a warm seep the rising water draws in the water at its foot: near a vent the current pulls toward it */ let px = 0, py = 0; if (this.place === 'vent') for (const v of this.vents) { const dx = v.x - x, dy = v.y - y, q = hypot(dx, dy), R = v.r * 2.2; if (q < R && q > 12) { const f = 55 * (1 - q / R); px += dx / q * f; py += dy / q * f; } }
    return [cos(A) * 14 + E * sx * cy + cos(A2) * cur + px, sin(A) * 14 - E * (k2 / k1) * cx * sy + sin(A2) * cur + py];
  }
  /** Round 44: a whip or cilia, never both, and each swims its own way (see swim). With a whip you turn slowly (wide arcs, about 1.7 rad/s,
   *  a little tighter at each whip level); with cilia you face anywhere at once and swim any way without turning first. */
  get turn() { return (this.stage ? CELL_FORM[this.form].turn : 1) /* round 157 */ * (this.has.has('cilia') ? 9 : this.has.has('whip') ? 1.7 * this.up('whip', 0.12) : 3.2) * (this.guests.includes('spiro') ? 1.15 : 1) * (1 + 0.08 * this.olv('centri')) /* round 58: the cytoskeleton; Dec 23 2026: from level 1, now that a new cell has none */; }
  /** How you swim: 'whip' (fast, keeps pushing ahead while it turns, so it carves wide arcs and glides on), 'cilia' (goes the way you point at
   *  once, slower, stops short), or a bare cell (in between). */
  get swim(): 'whip' | 'cilia' | 'bare' { return this.stage === 1 && this.has.has('whip') ? 'whip' : this.stage === 1 && this.has.has('cilia') ? 'cilia' : 'bare'; }
  /** Seconds between darts. */
  get reload() { return (1.8 - 0.4 * max(0, min(1, this.lv('darts') - 1))) * (1 - 0.12 * this.olv('golgi')) /* round 58: the Golgi packs the capsules */ * (this.fams.has('harpooner') ? FAM.harpooner.reload : 1) /* round 166 */; }
  /** The biggest thing you can swallow, beside your own size. */
  /** How big a thing you can swallow, as a share of your size. Round 44 (a shell or false feet, deep.ts EITHER): false feet stretch round things a
   *  fifth bigger than you (more at level 2); a shell stiffens you, so you take only smaller things than a bare cell does. */
  get gulp() { return (this.fams.has('engulfer') ? FAM.engulfer.gulp : 0) /* round 166 */ + (this.has.has('pseudo') ? 1.2 + 0.1 * (this.lv('pseudo') > 1 ? 1 : 0) + 0.1 * (this.lv('pseudo') > 2 ? 1 : 0) /* round 58: a cup that closes (lysosomes are an organelle now) */ : this.has.has('shell') && this.stage === 1 ? 0.6 : 0.7); }
  sight() { return (this.fams.has('sentinel') ? FAM.sentinel.sight : 1) /* round 166 */ * (this.stage ? 560 : 420) * (this.has.has('eyespot') ? 1.6 * this.up('eyespot', 0.15) : 1); }
  enter(stage: Stage) {
    this.stage = stage; this.div = 0; this.copy = false; this.open = false; this.ending = 0; this.things = []; this.vents = []; const me = this.me; me.got = 0; this.meals = []; me.r = stage ? 22 : 16; me.max = me.hp = stage ? 6 : this.is('lipid') ? 6 : 4; if (this.has.has('wall') && !stage) me.hp = me.max += 2; me.wrap = 0;
    /* round 50 */ this.riser = null; this.riserDiv = -1; this.splitT = 0; if (this.fitLater) { this.fitLater = false; this.fitAt = -1; this.fit = true; }
    /* round 48 */ this.carcass = null; this.giant = null; this.inside = null; this.slowT = 0; this.nextCarcass = this.time + 20; this.nextGiant = this.time + 75;
    /* Dec 23 2026: only a cell that came through first life (three purple bacteria, the last one kept) brings a mitochondrion into the stage; a cell that starts here swallows its own */ if (stage === 1 && this.purples >= PURPLES && !this.guests.includes('mito')) this.guests.push('mito'); this.fill(true); if (stage === 1) this.lure();
  }
  /** Round 47 (Collins: "food drifting into reach, something to tap or steer toward in the first 2 seconds, a visible goal"): as the cell stage
   *  opens, a curving trail of Euglenas and bacteria lies ahead of you, drifting in. The nearest reaches your mouth by itself in about a
   *  second and a half, so the first thing a child sees is the cell eat and the goal fill; the rest lead on, a little apart, for the finger to follow. */
  lure() {
    const me = this.me, a0 = me.a, bend = this.rand() < 0.5 ? 1 : -1;
    for (let i = 0; i < 7; i++) { const d = (i ? 64 : 44 /* round 55: 50 missed the 2.5 s first meal by a hair once in 500 openings */) + i * 58, a = a0 + bend * 0.55 * sin(i * 0.62), k: Kind = i % 3 === 1 ? 'alga' : 'bact'; this.things.push({ id: this.ids++, k, x: me.x + cos(a) * d, y: me.y + sin(a) * d, vx: 0, vy: 0, a: this.rand() * 7, r: k === 'alga' ? 9 : 6, hp: 1, t: this.rand() * 5, got: 0, stuck: false, c: floor(this.rand() * 4), lure: this.time + (i === 0 ? 4 : 7 + i) }); }
    /* Dec 24 2026: a new cell has no mitochondrion (round 61), and purple bacteria are few and far off (fill: 560 px and more, and they flee), so
     * a cell could swim a minute and a half slow and without its first documentary moment; on the tablet that cost children colony cells (3 lost
     * in 12 runs against 1 with the old start). The trail now holds one purple bacterium, close (122 px: further along, a cell that turned off the trail left it behind half the time), drifting in for 20 s: the first mitochondrion comes in the first
     * minute. */ if (this.stage === 1 && !this.olv('mito')) { const d = 122, a = a0 - bend * 0.35; this.things.push({ id: this.ids++, k: 'purple', x: me.x + cos(a) * d, y: me.y + sin(a) * d, vx: 0, vy: 0, a: this.rand() * 7, r: 7, hp: 1, t: this.rand() * 5, got: 0, stuck: false, c: floor(this.rand() * 4), lure: this.time + 20 }); }
  }
  fill(all = false) {
    const me = this.me, near = (n: number, k: (t: Thing) => boolean) => this.things.filter(k).length < n, put = (k: Kind, r: number, hp = 1, far = 0) => { const a = this.rand() * 2 * PI, d = far || (all ? this.rnd(this.fillMin, SPAN) : this.rnd(560, SPAN)); this.things.push({ id: this.ids++, k, x: me.x + cos(a) * d, y: me.y + sin(a) * d, vx: 0, vy: 0, a: this.rand() * 7, r, hp, t: this.rand() * 5, got: 0, stuck: false, c: floor(this.rand() * 4) }); };
    this.things = this.things.filter((t) => t.hp > 0 && (t.mate /* round 148: the stranger that calls is kept, however far */ || hypot(t.x - me.x, t.y - me.y) < SPAN * 1.3)); this.vents = this.vents.filter((v) => hypot(v.x - me.x, v.y - me.y) < SPAN * 1.5);
    if (this.stage === 0) {
      for (let i = 0; i < 4; i++) if (near(this.is('soup') ? 120 : 80, (t) => t.k === 'base')) this.clump('base', 5, 4 + floor(this.rand() * 5), put); for (let i = 0; i < 4; i++) if (near(14, (t) => t.k === 'fat')) put('fat', 7);
      // The food that matters: always a few purple bacteria in sight, never right on top of you.
      while (near(6, (t) => t.k === 'purple')) put('purple', 9, 1, all ? this.rnd(110, 420) : this.rnd(380, 650));
      const w = min(3, floor(this.purples / 3)); if (near(2 + w, (t) => t.k === 'cheat')) put('cheat', 6); if (near(3 + w, (t) => t.k === 'rival')) put('rival', this.rnd(10, 18 + 4 * w));
      while (this.vents.length < 4) { const a = this.rand() * 7, d = all ? this.rnd(350, SPAN * 1.2) : SPAN * 1.3; this.vents.push({ x: me.x + cos(a) * d, y: me.y + sin(a) * d, r: this.rnd(150, 260) }); }
    } else {
      /* round 144: the place the cell is in scales how many of each kind live here (src/places.ts) */ const P = PLACES[this.place].mul, q = (k: Kind, n: number) => n * (P[k] ?? 1) * (HUNTERS.includes(k) ? this.dangerK * (this.heat.includes('crowd') ? 1.33 : 1) * (this.heat.includes('m:broth') ? 1.33 : this.heat.includes('m:swarm') ? 1.5 : 1) : FOODS158.includes(k) ? this.richK : 1) /* round 152: a danger or calm stop of the route map; round 158: heat, and a feeding ground */;
      for (let i = 0; i < 3; i++) if (near(q('bact', 48), (t) => t.k === 'bact')) this.clump('bact', 6, 3 + floor(this.rand() * 4), put); for (let i = 0; i < 4; i++) if (near(q('alga', 12), (t) => t.k === 'alga')) put('alga', 9);
      for (const k of ['blue', 'purple', 'spiro'] as const) if (near(q(k, 4), (t) => t.k === k)) put(k, 7);
      if (near(q('foram', 5), (t) => t.k === 'foram')) put('foram', this.rnd(8, 12), 1);
      if (this.open && near(q('kin', 3), (t) => t.k === 'kin')) { put('kin', me.r * 0.95, 1); const p = this.things[this.things.length - 1], a = this.rand() * 7, q = this.place === 'gather' ? this.rnd(650, 1000) /* round 147: the finale: your kind are across the hunters' water */ : this.rnd(260, 620); p.x = me.x + cos(a) * q; p.y = me.y + sin(a) * q; }
      if (near(q('prey', 5 + this.div), (t) => t.k === 'prey')) put('prey', this.rnd(11, 16 + 3 * this.div), 2);
      /* round 45: a few big Paramecia, far too big to swallow: harmless, they swim away; a feeding veil can cling to one; keep clear of the cell on start so one never shoves it off the opening food trail */ if (this.things.filter((t) => t.k === 'prey' && t.r > this.base * 1.4).length < q('prey', 3)) put('prey', this.base * this.rnd(1.6, 2.3), 4, all ? this.rnd(max(260, this.fillMin), SPAN) : 0);
      // Hunters, and small ones you can eat: a young Didinium or a small amoeba is food, and carries the same genes.
      /* round 42 (Collins: "whether a big hunter coming in feels scary"): a big one was 24 to 30, your size or smaller once you had eaten; now it is half again to nearly twice your size */ /* round 47: at the start of a stage none is put closer than 800 (a big one came at 1 s on Octavian's tablet) */ if (near(q('didi', 1 + floor(this.div / 2) + (this.stage === 1 && this.only === 1 ? (this.water >= 1 ? 1 : 0) + (this.water >= 3 ? 1 : 0) : 0) /* round 139: the deeper waters of a cell run are busier (one more big hunter from Busy water, another from Thin water): a careless run burst no more often in waters 1 to 3 than in the shallows */), (t) => t.k === 'didi')) put('didi', this.rand() < 0.5 ? this.rnd(13, 17) : this.base * this.rnd(1.5, 1.85), 6 + this.div * 2, all ? this.rnd(800, SPAN * 1.2) : 0);
      /* round 53: the other hunters of that water: swan cells that strike with their necks, sun cells with sticky rays, packs of armoured Coleps */
      const far0 = all ? this.rnd(800, SPAN * 1.2) : 0;
      if (near(q('lacry', 1 + floor(this.div / 2)), (t) => t.k === 'lacry')) put('lacry', this.rand() < 0.3 ? this.rnd(11, 14) : this.base * this.rnd(1.15, 1.45), 8, far0);
      if (near(q('helio', 2 + (this.div >= 2 ? 1 : 0)), (t) => t.k === 'helio')) put('helio', this.rand() < 0.35 ? this.rnd(9, 12) : this.base * this.rnd(0.85, 1.25), 6, far0);
      if (near(q('coleps', 4 + 2 * min(this.div, 2)), (t) => t.k === 'coleps')) { const n = this.things.length, rr = this.base * this.rnd(0.74, 0.86); for (let i = 0; i < 4; i++) put('coleps', rr * this.rnd(0.92, 1.08), 3, far0 || SPAN * 0.95); const a = this.things[n], q = this.things.slice(n); q.forEach((t, i) => { t.x = a.x + cos(i * 1.7) * rr * 3; t.y = a.y + sin(i * 1.7) * rr * 3; }); }
      /* Dec 26 2026: a suctorian or two on the mat, and from the first division a vampire amoeba under it */ if (near(q('suct', 1 + (this.div >= 2 ? 1 : 0)), (t) => t.k === 'suct')) put('suct', this.base * this.rnd(1.0, 1.3), 5, far0); if (this.div >= 1 && near(q('vamp', 1 + (this.div >= 3 ? 1 : 0)), (t) => t.k === 'vamp')) put('vamp', this.base * this.rnd(1.15, 1.45), 6, far0);
      if (near(q('amoeba', 3 + floor(this.div / 2)), (t) => t.k === 'amoeba')) put('amoeba', this.rand() < 0.6 ? this.rnd(13, 18) : this.rnd(46, 60), 14, all ? this.rnd(800, SPAN * 1.2) : 0);
      this.placeFill(all);
      this.dead();
    }
  }
  /** The big hunters within OPEN.reach of you, nearest first: what open water's promise of few hunters counts. */
  bigNear() { const me = this.me; return this.things.filter((t) => HUNTERS.includes(t.k) && !t.ally && t.hp > 0 && t.r > this.base * 0.8).map((t) => ({ t, d: hypot(t.x - me.x, t.y - me.y) })).filter((o) => o.d < OPEN.reach).sort((a, b) => a.d - b.d); }
  /** Round 145: the place's own things, round you: the bloom's rafts (a heap of bacteria, three suctorians sitting round it), the shallows'
   *  pools of sunlight (algae in them, sun cells at their edge), the seep's hot vents. Far behind you, they go. */
  placeFill(all: boolean) {
    const me = this.me, far = () => (all ? this.rnd(420, 1150) : SPAN * this.rnd(1.05, 1.25)), at = (q: number) => { const a = this.rand() * TAU; return [me.x + cos(a) * q, me.y + sin(a) * q]; }, add = (k: Kind, x: number, y: number, r: number, hp = 1) => this.things.push({ id: this.ids++, k, x, y, vx: 0, vy: 0, a: this.rand() * 7, r, hp, t: this.rand() * 5, got: 0, stuck: false, c: floor(this.rand() * 4) });
    this.rafts = this.rafts.filter((r) => hypot(r.x - me.x, r.y - me.y) < SPAN * 1.6 && this.things.some((t) => t.k === 'bact' && t.hp > 0 && hypot(t.x - r.x, t.y - r.y) < r.r)); this.pools = this.pools.filter((p) => hypot(p.x - me.x, p.y - me.y) < SPAN * 1.6);
    /* round 146 (the stand-in saw three Didinia and a giant amoeba round the cell in open water, "few hunters"): there, at most two hunters near you
     *  for the whole visit; the rest, out of sight, swim off */ if (this.place === 'clear') { const hs = this.bigNear(); const cut = new Set(hs.slice(OPEN.most).filter((o) => o.d > OPEN.sight || all).map((o) => o.t)); if (cut.size) this.things = this.things.filter((t) => !cut.has(t)); }
    if (this.place === 'crowd') while (this.rafts.length < 8) { const [x, y] = at(this.rafts.length === 0 && all ? this.rnd(190, 230) : all ? far() : this.rnd(450, 800)) /* the first in sight as you arrive; round 146: a thick bloom, never far to the next one */, r = this.rnd(150, 200); this.rafts.push({ x, y, r }); for (let i = 0; i < 24; i++) { const b = this.rand() * TAU, q = Math.sqrt(this.rand()) * r * 0.85; add('bact', x + cos(b) * q, y + sin(b) * q, 6); } for (let i = 0; i < 3; i++) { const b = i / 3 * TAU + this.rand(); add('suct', x + cos(b) * r * 1.08, y + sin(b) * r * 1.08, this.base * this.rnd(1.0, 1.25), 5); } }
    if (this.place === 'sun') while (this.pools.length < 5) { const [x, y] = at(this.pools.length === 0 && all ? this.rnd(40, 140) : all ? far() : this.rnd(500, 850)) /* you arrive in the light */, r = this.rnd(170, 240), a = this.rand() * TAU; this.pools.push({ x, y, r, vx: cos(a) * 9, vy: sin(a) * 9 }); for (let i = 0; i < 6; i++) { const b = this.rand() * TAU, q = Math.sqrt(this.rand()) * r * 0.8; add('alga', x + cos(b) * q, y + sin(b) * q, 9); } for (let i = 0; i < 2; i++) { const b = this.rand() * TAU; add('helio', x + cos(b) * r * 1.1, y + sin(b) * r * 1.1, this.base * this.rnd(0.85, 1.2), 6); } }
    if (this.place === 'vent') while (this.vents.length < 5) { const [x, y] = at(this.vents.length === 0 && all ? this.rnd(60, 110) /* round 147: right beside you as you arrive, whole in the frame */ : all ? far() : this.rnd(600, 900)) /* the first in sight as you arrive */; this.vents.push({ x, y, r: this.rnd(140, 210) }); }
  }

  /** Round 48: the carcass now in reach (one at a time), when the next comes, the giant passing, when the next comes. */
  carcass: Carcass | null = null; nextCarcass = 20; giant: Giant | null = null; nextGiant = 75;
  /** Round 48 (Collins: "slow motion when you nearly die is good"): seconds of slow motion left (real seconds), and when the next may come. */
  slowT = 0; slowCool = 0;
  /** Round 48: inside something, feeding from within: a wound of the carcass (i) or a Paramecium entered by its mouth (id; t of T seconds). */
  inside: { k: 'wound'; i: number } | { k: 'prey'; id: number; t: number; T: number; r0: number } | null = null; latchT = 0; outT = 0;
  /** The camera's zoom asked for by what is happening: pulled far back while a giant passes, in close in slow motion. */
  /** Round 51: one or two at once (the third division), the giant at the last. */
  risers: Riser[] = []; get riser(): Riser | null { return this.risers[0] ?? null; } set riser(r: Riser | null) { this.risers = r ? [r] : []; }
  riserDiv = -1; /** Round 50: the split under threat: seconds left of a slow, vulnerable division. */ splitT = 0;
  get zoom() { /* round 52: pulled out over the victory lap */ if (this.lapT > 0) return this.slowT > 0 ? 1 : 0.85 /* the camera already backs off as you grow; a little more, so you still see yourself swell */; if (this.bigT > 0) return 0.7 /* round 55: you outgrew a pack: the camera pulls back so you see how big you are now */; const g = this.giant; if (g && hypot(g.x - this.me.x, g.y - this.me.y) < g.L * 0.5 + 2300) return 0.42; return this.slowT > 0 ? 1.2 : 1; }
  woundAt(c: Carcass, w: Wound) { const ca = cos(c.a), sa = sin(c.a), lx = w.u * c.L, ly = w.v * c.L; return { x: c.x + lx * ca - ly * sa, y: c.y + lx * sa + ly * ca }; }
  /** A Paramecium's mouth, in the water; depth: how far in from its edge (0 at the edge, 1 at its middle). */
  /** Dec 26 2026 (Collins: "the thing you can try to get inside and eat never works, it needs to essentially latch when you hit the right location, and there
   *  should be more things like this ... especially on predator species where you get that high risk high reward"): what can be got inside. A Paramecium by
   *  its mouth (its oral groove); a big hunter (a Didinium or its kin, an amoeba) from behind, at the soft end away from its mouth, and it fights to throw you out. */
  canEnter(t: Thing) { const me = this.me; if (t.hp <= 0 || t.boss || t.ally || t.r <= me.r * this.gulp) return false; return t.k === 'prey' ? t.r < me.r * 3.6 : (t.k === 'didi' || t.k === 'amoeba') && t.r < me.r * 4.2; }
  /** The way in: the mouth of a Paramecium, the rear of a hunter (depth: how far in, 0 at the skin). */
  wayIn(t: Thing, depth = 0) { if (t.k === 'prey') return this.mouthOf(t, depth); const d = t.r * (0.95 - 0.5 * depth); return { x: t.x - cos(t.a) * d, y: t.y - sin(t.a) * d }; }
  mouthOf(t: Thing, depth = 0) { const lx = MOUTH.u * t.r, ly = MOUTH.v * t.r * (1 - depth), ca = cos(t.a), sa = sin(t.a); return { x: t.x + lx * ca - ly * sa, y: t.y + lx * sa + ly * ca }; }
  /** A near miss: the world slows for a moment (no more often than every 5 s). */
  /** Round 50 (the Spore payoff: the thing that scared you becomes your food), rebuilt in round 51. Partway into each of the four divisions
   *  hunters come up from the layer below, a different threat each time: one from ahead, a bigger one from behind you, two from both sides, and
   *  at the last division the giant, rising under you. First only its shadow (its own shape) passes under you, then it surfaces close, facing
   *  you, and hunts. If it is on you when you are full, the split is slow (splitT: 1.8 s, the giant 2.4 s) and you can barely swim. Its mouth
   *  on you then tears your other half away with the food you stored (the split fails; it goes back down full). Make it through and there are
   *  two of you: your daughter turns on it with you, and outnumbered it runs, the same size it was. Chase it and bite it from behind, both of
   *  you, until it dies: then it is your meal. Nothing shrinks; the reversal is the two of you. */
  rise(dt: number) {
    const me = this.me; if (this.stage !== 1 || this.ending || this.dying > 0) return;
    const lead = this.risers[0];
    if (this.splitT > 0) { this.splitT -= dt; if (this.splitT <= 0) { this.splitT = 0; if (me.hp > 0) { const boss = !!lead?.boss; this.divide(true); this.evs.push({ k: 'made', boss }); this.slowCool = 0; this.close(boss ? 1.6 : 1.1); this.twin(); } } }
    if (!this.risers.length && this.riserDiv !== this.div && this.div < 4 && (this.place !== 'clear' || this.elite) /* round 146: open water's promise is few hunters: no hunter rises from below there */ && me.got >= this.need * 0.3 && this.time >= this.calm && !this.inside && !this.giant) {
      const i = this.div; this.riserDiv = i; const boss = i >= 3 || this.elite /* round 152: a rival stop: the Stentor, early */, size = (this.elite ? 3.6 : [1.85, 2.1, 1.8, 3.6][i]) * this.base /* you are 1.2 to 1.6 times your base while you feed toward a split */;
      /* each division a different threat: ahead of you; behind you; one each side; the giant right under you */
      const angs = i === 0 ? [me.a + this.rnd(-0.5, 0.5)] : i === 1 ? [me.a + PI + this.rnd(-0.4, 0.4)] : i === 2 ? [me.a + PI / 2, me.a - PI / 2] : [me.a + this.rnd(-0.3, 0.3)], far = boss ? 420 : 620;
      for (const a of angs) { const x = me.x + cos(a) * far, y = me.y + sin(a) * far; this.risers.push({ x, y, a: atan2(me.y - y, me.x - x), r: size, t: 0, id: -1, phase: 'below', boss, side: angs.length > 1 ? a : undefined, skin: RISER_SKIN[this.elite ? 3 : i], angry: (boss && this.water >= 2) || this.elite }); }
      this.evs.push({ k: 'shadow', x: this.risers[0].x, y: this.risers[0].y, r: size, n: angs.length, boss, behind: i === 1, name: RISER_NAME[i] });
    }
    /* round 55: the rematch: 30 s after it got away the Stentor rises again under you, angrier */ if (this.rematchAt > 0 && this.time >= this.rematchAt && !this.risers.length && !this.trophy && this.lapT <= 0 && this.stage === 1) { this.rematchAt = -1; this.rematched = true; const a = me.a + this.rnd(-0.3, 0.3), x = me.x + cos(a) * 420, y = me.y + sin(a) * 420; this.risers.push({ x, y, a: atan2(me.y - y, me.x - x), r: 3.6 * this.base, t: 0, id: -1, phase: 'below', boss: true, skin: 'cl_stentor', angry: true }); this.evs.push({ k: 'rematch', x, y }); }
    for (const R of this.risers) {
      R.t += dt;
      if (R.phase === 'below' && R.side !== undefined) { /* round 52: the pair close in on you from opposite sides together, and come up on them, mouths toward you: you have to pick which one to dodge */ const q = 620 - 370 * min(1, R.t / 2.4); R.x = me.x + cos(R.side) * q; R.y = me.y + sin(R.side) * q; R.a = R.side + PI; if (R.t > 2.4) R.id = -2; }
      if (R.phase === 'below') { if (R.side === undefined) { const want = atan2(me.y - R.y, me.x - R.x), da = ((want - R.a) % TAU + TAU * 1.5) % TAU - PI; R.a += max(-2.4 * dt, min(2.4 * dt, da)); R.x += cos(R.a) * 260 * dt; R.y += sin(R.a) * 260 * dt; /* it homes in and passes right under you */
        if (hypot(R.x - me.x, R.y - me.y) < 120 && R.id === -1) R.id = -2; }
        if ((R.id === -2 && R.t > 2.4) || R.t > 5) { /* it surfaces close, facing you, its mouth toward you */ const a = atan2(R.y - me.y, R.x - me.x) || 0, q = R.boss ? 330 : 250, x = me.x + cos(a) * q, y = me.y + sin(a) * q, id = this.ids++;
          this.things.push({ id, k: 'didi', x, y, vx: 0, vy: 0, a: a + PI, r: R.r, hp: 6 + this.div * 2, t: 0, got: 0, stuck: false, c: 0, vis: SEEN, ons: 1, loom: true, riser: true, boss: R.boss, skin: R.skin, angry: R.angry } as Thing);
          R.phase = 'up'; R.id = id; R.t = 0; this.evs.push({ k: 'surface', x, y, r: R.r }); }
        continue; }
      const t = this.things.find((q) => q.id === R.id && q.hp > 0); if (!t) { R.id = -9; continue; }
      R.x = t.x; R.y = t.y; R.a = t.a;
      if (R.phase === 'up' && this.div > this.riserDiv) { /* round 54: the giant does not run when you split: it is the boss, and it fights on (its vortex, its lunges) while you and your daughter go for its foot */ if (R.boss) { R.phase = 'fight'; R.t = 0; t.fight = true; } else { R.phase = 'spent'; R.t = 0; t.spent = true; } }
      /* round 54: a fight not won in 75 s: the giant sinks back down (no trophy), so a child is never stuck */ if (R.phase === 'fight' && (R.ft = (R.ft ?? 0) + dt) > 75 && t.sated === undefined) { t.sated = 0; t.fight = false;
        /* round 55: losing costs: it tears off DNA as it goes, and comes back angrier once; the second time it is gone for good */ if (!this.rematched) { const cost = Math.min(15, Math.floor(this.dna)); this.dna -= cost; this.rematchAt = this.time + 30; this.evs.push({ k: 'bossgone', cost, back: true }); } else this.evs.push({ k: 'bossgone', cost: 0, back: false }); }
      if (t.sated !== undefined && t.sated > 3) { t.hp = 0; R.id = -9; }
      else if (R.phase === 'spent' && hypot(t.x - me.x, t.y - me.y) > 1500) { t.hp = 0; R.id = -9; this.evs.push({ k: 'escaped' }); }
    }
    this.risers = this.risers.filter((R) => R.id !== -9);
    /* the question waits until the payoff has played (2.5 s) */ /* round 59: a long hunt no longer swallows a division screen (the pilot played a whole division without one): after 15 s it opens anyway, unless a boss is being fought */ if (this.fitLater && this.rematchAt < 0 && ((!this.risers.length && this.lapT <= 0) || (this.time - this.fitSince > 15 && !this.risers.some((R) => R.boss)))) { if (this.fitAt < 0) this.fitAt = this.time + 2.5; else if (this.time >= this.fitAt) { this.fitLater = false; this.fitAt = -1; this.fit = true; } }
  }
  /** Round 51: the split you made under it: your daughter stays and turns on it with you. */
  twin() { const me = this.me; if (!this.risers.some((R) => R.phase !== 'below')) return; const a = me.a + PI / 2, q = me.r * 2.1, scar = this.scarNext; this.scarNext = false;
    this.things.push({ id: this.ids++, k: 'kin', x: me.x + cos(a) * q, y: me.y + sin(a) * q, vx: 0, vy: 0, a: me.a, r: me.r * 0.95, hp: 1, t: 0, got: 0, stuck: false, c: 0, ally: true, scar } as Thing); if (scar) this.evs.push({ k: 'scar' }); }
  /** Round 53: the first time each new hunter comes near and in sight, the narrator names it. */
  /** Round 54: the turn-arounds. colOutT: when a pack was last outgrown; scatN: how many of it you have gulped; pipT/harmT: down to your last life, and the last hurt; trophy: the Stentor brought down. */
  colOutT = -99; scatN = 0; pipT = 0; harmT = -99; trophy = false; static TROPHY = 40;
  /** Round 55: when the Stentor that got away comes back (-1: not coming), whether it already has, and the seconds left of the camera pull-back after you outgrow a pack. */
  rematchAt = -1; rematched = false; bigT = 0; /** Round 56: the cell this run started as, and how deep the water is (src/cellrun.ts); lost: burst in the deepest water */ strain = 'plain'; water = 0; lost = false; nibW: number[] = []; nibCool = 0; colShook = false;
  /** Round 54: the Stentor, the last division's giant: it spins its crown up (the warning), then sucks the water toward its mouth; caught in it you are bitten and flung,
   *  slipping out at the edge of its mouth is a close call in slow motion. Its weak spot is its foot, at the back. */
  vortex(t: Thing, dt: number) { const me = this.me, V = t.angry ? ANGRY : VORTEX; if (t.vt === undefined) { t.vt = 3; this.evs.push({ k: 'vortex', x: t.x, y: t.y, first: true }); }
    t.vt -= dt; const mx = t.x + cos(t.a) * t.r * 1.47, my = t.y + sin(t.a) * t.r * 1.47, md = hypot(me.x - mx, me.y - my) || 1;
    if (t.vt <= 0 && t.suck === undefined) { t.suck = 0; t.nearM = 1e9; this.evs.push({ k: 'vortex', x: mx, y: my, first: false }); }
    if (t.suck !== undefined) { t.suck += dt; t.stun = max(t.stun ?? 0, 0.05); /* it holds still while it feeds */
      if (t.suck > V.spin && t.suck < V.spin + V.pull && md < V.range && !this.inside) { const f = V.force * (1 - md / V.range); me.x += (mx - me.x) / md * f * dt; me.y += (my - me.y) / md * f * dt; t.nearM = min(t.nearM ?? 1e9, md - me.r);
        if (md < me.r + t.r * 0.4 && me.hurt <= 0) { this.harm(1, mx, my, true); me.vx += (me.x - mx) / md * 520; me.vy += (me.y - my) / md * 520; me.x += (me.x - mx) / md * t.r * 0.6; me.y += (me.y - my) / md * t.r * 0.6; t.nearM = 1e9; t.suck = V.spin + V.pull; } }
      if (t.suck >= V.spin + V.pull) { if ((t.nearM ?? 1e9) < t.r * 0.75 && me.hp > 0) { this.slowCool = 0; this.close(1.1); this.evs.push({ k: 'closecall', x: me.x, y: me.y }); this.nearMiss(); } t.suck = undefined; t.vt = V.rest; /* the recovery: dizzy after feeding, it cannot turn: your window to reach its foot */ t.stun = max(t.stun ?? 0, V.dizzy); this.evs.push({ k: 'dizzy', x: t.x, y: t.y }); } } }
  met = new Set<Kind>(); meet(t: Thing, d: number) { if (d < 560 && t.r > this.me.r * this.gulp && !this.met.has(t.k)) { this.met.add(t.k); this.evs.push({ k: 'meet', kind: t.k }); } }
  /** Round 52: a daughter lost to a hunter is remembered: the next one made carries a scar where it was torn. */
  scar = false; scarNext = false;
  /** Round 52: after the giant, the turn: you swell to full size, the camera pulls out, and for a while everything that hunted you runs and you eat it. Seconds left. */
  lapT = 0; lapped = false; lapAte = 0;
  lap(dt: number) { if (this.lapT <= 0) return; const me = this.me; this.lapT = max(0, this.lapT - dt);
    for (const t of this.things) if (t.k === 'didi' && t.hp > 0 && !t.lapper) { t.spent = true; t.lapper = true; t.stun = 0; t.sated = undefined; }
    if (this.lapT <= 0) { for (const t of this.things) if (t.lapper && t.hp > 0) t.hp = 0; this.evs.push({ k: 'lapEnd', n: this.lapAte }); } }
  startLap() { const me = this.me; this.lapT = 18; this.lapped = true; this.lapAte = 0; this.evs.push({ k: 'lap' });
    for (let i = 0; i < 10; i++) { const a = me.a + i * TAU / 10 + this.rnd(-0.25, 0.25), q = this.rnd(220, 460), x = me.x + cos(a) * q, y = me.y + sin(a) * q;
      this.things.push({ id: this.ids++, k: 'didi', x, y, vx: 0, vy: 0, a, r: this.base * this.rnd(0.9, 1.4), hp: 6, t: 0, got: 0, stuck: false, c: 0, vis: SEEN, ons: 1, loom: true, spent: true, lapper: true } as Thing); } }
  /** Round 51: its mouth on you mid-split: it tears your other half away and the food you stored, and goes back down full. */
  torn(t: Thing) { const me = this.me; this.splitT = 0; this.scar = true; me.got = min(me.got, this.need * 0.4); this.copy = false; t.sated = 0; t.stun = 0.35;
    this.evs.push({ k: 'torn', x: me.x, y: me.y, a: atan2(t.y - me.y, t.x - me.x), r: me.r }); this.slowCool = 0; this.close(1.2); }
  /** A bite on a big hunter's back: yours, or your daughter's. */
  bite(t: Thing, ally: boolean) { const h = this.has, me = this.me; if (!ally && this.inside?.k === 'prey' && this.inside.id === t.id) return; /* Dec 26 2026: inside it, the cell dissolves it (deep.ts within), it does not also bite its back */ t.bit = (t.bit ?? 0) + DIDI.chomp * (ally ? 0.8 : (1 + (h.has('pseudo') ? 0.35 : 0) + (h.has('mouth') ? 0.25 : 0)) * (me.r >= t.r ? 1.4 : 1)) * (t.boss ? 0.07 : 1) /* round 54: the boss takes a real fight, about two of its vortex rounds (0.45 when it ran from you) */; t.ow = 0; t.stun = 0.28;
    this.evs.push({ k: 'steal', x: t.x, y: t.y, mine: !ally }); if (t.bit >= 1) this.kill(t); }
  close(len = 0.9) { if (this.time < this.slowCool || this.dying > 0 || this.ending) return; this.slowT = len; this.slowCool = this.time + 5; this.evs.push({ k: 'close', x: this.me.x, y: this.me.y }); }
  /** The carcass: one comes into reach some way off, its scavengers kept on it, two big hunters on patrol round it; gone once far behind you or eaten out. */
  dead() {
    const me = this.me; let c = this.carcass;
    if (c && (hypot(c.x - me.x, c.y - me.y) > 3400 || c.wounds.every((w) => w.food <= 0))) { if (this.inside?.k === 'wound') return; this.carcass = c = null; this.nextCarcass = this.time + 40; }
    if (!c && this.time >= this.nextCarcass && !this.open) { const a = this.rand() * TAU, q = this.rnd(1150, 1500), L = this.rnd(680, 860), per = this.need * 0.5;
      c = this.carcass = { id: this.ids++, x: me.x + cos(a) * q, y: me.y + sin(a) * q, a: this.rand() * TAU, L, art: CARCASS_ART[floor(this.rand() * CARCASS_ART.length)], wounds: [-0.27, 0.0, 0.25].map((u) => ({ u: u + this.rnd(-0.04, 0.04), v: this.rnd(-0.06, 0.06), food: per, max: per })) };
      this.evs.push({ k: 'carcass', x: c.x, y: c.y }); }
    if (!c || hypot(c.x - me.x, c.y - me.y) > 2600) return;
    const left = c.wounds.reduce((n, w) => n + w.food, 0) / c.wounds.reduce((n, w) => n + w.max, 0), ca = cos(c.a), sa = sin(c.a);
    const at = (k: Kind, r: number, hp = 1, edge = false) => { const u = edge ? this.rnd(-0.6, 0.6) * c!.L : this.rnd(-0.42, 0.42) * c!.L, v = edge ? (this.rand() < 0.5 ? -1 : 1) * this.rnd(0.3, 0.45) * c!.L : this.rnd(-0.14, 0.14) * c!.L, x = c!.x + u * ca - v * sa, y = c!.y + u * sa + v * ca; if (hypot(x - me.x, y - me.y) < 420) return; /* Jan 1 2027: a guard came after the cull above and could land inside your sight, where the cull takes nothing: a third big hunter in open water. There a guard counts toward the two like any other */ if (edge && this.place === 'clear' && hypot(x - me.x, y - me.y) < OPEN.reach && this.bigNear().length >= OPEN.most) return; this.things.push({ id: this.ids++, k, x, y, vx: 0, vy: 0, a: this.rand() * 7, r, hp, t: this.rand() * 5, got: 0, stuck: false, c: floor(this.rand() * 4), home: c!.id }); };
    const on = (k: Kind, big?: boolean) => this.things.filter((t) => t.home === c!.id && t.k === k && t.hp > 0 && (big === undefined || (t.r > 20) === big)).length;
    for (let i = 0; i < 4; i++) { if (on('bact') < 34 * left) at('bact', 6); if (on('fat') < 12 * left) at('fat', 4.5); }
    /* the scavengers: small cells come for the feast (each is food for you too, with its genes) */ if (on('prey', false) < 5 * left + 1) at('prey', this.rnd(11, 15), 2); if (on('amoeba') < 3) at('amoeba', this.rnd(13, 17), 14); if (on('didi', false) < 3) at('didi', this.rnd(13, 16), 6);
    /* the guards: two big hunters work the feast */ if (on('didi', true) < 2) at('didi', this.base * this.rnd(1.55, 1.85), 6 + this.div * 2, true);
  }
  /** Latching on: hold still in the right place (a carcass's wound, a Paramecium's mouth) and you sink in; then you feed from within. */
  latch(dt: number, inp: DeepInput, want: number) {
    const me = this.me, c = this.carcass; if (this.inside) { this.within(dt, inp, want); return; } if (this.stage !== 1 || me.clamp || this.dying > 0) return;
    let hx = 0, hy = 0, wi = -1, prey: Thing | null = null;
    if (c) for (let i = 0; i < c.wounds.length; i++) { const w = c.wounds[i]; if (w.food <= 0) continue; const p = this.woundAt(c, w); if (hypot(p.x - me.x, p.y - me.y) < me.r * 0.8 + 18) { hx = p.x; hy = p.y; wi = i; break; } }
    if (wi < 0) for (const t of this.things) if (this.canEnter(t)) { const p = this.wayIn(t); if (hypot(p.x - me.x, p.y - me.y) < me.r * 1.15 + 16) { hx = p.x; hy = p.y; prey = t; break; } }
    /* Dec 26 2026: touching the way in is enough (it was: nearly still for 0.4 s at a mouth that swims away, and it never caught) */
    if (wi < 0 && !prey) { this.latchT = 0; return; }
    this.latchT += dt; if (this.latchT < 0.08) return; this.latchT = 0; this.outT = 0;
    const hunter = !!prey && prey.k !== 'prey'; if (hunter) { prey!.stun = max(prey!.stun ?? 0, 0.4); }
    this.inside = prey ? { k: 'prey', id: prey.id, t: 0, T: (hunter ? 3 : 2.6) + (hunter ? 1.2 : 1.3) * prey.r / me.r, r0: prey.r } : { k: 'wound', i: wi }; this.evs.push({ k: 'latch', x: hx, y: hy, on: hunter ? 'hunter' : prey ? 'prey' : 'wound' });
  }
  /** Inside: you feed straight from what you are in (no food vacuole: you are inside the food). A wound feeds you fast until it is empty;
   *  a Paramecium thrashes, carrying you, while you dissolve it from within, then it is yours whole, and its genes. You leave by swimming
   *  one way a third of a second, or a dash; a bite throws you out. While you are in a wound, a big hunter only notices you close by. */
  within(dt: number, inp: DeepInput, want: number) {
    const me = this.me, I = this.inside!; let x = me.x, y = me.y, gone = false, full = false;
    if (I.k === 'wound') { const c = this.carcass, w = c?.wounds[I.i]; if (!c || !w || w.food <= 0) { gone = true; full = true; } else { const p = this.woundAt(c, w); x = p.x; y = p.y; const q = min(w.food, this.need * 0.16 * dt); w.food -= q; this.feed(q * 1.2, true); this.dna += q * 0.25; } }
    else { const t = this.things.find((q) => q.id === I.id && q.hp > 0); if (!t) gone = true; else { I.t += dt; t.dig = I.t / I.T; t.r = I.r0 * (1 - 0.35 * t.dig); /* it thrashes, carrying you */ t.a += sin(this.time * 6.3 + t.id) * dt * 3.2; t.vx += cos(t.a) * 420 * dt; t.vy += sin(t.a) * 420 * dt; const p = this.wayIn(t, 0.9); x = p.x; y = p.y;
        /* a hunter fights it: it whips round and, about once in five seconds, throws you out beside its mouth (the risk; the reward is a whole hunter, and its genes) */
        if (t.k !== 'prey') { t.a += sin(this.time * 9 + t.id) * dt * 4; if (I.t > 0.6 && this.rand() < dt * 0.2) { this.inside = null; const a = t.a + (this.rand() < 0.5 ? 1 : -1) * 1.2; me.x = t.x + cos(a) * (t.r + me.r); me.y = t.y + sin(a) * (t.r + me.r); me.vx = cos(a) * 260; me.vy = sin(a) * 260; t.stun = 0; this.evs.push({ k: 'thrown', x: me.x, y: me.y }); this.evs.push({ k: 'unlatch', full: false }); return; } }
        if (I.t >= I.T) { this.inside = null; me.x = t.x; me.y = t.y; this.melt(t); this.evs.push({ k: 'unlatch', full: true }); return; } } }
    if (gone) { this.inside = null; this.evs.push({ k: 'unlatch', full }); return; }
    me.x += (x - me.x) * min(1, dt * 8); me.y += (y - me.y) * min(1, dt * 8); me.vx = me.vy = 0;
    this.outT = want > 0.6 ? this.outT + dt : 0; if (this.outT > 0.3 || inp.dash || me.hurt > 0.5) { const t = I.k === 'prey' ? this.things.find((q) => q.id === I.id) : undefined; this.inside = null; let a = want > 0.05 ? atan2(inp.dy, inp.dx) : me.a;
      if (t) { const m = this.mouthOf(t), g = bodyGap(t, m.x, m.y); me.x = m.x + g.nx * me.r * 1.05; me.y = m.y + g.ny * me.r * 1.05; if (cos(a - atan2(g.ny, g.nx)) < 0) a = atan2(g.ny, g.nx); } else { me.x += cos(a) * me.r * 0.8; me.y += sin(a) * me.r * 0.8; }
      me.vx = cos(a) * 280; me.vy = sin(a) * 280; this.evs.push({ k: 'unlatch', full: false }); }
  }
  /** The giant: every two minutes or so, from 75 s on; it crosses close by along a straight line. Its mouth draws in the water about it:
   *  what reaches the mouth is gone, you included (a heavy blow, flung aside). Behind it, the mat it churned up: food. */
  pass(dt: number) {
    const me = this.me; if (this.stage !== 1 || this.ending || this.open) return;
    if (!this.giant && this.time >= this.nextGiant && !this.inside) { const a = this.rand() * TAU, side = this.rand() < 0.5 ? -1 : 1, off = side * this.rnd(160, 320), L = 3000, back = L * 0.5 + 2000; this.giant = { x: me.x - cos(a) * back - sin(a) * off, y: me.y - sin(a) * back + cos(a) * off, a, L, art: GIANT_ART[floor(this.rand() * GIANT_ART.length)], t: 0, sp: 540, side }; this.evs.push({ k: 'giant', x: this.giant.x, y: this.giant.y }); }
    const g = this.giant; if (!g) return; g.t += dt; g.x += cos(g.a) * g.sp * dt; g.y += sin(g.a) * g.sp * dt;
    if (g.t * g.sp > g.L + 4200) { this.giant = null; this.nextGiant = this.time + this.rnd(110, 170); return; }
    const hx = g.x + cos(g.a) * g.L * 0.44, hy = g.y + sin(g.a) * g.L * 0.44, R = 560;
    const pull = (o: { x: number; y: number }, f0: number) => { const x = hx - o.x, y = hy - o.y, q = hypot(x, y) || 1; if (q < R) { const f = f0 * (1 - q / R) ** 1.3 * dt; o.x += x / q * f; o.y += y / q * f; } return q; };
    for (const t of this.things) if (!t.stuck && pull(t, 300) < 70) t.hp = 0;
    if (!this.inside && this.dying <= 0 && pull(me, 280) < 60 + me.r && me.hurt <= 0) { this.harm(this.calm > 0 ? 1 : 3, hx, hy, true); const p = g.a + g.side * PI / 2; me.vx += cos(p) * 520; me.vy += sin(p) * 520; this.evs.push({ k: 'gulped', x: hx, y: hy }); this.close(); }
    if (floor(g.t * 5) !== floor((g.t - dt) * 5)) { const bx = g.x - cos(g.a) * g.L * 0.4, by = g.y - sin(g.a) * g.L * 0.4; if (hypot(bx - me.x, by - me.y) < 1000) for (let i = 0; i < 3; i++) this.things.push({ id: this.ids++, k: i ? 'fat' : 'base', x: bx + this.rnd(-220, 220), y: by + this.rnd(-220, 220), vx: this.rnd(-30, 30), vy: this.rnd(-30, 30), a: 0, r: 4.5, hp: 1, t: 0, got: 0, stuck: false, c: floor(this.rand() * 4) }); }
  }
  /** Round 45: seconds left of your burst, the world holding still; 0 while you live. */
  dying = 0;
  /** Dec 26 2026 (Collins: "once you reach the cell stage you start with some in a lot of your organelles ... you need to unlock any that are not just innate to any
   *  cell at that stage, and finding them, unlocking them would do a lot to help learn about them"): the nucleus and ribosomes are innate; every organelle the cell
   *  builds is FOUND first, in the water, the first time the cell lives through what it is for (FIND), and only then can it be grown at a division. */
  found = new Set<Org>(['nucleus', 'ribo']); private fatN = 0;
  step(dt: number, inp: DeepInput) { const n0 = this.evs.length; this.step0(dt, inp); if (this.stage === 1) for (let i = n0; i < this.evs.length; i++) this.discover(this.evs[i]); }
  private discover(e: DeepEv) {
    const got = (o: Org) => { if (this.found.has(o)) return; this.found.add(o); this.evs.push({ k: 'found', o }); };
    if (e.k === 'hurt' || e.k === 'sting') got('er');
    else if (e.k === 'eat' && e.kind === 'fat' && ++this.fatN >= 3) got('perox');
    if ((e.k === 'eat' || e.k === 'melt') && e.kind === 'prey') got('centri');
    if (e.k === 'full') got('golgi');
    if (e.k === 'melt') got('lyso');
    if (e.k === 'suckheld' || e.k === 'vampgrab') got('cv');
  }
  /** Dec 26 2026: what a sucker or a drill takes, after the contractile vacuole pumps the leak out. */
  leak() { return 1 - [0, 0.2, 0.33, 0.5][this.olv('cv')]; }
  private step0(dt: number, inp: DeepInput) {
    if (this.dying > 0) { this.dying -= dt; if (this.dying <= 0) { this.dying = 0; this.respawn(); } return; }
    if (this.fit || this.done) return; /* round 48: slow motion: a quarter speed, easing back over its last quarter second */ if (this.slowT > 0) { this.slowT = max(0, this.slowT - dt); dt *= this.slowT > 0.25 ? 0.25 : 0.25 + 3 * (0.25 - this.slowT); } this.time += dt; const me = this.me, h = this.has;
    if (this.ending > 0) { this.ending += dt; me.vx *= 0.95; me.vy *= 0.95; if (this.ending > 5.5) { if (this.stage === 0 && this.only !== 0) { this.enter(1); this.evs.push({ k: 'divide', stage: 1, n: 0 }); } else this.done = true; } return; }
    /* round 138 */ if (this.stage === 1) wildTick(this, dt);
    // You.
    const want = hypot(inp.dx, inp.dy); let off = 0; if (want > 0.05) { const t = atan2(inp.dy, inp.dx); let d = t - me.a; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; off = abs(d); /* round 43: steer toward the heading you want, easing in near it, at most your turning speed, and the turn itself winds up and down over about a tenth of a second */ const tg = clamp(d * 5, -this.turn, this.turn); me.av = (me.av ?? 0) + (tg - (me.av ?? 0)) * min(1, dt * 10); } else me.av = (me.av ?? 0) * max(0, 1 - dt * 10); me.a += (me.av ?? 0) * dt;
    const jet = this.stage === 1 && h.has('jet') ? this.lv('jet') : 0, sq = (jet && jet < 3 && !cellKitOn(h, 'stroke') ? 0.47 : 0.35) * (this.fams.has('rocket') ? FAM.rocket.puff : 1) * (this.fams.has('sentinel') ? FAM.sentinel.puff : 1) /* round 166: the sentinel; round 156: the squirt vacuole costs more breath, but for two bags; round 162: the rocket, a third more */; if (inp.dash && me.breath >= sq && me.dashT <= 0 && this.splitT <= 0) { me.dashT = (h.has('pili') ? 0.45 : 0.3) * (this.fams.has('rocket') ? FAM.rocket.dash : 1) /* round 162 */ * (jet ? 1.5 + 0.2 * (jet - 1) : 1) * (this.stage ? CELL_FORM[this.form].dash : 1); me.breath -= sq; if (jet) this.evs.push({ k: 'jet', x: me.x, y: me.y, a: me.a }); /* round 138 */ if (this.stage === 1) wildDash(this); const shaken = this.things.filter((t) => t.stuck); for (const t of shaken) { t.stuck = false; t.hp = 0; this.addLetters(t.x, t.y, 2); } if (shaken.length) this.evs.push({ k: 'shake', n: shaken.length });
      /* round 55: a dash flings off every Coleps on you, and they need a moment to come back */ const col = this.things.filter((t) => t.k === 'coleps' && t.hp > 0 && !t.scat && hypot(t.x - me.x, t.y - me.y) < me.r + t.r + 26);
      for (const t of col) { const d = hypot(t.x - me.x, t.y - me.y) || 1; t.vx = (t.x - me.x) / d * 520; t.vy = (t.y - me.y) / d * 520; t.fullT = this.time + 3; t.chew = 0; } if (col.length) { this.evs.push({ k: 'colshake', n: col.length, first: !this.colShook }); this.colShook = true; } }
    /* round 42 (Collins: "the whip pushing you"): with a whip the push comes in strokes, the same mean speed */ const beat = this.stage === 1 && this.has.has('whip') ? (me.stroke = ((me.stroke ?? 0) + dt * TAU * (2.4 + 0.8 * min(1, want))) % TAU, 1 + 0.32 * sin(me.stroke)) : 1;
    /* round 44: three ways to swim. Bare: pushes where it faces, slows to turn. Whip: pushes where it faces and keeps pushing through a turn,
     * so it carves a wide arc, and it glides on (it cannot stop or sidestep quickly). Cilia: the push goes the way you point, at once, whatever
     * way you face (the hairs beat all round), and it stops short: it can sidestep a lunge and slip round behind a hunter. */
    const sw = this.swim, md = want > 0.05 ? atan2(inp.dy, inp.dx) : me.a, sp = this.speed * beat * min(1, want) * (me.dashT > 0 ? 2.6 : sw === 'cilia' ? 1 : max(sw === 'whip' ? 0.6 : 0.2, cos(min(off, PI / 2))));
    const ga = sw === 'cilia' ? md : me.a, k = 1 - Math.pow(sw === 'whip' ? 0.3 : sw === 'cilia' ? 0.08 : 0.03, dt); me.vx += (cos(ga) * sp - me.vx) * k; me.vy += (sin(ga) * sp - me.vy) * k; me.x += me.vx * dt; me.y += me.vy * dt;
    /* round 44: the current carries you and everything loose in the water alike (what clings to you rides with you) */ if (this.stage === 1) { const [fx, fy] = this.flow(me.x, me.y), gk = this.has.has('gas') ? (this.lv('gas') > 2 ? 1.35 : 1.8) : 1 /* round 146: gas vesicles: light, so the current takes you harder */; me.x += fx * dt * gk; me.y += fy * dt * gk; for (const q of this.things) { if (q.stuck) continue; const [gx, gy] = this.flow(q.x, q.y); q.x += gx * dt; q.y += gy * dt; } }
    /* round 46 (Collins: "a soft membrane that squishes when it bumps things"): a Paramecium too big to swallow no longer swims through you: the two bodies press in (the drawing dents you there) and are eased apart, the lighter one moving more */ if (this.stage === 1) for (const t of this.things) { if (t.k !== 'prey' || t.hp <= 0 || t.stuck || t.r <= me.r * this.gulp || me.clamp === t.id || (this.inside?.k === 'prey' && this.inside.id === t.id)) continue;
      /* round 47 (Collins: "Fix the cell riding up over the Paramecium's edge at the peak of the push. A half-fixed collision looks worse than none"): it collided as a circle 0.8 r round while it is drawn as a long oval, 1.62 r by 0.76 r, so at its ends you swam a third of the way over it. Now its own oval: you may dent into it by a tenth of your size, no more, and swimming on into it is stopped, not slid over */
      const g = bodyGap(t, me.x, me.y), ov = me.r * 0.9 - g.gap; if (ov <= 0) continue; const m1 = me.r * me.r, m2 = t.r * t.r, push = max(0, ov - me.r * 0.1) + min(ov, me.r * 0.1) * min(1, dt * 12), a1 = push * m2 / (m1 + m2), a2 = push - a1; me.x += g.nx * a1; me.y += g.ny * a1; t.x -= g.nx * a2; t.y -= g.ny * a2; const vn = me.vx * g.nx + me.vy * g.ny; if (vn < 0) { me.vx -= vn * g.nx; me.vy -= vn * g.ny; } }
    /* round 45: sticky rays: small food that touches a ray sticks and is drawn in; a cell you could swallow is held (its own swimming damped) and drawn in slower */ if (h.has('rays') && this.stage === 1) { const reach = me.r * (2.6 + 0.5 * (this.lv('rays') - 1)), pull = this.lv('rays') > 2 ? 1.5 : 1, gp = this.gulp; for (const t of this.things) { if (t.hp <= 0 || t.stuck) continue; /* round 45 balance: and a big hunter that swims into them is caught in the glue: slowed, its lunge too */ if (t.k === 'didi' && t.r > 20) { const q = hypot(me.x - t.x, me.y - t.y); if (q < reach + t.r * 0.5) { const k = 1 - min(1, dt * 3.5); t.vx *= k; t.vy *= k; t.held = this.time; } continue; } const small = ['bact', 'base', 'fat', 'blue', 'purple', 'spiro'].includes(t.k), cell = (t.k === 'prey' || t.k === 'alga' || t.k === 'foram') && t.r <= me.r * gp; if (!small && !cell) continue; const x = me.x - t.x, y = me.y - t.y, q = hypot(x, y) || 1; if (q < reach + t.r && q > me.r * 0.6) { const f = (cell ? 70 : 110) * pull * dt; t.x += x / q * f; t.y += y / q * f; const k = 1 - min(1, dt * 5); t.vx *= k; t.vy *= k; t.held = this.time; } } }
    /* round 44: cilia sweep small food in (a ciliate's feeding current), from farther at each level */ if (sw === 'cilia') { const reach = me.r * (2.2 + 0.5 * (this.lv('cilia') - 1)); for (const t of this.things) { if (t.hp <= 0 || !['bact', 'base', 'fat', 'blue', 'purple'].includes(t.k)) continue; const x = me.x - t.x, y = me.y - t.y, q = hypot(x, y) || 1; if (q < reach + t.r && q > me.r * 0.6) { const f = 40 * (1 - q / (reach + t.r)) * dt; t.x += x / q * f; t.y += y / q * f; } } }
    /* round 48 */ this.latch(dt, inp, want);
    me.dashT -= dt; me.hurt -= dt; me.cool -= dt; if (me.trc) me.trc = max(0, me.trc - dt); if (me.drain) me.drain = max(0, me.drain - dt); me.spin += dt * (1 + hypot(me.vx, me.vy) / 60); me.breath = min(1, me.breath + dt * (this.syns.has('powerhouse') ? SYN_K.powerhouse : 1) /* round 167 */ * (h.has('pili') ? 0.42 : 0.28) * (this.is('tide') ? 1.7 : 1) * (1 + 0.15 * this.guests.filter((g) => g === 'mito').length));
    if (h.has('vacuole')) me.hp = min(me.max, me.hp + dt * 0.12 * this.up('vacuole', 0.6)); /* round 58: ribosomes mend you */ if (this.stage === 1 && this.olv('ribo') > 1) me.hp = min(me.max, me.hp + dt * 0.06 * (this.olv('ribo') - 1)); const Y = this.syns; if (this.olv('chloro') && this.stage === 1) this.feed(dt * 0.35 * (0.7 + 0.3 * this.olv('chloro')) * (Y.has('sunengine') ? SYN_K.sunengine : 1) /* round 167 */, false); if (Y.has('digestcup') && this.meals.length) me.hp = min(me.max, me.hp + dt * SYN_K.digestcup) /* round 167 */;
    for (const k of Y) if (!this.synSeen.has(k)) { this.synSeen.add(k); this.evs.push({ k: 'syn', key: k }); } if (this.is('metab')) this.feed(dt * 0.12, false);
    // Warm water.
    this.warm = false; for (const v of this.vents) { const d = hypot(me.x - v.x, me.y - v.y); if (d > v.r + me.r) continue; if (this.stage === 1 && h.has('heat')) { /* round 146: heat-shock proteins: no burn, more food */ this.warm = true; this.feed(dt * 1.6 * 1.5 * this.up('heat', 0.25), false); continue; } if (this.stage === 1) { /* round 145: the seep's heat burns, and feeds the next division fast */ this.feed(dt * 1.6, false); this.harm(dt * 0.3, v.x, v.y, false); continue; } if (h.has('pump')) { this.feed(dt * 1.3, false); me.hp = min(me.max, me.hp + dt * 0.3); } else this.harm(dt * (h.has('dna') ? 0.25 : 0.5) * (h.has('wall') ? 0.7 : 1), v.x, v.y, false); }
    /* round 145: a pool of sunlight warms and mends you */ let lit = false; for (const p of this.pools) { p.x += p.vx * dt; p.y += p.vy * dt; if (hypot(me.x - p.x, me.y - p.y) < p.r) { lit = true; me.hp = min(me.max, me.hp + dt * 0.3); this.feed(dt * 0.35, false); } }
    /* round 148 */ if (this.fin && this.place === 'gather' && this.stage === 1 && !this.ending) this.finale(dt);
    /* round 146: green lodgers feed you by the light of the place, three times as much in a sun pool */ if (this.stage === 1 && h.has('symb')) { const L = Math.max(LIGHT[this.place], cellKitOn(h, 'garden') ? 0.2 : 0) /* round 156: the lit garden */ * (lit ? 3 : 1) * this.up('symb', 0.35); if (L > 0) { this.feed(dt * L, false); /* round 155 (the stand-in: "lodgers pulse when they pay out"): each bit of food they make is a green pulse you see */ this.paid += dt * L; if (this.paid >= 0.35) { this.evs.push({ k: 'lodgerpay', n: this.paid }); this.paid = 0; } } }
    if (this.flashT > 0) this.flashT -= dt; if (this.glowCd > 0) this.glowCd -= dt; if (this.zapCd > 0) this.zapCd -= dt;
    /* round 156: a sweet lure: small food far ahead drifts to you, more of it the higher the level */ if (this.stage === 1 && h.has('lure')) { const L = this.lv('lure'), R = me.r * (9 + 3 * L) * (cellKitOn(h, 'bait') ? 1.5 : 1) * (this.fams.has('lighthouse') ? FAM.lighthouse.reach : 1) /* round 162 */; for (const t of this.things) { if (t.hp <= 0 || t.stuck || !['bact', 'base', 'fat', 'blue', 'purple'].includes(t.k)) continue; const dx = me.x - t.x, dy = me.y - t.y, q = hypot(dx, dy); if (q > R || q < me.r) continue; const v = 34 * dt * (1 - q / R * 0.5); t.x += dx / q * v; t.y += dy / q * v; t.lured = this.time + 0.3; } }
    // Everything else.
    for (const t of this.things) this.move(t, dt);
    /* round 48 */ this.pass(dt);
    /* round 50 */ this.rise(dt); /* round 54 */ this.bigT = max(0, this.bigT - dt); if (this.pipT > 0) { if (me.hp <= 0) this.pipT = 0; else if (this.time - this.harmT > 4) { this.pipT = 0; this.evs.push({ k: 'pipsafe' }); this.nearMiss(); } } /* round 52 */ this.lap(dt);
    if (h.has('darts') && me.cool <= 0) { const q = this.things.filter((t) => t.hp > 0 && (['didi', 'amoeba', 'rival', 'cheat'].includes(t.k) || (t.k === 'prey' && t.r > me.r * this.gulp)) /* round 45: a weapon, not a harvester: no darts at prey you could swallow */ && hypot(t.x - me.x, t.y - me.y) < 210 + 40 * (this.lv('darts') - 1) + t.r && cos(atan2(t.y - me.y, t.x - me.x) - me.a) > 0.5).sort((a, b) => hypot(a.x - me.x, a.y - me.y) - hypot(b.x - me.x, b.y - me.y))[0]; if (q) { me.cool = this.reload; /* round 45 balance (darts vs spring threads): a dart held a big hunter's attack back for good (a darts kid died 0.07 a go, the others 0.25 to 0.41); the slower reload leaves a big one a moment to strike between darts, and it takes 0.6 */ const big = q.r > me.r * 1.2; q.hp -= (this.lv('darts') >= 3 ? 2.4 : 1.4) * (big ? 0.6 : 1); q.t = -1.2; this.evs.push({ k: 'dart', x: me.x, y: me.y, to: { x: q.x, y: q.y } }); if (q.hp <= 0) { this.drop(q); this.gene(q.k); } } }
    this.things = this.things.filter((t) => t.hp > 0); if (floor(this.time * 2) !== floor((this.time - dt) * 2)) this.fill();
    // The way out of the cell: a cell of your own kind.
    if (this.open && !this.ending && this.stage === 1 && this.lapT <= 0) { const p = this.things.find((t) => t.k === 'kin' && t.loose === undefined && !(t.ally && this.risers.length) && !(this.place === 'gather' && !(t.mate && this.fin?.stage === 3)) /* round 147: the finale's join is with a stranger of your kind; round 148: only the one that called, once it has chosen you */ && hypot(t.x - me.x, t.y - me.y) < me.r + t.r + (me.wrap > 0 ? 60 : 24)); if (p) { me.wrap += dt; p.vx = me.vx; p.vy = me.vy; p.x += (me.x - p.x) * min(1, dt * 4); p.y += (me.y - p.y) * min(1, dt * 4); if (me.wrap > 2.2) { p.hp = 0; this.ending = 0.01; me.wrap = 0; this.evs.push({ k: 'fuse' }); } } else me.wrap = max(0, me.wrap - dt * 0.5); }
    const grow = this.stage ? 0.6 * me.got / this.need : 0.5 * this.purples / PURPLES + 0.15 * min(1, me.got / this.need); me.r += ((this.lapped ? this.base * 2.6 : this.base * (1 + grow)) - me.r) * min(1, dt * (this.lapped ? 1.2 : 2));
    if (this.stage === 1) this.digest(dt);
    /* round 45: clinging with the feeding veil: you ride the big cell as it struggles (slower as it breaks down); a tap (a dash) or a bite lets go; broken down, it is a huge meal */ if (me.clamp) { const t = this.things.find((q) => q.id === me.clamp && q.hp > 0); const away = t ? ((me.x - t.x) * inp.dx + (me.y - t.y) * inp.dy) / (hypot(me.x - t.x, me.y - t.y) || 1) : 0; /* swimming hard away lets go (a kid fleeing a hunter just swims) */ if (!t || inp.dash || me.hurt > 0.5 || away > 0.6) { me.clamp = 0; this.veilOff = this.time + 1.2; } else { const L = this.lv('veil'), dur = (2.2 + 1.6 * t.r / me.r) / (L > 1 ? 1.4 : 1); t.dig = (t.dig ?? 0) + dt / dur; const k = 1 - min(1, dt * (1 + 4 * t.dig * (L > 2 ? 1.6 : 1))); t.vx *= k; t.vy *= k; const a = t.a + (me.clampA ?? 0), q = t.r + me.r * 0.75; me.x = t.x + cos(a) * q; me.y = t.y + sin(a) * q; me.vx = t.vx; me.vy = t.vy; me.a = a + PI; if (t.dig >= 1) { me.clamp = 0; this.melt(t); } } }
  }
  /** Round 45: when you may cling again after letting go. */
  veilOff = 0;
  /** Round 45: a big cell broken down by the feeding veil: a meal as big as it was, and its genes. */
  melt(t: Thing) { const me = this.me; t.hp = 0; const v = (FOOD[t.k] ?? 2) * (t.r / me.r) * 3 * (this.lv('veil') > 2 ? 1.3 : 1); this.swallow(t.k, v); this.evs.push({ k: 'melt', x: t.x, y: t.y, r: t.r, kind: t.k }); this.evs.push({ k: 'eat', x: t.x, y: t.y, kind: t.k, r: me.r * 0.6, c: t.c }); this.gene(t.k); }
  /** A thing's life: food drifts, parasites home in, rivals and hunters go after what they can eat. */
  move(t: Thing, dt: number) {
    if (t.loose !== undefined) { this.looseMove(t, dt); return; }
    const me = this.me, dx = me.x - t.x, dy = me.y - t.y, d = hypot(dx, dy) || 1, touch = d < me.r + t.r, h = this.has; t.t += dt;
    let ax = cos(t.t * 0.7 + t.id) * 12, ay = sin(t.t * 0.9 + t.id * 2) * 12, sp = 0; if (t.k === 'base' && this.is('clay') && d < 260) { ax += dx / d * 90; ay += dy / d * 90; }
    if (t.stuck) { t.x = me.x - cos(t.a) * (me.r + 2); t.y = me.y - sin(t.a) * (me.r + 2); t.a += dt * 0.3; me.got = max(0, me.got - dt * (h.has('dna') ? 0.35 : 0.7)); return; }
    const flee = (r: number, s: number) => { if (d < r) { ax -= dx / d * s; ay -= dy / d * s; } }, chase = (r: number, s: number) => { if (d < r) { ax += dx / d * s; ay += dy / d * s; } };
    /* round 45: how long a big hunter or amoeba has been on your screen (counting down while it is off) */ if (t.k === 'didi' || t.k === 'amoeba' || t.k === 'lacry' || t.k === 'helio' || t.k === 'coleps' || t.k === 'suct' || (t.k === 'vamp' && (t.up ?? -1) >= 0)) { const on = abs(dx) < this.view[0] && abs(dy) < this.view[1]; t.vis = on ? min(4, (t.vis ?? 0) + dt) : max(0, (t.vis ?? 0) - dt); t.ons = on ? (t.ons ?? 0) + dt : 0; } /* a moment off the edge does not wipe it: what you watched for 3 s, then lost for half a second, you have still seen */
    const seen = (t.vis ?? 0) >= SEEN && (t.ons ?? 0) >= 0.6;
    /* round 148: the finale's stranger and its patrolling giant move as the finale says */ const fm = this.finMove(t, dt, d); if (fm) { ax = fm[0]; ay = fm[1]; sp = 1; } else switch (t.k) {
      case 'cheat': if (t.t > 0) chase(460, 170); if (touch) { if (h.has('toxin') || h.has('wall')) { t.vx -= dx / d * 300; t.vy -= dy / d * 300; t.t = -3; if (h.has('toxin')) { t.hp = 0; this.addLetters(t.x, t.y, 1); } } else { t.stuck = true; t.a = atan2(-dy, -dx) + PI; } } sp = 1; break;
      case 'rival': { const food = this.near(t, ['base', 'fat', 'purple'], 260); if (food) { ax += (food.x - t.x) * 0.6; ay += (food.y - t.y) * 0.6; if (hypot(food.x - t.x, food.y - t.y) < t.r + food.r) { food.hp = 0; t.got += 1; t.r = min(40, t.r + 0.3); } } sp = 0.6;
        if (touch) { const mine = me.r + (this.is('lipid') ? 5 : 0) >= t.r || h.has('toxin'), k = dt * 3; if (mine) { t.r -= k; this.feed(k * 0.6, true); if (t.r < 6) { t.hp = 0; this.drop(t); } } else { me.got = max(0, me.got - k * 0.8); this.harm(dt * 0.25, t.x, t.y, false); } if (floor(t.t * 4) !== floor((t.t - dt) * 4)) this.evs.push({ k: 'steal', x: (t.x + me.x) / 2, y: (t.y + me.y) / 2, mine }); } break; }
      case 'prey': if (t.r > this.base * 1.4) { /* round 45: a big Paramecium lumbers along, unafraid: a target for a feeding veil */ ax += cos(t.a) * 40; ay += sin(t.a) * 40; t.a += (this.rand() - 0.5) * dt; sp = 0.45; } else { flee(240, 170); sp = 1; } break;
      case 'kin': if (t.ally) { /* round 51: your daughter goes for its back and bites; when it is dead she swims off on her own (or, at the last division, stays to join you) */
          const R = this.risers.map((q) => this.things.find((o) => o.id === q.id && o.hp > 0 && (o.spent || o.fight))).find((o) => o);
          /* round 54: while the giant's vortex pulls she swims clear of its mouth, and comes back for its foot when it is dizzy */ if (R && R.fight && R.suck !== undefined) { const qx = t.x - R.x, qy = t.y - R.y, q = hypot(qx, qy) || 1; ax = qx / q * this.speed; ay = qy / q * this.speed; sp = 1; t.chew = DIDI.every; break; }
          if (R) { const bx = R.x - cos(R.a) * (R.r + t.r * 0.7), by = R.y - sin(R.a) * (R.r + t.r * 0.7), qx = bx - t.x, qy = by - t.y, q = hypot(qx, qy) || 1, v = this.speed * 1.05; ax = qx / q * v; ay = qy / q * v; sp = 1;
            const rd = hypot(R.x - t.x, R.y - t.y); if (rd < R.r + t.r + 6) { t.chew = (t.chew ?? DIDI.every) + dt; if (t.chew >= DIDI.every) { t.chew = 0; this.bite(R, true); } } else t.chew = DIDI.every; break; }
          if (this.open || (t.scar && t.t < 9)) { /* round 52: the scarred one stays by you a while, so you see her */ if (d < 520 && d > me.r + t.r + 10) chase(520, t.scar ? 120 : 60); sp = 0.35; break; } t.got += dt; flee(3000, 90); sp = 1; if (t.got > 6) t.hp = 0; break; }
        if (d < 520 && d > me.r + t.r + 10) chase(520, 60); sp = 0.35; break;
      case 'foram': sp = 0.15; break;
      /* round 53: packs of armoured Coleps: too hard to swallow until you have outgrown them; they swarm you and nibble your food and your life */
      case 'coleps': { if (t.r <= me.r * min(this.gulp, COLEPS_ARMOR) || this.lapT > 0) { /* round 54: the moment you outgrow a pack: it scatters, the world slows a beat, and they are yours to chase */
          if (this.lapT <= 0 && !t.scat && d < 700 && this.time - this.colOutT <= 20) t.scat = true; /* round 55: a straggler of a pack you already outgrew */
          if (this.lapT <= 0 && !t.scat && d < 700 && this.time - this.colOutT > 20) { this.colOutT = this.time; this.scatN = 0; for (const o of this.things) if (o.k === 'coleps' && o.r <= me.r * min(this.gulp, COLEPS_ARMOR) && hypot(o.x - me.x, o.y - me.y) < 900) { o.scat = true; o.vx -= (me.x - o.x) * 0.6; o.vy -= (me.y - o.y) * 0.6; } this.slowCool = 0; this.close(0.8); this.bigT = 2.4; this.evs.push({ k: 'outgrow', x: t.x, y: t.y }); }
          flee(t.scat ? 200 : 260, t.scat ? 62 : 150) /* scattered, they are slow swimmers: a bare cell can run them down */; sp = 1; break; }
        if ((t.fullT ?? 0) > this.time) { flee(320, 110); sp = 1; this.meet(t, d); break; } /* round 55: had its fill, or was shaken off */
        if (d < 640 && this.time >= this.calm) { ax += dx / d * 120; ay += dy / d * 120; } for (const o of this.things) if (o !== t && o.k === 'coleps' && o.hp > 0) { const ox = t.x - o.x, oy = t.y - o.y, od = hypot(ox, oy) || 1; if (od < t.r * 2.6) { ax += ox / od * 90; ay += oy / od * 90; } }
        if (touch) { t.chew = (t.chew ?? 0) + dt; if (t.chew > 0.55) { t.chew = 0; this.harm(this.strain === 'armoured' ? 0.25 : 0.5, t.x, t.y, false); me.got = max(0, me.got - 0.7); this.evs.push({ k: 'steal', x: (t.x + me.x) / 2, y: (t.y + me.y) / 2, mine: false });
          /* round 55: five nibbles and it has had its fill for a while; the third nibble inside 4 s says what to do about it */ t.nibN = (t.nibN ?? 0) + 1; if (t.nibN >= 5) { t.nibN = 0; t.fullT = this.time + 6; }
          this.nibW = this.nibW.filter((q) => this.time - q < 4); this.nibW.push(this.time); if (this.nibW.length >= 3 && this.time >= this.nibCool) { this.nibCool = this.time + 45; this.evs.push({ k: 'nibbled' }); } } t.vx -= dx / d * 30; t.vy -= dy / d * 30; }
        sp = 1; this.meet(t, d); break; }
      /* Dec 26 2026 (Collins: "all threats are sort of samey, what about large meat eating things tied to the bottom and underground worms"): a suctorian.
       * It sits on its stalk on the mat and never moves; its knobbed tentacles reach for a cell that comes close, haul it in and suck it dry at its body.
       * Two hard dashes tear the cell free; then it pulls its tentacles in for a while and is soft to bite. A small one is food. */
      case 'suct': { t.hx ??= t.x; t.hy ??= t.y; t.vx = 0; t.vy = 0; ax = 0; ay = 0; sp = 0; if (t.r <= me.r * this.gulp || this.lapT > 0) break;
        const reach = t.r * SUCT.reach; t.shy = max(0, (t.shy ?? 0) - dt); t.grab = max(0, (t.grab ?? 0) - dt * 0.6);
        if (t.shy > 0) { if (touch) { t.chew = (t.chew ?? 0) + dt; if (t.chew > 0.3) { t.chew = 0; this.bite(t, false); } } this.meet(t, d); break; }
        if (d < reach + me.r && this.time >= this.calm && this.dying <= 0) { t.grab = min(1, (t.grab ?? 0) + dt * 2.4); const g = t.grab, k = min(1, dt * 6 * g);
          const hp = d > t.r + me.r + 4 ? 1 : 0; /* hauled to its body, not into it */ me.vx -= me.vx * k * 0.8 + dx / d * SUCT.pull * g * dt * hp; me.vy -= me.vy * k * 0.8 + dy / d * SUCT.pull * g * dt * hp; if (d < t.r + me.r) { me.x = t.x - dx / d * (t.r + me.r); me.y = t.y - dy / d * (t.r + me.r); } if (g > 0.5 && !t.told) { t.told = true; this.evs.push({ k: 'suckheld', x: me.x, y: me.y }); }
          if (me.dashT > 0 && !t.dsh) { t.dsh = true; t.thr = (t.thr ?? 0) + 1; if (t.thr >= 2) { t.thr = 0; t.shy = SUCT.shy; t.grab = 0; t.told = false; me.vx += dx / d * 420; me.vy += dy / d * 420; this.evs.push({ k: 'torefree', x: t.x, y: t.y }); } else this.evs.push({ k: 'thrash', x: me.x, y: me.y, n: t.thr }); } if (me.dashT <= 0) t.dsh = false;
          if (d < t.r + me.r + 6) { t.chew = (t.chew ?? 0) + dt; if (t.chew > SUCT.every) { t.chew = 0; this.harm(0.5 * this.leak(), t.x, t.y, false); me.got = max(0, me.got - 0.6 * this.leak()); this.evs.push({ k: 'steal', x: (t.x + me.x) / 2, y: (t.y + me.y) / 2, mine: false }); } } }
        else { t.thr = 0; t.told = false; } this.meet(t, d); break; }
      /* Dec 26 2026: the vampire amoeba (Vampyrella): it lies under the mat, a faint pink ripple the only sign. A cell passing over it: it bulges up (the warning),
       * then clamps on and drills, draining it, until two dashes break its grip; then it lies on the mat, soft and slow, and can be eaten, until it sinks again. */
      case 'vamp': { sp = 0; ax = 0; ay = 0; t.vx *= 0.9; t.vy *= 0.9; const V = VAMP; t.up = t.up ?? -1;
        if (t.up < 0) { /* hidden */ if (d < t.r * V.wake + me.r && this.time >= this.calm && this.dying <= 0 && t.r > me.r * this.gulp && this.lapT <= 0) { t.up = 0; this.evs.push({ k: 'vampup', x: t.x, y: t.y }); } break; }
        t.up += dt; if (t.up < V.rise) break;
        if (t.hold === undefined && t.shy === undefined) { if (d < t.r + me.r + 40) { t.hold = V.hold; this.evs.push({ k: 'vampgrab', x: me.x, y: me.y }); this.meet(t, 0); } else t.shy = V.open; }
        if ((t.hold ?? 0) > 0 && this.dying <= 0) { t.hold = (t.hold ?? 0) - dt; const k = min(1, dt * 10); me.x += (t.x + dx / d * (t.r * 0.7) - me.x) * k; me.y += (t.y + dy / d * (t.r * 0.7) - me.y) * k; me.vx *= 0.5; me.vy *= 0.5;
          t.chew = (t.chew ?? 0) + dt; if (t.chew > V.every) { t.chew = 0; this.harm(0.5 * this.leak(), t.x, t.y, false); this.evs.push({ k: 'steal', x: me.x, y: me.y, mine: false }); }
          if (me.dashT > 0 && !t.dsh) { t.dsh = true; t.thr = (t.thr ?? 0) + 1; if (t.thr >= 2) { t.thr = 0; t.hold = 0; t.shy = V.open; me.vx += dx / d * 420; me.vy += dy / d * 420; this.evs.push({ k: 'torefree', x: t.x, y: t.y }); } else this.evs.push({ k: 'thrash', x: me.x, y: me.y, n: t.thr }); } if (me.dashT <= 0) t.dsh = false;
          if ((t.hold ?? 0) <= 0 && t.shy === undefined) t.shy = V.open; break; }
        t.shy = max(0, (t.shy ?? V.open) - dt); if (touch) { t.chew = (t.chew ?? 0) + dt; if (t.chew > 0.3) { t.chew = 0; this.bite(t, false); } } chase(300, 26); sp = 0.3;
        if (t.shy <= 0) { t.up = -1; t.hold = undefined; t.shy = undefined; t.thr = 0; this.evs.push({ k: 'vampdown', x: t.x, y: t.y }); } break; }
      /* round 53: the sun cell: it drifts; its stiff sticky rays hold you (you can barely swim) and sting. A small one is food. */
      case 'helio': { if (t.r <= me.r * this.gulp || this.lapT > 0) { sp = 0.2; break; } t.a += dt * 0.08; sp = 0.12; t.shy = max(0, (t.shy ?? 0) - dt);
        /* round 54: with its rays pulled in (you tore free) it is soft: touch it to bite it */ if (t.shy > 0) { if (touch) { t.chew = (t.chew ?? 0) + dt; if (t.chew > 0.3) { t.chew = 0; this.bite(t, false); } } this.meet(t, d); break; }
        if (d < me.r + t.r * 2.1 && this.strain !== 'sunproof') { /* round 54: thrash: a dash while held tears you free (it hurt you first: the rays sting while you are in them); it pulls its rays in */ if (me.dashT > 0 && !t.dsh) { t.dsh = true; t.thr = (t.thr ?? 0) + 1; if (t.thr >= 1) { t.thr = 0; t.shy = 4.5; me.vx += dx / d * 360; me.vy += dy / d * 360; this.evs.push({ k: 'torefree', x: t.x, y: t.y }); } else this.evs.push({ k: 'thrash', x: me.x, y: me.y, n: t.thr }); } if (me.dashT <= 0) t.dsh = false; const k = min(1, dt * 14); me.vx -= me.vx * k * 0.9; me.vy -= me.vy * k * 0.9; t.chew = (t.chew ?? 0.5) + dt; if (t.chew > 0.9) { t.chew = 0; this.harm(0.4, t.x, t.y, false); this.evs.push({ k: 'sting', x: me.x - dx / d * me.r, y: me.y - dy / d * me.r }); } } else { t.chew = 0.5; if (d > me.r + t.r * 3) t.thr = 0; }
        this.meet(t, d); break; }
      /* round 53: the swan cell: it waits, turns to you, and shoots its long neck out (LACRY). A small one runs and is food. */
      case 'lacry': { if (t.r <= me.r * this.gulp || this.lapT > 0) { flee(260, 150); sp = 1; break; } const L = t.r * LACRY.reach; if (t.nk === undefined || t.nk < 0) { t.nk = -1; t.nl = 0; t.cool = max(0, (t.cool ?? 0) - dt);
          if (d < L * 1.6) { const want = atan2(dy, dx), da = ((want - t.a) % TAU + TAU * 1.5) % TAU - PI; t.a += max(-1.3 * dt, min(1.3 * dt, da)); } ax = cos(t.a) * 18; ay = sin(t.a) * 18; sp = 1;
          if (d < L + me.r && t.cool <= 0 && seen && this.time >= this.calm) { t.nk = 0; t.na = atan2(dy, dx); t.nHit = false; this.evs.push({ k: 'neckwind', x: t.x, y: t.y }); } }
        else { t.nk += dt; const na = t.na!, P = LACRY, s1 = P.wind, s2 = s1 + P.shoot, s3 = s2 + P.hold, s4 = s3 + P.back; t.a = na; sp = 0.2;
          /* round 54: a miss leaves the neck stuck out, its head limp, for LACRY.stuck s: bite the head for a big chunk */
          if (t.nk >= s3 && !t.nHit && t.stk === undefined) { t.stk = LACRY.stuck; this.evs.push({ k: 'neckstuck', x: t.x + cos(na) * (t.r * 1.45 + (t.nL ?? 0)), y: t.y + sin(na) * (t.r * 1.45 + (t.nL ?? 0)) }); }
          if (t.stk !== undefined && t.stk > 0) { t.stk -= dt; t.nk = s3; t.nl = t.nL ?? 0; const hx = t.x + cos(na) * (t.r * 1.45 + t.nl), hy = t.y + sin(na) * (t.r * 1.45 + t.nl);
            /* touching the stuck neck anywhere along it, or its head, bites it */ const bx = t.x + cos(na) * t.r * 1.3, by = t.y + sin(na) * t.r * 1.3, sx = hx - bx, sy = hy - by, sl = sx * sx + sy * sy || 1, u = max(0, min(1, ((me.x - bx) * sx + (me.y - by) * sy) / sl));
            if (hypot(bx + sx * u - me.x, by + sy * u - me.y) < me.r + t.r * 0.35) { t.stk = -1; this.bite(t, false); if (t.hp > 0) this.bite(t, false); this.feed(this.need * 0.12, true); this.evs.push({ k: 'neckbite', x: hx, y: hy }); }
            else if (t.stk <= 0) t.stk = -1; }
          else if (t.nk < s1) t.nl = -t.r * 0.35 * min(1, t.nk / s1); else if (t.nk < s2) { if (t.nL === undefined || t.nk - dt < s1) t.nL = min(L, d - t.r * 1.2 + me.r * 0.5); t.nl = t.nL * (t.nk - s1) / P.shoot; } else if (t.nk < s3) t.nl = t.nL ?? 0; else if (t.nk < s4) t.nl = (t.nL ?? 0) * (1 - (t.nk - s3) / P.back); else { t.nk = -1; t.nl = 0; t.nL = undefined; t.cool = P.cool; t.stk = undefined; }
          if (t.nk >= s1 && t.nk < s3 && !t.nHit) { const hx = t.x + cos(na) * (t.r * 1.45 + (t.nl ?? 0)), hy = t.y + sin(na) * (t.r * 1.45 + (t.nl ?? 0)); if (hypot(hx - me.x, hy - me.y) < me.r + t.r * 0.3) { t.nHit = true; this.harm(1, hx, hy, true); me.vx -= cos(na) * 220; me.vy -= sin(na) * 220; this.evs.push({ k: 'neck', x: hx, y: hy }); } } }
        this.meet(t, d); break; }
      case 'bact': case 'blue': case 'spiro': flee(120, 40); sp = 0.4; break;
      case 'purple': if (this.stage === 0) { flee(170, 70 + 6 * this.purples); sp = 0.55; } else { flee(120, 40); sp = 0.4; } break;
      case 'didi': { /* round 51: full of your other half, it sinks back down (and does not bite again) */ if (t.sated !== undefined) { t.sated += dt; t.stun = max(0, (t.stun ?? 0) - dt); if (t.stun <= 0) { const want = atan2(t.y - me.y, t.x - me.x), da = ((want - t.a) % TAU + TAU * 1.5) % TAU - PI; t.a += max(-2.5 * dt, min(2.5 * dt, da)); ax = cos(t.a) * 170; ay = sin(t.a) * 170; } sp = 1; break; }
        /* round 51: outnumbered by you and your daughter it runs, the same size it was: its back is to you, so a touch is a bite */
        if (t.spent) { const al = this.things.find((o) => o.ally && o.hp > 0), fx = t.x - me.x + (al ? t.x - al.x : 0), fy = t.y - me.y + (al ? t.y - al.y : 0), want = atan2(fy, fx), da = ((want - t.a) % TAU + TAU * 1.5) % TAU - PI;
          t.stun = max(0, (t.stun ?? 0) - dt); const calm = t.lapper && d > 480 /* round 52: a runner you are not after mills about; it bolts when you come at it */, tr = t.lapper ? 1.5 : 2.2; if (t.stun <= 0) t.a += calm ? sin(t.t * 0.8 + t.id) * 0.6 * dt : max(-tr * dt, min(tr * dt, da)); const v = t.stun > 0 ? 0 : this.speed * (calm ? 0.14 : t.lapper ? 0.36 : 0.72 /* round 54: 0.46 left 1 lap in 10 with under 4 eaten */) /* round 52: on the lap you are the hunter: they are slow and clumsy to turn */; ax = cos(t.a) * v; ay = sin(t.a) * v; sp = 1;
          if (touch && t.lapper && t.r < me.r) { this.kill(t); break; }
          if (touch) { t.chew = (t.chew ?? DIDI.every) + dt; if (t.chew >= DIDI.every) { t.chew = 0; this.bite(t, false); t.vx -= dx / d * 45; t.vy -= dy / d * 45; } } else t.chew = DIDI.every;
          if (t.ow !== undefined) t.ow += dt; break; } const big = t.r > 20;
        if (!big) { flee(200, 160); const target = this.near(t, ['prey', 'alga', 'bact'], 400); if (target) { const tx = target.x - t.x, ty = target.y - t.y, q = hypot(tx, ty) || 1; ax += tx / q * 140; ay += ty / q * 140; if (q < t.r + target.r) { target.hp = 0; t.got++; } } sp = 1; break; }
        /* Round 39 (Collins: "the hunter visibly turning to chase me, so I can see it's dangerous"; "getting round behind it to be a real move I can pull off").
           A big one turns at a limited speed and swims where it faces, never sideways, so circling round it gets you behind it. Hunting you it runs a cycle:
           chase, a wind-up (it slows, the mouth flares on screen), a straight lunge it cannot steer, and a recovery when it barely turns: the opening. */
        /* round 44 (the death films: three big hunters at once round a cell on its last life): at most two come in for you from afar at once (counted
         * by who is chasing you this moment); one already within striking reach still hunts, so none ever sits beside you doing nothing */ if (t.loom && d > DIDI.stalk * 1.25) t.loom = false; const pack = !t.chase && d > DIDI.sense && this.things.filter((o) => o !== t && o.k === 'didi' && o.r > 20 && o.hp > 0 && o.chase).length >= 2;
        const quiet = this.time < this.calm || pack, c = this.carcass, /* round 48: a guard keeps to its feast: past this from the carcass it lets you go and goes back (leaving the patch is how you get away) */ leash = !!c && t.home === c.id && hypot(me.x - c.x, me.y - c.y) > c.L * 1.05, hunting = !quiet && !leash && seen && me.r < t.r * 1.25 && d < DIDI.sense * this.seenK /* round 162: the lighthouse is seen */, stalk = !quiet && !leash && !hunting && me.r < t.r * 1.25 && d < (this.inside?.k === 'wound' || this.place === 'dark' /* round 145: in the dark it finds you only close by */ ? 330 : DIDI.stalk) * (this.has.has('glow') ? 1.4 : 1) * (this.has.has('lure') && this.lv('lure') < 3 ? 1.3 : 1) /* round 156: it smells your lure */ /* round 146: you glow */ /* round 48: in a wound you are hidden from afar */, guard = !hunting && !stalk && c && t.home === c.id ? (() => { const g = atan2(t.y - c.y, t.x - c.x) + 0.6; return { x: c.x + cos(g) * c.L * 0.6, y: c.y + sin(g) * c.L * 0.6, r: 0, hp: 1 } as Thing; })() : undefined, target = hunting || stalk ? me : guard ?? this.near(t, ['prey', 'alga', 'bact'], 400);
        /* round 42: one that has noticed you comes in from the edge, turning to you, before it is close enough to hunt (it used to drift about at the edge and never come) */ t.chase = stalk || hunting; if ((stalk || hunting) && !t.loom) { t.loom = true; this.evs.push({ k: 'loom', x: t.x, y: t.y, r: t.r }); } t.stun = max(0, (t.stun ?? 0) - dt);
        let thrust = 0, turn = DIDI.turn;
        const face = atan2(me.y - t.y, me.x - t.x), off = abs(((face - t.a) % TAU + TAU * 1.5) % TAU - PI);
        /* it only winds up for a lunge when it faces you and is close (it used to lunge on a clock, away from a kid already on its back), and it slows to turn */
        if (hunting) { const ready = off < 0.45 && d < DIDI.reach + t.r; t.lg = (t.lg ?? DIDI.wind + DIDI.strike + DIDI.rest) + dt; if (t.lg >= DIDI.cycle) t.lg = ready ? t.lg - DIDI.cycle : DIDI.cycle - 0.001; const p = t.lg; if (p < DIDI.wind) { thrust = 25; turn *= 1.2; } else if (p < DIDI.wind + DIDI.strike) { thrust = DIDI.lunge; turn *= 0.12; } else if (p < DIDI.wind + DIDI.strike + DIDI.rest) { thrust = 35; turn *= 0.35; } else thrust = DIDI.chase * max(0.25, cos(min(off, PI / 2))); }
        else { t.lg = DIDI.wind + DIDI.strike + DIDI.rest; thrust = stalk ? DIDI.chase * 0.55 * max(0.3, cos(min(off, PI / 2))) : target ? 90 : 30; }
        if (t.stun > 0) { turn = 0; thrust = 0; }
        if (target) { const want = atan2(target.y - t.y, target.x - t.x), da = ((want - t.a) % TAU + TAU * 1.5) % TAU - PI; t.a += max(-turn * dt, min(turn * dt, da)); if (target !== me && hypot(target.x - t.x, target.y - t.y) < t.r + target.r) { (target as Thing).hp = 0; t.got++; } }
        /* round 139: from the Angry giant's water down, a cell run's big hunters swim a tenth faster for each water past Busy water */ if (this.heat.includes('swift')) thrust *= 1.15; /* round 158: heat */ if (this.only === 1 && this.water >= 2) thrust *= 1 + 0.1 * (Math.min(this.water, 3) - 1) /* at most a fifth: four tenths in the deepest water burst every careless run inside 50 s */;
        ax = cos(t.a) * thrust; ay = sin(t.a) * thrust; sp = 1;
        /* Its mouth is at its front: touched there it bites you. Touched from behind or the side, YOU bite IT, in chomps: each one stuns it a moment (it flinches and cannot turn), so staying on its back is how you kill it. */
        if (touch) { const front = (cos(t.a) * dx + sin(t.a) * dy) / d > 0.3; /* the first touch on its back chomps at once; holding on chomps again every DIDI.every s (a kid's bot landed one chomp a game while each chomp's knockback broke the contact) */ t.chew = front ? DIDI.every : (t.chew ?? DIDI.every) + dt;
          if (front) { if (seen && me.r < t.r * 1.25 && t.t > 0 && t.stun <= 0) { if (this.splitT > 0 && t.riser) this.torn(t); this.harm(1, t.x, t.y, true); t.t = -1; t.stun = 0.8; t.vx -= dx / d * 300; t.vy -= dy / d * 300; } }
          else if (t.chew >= DIDI.every) { t.chew = 0; t.vx -= dx / d * 45; t.vy -= dy / d * 45; this.bite(t, false); /* round 54: the giant's foot is its weak spot: a bite there counts twice */ if (t.boss && t.hp > 0 && (cos(t.a) * dx + sin(t.a) * dy) / d < -0.55) { this.bite(t, false); /* dizzy, its foot is wide open: three times */ if (t.hp > 0 && t.suck === undefined && (t.vt ?? 0) > VORTEX.rest - VORTEX.dizzy) this.bite(t, false); this.evs.push({ k: 'weak', x: t.x - cos(t.a) * t.r * 1.5, y: t.y - sin(t.a) * t.r * 1.5 }); } } }
        else t.chew = DIDI.every;
        /* round 48: a lunge that misses you by a hair */ if (hunting && t.lg !== undefined) { if (t.lg < DIDI.wind) t.nm = false; else if (!t.nm && !touch && t.lg > DIDI.wind + DIDI.strike * 0.3 && t.lg < DIDI.wind + DIDI.strike + 0.2 && d - me.r - t.r < 26 && me.hurt <= 0) { t.nm = true; this.close(); this.nearMiss(); } }
        /* round 54 */ if (t.boss && t.riser && t.hp > 0) this.vortex(t, dt);
        if (t.ow !== undefined) t.ow += dt; break; }
      case 'amoeba': if (this.time >= this.calm && me.r < t.r * 0.95) chase(380, 40); sp = 0.25; if (touch && seen && this.time >= this.calm && me.r < t.r * 0.95 && !((t.stun ?? 0) > 0) /* round 139: held (slime), it cannot digest you */) this.harm(dt * 1.3, t.x, t.y, false); break;
    }
    /* round 47: the opening trail drifts in (the first one faster), never away */ if (t.lure !== undefined && this.time < t.lure && !t.stuck) { const s0 = t.lure - this.time > 3.9 && d > me.r + t.r ? 48 : 14; ax = dx / d * s0; ay = dy / d * s0; sp = 1; }
    const k = 1 - Math.pow(0.05, dt); t.vx += (ax * (sp || 0.3) - t.vx) * k; t.vy += (ay * (sp || 0.3) - t.vy) * k; t.x += t.vx * dt; t.y += t.vy * dt; if (t.k === 'suct') { t.vx = t.vy = 0; t.hx ??= t.x; t.hy ??= t.y; t.x = t.hx; t.y = t.hy; } /* rooted on its stalk: nothing moves it */ if (hypot(t.vx, t.vy) > 5 && !(t.k === 'didi' && t.r > 20) && t.k !== 'lacry' && t.k !== 'helio') t.a = atan2(t.vy, t.vx);
    // Eaten.
    /* round 45: a feeding veil clings to a cell too big to swallow */ if (touch && t.hp > 0 && this.stage === 1 && h.has('veil') && !me.clamp && (t.k === 'prey' || t.k === 'alga' || t.k === 'foram' || t.k === 'rival') && t.r > me.r * this.gulp && t.r < me.r * 3.2 && this.time > this.veilOff) { me.clamp = t.id; me.clampA = atan2(me.y - t.y, me.x - t.x) - t.a; t.dig = t.dig ?? 0; this.evs.push({ k: 'clamp', x: t.x, y: t.y }); }
    if (touch && t.hp > 0 && !t.stuck && t.k !== 'cheat' && t.k !== 'rival' && t.k !== 'kin' && !this.ending && t.r <= me.r * this.gulp && !(t.k === 'coleps' && !t.scat && this.lapT <= 0) /* round 55: a Coleps only once its pack is outgrown (the moment plays first) */) { if (this.canSwallow(t.k)) this.eat(t); else { /* full: your membrane cannot wrap it, it bumps off */ t.vx -= dx / d * 160; t.vy -= dy / d * 160; if (this.time >= this.fullT) { this.fullT = this.time + 1.5; this.evs.push({ k: 'full', x: t.x, y: t.y }); } } }
  }
  /** A big hunter killed from behind bursts: a spill of rich food round where it was (more than swallowing a small one whole), and its genes. */
  kill(t: Thing) { t.hp = 0; if (t.riser) { this.evs.push({ k: 'revenge', x: t.x, y: t.y, r: t.r, boss: !!t.boss }); this.slowCool = 0; this.close(t.boss ? 2 : 1.2); if (t.boss && !this.lapped) this.startLap(); /* round 54: the trophy, carried into the Cambrian */ if (t.boss && !this.trophy) { this.trophy = true; this.dna += Deep.TROPHY; this.evs.push({ k: 'trophy', dna: Deep.TROPHY }); } } if (t.lapper) this.lapAte++; this.evs.push({ k: 'eat', x: t.x, y: t.y, kind: t.k, r: t.r, c: t.c }); this.evs.push({ k: 'kill', x: t.x, y: t.y, r: t.r, a: t.a }); if (this.stage === 1) this.gene(t.k); /* round 39: about 40% of a division's food, so you see yourself swell as you eat it */ const n = 10 + floor(t.r / 3.5); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + this.rnd(-0.3, 0.3), s = this.rnd(40, 130); this.things.push({ id: this.ids++, k: i % 3 ? 'fat' : 'base', x: t.x + cos(a) * t.r * 0.5, y: t.y + sin(a) * t.r * 0.5, vx: cos(a) * s, vy: sin(a) * s, a: 0, r: 4.5 /* round 39: grains, not marbles, at the close camera; food is not by size */, hp: 1, t: 0, got: 0, stuck: false, c: 0 }); } }
  /** Food comes in patches: one put, then a few more beside it. */
  clump(k: Kind, r: number, n: number, put: (k: Kind, r: number) => void) { put(k, r); const a = this.things[this.things.length - 1]; for (let i = 1; i < n; i++) { put(k, r); const b = this.things[this.things.length - 1]; b.x = a.x + this.rnd(-70, 70); b.y = a.y + this.rnd(-70, 70); } }
  near(t: Thing, ks: Kind[], r: number) { let b: Thing | undefined, bd = r; for (const o of this.things) if (o !== t && o.hp > 0 && ks.includes(o.k)) { const d = hypot(o.x - t.x, o.y - t.y); if (d < bd) { bd = d; b = o; } } return b; }
  eat(t: Thing) {
    t.hp = 0; /* round 54: each Coleps of a scattered pack: a burst of food, more for each in a row */ if (t.k === 'coleps' && t.scat) { this.scatN++; this.feed(this.need * 0.03 * min(3, this.scatN), true); this.evs.push({ k: 'scatgulp', x: t.x, y: t.y, n: this.scatN }); }
    // First life: the last purple bacterium (the third) is not digested. It stays.
    if (this.stage === 0 && t.k === 'purple') { this.purples++; if (this.purples >= PURPLES) { this.ending = 0.01; this.me.wrap = 0; this.evs.push({ k: 'merge' }); return; } this.evs.push({ k: 'purple', n: this.purples }); }
    const v = (FOOD[t.k] ?? 1) * (this.has.has('copy') && (t.k === 'base' || t.k === 'fat') ? 1.5 : 1) * (this.has.has('mouth') ? 1.3 * this.up('mouth', 0.1) : 1) * (this.stage === 1 && this.has.has('symb') ? 0.85 : 1) /* round 146: the lodgers keep a share */; if (this.stage === 1) { this.swallow(t.k, v); /* round 43 (Collins: "a little lag"): a swallow costs you some of your way, more for a bigger meal */ const s = 1 - min(0.3, 0.55 * t.r / this.me.r); this.me.vx *= s; this.me.vy *= s; } else this.feed(v, t.k === 'fat'); this.evs.push({ k: 'eat', x: t.x, y: t.y, kind: t.k, r: t.r, c: t.c });
    if (this.stage === 1) this.gene(t.k);
    // Something eaten that stays.
    /* round 58: a spirochete may stay (a guess, and the game says so); a blue-green bacterium stays as your first chloroplast only in a walled cell (Collins: "chloroplast upgrade should only happen when you have cell walls"); more mitochondria and chloroplasts come by their own dividing (Deep.build) */
    if (this.stage === 1 && t.k === 'spiro' && this.rand() < 0.1 && !this.guests.includes('spiro')) { this.guests.push('spiro'); this.evs.push({ k: 'guest', g: 'spiro' }); }
    /* Dec 23 2026: a cell with no mitochondrion yet keeps the first purple bacterium it swallows: its first mitochondrion */ if (this.stage === 1 && t.k === 'purple' && !this.olv('mito')) { this.guests.push('mito'); /* round 63: not symAt, which is the first chloroplast's time for the end card */ this.evs.push({ k: 'guest', g: 'mito' }); }
    if (this.stage === 1 && t.k === 'blue' && !this.olv('chloro')) { if (this.has.has('shell')) { this.guests.push('chloro'); if (this.symAt < 0) this.symAt = this.time; this.evs.push({ k: 'guest', g: 'chloro' }); } else this.evs.push({ k: 'nochloro', x: t.x, y: t.y }); }
  }
  /** Round 42: is there a food vacuole for this? A new bag if you hold fewer than DIGEST.cap, or the newest bag if it is still taking the same food. */
  canSwallow(k: Kind) { if (this.stage !== 1) return true; return this.meals.length < DIGEST.cap || !!this.joins(k); }
  private joins(k: Kind) { const m = this.meals[this.meals.length - 1], spill = (q: Kind) => q === 'fat' || q === 'base'; return m && m.age < DIGEST.join && (m.k === k || (spill(m.k) && spill(k))) ? m : null; }
  /** Wrapped in a bag of your own membrane: a food vacuole. A spill swallowed in one go shares one bag. */
  swallow(k: Kind, v: number) { const m = this.joins(k); if (m) { m.v += v; m.left += v; m.n++; m.age = 0; m.T = DIGEST.base + DIGEST.per * m.v ** 0.7; return; }
    const first = !this.firsts.has('vacuole'); this.firsts.add('vacuole'); const id = this.ids++; this.meals.push({ id, k, v, left: v, T: DIGEST.base + DIGEST.per * v ** 0.7, age: 0, n: 1, fat: k === 'fat' }); this.evs.push({ k: 'vacuole', id, kind: k, first }); }
  /** Digestion: each meal breaks down at a steady rate (twice as fast with lysosomes), and what is broken down is what feeds you. */
  digest(dt: number) { const rate = 1 + 0.4 * this.olv('lyso') /* round 58: lysosomes */; for (const m of this.meals) { m.age += dt; const q = min(m.left, m.v / m.T * dt * rate); m.left -= q; this.feed(q, m.fat); }
    for (const m of this.meals) if (m.left <= 1e-6) { const first = !this.firsts.has('digested'); this.firsts.add('digested'); this.evs.push({ k: 'digested', id: m.id, kind: m.k, first }); } this.meals = this.meals.filter((m) => m.left > 1e-6); }
  /** Round 39: a cell eaten (or killed by your darts) gives its genes. Every n of a kind unlock the next part that kind carries. */
  gene(k: Kind) {
    const s = SOURCE[k]; if (!s || this.stage !== 1) return; const n = this.ate[k] = (this.ate[k] ?? 0) + 1, q = queue(s), i = this.took[k] ?? 0;
    if (i < q.length && n >= s.n * (i + 1)) { const { k: part, lv } = q[i]; this.took[k] = i + 1; this.unlock(part, lv); this.evs.push({ k: 'gene', part, lv, from: k, n }); /* round 58: the whip-to-cilia trade is open */ if (part === 'cilia' && lv === 1 && this.has.has('whip')) this.evs.push({ k: 'ciliagenes' }); }
  }
  /** The genes for a part at a level: it waits for the next division to be fitted. */
  unlock(k: DeepPart, lv = 1) { this.ulv[k] = max(this.ulv[k] ?? 0, lv); if (!this.fresh.includes(k)) this.fresh.push(k); }
  /** How many more of a kind to eat for its next part, and that part; null when it has given all it has. */
  next(k: Kind) { const s = SOURCE[k]; if (!s) return null; const q = queue(s), i = this.took[k] ?? 0; if (i >= q.length) return null; return { ...q[i], left: s.n * (i + 1) - (this.ate[k] ?? 0), of: s.n, got: s.n - (s.n * (i + 1) - (this.ate[k] ?? 0)) }; }
  /** Round 47 (Collins: "Where's the learning? ... build the first piece of it into the play"): a cell copies its nucleus before it splits.
   *  Many single cells (amoebas, Euglenas, most protists) do it the way drawn here: the nucleus stretches and pinches in two inside the cell
   *  (closed mitosis), and the cell splits after, one nucleus in each half. Past this share of the way to a division your nucleus has
   *  copied: two sit inside you until you divide, and the goal at the top shows the same three steps. */
  copy = false;
  feed(v: number, fat: boolean) { const me = this.me; if (fat && this.stage === 1 && this.olv('perox')) v *= 1 + 0.25 * this.olv('perox') /* round 58: peroxisomes burn fat */; me.got += v; if (this.stage === 1) this.mat += v * MAT; if (this.stage === 1 && !this.copy && me.got >= this.need * COPY_AT) { this.copy = true; this.evs.push({ k: 'copy', x: me.x, y: me.y }); } this.dna += v * 0.5; if (fat) me.hp = min(me.max, me.hp + v * 0.3); if (this.stage === 0) me.got = min(me.got, this.need); else if (me.got >= this.need && !this.open && !this.fit && !this.ending) { /* round 50: with the hunter from below on you, the split is slow and you are open */ const rt = this.risers.filter((R) => R.phase === 'up').map((R) => this.things.find((t) => t.id === R.id && t.hp > 0)).find((t) => t && hypot(t.x - me.x, t.y - me.y) < 900); if (rt) { if (this.splitT <= 0) { this.splitT = (rt.boss ? 2.4 : 1.8) * (this.olv('centri') >= 3 ? 0.75 : 1); this.evs.push({ k: 'pinch', boss: !!rt.boss }); } } else if (this.splitT <= 0) this.divide(); } }
  /** The cell divides (only the cell: first life has no divisions now). The daughter waits to be fitted. */
  /** Round 51: a split made under a hunter waits to fit the daughter (and her question) until the hunt is over. */
  fitLater = false; fitAt = -1; fitSince = 0;
  divide(later = false) {
    const me = this.me, was = this.base; this.div++; if (this.stage === 1) this.line?.fore.push({ stage: 'cell', at: PLACES[this.place]?.name ?? 'the water', end: 'Divided', died: false, t: this.time }) /* round 161 */; /* round 138: the first division offers a wild organelle */ if (this.stage === 1 && this.div === 1 && !this.wild.key && this.wild.open.length) this.wild.offer = wildDraft(this.wild.open, this.rand); this.copy = false; me.got = 0; me.hp = me.max; this.dna += 10; this.evs.push({ k: 'divide', stage: this.stage, n: this.div }); /* round 152: a rival stop lived through to a division pays its prize */ if (this.elite) { this.elite = false; this.rare = true; this.bonusMicro += 8; this.evs.push({ k: 'prize' }); } /* round 144: where next; round 152: the route map's ways on, when the run has a map */ if (this.branches && this.stage === 1 && this.div < 4) this.placeOffer = this.map ? (this.div <= this.map.cols ? mapChoices(this.map).map((n) => n.key as PlaceKey) : null) : placeDraw(this.placesOpen, this.place, this.ways, this.rand); /* round 147: and at every division, a choice of parts */ if (this.branches && this.stage === 1) this.draft = draftFor(this, this.rand); if (this.stage === 1 && this.base > was) { const fits = [...new Set(this.things.filter((t) => t.hp > 0 && t.k !== 'kin' && t.k !== 'rival' && t.k !== 'cheat' && t.r <= this.base * this.gulp && t.r > was * this.gulp && hypot(t.x - me.x, t.y - me.y) < 900).map((t) => t.k))]; this.evs.push({ k: 'grown', r: this.base, was, fits }); }
    if (later) { this.fitLater = true; this.fitSince = this.time; } else this.fit = true;
    if (this.scar && this.stage === 1) { this.scar = false; this.scarNext = true; if (!this.risers.some((R) => R.phase !== 'below')) { this.scarNext = false; const a = me.a + PI / 2, q = me.r * 2.1; this.things.push({ id: this.ids++, k: 'kin', x: me.x + cos(a) * q, y: me.y + sin(a) * q, vx: 0, vy: 0, a: me.a, r: me.r * 0.95, hp: 1, t: 0, got: 0, stuck: false, c: 0, ally: true, scar: true } as Thing); this.evs.push({ k: 'scar' }); } }
  }
  /** Fit the daughter: these parts of the cell on her (as many as there is room for, each at the level you have the genes for), and
   *  whether she stays joined to you (one more cell, room for two more). The first life's parts stay as they were. */
  apply(parts: DeepPart[], colony = false) {
    /* round 44: of an either/or pair (EITHER) you keep one: the one you had, else the first one asked for */ for (const g of EITHER) { const inn = parts.filter((k) => g.includes(k)); if (inn.length > 1) { const keep = inn.find((k) => this.has.has(k)) ?? inn[0]; parts = parts.filter((k) => !g.includes(k) || k === keep); } }
    if (colony) this.cells++; for (const i of INVENT[1]) this.has.delete(i.key);
    /* round 58: cilia grow from basal bodies: hundreds of them, centrioles at level 2 */ if (this.olv('centri') < 2) parts = parts.filter((k) => k !== 'cilia');
    /* round 156: and each gene in its place on the cell (slots.ts): so many at the front, the rear, the skin and inside */ for (const k of cellFit(parts.filter((k) => this.ulv[k] && INVENT[1].some((i) => i.key === k)), this.cells, this.form).slice(0, this.room)) { this.has.add(k); this.lvs[k] = this.ulv[k]; }
    /* round 59: the first time cilia grow on you: the game's reward moment (main.ts, DeepView.beat) */ if (this.stage === 1 && this.has.has('cilia') && !this.ciliaSeen) { this.ciliaSeen = true; this.evs.push({ k: 'ciliagot', whip: this.hadWhip }); } this.hadWhip = this.has.has('whip');
    /* round 58: chloroplasts live only in a walled cell */ if (!this.has.has('shell') && this.olv('chloro')) { this.guests = this.guests.filter((g) => g !== 'chloro'); this.evs.push({ k: 'chlorolost' }); }
    const me = this.me; me.max = 6 + 2 * (this.cells - 1) + (this.has.has('shell') ? 2 + (this.lv('shell') >= 2 ? 2 : 0) : 0) + this.olv('golgi') + (this.strain === 'swift' || this.strain === 'sunproof' || this.strain === 'quick' || this.strain === 'whip' || this.strain === 'amoeboid' ? -1 : 0) + this.lifeK + (this.strain === 'crowned' ? 1 : 0); if (this.water >= 4 && this.stage === 1) me.max = min(me.max, 3); me.hp = me.max; this.fresh = []; this.fit = false;
    if (colony) this.evs.push({ k: 'colony' });
    /* round 58: the way out: four divisions made and a colony of COLONY_GOAL; alone, LONE divisions */ if (this.stage === 1 && !this.open && this.div >= 4 && (this.cells >= COLONY_GOAL || this.div >= LONE)) { this.open = true; this.evs.push({ k: 'opened', colony: this.cells >= COLONY_GOAL, cells: this.cells }); /* round 147: the finale: the run drifts to where its kind gather */ if (this.branches && this.place !== 'gather') this.goPlace('gather'); }
  }
  /** What a player who does not think about it would fit: what is on, then what is new, and staying together when there is more than room. */
  /** Round 148 (the stand-in: "make the finale a real climax ... a minute or more and tense, built on what you have"): the finale in stages.
   *  0 the call: one stranger of your kind calls from far off (its pulses, an arrow at the edge). 1 cut off: near it, a pack of Didinia comes
   *  between you, and a giant circles it. 2 courting: stay by it (COURT.range) while it decides; the meter fills (faster with a cold light or a
   *  sense of taste: it reads your light and your scent) and drains when you are driven off; every few seconds more hunters come. 3 it has
   *  chosen you: touch it and hold on to join (the run is won). */
  fin: { stage: 0 | 1 | 2 | 3; mate: number; court: number; wave: number; t: number; bit?: number; /** round 169: half won over, told */ half?: boolean } | null = null;
  courtRate() { return (this.has.has('glow') ? 1.5 : 1) * (this.has.has('taste') ? 1.35 : 1); }
  finale(dt: number) {
    const f = this.fin!, me = this.me; f.t += dt; let m = this.things.find((t) => t.id === f.mate && t.hp > 0);
    if (!m) { const a = this.rand() * TAU, q = f.stage === 0 ? this.rnd(1900, 2300) : 600; this.things.push({ id: this.ids++, k: 'kin', x: me.x + cos(a) * q, y: me.y + sin(a) * q, vx: 0, vy: 0, a: 0, r: me.r * 0.95, hp: 99, t: 0, got: 0, stuck: false, c: 0, mate: true }); m = this.things[this.things.length - 1]; f.mate = m.id; }
    const d = hypot(m.x - me.x, m.y - me.y), big = (r: number, x: number, y: number, hp: number) => this.things.push({ id: this.ids++, k: 'didi', x, y, vx: 0, vy: 0, a: atan2(me.y - y, me.x - x), r, hp, t: 0, got: 0, stuck: false, c: floor(this.rand() * 4) });
    if (f.stage === 0 && d < COURT.cut) { f.stage = 1; const mx = (me.x + m.x) / 2, my = (me.y + m.y) / 2; for (let i = 0; i < COURT.pack; i++) big(this.base * this.rnd(1.45, 1.75), mx + this.rnd(-140, 140), my + this.rnd(-140, 140), 6 + this.div * 2);
      big(this.base * 2.7, m.x + COURT.ring, m.y, 30); this.things[this.things.length - 1].patrol = 0; this.evs.push({ k: 'fin', stage: 1 }); }
    const near = d < m.r + me.r + COURT.range;
    if (f.stage === 1 && near) { f.stage = 2; f.bit = this.time; f.wave = COURT.every; this.evs.push({ k: 'fin', stage: 2 }); }
    /* a bite while you court startles the stranger: the courting goes back (COURT.bite s), so what keeps bites off you (darts, spring threads, a wall, a cold light) counts here */ if (f.stage === 2 && this.harmT > (f.bit ?? 0)) { f.bit = this.harmT; f.court = max(0, f.court - COURT.bite); }
    if (f.stage === 2) { f.court = near ? f.court + dt * this.courtRate() : max(0, f.court - dt * COURT.drain); f.wave -= dt;
      if (f.wave <= 0) { f.wave = COURT.every; const hunters = this.things.filter((t) => t.k === 'didi' && t.hp > 0 && hypot(t.x - me.x, t.y - me.y) < 900).length; if (hunters < COURT.most) for (let i = 0; i < COURT.wave; i++) { const a = this.rand() * TAU; big(this.base * this.rnd(1.4, 1.7), me.x + cos(a) * 650, me.y + sin(a) * 650, 6 + this.div * 2); } }
      /* round 169 (the whole run read as a film: 81 s without a word while the stranger decided) */ if (!f.half && f.court >= COURT.need / 2) { f.half = true; this.evs.push({ k: 'courting' }); }
      if (f.court >= COURT.need) { f.stage = 3; this.evs.push({ k: 'fin', stage: 3 }); } }
  }
  /** Round 148: the stranger waits where it called (once it has chosen you it comes to you); the giant circles it, and hunts only what comes close. */
  finMove(t: Thing, dt: number, d: number): [number, number] | null {
    if (t.mate) { if (this.fin?.stage === 3 && d > this.me.r + t.r) return [(this.me.x - t.x) / d * 70, (this.me.y - t.y) / d * 70]; /* while it decides it keeps near you, slowly: driven off, you have not lost it */ if (this.fin?.stage === 2 && d > COURT.range * 0.6) return [(this.me.x - t.x) / d * 60, (this.me.y - t.y) / d * 60]; return [cos(t.t * 0.6 + t.id) * 10, sin(t.t * 0.5) * 10]; }
    if (t.patrol !== undefined && d > 300) { const m = this.things.find((q) => q.mate && q.hp > 0); if (!m) return null; t.patrol += dt * 0.42; const px = m.x + cos(t.patrol) * COURT.ring, py = m.y + sin(t.patrol) * COURT.ring, q = hypot(px - t.x, py - t.y) || 1; t.a = atan2(py - t.y, px - t.x); return [(px - t.x) / q * 140, (py - t.y) / q * 140]; }
    return null;
  }
  /** Round 147 (the stand-in: "a choice at every division ... two or three parts with real trade-offs ... so builds differ from run to run"):
   *  the parts offered at this division (a new part or a better one); one is taken. */
  draft: DeepPart[] | null = null; /** Round 151: parts the Fossil record has not opened yet (main.ts fills it for a run from the start screen; empty, all are open), and how many cards a division deals. */ shut = new Set<DeepPart>(); cards = 3;
  draftPick(k: DeepPart) { if (!this.draft?.includes(k)) return; this.unlock(k, (this.ulv[k] ?? 0) + 1); this.draft = null; }
  autoFit() { /* round 138: the pilot and the tests keep the first wild organelle offered; players choose on wildScreen, and the children's pages are never offered one */ if (this.wild.offer) wildChoose(this, this.wild.offer[0]); if (this.draft) this.draftPick(this.draft[this.autoPlace % this.draft.length]); if (this.placeOffer) { if (this.map) { const c = mapChoices(this.map); this.goNode(c[this.autoPlace % c.length].id); } else this.goPlace(this.placeOffer[this.autoPlace % this.placeOffer.length]); } if (this.arrive && this.onArrive) this.onArrive(this); this.autoBuild(); const want = [...INVENT[1].map((i) => i.key).filter((k) => this.has.has(k)), ...this.unlocked.filter((k) => !this.has.has(k))], colony = this.cells < 5 /* round 58: a colony is the way to the first sex: always stay together */; this.apply(want, colony); }
  /** Round 143: the cell stage's difficulty, from its start screen: what every harm is multiplied by (Easy 0.6, Normal 1, Hard 1.4). */
  hurtK = 1; /** Round 155: food the green lodgers have made since their last pulse. */ paid = 0;
  /** Round 144: lives the microfossils bought (src/fossils.ts "life"). */ lifeK = 0;
  /** Round 144: the place the cell is in (src/places.ts), the places it has been, the ways on offered after a division, and which are open.
   *  branches: this run offers them (a cell run from its start screen; never the children's page). autoPlace: which way the pilot takes. */
  /** Round 145: each place's own feature (src/places.ts feature): the bloom's rafts of bacteria (each guarded by suctorians), the shallows'
   *  drifting pools of sunlight, open water's current (its heading), and how near the water is remade round you as you arrive. */
  /** Round 146: on a seep now (heat-shock proteins), the cold light's flash and its reload. */ warm = false; flashT = 0; glowCd = 0; /** Round 156: the charged skin's recharge. */ zapCd = 0;
  rafts: { x: number; y: number; r: number }[] = []; pools: { x: number; y: number; r: number; vx: number; vy: number }[] = []; curA = 0; fillMin = 90;
  /** Round 152: the run's route map (src/route.ts), made at its start; the stop just arrived at, whose card is still to show (src/routeev.ts);
   *  and what the map's stops and events change: food a division needs, speed, extra copies, how many hunters, a rare gene at the next
   *  division, the Stentor rising early (a rival stop), and microfossils won on the way. */
  map: Route | null = null; arrive: RNode | null = null; /** the rare card dealt, to mark it */ rareCard: DeepPart | null = null; /** the pilot's answer to a stop's card (main.ts sets it to take the first pick) */ onArrive: ((d: Deep) => void) | null = null; needK = 1; spK = 1; copyK = 0; dangerK = 1; rare = false; elite = false; bonusMicro = 0;
  /** Round 158: the heat modifiers on (src/heat.ts CELL_HEAT), and a feeding ground's richer water (food 1.8x, a fifth less to divide, a quarter more hunters). */ heat: string[] = []; richK = 1;
  goNode(id: number) { const n = mapTake(this.map!, id); this.goPlace(n.key as PlaceKey); this.dangerK = n.kind === 'danger' ? 1.5 : n.kind === 'calm' ? 0.6 : n.kind === 'feast' ? 1.25 : 1; this.richK = n.kind === 'feast' ? 1.8 : 1; if (n.kind === 'danger') this.rare = true; this.elite = n.kind === 'rival'; this.arrive = n.kind === 'way' ? null : n; return n; }
  place: PlaceKey = 'mat'; route: PlaceKey[] = ['mat']; placeOffer: PlaceKey[] | null = null; placesOpen: PlaceKey[] = [...PLACE_START]; ways = WAYS; branches = false; autoPlace = 0;
  /** Round 166 (the stand-in: "a game you can't come back to isn't a full game ... save automatically at each checkpoint or water change, so
   *  Continue resumes the run"): the run as a string, everything it has won and chosen; not the life swimming round you (that is made again
   *  as the place, by fill), nor what is mid-flight (a meal half digested, a lunge, a card's answer). */
  static SKIP = new Set(['things', 'vents', 'evs', 'meals', 'rafts', 'pools', 'risers', 'nibW', 'carcass', 'giant', 'inside', 'onArrive', 'fin', 'view']);
  snap(): string { const o: Record<string, unknown> = {}; for (const [k, v] of Object.entries(this)) { if (Deep.SKIP.has(k) || typeof v === 'function') continue; o[k] = v instanceof Set ? { $set: [...v] } : v; } return JSON.stringify({ v: 1, d: o }); }
  static from(s: string): Deep | null { try { const j = JSON.parse(s); if (j?.v !== 1 || !j.d) return null; const d = new Deep(1), cur = d as unknown as Record<string, unknown>;
    for (const [k, v] of Object.entries(j.d as Record<string, unknown>)) { if (!(k in d) || Deep.SKIP.has(k)) continue; cur[k] = v && typeof v === 'object' && '$set' in (v as object) ? new Set((v as { $set: unknown[] }).$set) : v; }
    d.things = []; d.meals = []; d.evs = []; d.dying = 0; d.me.dashT = 0; d.me.hurt = 0; d.fill(true); return d; } catch { return null; } }
  /** Round 144: on into a place. What is near stays; the rest of the water is made again as that place. */
  goPlace(k: PlaceKey) { this.place = k; this.route.push(k); this.placeOffer = null; const me = this.me; this.things = this.things.filter((t) => t.ally || t.riser || hypot(t.x - me.x, t.y - me.y) < (k === 'clear' ? 160 : 300)); this.rafts = []; this.pools = []; this.vents = []; this.fin = k === 'gather' ? { stage: 0, mate: -1, court: 0, wave: 0, t: 0 } : null /* round 148 */; this.curA = this.rand() * TAU; /* fill adds at most one of a kind a call: the new place is filled to its numbers now, not over the next minute; round 145: and none of it on top of you as you arrive (open water came with a Didinium, two big Paramecia and an amoeba close round the cell) */ this.fillMin = 340; for (let i = 0; i < 30; i++) this.fill(true); this.fillMin = 90; this.evs.push({ k: 'place', place: k }); } /** its name, for the pause menu */ diffName?: string;
  harm(n: number, x: number, y: number, blow: boolean) {
    n *= (blow && this.syns.has('ironwall') ? SYN_K.ironwall : 1) /* round 167 */ * (this.heat.includes('teeth') && blow ? 1.25 : 1) * (this.heat.includes('m:tough') && blow ? 0.8 : 1) /* round 158: heat */ * this.hurtK * PLACES[this.place].hurt * (blow && this.stage ? CELL_FORM[this.form].bite : 1) /* round 157: a star is hard to bite */ * (blow && this.fams.has('urchin') ? FAM.urchin.hurt : 1) /* round 162 */;
    if (this.water >= 1 && this.stage === 1) n *= 1.5; /* round 56: busy water */ const me = this.me; if (this.dying > 0) return; if (blow && me.hurt > 0) return; /* round 138: chalk plates and the spring band stop a bite whole */ if (blow && this.stage === 1 && n > 0 && wildBite(this, x, y)) return;
    /* round 45: spring threads fire at a bite: the biter is shoved off and stunned, the bite does half, then they reload */ if (blow && this.stage === 1 && this.has.has('tricho') && !(me.trc && me.trc > 0)) { const L = this.lv('tricho'), a = atan2(y - me.y, x - me.x); me.trc = [6, 4.5, 3.5][L - 1] * (1 - 0.12 * this.olv('golgi')); n = 0; /* round 45 balance: halving the bite and flinging the hunter far only restarted its attack (bots took twice the bites); now the bite is stopped and the hunter is left stunned near you: the moment to get behind it */ for (const q of this.things) if (q.x === x && q.y === y) { q.stun = 2 + 0.5 * (L - 1); q.t = -2; q.vx += cos(a) * (L > 2 ? 380 : 260); q.vy += sin(a) * (L > 2 ? 380 : 260); } this.evs.push({ k: 'tricho', x: me.x, y: me.y, a }); } /* round 44: a slow eating shows (it used to take life with no sign) */ if (!blow && n > 0 && (x !== me.x || y !== me.y) && this.things.some((q) => q.x === x && q.y === y)) { me.drain = 0.4; me.drainA = atan2(y - me.y, x - me.x); } n *= this.has.has('shell') && blow ? this.lv('shell') >= 3 ? 0.38 : 0.5 : 1; /* round 155 (the stand-in: "the wall flexes and blocks with a ripple"): the wall is seen taking the bite */ if (blow && n > 0 && this.has.has('shell')) this.evs.push({ k: 'wallhit', x, y }); /* round 58: the smooth ER breaks poisons down: a slow harm (a sting, a nibble, being eaten slowly) does less */ if (!blow && this.stage === 1) n *= [1, 0.8, 0.67, 0.5][this.olv('er')]; me.hp -= n; /* round 59 */ if (blow && n >= 0.9 && me.hp > 0) this.knock(x, y); if (blow) { me.hurt = 0.8; const a = atan2(me.y - y, me.x - x); me.vx += cos(a) * 260; me.vy += sin(a) * 260; this.evs.push({ k: 'hurt', x: me.x, y: me.y }); }
    /* round 156: a charged skin: the biter is stunned, the bite still lands, then it charges again */ if (blow && n > 0 && this.stage === 1 && this.has.has('zap') && this.zapCd <= 0) { const L = this.lv('zap'); this.zapCd = (L > 2 ? 3.5 : 7) * (cellKitOn(this.has, 'charge') ? 0.5 : 1); const q = this.things.find((o) => o.x === x && o.y === y) ?? this.things.filter((o) => o.hp > 0 && !o.ally).sort((a, b) => hypot(a.x - x, a.y - y) - hypot(b.x - x, b.y - y))[0]; if (q && hypot(q.x - x, q.y - y) < 200) { q.stun = max(q.stun ?? 0, L > 1 ? 2 : 1.4); this.evs.push({ k: 'zap', x: me.x, y: me.y, tx: q.x, ty: q.y }); } }
    /* round 146: a cold light: a bite makes you flash, and the biter, startled, lets go and stops */ if (blow && n > 0 && this.stage === 1 && this.has.has('glow') && this.glowCd <= 0) { const L = this.lv('glow'); this.flashT = 0.7; this.glowCd = L > 1 ? 3.5 : 5; for (const q of this.things) if (q.x === x && q.y === y) { q.stun = [1.2, 1.7, 2.4][L - 1]; q.t = -1.5; } this.evs.push({ k: 'flash', x: me.x, y: me.y }); }
    /* round 48 */ if (blow && me.hp > 0 && me.hp <= 1) this.close();
    /* round 54: down to your last life: the game notices, and notices again if you get away */ if (n > 0) this.harmT = this.time; if (me.hp > 0 && me.hp <= 1 && this.pipT <= 0 && !this.ending && n > 0) { this.pipT = this.time; this.slowCool = 0; this.close(1.2); this.evs.push({ k: 'lastpip', x: me.x, y: me.y }); }
    /* round 45 (Collins: "a death that reads clearly"): the world holds still while you burst (Deep.dying), then a copy of you drifts on */ if (n > 0) { const q = this.things.find((o) => o.x === x && o.y === y) ?? this.things.filter((o) => o.hp > 0 && !o.ally && ['didi', 'amoeba', 'lacry', 'helio', 'coleps', 'rival', 'cheat'].includes(o.k) && hypot(o.x - x, o.y - y) < 260).sort((a, b) => hypot(a.x - x, a.y - y) - hypot(b.x - x, b.y - y))[0] /* a neck, a ray: the hunter nearest the hit */; this.hitBy = q ? (q.boss ? 'stentor' : q.k) : 'other'; } if (me.hp <= 0) { this.deaths++; this.bursts.push({ t: Math.round(this.time), by: this.hitBy }); this.line?.fore.push({ stage: 'cell', at: PLACES[this.place]?.name ?? 'the water', end: 'burst:' + this.hitBy, died: true, t: this.time }); me.hp = 0; this.dying = DIE; this.evs.push({ k: 'dying', x: me.x, y: me.y, r: me.r, a: me.a }); }
  }
  /** Round 59: a bite knocks a colony cell loose (LOOSE): she is pushed off the far side from the biter, and the colony is one smaller until she joins again. */
  knock(x: number, y: number) { const me = this.me; if (this.stage !== 1 || this.cells < 2 || this.open || this.ending || this.dying > 0 || this.time < this.looseAt || this.things.some((t) => t.loose !== undefined && t.loose > 0)) return;
    this.looseAt = this.time + LOOSE.cool; this.cells--; me.max = max(1, me.max - 2); me.hp = min(me.hp, me.max); const a = atan2(me.y - y, me.x - x) + this.rnd(-0.5, 0.5), q = me.r * 2.7;
    this.things.push({ id: this.ids++, k: 'kin', x: me.x + cos(a) * q, y: me.y + sin(a) * q, vx: cos(a) * LOOSE.push, vy: sin(a) * LOOSE.push, a, r: me.r * 0.82, hp: 1, t: 0, got: 0, stuck: false, c: 0, ally: true, loose: this.gentle ? LOOSE.kidsT : LOOSE.t } as Thing);
    this.evs.push({ k: 'loose', x: me.x + cos(a) * q, y: me.y + sin(a) * q }); }
  /** Round 59: a loose colony cell drifts, slowing; touched in time she joins again; out of time she swims off for good. Gentle: she swims back to you. */
  looseMove(t: Thing, dt: number) { const me = this.me, dx = me.x - t.x, dy = me.y - t.y, d = hypot(dx, dy) || 1; t.t += dt;
    if (t.loose! > 0) { t.loose! -= dt; const k = Math.exp(-dt * 1.6); t.vx *= k; t.vy *= k; if (this.gentle && t.t > 1.2) { /* she swims after you, faster than you swim */ const v = this.speed * 1.25, w = min(1, dt * 3); t.vx += (dx / d * v - t.vx) * w; t.vy += (dy / d * v - t.vy) * w; }
      const [fx, fy] = this.flow(t.x, t.y); t.x += (t.vx + fx) * dt; t.y += (t.vy + fy) * dt; t.a += dt * 0.6;
      if (t.t > 0.8 && d < me.r + t.r + 8 && this.dying <= 0 && !this.ending) { t.hp = 0; t.loose = undefined; this.cells++; me.max += 2; me.hp = min(me.max, me.hp + 1); this.savedCells++; this.evs.push({ k: 'rejoin', x: t.x, y: t.y }); return; }
      if (t.loose! <= 0 || d > SPAN) { /* out of time, or out of reach */ t.loose = -1; t.t = 0; this.lostCells++; this.evs.push({ k: 'lostcell', x: t.x, y: t.y, a: atan2(-dy, -dx) }); } return; }
    /* gone: she swims away and is not seen again */ t.vx -= dx / d * 120 * dt; t.vy -= dy / d * 120 * dt; t.x += t.vx * dt; t.y += t.vy * dt; if (t.t > 12 || d > 1400) t.hp = 0; }
  /** Round 45: after the burst: a copy of you, far off, with half of what you had. */
  /** Round 147 (the stand-in: "a run should end in a win" or a death, the cell stage a game of its own): a run from the start screen carries a
   *  few copies of the cell, fewer in deeper water; the last burst ends it. The children's page and a plain Deep never run out. */
  get copies() { return this.branches && this.stage === 1 ? max(1, COPIES[min(COPIES.length - 1, this.water)] + this.copyK - (this.heat.includes('copy') ? 1 : 0)) /* round 152: a calm stop or a cyst */ : Infinity; }
  get copiesLeft() { return max(0, this.copies - this.deaths); }
  respawn() { const me = this.me; if ((this.water >= 5 && this.stage === 1 && !this.copyK) || this.deaths >= this.copies) { /* round 56: one copy: the run is over; round 147: or the last of a run's copies */ this.lost = true; return; } { this.riser = null; this.splitT = 0; this.inside = null; this.giant = null; this.nextGiant = this.time + 60; me.got *= 0.5; this.meals = []; me.hp = me.max; for (const t of this.things) t.stuck = false; me.x += this.rnd(-1, 1) * 1200; me.y += this.rnd(-1, 1) * 1200; this.things = []; this.vents = []; this.fill(true); this.evs.push({ k: 'burst' });
      /* round 55 (the 10-minute tablet walk: after a burst it took a child 88 s of plain eating to divide again): the copy lands in a cloud of small food, a comeback */ this.feast(); }
  }
  /** Round 55: a cloud of small cells and bacteria round you, all small enough to swallow. */
  feast() { const me = this.me; if (this.stage !== 1) return; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + this.rnd(-0.3, 0.3), q = this.rnd(130, 260); this.things.push({ id: this.ids++, k: 'prey', x: me.x + cos(a) * q, y: me.y + sin(a) * q, vx: 0, vy: 0, a: this.rnd(0, TAU), r: me.r * this.rnd(0.34, 0.46), hp: 4, t: 0, got: 0, stuck: false, c: 0, vis: SEEN, ons: 1 } as Thing); }
    for (let i = 0; i < 26; i++) { const a = this.rnd(0, TAU), q = this.rnd(60, 300); this.things.push({ id: this.ids++, k: 'bact', x: me.x + cos(a) * q, y: me.y + sin(a) * q, vx: this.rnd(-30, 30), vy: this.rnd(-30, 30), a: 0, r: 6, hp: 1, t: 0, got: 0, stuck: false, c: 0 }); }
    this.calm = max(this.calm, this.time + 8); this.evs.push({ k: 'feast' }); }
  addLetters(x: number, y: number, n: number) { for (let i = 0; i < n; i++) this.things.push({ id: this.ids++, k: 'base', x: x + this.rnd(-20, 20), y: y + this.rnd(-20, 20), vx: this.rnd(-40, 40), vy: this.rnd(-40, 40), a: 0, r: 5, hp: 1, t: 0, got: 0, stuck: false, c: floor(this.rand() * 4) }); }
  drop(t: Thing) { if (this.stage === 0) this.addLetters(t.x, t.y, 4); else for (let i = 0; i < 3; i++) this.things.push({ id: this.ids++, k: 'bact', x: t.x + this.rnd(-20, 20), y: t.y + this.rnd(-20, 20), vx: this.rnd(-40, 40), vy: this.rnd(-40, 40), a: 0, r: 6, hp: 1, t: 0, got: 0, stuck: false, c: 0 }); }
}

/** A pilot for the tests: food it can take, away from what can hurt it, and the way out once it is open. It fits each daughter as autoFit does. */
const was = new WeakMap<Deep, { got: number; t: number }>();
/** What the pilot is chasing, since when, and what it gave up on (a small hunter fleeing in circles could hold it forever: round 39). */
const chase = new WeakMap<Deep, { id: number; since: number; skip: Map<number, number> }>();
export function pilot(d: Deep, care = 1): DeepInput {
  const me = d.me, prog = me.got + d.purples * 10, w = was.get(d) ?? { got: -1, t: d.time }; if (abs(prog - w.got) > 0.5) { w.got = prog; w.t = d.time; } was.set(d, w); if (d.time - w.t > 20) care = 0.2; if (d.time - w.t > 26) w.t = d.time; if (d.fit) d.autoFit(); let fx = 0, fy = 0, dash = d.things.some((t) => t.stuck);
  const bad = (t: Thing) => /* round 54 */ ((t.k === 'lacry' || t.k === 'helio' || t.k === 'coleps' || t.k === 'suct' || t.k === 'vamp') && t.r > me.r * (t.k === 'coleps' ? min(d.gulp, COLEPS_ARMOR) : d.gulp) && !(t.shy && t.shy > 0)) || (t.k === 'didi' && t.r > 20 && me.r < t.r * 1.25 && (cos(t.a) * (me.x - t.x) + sin(t.a) * (me.y - t.y)) / (hypot(me.x - t.x, me.y - t.y) || 1) > 0.2) /* round 39: a big hunter is only to be feared from in front, where its mouth is */ || (t.k === 'amoeba' && me.r < t.r * 0.95) || (t.k === 'rival' && t.r > me.r + (d.is('lipid') ? 5 : 0) && !d.has.has('toxin'));
  for (const t of d.things) { const x = t.x - me.x, y = t.y - me.y, q = hypot(x, y) || 1; if (q > d.sight()) continue; if (bad(t) && q < (t.k === 'rival' ? me.r + t.r + 25 : 260) * care) { fx -= x / q * (300 / q); fy -= y / q * (300 / q); } /* round 139: a dash when a hunter is on you is a reflex, careless or not (the careless pilot never dashed, so the dash organelles never acted) */ if (bad(t) && q < 90 && (t.k === 'didi' || t.k === 'amoeba')) dash = true; }
  if (!d.has.has('pump')) for (const v of d.vents) { const x = v.x - me.x, y = v.y - me.y, q = hypot(x, y) || 1; if (q < v.r + me.r + 6) { fx -= x / q; fy -= y / q; } }
  /* round 59: a colony cell knocked loose: swim into her */ const lz = d.things.find((t) => t.loose !== undefined && t.loose > 0 && t.hp > 0); if (lz && care >= 1) { const x = lz.x - me.x, y = lz.y - me.y, q = hypot(x, y) || 1; if (q < 700) return { dx: x / q, dy: y / q, dash: q > 160 && me.breath > 0.6 }; }
  if (hypot(fx, fy) > 0.4) return { dx: fx, dy: fy, dash };
  // In first life it goes for the purple bacteria; in the cell for what gives genes, a little before plain food.
  const worth = (t: Thing) => (FOOD[t.k] ?? 1) * (d.stage === 0 && t.k === 'purple' ? 4 : 1) * (d.stage === 1 && d.next(t.k) ? 1.6 : 1);
  const ch = chase.get(d) ?? { id: -1, since: d.time, skip: new Map<number, number>() }; chase.set(d, ch);
  let best: Thing | undefined, bd = 1e9; for (const t of d.things) { if ((ch.skip.get(t.id) ?? -1) > d.time) continue; const ok = d.open ? t.k === 'kin' : t.r <= me.r * d.gulp && !['cheat', 'kin'].includes(t.k) && !bad(t) && !(t.k === 'rival' && t.r > me.r + (d.is('lipid') ? 5 : 0) && !d.has.has('toxin')); if (!ok || (!d.has.has('pump') && d.vents.some((v) => hypot(t.x - v.x, t.y - v.y) < v.r + me.r + 10))) continue; const q = hypot(t.x - me.x, t.y - me.y) / worth(t); if (q < bd) { bd = q; best = t; } }
  /* round 148: in the finale, the stranger that called (not your own daughter, who is nearer) */ if (d.fin) { const m = d.things.find((t) => t.id === d.fin!.mate && t.hp > 0); if (m) { const x = m.x - me.x, y = m.y - me.y, q = hypot(x, y) || 1; return { dx: x / q, dy: y / q, dash: dash || (q > 400 && me.breath > 0.6) }; } }
  if (best && best.id !== ch.id) { ch.id = best.id; ch.since = d.time; } else if (best && d.time - ch.since > 8) { ch.skip.set(best.id, d.time + 15); ch.id = -1; }
  if (!best) return { dx: cos(d.time * 0.05 + 1), dy: sin(d.time * 0.07), dash };
  const x = best.x - me.x, y = best.y - me.y, q = hypot(x, y) || 1; return { dx: x / q, dy: y / q, dash: dash || ((best.k === 'prey' || best.k === 'purple') && q < 140 && me.breath > 0.5) };
}
