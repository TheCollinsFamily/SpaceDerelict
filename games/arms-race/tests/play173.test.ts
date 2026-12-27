/** Round 173 (the RFab Station stand-in on round 172: "make the start of each new sea play like a film's opening title. The wide shot is the
 *  place for the title"): the title in the lower third of the held wide shot, gone before the hold ends; the camera eases back; then the panels
 *  one at a time; the first hint after all of it; and a wide shot that reads as one sea (no join, no repeated mound). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const main = fs.readFileSync('src/main.ts', 'utf8'), draw = fs.readFileSync('src/draw.ts', 'utf8'), css = fs.readFileSync('public/style.css', 'utf8');

test("a new sea's title is a film title inside its held wide shot, gone before the hold ends", () => {
  const era = main.slice(main.indexOf('function era(_t: number)'), main.indexOf('function showEra()'));
  assert.ok(era.includes("el.classList.toggle('film', held)") && era.includes('<small>${T.ma} Ma · ${T.where}</small><h2>${T.title}</h2><p>${T.line}</p>'), 'the title, its place and its one line');
  assert.ok(era.includes('} showEra(); }'), 'shown at once, in the shot');
  assert.match(css, /#era\.film \{ top: auto; bottom: 15%; transform: translateX\(-50%\); background: none;/, 'lower third, no band');
  const hold = Number(/const SEA_HOLD = ([\d.]+)/.exec(main)?.[1]), anim = Number(/#era\.film\.go \{ animation: eraFilm ([\d.]+)s both; \}/.exec(css)?.[1]);
  assert.ok(anim > 0 && anim < hold, `the title (${anim} s) is gone before the hold (${hold} s) ends`);
  assert.match(era, /scene\.film\('sea', SEA_HOLD \+ ([\d.]+), 0\.5/, 'the shot runs past the hold: the camera eases back to play');
});

test('the panels come back one at a time after the shot, and the first hint and the side cards wait for it', () => {
  const ds = ['h-top', 'h-life', 'h-prog', 'h-gene'].map((id) => Number(new RegExp(`body:not\\(\\.cine\\) #hud > #${id} \\{ transition-delay: ([\\d.]+)s; \\}`).exec(css)?.[1]));
  assert.ok(ds.every((d, i) => !Number.isNaN(d) && (i === 0 || d > ds[i - 1])), `staggered: ${ds}`);
  assert.equal(main.split('heldT > 0 || !!scene.shot /* round 173').length - 1, 2, 'hint() and toast() both wait');
});

test('the wide shot is one sea: the far painting does not shrink, fills the width, and sits whole; the middle distance keeps its size', () => {
  const back = draw.slice(draw.indexOf('  back(bg: string'), draw.indexOf('  far(id: string'));
  assert.ok(back.includes('1 + (max(1, W * 1.02 / (H * 1.5 * ar)) - 1) * wide'), 'grows to fill the width, never shrinks');
  assert.ok(back.includes('const xc = (W - w) / 2;') && back.includes('x = xc + d * (1 - wide)'), 'one copy slides to the middle, so no join shows');
  assert.ok(draw.includes('z = this.z / min(1, this.camK)'), 'the middle distance keeps its size');
  // the arithmetic: a 1076x864 painting on a 960x540 and an 844x390 screen, in the full wide shot, is one copy at least as wide as the screen
  for (const [W, H] of [[960, 540], [844, 390]]) { const ar = 1076 / 864, kb = Math.max(1, W * 1.02 / (H * 1.5 * ar)), w = H * 1.5 * kb * ar, xc = (W - w) / 2; assert.ok(xc <= 0 && xc + w >= W, `${W}x${H}: copy ${w.toFixed(0)} px at ${xc.toFixed(0)}`); }
});

test('tools/moments.cjs shoots the title row: the wide shot, the title, 1 s after control returns, and the panels back', () => {
  const t = fs.readFileSync('tools/moments.cjs', 'utf8');
  for (const n of ["'sea'", "'sea-title'", "'sea-play'", "'sea-back'"]) assert.ok(t.includes(`shot(p, ${n})`), n);
  assert.ok(t.includes('s.t >= simT0 + 1'), 'on the sea clock, which stands still through the hold');
});
