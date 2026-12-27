/** Round 172 (the stand-in: "Write the shot script as a repo tool"): the four turning points of a run, shot the same way in any build, to put a
 *  build beside an older one. Headless Chromium, muted, a fresh profile.
 *
 *    node tools/moments.cjs [--game <folder with dist/index.html>] [--out <folder>] [--tag now] [--phone] [--only colony,sea,giant,fall]
 *
 *  colony  the real colony moment: a new cell run, its opening moment let finish, then four divisions made and the fifth cell joined
 *          (Deep.div = 4, cells = 4, apply([], true): the call the division screen makes), so "A colony of 5" opens it. Shot 1.6 s into it.
 *  sea     the step into the second sea the game's own way: the first sea grown full, every screen answered (the way on, a moult skipped)
 *          until the Substrate War is in play. <tag>-sea.jpg 1.2 s into it, <tag>-sea-title.jpg with its title fully up, <tag>-sea-play.jpg
 *          1 s of play after control returns.
 *  giant   (builds with seaAt) Chengjiang, the giant's fight begun (sim.boutStart): <tag>-giant.jpg at the middle of the camera's shot,
 *          and <tag>-giant-10s.mp4 from the start, with <tag>-giant-mid.jpg its middle frame.
 *  fall    the same fight, the giant brought beside you and its last hit dealt (sim.harm): <tag>-fall.jpg at the middle of the shot,
 *          <tag>-fall-10s.mp4 from a second before the hit, <tag>-fall-mid.jpg its middle frame.
 *  Clips are timed screenshots joined by ffmpeg (each frame held as long as it was on screen), so a slow headless page still plays at its pace.
 *  --phone shoots at 844x390 with touch, and names files <tag>-<moment>-phone. One browser at a time; no sound. */
const { chromium } = require('playwright'), { pathToFileURL } = require('url'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const G = path.resolve(arg('game', path.join(__dirname, '..'))), O = path.resolve(arg('out', path.join(__dirname, '..', 'notes', 'moments'))), TAG = arg('tag', 'now'), PHONE = process.argv.includes('--phone');
const ONLY = arg('only', 'colony,sea,giant,fall').split(',');
const CH = process.env.CHROME ?? 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe';
const vp = PHONE ? { width: 844, height: 390 } : { width: 960, height: 540 }, sfx = PHONE ? '-phone' : '';
fs.mkdirSync(O, { recursive: true });
const shot = (p, name) => p.screenshot({ path: path.join(O, `${TAG}-${name}${sfx}.jpg`), type: 'jpeg', quality: 85 });
async function page(b) { const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, ...(PHONE ? { isMobile: true, hasTouch: true } : {}) }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('arms-race.intro', '1'); localStorage.setItem('arms-race.meta', JSON.stringify({ tasted: 1, runs: 3, deep: 1 })); for (const f of ['cambrian', 'ordovician', 'a_garden', 'intro']) localStorage.setItem('arms-race.film.' + f, '1'); });
  await p.goto(pathToFileURL(path.join(G, 'dist', 'index.html')).href + '?mute&noblur'); await p.waitForTimeout(2500); return { p, ctx, errs }; }
/** Waits until fn() in the page is true, up to ms. */
async function until(p, fn, ms = 20000, arg) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(fn, arg)) return true; await p.waitForTimeout(120); } return false; }
/** Ten seconds of the page as timed screenshots, joined into an mp4, and its middle frame as a still. */
async function film(p, name, secs = 10) { const dir = path.join(O, `frames-${name}`); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir); const t0 = Date.now(), at = []; while (Date.now() - t0 < secs * 1000) { const f = path.join(dir, `f${String(at.length).padStart(4, '0')}.jpg`).replace(/\\/g, '/'); await p.screenshot({ path: f, type: 'jpeg', quality: 80 }); at.push([f, Date.now()]); }
  const list = at.map(([f, t], i) => `file '${f}'\nduration ${(((at[i + 1]?.[1] ?? t0 + secs * 1000) - t) / 1000).toFixed(3)}`).join('\n') + `\nfile '${at.at(-1)[0]}'\n`; fs.writeFileSync(path.join(dir, 'list.txt'), list);
  const mp4 = path.join(O, `${TAG}-${name}-10s.mp4`); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-vf', 'fps=15,format=yuv420p', '-c:v', 'libx264', '-crf', '26', mp4]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(secs / 2), '-i', mp4, '-frames:v', '1', '-q:v', '3', path.join(O, `${TAG}-${name}-mid.jpg`)]); fs.rmSync(dir, { recursive: true, force: true }); return at.length; }
