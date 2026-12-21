/** Your animal shows what it feels, and showing it changes nothing in the rules. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ease, feel, lean, wounds } from '../src/life';
import { newGenome, oval, Sim } from '../src/sim';

function sea(plan = 'radio') { const s = new Sim(newGenome(plan), 'normal'); s.tier = 5; s.me = s.body(oval(s.me.g, 5), 0, 0, s.size()); s.npcs = []; s.food = []; return s; }
const hunter = (s: Sim, state: any, x = 250) => { const n = s.spawn('anomalocaris', x, 0); n.len = 220; n.state = state; s.lay(n); return n; };
test('a hunter after you raises the spines, a spent or harmless one does not', () => {
  const f = (state: string, len = 220) => { const s = sea(), n = hunter(s, state); n.len = len; return feel(s, s.me).fear; };
  assert.equal(f('coil'), 1); assert.ok(f('hunt') > 0.5); assert.equal(f('tired'), 0); assert.equal(f('calm', 40), 0); assert.equal(feel(sea(), sea().me).fear, 0);
});
test('it looks at the danger before the food', () => {
  const s = sea(); s.addFood('meat', 120, 0); assert.ok(Math.abs(feel(s, s.me).look) < 0.2); const n = hunter(s, 'coil', -260); n.spine[1].x = -200; n.spine[1].y = 0; assert.ok(Math.abs(feel(s, s.me).look) > 2.8);
});
test('the mouth opens for what it can eat, in front of it, and not for anything else', () => {
  const g = (plan: string, kind: any, x: number, bad = false) => { const s = sea(plan); s.addFood(kind, x, 0); s.food[0].bad = bad; return feel(s, s.me).gape; };
  assert.ok(g('radio', 'meat', 60) > 0.3); assert.equal(g('radio', 'meat', -160), 0); assert.equal(g('radio', 'meat', 320), 0); assert.equal(g('moll', 'meat', 60), 0); assert.ok(g('moll', 'algae', 60) > 0.3); assert.equal(g('moll', 'algae', 60, true), 0);
});
test('the young watch you when there is nothing better to look at', () => { const s = sea(), b = s.body(s.me.g, 0, 300, 60); b.a = 0; assert.ok(Math.abs(feel(s, b).look + Math.PI / 2) < 0.4); });
test('a stalk leans forward or back, the same on back and belly, and whichever way the body faces', () => {
  assert.ok(lean(0, 0, 1, -1) > 0.5); assert.ok(lean(Math.PI, 0, 1, -1) < -0.5); assert.ok(lean(Math.PI, Math.PI, -1, 1) > 0.5); assert.ok(lean(Math.PI / 2, 0, 1, 0) > 0.5); assert.ok(lean(Math.PI / 2, Math.PI, -1, 0) > 0.5, 'down is down for a body that faces left');
});
test('feelings come and go smoothly, the short way round', () => {
  const l = { look: 3, gape: 0, fear: 0, dash: 0 }; ease(l, { look: -3, gape: 1, fear: 1, dash: 1 }, 1 / 60); assert.ok(l.look > 3 && l.look < 3.3); assert.ok(l.fear > 0.1 && l.fear < 0.3);
  for (let i = 0; i < 120; i++) ease(l, { look: -3, gape: 1, fear: 1, dash: 0 }, 1 / 60); assert.ok(l.gape > 0.99 && l.dash < 0.01);
});
test('wounds show in step with health, and none when whole', () => { const s = sea(), b = s.me; assert.equal(wounds(b), 0); let last = 0; for (let k = 10; k >= 0; k--) { b.hp = b.st.hp * k / 10; const w = wounds(b); assert.ok(w >= last && w <= 8); last = w; } assert.equal(last, 8); });
test('the rules never read what it feels', () => { assert.ok(!fs.readFileSync('src/sim.ts', 'utf8').includes("./life")); });
