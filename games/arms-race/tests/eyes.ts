/** Not a test: grazing by a pilot who sees only the screen, goes to the nearest thing, and otherwise swims on the way it was going. No hunters. node tools/tune.cjs eyes [seas a kind] */
import { newGenome, oval, Sim } from '../src/sim';

const N = +(process.argv[2] ?? 30), still = { dash: false, shock: false };
for (const plan of ['moll', 'trilo']) {
  const got: number[] = []; let eats = 0, empty = 0, looks = 0;
  for (let k = 0; k < N; k++) {
    const s = new Sim(newGenome(plan), 'normal'); s.tier = 1 + k % 10; s.me = s.body(oval(s.me.g, s.tier), 0, 0, s.size()); s.npcs = []; s.food = []; s.populateFood(true); let way = k % 2 ? 1 : -1, up = 0, d0 = s.dna;
    for (let i = 0; i < 60 * 90; i++) {
      s.spawnT = s.nextEvent = s.moultT = 999; s.growth = 0; s.npcs = []; s.me.hp = s.me.st.hp; let t: number[] | null = null, d = 1e9;
      for (const f of s.food) { if (f.bad || (f.kind !== 'algae' && f.kind !== 'plankton' && f.kind !== 'mat')) continue; const x = f.x - s.me.x, y = f.y - s.me.y, q = Math.hypot(x, y); if (Math.abs(x) < s.half && Math.abs(y) < 340 && q < d) { d = q; t = [x / q, y / q]; } }
      looks++; if (!t) empty++; else if (Math.abs(t[0]) > 0.3) way = Math.sign(t[0]); if (i % 120 === 0) up = (Math.random() - 0.5) * 0.8 - s.me.y / 1500;
      s.step(1 / 60, { ...still, dx: t ? t[0] : way, dy: t ? t[1] : up }); for (const e of s.evs) if (e.k === 'eat') eats++; s.evs = [];
    }
    got.push((s.dna - d0) / 1.5);
  }
  const m = got.reduce((a, b) => a + b, 0) / N, sd = Math.sqrt(got.reduce((a, b) => a + (b - m) ** 2, 0) / N / N);
  console.log(plan.padEnd(6), `DNA a minute ${m.toFixed(0)} (give or take ${(sd * 2).toFixed(0)})  mouthfuls a minute ${(eats / N / 1.5).toFixed(0)}  nothing to eat in sight ${(empty / looks * 100).toFixed(0)}%`);
}
