/**
 * Round 81 (R78c, the round 78 critic: "DNA to spend climbs to 8135 ... while parts cost 15 to 35, so spending is no choice at all"): plays a
 * line from a fresh save with the game's own bot (as tools/walk.cjs and tools/chose80.cjs do), through the first three seas. 30 s into each sea
 * (sea time), it shoots the whole screen and the DNA box alone, with what the counter and the line under it say. All the way through it adds
 * up where DNA came in and where it went (each 10 s step: a rise is earned, a fall is spent), per sea. Nothing is forced.
 *   node tools/dna81.cjs <out folder> <prefix> [dist folder or -] [width height]      (muted, hidden, one browser)
 */
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || '.', PRE = process.argv[3] || 'x', DIST = process.argv[4] && process.argv[4] !== '-' ? process.argv[4] : path.join(G, 'dist');
const VW = +(process.argv[5] || 1600), VH = +(process.argv[6] || 900), SEAS = 3, AT = 30;
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  const p = await b.newPage({ viewport: { width: VW, height: VH } }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); });
  await p.goto(pathToFileURL(path.join(DIST, 'index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready'); await p.waitForTimeout(1500);
  const ev = (f, a) => p.evaluate(f, a); await ev(() => { armsrace.begin('arrow', 'normal', -1); armsrace.set.cards = false; document.getElementById('era').style.display = 'none'; });
  const shots = [], flow = {}, t0 = Date.now(), start = {}; let last = null;
  const read = () => ev(() => { const s = armsrace.sim, e = document.getElementById('h-next'); return { mode: armsrace.mode, tier: s.tier, sea: s.T.title, time: s.time, dna: Math.floor(s.dna), banked: Math.floor(s.banked), gen: s.gen, next: e ? e.textContent : null, fork: !!s.fork }; });
  while (shots.length < SEAS && Date.now() - t0 < 12 * 60e3) {
    const st = await read(); if (st.tier >= SEAS) break;
    if (last && st.dna !== last.dna) { const f = (flow[last.tier] ??= { sea: last.sea, earned: 0, spent: 0, hatches: 0 }); if (st.dna > last.dna) f.earned += st.dna - last.dna; else { f.spent += last.dna - st.dna; } if (st.gen > last.gen) f.hatches += st.gen - last.gen; }
    last = st;
    if (st.mode === 'play' && !st.fork) { start[st.tier] ??= st.time;
      if (!shots.some((x) => x.tier === st.tier) && st.time - start[st.tier] >= AT) { await p.waitForTimeout(400); const now = await read(); const n = shots.length + 1, shot = `${PRE}-${VW}-dna-sea${n}.jpg`, box = `${PRE}-${VW}-dna-sea${n}-box.jpg`;
        await p.screenshot({ path: path.join(OUT, shot), type: 'jpeg', quality: 86 }); const r = await ev(() => { const a = document.getElementById('h-dna').closest('div').parentElement.parentElement.getBoundingClientRect(); return { x: a.left, y: a.top, w: a.width, h: a.height }; });
        await p.screenshot({ path: path.join(OUT, box), type: 'jpeg', quality: 92, clip: { x: Math.max(0, r.x - 12), y: Math.max(0, r.y - 12), width: Math.min(VW - Math.max(0, r.x - 12), r.w + 24), height: Math.min(VH - Math.max(0, r.y - 12), r.h + 24) } });
        shots.push({ n, tier: now.tier, sea: now.sea, secs: Math.round(now.time - start[now.tier]), dna: now.dna, banked: now.banked, next: now.next, shot, box }); console.log(PRE, VW, 'sea', n, now.sea, 'dna', now.dna, 'next', JSON.stringify(now.next)); }
      await ev(() => { const q = armsrace.sim; for (let i = 0; i < 20 && armsrace.mode === 'play' && !q.fork; i++) armsrace.step(30, true, true); }); continue; }
    if (st.mode === 'play' && st.fork) { await p.waitForFunction(() => armsrace.mode !== 'play' || !armsrace.sim.fork, null, { timeout: 20000 }).catch(() => {}); continue; }
    if (st.mode === 'fork') { await p.waitForTimeout(600); await ev(() => { const w = [...document.querySelectorAll('.way')]; w[Math.floor(Math.random() * w.length)].click(); }); await p.waitForTimeout(400); continue; }
    if (st.mode === 'film') { await ev(() => document.getElementById('film').dispatchEvent(new PointerEvent('pointerdown'))); await p.waitForTimeout(400); continue; }
    if (st.mode === 'age') { await ev(() => document.getElementById('ag-go').click()); await p.waitForTimeout(300); continue; }
    await ev(() => { if (armsrace.mode !== 'play') armsrace.show('play'); }); await p.waitForTimeout(200);
  }
  fs.writeFileSync(path.join(OUT, `${PRE}-${VW}-dna.json`), JSON.stringify({ shots, flow }, null, 1)); console.log('flow', JSON.stringify(flow)); console.log('errors', bad, 'minutes', ((Date.now() - t0) / 60e3).toFixed(1)); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
