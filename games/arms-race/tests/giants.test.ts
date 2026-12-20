import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allGiants, helper } from './duel';

if (!helper) test('every giant is beaten by fighting it properly, and not by charging in', async () => {
  const { unfair, W, R, N } = await allGiants(8); console.log(`wise ${W} of ${N}, rash ${R} of ${N}`);
  assert.deepEqual(unfair, []); assert.ok(W > N * 0.55, 'too hard'); assert.ok(R < W * 0.7, 'the fight can be ignored');
});
