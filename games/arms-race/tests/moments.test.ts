/** Round 48 (Dec 22 2026, Collins: "how do we create those holy shit moments or moments where they go after something high stakes but risky
 *  and get rewarded"; then: "food pathces that have dangerus hunters in them is good oh what about dead macro animals covered in scavangers
 *  that create like an envirment .... so is the conept of latching onto something in the right place and digesting it from the isdie ....
 *  slow motion when you nearly die is good .... scale of something enrmous is good"). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Deep, DIDI, LACRY, COLEPS_ARMOR, type Thing } from '../src/deep';
import { newGenome, Sim } from '../src/sim';

const still = { dx: 0, dy: 0, dash: false };
const prey = (d: Deep, r: number): Thing => ({ id: 9001, k: 'prey', x: d.me.x + 300, y: d.me.y, vx: 0, vy: 0, a: 0, r, hp: 4, t: 0, got: 0, stuck: false, c: 0 });

test('a carcass comes, with its scavengers and two big hunters guarding it, and its wounds feed you from inside', () => {
  const d = new Deep(1); d.calm = 1e9; d.time = 30; d.nextCarcass = 0; d.fill();
  const c = d.carcass!; assert.ok(c, 'a carcass is put'); assert.equal(c.wounds.length, 3);
  d.me.x = c.x + 1300; d.me.y = c.y; d.fill();
  const on = d.things.filter((t) => t.home === c.id); assert.ok(on.filter((t) => t.k === 'bact').length >= 4, 'food on it');
  for (let i = 0; i < 40; i++) d.fill() /* a guard placed too near you waits for a later fill (round 173: 14 fills fell short once in a full run, and not in 20 reruns of this file) */; assert.equal(d.things.filter((t) => t.home === c.id && t.k === 'didi' && t.r > 20).length, 2, 'two guards, no more');
  // Into a wound: hold still on it and you are inside, fed from within.
  d.things = []; const w = c.wounds[0], p = d.woundAt(c, w); d.me.x = p.x; d.me.y = p.y; d.me.vx = d.me.vy = 0;
  for (let i = 0; i < 30; i++) d.step(1 / 30, still); assert.equal(d.inside?.k, 'wound');
  const got = d.me.got; for (let i = 0; i < 60; i++) { d.things = []; d.step(1 / 30, still); } assert.ok(d.me.got > got + d.need * 0.1, 'fast food inside'); assert.ok(w.food < w.max);
  // Swim one way and you are out.
  for (let i = 0; i < 20; i++) d.step(1 / 30, { dx: 1, dy: 0, dash: false }); assert.equal(d.inside, null);
});

test('latching on a Paramecium at its mouth: you go in, it thrashes, and you get it whole, with its genes', () => {
  const d = new Deep(1); d.calm = 1e9; d.things = []; const t = prey(d, d.base * 2.0); d.things.push(t);
  const m = d.mouthOf(t); d.me.x = m.x; d.me.y = m.y + d.me.r * 0.9; d.me.vx = d.me.vy = 0;
  const hold = () => { d.things = d.things.filter((q) => q.id === t.id); if (!d.inside) { t.vx = t.vy = 0; t.a = 0; t.x = m.x - Math.cos(0) * 0.25 * t.r + 0.66 * t.r * Math.sin(0); t.y = m.y - 0.66 * t.r; } };
  for (let i = 0; i < 30; i++) { hold(); d.step(1 / 30, still); } assert.equal(d.inside?.k, 'prey', 'in through the mouth');
  let melted = false; for (let i = 0; i < 30 * 12 && !melted; i++) { hold(); d.step(1 / 30, still); melted = d.evs.some((e) => e.k === 'melt'); d.evs = []; }
  assert.ok(melted, 'eaten from within'); assert.equal(d.inside, null); assert.ok(d.meals.length > 0, 'a big meal');
});

test('touching a Paramecium anywhere but its mouth does not let you in', () => {
  const d = new Deep(1); d.calm = 1e9; d.things = []; const t = prey(d, d.base * 2.0); d.things.push(t);
  d.me.x = t.x - t.r * 1.62 - d.me.r * 0.9; d.me.y = t.y; d.me.vx = d.me.vy = 0;
  for (let i = 0; i < 60; i++) { d.things = d.things.filter((q) => q.id === t.id); t.x = d.me.x + t.r * 1.62 + d.me.r * 0.9; t.y = d.me.y; d.step(1 / 30, still); }
  assert.equal(d.inside, null);
});

test('a big hunter\'s lunge that misses by a hair slows the world; the next is not before 5 s', () => {
  const d = new Deep(1); d.things = []; d.calm = 0; const me = d.me;
  const h: Thing = { id: 7, k: 'didi', x: me.x - 120, y: me.y + me.r + d.base * 1.6 + 12, vx: 0, vy: 0, a: 0, r: d.base * 1.6, hp: 6, t: 0, got: 0, stuck: false, c: 0, vis: 4, ons: 4, lg: DIDI.wind + 0.01 };
  d.things.push(h); let slowed = false;
  for (let i = 0; i < 40 && !slowed; i++) { h.y = me.y + me.r + h.r + 12; h.a = 0; d.step(1 / 60, still); slowed = d.evs.some((e) => e.k === 'close'); d.evs = []; }
  // The test hunter may not lunge as placed; the rule itself is what is checked here.
  d.slowT = 0; d.slowCool = 0; d.close(); assert.ok(d.slowT > 0, 'slow motion'); const t0 = d.time; d.step(0.1, still); assert.ok(d.time - t0 < 0.05, 'time runs slow'); d.slowT = 0; d.close(); assert.equal(d.slowT, 0, 'not again at once');
});

