/**
 * Round 152 (the stand-in: "a map screen that shows the whole run ahead as a branching path, with node types the player plans around ...
 * each type needs its own icon and a painted look"): the paintings of the route map (src/route.ts). A medallion for each kind of stop in
 * each game (rt_c_<kind> the cell, rt_s_<kind> the Cambrian) and a picture for each strange place's event (ev_<key>, src/routeev.ts).
 * Same style as the unlock tree's cards (tools/art/treecards.cjs). Drawn FREE on Collins's ChatGPT plan (chatgpt.cjs -> draw-cli.js).
 *   node tools/art/routecards.cjs [--only rt_c_calm,ev_virus] [--missing]      writes public/art/<key>.webp (420 x 420)
 */
require('../../../../tools/rfab-key.cjs'); // the RFab key as Windows holds it now (repo tools/rfab-key.cjs)
const fs = require('fs'), path = require('path'), sharp = require('C:/Users/Merry/dev/reality-fabricator/reality-fabricator-backend/node_modules/sharp'), CHATGPT = require('./chatgpt.cjs');
const OUT = path.join(__dirname, '..', '..', 'public', 'art'), RAW = path.join(__dirname, 'raw');
const SEA = 'The scene is in the Cambrian sea, half a billion years ago: strange invertebrate animals only, no modern fish, no humans, no plants.';
const CELL = 'The scene is a drop of ancient seawater seen under a microscope, half a billion years ago: single-celled life only, glassy and translucent, no animals, no humans.';
const STYLE = 'Richly painted, realistic natural history illustration, like a top-quality animated feature film; one clear subject centred in the square frame that reads at a small size, as on a round medallion; dark water behind it, dramatic rim light, deep shading. No text, no letters, no numbers, no border, no frame.';
const CARDS = {
  rt_c_way: [CELL, 'A drop of shallow water with a few ordinary single cells drifting over a soft bacterial mat, teal and calm, an inviting open path ahead.'],
  rt_c_danger: [CELL, 'A swarm of fierce predatory ciliates, barrel-shaped Didinium with their snouts, closing in around one small glowing golden organelle floating at the centre like a treasure; tense, red-tinged light.'],
  rt_c_calm: [CELL, 'A single cell resting in a still, sunlit pool of clear water, a soft healing golden-green glow around it, gentle light shafts, utterly peaceful.'],
  rt_c_strange: [CELL, 'A strange speculative-biology scene: glittering virus particles and loose glowing strands of DNA drifting around a cell, violet and cyan light, eerie and wondrous.'],
  rt_c_rival: [CELL, 'A huge trumpet-shaped Stentor ciliate looming out of the dark below, its crown of cilia whirling, enormous compared with the tiny cell before it; menacing amber light.'],
  rt_c_bought: [CELL, 'A newly found place in the microscopic water: a warm seep glowing orange through a bacterial mat, golden light, a sense of a rare new place opened up.'],
  rt_s_way: [SEA, 'An ordinary Cambrian sea floor in soft teal light with sponges and a few small arthropods, an open path stretching ahead.'],
  rt_s_danger: [SEA, 'A hunting ground: several fierce Anomalocaris-like predators circling, with one rare glowing body part (a strange luminous claw) drifting among them as a prize; tense red light.'],
  rt_s_calm: [SEA, 'A sheltered quiet corner of the Cambrian sea among tall sponges and soft algae, a single small animal resting in warm gentle light, peaceful.'],
  rt_s_strange: [SEA, 'A strange speculative-biology sight in the Cambrian sea: an eerie glowing purple microbial mat and bizarre drifting life forms nobody has a fossil of, wondrous and unsettling.'],
  rt_s_rival: [SEA, 'An ancient giant apex predator of the Cambrian sea, scarred, huge and old, with great spined grasping limbs, emerging from shadow; awe and dread.'],
  rt_s_bought: [SEA, 'A newly opened Cambrian sea glowing golden: a rare sunlit basin full of unfamiliar creatures, a sense of a new place unlocked.'],
  /* round 158: the feeding ground */
  rt_c_feast: [CELL, 'A rich feeding ground in the microscopic water: dense golden-green clouds of tiny bacteria and algae cells, thick as a meadow, with a small cell feeding in the middle and dark hunters at the edges.'],
  rt_s_feast: [SEA, 'A Cambrian plankton bloom: water thick with glowing green algae and shoals of tiny swimming larvae, a small animal grazing through it, larger shapes lurking at the edge of the bloom.'],
  ev_virus: [CELL, 'A single cell with a giant virus clamped to its membrane, injecting a glowing strand of genes into it; the cell half accepting, half resisting.'],
  ev_drift: [CELL, 'A burst dead cell spilling loose rings and strands of glowing DNA into the water, and a living cell nearby drawing a few strands into itself.'],
  ev_lodger: [CELL, 'A single cell that has swallowed a green alga which is still alive inside it, glowing green in a bubble within the cell, the cell lit faintly by its light.'],
  ev_cyst: [CELL, 'An old dormant cyst, a hard dark shell half buried in mud, cracked open with a faint living glow inside, a small cell approaching it.'],
  ev_fluke: [SEA, 'A strange Cambrian sea creature with a tiny parasitic worm-like fluke riding on its head, glowing faintly, whispering to it; eerie and uncanny.'],
  ev_husk: [SEA, 'A huge empty moulted exoskeleton of a giant Cambrian predator lying hollow on the sea floor, a small animal peering inside it.'],
  ev_mat: [SEA, 'A glowing, pulsing mat of ancient bacteria on the Cambrian sea floor in strange colours, tempting and toxic, a small grazing animal beside it.'],
  /* round 153: two more events */
  ev_spiro: [CELL, 'A round single-celled protist with corkscrew-shaped spiral bacteria stuck along its edge, lashing like oars and driving it through the water.'],
  ev_polyps: [SEA, 'A small armoured Cambrian arthropod on the sea floor with a cluster of tiny pale stinging polyps, like little sea anemones, growing on its back.'],
  ev_twin: [SEA, 'A translucent egg of a Cambrian sea creature on the sea floor whose embryo has split into two tiny twins curled side by side inside it.'],
  /* round 160: the stops an earlier pick leaves on the map */
  ev_bloomout: [CELL, 'A single cell swollen from inside with a dense glowing cloud of parasitic bacteria multiplying within it, pressing against its membrane, about to burst out.'],
  ev_flukeout: [SEA, 'A small Cambrian animal with a parasitic worm-like fluke on its head, the fluke straining toward a much larger predator swimming close by in the dim water.'],
  /* round 159: four more events a game */
  ev_broth: [CELL, 'A giant single cell burst open, its insides hanging in the water as a glowing cloud, swarms of tiny bacteria rushing in, a small cell approaching to feed.'],
  ev_snare: [CELL, 'A stalked suctorian protist standing on a thin stalk, its hollow straw-like tentacles stuck into a smaller round cell and drinking from it.'],
  ev_swarm: [CELL, 'A dense fog of countless tiny rod-shaped bacteria filling the water like a cloud, a single larger cell at its edge about to go in.'],
  ev_mate: [CELL, 'Two single cells of the same kind pressed together, their membranes opening into one bridge between them, glowing strands of genes passing across.'],
  ev_carcass: [SEA, 'The whole dead body of a giant Cambrian predator lying on the sea floor, untouched, a small animal and a few scavengers approaching it warily.'],
  ev_crevice: [SEA, 'A small Cambrian animal caught by a giant predator\'s spiny grasping limb and pinned against a rock with a narrow crack in it, struggling to escape.'],
  ev_upwell: [SEA, 'Cold dark water welling up from a deep trench in the Cambrian sea, a column thick with drifting plankton and food, a small animal at its edge, blue cold light.'],
  /* round 168: three more trade-offs at sea (the stand-in: "a carcass, a toxic bloom, or a burrow with an egg") */
  ev_redtide: [SEA, 'A toxic algal bloom turning the Cambrian sea a murky rust red, dead small animals drifting in the red water, thick with food, a small animal at its edge hesitating.'],
  ev_burrow: [SEA, 'A round burrow hole in the Cambrian sea floor mud, one large pale glowing egg resting just inside it, the shadow of the burrow owner deeper in the dark tunnel.'],
  ev_vent: [SEA, 'A hot spring seeping up through the Cambrian sea floor, shimmering warm water and orange bacterial mats around it, a small animal feeding in the warmth.'],
  ev_clutch: [SEA, 'A clutch of translucent round eggs of another Cambrian animal stuck to a rock, tiny embryos visible inside, a small animal looking at them, no parent in sight.'],
};
const arg = (k) => process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : '';
let keys = Object.keys(CARDS); if (arg('--only')) keys = arg('--only').split(','); if (process.argv.includes('--missing')) keys = keys.filter((k) => !fs.existsSync(path.join(OUT, k + '.webp')));
(async () => { if (!CHATGPT.ready()) throw new Error('the ChatGPT route is not ready (see chatgpt.cjs)'); fs.mkdirSync(RAW, { recursive: true }); let bad = 0, i = 0; console.log(keys.length, 'cards');
  const one = async (k) => { const [where, what] = CARDS[k]; try { const r = await CHATGPT.draw(`${what} ${where} ${STYLE}`, '1:1'); fs.writeFileSync(path.join(RAW, k + '.webp'), await sharp(r.buf).webp({ quality: 92 }).toBuffer());
    await sharp(r.buf).resize(420, 420, { fit: 'cover' }).webp({ quality: 84 }).toFile(path.join(OUT, k + '.webp')); console.log(k, 'via', r.via); if (r.via !== 'codex') console.log('  NOT FREE:', r.via); } catch (e) { bad++; console.log(k, 'FAILED', e.message.slice(0, 200)); } };
  const lanes = Array.from({ length: 3 }, async () => { while (i < keys.length) await one(keys[i++]); }); await Promise.all(lanes); process.exit(bad ? 1 : 0); })();
