/** The sea's answer is seen (round 31): after the sea answers, the next hatch shows it in the water, near you, on the animals that carry it. Once a sea. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANSWERS, AnswerKey } from '../src/data';
import { newGenome, Sim } from '../src/sim';

const answered = (k: AnswerKey, tier = 2) => {
  const s = new Sim(newGenome('arrow'), 'normal'); s.tier = tier; s.populate(true); for (let i = 0; i < 120; i++) s.step(1 / 60, { dx: 0, dy: 0, dash: false, shock: false });
  s.evs.length = 0; s.press = { [k]: 99 }; s.respond(); s.hatch(s.me.g); return { s, e: s.evs.find((e) => e.k === 'answered') as Extract<Sim['evs'][number], { k: 'answered' }> | undefined };
};

test('every answer is shown in the water after the hatch that follows it, close to you', () => {
  for (const a of ANSWERS) {
    const { s, e } = answered(a.key); assert.ok(e, a.key + ' was not shown'); assert.equal(e!.key, a.key); assert.ok(e!.at.length >= 2, `${a.key}: only ${e!.at.length} shown`);
    for (const p of e!.at) assert.ok(Math.hypot(p.x - s.me.x, p.y - s.me.y) < 700, `${a.key} shown out of sight`);
  }
});

test('the animals shown carry what the banner names, and are marked', () => {
  for (const k of ['shell', 'thorn', 'swift'] as AnswerKey[]) {
    const { s } = answered(k), marked = s.npcs.filter((n) => n.marked); assert.ok(marked.length >= 2, k);
    for (const n of marked) assert.ok(k === 'shell' ? n.wears.shell : k === 'thorn' ? n.wears.thorn : n.quick, `${k} not worn by a marked ${n.b.id}`);
    assert.ok(marked.every((n) => !n.b.hunts), k + ' marked a hunter');
  }
  const { s } = answered('aim'); assert.ok(s.npcs.filter((n) => n.marked).every((n) => n.b.hunts), 'better aim is shown on hunters');
  const t = answered('toxin'); assert.ok(t.s.food.filter((f) => f.bad).length >= 2, 'toxic algae is shown on algae near you');
});

test('once a sea: a second answer in the same sea stays in the editor, the next sea shows its own', () => {
  const { s } = answered('shell'); s.evs.length = 0; s.press = { thorn: 99 }; s.respond(); s.hatch(s.me.g);
  assert.ok(!s.evs.some((e) => e.k === 'answered'), 'shown twice in one sea'); assert.ok(s.evs.some((e) => e.k === 'answer'), 'the editor still hears of it');
  s.tier++; s.evs.length = 0; s.press = { swift: 99 }; s.respond(); s.hatch(s.me.g); assert.ok(s.evs.some((e) => e.k === 'answered'), 'the next sea does not show its answer');
  const marks = s.npcs.filter((n) => n.marked); for (let i = 0; i < 60 * 10; i++) s.step(1 / 60, { dx: 0, dy: 0, dash: false, shock: false }); /* only the ones still in the sea: one eaten or gone in those 10 s keeps its mark, unseen (failed 1 in 40) */ assert.ok(marks.filter((n) => s.npcs.includes(n)).every((n) => !n.marked), 'the marks fade');
});
