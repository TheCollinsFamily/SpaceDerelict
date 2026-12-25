/**
 * Round 86: before/after from the SAME save at the SAME tick. Live play is frozen (armsrace.speed(0)); the sim moves only by
 * armsrace.step(6, bot, mates) in one fixed sequence, so two builds whose sim is the same stop on the same tick (round 85's pair drifted
 * because live frames ran between steps). At each sea choice the first card is taken, in both builds.
 *  - "seas": a fresh free-play game through seas 1 and 2 (for the critic and R79a): a frame every 900 ticks, each sea choice;
 *    counted on every drawn frame: floating words inside your animal's box (the box tools/cover79.cjs measures).
 *  - each round 83 save (just before the 3rd and 4th crossings) played to its sea choice; its card text and the gap under "Parts you lack".
 *   node tools/tick86.cjs <saves.json> <out> <prefix> [dist or -]      1280 x 800, muted, hidden, one browser
 */
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), [, , SAVES, OUT, PRE, D] = process.argv, dist = D && D !== '-' ? D : path.join(G, 'dist'), W = 1280, H = 800;
fs.mkdirSync(OUT, { recursive: true });
/* Math.random is set from the tick before every step, so whatever the page draws between steps (it draws with Math.random too) cannot move the sim */
const SEED = (n) => { let a = (n * 2654435761 + 12345) >>> 0; Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let z = a; z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61); return ((z ^ (z >>> 14)) >>> 0) / 4294967296; }; };
const STEP = () => { const s = armsrace.sim, S = armsrace.scene; __seed(window.__t = (window.__t || 0) + 1); armsrace.step(6, true, true); const me = s.me, sp = me?.spine ?? [];
  if (!me || s.deadT > 0 || !sp.length) return [0, 0]; const pad = me.len * 0.16, l = Math.min(...sp.map((q) => q.x)) - pad - 30, r = Math.max(...sp.map((q) => q.x)) + pad + 30, t = Math.min(...sp.map((q) => q.y)) - pad, b = Math.max(...sp.map((q) => q.y)) + pad + 10;
  const on = S.fx.filter((f) => f.kind === 'text' && f.t >= 0 && f.t < f.max && f.x > l && f.x < r && f.y > t - 12 && f.y < b).length; return [1, on]; };
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  const out = { seas: [], menus: [], words: { frames: 0, framesWithWord: 0, wordFrames: 0 } }, saves = JSON.parse(fs.readFileSync(SAVES, 'utf8'));
  const open = async () => { const p = await b.newPage({ viewport: { width: W, height: H } }); p.bad = 0; p.on('pageerror', (e) => { p.bad++; console.log('ERROR', e.message); }); await p.goto(pathToFileURL(path.join(dist, 'index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready'); await p.waitForTimeout(1500); await p.evaluate((s) => { window.__step = eval(s[0]); window.__seed = eval(s[1]); }, ['(' + STEP + ')', '(' + SEED + ')']); return p; };
  const menu = async (p, name) => { await p.waitForFunction(() => armsrace.mode === 'fork', null, { timeout: 20000 }); await p.waitForTimeout(1300); await p.screenshot({ path: path.join(OUT, name), type: 'jpeg', quality: 88 });
    return p.evaluate(() => [...document.querySelectorAll('.way')].map((w) => { const g = w.querySelector('.got'), last = [...g.children].pop(), wr = w.getBoundingClientRect(); return { title: w.querySelector('h3').textContent, ruled: [...w.querySelectorAll('.txt p')].map((x) => x.textContent).find((x) => x.startsWith('Ruled')), parts: [...g.querySelectorAll('canvas')].map((c) => c.title), named: g.querySelectorAll('.pt i').length, gapPx: Math.round(wr.bottom - last.getBoundingClientRect().bottom), offPx: Math.round(Math.max(wr.bottom, last.getBoundingClientRect().bottom) - innerHeight) }; })); };
  /* seas 1 and 2 */
  { const p = await open(), ev = (f, a) => p.evaluate(f, a); await ev(() => { __seed(1); armsrace.begin('arrow', 'normal', -1); armsrace.set.cards = false; document.getElementById('era').style.display = 'none'; armsrace.speed(0); });
    let tick = 0, cross = 0, guard = 0; while (cross < (+process.env.SEAS || 2) && guard++ < 4000) {
      const st = await ev(() => ({ mode: armsrace.mode, fork: !!armsrace.sim.fork, ready: !!armsrace.sim.fork && armsrace.sim.crossT <= 0 }));
      if (st.mode === 'play' && !st.ready) { const r = await ev(() => { let n = 0, w = 0, f = 0; for (let i = 0; i < 25 && armsrace.mode === 'play' && !(armsrace.sim.fork && armsrace.sim.crossT <= 0); i++) { const [d, o] = __step(); n += d; w += o; f += o ? 1 : 0; } armsrace.quiet(); return [n, w, f]; });
        out.words.frames += r[0]; out.words.wordFrames += r[1]; out.words.framesWithWord += r[2]; const t2 = tick + 150; if (Math.floor(t2 / 900) > Math.floor(tick / 900)) { const n = `${PRE}-${W}-sea${cross + 1}-t${t2}.jpg`; await p.screenshot({ path: path.join(OUT, n), type: 'jpeg', quality: 88 }); out.seas.push({ sea: cross + 1, tick: t2, shot: n }); } tick = t2; continue; }
      if (st.mode === 'play' && st.ready) { cross++; const n = `${PRE}-${W}-sea${cross}-menu.jpg`, m = await menu(p, n); out.seas.push({ sea: cross, tick, shot: n, menu: m }); console.log(PRE, 'sea', cross, 'menu at tick', tick, JSON.stringify(m.map((x) => [x.title, x.parts.length, x.named, 'off screen by px', x.offPx]))); await ev(() => { __seed(777 + window.__t); document.querySelector('.way').click(); }); await p.waitForTimeout(500); continue; }
      if (st.mode === 'film') { await ev(() => document.getElementById('film').dispatchEvent(new PointerEvent('pointerdown'))); await p.waitForTimeout(300); continue; }
      if (st.mode === 'age') { await ev(() => document.getElementById('ag-go').click()); await p.waitForTimeout(300); continue; }
      await ev(() => { armsrace.quiet(); if (armsrace.mode !== 'play') armsrace.show('play'); armsrace.speed(0); }); await p.waitForTimeout(150);
    }
    console.log(PRE, 'seas 1-2: words on the animal', JSON.stringify(out.words), 'errors', p.bad); await p.close(); }
  /* round 83's saves */
  for (const k of process.env.SEAS ? [] : saves) { const p = await open(), ev = (f, a) => p.evaluate(f, a);
    await ev(async (sv) => { __seed(1); armsrace.begin('arrow', 'normal', -1); armsrace.set.cards = false; document.getElementById('era').style.display = 'none'; await armsrace.load(sv); if (armsrace.mode !== 'play') armsrace.show('play'); armsrace.speed(0); armsrace.quiet(); }, k.save);
    const tick = await ev(() => { let n = 0; while (n < 20000 && armsrace.mode === 'play' && !(armsrace.sim.fork && armsrace.sim.crossT <= 0)) { __seed(n + 1); armsrace.step(6, true, true); armsrace.quiet(); n += 6; } return n; });
    const n = `${PRE}-${W}-crossing${k.crossing}-menu.jpg`, m = await menu(p, n); out.menus.push({ crossing: k.crossing, tick, shot: n, menu: m });
    await p.hover('.way .got canvas'); await p.waitForTimeout(300); const h = `${PRE}-${W}-crossing${k.crossing}-hover.jpg`; await p.screenshot({ path: path.join(OUT, h), type: 'jpeg', quality: 88 }); out.menus[out.menus.length - 1].hover = h;
    console.log(PRE, 'crossing', k.crossing, 'at tick', tick, JSON.stringify(m.map((x) => [x.title, x.ruled, x.parts.length, x.gapPx]))); await p.close(); }
  fs.writeFileSync(path.join(OUT, `${PRE}-tick86.json`), JSON.stringify(out, null, 1)); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
