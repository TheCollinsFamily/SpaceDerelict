/**
 * The screens a player meets most, at the Steam Deck's 1280 x 800, in a hidden, muted browser:
 * the start screen (with the bot's sea behind it), the first mutation, the sea, the editor, the sea choice with a part pointed at,
 * and the age screen. Pictures into notes/screens/deck-*.jpg (or the folder given).
 *   node tools/build.cjs && node tools/deck.cjs [outDir] [width] [height]
 */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(G, 'notes', 'screens'), W = +(process.argv[3] || 1280), H = +(process.argv[4] || 800);
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const bad = [], p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', (e) => bad.push(e.message));
  const shot = async (n) => { await p.screenshot({ path: path.join(OUT, `deck-${n}.jpg`), quality: 84, type: 'jpeg' }); console.log('shot', n); };
  const mode = (m) => p.waitForFunction((m) => armsrace.mode === m, m, { timeout: 9000 });
  try {
    await p.goto(pathToFileURL(path.join(G, 'dist/index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready');
    await p.evaluate(() => { localStorage.setItem('arms-race.intro', '1'); });
    await p.waitForTimeout(2000); if (await p.evaluate(() => armsrace.mode === 'film')) await p.keyboard.press('Space');
    await mode('title'); await shot('01-title');
    await p.click('#t-new'); await p.click('#hub-new') /* round 165: the stage's own front end */; await p.waitForTimeout(6000); await shot('02-start');
    await p.click('#s-less').catch(() => {}); await p.click('.plan[data-p=radio]').catch(() => {}); await p.click('#s-go'); await p.waitForTimeout(1200);
    if (await p.evaluate(() => armsrace.mode === 'draft')) { await shot('03-draft'); await p.locator('.pick').first().click(); }
    for (let i = 0; i < 20 && !(await p.evaluate(() => armsrace.mode === 'play')); i++) {
      const m = await p.evaluate(() => armsrace.mode);
      if (m === 'film') await p.mouse.click(W / 2, H / 2); else if (m === 'age') { await shot('04-age'); await p.click('#ag-go'); }
      await p.waitForTimeout(400);
    }
    await p.waitForTimeout(2500); await shot('05-sea');
    await p.evaluate(() => { const s = armsrace.sim; s.dna += 200; ['eye', 'spine', 'flaps'].forEach((k) => s.parts.add(k)); });
    await p.evaluate(() => { if (armsrace.mode !== 'play') (document.getElementById('a-no') || document.getElementById('p-go'))?.click(); });
    await p.evaluate(() => { const s = armsrace.sim; s.tier = 4; s.sites[4] = 0; s.growth = s.need - 1; armsrace.step(3); s.gain(3, true); });
    for (let i = 0, shed = 0; i < 120 && !(await p.evaluate(() => armsrace.mode === 'fork' || armsrace.mode === 'draft')); i++) { /* Jan 1 2027: the sea's end now passes a moult, dusk and its giant (rounds 149 on), so the bot plays on to the ways out as the full walk does */ const m = await p.evaluate(() => armsrace.mode); if (m === 'shed') { if (!shed++) { await p.waitForTimeout(700); await shot('06b-moult'); } await p.click('#sh-skip'); } else if (m === 'event') await p.locator('#ev-box .rpk').first().click(); else if (m === 'card') await p.keyboard.press('Space'); else if (m === 'play') await p.evaluate(() => { const q = armsrace.sim; q.me.hp = q.me.st.hp; for (let k = 0; k < 20 && armsrace.mode === 'play' && !q.fork; k++) armsrace.step(30, true, true); }); await p.waitForTimeout(200); }
    if (await p.evaluate(() => armsrace.mode === 'draft')) { await p.locator('.pick').first().click(); await p.waitForTimeout(800); }
    if (await p.evaluate(() => armsrace.mode === 'fork')) {
      await p.waitForTimeout(1500); await shot('07-seas');
      const c = p.locator('.way .got canvas').first(); if (await c.count()) { await c.hover(); await p.waitForTimeout(300); await shot('08-seas-pointed'); }
    } else bad.push('no sea choice reached, mode ' + await p.evaluate(() => armsrace.mode));
  } catch (e) { bad.push('stopped: ' + e.message.slice(0, 300)); }
  await b.close();
  console.log(bad.length ? 'PROBLEMS\n' + bad.join('\n') : 'no page errors');
})();
