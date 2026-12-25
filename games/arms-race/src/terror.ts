/**
 * The terrors: things so much bigger than anything else in the water that nobody fights them. One comes in every sea after the first, and later
 * seas may bring a second. Each has one rule, says it out loud, and can be lived through unhurt. What it leaves behind is worth having.
 *   pass   a colossal filter feeder swims past and draws in the water in front of its mouth: keep away from the mouth (it swallows you whole), then follow in its wake
 *   maw    a mouth under the floor: the sand trembles where it will come up, three times
 *   arms   the same from above, under a shadow
 *   stare  the light goes, and a face looks for you: while its eyes are open, be still
 *   chase  it comes for you: swim
 * The rules are here, the pictures of them in dread.ts.
 */
import { ARMS } from './arms';
import type { PartKey } from './data';
import { live, type Input, type Sim } from './sim';

export type TerrorKey = 'pass' | 'maw' | 'arms' | 'stare' | 'chase';
export const TERRORS: TerrorKey[] = ['pass', 'maw', 'arms', 'stare', 'chase'];
/** wait: between two blows. warn: where it will land is marked. hit: it is there. back: it draws back. */
export interface Terror { k: TerrorKey; t: number; x: number; y: number; side: 1 | -1; n: number; w: 'come' | 'wait' | 'warn' | 'hit' | 'back' | 'go'; wt: number; struck: boolean; hurts: number; drop: number; heed: number; /** Beating it: blows landed, seconds ridden, whether this blow has been answered, and whether it is beaten. */ beat: number; rode: number; bit: boolean; won: boolean }
export type TerrorEv = { k: 'terror'; what: TerrorKey; on: 'come' | 'warn' | 'strike' | 'got' | 'gone' | 'blow'; x: number; y: number; dna?: number; clean?: boolean; won?: boolean };
/** What beating each leaves, and how it is done. */
export const TROPHY: Record<TerrorKey, PartKey> = { pass: 'sieve', maw: 'maw', arms: 'greatarm', stare: 'lenses', chase: 'fluke' };
export const HOW: Record<TerrorKey, string> = { pass: 'Or ride on its back until it lets you go.', maw: 'Or bite its lip as it sinks back, three times.', arms: 'Or bite them as they draw back, three times.', stare: 'Or blind it as its eyes open: a shock or a cloud of ink.', chase: 'Or turn, and meet its mouth at a dash with a weapon in front, three times.' };
export const BEATEN: Record<TerrorKey, number> = { pass: 5, maw: 3, arms: 3, stare: 2, chase: 3 };

const { abs, atan2, cos, hypot, max, min, sin, PI } = Math
/** T110 (round 111): read Math.random at each call, not a copy taken at load, so a seed set later (tests, tools/tick86.cjs) reaches the sim */
const random = () => Math.random(), TOP = -1500, FLOOR = 1500;
/** How long the passing one is, how far off its mouth is felt, and how wide the two that strike are. */
export const LONG = 3000, PULL = 820, WIDE = { maw: 185, arms: 165 }, GRACE = 0.6, STILL = 75;
const MOUTH = { u: 0.17, v: 0.1 }, SHORE = 7, clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v;

export const mouthOf = (q: Terror) => q.k === 'pass' ? { x: q.x + q.side * LONG * MOUTH.u, y: q.y + LONG * 0.44 * MOUTH.v } : { x: q.x, y: q.y };
/** How much of its blow has come out, 0 to 1. */
export const out = (q: Terror) => q.w === 'hit' ? clamp(q.wt / 0.2, 0, 1) : q.w === 'back' ? 1 - clamp(q.wt / 0.9, 0, 1) : 0;
/** Are its eyes open, and for how long? */
export const eyes = (q: Terror) => q.k === 'stare' && q.w === 'hit' ? q.wt : 0;

