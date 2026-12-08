/**
 * THE CAMPAIGN SOAK: whole campaigns, each mission PLAYED in the real sim, to find crashes before a tester does
 * (Bruno, Dec 7 2026: "automated tests ... to ensure the game's campaign can be played without crashes").
 *
 * It walks a campaign by the game's own rules (src/meta/campaign.ts), as tools/measure/after-mission.measure.ts does.
 * For each mission it builds the sim from plan() the way src/main.ts does, and the bot (src/sim/autoplayer.ts) plays
 * it to its end. The real result goes to finish(), with the board the run left, so a defence opens on it.
 *
 * A mission FAILS the soak when:
 *   - the sim or the bot throws (the stack, the seed, the mission and the tick are kept),
 *   - a number goes bad (NaN or Infinity in the core, the meat, a unit or a limb),
 *   - it does not end inside MAX_TICKS (a stalemate, or a stage that waits for a player forever).
 * The bot plays with its EXERCISE switch on: it also sends the commands it never needs to win (stances, alerts, a
 * Broodmother's net, butcher, burrow...), and the walk buys the organs that bear units first. The report counts each
 * command kind sent and accepted, so it shows which commands the soak really put through the sim.
 * A mission the bot LOSES is not a fault of the game. The walk then counts it as won, so the campaign goes on to
 * every territory, the defences, the finale and the last mission. The report says which were lost.
 *
 *   npx vite-node tools/measure/campaign-soak.ts -- [--seeds 1,2,3] [--faction delegation] [--max-missions 60]
 *
 * The report: notes/soak/campaign-soak-<date>.md and .json. One line a mission is printed as it ends.
 */
import fs from 'node:fs';
import path from 'node:path';
import { FACTIONS, LAST, LINEAGES, TERRITORIES } from '../../content/campaign';
import type { FactionId } from '../../content/campaign';
import {
  ally, buyLineage, dismissScene, experimentsAvailable, finish, newCampaign, plan, selectProfile, stayLoyal, targets,
  type CampaignState,
} from '../../src/meta/campaign';
import type { OrganId } from '../../src/sim/types';
import type { RunReport } from '../../src/meta/goals';
import { deskOpen, shipPick } from '../../src/meta/onboarding';
import { Autoplayer, EXERCISE_ORGANS } from '../../src/sim/autoplayer';
import { DT, Sim } from '../../src/sim/sim';
import type { Command, SimConfig } from '../../src/sim/types';

const ROOT = path.join(__dirname, '..', '..');
/** 100 sim minutes. The longest won campaign mission in the measures ends well inside this. */
const MAX_TICKS = 60_000;

const argv = process.argv.slice(2);
const arg = (name: string): string | undefined => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined; };
const SEEDS = (arg('seeds') ?? '1').split(',').map(Number);
const ONLY = arg('faction') as FactionId | undefined;
const MAX_MISSIONS = Number(arg('max-missions') ?? 60);

/**
 * Every command a player can send (src/sim/types.ts Command), and what the soak knows of it. tsc keeps the list whole:
 * a new command kind does not compile until it has its row here.
 */
export const PLAYER_COMMANDS: Record<Command['kind'], string> = {
  'build': '', 'butcher': '', 'evolve': '', 'set-priority': '', 'set-marker': '', 'set-facing': '', 'sling-throw': '',
  'bile-throw': '', 'build-organ': '', 'upgrade-organ': '', 'place-node': '',
  // The Scaffold Gland grows the plinths, and it has no lineage (content/campaign.ts LINEAGES): a skirmish only.
  'place-plinth': 'not in the campaign: the Scaffold Gland has no lineage',
  'spread-node': '', 'royal-surge': '', 'decree': '', 'burrow': '', 'discard': '', 'choose-plate': '', 'call-early': '',
  'unit-order': '', 'group-order': '', 'answer-alert': '', 'dismiss-alert': '', 'set-auto': '', 'set-stance': '',
  'mother-mode': '', 'mother-net': '', 'set-rally': '', 'mule-deploy': '', 'infest': '',
};

/** Each command kind, sent and accepted: the soak tests only what the bot gets through. */
export type CommandTally = Record<string, { sent: number; ok: number }>;

function tallyInto(into: CommandTally, from: CommandTally): void {
  for (const [k, v] of Object.entries(from)) {
    const t = (into[k] ??= { sent: 0, ok: 0 });
    t.sent += v.sent;
    t.ok += v.ok;
  }
}

export interface MissionResult {
  seed: number; faction: FactionId; n: number; territory: string; defence: boolean; first: boolean; last: boolean;
  outcome: 'won' | 'lost' | 'stalled' | 'crashed'; ticks: number; waves: number; seconds: number;
  fault?: string;
}

