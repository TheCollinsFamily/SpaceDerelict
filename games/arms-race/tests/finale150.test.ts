/** Round 150 (the stand-in on round 149: the dying sea must "read and play as a climax on screen": the danger in frame, losing possible on
 *  Normal, and a test start straight into the last sea). Fair is the Normal rung (level 1, three eggs). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHORE } from '../src/data';
import { newRun, opened } from '../src/run';
import { seedRun } from '../src/seed';
import { Bot, DUSK, newGenome, Sim } from '../src/sim';

const finale = (level: number, code: string) => { seedRun(code); const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(level, opened([]))); s.toLastSea(); s.checkGrow(); return s; };

test('the test start walks a run to the last sea with a drafted body, and the dying sea begins at once', () => {
  const s = finale(1, 'WALK1');
  assert.equal(s.tier, SHORE); assert.ok(s.sheds.length >= SHORE - 1, `parts ${s.sheds}`); assert.ok(s.run!.muts.length >= SHORE - 1, `mutations ${s.run!.muts}`);
  assert.ok(s.dusk, 'the dying sea has begun'); assert.ok(!s.fork && !s.shed && !s.run!.draft, 'nothing left to choose first');
});

test('the dead water stays in frame: from 15 s on, its edge is on screen below the animal nearly all the time', () => {
  const s = finale(1, 'EDGE1'), b = new Bot(1); let seen = 0, third = 0, n = 0;
  for (let t = 0; t < 70 * 60 && !s.ashore && !s.run!.over; t++) { s.step(1 / 60, b.input(s)); s.evs = []; if (s.dusk && s.dusk.t > 15 && s.deadT <= 0) { n++; const below = s.anoxia - s.me.y; if (below > -40 && below < s.halfV * 1.02) seen++; if (below > s.halfV / 3 && below < s.halfV * 1.02) third++; } }
  console.log('edge in frame below the animal', seen, 'of', n, 'frames; in the bottom third', third); assert.ok(n > 600 && seen / n > 0.9, `${seen} of ${n}`);
});

test('on Fair (Normal) the dying sea costs lives, and a careless swimmer dies there for good', () => {
  let deaths = 0, out = 0; const climbs: number[] = []; for (let i = 0; i < 4; i++) { const s = finale(1, 'FAIR' + i), b = new Bot(1); const d0 = s.deaths;
    let opened = -1; for (let t = 0; t < 90 * 60 && !s.ashore && !s.run!.over; t++) { s.step(1 / 60, b.input(s)); s.evs = []; if (opened < 0 && s.dusk?.open) opened = t; if (s.ashore && opened >= 0) climbs.push((t - opened) / 60); } deaths += s.deaths - d0; if (s.ashore) out++; }
  console.log('Fair: out', out, 'of 4, deaths', deaths, 'climbs', climbs.map((x) => x.toFixed(1)).join(', '), 's'); assert.ok(deaths >= 1, `deaths ${deaths}`); assert.ok(climbs.every((x) => x >= 3), 'the way up is a real climb (the bloom kept it shut)'); assert.ok(out >= 2, `out ${out}`);
  const s = finale(1, 'IDLE'); for (let t = 0; t < 150 * 60 && !s.run!.over; t++) { s.step(1 / 60, { dx: 0, dy: 0, dash: false, shock: false }); s.evs = []; }
  console.log('idle on Fair: over', s.run!.over, 'deaths', s.deaths, 'at', Math.round(s.dusk?.t ?? -1), 's'); assert.equal(s.run!.over, 'lost');
});
