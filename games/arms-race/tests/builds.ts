/**
 * How different are the bodies runs end with? Whole counted runs from every first animal; per run the parts on the body at the end,
 * the parts known, the diet and the mutations; then how alike the bodies are (shared kinds over all kinds, two runs at a time).
 *   node tools/tune.cjs builds [runs per animal=2] [level=1]
 */
import { writeFileSync } from 'node:fs';
import { PLANS } from '../src/data';
import { helper, trips, Order } from './counted';

if (!helper) (async () => {
  const per = +(process.argv[2] || 2), level = +(process.argv[3] || 1), wild = process.argv[4] === 'wild';
  const orders: Order[] = PLANS.flatMap((p) => Array.from({ length: per }, () => ({ plan: p.key, level, care: 1, maxMin: 90, wild })));
  const ts = await trips(orders, 8);
  /* node tools/tune.cjs builds 1 1 usual <file>: also writes the final bodies, for tools/lineup.cjs to draw. */
  if (process.argv[5]) writeFileSync(process.argv[5], JSON.stringify(ts.map((t) => ({ name: t.plan + ' ' + t.diet + (t.won ? '' : ' (lost)'), g: t.g }))));
  const kinds = (b: string[]) => new Set(b), jac = (a: Set<string>, b: Set<string>) => { const u = new Set([...a, ...b]); let i = 0; a.forEach((k) => b.has(k) && i++); return u.size ? i / u.size : 1; };
  const rows = ts.map((t) => { const c: Record<string, number> = {}; t.body.forEach((k) => c[k] = (c[k] ?? 0) + 1); return { t, set: kinds(t.body), line: Object.entries(c).sort().map(([k, n]) => n > 1 ? k + 'x' + n : k).join(' ') }; });
  rows.forEach(({ t, line }) => console.log(`${t.plan.padEnd(10)} ${t.won ? 'won ' : 'lost'} tier ${String(t.tier).padStart(2)} ${t.min.toFixed(0).padStart(3)} min known ${t.known} ${t.diet.padEnd(8)} body: ${line} | muts: ${t.muts.join(',')}`));
  let s = 0, n = 0; for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) { s += jac(rows[i].set, rows[j].set); n++; }
  const freq: Record<string, number> = {}; rows.forEach((r) => r.set.forEach((k) => freq[k] = (freq[k] ?? 0) + 1));
  const distinct = new Set(rows.map((r) => [...r.set].sort().join(','))).size, diets: Record<string, number> = {}; rows.forEach((r) => diets[r.t.diet] = (diets[r.t.diet] ?? 0) + 1);
  const known = rows.map((r) => r.t.known).sort((a, b) => a - b);
  console.log(`\n${wild ? 'WILD shopper' : 'usual shopper'}: won ${rows.filter((r) => r.t.won).length} of ${rows.length}`);
  console.log(`runs ${rows.length}; distinct sets of part kinds ${distinct}; mean likeness of two bodies ${(s / n).toFixed(2)} (1 = same kinds); kinds on a body: mean ${(rows.reduce((a, r) => a + r.set.size, 0) / rows.length).toFixed(1)}`);
  console.log('parts known at the end: min ' + known[0] + ' median ' + known[known.length >> 1] + ' max ' + known.at(-1));
  console.log('diets ' + JSON.stringify(diets)); const dl = rows.map((r) => r.t.dnaLeft).sort((a, b) => a - b); console.log('DNA unspent at the end: min ' + dl[0] + ' median ' + dl[dl.length >> 1] + ' max ' + dl.at(-1) + '; body parts at the end median ' + rows.map((r) => r.t.body.length).sort((a, b) => a - b)[rows.length >> 1]);
  console.log('on most bodies: ' + Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k} ${v}`).join(', '));
})();
