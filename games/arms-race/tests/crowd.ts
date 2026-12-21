/** Not a test: how much moves on the screen, sea by sea, while a bot plays. node tools/tune.cjs crowd [minutes a sea] */
import { Bot, newGenome, Sim, TOP } from '../src/sim';

const mins = +(process.argv[2] ?? 4); let allE = 0, allN = 0; const line: string[] = [];
for (let t = 0; t < 11; t++) {
  let sum = 0, few = 0, n = 0, total = 0, kills = 0; for (const plan of ['radio', 'moll', 'trilo', 'priap']) {
    const s = new Sim(newGenome(plan), 'normal'), bot = new Bot(); s.tier = t; s.me = s.body(newGenome(plan), 0, plan === 'moll' ? TOP / 2 : 100, s.size()); s.npcs = []; s.food = []; s.populate(true); s.populateFood(true); s.growth = s.need * 0.2;
    for (let i = 0; i < mins * 60 * 30 / 4; i++) { s.step(1 / 30, bot.input(s)); s.evs = []; s.growth = Math.min(s.growth, s.need * 0.5); s.me.hp = s.me.st.hp; if (i % 15) continue; const q = s.npcs.filter((m) => m.b.life !== 'fixed' && !m.frozen && Math.abs(m.x - s.me.x) < 615 && Math.abs(m.y - s.me.y) < 346).length; sum += q; n++; total += s.npcs.length; if (q < 2) few++; } kills += s.kills; }
  allE += few; allN += n; line.push(`sea ${String(t).padStart(2)}  on screen ${(sum / n).toFixed(1).padStart(5)}  nearly empty ${String(Math.round(few / n * 100)).padStart(3)}%  in the whole sea ${Math.round(total / n)}  kills ${kills}`);
}
console.log(line.join('\n')); console.log('all seas nearly empty ' + (allE / allN * 100).toFixed(1) + '%');
