/** Dec 25 2026: a look picked in Looks (pattern, back, belly, segment tints) goes on to the next generation and comes back from a saved run. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cloneGenome, newGenome, oval, Sim } from '../src/sim';

test('a chosen look survives mating into the next generation, and saving and loading the run', () => {
  const s = new Sim(newGenome('arrow'), 'normal'); s.dna = 500;
  const g = cloneGenome(oval(s.me.g, s.tier)); g.segs = 1; g.paint = { pat: 'spots', back: 7, belly: 2, seg: [4, 9] };
  s.hatch(g); const want = { pat: 'spots', back: 7, belly: 2, seg: [4, 9] };
  assert.deepEqual(s.me.g.paint, want, 'the new generation wears it'); assert.equal(s.gen, 2);
  for (const b of s.brood) assert.deepEqual(b.g.paint, want, 'and so do the young');
  const t = Sim.load(JSON.parse(JSON.stringify(s.save())));
  assert.deepEqual(t.me.g.paint, want, 'a saved run loads with it'); assert.deepEqual(t.hist.at(-1)!.g.paint, want);
  t.hatch(cloneGenome(oval(t.me.g, t.tier))); assert.deepEqual(t.me.g.paint, want, 'and passes it on again');
});

test('a painted back is the colour hunters see and the sea selects on, turned with the line as the skin is', async () => {
  const { seenHue } = await import('../src/select'); const g = cloneGenome(oval(newGenome('arrow'), 1)); const plain = seenHue(g);
  g.paint = { back: 3 }; const orange = seenHue(g); assert.ok(Math.abs(orange - 25) < 6, `orange back seen at ${orange}`); assert.notEqual(orange, plain);
  g.hue = 40; assert.ok(Math.abs(seenHue(g) - orange - 40) < 1e-9, 'the sea turns it like any skin'); g.paint = { belly: 3, pat: 'bands' }; g.hue = 0; assert.equal(seenHue(g), plain, 'belly and pattern do not change what is seen from above');
});
