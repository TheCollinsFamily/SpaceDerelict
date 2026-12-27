/**
 * Round 169 (the stand-in: "Difficulty from play, not from setting values ... Tune any giant that nobody can kill, or that dies in seconds"; and
 * the narration of one whole run read as a film). Numbers from tools/tune.cjs seas169 (bots in game time, nothing drawn).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { seedRun } from '../src/seed';
import { newRun, opened } from '../src/run';
import { Bot, BOUT, BOUT_HP, newGenome, Sim } from '../src/sim';

const sea = (t = 3) => { seedRun('SEA169'); const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(1, opened([]))); s.toSea(t); s.npcs = []; s.shedAt = s.tier; s.growth = s.need; s.checkGrow(); return s; };

test('a giant gives up only on a player who stays near it: far away, its clock waits (floor crawlers were outlasted from 2,200 away)', () => {
  const s = sea(), n = s.npcs.find((q) => q.id === s.bout!.id)!; s.me.x = n.x + BOUT.near * 2.5; s.me.y = n.y;
  for (let i = 0; i < 60; i++) s.boutStep(1); assert.ok(!s.bout!.end, 'not given up from far off'); assert.ok(s.bout!.far); assert.equal(s.bout!.t, 0);
  s.me.x = n.x + 200; for (let i = 0; i < BOUT.hold + 1; i++) s.boutStep(1); assert.equal(s.bout!.end, 'fled');
});

test('the bot goes back to a fight giant it has drifted away from', () => {
  const s = sea(), n = s.npcs.find((q) => q.id === s.bout!.id)!; s.me.x = n.x - 1500; s.me.y = n.y; const i = new Bot(1).input(s); assert.ok(i.dx > 0.9, 'towards it');
});

test('past the seventh sea, and for the giants the bots killed in seconds, a fight giant is tougher than the same beast in the open', () => {
  assert.ok(Object.values(BOUT_HP).every((k) => k > 0.5 && k <= 2.5));
  const a = sea(3), na = a.npcs.find((q) => q.id === a.bout!.id)!; assert.equal(na.hp, na.max);
  const b = sea(9), nb = b.npcs.find((q) => q.id === b.bout!.id)!; const open = b.spawn(nb.b.id, 0, 0, true); assert.ok(nb.max > open.max * 1.9, `${nb.max} vs ${open.max}`);
});

test('the fight bar and banner say the clock runs only near it', () => {
  const m = fs.readFileSync('src/main.ts', 'utf8'); assert.ok(m.includes('too far: swim back to it, its clock waits')); assert.ok(m.includes('stay alive near it for ${BOUT.hold} seconds'));
});

test('on a phone, the cell\'s new-part card sits under the "Grow to divide" line, not on it', () => {
  const d = fs.readFileSync('src/deepdraw.ts', 'utf8'); assert.match(d, /y = 134 \* u \/\* round 147/); assert.match(d, /fillText\(d\.fin[\s\S]{0,4000}?W \/ 2, by \+ 30 \* u\)/); assert.match(d, /const by = 86 \* u/);
});

test('the narrator keeps a log of what he started, left waiting, dropped and cut (audio.ts narr.log)', () => {
  const a = fs.readFileSync('src/audio.ts', 'utf8'); for (const k of ['start', 'wait', 'drop', 'cut', 'end']) assert.ok(a.includes(`nlog('${k}'`), k);
});

test('the narration reads as one film: a card seen again says only its heading and what is new; a synergy waits for the organelle line it comes with', () => {
  const m = fs.readFileSync('src/main.ts', 'utf8'), d = fs.readFileSync('src/deepdraw.ts', 'utf8'), r = fs.readFileSync('src/read.ts', 'utf8');
  assert.match(m, /readAloud\(cardWords\(el\), undefined, true/); assert.match(r, /if \(once\) \{ const ss = sentences\(t\); t = ss\.filter\(\(x\) => !toldOnce\.has\(x\)\)/) /* round 170: not even the heading again */;
  assert.ok(!/say\(`\$\{y\.name\}! \$\{y\.does\}`, 7, \{[^}]*now: true/.test(m), 'the synergy line is not said over the line before it');
  assert.match(m, /say\(line, 4, \{ k: 'guest' \+ g, must: true/); assert.match(d, /else if \(o\.must && this\.wait\.k !== k && !this\.wait2\) this\.wait2 =/);
});

test('the cell\'s end card reads its heading and lead lines only, and the courtship has a line half way (81 s were silent)', async () => {
  const r = fs.readFileSync('src/read.ts', 'utf8'); assert.match(r, /const brief = !!el\.querySelector\('\.yourcell'\)/); assert.match(r, /brief \? 'h1, h2, h3, p\.lead'/);
  const { Deep, COURT } = await import('../src/deep'); const d = new Deep(1); d.fin = { stage: 2, mate: 0, court: COURT.need / 2 - 0.01, wave: 99, t: 0 };
  const m = fs.readFileSync('src/main.ts', 'utf8'); assert.ok(m.includes("case 'courting': say('Half won over.")); assert.ok(fs.readFileSync('src/deep.ts', 'utf8').includes("this.evs.push({ k: 'courting' })"));
});

test('the first sea\'s line is never said over the cell, and the finale\'s first lines wait for the colony line', () => {
  const m = fs.readFileSync('src/main.ts', 'utf8'); assert.match(m, /if \(m !== 'deep'\) \$\('deep-ui'\)\.hidden = true; else \{[^}]*seaOwed = ''; if \(\/\^sea_\/\.test\(au\.narr\.playing\)\) au\.hushVoice\(\);/);
  assert.match(m, /k: 'fin' \+ e\.stage, must: true, now: e\.stage === 3/);
});

test('a giant\'s fight is narrated as a fight: its own line as it comes, the species cards wait, and a line as it ends', () => {
  const m = fs.readFileSync('src/main.ts', 'utf8'); assert.match(m, /if \(loud && gid && !giantSaid\.has\(gid\)\) \{ giantSaid\.add\(gid\); au\.say\('beast_' \+ gid, 0\)/) /* round 170: once a run */; assert.match(m, /const fighting = \(\) => [^;]*sim\.boutOn\(\)/);
  /* round 170: the end lines vary (BOUT_WON, BOUT_FLED) */ assert.ok(m.includes("'The giant of this sea is dead. For a while, nothing here hunts you.'") && m.includes('readAloud(boutLine(BOUT_WON))')); assert.ok(m.includes("'The giant gives up, and turns away into the dark. You are still alive, and that is enough.'") && m.includes('readAloud(boutLine(BOUT_FLED))'));
});

test('quiet water in a sea is filled: the sea\'s twist, then a line for the moment, each with a narrator file', async () => {
  const m = fs.readFileSync('src/main.ts', 'utf8'); assert.match(m, /const QUIET_SEA = 42/) /* round 170: was 55 */; assert.ok(m.includes('quietSea(dt * speed')) /* round 170: the sea clock */;
  const { READ_BANK } = await import('../src/readvoice'); const { clipFor, sentences } = await import('../src/readkey'); const { SITES } = await import('../src/data');
  const bank = { exact: new Set(READ_BANK.exact), silent: new Set(READ_BANK.silent), patterns: READ_BANK.patterns.map(([k, h]) => [new RegExp(k), h] as [RegExp, string]) };
  const lines = [...new Set(SITES.flat().map((T) => T.twist).filter(Boolean))], asides = [...m.matchAll(/line: '((?:[^'\\]|\\.)+)' \}/g)].map((x) => x[1].replace(/\\'/g, "'"));
  assert.equal(asides.length, 12) /* round 170: 12 */; const missing = [...lines, ...asides].flatMap((t) => sentences(t)).filter((x) => !clipFor(bank as never, x)); assert.deepEqual(missing, []);
});

test('a story line waiting its turn is not thrown out for a lesser one ("A colony of 5! Your line is ready." was)', () => {
  const a = fs.readFileSync('src/audio.ts', 'utf8'), d = fs.readFileSync('src/deepdraw.ts', 'utf8');
  assert.match(a, /if \(waitRead\?\.keep && !keep && performance\.now\(\) - waitRead\.at < KEEP_WAIT\)/) /* round 170: 30 s, was 6 */; assert.ok(d.includes('readAloud(s, undefined, false, !!o.must)'));
  const m = fs.readFileSync('src/main.ts', 'utf8'); assert.match(m, /You have outgrown this sea|A colony of \$\{e\.cells\}! Your line is ready[^;]*must: true/);
});
