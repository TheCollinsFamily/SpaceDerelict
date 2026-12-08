/**
 * Screenshot beat for two points of a playtester's mail (Dec 8 2026):
 *  - "Height levels should be easier to see - the rear of a block that has a cliff could have a darker shading like
 *    the lighter colour on the front" (src/render/backEdge.ts): one creeped roof whose ground drops away behind it,
 *    drawn three ways, ?backEdge=off (before), line (the first study), and strong (the default).
 *  - "upon highlighting an upgrade that changes range of a limb, I'd like to visually see how far it reaches with the
 *    upgrade" (Renderer.evolvePreview): a Spitter's panel open, the pointer on Long Throat (double range): the gold ring.
 *
 * On a running dev server (BROODFALL_URL, default the preview's http://localhost:5290), muted, one page at a time.
 * Usage: node tools/shot-backedge.mjs
 * BACKEDGE_STYLES=off,strong takes only those (default: all three).
 * Artifacts: notes/screens/<date>/backedge-{off,line,strong,draft}.png, evolve-reach-{hover,left}.png
 */
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { browsersPath } from './browser-path.mjs';

// Set before Playwright loads: it reads where its browsers are when it is imported.
process.env.PLAYWRIGHT_BROWSERS_PATH = browsersPath();
const { chromium } = await import('@playwright/test');

const BASE = process.env.BROODFALL_URL || 'http://localhost:5290';
const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'notes', 'screens', new Date().toISOString().slice(0, 10));
mkdirSync(out, { recursive: true });
const failures = [];
const check = (ok, name, detail = '') => {
  if (!ok) failures.push(name);
  console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` (${detail})` : ''}`);
};

const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-webgl'] });
const errors = [];
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
page.on('pageerror', (e) => errors.push(String(e)));
await page.addInitScript(() => {
  // Muted (Bruno, Dec 5 2026), and no reload when another session saves a file.
  const s = JSON.parse(localStorage.getItem('broodfall-settings') || '{}');
  s.volume = { master: 0, music: 0, sfx: 0, voice: 0 };
  localStorage.setItem('broodfall-settings', JSON.stringify(s));
  window.WebSocket = class { constructor() {} addEventListener() {} removeEventListener() {} send() {} close() {} };
});

async function open(style) {
  await page.goto(`${BASE}/?seed=558&autostart=1&speed=0&directive=hold&backEdge=${style}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.broodfall?.sim?.phase, null, { timeout: 60_000 });
  await page.evaluate(() => Promise.race([window.broodfall.artReady?.(), new Promise((r) => setTimeout(r, 20_000))]));
}

/** A creeped roof whose ground behind it (north or west, the camera unturned) is lower: a lower roof is best. */
async function dropSpot() {
  return page.evaluate(() => {
    const s = window.broodfall.sim;
    const W = s.cfg.gridW;
    const H = s.map.heights;
    let best = null;
    let bestScore = -1;
    for (let c = 0; c < H.length; c++) {
      if (!(H[c] > 0) || !s.isCreeped(c)) continue;
      for (const n of [c - W, c - 1]) {
        if (n < 0 || (n === c - 1 && c % W === 0) || !(H[n] < H[c])) continue;
        const score = (H[n] > 0 ? 10 : 0) + (s.isCreeped(n) ? 5 : 0) + (H[c] - H[n]);
        if (score > bestScore) { bestScore = score; best = { cell: c, pos: s.cellCenter(c), drop: H[c] - H[n], lowerRoof: H[n] > 0 }; }
      }
    }
    return best;
  });
}

async function clientOf(pos) {
  const box = await page.locator('#stage canvas').boundingBox();
  const ss = await page.evaluate(([x, y]) => window.broodfall.worldToScreen(x, y), [pos.x, pos.y]);
  return { x: box.x + (ss.x / ss.vw) * box.width, y: box.y + (ss.y / ss.vh) * box.height };
}

