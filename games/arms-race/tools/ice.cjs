/** Pictures of the ice at the end of a run: wave 1 pressing in, the crack after it, and wave 2. node tools/ice.cjs [out folder]. Hidden and muted. */
const path = require('path'), { chromium } = require('playwright'), out = path.resolve(process.argv[2] || path.join(__dirname, '..', 'notes', 'screens'));
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] }), p = await b.newPage({ viewport: { width: 1600, height: 900 } }); let errs = 0; p.on('pageerror', (e) => { errs++; console.log('PAGE ERROR', e.message); });
  await p.goto('file:///' + path.join(__dirname, '..', 'dist', 'index.html').replace(/\\/g, '/') + '?mute&noblur'); await p.waitForSelector('body.ready');
  await p.evaluate(() => { localStorage.setItem('arms-race.intro', '1'); const A = armsrace; A.begin('arrow', 'normal', 0); A.set.cards = false; A.sim.run.draft = null; A.sim.run.owed = []; A.meta.deep = 1; A.show('play'); const s = A.sim; s.tier = 10; s.sites[10] = 0; s.called = true; s.gen = 2; s.me.y = 300; s.npcs = []; s.populate(true); s.quiet = 999; s.nextEvent = 999; s.growth = s.need; s.checkGrow(); document.getElementById('era').style.display = 'none'; });
  const go = (secs) => p.evaluate((secs) => { const s = armsrace.sim; for (let i = 0; i < secs * 60; i++) { s.me.hp = s.me.st.hp; s.me.breath = 1; const mid = (Math.max(s.lid, -1500) + Math.min(s.anoxia, 1500)) / 2; s.step(1 / 60, { dx: 0.25, dy: Math.max(-1, Math.min(1, (mid - s.me.y) / 300)), dash: false, shock: false }); } }, secs);
  const shot = async (f) => { await p.waitForTimeout(700); await p.screenshot({ path: path.join(out, f), type: 'jpeg', quality: 84 }); console.log('shot', f); };
  await p.waitForTimeout(900); await shot('91-ice-1-wave-one.jpg'); await go(25); await shot('91-ice-2-pressing.jpg'); await go(20); await shot('91-ice-3-the-crack.jpg');
  await p.evaluate(() => { const s = armsrace.sim; s.ice.t = 30; }); await go(14); await shot('91-ice-4-wave-two.jpg');
  const fps = await p.evaluate(() => new Promise((r) => { let n = 0; const t0 = performance.now(); const go = () => { if (++n < 60) requestAnimationFrame(go); else r(60000 / (performance.now() - t0)); }; requestAnimationFrame(go); }));
  console.log('ice', JSON.stringify(await p.evaluate(() => armsrace.sim.ice)), 'fps', Math.round(fps), 'errors', errs); await b.close();
})();
