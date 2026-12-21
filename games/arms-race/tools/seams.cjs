/**
 * The backdrop of every sea, photographed where one copy of the picture meets the next, and you among your brood.
 *   node tools/build.cjs && node tools/seams.cjs [outDir] [prefix]
 */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(G, 'notes', 'screens'), PRE = process.argv[3] || 'z', DIST = process.argv[4] || path.join(G, 'dist/index.html'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', (e) => console.log('ERROR', e.message)); await p.goto(pathToFileURL(DIST).href + '?mute&noblur'); await p.waitForSelector('body.ready');
  const n = await p.evaluate(() => { armsrace.begin('arrow', 'normal'); armsrace.set.cards = false; return armsrace.SITES.flatMap((x, t) => x.map((_, k) => [t, k])); });
  await p.evaluate(() => { const s = armsrace.sim; ['eye', 'spine', 'flaps', 'tail'].forEach((k) => s.parts.add(k)); s.dna = 200; const g = armsrace.design(); s.hatch(g); });
  for (const [t, k] of n) {
    await p.evaluate(([t, k]) => { const s = armsrace.sim; s.tier = t; s.sites[t] = k; s.fork = null; s.shore = false; s.zoomLeft = 1; s.growth = 5; s.npcs = []; s.food = []; s.quiet = 99; s.nextEvent = 999; s.spawnT = s.foodT = 99; armsrace.scene.old = null; document.querySelectorAll('.go').forEach((e) => e.classList.remove('go')); document.getElementById('toasts').innerHTML = ''; return armsrace.art([]); }, [t, k]);
    await p.waitForTimeout(350); const key = await p.evaluate(() => { const s = armsrace.sim, sc = armsrace.scene, z = sc.cv.height / 900 * sc.mag; const x = 2 * 1.5 * sc.cv.height * 1.6 / (0.14 * z) * 0.5; const go = -500 - s.me.y; s.me.x += x; s.me.y = -500; for (const c of [s.me, ...s.brood]) { const dx = c === s.me ? x : x; if (c !== s.me) { c.x += dx; c.y += go; } c.spine.forEach((q) => { q.x += dx; q.y += go; }); c.hp = c.st.hp; } sc.snap(s); sc.fade = 0; s.spawnT = s.foodT = 99; return s.T.key || s.T.bg; });
    await p.waitForTimeout(250); await p.screenshot({ path: path.join(OUT, PRE + '-' + String(t).padStart(2, '0') + k + '-' + key + '.jpg'), type: 'jpeg', quality: 80 });
  } console.log('shots', n.length); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
