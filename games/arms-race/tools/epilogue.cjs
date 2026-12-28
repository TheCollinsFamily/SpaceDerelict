/** Round 174 (the stand-in: "one page with frames from a real campaign run's epilogue (desktop and phone), and a 15 s clip"): plays one
 *  campaign line from the title's Campaign on its Gentle rung, then shoots the epilogue it ends with (src/reel.ts).
 *    node tools/epilogue.cjs [--out <folder>] [--tag now] [--phone] [--speed 4] [--old]
 *  --old (round 175): every frame kept twice, as the game keeps it now and as round 174 kept the same moment: <tag>-take-<n>-<kind>.jpg and
 *  <tag>-old-take-<n>-<kind>.jpg. The narrator's lines are measured too: each file's length (ffprobe), and how long its frame was held.
 *  The game's own pilots play (the cell's drive(), the sea's steer()), and every screen is answered as a player would (the main button, else
 *  the first choice), at `speed` times the game's pace. Where a pilot would take an hour, the tool helps, and says so in its output:
 *    - the colony: if the cell has not made its colony of five by 120 s of play, its divisions are given (Deep.div = 4, cells = 4, as the
 *      division screen does), so the colony moment plays;
 *    - the seas: the first sea's growth is filled (s.growth = s.need + 1, as eating to full does) to step on, twice, to Chengjiang;
 *    - the giant: Chengjiang's giant is called (sim.boutStart) and, once its arrival is shot, its last hit is dealt (sim.harm);
 *    - the end: the line's eggs and brood are spent and its animal dies to the nearest hunter (sim.die), so the line goes extinct.
 *  Every turning point is shot by the game itself (the frames are what the game kept: <tag>-take-<n>.jpg); then <tag>-epi-<s>.jpg every
 *  second of the epilogue, and <tag>-epi-15s.mp4 (timed screenshots joined by ffmpeg). --phone: 844x390, touch, files end -phone.
 *  One browser at a time; muted (so each frame is held its shortest, 4 s). */
