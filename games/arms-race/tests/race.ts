/** Not a test: how the sea's answers go in counted bot runs. node tools/tune.cjs race [runs] [level:care] */
import { cpus } from 'node:os';
import { share } from './threads';
import { fleet, helper, told, trips } from './counted';
if (!helper) (async () => {
  const [n = '24', set = '1:1'] = process.argv.slice(2), [l, c] = set.split(':').map(Number), ts = await trips(fleet(+n, l, c), share());
  told('step ' + l + ', care ' + c, ts);
  const sum: Record<string, number> = {}; for (const t of ts) for (const [k, v] of Object.entries(t.ups ?? {})) sum[k] = (sum[k] ?? 0) + v;
  const r = ts.map((t) => t.race!), tot = (k: 'bites' | 'clinks' | 'kills') => r.reduce((a, x) => a + x[k], 0);
  console.log('answers raised a run:', Object.entries(sum).map(([k, v]) => `${k} ${(v / ts.length).toFixed(2)}`).join(', ') || 'none');
  console.log('first answer at minute (median):', (() => { const f = r.map((x) => x.answerAt[0]).filter((x) => x !== undefined).sort((a, b) => a - b); return f.length ? f[Math.floor(f.length / 2)] + ` (${f.length} of ${ts.length} runs had one)` : 'never'; })());
  const K = ['shell', 'thorn', 'swift', 'crack', 'aim', 'toxin'], pc = (a: number, b: number) => b ? `${a} (${Math.round(100 * a / b)}%)` : '-';
  console.log('FUNNEL answer | arrived in runs | median minute | counter line shown | carrier met | part found | part built | payoff fired');
  for (const k of K) { const fs = r.map((x) => x.funnel[k]).filter(Boolean), n = fs.length, at = fs.map((f) => f.arr).sort((a, b) => a - b); console.log(`FUNNEL ${k} | ${n} of ${ts.length} | ${n ? at[Math.floor(n / 2)] : '-'} | ${pc(fs.filter((f) => f.line).length, n)} | ${pc(fs.filter((f) => f.met || f.found).length, n)} | ${pc(fs.filter((f) => f.found).length, n)} | ${pc(fs.filter((f) => f.built).length, n)} | ${pc(fs.filter((f) => f.paid).length, n)}`); }
  console.log('crushing lunges that reached the player, a run: with a jet or pigment', (r.reduce((a, x) => a + (x.crush?.worn ?? 0), 0) / ts.length).toFixed(2), ', without', (r.reduce((a, x) => a + (x.crush?.bare ?? 0), 0) / ts.length).toFixed(2), '; crushing lunges begun at the player', (r.reduce((a, x) => a + (x.crushTry ?? 0), 0) / ts.length).toFixed(2), '; crushing hunters alive in the sea (hunter-seconds a run)', (r.reduce((a, x) => a + (x.crushT ?? 0), 0) / ts.length).toFixed(0));
  console.log(`bites ${tot('bites')}, of them bounced off a shell (clink) ${tot('clinks')} = ${(100 * tot('clinks') / Math.max(1, tot('bites'))).toFixed(1)}%; kills ${tot('kills')}`);
})();
