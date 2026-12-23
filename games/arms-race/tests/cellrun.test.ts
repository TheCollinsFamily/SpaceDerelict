/** Round 56 (Collins, Dec 23 2026: the cell stage alone as a roguelite of its own, with unlocks, on the PC and on the tablets). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Deep } from '../src/deep';
import { STRAINS, WATERS, newCellMeta, isOpen, countDeed, nextStrain, startRun, endRun, progress } from '../src/cellrun';

test('cell runs: a deed opens its cell, once, and the next one to open is the nearest', () => {
  const m = newCellMeta(); assert.ok(isOpen(m, 'plain') && !isOpen(m, 'crowned'));
  assert.deepEqual(countDeed(m, 'stentor').map((s) => s.key), ['crowned']); assert.ok(isOpen(m, 'crowned'));
  assert.equal(countDeed(m, 'stentor').length, 0, 'not twice');
  for (let i = 0; i < 3; i++) countDeed(m, 'coleps'); assert.ok(!isOpen(m, 'armoured')); assert.equal(nextStrain(m)!.key, 'armoured', '3 of 4 is nearest');
  assert.equal(progress(m, STRAINS.find((s) => s.key === 'armoured')!), 3); countDeed(m, 'coleps'); assert.ok(isOpen(m, 'armoured'));
  assert.ok(STRAINS.every((s) => s.key === 'plain' || (s.deed && s.deed.n > 0 && s.gift && s.cost)), 'every cell but the plain one has a deed, a gift and a cost');
});

test('cell runs: each cell starts as it says', () => {
  const plain = new Deep(1); startRun(plain, 'plain', 0); const hp = plain.me.max, need = plain.need;
  const c = new Deep(1); startRun(c, 'crowned', 0); assert.equal(c.me.max, hp + 1); assert.ok(c.me.got >= c.need * 0.5 - 1e-9);
  const s = new Deep(1); startRun(s, 'swift', 0); assert.ok(s.has.has('cilia') && s.swim === 'cilia'); assert.equal(s.me.max, hp - 1);
  const h = new Deep(1); startRun(h, 'hunter', 0); assert.ok(h.has.has('darts')); assert.ok(h.need > need * 1.15, 'its first division needs more');
  const q = new Deep(1); startRun(q, 'quick', 0); assert.ok(q.need < need * 0.85);
  const a = new Deep(1); startRun(a, 'armoured', 0); assert.ok(a.speed < plain.speed);
});

test('cell runs: deeper water is harder, and in the deepest one burst ends the run', () => {
  const a = new Deep(1); startRun(a, 'plain', 0); const b = new Deep(1); startRun(b, 'plain', 1); a.me.hp = b.me.hp = 6;
  a.harm(1, a.me.x + 10, a.me.y, false); b.harm(1, b.me.x + 10, b.me.y, false); assert.ok(6 - b.me.hp > (6 - a.me.hp) * 1.4, 'busy water bites harder');
  const t = new Deep(1); startRun(t, 'plain', 3); assert.ok(t.need > a.need * 1.2, 'thin water');
  const l = new Deep(1); startRun(l, 'crowned', 4); assert.equal(l.me.max, 3, 'three lives at most, whatever the cell');
  const o = new Deep(1); startRun(o, 'plain', 5); o.respawn(); assert.ok(o.lost, 'one copy: over');
  const p = new Deep(1); startRun(p, 'plain', 4); p.respawn(); assert.ok(!p.lost, 'above it, a burst still copies you');
});

test('cell runs: finishing opens the next water and counts the best time; a lost run counts but opens nothing', () => {
  const m = newCellMeta(); let r = endRun(m, true, 200, 0); assert.ok(r.deeper && r.best); assert.equal(m.top, 1); assert.equal(m.best[0], 200);
  r = endRun(m, true, 250, 0); assert.ok(!r.deeper && !r.best, 'not deeper from a shallower water, not a best'); assert.equal(m.best[0], 200);
  r = endRun(m, true, 240, 1); assert.equal(m.top, 2); assert.ok(isOpen(m, 'quick'), 'three runs finished open the quick cell');
  const before = m.top; r = endRun(m, false, 90, 2); assert.equal(m.top, before); assert.equal(m.runs, 4); assert.equal(m.wins, 3);
  m.top = WATERS.length - 1; r = endRun(m, true, 100, WATERS.length - 1); assert.equal(m.top, WATERS.length - 1, 'the ladder stops at its last water');
});
