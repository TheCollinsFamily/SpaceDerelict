/**
 * Arms Race: the rules and the sea. No drawing and no browser in here, so the bots in tests/ play exactly this game.
 * World units: the player's body is about 100 long at the start of a stretch of time and 150 at its end; then the world is
 * rescaled round it (grow()), and what hunted it becomes food.
 */
import { BEAST, Beast, NEED, PART, PLAN, PlanKey, PartKey, RATIO, RIGS, TIERS } from './data';

export const VIEW_H = 900, TOP = -1500, FLOOR = 1500, RANGE = 1900;
const { PI, sin, cos, hypot, abs, min, max, atan2, random, floor, pow, sign } = Math;
export const clamp = (v: number, a: number, b: number) => max(a, min(b, v));
const rnd = (a: number, b: number) => a + random() * (b - a);
const pick = <T,>(a: readonly T[]): T => a[floor(random() * a.length)];
export const angDiff = (a: number, b: number) => { let d = (a - b) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return d; };

// ── The body ─────────────────────────────────────────────────────────────────
/** A part on the body: s runs 0 (tail tip) to 1 (snout), side -1 back, +1 belly. rot is added to the way the skin faces there. */
export interface Placed { k: PartKey; s: number; side: -1 | 1; rot: number; size: number }
export interface Genome { plan: PlanKey; hue: number; len: number; girth: number[]; parts: Placed[] }
export const newGenome = (plan: PlanKey, mouth: PartKey): Genome => ({
  plan, hue: 0, len: 1, girth: [1, 1, 1, 1, 1],
  parts: [{ k: mouth, s: 0.97, side: 1, rot: 0, size: 1 }, { k: 'tail', s: 0.02, side: -1, rot: 0, size: 1 }],
});
export const cloneGenome = (g: Genome): Genome => JSON.parse(JSON.stringify(g));
export const rigKey = (g: Genome, tier: number) => g.plan + (tier >= 4 ? '3' : '2');
/** How many parts a body of this size can carry. */
export const capacity = (tier: number) => 6 + tier * 2;
export const genomeCost = (g: Genome) => g.parts.reduce((a, p) => a + PART[p.k].cost, 0);
export const girthAt = (g: Genome, s: number) => { const x = clamp(s, 0, 1) * 4, i = min(3, floor(x)); return g.girth[i] + (g.girth[i + 1] - g.girth[i]) * (x - i); };
/** Distance from the middle line to the skin, as a share of body length. */
export function skin(g: Genome, tier: number, s: number, side: number) {
  const r = RIGS[rigKey(g, tier)], x = clamp(s, 0, 1) * 16, i = min(15, floor(x)), f = x - i, a = side < 0 ? r.top : r.bot;
  const v = a[i] + (a[i + 1] - a[i]) * f;
  return (side < 0 ? 0.5 - v : v - 0.5) * (r.h / r.w) * girthAt(g, s) / g.len;
}

export interface Stats { speed: number; turn: number; sight: number; smell: number; hp: number; breath: number; breathBack: number; dash: number; bite: number; plant: boolean; meat: boolean; spines: number; plates: number; shock: number; venom: number; drag: number; girth: number }
export function stats(g: Genome, tier: number): Stats {
  const n = (k: PartKey) => g.parts.filter((p) => p.k === k).length;
  const dim = (c: number, r = 0.6) => (1 - pow(r, c)) / (1 - r);
  let thrust = 0;
  for (const p of g.parts) if (p.k === 'tail') thrust += (p.s < 0.34 ? 1 : 0.35) * p.size;
  const spines = n('spine'), plates = n('plate'), flaps = n('flaps'), gills = n('gill'), jets = n('siphon');
  const girth = g.girth.reduce((a, v) => a + v, 0) / 5 * (0.5 + 0.5 * g.len);
  const drag = spines * 0.018 + plates * 0.035 + (girth - 1) * 0.3;
  const speed = (150 + 48 * dim(thrust) + 14 * dim(flaps)) * (g.plan === 'back' ? 1.12 : 1) * clamp(1 - drag, 0.55, 1.15);
  const mouths = g.parts.filter((p) => PART[p.k].group === 'Mouths');
  return {
    speed, turn: 2.7 + 0.8 * dim(flaps) - (g.len - 1) * 1.6, sight: [300, 560, 760, 900][min(3, n('eye'))], smell: [0, 1500, 2100][min(2, n('feeler'))],
    hp: 6 + tier + (g.plan === 'lobo' ? 2 : 0) + Math.round((girth - 1) * 6), breath: 1, breathBack: (0.16 + 0.07 * dim(gills)) * (g.plan === 'tent' ? 1.4 : 1),
    dash: 2.05 + 0.4 * dim(jets), bite: g.plan === 'claw' ? 1.25 : 1,
    plant: mouths.some((p) => PART[p.k].plant), meat: mouths.some((p) => PART[p.k].meat),
    spines, plates, shock: n('shock'), venom: n('venom'), drag, girth,
  };
}

// ── Things in the water ──────────────────────────────────────────────────────
export interface V { x: number; y: number }
export const NODES = 14;
/** A body made of parts: the player, its mate, its brood. (x, y) is the snout; spine[0] the snout, the last one the tail. */
export interface Body { x: number; y: number; a: number; vx: number; vy: number; roll: number; len: number; g: Genome; st: Stats; hp: number; spine: V[]; phase: number; hurt: number; bite: number; cool: Record<number, number>; dashT: number; breath: number; charge: number; shockT: number; stun: number; poison: number; born: number; target?: V; alive: boolean }
export interface Npc { id: number; b: Beast; x: number; y: number; a: number; vx: number; vy: number; roll: number; len: number; hp: number; max: number; phase: number; state: 'calm' | 'flee' | 'hunt' | 'lunge' | 'tired'; t: number; hurt: number; stun: number; poison: number; bite: number; apex: boolean; tx: number; ty: number; peace: number; prey?: Npc; seen: number; frozen: boolean }
export interface Food { id: number; kind: 'algae' | 'plankton' | 'mat' | 'meat' | 'part'; x: number; y: number; vx: number; vy: number; r: number; val: number; a: number; spin: number; life: number; beast?: string; slice?: number; part?: PartKey; left?: number }
export interface Cloud { x: number; y: number; r: number; t: number }
export type Ev =
  | { k: 'eat'; x: number; y: number; food: Food['kind']; val: number } | { k: 'bite'; x: number; y: number; n: number; by: 'you' | 'other'; clink?: boolean; blood: string }
  | { k: 'kill'; x: number; y: number; b: Beast; len: number; a: number; mine: boolean; apex: boolean } | { k: 'part'; part: PartKey; x: number; y: number } | { k: 'log'; b: Beast }
  | { k: 'hurt'; x: number; y: number; n: number; by: string } | { k: 'block'; x: number; y: number } | { k: 'dash' } | { k: 'shock'; x: number; y: number; r: number } | { k: 'die'; by: string; lost: number; swap: boolean }
  | { k: 'grow'; tier: number } | { k: 'call' } | { k: 'mate' } | { k: 'alarm'; b: Beast } | { k: 'event'; what: 'carcass' | 'slide' | 'bloom' } | { k: 'shore' } | { k: 'end' };
