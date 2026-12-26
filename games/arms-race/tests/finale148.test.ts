/** Round 148 (the stand-in: "make the finale a real climax ... it should take a minute or more and be tense, built on what you have"): the
 *  finale has its stages in order, takes about a minute for the pilot, is won only by courting the stranger that called, and the parts you
 *  drafted change it (a cold light and taste court faster). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURT, Deep, pilot } from '../src/deep';

const run = () => { const d = new Deep(1); d.branches = true; return d; };
const toEnd = (d: Deep, cap = 1200) => { let t = 0, at = -1; const stages: number[] = []; while (!d.done && !d.lost && t < cap) { if (d.fit || d.draft || d.placeOffer || d.wild.offer) d.autoFit(); d.step(1 / 30, pilot(d, 1)); t += 1 / 30; for (const e of d.evs) if (e.k === 'fin') stages.push(e.stage); d.evs = []; if (at < 0 && d.place === 'gather') at = t; } return { t, at, stages }; };

test('the finale: the call, cut off, courting, chosen; about a minute; won by joining the stranger that called', () => {
  let died = 0; const lens: number[] = []; for (let r = 0; r < 8 && lens.length < 3; r++) { const d = run(); d.autoPlace = r; const o = toEnd(d); if (o.at < 0 && d.lost) continue; /* a run lost on the way (its copies) never reaches the finale */
    assert.ok(o.at > 0, 'reached the finale'); if (d.lost) { died++; continue; } /* the finale can kill you: counted */ assert.deepEqual(o.stages, [1, 2, 3], 'its stages in order'); assert.ok(d.done, `won (${Math.round(o.t)} s)`); lens.push(Math.round(o.t - o.at)); }
  assert.equal(lens.length, 3, 'three runs reached the finale'); console.log('finale lengths (s):', lens.join(', '), '; died in the finale:', died); assert.ok(died <= 2, 'the pilot mostly lives through it'); const mean = lens.reduce((a, b) => a + b, 0) / lens.length; assert.ok(mean >= 45 && mean <= 240, `a finale of about a minute: ${mean}`);
});

test('courting needs you close: it fills by you, drains when you are driven off, and a cold light and taste fill it faster', () => {
  const d = run(); d.goPlace('gather'); d.things = []; d.step(1 / 30, { dx: 0, dy: 0, dash: false }); const m = d.things.find((t) => t.mate)!; assert.ok(m, 'a stranger calls');
  assert.ok(Math.hypot(m.x - d.me.x, m.y - d.me.y) > 1200, 'from far off');
  d.fin!.stage = 2; d.me.x = m.x + 60; d.me.y = m.y; for (let i = 0; i < 60; i++) { d.me.x = m.x + 60; d.me.y = m.y; d.step(1 / 30, { dx: 0, dy: 0, dash: false }); } const c1 = d.fin!.court; assert.ok(c1 > 1.5, 'filling');
  for (let i = 0; i < 60; i++) { d.me.x = m.x + 900; d.me.y = m.y; d.step(1 / 30, { dx: 0, dy: 0, dash: false }); } assert.ok(d.fin!.court < c1, 'draining when driven off');
  /* a bite while courting sets it back */ d.me.x = m.x + 60; d.me.y = m.y; d.fin!.court = 10; d.me.hurt = 0; d.harmT = -99; d.fin!.bit = -50; d.harm(1, d.me.x + d.me.r, d.me.y, true); d.step(1 / 30, { dx: 0, dy: 0, dash: false }); assert.ok(d.fin!.court <= 10 - COURT.bite + 0.2, `a bite sets the courting back: ${d.fin!.court.toFixed(1)}`);
  const e = run(); assert.equal(e.courtRate(), 1); e.has.add('glow'); e.has.add('taste'); assert.ok(e.courtRate() > 1.9); assert.ok(COURT.need >= 15);
});

test('every part the division can offer has its card: a painting of its own, a gain line and a price line', async () => {
  const fs = await import('node:fs'), path = await import('node:path'); const { CARD } = await import('../src/partcards'); const { INVENT } = await import('../src/deep');
  for (const i of INVENT[1]) { const c = CARD[i.key]; assert.ok(c && c.gain && c.cost, `${i.key} has its two lines`); assert.ok(c.gain.length <= 60 && c.cost.length <= 60, `${i.key}: two short lines`);
    assert.ok(fs.existsSync(path.join(process.cwd(), 'public', 'art', `pc_${i.key}.webp`)), `${i.key} has its painting`); }
});
