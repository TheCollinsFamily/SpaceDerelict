/**
 * Round 84 (R82a): round 83's saves (notes/round-83/saves83.json, just before the 3rd and 4th crossings) loaded into a build, played 1 s with no
 * input and shot at 1280 x 800 with no card or editor up (as tools/cross83.cjs shoot). With "buy", if the line under "DNA to spend" offers the
 * growth spurt, the TOOL clicks it with the mouse (not the bot, not a player), plays 1 s and shoots again: DNA down, the bar up, the line moved on.
 *   node tools/buy84.cjs <saves.json> <out> <prefix> [dist or -] [buy]
 */
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), [, , SAVES, OUT, PRE, D, BUY] = process.argv, dist = D && D !== '-' ? D : path.join(G, 'dist'), W = 1280, H = 800;
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  const out = [];
  for (const k of JSON.parse(fs.readFileSync(SAVES, 'utf8'))) {
    const p = await b.newPage({ viewport: { width: W, height: H } }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); });
    await p.goto(pathToFileURL(path.join(dist, 'index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready'); await p.waitForTimeout(1500); const ev = (f, a) => p.evaluate(f, a);
    await ev(async (sv) => { armsrace.begin('arrow', 'normal', -1); armsrace.set.cards = false; document.getElementById('era').style.display = 'none'; await armsrace.load(sv); if (armsrace.mode !== 'play') armsrace.show('play'); }, k.save);
    const state = () => ev(() => { const mo = document.getElementById('moment'); return { mode: armsrace.mode, card: !!mo && !mo.hidden, dna: Math.floor(armsrace.sim.dna), grown: Math.floor(armsrace.sim.growth), need: Math.round(armsrace.sim.need), line: document.getElementById('h-next')?.textContent ?? null, sea: armsrace.sim.T.title }; });
    const settle = async () => { let st; for (let t = 0; t < 40; t++) { await ev(() => armsrace.step(60, false)); await p.waitForTimeout(150); await ev(() => armsrace.quiet()); st = await state(); if (st.mode === 'play' && !st.card) return st; if (st.mode !== 'play') await ev(() => armsrace.show('play')); } return st; };
    const shoot = async (tag, st) => { const shot = `${PRE}-${W}-crossing${k.crossing}${tag}.jpg`, box = `${PRE}-${W}-crossing${k.crossing}${tag}-box.jpg`; await p.screenshot({ path: path.join(OUT, shot), type: 'jpeg', quality: 88 });
      const r = await ev(() => { const a = document.getElementById('h-dna').closest('div').parentElement.parentElement.getBoundingClientRect(); return { x: a.left, y: a.top, w: a.width, h: a.height }; }); const x = Math.max(0, r.x - 12), y = Math.max(0, r.y - 12);
      await p.screenshot({ path: path.join(OUT, box), type: 'jpeg', quality: 92, clip: { x, y, width: Math.min(W - x, r.w + 24), height: Math.min(H - y, r.h + 24) } }); const o = { crossing: k.crossing, tag, ...st, shot, box }; out.push(o); console.log(PRE, 'crossing', k.crossing, tag || 'loaded', st.sea, 'dna', st.dna, 'grown', st.grown, '/', st.need, JSON.stringify(st.line), 'card', st.card, 'errors', bad); return o; };
    const st = await settle(); await shoot('', st);
    if (BUY && /click/.test(st.line || '')) { const e = await p.$('#h-next'); await e.click(); await ev(() => armsrace.step(30, false)); await p.waitForTimeout(300); const st2 = await settle(); await shoot('-bought', st2); }
    await p.close();
  }
  fs.writeFileSync(path.join(OUT, `${PRE}-buy84.json`), JSON.stringify(out, null, 1)); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