export interface Snap { tier: number; gen: number; g: Genome }
export type Difficulty = 'easy' | 'normal' | 'hard';
export interface Input { dx: number; dy: number; dash: boolean; shock: boolean }
export interface Save { v: 1; g: Genome; tier: number; growth: number; dna: number; banked: number; gen: number; parts: PartKey[]; log: Record<string, number>; hist: Snap[]; diff: Difficulty; time: number; plant: number; meat: number; kills: number; deaths: number; done: boolean }

const DIFF = { easy: { hurt: 0.5, speed: 0.88, lose: 0 }, normal: { hurt: 1, speed: 1, lose: 0.5 }, hard: { hurt: 1.5, speed: 1.1, lose: 1 } } as const;
let ids = 1;

export class Sim {
  tier = 0; growth = 0; dna = 0; banked = 0; gen = 1; time = 0; plant = 0; meat = 0; kills = 0; deaths = 0; done = false; diff: Difficulty = 'normal';
  parts = new Set<PartKey>(); log: Record<string, number> = {}; hist: Snap[] = [];
  me: Body; mate: Body | null = null; brood: Body[] = []; npcs: Npc[] = []; food: Food[] = []; clouds: Cloud[] = []; evs: Ev[] = [];
  /** Rescaling after growing: what is still to be shrunk (1 = nothing). */
  zoomLeft = 1; anoxia = FLOOR + 400; slide: { t: number; top: number } | null = null; nextEvent = 45; moultT = 30; deadT = 0; shore = false; spawnT = 0; foodT = 0; quiet = 0;

  constructor(g: Genome, diff: Difficulty) {
    this.diff = diff; this.me = this.body(g, 0, 300, 100);
    for (const p of g.parts) this.parts.add(p.k);
    this.hist.push({ tier: 0, gen: 1, g: cloneGenome(g) });
    this.populate(true);
    // Something to bite, and something to graze, within sight of a body that has no eyes yet.
    for (let i = 0; i < 5; i++) this.spawn('saccorhytus', 170 + i * 45, 210 + (i % 3) * 80);
    for (let i = 0; i < 4; i++) this.addFood('algae', 120 + i * 34, 400 + (i % 2) * 30);
  }
  static load(s: Save): Sim {
    const m = new Sim(s.g, s.diff);
    Object.assign(m, { tier: s.tier, growth: s.growth, dna: s.dna, banked: s.banked, gen: s.gen, log: s.log, hist: s.hist, time: s.time, plant: s.plant, meat: s.meat, kills: s.kills, deaths: s.deaths, done: s.done });
    m.parts = new Set(s.parts); m.me = m.body(s.g, 0, 300, m.size()); m.npcs = []; m.food = []; m.populate(true); m.shore = !s.done && m.growth >= NEED[7] && m.tier === 7;
    return m;
  }
  save(): Save { return { v: 1, g: this.me.g, tier: this.tier, growth: this.growth, dna: this.dna, banked: this.banked, gen: this.gen, parts: [...this.parts], log: this.log, hist: this.hist, diff: this.diff, time: this.time, plant: this.plant, meat: this.meat, kills: this.kills, deaths: this.deaths, done: this.done }; }

  size() { return 100 + 50 * clamp(this.growth / NEED[this.tier], 0, 1); }
  /** The animal's real length now, in centimetres. */
  cm() { const t = TIERS[this.tier].cm, n = TIERS[this.tier + 1]?.cm ?? 62; return t * pow(n / t, clamp(this.growth / NEED[this.tier], 0, 1)); }
  body(g: Genome, x: number, y: number, len: number): Body {
    const st = stats(g, this.tier ?? 0);
    return { x, y, a: 0, vx: 0, vy: 0, roll: 1, len: len * g.len, g, st, hp: st.hp, spine: Array.from({ length: NODES }, (_, i) => ({ x: x - i * len * g.len / (NODES - 1), y })), phase: rnd(0, 6), hurt: 0, bite: 0, cool: {}, dashT: 0, breath: 1, charge: 1, shockT: 0, stun: 0, poison: 0, born: this.time ?? 0, alive: true };
  }
  /** Where a point of a body is in the water, and which way its skin faces there. */
  at(c: Body, s: number, side: number, out = 1): V & { a: number; n: number } {
    const f = clamp(1 - s, 0, 1) * (NODES - 1), i = min(NODES - 2, floor(f)), k = f - i, p = c.spine[i], q = c.spine[i + 1];
    const a = atan2(p.y - q.y, p.x - q.x), off = skin(c.g, this.tier, s, side) * c.len * out * side * c.roll;
    const nx = -sin(a), ny = cos(a);
    return { x: p.x + (q.x - p.x) * k + nx * off, y: p.y + (q.y - p.y) * k + ny * off, a, n: a + side * sign(c.roll || 1) * PI / 2 };
  }

