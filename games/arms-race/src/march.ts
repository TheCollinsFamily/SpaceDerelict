/**
 * The blind march (Collins, Dec 21 2026). Ampyx was blind, with a long spine on its nose, and at Fezouata, Morocco, 478 million years ago,
 * Ampyx priscus is found in lines of up to 22, all facing one way, each touching the one in front with that spine (Vannier and others,
 * 2019): probably a migration, as spiny lobsters march today.
 *   In the sea: a line walks the floor in single file, nose to tail. Being blind, it pays no heed to what it cannot touch.
 *   Bite the leader and the whole line scatters. Bite one in the middle and only those behind it scatter, since they have lost the tail they
 *   were following; those in front walk on, none the wiser. A few seconds later the scattered find each other, and the line forms again.
 */
import { FLOOR, type Npc, type Sim } from './sim';

export interface Line { id: number; d: 1 | -1; /** Until when the scattered ones run. */ until: number; /** Until when they feel their way back. */ regroup: number }
const SPECIES = 'ampyx', LONGEST = 20, SCATTER = 2.2, FIND = 5;
let ids = 0;
const { abs, hypot, max, min, sign, PI } = Math
/** T110 (round 111): read Math.random at each call, not a copy taken at load, so a seed set later (tests, tools/tick86.cjs) reaches the sim */
const random = () => Math.random(), rnd = (a: number, b: number) => a + random() * (b - a);

/** The living members of a line, front first. */
export const members = (s: Sim, l: Line) => s.npcs.filter((n) => n.line === l && n.hp > 0).sort((p, q) => (q.x - p.x) * l.d);
/** Does this sea have Ampyx in it? */
export const marches = (s: Sim) => s.T.small.includes(SPECIES) || s.T.peers.includes(SPECIES);

/** A new line on the floor, at x, walking one way. Returns its members, front first. */
export function startLine(s: Sim, x: number, d: 1 | -1, count = Math.round(rnd(9, LONGEST))): Npc[] {
  const l: Line = { id: ++ids, d, until: 0, regroup: 0 }, out: Npc[] = []; let at = x;
  for (let i = 0; i < count; i++) {
    const n = s.spawn(SPECIES, at); n.line = l; n.chain = out[i - 1]; n.d = d; n.roll = d; n.a = d > 0 ? 0 : PI; n.len *= i ? rnd(0.9, 1.02) : 1.05; s.lay(n); n.mx = n.x; n.my = n.y;
    out.push(n); at -= d * n.len * 0.98; // nose spine on the tail of the one in front
  }
  return out;
}

/** Keeps one line near you in a sea that has Ampyx: on arrival somewhere in sight of the way you go, later from off screen ahead. */
export function keepLine(s: Sim, fresh: boolean) {
  if (!marches(s)) return; const me = s.me;
  if (s.npcs.some((n) => n.line && n.hp > 0 && abs(n.x - me.x) < 2600)) return;
  const side = abs(me.vx) > 30 ? sign(me.vx) as 1 | -1 : random() < 0.5 ? 1 : -1, x = me.x + side * (fresh ? rnd(500, 900) : s.half + rnd(700, 1100));
  startLine(s, x, (fresh ? -side : random() < 0.5 ? side : -side) as 1 | -1);
}

/** A member was hurt: the line breaks at it. The bitten one and everything behind it scatter, away from whatever did it. */
export function struck(s: Sim, n: Npc, from: { x: number; y: number }) {
  const l = n.line; if (!l) return; const all = members(s, l), i = all.indexOf(n); if (i < 0) return;
  for (const m of all.slice(i)) { m.chain = undefined; m.state = 'flee'; m.t = SCATTER * rnd(0.7, 1.1); m.from = { x: from.x + rnd(-40, 40), y: from.y }; }
  l.until = s.time + SCATTER; l.regroup = s.time + SCATTER + FIND;
}

/** Where a marching animal goes this step: running from a bite, feeling for the line, or walking nose to tail. */
export function marchStep(s: Sim, n: Npc, base: number): { tx: number; ty: number; sp: number; turn: number } | null {
  const l = n.line!;
  // Running: away from the bite, scrabbling up off the floor a little. Blind, so it runs from what touched it only, and only until its time is up.
  if (n.state === 'flee' && n.t > 0) { const f = n.from ?? { x: n.x - l.d * 100, y: n.y }, a = Math.atan2(n.y - f.y, n.x - f.x) + (n.id % 5 - 2) * 0.35; return { tx: n.x + Math.cos(a) * 300, ty: n.y - 60, sp: base * 1.1, turn: 4.5 }; }
  if (n.state !== 'calm') { n.state = 'calm'; n.from = undefined; }
  // A walker that ran up off the floor settles back onto it, standing still or not (the crawl rule stops it at the floor).
  if (n.y < FLOOR - n.len * 0.25) n.y += min(140, FLOOR - n.y) * (1 / 60);
  // Feeling their way back: each one that has lost its place takes hold of the tail nearest in front of it, and the front one leads.
  if (!n.chain && s.time > l.until) {
    const all = members(s, l), i = all.indexOf(n);
    if (i > 0) { const ahead = all.slice(0, i).filter((m) => !all.some((o) => o.chain === m && o !== n)); n.chain = ahead.length ? ahead.reduce((a, b) => abs(b.x - n.x) < abs(a.x - n.x) ? b : a) : all[i - 1]; if (chained(n)) n.chain = undefined; }
  }
  const pace = base * 0.55; n.d = l.d; // the crawl slows it by 0.6 again: an unhurried march. Everyone faces the way the line goes.
  // The front one leads, slowly while the others are still finding the line.
  if (!n.chain || n.chain.hp <= 0) { n.chain = undefined; return { tx: n.x + l.d * 400, ty: n.y, sp: pace * (s.time < l.regroup ? 0.4 : 1), turn: 2 }; }
  // Nose to tail: keep walking the line's way, faster while the tail in front is out of reach, standing still once the spine touches it.
  const c = n.chain, tail = c.spine[c.spine.length - 1], head = n.spine[0], gap = (tail.x - head.x) * l.d - n.len * 0.1;
  return { tx: n.x + l.d * 400, ty: n.y, sp: pace * max(0, min(2.2, gap / (n.len * 0.08))), turn: 3 };
}
/** Would following this one make a ring? */
function chained(n: Npc) { let c = n.chain, k = 0; while (c && k++ < 40) { if (c === n) return true; c = c.chain; } return false; }
