/** Round 177 (the stand-in: "a page with one cutaway per sea, desktop and phone, each next to the same moment without the cutaway"): each of
 *  the Cambrian's six seas begun on its own (armsrace.seaAt, seeded), played by the game's own pilot (steer) at `speed` times the game's pace,
 *  (the cutaway itself at the game's own pace) until the game cuts away (src/main.ts watchCut) or `--max` seconds of the sea's own time pass. At the cut's height the sea is held still and
 *  two frames are saved from the game's canvas: the cutaway as the game drew it, and the same moment as play shows it with no cutaway
 *  (armsrace.plainNow: the camera on your animal, no bars, no push). Nothing is staged: a sea with no cutaway says so.
 *    node tools/cutaway.cjs [--out <folder>] [--tag now] [--phone] [--speed 4] [--seed CUT] [--max 300] [--tries 3] [--seas 0,1,2,3,4,5]
 *  Round 178: through the whole cut, every step, the game's own check that hunter and prey are both in shot clear of the bars (armsrace.cutNow().inShot),
 *  and three frames: <tag>-cut-<sea>-a (0.3 s in), <tag>-cut-<sea> (1.0 s), <tag>-cut-<sea>-c (2.5 s).
 *  Round 179: --quick: each sea 5 s in asks the game to stage its hunt at once (armsrace.stageCut, as a quiet sea does after 45 s), one seed, 40 s at most; about 30 s a sea.
 *  --seeds-from <a cut json>: each sea begun on the seed (and the first sea on the site) that proof used for it. In a sea where only its giant hunts, --quick grows your animal to a fifth, so the giant comes in.
 *  Files: <tag>-cut-<sea>[-phone].jpg, <tag>-plain-<sea>[-phone].jpg, <tag>-cut[-phone].json. One browser at a time; muted. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const G = path.join(__dirname, '..'), O = path.resolve(arg('out', path.join(G, 'notes', 'cutaway'))), TAG = arg('tag', 'now'), PHONE = process.argv.includes('--phone'), SPEED = +arg('speed', 4), SEED = arg('seed', 'CUT'), QUICK = process.argv.includes('--quick'), MAX = +arg('max', QUICK ? 40 : 300), TRIES = +arg('tries', QUICK ? 1 : 3) /* round 178: a sea with no chase to cut to in MAX s is begun again on a second seed */, SEAS = arg('seas', '0,1,2,3,4,5').split(',').map(Number);
