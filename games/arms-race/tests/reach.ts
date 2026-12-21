/** Not a test: how often each ordinary hunter's strike lands on a player who does not move, and on one who steps aside in time. node tools/tune.cjs reach */
import { BEAST, TIERS } from '../src/data';
import { newGenome, oval, Sim } from '../src/sim';
const still = { dx: 0, dy: 0, dash: false, shock: false }; let A = 0, B = 0, N = 0;
for (const [t, T] of TIERS.entries()) for (const id of [...new Set(T.hunters)]) {
  const go = (step: boolean) => { let hit = 0, all = 0; for (let k = 0; k < 24; k++) {
    const s = new Sim(newGenome('radio'), 'normal'); s.tier = t; s.me = s.body(oval(s.me.g, t), 0, BEAST[id].life === 'crawl' ? 1300 : 0, 120); s.me.st = { ...s.me.st, flinch: 0, slip: 0 }; s.npcs = []; s.food = []; s.nextEvent = 999; const n = s.spawn(id, (k & 1 ? 1 : -1) * 380, BEAST[id].life === 'crawl' ? 1300 : (k - 12) * 12); n.a = k & 1 ? Math.PI : 0; s.lay(n); n.state = 'hunt'; n.seen = 5; n.hp = n.max = 99; let was = n.state, on = false;
    for (let i = 0; i < 60 * 7; i++) { s.npcs = s.npcs.filter((x) => x === n); s.spawnT = 9; const g = step && (n.state === 'lunge' || (n.state === 'coil' && n.t < s.coil - 0.25)); s.step(1 / 60, g ? { dx: Math.sin(n.a), dy: -Math.cos(n.a), dash: n.state === 'lunge' || n.t < 0.1, shock: false } : still); if (n.state === 'lunge') on = true; if (was === 'lunge' && n.state === 'tired') { all++; if (s.evs.some((e) => e.k === 'hurt')) hit++; break; } was = n.state; s.evs = []; } if (!on) continue; } return [hit, all]; };
  const a = go(false), b = go(true); A += a[0] / Math.max(1, a[1]); B += b[0] / Math.max(1, b[1]); N++; console.log(String(t).padStart(2), id.padEnd(16), 'still', a.join('/'), ' steps aside', b.join('/'));
}
console.log('lands on a still target', (100 * A / N).toFixed(0) + '%, on one who steps aside', (100 * B / N).toFixed(0) + '%');
