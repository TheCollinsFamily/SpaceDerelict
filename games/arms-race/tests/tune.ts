/** Not a test: prints how counted runs go, for tuning. node tools/test-one.cjs takes only tests, so: node tools/tune.cjs [runs] level:care ... */
import { cpus } from 'node:os';
import { share } from './threads';
import { fleet, helper, told, trips } from './counted';
if (!helper) (async () => {
  const [n, ...sets] = process.argv.slice(2), T = share(), orders = sets.map((x) => x.split(':').map(Number)), at = Date.now();
  const all = await Promise.all(orders.map(([l, c]) => trips(fleet(+n, l, c), Math.max(2, Math.floor(T / orders.length)))));
  all.forEach((ts, i) => { told('step ' + orders[i].join(', care '), ts); const seas = Array.from({ length: 10 }, (_, k) => { const q = ts.map((t) => t.tierMin[k]).filter((x) => x !== undefined); return q.length ? (q.reduce((a, x) => a + x, 0) / q.length).toFixed(1) : '-'; }); console.log('   minutes a sea', seas.join(' '), '  ended in', Array.from({ length: 11 }, (_, k) => ts.filter((t) => !t.won && t.tier === k).length).join(' ')); });
  console.log(((Date.now() - at) / 1000).toFixed(0) + ' s');
})();
