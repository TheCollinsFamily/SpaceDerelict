/** Round 164 (the stand-in on round 163: "the same body is a pinched, wavy ribbon that narrows in the middle" against the baseline's "long, smooth,
 *  striped spindle"; "a lure should be a stalk ahead of the mouth with a lit bulb"; "the spines should run along the back in a row, with the shell
 *  over the back"). The pictures are on notes/round-164; this holds the outline's numbers and where the head shield goes. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { type PartKey } from '../src/data';
import { oval, newGenome, shedFit, type Genome } from '../src/sim';
import { grooveAt, joinAt } from '../src/shapes';

const grow = (ks: PartKey[]) => { let g = oval(newGenome('arrow'), 0); for (const k of ks) { const t = shedFit(g, 0, k); assert.ok(t, k + ' fits'); g = t!; } return g; };

test('the built body is smooth: shallow segment grooves, no neck pinch, a lozenge tail end', () => {
  let low = 1; for (let i = 0; i <= 400; i++) for (const side of [-1, 1]) low = Math.min(low, grooveAt({ segs: 0 }, i / 400, side)); assert.ok(low > 0.9, `deepest groove ${low.toFixed(2)} of the height`);
  assert.ok(joinAt(0.74) > 0.9 * joinAt(0.6), 'no wasp waist behind the head'); assert.ok(joinAt(0.1) > 0.6 && joinAt(0.3) > 0.97, 'full height by a third along');
});

test('a head shield goes on top of the head, moving the eyespot underneath, and the spine stays on the back', () => {
  const g: Genome = grow(['plate', 'spine', 'helmet']), at = (k: PartKey) => g.parts.find((q) => q.k === k)!;
  assert.equal(at('helmet').side, -1, 'the shield on top'); assert.ok(at('helmet').s >= 0.6, 'at the front'); assert.equal(at('spot').side, 1, 'the eyespot moved under');
  assert.equal(at('spine').side, -1); assert.equal(at('plate').side, -1);
});

test('your own lure is a rod ahead of the mouth with a bulb; your own spine part is a row', () => {
  const d = fs.readFileSync('src/draw.ts', 'utf8'); assert.ok(/function illicium\(/.test(d) && /past\(L, 1\.16/.test(d), 'the rod reaches past the snout');
  assert.ok(/if \(own && q\.k === 'lure'\)/.test(d), 'the painted lure is not drawn on your own animal'); assert.ok(/a row of four/.test(d));
});
