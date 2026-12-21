/**
 * What a player really sees: a bot plays each sea as it comes, and the screen is photographed every few seconds and the animals on it counted.
 *   node tools/build.cjs && node tools/live.cjs [outDir] [shots a sea] [sea numbers...]
 */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(G, 'notes', 'screens'), N = +(process.argv[3] || 3), SEAS = process.argv.slice(4).map(Number); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', (e) => console.log('ERROR', e.message)); await p.goto(pathToFileURL(path.join(G, 'dist/index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready');
  await p.evaluate(() => { armsrace.begin('radio', 'normal'); armsrace.set.cards = false; const s = armsrace.sim; ['eye', 'spine', 'flaps', 'tail', 'plate'].forEach((k) => s.parts.add(k)); s.dna = 160; s.hatch(armsrace.design()); });
  for (const t of SEAS.length ? SEAS : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
    await p.evaluate((t) => { const s = armsrace.sim; s.tier = t; s.fork = null; s.shore = false; s.zoomLeft = 1; s.growth = 1; s.npcs = []; s.food = []; s.me = s.body(s.me.g, 0, 100, s.size()); s.brood = []; s.populate(true); s.populateFood(true); armsrace.scene.snap(s); armsrace.scene.old = null; document.getElementById('toasts').innerHTML = ''; document.querySelectorAll('.go').forEach((e) => e.classList.remove('go')); return armsrace.art([]); }, t);
    let sum = 0, few = 0, n = 0; for (let k = 0; k < N; k++) {
      const c = await p.evaluate(() => { let sum = 0, few = 0, n = 0; for (let i = 0; i < 20; i++) { if (armsrace.mode === 'play') armsrace.step(15, true); const s = armsrace.sim, z = armsrace.scene, w = innerWidth / 2 / z.z * devicePixelRatio, h = innerHeight / 2 / z.z * devicePixelRatio; s.me.hp = s.me.st.hp; s.growth = Math.min(s.growth, s.need * 0.5); const q = s.npcs.filter((m) => m.b.life !== 'fixed' && Math.abs(m.x - s.me.x) < w && Math.abs(m.y - s.me.y) < h).length; sum += q; n++; if (q < 2) few++; } return { sum, few, n }; });
      sum += c.sum; few += c.few; n += c.n; await p.waitForTimeout(t === 0 || k ? 250 : 3300); await p.screenshot({ path: path.join(OUT, 'live-' + String(t).padStart(2, '0') + '-' + k + '.jpg'), type: 'jpeg', quality: 84 });
    } console.log('sea', t, 'moving animals on screen', (sum / n).toFixed(1), ' nearly empty', Math.round(few / n * 100) + '%');
  } await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