const { chromium } = require('playwright'), { pathToFileURL } = require('url'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const OLD = process.argv.includes('--old'), G = path.join(__dirname, '..'), O = path.resolve(arg('out', path.join(G, 'notes', 'epilogue'))), TAG = arg('tag', 'now'), PHONE = process.argv.includes('--phone'), SPEED = +arg('speed', 4);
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
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, ...(PHONE ? { isMobile: true, hasTouch: true } : {}) }), p = await ctx.newPage(), errs = [], helped = [], t0 = Date.now(); p.on('pageerror', (e) => errs.push(e.message));
  const log = (s) => { console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(4)}s ${s}`); };
  await p.addInitScript(() => { localStorage.setItem('arms-race.intro', '1'); localStorage.setItem('arms-race.meta', JSON.stringify({ tasted: 1 })); });
  /* served over http from dist/, as `npm start` serves it (from a file the game's pictures taint its canvas, and the kept frames cannot be read back to save) */
  const D = path.join(G, 'dist'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.webm': 'video/webm', '.mp4': 'video/mp4', '.json': 'application/json', '.ico': 'image/x-icon' };
  const srv = require('http').createServer((q, r) => { const f = path.join(D, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); if (!f.startsWith(D) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); void pathToFileURL;
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?mute&noblur`); await p.waitForTimeout(2500); if (OLD) await p.evaluate(() => window.armsrace.reelOld(true));
  for (const q of ['#t-camp', '#c-rungs button[data-r="0"]', '#camp-go', '#cs-go']) { await p.evaluate((s) => document.querySelector(s)?.click(), q); await p.waitForTimeout(900); }
  const st = () => p.evaluate(() => { const A = window.armsrace, s = A.sim, d = A.deep; return { mode: A.mode, tier: s?.tier ?? -1, t: s?.time ?? 0, cell: d ? { stage: d.stage, cells: d.cells, time: d.time } : null, beat: A.dview?.beat?.k ?? null, shot: A.shot?.k ?? null, takes: A.reel.takes.map((q) => q.k), reel: !!document.getElementById('reel') }; });
  const tick = async () => { await p.evaluate((n) => { const A = window.armsrace; A.speed(n); if (A.mode === 'deep' && !A._dr) { A.drive(true, 1); A._dr = 1; } if (A.mode === 'play' && !A._pl) { A.steer(true); A._pl = 1; } }, SPEED).catch(() => {}); const r = await p.evaluate(`(${answer})()`).catch(() => null); if (r) log('answered: ' + r); };
  // 1. The cell, to its colony and on into the first sea.
  let s = await st(), cellT0 = Date.now(), forced = false;
  while (Date.now() - t0 < 12 * 60e3) { await tick(); s = await st(); if (s.mode === 'play' && !s.cell) break; if (s.mode === 'play' && s.tier >= 0 && s.takes.includes('colony') && !(await p.evaluate(() => !!window.armsrace.deep))) break;
    if (!forced && !s.takes.includes('colony') && s.mode === 'deep' && s.cell && Date.now() - cellT0 > 120e3 / Math.min(SPEED, 4) && !s.beat) { forced = true; helped.push('colony: divisions given'); log('help: the colony'); await p.evaluate(() => { const d = window.armsrace.deep; d.div = Math.max(d.div, 4); d.cells = Math.max(d.cells, 4); d.apply([], true); }); }
    if (s.mode === 'play') break; await p.waitForTimeout(500); }
  log(`into the sea: ${JSON.stringify(s)}`);
  // 2. Two steps on, the game's own way of stepping on, its growth filled.
  for (let k = 0; k < 2; k++) { const from = (await st()).tier; await p.waitForTimeout(5000 / SPEED + 1500); for (let i = 0; i < 120 && k === 0 && !(await st()).takes.includes('first'); i++) { await tick(); await p.waitForTimeout(250); } /* the first sea's own frame, 2.5 s of its play in */ helped.push(`sea ${from + 1}: growth filled`);
    for (let i = 0; i < 400; i++) { await tick(); const t = await p.evaluate(() => { const A = window.armsrace, s = A.sim; if (A.mode === 'play' && !s.fork && !s.bout) { if (s.growth <= s.need) s.growth = s.need + 1; s.checkGrow(); } return A.mode === 'play' ? s.tier : -1; }); if (t > from) break; await p.waitForTimeout(300); }
    for (let i = 0; i < 80; i++) { await tick(); const q = await st(); if (q.mode === 'play' && !q.shot && q.takes.filter((x) => x === 'sea').length > k) break; await p.waitForTimeout(250); } log(`sea ${(await st()).tier + 1}: ${JSON.stringify((await st()).takes)}`); }
  // 3. Its giant, arriving and brought down.
  await p.waitForTimeout(1500); helped.push('giant: called, and its last hit dealt'); const g0 = (await st()).takes.filter((q) => q === 'giant').length; await p.evaluate(() => { const s = window.armsrace.sim; if (!s.bout) s.boutStart(); });
  for (let i = 0; i < 160; i++) { await tick(); if ((await st()).takes.filter((q) => q === 'giant').length > g0) break; await p.waitForTimeout(150); } /* its own arrival kept, then the hit */
  await p.waitForTimeout(1500); let hit = 'no bout';
  for (let i = 0; i < 150; i++) { await tick(); const q = await st(); if (q.takes.includes('fall') && !q.shot) break; /* the hit is dealt again until it lands: a giant still coming in, or the pilot's screen up, can leave it unhit */
    if (!q.takes.includes('fall') && q.shot !== 'fall' && q.mode === 'play' && i % 5 === 0) hit = await p.evaluate(() => { const s = window.armsrace.sim; if (!s.bout) s.boutStart(); const n = s.npcs.find((q) => q.id === s.bout?.id); if (!n) return 'no giant yet'; n.x = s.me.x + 260; n.y = s.me.y; s.harm(n, n.hp * 40 + 50, true, 0); return 'hit'; });
    await p.waitForTimeout(200); } log('the giant: ' + hit);
  for (let i = 0; i < 20; i++) { await tick(); await p.waitForTimeout(300); } log(`after the giant: ${JSON.stringify(await st())}`);
  // 4. The end of the line.
  /* the line's end: its eggs and brood spent, the nearest hunter brought beside it for a moment (so the game keeps the two of them, as it
   * does while a hunter is near), then it dies to that hunter */
  helped.push('end: eggs and brood spent, the nearest hunter brought beside it, and it died to that hunter'); const by = await p.evaluate(() => { const s = window.armsrace.sim; window.armsrace.steer(false); s.run.eggs = 0; for (const k of s.brood) k.alive = false; const h = s.npcs.filter((n) => n.b.hunts && n.hp > 0 && !n.apex).sort((a, c) => Math.hypot(a.x - s.me.x, a.y - s.me.y) - Math.hypot(c.x - s.me.x, c.y - s.me.y))[0]; if (h) { h.x = s.me.x + 150; h.y = s.me.y - 20; window._foe = h.id; } return h?.b.name ?? 'a hunter'; });
  for (let i = 0; i < 12; i++) { await tick(); await p.waitForTimeout(150); await p.evaluate(() => { const s = window.armsrace.sim, h = s.npcs.find((n) => n.id === window._foe); if (h && s.deadT <= 0) { h.x = s.me.x + 150; h.y = s.me.y - 20; } }); }
  await p.evaluate((who) => { const s = window.armsrace.sim; if (!s.run.over && s.deadT <= 0) s.die(who); }, by);
  log('died to ' + by); const takes = await p.evaluate(() => window.armsrace.reel.takes); takes.forEach((q, i) => log(`take ${i}: ${q.k} ${q.ma} Ma · ${q.place} (${q.kb} KB) "${q.say}"`));
  // 5. The epilogue, as it plays: a frame each second and 15 s of it as a clip.
  for (let i = 0; i < 300 && !(await p.evaluate(() => !!document.getElementById('reel'))); i++) { await tick(); await p.waitForTimeout(100);
    /* a death that did not end the line (a split, or one already dying) is dealt again until it does */ if (i % 50 === 49) await p.evaluate((who) => { const s = window.armsrace.sim; if (s.run && !s.run.over && s.deadT <= 0) { s.run.eggs = 0; for (const k of s.brood) k.alive = false; s.die(who); } }, by); } /* a screen left up (a giant's card) holds the sea, and the line's end with it: answered */
  const r0 = Date.now(), dir = path.join(O, 'frames' + sfx), at = []; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir); let sec = 0, end = null;
  while (Date.now() - r0 < 70e3) { const now = Date.now(); if (!(await p.evaluate(() => !!document.getElementById('reel')))) { end = { after: (now - r0) / 1000, mode: await p.evaluate(() => window.armsrace.mode) }; break; }
    const f = path.join(dir, `f${String(at.length).padStart(4, '0')}.jpg`).replace(/\\/g, '/'); await p.screenshot({ path: f, type: 'jpeg', quality: 80 }); at.push([f, now]);
    if (now - r0 >= sec * 1000) { fs.copyFileSync(f, path.join(O, `${TAG}-epi-${String(sec).padStart(2, '0')}${sfx}.jpg`)); sec++; } }
  if (!at.length) throw new Error('the epilogue never came: ' + JSON.stringify(await st())); const cut = at.filter(([, t]) => t - r0 < 15000), list = cut.map(([f, t], i) => `file '${f}'\nduration ${(((cut[i + 1]?.[1] ?? r0 + 15000) - t) / 1000).toFixed(3)}`).join('\n') + `\nfile '${cut.at(-1)[0]}'\n`; fs.writeFileSync(path.join(dir, 'list.txt'), list);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-vf', 'fps=15,format=yuv420p,scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-crf', '26', path.join(O, `${TAG}-epi-15s${sfx}.mp4`)]); fs.rmSync(dir, { recursive: true, force: true });
  log(`epilogue: ${JSON.stringify(end)}; ${at.length} shots`);
  /* every frame the game kept, as it keeps them now and (--old) as round 174 kept the same moment */ const all = await p.evaluate(() => window.armsrace.reel.takes);
  for (let i = 0; i < all.length; i++) for (const w of OLD ? ['new', 'old'] : ['new']) { const src = await p.evaluate(([n, ww]) => window.armsrace.reelSrc(n, ww), [i, w]); if (src) fs.writeFileSync(path.join(O, `${TAG}-${w === 'old' ? 'old-' : ''}take-${i}-${all[i].k}${sfx}.jpg`), Buffer.from(src.split(',')[1], 'base64')); }
  /* round 175: the narrator's lines, measured: each file's length (ffprobe, from the file), what the game read of it, and how long its frame was held */
  const timing = await p.evaluate(() => window.armsrace.reel.log), lines = await p.evaluate(() => window.armsrace.reelLines()), probe = (n) => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(G, 'dist', 'voice', n + '.webm')]).toString().trim();
  const files = []; for (const l of lines) { const names = await p.evaluate((t) => window.armsraceRead.clipsFor(t), l); files.push({ line: l, files: names, secs: +names.reduce((a, n) => a + probe(n), 0).toFixed(2) }); }
  for (const r of timing) { const f = files.find((q) => q.line === r.line); r.file = f?.secs ?? null; r.after = +(r.held - (f?.secs ?? r.clip)).toFixed(2); log(`frame ${r.i}: file ${r.file} s, read ${r.clip} s, held ${r.held} s (planned ${r.planned}), after the line ${r.after} s: "${r.line}"`); }
  const out = { takes: all, by, helped, epilogue: end, timing, files, errs: errs.slice(0, 4), minutes: +((Date.now() - t0) / 60e3).toFixed(1) };
  fs.writeFileSync(path.join(O, `${TAG}-epilogue${sfx}.json`), JSON.stringify(out, null, 1)); await b.close(); srv.close(); console.log(JSON.stringify(out));
})();
