/**
 * Photographs of feeding: food pulled to the mouth, a mouthful going down, and the brood newly hatched and grown.
 *   node tools/build.cjs && node tools/feed.cjs [outDir]
 */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(G, 'notes', 'screens'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); }); await p.goto(pathToFileURL(path.join(G, 'dist/index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready');
  const shot = (n) => p.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 88 });
  await p.evaluate(() => { armsrace.begin('arrow', 'normal'); armsrace.set.cards = false; const s = armsrace.sim; ['eye', 'spine', 'flaps', 'tail'].forEach((k) => s.parts.add(k)); s.dna = 200; const g = armsrace.design(); delete g.shape; s.hatch(g); });
  const calm = (t) => p.evaluate((t) => { const s = armsrace.sim; s.tier = t; s.zoomLeft = 1; s.growth = 0; s.npcs = []; s.food = []; s.quiet = s.nextEvent = s.moultT = 999; s.spawnT = s.foodT = 99; s.me.hp = s.me.st.hp; armsrace.scene.snap(s); document.querySelectorAll('.go').forEach((e) => e.classList.remove('go')); document.getElementById('toasts').innerHTML = ''; return armsrace.art([]); }, t);
  await calm(5); await p.waitForTimeout(3600); await calm(5); await p.evaluate(() => { for (const k of armsrace.sim.brood) k.born = armsrace.sim.time; }); await p.waitForTimeout(200); await shot('80-brood-new');
  await p.evaluate(() => { for (const k of armsrace.sim.brood) k.born = -999; }); await p.waitForTimeout(300); await shot('81-brood-grown');
  // A row of meat in front of the mouth, offset to the side, so the pull can be seen and measured.
  const r = await p.evaluate(() => { const s = armsrace.sim, m = s.me, kind = m.st.meat ? 'meat' : 'algae', L = m.len; s.food = []; for (let i = 0; i < 6; i++) s.addFood(kind, m.x + Math.cos(m.a) * L * (0.22 + i * 0.16), m.y + Math.sin(m.a) * L * (0.22 + i * 0.16) + (i % 2 ? 14 : -14)); return { kind, L, n: s.food.length }; });
  await p.mouse.move(1500, 450); let top = 0; for (let i = 0; i < 14; i++) { await p.waitForTimeout(60); const g = await p.evaluate(() => (armsrace.sim.me.gulps || []).length); if (g > top) { top = g; await shot('82-gulp'); } }
  // One big mouthful, close up, at three moments on its way down.
  await p.evaluate(() => { const s = armsrace.sim, m = s.me; s.brood = []; s.food = []; m.gulps = []; armsrace.scene.fx = []; s.addFood(m.st.meat ? 'meat' : 'algae', m.x + Math.cos(m.a) * m.len * 0.3, m.y + Math.sin(m.a) * m.len * 0.3, { r: 26 }); });
  for (let i = 0; i < 200 && !(await p.evaluate(() => (armsrace.sim.me.gulps || []).length)); i++) await p.waitForTimeout(8);
  const strip = []; for (const k of [0.12, 0.42, 0.72]) { await p.evaluate((k) => { const q = armsrace.sim.me.gulps; armsrace.sim.me.gulps = [{ k, big: 0.5 }]; }, k); await p.waitForTimeout(25); const at = await p.evaluate(() => armsrace.scene.toScreen(armsrace.sim.me.spine[6].x, armsrace.sim.me.spine[6].y)); await p.screenshot({ path: path.join(OUT, '83-gulp-' + (strip.push(k)) + '.jpg'), type: 'jpeg', quality: 90, clip: { x: Math.max(0, at.x - 200), y: Math.max(0, at.y - 110), width: 400, height: 220 } }); }
  console.log('food', JSON.stringify(r), 'most mouthfuls going down at once', top, 'left', await p.evaluate(() => armsrace.sim.food.length), 'errors', bad); await b.close(); process.exit(bad || !top ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
