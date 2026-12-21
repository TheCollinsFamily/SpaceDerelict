/**
 * Every body layer, and every body plan, on sheets to look at.
 *   node tools/build.cjs && node tools/bodies.cjs [outDir]
 */
const { chromium } = require('playwright'), path = require('path'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(G, 'notes', 'screens');
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1800, height: 1200 } }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); }); await p.goto(pathToFileURL(path.join(G, 'dist/index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready');
  await p.evaluate(async () => { armsrace.begin('radio', 'normal'); await armsrace.skins(); const c = document.createElement('canvas'); c.id = 'lab'; c.width = 1800; c.height = 1200; c.style.cssText = 'position:fixed;inset:0;z-index:99'; document.body.append(c); });
  const draw = (what) => p.evaluate((what) => {
    const A = armsrace, face = [{ k: 'grasp', s: 1, side: 0, rot: 0, size: 1 }, { k: 'eye', s: 0.84, side: -1, rot: 0, size: 2 }, { k: 'tail', s: 0, side: 0, rot: 0, size: 2 }], skins = ['mackerel', 'koi', 'coral', 'scales', 'poison', 'lava', 'moon', 'bark', 'opal', 'ember', 'toad', 'nudi'];
    const list = what === 'layers' ? A.BUILDS.map((x, i) => ({ name: x.name, g: { plan: 'arrow', skin: skins[i % 12], hue: 0, len: 1, girth: [1, 1.1, 1.2, 1.2, 1.1], parts: face, [x.layer]: x.key } })) : A.BODY_PLANS.map((x, i) => { const g = { plan: 'arrow', skin: skins[(i * 5 + 3) % 12], hue: 0, len: 1.05, girth: [1, 1.1, 1.2, 1.2, 1.1], parts: face }; for (const [l, w] of Object.entries(x.need)) if (w) g[l] = w[0]; return { name: x.name, g }; });
    const n = list.length > 12 ? 4 : 3; A.bodies(document.getElementById('lab'), list, n, 1800 / n, 1200 / Math.ceil(list.length / n), n === 4 ? 260 : 330);
  }, what);
  for (const w of ['layers', 'plans']) { await draw(w); await p.waitForTimeout(400); await draw(w); await p.screenshot({ path: path.join(OUT, `89-body-${w}.jpg`), type: 'jpeg', quality: 88 }); }
  console.log('errors', bad); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
