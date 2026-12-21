/** The four ages: an animal gives only the parts its age has, and each new age has new parts to find in every sea it opens with. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BEAST, PARTS, SITES } from '../src/data';
import { ageOf, AGES, newIn, PART_AGE } from '../src/ages';
import { newGenome, Sim } from '../src/sim';

const roster = (t: any) => [...new Set<string>([...t.small, ...t.peers, ...t.hunters, t.apex, ...t.fixed])];
test('every part has an age and says where the date comes from, or that it is a guess or an invention', () => {
  for (const p of PARTS) { const [a, note] = PART_AGE[p.key]; assert.ok(a >= 0 && a <= 3, p.key); if (!p.trophy) assert.ok(note.length > 20, p.key + ' has no note'); }
});
test('the seas run through the ages in order, and every age after the first opens with new parts in every sea you can choose', () => {
  let last = 0; SITES.forEach((ss, tier) => { const a = Math.max(...ss.map(ageOf)); assert.ok(a >= last, 'tier ' + tier + ' goes back in time'); for (const t of ss) assert.equal(ageOf(t), a, t.key + ' is in another age than the other seas of its step'); last = a; });
  for (const a of [1, 2, 3] as const) { const first = SITES.find((ss) => ageOf(ss[0]) === a)!; for (const t of first) { const here = newIn(a).filter((p) => roster(t).some((i) => BEAST[i]?.parts.includes(p))); assert.ok(here.length >= 4, AGES[a].title + ' at ' + t.key + ': only ' + here.join(' ')); } }
});
test('every part of every age can be found in some sea of that age or later', () => {
  for (const p of PARTS) { if (p.trophy || p.key === 'flagellum') continue; const a = PART_AGE[p.key][0]; assert.ok(SITES.some((ss) => ss.some((t) => ageOf(t) >= a && roster(t).some((i) => BEAST[i]?.parts.includes(p.key)))), p.key + ' can never be found'); }
});
test('in the Ediacaran garden nothing drops a part from a later age, however much is killed', () => {
  const s = new Sim(newGenome('moll'), 'normal'); s.tier = 0; s.sites[0] = 0; s.npcs = []; s.populate(true);
  for (let i = 0; i < 40; i++) { const n = s.npcs.find((q) => q.hp > 0 && q.b.life !== 'fixed'); if (!n) break; n.x = s.me.x + 40; n.y = s.me.y; s.harm(n, 999, true, 0); s.step(1 / 60, { dx: 0, dy: 0, dash: false, shock: false }); s.moult(); s.event('carcass'); }
  const drops = s.food.filter((f) => f.kind === 'part').map((f) => f.part!); assert.ok(drops.length > 0, 'nothing dropped at all');
  for (const p of drops) assert.equal(PART_AGE[p][0], 0, p + ' dropped in the garden');
});
