/**
 * Round 169 (the stand-in: "Difficulty from play, not from setting values ... drive the simulation at true game time without drawing. Play 20+
 * bot runs across the cell, the bastion, angler and inherit builds, and the Cambrian. For each sea, log the time to grow, deaths, and giant kills
 * versus 40-second hold-outs"). Not a test: the game's own pilots play whole runs in game time (1/30 s steps, nothing drawn), answering every
 * choice as the in-game pilot does (main.ts with `bot`): a draft's pick, the moult's first part, a random way on, a stop's first pick, the giant's
 * first reward.
 *   node tools/tune.cjs seas169 [runs per kind=5] [level=1] [out.json]
 */
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { cpus } from 'node:os';
import { writeFileSync } from 'node:fs';
import { PLANS, SITES } from '../src/data';
import { Bot, newGenome, Sim } from '../src/sim';
import { MUTS, newRun } from '../src/run';
import { Deep, pilot, CELL_TO } from '../src/deep';
import { WILD_TO } from '../src/wild';
import { CARRY } from '../src/heat';
import { autoPick, boutCard, graft, seaArrive } from '../src/routeev';

export type Kind = 'cell' | 'sea' | 'bastion' | 'angler' | 'inherit';
export interface Order { kind: Kind; plan: string; level: number; seed: number }
export interface SeaRow { tier: number; title: string; giant: string; grow: number; deaths: number; bout: 'won' | 'fled' | '-' | 'open'; boutS: number; boutDeaths: number; /** round 170: what dealt the last blow of each death */ by?: string[]; /** what health the giant had left when it gave up (0..1) */ left?: number; near?: number }
export interface CellRow { div: number; s: number }
export interface Result { o: Order; seas: SeaRow[]; cell: { divs: CellRow[]; deaths: number; done: boolean; min: number } | null; won: boolean; over: string; min: number; deaths: number }

function cellRun(maxMin = 25) {
  const d = new Deep(1); let t = 0, last = 0; const divs: CellRow[] = []; let div = d.div;
  while (!d.done && t < maxMin * 60) { d.step(1 / 30, pilot(d, 1)); t += 1 / 30; if (d.div !== div) { div = d.div; divs.push({ div, s: Math.round(t - last) }); last = t; } d.evs = []; }
  return { d, out: { divs, deaths: d.deaths ?? 0, done: d.done, min: t / 60 } };
}

export function play(o: Order): Result {
  let cell: Result['cell'] = null, from: Deep | null = null;
  if (o.kind === 'cell' || o.kind === 'inherit') { const c = cellRun(); cell = c.out; from = c.d; if (o.kind === 'cell') return { o, seas: [], cell, won: c.d.done, over: c.d.done ? 'joined' : 'cell unfinished', min: c.out.min, deaths: c.out.deaths }; }
  const run = newRun(o.level, MUTS.map((m) => m.key), null), s = new Sim(newGenome(o.plan), (process.env.DIFF || 'normal') as 'normal', 0, run) /* round 170: DIFF=easy plays Gentle */, bot = new Bot(1); s.populateFood(true);
  if (from) { const d = from, h = s.fromCell([...(d.wild.key ? [d.wild.key] : []), ...d.has], d.cells, { ...CELL_TO, ...WILD_TO }, CARRY[d.form].moves); s.takeCell(h); }
  if (o.kind === 'bastion') { graft(s, 'plate'); graft(s, 'spine'); } if (o.kind === 'angler') { graft(s, 'lure'); graft(s, 'glow'); }
  const seas: SeaRow[] = []; let row: SeaRow | null = null, near = 0, nearN = 0, enter = 0, deaths0 = 0, boutAt = 0, boutD0 = 0;
  const open = () => { row = { tier: s.tier, title: s.T.title, giant: s.giant, grow: -1, deaths: 0, bout: '-', boutS: 0, boutDeaths: 0 }; enter = s.time; deaths0 = s.deaths; seas.push(row); };
  let lastBy = '', dPrev = s.deaths; open();
  while (s.time < 100 * 60 && !run.over) {
    if (run.draft) s.take(bot.choose(s)); if (s.shed) s.takeShed(s.shed[0] ?? null);
    if (s.run?.arrive !== undefined && s.run.map) { const n = s.run.map.nodes[s.run.arrive]; autoPick(seaArrive(s, n, ''), s); s.run.arrive = undefined; }
    if (s.fork && !run.draft) s.go(s.fork[Math.floor(Math.random() * s.fork.length)]); s.onward();
    if (bot.wants(s) && !s.mate) s.call(); s.step(1 / 30, bot.input(s));
    if (s.tier !== row!.tier) { row!.deaths = s.deaths - deaths0; open(); }
    const r = row!; if (r.grow < 0 && s.growth >= s.need) r.grow = Math.round(s.time - enter);
    if (s.bout && r.bout === '-') { r.bout = 'open'; near = 0; nearN = 0; boutAt = s.time; boutD0 = s.deaths; r.giant = s.bout.name; }
    for (const e of s.evs) { if (e.k === 'mate') s.hatch(bot.design(s)); if (e.k === 'bout' && e.on !== 'come') { r.bout = e.on; r.boutS = Math.round(s.time - boutAt); r.boutDeaths = s.deaths - boutD0; if (e.on === 'fled') { const n = s.npcs.find((q) => q.id === s.bout?.id); if (n) r.left = +(n.hp / n.max).toFixed(2); r.near = Math.round(near / nearN); } if (e.on === 'won') autoPick(boutCard(s, s.giant, ''), s); } }
    if (s.bout && !s.bout.end) { const n = s.npcs.find((q) => q.id === s.bout!.id); if (n) { near += Math.hypot(n.x - s.me.x, n.y - s.me.y); nearN++; } }
    for (const e of s.evs) if (e.k === 'hurt') lastBy = (e as { by?: string }).by ?? '?'; if (s.deaths > dPrev) { (row!.by ??= []).push(lastBy); dPrev = s.deaths; }
    s.evs = [];
  }
  if (run.over && run.over !== 'won') (row!.by ??= []).push('END:' + run.over);
  row!.deaths = s.deaths - deaths0;
  return { o, seas, cell, won: run.over === 'won', over: run.over || 'time', min: s.time / 60, deaths: s.deaths };
}
if (!isMainThread && workerData?.orders) parentPort!.postMessage((workerData.orders as Order[]).map(play));

