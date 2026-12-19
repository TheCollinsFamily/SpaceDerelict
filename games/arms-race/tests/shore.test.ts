import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PartKey, PlanKey, PLANS } from '../src/data';
import { Difficulty } from '../src/sim';
import { play, show } from './bots';

test('every body plan and diet gets from the garden to the shore', () => {
  for (const p of PLANS) for (const m of ['rasp', 'grasp'] as PartKey[]) { const r = play(p.key, m, 'normal'); show(p.key + ' ' + m, r); assert.ok(r.done, p.key + ' ' + m + ' stuck in tier ' + r.tier); assert.ok(r.minutes > 10, 'too short: ' + r.minutes); assert.ok(r.parts >= 8, p.key + ' ' + m + ' found only ' + r.parts + ' parts'); }
});
