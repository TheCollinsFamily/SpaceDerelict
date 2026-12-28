/** Round 176 (the RFab Station stand-in on round 175: "make the kept frames look like the best stills in the game, not cut-down screen grabs,
 *  and stop paying 10 minutes a reshoot": the backdrop seam, the killer reading as the killer, sharpness, and a seeded shortcut in the tool). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const main = fs.readFileSync('src/main.ts', 'utf8'), draw = fs.readFileSync('src/draw.ts', 'utf8'), reelSrc = fs.readFileSync('src/reel.ts', 'utf8'), tool = fs.readFileSync('tools/epilogue.cjs', 'utf8');
(globalThis as unknown as { document: unknown }).document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ drawImage() {} }), toDataURL: () => 'data:image/jpeg;base64,AAAA' }) };

/** A straight body of `len` from its head at (x, y), its tail toward `tail` radians. */
const body = (x: number, y: number, len: number, tail: number) => ({ x, y, len, a: tail + Math.PI, spine: Array.from({ length: 9 }, (_, i) => ({ x: x + Math.cos(tail) * len * i / 8, y: y + Math.sin(tail) * len * i / 8 })) });

test('the killer reads as the killer: side by side, apart, turned to your animal', async () => {
  const { readsAsHunt } = await import('../src/reel');
  const me = body(0, 0, 100, Math.PI) /* head at 0, tail to the left */;
  assert.equal(readsAsHunt(me, body(200, 0, 140, 0)), true, 'beside it, head toward it, a clear gap');
  assert.equal(readsAsHunt(me, body(200, 0, 140, Math.PI)), false, 'turned away (its tail toward your animal)');
  assert.equal(readsAsHunt(me, body(30, 10, 140, 0)), false, 'on top of your animal');
  assert.equal(readsAsHunt(me, body(-50, 260, 140, Math.PI / 2)), false, 'below it, not beside it');
  assert.equal(readsAsHunt(me, body(900, 0, 140, 0)), false, 'too far off to share a frame');
  assert.ok(main.includes("sim.npcs.find((o) => o !== n && o.hp > 0 && o.b.life !== 'fixed' && o.len >= me.len * 0.5 /* small prey drifting by does not hide it */ && over(o))") && main.includes('told = near.find((n) => reads(n) && clear(n))') && main.includes('const clear = (n: Sim[\'npcs\'][number]) => !hides(n)'), 'and nothing else over your animal (small prey drifting by does not count)');
});

test('the line\'s last frame: the killer and your animal as hunter and hunted, else that hunter near, else your animal\'s last living frame', () => {
  assert.ok(main.includes('const a = killer(aliveTold) && fresh(aliveTold, 6) ? aliveTold : killer(alive) && fresh(alive, 4) ? alive : killer(aliveTold) && fresh(aliveTold, 40) ? aliveTold : won ? null : last;' /* round 179: an older told frame before your animal alone */));
  assert.ok(main.includes("if (due(aliveMe, 1.5) && !overMe) drawClean(() => { aliveMe = { cv: copyCv(cv, aliveMe?.cv), foeName: '', t: sim.time }; }, aimMe(0.45));"), 'your animal alone every 1.5 s (round 179: whoever is near), so the last frame is never one taken after its body is gone');
  assert.ok(main.includes('alive = aliveTold = aliveMe = null;'), 'a new line, none of the last one\'s frames');
});

test('sharp: each frame drawn at 1280x720 by the camera on its subject, never cut from the screen and enlarged', () => {
  assert.ok(reelSrc.includes('export const MAX = 8, TW = 1280, TH = 720'));
  assert.ok(draw.includes('this.z = this.frame ? this.frame.z : H / VIEW_H * mag;') && draw.includes('if (this.frame) { this.cam.x = this.frame.x; this.cam.y = this.frame.y; }') && draw.includes('const sx = this.frame ? 0 :'), 'the camera put on the subject, no shake');
  assert.ok(main.includes('cv.width = SHOT_W; cv.height = SHOT_H; scene.frame = { x: aim.x + aim.w / 2, y: aim.y + aim.h / 2, z: SHOT_W / vw };') && main.includes('scene.frame = null; if (aim) { cv.width = W0; cv.height = H0; }'), 'drawn on a canvas the frame\'s size, then the screen as it was');
  assert.ok(main.includes('const vw = clamp(Math.max(aim.w * 1.6, aim.h * 1.6 * 16 / 9, see * aim.min), 200, see * 1.5);'), 'the subject with room, never nearer than its kind allows');
  assert.ok(main.includes('const seeAcross = () => cv.width * VIEW_H / (Math.max(1, cv.height) * scene.mag * scene.nearNow);'), 'room judged against what the player sees in play, not a shot\'s push-in');
  assert.ok(main.includes("k === 'fall' ? (gA ? aimPair(gA, aimMe(0.42), 0.42, see) :"), 'the fall: the giant, and your animal when the two fit');
});

test('one solid sea: the seabed\'s far edge fades into the water, and a part\'s prize glow is not drawn into a still', () => {
  assert.ok(draw.includes("make('floor176' + t.bg,") && draw.includes("v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.22, '#000');"), 'the floor strip no longer ends in a straight cut');
  assert.ok(draw.includes("|| f.kind === 'part' /* round 176"), 'no pale see-through panes from a part\'s rays');
});

test('the reshoot shortcut: a seeded run begun in a late sea, the reel pre-filled from an earlier run', async () => {
  for (const s of ["QUICK = process.argv.includes('--quick'), SEED = arg('seed', 'REEL'), FROM = +arg('from', 2), PRE = arg('prefill', 'r175')", 'window.armsrace.seaAt(t, 0, c), [FROM, SEED]', "window.armsrace.reelPut(k, src, ma, place)", 'for (let k = 0; k < (QUICK ? 1 : 2); k++)', 'await p.evaluate(() => window.armsrace.speed(1)); { const r = await p.evaluate(`(${answer})()`)', "if (endT?.via) log('the last frame: ' + endT.via);"]) assert.ok(tool.includes(s), s);
  assert.ok(main.includes('reelPut: (k: '), 'the hook');
  const { putTake, reel, reelClear } = await import('../src/reel');
  (globalThis as unknown as { Image: unknown }).Image = class { src = ''; };
  reelClear(); putTake('colony', 'data:image/jpeg;base64,AAAA', 1800, 'A colony of 5'); putTake('first', 'data:image/jpeg;base64,AAAA', 545, 'The Quiet Garden');
  assert.deepEqual(reel.map((t) => [t.k, t.say]), [['colony', 'Five cells held on, and became one body.'], ['first', 'Its children settled on the sea floor.']], 'put back in order, and told');
  reelClear();
});
