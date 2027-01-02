/**
 * The four ages of the sea, and when each body part first turns up in the rocks. An animal can give you only the parts its age has:
 * nothing in the Ediacaran garden hunts, so nothing there has a harpoon to give. The dates are from the fossil record where it has one,
 * and the note says "a guess" where it does not (a soft part that leaves no fossil, or one of the game's own inventions).
 */
import type { PartKey, Tier } from './data';

export type Age = 0 | 1 | 2 | 3;
export interface AgeInfo { title: string; when: string; line: string; film: string }
export const AGES: Record<Age, AgeInfo> = {
  0: { title: 'The Ediacaran garden', when: 'Before 539 million years ago', film: 'a_garden', line: 'The first animals: soft, quilted, lying on the mat or standing in it like fronds. They soak up food, scrape the mat and drift. Almost nothing hunts.' },
  1: { title: 'The Cambrian begins', when: '539 to 521 million years ago', film: 'a_burrow', line: 'Something starts to dig. Burrows go down into the mud, and the first hard parts turn up all at once: tiny spines, plates, tubes and hooks. Being eaten has begun to matter.' },
  2: { title: 'The arms race', when: '521 to 485 million years ago', film: 'a_eyes', line: 'Eyes. Once animals can see each other, everything changes fast: jointed legs and jaws, grasping arms, shells that roll up, and the first giants that hunt by sight.' },
  3: { title: 'The Ordovician', when: '485 to 443 million years ago', film: 'ordovician', line: 'The sea fills up again, fuller than ever. Sea scorpions hold prey in pincers, straight-shelled giants float on gas in their shells, and the first fish with teeth are here.' },
};
/** The age a sea belongs to, from its date. */
export const ageOf = (t: Pick<Tier, 'ma'>): Age => t.ma > 539 ? 0 : t.ma > 521 ? 1 : t.ma > 485 ? 2 : 3;

