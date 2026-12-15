/**
 * Broodfall entry: wires sim + renderer + HUD + full game loop
 * (menu → deployment → debrief → ship gene bay → redeploy),
 * owns the fixed-timestep loop, input, the district-draft overlay,
 * wave banners, and demo mode (?auto=1&seed=N&speed=M).
 */
import { Autoplayer } from './sim/autoplayer';
import { DT, Sim, organSpec, towerSpec } from './sim/sim';
import { SHAPES, footprintName, footprintOf, isMultiCell, turnsItsGround, type ShapeId } from './sim/footprint';
import { Renderer, type PlacementPreview } from './render/render';
import { hideReachTip, reachText, showReachTip } from './ui/reachTip';
import { limbCard as limbStatCard } from './ui/limbStats';
import { hideLimbCard, limbCardShowing, showLimbCard } from './ui/limbCard';
import { IsoRenderer } from './render/isoRender';
import { TickBlend } from './render/tickBlend';
import { CoreBar } from './ui/coreBar';
import { BoardArtSet, artUrl, loadManifest, pickBiome } from './render/art';
import { artNeeds } from './render/lazyArt';
import { checkHeld, gpuOnlyCount } from './render/gpuOnly';
import { Hud, PIP_DESC, sideWords } from './ui/hud';
import { setText } from './ui/dom';
import { DecreeBox } from './ui/decrees';
import { UndergroundScreen } from './ui/underground';
import { CampaignUi } from './ui/campaignUi';
import { finish, newCampaign, plan, territory as territoryDef, type CampaignState, type DeploymentPlan } from './meta/campaign';
import { brokenBy, goalBroken, goalText, measure, type GoalInstance, type RunReport } from './meta/goals';
import { keepTalk } from './meta/carry';
import { clearRunSave, loadRunSave, replayRun, saveRunSave, type RunSave } from './meta/runSave';
import { clearCampaign, clearPending, forgetEverything, introSeen, loadCampaign, loadPending, markIntroSeen, markRevealSeen, revealSeen, saveCampaign, savePending, subtitlesAsked, veteran } from './meta/storage';
import { FIRST_MISSION, isFirstMission, launchKind, revealDue, type Launch } from './meta/onboarding';
import { loadIntroArt, playIntro } from './ui/intro';
import { askAllowed, askSubtitles } from './ui/subtitleAsk';
import { showTextTip } from './ui/textTip';
import { playReveal, TOWN_LINES } from './ui/bmovie';
import { loadLandingArt, playLanding, type LandingBoard } from './ui/landing';
import { canLandOnBoard, endingFor, landingBoardSeed, landingDecision, landingSeen, markLandingSeen, type LandingArt, type LandingFilm } from './meta/landing';
import { ConsoleMenu } from './ui/menu';
import { addRunButton, installEdgeScroll, markSpeed, openSettings, settingsOpen } from './ui/settings';
import { addCodexRunButton, codexOpen, openCodex } from './ui/codex';
import { CONFIRM_MS, SpaceLatch, spaceStep, speedKey, waveStep } from './ui/phaseKeys';
import { actionOf, isKey, keyLabel, typing } from './meta/keys';
import { kbd, keyFor, refreshKbds } from './ui/keyText';
import { loadSettings, markSacrificeExplained, sacrificeExplained } from './meta/storage';
import { explainerOpen, openSacrificeExplainer, shouldExplainSacrifice } from './ui/sacrificeExplainer';
import { ORDER_CHOICES, choiceFrom, directiveFor, loadOrderChoice, orderText, saveOrderChoice, type OrderChoice } from './meta/skirmishOrder';
import { strainIcons, strainKey, strainLabel } from './ui/strain';
import { GENES } from '../content/plates';
import { BALANCE as B } from '../content/data';
import { CellType, PLATE, PLATE_FEATURES, draftHeights, draftOffers } from './sim/citymap';
import { Rng } from './sim/rng';
import { LoadingScreen, applyName, dressLogos, loadScreenArt, showArtNotice, showFailure, showSlowDrawingNotice } from './ui/screens';
import { debriefPictures, type Outcome } from './ui/debrief';
import { newsAfterDeployment } from './ui/newsreel';
import { roachAfterDeployment } from './ui/roachKing';
import { padOutroPlaying, playPadOutro, preloadPadOutro } from './ui/padOutro';
import { shipLoop, withLoader } from './ui/loader';
import { platePicture } from './render/platePreview';
import { installCommand, type Command as UnitCommand } from './ui/command';
import { installDistrictPlacer, type DistrictPlacer } from './ui/districtPlace';
import { installRoster, type Roster } from './ui/roster';
import type { OrganId, RootDir, SimConfig, SimEvent, Tower, TowerFamily } from './sim/types';
import { initAudio, setScene } from './audio/engine';
import { boardEvents, installConsoleSounds, setBoardPan, watchBoard } from './audio/gameSounds';
import { sceneOf, type MusicScene } from './audio/cues';

const params = new URLSearchParams(location.search);
const SEED = Number(params.get('seed') ?? Math.floor(Math.random() * 1e9));
const AUTO = params.get('auto') === '1';

/**
 * Part 2 of the pad (src/ui/padOutro.ts: he gets up and walks into the ship, which takes over from the film's last frame):
 * a campaign deployment only. Mission 1 keeps its own reveal of the ship (the B-movie's MEANWHILE), and a skirmish goes back
 * to the console menu, not aboard.
 */
const PAD_PART2 = (): boolean => !!campaignPlan && !FIRST;

/** A new campaign that unfolds (src/meta/onboarding.ts), with mission 1 waiting to be played. */
function startOnboarding(keepFrom: CampaignState | null = null): void {
  clearCampaign();
  const fresh = newCampaign(Math.floor(Math.random() * 1e9), { onboarding: true });
  // His letters and YOKE's memory of him go along when he asked to keep them (src/meta/carry.ts).
  saveCampaign(keepFrom ? keepTalk(keepFrom, fresh) : fresh);
  savePending({ territory: FIRST_MISSION, dares: [], objectors: [] });
}

/**
 * How the page opens when it is started with no address of its own (the launcher, `npm start`):
 * the first launch plays the cinematic and goes straight into mission 1; a first mission left
 * unfinished is gone back into; after that, the ship's console menu (src/meta/onboarding.ts).
 */
const BARE = !location.search || location.search === '?';
let launch: Launch | null = null;
if (BARE) {
  const saved = loadCampaign();
  launch = launchKind({ hasCampaign: !!saved, mission1Pending: !!saved && isFirstMission(saved), introSeen: introSeen(), veteran: veteran(), revealDue: revealDue(saved, revealSeen()) });
  if (launch === 'first') startOnboarding();
  else if (launch === 'mission1' && !loadPending()) savePending({ territory: FIRST_MISSION, dares: [], objectors: [] });
}
/** 'ship' = open the ship; 'run' = play the pending campaign deployment. */
const CAMPAIGN = params.get('campaign') ?? (launch === 'first' || launch === 'mission1' ? 'run' : launch === 'reveal' ? 'ship' : null);
/** The opening cinematic plays in front of this page: on the first launch (until it has been seen once), or asked for (?intro=1). */
const PLAY_INTRO = params.get('intro') === '1' || ((launch === 'first' || launch === 'mission1') && !introSeen());
/** The first start's question, subtitles on or off (src/ui/subtitleAsk.ts): once, before the opening film plays for the first time. */
const ASK_SUBTITLES = (launch === 'first' || launch === 'mission1') && !introSeen() && !subtitlesAsked() && askAllowed();
const AUTOSTART = AUTO || params.get('autostart') === '1' || CAMPAIGN === 'run';
const START_SPEED = Number(params.get('speed') ?? 1);
/** 'top' = the old top-down board drawn as shapes; anything else = the isometric board, when its art is there. */
const VIEW = params.get('view');

/**
 * The order a skirmish deploys with: ?directive= (hold / royal / harvest / random), else the one picked last beside
 * SKIRMISH (src/meta/skirmishOrder.ts); `random` leaves it to the run's own dice. A campaign deployment's plan sets its own.
 */
const ORDER: OrderChoice = params.has('directive') ? choiceFrom(params.get('directive')) : loadOrderChoice();
const directive = directiveFor(ORDER, B);

// ?tryShape=lasher:L3,impaler:line3 — try a limb on another footprint (src/sim/footprint.ts SHAPES, or 2x2 /
// 1x2 / 1x1 for a rectangle): for Collins to feel the footprint plan (notes/FOOTPRINT-PLAN.md) before it is
// applied, and for tools/shot-footprint.mjs. Nothing is saved; a page without it plays the game as it is.
for (const pair of (params.get('tryShape') ?? '').split(',').filter(Boolean)) {
  const [fam, shape] = pair.split(':');
  const spec = (() => { try { return towerSpec(fam as TowerFamily); } catch { return undefined; } })();
  if (!spec || !shape) continue;
  const rect = shape.match(/^(\d)x(\d)$/);
  if (rect) {
    delete spec.shape;
    if (rect[1] === '1' && rect[2] === '1') delete spec.span;
    else spec.span = [Number(rect[1]), Number(rect[2])];
  } else if (shape in SHAPES) spec.shape = shape as ShapeId;
}

// ---------- persistent meta (ship progression) ----------

interface Meta { standing: number; genes: string[]; runs: number; entrances?: number }

function loadMeta(): Meta {
  try {
    const raw = localStorage.getItem('broodfall-meta');
    if (raw) return JSON.parse(raw) as Meta;
  } catch { /* private mode etc. */ }
  return { standing: 0, genes: [], runs: 0 };
}

function saveMeta(m: Meta): void {
  try { localStorage.setItem('broodfall-meta', JSON.stringify(m)); } catch { /* ok */ }
}

const meta = loadMeta();

const ENTRANCES = Math.max(1, Math.min(3,
  Number(params.get('entrances')) || meta.entrances || 1));

const CFG: SimConfig = {
  gridW: 50, gridH: 40, cellPx: 26, seed: SEED, directive, genes: meta.genes,
  entrances: ENTRANCES, organStage: true,
  // The player starts every wave (the START THE WAVE button, or Space); the demo's autoplayer keeps the old clock.
  playerCallsWaves: !AUTO,
};

// A campaign deployment: the pending plan (territory, dares, experiment, perks) shapes the run.
let campaignState: CampaignState | null = null;
let campaignPlan: DeploymentPlan | null = null;
/** The territory being fought over: it decides which tile set the board is drawn with. */
let territory: string | null = null;
if (CAMPAIGN === 'run') {
  campaignState = loadCampaign();
  const pending = loadPending();
  if (campaignState && pending) {
    territory = pending.territory;
    campaignPlan = plan(campaignState, pending.territory, pending);
    // The board's size is the game's own, except a defence's (its remembered board, or a large city).
    Object.assign(CFG, campaignPlan.config, {
      gridW: campaignPlan.config.gridW ?? CFG.gridW, gridH: campaignPlan.config.gridH ?? CFG.gridH, cellPx: CFG.cellPx,
      genes: [...meta.genes, ...(campaignPlan.config.genes ?? [])],
    });
  }
}
/**
 * A run saved mid-deployment (src/meta/runSave.ts) is gone back into: asked for (?resume=1, the menu's RESUME
 * DEPLOYMENT), or mission 1 opened again from the launcher after the window was closed in the middle of it.
 * Any other deployment that starts replaces the save.
 */
const RESUME: RunSave | null = (() => {
  if (AUTO || !AUTOSTART) return null;
  const r = loadRunSave();
  if (!r) return null;
  if (params.get('resume') === '1') return r;
  if (BARE && launch === 'mission1' && r.kind === 'campaign' && r.territory === loadPending()?.territory) return r;
  return null;
})();
if (RESUME) {
  for (const k of Object.keys(CFG)) delete (CFG as unknown as Record<string, unknown>)[k];
  Object.assign(CFG, RESUME.cfg);
} else if (AUTOSTART && !AUTO) clearRunSave();
/** Mission 1 (src/meta/onboarding.ts): a plain tower-defence game; nothing on its screen speaks of the ship. */
const FIRST = !!campaignPlan?.first;
/**
 * The landing film ends on a picture of a board; a run it lands is built on that board (src/meta/landing.ts
 * LANDING_BOARDS, Nov 22 2026), so the film flows into the game with no jump. Decided before the board is made.
 */
if (landingAsked().mayPlay && !campaignPlan?.defence && loadSettings().landingFilms !== 'never' && canLandOnBoard(CFG, !!RESUME)) {
  CFG.boardSeed = landingBoardSeed(CFG.seed);
}
// ?board=N: the board at minute zero drawn from N (tools/art/landing.mjs pictures the landing boards this way).
if (params.get('board') !== null && Number.isFinite(Number(params.get('board')))) CFG.boardSeed = Number(params.get('board'));
let sim = new Sim(CFG);
/** Every order the player gives, at its tick: the save of this run (src/meta/runSave.ts). */
const runOrders: RunSave['cmds'] = [];
{
  const issue0 = sim.issue.bind(sim);
  if (RESUME) { replayRun({ get tickCount() { return sim.tickCount; }, get outcome() { return sim.outcome; }, tick: () => sim.tick(), issue: issue0 }, RESUME); sim.takeEvents(); runOrders.push(...RESUME.cmds); }
  sim.issue = (c) => { runOrders.push({ t: sim.tickCount, c: JSON.parse(JSON.stringify(c)) }); return issue0(c); };
}
/** Keep the run as it stands (the settings' SAVE AND EXIT, the window closing, every new setup). */
function saveRun(): void {
  if (AUTO || !started || sim.outcome !== 'playing') return;
  const q = new URLSearchParams(location.search);
  if (CAMPAIGN === 'run') q.set('campaign', 'run');
  q.set('seed', String(SEED));
  for (const k of ['intro', 'resume']) q.delete(k);
  saveRunSave({
    v: 3, search: `?${q.toString()}`, kind: CAMPAIGN === 'run' ? 'campaign' : 'skirmish', territory: territory ?? undefined,
    cfg: JSON.parse(JSON.stringify(CFG)), cmds: runOrders, ticks: sim.tickCount, speed: speed || 1, wave: sim.waveNumber, savedAt: Date.now(),
  });
}
window.addEventListener('pagehide', () => saveRun());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveRun(); });
const auto = AUTO ? new Autoplayer(SEED + 1) : null;
// The address's ?speed= wins; otherwise the speed the settings say a deployment starts at.
let speed = RESUME ? RESUME.speed : params.has('speed') && Number.isFinite(START_SPEED) && START_SPEED >= 0 ? START_SPEED : loadSettings().speed;
/** The speed a pause stopped (the P key gives it back: src/ui/phaseKeys.ts speedKey). */
let speedBeforePause = speed > 0 ? speed : 1;
/** The run's clock is going. Behind the cinematic it waits until the film is over. */
let started = AUTOSTART && !PLAY_INTRO;
let debriefShown = false;

/** The top-down board until boot() has loaded the art; then the isometric one, if its art is there. */
let renderer: Renderer = new Renderer();
/** Selecting and ordering your walking units (src/ui/command.ts); made once the board is up. */
let command: UnitCommand | null = null;
/** The drafted district in hand, being placed (src/ui/districtPlace.ts, Nov 22 2026). */
let placer: DistrictPlacer | null = null;
/** The roster (src/ui/roster.ts): a portrait per unit kind and ALL; one click, then one click on the board. */
let roster: Roster | null = null;
/** The board's pictures, once loaded (the district draft draws its plates with them). */
let boardArt: BoardArtSet | null = null;
/** The board is drawn and the loop runs: until then a deployment waits behind the loading screen. */
let bootDone = false;
/** Pictures of the board that failed to load: said over the board when a run starts, not over the menu or the ship. */
let artFailed: string[] = [];
const loading = new LoadingScreen();
// Mission 1: the loading screen speaks with the town's voice (the Navy's is the ship's, not seen before it is over).
if (FIRST) loading.plain(TOWN_LINES, 'THE TOWN');
/** The board as it was when the run ended, for the report (a data URL). */
let endSnapshot: string | null = null;

