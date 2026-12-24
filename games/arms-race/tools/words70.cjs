/**
 * Round 70: the sea's floating words, in the running game (muted): the same bursts the critic saw pile on the animal ("+1.4" five times,
 * "not food for you" three times, "caught unawares") are fired at once at the animal; prints how many words are in the air and shoots it.
 *   node tools/words70.cjs <shot.jpg>
 */
const path = require('path'), { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); let errs = 0; p.on('pageerror', (e) => { errs++; console.log('PAGE ERROR', e.message); });
  await p.addInitScript(() => { localStorage.setItem('arms-race.intro', '1'); localStorage.setItem('arms-race.film.a_garden', '1'); });
  await p.goto('file:///' + path.join(__dirname, '..', 'dist', 'index.html').replace(/\\/g, '/') + '?mute&noblur'); await p.waitForSelector('body.ready');
  await p.evaluate(() => { armsrace.begin('arrow', 'normal'); armsrace.set.cards = false; document.getElementById('era').style.display = 'none'; }); await p.waitForTimeout(1500);
  const n = await p.evaluate(() => { const s = armsrace.sim, sc = armsrace.scene, x = s.me.x, y = s.me.y - 20; for (let i = 0; i < 5; i++) sc.text(x + i * 8, y + i * 4, '+1.4', '#ffe08a'); for (let i = 0; i < 3; i++) sc.text(x - 30, y + 10, 'not food for you', '#9fb2b8'); sc.text(x + 10, y, 'caught unawares', '#ffd36e'); return sc.fx.filter((f) => f.kind === 'text').map((f) => f.text); });
  console.log('words in the air:', JSON.stringify(n)); await p.waitForTimeout(250); await p.screenshot({ path: path.resolve(process.argv[2]), type: 'jpeg', quality: 85 }); console.log('errors', errs); await b.close();
})();
