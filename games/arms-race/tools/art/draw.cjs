require('../../../../tools/rfab-key.cjs'); // the RFab key as Windows holds it now, not as this process was started with (repo tools/rfab-key.cjs)
/**
 * Draws the pictures this game has beyond the kids' game, through the RFab API, then cuts them out into public/art and measures them.
 *   node tools/art/draw.cjs              draw what is missing (all at once), then cut out
 *   node tools/art/draw.cjs --only a_mosura,b_radio --force
 *   node tools/art/draw.cjs --key        only cut out what is drawn
 *   --via codex (the default) | rfab   a plain picture is drawn FREE on Collins's ChatGPT plan (chatgpt.cjs -> the Station's draw-cli.js),
 *        falling back to rfab.ai by itself when the plan is out or Codex is not signed in. A picture drawn FROM another (the attacking e_
 *        pose, which must be the exact same creature) stays on rfab.ai's img2img. --via rfab draws everything on rfab.ai as before.
 *   --raw <folder> --nocut   draw into another folder and leave public/art alone (a comparison)
 * The key is read from RFAB_API_KEY, never written here. Uncut pictures stay in tools/art/raw (webp).
 */
const fs = require('fs'), path = require('path');
const sharp = require('C:/Users/Merry/dev/reality-fabricator/reality-fabricator-backend/node_modules/sharp');
const { ANIMALS, PARTS } = require('./looks.cjs'), SIX = require('./round6.cjs'), NEW = require('./round14.cjs'), R137 = require('./round137.cjs');
const API = 'https://api.rfab.ai', MODEL = 'seegen:gpt-image-2.5-sunburst', key = (process.env.RFAB_API_KEY || '').trim();
const opt = (n) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] || '' : ''; };
const VIA = opt('via') === 'rfab' ? 'rfab' : 'codex', CHATGPT = require('./chatgpt.cjs'), ways = { codex: 0, rfab: 0 };
const RAW = opt('raw') ? path.resolve(opt('raw')) : path.join(__dirname, 'raw'), OUT = path.join(__dirname, '..', '..', 'public', 'art'), MEAS = path.join(__dirname, '..', '..', 'src', 'more.json');
const arg = (n) => process.argv.includes('--' + n), only = (process.argv[process.argv.indexOf('--only') + 1] || '').split(',');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const GREEN = 'Plain flat pure bright green (#00FF00) background filling the whole picture behind it, nothing else in the picture, no shadow, no ground, no water, no bubbles, no plants, no text. Nothing on the subject is green.';
const BEAST = 'Breathtaking, richly detailed painted illustration in the style of a top-quality animated feature film: glistening wet skin and shell, strong warm key light from above with a cool blue rim light, deep shading, a crisp clean outline, true to what scientists know of its shape from fossils, a real animal and not a cartoon character. The creature faces to the RIGHT. The WHOLE creature is in the frame with a little empty space around it, as large as fits, level (not tilted). Absolutely no text, no blood.';
const PART = 'Pale ivory and light gray only (it is tinted later), richly painted with shading and a crisp dark outline, natural history detail, the whole part in frame, centered, as large as fits. Nothing else. No text.';
const jobs = [];
for (const [id, look, open] of ANIMALS) {
  jobs.push({ slug: 'a_' + id, ar: '16:9', prompt: `${look[0].toUpperCase() + look.slice(1)}. ${open ? 'Calm, its arms folded in.' : ''} ${BEAST} ${GREEN}` });
  if (open) jobs.push({ slug: 'e_' + id, ar: '16:9', ref: 'a_' + id, prompt: `Redraw this exact same creature in exactly the same place, size and pose, changing ONLY its head end: now it attacks, its grasping arms, hooks or jaws stretch forward and spread WIDE open. Keep every other part of the picture exactly the same: body, tail, colors, light, outlines. ${GREEN}` });
}
for (const [id, skin] of Object.entries(SIX.SKINS)) jobs.push({ slug: 'b_' + id, ar: '16:9', prompt: `One single plain smooth soft animal body and nothing else: a long horizontal elongated oval like a cucumber or a capsule, about three and a half times as long as it is tall, perfectly straight and level, both ends smoothly rounded, the same shape left and right. It has ${skin}. No head, no face, no eyes, no mouth, no fins, no legs, no tail, no tentacles, no shell, no spikes: only the bare oval body. Breathtaking, richly detailed painted illustration in the style of a top-quality animated feature film, the skin of a real living animal seen close: fine pores, folds and wet highlights, the back darker and the belly paler, strong warm key light from above, deep rounded shading, a cool blue rim light below, a crisp clean dark outline. Not plastic, not smooth like a balloon. The whole body is in the frame. No text. ${GREEN}` });
for (const [id, skin] of Object.entries(NEW.COVERS).map(([k, w]) => ['c' + k, w + ', everything in pale ivory and neutral gray only, no other color'])) jobs.push({ slug: 'b_' + id, ar: '16:9', prompt: `One single plain smooth soft animal body and nothing else: a long horizontal elongated oval like a cucumber or a capsule, about three and a half times as long as it is tall, perfectly straight and level, both ends smoothly rounded, the same shape left and right. It has ${skin}. No head, no face, no eyes, no mouth, no fins, no legs, no tail, no tentacles, no shell, no spikes: only the bare oval body. Breathtaking, richly detailed painted illustration in the style of a top-quality animated feature film, the skin of a real living animal seen close: fine pores, folds and wet highlights, the back darker and the belly paler, strong warm key light from above, deep rounded shading, a cool blue rim light below, a crisp clean dark outline. Not plastic, not smooth like a balloon. The whole body is in the frame. No text. ${GREEN}` });
for (const [id, what] of [...PARTS, ...SIX.PARTS, ...NEW.PARTS, ...NEW.TROPHIES, ...R137.PARTS, ...require('./round143.cjs').PARTS, ...require('./round162.cjs').PARTS /* round 162 */]) jobs.push({ slug: 'p_' + id, ar: '1:1', prompt: `A single animal body part: ${what}. ${PART} ${GREEN}` });
/* round 143: the floor hunters, painted (round143.cjs) */ for (const [slug, ar, what] of require('./round143.cjs').FLOOR) jobs.push({ slug, ar, prompt: `${what} ${GREEN}` });
const raw = (s) => path.join(RAW, s + '.webp'), sel = only[0] && arg('only') ? jobs.filter((j) => only.includes(j.slug)) : jobs;

