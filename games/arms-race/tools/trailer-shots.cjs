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
    await p.evaluate(async ([k, tier]) => { const A = armsrace; A.begin('arrow', 'normal', -1); A.set.cards = false; A.show('play'); A.speed(0); const s = A.sim; s.tier = tier; s.sites[tier] = 0; s.called = true; s.growth = s.need * 0.5; s.me.x = 0; s.me.y = 300; s.npcs = []; s.populate(true); s.npcs = s.npcs.filter((n) => !n.b.hunts); s.quiet = 99; s.me.g.parts.push({ k: 'eye', size: 3, s: 0.8, side: -1, rot: 0 }); for (let i = 0; i < 45; i++) A.step(2, true); await A.terror(k); if (k === 'pass') { const kin = A.scene.kin.bind(A.scene); A.scene.kin = (b, ...r) => (b === A.sim.me ? undefined : kin(b, ...r)); } /* Collins (Dec 21 2026): the player's animal, held still in front of the passing giant, twisted in the middle of the shot: leave it out of this one */ }, [k, tier]);
    await film(p, 'h-giant-' + k, (k) => { const A = armsrace, s = A.sim; for (let j = 0; j < 2; j++) { if (k === 'chase' && s.terror) s.me.vx = s.terror.side * s.me.st.speed; s.step(1 / 60, { dx: k === 'chase' && s.terror && s.terror.t < 4 ? s.terror.side : 0, dy: 0, dash: false, shock: false }); s.me.hp = s.me.st.hp; } A.scene.draw(s, 1 / 30); }, k, 13 * FPS); // giants take their time: the editor picks the stretch
    await p.close();
  });
  // Round 31 (Collins, watching the trailer: "no cell stage animations or organs or anything, did we not build those"): the deep past,
  // the body built part by part in the editor, and the sea answering you, filmed from the real game like the rest.
  // CSS animations (the banner) are paused and moved on one frame per captured frame, so they last as long as they do in play.
  const tick = () => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = (a.currentTime ?? 0) + 1000 / 30; });
  for (const [name, stage] of [['i-life', 0], ['i-cell', 1]].filter(([n]) => !ONLY.length || ONLY.includes(n))) jobs.push(async () => {
    const p = await open(); await p.evaluate((stage) => { localStorage.setItem('arms-race.intro', '1'); const A = armsrace; A.deepAt(stage, 'soup'); A.speed(0); for (let i = 0; i < 40; i++) A.deepTick(30); }, stage);
    await film(p, name, () => armsrace.deepTick(2)); await p.close();
  });
  if (!ONLY.length || ONLY.includes('j-editor')) jobs.push(async () => {
    const p = await open();
    await p.evaluate(async () => {
      /* round 50 (Collins: "the building screen shows you building an unrealistic animal; you should build something that could exist"): no longer
       * the bot's design (a striped fish wearing a snail shell and horns) but a plausible Cambrian arthropod on the trilobite-like plan, like Marrella
       * or Sidneyia: mouthparts, a pair of feelers, an eye, gut and heart, legs with gills under it, two small spines. Knobs and empty sockets off. */
      const A = armsrace; A.set.cards = false; A.begin('trilo', 'easy'); const v = A.sim.save(); v.tier = 4; v.dna = 1400; v.gen = 6; delete v.g.first; await A.load(v); A.speed(0); const s = A.sim;
      ['mandible', 'eye', 'feeler', 'spine', 'tail', 'gill', 'heart', 'gut', 'leg'].forEach((k) => s.parts.add(k));
      const PART_GROUP = Object.fromEntries(A.PARTS.map((q) => [q.key, q.group])), E = A.editor; E.begin(s, () => {}); E.morph = 0; E.clean = true; document.getElementById('hud').hidden = true;
      const full = A.clone(A.design()); full.parts = []; delete full.shell; delete full.sides; delete full.cover; full.len = 1.2; full.girth = [0.7, 0.95, 1, 0.9, 0.6];
      for (const [k, size, at, side] of [['mandible', 1, 1, 0], ['gut', 1, 0.5, 0], ['heart', 1, 0.62, 0], ['feeler', 1, 0.97, -1], ['feeler', 1, 0.95, 1], ['eye', 1, 0.86, -1], ['leg', 1, 0.78, 1], ['leg', 1, 0.62, 1], ['leg', 1, 0.46, 1], ['leg', 1, 0.3, 1], ['gill', 1, 0.55, 1], ['spine', 1, 0.5, -1], ['spine', 1, 0.3, -1]]) A.addPart(full, 5, k, size, at, side);
      /* no tail part: the game's tails are a curl, a crescent and an eel's, none of them an arthropod's */
      console.log('editor build: ' + full.parts.map((p) => p.k).join(','));
      // The mouth first (an empty body says it would starve), then the organs, so the card shows what an organ does while the body fills.
      const rank = (p) => (PART_GROUP[p.k] === 'Mouths' ? 0 : ['gill', 'heart', 'gut', 'muscle', 'pouch'].includes(p.k) ? 1 : 2), order = full.parts.slice().sort((x, y) => rank(x) - rank(y));
      // The body starts with the mouth it has (no starving warning on screen); the rest goes on one part at a time.
      // A loaded body has no parts and the bot buys a mouth only for a body that already bites: give it grasping arms at the front.
      const mouth = order.filter((p) => PART_GROUP[p.k] === 'Mouths'); E.g = A.clone(full); E.g.parts = mouth.length ? mouth.slice(0, 1) : [{ k: 'grasp', size: 2, s: 1, side: 0, rot: 0 }]; window.__ed = { order: order.filter((p) => !E.g.parts.includes(p)), i: 0, f: 0 }; E.refresh(); E.draw(1 / 30);
    });
    await film(p, 'j-editor', (tick) => { const E = armsrace.editor, q = window.__ed; if (q.f++ % 9 === 0 && q.i < q.order.length) { const part = q.order[q.i++]; E.g.parts.push(part); E.sel = E.g.parts.length - 1; E.show(part.k, part.size, part.f); E.refresh(); } E.draw(1 / 30); new Function(tick)(); }, '(' + tick.toString() + ')()', 240);
    await p.close();
  });
  if (!ONLY.length || ONLY.includes('k-answer')) jobs.push(async () => {
    const p = await open(); await p.addStyleTag({ content: '#banner { display: block !important; }' }); // the game's own banner is this clip's point
    await p.evaluate(async () => {
      const A = armsrace; A.set.cards = false; A.begin('radio', 'easy'); const v = A.sim.save(); v.tier = 4; v.growth = 60; v.dna = 900; v.gen = 8; delete v.g.first; await A.load(v); A.speed(0);
      const s = A.sim; ['hooks', 'grasp', 'eye', 'spine', 'tail', 'flaps'].forEach((k) => s.parts.add(k)); s.hatch(A.design()); s.me.hp = s.me.st.hp;
      for (let i = 0; i < 40; i++) { A.step(30, true); s.me.hp = s.me.st.hp; }
      A.show('play'); s.owedAnswer = 'shell'; s.shownAnswer = -1; s.hatch(s.me.g); s.me.hp = s.me.st.hp;
    });
    await film(p, 'k-answer', (tick) => { const A = armsrace, s = A.sim; A.step(2, true); s.me.hp = s.me.st.hp; new Function(tick)(); }, '(' + tick.toString() + ')()');
    await p.close();
  });
  // The editor, played by hand: parts dragged from the cards onto a half-built body, a pointer drawn where the mouse is. The page clock is
  // stepped one frame at a time, so the animal moves at its real speed however long a screenshot takes. (Collins, Dec 21 2026: the still
  // with a slow zoom "does not look natural".)
  if (!ONLY.length || ONLY.includes('i-editor')) jobs.push(async () => {
    const p = await open(), name = 'i-editor', dir = path.join(OUT, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    await p.evaluate(() => { const A = armsrace; A.set.cards = false; A.begin('radio', 'easy'); const s = A.sim; s.tier = 5; s.me.g = A.clone(s.me.g); delete s.me.g.first; Object.keys({ hooks: 1, grasp: 1, mandible: 1, eye: 1, lens: 1, feeler: 1, spine: 1, plate: 1, tail: 1, flaps: 1, leg: 1, gill: 1, heart: 1, gut: 1, pigment: 1 }).forEach((k) => s.parts.add(k)); s.dna = 160; s.call(); s.mate.x = s.me.x + 100; s.mate.y = s.me.y; });
    await p.waitForFunction(() => armsrace.mode === 'edit', null, { timeout: 15000 });
    await p.evaluate(() => { const A = armsrace, E = A.editor; E.morph = 0; A.sim.dna = 460; const g = E.g; g.parts = []; g.len = 1.1; g.girth = [0.75, 1, 1.15, 1.2, 1]; for (const [k, n, at, side] of [['mandible', 1, 1, 0], ['tail', 3, 0, 0], ['flaps', 2, 0.5, 1], ['flaps', 1, 0.28, 1], ['leg', 1, 0.75, 1]]) A.addPart(g, 5, k, n, at, side); E.refresh();
      const c = document.createElement('div'); c.id = 'cx-cursor'; c.style.cssText = 'position:fixed;left:0;top:0;width:28px;height:28px;z-index:99999;pointer-events:none;transform:translate(-3px,-2px)';
      c.innerHTML = '<svg viewBox="0 0 24 24" width="28" height="28"><path d="M3 2 L3 19 L7.5 14.8 L10.6 21.5 L13.4 20.3 L10.4 13.8 L16.6 13.8 Z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>';
      document.body.appendChild(c); addEventListener('mousemove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true); });
    await p.waitForTimeout(800); await p.clock.install(); await p.clock.runFor(2500); /* the body has settled before the first frame */ let f = 0, mx = 960, my = 900;
    const frame = async () => { await p.clock.runFor(1000 / FPS); await p.screenshot({ path: path.join(dir, String(f++).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 90 }); };
    const ease = (t) => t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    const glide = async (x, y, n) => { const x0 = mx, y0 = my; for (let i = 1; i <= n; i++) { const k = ease(i / n); mx = x0 + (x - x0) * k; my = y0 + (y - y0) * k; await p.mouse.move(mx, my); await frame(); } };
    const hold = async (n) => { for (let i = 0; i < n; i++) await frame(); };
    const at = (s, side) => p.evaluate(([s, side]) => { const E = armsrace.editor, { cx, cy, L, U } = E.geo(); return { x: cx - L / 2 + s * L, y: cy + side * U * 0.1 }; }, [s, side]);
    const drag = async (k, s, side) => { const r = await p.locator('.card[data-k=' + k + ']').first().boundingBox(), q = await at(s, side); await glide(r.x + r.width / 2, r.y + r.height / 2, 12); await p.mouse.down(); await hold(3); await glide(q.x, q.y, 14); await hold(3); await p.mouse.up(); await hold(6); };
    await p.mouse.move(mx, my); await hold(8);
    await drag('eye', 0.82, -1); await drag('spine', 0.45, -1); await drag('heart', 0.55, 0); await drag('plate', 0.3, -1);
    await glide(1250, 820, 14); await hold(10);
    console.log(name, f, 'frames'); await p.close();
  });
  await Promise.all([0, 1, 2, 3].map(async () => { for (let f; (f = jobs.shift());) await f(); })); await b.close();
})().catch((e) => { console.log(e.message); process.exit(1); });
