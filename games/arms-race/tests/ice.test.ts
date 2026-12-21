/** The ice at the end of the Ordovician: it comes in waves you are not meant to live through, a crack opens after each, leaving by it wins, and staying brings a harder wave. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LAST } from '../src/data';
import { ICE_BOONS, newRun } from '../src/run';
import { Bot, newGenome, Sim, TOP } from '../src/sim';

const at = () => { const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(1, [])); s.run!.owed = []; s.tier = LAST; s.sites[LAST] = 0; s.npcs = []; s.populate(true); s.me.st = s.stat(s.me.g); s.me.hp = s.me.st.hp; s.quiet = 999; s.nextEvent = 999; s.evs = []; s.growth = s.need; s.checkGrow(); return s; };
const run = (s: Sim, secs: number, how: (s: Sim) => { dx: number; dy: number }, every?: (s: Sim) => void) => { const evs: any[] = []; for (let t = 0; t < secs * 60 && !s.done; t++) { every?.(s); s.step(1 / 60, { ...how(s), dash: false, shock: false }); evs.push(...s.evs); s.evs = []; } return evs; };
const hold = (s: Sim) => { s.me.hp = s.me.st.hp; s.me.breath = 1; s.me.hurt = 5; };

test('the last sea grown, the ice comes instead of the way out, and presses in from both sides', () => {
  const s = at(); const lid0 = s.lid, h0 = s.npcs.filter((n) => n.b.hunts).length, starve = s.starving.bind(s); let came = 0; s.starving = () => { came++; starve(); }; const evs = run(s, 30, () => ({ dx: 0.3, dy: 0 }), hold);
  assert.ok(evs.some((e) => e.k === 'ice' && e.on === 'wave' && e.n === 1)); assert.ok(!evs.some((e) => e.k === 'shore')); assert.ok(!s.shore);
  assert.ok(s.lid > TOP + 200 && s.lid > lid0, 'ice ' + s.lid); assert.ok(s.anoxia < 2000 + 400, 'dead water ' + s.anoxia); /* counted as they come: some are eaten or swim off before the end, so the count at the end alone failed 5 in 300 (net gain 1 or 2 of 5) */ assert.ok(came >= 4 && s.npcs.filter((n) => n.b.hunts).length > h0, 'starving hunters ' + came);
});
test('after a wave a crack opens: swimming up through it wins, and the waves count for every run', () => {
  const s = at(); let evs = run(s, 47, () => ({ dx: 0.3, dy: 0 }), hold); assert.ok(evs.some((e) => e.k === 'ice' && e.on === 'calm' && e.n === 1)); assert.ok(s.shore); assert.equal(s.run!.ice, 1);
  evs = run(s, 29, (q) => ({ dx: 0, dy: -1 }), hold); const end = evs.find((e) => e.k === 'end'); assert.ok(end && end.last, 'left by the crack'); assert.equal(s.run!.over, 'won');
});
test('staying brings a harder wave, with a terror in it', () => {
  const s = at(); run(s, 48, () => ({ dx: 0.3, dy: 0 }), hold); const evs = run(s, 40, () => ({ dx: 0.3, dy: 0 }), (q) => { hold(q); if (q.me.y < TOP + 500) q.me.y = TOP + 700; });
  assert.ok(evs.some((e) => e.k === 'ice' && e.on === 'wave' && e.n === 2)); assert.ok(evs.some((e) => e.k === 'terror' && e.on === 'come'), 'a terror in wave 2'); assert.ok(!s.shore);
});
test('the ice is meant to kill: left alone, a careful bot rarely lives through three waves', () => {
  let lost = 0; for (let i = 0; i < 4; i++) { const s = at(), bot = new Bot(1), eggs = s.run!.eggs; let deaths = 0; for (let t = 0; t < 200 * 60 && !s.run!.over && (s.run!.ice ?? 0) < 3; t++) { s.step(1 / 60, bot.input(s)); deaths += s.evs.filter((e) => e.k === 'die').length; s.evs = []; if (s.shore && s.ice?.calm) { s.shore = false; s.ice.t = 99; } } lost += deaths; console.log('waves', s.run!.ice ?? 0, 'deaths', deaths, 'eggs', eggs, '->', s.run!.eggs, s.run!.over); }
  assert.ok(lost >= 4, 'three waves cost only ' + lost + ' lives in 4 runs');
});
test('the boons of the ice are named and climb', () => { assert.deepEqual(ICE_BOONS.map((b) => b.n), [1, 2, 3, 5]); for (const b of ICE_BOONS) assert.ok(b.does.length > 20); });
