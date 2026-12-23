/** The cell stage's body (rounds 33 and 39): parts unlocked by eating (their genes), fitted at each division, room for organelles,
 *  staying together, and what the first animal inherits from the cell. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CELL_TO, COLONY, Deep, INVENT, Kind, pilot, queue, SOURCE, UPGRADE } from '../src/deep';
import { PART } from '../src/data';
import { kidCell, told } from './kidcell';
import { newGenome, oval, Sim, sockets } from '../src/sim';

const feedOn = (d: Deep, k: Kind, n: number) => { for (let i = 0; i < n; i++) { d.things = [{ id: 900 + i, k, x: d.me.x, y: d.me.y, vx: 0, vy: 0, a: 0, r: 5, hp: 1, t: 0, got: 0, stuck: false, c: 0 }]; d.me.got = 0; d.eat(d.things[0]); } };

test('every organelle that names an organ names a real part, and the choice says so', () => {
  for (const [k, p] of Object.entries(CELL_TO)) { assert.ok(PART[p as keyof typeof PART], `${k} -> ${p}`); assert.ok([...INVENT[0], ...INVENT[1]].some((i) => i.key === k), k); }
  assert.ok(COLONY.does.length > 20 && COLONY.science.length > 60);
});

test('every part of the cell comes from something you can eat, and every source has its line', () => {
  const got = new Set(Object.values(SOURCE).flatMap((s) => s!.gives)); for (const i of INVENT[1]) assert.ok(got.has(i.key), i.key + ' has no source');
  for (const s of Object.values(SOURCE)) { assert.equal(queue(s!).length, s!.gives.length * 3); for (const k of s!.gives) assert.ok(s!.what[k], k); }
});

test('eating a kind gives its genes: every n of them, the next part it carries, told as an event; parts wait for the division', () => {
  const d = new Deep(1); feedOn(d, 'prey', 2); assert.equal(d.unlocked.length, 0); feedOn(d, 'prey', 1); assert.deepEqual(d.unlocked, ['cilia']); assert.ok(d.evs.some((e) => e.k === 'gene' && e.part === 'cilia' && e.n === 3));
  assert.ok(!d.has.has('cilia'), 'not on the cell until fitted'); assert.deepEqual(d.fresh, ['cilia']); feedOn(d, 'prey', 3); assert.deepEqual(d.unlocked, ['cilia', 'vacuole']); feedOn(d, 'prey', 3); assert.deepEqual(d.unlocked, ['cilia', 'vacuole', 'tricho'], 'round 45: a Paramecium also carries spring threads'); feedOn(d, 'prey', 3); assert.equal(d.ulv.cilia, 2);
  assert.equal(d.next('prey')!.k, 'vacuole'); assert.equal(d.next('bact'), null);
  const e = new Deep(1); e.things = [{ id: 1, k: 'didi', x: e.me.x + 50, y: e.me.y, vx: 0, vy: 0, a: 0, r: 14, hp: 0.5, t: 0, got: 0, stuck: false, c: 0 }]; e.unlock('darts'); e.apply(['darts']); feedOn(e, 'didi', 1); e.things = [{ id: 2, k: 'didi', x: e.me.x + 60, y: e.me.y, vx: 0, vy: 0, a: 0, r: 14, hp: 0.5, t: 0, got: 0, stuck: false, c: 0 }]; e.step(1 / 60, { dx: 0, dy: 0, dash: false });
  assert.equal(e.ate.didi, 2, 'a kill by darts counts as eaten');
});

test('a division waits to be fitted; fitting puts on what you have the genes for, as many as there is room for, at the level you have', () => {
  const d = new Deep(1); d.org.centri = 2; /* round 58: cilia grow on basal bodies (centrioles level 2) */ feedOn(d, 'prey', 12); feedOn(d, 'alga', 3); d.me.got = d.need + 1; d.feed(0, false); assert.ok(d.fit); d.step(1, { dx: 1, dy: 0, dash: false }); assert.equal(d.time, 0, 'the world waits');
  d.apply(['cilia', 'vacuole', 'eyespot', 'shell']); assert.equal(d.held, 2); assert.equal(d.lv('cilia'), 2); assert.ok(!d.has.has('shell'), 'no genes, no part'); assert.ok(!d.fit); assert.deepEqual(d.fresh, []);
  const slow = d.speed; d.apply(['cilia', 'vacuole', 'eyespot'], true); assert.equal(d.cells, 2); assert.equal(d.room, 4); assert.equal(d.held, 3); assert.ok(d.speed < slow * 1.01);
  d.apply(['eyespot']); assert.ok(!d.has.has('cilia'), 'a part can be taken off'); assert.equal(d.cells, 2, 'staying together stays');
});