/** The first bad number in the sim, or null. Checked every few hundred ticks: cheap, and a NaN spreads fast. */
function badNumber(sim: Sim): string | null {
  const bad = (v: number) => !Number.isFinite(v);
  if (bad(sim.coreHp)) return `core hp ${sim.coreHp}`;
  for (const [k, v] of Object.entries(sim.meat)) if (typeof v === 'number' && bad(v)) return `meat.${k} ${v}`;
  for (const e of sim.enemies) if (bad(e.pos.x) || bad(e.pos.y) || bad(e.hp)) return `enemy ${e.id} (${e.kind}) pos ${e.pos.x},${e.pos.y} hp ${e.hp}`;
  for (const t of sim.towers) if (bad(t.pos.x) || bad(t.pos.y) || bad(t.hp)) return `limb ${t.id} (${t.family}) pos ${t.pos.x},${t.pos.y} hp ${t.hp}`;
  return null;
}

/** One mission played to its end by the bot, with the config the page would build for it. */
function playMission(cfgPart: Partial<SimConfig>, seed: number, tally: CommandTally): { sim: Sim | null; outcome: MissionResult['outcome']; ticks: number; fault?: string } {
  const cfg: SimConfig = {
    gridW: 50, gridH: 40, cellPx: 26, seed, organStage: true, entrances: 1,
    // The bot keeps the wave clock, as in the page's demo (src/main.ts: playerCallsWaves is off when AUTO).
    playerCallsWaves: false,
    ...cfgPart,
  } as SimConfig;
  cfg.gridW = cfgPart.gridW ?? 50;
  cfg.gridH = cfgPart.gridH ?? 40;
  cfg.cellPx = 26;
  cfg.genes = [...(cfgPart.genes ?? [])];
  let sim: Sim | null = null;
  let ticks = 0;
  try {
    sim = new Sim(cfg);
    const issue = sim.issue.bind(sim);
    sim.issue = (cmd: Command) => {
      const r = issue(cmd);
      const t = (tally[cmd.kind] ??= { sent: 0, ok: 0 });
      t.sent++;
      if (r.ok) t.ok++;
      return r;
    };
    const bot = new Autoplayer(seed + 1);
    // Every command a player can send (the bot's EXERCISE switch), and the units: the Broodmother stack, the mules,
    // the shelters. Every second mission releases its stack by ONE group order (roster), the others unit by unit.
    bot.exercise = true;
    bot.stack = true;
    bot.mules = true;
    bot.expansion = true;
    bot.roster = seed % 2 === 1;
    // An experiment's gear (its free cards) is played as the experimenter plays it.
    bot.experimenter = true;
    while (sim.outcome === 'playing' && ticks < MAX_TICKS) {
      bot.act(sim, DT);
      sim.tick();
      sim.takeEvents();
      ticks++;
      if (ticks % 300 === 0) {
        const b = badNumber(sim);
        if (b) return { sim, outcome: 'crashed', ticks, fault: `bad number at tick ${ticks}: ${b}` };
      }
    }
  } catch (e) {
    const err = e as Error;
    return { sim, outcome: 'crashed', ticks, fault: `${err.name}: ${err.message} at tick ${ticks}\n${(err.stack ?? '').split('\n').slice(1, 9).join('\n')}` };
  }
  if (sim.outcome === 'playing') return { sim, outcome: 'stalled', ticks, fault: `still playing after ${MAX_TICKS} ticks (phase ${sim.phase}, cleared ${sim.wavesCleared})` };
  return { sim, outcome: sim.outcome === 'won' ? 'won' : 'lost', ticks };
}

