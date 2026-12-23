/** The deep past: both stages can be played through in a few minutes each, first life ends on the third purple bacterium, and what is eaten may stay. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Deep, INVENT, pilot, PURPLES } from '../src/deep';

const play = (care = 1, max = 1200) => { const d = new Deep(0); let t = 0, stage1 = 0, fits = 0; while (!d.done && t < max) { if (d.fit) fits++; d.step(1 / 30, pilot(d, care)); t += 1 / 30; if (d.stage === 1 && !stage1) stage1 = t; d.evs = []; } return { done: d.done, minutes: t / 60, first: stage1 / 60, deaths: d.deaths, fits, d }; };
test('a pilot gets through both stages, in minutes; first life is short, and the cell unlocks and fits parts', () => {
  const runs = Array.from({ length: 6 }, () => play()); for (const r of runs) { console.log(`done ${r.done} in ${r.minutes.toFixed(1)} min (first life ${r.first.toFixed(1)}), ${r.deaths} deaths, unlocked ${r.d.unlocked.join(' ')} | on ${[...r.d.has].join(' ')} | cells ${r.d.cells} | ${r.d.guests.join(' ')}`);
    assert.ok(r.done); /* the floor only catches a first life that ends at once. Round 41 (3 purple bacteria, not 10): the pilot eats the third in 2.0 s at the fastest of 200 lives (5% 3.3, median 5.9, max 15.6), and the swallow at the end adds 5.5 s, so the fastest whole first life is about 0.125 min */ assert.ok(r.first > 0.08 && r.first < 3.5, 'first life ' + r.first); assert.ok(r.minutes - r.first > 1.5 && r.minutes - r.first < 10, 'the cell ' + (r.minutes - r.first)); assert.ok(r.d.guests.includes('mito')); assert.ok(r.d.unlocked.length >= 3, 'unlocked ' + r.d.unlocked.join(' ')); assert.ok(r.d.held >= 2); assert.ok(r.d.held <= r.d.room); }
});
test('first life: no divisions and no choices; the third purple bacterium stays and the stage turns', () => {
  const d = new Deep(0); const touch = () => { d.things = [{ id: 1, k: 'purple', x: d.me.x, y: d.me.y, vx: 0, vy: 0, a: 0, r: 9, hp: 1, t: 0, got: 0, stuck: false, c: 0 }]; d.move(d.things[0], 1 / 30); };
  for (let i = 1; i < PURPLES; i++) { touch(); assert.equal(d.purples, i); assert.ok(!d.ending, 'not before the last'); assert.ok(!d.fit); }
  d.me.got = 999; d.feed(1, false); assert.equal(d.div, 0, 'first life never divides'); assert.ok(!d.fit);
  touch(); assert.ok(d.ending > 0); assert.ok(d.evs.some((e) => e.k === 'merge')); for (let i = 0; i < 200; i++) d.step(1 / 30, { dx: 0, dy: 0, dash: false }); assert.equal(d.stage, 1); assert.ok(d.guests.includes('mito'));
});
test('every invention is told, with its science, and the guesses say so', () => { for (const l of Object.values(INVENT)) { assert.ok(l.length >= 6); for (const i of l) assert.ok(i.does.length > 15 && i.science.length > 60, i.key); } assert.ok(INVENT[0].filter((i) => i.guess).length >= 2); });
test('the inventions change what they say', () => {
  const a = new Deep(0), b = new Deep(0); b.has.add('motor'); assert.ok(b.speed > a.speed * 1.9); const c = new Deep(1); const s = c.gulp; c.unlock('pseudo'); c.apply(['pseudo']); assert.ok(c.gulp > s);
  const w = new Deep(0, 'pyrite'); w.things = [{ id: 1, k: 'cheat', x: w.me.x + 10, y: w.me.y, vx: 0, vy: 0, a: 0, r: 6, hp: 1, t: 1, got: 0, stuck: false, c: 0 }]; w.step(1 / 30, { dx: 0, dy: 0, dash: false }); assert.ok(!w.things.some((t) => t.stuck));
});
/* round 58 (Collins: "chloroplast upgrade should only happen when you have cell walls"): a blue-green bacterium stays only in a walled cell */
test('what is eaten may stay: a chloroplast only in a cell with a wall', () => { const eat = (d: Deep) => { for (let i = 0; i < 200; i++) { d.things = [{ id: i, k: 'blue', x: d.me.x, y: d.me.y, vx: 0, vy: 0, a: 0, r: 5, hp: 1, t: 0, got: 0, stuck: false, c: 0 }]; d.me.got = 0; d.move(d.things[0], 1 / 30); } return d.guests.filter((g) => g === 'chloro').length; };
  const soft = new Deep(1), evs: string[] = []; assert.equal(eat(soft), 0, 'no wall, no chloroplast'); assert.ok(soft.evs.some((e) => e.k === 'nochloro'), 'and it says why'); void evs;
  const walled = new Deep(1); walled.unlock('shell'); walled.apply(['shell']); assert.equal(eat(walled), 1, 'a wall: the first one stays'); });
test('every origin of life has its film, its science, and its gift', async () => {
  const { ORIGINS } = await import('../src/origins'), fs = await import('node:fs'), path = await import('node:path');
  assert.equal(ORIGINS.length, 10); for (const o of ORIGINS) { assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', 'film', 'o_' + o.key + '.webm')), o.key); assert.ok(o.slides.join(' ').length > 200 && o.gives.length > 20 && o.who.length > 8, o.key); }
  assert.ok(new Deep(0, 'rna').has.has('copy')); assert.ok(new Deep(0, 'vent').has.has('pump')); assert.ok(new Deep(0, 'pyrite').has.has('wall')); assert.equal(new Deep(0, 'space').has.size, 1);
  assert.ok(new Deep(0, 'pond').need < new Deep(0, 'soup').need); assert.ok(new Deep(0, 'lipid').me.max > new Deep(0, 'soup').me.max);
  const m = new Deep(0, 'metab'); m.step(1, { dx: 0, dy: 0, dash: false }); assert.ok(m.me.got > 0);
});
