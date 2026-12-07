/**
 * WHAT MOVES IS DRAWN BETWEEN TWO TICKS (src/render/tickBlend.ts, Dec 6 2026): a unit glides between the ten ticks of
 * a second instead of jumping at each, and the sim keeps its own positions.
 */
import { describe, expect, it } from 'vitest';
import { TickBlend } from '../src/render/tickBlend';
import type { Sim } from '../src/sim/sim';

function world() {
  const unit = { pos: { x: 0, y: 0 } };
  const shot = { pos: { x: 100, y: 0 } };
  const sim = { enemies: [unit], projectiles: [shot], broodlings: [], mothers: [], infestors: [], harriers: [], mules: [], tickCount: 0 };
  const tick = (b: TickBlend, move: () => void) => { b.before(sim as unknown as Sim); move(); sim.tickCount++; b.after(sim as unknown as Sim); };
  return { unit, shot, sim: sim as unknown as Sim & { tickCount: number }, tick };
}

describe('drawing between ticks (src/render/tickBlend.ts)', () => {
  it('draws a unit part of the way from its last place to its place now, and gives the sim its place back', () => {
    const { unit, shot, sim, tick } = world();
    const b = new TickBlend();
    tick(b, () => { unit.pos.x = 10; shot.pos.x = 120; });
    let seen: number[] = [];
    b.draw(sim, 0.25, () => { seen = [unit.pos.x, shot.pos.x]; });
    expect(seen).toEqual([2.5, 105]);
    expect([unit.pos.x, shot.pos.x]).toEqual([10, 120]);
  });

  it('draws a teleport where it lands, not on the way', () => {
    const { unit, sim, tick } = world();
    const b = new TickBlend();
    tick(b, () => { unit.pos.x = 500; });
    let seen = 0;
    b.draw(sim, 0.5, () => { seen = unit.pos.x; });
    expect(seen).toBe(500);
  });

  it('draws as it is after a tick it did not see (the AI-play API steps the sim itself)', () => {
    const { unit, sim, tick } = world();
    const b = new TickBlend();
    tick(b, () => { unit.pos.x = 10; });
    unit.pos.x = 20;
    sim.tickCount++;
    let seen = 0;
    b.draw(sim, 0.5, () => { seen = unit.pos.x; });
    expect(seen).toBe(20);
  });

  it('gives the positions back when the draw throws', () => {
    const { unit, sim, tick } = world();
    const b = new TickBlend();
    tick(b, () => { unit.pos.x = 10; });
    expect(() => b.draw(sim, 0.5, () => { throw new Error('draw'); })).toThrow('draw');
    expect(unit.pos.x).toBe(10);
  });

  it('sets a position that two things share one time', () => {
    const { unit, sim, tick } = world();
    (sim.broodlings as unknown as Array<{ pos: { x: number; y: number } }>).push({ pos: unit.pos });
    const b = new TickBlend();
    tick(b, () => { unit.pos.x = 10; });
    let seen = 0;
    b.draw(sim, 0.5, () => { seen = unit.pos.x; });
    expect(seen).toBe(5);
    expect(unit.pos.x).toBe(10);
  });
});
