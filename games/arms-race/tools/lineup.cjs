/**
 * Draws final bodies side by side with the game's own body drawing, the way the end screen and the editor draw them.
 *   node tools/tune.cjs builds 1 1 usual notes/bodies.json   (whole bot runs, one per first animal; writes their final bodies)
 *   node tools/lineup.cjs notes/bodies.json out.jpg
 */
const path = require('path'), fs = require('fs'), { chromium } = require('playwright');
const [inp, out] = process.argv.slice(2), list = JSON.parse(fs.readFileSync(inp, 'utf8'));
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  const p = await b.newPage({ viewport: { width: 1500, height: 900 } }), bad = []; p.on('pageerror', (e) => bad.push(e.message));
  await p.goto('file:///' + path.join(__dirname, '..', 'dist', 'index.html').replace(/\\/g, '/') + '?mute&noblur'); await p.waitForSelector('body.ready');
  await p.evaluate(async (list) => {
    document.body.innerHTML = ''; const k = document.createElement('canvas'); k.width = 1500; k.height = 900; document.body.appendChild(k); document.body.style.margin = '0';
    await armsrace.art(list.flatMap((b) => ['b_' + (b.g.skin ?? b.g.plan), ...(b.g.cover ? ['b_c' + b.g.cover] : [])]));
    armsrace.bodies(k, list, 3, 500, 300, 330);
  }, list);
  await p.waitForTimeout(500); await p.screenshot({ path: out, type: 'jpeg', quality: 86 }); await b.close();
  console.log(bad.length ? 'page errors: ' + bad.join(' | ') : 'ok ' + out);
})();
