// Round 67: his question, in the running game (?mute, nothing heard). A fresh cell at the start of the cell stage, with what it holds,
// and the moment its first organelle is earned (the 'sym' moment: a purple bacterium swallowed and kept), with the narrator's words.
const { chromium } = require('C:/Users/Merry/dev/space-derelict/games/arms-race/node_modules/playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('arms-race.intro', '1'); localStorage.setItem('arms-race.film.a_garden', '1'); });
  await p.goto('file:///C:/Users/Merry/dev/space-derelict/games/arms-race/dist/index.html?mute&noblur'); await p.waitForSelector('body.ready');
  await p.evaluate(() => { const A = armsrace; A.begin('arrow', 'normal', 0); A.deepAt(1, 'soup', false); });
  const what = () => p.evaluate(() => { const d = armsrace.deep; return { t: +d.time.toFixed(1), org: { ...d.org }, guests: [...d.guests], parts: [...d.has] }; });
  await p.waitForTimeout(900); console.log('start:', JSON.stringify(await what())); await p.screenshot({ path: out + '/org67-1-fresh-cell.jpg', type: 'jpeg', quality: 85 });
  await p.evaluate(() => armsrace.drive(true)); let got = null;
  for (let i = 0; i < 360 && !got; i++) { await p.waitForTimeout(250); const s = await p.evaluate(() => { const v = armsrace.dview; return v?.beat ? { k: v.beat.k, t: v.beat.t, say: v.say ?? '' } : null; }); if (s && s.k === 'sym' && s.t > 1.6) got = s; }
  if (got) { await p.screenshot({ path: out + '/org67-2-first-earned.jpg', type: 'jpeg', quality: 85 }); console.log('earned:', JSON.stringify(got), JSON.stringify(await what())); } else console.log('no sym moment in 30 s');
  const read = await p.evaluate(() => armsrace.readLog.slice(-6)); console.log('read:', JSON.stringify(read)); console.log('errors', errs.length, errs.slice(0, 2)); await b.close();
})();
