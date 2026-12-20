/** Careful play must pay: the same runs by a pilot who looks and one who hardly does. 24 each: with 12 the answer was sometimes luck. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fleet, helper, told, Trip, trips } from './counted';

if (!helper) test('careless play costs at least a third more deaths a minute', async () => {
  const all = await trips([...fleet(24, 1, 1), ...fleet(24, 1, 0)], 12), toll = (ts: Trip[]) => ts.reduce((a, t) => a + t.deaths, 0) / ts.reduce((a, t) => a + t.min, 0);
  const care = all.filter((t) => t.care >= 1), rash = all.filter((t) => t.care < 1); assert.equal(care.length, 24); assert.equal(rash.length, 24); told('fair, careful', care); told('fair, careless', rash); console.log('deaths a minute: careful', toll(care).toFixed(2), 'careless', toll(rash).toFixed(2));
  assert.ok(toll(rash) > toll(care) * 1.3, 'care does not pay');
});
