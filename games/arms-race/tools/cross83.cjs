/**
 * Round 83 (R82a): the DNA counter where the round 82 critic saw it fail, at the third crossing and a later one over 1,000 DNA, the SAME save in
 * both builds.
 *   node tools/cross83.cjs record <saves.json> [dist]        plays a fresh line with the game's own bot (as tools/walk.cjs), straight to the
 *                                                            crossings; keeps the last save taken before the 3rd crossing, and before the first
 *                                                            later crossing with 1,000 DNA or more (a save every 10 s of play, so at most 10 s
 *                                                            before the crossing)
 *   node tools/cross83.cjs shoot <saves.json> <out> <prefix> [dist] [w h]   loads each save into that build, plays 1 s with no input, and shoots
 *                                                            the whole screen and the DNA box, only with no card (#moment) or editor up
 * Muted, hidden, one browser.
 */
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), [, , MODE, SAVES] = process.argv;
const exe = 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe';
const open = async (b, dist, w, h) => { const p = await b.newPage({ viewport: { width: w, height: h } }); p.bad = 0; p.on('pageerror', (e) => { p.bad++; console.log('ERROR', e.message); }); await p.goto(pathToFileURL(path.join(dist, 'index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready'); await p.waitForTimeout(1500); return p; };
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: exe, args: ['--mute-audio'] });
  if (MODE === 'record') {
    const dist = process.argv[4] || path.join(G, 'dist'), p = await open(b, dist, 1280, 800), ev = (f, a) => p.evaluate(f, a), t0 = Date.now();
    await ev(() => { armsrace.begin('arrow', 'normal', -1); armsrace.set.cards = false; }); let last = null, crossings = 0; const keep = [];
    while (keep.length < 2 && Date.now() - t0 < 14 * 60e3 && crossings < 12) {
      const st = await ev(() => { const s = armsrace.sim; return { mode: armsrace.mode, fork: !!s.fork, tier: s.tier, dna: Math.floor(s.dna) }; });
      if (st.mode === 'play' && !st.fork) { last = await ev(() => ({ save: armsrace.sim.save(), tier: armsrace.sim.tier, dna: Math.floor(armsrace.sim.dna), sea: armsrace.sim.T.title })); await ev(() => { const q = armsrace.sim; for (let i = 0; i < 20 && armsrace.mode === 'play' && !q.fork; i++) armsrace.step(30, true, true); }); continue; }
      if (st.mode === 'play' && st.fork) { if (st.tier + 1 === crossings) { await p.waitForTimeout(300); continue; } crossings = st.tier + 1; /* numbered by the sea being left, once */ console.log('crossing', crossings, 'out of', last && last.sea, 'dna then', last && last.dna, 'at the crossing', st.dna); if (last && (crossings === 3 || (crossings > 3 && last.dna >= 1000 && keep.length === 1 && !keep.some((k) => k.crossing === crossings)))) keep.push({ crossing: crossings, ...last }); await p.waitForFunction(() => armsrace.mode !== 'play' || !armsrace.sim.fork, null, { timeout: 20000 }).catch(() => {}); continue; }
      if (st.mode === 'fork') { await ev(() => { const w = [...document.querySelectorAll('.way')]; w[Math.floor(Math.random() * w.length)].click(); }); await p.waitForTimeout(400); continue; }
      if (st.mode === 'film') { await ev(() => document.getElementById('film').dispatchEvent(new PointerEvent('pointerdown'))); await p.waitForTimeout(300); continue; }
      if (st.mode === 'age') { await ev(() => document.getElementById('ag-go').click()); await p.waitForTimeout(300); continue; }
      await ev(() => { if (armsrace.mode !== 'play') armsrace.show('play'); }); await p.waitForTimeout(150);
    }
    fs.writeFileSync(SAVES, JSON.stringify(keep)); console.log('kept', keep.map((k) => `crossing ${k.crossing}: ${k.sea}, ${k.dna} DNA`).join('; '), 'errors', p.bad, 'minutes', ((Date.now() - t0) / 60e3).toFixed(1));
  } else {
    const OUT = process.argv[4], PRE = process.argv[5], dist = process.argv[6] && process.argv[6] !== '-' ? process.argv[6] : path.join(G, 'dist'), W = +(process.argv[7] || 1280), H = +(process.argv[8] || 800); fs.mkdirSync(OUT, { recursive: true });
    const saves = JSON.parse(fs.readFileSync(SAVES, 'utf8')), out = [];
    for (const k of saves) { const p = await open(b, dist, W, H), ev = (f, a) => p.evaluate(f, a);
      await ev(async (sv) => { armsrace.begin('arrow', 'normal', -1); armsrace.set.cards = false; document.getElementById('era').style.display = 'none'; await armsrace.load(sv); if (armsrace.mode !== 'play') armsrace.show('play'); }, k.save);
      let st; for (let t = 0; t < 40; t++) { await ev(() => armsrace.step(60, false)); await p.waitForTimeout(150); await ev(() => armsrace.quiet()); st = await ev(() => { const mo = document.getElementById('moment'), ed = document.getElementById('editor') || document.querySelector('#build, .editor'); return { mode: armsrace.mode, card: !!mo && !mo.hidden, dna: Math.floor(armsrace.sim.dna), line: document.getElementById('h-next')?.textContent ?? null, sea: armsrace.sim.T.title }; }); if (st.mode === 'play' && !st.card) break; if (st.mode !== 'play') await ev(() => armsrace.show('play')); }
      const shot = `${PRE}-${W}-crossing${k.crossing}.jpg`, box = `${PRE}-${W}-crossing${k.crossing}-box.jpg`; await p.screenshot({ path: path.join(OUT, shot), type: 'jpeg', quality: 88 });
      const r = await ev(() => { const a = document.getElementById('h-dna').closest('div').parentElement.parentElement.getBoundingClientRect(); return { x: a.left, y: a.top, w: a.width, h: a.height }; }); const x = Math.max(0, r.x - 12), y = Math.max(0, r.y - 12);
      await p.screenshot({ path: path.join(OUT, box), type: 'jpeg', quality: 92, clip: { x, y, width: Math.min(W - x, r.w + 24), height: Math.min(H - y, r.h + 24) } });
      out.push({ crossing: k.crossing, savedDna: k.dna, ...st, shot, box }); console.log(PRE, 'crossing', k.crossing, st.sea, 'dna', st.dna, 'line', JSON.stringify(st.line), 'mode', st.mode, 'card', st.card, 'errors', p.bad); await p.close(); }
    fs.writeFileSync(path.join(OUT, `${PRE}-${W}-cross83.json`), JSON.stringify(out, null, 1));
  }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
