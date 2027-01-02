/** Jan 2 2027 (a real-time newcomer run, minute 16 in The Phosphate Shallows: the "school" happening drew Maotianoascus, a comb jelly five times
 *  the player's length, 23 of them packed at their own width, and the screen was nothing but bells). A school of animals far bigger than you
 *  comes as a loose drift: at most twelve, with water between them. A school of small animals is as big and tight as ever. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedRun } from '../src/seed';
import { newRun, opened } from '../src/run';
import { newGenome, oval, Sim } from '../src/sim';

const school = (small: string[], peers: string[]) => {
  seedRun('SCHOOL'); const s = new Sim(oval(newGenome('arrow'), 2), 'normal', 0, newRun(1, opened([]))); s.run!.draft = null; s.run!.owed = []; s.toSea(1); s.run!.draft = null;
  const T = s.T, was = [T.small, T.peers] as const, before = new Set(s.npcs); T.small = small; T.peers = peers;
  try { s.event('school', false); } finally { T.small = was[0]; T.peers = was[1]; }
  const J = s.npcs.filter((n) => !before.has(n)), gaps = J.map((a) => Math.min(...J.filter((b) => b !== a).map((b) => Math.hypot(a.x - b.x, a.y - b.y) / ((a.len + b.len) / 2))));
  return { n: J.length, len: J[0].len / s.me.len, gap: gaps.sort((a, b) => a - b)[Math.floor(gaps.length / 2)] };
};

test('a school of animals far bigger than you is thinner and spread out; a school of small ones is not', () => {
  const big = school([], ['maotianoascus']), small = school(['kunmingella'], []);
  if (process.env.SCHOOL_PRINT) console.log(JSON.stringify({ big, small }));
  assert.ok(big.len > 2.2, `the jelly is far bigger than the player: ${big.len}`);
  assert.ok(big.n <= 12, `a school of huge jellies is at most twelve: ${big.n}`);
  assert.ok(big.n >= 9, `but still a swarm: ${big.n}`);
  assert.ok(big.gap >= 1, `the middle bell has at least a body-length to its nearest neighbour: ${big.gap.toFixed(2)}`);
  assert.ok(small.n >= 20, `a school of small animals is as big as before: ${small.n}`);
});
