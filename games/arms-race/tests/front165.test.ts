/** Round 165 (the stand-in, on the 17:31 directions' "making sure both cell and cambrian can work as their own games, flesh out things like the
 *  menus and choices people expect in a game": each stage's own front end with Continue, New run, Options, a Codex of parts and families and
 *  Records; starting kits bought with fossils; a run modifier chosen before a run, open from the first; forks in the campaign). The screens are on
 *  notes/round-165; this holds the rules behind them. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { type PartKey } from '../src/data';
import { Deep } from '../src/deep';
import { FOSSIL_BOONS, MICRO_BOONS, kitsOwned, newPurse } from '../src/fossils';
import { heatOf, KITS, MODS, modOf } from '../src/heat';
import { newRun, opened } from '../src/run';
import { seedRun } from '../src/seed';
import { newGenome, oval, shedFit, Sim } from '../src/sim';

test('each stage has run modifiers open from the first run, each giving and taking; one that pays counts as heat', () => {
  for (const g of ['s', 'c'] as const) { assert.ok(MODS[g].length >= 3); for (const m of MODS[g]) assert.ok(m.gives && m.takes && m.key.startsWith('m:')); }
  assert.equal(heatOf('s', ['m:titans']), 3); assert.equal(heatOf('s', ['m:rich']), 0); assert.equal(modOf('c', ['swift', 'm:swarm'])?.name, 'Swarming water');
});

test('the Cambrian modifiers change the sea: bites, hunters, giants', () => {
  seedRun('FRONT165'); const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(1, opened([]))); const base = s.D;
  s.run!.heat = ['m:iron']; assert.ok(Math.abs(s.D.hurt - base.hurt * 0.8) < 1e-9, 'iron sea: a fifth less from bites');
  s.run!.heat = ['m:rich']; assert.ok(Math.abs(s.D.speed - base.speed * 1.15) < 1e-9, 'rich water: hunters faster');
});

test('the cell modifiers change the water: food needed', () => {
  const d = new Deep(1); const need = d.need; d.heat = ['m:broth']; assert.ok(d.need < need, `rich broth needs less: ${need} -> ${d.need}`); d.heat = ['m:tough']; assert.ok(d.need > need, 'tough membrane needs more');
});

test('starting kits: one free in each stage, the rest bought in the Fossil record, each opening the next', () => {
  for (const g of ['s', 'c'] as const) { assert.deepEqual(kitsOwned(g, newPurse()), [KITS[g][0].key]); assert.ok(KITS[g].length >= 4); }
  const sea = FOSSIL_BOONS.filter((b) => b.kind === 'kit'), cell = MICRO_BOONS.filter((b) => b.kind === 'kit');
  assert.equal(sea.length, KITS.s.length - 1); assert.equal(cell.length, KITS.c.length - 1); assert.ok(sea.slice(1).every((b, i) => b.needs === sea[i].key));
  for (const k of KITS.s) assert.ok(fs.existsSync(`public/art/${k.art}.webp`), k.art); for (const k of KITS.c) assert.ok(fs.existsSync(`public/art/${k.art}.webp`), k.art);
});

test('an eye grows on top by the head, never mid-back or under the chin when the eyespot can move', () => {
  let g = oval(newGenome('arrow'), 0); for (const k of ['grasp', 'eye'] as PartKey[]) g = shedFit(g, 0, k)!;
  const eye = g.parts.find((q) => q.k === 'eye')!; assert.equal(eye.side, -1); assert.ok(eye.s >= 0.6, `eye at ${eye.s}`);
});

test('the screens are there: two front ends, records, speed and colours in Options, the campaign fork, families in the Codex', () => {
  const h = fs.readFileSync('public/index.html', 'utf8'), m = fs.readFileSync('src/main.ts', 'utf8');
  for (const id of ['hub', 'hub-nav', 'records', 'v-speed', 'v-cb', 'b-fork']) assert.ok(h.includes(`id="${id}"`), id);
  for (const k of ['hub-go', 'hub-new', 'hub-setup', 'hub-shop', 'hub-log', 'hub-rec', 'hub-set']) assert.ok(m.includes(`'${k}'`), k);
  assert.ok(/famShelf\('sea'/.test(m) && /famShelf\('cell'/.test(m)); for (const w of ['organ', 'hard', 'calm']) assert.ok(m.includes(`key: '${w}'`), w);
});
