/** The blind march: Ampyx walks in single file, nose spine to the tail in front; a bite breaks the line there, and it forms again. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newRun } from '../src/run';
import { newGenome, Sim } from '../src/sim';
import { members, startLine } from '../src/march';

const fez = () => { const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(1, [])); s.tier = 8; s.sites[8] = 0; s.npcs = []; s.food = []; s.quiet = 999; s.nextEvent = 999; s.me.y = -600; s.me.spine.forEach((p) => { p.y = -600; }); s.evs = []; return s; };
const run = (s: Sim, secs: number) => { for (let t = 0; t < secs * 60; t++) { s.me.hp = s.me.st.hp; s.me.x = 0; s.npcs = s.npcs.filter((n) => n.line); s.step(1 / 60, { dx: 0, dy: 0, dash: false, shock: false }); s.evs = []; } };
/** Gaps from each nose to the tail it follows, and how many are holding on. */
const look = (s: Sim, line: ReturnType<typeof startLine>) => { const l = line[0].line!, all = members(s, l); return { all, held: all.filter((n) => n.chain).length, gaps: all.filter((n) => n.chain).map((n) => { const t = n.chain!.spine[n.chain!.spine.length - 1], h = n.spine[0]; return Math.hypot(t.x - h.x, t.y - h.y) / n.len; }) }; };

test('Fezouata has its line, and it walks in single file, nose to tail, all one way', () => {
  const s = fez(); s.populate(true); assert.ok(s.npcs.some((n) => n.line), 'no line in Fezouata');
  const t = fez(), line = startLine(t, 300, 1, 12); run(t, 8); const r = look(t, line);
  assert.equal(r.held, 11, 'not all holding on'); assert.ok(r.gaps.every((g) => g < 0.45), 'gaps ' + r.gaps.map((g) => g.toFixed(2)));
  assert.ok(r.all.every((n) => Math.cos(n.a) > 0.5), 'not all facing the way they walk'); assert.ok(line[0].x > 300 + 60, 'the line did not walk: ' + line[0].x);
});
test('blind: you can swim right past without the line running', () => {
  const s = fez(), line = startLine(s, 300, 1, 10); run(s, 3); s.me.y = line[4].y - 150; s.me.x = line[4].x; for (let t = 0; t < 120; t++) { s.me.hp = s.me.st.hp; s.me.x = line[4].x; s.me.y = line[4].y - 150; s.npcs = s.npcs.filter((n) => n.line); s.step(1 / 60, { dx: 0, dy: 0, dash: false, shock: false }); } assert.ok(line.every((n) => n.state !== 'flee'), 'a blind line ran from what it could not touch');
});
test('a bite on the leader scatters the whole line, and it forms again', () => {
  const s = fez(), line = startLine(s, 300, 1, 12); run(s, 3); s.harm(line[0], 0.1, true, 0); assert.ok(line.every((n) => n.state === 'flee'), 'not all ran');
  run(s, 1); const spread = Math.max(...line.map((n) => n.y)) - Math.min(...line.map((n) => n.y)); assert.ok(spread > 40 || line.some((n) => !n.chain), 'did not scatter');
  run(s, 14); const r = look(s, line); const floor = Math.max(...r.all.map((n) => n.y)); assert.ok(r.all.every((n) => n.y > floor - 25), 'some re-formed off the floor: ' + r.all.map((n) => Math.round(n.y))); assert.ok(r.held >= r.all.length - 2, `only ${r.held} of ${r.all.length} back in line`); assert.ok(r.gaps.filter((g) => g < 0.5).length >= r.all.length - 3, 'gaps ' + r.gaps.map((g) => g.toFixed(2)));
});
test('a bite in the middle breaks the line there: those in front walk on, none the wiser', () => {
  const s = fez(), line = startLine(s, 300, 1, 12); run(s, 3); s.harm(line[6], 0.1, true, Math.PI / 2);
  assert.ok(line.slice(0, 6).every((n) => n.state !== 'flee'), 'the front ran'); assert.ok(line.slice(6).every((n) => n.state === 'flee'), 'the back did not run');
});
