require('../../../../tools/rfab-key.cjs'); // the RFab key as Windows holds it now, not as this process was started with (repo tools/rfab-key.cjs)
/** Round 41 (Collins, on the cell stage: "come on man this doesnt look nice ... we can do way better"): the painted cells of the deep past.
 *  Each is drawn as if through a dark-field microscope, on pure black, so the black can be turned into see-through (the brighter a pixel,
 *  the more solid): the cells come out glassy and lit at the rim, and the painted mat shows through them.
 *    node tools/art/cells.cjs draw [names]    two takes of each (all at once) into tools/art/raw/cl_<name>_<take>.webp
 *    node tools/art/cells.cjs cut name=take ... cut the chosen take into public/art/cl_<name>.webp
 *  Key from RFAB_API_KEY, never written here. No quality field: the model matters, not the tier. */
const fs = require('fs'), path = require('path'), sharp = require('C:/Users/Merry/dev/reality-fabricator/reality-fabricator-backend/node_modules/sharp');
const API = 'https://api.rfab.ai', key = (process.env.RFAB_API_KEY || '').trim(), RAW = path.join(__dirname, 'raw'), OUT = path.join(__dirname, '..', '..', 'public', 'art'), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LOOK = 'Seen from directly above through a dark-field microscope: a pure black background, the single cell floating in the middle with empty black all round it, lit from the side so its edges glow with a bright thin rim of light and its body is glassy and translucent, every fine inner detail crisp. A breathtaking, richly detailed natural-history painting of a real microscope photograph, the look of a top nature documentary. Only this one cell, whole, centered, as large as fits with a margin of black round it. No other cells, no particles, no text, no scale bar, no frame.';
const RIGHT = 'Its long axis lies exactly horizontal and its front end points to the RIGHT.';
const J = {
  me: `A round, plump single eukaryotic cell, like a large amoeboid protist drawn in a soft circle: a thin glowing pale aqua membrane, clear glassy cytoplasm tinted soft teal, full of tiny bright granules, small lipid droplets, faint folds of endoplasmic reticulum and a few small vesicles, all evenly spread. The middle of the cell is clear: NO nucleus, nothing big in the middle. Perfectly round outline.`,
  nucleus: 'One single cell nucleus on its own, perfectly round: a glowing lilac and violet double membrane dotted with pores, inside it soft clouds of chromatin and one bright dense nucleolus slightly off centre. Glassy and translucent.',
  prey: `A Paramecium caudatum, the slipper-shaped ciliate: a long smooth slipper body with a groove along one side to the mouth, covered all over in a dense fur of fine short glowing cilia, two star-shaped contractile vacuoles, a large kidney-shaped macronucleus, many small food vacuoles; glassy pale silver-blue. ${RIGHT}`,
  alga: `A Euglena gracilis: a slender spindle-shaped green cell, packed with many bright emerald-green disc-shaped chloroplasts, a clear pale nucleus in the middle, a vivid red eyespot at the front end, a faint spiral stripe on its flexible pellicle. No flagellum. ${RIGHT}`,
  foram: 'A living planktonic foraminiferan seen from above: a spiral shell of round bubble-like chambers growing larger in a coil (like Globigerina), cream, ivory and pale gold, finely pitted with pores, glassy, with many long thin glowing threads of reticulopodia and fine needle spines radiating straight out all round it like a starburst.',
  amoeba: 'An Amoeba proteus: a big irregular grey-lilac glassy cell flowing out in several broad rounded blunt pseudopods (false feet), granular cytoplasm streaming inside, a clear outer layer at the edge, one round pale nucleus, a contractile vacuole, a few food vacuoles.',
  didi: `A Didinium nasutum, the predatory ciliate: a barrel-shaped body, warm amber and honey-brown, glassy, with two bright girdles of glowing cilia round its middle and its back, and at the front a short snout (proboscis) ending in a dark round mouth with a ring of tiny stiff rods. Menacing, a hunter. ${RIGHT}`,
  purple: `A single purple bacterium (alphaproteobacterium, the ancestor of mitochondria): a plump capsule-shaped rod, glowing rich violet and magenta, with folded inner membranes visible inside like ripples, a bright rim. ${RIGHT}`,
  bact: `A single small rod-shaped bacterium: a smooth capsule, glowing pale olive and yellow-green, translucent, a few faint granules inside and a few fine short pili. ${RIGHT}`,
  /* Round 41 (Collins: first life should be "a modification of the other art style"): the load-in's protocell, its fat droplets and the parasite strand. */
  proto: 'A primitive protocell from the origin of life: one perfectly round, empty, glassy lipid vesicle, a soft bubble with a thin glowing pale aqua double membrane (a faint second inner layer just inside the outer one), the inside clear and almost empty, a few tiny bright specks of fatty acid and a faint warm amber haze in it. No nucleus, no organelles, no strand inside. Perfectly round outline.',
  lipid: 'One small round droplet of oil (a lipid micelle) floating in water: glassy, warm honey and pale gold, softly glowing at its rim, a few tinier droplets merged into its surface, translucent. Perfectly round.',
  cheat: `A short loose strand of RNA on its own, a single glowing crimson and rose ribbon twisted into a gentle helix, folding back on itself into a small hairpin loop at one end, finely detailed bases along it like the rungs of a twisted ladder. Thin and long, wavy. ${RIGHT}`,
  /* Round 53 (Collins: "a massive lack of diversity of threats at the cell stage, it's basically only those bottle-looking things across sizes"): the other hunters of that water. */
  dilep: `A Dileptus anser, the predatory ciliate: a long slender flask-shaped body, its front third drawn out into a long tapering curved proboscis like a swan's neck lined with a row of tiny glowing poison darts (toxicysts), a string of small bead-like macronuclei down the body, a row of contractile vacuoles along the back, glassy pale cream and rose gold, fine cilia all over. Menacing, a hunter. ${RIGHT}`,
  lacry: `A Lacrymaria olor, the swan ciliate: a plump teardrop-shaped body, glassy pale aqua and jade green, with spiral rows of fine cilia, its narrow front end drawn out into a thin flexible neck ending in a small knob of a head ringed with a crown of longer cilia. Menacing, a hunter. ${RIGHT}`,
  helio: 'An Actinophrys sol, the sun animalcule: a perfectly round foamy cell full of small clear bubbles, pale gold and ivory, with many long, perfectly straight, stiff, needle-thin glowing rays (axopods) radiating evenly all round it like a starburst, tiny sticky beads along the rays.',
  coleps: `A Coleps hirtus, the armoured ciliate: a small barrel-shaped cell covered in an armour of calcium plates set in neat rows like a tiny pineapple or a woven basket, olive, bronze and amber, three short sharp spines at the back end, a ring of bristles round the mouth at the front. Menacing, it hunts in packs. ${RIGHT}`,
  stentor: `A Stentor coeruleus, the giant trumpet ciliate: a huge trumpet- or horn-shaped cell, vivid blue and turquoise with fine darker blue stripes running its length, the wide open crown of the trumpet ringed with a band of long glowing cilia spiralling into a dark mouth, a long chain of bead-like macronuclei inside, the body tapering to a narrow foot. The wide crown end points to the RIGHT, the narrow foot to the left.`,
  blue: `A short chain of five round cyanobacteria cells joined in a gently curved bead string (like Anabaena), glowing blue-green and turquoise, glassy, each bead with a faint darker centre. ${RIGHT}`,
};
const api = async (p, b) => { const r = await fetch(API + p, { method: b ? 'POST' : 'GET', headers: { 'X-API-Key': key, 'Content-Type': 'application/json' }, body: b && JSON.stringify(b) }), t = await r.text(); if (!r.ok) throw new Error(`${p} HTTP ${r.status} ${t.slice(0, 200)}`); return JSON.parse(t); };
async function draw(n, take) {
  let r = await api('/api/image-generation/generate', { prompt: `${J[n]} ${LOOK}`, modelId: 'seegen:gpt-image-2.5-sunburst', aspectRatio: '1:1', imageCount: 1, saveToGallery: false, nsfw: false, async: true });
  if (r.jobId) for (let i = 0, id = r.jobId; ; i++) { if (i > 150) throw new Error('timed out'); await sleep(4000); let q; try { q = await api('/api/image-generation/job/' + id); } catch (e) { continue; } const s = q.job || q; if (s.status === 'completed') { r = s.result || s.responseData; break; } if (s.status === 'failed') throw new Error(JSON.stringify(s.error).slice(0, 200)); }
  let u = r.imageUrl || (r.images && r.images[0]) || r.url; if (u && typeof u === 'object') u = u.url || u.imageUrl; const d = u.startsWith('data:') ? Buffer.from(u.split(',')[1], 'base64') : Buffer.from(await (await fetch(u.startsWith('http') ? u : API + u)).arrayBuffer());
  await sharp(d).webp({ quality: 92 }).toFile(path.join(RAW, `cl_${n}_${take}.webp`)); console.log('drew', n, take);
}
/** Black to see-through: alpha is the brightest channel (lifted a little so the glassy body still holds), colour divided back out. */
async function cut(n, take) {
  const { data, info } = await sharp(path.join(RAW, `cl_${n}_${take}.webp`)).removeAlpha().raw().toBuffer({ resolveWithObject: true }), W = info.width, H = info.height, o = Buffer.alloc(W * H * 4);
  let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let i = 0, j = 0; i < data.length; i += 3, j += 4) { const r = data[i], g = data[i + 1], b = data[i + 2], m = Math.max(r, g, b); let a = m < 14 ? 0 : Math.min(1, ((m - 14) / 241) ** 0.8 * 1.25); if (a > 0) { o[j] = Math.min(255, r / a); o[j + 1] = Math.min(255, g / a); o[j + 2] = Math.min(255, b / a); o[j + 3] = Math.round(a * 255); }
    if (a > 0.18) { const x = (j / 4) % W, y = Math.floor(j / 4 / W); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  const pad = 6; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W - 1, x1 + pad); y1 = Math.min(H - 1, y1 + pad);
  await sharp(o, { raw: { width: W, height: H, channels: 4 } }).extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 }).resize({ width: 512, height: 512, fit: 'inside' }).webp({ quality: 86, alphaQuality: 95, effort: 6 }).toFile(path.join(OUT, `cl_${n}.webp`));
  console.log('cut', n, take, 'box', x1 - x0 + 1, 'x', y1 - y0 + 1);
}
(async () => {
  const [cmd, ...a] = process.argv.slice(2);
  if (cmd === 'draw') { if (!key) throw new Error('RFAB_API_KEY is not set'); const b0 = (await api('/api/tokens/balance')).tokenBalance, names = a.length ? a : Object.keys(J);
    await Promise.all(names.flatMap((n) => [1, 2].map(async (take) => { for (let k = 0; k < 3; k++) try { await draw(n, take); return; } catch (e) { console.log(n, take, e.message); await sleep(5000); } })));
    console.log('tokens spent', b0 - (await api('/api/tokens/balance')).tokenBalance); }
  else if (cmd === 'cut') for (const s of a) { const [n, take] = s.split('='); await cut(n, take || 1); }
})();