  // ── Filling the sea ───────────────────────────────────────────────────────
  /** How long an animal is drawn beside the player: its real size, gently squeezed so a stretch of time holds both prey and giants. */
  static len(b: Beast, tier: number) { return 112 * clamp(pow(b.cm / TIERS[tier].cm, 0.6), 0.34, 4.6); }
  spawn(id: string, x?: number, y?: number, apex = false): Npc {
    const b = BEAST[id], t = this.tier;
    let len = Sim.len(b, t) * rnd(0.9, 1.1);
    if (apex) len = max(len, 330);
    if (TIERS[t].small.includes(id)) len = min(len, 62) * rnd(0.85, 1.1);
    else if (TIERS[t].hunters.includes(id)) len = clamp(len, 115, 230);
    else if (!apex) len = clamp(len, 70, 300);
    const ang = rnd(0, 2 * PI), d = rnd(RANGE * 0.62, RANGE * 0.95);
    const X = x ?? this.me.x + cos(ang) * d, low = b.life === 'crawl' || b.life === 'fixed';
    const Y = y ?? (low ? FLOOR - len * (b.life === 'fixed' ? 0.35 : RATIO[id] * 0.4) : clamp(this.me.y + sin(ang) * d, TOP + 150, FLOOR - 160));
    const hp = apex ? 16 + t * 4 : b.life === 'fixed' ? 3 + t * 0.6 : max(1, Math.round(pow(len / 100, 1.5) * (2.6 + t * 0.55)));
    const n: Npc = { id: ids++, b, x: X, y: Y, a: random() < 0.5 ? 0 : PI, vx: 0, vy: 0, roll: 1, len, hp, max: hp, phase: rnd(0, 9), state: 'calm', t: rnd(0, 3), hurt: 0, stun: 0, poison: 0, bite: 0, apex, tx: X, ty: Y, peace: 0, seen: 0, frozen: false };
    n.roll = cos(n.a) >= 0 ? 1 : -1; this.npcs.push(n); return n;
  }
  addFood(kind: Food['kind'], x: number, y: number, o: Partial<Food> = {}) {
    const val = { algae: 1.5, plankton: 1, mat: 3, meat: 3, part: 0 }[kind];
    const f: Food = { id: ids++, kind, x, y, vx: 0, vy: 0, r: { algae: 13, plankton: 7, mat: 34, meat: 14, part: 22 }[kind], val, a: rnd(0, 6), spin: rnd(-0.6, 0.6), life: 1e9, ...o };
    this.food.push(f); return f;
  }
  populate(all = false) {
    const t = TIERS[this.tier], me = this.me, count = (f: (n: Npc) => boolean) => this.npcs.filter(f).length;
    const want = (n: number, have: number, go: () => void) => { for (let i = have; i < n; i++) { go(); if (!all) break; } };
    const spot = (): [number, number] | [] => { if (!all) return []; const a = rnd(0, 6.28), d = rnd(480, RANGE); return [me.x + cos(a) * d, clamp(me.y + sin(a) * d, TOP + 120, FLOOR - 140)]; };
    const put = (id: string) => { const p = spot(), b = BEAST[id]; if (p.length && (b.life === 'crawl' || b.life === 'fixed')) { const n = this.spawn(id, p[0]); return n; } return this.spawn(id, p[0], p[1]); };
    want(13, count((n) => t.small.includes(n.b.id)), () => { const id = pick(t.small), n = put(id), c = floor(rnd(1, 4)); for (let i = 0; i < c; i++) this.spawn(id, n.x + rnd(-110, 110), n.b.life === 'crawl' ? undefined : n.y + rnd(-80, 80)); });
    want(7, count((n) => t.peers.includes(n.b.id)), () => put(pick(t.peers)));
    want(this.tier === 0 ? 0 : 2 + floor(this.tier / 2), count((n) => t.hunters.includes(n.b.id) && !n.apex), () => put(pick(t.hunters)));
    want(8, count((n) => n.b.life === 'fixed'), () => put(pick(t.fixed)));
    want(1, count((n) => n.apex), () => { if (this.growth < NEED[this.tier] * 0.18 && this.quiet <= 0) return; if (this.quiet <= 0) this.spawn(t.apex, undefined, undefined, true); });
  }
  populateFood(all = false) {
    const me = this.me; let alg = 0, pl = 0, mat = 0;
    for (const f of this.food) { if (f.kind === 'algae') alg++; else if (f.kind === 'plankton') pl++; else if (f.kind === 'mat') mat++; }
    const spot = () => { const a = rnd(0, 6.28), d = all ? rnd(130, RANGE) : rnd(950, RANGE); return [me.x + cos(a) * d, clamp(me.y + sin(a) * d, TOP + 60, FLOOR - 60)]; };
    const tries = all ? 999 : 2;
    for (let i = 0; alg < 34 && i < tries; i++) { const [x, y] = spot(), c = floor(rnd(2, 5)); for (let j = 0; j < c; j++, alg++) this.addFood('algae', x + rnd(-60, 60), y + rnd(-60, 60)); }
    for (let i = 0; pl < 46 && i < tries; i++) { const [x, y] = spot(); for (let j = 0; j < 6; j++, pl++) this.addFood('plankton', x + rnd(-90, 90), y + rnd(-70, 70)); }
    for (; mat < 9; mat++) this.addFood('mat', me.x + rnd(all ? 150 : 1000, RANGE) * (random() < 0.5 ? -1 : 1), FLOOR - 16, { left: 5 });
  }

  // ── One step ──────────────────────────────────────────────────────────────
  step(dt: number, inp: Input) {
    this.time += dt;
    if (this.quiet > 0) this.quiet -= dt;
    if (this.zoomLeft < 1) this.rescale(dt);
    const me = this.me;
    if (this.deadT > 0) { this.deadT -= dt; if (this.deadT <= 0) this.rebirth(); }
    else { this.swim(me, dt, inp.dx, inp.dy, inp.dash, true); if (inp.shock) this.discharge(); this.mouths(me, dt); }
    this.stepKin(dt);
    for (const n of this.npcs) this.stepNpc(n, dt);
    this.contacts(dt);
    this.stepFood(dt);
    this.stepWorld(dt);
    this.npcs = this.npcs.filter((n) => n.hp > 0 && hypot(n.x - me.x, (n.y - me.y) * 0.8) < RANGE * 1.35);
    this.food = this.food.filter((f) => f.life > 0 && hypot(f.x - me.x, (f.y - me.y) * 0.8) < RANGE * 1.2);
    if ((this.spawnT -= dt) <= 0) { this.spawnT = 0.7; this.populate(); }
    if ((this.foodT -= dt) <= 0) { this.foodT = 0.4; this.populateFood(); }
  }

  swim(c: Body, dt: number, dx: number, dy: number, dash: boolean, mine = false) {
    const m = min(1, hypot(dx, dy)), st = c.st;
    c.hurt = max(0, c.hurt - dt); c.bite = max(0, c.bite - dt); c.stun = max(0, c.stun - dt); c.shockT = max(0, c.shockT - dt); c.charge = min(1, c.charge + dt * 0.09 * max(1, st.shock));
    for (const k in c.cool) c.cool[k] -= dt;
    if (dash && c.dashT <= 0 && c.breath >= 0.34 && c.stun <= 0 && m > 0.05) { c.dashT = 0.42; c.breath -= 0.34; if (mine) this.evs.push({ k: 'dash' }); if (st.venom) for (let i = 0; i < 3; i++) this.clouds.push({ x: c.spine[NODES - 1].x + rnd(-14, 14), y: c.spine[NODES - 1].y + rnd(-14, 14), r: 34 + st.venom * 8, t: 4 }); }
    c.dashT = max(0, c.dashT - dt); c.breath = min(1, c.breath + st.breathBack * dt);
    if (m > 0.02 && c.stun <= 0) { const d = angDiff(atan2(dy, dx), c.a); c.a += clamp(d, -st.turn * dt * (c.dashT > 0 ? 0.6 : 1.15), st.turn * dt * (c.dashT > 0 ? 0.6 : 1.15)); }
    const sp = st.speed * (c.dashT > 0 ? st.dash : m) * (c.stun > 0 ? 0.15 : 1), k = 1 - pow(0.02, dt);
    c.vx += (cos(c.a) * sp - c.vx) * k * 1.4; c.vy += (sin(c.a) * sp - c.vy) * k * 1.4;
    c.x += c.vx * dt; c.y += c.vy * dt; c.phase += dt * (3 + hypot(c.vx, c.vy) / 26);
    const pad = c.len * 0.12; if (c.y < TOP + pad) { c.y = TOP + pad; c.vy = max(0, c.vy); } if (c.y > FLOOR - pad) { c.y = FLOOR - pad; c.vy = min(0, c.vy); }
    const want = cos(c.a) > 0.15 ? 1 : cos(c.a) < -0.15 ? -1 : sign(c.roll); c.roll = clamp(c.roll + sign(want - c.roll) * dt * 7, -1, 1); if (abs(want - c.roll) < 0.1) c.roll = want;
    this.follow(c);
  }
  follow(c: Body) {
    const seg = c.len / (NODES - 1); c.spine[0].x = c.x; c.spine[0].y = c.y;
    // The first two nodes lie along the heading, so the mouth is where the player points it.
    for (let i = 1; i < NODES; i++) {
      const p = c.spine[i - 1], q = c.spine[i];
      if (i <= 2) { q.x = p.x - cos(c.a) * seg; q.y = p.y - sin(c.a) * seg; continue; }
      const prev = c.spine[i - 2], back = atan2(p.y - prev.y, p.x - prev.x); let a = atan2(q.y - p.y, q.x - p.x); const d = angDiff(a, back); if (abs(d) > 0.21) a = back + sign(d) * 0.21;
      q.x = p.x + cos(a) * seg; q.y = p.y + sin(a) * seg;
    }
  }

