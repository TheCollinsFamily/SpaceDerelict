/**
 * A stranger's first minutes, at real speed, the way they start it (`npm start`, a fresh profile: the intro film plays).
 * The pilot plays with the mouse and keyboard only and plays like a newcomer: it watches the intro to the end, takes a few seconds
 * to read every card, chases the nearest thing it can eat, runs from a hunter that comes for it, calls a mate when it can, puts one
 * part on, and takes the first choice offered. It only READS the game. Every second it writes a line, every 5 seconds a picture.
 * At the end it lists: stretches over 20 s where nothing new happened, every death and whether its cause was on screen, and every
 * screen that held the player more than 8 s.
 *   node tools/stranger.cjs [minutes=10] [outDir=notes/screens/stranger]
 */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { spawn, spawnSync } = require('child_process');
const G = path.join(__dirname, '..'), MIN = +(process.argv[2] || 10), OUT = process.argv[3] || path.join(G, 'notes', 'screens', 'stranger');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = spawn('npm start -- --quiet', { cwd: G, shell: true, windowsHide: true });
  await new Promise((ok, no) => { srv.stdout.on('data', (d) => { if (/127\.0\.0\.1|localhost/.test(String(d))) ok(); }); setTimeout(() => no(new Error('npm start never said where it is serving')), 15000); });
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }), W = 1600, H = 900, bad = [], lines = [];
  p.on('pageerror', (e) => bad.push(e.message));
  await p.goto('http://127.0.0.1:5201/?mute'); /* no `noblur`: that flag also skips the intro, and a stranger sees it */ await p.waitForSelector('body.ready', { timeout: 20000 });
  const t0 = Date.now(), T = () => (Date.now() - t0) / 1000, end = t0 + MIN * 60000;
  let shotAt = 0, n = 0, lastMode = '', modeSince = 0, readUntil = 0, calledAt = -99, only = '';
  /* A stranger reads what the game tells them: once it says what their mouth eats, they hunt only that. */
  const learn = (hint) => { if (/cannot eat algae/i.test(hint)) only = 'meat'; if (/eats only algae/i.test(hint)) only = 'plant'; };
  const log = (o) => { lines.push(o); fs.appendFileSync(path.join(OUT, 'log.jsonl'), JSON.stringify(o) + '\n'); };
  while (Date.now() < end) {
    const s = await p.evaluate((only) => {
      const A = window.armsrace, s = A.sim, me = s?.me, txt = (id) => { const e = document.getElementById(id); return e && getComputedStyle(e).display !== 'none' && !e.hidden && e.offsetParent !== null ? e.textContent.replace(/\s+/g, ' ').trim().slice(0, 160) : ''; };
      const out = { mode: A.mode, hint: txt('hint'), banner: document.getElementById('banner')?.classList.contains('go') ? txt('banner') : '', era: document.getElementById('era')?.classList.contains('go') ? txt('era').slice(0, 80) : '' };
      if (!s || !me) return out;
      const sc = A.scene, d = (o) => Math.hypot(o.x - me.x, o.y - me.y), scr = (o) => ({ x: (o.x - sc.cam.x) * sc.z + innerWidth / 2, y: (o.y - sc.cam.y) * sc.z + innerHeight / 2 });
      const onScreen = (o) => { const q = scr(o); return q.x > 0 && q.x < innerWidth && q.y > 0 && q.y < innerHeight; };
      const threat = s.npcs.filter((n) => n.b.hunts && !s.harmless?.(n) && onScreen(n) && d(n) < 520 && (n.state === 'chase' || n.state === 'hunt' || n.target === me)).sort((a, b) => d(a) - d(b))[0];
      const isPlant = (f) => f.kind !== 'meat' && f.kind !== 'part';
      const food = [...s.food.filter((f) => onScreen(f) && (only === 'meat' ? !isPlant(f) : only === 'plant' ? isPlant(f) : true)), ...(only === 'plant' ? [] : s.npcs.filter((n) => onScreen(n) && !n.b.hunts && !n.apex))].sort((a, b) => d(a) - d(b))[0];
      const o = threat ? { x: me.x * 2 - threat.x, y: me.y * 2 - threat.y } : s.mate ?? food;
      Object.assign(out, { tier: s.tier, sea: s.T?.title, growth: Math.round(s.growth), need: Math.round(s.need ?? 0), dna: Math.round(s.dna), hp: +me.hp.toFixed(1), kills: s.kills, gen: s.gen, deaths: s.deaths, parts: s.parts.size, book: Object.keys(A.book || {}).length, mate: !!s.mate, flee: !!threat, near: o ? d(o) : 9999, to: o ? scr(o) : null, eggs: s.run ? (s.run.eggs ?? null) : null });
      return out;
    }, only); learn(s.hint || ""); if (s.mode === "play" && only) s.only = only;
    const t = +T().toFixed(1);
    if (s.mode !== lastMode) { if (lastMode) log({ t, change: lastMode + ' -> ' + s.mode, held: +(t - modeSince).toFixed(1) }); lastMode = s.mode; modeSince = t; readUntil = Date.now() + ({ draft: 5000, fork: 5000, age: 7000, card: 3000, ask: 2500, edit: 3000, start: 4000, title: 1500, grave: 6000, deep: 5000, shed: 6000, event: 5000 }[s.mode] ?? 0); }
    if (Date.now() - shotAt >= 5000) { shotAt = Date.now(); await p.screenshot({ path: path.join(OUT, String(n++).padStart(3, '0') + '.jpg'), type: 'jpeg', quality: 70 }); }
    if (Math.floor(t) !== Math.floor(lines.at(-1)?.t ?? -1)) log({ t, ...s, to: undefined });
    const reading = Date.now() < readUntil;
    try {
      if (s.mode === 'film') { /* a stranger watches the intro */ }
      else if (reading) { await p.mouse.move(W / 2 + Math.sin(t) * 40, H / 2); }
      else if (s.mode === 'title') await p.click('#t-new', { timeout: 3000 });
      else if (s.mode === 'hub') await p.click('#hub-new', { timeout: 3000 }); /* round 165 */
      else if (s.mode === 'start') await p.click('#s-go', { timeout: 3000 });
      else if (s.mode === 'draft') await p.locator('.pick').first().click({ timeout: 3000 });
      else if (s.mode === 'fork') await p.locator('.way').first().click({ timeout: 3000 });
      else if (s.mode === 'age') await p.click('#ag-go', { timeout: 3000 });
      else if (s.mode === 'card') await p.keyboard.press('Space');
      else if (s.mode === 'ask') await p.click('#a-go', { timeout: 3000 });
      else if (s.mode === 'pause') await p.keyboard.press('Escape');
      /* Jan 1 2027: the moult (round 149) and the sea's arrival event held this pilot for the rest of every run, so no newcomer run saw past minute 1.5. A stranger takes the first part that fits, else grows nothing. */
      else if (s.mode === 'shed') {
        let grown = false;
        for (const c of await p.locator('#sh-picks button:enabled').all()) { await c.click({ timeout: 3000 }); await sleep(300); if (!(await p.isDisabled('#sh-go'))) { await p.click('#sh-go', { timeout: 3000 }); grown = true; break; } }
        if (!grown && (await p.evaluate(() => armsrace.mode === 'shed'))) await p.click('#sh-skip', { timeout: 3000 });
        log({ t, shed: grown ? 'grew' : 'nothing' });
      }
      else if (s.mode === 'event') await p.locator('#ev-box .rpk').first().click({ timeout: 3000 });
      else if (s.mode === 'bridge') await p.click('#b-go', { timeout: 3000 });
      else if (s.mode === 'camp') await p.click('#camp-go', { timeout: 3000 });
      else if (s.mode === 'cellstart') await p.click('#cs-go', { timeout: 3000 });
      else if (!['play', 'edit', 'grave', 'end'].includes(s.mode) && t - modeSince > 15) log({ t, stuck: s.mode }); /* a screen this pilot does not know yet: say so, never wait in silence */
      else if (s.mode === 'deep') { const bt = p.locator('#deep-ui button:visible').first(); if (await bt.count()) await bt.click({ timeout: 3000 }); else await p.mouse.move(W / 2 + 200 * Math.cos(t), H / 2 + 200 * Math.sin(t)); }
      else if (s.mode === 'edit') {
        const k = await p.evaluate(() => { const s = armsrace.sim; return ['eye', 'spine', 'plate', 'hairs', 'slime', 'gill', 'flaps', 'tail', 'feeler'].find((k) => s.parts.has(k) && document.querySelector(`.card[data-k=${k}]`)); });
        if (k && (await p.evaluate(() => armsrace.editor.g.parts.length)) < 6) { const r = await p.locator(`.card[data-k=${k}]`).boundingBox(); if (r) { await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); await p.mouse.move(W * 0.45, H * 0.5, { steps: 6 }); await p.mouse.move(W * 0.5, H * 0.415, { steps: 6 }); await p.mouse.up(); } }
        await sleep(800); const go = p.locator('#ed-go'); if (await go.isVisible()) await go.click({ timeout: 3000 });
      }
      else if (s.mode === 'grave' || s.mode === 'end') { log({ t, over: s.mode }); const g = p.locator('#g-again:visible, #e-on:visible').first(); if (await g.count()) await g.click({ timeout: 3000 }); }
      else if (s.mode === 'play' && s.to) {
        if (s.dna >= 25 && !s.mate && t - calledAt > 20) { calledAt = t; await p.keyboard.press('KeyE'); }
        const dx = s.to.x - W / 2, dy = s.to.y - H / 2, k = Math.min(1, 380 / Math.max(1, Math.hypot(dx, dy)));
        await p.mouse.move(W / 2 + dx * k, H / 2 + dy * k);
        if ((s.flee && Math.random() < 0.2) || (!s.flee && s.near < 220 && Math.random() < 0.12)) { await p.mouse.down(); await p.mouse.up(); }
      } else if (s.mode === 'play') await p.mouse.move(W / 2 + 300 * Math.cos(t / 3), H / 2 + 200 * Math.sin(t / 3));
    } catch (e) { log({ t, error: e.message.slice(0, 160) }); }
    await sleep(150);
  }
  await p.screenshot({ path: path.join(OUT, 'last.jpg'), type: 'jpeg', quality: 80 });
  await b.close(); spawnSync('taskkill', ['/PID', String(srv.pid), '/T', '/F'], { windowsHide: true });
  // What a stranger met.
  const rows = lines.filter((l) => l.mode), news = [];
  for (let i = 1; i < rows.length; i++) { const a = rows[i - 1], c = rows[i]; const what = [];
    if (c.mode !== a.mode) what.push('screen ' + c.mode); if (c.parts > a.parts) what.push('new part'); if (c.book > a.book) what.push('new animal'); if (c.tier !== a.tier) what.push('new sea'); if (c.gen > a.gen) what.push('new generation'); if (c.deaths > a.deaths) what.push('DEATH'); if (c.hint && c.hint !== a.hint) what.push('hint'); if (c.banner && c.banner !== a.banner) what.push('banner'); if (c.kills > a.kills + 4) what.push('kills');
    if (what.length) news.push({ t: c.t, what: what.join(', '), hint: c.hint, banner: c.banner }); }
  const quiet = []; let last = 0; for (const e of news) { if (e.t - last > 20) quiet.push(`${last.toFixed(0)}s to ${e.t.toFixed(0)}s (${(e.t - last).toFixed(0)} s) before: ${e.what}`); last = e.t; }
  const deaths = rows.filter((c, i) => i && c.deaths > rows[i - 1].deaths).map((c) => `${c.t}s: banner "${c.banner || '(none)'}"`);
  const held = lines.filter((l) => l.change && l.held > 8 && !/^play/.test(l.change)).map((l) => `${l.change} after ${l.held} s`);
  const report = { minutes: MIN, finalState: rows.at(-1), quiet, deaths, held, firsts: Object.fromEntries(['new part', 'new animal', 'new sea', 'new generation', 'DEATH'].map((k) => [k, news.find((e) => e.what.includes(k))?.t ?? null])), pageErrors: bad };
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1)); console.log(JSON.stringify(report, null, 1));
})().catch((e) => { console.log('stopped:', e.message); process.exit(1); });
