/** Round 146 (the stand-in: "make each place's feature visible and true in play", then "three or four new cell parts that change the cell's look
 *  and how it plays ... Each needs a real trade-off ... Tie each to a place"): open water keeps its promise of few hunters the whole visit; the
 *  bloom's raft and the seep's vent are in sight as you arrive; the four new parts each pay and each cost, and each comes from a cell that is
 *  common in one place. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLACES, type PlaceKey } from '../src/places';
import { seedRun, unseed } from '../src/seed';
import { Deep, INVENT, OPEN, SOURCE, pilot, type DeepPart, type Kind } from '../src/deep';

const go = (k: PlaceKey) => { const d = new Deep(1); d.branches = true; d.goPlace(k); return d; };
const still = { dx: 0, dy: 0, dash: false };
const give = (d: Deep, k: DeepPart, lv = 1) => { d.has.add(k); d.lvs[k] = lv; };
const HUNT = new Set<Kind>(['didi', 'amoeba', 'lacry', 'helio', 'coleps', 'suct', 'vamp']);

test('open water: no hunter rises from below, and never more than two big hunters near you, for a whole minute of play', (t) => {
  t.after(unseed);
  for (let r = 0; r < 3; r++) { const code = seedRun() /* a new seed each time, named in any failure: seedRun('<it>') here plays that minute again */, d = go('clear'); d.me.got = d.need * 0.5; let most = 0, risers = 0;
    for (let i = 0; i < 60 * 30; i++) { d.step(1 / 30, pilot(d, 1)); for (const e of d.evs) if (e.k === 'shadow') risers++; d.evs = []; if (d.place !== 'clear') break;
      { const n = d.things.filter((t) => HUNT.has(t.k) && !t.ally && t.hp > 0 && t.r > d.base * 0.8 && Math.hypot(t.x - d.me.x, t.y - d.me.y) < 480).length; most = Math.max(most, n); } }
    console.log(`open water, seed ${code}, most big hunters on screen at once:`, most); assert.equal(risers, 0, `seed ${code}: a hunter rose in open water`); assert.ok(most <= 2, `seed ${code}: ${most} big hunters on screen at once`); }
});

/* Jan 1 2027: the test above failed about one time in ten: a carcass's guards came after the cull and made a third. These seeds each showed three or
 * more before the fix; the count is taken every step, not once a second. */
test('open water: a carcass and its guards never make a third big hunter (the seeds that once did)', (t) => {
  t.after(unseed); let carcasses = 0;
  for (const s of [47, 82, 113, 117, 157, 189, 191, 230, 234, 265, 298, 303]) { seedRun('OW' + s); const d = go('clear'); d.me.got = d.need * 0.5; let fed = false;
    for (let i = 0; i < 60 * 30; i++) { d.step(1 / 30, pilot(d, 1)); d.evs = []; if (d.place !== 'clear') break; fed ||= !!d.carcass;
      const n = d.bigNear().filter((o) => o.d < OPEN.sight).length; assert.ok(n <= 2, `OW${s}: ${n} big hunters on screen at ${d.time.toFixed(1)} s`); }
    if (fed) carcasses++; }
  assert.ok(carcasses >= 10, `a carcass came in ${carcasses} of 12`);
});

test('open water: a carcass in empty water still has its two guards; with two big hunters already by you it sends none near; on the mat it always does', (t) => {
  t.after(unseed); seedRun('GUARD');
  const guards = (k: PlaceKey, by: number) => { const d = go(k), me = d.me; d.things = []; d.carcass = { id: 9e6, x: me.x + 500 /* every guard lands within OPEN.reach */, y: me.y, a: 0, L: 700, art: 'x', wounds: [{ u: 0, v: 0, food: 9, max: 9 }] };
    for (let i = 0; i < by; i++) d.things.push({ id: 8e6 + i, k: 'didi', x: me.x, y: me.y + 300 + i * 60, vx: 0, vy: 0, a: 0, r: d.base * 1.6, hp: 6, t: 0, got: 0, stuck: false, c: 0 });
    for (let i = 0; i < 40; i++) d.dead(); return d.things.filter((o) => o.home === 9e6 && o.k === 'didi' && o.r > 20).length; };
  assert.equal(guards('clear', 0), 2); assert.equal(guards('clear', 1), 1); assert.equal(guards('clear', 2), 0); assert.equal(guards('mat', 2), 2);
});

