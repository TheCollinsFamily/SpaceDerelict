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