test('first life played alone ends at its own end; in the campaign it goes on to the cell', () => {
  for (const only of [0, null] as const) { const d = new Deep(0); d.only = only; d.ending = 5.6; d.step(1 / 60, { dx: 0, dy: 0, dash: false }); assert.equal(only === 0 ? d.done : d.stage === 1, true, String(only)); }
});

test('the first animal inherits what matches, as parts on its body, free; the rest comes back as DNA; cells become segments', () => {
  const s = new Sim(newGenome('arrow'), 'normal', 0, null); const dna = s.dna, gen = s.gen, n = oval(s.me.g, 0).parts.length;
  const has = ['eyespot', 'darts', 'shell', 'mouth', 'vacuole', 'cilia', 'wall'], h = s.fromCell(has, 3, CELL_TO);
  console.log('placed', h.placed.map(([a, b]) => a + '>' + b).join(' '), '| refunded', h.refund.map(([a]) => a).join(' '), '| segments', h.extra, '| sockets', sockets(s.me.g, 0));
  assert.ok(h.placed.length >= 4, 'most organelles find a place: ' + h.refund.map(([a]) => a).join(' '));
  assert.ok(h.refund.some(([k]) => k === 'wall'), 'a wall has no organ'); assert.equal(h.placed.length + h.refund.length, has.length);
  s.takeCell(h); assert.equal(s.me.g.parts.length, n + h.placed.length); assert.equal(s.dna, dna + 30 * h.refund.length); assert.equal(s.gen, gen, 'a gift, not a generation');
  for (const [, p] of h.placed) assert.ok(s.parts.has(p) && s.me.g.parts.some((q) => q.k === p), p); assert.ok((s.me.g.segs ?? 0) >= 1);
});

test('a pilot still gets through the cell stage, unlocking and fitting on the way', () => {
  for (let r = 0; r < 4; r++) { const d = new Deep(1); let t = 0; while (!d.done && t < 60 * 60 * 12) { d.step(1 / 60, pilot(d)); t++; } console.log(`cell in ${(t / 3600).toFixed(1)} min: ${d.unlocked.map((k) => k + d.ulv[k]).join(' ')} | on ${[...d.has].join(' ')} | cells ${d.cells} | ate ${JSON.stringify(d.ate)}`); assert.ok(d.done, 'done in ' + (t / 3600).toFixed(1) + ' min'); assert.ok(d.held <= d.room); assert.ok(d.unlocked.length >= 3); }
});

// Round 35 (Collins: "upgrading an organelle should make it more complicated not larger").
test('every organelle of the cell can be made more intricate twice, each level with its own science', () => {
  for (const i of INVENT[1]) { const u = UPGRADE[i.key]; assert.ok(u, i.key); assert.deepEqual(u.map((x) => x.lv), [2, 3]); for (const x of u) { assert.equal(x.key, i.key); assert.ok(x.science.length > 60, x.name); assert.ok(x.does.length > 5); } }
});
test('a level from more genes takes no room and makes the organelle work better', () => {
  const d = new Deep(1); d.unlock('whip'); d.unlock('darts'); d.apply(['whip', 'darts']); const fast = d.speed, reload = d.reload;
  d.unlock('whip', 2); d.unlock('darts', 2); d.apply(['whip', 'darts']); assert.equal(d.lv('whip'), 2); assert.equal(d.held, 2); assert.ok(d.speed > fast); assert.ok(d.reload < reload);
  d.unlock('whip', 3); d.apply(['whip', 'darts']); assert.equal(d.lv('whip'), 3);
});