if (isMainThread) (async () => {
  const per = +(process.argv[2] || 5), level = +(process.argv[3] || 1), out = process.argv[4], kinds: Kind[] = ['cell', 'sea', 'bastion', 'angler', 'inherit'], at = Date.now();
  const orders: Order[] = kinds.flatMap((kind) => Array.from({ length: per }, (_, i) => ({ kind, plan: PLANS[(i * 2 + kinds.indexOf(kind)) % PLANS.length].key, level, seed: i })));
  const T = Math.max(2, Math.min(orders.length, +(process.env.TRIP_THREADS ?? 0) || cpus().length - 3));
  const all = (await Promise.all(Array.from({ length: T }, (_, t) => new Promise<Result[]>((ok, no) => { const w = new Worker(__filename, { workerData: { orders: orders.filter((_, i) => i % T === t) } }); w.once('message', ok); w.once('error', no); })))).flat();
  if (out) writeFileSync(out, JSON.stringify(all));
  for (const k of kinds) { const rs = all.filter((r) => r.o.kind === k); console.log(`\n${k}: ${rs.length} runs, won ${rs.filter((r) => r.won).length}, mean ${(rs.reduce((a, r) => a + r.min, 0) / rs.length).toFixed(1)} min, deaths ${(rs.reduce((a, r) => a + r.deaths, 0) / rs.length).toFixed(1)}, ended: ${rs.map((r) => r.over).join(', ')}`);
    if (k === 'cell') for (const r of rs) console.log(`  ${r.cell!.done ? 'joined' : 'not done'} ${r.cell!.min.toFixed(1)} min, deaths ${r.cell!.deaths}, divisions at ${r.cell!.divs.map((x) => x.s + 's').join(' ')}`); }
  const sea = all.filter((r) => r.o.kind !== 'cell'), tiers = [...new Set(sea.flatMap((r) => r.seas.map((x) => x.tier)))].sort((a, b) => a - b);
  console.log('\nsea | reached | grow s (median) | deaths/run | giant fights | killed | held out 40 s | fight s (median) | deaths in fight');
  const med = (a: number[]) => a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : NaN;
  for (const t of tiers) { const rows = sea.flatMap((r) => r.seas.filter((x) => x.tier === t)), f = rows.filter((x) => x.bout === 'won' || x.bout === 'fled');
    console.log(`${t} ${(SITES[t]?.[0]?.title ?? '').padEnd(22)} | ${rows.length} | ${med(rows.filter((x) => x.grow >= 0).map((x) => x.grow))} | ${(rows.reduce((a, x) => a + x.deaths, 0) / rows.length).toFixed(2)} | ${f.length + rows.filter((x) => x.bout === 'open').length} | ${rows.filter((x) => x.bout === 'won').length} | ${rows.filter((x) => x.bout === 'fled').length} | ${med(f.map((x) => x.boutS))} | ${(f.reduce((a, x) => a + x.boutDeaths, 0) / (f.length || 1)).toFixed(2)}`); }
  const giants: Record<string, { n: number; won: number; fled: number; s: number[]; left: number[]; near: number[] }> = {}; for (const x of sea.flatMap((r) => r.seas)) if (x.bout === 'won' || x.bout === 'fled') { const g = (giants[x.giant] ??= { n: 0, won: 0, fled: 0, s: [], left: [], near: [] }); g.n++; g[x.bout]++; g.s.push(x.boutS); if (x.left !== undefined) { g.left.push(x.left); g.near.push(x.near ?? 0); } }
  console.log('\ngiant | fights | killed | held out | fight s (median) | health left when it gave up | mean distance in fights it outlasted'); for (const [k, g] of Object.entries(giants).sort()) console.log(`${k.padEnd(16)} | ${g.n} | ${g.won} | ${g.fled} | ${med(g.s)} | ${g.left.join(' ') || '-'} | ${g.near.join(' ') || '-'}`);
  console.log('\nsea | what dealt the killing blow (count)'); for (const t of tiers) { const c: Record<string, number> = {}; for (const x of sea.flatMap((r) => r.seas.filter((y) => y.tier === t))) for (const b of x.by ?? []) c[b] = (c[b] ?? 0) + 1; console.log(`${t} ${(SITES[t]?.[0]?.title ?? '').padEnd(22)} | ${Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ')}`); }
  console.log(`\n${((Date.now() - at) / 1000).toFixed(0)} s`);
})();
