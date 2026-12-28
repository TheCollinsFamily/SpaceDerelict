/** Round 179 (the RFab Station stand-in, on round 178: "make cutaways happen in every sea, and make each one read at a glance. A documentary
 *  never waits 300 s and hopes for a chase. It films the chase it knows is coming"): staged hunts, readable prey, a death frame whose killer
 *  faces your animal, and a quick seeded proof. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { facesYou } from '../src/reel';

const main = fs.readFileSync('src/main.ts', 'utf8'), tool = fs.readFileSync('tools/cutaway.cjs', 'utf8');
const body = (x: number, y: number, len: number, a: number) => ({ len, spine: Array.from({ length: 9 }, (_, i) => ({ x: x + Math.cos(a) * (len / 2 - (i * len) / 8), y: y + Math.sin(a) * (len / 2 - (i * len) / 8) })) });

test('a quiet sea stages its hunt: a hunter and a readable prey set down out of sight, close and closing, then cut to', () => {
  assert.ok(main.includes('const CUT_STAGE = 25;'), 'after 25 s past the first 20 with nothing to cut to');
  assert.ok(main.includes("staged = !found && (forced || giantOnly || sim.time - cutSeaAt >= CUT_FIRST + CUT_STAGE)"), 'a real chase first; a staged one only when none');
  assert.ok(main.includes('o.len >= h.len * 0.3 && o.len < h.len * 0.8'), 'prey a third to four fifths of the hunter');
  assert.ok(main.includes("far = Math.max(hw + span * 0.6 + 60, 700 + span * 0.5) /* past the screen's edge and the hunter's sight of you */"), 'out of your view and the hunter\'s sight');
  assert.ok(main.includes('prey: p, state: \'calm\', t: 2, peace: CUT_T + 2'), 'given its prey, and peace from you for the cut');
  assert.ok(main.includes('for (const k of keep) { Object.assign(k.n, k.o); k.n.spine = k.sp; }'), 'a pair that will not do is put back where it was');
  assert.ok(main.includes('if (!hunters.some((n) => !n.apex) && sim.T.hunters.length && cutSpawned !== sim.tier'), 'none of the sea\'s hunters about: one comes in');
  assert.ok(main.includes('const giantOnly = !sim.T.hunters.length && sim.npcs.some((n) => n.apex'), 'a sea where nothing hunts yet films its giant on other prey before it finds you');
});

test('a cut reads at a glance: prey a quarter of the hunter or more, close ahead of its head, nothing big in front', () => {
  assert.ok(main.includes("if (p.len < h.len * 0.25) return 'small-prey'; if (cutGap(h, p) > h.len * 1.2 + p.len * 0.5) return 'prey-far';"));
  assert.ok(main.includes("return 'crowded';") && main.includes("o.b.life !== 'crawl' /* the seabed's own crawlers are its floor, not its foreground */"));
});

test('the death frame: a near frame only of a hunter turned to your animal; an older told frame before your animal alone', () => {
  const me = body(0, 0, 100, 0);
  assert.equal(facesYou(me, body(-160, 0, 140, 0)), true, 'behind your animal, head towards it');
  assert.equal(facesYou(me, body(-160, 0, 140, Math.PI)), false, 'beside it, head turned away (r178-take-7-end-phone.jpg)');
  assert.ok(main.includes('n0 = told ?? near.find((n) => faces(n) && !hides(n) && !clutter(n))') && main.includes('if (!n0) return; const n = n0;'));
  assert.ok(main.includes('killer(aliveTold) && fresh(aliveTold, 40) ? aliveTold : won ? null : last;') && main.includes('const last = fresh(aliveMe, 20) ? aliveMe : null;'), 'never another hunter\'s frame');
});

test('the quick proof: each sea on a seed, its hunt staged 5 s in, about 30 s a sea', () => {
  assert.ok(main.includes('stageCut: () => { cutStageNow = true; }'));
  assert.ok(tool.includes("QUICK = process.argv.includes('--quick'), MAX = +arg('max', QUICK ? 40 : 300)") && tool.includes('A.stageCut();') && tool.includes("arg('seeds-from', '')"));
});