/** Answers whatever screen is up between seas: a film ends, a moult is skipped, the way on or the main button is pressed. */
const answer = () => { const A = window.armsrace, s = A.sim, vis = (u) => u && !u.hidden && u.getClientRects().length; if (A.mode === 'film') document.getElementById('film-v')?.dispatchEvent(new Event('ended'));
  if (A.mode === 'shed' || vis(document.getElementById('shed'))) { document.getElementById('sh-skip')?.click(); return; }
  for (const sc of document.querySelectorAll('section.screen, #deep-ui')) { if (['play', 'hud', 'title'].includes(sc.id) || !vis(sc)) continue; const bt = sc.querySelector('button.way:not([disabled]), button.main:not([disabled])') ?? [...sc.querySelectorAll('button:not([disabled])')].find((x) => vis(x) && !/back|quit|title|skip/i.test(x.id)); bt?.click(); } };
(async () => { const b = await chromium.launch({ headless: true, executablePath: CH, args: ['--mute-audio'] }); const out = {};
  if (ONLY.includes('colony')) { const { p, ctx, errs } = await page(b);
    for (const s of ['#t-cell', '#hub-new', '#cs-go']) { await p.evaluate((q) => document.querySelector(q)?.click(), s); await p.waitForTimeout(800); }
    await until(p, () => window.armsrace.mode === 'deep' && !!window.armsrace.deep); await p.waitForTimeout(2500); await p.evaluate(() => { const u = document.querySelector('#deep-ui'); if (u && !u.hidden) (u.querySelector('button.main') ?? u.querySelector('button'))?.click(); });
    await until(p, () => !window.armsrace.dview.beat, 20000); await p.evaluate(() => { const d = window.armsrace.deep; window.armsrace.dview.sayT = 0; d.div = 4; d.cells = 4; d.apply([], true); });
    const ok = await until(p, () => { const B = window.armsrace.dview.beat; return B?.k === 'colony' && B.t >= 1.6; }, 20000); await shot(p, 'colony');
    out.colony = { ok, cells: await p.evaluate(() => window.armsrace.deep.cells), errs: errs.slice(0, 2) }; await ctx.close(); }
  if (ONLY.includes('sea')) { const { p, ctx, errs } = await page(b);
    await p.evaluate(() => { const A = window.armsrace; if (A.seaAt) A.seaAt(0, 1); else { document.getElementById('t-new').click(); document.getElementById('s-go').click(); } });
    await until(p, () => window.armsrace.mode === 'play'); await p.waitForTimeout(1500); const t0 = await p.evaluate(() => window.armsrace.sim.tier);
    for (let i = 0; i < 480; i++) { const t = await p.evaluate((ans) => { const A = window.armsrace, s = A.sim; if (A.mode === 'play' && !s.fork && (!s.bout || s.bout.end)) { if (s.growth <= s.need) s.growth = s.need + 1; s.checkGrow(); } if (s.bout && !s.bout.end) { const n = s.npcs.find((q) => q.id === s.bout.id); if (n) s.harm(n, n.hp * 40 + 50, true, 0); } new Function(ans)(); return A.mode === 'play' ? s.tier : -1; }, `(${answer})()`); if (t > t0) break; await p.waitForTimeout(250); }
    /* round 173: three frames of the new sea, in the order they come: <tag>-sea 1.2 s in; <tag>-sea-title with its title fully up (a film title
     * inside the shot 2 s after it begins, the old band 0.8 s after); <tag>-sea-play 1 s of the sea's own clock after control returns (the sim
     * stands still through a held shot, so in both builds that is 1 s of play). Screens between (a moult, a place's card) are answered. */
    const w0 = Date.now(), simT0 = await p.evaluate(() => window.armsrace.sim.time); let st = null, goAt = 0; const due = { sea: 1, title: 1, play: 1, back: 1 }; let hintAt = null;
    while ((due.sea || due.title || due.play || due.back) && Date.now() - w0 < 25000) { await p.waitForTimeout(100);
      const s = await p.evaluate((ans) => { const A = window.armsrace, el = document.getElementById('era'); if (A.mode !== 'play' && A.mode !== 'film') new Function(ans)(); return { mode: A.mode, t: A.sim.time, go: el.classList.contains('go'), film: el.classList.contains('film') }; }, `(${answer})()`);
      if (s.go && !goAt) goAt = Date.now(); const now = Date.now() - w0;
      if (due.sea && now >= 1200) { due.sea = 0; await shot(p, 'sea'); st = await p.evaluate(() => window.armsrace.shot ?? null); }
      if (due.title && goAt && Date.now() - goAt >= (s.film ? 2000 : 800)) { due.title = 0; await shot(p, 'sea-title'); }
      if (due.play && s.mode === 'play' && s.t >= simT0 + 1) { due.play = 0; await shot(p, 'sea-play'); }
      /* <tag>-sea-back: 3.5 s of play after control returns, the panels back; and when the first hint came, on the sea's clock */
      if (due.back && s.mode === 'play' && s.t >= simT0 + 3.5) { due.back = 0; await shot(p, 'sea-back'); }
      if (hintAt === null && await p.evaluate(() => document.getElementById('hint').classList.contains('on'))) hintAt = { wall: (Date.now() - w0) / 1000, play: +(s.t - simT0).toFixed(2), afterTitle: goAt ? (Date.now() - goAt) / 1000 : null }; }
    for (let i = 0; i < 60 && hintAt === null; i++) { await p.waitForTimeout(250); if (await p.evaluate(() => document.getElementById('hint').classList.contains('on'))) hintAt = { wall: (Date.now() - w0) / 1000, play: +((await p.evaluate(() => window.armsrace.sim.time)) - simT0).toFixed(2) }; }
    out.sea = { tier: await p.evaluate(() => window.armsrace.sim.tier), shot: st, firstHint: hintAt, errs: errs.slice(0, 2) }; await ctx.close(); }
  const fight = async (p) => { await p.evaluate(() => window.armsrace.seaAt(2, 0)); await until(p, () => window.armsrace.mode === 'play'); await p.waitForTimeout(2000); await p.evaluate(() => { window.armsrace.steer(true); window.armsrace.sim.boutStart(); }); };
  const kill = (p) => p.evaluate(() => { const s = window.armsrace.sim, n = s.npcs.find((q) => q.id === s.bout?.id); if (n) { n.x = s.me.x + 260; n.y = s.me.y; s.harm(n, n.hp * 40 + 50, true, 0); } });
  if (ONLY.includes('giant')) { { const { p, ctx } = await page(b); await fight(p); await until(p, () => { const h = window.armsrace.shot; return h?.k === 'giant' && h.t >= h.T / 2; }); await shot(p, 'giant'); out.giant = { shot: await p.evaluate(() => window.armsrace.shot) }; await ctx.close(); }
    { const { p, ctx } = await page(b); await p.evaluate(() => window.armsrace.seaAt(2, 0)); await until(p, () => window.armsrace.mode === 'play'); await p.waitForTimeout(2000); setTimeout(() => p.evaluate(() => { window.armsrace.steer(true); window.armsrace.sim.boutStart(); }).catch(() => {}), 300); out.giant.frames = await film(p, 'giant'); await ctx.close(); } }
  if (ONLY.includes('fall')) { { const { p, ctx } = await page(b); await fight(p); await p.waitForTimeout(2500); await kill(p); await until(p, () => { const h = window.armsrace.shot; return h?.k === 'fall' && h.t >= h.T * 0.45; }); await shot(p, 'fall'); out.fall = { shot: await p.evaluate(() => window.armsrace.shot) }; await ctx.close(); }
    { const { p, ctx } = await page(b); await fight(p); await p.waitForTimeout(2500); setTimeout(() => kill(p).catch(() => {}), 1000); out.fall.frames = await film(p, 'fall'); await ctx.close(); } }
  await b.close(); console.log(JSON.stringify(out)); })();
