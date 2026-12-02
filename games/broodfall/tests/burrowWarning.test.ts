/**
 * The burrow's hover warns when the dig leaves too little war meat for any limb in the hand (a playtester, Dec 2 2026:
 * he burrowed in mission 1, could not buy a limb for the first wave and barely lived). Sim.burrowStrandsHand says when.
 * It also warns when the new gate is under half as far from the core as the nearest gate now (wave 2 came through his
 * burrow and he died at once). Sim.burrowGateReach says how near.
 */
import { describe, expect, it } from 'vitest';
import { Sim, towerSpec } from '../src/sim/sim';
import { BALANCE as B } from '../content/data';
import { CellType } from '../src/sim/citymap';
import type { CardInstance, TowerFamily } from '../src/sim/types';

const hand = (...families: TowerFamily[]): CardInstance[] => families.map((family, id) => ({ id, family }));

function sim(war: number, cards: CardInstance[]): Sim {
  const s = new Sim({ gridW: 50, gridH: 40, cellPx: 26, seed: 1234 });
  s.meat = { war, science: 0, royal: 0 };
  s.hand = cards;
  return s;
}

describe('the burrow warns when it strands the hand', () => {
  it("mission 1's start: 30 war, a spitter and a lasher; a burrow leaves 10, too little for either", () => {
    expect(towerSpec('spitter').cost.war).toBeGreaterThan(30 - B.burrowCost);
    expect(sim(30, hand('spitter', 'lasher')).burrowStrandsHand()).toBe(true);
  });

  it('no warning when a card stays affordable after the dig', () => {
    expect(sim(30 + 20, hand('spitter', 'lasher')).burrowStrandsHand()).toBe(false);
    // A Spine Wall at its narrowest costs 10 war: 30 - 20 still buys it.
    expect(sim(30, hand('spitter', 'spine')).burrowStrandsHand()).toBe(false);
    expect(sim(30, [{ id: 0, family: 'lasher', free: true }]).burrowStrandsHand()).toBe(false);
  });

  it('no warning when nothing in the hand was affordable before the dig either', () => {
    expect(sim(12, hand('spitter', 'lasher')).burrowStrandsHand()).toBe(false);
  });
});

/** Every burrow site on a fresh board, one for each wall, with the smoke cell a hover finds it from. */
function sites(s: Sim) {
  const out = new Map<string, { cell: number; slot: number; mouth: number[] }>();
  for (let c = 0; c < s.map.cells.length; c++) {
    if (s.map.cells[c] !== CellType.Void) continue;
    const site = s.burrowSiteAt(c);
    if (site && !site.blocked && !out.has(`${site.slot}${site.edge}`)) out.set(`${site.slot}${site.edge}`, { cell: c, slot: site.slot, mouth: site.mouth });
  }
  return [...out.values()];
}

describe('the burrow warns when its gate is far nearer the core than every gate now', () => {
  for (const seed of [7, 1234, 42]) {
    it(`seed ${seed}: a wall of the core's own district warns, a farther wall does not, and the dug gate is where it said`, () => {
      const s = new Sim({ gridW: 50, gridH: 40, cellPx: 26, seed });
      s.meat.war = 999;
      const W = s.cfg.gridW;
      const coreSlot = Math.floor(Math.floor(s.map.coreCell / W) / 10) * s.map.slotsX + Math.floor((s.map.coreCell % W) / 10);
      const all = sites(s);
      const home = all.find((x) => x.slot === coreSlot)!;
      expect(home).toBeDefined();
      const reach = s.burrowGateReach(s.burrowSiteAt(home.cell)!);
      expect(reach.warn).toBe(true);
      const far = all.filter((x) => x.slot !== coreSlot).map((x) => s.burrowGateReach(s.burrowSiteAt(x.cell)!));
      expect(far.length).toBeGreaterThan(0);
      for (const r of far) expect(r.warn).toBe(false);
      expect(s.issue({ kind: 'burrow', cell: home.cell }).ok).toBe(true);
      // The new gate is where the hover said (its mouth is two cells wide: the gate is on one of them), and it is now
      // the nearest gate.
      const after = s.burrowGateReach({ slot: home.slot, edge: 'n', mouth: home.mouth, carve: [], blocked: false });
      expect(Math.abs(after.nearest - reach.gate)).toBeLessThanOrEqual(1);
      expect(after.nearest).toBeLessThan(reach.nearest);
    });
  }
});
