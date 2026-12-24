/**
 * Round 75 (R62b): every banner the cell stage really raises, over its counter, in the running game (?mute: nothing heard). First life
 * and then the cell are played fresh by the game's own pilot (armsrace.drive); each time a new banner comes up, the screen is shot
 * after it has faded in, with what the counter and the banner said. Nothing is staged.
 *   node tools/build.cjs && node tools/cell75.cjs <out folder> <prefix> [dist folder or -] [width height] [seconds per stage]
 * Also, at the start of the cell: the fresh cell and what it holds, and the moment its first organelle is earned (his question, round 63).
 */
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(G, 'notes', 'screens'), PRE = process.argv[3] || 'x';
const DIST = process.argv[4] && process.argv[4] !== '-' ? process.argv[4] : path.join(G, 'dist'), VW = +(process.argv[5] || 1600), VH = +(process.argv[6] || 900), SECS = +(process.argv[7] || 100);
fs.mkdirSync(OUT, { recursive: true });
const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, 6).join('-');
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  const log = []; let bad = 0;
  for (const stage of [0, 1]) {
    const p = await b.newPage({ viewport: { width: VW, height: VH } }); p.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); });
    await p.addInitScript(() => { localStorage.setItem('arms-race.intro', '1'); localStorage.setItem('arms-race.film.a_garden', '1'); });
    await p.goto(pathToFileURL(path.join(DIST, 'index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready');
    await p.evaluate((stage) => { armsrace.begin('arrow', 'normal', 0); armsrace.deepAt(stage, 'soup', false); }, stage); await p.waitForTimeout(1200);
    const state = () => p.evaluate(() => { const d = armsrace.deep, v = armsrace.dview; return { say: v.sayT > 0 ? v.say : '', sayT: v.sayT, beat: v.beat?.k ?? '', purples: d.purples, div: d.div, divs: d.divs, got: Math.round(d.me.got), need: d.need, has: [...d.has], guests: [...d.guests], org: { ...d.org }, t: +d.time.toFixed(1) }; });
    if (stage === 1 && VW === 1600) { const s = await state(); await p.screenshot({ path: path.join(OUT, `${PRE}-organelles-1-fresh-cell.jpg`), type: 'jpeg', quality: 86 }); log.push({ shot: `${PRE}-organelles-1-fresh-cell.jpg`, what: 'a fresh cell, first second', ...s }); }
    await p.evaluate(() => armsrace.drive(true));
    let last = '', n = 0, sym = false; const end = Date.now() + SECS * 1000;
    while (Date.now() < end && n < 14) {
      await p.waitForTimeout(200); const s = await state();
      if (stage === 1 && VW === 1600 && !sym && s.beat === 'sym') { await p.waitForTimeout(1700); const q = await state(); await p.screenshot({ path: path.join(OUT, `${PRE}-organelles-2-first-earned.jpg`), type: 'jpeg', quality: 86 }); log.push({ shot: `${PRE}-organelles-2-first-earned.jpg`, what: 'the first organelle earned (the sym moment)', ...q }); sym = true; continue; }
      if (s.say && s.say !== last && !s.beat) { last = s.say; await p.waitForTimeout(450); const q = await state(); const f = `${PRE}-${VW}-s${stage}-${String(++n).padStart(2, '0')}-${slug(s.say)}.jpg`; await p.screenshot({ path: path.join(OUT, f), type: 'jpeg', quality: 86 }); log.push({ shot: f, stage, banner: s.say, ...q }); }
    }
    await p.close();
  }
  fs.writeFileSync(path.join(OUT, `${PRE}-${VW}-banners.json`), JSON.stringify(log, null, 1));
  for (const l of log) console.log(l.shot, '|', l.banner ?? l.what, '| purples', l.purples, 'div', l.div, 'of', l.divs, 'has', l.has.join(','), 'guests', l.guests.join(','));
  console.log('errors', bad); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