/** A photograph of the board as it is now; null when the canvas cannot be read. */
function snapshotBoard(): string | null {
  try {
    renderer.draw(sim, 0);
    renderer.app.render();
    // Copied at once, in the same task as the render (the WebGL canvas keeps no copy of its own).
    const src = renderer.app.canvas;
    const full = document.createElement('canvas');
    full.width = src.width;
    full.height = src.height;
    const g = full.getContext('2d')!;
    g.drawImage(src, 0, 0);
    // Cut to the districts the body held (their corners on the screen), with room above for the tall blocks.
    let x0 = full.width, y0 = full.height, x1 = 0, y1 = 0;
    const side = PLATE * sim.cfg.cellPx;
    sim.map.slots.forEach((held, slot) => {
      if (!held) return;
      const wx = (slot % sim.map.slotsX) * side;
      const wy = Math.floor(slot / sim.map.slotsX) * side;
      for (const [cx, cy] of [[wx, wy], [wx + side, wy], [wx, wy + side], [wx + side, wy + side]]) {
        const p = renderer.worldToScreen(cx, cy);
        const k = full.width / p.vw;
        x0 = Math.min(x0, p.x * k); x1 = Math.max(x1, p.x * k);
        y0 = Math.min(y0, p.y * k); y1 = Math.max(y1, p.y * k);
      }
    });
    y0 -= (y1 - y0) * 0.12;
    if (x1 <= x0 || y1 <= y0) return full.toDataURL('image/jpeg', 0.84);
    const m = 20;
    x0 = Math.max(0, Math.floor(x0 - m)); y0 = Math.max(0, Math.floor(y0 - m));
    x1 = Math.min(full.width, Math.ceil(x1 + m)); y1 = Math.min(full.height, Math.ceil(y1 + m));
    const cut = document.createElement('canvas');
    cut.width = x1 - x0;
    cut.height = y1 - y0;
    cut.getContext('2d')!.drawImage(full, x0, y0, cut.width, cut.height, 0, 0, cut.width, cut.height);
    return cut.toDataURL('image/jpeg', 0.86);
  } catch {
    return null;
  }
}

let selectedCard: number | null = null;
let armedOrgan: OrganId | null = null;
/** Tower under the pointer that a click would cannibalize (card armed + hover). */
let hoverDonorId: number | null = null;
/** Aimed structure waiting for a target (armed by clicking the built sling/lobber). */
let armedThrower: { id: number; family: 'sling' | 'lobber' | 'bombard' } | null = null;
/** A free creep node picked from the stock (its stock index), waiting for a spot on the map. */
let armedNode: number | null = null;
/** A free plinth picked from the stock, waiting for a roof or a limb to raise. */
let armedPlinth = false;
/** A mature node chosen to spread its one child (its creep-source id). */
let armedSpread: number | null = null;
/** The pointer is over a creep node (its readout is in the hint line). */
let hoveringNode = false;
/** Facing a DIRECTIONAL card will be placed with (right-click rotates while placing). */
let placeFacing: RootDir | null = null;
const FACING_ORDER: RootDir[] = ['N', 'E', 'S', 'W'];
const nextFacing = (d: RootDir): RootDir => FACING_ORDER[(FACING_ORDER.indexOf(d) + 1) % 4];

function selectedIsDirectional(): boolean {
  const fam = selectedCard !== null ? sim.hand[selectedCard]?.family : undefined;
  if (fam === undefined) return false;
  // A limb that is longer than it is wide (or shaped: a T, an L) is turned to fit, as one that aims one way is turned to aim.
  return !!towerSpec(fam).directional || turnsItsGround(towerSpec(fam));
}

/** The last board cell the pointer was over (the R key turns the limb in hand there). */
let lastPointerCell: number | null = null;

/** Turn the limb being placed a quarter (right-click, R, Shift + wheel, the TURN button): its ground is placed again and checked again. */
function turnInHand(cell: number | null, back = false): void {
  if (selectedCard === null) return;
  const at = cell ?? lastPointerCell ?? sim.map.coreCell;
  const now = currentPlaceFacing(at);
  placeFacing = back ? nextFacing(nextFacing(nextFacing(now))) : nextFacing(now);
  placePreview(at);
  updateHint();
}

/** The ground a build at this cell would take, and where it could not be built, the ground it would want. */
function groundAt(cell: number, fam: TowerFamily | undefined, facing: RootDir | undefined): { cells: number[]; valid: boolean } {
  const legal = sim.groundFor(cell, fam, facing);
  if (legal) return { cells: legal, valid: true };
  if (!fam) return { cells: [cell], valid: false };
  const fp = footprintOf(towerSpec(fam), facing ?? (turnsItsGround(towerSpec(fam)) ? 'S' : undefined));
  const w = sim.cfg.gridW;
  const x0 = Math.min(cell % w, w - fp.w);
  const y0 = Math.min(Math.floor(cell / w), sim.cfg.gridH - fp.h);
  const cells = fp.cells.map(([x, y]) => (y0 + y) * w + x0 + x);
  return { cells, valid: false };
}

const hud = new Hud({
  onSelectCard(i) {
    selectedCard = i;
    placeFacing = null; // a fresh pick starts facing the nearest gate
    updateHint();
    maybeExplainSacrifice();
  },
  onDiscardCard(i) {
    sim.issue({ kind: 'discard', cardIndex: i });
    if (selectedCard === i) selectedCard = null;
  },
  onArmOrgan(o) {
    armedOrgan = o;
    updateHint();
  },
  onRoyalSurge() {
    // The bar's royal button opens the ROYAL DECREES (content/royal.ts); the old surge is gone from play.
    decreeBox.toggle();
  },
  onCrown(towerId) {
    const r = sim.issue({ kind: 'decree', decree: 'crown', towerId });
    hud.setHint(r.ok ? 'CROWNED: every other limb within 120px takes 30% less harm and hits 25% harder' : String(r.err).toUpperCase());
  },
  onCrownHover(towerId) {
    renderer.crownPreviewId = towerId;
  },
  onEvolveHover(pick) {
    const t = pick ? sim.towers.find((x) => x.id === pick.towerId) : undefined;
    renderer.evolvePreview = t && pick ? { towerId: t.id, range: sim.statsOf({ ...t, upgrades: [...(t.upgrades ?? []), pick.choice] }).range } : null;
  },
  onSpeed(mult) {
    if (mult === 0 && speed > 0) speedBeforePause = speed;
    speed = mult;
  },
  onRestart() {
    showDebrief();
  },
  onSetPriority(towerId, mode, caste) {
    sim.issue({ kind: 'set-priority', towerId, mode, caste });
  },
  onSetFacing(towerId, dir) {
    // A way the limb has no room to lie is refused: say why, not nothing (Dec 2 2026).
    const res = sim.issue({ kind: 'set-facing', towerId, dir });
    if (!res.ok && res.err) hud.setHint(res.err.toUpperCase());
  },
  onEvolve(towerId, choice) {
    const r = sim.issue({ kind: 'evolve', towerId, choice });
    if (!r.ok) hud.setHint(r.err === 'cannot afford' ? 'NOT ENOUGH SCIENCE (STAGE 3 ALSO NEEDS A ROYAL POINT)' : String(r.err).toUpperCase());
  },
});

function salvageText(family: TowerFamily): string {
  const salv = sim.salvageOf(family);
  const parts = (['war', 'science', 'royal'] as const)
    .filter((c) => (salv[c] ?? 0) > 0)
    .map((c) => `${salv[c]}${c[0].toUpperCase()}`);
  return parts.join(' ') || 'no';
}

/** The ROYAL DECREES box (src/ui/decrees.ts), opened by the bar's royal button. */
const decreeBox = new DecreeBox(() => sim, (cmd) => sim.issue(cmd), (text) => hud.setHint(text));

/** A wall of the body facing the smoke under the pointer (between waves): hovering it offers the burrow. */
let hoverBurrow = false;

/** The limbs whose eating would pay for the card in hand slot `i` when the bank alone cannot (empty otherwise). */
function sacrificeOnly(i: number): Tower[] {
  const card = sim.hand[i];
  if (!card || card.free) return [];
  // Mission 1 does not point at eating before it teaches it (as the cards: src/ui/hud.ts eatTaught).
  if (FIRST && !document.body.classList.contains('m1-cannibal') && sim.wavesCleared < 1) return [];
  return sim.sacrificeDonorsFor(card.family === 'spine' ? sim.wallCost(1) : towerSpec(card.family).cost);
}

/** Every goal of this deployment that he watches: the forms, the dares, the experiment, the pinned page. */
const liveGoals = (): GoalInstance[] => (!campaignPlan || FIRST ? [] : [
  ...campaignPlan.board, ...campaignPlan.dares, ...(campaignPlan.experiment ? [campaignPlan.experiment.goal] : []), ...(campaignPlan.hobby?.goals ?? []),
]);

/** The goals that this limb, or eating one, would fail for good (empty: none), as a warning in front of a hint. */
function breakWarning(act: { grow?: TowerFamily; eat?: boolean }): string {
  const hit = liveGoals().filter((g) => brokenBy(g, sim.stats, act));
  return hit.length ? `THIS FAILS ${hit.map((g) => g.def.title.replace(/"/g, '').toUpperCase()).join(' AND ')} · ` : '';
}

function updateHint(): void {
  // The TURN button shows while a limb that turns its ground or its aim is in hand.
  document.getElementById('place-turn')?.classList.toggle('hidden', !(selectedCard !== null && armedOrgan === null && selectedIsDirectional()));
  if (armedPlinth) {
    hud.setHint('PLINTH: click one of your limbs to raise it a level (a big limb rises whole), or a bare roof your creep holds to raise the roof — free · higher reaches further · Esc cancels');
  } else if (armedNode !== null && sim.nodeStock[armedNode]) {
    const st = sim.nodeStock[armedNode];
    hud.setHint(`CREEP NODE (${strainLabel(st)}): click claimed ground on or within ${st.reach} cells of your creep — free · it can spread one child once it matures · Esc cancels`);
  } else if (armedSpread !== null) {
    hud.setHint('SPREAD: click claimed ground within this node\'s reach — its child carries the same strain · Esc cancels');
  } else if (armedThrower !== null) {
    hud.setHint(armedThrower.family === 'sling'
      ? 'SPORE SLING: RIGHT-CLICK any claimed ground in range — the clot seeds new skin to build on · left-click elsewhere or Esc closes'
      : armedThrower.family === 'lobber'
        ? 'BILE LOBBER: RIGHT-CLICK ground in range — the volley detonates on whatever stands there · left-click elsewhere or Esc closes'
        : 'BOMBARD: RIGHT-CLICK ground in range to set its MARKER — it shells that spot whenever the hive is there · left-click elsewhere or Esc closes');
  } else if (selectedCard !== null && hoverDonorId !== null) {
    const donor = sim.towers.find((t) => t.id === hoverDonorId);
    if (donor && donor.family === 'tap') {
      const target = sim.conduitTarget(donor);
      hud.setHint(target
        ? `MILK THE TAP: +${target.pips.length + 1} bonus${target.pips.length ? 'es' : ''} from ${towerSpec(target.family).name.toUpperCase()} — the tap STAYS (milk it again any time) · no salvage`
        : 'this tap points at nothing — rotate it (right-click, no card armed) toward a limb to milk');
      return;
    }
    if (donor) {
      const deps = sim.dependentsOf(donor.id);
      const harvest = donor.family === 'conduit' ? sim.conduitPool(donor).length : 0;
      hud.setHint(`${breakWarning({ grow: sim.hand[selectedCard]?.family, eat: true })}CANNIBALIZE ${towerSpec(donor.family).name.toUpperCase()}: `
        + `${salvageText(donor.family)} meat back · new limb gets: ${PIP_DESC[donor.family]}`
        + (donor.pips.length ? ` (+${donor.pips.length} inherited)` : '')
        + (harvest ? ` · HARVESTS ${harvest} channelled bonus${harvest > 1 ? 'es' : ''}` : '')
        + (deps > 0 ? ` · WARNING: ${deps} limb${deps > 1 ? 's' : ''} stand on its creep and will WITHER` : '')
        + (sim.phase === 'siege' ? ` · SURGERY UNDER FIRE: the new limb will graft ~${(B.graftSeconds + B.graftPerPip * (sim.pendingPips.length + donor.pips.length + 1)).toFixed(0)}s — no fire, double harm, the climbers smell it` : ''));
      return;
    }
    hoverDonorId = null;
    updateHint();
  } else if (selectedCard !== null && sim.pendingPips.length > 0) {
    hud.setHint(`${breakWarning({ grow: sim.hand[selectedCard]?.family, eat: true })}${sim.pendingPips.length} trait${sim.pendingPips.length > 1 ? 's' : ''} banked — `
      + 'place the new limb to inherit them (or eat another)'
      + (sim.phase === 'siege' ? ` · SURGERY UNDER FIRE: grafting mid-siege takes ${(B.graftSeconds + B.graftPerPip * sim.pendingPips.length).toFixed(1)}s — it holds fire and bleeds double (between waves the graft takes at once)` : ''));
  } else if (selectedCard !== null && sacrificeOnly(selectedCard).length) {
    // Not in the bank, but eating a limb pays for it (the card's own colour says so too: Nov 22 2026).
    const names = [...new Set(sacrificeOnly(selectedCard).map((t) => towerSpec(t.family).name.toUpperCase()))];
    hud.setHint(`${breakWarning({ grow: sim.hand[selectedCard]?.family, eat: true })}NOT ENOUGH MEAT IN THE BANK — eat ${names.length > 3 ? 'one of your limbs' : `your ${names.join(' or ')}`} to pay for it: click it (it pays back ${Math.round(B.salvageRate * 100)}% of its cost, and its bonuses carry into the new limb) · Esc cancels`);
  } else if (selectedCard !== null) {
    const fam = sim.hand[selectedCard]?.family;
    const span = fam && isMultiCell(towerSpec(fam)) ? towerSpec(fam) : undefined;
    const turn = ` · RIGHT-CLICK or ${keyFor('turnPiece')} turns it a quarter · Esc cancels`;
    // "Feed it in" only when a limb stands to eat, and in mission 1 only once eating is revealed (Nov 26 2026 polish).
    const canEat = sim.towers.some((t) => t.family !== 'tap') && (!FIRST || document.body.classList.contains('m1-cannibal'));
    hud.setHint(breakWarning({ grow: fam }) + (selectedIsDirectional()
      ? `place it — it faces ${placeFacing ?? (fam && towerSpec(fam).directional ? 'the nearest gate' : 'the way it fits')}${span ? ` · it needs ${footprintName(span)} of one flat creeped roof` : ''}${turn}`
      : span
        ? `a BIG limb: it needs ${footprintName(span)} of one flat creeped roof${placeFacing ? ` · faces ${placeFacing}` : ''}${turn} · ${keyLabel(loadSettings().keys.turnLeft)} and ${keyLabel(loadSettings().keys.turnRight)} turn the view`
      : fam === 'spine' || fam === 'swamp'
        ? `plug a street — the swarm must go through it${turn}`
        : `place on a creeped block by a street — higher roofs reach further (+10% a level)${placeFacing ? ` · faces ${placeFacing}` : ''}${turn}${canEat ? ' — or click one of your limbs to feed it in' : ''}`));
  } else if (FIRST && !AUTO && coachText()) {
    hud.setHint(coachText());
  } else {
    hud.setHint(AUTO
      ? 'demo mode: the asset is piloting itself'
      // A draft is open over the board (it said WAVE SETUP: place limbs, under the district cards: bug hunt, Nov 22 2026).
      : sim.phase === 'draft'
        ? `THE BODY IS READY TO GROW: choose a district above, then place it on the board (${keyFor('turnPiece')} turns it) — the wave setup comes after`
      : sim.phase === 'growth' && sim.waveNumber > 0
        ? `WAVE SETUP: place limbs, then START THE WAVE (${keyFor('step')}) — unspent war and science are lost when it starts (chyme is kept)`
        : 'select a limb card below, then click a creeped block by a street — the assault forms at the glowing gate');
  }
}

