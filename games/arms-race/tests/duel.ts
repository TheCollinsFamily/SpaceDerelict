/** Every giant, fought by a bot that plays it properly and by one that only charges in. */
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { pooled } from './threads';
import { NEED, SITES, STYLE } from '../src/data';
import { Bot, Input, newGenome, Sim } from '../src/sim';

const { hypot } = Math;
/** Keeps its distance, steps out of the line of a strike, and goes in while the giant is spent. */
export function wise(s: Sim): Input {
  const me = s.me, n = s.npcs.find((x) => x.apex); if (!n) return { dx: 0, dy: 0, dash: false, shock: false }; const dx = n.x - me.x, dy = n.y - me.y, d = hypot(dx, dy) || 1;
  if (n.state === 'tired' || n.stun > 0) { const t = n.spine[6], x = t.x - me.x, y = t.y - me.y, q = hypot(x, y) || 1; return { dx: x / q, dy: y / q, dash: q > 220 && me.breath > 0.6, shock: d < 200 }; }
  const side = (dx * Math.sin(n.a) - dy * Math.cos(n.a)) > 0 ? 1 : -1;
  if (n.move === 'under') return { dx: n.x > me.x ? -1 : 1, dy: -0.5, dash: n.tell > 0 && me.breath > 0.34, shock: false };
  // Arms: be off to the side when they come, and if they have you, dash out of the grip.
  if (n.move === 'haul') return { dx: -dx / d, dy: -dy / d, dash: true, shock: true };
  if (STYLE[n.b.id] === 'reach' && (n.move === 'reach' || (n.move === 'wind' && n.mt < 0.5))) return { dx: Math.sin(n.a) * -side, dy: Math.cos(n.a) * side, dash: n.move === 'reach' || n.mt < 0.06, shock: false };
  if (n.move === 'suck') return { dx: -dx / d, dy: -dy / d, dash: d < 330, shock: false };
  if (n.move === 'rush' || n.state === 'lunge' || (n.move === 'wind' && n.mt < 0.3)) return { dx: Math.sin(n.a) * -side, dy: Math.cos(n.a) * side, dash: n.state === 'lunge' && d < 420, shock: false };
  const want = 250 + n.len * 0.3; return { dx: (d < want ? -dx : dx) / d, dy: (d < want ? -dy : dy) / d + (me.y > 900 ? -0.5 : 0), dash: false, shock: false };
}
export const rash = (s: Sim): Input => { const n = s.npcs.find((x) => x.apex)!, d = hypot(n.x - s.me.x, n.y - s.me.y) || 1; return { dx: (n.x - s.me.x) / d, dy: (n.y - s.me.y) / d, dash: s.me.breath > 0.9, shock: true }; };
export function duel(giant: string, t: number, site: number, how: (s: Sim) => Input) {
  const s = new Sim(newGenome('radio'), 'normal'); s.tier = t; s.sites[t] = site; s.giant = giant; s.growth = NEED[t] * 0.4; for (const p of ['hooks', 'grasp', 'eye', 'spine', 'plate', 'flaps', 'tail', 'gill', 'heart', 'cone', 'mandible'] as const) if (t > 2 || !['cone', 'tail', 'heart', 'grasp'].includes(p)) s.parts.add(p);
  s.dna = 70 + t * 45 * (1 + 0.07 * t); // later seas hold more food than they did, so more to spend
  s.me = s.body(new Bot().design(s), 0, 600, s.size()); s.npcs = []; s.food = []; const n = s.spawn(giant, 560, 560, true), moves = new Set<string>(); let dead = false, low = 1;
  while (s.time < 150 && !dead) { s.step(1 / 60, how(s)); if (s.fork) break; s.npcs = s.npcs.filter((x) => x.apex || x.b.life === 'fixed'); s.spawnT = 9; s.nextEvent = 99; moves.add(n.move); for (const e of s.evs) if (e.k === 'die') dead = true; s.evs = []; if (n.hp <= 0) return { won: true, time: s.time, hp: low, moves }; low = Math.min(low, s.me.hp / s.me.st.hp); if (!s.npcs.includes(n)) s.npcs.push(n); if (hypot(n.x - s.me.x, n.y - s.me.y) > 1500) { n.x = s.me.x + 600; n.y = s.me.y - 100; s.lay(n); } } return { won: false, time: s.time, hp: 0, moves };
}
export interface Tally { unfair: string[]; W: number; R: number; N: number }
/** Every n-th giant from the k-th on, so that each thread gets some of every age. */
function everyGiant(k0: number, n: number): Tally {
  let turn = 0;
  const unfair: string[] = []; let W = 0, R = 0, N = 0; for (const [t, pair] of SITES.entries()) pair.forEach((site, k) => { for (const g of site.giants) { if (turn++ % n !== k0) continue;
    /* Round 38: 24 duels fought well (12 failed about one suite in thirty by chance for the hardest giants, won 31-45% of the time); W counts in twelves. */
    const runs = Array.from({ length: 24 }, () => duel(g, t, k, wise)), dumb = Array.from({ length: 12 }, () => duel(g, t, k, rash)), won = runs.filter((r) => r.won), rw = dumb.filter((x) => x.won), r = dumb.filter((x) => x.won).length;
    console.log(`${site.key.padEnd(10)} ${g.padEnd(14)} ${STYLE[g].padEnd(7)} wise ${won.length}/24 in ${(won.reduce((a, x) => a + x.time, 0) / (won.length || 1)).toFixed(0)}s with ${(100 * won.reduce((a, x) => a + x.hp, 0) / (won.length || 1)).toFixed(0)}% left, rash ${r}/12 in ${(rw.reduce((a, x) => a + x.time, 0) / (r || 1)).toFixed(0)}s with ${(100 * rw.reduce((a, x) => a + x.hp, 0) / (r || 1)).toFixed(0)}%, moves ${[...new Set(runs.flatMap((x) => [...x.moves]))].filter(Boolean).join(' ')}`);
    W += won.length / 2; R += r; N += 12; if (!won.length) unfair.push(g + ' at ' + site.key); } });
  return { unfair, W, R, N };
}
if (!isMainThread && workerData?.share !== undefined) parentPort!.postMessage(everyGiant(workerData.share, workerData.of));
export const helper = !isMainThread;
/** All of them, on n threads side by side, added up. */
export const allGiants = async (n: number): Promise<Tally> => (await pooled(n, (share) => new Promise<Tally>((ok, no) => { const w = new Worker(__filename, { workerData: { share, of: n } }); w.once('message', ok); w.once('error', no); }))).reduce((a, b) => ({ unfair: [...a.unfair, ...b.unfair], W: a.W + b.W, R: a.R + b.R, N: a.N + b.N }));
