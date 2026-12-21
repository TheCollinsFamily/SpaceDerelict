/** Body layers and body plans: priced, described, reachable, worth it and not a free lunch. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LORE } from '../src/lore';
import { BEAST, BEASTS, PART_RATIO, BODIES, TIERS } from '../src/data';
import { BODY_PLANS, BUILDS, buildCost, guardAt, Layer, missing, planOf } from '../src/bodies';
import { Bot, cloneGenome, Genome, genomeCost, newGenome, oval, Sim, skin, stats } from '../src/sim';
import { newRun } from '../src/run';

const base = (): Genome => oval(newGenome('arrow'), 4);
test('every layer has a picture, a price, words and a sea to open in', () => {
  for (const b of BUILDS) { assert.ok(b.cost >= 15 && b.cost <= 60, b.key); assert.ok(b.tier >= 0 && b.tier < TIERS.length - 4, b.key); assert.ok(b.does.length > 20 && b.science.length > 30, b.key); if (b.key === 'branch') continue; if (b.layer === 'cover') assert.ok(BODIES['c' + b.key], b.key); else assert.ok(PART_RATIO[(b.layer === 'shell' ? 'shell_' : 'side_') + b.key], b.key); if (b.layer === 'shell') assert.equal(b.top!.length, 13); }
  for (const l of ['cover', 'shell', 'sides'] as Layer[]) assert.ok(BUILDS.filter((b) => b.layer === l).length >= 5);
});
test('a layer costs its DNA, changes the body, and gives as well as takes or costs more', () => {
  for (const b of BUILDS) { const g = base(), was = JSON.stringify(stats(g, 4)); const c = genomeCost(g); g[b.layer] = b.key; assert.equal(genomeCost(g) - c, b.cost); assert.notEqual(JSON.stringify(stats(g, 4)), was, b.key); const x = Object.entries(b.x), bad = x.some(([k, v]) => k === 'hide' ? v! > 0 : v! < 0); assert.ok(bad || b.layer === 'sides', b.key + ' takes nothing'); }
});
test('every body plan is a real animal, is found from what it needs, and only one fits at a time', () => {
  for (const p of BODY_PLANS) { assert.ok(BEAST[p.beast], p.beast); const g = base(); for (const [l, w] of Object.entries(p.need) as [Layer, string[] | null][]) if (w) g[l] = w[0]; assert.equal(planOf(g)?.key, p.key); assert.deepEqual(missing(g, p), []); const plain = cloneGenome(g), s = stats(g, 4); assert.ok(s.hp > 3 && s.speed > 60, p.key); assert.ok(buildCost(plain) <= 130); }
  assert.equal(planOf(base()), undefined);
});
test('a shell stops bites where it lies and nowhere else, and lifts what sits on it', () => {
  const g = base(); g.shell = 'shield'; assert.ok(guardAt(g, 0.9) > 0.5); assert.equal(guardAt(g, 0.2), 0); const plain = skin(g, 0.45, -1, true); g.shell = 'dome'; assert.ok(skin(g, 0.45, -1) > plain * 1.3); assert.equal(skin(g, 0.45, 1), skin(g, 0.45, 1, true));
  const s = new Sim(newGenome('arrow'), 'normal'); const take = (shell?: string) => { let hits = 0; for (let i = 0; i < 300; i++) { const b = cloneGenome(oval(newGenome('arrow'), 4)); if (shell) b.shell = shell; s.me = s.body(b, 0, 200, 150); s.me.hurt = 0; const p = s.me.spine[0], was = s.me.hp; s.hurt(s.me, 0.1, 'test', p.x, p.y, true); if (s.me.hp < was) hits++; } return hits; };
  const bare = take(), shielded = take('shield'); assert.ok(shielded < bare * 0.6, `${shielded} of ${bare}`);
});
test('scales and long spines hurt what bites them', () => {
  const s = new Sim(newGenome('arrow'), 'normal'); s.tier = 3; const bite = (o: object) => { s.me = s.body({ ...oval(newGenome('arrow'), 3), ...o }, 0, 200, 150); s.me.hurt = 0; const n = s.spawn(s.T.hunters[0], 60, 200); n.hp = n.max = 50; s.hurt(s.me, 1, 'test', 60, 200, true, n); return 50 - n.hp; }; assert.equal(bite({}), 0); assert.ok(bite({ cover: 'scales' }) > 0.5); assert.ok(bite({ sides: 'spike' }) > bite({ cover: 'scales' }));
});
test('builds live through mating, saving and the next sea, and old bodies have none', () => {
  const s = new Sim(newGenome('trilo'), 'normal', 0, newRun(1, [], null)); s.dna = 400; const g = oval(s.me.g, 2); assert.equal(g.cover, undefined); g.cover = 'armor'; g.shell = 'shield'; g.sides = 'leg'; s.tier = 2; s.hatch(g); assert.equal(planOf(s.me.g)?.key, 'trilobite'); assert.ok(s.dna < 400 - 90); assert.equal(oval(s.me.g, 3).shell, 'shield'); for (const k of s.brood) assert.equal(k.g.cover, 'armor');
});
test('bots build bodies too, and several different ones', () => {
  const seen = new Set<string>(); for (let i = 0; i < 60; i++) { const s = new Sim(newGenome('radio'), 'normal'); s.tier = 5; s.dna = 900; const g = new Bot().design(s); assert.ok(genomeCost(g) - genomeCost(s.me.g) <= 900); const p = planOf(g); if (p) seen.add(p.key); } assert.ok(seen.size >= 5, [...seen].join());
});
test('every animal has its longer story, in good words, and none without an animal', () => {
  const said = new Set<string>(); for (const b of BEASTS) { const t = LORE[b.id]; assert.ok(t, b.id + ' has no story'); assert.ok(t.length > 90 && t.length < 480, b.id + ' ' + t.length); assert.ok(!said.has(t), b.id); said.add(t); assert.ok(!/[—–]|\s{2}/.test(t), b.id); }
  for (const id of Object.keys(LORE)) assert.ok(BEAST[id], id + ' is no animal');
});
