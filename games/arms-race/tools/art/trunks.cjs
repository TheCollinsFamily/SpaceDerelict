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
    let top = 0, bot = H, cols = 0;
    for (let x = Math.floor(W * 0.32); x <= Math.floor(W * 0.68); x += Math.max(1, Math.floor(W / 60))) { let t = -1, e = -1; for (let y = 0; y < H; y++) if (A(x, y) > 230) { if (t < 0) t = y; e = y; } if (t < 0) continue; cols++; top = Math.max(top, t); bot = Math.min(bot, e); }
    if (cols < 4 || bot - top < H * 0.08) { console.log('no solid trunk', b, top, bot); continue; }
    const m = (bot - top) * 0.12, r = [0.26, (top + m) / H, 0.48, (bot - top - 2 * m) / H].map((v) => Math.round(v * 1000) / 1000);
    out[b] = r; console.log(b.padEnd(16), r.join(' '), `(${W}x${H}, band ${Math.round(r[3] * H)} px tall)`);
  }
  fs.writeFileSync(path.join(G, 'src', 'trunks.json'), JSON.stringify(out, null, 1) + '\n'); console.log(Object.keys(out).length, 'trunks');
})();
