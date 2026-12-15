/**
 * Goals over a run: the Requisition Board, the dares, the experiments' goals.
 * A goal is a MEASURE (content/campaign.ts) compared with a target.
 */
import type { BoardSnapshot } from '../sim/boardSnapshot';
import type { GoalDef } from '../../content/campaign';
import { TOWERS } from '../../content/data';
import type { RunStats, TowerFamily } from '../sim/types';

/** What a finished run reports to the campaign. */
export interface RunReport {
  won: boolean;
  wavesCleared: number;
  coreEndFrac: number;
  scienceBanked: number;
  stats: RunStats;
  /** The board as the run left it (kept when it was won: a defence there opens on it; src/sim/boardSnapshot.ts). */
  board?: BoardSnapshot;
}

export interface GoalInstance {
  def: GoalDef;
  target: number;
}

export interface GoalResult extends GoalInstance {
  value: number;
  met: boolean;
  /** Why it could no longer be met, in a few words (goalBroken). */
  broken?: string;
}

/** The goal at a territory's tier (targets grow with the tier). */
export function instance(def: GoalDef, tier: number): GoalInstance {
  const scale = def.tierScale ?? 0.25;
  return { def, target: Math.round(def.target * (1 + scale * tier)) };
}

/** The goal's text with its target filled in. */
export function goalText(g: GoalInstance): string {
  return g.def.text.replace('{n}', String(g.target));
}

/** Read a measure off a run. */
export function measure(m: string, r: RunReport): number {
  const [kind, arg] = m.split(':');
  const s = r.stats;
  switch (kind) {
    case 'kills':
      return arg === 'any'
        ? Object.values(s.kills).reduce((a, b) => a + (b ?? 0), 0)
        : s.kills[arg as keyof typeof s.kills] ?? 0;
    case 'family': return s.killsByFamily[arg as TowerFamily] ?? 0;
    case 'cause': return s.killsByCause[arg] ?? 0;
    case 'stat': {
      if (arg === 'scienceBanked') return r.scienceBanked;
      const v = (s as unknown as Record<string, unknown>)[arg];
      return typeof v === 'number' ? v : 0;
    }
    case 'coreEnd': return Math.round(r.coreEndFrac * 100);
    case 'families': return s.families.length;
    case 'only': return s.families.length > 0 && s.families.every((f) => f === arg) ? 1 : 0;
    case 'lastWaveCreepOnly': {
      const kills = Object.entries(s.lastWaveKillsByCause);
      return kills.length > 0 && kills.every(([c]) => c === 'creep') ? 1 : 0;
    }
    case 'won': return r.won ? 1 : 0;
    case 'coreLowWin': return r.won && s.coreMinFrac < 0.1 ? 1 : 0;
    default: return 0;
  }
}

export function evaluate(goals: GoalInstance[], r: RunReport): GoalResult[] {
  return goals.map((g) => {
    const value = measure(g.def.measure, r);
    const hit = (g.def.cmp ?? '>=') === '<=' ? value <= g.target : value >= g.target;
    const broken = goalBroken(g, r);
    return { ...g, value, met: hit && (!g.def.needsWin || r.won), ...(broken ? { broken } : {}) };
  });
}

/**
 * GOALS THAT BREAK (a playtester, Dec 14 2026: he won "Only spitters" and it "still showed as failed, which was very
 * frustrating"). "Nothing but spitters" and "no more than n" can be lost for good in the middle of a run, and the game
 * never said so. These two say it: goalBroken after the fact (the panel and the report), brokenBy before the click.
 */
export function goalBroken(g: GoalInstance, r: Pick<RunReport, 'stats'>): string | null {
  const [kind, arg] = g.def.measure.split(':');
  if (kind === 'only') {
    const others = r.stats.families.filter((f) => f !== arg);
    return others.length ? `you grew ${others.map((f) => towerName(f)).join(', ')}` : null;
  }
  // The counters only ever grow, so past the limit there is no way back ('coreEnd' heals: it is not one of them).
  if (g.def.cmp === '<=' && kind === 'stat') {
    const v = (r.stats as unknown as Record<string, unknown>)[arg];
    return typeof v === 'number' && v > g.target ? `${v}, the limit was ${g.target}` : null;
  }
  return null;
}

/** Would this act (growing a limb of `grow`, or eating one) fail the goal for good? Not when it has failed already. */
export function brokenBy(g: GoalInstance, stats: RunStats, act: { grow?: TowerFamily; eat?: boolean }): boolean {
  if (goalBroken(g, { stats })) return false;
  const [kind, arg] = g.def.measure.split(':');
  if (kind === 'only') return !!act.grow && act.grow !== arg;
  return !!act.eat && g.def.measure === 'stat:cannibalized' && g.def.cmp === '<=' && stats.cannibalized + 1 > g.target;
}

const towerName = (f: TowerFamily): string => TOWERS.find((t) => t.family === f)?.name ?? f;
