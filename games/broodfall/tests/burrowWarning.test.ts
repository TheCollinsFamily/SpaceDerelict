/**
 * The burrow's hover warns when the dig leaves too little war meat for any limb in the hand (a playtester, Dec 2 2026:
 * he burrowed in mission 1, could not buy a limb for the first wave and barely lived). Sim.burrowStrandsHand says when.
 */
import { describe, expect, it } from 'vitest';
import { Sim, towerSpec } from '../src/sim/sim';
import { BALANCE as B } from '../content/data';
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