  /** Reach of each mouth, and what it does to what is there. */
  mouths(c: Body, dt: number) {
    const st = c.st;
    c.g.parts.forEach((p, i) => {
      const P = PART[p.k]; if (P.group !== 'Mouths') return;
      const at = this.at(c, p.s, p.side, 0.6), dir = p.s > 0.8 ? at.a : at.n, size = c.len / 110;
      const reach = { rasp: 16, comb: 26, grasp: 24, cone: 18, probo: 40 }[p.k as 'rasp'] * size * p.size;
      const x = at.x + cos(dir) * reach * 0.7, y = at.y + sin(dir) * reach * 0.7, r = reach + 8;
      for (const f of this.food) {
        if (f.life <= 0) continue; const d = hypot(f.x - x, f.y - y), plant = f.kind !== 'meat' && f.kind !== 'part';
        if (f.kind === 'part' ? d < r + f.r + 16 : (plant ? P.plant : P.meat) && d < r + f.r * 0.8 + (p.k === 'comb' && f.kind === 'plankton' ? 62 * size : 0)) {
          if (f.kind === 'mat') { if (p.k === 'comb' || (c.cool[100] ?? 0) > 0) continue; c.cool[100] = 0.3; f.left!--; if (f.left! <= 0) f.life = 0; } else f.life = 0;
          this.eat(c, f);
        }
      }
      if (!P.meat || (c.cool[i] ?? 0) > 0) return;
      for (const n of this.npcs) {
        if (n.hp <= 0 || n.frozen) continue; const hit = this.touch(n, x, y, r); if (!hit) continue;
        const behind = cos(angDiff(atan2(y - n.y, x - n.x), n.a)) < -0.35, soft = !n.b.hard || behind || p.k === 'cone' || n.stun > 0;
        const dmg = { grasp: 1.6, cone: 2.3, probo: 0.9 }[p.k as 'grasp'] * st.bite * (soft ? 1 : 0.35) * (c.dashT > 0 ? 1.35 : 1) * p.size;
        c.cool[i] = { grasp: 0.5, cone: 0.85, probo: 0.3 }[p.k as 'grasp']; c.bite = 0.22;
        this.evs.push({ k: 'bite', x, y, n: dmg, by: c === this.me ? 'you' : 'other', clink: !soft, blood: n.b.blood });
        this.harm(n, dmg, c === this.me, atan2(n.y - y, n.x - x));
        // Biting a spiny animal anywhere but the head costs something.
        if (n.b.spiny && !behind && n.hp > 0 && n.len > 90 && p.k !== 'probo' && random() < 0.4) this.hurt(c, 1, n.b.name, n.x, n.y, false);
        break;
      }
    });
  }
  eat(c: Body, f: Food) {
    if (f.kind === 'part') { if (c === this.me && f.part) this.learn(f.part, f.x, f.y); return; }
    if (c !== this.me) return;
    this.gain(f.val, f.kind === 'meat'); this.evs.push({ k: 'eat', x: f.x, y: f.y, food: f.kind, val: f.val });
    c.hp = min(c.st.hp, c.hp + f.val * 0.12);
  }
  gain(v: number, meat: boolean) { this.dna += v; if (meat) this.meat += v; else this.plant += v; if (this.zoomLeft >= 1) this.growth += v; this.checkGrow(); }
  learn(p: PartKey, x: number, y: number) { if (this.parts.has(p)) { this.dna += 8; return; } this.parts.add(p); this.evs.push({ k: 'part', part: p, x, y }); }

  /** Circles along an animal: does a circle at (x, y) touch it? */
  touch(n: Npc, x: number, y: number, r: number): boolean {
    if (abs(n.x - x) > n.len || abs(n.y - y) > n.len) return false;
    const h = n.len * RATIO[n.b.id], tall = h > n.len, R = min(h, n.len) * 0.4, span = abs(n.len - h) / 2, ax = tall ? 0 : cos(n.a), ay = tall ? 1 : sin(n.a), c = max(1, Math.ceil(span / max(6, R)));
    for (let i = -c; i <= c; i++) { const o = span * i / c, k = abs(i) === c && c > 1 ? 0.65 : 1; if (hypot(n.x + ax * o - x, n.y + ay * o - y) < R * k + r) return true; }
    return false;
  }
  harm(n: Npc, dmg: number, mine: boolean, dir: number) {
    n.hp -= dmg; n.hurt = 0.25; n.peace = 0; n.seen = 3;
    if (n.b.life !== 'fixed') { const push = 60 / (n.len / 90); n.vx += cos(dir) * push; n.vy += sin(dir) * push; if (n.b.hunts) { if (n.state !== 'lunge') { n.state = n.hp < n.max * 0.22 && !n.apex ? 'flee' : 'hunt'; n.t = 4; } } else { n.state = 'flee'; n.t = 4; } }
    if (n.hp > 0) return;
    n.hp = 0; this.evs.push({ k: 'kill', x: n.x, y: n.y, b: n.b, len: n.len, a: n.a, mine, apex: n.apex });
    const c = clamp(Math.round(n.len / 30), 1, n.apex ? 16 : 8);
    for (let i = 0; i < c; i++) { const o = (i + 0.5) / c - 0.5; this.addFood('meat', n.x + cos(n.a) * o * n.len * 0.8, n.y + sin(n.a) * o * n.len * 0.8, { vx: n.vx * 0.3 + rnd(-30, 30), vy: n.vy * 0.3 + rnd(-30, 30), r: clamp(n.len * 0.1, 9, 34), beast: n.b.id, slice: i / c, a: n.a, life: 40, val: n.b.life === 'fixed' ? 1 : n.apex ? 5 : n.len < 60 ? 2 : 3 }); }
    if (!mine) return;
    this.kills++;
    if (!this.log[n.b.id]) { this.dna += 5; this.evs.push({ k: 'log', b: n.b }); }
    this.log[n.b.id] = (this.log[n.b.id] ?? 0) + 1;
    const fresh = n.b.parts.filter((p) => !this.parts.has(p) && !this.food.some((f) => f.part === p));
    if (fresh.length && (n.apex || random() < (n.len < 70 ? 0.3 : 0.75))) this.addFood('part', n.x, n.y, { part: pick(fresh), vy: -20, life: 60 });
    if (n.apex) { this.dna += 25; this.quiet = 60; }
  }

