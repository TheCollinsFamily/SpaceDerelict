/** Round 180 (the stand-in: "Proof: a seeded quick shortcut that sets up an escape and a first kill in each sea. Make a page with phone first,
 *  showing for each replay the live moment beside the replay frame, labelled"): each of the Cambrian's six seas begun on its own (armsrace.seaAt,
 *  seeded), the game's pilot playing; once the narrator is quiet, a narrow escape is set up (armsrace.stageEscape, then 2.4 s later stagedBite:
 *  the nearest hunter bites through the game's own hurt()), and after its replay a first kill (stageKill, then stagedKill: a small animal never
 *  caught before, taken through the game's own harm()). Each time: the live moment as it happens, then the game's own replay (src/main.ts
 *  watchReplay), measured every step (armsrace.replayNow: your animal and the other both in shot clear of the bars), with frames early and at
 *  the moment itself. The replay's two-minute gap is lifted between the two (armsrace.replayReady). About 40 s a sea.
 *    node tools/replay.cjs [--out <folder>] [--tag now] [--phone] [--seed RP] [--seas 0,1,2,3,4,5]
 *  Files: <tag>-live-<kind>-<sea>[-phone].jpg, <tag>-rp-<kind>-<sea>-a (1.4 s before the moment) / <tag>-rp-<kind>-<sea>[-phone].jpg (just before it), <tag>-replay[-phone].json. One browser; muted. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const G = path.join(__dirname, '..'), O = path.resolve(arg('out', path.join(G, 'notes', 'replay'))), TAG = arg('tag', 'now'), PHONE = process.argv.includes('--phone'), SEED = arg('seed', 'RP'), SEAS = arg('seas', '0,1,2,3,4,5').split(',').map(Number);
const CH = process.env.CHROME ?? 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', sfx = PHONE ? '-phone' : '';
fs.mkdirSync(O, { recursive: true });
const answer = () => { const A = window.armsrace, vis = (u) => u && !u.hidden && getComputedStyle(u).display !== 'none' && u.getClientRects().length > 0;
  if (document.getElementById('reel')) return null; if (A.mode === 'film') { document.getElementById('film-v')?.dispatchEvent(new Event('ended')); return 'film'; }
  { const sh = document.getElementById('shed'); if (sh && vis(sh)) { document.getElementById('sh-skip')?.click(); return 'shed: skip'; } }
  { const w = document.querySelector('#fork #f-ways button.way:not([disabled])'); if (w && vis(document.getElementById('fork'))) { w.click(); return 'fork'; } }
  { const ed = document.getElementById('editor'); if (ed && vis(ed)) { const b = document.getElementById('ed-go'); if (b && !b.disabled) { b.click(); return 'editor: hatch'; } } }
  for (const u of [document.querySelector('#deep-ui'), ...document.querySelectorAll('section.screen')]) { if (!u || ['play', 'deep', 'title', 'hub', 'hud', 'pause', 'settings', 'log', 'records', 'grave'].includes(u.id) || !vis(u)) continue;
    const m = u.querySelector('button.main:not([disabled])'), c = [...u.querySelectorAll('button:not([disabled])')].filter((b) => vis(b) && !b.classList.contains('main') && !b.closest('.seg') && !/title|back|fossil|skip|quit|again|log|lines|set/i.test(b.id + ' ' + b.textContent.trim().slice(0, 14)));
    if (m && vis(m)) { m.click(); return u.id; } if (c[0]) { c[0].click(); return u.id + ' [' + c[0].textContent.trim().slice(0, 24) + ']'; } }
  return null; };
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: CH, args: ['--mute-audio'] }), vp = PHONE ? { width: 844, height: 390 } : { width: 960, height: 540 };
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, ...(PHONE ? { isMobile: true, hasTouch: true } : {}) }), p = await ctx.newPage(), errs = [], t0 = Date.now(); p.on('pageerror', (e) => errs.push(e.message));
  const log = (s) => { console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(4)}s ${s}`); };
  await p.addInitScript(() => { localStorage.setItem('arms-race.intro', '1'); localStorage.setItem('arms-race.meta', JSON.stringify({ tasted: 1 })); });
  const D = path.join(G, 'dist'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.webm': 'video/webm', '.mp4': 'video/mp4', '.json': 'application/json', '.ico': 'image/x-icon' };
  const srv = require('http').createServer((q, r) => { const f = path.join(D, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); if (!f.startsWith(D) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?mute&noblur`); await p.waitForTimeout(2500);
  const save = (f, url) => fs.writeFileSync(path.join(O, f), Buffer.from(url.split(',')[1], 'base64'));
  const shot = async (f) => { await p.evaluate(() => window.armsrace.speed(0)); await p.waitForTimeout(60); save(f, await p.evaluate(() => document.querySelector('canvas').toDataURL('image/jpeg', 0.85))); await p.evaluate(() => window.armsrace.speed(1)); };
  /** Plays on (answering screens, a card skipped) until `until` is true or `s` seconds of the sea pass; returns the last value. */
  const play = async (s, until) => { const t1 = await p.evaluate(() => window.armsrace.sim.time); for (let i = 0; i < 3000; i++) { const a = await p.evaluate(`(${answer})()`).catch(() => null); if (a) log('answered: ' + a);
      const v = await p.evaluate(until).catch(() => null); if (v) return v; const t = await p.evaluate(() => { const A = window.armsrace; A.skipMoment?.(); A.speed(1); if (A.mode === 'play' && !A._pl) { A.steer(true); A._pl = 1; } return A.sim.time; }); if (t - t1 > s) return null; await p.waitForTimeout(50); } return null; };
  const out = [];
  for (const sea of SEAS) { const seed = SEED + sea, r = await p.evaluate(([t, c]) => window.armsrace.seaAt(t, 0, c), [sea, seed]); await p.evaluate(() => { window.armsrace._pl = 0; }); const row = { sea, title: r.title, seed, got: [] };
    for (const kind of ['escape', 'kill']) {
      await play(40, () => { const A = window.armsrace; return A.mode === 'play' && !A.talking() && !A.shot && !A.replayNow() && A.sim.time > 4; });
      await p.evaluate(() => window.armsrace.replayReady()); const who = await p.evaluate((k) => k === 'escape' ? window.armsrace.stageEscape() : window.armsrace.stageKill(), kind); if (!who) { log(`sea ${sea + 1} ${kind}: nothing to stage`); row.got.push({ kind, none: 'nothing to stage' }); continue; }
      await play(2.4, () => false) /* the kept moment runs 2 s before the bite or kill: the animal is there for all of it */; if (kind === 'kill') await shot(`${TAG}-live-${kind}-${sea}${sfx}.jpg`) /* the prey at its mouth, the moment before */; const ringAt = await p.evaluate((w) => { const r = window.armsrace.ringNow(); return { n: r.n, t: r.t, has: r.names?.includes(w) }; }, who); const done = await p.evaluate((k) => k === 'escape' ? window.armsrace.stagedBite() : window.armsrace.stagedKill(), kind); log(`sea ${sea + 1} ${kind}: ${who} staged; the ring ${JSON.stringify(ringAt)}; ${kind === 'escape' ? 'health lost ' + done : 'killed ' + done}`); await p.waitForTimeout(80); if (kind === 'escape') await shot(`${TAG}-live-${kind}-${sea}${sfx}.jpg`) /* the bite as it lands */;
      const st = await play(25, () => window.armsrace.replayNow()); if (!st) { log(`sea ${sea + 1} ${kind} (${who}): no replay in 25 s: ${JSON.stringify(await p.evaluate(() => ({ log: window.armsrace.replayLog.at(-1) ?? null, shot: window.armsrace.shot?.k ?? null, talking: window.armsrace.talking() })))}`); row.got.push({ kind, who, none: 'no replay' }); continue; }
      const samples = [], shots = {}, at = { a: -1.4, b: -0.12 } /* in the kept moment's seconds from the bite or kill: early, and the instant before it */; let last = st;
      for (let j = 0; j < 600; j++) { const c = await p.evaluate(() => window.armsrace.replayNow()); if (!c || c.back) break; last = c; samples.push({ t: +c.t.toFixed(2), in: c.inShot, foeIn: c.foeIn });
        for (const [k, t] of Object.entries(at)) if (!shots[k] && c.toMoment >= t) { await shot(`${TAG}-rp-${kind}-${sea}${k === 'b' ? '' : '-' + k}${sfx}.jpg`); shots[k] = { t: +c.t.toFixed(2), toMoment: c.toMoment, inShot: c.inShot, foeIn: c.foeIn }; }
        await p.waitForTimeout(40); }
      const inn = samples.filter((x) => x.in).length, both = samples.filter((x) => x.foeIn).length;
      const g = { kind, who, line: last.line, T: +last.T.toFixed(2), steps: samples.length, inShot: samples.length ? +(inn / samples.length).toFixed(2) : 0, foeShare: samples.length ? +(both / samples.length).toFixed(2) : 0, shots, log: await p.evaluate(() => window.armsrace.replayLog.at(-1)) };
      row.got.push(g); log(`sea ${sea + 1} (${r.title}) ${kind}: ${who}; replay ${g.T} s; in shot clear of the bars ${Math.round(g.inShot * 100)}% of ${g.steps} steps, the other animal in it ${Math.round(g.foeShare * 100)}%; "${g.line}"${g.log?.ended ? '; ended: ' + g.log.ended : ''}`);
      await play(8, () => !window.armsrace.shot); }
    out.push(row); }
  fs.writeFileSync(path.join(O, `${TAG}-replay${sfx}.json`), JSON.stringify({ seed: SEED, out, errs, minutes: +((Date.now() - t0) / 60000).toFixed(1) }, null, 1));
  log(`done: ${out.reduce((a, o) => a + o.got.filter((g) => !g.none).length, 0)} of ${out.length * 2} replays; errors ${errs.length}${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