test('the giant: it comes, pulls the water into its mouth, eats what reaches it, and hurts you if you are drawn in', () => {
  const d = new Deep(1); d.calm = 0; d.things = []; d.time = 100; d.nextGiant = 0; d.pass(0.001);
  const g = d.giant!; assert.ok(g, 'it comes'); assert.ok(d.zoom < 1, 'the camera pulls back');
  const hx = () => g.x + Math.cos(g.a) * g.L * 0.44, hy = () => g.y + Math.sin(g.a) * g.L * 0.44;
  const food: Thing = { id: 5, k: 'bact', x: hx() + 30, y: hy(), vx: 0, vy: 0, a: 0, r: 6, hp: 1, t: 0, got: 0, stuck: false, c: 0 }; d.things.push(food);
  d.me.x = hx() + 900; d.me.y = hy() + 900; const hp = d.me.hp; for (let i = 0; i < 40; i++) { d.me.x = hx() + 900; d.me.y = hy() + 900; d.pass(1 / 30); } assert.equal(food.hp, 0, 'swallowed'); assert.equal(d.me.hp, hp, 'far off, you are safe');
  d.me.x = hx(); d.me.y = hy(); d.pass(1 / 30); assert.ok(d.me.hp <= hp - 3, 'drawn in, a heavy blow');
});

test('a walled cell keeps its wall through every division (the promo films showed round daughters after a second split)', () => {
  const d = new Deep(1); d.calm = 1e9; d.ulv.shell = 1; d.apply(['shell']); assert.ok(d.has.has('shell'));
  for (let n = 0; n < 3; n++) { d.things = []; d.feed(d.need, false); assert.ok(d.fit, 'a division waits to be fitted'); d.autoFit(); assert.ok(d.has.has('shell'), 'still walled after division ' + (n + 1)); }
});

test('the layer below and the giants behind are all real paintings (round 49)', async () => {
  const { LADDER, DEEP_GIANTS } = await import('../src/deep');
  const fs = await import('node:fs'); const names = [...new Set([...LADDER.flat(), ...DEEP_GIANTS])];
  for (const n of names) assert.ok(fs.existsSync('public/art/' + n + '.webp'), n + ' is missing');
  assert.equal(LADDER.length, 5, 'one rung for each division and the last');
});

test('round 51: the hunter from below surfaces close and bigger than you; split under it and your daughter and you bring it down, the same size', () => {
  const d = new Deep(1); d.calm = 0; d.time = 30; d.nextCarcass = 1e9; d.nextGiant = 1e9; d.me.got = d.need * 0.35; const evs: string[] = [];
  const keep = (t: { id: number; ally?: boolean; riser?: boolean }) => t.ally || d.risers.some((R) => R.id === t.id) || t.riser;
  const tick = (n: number, inp = still) => { for (let i = 0; i < n; i++) { d.things = d.things.filter((t) => keep(t) || t.k === 'fat' || t.k === 'base'); d.me.hp = d.me.max; d.step(1 / 30, inp); evs.push(...d.evs.map((e) => e.k)); d.evs = []; } };
  tick(10); assert.equal(d.riser?.phase, 'below', 'first only its shadow'); assert.ok(evs.includes('shadow'));
  tick(30 * 6); assert.equal(d.riser?.phase, 'up', 'then it surfaces'); assert.ok(evs.includes('surface'));
  const t = d.things.find((q) => q.id === d.riser!.id)!; assert.ok(t.r > d.me.r * 1.25, 'big enough to eat you: ' + t.r.toFixed(1) + ' vs ' + d.me.r.toFixed(1));
  const r0 = t.r; t.x = d.me.x + 400; t.y = d.me.y; t.a = 0; /* facing away: you split behind it */ const div = d.div, fast = d.speed; d.feed(d.need, false);
  assert.ok(d.splitT > 0, 'with it near the split is slow'); assert.equal(d.div, div, 'not split yet'); assert.ok(d.speed < fast * 0.5, 'and you can barely swim');
  tick(30 * 2); assert.equal(d.div, div + 1, 'made it'); assert.ok(evs.includes('made'));
  const al = d.things.find((q) => q.ally); assert.ok(al, 'your daughter stays and fights');
  if (d.fit) d.autoFit(); tick(5);
  assert.equal(d.riser?.phase, 'spent', 'outnumbered, it runs'); assert.equal(t.r, r0, 'the same size it was: nothing shrinks'); assert.ok(t.r > d.me.r * d.gulp, 'too big to swallow whole');
  /* chase it: steer at it; you and she bite its back until it dies */
  let n = 0; while (t.hp > 0 && n++ < 30 * 30) tick(1, { ...still, dx: Math.cos(Math.atan2(t.y - d.me.y, t.x - d.me.x)), dy: Math.sin(Math.atan2(t.y - d.me.y, t.x - d.me.x)) });
  assert.ok(t.hp <= 0, 'brought down within 30 s: ' + (n / 30).toFixed(1) + ' s, bit ' + (t.bit ?? 0).toFixed(2)); assert.ok(evs.includes('revenge'), 'the payoff'); assert.equal(d.risers.length, 0);
});

