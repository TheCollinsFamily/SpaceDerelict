/**
 * Careful play must pay: the same runs by a pilot who looks and one who hardly does. Eggs never run out here and every run lasts the same 14 minutes:
 * when runs could end early, the careless ones were over before the hard seas and the answer was partly luck. The true ratio is about 1.5 (six batches).
 * One batch of 20 a side can still mislead, so up to three are pooled before it is called a failure.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fleet, helper, told, Trip, trips } from './counted';

if (!helper) test('careless play costs at least a quarter more deaths a minute', async () => {
  const all: Trip[] = [], toll = (care: number) => { const ts = all.filter((t) => t.care === care); return ts.reduce((a, t) => a + t.deaths, 0) / ts.reduce((a, t) => a + t.min, 0); };
  for (let i = 0; i < 3 && (!i || toll(0) < toll(1) * 1.25); i++) { const got = await trips([...fleet(20, 1, 1), ...fleet(20, 1, 0)].map((o) => ({ ...o, free: true, maxMin: 14 })), 10); assert.equal(got.length, 40); all.push(...got); console.log('deaths a minute, so far: careful', toll(1).toFixed(2), 'careless', toll(0).toFixed(2)); }
  told('careful', all.filter((t) => t.care === 1)); told('careless', all.filter((t) => t.care === 0)); assert.ok(toll(0) >= toll(1) * 1.25, 'care does not pay');
});
