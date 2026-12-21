/**
 * CAN THIS LANDING MEET THAT GOAL? (a playtester, Dec 14 2026, on dares and forms the level could not meet: "Everything
 * burns" wants 40 bodies on fire at once where fewer than 40 ever stand together; a quota of militia on a hunt that
 * brings a handful.) The briefing offers only what the deployment can meet (src/meta/campaign.ts boardFor, daresFor,
 * experimentsFor), and says so of a pinned notebook page that this landing cannot.
 *
 * An ESTIMATE from the orders alone, on the side of not offering. The sim's wave row follows the threat (kills, waves
 * cleared), so the row of each wave is the one a winning run was measured at (LADDER). Pure; tests/feasible.test.ts.
 */
import { COURT_WAVES, BALANCE as B, TOWERS, WAVE_TABLE } from '../../content/data';
import { LAST_MISSION } from '../../content/campaign';
import { castesOpen, enemySpec, themeOf } from '../sim/sim';
import type { EnemyKind, SimConfig } from '../sim/types';
import type { GoalInstance } from './goals';

/** The wave table's row that wave n of a full deployment comes at (measured Dec 15 2026; the last for every wave after). */
const LADDER = [0, 0, 1, 3, 5, 5, 5, 5, 6];
/** Waves that a directive which ends on a deed sends: measured 4 to bank a harvest, 7 to 8 until the royal falls. */
const HARVEST_WAVES = 4;
const ROYAL_WAVES = 7;
/** Of one wave's bodies, the share that can stand burning together: they come in squads, and the front ones die. */
const AT_ONCE = 0.5;
/** Of the bodies of one kind that are sent, the share a quota may ask for. */
const QUOTA = 0.85;
/** Limbs that can stand at once, for each wave of the deployment (measured: 46 in 7 waves, 54 in 9, 17 in 3). */
const LIMBS_A_WAVE = 5;

export interface Sent {
  waves: number;
  /** Bodies sent over the whole deployment, by kind. */
  kinds: Partial<Record<EnemyKind, number>>;
  /** The largest wave, in bodies. */
  largest: number;
  science: boolean;
  /** A royal takes the field for certain. */
  royal: boolean;
}

/** What a deployment with these orders sends. */
export function sends(cfg: Partial<SimConfig>): Sent {
  const dir = cfg.directive ?? { kind: 'hold' as const, waves: 8 };
  const waves = cfg.oneWave ? 1 : dir.kind === 'hold' ? dir.waves : dir.kind === 'harvest' ? HARVEST_WAVES : ROYAL_WAVES;
  const open = castesOpen(cfg as SimConfig, dir);
  const out: Sent = { waves, kinds: {}, largest: 0, science: open.science && !cfg.oneWave, royal: dir.kind === 'royal' || (!!cfg.lateHost && waves >= COURT_WAVES.length) };
  for (let n = 1; n <= waves; n++) {
    const court = !!cfg.lateHost && n <= cfg.lateHost.turns;
    // As the sim counts it (waveDepth): the first wave is its row as written.
    const depth = cfg.oneWave ? cfg.oneWave.asWave : n - 1;
    const row = cfg.oneWave ? cfg.oneWave.minTier : cfg.lateHost ? LAST_MISSION.minTier : LADDER[Math.min(n, LADDER.length) - 1];
    const comp = court ? COURT_WAVES[Math.min(n, COURT_WAVES.length) - 1] : WAVE_TABLE[row];
    let size = 0;
    for (const [k, count] of Object.entries(comp)) {
      const kind = k as EnemyKind;
      if ((cfg.bannedEnemies ?? []).includes(kind)) continue;
      // The sim's own growth of a wave (startSiege, "the risk law").
      const grow = court ? 1 : 1 + depth * B.waveCountScale * (B.riskBaseline / enemySpec(kind).risk);
      const bodies = Math.round((count ?? 0) * grow * (cfg.waveScale ?? 1));
      out.kinds[kind] = (out.kinds[kind] ?? 0) + bodies;
      size += bodies;
    }
    out.largest = Math.max(out.largest, size);
  }
  return out;
}

/** The limbs this deployment can deal. */
function dealt(cfg: Partial<SimConfig>): typeof TOWERS {
  const organs = new Set<string>(['core', ...(cfg.organPool ?? []), ...(cfg.startOrgans ?? [])]);
  return TOWERS.filter((t) => t.weight > 0 && (!cfg.organPool || organs.has(themeOf(t.family))));
}

/** The kinds of limb this deployment can deal. */
function limbKinds(cfg: Partial<SimConfig>): number {
  return dealt(cfg).length;
}

/** Can a deployment with these orders meet the goal? True for every goal that is only a matter of how he plays. */
export function canMeet(g: GoalInstance, cfg: Partial<SimConfig>): boolean {
  const s = sends(cfg);
  const dir = cfg.directive;
  const [kind, arg] = g.def.measure.split(':');
  if (g.def.cmp === '<=') return true;
  if (kind === 'kills') {
    if (arg === 'royal') return s.royal;
    // The engineer that raises a station sets out from engineerMinWave, and needs a wave or two to walk and build.
    if (arg === 'fieldstation') return s.science && s.waves >= B.engineerMinWave + 2;
    const sent = arg === 'any' ? Object.values(s.kinds).reduce((a, n) => a + (n ?? 0), 0) : s.kinds[arg as EnemyKind] ?? 0;
    return g.target <= sent * QUOTA;
  }
  if (kind === 'families') return limbKinds(cfg) >= g.target;
  if (kind === 'family' && arg === 'cage') return s.royal;
  if (kind !== 'stat') return true;
  switch (arg) {
    case 'maxBurning': return g.target <= s.largest * AT_ONCE;
    case 'royalsEaten': case 'royalsCaptured': return s.royal;
    // A harvest ends the moment its own amount is banked.
    case 'scienceBanked': return s.science && (dir?.kind !== 'harvest' || g.target <= dir.science);
    case 'limbsCarriedOff': case 'limbsRecovered': return s.science && s.waves >= 3;
    // He starts every wave himself, so each start counts; and one wave must be spared for a hands-off one.
    case 'earlyCalls': return s.waves >= g.target;
    case 'pacifistWaves': return s.waves > g.target;
    case 'maxLimbs': return g.target <= s.waves * LIMBS_A_WAVE;
    // Only a limb grown from an eaten Den or Brood Pit regrows, at a wave's clear (src/sim/sim.ts waveHeal; a playtester,
    // Dec 21 2026: "some of the level goals are regenerating ... limb tissue. So far I haven't found a way to do this").
    case 'healed': return s.waves >= 2 && dealt(cfg).some((t) => t.family === 'brood' || t.family === 'hatch');
    default: return true;
  }
}

