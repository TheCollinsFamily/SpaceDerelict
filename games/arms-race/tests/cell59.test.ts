/** Round 59: the cell stage's stakes (a bite knocks a colony cell loose: swim into her in time or lose her; a wall or spring threads save her;
 *  gentle on the children's tablet), and the event for the first cilia (the reward moment). The moments themselves are drawn (deepdraw.ts
 *  DeepView.beat) and looked at in notes/cell-r59. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLONY_GOAL, Deep, LOOSE, pilot } from '../src/deep';

const colony = (n: number) => { const d = new Deep(1); for (let i = 1; i < n; i++) d.apply([], true); d.things = []; d.calm = 1e9; return d; };
const loose = (d: Deep) => d.things.find((t) => t.loose !== undefined && t.loose > 0);
const run = (d: Deep, s: number, f?: () => void) => { for (let t = 0; t < s; t += 1 / 60) { f?.(); d.step(1 / 60, { dx: 0, dy: 0, dash: false }); } };

test('a bite knocks a colony cell loose: the colony is one smaller, and she drifts off', () => {
  const d = colony(3), max = d.me.max; assert.equal(d.cells, 3);
  d.harm(1, d.me.x + 30, d.me.y, true); assert.equal(d.cells, 2, 'one fewer'); assert.equal(d.me.max, max - 2, 'her two lives went with her');
  const q = loose(d)!; assert.ok(q, 'she is out there'); assert.ok(d.evs.some((e) => e.k === 'loose'));
  assert.ok(q.x < d.me.x, 'knocked off the far side from the biter'); run(d, 0.5); assert.ok(Math.hypot(q.x - d.me.x, q.y - d.me.y) > d.me.r + q.r + 8, 'clear of you');
  d.me.hurt = 0; d.harm(1, d.me.x + 30, d.me.y, true); assert.equal(d.cells, 2, 'only one loose at a time');
});

test('swim into her in time and she joins again; too late and she is gone', () => {
  const d = colony(3); d.harm(1, d.me.x + 30, d.me.y, true); run(d, 1); const q = loose(d)!; d.me.x = q.x - d.me.r - q.r; d.me.y = q.y; run(d, 0.1);
  assert.equal(d.cells, 3, 'back together'); assert.equal(d.savedCells, 1); assert.ok(d.evs.some((e) => e.k === 'rejoin'));
  const e = colony(3); e.harm(1, e.me.x + 30, e.me.y, true); run(e, LOOSE.t + 0.5, () => { e.me.x += 3; });
  assert.equal(e.cells, 2, 'lost'); assert.equal(e.lostCells, 1); assert.ok(e.evs.some((x) => x.k === 'lostcell')); run(e, 14); assert.ok(!e.things.some((t) => t.loose !== undefined), 'she swam away for good');
});

test('a wall or spring threads save her; never once the way out is open; never the last cell', () => {
  const w = new Deep(1); w.unlock('shell'); w.apply(['shell'], true); w.apply(['shell'], true); w.things = []; w.harm(1, w.me.x + 30, w.me.y, true); assert.equal(w.cells, 3, 'a wall halves the bite: nobody knocked loose');
  const s = new Deep(1); s.unlock('tricho'); s.apply(['tricho'], true); s.apply(['tricho'], true); s.things = []; s.harm(1, s.me.x + 30, s.me.y, true); assert.equal(s.cells, 3, 'spring threads stop the bite');
  const o = colony(COLONY_GOAL); o.open = true; o.harm(1, o.me.x + 30, o.me.y, true); assert.equal(o.cells, COLONY_GOAL, 'not after the way is open');
  const a = colony(1); a.harm(1, a.me.x + 30, a.me.y, true); assert.equal(a.cells, 1); assert.ok(!loose(a));
  const n = colony(3); n.harm(0.5, n.me.x + 30, n.me.y, true); assert.equal(n.cells, 3, 'a light blow keeps her');
});

test('on the children\'s tablet she swims back to you by herself', () => {
  const d = colony(3); d.gentle = true; d.harm(1, d.me.x + 30, d.me.y, true); assert.equal(d.cells, 2); run(d, LOOSE.kidsT);
  assert.equal(d.cells, 3, 'she came back'); assert.equal(d.lostCells, 0);
});

test('the first cilia on you are an event (the reward moment), once, and say whether a whip came before', () => {
  const d = new Deep(1); d.unlock('whip'); d.apply(['whip']); d.unlock('cilia'); d.org.centri = 2; d.evs = []; d.apply(['cilia']);
  const e = d.evs.find((x) => x.k === 'ciliagot'); assert.ok(e && e.k === 'ciliagot' && e.whip, 'after the whip'); d.evs = []; d.apply(['cilia']); assert.ok(!d.evs.some((x) => x.k === 'ciliagot'), 'once');
  const b = new Deep(1); b.unlock('cilia'); b.org.centri = 2; b.apply(['cilia']); const f = b.evs.find((x) => x.k === 'ciliagot'); assert.ok(f && f.k === 'ciliagot' && !f.whip);
});

test('with the stakes the stage is still finished: a pilot that goes back for her keeps her, one that does not loses some', () => {
  const go = (care: number) => { let lost = 0, saved = 0, knocked = 0; const mins: number[] = [];
    for (let r = 0; r < 5; r++) { const d = new Deep(1); let t = 0; while (!d.done && t < 1500) { d.step(1 / 30, pilot(d, care)); t += 1 / 30; knocked += d.evs.filter((e) => e.k === 'loose').length; d.evs = []; } assert.ok(d.done, 'run ' + r + ' done'); mins.push(t / 60); lost += d.lostCells; saved += d.savedCells; }
    console.log(`5 pilot runs, care ${care}: ${knocked} knocked loose, ${saved} taken back, ${lost} lost; minutes ${mins.map((m) => m.toFixed(1)).join(' ')}`); assert.ok(Math.max(...mins) < 15); return { lost, saved, knocked }; };
  const good = go(1), rash = go(0.7); assert.ok(good.knocked + rash.knocked > 0, 'bites do knock cells loose in play'); assert.ok(good.saved >= good.lost, 'going back for her pays');
});

/* Dec 24 2026: this said "loses none" over 3 random runs, which even the old start failed by chance (measured: 8 cells lost in 60 runs with the
 * old start, a mitochondrion already inside). Losing a knocked-loose cell is part of the game on the tablet too; what must hold is that the
 * tablet is not harder than that, and that the first mitochondrion (the trail's purple bacterium, Deep.lure) comes early. */
