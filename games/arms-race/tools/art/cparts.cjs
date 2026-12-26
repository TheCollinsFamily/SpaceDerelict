/**
 * Round 149 (the stand-in: the Cambrian's "draft of body parts at each moult ... with art cards like the cell's"): one painting per body part the
 * moult can offer (src/sim.ts shedFor: mouths, weapons, senses, limbs, armour), in the style of the mutation cards (tools/art/mutations.cjs),
 * the part itself the subject. Drawn FREE on Collins's ChatGPT plan (chatgpt.cjs -> the Station's draw-cli.js), a few at a time.
 *   node tools/art/cparts.cjs [--only eye,claw] [--missing]      writes public/art/pk_<key>.webp (420 x 420)
 */
require('../../../../tools/rfab-key.cjs'); // the RFab key as Windows holds it now (repo tools/rfab-key.cjs)
const fs = require('fs'), path = require('path'), sharp = require('C:/Users/Merry/dev/reality-fabricator/reality-fabricator-backend/node_modules/sharp'), CHATGPT = require('./chatgpt.cjs');
const OUT = path.join(__dirname, '..', '..', 'public', 'art'), RAW = path.join(__dirname, 'raw');
/* the parts, read from src/data.ts: p('key', 'Group', 'Name', cost, 'does', 'where', 'science' */
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'data.ts'), 'utf8'), PARTS = [];
for (const m of src.matchAll(/^  p\('(\w+)', '(\w+)', '((?:[^'\\]|\\.)*)', \d+, '((?:[^'\\]|\\.)*)', '(?:[^'\\]|\\.)*', '((?:[^'\\]|\\.)*)'/gm)) PARTS.push({ key: m[1], group: m[2], name: m[3].replace(/\\'/g, "'"), does: m[4].replace(/\\'/g, "'"), sci: m[5].replace(/\\'/g, "'") });
const GROUPS = ['Mouths', 'Weapons', 'Senses', 'Movement', 'Defense'];
const prompt = (p) => `A strange invertebrate sea animal of the Cambrian whose one striking feature is its ${p.name.toLowerCase()}: ${p.does} ${p.sci} The ${p.name.toLowerCase()} is the subject of the picture: large, bold, unmistakable and lit to stand out, so a player knows it at a glance on a small card; the rest of the animal is secondary. The scene is in the Cambrian sea, half a billion years ago: strange invertebrate animals only, no modern fish, no humans, no plants. Richly painted, realistic natural history illustration, like a top-quality animated feature film; one clear subject that fills the square frame and reads at a small size; dark deep-teal water behind it, dramatic warm rim light from above, deep shading. No text, no border, no frame.`;
const arg = (k) => process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : '';
let keys = PARTS.filter((p) => GROUPS.includes(p.group)).map((p) => p.key); if (arg('--only')) keys = arg('--only').split(',');
if (process.argv.includes('--missing')) keys = keys.filter((k) => !fs.existsSync(path.join(OUT, 'pk_' + k + '.webp')));
(async () => { if (!CHATGPT.ready()) throw new Error('the ChatGPT route is not ready (see chatgpt.cjs)'); fs.mkdirSync(RAW, { recursive: true }); let bad = 0, i = 0; console.log(keys.length, 'parts');
  const one = async (k) => { const p = PARTS.find((q) => q.key === k); try { const r = await CHATGPT.draw(prompt(p), '1:1'); fs.writeFileSync(path.join(RAW, 'pk_' + k + '.webp'), await sharp(r.buf).webp({ quality: 92 }).toBuffer());
    await sharp(r.buf).resize(420, 420, { fit: 'cover' }).webp({ quality: 84 }).toFile(path.join(OUT, 'pk_' + k + '.webp')); console.log('pk_' + k, 'via', r.via); if (r.via !== 'codex') console.log('  NOT FREE:', r.via); } catch (e) { bad++; console.log('pk_' + k, 'FAILED', e.message.slice(0, 200)); } };
  const lanes = Array.from({ length: 8 }, async () => { while (i < keys.length) await one(keys[i++]); }); await Promise.all(lanes); process.exit(bad ? 1 : 0); })();
