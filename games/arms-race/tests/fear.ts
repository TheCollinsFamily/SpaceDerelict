/** Not a test: who hunts whom as you grow. Share of a sea's ordinary hunters that hunt you, ignore you and run from you, newly arrived and grown. node tools/tune.cjs fear */
import { newGenome, oval, Sim } from '../src/sim';

for (let t = 1; t < 11; t++) for (const grown of [0, 0.5, 1]) {
  const s = new Sim(newGenome('radio'), 'normal'); s.tier = t; let hunt = 0, run = 0, n = 0, len = 0; s.growth = s.need * grown;
  for (let i = 0; i < 160; i++) {
    s.me = s.body(oval(newGenome('radio'), t), 0, 0, s.size()); s.npcs = []; s.food = []; s.nextEvent = s.spawnT = s.foodT = s.moultT = 999; const q = s.spawn(s.T.hunters[i % s.T.hunters.length], 190, 0); if (q.b.life === 'crawl') { q.y = 0; s.lay(q); q.mx = q.x; q.my = q.y; } q.a = Math.PI; s.lay(q); len += q.len;
    let st = 'calm'; for (let k = 0; k < 20 && st === 'calm'; k++) { s.step(1 / 60, { dx: 0, dy: 0, dash: false, shock: false }); s.evs = []; s.spawnT = s.foodT = 999; if (q.state !== 'calm') st = q.state; } n++; if (st === 'flee') run++; else if (st !== 'calm') hunt++;
  }
  console.log(`sea ${t}  you ${Math.round(s.me.len)}  they ${Math.round(len / n)}  hunt you ${Math.round(hunt / n * 100)}%  run ${Math.round(run / n * 100)}%`);
}
