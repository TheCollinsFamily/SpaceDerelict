/**
 * Bakes the Limb Codex's small pictures: the first idle frame of every limb, and of each of its upgrade looks, as
 * WebP files in public/art/codex/. The codex shows them on its tiles and look chips, and loads a limb's whole atlas
 * only for the big picture (a playtester, Dec 2 2026: the codex "tanks performance"; its 38 tiles named 38 whole
 * atlases, about 2 GB once decoded).
 *
 * public/art/codex/thumbs.json says what each picture was cut from: the atlas, its size in bytes, and the frame.
 * tests/codexThumbs.test.ts fails when an atlas changes and its pictures were not baked again.
 *
 * Run it after any limb art changes:
 *   node tools/codex/bake-thumbs.mjs
 * Without Playwright's own browser, name an installed one (as tools/shot-onboarding.mjs does):
 *   BROODFALL_BROWSER=chrome node tools/codex/bake-thumbs.mjs
 * It opens one headless browser and reads one atlas at a time from public/art/ (nothing is fetched from elsewhere).
 */
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const art = join(root, 'public', 'art');
const out = join(art, 'codex');
/** Pixels across: twice the size the codex shows them at (a 76 px tile, a 64 px look chip). */
const TILE = 152;
const LOOK = 128;

const manifest = JSON.parse(readFileSync(join(art, 'manifest.json'), 'utf8'));
/** One job for each picture: what to cut, and the file it goes to. */
const jobs = [];
for (const [family, a] of Object.entries(manifest.limbs)) {
  jobs.push({ family, look: null, atlas: a.atlas, frame: a.frame, cols: a.cols, f: a.anims.idle.start, size: TILE, file: `${family}.webp` });
  for (const [k, v] of Object.entries(a.variants ?? {})) {
    jobs.push({ family, look: k, atlas: v.atlas, frame: v.frame, cols: v.cols, f: v.anims.idle.start, size: LOOK, file: `${family}--${k}.webp` });
  }
}

mkdirSync(out, { recursive: true });
const record = {};
const browser = await chromium.launch(process.env.BROODFALL_BROWSER ? { channel: process.env.BROODFALL_BROWSER } : {});
try {
  const page = await browser.newPage();
  // The page is served from the same address as the atlases, so the canvas is not tainted.
  await page.route('http://art.local/**', (r) => {
    if (r.request().url().endsWith('/index.html')) return r.fulfill({ body: '<canvas id="c"></canvas>', contentType: 'text/html' });
    const file = join(art, decodeURIComponent(new URL(r.request().url()).pathname.slice(1)));
    return r.fulfill({ body: readFileSync(file), contentType: 'image/webp' });
  });
  await page.goto('http://art.local/index.html');
  // One atlas at a time: it is loaded, its pictures are cut, and it is let go before the next.
  const byAtlas = new Map();
  for (const j of jobs) byAtlas.set(j.atlas, [...(byAtlas.get(j.atlas) ?? []), j]);
  for (const [atlas, list] of byAtlas) {
    const urls = await page.evaluate(async ({ atlas, list }) => {
      const img = new Image();
      img.src = `http://art.local/${atlas}`;
      await img.decode();
      const c = document.getElementById('c');
      const g = c.getContext('2d');
      const res = list.map((j) => {
        c.width = j.size;
        c.height = j.size;
        g.clearRect(0, 0, j.size, j.size);
        g.imageSmoothingQuality = 'high';
        g.drawImage(img, (j.f % j.cols) * j.frame, Math.floor(j.f / j.cols) * j.frame, j.frame, j.frame, 0, 0, j.size, j.size);
        return c.toDataURL('image/webp', 0.86);
      });
      img.src = '';
      return res;
    }, { atlas, list });
    const bytes = statSync(join(art, atlas)).size;
    list.forEach((j, i) => {
      writeFileSync(join(out, j.file), Buffer.from(urls[i].split(',')[1], 'base64'));
      const r = (record[j.family] ??= { looks: {} });
      const what = { file: `codex/${j.file}`, atlas: j.atlas, bytes, f: j.f };
      if (j.look) r.looks[j.look] = what; else Object.assign(r, what);
    });
    process.stdout.write('.');
  }
} finally {
  await browser.close();
}
writeFileSync(join(out, 'thumbs.json'), JSON.stringify(record, null, 1) + '\n');
console.log(`\n${jobs.length} pictures in public/art/codex/`);
