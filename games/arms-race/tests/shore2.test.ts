import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANS } from '../src/data';
import { play, show } from './bots';

/** Bodies 4 to 6 of nine; the others are in the files beside this one, so that they run side by side. */
test('these bodies get from the garden to the shore', () => {
  for (const p of PLANS.slice(3, 6)) { const r = play(p.key, 'normal'); show(p.key + ' ' + p.diet, r); assert.ok(r.done, p.key + ' stuck in tier ' + r.tier); assert.ok(r.minutes > 10, 'too short: ' + r.minutes); assert.ok(r.minutes < 60, 'too long: ' + r.minutes); assert.ok(r.parts >= 12 && r.parts <= 24, p.key + ' ended with ' + r.parts + ' kinds of part: a line should have to choose'); }
});
