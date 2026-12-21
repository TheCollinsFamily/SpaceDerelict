/**
 * One crossing between ages, frame by frame, as a player meets it: the last bite that outgrows the sea, whatever the game does next, the
 * choice of sea (read for 3 s), the age's film (watched to the end), the age screen (read for 4 s), until the player swims in the new sea.
 * Every 0.25 s: the mode, whether the mouse steers the body, what words are on screen; a picture every 0.5 s.
 * Reports every span over 3 s with no control AND no new words.
 *   node tools/crossing.cjs [tier=0] [out=notes/screens/crossing]
 */
const path = require('path'), fs = require('fs'), { chromium } = require('playwright');
const TIER = +(process.argv[2] || 0), OUT = path.resolve(process.argv[3] || path.join(__dirname, '..', 'notes', 'screens', 'crossing'));
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }), bad = []; p.on('pageerror', (e) => bad.push(e.message));
  await p.goto('file:///' + path.join(__dirname, '..', 'dist', 'index.html').replace(/\\/g, '/') + '?mute&noblur'); await p.waitForSelector('body.ready');
  await p.evaluate(() => { localStorage.setItem('arms-race.intro', '1'); armsrace.begin('arrow', 'normal'); armsrace.set.cards = false; armsrace.show('play'); });
  await p.waitForTimeout(3000);
  await p.evaluate((t) => { const s = armsrace.sim; s.tier = t; s.sites[t] = 0; s.zoomLeft = 1; s.terror = null; s.growth = s.need - 1; }, TIER);
  const t0 = Date.now(), rows = []; let n = 0, readUntil = 0, last = '', clicked = {};
  // The last bite: the player's own growth crosses the line (gain is what eating calls).
  await p.evaluate(() => { const s = armsrace.sim; s.gain(3, true); if (!s.fork) { s.growth = s.need; s.checkGrow(); } });
  while (Date.now() - t0 < 120000) {
    const t = (Date.now() - t0) / 1000;
    const r = await p.evaluate(() => {
      const A = armsrace, s = A.sim, vis = (id) => { const e = document.getElementById(id); if (!e) return ''; const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05 && !e.hidden ? e.innerText.replace(/\s+/g, ' ').trim().slice(0, 140) : ''; };
      const words = ['banner', 'era', 'hint', 'f-ways', 'ag-title', 'ag-line', 'moment'].map(vis).filter(Boolean).join(' | ');
      return { mode: A.mode, tier: s.tier, fork: !!s.fork, zoom: +(s.zoomLeft ?? 0).toFixed(2), years: document.getElementById('h-when')?.innerText || '', words, x: Math.round(s.me.x), y: Math.round(s.me.y) };
    });
    r.t = +t.toFixed(2); rows.push(r);
    if (n % 2 === 0) await p.screenshot({ path: path.join(OUT, String(n / 2).padStart(3, '0') + '-' + r.mode + '.jpg'), type: 'jpeg', quality: 60 });
    n++;
    if (r.mode !== last) { last = r.mode; readUntil = Date.now() + ({ fork: 3000, age: 4000 }[r.mode] ?? 0); }
    if (Date.now() >= readUntil) {
      if (r.mode === 'fork' && !clicked.fork) { clicked.fork = 1; await p.locator('.way').first().click({ timeout: 3000 }).catch(() => {}); }
      else if (r.mode === 'age' && !clicked.age) { clicked.age = 1; await p.click('#ag-go', { timeout: 3000 }).catch(() => {}); }
      else if (r.mode === 'play' && r.tier !== TIER) { if (!clicked.swim) clicked.swim = r.t; if (r.t - clicked.swim > 4) break; }
      else if (r.mode === 'pause' || r.mode === 'ask') await p.keyboard.press('Escape');
    }
    if (r.mode === 'play') await p.mouse.move(800 + 300 * Math.cos(r.t), 450 + 200 * Math.sin(r.t));
    await p.waitForTimeout(Math.max(0, 250 - ((Date.now() - t0) / 1000 - t) * 1000));
  }
  await b.close();
  // Spans with no control and no new words.
  const spans = []; let from = null, words = null;
  for (const r of rows) {
    const control = r.mode === 'play' && !r.fork, film = r.mode === 'film';
    const fresh = r.words !== words; words = r.words;
    if (control || film || fresh) { if (from && r.t - from.t > 3) spans.push(`${from.t}s to ${r.t}s (${(r.t - from.t).toFixed(1)} s) in ${from.mode}: "${from.words.slice(0, 90)}"`); from = control || film ? null : r; }
    else if (!from) from = r;
  }
  const phases = []; for (const r of rows) { const k = r.mode + (r.fork ? '+fork' : ''); if (!phases.length || phases.at(-1).k !== k) phases.push({ k, from: r.t }); }
  phases.forEach((ph, i) => ph.secs = +((phases[i + 1]?.from ?? rows.at(-1).t) - ph.from).toFixed(2));
  fs.writeFileSync(path.join(OUT, 'rows.json'), JSON.stringify(rows, null, 0));
  const rep = { tier: TIER, phases: phases.map((p) => `${p.k} ${p.secs}s`), spans, pageErrors: bad }; fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(rep, null, 1)); console.log(JSON.stringify(rep, null, 1));
})().catch((e) => { console.log('stopped:', e.message); process.exit(1); });
