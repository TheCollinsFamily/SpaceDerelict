import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Difficulty } from '../src/sim';
import { show } from './bots';
import { helper, many } from './many';

if (!helper) test('difficulty bites', async () => {
  const avg = async (d: Difficulty) => { const rs = await many(6, d); rs.forEach((r) => show(d, r)); return rs.reduce((a, r) => a + r.deaths / r.minutes, 0) / 6; };
  const [e, n, h] = await Promise.all([avg('easy'), avg('normal'), avg('hard')]); console.log('deaths a minute', e.toFixed(2), n.toFixed(2), h.toFixed(2));
  assert.ok(e < h, 'hard should kill more than easy'); assert.ok(n > 0.02, 'normal should kill sometimes');
});
