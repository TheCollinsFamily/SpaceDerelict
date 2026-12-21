/**
 * Every part that follows the skin, in the middle, near an end, on the belly and round the tail, in four sizes: on an oval and on a bent body.
 *   node tools/build.cjs && node tools/rim.cjs [outDir] [prefix] [index.html]
 */
const { chromium } = require('playwright'), path = require('path'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(G, 'notes', 'screens'), PRE = process.argv[3] || '90-rim', DIST = process.argv[4] || path.join(G, 'dist/index.html');
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1800, height: 1200 } }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); }); await p.goto(pathToFileURL(DIST).href + '?mute&noblur'); await p.waitForSelector('body.ready');
  await p.evaluate(async () => { armsrace.begin('radio', 'normal'); await armsrace.skins(); const c = document.createElement('canvas'); c.id = 'lab'; c.width = 1800; c.height = 1200; c.style.cssText = 'position:fixed;inset:0;z-index:99'; document.body.append(c); });
  const draw = (kinds) => p.evaluate((kinds) => { const list = []; for (const k of kinds) for (const [name, parts] of [['tail end', [[0, 0, 2]]], ['sides', [[0.2, -1, 2], [0.85, -1, 2], [0.5, 1, 2]]], ['small, medium, large', [[0.14, -1, 1], [0.42, -1, 2], [0.8, -1, 3]]], ['huge', [[0.4, -1, 4]]]]) list.push({ g: { plan: 'radio', skin: 'mackerel', hue: 0, len: 1, girth: [1.2, 1.3, 1.3, 1.3, 1.2], parts: parts.map(([s, side, size]) => ({ k, s: ['leg', 'bristle', 'paddle'].includes(k) && !side ? 0.3 : s, side: ['leg', 'bristle', 'paddle'].includes(k) ? 1 : side, rot: 0, size })) }, name: k + ', ' + name }); armsrace.bodies(document.getElementById('lab'), list, 4, 450, 235, 300); }, kinds);
  for (const [i, kinds] of [['cilia', 'hairs', 'slime', 'ribbon', 'plate'], ['pigment', 'venom', 'shock', 'lateral', 'enroll'], ['leg', 'bristle', 'flaps', 'paddle', 'spine']].entries()) { await draw(kinds); await p.waitForTimeout(400); await draw(kinds); await p.screenshot({ path: path.join(OUT, `${PRE}-${i + 1}.jpg`), type: 'jpeg', quality: 88 }); }
  console.log('errors', bad); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