/** The EAT A LIMB explainer has been shown on this page (?explain=sacrifice shows it once a page, seen or not). */
let explainedHere = false;
/** The first time a card is picked up with a limb standing to eat: the EAT A LIMB pop-up (src/ui/sacrificeExplainer.ts), the clock stopped. */
function maybeExplainSacrifice(): void {
  if (explainedHere || explainerOpen() || !started || debriefShown) return;
  const show = shouldExplainSacrifice({
    seen: sacrificeExplained(),
    automated: AUTO || (typeof navigator !== 'undefined' && !!navigator.webdriver),
    forced: params.get('explain') === 'sacrifice',
    cardInHand: selectedCard !== null && !!sim.hand[selectedCard],
    eatable: sim.towers.filter((t) => t.family !== 'tap').length,
    phase: sim.phase,
    wavesCleared: sim.wavesCleared,
    mission1: FIRST,
    cannibalShown: document.body.classList.contains('m1-cannibal'),
    onlyBySacrifice: selectedCard !== null && sacrificeOnly(selectedCard).length > 0,
  });
  if (!show) return;
  explainedHere = true;
  markSacrificeExplained();
  const was = speed;
  speed = 0;
  markSpeed(0);
  openSacrificeExplainer(artUrl('explain/sacrifice.mp4'), Math.round(B.salvageRate * 100), () => { speed = was; markSpeed(speed); });
}

// ---------- mission 1: teaching by doing ----------

/**
 * Mission 1 is the player's first minutes with the game: the hint line says the ONE next thing
 * to do, from what is on the board (Sep 30 2026, the brand-new-player pass; notes/PERSONA-
 * ONBOARDING-2026-09-30.md). The card hand, then the CALL button, glow while they are the answer.
 */
function coachText(): string {
  if (sim.outcome !== 'playing') return '';
  // No clock in the setup (Collins, Oct 29 2026): the wave comes when the player starts it.
  if (sim.waveNumber === 0 && sim.phase === 'growth') {
    if (!sim.towers.length) return 'YOUR FIRST LIMB: pick a card below, then click a dark red block beside a street — the townsfolk will march in from the glowing gate';
    const affordable = sim.hand.some((c) => c.free || sim.canAfford(towerSpec(c.family).cost));
    if (!affordable) return `GOOD. That is all the meat you have: kills pay more. START THE WAVE (top right, or ${keyFor('step')}) when you are ready`;
    if (sim.towers.length < 3) return `GOOD. Grow more limbs beside the street they will walk down, then START THE WAVE (${keyFor('step')})`;
    return `READY? START THE WAVE (top right, or ${keyFor('step')})`;
  }
  if (sim.waveNumber === 1 && sim.phase === 'siege') return 'Your limbs fight on their own. Every body the creep digests pays WAR meat for cards (top left), and ◆ CHYME for organs';
  if (sim.waveNumber === 1 && sim.phase === 'growth' && sim.towers.length < 5) return `Wave cleared. Place more limbs with the meat you earned — the next wave is bigger. ${keyFor('step')} starts it`;
  // Mission 1 is war only (Collins, Oct 30 2026): nothing evolves here, so the panel is about health and targeting.
  if (sim.waveNumber === 2 && sim.phase === 'siege') return 'Click one of your limbs to see it: its health, what it does, and what it shoots first';
  return '';
}
let coachAt = 0;
function coachTick(now: number): void {
  if (!FIRST || AUTO || now - coachAt < 400) return;
  coachAt = now;
  const idle = selectedCard === null && armedOrgan === null && armedThrower === null && armedNode === null && armedSpread === null && !armedPlinth && !hoveringNode && hoverDonorId === null;
  const text = coachText();
  document.body.classList.toggle('coach-hand', idle && sim.phase === 'growth' && sim.waveNumber === 0 && !sim.towers.length);
  const broke = !sim.hand.some((c) => c.free || sim.canAfford(towerSpec(c.family).cost));
  document.body.classList.toggle('coach-call', idle && sim.phase === 'growth' && sim.waveNumber === 0 && sim.towers.length > 0 && (broke || sim.towers.length >= 3));
  // Nothing armed: the coach's line, or once it has nothing to say, the game's own.
  if (idle && text !== lastCoach) { lastCoach = text; updateHint(); }
}
let lastCoach = '';

// ---------- banners ----------

const bannerEl = document.getElementById('banner')!;
/** How long a banner stands: long enough to be read (about 20 letters a second), never under the 2.6 s of a short one. */
const bannerSeconds = (text: string): number => Math.min(7, Math.max(2.6, 1.2 + text.length / 20));
function banner(text: string): void {
  // A dash stays with the words before it: a second line never starts with one.
  bannerEl.textContent = text.replace(/ — /g, ' — ');
  // A long one is set smaller, so that it is two lines at most (style.css #banner.long).
  bannerEl.classList.toggle('long', text.length > 40);
  bannerEl.classList.remove('hidden');
  // retrigger the CSS animation
  bannerEl.style.animation = 'none';
  void (bannerEl as HTMLElement).offsetWidth;
  bannerEl.style.animation = '';
  // A long banner wraps onto a second line and stands longer: it used to run off both sides of the screen.
  bannerEl.style.animationDuration = `${bannerSeconds(text).toFixed(2)}s`;
}

function handleEvents(events: SimEvent[]): void {
  hud.pushEvents(events);
  if (started) boardEvents(events);
  for (const e of events) {
    if (e.kind === 'wave-start') banner(e.court
      // The same count as the order on the HUD: the turns left with this one in them (`hostIn` is those after it).
      ? `WAVE ${e.wave} — THE COURT AND THE SCIENCE CASTE, FROM THE ${sideWords(e.sides)} · THE HOST IN ${(e.hostIn ?? 0) + 1} TURN${e.hostIn ? 'S' : ''}`
      : `WAVE ${e.wave} — ASSAULT FROM THE ${sideWords(e.sides)}`);
    // THE LAST MISSION (Oct 4 2026): the shelter that is his from the start; the Host's arrival.
    if (e.kind === 'shelter-start') banner(e.taken ? 'THE SHELTER BY THE BODY IS YOURS — PROTECT IT\nIT IS YOUR WAR MEAT UNTIL THE HOST ARRIVES' : 'A SHELTER STANDS BY THE BODY — AN INFESTOR CAN TAKE IT');
    if (e.kind === 'host-arrived') banner('THE HOST HAS ARRIVED — EVERYTHING THEY HAVE');
    if (e.kind === 'wave-start' && !AUTO) preloadPadOutro(PAD_PART2()); // the end's clips, fetched while the run is on
    // The clear, and what it earned for the organs (DESIGN.md "Chyme"): a run saved before chyme has no tally.
    if (e.kind === 'wave-cleared' && sim.meatOrgans) banner(`WAVE ${e.wave} CLEARED · +${e.bonus} WAR MEAT`);
    if (e.kind === 'chyme-tally') {
      const wage = sim.warWage(e.wave);
      banner(`WAVE ${e.wave} CLEARED${wage > 0 ? ` · +${wage} WAR` : ''} · +${e.earned} ◆ CHYME FOR ORGANS\n${e.digested} FROM THE BODIES THE CREEP DIGESTED${e.rumen ? ` · ${e.rumen} FROM THE RUMEN` : ''}${e.science ? ` · ${e.science} FROM LEFTOVER SCIENCE` : ''} · ${e.ration} FOR THE CLEAR`);
    }
    if (e.kind === 'royal-incoming') banner('THE ROYAL TAKES THE FIELD');
    // THE WORLD UNFOLDS (Nov 23 2026): each new layer of a skirmish is told when it opens. New organs on the shelf are told
    // in the organ stage itself, which opens over the board's banners (src/ui/underground.ts: its head row and NEW cards).
    if (e.kind === 'researchers-arrive' && e.first) banner('THE SCIENCE CASTE COMES — RESEARCHERS STEAL LIMBS\nEAT THEM FOR SCIENCE MEAT — CLICK A LIMB TO EVOLVE IT');
    if (e.kind === 'court-opened') banner('THE COURT TAKES THE FIELD — A CONSORT MARCHES WITH THE WAVE\nEAT THE COURT FOR ROYAL MEAT: IT BUYS ROYAL DECREES (THE CROWN ON THE BAR)');
    if (e.kind === 'plate-drafted') banner(`DISTRICT CONSUMED: ${e.name.toUpperCase()}`);
    if (e.kind === 'sealed-in' && !AUTO) banner('WALLED IN — BURROW THROUGH A WALL INTO THE SMOKE TO GROW');
    if (e.kind === 'burrowed') banner('BURROWED THROUGH — A NEW WAY IN');
    // SHELTERS (Oct 2 2026): what an Infestor took, what a protected shelter paid, what was lost.
    if (e.kind === 'shelter-raised') banner('A SHELTER STANDS IN THE NEW DISTRICT — AN INFESTOR CAN TAKE IT');
    if (e.kind === 'shelter-infested') banner('SHELTER INFESTED — A SECOND BASE: PROTECT IT FOR A BONUS ON EVERY WAVE');
    if (e.kind === 'shelter-grew') banner(`SHELTER GROWN TO STAGE ${e.stage} — +${Math.round(B.shelterBoost[e.stage - 1] * 100)}% MEAT AT EVERY PROTECTED WAVE`);
    if (e.kind === 'shelter-paid') banner(e.ration
      ? `SHELTER PROTECTED · +${e.war} WAR MEAT (${e.ration} FROM THE PEOPLE INSIDE)${e.science ? ` +${e.science} SCIENCE` : ''}`
      : `SHELTERS PROTECTED · +${Math.round(e.pct * 100)}% · +${e.war} WAR${e.science ? ` +${e.science} SCIENCE` : ''}`);
    if (e.kind === 'shelter-lost') banner('SHELTER LOST — THE HIVE TORE IT DOWN');
    if (e.kind === 'infestor-born') banner('AN INFESTOR IS BORN AT THE BODY — SEND IT TO A SHELTER (I)');
    // SCIENCE FORWARD BASES (Oct 2 2026): an engineer out, a station raised and growing, destroyed.
    if (e.kind === 'engineer-out') banner('A SCIENCE ENGINEER IS OUT — IT WILL RAISE A FIELD STATION OFF YOUR CREEP. CATCH IT');
    if (e.kind === 'station-raised') banner('FIELD STATION RAISED — IT SENDS PARTIES FROM CLOSE BY AND GROWS. MOUNT AN ATTACK');
    if (e.kind === 'station-grew') banner(e.stage >= 3 ? 'FIELD STATION AT FULL STRENGTH — SOLDIERS, THIEVES AND A SECOND TURRET' : 'FIELD STATION GROWING — A TURRET AND A WAR ESCORT INTO EVERY SIEGE');
    if (e.kind === 'station-destroyed') banner('FIELD STATION DESTROYED');
    if (e.kind === 'net-cast' && renderer instanceof IsoRenderer) renderer.nets.push({ at: e.at, r: e.radius, t: 0 });
    // The hive struck the core or a limb (Nov 22 2026): it flinches, flashes and splats (src/render/hitFx.ts).
    if ((e.kind === 'core-hit' || e.kind === 'limb-hit') && renderer instanceof IsoRenderer) renderer.hit(sim, e);
    if (e.kind === 'surgery-under-fire') banner(`SURGERY UNDER FIRE — GRAFTING ${e.seconds.toFixed(0)}s`);
    if ((e.kind === 'won' || e.kind === 'lost') && !AUTO) {
      clearRunSave();
      endSnapshot = snapshotBoard();
      // The hero sets the pad down (src/ui/padOutro.ts: this very view on its screen), then the report.
      const report = FIRST ? firstDebrief : campaignPlan ? campaignDebrief : showDebrief;
      window.setTimeout(() => { void playPadOutro(e.kind === 'won' ? 'won' : 'lost', { part2: PAD_PART2() }).then(report, report); }, 1600);
    }
  }
}

// ---------- district draft overlay ----------

const draftEl = document.getElementById('draft')!;
const draftOptionsEl = document.getElementById('draft-options')!;
let draftRendered = false;

/** Where an offered plate can go: every district of the board, the ones held, the core's, and every slot it fits. */
function draftMap(slots: number[]): string {
  const coreSlot = Math.floor(Math.floor(sim.map.coreCell / sim.cfg.gridW) / PLATE) * sim.map.slotsX + Math.floor((sim.map.coreCell % sim.cfg.gridW) / PLATE);
  return sim.map.slots.map((s, i) => `<i class="${slots.includes(i) ? 'here' : i === coreSlot ? 'core' : s ? 'held' : ''}"></i>`).join('');
}

function renderDraft(): void {
  if (!sim.pendingDraft) return;
  draftOptionsEl.innerHTML = '';
  const sub = document.getElementById('draft-sub');
  if (sub) sub.textContent = placer ? `Choose the district to consume next, then place it on the board: ${keyFor('turnPiece')} turns it. New streets mean new gates.` : 'Choose the district to consume next. New streets mean new gates.';
  sim.pendingDraft.forEach((offer, i) => {
    const card = document.createElement('div');
    card.className = 'draft-option';
    const feat = PLATE_FEATURES[offer.feature];
    const grid = offer.pattern.rows.map((row) => [...row].map((ch) => {
      const cls = ch === '.' ? 'c-road' : ch === 'P' ? 'c-plaza' : ch === 'A' ? 'c-b2' : ch === 'B' ? 'c-b3' : 'c-b1';
      return `<div class="df-cell ${cls}"></div>`;
    }).join('')).join('');
    // The plate drawn as the board will draw it (its streets, heights, facades, roofs), when the board's art is up.
    const pic = renderer instanceof IsoRenderer && boardArt
      ? platePicture(renderer.app, boardArt, { gridW: sim.cfg.gridW, slotsX: sim.map.slotsX, slotsY: sim.map.slotsY, coreCell: sim.map.coreCell, seed: sim.cfg.boardSeed ?? sim.cfg.seed }, offer, 460, draftHeights(sim.map, offer.pattern, offer.slot, offer.feature))
      : null;
    if (pic) card.classList.add('has-pic');
    // A district with a SHELTER at its centre (Oct 2 2026): told on its card, so the player can draft for one.
    if (offer.shelter) card.classList.add('has-shelter');
    card.innerHTML = `<div class="df-name"></div><div class="df-desc"></div>`
      + (offer.shelter ? `<div class="df-shelter">⛫ SHELTER AT ITS CENTRE — an Infestor can make it a second base</div>` : '')
      + (pic ? `<img class="df-pic" alt="" src="${pic}">` : '')
      + `<div class="df-grid">${grid}</div><div class="df-map" style="grid-template-columns:repeat(${sim.map.slotsX},9px)">${draftMap(sim.draftPlacements(i).map((p) => p.slot))}</div><div class="df-where"></div>`;
    (card.querySelector('.df-name') as HTMLElement).textContent = feat.name;
    (card.querySelector('.df-desc') as HTMLElement).textContent = feat.desc;
    const fits = new Set(sim.draftPlacements(i).map((p) => p.slot)).size;
    (card.querySelector('.df-where') as HTMLElement).textContent = `FITS ${fits} ${fits === 1 ? 'PLACE' : 'PLACES'} · YOU PLACE IT`;
    // Taken in hand, then placed on the board where the player wants it (src/ui/districtPlace.ts); with no board
    // to place it on (no placer), put down at its own place as before.
    card.addEventListener('click', () => {
      // The wave's banner (WAVE 3 CLEARED · +57 CHYME) stood over the middle of the board, on the ghost being placed.
      if (placer) { bannerEl.classList.add('hidden'); placer.pick(i); return; }
      sim.issue({ kind: 'choose-plate', index: i });
      draftEl.classList.add('hidden');
      draftRendered = false;
    });
    draftOptionsEl.appendChild(card);
  });
}

// ---------- screens: menu / debrief / ship ----------

const menuEl = document.getElementById('menu')!;
const debriefEl = document.getElementById('debrief')!;
const shipEl = document.getElementById('ship')!;

function wireEntrancePicker(containerId: string): void {
  const wrap = document.getElementById(containerId);
  if (!wrap) return;
  wrap.querySelectorAll<HTMLElement>('.ent-opt').forEach((btn) => {
    btn.classList.toggle('on', Number(btn.dataset.ent) === (meta.entrances ?? 1));
    btn.addEventListener('click', () => {
      meta.entrances = Number(btn.dataset.ent);
      saveMeta(meta);
      wrap.querySelectorAll('.ent-opt').forEach((b) => b.classList.remove('on'));
      btn.classList.add('on');
    });
  });
}

/**
 * The skirmish ORDER beside the deploy button (Collins, Nov 23 2026): HOLD, NEUTRALIZE THE ROYAL, BANK SCIENCE or RANDOM,
 * each with its one line and rough length (read from BALANCE: src/meta/skirmishOrder.ts). The last one picked is kept.
 */
