/**
 * Photographs animals turning round, frame by frame, with the game's own rules and drawing: one row an animal, time left to right.
 *   node tools/build.cjs && node tools/turns.cjs out.png anomalocaris,olenoides,...     (or "me" for your own body, "me:moll" for a first animal)
 */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), http = require('http');
const D = path.join(__dirname, '..', 'dist'), [out, list] = process.argv.slice(2);
(async () => {
  const srv = http.createServer((q, s) => { const f = path.join(D, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(D) || !fs.existsSync(f)) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' }[path.extname(f)] }); fs.createReadStream(f).pipe(s); }).listen(0, '127.0.0.1'); await new Promise((ok) => srv.once('listening', ok));
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] }), p = await b.newPage(); p.on('pageerror', (e) => console.log('ERROR', e.message));
  await p.goto(`http://127.0.0.1:${srv.address().port}/?mute&noblur`); await p.waitForSelector('body.ready');
  const url = await p.evaluate(async (ids) => {
    const A = armsrace, W = 180, H = 150, N = 11, cv = document.createElement('canvas'); cv.width = W * N; cv.height = H * ids.length; const c = cv.getContext('2d'); c.fillStyle = '#1c5f74'; c.fillRect(0, 0, cv.width, cv.height);
    for (let r = 0; r < ids.length; r++) {
      const id = ids[r], mine = id.startsWith('me'), plan = id.split(':')[1]; A.begin(plan ?? 'arrow', 'easy'); A.sim.populateFood = () => {}; A.sim.food = []; const s = A.sim, dt = 1 / 60; s.tier = 4; A.show('pause');
      if (mine && !plan) { const g = A.clone(s.me.g); delete g.first; s.me.g = g; } await A.art(mine ? (plan ? [A.PLAN[plan].beast] : []) : [id]);
      let n, b; if (mine) { b = s.me; } else { n = s.spawn(id, 0, 0); n.a = 0; n.len = 150; n.d = n.roll = 1; n.y = n.b.life === 'crawl' ? 560 : 0; s.lay(n); s.me.x = 5000; s.me.y = 0; }
      const step = (k, dir) => { for (let i = 0; i < k; i++) { if (mine) { s.npcs = []; s.step(dt, { dx: dir, dy: dir < 0 ? 0.08 : 0, dash: false, shock: false }); } else { n.t = 99; n.state = 'calm'; n.peace = 99; n.prey = undefined; n.tx = n.x + dir * 400; n.ty = n.y + (dir < 0 ? 30 : 0); s.stepNpc(n, dt); } } }; step(90, 1);
      for (let f = 0; f < N; f++) { const o = mine ? b : n; c.save(); c.beginPath(); c.rect(f * W, r * H, W, H); c.clip(); c.translate(f * W + W / 2, r * H + H / 2); const k = mine ? 120 / b.len : 0.85; c.scale(k, k); c.translate(-o.x, -o.y); const S = Object.assign(Object.create(A.scene), { c }); mine ? S.kin(b, s.tier) : S.npc(n); c.restore(); step(8, -1); }
    }
    return cv.toDataURL('image/png');
  }, list.split(','));
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); await b.close(); srv.close(); console.log('wrote', out);
})();
