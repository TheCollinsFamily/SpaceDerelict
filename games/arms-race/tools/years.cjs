/**
 * Photographs the same sea in every kind of year, with a dressed body, to look at.
 *   node tools/build.cjs && node tools/years.cjs [outDir]
 */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(G, 'notes', 'screens'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', (e) => console.log('ERROR', e.message)); await p.goto(pathToFileURL(path.join(G, 'dist/index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready');
  await p.evaluate(async () => { armsrace.begin('radio', 'normal', 1); await armsrace.skins(); const s = armsrace.sim; armsrace.set.cards = false; s.run.draft = null; s.run.owed = []; armsrace.show('play');
    const g = armsrace.clone(s.me.g); delete g.first; g.skin = 'mackerel'; g.trim = 3; g.girth = [0.8, 1.15, 1.25, 1.1, 0.9]; g.parts = [['grasp', 1, 0, 2, 2], ['tail', 0, 0, 3, 1], ['eye', 0.84, -1, 2, 2], ['spine', 0.45, -1, 2, 0], ['spine', 0.3, -1, 2, 1], ['flaps', 0.5, 1, 3, 1], ['gill', 0.75, 1, 1, 1], ['feeler', 0.96, -1, 1, 1]].map(([k, s, side, size, f]) => ({ k, s, side, size, f, rot: 0 })); window.G = g; });
  const years = ['calm', 'feast', 'warm', 'glass', 'molting', 'lean', 'mating', 'sick', 'red', 'night', 'thin', 'hunted', 'cold', 'storm'];
  for (const y of years) {
    await p.evaluate((y) => { const s = armsrace.sim; s.tier = 5; s.sites[5] = 0; s.run.conds[5] = y; s.zoomLeft = 1; s.growth = 60; s.quiet = 99; s.fork = null; s.run.over = null; s.me.g = armsrace.clone(G); s.me.st = s.stat(s.me.g); s.me.hp = s.me.st.hp; s.me.hurt = 0; s.me.x = 0; s.me.y = 900; s.me.a = 0; s.me.spine.forEach((q, i) => { q.x = -i * 12; q.y = 900; }); s.npcs = []; s.food = []; s.populate(true); s.populateFood(true); armsrace.scene.snap(s); armsrace.scene.fade = 0; document.querySelectorAll('.go').forEach((e) => e.classList.remove('go')); armsrace.show('play'); }, y);
    await p.mouse.move(1250, 470); await p.waitForTimeout(y === 'calm' ? 2500 : 1300); await p.evaluate(() => { document.querySelectorAll('.go').forEach((e) => e.classList.remove('go')); }); await p.screenshot({ path: path.join(OUT, 'y-' + y + '.jpg'), type: 'jpeg', quality: 84 });
  } console.log('shots', years.length); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
