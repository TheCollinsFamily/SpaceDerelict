/** Round 135: a young that takes over after you die is not born into the jaws that killed you (a real-time run lost three lives in ten seconds that way). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGenome, Sim } from '../src/sim';
import { BEAST } from '../src/data';

test('taking over a young: the hunter that killed you, and those near, leave it a few seconds', () => {
  const s = new Sim(newGenome('arrow'), 'normal'); s.tier = 3; s.brood = [s.young(0)]; const k = s.brood[0]; k.alive = true;
  const id = Object.keys(BEAST).find((i) => BEAST[i].hunts && !BEAST[i].apex && BEAST[i].life !== 'fixed')!, far = Object.keys(BEAST).filter((i) => BEAST[i].hunts && i !== id)[0];
  const killer = s.spawn(id, k.x + 120, k.y), near = s.spawn(far, k.x - 300, k.y), away = s.spawn(far, k.x + 2400, k.y);
  for (const n of [killer, near, away]) { n.peace = 0; n.state = 'hunt' as any; }
  s.die(BEAST[id].name); s.rebirth(); assert.equal(s.me, k, 'the young took over');
  assert.ok(killer.peace >= 5, `killer peace ${killer.peace}`); assert.ok(near.peace >= 3.5, `near ${near.peace}`); assert.equal(away.peace, 0, 'far away, nothing changes');
  assert.ok(k.hp < k.st.hp || !s.run, 'still punished: no fresh health on a run');
});
