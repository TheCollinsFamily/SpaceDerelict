/**
 * Grazing photographed: a plant eater swims through whatever food is nearest; in three seas, of the first 24 seconds the moment with the most algae in sight.
 *   node tools/build.cjs && node tools/graze.cjs [outDir] [prefix] [index.html]
 */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(G, 'notes', 'screens'), PRE = process.argv[3] || '87-graze', DIST = process.argv[4] || path.join(G, 'dist/index.html'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); });
  // The same dice in both versions, so the pictures differ by the rules and not by luck.
  await p.addInitScript(() => { let a = 12345; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
  await p.goto(pathToFileURL(DIST).href + '?mute&noblur'); await p.waitForSelector('body.ready');
  await p.evaluate(() => { armsrace.begin('moll', 'normal'); armsrace.set.cards = false; const s = armsrace.sim; ['eye', 'spine', 'flaps', 'tail'].forEach((k) => s.parts.add(k)); s.dna = 90; s.hatch(armsrace.design()); s.tier = 3; s.sites[3] = 0; return armsrace.art([]); });
  await p.mouse.move(1500, 420);
  for (const [k, sea] of [3, 1, 6].entries()) { const shot = k + 1;
    await p.evaluate((sea) => { const s = armsrace.sim; s.tier = sea; s.sites[sea] = 0; s.zoomLeft = 1; s.npcs = []; s.food = []; s.brood = []; s.spawnT = s.nextEvent = s.moultT = 999; s.me = s.body(s.me.g, 0, 0, s.size()); s.populateFood(true); return armsrace.art([]); }, sea); await p.waitForTimeout(3600);
    const r = await p.evaluate(() => { const s = armsrace.sim; let best = -1, at = null; for (let i = 0; i < 1440; i++) { s.spawnT = 999; s.growth = 0; s.me.hp = s.me.st.hp; let t = null, d = 1e9; for (const f of s.food) { if (f.kind !== 'algae' && f.kind !== 'plankton' || f.bad) continue; const x = f.x - s.me.x, y = f.y - s.me.y, q = Math.hypot(x, y) + (x < 0 ? 300 : 0); if (q < d) { d = q; t = [x, y]; } } const m = t ? Math.hypot(...t) || 1 : 1; s.step(1 / 60, { dx: t ? t[0] / m : 1, dy: t ? t[1] / m : 0, dash: false, shock: false }); s.evs = []; const n = s.food.filter((f) => f.kind === 'algae' && Math.abs(f.x - s.me.x) < 700 && Math.abs(f.y - s.me.y) < 380).length; if (n > best) { best = n; at = structuredClone({ food: s.food, me: s.me, row: s.row }); } } s.food = at.food; s.me = at.me; armsrace.scene.snap(s); return 'most algae in sight ' + best + ', in a row ' + at.row; });
    await p.evaluate(() => { document.querySelectorAll('.go').forEach((e) => e.classList.remove('go')); document.getElementById('toasts').innerHTML = ''; }); await p.waitForTimeout(60); console.log(shot, r); await p.screenshot({ path: path.join(OUT, PRE + '-' + shot + '.jpg'), type: 'jpeg', quality: 86 });
  }
  // Played live, steered by the mouse: a straight line of algae, photographed at the tenth mouthful.
  await p.evaluate(() => { const s = armsrace.sim; s.tier = 1; s.me = s.body(s.me.g, 0, 0, s.size()); s.npcs = []; s.food = []; s.row = 0; s.spawnT = s.foodT = 999; s.growth = 0; for (let i = 0; i < 30; i++) { s.addFood('algae', 150 + i * 52, Math.sin(i * 0.5) * 12); s.food[s.food.length - 1].bad = false; } armsrace.scene.snap(s); });
  await p.mouse.move(1500, 450); await p.waitForFunction(() => (armsrace.sim.row ?? 99) >= 10, null, { timeout: 25000, polling: 30 }).catch(() => console.log('never ten in a row')); await p.waitForTimeout(350); console.log('live, in a row', await p.evaluate(() => armsrace.sim.row)); await p.screenshot({ path: path.join(OUT, PRE + '-4.jpg'), type: 'jpeg', quality: 86 });
  console.log('errors', bad); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
