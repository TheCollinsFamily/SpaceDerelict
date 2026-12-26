/** Round 137: one circle drawn with a negative radius threw in the last sea, and since the game's loop asked for its next frame only after
 *  drawing, the game froze for good (30 minutes of identical frames). The loop asks first and survives an error; arcs never throw on a radius. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('the game loop asks for its next frame before anything can throw, and a bad circle draws nothing', () => {
  const src = readFileSync('src/main.ts', 'utf8'), body = src.slice(src.indexOf('function frame(now: number) {'));
  const raf = body.indexOf('requestAnimationFrame(frame)'), adv = body.indexOf('advance(dt)');
  assert.ok(raf > 0 && adv > raf, 'requestAnimationFrame comes before advance');
  assert.match(body.slice(0, adv + 20), /try \{ poll\(mode, dt\); advance\(dt\); \} catch/, 'an error in a frame is caught');
  assert.match(src, /P\.arc = function[^\n]*r > 0 \? r : 0/, 'arc clamps a negative radius');
});
