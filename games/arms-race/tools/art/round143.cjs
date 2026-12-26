/**
 * Round 143: the Cambrian's floor hunters (src/lurk.ts) painted, after round 142 drew them in flat vector (the stand-in: "a flat salmon stick
 * with red line-hooks laid over painted scenery"; the worm's heave "a plain brown dome"). Drawn by draw.cjs like every animal (free on the ChatGPT
 * plan, cut from green): node tools/art/draw.cjs --only x_snapstalk,x_snapcrown,x_heave
 * The snapstalk is an imagined animal (lurk.ts says so in its words), so these are painted for the game, not from a fossil.
 */
const STYLE = 'Breathtaking, richly detailed painted illustration in the style of a top-quality animated feature film: glistening wet skin, strong warm key light from above with a cool blue rim light, deep shading, a crisp clean outline.';
exports.FLOOR = [
  ['x_snapstalk', '9:16', `The stalk of an imagined sea-floor hunter, WITHOUT its head: one tall muscular stalk standing straight up, filling the picture from top to bottom, about one tenth as wide as it is tall, ringed with soft fleshy bands, warm ochre-brown at the base fading to coral pink at the top, with faint darker maroon stripes along it. Its top end is cut flat and clean. At the bottom it spreads into a holdfast of thick root-like fingers gripping the ground. Seen from the side. ${STYLE}`],
  ['x_snapcrown', '1:1', `The head of an imagined sea-floor hunter, seen from the side, facing UP: a fleshy rounded bulb the size of a fist at the bottom centre of the picture, crowned with nine long curved arms that fan upward and outward like a grasping hand half open, each arm ringed with small bands and ending in a sharp hooked claw curling inward. Coral pink and warm ochre with darker maroon bands, the hook tips translucent ivory. No stalk below the bulb. ${STYLE}`],
  ['x_heave', '16:9', `A wide low mound of golden ochre sea-floor sand and grey-brown mud bulging up from the flat ground, seen from the side, about four times as wide as it is tall, cracking open at its crest with a dark jagged split, sand grains and small pebbles sliding down its sides, a few tiny puffs of silt lifting from the cracks. Painted like a sunlit Cambrian sea floor. ${STYLE}`],
];
/** Round 143 (the 17:31 directions: "flesh out parts that you can have organs and choices around ... speculative biology is fine"): three new
 *  parts for the Cambrian editor, each with a move seen in play (src/organs.ts). Drawn as every part is (pale, tinted later): p_<key>_0. */
exports.PARTS = [
  ['lure_0', 'a decoy lure: a thin flexible stalk rising from the skin, ending in a plump round glowing bulb with two dark false-eye spots on it and a frilly fringe, like the lure of an anglerfish, seen from the side'],
  ['shovel_0', 'a digging scoop: a broad curved shovel-shaped plate of hard shell with a serrated front edge and three blunt digging claws, like the front of a mole cricket, seen from the side'],
  ['web_0', 'a net gland: a fat round gland with a short nozzle at its tip, ringed with muscle, a strand of sticky silky thread coiled out of the nozzle, like the slime papilla of a velvet worm, seen from the side'],
];