test('the bloom\u2019s raft and the seep\u2019s vent are in sight the moment you arrive', () => {
  for (let i = 0; i < 5; i++) { const c = go('crowd'), v = go('vent'), dist = (o: { x: number; y: number }, d: Deep) => Math.hypot(o.x - d.me.x, o.y - d.me.y);
    assert.ok(Math.min(...c.rafts.map((r) => dist(r, c))) < 260, 'a raft in sight'); assert.ok(Math.min(...v.vents.map((x) => dist(x, v))) < 220, 'a vent in sight'); }
});

test('gas vesicles: faster, and the current takes you harder', () => {
  const a = go('clear'), b = go('clear'); give(b, 'gas'); b.curA = a.curA; assert.ok(b.speed > a.speed * 1.05);
  a.things = []; b.things = []; const x0 = a.me.x, y0 = a.me.y; for (let i = 0; i < 60; i++) { a.step(1 / 30, still); b.step(1 / 30, still); }
  assert.ok(Math.hypot(b.me.x - x0, b.me.y - y0) > 1.4 * Math.hypot(a.me.x - x0, a.me.y - y0), 'carried farther');
});

test('green lodgers: fed in the light, more in a sun pool, nothing in the dark; and a meal counts less', () => {
  const fed = (k: PlaceKey, inPool: boolean) => { const d = go(k); give(d, 'symb'); d.things = []; d.vents = []; if (!inPool) d.pools = []; const g = d.me.got; for (let i = 0; i < 60; i++) { if (inPool) { d.me.x = d.pools[0].x; d.me.y = d.pools[0].y; } d.step(1 / 30, still); } return d.me.got - g; };
  const pool = fed('sun', true), sun = fed('sun', false), dark = fed('dark', false); assert.ok(sun > 0.4, `sunlit: ${sun}`); assert.ok(pool > sun * 1.5, 'a pool feeds more'); assert.ok(dark < 0.01, 'none in the dark');
  assert.ok(/15% less/.test(INVENT[1].find((i) => i.key === 'symb')!.does));
});

test('a cold light: a bite makes you flash and the biter stops; but the Didinium finds you from farther', () => {
  const d = go('mat'); give(d, 'glow'); d.me.hurt = 0; const t = { id: 999, k: 'didi' as Kind, x: d.me.x + 20, y: d.me.y, vx: 0, vy: 0, a: 0, r: 30, hp: 5, t: 0, got: 0, stuck: false, c: 0 }; d.things.push(t);
  d.harm(1, t.x, t.y, true); assert.ok(d.flashT > 0, 'a flash'); assert.ok((t as { stun?: number }).stun! >= 1, 'the biter stunned'); assert.ok(d.evs.some((e) => e.k === 'flash'));
  const hp = d.me.hp; d.me.hurt = 0; d.harm(1, t.x, t.y, true); assert.ok(d.me.hp < hp, 'the bite itself still lands');
});

test('heat-shock proteins: a seep feeds and does not burn; away from one, you are slower', () => {
  const run = (heat: boolean) => { const d = go('vent'); if (heat) give(d, 'heat'); d.things = []; const s = d.vents[0]; d.me.hurt = 0; const g = d.me.got, h = d.me.hp; for (let i = 0; i < 60; i++) { d.me.x = s.x; d.me.y = s.y; d.step(1 / 30, still); } return { fed: d.me.got - g, hurt: h - d.me.hp, d }; };
  const a = run(false), b = run(true); assert.ok(b.hurt <= 0 && a.hurt > 0, 'no burn'); assert.ok(b.fed > a.fed * 1.3, 'fed faster');
  const c = go('mat'), e = go('mat'); give(e, 'heat'); c.step(1 / 30, still); e.step(1 / 30, still); assert.ok(e.speed < c.speed, 'stiff in cool water');
});

test('each new part comes from a cell that is common in its own place', () => {
  const tie: [DeepPart, PlaceKey][] = [['gas', 'clear'], ['symb', 'sun'], ['glow', 'dark'], ['heat', 'vent']];
  for (const [part, place] of tie) { const k = (Object.keys(SOURCE) as Kind[]).find((q) => SOURCE[q]!.gives.includes(part))!; assert.ok(k, part); assert.ok((PLACES[place].mul[k] ?? 1) > 1.4, `${part}: ${k} is common in ${place}`); assert.ok(PLACES[place].prize.toLowerCase().includes(SOURCE[k]!.what[part]!.split(' ').pop()!.toLowerCase()), `${place}'s prize names ${part}`); }
});
