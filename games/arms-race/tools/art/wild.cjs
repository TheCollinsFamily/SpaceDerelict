/**
 * Round 138 (Dec 25 2026): the five wild organelles of the cell stage (src/wild.ts), one painting each, shown round on the card that offers them
 * at the first division. Drawn FREE on Collins's ChatGPT plan (chatgpt.cjs -> the Station's draw-cli.js), all five sent at once.
 *   node tools/art/wild.cjs [--only scint,myo]      writes public/art/w_<key>.webp (512 x 512)
 */
require('../../../../tools/rfab-key.cjs'); // the RFab key as Windows holds it now (repo tools/rfab-key.cjs)
const fs = require('fs'), path = require('path'), sharp = require('C:/Users/Merry/dev/reality-fabricator/reality-fabricator-backend/node_modules/sharp'), CHATGPT = require('./chatgpt.cjs');
const OUT = path.join(__dirname, '..', '..', 'public', 'art'), RAW = path.join(__dirname, 'raw');
const LOOK = 'Seen through a dark-field microscope: one single translucent living single-celled organism, glassy teal-green cytoplasm with a violet nucleus and small organelles inside, glowing softly against deep dark blue-black water, a few tiny out-of-focus particles. Breathtaking, richly detailed painted illustration in the style of a top-quality animated nature film, centered, the whole cell in frame, filling most of the picture. No text, no labels, no frame.';
const W = {
  scint: 'Just under its skin, a ring of a dozen tiny bags glowing bright electric blue, and the cell is giving off a sudden burst of cold blue light that lights up the water all round it, like a breaking wave at night.',
  muco: 'Along its edge, little pale-green sacs under the skin, and behind it a big soft cloud of glistening pale-green slime streaming out into the water, thick and sticky.',
  hapto: 'From its front, one very long thin golden thread uncoiling in a loose spiral and reaching far out, its tip wrapped round a small round food particle, reeling it in.',
  cocco: 'It wears three large round plates of white chalk on its outside, each one an oval shield finely ridged like a cartwheel, and one plate cracked and breaking off, falling away.',
  myo: 'Inside it, a long pink coiled spring-like band runs from end to end, tightly wound, and the cell has just snapped away, a faint pink streak in the water behind it showing how fast it moved.',
};
const only = (process.argv[process.argv.indexOf('--only') + 1] || '').split(',').filter((k) => W[k] && process.argv.includes('--only'));
(async () => { if (!CHATGPT.ready()) throw new Error('the ChatGPT route is not ready (see chatgpt.cjs)'); fs.mkdirSync(RAW, { recursive: true });
  const keys = only.length ? only : Object.keys(W); let bad = 0;
  await Promise.all(keys.map(async (k) => { try { const r = await CHATGPT.draw(`${LOOK} ${W[k]}`, '1:1'); fs.writeFileSync(path.join(RAW, 'w_' + k + '.webp'), await sharp(r.buf).webp({ quality: 92 }).toBuffer());
    await sharp(r.buf).resize(512, 512, { fit: 'cover' }).webp({ quality: 86 }).toFile(path.join(OUT, 'w_' + k + '.webp')); console.log('w_' + k, 'via', r.via); } catch (e) { bad++; console.log('w_' + k, 'FAILED', e.message.slice(0, 200)); } }));
  process.exit(bad ? 1 : 0); })();