test('a big hunter bites with its front; got from behind, it is killed and spills a lot of food', () => {
  // Collins (Dec 21 2026): "what makes the other game fun is getting something big trying to eat you, then you kill it and get a lot of food".
  const at = (d: Deep, a: number) => { const t = { id: 7, k: 'didi' as Kind, x: 0, y: 0, vx: 0, vy: 0, a, r: 28, hp: 1, t: 1, got: 0, stuck: false, c: 0 }; d.things = [t]; return t; };
  const hold = (d: Deep, t: ReturnType<typeof at>, a: number, secs: number) => { for (let i = 0; i < secs * 60 && t.hp > 0; i++) { t.x = d.me.x + d.me.r + t.r - 4; t.y = d.me.y; t.a = a; t.t = 1; t.vx = t.vy = 0; d.move(t, 1 / 60); } };
  const back = new Deep(1), b = at(back, 0); hold(back, b, 0, 3); assert.equal(b.hp, 0, 'not killed from behind: ' + b.bit);
  assert.ok(back.things.filter((t) => t.k === 'fat' || t.k === 'base').length >= 8, 'no spill of food'); assert.ok(back.evs.some((e) => e.k === 'kill'));
  const front = new Deep(1), f = at(front, Math.PI), hp = front.me.hp; hold(front, f, Math.PI, 1); assert.ok(f.hp > 0 && !f.bit, 'bitten through its mouth'); assert.ok(front.me.hp < hp, 'its mouth does not bite');
});

test('a kid can get behind the big hunter and kill it in the first minutes, but not every time', () => {
  // Round 39, Collins: "How often does a kid actually get behind a hunter and kill it in the first few minutes? If it's rare, tune the hunter's turning speed until it's winnable but tense."
  // Measured on 120 kids who react only to what is on screen at the round 39 camera: at turn 1.45, 56% of those who met one killed one in 3 minutes, first kill at 82 s, 3 bites taken (1.2: 71%; 1.7: 47%). Before round 39: 19%, with 39 bites taken and 3.2 deaths a kid. Round 42 (the big ones half again to nearly twice your size, stalking you from 760 away, killed in three chomps): 53% of 240 kids, first kill at 71 s, 9.8 bites taken and 0.27 deaths a kid (it is a threat now). Round 43 (the camera 2.5x wider; edge markers only with an eyespot, so the kid sees the screen and no farther; your turning eases, 3.2 bare, a stat parts raise; the hunter turns at 1.27): 51% of 240 kids (1.25: 69%, 1.3: 40%), first kill at 49 s, 5.0 bites, 0.49 deaths. 60 kids here: with 51% the floor of 30% fails by chance about 1 run in 2,500.
  const o = kidCell(60, 3); console.log(told(o)); const rate = o.killedOne / Math.max(1, o.met);
  assert.ok(o.met >= 45, 'kids never meet a hunter: ' + o.met); assert.ok(rate >= 0.3, 'too hard to kill: ' + rate); assert.ok(rate <= 0.92, 'no tension, every kid kills it: ' + rate);
  assert.ok(o.hurt / o.kids >= 3, 'it is not a threat: ' + o.hurt / o.kids + ' bites a kid'); assert.ok(o.grow.length === 0 || o.grow.reduce((a, b) => a + b, 0) / o.grow.length > 0.08, 'eating the spill does not show on the cell');
});
