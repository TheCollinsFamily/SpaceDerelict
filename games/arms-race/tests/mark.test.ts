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
  assert.equal(s.me.g.sides, 'lobe'); assert.match(s.mark!.what, /^a [a-z -]+ colour$/);
});
test('round 38: the colour is camouflage: toward the water for an open-water life, toward the floor for a floor life, and told as who lived', async () => {
  const { seenHue } = await import('../src/select'); const arc = (a: number, b: number) => Math.abs(((b - a + 540) % 360) - 180);
  // Sea 2's first site is the Mud: its water is blue (184), its floor sandy (43). The radiodont starts red (14).
  let s = at(1, { floor: 5, open: 90, meat: 40 }); Object.assign(s.me.g, { sides: 'leg', shell: 'dome', cover: 'rings' }); const d0 = arc(seenHue(s.me.g), 184);
  for (let i = 0; i < 6; i++) { Object.assign(s.lifeIn, { bit: 0, floor: 5, open: 90, plant: 0, meat: 40 }); s.evolve(); }
  assert.ok(arc(seenHue(s.me.g), 184) < 12, 'six open-water seas with no bites bring it from red to the colour of the water: ' + seenHue(s.me.g) + ' from ' + d0);
  assert.match(s.marks[0].lines.join(' '), /lived/); assert.match(s.marks[0].changes[0].why, /^hid in blue water$/); assert.match(s.marks[0].changes[0].short, /^now [a-z ]+$/);
  const last = s.marks.at(-1)!; assert.ok(/already matched/.test(last.lines.join(' ')) || arc(seenHue(s.me.g), 184) < 12);
  s = at(1, { floor: 90, open: 5, meat: 40 }); Object.assign(s.me.g, { sides: 'leg', shell: 'dome', cover: 'rings' }); const f0 = arc(seenHue(s.me.g), 43); s.evolve();
  assert.ok(arc(seenHue(s.me.g), 43) < f0, 'a floor life moves it toward the sandy floor'); assert.match(s.mark!.lines.join(' '), /sandy brown floor/);
  // More bites, a bigger step: hunters found the ones that stood out.
  const step = (bit: number) => { const q = at(3, { floor: 5, open: 90, meat: 40, bit }); Object.assign(q.me.g, { sides: 'leg', shell: 'dome', cover: 'rings' }); const h = q.me.g.hue; q.evolve(); return arc(h, q.me.g.hue); };
  assert.ok(step(10) > step(0), 'bitten often, the colour moves faster');
  // Kept through a save, for the row of ancestors.
  const { Sim: S2 } = await import('../src/sim'); const back = S2.load(s.save()); assert.equal(back.marks.length, 1); assert.equal(back.marks[0].changes.length, s.marks[0].changes.length);
});
test('round 37: a sea\'s gift is a rough first version, weaker than the same build made in the editor (fair runs went from 35 to 46 wins of 64 with gifts at full strength)', async () => {
  const { guardAt, buildStats, GIFT } = await import('../src/bodies');
  assert.ok(GIFT > 0 && GIFT < 0.5);
  assert.equal(guardAt({ shell: 'dome' }, 0.5), 0.5); assert.ok(Math.abs(guardAt({ shell: 'dome', gift: ['shell:dome'] }, 0.5) - 0.5 * GIFT) < 1e-9);
  assert.equal(buildStats({ cover: 'armor', gift: ['cover:armor'] })[0].hp, 4 * GIFT);
  const s = at(2, { bit: 12, open: 90, meat: 40 }); s.evolve(); assert.match(s.mark!.what, /^the first rough jointed armor( and a [a-z -]+ colour)?$/); assert.match(s.mark!.lines[0], /^Hunters bit you 12 times\. Your young with tougher bodies lived more often/);
});
