/**
 * Round 72 (R65a): three bodies built very differently, each through the real editor (its buttons, its cards, its girth handles and ruler,
 * clicked and dragged with the mouse as a player would), then shown swimming in the sea.
 *   node tools/build.cjs && node tools/shape72.cjs <out folder> <prefix> [dist folder or -] [width height]
 * Writes <prefix>-<body>-<w>.jpg (the whole screen) and <prefix>-<body>-<w>-crop.jpg (the body), and prints what each body is made of.
 */
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(G, 'notes', 'screens'), PRE = process.argv[3] || 'x';
const DIST = process.argv[4] && process.argv[4] !== '-' ? process.argv[4] : path.join(G, 'dist'), VW = +(process.argv[5] || 1600), VH = +(process.argv[6] || 900);
fs.mkdirSync(OUT, { recursive: true });
/** What the player does in the editor, in order. girth: [handle, pixels dragged outward] for the dots in the body. */
const BODIES = [
  { key: 'hunter', name: 'Long spined hunter', start: 'arrow', shape: 'Worm', layers: ['Long spines'], segs: 3, len: 1.0, girth: [[1, -10], [2, -10], [3, -10]], parts: ['spine', 'spine', 'eye', 'tail'] },
  { key: 'grazer', name: 'Wide shelled grazer', start: 'moll', shape: 'Dome', layers: ['Dome', 'Walking legs'], segs: 0, len: 0.85, girth: [[1, 22], [2, 30], [3, 22]], parts: ['eye'] },
  { key: 'swimmer', name: 'Finned swimmer', start: 'chord', shape: 'Torpedo', layers: ['Swimming lobes'], segs: 1, len: 0.6, girth: [[3, 14]], parts: ['tail', 'flaps', 'eye'] },
];
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  let bad = 0;
  for (const B of BODIES) {
    const p = await b.newPage({ viewport: { width: VW, height: VH } }); p.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); });
    await p.addInitScript(() => { localStorage.setItem('arms-race.intro', '1'); localStorage.setItem('arms-race.film.a_garden', '1'); });
    await p.goto(pathToFileURL(path.join(DIST, 'index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready');
    await p.evaluate((B) => { armsrace.begin(B.start, 'normal'); armsrace.set.cards = false; }, B); await p.waitForTimeout(800);
    /* the fifth sea, so every layer is open, with the DNA for all of it and the parts known; then a mate opens the editor, as in play */
    await p.evaluate(async (B) => { const s = armsrace.sim; if (s.run) { s.run.draft = null; s.run.owed = []; } s.tier = 5; s.dna = 900; B.parts.forEach((k) => s.parts.add(k)); await armsrace.skins(); armsrace.show('play'); s.evs.push({ k: 'mate' }); }, B);
    await p.waitForFunction(() => !document.getElementById('editor').hidden, null, { timeout: 8000 }); await p.waitForTimeout(2800);
    const click = async (sel) => { await p.locator(sel).first().click(); await p.waitForTimeout(250); };
    await click(`#ed-shapes button[title="${B.shape}"]`);
    for (const l of B.layers) await click(`#ed-layers button[title="${l}"]`);
    for (let i = 0; i < B.segs; i++) await click('#ed-seg-more');
    for (const k of B.parts) await click(`#ed-parts .card[data-k="${k}"]`);
    /* the ruler, as a player sets it: the slider */ await p.evaluate((v) => { const e = document.getElementById('ed-len'); e.value = String(Math.round(v * 100)); e.dispatchEvent(new Event('input')); }, B.len); await p.waitForTimeout(250);
    /* the dots in the body, dragged up or down with the mouse (outward fattens) */
    for (const [i, d] of B.girth) {
      const at = await p.evaluate((i) => { const cv = document.getElementById('ed-cv'), r = cv.getBoundingClientRect(), W = cv.width, H = cv.height, U = Math.min(W * 0.31, H * 0.56), L = U * (+document.getElementById('ed-len').value / 100), cx = W * 0.515, cy = H * 0.47, x = cx - L / 2 + (0.08 + 0.84 * i / 4) * L; return { x: r.left + x * r.width / W, y: r.top + cy * r.height / H, k: r.height / H }; }, i);
      await p.mouse.move(at.x, at.y); await p.mouse.down(); for (let j = 1; j <= 6; j++) await p.mouse.move(at.x, at.y - d * j / 6); await p.mouse.up(); await p.waitForTimeout(150);
    }
    await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, `${PRE}-${B.key}-${VW}-editor.jpg`), type: 'jpeg', quality: 86 });
    const made = await p.evaluate(() => document.getElementById('ed-plan').textContent + ' | ' + document.getElementById('ed-cap').textContent);
    await click('#ed-go'); await p.waitForTimeout(900);
    /* in the sea: nothing near, swimming slowly right across the middle of the screen */
    const g = await p.evaluate(() => { const s = armsrace.sim; if (s.run) { s.run.draft = null; s.run.owed = []; } s.fork = null; armsrace.show('play'); s.quiet = 99; s.npcs = []; document.querySelectorAll('.go').forEach((e) => e.classList.remove('go')); document.getElementById('toasts').innerHTML = ''; return s.me.g; });
    await p.mouse.move(VW * 0.9, VH * 0.5); await p.waitForTimeout(1600); await p.mouse.move(VW * 0.98, VH * 0.5); await p.waitForTimeout(500);
    const me = await p.evaluate(() => { const s = armsrace.sim, h = document.getElementById('hint'); if (h) h.classList.remove('on'); return { x: s.me.x, y: s.me.y, len: s.me.len }; });
    await p.waitForTimeout(300); const f = path.join(OUT, `${PRE}-${B.key}-${VW}.jpg`); await p.screenshot({ path: f, type: 'jpeg', quality: 88 });
    /* the body close up, cut from that same screen */ const box = await p.evaluate(() => { const s = armsrace.sim, q = armsrace.scene.toScreen(s.me.spine[5].x, s.me.spine[5].y), cv = document.querySelector('canvas'), r = cv.getBoundingClientRect(), k = r.width / cv.width, w = s.me.len * armsrace.scene.z * k * 2.4; return { x: r.left + q.x * k - w / 2, y: r.top + q.y * k - w * 0.3, width: w, height: w * 0.6 }; });
    await p.screenshot({ path: path.join(OUT, `${PRE}-${B.key}-${VW}-crop.jpg`), type: 'jpeg', quality: 92, clip: { x: Math.max(0, box.x), y: Math.max(0, box.y), width: Math.min(box.width, VW), height: Math.min(box.height, VH) } });
    /* and drawn alone, the same body by the same drawBody, as it looks (body) and as its outline (silhouette) */
    const sea = await p.evaluate(() => { const s = armsrace.sim, cv = document.querySelector('canvas'), r = cv.getBoundingClientRect(); return s.me.len * armsrace.scene.z * (r.width / cv.width) / s.me.g.len; });
    if (VW === 1600 || true) for (const kind of ['body', 'sil', 'sil100', 'silsea']) { await p.evaluate(([g, kind, seaLen]) => { const k = document.createElement('canvas'); k.id = 'lone'; k.width = 900; k.height = 460; k.style.cssText = 'position:fixed;left:0;top:0;width:900px;height:460px;z-index:999'; document.body.append(k); armsrace.lone(k, g, kind === 'sil100' ? 100 : kind === 'silsea' ? seaLen : 470); /* silsea: exactly as long as the body was on this screen */ /* sil100: the size a body has in the sea */ const x = k.getContext('2d'); if (kind !== 'body') { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#17252b'; x.fillRect(0, 0, 900, 460); } x.globalCompositeOperation = 'destination-over'; x.fillStyle = kind !== 'body' ? '#e9e1cc' : '#1d3a46'; x.fillRect(0, 0, 900, 460); }, [g, kind, sea]); await p.locator('#lone').screenshot({ path: path.join(OUT, `${PRE}-${B.key}-${kind}${kind === 'silsea' ? '-' + VW : ''}.png`) }); await p.evaluate(() => document.getElementById('lone').remove()); }
    console.log(B.key, VW + 'x' + VH, JSON.stringify({ shape: g.shape, shell: g.shell, sides: g.sides, cover: g.cover, segs: g.segs, len: g.len, girth: g.girth.map((v) => Math.round(v * 100) / 100), parts: g.parts.map((q) => q.k).join(','), made, bodyLen: Math.round(me.len) }));
    await p.close();
  }
  console.log('errors', bad); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
