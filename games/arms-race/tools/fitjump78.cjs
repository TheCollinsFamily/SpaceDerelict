/**
 * Round 78: do the fitting screen's side columns move when something is hovered (his complaint: "hovering over the cell makes the side
 * bars jump apart because of the text that appears under it")? Plays a cell stage with the pilot until its first division opens the
 * fitting screen (or, if it has not in 60 s, opens it with Deep.fit, and says so), then measures the two columns, the cell and the line
 * under it at rest, while the cell is hovered, and while each organelle and part is hovered. Frames at rest and at the biggest move.
 *   node tools/fitjump78.cjs <out folder> <prefix> [dist folder or -] [width height]      (muted, hidden, one browser)
 */
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || '.', PRE = process.argv[3] || 'x', DIST = process.argv[4] && process.argv[4] !== '-' ? process.argv[4] : path.join(G, 'dist');
const VW = +(process.argv[5] || 1600), VH = +(process.argv[6] || 900);
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  const p = await b.newPage({ viewport: { width: VW, height: VH } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('arms-race.intro', '1'); localStorage.setItem('arms-race.film.a_garden', '1'); });
  await p.goto(pathToFileURL(path.join(DIST, 'index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready');
  await p.evaluate(() => { armsrace.begin('arrow', 'normal', 0); armsrace.deepAt(1, 'soup', false); armsrace.drive(true); });
  const open = () => p.evaluate(() => !!document.getElementById('fit-say') && !!document.getElementById('fit-say').offsetParent);
  let forced = true; for (let i = 0; i < 240; i++) { await p.waitForTimeout(250); if (await open()) { forced = false; break; } }
  if (forced) { await p.evaluate(() => { armsrace.drive(false); armsrace.deep.fit = true; }); for (let i = 0; i < 40 && !(await open()); i++) await p.waitForTimeout(100); }
  await p.evaluate(() => armsrace.drive(false)); await p.mouse.move(5, 5); await p.waitForTimeout(1200);
  const box = () => p.evaluate(() => { const r = (el) => { if (!el || !el.offsetParent) return null; const q = el.getBoundingClientRect(); return { x: Math.round(q.left), y: Math.round(q.top), w: Math.round(q.width), h: Math.round(q.height) }; };
    const vis = (sel) => [...document.querySelectorAll(sel)].find((e) => e.offsetParent); return { L: r(vis('.dv-col.l')), R: r(vis('.dv-col.r')), cell: r(document.getElementById('fit-cv')), say: r(document.getElementById('fit-say')), text: document.getElementById('fit-say').innerText.replace(/\s+/g, ' '), clip: document.getElementById('fit-say').scrollHeight - document.getElementById('fit-say').clientHeight /* round 78: px of text cut off by the fixed box */ }; });
  let rest = await box(); const rest0 = rest; await p.screenshot({ path: path.join(OUT, `${PRE}-${VW}-rest.jpg`), type: 'jpeg', quality: 86 });
  const moved = (a) => Math.max(...['L', 'R', 'cell'].flatMap((k) => a[k] && rest[k] ? [Math.abs(a[k].x - rest[k].x), Math.abs(a[k].y - rest[k].y)] : [0]));
  const rows = []; let worst = null;
  const hover = async (what, sel, tab) => { if (tab) { await p.click(`.dv-tabs button[data-tab="${tab}"]`); await p.mouse.move(5, 5); await p.waitForTimeout(400); rest = await box(); /* each tab against its own columns at rest */ } const el = await p.$(sel); if (!el) return; const bb = await el.boundingBox(); if (!bb) return; await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2, { steps: 4 }); await p.waitForTimeout(450); const a = await box(); const m = moved(a); rows.push({ what, moved: m, clip: a.clip, L: a.L, R: a.R, cell: a.cell, say: a.say, text: a.text }); if (!worst || m > worst.moved) { worst = { what, moved: m }; await p.screenshot({ path: path.join(OUT, `${PRE}-${VW}-worst.jpg`), type: 'jpeg', quality: 86 }); } if (['organelle nucleus', 'organelle mito', 'organelle centri', 'organelle er'].includes(what)) await p.screenshot({ path: path.join(OUT, `${PRE}-${VW}-${what.split(' ')[1]}.jpg`), type: 'jpeg', quality: 86 }); /* round 78 */ if (what === 'the cell') await p.screenshot({ path: path.join(OUT, `${PRE}-${VW}-cell.jpg`), type: 'jpeg', quality: 86 }); await p.mouse.move(5, 5); await p.waitForTimeout(300); };
  await hover('the cell', '#fit-cv');
  for (const k of await p.$$eval('.dv-col[data-for="org"] .dv-chip', (a) => a.map((e) => e.dataset.o))) await hover('organelle ' + k, `.dv-chip[data-o="${k}"]`);
  const parts = await p.$$eval('.dv-col[data-for="parts"] .dv-chip', (a) => a.map((e, i) => i)); for (const i of parts.slice(0, 6)) await hover('part chip ' + (i + 1), `.dv-col[data-for="parts"] .dv-chip >> nth=${i}`, i === 0 ? 'parts' : null);
  const res = { size: `${VW}x${VH}`, forced, rest: rest0, worst, rows, errors: errs };
  fs.writeFileSync(path.join(OUT, `${PRE}-${VW}-fitjump.json`), JSON.stringify(res, null, 1));
  console.log(PRE, VW, forced ? 'FORCED open' : 'opened by play', 'rest say', rest.say && rest.say.h, 'px tall; worst move', worst && worst.moved, 'px on', worst && worst.what); for (const r of rows) console.log('  ', r.what.padEnd(22), 'moved', r.moved, 'say h', r.say && r.say.h, 'cut off', r.clip, '|', r.text.slice(0, 70)); console.log('errors', errs.length);
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
