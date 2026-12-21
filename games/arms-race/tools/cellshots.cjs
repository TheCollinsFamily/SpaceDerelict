/**
 * Round 40: the deep past's look, at fixed moments, for a before/after page: first life in play, a purple bacterium mid-engulf (close),
 * the cell in play, a Paramecium mid-engulf (close), a division mid-pinch (close), and the fitting screen.
 * node tools/cellshots.cjs <dist folder> <out folder> <prefix>. Hidden and muted; one browser.
 */
const path = require('path'), { chromium } = require('playwright'), dist = path.resolve(process.argv[2] || path.join(__dirname, '..', 'dist')), out = path.resolve(process.argv[3] || '.'), pre = process.argv[4] || 'x';
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: 1600, height: 900 } }); let errs = 0;
  p.on('pageerror', (e) => { errs++; console.log('PAGE ERROR', e.message); });
  const shot = async (what, close) => { const f = `${pre}-${what}.jpg`; await p.screenshot({ path: path.join(out, f), type: 'jpeg', quality: 88, ...(close ? { clip: { x: 800 - 300, y: 450 - 300, width: 600, height: 600 } } : {}) }); console.log('shot', f); };
  await p.goto('file:///' + path.join(dist, 'index.html').replace(/\\/g, '/') + '?mute&noblur'); await p.waitForSelector('body.ready');
  await p.evaluate(() => { localStorage.setItem('arms-race.intro', '1'); const A = armsrace; A.begin('arrow', 'normal', 0); A.set.cards = false; A.sim.run.draft = null; A.sim.run.owed = []; A.deepAt(0, 'vent', true); });
  await p.waitForTimeout(5000); await shot('1-first-life-play');
  // A purple bacterium put against the front of the cell: the engulf, seen close.
  const feed = (k, r) => p.evaluate(({ k, r }) => { const A = armsrace, d = A.deep; A.deepPilot = () => ({ dx: 0, dy: 0, dash: false }); d.things = d.things.filter((q) => Math.hypot(q.x - d.me.x, q.y - d.me.y) > 200); const a = d.me.a + 0.5, q = d.me.r + r - 1; d.things.push({ id: 77, k, x: d.me.x + Math.cos(a) * q, y: d.me.y + Math.sin(a) * q, vx: 0, vy: 0, a: 0, r, hp: 1, t: 0, got: 0, stuck: false, c: 0 }); }, { k, r });
  await feed('purple', 9); await p.waitForTimeout(260); await shot('2-first-life-engulf-early', true); await p.waitForTimeout(300); await shot('2b-first-life-engulf-late', true);
  await p.evaluate(() => { const A = armsrace; A.deepAt(1, 'vent', true); }); await p.waitForTimeout(5000); await shot('3-cell-play');
  await feed('prey', 13); await p.waitForTimeout(450); await shot('4-cell-engulf-early', true); await p.waitForTimeout(500); await shot('4b-cell-engulf-late', true);
  // A division, not driven by the pilot, so it is seen: mid-pinch, then the fitting screen.
  await p.evaluate(() => { const A = armsrace, d = A.deep; A.deepAt(1, 'vent', false); }); await p.waitForTimeout(1500);
  await p.evaluate(() => { const d = armsrace.deep; d.me.got = d.need + 1; d.feed(0, false); }); await p.waitForTimeout(1350); await shot('5-division-pinch', true);
  await p.waitForTimeout(2200); await shot('6-after-division');
  console.log('errors', errs); await b.close(); if (errs) process.exitCode = 1;
})();
