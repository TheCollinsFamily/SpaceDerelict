/** How often a choice of seas shows the same place and ruler twice, and how many ways it shows. node tools/tune.cjs ways */
import { SITES } from '../src/data';
import { newGenome, Sim } from '../src/sim';
import { MUTS, newRun } from '../src/run';
let dup = 0, n = 0; const size: Record<number, number> = {}, perTier: string[] = [];
for (let tier = 0; tier < SITES.length - 1; tier++) { let d = 0;
  for (let i = 0; i < 200; i++) { const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(1, MUTS.map((m) => m.key), null)); s.tier = tier; s.fork = null; s.offer(); const w = s.fork ?? []; n++; size[w.length] = (size[w.length] ?? 0) + 1;
    if (w.some((a, j) => w.some((b, k) => k > j && a.site === b.site && a.giant === b.giant))) { dup++; d++; } }
  perTier.push(`${tier}:${d}`); }
console.log(`choices ${n}; with the same place and ruler twice ${dup} (${(100 * dup / n).toFixed(1)}%); ways shown ${JSON.stringify(size)}; by step ${perTier.join(' ')}`);
