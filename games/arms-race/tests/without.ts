import { share } from './threads';
/** What makes the game easy: whole runs with one thing taken away. node tools/tune.cjs without 24 [names] */
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { PARTS, PLANS, PartKey } from '../src/data';
import { ARMS } from '../src/arms';
import { MUTS, newRun } from '../src/run';
import { Bot, newGenome, Sim } from '../src/sim';

const NEW = [...Object.keys(ARMS), 'muscle', 'adrenal', 'valve', 'nose'] as PartKey[], LATE = MUTS.filter((m) => m.batch || ['cannibal', 'widow'].includes(m.key)).map((m) => m.key);
const ways = ['as it is', 'arms', 'valve', 'organs', 'segs', 'scent', 'dread', 'rush', 'newmuts', 'bonds', 'builds', 'all'];
function one(plan: string, w: string) {
  const off = (k: string) => w === k || w === 'all', run = newRun(1, MUTS.map((m) => m.key).filter((k) => !off('newmuts') || !LATE.includes(k)), null), s = new Sim(newGenome(plan), 'normal', 0, run), bot = new Bot(1), gone = new Set<PartKey>([...(off('arms') ? Object.keys(ARMS) as PartKey[] : []), ...(off('valve') ? ['valve' as PartKey] : []), ...(off('organs') ? ['muscle', 'adrenal', 'nose'] as PartKey[] : [])]); void NEW; s.shut = gone; for (const k of gone) s.parts.delete(k); if (off('bonds')) s.bond = () => 0; s.populateFood(true);
  while (s.time < 90 * 60 && !run.over) {
    if (run.draft) s.take(bot.choose(s)); if (s.fork && !run.draft) s.go(s.fork[Math.floor(Math.random() * s.fork.length)]); s.onward(); if (off('scent')) s.lastScent = 1e9; if (off('dread')) s.dread = 0; if (off('rush')) s.ire = 0;
    if (bot.wants(s) && !s.mate) s.call(); s.step(1 / 30, bot.input(s)); for (const e of s.evs) if (e.k === 'mate') { const g = bot.design(s); if (off('builds')) { delete g.cover; delete g.shell; delete g.sides; } if (off('segs') && g.segs) { g.len -= 0.06 * g.segs; g.segs = 0; const n = g.parts.length; g.parts = g.parts.slice(0, Math.max(6, n - 6)); } s.hatch(g); } s.evs = [];
  }
  return { w, won: run.over === 'won', tier: s.tier, min: s.time / 60, deaths: s.deaths, hp: s.me.st.hp };
}
if (!isMainThread) parentPort!.postMessage((workerData as [string, string][]).map(([p, w]) => one(p, w)));
else void (async () => {
  const a = process.argv.slice(2), n = +(a.shift() ?? 18), want = a.length ? a : ways, all = want.flatMap((w) => Array.from({ length: n }, (_, i): [string, string] => [PLANS[i % 9].key, w])), T = Math.min(14, share()), out = (await Promise.all(Array.from({ length: T }, (_, t) => new Promise<ReturnType<typeof one>[]>((ok, no) => { const w = new Worker(__filename, { workerData: all.filter((_, i) => i % T === t) }); w.once('message', ok); w.once('error', no); })))).flat();
  for (const w of want) { const q = out.filter((t) => t.w === w), avg = (f: (t: typeof q[0]) => number) => (q.reduce((a, t) => a + f(t), 0) / q.length).toFixed(1); console.log(`${w === 'as it is' ? w : 'without ' + w}: won ${q.filter((t) => t.won).length} of ${n}, ${avg((t) => t.deaths)} deaths, ${avg((t) => t.min)} min, sea ${avg((t) => t.tier)}, health ${avg((t) => t.hp)}`); }
})();