  hurt(c: Body, n: number, by: string, x: number, y: number, blockable = true) {
    if (c.hurt > 0 || !c.alive || (c === this.me && (this.deadT > 0 || this.zoomLeft < 1))) return;
    const mine = c === this.me;
    if (blockable) {
      // A plate works where it is: the bite has to land near it.
      const near = c.g.parts.some((p) => { if (p.k !== 'plate') return false; const a = this.at(c, p.s, p.side); return hypot(a.x - x, a.y - y) < c.len * 0.42; });
      if ((near && random() < 0.62) || (c.g.plan === 'trilo' && random() < 0.2)) { c.hurt = 0.45; if (mine) this.evs.push({ k: 'block', x: c.x, y: c.y }); return; }
    }
    const d = n * (mine ? DIFF[this.diff].hurt : 1); c.hp -= d; c.hurt = 0.75;
    const a = atan2(c.y - y, c.x - x); c.vx += cos(a) * 190; c.vy += sin(a) * 190;
    if (mine) this.evs.push({ k: 'hurt', x: c.x, y: c.y, n: d, by });
    if (c.hp <= 0) { c.alive = false; if (mine) this.die(by); else this.scatter(c); }
  }
  scatter(c: Body) { for (let i = 0; i < 4; i++) { const p = c.spine[2 + i * 3]; this.addFood('meat', p.x, p.y, { r: 13, life: 30, vx: rnd(-25, 25), vy: rnd(-25, 25) }); } }
  die(by: string) {
    const loose = max(0, this.dna - this.banked), lost = Math.round(loose * DIFF[this.diff].lose); this.dna -= lost; this.deaths++;
    this.scatter(this.me); const swap = this.brood.some((k) => k.alive);
    this.deadT = swap ? 1.6 : 2.8; this.mate = null; this.evs.push({ k: 'die', by, lost, swap });
  }
  /** You go on as one of the brood if one still lives, or hatch from an egg somewhere quieter. */
  rebirth() {
    const k = this.brood.find((b) => b.alive);
    if (k) { this.brood = this.brood.filter((b) => b !== k); k.len = this.size() * k.g.len; k.hp = k.st.hp; k.hurt = 1.6; this.me = k; }
    else { const x = this.me.x + (random() < 0.5 ? -1 : 1) * 2600; this.me = this.body(this.me.g, x, rnd(-300, 600), this.size()); this.me.hurt = 2; this.npcs = []; this.food = []; this.populate(true); this.populateFood(true); this.npcs = this.npcs.filter((n) => !n.b.hunts || hypot(n.x - x, n.y - this.me.y) > 1000); }
  }

  stepKin(dt: number) {
    const me = this.me;
    this.brood = this.brood.filter((b) => b.alive && hypot(b.x - me.x, b.y - me.y) < RANGE * 1.5);
    this.brood.forEach((b, i) => {
      let tx = me.spine[8].x + cos(i * 2.1 + this.time * 0.3) * 150 - cos(me.a) * 60, ty = me.spine[8].y + sin(i * 2.1 + this.time * 0.3) * 120;
      const danger = this.npcs.find((n) => n.b.hunts && n.state !== 'calm' && hypot(n.x - b.x, n.y - b.y) < 320); if (danger) { tx = b.x * 2 - danger.x; ty = b.y * 2 - danger.y; }
      const d = hypot(tx - b.x, ty - b.y); this.swim(b, dt, (tx - b.x) / max(60, d) * min(1, d / 120), (ty - b.y) / max(60, d) * min(1, d / 120), !!danger && random() < 0.02); b.len = this.size() * b.g.len * 0.72;
      if (b.y > this.anoxia) this.hurt(b, 1, 'the dead water', b.x, b.y + 50, false);
    });
    const w = this.mate;
    if (w) { const d = hypot(me.x - w.x, me.y - w.y), near = d < 600; this.swim(w, dt, (near ? me.x - w.x : cos(this.time * 0.4)) / (near ? d : 3), (near ? me.y - w.y : sin(this.time * 0.6)) / (near ? d : 3), false); if (this.deadT <= 0 && me.spine.some((p) => hypot(p.x - w.x, p.y - w.y) < 70)) { this.mate = null; this.evs.push({ k: 'mate' }); } }
  }

