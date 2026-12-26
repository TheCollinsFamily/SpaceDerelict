require('../../../tools/rfab-key.cjs'); // the RFab key as Windows holds it now, not as this process was started with (repo tools/rfab-key.cjs)
/**
 * The trailer's narration (Dec 23 2026, Collins: "I would also have the nature documentary feel for the trailer"): the game's own
 * narrator (the same voice and direction as tools/art/voice.cjs) over the round 49 cut, timed to its shots. All lines are asked for at
 * once, each take is checked by RFab speech-to-text (two more takes if under 85% of the words are heard), and the mp3s land in
 * promo/trailer-49/voice/. Then `python tools/trailer49.py` mixes them over the documentary score, the music dipping under each line.
 *   node tools/trailer-voice.cjs          make the lines that are missing or whose words changed
 * Uses the RFAB_API_KEY environment variable. Our own words, in the register of a prehistoric nature documentary; no imitation of anyone.
 */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const G = path.join(__dirname, '..'), OUT = path.join(G, 'promo', 'trailer-49', 'voice'), API = 'https://api.rfab.ai';
const src = fs.readFileSync(path.join(__dirname, 'art', 'voice.cjs'), 'utf8');
const VOICE = /VOICE = '([^']+)'/.exec(src)[1], DIRECTION = eval(/const DIRECTION = ('(?:[^'\\]|\\.)*');/.exec(src)[1]);
/** [name, seconds into the trailer, words]. The shots: tools/trailer49.py (cell 0-55.4 s, the Cambrian 55.4-76.8 s, the end card after). */
const LINES = [
  ['v1', 0.8, 'One thousand eight hundred million years ago, all life was a single cell. And it was hungry.'],
  ['v2', 11.4, 'Here, you swallow whatever is smaller than you, and you keep what it was made of.'],
  ['v3', 20.4, 'Death feeds the living. But a free meal draws hunters.'],
  ['v4', 31.6, 'One mistake, and your line ends here.'],
  ['v5', 39.8, 'Two against one. And the hunter becomes the meal.'],
  ['v6', 46.4, 'And far above, something enormous is waiting to be born.'],
  ['v7', 55.6, 'Five hundred and eighteen million years ago, the seas exploded with eyes, and shells, and teeth.'],
  ['v8', 65.8, 'Every animal alive today began here. Only the fiercest lines survived.'],
  ['v9', 77.4, 'Evolution. Cambrian Explosion.'],
];
module.exports = { LINES, OUT };
if (require.main === module) (async () => {
  const key = process.env.RFAB_API_KEY; if (!key) throw new Error('RFAB_API_KEY is not set');
  fs.mkdirSync(OUT, { recursive: true }); const madeF = path.join(OUT, 'made.json'), made = fs.existsSync(madeF) ? JSON.parse(fs.readFileSync(madeF, 'utf8')) : {};
  const h = (t) => crypto.createHash('sha1').update(VOICE + '|' + DIRECTION + '|' + t).digest('hex').slice(0, 12);
  const words = (s) => (s.toLowerCase().match(/[a-z']+/g) ?? []).map((x) => x.replace(/'/g, ''));
  const take = async (t) => { for (let i = 0; i < 8; i++) { const r = await fetch(API + '/api/audio/synthesize', { method: 'POST', headers: { 'X-API-Key': key, 'Content-Type': 'application/json' }, body: JSON.stringify({ text: t, voice: VOICE, format: 'mp3', direction: DIRECTION }) }); const b = Buffer.from(await r.arrayBuffer()); if (r.ok && b.length > 2000) return b; console.log('synthesize', r.status, b.toString().slice(0, 160)); await new Promise((z) => setTimeout(z, 4000 + i * 3000)); } throw new Error('no sound'); };
  const heard = async (b, t) => { const r = await fetch(API + '/api/audio/transcribe', { method: 'POST', headers: { 'X-API-Key': key, 'Content-Type': 'application/json' }, body: JSON.stringify({ audioBase64: b.toString('base64'), language: 'en' }) }); const j = await r.json(); const want = words(t), got = new Set(words(j.text ?? '')); return { share: want.filter((w) => got.has(w)).length / want.length, text: j.text ?? '' }; };
  await Promise.all(LINES.filter(([n, , t]) => made[n] !== h(t) || !fs.existsSync(path.join(OUT, n + '.mp3'))).map(async ([n, , t]) => {
    let best = null; for (let k = 0; k < 3; k++) { const b = await take(t), s = await heard(b, t); if (!best || s.share > best.s.share) best = { b, s }; if (s.share >= 0.85) break; }
    fs.writeFileSync(path.join(OUT, n + '.mp3'), best.b); made[n] = h(t); console.log(n, Math.round(best.s.share * 100) + '% heard:', best.s.text);
  }));
  fs.writeFileSync(madeF, JSON.stringify(made, null, 1)); console.log('voice ->', OUT);
})();
