/**
 * Stalking photographed, the same three scenes in any version: coming up behind a swimmer, the pounce, and a hunter that looks the other way.
 *   node tools/build.cjs && node tools/stalk.cjs [outDir] [prefix] [index.html]
 */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(G, 'notes', 'screens'), PRE = process.argv[3] || '88-stalk', DIST = process.argv[4] || path.join(G, 'dist/index.html'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); }); await p.goto(pathToFileURL(DIST).href + '?mute&noblur'); await p.waitForSelector('body.ready');
  await p.evaluate(() => { armsrace.begin('radio', 'normal'); armsrace.set.cards = false; const s = armsrace.sim; ['eye', 'spine', 'flaps', 'tail'].forEach((k) => s.parts.add(k)); s.dna = 90; const g = armsrace.design(); delete g.shape; s.hatch(g); s.tier = 4; s.sites[4] = 0; return armsrace.art([]); });
  await p.waitForTimeout(3600);
  // Each scene is set up, then runs live in the page with the mouse ahead of you, for `ms`.
  const scene = async (n, kind, at, len, mouse, ms, dash, face = 0) => {
    await p.mouse.move(800 + mouse, 450);
    await p.evaluate(([kind, at, len, face]) => { const s = armsrace.sim; s.zoomLeft = 1; s.growth = s.need * 0.5; s.food = []; s.brood = []; s.npcs = []; s.spawnT = s.foodT = s.nextEvent = s.moultT = 999; s.me = s.body(s.me.g, 0, 0, s.size()); s.me.a = 0; const n = s.spawn(kind === 'hunter' ? 'anomalocaris' : 'waptia', at, 0); n.len = len; n.a = face; n.roll = n.d = 1; n.t = 60; n.tx = n.x + Math.cos(face) * 900; n.ty = Math.sin(face) * 900; s.lay(n); n.mx = n.x; n.my = n.y; n.lead = n.kin = undefined; armsrace.scene.snap(s); document.querySelectorAll('.go').forEach((e) => e.classList.remove('go')); document.getElementById('toasts').innerHTML = ''; }, [kind, at, len, face]);
    await p.waitForTimeout(ms); if (dash) { await p.mouse.down(); await p.mouse.up(); await p.waitForFunction(() => !armsrace.sim.npcs[0] || armsrace.sim.npcs[0].state === 'flee' && armsrace.sim.npcs[0].hurt <= 0 || armsrace.sim.npcs[0].hurt > 0, null, { timeout: 3000, polling: 16 }).catch(() => console.log('nothing happened')); await p.waitForTimeout(120); }
    const r = await p.evaluate(() => { const n = armsrace.sim.npcs[0]; return n ? n.b.name + ' ' + n.state + ', ' + Math.round(Math.hypot(n.x - armsrace.sim.me.x, n.y - armsrace.sim.me.y)) + ' away' : 'eaten'; }); console.log(n, r); await p.screenshot({ path: path.join(OUT, PRE + '-' + n + '.jpg'), type: 'jpeg', quality: 86 });
  };
  await scene(1, 'prey', 190, 78, 130, 700); await scene(2, 'prey', 150, 78, 130, 350, true); await scene(3, 'hunter', 385, 170, 60, 500, false, -0.95);
  console.log('errors', bad); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
