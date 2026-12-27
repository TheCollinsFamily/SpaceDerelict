/**
 * Round 168 (the stand-in: "give the Cambrian the same depth as the cell"): the Cambrian's synergies (an organ inside with a part outside), the
 * giant at the end of each middle sea (kill it for a reward, or live through it), three new trade-off events, and the cell's HUD on a phone.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { graft, boutCard, SEA_EVENTS, SEA_EVENT_KEYS } from '../src/routeev';
import { seedRun } from '../src/seed';
import { newRun, opened } from '../src/run';
import { BOUT, newGenome, Sim } from '../src/sim';
import { SEA_SYNERGIES, SEA_SYN_K, seaSyns } from '../src/families';

const sea = (t = 2) => { seedRun('SEA168'); const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(1, opened([]))); s.toSea(t); s.npcs = []; return s; };

test('each of the five synergies forms from its organ and one of its parts, and not from either alone', () => {
  assert.equal(SEA_SYNERGIES.length, 5);
  for (const y of SEA_SYNERGIES) { assert.ok(seaSyns([y.org, y.part[0]]).has(y.key), y.key); assert.ok(!seaSyns([y.org]).has(y.key)); assert.ok(!seaSyns(y.part).has(y.key)); }
});

test('a synergy worn changes play: the ambush engine bites harder, and it is told once in the run', () => {
  const s = sea(), bite0 = s.me.st.bite; assert.ok(graft(s, 'muscle')); const bite1 = s.me.st.bite; assert.ok(graft(s, 'mandible'));
  assert.ok(s.me.st.syns?.has('ambush')); assert.ok(Math.abs(s.me.st.bite / bite1 - SEA_SYN_K.ambush) < 0.01 || s.me.st.bite > bite0 * SEA_SYN_K.ambush * 0.99, 'a quarter harder');
  s.evs = []; for (let i = 0; i < 5; i++) s.step(1 / 60, { dx: 0, dy: 0, dash: false } as never);
  assert.equal(s.evs.filter((e) => e.k === 'syn').length, 1);
  for (let i = 0; i < 5; i++) s.step(1 / 60, { dx: 0, dy: 0, dash: false } as never); assert.equal(s.evs.filter((e) => e.k === 'syn').length, 1, 'told once');
});

test('the living fortress adds three health', () => {
  const s = sea(); assert.ok(graft(s, 'heart')); const hp = s.me.st.hp; assert.ok(graft(s, 'plate')); assert.ok(s.me.st.syns?.has('fortress')); assert.ok(s.me.st.hp >= hp + SEA_SYN_K.fortress - 1);
});

test('a grown middle sea brings its giant and does not let you go until it is dead or has given up', () => {
  const s = sea(2); s.shedAt = s.tier; s.growth = s.need; s.checkGrow();
  assert.ok(s.bout && !s.bout.end, 'the giant comes'); assert.ok(!s.fork, 'no way on yet'); assert.ok(s.evs.some((e) => e.k === 'bout' && e.on === 'come'));
  const n = s.npcs.find((q) => q.id === s.bout!.id)!; assert.ok(n.apex);
  n.hp = 0.01; s.harm(n, 5, true, 0); s.boutStep(1 / 60); assert.equal(s.bout!.end, 'won'); s.bout!.at = -99; s.boutStep(1 / 60); assert.ok(!s.fork, 'not before the reward is chosen');
  const a = boutCard(s, n.b.id, s.T.title); assert.equal(a.picks.length, 3); a.picks[2].do(s); s.boutStep(1 / 60); assert.ok(s.fork || s.tier === 3, 'then the way on opens');
});

test('lived through for BOUT.hold seconds, the giant gives up and the way on opens with nothing taken', () => {
  const s = sea(3); s.shedAt = s.tier; s.growth = s.need; s.checkGrow(); assert.ok(s.bout); { const n = s.npcs.find((q) => q.id === s.bout!.id)!; s.me.x = n.x + 300; s.me.y = n.y; /* round 169: the clock runs only near it */ } s.bout!.t = BOUT.hold - 0.01; s.boutStep(0.05);
  assert.equal(s.bout!.end, 'fled'); assert.ok(s.evs.some((e) => e.k === 'bout' && e.on === 'fled')); s.time += BOUT.after + 0.1; s.boutStep(1 / 60); assert.ok(s.fork || s.tier === 4);
});

test('the first sea keeps its own wait for its giant, with no end-of-sea fight', () => {
  const s = sea(0); s.shedAt = s.tier; s.growth = s.need; s.checkGrow(); assert.equal(s.bout, null);
});

test('three new events at sea, each with its painting, its science and a price on every pick', () => {
  for (const k of ['redtide', 'burrow', 'vent']) { const e = SEA_EVENTS[k]; assert.ok(e && SEA_EVENT_KEYS.includes(k), k); assert.ok(fs.existsSync(`public/art/${e.art}.webp`), e.art); assert.ok(e.science.length > 40);
    for (const p of e.picks(sea())) assert.ok(p.gain && p.cost, `${k}: ${p.label}`); }
  const s = sea(), d = s.dna; SEA_EVENTS.redtide.picks(s)[0].do(s); assert.equal(s.dna, d + 90);
});

test('the main game tells a synergy and the giant, lists synergies in the Codex, and draws them (draw.ts synFx)', () => {
  const m = fs.readFileSync('src/main.ts', 'utf8'), d = fs.readFileSync('src/draw.ts', 'utf8');
  assert.match(m, /case 'syn': \{ const y = SEA_SYNERGIES/); assert.match(m, /case 'bout': if \(e\.on === 'come'\)/); assert.ok(m.includes('Synergies: the animals'));
  for (const y of SEA_SYNERGIES) assert.ok(d.includes(`Y.has('${y.key}')`), y.key);
});

test('a phone: the cell\'s camera comes in on a short screen, the top strip is backed and the division dots move off the genes panel', () => {
  const d = fs.readFileSync('src/deepdraw.ts', 'utf8');
  assert.match(d, /shortK = cl\(560 \/ ch, 1, 1\.4\)/); assert.match(d, /Keep the top strip clear/); assert.match(d, /const nar = W \/ u < 1300/);
});