export function startTerror(s: Sim, k?: TerrorKey) {
  const me = s.me, open = TERRORS.filter((q) => !(q === 'stare' && (s.tier === SHORE || s.T.water.lid))), fresh = open.filter((q) => !s.terrors.includes(q)), from = fresh.length ? fresh : open.filter((q) => q !== s.terrors[s.terrors.length - 1]);
  const what = k ?? from[Math.floor(random() * from.length)], side = random() < 0.5 ? 1 : -1; s.terrors.push(what);
  s.terror = { k: what, t: 0, x: me.x - side * (what === 'pass' ? LONG / 2 + 2000 : what === 'chase' ? 1250 : 0), y: what === 'pass' ? clamp(me.y - 120, TOP + 800, FLOOR - 800) : me.y, side, n: 0, w: 'come', wt: 0, struck: false, hurts: 0, drop: 0, heed: random(), beat: 0, rode: 0, bit: false, won: false };
  s.evs.push({ k: 'terror', what, on: 'come', x: s.terror.x, y: s.terror.y });
}
/** It got you: a good third of your health, once a blow. Twice is enough for it. */
function got(s: Sim, q: Terror, a: number) {
  const me = s.me; if (me.hurt > 0 || q.struck) return; q.struck = true; const level = s.run?.level ?? (s.diff === 'easy' ? 0 : 1), n = me.st.hp * (level === 0 ? 0.2 : 0.36);
  s.hurt(me, n / (s.D.hurt * (me.st.hunts ? 1 : 0.75)), NAME[q.k], me.x - cos(a) * 60, me.y - sin(a) * 60, false); if (me.hurt <= 0) return;
  q.hurts++; me.hurt = max(me.hurt, 1.3); me.vx += cos(a) * 700; me.vy += sin(a) * 700; s.evs.push({ k: 'terror', what: q.k, on: 'got', x: me.x, y: me.y });
}
/** Into the mouth of the passing one: nothing comes back out. */
function swallow(s: Sim, q: Terror) { const me = s.me; if (s.deadT > 0 || !me.alive) return; q.struck = true; q.hurts++; s.evs.push({ k: 'terror', what: q.k, on: 'got', x: me.x, y: me.y }); me.hurt = 0; s.hurt(me, me.st.hp * 1000, NAME[q.k], me.x, me.y, false); }
export const NAME: Record<TerrorKey, string> = { pass: 'the enormous mouth', maw: 'the thing under the sand', arms: 'the arms from above', stare: 'the thing in the dark', chase: 'the enormous hunter' };

