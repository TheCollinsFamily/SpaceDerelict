/**
 * The outline of a body: how far its back and its belly stand out from the middle line, as shares of the plain oval. Free to change, and each gives
 * a little and takes a little. The handles in the editor fatten or thin whatever shape is worn. Data only.
 */
import type { StatKey } from './forms';
export interface Shape { key: string; name: string; does: string; science: string; top: (s: number) => number; bot: (s: number) => number; x: Partial<Record<StatKey, number>> }
/** A smooth line through evenly spaced points, from tail (0) to snout (1). */
const through = (...v: number[]) => (s: number) => {
  const n = v.length - 1, f = Math.max(0, Math.min(1, s)) * n, i = Math.min(n - 1, Math.floor(f)), t = f - i, a = v[Math.max(0, i - 1)], b = v[i], c = v[i + 1], d = v[Math.min(n, i + 2)];
  return Math.max(0.15, 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t));
};
const shape = (key: string, name: string, does: string, science: string, x: Shape['x'], top: Shape['top'], bot = top): Shape => ({ key, name, does, science, x, top, bot });
const beads = (s: number) => through(0.6, 0.8, 0.95, 1, 1.05, 0.95)(s) * (1 + 0.15 * Math.cos(s * Math.PI * 2 * 7 + Math.PI));
export const SHAPES: Shape[] = [
  shape('oval', 'Oval', 'Nothing gained, nothing lost.', 'Most animals are a bag that is longer than it is wide.', {}, () => 1),
  shape('fish', 'Torpedo', 'Faster, but it turns wider.', 'Metaspriggina, 508 million years ago, already had the outline of a fish.', { speed: 0.08, turn: -0.1 }, through(0.34, 0.42, 0.68, 1.02, 1.28, 1.3, 0.95), through(0.34, 0.4, 0.62, 0.95, 1.18, 1.16, 0.9)),
  shape('dome', 'Dome', 'Two more health, but slower.', 'Wiwaxia and the first mollusks carried a high back over a flat foot.', { hp: 2, speed: -0.07 }, through(0.75, 1.15, 1.5, 1.66, 1.55, 1.25, 0.8), through(0.7, 0.6, 0.55, 0.55, 0.55, 0.6, 0.7)),
  shape('head', 'Broad head', 'Bites harder, but turns wider.', 'Trilobites and their kin packed eyes, gut and jaws under one great shield.', { bite: 0.1, turn: -0.08 }, through(0.38, 0.46, 0.55, 0.64, 0.95, 1.62, 1.4), through(0.38, 0.44, 0.5, 0.58, 0.84, 1.4, 1.2)),
  shape('worm', 'Worm', 'Turns tighter, with one less health.', 'Long, thin and bendy is the oldest plan for an animal with a front end.', { turn: 0.16, hp: -1 }, through(0.62, 0.6, 0.6, 0.6, 0.6, 0.64, 0.74)),
  shape('belly', 'Deep belly', 'Food is worth more, but it is slower.', 'Some Cambrian arthropods died with a gut packed full of shells.', { food: 0.08, speed: -0.06 }, through(0.5, 0.62, 0.78, 0.86, 0.86, 0.86, 0.84), through(0.45, 0.7, 1.3, 1.72, 1.6, 1.15, 0.85)),
  shape('beads', 'Beaded', 'Turns tighter, but slower.', 'Opabinia was a row of fifteen segments, each with its own flap.', { turn: 0.12, speed: -0.05 }, beads),
  shape('waist', 'Narrow waist', 'Dashes harder, with one less health.', 'Waptia kept its organs in front and an almost bare tail behind, to flick.', { dash: 0.1, hp: -1 }, through(0.95, 0.85, 0.5, 0.42, 0.8, 1.35, 1.1), through(0.95, 0.82, 0.48, 0.4, 0.75, 1.25, 1.05)),
  shape('leaf', 'Leaf', 'Breath comes back faster, but it is easier to see.', 'Dickinsonia was flat as a bath mat and may have breathed and fed through its skin.', { breathBack: 0.14, hide: 0.1 }, through(0.5, 1.1, 1.56, 1.7, 1.56, 1.1, 0.6)),
];
export const SHAPE: Record<string, Shape> = Object.fromEntries(SHAPES.map((x) => [x.key, x]));
export const shapeOf = (g: { shape?: string }): Shape => SHAPE[g.shape ?? 'oval'] ?? SHAPES[0];