function wireOrderPicker(containerId: string): void {
  const wrap = document.getElementById(containerId);
  if (!wrap || wrap.dataset.wired) return;
  wrap.dataset.wired = '1';
  const opts = wrap.querySelector<HTMLElement>('.order-opts')!;
  const line = wrap.querySelector<HTMLElement>('.order-line')!;
  const describe = (c: OrderChoice): void => {
    const t = orderText(c, B);
    line.innerHTML = `<span class="order-desc">${t.line}</span><span class="order-len">${t.length}</span>`;
  };
  const show = (c: OrderChoice): void => {
    describe(c);
    opts.querySelectorAll<HTMLElement>('.order-opt').forEach((b) => b.classList.toggle('on', b.dataset.order === c));
  };
  opts.innerHTML = ORDER_CHOICES.map((c) => `<button class="order-opt" type="button" data-order="${c}">${orderText(c, B).name}</button>`).join('');
  opts.querySelectorAll<HTMLElement>('.order-opt').forEach((b) => {
    const c = b.dataset.order as OrderChoice;
    b.addEventListener('click', () => { saveOrderChoice(c); show(c); });
    b.addEventListener('mouseenter', () => describe(c));
    b.addEventListener('mouseleave', () => describe(loadOrderChoice()));
  });
  show(loadOrderChoice());
}

// ---------- the campaign (the ship, the globe, the debrief) ----------

let campaignUi: CampaignUi | null = null;
const campaignHooks = {
  deploy(p: Parameters<typeof savePending>[0]) {
    savePending(p);
    location.href = `${location.pathname}?campaign=run`;
  },
  /** A new campaign unfolds like the first: mission 1, then the ship with its desk dark. */
  newCampaign(keep = false) {
    startOnboarding(keep ? loadCampaign() : null);
    location.href = `${location.pathname}?campaign=run`;
  },
  quit() {
    location.href = location.pathname;
  },
};

/** Aboard: every time he comes to the ship, YOKE greets him (src/ui/campaignUi.ts welcome). */
function openShip(state?: CampaignState): void {
  // `?campaign=ship&open=1` (for the browser beats only): with no campaign on record, one whose desk is
  // already open, as a save from before the unfolding is; the unfolding itself is tools/shot-onboarding.mjs.
  const s = state ?? loadCampaign() ?? (params.get('open') === '1' ? newCampaign(Math.floor(Math.random() * 1e9)) : null);
  // No campaign, or one whose first mission is not over: the ship is not seen before mission 1.
  if (!s || isFirstMission(s)) { if (!s) startOnboarding(); else if (!loadPending()) savePending({ territory: FIRST_MISSION, dares: [], objectors: [] }); location.href = `${location.pathname}?campaign=run`; return; }
  saveCampaign(s);
  menuEl.classList.add('hidden');
  campaignUi = new CampaignUi(s, campaignHooks);
  const ui = campaignUi;
  // The page reopened between mission 1's report and the ship: the reveal first, as CONTINUE would have played it.
  void revealFirst(s).then(() => ui.show({ greet: true }));
}

/** The reveal after mission 1 (src/ui/bmovie.ts), once, before the ship is first seen; at once when it is not due. */
async function revealFirst(s: CampaignState | null): Promise<void> {
  if (!revealDue(s, revealSeen())) return;
  const art = await loadIntroArt().catch(() => null);
  await playReveal(art?.bmovie, { reduceMotion: loadSettings().reduceMotion }).done;
  markRevealSeen();
}

/**
 * The end of mission 1: a plain report of the game just played (its pictures, a few numbers,
 * no forms, no standing), and one way on. The campaign takes the result at once (a reload
 * does not lose it); CONTINUE is the first time the ship is seen.
 */
let firstDebriefShown = false;
function firstDebrief(): void {
  if (!campaignPlan || !campaignState || firstDebriefShown) return;
  firstDebriefShown = true;
  const won = sim.outcome === 'won';
  const report: RunReport = {
    won, wavesCleared: sim.wavesCleared, coreEndFrac: Math.max(0, sim.coreHp / sim.coreMaxHp),
    scienceBanked: sim.scienceBanked, stats: sim.stats,
  };
  const { state } = finish(campaignState, campaignPlan, report);
  saveCampaign(state);
  clearPending();
  const kills = Object.values(sim.stats.kills).reduce((a, n) => a + (n ?? 0), 0);
  const verdict = won ? 'THE TOWN IS YOURS' : 'THE TOWN FOUGHT BACK';
  document.getElementById('debrief-title')!.textContent = verdict;
  const body = document.getElementById('debrief-body')!;
  body.innerHTML = '';
  for (const line of [
    won ? `You held for ${sim.wavesCleared} waves. The crater is a garden now.` : `The thing that fell was burned out after ${sim.wavesCleared} wave${sim.wavesCleared === 1 ? '' : 's'}.`,
    `Districts taken: ${sim.map.slots.filter(Boolean).length}. Limbs grown: ${sim.stats.limbsGrown}. Townsfolk eaten: ${kills}.`,
  ]) {
    const div = document.createElement('div');
    div.textContent = line;
    body.appendChild(div);
  }
  const btn = document.getElementById('debrief-ship')!;
  btn.textContent = 'CONTINUE ▸';
  debriefEl.dataset.first = won ? 'won' : 'lost';
  debriefEl.classList.remove('hidden');
  void reportWait(debriefPictures(runPictures(won ? 'won' : 'lost', verdict,
    won ? 'The little town is quiet now.' : 'They cheered. They should not have.',
    [['waves held', String(sim.wavesCleared)], ['districts taken', String(sim.map.slots.filter(Boolean).length)],
      ['limbs grown', String(sim.stats.limbsGrown)], ['townsfolk eaten', String(kills)]])))
    .then((pics) => {
      document.getElementById('debrief-pictures')!.replaceChildren(pics);
      debriefEl.querySelector('.screen-card')!.classList.add('pictured');
    }, (e) => console.warn('[debrief] no pictures', e));
}

let campaignDebriefShown = false;
function campaignDebrief(): void {
  if (!campaignPlan || !campaignState || campaignDebriefShown) return;
  campaignDebriefShown = true;
  const report: RunReport = {
    won: sim.outcome === 'won', wavesCleared: sim.wavesCleared, coreEndFrac: Math.max(0, sim.coreHp / sim.coreMaxHp),
    scienceBanked: sim.scienceBanked, stats: sim.stats,
    // The board he won on: a defence of this territory opens on it (src/meta/defence.ts).
    ...(sim.outcome === 'won' ? { board: sim.snapshot() } : {}),
  };
  const { state, debrief } = finish(campaignState, campaignPlan, report);
  saveCampaign(state);
  clearPending();
  campaignUi = new CampaignUi(state, campaignHooks);
  const outcome: Outcome = debrief.captured ? 'won' : debrief.repelled ? 'held' : 'lost';
  const where = territory ? territoryDef(territory).name : '';
  const verdict = outcome === 'won' ? `${where.toUpperCase()} TAKEN` : outcome === 'held' ? 'COUNTER-ATTACK REPELLED' : 'DEPLOYMENT FAILED';
  const ui = campaignUi;
  // Aboard in the same page, so that the click on the report's button lets her voice be heard
  // (a browser will not play sound on a page nobody has clicked); a reload lands on the ship.
  const prev = campaignState;
  const back = () => {
    history.replaceState(null, '', `${location.pathname}?campaign=ship`);
    document.getElementById('board-goals')!.classList.add('hidden');
    // The planet's news of it first (src/ui/newsreel.ts): a newsreel or one of their papers, skippable;
    // then, from the third deployment, the Roach King's address when one is due (src/ui/roachKing.ts).
    void newsAfterDeployment(prev, state, debrief).catch(() => {})
      .then(() => roachAfterDeployment(state, prev)).catch(() => {})
      .then(() => ui.show({ greet: true }));
  };
  // The report waits for its pictures: a loop meanwhile (src/ui/loader.ts), never a still board.
  void withLoader(debriefPictures(runPictures(outcome, verdict,
    outcome === 'lost' ? `${where} · the asset was lost after ${sim.wavesCleared} wave${sim.wavesCleared === 1 ? '' : 's'}` : `${where} · ${sim.wavesCleared} wave${sim.wavesCleared === 1 ? '' : 's'} held`,
    [['waves held', String(sim.wavesCleared)], ['districts taken', String(sim.map.slots.filter(Boolean).length)], ['limbs grown', String(sim.stats.limbsGrown)], ['standing earned', `+${debrief.standing}`]])), shipLoop(), { label: 'THE REPORT' })
    .then((pics) => ui.showDebrief(debrief, back, pics), () => ui.showDebrief(debrief, back));
}

/**
 * The organ stage's own pictures (the scan's tiles, the meteor, the dome, the skylines, the core, each organ's shape):
 * ~14 MB in all with their loops, so they are not held behind the boot screen; these stills are fetched once the board
 * is up, and if the stage is opened before they are in, the scan loop (the ground scan's own look) covers its grid until
 * they are (never black cells).
 */
let underArtReady: Promise<unknown> | null = null;
function underArt(): Promise<unknown> {
  underArtReady ??= loadManifest().then((m) => {
    type Under = { scan?: { tiles?: Record<string, string>; meteor?: string; dome?: string; skylines?: Record<string, string> }; core?: { stages?: Array<{ file: string }> }; shapes?: { organs?: Record<string, { still?: string }> } };
    const u = (m as unknown as { under?: Under } | null)?.under;
    if (!u) return;
    const files = [...Object.values(u.scan?.tiles ?? {}), u.scan?.meteor, u.scan?.dome, ...Object.values(u.scan?.skylines ?? {}),
      u.core?.stages?.[0]?.file, ...Object.values(u.shapes?.organs ?? {}).map((o) => o.still)].filter((f): f is string => !!f);
    return Promise.all(files.map((f) => new Promise<void>((done) => {
      const img = new Image();
      img.onload = img.onerror = () => done();
      img.src = new URL(artUrl(f), document.baseURI).href;
    })));
  });
  return underArtReady;
}
/** The organ stage's standing note (index.html), and what the last mission adds to it while the Host is late. */
const underNoteEl = document.getElementById('under-note');
const UNDER_NOTE = underNoteEl?.textContent ?? '';
function openUnder(): void {
  // The last mission while the Host is late: no war body comes, so the shelter's ration is all the war meat there is
  // (persona notes, Oct 4 2026). Organs are chyme since Nov 22 2026, so they no longer eat into it; said here all the same.
  // A run saved before chyme keeps the old note (its organs are war and science).
  const late = sim.hostTurnsLeft;
  if (underNoteEl) underNoteEl.textContent = late
    ? `The Host is ${late} turn${late === 1 ? '' : 's'} away. Until it comes the shelter's ration is the only war meat your limbs get. ${UNDER_NOTE}`
    : sim.meatOrgans ? 'Unspent war and science are LOST when the next wave starts — spend them here or on limbs.' : UNDER_NOTE;
  under.show();
  const grid = document.getElementById('under-right');
  void withLoader(underArt(), 'scan', { host: grid ?? undefined, label: 'THE ORGAN STAGE', lines: ['Mapping the ground under the town.', 'Waking the organs.', 'Counting the cellars.'] });
}

/** The report is up, its pictures still coming: a loop in their place meanwhile (shown only if it takes over 400 ms). */
function reportWait<T>(p: Promise<T>): Promise<T> {
  return withLoader(p, 'scan', { host: document.getElementById('debrief-pictures')!, panelHeight: 220 });
}

/** The report's pictures of this run (src/ui/debrief.ts). */
function runPictures(outcome: Outcome, verdict: string, caption: string, figures: Array<[string, string]>): Parameters<typeof debriefPictures>[0] {
  const standing: Partial<Record<TowerFamily, number>> = {};
  for (const t of sim.towers) standing[t.family] = (standing[t.family] ?? 0) + 1;
  return { outcome, verdict, caption, snapshot: endSnapshot ?? snapshotBoard(), stats: sim.stats, standing, figures };
}

/** The Requisition Board and the picked dares/experiment, live during a campaign run. */
const boardEl = document.getElementById('board-goals')!;
function updateBoardPanel(): void {
  if (!campaignPlan || FIRST) return;
  boardEl.classList.remove('hidden');
  const r: RunReport = { won: false, wavesCleared: sim.wavesCleared, coreEndFrac: sim.coreHp / sim.coreMaxHp, scienceBanked: sim.scienceBanked, stats: sim.stats };
  const inHand = selectedCard !== null ? sim.hand[selectedCard]?.family : undefined;
  const eating = hoverDonorId !== null || sim.pendingPips.length > 0;
  const line = (g: DeploymentPlan['board'][number], cls: string) => {
    const v = Math.round(measure(g.def.measure, r));
    const le = (g.def.cmp ?? '>=') === '<=';
    const met = le ? v <= g.target : v >= g.target;
    // Past saving: it says so, and why. It only went back to 0/1, as before the first limb (a playtester, Dec 14 2026).
    const broken = goalBroken(g, r);
    if (broken) return `<div class="bg ${cls} broken">${goalText(g)} <b>FAILED: ${broken}</b></div>`;
    // The limb in hand, or the one under the pointer to be eaten, would fail it: the goal itself says so, before the click.
    if (inHand && brokenBy(g, sim.stats, { grow: inHand, eat: eating })) return `<div class="bg ${cls} risk">${goalText(g)} <b>THIS FAILS IT</b></div>`;
    return `<div class="bg ${cls}${met && !le ? ' met' : ''}">${goalText(g)} <b>${v}/${g.target}</b></div>`;
  };
  const html = [
    `<div class="bg-title">${campaignPlan.defence ? 'DEFENCE' : 'DEPLOYMENT'} — REQUISITION BOARD</div>`,
    ...campaignPlan.board.map((g) => line(g, 'std')),
    ...campaignPlan.dares.map((g) => line(g, 'dare')),
    ...(campaignPlan.experiment ? [line(campaignPlan.experiment.goal, 'exp')] : []),
    // His pinned hobby page (src/meta/hobby.ts), in his own hand.
    ...(campaignPlan.hobby ? campaignPlan.hobby.goals.map((g) => line(g, 'hobby')) : []),
  ].join('');
  if (boardEl.innerHTML !== html) boardEl.innerHTML = html;
}

function setupMenu(): void {
  const saved = loadCampaign();
  new ConsoleMenu(saved, {
    continueCampaign: () => openShip(),
    newCampaign: (keep) => campaignHooks.newCampaign(keep),
    skirmish: () => document.getElementById('menu-deploy')!.click(),
    replayIntro: () => { void loadIntroArt().then((art) => playIntro(art)); },
    reset: () => { forgetEverything(); location.href = location.pathname; },
  });
  const genesNote = document.getElementById('menu-genes')!;
  genesNote.textContent = meta.genes.length
    ? `Skirmish: spliced genes ${meta.genes.map((id) => GENES.find((g) => g.id === id)?.name ?? id).join(', ')}`
    : '';
  wireEntrancePicker('menu-entrances');
  wireOrderPicker('menu-orders');
  document.getElementById('menu-deploy')!.addEventListener('click', () => {
    // The wager and the order apply from the NEXT board build; reload if either differs.
    const order = loadOrderChoice();
    if ((meta.entrances ?? 1) !== ENTRANCES || order !== ORDER) {
      const q = new URLSearchParams(location.search);
      q.set('autostart', '1');
      q.set('entrances', String(meta.entrances ?? 1));
      q.set('directive', order);
      location.href = `${location.pathname}?${q.toString()}`;
      return;
    }
    menuEl.classList.add('hidden');
    // The landing film first (src/ui/landing.ts); then the run, behind the loading screen if the art is still coming.
    void landThenStart();
  });
  if (AUTOSTART) menuEl.classList.add('hidden');
  if (CAMPAIGN === 'ship') openShip();
  // A click on SKIRMISH / NEW CAMPAIGN made before this code had arrived (index.html kept it): played now.
  const w = window as unknown as { __bfMenuReady?: boolean; __bfEarlyClick?: string };
  w.__bfMenuReady = true;
  if (w.__bfEarlyClick) document.getElementById(w.__bfEarlyClick)?.click();
}

function standingEarned(): number {
  return sim.outcome === 'won' ? 10 + sim.wavesCleared : Math.floor(sim.wavesCleared / 2);
}

