/**
 * The harvest for the narrator: plays the screens that read words aloud (src/read.ts), in a hidden, muted browser, and writes every
 * sentence the game asked to be read into tools/art/read-heard.json (added to what earlier walks heard), so that
 * `node tools/art/voice.cjs` makes a narrator file for each. Nothing is heard: ?mute, --mute-audio, and speechSynthesis taken away.
 *   node tools/readwalk.cjs            (builds first; `node tools/art/voice.cjs --walk` runs it and then makes the files)
 * What it plays: every animal on the start screen (all opened), the cell-run picker (every cell, every water), first life and the cell
 * from every origin with the test pilot (every card on the way clicked for real), and the cell runs from every cell.
 */
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), { spawnSync } = require('child_process');
const G = path.join(__dirname, '..'), OUT = path.join(__dirname, 'art', 'read-heard.json');
const ORIGINS = ['rna', 'metab', 'lipid', 'vent', 'clay', 'pyrite', 'pond', 'soup', 'tide', 'space'];
(async () => {
  if (spawnSync(process.execPath, [path.join(G, 'tools', 'build.cjs')], { stdio: 'inherit', cwd: G }).status) throw new Error('build failed');
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  const heard = new Set(fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : []), before = heard.size, missed = new Set(); let errs = 0;
  const fresh = async () => {
    const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
    await ctx.addInitScript(() => { try { Object.defineProperty(window, 'speechSynthesis', { value: undefined }); } catch { /* none */ } localStorage.setItem('arms-race.intro', '1'); });
    const p = await ctx.newPage(); p.on('pageerror', (e) => { errs++; console.log('PAGE ERROR', e.message); });
    await p.goto('file:///' + path.join(G, 'dist', 'index.html').replace(/\\/g, '/') + '?mute&noblur'); await p.waitForSelector('body.ready');
    return { p, ctx };
  };
  const take = async (p) => { const got = await p.evaluate(() => [...(window.armsraceRead?.heard ?? [])]); for (const s of got) heard.add(s); for (const s of await p.evaluate(() => [...(window.armsraceRead?.missed ?? [])])) missed.add(s); return got.length; };
  /** The pilot plays until a card is up (then its main button is clicked), the stage ends, or n steps have gone by. */
  const drive = (p, n) => p.evaluate((n) => new Promise((res) => { const A = armsrace; let i = 0; const go = () => { const d = A.deep; if (A.mode !== 'deep' || !d) return res(A.mode); if (!document.getElementById('deep-ui').hidden) return res('card'); for (let j = 0; j < 240 && !d.done; j++) { d.step(1 / 60, A.deepPilot(d)); i++; } if (i > n) return res('steps'); setTimeout(go, 0); }; go(); }), n);
  const click = async (p) => p.evaluate(() => { const ui = document.getElementById('deep-ui'); const fit = ui.querySelector('.fit-parts button[data-k]:not(.on):not([data-k=colony]), .dv-chip.part:not(.on)'); /* round 59: and an organelle grown */ ui.querySelector('.dv-chip.org.can')?.click(); if (fit) fit.click(); const bt = ui.querySelector('nav button.main') || ui.querySelector('#dg-on') || ui.querySelector('nav button') || ui.querySelector('button'); const h = ui.querySelector('h2')?.textContent; bt?.click(); return h; });
  const play = async (p, cards) => { for (let k = 0; k < cards; k++) { const r = await drive(p, 60 * 240); if (r === 'card') { await p.waitForTimeout(120); console.log('  card', await click(p)); await p.waitForTimeout(250); } else if (r !== 'steps') { console.log('  ->', r); break; } } };

  // 1. The start screen: every animal, all opened.
  { const { p, ctx } = await fresh();
    await p.click('#t-new'); await p.click('#hub-new') /* round 165: the stage's own front end */; await p.waitForTimeout(400);
    const ids = await p.evaluate(() => [...document.querySelectorAll('.plan[data-p]')].map((b) => b.dataset.p)); await p.evaluate((ids) => { armsrace.meta.starts = ids; armsrace.show('title'); }, ids);
    await p.click('#t-new'); await p.click('#hub-new') /* round 165: the stage's own front end */; await p.waitForTimeout(400);
    for (const id of ids) { await p.click(`.plan[data-p="${id}"]`).catch(() => {}); await p.waitForTimeout(60); }
    console.log('start screen: ' + ids.length + ' animals, ' + await take(p) + ' sentences'); await ctx.close(); }
  // 2. First life and the cell, from every origin.
  for (const o of ORIGINS) { const { p, ctx } = await fresh();
    await p.evaluate(() => { const A = armsrace; A.begin('arrow', 'normal', 0); A.set.cards = false; A.show('play'); });
    if (o === ORIGINS[0]) { await p.evaluate(() => armsrace.show('title')); await p.click('#t-life'); await p.waitForTimeout(2500); }
    await p.evaluate((o) => armsrace.deepAt(0, o, false), o); await p.waitForTimeout(200); await play(p, 30);
    console.log('origin ' + o + ': ' + await take(p) + ' sentences'); await ctx.close(); }
  // 3. The cell runs: the picker (every cell and water pointed at, shut and open), then a run from each cell.
  const OPEN = ['plain', 'crowned', 'armoured', 'swift', 'sunproof', 'hunter', 'quick'];
  { const q = await fresh(); await q.p.evaluate(() => { armsrace.meta.cell = { runs: 1, wins: 0, deeds: { coleps: 1 }, open: ['plain'], top: 0, best: {} }; }); await q.p.click('#t-cell'); await q.p.click('#hub-new'); await q.p.waitForTimeout(2500);
    for (const s of await q.p.evaluate(() => [...document.querySelectorAll('#deep-ui .strain[data-s]')].map((b) => b.dataset.s))) { await q.p.click(`#deep-ui .strain[data-s="${s}"]`).catch(() => {}); await q.p.waitForTimeout(60); }
    console.log('cell picker, all shut: ' + await take(q.p) + ' sentences'); await q.ctx.close(); }
  { const { p, ctx } = await fresh();
    await p.evaluate((OPEN) => { const A = armsrace; A.meta.cell = { ...(A.meta.cell ?? {}), deeds: {}, runs: 3, wins: 1, open: OPEN, top: 5, level: 0, best: { 0: 95 } }; }, OPEN);
    await p.click('#t-cell'); await p.click('#hub-new') /* round 165 */; await p.waitForTimeout(2500);
    const strains = await p.evaluate(() => [...document.querySelectorAll('#deep-ui .strain[data-s]')].map((b) => b.dataset.s));
    for (const s of strains) { await p.click(`#deep-ui .strain[data-s="${s}"]`).catch(() => {}); await p.waitForTimeout(60); }
    for (let i = 0; i < 6; i++) { await p.click('#cw-more').catch(() => {}); await p.waitForTimeout(40); } for (let i = 0; i < 6; i++) { await p.click('#cw-less').catch(() => {}); await p.waitForTimeout(40); }
    console.log('cell picker: ' + strains.join(' ') + ', ' + await take(p) + ' sentences'); await ctx.close();
    for (const s of strains) { const { p, ctx } = await fresh();
      await p.evaluate((OPEN) => { const A = armsrace; A.meta.cell = { ...(A.meta.cell ?? {}), deeds: {}, runs: 3, wins: 1, open: OPEN, top: 5, level: 0, best: { 0: 95 } }; }, OPEN);
      await p.click('#t-cell'); await p.click('#hub-new') /* round 165 */; await p.waitForTimeout(2500); await p.click(`#deep-ui .strain[data-s="${s}"]`).catch(() => {}); await p.click('#cr-go').catch(() => {}); await p.waitForTimeout(300);
      await play(p, 30); console.log('cell run ' + s + ': ' + await take(p) + ' sentences'); await ctx.close(); }
  }
  await b.close();
  fs.writeFileSync(OUT, JSON.stringify([...heard].sort(), null, 1) + '\n');
  console.log(`heard ${heard.size} sentences (${heard.size - before} new), page errors ${errs}`);
  // What the game had no narrator file for while it played (none, once `node tools/art/voice.cjs` has made the new ones).
  console.log(`no narrator file for ${missed.size} of them${missed.size ? ':\n  ' + [...missed].slice(0, 60).join('\n  ') : ''}`);
})().catch((e) => { console.log('WALK FAILED', e.message); process.exit(1); });