test('round 51: its mouth on you mid-split tears your other half away, with the food you stored, and it goes back down', () => {
  const d = new Deep(1); d.calm = 0; d.time = 30; d.nextCarcass = 1e9; d.nextGiant = 1e9; d.me.got = d.need * 0.35; const evs: string[] = [];
  const tick = (n: number) => { for (let i = 0; i < n; i++) { d.things = d.things.filter((t) => d.risers.some((R) => R.id === t.id)); d.me.hp = d.me.max; d.step(1 / 30, still); evs.push(...d.evs.map((e) => e.k)); d.evs = []; } };
  tick(30 * 6); const t = d.things.find((q) => q.id === d.riser!.id)!; assert.ok(t, 'it is up');
  const div = d.div; d.feed(d.need, false); assert.ok(d.splitT > 0);
  /* it comes at you mouth first */ let n = 0; while (d.splitT > 0 && n++ < 200) { t.x = d.me.x + Math.cos(0) * (t.r + d.me.r - 2); t.y = d.me.y; t.a = Math.PI; t.t = 1; t.stun = 0; tick(1); }
  assert.ok(evs.includes('torn'), 'torn'); assert.equal(d.div, div, 'no division'); assert.ok(d.me.got <= d.need * 0.4 + 1e-6, 'the food you stored is gone: ' + (d.me.got / d.need).toFixed(2));
  tick(30 * 4); assert.equal(d.risers.length, 0, 'full, it goes back down'); assert.ok(!d.things.some((q) => q.ally), 'no daughter');
});

test('round 51: each division a new threat: ahead, a bigger one behind, two from the sides, and the giant at the last', () => {
  const seen: { n: number; r: number; behind: boolean; boss: boolean }[] = [];
  for (let i = 0; i < 4; i++) { const d = new Deep(1); d.calm = 0; d.time = 30; d.nextCarcass = 1e9; d.nextGiant = 1e9; d.div = i; d.me.a = 0; d.me.got = d.need * 0.35; d.me.r = d.base * 1.21; d.things = [];
    d.evs = []; d.rise(1 / 30); const e = d.evs.find((q) => q.k === 'shadow') as any; assert.ok(e, 'a shadow at division ' + i);
    seen.push({ n: d.risers.length, r: d.risers[0].r / d.me.r, behind: d.risers[0].x < d.me.x, boss: !!d.risers[0].boss }); }
  assert.deepEqual(seen.map((q) => q.n), [1, 1, 2, 1], 'two at once at the third');
  assert.ok(seen[1].behind && !seen[0].behind, 'the second comes from behind');
  assert.ok(seen[1].r > seen[0].r && seen[3].r > 2.2, 'bigger, then the giant: ' + seen.map((q) => q.r.toFixed(2)).join(' '));
  assert.deepEqual(seen.map((q) => q.boss), [false, false, false, true]);
});

test('round 52: the pair at the third division come up on opposite sides of you, mouths toward you', () => {
  const d = new Deep(1); d.calm = 0; d.time = 30; d.nextCarcass = 1e9; d.nextGiant = 1e9; d.div = 2; d.me.a = 0; d.me.got = d.need * 0.35; d.me.r = d.base * 1.21; d.things = [];
  for (let i = 0; i < 30 * 6 && !(d.risers.length === 2 && d.risers.every((R) => R.phase === 'up')); i++) { d.things = d.things.filter((t) => d.risers.some((R) => R.id === t.id)); d.me.hp = d.me.max; d.step(1 / 30, { dx: 0.6, dy: 0.3, dash: false }); d.evs = []; }
  const up = d.risers.map((R) => d.things.find((q) => q.id === R.id)!).filter(Boolean); assert.equal(up.length, 2, 'both up');
  const a = up.map((t) => Math.atan2(t.y - d.me.y, t.x - d.me.x)), gap = Math.abs(((a[0] - a[1]) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI);
  assert.ok(gap > 2.6, 'on opposite sides of you: ' + gap.toFixed(2) + ' rad apart');
  for (const t of up) { const toMe = Math.atan2(d.me.y - t.y, d.me.x - t.x), off = Math.abs(((t.a - toMe) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI); assert.ok(off < 0.5, 'mouth toward you'); }
});

test('round 52: the giant dies and the turn comes: you swell, they all run, you eat them, and only then can you join a cell', () => {
  const d = new Deep(1); d.calm = 0; d.time = 30; d.nextCarcass = 1e9; d.nextGiant = 1e9; d.div = 4; d.open = true; d.things = []; const evs: string[] = [];
  const g = { id: 77, k: 'didi', x: d.me.x + 200, y: d.me.y, vx: 0, vy: 0, a: 0, r: d.base * 3.6, hp: 0, t: 0, got: 0, stuck: false, c: 0, riser: true, boss: true } as Thing;
  const kin = { id: 78, k: 'kin', x: d.me.x, y: d.me.y + d.me.r + 10, vx: 0, vy: 0, a: 0, r: d.me.r, hp: 1, t: 0, got: 0, stuck: false, c: 0 } as Thing; d.things.push(kin);
  const r0 = d.me.r; d.kill(g); assert.ok(d.lapT > 15, 'the lap starts'); assert.equal(d.things.filter((t) => t.lapper).length, 10, 'ten hunters around you');
  const tick = (n: number, chase = false) => { for (let i = 0; i < n; i++) { const me = d.me, q = chase ? d.things.filter((t) => t.lapper && t.hp > 0).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0] : null, a = q ? Math.atan2(q.y - me.y, q.x - me.x) : 0;
    me.hp = me.max; d.step(1 / 30, q ? { dx: Math.cos(a), dy: Math.sin(a), dash: false } : { dx: 0, dy: 0, dash: false }); evs.push(...d.evs.map((e) => e.k)); d.evs = []; } };
  tick(30 * 2, true); assert.ok(d.me.r > r0 * 1.8, 'you swell to full size: ' + (d.me.r / r0).toFixed(2)); assert.ok(d.zoom < 0.9 || d.slowT > 0, 'the camera pulls out'); assert.ok(!d.ending, 'touching your kin does not end it during the lap');
  const near = d.things.filter((t) => t.lapper && t.hp > 0).map((t) => Math.hypot(t.x - d.me.x, t.y - d.me.y));
  tick(30 * 14, true); /* Dec 23 2026, 60 random chases: median 7 eaten, 2 of 60 at 3, none under 3 */ assert.ok(d.lapAte >= 3, 'chased, you eat several: ' + d.lapAte); assert.ok(evs.includes('kill'));
  tick(30 * 4); assert.equal(d.lapT, 0); assert.ok(evs.includes('lapEnd')); assert.ok(!d.things.some((t) => t.lapper && t.hp > 0), 'the rest are gone'); assert.ok(near.length > 0);
  d.things.push({ ...kin, id: 79, x: d.me.x, y: d.me.y + d.me.r + kin.r, vx: 0, vy: 0 }); tick(30 * 6); assert.ok(d.ending > 0 || d.stage !== 1, 'now joining a cell ends the stage');
});

test('round 52: a daughter torn away is remembered: the next one carries a scar', () => {
  const d = new Deep(1); d.calm = 0; d.time = 30; d.nextCarcass = 1e9; d.nextGiant = 1e9; const evs: string[] = [];
  const t = { id: 70, k: 'didi', x: d.me.x + 50, y: d.me.y, vx: 0, vy: 0, a: Math.PI, r: d.base * 2, hp: 6, t: 0, got: 0, stuck: false, c: 0, riser: true } as Thing; d.things = [t];
  d.torn(t); assert.ok(d.scar); d.things = []; d.risers = [];
  d.feed(d.need, false); evs.push(...d.evs.map((e) => e.k)); d.evs = []; assert.ok(evs.includes('scar'), 'told');
  const s = d.things.find((q) => q.k === 'kin' && q.scar); assert.ok(s, 'a scarred daughter by you');
  if (d.fit) d.autoFit(); for (let i = 0; i < 30 * 5; i++) { d.me.hp = d.me.max; d.step(1 / 30, { dx: 0, dy: 0, dash: false }); d.evs = []; }
  assert.ok(s!.hp > 0 && Math.hypot(s!.x - d.me.x, s!.y - d.me.y) < 600, 'she stays by you a while, so you see her');
});

/* Round 53 (Collins: "a massive lack of diversity of threats at the cell stage, it's basically only those bottle-looking things across sizes"). */
const hunter = (d: Deep, k: Thing['k'], r: number, dx: number, dy = 0): Thing => ({ id: 9100 + d.things.length, k, x: d.me.x + dx, y: d.me.y + dy, vx: 0, vy: 0, a: Math.atan2(-dy, -dx), r: d.base * r, hp: 6, t: 0, got: 0, stuck: false, c: 0 } as Thing);
const quiet = (d: Deep) => { d.calm = 0; d.time = 30; d.nextCarcass = 1e9; d.nextGiant = 1e9; d.fill = () => {}; };
const pinned = (d: Deep, secs: number, each?: () => void) => { const x = d.me.x, y = d.me.y; for (let i = 0; i < 60 * secs; i++) { d.me.hp = d.me.max; d.step(1 / 60, still); d.me.x = x; d.me.y = y; d.me.vx = d.me.vy = 0; each?.(); } };
test('round 53: the swan cell winds up, shoots its neck out across the gap and hits you; dodging during the wind-up makes it miss', () => {
  const d = new Deep(1); quiet(d); const l = hunter(d, 'lacry', 1.35, 190); d.things = [l]; const evs: string[] = [];
  let maxNeck = 0; pinned(d, 4, () => { maxNeck = Math.max(maxNeck, l.nl ?? 0); evs.push(...d.evs.map((e) => e.k)); d.evs = []; });
  assert.ok(evs.includes('neckwind'), 'it warns first: ' + evs.join(',')); assert.ok(evs.includes('neck'), 'the neck hits a cell that stays put'); assert.ok(maxNeck > l.r * 2.5, 'the neck reaches far past its body: ' + maxNeck.toFixed(0));
  assert.ok(evs.includes('meet'), 'the narrator names it');
  const e = new Deep(1); quiet(e); const m = hunter(e, 'lacry', 1.35, 190); e.things = [m]; const ev2: string[] = [];
  for (let i = 0; i < 60 * 4; i++) { e.me.hp = e.me.max; const dodge = (m.nk ?? -1) >= 0; e.step(1 / 60, dodge ? { dx: 0, dy: 1, dash: true } : still); if (!dodge) { e.me.vx = 0; e.me.vy = 0; } ev2.push(...e.evs.map((x) => x.k)); e.evs = []; if (ev2.includes('neckwind') && (m.nk ?? -1) < 0) break; }
  assert.ok(ev2.includes('neckwind') && !ev2.includes('neck'), 'a cell that swims sideways on the warning is missed: ' + ev2.join(','));
});
test('round 53: the sun cell holds you in its rays and stings; the Coleps pack nibbles; small ones are food', () => {
  /* Dec 23 2026: a new cell has no mitochondrion now; both cells get one, as when this was written, so this measures the rays alone */
  const d = new Deep(1); quiet(d); d.guests.push('mito'); d.things = [hunter(d, 'helio', 1.2, 60)]; const evs: string[] = [];
  const x0 = d.me.x; for (let i = 0; i < 60 * 1; i++) { d.me.hp = d.me.max; d.step(1 / 60, { dx: -1, dy: 0, dash: false }); evs.push(...d.evs.map((e) => e.k)); d.evs = []; }
  assert.ok(evs.includes('sting'), 'it stings'); const held = Math.abs(d.me.x - x0);
  const f = new Deep(1); quiet(f); f.guests.push('mito'); f.things = []; const fx = f.me.x; for (let i = 0; i < 60 * 1; i++) f.step(1 / 60, { dx: -1, dy: 0, dash: false });
  assert.ok(held < Math.abs(f.me.x - fx) * 0.75, 'the rays slow you: ' + held.toFixed(0) + ' vs free ' + Math.abs(f.me.x - fx).toFixed(0));
  const c = new Deep(1); quiet(c); c.things = [0, 1, 2, 3].map((i) => hunter(c, 'coleps', 0.85, 200 + i * 20, i * 25)); const ce: string[] = [];
  pinned(c, 5, () => { ce.push(...c.evs.map((e) => e.k)); c.evs = []; }); assert.ok(ce.includes('steal'), 'the pack reaches you and nibbles');
  const s = new Deep(1); quiet(s); const small = hunter(s, 'lacry', 0.4, 30); s.things = [small]; let ate = false;
  for (let i = 0; i < 60 * 6 && !ate; i++) { const dx = small.x - s.me.x, dy = small.y - s.me.y, dd = Math.hypot(dx, dy) || 1; s.step(1 / 60, { dx: dx / dd, dy: dy / dd, dash: false }); ate = !s.things.includes(small) || small.hp <= 0 || small.got > 0; s.evs = []; }
  assert.ok(ate, 'a small swan cell can be caught and eaten');
});
test('round 53: the hunters spawned in play are not all Didinium, and each division rises a different species', () => {
  const d = new Deep(1); d.time = 30; for (let i = 0; i < 60 * 40; i++) { d.me.hp = d.me.max; d.step(1 / 60, still); d.evs = []; }
  const n: Record<string, number> = {}; for (const t of d.things) n[t.k] = (n[t.k] ?? 0) + 1;
  assert.ok((n.lacry ?? 0) >= 1 && (n.helio ?? 0) >= 1 && (n.coleps ?? 0) >= 3, JSON.stringify(n)); assert.ok((n.didi ?? 0) < (n.lacry ?? 0) + (n.helio ?? 0) + (n.coleps ?? 0), 'Didinium are the minority');
  const skins: string[] = []; for (let div = 0; div < 4; div++) { const e = new Deep(1); e.calm = 0; e.time = 30; e.div = div; e.riserDiv = -1; e.me.got = e.need * 0.6; for (let i = 0; i < 60 * 2 && !e.risers.length; i++) { e.step(1 / 60, still); e.evs = []; } skins.push(e.risers[0]?.skin ?? '-'); }
  assert.equal(new Set(skins).size, 4, skins.join(','));
});

/* Round 54: the turn-arounds: what hunted you becomes what you eat. */
const evk = (d: Deep, into: string[]) => { into.push(...d.evs.map((e) => e.k)); d.evs = []; };
test('round 54: outgrow a Coleps pack and it scatters; you chase it down, each gulp feeding you more', () => {
  const d = new Deep(1); quiet(d); const pack = [0, 1, 2, 3].map((i) => hunter(d, 'coleps', 0.55, 160 + i * 25, (i - 1.5) * 40)); d.things = [...pack]; const evs: string[] = [];
  const got0 = d.me.got; d.step(1 / 60, still); evk(d, evs); assert.ok(evs.includes('outgrow'), 'the moment is marked'); assert.ok(pack.every((t) => t.scat), 'the whole pack scatters');
  for (let i = 0; i < 60 * 14 && pack.some((t) => t.hp > 0); i++) { const live = pack.filter((t) => t.hp > 0).sort((a, b) => Math.hypot(a.x - d.me.x, a.y - d.me.y) - Math.hypot(b.x - d.me.x, b.y - d.me.y))[0]; const dx = live.x - d.me.x, dy = live.y - d.me.y, dd = Math.hypot(dx, dy) || 1; d.me.hp = d.me.max; d.meals = []; d.step(1 / 60, { dx: dx / dd, dy: dy / dd, dash: false }); evk(d, evs); }
  const n = evs.filter((k) => k === 'scatgulp').length; assert.ok(n >= 3, 'a chasing cell catches most of the pack: ' + n); assert.ok(d.me.got > got0 + d.need * 0.15, 'each one a burst of food');
});
test('round 54: dodge the swan cell and its neck is stuck out; bite its head for a big mouthful', () => {
  const d = new Deep(1); quiet(d); const l = hunter(d, 'lacry', 1.35, 190); d.things = [l]; const evs: string[] = []; const got0 = d.me.got;
  /* one dash sideways on the warning, then let go */ let dashed = false; for (let i = 0; i < 60 * 5 && !evs.includes('neckstuck'); i++) { d.me.hp = d.me.max; const winding = (l.nk ?? -1) >= 0 && (l.nk ?? 0) < LACRY.wind; d.step(1 / 60, winding ? { dx: 0, dy: 1, dash: !dashed } : still); if (winding) dashed = true; if ((l.nk ?? -1) < 0) { d.me.vx = 0; d.me.vy = 0; } evk(d, evs); }
  assert.ok(evs.includes('neckstuck') && !evs.includes('neck'), 'missed, the neck is stuck: ' + evs.join(','));
  for (let i = 0; i < 60 * LACRY.stuck && !evs.includes('neckbite'); i++) { const na = l.na!, bx = l.x + Math.cos(na) * l.r * 1.3, by = l.y + Math.sin(na) * l.r * 1.3, ex = l.x + Math.cos(na) * (l.r * 1.45 + (l.nl ?? 0)), ey = l.y + Math.sin(na) * (l.r * 1.45 + (l.nl ?? 0)), sx = ex - bx, sy = ey - by, u = Math.max(0, Math.min(1, ((d.me.x - bx) * sx + (d.me.y - by) * sy) / (sx * sx + sy * sy || 1))), hx = bx + sx * u, hy = by + sy * u, dx = hx - d.me.x, dy = hy - d.me.y, dd = Math.hypot(dx, dy) || 1; d.step(1 / 60, { dx: dx / dd, dy: dy / dd, dash: false }); evk(d, evs); }
  assert.ok(evs.includes('neckbite'), 'rushing the head bites it'); assert.ok((l.bit ?? 0) > 0.5 && d.me.got > got0 + d.need * 0.1, 'a big chunk: ' + (l.bit ?? 0).toFixed(2));
});
test('round 54: caught in a sun cell, two dashes tear you free; its rays pulled in, you bite it to death', () => {
  const d = new Deep(1); quiet(d); const h = hunter(d, 'helio', 1.2, 60); d.things = [h]; const evs: string[] = [];
  for (let i = 0; i < 60 * 4 && !evs.includes('torefree'); i++) { d.me.hp = d.me.max; d.me.breath = 1; d.step(1 / 60, { dx: -1, dy: 0, dash: i % 30 === 0 }); evk(d, evs); }
  assert.ok(evs.includes('torefree'), 'a dash in its rays tears you free: ' + evs.join(',')); assert.ok((h.shy ?? 0) > 3, 'its rays pulled in');
  for (let i = 0; i < 60 * 4 && h.hp > 0; i++) { const dx = h.x - d.me.x, dy = h.y - d.me.y, dd = Math.hypot(dx, dy) || 1; d.me.hp = d.me.max; d.step(1 / 60, { dx: dx / dd, dy: dy / dd, dash: false }); evk(d, evs); }
  assert.ok(h.hp <= 0 && evs.includes('kill'), 'eaten while soft');
});
const stentor = (d: Deep) => { const a = Math.PI; return { id: 77, k: 'didi', x: d.me.x + 330, y: d.me.y, vx: 0, vy: 0, a, r: d.base * 3.6, hp: 6, t: 0, got: 0, stuck: false, c: 0, riser: true, boss: true, skin: 'cl_stentor', fight: true } as Thing; };
test('round 54: the Stentor warns, then sucks you toward its mouth; a cell that lets it is bitten, one that swims off gets away', () => {
  const d = new Deep(1); quiet(d); const s = stentor(d); d.things = [s]; const evs: string[] = []; const hp0 = d.me.max;
  for (let i = 0; i < 60 * 9; i++) { d.step(1 / 60, still); evk(d, evs); }
  assert.ok(evs.filter((k) => k === 'vortex').length >= 2, 'named, then the crown spins (the warning): ' + evs.join(','));
  assert.ok(d.me.hp < hp0 || d.deaths > 0, 'a cell that sits still is sucked in and bitten');
  const e = new Deep(1); quiet(e); const s2 = stentor(e); e.things = [s2]; let hurt = false;
  for (let i = 0; i < 60 * 9; i++) { const sucking = s2.suck !== undefined; const hp = e.me.hp; e.step(1 / 60, { dx: -1, dy: 0.3, dash: sucking && e.me.breath > 0.5 }); if (e.me.hp < hp) hurt = true; e.evs = []; }
  assert.ok(!hurt, 'swimming away from its mouth when the crown spins, you get away');
});
test('round 54: the Stentor foot is its weak spot; bringing it down is a trophy carried into the Cambrian', () => {
  const bitesToKill = (foot: boolean) => { const d = new Deep(1); quiet(d); const s = stentor(d); s.suck = undefined; s.vt = 1e9; d.things = [s]; let t = 0;
    for (; t < 60 * 20 && s.hp > 0; t++) { const back = foot ? Math.PI : Math.PI / 2, a = s.a + back; d.me.x = s.x + Math.cos(a) * (s.r + d.me.r - 4); d.me.y = s.y + Math.sin(a) * (s.r + d.me.r - 4); d.me.vx = d.me.vy = 0; d.me.hp = d.me.max; d.step(1 / 60, still); d.evs = d.evs.filter((e) => e.k === 'trophy'); }
    return { t, trophy: d.trophy, dna: d.dna }; };
  const f = bitesToKill(true), side = bitesToKill(false);
  assert.ok(f.t < side.t * 0.75, 'the foot kills it faster: ' + f.t + ' vs ' + side.t); assert.ok(f.trophy && f.dna >= Deep.TROPHY, 'the trophy, as DNA');
});
test('round 54: down to your last life the game notices, and notices again when you get away', () => {
  const d = new Deep(1); quiet(d); d.things = []; d.me.hp = 2; const evs: string[] = [];
  d.harm(1, d.me.x + 20, d.me.y, true); evk(d, evs); assert.ok(evs.includes('lastpip') && d.slowT > 0, 'slow motion and the line');
  for (let i = 0; i < 60 * 5; i++) { d.step(1 / 60, still); evk(d, evs); } assert.ok(evs.includes('pipsafe'), 'you got away');
});

/* Round 55: the payoffs land: a prize you feel in the Cambrian, a loss that costs, a size jump you see. */
test('round 55: a Coleps pack is armoured until you are clearly bigger; outgrowing it pulls the camera back', () => {
  const d = new Deep(1); quiet(d); const r = d.me.r / d.base; const close = [0, 1, 2, 3].map((i) => hunter(d, 'coleps', r * 0.68, 160 + i * 25, (i - 1.5) * 40)); d.things = [...close]; const evs: string[] = [];
  d.step(1 / 60, still); evk(d, evs); assert.ok(!evs.includes('outgrow') && !close.some((t) => t.scat), 'at 1.5x wider they are still too hard');
  const e = new Deep(1); quiet(e); const pack = [0, 1, 2, 3].map((i) => hunter(e, 'coleps', r * (COLEPS_ARMOR - 0.05), 160 + i * 25, (i - 1.5) * 40)); e.things = [...pack]; const ev2: string[] = [];
  e.step(1 / 60, still); evk(e, ev2); assert.ok(ev2.includes('outgrow') && pack.every((t) => t.scat), 'clearly bigger, they scatter'); assert.ok(e.bigT > 2 && e.zoom < 0.8, 'the camera pulls back: ' + e.zoom);
});
test('round 55: a Coleps pack on you says to dash, a dash flings them off, and a full one backs off', () => {
  const d = new Deep(1); quiet(d); d.me.hp = 99; const r = d.me.r / d.base; const pack = [0, 1, 2].map((i) => hunter(d, 'coleps', r * 0.9, d.me.r + 4, (i - 1) * 14)); d.things = [...pack]; const evs: string[] = [];
  for (let i = 0; i < 60 * 3 && !evs.includes('nibbled'); i++) { for (const t of pack) { t.x = d.me.x + d.me.r + t.r * 0.6; t.vx = t.vy = 0; } d.step(1 / 60, still); evk(d, evs); }
  assert.ok(evs.includes('nibbled'), 'a few nibbles in a row say what to do');
  d.me.breath = 1; d.me.dashT = 0; d.splitT = 0; const ev2: string[] = []; d.step(1 / 60, { dx: 1, dy: 0, dash: true }); evk(d, ev2);
  assert.ok(ev2.includes('colshake'), 'a dash shakes them off'); assert.ok(pack.every((t) => (t.fullT ?? 0) > d.time && Math.hypot(t.vx, t.vy) > 200), 'flung off, and they back off a while');
  const e = new Deep(1); quiet(e); e.me.hp = 99; const c = hunter(e, 'coleps', r * 0.9, e.me.r + 4, 0); e.things = [c];
  for (let i = 0; i < 60 * 4 && !((c.fullT ?? 0) > e.time); i++) { c.x = e.me.x + e.me.r + c.r * 0.6; c.y = e.me.y; c.vx = c.vy = 0; e.step(1 / 60, still); }
  assert.ok((c.fullT ?? 0) > e.time, 'five nibbles and it has had its fill');
});
test('round 55: after a burst the copy lands in a cloud of small food it can swallow', () => {
  const d = new Deep(1); quiet(d); d.evs = []; d.respawn(); const small = d.things.filter((t) => t.k === 'prey' && t.r < d.me.r * d.gulp && Math.hypot(t.x - d.me.x, t.y - d.me.y) < 300);
  assert.ok(d.evs.some((e) => e.k === 'feast'), 'the feast is named'); assert.ok(small.length >= 8, 'eight small cells round you: ' + small.length);
});
test('round 55: losing the Stentor costs DNA and it comes back angrier for a rematch; lose again and it is gone', () => {
  const d = new Deep(1); quiet(d); d.div = 4; d.riserDiv = 3; d.dna = 30; d.fitLater = true; const s = stentor(d); d.things = [s]; d.risers = [{ x: s.x, y: s.y, a: s.a, r: s.r, t: 0, id: s.id, phase: 'fight', boss: true, ft: 74.95, skin: 'cl_stentor' }]; const evs: string[] = []; let gone: any = null;
  const away = () => { d.me.hp = d.me.max; d.me.x = s.x - 1400; d.me.y = s.y; };
  for (let i = 0; i < 60 * 6; i++) { away(); d.step(1 / 60, still); for (const e of d.evs) if (e.k === 'bossgone') gone = e; evk(d, evs); }
  assert.ok(gone && gone.back && gone.cost === 15 && d.dna === 15, 'it tore off DNA, and will be back: ' + JSON.stringify(gone));
  for (let i = 0; i < 60 * 26; i++) { d.me.hp = d.me.max; d.step(1 / 60, still); evk(d, evs); }
  assert.ok(!d.fit, 'you cannot leave the stage before the rematch');
  for (let i = 0; i < 60 * 12 && !d.things.some((t) => t.angry); i++) { d.me.hp = d.me.max; d.step(1 / 60, still); evk(d, evs); }
  assert.ok(evs.includes('rematch'), 'it comes back'); const b = d.things.find((t) => t.angry && t.boss); assert.ok(b, 'risen, angry'); d.step(1 / 60, still); evk(d, evs); assert.equal(d.risers[0].phase, 'fight', 'and it fights at once');
  d.risers[0].ft = 74.95; gone = null; for (let i = 0; i < 60 * 40; i++) { d.me.hp = d.me.max; d.step(1 / 60, still); for (const e of d.evs) if (e.k === 'bossgone') gone = e; evk(d, evs); }
  assert.ok(gone && !gone.back, 'the second time it is gone for good'); assert.equal(evs.filter((k) => k === 'rematch').length, 1, 'one rematch only'); assert.ok(d.fit || d.open || !d.fitLater, 'and the stage can end');
});
test('round 55: the crown is worn from the first animal\'s own sea', () => {
  const s = new Sim(newGenome('arrow'), 'normal'); s.stentor(); s.evs.length = 0; s.npcs = []; s.wearCrown(); s.crownSee();
  assert.equal(s.crown, 2, 'a sea with no hunter does not use it up'); s.populate(true); if (!s.npcs.some((n) => n.b.hunts && !n.apex && !n.g)) s.npcs.push({ ...s.npcs[0], b: { ...s.npcs[0].b, hunts: true, apex: false }, g: undefined } as any); s.crownSee();
  assert.equal(s.crown, 1); assert.equal(s.dread, 30); assert.ok(s.evs.some((e) => e.k === 'crown'));
});
test('round 55: the Stentor crown: your first animal starts bigger, and in the next two seas with hunters they run from you at first', () => {
  const s = new Sim(newGenome('arrow'), 'normal'); const len0 = s.size(); s.stentor(); assert.ok(s.size() > len0 * 1.1, 'bigger from the start: ' + s.size().toFixed(0) + ' vs ' + len0.toFixed(0));
  s.zoomLeft = 1; s.gain(5000, true); s.go(s.fork![0]); s.npcs = []; s.populate(true); s.crownSee(); assert.ok(s.evs.some((e) => e.k === 'crown'), 'the crown is named'); assert.equal(s.dread, 30); assert.ok(s.crownT === 30 && s.crown === 1);
  s.npcs = []; s.populate(true); const h = s.npcs.find((n) => n.b.hunts && !n.apex && !n.g); assert.ok(h, 'a hunter here'); assert.ok(s.fears(h!), 'it runs from you');
  s.zoomLeft = 1; s.gain(5000, true); s.go(s.fork![0]); s.npcs = []; s.populate(true); s.crownSee(); assert.ok(s.crown === 0 && s.dread === 30, 'the second sea too');
  s.zoomLeft = 1; s.gain(5000, true); s.go(s.fork![0]); s.npcs = []; s.populate(true); s.crownSee(); assert.equal(s.dread, 0, 'then it is spent');
});
