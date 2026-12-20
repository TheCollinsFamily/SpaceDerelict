/**
 * The same animal at ease, coming up to food, hunted, and badly hurt; whole screens and close-ups. Works on older versions too.
 *   node tools/build.cjs && node tools/life.cjs [outDir] [prefix] [index.html]
 */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(G, 'notes', 'screens'), PRE = process.argv[3] || '89-life', DIST = process.argv[4] || path.join(G, 'dist/index.html'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.5 }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); }); await p.goto(pathToFileURL(DIST).href + '?mute&noblur'); await p.waitForSelector('body.ready');
  await p.evaluate(() => { armsrace.begin('radio', 'normal'); armsrace.set.cards = false; const s = armsrace.sim; s.tier = 4; s.sites[4] = 0; const g = armsrace.clone(s.me.g); delete g.first; g.len = 1; g.girth = [1, 1, 1, 1, 1]; g.parts = [['grasp', 1, 0, 2], ['eye', 0.84, -1, 2], ['spine', 0.62, -1, 2], ['spine', 0.48, -1, 2], ['spine', 0.34, -1, 2], ['flaps', 0.5, 1, 2], ['tail', 0, 0, 2]].map(([k, at, side, size]) => ({ k, s: at, side, size, rot: 0 })); g.parts.forEach((q) => s.parts.add(q.k)); s.me = s.body(g, 0, 0, s.size()); return armsrace.art([]); });
  await p.waitForTimeout(3600); await p.mouse.move(860, 450);
  for (const [i, kind] of ['ease', 'food', 'hunted', 'hurt'].entries()) {
    await p.evaluate((kind) => { const s = armsrace.sim; delete s.step; s.zoomLeft = 1; s.growth = s.need * 0.9; s.food = []; s.npcs = []; s.brood = []; s.spawnT = s.foodT = s.nextEvent = s.moultT = 999; s.me = s.body(s.me.g, 0, 0, s.size()); s.me.a = 0; armsrace.scene.snap(s);
      if (kind === 'food') { s.addFood('meat', 150, 14, { r: 13, beast: s.T.small[0], slice: 0.5, a: 0.4, life: 90, val: 2 }); s.addFood('meat', 190, 46, { r: 13, beast: s.T.small[0], slice: 0.2, a: 1, life: 90, val: 2 }); }
      if (kind === 'hunted') { const n = s.spawn('anomalocaris', -330, -130); n.len = 215; n.a = 0.35; n.roll = n.d = 1; s.lay(n); n.mx = n.x; n.my = n.y; n.state = 'hunt'; n.seen = 6; n.t = 9; }
      if (kind === 'hurt') s.me.hp = s.me.st.hp * 0.3;
    }, kind);
    await p.waitForTimeout(kind === 'food' ? 10 : 420); await p.evaluate(() => { document.querySelectorAll('.go').forEach((e) => e.classList.remove('go')); document.getElementById('toasts').innerHTML = ''; armsrace.sim.step = () => {}; }); await p.waitForTimeout(250); // the water stands still for the picture
    const at = await p.evaluate(() => { const s = armsrace.sim, q = armsrace.scene.toScreen(s.me.spine[6].x, s.me.spine[6].y), r = devicePixelRatio; return { x: q.x / r, y: q.y / r, st: s.npcs.map((n) => n.state).join() }; });
    await p.screenshot({ path: path.join(OUT, `${PRE}-${i + 1}.jpg`), type: 'jpeg', quality: 86 }); await p.screenshot({ path: path.join(OUT, `${PRE}-${i + 1}-near.jpg`), type: 'jpeg', quality: 90, clip: { x: Math.max(0, at.x - 170), y: Math.max(0, at.y - 120), width: 520, height: 260 } }); console.log(kind, at.st);
  }
  // The slow key, held on the real keyboard.
  const run = async (slow) => { await p.evaluate(() => { const s = armsrace.sim; delete s.step; s.npcs = []; s.food = []; s.spawnT = s.foodT = s.nextEvent = 999; s.me = s.body(s.me.g, 0, 0, s.size()); }); if (slow) await p.keyboard.down('ShiftLeft'); await p.keyboard.down('KeyD'); await p.waitForTimeout(1300); const v = await p.evaluate(() => Math.hypot(armsrace.sim.me.vx, armsrace.sim.me.vy)); await p.keyboard.up('KeyD'); if (slow) await p.keyboard.up('ShiftLeft'); return Math.round(v); };
  console.log('speed with the keys', await run(false), 'holding slow', await run(true)); console.log('errors', bad); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
