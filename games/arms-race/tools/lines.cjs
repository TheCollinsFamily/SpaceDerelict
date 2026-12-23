/**
 * Round 58 (Collins: "it triggers way too frequently talking about how much DNA I kept, you are the big one now, etc."): how many lines the
 * cell stage puts on the screen and reads aloud, per minute of play, on the real page. The game's own pilot plays the cell stage to its
 * end (deepTick), every DeepView.tell is counted with the stage clock, and so is every card that is read aloud.
 *   node tools/lines.cjs <dist folder> [runs] [json out]
 * Hidden, muted, speech stubbed; one browser.
 */
const path = require('path'), fs = require('fs'), { chromium } = require('playwright');
const dist = path.resolve(process.argv[2] || path.join(__dirname, '..', 'dist')), runs = +(process.argv[3] || 3), out = process.argv[4];
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); let errs = 0;
  p.on('pageerror', (e) => { errs++; console.log('PAGE ERROR', e.message); });
  await p.addInitScript(() => { const s = { speak() {}, cancel() {}, getVoices: () => [], speaking: false, pending: false, paused: false }; Object.defineProperty(window, 'speechSynthesis', { get: () => s, configurable: true }); });
  await p.goto('file:///' + path.join(dist, 'index.html').replace(/\\/g, '/') + '?mute&noblur'); await p.waitForSelector('body.ready');
  const all = [];
  for (let r = 0; r < runs; r++) {
    const res = await p.evaluate(async () => {
      const A = window.armsrace; localStorage.setItem('arms-race.intro', '1'); A.begin('arrow', 'normal', 0); A.set.cards = false; A.deepAt(1, 'soup', true);
      const d = A.deep, v = A.dview, lines = [], cards = []; const tell = v.tell.bind(v); v.tell = (s, t, o) => { const n0 = v.told; tell(s, t, o); /* round 58 builds gate the line: count it only when it is shown (told goes up); older builds show every call */ if (n0 === undefined || v.told > n0) lines.push({ t: +A.deep.time.toFixed(1), s }); };
      const ui = document.getElementById('deep-ui'); const mo = new MutationObserver(() => { const h = ui.querySelector('h2'); if (!ui.hidden && h && cards[cards.length - 1]?.s !== h.textContent) cards.push({ t: +A.deep.time.toFixed(1), s: h.textContent }); }); mo.observe(ui, { childList: true, subtree: true, attributes: true });
      let n = 0; while (!d.done && d.time < 20 * 60 && n++ < 20000) { A.deepTick(120); if (n % 20 === 0) await new Promise((q) => setTimeout(q, 0)); }
      mo.disconnect(); return { done: d.done, mins: d.time / 60, lines, cards, divs: d.div, cells: d.cells };
    });
    const per = res.lines.length / res.mins; console.log(`run ${r + 1}: ${res.done ? 'done' : 'NOT done'} in ${res.mins.toFixed(1)} min, ${res.lines.length} lines (${per.toFixed(1)} a minute), ${res.cards.length} cards, ${res.divs} divisions, ${res.cells} cells`);
    const kinds = {}; for (const l of res.lines) { const k = l.s.replace(/\d+/g, '#').slice(0, 60); kinds[k] = (kinds[k] ?? 0) + 1; }
    for (const [k, n] of Object.entries(kinds).sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log(`   ${n} x ${k}`);
    let gaps = []; for (let i = 1; i < res.lines.length; i++) gaps.push(res.lines[i].t - res.lines[i - 1].t); gaps.sort((a, b) => a - b); console.log(`   gaps between lines: shortest ${gaps[0]?.toFixed(1)} s, median ${gaps[gaps.length >> 1]?.toFixed(1)} s; under 4 s: ${gaps.filter((g) => g < 4).length}`);
    all.push({ ...res, per, kinds, under4: gaps.filter((g) => g < 4).length });
  }
  const tot = all.reduce((a, r) => a + r.lines.length, 0), mins = all.reduce((a, r) => a + r.mins, 0); console.log(`ALL: ${tot} lines in ${mins.toFixed(1)} min = ${(tot / mins).toFixed(2)} a minute; repeats of one line: ${all.reduce((a, r) => a + Object.values(r.kinds).filter((n) => n > 1).reduce((x, n) => x + n - 1, 0), 0)}; errors ${errs}`);
  if (out) fs.writeFileSync(out, JSON.stringify(all, null, 1));
  await b.close(); if (errs) process.exitCode = 1;
})();
