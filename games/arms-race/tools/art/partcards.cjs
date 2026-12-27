/**
 * Round 148 (the stand-in: the division's choice cards "all look the same ... each card should show its part big and clear on the cell, the
 * way a roguelike shows its relic or card art"): one painting per part of the cell stage (src/partcards.ts), the part itself large and plain,
 * on the same glassy cell as the wild organelles. Drawn FREE on Collins's ChatGPT plan (chatgpt.cjs -> the Station's draw-cli.js).
 *   node tools/art/partcards.cjs [--only mouth,whip]      writes public/art/pc_<key>.webp (512 x 512)
 */
require('../../../../tools/rfab-key.cjs'); // the RFab key as Windows holds it now (repo tools/rfab-key.cjs)
const fs = require('fs'), path = require('path'), sharp = require('C:/Users/Merry/dev/reality-fabricator/reality-fabricator-backend/node_modules/sharp'), CHATGPT = require('./chatgpt.cjs');
const OUT = path.join(__dirname, '..', '..', 'public', 'art'), RAW = path.join(__dirname, 'raw');
const LOOK = 'Seen through a dark-field microscope: one single translucent living single-celled organism, glassy teal-green cytoplasm with a violet nucleus and small organelles inside, glowing softly against deep dark blue-black water, a few tiny out-of-focus particles. Breathtaking, richly detailed painted illustration in the style of a top-quality animated nature film, centered, the whole cell in frame, filling most of the picture. No text, no labels, no frame.';
const SHOW = 'The one feature named here is the subject of the picture: large, bold, unmistakable, filling much of the frame and lit to stand out, so a player knows it at a glance from a small card. No words, no labels.';
const W = {
  cilia: 'Its whole outline is fringed with thousands of fine glassy beating hairs, rippling in waves like wind over grass, each hair clearly seen.',
  whip: 'From its rear, one single very long whip-like flagellum, three times the length of the cell, lashing in a big S-curve, the water swirling behind it.',
  pseudo: 'Its body is soft and shapeless, pouring out into three big fat rounded lobes of flowing cytoplasm that reach forward like grasping fingers around a smaller cell.',
  eyespot: 'At its front, one big bright blood-red eyespot, a cup of red pigment with a shining lens over it, catching a beam of light from above.',
  vacuole: 'In its middle, one large clear round water bubble with a star of fine canals radiating out from it like spokes, the bubble swelling, about to squeeze out a jet of water.',
  darts: 'From its front skin a volley of long thin glowing yellow-green harpoon threads is firing forward, straight and fast like arrows, their tips dripping poison.',
  shell: 'It is enclosed in a thick hard armoured wall, like a polished amber-brown shell with ridges and seams, the soft cell visible inside it.',
  tricho: 'Just under its skin, a dense ring of tiny loaded spring capsules, and from one side a hundred of them have just fired, a burst of straight white needle threads shoving a predator away.',
  rays: 'Long straight stiff glassy spines radiate from it in every direction like a starburst, each spine beaded with sticky droplets, a small food particle stuck to one.',
  taste: 'At its front, two long delicate sensing feelers curve forward, their tips glowing faint gold where they taste the water, a thin trail of scent drifting toward them.',
  veil: 'It is clinging to a much bigger cell and has thrown a wide thin glistening veil of membrane over it like a cloak, the big cell beginning to dissolve under the veil.',
  mouth: 'At its front, a big open mouth: a deep funnel-shaped gullet lined with rows of beating hairs, a food particle being swept down into it, the mouth the clear centre of the picture.',
  gas: 'Its body is packed with dozens of pale-blue glinting hollow spindle-shaped gas bubbles stacked like a honeycomb, buoyant, floating upward.',
  symb: 'Its body is full of many bright green round algae cells living inside it, glowing green in a shaft of sunlight shining down on it.',
  glow: 'It is bursting with cold blue-green bioluminescent light from sparks under its skin, a bright halo lighting the dark water around it.',
  /* round 156 */
  jet: 'At its rear, one big clear swollen water bag with a narrow nozzle, squirting a powerful jet of water backward in a bright plume of bubbles, the cell shooting forward.',
  zap: 'Its whole outline crackles with bright golden electric charge, and one jagged lightning arc leaps from its skin to a small predator cell beside it, which recoils stunned.',
  lure: 'At its front, one amber glowing pore leaking a trail of golden sugar grains drifting ahead, and many tiny bacteria streaming in toward the sweet trail.',
  heat: 'It sits beside a glowing hot seep in the sea floor, its rim glowing ember-orange and full of glowing orange granules, shimmering heat around it.',
};
const only = (process.argv[process.argv.indexOf('--only') + 1] || '').split(',').filter((k) => W[k] && process.argv.includes('--only'));
(async () => { if (!CHATGPT.ready()) throw new Error('the ChatGPT route is not ready (see chatgpt.cjs)'); fs.mkdirSync(RAW, { recursive: true });
  const keys = only.length ? only : Object.keys(W); let bad = 0;
  await Promise.all(keys.map(async (k) => { try { const r = await CHATGPT.draw(`${LOOK} ${SHOW} ${W[k]}`, '1:1'); fs.writeFileSync(path.join(RAW, 'pc_' + k + '.webp'), await sharp(r.buf).webp({ quality: 92 }).toBuffer());
    await sharp(r.buf).resize(512, 512, { fit: 'cover' }).webp({ quality: 86 }).toFile(path.join(OUT, 'pc_' + k + '.webp')); console.log('pc_' + k, 'via', r.via); } catch (e) { bad++; console.log('pc_' + k, 'FAILED', e.message.slice(0, 200)); } }));
  process.exit(bad ? 1 : 0); })();
