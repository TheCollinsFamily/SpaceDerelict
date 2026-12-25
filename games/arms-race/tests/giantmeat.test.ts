import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Bot, newGenome, RICH, Sim, SPILL } from '../src/sim';

// Round 125 (R122a, round 122's cold critic: the first sea "asks for no skill"): a bite that lands on the first-sea giant while it is spent tears meat
// off it, and that meat pays DNA on top when eaten; a bite while it is not spent tears nothing.
test('first sea: biting the spent giant tears off meat that pays DNA when eaten; biting it unspent does not', () => {
  const s = new Sim(newGenome('arrow' as never), 'normal'), b = new Bot();
  for (let k = 0; k < 60 * 60 && !s.npcs.some((n) => n.apex && n.hp > 0); k++) { s.step(1 / 60, b.input(s)); s.evs = []; }
  const g = s.npcs.find((n) => n.apex && n.hp > 0); assert.ok(g, 'the giant came');
  const rich = () => s.food.filter((f) => f.rich).length;
  g.state = 'hunt'; s.harm(g, 1, true, 0); assert.equal(rich(), 0, 'nothing torn from a giant that is not spent');
  g.state = 'tired'; s.harm(g, 1, true, 0); assert.equal(rich(), SPILL, `${SPILL} pieces torn from the spent giant`);
  const f = s.food.find((q) => q.rich)!, dna = s.dna; s.eat(s.me, f); assert.ok(s.dna - dna >= RICH, `eating one paid ${(s.dna - dna).toFixed(1)} DNA`);
});