function showDebrief(): void {
  if (debriefShown) return;
  debriefShown = true;
  const won = sim.outcome === 'won';
  document.getElementById('debrief-title')!.textContent = won ? 'DIRECTIVE FULFILLED' : 'ASSET TERMINATED';
  const p = sim.directiveProgress();
  document.getElementById('debrief-body')!.innerHTML = '';
  const lines = [
    `Directive progress: ${Math.floor(p.done)} / ${p.goal}.`,
    `Waves repelled: ${sim.wavesCleared}. Districts held: ${sim.map.slots.filter(Boolean).length}.`,
    `Peak mass: ${Math.floor(sim.biomass)}. Residual integrity: ${Math.max(0, Math.floor(sim.coreHp))}.`,
    `Standing earned: ${standingEarned()}. ${won ? 'The Board notes your efficiency.' : 'The Board notes the loss of Navy property.'}`,
  ];
  for (const line of lines) {
    const div = document.createElement('div');
    div.textContent = line;
    document.getElementById('debrief-body')!.appendChild(div);
  }
  debriefEl.classList.remove('hidden');
  // What happened, in pictures, at the head of the report; the lines above stay as its small print.
  const verdict = won ? 'DIRECTIVE FULFILLED' : 'ASSET TERMINATED';
  void reportWait(debriefPictures(runPictures(won ? 'won' : 'lost', verdict,
    won ? 'The city is the body\'s. The Board notes your efficiency.' : 'The Board notes the loss of Navy property.',
    [['directive', `${Math.floor(p.done)} / ${p.goal}`], [sim.wavesCleared === 1 ? 'wave repelled' : 'waves repelled', String(sim.wavesCleared)],
      [sim.map.slots.filter(Boolean).length === 1 ? 'district held' : 'districts held', String(sim.map.slots.filter(Boolean).length)], ['standing earned', `+${standingEarned()}`]])))
    .then((pics) => {
      document.getElementById('debrief-pictures')!.replaceChildren(pics);
      debriefEl.querySelector('.screen-card')!.classList.add('pictured');
    }, (e) => console.warn('[debrief] no pictures', e));
}

function setupScreens(): void {
  document.getElementById('debrief-ship')!.addEventListener('click', () => {
    debriefEl.classList.add('hidden');
    // Mission 1's report: CONTINUE is the way aboard, the first time the ship is seen.
    if (FIRST) {
      history.replaceState(null, '', `${location.pathname}?campaign=ship`);
      const s = loadCampaign();
      if (!s) { location.href = `${location.pathname}?campaign=ship`; return; }
      campaignUi = new CampaignUi(s, campaignHooks);
      const ui = campaignUi;
      // Who sent it: the reveal, then the ship (the click on CONTINUE lets its sting and YOKE's voice be heard).
      void revealFirst(s).then(() => ui.show({ greet: true }));
      return;
    }
    showShip();
  });
  document.getElementById('ship-deploy')!.addEventListener('click', () => {
    const q = new URLSearchParams();
    q.set('autostart', '1');
    q.set('entrances', String(meta.entrances ?? 1));
    q.set('directive', loadOrderChoice());
    location.href = `${location.pathname}?${q.toString()}`;
  });
}

function showShip(): void {
  meta.standing += standingEarned();
  meta.runs += 1;
  saveMeta(meta);
  document.getElementById('ship-standing')!.textContent =
    `Service standing: ${meta.standing}. `
    + 'One splice is authorized for the replacement organism.';
  wireEntrancePicker('ship-entrances');
  wireOrderPicker('ship-orders');
  const wrap = document.getElementById('ship-genes')!;
  wrap.innerHTML = '';
  const available = GENES.filter((g) => !meta.genes.includes(g.id));
  const offer = available.slice((meta.runs * 3) % Math.max(1, available.length))
    .concat(available)
    .slice(0, 3);
  let picked = false;
  offer.forEach((gene) => {
    const card = document.createElement('div');
    card.className = 'gene-card';
    card.innerHTML = '<div class="g-name"></div><div class="g-desc"></div>';
    (card.querySelector('.g-name') as HTMLElement).textContent = gene.name;
    (card.querySelector('.g-desc') as HTMLElement).textContent = gene.desc;
    card.addEventListener('click', () => {
      if (picked) return;
      picked = true;
      card.classList.add('picked');
      meta.genes.push(gene.id);
      saveMeta(meta);
    });
    wrap.appendChild(card);
  });
  shipEl.classList.remove('hidden');
}

// ---------- input on the board ----------

/** Something in hand that goes onto a cell (a limb card, a creep node, a spread): the cell is picked on the ground, and a
 *  limb's body in front of it does not take the click (IsoRenderer.toWorld). A limb is then eaten from its own cell. */
function placingOnGround(): boolean {
  return (selectedCard !== null && armedOrgan === null) || armedNode !== null || armedSpread !== null;
}

/** A right click with a sling, lobber or bombard selected: throw at, or set the marker on, the ground under the pointer.
 *  A limb standing there does not take the click. A thrower that has thrown waits for its recharge. The bombard stays
 *  selected, so its marker can be moved again. */
function aimThrower(clientX: number, clientY: number): void {
  if (armedThrower === null) return;
  const w = renderer.toWorld(clientX, clientY, true);
  const cell = sim.cellAt(w.x, w.y);
  const res = sim.issue(armedThrower.family === 'sling'
    ? { kind: 'sling-throw', towerId: armedThrower.id, cell }
    : armedThrower.family === 'lobber'
      ? { kind: 'bile-throw', towerId: armedThrower.id, cell }
      : { kind: 'set-marker', towerId: armedThrower.id, cell });
  if (!res.ok) { hud.setHint(String(res.err).toUpperCase()); return; }
  if (armedThrower.family === 'bombard') { hud.setHint('MARKER SET — right-click again to move it'); return; }
  armedThrower = null;
  renderer.slingArm = null;
  updateHint();
}

function handleCanvasClick(clientX: number, clientY: number): void {
  const w = renderer.toWorld(clientX, clientY, placingOnGround());
  const cell = sim.cellAt(w.x, w.y);

  // A picked plinth raises what is clicked.
  if (armedPlinth) {
    const res = sim.issue({ kind: 'place-plinth', cell });
    if (res.ok) {
      // Keep raising while there are more.
      if (sim.plinths < 1) { armedPlinth = false; renderer.preview = null; }
      updateHint();
    } else hud.setHint(String(res.err).toUpperCase());
    return;
  }
  // A picked creep node goes down wherever is clicked (if in reach).
  if (armedNode !== null) {
    const key = sim.nodeStock[armedNode] ? strainKey(sim.nodeStock[armedNode]) : '';
    const res = sim.issue({ kind: 'place-node', cell, stock: armedNode });
    if (res.ok) {
      // Keep placing the same strain while there is more of it.
      const next = sim.nodeStock.findIndex((s) => strainKey(s) === key);
      armedNode = next >= 0 ? next : null;
      if (armedNode === null) renderer.preview = null;
      updateHint();
    } else hud.setHint(String(res.err).toUpperCase());
    return;
  }
  if (armedSpread !== null) {
    const res = sim.issue({ kind: 'spread-node', sourceId: armedSpread, cell });
    if (res.ok) { armedSpread = null; renderer.preview = null; updateHint(); } else hud.setHint(String(res.err).toUpperCase());
    return;
  }
  // Clicking a MATURE node (nothing armed) picks it to spread its one child.
  if (selectedCard === null && armedThrower === null) {
    const node = sim.creepSources.find((s) => s.kind === 'node' && Math.hypot(sim.cellCenter(s.cell).x - w.x, sim.cellCenter(s.cell).y - w.y) < 13);
    if (node) {
      if (node.spent) { hud.setHint('this node has already spread its child'); return; }
      if (sim.wavesCleared < (node.matureAt ?? 0)) { hud.setHint('node still maturing — once it survives a wave it can spread its child'); return; }
      armedSpread = node.id;
      updateHint();
      return;
    }
  }

  // A selected sling, lobber or bombard aims with the RIGHT button (aimThrower). A left click does what it does with
  // nothing selected: it shows the limb clicked, or closes the panel. A left click aimed the bombard before, so a click
  // on a limb to look at it moved the marker (a playtester, Dec 7 2026).
  if (armedThrower !== null) {
    armedThrower = null;
    renderer.slingArm = null;
    updateHint();
  }

  if (selectedCard === null && armedOrgan === null) {
    // Clicking one of your limbs opens its panel (hp, traits, targeting).
    // A sling, lobber or bombard is also selected to aim: a right click on the ground then throws or sets the marker.
    const clicked = towerNearWorld(w.x, w.y);
    if (clicked) {
      const t = sim.towers.find((x) => x.id === clicked.id)!;
      hud.inspectedId = t.id;
      renderer.selectedTowerId = t.id;
      if (t.family === 'sling' || t.family === 'lobber' || t.family === 'bombard') {
        const name = t.family === 'sling' ? 'spore sling' : 'bile lobber';
        // The bombard's marker can be re-set any time; the throwers recharge.
        if (t.family !== 'bombard' && t.cooldown > 0) {
          hud.setHint(`${name} recharging — ${Math.ceil(t.cooldown)}s`);
          return;
        }
        armedThrower = { id: t.id, family: t.family };
        renderer.slingArm = {
          x: t.pos.x, y: t.pos.y,
          range: t.family === 'sling' ? sim.slingRangeOf(t) : sim.statsOf(t).range,
        };
        updateHint();
      }
      return;
    }
    // The smoke in front of a wall of yours (between waves): burrow through it.
    const site = sim.burrowSiteAt(cell);
    if (site && sim.map.cells[cell] === CellType.Void) {
      const res = sim.issue({ kind: 'burrow', cell });
      hud.setHint(res.ok ? 'BURROWED: the district beyond can be drafted now, and the hive has a new way in' : String(res.err).toUpperCase());
      renderer.preview = null;
      return;
    }
    // Empty ground with nothing armed: close the panel.
    hud.inspectedId = null;
    renderer.selectedTowerId = null;
  }

  if (selectedCard !== null) {
    // Clicking one of your limbs with a card armed EATS it on the spot:
    // salvage is credited immediately, its traits fold into the next build.
    const donor = towerNearWorld(w.x, w.y);
    if (donor) {
      sim.issue({ kind: 'butcher', towerId: donor.id });
      hoverDonorId = null;
      renderer.donorHighlightId = null;
      updateHint();
      return;
    }
    const res = sim.issue({
      kind: 'build', cardIndex: selectedCard, cell,
      facing: buildFacing(cell),
    });
    // A refused spot says why (the ground a long or shaped limb needs, a roof not creeped...), not nothing (a
    // playtester, Dec 2 2026: the Skipping Mortar's "awkward placement").
    if (!res.ok && res.err) hud.setHint(res.err.toUpperCase());
    if (res.ok) {
      hideReachTip();
      selectedCard = null;
      hud.selectedCard = null;
      hoverDonorId = null;
      placeFacing = null;
      renderer.donorHighlightId = null;
      renderer.preview = null;
      updateHint();
    }
  }
}

/**
 * The facing a placement will use: the way the player turned it; else, a limb that AIMS one
 * way faces the nearest gate, and a limb that is only long lies whichever way fits there.
 */
function currentPlaceFacing(cell: number): RootDir {
  if (placeFacing) return placeFacing;
  const fam = selectedCard !== null ? sim.hand[selectedCard]?.family : undefined;
  if (fam && !towerSpec(fam).directional) return sim.placementFor(cell, fam)?.facing ?? 'S';
  return sim.facingTowardGate(sim.cellCenter(cell));
}

/**
 * The facing a build at this cell is ordered with: a directional or long limb always takes one;
 * any other limb only once the player has turned it (unturned, it faces what it fights).
 */
function buildFacing(cell: number): RootDir | undefined {
  return selectedIsDirectional() ? currentPlaceFacing(cell) : placeFacing ?? undefined;
}

/** The placement preview of the held card at this cell: its ground (re-checked for the way it is turned) and the way it faces. */
function placePreview(cell: number): void {
  const fam = selectedCard !== null ? sim.hand[selectedCard]?.family : undefined;
  if (fam === undefined) return;
  const ground = groundAt(cell, fam, buildFacing(cell));
  renderer.preview = {
    cell, cells: ground.cells, kind: 'tower', family: fam, valid: ground.valid,
    facing: currentPlaceFacing(cell),
    pips: sim.pendingPips,
  };
  // A Spine Wall crosses its street edge to edge: its width, body and price are shown before it is placed.
  if (fam === 'spine' && ground.valid && sim.map.cells[cell] === CellType.Road) {
    const n = ground.cells.length;
    hud.setHint(`SPINE WALL · ${n} wide · ${Sim.wallHp(n)} hp · ${sim.wallCost(n).war} war · it crosses the street from building to building · Esc cancels`);
  }
}

/** Cancel whatever is armed (cards, organs, throwers) and close the panel. */
/** The settings over a deployment: the clock stops while they are open and runs on at its old speed. */
function openRunSettings(): void {
  const was = speed;
  speed = 0;
  markSpeed(0);
  openSettings({
    where: 'run',
    onClose: () => { speed = was; markSpeed(speed); },
    // SAVE AND EXIT (src/meta/runSave.ts): the run kept as it stands, then the main menu or the desktop.
    onSaveExit: (to) => {
      speed = was;
      saveRun();
      const desk = (window as unknown as { broodfallDesktop?: { quit(): void } }).broodfallDesktop;
      if (to === 'desktop' && desk) desk.quit();
      else location.href = `${location.pathname}?menu=1`;
    },
    onIntro: (h) => { speed = 0; void h.done.then(() => { speed = was; markSpeed(speed); }); },
  });
}

/** The Limb Codex over a deployment (src/ui/codex.ts), at a limb when one is named: the clock stops while it is open. */
function openRunCodex(focus?: TowerFamily): void {
  if (codexOpen()) return;
  const was = speed;
  speed = 0;
  markSpeed(0);
  openCodex({ where: 'run', focus, onClose: () => { speed = was; markSpeed(speed); } });
}

function cancelAll(): void {
  decreeBox.close();
  armedPlinth = false;
  armedNode = null;
  armedSpread = null;
  selectedCard = null;
  armedOrgan = null;
  hoverDonorId = null;
  armedThrower = null;
  placeFacing = null;
  renderer.slingArm = null;
  renderer.donorHighlightId = null;
  renderer.preview = null;
  hideReachTip();
  hud.selectedCard = null;
  hud.armedOrgan = null;
  hud.inspectedId = null;
  renderer.selectedTowerId = null;
  updateHint();
}

/**
 * THE CORE IS BEING EATEN (playtest, Nov 26 2026): enemies that strike the core stand in red rings on the board
 * (IsoRenderer.coreEatersNow). When one of them has stood out of every limb's reach for EAT_WARN_S seconds, and nothing
 * is in hand, the hint says so and where to look; the line goes back to its own when the blows stop or a limb covers it.
 */
const EAT_WARN_S = 5;
let eatenSince: number | null = null;
let eatWarned = false;
function coreEatTick(): void {
  if (!(renderer instanceof IsoRenderer)) return;
  const eaters = sim.phase === 'siege' ? renderer.coreEatersNow(sim) : [];
  const loose = eaters.filter((e) => !sim.towers.some((t) => Math.hypot(t.pos.x - e.pos.x, t.pos.y - e.pos.y) <= sim.statsOf(t).range));
  eatenSince = loose.length ? eatenSince ?? sim.time : null;
  const idle = selectedCard === null && armedOrgan === null && armedThrower === null && armedNode === null && !armedPlinth && armedSpread === null;
  const warn = idle && eatenSince !== null && sim.time - eatenSince >= EAT_WARN_S;
  if (warn) {
    hud.setHint(`THE CORE IS BEING EATEN: ${loose.length === 1 ? 'one of them stands' : `${loose.length} of them stand`} out of your limbs' reach (red ring${loose.length === 1 ? '' : 's'}) — pick a limb card and place it next to ${loose.length === 1 ? 'it' : 'them'}`);
    eatWarned = true;
  } else if (eatWarned) {
    eatWarned = false;
    updateHint();
  }
}

/**
 * THE LIMB STAT CARD on hover (src/ui/limbCard.ts, words in src/ui/limbStats.ts): beside the limb, never over it.
 * Shown from the board's pointermove; kept true (and hidden when covered) by limbHoverTick in the frame loop.
 */
