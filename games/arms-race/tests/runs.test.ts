/** Whole counted runs, played by bots from the first egg to the end. Wide limits: tools/tune.cjs is for tuning, this is for noticing that something broke. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fleet, helper, told, trips } from './counted';

if (!helper) test('a counted run can be lost, can be won, and fits in an evening', async () => {
  /* Round 38: 64 fair and 64 hard runs. With 16 and 12 the ladder check failed about one suite in ten by chance alone (bootstrapped from 64 + 64 recorded runs: fair 0.24 deaths a minute, hard 8 0.50); with 64 each about one in 370. Round 41: the art agent's suite hit that 1 in 370 (bootstrapped again from 52 + 52 runs: fair 0.23, hard 8 0.43, the ratio 1.6 to 2.6 over six suites), so the bar is 1.2: still well under any real ladder, and about 1 in 3,000 by chance. */ const set: [string, number, number][] = [['gentle', 0, 8], ['fair', 1, 64], ['hard 8', 9, 64]], all = await trips(set.flatMap(([, l, n]) => fleet(n, l, 1)), 12), by = set.map(([, l]) => all.filter((t) => t.level === l)); set.forEach(([n], i) => told(n, by[i]));
  const rate = (i: number) => by[i].filter((t) => t.won).length / by[i].length, fair = by[1].filter((t) => t.won); assert.equal(all.length, 136); assert.ok(rate(0) >= 0.75, 'gentle is not gentle: ' + rate(0)); assert.ok(rate(1) >= 0.25 && rate(1) < 1, 'fair: ' + rate(1)); 
  // Wins are few and lucky; deaths a minute are many and steady, so those are what is compared.
  const toll = (ts: typeof all) => ts.reduce((a, t) => a + t.deaths, 0) / ts.reduce((a, t) => a + t.min, 0); console.log('deaths a minute: fair', toll(by[1]).toFixed(2), 'hard 8', toll(by[2]).toFixed(2));
  assert.ok(toll(by[2]) > toll(by[1]) * 1.2, 'the top of the ladder is not harder'); // That care pays is measured in care.test.ts, on more runs.
  const avg = (f: (t: (typeof all)[0]) => number) => fair.reduce((a, t) => a + f(t), 0) / fair.length; assert.ok(avg((t) => t.min) > 14 && avg((t) => t.min) < 40, 'a won run takes ' + avg((t) => t.min)); assert.ok(avg((t) => t.drafts) >= 10 && avg((t) => t.drafts) < 20, 'choices in a won run: ' + avg((t) => t.drafts)); assert.ok(new Set(all.flatMap((t) => t.muts)).size > 28, 'most mutations never turn up');
});