  stepNpc(n: Npc, dt: number) {
    const b = n.b, me = this.me;
    n.phase += dt * (0.6 + hypot(n.vx, n.vy) / 130); n.hurt = max(0, n.hurt - dt); n.bite = max(0, n.bite - dt); n.stun = max(0, n.stun - dt); n.t -= dt; n.seen = max(0, n.seen - dt); n.peace = max(0, n.peace - dt);
    if (n.poison > 0) { n.poison -= dt; n.hp -= dt * 0.9; if (n.hp <= 0) { n.hp = 0.01; this.harm(n, 1, true, 0); return; } }
    if (b.life === 'fixed') return;
    if (n.stun > 0) { n.vx *= pow(0.1, dt); n.vy *= pow(0.1, dt); n.x += n.vx * dt; n.y += n.vy * dt; return; }
    const D = DIFF[this.diff], alive = this.deadT <= 0, dx = me.x - n.x, dy = me.y - n.y, d = hypot(dx, dy), sight = n.apex ? 620 : 470, mine = me.len / n.len;
    const base = clamp(95 + 45 * pow(n.len / 100, 0.3) + this.tier * 4, 70, 190);
    let tx = n.tx, ty = n.ty, sp = base * 0.45, turn = 2.2;
    if (b.hunts) {
      if (n.state === 'lunge') { sp = base * 2.35 * D.speed; turn = 0.9; tx = n.x + cos(n.a) * 100; ty = n.y + sin(n.a) * 100; if (n.t <= 0) { n.state = 'tired'; n.t = n.apex ? 1.7 : 2.1; } }
      else if (n.state === 'tired') { sp = base * 0.22; if (n.t <= 0) { n.state = 'calm'; n.t = 1; } }
      else if (n.state === 'flee') { tx = n.x - dx; ty = n.y - dy; sp = base * 1.2; if (n.t <= 0) n.state = 'calm'; }
      else if (alive && n.peace <= 0 && d < sight * (n.state === 'hunt' ? 1.5 : 1) && mine < (n.apex ? 2 : 1.5)) {
        if (n.state !== 'hunt') { n.state = 'hunt'; if (n.seen <= 0) this.evs.push({ k: 'alarm', b }); }
        n.seen = 6; const aim = me.spine[4]; tx = aim.x + me.vx * 0.25; ty = aim.y + me.vy * 0.25; sp = base * 1.06 * D.speed;
        if (d < n.len * 0.5 + 170 && abs(angDiff(atan2(ty - n.y, tx - n.x), n.a)) < 0.4) { n.state = 'lunge'; n.t = 0.55; }
      } else {
        n.state = 'calm';
        if (!n.prey || n.prey.hp <= 0 || hypot(n.prey.x - n.x, n.prey.y - n.y) > 700) n.prey = random() < dt * 0.35 ? this.npcs.find((o) => o !== n && !o.b.hunts && o.b.life !== 'fixed' && !o.b.hard && o.len < n.len * 0.8 && hypot(o.x - n.x, o.y - n.y) < 520) : undefined;
        if (n.prey) { tx = n.prey.x; ty = n.prey.y; sp = base * 1.05; n.prey.state = 'flee'; n.prey.t = 1; n.prey.tx = n.prey.x * 2 - n.x; n.prey.ty = n.prey.y * 2 - n.y; if (this.touch(n.prey, n.x + cos(n.a) * n.len * 0.45, n.y + sin(n.a) * n.len * 0.45, n.len * 0.13) && n.bite <= 0) { n.bite = 0.8; this.evs.push({ k: 'bite', x: n.prey.x, y: n.prey.y, n: 1, by: 'other', blood: n.prey.b.blood }); this.harm(n.prey, 2.5, false, n.a); n.peace = 3; } }
        else if (n.t <= 0) this.wander(n);
      }
    } else {
      const scary = alive && me.st.meat && mine > 0.55 && d < 210 + (me.dashT > 0 ? 120 : 0);
      if (scary && n.state !== 'flee') { n.state = 'flee'; n.t = 1.4; }
      if (n.state === 'flee') { if (d < 520) { tx = n.x - dx; ty = n.y - dy; } else { tx = n.tx; ty = n.ty; } sp = base * (n.len < 70 ? 1.12 : 0.92); if (n.t <= 0) { n.state = 'calm'; this.wander(n); } }
      else if (n.t <= 0) this.wander(n);
    }
    if (b.life === 'drift') { sp *= 0.5; turn = 1; }
    if (b.life === 'crawl') { const g = FLOOR - n.len * RATIO[b.id] * 0.42; if (!b.hunts || n.state === 'calm' || n.state === 'tired') ty = g + (n.state === 'flee' ? -120 : 0); else sp *= 0.95; if (!b.hunts) sp *= 0.6; if (n.y > g) { n.y = g; n.vy = min(0, n.vy); } }
    const want = atan2(clamp(ty, TOP + 60, FLOOR - 40) - n.y, tx - n.x); n.a += clamp(angDiff(want, n.a), -turn * dt, turn * dt);
    if (b.life === 'crawl' && !(b.hunts && n.state !== 'calm' && n.state !== 'tired')) { const face = cos(want) >= 0 ? 0 : PI; n.a += angDiff(face, n.a) * min(1, dt * 5); }
    const k = min(1, dt * 3.2); n.vx += (cos(n.a) * sp - n.vx) * k; n.vy += (sin(n.a) * sp + (b.life === 'crawl' ? clamp((ty - n.y) * 1.2, -60, 60) : 0) - n.vy) * k;
    n.x += n.vx * dt; n.y = clamp(n.y + n.vy * dt, TOP + 40, FLOOR - n.len * RATIO[b.id] * 0.3);
    const w = cos(n.a) > 0.1 ? 1 : cos(n.a) < -0.1 ? -1 : sign(n.roll); n.roll = clamp(n.roll + sign(w - n.roll) * dt * 6, -1, 1); if (abs(w - n.roll) < 0.1) n.roll = w;
    if (n.y > this.anoxia && b.life !== 'crawl') n.ty = n.y - 500;
  }
  wander(n: Npc) { n.t = rnd(2, 6); const a = rnd(0, 6.28), d = rnd(150, 520); n.tx = n.x + cos(a) * d; n.ty = clamp(n.y + sin(a) * d * 0.6, TOP + 150, min(FLOOR - 160, this.anoxia - 120)); }

