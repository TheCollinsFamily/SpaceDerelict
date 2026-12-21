/**
 * Walks the deep past the way a player meets it: a run, 50 DNA gathered (round 38; it was the first death), the rewind, the origin chosen with a real click, its film played
 * to the end, both early stages (driven by the test pilot between the choices, which are clicked for real), and the way back into the
 * Cambrian. node tools/deep.cjs [out folder] [origin]. Hidden and muted; pictures 90-deep-*.jpg.
 */
const path = require('path'), { chromium } = require('playwright'), out = path.resolve(process.argv[2] || path.join(__dirname, '..', 'notes', 'screens')), origin = process.argv[3] || 'vent';
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: 1600, height: 900 } }); let errs = 0, n = 0; p.on('pageerror', (e) => { errs++; console.log('PAGE ERROR', e.message); });
  const shot = async (what) => { const f = `90-deep-${String(++n).padStart(2, '0')}-${what}.jpg`; await p.screenshot({ path: path.join(out, f), type: 'jpeg', quality: 84 }); console.log('shot', f); }, fail = (m) => { console.log('FAIL', m); process.exitCode = 1; };
  await p.goto('file:///' + path.join(__dirname, '..', 'dist', 'index.html').replace(/\\/g, '/') + '?mute&noblur'); await p.waitForSelector('body.ready');
  await p.evaluate(() => { localStorage.setItem('arms-race.intro', '1'); const A = armsrace; A.begin('arrow', 'normal', 0); A.set.cards = false; A.sim.run.draft = null; A.sim.run.owed = []; A.show('play'); A.meta.deep = 0; });
  await p.waitForTimeout(800); await p.evaluate(() => { armsrace.sim.dna = 49; }); await p.waitForTimeout(600);
  if ((await p.evaluate(() => armsrace.mode)) === 'deep') fail('sent to the past before 50 DNA'); await p.evaluate(() => { armsrace.sim.dna = 50; });
  for (let i = 0; i < 40 && (await p.evaluate(() => armsrace.mode)) !== 'deep'; i++) await p.waitForTimeout(200);
  if ((await p.evaluate(() => armsrace.mode)) !== 'deep') fail('50 DNA did not go back to first life');
  await p.waitForTimeout(1200); await shot('rewind-early'); await p.waitForTimeout(3600); await shot('rewind-late');
  await p.waitForSelector('#deep-ui:not([hidden]) [data-o]', { timeout: 6000 }); await p.waitForTimeout(300); await p.hover(`[data-o="${origin}"]`); await shot('origins');
  await p.click(`[data-o="${origin}"]`); await p.waitForTimeout(2500); const ft = await p.evaluate(() => { const v = document.getElementById('film-v'); return { mode: armsrace.mode, t: v.currentTime, src: v.currentSrc.split('/').pop(), paused: v.paused }; }); console.log('film', JSON.stringify(ft)); if (ft.mode !== 'film' || !(ft.t > 0.5)) fail('the origin film did not play'); await shot('film-start');
  await p.waitForFunction(() => document.getElementById('film-v').currentTime > 11.8, null, { timeout: 20000 }).catch(() => fail('the film did not reach its end')); await shot('film-end');
  await p.waitForFunction(() => armsrace.mode === 'deep', null, { timeout: 6000 }).catch(() => fail('the film did not hand over to first life')); await p.waitForTimeout(60); await shot('first-life-begins'); await p.waitForTimeout(2000); await shot('first-life-moving-out');
  // Play: real mouse for a few seconds, then the pilot between choices.
  await p.mouse.move(1300, 300); await p.waitForTimeout(1500); await p.mouse.click(1300, 300); await p.waitForTimeout(1500); await shot('first-life-play');
  const drive = (until) => p.evaluate(async (until) => { const A = armsrace, d = A.deep; for (let i = 0; i < 60 * 600; i++) { if (!d || document.querySelector('#deep-ui:not([hidden])')) return 'card'; if (A.mode !== 'deep') return A.mode; if (until === 'open' && d.open) return 'open'; const p = d.pick; d.step(1 / 60, A.deepPilot(d)); if (d.pick !== p) d.pick = p; for (const e of d.evs) if (e.k === 'eat' && Math.random() < 0.02) {} d.evs.length && (A._evs = (A._evs || 0) + d.evs.length); if (i % 600 === 0) await new Promise((r) => setTimeout(r, 0)); } return 'timeout'; }, until);
  // The pilot would pick on its own: let the page show the choice instead.
  await p.evaluate(() => { const A = armsrace, d = A.deep, P = A.deepPilot; A.deepPilot = (x) => { if (x.pick) return { dx: 0, dy: 0, dash: false }; return P(x); }; });
  let picks = 0, cards = [];
  for (let k = 0; k < 60; k++) {
    const r = await p.evaluate(() => new Promise((res) => { const A = armsrace; let i = 0; const go = () => { const d = A.deep; if (A.mode !== 'deep') return res(A.mode); if (!d) return res('none'); if (!document.getElementById('deep-ui').hidden) return res('card'); if (d.pick) return res('pick'); for (let j = 0; j < 240 && !d.pick && !d.done && d.ending === 0; j++) { d.step(1 / 60, A.deepPilot(d)); } if (d.ending > 0 || d.done || d.pick) { setTimeout(go, 250); return; } if (++i > 4000) return res('timeout'); setTimeout(go, 0); }; go(); }));
    if (r === 'card') { await p.waitForTimeout(400); const h = await p.evaluate(() => document.querySelector('#deep-ui h2')?.textContent); cards.push(h); await shot('card-' + (h || '').split(/[:\s]/)[0].toLowerCase() + '-' + k);
      if (await p.$('#deep-ui [data-k]')) { await p.hover('#deep-ui [data-k]'); await p.click('#deep-ui [data-k]'); picks++; } else await p.click('#dg-on');
      await p.waitForTimeout(500); const st = await p.evaluate(() => armsrace.deep?.stage); if (st === 1 && !cards.includes('stage1-shot')) { cards.push('stage1-shot'); await p.waitForTimeout(1500); await shot('the-cell-play'); }
    } else if (r === 'play') break; else { console.log('drive ->', r); if (r !== 'pick') break; await p.waitForTimeout(900); /* round 34's division is animated (2.2 s) before its choice opens */ }
  }
  if (await p.evaluate(() => armsrace.mode === 'film')) { const src = await p.evaluate(() => document.getElementById('film-v').src); console.log('film after the garden card', src.split('/').pop()); if (!src.includes('a_garden')) fail('the film after the deep past is ' + src); await p.waitForTimeout(4000); await shot('garden-film'); await p.mouse.click(800, 450); await p.waitForFunction(() => armsrace.mode !== 'film', null, { timeout: 5000 }); }
  const end = await p.evaluate(() => ({ mode: armsrace.mode, inner: armsrace.sim.inner, dna: armsrace.sim.dna }));
  console.log('cards', JSON.stringify(cards), 'picks', picks, 'end', JSON.stringify(end)); if (end.mode !== 'play' || !end.inner.includes('mito')) fail('did not come back to the Cambrian with a mitochondrion, in play'); await p.waitForTimeout(1200); await shot('back-in-the-cambrian');
  // Round 38: the mate question waits for 60 DNA more than the line had when it became sexual.
  const sx = await p.evaluate(() => armsrace.sim.sexAt); if (!(sx >= 0)) fail('the return did not mark the line sexual');
  await p.evaluate((sx) => { armsrace.sim.dna = sx + 59; }, sx); await p.waitForTimeout(900); if ((await p.evaluate(() => armsrace.mode)) === 'ask') fail('the mate question came before 60 more DNA');
  await p.evaluate((sx) => { armsrace.sim.dna = sx + 60; }, sx); await p.waitForFunction(() => armsrace.mode === 'ask', null, { timeout: 4000 }).catch(() => fail('the mate question never came at 60 more DNA')); await p.waitForTimeout(500); await shot('mate-question-after-60');
  console.log('errors', errs); if (errs) process.exitCode = 1; await b.close();
})();