/** When the next one may come: never into a birth, a giant's fight, a mudslide or a swim ashore. */
export function stepTerror(s: Sim, dt: number) {
  const q = s.terror; if (!q) {
    if (s.tier < 1 || s.deadT > 0 || s.zoomLeft < 1 || s.mate || s.shore || s.slide || s.quiet > 0 || s.done || s.growth < s.need * 0.3) return;
    if ((s.terrorIn -= dt) > 0 || s.npcs.some((n) => n.apex && hypot(n.x - s.me.x, n.y - s.me.y) < 1300)) return;
    s.terrorIn = s.tier >= 5 ? 130 + random() * 50 : 260; startTerror(s); return;
  }
  const me = s.me; if (s.deadT > 0 || s.mate || s.zoomLeft < 1) { s.terror = null; s.evs.push({ k: 'terror', what: q.k, on: 'gone', x: q.x, y: q.y }); return; }
  q.t += dt; q.wt += dt; const go = (w: Terror['w']) => { q.w = w; q.wt = 0; };
  // Everything else has the sense to be afraid.
  const runs = q.k === 'pass' || q.k === 'chase'; for (const n of s.npcs) { if (n.b.life === 'fixed' || n.frozen) continue; n.peace = max(n.peace, 1.2); if (n.state !== 'tired') n.state = 'calm'; if (runs) n.vx += q.side * 520 * dt; }
  if (q.k === 'pass') pass(s, q, dt, go); else if (q.k === 'chase') chase(s, q, dt, go); else if (q.k === 'stare') stare(s, q, go); else strike(s, q, go);
  if (s.deadT > 0) { s.terror = null; s.evs.push({ k: 'terror', what: q.k, on: 'gone', x: q.x, y: q.y }); return; }
  if (q.w === 'go' && q.wt > (runs ? 0.1 : 1.6)) {
    const clean = !q.hurts, dna = Math.round((10 + 6 * s.tier) * (clean ? 1 : 0.4) * (q.won ? 2 : 1)); s.terror = null; s.dna += dna; s.lived++; if (q.won) { s.beaten.push(q.k); if (s.parts.has(TROPHY[q.k])) s.dna += 40; else s.learn(TROPHY[q.k], me.x, me.y); }
    if (clean) s.moult(); s.checkGrow(); s.evs.push({ k: 'terror', what: q.k, on: 'gone', x: me.x, y: me.y, dna, clean, won: q.won });
  }
}
type Go = (w: Terror['w']) => void;
function pass(s: Sim, q: Terror, dt: number, go: Go) {
  const me = s.me; q.x += q.side * 330 * dt; q.y += clamp(me.y - 60 - q.y, -1, 1) * 34 * dt; q.y = clamp(q.y, TOP + 700, FLOOR - 700);
  // Riding it: on its back, behind the head, it cannot reach you.
  const along = (me.x - q.x) * q.side, top = me.y - q.y; if (q.w === 'hit' && along > -LONG * 0.42 && along < LONG * 0.1 && top > -520 && top < -110) { q.rode += dt; const k = q.side * 330 * dt; me.x += k; for (const p of me.spine) p.x += k; if (q.rode >= BEATEN.pass) won(s, q, go); else if (q.rode - dt < Math.floor(q.rode)) blow(s, q); }
  const m = mouthOf(q), dx = m.x - me.x, dy = m.y - me.y, d = hypot(dx, dy) || 1; if (q.w === 'come' && d < 1500) { go('hit'); s.evs.push({ k: 'terror', what: 'pass', on: 'warn', x: m.x, y: m.y }); }
  // Its mouth swallows whole (Collins, Dec 21 2026: "if that giant is covering the entire screen you would be dead ... the point of those
  // sorts of encounters is avoiding them"). It used to take a third of your health once and then let you sit in its mouth unhurt.
  if (d < PULL && -dx * q.side > -200) { const f = 1500 * (1 - d / PULL) ** 1.2; me.vx += dx / d * f * dt; me.vy += dy / d * f * dt; if (d < 190) swallow(s, q); }
  for (const n of s.npcs) { const e = hypot(n.x - m.x, n.y - m.y); if (n.b.life === 'fixed' || n.apex || e > PULL) continue; if (e < 200) { n.hp = 0; n.len *= 0.01; } else { n.vx += (m.x - n.x) / e * 1300 * dt; n.vy += (m.y - n.y) / e * 1300 * dt; } }
  for (const f of s.food) { const e = hypot(f.x - m.x, f.y - m.y); if (f.kind === 'part' || f.kind === 'mat' || e > PULL) continue; if (e < 150) f.life = 0; else { f.x += (m.x - f.x) / e * 420 * dt; f.y += (m.y - f.y) / e * 420 * dt; } }
  // What a mouth that size lets slip.
  if ((q.drop -= dt) <= 0 && q.w === 'hit') { q.drop = 0.34; const x = q.x - q.side * LONG * (0.2 + random() * 0.3), y = q.y + (random() - 0.5) * 700; s.addFood(me.st.meat && (!me.st.plant || random() < 0.5) ? 'meat' : 'plankton', x, clamp(y, TOP + 100, FLOOR - 60), { r: 16, life: 30, val: 2 + s.tier * 0.5, vy: 12 }); }
  if (q.w !== 'go' && (q.x - me.x) * q.side > LONG / 2 + 1100) go('go');
}
function strike(s: Sim, q: Terror, go: Go) {
  const me = s.me, up = q.k === 'maw', wide = WIDE[q.k as 'maw' | 'arms'];
  if (q.w === 'come') { if (q.wt > 2.6) go('warn'); }
  else if (q.w === 'wait') { if (q.wt > 1) go('warn'); }
  else if (q.w === 'warn') {
    if (q.wt < 0.6) { q.x = me.x; q.y = up ? max(FLOOR - 1700, min(FLOOR - 320, me.y - 90)) : min(FLOOR - 40, max(TOP + 320, me.y + 90)); q.drop = 0; } else if (!q.drop) { q.drop = 1; s.evs.push({ k: 'terror', what: q.k, on: 'warn', x: q.x, y: q.y }); }
    if (q.wt > 1.55) { go('hit'); q.struck = q.bit = false; s.evs.push({ k: 'terror', what: q.k, on: 'strike', x: q.x, y: q.y }); }
  } else if (q.w === 'hit') {
    const end = up ? FLOOR - (FLOOR - q.y) * out(q) : TOP + (q.y - TOP) * out(q), inside = (x: number, y: number) => abs(x - q.x) < wide && (up ? y > end : y < end);
    if (q.wt < 0.5) { if (inside(me.x, me.y) || inside(me.spine[6].x, me.spine[6].y)) got(s, q, me.x < q.x ? PI : 0); for (const n of s.npcs) if (n.b.life !== 'fixed' && !n.apex && n.hp > 0 && inside(n.x, n.y)) s.harm(n, 99, false, up ? -PI / 2 : PI / 2); }
    if (q.wt > 0.62) { q.n++; go('back'); if (up) for (let i = 0; i < 3; i++) s.addFood(me.st.plant && i ? 'algae' : me.st.meat ? 'meat' : 'algae', q.x + (random() - 0.5) * 420, FLOOR - 130 - random() * 260, { r: 14, life: 30, vy: 14 }); }
  } else if (q.w === 'back' && !q.bit && q.wt < 0.8) {
    const end = up ? FLOOR - (FLOOR - q.y) * out(q) : TOP + (q.y - TOP) * out(q), h = me.spine[0], lip = up ? h.y > end - 80 && h.y < end + 160 : h.y < end + 80 && h.y > end - 160;
    if (abs(h.x - q.x) < wide + 40 && lip) { q.bit = true; q.beat++; blow(s, q); if (q.beat >= BEATEN[q.k]) won(s, q, go); }
  }
  if (q.w === 'back' && q.wt > 0.9) go(q.n >= 3 || q.hurts >= 2 ? 'go' : 'wait');
}
function stare(s: Sim, q: Terror, go: Go) {
  const me = s.me; if (q.w === 'come') { if (q.wt > 4) { go('hit'); s.evs.push({ k: 'terror', what: 'stare', on: 'warn', x: me.x, y: me.y }); } }
  else if (q.w === 'hit') { if (q.wt < 1.2 && !q.bit && (me.shockT > 0 || s.time - s.inkAt < 0.5)) { q.bit = true; q.beat++; blow(s, q); q.wt = max(q.wt, 2.6); if (q.beat >= BEATEN.stare) { won(s, q, go); return; } } if (q.wt > GRACE && !q.struck && !q.bit && (me.dashT > 0 || hypot(me.vx, me.vy) > STILL)) { got(s, q, random() * 2 * PI); if (q.struck) { s.evs.push({ k: 'terror', what: 'stare', on: 'strike', x: me.x, y: me.y }); q.wt = max(q.wt, 2.4); } } if (q.wt > 3) { q.n++; go('wait'); } }
  else if (q.w === 'wait') { if (q.n >= 3 || q.hurts >= 2) go('go'); else if (q.wt > 2.4) { q.struck = q.bit = false; go('hit'); s.evs.push({ k: 'terror', what: 'stare', on: 'warn', x: me.x, y: me.y }); } }
}
function chase(s: Sim, q: Terror, dt: number, go: Go) {
  const me = s.me, gap = (me.x - q.x) * q.side; if (q.w === 'come' && q.wt > 1.4) { go('hit'); s.evs.push({ k: 'terror', what: 'chase', on: 'warn', x: q.x, y: q.y }); }
  const late = q.t > 12, v = late ? 60 : q.w === 'come' ? 120 : gap > 430 ? me.st.speed * 1.5 : me.st.speed * (0.9 + 0.1 * sin(q.t * 1.7));
  q.x += q.side * v * dt; q.y += clamp((me.y - q.y) / 120, -1, 1) * (late ? 0 : me.st.speed * 0.5) * dt; q.y = clamp(q.y, TOP + 350, FLOOR - 330);
  if (q.w === 'hit' && !late) {
    const d = hypot(me.x - q.x, me.y - q.y); if (d < 230 && me.dashT > 0 && (me.vx * -q.side) > 0 && armed(s)) { q.beat++; q.x -= q.side * 700; me.vx = q.side * 300; me.hurt = max(me.hurt, 0.8); blow(s, q); if (q.beat >= BEATEN.chase) won(s, q, go); } else if (d < 210) { got(s, q, q.side > 0 ? 0 : PI); if (q.struck) { me.vx += q.side * 500; q.x -= q.side * 420; q.drop = 1.5; s.evs.push({ k: 'terror', what: 'chase', on: 'strike', x: me.x, y: me.y }); } }
    if (q.struck && (q.drop -= dt) <= 0) q.struck = false;
    for (const n of s.npcs) if (n.b.life !== 'fixed' && !n.apex && n.hp > 0 && hypot(n.x - q.x, n.y - q.y) < 230) s.harm(n, 99, false, 0);
  }
  // Out of breath, or you are past its eye: it cannot turn.
  if (q.w !== 'go' && (q.hurts >= 2 || q.t > 14.5 || gap < -450)) go('go');
}

