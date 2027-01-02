/** Jan 2 2027 (a 20-minute real-time newcomer run, frame 145: full health 9 of 9, 439 of 442 eaten, one egg left, and Lyrarapax killed it in one bite,
 *  because the warning hit had fired 86 s before and its clock is 90 s). The line's last two lives always get the warning; a line with eggs to spare
 *  keeps the clock. Lyrarapax is not weakened: the same lunge kills outright when the clock holds and eggs are spare. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedRun } from '../src/seed';
import { newRun, opened } from '../src/run';
import { newGenome, oval, Sim, SLIVER, WARN_BACK } from '../src/sim';

const lunge = (eggs: number, warnedAgo: number) => {
  seedRun('LAST'); const s = new Sim(oval(newGenome('arrow'), 2), 'normal', 0, newRun(1, opened([]))); s.run!.draft = null; s.run!.owed = []; s.toSea(2); s.run!.draft = null;
  s.me.st = { ...s.me.st, hp: 9 }; s.me.hp = 9; s.run!.eggs = eggs; s.time = 500; s.warnOk = s.time - warnedAgo + WARN_BACK; s.me.hurt = 0;
  const L = s.spawn('lyrarapax', s.me.x + 30, s.me.y); L.state = 'lunge';
  s.hurt(s.me, 3.8 /* STRIKE, a lunge */, L.b.name, L.x, L.y, true, L);
  return { hp: s.me.hp, warned: s.evs.some((e: any) => e.k === 'sliver'), dead: !s.me.alive };
};

test('a full-health bite on the last two lives is always warned; with eggs to spare the 90 s clock still holds', () => {
  for (const eggs of [0, 1]) { const r = lunge(eggs, 86); assert.ok(!r.dead && r.hp === SLIVER && r.warned, `eggs ${eggs}, warned 86 s ago: ${JSON.stringify(r)}`); }
  const spare = lunge(3, 86); assert.ok(spare.dead, `eggs 3, warned 86 s ago: the clock holds and the lunge kills (${JSON.stringify(spare)})`);
  const later = lunge(3, 95); assert.ok(!later.dead && later.warned, 'eggs 3, the clock run out: warned');
});
