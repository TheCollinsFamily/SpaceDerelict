/**
 * Draws every form of every part on a body, and every skin, and saves the pages to look at.
 *   node tools/build.cjs && node tools/parts.cjs [outDir]
 */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(G, 'notes', 'screens'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1800, height: 1200 } }); p.on('pageerror', (e) => console.log('ERROR', e.message)); await p.goto(pathToFileURL(path.join(G, 'dist/index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready');
  const page = async (name, go) => { await p.evaluate(go); await p.waitForTimeout(400); await p.evaluate(go); await p.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 88 }); console.log('shot', name); };
  await p.evaluate(async () => { armsrace.begin('radio', 'normal'); await armsrace.skins(); const c = document.createElement('canvas'); c.id = 'lab'; c.width = 1800; c.height = 1200; c.style.cssText = 'position:fixed;inset:0;z-index:99'; document.body.append(c);
    const A = armsrace, base = () => ({ plan: 'radio', skin: 'mackerel', hue: 0, len: 1, girth: [1, 1, 1, 1, 1], parts: [] }), mouths = ['hooks', 'rasp', 'probo', 'comb', 'mandible', 'grasp', 'cone', 'tentacle', 'shears', 'pincer'];
    window.lab = (from, to) => { const list = []; Object.keys(A.FORMS).slice(from, to).forEach((k) => [0, 1, 2].forEach((f) => { const g = base(), end = mouths.includes(k) ? 1 : k === 'tail' ? 0 : -1, P = (s, side) => ({ k, s, side, rot: 0, size: 3, f }); if (end >= 0) g.parts.push(P(end, 0)); else g.parts.push(P(0.68, -1), P(0.32, 1)); list.push({ g, name: f ? A.FORMS[k][f - 1].name : k }); })); A.bodies(document.getElementById('lab'), list, 6, 300, 170, 175); };
    window.wear = () => A.bodies(document.getElementById('lab'), A.SKINS.map((s, i) => { const g = base(); g.skin = s.key; g.parts = [['tail', 0, 0], ['feeler', 0.95, -1], ['eye', 0.84, -1], ['spine', 0.5, -1], ['spine', 0.38, -1], ['flaps', 0.5, 1], ['gill', 0.72, 1], ['plate', 0.2, -1], ['grasp', 1, 0]].map(([k, s, side]) => ({ k, s, side, rot: 0, size: 2, f: i % 3 })); return { g, name: s.name }; }), 5, 360, 240, 230); });
  await page('p1-forms', () => lab(0, 14)); await page('p2-forms', () => lab(14, 28)); await page('p3-forms', () => lab(28, 42)); await page('p4-skins', () => wear()); await page('p5-icons', () => armsrace.icons(document.getElementById('lab'))); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
