/**
 * The deep past in real time, as a player sees it: each stage played by the pilot at the game's own speed, a picture every
 * 1.5 seconds, choices clicked for real. node tools/cell.cjs [out folder] [prefix]. Hidden and muted. Pictures <prefix>-<stage>-<n>.jpg.
 */
const path = require('path'), { chromium } = require('playwright'), out = path.resolve(process.argv[2] || path.join(__dirname, '..', 'notes', 'screens')), pre = process.argv[3] || '96-cell';
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] }), p = await b.newPage({ viewport: { width: 1600, height: 900 } }); let errs = 0; p.on('pageerror', (e) => { errs++; console.log('PAGE ERROR', e.message); });
  await p.goto('file:///' + path.join(__dirname, '..', 'dist', 'index.html').replace(/\\/g, '/') + '?mute&noblur'); await p.waitForSelector('body.ready');
  await p.evaluate(() => localStorage.setItem('arms-race.intro', '1'));
  const fps = [];
  for (const stage of [0, 1]) {
    await p.evaluate((st) => armsrace.deepAt(st, 'soup'), stage);
    for (let n = 1; n <= 8; n++) {
      await p.waitForTimeout(1500); if (await p.$('#deep-ui:not([hidden]) [data-k], #deep-ui:not([hidden]) #dg-on')) { const k = await p.$('#deep-ui [data-k]'); await (k ?? await p.$('#dg-on')).click(); }
      const f = await p.evaluate(() => new Promise((r) => { let n = 0; const t0 = performance.now(); const go = () => { if (++n < 30) requestAnimationFrame(go); else r(30000 / (performance.now() - t0)); }; requestAnimationFrame(go); })); fps.push(f);
      await p.screenshot({ path: path.join(out, `${pre}-${stage}-${n}.jpg`), type: 'jpeg', quality: 82 });
    }
    console.log('stage', stage, JSON.stringify(await p.evaluate(() => { const d = armsrace.deep; return { div: d.div, got: Math.round(d.me.got), r: Math.round(d.me.r), things: d.things.length, deaths: d.deaths }; })));
  }
  console.log('fps', Math.round(Math.min(...fps)), 'to', Math.round(Math.max(...fps)), 'errors', errs); await b.close();
})();
