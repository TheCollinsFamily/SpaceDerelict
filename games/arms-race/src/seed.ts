/**
 * Round 143 (the 17:31 directions: "the menus and choices people expect in a game"): a run's seed. Every start screen offers "Random run" or a
 * typed seed. Either way, the run's chance (Math.random, read live by the sim, the cell stage, the organs and the floor hunters) comes from a
 * small seeded generator, and the code is shown in the pause menu so a run can be shared. Drawing keeps its own copy of the native random
 * (draw.ts, deepdraw.ts took it at load), so the frame rate does not use up the run's numbers. Play is in real time, so two runs on one seed
 * start the same and part ways as the players do.
 */
export const NATIVE = Math.random;
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
let cur: string | null = null;

/** A fresh six-letter code, without the letters that read alike (I, O, 0, 1). */
export function newCode(): string { let s = ''; for (let i = 0; i < 6; i++) s += LETTERS[Math.floor(NATIVE() * LETTERS.length)]; return s; }
/** What a typed seed becomes: capitals and digits, at most 8; empty is no seed. */
export function clean(code: string | null | undefined): string { return (code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); }

/** Deterministic generator from a seed code or number (FNV-1a + mulberry32). */
export function rng(seed: number | string): () => number {
  const s = String(seed); let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  let a = h >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Seed the run: the typed code, or a new random one. Returns the code in use. */
export function seedRun(code?: string | null): string {
  const c = clean(code) || newCode(); Math.random = rng(c); cur = c; return c;
}
/** Back to the native random (the title's demo sea, leaving a run). */
export function unseed() { Math.random = NATIVE; cur = null; }
export const runSeed = () => cur;