test('a child on the tablet (gentle) rarely loses a cell, still finishes, and gets the first mitochondrion early', () => {
  let lost = 0, early = 0; const R = 12; for (let r = 0; r < R; r++) { const d = new Deep(1); d.gentle = true; let t = 0, got = -1; while (!d.done && t < 1500) { d.step(1 / 30, pilot(d, 0.6)); t += 1 / 30; if (got < 0 && d.guests.includes('mito')) got = t; d.evs = []; } assert.ok(d.done, 'done'); lost += d.lostCells; if (got >= 0 && got < 10) early++; }
  assert.ok(lost <= 3, `at most 3 cells lost in ${R} runs (the old start lost 1 to 2.5 per 12): ${lost}`); assert.ok(early >= R / 2, `the first mitochondrion within 10 s in at least half the runs: ${early} of ${R}`);
});

test('a near miss: every escape is counted for the end card, its beat comes at most once in 20 s, only in the cell stage', () => {
  const d = colony(2); d.evs.length = 0; d.nearMiss(); d.nearMiss(); assert.equal(d.nears, 2, 'both counted'); assert.equal(d.evs.filter((e) => e.k === 'nearmiss').length, 1, 'one beat');
  d.time += Deep.NEAR_GAP + 0.1; d.nearMiss(); assert.equal(d.evs.filter((e) => e.k === 'nearmiss').length, 2, 'again after the gap');
  const z = new Deep(0); z.nearMiss(); assert.equal(z.nears, 0, 'not in first life');
  // getting away on your last life is one
  const p = colony(2); p.things = []; p.me.hp = 1; p.time = 10; p.pipT = 10; p.harmT = 10; run(p, 4.3); assert.equal(p.nears, 1, 'got away on the last life');
});

test('the first chloroplast that stays is timed for the end card', () => {
  const d = new Deep(1); d.unlock('shell'); d.apply(['shell'], true); assert.equal(d.symAt, -1); d.time = 72;
  d.eat({ id: 99001, k: 'blue', x: d.me.x, y: d.me.y, vx: 0, vy: 0, a: 0, r: 6, hp: 1, t: 0, got: 0, stuck: false, c: 0 } as never); assert.equal(d.symAt, 72);
});
