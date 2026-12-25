/**
 * Round 82 (R78c): the line under "DNA to spend", in play. A fresh save played by the game's own bot (as tools/dna81.cjs), seas 1 and 2. In each,
 * from 30 s in, at the first moment no card is up (#moment hidden), it shoots the screen and the DNA box. In sea 1 the TOOL then buys what the
 * line names, the way a player would at a mate (armsrace.wear: the part on, a hatch, priced as the game prices a new body; not the bot's
 * choice), steps 2 s, and shoots again, so the line is seen moving on. Writes <pre>-<w>-dna82.json.
 *   node tools/dna82.cjs <out folder> <prefix> [dist folder or -] [width height]      (muted, hidden, one browser)
 */
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || '.', PRE = process.argv[3] || 'x', DIST = process.argv[4] && process.argv[4] !== '-' ? process.argv[4] : path.join(G, 'dist');
const VW = +(process.argv[5] || 1600), VH = +(process.argv[6] || 900), AT = 30;
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  const p = await b.newPage({ viewport: { width: VW, height: VH } }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); });
  await p.goto(pathToFileURL(path.join(DIST, 'index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready'); await p.waitForTimeout(1500);
  const ev = (f, a) => p.evaluate(f, a); await ev(() => { armsrace.begin('arrow', 'normal', -1); armsrace.set.cards = false; document.getElementById('era').style.display = 'none'; });
  const shots = [], t0 = Date.now(), start = {};
  const read = () => ev(() => { const s = armsrace.sim, e = document.getElementById('h-next'), mo = document.getElementById('moment'); return { mode: armsrace.mode, tier: s.tier, sea: s.T.title, time: s.time, dna: Math.floor(s.dna), next: e?.textContent ?? null, card: !!mo && !mo.hidden, fork: !!s.fork, answers: s.answers }; });
  const shoot = async (tag) => { const now = await read(), shot = `${PRE}-${VW}-${tag}.jpg`, box = `${PRE}-${VW}-${tag}-box.jpg`; await p.screenshot({ path: path.join(OUT, shot), type: 'jpeg', quality: 86 });
    const r = await ev(() => { const a = document.getElementById('h-dna').closest('div').parentElement.parentElement.getBoundingClientRect(); return { x: a.left, y: a.top, w: a.width, h: a.height }; }); const x = Math.max(0, r.x - 12), y = Math.max(0, r.y - 12);
    await p.screenshot({ path: path.join(OUT, box), type: 'jpeg', quality: 92, clip: { x, y, width: Math.min(VW - x, r.w + 24), height: Math.min(VH - y, r.h + 24) } });
    const fs2 = await ev(() => { const e = document.getElementById('h-next'), n = document.getElementById('h-dna'); return { line: parseFloat(getComputedStyle(e).fontSize), big: parseFloat(getComputedStyle(n).fontSize), label: parseFloat(getComputedStyle(n.previousElementSibling || n).fontSize) }; });
    const o = { tag, tier: now.tier, sea: now.sea, secs: Math.round(now.time - start[now.tier]), dna: now.dna, next: now.next, answers: now.answers, card: now.card, px: fs2, shot, box }; shots.push(o); console.log(PRE, VW, tag, now.sea, 'dna', now.dna, JSON.stringify(now.next), 'line px', fs2.line, 'card', now.card); return o; };
  const done = new Set();
  while (done.size < 2 && Date.now() - t0 < 10 * 60e3) {
    const st = await read(); if (st.tier >= 2) break;
    if (st.mode === 'play' && !st.fork) { start[st.tier] ??= st.time;
      if (!done.has(st.tier) && st.time - start[st.tier] >= AT && !st.card) { const a = await shoot(`sea${st.tier + 1}`); if (a.card) { shots.pop(); continue; } done.add(st.tier);
        if (st.tier === 0) { const m = /^(?:next|sea asks): (.+?), (?!not found)/.exec(a.next || ''); const ok = m ? await ev((n) => armsrace.wear(n), m[1]) : false; console.log('tool bought', m && m[1], ok);
          await ev(() => armsrace.step(120, false)); await p.waitForTimeout(500); for (let w = 0; w < 30 && (await read()).card; w++) { await ev(() => armsrace.step(30, false)); await p.waitForTimeout(150); } let c = await shoot('sea1-bought'); for (let w = 0; w < 20 && c.card; w++) { shots.pop(); await ev(() => armsrace.step(20, false)); await p.waitForTimeout(120); c = await shoot('sea1-bought'); } c.bought = m && m[1]; c.ok = ok; } }
      await ev(() => { const q = armsrace.sim; for (let i = 0; i < 10 && armsrace.mode === 'play' && !q.fork; i++) armsrace.step(30, true, true); }); continue; }
    if (st.mode === 'play' && st.fork) { await p.waitForFunction(() => armsrace.mode !== 'play' || !armsrace.sim.fork, null, { timeout: 20000 }).catch(() => {}); continue; }
    if (st.mode === 'fork') { await p.waitForTimeout(600); await ev(() => { const w = [...document.querySelectorAll('.way')]; w[Math.floor(Math.random() * w.length)].click(); }); await p.waitForTimeout(400); continue; }
    if (st.mode === 'film') { await ev(() => document.getElementById('film').dispatchEvent(new PointerEvent('pointerdown'))); await p.waitForTimeout(400); continue; }
    if (st.mode === 'age') { await ev(() => document.getElementById('ag-go').click()); await p.waitForTimeout(300); continue; }
    await ev(() => { if (armsrace.mode !== 'play') armsrace.show('play'); }); await p.waitForTimeout(200);
  }
  fs.writeFileSync(path.join(OUT, `${PRE}-${VW}-dna82.json`), JSON.stringify(shots, null, 1)); console.log('errors', bad, 'minutes', ((Date.now() - t0) / 60e3).toFixed(1)); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
