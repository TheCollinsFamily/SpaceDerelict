/**
 * Round 59: the cell stage played to its end as a player meets it: the pilot steers (armsrace.drive), but every moment, card and
 * division screen is the real one, clicked for real (an organelle grown at each division, then Divide). Hidden and muted, 1280x720.
 *   node tools/play59.cjs <out folder> [prefix]      pictures <prefix>-<n>.jpg at each moment and card, and a log
 */
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), out = path.resolve(process.argv[2]), pre = process.argv[3] || 'play';
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: 'no-preference' }), p = await ctx.newPage(); let errs = 0, n = 0;
  p.on('pageerror', (e) => { errs++; console.log('PAGE ERROR', e.message); });
  await p.addInitScript(() => { const s = { speak() {}, cancel() {}, getVoices: () => [], speaking: false, pending: false, paused: false }; Object.defineProperty(window, 'speechSynthesis', { get: () => s, configurable: true }); localStorage.setItem('arms-race.intro', '1'); localStorage.setItem('arms-race.film.a_garden', '1'); window.__au = [];
    const log = (el, k) => { const s = (el.currentSrc || el.src || '').split('/').pop(); if (!/\.webm/.test(s) || !/voice/.test(el.currentSrc || el.src)) return; window.__au.push({ k, s, t: +el.currentTime.toFixed(2), d: +(el.duration || 0).toFixed(2), at: Math.round(performance.now()) }); };
    const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { if (!this.__w) { this.__w = 1; this.addEventListener('ended', () => log(this, 'ended')); this.addEventListener('pause', () => { if (!this.ended && this.currentTime < (this.duration || 0) - 0.05) log(this, 'CUT'); }); } const r = play.call(this); log(this, 'play'); return r; }; });
  await p.goto('file:///' + path.join(__dirname, '..', 'dist', 'index.html').replace(/\\/g, '/') + '?noblur'); await p.waitForSelector('body.ready'); await p.mouse.click(5, 5);
  const shot = async (what) => { const f = `${pre}-${String(++n).padStart(2, '0')}-${what}.jpg`; await p.screenshot({ path: path.join(out, f), type: 'jpeg', quality: 82 }); console.log('shot', f); };
  await p.evaluate(() => { const A = armsrace; A.begin('arrow', 'normal', 0); A.deepAt(1, 'soup', false); A.drive(true); });
  const allRead = new Set(); const t0 = Date.now(), seen = new Set(), log = []; let divs = 0, end = false, lastDiv = 0;
  while (Date.now() - t0 < 9 * 60e3 && !end) {
    await p.waitForTimeout(400);
    const s = await p.evaluate(() => { const d = armsrace.deep, v = armsrace.dview, ui = document.getElementById('deep-ui'); return { beat: v?.beat ? v.beat.k + ':' + v.beat.t.toFixed(1) : '', card: !ui.hidden, fit: !!ui.querySelector('.dv-tabs, .kfit-o'), brag: !!ui.querySelector('.brag'), on: !!ui.querySelector('#dg-on'), h2: ui.querySelector('h2')?.textContent ?? '', t: d?.time ?? 0, cells: d?.cells, nears: d?.nears, saved: d?.savedCells, lost: d?.lostCells, deaths: d?.deaths, near: v?.nearFx > 0, div: d?.div, dfit: !!d?.fit, split: v?.split ?? 0, rl: armsrace.readLog.slice(-6), say: v?.say ?? '' }; }); for (const x of s.rl) allRead.add(x); if (s.say) allRead.add(s.say);
    if (s.div !== lastDiv) { log.push(`div ${s.div} at ${s.t.toFixed(0)} s (fit ${s.dfit}, card ${s.card}, beat ${s.beat})`); lastDiv = s.div; }
    if (s.beat) { const k = s.beat.split(':')[0]; if (!seen.has(k) && parseFloat(s.beat.split(':')[1]) > 1.2) { seen.add(k); log.push(`moment ${k} at ${s.t.toFixed(0)} s`); await shot('moment-' + k); } continue; }
    if (s.near && !seen.has('near')) { seen.add('near'); log.push(`near miss at ${s.t.toFixed(0)} s`); await shot('nearmiss'); }
    if (s.brag) { log.push(`end card at ${s.t.toFixed(0)} s: ${JSON.stringify(s)}`); await shot('endcard'); end = true; break; }
    if (s.fit) { divs++; await shot('division-' + divs); for (let i = 0; i < 3; i++) { const c = await p.$('.dv-chip.org.can'); if (!c) break; await c.click(); await p.waitForTimeout(250); } if (divs === 1) await shot('division-' + divs + '-grown'); log.push(`division ${divs} at ${s.t.toFixed(0)} s (${s.h2})`); await p.click('#dg-on'); continue; }
    if (s.card && s.on) { log.push(`card "${s.h2}" at ${s.t.toFixed(0)} s`); await shot('card'); await p.click('#dg-on'); continue; }
    if (s.card) { const btn = await p.$('#deep-ui button'); if (btn) { log.push(`card (button) "${s.h2}"`); await btn.click(); } }
  }
  const au = await p.evaluate(() => window.__au), asked = await p.evaluate(() => armsrace.narr.asked.slice()), heard = JSON.stringify([...allRead]); const cut = au.filter((e) => e.k === 'CUT'), plays = au.filter((e) => e.k === 'play').length, ends = au.filter((e) => e.k === 'ended').length;
  log.push('voice files played ' + plays + ', played to their end ' + ends + ', stopped early ' + cut.length); for (const e of cut) log.push('  CUT ' + e.s + ' at ' + e.t + ' of ' + e.d + ' s');
  log.push('lines read with big one in them: ' + (heard.match(/big one/gi) || []).length + ' (of ' + asked.length + ' lines asked)'); fs.writeFileSync(path.join(out, pre + '-voice.json'), JSON.stringify({ au, asked, said: [...allRead] }, null, 1));
  const fin = await p.evaluate(() => ({ read: armsrace.readLog.slice(-30), missed: [...(window.armsraceRead?.missed ?? [])].slice(0, 40) }));
  log.push('real seconds ' + Math.round((Date.now() - t0) / 1000)); log.push('errors ' + errs); /* readLog keeps the last 50 */ log.push('lines read (last 30): ' + JSON.stringify(fin.read, null, 1)); log.push('no narrator file: ' + JSON.stringify(fin.missed, null, 1));
  fs.writeFileSync(path.join(out, pre + '-log.txt'), log.join('\n')); console.log(log.join('\n')); await b.close(); if (!end) process.exitCode = 2;
})();
