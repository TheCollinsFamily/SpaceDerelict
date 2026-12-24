/**
 * Round 71: "The slope is giving way" and the body-plan card over it, in the running game (muted), with what used to show through:
 * the species notes of two new kills (toasts), a hint line, and a bite's floating words. Shots: <pre>-1-banner.jpg, <pre>-2-card.jpg.
 * Then one real meal: prints the "+" the screen floats and what "Eaten in this sea" gained.
 *   node tools/slope71.cjs <out folder> <prefix> [dist folder or -] [first animal, default arrow; a grazer eats algae]
 */
const path = require('path'), { chromium } = require('playwright'), out = path.resolve(process.argv[2]), pre = process.argv[3];
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); let errs = 0; p.on('pageerror', (e) => { errs++; console.log('PAGE ERROR', e.message); });
  await p.addInitScript(() => { localStorage.setItem('arms-race.intro', '1'); localStorage.setItem('arms-race.film.a_garden', '1'); });
  await p.goto('file:///' + path.join(process.argv[4] && process.argv[4] !== '-' ? process.argv[4] : path.join(__dirname, '..', 'dist'), 'index.html').replace(/\\/g, '/') + '?mute&noblur'); await p.waitForSelector('body.ready');
  await p.evaluate((plan) => { armsrace.begin(plan, 'normal'); armsrace.set.cards = false; document.getElementById('era').style.display = 'none'; document.getElementById('era').classList.remove('go'); }, process.argv[5] || 'arrow'); await p.waitForTimeout(1500);
  const shown = () => p.evaluate(() => ({ toasts: document.querySelectorAll('#toasts .toast').length, hint: document.getElementById('hint').classList.contains('on') ? document.getElementById('hint').textContent : '', words: armsrace.scene.fx.filter((f) => f.kind === 'text').map((f) => f.text), banner: document.getElementById('banner').classList.contains('go') ? document.getElementById('banner').textContent : '', card: !document.getElementById('moment').hidden }));
  // two new species eaten: their notes come up at the side; a mouth that cannot eat a plant: a hint and "not food for you"
  await p.evaluate(() => { const s = armsrace.sim; s.npcs.filter((n) => !s.log[n.b.id]).slice(0, 2).forEach((n, i) => { n.x = s.me.x + 60 + i * 30; n.y = s.me.y; s.harm(n, 99, true, 0); }); s.evs.push({ k: 'nofood', x: s.me.x + 40, y: s.me.y, plant: true }); armsrace.step(2); });
  await p.waitForTimeout(1200); console.log('before the banner', JSON.stringify(await shown()));
  await p.evaluate(() => { const s = armsrace.sim; s.evs.push({ k: 'event', what: 'slide' }); armsrace.step(1); }); await p.waitForTimeout(300);
  /* and, as in the walk's slope shot, more new kinds eaten while the banner is up */ await p.evaluate(() => { const s = armsrace.sim; s.npcs.filter((n) => !s.log[n.b.id]).slice(0, 2).forEach((n, i) => { n.x = s.me.x + 60 + i * 30; n.y = s.me.y; s.harm(n, 99, true, 0); }); armsrace.step(2); }); await p.waitForTimeout(500);
  console.log('banner up', JSON.stringify(await shown())); await p.screenshot({ path: path.join(out, pre + '-1-banner.jpg'), type: 'jpeg', quality: 85 });
  await p.evaluate(() => { (armsrace.meta.plans ??= []).push('opabinia'); } /* as the game does before it opens the card */); await p.evaluate(() => armsrace.moment({ plan: { key: 'opabinia', name: 'Opabiniid', beast: 'opabinia', does: 'Turns 12% tighter, and sees further.', x: { turn: 0.12, sight: 0.1 } } })); await p.waitForTimeout(900);
  console.log('card up', JSON.stringify(await shown())); await p.screenshot({ path: path.join(out, pre + '-2-card.jpg'), type: 'jpeg', quality: 85 });
  await p.evaluate(() => armsrace.quiet()); await p.waitForTimeout(200);
  // one real meal: what floats, and what the counter gained
  const meal = await p.evaluate(() => { const s = armsrace.sim, sc = armsrace.scene; sc.fx = sc.fx.filter((f) => f.kind !== 'text'); s.zoomLeft = 1; const g0 = s.growth; const kind = s.me.st.hunts ? 'meat' : 'algae'; s.addFood(kind, s.me.x + 30, s.me.y, { val: 4 }) /* a big bite: only those over 1.3 float a number */; const f = s.food.filter((q) => q.kind === kind) /* the arrow worm eats only meat: one piece made by its mouth */.sort((a, b) => Math.hypot(a.x - s.me.x, a.y - s.me.y) - Math.hypot(b.x - s.me.x, b.y - s.me.y))[0]; if (!f) return { none: true }; f.x = s.me.x + Math.cos(s.me.a) * s.me.len * 0.5; f.y = s.me.y + Math.sin(s.me.a) * s.me.len * 0.5; let tries = 0; while (s.growth === g0 && tries++ < 60) armsrace.step(1); return { food: f.kind, floated: sc.fx.filter((q) => q.kind === 'text').map((q) => q.text), counterGained: +(s.growth - g0).toFixed(2), frames: tries }; });
  console.log('meal', JSON.stringify(meal)); console.log('errors', errs); await b.close();
})();
