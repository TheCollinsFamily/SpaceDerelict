/** The deep past: both stages can be played through in a few minutes each, the inventions do what they say, and what is eaten may stay. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Deep, INVENT, pilot } from '../src/deep';

const play = (care = 1, max = 900) => { const d = new Deep(0); let t = 0, stage1 = 0; while (!d.done && t < max) { d.step(1 / 30, pilot(d, care)); t += 1 / 30; if (d.stage === 1 && !stage1) stage1 = t; d.evs = []; } return { done: d.done, minutes: t / 60, first: stage1 / 60, deaths: d.deaths, d }; };
test('a pilot gets through both stages, in minutes, and the merger gives a mitochondrion', () => {
  const runs = Array.from({ length: 6 }, () => play()); for (const r of runs) { console.log(`done ${r.done} in ${r.minutes.toFixed(1)} min (first life ${r.first.toFixed(1)}), ${r.deaths} deaths, ${[...r.d.has].join(' ')} | ${r.d.guests.join(' ')}`); assert.ok(r.done); assert.ok(r.first > 1.2 && r.first < 7, 'first life ' + r.first); assert.ok(r.minutes - r.first > 0.8 && r.minutes - r.first < 9, 'the cell ' + (r.minutes - r.first)); assert.ok(r.d.guests.includes('mito')); assert.equal(r.d.has.size, 4); }
});
test('every invention is told, with its science, and the guesses say so', () => { for (const l of Object.values(INVENT)) { assert.ok(l.length >= 6); for (const i of l) assert.ok(i.does.length > 15 && i.science.length > 60, i.key); } assert.ok(INVENT[0].filter((i) => i.guess).length >= 2); });
test('the inventions change what they say', () => {
  const a = new Deep(0), b = new Deep(0); b.choose('motor'); assert.ok(b.speed > a.speed * 1.9); const c = new Deep(1); const s = c.gulp; c.choose('pseudo'); assert.ok(c.gulp > s);
  const w = new Deep(0); w.choose('wall'); w.things = [{ id: 1, k: 'cheat', x: w.me.x + 10, y: w.me.y, vx: 0, vy: 0, a: 0, r: 6, hp: 1, t: 1, got: 0, stuck: false, c: 0 }]; w.step(1 / 30, { dx: 0, dy: 0, dash: false }); assert.ok(!w.things.some((t) => t.stuck));
});
test('what is eaten may stay', () => { const d = new Deep(1); let n = 0; for (let i = 0; i < 200; i++) { d.things = [{ id: i, k: 'blue', x: d.me.x, y: d.me.y, vx: 0, vy: 0, a: 0, r: 5, hp: 1, t: 0, got: 0, stuck: false, c: 0 }]; d.me.got = 0; d.move(d.things[0], 1 / 30); } n = d.guests.filter((g) => g === 'chloro').length; assert.equal(n, 1); });
test('every origin of life has its film, its science, and its gift', async () => {
  const { ORIGINS } = await import('../src/origins'), fs = await import('node:fs'), path = await import('node:path');
  assert.equal(ORIGINS.length, 10); for (const o of ORIGINS) { assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', 'film', 'o_' + o.key + '.webm')), o.key); assert.ok(o.slides.join(' ').length > 200 && o.gives.length > 20 && o.who.length > 8, o.key); }
  assert.ok(new Deep(0, 'rna').has.has('copy')); assert.ok(new Deep(0, 'vent').has.has('pump')); assert.ok(new Deep(0, 'pyrite').has.has('wall')); assert.equal(new Deep(0, 'space').has.size, 1);
  assert.ok(new Deep(0, 'pond').need < new Deep(0, 'soup').need); assert.ok(new Deep(0, 'lipid').me.max > new Deep(0, 'soup').me.max);
  const m = new Deep(0, 'metab'); m.step(1, { dx: 0, dy: 0, dash: false }); assert.ok(m.me.got > 0);
});