const FROM = arg('seeds-from', '') ? Object.fromEntries(JSON.parse(fs.readFileSync(arg('seeds-from', ''), 'utf8')).out.map((o) => [o.sea, { seed: o.seed, title: o.title }])) : null /* round 179: each sea on the seed an earlier proof used, to set the two side by side */;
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
  for (const sea of SEAS) for (let tr = 0; tr < TRIES; tr++) { const seed = FROM?.[sea] ? FROM[sea].seed + (tr ? '~' + tr : '') : SEED + sea + (tr ? '-' + tr : '');
    const r = await p.evaluate(([t, c, f]) => window.armsrace.seaAt(t, 0, c, f), [sea, seed, FROM?.[sea]?.title ?? '']); await p.evaluate(() => { window.armsrace._pl = 0; });
    let got = null; const s0 = await p.evaluate(() => window.armsrace.sim.time);
    for (let i = 0; i < 4000; i++) {
      await p.evaluate((n) => { const A = window.armsrace; A.speed(A.cutNow() ? 1 : n) /* a cutaway at the game's own pace, as a player sees it: the camera eases in real time and the cut on the sea's clock, so at 4x it was taken before the camera got there */; if (A.mode === 'play' && !A._pl) { A.steer(true); A._pl = 1; } }, SPEED).catch(() => {});
      await p.evaluate((sea) => { const A = window.armsrace, s = A.sim; if (A.mode === 'play' && s.tier === sea && s.growth > s.need * 0.6) s.growth = s.need * 0.6; }, r.tier); /* round 178: kept in its sea (the pilot ate the first sea full and left it before any chase could be cut to) */
      if (QUICK) await p.evaluate((s0) => { const A = window.armsrace; if (A.mode === 'play' && !A.sim.T.hunters.length && A.sim.growth < A.sim.need * 0.2) A.sim.growth = A.sim.need * 0.2 /* a sea where only its giant hunts: grown enough that the giant comes in (at 18%) */; if (A.mode === 'play' && A.sim.time - s0 > 5 && !A.cutNow() && !A.cutLog.some((l) => l.tier === A.sim.tier)) A.stageCut(); }, s0);
      const a = await p.evaluate(`(${answer})()`).catch(() => null); if (a) log('answered: ' + a);
      const q = await p.evaluate(() => { const A = window.armsrace; return { c: A.cutNow(), t: A.sim.time, tier: A.sim.tier, mode: A.mode }; });
      if (q.tier !== r.tier || q.mode === 'grave') { log(`sea ${sea + 1}: left it (${q.mode}, sea ${q.tier + 1}) before a cutaway`); break; }
      if (q.c) { /* round 178: through the whole cut, at 1x: the game's own check that both are in shot clear of the bars, every step; frames early, at its middle and late */
        let stall = 0; const samples = [], shots = {}, at = { a: 0.3, b: 1.0, c: 2.5 } /* round 179: b at 1.0 s, before most staged kills (a frame at the kill had the hunter alone) */ /* c inside the held part (to 0.67 of 4.2 s) */; let last = q.c;
        for (let j = 0; j < 400; j++) { const c = await p.evaluate(() => window.armsrace.cutNow()); if (!c) break; last = c; if (j > 0 && c.t === samples.at(-1)?.t) { stall++; if (stall === 20) { log('the cut stalled at ' + c.t.toFixed(2) + ' s: ' + JSON.stringify(await p.evaluate(() => ({ mode: window.armsrace.mode, speed: window.armsrace.sim?.time, shot: window.armsrace.shot?.k, cine: document.body.className })))); } const r = await p.evaluate(`(${answer})()`).catch(() => null); if (r) log('answered in the cut: ' + r); } else stall = 0; samples.push({ t: +c.t.toFixed(2), in: c.inShot, facing: c.facing, out: c.out });
          for (const [k, t] of Object.entries(at)) if (!shots[k] && (c.t >= t || (k === 'b' && c.out && !shots.b && c.out !== 'kill') /* the payoff, the moment it lands (a kill's frame is the one before: its prey is gone) */) && c.t < c.T * 0.67) { await p.evaluate(() => window.armsrace.speed(0)); await p.waitForTimeout(60);
            const f = await p.evaluate((k) => ({ cut: document.querySelector('canvas').toDataURL('image/jpeg', 0.85), plain: k === 'b' ? window.armsrace.plainNow() : '' }), k);
            save(`${TAG}-cut-${sea}${k === 'b' ? '' : '-' + k}${sfx}.jpg`, f.cut); if (f.plain) save(`${TAG}-plain-${sea}${sfx}.jpg`, f.plain); shots[k] = { t: +c.t.toFixed(2), inShot: c.inShot, box: c.box }; await p.evaluate(() => window.armsrace.speed(1)); }
          await p.waitForTimeout(40); }
        if (!shots.b && shots.a) { fs.copyFileSync(path.join(O, `${TAG}-cut-${sea}-a${sfx}.jpg`), path.join(O, `${TAG}-cut-${sea}${sfx}.jpg`)); shots.b = { ...shots.a, from: 'a' }; } /* ended before its middle: the early frame stands for it */
        const held = samples.filter((x) => x.t < (last.T ?? 4.2) * 0.67), inn = held.filter((x) => x.in).length;
        got = { staged: q.c.staged, preyRatio: q.c.preyRatio, gap: q.c.gap, hunter: q.c.hunter, prey: q.c.prey, at: +(q.t - s0).toFixed(1), line: last.line, out: last.out || 'chase', preyDead: last.preyDead, T: last.T, shots, held: held.length, inShot: held.length ? +(inn / held.length).toFixed(2) : 0, minFacing: held.some((x) => !x.out) ? Math.min(...held.filter((x) => !x.out).map((x) => x.facing)) : 0 /* while the chase is on: after a kill the prey is gone */ };
        break; }
      if (q.t - s0 > MAX) { log(`sea ${sea + 1}: no cutaway in ${MAX} s of its time`); break; }
      if (i % 60 === 59) log(`sea ${sea + 1} ${(q.t - s0).toFixed(0)} s: ${JSON.stringify(await p.evaluate(() => window.armsrace.cutWhy()))}`);
      await p.waitForTimeout(120); }
    const L = await p.evaluate(() => window.armsrace.cutLog.at(-1) ?? null);
    if (!got && tr < TRIES - 1) { log(`sea ${sea + 1}: none with seed ${seed}; another seed`); continue; } out.push({ sea, title: r.title, seed, got, log: L }); log(`sea ${sea + 1} (${r.title}): ${got ? `${got.staged ? "staged " : ""}cut ${got.at} s in (prey ${got.preyRatio} of the hunter, ${got.gap} lengths ahead): ${got.hunter} after ${got.prey}, ${got.out}; both in shot clear of the bars ${Math.round(got.inShot * 100)}% of ${got.held} steps; facing at least ${got.minFacing}; "${got.line}"${L?.ended ? '; ended: ' + L.ended : ''}` : 'none'}`); break;
  }
  fs.writeFileSync(path.join(O, `${TAG}-cut${sfx}.json`), JSON.stringify({ seed: SEED, speed: SPEED, max: MAX, out, errs, minutes: +((Date.now() - t0) / 60000).toFixed(1) }, null, 1));
  log(`done: ${out.filter((o) => o.got).length} of ${out.length} seas cut away; errors ${errs.length}${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
