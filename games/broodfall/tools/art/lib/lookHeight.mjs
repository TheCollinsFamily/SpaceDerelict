/**
 * How tall a limb look is drawn, and the LIFT that keeps an upgrade look taller than its base look.
 *
 * Playtest, Dec 7 2026: "some evolutions make a limb smaller". The board draws a look so that its body
 * (`body`, a share of its frame) fills the width of its ground (isoRender.ts, drawTowers). A broad look
 * thus draws short. Measured on the front idle frame: lasher BONE 83% of the base, spitter BONE 92%.
 *
 * Height here: from the look's foot (its anchor) to the top of its picture, in widths of its ground,
 * times its `size`. An upgrade is a reward, so each look draws at least LOOK_RISE times as tall as its
 * base look. A look that is too short gets `lift` in the manifest: the board multiplies its scale by it.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';

/** An upgrade look draws at least this many times as tall as its base look. */
export const LOOK_RISE = 1.05;

/** The first idle frame of a look (front view), as RGBA. */
function idleFrame(artDir, look) {
  const i = look.anims.idle.start;
  const F = look.frame;
  const x = (i % look.cols) * F;
  const y = Math.floor(i / look.cols) * F;
  // dwebp, not ffmpeg: ffmpeg cannot decode some of the atlases (capacitor.webp), and it decodes the whole sheet.
  const r = spawnSync('dwebp', ['-quiet', '-crop', String(x), String(y), String(F), String(F), '-pam', path.join(artDir, look.atlas), '-o', '-'], { maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`read ${look.atlas}: ${String(r.stderr).slice(-300)}`);
  // A PAM file: a text header that ends with ENDHDR, then the RGBA bytes.
  const end = r.stdout.indexOf('ENDHDR\n') + 7;
  return { w: F, h: F, data: r.stdout.subarray(end) };
}

/** The top row with a pixel more opaque than `min`, or null for an empty frame. */
function topRow(img, min = 24) {
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) if (img.data[(y * img.w + x) * 4 + 3] > min) return y;
  return null;
}

/** How tall a look draws: foot to top, in widths of its ground, times its size (and its lift, if it has one). */
export function drawnHeight(artDir, look, { withLift = true } = {}) {
  const top = topRow(idleFrame(artDir, look));
  if (top === null) return null;
  const rise = look.anchor[1] - top / look.frame;
  return (rise / look.body) * (look.size ?? 1) * (withLift ? (look.lift ?? 1) : 1);
}

/** The lift a look needs to draw LOOK_RISE times as tall as its base look: 1 when it already does. */
export function liftFor(artDir, base, look) {
  const b = drawnHeight(artDir, base);
  const v = drawnHeight(artDir, look, { withLift: false });
  if (!b || !v) return 1;
  const need = (LOOK_RISE * b) / v;
  return need > 1 ? Math.round(need * 1000) / 1000 : 1;
}
