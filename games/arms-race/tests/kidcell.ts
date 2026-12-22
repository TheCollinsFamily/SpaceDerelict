/** A kid-like player in the cell stage who goes for the big hunter (Didinium): decides every 0.2 s (a kid's reaction), aims with up to 20 degrees of
 *  error, goes round its side when in front of it, presses on its back, and dashes in a panic half the time a lunge comes at it. Round 39: it set the
 *  hunter's turning speed (DIDI.turn), so that a kid can get behind it and kill it, but not every time. Run tools/didi.cjs for the numbers. */
import { Deep, DIDI, pilot, type DeepInput, type Thing } from '../src/deep';

/** What a kid can see. Round 39: about 150 units across and 86 up and down, plus the edge markers, counted as a 168 x 120 box. Round 43: the
 *  camera is 2.5x wider (about 210 units above and below you, 373 to each side on a 16:9 tablet), and the edge markers for hunters off screen
 *  come only with an eyespot, which this kid has not got: so it sees the screen and nothing past it. */
const SEE = 210;
const SEEX = 373;
/** What the kid does next (decided every 0.2 s), exported so a recorder can drive the real game with the same choices. */
export function kidDecide(d: Deep): { inp: DeepInput; saw: boolean } {
  const me = d.me, dist = (q: Thing) => Math.hypot(q.x - me.x, q.y - me.y); let inp: DeepInput;
  /* round 44: once the game shows it is being swallowed (the violet throb and "Swim away from it!"), the kid swims straight away from that side */
  if ((me.drain ?? 0) > 0) { const a = (me.drainA ?? 0) + Math.PI + (Math.random() - 0.5) * 0.7; return { inp: { dx: Math.cos(a), dy: Math.sin(a), dash: Math.random() < 0.3 }, saw: false }; }
  /* round 48: a giant animal on screen: the kid swims away from its mouth */ if (d.giant) { const g = d.giant, mx = g.x + Math.cos(g.a) * g.L * 0.44, my = g.y + Math.sin(g.a) * g.L * 0.44, q = Math.hypot(me.x - mx, me.y - my); if (q < 700) { const a = Math.atan2(me.y - my, me.x - mx) + (Math.random() - 0.5) * 0.6; return { inp: { dx: Math.cos(a), dy: Math.sin(a), dash: q < 300 && Math.random() < 0.4 }, saw: false }; } }
  const h = d.things.filter((q) => q.k === 'didi' && q.r > 20 && q.hp > 0 && Math.abs(q.x - me.x) < d.view[0] && Math.abs(q.y - me.y) < d.view[1]).sort((a, b) => dist(a) - dist(b))[0];
  if (!h) return { inp: pilot(d, 0.6), saw: false };
  const hx = Math.cos(h.a), hy = Math.sin(h.a), rx = me.x - h.x, ry = me.y - h.y, q = Math.hypot(rx, ry) || 1, ahead = (hx * rx + hy * ry) / q;
  let gx: number, gy: number; if (ahead > 0.2) { const side = hx * ry - hy * rx > 0 ? 1 : -1; gx = h.x - hy * side * (h.r + me.r + 50) - hx * 20; gy = h.y + hx * side * (h.r + me.r + 50) - hy * 20; } else { gx = h.x - hx * (h.r + me.r * 0.6); gy = h.y - hy * (h.r + me.r * 0.6); }
  const a = Math.atan2(gy - me.y, gx - me.x) + (Math.random() - 0.5) * 0.7, lg = h.lg ?? 0, lunging = lg > DIDI.wind - 0.2 && lg < DIDI.wind + DIDI.strike;
  inp = { dx: Math.cos(a), dy: Math.sin(a), dash: ahead > 0.5 && q < 170 && lunging && Math.random() < 0.5 };
  return { inp, saw: true };
}
/** Is a thing on the kid's screen (the box above)? */
export const onScreen = (d: Deep, q: Thing) => Math.abs(q.x - d.me.x) < d.view[0] && Math.abs(q.y - d.me.y) < d.view[1];
export interface KidCell { kids: number; met: number; killedOne: number; kills: number; firstKill: number[]; hurt: number; deaths: number; grow: number[] }
export function kidCell(kids: number, minutes = 3): KidCell {
  const o: KidCell = { kids, met: 0, killedOne: 0, kills: 0, firstKill: [], hurt: 0, deaths: 0, grow: [] };
  for (let r = 0; r < kids; r++) {
    const d = new Deep(1); let t = 0, next = 0, inp: DeepInput = { dx: 0, dy: 0, dash: false }, first = 0, saw = false, kt = -1, kr = 0;
    while (t < minutes * 60 && !d.done) {
      if (d.fit) d.autoFit();
      if (t >= next) { next = t + 0.2; const k = kidDecide(d); inp = k.inp; if (k.saw) saw = true; }
      d.step(1 / 30, inp); t += 1 / 30;
      for (const e of d.evs) { if (e.k === 'kill') { o.kills++; if (!first) { first = t; o.firstKill.push(t); } if (kt < 0 || t - kt > 8) { kt = t; kr = d.me.r; } } if (e.k === 'hurt') o.hurt++; }
      d.evs = [];
      if (kt >= 0 && t - kt > 6 && t - kt <= 6 + 1 / 30 && d.me.r >= kr * 0.9) o.grow.push(d.me.r / kr - 1);
    }
    o.deaths += d.deaths; if (first) o.killedOne++; if (saw) o.met++;
  }
  o.firstKill.sort((a, b) => a - b); return o;
}
export const told = (o: KidCell) => `${o.kids} kids, ${(DIDI.turn)} rad/s turning: met a hunter ${o.met}, killed one ${o.killedOne} (${Math.round(100 * o.killedOne / Math.max(1, o.met))}% of those who met one), first kill median ${o.firstKill.length ? Math.round(o.firstKill[o.firstKill.length >> 1]) : '-'} s, ${(o.kills / o.kids).toFixed(2)} kills, ${(o.hurt / o.kids).toFixed(1)} bites taken and ${(o.deaths / o.kids).toFixed(2)} deaths a kid; eating a kill's spill grew the cell ${Math.round(100 * o.grow.reduce((a, b) => a + b, 0) / Math.max(1, o.grow.length))}% in 6 s`;
