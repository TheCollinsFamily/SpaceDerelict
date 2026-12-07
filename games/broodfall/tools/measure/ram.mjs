/**
 * THE GAME'S RAM, measured (Bruno, Dec 6 2026: "make the loading of the game itself more efficient to save up on RAM and
 * allow it to be played on low-power PCs", and, of the art: "without losing graphic quality").
 *
 * The game on its own dev server, in Playwright's Chromium, muted. It adds up the RAM of the whole browser (PSS of every
 * process of it: the page, the GPU process, the browser) while three pages run:
 *   menu  the main menu, 40 s
 *   ship  the ship (a campaign past mission 1), 40 s
 *   run   a skirmish played by the autoplayer (?auto=1), wave by wave to wave 6
 * A guard reads the PC's free RAM each 0.3 s and closes the browser below 2.7 GB available (other sessions share the PC).
 *
 *   node tools/measure/ram.mjs [menu ship run run-keep]     (own dev server on BROODFALL_PORT, default 5293)
 * `run-all`: the run with every limb and unit loaded at its start (?art=all): freeing must take the unused ones out.
 * `run-extra`: the run with 3 units and 2 limbs it never draws loaded at its start: all 5 must be freed.
 * `run-nofree`: the run with no unit or limb atlas freed (?free=0), to compare RAM and plain marks.
 * `run-keep`: the run with both copies of each picture kept (?copies=keep, src/render/gpuOnly.ts off), to compare.
 * BROODFALL_RAM_WAVES=<n>: the run stops at wave n (6). BROODFALL_RAM_IDLE=<s>: the page runs on s seconds first. At its end the run checks the pixels of 8 pictures held on the
 * graphics card only against their files (window.broodfall.artHeld).
 * Out: one line per sample, and a summary at the end. BROODFALL_RAM_JSON=<file> writes the summary as JSON too.
 */
import { spawn, execSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { browsersPath } from '../browser-path.mjs';

// Before Playwright loads (an import is run before this file's own lines): it reads the path when it loads.
process.env.PLAYWRIGHT_BROWSERS_PATH = browsersPath();
const { chromium } = await import('@playwright/test');
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PORT = Number(process.env.BROODFALL_PORT || 5293);
const URL0 = `http://localhost:${PORT}/`;
const only = process.argv.slice(2);
const want = (k) => !only.length || only.includes(k);
const GUARD_MB = 2700;

const availMb = () => Number(/MemAvailable:\s+(\d+)/.exec(readFileSync('/proc/meminfo', 'utf8'))[1]) / 1024;

/** PSS in MB of the processes under `pid` (not `pid` itself), but not those under `skip`. */
function treePss(pid, skip) {
  const kids = new Map();
  for (const d of readdirSync('/proc')) {
    if (!/^\d+$/.test(d)) continue;
    try {
      const stat = readFileSync(`/proc/${d}/stat`, 'utf8');
      const ppid = Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1]);
      if (!kids.has(ppid)) kids.set(ppid, []);
      kids.get(ppid).push(Number(d));
    } catch { /* gone */ }
  }
  let kb = 0;
  const walk = (p) => {
    if (p === skip) return;
    if (p !== pid) try { kb += Number(/^Pss:\s+(\d+)/m.exec(readFileSync(`/proc/${p}/smaps_rollup`, 'utf8'))?.[1] ?? 0); } catch { /* gone */ }
    for (const k of kids.get(p) ?? []) walk(k);
  };
  walk(pid);
  return kb / 1024;
}

function startDev() {
  try { execSync(`fuser -k ${PORT}/tcp`, { stdio: 'ignore' }); } catch { /* free */ }
  const child = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], {
    cwd: root, stdio: 'pipe', detached: true, env: { ...process.env, BROODFALL_NO_HMR: '1', BROODFALL_PORT: String(PORT) },
  });
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('the dev server did not start in 40 s')), 40000);
    child.stdout.on('data', (d) => { if (String(d).includes('localhost')) { clearTimeout(t); resolve(child); } });
    child.on('exit', (code) => reject(new Error(`the dev server exited early (${code})`)));
  });
}

const MUTED = { volume: { master: 0, music: 0, sfx: 0, voice: 0 }, landingFilms: 'never', subtitles: false };

