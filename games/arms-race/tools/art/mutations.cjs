require('../../../../tools/rfab-key.cjs'); // the RFab key as Windows holds it now, not as this process was started with (repo tools/rfab-key.cjs)
/**
 * Draws one picture for every mutation (m_<key>), the clutch egg (u_egg) and two backdrops through the RFab API, all at once, into public/art.
 * node tools/art/mutations.cjs [keys]   draws what is missing, or the keys given, again. The API key comes from RFAB_API_KEY, never from here.
 */
const fs = require('fs'), path = require('path'), sharp = require('C:/Users/Merry/dev/reality-fabricator/reality-fabricator-backend/node_modules/sharp');
const API = 'https://api.rfab.ai', key = (process.env.RFAB_API_KEY || '').trim(), OUT = path.join(__dirname, '..', '..', 'public', 'art'), only = process.argv.slice(2), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const M = {
  // Round 14.
  echoes: 'a crustacean-like animal punching, with a second ghostly copy of the same blow landing a moment behind the first, shock rings in the water',
  crush: 'an animal with one absurdly massive armored club arm bigger than the rest of its body, cracking a huge shell to pieces',
  dynamo: 'a sleek swimming animal trailing a wake of crackling blue-white light, its whole body glowing with stored charge',
  overgrow: 'an enormously long many-segmented worm-like arthropod winding through the whole picture in loops, hundreds of legs',
  reflex: 'an animal twisting aside as a huge predator bites empty water beside it, its own weapon already coming round',
  choir: 'a parent animal with five small young around it, every one of them with the same raised horns and stings as the parent, facing a giant together',
  herd: 'a stampede of heavy plated grazing sea animals charging together across the sea floor in a wall of sand, a predator fleeing in front of them',
  cannibal: 'a clutch of hatchling sea animals in a broken egg mass, one of the hatchlings already biting into its sibling, the others circling',
  widow: 'two animals of one kind in a courtship embrace in warm light, the larger one with its open jaws around the head of the smaller',
  fused: 'a large deep sea animal with a small mate grown into the skin of its flank, melted together, sharing veins, seen in cold light',
  klepto: 'a soft slug-like animal whose back is covered in stolen organs of other animals, a claw, an eye, stinging tentacles, all alive and working',
  puppet: 'an armored predator swimming with blank white eyes, thin pale threads leaving its body and leading back to a small creature behind it',
  alarm: 'a small animal flashing brilliant blue light while bitten by a predator, and behind the predator a colossal dark shape with an open ring mouth rising out of the dark',
  undying: 'a transparent jellyfish-like animal folding in on itself and turning back into a tiny glowing young polyp, the old body dissolving around it',

  giant: 'one enormous armored worm-like sea creature looming over a cluster of tiny ones of the same kind', dwarf: 'one tiny quick bright sea creature darting between the huge blurred legs of a giant arthropod',
  jaw: 'a soft Cambrian sea worm that is almost all mouth, jaws gaping hugely open with rings of hooked teeth', thick: 'extreme close-up of thick folded leathery armored hide on the flank of a sea creature, a broken tooth stuck in it',
  hot: 'a streamlined sea creature with glowing hot red-orange muscle showing through its skin, the water shimmering with heat around it', twin: 'two identical intertwined spiral embryos inside one transparent egg, glowing',
  blood: 'a sleek hunting sea worm bursting through a cloud of dark red blood, eyes wild', pack: 'a tight pack of five small identical toothy arrow-shaped sea creatures attacking together in formation',
  clutch: 'a great glistening mass of hundreds of amber eggs with tiny curled embryos, some hatching', throes: 'a small swollen sea creature bursting open in a burst of acid green poison cloud',
  spite: 'a round sea creature covered in long cruel needle spines, one spine tip broken off in the jaw of a retreating hunter', drink: 'a lamprey-like round sucker mouth with rings of small teeth, wet with blood, seen from the front',
  tail: 'a sea creature escaping into the dark while its cast-off wriggling tail is left behind in the jaws of a hunter', sun: 'a flat leaf-shaped sea slug, bright green like a leaf, spread out in shafts of sunlight near the surface',
  toxin: 'a sea slug eating red spiky algae, with poison glowing red through its transparent skin', ram: 'a blunt armored head striking at huge speed, a shock wave of bubbles and light at the point of impact',
  wind: 'feathery crimson gills flaring wide open, streaming with bubbles', still: 'a perfectly camouflaged sea creature lying motionless among stones, only one eye visible',
  dirty: 'a jagged dripping set of small sharp teeth with a trail of dark blood curling away in the water', carrion: 'the huge sunken carcass of a giant arthropod on the sea floor, small animals feeding on it',
  baleen: 'a gentle giant sea creature sweeping clouds of golden plankton into comb-like feathery arms', fat: 'a very round plump smug well-fed sea creature with a glossy skin',
  eggs: 'three hard dark leathery eggs with thick shells half buried in mud, faint light inside', hurry: 'a larva with huge eyes and a tiny body already guarding its own eggs',
  junk: 'a vast tangled library of glowing spiral strands knotted together inside a cell', static: 'a sea creature with blue-white electric sparks crawling over its skin in the dark',
  ghost: 'an almost invisible glass-clear sea creature in dark water, only its outline, its eyes and a thin gut visible', regrow: 'a flatworm-like sea creature with its front half regrowing, new pale pink flesh budding from an old scar',
  slayer: 'a small sea creature facing the huge exhausted eye and claws of a fallen giant Anomalocaris', stench: 'a large menacing dark sea creature from whom a whole shoal of animals scatters in fear',
  larvae: 'small pale larvae wriggling out of the cracked shell of a dead trilobite', cornered: 'a wounded scarred sea creature backed against a rock wall, jaws wide, furious',
  frenzy: 'a whirling feeding frenzy of sea creatures tearing through a cloud of food', virgin: 'a lone mother sea creature curled around a glowing clutch of eggs, no one else in sight',
  cuckoo: 'one strange large speckled egg lying among many small plain white eggs in a nest in the sand', warn: 'a sea creature with brilliant yellow, black and scarlet warning stripes, unafraid',
  current: 'a sea creature at the center of a swirling vortex of water that draws in glittering food', reach: 'a pair of immensely long thin grasping arms shooting out of the dark toward a small prey',
  school: 'a small sea creature safe in the middle of a tight glittering shoal of its own kind, a huge hunter hesitating outside',
  molt: 'a bright fresh soft sea creature climbing out of its own empty cracked old shell',
  hoard: 'a round sea creature curled protectively around a glowing heap of tiny spiral strands and shells in a burrow',
  float: 'a heavily armored sea creature hanging weightless and graceful in open water, upside down, bubbles around it',
  echo: 'a sea creature in black water sending out glowing concentric rings of sound that outline hidden animals',
  slow: 'a huge ancient scarred calm sea creature with barnacles on its skin, half asleep in cold blue water',
  glue: 'a velvet-worm-like sea creature shooting two white sticky threads of glue that net a small prey',
  stone: 'an x-ray-like glowing view into a sea creature whose stomach is full of smooth round pebbles grinding a shell',
  mimic: 'the rear end of a sea creature with two huge false painted eyes, a hunter biting at the wrong end',
  segs: 'a very long sea creature with far too many repeating body segments, curving through the picture',
  adren: 'a wounded sea creature shooting away in a burst of speed, eyes wide, streaks of light around it',
  swallow: 'a sea creature swallowing a whole trilobite, its thin stretched belly showing the outline of the trilobite inside',
  scar: 'extreme close-up of the flank of a tough old sea creature covered in healed silvery scars and bite marks',
  bubble: 'a sea creature swimming in a circle and trapping small prey inside a rising ring-shaped curtain of bubbles',
  split: 'one sea creature splitting into two identical ones down the middle, glowing at the seam',
  trophy: 'a sea creature wearing the huge broken claws and teeth of a giant like armor',
  yolk: 'a tiny fierce hatchling attached to an enormous golden glowing yolk',
  finish: 'the cold focused eye of a hunter reflecting a small limping wounded animal',
  nurse: 'a mother sea creature feeding a cluster of tiny young pressed against her side, warm light',
  decor: 'a crab-like sea creature that has decorated its whole back with shells, sponges, feathers and bits of other animals',
  snap: 'a trap-like pair of jaws snapping shut, motion streaks, tiny bubbles', ink: 'a sea creature vanishing behind a billowing cloud of black ink-like blood',
};
const jobs = {}; for (const [k, d] of Object.entries(M)) jobs['m_' + k] = { ar: '1:1', px: 420, p: `${d[0].toUpperCase() + d.slice(1)}. The scene is in the Cambrian sea, half a billion years ago: strange invertebrate animals only, no modern fish, no humans, no plants. Richly painted, realistic natural history illustration, like a top-quality animated feature film; one clear subject that fills the square frame and reads at a small size; dark deep-teal water behind it, dramatic warm rim light from above, deep shading. No text, no border, no frame.` };
jobs.bg_egg = { ar: '16:9', px: 1600, p: 'Inside a transparent sea animal egg, seen very close: a soft dark amber and deep teal glow, fine drifting cells and faint spiral strands, out of focus, very dark toward the edges, calm and empty in the middle. Richly painted. No text, no animal.' };
jobs.bg_fossil = { ar: '16:9', px: 1600, p: 'One unbroken surface of dark grey-brown shale filling the whole picture from edge to edge, in raking museum light, finely layered, with a few faint small trilobite and worm fossils pressed flat near the corners; the whole middle is smooth, dark and empty. No cracks, no background, no edges of the stone visible. Richly painted, realistic. No text.' };
jobs.u_egg = { ar: '1:1', px: 160, key: 1, p: 'One single oval sea animal egg, translucent amber with a small dark curled embryo inside, glossy, strong light from above, crisp edge, centered, filling most of the frame. Nothing else: no shadow, no text. Plain flat pure bright green (#00FF00) background. Nothing on the egg is green.' };
const api = async (p, b) => { const r = await fetch(API + p, { method: b ? 'POST' : 'GET', headers: { 'X-API-Key': key, 'Content-Type': 'application/json' }, body: b && JSON.stringify(b) }), t = await r.text(); if (!r.ok) throw new Error(`${p} HTTP ${r.status} ${t.slice(0, 200)}`); return JSON.parse(t); };
async function draw(n) {
  let r = await api('/api/image-generation/generate', { prompt: jobs[n].p, modelId: 'seegen:gpt-image-2.5-sunburst', aspectRatio: jobs[n].ar, imageCount: 1, saveToGallery: false, nsfw: false, async: true });
  if (r.jobId) for (let i = 0, id = r.jobId; ; i++) { if (i > 160) throw new Error('timed out'); await sleep(5000); const q = await api('/api/image-generation/job/' + id).catch(() => null), s = q && (q.job || q); if (s?.status === 'completed') { r = s.result || s.responseData; break; } if (s?.status === 'failed') throw new Error(JSON.stringify(s.error).slice(0, 200)); }
  let u = r.imageUrl || (r.images && r.images[0]) || r.url; if (u && typeof u === 'object') u = u.url || u.imageUrl; const d = u.startsWith('data:') ? Buffer.from(u.split(',')[1], 'base64') : Buffer.from(await (await fetch(u.startsWith('http') ? u : API + u)).arrayBuffer());
  let im = sharp(d); if (jobs[n].key) { const { data, info } = await im.ensureAlpha().raw().toBuffer({ resolveWithObject: true }); for (let i = 0; i < data.length; i += 4) { const s = data[i + 1] - Math.max(data[i], data[i + 2]); if (s > 80) data[i + 3] = 0; else if (s > 26) data[i + 3] = Math.round(255 * (80 - s) / 54); if (s > 0) data[i + 1] = Math.max(data[i], data[i + 2]); } im = sharp(await sharp(data, { raw: info }).trim().png().toBuffer()); }
  await im.resize({ width: jobs[n].px }).webp({ quality: 82 }).toFile(path.join(OUT, n + '.webp')); console.log('drew ' + n);
}
(async () => {
  if (!key) throw new Error('RFAB_API_KEY is not set'); const names = Object.keys(jobs).filter((n) => only.length ? only.includes(n.replace('m_', '')) || only.includes(n) : !fs.existsSync(path.join(OUT, n + '.webp'))), a = (await api('/api/tokens/balance')).tokenBalance;
  await Promise.all(names.map(async (n) => { for (let k = 1; ; k++) try { await draw(n); return; } catch (e) { if (k > 4) { console.log('FAILED ' + n + ' ' + e.message); return; } await sleep(5000 * k + Math.random() * 5000); } }));
  console.log('drew ' + names.length + ', spent $' + ((a - (await api('/api/tokens/balance')).tokenBalance) / 50000).toFixed(2));
})().catch((e) => { console.error(e); process.exit(1); });
