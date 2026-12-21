/**
 * Every outline a body can have (p6), the editor wearing one, and a hunter drawing back, striking past and lying spent (70 to 72).
 *   node tools/build.cjs && node tools/shapes.cjs [outDir]
 */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(G, 'notes', 'screens'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', (e) => console.log('ERROR', e.message)); await p.goto(pathToFileURL(path.join(G, 'dist/index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready');
  const shot = async (n) => { await p.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 88 }); console.log('shot', n); };
  const parts = [['tail', 0, 0, 2], ['eye', 0.84, -1, 1], ['spine', 0.5, -1, 2], ['spine', 0.3, -1, 1], ['flaps', 0.45, 1, 2], ['leg', 0.7, 1, 1], ['grasp', 1, 0, 2]].map(([k, s, side, size]) => ({ k, s, side, rot: 0, size }));
  await p.evaluate(async (parts) => { armsrace.begin('radio', 'normal', 1); await armsrace.skins(); const c = document.createElement('canvas'); c.id = 'lab'; c.width = 1600; c.height = 900; c.style.cssText = 'position:fixed;inset:0;z-index:99'; document.body.append(c); window.draw = () => armsrace.bodies(c, armsrace.SHAPES.map((o, i) => ({ name: o.name, g: { plan: 'radio', skin: ['mackerel', 'coral', 'scales', 'trilo', 'lobo', 'koi', 'nudi', 'poison', 'mosaic'][i], hue: 0, len: 1, girth: [1, 1, 1, 1, 1], shape: o.key, parts } })), 3, 533, 300, 330); draw(); }, parts);
  await p.waitForTimeout(500); await p.evaluate(() => draw()); await shot('p6-shapes'); await p.evaluate(() => document.getElementById('lab').remove());
  await p.evaluate((parts) => { const s = armsrace.sim; armsrace.set.cards = false; s.run.draft = null; s.run.owed = []; s.tier = 5; s.dna = 400; ['grasp', 'eye', 'spine', 'flaps', 'tail', 'leg', 'plate'].forEach((k) => s.parts.add(k)); const g = armsrace.clone(s.me.g); delete g.first; g.parts = parts; g.skin = 'nudi'; s.me.g = g; s.me.st = s.stat(g); armsrace.show('play'); s.evs.push({ k: 'mate' }); }, parts);
  await p.waitForTimeout(700); for (const [i, n] of [[1, 'torpedo'], [2, 'dome'], [3, 'head'], [6, 'beads']]) { await p.locator('#ed-shapes button').nth(i).click(); await p.waitForTimeout(400); await shot('71-shape-' + n); }
  await p.locator('#ed-go').click(); await p.waitForTimeout(900);
  await p.evaluate(() => { const s = armsrace.sim; s.run.draft = null; s.run.owed = []; s.fork = null; armsrace.show('play'); s.quiet = 99; s.npcs = []; s.me.y = 700; s.me.a = 0; const n = s.spawn('anomalocaris', s.me.x + 330, 650); n.len = 230; n.a = Math.PI; s.lay(n); n.hp = n.max = 14; n.state = 'coil'; n.t = 0.3; window.N = n; document.querySelectorAll('.go').forEach((e) => e.classList.remove('go')); });
  await p.waitForTimeout(150); await shot('72-coil'); await p.evaluate(() => { N.state = 'tired'; N.t = 2.4; N.hp = 9; N.seen = 3; armsrace.sim.evs.push({ k: 'dodge', x: armsrace.sim.me.x, y: armsrace.sim.me.y }); }); await p.waitForTimeout(350); await shot('73-spent');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