/** [the age it first appears in, what the rocks say]. Trophies come from beating a terror, not from an age. */
export const PART_AGE: Record<PartKey, [Age, string]> = {
  /* round 156 */ crest: [0, 'Speculative: no crest like it is known from any Cambrian fossil.'], sail: [0, 'Speculative: sails like this are known only from much later animals.'], spinneret: [0, 'Speculative: silk is known from land animals, much later.'],
  /* round 162 */ coil: [1, 'Speculative: no constricting worm is known.'], skirt: [1, 'Speculative: no clamping skirt is known.'], melon: [2, 'Speculative: no Cambrian animal is known to echolocate.'],
  lure: [1, 'A guess: no lure is known from any Cambrian fossil.'], shovel: [0, 'Burrows deepen at the start of the Cambrian, 539 million years ago.'], web: [1, 'Velvet worms glue their prey; their Cambrian kin may have.'],
  pore: [0, 'Fronds like Charnia, 570 million years ago, seem to have taken food in through their skin.'],
  rasp: [0, 'Kimberella scraped fans of marks into the mat 555 million years ago: the oldest known grazing.'],
  slime: [0, 'Soft bodies with nothing to hide behind. Slime leaves no fossil: a guess.'],
  cilia: [0, 'Beating hairs are older than animals; the first larvae swam with them.'],
  muscle: [0, 'Kimberella crept on a muscular foot.'],
  gut: [0, 'Ikaria, 555 million years ago, may be the first animal with a gut that runs right through it.'],
  plate: [0, 'Cloudina built tubes of stacked lime cones 550 million years ago, the first animal skeleton. Some have bore holes in them.'],
  venom: [0, 'Auroralumina, 560 million years ago, is the oldest known cnidarian: the family of jellyfish and their stinging cells.'],
  guard: [0, 'Polyps on a stem, like Auroralumina\'s. That they guarded each other is a guess.'],
  bristle: [0, 'Yilingia, 550 million years ago, was segmented and crawled. Its bristles are a guess.'],
  hairs: [0, 'Touch is older than sight. When it began is a guess.'],
  pigment: [0, 'Colour leaves almost no fossil: a guess.'],
  flagellum: [0, 'A single whip is how cells swam long before animals.'],
  probo: [1, 'Burrows called Treptichnus, 539 million years ago, mark the start of the Cambrian: something pushed down into the mud.'],
  hooks: [1, 'Protohertzina\'s grasping spines, 535 million years ago, are the oldest known hunting tools.'],
  spine: [1, 'The small shelly fauna: tiny spines and plates all through the rock from about 535 million years ago.'],
  quills: [1, 'Chancelloriids wore hollow star-shaped spines from early in the Cambrian.'],
  valve: [1, 'The first animals with two hinged valves, early lamp shells and their kin, by about 530 million years ago.'],
  limb: [1, 'Jointed limbs that grab, feel and walk came with the first arthropods. Trilobites, about 521 million years ago, are the oldest whose bodies were preserved.'],
  leg: [1, 'Worms on soft legs, the lobopodians, by about 525 million years ago.'],
  ribbon: [1, 'A fin fold along the body, like an arrow worm\'s. When it began is a guess.'],
  spot: [1, 'A spot that tells light from dark comes before eyes that see shapes. When is a guess.'],
  mine: [1, 'The game\'s invention, given to the first tube dwellers.'],
  nose: [1, 'Smell leaves no fossil: a guess.'],
  lateral: [1, 'A line that feels the water move, as arrow worms and fish have. When it began is a guess.'],
  adrenal: [1, 'The game\'s invention.'],
  eye: [2, 'The first compound eyes, on trilobites and others, by 521 million years ago.'],
  gnath: [2, 'Jaws on the legs, as trilobites had, from about 521 million years ago.'],
  mandible: [2, 'Mandibles, the jaws of crustaceans and insects, are known from the middle Cambrian.'],
  feeler: [2, 'Antennae, with the first arthropods, about 520 million years ago.'],
  comb: [2, 'Filter combs on the legs of early arthropods, 518 million years ago.'],
  grasp: [2, 'Great-appendage arthropods and radiodonts in Chengjiang, 518 million years ago.'],
  flaps: [2, 'The swimming flaps of radiodonts, 518 million years ago.'],
  tail: [2, 'Haikouichthys, 518 million years ago, had a fin.'],
  gill: [2, 'Feathery gills on the legs of early arthropods, 518 million years ago.'],
  heart: [2, 'Fuxianhuia, 518 million years ago, keeps the oldest known heart and blood vessels.'],
  pouch: [2, 'Kunmingella, 518 million years ago, carried its eggs under its shell: the oldest known brood care.'],
  stalk: [2, 'Eyes on stalks, on radiodonts and Opabinia, from 518 million years ago.'],
  enroll: [2, 'Trilobites rolled up from early in their history.'],
  cone: [2, 'The ring-shaped mouth of the radiodonts, 518 million years ago.'],
  lens: [2, 'Camera eyes, like a fish\'s, on Haikouichthys and Nectocaris.'],
  tentacle: [2, 'Nectocaris had two long arms, 508 million years ago; what it was is argued about.'],
  siphon: [2, 'Jellyfish swim by squeezing water out; Burgessomedusa, 505 million years ago.'],
  helmet: [2, 'Hurdia\'s huge head shield, 508 million years ago.'],
  glow: [2, 'Light leaves no fossil: a guess.'],
  ram: [2, 'The game\'s invention, after the horned shields of later trilobites.'], dart: [2, 'The game\'s invention.'], club: [2, 'The game\'s invention.'], lash: [2, 'The game\'s invention.'], smash: [2, 'The game\'s invention, after the claws of later shrimp.'],
  popper: [2, 'The game\'s invention, after the pistol shrimp.'], blade: [2, 'The game\'s invention.'], spray: [2, 'The game\'s invention.'], boom: [2, 'The game\'s invention.'],
  arc: [2, 'The game\'s invention.'], shock: [2, 'Electric organs are far younger than this: the game\'s invention.'],
  chamber: [3, 'The first chambered shells come at the very end of the Cambrian; in the Ordovician they float up into giants.'],
  pincer: [3, 'Sea scorpions like Pentecopterus, 467 million years ago, held prey in pincers.'],
  paddle: [3, 'Sea scorpions swam with a back pair of legs flattened into paddles.'],
  shears: [3, 'Conodonts had the oldest known teeth; the toothed kinds spread in the Ordovician.'],
  leech: [3, 'Jawless fish fed with their mouths. Feeding by suction is a guess.'],
  ink: [2, 'Nectocaris, 508 million years ago, has been read as an early squid relative; fossil ink is only known from much later, so an ink sac this early is a guess. (Round 17: it opened in the Ordovician, the last sea, so the counter to crushing jaws was missing for the whole run.)'],
  maw: [0, ''], greatarm: [0, ''], lenses: [0, ''], sieve: [0, ''], fluke: [0, ''],
};
/** Parts that first turn up in this age. */
export const newIn = (a: Age) => (Object.keys(PART_AGE) as PartKey[]).filter((k) => PART_AGE[k][0] === a && PART_AGE[k][1]);
