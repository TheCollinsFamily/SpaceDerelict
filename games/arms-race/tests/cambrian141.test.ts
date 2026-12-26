/** Dec 26 2026, Collins on the Cambrian: "I would have the floating new parts mostly next to big boss things (happened naturally and was really cool) and
 *  maybe a way or early easy to get organ to sense them". A shed part now drifts by the biggest animal in reach three times in four; the eyespot's
 *  words say it catches their glint (the gold arrow is drawn in main.ts marks). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PART } from '../src/data';
import { newGenome, oval, Sim } from '../src/sim';

test('a floating new part drifts beside the big animal in reach, most of the time', () => {
  let near = 0, n = 0;
  for (let i = 0; i < 40; i++) {
    const s = new Sim(oval(newGenome('arrow'), 0), 'normal'); s.npcs = []; const big = s.spawn('anomalocaris', s.me.x + 700, s.me.y); big.len = 220; s.food = s.food.filter((f) => f.kind !== 'part');
    s.moult(); const f = s.food.find((q) => q.kind === 'part'); if (!f) continue; n++; if (Math.hypot(f.x - big.x, f.y - big.y) < big.len * 0.6 + 160) near++;
  }
  assert.ok(n >= 30, `a part was shed (${n} of 40)`); assert.ok(near / n > 0.55 && near / n < 0.95, `by the big animal ${near} of ${n}, not every time`);
});

test('the eyespot, the cheapest sense, says it finds floating parts', () => {
  assert.ok(PART.spot.cost <= 5); assert.match(PART.spot.does, /glint of a floating new part/);
});
