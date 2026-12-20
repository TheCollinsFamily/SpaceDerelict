import { test } from 'node:test';
import assert from 'node:assert/strict';
import { show } from './bots';
import { helper, many } from './many';

/** The editor has to be worth opening: a lineage that never calls a mate does worse with the same pilot. */
if (!helper) test('a body that never changes pays for it', async () => {
  const rate = async (evolve: boolean) => { const rs = await many(4, 'normal', 60, evolve); rs.forEach((r) => show(evolve ? 'evolves' : 'never evolves', r)); return { m: rs.reduce((a, r) => a + r.minutes, 0) / 4, d: rs.reduce((a, r) => a + r.deaths, 0) / 4 }; };
  const [y, n] = await Promise.all([rate(true), rate(false)]); console.log('evolves', y, 'never', n);
  assert.ok(n.m > y.m * 1.3 || n.d > y.d * 2, 'evolving should clearly matter');
});
