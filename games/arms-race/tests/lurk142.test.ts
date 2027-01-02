/** Round 142 (Collins: "large meat eating things tied to the bottom and underground worms"): the sea floor's two hunters (src/lurk.ts) each give a
 *  warning before they hit, and each can be escaped: out of the snapstalk's reach while it rears, or up off the floor while the mud heaves. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FLOOR, newGenome, oval, Sim } from '../src/sim';
import { lurkTick, SNAP, WORM, type Lurker } from '../src/lurk';

const sim = () => { const s = new Sim(oval(newGenome('arrow'), 1), 'normal'); s.tier = 1; s.npcs = []; s.time = 10; s.me.hp = s.me.st.hp = 99; return s; };
const place = (s: Sim, x: number, y: number) => { const me = s.me, dx = x - me.spine[0].x, dy = y - me.spine[0].y; me.x += dx; me.y += dy; for (const p of me.spine) { p.x += dx; p.y += dy; } me.vx = me.vy = 0; };
const tick = (s: Sim, L: Lurker[], sec: number, f?: () => void) => { const ev: string[] = []; for (let t = 0; t < sec; t += 1 / 60) { f?.(); s.evs = []; lurkTick(s, L, 1 / 60, FLOOR); ev.push(...s.evs.filter((e) => e.k === 'lurk').map((e: any) => e.what + ':' + e.on)); } return ev; };
const W = (L: Lurker[]) => L.find((o) => o.k === 'worm')!;
const snap = (x: number): Lurker => ({ k: 'snap', id: 1, x, y: FLOOR, len: 170, st: 'idle', t: 0, ax: x, ay: FLOOR, told: false, hp: 3, trail: [] });
const worm = (x: number): Lurker => ({ k: 'worm', id: 2, x, y: FLOOR, len: 140, st: 'hidden', t: 0, ax: x, ay: FLOOR, told: false, hp: 3, trail: [] });

test('the snapstalk rears back first (the warning), then strikes where you were: staying is a hit, leaving its reach is a miss', () => {
  const s = sim(), L = [snap(0), worm(5000)]; place(s, 120, FLOOR - 170 - 80); const hp = s.me.hp;
  const ev = tick(s, L, SNAP.rear + SNAP.strike + 0.2, () => place(s, 120, FLOOR - 250)); assert.equal(ev[0], 'snap:warn'); assert.ok(ev.includes('snap:hit'), ev.join()); assert.ok(s.me.hp < hp, 'it hurt');
  const t = sim(), M = [snap(0), worm(5000)]; place(t, 120, FLOOR - 250); let k = 0; const ev2 = tick(t, M, SNAP.rear + SNAP.strike + 0.2, () => { if (++k > 20) place(t, 120 + 170 * SNAP.reach + 300, FLOOR - 600); });
  assert.ok(ev2.includes('snap:warn') && ev2.includes('snap:miss') && !ev2.includes('snap:hit'), ev2.join());
});

test('the Ottoia tunnels after a swimmer near the floor (a trail of mud puffs), heaves the mud (the warning), and bursts up: swimming up escapes it', () => {
  const s = sim(), L = [snap(-9000), worm(400)]; place(s, 0, FLOOR - 120); let trail = 0;
  const ev = tick(s, L, 6, () => { place(s, 0, FLOOR - 120); trail = Math.max(trail, W(L).trail.length); }); assert.ok(trail > 0, 'a trail of mud puffs'); assert.ok(ev.includes('worm:warn') && ev.includes('worm:hit'), ev.join());
  const t = sim(), M = [snap(-9000), worm(400)]; place(t, 0, FLOOR - 120); let warned = false;
  const ev2 = tick(t, M, 6, () => { if (W(M).st === 'rise') warned = true; place(t, 0, warned ? FLOOR - 140 * WORM.reach - 260 : FLOOR - 120); });
  assert.ok(ev2.includes('worm:warn') && ev2.includes('worm:miss') && !ev2.includes('worm:hit'), ev2.join());
});

test('a worm that missed hangs out of its hole, spent: biting its throat then leaves meat', () => {
  const s = sim(), L = [snap(-9000), worm(0)]; place(s, 0, FLOOR - 120); let warned = false, meat0 = s.food.filter((f) => f.kind === 'meat').length;
  const ev = tick(s, L, 4, () => { if (W(L).st === 'rise') warned = true; if (W(L).st === 'hang') place(s, 0, FLOOR - 140 * 0.7); else place(s, 0, warned ? FLOOR - 600 : FLOOR - 120); });
  assert.ok(ev.includes('worm:bitten'), ev.join()); assert.ok(s.food.filter((f) => f.kind === 'meat').length > meat0, 'meat');
});

test('Jan 1 2027: after a take-over the floor keeps still too (a newcomer lost three lives in 22 s, two to an Ottoia that the clearing never calmed)', () => {
  const s = sim(), L = [snap(0), worm(5000)]; s.lurkers = L; s.brood = [s.young(0)]; s.brood[0].alive = true; L[0].st = 'rear';
  s.die('Ottoia'); s.rebirth(); s.deadT = 0 /* the game runs the death's pause down before the young swims */; assert.notEqual(L[0].st, 'rear', 'a floor hunter mid-attack when you died does not finish it');
  place(s, 120, FLOOR - 250); L[0].st = 'idle'; const during = tick(s, L, 2, () => place(s, 120, FLOOR - 250));
  assert.ok(!during.includes('snap:warn'), 'no strike during the clearing: ' + during.join());
  s.time = s.clearTo + 1; const after = tick(s, L, SNAP.rear + SNAP.strike + 0.2, () => place(s, 120, FLOOR - 250)); assert.ok(after.includes('snap:warn'), 'and it hunts again once the clearing ends');
});
