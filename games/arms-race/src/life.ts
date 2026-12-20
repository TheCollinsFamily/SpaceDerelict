/** What an animal you built shows of what it feels: where it looks, how wide it opens its mouth, whether it is afraid. Looks only; the rules never read it. */
import { Body, clamp, Sim, V } from './sim';

const { abs, atan2, cos, hypot, max, min, PI } = Math;
/** look: the direction it looks in, in the world. gape: 0 mouth at rest, 1 wide open. fear: 0 at ease, 1 bristling. */
export interface Life { look: number; gape: number; fear: number; dash: number }
const turn = (to: number, from: number) => { let d = (to - from) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return d; };

/** What it feels at this moment. What can kill it comes first, then what it can eat, then (for the young) you. */
export function feel(s: Sim, b: Body): Life {
  const at = b.spine[1], mine = b === s.me; let fear = 0, danger: V | undefined, near = 1e9;
  for (const n of s.npcs) {
    if (!n.b.hunts || n.hp <= 0 || n.frozen || n.stun > 0 || n.state === 'tired' || n.state === 'flee' || (!n.apex && s.harmless(n))) continue;
    const d = hypot(n.x - at.x, n.y - at.y) - n.len * 0.3, on = n.state === 'coil' || n.state === 'lunge' || n.move === 'wind' || n.move === 'rush', f = on && d < 520 ? 1 : n.state === 'hunt' && d < 480 ? 0.75 : d < 260 ? 0.35 : 0;
    if (f > fear || (f && f === fear && d < near)) { fear = f; near = d; danger = n.spine[1]; }
  }
  let food: V | undefined, best = 330, gape = 0;
  const see = (x: number, y: number, d: number, can: number) => { const off = abs(turn(atan2(y - at.y, x - at.x), b.a)); if (off > 1.5) return; if (d < best) { best = d; food = { x, y }; } if (off < 0.9) gape = max(gape, clamp(1 - (d - b.len * 0.75) / b.len, 0, 1) * can); };
  for (const f of s.food) { if (f.life <= 0 || f.kind === 'mat' || (f.bad && b.st.food < 1.1) || !(f.kind === 'part' || (f.kind === 'meat' ? b.st.meat : b.st.plant)) || abs(f.x - at.x) > 330 || abs(f.y - at.y) > 330) continue; see(f.x, f.y, hypot(f.x - at.x, f.y - at.y), 0.8); }
  if (b.st.hunts) for (const n of s.npcs) { if (n.hp <= 0 || n.frozen || n.b.life === 'fixed' || n.apex || (n.b.hunts && n.state !== 'tired' && !s.harmless(n)) || abs(n.x - at.x) > 420 || abs(n.y - at.y) > 420) continue; see(n.x, n.y, max(0, hypot(n.x - at.x, n.y - at.y) - n.len * 0.4), 1); }
  const to = fear > 0.3 ? danger : food ?? (mine ? s.mate?.spine[1] : s.deadT <= 0 ? s.me.spine[1] : undefined);
  return { look: to ? atan2(to.y - at.y, to.x - at.x) : b.a, gape, fear, dash: b.dashT > 0 ? 1 : 0 };
}
/** Eyes are quick, spines rise at once and settle slowly, a mouth is in between. */
export function ease(l: Life, f: Life, dt: number): Life {
  const k = (r: number) => 1 - Math.exp(-dt * r); l.look += turn(f.look, l.look) * k(9); l.gape += (f.gape - l.gape) * k(f.gape > l.gape ? 14 : 8); l.fear += (f.fear - l.fear) * k(f.fear > l.fear ? 12 : 1.6); l.dash += (f.dash - l.dash) * k(12); return l;
}
/** How far a stalk leans toward what it looks at, in its own frame: it stands on the back (side -1), the belly (1) or an end (0) of a body that points along `a`. */
export function lean(look: number, a: number, roll: number, side: number, most = 0.6) { const d = turn(look, a), fwd = cos(d), down = Math.sin(d) * (roll < 0 ? -1 : 1); return most * (side ? fwd : down); }
/** How many wounds show: none when whole, up to eight near death. */
export const wounds = (b: Body) => b.hp >= b.st.hp - 0.5 ? 0 : min(8, Math.ceil((1 - max(0, b.hp) / b.st.hp) * 8));
