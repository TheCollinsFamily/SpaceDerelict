/**
 * Round 78: the cell picker (title, The cell) and the cell in play: does anything jump when the pointer goes over a cell? Measures every
 * picker tile, the panels around them, and the in-play side panels (genes, what you hold) at rest, with each tile hovered, and with the
 * pointer over the player's cell in play. Frames at rest and at the biggest move.
 *   node tools/pickjump78.cjs <out folder> <prefix> [dist folder or -] [width height]      (muted, hidden, one browser)
 */
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || '.', PRE = process.argv[3] || 'x', DIST = process.argv[4] && process.argv[4] !== '-' ? process.argv[4] : path.join(G, 'dist');
const VW = +(process.argv[5] || 1600), VH = +(process.argv[6] || 900);
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  const p = await b.newPage({ viewport: { width: VW, height: VH } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('arms-race.intro', '1'); localStorage.setItem('arms-race.film.a_garden', '1'); });
  await p.goto(pathToFileURL(path.join(DIST, 'index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready'); await p.waitForTimeout(1500);
  await p.click('#t-cell'); await p.click('#hub-new') /* round 165 */; await p.waitForTimeout(2500);
  const boxes = (sel) => p.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.offsetParent).map((e) => { const q = e.getBoundingClientRect(); return { k: e.dataset.s || e.id || e.className, x: Math.round(q.left), y: Math.round(q.top), w: Math.round(q.width), h: Math.round(q.height) }; }), sel);
  const SEL = '#deep-ui .strain, #deep-ui .water, #deep-ui .docopen, #deep-ui button';
  const rest = await boxes(SEL); await p.screenshot({ path: path.join(OUT, `${PRE}-${VW}-pick-rest.jpg`), type: 'jpeg', quality: 86 });
  const diff = (a) => { let m = 0, who = ''; for (const r of rest) { const q = a.find((x) => x.k === r.k); if (!q) continue; const d = Math.max(Math.abs(q.x - r.x), Math.abs(q.y - r.y), Math.abs(q.w - r.w), Math.abs(q.h - r.h)); if (d > m) { m = d; who = r.k; } } return { m, who }; };
  const rows = []; let worst = { m: -1 };
  for (const t of await p.$$('#deep-ui .strain')) { const bb = await t.boundingBox(); const k = await t.getAttribute('data-s'); await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2, { steps: 4 }); await p.waitForTimeout(450); const d = diff(await boxes(SEL)); rows.push({ what: 'picker tile ' + k, ...d }); if (d.m > worst.m) { worst = { what: 'picker tile ' + k, ...d }; await p.screenshot({ path: path.join(OUT, `${PRE}-${VW}-pick-worst.jpg`), type: 'jpeg', quality: 86 }); } await p.mouse.move(5, 5); await p.waitForTimeout(250); }
  // In play: the pointer over your own cell.
  const go = await p.$('#deep-ui button.main'); if (go) { await go.click(); await p.waitForTimeout(3500); }
  const playSel = '#deep-ui *'; const prest = await boxes(playSel); await p.screenshot({ path: path.join(OUT, `${PRE}-${VW}-play-rest.jpg`), type: 'jpeg', quality: 86 });
  const me = await p.evaluate(() => { const d = armsrace.deep, v = armsrace.dview; return d && v && v.toScreen ? v.toScreen(d.me.x, d.me.y) : { x: innerWidth / 2, y: innerHeight / 2 }; });
  await p.mouse.move(me.x, me.y, { steps: 5 }); await p.waitForTimeout(600); const pnow = await boxes(playSel); await p.screenshot({ path: path.join(OUT, `${PRE}-${VW}-play-hover.jpg`), type: 'jpeg', quality: 86 });
  let pm = 0; for (const r of prest) { const q = pnow.find((x) => x.k === r.k); if (q) pm = Math.max(pm, Math.abs(q.x - r.x), Math.abs(q.y - r.y)); }
  const res = { size: `${VW}x${VH}`, rows, worst, play: { moved: pm, before: prest.length, after: pnow.length }, errors: errs };
  fs.writeFileSync(path.join(OUT, `${PRE}-${VW}-pickjump.json`), JSON.stringify(res, null, 1));
  console.log(PRE, VW, 'picker worst', worst.m, 'px', worst.what, '(moved:', worst.who + ')', '| in play, pointer on the cell: moved', pm, 'px; DOM boxes', prest.length, '->', pnow.length); for (const r of rows) console.log('  ', r.what.padEnd(22), r.m, r.who); console.log('errors', errs.length);
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
