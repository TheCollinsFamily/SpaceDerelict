import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Difficulty } from '../src/sim';
import { play, show } from './bots';

test('difficulty bites', () => {
  const avg = (d: Difficulty) => { let n = 0; for (let i = 0; i < 4; i++) { const r = play('radio', d); show(d, r); n += r.deaths / r.minutes; } return n / 4; };
  const e = avg('easy'), n = avg('normal'), h = avg('hard'); console.log('deaths a minute', e.toFixed(2), n.toFixed(2), h.toFixed(2));
  assert.ok(e < h, 'hard should kill more than easy'); assert.ok(n > 0.02, 'normal should kill sometimes');
});
