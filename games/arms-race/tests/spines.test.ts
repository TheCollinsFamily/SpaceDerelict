/** Round 137: real time in Marble Canyon read "Helmetia killed you" twice, a grazer broad as a dinner plate; the line had kept biting its spiny front.
 *  Spines still cost, and say where they cut, but a meal never takes the last of you. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGenome, Sim } from '../src/sim';

test('biting a spiny front costs health but never the last of it, and says why', () => {
  const s = new Sim(newGenome('arrow'), 'normal'); s.tier = 6; s.zoomLeft = 1; const me = s.me, h = me.spine[0];
  const n = s.spawn('helmetia', h.x + 8, h.y); n.a = Math.atan2(h.y - n.y, h.x - n.x); n.hp = n.max = 1e6; n.len = 200;
  let pricked = 0; me.hp = 6;
  for (let i = 0; i < 400; i++) { me.hurt = 0; me.cool = {} as any; n.x = h.x + 45; n.y = h.y; n.a = Math.PI; for (const q of n.spine) { q.x = n.x + (q.x - n.spine[0].x); q.y = n.y; } const before = me.hp; s.evs.length = 0; s.mouths(me, 0.05); if (me.hp < before) pricked++; }
  assert.ok(pricked > 0, 'the spines cut'); assert.ok(me.alive && me.hp > 0, `still alive at ${me.hp}`); assert.ok(me.hp < 4, `it cost (${me.hp} of 6 left)`); assert.ok(s.prickAt !== undefined, 'and said where');
});

test('Jan 1 2027: the touch of a rooted spiny animal costs health but never the last of it', () => {
  const run = (id: string) => { const s = new Sim(newGenome('arrow'), 'normal'); s.tier = 1; s.zoomLeft = 1; s.npcs = []; const me = s.me, n = s.spawn(id, me.x, me.y); n.hp = n.max = 1e6; me.hp = 3;
    for (let i = 0; i < 600 && me.alive; i++) { me.hurt = 0; n.bite = 0; n.stun = 0; n.x = me.x; n.y = me.y; for (const q of n.spine) { q.x = me.x; q.y = me.y; } s.contacts(0.05); } return me; };
  for (const id of ['chancelloria', 'eccentrotheca']) { const me = run(id); assert.ok(me.alive && me.hp > 0, `${id}: still alive at ${me.hp}`); assert.ok(me.hp < 3, `${id}: it cost (${me.hp} of 3 left)`); }
});
