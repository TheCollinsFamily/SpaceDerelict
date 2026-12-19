/** Prints a giant's state frame by frame in the built page: node tools/trace.cjs omnidens 7 */
const { chromium } = require('playwright'), path = require('path'), { pathToFileURL } = require('url'), [g, t] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto(pathToFileURL(path.join(__dirname, '..', 'dist/index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready');
  console.log(await p.evaluate(([g, t]) => {
    armsrace.begin('arrow', 'normal'); armsrace.set.cards = false; const s = armsrace.sim; armsrace.speed(0); s.tier = t; s.sites[t] = 0; s.growth = 100; s.zoomLeft = 1; s.npcs = []; s.me.y = 900; s.me.hp = 20; s.me.spine.forEach((q, i) => { q.x = s.me.x - i * 9; q.y = 900; });
    const n = s.spawn(g, s.me.x + 330, 840, true), out = []; n.a = Math.PI; n.state = 'hunt'; n.rest = 0.6; s.lay(n);
    for (let i = 0; i < 600; i++) { s.me.hurt = 9; armsrace.step(1); const l = [n.state, n.move, armsrace.mode, s.npcs.includes(n)].join(' '); if (out.at(-1)?.l !== l) out.push({ l, i, d: Math.hypot(n.x - s.me.x, n.y - s.me.y) | 0, len: n.len | 0, me: s.me.len | 0, peace: n.peace, hp: s.me.hp, dead: s.deadT }); }
    return out.map((x) => JSON.stringify(x)).join('\n');
  }, [g, +t])); await b.close();
})();
