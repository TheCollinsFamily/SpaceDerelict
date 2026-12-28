/** Round 174 (the RFab Station stand-in on round 173: "end each run with a short documentary epilogue ... made from that run's own moments",
 *  and "in the wide shot the middle-distance layer shows through the far painting like a double exposure"). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const main = fs.readFileSync('src/main.ts', 'utf8'), draw = fs.readFileSync('src/draw.ts', 'utf8'), deepdraw = fs.readFileSync('src/deepdraw.ts', 'utf8'), reelSrc = fs.readFileSync('src/reel.ts', 'utf8');

/* src/reel.ts keeps its frames as JPEG data: a stand-in canvas for node, that only says how big its picture is */
(globalThis as unknown as { document: unknown }).document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ drawImage() {} }), toDataURL: () => 'data:image/jpeg;base64,' + 'A'.repeat(52000) }) };
const cv = { width: 960, height: 540 } as HTMLCanvasElement;

test('every turning point keeps one small frame, at most eight a run, the line\'s end always among them', async () => {
  const { keep, reel, reelClear, MAX, TW, TH } = await import('../src/reel');
  reelClear(); keep('first', cv, 545, 'The Quiet Garden'); keep('colony', cv, 1800, 'A colony of 5');
  assert.deepEqual(reel.map((t) => t.k), ['colony', 'first'], 'the colony comes first, whenever it was kept');
  for (let i = 0; i < 9; i++) { keep('sea', cv, 535 - i, 'Sea ' + i); keep('giant', cv, 535 - i, 'Giant ' + i); keep('fall', cv, 535 - i, 'Giant ' + i); }
  assert.ok(reel.length <= MAX - 1, `before the end, room is left for it (${reel.length})`); keep('end', cv, 500, 'The Last Sea');
  assert.equal(reel.length, MAX); assert.equal(reel.at(-1)!.k, 'end'); assert.equal(reel[0].k, 'colony');
  keep('sea', cv, 400, 'after the end'); assert.equal(reel.at(-1)!.k, 'end', 'nothing is kept after the end');
  assert.ok(TW * TH <= 1280 * 720 && reel.every((t) => t.src.length * 0.75 < 250 * 1024), 'small: a 1280x720 JPEG each since round 176 (about 50 to 100 KB), under 250 KB');
  for (let i = 1; i < reel.length; i++) assert.ok(reel[i].ma <= reel[i - 1].ma, 'in order, oldest first');
  reelClear(); assert.equal(reel.length, 0);
});

test('the narrator tells the line in the past, a fixed sentence a frame (each has its file), seas and giants taking turns', async () => {
  const { keep, reel, reelClear, TOLD } = await import('../src/reel');
  reelClear(); keep('sea', cv, 535, 'a'); keep('sea', cv, 518, 'b'); keep('giant', cv, 518, 'c'); keep('giant', cv, 516, 'd');
  assert.deepEqual(reel.map((t) => t.say), [TOLD.sea[0], TOLD.sea[1], TOLD.giant[0], TOLD.giant[1]]);
  reelClear(); keep('first', cv, 545, 'x'); assert.equal(reel[0].say, TOLD.firstAlone[0], 'with no colony before it, the line begins at sea');
  for (const s of Object.values(TOLD).flat()) assert.ok(/^[A-Z][^*#$]*[.]$/.test(s) && s.length < 90, s);
  assert.ok(fs.readFileSync('tools/art/read-collect.cjs', 'utf8').includes("'reel.ts'"), 'the narrator\'s files are made for them');
});

test('kept where the game shoots them: the colony in the cell, the sea shots at their height before the bars, the first sea, the end', () => {
  assert.ok(draw.includes('if (this.shot && !this.shot.took && this.shot.t >= this.shot.T * 0.45) { this.shot.took = true; this.onPeak?.(this.shot.k); }'));
  assert.ok(draw.indexOf('this.onPeak?.(this.shot.k)') < draw.indexOf("/* round 171: a shot's letterbox */"), 'before the letterbox');
  assert.ok(deepdraw.includes("keep('colony', this.cv, S.ma, `A colony of ${COLONY_GOAL + 1}`, "), 'framed on the colony since round 175');
  assert.ok(main.includes("scene.onPeak = (k) => { if (k === 'sea' || k === 'giant' || k === 'fall') take(k); };"));
  assert.ok(main.includes("case 'extinct': if (loud) { take('end');") && main.includes("epilogue(dead, () => grave(dead))"), 'extinction: the epilogue, then the end screen');
  assert.ok(main.includes("take('end', true); const won = bury(true); film('last', () => epilogue(won, () => grave(won)))"), 'the last sea too');
  assert.ok(main.includes('reelClear(); /* round 176: a new line\'s clock starts at 0, so the last line\'s living frames go too */ alive = aliveTold = aliveMe = null; firstTake = true;'), 'a new line, a new reel');
  assert.ok(main.includes('if (!sim?.run || bot || stepBot) return;'), 'a player\'s counted line only');
});

test('the epilogue: bars, a slow push, a lower third, about 4 s a frame, a closing card, a click or a key skips', () => {
  assert.ok(reelSrc.includes('const PER = 4, LONGEST = 9, CARD = 6.5, FADE = 0.8, GAP = 0.6, SHORTEST = 3;'), 'round 175: held for its line, tests/play175');
  assert.ok(reelSrc.includes('bar = H * 0.11') && reelSrc.includes('(1 + 0.09 * Math.min(1, tt / LONGEST))'), 'bars and a push');
  assert.ok(reelSrc.includes("`${tk.ma.toLocaleString('en')} Ma`") && reelSrc.includes('`  ·  ${tk.place}`'), '"535 Ma · The Substrate War"');
  assert.ok(reelSrc.includes("addEventListener('keydown', key, true)") && reelSrc.includes("k.addEventListener('pointerdown'"), 'skipped by a key or a click');
  assert.ok(reelSrc.includes("addEventListener('click', eat, true)"), 'the skipping tap does not press the end screen under it');
  assert.ok(main.includes('years > 0 ? `It lasted ${years.toLocaleString') && main.includes('`It became ${an} ${len} ${role}'), 'how long it lasted and what it became');
  // 8 frames at 4 s and a 6.5 s card: inside the 30 to 45 s asked for
  // round 175: each frame is held for its line (tests/play175 checks the lengths against the narrator's files)
});

test('the wide shot of a new sea is solid scenery: the old sea no longer dissolves through it', () => {
  assert.ok(draw.includes("this.fade = this.shot?.k === 'sea' ? 0"), 'a cut to the new sea');
  assert.ok(draw.includes('this.middle(T.bg, T.tint, 1 - this.fade, W, H)'), 'so the middle distance is drawn whole');
});

test('a giant whose arrival was dropped for room is not told as "another"', async () => {
  const { keep, reel, reelClear, TOLD } = await import('../src/reel');
  reelClear(); keep('colony', cv, 1800, 'c'); keep('first', cv, 545, 'f'); keep('sea', cv, 535, 's1'); keep('giant', cv, 535, 'g1'); keep('sea', cv, 518, 's2'); keep('giant', cv, 518, 'g2'); keep('sea', cv, 516, 's3'); keep('fall', cv, 516, 'g2');
  assert.ok(!reel.some((t) => t.place === 'g1'), 'the first arrival made room'); assert.equal(reel.find((t) => t.k === 'giant')!.say, TOLD.giant[0]);
  assert.deepEqual(reel.filter((t) => t.k === 'sea').map((t) => t.say), TOLD.sea.slice(0, 3)); reelClear();
});
