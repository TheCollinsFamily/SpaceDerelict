/** The rules. The long bot runs are in their own files, so they run side by side. Run: npm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { BEAST, BEASTS, NEED, PARTS, PartKey, PlanKey, PLANS, RATIO, TIERS } from '../src/data';
import { Bot, Sim, Difficulty, newGenome, stats, cloneGenome, Input } from '../src/sim';

import { play, show } from './bots';

test('every animal, part and roster is real data', () => {
  for (const t of TIERS) for (const id of [...t.small, ...t.peers, ...t.hunters, t.apex, ...t.fixed]) { assert.ok(BEAST[id], id); assert.ok(RATIO[id] > 0, 'ratio ' + id); }
  for (const p of PARTS) assert.ok(BEASTS.some((b) => b.parts.includes(p.key)), p.key + ' is carried by nobody');
  for (const t of TIERS) { assert.ok(BEAST[t.apex].hunts, t.apex + ' hunts'); for (const h of t.hunters) assert.ok(BEAST[h].hunts, h + ' is listed as a hunter'); for (const o of [...t.small, ...t.peers]) assert.ok(!BEAST[o].hunts || o === 'conodont' || o === 'stanleycaris', o + ' hunts but is listed as prey'); }
  const art = (n: string) => assert.ok(existsSync('public/art/' + n + '.webp'), 'no picture ' + n);
  for (const t of TIERS) { art('bg_' + t.bg); t.props.forEach((p) => art('s_' + p)); [...t.hunters, t.apex].forEach((i) => art('e_' + i)); [...t.small, ...t.peers, ...t.hunters, t.apex, ...t.fixed].forEach((i) => { art('w_' + i); art('a_' + i); }); }
  // Every part can be found by the fifth stretch of time.
  const early = new Set(TIERS.slice(0, 6).flatMap((t) => [...t.small, ...t.peers, ...t.hunters, t.apex, ...t.fixed]).flatMap((i) => BEAST[i].parts));
  for (const p of PARTS) assert.ok(early.has(p.key), p.key + ' comes too late');
});

test('where a part sits matters', () => {
  const g = newGenome('back', 'grasp'), back = stats(g, 0).speed; const h = cloneGenome(g); h.parts[1].s = 0.7;
  assert.ok(stats(h, 0).speed < back * 0.9, 'a tail on the head should push less');
  const fat = cloneGenome(g); fat.girth = [1.4, 1.4, 1.4, 1.4, 1.4]; assert.ok(stats(fat, 0).hp > stats(g, 0).hp && stats(fat, 0).speed < back, 'fat is tougher and slower');
});

test('floating still never wins', () => { const r = play('back', 'comb' as PartKey, 'normal', 1, 12, () => ({ dx: 0, dy: 0, dash: false, shock: false })); show('idle', r); assert.ok(r.tier <= 1); });

test('a save comes back the same', () => {
  const s = new Sim(newGenome('lobo', 'rasp'), 'hard'); s.dna = 40; s.tier = 3; s.growth = 20; s.parts.add('eye'); const t = Sim.load(JSON.parse(JSON.stringify(s.save())));
  assert.deepEqual(t.save(), s.save()); assert.ok(NEED.length === TIERS.length);
});
