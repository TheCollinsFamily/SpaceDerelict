/** Round 177 (the stand-in: "a page with one cutaway per sea, desktop and phone, each next to the same moment without the cutaway"): each of
 *  the Cambrian's six seas begun on its own (armsrace.seaAt, seeded), played by the game's own pilot (steer) at `speed` times the game's pace,
 *  (the cutaway itself at the game's own pace) until the game cuts away (src/main.ts watchCut) or `--max` seconds of the sea's own time pass. At the cut's height the sea is held still and
 *  two frames are saved from the game's canvas: the cutaway as the game drew it, and the same moment as play shows it with no cutaway
 *  (armsrace.plainNow: the camera on your animal, no bars, no push). Nothing is staged: a sea with no cutaway says so.
 *    node tools/cutaway.cjs [--out <folder>] [--tag now] [--phone] [--speed 4] [--seed CUT] [--max 150] [--seas 0,1,2,3,4,5]
 *  Files: <tag>-cut-<sea>[-phone].jpg, <tag>-plain-<sea>[-phone].jpg, <tag>-cut[-phone].json. One browser at a time; muted. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const G = path.join(__dirname, '..'), O = path.resolve(arg('out', path.join(G, 'notes', 'cutaway'))), TAG = arg('tag', 'now'), PHONE = process.argv.includes('--phone'), SPEED = +arg('speed', 4), SEED = arg('seed', 'CUT'), MAX = +arg('max', 150), SEAS = arg('seas', '0,1,2,3,4,5').split(',').map(Number);
const CH = process.env.CHROME ?? 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', sfx = PHONE ? '-phone' : '';
fs.mkdirSync(O, { recursive: true });
const answer = () => { const A = window.armsrace, vis = (u) => u && !u.hidden && getComputedStyle(u).display !== 'none' && u.getClientRects().length > 0;
  if (document.getElementById('reel')) return null; if (A.mode === 'film') { document.getElementById('film-v')?.dispatchEvent(new Event('ended')); return 'film'; }
  { const sh = document.getElementById('shed'); if (sh && vis(sh)) { document.getElementById('sh-skip')?.click(); return 'shed: skip'; } }
  { const w = document.querySelector('#fork #f-ways button.way:not([disabled])'); if (w && vis(document.getElementById('fork'))) { w.click(); return 'fork'; } }
  { const ed = document.getElementById('editor'); if (ed && vis(ed)) { const b = document.getElementById('ed-go'); if (b && !b.disabled) { b.click(); return 'editor: hatch'; } } }
  { const on = document.getElementById('dg-on'); if (on && vis(on)) { on.click(); return 'into the Cambrian'; } }
  for (const u of [document.querySelector('#deep-ui'), ...document.querySelectorAll('section.screen')]) { if (!u || ['play', 'deep', 'title', 'hub', 'hud', 'pause', 'settings', 'log', 'records', 'grave'].includes(u.id) || !vis(u)) continue;
    const m = u.querySelector('button.main:not([disabled])'), c = [...u.querySelectorAll('button:not([disabled])')].filter((b) => vis(b) && !b.classList.contains('main') && !b.closest('.seg') && !/title|back|fossil|skip|quit|again|log|lines|set/i.test(b.id + ' ' + b.textContent.trim().slice(0, 14)));
    if (m && vis(m)) { m.click(); return u.id; } if (c[0]) { c[0].click(); return u.id + ' [' + c[0].textContent.trim().slice(0, 24) + ']'; } }
  return null; };
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: CH, args: ['--mute-audio'] }), vp = PHONE ? { width: 844, height: 390 } : { width: 960, height: 540 };
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, ...(PHONE ? { isMobile: true, hasTouch: true } : {}) }), p = await ctx.newPage(), errs = [], t0 = Date.now(); p.on('pageerror', (e) => errs.push(e.message));
  const log = (s) => { console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(4)}s ${s}`); };
  await p.addInitScript(() => { localStorage.setItem('arms-race.intro', '1'); localStorage.setItem('arms-race.meta', JSON.stringify({ tasted: 1 })); });
  /* served over http from dist/, as `npm start` serves it (from a file the game's pictures taint its canvas) */
  const D = path.join(G, 'dist'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.webm': 'video/webm', '.mp4': 'video/mp4', '.json': 'application/json', '.ico': 'image/x-icon' };
  const srv = require('http').createServer((q, r) => { const f = path.join(D, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); if (!f.startsWith(D) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?mute&noblur`); await p.waitForTimeout(2500);
  const save = (f, url) => fs.writeFileSync(path.join(O, f), Buffer.from(url.split(',')[1], 'base64'));
  const out = [];
  for (const sea of SEAS) {
    const r = await p.evaluate(([t, c]) => window.armsrace.seaAt(t, 0, c), [sea, SEED + sea]); await p.evaluate(() => { window.armsrace._pl = 0; });
    let got = null; const s0 = await p.evaluate(() => window.armsrace.sim.time);
    for (let i = 0; i < 4000; i++) {
      await p.evaluate((n) => { const A = window.armsrace; A.speed(A.cutNow() ? 1 : n) /* a cutaway at the game's own pace, as a player sees it: the camera eases in real time and the cut on the sea's clock, so at 4x it was taken before the camera got there */; if (A.mode === 'play' && !A._pl) { A.steer(true); A._pl = 1; } }, SPEED).catch(() => {});
      const a = await p.evaluate(`(${answer})()`).catch(() => null); if (a) log('answered: ' + a);
      const q = await p.evaluate(() => { const A = window.armsrace; return { c: A.cutNow(), t: A.sim.time, tier: A.sim.tier, mode: A.mode }; });
      if (q.tier !== r.tier || q.mode === 'grave') { log(`sea ${sea + 1}: left it (${q.mode}, sea ${q.tier + 1}) before a cutaway`); break; }
      if (q.c && q.c.t >= q.c.T * 0.5) { await p.evaluate(() => window.armsrace.speed(0)); await p.waitForTimeout(250);
        const f = await p.evaluate(() => ({ cut: document.querySelector('canvas').toDataURL('image/jpeg', 0.85), plain: window.armsrace.plainNow() }));
        save(`${TAG}-cut-${sea}${sfx}.jpg`, f.cut); save(`${TAG}-plain-${sea}${sfx}.jpg`, f.plain); got = { ...q.c, at: +(q.t - s0).toFixed(1) };
        await p.evaluate((n) => window.armsrace.speed(n), SPEED); for (let j = 0; j < 40 && (await p.evaluate(() => !!window.armsrace.cutNow())); j++) await p.waitForTimeout(100); break; }
      if (q.t - s0 > MAX) { log(`sea ${sea + 1}: no cutaway in ${MAX} s of its time`); break; }
      if (i % 60 === 59) log(`sea ${sea + 1} ${(q.t - s0).toFixed(0)} s: ${JSON.stringify(await p.evaluate(() => window.armsrace.cutWhy()))}`);
      await p.waitForTimeout(120); }
    const L = await p.evaluate(() => window.armsrace.cutLog.at(-1) ?? null);
    out.push({ sea, title: r.title, got, log: L }); log(`sea ${sea + 1} (${r.title}): ${got ? `cut ${got.at} s in: ${got.hunter} after ${got.prey}${got.preyDead ? ' (killed)' : ''}; "${got.line}"${L?.ended ? '; ended: ' + L.ended : ''}` : 'none'}`);
  }
  fs.writeFileSync(path.join(O, `${TAG}-cut${sfx}.json`), JSON.stringify({ seed: SEED, speed: SPEED, max: MAX, out, errs, minutes: +((Date.now() - t0) / 60000).toFixed(1) }, null, 1));
  log(`done: ${out.filter((o) => o.got).length} of ${out.length} seas cut away; errors ${errs.length}${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
