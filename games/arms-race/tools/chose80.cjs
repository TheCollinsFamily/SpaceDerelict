/**
 * Round 80 (R78b, the round 78 critic: the same "now blue ... that is natural selection" panel opens almost every sea choice): plays a line
 * from a fresh save with the game's own bot, the way tools/walk.cjs plays its line, and shoots each sea-choice screen ("Where now?") up to
 * the 4th crossing: the whole screen, and the "What happened in ..." box alone. Writes <pre>-<w>-chose.json: per crossing, the box's text,
 * its word count and height. Nothing is forced: every crossing is played.
 *   node tools/chose80.cjs <out folder> <prefix> [dist folder or -] [width height]      (muted, hidden, one browser)
 */
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || '.', PRE = process.argv[3] || 'x', DIST = process.argv[4] && process.argv[4] !== '-' ? process.argv[4] : path.join(G, 'dist');
const VW = +(process.argv[5] || 1600), VH = +(process.argv[6] || 900), FORKS = 4;
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  const p = await b.newPage({ viewport: { width: VW, height: VH } }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); });
  await p.goto(pathToFileURL(path.join(DIST, 'index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready'); await p.waitForTimeout(1500);
  const ev = (f, a) => p.evaluate(f, a); await ev(() => { armsrace.begin('arrow', 'normal', -1); armsrace.set.cards = false; document.getElementById('era').style.display = 'none'; });
  const out = [], t0 = Date.now();
  while (out.length < FORKS && Date.now() - t0 < 14 * 60e3) {
    const s = await ev(() => { const q = armsrace.sim; for (let i = 0; i < 20 && armsrace.mode === 'play' && !q.fork; i++) armsrace.step(30, true, true); return armsrace.mode; });
    if (s === 'play') { if (await ev(() => !!armsrace.sim.fork)) await p.waitForFunction(() => armsrace.mode !== 'play' || !armsrace.sim.fork, null, { timeout: 20000 }).catch(() => {}); continue; }
    if (s === 'fork') {
      await p.waitForTimeout(1300); const n = out.length + 1, m = await ev(() => { const e = document.querySelector('#f-chose .why'), r = e.getBoundingClientRect(); return { sea: armsrace.sim.mark?.sea, text: e.innerText.replace(/\s+/g, ' ').trim(), words: e.innerText.split(/\s+/).filter(Boolean).length, h: Math.round(document.getElementById('f-chose').getBoundingClientRect().height), brief: e.classList.contains('brief') }; });
      const shot = `${PRE}-${VW}-chose-${n}.jpg`, box = `${PRE}-${VW}-chose-${n}-box.jpg`; await p.screenshot({ path: path.join(OUT, shot), type: 'jpeg', quality: 86 }); await (await p.$('#f-chose')).screenshot({ path: path.join(OUT, box), type: 'jpeg', quality: 90 });
      out.push({ n, shot, box, ...m }); console.log(PRE, VW, n, m.sea, 'words', m.words, 'height', m.h, m.brief ? 'brief' : 'full');
      await ev(() => { const w = [...document.querySelectorAll('.way')]; w[Math.floor(Math.random() * w.length)].click(); }); await p.waitForTimeout(500); continue;
    }
    if (s === 'film') { await ev(() => document.getElementById('film').dispatchEvent(new PointerEvent('pointerdown'))); await p.waitForTimeout(400); continue; }
    if (s === 'age') { await ev(() => document.getElementById('ag-go').click()); await p.waitForTimeout(300); continue; }
    await ev(() => { if (armsrace.mode !== 'play') armsrace.show('play'); }); await p.waitForTimeout(200);
  }
  fs.writeFileSync(path.join(OUT, `${PRE}-${VW}-chose.json`), JSON.stringify(out, null, 1)); console.log('crossings', out.length, 'errors', bad, 'minutes', ((Date.now() - t0) / 60e3).toFixed(1)); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
