/** Round 155 (the stand-in: "make the parts do things you can see in play, so a part reads by what it does as well as its shape. A part that
 *  only sits there is a stat"). Each part's act is an event the screen draws; these hold that the events happen in play, from the game's own
 *  rules, for the parts the stand-in named: guard polyps sting and leave a mark, the sucker holds on, the cell's wall takes a bite and the
 *  green lodgers pay out. (The drawing is checked by eye on notes/round-155/index.html.) */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Deep } from '../src/deep';
import { PLACE_START } from '../src/places';
import { cellMap, graft, wearGene } from '../src/routeev';
import { ARMS } from '../src/arms';
import { seedRun } from '../src/seed';
import { newRun, opened } from '../src/run';
import { newGenome, Sim } from '../src/sim';
import { guards, stepArms, strike } from '../src/war';

const cellRun = () => { const d = new Deep(1); d.branches = true; d.placesOpen = [...PLACE_START]; d.map = cellMap(d); return d; };
const sea = () => { seedRun('ACTS'); const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(1, opened([]))); s.toSea(3); s.npcs = []; return s; };

test('guard polyps sting what touches them: the hunter is marked, and the screen is told where the sting jumped', () => {
  const s = sea(); assert.ok(graft(s, 'guard'), 'the polyps grow'); let stung = false;
  for (let i = 0; i < 240 && !stung; i++) { const g = guards(s)[0], n = s.npcs[0] ?? s.spawn(s.T.hunters[0], g.x, g.y); n.x = g.x; n.y = g.y; n.spine.forEach((p) => { p.x = g.x; p.y = g.y; }); n.state = 'hunt'; n.hp = n.max = 99; s.evs = []; s.time += 1 / 60; stepArms(s, 1 / 60);
    if ((n.stung ?? 0) > s.time) { stung = true; const e = s.evs.find((e) => e.k === 'arm' && e.part === 'guard'); assert.ok(e && e.k === 'arm' && e.to?.length === 1, 'the sting, with where it lands'); } }
  assert.ok(stung, 'a hunter on the polyp is stung within four seconds');
});

test('the sucker holds what it bites, for a moment the screen can show', () => {
  const s = sea(), n = s.spawn(s.T.hunters[0], s.me.x + 30, s.me.y); n.hp = n.max = 99; strike(s, s.me, n, 1, 0, ARMS.leech!, n.x, n.y); assert.ok((n.sucked ?? 0) > s.time + 1, 'held');
  const m = s.spawn(s.T.hunters[0], s.me.x + 30, s.me.y); m.hp = m.max = 99; strike(s, s.me, m, 1, 0, ARMS.spine ?? ARMS.dart!, m.x, m.y); assert.equal(m.sucked, undefined, 'another weapon holds nothing');
});

test('the cell wall is seen taking a bite, and green lodgers pulse as they feed you', () => {
  const d = cellRun(); wearGene(d, 'shell'); d.evs = []; d.me.hurt = 0; d.harm(1, d.me.x + d.me.r, d.me.y, true); assert.ok(d.evs.some((e) => e.k === 'wallhit'), 'the wall ripples');
  const bare = cellRun(); bare.evs = []; bare.me.hurt = 0; bare.harm(1, bare.me.x + bare.me.r, bare.me.y, true); assert.ok(!bare.evs.some((e) => e.k === 'wallhit'), 'no wall, no ripple');
  const g = cellRun(); wearGene(g, 'symb'); g.place = 'mat'; let pays = 0; for (let i = 0; i < 60 * 8; i++) { g.step(1 / 60, { dx: 0, dy: 0, dash: false } as never); pays += g.evs.filter((e) => e.k === 'lodgerpay').length; g.evs = []; if (g.me.hp <= 0 || g.dying > 0) break; }
  assert.ok(pays >= 2, `the lodgers paid out ${pays} times in eight seconds of light`);
});
