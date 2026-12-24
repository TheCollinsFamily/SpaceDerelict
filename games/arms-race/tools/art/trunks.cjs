/**
 * Round 62: measures, in each starting animal's painting (public/art/a_<beast>.webp), the band of its trunk that is solid paint: the rows
 * solid in every column through the middle of the body, less a margin, as fractions of the picture. The game lays that band over the plan
 * skin's outline as your first body's skin (draw.ts paintedSkin), so the body you build is still the animal you were. Measured here once,
 * because a game run from files may not read a picture's pixels.  node tools/art/trunks.cjs  -> src/trunks.json
 */
const fs = require('fs'), path = require('path');
const sharp = require('C:/Users/Merry/dev/reality-fabricator/reality-fabricator-backend/node_modules/sharp');
const G = path.join(__dirname, '..', '..'), ART = path.join(G, 'public', 'art');
require(path.join(G, 'node_modules', 'esbuild')).buildSync({ entryPoints: [path.join(G, 'src', 'data.ts')], bundle: true, platform: 'node', format: 'cjs', outfile: path.join(G, 'dist-test', 'data-trunks.cjs'), logLevel: 'error' });
const { STARTS } = require(path.join(G, 'dist-test', 'data-trunks.cjs'));
(async () => {
  const out = {};
  for (const b of [...new Set(STARTS.map((s) => s.beast))]) {
    const f = path.join(ART, 'a_' + b + '.webp'); if (!fs.existsSync(f)) { console.log('no picture', b); continue; }
    const { data, info } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), W = info.width, H = info.height, A = (x, y) => data[(y * W + x) * 4 + 3];
    // Round 63: the whole depth of the body, its own soft edge included (not only the solid core: that made an even capsule). For each
    // column through the middle, the first and last row with any paint (alpha > 24); the band is the median of those, so a fin or a
    // tentacle in one column does not stretch it.
    const tops = [], bots = [];
    for (let x = Math.floor(W * 0.3); x <= Math.floor(W * 0.7); x += Math.max(1, Math.floor(W / 80))) { let t = -1, e = -1; for (let y = 0; y < H; y++) if (A(x, y) > 24) { if (t < 0) t = y; e = y; } if (t >= 0) { tops.push(t); bots.push(e); } }
    if (tops.length < 6) { console.log('no trunk', b); continue; }
    const med = (v) => v.sort((p, q) => p - q)[Math.floor(v.length / 2)], top = med(tops), bot = med(bots);
    if (bot - top < H * 0.08) { console.log('too thin', b, top, bot); continue; }
    const r = [0.24, Math.max(0, top - 1) / H, 0.52, Math.min(H - top, bot - top + 3) / H].map((v) => Math.round(v * 1000) / 1000);
    out[b] = r; console.log(b.padEnd(16), r.join(' '), `(${W}x${H}, band ${Math.round(r[3] * H)} px tall)`);
  }
  fs.writeFileSync(path.join(G, 'src', 'trunks.json'), JSON.stringify(out, null, 1) + '\n'); console.log(Object.keys(out).length, 'trunks');
})();
