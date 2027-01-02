/** Not a test: what one mutation alone does to a line, up to its fifth sea, beside a line with none. node tools/tune.cjs worth [runs] [keys...] */
import { cpus } from 'node:os';
import { share } from './threads';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { Bot, newGenome, Sim } from '../src/sim';
import { MUT, MutKey, MUTS, newRun, PAIRS } from '../src/run';

type Job = { k: string; i: number }; type Out = Job & { min: number; deaths: number };
const PLANS = { bite: ['arrow', 'radio', 'priap', 'trilo', 'mandi', 'bristle'], plant: ['moll', 'chord', 'lobo', 'trilo', 'mandi', 'bristle'], any: ['arrow', 'radio', 'moll', 'chord', 'trilo', 'bristle'] };
const keysOf = (k: string): MutKey[] => PAIRS.find((p) => p.key === k)?.of ?? (k.startsWith('none') ? [] : [k as MutKey]);
const group = (k: string) => { const f = keysOf(k).map((q) => MUT[q].for).find(Boolean); return k === 'none-bite' || f === 'bite' || f === 'meat' ? 'bite' : k === 'none-plant' || f === 'plant' ? 'plant' : 'any'; };
function go(j: Job): Out {
  const ps = PLANS[group(j.k) as 'any'], run = newRun(1, []), s = new Sim(newGenome(ps[j.i % ps.length]), 'normal', 0, run), bot = new Bot(); s.tier = 3; s.sites = [0, 0, 0, j.i % 2]; s.giant = s.T.giants[0]; run.conds = ['calm', 'calm', 'calm', 'calm']; run.eggs = 99; run.muts = keysOf(j.k); (s as any).tally(); s.dna = 170;
  ['eye', 'grasp', 'spine', 'plate', 'flaps', 'slime', 'tail', 'gut'].forEach((p) => s.parts.add(p as any)); s.me = s.body(newGenome(ps[j.i % ps.length]), 0, 300, s.size()); s.npcs = []; s.populate(true); s.populateFood(true); s.hatch(bot.design(s)); const t0 = s.time;
  while (s.tier < 6 && s.time - t0 < 25 * 60) { if (s.fork) { s.fork.forEach((f) => { f.cond = 'calm'; }); s.go(s.fork[j.i % s.fork.length]); } if (bot.wants(s) && !s.mate) s.call(); s.step(1 / 30, bot.input(s)); for (const e of s.evs) if (e.k === 'mate') s.hatch(bot.design(s)); s.evs = []; run.eggs = 99; run.owed = []; }
  return { ...j, min: (s.time - t0) / 60, deaths: s.deaths };
}
if (!isMainThread && workerData?.worth) { parentPort!.on('message', (j: Job | null) => { if (!j) process.exit(0); parentPort!.postMessage(go(j)); }); parentPort!.postMessage(null); }
if (isMainThread) (async () => {
  const n = +(process.argv[2] ?? 12), want = process.argv.slice(3), keys = want.length ? want : ['none-any', 'none-bite', 'none-plant', ...MUTS.map((m) => m.key), ...PAIRS.map((p) => p.key)], jobs: Job[] = keys.flatMap((k) => Array.from({ length: n }, (_, i) => ({ k, i }))), out: Out[] = [], at = Date.now();
  await Promise.all(Array.from({ length: share() }, () => new Promise<void>((ok, no) => { const w = new Worker(__filename, { workerData: { worth: true } }); w.on('message', (o: Out | null) => { if (o) out.push(o); w.postMessage(jobs.shift() ?? null); }); w.on('error', no); w.on('exit', () => ok()); })));
  const sum = (k: string) => { const q = out.filter((o) => o.k === k); return { min: q.reduce((a, o) => a + o.min, 0) / q.length, d: q.reduce((a, o) => a + o.deaths, 0) / q.length }; }, base = Object.fromEntries(['any', 'bite', 'plant'].map((g) => [g, sum('none-' + g)]));
  console.log('three seas from the fourth: minutes and deaths; growing speed against none; deaths a minute against none'); const rows = keys.map((k) => { const s = sum(k), b = base[group(k)]; return { k, g: group(k), ...s, fast: b.min / s.min, die: (s.d / s.min) / (b.d / b.min), net: (b.min + b.d * 1.2) / (s.min + s.d * 1.2) }; }).sort((a, b) => b.net - a.net);
  for (const r of rows) console.log(r.k.padEnd(11), r.g.padEnd(5), r.min.toFixed(1).padStart(5), r.d.toFixed(1).padStart(5), ('x' + r.fast.toFixed(2)).padStart(7), ('x' + r.die.toFixed(2)).padStart(7), '  worth', r.net.toFixed(2)); console.log(((Date.now() - at) / 1000).toFixed(0) + ' s');
})();
