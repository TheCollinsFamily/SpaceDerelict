require('../../../../tools/rfab-key.cjs'); // the RFab key as Windows holds it now, not as this process was started with (repo tools/rfab-key.cjs)
/**
 * R63a (round 64): a skin painted for the first body. Each starting animal's own painting (public/art/a_<beast>.webp) is redrawn by
 * RFab image-to-image as ONLY its trunk, one long body in the proportions of its plan's outline (public/art/b_<plan>.webp), in the same
 * hand, matte. Written to public/art/tr_<beast>.webp; draw.ts paintedSkin uses it over the stretched band of the painting, for the
 * animals in draw.ts PAINTED_TRUNK (each is shown to blind AI readers beside the original in the sea before it is added there).
 * The b_ outlines are never touched (their measured shape is the body's stats).
 *   node tools/art/trunkskin.cjs                     draw every missing one, all at once
 *   node tools/art/trunkskin.cjs --only protohertzina --n 3 --force    three takes (t_<beast>_1..3 in tools/art/raw), pick with --pick
 *   node tools/art/trunkskin.cjs --pick protohertzina 2                 cut take 2 into public/art
 *   node tools/art/trunkskin.cjs --n 2 --from 7 --force                two takes each (raw t_<beast>_7, _8); the one nearest the painting's colours is kept
 *   node tools/art/trunkskin.cjs --gap protohertzina,ottoia           how far each kept skin's colours are from its painting's trunk
 * The key is read from RFAB_API_KEY, never written here.
 */
