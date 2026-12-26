/** Rounds 135-137: a young that takes over after you die is not born into the jaws that killed you (real-time runs lost three lives in ten seconds that way, then
 *  three in 14 s to a pack of Sanctacaris). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGenome, Sim } from '../src/sim';
import { BEAST } from '../src/data';

test('taking over a young: the safest young, the hunters near it turn away, and 3 s untouchable', () => {
  const s = new Sim(newGenome('arrow'), 'normal'); s.tier = 3; s.brood = [s.young(0), s.young(1)]; const [risky, safe] = s.brood; for (const b of s.brood) b.alive = true; safe.x = risky.x + 1200; safe.y = risky.y;
  const id = Object.keys(BEAST).find((i) => BEAST[i].hunts && !BEAST[i].apex && BEAST[i].life !== 'fixed')!, far = Object.keys(BEAST).filter((i) => BEAST[i].hunts && !BEAST[i].apex && i !== id)[0];
  const killer = s.spawn(id, risky.x + 60, risky.y), near = s.spawn(far, safe.x + 1000, safe.y), away = s.spawn(far, safe.x + 2400, safe.y);
  for (const n of [killer, near, away]) { n.peace = 0; n.state = 'hunt' as any; }
  s.die(BEAST[id].name); s.rebirth(); assert.equal(s.me, safe, 'the young farthest from any hunter took over');
  assert.equal(near.state, 'flee', 'a hunter near it turns away'); assert.ok(near.peace >= 6.5, `and leaves it ${near.peace} s`); assert.equal(away.peace, 0, 'far away, nothing changes');
  assert.ok(safe.hurt >= 3, 'nothing can hurt it for 3 s, stings included'); assert.equal(s.brood.length, 1, 'the other young is still yours');
});

test('the later the sea, the longer the clearing at a take-over', () => {
  const at = (tier: number) => { const s = new Sim(newGenome('arrow'), 'normal'); s.tier = tier; s.brood = [s.young(0)]; s.brood[0].alive = true;
    const id = Object.keys(BEAST).find((i) => BEAST[i].hunts && !BEAST[i].apex && BEAST[i].life !== 'fixed')!, n = s.spawn(id, s.brood[0].x + 500, s.brood[0].y); n.peace = 0; s.die('the ice'); s.rebirth(); return n.peace; };
  assert.ok(at(10) >= 10 && at(10) > at(3), `last sea ${at(10)} s, fourth ${at(3)} s`);
});

test('a hunter that comes into the sea during the clearing keeps out of it too', () => {
  const s = new Sim(newGenome('arrow'), 'normal'); s.tier = 10; s.brood = [s.young(0)]; s.brood[0].alive = true; s.die('the ice'); s.rebirth();
  const id = Object.keys(BEAST).find((i) => BEAST[i].hunts && !BEAST[i].apex && BEAST[i].life !== 'fixed')!, n = s.spawn(id, s.me.x + 400, s.me.y);
  assert.ok(n.peace >= 9, `a newcomer leaves the young ${n.peace} s`);
});
