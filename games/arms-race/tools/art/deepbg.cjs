require('../../../../tools/rfab-key.cjs'); // the RFab key as Windows holds it now, not as this process was started with (repo tools/rfab-key.cjs)
/** Round 39 (Collins: "graphics at that stage need to be way better"): the painted backdrops of the deep past, through the RFab API, all at
 *  once, into public/art. Seen straight down, so deepdraw.ts can lay them behind the play with mirrored tiles. Key from RFAB_API_KEY.
 *  node tools/art/deepbg.cjs [names] */
const fs = require('fs'), path = require('path'), sharp = require('C:/Users/Merry/dev/reality-fabricator/reality-fabricator-backend/node_modules/sharp');
const API = 'https://api.rfab.ai', key = (process.env.RFAB_API_KEY || '').trim(), OUT = path.join(__dirname, '..', '..', 'public', 'art'), only = process.argv.slice(2), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const STYLE = 'Seen straight down from above, like a view through a microscope into water: no horizon, no sky, no surface, the same depth everywhere, an even all-over pattern with no centre and nothing big in the middle, soft focus, gentle light, quiet and dark enough that small bright cells drawn over it stand out. Painterly natural-history illustration, rich and detailed. No text, no letters, no frame, no vignette, no living creatures or cells in the picture.';
const J = {
  deep0: 'The inside of a warm mineral pore in an alkaline hydrothermal vent chimney four billion years ago: walls of thin porous white and pale-green mineral (brucite and iron-sulfur) like a honeycomb of soft rounded chambers, glowing faintly amber and rust where warm water seeps through, fine drifting mineral grains, deep teal-green water in the hollows.',
  deep1: 'Shallow sunlit water over a microbial mat 1,800 million years ago: a soft carpet of layered green, olive and ochre bacterial mat with wrinkles, bubbles of oxygen and fine filaments, scattered grains of sand and silt, dappled caustic light patterns rippling over it, clear blue-green water.',
};
const api = async (p, b) => { const r = await fetch(API + p, { method: b ? 'POST' : 'GET', headers: { 'X-API-Key': key, 'Content-Type': 'application/json' }, body: b && JSON.stringify(b) }), t = await r.text(); if (!r.ok) throw new Error(`${p} HTTP ${r.status} ${t.slice(0, 200)}`); return JSON.parse(t); };
async function draw(n) {
  let r = await api('/api/image-generation/generate', { prompt: `${J[n]} ${STYLE}`, modelId: 'seegen:gpt-image-2.5-sunburst', aspectRatio: '16:9', imageCount: 1, saveToGallery: false, nsfw: false, async: true });
  if (r.jobId) for (let i = 0, id = r.jobId; ; i++) { if (i > 100) throw new Error('timed out'); await sleep(4000); const q = await api('/api/image-generation/job/' + id).catch(() => null), s = q && (q.job || q); if (s?.status === 'completed') { r = s.result || s.responseData; break; } if (s?.status === 'failed') throw new Error(JSON.stringify(s.error).slice(0, 200)); }
  let u = r.imageUrl || (r.images && r.images[0]) || r.url; if (u && typeof u === 'object') u = u.url || u.imageUrl; const d = u.startsWith('data:') ? Buffer.from(u.split(',')[1], 'base64') : Buffer.from(await (await fetch(u.startsWith('http') ? u : API + u)).arrayBuffer());
  await sharp(d).webp({ quality: 84 }).toFile(path.join(OUT, 'bg_' + n + '.webp')); console.log(n, 'ok');
}
(async () => { if (!key) throw new Error('RFAB_API_KEY is not set'); const a = (await api('/api/tokens/balance')).tokenBalance; await Promise.all(Object.keys(J).filter((n) => !only.length || only.includes(n)).map(async (n) => { for (let k = 0; k < 3; k++) try { await draw(n); return; } catch (e) { console.log(n, e.message); await sleep(4000); } })); console.log('tokens spent', a - (await api('/api/tokens/balance')).tokenBalance); })();