  /** Hunters' mouths on you and yours; your spines on everybody. */
  contacts(dt: number) {
    const bodies = this.deadT > 0 ? this.brood : [this.me, ...this.brood];
    for (const n of this.npcs) {
      if (n.hp <= 0) continue;
      const stings = n.b.spiny && (n.b.life === 'fixed' || n.b.life === 'drift');
      if (!n.b.hunts && !stings && !this.me.st.spines) continue;
      for (const c of bodies) {
        if (!c.alive || abs(c.x - n.x) > n.len + c.len || abs(c.y - n.y) > n.len + c.len) continue;
        if (stings && n.stun <= 0 && n.bite <= 0 && this.touch(n, c.x, c.y, 5)) { n.bite = 1.2; this.hurt(c, 1, n.b.name, n.x, n.y); }
        if (n.b.hunts && n.bite <= 0 && n.stun <= 0 && (n.state === 'lunge' || n.state === 'hunt')) {
          const mx = n.x + cos(n.a) * n.len * 0.44, my = n.y + sin(n.a) * n.len * 0.44, r = clamp(n.len * RATIO[n.b.id] * 0.36, 12, 70);
          const hit = c.spine.find((p, i) => i % 2 === 0 && hypot(p.x - mx, p.y - my) < r + c.len * 0.06);
          if (hit) { n.bite = 1.1; this.hurt(c, n.apex ? 3 : n.state === 'lunge' ? 2 : 1, n.b.name, mx, my); if (c.st.venom) { n.poison = max(n.poison, 2.2 * c.st.venom); } if (n.state === 'lunge') { n.state = 'tired'; n.t = 1.9; } }
        }
        if (c !== this.me) continue;
        c.g.parts.forEach((p, i) => {
          if (p.k !== 'spine' || (c.cool[i] ?? 0) > 0 || n.hp <= 0 || n.b.life === 'fixed') return;
          const a = this.at(c, p.s, p.side), L = c.len * 0.17 * p.size, dir = a.n + p.rot * c.roll;
          if (this.touch(n, a.x + cos(dir) * L, a.y + sin(dir) * L, 5)) { c.cool[i] = 0.7; const dmg = (c.dashT > 0 ? 2.4 : 1.2) * p.size * (n.b.hard ? 0.6 : 1); this.evs.push({ k: 'bite', x: a.x + cos(dir) * L, y: a.y + sin(dir) * L, n: dmg, by: 'you', blood: n.b.blood }); this.harm(n, dmg, true, dir); }
        });
      }
    }
  }
  discharge() {
    const c = this.me; if (!c.st.shock || c.charge < 1) return; c.charge = 0; c.shockT = 0.5; const mid = c.spine[6], r = 210 + 50 * c.st.shock;
    this.evs.push({ k: 'shock', x: mid.x, y: mid.y, r });
    for (const n of this.npcs) if (n.hp > 0 && hypot(n.x - mid.x, n.y - mid.y) < r + n.len * 0.3) { n.stun = n.apex ? 1.2 : 2.4; this.harm(n, 1.2 + c.st.shock * 0.8, true, atan2(n.y - mid.y, n.x - mid.x)); }
  }
  stepFood(dt: number) {
    for (const f of this.food) {
      f.life -= dt; if (f.kind === 'mat') continue;
      f.vx *= pow(0.3, dt); f.vy = f.vy * pow(0.3, dt) + (f.kind === 'meat' ? 16 : f.kind === 'algae' ? 2 : 0) * dt; f.a += f.spin * dt;
      f.x += f.vx * dt + sin(this.time * 0.5 + f.id) * 5 * dt; f.y = min(FLOOR - 12, f.y + f.vy * dt + cos(this.time * 0.4 + f.id) * 4 * dt);
    }
    for (const c of this.clouds) { c.t -= dt; c.r += dt * 9; for (const n of this.npcs) if (n.b.life !== 'fixed' && n.poison < 0.6 && hypot(n.x - c.x, n.y - c.y) < c.r + n.len * 0.2) n.poison = 1.4; }
    this.clouds = this.clouds.filter((c) => c.t > 0);
  }
  stepWorld(dt: number) {
    const me = this.me;
    if (this.tier === 7) { const y = FLOOR - 250 - 480 * (0.5 - 0.5 * cos(this.time * 0.06)) ; this.anoxia += (y - this.anoxia) * min(1, dt * 0.3); if (this.deadT <= 0 && me.y > this.anoxia) { me.breath = max(0, me.breath - dt * (0.55 / (1 + me.g.parts.filter((p) => p.k === 'gill').length * 0.6))); if (me.breath <= 0) this.hurt(me, 1, 'the dead water', me.x, me.y + 40, false); } }
    else this.anoxia = FLOOR + 400;
    if (this.slide) { this.slide.t += dt; const s = this.slide; s.top = s.t < 3 ? FLOOR : s.t < 8 ? FLOOR - 720 * clamp((s.t - 3) / 1.6, 0, 1) : FLOOR - 720 * clamp(1 - (s.t - 8) / 3, 0, 1); if (s.t > 3 && this.deadT <= 0 && me.y > s.top + 60) this.hurt(me, 2, 'the mudslide', me.x, me.y + 60, false); if (s.t > 3 && s.t < 8) for (const n of this.npcs) if (n.b.life !== 'fixed' && n.y > s.top + 80 && random() < dt) this.harm(n, 4, false, -1.5); if (s.t > 11) this.slide = null; }
    if ((this.nextEvent -= dt) <= 0 && this.zoomLeft >= 1 && this.deadT <= 0) { this.nextEvent = rnd(55, 85); this.event(); }
    if ((this.moultT -= dt) <= 0 && this.zoomLeft >= 1) { this.moultT = rnd(45, 70); this.moult(); }
    if (this.shore && me.y < TOP + 130 && this.deadT <= 0) { this.shore = false; this.done = true; this.evs.push({ k: 'end' }); }
  }
  /** Arthropods outgrow their skins and leave them behind. A shed one is how a grazer, who kills nothing, finds new parts. */
  moult() {
    if (this.food.some((f) => f.kind === 'part')) return; const t = TIERS[this.tier];
    const all = [...new Set([...t.small, ...t.peers, ...t.hunters].flatMap((i) => BEAST[i].parts))].filter((p) => !this.parts.has(p)); if (!all.length) return;
    this.addFood('part', this.me.x + (random() < 0.5 ? -1 : 1) * rnd(600, 1000), clamp(this.me.y + rnd(-250, 250), TOP + 200, min(FLOOR - 60, this.anoxia - 150)), { part: pick(all), vy: 6, life: 55 });
  }
  event(kind?: 'carcass' | 'slide' | 'bloom') {
    const t = TIERS[this.tier], me = this.me, k = kind ?? pick(this.tier === 5 || this.tier === 4 ? ['carcass', 'slide', 'bloom'] as const : ['carcass', 'carcass', 'bloom'] as const);
    const x = me.x + (random() < 0.5 ? -1 : 1) * rnd(420, 640);
    if (k === 'carcass') {
      const next = TIERS[min(7, this.tier + 1)], ids = [t.apex, ...next.hunters, next.apex], b = BEAST[pick(ids)], y = clamp(me.y - 380, TOP + 100, FLOOR - 500);
      for (let i = 0; i < 9; i++) this.addFood('meat', x + (i - 4) * 46, y + rnd(-26, 26), { beast: b.id, slice: i / 9, r: 25, vy: 26, life: 60, val: 3, a: 0 });
      const all = [...new Set([...ids, ...t.peers, ...t.hunters, ...t.small].flatMap((i) => BEAST[i].parts))].filter((p) => !this.parts.has(p)); if (all.length) this.addFood('part', x, y, { part: pick(all), vy: 20, life: 70 });
      if (t.hunters.length) this.spawn(pick(t.hunters), x + 700, y);
    } else if (k === 'slide') this.slide = { t: 0, top: FLOOR };
    else for (let i = 0; i < 40; i++) this.addFood(i % 3 ? 'plankton' : 'algae', x + rnd(-280, 280), me.y + rnd(-230, 230), { life: 50 });
    this.evs.push({ k: 'event', what: k });
  }

