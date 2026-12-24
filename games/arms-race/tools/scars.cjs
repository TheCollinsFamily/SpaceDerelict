/** Photograph a real mouth hit and the same swimmer returning after healing. */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(G, 'notes', 'screens'), PRE = process.argv[3] || 'scars', DIST = process.argv[4] || path.join(G, 'dist/index.html'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.5 }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); }); await p.goto(pathToFileURL(DIST).href + '?mute&noblur'); await p.waitForSelector('body.ready');
  await p.evaluate(() => { armsrace.begin('radio', 'normal'); armsrace.set.cards = false; const s = armsrace.sim; s.tier = 4; s.sites[4] = 0; const g = armsrace.clone(s.me.g); delete g.first; g.len = 1; g.girth = [1, 1, 1, 1, 1]; g.parts = [['grasp', 1, 0, 2], ['eye', 0.84, -1, 2], ['spine', 0.62, -1, 2], ['spine', 0.48, -1, 2], ['spine', 0.34, -1, 2], ['flaps', 0.5, 1, 2], ['tail', 0, 0, 2]].map(([k, at, side, size]) => ({ k, s: at, side, size, rot: 0 })); g.parts.forEach((q) => s.parts.add(q.k)); s.me = s.body(g, 0, 0, s.size()); return armsrace.art(['olenoides', 'anomalocaris']); });
  await p.waitForTimeout(3600); await p.mouse.move(860, 450);
  await p.evaluate(() => {
    const s = armsrace.sim;
    s.step = () => {}; s.zoomLeft = 1; s.food = []; s.npcs = []; s.brood = [];
    s.me = s.body(s.me.g, 0, 0, 220);
    const n = s.spawn('olenoides', 140, 15);
    n.a = Math.PI; n.len = 230; n.roll = -1; n.hp = n.max = 50; s.lay(n);
    s.mouths(s.me, 1 / 60);
    if (!n.scars) throw Error('mouth missed');
    s.me.hurt = 0; s.evs = [];
    const hunter = s.spawn('anomalocaris', 1800, -70);
    s.hurt(s.me, 1, hunter.b.name, -95, -25, false, hunter);
    if (!s.me.scars) throw Error('no player wound');
    s.me.hurt = n.hurt = 0; n.x = 285; n.y = -50; s.lay(n);
    armsrace.scene.snap(s);
    document.querySelectorAll('.go').forEach(e => e.classList.remove('go'));
    document.getElementById('toasts').innerHTML = '';
  });
  for (const stage of ['fresh', 'return']) {
    if (stage === 'return') await p.evaluate(() => {
      const s = armsrace.sim;
      s.time += 8; s.me.hp = s.me.st.hp; s.npcs[0].seen = 0;
    });
    await p.waitForTimeout(450);
    await p.screenshot({ path: path.join(OUT, PRE + '-' + stage + '.jpg'), type: 'jpeg', quality: 92 });
  }
  // Bring the real attacker back beside an unmarked animal of its species.
  for (const stage of ['hunter', 'reversal']) {
    await p.evaluate(stage => {
      const s = armsrace.sim, hunter = s.npcs[1];
      if (stage === 'hunter') {
        s.npcs[0].x = 1800;
        s.tier = 5; s.sites[5] = 0; s.growth = 0;
        const twin = s.spawn('anomalocaris', 395, 90);
        for (const n of [hunter, twin]) { n.len = 120; n.a = Math.PI; n.roll = -1; n.hp = n.max = 50; s.lay(n); }
      } else {
        s.growth = s.need; hunter.a = 0; hunter.roll = 1; hunter.state = 'flee';
      }
      s.me.len = s.size(); s.me.spine = s.body(s.me.g, 0, 0, s.size()).spine;
      hunter.x = 235; s.lay(hunter); s.time += 1;
      if (s.outgrown(hunter) !== (stage === 'reversal')) throw Error('wrong size relationship');
    }, stage);
    await p.waitForTimeout(1300);
    await p.screenshot({ path: path.join(OUT, PRE + '-' + stage + '.jpg'), type: 'jpeg', quality: 92 });
  }
  // The wounded trilobite crosses the hunter's path. Keep the twin unmarked.
  await p.evaluate(() => {
    const s = armsrace.sim, [prey, hunter] = s.npcs;
    s.growth = 0; s.me = Object.assign(s.body(s.me.g, 0, 0, s.size()), { attackers: s.me.attackers });
    hunter.a = Math.PI; hunter.roll = -1; hunter.state = 'hunt';
    prey.x = 295; prey.y = 12; prey.len = 145;
    s.lay(prey); s.lay(hunter); s.time += 4;
  });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: path.join(OUT, PRE + '-crossing.jpg'), type: 'jpeg', quality: 92 });
  // Another wounded swimmer returns at the same instant. Simulate time in
  // small steps so no frame is mistaken for two seconds out of view.
  await p.evaluate(() => {
    const s = armsrace.sim, prey = s.npcs[0];
    const late = s.spawn('olenoides', -250, 66);
    late.len = 145; late.hp = late.max; late.scars = prey.scars.map(c => ({ ...c }));
    s.lay(late); s.time += 4;
  });
  await p.waitForTimeout(500);
  for (let i = 0; i < 16; i++) await p.evaluate(() => new Promise(resolve => {
    armsrace.sim.time += 0.2;
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  }));
  await p.screenshot({ path: path.join(OUT, PRE + '-late.jpg'), type: 'jpeg', quality: 92 });
  await b.close(); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });
