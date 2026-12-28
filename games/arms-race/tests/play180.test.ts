/** Round 180 (the RFab Station stand-in, on round 179): the death frame's floor hunters, and your own animal's big moments replayed. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { lurkBox, type Lurker } from '../src/lurk';
import { REPLAY } from '../src/reel';

const main = fs.readFileSync('src/main.ts', 'utf8'), tool = fs.readFileSync('tools/replay.cjs', 'utf8'), draw = fs.readFileSync('src/draw.ts', 'utf8');
const L = (o: Partial<Lurker>) => ({ k: 'snap', id: 1, x: 0, y: 1400, len: 200, st: 'idle', t: 0, ax: 0, ay: 0, told: false, hp: 1, trail: [], ...o }) as unknown as Lurker;

test('the death frame sees the floor hunters (r179-take-7-end-phone.jpg: an Ottoia across your animal, a snapstalk behind it, not in sim.npcs)', () => {
  const s = lurkBox(L({}))!; assert.ok(s.y0 <= 1400 - 200 * 1.4 && s.x0 <= -120 && s.x1 >= 120, 'a snapstalk: its stalk and crown');
  assert.equal(lurkBox(L({ k: 'worm', st: 'hidden' })), null, 'a worm under the mud is not drawn');
  assert.equal(lurkBox(L({ k: 'worm', st: 'rise' })), null, 'nor its mound');
  assert.ok(lurkBox(L({ k: 'worm', st: 'up' }))!.y0 < 1400 - 200, 'a worm out of its hole stands up over the floor');
  assert.ok(main.includes('const overMe = !!lurkIn(meBox) || sim.npcs.some((o) => o.hp > 0 && (o.b.life !== \'fixed\' ? o.len >= me.len * 0.5 : o.len >= me.len)'), 'your animal alone: no floor hunter near it, nor a fixed animal its length or more');
  assert.ok(main.includes('!lurkIn(pairBox(me, n)) /* round 179b'), 'the killer\'s frames too');
});

test('a replay: a narrow escape or a first kill, replayed slow behind the bars once the water is safe; rare and skippable', () => {
  assert.ok(main.includes('RING_HZ = 30, RING_S = 15, REPLAY_GAP = 120, REPLAY_RATE = 0.45, REPLAY_BEFORE = 2.0, REPLAY_AFTER = { escape: 1.0 /* the dodge */, kill: 0.6 }, REPLAY_ESCAPE = 0.35'));
  assert.ok(main.includes('if (lost >= sim.me.st.hp * REPLAY_ESCAPE && sim.me.hp > 0)'), 'a third of its health or more lost in 8 s, and alive');
  assert.ok(main.includes("if (e.k === 'kill' && e.mine && !e.apex && !book[e.b.id] && !rpWant"), 'a kind it never caught before');
  assert.ok(main.includes("const why = replayDanger() ? 'hunter_on_you' : sim.time - (hurtLog.at(-1)?.t ?? -9) < 2 ? 'hurt_under_2s' : sim.time - rpLast < REPLAY_GAP ?") && main.includes("if (why) { replayWait('waits=' + why); return; }"), 'never with a hunter on it; two minutes apart');
  assert.ok(main.includes('if (live && rp) { replayTick(); acc = 0;'), 'the sea waits while it plays');
  assert.ok(main.includes('if (replayHolds()) { replaySkip(); return; }') && main.includes('if (rp) replaySkip(); else cutSkip();'), 'a click, a tap or a key skips it');
  assert.ok(main.includes("scene.film('replay', T, see / pairView(b), { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, mix: 1, bars: CUT_BARS, hard: true })"), 'framed as a cutaway, behind the bars');
  assert.ok(main.includes('for (const s of rp.save.snaps) putSnap(s); sim.npcs = rp.save.npcs; scene.fx = rp.save.fx;'), 'the sea as it is now is put back');
  assert.equal(REPLAY.escape.length, 2); assert.equal(REPLAY.kill.length, 2);
});

test('the replay proof: an escape and a first kill staged in each sea, the live moment and the replay', () => {
  assert.ok(main.includes('stageEscape: () =>') && main.includes('stagedBite: (keep = false) =>') && main.includes('stageKill: () =>') && main.includes('stagedKill: () =>'));
  assert.ok(main.includes("aim180 ? aimIn() /* round 180, a test's own steering */ : pilot ?"), 'the hunter swims in and your animal bites with its own mouth: steered, not placed');
  assert.ok(tool.includes('at = kind === "escape" ? { a: -1.2, b: 0.05, c: 0.8 } : { a: -1.0, b: -0.03, c: 0.2 }'), 'early, as it lands, late, from the bite or the kill');
  assert.ok(main.includes('if (!rp.burst0 && rt >= rp.evT)'), 'the blood drawn again as it lands');
  assert.ok(main.includes('pairView(pairBox(sim.me, foe0)) <= rp.see * 2'), 'the two framed');
  assert.ok(main.includes('a count ticking over is not a new reason'), 'the wait log: one line a reason');
});

test('the halo round your animal is a shadow, not a blur filter (Chrome cut the filter off in a box: the smudge in r180-end-phone.jpg)', () => {
  const h = draw.slice(draw.indexOf('function halo('), draw.indexOf('function halo(') + 1400);
  assert.ok(!h.includes('c.filter = `blur') && h.includes('c.shadowOffsetX = K') && h.includes("c.shadowColor = 'rgba(2,8,12,.8)'"));
});

test('the replay draws your animal as it was on your animal as it is, and its blood and bits, not its words', () => {
  assert.ok(main.includes('const putMe = (s: Snap) => putSnap(s, sim.me);') && main.includes('for (const q of f.npcs) putSnap(q); putMe(f.me);'), 'sim.me is a new object after it grows: the kept moment goes on the one on screen');
  assert.ok(draw.includes("if (!this.words && !(this.fxOnly && f.kind !== 'text')) continue;") && main.includes('scene.fxOnly = !!rp;'));
  assert.ok(main.includes('for (const f of scene.fx.slice(n0 - Math.ceil(u.n * 1.6))) f.max /= REPLAY_RATE;'), 'the burst lasts as long in the slowed moment');
  assert.ok(main.includes("!sim.fears(n) && !sim.harmless(n)") && main.includes("state: 'hunt', t: 8, peace: 0"), 'a staged hunter that will come for your animal');
});

test('the ring keeps the moment from the start of every sea (its clock starts again)', () => {
  assert.ok(main.includes('if (sim.tier !== ringTier || sim.time < ringAt) { ring.length = 0; ringTier = sim.tier; ringAt = -1e9; }'));
});

test('never while a hunter is still on you: a hunter backing off between bites still counts (the r180c check)', () => {
  assert.ok(main.includes("const replayDanger = () => { const me = sim.me; return cutDanger() || sim.npcs.some((n) => n.b.hunts && n.hp > 0 && (n.state !== 'tired' || n.t < 3"));
  assert.ok(main.includes("const why = replayDanger() ? 'hunter_on_you'"));
});
