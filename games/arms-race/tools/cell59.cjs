/**
 * Round 59: the pictures for notes/cell-r59/index.html, from a built game (round 58's or this one), on the real page at 1280x720 (the
 * children's tablet at 1007x602). Hidden, muted, speech stubbed, one browser at a time.
 *   node tools/cell59.cjs <dist folder> <out folder> <prefix>
 * Shots: fit (a division with building stuff, parts and a colony), fitp (its parts), fitc (its colony), fitgrow (an organelle just grown),
 * kids (the tablet's division), then the moments: sym (a blue-green bacterium swallowed in a walled cell), mito (first life's third purple
 * bacterium), cilia (the whip traded for cilia), colony (the colony reaching four), sex (the fusing), and the stakes (loose, rejoin, lost).
 * On round 58's game the same set-ups are shot as they were. Prints the words on each division screen (innerText) for the count.
 */
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), dist = path.resolve(process.argv[2]), out = path.resolve(process.argv[3]), pre = process.argv[4] || 'x';
fs.mkdirSync(out, { recursive: true });
const words = {};
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--allow-file-access-from-files'] });
  let errs = 0;
  const page = async (w, h, q) => { const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'no-preference' }); const p = await ctx.newPage(); p.on('pageerror', (e) => { errs++; console.log('PAGE ERROR', e.message); });
    await p.addInitScript(() => { const s = { speak() {}, cancel() {}, getVoices: () => [], speaking: false, pending: false, paused: false }; Object.defineProperty(window, 'speechSynthesis', { get: () => s, configurable: true }); localStorage.setItem('arms-race.intro', '1'); localStorage.setItem('arms-race.film.a_garden', '1'); });
    await p.goto('file:///' + path.join(dist, 'index.html').replace(/\\/g, '/') + q); await p.waitForSelector('body.ready'); return { p, ctx }; };
  const shot = async (p, what) => { const f = `${pre}-${what}.jpg`; await p.screenshot({ path: path.join(out, f), type: 'jpeg', quality: 86 }); console.log('shot', f); };
  const hasBeat = (p) => p.evaluate(() => !!armsrace.dview && 'beat' in armsrace.dview);
  const fresh = (p, stage = 1, o = 'soup') => p.evaluate(([stage, o]) => { const A = armsrace; A.begin('arrow', 'normal', 0); A.set.cards = false; A.deepAt(stage, o, false); }, [stage, o]);
  const clear = (p) => p.evaluate(() => { const ui = document.getElementById('deep-ui'); ui.hidden = true; ui.innerHTML = ''; });
  /** A moment's frames: its clock set to each time in turn (a screenshot takes longer than a frame). */
  const frames = async (p, name, times, fallback) => { if (!(await hasBeat(p)) || !(await p.evaluate(() => !!armsrace.dview.beat))) { for (let i = 0; i < (fallback ?? 1); i++) { await p.waitForTimeout(i ? 1200 : 300); await shot(p, `${name}-${i}`); } return; }
    for (let i = 0; i < times.length; i++) { await p.evaluate((t) => { const B = armsrace.dview.beat; if (B) B.t = t; }, times[i]); await p.waitForTimeout(60); await shot(p, `${name}-${i}`); } await p.evaluate(() => { const B = armsrace.dview.beat; if (B) B.t = B.T; }); await p.waitForTimeout(200); };

  // 1. The division screen: building stuff 9, five parts, a colony of two.
  { const { p, ctx } = await page(1280, 720, '?mute&noblur'); await fresh(p); await p.waitForTimeout(2500);
    await p.evaluate(() => { const d = armsrace.deep; for (const k of ['eyespot', 'whip', 'vacuole', 'shell', 'darts']) d.unlock(k); d.apply(['eyespot', 'whip'], true); d.mat = 9; d.div = 1; d.me.got = d.need + 1; d.feed(0, false); });
    await p.waitForTimeout(3800); await shot(p, 'fit'); words.fit = await p.evaluate(() => document.getElementById('deep-ui').innerText);
    if (await p.$('.dv-tabs')) {
      await p.hover('.dv-chip.org[data-o="golgi"]').catch(() => {}); await p.waitForTimeout(200); await shot(p, 'fithover'); words.fithover = await p.evaluate(() => document.getElementById('fit-say').innerText);
      await p.click('.dv-chip.org[data-o="er"]'); await p.waitForTimeout(120); await shot(p, 'fitgrow1'); await p.waitForTimeout(250); await shot(p, 'fitgrow2'); await p.waitForTimeout(500);
      await p.click('.dv-chip.org[data-o="golgi"]'); await p.waitForTimeout(140); await shot(p, 'fitgrow3');
      await p.mouse.move(5, 5); await p.click('.dv-tabs [data-tab="parts"]'); await p.waitForTimeout(400); await shot(p, 'fitp'); words.fitp = await p.evaluate(() => document.getElementById('deep-ui').innerText);
      await p.click('.dv-tabs [data-tab="col"]'); await p.waitForTimeout(400); await shot(p, 'fitc'); words.fitc = await p.evaluate(() => document.getElementById('deep-ui').innerText);
    } else { await p.evaluate(() => { const ui = document.getElementById('deep-ui'); ui.scrollTop = ui.scrollHeight; }); }
    await ctx.close(); }
  // 2. The children's division screen at the tablet's size.
  { const { p, ctx } = await page(1007, 602, '?kids&mute&noblur'); await p.waitForTimeout(4000);
    await p.evaluate(() => { const d = armsrace.deep; d.unlock('eyespot'); d.mat = 7; d.me.got = d.need + 1; d.feed(0, false); });
    await p.waitForTimeout(5200); await p.evaluate(() => document.getElementById('kask')?.remove()); await p.waitForTimeout(700); await shot(p, 'kids'); words.kids = await p.evaluate(() => document.getElementById('deep-ui').innerText);
    if (await p.$('.kfit-o')) { await p.click('.kfit-o', { force: true }); await p.waitForTimeout(150); await shot(p, 'kidsgrow'); }
    await clear(p);
    // the children's moments: the colony and the first sex, the cilia
    if (await hasBeat(p)) { await p.evaluate(() => { const d = armsrace.deep; d.unlock('whip'); d.apply(['whip']); d.unlock('cilia'); d.org.centri = 2; d.apply(['cilia']); }); await p.waitForTimeout(150); await frames(p, 'kidscilia', [0.9, 2.4]); }
    await ctx.close(); }
  // 3. Endosymbiosis: a blue-green bacterium swallowed by a walled cell (round 58: the card).
  { const { p, ctx } = await page(1280, 720, '?mute&noblur'); await fresh(p); await p.waitForTimeout(2500);
    await p.evaluate(() => { const d = armsrace.deep; d.unlock('shell'); d.apply(['shell']); d.things = d.things.filter((q) => Math.hypot(q.x - d.me.x, q.y - d.me.y) > 300); d.eat({ id: 99001, k: 'blue', x: d.me.x, y: d.me.y, vx: 0, vy: 0, a: 0, r: 6, hp: 1, t: 0, got: 0, stuck: false, c: 0 }); });
    await p.waitForTimeout(120); await frames(p, 'sym', [0.5, 1.15, 1.6, 2.3, 3.0, 3.8], 1); await p.waitForTimeout(300); await shot(p, 'symafter'); await ctx.close(); }
  // 4. The first mitochondrion: first life's third purple bacterium.
  { const { p, ctx } = await page(1280, 720, '?mute&noblur'); await fresh(p, 0, 'soup'); await p.waitForTimeout(2500);
    await p.evaluate(() => { const d = armsrace.deep; d.purples = 2; d.eat({ id: 99002, k: 'purple', x: d.me.x, y: d.me.y, vx: 0, vy: 0, a: 0, r: 6, hp: 1, t: 0, got: 0, stuck: false, c: 0 }); });
    await p.waitForTimeout(120); await frames(p, 'mito', [0.6, 1.5, 2.4, 3.3, 4.1], 2); await p.waitForFunction(() => { const u = document.getElementById('deep-ui'); return u && !u.hidden && u.innerText.length > 20; }, null, { timeout: 15000 }).catch(() => console.log('no mito card')); await p.waitForTimeout(600); await shot(p, 'mitocard'); words.mitocard = await p.evaluate(() => document.getElementById('deep-ui').innerText); await ctx.close(); }
  // 5. Cilia after the whip (traded at a division).
  { const { p, ctx } = await page(1280, 720, '?mute&noblur'); await fresh(p); await p.waitForTimeout(2500);
    await p.evaluate(() => { const d = armsrace.deep; d.unlock('whip'); d.apply(['whip']); d.unlock('cilia'); d.org.centri = 2; d.apply(['cilia']); });
    await p.waitForTimeout(150); await frames(p, 'cilia', [0.3, 0.9, 1.6, 2.4, 3.4], 1); await ctx.close(); }
  // 6. The colony reaches four.
  { const { p, ctx } = await page(1280, 720, '?mute&noblur'); await fresh(p); await p.waitForTimeout(2500);
    await p.evaluate(() => { const d = armsrace.deep; d.apply([], true); d.apply([], true); d.div = 3; d.apply([], true); d.div = 4; d.apply([], false); });
    await p.waitForTimeout(150); await frames(p, 'colony', [0.4, 1.0, 1.6, 2.2, 2.8], 1); await ctx.close(); }
  // 7. The first sex: a cell of your kind, fused with.
  { const { p, ctx } = await page(1280, 720, '?mute&noblur'); await fresh(p); await p.waitForTimeout(2500);
    await p.evaluate(() => { const d = armsrace.deep; d.apply([], true); d.apply([], true); d.apply([], true); d.div = 4; d.open = true; /* the run's log, for the end card's brag */ d.savedCells = 2; d.symAt = 72; d.nears = 3; d.things = d.things.filter((q) => Math.hypot(q.x - d.me.x, q.y - d.me.y) > 300); d.things.push({ id: 99003, k: 'kin', x: d.me.x + d.me.r * 2, y: d.me.y, vx: 0, vy: 0, a: 0, r: d.me.r * 0.95, hp: 1, t: 0, got: 0, stuck: false, c: 0 }); });
    await p.waitForTimeout(1300); await shot(p, 'sexwrap'); await p.waitForTimeout(1300);
    await frames(p, 'sex', [0.5, 1.2, 2.1, 2.9, 3.6, 5.0], 2); await p.waitForFunction(() => !!document.querySelector('#deep-ui .brag'), null, { timeout: 20000 }).catch(() => console.log('no end card')); await p.waitForTimeout(700); await shot(p, 'sexcard'); words.sexcard = await p.evaluate(() => document.getElementById('deep-ui').innerText);
    await p.evaluate(() => { const b = document.querySelector('#deep-ui .brag'); b?.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(200); await shot(p, 'sexbrag'); await ctx.close(); }
  // 7b. The children's end card: the brag as pictures.
  { const { p, ctx } = await page(1007, 602, '?kids&mute&noblur'); await p.waitForTimeout(4000);
    await p.evaluate(() => { const d = armsrace.deep; d.apply([], true); d.apply([], true); d.apply([], true); d.div = 4; d.open = true; d.savedCells = 1; d.symAt = 95; d.nears = 2; d.things = d.things.filter((q) => Math.hypot(q.x - d.me.x, q.y - d.me.y) > 300); d.things.push({ id: 99004, k: 'kin', x: d.me.x + d.me.r * 2, y: d.me.y, vx: 0, vy: 0, a: 0, r: d.me.r * 0.95, hp: 1, t: 0, got: 0, stuck: false, c: 0 }); });
    for (let i = 0; i < 30; i++) { await p.waitForTimeout(400); await p.evaluate(() => { document.getElementById('kask')?.remove(); const B = armsrace.dview.beat; if (B && B.t > 0.4) B.t = B.T; }); if (await p.evaluate(() => !!document.querySelector('#deep-ui .brag'))) break; }
    await p.waitForTimeout(600); await shot(p, 'kidsend'); words.kidsend = await p.evaluate(() => document.getElementById('deep-ui').innerText); await ctx.close(); }
  // 7c. A near miss: a hunter's lunge misses by a hair; the edges pulse twice (the music drops out under two heartbeats, not heard here).
  { const { p, ctx } = await page(1280, 720, '?mute&noblur'); await fresh(p); await p.waitForTimeout(2500);
    await p.evaluate(() => { const d = armsrace.deep, h = d.things.filter((q) => q.k === 'didi').sort((a, b) => b.r - a.r)[0]; if (h) { h.x = d.me.x + d.me.r + h.r + 34; h.y = d.me.y - 4; h.a = Math.PI; h.vx = h.vy = 0; } d.time = Math.max(d.time, 30); d.nearMiss(); });
    for (const [i, t] of [0.05, 0.12, 0.3, 0.55, 0.65, 1.0].entries()) { await p.evaluate((t) => { armsrace.dview.nearFx = 1 - t / 1.3; }, t); await p.waitForTimeout(40); await shot(p, `near-${i}`); } await ctx.close(); }
  // 8. The stakes: a bite knocks a colony cell loose; one taken back, one lost.
  if (await (async () => { const { p, ctx } = await page(1280, 720, '?mute&noblur'); const ok = true; await fresh(p); await p.waitForTimeout(2500); const has = await p.evaluate(() => typeof armsrace.deep.knock === 'function'); await ctx.close(); return has && ok; })()) {
    const { p, ctx } = await page(1280, 720, '?mute&noblur'); await fresh(p); await p.waitForTimeout(2500);
    const calm = () => p.evaluate(() => { const d = armsrace.deep; d.calm = d.time + 999; d.things = d.things.filter((q) => q.loose !== undefined || Math.hypot(q.x - d.me.x, q.y - d.me.y) > 500 || !['didi', 'amoeba', 'lacry', 'helio', 'coleps', 'rival'].includes(q.k)); });
    await p.evaluate(() => { const d = armsrace.deep; d.apply([], true); d.apply([], true); }); await calm(); await p.waitForTimeout(800); await shot(p, 'stake-0');
    await p.evaluate(() => { const d = armsrace.deep; d.me.hurt = 0; d.harm(1, d.me.x + 40, d.me.y - 10, true); }); await p.waitForTimeout(500); await shot(p, 'stake-1'); await p.waitForTimeout(1600); await calm(); await shot(p, 'stake-2');
    await p.evaluate(() => { const d = armsrace.deep, q = d.things.find((t) => t.loose > 0); if (q) { d.me.x = q.x - (d.me.r + q.r); d.me.y = q.y; } }); await p.waitForTimeout(250); await shot(p, 'stake-3'); console.log('cells after rejoin', await p.evaluate(() => armsrace.deep.cells));
    await p.evaluate(() => { const d = armsrace.deep; d.looseAt = 0; d.me.hurt = 0; d.harm(1, d.me.x - 40, d.me.y, true); }); await calm(); await p.waitForTimeout(5600); await calm(); await shot(p, 'stake-4'); await p.waitForTimeout(1900); await shot(p, 'stake-5'); console.log('cells after loss', await p.evaluate(() => armsrace.deep.cells), 'lost', await p.evaluate(() => armsrace.deep.lostCells));
    await ctx.close(); }
  fs.writeFileSync(path.join(out, `${pre}-words.json`), JSON.stringify(words, null, 1));
  for (const [k, v] of Object.entries(words)) console.log('words', k, v.length, 'chars', v.split(/\s+/).filter(Boolean).length, 'words');
  console.log('errors', errs); await b.close(); if (errs) process.exitCode = 1;
})();