/** One campaign: allied with `withFaction` from its first capture, loyal at the midpoint, every mission played. */
export function campaign(seed: number, withFaction: FactionId, log: (r: MissionResult) => void = () => {}): { results: MissionResult[]; ended: boolean; commands: CommandTally } {
  // As the game starts one (src/main.ts): mission 1 first, then the ship picks while the desk is dark.
  let s: CampaignState = newCampaign(seed, { onboarding: true });
  const results: MissionResult[] = [];
  const commands: CommandTally = {};
  for (let n = 1; n <= MAX_MISSIONS && !s.ended; n++) {
    const open = targets(s);
    // A territory under attack is held, so targets() leaves it out: the globe adds it (src/ui/campaignUi.ts). It is
    // defended, as a player would: a defence lost or left loses the ground.
    const attack = s.underAttack ? TERRITORIES.find((t) => t.id === s.underAttack) : undefined;
    if (!open.length && !attack) break;
    // The defence when one is called, the last mission when it is open, else an ordinary landing, the finale last.
    const shipId = deskOpen(s) ? null : shipPick(s, open);
    const pick = (shipId ? open.find((t) => t.id === shipId) ?? TERRITORIES.find((t) => t.id === shipId) : undefined)
      ?? attack
      ?? open.find((t) => t.id === LAST) ?? open.find((t) => !t.finaleOf) ?? open.find((t) => t.finaleOf === s.faction) ?? open[0];
    // The ship's choices a player makes before a landing: a new strain each time (of those unlocked), and the
    // experiment the desk offers, on every second landing.
    s = selectProfile(s, s.profiles[n % s.profiles.length]);
    const exp = n % 2 === 0 ? experimentsAvailable(s)[0] : undefined;
    const p = plan(s, pick.id, exp ? { experiment: exp.id } : {});
    const missionSeed = seed * 1000 + n;
    const t0 = Date.now();
    const run = playMission(p.config, missionSeed, commands);
    const sim = run.sim;
    const r: MissionResult = {
      seed, faction: withFaction, n, territory: pick.id, defence: p.defence, first: !!p.first, last: pick.id === LAST,
      outcome: run.outcome, ticks: run.ticks, waves: sim?.wavesCleared ?? 0, seconds: (Date.now() - t0) / 1000,
      ...(run.fault ? { fault: run.fault } : {}),
    };
    results.push(r);
    log(r);
    // The walk goes on as if it was won (the report keeps what really happened): every mission gets its turn.
    let board: RunReport['board'];
    try { board = sim && run.outcome !== 'crashed' ? sim.snapshot() : undefined; } catch { board = undefined; }
    const report: RunReport = sim
      ? { won: true, wavesCleared: Math.max(1, sim.wavesCleared), coreEndFrac: Math.max(0.1, sim.coreHp / sim.coreMaxHp), scienceBanked: sim.scienceBanked, stats: sim.stats, ...(board ? { board } : {}) }
      : { won: true, wavesCleared: 1, coreEndFrac: 0.5, scienceBanked: 0, stats: newCampaignStats() };
    s = finish(s, p, report).state;
    if (!s.faction && s.captures >= 1) s = ally(s, withFaction);
    if (s.midpoint?.status === 'offered') s = stayLoyal(s);
    while (s.pendingScenes.length) s = dismissScene(s);
    // Every lineage it can pay for: first the organs that bear units or open a command (the bot's EXERCISE organs),
    // then the cheapest. So the units, the plinths and the slings come into play inside one campaign.
    const rank = (id: OrganId) => { const i = EXERCISE_ORGANS.indexOf(id); return i < 0 ? EXERCISE_ORGANS.length : i; };
    const forSale = (Object.entries(LINEAGES) as Array<[OrganId, { catalogue: string; price: number }]>)
      .filter(([, l]) => l.catalogue !== 'start').sort((a, b) => (rank(a[0]) - rank(b[0])) || (a[1].price - b[1].price));
    for (const [id] of forSale) { const b = buyLineage(s, id); if (b.ok) s = b.state; }
  }
  return { results, ended: !!s.ended, commands };
}

/** Empty stats, for a mission whose sim never started (it threw in its constructor). */
function newCampaignStats(): RunReport['stats'] {
  return {
    kills: {}, killsByFamily: {}, killsByCause: {}, healed: 0, limbsGrown: 0, evolutions: 0, limbsLost: 0,
    cannibalized: 0, coreMinFrac: 1, depositsClaimed: 0, earlyCalls: 0, maxLimbs: 0, maxBurning: 0, maxPips: 0,
    families: [], pacifistWaves: 0, lastWaveKillsByCause: {}, royalsEaten: 0, matingStuns: 0, limbsCarriedOff: 0,
    gateBurnKills: 0, royalsCaptured: 0, nodesPlaced: 0, nodesLost: 0,
  } as RunReport['stats'];
}

