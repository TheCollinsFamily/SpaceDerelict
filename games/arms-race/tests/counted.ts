/** Bots that play counted runs, many at once, one thread each. care below 1 is a pilot who hardly looks. */
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { share } from './threads';
import assert from 'node:assert/strict';
import { PLANS } from '../src/data';
import { Bot, live, newGenome, Sim } from '../src/sim';
import { MUTS, MutKey, newRun, Relict } from '../src/run';

export interface Trip { ups?: Record<string, number>; race?: { bites: number; clinks: number; behind: number; shelledKills: number; kills: number; answerAt: number[] }; g: unknown; dnaLeft: number; body: string[]; known: number; diet: string; plan: string; level: number; care: number; won: boolean; tier: number; min: number; deaths: number; muts: MutKey[]; pairs: string[]; by: string; feats: string[]; drafts: number; from: Record<string, number>; conds: string[]; tierMin: number[]; giants: number; met: boolean; by2: Record<string, number> }
export interface Order { plan: string; level: number; care: number; only?: MutKey[]; relict?: Relict; maxMin?: number; /** Eggs never run out, so the run lasts as long as it is given. */ free?: boolean; /** Buys parts in a shuffled order. */ wild?: boolean }
export function trip(o: Order): Trip {
  const run = newRun(o.level, MUTS.map((m) => m.key), o.relict ?? null), s = new Sim(newGenome(o.plan), 'normal', 0, run), bot = Object.assign(new Bot(o.care), { wild: !!o.wild }), from: Record<string, number> = {}, by2: Record<string, number> = {}, tierMin: number[] = [], ups: Record<string, number> = {}, race = { bites: 0, clinks: 0, behind: 0, shelledKills: 0, kills: 0, answerAt: [] as number[] }; let drafts = 0, last = 0, giants = 0; s.populateFood(true);
  while (s.time < (o.maxMin ?? 90) * 60 && !run.over) {
    if (run.draft) { drafts++; from[run.draft.from] = (from[run.draft.from] ?? 0) + 1; const want = o.only?.find((k) => run.draft!.picks.includes(k)); const was = run.draft.picks; s.take(want ?? bot.choose(s)); assert.ok(was.length <= 4); }
    if (s.fork && !run.draft) s.go(s.fork[Math.floor(Math.random() * s.fork.length)]); s.onward();
    if (bot.wants(s) && !s.mate) s.call(); s.step(1 / 30, bot.input(s)); if (o.free) run.eggs = 3;
    for (const e of s.evs) { if (e.k === 'mate') s.hatch(bot.design(s)); if (e.k === 'grow') { tierMin.push((s.time - last) / 60); last = s.time; } if (e.k === 'die') by2[e.by] = (by2[e.by] ?? 0) + 1; if (e.k === 'kill' && e.apex && e.mine) giants++; if (e.k === 'answer' && e.up) { ups[e.up] = (ups[e.up] ?? 0) + 1; race.answerAt.push(+(s.time / 60).toFixed(1)); } if (e.k === 'bite' && e.by === 'you') { race.bites++; if (e.clink) race.clinks++; } if (e.k === 'kill' && (e as { mine?: boolean }).mine && !e.apex) race.kills++; } s.evs = [];
    assert.ok(Number.isFinite(s.me.x + s.me.hp + s.growth + s.dna), 'a number broke with ' + run.muts.join()); assert.ok(s.dna >= -0.001, 'spent DNA it did not have'); assert.ok(run.eggs >= 0 && run.eggs <= s.eggRoom + 1);
  }
  return { g: s.me.g, dnaLeft: Math.round(s.dna), body: live(s.me.g).map((p) => p.k), known: s.parts.size, diet: s.diet(), plan: o.plan, level: o.level, care: o.care, won: run.over === 'won', tier: s.tier, min: s.time / 60, deaths: s.deaths, muts: run.muts, pairs: s.pairs.map((p) => p.name), by: run.by, feats: run.feats, drafts, from, conds: run.conds, tierMin, giants, met: run.met, by2, ups, race };
}
if (!isMainThread && workerData?.trip) parentPort!.postMessage((workerData.trip as Order[]).map(trip));
export const helper = !isMainThread;
/** TRIP_THREADS caps the worker threads (round 43: so a suite can share the machine with a frame-rate measurement). */
export const trips = async (orders: Order[], want = 8): Promise<Trip[]> => { const threads = Math.min(want, share()); return (await Promise.all(Array.from({ length: threads }, (_, t) => new Promise<Trip[]>((ok, no) => { const w = new Worker(__filename, { workerData: { trip: orders.filter((_, i) => i % threads === t) } }); w.once('message', ok); w.once('error', no); })))).flat(); };
export const fleet = (n: number, level: number, care: number): Order[] => Array.from({ length: n }, (_, i) => ({ plan: PLANS[i % 9].key, level, care }));
export const told = (name: string, ts: Trip[]) => { const avg = (f: (t: Trip) => number) => ts.reduce((a, t) => a + f(t), 0) / ts.length; console.log(`${name}: won ${ts.filter((t) => t.won).length} of ${ts.length}, ${avg((t) => t.min).toFixed(1)} min, ${avg((t) => t.deaths).toFixed(1)} deaths, reached sea ${avg((t) => t.tier + 1).toFixed(1)}, ${avg((t) => t.muts.length).toFixed(1)} mutations, ${avg((t) => t.pairs.length).toFixed(1)} pairs, ${avg((t) => t.giants).toFixed(1)} giants`); };
