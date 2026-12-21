/**
 * Frames for the trailer: real frames of the built game at 1920 x 1080, 30 a second, played by the game's own bot.
 * The page's real-time loop is stopped (speed 0) and each frame steps the sim 2 x 1/60 s, so no frame is dropped.
 *   node tools/build.cjs && node tools/trailer-shots.cjs [outDir]
 * Each clip is a folder of numbered jpgs: promo/trailer/frames/<clip>/0000.jpg ... Muted, headless.
 */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(G, 'promo', 'trailer', 'frames');
const ONLY = process.argv.slice(3), SECS = 6.5, FPS = 30, N = Math.round(SECS * FPS);
// [clip, sea, first animal, warm-up steps before the first frame]
const SEAS = [['a-chengjiang', 2, 'radio'], ['b-emu', 4, 'radio'], ['c-burgess', 5, 'moll'], ['d-marble', 6, 'trilo'], ['e-last-sea', 7, 'lobo'], ['f-fezouata', 8, 'mandi'], ['g-ice', 10, 'arrow']];
const PARTS = ['hooks', 'grasp', 'mandible', 'comb', 'eye', 'lens', 'feeler', 'spine', 'plate', 'tail', 'flaps', 'ribbon', 'gill', 'leg', 'cone', 'pigment', 'hairs'];
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const open = async () => { const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('pageerror', (e) => console.log('ERROR', e.message)); await p.goto(pathToFileURL(path.join(G, 'dist/index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready'); await p.addStyleTag({ content: '#era, #banner, #hint, #toasts { display: none !important; }' }); await p.waitForTimeout(600); return p; };
  const film = async (p, name, each, arg, n = N) => {
    const dir = path.join(OUT, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    for (let i = 0; i < n; i++) { await p.evaluate(each, arg); await p.screenshot({ path: path.join(dir, String(i).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 90 }); }
    console.log(name, n, 'frames');
  };
  const jobs = [];
  for (const [name, tier, plan] of SEAS.filter(([n]) => !ONLY.length || ONLY.includes(n))) jobs.push(async () => {
    const p = await open();
    await p.evaluate(async ([tier, plan, PARTS]) => {
      const A = armsrace; A.set.cards = false; A.begin(plan, 'easy'); const v = A.sim.save(); v.tier = tier; v.growth = 60; v.dna = 900; v.gen = 2 + tier * 2; delete v.g.first; await A.load(v); A.speed(0);
      const s = A.sim; PARTS.forEach((k) => s.parts.add(k)); s.hatch(A.design()); s.dna = 40 + tier * 12; s.banked = 20; s.me.hp = s.me.st.hp;
      // Warm up to a busy moment, as the store screenshots do.
      const score = () => { const w = innerWidth / A.scene.z / 2, h = innerHeight / A.scene.z / 2, seen = s.npcs.filter((n) => Math.abs(n.x - s.me.x) < w * 0.9 && Math.abs(n.y - s.me.y) < h * 0.85); return new Set(seen.map((n) => n.b.id)).size * 2 + Math.min(6, seen.length) + (seen.some((n) => n.b.hunts) ? 4 : 0); };
      let best = -1; for (let i = 0; i < 60; i++) { A.step(30, true); s.me.hp = s.me.st.hp; const q = score(); if (q > best) best = q; if (i > 10 && q >= Math.max(14, best * 0.95)) break; }
      for (let i = 0; i < 60; i++) { A.step(2, true); s.me.hp = s.me.st.hp; } // let the camera settle on the scene
    }, [tier, plan, PARTS]);
    await film(p, name, () => { const A = armsrace; A.step(2, true); A.sim.me.hp = A.sim.me.st.hp; });
    await p.close();
  });
  // Giants: the terrors, started the way tools/terrors.cjs starts them.
  for (const [k, tier] of [['chase', 9], ['pass', 5], ['arms', 3]].filter(([k]) => !ONLY.length || ONLY.includes('h-giant-' + k))) jobs.push(async () => {
    const p = await open();
    await p.evaluate(async ([k, tier]) => { const A = armsrace; A.begin('arrow', 'normal', -1); A.set.cards = false; A.show('play'); A.speed(0); const s = A.sim; s.tier = tier; s.sites[tier] = 0; s.called = true; s.growth = s.need * 0.5; s.me.x = 0; s.me.y = 300; s.npcs = []; s.populate(true); s.npcs = s.npcs.filter((n) => !n.b.hunts); s.quiet = 99; s.me.g.parts.push({ k: 'eye', size: 3, s: 0.8, side: -1, rot: 0 }); for (let i = 0; i < 45; i++) A.step(2, true); await A.terror(k); }, [k, tier]);
    await film(p, 'h-giant-' + k, (k) => { const A = armsrace, s = A.sim; for (let j = 0; j < 2; j++) { if (k === 'chase' && s.terror) s.me.vx = s.terror.side * s.me.st.speed; s.step(1 / 60, { dx: k === 'chase' && s.terror && s.terror.t < 4 ? s.terror.side : 0, dy: 0, dash: false, shock: false }); s.me.hp = s.me.st.hp; } A.scene.draw(s, 1 / 30); }, k, 13 * FPS); // giants take their time: the editor picks the stretch
    await p.close();
  });
  await Promise.all([0, 1, 2, 3].map(async () => { for (let f; (f = jobs.shift());) await f(); })); await b.close();
})().catch((e) => { console.log(e.message); process.exit(1); });