  // ── Growing, mating, the next generation ──────────────────────────────────
  checkGrow() {
    if (this.zoomLeft < 1) return; this.me.len = this.size() * this.me.g.len;
    if (this.growth < NEED[this.tier]) return;
    if (this.tier < 7) { this.tier++; this.growth = 0; this.zoomLeft = 100 / 150 * 0.72; this.quiet = 25; this.me.st = stats(this.me.g, this.tier); this.me.hp = this.me.st.hp; this.evs.push({ k: 'grow', tier: this.tier }); }
    else if (!this.done && !this.shore) { this.shore = true; this.evs.push({ k: 'shore' }); }
  }
  /** The sea shrinks round you, toward the floor; yesterday's giants come out small enough to eat. */
  rescale(dt: number) {
    const total = 100 / 150 * 0.72, f = pow(total, dt / 3), left = min(1, this.zoomLeft / f), k = this.zoomLeft / left, X = this.me.x, sc = (p: V) => { p.x = X + (p.x - X) * k; p.y = FLOOR - (FLOOR - p.y) * k; };
    this.zoomLeft = left > 0.999 ? 1 : left;
    for (const n of this.npcs) { sc(n); n.len *= k; n.apex = false; } for (const o of this.food) { sc(o); o.r *= k; } for (const c of this.clouds) sc(c); for (const c of this.brood) { sc(c); c.spine.forEach(sc); }
    const me = this.me, p = clamp((this.zoomLeft - total) / (1 - total), 0, 1), L = (150 - 50 * p) * me.g.len, r = L / me.len; me.len = L; me.spine.forEach((s) => { s.x = me.x + (s.x - me.x) * r; s.y = me.y + (s.y - me.y) * r; });
    if (this.zoomLeft >= 1) { this.npcs = this.npcs.filter((n) => n.len > 20); for (const n of this.npcs) { n.max = n.hp = max(1, Math.round(pow(n.len / 100, 1.5) * 3)); } for (const o of this.food) o.r = max(o.r, 8); this.populate(true); this.npcs = this.npcs.filter((n) => hypot(n.x - me.x, n.y - me.y) > 380 || !n.b.hunts); }
  }
  call() {
    if (this.mate || this.deadT > 0 || this.zoomLeft < 1) return; const me = this.me, a = rnd(-0.5, 0.5) + (random() < 0.5 ? 0 : PI), d = 1100;
    this.mate = this.body(cloneGenome(me.g), me.x + cos(a) * d, clamp(me.y + sin(a) * d, TOP + 200, min(FLOOR, this.anoxia) - 250), this.size()); this.evs.push({ k: 'call' });
  }
  /** Leave the editor: the new body hatches with its brood, and the DNA eaten so far is safe. */
  hatch(g: Genome) {
    this.dna -= genomeCost(g) - genomeCost(this.me.g); this.banked = this.dna; this.gen++;
    const m = this.me; this.me = this.body(cloneGenome(g), m.x, m.y, this.size()); this.me.hurt = 2.5; this.mate = null;
    this.brood = [0, 1, 2].map((i) => this.body(cloneGenome(g), m.x - 90 + i * 60, m.y + (i % 2 ? 90 : -90), this.size() * 0.72));
    this.hist.push({ tier: this.tier, gen: this.gen, g: cloneGenome(g) });
    for (const n of this.npcs) if (n.b.hunts) { n.peace = 4; n.state = 'calm'; }
  }
  diet(): 'hunter' | 'grazer' | 'omnivore' { const t = this.plant + this.meat || 1; return this.meat / t > 0.72 ? 'hunter' : this.meat / t < 0.28 ? 'grazer' : 'omnivore'; }
}

// ── A player made of rules, for the tests, the title screen and tuning ───────
export class Bot {
  t = 0; tx = 0; ty = 0;
  constructor(readonly care = 1) {}
  input(s: Sim): Input {
    const me = s.me; let fx = 0, fy = 0;
    const hunters = s.npcs.filter((n) => n.b.hunts && n.state !== 'tired' && n.stun <= 0 && hypot(n.x - me.x, n.y - me.y) < min(me.st.sight, 330 * this.care + n.len * 0.4));
    let dash = false, shock = false;
    for (const n of hunters) { const weak = me.st.meat && n.hp < me.hp * 1.1 && !n.apex && me.hp > me.st.hp * 0.5; if (weak) continue; const d = hypot(n.x - me.x, n.y - me.y); fx += (me.x - n.x) / d * (500 / d); fy += (me.y - n.y) / d * (500 / d); if (n.state === 'lunge' || d < 150) { dash = random() < 0.1 * this.care; shock = d < 220; } }
    if (me.y > s.anoxia - 80 || (s.slide && me.y > FLOOR - 820)) fy -= 5;
    if (hypot(fx, fy) > 0.2) return { dx: fx, dy: fy, dash, shock };
    let best = 1e9, x = me.x + cos(s.time * 0.1) * 400, y = me.y + sin(s.time * 0.13) * 300;
    const see = (px: number, py: number, v: number) => { const d = hypot(px - me.x, py - me.y); if (d < me.st.sight * 1.1 + me.st.smell * 0.4 && d / v < best) { best = d / v; x = px; y = py; } };
    for (const f of s.food) { if (f.y > s.anoxia - 60) continue; if (f.kind === 'part') see(f.x, f.y, 9); else if (f.kind === 'meat' ? me.st.meat : me.st.plant) see(f.x, f.y, f.val); }
    if (me.st.meat) for (const n of s.npcs) { if (n.apex || n.frozen || n.b.life === 'fixed' || n.y > s.anoxia - 60) continue; if (n.b.hunts && (n.hp > me.hp || me.hp < me.st.hp * 0.5)) continue; if (n.hp < 9) see(n.x - cos(n.a) * n.len * 0.3, n.y - sin(n.a) * n.len * 0.3, 4 / max(1, n.hp * 0.6)); }
    if (s.mate) { x = s.mate.x; y = s.mate.y; } else if (s.shore) { x = me.x; y = TOP; }
    const d = hypot(x - me.x, y - me.y) || 1;
    return { dx: (x - me.x) / d, dy: (y - me.y) / d, dash: me.st.meat && d < 190 && d > 60 && me.breath > 0.8 && random() < 0.04, shock: false };
  }
  /** Buys what the line can afford, in a sensible order. */
  design(s: Sim): Genome {
    const g = cloneGenome(s.me.g); let left = s.dna; const cap = capacity(s.tier);
    const order: [PartKey, number, number, -1 | 1][] = [['eye', 0.86, 1, -1], ['tail', 0.08, 2, 1], ['plate', 0.45, 1, -1], ['spine', 0.3, 1, -1], ['flaps', 0.5, 1, 1], ['eye', 0.8, 2, -1], ['spine', 0.6, 2, -1], ['gill', 0.68, 1, 1], ['grasp', 0.95, 1, 1], ['feeler', 0.93, 1, -1], ['shock', 0.4, 1, 1], ['spine', 0.15, 3, -1], ['cone', 0.97, 1, 1], ['siphon', 0.2, 1, 1], ['venom', 0.5, 1, 1], ['plate', 0.7, 2, -1], ['spine', 0.75, 4, -1]];
    for (const [k, at, n, side] of order) if (s.parts.has(k) && g.parts.length < cap && left >= PART[k].cost && g.parts.filter((p) => p.k === k).length < n) { g.parts.push({ k, s: at, side, rot: 0, size: 1 }); left -= PART[k].cost; }
    return g;
  }
  wants(s: Sim) { const g = this.design(s); return g.parts.length > s.me.g.parts.length && (s.dna - s.banked > 35 || s.gen === 1); }
}