async function measure(name, address, drive) {
  // A game page needs 5 GB: wait for it, up to 10 minutes (other sessions give RAM back).
  for (let i = 0; availMb() < 5000; i++) {
    if (i === 0) console.log(`  ${name}: ${Math.round(availMb())} MB available, waiting for 5000 MB`);
    if (i >= 600) throw new Error(`only ${Math.round(availMb())} MB available after 10 minutes: a game page needs 5000 MB`);
    await new Promise((r) => setTimeout(r, 1000));
  }
  const browser = await chromium.launch({ headless: true });
  let stopped = '';
  const guard = setInterval(() => {
    if (availMb() < GUARD_MB) { stopped = `the PC fell to ${Math.round(availMb())} MB available`; void browser.close(); }
  }, 300);
  const samples = [];
  const t0 = Date.now();
  const sample = (label) => {
    // The browser is a child of this process: every child but the dev server.
    const mb = Math.round(treePss(process.pid, devPid));
    samples.push({ s: Math.round((Date.now() - t0) / 1000), mb, label });
    console.log(`  ${name} ${String(Math.round((Date.now() - t0) / 1000)).padStart(4)} s  ${String(mb).padStart(5)} MB  ${label}`);
    return mb;
  };
  try {
    const context = await browser.newContext({ viewport: { width: 1600, height: 900 } });
    await context.addInitScript((s) => {
      if (sessionStorage.getItem('ram-set')) return;
      sessionStorage.setItem('ram-set', '1');
      localStorage.clear();
      localStorage.setItem('broodfall-intro-seen', '1');
      localStorage.setItem('broodfall-yoke', JSON.stringify({ mode: 'scripted' }));
      localStorage.setItem('broodfall-settings', JSON.stringify(s));
    }, MUTED);
    const page = await context.newPage();
    page.on('pageerror', (e) => console.log(`  pageerror: ${String(e).slice(0, 200)}`));
    await page.goto(URL0 + address, { waitUntil: 'load', timeout: 180000 });
    await drive(page, sample);
  } catch (e) {
    if (!stopped) console.log(`  ${name}: ${String(e).split('\n')[0]}`);
  } finally {
    clearInterval(guard);
    await browser.close().catch(() => {});
  }
  if (stopped) console.log(`  ${name}: STOPPED, ${stopped}`);
  return { name, peak: Math.max(0, ...samples.map((x) => x.mb)), last: samples.at(-1)?.mb ?? 0, samples, stopped };
}

const idle = (seconds) => async (page, sample) => {
  for (let s = 0; s < seconds; s += 5) { await page.waitForTimeout(5000); sample('idle'); }
};

