import { encounterCards, encounterLine, Sightings } from '../src/encounters';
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

test('a surviving bite identifies one hunter and a real size reversal, never a temporary scare', () => {
  const s = new Sim(newGenome('radio'), 'normal');
  s.tier = 5; s.growth = 0; s.zoomLeft = 1;
  s.me = s.body(oval(s.me.g, 5), 0, 0, s.size());
  const n = s.spawn('anomalocaris', 200, 0), twin = s.spawn(n.b.id, 240, 0);
  n.len = 120; s.me.hurt = 0;
  s.hurt(s.me, 1, n.b.name, 40, 0, false, n);
  assert.equal(s.me.attackers?.get(n), s.time);
  assert.equal(s.me.attackers?.has(twin), false);
  s.dread = 5; assert.ok(s.fears(n)); assert.ok(!s.outgrown(n));
  s.dread = 0; s.growth = s.need;
  assert.ok(s.outgrown(n)); n.apex = true; assert.ok(!s.outgrown(n)); n.apex = false;
  s.harm(twin, 999, true, 0);
  const payoff = () => s.evs.filter(e => e.k === 'note' && e.t.includes('the one that bit you')).length;
  assert.equal(payoff(), 0); s.harm(n, 999, true, 0); assert.equal(payoff(), 1);
  s.me = s.body(s.me.g, 0, 0, s.size());
  assert.equal(s.me.attackers, undefined);
});

test('a returning hunter and wounded prey share the view without stacking or covering the player', () => {
  const prey = { x: 1100, y: 410, half: 90, gap: 54, rank: 0 };
  const hunter = { ...prey, x: 1080, y: 380, rank: 2 };
  const player = { x: 800, y: 450 };
  const cards = encounterCards([prey, hunter], 1600, player);
  assert.deepEqual(cards.map(c => c.target), [hunter, prey]);
  assert.deepEqual(cards.map(c => c.side), [-1, 1]);
  assert.equal(encounterCards([hunter], 1600, { x: 1080, y: 300 })[0].side, 1);
  const beside = encounterCards([prey, hunter], 1600, player, [{ x: 1220, y: 490, rx: 55, ry: 24 }]);
  assert.equal(beside[1].x, 1069);
  const edge = { ...hunter, x: 1599, y: 80 };
  const crowded = encounterCards([prey, edge, hunter, { ...hunter, x: -1 }], 1600, player);
  assert.equal(crowded.length, 2);
  assert.equal(crowded[0].x, 1498);
  assert.equal(crowded[0].side, 1);
  assert.equal(crowded[1].target, hunter);
  assert.equal(encounterCards([{ ...hunter, x: -1 }], 1600, player).length, 0);
});
test('a third survivor gets its own reading time even after both slots were taken', () => {
  const book = new Sightings<object>();
  const animals = [2, 1, 0].map((rank, i) => ({ x: 260 + 500 * i, y: 420, half: 90, gap: 45, rank }));
  function frame(now: number) {
    const targets = animals.map(a => ({ ...a, sight: book.see(a, now, 0, false) })).filter(a => a.sight.left);
    const cards = encounterCards(targets, 1600, { x: 800, y: 450 });
    for (const c of cards) c.target.sight.shown = true;
    return cards.map(c => c.target.rank);
  }
  assert.deepEqual(frame(0), []);
  for (let i = 0; i < 28; i++) assert.deepEqual(frame(5 + i / 10), [2, 1]);
  assert.deepEqual(frame(7.9), [0]);
  assert.deepEqual(frame(9), [0]);
  assert.deepEqual(frame(10.5), [0]);
  assert.deepEqual(frame(11), []);
  assert.deepEqual(frame(14), [2, 1]);
});

test('a hidden prey pointer resumes and a reversal earns a fresh reading', () => {
  const book = new Sightings<object>(), animal = {};
  book.see(animal, 4, 0, false).shown = true;
  book.see(animal, 5, 0, false);
  assert.ok(Math.abs(book.see(animal, 6, 0, false).left - 1.8) < 0.001);
  assert.equal(book.see(animal, 7, 0, true).left, 2.8);
  assert.match(encounterLine(0, 0.1, 50), /1% HP/);
  assert.match(encounterLine(0, 49.9, 50), /99% HP/);
  assert.match(encounterLine(0, 50, 50), /healed/);
  assert.equal(encounterLine(2, 4, 50), 'This one bit you');
});
