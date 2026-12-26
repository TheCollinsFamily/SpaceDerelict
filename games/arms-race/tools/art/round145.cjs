/**
 * Round 145: a floor of its own for four of the cell stage's places (src/places.ts; the stand-in: "give each of the six places its own water
 * colour and light, its own floor or backdrop"). The mat keeps bg_deep1; open water has almost no floor (it is far below). Drawn FREE on
 * Collins's ChatGPT plan (draw-cli --via codex: never rfab.ai for a plain picture), in deepbg.cjs's style (seen straight down, an even pattern,
 * no creatures), then made 1536x864 webp in public/art. deepdraw.ts makes any of them seamless and blurs it (DeepView.floor).
 *   node tools/art/round145.cjs [names]
 */
const fs = require('fs'), path = require('path'), { execFile } = require('child_process');
const sharp = require('C:/Users/Merry/dev/reality-fabricator/reality-fabricator-backend/node_modules/sharp');
const CLI = 'C:/Users/Merry/dev/claude-deck/src/draw-cli.js', OUT = path.join(__dirname, '..', '..', 'public', 'art'), TMP = path.join(require('os').tmpdir(), 'arms-race-145');
const STYLE = 'Seen straight down from above, like a view through a microscope into water: no horizon, no sky, no surface, the same depth everywhere, an even all-over pattern with no centre and nothing big in the middle, soft focus, gentle light, quiet and dark enough that small bright cells drawn over it stand out. Painterly natural-history illustration, rich and detailed. No text, no letters, no frame, no vignette, no living creatures or cells in the picture.';
const J = {
  pl_crowd: 'A thick murky bloom of bacteria in warm shallow water 1,800 million years ago, seen from above: dense clouds and drifting rafts of olive, moss-green and yellow-green bacterial slime, stringy filaments and floating clumps, cloudy turbid water the colour of pea soup, little light getting through.',
  pl_sun: 'Bright sunlit shallows over pale sand 1,800 million years ago, seen from above: rippled cream and gold sand with scattered bright green threads and tufts of algae, sharp dancing caustic light nets in gold and white across everything, clear warm water.',
  pl_vent: 'A warm seep on the sea floor 1,800 million years ago, seen from above: cracked crusts of orange, rust and white bacterial mat over dark mineral rock, small round seep holes ringed with yellow sulphur and white bacteria, faint shimmering warm water, deep red-brown shadows.',
  pl_dark: 'The dim underside of an overhanging microbial mat 1,800 million years ago, seen from above in near darkness: black-blue water over dark rotting layers of old mat and silt, a few faint pin-points of blue-green glowing bacteria scattered sparsely, almost no light.',
};
const only = process.argv.slice(2).filter((a) => !a.startsWith('--')), names = only.length ? only : Object.keys(J);
fs.mkdirSync(TMP, { recursive: true });
const draw = (n) => new Promise((ok) => { const png = path.join(TMP, n + '.png'); execFile(process.execPath, [CLI, '--prompt', `${J[n]} ${STYLE}`, '--out', png, '--size', '1536x1024', '--via', 'codex', '--json'], { maxBuffer: 1 << 24, timeout: 15 * 60e3 }, async (e, so) => {
  const line = (so || '').trim().split('\n').pop(); let j = {}; try { j = JSON.parse(line); } catch {}
  if (e || !j.ok) { console.log(n, 'NOT DRAWN', e?.message?.slice(0, 200) || line.slice(0, 300)); return ok(false); }
  await sharp(png).resize(1536, 864, { fit: 'cover' }).webp({ quality: 82 }).toFile(path.join(OUT, 'bg_' + n + '.webp')); console.log(n, 'drawn via', j.via, j.usd ? '$' + j.usd : 'free'); ok(true); }); });
Promise.all(names.map(draw)).then((r) => { if (r.some((x) => !x)) process.exitCode = 1; });
