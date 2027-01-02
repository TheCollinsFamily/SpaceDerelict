/** Jan 2 2027 (the stand-in: "whether prey growing shells really changes how you hunt"). Measured on 9fceb62d: a pilot that kept biting a shelled
 *  prey's head took it from 14 to 4.1 health in 8 s, one that went round to its tail after the first bite to 3.7: the same hunt, a little slower.
 *  Now a shell turns a bite from the front and the prey clamps shut with its shell to you: biting the head gets nowhere, going round to the tail
 *  kills it. A mouth that cracks still gets through. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedRun } from '../src/seed';
import { newRun, opened } from '../src/run';
import { newGenome, oval, Sim } from '../src/sim';

const hunt = (pilot: 'head' | 'tail') => {
  seedRun('SHELLS'); const s = new Sim(oval(newGenome('arrow'), 2), 'normal', 0, newRun(1, opened([]))); s.run!.draft = null; s.run!.owed = []; s.toSea(1); s.run!.draft = null; s.npcs = [];
  const me = s.me, n = s.spawn('kunmingella', me.x + 220, me.y); n.len = me.len * 0.7; n.hard = n.wears.shell = true; n.quick = false; n.max = n.hp = 14; n.a = Math.PI; me.a = 0; s.lay(n);
  let tail = false, glances = 0, dead = -1;
  for (let i = 0; i < 60 * 8 && dead < 0; i++) {
    s.terrorIn = 1e9; s.nextEvent = 1e9; s.fork = null; s.shed = null; s.mate = null; s.lurkers = []; me.hp = me.st.hp; s.npcs = s.npcs.filter((q) => !q.b.hunts);
    const k = tail ? -0.8 : 0.45, tx = n.x + Math.cos(n.a) * n.len * k, ty = n.y + Math.sin(n.a) * n.len * k, d = Math.hypot(tx - me.x, ty - me.y) || 1;
    s.step(1 / 60, { dx: (tx - me.x) / d, dy: (ty - me.y) / d, dash: false, shock: false });
    for (const e of s.evs as { k: string; by?: string }[]) { if (e.k === 'bite' && e.by === 'you' && pilot === 'tail') tail = true; if (e.k === 'glance') glances++; } s.evs = [];
    if (n.hp <= 0) dead = s.time;
  }
  return { hp: Math.max(0, n.hp), glances, dead };
};

test('a shell turns bites on the head, and going round to the tail is how you kill it', () => {
  const head = hunt('head'), tail = hunt('tail');
  assert.ok(head.glances >= 3, `the shell turned the head-on bites: ${JSON.stringify(head)}`);
  assert.ok(head.hp > 10, `eight seconds of biting its head barely marks it: ${JSON.stringify(head)}`);
  assert.ok(tail.dead > 0, `a pilot that goes round to the tail kills it inside eight seconds: ${JSON.stringify(tail)}`);
});
