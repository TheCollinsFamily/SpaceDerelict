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
  /* round 157 (the stand-in: "a head shield or a long snout") */ shape('snout', 'Long snout', 'You see and bite a little farther, but turn wider.', 'Speculative, with a real model: Opabinia carried a long hose of a snout tipped with a claw, and many later fish lead with a long bony rostrum.', { sight: 0.12, bite: 0.06, turn: -0.07 }, through(0.4, 0.62, 0.86, 1, 0.82, 0.46, 0.22)),
  shape('leaf', 'Leaf', 'Breath comes back faster, but it is easier to see.', 'Dickinsonia was flat as a bath mat and may have breathed and fed through its skin.', { breathBack: 0.14, hide: 0.1 }, through(0.5, 1.1, 1.56, 1.7, 1.56, 1.1, 0.6)),
];
export const SHAPE: Record<string, Shape> = Object.fromEntries(SHAPES.map((x) => [x.key, x]));
export const shapeOf = (g: { shape?: string }): Shape => SHAPE[g.shape ?? 'oval'] ?? SHAPES[0];

/**
 * Round 72 (R65a; every AI reader on all 27 starts, round 65: "a smooth, even, symmetric lozenge body with tails, whips or tentacle heads
 * that look stuck on"). How the edited body is DRAWN, never what it measures: skin(), the sockets and every stat still use the shape above.
 *  - Its segments break the edge: a shallow groove between each, on the back and, half a segment along, on the belly, so the two lines differ.
 *  - The back arches a little and the belly runs flatter.
 *  - The trunk narrows into a waist before the tail, and has a neck and a head round the mouth, so the tail and head grow out of it.
 * Each is a share of the drawn height at s (0 tail, 1 snout); side -1 back, 1 belly.
 */
const bell = (s: number, at: number, w: number) => Math.exp(-(((s - at) / w) ** 2));
/** Segments as drawn: six, and one more for each body segment bought. */
/* round 73: four, and one more for each bought (six read as fine ribbing that vanished at the 100 px a body has in the sea) */
export const drawnSegs = (g: { segs?: number }) => 4 + (g.segs ?? 0);
/** The waist, the neck and the head: a share of the whole height. */
/* round 164 (the stand-in on round 163: "the same body is a pinched, wavy ribbon that narrows in the middle", against the baseline's "long, smooth,
 * striped spindle"): the neck was a pinch of a quarter of the height and the head a bulge of a quarter, which at sea size read as a wasp's
 * waist behind the head. Both are a twelfth now: the head still stands out, the trunk runs smooth. The tail end began at 0.28 of the height and
 * reached full height only 40% along, which made a pointed carrot of the back third; it starts at 0.55 and is full by 30%, as the baseline's lozenge. */
export const joinAt = (s: number) => { const t = Math.max(0, Math.min(1, (s - 0.02) / 0.28)), u = t * t * (3 - 2 * t); return (0.55 + 0.45 * u) * (1 - 0.08 * bell(s, 0.74, 0.07) + 0.08 * bell(s, 0.89, 0.07)); };
/** The groove between segments, at s, on one side. */
export const grooveAt = (g: { segs?: number; shape?: string }, s: number, side: number) => {
  /* round 164: grooves cut a quarter of the height were the round 163 "wavy ribbon"; a sixteenth marks the segments and keeps the line smooth */
  const n = drawnSegs(g), a = Math.min(0.12, 0.06 + 0.015 * (g.segs ?? 0)) * (g.shape === 'beads' ? 0.35 : 1), mid = Math.sin(Math.PI * Math.max(0, Math.min(1, (s - 0.08) / 0.78))) ** 0.7;
  return 1 - a * mid * Math.abs(Math.cos(Math.PI * (n * s + (side < 0 ? 0 : 0.5)))) ** 7;
};
/** Back and belly, as drawn: the shape's own lines, the back arched, the belly flatter, each with its grooves. */
/* under a shell the back is the shell's: the back line stays the shape's own, or it shows through the shell */
export const drawnSide = (g: { segs?: number; shape?: string; shell?: string }, s: number, side: number) => side < 0 && g.shell ? 1 : (side < 0 ? 1 + 0.24 * Math.sin(Math.PI * s) ** 1.5 : 1 - 0.14 * Math.sin(Math.PI * s)) * grooveAt(g, s, side);

/**
 * Round 74 (R65a; round 73's AI reader at sea size: "the core body is still an even, featureless oval"). What the player built sets the
 * trunk's PROPORTIONS, big enough to read at the 100 px a body has in the sea. Drawn only, as above.
 *  - long (two or more segments bought, or the worm outline): thin at the tail, fullest at the head, the more segments the steeper.
 *  - swim (swimming lobes, or the torpedo outline): a deep body through the middle.
 *  - shell (a shell that is not a coil or a cone): the trunk stays; a mantle skirt under the shell runs past the legs (draw.ts shellOn).
 */
export type BodyKind = 'long' | 'swim' | 'shell' | 'plain';
export const bodyKind = (g: { shell?: string; sides?: string; shape?: string; segs?: number }): BodyKind => g.shell && g.shell !== 'cone' && g.shell !== 'spiral' ? 'shell' : g.sides === 'lobe' || g.shape === 'fish' ? 'swim' : (g.segs ?? 0) >= 2 || g.shape === 'worm' ? 'long' : 'plain';
/** The trunk's height at s as drawn, as a share: the build's proportions. */
export const bodyAt = (g: { shell?: string; sides?: string; shape?: string; segs?: number }, s: number) => {
  const k = bodyKind(g), u = Math.max(0, Math.min(1, s));
  if (k === 'long') { const t = Math.min(1, 0.55 + 0.15 * (g.segs ?? 0)); return 1 - t * 0.62 * (1 - u) ** 1.3 + 0.12 * t * bell(u, 0.82, 0.12); }
  if (k === 'swim') return 1 + 0.5 * bell(u, 0.56, 0.2);
  return 1;
};
