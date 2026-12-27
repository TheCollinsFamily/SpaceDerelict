/**
 * How long Hatch takes on a first visit: a fresh profile each time (the intro film plays and is skipped like a stranger skips it, or
 * watched), then the time from the click on Hatch to the draft. Also counts the pictures and bytes fetched in that wait.
 *   node tools/hatch.cjs [times=3] [watch|skip]
 */
const { chromium } = require('playwright'), path = require('path'), { spawn, spawnSync } = require('child_process');
const G = path.join(__dirname, '..'), N = +(process.argv[2] || 3), HOW = process.argv[3] || 'watch';
(async () => {
  const srv = spawn('npm start -- --quiet', { cwd: G, shell: true, windowsHide: true });
  await new Promise((ok, no) => { srv.stdout.on('data', (d) => { if (/127\.0\.0\.1|localhost/.test(String(d))) ok(); }); setTimeout(() => no(new Error('npm start never said where it is serving')), 15000); });
  const out = [];
  for (let i = 0; i < N; i++) {
    const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
    const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); let bytes = 0, files = 0, counting = false;
    p.on('response', async (r) => { if (!counting) return; files++; try { bytes += (await r.body()).length; } catch {} });
    const t0 = Date.now(); await p.goto('http://127.0.0.1:5201/?mute'); await p.waitForSelector('body.ready', { timeout: 30000 });
    const ready = Date.now() - t0;
    if (HOW === 'skip') { await p.waitForTimeout(1500); await p.keyboard.press('Space'); }
    await p.waitForFunction(() => armsrace.mode === 'title', null, { timeout: 120000 }); const title = Date.now() - t0;
    await p.click('#t-new'); await p.click('#hub-new') /* round 165: the stage's own front end */; await p.waitForFunction(() => armsrace.mode === 'start'); await p.waitForTimeout(4000); /* reads the start screen */
    counting = true; const c0 = Date.now(); if (HOW === 'evalclick') await p.evaluate(() => document.getElementById('s-go').click()); else await p.click('#s-go', { timeout: 60000 });
    await p.waitForFunction(() => armsrace.mode === 'draft', null, { timeout: 120000 }); const wait = Date.now() - c0; counting = false;
    out.push({ ready, title, hatch: wait, files, kb: Math.round(bytes / 1024) }); console.log(JSON.stringify(out.at(-1)));
    await b.close();
  }
  spawnSync('taskkill', ['/PID', String(srv.pid), '/T', '/F'], { windowsHide: true });
  const h = out.map((o) => o.hatch).sort((a, b) => a - b); console.log('hatch ms median', h[h.length >> 1], 'max', h.at(-1));
})().catch((e) => { console.log('stopped:', e.message); process.exit(1); });
