/**
 * How fast the game draws, as a player gets it and with the moving blur off, in a hidden muted browser and in the hidden desktop window.
 *   node tools/fps.cjs
 */
const { chromium, _electron } = require('playwright'), path = require('path'), fs = require('fs'), os = require('os'), { pathToFileURL } = require('url'); const G = path.join(__dirname, '..');
const measure = (p) => p.evaluate(async () => {
  const run = async (ms) => { let n = 0, worst = 0, last = performance.now(); const a = last; await new Promise((ok) => { const f = () => { const t = performance.now(); worst = Math.max(worst, t - last); last = t; n++; t - a > ms ? ok() : requestAnimationFrame(f); }; requestAnimationFrame(f); }); return { fps: +(n / ms * 1000).toFixed(1), worstMs: Math.round(worst) }; };
  const title = await run(2000); armsrace.begin('arrow', 'normal'); { const s = armsrace.sim.save(); s.tier = 5; s.growth = 40; await armsrace.load(s); armsrace.sim.me.hurt = 1e6; } await new Promise((ok) => setTimeout(ok, 1500)); const play = await run(3000);
  return { title, play, canvas: [document.querySelector('canvas').width, document.querySelector('canvas').height], hidden: document.hidden };
});
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
  for (const [w, h] of [[1600, 900], [2560, 1440]]) for (const q of ['?mute', '?mute&noblur']) { const p = await b.newPage({ viewport: { width: w, height: h } }); await p.goto(pathToFileURL(path.join(G, 'dist/index.html')).href + q); await p.waitForSelector('body.ready'); console.log('browser', w, q, JSON.stringify(await measure(p))); await p.close(); }
  await b.close();
  const app = await _electron.launch({ args: [G], cwd: G, executablePath: path.join(G, 'node_modules/electron/dist/electron.exe'), env: { ...process.env, ARMS_RACE_USER_DATA: fs.mkdtempSync(path.join(os.tmpdir(), 'arms-race-')), ARMS_RACE_HIDDEN: '1' } });
  const p = await app.firstWindow(); await p.waitForSelector('body.ready'); console.log('desktop, hidden', JSON.stringify(await measure(p))); await app.close();
})().catch((e) => { console.log(e.message); process.exit(1); });
