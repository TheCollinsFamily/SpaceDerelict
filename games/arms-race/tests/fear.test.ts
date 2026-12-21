/** Growing changes who hunts whom. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGenome, oval, Sim } from '../src/sim';

const still = { dx: 0, dy: 0, dash: false, shock: false };
/** A hunter of this length beside you, at this share of your growth: what it does. */
function meet(len: number, grown: number, plan = 'radio', apex = false, secs = 1) {
  const s = new Sim(newGenome(plan), 'normal'); s.tier = 5; s.growth = s.need * grown; s.me = s.body(oval(s.me.g, 5), 0, 0, s.size()); s.npcs = []; s.food = []; s.nextEvent = s.moultT = 999; s.spawnT = s.foodT = 999;
  const n = s.spawn('anomalocaris', 230, 0, apex); n.len = len; n.a = Math.PI; n.t = 5; s.lay(n); n.mx = n.x; n.my = n.y; const d0 = Math.hypot(n.x - s.me.x, n.y - s.me.y); let st = 'calm', ran = 0; for (let i = 0; i < secs * 60; i++) { s.step(1 / 60, still); for (const e of s.evs) if (e.k === 'runs') ran++; s.evs = []; s.spawnT = s.foodT = 999; if (st === 'calm') st = n.state === 'coil' ? 'hunt' : n.state; }
  return { s, n, st, ran, away: Math.hypot(n.x - s.me.x, n.y - s.me.y) - d0 };
}
test('the same hunter hunts you when you arrive and runs from you when you have grown', () => {
  const a = meet(120, 0), b = meet(120, 1, 'radio', false, 3); assert.equal(a.st, 'hunt'); assert.equal(b.st, 'flee'); assert.equal(b.ran, 1, 'it says so once'); assert.ok(b.away > 80, 'it should get away from you: ' + b.away);
});
test('a bigger one still hunts you, and one of your size lets you be', () => { assert.equal(meet(200, 1).st, 'hunt'); assert.equal(meet(140, 1).st, 'calm'); });
test('a plant eater is let alone but frightens nobody', () => { assert.equal(meet(120, 1, 'moll').st, 'calm'); assert.equal(meet(200, 1, 'moll').st, 'hunt'); });
test('a giant fears nothing', () => { const { s, n } = meet(100, 1, 'radio', true); assert.ok(!s.fears(n) && !s.harmless(n)); });
test('biting one that runs does not make it turn on you', () => { const { s, n } = meet(120, 1); n.hp = n.max = 20; s.harm(n, 1, true, 0); s.step(1 / 60, still); assert.equal(n.state, 'flee'); });
test('every sea has hunters of many sizes, and they stay dangerous as you grow', () => {
  for (let t = 1; t < 11; t++) { const s = new Sim(newGenome('radio'), 'normal'); s.tier = t; const ls = Array.from({ length: 80 }, (_, i) => s.spawn(s.T.hunters[i % s.T.hunters.length], 0, 0).len); assert.ok(Math.max(...ls) - Math.min(...ls) > 40, 'sea ' + t);
    s.growth = s.need; s.me = s.body(oval(s.me.g, t), 0, 0, s.size()); s.npcs = []; s.populate(true); for (let i = 0; i < 12; i++) s.populate(); const h = s.npcs.filter((n) => s.T.hunters.includes(n.b.id) && !n.apex); assert.ok(h.some((n) => !s.harmless(n)), 'nothing left to fear in sea ' + t); assert.ok(h.length < 18, 'too many hunters in sea ' + t + ': ' + h.length); }
});
test('what hunted you a sea ago turns up small, runs, and pays a little more', () => {
  const s = new Sim(newGenome('radio'), 'normal'); s.tier = 5; s.me = s.body(oval(s.me.g, 5), 0, 0, s.size()); s.npcs = []; s.yesterday(); const q = s.npcs; assert.equal(q.length, 4); assert.ok(q.every((n) => n.was && n.len < 80 && Math.abs(n.x - s.me.x) > s.half && s.fears(n))); const dna = s.dna; s.log[q[0].b.id] = 1; s.harm(q[0], 99, true, 0); assert.equal(s.dna, dna + 4); assert.ok(s.evs.some((e) => e.k === 'note' && e.t === 'it used to hunt you'));
});
