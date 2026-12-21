/** Round 36 (the critic: "my animal is the same small blue-striped oval ... my choices never change what I look like"): each sea leaves its mark. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { genomeCost, newGenome, oval, Sim } from '../src/sim';

const at = (tier: number, life: Partial<Sim['lifeIn']>) => { const s = new Sim(newGenome('radio'), 'normal'); s.tier = tier; s.me.g = oval(s.me.g, tier); Object.assign(s.lifeIn, { bit: 0, floor: 0, open: 0, plant: 0, meat: 0 }, life); return s; };

test('a sea lived on the floor gives walking legs; open water gives lobes; plankton gives fronds; many bites give armour', () => {
  let s = at(1, { floor: 90, open: 20, meat: 40 }); s.evolve(); assert.equal(s.me.g.sides, 'leg'); assert.match(s.mark!.why, /floor/);
  s = at(1, { floor: 10, open: 90, meat: 40 }); s.evolve(); assert.equal(s.me.g.sides, 'lobe');
  s = at(1, { floor: 10, open: 90, plant: 50, meat: 5 }); s.evolve(); assert.equal(s.me.g.sides, 'frond');
  s = at(2, { bit: 12, open: 90, meat: 40 }); s.evolve(); assert.equal(s.me.g.cover, 'armor'); assert.match(s.mark!.why, /bitten 12 times/);
  s = at(1, { bit: 12, open: 90, meat: 40 }); s.evolve(); assert.equal(s.me.g.cover, 'scales', 'armour is not open yet in sea 2');
});
test('the mark is free and sells for nothing, the colour drifts, and the body before it is kept for the crossing', () => {
  const s = at(1, { floor: 90 }), cost = genomeCost(s.me.g), hue = s.me.g.hue; s.evolve();
  assert.equal(genomeCost(s.me.g), cost, 'a gift costs nothing'); assert.notEqual(s.me.g.hue, hue); assert.ok(s.me.g.hue >= -180 && s.me.g.hue <= 180);
  const sold = { ...s.me.g, sides: undefined }; assert.equal(genomeCost(sold), cost, 'and taking it off gives nothing back');
  const other = { ...s.me.g, sides: 'lobe' }; assert.ok(genomeCost(other) > cost, 'a different build is paid for');
  assert.equal(s.mark!.before.sides, undefined);
});
test('when every layer is taken, the sea leaves only its colour', () => {
  const s = at(3, { bit: 20, floor: 90 }); Object.assign(s.me.g, { cover: 'armor', shell: 'dome', sides: 'lobe' }); s.evolve();
  assert.equal(s.me.g.sides, 'lobe'); assert.equal(s.mark!.what, 'a new colour');
});
test('round 37: the colour follows the life, far enough to see, the same way each sea', () => {
  const turned = (life: Partial<Sim['lifeIn']>) => { const s = at(1, life), h0 = s.me.g.hue; s.me.g.sides = 'leg'; s.me.g.shell = 'dome'; s.evolve(); Object.assign(s.lifeIn, life); s.evolve(); return ((s.me.g.hue - h0 + 540) % 360) - 180; };
  const floor = turned({ floor: 90, open: 10, meat: 40 }), open = turned({ floor: 5, open: 90, meat: 40 });
  assert.ok(floor >= 90 && floor <= 110, 'two floor seas turn the colour 90 to 110 degrees one way: ' + floor);
  assert.ok(open <= -90 && open >= -110, 'two open-water seas turn it as far the other way: ' + open);
  const s = at(1, { floor: 5, open: 90, meat: 40 }); s.me.g.sides = 'leg'; s.me.g.shell = 'dome'; s.evolve(); assert.equal(s.mark!.what, 'a new colour'); assert.match(s.mark!.why, /open water/);
});
test('round 37: a sea\'s gift is a rough first version, weaker than the same build made in the editor (fair runs went from 35 to 46 wins of 64 with gifts at full strength)', async () => {
  const { guardAt, buildStats, GIFT } = await import('../src/bodies');
  assert.ok(GIFT > 0 && GIFT < 0.5);
  assert.equal(guardAt({ shell: 'dome' }, 0.5), 0.5); assert.ok(Math.abs(guardAt({ shell: 'dome', gift: ['shell:dome'] }, 0.5) - 0.5 * GIFT) < 1e-9);
  assert.equal(buildStats({ cover: 'armor', gift: ['cover:armor'] })[0].hp, 4 * GIFT);
  const s = at(2, { bit: 12, open: 90, meat: 40 }); s.evolve(); assert.match(s.mark!.what, /^the first rough jointed armor and a new colour$/);
});
