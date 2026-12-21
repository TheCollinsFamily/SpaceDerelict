/**
 * The moves between ages as a player meets them: outgrow a sea, choose the next (new parts marked in gold), the age's film the first time,
 * then the age screen, then the sea. node tools/ages.cjs [out folder]. Hidden and muted. Pictures 99-age-*.jpg.
 */
const path = require('path'), { chromium } = require('playwright'), out = path.resolve(process.argv[2] || path.join(__dirname, '..', 'notes', 'screens'));
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: 1600, height: 900 } }); let errs = 0; const bad = []; p.on('pageerror', (e) => { errs++; console.log('PAGE ERROR', e.message); });
  await p.goto('file:///' + path.join(__dirname, '..', 'dist', 'index.html').replace(/\\/g, '/') + '?mute&noblur'); await p.waitForSelector('body.ready');
  const mode = (m, t = 12000) => p.waitForFunction((m) => armsrace.mode === m, m, { timeout: t }).catch(async () => { throw new Error('waited for ' + m + ', still ' + await p.evaluate(() => armsrace.mode + ' tier ' + armsrace.sim.tier + ' growth ' + Math.round(armsrace.sim.growth) + '/' + Math.round(armsrace.sim.need) + ' fork ' + !!armsrace.sim.fork + ' shore ' + armsrace.sim.shore)); }), shot = async (f) => { await p.waitForTimeout(600); await p.screenshot({ path: path.join(out, '99-age-' + f + '.jpg'), type: 'jpeg', quality: 84 }); console.log('shot', f); };
  await p.evaluate(() => { localStorage.setItem('arms-race.intro', '1'); armsrace.begin('arrow', 'normal'); armsrace.set.cards = false; document.getElementById('era').style.display = 'none'; armsrace.show('play'); });
  const outgrow = (tier) => p.evaluate((tier) => { const s = armsrace.sim; s.tier = tier; s.sites[tier] = 0; s.zoomLeft = 1; s.terror = null; s.growth = s.need - 1; armsrace.step(3); s.gain(3, true); if (!s.fork) { s.growth = s.need; s.checkGrow(); } }, tier);
  for (const [tier, film, name] of [[0, 'a_burrow', 'burrow'], [1, 'a_eyes', 'eyes'], [3, null, 'none']]) {
    await outgrow(tier); await mode('fork'); await p.waitForTimeout(1500); await shot(name + '-1-fork');
    const gold = await p.$$eval('.way .got canvas.new', (x) => x.length), dawn = await p.$$eval('.way .dawn', (x) => x.length); console.log(name, 'new parts marked', gold, 'age lines', dawn);
    await p.locator('.way').first().click();
    if (film) { await mode('film'); const src = await p.evaluate(() => document.getElementById('film-v').src); if (!src.includes(film)) bad.push(name + ': film ' + src); await p.waitForTimeout(5000); await shot(name + '-2-film'); await p.mouse.click(800, 450); await mode('age'); await p.waitForTimeout(500); await shot(name + '-3-age'); const n = await p.$$eval('#ag-parts .part', (x) => x.length); console.log(name, 'age screen', await p.textContent('#ag-title'), n, 'parts'); if (n < 4) bad.push(name + ': only ' + n + ' parts on the age screen'); await p.click('#ag-go'); await mode('play'); }
    else { await mode('play', 4000).catch(() => bad.push('no age, but did not go straight to play: ' + p.url())); if (gold || dawn) bad.push('a step inside one age marked parts as new'); }
  }
  // Seen once, a film is not forced again: the age screen comes straight, with a button to watch it.
  await p.evaluate(() => { const s = armsrace.sim; s.tier = 0; s.sites[0] = 0; }); await outgrow(0); await mode('fork'); await p.waitForTimeout(900); await p.locator('.way').first().click(); await mode('age'); if (!(await p.isVisible('#ag-film'))) bad.push('no button to watch the film again'); await shot('burrow-4-again'); await p.click('#ag-go'); await mode('play');
  // Into the Ordovician from the shore: its film the first time, then the age screen.
  await p.evaluate(() => { const s = armsrace.sim; s.tier = 7; s.sites[7] = 0; s.zoomLeft = 1; s.terror = null; s.ashore = true; s.onward(); }); await mode('fork'); await p.waitForTimeout(1500); await shot('ord-1-fork'); await p.locator('.way').first().click(); await mode('film'); await p.waitForTimeout(4000); await shot('ord-2-film'); await p.mouse.click(800, 450); await mode('age'); await p.waitForTimeout(500); await shot('ord-3-age'); console.log('ord age screen', await p.textContent('#ag-title'), await p.$$eval('#ag-parts .part', (x) => x.length), 'parts'); await p.click('#ag-go'); await mode('play');
  // In the garden, nothing from a later age drops.
  const drops = await p.evaluate(() => { const s = armsrace.sim; s.tier = 0; s.sites[0] = 0; s.npcs = []; s.populate(true); s.food = s.food.filter((f) => f.kind !== 'part'); for (let i = 0; i < 25; i++) { const n = s.npcs.find((q) => q.hp > 0 && q.b.life !== 'fixed'); if (!n) break; n.x = s.me.x + 40; n.y = s.me.y; s.harm(n, 999, true, 0); s.step(1 / 60, { dx: 0, dy: 0, dash: false, shock: false }); } return s.food.filter((f) => f.kind === 'part').map((f) => f.part); });
  console.log('garden drops', drops.join(' '));
  console.log(bad.length ? 'PROBLEMS\n' + bad.join('\n') : 'ok', 'errors', errs); await b.close();
})();
