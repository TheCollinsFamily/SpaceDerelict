/**
 * A DEPLOYMENT SAVED MID-RUN (Collins, Oct 29 2026: "in the settings menu that appears when you hit escape there is not
 * an easy way to save and exit to desktop or main menu"). The sim is deterministic (src/sim/rng.ts: it never touches
 * Math.random), so a run is saved as what made it: its config, every order the player gave with the tick it was given
 * at, and how many ticks it ran. Loading builds the same Sim and plays those orders back (about a second for an
 * hour's run). One run is kept: a new deployment replaces it, a finished one clears it.
 */
import type { Command, SimConfig } from '../sim/types';

export interface RunSave {
  /**
   * 2 since CHYME (Nov 22 2026: organs bought with chyme, DESIGN.md "Chyme"). A v1 save was played when organs cost war
   * and science; it is loaded with SimConfig.organEconomy 'meat', so its orders replay into the run it was, and that one
   * deployment is finished under the rules it was started under. The next deployment is chyme.
   * 3 since the skirmish world UNFOLDS (Nov 23 2026: the organ shelf opens a block at a time, organsPerStage, the court
   * from courtFromWave; DESIGN.md "The world unfolds"). A v2 skirmish is loaded with SimConfig.unfold false, so an organ
   * its player grew at wave 1 is not refused on replay.
   */
  v: 1 | 2 | 3;
  /** The address the run was played at (its seed set), so the page around the board is the same one. */
  search: string;
  kind: 'campaign' | 'skirmish';
  /** A campaign run's territory (the pending deployment it belongs to). */
  territory?: string;
  cfg: SimConfig;
  /** Every order, at the sim tick it was given at (ticks counted by Sim.tickCount). */
  cmds: Array<{ t: number; c: Command }>;
  ticks: number;
  speed: number;
  wave: number;
  savedAt: number;
}

const KEY = 'broodfall-run-save';

export function loadRunSave(): RunSave | null {
  try {
    const raw = localStorage.getItem(KEY);
    const r = raw ? (JSON.parse(raw) as RunSave) : null;
    return r && (r.v === 1 || r.v === 2 || r.v === 3) && r.cfg && Array.isArray(r.cmds) ? migrateRunSave(r) : null;
  } catch { return null; }
}

/** A save from before chyme (v1) replays under the economy it was played in. */
export function migrateRunSave(r: RunSave): RunSave {
  // A save from before the world unfolded (v1, v2) replays with the whole shelf open, as it was played.
  if (r.v !== 3 && r.cfg.unfold === undefined) r = { ...r, cfg: { ...r.cfg, unfold: false } };
  if (r.v !== 1 || r.cfg.organEconomy) return r;
  return { ...r, cfg: { ...r.cfg, organEconomy: 'meat' } };
}

export function saveRunSave(r: RunSave): void {
  try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { /* not kept: private mode, a full disk */ }
}

export function clearRunSave(): void {
  try { localStorage.removeItem(KEY); } catch { /* ok */ }
}

/**
 * The address the menu's RESUME DEPLOYMENT goes to: the address the run was played at, with the order to start at
 * once (autostart=1) and to resume (resume=1). A skirmish started by a click on SKIRMISH is played at the menu's own
 * address, which has no autostart=1. The page showed the menu again at that address and the run did not come back
 * (Nov 30 2026). A campaign run's address already starts at once (campaign=run): the order changes nothing there.
 */
export function resumeSearch(run: Pick<RunSave, 'search'>): string {
  const q = new URLSearchParams(run.search);
  q.set('autostart', '1');
  q.set('resume', '1');
  return `?${q.toString()}`;
}

/** Something that plays orders into a sim and ticks it (a Sim; an interface so the tests can hold it to this). */
export interface Replayable {
  tickCount: number;
  outcome: string;
  tick(): void;
  issue(c: Command): unknown;
}

/**
 * Play a saved run into a fresh sim built from its config: each order at its tick, then on to the saved tick count.
 * A tick that does not advance (a district draft waiting for its pick, the setup held for the player) stops the
 * catch-up there, as it did in play: the next order is what moved it on.
 */
export function replayRun(sim: Replayable, save: Pick<RunSave, 'cmds' | 'ticks'>): void {
  const upTo = (t: number) => {
    while (sim.tickCount < t && sim.outcome === 'playing') {
      const before = sim.tickCount;
      sim.tick();
      if (sim.tickCount === before) return;
    }
  };
  for (const { t, c } of save.cmds) {
    upTo(t);
    sim.issue(c);
  }
  upTo(save.ticks);
}