// Run from the command line only: tests/campaignSoak.test.ts imports campaign() and runs it itself.
// (vite-node takes the script's own path out of process.argv, so the check is on Vitest instead.)
if (!process.env.VITEST) {
  const day = new Date().toISOString().slice(0, 10);
  const outDir = path.join(ROOT, 'notes', 'soak');
  fs.mkdirSync(outDir, { recursive: true });
  const all: MissionResult[] = [];
  const commands: CommandTally = {};
  const campaigns: Array<{ seed: number; faction: FactionId; missions: number; ended: boolean; seconds: number }> = [];
  const t0 = Date.now();
  const factions = FACTIONS.filter((f) => !ONLY || f.id === ONLY).map((f) => f.id);
  console.log(`campaign soak: seeds ${SEEDS.join(',')}, factions ${factions.join(',')}, at most ${MAX_MISSIONS} missions each`);
  for (const seed of SEEDS) {
    for (const faction of factions) {
      const c0 = Date.now();
      const { results, ended, commands: c } = campaign(seed, faction, (r) => {
        console.log(`  seed ${r.seed} ${r.faction.padEnd(11)} #${String(r.n).padStart(2)} ${r.territory.padEnd(16)} ${r.defence ? 'defence ' : r.first ? 'first   ' : r.last ? 'LAST    ' : '        '}${r.outcome.padEnd(8)} waves ${String(r.waves).padStart(2)} ticks ${String(r.ticks).padStart(6)} ${r.seconds.toFixed(1)} s${r.fault ? `\n      FAULT: ${r.fault.split('\n')[0]}` : ''}`);
      });
      all.push(...results);
      tallyInto(commands, c);
      campaigns.push({ seed, faction, missions: results.length, ended, seconds: (Date.now() - c0) / 1000 });
      console.log(`  -> seed ${seed} ${faction}: ${results.length} missions, ${ended ? 'the campaign ENDED' : 'the campaign did NOT end'} (${((Date.now() - c0) / 1000).toFixed(0)} s)`);
    }
  }
  const faults = all.filter((r) => r.fault);
  const count = (o: MissionResult['outcome']) => all.filter((r) => r.outcome === o).length;
  const lines = [
    `# Campaign soak, ${day}`,
    '',
    `Made by \`npx vite-node tools/measure/campaign-soak.ts -- --seeds ${SEEDS.join(',')}${ONLY ? ` --faction ${ONLY}` : ''}\` in ${((Date.now() - t0) / 60000).toFixed(1)} minutes.`,
    'Each mission is played in the real sim by the bot (src/sim/autoplayer.ts). A mission the bot loses counts as won for the walk.',
    '',
    `Missions: ${all.length}. Won ${count('won')}, lost ${count('lost')}, STALLED ${count('stalled')}, CRASHED ${count('crashed')}.`,
    '',
    '## Campaigns',
    '',
    '| Seed | Ally | Missions | Ended | Minutes |',
    '|---|---|---|---|---|',
    ...campaigns.map((c) => `| ${c.seed} | ${c.faction} | ${c.missions} | ${c.ended ? 'yes' : 'NO'} | ${(c.seconds / 60).toFixed(1)} |`),
    '',
    '## Commands',
    '',
    'Each command a player can send, as the bot sent it (its EXERCISE switch is on). Refused: the sim said no, as it',
    'says no to a player. NOT TESTED: the sim never took one, so the soak says nothing about it.',
    '',
    '| Command | Sent | Accepted | Note |',
    '|---|---|---|---|',
    ...(Object.keys(PLAYER_COMMANDS) as Array<Command['kind']>).map((k) => {
      const t = commands[k] ?? { sent: 0, ok: 0 };
      return `| ${k} | ${t.sent} | ${t.ok} | ${PLAYER_COMMANDS[k] || (t.ok ? '' : '**NOT TESTED**')} |`;
    }),
    '',
    `## Faults (${faults.length})`,
    '',
    ...(faults.length ? faults.flatMap((r) => [`### seed ${r.seed}, ${r.faction}, mission ${r.n}: ${r.territory}${r.defence ? ' (defence)' : ''}, ${r.outcome}`, '', '```', r.fault!, '```', '']) : ['None.', '']),
    '## Every mission',
    '',
    '| Seed | Ally | # | Territory | Kind | Outcome | Waves | Ticks | Seconds |',
    '|---|---|---|---|---|---|---|---|---|',
    ...all.map((r) => `| ${r.seed} | ${r.faction} | ${r.n} | ${r.territory} | ${r.defence ? 'defence' : r.first ? 'first' : r.last ? 'last' : 'landing'} | ${r.outcome} | ${r.waves} | ${r.ticks} | ${r.seconds.toFixed(1)} |`),
    '',
  ];
  fs.writeFileSync(path.join(outDir, `campaign-soak-${day}.md`), lines.join('\n'));
  fs.writeFileSync(path.join(outDir, `campaign-soak-${day}.json`), `${JSON.stringify({ campaigns, missions: all }, null, 1)}\n`);
  const untested = (Object.keys(PLAYER_COMMANDS) as Array<Command['kind']>).filter((k) => !commands[k]?.ok);
  console.log(`\ncommands never accepted: ${untested.length ? untested.join(', ') : 'none'}`);
  console.log(`${all.length} missions: won ${count('won')}, lost ${count('lost')}, stalled ${count('stalled')}, crashed ${count('crashed')}.`);
  console.log(`report: notes/soak/campaign-soak-${day}.md`);
  process.exit(faults.length ? 1 : 0);
}
