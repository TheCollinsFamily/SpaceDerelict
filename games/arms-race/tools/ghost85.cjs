/**
 * Round 85 (R82b, the round 82 critic: "you now: 40 cm" over the Baltic card, "Latouchella You bit it" beside the cards): round 83's saves
 * (just before the 3rd and 4th crossings) loaded into a build; the game's own bot plays on to the crossing (not forced). Shot: the crossing's
 * banner (its caption), then the sea choice ("Where now?") 1.3 s after it opens. Counted in the menu frame: the words of play the scene still
 * drew under it (floating words alive, sizes at the crossing, labels on animals), read from the scene itself.
 * With "key": the 4th-crossing save again, the growth spurt bought by pressing its key (G), as a player would (the TOOL presses it).
 *   node tools/ghost85.cjs <saves.json> <out> <prefix> [dist or -] [key]      1280 x 800, muted, hidden, one browser
 */
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), [, , SAVES, OUT, PRE, D, KEY] = process.argv, dist = D && D !== '-' ? D : path.join(G, 'dist'), W = 1280, H = 800;
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  const out = [], saves = JSON.parse(fs.readFileSync(SAVES, 'utf8'));
  const open = async (k) => { const p = await b.newPage({ viewport: { width: W, height: H } }); p.bad = 0; p.on('pageerror', (e) => { p.bad++; console.log('ERROR', e.message); }); await p.goto(pathToFileURL(path.join(dist, 'index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready'); await p.waitForTimeout(1500);
    await p.evaluate(async (sv) => { armsrace.begin('arrow', 'normal', -1); armsrace.set.cards = false; document.getElementById('era').style.display = 'none'; await armsrace.load(sv); if (armsrace.mode !== 'play') armsrace.show('play'); }, k.save); return p; };
  for (const k of saves) {
    const p = await open(k), ev = (f, a) => p.evaluate(f, a); let banner = null, t0 = Date.now();
    while (Date.now() - t0 < 120e3) {
      const st = await ev(() => ({ mode: armsrace.mode, fork: !!armsrace.sim.fork, cross: armsrace.sim.crossT }));
      if (st.mode === 'fork') break;
      if (st.mode === 'play' && st.fork && !banner) { await p.waitForTimeout(1600); const t = await ev(() => { const e = document.querySelector('#banner, .banner'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }); banner = `${PRE}-${W}-crossing${k.crossing}-banner.jpg`; await p.screenshot({ path: path.join(OUT, banner), type: 'jpeg', quality: 88 }); out.push({ crossing: k.crossing, tag: 'banner', shot: banner, text: t }); console.log(PRE, k.crossing, 'banner', JSON.stringify(t)); continue; }
      if (st.mode === 'play' && !st.fork) { await ev(() => { for (let i = 0; i < 10 && armsrace.mode === 'play' && !armsrace.sim.fork; i++) armsrace.step(30, true, true); }); continue; }
      await p.waitForTimeout(200);
    }
    await p.waitForTimeout(1300);
    const n = await ev(() => { const S = armsrace.scene, s = armsrace.sim; return { mode: armsrace.mode, words: S.words, live: S.fx.filter((f) => f.kind === 'text' && f.t >= 0 && f.t < f.max).map((f) => f.text), sizes: !!s.fork, labels: (S.words !== false) }; });
    const shot = `${PRE}-${W}-crossing${k.crossing}-menu.jpg`; await p.screenshot({ path: path.join(OUT, shot), type: 'jpeg', quality: 88 });
    out.push({ crossing: k.crossing, tag: 'menu', shot, mode: n.mode, drawsWords: n.words !== false, floating: n.live }); console.log(PRE, k.crossing, 'menu', n.mode, 'scene draws words:', n.words !== false, 'floating words alive:', JSON.stringify(n.live), 'errors', p.bad); await p.close();
  }
  if (KEY) { const k = saves.find((x) => x.crossing === 4) ?? saves[saves.length - 1], p = await open(k), ev = (f, a) => p.evaluate(f, a);
    for (let t = 0; t < 30; t++) { await ev(() => armsrace.step(60, false)); await p.waitForTimeout(120); const c = await ev(() => { const mo = document.getElementById('moment'); return !!mo && !mo.hidden; }); if (!c) break; }
    const st = () => ev(() => ({ dna: Math.floor(armsrace.sim.dna), grown: Math.floor(armsrace.sim.growth), need: Math.round(armsrace.sim.need), line: document.getElementById('h-next').textContent, loose: document.getElementById('h-loose').textContent }));
    const a = await st(); await p.screenshot({ path: path.join(OUT, `${PRE}-${W}-key-before.jpg`), type: 'jpeg', quality: 88 }); await p.keyboard.press('KeyG'); await ev(() => armsrace.step(20, false)); await p.waitForTimeout(300); const c = await st(); await p.screenshot({ path: path.join(OUT, `${PRE}-${W}-key-after.jpg`), type: 'jpeg', quality: 88 });
    out.push({ tag: 'key', before: a, after: c }); console.log('key G', JSON.stringify(a), '->', JSON.stringify(c)); await p.close(); }
  fs.writeFileSync(path.join(OUT, `${PRE}-ghost85.json`), JSON.stringify(out, null, 1)); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
