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
  const play = async (s, until, arg) => { const t1 = await p.evaluate(() => window.armsrace.sim.time); for (let i = 0; i < 3000; i++) { const a = await p.evaluate(`(${answer})()`).catch(() => null); if (a) log('answered: ' + a);
      const v = await p.evaluate(until, arg).catch(() => null); if (v) return v; const t = await p.evaluate(() => { const A = window.armsrace; A.skipMoment?.(); A.speed(1); if (A.mode === 'play' && !A._pl) { A.steer(true); A._pl = 1; } return A.sim.time; }); if (t - t1 > s) return null; await p.waitForTimeout(50); } return null; };
  const out = [];
  for (const sea of SEAS) { const seed = SEED + sea, r = await p.evaluate(([t, c]) => window.armsrace.seaAt(t, 0, c), [sea, seed]); await p.evaluate(() => { window.armsrace._pl = 0; }); const row = { sea, title: r.title, seed, got: [] };
    for (const kind of ['escape', 'kill']) {
      await play(40, () => { const A = window.armsrace; return A.mode === 'play' && !A.talking() && !A.shot && !A.replayNow() && A.sim.time > 4; });
      await p.evaluate(() => window.armsrace.replayReady()); const who = await p.evaluate((k) => k === 'escape' ? window.armsrace.stageEscape() : window.armsrace.stageKill(), kind); if (!who) { log(`sea ${sea + 1} ${kind}: nothing to stage`); row.got.push({ kind, none: 'nothing to stage' }); continue; }
      /* the hunter swims in while your animal holds; your animal swims at the held prey and bites it */ if (kind === 'kill') { await play(2.4, () => false); await p.evaluate(() => window.armsrace.stagedGo()); } /* the prey held in the water a while first, so the kept moment has it all along */ const t0s = await p.evaluate(() => window.armsrace.sim.time); const met = await play(kind === 'escape' ? 6 : 4, kind === 'escape' ? (t0) => { const g = window.armsrace.stagedGap(); return g && g.d <= g.reach && window.armsrace.sim.time - t0 > 2.3 ? g : null; } : () => { const g = window.armsrace.stagedGap(); return g && (!g.alive || g.d <= g.reach * 0.5) ? g : null; }, t0s);
      if (kind === 'kill') await shot(`${TAG}-live-${kind}-${sea}${sfx}.jpg`) /* the prey at its mouth */; const ringAt = await p.evaluate((w) => { const r = window.armsrace.ringNow(); return { n: r.n, t: r.t, has: r.names?.includes(w) }; }, who);
      if (kind === 'escape' && !met) { const g = await p.evaluate(() => window.armsrace.stagedGap()); await p.evaluate(() => { window.armsrace.aimOff(); window.armsrace.stagedLeave(); }); log(`sea ${sea + 1} escape: ${who} never reached your animal in 6 s: no bite staged; at the end ${JSON.stringify(g)}`); row.got.push({ kind, who, none: who + ' never reached it' }); continue; } if (kind === 'kill' && met?.alive) await play(1.5, () => !window.armsrace.stagedGap()?.alive) /* its bite lands */; const after = +((await p.evaluate(() => window.armsrace.sim.time)) - t0s).toFixed(2);
      const done = await p.evaluate((k) => k === "escape" ? window.armsrace.stagedBite() : window.armsrace.stagedKill(), kind), meta = { met: !!met, after, by: done }; log(`sea ${sea + 1} ${kind}: ${met ? 'met' : 'NOT met'} after ${after} s ${JSON.stringify(met)}`); log(`sea ${sea + 1} ${kind}: ${who} staged; the ring ${JSON.stringify(ringAt)}; ${kind === 'escape' ? 'health lost ' + done : 'killed ' + done}`); await p.waitForTimeout(80); if (kind === 'escape') await shot(`${TAG}-live-${kind}-${sea}${sfx}.jpg`) /* the bite as it lands */; await play(1.2, () => window.armsrace.replayNow()); await p.evaluate(() => window.armsrace.aimOff());
      const st = await play(25, () => window.armsrace.replayNow()); if (!st) { log(`sea ${sea + 1} ${kind} (${who}): no replay in 25 s: ${JSON.stringify(await p.evaluate(() => ({ log: window.armsrace.replayLog.at(-1) ?? null, shot: window.armsrace.shot?.k ?? null, talking: window.armsrace.talking() })))}`); row.got.push({ kind, who, none: 'no replay' }); continue; }
      const samples = [], shots = {}, at = kind === "escape" ? { a: -1.2, b: 0.05, c: 0.8 } : { a: -1.0, b: -0.03, c: 0.2 } /* a kill shows as the prey in the mouth, then the burst where it was */ /* in the kept moment's own seconds from the bite or the kill: early (the approach), as it lands (the blood drawn again), late (the getaway, or the prey taken) */; let last = st;
      for (let j = 0; j < 600; j++) { const c = await p.evaluate(() => window.armsrace.replayNow()); if (!c || c.back) break; last = c; samples.push({ t: +c.t.toFixed(2), in: c.inShot, foeIn: c.foeIn });
        for (const [k, t] of Object.entries(at)) if (!shots[k] && c.toMoment >= t) { await shot(`${TAG}-rp-${kind}-${sea}-${k}${sfx}.jpg`); shots[k] = { t: +c.t.toFixed(2), toMoment: c.toMoment, fxN: c.fxN, burst: c.burst, foeD: c.foeD, foeInSea: c.foeInSea, framed: c.framed, inShot: c.inShot, foeIn: c.foeIn }; }
        await p.waitForTimeout(40); }
      const inn = samples.filter((x) => x.in).length, both = samples.filter((x) => x.foeIn).length;
      const g = { kind, who, ...meta, line: last.line, T: +last.T.toFixed(2), steps: samples.length, inShot: samples.length ? +(inn / samples.length).toFixed(2) : 0, foeShare: samples.length ? +(both / samples.length).toFixed(2) : 0, shots, log: await p.evaluate(() => window.armsrace.replayLog.at(-1)) };
      row.got.push(g); log(`sea ${sea + 1} (${r.title}) ${kind}: ${who}; replay ${g.T} s; in shot clear of the bars ${Math.round(g.inShot * 100)}% of ${g.steps} steps, the other animal in it ${Math.round(g.foeShare * 100)}%; "${g.line}"${g.log?.ended ? '; ended: ' + g.log.ended : ''}`);
      await play(8, () => !window.armsrace.shot); }
    out.push(row); }
  /* The checks, in the first sea again (the stand-in: "the replay never starts while a hunter is still on you, a skip ends it, and two triggers inside two
   * two minutes give only one replay"): the game's own wait log (armsrace.replayWaits) and replay log, as they are written. */
  const checks = {}; if (!process.argv.includes('--no-checks')) { const sea = SEAS[0]; await p.evaluate(([t, c]) => window.armsrace.seaAt(t, 0, c), [sea, SEED + 'C' + sea]); await p.evaluate(() => { window.armsrace._pl = 0; });
    const mark = async () => p.evaluate(() => [window.armsrace.replayWaits.length, window.armsrace.replayLog.length]), since = async ([w, l]) => p.evaluate(([w, l]) => ({ waits: window.armsrace.replayWaits.slice(w), replays: window.armsrace.replayLog.slice(l) }), [w, l]);
    await play(40, () => { const A = window.armsrace; return A.mode === 'play' && !A.talking() && !A.shot && A.sim.time > 4; });
    /* 1: bitten hard with the hunter kept on you for 4 s, then it leaves */
    let m = await mark(); await p.evaluate(() => window.armsrace.replayReady()); const who = await p.evaluate(() => window.armsrace.stageEscape()); await play(5, () => { const g = window.armsrace.stagedGap(); return g && g.d <= g.reach; }); await p.evaluate(() => window.armsrace.stagedBite(true));
    const on = []; for (let i = 0; i < 16; i++) { on.push(await p.evaluate(() => ({ t: +window.armsrace.sim.time.toFixed(2), replay: !!window.armsrace.replayNow(), why: window.armsrace.replayWhy() }))); await p.waitForTimeout(250); /* real time: a replay stops the sea's clock, and a wait on it would swallow the whole replay */ }
    await p.evaluate(() => window.armsrace.stagedLeave()); const st = await play(20, () => window.armsrace.replayNow()); checks.hunterOn = { who, whileOn: on, began: !!st, ...(await since(m)) };
    log(`check 1 (hunter on you, ${who}): replay on in ${on.filter((x) => x.replay).length} of ${on.length} samples while it stayed; then ${st ? 'it began' : 'none'}`);
    /* 2: a skip, the way a player does it: the Space key, 1 s into the replay */
    if (st) { await p.waitForTimeout(1000) /* real time: the sea stands still during a replay */; m = await mark(); const t0 = await p.evaluate(() => window.armsrace.replayNow()?.t); await p.keyboard.press('Space'); await p.waitForTimeout(400); const after = await p.evaluate(() => ({ replay: window.armsrace.replayNow(), shot: window.armsrace.shot?.k ?? null, last: window.armsrace.replayLog.at(-1) }));
      await play(4, () => !window.armsrace.shot); checks.skip = { at: t0, after, ...(await since(m)) }; log(`check 2 (skip): Space at ${t0?.toFixed(2)} s; then ${JSON.stringify(after.last?.ended)}; shot ${after.shot}`); }
    /* 3: a first kill straight after, inside the two minutes (no replayReady) */
    m = await mark(); const k = await p.evaluate(() => window.armsrace.stageKill()); await play(1.6, () => false); await p.evaluate(() => window.armsrace.stagedGo()); await play(4, () => !window.armsrace.stagedGap()?.alive); const by = await p.evaluate(() => window.armsrace.stagedKill()); await p.evaluate(() => window.armsrace.aimOff()); const st2 = await play(16, () => window.armsrace.replayNow()); checks.twoInTwo = { kill: k, by, second: !!st2, ...(await since(m)) };
    log(`check 3 (two in two minutes: an escape, then a first kill of ${k}): a second replay ${st2 ? 'BEGAN' : 'did not begin'}`); }
  fs.writeFileSync(path.join(O, `${TAG}-replay${sfx}.json`), JSON.stringify({ seed: SEED, out, checks, errs, minutes: +((Date.now() - t0) / 60000).toFixed(1) }, null, 1));
  log(`done: ${out.reduce((a, o) => a + o.got.filter((g) => !g.none).length, 0)} of ${out.length * 2} replays; errors ${errs.length}${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
