// Round 170: replay ONE scene of the game in the real page, not a whole 45-minute film. A test hook starts it (default: the third sea on Gentle),
// the game's own pilot plays, every screen is answered as a player would (the main button, else the first choice), the narrator runs with the
// sound on in the game and the browser muted (nothing is heard), and the game's speed is held near real time. Writes the narrator's log, a
// sample of the game every 5 s and each death with what dealt the killing blow, then prints the transcript (tools/film.cjs).
//   npm run build first (dist/index.html), then:
//   node tools/scene.cjs [--hook "seaAt(2,0)"] [--seas 1] [--real 8] [--out notes/x.json]
//     --hook   any window.armsrace call that sets the scene up: seaAt(tier, level) (level 0 Gentle), finale(0), cellWhere('SEED'), or
//              "campaign" for the title screen's campaign from the cell, on its Gentle rung
//     --seas   stop once this many seas past the start are done, or the line ends;  --real  stop after this many real minutes
const fs = require('fs'), path = require('path'), G = path.join(__dirname, '..'); const { chromium } = require(G + '/node_modules/playwright'), { pathToFileURL } = require('url'); const { film } = require('./film.cjs');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const HOOK = arg('hook', 'seaAt(2,0)'), SEAS = +arg('seas', 1), REAL = +arg('real', 8) * 60e3, OUT = arg('out', path.join(require('os').tmpdir(), 'scene.json'));
const CHROME = 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe';
(async () => { const b = await chromium.launch({ headless: true, executablePath: fs.existsSync(CHROME) ? CHROME : undefined, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
  const p = await (await b.newContext({ viewport: { width: 480, height: 300 } })).newPage(); const errs = [], samples = [], answers = [], deaths = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('arms-race.intro', '1'); if (!localStorage.getItem('arms-race.meta')) localStorage.setItem('arms-race.meta', JSON.stringify({ tasted: 1 })) /* past the first taste, so the title's Campaign opens the campaign screen */; });
  await p.goto(pathToFileURL(G + '/dist/index.html').href + '?noblur'); await p.waitForTimeout(2500);
  let start;
  if (HOOK === 'campaign') { await p.evaluate(() => document.getElementById('t-camp').click()); await p.waitForTimeout(600); await p.evaluate(() => document.querySelector('#c-rungs button[data-r="0"]').click()) /* Gentle */; await p.evaluate(() => document.getElementById('camp-go').click()); await p.waitForTimeout(1200); await p.evaluate(() => document.getElementById('cs-go')?.click()); start = { tier: 0 } /* --seas counts from the first sea */; }
  else start = await p.evaluate((h) => { const r = (0, eval)('window.armsrace.' + h); return r instanceof Promise ? r.then(() => ({ tier: window.armsrace.sim?.tier ?? -1 })) : { tier: window.armsrace.sim?.tier ?? -1, ...(r && typeof r === 'object' ? r : {}) }; }, HOOK);
  console.log('scene:', HOOK, JSON.stringify(start));
  const answer = () => p.evaluate(() => { const now = performance.now(), A = window.armsrace; const st = A?.narr?.log?.findLast((x) => x.k === 'start'); if (A?.narr?.playing && st && now - st.at < 15000) return null; const vis = (u) => u && !u.hidden && getComputedStyle(u).display !== 'none' && u.getClientRects().length > 0;
    if (A?.mode === 'film') { document.getElementById('film-v')?.dispatchEvent(new Event('ended')); return 'film'; }
    { const sh = document.getElementById('shed'); if (sh && vis(sh)) { const go = document.getElementById('sh-go'); if (go && !go.disabled) { go.click(); return 'shed: grow it'; } window._sh = (window._sh ?? 0) + 1; if (window._sh > 4) { window._sh = 0; document.getElementById('sh-skip')?.click(); return 'shed: grow nothing'; } const b = document.querySelector('#sh-picks button:not([disabled])'); if (b) { b.click(); return 'shed: pick'; } } }
    { const fk = document.getElementById('fork'); if (fk && vis(fk)) { const w = document.querySelector('#f-ways button.way:not([disabled])'); if (w) { w.click(); return 'fork: way ' + w.dataset.n; } } }
    { const ed = document.getElementById('editor'); if (ed && vis(ed)) { const b = document.getElementById('ed-go'); if (b && vis(b) && !b.disabled) { b.click(); return 'editor: Hatch'; } } }
    { const on = document.getElementById('dg-on'); if (on && vis(on)) { on.click(); return 'deep-ui: Into the Cambrian'; } }
    for (const u of [document.querySelector('#deep-ui'), ...document.querySelectorAll('section.screen')]) { if (!u || ['play', 'deep', 'title', 'hub', 'hud', 'pause', 'settings', 'log', 'records'].includes(u.id) || !vis(u)) continue;
      const m = u.querySelector('button.main:not([disabled])'), c = [...u.querySelectorAll('button:not([disabled])')].filter((b) => vis(b) && !b.classList.contains('main') && !b.closest('.seg') && !/title|back|fossil|skip|quit|again|log|lines|set/i.test(b.id + ' ' + b.textContent.trim().slice(0, 14))); const t = (u.querySelector('h2, h1, b')?.textContent ?? '').slice(0, 50);
      if (m && vis(m)) { m.click(); return u.id + ': ' + t; } if (c[0]) { c[0].click(); return u.id + ': ' + t + ' [' + c[0].textContent.slice(0, 30) + ']'; } }
    return null; });
  const t0 = Date.now(); let lastS = 0;
  const save = async () => { const log = await p.evaluate(() => window.armsrace.narr.log).catch(() => []); const all = [...log, ...deaths].sort((a, c) => a.at - c.at); const o = { hook: HOOK, start, log: all, samples, answers, deaths, errs }; fs.writeFileSync(OUT, JSON.stringify(o)); return o; };
  while (Date.now() - t0 < REAL) {
    await p.evaluate(() => { const a = window.armsrace; if (!a) return; if (a.mode === 'deep' && !a._dr) { a.drive(true, 1); a._dr = 1; } if (a.mode === 'play' && !a._pl) { a.steer(true); a._pl = 1; } }).catch(() => {});
    const d = await p.evaluate(() => { const s = window.armsrace.sim; if (!s) return null; const k = window._dk ?? 0; if (s.deaths > k || (s !== window._ds)) { const fresh = s === window._ds && s.deaths > k; window._dk = s.deaths; window._ds = s; if (fresh) return { k: 'death', at: performance.now(), n: s.deaths, by: s.killedBy ?? '?', tier: s.tier, level: s.run?.level }; } return null; }).catch(() => null);
    if (d) { deaths.push(d); console.log(`death ${d.n} in sea ${d.tier + 1}: ${d.by}`); }
    const r = await answer().catch(() => null); if (r) answers.push({ s: Math.round((Date.now() - t0) / 1000), r });
    if (Date.now() - lastS > 5000) { lastS = Date.now();
      await p.evaluate(() => { const A = window.armsrace, now = performance.now(); if (A.mode !== 'play' || !A.sim) { A._rt = null; return; } const g = A.sim.time; if (A._rt) { const real = (now - A._rt.at) / 1000, game = g - A._rt.g; if (real > 2 && game > 0) { A._sp = Math.max(1, Math.min(4, (A._sp ?? 1) * real / game)); A.speed(A._sp); } } A._rt = { at: now, g }; }).catch(() => {});
      const x = await p.evaluate(() => { const a = window.armsrace, s = a.sim, dd = a.deep; return { pn: Math.round(performance.now()), mode: a.mode, deep: dd ? { t: Math.round(dd.time), div: dd.div } : null, sp: a._sp, sea: s ? { tier: s.tier, level: s.run?.level, t: Math.round(s.time), g: Math.round(s.growth), need: s.need, deaths: s.deaths, over: s.run?.over ?? '', bout: s.bout ? s.bout.end ?? 'on' : null } : null }; }).catch(() => null);
      if (x) samples.push(x); await save();
      if (x?.sea && x.sea.level !== undefined && x.mode !== 'deep' && start.tier >= 0 && (x.sea.tier >= start.tier + SEAS || x.sea.tier < start.tier || x.sea.over)) break;
      if (x && ['shore', 'won', 'end', 'grave'].includes(x.mode)) break; }
    await p.waitForTimeout(700); }
  const o = await save(); await b.close();
  console.log(film(o).text); console.log(`deaths ${deaths.length}${deaths.length ? ': ' + deaths.map((d) => `sea ${d.tier + 1} ${d.by}`).join(', ') : ''}; level ${samples.at(-1)?.sea?.level}; ${errs.length} page errors; ${((Date.now() - t0) / 60000).toFixed(1)} real min; wrote ${OUT}`);
})();
