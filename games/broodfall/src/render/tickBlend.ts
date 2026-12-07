/**
 * WHAT MOVES IS DRAWN BETWEEN TWO TICKS (Dec 6 2026, Bruno: "anything that makes the game run smoother, less hiccups
 * etc while not interfering with gameplay feel and/or graphics").
 *
 * The sim moves things ten times a second (DT 0.1 s). The board draws sixty times a second. Before, the board drew a
 * unit where the last tick put it. So at 1× a unit stood still for six frames and then jumped.
 * Now the board draws each thing that walks or flies part of the way along its last step. The part is how far the
 * clock is into the next tick. The sim never sees this. This class sets the positions for the draw only, and puts
 * them back at once after it. So the picture is at most one tick behind the sim (0.1 s at 1×, less at 3× and 8×).
 * The townsfolk ease in a similar way (IsoRenderer.drawTownsfolk).
 *
 * Use: `before(sim)` before each tick, `after(sim)` after it, then `draw(sim, frac, () => renderer.draw(...))`.
 */
import type { Sim } from '../sim/sim';

interface Mover { pos: { x: number; y: number } }

/** A jump longer than this in one tick is a teleport (a unit that burrows up, a body carried off): drawn as it is. */
const MAX_STEP = 60;

/** The lists of things that walk or fly, each tick (not the limbs, which stand). */
function moversOf(sim: Sim): ReadonlyArray<ReadonlyArray<Mover>> {
  return [sim.enemies, sim.projectiles, sim.broodlings, sim.mothers, sim.infestors, sim.harriers, sim.mules];
}

export class TickBlend {
  /** Where each thing stood before the last tick. */
  private was = new Map<Mover, { x: number; y: number }>();
  private spare = new Map<Mover, { x: number; y: number }>();
  /** The tick count after the last tick that `before` saw: a tick made elsewhere (the AI-play API) is drawn as it is. */
  private tickAt = -1;
  private held: Array<{ m: Mover; x: number; y: number }> = [];
  /** The position objects set this draw: one that two things share is set once. */
  private done = new Set<object>();

  /** Call before each tick: records where each thing stands. */
  before(sim: Sim): void {
    const next = this.spare;
    next.clear();
    for (const list of moversOf(sim)) {
      for (const m of list) {
        const old = this.was.get(m);
        if (old) { old.x = m.pos.x; old.y = m.pos.y; next.set(m, old); } else next.set(m, { x: m.pos.x, y: m.pos.y });
      }
    }
    this.spare = this.was;
    this.was = next;
    this.tickAt = -1;
  }

  /** Call after each tick. */
  after(sim: Sim): void { this.tickAt = sim.tickCount; }

  /**
   * Runs `draw` with each thing set `frac` (0..1) of the way from where it stood before the last tick to where it
   * stands, and puts every position back after it, even if the draw throws.
   */
  draw(sim: Sim, frac: number, draw: () => void): void {
    const held = this.held;
    held.length = 0;
    if (this.tickAt === sim.tickCount && frac < 1) {
      const f = Math.max(0, frac);
      const done = this.done;
      done.clear();
      for (const list of moversOf(sim)) {
        for (const m of list) {
          const w = this.was.get(m);
          if (!w) continue;
          const dx = m.pos.x - w.x;
          const dy = m.pos.y - w.y;
          if (dx === 0 && dy === 0) continue;
          if (dx * dx + dy * dy > MAX_STEP * MAX_STEP || done.has(m.pos)) continue;
          done.add(m.pos);
          held.push({ m, x: m.pos.x, y: m.pos.y });
          m.pos.x = w.x + dx * f;
          m.pos.y = w.y + dy * f;
        }
      }
    }
    try { draw(); } finally {
      for (const h of held) { h.m.pos.x = h.x; h.m.pos.y = h.y; }
      held.length = 0;
      this.done.clear();
    }
  }
}
