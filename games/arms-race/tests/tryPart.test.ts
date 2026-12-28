import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGenome, fits } from '../src/sim';
import { tryPart } from '../src/tryPart';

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
