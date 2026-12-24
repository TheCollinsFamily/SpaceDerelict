/**
 * Round 68: the moment an organelle is earned, in the running game (?mute, nothing heard): the first mitochondrion's moment with the
 * narrator's caption and the ring on it, then the next part earned after it. The pilot steers (armsrace.drive).
 * So the same moment is shot every time: the purple bacterium the stage puts near you is put against you, and while the moment plays a
 * new part's card is queued as the game queues one when the third of a kind is eaten (the clash the round 67 picture showed, by chance).
 * Round 69: with 'real' last, nothing is queued: the next part is one the pilot really earns by eating, so its card and the genes panel agree.
 *   node tools/moment68.cjs <out folder> <prefix> [width height] [dist folder or -] [real]
 */
const path = require('path'), { chromium } = require('playwright'), out = path.resolve(process.argv[2]), pre = process.argv[3], W = +(process.argv[4] || 1600), H = +(process.argv[5] || 900);
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  const p = await b.newPage({ viewport: { width: W, height: H } }); let errs = 0; p.on('pageerror', (e) => { errs++; console.log('PAGE ERROR', e.message); });
  await p.addInitScript(() => { localStorage.setItem('arms-race.intro', '1'); localStorage.setItem('arms-race.film.a_garden', '1'); });
  await p.goto('file:///' + path.join(process.argv[6] && process.argv[6] !== '-' ? process.argv[6] : path.join(__dirname, '..', 'dist'), 'index.html').replace(/\\/g, '/') + '?mute&noblur'); await p.waitForSelector('body.ready');
  await p.evaluate(() => { const A = armsrace; A.begin('arrow', 'normal', 0); A.deepAt(1, 'soup', false); A.drive(true); }); await p.waitForTimeout(300);
  await p.evaluate(() => { const d = armsrace.deep, q = d.things.find((t) => t.k === 'purple'); if (q) { q.x = d.me.x + d.me.r + q.r; q.y = d.me.y; } });
  let queued = process.argv[7] === 'real';
  const st = () => p.evaluate(() => { const v = armsrace.dview, d = armsrace.deep; return { beat: v.beat ? v.beat.k + ':' + v.beat.t.toFixed(2) : '', pop: v.pops[0] ? v.pops[0].part + ':' + v.pops[0].t.toFixed(2) : '', pops: v.pops.length, say: v.sayT > 0 ? v.say : '', lit: v.sayOrg ?? '', t: d.time, ui: !document.getElementById('deep-ui').hidden }; });
  let symAt = -1, part = false, after = false, d0 = 0; const t0 = Date.now();
  while (Date.now() - t0 < 150e3 && !part) { await p.waitForTimeout(120); const s = await st();
    if (!queued && /^sym:/.test(s.beat)) { queued = true; await p.evaluate(() => { const v = armsrace.dview; if (!v.pops.length) v.pops.push({ part: 'eyespot', lv: 1, from: 'alga', n: 3, t: 0 }); }); }
    if (s.ui) { const go = await p.$('#dg-on'); if (go) await go.click(); continue; }
    if (symAt < 0 && /^sym:/.test(s.beat) && +s.beat.split(':')[1] > (process.argv[7] === 'real' ? 4.2 : 3.4)) { symAt = s.t; await p.screenshot({ path: path.join(out, pre + '-1-moment.jpg'), type: 'jpeg', quality: 85 }); console.log('moment at', s.t.toFixed(1), JSON.stringify(s)); }
    if (symAt >= 0 && !after && !s.beat && s.lit && d0 && s.t > d0 + 1.5) { after = true; await p.screenshot({ path: path.join(out, pre + '-1b-after-moment.jpg'), type: 'jpeg', quality: 85 }); console.log('after the moment', s.t.toFixed(1), s.lit); }
    if (symAt >= 0 && !s.beat && !d0) d0 = s.t;
    if (symAt >= 0 && !s.beat && s.pop && +s.pop.split(':')[1] > 0.8) { part = true; await p.screenshot({ path: path.join(out, pre + '-2-next-part.jpg'), type: 'jpeg', quality: 85 }); console.log('next part at', s.t.toFixed(1), JSON.stringify(s)); } }
  console.log(symAt < 0 ? 'NO MOMENT' : part ? 'done' : 'NO PART AFTER'); console.log('errors', errs); await b.close();
})();
