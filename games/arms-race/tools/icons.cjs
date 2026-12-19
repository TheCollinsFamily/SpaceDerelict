/**
 * Measures how big each part is drawn and where its middle is, for the FIT table in src/draw.ts (so every icon fills its square).
 * Run after a part's drawing changes: node tools/build.cjs && node tools/icons.cjs, then paste the line it prints.
 */
const { chromium } = require('playwright'), path = require('path'), http = require('http'), fs = require('fs');
const D = path.join(__dirname, '..', 'dist');
(async () => {
  const srv = http.createServer((q, s) => { const f = path.join(D, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(D) || !fs.existsSync(f)) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' }[path.extname(f)] }); fs.createReadStream(f).pipe(s); }).listen(0, '127.0.0.1'); await new Promise((ok) => srv.once('listening', ok));
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] }), p = await b.newPage();
  await p.goto(`http://127.0.0.1:${srv.address().port}/?mute&noblur`); await p.waitForSelector('body.ready');
  console.log(await p.evaluate(() => armsrace.measure())); await b.close(); srv.close();
})();
