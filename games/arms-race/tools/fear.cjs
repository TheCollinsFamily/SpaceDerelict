/**
 * The same hunter when you arrive in a sea and when you have grown, and last sea's hunters in the next one. Photographs.
 *   node tools/build.cjs && node tools/fear.cjs [outDir] [prefix] [index.html]
 */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(G, 'notes', 'screens'), PRE = process.argv[3] || '86-fear', DIST = process.argv[4] || path.join(G, 'dist/index.html'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); }); await p.goto(pathToFileURL(DIST).href + '?mute&noblur'); await p.waitForSelector('body.ready');
  await p.evaluate(() => { armsrace.begin('radio', 'normal'); armsrace.set.cards = false; const s = armsrace.sim; ['eye', 'spine', 'flaps', 'tail'].forEach((k) => s.parts.add(k)); s.dna = 90; const g = armsrace.design(); delete g.shape; s.hatch(g); s.tier = 5; s.sites[5] = 0; return armsrace.art([]); });
  await p.waitForTimeout(3600); await p.mouse.move(800, 420); const shot = (n) => p.screenshot({ path: path.join(OUT, PRE + '-' + n + '.jpg'), type: 'jpeg', quality: 86 });
  const clean = () => p.evaluate(() => { document.querySelectorAll('.go').forEach((e) => e.classList.remove('go')); document.getElementById('toasts').innerHTML = ''; });
  for (const [i, grown] of [0, 0.98].entries()) {
    const r = await p.evaluate((grown) => { const s = armsrace.sim; s.growth = s.need * grown; s.zoomLeft = 1; s.npcs = []; s.food = []; s.brood = []; s.spawnT = s.foodT = s.nextEvent = s.moultT = 999; s.me = s.body(s.me.g, 0, 0, s.size()); armsrace.scene.snap(s); const n = s.spawn(s.T.hunters[0], 300, -10); n.len = 122; n.a = Math.PI; n.roll = n.d = -1; n.t = 9; s.lay(n); n.mx = n.x; n.my = n.y; for (let k = 0; k < 55; k++) { s.step(1 / 60, { dx: 0.15, dy: 0, dash: false, shock: false }); s.evs = []; s.spawnT = s.foodT = 999; } return n.b.name + ' ' + n.state; }, grown);
    await clean(); await p.waitForTimeout(50); console.log(grown, r); await shot(i + 1);
  }
  // The change of sea, played for real: the old sea shrinks, and its hunters are small.
  await p.evaluate(() => { const s = armsrace.sim; s.npcs = []; s.populate(true); s.growth = s.need + 1; s.checkGrow(); if (s.fork) s.go(s.fork[0]); armsrace.show('play'); return armsrace.art([]); });
  await p.evaluate(() => { const s = armsrace.sim; for (let i = 0; i < 60 * 12 && s.zoomLeft < 1; i++) { s.step(1 / 60, { dx: 0, dy: 0, dash: false, shock: false }); s.me.hp = s.me.st.hp; s.evs = []; } for (let i = 0; i < 150; i++) { s.step(1 / 60, { dx: 0, dy: 0, dash: false, shock: false }); s.me.hp = s.me.st.hp; s.evs = []; } });
  await p.waitForTimeout(3300); await clean(); await p.waitForTimeout(60); await shot(3); console.log('small old hunters', await p.evaluate(() => armsrace.sim.npcs.filter((n) => n.was).map((n) => n.b.name + ' ' + Math.round(n.len) + ' ' + n.state).join(', ')), 'errors', bad); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
