import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PartKey, PlanKey, PLANS } from '../src/data';
import { Difficulty } from '../src/sim';
import { play, show } from './bots';

/** The editor has to be worth opening: a lineage that never calls a mate does worse with the same pilot. */
test('a body that never changes pays for it', () => {
  const rate = (evolve: boolean) => { let m = 0, d = 0; for (let i = 0; i < 4; i++) { const r = play('back', 'grasp', 'normal', 1, 60, undefined, evolve); show(evolve ? 'evolves' : 'never evolves', r); m += r.minutes; d += r.deaths; } return { m: m / 4, d: d / 4 }; };
  const y = rate(true), n = rate(false); console.log('evolves', y, 'never', n);
  assert.ok(n.m > y.m * 1.3 || n.d > y.d * 2, 'evolving should clearly matter');
});
