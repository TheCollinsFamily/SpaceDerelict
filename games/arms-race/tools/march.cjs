/**
 * Looks at the blind march in the built game: a line of Ampyx walking the Fezouata floor, its leader bitten, the line scattering and forming again.
 *   node tools/build.cjs && node tools/march.cjs [outDir]     -> march-<n>.jpg, one every half second, and march-sheet.jpg is made by the caller
 * Muted, headless.
 */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(G, 'notes', 'screens', 'march'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', (e) => console.log('ERROR', e.message));
  await p.goto(pathToFileURL(path.join(G, 'dist/index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready');
  await p.addStyleTag({ content: '#era, #banner, #hint, #toasts { display: none !important; }' });
  const info = await p.evaluate(async () => {
    const A = armsrace; A.set.cards = false; A.begin('radio', 'easy'); const v = A.sim.save(); v.tier = 8; v.growth = 20; v.dna = 200; delete v.g.first; await A.load(v); A.show('play'); A.speed(0);
    const s = A.sim; s.quiet = 999; s.nextEvent = 999; s.npcs = s.npcs.filter((n) => !n.b.hunts && !n.line); // the line on its own, so what moves it is the march
    s.me.x = 0; s.me.y = 1300; s.me.spine.forEach((q) => { q.x = 0; q.y = 1300; }); A.scene.snap(s);
    const line = A.marchLine(s, 250, -1, 14); window.__line = line; return { n: line.length, len: Math.round(line[0].len) };
  });
  console.log('line', JSON.stringify(info));
  const hold = () => p.evaluate(() => { const s = armsrace.sim; s.me.hp = s.me.st.hp; s.me.vx = s.me.vy = 0; s.me.y = Math.min(s.me.y, 1300); s.npcs = s.npcs.filter((n) => !n.b.hunts); });
  let k = 0; const shot = async (note) => { await p.screenshot({ path: path.join(OUT, 'march-' + String(k++).padStart(2, '0') + '.jpg'), type: 'jpeg', quality: 80 }); console.log(k - 1, note); };
  const run = async (secs, note) => { for (let i = 0; i < secs * 2; i++) { await p.evaluate(() => { armsrace.step(30, false); }); await hold(); await shot(note); } };
  await run(3, 'walking');
  await p.evaluate(() => { const l = window.__line; armsrace.sim.harm(l[0], 0.2, true, Math.PI); }); await shot('leader bitten');
  await run(2.5, 'scattered');
  await run(9, 're-forming');
  const end = await p.evaluate(() => { const s = armsrace.sim, l = window.__line.filter((n) => n.hp > 0); return { ys: l.map((n) => Math.round(1500 - n.y)), xs: l.map((n) => Math.round(n.x)), inSim: l.filter((n) => s.npcs.includes(n)).length, t: l.map((n) => +n.t.toFixed(1)), time: +s.time.toFixed(1), until: +(l[0].line.until).toFixed(1), alive: l.length, held: l.filter((n) => n.chain).length, running: l.filter((n) => n.state === 'flee').length }; });
  console.log('end', JSON.stringify(end)); await b.close();
})().catch((e) => { console.log(e.message); process.exit(1); });
