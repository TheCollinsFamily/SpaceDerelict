/** Round 177 (the RFab Station stand-in on round 176: the death frame of a small killer, cutaways in the live sea, and the seam at the seabed). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const main = fs.readFileSync('src/main.ts', 'utf8'), draw = fs.readFileSync('src/draw.ts', 'utf8'), reelSrc = fs.readFileSync('src/reel.ts', 'utf8'), tool = fs.readFileSync('tools/epilogue.cjs', 'utf8'), cutTool = fs.readFileSync('tools/cutaway.cjs', 'utf8');
(globalThis as unknown as { document: unknown }).document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ drawImage() {} }), toDataURL: () => 'data:image/jpeg;base64,AAAA' }) };
/** A straight body of `len` from its head at (x, y), its tail toward `tail` radians. */
const body = (x: number, y: number, len: number, tail: number) => ({ x, y, len, a: tail + Math.PI, spine: Array.from({ length: 9 }, (_, i) => ({ x: x + Math.cos(tail) * len * i / 8, y: y + Math.sin(tail) * len * i / 8 })) });

test('a small killer reads at the bite: its head at your animal, turned to the middle of it', async () => {
  const { readsAsBite, smallKiller } = await import('../src/reel');
  const me = body(0, 0, 100, 0); // head at 0, body to +x
  assert.ok(smallKiller(me, { len: 40 }) && !smallKiller(me, { len: 60 }), 'under half your length is small');
  assert.ok(readsAsBite(me, body(50, 25, 30, Math.PI / 2)), 'from below, head up at the belly');
  assert.ok(!readsAsBite(me, body(50, 25, 30, -Math.PI / 2)), 'turned away (its tail at you)');
  assert.ok(!readsAsBite(me, body(50, 120, 30, Math.PI / 2)), 'too far below');
  assert.ok(main.includes('smallKiller(me, n) ? aimBite(n) : aimBoth('), 'and framed on its head against your animal');
});

test('cutaways: rare, never in your fight, skippable, a narrator line, control handed back', () => {
  assert.ok(main.includes('const CUT_T = 4.2, CUT_FIRST = 20, CUT_GAP = 45,'), '4.2 s; not in a sea\'s first 20 s; 45 s apart');
  assert.ok(main.includes('if (!forced && (cutTiers.has(sim.tier) || (sim.time - cutSeaAt < CUT_FIRST && !giantOnly) || sim.time - cutLast < CUT_GAP)) return;' /* round 179: a staged hunt, and a giant-only sea's giant */), 'once a sea');
  assert.ok(main.includes("if (sim.bout) cutSkip('giant-came'); else if (sim.me.hp < cut.hp0) cutSkip('you-hurt');"), 'round 178: hurt, or a giant, ends it');
  assert.ok(main.includes('sim.bout || sim.npcs.some((n) => n.b.hunts && n.hp > 0 && (((n.state === \'hunt\''), 'never in a bout or with a hunter on you');
  assert.ok(main.includes("if ((cutHolds() || replayHolds()) && ['Space', 'Enter', keys.dash].includes(e.code))") && main.includes('if (cutHolds()) { cutSkip(); return; }'), 'a key, a click or a tap skips it');
  assert.ok(main.includes('sim.step(st, cutHolds() ? HOLD177'), 'your animal glides through it');
  assert.ok(main.includes('scene.shot.t < scene.shot.T * 0.72'), 'and is handed back as the camera comes home');
  assert.ok(main.includes("scene.film('cut', CUT_T,") && main.includes('readAloud(line, undefined, false, true)'), 'the bars, the push and one line');
  assert.ok(main.includes('if (!sim?.run || bot || stepBot || mode !== \'play\') return;'), 'never in the title\'s sea');
  assert.ok(main.includes('cutTiers.clear(); cutLast = -1e9;'), 'a new line has its own');
  assert.ok(draw.includes("this.shot?.k === 'cut' ? 0.85 * this.shotIn()"), 'the cut is lit (away from your animal the murk was black)');
});

test('the narrator\'s cutaway lines are short and in the register', async () => {
  const { CUT } = await import('../src/reel');
  for (const l of [...CUT.chase, ...CUT.giant]) { assert.ok(l.split(' ').length <= 12, l); assert.ok(/[.]$/.test(l), l); assert.ok(!/you\b.*!|!/.test(l), l); }
  assert.ok(reelSrc.includes('export const CUT = {'), 'in reel.ts, where the narrator\'s lines are collected (tools/art/read-collect.cjs READ_FROM)');
});

test('the middle distance never shows its straight bottom over the water', () => {
  assert.ok(draw.includes('y = Math.max(y0, this.toScreen(0, FLOOR + 60).y - h)'), 'its bottom kept under the seabed\'s faded top');
});

test('the tools: natural deaths, a small killer, the cutaway proof', () => {
  assert.ok(tool.includes("const NATURAL = arg('death', '') === 'natural'") && tool.includes('s.me.hp = Math.min(s.me.hp, s.me.st.hp * 0.1)'), '--death natural stages nothing');
  assert.ok(tool.includes('h.hp = Math.max(h.hp, 999)') && tool.includes('h.hp = h._hp'), 'a staged small hunter kept alive, then restored');
  assert.ok(cutTool.includes('A.speed(A.cutNow() ? 1 : n)') && cutTool.includes('window.armsrace.plainNow()'), 'the cut at the game\'s own pace, beside the same moment without it');
  assert.ok(main.includes('plainNow: () => {') && main.includes('cutNow: () => {'), 'the hooks');
});
