/** Round 170 (the RFab Station stand-in, on Collins's "the feel of playing a documentary": "make the big moments of a run land like scenes in a
 *  nature film"): turning points are never dropped, a sea narrates one or two of its animals and the rest go to the species book quietly, no
 *  "Where now?." and no "The copy changed." at every division, the campaign chooses its rung (the Gentle film had run on Fair), the cell's tip
 *  keeps clear of its corners on a phone, and one scene is replayed with tools/scene.cjs and read with tools/film.cjs. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const main = fs.readFileSync('src/main.ts', 'utf8'), audio = fs.readFileSync('src/audio.ts', 'utf8'), read = fs.readFileSync('src/read.ts', 'utf8'), dd = fs.readFileSync('src/deepdraw.ts', 'utf8');

test('a story line waits up to 30 s and goes before a waiting animal line; the step into the Cambrian and the colony are story lines', () => {
  assert.match(audio, /export const KEEP_WAIT = 30000/);
  assert.match(audio, /function afterRead\(\) \{ if \(waitRead\?\.keep && performance\.now\(\) - waitRead\.at < KEEP_WAIT\)/, 'after a reading');
  assert.match(audio, /level\(\); if \(waitRead\?\.keep && performance\.now\(\) - waitRead\.at < KEEP_WAIT\)/, 'after an animal line');
  assert.match(main, /readAloud\(`\$\{\$\('b-head'\)\.textContent\}\. \$\{traits[^`]*`, \(\) => \{ said = true;[^;]*;[^;]*;[^;]*; \} \}, false, true/);
  assert.match(main, /A colony of \$\{e\.cells\}! Your line is ready[^;]*must: true/); assert.ok(dd.includes('readAloud(s, undefined, false, !!o.must)'), 'a must line is kept');
});

test('a sea narrates at most two of its animals, each one the player just met in a way that matters; the rest go to the book quietly', () => {
  assert.match(main, /export const SPOT = \{ perSea: 2, gap: 75 \}/);
  const fn = main.slice(main.indexOf('function spotlight('), main.indexOf('function openCard('));
  assert.ok(fn.includes('spotN >= SPOT.perSea') && fn.includes('spotClock - spotAt < SPOT.gap') && fn.includes('sim.boutOn()'), 'two a sea, 75 s apart, none in a fight');
  assert.ok(fn.includes('if (spotN > 0 && !b.hunts && !big) return false'), 'after the first, only a hunter or one near your size');
  assert.match(main, /const lit = spotlight\(e\.b\); if \(lit && set\.cards\) \{ queue\.push\(e\.b\)/); assert.match(main, /if \(!set\.cards \|\| !lit\) toast\(/);
  assert.match(main, /function era\(_t: number\) \{ spotN = 0;/);
});

test('no "Where now?." and a card seen again says only what is new on it, nothing if nothing is', () => {
  assert.ok(read.includes(".replace(/([?!])\\./g, '$1')"));
  assert.ok(read.includes("t = ss.filter((x) => !toldOnce.has(x)).join(' ')") && read.includes('if (!t) { end?.(); return; }'));
});

test('the campaign chooses its rung, Gentle included', () => {
  const html = fs.readFileSync('public/index.html', 'utf8'); assert.ok(html.includes('<div class="chards" id="c-rungs"></div>'));
  assert.match(main, /\$\('c-rungs'\)\.innerHTML = LADDER\.slice\(0, meta\.top \+ 1\)/); assert.match(main, /step = \+b\.dataset\.r!; counted = true;/);
});

test('the cell tip keeps clear of the lives and the parts named at the bottom corners', () => {
  assert.ok(dd.includes('this.cornerW = Math.max(0,') && dd.includes('const side = Math.max(this.cornerW, 190 * u) + 24 * u, mw = Math.max(200 * u, W - 2 * side)'));
});

test('tools/film.cjs reads a log into a transcript with drops, repeats, silences and deaths', async () => {
  const { film } = await import('../tools/film.cjs' as string);
  const at = (s: number) => 1000 + s * 1000;
  const o = { log: [
    { k: 'start', name: 'read_a', at: at(0), text: 'One.' }, { k: 'end', name: 'read_a', at: at(3) },
    { k: 'drop', name: 'read_b', at: at(4), text: 'Lost line.' }, { k: 'death', at: at(10), n: 1, by: 'Ottoia' },
    { k: 'start', name: 'read_a', at: at(70), text: 'One.' }, { k: 'end', name: 'read_a', at: at(72) },
  ], samples: [] };
  const r = film(o); assert.equal(r.flags.drop, 1); assert.equal(r.flags.repeat, 1); assert.equal(r.flags.gap, 1); assert.match(r.text, /death 1: Ottoia/);
  assert.ok(fs.existsSync('tools/scene.cjs')); assert.match(main, /seaAt: \(tier = 2, level = 0, code = 'SCENE', first = ''\)/);
});

test('a giant met again is not introduced twice, and a fight ends a different way each time in a run', () => {
  assert.match(main, /if \(loud && gid && !giantSaid\.has\(gid\)\) \{ giantSaid\.add\(gid\); au\.say\('beast_' \+ gid, 0\); \}/);
  assert.ok(main.includes('readAloud(boutLine(BOUT_WON))') && main.includes('readAloud(boutLine(BOUT_FLED))') && main.includes('giantSaid.clear(); boutN = 0;'));
  const won = /const BOUT_WON = (\[[^\]]+\])/.exec(main)!, fled = /const BOUT_FLED = (\[[^\]]+\])/.exec(main)!;
  for (const a of [won, fled]) { const l = JSON.parse(a[1].replace(/'/g, '"')) as string[]; assert.equal(new Set(l).size, 3); }
});

test('a screen over the sea (a moult, a card) pauses the quiet water count; it does not start it again', () => {
  assert.ok(main.includes("if (bot || stepBot || !sim.run) { quietT = 0; return; } if (mode !== 'play') return;"));
});

test('a story line does not wait out a long card: the narrator ends his sentence, then says it; the bridge holds the film until its line is said', () => {
  assert.ok(audio.includes("if (i >= names.length || (!keep && waitRead?.keep)) { if (i < names.length) nlog('yield', names[0], readText);"));
  assert.ok(main.includes('write(); holdFor(onward); };') && main.includes("go.textContent = 'Listening\\u2026'; setTimeout(() => { if (held) { const h = held; held = null; h(); } }, 20000);"));
  assert.match(main, /readAloud\(`\$\{\$\('b-head'\)\.textContent\}\. \$\{traits\.map\(\(t\) => t\.name\)\.join\('\. '\)\}\.`, \(\) => \{ said = true;/);
});

test('the quiet count and the animal lines run on the sea clock, so a slow replay counts them as a player would', () => {
  assert.ok(main.includes('spotClock += dt * speed;') && main.includes('quietSea(dt * speed '));
});
