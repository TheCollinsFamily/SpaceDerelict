/**
 * Round 86: the same sea choice in two builds. Round 83's saves (just before the 3rd and 4th crossings) are loaded, live play frozen
 * (armsrace.speed(0)), Math.random set from the tick before each step, and the tool FILLS the "Eaten in this sea" bar at once (forced),
 * so each build steps only the few ticks of the crossing itself and reaches the menu from the same state (round 85's pair and a long
 * played run both drifted: 11 vs 12 animals, other parts). Shot: the menu 1.3 s after it opens, then with the mouse on the first part.
 * Read: each card's title, its "Ruled by" line, the parts it lists and the gap in px between the last part and the card's foot.
 *   node tools/fill86.cjs <saves.json> <out> <prefix> [dist or -]      1280 x 800, muted, hidden, one browser
 */
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), [, , SAVES, OUT, PRE, D] = process.argv, dist = D && D !== '-' ? D : path.join(G, 'dist'), W = 1280, H = 800;
const SEED = (n) => { let a = (n * 2654435761 + 12345) >>> 0; Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let z = a; z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61); return ((z ^ (z >>> 14)) >>> 0) / 4294967296; }; };
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  const out = [], saves = JSON.parse(fs.readFileSync(SAVES, 'utf8'));
  /* a warm-up page: the first page a browser opens has been shot with its art not loaded (round 86) */
  { const w = await b.newPage({ viewport: { width: W, height: H } }); await w.goto(pathToFileURL(path.join(dist, 'index.html')).href + '?mute&noblur'); await w.waitForSelector('body.ready'); await w.waitForTimeout(4000); await w.close(); }
  for (const k of saves) {
    const p = await b.newPage({ viewport: { width: W, height: H } }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); });
    await p.goto(pathToFileURL(path.join(dist, 'index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready'); await p.waitForTimeout(1500);
    await p.evaluate((s) => { window.__seed = eval(s); }, '(' + SEED + ')');
    await p.evaluate(async (sv) => { __seed(1); armsrace.begin('arrow', 'normal', -1); armsrace.set.cards = false; armsrace.speed(0); document.getElementById('era').style.display = 'none'; await armsrace.load(sv); armsrace.speed(0); if (armsrace.mode !== 'play') armsrace.show('play'); armsrace.speed(0); armsrace.quiet(); }, k.save);
    const st = await p.evaluate(() => { const s = armsrace.sim, was = { dna: Math.floor(s.dna), grown: Math.floor(s.growth), need: Math.round(s.need) }; s.growth = s.need; let n = 0; while (n < 6000 && armsrace.mode === 'play' && !(s.fork && s.crossT <= 0)) { __seed(n + 1); armsrace.step(1, false); armsrace.quiet(); n++; } return { ...was, ticks: n }; });
    await p.waitForFunction(() => armsrace.mode === 'fork', null, { timeout: 20000 }); await p.waitForTimeout(1300);
    /* every card's picture drawn and every picture loaded, or the first menu of a browser is shot before its art (seen in round 86) */
    const art = await p.waitForFunction(() => [...document.querySelectorAll('.way canvas.sea')].every((c) => c.classList.contains('drawn')) && [...document.images].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 60000, polling: 500 }).then(() => 'drawn', () => 'NOT ALL DRAWN'); await p.waitForTimeout(500); console.log(PRE, 'crossing', k.crossing, 'art', art);
    const shot = `${PRE}-${W}-crossing${k.crossing}-menu.jpg`; await p.screenshot({ path: path.join(OUT, shot), type: 'jpeg', quality: 88, timeout: 120000 });
    const menu = await p.evaluate(() => [...document.querySelectorAll('.way')].map((w) => { const g = w.querySelector('.got'), last = [...g.children].pop(), wr = w.getBoundingClientRect(); return { title: w.querySelector('h3').textContent, ruled: [...w.querySelectorAll('.txt p')].map((x) => x.textContent).find((x) => x.startsWith('Ruled')), parts: [...g.querySelectorAll('canvas')].map((c) => c.title.replace(/ \(new.*$/, '')), named: g.querySelectorAll('.pt i').length, gapPx: Math.round(wr.bottom - last.getBoundingClientRect().bottom) }; }));
    await p.hover('.way .got canvas'); await p.waitForTimeout(300); const hover = `${PRE}-${W}-crossing${k.crossing}-hover.jpg`; await p.screenshot({ path: path.join(OUT, hover), type: 'jpeg', quality: 88, timeout: 120000 });
    out.push({ crossing: k.crossing, ...st, shot, hover, menu }); console.log(PRE, 'crossing', k.crossing, JSON.stringify(st), JSON.stringify(menu.map((x) => [x.title, x.ruled.replace(/^Ruled by /, ''), x.parts.join('/'), x.named, x.gapPx])), 'errors', bad); await p.close();
  }
  fs.writeFileSync(path.join(OUT, `${PRE}-fill86.json`), JSON.stringify(out, null, 1)); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
