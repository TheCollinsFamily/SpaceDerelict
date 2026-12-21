/**
 * Not a test: is hunting worth doing well? One meat eater, seas 1 to 10, only prey about. Four pilots who see the screen and go for the nearest swimmer:
 * one swims straight at it, one dashes at it, one picks an animal that faces away if it can, comes up behind it, slows down and pounces, and dashes after it if it bolts; the last does the same without the pounce. node tools/tune.cjs stalk [seas a pilot]
 */
import { newGenome, oval, Sim, type Npc } from '../src/sim';

const N = +(process.argv[2] ?? 20);
for (const way of ['straight', 'dashing', 'stalking', 'creeping']) {
  let kills = 0, dna = 0, meals = 0, gap = 0, secs = 0, un = 0, tries = 0;
  for (let k = 0; k < N; k++) {
    const s = new Sim(newGenome(k % 2 ? 'radio' : 'trilo'), 'normal'); s.tier = 1 + k % 10; s.me = s.body(oval(s.me.g, s.tier), 0, 0, s.size()); s.npcs = []; s.food = []; s.populate(true); s.populateFood(true); let goal: Npc | undefined, held = 0, last = 0; const d0 = s.dna;
    for (let i = 0; i < 60 * 90; i++) {
      const me = s.me; s.nextEvent = s.moultT = 999; s.growth = 0; me.hp = me.st.hp; s.npcs = s.npcs.filter((n) => !n.b.hunts); held -= 1 / 60;
      const meat = s.food.filter((f) => f.kind === 'meat' && Math.hypot(f.x - me.x, f.y - me.y) < 260)[0];
      if (!goal || goal.hp <= 0 || held < 0 || !s.npcs.includes(goal)) { goal = undefined; let d = 1e9; for (const n of s.npcs) { if (n.frozen || n.b.life === 'fixed' || n.b.life === 'drift' || n.hp > 9) continue; const x = Math.abs(n.x - me.x), y = Math.abs(n.y - me.y); const sly = way === 'stalking' || way === 'creeping', away = sly && Math.cos(Math.atan2(me.y - n.y, me.x - n.x) - n.a) > -0.2 ? 350 : 0; if (x < s.half && y < 340 && x + y + away < d) { d = x + y + away; goal = n; } } held = 9; }
      let dx = 1, dy = -me.y / 900, dash = false;
      if (meat) { dx = meat.x - me.x; dy = meat.y - me.y; } else if (goal) {
        dx = goal.x - me.x; dy = goal.y - me.y; const q = Math.hypot(dx, dy); let go = 1;
        if (way === 'dashing') dash = q < 260 && me.breath > 0.4;
        const sly = way === 'stalking' || way === 'creeping'; if (sly && s.unaware ? s.unaware(goal) : sly) { const ahead = Math.cos(Math.atan2(-dy, -dx) - goal.a) > -0.2; if (ahead && q < 420) { dx -= Math.cos(goal.a) * 170; dy -= Math.sin(goal.a) * 170; } else if (q < 260) { go = 0.6; dash = way === 'stalking' && q < goal.len * 0.5 + 105 && me.breath > 0.35; if (dash) tries++; } }
        else if (sly) dash = q < 260 && me.breath > 0.4;
        const m = Math.hypot(dx, dy) || 1; dx = dx / m * go; dy = dy / m * go;
      }
      const m = Math.max(1, Math.hypot(dx, dy)); s.step(1 / 60, { dx: dx / m, dy: dy / m, dash, shock: false });
      for (const e of s.evs) { if (e.k === 'kill' && e.mine) kills++; if (e.k === 'note' && e.t === 'caught unawares') un++; if (e.k === 'eat' && e.food === 'meat') { meals++; if (s.time - last > 4) gap += s.time - last; last = s.time; } } s.evs = [];
    }
    dna += s.dna - d0; secs += 90;
  }
  const m = secs / 60; console.log(way.padEnd(9), `kills a minute ${(kills / m).toFixed(1)}  caught unawares ${(un / m).toFixed(1)}  DNA a minute ${(dna / m).toFixed(0)}  pounces a minute ${(tries / m).toFixed(1)}  time between meals over 4 s ${Math.round(gap / secs * 100)}%`);
}
