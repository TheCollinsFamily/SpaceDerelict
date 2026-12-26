require('../../../../tools/rfab-key.cjs'); // the RFab key as Windows holds it now, not as this process was started with (repo tools/rfab-key.cjs)
/**
 * Draws what stands between the backdrop and the player, through the RFab API, all at once, and cuts it out into public/art:
 *   mi_<sea>  the middle distance, a strip of terrain      fl_<sea>  the painted sea floor
 *   s_<name>  things standing on the floor                 f_<name>  food     u_puff  the cloud that blood, ink and sand are made of
 * node tools/art/layers.cjs [names]      draws what is missing (or the names given, again); uncut pictures stay in tools/art/raw
 * node tools/art/layers.cjs --key        only cuts. The key comes from RFAB_API_KEY, never from here.
 */
const fs = require('fs'), path = require('path'), sharp = require('C:/Users/Merry/dev/reality-fabricator/reality-fabricator-backend/node_modules/sharp');
const API = 'https://api.rfab.ai', key = (process.env.RFAB_API_KEY || '').trim(), RAW = path.join(__dirname, 'raw'), OUT = path.join(__dirname, '..', '..', 'public', 'art'), args = process.argv.slice(2), only = args.filter((a) => a[0] !== '-'), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Each sea: what stands in its middle distance, and what its floor is made of. */
const SEAS = {
  garden: ['soft rounded mounds covered in wrinkled olive-brown microbial mat, with a few tall pale quilted feather-like fronds on stalks', 'a wrinkled leathery carpet of ochre and olive-brown microbial mat with elephant-skin texture over pale sand'],
  whitesea: ['low sandy dunes and pale mats with groves of rose-pink quilted feather-like fronds, warm gold light', 'rippled golden sand under a bumpy mustard microbial mat, with round prints and soft dimples'],
  mud: ['churned lumpy clay banks riddled with burrow holes and collapsed mat', 'churned yellow-brown clay full of small burrow holes, worm casts and torn scraps of mat'],
  phosphate: ['low crusted terraces and pale cream knobs of phosphate rock', 'cream and rust-orange phosphate crust with tiny shells and nodules'],
  china: ['green-gold banks of fine mud with tall soft ribbons of dark algae and slender sponges', 'fine smooth golden-tan mud with scattered sponge needles and small shells'],
  qingjiang: ['smooth violet silt hills with thin stalks and pale goblet-shaped sponges', 'smooth fine grey-violet silt with faint ripples'],
  greenland: ['black jagged slate ledges with cold blue barrel-shaped sponges', 'dark blue-grey slate mud with flat broken slabs'],
  reef: ['a wall of white and rose-pink stacked vase-shaped and cup-shaped calcareous sponges with arches', 'white carbonate sand with broken pink and cream cup sponges and small shells'],
  emu: ['sunlit pale boulders and stands of golden-brown algae on clean sand', 'bright clean pale sand with neat ripples, small shells and pebbles'],
  xiaoshiba: ['dark rounded mudbanks matted with stringy brown algae', 'olive-brown soft mud with dark strands of algae'],
  guanshan: ['low ochre sandbanks crowded with vase-shaped sponges and short stalked cup animals', 'yellow-brown sandy mud with clusters of small oval lamp shells'],
  burgess: ['the foot of a huge limestone cliff with blocks and ledges carrying tall yellow tube sponges', 'blue-grey layered shale mud with flat slabs and limestone pebbles'],
  kaili: ['stepped terraces of grey-gold shale with many thin stalked vase-shaped animals', 'grey-gold flaky shale silt with small plates'],
  spence: ['dark shale swells with scattered pale sponges and rounded boulders, dusty teal light', 'brown-grey silt with trilobite shells, small round plates and cracks'],
  marble: ['dark green-grey boulders and deep gullies with thick barrel sponges', 'dark green-grey stony mud with scratches raked in long parallel lines'],
  utah: ['drowned rust-red and ochre striped limestone walls and fallen blocks', 'dark slate mud with rusty streaks and hundreds of small trilobite shells'],
  linyi: ['broken terraces of cream limestone crowded with dome-shaped banded stromatolites', 'pale oolitic sand made of tiny round grains, with grey stromatolite domes poking through'],
  last: ['dead bare rust-brown rock stacks and collapsed sponge reefs', 'rust-brown barren mud with empty shells and dark stains'],
  alum: ['black tar-like mud mounds with lens-shaped pale stone lumps, faint violet haze', 'jet-black fine mud with pale round limestone lumps and golden flecks of pyrite'],
  fezouata: ['soft blue-grey silt hills with glass sponges and tall thin net-like fan colonies', 'fine blue-green silt, rippled by storms, with small shells and trails'],
  baltic: ['pale pink limestone ledges with ball-shaped plated animals on short stalks and small lumpy colonies', 'hard pinkish-grey limestone pavement with pits, borings and shells'],
  crater: ['a steep curved crater rim of shattered tilted rock blocks in dark tea-colored water', 'dark green-black mud with shattered angular rock chips'],
  cincinnati: ['a crowded shell bank with branching stony bryozoan colonies, horn corals and a forest of feathery sea lilies on tall stems', 'a thick pavement of ribbed shells, twig-like bryozoans and broken sea lily stems in blue-grey clay'],
  ice: ['cold grey boulders dropped by icebergs on bare silt, with hanging shafts of pale ice light', 'cold grey gravelly silt with rounded dropped stones and thin frost-white streaks'],
  hudson: ['stranded limestone ridges with big chain corals and dome-shaped stony sponges, some broken', 'pale yellow lime mud with cracks, large shells and coral rubble'],
};
const PROPS = {
  s_crinoid: 'a group of four tall sea lilies with slender stems of stacked discs and feathery flower-like crowns, ochre and crimson, growing from one small base', s_coral: 'a group of five horn corals, curved ridged stony horns with open cups, grey and orange, growing from a small base',
  s_bryo: 'a branching stony twig-like bryozoan thicket, terracotta and cream, dotted with tiny bumps', s_drop: 'one big rounded grey boulder half sunk in silt with streaks of frost, dropped by an iceberg', s_strom: 'three banded dome-shaped stromatolites, layered cream and grey stone cushions',
  s_fan: 'a tall delicate net-like fan-shaped graptolite colony, dark bronze, standing upright on a small base', s_glass: 'two tall glass sponges, pale white lattice vases with round openings', s_feather: 'a grove of five quilted feather-shaped fronds of different heights on short stalks, dusty rose and cream', s_chain: 'a chunky colony of chain coral and tube coral, grey-gold, stony, rounded', s_stone: 'a pile of broken tilted rock slabs, dark grey-green, with a few small sponges',
};
const FOOD = { f_algae: ['m', 'a small floating clump of about nine round glossy translucent green algae cells stuck together, bright fresh green with soft yellow highlights'], f_algae2: ['m', 'a small floating tuft of soft leafy-looking filament algae, like a fluffy green pompom, bright green and lime'], f_toxic: ['g', 'a small floating clump of about nine round glossy algae cells, angry red and dark maroon, with tiny spikes'], f_plankton: ['g', 'one tiny round golden acritarch plankton cell with a ring of fine translucent spikes, glowing warm gold from inside'], f_plankton2: ['g', 'one tiny translucent pale blue and gold plankton cell shaped like a star with six fine arms, glowing softly from inside'], f_mat: ['m', 'a low wide wrinkled cushion of microbial mat seen from the side, much wider than tall, olive green and mustard, moist, with a frilly torn edge, flat at the bottom'], f_meat: ['g', 'one small torn chunk of raw pink-red shellfish meat with pale fibres, moist'], f_meat2: ['g', 'one small torn strip of pale pink shrimp-like flesh with a piece of shell on it, moist'] };
const jobs = {};
for (const [n, [mid, fl]] of Object.entries(SEAS)) {
  jobs['mi_' + n] = { ar: '16:9', k: 'g', px: 1400, p: `One layer of scenery for a side-view underwater game: a long band of sea floor terrain in the middle distance, seen level from the side: ${mid}. The terrain rises from the BOTTOM edge of the picture and runs off both the left and right edges. Its skyline is uneven: low in some places, up to two thirds of the height of the picture in others. Richly painted, realistic, soft and slightly hazy as if seen through water, light from above. Half a billion years ago: no animals, no fish, no modern plants, no text. Everything above the skyline is plain flat pure bright green (#00FF00) with a clean edge, no water, no light rays. Nothing in the terrain is bright green.` };
  jobs['fl_' + n] = { ar: '16:9', k: 'g', px: 1400, p: `The ground layer for a side-view underwater game: a cross-view of the sea floor running straight and level across the whole width, from the left edge to the right edge: ${fl}. The ground fills the lower two thirds of the picture; its top edge is almost perfectly straight and level with only small bumps. Seen from slightly above, sharp rich painted detail near the top edge, sunlit, getting darker and plainer toward the bottom edge. Half a billion years ago: no animals, no plants, no text. Everything above the ground is plain flat pure bright green (#00FF00) with a clean edge. Nothing in the ground is bright green.` };
}
const THING = 'Richly painted, realistic natural history illustration like a top-quality animated feature film, strong light from above, deep shading, crisp edges. The whole thing is in the frame, centered, as large as fits. Nothing else in the picture: no ground, no water, no shadow, no text.';
for (const [n, d] of Object.entries(PROPS)) jobs[n] = { ar: '1:1', k: 'g', px: 420, trim: 1, p: `${d[0].toUpperCase() + d.slice(1)}, seen from the side, standing upright. ${THING} Plain flat pure bright green (#00FF00) background. Nothing on it is green.` };
for (const [n, [k, d]] of Object.entries(FOOD)) jobs[n] = { ar: '1:1', k, px: 160, trim: 1, p: `${d[0].toUpperCase() + d.slice(1)}. ${THING} Plain flat pure ${k === 'm' ? 'bright magenta (#FF00FF) background. Nothing on it is pink or purple' : 'bright green (#00FF00) background. Nothing on it is green'}.` };
jobs.u_puff = { ar: '1:1', k: 'l', px: 256, p: 'One soft round billowing cloud of white ink spreading in black water, wispy curling smoke-like edges fading to nothing well inside the frame, pure white on a pure black (#000000) background, grayscale. Nothing else, no text.' };
jobs.u_ice = { ar: '16:9', k: 'g', px: 1400, trim: 1, p: 'The underside of a thick glacier ice shelf for a side-view underwater game: a mass of pale blue-white ice hanging down from the TOP edge of the picture, running off the left and right edges, with a ragged lower edge of rounded lumps, ridges and hanging icicle-like spikes. The ice fills the upper half of the picture. Light glows through it, deep blue in the cracks. Richly painted, realistic, crisp edge. Everything below the ice is plain flat pure bright green (#00FF00). No water, no light rays, no text. Nothing in the ice is green.' };
const LOGO = (how) => ({ ar: '16:9', k: 'g', px: 1300, trim: 1, p: `A game title logo, two lines of text. The first line reads exactly "EVOLUTION" in huge letters. The second line, directly below it, reads exactly "CAMBRIAN EXPLOSION" in smaller letters, about half the height, and is as wide as the first line. ${how} Heavy hand-carved capital letters that look like polished fossil bone and amber shell set in dark slate edges, small trilobite ridges along the strokes. Warm cream, amber and deep red. Strong light from above, deep shading, very crisp letters that are easy to read even when small, spelled E-V-O-L-U-T-I-O-N and C-A-M-B-R-I-A-N E-X-P-L-O-S-I-O-N. Centered, the whole logo inside the frame with a wide margin. Plain flat pure bright green (#00FF00) background. Nothing on the logo is green, no other text.` });
// The game wears the first; the other two lie in promo/logos.
jobs.u_logo = LOGO('The spiny, curved, segmented grasping arms of an Anomalocaris curl out of the first E and the last N of the first line and round the sides of the logo.');
const OTHER_LOGOS = {}; OTHER_LOGOS.b = LOGO('The first O of EVOLUTION is a big glossy compound eye on a short stalk, and spiny, curved, segmented grasping arms of an Anomalocaris curl round both ends of the logo.');
OTHER_LOGOS.c = LOGO('The second line is carved in a curved slab of dark slate with two small trilobites at its ends, and one spiny, curved, segmented Anomalocaris arm reaches over each end of the first line.');
const raw = (n) => path.join(RAW, n + '.webp');
const api = async (p, b) => { const r = await fetch(API + p, { method: b ? 'POST' : 'GET', headers: { 'X-API-Key': key, 'Content-Type': 'application/json' }, body: b && JSON.stringify(b) }), t = await r.text(); if (!r.ok) throw new Error(`${p} HTTP ${r.status} ${t.slice(0, 200)}`); return JSON.parse(t); };
async function draw(n) {
  let r = await api('/api/image-generation/generate', { prompt: jobs[n].p, modelId: 'seegen:gpt-image-2.5-sunburst', aspectRatio: jobs[n].ar, imageCount: 1, saveToGallery: false, nsfw: false, async: true });
  if (r.jobId) for (let i = 0, id = r.jobId; ; i++) { if (i > 160) throw new Error('timed out'); await sleep(5000); const q = await api('/api/image-generation/job/' + id).catch(() => null), s = q && (q.job || q); if (s?.status === 'completed') { r = s.result || s.responseData; break; } if (s?.status === 'failed') throw new Error(JSON.stringify(s.error).slice(0, 200)); }
  let u = r.imageUrl || (r.images && r.images[0]) || r.url; if (u && typeof u === 'object') u = u.url || u.imageUrl; const d = u.startsWith('data:') ? Buffer.from(u.split(',')[1], 'base64') : Buffer.from(await (await fetch(u.startsWith('http') ? u : API + u)).arrayBuffer());
  await sharp(d).webp({ quality: 92 }).toFile(raw(n)); console.log('drew ' + n);
}
async function cut(n) {
  const j = jobs[n]; if (!fs.existsSync(raw(n))) return; const { data, info } = await sharp(raw(n)).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), W = info.width, H = info.height;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    if (j.k === 'l') { data[i + 3] = Math.max(0, Math.min(255, (r - 12) * 1.15)); data[i] = data[i + 1] = data[i + 2] = 255; continue; }
    const s = j.k === 'm' ? Math.min(r, b) - g : g - Math.max(r, b); if (s > 80) data[i + 3] = 0; else if (s > 26) data[i + 3] = Math.round(255 * (80 - s) / 54);
    if (s > 0) { const keep = s > 26 ? 0 : Math.round(s / 3); if (j.k === 'm') { data[i] = Math.min(r, g + keep + Math.max(0, r - b)); data[i + 2] = Math.min(b, g + keep); } else data[i + 1] = Math.max(r, b) + keep; }
  }
  let im = sharp(data, { raw: info }); const kind = n.slice(0, 3);
  if (kind === 'mi_' || kind === 'fl_') {
    // The first row with something in it is the top of the strip; a floor also has its level line there, where most columns begin.
    const tops = []; for (let x = 0; x < W; x += 4) { let y = 0; while (y < H && data[(y * W + x) * 4 + 3] < 140) y++; tops.push(y); } tops.sort((a, b) => a - b); const y0 = kind === 'fl_' ? Math.max(0, tops[Math.floor(tops.length * 0.04)] - 4) : Math.max(0, tops[2] - 4), y1 = kind === 'fl_' ? Math.min(H, y0 + Math.round(W * 0.2)) : H;
    im = im.extract({ left: 4, top: y0, width: W - 8, height: Math.max(40, y1 - y0 - 2) }).resize({ width: j.px, withoutEnlargement: true }); if (tops[Math.floor(tops.length / 2)] < 8 || tops[Math.floor(tops.length / 2)] > H * 0.9) console.log('LOOK AT ' + n + ': its top edge is at ' + tops[Math.floor(tops.length / 2)] + ' of ' + H);
  } else { if (j.trim) { let a = W, b = 0, c = H, d = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3] > 140) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } im = im.extract({ left: a, top: c, width: b - a + 1, height: d - c + 1 }); } im = im.resize({ width: j.px, height: j.px, fit: 'inside' }); }
  await im.webp({ quality: 82, alphaQuality: 88, effort: 6 }).toFile(path.join(OUT, n + '.webp'));
}
(async () => {
  const names = Object.keys(jobs).filter((n) => !only.length || only.some((o) => n === o || n.startsWith(o + '*')));
  if (!args.includes('--key')) { if (!key) throw new Error('RFAB_API_KEY is not set'); const a = (await api('/api/tokens/balance')).tokenBalance; await Promise.all(names.filter((n) => only.length || !fs.existsSync(raw(n))).map(async (n) => { for (let k = 1; ; k++) try { await draw(n); return; } catch (e) { if (k > 4) { console.log('FAILED ' + n + ' ' + e.message); return; } await sleep(5000 * k + Math.random() * 5000); } })); console.log('spent $' + ((a - (await api('/api/tokens/balance')).tokenBalance) / 50000).toFixed(2)); }
  for (const n of names) await cut(n); console.log('cut ' + names.length);
})().catch((e) => { console.error(e); process.exit(1); });
