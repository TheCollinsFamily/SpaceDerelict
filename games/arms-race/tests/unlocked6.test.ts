import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STARTS } from '../src/data';
import { play, show } from './bots';

/** Unlockable beginnings 16 to 18 of eighteen; the others are in the files beside this one, so that they run side by side. */
test('these unlocked animals get from the garden to the shore', () => {
  for (const p of STARTS.filter((x) => x.locked).slice(15, 18)) { const r = play(p.id, 'normal'); show(p.id + ' ' + p.diet, r); assert.ok(r.done, p.id + ' stuck in tier ' + r.tier); assert.ok(r.minutes > 10 && r.minutes < 100, p.id + ' took ' + r.minutes); }
});
