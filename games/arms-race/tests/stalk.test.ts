/** Stalking: animals see ahead and poorly behind, slow water gives little away, and a bite that comes as a surprise counts for more. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGenome, oval, Sim } from '../src/sim';

const still = { dx: 0, dy: 0, dash: false, shock: false };
/** You at 0, an animal at `at` in front of you, facing away (0) or toward you (PI). */
function near(at: number, facing: number, o: { speed?: number; id?: string; plan?: string; len?: number } = {}) {
  const s = new Sim(newGenome(o.plan ?? 'radio'), 'normal'); s.tier = 5; s.growth = 0; s.me = s.body(oval(s.me.g, 5), 0, 0, s.size()); s.npcs = []; s.food = []; s.nextEvent = s.moultT = s.spawnT = s.foodT = 999;
  const n = s.spawn(o.id ?? 'waptia', at, 0); n.len = o.len ?? 60; n.a = facing; n.roll = n.d = facing ? -1 : 1; n.t = 9; n.tx = n.x + Math.cos(facing) * 900; n.ty = n.y; n.lead = undefined; n.kin = undefined; s.lay(n); n.mx = n.x; n.my = n.y; s.me.vx = (o.speed ?? 1) * s.me.st.speed; return { s, n };
}
test('you can come much nearer from behind, and nearer still if you are slow', () => {
  const w = (f: number, speed: number) => { const { s, n } = near(200, f, { speed }); return s.wary(n); };
  assert.ok(w(Math.PI, 1) > 200, 'from the front, as before: ' + w(Math.PI, 1)); assert.ok(w(0, 1) < w(Math.PI, 1) * 0.55); assert.ok(w(0, 0.4) < w(0, 1)); assert.ok(w(Math.PI, 0.3) < w(Math.PI, 1));
});
test('a dash gives you away to all that can see it, and one that looks elsewhere needs a moment', () => {
  const go = (f: number) => { const { s, n } = near(170, f); s.me.dashT = 0.4; s.step(1 / 60, { ...still, dx: 1 }); return { s, n }; };
  assert.equal(go(Math.PI).n.state, 'flee'); const { s, n } = go(0); assert.equal(n.state, 'calm'); s.me.dashT = 0.6; for (let i = 0; i < 45; i++) { s.me.x = n.x - 170; s.me.dashT = 0.3; s.step(1 / 60, { ...still, dx: 1 }); } assert.equal(n.state, 'flee', 'it does understand in the end');
});
test('the first bite on one that has not seen you hits twice as hard, once, and says so', () => {
  const hit = (calm: boolean) => { const { s, n } = near(60, 0); n.hp = n.max = 500; if (!calm) { n.state = 'flee'; n.t = 9; } let first = 0, notes = 0; for (let i = 0; i < 90; i++) { n.x = n.mx = s.me.x + 45; n.y = n.my = s.me.y; s.lay(n); s.step(1 / 60, still); for (const e of s.evs) { if (e.k === 'bite' && e.by === 'you' && !first) first = e.n; if (e.k === 'note' && e.t === 'caught unawares') notes++; } s.evs = []; } return { first, notes }; };
  const a = hit(true), b = hit(false); assert.ok(a.first > 0 && b.first > 0, 'no bite landed'); assert.ok(Math.abs(a.first / b.first - 2) < 0.2, 'ratio ' + a.first / b.first); assert.equal(a.notes, 1); assert.equal(b.notes, 0);
});
test('a clean kill leaves more meat', () => {
  const meat = (clean: boolean) => { const { s, n } = near(200, 0); if (clean) n.clean = s.time + 1; s.harm(n, 99, true, 0); return s.food.filter((f) => f.kind === 'meat').length; }; assert.ok(meat(true) >= meat(false) + 2);
});
test('plant eaters frighten nobody, and things without eyes for you are never caught unawares', () => {
  const { s, n } = near(100, 0, { plan: 'moll' }); assert.equal(s.wary(n), 0); const g = s.spawn('anomalocaris', 400, 0, true); assert.ok(!s.unaware(g), 'a giant');
});
test('a hunter notices you later from behind, but still notices you in front', () => {
  const sees = (f: number) => { const { s, n } = near(380, f, { id: 'anomalocaris', len: 190, speed: 0.3 }); s.step(1 / 60, still); return n.state !== 'calm'; }; assert.ok(sees(Math.PI)); assert.ok(!sees(0));
});
