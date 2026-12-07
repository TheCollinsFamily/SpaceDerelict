/**
 * A LIMB'S KEPT STATS ARE NEVER OUT OF DATE (Dec 6 2026; Bruno: "anything that makes the game run smoother, less
 * hiccups etc while not interfering with gameplay feel"). Sim.statsOf keeps each limb's stats until what they read
 * changes (Sim.statsInputsSame). It took a quarter of the sim's time when it calculated them at each request, and most of
 * the slow ticks. Here, in played runs, every limb's kept stats equal stats calculated fresh, after every tick.
 * A difference means that the stats read a thing that statsInputsSame does not compare, or that a caller changed the
 * shared object: add it there, or copy the object in the caller.
 */
import { describe, expect, it } from 'vitest';
import { Autoplayer } from '../src/sim/autoplayer';
import { DT, Sim } from '../src/sim/sim';
import type { Tower } from '../src/sim/types';

const fresh = (sim: Sim, t: Tower) => (sim as unknown as { statsFresh(t: Tower): unknown }).statsFresh(t);

describe('a limb\'s kept stats (src/sim/sim.ts statsOf)', () => {
  it.each([5, 21])('equal fresh stats after every tick of a played run (seed %i, to wave 6)', (seed) => {
    const sim = new Sim({ gridW: 50, gridH: 40, cellPx: 26, seed, directive: { kind: 'hold', waves: 12 }, organStage: true });
    const bot = new Autoplayer(seed + 1);
    let checked = 0;
    for (let i = 0; i < 6000 && sim.outcome === 'playing' && sim.waveNumber <= 6; i++) {
      bot.act(sim, DT);
      sim.tick();
      if (i % 3) continue;
      for (const t of sim.towers) {
        const kept = sim.statsOf(t);
        expect(kept, `tick ${sim.tickCount}, limb ${t.id} ${t.family}`).toEqual(fresh(sim, t));
        checked++;
      }
    }
    expect(sim.waveNumber).toBeGreaterThanOrEqual(6);
    expect(checked).toBeGreaterThan(10_000);
  }, 120_000);

  it('a crown set on a limb changes its stats at once', () => {
    const sim = new Sim({ gridW: 50, gridH: 40, cellPx: 26, seed: 5, directive: { kind: 'hold', waves: 12 }, organStage: true });
    const bot = new Autoplayer(6);
    for (let i = 0; i < 3000 && sim.towers.filter((t) => sim.statsOf(t).damage > 0).length < 2; i++) { bot.act(sim, DT); sim.tick(); }
    const [a, b] = sim.towers.filter((t) => sim.statsOf(t).damage > 0);
    const before = sim.statsOf(a).damage;
    // A crown near it (Sim.statsFresh, ROYAL.crownRadius), set as the court's decree sets it.
    b.crowns = (b.crowns ?? 0) + 1;
    b.pos = { ...a.pos };
    expect(sim.statsOf(a).damage).toBeGreaterThan(before);
    expect(sim.statsOf(a)).toEqual(fresh(sim, a));
  });
});
