/** Not a test: how grazing goes for plant eaters, and meat eating beside it: DNA a minute, mouthfuls a minute, how many come in a row (under 1.4 s apart), seconds with nothing, and deaths. node tools/tune.cjs graze [minutes a sea] */
import { Bot, newGenome, Sim } from '../src/sim';

const mins = +(process.argv[2] ?? 4);
for (const [name, plans] of [['plant', ['moll', 'chord', 'lobo']], ['both', ['trilo', 'mandi', 'bristle']], ['meat', ['arrow', 'radio', 'priap']]] as [string, string[]][]) {
  let dna = 0, eats = 0, runs = 0, long = 0, best = 0, gap = 0, time = 0, deaths = 0;
  for (const p of plans) for (const t of [1, 3, 5, 7, 9]) {
    const s = new Sim(newGenome(p), 'normal'), bot = new Bot(); s.tier = t; ['eye', 'tail', 'flaps', 'plate', 'spine'].forEach((k) => s.parts.add(k as any)); s.dna = 90; s.me = s.body(newGenome(p), 0, 0, s.size()); s.npcs = []; s.food = []; s.populate(true); s.populateFood(true); s.hatch(bot.design(s)); let last = -9, n = 0, d0 = s.dna;
    for (let i = 0; i < mins * 60 * 30; i++) { s.growth = Math.min(s.growth, s.need * 0.5); s.step(1 / 30, bot.input(s)); for (const e of s.evs) if (e.k === 'eat') { eats++; const w = s.time - last; if (w < 1.4) n++; else { if (n) { runs++; if (n >= 6) long++; best = Math.max(best, n); } n = 1; if (w > 4 && last > 0) gap += w; } last = s.time; } if (s.dna > d0) dna += s.dna - d0; d0 = s.dna; s.evs = []; }
    time += mins; deaths += s.deaths;
  }
  console.log(name.padEnd(6), `DNA a minute ${(dna / time).toFixed(1)}  mouthfuls a minute ${(eats / time).toFixed(1)}  in a row ${(eats / runs).toFixed(1)}, best ${best}, rows of six or more a minute ${(long / time).toFixed(2)}  time in gaps over 4 s ${Math.round(gap / time / 60 * 100)}%  deaths a minute ${(deaths / time).toFixed(2)}`);
}
