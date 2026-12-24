/** Round 62 (a fresh critic: "The moment you first edit your animal, it stops being a creature from this world"): the first body's skin is
 *  the first animal's own painted trunk (draw.ts paintedSkin), from the band tools/art/trunks.cjs measured. A starting animal with no band
 *  would fall back to the old glossy skin without a word, so every one must have one, and a band that is a real piece of the painting. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STARTS } from '../src/data';
import TRUNKS from '../src/trunks.json';

test('every starting animal has its painted trunk measured, inside its painting', () => {
  const T = TRUNKS as Record<string, number[]>;
  for (const s of STARTS) { const r = T[s.beast]; assert.ok(r, `${s.id} (${s.beast}): no trunk band; run node tools/art/trunks.cjs`); assert.equal(r.length, 4);
    const [x, y, w, h] = r; assert.ok(x >= 0 && y >= 0 && x + w <= 1 && y + h <= 1, s.beast + ' inside'); assert.ok(w >= 0.3 && h >= 0.08, s.beast + ' a real piece: ' + r); }
});