try {
  let spot = null;
  for (const style of (process.env.BACKEDGE_STYLES || 'off,line,strong').split(',')) {
    await open(style);
    spot ??= await dropSpot();
    if (!spot) { check(false, 'a creeped roof with a drop behind it'); break; }
    const at = await clientOf(spot.pos);
    await page.evaluate(([x, y]) => window.broodfall.renderer.zoomAt(x, y, 3.2), [at.x, at.y]);
    await page.waitForTimeout(900);
    const c = await clientOf(spot.pos);
    await page.screenshot({ path: join(out, `backedge-${style}.png`), clip: { x: Math.max(0, c.x - 420), y: Math.max(0, c.y - 300), width: 840, height: 520 } });
    console.log(`  backedge-${style}.png  cell ${spot.cell}, drop ${spot.drop}, behind it ${spot.lowerRoof ? 'a lower roof' : 'a street'}`);
  }

  // The evolve hover, on the default page (line) still open.
  const id = await page.evaluate((near) => {
    const b = window.broodfall;
    const s = b.sim;
    s.meat.war = 500; s.meat.science = 200; s.meat.royal = 3;
    const cells = b.buildableCells().sort((p, q) => {
      const a = s.cellCenter(p); const c = s.cellCenter(q);
      return Math.hypot(a.x - near.x, a.y - near.y) - Math.hypot(c.x - near.x, c.y - near.y);
    });
    for (let g = 0; g < 400; g++) {
      const i = s.hand.findIndex((h) => h.family === 'spitter');
      if (i >= 0) {
        for (const cell of cells) if (s.issue({ kind: 'build', cardIndex: i, cell }).ok) break;
        const t = s.towers[s.towers.length - 1];
        t.upgrades = ['A', 'A']; // stage 3 next: B is Long Throat, double range
        return t.id;
      }
      s.issue({ kind: 'discard', cardIndex: 0 });
    }
    return null;
  }, spot.pos);
  check(id !== null, 'a Spitter stands on the board');
  await page.evaluate(() => window.broodfall.step(2));
  const pos = await page.evaluate((i) => window.broodfall.sim.towers.find((t) => t.id === i).pos, id);
  await page.evaluate(() => window.broodfall.renderer.zoomAt(800, 500, 0.55));
  await page.waitForTimeout(900);
  const at = await clientOf(pos);
  await page.mouse.click(at.x, at.y);
  await page.waitForTimeout(300);
  const opts = await page.locator('#inspect-evolve .evo-opt').allInnerTexts();
  check(opts.some((o) => /Long Throat/i.test(o)), 'the panel offers Long Throat', opts.map((o) => o.split('\n')[0]).join(' / '));
  await page.locator('#inspect-evolve .evo-opt[data-choice="B"]').hover({ force: true });
  await page.waitForTimeout(300);
  const hover = await page.evaluate(() => {
    const b = window.broodfall;
    const t = b.sim.towers.find((x) => x.id === b.renderer.selectedTowerId);
    return { preview: b.renderer.evolvePreview, now: t ? b.sim.statsOf(t).range : null };
  });
  check(!!hover.preview && hover.preview.range > hover.now * 1.5, 'hovering Long Throat previews the longer reach', `${hover.now?.toFixed(0)} -> ${hover.preview?.range?.toFixed(0)}`);
  await page.screenshot({ path: join(out, 'evolve-reach-hover.png') });
  await page.mouse.move(800, 300);
  await page.waitForTimeout(300);
  check(await page.evaluate(() => window.broodfall.renderer.evolvePreview === null), 'leaving the button takes the preview away');
  await page.screenshot({ path: join(out, 'evolve-reach-left.png') });

  // The district preview of a draft (src/render/platePreview.ts) draws the back edges as the board does.
  await open('strong');
  const offered = await page.evaluate(() => {
    const b = window.broodfall;
    const s = b.sim;
    const offers = b.draftOffersFor ? b.draftOffersFor(1) : null;
    if (!offers?.length) return 0;
    s.phase = 'draft';
    s.pendingDraft = offers;
    b.step(1);
    return offers.length;
  });
  check(offered > 0, 'a draft is offered', `${offered} districts`);
  const pics = await page.waitForSelector('.draft-option .df-pic', { timeout: 15_000 }).then(() => page.locator('.draft-option .df-pic').count()).catch(() => 0);
  await page.waitForTimeout(500);
  check(pics > 0, 'the draft cards show their district pictures', `${pics}`);
  await page.screenshot({ path: join(out, 'backedge-draft.png') });
} finally {
  await browser.close();
}
check(errors.length === 0, 'no page errors', errors.slice(0, 3).join(' | '));
console.log(failures.length ? `FAIL: ${failures.join('; ')}` : 'PASS');
process.exit(failures.length ? 1 : 0);