async function api(p, body) {
  const r = await fetch(API + p, { method: body ? 'POST' : 'GET', headers: { 'X-API-Key': key, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }), t = await r.text();
  if (!r.ok) throw new Error(`${p} HTTP ${r.status} ${t.slice(0, 200)}`); return JSON.parse(t);
}
async function once(j) {
  if (VIA === 'codex' && !j.ref && CHATGPT.ready()) { // free on the ChatGPT plan (draw-cli falls back to rfab.ai itself when the plan is out)
    const r = await CHATGPT.draw(j.prompt, j.ar); ways[r.via] = (ways[r.via] || 0) + 1;
    fs.mkdirSync(RAW, { recursive: true }); fs.writeFileSync(raw(j.slug), await sharp(r.buf).resize({ width: 1280, withoutEnlargement: true }).webp({ quality: 92 }).toBuffer());
    return;
  }
  ways.rfab++;
  const body = { prompt: j.prompt, modelId: MODEL, aspectRatio: j.ar, resolution: '1k', imageCount: 1, saveToGallery: false, nsfw: false, async: true };
  let r = j.ref ? await api('/api/image-generation/img2img', { ...body, imageBase64: 'data:image/png;base64,' + (await sharp(raw(j.ref)).png().toBuffer()).toString('base64') }) : await api('/api/image-generation/generate', body);
  if (r.jobId) { const id = r.jobId; for (let i = 0; ; i++) { if (i > 160) throw new Error('timed out'); await sleep(5000); let q; try { q = await api('/api/image-generation/job/' + id); } catch (e) { if (/HTTP (50[234]|429)|fetch failed/.test(e.message)) continue; throw e; } const s = q.job || q; if (s.status === 'completed') { r = s.result || s.responseData || {}; break; } if (s.status === 'failed') throw new Error('failed: ' + JSON.stringify(s.error).slice(0, 200)); } }
  let u = r.imageUrl || (r.images && r.images[0]) || r.url; if (u && typeof u === 'object') u = u.url || u.imageUrl; if (!u) throw new Error('no url');
  let buf; if (u.startsWith('data:')) buf = Buffer.from(u.split(',')[1], 'base64'); else { const f = u.startsWith('http') ? u : API + u; let d = await fetch(f); if (!d.ok) d = await fetch(f, { headers: { 'X-API-Key': key } }); if (!d.ok) throw new Error('download ' + d.status); buf = Buffer.from(await d.arrayBuffer()); }
  let im = sharp(buf); if (j.ref) { const m = await sharp(raw(j.ref)).metadata(); im = im.resize(m.width, m.height, { fit: 'fill' }); } else im = im.resize({ width: 1280, withoutEnlargement: true });
  fs.writeFileSync(raw(j.slug), await im.webp({ quality: 92 }).toBuffer());
}
async function cut(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), W = info.width, H = info.height;
  for (let i = 0; i < data.length; i += 4) { const r = data[i], g = data[i + 1], b = data[i + 2], s = g - Math.max(r, b); if (s > 80) data[i + 3] = 0; else if (s > 26) { data[i + 3] = Math.round(255 * (80 - s) / 54); data[i + 1] = Math.max(r, b); } else if (s > 0) data[i + 1] = Math.max(r, b) + Math.round(s / 3); }
  const rows = new Int32Array(H), cols = new Int32Array(W); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3] > 140) { rows[y]++; cols[x]++; }
  let x0 = 0, x1 = W - 1, y0 = 0, y1 = H - 1; while (x0 < x1 && cols[x0] < 2) x0++; while (x1 > x0 && cols[x1] < 2) x1--; while (y0 < y1 && rows[y0] < 2) y0++; while (y1 > y0 && rows[y1] < 2) y1--;
  return { data, info, W, H, x0, x1, y0, y1 };
}
const save = (k, b, out, px) => sharp(k.data, { raw: k.info }).extract({ left: b.x0, top: b.y0, width: b.x1 - b.x0 + 1, height: b.y1 - b.y0 + 1 }).resize({ width: px, height: px, fit: 'inside' }).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(out);
async function key1(j, meas) {
  if (j.slug.startsWith('e_') || !fs.existsSync(raw(j.slug))) return;
  const a = await cut(raw(j.slug)), [kind, id] = [j.slug[0], j.slug.slice(2)]; let b = a;
  if (kind === 'a' && fs.existsSync(raw('e_' + id))) { const e = await cut(raw('e_' + id)); b = { x0: Math.min(a.x0, e.x0), x1: Math.max(a.x1, e.x1), y0: Math.min(a.y0, e.y0), y1: Math.max(a.y1, e.y1) }; await save(e, b, path.join(OUT, 'e_' + id + '.webp'), 560); }
  await save(a, b, path.join(OUT, j.slug + '.webp'), kind === 'a' ? 560 : kind === 'b' ? 1000 : id.startsWith('shell_') ? 640 : 340);
  const w = b.x1 - b.x0 + 1, h = b.y1 - b.y0 + 1; if (kind === 'a') meas.ratios[id] = +(h / w).toFixed(4); if (kind === 'p') meas.parts[id] = +(h / w).toFixed(4);
  if (kind === 'b') { const top = [], bot = []; for (let k = 0; k <= 16; k++) { const x = b.x0 + Math.round((w - 1) * Math.min(0.985, Math.max(0.015, k / 16))); let t = -1, z = -1; for (let y = b.y0; y <= b.y1; y++) if (a.data[(y * a.W + x) * 4 + 3] > 140) { if (t < 0) t = y; z = y; } top.push(+((t - b.y0) / h).toFixed(3)); bot.push(+((z - b.y0) / h).toFixed(3)); } meas.bodies[id] = { w, h, top, bot }; }
}
(async () => {
  if (!arg('key')) {
    if (!key) throw new Error('RFAB_API_KEY is not set'); const before = (await api('/api/tokens/balance')).tokenBalance, done = {};
    const go = async (j) => { if (j.ref && done[j.ref]) await done[j.ref]; if (fs.existsSync(raw(j.slug)) && !(arg('force') && arg('only'))) return; for (let k = 1; ; k++) try { await once(j); console.log('drew ' + j.slug); return; } catch (e) { if (k >= 4) { console.log('FAILED ' + j.slug + ' ' + e.message); return; } await sleep(6000 * k + Math.random() * 6000); } };
    for (const j of sel) done[j.slug] = go(j); await Promise.all(Object.values(done));
    const after = (await api('/api/tokens/balance')).tokenBalance; console.log(`drawn: ${ways.codex} free on the ChatGPT plan, ${ways.rfab} on rfab.ai; spent ${before - after} tokens ($${((before - after) / 50000).toFixed(2)}) (the whole account's change: other work counts too), balance ${after}`);
  }
  if (arg('nocut')) return;
  const meas = { ratios: {}, bodies: {}, parts: {} }; await Promise.all(jobs.map((j) => key1(j, meas))); fs.writeFileSync(MEAS, JSON.stringify(meas)); console.log(Object.keys(meas.ratios).length + ' animals, ' + Object.keys(meas.bodies).length + ' bodies, ' + Object.keys(meas.parts).length + ' parts');
})().catch((e) => { console.error(e); process.exit(1); });