/** Something sharp at the front: a weapon, or spines near the nose. */
const armed = (s: Sim) => live(s.me.g).some((p) => p.s > 0.7 && (p.k === 'spine' || p.k === 'greatarm' || (ARMS[p.k] && ['front', 'ram', 'dash'].includes(ARMS[p.k]!.way))));
function blow(s: Sim, q: Terror) { s.evs.push({ k: 'terror', what: q.k, on: 'blow', x: s.me.x, y: s.me.y }); }
function won(s: Sim, q: Terror, go: Go) { q.won = true; go('go'); }
/** What somebody who has understood would do, for the bots. null: carry on. */
export function sense(s: Sim): Input | null {
  const q = s.terror, me = s.me; if (!q || q.w === 'go') return null; const to = (dx: number, dy: number, dash = false): Input => ({ dx, dy, dash, shock: false });
  if (q.k === 'stare') return q.w === 'hit' || (q.w === 'wait' && q.wt > 2) || (q.w === 'come' && q.wt > 3.6) ? to(0, 0) : null;
  if (q.k === 'chase') return to(q.side, me.y > FLOOR - 400 ? -0.3 : me.y < TOP + 400 ? 0.3 : 0, hypot(me.x - q.x, me.y - q.y) < 480);
  if (q.k === 'pass') { const m = mouthOf(q), d = hypot(m.x - me.x, m.y - me.y); if (d > 1250 || (m.x - me.x) * q.side > 420) return null; const up = me.y < m.y ? -1 : 1, room = up < 0 ? me.y > TOP + 250 : me.y < FLOOR - 150; return to(-q.side * 0.35, room ? up : -up, d < 520); }
  if (q.w === 'warn' || q.w === 'hit') { const a = me.x === q.x ? 1 : Math.sign(me.x - q.x), b = q.wt < 0.6 ? 1 : abs(me.vx) > 60 ? Math.sign(me.vx) : a; return to(b, 0, q.w === 'warn' && q.wt > 0.75 && abs(me.x - q.x) < 260); }
  return null;
}
