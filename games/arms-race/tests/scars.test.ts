import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGenome, oval, scar, Sim } from '../src/sim';

test('only the bitten survivor carries a mark through a turn', () => {
  const s = new Sim(newGenome('arrow'), 'easy');
  s.me = s.body({ ...oval(newGenome('arrow'), 2), parts: [{ k: 'hooks', s: 1, side: 0, size: 2, rot: 0 }] }, 0, 0, 100);
  s.npcs = [];
  const n = s.spawn('yunnanozoon', 30, 0), other = s.spawn('yunnanozoon', 800, 0);
  n.a = Math.PI; s.lay(n); n.hp = n.max = 50;
  s.mouths(s.me, 1 / 60);
  assert.ok(n.hp < 50 && n.hp > 0);
  assert.equal(n.scars?.length, 1);
  assert.equal(other.scars, undefined);
  const cut = { ...n.scars![0] };
  n.a = 0; n.x += 500; s.lay(n); n.seen = 0;
  assert.deepEqual(n.scars![0], cut);
});

test('healing keeps a bite, repeated bites reopen it, ice leaves none', () => {
  const s = new Sim(newGenome('arrow'), 'normal'), b = s.me;
  s.zoomLeft = 1; b.hurt = 0;
  s.hurt(b, 0.1, 'ice', 0, 0, false);
  assert.equal(b.scars, undefined);
  b.hurt = 0;
  const n = s.spawn('anomalocaris', 90, 0);
  s.hurt(b, 0.1, n.b.name, b.x, b.y + 10, false, n);
  b.hp = b.st.hp;
  assert.equal(b.scars?.length, 1);
  scar(b, b.x, b.y + 10, 12);
  assert.equal(b.scars?.length, 1);
  assert.equal(b.scars?.[0].time, 12);
  b.spine = Array.from({ length: 11 }, (_, i) => ({ x: 100 - i * 10, y: 0 }));
  for (let i = 1; i <= 9; i += 2) scar(b, b.spine[i].x, -10, 13 + i);
  assert.equal(b.scars?.length, 5);
});
