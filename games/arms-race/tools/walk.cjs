/**
 * Walks the built page in a hidden, muted browser with a real mouse and keyboard, and photographs every screen.
 *   node tools/build.cjs && node tools/walk.cjs [outDir]
 */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(G, 'notes', 'screens'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); const bad = []; p.on('pageerror', (e) => bad.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') bad.push(m.text()); });
  await p.goto(pathToFileURL(path.join(G, 'dist/index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready'); await p.waitForTimeout(2500);
  const shot = async (n) => { await p.screenshot({ path: path.join(OUT, n + '.jpg'), quality: 84, type: 'jpeg' }); console.log('shot', n); };
  const state = () => p.evaluate(() => { const s = armsrace.sim; return { mode: armsrace.mode, tier: s.tier, growth: s.growth, dna: s.dna, hp: s.me.hp, x: s.me.x | 0, y: s.me.y | 0, gen: s.gen, deaths: s.deaths, npcs: s.npcs.length, food: s.food.length }; });
  await shot('01-title');
  await p.click('#t-new'); await p.waitForTimeout(400); await p.click('#s-grasp'); await shot('02-start'); await p.click('#s-go'); await p.waitForFunction(() => armsrace.mode === 'play'); await p.waitForTimeout(1500); await shot('03-era');
  // Swim by hand: the mouse leads, a click dashes.
  const a = await state(); await p.mouse.move(1300, 350); await p.waitForTimeout(1500); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(1500); const z = await state(); console.log('swam', a.x, a.y, '->', z.x, z.y); if (Math.hypot(z.x - a.x, z.y - a.y) < 200) bad.push('the mouse does not steer');
  await p.mouse.move(500, 500); await p.waitForTimeout(3500); await shot('04-garden');
  await p.evaluate(() => { const s = armsrace.sim; s.dna += 90; ['eye', 'spine', 'plate', 'flaps', 'feeler', 'gill'].forEach((k) => s.parts.add(k)); });
  await p.keyboard.press('KeyE'); await p.waitForTimeout(700); await shot('05-call');
  await p.evaluate(() => { const s = armsrace.sim; s.mate.x = s.me.x + 160; s.mate.y = s.me.y; }); await p.waitForFunction(() => armsrace.mode === 'edit', null, { timeout: 20000 }); await p.waitForTimeout(600); await shot('06-editor');
  // Drag parts on by hand.
  const drag = async (k, x, y) => { const r = await p.locator(`.card[data-k=${k}]`).boundingBox(); await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); await p.mouse.move(700, 500, { steps: 5 }); await p.mouse.move(x, y, { steps: 5 }); await p.waitForTimeout(80); await p.mouse.up(); };
  await drag('eye', 1010, 380); await drag('spine', 800, 370); await drag('spine', 720, 370); await drag('plate', 880, 380); await drag('flaps', 800, 470); await p.waitForTimeout(300); await shot('07-editor-built');
  const n = await p.evaluate(() => armsrace.editor.g.parts.length); console.log('parts on the body', n); if (n !== 6) bad.push('dragging parts on failed: ' + n);
  await p.mouse.move(1010, 350); await p.mouse.down(); await p.mouse.move(1010, 120, { steps: 5 }); await p.mouse.up(); const n2 = await p.evaluate(() => armsrace.editor.g.parts.length); console.log('after pulling one off', n2); if (n2 !== n - 1) bad.push('pulling a part off failed');
  await p.click('#ed-go'); await p.waitForTimeout(1200); await shot('08-hatched');
  // Every part, close up.
  await p.evaluate(() => { const E = armsrace.editor, s = armsrace.sim, g = armsrace.clone(s.me.g); g.plan = 'claw'; s.tier = 5; const P = (k, s, side, rot = 0) => ({ k, s, side, rot, size: 1 }); g.parts = [P('tail', 0.02, -1), P('comb', 0.97, 1), P('cone', 0.99, 1), P('probo', 0.93, -1, -0.4), P('eye', 0.82, -1), P('eye', 0.75, -1), P('feeler', 0.88, -1), P('flaps', 0.45, 1), P('siphon', 0.2, 1), P('gill', 0.66, 1), P('spine', 0.25, -1), P('spine', 0.36, -1), P('plate', 0.55, -1), P('venom', 0.8, 1), P('shock', 0.33, 1), P('rasp', 0.9, 1)]; E.begin(s, () => {}); E.g = g; E.refresh(); let t = 0; const f = () => { if (t++ < 40) { E.draw(0.016); requestAnimationFrame(f); } }; document.getElementById('hud').hidden = true; f(); window.__m = armsrace.mode; });
  await p.waitForTimeout(350); await shot('09-parts'); await p.evaluate(() => armsrace.editor.close());
  // Every stretch of time, with a grown body, played by the bot for a while.
  for (let t = 1; t < 8; t++) {
    await p.evaluate(async (t) => { const s = armsrace.sim.save(); s.tier = t; s.growth = 30 + t * 10; s.dna = 40 + t * 45; s.gen = 2 + t * 2; s.g.parts = s.g.parts.slice(0, 5); await armsrace.load(s); const q = armsrace.sim; ['grasp', 'eye', 'spine', 'plate', 'flaps', 'feeler', 'gill', 'cone', 'shock', 'venom', 'siphon', 'probo', 'comb', 'tail'].slice(0, 5 + t * 2).forEach((k) => q.parts.add(k)); q.dna = 400; const g = armsrace.design(); q.hatch(g); q.dna = 60; q.banked = 30; armsrace.step(60 * 14, true); }, t);
    await p.waitForTimeout(900); await shot(`1${t}-${['', 'mud', 'china', 'greenland', 'emu', 'burgess', 'marble', 'last'][t]}`); console.log(JSON.stringify(await state()));
  }
  await p.evaluate(() => { const s = armsrace.sim; s.tier = 4; s.growth = 289; s.me.st = s.me.st; armsrace.step(3); s.gain(3, true); }); for (const [i, w] of [[1, 350], [2, 900], [3, 1500]]) { await p.waitForTimeout(w); await shot('2' + i + '-growing'); }
  await p.evaluate(() => { const s = armsrace.sim; s.me.y = 620; s.event('slide'); s.me.hurt = 9; for (let i = 0; i < 280; i++) { s.me.y = 620; armsrace.step(1); } }); await p.waitForTimeout(200); await shot('25-slide');
  await p.evaluate(() => { const s = armsrace.sim; s.me.y = 0; s.slide = null; s.npcs.filter((n) => Math.hypot(n.x - s.me.x, n.y - s.me.y) < 900).slice(0, 4).forEach((n, i) => { n.x = s.me.x + 130 + i * 50; n.y = s.me.y + 40 - i * 30; s.harm(n, 99, true, 0); }); armsrace.step(8); }); await shot('26-kills');
  await p.keyboard.press('Tab'); await p.waitForTimeout(700); await shot('30-notes'); await p.keyboard.press('Tab'); await p.keyboard.press('Escape'); await p.waitForTimeout(200); await shot('31-pause'); await p.click('#p-set'); await p.waitForTimeout(200); await shot('32-settings'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  await p.evaluate(() => { const s = armsrace.sim; for (let t = 1; t < 8; t++) s.hist.push({ tier: t, gen: t * 2, g: armsrace.clone(s.me.g) }); armsrace.ending(); }); await p.waitForTimeout(900); await shot('40-end');
  // How fast it draws.
  const fps = await p.evaluate(async () => { armsrace.show('play'); let n = 0; const t = performance.now(); await new Promise((ok) => { const f = () => { n++; performance.now() - t > 3000 ? ok() : requestAnimationFrame(f); }; f(); }); return n / 3; }); console.log('frames a second', fps.toFixed(0));
  await b.close(); console.log(bad.length ? 'PROBLEMS\n' + [...new Set(bad)].join('\n') : 'no page errors'); process.exit(bad.length ? 1 : 0);
})();
