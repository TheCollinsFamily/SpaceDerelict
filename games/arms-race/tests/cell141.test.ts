/** Dec 26 2026, Collins on the cell stage: "the thing you can try to get inside and eat never works, it needs to essentially latch when you hit the right
 *  location, and there should be more things like this, especially on predator species" and "you need to unlock any [organelles] that are not just innate".
 *  The latch now catches on touch, a big hunter can be got into from behind (and fights to throw you out), and every built organelle is found first. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Deep, type Thing } from '../src/deep';

const abs = Math.abs, still = { dx: 0, dy: 0, dash: false };
const big = (d: Deep, k: Thing['k'], x: number, y: number, a = 0, hp = 3): Thing => ({ id: 7, k, x, y, vx: 0, vy: 0, a, r: d.me.r * 2.2, hp, t: 0, got: 0, stuck: false, c: 0 });
const run = (d: Deep, s: number) => { for (let t = 0; t < s; t += 1 / 60) { d.calm = 1e9; d.step(1 / 60, still); } };

test('touching a Paramecium\'s mouth latches at once, even swimming fast (it used to need 0.4 s nearly still, and never caught)', () => {
  const d = new Deep(1), t = big(d, 'prey', 0, 0); d.things = [t]; const m = d.wayIn(t); d.me.x = m.x; d.me.y = m.y; d.me.vx = 400;
  run(d, 0.15); assert.equal(d.inside?.k, 'prey');
});

test('a big hunter is got into from behind, never from its front; it fights, and a hunter dissolved from inside is eaten whole', () => {
  const d = new Deep(1), t = big(d, 'didi', 0, 0, 0); d.things = [t]; const r = d.wayIn(t); assert.ok(r.x < t.x, 'the way in is its back end');
  assert.ok(d.canEnter(t)); d.me.x = r.x; d.me.y = r.y; run(d, 0.15); assert.equal(d.inside?.k, 'prey', 'in from behind');
  let thrown = 0, eaten = 0; for (let i = 0; i < 40; i++) { const e = new Deep(1), h = big(e, 'didi', 0, 0, 0, 60); e.things = [h]; const w = e.wayIn(h); e.me.x = w.x; e.me.y = w.y;
    for (let s = 0; s < 12 * 60 && (e.inside || s < 20); s++) { e.calm = 1e9; e.step(1 / 60, still); if (e.evs.some((v) => v.k === 'thrown')) thrown++; if (e.evs.some((v) => v.k === 'melt' || v.k === 'kill')) eaten++; e.evs = []; } }
  assert.ok(thrown > 0 && eaten > 0, `some throw you out (${thrown}), some are eaten (${eaten})`);
  const f = new Deep(1), front = big(f, 'didi', 0, 0, 0); f.things = [front]; f.me.x = front.r * 1.1; f.me.y = 0; run(f, 0.15); assert.notEqual(f.inside?.k, 'prey', 'never in by the mouth');
});

test('only the nucleus and ribosomes are innate: every built organelle is found in the water first, by what it is for', () => {
  const d = new Deep(1); d.mat = 99;
  for (const o of ['er', 'golgi', 'lyso', 'perox', 'centri'] as const) assert.match(d.can(o).why, /Not found yet/, o);
  d.evs.push({ k: 'sting', x: 0, y: 0 }); d.step(1 / 60, still); // a sting in the last step is not seen: the next one is
  d.evs = []; const n = d.evs.length; void n;
  const found = (e: Parameters<Deep['evs']['push']>[0]) => { const was = d.found.size; (d as any).discover(e); return d.found.size > was; };
  assert.ok(found({ k: 'hurt', x: 0, y: 0 }), 'hurt: ER'); assert.ok(d.can('er').ok, 'ER can grow now');
  for (let i = 0; i < 3; i++) found({ k: 'eat', x: 0, y: 0, kind: 'fat', r: 1, c: 0 }); assert.ok(d.found.has('perox'), 'three fats: peroxisomes');
  found({ k: 'eat', x: 0, y: 0, kind: 'prey', r: 1, c: 0 }); assert.ok(d.found.has('centri'), 'a Paramecium: centrioles');
  found({ k: 'full', x: 0, y: 0 }); assert.ok(d.found.has('golgi'), 'too full: Golgi');
  found({ k: 'melt', x: 0, y: 0, r: 1, kind: 'prey' }); assert.ok(d.found.has('lyso'), 'dissolved from inside: lysosomes');
  assert.ok(d.evs.filter((e) => e.k === 'found').length >= 5, 'each is told as it is found');
});

test('the suctorian on its stalk never moves; its tentacles haul a cell in and suck; two hard dashes tear free, and then it is soft to bite', () => {
  const d = new Deep(1), t = big(d, 'suct', 0, 0); d.things = [t]; d.me.x = -t.r * 2.6; d.me.y = 0; d.me.vx = d.me.vy = 0; const x0 = d.me.x;
  const ev: string[] = []; for (let s = 0; s < 90; s++) { d.calm = 0; d.step(1 / 60, still); ev.push(...d.evs.map((e) => e.k)); d.evs = []; }
  assert.ok(abs(t.x) < 1 && abs(t.y) < 1, 'rooted'); assert.ok(d.me.x > x0 + 10, `hauled in (${x0.toFixed(0)} -> ${d.me.x.toFixed(0)})`); assert.ok(ev.includes('suckheld'));
  for (let n = 0; n < 2; n++) { d.me.dashT = 0.2; d.step(1 / 60, still); d.me.dashT = 0; d.step(1 / 60, still); }
  assert.ok((t.shy ?? 0) > 0, 'torn free: it pulls its tentacles in'); d.me.x = -t.r - d.me.r + 2; const hp = t.bit ?? 0; for (let s = 0; s < 40; s++) { d.me.x = -t.r - d.me.r + 2; d.me.y = 0; d.me.vx = d.me.vy = 0; d.step(1 / 60, still); } assert.ok((t.bit ?? 0) > hp || t.hp <= 0, 'soft: it is bitten');
});

test('the vampire amoeba lies hidden under the mat, rises under a passing cell and drills it; two dashes break its grip; then it sinks again', () => {
  const d = new Deep(1), t = big(d, 'vamp', 0, 0);
  // Keep the encounter solitary. The half-second refill can spawn other hunters that push the cell back into reach.
  d.fill = () => {};
  d.things = [t]; d.me.x = 600; d.me.y = 0; const ev: string[] = []; const go = (n: number) => { for (let s = 0; s < n; s++) { d.calm = 0; d.step(1 / 60, still); ev.push(...d.evs.map((e) => e.k)); d.evs = []; } };
  go(30); assert.equal(t.up, -1, 'hidden while the cell is far'); d.me.x = t.r * 0.5; d.me.y = 0; d.me.vx = d.me.vy = 0; go(70); assert.ok(ev.includes('vampup') && ev.includes('vampgrab'), ev.join());
  const hp0 = d.me.hp; go(90); assert.ok(d.me.hp < hp0, 'drilled'); for (let n = 0; n < 2; n++) { d.me.dashT = 0.2; d.step(1 / 60, still); d.me.dashT = 0; d.step(1 / 60, still); }
  assert.ok(ev.concat(d.evs.map((e) => e.k)).length && (t.hold ?? 0) <= 0, 'grip broken');
  // Clear the dash impulse and return to the distant starting position so a second ambush cannot mask the sinking.
  d.me.x = 600; d.me.y = d.me.vx = d.me.vy = 0;
  go(60 * 8);
  assert.ok(ev.includes('vampdown'), 'sank after release');
  assert.equal(t.up, -1, 'sunk back under the mat');
});

test('the contractile vacuole is found the first time something sucks on the cell, and once grown, a sucker drains it less', () => {
  const d = new Deep(1); assert.match(d.can('cv').why, /Not found yet/); (d as any).discover({ k: 'suckheld', x: 0, y: 0 }); assert.ok(d.found.has('cv')); assert.ok(d.evs.some((e) => e.k === 'found' && e.o === 'cv'));
  assert.equal(d.leak(), 1); d.org.cv = 3; assert.equal(d.leak(), 0.5);
});
