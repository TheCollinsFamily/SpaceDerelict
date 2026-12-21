/** Pictures of every terror at its telling moments. node tools/terrors.cjs [out folder] [key ...]. Hidden and muted. */
const path = require('path'), { chromium } = require('playwright'), out = path.resolve(process.argv[2] || path.join(__dirname, '..', 'notes', 'screens')), only = process.argv.slice(3);
const AT = { pass: [4, 8.5, 12], maw: [3.6, 4.55, 5.1], arms: [3.6, 4.55, 5.1], stare: [3.4, 5.4, 7.6], chase: [1.2, 3, 6] };
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] }), p = await b.newPage({ viewport: { width: 1600, height: 900 } }); let errs = 0; p.on('pageerror', (e) => { errs++; console.log(e.message); });
  await p.goto('file:///' + path.join(__dirname, '..', 'dist', 'index.html').replace(/\\/g, '/') + '?mute&noblur'); await p.waitForSelector('body.ready');
  for (const [k, ts] of Object.entries(AT)) { if (only.length && !only.includes(k)) continue;
    for (const tier of k === 'chase' || k === 'arms' ? [3, 9] : [k === 'maw' ? 4 : 5]) {
      await p.evaluate(([tier]) => { const A = armsrace; A.begin('arrow', 'normal', -1); A.set.cards = false; A.show('play'); const s = A.sim; s.tier = tier; s.sites[tier] = 0; s.called = true; s.growth = s.need * 0.5; s.me.x = 0; s.me.y = 300; s.npcs = []; s.populate(true); s.npcs = s.npcs.filter((n) => !n.b.hunts); s.quiet = 99; s.me.g.parts.push({ k: 'eye', size: 3, s: 0.8, side: -1, rot: 0 }); s.me.st = s.stat(s.me.g); s.me.hp = s.me.st.hp; }, [tier]);
      await p.evaluate(() => { document.getElementById('era').style.display = document.getElementById('toasts').style.display = 'none'; }); await p.waitForTimeout(1500); await p.evaluate((k) => armsrace.terror(k), k); await p.waitForTimeout(200); let n = 0;
      for (const t of ts) { await p.evaluate(([t, k]) => { const s = armsrace.sim; while (s.terror && s.terror.t < t) { if (k === 'chase') { s.me.vx = s.terror.side * s.me.st.speed; } s.step(1 / 60, { dx: k === 'chase' && s.terror.t < 4 ? s.terror.side : 0, dy: 0, dash: false, shock: false }); s.me.hp = s.me.st.hp; } }, [t, k]); await p.waitForTimeout(160); const f = `88-terror-${k}${tier > 7 ? '-late' : ''}-${++n}.jpg`; await p.screenshot({ path: path.join(out, f), type: 'jpeg', quality: 84 }); console.log('shot', f); }
    } }
  console.log('errors', errs); await b.close();
})();
