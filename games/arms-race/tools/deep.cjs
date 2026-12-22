/**
 * Walks the deep past the way a player meets it: a run, 150 DNA gathered (round 38; it was the first death), the rewind, the origin chosen with a real
 * click, its film played to the end, both early stages (round 39: first life to the tenth purple bacterium, the cell's unlocks and its fitting screen,
 * driven by the test pilot between the moments, which are clicked for real), and the way back into the
 * Cambrian. node tools/deep.cjs [out folder] [origin]. Hidden and muted; pictures 90-deep-*.jpg.
 */
const path = require('path'), { chromium } = require('playwright'), out = path.resolve(process.argv[2] || path.join(__dirname, '..', 'notes', 'screens')), origin = process.argv[3] || 'vent';
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: 1600, height: 900 } }); let errs = 0, n = 0; p.on('pageerror', (e) => { errs++; console.log('PAGE ERROR', e.message); });
  const shot = async (what) => { const f = `90-deep-${String(++n).padStart(2, '0')}-${what}.jpg`; await p.screenshot({ path: path.join(out, f), type: 'jpeg', quality: 84 }); console.log('shot', f); }, fail = (m) => { console.log('FAIL', m); process.exitCode = 1; };
  await p.goto('file:///' + path.join(__dirname, '..', 'dist', 'index.html').replace(/\\/g, '/') + '?mute&noblur'); await p.waitForSelector('body.ready');
  await p.evaluate(() => { localStorage.setItem('arms-race.intro', '1'); const A = armsrace; A.begin('arrow', 'normal', 0); A.set.cards = false; A.sim.run.draft = null; A.sim.run.owed = []; A.show('play'); A.meta.deep = 0; });
  await p.waitForTimeout(800); await p.evaluate(() => { armsrace.sim.dna = 149; }); await p.waitForTimeout(600);
  if ((await p.evaluate(() => armsrace.mode)) === 'deep') fail('sent to the past before 150 DNA'); await p.evaluate(() => { armsrace.sim.dna = 150; });
  for (let i = 0; i < 40 && (await p.evaluate(() => armsrace.mode)) !== 'deep'; i++) await p.waitForTimeout(200);
  if ((await p.evaluate(() => armsrace.mode)) !== 'deep') fail('150 DNA did not go back to first life');
  await p.waitForTimeout(1200); await shot('rewind-early'); await p.waitForTimeout(3600); await shot('rewind-late');
  await p.waitForSelector('#deep-ui:not([hidden]) [data-o]', { timeout: 6000 }); await p.waitForTimeout(300); await p.hover(`[data-o="${origin}"]`); await shot('origins');
  await p.click(`[data-o="${origin}"]`); await p.waitForTimeout(2500); const ft = await p.evaluate(() => { const v = document.getElementById('film-v'); return { mode: armsrace.mode, t: v.currentTime, src: v.currentSrc.split('/').pop(), paused: v.paused }; }); console.log('film', JSON.stringify(ft)); if (ft.mode !== 'film' || !(ft.t > 0.5)) fail('the origin film did not play'); await shot('film-start');
  await p.waitForFunction(() => document.getElementById('film-v').currentTime > 11.8, null, { timeout: 20000 }).catch(() => fail('the film did not reach its end')); await shot('film-end');
  await p.waitForFunction(() => armsrace.mode === 'deep', null, { timeout: 6000 }).catch(() => fail('the film did not hand over to first life')); await p.waitForTimeout(60); await shot('first-life-begins'); await p.waitForTimeout(2000); await shot('first-life-moving-out');
  // Play: real mouse for a few seconds, then the pilot drives between the moments, which are looked at and clicked for real.
  await p.mouse.move(1300, 300); await p.waitForTimeout(1500); await p.mouse.click(1300, 300); await p.waitForTimeout(1500); await shot('first-life-play');
  // Round 39: the pilot would fit each daughter on its own: let the page show the fitting screen instead.
  await p.evaluate(() => { const A = armsrace, P = A.deepPilot; A.deepPilot = (x) => { if (x.fit) return { dx: 0, dy: 0, dash: false }; return P(x); }; });
  /** Steps the deep past with the pilot until a card is up, a part is unlocked, first life has eaten `purples`, or the last is swallowed. */
  const drive = (want) => p.evaluate((want) => new Promise((res) => { const A = armsrace; let i = 0; const go = () => { const d = A.deep; if (A.mode !== 'deep') return res(A.mode); if (!d) return res('none'); if (!document.getElementById('deep-ui').hidden) return res('card'); if (d.fit) return res('fit'); if (d.ending > 0) return res('ending');
    const u0 = d.unlocked.length; for (let j = 0; j < 120 && !d.fit && !d.done && d.ending === 0; j++) { d.step(1 / 60, A.deepPilot(d)); if (want.unlock && d.unlocked.length > u0) return res('unlock'); if (want.purples && d.stage === 0 && d.purples >= want.purples) return res('purples'); } if (++i > 6000) return res('timeout'); setTimeout(go, 0); }; go(); }), want);
  let r = await drive({ purples: 2 }); console.log('first life ->', r); await p.waitForTimeout(700); await shot('first-life-two-eaten'); /* round 41: three purple bacteria end first life */
  r = await drive({}); console.log('first life ->', r); if (r !== 'ending') fail('first life did not end on the last purple bacterium: ' + r);
  await p.waitForTimeout(1300); await shot('tenth-swallow'); await p.waitForTimeout(1600); await shot('tenth-swallow-late');
  let picks = 0, cards = [], pops = 0;
  for (let k = 0; k < 80; k++) {
    r = await drive({ unlock: pops < 2 });
    if (r === 'unlock') { pops++; await p.waitForTimeout(900); await shot('unlock-' + pops); continue; }
    if (r === 'fit') { await p.waitForTimeout(2600); r = 'card'; }
    if (r === 'ending') { await p.waitForTimeout(800); continue; }
    if (r === 'card') { await p.waitForTimeout(400); const h = await p.evaluate(() => document.querySelector('#deep-ui h2')?.textContent); cards.push(h); await shot('card-' + (h || '').split(/[:\s]/).slice(0, 3).join('-').toLowerCase() + '-' + k);
      if (await p.$('#deep-ui .fit')) { // Fit the daughter for real: put on the first part not yet on, and if it is full, stay together first.
        const full = await p.evaluate(() => /Full/.test(document.getElementById('fit-room').textContent)); if (full && await p.$('#deep-ui [data-k=colony]')) await p.click('#deep-ui [data-k=colony]');
        const off = await p.$('#deep-ui .fit-parts button[data-k]:not(.on):not([data-k=colony])'); if (off) { await off.hover(); await off.click(); picks++; } await p.waitForTimeout(300); if (picks <= 2) await shot('fit-chosen-' + k);
        const on = await p.evaluate(() => [...document.querySelectorAll('#deep-ui .fit-parts button.on')].map((b) => b.dataset.k)); console.log('fitted', on.join(' ')); await p.click('#dg-on');
        await p.waitForTimeout(700); const has = await p.evaluate(() => [...armsrace.deep.has]); if (on.filter((x) => x !== 'colony').some((x) => !has.includes(x))) fail('the fitted parts are not on the cell: ' + on + ' vs ' + has);
      } else await p.click('#dg-on');
      await p.waitForTimeout(500); const st = await p.evaluate(() => armsrace.deep?.stage); if (st === 1 && !cards.includes('stage1-shot')) { cards.push('stage1-shot'); await p.waitForTimeout(2500); await shot('the-cell-play'); }
    } else if (r === 'play' || r === 'film') break; else { console.log('drive ->', r); break; }
  }
  if (!pops) fail('no part was unlocked by eating'); if (!picks) fail('no daughter was fitted on the fitting screen');
  if (await p.evaluate(() => armsrace.mode === 'film')) { const src = await p.evaluate(() => document.getElementById('film-v').src); console.log('film after the garden card', src.split('/').pop()); if (!src.includes('a_garden')) fail('the film after the deep past is ' + src); await p.waitForTimeout(4000); await shot('garden-film'); await p.mouse.click(800, 450); await p.waitForFunction(() => armsrace.mode !== 'film', null, { timeout: 5000 }); }
  const end = await p.evaluate(() => ({ mode: armsrace.mode, inner: armsrace.sim.inner, dna: armsrace.sim.dna }));
  console.log('cards', JSON.stringify(cards), 'fitted', picks, 'unlocks seen', pops, 'end', JSON.stringify(end)); if (end.mode !== 'play' || !end.inner.includes('mito')) fail('did not come back to the Cambrian with a mitochondrion, in play'); await p.waitForTimeout(1200); await shot('back-in-the-cambrian');
  // Round 38: the mate question waits for 60 DNA more than the line had when it became sexual.
  const sx = await p.evaluate(() => armsrace.sim.sexAt); if (!(sx >= 0)) fail('the return did not mark the line sexual');
  await p.evaluate((sx) => { armsrace.sim.dna = sx + 59; }, sx); await p.waitForTimeout(900); if ((await p.evaluate(() => armsrace.mode)) === 'ask') fail('the mate question came before 60 more DNA');
  await p.evaluate((sx) => { armsrace.sim.dna = sx + 60; }, sx); await p.waitForFunction(() => armsrace.mode === 'ask', null, { timeout: 4000 }).catch(() => fail('the mate question never came at 60 more DNA')); await p.waitForTimeout(500); await shot('mate-question-after-60');
  console.log('errors', errs); if (errs) process.exitCode = 1; await b.close();
})();
