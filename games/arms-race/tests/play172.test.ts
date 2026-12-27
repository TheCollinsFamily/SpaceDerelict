/** Round 172 (the RFab Station stand-in on round 171: "you still see a game screen, not a film shot ... give the four turning points a real
 *  cinematic mode, where the game's interface steps out of the way. In a nature film the shot is the animal and the water, plus one line of
 *  text"): through a shot of the sea the panels, hints, labels, floating words and arrows go, and the banner keeps its first line; the painted
 *  sea widens and closes with the camera; the cell's big moments fade its HUD and keep the narrator's caption; cards wait for the shot. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const main = fs.readFileSync('src/main.ts', 'utf8'), draw = fs.readFileSync('src/draw.ts', 'utf8'), dd = fs.readFileSync('src/deepdraw.ts', 'utf8'), css = fs.readFileSync('public/style.css', 'utf8');

test('through a sea shot the panels go and one line of text stays', () => {
  assert.ok(main.includes("document.body.classList.toggle('cine', mode === 'play' && !!scene.shot && (heldT > 0") && main.includes('|| scene.shotIn() > 0.15));'), 'the page knows a shot is on (round 173: from the first frame of a held beat)');
  assert.ok(css.includes('body.cine #hud > :not(#banner):not(#era), body.cine #banner span { opacity: 0 !important; pointer-events: none; }'), 'every panel but the banner and the title, and the banner\'s second line');
  assert.ok(draw.includes('if (se > 0.1) this.words = false;'), 'no labels, animal cards at the side or floating words on the canvas');
  assert.ok(main.includes('if (scene.shot && scene.shotIn() > 0.1) return; /* round 172: no arrows or rings'), 'no arrows');
});

test('cards wait for a shot to end', () => {
  assert.ok(main.includes("&& !scene.shot /* round 172: a card waits for the camera's shot to end"), 'a moment card');
  assert.ok(main.includes('&& !scene.shot /* round 172: an animal\'s card waits'), "an animal's card (the giant's own opened over its fall)");
});

test('the camera moves are big enough to see, the painted sea moving with them', () => {
  assert.ok(draw.includes('kb = this.camK >= 1 ? min(this.camK, 1.7) :') && draw.includes('const h = H * 1.5 * kb'), 'the backdrop closes in with a push-in (round 173: in a pull-back it fills the width instead, tests/play173)');
  assert.ok(draw.includes('this.camK < 1 ? min(0.8, (1 - this.camK) * 1.6) : 0'), 'a pull-back lifts the dark beyond sight, or the wide shot is a ring of black');
  const film = (k: string) => Number(new RegExp(`scene\\.film\\('${k}', [^,]+, ([\\d.]+)`).exec(main)?.[1]);
  assert.ok(film('sea') <= 0.5, `the new sea pulls back to ${film('sea')}`); assert.ok(film('giant') <= 0.65, `a giant comes: ${film('giant')}`); assert.ok(film('fall') >= 1.6, `a giant falls: ${film('fall')}`);
  for (const k of ['sea', 'giant', 'fall']) { const b = Number(new RegExp(`scene\\.film\\('${k}'[^)]*bars: ([\\d.]+)`).exec(main)?.[1]); assert.ok(b >= 0.1 && b <= 0.12, `${k} bars ${b}`); }
});

test("the cell's big moments clear their frame: the HUD fades, the caption stays, the colony pushes in", () => {
  assert.ok(dd.includes('const cine = this.beat ? this.beatIn() : 0; c.globalAlpha = 1 - cine;'), 'the HUD fades by the moment');
  assert.ok(dd.includes('c.globalAlpha = 1; if (this.sayT > 0) {'), 'the caption at full strength');
  assert.ok(dd.includes('if (this.arrive && !this.beat') && dd.includes('d.fin && d.stage === 1 && !this.beat'), "a place's card and the stranger's arrow wait");
  const fill = Number(/colony: ([\d.]+), sex/.exec(dd)?.[1]); assert.ok(fill >= 0.2, `the colony fills ${fill} of the height`);
  assert.ok(dd.includes('beatPush() { return this.beatIn() * (this.calmMotion ? 0.15 : 1); }'), 'reduced motion lessens the push, not the fade');
});

test('tools/moments.cjs shoots the real colony of 5, the sea, and the giant from a repo tool', () => {
  const t = fs.readFileSync('tools/moments.cjs', 'utf8');
  assert.ok(t.includes('d.div = 4; d.cells = 4; d.apply([], true);'), 'the colony the division screen makes');
  assert.ok(t.includes("h?.k === 'giant' && h.t >= h.T / 2") && t.includes("'-ss', String(secs / 2)"), 'the middle of the shot and of the clip');
  assert.match(main, /get shot\(\) \{ return scene\.shot \?/);
});
