/**
 * Round 79 (R78a, the critic: "I lost it in a pale blob under rings, clouds and five floating labels"): how much lies on top of your own
 * animal in play. The same built body (the walk's: arrow worm, its parts, armsrace.design()) is put in three seas the critic named, the
 * first sea, the mud floor (s01a) and Linyi (s06c), and the game's own bot plays it (armsrace.step(n, true), as the walk does). Three
 * times a sea, it measures, in the real drawn frame:
 *   hud    the share of your animal's box under the HUD (health, eaten bar, DNA, the hint, the notes at the top right)
 *   fxOn   effects (rings, clouds, sparks, waves) drawn ON TOP of your animal: their circle meets its box and they are drawn after it
 *          (round 78 and before: every effect is; round 79: none, they are drawn under it; DrawScene.fxUnder says which build it is)
 *   words  floating words whose middle is on your animal's box, and words near it (within 160 px)
 *   y      where its middle sits, as a share of the screen's height
 * and shoots the frame. Nothing is staged: the bot plays; the seas are entered the way the walk enters them (a saved game loaded).
 *   node tools/cover79.cjs <out folder> <prefix> [dist folder or -] [width height]      (muted, hidden, one browser)
 */
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), { pathToFileURL } = require('url');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || '.', PRE = process.argv[3] || 'x', DIST = process.argv[4] && process.argv[4] !== '-' ? process.argv[4] : path.join(G, 'dist');
const VW = +(process.argv[5] || 1600), VH = +(process.argv[6] || 900);
const SEAS = [{ key: 'first-sea', t: 0, site: 0 }, { key: 'mud-floor', t: 1, site: 0 }, { key: 'linyi', t: 6, site: 2 }];
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  const out = []; let bad = 0;
  for (const sea of SEAS) {
    const p = await b.newPage({ viewport: { width: VW, height: VH } }); p.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); });
    await p.goto(pathToFileURL(path.join(DIST, 'index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready'); await p.waitForTimeout(1500);
    await p.evaluate(async ([t, site]) => { armsrace.begin('arrow', 'normal'); armsrace.set.cards = false; document.getElementById('era').style.display = 'none'; const s = armsrace.sim.save(); s.tier = t; s.sites = armsrace.SITES.map(() => 0); s.sites[t] = site; s.giant = armsrace.SITES[t][site].giants[0]; s.answers = site ? { shell: 2, thorn: 2, toxin: 2 } : {}; s.growth = 30 + t * 10; s.dna = 40 + t * 45; s.gen = 2 + t * 2; await armsrace.load(s); const q = armsrace.sim; ['grasp', 'eye', 'spine', 'plate', 'flaps', 'feeler', 'gill', 'cone', 'shock', 'venom', 'siphon', 'probo', 'comb', 'tail', 'lateral', 'paddle', 'helmet', 'chamber'].slice(0, 5 + t * 2).forEach((k) => q.parts.add(k)); q.dna = 400; q.hatch(armsrace.design()); q.dna = 60; q.banked = 30; armsrace.step(60 * 10, true); if (armsrace.mode !== 'play') armsrace.show('play'); }, [sea.t, sea.site]);
    for (let i = 1; i <= 3; i++) {
      await p.evaluate(() => { armsrace.step(60 * 3, true); if (armsrace.mode === 'fork') document.querySelector('.way')?.click(); else if (armsrace.mode !== 'play') armsrace.show('play'); }); await p.waitForTimeout(180);
      const m = await p.evaluate(() => {
        const S = armsrace.scene, s = armsrace.sim, me = s.me, cv = S.cv, cr = cv.getBoundingClientRect(), k = cr.width / cv.width, pts = me.spine.map((q) => S.toScreen(q.x, q.y)), pad = me.len * 0.16 * S.z;
        const box = { l: Math.min(...pts.map((q) => q.x)) - pad, r: Math.max(...pts.map((q) => q.x)) + pad, t: Math.min(...pts.map((q) => q.y)) - pad, b: Math.max(...pts.map((q) => q.y)) + pad };
        const css = { l: cr.left + box.l * k, r: cr.left + box.r * k, t: cr.top + box.t * k, b: cr.top + box.b * k }, area = (css.r - css.l) * (css.b - css.t);
        // the HUD's visible boxes, cut to the animal's box, on a 4 px grid so overlaps are not counted twice
        const huds = [...document.querySelectorAll('#hud *, #hint, #toasts > *')].filter((e) => e.offsetParent && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.05 && e.children.length === 0 || (e.id === 'hint' && e.offsetParent)).map((e) => e.getBoundingClientRect()).filter((q) => q.width > 2 && q.height > 2);
        let under = 0, all = 0; for (let x = css.l; x < css.r; x += 4) for (let y = css.t; y < css.b; y += 4) { all++; if (huds.some((q) => x >= q.left && x <= q.right && y >= q.top && y <= q.bottom)) under++; }
        const mid = S.toScreen(me.spine[5].x, me.spine[5].y), meets = (f) => { const c = S.toScreen(f.x, f.y), r = (f.r || 20) * S.z * 1.4; return c.x + r > box.l && c.x - r < box.r && c.y + r > box.t && c.y - r < box.b; };
        const live = S.fx.filter((f) => f.t >= 0 && f.t < f.max), under79 = !!S.constructor.fxUnder;
        const fx = live.filter((f) => f.kind !== 'text' && meets(f)), words = live.filter((f) => f.kind === 'text'), wOn = words.filter((f) => { const c = S.toScreen(f.x, f.y); return c.x > box.l && c.x < box.r && c.y > box.t && c.y < box.b; }), wNear = words.filter((f) => { const c = S.toScreen(f.x, f.y); return Math.hypot(c.x - mid.x, c.y - mid.y) < (box.r - box.l) / 2 + 160 * S.z; });
        return { sea: s.T.key, hud: all ? under / all : 0, fxMeet: fx.length, fxOn: under79 ? 0 : fx.length, kinds: [...new Set(fx.map((f) => f.kind))], wordsOn: wOn.length, wordsNear: wNear.length, words: wNear.map((f) => f.text), y: mid.y / cv.height, boxPx: Math.round(area) };
      });
      const shot = `${PRE}-${VW}-${sea.key}-${i}.jpg`; await p.screenshot({ path: path.join(OUT, shot), type: 'jpeg', quality: 86 }); out.push({ seaKey: sea.key, i, shot, ...m });
      console.log(PRE, VW, sea.key, i, 'hud', (m.hud * 100).toFixed(0) + '%', 'fx on it', m.fxOn, '(meeting it', m.fxMeet, m.kinds.join(',') + ')', 'words on it', m.wordsOn, 'near', m.wordsNear, 'y', m.y.toFixed(2));
    }
    await p.close();
  }
  fs.writeFileSync(path.join(OUT, `${PRE}-${VW}-cover.json`), JSON.stringify(out, null, 1)); console.log('errors', bad); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
