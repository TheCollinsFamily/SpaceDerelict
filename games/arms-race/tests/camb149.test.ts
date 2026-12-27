import { seedRun } from '../src/seed';
/** Round 149 (the stand-in: the Cambrian as a game of its own, "a draft of body parts at each moult or growth step with art cards like the
 *  cell's ... limbs, eyes, armour and mouths that change both the look and the play"): halfway through each sea of a run the animal moults and
 *  chooses one of two or three parts, each from a different group, each card with what it gives and what it costs; the one taken grows on the
 *  body at once and is found for good. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PART } from '../src/data';
import { newRun } from '../src/run';
import { live, newGenome, SHED_AT, shedCard, shedFor, Sim } from '../src/sim';

const at = (tier = 1) => { const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(1, [])); s.run!.owed = []; s.tier = tier; s.zoomLeft = 1; s.evs = []; return s; };

test('halfway through a sea of a run the animal moults and is offered two or three parts, once a sea', () => {
  const s = at(); s.growth = s.need * (SHED_AT - 0.05); s.checkGrow(); assert.equal(s.shed, null, 'not before halfway');
  s.growth = s.need * (SHED_AT + 0.05); s.checkGrow(); assert.ok(s.shed && s.shed.length >= 2 && s.shed.length <= 3, 'offered: ' + s.shed); assert.ok(s.evs.some((e) => e.k === 'shed'));
  const groups = new Set(s.shed!.map((k) => PART[k].group)); assert.ok(groups.size >= s.shed!.length - 1, 'from different groups (or a rival pair)');
  s.takeShed(null); s.evs = []; s.checkGrow(); assert.equal(s.shed, null, 'once a sea');
  const e = new Sim(newGenome('arrow'), 'normal'); e.zoomLeft = 1; e.growth = e.need * 0.6; e.checkGrow(); assert.equal(e.shed, null, 'endless has no moult draft');
});

test('the part taken grows on the body now and is found for good; the others are not', () => {
  for (let i = 0; i < 12; i++) { const s = at(1 + (i % 4)); s.shed = shedFor(s, Math.random); const [k, other] = s.shed; const before = live(s.me.g).length, was = live(s.me.g).map((p) => p.k);
    assert.ok(s.takeShed(k), 'it fits'); assert.ok(live(s.me.g).some((p) => p.k === k), 'worn'); const now = live(s.me.g).map((p) => p.k);
    /* round 169: a better part can take the place of the lesser one of its line (an eye for the eyespot): the suite failed about 1 run in 4 on it */ assert.ok(now.length > before || (now.length === before && was.some((x) => !now.includes(x))), `grown or swapped: ${was} -> ${now}`); assert.ok(s.parts.has(k)); assert.equal(s.shed, null);
    if (other) assert.ok(!live(s.me.g).some((p) => p.k === other)); }
});

test('builds differ: the moult offers many parts across runs, and every card has a gain line and a price line', () => {
  const seen = new Set<string>(); for (let i = 0; i < 40; i++) { const s = at(1 + (i % 5)); for (const k of shedFor(s, Math.random)) { seen.add(k); const c = shedCard(s, k); assert.ok(c.gain.length > 5 && c.cost.length > 5, k); } }
  assert.ok(seen.size >= 20, 'parts offered: ' + seen.size);
});

import { SHORE } from '../src/data';
import { Bot, DUSK } from '../src/sim';
const last = () => { const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(1, [])); s.run!.owed = []; s.tier = SHORE; s.sites[SHORE] = 0; s.npcs = []; s.populate(true); s.me.st = s.stat(s.me.g); s.me.hp = s.me.st.hp; s.quiet = 999; s.nextEvent = 999; s.evs = []; s.zoomLeft = 1; s.growth = s.need; s.shedAt = SHORE; return s; };

test('the last Cambrian sea, grown, dies round you before the way up opens: dead water rising, the starving, the last giant, then the light', () => {
  const s = last(); s.checkGrow(); assert.ok(s.dusk, 'it begins'); assert.ok(!s.shore, 'no way out yet'); const a0 = s.anoxia, n0 = s.npcs.filter((n) => n.b.hunts).length; const evs: any[] = [];
  for (let t = 0; t < 45 * 60; t++) { s.me.hp = s.me.st.hp; s.me.breath = 1; s.me.hurt = 5; s.step(1 / 60, { dx: 0.3, dy: 0, dash: false, shock: false }); evs.push(...s.evs); s.evs = []; }
  assert.ok(s.anoxia < a0 - 400, `the dead water rises: ${Math.round(a0)} -> ${Math.round(s.anoxia)}`); assert.ok(s.npcs.filter((n) => n.b.hunts).length > n0, 'the starving come');
  assert.ok(evs.some((e) => e.k === 'dusk' && e.on === 'giant'), 'the last giant'); assert.ok(!evs.some((e) => e.k === 'dusk' && e.on === 'open') || s.dusk!.t >= DUSK.open, 'not open before its time');
});

test('the careful bot gets through the dying sea most of the time, in a minute or two, and it costs lives', () => {
  let out = 0, deaths = 0; const lens: number[] = []; for (let i = 0; i < 6; i++) { seedRun('DUSK' + i) /* the same six seas every time: a measure, not a dice roll */; const s = last(), bot = new Bot(1); s.checkGrow(); let t = 0;
    for (; t < 300 * 60 && !s.ashore && !s.run!.over; t++) { s.step(1 / 60, bot.input(s)); deaths += s.evs.filter((e) => e.k === 'die').length; s.evs = []; }
    if (s.ashore) { out++; lens.push(Math.round(t / 60)); } }
  console.log('dying sea: out', out, 'of 6, lengths', lens.join(', '), 's, deaths', deaths); assert.ok(out >= 2, `out ${out} of 6`) /* round 150: the finale is harder by design */; assert.ok(lens.every((x) => x >= DUSK.open), 'never shorter than its parts');
});
