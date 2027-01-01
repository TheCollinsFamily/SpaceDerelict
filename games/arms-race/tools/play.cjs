/**
 * Plays the first 50 seconds with nothing but the mouse and the keyboard, in the real time a player has:
 * hatch, eat, call a mate, swim to it, put a part on, lay the eggs. No cheats: the game is only read, never written.
 *   node tools/play.cjs web      the page `npm start` serves
 *   node tools/play.cjs desktop  the desktop game, in a window off the edge of the screen
 */
const { chromium, _electron } = require('playwright'), path = require('path'), fs = require('fs'), os = require('os'), { spawn, spawnSync } = require('child_process');
const G = path.join(__dirname, '..'), kind = process.argv[2] || 'web', OUT = path.join(G, 'notes', 'screens');
(async () => {
  let p, close; const bad = [];
  if (kind === 'web') {
    const srv = spawn('npm start -- --quiet', { cwd: G, shell: true, windowsHide: true });
    await new Promise((ok, no) => { srv.stdout.on('data', (d) => { if (/127\.0\.0\.1|localhost/.test(String(d))) ok(); }); srv.stderr.on('data', (d) => console.log(String(d))); setTimeout(() => no(new Error('npm start never said where it is serving')), 15000); });
    const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
    p = await b.newPage({ viewport: { width: 1600, height: 900 } }); await p.addInitScript(() => Object.defineProperty(window, 'speechSynthesis', {value:{speak(){}, cancel(){}, getVoices(){return []}}}));
    await p.goto('http://127.0.0.1:5201/?mute&noblur');
    close = async () => { await b.close(); spawnSync('taskkill', ['/PID', String(srv.pid), '/T', '/F'], { windowsHide: true }); };
  } else {
    const data = fs.mkdtempSync(path.join(os.tmpdir(), 'arms-race-'));
    const app = await _electron.launch({ args: [G], cwd: G, executablePath: path.join(G, 'node_modules/electron/dist/electron.exe'), env: { ...process.env, ARMS_RACE_USER_DATA: data, ARMS_RACE_HIDDEN: '1' } });
    p = await app.firstWindow(); await p.evaluate(() => Object.defineProperty(window, "speechSynthesis", {value:{speak(){}, cancel(){}, getVoices(){return []}}})); close = () => app.close();
  }
  p.on('pageerror', (e) => bad.push(e.message));
  await p.waitForSelector('body.ready', { timeout: 20000 });
  const size = await p.evaluate(() => [innerWidth, innerHeight]); console.log(kind, 'opened', size.join(' x '), await p.title());
  // The first launch ever opens on the intro film: it must really run, and any key must end it.
  if (kind === 'desktop') { await p.waitForFunction(() => armsrace.mode === 'film' && document.getElementById('film-v').currentTime > 1.5, null, { timeout: 8000 }); await p.screenshot({ path: path.join(OUT, '48-desktop-intro.jpg'), type: 'jpeg', quality: 84 }); await p.keyboard.press('Space'); await p.waitForFunction(() => armsrace.mode === 'title'); console.log('the intro ran and was skipped'); await p.waitForTimeout(600); }
  await p.click('#t-new'); await p.click('#hub-new') /* round 165: the stage's own front end */; await p.waitForTimeout(300); await p.click('.plan[data-p=arrow]'); await p.click('#s-go'); await p.waitForFunction(() => armsrace.mode === 'draft'); await p.waitForTimeout(900); await p.locator('.pick').first().click(); await p.waitForFunction(() => armsrace.mode === 'play');
  const t0 = Date.now(), at = {}; const mark = (k) => { if (!at[k]) at[k] = ((Date.now() - t0) / 1000).toFixed(0) + 's'; };
  while (Date.now() - t0 < 50000) {
    const s = await p.evaluate(() => {
      const s = armsrace.sim, me = s.me, sc = armsrace.scene, d = (o) => Math.hypot(o.x - me.x, o.y - me.y);
      const prey = s.npcs.filter((n) => !n.b.hunts && ['saccorhytus', 'aldanella', 'skara'].includes(n.b.id)), meat = s.food.filter((f) => f.kind === 'meat' || f.kind === 'part');
      const all = [...meat, ...(prey.length ? prey : s.npcs.filter((n) => !n.b.hunts))].sort((a, b) => d(a) - d(b)), o = s.mate ?? all[0];
      return { mode: armsrace.mode, dna: s.dna, hp: me.hp, kills: s.kills, gen: s.gen, parts: s.parts.size, mate: !!s.mate, to: o && { x: (o.x - sc.cam.x) * sc.z + innerWidth / 2, y: (o.y - sc.cam.y) * sc.z + innerHeight / 2, d: d(o) } };
    });
    if (s.dna > 0) mark('first DNA'); if (s.parts > 5) mark('first new part');
    if (s.mode === 'card') { mark('first species card'); await p.waitForTimeout(500); if (at['first species card'] && !at.shot) { at.shot = 'yes'; await p.screenshot({ path: path.join(OUT, '49-' + kind + '-card.jpg'), type: 'jpeg', quality: 84 }); } await p.keyboard.press('Space'); await p.waitForTimeout(100); continue; }
    if (s.mode === 'edit') {
      mark('editor'); if (at['laid eggs']) { await p.waitForTimeout(200); continue; }
      await p.waitForTimeout(2600); const card = await p.evaluate(() => { const g = armsrace.editor.g, s = armsrace.sim; return ['eye', 'spine', 'plate', 'hairs', 'slime', 'spot'].find((k) => s.parts.has(k)); });
      const n = await p.evaluate(() => armsrace.editor.g.parts.length); const r = await p.locator(`.card[data-k=${card}]`).boundingBox();
      await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); await p.mouse.move(size[0] * 0.45, size[1] * 0.5, { steps: 5 }); await p.mouse.move(size[0] * 0.5, size[1] * 0.415, { steps: 5 }); await p.mouse.up();
      const m = await p.evaluate(() => armsrace.editor.g.parts.length); console.log('put on a', card, n, '->', m); if (m !== n + 1) bad.push('the part did not go on');
      await p.waitForTimeout(300); await p.screenshot({ path: path.join(OUT, '50-' + kind + '-editor.jpg'), type: 'jpeg', quality: 84 }); await p.click('#ed-go'); await p.waitForFunction(() => armsrace.mode === 'play'); mark('laid eggs'); continue;
    }
    if (s.mode !== 'play') { await p.waitForTimeout(200); continue; }
    if (s.dna >= 25 && !s.mate && !at['laid eggs']) { mark('called a mate'); await p.keyboard.press('KeyE'); }
    if (s.to) { const k = Math.min(1, 380 / Math.max(1, Math.hypot(s.to.x - size[0] / 2, s.to.y - size[1] / 2))); await p.mouse.move(size[0] / 2 + (s.to.x - size[0] / 2) * k, size[1] / 2 + (s.to.y - size[1] / 2) * k); if (s.to.d < 200 && Math.random() < 0.15) { await p.mouse.down(); await p.mouse.up(); } }
    await p.waitForTimeout(100);
  }
  await p.screenshot({ path: path.join(OUT, '51-' + kind + '-minute-one.jpg'), type: 'jpeg', quality: 84 });
  console.log(JSON.stringify(at), JSON.stringify(await p.evaluate(() => ({ dna: armsrace.sim.dna, growth: armsrace.sim.growth, kills: armsrace.sim.kills, gen: armsrace.sim.gen, deaths: armsrace.sim.deaths }))));
  if ((await p.evaluate(() => armsrace.sim.run?.muts.length)) !== 1) bad.push('the first mutation was not kept'); for (const k of ['first DNA', 'first species card', 'editor', 'laid eggs']) if (!at[k]) bad.push('never got to: ' + k);
  await close(); console.log(bad.length ? 'PROBLEMS\n' + bad.join('\n') : 'ok'); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.log(e.message); process.exit(1); });
