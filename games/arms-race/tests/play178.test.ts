/** Round 178 (the RFab Station stand-in on round 177: "make every cutaway frame the hunt the way a nature film would ... hold that framing for the
 *  whole 3-4 s", a payoff, and the death frame's overlap). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const main = fs.readFileSync('src/main.ts', 'utf8'), draw = fs.readFileSync('src/draw.ts', 'utf8'), tool = fs.readFileSync('tools/cutaway.cjs', 'utf8');

test('a cut is chosen only when it can be framed: both on screen, the hunter facing and closing, not too spread', () => {
  for (const s of ["if (!staged && (!on(h) || !on(p))) return 'off-screen';", "if (cutFacing(h, p) < 0.5) return 'not-facing'; if (cutClosing(h, p) < 8) return 'not-closing';", "if (vw > sim.half * 2 * (staged ? (h.apex ? 1.7 : 1.1)", ": 0.7)) return 'too-spread';", "return 'you-in-frame';", 'const k = cutClosing(h, p); if (k > c) { c = k; best = { h, p }; }']) assert.ok(main.includes(s), s);
});

test('the shot is fitted to the pair, between the bars, on the screen\'s own shape, and tracked every frame', () => {
  assert.ok(main.includes('usable = 1 - 2 * CUT_BARS - 0.04;') && main.includes('(b.y1 - b.y0) * (1 + 2 * CUT_PAD) / usable * aspect'), 'the bars and the aspect');
  assert.ok(main.includes('s.fx = (b.x0 + b.x1) / 2; s.fy = (b.y0 + b.y1) / 2; s.zoom = cut.see / vw * (1 + 0.08'), 'tracked, with a push inside the margin');
  assert.ok(draw.includes('const a = h.hard ? 1 :') && draw.includes('if (!this.frame && this.shot?.hard && this.shot.fx !== undefined && this.shot.t < this.shot.T * 0.67) { this.cam.x = this.shot.fx;'), 'a hard cut, the camera on the box until the way home');
  assert.ok(main.includes("hard: true });"), 'the cutaway is one');
});

test('a payoff: a kill held a beat, an escape said, else the chase', () => {
  assert.ok(main.includes("if (p.hp <= 0) { cut.out = 'kill'; if (s.t < s.T * 0.67) s.T += CUT_BEAT; cutSay('kill'); }"), 'the kill');
  assert.ok(main.includes("cut.d0 * 1.35 + 60) { cut.out = 'escape'; cutSay('escape'); }"), 'the escape');
  assert.ok(main.includes("if (!cut.said && s.t >= 2.4"), 'or the chase, said once');
});

test('the narrator\'s outcome lines', async () => {
  const { CUT } = await import('../src/reel');
  assert.equal(CUT.kill.length, 2); assert.equal(CUT.escape.length, 2); for (const l of CUT.escape) assert.ok(/get|escape/i.test(l), l);
});

test('while the camera is away, the sea does not take your animal; hurt ends the cut', () => {
  assert.ok(main.includes('n.peace = Math.max(n.peace, 0.6);'), 'hunters held off');
  assert.ok(main.includes('hp0: sim.me.hp,'), 'its health at the cut');
});

test('the death frame: nothing of size between your animal and its killer', () => {
  assert.ok(main.includes("o.len >= me.len * 0.33 && o.spine.some((q) => q.x > b.x0 && q.x < b.x1 && q.y > b.y0 && q.y < b.y1)") && main.includes('=> !hides(n) && !clutter(n) && !lurkIn(pairBox(me, n))'));
});

test('the proof tool measures the whole cut', () => {
  assert.ok(tool.includes("samples.push({ t: +c.t.toFixed(2), in: c.inShot") && tool.includes('inShot: held.length ? +(inn / held.length).toFixed(2)') && tool.includes("TRIES = +arg('tries', QUICK ? 1 : 3)"));
});
