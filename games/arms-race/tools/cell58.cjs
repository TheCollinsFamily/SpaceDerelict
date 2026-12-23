/**
 * Round 58: the pictures for notes/cell-r58/index.html, from a built game (old or new), on the real page. Hidden, muted, speech stubbed, one browser.
 *   node tools/cell58.cjs <dist folder> <out folder> <prefix> [kids]
 * Shots: fit (a division with parts, building stuff and a colony), hover (an organelle pointed at), nochloro (a blue-green bacterium
 * swallowed without a wall), endcard (the cell stage's end, walled with chloroplasts), picker (what comes after it), trade (whip and
 * cilia genes at a division), trade2 (the same with centrioles built), grow (a daughter staying, on screen), kidsfit (?kids division).
 */
const path = require('path'), { chromium } = require('playwright'), dist = path.resolve(process.argv[2]), out = path.resolve(process.argv[3]), pre = process.argv[4] || 'x', kidsOnly = process.argv[5] === 'kids';
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); let errs = 0;
  p.on('pageerror', (e) => { errs++; console.log('PAGE ERROR', e.message); });
  await p.addInitScript(() => { const s = { speak() {}, cancel() {}, getVoices: () => [], speaking: false, pending: false, paused: false }; Object.defineProperty(window, 'speechSynthesis', { get: () => s, configurable: true }); localStorage.setItem('arms-race.intro', '1'); localStorage.setItem('arms-race.film.a_garden', '1'); });
  const shot = async (what) => { const f = `${pre}-${what}.jpg`; await p.screenshot({ path: path.join(out, f), type: 'jpeg', quality: 86 }); console.log('shot', f); };
  const url = 'file:///' + path.join(dist, 'index.html').replace(/\\/g, '/');
  if (kidsOnly) {
    await p.goto(url + '?kids&mute&noblur'); await p.waitForSelector('body.ready'); await p.waitForTimeout(4000);
    await p.evaluate(() => { const d = armsrace.deep; d.unlock('eyespot'); if (d.mat !== undefined) d.mat = 6; d.me.got = d.need + 1; d.feed(0, false); });
    await p.waitForTimeout(5200); { /* the question before the division is its own test (kidsask); here it is put away to see the division card */ await p.evaluate(() => document.getElementById('kask')?.remove()); await p.waitForTimeout(600); } await shot('kidsfit');
    const hit = await p.evaluate(() => { const v = armsrace.dview, cv = document.querySelector('#kfit-cv'); if (!cv) return null; const r = cv.getBoundingClientRect(); return { x: r.left + r.width * 0.5 + r.width * 0.17, y: r.top + r.height * 0.5 - r.height * 0.0 }; });
    if (hit) { await p.mouse.click(hit.x, hit.y); await p.waitForTimeout(400); await shot('kidsfit-tap'); console.log('read', await p.evaluate(() => armsrace.readLog.slice(-2).join(' | '))); }
    console.log('errors', errs); await b.close(); return;
  }
  await p.goto(url + '?mute&noblur'); await p.waitForSelector('body.ready');
  const fresh = (auto = false) => p.evaluate((auto) => { const A = armsrace; A.begin('arrow', 'normal', 0); A.set.cards = false; A.deepAt(1, 'soup', auto); }, auto);
  // 1. A division with parts, building stuff and a colony of two.
  await fresh(); await p.waitForTimeout(2500);
  await p.evaluate(() => { const d = armsrace.deep; for (const k of ['eyespot', 'whip', 'vacuole', 'shell', 'darts']) d.unlock(k); d.apply(['eyespot', 'whip'], true); if (d.mat !== undefined) d.mat = 9; d.div = 1; d.me.got = d.need + 1; d.feed(0, false); });
  await p.waitForTimeout(3800); await shot('fit');
  // 2. An organelle pointed at (the Golgi is built for it, where there is one).
  const has = await p.evaluate(() => !!document.querySelector('[data-b="er"]'));
  if (has) { await p.click('[data-b="er"]'); await p.waitForTimeout(150); if (await p.$('[data-b="golgi"]')) await p.click('[data-b="golgi"]'); await p.waitForTimeout(150);
    const pt = await p.evaluate(() => { const cv = document.querySelector('#fit-cv'), r = cv.getBoundingClientRect(); return { x: r.left + r.width * (0.5 + 0.0), y: r.top + r.height * 0.5 }; });
    const sp = await p.evaluate(() => { const cv = document.querySelector('#fit-cv'), r = cv.getBoundingClientRect(); const v = armsrace.dview; return { r: { l: r.left, t: r.top, w: r.width, h: r.height } }; });
    // find the Golgi on the canvas by scanning the labels: move over a grid until the label names it
    let found = false; for (let gy = 0.2; gy <= 0.8 && !found; gy += 0.04) for (let gx = 0.2; gx <= 0.8 && !found; gx += 0.04) { await p.mouse.move(sp.r.l + sp.r.w * gx, sp.r.t + sp.r.h * gy); const t = await p.evaluate(() => document.querySelector('#fit-say b')?.textContent ?? ''); if (/Golgi/.test(t)) found = true; }
    console.log('hovered golgi', found); void pt; await p.waitForTimeout(200); await shot('hover');
  }
  await p.evaluate(() => { const ui = document.getElementById('deep-ui'); ui.hidden = true; ui.innerHTML = ''; });
  // 3. A blue-green bacterium swallowed with no wall.
  await fresh(); await p.waitForTimeout(2500);
  for (let i = 0; i < 3; i++) await p.evaluate(() => { const d = armsrace.deep; d.things = d.things.filter((q) => Math.hypot(q.x - d.me.x, q.y - d.me.y) > 260); const a = d.me.a; d.things.push({ id: 9000 + Math.floor(Math.random() * 999), k: 'blue', x: d.me.x + Math.cos(a) * (d.me.r + 4), y: d.me.y + Math.sin(a) * (d.me.r + 4), vx: 0, vy: 0, a: 0, r: 6, hp: 1, t: 0, got: 0, stuck: false, c: 0 }); });
  await p.waitForTimeout(3600); await shot('nochloro'); console.log('said', await p.evaluate(() => armsrace.dview.say), '| card', await p.evaluate(() => document.getElementById('deep-ui').hidden ? '-' : document.querySelector('#deep-ui h2')?.textContent));
  await p.evaluate(() => { const ui = document.getElementById('deep-ui'); ui.hidden = true; ui.innerHTML = ''; });
  // 4. The end card of a walled cell with chloroplasts, and 5. what comes after it.
  await fresh(); await p.waitForTimeout(1500);
  await p.evaluate(() => { const d = armsrace.deep; for (const k of ['shell', 'eyespot']) d.unlock(k); d.apply(['shell', 'eyespot'], true); d.apply(['shell', 'eyespot'], true); d.apply(['shell', 'eyespot'], true); if (!d.guests.includes('chloro')) d.guests.push('chloro'); d.div = 4; d.open = true; d.done = true; });
  await p.waitForTimeout(1800); await shot('endcard');
  await p.evaluate(() => { const ui = document.getElementById('deep-ui'); ui.scrollTop = ui.scrollHeight; }); await p.waitForTimeout(300); await shot('endcard-low');
  await p.click('#dg-on'); await p.waitForTimeout(2500); await shot('picker'); console.log('mode after', await p.evaluate(() => armsrace.mode));
  if (await p.evaluate(() => armsrace.mode === 'start')) { await p.waitForTimeout(1500); await p.click('#s-go', { force: true }); await p.waitForTimeout(5000); await shot('after-pick'); console.log('mode', await p.evaluate(() => armsrace.mode), 'animal', await p.evaluate(() => armsrace.sim.me.g.plan)); }
  // 6. Whip on, the genes for cilia taken, at a division; 7. centrioles built.
  await fresh(); await p.waitForTimeout(1500);
  await p.evaluate(() => { const d = armsrace.deep; d.unlock('whip'); d.apply(['whip']); d.ate.prey = 3; d.took.prey = 1; d.unlock('cilia'); if (d.mat !== undefined) d.mat = 5; d.div = 2; d.me.got = d.need + 1; d.feed(0, false); });
  await p.waitForTimeout(3800); await shot('trade');
  if (await p.$('[data-b="centri"]')) { await p.click('[data-b="centri"]'); await p.waitForTimeout(250); await shot('trade2'); if (await p.$('#fit-swap')) { await p.click('#fit-swap'); await p.waitForTimeout(250); await shot('trade3'); await p.click('#dg-on'); await p.waitForTimeout(1500); console.log('swim now', await p.evaluate(() => armsrace.deep.swim)); await shot('cilia-play'); } }
  await p.evaluate(() => { const ui = document.getElementById('deep-ui'); ui.hidden = true; ui.innerHTML = ''; });
  // 8. A daughter staying, seen on screen as she grows in.
  await fresh(); await p.waitForTimeout(2000);
  await p.evaluate(() => { const d = armsrace.deep; d.apply([], true); d.apply([], true); }); await p.waitForTimeout(1500);
  await p.evaluate(() => { const d = armsrace.deep; d.apply([], true); }); await p.waitForTimeout(420); await shot('grow');
  console.log('errors', errs); await b.close(); if (errs) process.exitCode = 1;
})();
