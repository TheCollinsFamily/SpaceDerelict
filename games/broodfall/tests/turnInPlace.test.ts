/**
 * A LIMB TURNS IN PLACE (a playtester, Dec 5 2026, of the Impaler: "since it anchors at a corner, it moves a lot when
 * rotated, to the point that it seems to have completely moved off"). Turned where there is room, a shaped limb keeps
 * its middle, and four quarter turns bring it back to the ground it started on.
 */
import { describe, expect, it } from 'vitest';
import { Sim } from '../src/sim/sim';
import type { RootDir, SimConfig } from '../src/sim/types';

const CFG: SimConfig = { gridW: 50, gridH: 40, cellPx: 26, seed: 1234 };
const NEXT: Record<RootDir, RootDir> = { S: 'W', W: 'N', N: 'E', E: 'S' };

function simWith(): Sim {
  const s = new Sim({ ...CFG });
  for (let i = 0; i < 900; i++) s.tick();
  s.meat.war = 9999;
  s.meat.science = 9999;
  s.hand[0] = { id: 9001, family: 'impaler' };
  return s;
}

describe('an impaler turned where there is room', () => {
  it('keeps its middle on every turn and is back on its own ground after four', () => {
    const s = simWith();
    const w = CFG.gridW;
    // A spot with room all round: the 3 by 3 block about its middle is buildable at every facing.
    let built = false;
    for (let c = 0; c < s.map.cells.length && !built; c++) {
      const ground = s.groundFor(c, 'impaler', 'S');
      if (!ground) continue;
      const mid = ground[1];
      const block: number[] = [];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) block.push(mid + dy * w + dx);
      const kind = s.map.cells[mid];
      const high = s.map.heights[mid];
      if (!block.every((b) => !s.isOccupied(b) && s.isCreeped(b) && b !== s.map.coreCell && s.map.cells[b] === kind && s.map.heights[b] === high)) continue;
      built = s.issue({ kind: 'build', cardIndex: 0, cell: ground[0], facing: 'S' }).ok;
    }
    expect(built).toBe(true);
    const t = s.towers[s.towers.length - 1];
    const start = [...t.cells!].sort((a, b) => a - b);
    const mid = { ...t.pos };
    let dir: RootDir = 'S';
    for (let i = 0; i < 4; i++) {
      dir = NEXT[dir];
      expect(s.issue({ kind: 'set-facing', towerId: t.id, dir }).ok).toBe(true);
      expect(Math.hypot(t.pos.x - mid.x, t.pos.y - mid.y)).toBeLessThan(1);
    }
    expect([...t.cells!].sort((a, b) => a - b)).toEqual(start);
  });
});
