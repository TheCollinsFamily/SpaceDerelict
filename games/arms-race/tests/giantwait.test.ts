import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Bot, newGenome, Sim } from '../src/sim';

// Round 122 (round 122's cold critic: "the giant can be skipped by accident. The kill quota filled before it showed up"): the first sea is not left
// before its giant has gone for you once (wound up or struck within 700), or 25 s after it filled.
test('first sea: filled the moment the giant appears, it is not left before the giant has gone for you', () => {
  for (let r = 0; r < 3; r++) {
    const s = new Sim(newGenome('arrow' as never), 'normal'), b = new Bot(); let full = -1, left = -1, metAtLeave = false;
    for (let k = 0; k < 60 * 120 && left < 0; k++) {
      s.step(1 / 60, b.input(s)); s.evs = [];
      if (full < 0 && s.npcs.some((n) => n.apex && n.hp > 0)) { s.growth = s.need; s.checkGrow(); full = s.time; }
      if (full >= 0 && (s.fork || s.tier > 0)) { left = s.time; metAtLeave = s.giantMet; }
    }
    assert.ok(full >= 0 && left >= 0, `run ${r}: full at ${full.toFixed(1)}, left at ${left.toFixed(1)}`);
    assert.ok(metAtLeave || left - full >= 25 - 0.05, `run ${r}: left ${(left - full).toFixed(1)} s after it filled without the giant going for it`);
  }
});
