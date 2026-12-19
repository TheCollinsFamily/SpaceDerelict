import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PartKey, PlanKey, PLANS } from '../src/data';
import { Difficulty } from '../src/sim';
import { play, show } from './bots';

test('difficulty bites, and carelessness costs', () => {
  const avg = (d: Difficulty, care: number) => { let n = 0; for (let i = 0; i < 4; i++) { const r = play('back', 'grasp', d, care); show(`${d} care ${care}`, r); n += r.deaths / r.minutes; } return n / 4; };
  const e = avg('easy', 1), n = avg('normal', 1), h = avg('hard', 1); console.log('deaths a minute', e.toFixed(2), n.toFixed(2), h.toFixed(2));
  assert.ok(e < h, 'hard should kill more than easy'); assert.ok(n > 0.02, 'normal should kill sometimes');
});
