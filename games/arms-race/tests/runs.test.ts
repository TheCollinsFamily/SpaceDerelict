/** Whole counted runs, played by bots from the first egg to the end. Wide limits: tools/tune.cjs is for tuning, this is for noticing that something broke. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fleet, helper, told, trips } from './counted';

if (!helper) test('a counted run can be lost, can be won, and fits in an evening', async () => {
  /* Round 43: the Hard ladder is five rungs. Measured on it with the careful bot: Fair 0.274 deaths a minute, won 62% (256 runs); Hard 3, the middle, 0.506, 37% (640 runs); Hard 5, the top, 0.670, 18.5% (384 runs), 2.45 times Fair. Bootstrapped from those runs in suites of 64 + 64 + 64 drawn with the plan mix fleet() gives: Hard 5 > Fair x 1.4 fails by chance 1 suite in about 8,700, Hard 3 > Fair x 1.1 1 in about 4,900, either 1 in about 3,100. (Round 42's eight-rung ladder: bar 1.4, 1 in about 2,500. Round 41 claimed 1 in 3,000 at a bar of 1.2 on the old ladder; 256 + 256 runs of it said 1 in 35.) */ const set: [string, number, number][] = [['gentle', 0, 8], ['fair', 1, 64], ['hard 3', 4, 64], ['hard 5', 6, 64]], all = await trips(set.flatMap(([, l, n]) => fleet(n, l, 1)), 12), by = set.map(([, l]) => all.filter((t) => t.level === l)); set.forEach(([n], i) => told(n, by[i]));
  const rate = (i: number) => by[i].filter((t) => t.won).length / by[i].length, fair = by[1].filter((t) => t.won); assert.equal(all.length, 200); assert.ok(rate(0) >= 0.75, 'gentle is not gentle: ' + rate(0)); assert.ok(rate(1) >= 0.25 && rate(1) < 1, 'fair: ' + rate(1)); 
  // Wins are few and lucky; deaths a minute are many and steady, so those are what is compared.
  const toll = (ts: typeof all) => ts.reduce((a, t) => a + t.deaths, 0) / ts.reduce((a, t) => a + t.min, 0); console.log('deaths a minute: fair', toll(by[1]).toFixed(2), 'hard 3', toll(by[2]).toFixed(2), 'hard 5', toll(by[3]).toFixed(2));
  assert.ok(toll(by[3]) > toll(by[1]) * 1.4, 'the top of the ladder is not harder'); assert.ok(toll(by[2]) > toll(by[1]) * 1.1, 'the middle of the ladder is not harder'); // That care pays is measured in care.test.ts, on more runs.
  const avg = (f: (t: (typeof all)[0]) => number) => fair.reduce((a, t) => a + f(t), 0) / fair.length; assert.ok(avg((t) => t.min) > 14 && avg((t) => t.min) < 40, 'a won run takes ' + avg((t) => t.min)); assert.ok(avg((t) => t.drafts) >= 10 && avg((t) => t.drafts) < 20, 'choices in a won run: ' + avg((t) => t.drafts)); assert.ok(new Set(all.flatMap((t) => t.muts)).size > 28, 'most mutations never turn up');
});
