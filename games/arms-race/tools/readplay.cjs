/**
 * Does the narrator really read the words on screen? The built game WITHOUT ?mute, in a hidden browser with its sound output muted
 * (--mute-audio: nothing reaches the speakers) and no speechSynthesis at all: the cell stage is started, and every narrator file the page
 * asks for is logged with whether it loaded and played to its end. Fails if a read_ file failed to load or decode, or none played.
 *   node tools/build.cjs && node tools/readplay.cjs
 */
const path = require('path'), { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  await ctx.addInitScript(() => {
    try { Object.defineProperty(window, 'speechSynthesis', { value: undefined }); } catch { /* none */ }
    window.__voice = []; const A = window.Audio;
    window.Audio = function (src) { const el = new A(src), rec = { src: String(src), played: false, ended: false, error: '' }; window.__voice.push(rec); el.addEventListener('playing', () => { rec.played = true; }); el.addEventListener('ended', () => { rec.ended = true; }); el.addEventListener('error', () => { rec.error = String(el.error && el.error.code); }); return el; };
  });
  const p = await ctx.newPage(); let errs = 0; p.on('pageerror', (e) => { errs++; console.log('PAGE ERROR', e.message); });
  await p.goto('file:///' + path.join(__dirname, '..', 'dist', 'index.html').replace(/\\/g, '/') + '?noblur'); await p.waitForSelector('body.ready');
  await p.click('#t-cell'); await p.click('#hub-new') /* round 165 */; await p.waitForTimeout(25000);
  const v = await p.evaluate(() => window.__voice), r = v.filter((x) => /voice\/read_/.test(x.src));
  for (const x of r) console.log((x.error ? 'ERROR ' + x.error : x.ended ? 'played to the end' : x.played ? 'playing (cut off by a newer line)' : 'asked'), x.src.split('/').pop());
  const said = await p.evaluate(() => window.armsrace.readLog.slice(-8));
  console.log('words read:', JSON.stringify(said, null, 1));
  const bad = r.filter((x) => x.error).length, ok = r.filter((x) => x.played).length;
  console.log(`${r.length} narrator files asked for, ${ok} played, ${bad} failed, page errors ${errs}`);
  await b.close(); if (bad || !ok || errs) process.exit(1);
})();
