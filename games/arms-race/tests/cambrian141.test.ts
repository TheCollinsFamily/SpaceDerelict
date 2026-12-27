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
    const s = new Sim(oval(newGenome('arrow'), 0), 'normal'); s.npcs = []; const big = s.spawn('anomalocaris', s.me.x + 1400, s.me.y) /* round 170: was +700, inside the 380-1000 where a part not by the big animal drops, so those counted as near and all 40 were near about 1 run in 6 */; big.len = 220; s.food = s.food.filter((f) => f.kind !== 'part');
    s.moult(); const f = s.food.find((q) => q.kind === 'part'); if (!f) continue; n++; if (Math.hypot(f.x - big.x, f.y - big.y) < big.len * 0.6 + 160) near++;
  }
  assert.ok(n >= 30, `a part was shed (${n} of 40)`); assert.ok(near / n > 0.5 /* round 170: "most of the time", more than half; with the animal at +1400 about 72 percent, and 0.55 failed about 1 run in 50 */ && near < n, `by the big animal ${near} of ${n}, not every time`) /* round 157: was < 0.95, which failed at 38 of 40 by chance (unseeded); the rule is "not every time" */;
});

test('the eyespot, the cheapest sense, says it finds floating parts', () => {
  assert.ok(PART.spot.cost <= 5); assert.match(PART.spot.does, /glint of a floating new part/);
});

test('a big animal near you moults: soft and slow for a while (a giant can be bitten), and its old skin carries a part', () => {
  const s = new Sim(oval(newGenome('arrow'), 0), 'normal'); s.npcs = []; const big = s.spawn('anomalocaris', s.me.x + 500, s.me.y); big.len = 220; big.apex = true; s.food = s.food.filter((f) => f.kind !== 'part');
  s.event('moult'); assert.ok((big.soft ?? 0) > s.time + 15, 'soft for about 18 s'); assert.ok(s.food.some((f) => f.kind === 'part'), 'the old skin carries a part'); assert.ok(s.evs.some((e) => e.k === 'event' && e.what === 'moult'));
  const hp = big.hp; s.harm(big, 1, true, 0); const softHit = hp - big.hp; big.soft = 0; const hp2 = big.hp; s.harm(big, 1, true, 0); assert.ok(softHit > (hp2 - big.hp) * 5, `a bite goes in while soft (${softHit.toFixed(2)} against ${(hp2 - big.hp).toFixed(2)})`);
  const t = new Sim(oval(newGenome('arrow'), 0), 'normal'); t.npcs = []; t.food = t.food.filter((f) => f.kind !== 'part'); t.event('moult'); assert.ok(t.evs.some((e) => e.k === 'event' && e.what === 'carcass'), 'nothing big near: a carcass instead');
});
