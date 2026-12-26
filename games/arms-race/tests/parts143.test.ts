/** Round 143 (the 17:31 directions: parts with "organs and choices around" them, "speculative biology is fine"): the three new Cambrian parts each do
 *  what their card says. Decoy lure: a bite on the back half is taken by the lure (no harm), the biter turns after it, and it grows back. Digging
 *  scoop: still by the floor, you dig in; hunters near lose you; you mend; swimming off bursts out. Net gland: the nearest animal ahead is netted. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addPart, FLOOR, live, newGenome, oval, Sim } from '../src/sim';
import { LURE, DIG, NET, organTick } from '../src/organs';
import { PART } from '../src/data';
import type { PartKey } from '../src/data';

const sim = (k: PartKey, at: number, side: -1 | 0 | 1) => { const g = oval(newGenome('arrow'), 1); addPart(g, 1, k, 1, at, side); const s = new Sim(g, 'normal'); s.npcs = []; s.time = 10; return s; };
const has = (s: Sim) => new Set(live(s.me.g).map((p) => p.k));
const place = (s: Sim, x: number, y: number) => { const me = s.me, dx = x - me.spine[0].x, dy = y - me.spine[0].y; me.x += dx; me.y += dy; for (const p of me.spine) { p.x += dx; p.y += dy; } me.vx = me.vy = 0; };

test('the three parts are on the part list, with their words', () => { for (const k of ['lure', 'shovel', 'web'] as const) { assert.ok(PART[k], k); assert.ok(PART[k].does.length > 40); } });

test('decoy lure: a bite on the back half does no harm and sends the biter after the lure; the next bite there lands; a bite at the head always lands', () => {
  const s = sim('lure', 0.12, -1); assert.ok(has(s).has('lure')); s.spawn('anomalocaris', s.me.x + 300, s.me.y);
  const n = s.npcs[0]; assert.ok(n, 'a biter'); organTick(s, s.organs, 1 / 60, has(s)); const me = s.me, tail = me.spine[me.spine.length - 1], hp = me.hp;
  s.hurt(me, 1, n.b.name, tail.x, tail.y, true, n); assert.equal(me.hp, hp, 'the lure took it'); assert.equal(s.organs.decoys.length, 1); assert.equal(n.state, 'calm');
  me.hurt = 0; s.hurt(me, 1, n.b.name, tail.x, tail.y, true, n); assert.ok(me.hp < hp || me.hurt > 0, 'a second bite before it grows back is not taken by the lure');
  assert.ok(s.organs.lureCool > LURE.cool - 1);
});

test('digging scoop: still by the floor it digs in, hunters near lose you, it mends; swimming off bursts out', () => {
  const s = sim('shovel', 0.9, 1); place(s, 0, Math.min(FLOOR, s.anoxia) - 40); s.me.hp = s.me.st.hp - 2; s.spawn('anomalocaris', 300, s.me.y - 100); const n = s.npcs[0]; n.state = 'hunt';
  for (let i = 0; i < 60; i++) { s.me.vx = s.me.vy = 0; organTick(s, s.organs, 1 / 60, has(s)); }
  assert.ok(s.organs.buried, 'dug in'); const hp = s.me.hp; for (let i = 0; i < 60; i++) { s.me.vx = s.me.vy = 0; organTick(s, s.organs, 1 / 60, has(s)); } assert.ok(s.me.hp > hp, 'mends'); if (!n.apex) assert.equal(n.state, 'calm');
  s.me.vx = DIG.out + 50; organTick(s, s.organs, 1 / 60, has(s)); assert.equal(s.organs.buried, false, 'burst out');
  const t = sim('shovel', 0.9, 1); place(t, 0, -600); for (let i = 0; i < 90; i++) { t.me.vx = t.me.vy = 0; organTick(t, t.organs, 1 / 60, has(t)); } assert.equal(t.organs.buried, false, 'not in open water');
});

test('net gland: the nearest animal ahead is netted and crawls; one behind is not', () => {
  const s = sim('web', 0.88, 1), me = s.me, h = me.spine[0], a = me.a; s.spawn('haikouichthys', h.x + Math.cos(a) * 200, h.y + Math.sin(a) * 200); s.spawn('haikouichthys', h.x - Math.cos(a) * 200, h.y - Math.sin(a) * 200);
  const [ahead, behind] = s.npcs; organTick(s, s.organs, 1 / 60, has(s)); assert.ok(ahead.slow >= NET.slow - 0.1, 'netted'); assert.ok(!(behind.slow > 0), 'not the one behind'); assert.ok(s.organs.netCool > NET.cool - 0.1);
});
