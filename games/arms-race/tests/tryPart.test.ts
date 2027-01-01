import { costOf } from '../src/data';
﻿import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGenome, fits, genomeCost } from '../src/sim';
import { fitPart, tryPart, tradeTip } from '../src/tryPart';

test('Trying a gland fills only the preview, stops at capacity and responds to a new segment', () => {
  let g = newGenome('arrow');
  g.first = false;
  const first = tryPart(g, 0, 'adrenal', 1, 2)!;
  assert.equal(g.parts.length, 0);
  assert.equal(first.parts[0].f, 2);
  assert.equal(first.parts[0].side, 1);
  for (let i = 0; i < 50; i++) {
    const next = tryPart(g, 0, 'adrenal');
    if (!next) break;
    assert.ok(fits(next, 0));
    g = next;
  }
  assert.equal(tryPart(g, 0, 'adrenal'), null);
  assert.ok(tryPart({ ...g, segs: 1 }, 0, 'adrenal'));
});

test('Selected limb carries the preview without replacing a tip or spending another socket', () => {
  const g = newGenome('arrow');
  g.first = false;
  g.parts = [-1, 1].map(side => ({ k: 'limb', side: side as -1 | 1, s: .5, size: 1, rot: 0 }));
  const mounted = fitPart(g, 4, 'eye', 2, 1, 0)!;
  assert.equal(mounted.index, 0);
  assert.deepEqual(mounted.g.parts[0].hold, { k: 'eye', size: 2, f: 1 });
  assert.equal(mounted.g.parts.length, 2);
  assert.equal(genomeCost(mounted.g) - genomeCost(g), costOf('eye', 2));
  assert.equal(g.parts[0].hold, undefined);
  assert.equal(fitPart(mounted.g, 4, 'eye', 1, 0, 0)?.tip, false);
  assert.equal(fitPart(g, 4, 'gill', 1, 0, 0)?.tip, false);
  assert.ok(!fitPart(g, 4, 'eye', 3, 0, 0)?.tip);
  let full = g;
  for (let i = 0; i < 50; i++) {
    const next = tryPart(full, 4, 'eye');
    if (!next) break;
    full = next;
  }
  const a = fitPart(full, 4, 'eye')!;
  assert.equal(a.index, 0);
  const b = fitPart(a.g, 4, 'dart')!;
  assert.equal(b.index, 1);
  assert.equal(b.g.parts[0].hold?.k, 'eye');
  assert.equal(fitPart(b.g, 4, 'eye'), null);
});

test('A tip trade credits the full old part and keeps the chosen arm and its neighbour intact', () => {
  const g = newGenome('arrow');
  g.first = false;
  g.parts = [-1, 1].map(side => ({ k: 'limb', side: side as -1 | 1, s: .5, size: 1, rot: .3,
    f: 1, hold: { k: 'eye', size: 2, f: 1 } }));
  const before = JSON.stringify(g);
  const trade = tradeTip(g, 1, 'dart', 2)!;
  assert.equal(JSON.stringify(g), before);
  assert.deepEqual(trade.g.parts[0], g.parts[0]);
  assert.deepEqual(trade.g.parts[1], { ...g.parts[1], hold: { k: 'dart', size: 1, f: 2 } });
  assert.equal(genomeCost(trade.g) - genomeCost(g), costOf('dart', 1) - costOf('eye', 2));
  assert.equal(tradeTip(g, 1, 'eye', 0, 2), null);
  const small = tradeTip(g, 1, 'eye')!;
  assert.deepEqual(small.g.parts[1].hold, { k: 'eye', size: 1, f: 1 });
  assert.deepEqual(tradeTip(small.g, 1, 'eye', 0, 2)!.g, g);
  for (const size of [0, 1.5, 3]) assert.equal(tradeTip(g, 1, 'dart', 0, size), null);
  assert.equal(tradeTip(g, 1, 'gill'), null);
  assert.equal(tradeTip(g, -1, 'dart'), null);
});
