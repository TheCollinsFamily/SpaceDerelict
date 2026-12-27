/**
 * Round 151 (the stand-in: "each unlock has a painted card like the moult cards"): the paintings of the Fossil record's unlock tree
 * (src/fossils.ts FOSSIL_BOONS / MICRO_BOONS, art: 'mt_<key>') that have no part or place picture of their own. Same style as the moult cards
 * (tools/art/cparts.cjs). Drawn FREE on Collins's ChatGPT plan (chatgpt.cjs -> the Station's draw-cli.js).
 *   node tools/art/treecards.cjs [--only lights,egg] [--missing]      writes public/art/mt_<key>.webp (420 x 420)
 */
require('../../../../tools/rfab-key.cjs'); // the RFab key as Windows holds it now (repo tools/rfab-key.cjs)
const fs = require('fs'), path = require('path'), sharp = require('C:/Users/Merry/dev/reality-fabricator/reality-fabricator-backend/node_modules/sharp'), CHATGPT = require('./chatgpt.cjs');
const OUT = path.join(__dirname, '..', '..', 'public', 'art'), RAW = path.join(__dirname, 'raw');
const SEA = 'The scene is in the Cambrian sea, half a billion years ago: strange invertebrate animals only, no modern fish, no humans, no plants.';
const CELL = 'The scene is a drop of ancient seawater seen under a microscope, half a billion years ago: single-celled life only, glassy and translucent, no animals, no humans.';
const STYLE = 'Richly painted, realistic natural history illustration, like a top-quality animated feature film; one clear subject that fills the square frame and reads at a small size; dark deep-teal water behind it, dramatic warm rim light from above, deep shading. No text, no letters, no numbers, no border, no frame.';
const CARDS = {
  /* round 158: body plans (Cambrian) and starting shapes (cell) */
  bp_serpent: [SEA, 'A long, thin, many-segmented Cambrian sea serpent-like arthropod swimming in a sinuous S-curve, slim but clearly bodied, with small paired flaps along its flanks.'],
  bp_crawler: [SEA, 'A broad flat Cambrian arthropod crawling on the sea floor on many rows of short jointed legs, its head under a wide pale armoured shield.'],
  bp_torpedo: [SEA, 'A tall streamlined Cambrian swimmer with fin-like swimming lobes along its sides and a long tapering snout, speeding through open water.'],
  cf_rod: [CELL, 'A long rod-shaped single cell, a glassy capsule twice as long as wide, with a whip-like flagellum at one end.'],
  cf_star: [CELL, 'A star-shaped single cell with five stiff pointed arms, like a radiolarian, glassy and spiky.'],
  cf_flat: [CELL, 'A wide flat disc-shaped single cell gliding over a bacterial mat, seen from above, thin and broad like a pancake.'],
  cf_tail: [CELL, 'A single cell with a long drawn-out tapering tail behind its round body, like a comet, darting forward.'],
  lights: [SEA, 'Three small Cambrian sea creatures side by side, each showing off one glowing or colourful body part: a bioluminescent lantern organ glowing blue-green, a decoy lure on a stalk with false eyes, and a patch of bright shimmering pigment cells; a large camera-like eye glints among them.'],
  grip: [SEA, 'A Cambrian sea creature with an array of grasping limbs: curling tentacles, spiny grasping arms, strong pincers, and a sticky silk net strung between them, reaching out toward the viewer.'],
  odd: [SEA, 'A bizarre speculative-biology Cambrian creature armed with strange weapons: a crackling organ throwing a blue electric arc, a cloud of drifting spore mines, a snapping claw with a burst of shock water, and visible rings of sound pulsing from a drum-like organ.'],
  more: [SEA, 'A Cambrian sea creature splitting out of its old translucent skin, the empty moulted skin floating behind it, and four different new body parts budding from its fresh soft body, each one glowing faintly.'],
  sea1: [SEA, 'A wide view of a muddy, dim Cambrian sea floor with strange arthropods and worms, soft olive-green light, a sense of a new unexplored place opening up.'],
  sea2: [SEA, 'A wide view of a deep Cambrian basin with fine dark shale mud, odd sponges and spiny creatures drifting in cold blue water, a sense of a new unexplored place opening up.'],
  sea3: [SEA, 'A wide view of a sunlit shallow Cambrian sea with sandy ripples and trilobites crowding the floor, warm golden water, a sense of a new unexplored place opening up.'],
  yolk: [SEA, 'A single large translucent Cambrian egg with a rich glowing golden yolk inside and the tiny curled embryo of a strange invertebrate animal, resting on the sea floor.'],
  egg: [SEA, 'A clutch of several translucent glowing eggs of a strange Cambrian sea animal, nestled together on the sea floor, embryos visible inside each one.'],
  cfeed: [CELL, 'A single-celled protist spreading a wide translucent feeding veil around a larger cell, and another cell with long sticky radiating rays with food particles stuck to them.'],
  codd: [CELL, 'A single-celled protist with strange organelles: silvery gas vacuoles that make it float, green sun-fed symbiotic algae packed inside it, and a tough reddish heat-proof outer skin, near a warm shimmering vent.'],
  cmore: [CELL, 'A single cell in the middle of dividing into two, its inner organelles sorting into both halves, four different glowing organelles visible, a sense of rich choice.'],
  look: [CELL, 'A single cell with fine sensing hairs feeling the water around it, faint currents and trails shown leading off in three different directions.'],
  muscle: [SEA, 'A Cambrian sea creature whose one striking feature is a powerful bundle of striking muscle in its body, visible through translucent skin, coiled and tensed, about to lash forward in a lightning-fast strike.'],
  life: [CELL, 'A single cell with a thick, layered, glistening protective membrane, light refracting through its several layers, tough and resilient.'],
};
const arg = (k) => process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : '';
let keys = Object.keys(CARDS); if (arg('--only')) keys = arg('--only').split(','); if (process.argv.includes('--missing')) keys = keys.filter((k) => !fs.existsSync(path.join(OUT, 'mt_' + k + '.webp')));
(async () => { if (!CHATGPT.ready()) throw new Error('the ChatGPT route is not ready (see chatgpt.cjs)'); fs.mkdirSync(RAW, { recursive: true }); let bad = 0, i = 0; console.log(keys.length, 'cards');
  const one = async (k) => { const [where, what] = CARDS[k]; try { const r = await CHATGPT.draw(`${what} ${where} ${STYLE}`, '1:1'); fs.writeFileSync(path.join(RAW, 'mt_' + k + '.webp'), await sharp(r.buf).webp({ quality: 92 }).toBuffer());
    await sharp(r.buf).resize(420, 420, { fit: 'cover' }).webp({ quality: 84 }).toFile(path.join(OUT, 'mt_' + k + '.webp')); console.log('mt_' + k, 'via', r.via); if (r.via !== 'codex') console.log('  NOT FREE:', r.via); } catch (e) { bad++; console.log('mt_' + k, 'FAILED', e.message.slice(0, 200)); } };
  const lanes = Array.from({ length: 3 }, async () => { while (i < keys.length) await one(keys[i++]); }); await Promise.all(lanes); process.exit(bad ? 1 : 0); })();
