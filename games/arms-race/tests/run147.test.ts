/** Round 147 (the stand-in: "make the cell stage a complete game you can finish on its own ... a final place with a finale ... a choice at
 *  every division"): a cell run from its start screen offers a choice of parts at every division, ends in the finale place where your kind
 *  gather, and is won by joining a stranger of your kind there; a seep draws you in. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Deep, EITHER, pilot, draftFor } from '../src/deep';
import { rng, seedRun, unseed } from '../src/seed';
import { PLACES, PLACE_START, placeDraw } from '../src/places';

const run = () => { const d = new Deep(1); d.branches = true; return d; };

test('every division offers two or three parts, often two rivals so the choice costs something, and the one taken is yours to fit', () => {
  let rivalsSeen = 0; for (let i = 0; i < 40; i++) { const d = run(), o = draftFor(d, Math.random)!; assert.ok(o.length >= 2 && o.length <= 3); assert.equal(new Set(o).size, o.length); if (EITHER.some((g) => o.filter((k) => g.includes(k)).length >= 2)) rivalsSeen++; }
  assert.ok(rivalsSeen >= 30, `a rival pair in ${rivalsSeen} of 40 offers`);
  const d = run(); d.divide(); assert.ok(d.draft, 'offered at the division'); const k = d.draft![1]; d.draftPick(k); assert.equal(d.draft, null); assert.ok(d.unlocked.includes(k), 'taken'); assert.ok(d.fresh.includes(k));
  const kid = new Deep(1); kid.divide(); assert.equal(kid.draft, null, 'the children\u2019s page is never offered one');
  const many = new Set<string>(); for (let i = 0; i < 12; i++) { const e = run(); e.divide(); many.add(e.draft!.join()); } assert.ok(many.size >= 6, 'builds differ from run to run');
});

test('the finale is never offered at a fork; the run drifts there after its last division and is won by joining a stranger of your kind', (t) => {
  const forks = rng('FORK147');
  for (let i = 0; i < 30; i++) assert.ok(!placeDraw([...PLACE_START, 'vent', 'dark'], 'mat', 3, forks).includes('gather'));
  assert.ok(PLACES.gather.prize.includes('won'));

  // One independent start per choice policy. Replay another quartet with
  // CELL_SEEDS=A,B,C,D, keeping a losing code in its original slot.
  // CELL24 recovers on its last copy. CELL21 exhausted its copies before gather.
  const codes = (process.env.CELL_SEEDS ?? 'CELL24,CELL21,CELL2,CELL3').split(',');
  assert.equal(codes.length, 4);
  t.after(unseed);
  const reports: string[] = [];
  let won = 0;
  for (const [slot, code] of codes.entries()) {
    assert.match(code, /^[A-Z0-9]{1,8}$/i);
    const start = `seed=${seedRun(code)} autoPlace=${slot}`;
    t.diagnostic(start);
    const d = run();
    d.autoPlace = slot;
    const events: string[] = [];
    let steps = 0, closest = Infinity, away = 0, fused = false;
    while (!d.done && !d.lost && steps < 1200 * 30) {
      if (d.fit || d.draft || d.placeOffer || d.wild.offer) d.autoFit();
      const input = pilot(d, 1), f = d.fin;
      if (f && f.stage < 2) {
        const mate = d.things.find(q => q.id === f.mate && q.hp > 0);
        if (mate) {
          const x = mate.x - d.me.x, y = mate.y - d.me.y;
          closest = Math.min(closest, Math.hypot(x, y));
          if (input.dx * x + input.dy * y < 0) away++;
        }
      }
      const deaths = d.deaths;
      d.step(1 / 30, input);
      steps++;
      const at = (steps / 30).toFixed(1);
      if (d.deaths > deaths) events.push(`${at}s death in ${d.place} stage ${d.fin?.stage ?? '-'}`);
      for (const e of d.evs) {
        if (e.k === 'fin') events.push(`${at}s stage ${e.stage}`);
        if (e.k === 'fuse') { fused = true; events.push(`${at}s fuse`); }
      }
      d.evs = [];
    }
    const approach = closest === Infinity ? 'no approach' :
      `closest before courting=${Math.round(closest)}, steering away=${(away / 30).toFixed(1)}s`;
    const report = `${start} ${d.lost ? 'lost' : d.done ? 'won' : 'timeout'} at step ${steps}, ${d.route.join(' > ')}, ${approach}, ${events.join(', ')}`;
    reports.push(report);
    t.diagnostic(report);
    if (d.lost) continue;
    assert.ok(d.done && fused, report);
    assert.equal(d.route.at(-1), 'gather', report);
    assert.ok(d.route.length >= 4, 'three forks on the way: ' + report);
    won++;
  }
  assert.ok(won >= 3, `${won} of 4 won
${reports.join('\n')}`);
});

test('a warm seep draws you in', () => {
  const d = run(); d.goPlace('vent');
  // Measure one real seep. Overlapping vents can pull in opposite directions at the probe.
  const v = d.vents[0];
  d.vents = [v];
  const x = v.x + v.r * 1.2, y = v.y, [fx] = d.flow(x, y);
  const m = run(); m.goPlace('mat'); const [mx] = m.flow(x, y);
  assert.ok(fx < mx - 15, `pulled toward the vent: ${fx.toFixed(0)} against ${mx.toFixed(0)}`);
});

test('a run from the start screen can be lost: its last copy bursts and the run is over; the children\u2019s page never runs out', () => {
  const d = run(); assert.equal(d.copies, 3); d.deaths = 2; d.respawn(); assert.ok(!d.lost, 'two bursts: a copy left'); d.deaths = 3; d.respawn(); assert.ok(d.lost, 'the third ends it');
  const deep = run(); deep.water = 3; assert.equal(deep.copies, 2); const kid = new Deep(1); kid.deaths = 9; kid.respawn(); assert.ok(!kid.lost);
});