const fs = require('fs'), path = require('path');
const sharp = require('C:/Users/Merry/dev/reality-fabricator/reality-fabricator-backend/node_modules/sharp'); sharp.cache(false); /* a cached read held the file it then had to write */
const API = 'https://api.rfab.ai', MODEL = 'seegen:gpt-image-2.5-sunburst', key = (process.env.RFAB_API_KEY || '').trim();
const G = path.join(__dirname, '..', '..'), ART = path.join(G, 'public', 'art'), RAW = path.join(__dirname, 'raw');
const argv = process.argv, opt = (n) => { const i = argv.indexOf('--' + n); return i > 0 ? argv[i + 1] : null; }, has = (n) => argv.includes('--' + n);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// The plan of each starting animal, read from src/data.ts (key: 'arrow', beast: 'protohertzina').
const src = fs.readFileSync(path.join(G, 'src', 'data.ts'), 'utf8'), PLAN = {};
for (const m of src.matchAll(/\{ key: '(\w+)', beast: '(\w+)'/g)) PLAN[m[2]] = m[1]; for (const m of src.matchAll(/also\('(\w+)', '(\w+)'/g)) PLAN[m[2]] = m[1];
const TRUNKS = require(path.join(G, 'src', 'trunks.json'));
const GREEN = 'Plain flat pure bright green (#00FF00) background filling the whole picture around it, nothing else, no shadow, no ground, no water, no text. Nothing on the body is green.';
// Round 64: the first prompt ("the same painting style ... soft, even light") gave the Protohertzina the same glassy capsule (blind 1.5) and the
// trilobite and radiodont a striped pill (2, 2.5). This one, murky and matte with no rim and no bright stripe, scored 3.5 and 3.5.
// Round 65: the murky prompt above made every animal the same olive mud (the Protohertzina, pale and see-through, became an olive-and-yellow
// slug). This one keeps each animal's own colours; MORE adds a note for an animal whose look needs saying.
const MORE = { protohertzina: 'It is a pale, see-through, glassy-blue animal: keep it pale and see-through, light ice blue with a soft amber gut line, the water showing through it, only without any shine.' };
const prompt = (ratio, beast) => `Repaint this exact animal as ONLY its body trunk: one single long horizontal body lying level, about ${ratio} times as long as it is tall, both ends tapering softly. Remove the head, eyes, mouth, tentacles, hooks, antennae, legs, fins, flaps and tail: only the middle of the body, continued. Keep EXACTLY this animal's own colours: the same hues, the same lightness and darkness, the same saturation, the same markings, segments and pattern, and the same see-through or solid look as in this picture. Do not tint it green or olive, do not darken it, do not make it muddy. ${MORE[beast] ?? ''} Paint it matte, in the same hand-painted natural-history style: soft diffuse light, visible brush texture, NO glossy highlights, NO white shine along the top, NO bright rim light or glowing outline, no specular dots on segments; the edge is soft and a little uneven, never a smooth perfect capsule. ${GREEN}`;
async function api(p, body) {
  const r = await fetch(API + p, { method: body ? 'POST' : 'GET', headers: { 'X-API-Key': key, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }), t = await r.text();
  if (!r.ok) throw new Error(`${p} HTTP ${r.status} ${t.slice(0, 200)}`); return JSON.parse(t);
}
async function ref(beast) { // the painting on green, 1536x864
  const a = await sharp(path.join(ART, 'a_' + beast + '.webp')).resize(1300, 700, { fit: 'inside' }).png().toBuffer();
  return sharp({ create: { width: 1536, height: 864, channels: 3, background: '#00ff00' } }).composite([{ input: a, gravity: 'center' }]).png().toBuffer();
}
async function draw(beast, take) {
  const pl = PLAN[beast], o = await sharp(path.join(ART, 'b_' + pl + '.webp')).metadata(), ratio = (o.width / o.height).toFixed(1);
  const body = { prompt: prompt(ratio, beast), modelId: MODEL, aspectRatio: '16:9', resolution: '1k', imageCount: 1, saveToGallery: false, nsfw: false, async: true, imageBase64: 'data:image/png;base64,' + (await ref(beast)).toString('base64') };
  let r = await api('/api/image-generation/img2img', body);
  if (r.jobId) { for (let i = 0; ; i++) { if (i > 160) throw new Error('timed out'); await sleep(5000); let q; try { q = await api('/api/image-generation/job/' + r.jobId); } catch (e) { if (/HTTP (50[234]|429)|fetch failed/.test(e.message)) continue; throw e; } const s = q.job || q; if (s.status === 'completed') { r = s.result || s.responseData || {}; break; } if (s.status === 'failed') throw new Error('failed ' + JSON.stringify(s).slice(0, 200)); } }
  let u = r.imageUrl || (r.images && r.images[0]) || r.url; if (u && typeof u === 'object') u = u.url || u.imageUrl; if (!u) throw new Error('no url ' + JSON.stringify(r).slice(0, 200));
  let buf; if (u.startsWith('data:')) buf = Buffer.from(u.split(',')[1], 'base64'); else { const f = u.startsWith('http') ? u : API + u; let d = await fetch(f); if (!d.ok) d = await fetch(f, { headers: { 'X-API-Key': key } }); if (!d.ok) throw new Error('download ' + d.status); buf = Buffer.from(await d.arrayBuffer()); }
  fs.writeFileSync(path.join(RAW, `t_${beast}_${take}.webp`), await sharp(buf).resize({ width: 1280, withoutEnlargement: true }).webp({ quality: 92 }).toBuffer());
}
async function cut(beast, take) { // green out, cropped to the body, 1000 px wide like the b_ skins
  const { data, info } = await sharp(path.join(RAW, `t_${beast}_${take}.webp`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), W = info.width, H = info.height;
  for (let i = 0; i < data.length; i += 4) { const r = data[i], g = data[i + 1], b = data[i + 2], s = g - Math.max(r, b); if (s > 80) data[i + 3] = 0; else if (s > 26) { data[i + 3] = Math.round(255 * (80 - s) / 54); data[i + 1] = Math.max(r, b); } else if (s > 0) data[i + 1] = Math.max(r, b) + Math.round(s / 3); }
  const rows = new Int32Array(H), cols = new Int32Array(W); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3] > 140) { rows[y]++; cols[x]++; }
  let x0 = 0, x1 = W - 1, y0 = 0, y1 = H - 1; while (x0 < x1 && cols[x0] < 4) x0++; while (x1 > x0 && cols[x1] < 4) x1--; while (y0 < y1 && rows[y0] < 4) y0++; while (y1 > y0 && rows[y1] < 4) y1--;
  await sharp(data, { raw: info }).extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 }).resize({ width: 1000, height: 1000, fit: 'inside' }).webp({ quality: 84, alphaQuality: 90, effort: 6 }).toFile(path.join(ART, 'tr_' + beast + '.webp'));
  return { w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
/** Round 65: how far a take's colours are from the painting's own trunk (mean colour and lightness of the opaque pixels, 0 = same). */
async function px(file, band) { let im = sharp(file).ensureAlpha(); if (band) { const m = await sharp(file).metadata(); im = im.extract({ left: Math.round(band[0] * m.width), top: Math.round(band[1] * m.height), width: Math.round(band[2] * m.width), height: Math.round(band[3] * m.height) }); }
  const { data } = await im.raw().toBuffer({ resolveWithObject: true }); let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < data.length; i += 4) { const a = data[i + 3] / 255; if (a < 0.5) continue; r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; } return [r / n, g / n, b / n]; }
async function colourGap(beast, file) { const [p, q] = [await px(path.join(ART, 'a_' + beast + '.webp'), TRUNKS[beast]), await px(file)]; return Math.round(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); }
async function cutTo(beast, take) { const k = await cut(beast, take); return { take, gap: await colourGap(beast, path.join(ART, 'tr_' + beast + '.webp')), ...k }; }
(async () => {
  if (has('gap')) { for (const b of (opt('gap') || '').split(',')) console.log(b, await colourGap(b, path.join(ART, 'tr_' + b + '.webp'))); return; }
  const pick = opt('pick'); if (pick) { console.log(pick, await cut(pick, +argv[argv.indexOf('--pick') + 2] || 1)); return; }
  if (!key && !has('keep')) throw new Error('RFAB_API_KEY is not set');
  const only = (opt('only') || '').split(',').filter(Boolean), n = +(opt('n') || 1), list = (only.length ? only : Object.keys(TRUNKS)).filter((b) => PLAN[b] && (has('force') || !fs.existsSync(path.join(ART, 'tr_' + b + '.webp'))));
  const from = +(opt('from') || 1), nOf = (b) => +(opt('n-' + b) || n), before = has('keep') ? 0 : (await api('/api/tokens/balance')).tokenBalance, jobs = list.flatMap((b) => Array.from({ length: nOf(b) }, (_, k) => [b, from + k]));
  console.log(`${jobs.length} pictures, all at once`);
  /* --keep: only choose among takes already drawn */ if (!has('keep')) await Promise.all(jobs.map(async ([b, k]) => { for (let t = 1; ; t++) try { await draw(b, k); console.log('drew', b, 'take', k); return; } catch (e) { if (t >= 3) { console.log('FAILED', b, k, e.message); return; } await sleep(4000 * t); } }));
  /* each animal: the take whose colours are nearest its painting's trunk goes into public/art */
  for (const b of list) { const tried = []; for (let k = from; k < from + nOf(b); k++) if (fs.existsSync(path.join(RAW, `t_${b}_${k}.webp`))) tried.push(await cutTo(b, k)); tried.sort((x, y) => x.gap - y.gap); if (tried.length) { await cut(b, tried[0].take); console.log('kept', b, 'take', tried[0].take, 'colour gap', tried[0].gap, 'others', tried.slice(1).map((t) => t.take + ':' + t.gap).join(' ')); } }
  if (has('keep')) return; const after = (await api('/api/tokens/balance')).tokenBalance; console.log(`spent ${before - after} tokens ($${((before - after) / 50000).toFixed(2)}), balance ${after}`);
})().catch((e) => { console.error(e); process.exit(1); });
