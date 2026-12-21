/** Rival parts (round 30): two ways of doing one job; a body carries one of them, and the bots choose a side as a player would. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KITS, PART, RIVALS, rivalsOf } from '../src/data';
import { addPart, Bot, clearFor, newGenome, oval, rivalsOn, Sim } from '../src/sim';
import { MUTS, newRun } from '../src/run';

test('every pair is two real parts with a reason, no part is in two pairs with the same rival, and no pair is a kit', () => {
  for (const [a, b, why] of RIVALS) {
    assert.ok(PART[a] && PART[b] && a !== b, `${a} ${b}`); assert.ok(why.length > 30, why);
    assert.deepEqual(rivalsOf(a).map((r) => r.k), [b]); assert.deepEqual(rivalsOf(b).map((r) => r.k), [a]);
    for (const k of KITS) assert.ok(!k.need.some((n, i) => n.includes(a) && k.need.some((m, j) => j !== i && m.includes(b))), `${a} and ${b} are both in the kit ${k.key}`);
  }
});

test('putting one on takes the other off, and nothing else', () => {
  for (const [a, b] of RIVALS) {
    const g = oval(newGenome('arrow'), 6); assert.ok(addPart(g, 6, b, 1, 0.5, PART[b].belly ? 1 : -1) || addPart(g, 6, b, 1, 0.3, 1), `${b} fits`);
    const n = g.parts.length; assert.equal(rivalsOn(g, a).length, 1);
    const c = clearFor(g, a); assert.equal(c.parts.length, n - 1); assert.ok(!c.parts.some((p) => p.k === b)); assert.equal(rivalsOn(c, a).length, 0);
    assert.equal(g.parts.length, n, 'the body it was asked about is not changed');
  }
});

test('a designing line never carries both of a pair, and different lines choose different sides', () => {
  const seen = new Map<string, Set<string>>();
  for (let i = 0; i < 24; i++) {
    const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(1, MUTS.map((m) => m.key), null)), bot = new Bot();
    for (const t of [2, 5, 8]) { s.tier = t; s.dna = 3000; for (const [a, b] of RIVALS) s.parts.add(a).add(b); const g = bot.design(s);
      for (const [a, b] of RIVALS) { const ha = g.parts.some((p) => p.k === a), hb = g.parts.some((p) => p.k === b); assert.ok(!(ha && hb), `${a} and ${b} on one body`); if (ha || hb) { const k = a + b; if (!seen.has(k)) seen.set(k, new Set()); seen.get(k)!.add(ha ? a : b); } } }
  }
  const both = [...seen.values()].filter((v) => v.size === 2).length; assert.ok(both >= 4, `only ${both} pairs were taken both ways`);
});
