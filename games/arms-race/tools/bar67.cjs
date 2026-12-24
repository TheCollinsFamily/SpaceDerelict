// R66b in the running game (?mute): the "Eaten in this sea" bar against its number, 60 ms after a jump (a sea change, a big meal).
const { chromium } = require('C:/Users/Merry/dev/space-derelict/games/arms-race/node_modules/playwright');
(async () => { const b = await chromium.launch({ executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); await p.addInitScript(() => { localStorage.setItem('arms-race.intro', '1'); localStorage.setItem('arms-race.film.a_garden', '1'); });
  await p.goto('file:///' + process.argv[2] + '?mute&noblur'); await p.waitForSelector('body.ready');
  await p.evaluate(() => { const A = armsrace; A.set.cards = false; A.begin('arrow', 'normal'); }); await p.waitForTimeout(1500);
  const read = () => p.evaluate(() => { const bar = document.getElementById('h-grow'), out = bar.parentElement.getBoundingClientRect().width; return document.getElementById('h-grown').textContent + '  bar ' + Math.round(100 * bar.getBoundingClientRect().width / out) + '%'; });
  await p.evaluate(() => { const s = armsrace.sim; s.growth = s.need * 0.97; }); await p.waitForTimeout(60); console.log('a big jump up, 60 ms later:', await read());
  await p.evaluate(() => { const s = armsrace.sim; s.tier = 5; s.growth = 0; }); await p.waitForTimeout(60); console.log('a new sea, 60 ms later:  ', await read());
  await p.screenshot({ path: process.argv[3], type: 'jpeg', quality: 82, clip: { x: 560, y: 800, width: 480, height: 100 } }); await b.close(); })();
