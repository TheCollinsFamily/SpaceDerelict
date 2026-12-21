/**
 * The pictures of round 14: seventeen new parts, fourteen of them weapons, in three forms each (p_<part>_0 to _2). All of them stand on the skin
 * by their lower edge, so one drawing rule fits them all. draw.cjs draws them.
 */
const B = 'standing upright, the fleshy base along the BOTTOM, rising to the TOP';
const P = {
  ram: ['one thick blunt heavy conical ramming horn of dense ridged bone', 'one wide double-pronged forked horn like that of a rhinoceros beetle', 'one broad flat hammer-like bony ram with a scarred blunt face'],
  club: ['one short muscular stalk ending in a heavy round bony club studded with knobs', 'one short muscular stalk ending in a spiked mace ball with short thick points all round', 'one flexible jointed stalk ending in a flat heavy bony paddle hammer'],
  lash: ['one long thin muscular whip-like tentacle in an S curve, its tip covered in tiny stinging cells', 'a bundle of three long thin whip tentacles splitting from one base', 'one long segmented whip tail ending in a sharp curved scorpion-like sting'],
  dart: ['one fleshy launcher tube with a sharp barbed bony harpoon dart loaded and sticking out of the top', 'one fleshy launcher with three thin needle darts sticking out of the top side by side', 'one thick fleshy launcher with one massive heavy toothed harpoon head sticking out of the top'],
  quills: ['a low fleshy pad with a dense fan of fifteen long sharp striped porcupine quills', 'a low fleshy pad with a fan of seven thick heavy dagger-like quills', 'a low fleshy pad with a dense tuft of thin barbed quills with swollen venom bulbs at their bases'],
  smash: ['one folded mantis shrimp raptorial arm cocked to strike, with a heavy round polished club at its elbow', 'one folded mantis arm cocked to strike, ending in a row of long sharp spear spikes', 'one massive short armored arm ending in a huge round boulder-like fist of shell'],
  popper: ['one oversized pistol shrimp snapping claw, open and cocked, a round plug on the movable finger', 'a pair of slim pistol shrimp snapping claws side by side, both open', 'one gigantic swollen pistol shrimp claw with a deep round socket between the fingers'],
  blade: ['one long curved scythe-like bony blade with a razor edge', 'one long flat saw blade with rows of teeth on both edges, like a sawfish rostrum', 'two parallel short curved razor blades side by side on one base'],
  spray: ['one swollen gland with two pointed nozzles at the top, dripping an amber corrosive drop', 'one swollen gland with one long aiming nozzle like a bent spout at the top', 'one wide gland covered in many open steaming pores'],
  leech: ['one round lamprey-like sucker mouth on a short thick neck, opened toward the TOP, with rings of small teeth', 'three small sucker mouths on three short necks from one base', 'one large muscular sucker disc on a short neck with a soft folded rim and no teeth'],
  boom: ['one large smooth bulbous melon-like sound organ with ringed folds and a round concave front membrane at the top', 'one low organ with a row of five round taut drum membranes', 'one long trumpet-shaped fleshy horn opening wide at the top'],
  mine: ['one short stalk carrying a cluster of three ripe round spiky buds ready to fall off', 'one short stalk carrying one very large round ripe spiky bud', 'one short stalk carrying a cluster of nine small round sticky berries'],
  guard: ['one round sea anemone with a ring of short thick stinging tentacles, on a small foot', 'two small fierce hydra polyps with toothed mouths, side by side on one foot', 'one armored barnacle-like polyp with four plates half open and a thin grasping arm inside'],
  arc: ['a cluster of four tall thin antenna-like conducting filaments with smooth round knobs at their tips, a faint glow on the knobs', 'one thick coiled spiral filament with a round knob on top', 'a wide fan of eight short glassy prongs with bright knobs'],
  muscle: ['one thick bulging bundle of striated muscle with white tendons at both ends, anatomical, clean, no blood', 'one long slim bundle of muscle strands twisted like a rope, with tendons, anatomical, clean, no blood', 'one massive double-lobed muscle block with a thick tendon band around the middle, anatomical, clean, no blood'],
  adrenal: ['one small plump bean-shaped gland with branching vessels over its surface, anatomical, clean, no blood', 'two small linked teardrop glands joined by one vessel, anatomical, clean, no blood', 'one ring-shaped gland with a dark hollow middle and vessels radiating out, anatomical, clean, no blood'],
  nose: ['one fleshy rosette-shaped smell organ of many thin red folded leaves around a dark slit, like the olfactory rosette of a shark', 'one pair of short flared tubular nostrils of soft red flesh on a small base', 'one short stalk carrying a wide feathery red fan of fine smelling hairs'],
  valve: ['one large closed clam-like ribbed shell valve, domed, seen from the side', 'one large scallop-like fan-shaped shell valve with deep ridges ending in points', 'one thick dark glossy smooth mussel-like shell valve'],
};
/** What a body can be covered with (c_, whole bodies in gray: the skin gives them color), what can lie over it (p_shell_, seen from the side), and what can repeat along it (p_side_). */
const COVERS = {
  goo: 'clear glassy jelly like a comb jelly, see-through, with a pale branching gut, round organs and thin bright canals showing inside, thick wet rim light',
  rings: 'deep soft fleshy rings all along it like a velvet worm, about twenty-five rings, each ring set with a row of small round warts',
  scales: 'rows of large overlapping leaf-shaped armor scales, like the Cambrian animal Wiwaxia, all pointing to the left, each scale ribbed lengthwise',
  armor: 'about thirteen broad stiff glossy overlapping armor segments, like the back of a trilobite or a giant centipede, each with a raised rounded edge and a deep dark gap before the next',
  knobs: 'thick rugged hide like that of a crocodile or a sea star, with big raised knobs and bony plates with net patterns, set in three lengthwise rows',
};
const SHELLS = {
  shield: 'one large crescent-shaped trilobite head shield, seen exactly from the side, domed, rounded at the RIGHT, with a raised rim and one very long cheek spine sweeping back to the LEFT along the bottom, no eyes, no legs, empty shell',
  fold: 'one large folded two-sided carapace like that of the Cambrian arthropods Canadaspis and Odaraia, like a taco upside down, seen exactly from the side, smooth with fine growth lines, a small pointed beak at the RIGHT, its lower edge gently curved, empty shell, no animal in it',
  dome: 'one high domed shell like a limpet or a tortoise shell, seen exactly from the side, wide and low, flat open lower edge, strong ribs running from the top to the edge, empty shell',
  spiral: 'one heavy coiled snail-like spiral shell, seen exactly from the side, ribbed, the coil at the LEFT and the open end at the lower RIGHT, empty shell, no animal in it',
  hood: 'one huge long pointed helmet-like head carapace like that of the Cambrian radiodont Titanokorys or Cambroraster, seen exactly from the side, its long point toward the RIGHT, a broad rounded back edge at the LEFT, a net-like surface pattern, empty shell',
  cone: 'one long straight cone-shaped nautiloid shell lying level, the sharp point at the LEFT and the wide open end at the RIGHT, with evenly spaced growth bands, empty shell, no animal in it',
};
const SIDES = {
  lobe: 'one single soft swimming flap like those along the body of Anomalocaris, a long rounded triangle hanging straight down, broad attached edge along the TOP, its tip at the BOTTOM leaning to the left, strengthening rays in it',
  leg: 'one single jointed armored trilobite walking leg hanging straight down, attached at the TOP, its claw tip at the BOTTOM, with a comb-like feathery gill branch beside it on the left',
  frond: 'one single branching frond like a fern or a sea pen, hanging straight down, its thin stem attached at the TOP, side branches dividing again and again into finer branches',
  spike: 'one single very long thin curved bony spine, attached at the TOP by a wider base, sweeping down and to the LEFT to a fine point, ridged near the base',
};
/** Trophies: what a terror leaves to whoever beats it (src/terror.ts). One picture each, p_<key>. */
const TROPHIES = {
  maw: 'one huge round mouth seen from the side and a little from the front, a thick wrinkled ring of flesh opening to the RIGHT, lined with several circles of big inward-curved spiny teeth, deep dark red inside',
  greatarm: 'one enormous segmented radiodont grasping arm, standing upright and curling forward at the top, thick plated segments, a long sharp spine on the inner side of every segment',
  lenses: 'one huge round compound eye on a short thick stalk, standing upright, its dome made of thousands of tiny glittering hexagonal lenses, dark amber',
  sieve: 'one wide curtain of long fine baleen-like comb bristles hanging from a curved bony bar, standing upright like a fan, pale ivory',
  fluke: 'one huge muscular two-lobed tail fluke like that of a whale, seen exactly from the side, standing upright, thick at the base, ridged',
};
module.exports = { COVERS, TROPHIES: Object.entries(TROPHIES).map(([k, w]) => [k, w + ', ' + B]), PARTS: [...Object.entries(SHELLS).map(([k, w]) => ['shell_' + k, w]), ...Object.entries(SIDES).map(([k, w]) => ['side_' + k, w])].concat(Object.entries(P).flatMap(([k, l]) => l.map((w, i) => [k + '_' + i, w + ', ' + (['muscle', 'adrenal'].includes(k) ? 'compact, seen from the side' : B)]))) };