let limbHover: { id: number; x: number; y: number; banner: string } | null = null;
let limbHoverSeen = false;
let limbHoverAt = 0;
function hoverLimbStats(id: number, clientX: number, clientY: number, banner = ''): void {
  const t = sim.towers.find((x) => x.id === id);
  if (!t) { hideLimbCard('limb'); limbHover = null; return; }
  limbHoverSeen = true;
  limbHover = { id, x: clientX, y: clientY, banner };
  const rect = renderer.app.canvas.getBoundingClientRect();
  const toClient = (wx: number, wy: number) => {
    const q = renderer.worldToScreen(wx, wy);
    return { x: rect.left + q.x * rect.width / q.vw, y: rect.top + q.y * rect.height / q.vh };
  };
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (const c of t.cells ?? [t.cell]) {
    const m = sim.cellCenter(c);
    const q = toClient(m.x, m.y);
    left = Math.min(left, q.x); right = Math.max(right, q.x); top = Math.min(top, q.y); bottom = Math.max(bottom, q.y);
  }
  // One cell on screen, for the limb's own picture around its ground (it stands up above it).
  const a = toClient(t.pos.x, t.pos.y);
  const b = toClient(t.pos.x + sim.cfg.cellPx, t.pos.y);
  const u = Math.max(12, Math.hypot(b.x - a.x, b.y - a.y));
  showLimbCard(id, limbStatCard(sim, t), { left: Math.min(left, clientX) - u, right: Math.max(right, clientX) + u, top: top - 2 * u, bottom: bottom + u }, clientY, banner);
}
/** Each frame: refresh the hovered limb's card a few times a second, and hide it when anything covers the board. */
function limbHoverTick(now: number): void {
  if (!limbHover || limbCardShowing()?.kind !== 'limb') return;
  const covered = under.open || settingsOpen() || codexOpen() || debriefShown
    || document.elementFromPoint(limbHover.x, limbHover.y) !== renderer.app.canvas;
  if (covered || !sim.towers.some((t) => t.id === limbHover!.id)) { hideLimbCard('limb'); limbHover = null; return; }
  if (now - limbHoverAt < 250) return;
  limbHoverAt = now;
  hoverLimbStats(limbHover.id, limbHover.x, limbHover.y, limbHover.banner);
}

/** The player's own tower under a world point (click/hover pick radius). */
function towerNearWorld(x: number, y: number): { id: number } | null {
  // A big limb is pointed at anywhere on the ground it stands on.
  const under = sim.cellAt(x, y);
  for (const t of sim.towers) {
    if (t.cells?.includes(under)) return t;
  }
  // Then the limb on the cell under the pointer, and only then the NEAREST one within half a cell. The first limb in
  // the list within 22 px (a cell is 26) took clicks meant for its neighbour, or for the empty cell beside it, and a
  // card in hand then ate the wrong limb (a playtester, Dec 2 2026: "tried selecting one limb and end up
  // cannibalizing another").
  const on = sim.towers.find((t) => !t.cells && t.cell === under);
  if (on) return on;
  let best: Tower | null = null;
  let bestD = sim.cfg.cellPx / 2;
  for (const t of sim.towers) {
    if (t.cells) continue;
    const d = Math.hypot(t.pos.x - x, t.pos.y - y);
    if (d < bestD) { best = t; bestD = d; }
  }
  return best;
}

// ---------- the body below (between waves) ----------

const under = new UndergroundScreen(() => sim, () => updateHint());
/** The core's health over the core on the board (src/ui/coreBar.ts). */
const coreBar = new CoreBar(document.getElementById('stage-wrap')!);
const nodeBtn = document.getElementById('creep-nodes')!;
const nodeTray = document.getElementById('node-tray')!;
nodeBtn.addEventListener('click', (ev) => {
  const chip = (ev.target as HTMLElement).closest<HTMLElement>('[data-strain]');
  if (sim.creepNodes < 1) { hud.setHint('NO CREEP NODES — grow a Spore Bladder (or a Spore Cyst) in the organ stage'); return; }
  const key = chip ? chip.dataset.strain! : strainKey(sim.nodeStock[0]);
  const idx = sim.nodeStock.findIndex((s) => strainKey(s) === key);
  const wasSame = armedNode !== null && sim.nodeStock[armedNode] && strainKey(sim.nodeStock[armedNode]) === key;
  cancelAll();
  armedNode = wasSame ? null : idx;
  updateHint();
});
const plinthBtn = document.getElementById('plinths')!;
plinthBtn.addEventListener('click', () => {
  if (sim.plinths < 1) { hud.setHint('NO PLINTHS — grow a Scaffold Gland in the organ stage: it makes one every 2 turns, free'); return; }
  const was = armedPlinth;
  cancelAll();
  armedPlinth = !was;
  updateHint();
});
function updatePlinthButton(): void {
  setText(document.getElementById('plinth-count')!, String(sim.plinths));
  const glands = sim.organs.filter((o) => o.organ === 'scaffold');
  const soonest = glands.length ? Math.min(...glands.map((o) => sim.scaffoldTurnsLeft(o))) : 0;
  setText(document.getElementById('plinth-next')!, !glands.length ? 'grow a Scaffold Gland in the organ stage'
    : sim.plinthsNextTurn() > 0 ? `+${sim.plinthsNextTurn()} next turn` : `next in ${soonest} turns`);
  plinthBtn.classList.toggle('disabled', sim.plinths < 1);
  plinthBtn.classList.toggle('on', armedPlinth);
}

let lastTrayKey = '';
function updateNodeButton(): void {
  updatePlinthButton();
  setText(document.getElementById('node-count')!, String(sim.creepNodes));
  const next = sim.nodesNextTurn();
  const bladders = sim.organs.filter((o) => o.organ === 'bladder');
  const soonest = bladders.length ? Math.min(...bladders.map((o) => sim.bladderTurnsLeft(o))) : 0;
  setText(document.getElementById('node-next')!, !bladders.length ? 'grow a Spore Bladder in the organ stage'
    : next > 0 ? `+${next} next turn` : `next in ${soonest} turns`);
  nodeBtn.classList.toggle('disabled', sim.creepNodes < 1);
  // One chip per strain in stock.
  const groups = new Map<string, { n: number; label: string; icons: string; mire: boolean; burn: boolean }>();
  for (const s of sim.nodeStock) {
    const k = strainKey(s);
    const g = groups.get(k) ?? { n: 0, label: strainLabel(s), icons: strainIcons(s), mire: s.slow < 1, burn: s.dps > 0 };
    g.n++;
    groups.set(k, g);
  }
  const armedKey = armedNode !== null && sim.nodeStock[armedNode] ? strainKey(sim.nodeStock[armedNode]) : '';
  const trayKey = [...groups].map(([k, g]) => k + ':' + g.n).join(',') + '|' + armedKey;
  if (trayKey === lastTrayKey) return;
  lastTrayKey = trayKey;
  nodeTray.innerHTML = [...groups].map(([k, g]) =>
    `<button class="node-chip${g.mire ? ' mire' : ''}${g.burn ? ' burn' : ''}${k === armedKey ? ' on' : ''}" data-strain="${k}" title="${g.label}">${g.n}× ${g.icons}</button>`).join('');
}
const openUnderBtn = document.getElementById('open-under')!;
openUnderBtn.addEventListener('click', () => { if (sim.phase !== 'siege') { cancelAll(); openUnder(); } });
/** Last phase seen by the loop — a wave (and any draft) ending into wave setup opens the organ stage. */
let lastPhase = sim.phase;
function underLifecycle(): void {
  if (AUTO || !started || sim.outcome !== 'playing') return;
  // The run starts at wave setup; the organ stage comes after every wave.
  if (sim.phase === 'growth' && lastPhase !== 'growth') { saveRun(); openUnder(); }
  lastPhase = sim.phase;
  openUnderBtn.classList.toggle('disabled', sim.phase === 'siege');
}

// ---------- boot ----------

/** The music follows the screen in front (src/audio/cues.ts sceneOf): film, menu, ship, the run's build / assault, the organ stage, the end. */
let musicScene: MusicScene = 'silent';
function musicTick(): void {
  const shown = (el: HTMLElement | null) => !!el && !el.classList.contains('hidden');
  musicScene = sceneOf({
    film: !!document.getElementById('intro') || !!document.getElementById('newsreel') || !!document.getElementById('landing'),
    menu: shown(menuEl),
    ship: shown(shipEl) || (!!campaignUi && shown(document.getElementById('campaign'))),
    started, organ: under.open, outcome: sim.outcome, siege: sim.phase === 'siege', enemies: sim.enemies.length,
  }, musicScene);
  setScene(musicScene);
}

// ---------- the landing film (src/ui/landing.ts, src/meta/landing.ts) ----------

/** Which landing film plays before this run, if any (and why not, in window.__bfLandingWhy for the beats). */
async function landingFilmFor(afterOpening: boolean): Promise<{ film: LandingFilm; art: LandingArt } | null> {
  const { off, forced, automated } = landingAsked();
  const note = (why: string) => { (window as unknown as { __bfLandingWhy?: string }).__bfLandingWhy = why; };
  // The cheap answers first: a beat (automation) is not held up by a fetch.
  if (off) { note('asked-off'); return null; }
  if (afterOpening) { note('after-opening'); return null; }
  if (automated && !forced) { note('automation'); return null; }
  const [manifest, art] = await Promise.all([loadManifest(), loadLandingArt()]);
  const set = manifest ? pickBiome(manifest, { biome: params.get('biome'), territory, seed: SEED }) : null;
  const s = loadSettings();
  const film = set ? art?.films[set] : undefined;
  // Only the film that ends on THIS board plays (one that ends on another board jumps when the game takes over).
  const ending = film ? endingFor(film, sim.entrances, sim.cfg.boardSeed) : null;
  const why = landingDecision({ mode: s.landingFilms, set, seen: landingSeen(), hasFilm: !!film,
    afterOpening, automated, forced, off: false, hasBoard: !!ending, defence: !!campaignPlan?.defence });
  note(why);
  return why === 'play' && art && film && ending ? { film: { ...film, ...ending }, art } : null;
}

/** What the address and the page say about landing films: ?landing=0 / ?landing=1 (or a beat's localStorage), automation. */
function landingAsked(): { off: boolean; forced: boolean; automated: boolean; mayPlay: boolean } {
  const q = params.get('landing');
  let forced = q === '1';
  try { forced ||= localStorage.getItem('broodfall-landing') === 'on'; } catch { /* private mode */ }
  const automated = typeof navigator !== 'undefined' && !!navigator.webdriver;
  const off = q === '0';
  return { off, forced, automated, mayPlay: !off && (!automated || forced) };
}

/** The board as the landing film hands over to it: the canvas on the screen, the live meteor on it; null until drawn. */
function landingBoard(): LandingBoard | null {
  if (!bootDone || !renderer.app?.canvas) return null;
  // Not before the first frame has laid out the board: worldToScreen threw there, and the landing film held its last
  // frame for good (Dec 5 2026, found skipping the film while the files still loaded).
  if (renderer instanceof IsoRenderer && !renderer.geoReady) return null;
  const c = renderer.app.canvas.getBoundingClientRect();
  if (c.width < 2) return null;
  const p = renderer instanceof IsoRenderer ? renderer.worldToScreen(sim.core.x, sim.core.y) : null;
  const r = renderer;
  const view = r instanceof IsoRenderer ? { canvasW: r.app.renderer.width, liveScale: r.scaleNow(), fitAt: (w: number, h: number) => r.fitAt(w, h) } : undefined;
  return { canvas: { left: c.left, top: c.top, width: c.width, height: c.height }, core: p ? { x: p.x, y: p.y } : null, view };
}

let landing = false;
/**
 * A deployment begins: the tile set's landing film (it covers the board's loading), and the run's clock starts once
 * the film is over AND the board is drawn. With no film: at once, behind the loading screen as before.
 */
async function landThenStart(afterOpening = false): Promise<void> {
  if (landing) return;
  landing = true;
  started = false;
  // A run gone back into lands at once: its landing was seen when it began.
  const pick = RESUME ? null : await landingFilmFor(afterOpening).catch(() => null);
  if (pick) {
    const s = loadSettings();
    // Mission 1 (reopened, so not straight after the film) lands without the ship: the fall and the strike only.
    await playLanding(pick.film, pick.art, { board: landingBoard, reduceMotion: s.reduceMotion, reduceFlashes: s.reduceFlashes, fromFall: FIRST }).done;
    markLandingSeen(pick.film.set);
  }
  landing = false;
  started = true;
  if (!bootDone) loading.show('THE DEPLOYMENT');
  else { showArtNotice(artFailed); showTextTip(FIRST); }
}

