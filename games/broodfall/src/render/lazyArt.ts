/**
 * ART THAT LOADS WHEN A DEPLOYMENT NEEDS IT (Nov 30 2026).
 *
 * The page loaded every limb and every unit at its start, behind the main menu. The browser holds each atlas
 * decoded at full size: 2.0 GB for the 38 limbs and 0.7 GB for the units. Measured: the RAM of the page followed the
 * art that arrived, 1 MB for 1 MB, to 3.3 GB in 16 s. That was the same on the menu, in the ship and in a run.
 * A deployment needs 2 limbs and 7 kinds of unit at its start, and 11 limbs and 16 kinds at wave 4 (an automatic run).
 *
 * So the atlas of a limb or a unit is loaded the first time something needs it. `get` gives the art when it is in,
 * and starts the load when it is not. The board draws a plain mark for that moment, as it does for a picture that
 * failed. `artNeeds` says what a deployment needs soon: the hand and the next wave. The board asks for that ahead of
 * time (`want`), so a mark is rare.
 */
import type { Sim } from '../sim/sim';
import type { EnemyKind } from '../sim/types';
import { coreStageOf } from './coreStage';

export class LazyArt<A, V> implements Iterable<[string, V]> {
  private readonly done = new Map<string, V>();
  private readonly asked = new Map<string, Promise<void>>();

  /** `known`: the manifest's entries by id. `load`: loads one of them, null when a file of it failed. */
  constructor(private readonly known: Record<string, A> = {}, private readonly load: (id: string, art: A) => Promise<V | null> = async () => null) {}

  /** The art when it is in. The first ask for one that is not in starts its load. */
  get(id: string): V | undefined {
    const v = this.done.get(id);
    if (v === undefined) void this.want(id);
    return v;
  }

  /** The art when it is in. This does not start a load. */
  loaded(id: string): V | undefined { return this.done.get(id); }

  /** Whether the art is in. */
  has(id: string): boolean { return this.done.has(id); }

  /** Puts in art that was loaded elsewhere (a limb's upgrade look). */
  set(id: string, v: V): void { this.done.set(id, v); }

  /** Starts the load of one piece of art, one time. The promise ends when the art is in or failed, and never rejects. */
  want(id: string): Promise<void> {
    const going = this.asked.get(id);
    if (going) return going;
    const art = this.known[id];
    if (art === undefined || this.done.has(id)) return Promise.resolve();
    const job = this.load(id, art).then((v) => { if (v) this.done.set(id, v); }, () => undefined);
    this.asked.set(id, job);
    return job;
  }

  /** Starts the load of each, and ends when all are in or failed. */
  wantAll(ids: Iterable<string>): Promise<void> {
    return Promise.all([...ids].map((id) => this.want(id))).then(() => undefined);
  }

  /**
   * Takes a piece of art out (to free its files: BoardArtSet.dropUnit, dropLimb). The next `get` loads it again.
   * A load still going is left to finish: its art comes in as usual.
   */
  drop(id: string): V | undefined {
    const v = this.done.get(id);
    if (v === undefined) return undefined;
    this.done.delete(id);
    this.asked.delete(id);
    this.dropped++;
    return v;
  }

  /** How many pieces of art were taken out so far (the beats). */
  dropped = 0;

  /** The ids asked for so far, in or not. */
  get askedFor(): string[] { return [...this.asked.keys()]; }

  get size(): number { return this.done.size; }
  keys(): IterableIterator<string> { return this.done.keys(); }
  values(): IterableIterator<V> { return this.done.values(); }
  [Symbol.iterator](): IterableIterator<[string, V]> { return this.done[Symbol.iterator](); }
}

/**
 * The science caste and the engineer do not come in a wave's row: the hive's interest sends them at any moment
 * (src/sim/sim.ts, the growth phase). Their pictures are asked for when a deployment starts.
 */
export const UNITS_AT_ANY_MOMENT: EnemyKind[] = ['researcher', 'thief', 'infiltrator', 'dartgun', 'engineer'];

/**
 * What a deployment needs soon: the limbs in the hand and on the board, the units on the board, the units of the next
 * wave, and the units that come at any moment. A unit that is made in the middle of a wave by another unit is not
 * here: the board asks for it when it is first drawn.
 */
export function artNeeds(sim: Sim): { limbs: string[]; units: string[]; coreStage: number } {
  const limbs = new Set<string>();
  for (const c of sim.hand) limbs.add(c.family);
  for (const t of sim.towers) limbs.add(t.family);
  const units = new Set<string>(UNITS_AT_ANY_MOMENT);
  for (const e of sim.enemies) units.add(e.kind);
  for (const k of Object.keys(sim.previewNextWave())) units.add(k);
  // The core's stage now (a resumed run, a defence deployment): the board loads that stage first (src/render/coreStages.ts).
  return { limbs: [...limbs], units: [...units], coreStage: coreStageOf(sim.stats.limbsGrown, sim.cfg.coreStage) };
}