async function run(page, sample) {
  await page.waitForFunction(() => window.__bfBooted && window.broodfall, null, { timeout: 180000 });
  sample('booted');
  let wave = 0;
  const waves = Number(process.env.BROODFALL_RAM_WAVES || 6);
  for (let i = 0; i < 400 && wave < waves; i++) {
    const s = await page.evaluate(() => { window.broodfall.step(120); return window.broodfall.summary(); });
    if (s.outcome !== 'playing') { sample(`over: ${s.outcome}`); break; }
    // Let the art asked for in these steps arrive and be drawn.
    await page.waitForTimeout(250);
    if (s.wave !== wave) { wave = s.wave; await page.waitForTimeout(3000); sample(`wave ${wave}`); }
  }
  await page.waitForTimeout(5000);
  sample('end');
  // BROODFALL_RAM_IDLE=<s>: the page runs on for that long before the check, so that PixiJS's collector (60 s unused,
  // run every 30 s) has its turn: a picture held on the graphics card only must come back whole after it.
  const idleS = Number(process.env.BROODFALL_RAM_IDLE || 0);
  for (let s = 0; s < idleS; s += 15) {
    await page.waitForTimeout(15000);
    const f = await page.evaluate(async () => (await window.broodfall.artHeld?.())?.freed).catch(() => null);
    sample(f ? `idle, freed ${f.freedUnits} units ${f.freedLimbs} limbs, unused ${f.unused.length}, loaded ${f.loaded.length}` : 'idle');
  }
  // The art held on the graphics card only, and its pixels there against the files (src/render/gpuOnly.ts).
  const held = await page.evaluate(() => window.broodfall.artHeld?.(8)).catch((e) => ({ error: String(e) }));
  if (held) {
    console.log(`  held on the graphics card only: ${held.held}, waiting: ${held.waiting}, core stages: ${JSON.stringify(held.core)}`);
    if (held.freed) console.log(`  freed atlases: ${held.freed.freedUnits} units, ${held.freed.freedLimbs} limbs. Plain marks drawn (things x frames): ${held.freed.plainUnits} units, ${held.freed.plainLimbs} limbs`);
    if (held.freed) console.log(`  loaded: ${held.freed.loaded.join(' ')}\n  unused now: ${held.freed.unused.join(' ') || '-'}`);
    for (const c of held.checked ?? []) console.log(`    ${c.url.split('/art/')[1]}: ${c.same}/${c.pixels} pixels equal, worst difference ${c.worst} opaque, ${c.worstAny} any`);
    if (held.error) console.log(`  artHeld: ${held.error}`);
  }
  // BROODFALL_RAM_CLOSE=1, a trial: close the decoded copy of every picture the graphics card already holds, and
  // measure again. (The page's own PixiJS, imported by the same address the game used, so it is the same module.)
  if (process.env.BROODFALL_RAM_CLOSE) {
    const r = await page.evaluate(async () => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/deps\/pixi[_.]js\.js/.test(n));
      const { Assets } = await import(url);
      let closed = 0, mb = 0, notOnGpu = 0;
      for (const key of Assets.cache._cache.keys()) {
        const src = Assets.cache.get(key)?.source;
        const res = src?.resource;
        if (!(res instanceof ImageBitmap) || !res.width) continue;
        if (!Object.keys(src._gpuData ?? {}).length) { notOnGpu++; continue; }
        mb += (res.width * res.height * 4) / 2 ** 20;
        res.close();
        closed++;
      }
      return { closed, mb: Math.round(mb), notOnGpu };
    });
    console.log(`  closed ${r.closed} decoded copies, ${r.mb} MB of pixels (${r.notOnGpu} not on the graphics card yet)`);
    for (let i = 0; i < 4; i++) { await page.waitForTimeout(5000); await page.evaluate(() => window.broodfall.step(1)); sample('after close'); }
  }
}

const dev = await startDev();
const devPid = dev.pid;
const out = [];
try {
  if (want('menu')) out.push(await measure('menu', '', idle(40)));
  if (want('ship')) out.push(await measure('ship', '?campaign=ship&open=1', idle(40)));
  if (want('run')) out.push(await measure('run', '?auto=1&seed=7&landing=0', run));
  // The same run with both copies of each picture kept (src/render/gpuOnly.ts off): what that change alone saves.
  // Every limb and unit loaded at the start (?art=all), most of them never drawn: freeing must take them out after
  // 30 s, without a plain mark on the board.
  if (only.includes('run-all')) out.push(await measure('run-all', '?auto=1&seed=7&landing=0&art=all', run));
  // Lighter: five limbs and units this run never draws, loaded at its start. All five must be freed.
  if (only.includes('run-extra')) out.push(await measure('run-extra', '?auto=1&seed=7&landing=0&art=aegis,carapace,flametrooper,amp,choir', run));
  // The same run with no atlas freed (?free=0, IsoRenderer.freeUnusedArt off): what freeing saves, and its plain marks.
  if (only.includes('run-nofree')) out.push(await measure('run-nofree', '?auto=1&seed=7&landing=0&free=0', run));
  if (only.includes('run-keep')) out.push(await measure('run-keep', '?auto=1&seed=7&landing=0&copies=keep', run));
} finally {
  // The whole group: npx, and the vite under it.
  try { process.kill(-dev.pid, 'SIGTERM'); } catch { dev.kill(); }
}
console.log('\nSUMMARY (MB of RAM, the whole browser)');
for (const r of out) console.log(`  ${r.name.padEnd(5)} peak ${String(r.peak).padStart(5)}  last ${String(r.last).padStart(5)}${r.stopped ? '  (stopped by the guard)' : ''}`);
if (process.env.BROODFALL_RAM_JSON) writeFileSync(process.env.BROODFALL_RAM_JSON, JSON.stringify(out, null, 1));
