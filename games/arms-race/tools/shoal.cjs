/**
 * A shoal passing, the same shoal as you charge it, and two seconds later.
 *   node tools/build.cjs && node tools/shoal.cjs [outDir] [prefix] [index.html]
 */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(G, 'notes', 'screens'), PRE = process.argv[3] || '85-shoal', DIST = process.argv[4] || path.join(G, 'dist/index.html'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); }); await p.goto(pathToFileURL(DIST).href + '?mute&noblur' + (PRE.includes('graze') ? '&graze' : '')); await p.waitForSelector('body.ready');
  await p.evaluate(() => { armsrace.begin(location.search.includes('graze') ? 'moll' : 'radio', 'normal'); armsrace.set.cards = false; const s = armsrace.sim; ['eye', 'spine', 'flaps', 'tail'].forEach((k) => s.parts.add(k)); s.dna = 90; const g = armsrace.design(); delete g.shape; s.hatch(g); s.tier = 4; s.sites[4] = 0; return armsrace.art([]); });
  await p.waitForTimeout(3600); const shot = (n) => p.screenshot({ path: path.join(OUT, PRE + '-' + n + '.jpg'), type: 'jpeg', quality: 86 });
  await p.mouse.move(1000, 420);
  await p.evaluate(() => { const s = armsrace.sim; s.zoomLeft = 1; s.growth = 1; s.npcs = []; s.food = []; s.brood = []; s.spawnT = s.foodT = s.nextEvent = s.moultT = 999; s.me = s.body(s.me.g, 0, 0, s.size()); armsrace.scene.snap(s); document.querySelectorAll('.go').forEach((e) => e.classList.remove('go')); document.getElementById('toasts').innerHTML = '';
    // The same thing the game does when it sets out a school in open water.
    const id = s.T.small.find((i) => armsrace.BEAST[i].life === 'swim') ?? s.T.small[0]; for (const y of [-120, 130]) { const n = s.spawn(id, 560, y); n.a = Math.PI; n.roll = n.d = -1; s.lay(n); n.mx = n.x; n.my = n.y; n.tx = -700; n.ty = y; n.t = 9; if (s.shoal) s.shoal(n, 8); else for (let k = 0; k < 5; k++) s.spawn(id, n.x + Math.random() * 340 - 170, n.y + Math.random() * 220 - 110); } });
  const on = (t) => p.evaluate((t) => { const s = armsrace.sim; for (let i = 0; i < t * 60; i++) { s.step(1 / 60, { dx: 0, dy: 0, dash: false, shock: false }); s.evs = []; } }, t);
  await on(2.2); await p.waitForTimeout(120); await shot(1);
  await p.evaluate(() => { const s = armsrace.sim, q = s.npcs.filter((n) => n.hp > 0); const x = q.reduce((a, n) => a + n.x, 0) / q.length, y = q.reduce((a, n) => a + n.y, 0) / q.length; for (let i = 0; i < 400; i++) { const d = Math.hypot(x - s.me.x, y - s.me.y) || 1; s.step(1 / 60, { dx: (x - s.me.x) / d, dy: (y - s.me.y) / d, dash: location.search.includes('graze') ? i % 55 === 3 : i === 3, shock: false }); s.evs = []; if (q.some((n) => n.state === 'flee') && (s.burst = (s.burst ?? 0) + 1) > 45) break; } }); await p.waitForTimeout(60); await shot(2);
  await on(1.8); await p.waitForTimeout(60); await shot(3); console.log('errors', bad); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
