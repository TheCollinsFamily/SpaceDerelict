/** A hunter's strike can be read, dodged and paid back; and the outlines of a body. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGenome, oval, Sim, skin, stats } from '../src/sim';
import { SHAPES } from '../src/shapes';
import { newRun } from '../src/run';

const still = { dx: 0, dy: 0, dash: false, shock: false };
function meet(plan = 'radio', run = false, level = 1) { const s = new Sim(newGenome(plan), 'normal', 0, run ? newRun(level, []) : null); if (s.run) { s.run.draft = null; s.run.owed = []; } s.tier = 5; s.me = s.body(oval(s.me.g, 5), 0, 0, 120); s.npcs = []; s.food = []; s.nextEvent = 999; const n = s.spawn('anomalocaris', 330, 0); n.len = 200; n.hp = n.max = 30; n.a = Math.PI; s.lay(n); n.state = 'hunt'; n.seen = 5; return { s, n }; }
const alone = (s: Sim, n: object) => { s.npcs = s.npcs.filter((x) => x === n); s.spawnT = 9; };

test('every strike of an ordinary hunter is announced, and standing still is punished', () => {
  for (const run of [false, true]) {
    const { s, n } = meet('radio', run); let was = n.state, wind = 0, struck = false, hurt = 0; for (let i = 0; i < 60 * 6 && !hurt; i++) { alone(s, n); s.step(1 / 60, still); if (n.state === 'coil') wind += 1 / 60; if (n.state === 'lunge' && was !== 'lunge') { struck = true; assert.equal(was, 'coil', 'it struck from ' + was); } was = n.state; for (const e of s.evs) if (e.k === 'hurt') hurt = e.n; s.evs = []; }
    assert.ok(struck && wind > 0.4, 'warning of ' + wind); assert.ok(hurt > 2.5, 'a strike that lands should matter: ' + hurt);
  }
});
test('stepping aside works, gives breath back and leaves the hunter open', () => {
  let missed = 0; for (let k = 0; k < 20; k++) {
    const { s, n } = meet(); let dodge = false, hurt = false; for (let i = 0; i < 60 * 4 && !dodge && !hurt; i++) { alone(s, n); const go = n.state === 'coil' || n.state === 'lunge'; if (go) s.me.breath = Math.min(s.me.breath, 0.5); s.step(1 / 60, go ? { dx: Math.sin(n.a), dy: -Math.cos(n.a), dash: n.state === 'lunge', shock: false } : still); for (const e of s.evs) { if (e.k === 'dodge') dodge = true; if (e.k === 'hurt') hurt = true; } s.evs = []; }
    if (!dodge) continue; missed++; assert.equal(n.state, 'tired'); const hp = n.hp; s.harm(n, 2, true, 0); assert.ok(Math.abs(hp - n.hp - 3.2) < 1e-6, 'a spent hunter should feel it more'); assert.equal(n.state, 'tired', 'a bite should not wake it');
  } assert.ok(missed >= 11, 'a sidestep in time should mostly work: ' + missed + ' of 20');
});
test('a hunter that misses a plant eater lets it go', () => { const { s, n } = meet('moll'); s.me.st = { ...s.me.st, hunts: false }; s.dodged(n); assert.ok(n.peace > 4); });
test('the ladder shortens the warning but never takes it away', () => { const t = [0, 1, 2, 5, 6].map((l) => meet('radio', true, l).s.coil); for (let i = 1; i < t.length; i++) assert.ok(t[i] <= t[i - 1]); assert.ok(t[4] >= 0.3); });
test('every shape but the oval gives something and takes something, and holds its parts', () => {
  for (const o of SHAPES) {
    const g = oval(newGenome('radio'), 5), was = stats(g, 5); g.shape = o.key; const now = stats(g, 5), up = (['speed', 'turn', 'hp', 'bite', 'food', 'dash', 'breathBack'] as const).map((k) => now[k] - was[k]); if (now.hide !== was.hide) up.push(was.hide - now.hide);
    if (o.key === 'oval') assert.ok(up.every((x) => Math.abs(x) < 1e-9)); else { assert.ok(up.some((x) => x > 1e-6), o.name + ' gives nothing'); assert.ok(up.some((x) => x < -1e-6), o.name + ' takes nothing'); }
    for (const side of [-1, 1]) for (let i = 0; i <= 40; i++) { const e = skin(g, i / 40, side); assert.ok(e > 0.005 && e < 0.32, `${o.name} at ${i / 40}: ${e}`); }
  }
});
test('a save from before shapes opens as the oval, and a shape is kept in a save', () => { const s = new Sim(oval(newGenome('arrow'), 0), 'normal'); assert.equal(Sim.load(JSON.parse(JSON.stringify(s.save()))).me.g.shape, undefined); s.me.g.shape = 'dome'; assert.equal(Sim.load(JSON.parse(JSON.stringify(s.save()))).me.g.shape, 'dome'); });
test('an animal hit twice in the instant it dies is killed once', () => { const { s, n } = meet(); s.harm(n, 99, true, 0); s.harm(n, 99, true, 0); assert.equal(s.kills, 1); assert.equal(s.evs.filter((e) => e.k === 'kill').length, 1); });
