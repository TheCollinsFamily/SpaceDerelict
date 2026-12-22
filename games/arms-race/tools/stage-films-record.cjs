// node rec42.cjs <dist folder> <out folder> <scene: stalk|digest|divide> [seconds=25] [w=3440] [h=1440]
// Records the cell stage frame by frame on a virtual clock (30 fps, every frame), so a clip plays at true speed whatever the machine is doing.
// The same seed and the same set-up in every build, so old and new start from the same sea.
const esbuild = require('C:/Users/Merry/dev/space-derelict/games/arms-race/node_modules/esbuild'); const KIDBOT = esbuild.buildSync({ stdin: { contents: require('fs').readFileSync('C:/Users/Merry/AppData/Local/Temp/claude/s/895941042520/scratchpad/kidfilm.ts', 'utf8'), resolveDir: 'C:/Users/Merry/dev/space-derelict/games/arms-race', loader: 'ts' }, bundle: true, format: 'iife', write: false, logLevel: 'error' }).outputFiles[0].text.replace(/\bd\.view\[/g, '(d.view || [373, 210])[');
const { chromium } = require('C:/Users/Merry/dev/space-derelict/games/arms-race/node_modules/playwright'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const [DIST, OUT, SCENE] = process.argv.slice(2), SECS = +(process.argv[5] || 25), W = +(process.argv[6] || 3440), H = +(process.argv[7] || 1440);
const SP = 'C:/Users/Merry/AppData/Local/Temp/claude/s/895941042520/scratchpad/';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const INIT = `(() => {
  let s = 7; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  window.__seed = (n) => { s = n; };
  const rn = performance.now.bind(performance), rr = window.requestAnimationFrame.bind(window);
  let manual = false, vt = 0, q = [];
  performance.now = () => manual ? vt : rn();
  window.requestAnimationFrame = (cb) => manual ? (q.push(cb), q.length) : rr((t) => cb(manual ? vt : t));
  window.__manual = () => { vt = rn(); manual = true; };
  window.__step = (ms) => { vt += ms; const run = q; q = []; for (const cb of run) { try { cb(vt); } catch (e) { console.error(e); } } };
  try { speechSynthesis.speak = () => {}; } catch (e) {}
})();`;
(async () => {
  while (fs.existsSync(SP + 'tablet-emu.flag')) await wait(10000);
  fs.writeFileSync(SP + 'browser-busy.flag', 'recpromo ' + SCENE);
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  try {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }); await ctx.addInitScript(() => { window.MudpuppyTablet = { kidAge: () => 7, kidName: () => 'Test', gore: () => false, playedMinute() {} }; }); await ctx.addInitScript(INIT);
    const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
    await p.goto(pathToFileURL(path.join(DIST, 'index.html')).href + '?mute&noblur'); await p.waitForFunction(() => window.armsrace && document.body.classList.contains('ready'), null, { timeout: 90000 }); await wait(2500);
    await p.evaluate(() => { window.__seed(7); armsrace.deepAt(1, 'vent', false) /* false: no autopilot (it skips the division and the cards) */; }); await p.waitForFunction(() => armsrace.deep && armsrace.deep.stage === 1, null, { timeout: 30000 }); await p.waitForFunction(() => armsrace.dview, null, { timeout: 30000 }); await p.evaluate(() => { armsrace.dview.constructor.prototype.hud = function () {}; });
    await wait(1200); for (const x of await p.$$('button')) if ((await x.isVisible()) && /go on/i.test(await x.innerText())) { await x.click(); break; }
    await wait(800);
    await p.evaluate(() => window.__manual());
    for (let i = 0; i < 20; i++) await p.evaluate(() => window.__step(1000 / 30));
    const setup = await p.evaluate((scene) => {
      const d = armsrace.deep, me = d.me, like = (k) => d.things.find((t) => t.k === k);
      let n = 900000; const put = (k, x, y, r) => { const m = like(k); if (!m) return false; const t = JSON.parse(JSON.stringify(m)); Object.assign(t, { id: n++, x, y, vx: 0, vy: 0 }); if (r) t.r = r; d.things.push(t); return true; };
      const ahead = Math.atan2(me.vy || 0.001, me.vx || 1);
      me.hp = me.max;
      if (scene === 'stalk') {
        d.div = 1; const base = d.base ?? 22; me.r = base;
        const giant = like('didi'); d.things = d.things.filter((t) => t.k !== 'didi' && !(t.k === 'amoeba' && t.r > 30));
        const r = d.base ? d.base * 1.7 : 30; const g = JSON.parse(JSON.stringify(giant || { k: 'didi', hp: 6, t: 0, got: 0, stuck: false, c: 0 }));
        Object.assign(g, { id: 950000, k: 'didi', x: me.x + 980, y: me.y + 120, vx: 0, vy: 0, a: Math.PI, r }); g.hp = Math.max(g.hp || 6, 6); d.things.push(g);
        return 'giant r ' + r.toFixed(1) + ' me r ' + me.r.toFixed(1);
      }
      if (scene === 'bite') {
        d.div = 1; if (d.base) me.r = d.base; me.max = me.hp = 14;
        const giant = like('didi'); d.things = d.things.filter((t) => t.k !== 'didi' && !(t.k === 'amoeba' && t.r > 30));
        const r = d.base ? d.base * 1.7 : 30; const g = JSON.parse(JSON.stringify(giant || { k: 'didi', hp: 6, t: 0, got: 0, stuck: false, c: 0 }));
        Object.assign(g, { id: 950001, k: 'didi', x: me.x + Math.cos(ahead) * (me.r + r + 90), y: me.y + Math.sin(ahead) * (me.r + r + 90), vx: 0, vy: 0, a: ahead + Math.PI, r }); g.hp = Math.max(g.hp || 6, 6); if ('loom' in g || d.base) g.loom = true; d.things.push(g);
        return 'giant r ' + r.toFixed(1) + ' in front';
      }
      if (scene === 'lookc' || scene === 'lookw') {
        d.div = 1; if (d.base) me.r = d.base; const part = scene === 'lookc' ? 'cilia' : 'whip'; d.ulv[part] = 1; d.ulv.eyespot = 1; d.apply([part, 'eyespot']);
        const giant = like('didi'); d.things = d.things.filter((t) => t.k !== 'didi' && !(t.k === 'amoeba' && t.r > 30));
        const r = d.base ? d.base * 1.7 : 30; const g = JSON.parse(JSON.stringify(giant || { k: 'didi', hp: 6, t: 0, got: 0, stuck: false, c: 0 }));
        Object.assign(g, { id: 950002, k: 'didi', x: me.x + 330, y: me.y - 60, vx: 0, vy: 0, a: Math.PI, r }); g.hp = Math.max(g.hp || 6, 6); d.things.push(g);
        const am = like('amoeba'); if (am) { const q = JSON.parse(JSON.stringify(am)); Object.assign(q, { id: 950003, x: me.x - 250, y: me.y + 130, vx: 0, vy: 0, r: me.r * 1.6 }); d.things.push(q); }
        return part + ' + eyespot, giant ahead, big amoeba behind';
      }
      if (scene.startsWith('part:')) {
        const parts = scene.slice(5).split(',').filter(Boolean); d.div = 1; if (d.base) me.r = d.base; me.max = me.hp = 8; for (const k of parts) d.ulv[k] = 1; d.cells = Math.max(d.cells, Math.ceil(parts.length / 2)); d.apply(parts);
        d.things = d.things.filter((t) => t.k !== 'didi' && !(t.k === 'amoeba' && t.r > 30));
        let ok = 0; for (let i = 0; i < 12; i++) { const a = ahead + i * 0.52, q = 150 + (i % 4) * 70; ok += put(['alga', 'prey', 'bact', 'foram'][i % 4], me.x + Math.cos(a) * q, me.y + Math.sin(a) * q) ? 1 : 0; }
        const giant = like('didi') || null; const r = d.base ? d.base * 1.7 : 30; const g = JSON.parse(JSON.stringify(giant || { k: 'didi', hp: 6, t: 0, got: 0, stuck: false, c: 0 })); Object.assign(g, { id: 950004, k: 'didi', x: me.x + 420, y: me.y - 90, vx: 0, vy: 0, a: Math.PI, r }); g.hp = Math.max(g.hp || 6, 6); d.things.push(g);
        return 'parts ' + [...d.has].join('+') + ', food ' + ok + ', giant at 430';
      }
      if (scene === 'veil') {
        d.div = 1; if (d.base) me.r = d.base; d.ulv.veil = 1; d.apply(['veil']); d.things = d.things.filter((t) => t.k !== 'didi' && !(t.k === 'amoeba' && t.r > 30) && !(t.k === 'prey' && t.r > me.r)); const big = me.r * 2.1, aim = Math.atan2(-0.3, 0.95) /* where the recorder's still pointer steers */; put('prey', me.x + Math.cos(aim) * (me.r + big + 60), me.y + Math.sin(aim) * (me.r + big + 60), big); const q = d.things[d.things.length - 1]; q.a = aim + Math.PI / 2; q.vx = q.vy = 0;
        return 'big Paramecium r ' + big.toFixed(1) + ' ahead';
      }
      if (scene === 'shellgulp') {
        d.div = 0; if (d.base) me.r = d.base; d.ulv.shell = 1; d.apply(['shell']); me.vx = me.vy = 0; d.things = d.things.filter((t) => t.k !== 'didi' || t.r < 20); let ok = 0;
        for (let i = 0; i < 6; i++) { const a = me.a + Math.PI * (0.55 + 0.18 * i) * (i % 2 ? 1 : -1), q = me.r + 10; ok += put('alga', me.x + Math.cos(a) * q, me.y + Math.sin(a) * q) ? 1 : 0; d.things[d.things.length - 1].vx = 0; }
        return 'shell, food round the back ' + ok;
      }
      if (scene === 'rest' || scene === 'water' || scene === 'eat' || scene === 'events') {
        d.div = 1; if (d.base) me.r = d.base; me.vx = me.vy = 0; me.a = 0; d.things = d.things.filter((t) => !(t.k === 'didi' && t.r > 20) && !(t.k === 'amoeba' && t.r > 30) && Math.hypot(t.x - me.x, t.y - me.y) > 260);
        if (scene === 'eat') { d.things = d.things.filter((t) => !(t.k === 'didi' && t.r > 20) && !(t.k === 'amoeba' && t.r > 30)); }
        if (scene === 'eat') { let ok = 0; for (let i = 0; i < 7; i++) ok += put(['alga', 'bact', 'prey', 'alga', 'bact', 'alga', 'prey'][i], me.x + 110 + i * 85, me.y + ((i % 3) - 1) * 14) ? 1 : 0; for (const t of d.things.slice(-7)) { t.vx = t.vy = 0; } return 'food in a line ' + ok; }
        if (scene === 'events') { const ate = (d.next && d.next('prey')) || null; return 'events; prey gene in ' + (ate ? ate.left : '?'); }
        return scene;
      }
      if (scene === 'death') {
        d.div = 1; if (d.base) me.r = d.base; me.max = 6; me.hp = 1; d.things = d.things.filter((t) => t.k !== 'didi' && !(t.k === 'amoeba' && t.r > 30));
        return 'last life';
      }
      if (scene === 'split') {
        d.div = 1; if (d.base) me.r = d.base; me.got = d.need * 0.93; d.things = d.things.filter((t) => t.k !== 'didi' || t.r < 20);
        let ok = 0; for (let i = 0; i < 8; i++) { const a = ahead + (i - 3.5) * 0.3, q = 70 + i * 22; ok += put('alga', me.x + Math.cos(a) * q, me.y + Math.sin(a) * q) ? 1 : 0; }
        return 'got ' + me.got.toFixed(1) + ' of ' + d.need.toFixed(1) + ', food ' + ok;
      }
      if (scene === 'digest') {
        d.div = 0; let ok = 0;
        for (let i = 0; i < 7; i++) { const a = ahead + (i - 3) * 0.35, q = 110 + i * 28; ok += put(i % 3 === 2 ? 'prey' : 'alga', me.x + Math.cos(a) * q, me.y + Math.sin(a) * q) ? 1 : 0; }
        d.things = d.things.filter((t) => t.k !== 'didi' || t.r < 20);
        return 'food placed ' + ok;
      }
      if (scene === 'divide') {
        d.div = 1; if (d.base) me.r = d.base; me.got = d.need * 0.9;
        let ok = 0; for (let i = 0; i < 6; i++) { const a = ahead + (i - 2.5) * 0.4, q = 120 + i * 30; ok += put('alga', me.x + Math.cos(a) * q, me.y + Math.sin(a) * q) ? 1 : 0; }
        d.things = d.things.filter((t) => t.k !== 'didi' || t.r < 20);
        return 'got ' + me.got.toFixed(1) + ' of ' + d.need.toFixed(1) + ', food ' + ok;
      }
      if (scene === 'open') {
        armsrace.deepAt(1, 'vent', false); const v = armsrace.dview; if (v.kidHud) v.intro = 2.2; else { v.intro = 4; v.tell('1,800 million years ago: a true cell, a nucleus and a mitochondrion inside.', 6); }
        return 'open: new go, intro ' + v.intro;
      }
      if (scene === 'push') {
        d.calm = 1e9; d.div = 1; if (d.base) me.r = d.base; d.things = d.things.filter((t) => t.k !== 'didi' && t.k !== 'amoeba' && !(t.k === 'prey'));
        const like = { id: 960001, k: 'prey', x: me.x + Math.cos(ahead) * 200, y: me.y + Math.sin(ahead) * 200, vx: 0, vy: 0, a: ahead, r: (d.base ?? 22) * 2.2, hp: 4, t: 0, got: 0, stuck: false, c: 0 };
        d.things.push(like); window.__push = { ahead }; { const V = armsrace.dview.constructor; V.down = true; V.touched = true; } return 'push: a Paramecium r ' + like.r.toFixed(1) + ' end on, 200 ahead';
      }
      if (scene === 'strand') {
        d.div = 2; if (d.base) me.r = d.base; d.calm = 1e9; for (const k of ['shell', 'whip']) { if (!d.unlocked.includes(k)) d.unlocked.push(k); } d.has.add('shell'); d.has.add('whip'); d.cells = 3; d.things = d.things.filter((t) => !(t.k === 'didi' && t.r > 20) && !(t.k === 'amoeba' && t.r > 30));
        { const V = armsrace.dview.constructor; V.down = true; V.touched = true; } return 'strand: has ' + [...d.has].join(',') + ' cells ' + d.cells;
      }
      if (scene === 'wall') {
        d.div = 1; if (d.base) me.r = d.base; d.calm = 1e9; for (const k of ['shell', 'cilia']) { if (!d.unlocked.includes(k)) d.unlocked.push(k); } d.apply(['shell', 'cilia']); if (!d.has.has('shell')) { d.has.add('shell'); d.has.add('cilia'); } me.got = d.need * 0.7; d.things = d.things.filter((t) => !(t.k === 'didi' && t.r > 20) && !(t.k === 'amoeba' && t.r > 30));
        { const V = armsrace.dview.constructor; V.down = true; V.touched = true; } return 'wall: has ' + [...d.has].join(',') + ' cells ' + d.cells;
      }
      if (scene === 'copy') {
        d.div = 1; if (d.base) me.r = d.base; me.got = d.need * 0.52; d.calm = 1e9; d.things = d.things.filter((t) => !(t.k === 'didi' && t.r > 20) && !(t.k === 'amoeba' && t.r > 30));
        { const V = armsrace.dview.constructor; V.down = true; V.touched = true; } return 'copy: got ' + me.got.toFixed(1) + ' of ' + d.need.toFixed(1);
      }
      return 'no scene';
    }, SCENE);
    console.log(SCENE, setup);
    await p.mouse.move(W / 2, H / 2); /* a still pointer in the middle steers nothing */
    if (SCENE === 'veil') await p.evaluate(() => { const d = armsrace.deep, o = d.step; d.step = function (dt, inp) { return o.call(this, dt, this.me.clamp ? { dx: 0, dy: 0, dash: false } : inp); }; }); /* a kid holding still while the veil works */
    if (SCENE === 'open') await p.mouse.move(W / 2, H / 2);
    if (SCENE.startsWith('part:')) { await p.addScriptTag({ content: KIDBOT }); await p.evaluate(() => window.__kid.install()); }
    const frames = Math.round(SECS * 30), log = [];
    const t0 = Date.now();
    for (let i = 0; i < frames; i++) {
      if (SCENE === 'bite' && [75, 285, 495, 645].includes(i)) await p.evaluate((i) => { const d = armsrace.deep, me = d.me; let g = d.things.find((t) => t.id === 950001); if (!g) return; const side = [0.9, -1.4, 2.6, -0.4][[75, 285, 495, 645].indexOf(i)] + me.a, q = me.r + g.r * 1.05; g.x = me.x + Math.cos(side) * q; g.y = me.y + Math.sin(side) * q; g.a = side + Math.PI; g.vx = g.vy = 0; d.harm(1, g.x, g.y, true); }, i);
      if (i % 15 === 0) await p.evaluate(() => { const ui = document.getElementById('deep-ui'); if (ui && !ui.hidden) { const bt = ui.querySelector('#dg-on') || ui.querySelector('button.main') || ui.querySelector('button'); if (bt && bt.offsetParent) bt.click(); } });
      if (((SCENE === 'rest' && i >= 195) && i % 5 === 0) || SCENE === 'water') await p.evaluate(() => { const d = armsrace.deep; d.things = d.things.filter((t) => !(t.k === 'didi' && t.r > 20) && !(t.k === 'amoeba' && t.r > 30) && t.k !== 'rival'); });
      if (SCENE === 'rest') { const P = { 90: [W / 2 + 220, H / 2], 118: [W / 2 - 220, H / 2 + 10], 150: [W / 2, H / 2 - 200], 178: [W / 2, H / 2] }[i]; if (P) await p.mouse.move(P[0], P[1]); if (i === 205) await p.evaluate(() => { const d = armsrace.deep, me = d.me, like = d.things.find((t) => t.k === 'prey'); if (!like) return; const t = JSON.parse(JSON.stringify(like)); Object.assign(t, { id: 960001, x: me.x - me.r * 3.6, y: me.y + me.r * 0.3, r: me.r * 1.9, vx: 160, vy: 0, a: 0 }); d.things.push(t); }); }
      if (SCENE === 'eat' && i === 0) await p.mouse.move(W / 2 + 120, H / 2);
      if (SCENE === 'open' && i === 30) { await p.addScriptTag({ content: KIDBOT }); await p.evaluate(() => { window.__kid.install(); const V = armsrace.dview.constructor; V.down = true; V.touched = true; }); }
      if (SCENE === 'push') { if (i === 135) await p.evaluate(() => { const d = armsrace.deep, me = d.me, t = d.things.find((q) => q.id === 960001); if (!t) return; t.a = Math.atan2(me.y - t.y, me.x - t.x) + Math.PI / 2; t.vx = t.vy = 0; const a = Math.atan2(t.y - me.y, t.x - me.x); me.x = t.x - Math.cos(a) * 200; me.y = t.y - Math.sin(a) * 200; }); if (i % 3 === 0) { const q = await p.evaluate(() => { const d = armsrace.deep, v = armsrace.dview, t = d.things.find((x) => x.id === 960001); if (!t) return null; return { x: innerWidth / 2 + (t.x - v.cam.x) * v.z, y: innerHeight / 2 + (t.y - v.cam.y) * v.z }; }); if (q) await p.mouse.move(q.x, q.y); } }
      if (SCENE === 'copy' && i >= 25 && i <= 70 && i % 5 === 0) await p.evaluate(() => { const d = armsrace.deep, me = d.me; if (d.copy) return; const m = d.things.find((t) => t.k === 'bact') || d.things.find((t) => t.k === 'blue'); if (!m) return; const t = JSON.parse(JSON.stringify(m)); Object.assign(t, { id: 970000 + Math.round(d.time * 30), x: me.x + Math.cos(me.a) * me.r * 0.6, y: me.y + Math.sin(me.a) * me.r * 0.6, vx: 0, vy: 0 }); delete t.lure; d.things.push(t); });
      if (SCENE === 'strand' && i % 10 === 0) await p.mouse.move(W / 2 + 260 * Math.cos(i / 45), H / 2 + 200 * Math.sin(i / 45));
      if (SCENE === 'wall' && i === 20) await p.evaluate(() => { const d = armsrace.deep; d.feed(d.need, false); });
      if (SCENE === 'wall' && i >= 84 && i % 6 === 0) await p.evaluate(() => { const k = document.getElementById('kask'); if (k) { const b = [...k.querySelectorAll('button')].pop(); if (b) b.click(); } });
      if (SCENE === 'wall' && i === 160) await p.evaluate(() => { const d = armsrace.deep; d.cells = 3; });
      if (SCENE === 'copy' && i === 175) await p.evaluate(() => { const d = armsrace.deep; d.feed(d.need, false); });
      if (SCENE === 'split' && i === 20) await p.evaluate(() => { const d = armsrace.deep; d.feed(d.need, false); });
      if (SCENE === 'water' && i === 0) await p.mouse.move(W / 2 + 70, H / 2 - 25);
      if (SCENE === 'events') { if (i === 30) await p.evaluate(() => { const d = armsrace.deep, n = d.next('prey'); if (!n) return; d.ate.prey = (d.ate.prey ?? 0) + n.left - 1; d.gene('prey'); }); if (i === 90) await p.evaluate(() => { const d = armsrace.deep, me = d.me, like = d.things.find((t) => t.k === 'didi'); const g = JSON.parse(JSON.stringify(like || { k: 'didi', hp: 6, t: 0, got: 0, stuck: false, c: 0 })); Object.assign(g, { id: 960002, k: 'didi', x: me.x + 560, y: me.y - 120, vx: -60, vy: 0, a: Math.PI, r: (d.base || 26) * 1.7, hp: 6 }); d.things.push(g); }); if (i === 195) await p.evaluate(() => { const d = armsrace.deep, me = d.me, g = d.things.find((t) => t.id === 960002); if (!g) return; const a = me.a + 1.2; g.x = me.x + Math.cos(a) * (me.r + g.r * 1.02); g.y = me.y + Math.sin(a) * (me.r + g.r * 1.02); g.a = a + Math.PI; g.vx = g.vy = 0; d.harm(1, g.x, g.y, true); }); }
      if (SCENE === 'veil') await p.evaluate(() => { const d = armsrace.deep, me = d.me; if (me.clamp) return; const t = d.things.find((q) => q.k === 'prey' && q.r > me.r * 1.5 && q.hp > 0); if (!t) return; const a = Math.atan2(t.y - me.y, t.x - me.x); me.vx = Math.cos(a) * 110; me.vy = Math.sin(a) * 110; me.a = a; });
      if (SCENE === 'death' && i === 45) await p.evaluate(() => { const d = armsrace.deep, me = d.me, like = d.things.find((t) => t.k === 'didi'); const a = me.a; const g = JSON.parse(JSON.stringify(like || { k: 'didi', hp: 6, t: 0, got: 0, stuck: false, c: 0 })); Object.assign(g, { id: 950009, k: 'didi', x: me.x + Math.cos(a) * (me.r + 40), y: me.y + Math.sin(a) * (me.r + 40), vx: 0, vy: 0, a: a + Math.PI, r: (d.base || 22) * 1.7 }); d.things.push(g); d.harm(1, g.x, g.y, true); });
      await p.evaluate(() => window.__step(1000 / 30));
      await p.screenshot({ path: path.join(OUT, String(i).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 88 });
      if (i % (process.env.LOGEVERY ? 6 : 30) === 0) log.push(await p.evaluate(() => { const d = armsrace.deep; if (!d) return 'no deep'; const me = d.me; const g = d.things.filter((t) => t.k === 'didi' && t.r > 20).map((t) => Math.round(Math.hypot(t.x - me.x, t.y - me.y))); return `t ${d.time.toFixed(1)} div ${d.div} r ${me.r.toFixed(1)} hp ${me.hp.toFixed(1)} got ${(me.got ?? 0).toFixed(1)}/${(d.need ?? 0).toFixed(1)} meals ${(d.meals || []).length} clamp ${me.clamp || 0} big ${d.things.filter((t) => t.k === 'prey' && t.r > me.r * 1.3).map((t) => Math.round(Math.hypot(t.x - me.x, t.y - me.y) - t.r - me.r) + '/' + t.r.toFixed(0)).join(',')} veil ${d.has.has('veil')} gulp ${d.gulp} big hunters at ${g.join(',')}`; }));
    }
    fs.writeFileSync(path.join(OUT, 'log.txt'), log.join('\n'));
    console.log(log.filter((_, i) => i % 5 === 0).join('\n'));
    console.log('frames', frames, 'in', ((Date.now() - t0) / 1000).toFixed(0), 's');
  } catch (e) { console.log('ERROR', e.stack); }
  finally { await b.close().catch(() => {}); fs.rmSync(SP + 'browser-busy.flag', { force: true }); }
})();
