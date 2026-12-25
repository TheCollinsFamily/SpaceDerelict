/** Round 109 (R102d, the round 102 critic: "small animals never pointed out"): the first sea's food pointer marks only what this mouth can eat. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { meal, newGenome, Sim } from '../src/sim';

const near = (s: Sim, p: { x: number; y: number } | undefined) => !!p && Math.hypot(p.x - s.me.x, p.y - s.me.y) < 2400;
test('a mouth that bites is shown meat or a small animal, never plankton or a hunter', () => {
  for (let i = 0; i < 6; i++) { const s = new Sim(newGenome('arrow'), 'normal'); for (let k = 0; k < 120; k++) s.step(1 / 60, { dx: 0, dy: 0, dash: false, shock: false, use: [] });
    const p = meal(s); if (!p) continue; assert.ok(near(s, p));
    const food = s.food.find((f) => f.x === p.x && f.y === p.y), npc = s.npcs.find((n) => n.x === p.x && n.y === p.y);
    if (food) assert.ok(food.kind === 'meat' ? s.me.st.meat : s.me.st.plant, 'food this mouth eats: ' + food.kind);
    else { assert.ok(npc, 'the pointer is on food or an animal'); assert.ok(!npc!.b.hunts && !npc!.apex && npc!.hp < 9, 'a small animal that does not hunt'); } }
});
test('somewhere in the first sea there is something to point at, for a biter and for a grazer', () => {
  for (const plan of ['arrow', 'moll']) { let found = 0; for (let i = 0; i < 6; i++) { const s = new Sim(newGenome(plan as never), 'normal'); for (let k = 0; k < 120; k++) s.step(1 / 60, { dx: 0, dy: 0, dash: false, shock: false, use: [] }); if (meal(s)) found++; } assert.ok(found >= 4, plan + ': found food in ' + found + ' of 6 seas'); }
});
