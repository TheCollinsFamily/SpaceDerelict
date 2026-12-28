/** Round 171 (the RFab Station stand-in: "make the big moments look like a film, not just sound like one"): the four turning points get camera work
 *  on the game clock (a giant arriving pulls back, a giant's last hit plays slow and pushes in, a new sea is held wide before its title, the colony
 *  and the joining are letterboxed), and on a phone the "A new part" card keeps clear of your cell. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const main = fs.readFileSync('src/main.ts', 'utf8'), draw = fs.readFileSync('src/draw.ts', 'utf8'), dd = fs.readFileSync('src/deepdraw.ts', 'utf8');

test('a sea shot eases in and out on the game clock: zoom, framing and letterbox', () => {
  assert.match(draw, /film\(k: string, T: number, zoom: number, o: \{ x\?: number; y\?: number; mix\?: number; bars\?: number; hard\?: boolean \} = \{\}\)/ /* round 178: a hard cut */);
  assert.ok(draw.includes('this.shot.t += dt * this.rate'), 'the shot runs on the sea clock (speed), not the wall clock');
  assert.ok(draw.includes('(this.shot ? 1 + (this.shot.zoom - 1) * se : 1)'), 'its zoom multiplies the usual magnification');
  assert.ok(draw.includes('if (!this.clean && this.shot && this.shot.bars > 0 && se > 0)'), 'its letterbox');
  assert.match(main, /scene\.rate = speed;/);
  // the ease: 0 at the ends, 1 through the middle
  const e = (x: number) => x * x * (3 - 2 * x), at = (t: number, T: number) => e(Math.max(0, Math.min(Math.min(1, t / (T * 0.25)), Math.min(1, (T - t) / (T * 0.33)))));
  assert.equal(at(0, 4), 0); assert.equal(at(2, 4), 1); assert.ok(at(3.9, 4) < 0.1);
});

test('the four turning points: a giant comes, a giant falls, a new sea, the colony', () => {
  const come = main.slice(main.indexOf("case 'bout': if (e.on === 'come')"), main.indexOf("else if (e.on === 'won')"));
  assert.match(come, /scene\.film\('giant', 5, 0\.6, \{ x: e\.x, y: e\.y, mix: 0\.5, bars: 0\.11 \}\)/ /* round 172: a bigger move */, 'pull back to take in the giant');
  const won = main.slice(main.indexOf("else if (e.on === 'won')"), main.indexOf("else if (loud) { banner('It gives up'"));
  assert.match(won, /slowT = 1\.5; scene\.film\('fall', 3\.6, 1\.75/, 'slow motion and a push-in on the last hit');
  assert.ok(main.includes("boutWait && scene.shot?.k !== 'fall'"), "the reward waits for the fall's shot");
  const era = main.slice(main.indexOf('function era(_t: number)'), main.indexOf('function showEra()'));
  assert.ok(era.includes('heldT = SEA_HOLD;') && era.includes("scene.film('sea', SEA_HOLD + 1.6, 0.5, { bars: 0.11 })"), 'a held wide shot (round 173: the title inside it, tests/play173)');
  assert.ok(era.includes('sim.tier > 0 && !bot && !stepBot'), 'not over the first sea (it has its film) or a bot');
  assert.match(main, /if \(live && heldT > 0\) \{ heldT -= dt \* speed; acc = 0;[^}]*if \(heldT <= 0 && eraOwed\) showEra\(\); \}/, 'the sea waits, then the title');
  assert.match(dd, /if \(B\.k === 'colony' \|\| B\.k === 'sex'\) \{ const b = H \* 0\.1 \* io;/, 'colony and joining letterboxed');
  assert.ok(dd.includes("this.beat?.k === 'org' || this.beat?.k === 'colony' || this.beat?.k === 'sex' ? H * 0.1 : 0"), 'the caption sits above those bars');
});

test('the held beat is short and the player keeps control outside it', () => {
  const hold = Number(/const SEA_HOLD = ([\d.]+)/.exec(main)?.[1]); assert.ok(hold > 1 && hold <= 5, `held ${hold} s`) /* round 173: 4.4 s, the opening title inside it */;
  assert.ok(!/heldT = /.test(main.slice(main.indexOf("case 'bout':"), main.indexOf("case 'bout':") + 3000)), 'no hold in a fight: the giant shots keep control');
});

test('on a phone the new-part card slides clear of your cell, and fades only when it cannot', () => {
  const fn = dd.slice(dd.indexOf('  popUp(d: Deep'), dd.indexOf('  popUp(d: Deep') + 6000);
  assert.ok(fn.includes('+ this.popDx, y = 134 * u'), 'the card carries its slide');
  assert.ok(fn.includes('room = W - 6 * u - (x0 + w)') && fn.includes('min(room, max(0, cx + R - x0))'), 'slides right, no further than the screen edge');
  assert.ok(fn.includes("this.popFade += ((under ? 0.25 : 1) - this.popFade)") && fn.includes('c.globalAlpha = max(0, k) * this.popFade'), 'fades to a quarter when the cell is under it');
});