async function boot(): Promise<void> {
  const mount = document.getElementById('stage')!;
  // Sound (src/audio/): the buses, the first-click unlock, every console button, the music's scenes.
  initAudio();
  installConsoleSounds();
  // A blow on the board is heard from where it is on the screen.
  setBoardPan((p) => {
    const q = renderer.worldToScreen(p.x, p.y);
    const seen = q.x >= 0 && q.x <= q.vw && q.y >= 0 && q.y <= q.vh;
    return { pan: Math.max(-1, Math.min(1, (q.x / Math.max(1, q.vw)) * 2 - 1)), seen };
  });
  window.setInterval(musicTick, 200);
  applyName();
  // The menu answers at once; the art loads behind it.
  setupMenu();
  setupScreens();
  // Mission 1: nothing on its screens speaks of the ship, the Board or the globe.
  hud.plain = FIRST;
  under.plain = FIRST;
  document.body.classList.toggle('first-mission', FIRST);
  // A deployment started from the address (a campaign run, a redeploy) waits behind the loading screen.
  if (started && CAMPAIGN !== 'ship') {
    loading.show('THE DEPLOYMENT', { cover: true });
    // The tile set's landing film over it (src/ui/landing.ts); the run's clock waits for the film and the board.
    void landThenStart();
  }
  // The opening cinematic, in front of everything; the board loads behind it.
  if (PLAY_INTRO) {
    // On the very first start the subtitle question comes first (the film has words); the film's files load behind it.
    const asked = ASK_SUBTITLES ? askSubtitles() : Promise.resolve();
    void Promise.all([loadIntroArt(), asked]).then(([art]) => playIntro(art).done).then(() => {
      markIntroSeen();
      if (!AUTOSTART) return;
      // Mission 1 after the opening film: the film ended at the crash site, it is this run's landing.
      void landThenStart(true);
    });
  }
  // The emblem around the name; the menu's own background is the viewport's loop (src/ui/menu.ts).
  void loadScreenArt().then((art) => dressLogos(art));
  void loadManifest().then((m) => {
    const file = m?.ship?.ship?.exterior;
    if (!file) return;
    // Until the loop plays (or when it is missing): the ship in orbit.
    menuEl.style.setProperty('--exterior', `url("${new URL(artUrl(file), document.baseURI).href}")`);
  });
  /** A fault screen that can be passed (playing on without the pictures): boot goes on when it is. */
  const passable = (detail: string) => new Promise<void>((resolve) => {
    loading.hide();
    showFailure({ kind: 'no-art', detail }, () => { if (started) loading.show('THE DEPLOYMENT'); resolve(); });
  });
  if (VIEW !== 'top') {
    const manifest = await loadManifest();
    if (!manifest) {
      await passable('public/art/manifest.json could not be read: the list of every picture the board is drawn with.');
    } else {
      // ?biome=megacity names a tile set; a campaign deployment is drawn with its territory's; a skirmish with one chosen by its seed.
      // A deployment that starts with the page gets the limbs and units of its first moment with the board. Behind the
      // main menu and in the ship, none is loaded: all of them were 2.7 GB of the page's RAM (src/render/lazyArt.ts).
      // ?art=all loads every limb and unit at the start, as before (a tool that pictures many kinds at one moment).
      // ?art=aegis,amp: the deployment's own, and these limbs and units too (tools/measure/ram.mjs: art loaded and
      // never drawn, which the board must free: IsoRenderer.freeUnusedArt).
      const named = (params.get('art') ?? '').split(',').filter((id) => id && id !== 'all');
      const own: { limbs?: string[]; units?: string[]; coreStage?: number } = AUTOSTART && CAMPAIGN !== 'ship' ? artNeeds(sim) : {};
      const first = params.get('art') === 'all' ? { limbs: Object.keys(manifest.limbs ?? {}), units: Object.keys(manifest.units ?? {}) }
        : named.length ? { ...own, limbs: [...(own.limbs ?? []), ...named.filter((id) => manifest.limbs?.[id])], units: [...(own.units ?? []), ...named.filter((id) => manifest.units?.[id])] }
        : own;
      const art = await BoardArtSet.load(manifest, pickBiome(manifest, { biome: params.get('biome'), territory, seed: SEED }),
        (done, total) => loading.progress(done, total), first);
      if (art.terrain) {
        renderer = new IsoRenderer(art);
        boardArt = art;
        artFailed = art.failed;
      } else {
        await passable(`The board's floors and walls did not load.\n${art.failed.join('\n')}`);
      }
    }
  }
  document.body.classList.toggle('view-iso', renderer instanceof IsoRenderer);
  try {
    await renderer.init(mount, CFG.gridW * CFG.cellPx, CFG.gridH * CFG.cellPx);
  } catch (e) {
    loading.hide();
    showFailure({ kind: webglMissing() ? 'no-webgl' : 'crash', detail: String((e as Error)?.stack ?? e) });
    return;
  }
  // The board fills the window (Nov 22 2026 bug hunt): the canvas was a fixed 1360x1000 picture shrunk into the middle,
  // so on a 2781x1401 window it took less than half the width and at 1366x768 it was 711 px wide. Both renderers frame
  // the city from the renderer's own size, so it is resized to the stage and the camera fits the new frame.
  fitBoardToStage(mount);
  // No WebGL: the board is drawn on a plain canvas instead (PixiJS falls back), slowly. Said once, over the board.
  if ((renderer.app.renderer as { name?: string }).name === 'canvas') showSlowDrawingNotice();
  bootDone = true;
  if (started) showArtNotice(artFailed);
  (window as unknown as { __bfBooted?: boolean }).__bfBooted = true;
  loading.hide();
  // The first deployment: the text sizes, offered once over the board (src/ui/textTip.ts).
  if (started) showTextTip(FIRST);
  // The organ stage's stills, fetched while the first wave is being set up (src/main.ts openUnder).
  window.setTimeout(() => void underArt(), 1500);

  // Your walking units (Brood Pits, Broodmothers): selected and ordered by src/ui/command.ts. It is
  // installed first, so its right-click and keys come before the board's own.
  placer = AUTO ? null : installDistrictPlacer({
    sim: () => sim,
    renderer: () => renderer,
    canvas: renderer.app.canvas,
    hint: (t) => hud.setHint(t),
    restoreHint: () => updateHint(),
    showCards: () => draftEl.classList.remove('hidden'),
    hideCards: () => draftEl.classList.add('hidden'),
    picture: (offer, pattern, slot) => (renderer instanceof IsoRenderer && boardArt
      ? platePicture(renderer.app, boardArt, { gridW: sim.cfg.gridW, slotsX: sim.map.slotsX, slotsY: sim.map.slotsY, coreCell: sim.map.coreCell, seed: sim.cfg.boardSeed ?? sim.cfg.seed }, { pattern, slot, feature: offer.feature }, 300, draftHeights(sim.map, pattern, slot, offer.feature))
      : null),
  });
  command = installCommand(renderer.app.canvas, {
    renderer: () => (renderer instanceof IsoRenderer ? renderer : null),
    sim: () => sim,
    idle: () => selectedCard === null && armedOrgan === null && armedThrower === null && !armedPlinth
      && armedNode === null && armedSpread === null && started && !debriefShown,
    inspected: () => hud.inspectedId,
    hint: (t) => hud.setHint(t),
  });
  roster = installRoster({
    renderer: () => (renderer instanceof IsoRenderer ? renderer : null),
    sim: () => sim,
    idle: () => selectedCard === null && armedOrgan === null && armedThrower === null && !armedPlinth
      && armedNode === null && armedSpread === null && started && !debriefShown,
    hint: (t) => hud.setHint(t),
  });
  renderer.app.canvas.addEventListener('click', (ev) => {
    if (dragged) return;
    const pt = (ev as PointerEvent).pointerType || 'mouse';
    if (roster?.consumeClick(ev.clientX, ev.clientY)) return;
    if (command?.consumeClick(ev.clientX, ev.clientY, pt, ev.shiftKey)) return;
    handleCanvasClick(ev.clientX, ev.clientY);
  });
  // The isometric board can be looked at closely: the wheel zooms on the pointer, the
  // middle button (or Shift + drag) slides the view, Home frames the claimed districts again.
  let dragFrom: { x: number; y: number } | null = null;
  let dragged = false;
  const canvasScale = () => renderer.app.renderer.width / renderer.app.canvas.getBoundingClientRect().width;
  renderer.app.canvas.addEventListener('wheel', (ev) => {
    if (!(renderer instanceof IsoRenderer)) return;
    ev.preventDefault();
    // Shift + wheel turns the limb in hand (the wheel alone zooms).
    if (ev.shiftKey && selectedCard !== null) { turnInHand(null, ev.deltaY > 0); return; }
    const z = loadSettings().zoomStep; // the settings' zoom speed
    renderer.zoomAt(ev.clientX, ev.clientY, ev.deltaY < 0 ? z : 1 / z);
  }, { passive: false });
  renderer.app.canvas.addEventListener('pointerdown', (ev) => {
    dragged = false;
    if (renderer instanceof IsoRenderer && (ev.button === 1 || (ev.button === 0 && ev.shiftKey))) {
      dragFrom = { x: ev.clientX, y: ev.clientY };
      ev.preventDefault();
    }
  });
  window.addEventListener('pointermove', (ev) => {
    if (!dragFrom || !(renderer instanceof IsoRenderer)) return;
    const k = canvasScale();
    renderer.panBy((ev.clientX - dragFrom.x) * k, (ev.clientY - dragFrom.y) * k);
    if (Math.abs(ev.clientX - dragFrom.x) + Math.abs(ev.clientY - dragFrom.y) > 2) dragged = true;
    dragFrom = { x: ev.clientX, y: ev.clientY };
  });
  window.addEventListener('pointerup', () => { dragFrom = null; });
  window.addEventListener('keydown', (ev) => {
    if (!(renderer instanceof IsoRenderer) || typing(ev.target)) return;
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const step = 90;
    // Every key here is the player's to change (src/meta/keys.ts; Settings > Keys).
    const a = actionOf(loadSettings().keys, ev.key, ['turnLeft', 'turnRight', 'codex', 'turnPiece', 'home', 'panLeft', 'panRight', 'panUp', 'panDown'] as const);
    // The turn keys turn the board a quarter turn: what stands behind a block is seen from the other side.
    if (a === 'turnLeft') renderer.turnBy(-1);
    else if (a === 'turnRight') renderer.turnBy(1);
    else if (a === 'codex' && started && !debriefShown && !settingsOpen()) openRunCodex();
    // The turn-piece key turns the limb in hand a quarter (with Shift the other way): its footprint and its field of fire.
    else if (a === 'turnPiece' && selectedCard !== null) turnInHand(null, ev.shiftKey);
    else if (a === 'home') renderer.resetView();
    else if (a === 'panLeft') renderer.panBy(step, 0);
    else if (a === 'panRight') renderer.panBy(-step, 0);
    else if (a === 'panUp') renderer.panBy(0, step);
    else if (a === 'panDown') renderer.panBy(0, -step);
    else return;
    // An arrow key or Space must not also scroll the page.
    ev.preventDefault();
  });
  // The same, for a player who has not found the keys.
  const viewButton = (id: string, act: (r: IsoRenderer) => void): void => {
    document.getElementById(id)?.addEventListener('click', () => { if (renderer instanceof IsoRenderer) act(renderer); });
  };
  viewButton('view-turn-left', (r) => r.turnBy(-1));
  viewButton('view-turn-right', (r) => r.turnBy(1));
  viewButton('view-home', (r) => r.resetView());
  // The TURN button (for a touch screen, or a player who has not found R): turns the limb in hand.
  document.getElementById('place-turn')?.addEventListener('click', () => turnInHand(null));
  // The settings (src/ui/settings.ts): a ⚙ beside the view buttons; the run pauses while it is open.
  addRunButton(() => openRunSettings());
  // The Limb Codex: the ▤ beside it, the C key, and CODEX on a built limb's panel (at that limb).
  addCodexRunButton(() => openRunCodex());
  document.getElementById('inspect-codex')?.addEventListener('click', () => {
    const t = hud.inspectedId === null ? undefined : sim.towers.find((x) => x.id === hud.inspectedId);
    openRunCodex(t?.family);
  });
  installEdgeScroll((dx, dy) => { if (renderer instanceof IsoRenderer) renderer.panBy(dx, dy); },
    () => started && !debriefShown && !padOutroPlaying() && menuEl.classList.contains('hidden') && document.getElementById('campaign')!.classList.contains('hidden'));
  markSpeed(speed);
  // RIGHT-CLICK: turns the limb being placed a quarter (ANY limb: a directional one turns its
  // field of fire, a long one its ground, the rest the way they face), or a built limb under the
  // cursor; otherwise it cancels. (Esc always cancels.)
  renderer.app.canvas.addEventListener('contextmenu', (ev) => {
    ev.preventDefault();
    if (armedThrower !== null) { aimThrower(ev.clientX, ev.clientY); return; }
    const w = renderer.toWorld(ev.clientX, ev.clientY, placingOnGround());
    // With a card in hand, right-click turns it even over one of your limbs: it dropped the card there before (Dec 2 2026).
    if (selectedCard !== null && armedOrgan === null) {
      // The ground a long or shaped limb takes turns with it: placed again, and checked again.
      turnInHand(sim.cellAt(w.x, w.y));
      return;
    }
    if (selectedCard === null && armedOrgan === null && armedThrower === null) {
      const near = towerNearWorld(w.x, w.y);
      const t = near ? sim.towers.find((x) => x.id === near.id) : undefined;
      if (t) {
        // A long limb that is not directional keeps its ground: it turns end for end.
        const [sw, sh] = sim.spanOf(t.family, t.facing);
        const long = !towerSpec(t.family).directional && !towerSpec(t.family).shape && sw !== sh;
        const from = t.facing ?? (towerSpec(t.family).directional ? 'N' : 'S');
        // A shaped limb turns only where its new ground fits: try the next way, then the ones after it, and say why when
        // none fits. Asking for the one next way every time stuck on it (a playtester, Dec 2 2026: the Quill Fan
        // "struggling ... to adjust angle to match the terrain").
        let dir: RootDir = from;
        let res: { ok: boolean; err?: string } = { ok: false };
        for (let i = 0; i < (long ? 1 : 3) && !res.ok; i++) {
          dir = long ? nextFacing(nextFacing(dir)) : nextFacing(dir);
          res = sim.issue({ kind: 'set-facing', towerId: t.id, dir });
        }
        if (!res.ok && res.err) hud.setHint(res.err.toUpperCase());
        hud.inspectedId = t.id;
        renderer.selectedTowerId = t.id;
        return;
      }
    }
    cancelAll();
  });
  // Right-click on the limb panel itself closes it too (it sits over the board's corner: a right-click
  // there must not fall to the browser's menu and leave the panel open).
  document.getElementById('inspect')?.addEventListener('contextmenu', (ev) => { ev.preventDefault(); cancelAll(); });
  window.addEventListener('keydown', (ev) => {
    // On the organ stage Esc first puts down the organ in hand (src/ui/underground.ts), whichever listener runs first.
    if (ev.key !== 'Escape' || settingsOpen() || ev.defaultPrevented || (under.open && under.selected)) return;
    // Esc with nothing in hand, armed or open: the settings (the run paused). Otherwise it cancels, as always.
    const idle = selectedCard === null && armedOrgan === null && armedThrower === null && !armedPlinth
      && armedNode === null && armedSpread === null && hud.inspectedId === null;
    if (idle && started && !debriefShown) openRunSettings();
    else cancelAll();
  });
  renderer.app.canvas.addEventListener('pointerleave', () => { hideLimbCard('limb'); limbHover = null; });
  renderer.app.canvas.addEventListener('pointermove', (ev) => {
    hideReachTip();
    // The stat card stays only if this move shows it again (hoverLimbStats); any other branch puts it away.
    limbHoverSeen = false;
    queueMicrotask(() => { if (!limbHoverSeen) { hideLimbCard('limb'); limbHover = null; } });
    if (placer?.active()) return; // a drafted district in hand: src/ui/districtPlace.ts answers
    if (armedPlinth) {
      const wp = renderer.toWorld(ev.clientX, ev.clientY);
      const cp = sim.cellAt(wp.x, wp.y);
      const ground = sim.plinthGround(cp);
      renderer.preview = { cell: cp, cells: ground ?? [cp], kind: 'plinth', valid: ground !== null };
      return;
    }
    if (armedNode !== null && sim.nodeStock[armedNode]) {
      const wn = renderer.toWorld(ev.clientX, ev.clientY, true);
      const cn = sim.cellAt(wn.x, wn.y);
      const st = sim.nodeStock[armedNode];
      renderer.preview = { cell: cn, kind: 'node', valid: sim.canPlaceNode(cn, st.reach), radius: st.radius };
      return;
    }
    if (armedSpread !== null) {
      const wn = renderer.toWorld(ev.clientX, ev.clientY, true);
      const cn = sim.cellAt(wn.x, wn.y);
      const p = sim.creepSources.find((s) => s.id === armedSpread);
      if (p) renderer.preview = { cell: cn, kind: 'node', valid: sim.canSpreadTo(p, cn), radius: p.strain?.radius ?? 3, from: p.cell };
      return;
    }
    if (selectedCard === null && armedOrgan === null) {
      renderer.preview = null;
      const wh = renderer.toWorld(ev.clientX, ev.clientY);
      const hovered = sim.creepSources.find((s) => s.kind === 'node' && Math.hypot(sim.cellCenter(s.cell).x - wh.x, sim.cellCenter(s.cell).y - wh.y) < 13);
      if (hovered && hovered.strain) {
        const state = hovered.spent ? 'already spread its child'
          : sim.wavesCleared >= (hovered.matureAt ?? 0) ? 'READY — click it to spread its child' : 'maturing — spreads after it survives a wave';
        hud.setHint(`CREEP NODE ${strainIcons(hovered.strain)} (${strainLabel(hovered.strain)}) · HP ${Math.ceil(hovered.hp ?? 0)}/${hovered.maxHp ?? 0} · ${state}`);
        hoveringNode = true;
      } else if (hoveringNode) {
        hoveringNode = false;
        updateHint();
      }
      // The smoke in front of one of the body's walls: offer the burrow (hover shows what it digs).
      const hc = sim.cellAt(wh.x, wh.y);
      const site = !hovered && sim.map.cells[hc] === CellType.Void ? sim.burrowSiteAt(hc) : null;
      if (site) {
        const can = sim.phase !== 'siege' && !site.blocked && sim.meat.war >= B.burrowCost;
        const reach = sim.burrowGateReach(site);
        renderer.preview = { cell: site.mouth[0], cells: site.carve, kind: 'burrow', valid: can };
        hud.setHint(sim.phase === 'siege' ? 'BURROW: the body digs between waves'
          : site.blocked ? 'BURROW: something of yours stands in the way'
            : `BURROW THROUGH THIS WALL — ${B.burrowCost} war: the district beyond can be drafted again, and the hive gets a new way in${can ? ' · click' : ' (not enough war meat)'}`
              // The dig can take the meat every limb in the hand needs (a playtester, Dec 2 2026): say so before the click.
              + (can && sim.burrowStrandsHand() ? ` · WARNING: it leaves ${sim.meat.war - B.burrowCost} war, too little for any limb in your hand until kills pay` : '')
              // A gate far nearer the core than every gate now: the next wave can come through it, past your limbs (Dec 2 2026).
              + (can && reach.warn ? ` · WARNING: the hive can come in here, ${reach.gate} cells from the core (the nearest gate now: ${reach.nearest})` : ''));
        hoverBurrow = true;
      } else if (hoverBurrow) {
        hoverBurrow = false;
        updateHint();
      }
      if (hoverDonorId !== null) {
        hoverDonorId = null;
        renderer.donorHighlightId = null;
      }
      // One of your limbs under the pointer, nothing armed: its stat card beside it.
      const lt = !hovered && !site ? towerNearWorld(wh.x, wh.y) : null;
      if (lt) hoverLimbStats(lt.id, ev.clientX, ev.clientY);
      return;
    }
    const w = renderer.toWorld(ev.clientX, ev.clientY, placingOnGround());
    const cell = sim.cellAt(w.x, w.y);
    // Hovering one of your limbs with a card armed shows the cannibalize
    // affordance instead of a placement preview.
    if (selectedCard !== null && armedOrgan === null) {
      const donor = towerNearWorld(w.x, w.y);
      const donorId = donor ? donor.id : null;
      if (donorId !== hoverDonorId) {
        hoverDonorId = donorId;
        renderer.donorHighlightId = donorId;
        updateHint();
      }
      if (donorId !== null) {
        renderer.preview = null;
        // What you would eat: its stat card too (the click still eats it, as the hint says).
        hoverLimbStats(donorId, ev.clientX, ev.clientY, 'click to eat it: its traits go into the new limb');
        return;
      }
    }
    lastPointerCell = cell;
    placePreview(cell);
    const pv = renderer.preview as PlacementPreview | null;
    showReachTip(ev.clientX, ev.clientY, pv?.family
      ? reachText(sim.previewStats(pv.family, pv.cells ?? [pv.cell], pv.facing, sim.pendingPips), sim.cfg.cellPx) : '');
  });

  const callEarlyBtn = document.getElementById('call-early')! as HTMLButtonElement;
  const callEarlyHtml = callEarlyBtn.innerHTML;
  // The step key asks once before a wave that clears unspent meat (src/ui/phaseKeys.ts waveStep): the button says what
  // is lost until the second press, or until CONFIRM_MS passes.
  let waveAskedUntil = 0;
  let waveAskTimer = 0;
  const endWaveAsk = (): void => {
    waveAskedUntil = 0;
    clearTimeout(waveAskTimer);
    callEarlyBtn.classList.remove('asking');
    callEarlyBtn.innerHTML = callEarlyHtml;
    refreshKbds(callEarlyBtn);
  };
  callEarlyBtn.addEventListener('click', () => { endWaveAsk(); sim.issue({ kind: 'call-early' }); });
  // Space is ONE step forward between waves (src/ui/phaseKeys.ts): the organ stage -> the surface (place limbs) ->
  // the wave. One press one step: it must come up before it can step again.
  const spaceLatch = new SpaceLatch();
  window.addEventListener('keyup', (ev) => { if (isKey(loadSettings().keys, 'step', ev.key)) spaceLatch.release(); });
  window.addEventListener('keydown', (ev) => {
    if (!isKey(loadSettings().keys, 'step', ev.key) || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (typing(ev.target)) return;
    const step = spaceStep({ started, auto: AUTO, blocked: debriefShown || settingsOpen() || codexOpen(), underOpen: under.open, phase: sim.phase, outcome: sim.outcome });
    if (!step) return;
    // Space is ours here: a focused card or button must not take it as its own click as well.
    ev.preventDefault();
    if (!spaceLatch.press(ev.repeat)) return;
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (step === 'surface') { document.getElementById('under-done')!.click(); return; }
    const lost = sim.meatLostAtWaveStart();
    if (waveStep(lost, performance.now(), waveAskedUntil) === 'ask') {
      waveAskedUntil = performance.now() + CONFIRM_MS;
      callEarlyBtn.classList.add('asking');
      const what = [lost.war > 0 ? `${lost.war} WAR` : '', lost.science > 0 ? `${lost.science} SCI` : ''].filter(Boolean).join(' + ');
      callEarlyBtn.innerHTML = `${kbd('step')} AGAIN: START THE WAVE, LOSE ${what}`;
      clearTimeout(waveAskTimer);
      waveAskTimer = window.setTimeout(endWaveAsk, CONFIRM_MS);
      return;
    }
    callEarlyBtn.click();
  });
  // The speed keys: Z X V are the 1× 3× 8× buttons, and Space pauses and plays again when it has no step to take (the
  // step listener above takes it first, and marks it taken). All of them are the player's to change (src/meta/keys.ts).
  window.addEventListener('keydown', (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat || ev.defaultPrevented) return;
    if (typing(ev.target)) return;
    if (!started || AUTO || debriefShown || settingsOpen() || codexOpen() || under.open || sim.outcome !== 'playing') return;
    const next = speedKey(loadSettings().keys, ev.key, speed, speedBeforePause);
    if (next === null) return;
    ev.preventDefault();
    // A focused button must not take the key as its own click as well.
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (next === 0 && speed > 0) speedBeforePause = speed;
    speed = next;
    markSpeed(speed);
  });

  // The hint line says what to do from the first second (it was empty until the first action).
  updateHint();

  let last = performance.now();
  let acc = 0;
  const blend = new TickBlend();
  let hintPhase = sim.phase;
  const frame = (now: number) => {
    const dtReal = Math.min(0.1, (now - last) / 1000);
    last = now;
    underLifecycle();
    if (started) coachTick(now);
    if (started && !under.open) {
      acc += dtReal * speed;
      let steps = 0;
      while (acc >= DT && steps < 64) {
        if (auto) auto.act(sim, DT);
        blend.before(sim);
        sim.tick();
        blend.after(sim);
        acc -= DT;
        steps++;
      }
    }
    handleEvents(sim.takeEvents());
    // The hint line follows the phase (a draft or a wave beginning without an order given would leave the old line).
    if (sim.phase !== hintPhase) { hintPhase = sim.phase; updateHint(); }
    if (started) watchBoard(sim);
    hud.update(sim);
    limbHoverTick(now);
    coreEatTick();
    coreBar.update(sim, renderer instanceof IsoRenderer ? renderer.coreTop() : null, started && sim.outcome === 'playing' && !under.open && !debriefShown && sim.phase !== 'draft');
    decreeBox.update();
    under.update();
    updateBoardPanel();
    command?.update();
    roster?.update();
    updateNodeButton();
    // Draft overlay lifecycle (manual play only; the autoplayer picks itself).
    if (!AUTO) {
      if (sim.phase === 'draft' && !draftRendered && sim.pendingDraft) {
        renderDraft();
        draftEl.classList.remove('hidden');
        draftRendered = true;
      } else if (sim.phase !== 'draft' && draftRendered) {
        draftEl.classList.add('hidden');
        draftRendered = false;
      }
      callEarlyBtn.classList.toggle('hidden', sim.phase !== 'growth' || sim.outcome !== 'playing');
    } else {
      callEarlyBtn.classList.add('hidden');
    }
    if (renderer instanceof IsoRenderer) renderer.live = started;
    // What moves is drawn between the last tick and the next (src/render/tickBlend.ts); the sim keeps its positions.
    blend.draw(sim, acc / DT, () => renderer.draw(sim, dtReal));
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  // AI-play pathway: everything a scripted player (or Claude) needs without
  // clicking pixels. step(n) advances synchronously (no rAF throttle).
  const api = {
    sim,
    /** The board's renderer itself, for beats that look inside what it draws (tools/shot-board-art.mjs). */
    renderer,
    /** The HUD, for beats that open a limb's panel without clicking its pixels (tools/shot-codex.mjs). */
    hud,
    /** Your units' selection (src/ui/command.ts), for beats that check what a click or a box selected. */
    selectedUnits(): number[] { return [...(command?.selected ?? [])]; },
    /** The drafted district in hand (src/ui/districtPlace.ts): pick(i), hoverSlot(s), turn(n), place(), cancel(), state(). */
    placer: () => placer,
    /**
     * Ends when the pictures that the board needs now are in (scripted play: wait for this before a screenshot).
     * A limb's or a unit's atlas is loaded on its first need (src/render/lazyArt.ts), and `step` does not wait for it.
     */
    async artReady(): Promise<void> {
      if (!boardArt) return;
      const needs = artNeeds(sim);
      await Promise.all([boardArt.limbs.wantAll(needs.limbs), boardArt.units.wantAll(needs.units), boardArt.coreEvo?.want(needs.coreStage, false)]);
    },
    /** The limbs and units whose pictures were asked for so far (the proof that not all of them are loaded). */
    artAsked: () => ({ limbs: boardArt?.limbs.askedFor ?? [], units: boardArt?.units.askedFor ?? [] }),
    /**
     * The pictures held on the graphics card only (src/render/gpuOnly.ts), the core's stages held now, and with
     * `check`, the pixels of a few of them on the graphics card against their files (tools/measure/ram.mjs).
     */
    async artHeld(check = 0) {
      return {
        ...gpuOnlyCount(),
        core: boardArt?.coreEvo?.held() ?? null,
        freed: renderer instanceof IsoRenderer ? renderer.artFreedNow() : null,
        checked: check && renderer instanceof IsoRenderer ? await checkHeld(renderer.app.renderer, check) : [],
      };
    },
    /** Close the between-waves organ screen (scripted play). */
    surface(): void {
      if (under.open) under.hide();
    },
    step(n: number): void {
      started = true;
      menuEl.classList.add('hidden');
      if (under.open) under.hide();
      for (let i = 0; i < n && sim.outcome === 'playing'; i++) {
        if (auto) auto.act(sim, DT);
        else if (sim.phase === 'draft') break; // manual play: draft waits for a choice
        sim.tick();
      }
      handleEvents(sim.takeEvents());
      hud.update(sim);
      renderer.draw(sim, 0.016);
    },
    play(cmd: Parameters<Sim['issue']>[0]): { ok: boolean; err?: string } {
      const r = sim.issue(cmd);
      hud.update(sim);
      renderer.draw(sim, 0.016);
      return r;
    },
    summary() {
      return {
        time: sim.time, outcome: sim.outcome, phase: sim.phase, wave: sim.waveNumber,
        tier: sim.tier, directive: sim.directive, progress: sim.directiveProgress(),
        meat: sim.meat, biomass: sim.biomass, coreHp: sim.coreHp,
        towers: sim.towers.map((t) => ({ id: t.id, family: t.family, cell: t.cell, pips: t.pips.length, hp: t.hp })),
        organs: sim.organs.map((o) => ({ id: o.id, organ: o.organ, cell: o.cell, level: o.level })),
        enemies: sim.enemies.length,
        hand: sim.hand.map((c) => c.family),
        interest: sim.interest, threat: sim.threat,
        draft: sim.pendingDraft?.map((o) => ({ id: o.pattern.id, slot: o.slot, feature: o.feature })) ?? null,
        entrances: sim.entrances,
        districts: sim.map.slots.filter(Boolean).length,
        gates: sim.gates.length,
      };
    },
    camera() {
      return renderer.camera();
    },
    /** Draft `n` districts at once, taking offer `pick` each time (tools/shot-cities.mjs: a grown city to look at). */
    /** Real draft offers for the board as it stands, on their own dice (tools/shot-expansion.mjs: a shelter on a card). */
    draftOffersFor(seed: number) {
      return draftOffers(sim.map, new Rng(seed), 3);
    },
    growCity(n: number, pick = 0): number {
      for (let i = 0; i < n; i++) {
        const offers = draftOffers(sim.map, new Rng(SEED * 31 + i), 3);
        if (!offers.length) break;
        sim.phase = 'draft';
        sim.pendingDraft = offers;
        const index = (pick + i) % offers.length;
        sim.issue({ kind: 'choose-plate', index, ...(sim.defaultPlacement(index) ?? {}) });
      }
      renderer.draw(sim, 0.016);
      return sim.map.slots.filter(Boolean).length;
    },
    /** World coords -> canvas-pixel coords (for scripted clicking/sampling). */
    worldToScreen(x: number, y: number) {
      return renderer.worldToScreen(x, y);
    },
    /** The cell a click at these client coordinates would reach. */
    cellAtClient(clientX: number, clientY: number): number {
      const w = renderer.toWorld(clientX, clientY);
      return sim.cellAt(w.x, w.y);
    },
    /** The way the limb being placed faces now (right-click turns it), or null with nothing held. */
    previewFacing(): RootDir | null {
      return renderer.preview?.kind === 'tower' ? renderer.preview.facing ?? null : null;
    },
    /** 'iso' (the baked art) or 'top' (the old shapes). */
    view(): 'iso' | 'top' {
      return renderer instanceof IsoRenderer ? 'iso' : 'top';
    },
    /** How many quarter turns the view has turned (0 on the old board), and turning it. */
    turn(): number {
      return renderer instanceof IsoRenderer ? renderer.turn() : 0;
    },
    turnBy(quarters: number): void {
      if (renderer instanceof IsoRenderer) renderer.turnBy(quarters);
    },
    /** The tile set the board is drawn with ('' on the old board, or when the manifest names none). */
    biome(): string {
      return renderer instanceof IsoRenderer ? renderer.biome() : '';
    },
    /** Enemy domes drawn now (standing) and shards in the air (empty on the old board). */
    domes() {
      return renderer instanceof IsoRenderer ? renderer.domesNow() : { standing: 0, shards: 0 };
    },
    /** The fallen units still drawn (empty on the old board). */
    dying() {
      return renderer instanceof IsoRenderer ? renderer.dyingNow() : [];
    },
    /** The effects on screen now (src/render/fx.ts), for the beats: shots, shells, bursts, streaks, bombs. */
    fx() {
      return renderer instanceof IsoRenderer ? renderer.fxNow() : { ready: false };
    },
    /** The hive's blows shown (src/render/hitFx.ts): counts and how strongly the core and limbs flinch now; `hold` freezes them (screenshots). */
    hits(hold?: boolean) {
      if (!(renderer instanceof IsoRenderer)) return null;
      if (hold !== undefined) renderer.hitsHeld = hold;
      return renderer.hitsNow();
    },
    /** The families of the limbs playing their firing or acting clip now. */
    limbsActing(): string[] {
      return renderer instanceof IsoRenderer ? renderer.limbsActing() : [];
    },
    /** Limbs gone from the board that are playing their end (withering, carried off). */
    limbFalls() {
      return renderer instanceof IsoRenderer ? renderer.limbFalls() : [];
    },
    /** How many donor parts are drawn on limbs now. */
    graftsDrawn(): number {
      return renderer instanceof IsoRenderer ? renderer.graftsDrawn() : 0;
    },
    /** The core's stage as drawn (src/render/coreStage.ts): stage, the one it grows into, how far (s). */
    coreStage() {
      return renderer instanceof IsoRenderer ? renderer.coreStageNow() : null;
    },
    /** The Maws' tongues out now, and which carry a body (src/render/mawTongue.ts). */
    tongues() {
      return renderer instanceof IsoRenderer ? renderer.tonguesNow() : [];
    },
    /** Every limb's upgrade look, earned and drawn (content/upgradeLooks.ts): for the screenshots. */
    limbLooks() {
      return renderer instanceof IsoRenderer ? renderer.limbLooks() : [];
    },
    /** What of the baked art the board could not load (empty when all of it is there). */
    artMissing(): string[] {
      return renderer instanceof IsoRenderer ? renderer.missing() : [];
    },
    buildableCells(limit = 40): number[] {
      const out: number[] = [];
      for (let c = 0; c < sim.map.cells.length && out.length < limit; c++) {
        if (sim.canBuildTower(c)) out.push(c);
      }
      return out;
    },
  };
  (window as unknown as { broodfall: typeof api }).broodfall = api;
}

/** Keep the board's canvas the size of the stage it sits in (its CSS pixels), now and whenever the window changes. */
function fitBoardToStage(stage: HTMLElement): void {
  // ?canvas=1360x1000: the old fixed canvas, for tools/art/landing.mjs, which pictures the board the landing films end on.
  const fixed = (params.get('canvas') ?? '').match(/^(\d{3,4})x(\d{3,4})$/);
  if (fixed) {
    renderer.app.renderer.resize(Number(fixed[1]), Number(fixed[2]));
    renderer.app.canvas.style.cssText += ';width:auto;height:auto;max-width:100%;max-height:100%;';
    return;
  }
  const fit = (): void => {
    const w = Math.round(stage.clientWidth), h = Math.round(stage.clientHeight);
    if (w < 64 || h < 64) return; // hidden or not laid out yet: keep the size it has
    const r = renderer.app.renderer;
    if (r.width !== w || r.height !== h) r.resize(w, h);
  };
  fit();
  new ResizeObserver(fit).observe(stage);
}

/** No WebGL canvas can be had in this browser (the board cannot be drawn without one). */
function webglMissing(): boolean {
  try {
    const c = document.createElement('canvas');
    return !(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {
    return true;
  }
}

boot().catch((e: unknown) => {
  loading.hide();
  showFailure({ kind: 'crash', detail: String((e as Error)?.stack ?? e) });
});
