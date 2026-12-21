/**
 * The isometric board, drawn with the baked art (public/art/, made by tools/art/).
 *
 * The city is BUILT here from pieces, because limbs stand on it: every block is a flat
 * roof at an exact height, with walls below it. Units, limbs and blocks are sorted by how
 * far back they stand, so a block hides what is behind it; a faint copy of every unit is
 * drawn on top of everything, so a column behind a tall block can still be followed.
 *
 * Anything without art is drawn as its old shape, so the game plays the same with any part
 * of the art missing.
 */
import { Application, Container, Graphics, Matrix, Rectangle, Sprite, Texture, UPDATE_PRIORITY, type TextureSource } from 'pixi.js';
import { CellType, PLATE } from '../sim/citymap';
import { Sim, enemySpec, towerSpec, towerStats } from '../sim/sim';
import { footprintOf } from '../sim/footprint';
import type { Broodling, Broodmother, Caste, CreepSource, Enemy, EnemyKind, RootDir, SimEvent, Tower, TowerFamily, UnitOrder } from '../sim/types';
import { HitMarks, heavyHit, hitRing, hitStrength, type HitMark } from './hitFx';
import { BoardArtSet, loadArt, type Clip, type LimbArt, type LimbSide, type LoadedUnit, type UnitArt } from './art';
import { artNeeds } from './lazyArt';
import { alphaAt, settleGpuOnly, watchContextLoss } from './gpuOnly';
import { BOSS_SCALE, choose, newFx, observe, playFor, skinOf, type UnitFx } from './unitAnim';
import {
  FACING_STEP, boardCell, creepRunsOn, depth, facingOf, headingOf, isoGeo, limbView, openSides, pick, project, unproject,
  viewCell, viewOf, viewSize, wallIndex,
  type Facing, type Heading, type IsoGeo, type Pt, type Turn,
} from './iso';
import { LOT_GUTTER, buildingsOf, lotShade, pickLandmark, pickVariant, planGuests, variantName } from './biome';
import { SEEDLING_FLIGHT } from '../../content/underground';
import { BALANCE } from '../../content/data';
import { ROYAL } from '../../content/royal';
import { CASTE_COLORS, CROWN_GOLD, ENEMY_SIZE, FAMILY_COLORS, Renderer, crownCovers, mouthCellsOf, nextReachRing, type DistrictGhost, type PlacementPreview } from './render';
import { FxLayer, type FxView } from './fx';
import { CorpseFx, mainCaste, type BodyView } from './corpseFx';
import { LimbFates } from './limbFx';
import { MAW_FIRE_SECONDS, MawTongues, mawFireShare, type TongueView } from './mawTongue';
import { Flamethrowers, type Thrower } from './flamethrower';
import { Domes, type DomeView } from './domes';
import { mawMouthFrame } from './mawMouth';
import { CreepLife, GateArt, PlinthRise, PodArt, Skyline } from './boardArt';
import { coreStageOf } from './coreStage';
import { RELEASE, releaseFrame, releaseTime } from './releases';
import { IdleClock, breath, idleFrames, phaseOf } from './idleClock';
import { CALM } from '../meta/settings';
import { UNIT_MUZZLES } from './unitMuzzles';
import { lookOf } from '../../content/upgradeLooks';
import { backEdgesFor, type BackEdges } from './backEdge';
import { coatAlpha, wallCoat } from './streetCreep';

/** The old marks were drawn for a 26 px cell; on this board they are drawn this much bigger. */
const K = 1.9;
/** Real time a unit's or a limb's atlas stays loaded after the board stops drawing it and nothing needs it soon. */
const FREE_AFTER_MS = 30_000;
/** `?free=0`: no atlas is freed, as before (tools/measure/ram.mjs compares the two). */
const KEEP_ART = typeof location !== 'undefined' && new URLSearchParams(location.search).get('free') === '0';
/** A Broodmother's radius on the board (px at a 26 px cell): a big body, about a royal's size. */
const MOTHER_R = 12;
/** A Spore Mule is drawn a little bigger than a warrior (it carries a node). */
const MULE_R = 6.5;
/** The Infestor and the Harrier (Oct 2 2026), as drawn. */
const INFESTOR_R = 15; // Oct 2 2026: ~0.85 of a street cell across its body (a Broodmother is 0.67), well under a 2x2 shelter
const HARRIER_R = 5.5;
/** Art pixels of body width for each world pixel of a unit's radius. */
const UNIT_PX = 3.6;
/**
 * What a roof limb stands on (its skirt of roots), as a share of the width of the ground it
 * takes. The same number as FILL in tools/art/lib/foot.mjs (measured without the root tips, Sep 29): the solid skirt lies inside the
 * cell and the thin tips of its roots reach a little over the edge.
 */
const LIMB_FILL = 0.64;
/** How much of its ground a limb of several cells drawn over its ground plate fills (art.plate; plateOnBoard). */
const PLATE_FILL = 0.92;
/** A limb of two cells: how many cells across it is drawn, and how far behind the middle of its ground it stands. */
/** Which way the seedling pod flies in its picture (tools/art/templates/core.mjs POD): toward the lower left. */
const POD_HEADING = Math.atan2(0.45, -1);
const LONG_SIZE = 1.35;
/**
 * How wide a wall's band of muscle is drawn, in half-tiles: across a lane two cells wide, and
 * across a lane one cell wide. The whole wall (band and spines) is 1.86 times its band (measured on
 * limbs/spine.webp): 2.4 and 1.5 half-tiles, as wide as its lane on the screen.
 * It was 2.88 and 1.6: a wall reached over the blocks on both sides of its street.
 */
const WALL_ONE = 0.8;
const LONG_BACK = 0.25;
/** What the landing site stands on, as a share of the width of the square it fell on. */
const CORE_FILL = 0.92;
/**
 * Collins, Sep 30 2026: "the towers are too big when contrasted with the center node (make them
 * a bit smaller, it a bit bigger)". Every limb standing on a roof is drawn this share of what
 * LIMB_FILL gives it (a big one the same share of its 2x2), scaled about its marked foot; the
 * core this much bigger than its collar's HEART_CELLS, capped so it stays in its square.
 * Chosen by looking at three pairs (notes/screens/2026-09-30/scale-*). `?limbScale=&coreScale=`
 * override them, to compare.
 */
const SCALE_Q = new URLSearchParams(globalThis.location?.search ?? '');
const LIMB_SCALE = Number(SCALE_Q.get('limbScale')) || 0.84;
const CORE_SCALE = Number(SCALE_Q.get('coreScale')) || 1.22;
/** ?muzzles=off: shots leave from the old fixed height over the limb's ground (for before-and-after pictures: tools/shot-muzzles.mjs). */
const MUZZLES = SCALE_Q.get('muzzles') !== 'off';
/**
 * ?looks=off: every limb in its own look, whatever it carries (for before-and-after pictures).
 * UPGRADE LOOKS (content/upgradeLooks.ts, DESIGN.md "Upgrade looks"): a limb is drawn in the look its
 * evolutions and pips have earned, and GROWS into a new one with a flash (LOOK_GROW seconds).
 */
const LOOKS = SCALE_Q.get('looks') !== 'off';
const LOOK_GROW = 0.75;
/** How high fliers fly, in levels. */
const FLY_UP = 2.4;
/** How strongly a unit shows through what stands in front of it. */
const GHOST_ALPHA = 0.26;
/** How long after its last blow an enemy still counts as eating the core (its ring stays up). */
export const CORE_EATER_S = 2;
/** How far down the core's picture frame the top of the heart is (its bar sits on it). */
const CORE_BODY_TOP = 0.12;
/** The first tile set's numbers: what the board is drawn with when the manifest names no tile set. */
const ROOF_TINT = [0xb9a783, 0xd0bd96, 0xe6d3aa];
const ROOF_PROPS: Record<string, string[]> = {
  plain: ['aircon', 'dish', 'solar', 'tank', 'dome-paper', 'aircon', 'solar'],
  science: ['dish', 'mast', 'solar', 'dish', 'aircon', 'mast'],
  meat: ['tank', 'tank', 'aircon', 'solar', 'dome-paper'],
  highground: ['dome-gold', 'spire', 'dome-paper', 'dome-gold', 'spire'],
};
const STREET_PROPS = ['lamp', 'signal', 'sign', 'car'];
/** What the skin is multiplied by on the street and at one, two and three levels: the higher it lies, the lighter. */
const SKIN_LIGHT = [0xffffff, 0xb4b4b4, 0xdcdcdc, 0xffffff];

/** Two colours multiplied, as a tint is. */
/** Two colours blended, t of the way from a to b. */
function lerpColor(a: number, b: number, t: number): number {
  const ch = (n: number, k: number) => (n >> k) & 255;
  const m = (k: number) => Math.round(ch(a, k) + (ch(b, k) - ch(a, k)) * t) << k;
  return m(16) | m(8) | m(0);
}

function mix(a: number, b: number): number {
  const ch = (n: number, k: number) => (n >> k) & 255;
  const m = (k: number) => Math.round((ch(a, k) * ch(b, k)) / 255) << k;
  return m(16) | m(8) | m(0);
}

/** Blend two colours: t of the way from a to b. */
function lerpColour(a: number, b: number, t: number): number {
  const ch = (n: number, k: number) => (n >> k) & 255;
  const m = (k: number) => Math.round(ch(a, k) + (ch(b, k) - ch(a, k)) * t) << k;
  return m(16) | m(8) | m(0);
}

interface UnitView {
  sprite: Sprite; ghost: Sprite; art: UnitArt;
  heading: Heading; want: Heading; wantFor: number;
  last: Pt; phase: number; attackT: number; seen: number;
  /** A soft dark pool under a unit on the ground: it stands ON the street. */
  shade: Sprite;
  /** The sim's unit itself: it keeps its hp after the sim drops it, so one gone with none left died (in the same tick it was struck), and falls where it stood. */
  ent: Enemy;
  /** Its pictures (all atlas pages), and what the board remembers of it to see what happened to it (src/render/unitAnim.ts). */
  unit: LoadedUnit; fx: UnitFx;
  /** Its size on the board without a clip's own bigger window: what its fall is drawn at. */
  scale0: number;
  /** Which of its clips is drawn now, and from which view (for where its gun is: src/render/unitMuzzles.ts). */
  gun?: { clip: 'braced' | 'deployed' | 'attack' | 'walk'; view: 'S' | 'SW' | 'W' | 'NW' | 'N' };
}
/**
 * A unit that died: its fall plays once where it stood, then it is the sim's CORPSE (src/sim/types.ts Corpse):
 * it lies there until the creep digests it (it sinks, darkens and dissolves: src/render/corpseFx.ts draws the
 * veins, the bubbles and the pulse to the core), or until it is folded into its cell's heap. A body the sim has
 * no corpse for (none should remain) only fades.
 */
interface Dying {
  sprite: Sprite; shade: Sprite; art: UnitArt; clip: Clip | null; t: number; unit: LoadedUnit; scale: number;
  unitId: number; kind: EnemyKind; corpseId?: number; lost?: boolean;
  /** Where it lies (world px), how high it fell from (a flier's fall ends on the ground in its clip), and its facing. */
  x: number; y: number; up: number; air: boolean; mirror: boolean;
  /** The ground under it (a body does not move; worked out once). */
  gh?: number;
  /** How far the dissolve has got (0..1, eased toward the sim's), seconds since its corpse left the sim. */
  prog: number; out?: number;
  /** A heap's other bodies, drawn around it. */
  extras: Sprite[];
}
/** A broodling or a puppet queen: walks and bites like a unit, for the hive. */
interface AllyView {
  sprite: Sprite; shade: Sprite; unit: LoadedUnit; heading: Heading; last: Pt; phase: number;
  /** Its bite's cooldown last frame (a jump up is a bite), seconds since it bit, its hp last frame, seconds since it was struck. */
  cd: number; biteT: number; hp: number; hitT: number; seen: number;
}
/** How long the fallen lie still before they fade, and how long the fade takes, seconds. */
const LIE_STILL = 1.4;
const FADE = 0.6;
interface LimbView {
  sprite: Sprite; shade: Sprite;
  /** The idle's next frame, laid over `sprite` by how far between the two the idle clock is (src/render/idleClock.ts). */
  over: Sprite; art: LimbArt; family: string;
  cooldown: number; fireT: number; fireDur: number; seen: number;
  /** The frame of its firing clip drawn now (-1: not firing): where the Maw's mouth is open (src/render/mawMouth.ts). */
  fireFrame?: number;
  /** The way it faces in the WORLD: when the camera turns, another side of it is seen. */
  facing: Facing;
  /** The sim's limb, and whether it is seen from behind: kept for its end when the sim drops it. */
  ent: Tower; back: boolean;
  atlas: import('./art').Atlas;
  /** The upgrade look drawn (null: its own), how far into growing into it (s; -1: not growing), and the flash laid over it as it grows. */
  look: string | null; growT: number; flash: Sprite;
  /** A Spine Wall of two or more cells: its chain of wall segments, one per cell (chainWall). */
  parts?: Sprite[];
}
interface ShotView { up0: number; ttl0: number; seen: number }
/** A townsperson fleeing the crash (src/sim/civilians.ts): its picture (or its drawn figure), where it is shown (eased between sim ticks). */
interface CivView { sprite: Sprite; shade: Sprite; fig: Graphics | null; shown: Pt; heading: Heading; phase: number; seen: number }

const OPPOSITE: Record<Facing, Facing> = { N: 'S', S: 'N', E: 'W', W: 'E' };

export class IsoRenderer extends Renderer {
  private geo!: IsoGeo;
  private floors = new Container();
  private creepFloor = new Container();
  private flat = new Container();
  /** What lies ON the ground as a painting from straight above (the landing site's crater and roots). */
  private decalBox = new Container();
  private coreGround: Sprite | null = null;
  /** Which building every cell belongs to: the roofs of one height that touch, in one district. */
  private buildings: Int32Array = new Int32Array(0);
  private groundBox = new Container();
  private groundG = new Graphics();
  /** The shade a wall throws on the street at its foot: what makes a street read as a channel. */
  private shadeBox = new Container();
  private shadeG = new Graphics();
  /** How many quarter turns the camera has turned (Q and E). */
  private turned: Turn = 0;
  /** The world point to keep in the middle of the screen through a turn. */
  private keep: Pt | null = null;
  /** The square the landing site fell on: its middle, and how many cells across it is. */
  private square: { x: number; y: number; across: number } | null = null;
  private coreShade: Sprite | null = null;
  private sorted = new Container();
  private ghosts = new Container();
  private aimBox = new Container();
  private aimG = new Graphics();
  private marksBox = new Container();
  private marksG = new Graphics();

  private mapRef: unknown = null;
  private mapSig = '';
  private blockSprites: Sprite[] = [];
  /** The back edges of the roofs that drop away behind (src/render/backEdge.ts), baked once. */
  private backEdges: BackEdges | null = null;
  private props = new Map<number, Sprite>();
  /** The landmark of each district (placeLandmarks), by every cell of the lot it stands on. */
  private landmarkAt = new Map<number, { sprite: Sprite | null; cells: number[]; z: number }>();
  /**
   * Which landmark each district has, once chosen (pickLandmark), for as long as this board is drawn. The choice
   * looks at the district's entrance gate, and a gate closes when a district is built against it: without this the
   * landmark of the district would change at that moment.
   */
  private landmarkOf = new Map<number, string>();
  private creepState = new Uint16Array(0);
  private creepSprites = new Map<number, Sprite[]>();
  /** The street creep's coat on walls looking down onto a creeped street (src/render/streetCreep.ts), by cell; and how strongly it shows now. */
  private washes = new Map<number, Graphics[]>();
  /** Street creep in its own colour (streetCreep.ts). Off only for tools/shot-legibility.mjs's "before" shots: the old thin red film. */
  streetCreep = true;
  private washA = 0;
  private units = new Map<number, UnitView>();
  private dying: Dying[] = [];
  /** The broodlings and puppet queens drawn with their pictures, by the sim's id. */
  private allyViews = new Map<number, AllyView>();
  /** Your selected walking units (src/ui/command.ts sets it): ringed on the ground, their orders drawn. */
  selectedUnits = new Set<number>();
  /** The Brood Pits and Dens whose rally points are shown (a panel open, or their warriors selected). */
  rallyFor = new Set<number>();
  /** Nets thrown lately (from 'net-cast' events): drawn as a closing ring of strands. */
  nets: Array<{ at: { x: number; y: number }; r: number; t: number }> = [];
  /** The hive's blows being shown (src/render/hitFx.ts): the core and the limbs flinch, flash and splat. */
  private hitMarks = new HitMarks();
  /**
   * THE CORE'S EATERS (playtest, Nov 26 2026: two Responders ate the core for a minute, each 8 px tall under its
   * picture, just past a Lasher's reach, and nothing on the board said where): each enemy that struck the core, and
   * when (sim time). One that struck in the last CORE_EATER_S seconds stands in a red ring (syncUnits, eaterRing).
   */
  private coreEaters = new Map<number, number>();
  /** When a splat last burst on the core / on each limb (real seconds): a swarm does not paint it solid. */
  private coreSplatAt = -1e9;
  private limbSplatAt = new Map<number, number>();
  /** The core as drawn last frame: its width on the screen (board pixels) and the light laid over it when struck. */
  private coreWidth = 0;
  private coreFlash: Sprite | null = null;
  /** For the beats (tools/shot-hits.mjs): every blow shown, and the splats burst. */
  hitLog = { core: 0, limb: 0, splats: 0 };
  /** For the beats' screenshots: the flinches stand still at the moment they are (a screenshot takes longer than one). */
  hitsHeld = false;
  /** For the beats: the blows shown so far, and how strongly the core and each limb flinch now. */
  hitsNow(): { core: number; limb: number; splats: number; coreNow: number; limbsNow: Array<{ id: number; f: number }> } {
    return { ...this.hitLog, coreNow: this.hitMarks.coreNow(), limbsNow: [...this.hitMarks.limbs.keys()].map((id) => ({ id, f: this.hitMarks.limbNow(id) })) };
  }
  /** The townsfolk fleeing the crash, by the crowd's id (src/sim/civilians.ts; stepped by the base class). */
  private civViews = new Map<number, CivView>();
  private limbs = new Map<number, LimbView>();
  private nodes = new Map<number, Sprite>();
  private shots = new Map<number, ShotView>();
  private core: Sprite | null = null;
  /** The core idle's next frame, cross-faded over `core` (src/render/idleClock.ts). */
  private coreOver: Sprite | null = null;
  /** A soft dark pool: what stands on the ground darkens it where it stands. */
  private shadeTex: Texture | null = null;
  private frameNo = 0;
  /** A deployment is on: the board asks ahead for the pictures it needs soon. Off behind the main menu and in the ship. */
  live = true;
  private lastSimTime = 0;
  private simClock = 0;
  /** The idles' clock (src/render/idleClock.ts): real time, frozen by a pause, at most 1.5x at speed. */
  private idles = new IdleClock();
  private idleClock = 0;

  /** The player's own zoom and pan, on top of the framing of the claimed districts. */
  private zoom = 1;
  private pan: Pt = { x: 0, y: 0 };
  /** The scale that frames the claimed districts, and the middle of them on the board. */
  private fit = 1;
  private mid: Pt = { x: 0, y: 0 };
  /** The size of what is framed (projected pixels at scale 1), so the framing at another canvas size can be told. */
  private framed = { w: 0, h: 0 };

  /** What flies, bursts and hangs in the air (src/render/fx.ts). */
  private fx: FxLayer;
  /** What goes with the dead as the creep digests them (src/render/corpseFx.ts). */
  private corpseFx = new CorpseFx();
  /** The caste of each body's meat, remembered past the frame its corpse leaves the sim (for its pulse). */
  private bodyCaste = new Map<number, Caste | null>();
  /** Milliseconds a frame spends on the dead (smoothed). */
  private bodyMs = 0;
  /** What a limb does besides idling: acting, dying, being carried off, the parts it grafted (src/render/limbFx.ts). */
  private fates: LimbFates;
  /** The Maw's tongue, and the bodies it reels in (src/render/mawTongue.ts). */
  private tongues: MawTongues;
  /** The Flametroopers' fire (src/render/flamethrower.ts): from the nozzle tip, frame by frame. */
  private flames: Flamethrowers;
  /** Enemy domes (src/render/domes.ts): a bubble over each Aegis Deacon and Lens Bearer and what it covers. */
  private domes = new Domes();
  /** The troopers drawn this frame, for the fire. */
  private throwers: Thrower[] = [];
  /** The Maws that struck this frame (a body eaten beside the one aimed at is reeled in by the same Maw). */
  private mawStruck: Tower[] = [];
  /** The idle clock when the tongues last moved, and how far it moved this frame (smooth, frozen by a pause). */
  private tongueClock = 0;
  private smoothDt = 0;

  /** The board alive (src/render/boardArt.ts): the skin's pulse and tendrils, the pods, the gates, the unclaimed city, plinths rising. */
  private life: CreepLife;
  private podArt: PodArt;
  private gateArt: GateArt;
  private skyline: Skyline;
  private rise = new PlinthRise();
  /** What of a rising cell is drawn lower while it rises, and where it rests. */
  private riseSprites = new Map<number, Array<{ s: Sprite; y: number }>>();
  private creepRest = new WeakMap<Sprite, number>();

  constructor(private art: BoardArtSet) {
    super();
    this.fx = new FxLayer(art);
    this.fx.statusIn(this.sorted);
    this.fates = new LimbFates(art);
    this.tongues = new MawTongues(art, this.sorted);
    this.flames = new Flamethrowers(this.sorted);
    this.life = new CreepLife(art);
    this.podArt = new PodArt(art);
    this.gateArt = new GateArt(art);
    this.skyline = new Skyline(art);
  }

  async init(mount: HTMLElement, _worldW: number, _worldH: number): Promise<void> {
    this.app = new Application();
    await this.app.init({ width: 1360, height: 1000, background: 0x0a0806, antialias: true });
    mount.appendChild(this.app.canvas);
    // After each frame is drawn: the pictures the graphics card now holds let go of their copy in the page (gpuOnly.ts).
    this.app.ticker.add(() => settleGpuOnly(this.app.renderer), undefined, UPDATE_PRIORITY.UTILITY);
    watchContextLoss(this.app.canvas);
    this.app.stage.addChild(this.world);
    this.sorted.sortableChildren = true;
    this.flat.sortableChildren = true;
    this.evolvedRing = false;
    this.shadeBox.addChild(this.shadeG);
    this.groundBox.addChild(this.groundG);
    this.aimBox.addChild(this.aimG);
    this.marksBox.addChild(this.marksG);
    this.marksBox.scale.set(K);
    this.world.addChild(this.floors, this.skyline.under, this.skyline.smoke, this.creepFloor, this.decalBox, this.flat, this.shadeBox, this.groundBox, this.fx.ground, this.corpseFx.ground, this.sorted, this.ghosts, this.fx.air, this.fx.glow, this.flames.air, this.flames.glow, this.corpseFx.glow, this.domes.layer, this.aimBox, this.marksBox);
    // Render groups (Dec 7 2026, for fewer hitches; the picture is the same). PixiJS builds its list of what to draw again
    // for the whole render group each time a sprite in it is added, taken away, hidden or moved in depth. Units do this
    // every frame. With one group, each frame walked all 5,700 sprites of the board (the skyline alone is 2,500).
    // So each big layer is its own group: a unit that walks rebuilds only `sorted`. The camera moves `world`, a group
    // too, so a pan moves the whole board on the graphics card and no sprite position is worked out again.
    // Measured in a siege (headless, 640x360): 16.5 ms of draw a frame before, 4.5 ms after.
    for (const c of [this.world, this.floors, this.skyline.under, this.creepFloor, this.sorted]) c.isRenderGroup = true;
    // With the effects drawn as pictures, the base class leaves out its clouds, caltrops and pip dots.
    this.fxArt = this.fx.ready();
    this.pipDots = !this.art.fx.has('parts');
    this.ready = true;
  }

  // ------------------------------------------------------------ geometry

  private setGeo(sim: Sim): void {
    const t = this.art.terrain!;
    this.geo = isoGeo(t.tile, t.level, sim.cfg.cellPx, this.turned, sim.cfg.gridW, sim.cfg.gridH);
    const g = this.geo;
    // World coordinates laid on the ground, as the turned camera sees it: what the old
    // drawing code draws is drawn flat on the street.
    const o = project(g, 0, 0);
    const x = project(g, 1, 0);
    const y = project(g, 0, 1);
    const ground = new Matrix(x.x - o.x, x.y - o.y, y.x - o.x, y.y - o.y, o.x, o.y);
    this.groundBox.setFromMatrix(ground);
    this.aimBox.setFromMatrix(ground);
    this.decalBox.setFromMatrix(ground);
    // The view's own cells laid on the ground: a cell is one unit each way.
    this.shadeBox.setFromMatrix(new Matrix(g.a, g.b, -g.a, g.b, 0, 0));
  }

  /** How many quarter turns the camera has turned. */
  turn(): number {
    return this.turned;
  }

  /**
   * Turn the camera by quarter turns (E: one way, Q: the other). What is in the middle of
   * the screen stays there; everything standing on the board is drawn again from its new side.
   */
  turnBy(quarters: number): void {
    const sim = this.simRef;
    if (!sim || !this.ready) return;
    const mid = { x: (this.app.renderer.width / 2 - this.camX) / this.camScale, y: (this.app.renderer.height / 2 - this.camY) / this.camScale };
    this.keep = unproject(this.geo, mid.x, mid.y);
    this.turned = ((((this.turned + Math.round(quarters)) % 4) + 4) % 4) as Turn;
    this.setGeo(sim);
    this.fates.endFalls();
    this.mapSig = '';
    this.camInit = false;
  }

  /**
   * The street a swamp lies in, across its narrower way: how many cells wide it is there (up to `most`), and how far
   * (in cells, x and y) the middle of that width is from the swamp's own cell. Its picture is drawn on that middle and
   * no wider: drawn on its own cell as wide as the ground it slows, at the side of a street it ran under the blocks
   * there and looked like a hole under them (a playtester, Dec 5 2026: "the digestive swamp just doesn't look great").
   */
  private streetAcross(sim: Sim, cell: number, most: number): { cells: number; dx: number; dy: number } {
    const w = sim.cfg.gridW;
    const h = this.heightOf(sim, cell);
    const street = (x: number, y: number) => {
      if (x < 0 || y < 0 || x >= w || y >= sim.cfg.gridH) return false;
      const c = y * w + x;
      return (sim.map.cells[c] === CellType.Road || sim.map.cells[c] === CellType.Plaza) && this.heightOf(sim, c) === h;
    };
    const x0 = cell % w, y0 = Math.floor(cell / w);
    const run = (dx: number, dy: number) => {
      let lo = 0, hi = 0;
      while (hi - lo + 1 < most && street(x0 + dx * (hi + 1), y0 + dy * (hi + 1))) hi++;
      while (hi - lo + 1 < most && street(x0 + dx * (lo - 1), y0 + dy * (lo - 1))) lo--;
      return { n: hi - lo + 1, mid: (lo + hi) / 2 };
    };
    const ax = run(1, 0);
    const ay = run(0, 1);
    if (ax.n >= most && ay.n >= most) return { cells: most, dx: 0, dy: 0 };
    return ax.n <= ay.n ? { cells: ax.n, dx: ax.mid, dy: 0 } : { cells: ay.n, dx: 0, dy: ay.mid };
  }

  private heightOf(sim: Sim, cell: number): number {
    return sim.map.cells[cell] === CellType.Block ? (sim.map.heights[cell] || 1) : 0;
  }

  /** Every standing or broken dome as the screen sees it (domes.ts reads these, never the sim). */
  private domeViews(sim: Sim): DomeView[] {
    const g = this.geo;
    const out: DomeView[] = [];
    for (const b of sim.domeBearers) {
      const spec = enemySpec(b.kind);
      if (!spec.dome || b.burrowed) continue;
      const h = this.heightAt(sim, b.pos.x, b.pos.y);
      const foot = project(g, b.pos.x, b.pos.y, h);
      const R = spec.dome.radius;
      const ring: { x: number; y: number }[] = [];
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        ring.push(project(g, b.pos.x + Math.cos(a) * R, b.pos.y + Math.sin(a) * R, h));
      }
      let half = 1;
      for (const q of ring) half = Math.max(half, Math.abs(q.x - foot.x));
      out.push({
        id: b.id, foot, ring, rise: half * 0.5,
        frac: (b.domeMax ?? 0) > 0 ? Math.max(0, (b.domeHp ?? 0) / (b.domeMax ?? 1)) : 0,
        hitAge: b.domeHitAt !== undefined ? sim.time - b.domeHitAt : Infinity,
        caste: spec.caste === 'science' ? 'science' : 'war',
      });
    }
    return out;
  }

  /** For checks (tools/shot-domes.mjs): domes drawn standing and shards in the air. */
  domesNow(): { standing: number; shards: number } {
    return this.domes.drawnNow();
  }

  private heightAt(sim: Sim, wx: number, wy: number): number {
    const c = sim.cfg.cellPx;
    if (wx < 0 || wy < 0 || wx >= sim.cfg.gridW * c || wy >= sim.cfg.gridH * c) return 0;
    return this.heightOf(sim, sim.cellAt(wx, wy));
  }

  /** A world point on the screen, standing on whatever is under it. */
  private onGround(sim: Sim, wx: number, wy: number): Pt {
    return project(this.geo, wx, wy, this.heightAt(sim, wx, wy));
  }

  private simRef: Sim | null = null;

  protected updateCamera(sim: Sim, dtReal: number): void {
    const g = this.geo;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    // A drafted district being placed: the slots it can go (any way round) are framed with the city.
    const gh = this.districtGhost;
    // ...and the unclaimed slots beside the city, where the player will look for a place.
    const framed = gh ? new Set([...gh.fits, ...gh.fitsTurned]) : null;
    if (framed) {
      const sxN = sim.map.slotsX;
      sim.map.slots.forEach((s, i) => {
        if (s) return;
        const x = i % sxN;
        const y = Math.floor(i / sxN);
        const held = (xx: number, yy: number) => xx >= 0 && yy >= 0 && xx < sxN && yy < sim.map.slotsY && !!sim.map.slots[yy * sxN + xx];
        if (held(x - 1, y) || held(x + 1, y) || held(x, y - 1) || held(x, y + 1)) framed.add(i);
      });
    }
    for (let slot = 0; slot < sim.map.slots.length; slot++) {
      if (!sim.map.slots[slot] && !framed?.has(slot)) continue;
      const x0 = (slot % sim.map.slotsX) * PLATE * g.cell;
      const y0 = Math.floor(slot / sim.map.slotsX) * PLATE * g.cell;
      const side = PLATE * g.cell;
      for (const [x, y] of [[x0, y0], [x0 + side, y0], [x0, y0 + side], [x0 + side, y0 + side]]) {
        const p = project(g, x, y);
        minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
      }
    }
    // Room above for the tallest blocks and what stands on them, and a margin all round.
    minY -= 3 * g.level + 2 * g.a;
    const m = 1.5 * g.a;
    minX -= m; maxX += m; minY -= m; maxY += m;
    const vw = this.app.renderer.width;
    const vh = this.app.renderer.height;
    this.framed = { w: maxX - minX, h: maxY - minY };
    this.fit = this.fitAt(vw, vh);
    this.mid = { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
    if (this.keep) {
      // After a turn: the place that was in the middle of the screen is in the middle of it still.
      const p = project(g, this.keep.x, this.keep.y);
      this.pan = { x: p.x - this.mid.x, y: p.y - this.mid.y };
      this.keep = null;
    }
    // The middle of the view stays over the framed city. With edge scroll on by default (Dec 2 2026), a pointer left at
    // the window's edge slid the board away for good; this holds every way to pan (edge, drag, keys).
    const lx = this.framed.w / 2;
    const ly = this.framed.h / 2;
    if (Math.abs(this.pan.x) > lx || Math.abs(this.pan.y) > ly) {
      this.pan = { x: Math.max(-lx, Math.min(lx, this.pan.x)), y: Math.max(-ly, Math.min(ly, this.pan.y)) };
    }
    const scale = this.fit * this.zoom;
    const tx = vw / 2 - (this.mid.x + this.pan.x) * scale;
    const ty = vh / 2 - (this.mid.y + this.pan.y) * scale;
    if (!this.camInit) {
      this.camScale = scale; this.camX = tx; this.camY = ty; this.camInit = true;
    } else {
      const k = Math.min(1, dtReal * 3.5);
      this.camScale += (scale - this.camScale) * k;
      this.camX += (tx - this.camX) * k;
      this.camY += (ty - this.camY) * k;
    }
    this.world.scale.set(this.camScale);
    this.world.position.set(this.camX, this.camY);
  }

  /**
   * The scale the board would be framed at (zoom 1) on a canvas of this size. The landing films were pictured on the
   * old fixed 1360x1000 canvas: their last frame is laid on the live board by this (src/meta/landing.ts filmBoxOnBoard).
   */
  fitAt(vw: number, vh: number): number {
    if (!(this.framed.w > 0 && this.framed.h > 0)) return 1;
    return Math.min(vw / this.framed.w, vh / this.framed.h, 1.1);
  }

  /** Board pixels on the canvas per world pixel, as drawn now. */
  scaleNow(): number {
    return this.camScale;
  }

  /** Zoom in or out, keeping the point under the pointer where it is. */
  zoomAt(clientX: number, clientY: number, factor: number): void {
    const rect = this.app.canvas.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * this.app.renderer.width;
    const py = ((clientY - rect.top) / rect.height) * this.app.renderer.height;
    const at = { x: (px - this.camX) / this.camScale, y: (py - this.camY) / this.camScale };
    this.zoom = Math.max(0.6, Math.min(6, this.zoom * factor));
    const scale = this.fit * this.zoom;
    this.pan = {
      x: (this.app.renderer.width / 2 - px) / scale + at.x - this.mid.x,
      y: (this.app.renderer.height / 2 - py) / scale + at.y - this.mid.y,
    };
    this.camInit = false;
  }

  /** Slide the view by a distance in canvas pixels. */
  panBy(dx: number, dy: number): void {
    const scale = this.fit * this.zoom;
    this.pan = { x: this.pan.x - dx / scale, y: this.pan.y - dy / scale };
    this.camInit = false;
  }

  /** Back to the framing of the claimed districts. */
  resetView(): void {
    this.zoom = 1;
    this.pan = { x: 0, y: 0 };
  }

  /** The effects on screen now, for the beats. */
  fxNow(): Record<string, number | boolean> {
    const b = this.corpseFx.counts();
    return { ready: this.fx.ready(), parts: this.art.fx.has('parts'), ...this.fx.counts(), bodies: this.dying.length, digested: b.digested, pulses: b.pulses, bodyMs: this.bodyMs };
  }

  /** The families of the limbs playing their firing or acting clip now. */
  limbsActing(): string[] {
    return [...this.limbs.values()].filter((v) => v.fireT >= 0).map((v) => v.family);
  }

  /** The limbs playing their end. */
  limbFalls(): Array<{ kind: string; t: number; alpha: number; clip: boolean }> {
    return this.fates.fallsNow();
  }

  /** How many donor parts are drawn on limbs now. */
  graftsDrawn(): number {
    return this.fates.graftCount();
  }

  /** The Maws' tongues out now (src/render/mawTongue.ts): for the screenshots. */
  tonguesNow(): ReturnType<MawTongues['now']> {
    return this.tongues.now();
  }

  /** Every limb's upgrade look: earned (content/upgradeLooks.ts), drawn, and whether it is growing into it now. */
  limbLooks(): Array<{ id: number; family: string; earned: string | null; drawn: string | null; growing: boolean; back: boolean }> {
    return [...this.limbs.entries()].map(([id, v]) => ({ id, family: v.family, earned: lookOf(v.ent).key, drawn: v.look, growing: v.growT >= 0, back: v.back }));
  }

  /**
   * The art a limb is drawn with: the variant of the look it has earned (its superstructure, or when that
   * is not drawn, the stronger of its two classes), else its own.
   */
  private limbArtOf(t: Tower): { art: LimbArt; atlas: import('./art').Atlas; look: string | null } | undefined {
    const base = this.art.limbs.get(t.family);
    if (!base) { this.plain.limbs++; return undefined; }
    if (LOOKS) {
      const l = lookOf(t);
      for (const key of [l.key, l.top]) {
        const f = key ? this.art.limbVariant(`${t.family}@${key}`) : undefined;
        if (f) return { ...f, look: key };
      }
    }
    return { ...base, look: null };
  }

  /** What of the baked art could not be loaded. */
  missing(): string[] {
    return this.art.failed.slice();
  }

  /** The tile set the city is drawn with. */
  biome(): string {
    return this.art.biome?.id ?? '';
  }

  /** The fallen still on screen: where each lies, how far into its fall, how opaque. */
  dyingNow(): Array<{ x: number; y: number; t: number; alpha: number; visible: boolean; frame: boolean; corpse: number | null; prog: number; heap: number }> {
    return this.dying.map((d) => ({ x: d.sprite.x, y: d.sprite.y, t: d.t, alpha: d.sprite.alpha, visible: d.sprite.visible, frame: !!d.clip, corpse: d.corpseId ?? null, prog: d.prog, heap: d.extras.length }));
  }

  /** Client (CSS) coordinates to the board's own pixels (before the camera). */
  private toBoard(clientX: number, clientY: number): Pt {
    const rect = this.app.canvas.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * this.app.renderer.width;
    const py = ((clientY - rect.top) / rect.height) * this.app.renderer.height;
    return { x: (px - this.camX) / this.camScale, y: (py - this.camY) / this.camScale };
  }

  /** The world point under the pointer. `ground`: a limb's body does not take the point, only the ground or roof the
   *  view ray meets. A limb, an organ or a node in hand is placed with it, so a tall limb in front does not hide the
   *  cell behind it (a playtester, Dec 7 2026: "one cannot normally plant a limb behind another limb"). */
  toWorld(clientX: number, clientY: number, ground = false): { x: number; y: number } {
    const sim = this.simRef;
    const s = this.toBoard(clientX, clientY);
    if (!sim) return unproject(this.geo, s.x, s.y);
    const hit = pick(this.geo, s.x, s.y, (x, y) => this.heightAt(sim, x, y), 5);
    // A pool lying in a street (a flat limb) is clicked where it lies, even where the wall of a tall block
    // behind it comes down over its back half: a wall is not something the player means to click.
    if (!hit.top) {
      const g0 = unproject(this.geo, s.x, s.y, 0);
      const pool = sim.towers.find((t) => this.limbs.get(t.id)?.art.flat && sim.cellsOf(t).includes(sim.cellAt(g0.x, g0.y)));
      if (pool) return { x: g0.x, y: g0.y };
    }
    const under = sim.cellAt(hit.x, hit.y);
    // A limb is taller than its cell: a click on its body is a click on the limb. What is clicked is what is
    // DRAWN there, front-most: a limb's body is drawn over its own block and over everything behind it, and
    // under any block standing in front of it (the z order of syncMap and syncLimbs). So the limb whose body
    // is under the point and is drawn in front of the block the view ray met wins; a block in front of a limb
    // hides it (Sep 30 2026 fix pass: the ray alone gave a roof or a limb behind the limb that was clicked).
    let best: Tower | null = null;
    let bestZ = -Infinity;
    for (const t of ground ? [] : sim.towers) {
      const v = this.limbs.get(t.id);
      if (!v || v.art.flat || !v.sprite.visible) continue;
      // Where it is drawn now: its foot as placed (a long limb set back, a plinth rising).
      const p = v.sprite.position;
      // Its body rises from the middle of what it stands on: as wide as that, and most of a frame high.
      const w = (2 * this.geo.a * LIMB_FILL * LIMB_SCALE * this.sizeOf(sim, t)) / Math.SQRT2;
      const h = v.art.frame * Math.abs(v.sprite.scale.y) * 0.7;
      if (Math.abs(s.x - p.x) < w * 0.5 && s.y < p.y + w * 0.2 && s.y > p.y - h && v.sprite.zIndex > bestZ) {
        best = t;
        bestZ = v.sprite.zIndex;
      }
    }
    const vc = viewCell(this.geo, under % sim.cfg.gridW, Math.floor(under / sim.cfg.gridW));
    const hitZ = (vc.x + vc.y + 1) * 100;
    // The core is drawn too, and grows to a citadel several cells tall: a click on its picture is a click on the core,
    // not on a limb or a roof behind it (a playtester, Dec 2 2026: the grown core hid his limbs, and a click on it
    // picked, or ate, a limb he could not see). Only what is drawn in front of the core still takes the click.
    if (this.core && this.core.zIndex > Math.max(bestZ, hitZ) && this.coreDrawnAt(s.x, s.y)) {
      const sq = this.square ?? { x: sim.core.x, y: sim.core.y };
      return { x: sq.x, y: sq.y };
    }
    if (best && bestZ > hitZ) return { x: best.pos.x, y: best.pos.y };
    return { x: hit.x, y: hit.y };
  }

  /** A one-pixel canvas: the core's own picture is read there, one pixel at a time (coreDrawnAt). */
  private pickPixel: CanvasRenderingContext2D | null = null;

  /**
   * Whether the core's picture is solid at this board point: its own pixels, not the empty corners of its frame. Read
   * from the atlas one pixel at a time. Where the atlas cannot be read, the frame's middle half above its foot counts.
   */
  private coreDrawnAt(bx: number, by: number): boolean {
    const c = this.core;
    if (!c || !c.visible) return false;
    const f = c.texture.frame;
    const lx = (bx - c.position.x) / c.scale.x + c.anchor.x * f.width;
    const ly = (by - c.position.y) / c.scale.y + c.anchor.y * f.height;
    if (lx < 0 || ly < 0 || lx >= f.width || ly >= f.height) return false;
    const box = Math.abs(lx / f.width - 0.5) < 0.25 && ly < c.anchor.y * f.height;
    // Its copy in the page is closed (src/render/gpuOnly.ts): the map of its alpha that was kept.
    const kept = alphaAt(c.texture.source, f.x + lx, f.y + ly);
    if (kept !== undefined) return kept > 96;
    const src = c.texture.source.resource as CanvasImageSource | undefined;
    if (!src) return box;
    try {
      if (!this.pickPixel) {
        const cv = document.createElement('canvas');
        cv.width = 1;
        cv.height = 1;
        this.pickPixel = cv.getContext('2d', { willReadFrequently: true });
      }
      const g = this.pickPixel;
      if (!g) return box;
      g.clearRect(0, 0, 1, 1);
      g.drawImage(src, f.x + Math.floor(lx), f.y + Math.floor(ly), 1, 1, 0, 0, 1, 1);
      return g.getImageData(0, 0, 1, 1).data[3] > 96;
    } catch {
      return box;
    }
  }

  /** Has the first frame laid out the board (setGeo)? Before it, nothing on the board has a place on the screen. */
  get geoReady(): boolean {
    return this.geo !== undefined;
  }

  worldToScreen(x: number, y: number): { x: number; y: number; vw: number; vh: number } {
    const p = this.simRef ? this.onGround(this.simRef, x, y) : project(this.geo, x, y);
    return {
      x: p.x * this.camScale + this.camX, y: p.y * this.camScale + this.camY,
      vw: this.app.renderer.width, vh: this.app.renderer.height,
    };
  }

  // ------------------------------------------------------------ the frame

  draw(sim: Sim, dtReal: number): void {
    if (!this.ready || !this.art.terrain) return;
    if (this.mapRef !== sim.map) this.reset(sim);
    this.simRef = sim;
    this.pulse += dtReal * 3;
    this.frameNo += 1;
    // The pictures of the hand's limbs and of the next wave's units are asked for ahead of their need (src/render/lazyArt.ts).
    if (this.live && this.frameNo % 15 === 1) {
      const needs = artNeeds(sim);
      void this.art.limbs.wantAll(needs.limbs);
      void this.art.units.wantAll(needs.units);
    }
    // Every 2 s of real time (not a count of frames: a slow PC draws few): the atlas of a unit or a limb that nothing
    // draws any more, and nothing needs soon, is freed.
    if (this.live && performance.now() - this.freeCheckedAt >= 2000) { this.freeCheckedAt = performance.now(); this.freeUnusedArt(sim); }
    // Everything that moves follows the sim's clock: a paused game stands still.
    const dt = Math.max(0, Math.min(1, sim.time - this.lastSimTime));
    this.lastSimTime = sim.time;
    this.simClock += dt;
    this.idles.step(dt, dtReal);
    this.idleClock = this.idles.t;
    // The Maw's tongue and mouth run on this smooth clock: the sim ticks ten times a second, a lick lasts one.
    this.smoothDt = this.idleClock - this.tongueClock;
    this.tongueClock = this.idleClock;
    this.fx.begin(dt);
    if (!this.hitsHeld) this.hitMarks.step(dtReal);

    this.updateCamera(sim, dtReal);
    this.syncMap(sim);
    this.updateWash();
    this.syncCreep(sim);
    this.life.update(dtReal);
    this.skyline.update(dtReal);
    this.riseStep(dtReal);
    this.nodeDt = dtReal;
    this.groundG.clear();
    this.aimG.clear();
    this.marksG.clear();
    this.drawGates(this.groundG, sim);
    this.drawGroundFx(this.groundG, sim);
    this.syncCore(sim, dtReal);
    this.syncNodes(sim);
    this.syncLimbs(sim, dt, dtReal);
    this.drawHitRings();
    this.throwers = [];
    this.syncUnits(sim, dt);
    // The Flametroopers' fire, from the nozzles just placed; flames on your units in a stream.
    this.flames.update(dtReal, this.throwers, sim.flameBurnt.map((b) => {
      const q = project(this.geo, b.x, b.y, this.heightAt(sim, b.x, b.y));
      return { x: q.x, y: q.y - 6, r: 7 };
    }));
    // Enemy domes over the bodies they cover (src/render/domes.ts).
    this.domes.update(dtReal, this.domeViews(sim));
    this.drawCommand(sim, dtReal);
    this.drawTownsfolk(sim, dtReal);
    this.tongues.update(this.smoothDt, this.tongueView(sim));
    this.drawShots(this.marksG, sim);
    if (this.fx.ready()) this.fx.draw(sim, this.fxView(sim), dt);
    this.fx.end();
    this.drawAim(this.aimG, sim);
    this.syncPlaceGhost(sim);
  }

  /**
   * THE HIVE STRUCK (a 'core-hit' or 'limb-hit' from the sim, handed over by main.ts): the struck thing flinches
   * away from the blow and is lit red for a moment (drawn in syncCore / syncLimbs), and a splat bursts on its side
   * facing the attacker; a shell or a bomber's blast bursts as a blast. Reduce flashes: no light, no glowing blast.
   */
  /**
   * The top middle of the core's picture and its width, in the canvas's pixels (for the bar over it: src/ui/coreBar.ts).
   * The picture's frame is taller than the heart in it: its top is taken at the heart's, BODY_TOP of the frame down.
   */
  coreTop(): { x: number; y: number; w: number } | null {
    if (!this.core || !this.core.visible || !this.core.texture) return null;
    const b = this.core.getBounds();
    if (!b.width) return null;
    return { x: b.x + b.width / 2, y: b.y + b.height * CORE_BODY_TOP, w: b.width };
  }

  /** The enemies that struck the core in the last CORE_EATER_S seconds and are still on the board. */
  coreEatersNow(sim: Sim): Enemy[] {
    return sim.enemies.filter((e) => { const at = this.coreEaters.get(e.id); return at !== undefined && sim.time - at <= CORE_EATER_S; });
  }

  hit(sim: Sim, e: Extract<SimEvent, { kind: 'core-hit' } | { kind: 'limb-hit' }>): void {
    if (!this.geo) return;
    const core = e.kind === 'core-hit';
    if (core && e.enemyId !== undefined) this.coreEaters.set(e.enemyId, sim.time);
    const at = core ? (this.square ?? sim.core) : e.at;
    let dx = e.from.x - at.x;
    let dy = e.from.y - at.y;
    const n = Math.hypot(dx, dy);
    if (n < 1e-3) { dx = 0; dy = 1; } else { dx /= n; dy /= n; }
    const shielded = !core && e.shielded;
    const k = hitStrength(e) * (shielded ? 0.7 : 1);
    const g = this.geo;
    const heavy = heavyHit(e);
    // Where it lands on the screen: on the core's rim toward the blow, half way up the rock; on a limb's body.
    let q: Pt;
    let ring: number;
    if (core) {
      const rim = sim.cfg.cellPx * 1.05;
      const p = project(g, at.x + dx * rim, at.y + dy * rim, this.heightAt(sim, at.x, at.y));
      const w = this.coreWidth || g.a * 3;
      q = { x: p.x, y: p.y - w * 0.28 };
      ring = w * (heavy ? 0.36 : 0.26);
    } else {
      const off = sim.cfg.cellPx * 0.35;
      const p = project(g, at.x + dx * off, at.y + dy * off, this.heightAt(sim, at.x, at.y));
      q = { x: p.x, y: p.y - g.a * 0.45 };
      ring = g.a * (heavy ? 0.62 : 0.46);
    }
    const mark: HitMark = { t: 0, dx, dy, k, shielded, p: q, ring };
    if (core) { this.hitMarks.hitCore(mark); this.hitLog.core++; } else { this.hitMarks.hitLimb(e.towerId, mark); this.hitLog.limb++; }
    if (!this.fx.ready()) return;
    const now = performance.now() / 1000;
    if (core) {
      if (now - this.coreSplatAt < (heavy ? 0.05 : 0.11)) return;
      this.coreSplatAt = now;
      const w = this.coreWidth || g.a * 3;
      if (heavy && !CALM.flashes) this.fx.burst('blast', q, w * 0.42 * k, 0.42, 0.6);
      this.fx.burst('flesh-splat', q, w * 0.4 * k, 0.5, 0.55);
    } else {
      if (now - (this.limbSplatAt.get(e.towerId) ?? -1e9) < 0.2) return;
      this.limbSplatAt.set(e.towerId, now);
      if (this.limbSplatAt.size > 256) this.limbSplatAt.clear();
      if (shielded) this.fx.burst('mist-cloud', q, g.a * 0.7, 0.35, 0.7); // the shield took it: a pale puff, no blood
      else {
        if (heavy && !CALM.flashes) this.fx.burst('blast', q, g.a * 0.8 * k, 0.4, 0.6);
        this.fx.burst('flesh-splat', q, g.a * 0.7 * k, 0.45, 0.55);
      }
    }
    this.hitLog.splats++;
  }

  /** The rings of impact where the hive's blows landed (pale bone; a shield's knock pale blue), over the board. */
  private drawHitRings(): void {
    const draw = (m: HitMark | null | undefined) => {
      if (!m?.p || !m.ring) return;
      const { r, a } = hitRing(m.t, m.k, CALM.motion);
      if (a <= 0.01) return;
      const alpha = a * (CALM.flashes ? 0.55 : 1);
      const rad = (m.ring * r) / K;
      const color = m.shielded ? 0xa8dcff : 0xffe2c4;
      // Flattened like the ground it is seen across; a dark edge under the pale one so it reads on red flesh and on stone.
      this.marksG.ellipse(m.p.x / K, m.p.y / K, rad, rad * 0.62).stroke({ width: 4.2, color: 0x1a0606, alpha: alpha * 0.55 });
      this.marksG.ellipse(m.p.x / K, m.p.y / K, rad, rad * 0.62).stroke({ width: 2.2, color, alpha });
    };
    draw(this.hitMarks.core);
    for (const m of this.hitMarks.limbs.values()) draw(m);
  }

  /** The way a world direction points on the screen (unit vector), from a world point. */
  private screenDir(at: Pt, dx: number, dy: number): Pt {
    const a = project(this.geo, at.x, at.y);
    const b = project(this.geo, at.x + dx * 10, at.y + dy * 10);
    const n = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: (b.x - a.x) / n, y: (b.y - a.y) / n };
  }

  /** The core struck: shoved away from the blow, squashed, lit red (src/render/hitFx.ts). */
  private coreFlinch(sim: Sim, sq: Pt): void {
    const core = this.core;
    if (!core) return;
    const f = this.hitMarks.coreNow();
    const m = this.hitMarks.core;
    if (!this.coreFlash) {
      this.coreFlash = new Sprite(core.texture);
      this.coreFlash.blendMode = 'add';
      this.coreFlash.visible = false;
      this.sorted.addChild(this.coreFlash);
    }
    const flash = this.coreFlash;
    core.tint = 0xffffff;
    if (this.coreOver) this.coreOver.tint = 0xffffff;
    if (!m || f <= 0.01) { flash.visible = false; return; }
    if (!CALM.motion) {
      const d = this.screenDir(sq, m.dx, m.dy);
      const push = Math.min(1.6, f) * this.geo.a * 0.07;
      core.position.set(core.position.x - d.x * push, core.position.y - d.y * push * 0.6);
      const sx = 1 + 0.045 * Math.min(1.4, f);
      const sy = 1 - 0.06 * Math.min(1.4, f);
      core.scale.set(core.scale.x * sx, core.scale.y * sy);
      if (this.coreOver?.visible) { this.coreOver.position.copyFrom(core.position); this.coreOver.scale.copyFrom(core.scale); }
    }
    if (CALM.flashes) {
      // No light: a soft warm tint while the blow is fresh.
      const tint = f > 0.25 ? 0xffc8bc : 0xffffff;
      core.tint = tint;
      if (this.coreOver) this.coreOver.tint = tint;
      flash.visible = false;
      return;
    }
    flash.visible = true;
    flash.texture = core.texture;
    flash.anchor.copyFrom(core.anchor);
    flash.scale.copyFrom(core.scale);
    flash.position.copyFrom(core.position);
    flash.zIndex = core.zIndex + 0.2;
    flash.tint = 0xff4a30;
    flash.alpha = Math.min(0.85, 0.7 * f);
  }

  /** Where things are on the screen, for the effects (board pixels, before the camera). */
  private fxView(sim: Sim): FxView {
    const g = this.geo;
    return {
      at: (wx, wy, up) => { const p = project(g, wx, wy); return { x: p.x, y: p.y - up }; },
      muzzle: (wx, wy) => this.muzzle(sim, wx, wy),
      ...(MUZZLES ? { mouth: (from: Pt, o?: { family?: string; dir?: Pt; k?: number }) => this.mouthOf(sim, from, o), gun: (from: Pt) => this.gunOf(sim, from), release: (from: Pt) => this.letGoOf(sim, from) } : {}),
      floor: (wx, wy) => this.heightAt(sim, wx, wy) * g.level,
      scale: (g.a * Math.SQRT2) / g.cell,
    };
  }

  private reset(sim: Sim): void {
    this.mapRef = sim.map;
    this.mapSig = '';
    this.setGeo(sim);
    this.tongues.reset();
    for (const c of [this.floors, this.creepFloor, this.flat, this.sorted, this.ghosts]) c.removeChildren().forEach((x) => x.destroy());
    this.blockSprites = [];
    this.props.clear();
    this.landmarkAt.clear();
    this.landmarkOf.clear();
    this.creepSprites.clear();
    this.washes.clear();
    this.creepState = new Uint16Array(sim.map.cells.length);
    this.units.clear();
    this.allyViews.clear();
    this.civViews.clear();
    for (const d of this.dying) { d.sprite.destroy(); d.shade.destroy(); }
    this.dying = [];
    this.limbs.clear();
    this.fx.reset();
    this.corpseFx.reset();
    this.bodyCaste.clear();
    this.fates.reset();
    this.nodes.clear();
    this.life.reset(sim.map.cells.length);
    this.podArt.reset();
    this.gateArt.reset();
    this.rise.reset(sim.map.cells.length);
    this.riseSprites.clear();
    this.nodesSeen = false;
    this.shots.clear();
    this.core = null;
    this.coreOver = null;
    this.coreShade = null;
    this.coreShown = 0;
    this.coreInto = 0;
    this.decalBox.removeChildren().forEach((x) => x.destroy());
    this.coreGround = null;
    this.square = this.squareOf(sim);
    this.camInit = false;
    this.lastSimTime = sim.time;
  }

  /**
   * The open square the landing site fell on: the square of open ground round the core's
   * cell. The core is drawn in the MIDDLE of it and as wide as it, so that it lies on the
   * square and not over the roofs round it.
   */
  private squareOf(sim: Sim): { x: number; y: number; across: number } {
    const W = sim.cfg.gridW;
    const H = sim.cfg.gridH;
    const open = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && sim.map.cells[y * W + x] === CellType.Plaza;
    const cx = sim.map.coreCell % W;
    const cy = Math.floor(sim.map.coreCell / W);
    let x0 = cx, x1 = cx, y0 = cy, y1 = cy;
    if (open(cx, cy)) {
      while (open(x0 - 1, cy)) x0--;
      while (open(x1 + 1, cy)) x1++;
      while (open(cx, y0 - 1)) y0--;
      while (open(cx, y1 + 1)) y1++;
    }
    const c = sim.cfg.cellPx;
    return { x: ((x0 + x1 + 1) / 2) * c, y: ((y0 + y1 + 1) / 2) * c, across: Math.max(2, Math.min(x1 - x0 + 1, y1 - y0 + 1)) };
  }

  // ------------------------------------------------------------ the city

  /** The top-left corner of the tile of a cell OF THE VIEW on the screen, `up` levels above the ground. */
  private tileAt(vx: number, vy: number, up = 0): Pt {
    const g = this.geo;
    return { x: (vx - vy) * g.a - g.a, y: (vx + vy) * g.b - up * g.level };
  }

  /** The same, of a cell of the board. */
  private tileOf(sim: Sim, cell: number, up = 0): Pt {
    const v = viewCell(this.geo, cell % sim.cfg.gridW, Math.floor(cell / sim.cfg.gridW));
    return this.tileAt(v.x, v.y, up);
  }

  /**
   * How many cells across a limb is drawn. A big limb is drawn as big as its ground. A LONG
   * limb (two cells, one behind the other) is a mound with a long thing lying forward from
   * it: it is drawn a third bigger, standing a quarter of a cell behind the middle of its
   * ground, so that the mound fills its back cell and what lies forward lies over its front one.
   */
  private sizeOf(sim: Sim, t: Tower): number {
    return limbSizeFor(t.family, sim.cellsOf(t).length, t.facing);
  }

  /**
   * A limb drawn over its GROUND PLATE (tools/art/templates/limb-shaped.mjs): where the middle of its plate goes, and
   * how wide its plate is drawn. The plate was its cells seen as the board sees them, so its middle is the middle of
   * the box round the picture of its cells (not their average: a T's or an L's is off to one side), and its width is
   * the width of that box in tiles. A limb of one cell fills its cell as every limb does; a bigger one fills most of
   * its cells (PLATE_FILL), so its arms reach into them.
   */
  plateOnBoard(sim: Sim, cells: number[], h: number): { x: number; y: number; width: number } {
    const g = this.geo;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const c of cells) {
      const m = sim.cellCenter(c);
      const p = project(g, m.x, m.y, h);
      x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
    }
    const across = (x1 - x0) / (2 * g.a) + 1;
    const fill = cells.length > 1 ? PLATE_FILL * LIMB_SCALE : LIMB_FILL * LIMB_SCALE;
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, width: 2 * g.a * across * fill };
  }

  /**
   * Where a limb's PICTURE stands: the middle of all the cells it stands on. (Its reach and effects come
   * from its hub, t.pos; for a T or an L that is a corner of its ground, not the middle of its picture.)
   */
  private artPos(sim: Sim, t: Tower): { x: number; y: number } {
    // A swamp is drawn on the middle of its street (streetAcross); 4 cells covers any swamp's picture.
    if (towerSpec(t.family).swamp) {
      const at = this.streetAcross(sim, t.cell, 4);
      return { x: t.pos.x + at.dx * this.geo.cell, y: t.pos.y + at.dy * this.geo.cell };
    }
    if (!towerSpec(t.family).shape) return t.pos;
    const cells = sim.cellsOf(t);
    let x = 0;
    let y = 0;
    for (const c of cells) { const p = sim.cellCenter(c); x += p.x / cells.length; y += p.y / cells.length; }
    return { x, y };
  }

  private add(layer: Container, tex: Texture | null, x: number, y: number, z = 0): Sprite | null {
    if (!tex) return null;
    const s = new Sprite(tex);
    s.position.set(x, y);
    s.zIndex = z;
    layer.addChild(s);
    return s;
  }

  /**
   * Streets, squares, smoke over the unclaimed city, and the blocks. Built again when a
   * district is claimed and when the camera turns. It is built cell by cell OF THE VIEW: the
   * two faces of a block that are seen are the ones toward the camera, whichever those are.
   */
  private syncMap(sim: Sim): void {
    // A shelter raised carves its apron into the district (Sim.raiseShelter): the board is built again. So does a burrow
    // (Sim.digBurrow): without it the dug wall stayed drawn, and enemies and creep walked inside it (a playtester, Dec 2
    // 2026: "artifacting ... when doing wall burrow").
    const sig = `${this.turned}:${sim.plinthsPlaced}:${sim.map.slots.map((s) => (s ? '1' : '0')).join('')}:${sim.shelters.length}:${sim.burrows}`;
    if (sig === this.mapSig) return;
    this.mapSig = sig;
    // A plinth just placed: that cell rises out of its block (src/render/boardArt.ts).
    this.rise.note(sim.map.plinths);
    this.riseSprites.clear();
    this.floors.removeChildren().forEach((x) => x.destroy());
    for (const s of this.blockSprites) s.destroy();
    this.blockSprites = [];
    for (const s of this.props.values()) s.destroy();
    this.props.clear();
    // The landmarks too (Bruno's playtest, Nov 26 2026, mission 2): planLandmarks forgets the old ones and placeLandmarks
    // makes new ones, so each turn of the camera (and each district, plinth or shelter) left a copy at the old place.
    const old = new Set<Sprite>();
    for (const e of this.landmarkAt.values()) if (e.sprite) old.add(e.sprite);
    for (const s of old) s.destroy();
    const g = this.geo;
    const W = sim.cfg.gridW;
    const size = viewSize(g);
    const span = this.art.terrain!.wallSpan;
    const hV = (vx: number, vy: number) => this.heightV(sim, vx, vy);
    this.buildings = buildingsOf(sim.map.cells, sim.map.heights, sim.map.w, sim.map.h, CellType.Block, PLATE);
    this.planLandmarks(sim);
    for (let vy = 0; vy < size.h; vy++) for (let vx = 0; vx < size.w; vx++) {
      const b = boardCell(g, vx, vy);
      const cell = b.y * W + b.x;
      const type = sim.map.cells[cell];
      const p = this.tileAt(vx, vy);
      const ij = `${vx % 4}${vy % 4}`;
      const slot = Math.floor(b.y / PLATE) * sim.map.slotsX + Math.floor(b.x / PLATE);
      // Every district is drawn with one tile set: the board's own, or one of its guests.
      const set = this.setOfSlot(sim, slot);
      if (type !== CellType.Block) {
        const name = type === CellType.Void ? 'smoke' : type === CellType.Plaza ? 'plaza' : 'street';
        const floor = type === CellType.Void ? name : variantName(name, pickVariant(this.art.variantsOf(set, name), slot * 31 + 7));
        this.add(this.floors, this.art.sprite('floors', `${floor}-${ij}`, set) ?? this.art.sprite('floors', `${name}-${ij}`, set), p.x, p.y);
        if (type !== CellType.Void) this.addStreetProp(sim, cell, vx, vy, type === CellType.Plaza, hV(vx, vy - 1) > 0, hV(vx - 1, vy) > 0, set);
        continue;
      }
      const h = hV(vx, vy);
      const z = (vx + vy + 1) * 100;
      const mark = this.blockSprites.length;
      const kind = sim.map.slots[slot]?.feature ?? 'plain';
      // Every BUILDING (the roofs of one height that touch, in one district) has one facade and one roof of its set's.
      const building = this.buildings[cell];
      const wall = variantName(kind, pickVariant(this.art.variantsOf(set, `wall-${kind}`), building * 17 + 3));
      const roofName = variantName('roof', pickVariant(this.art.variantsOf(set, 'roof'), building * 29 + 11));
      // How many of its levels, from the top, the body has raised on plinths: those are the body's own making.
      const raised = sim.map.plinths[cell];
      const face = (side: 'south' | 'east', l: number): Texture | null => {
        const i = wallIndex(side, vx, vy, span);
        if (l >= h - raised) return this.art.sprite('creep', `wall-plinth-${side}-${l % 3}-${i}`);
        return this.art.sprite('walls', `wall-${wall}-${side}-${l}-${i}`, set) ?? this.art.sprite('walls', `wall-${kind}-${side}-${l}-${i}`, set);
      };
      // The face on the left of the screen (toward +view y) and the one on the right (toward +view x).
      for (let l = hV(vx, vy + 1); l < h; l++) {
        const s = this.add(this.sorted, face('south', l), p.x, p.y + g.b - (l + 1) * g.level, z);
        if (s) this.blockSprites.push(s);
      }
      for (let l = hV(vx + 1, vy); l < h; l++) {
        const s = this.add(this.sorted, face('east', l), p.x + g.a, p.y + g.b - (l + 1) * g.level, z);
        if (s) this.blockSprites.push(s);
      }
      const roof = this.add(this.sorted, this.art.sprite('floors', `${roofName}-${ij}`, set) ?? this.art.sprite('floors', `roof-${ij}`, set), p.x, p.y - h * g.level, z + 1);
      if (roof) {
        // Higher roofs catch more light: height reads at a glance.
        const tints = this.art.biomeArt(set)?.roofTint ?? ROOF_TINT;
        roof.tint = lotShade(tints[Math.min(h, tints.length) - 1] ?? 0xffffff, building);
        this.blockSprites.push(roof);
      }
      // The gutter between two lots of one height: a faint line of the same shade (src/render/biome.ts lotOf).
      const other = (dvx: number, dvy: number) => {
        if (hV(vx + dvx, vy + dvy) !== h) return false;
        const n = boardCell(g, vx + dvx, vy + dvy);
        return n.x >= 0 && n.y >= 0 && n.x < W && n.y < sim.map.h && this.buildings[n.y * W + n.x] !== building;
      };
      if (other(0, -1)) { const e = this.add(this.sorted, this.art.sprite('creep', 'edge-shade-north'), p.x, p.y - h * g.level, z + 4); if (e) { e.alpha = LOT_GUTTER; this.blockSprites.push(e); } }
      if (other(-1, 0)) { const e = this.add(this.sorted, this.art.sprite('creep', 'edge-shade-west'), p.x, p.y - h * g.level, z + 4); if (e) { e.alpha = LOT_GUTTER; this.blockSprites.push(e); } }
      // A roof at the foot of a taller block lies in its shade (over the skin too: the skin is drawn at z + 2).
      if (hV(vx, vy - 1) > h) { const e = this.add(this.sorted, this.art.sprite('creep', 'edge-shade-north'), p.x, p.y - h * g.level, z + 4); if (e) this.blockSprites.push(e); }
      if (hV(vx - 1, vy) > h) { const e = this.add(this.sorted, this.art.sprite('creep', 'edge-shade-west'), p.x, p.y - h * g.level, z + 4); if (e) this.blockSprites.push(e); }
      // A roof whose ground falls away behind it: its back edge darkened, as its front edges are lit (src/render/backEdge.ts).
      this.backEdges ??= backEdgesFor(this.app.renderer);
      for (const [side, behind] of [['north', hV(vx, vy - 1)], ['west', hV(vx - 1, vy)]] as const) {
        if (behind >= h) continue;
        const e = this.add(this.sorted, this.backEdges.texture(g.a, g.b, side, h - behind >= 2), p.x, p.y - h * g.level, z + 4);
        if (e) this.blockSprites.push(e);
      }
      this.cellZ.set(cell, z);
      const lm = this.landmarkAt.get(cell);
      if (lm) lm.z = Math.max(lm.z, z);
      // A shelter's lot carries the shelter and nothing else (syncShelters).
      else if (!sim.shelterAt(cell)) this.addProp(sim, b.x, b.y, h, kind, z, set);
      if (this.rise.drop(cell) > 0) {
        // What rises: its top level, its roof and what is on it (what lies below the top level stays).
        const top = p.y + g.b - h * g.level + 0.5;
        const mine = this.blockSprites.slice(mark).filter((x) => x.y <= top);
        const prop = this.props.get(cell);
        if (prop) mine.push(prop);
        this.riseSprites.set(cell, mine.map((x) => ({ s: x, y: x.y })));
      }
    }
    this.placeLandmarks(sim);
    this.drawShade(sim);
    // The unclaimed city under smoke (src/render/boardArt.ts), built again with the map.
    this.skyline.build(g, sim, (c) => this.setOfSlot(sim, Math.floor(Math.floor(c / W) / PLATE) * sim.map.slotsX + Math.floor((c % W) / PLATE)), span);
    // Everything standing on the map is placed again over the new ground.
    this.creepState.fill(0);
    for (const list of this.creepSprites.values()) for (const s of list) s.destroy();
    this.creepSprites.clear();
    for (const list of this.washes.values()) for (const w of list) w.destroy();
    this.washes.clear();
    this.life.clear();
  }

  /** Cells rising on a plinth: what the map built for them, the skin on them, drawn lower and coming up. */
  private riseStep(dt: number): void {
    this.rise.update(dt);
    const level = this.geo.level;
    for (const [cell, list] of this.riseSprites) {
      const drop = this.rise.drop(cell) * level;
      for (const r of list) if (!r.s.destroyed) r.s.y = r.y + drop;
      for (const sk of this.creepSprites.get(cell) ?? []) {
        const y = this.creepRest.get(sk);
        if (y !== undefined && !sk.destroyed) sk.y = y + drop;
      }
      if (drop === 0) this.riseSprites.delete(cell);
    }
  }

  /**
   * The tile set a district is drawn with: the board's own, or one of the sets that are its
   * guests (tools/art/biomes.mjs). The district the body fell in is always the board's own,
   * and two districts in three are: a board is one place, with other places at its edges.
   */
  private setOfSlot(sim: Sim, slot: number): string | null {
    const home = this.art.biome?.id ?? null;
    if (!home) return null;
    const guests = this.art.guests();
    if (!guests.length) return home;
    if (this.guestPlan?.map !== sim.map || this.guestPlan.guests !== guests.join()) this.guestPlan = { map: sim.map, guests: guests.join(), slots: planGuests({ slotsX: sim.map.slotsX, slotsY: sim.map.slotsY, start: Math.floor(Math.floor(sim.map.coreCell / sim.cfg.gridW) / PLATE) * sim.map.slotsX + Math.floor((sim.map.coreCell % sim.cfg.gridW) / PLATE), seed: (sim.cfg.boardSeed ?? sim.cfg.seed) | 0 }, guests) };
    return this.guestPlan.slots.get(slot) ?? home;
  }

  /** Which districts of this board are drawn with a guest set (setOfSlot). */
  private guestPlan: { map: unknown; guests: string; slots: Map<number, string> } | null = null;

  /** The height in levels of a cell of the view (0: a street, a square, or off the board). */
  private heightV(sim: Sim, vx: number, vy: number): number {
    const size = viewSize(this.geo);
    if (vx < 0 || vy < 0 || vx >= size.w || vy >= size.h) return 0;
    const b = boardCell(this.geo, vx, vy);
    return this.heightOf(sim, b.y * sim.cfg.gridW + b.x);
  }

  /** Streets are channels between blocks: the walls shade the street at their feet. Drawn in cells of the view. */
  private drawShade(sim: Sim): void {
    const g = this.shadeG;
    g.clear();
    const size = viewSize(this.geo);
    const W = sim.cfg.gridW;
    for (let vy = 0; vy < size.h; vy++) for (let vx = 0; vx < size.w; vx++) {
      const b = boardCell(this.geo, vx, vy);
      const t = sim.map.cells[b.y * W + b.x];
      if (t !== CellType.Road && t !== CellType.Plaza) continue;
      // The walls we see are the near faces of the blocks behind the street.
      const n = this.heightV(sim, vx, vy - 1);
      const w = this.heightV(sim, vx - 1, vy);
      for (let k = 0; k < 4; k++) {
        const d = k / 10;
        if (n) g.rect(vx, vy + d, 1, 0.1).fill({ color: 0x1a1208, alpha: (0.42 - k * 0.1) * Math.min(1, 0.6 + n * 0.2) });
        if (w) g.rect(vx + d, vy, 0.1, 1).fill({ color: 0x1a1208, alpha: (0.42 - k * 0.1) * Math.min(1, 0.6 + w * 0.2) });
      }
      // The far side of the street lies under the lip of the block in front of it.
      if (this.heightV(sim, vx, vy + 1)) g.rect(vx, vy + 1 - 0.125, 1, 0.125).fill({ color: 0x1a1208, alpha: 0.3 });
      if (this.heightV(sim, vx + 1, vy)) g.rect(vx + 1 - 0.125, vy, 0.125, 1).fill({ color: 0x1a1208, alpha: 0.3 });
    }
  }

  /**
   * LANDMARKS (Oct 1 2026, "the cities felt a little samey"): every district of a set with landmarks
   * (tools/art/landmarks.mjs) has one of them, standing on two by two cells of its largest lot (the lot's
   * square nearest its middle). Which one: by the district, the same every time it is drawn. Those cells
   * have no other props. The body's skin over any of them hides it, as it hides a prop.
   */
  private planLandmarks(sim: Sim): void {
    this.landmarkAt.clear();
    const W = sim.cfg.gridW;
    const lots = new Map<number, number[]>();
    this.buildings.forEach((b, cell) => { if (b >= 0) { const l = lots.get(b); if (l) l.push(cell); else lots.set(b, [cell]); } });
    const best = new Map<number, { cells: number[]; area: number; rank: number }>();
    for (const [b, cells] of lots) {
      if (cells.length < 4 || cells.some((c) => sim.map.plinths[c] > 0 || sim.shelterAt(c))) continue;
      // The square of two by two cells of the lot nearest its middle: where the landmark stands.
      const mine = new Set(cells);
      const mx = cells.reduce((n, c) => n + (c % W), 0) / cells.length;
      const my = cells.reduce((n, c) => n + Math.floor(c / W), 0) / cells.length;
      let foot: number[] | null = null;
      let far = Infinity;
      for (const c of cells) {
        const sq = [c, c + 1, c + W, c + W + 1];
        if ((c % W) + 1 >= W || !sq.every((x) => mine.has(x))) continue;
        const d = Math.hypot((c % W) + 1 - mx - 0.5, Math.floor(c / W) + 1 - my - 0.5);
        if (d < far) { far = d; foot = sq; }
      }
      if (!foot) continue;
      const slot = Math.floor(Math.floor(foot[0] / W) / PLATE) * sim.map.slotsX + Math.floor((foot[0] % W) / PLATE);
      const rank = (Math.imul(b + 1, 2654435761) >>> 0) % 1000;
      const now = best.get(slot);
      if (!now || cells.length > now.area || (cells.length === now.area && rank > now.rank)) best.set(slot, { cells: foot, area: cells.length, rank });
    }
    for (const [slot, lot] of best) {
      const list = this.art.biomeArt(this.setOfSlot(sim, slot))?.landmarks ?? [];
      if (!list.length) continue;
      const entry = { sprite: null as Sprite | null, cells: lot.cells, z: 0 };
      for (const c of lot.cells) this.landmarkAt.set(c, entry);
    }
  }

  private placeLandmarks(sim: Sim): void {
    const W = sim.cfg.gridW;
    const done = new Set<object>();
    for (const entry of this.landmarkAt.values()) {
      if (done.has(entry)) continue;
      done.add(entry);
      const c0 = entry.cells[0];
      const slot = Math.floor(Math.floor(c0 / W) / PLATE) * sim.map.slotsX + Math.floor((c0 % W) / PLATE);
      const set = this.setOfSlot(sim, slot);
      const list = this.art.biomeArt(set)?.landmarks ?? [];
      let id = this.landmarkOf.get(slot);
      if (id === undefined || !list.includes(id)) {
        // A district with an entrance gate takes no landmark that is a gateway: the two read as one gate, two times.
        const gated = sim.gates.some((g) => Math.floor(Math.floor(g / W) / PLATE) * sim.map.slotsX + Math.floor((g % W) / PLATE) === slot);
        id = pickLandmark(list, slot, gated);
        if (id) this.landmarkOf.set(slot, id);
      }
      const s = id ? this.landmarkSprite(id, set) : null;
      if (!s) continue;
      const xs = entry.cells.map((c) => c % W);
      const ys = entry.cells.map((c) => Math.floor(c / W));
      const h = sim.map.heights[c0];
      const p = project(this.geo, ((Math.min(...xs) + Math.max(...xs) + 1) / 2) * this.geo.cell, ((Math.min(...ys) + Math.max(...ys) + 1) / 2) * this.geo.cell, h);
      s.position.set(p.x, p.y);
      s.zIndex = entry.z + 6;
      this.sorted.addChild(s);
      entry.sprite = s;
    }
  }

  /** A landmark as the turned camera sees it: they are all round or symmetrical, so its front, once mirrored. */
  private landmarkSprite(id: string, set: string | null): Sprite | null {
    const tex = this.art.sprite('landmarks', `prop-${id}`, set);
    const rect = this.art.rect('landmarks', `prop-${id}`, set);
    if (!tex || !rect) return null;
    const s = new Sprite(tex);
    s.anchor.set(rect.anchor?.[0] ?? 0.5, rect.anchor?.[1] ?? 0.94);
    const view = limbView(this.geo, 'S');
    if (view.back ? !view.mirror : view.mirror) s.scale.x = -1;
    return s;
  }

  /** What stands on the roofs of the living city. A roof the body has taken is bare. */
  /**
   * A prop as the turned camera sees it. Every prop faces south in the world, as a limb that
   * faces south does: seen from the front for two quarter-turns of the camera (once mirrored),
   * from behind for the other two. A lopsided prop has a picture of its back (prop-<id>~b,
   * tools/art/biomes.mjs ROUND); a round one, or one whose back is missing, is its front mirrored.
   */
  private propSprite(id: string, set: string | null): Sprite | null {
    const front = this.art.sprite('props', id, set);
    const rect = this.art.rect('props', id, set);
    if (!front || !rect) return null;
    const view = limbView(this.geo, 'S');
    const backTex = view.back ? this.art.sprite('props', `${id}~b`, set) : null;
    const backRect = view.back ? this.art.rect('props', `${id}~b`, set) : null;
    const tex = backTex && backRect ? backTex : front;
    const r = backTex && backRect ? backRect : rect;
    // Without a back, the front is shown mirrored whenever the back would be: the turn is seen.
    const mirror = backTex && backRect ? view.mirror : view.back ? !view.mirror : view.mirror;
    const s = new Sprite(tex);
    s.anchor.set(r.anchor?.[0] ?? 0.5, r.anchor?.[1] ?? 0.94);
    if (mirror) s.scale.x = -1;
    return s;
  }

  private addProp(sim: Sim, cx: number, cy: number, h: number, kind: string, z: number, set: string | null): void {
    const r = ((cx * 7919 + cy * 104729 + cx * cy * 31) >>> 0) % 100;
    if (r >= 22) return;
    // A roof the body has raised on a plinth is the body's: nothing of the city's stands on it.
    if (sim.map.plinths[cy * sim.cfg.gridW + cx] > 0) return;
    const sets = this.art.biomeArt(set)?.roofProps ?? ROOF_PROPS;
    const list = sets[kind] ?? sets.plain ?? [];
    if (!list.length) return;
    // Which of them: by the place, and spread over the whole list (the first pick was the remainder of a number under 22).
    const id = `prop-${list[((cx * 2246822519 + cy * 3266489917) >>> 0) % list.length]}`;
    const s = this.propSprite(id, set);
    if (!s) return;
    const p = project(this.geo, (cx + 0.5) * this.geo.cell, (cy + 0.5) * this.geo.cell, h);
    s.position.set(p.x, p.y);
    s.zIndex = z + 5;
    this.sorted.addChild(s);
    this.props.set(cy * sim.cfg.gridW + cx, s);
  }

  /**
   * What stands in the streets of the living city: small things at the foot of the wall
   * behind the street, out of the lane; big things only on the squares. The body's skin
   * hides them, as it hides what stands on the roofs.
   */
  private addStreetProp(sim: Sim, cell: number, vx: number, vy: number, square: boolean, wallBehind: boolean, wallBeside: boolean, set: string | null): void {
    const cx = cell % sim.cfg.gridW;
    const cy = Math.floor(cell / sim.cfg.gridW);
    const r = ((cx * 15485863 + cy * 32452843 + cx * cy * 131) >>> 0) % 1000;
    if (square ? r >= 90 : r >= 110 || !(wallBehind || wallBeside)) return;
    const all = this.art.biomeArt(set)?.streetProps ?? STREET_PROPS;
    const fits = all.filter((id) => {
      const rect = this.art.rect('props', `prop-${id}`, set);
      return rect !== null && (square || rect.w <= this.geo.a * 0.62);
    });
    if (!fits.length) return;
    const id = `prop-${fits[(r * 7 + cx + cy) % fits.length]}`;
    const s = this.propSprite(id, set);
    if (!s) return;
    const at = square ? [0.5, 0.5] : wallBehind ? [0.5, 0.14] : [0.14, 0.5];
    const g = this.geo;
    s.position.set((vx + at[0] - vy - at[1]) * g.a, (vx + at[0] + vy + at[1]) * g.b);
    s.zIndex = (vx + vy + at[0] + at[1]) * 100 + 45;
    this.sorted.addChild(s);
    this.props.set(cell, s);
  }

  /** How strongly the walls' street coat shows: by how wide a cell is on the screen now (streetCreep.ts coatAlpha). */
  private updateWash(): void {
    const a = coatAlpha(2 * this.geo.a * this.camScale);
    if (Math.abs(a - this.washA) < 0.01 && (a > 0) === (this.washA > 0)) return;
    this.washA = a;
    for (const list of this.washes.values()) for (const w of list) { w.alpha = a; w.visible = a > 0; }
  }

  /**
   * The skin. Only the cells that changed since the last frame are drawn again.
   *
   * It runs to the edge of every roof it holds, and down the wall. It stops at a ragged edge
   * only where the same surface goes on bare. The cells a limb stands on, and the ground
   * under the landing site, are whole and thick: what stands on the skin stands on all of it.
   */
  private syncCreep(sim: Sim): void {
    const W = sim.cfg.gridW;
    const H = sim.cfg.gridH;
    const n = W * H;
    const on = new Uint8Array(n);
    for (let c = 0; c < n; c++) on[c] = sim.map.cells[c] !== CellType.Void && sim.isCreeped(c) ? 1 : 0;
    const held = new Uint8Array(n);
    // Oct 2 2026: a wall (and a swamp, a floor) does not turn its street into hide: the street stays street creep
    // under it, so a wall reads as standing IN the trail (Collins: "you have walls off the trail").
    for (const t of sim.towers) if (t.family !== 'spine' && t.family !== 'swamp') for (const c of sim.cellsOf(t)) held[c] = 1;
    const g = this.geo;
    const size = viewSize(g);
    // Which strain works on each cell of skin: 1 mire, 2 burning (drawn over the skin, with a ragged edge where it stops).
    const strainOf = new Uint8Array(n);
    for (let c = 0; c < n; c++) if (on[c]) { const e = sim.creepEffectAt(c); strainOf[c] = e.dps > 0 ? 2 : e.slow < 1 ? 1 : 0; }
    // A wall over a creeped street wears its creep (streetCreep.ts): the street in front of it, in the view.
    const washedBelow = (x: number, y: number): boolean => {
      if (x < 0 || y < 0 || x >= size.w || y >= size.h) return false;
      const o = boardCell(g, x, y);
      const oc = o.y * W + o.x;
      return on[oc] === 1 && this.heightOf(sim, oc) === 0;
    };
    for (let vy = 0; vy < size.h; vy++) for (let vx = 0; vx < size.w; vx++) {
      const b = boardCell(g, vx, vy);
      const cell = b.y * W + b.x;
      let state = 0;
      if (on[cell]) {
        const h = this.heightOf(sim, cell);
        const open = held[cell] ? 0 : openSides((dx, dy) => {
          const x = vx + dx, y = vy + dy;
          if (x < 0 || y < 0 || x >= size.w || y >= size.h) return true;
          const o = boardCell(g, x, y);
          const oc = o.y * W + o.x;
          return creepRunsOn({ height: h }, { height: this.heightOf(sim, oc), creeped: on[oc] === 1 });
        });
        const mine = strainOf[cell];
        // Where the strain stops on the same surface, its own ragged edge (bits 10 to 13).
        const strainOpen = !mine ? 0 : openSides((dx, dy) => {
          const x = vx + dx, y = vy + dy;
          if (x < 0 || y < 0 || x >= size.w || y >= size.h) return true;
          const o = boardCell(g, x, y);
          const oc = o.y * W + o.x;
          return this.heightOf(sim, oc) !== h || strainOf[oc] === mine;
        });
        state = 1 + open + (mine === 1 ? 32 : 0) + (mine === 2 ? 64 : 0) + (sim.isBody(cell) ? 128 : 0)
          + (h === 0 && held[cell] ? 256 : 0) + (sim.map.plinths[cell] > 0 ? 512 : 0) + (strainOpen << 10)
          + (h && washedBelow(vx, vy + 1) ? 16384 : 0) + (h && washedBelow(vx + 1, vy) ? 32768 : 0);
      }
      if (state === this.creepState[cell]) continue;
      this.creepState[cell] = state;
      for (const s of this.creepSprites.get(cell) ?? []) s.destroy();
      this.creepSprites.delete(cell);
      for (const w of this.washes.get(cell) ?? []) w.destroy();
      this.washes.delete(cell);
      this.life.remove(cell);
      const prop = this.props.get(cell);
      if (prop) prop.visible = state === 0;
      const lm = this.landmarkAt.get(cell);
      if (lm?.sprite) lm.sprite.visible = lm.cells.every((c) => this.creepState[c] === 0);
      if (!state) continue;
      const h = this.heightOf(sim, cell);
      const open = (state - 1) & 15;
      const m = open === 0 ? 4 : 2;
      const p = this.tileAt(vx, vy, h);
      const made: Sprite[] = [];
      // What the skin does to what walks on it, and how high it lies: the higher, the lighter.
      const tint = mix(state & 64 ? 0xffd890 : state & 32 ? 0xc4b48c : state & 128 ? 0xd8c0c0 : 0xffffff, SKIN_LIGHT[Math.min(h, SKIN_LIGHT.length - 1)]);
      const z = (vx + vy + 1) * 100;
      // Where a node's strain works on it, the skin is DRAWN as that strain (boardArt, templates/board.mjs): bog, embers.
      const strain = state & 64 ? 'creep-burning' : state & 32 ? 'creep-mire' : '';
      const strainTex = strain ? this.art.sprite('creep', `${strain}-${(state >> 10) & 15}-${vx % 2}${vy % 2}`) : null;
      // On a street the skin is the STREET creep (streetCreep.ts): the same flesh, pus-yellow, so a street
      // under the creep reads as creep and never as a roof; under a limb standing in the street too. Its tendrils
      // (CreepLife) are the street's colour with it.
      const skinId = `creep-${open}-${vx % m}${vy % m}`;
      const onStreet = !h && this.streetCreep;
      const skinTex = (onStreet ? this.art.streetSkin(skinId) : null) ?? this.art.sprite('creep', skinId);
      const skin = this.add(h ? this.sorted : this.creepFloor, skinTex, p.x, p.y, z + 2);
      if (skin) {
        skin.alpha = h ? 1 : this.streetCreep || state & 256 ? 0.94 : 0.34;
        skin.tint = onStreet ? (state & 128 ? 0xf0e4e0 : 0xffffff) : strainTex ? SKIN_LIGHT[Math.min(h, SKIN_LIGHT.length - 1)] : tint;
        made.push(skin);
      }
      // The strain lies over the skin, ending raggedly where it stops. On a street it is seen: it is there to be walked through.
      const over = strainTex ? this.add(h ? this.sorted : this.creepFloor, strainTex, p.x, p.y, z + 2) : null;
      if (over) {
        over.alpha = h ? 1 : this.streetCreep ? 0.68 : 0.6; // on a street the yellow shows through: a strained street is still a street
        over.tint = SKIN_LIGHT[Math.min(h, SKIN_LIGHT.length - 1)];
        made.push(over);
      }
      if (h) {
        // Where the roof ends the skin rolls over its edge, lit, and runs down the wall. Not down a
        // plinth: a plinth is bone, and is seen to be what holds the limb up.
        const bone = sim.map.plinths[cell] > 0;
        if (this.heightV(sim, vx, vy + 1) < h) {
          const d = bone ? null : this.add(this.sorted, this.art.sprite('creep', `drip-south-${vx % 4}`), p.x, p.y + g.b, z + 3);
          if (d) { d.tint = tint; made.push(d); }
          const lip = this.add(this.sorted, this.art.sprite('creep', 'edge-lip-south'), p.x, p.y, z + 3);
          if (lip) made.push(lip);
        }
        if (this.heightV(sim, vx + 1, vy) < h) {
          const d = bone ? null : this.add(this.sorted, this.art.sprite('creep', `drip-east-${3 - (vy % 4)}`), p.x + g.a, p.y + g.b, z + 3);
          if (d) { d.tint = tint; made.push(d); }
          const lip = this.add(this.sorted, this.art.sprite('creep', 'edge-lip-east'), p.x, p.y, z + 3);
          if (lip) made.push(lip);
        }
      }
      // A wall looking down onto a creeped street wears the street's creep, seen from afar (streetCreep.ts).
      const wash: Graphics[] = [];
      const coat = h && !(state & 512) && this.streetCreep ? this.art.streetCoat() : null;
      if (coat) {
        for (const [bit, side] of [[16384, 'south'], [32768, 'east']] as const) {
          if (!(state & bit)) continue;
          const w = wallCoat(coat, g.a, g.b, h * g.level, side);
          w.position.set(p.x, p.y); w.zIndex = z + 3; w.alpha = this.washA; w.visible = this.washA > 0;
          this.sorted.addChild(w); wash.push(w);
        }
      }
      if (wash.length) this.washes.set(cell, wash);
      this.creepSprites.set(cell, made);
      for (const x of made) this.creepRest.set(x, x.y);
      const core = sim.cellCenter(sim.map.coreCell);
      const here = sim.cellCenter(cell);
      this.life.add(cell, made, {
        dist: Math.hypot(here.x - core.x, here.y - core.y) / sim.cfg.cellPx, burning: (state & 64) !== 0,
        open, layer: h ? this.sorted : this.creepFloor, at: p, z: z + 2, street: onStreet,
      });
    }
  }

  /**
   * The landing site, in two parts (tools/art/templates/core.mjs). What lies on the ground
   * (the crater and its roots) is a painting from straight above, laid on the ground by the
   * same matrix that lays everything else there: it cannot float, blocks stand on it, and it
   * turns with the camera. What stands up (the meteor and the heart in it) is a sprite like a
   * limb's, standing where its footing is marked. Both in the middle of the square it fell on.
   */
  private syncCore(sim: Sim, dtReal = 0): void {
    const c = this.art.core;
    if (!c) {
      // No picture of the landing site: the old heart, laid on the ground.
      const r = 24 + Math.sin(this.pulse * 1.6) * 3;
      this.groundG.circle(sim.core.x, sim.core.y, r + 8).fill({ color: 0x571812, alpha: 0.6 });
      this.groundG.circle(sim.core.x, sim.core.y, r).fill(0x9c3120);
      return;
    }
    const sq = this.square ?? { x: sim.core.x, y: sim.core.y, across: 3 };
    if (!this.core) {
      if (this.art.coreGround && c.art.ground) {
        this.coreGround = new Sprite(this.art.coreGround);
        this.coreGround.anchor.set(0.5, 0.5);
        this.decalBox.addChild(this.coreGround);
      }
      this.coreShade = new Sprite(this.shade());
      this.coreShade.anchor.set(0.5, 0.5);
      this.core = new Sprite(c.atlas.frame(0, c.art.frame, c.art.cols));
      // The point of the picture that stands on the middle of the square: the middle of its collar.
      this.core.anchor.set(c.art.anchor[0], c.art.anchor[1]);
      this.coreOver = new Sprite(this.core.texture);
      this.coreOver.alpha = 0;
      this.sorted.addChild(this.coreShade, this.core, this.coreOver);
    }
    // The heart beats: the ground it grew swells a little with it.
    const beat = 0.5 + 0.5 * Math.sin(this.idleClock * Math.PI * 2 * (c.art.fps / Math.max(1, c.art.count)));
    // Drawn CORE_SCALE bigger, but its collar never wider than 80% of the square it fell on:
    // it stays in its square and off the walls of the blocks round it.
    // Its stage (src/render/coreStage.ts): what it is drawn from this frame, and how wide its collar is now.
    const evo = this.stepCoreStage(sim, dtReal);
    const widest = Math.max(1, ...(this.art.coreEvo?.art.stages.map((s) => s.collar) ?? [1]));
    const grow = Math.min(CORE_SCALE, (0.8 * sq.across) / (c.art.cells * CORE_FILL * widest));
    if (this.coreGround && c.art.ground) {
      // In world pixels: the box it is in lays it on the ground as the camera sees the ground.
      const across = c.art.ground.cells * grow * (evo?.collar ?? 1) * sim.cfg.cellPx;
      this.coreGround.position.set(sq.x, sq.y);
      this.coreGround.width = across;
      this.coreGround.height = across;
      // While it grows into its next stage the ground it grew flushes with each beat of it.
      const surge = evo?.growing ? 0.5 + 0.5 * Math.sin(evo.t * Math.PI * 6) : 0;
      const k = Math.round(232 + 23 * beat - 60 * surge);
      this.coreGround.tint = (255 << 16) | (k << 8) | k;
    }
    const p = project(this.geo, sq.x, sq.y);
    // A round thing `cells` wide on the ground is `cells` times the root of two half-tiles wide on the screen.
    const width = c.art.cells * Math.SQRT2 * this.geo.a * CORE_FILL * grow;
    this.core.position.set(p.x, p.y);
    this.core.scale.set(width / ((c.art.body ?? 0.86) * c.art.frame));
    this.core.zIndex = depth(this.geo, sq.x, sq.y) * 100 + 40;
    // With a card in hand (placing a limb, or a limb of yours to eat under the pointer) the core goes see-through, so
    // the limbs behind the grown citadel can be seen (a playtester, Dec 2 2026: it "becomes obstructive").
    const fade = this.preview || this.donorHighlightId !== null ? 0.4 : 1;
    this.core.alpha = fade;
    if (evo) {
      this.core.texture = evo.atlas.frame(evo.frame, evo.clip.frame, evo.clip.cols);
      this.core.anchor.set(evo.clip.anchor[0], evo.clip.anchor[1]);
      this.core.scale.set(width / (evo.clip.body * evo.clip.frame));
      if (evo.growing) this.coreSurge(sim, sq, evo.t);
      if (this.coreOver) {
        this.coreOver.visible = evo.next !== null;
        if (evo.next !== null) {
          this.coreOver.texture = evo.atlas.frame(evo.next, evo.clip.frame, evo.clip.cols);
          this.coreOver.alpha = evo.blend * fade;
          this.coreOver.anchor.copyFrom(this.core.anchor);
          this.coreOver.scale.copyFrom(this.core.scale);
          this.coreOver.position.copyFrom(this.core.position);
          this.coreOver.zIndex = this.core.zIndex;
        }
      }
    } else {
      const at = Math.floor(this.idleClock * c.art.fps) % c.art.count;
      this.core.texture = c.atlas.frame(at, c.art.frame, c.art.cols);
    }
    if (this.coreShade) {
      this.coreShade.position.set(p.x, p.y);
      this.coreShade.width = width * 1.3;
      this.coreShade.height = width * 1.3 * (this.geo.b / this.geo.a);
      this.coreShade.zIndex = this.core.zIndex - 1;
    }
    this.coreWidth = width;
    this.coreFlinch(sim, sq);
  }

  /** The stage the core is drawn at (0 until the first frame), the one it is growing into, and how far that clip is. */
  private coreShown = 0;
  private coreInto = 0;
  private coreGrowT = 0;

  /**
   * THE CORE EVOLVES (src/render/coreStage.ts). When the body has grown enough limbs for the next
   * stage, the clip of it growing into that stage plays in place (on real time, so it is seen even
   * with the game paused), with the creep round it pulsing; then it beats at the new stage. A board
   * that opens already past a stage (never a new run: every run starts at 1) starts at its stage.
   */
  private stepCoreStage(sim: Sim, dtReal: number) {
    const evo = this.art.coreEvo;
    if (!evo) return null;
    const stages = evo.art.stages;
    const want = Math.min(stages.length, coreStageOf(sim.stats.limbsGrown, sim.cfg.coreStage));
    // The stage it starts at is in (BoardArtSet.load); a later stage is drawn only once its own pictures are in: until
    // then the core stays at the stage it shows (src/render/coreStages.ts loads the next one while this one is shown).
    if (this.coreShown === 0) this.coreShown = evo.ready(want, false) ? want : evo.held().idle[0] ?? 1;
    if (!this.coreInto && want > this.coreShown) {
      const next = this.coreShown + 1;
      if (stages[next - 1].grow) { if (evo.ready(next, true)) { this.coreInto = next; this.coreGrowT = 0; } }
      // No clip of it growing: straight to the stage it is due, when that stage is in.
      else if (evo.ready(want, false)) this.coreShown = want;
      else void evo.want(want, false);
    }
    if (this.coreInto) {
      const s = stages[this.coreInto - 1];
      const clip = s.grow!;
      this.coreGrowT += dtReal;
      const len = clip.count / clip.fps;
      const t = Math.min(1, this.coreGrowT / len);
      if (t < 1) {
        const from = stages[this.coreInto - 2].collar;
        return { atlas: evo.growInto(this.coreInto)!, clip, frame: Math.min(clip.count - 1, Math.floor(this.coreGrowT * clip.fps)), next: null as number | null, blend: 0, growing: true, t, collar: from + (s.collar - from) * t };
      }
      this.coreShown = this.coreInto;
      this.coreInto = 0;
    }
    // Hold this stage and the next; free the ones behind (the core sprite takes this stage's frame below, this frame).
    if (this.coreHeld !== this.coreShown) { this.coreHeld = this.coreShown; evo.hold(this.coreShown); }
    const s = stages[this.coreShown - 1];
    const idle = evo.idleOf(this.coreShown);
    if (!idle) return null;
    // On the idles' clock, cross-faded frame to frame (src/render/idleClock.ts).
    const at = idleFrames({ ...s.idle, start: 0 }, this.idleClock);
    return { atlas: idle, clip: s.idle, frame: at.a, next: at.f > 0.02 && at.b !== at.a ? at.b : null, blend: at.f, growing: false, t: 0, collar: s.collar };
  }

  /**
   * ART THAT LEFT THE BOARD IS FREED (Dec 6 2026; Bruno: "yes, free it", of the art of units and limbs that left the
   * board). A unit's or a limb's atlas is freed when, for FREE_AFTER_MS of real time, no sprite on the board draws from
   * it (a walking unit, a body lying on the ground, a withering limb, the tongue's prey, the placement ghost: all are
   * sprites on the stage) and nothing needs it soon (artNeeds: the hand, the limbs on the board, the next wave, the
   * units that come at any moment). Art that comes back is loaded again ahead of its need, like the first time
   * (src/render/lazyArt.ts). A run grew by about 0.5 GB a wave, with art of waves long over.
   */
  private artUnused = new Map<string, number>();
  private freeCheckedAt = 0;
  /** Frames × things drawn as a plain mark because their picture was not in (the beats: tools/measure/ram.mjs). */
  private plain = { units: 0, limbs: 0 };
  /** For the beats: the plain marks drawn so far, and how many atlases were freed. */
  artFreedNow(): { plainUnits: number; plainLimbs: number; freedUnits: number; freedLimbs: number; unused: string[]; loaded: string[] } {
    return {
      plainUnits: this.plain.units, plainLimbs: this.plain.limbs, freedUnits: this.art.units.dropped, freedLimbs: this.art.limbs.dropped,
      unused: [...this.artUnused.keys()], loaded: [...[...this.art.units.keys()].map((k) => `u:${k}`), ...[...this.art.limbs.keys()].map((k) => `l:${k}`)],
    };
  }
  private freeUnusedArt(sim: Sim): void {
    if (KEEP_ART) return;
    const needs = artNeeds(sim);
    // The walk over every sprite on the board costs a few ms (4 ms measured on a busy PC, Dec 6 2026): it is made only
    // when a loaded atlas is not needed soon, the only case where it can free one.
    const maybe = [...this.art.units.keys()].some((id) => !needs.units.includes(id as EnemyKind))
      || [...this.art.limbs.keys()].some((name) => !needs.limbs.includes(name.split('@')[0]));
    if (!maybe) { this.artUnused.clear(); return; }
    const used = new Set<TextureSource>();
    const walk = (c: Container): void => {
      const tex = (c as unknown as { texture?: Texture }).texture;
      if (tex) used.add(tex.source);
      for (const k of c.children) walk(k as Container);
    };
    walk(this.app.stage);
    const now = performance.now();
    const check = (key: string, inUse: boolean, drop: () => void): void => {
      if (inUse) { this.artUnused.delete(key); return; }
      const since = this.artUnused.get(key);
      if (since === undefined) this.artUnused.set(key, now);
      else if (now - since >= FREE_AFTER_MS) { this.artUnused.delete(key); drop(); }
    };
    for (const [id, u] of [...this.art.units]) {
      check(`u:${id}`, needs.units.includes(id as EnemyKind) || u.pages.some((p) => used.has(p.texture.source)), () => this.art.dropUnit(id));
    }
    for (const [name, l] of [...this.art.limbs]) {
      const family = name.split('@')[0];
      check(`l:${name}`, needs.limbs.includes(family) || used.has(l.atlas.texture.source), () => this.art.dropLimb(name));
    }
  }

  /** The stage whose art the core holds (CoreStages.hold), 0 before the first frame. */
  private coreHeld = 0;

  /** While the core grows: rings of the body's colour run out over the ground from it. */
  private coreSurge(sim: Sim, sq: { x: number; y: number }, t: number): void {
    const cell = sim.cfg.cellPx;
    for (let i = 0; i < 3; i++) {
      const f = (t * 3 + i / 3) % 1;
      this.groundG.circle(sq.x, sq.y, cell * (1.2 + f * 5)).stroke({ width: cell * 0.35 * (1 - f), color: 0xc0303a, alpha: 0.55 * (1 - f) * (1 - t * 0.5) });
    }
  }

  /** For the beats: the core's stage as drawn, the one it is growing into, how far. */
  coreStageNow(): { stage: number; into: number; t: number; want: number; art: boolean } {
    const sim = this.simRef;
    const n = this.art.coreEvo?.art.stages.length ?? 0;
    return { stage: this.coreShown, into: this.coreInto, t: this.coreInto ? this.coreGrowT : 0, want: sim ? Math.min(n || 4, coreStageOf(sim.stats.limbsGrown, sim.cfg.coreStage)) : 0, art: n > 0 };
  }

  // ------------------------------------------------------------ creep nodes

  /** Real seconds since the last frame, for the pods' clips; and whether the board has drawn its nodes once. */
  private nodeDt = 0;
  private nodesSeen = false;

  /** Gates where waves come in: each its tile set's gateway across the opening (boardArt.ts); the old ring without art. */
  protected drawGates(g: Graphics, sim: Sim): void {
    const W = sim.cfg.gridW;
    const drawn = this.gateArt.draw(this.sorted, g, this.geo, sim, this.pulse, (gate) => this.setOfSlot(sim, Math.floor(Math.floor(gate / W) / PLATE) * sim.map.slotsX + Math.floor((gate % W) / PLATE)));
    if (!drawn) super.drawGates(g, sim);
  }

  /** What the beats read of the board alive (tools/shot-board-art.mjs). */
  boardLife(): { skin: { cells: number; tendrils: number; arriving: number }; pods: ReturnType<PodArt['state']>; gates: number; skyline: { blocks: number; wisps: number }; rising: number[] } {
    return { skin: this.life.count(), pods: this.podArt.state(), gates: this.gateArt.count(), skyline: this.skyline.count(), rising: this.rise.cells() };
  }

  private syncNodes(sim: Sim): void {
    const g = this.marksG;
    const seen = new Set<number>();
    for (const s of sim.creepSources) {
      if (s.kind !== 'node') continue;
      seen.add(s.id);
      const c = sim.cellCenter(s.cell);
      const p = this.onGround(sim, c.x, c.y);
      this.nodeSprite(sim, s, p);
      this.nodeMarks(g, sim, s, p.x / K, (p.y - 14) / K);
    }
    for (const [id, sp] of this.nodes) if (!seen.has(id)) { sp.destroy(); this.nodes.delete(id); }
    this.podArt.prune(seen);
    // After the first frame of a board, a node that appears is a node just placed: it grows.
    this.nodesSeen = true;
  }

  private nodeSprite(sim: Sim, s: CreepSource, p: Pt): void {
    // The pods as drawn (boardArt.ts): each look of a node, growing when placed and puffing when it spreads.
    if (this.podArt.has()) {
      this.podArt.sync(this.sorted, this.geo, sim, s, p, this.nodeDt, this.nodesSeen);
      return;
    }
    const tex = this.art.sprite('props', 'prop-pod');
    if (!tex) return;
    let sp = this.nodes.get(s.id);
    if (!sp) {
      sp = new Sprite(tex);
      sp.anchor.set(0.5, 0.9);
      this.sorted.addChild(sp);
      this.nodes.set(s.id, sp);
    }
    const st = s.strain;
    sp.position.set(p.x, p.y);
    const c = sim.cellCenter(s.cell);
    sp.zIndex = depth(this.geo, c.x, c.y) * 100 + 8;
    // Size says how far it spreads.
    const size = 0.55 + (st?.radius ?? 3) * 0.09 + Math.sin(this.pulse * 1.6 + s.id) * 0.02;
    sp.scale.set((this.geo.a * size) / tex.width);
    sp.tint = st && st.dps > 0 ? 0xffe070 : st && st.slow < 1 ? 0x80d8a0 : 0xffffff;
  }

  /** What a node says about itself: its strain, and whether it is ready to spread. */
  private nodeMarks(g: Graphics, sim: Sim, s: CreepSource, x: number, y: number): void {
    const st = s.strain;
    const r = 7 + (st?.radius ?? 3) * 1.2;
    if (!this.art.sprite('props', 'prop-pod')) {
      g.circle(x, y, r).fill(st && st.dps > 0 ? 0xd0d040 : st && st.slow < 1 ? 0x4f8a5a : 0x8aa860);
    }
    if (st && st.slow < 1) {
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2 + this.pulse * 0.3;
        g.circle(x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r + 4) * 0.6, 1.4).fill({ color: 0x9ae0a8, alpha: 0.9 });
      }
    }
    if (st && st.dps > 0) {
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2 - this.pulse * 0.5;
        g.moveTo(x + Math.cos(a) * (r + 1), y + Math.sin(a) * (r + 1) * 0.6)
          .lineTo(x + Math.cos(a) * (r + 6), y + Math.sin(a) * (r + 6) * 0.6)
          .stroke({ width: 2, color: 0xf0a030, alpha: 0.9 });
      }
    }
    if (st && st.reach > 3) g.poly([x - 4, y - r - 3, x, y - r - 8, x + 4, y - r - 3]).fill({ color: 0xf0e0a0, alpha: 0.95 });
    if (!s.spent) {
      const mature = sim.wavesCleared >= (s.matureAt ?? 0);
      const rr = r + 8 + (mature ? Math.sin(this.pulse * 3) * 1.5 : 0);
      for (let k = 0; k < 12; k += mature ? 1 : 2) {
        const a0 = (k / 12) * Math.PI * 2;
        const a1 = ((k + 1) / 12) * Math.PI * 2;
        g.moveTo(x + Math.cos(a0) * rr, y + Math.sin(a0) * rr * 0.6).lineTo(x + Math.cos(a1) * rr, y + Math.sin(a1) * rr * 0.6)
          .stroke({ width: mature ? 2 : 1.5, color: 0xc8f090, alpha: mature ? 0.85 : 0.45 });
      }
    }
    if ((s.hp ?? 1) < (s.maxHp ?? 1)) this.hpArc(g, x, y - 4, 11, (s.hp ?? 0) / (s.maxHp ?? 1));
  }

  // ------------------------------------------------------------ limbs

  private shade(): Texture {
    if (this.shadeTex) return this.shadeTex;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 64;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(64, 32, 4, 64, 32, 64);
    grad.addColorStop(0, 'rgba(12, 4, 6, 0.62)');
    grad.addColorStop(0.55, 'rgba(12, 4, 6, 0.3)');
    grad.addColorStop(1, 'rgba(12, 4, 6, 0)');
    g.setTransform(1, 0, 0, 0.5, 0, 0);
    g.fillStyle = grad;
    g.beginPath();
    g.arc(64, 64, 64, 0, Math.PI * 2);
    g.fill();
    this.shadeTex = Texture.from(c);
    return this.shadeTex;
  }

  /**
   * The way a limb faces in the world. It is a fact about the limb, not about the camera: when the camera
   * turns, another side of it is seen.
   * - One the sim aims down its facing (a directional limb: the skipping mortar, the engines) faces that way.
   * - One that fights faces what it is shooting (Sep 30 2026 fix pass: the Impaler's harpoon pointed the way
   *   it was built while it fired any way). A limb on one cell or a square turns to the nearest of the four
   *   ways; a LONG limb (two cells, the Impaler) lies along its two cells, so it turns end for end: of its
   *   facing and the opposite, the one nearer the target. This wins over a facing the player set with a
   *   right-click: that is where it rests; a gun that shoots behind itself never reads right. Render only.
   *   The Impaler (Nov 22 2026) is a rail of three that fires only down its length (Sim.inLineOfFire): it too
   *   turns end for end; turned to its nearest of four ways it was drawn ACROSS its own ground.
   * - Otherwise: the way the player (or its long ground) set, else the way it last faced, else south.
   */
  private facingOfLimb(sim: Sim, t: Tower, was: Facing | undefined): Facing {
    if (t.facing && towerSpec(t.family).directional) return t.facing;
    // A thrower (the player aims it by hand) turns to where its glob or clot is going while it is in the air.
    if (t.family === 'lobber' || t.family === 'sling') {
      const fl = (t.family === 'lobber' ? sim.bileFlights : sim.clotFlights).find((f) => Math.hypot(f.from.x - t.pos.x, f.from.y - t.pos.y) < 3);
      if (fl) return facingOf(fl.to.x - t.pos.x, fl.to.y - t.pos.y);
    }
    if (t.lastTargetId !== undefined) {
      // A body the Maw has just eaten is gone from the sim, but still on the board this frame: it turns to it.
      const e = sim.enemies.find((x) => x.id === t.lastTargetId) ?? this.units.get(t.lastTargetId)?.ent;
      if (e) {
        const dx = e.pos.x - t.pos.x, dy = e.pos.y - t.pos.y;
        // So does a rail that fires down its length (the Impaler, a line of three: TowerSpec.lineOfFire).
        if (t.facing && (sim.cellsOf(t).length === 2 || towerSpec(t.family).lineOfFire !== undefined)) {
          const [fx, fy] = FACING_STEP[t.facing];
          return fx * dx + fy * dy >= 0 ? t.facing : OPPOSITE[t.facing];
        }
        return facingOf(dx, dy);
      }
    }
    return t.facing ?? was ?? 'S';
  }

  private syncLimbs(sim: Sim, dt: number, dtReal: number): void {
    const g = this.geo;
    this.fates.observe(sim);
    this.mawStruck = [];
    for (const t of sim.towers) {
      const h = this.heightOf(sim, t.cell);
      const at = this.artPos(sim, t);
      const p0 = project(g, at.x, at.y, h);
      const found = this.limbArtOf(t);
      let v = this.limbs.get(t.id);
      if (v && v.family !== t.family) { v.parts?.forEach((s) => s.destroy()); v.sprite.destroy(); v.over.destroy(); v.flash.destroy(); v.shade.destroy(); this.fates.drop(t.id); this.limbs.delete(t.id); v = undefined; }
      if (!found) {
        // No picture of this limb: its old shape, at the size of the rest.
        this.drawTowerBody(this.marksG, t, p0.x / K, (p0.y - 20) / K, sim);
        this.drawTowerMarks(this.marksG, t, p0.x / K, (p0.y - 20) / K, sim);
        continue;
      }
      const { art, atlas } = found;
      if (!v) {
        const sprite = new Sprite(atlas.frame(art.anims.idle.start, art.frame, art.cols));
        const shade = new Sprite(this.shade());
        shade.anchor.set(0.5, 0.5);
        shade.visible = !art.flat;
        const over = new Sprite(sprite.texture);
        over.alpha = 0;
        const flash = new Sprite(sprite.texture);
        flash.blendMode = 'add';
        flash.visible = false;
        (art.flat ? this.flat : this.sorted).addChild(shade, sprite, over, flash);
        v = { sprite, over, shade, art, family: t.family, cooldown: t.cooldown, fireT: -1, fireDur: 0, seen: 0, facing: this.facingOfLimb(sim, t, undefined), ent: t, back: false, atlas, look: found.look, growT: -1, flash };
        this.limbs.set(t.id, v);
      } else if (v.look !== found.look) {
        // It has earned another look: it GROWS into it (a swell and a flash), from the idle of the new picture.
        v.art = art;
        v.atlas = atlas;
        v.look = found.look;
        v.growT = 0;
        v.fireT = -1;
      }
      v.seen = this.frameNo;
      v.ent = t;
      v.facing = this.facingOfLimb(sim, t, v.facing);

      // Which of its pictures the camera sees: from the front or from behind, as drawn or mirrored.
      let { back, mirror } = limbView(g, v.facing);
      let wallNarrow = false;
      if (art.flat) { back = false; mirror = false; }
      // A wall across a street lies across it: along the view's x as it is drawn, along its y mirrored.
      else if (art.on === 'street') {
        back = false;
        // A wall is drawn ACROSS its lane, always. Two cells side by side across a wide street: the way
        // they lie. Two cells one behind the other (the street is one cell wide, so the sim laid its
        // ground along the lane: Collins, Sep 30 2026, "walls way too large and placed sideways"):
        // across the lane, as wide as the lane, in the middle of its two cells.
        // Which it is, is read off the street itself (closed on both sides of its line), not off the flow.
        // Oct 2 2026: the sim lays a wall's cells ACROSS its street (Sim.wallAcross), so a wall of two or more
        // cells is drawn along the line of its own cells; a one-cell wall across the way it was built (its facing:
        // 'S' = the street runs along x, so the wall lies along y). Never a fresh guess at the street here.
        const ground = sim.cellsOf(t);
        wallNarrow = ground.length === 1;
        const alongX = ground.length >= 2
          ? Math.abs(ground[1] - ground[0]) === 1
          : t.facing === 'S' ? false : t.facing === 'E' ? true : !this.laneRunsAlongX(sim, t.cell);
        mirror = !alongX !== (g.turn % 2 === 1);
      }
      const shown = limbSideOf(art, back, mirror);
      const side = shown.side;
      mirror = shown.mirror;
      v.back = back && !!art.back;

      const stats = towerStats(t);
      const size = this.sizeOf(sim, t);
      // Where it stands: the middle of its ground; a long limb, a little behind it.
      const long = sim.cellsOf(t).length === 2 && !art.flat && art.on !== 'street';
      const step = FACING_STEP[v.facing];
      const p = long
        ? project(g, t.pos.x - step[0] * g.cell * LONG_BACK, t.pos.y - step[1] * g.cell * LONG_BACK, h)
        : p0;
      // How wide what it stands on is drawn: a swamp covers the ground it slows; a wall spans its lane; the rest fill their ground.
      let width = 2 * g.a * LIMB_FILL * LIMB_SCALE * size;
      // Drawn over its ground plate: its plate on the picture of its cells (plateOnBoard).
      const plated = art.plate && !art.flat && art.on !== 'street' ? this.plateOnBoard(sim, sim.cellsOf(t), h) : null;
      if (plated) width = plated.width;
      if (art.flat) {
        width = 2 * ((towerSpec(t.family).swamp?.radius ?? 30) + (stats.aoe - towerSpec(t.family).aoe)) * Math.SQRT2 * (g.a / g.cell);
        // No wider than its street (a cell of the board is 2a wide on the screen): streetAcross, as artPos.
        width = Math.min(width, 2 * g.a * this.streetAcross(sim, t.cell, 4).cells);
      }
      // A wall's body (its measured band of muscle) is about half of all of it: the band is drawn so that the
      // whole wall spans its lane and no more.
      else if (art.on === 'street') width = g.a * WALL_ONE; // one segment per cell, chained (chainWall), never one wall stretched
      // An upgrade look may be drawn bigger than its ground (a superstructure towers over its block), and never
      // shorter than its base look: its lift (tools/art/lib/lookHeight.mjs, playtest Dec 7 2026).
      const scale = (width / (side.body * art.frame)) * (art.size ?? 1) * (art.lift ?? 1);

      // A limb that has just fired plays its firing clip, fitted into the time before it fires again.
      const held = sim.isTapped(t) || (t.stunnedUntil !== undefined && t.stunnedUntil > sim.time);
      // A Maw's strike: its tongue shoots out to what it struck (src/render/mawTongue.ts).
      if (t.family === 'maw' && t.cooldown > v.cooldown + 0.05) {
        this.mawStruck.push(t);
        this.tongues.strike(t.id, t.lastTargetId, this.tongueView(sim));
      }
      if (t.cooldown > v.cooldown + 0.05 && art.anims.fire) {
        const native = art.anims.fire.count / art.anims.fire.fps;
        v.fireDur = Math.max(0.3, Math.min(native, 0.85 * t.cooldown));
        // The Maw's mouth stays open while its tongue is out, and shuts on what it brings back.
        if (t.family === 'maw') v.fireDur = Math.min(MAW_FIRE_SECONDS, 0.92 * t.cooldown);
        v.fireT = 0;
      } else if (v.fireT < 0 && art.anims.fire && this.fates.acts(sim, t, this.simClock)) {
        // An engine or a support limb acts when what it serves does (src/render/limbFx.ts).
        v.fireDur = Math.max(0.6, Math.min(1.4, art.anims.fire.count / art.anims.fire.fps));
        v.fireT = 0;
      }
      v.cooldown = t.cooldown;
      const fire = side.anims.fire ?? art.anims.fire;
      let tex: Texture;
      let next: Texture | null = null;
      let blend = 0;
      const idle = side.anims.idle;
      if (v.fireT >= 0 && fire && !held) {
        v.fireT += v.family === 'maw' ? this.smoothDt : dt;
        const share = v.family === 'maw' ? mawFireShare(v.fireT, v.fireDur) : v.fireT / v.fireDur;
        // A thrower winds up quickly and lets go on its release frame (src/render/releases.ts).
        const rel = this.releaseOf(v);
        const f = rel ? releaseFrame(v.fireT, v.fireDur, fire.count, rel.frame) : Math.min(fire.count - 1, Math.floor(share * fire.count));
        tex = atlas.frame(fire.start + f, art.frame, art.cols);
        v.fireFrame = f;
        if (v.fireT >= v.fireDur) v.fireT = -1;
      } else {
        // On the idles' clock (real time, capped at 1.5x), from its own phase, cross-faded frame to
        // frame. A buff no longer speeds it (it multiplied with the game's speed); a held limb stands still.
        v.fireFrame = -1;
        const at = idleFrames(idle, this.idleClock, phaseOf(t.id));
        tex = atlas.frame(held ? idle.start : at.a, art.frame, art.cols);
        if (!held && at.f > 0.02 && at.b !== at.a) { next = atlas.frame(at.b, art.frame, art.cols); blend = at.f; }
      }
      v.sprite.texture = tex;

      // The point of the picture that stands on the middle of its ground is the middle of what it stands on.
      v.sprite.anchor.set(side.anchor[0], side.anchor[1]);
      v.sprite.scale.set(mirror ? -scale : scale, scale);
      // An idle that barely moves breathes a little about its foot (src/render/idleClock.ts).
      if (idle.breathe && !art.flat && v.fireT < 0 && !held) {
        const [bx, by] = breath(this.idleClock, phaseOf(t.id));
        v.sprite.scale.set(v.sprite.scale.x * bx, v.sprite.scale.y * by);
      }
      // Growing into a new upgrade look: it shrinks a little, swells past its size and settles, lit up.
      let glow = 0;
      if (v.growT >= 0) {
        v.growT += this.smoothDt;
        const u = Math.min(1, v.growT / LOOK_GROW);
        const k = u < 0.3 ? 0.86 + (0.3 * u) / 0.3 : 1.16 - 0.16 * ((u - 0.3) / 0.7) * (2 - (u - 0.3) / 0.7);
        v.sprite.scale.set(v.sprite.scale.x * k, v.sprite.scale.y * k);
        glow = 0.9 * (1 - u) * (1 - u);
        if (u >= 1) v.growT = -1;
      }
      // A limb on a roof rising on its plinth rises with it.
      // Its shadow, its grafted parts, its health bar and trait marks rise with it (they jumped to the new height).
      // (A limb drawn over its ground plate stands on the middle of the picture of its cells: plateOnBoard.)
      const risen = (plated ? plated.y : p.y) + this.rise.drop(t.cell) * g.level;
      v.sprite.position.set(plated ? plated.x : p.x, risen);
      // It is as far back as the nearest to the camera of the cells it stands on.
      let z = -Infinity;
      for (const c of sim.cellsOf(t)) {
        const vc = viewCell(g, c % sim.cfg.gridW, Math.floor(c / sim.cfg.gridW));
        z = Math.max(z, (vc.x + vc.y + 1) * 100);
      }
      v.sprite.zIndex = art.flat ? depth(g, t.pos.x, t.pos.y) : z + (h ? 10 : 45);
      v.shade.position.set(p.x, risen);
      v.shade.width = width * 1.5;
      v.shade.height = width * 1.5 * (g.b / g.a);
      v.shade.zIndex = v.sprite.zIndex - 1;
      v.sprite.tint = held ? 0x9a90a8 : 0xffffff;
      // Struck by the hive (src/render/hitFx.ts): shoved away from the blow, lit red (a shield's knock: pale blue).
      const hitF = this.hitMarks.limbNow(t.id);
      const hitM = hitF > 0.01 ? this.hitMarks.limbs.get(t.id) : undefined;
      if (hitM && !art.flat) {
        if (!CALM.motion && art.on !== 'street') {
          const d = this.screenDir(t.pos, hitM.dx, hitM.dy);
          const push = Math.min(1.6, hitF) * g.a * 0.09;
          v.sprite.position.set(v.sprite.position.x - d.x * push, v.sprite.position.y - d.y * push * 0.6);
        }
        if (CALM.flashes && hitF > 0.2) v.sprite.tint = hitM.shielded ? 0xd0e8ff : 0xffc0b4;
      }
      // A seedling in the air is not on its roof yet.
      const flying = sim.seedFlights.some((f) => f.towerId === t.id);
      v.sprite.visible = !flying;
      // The idle's next frame over this one (a cross-fade), exactly where and as it is.
      v.over.visible = !flying && next !== null;
      if (next) {
        v.over.texture = next;
        v.over.alpha = blend;
        v.over.anchor.copyFrom(v.sprite.anchor);
        v.over.scale.copyFrom(v.sprite.scale);
        v.over.position.copyFrom(v.sprite.position);
        v.over.zIndex = v.sprite.zIndex;
        v.over.tint = v.sprite.tint;
      }
      v.shade.visible = !flying && !art.flat;
      const hitGlow = hitM && !CALM.flashes && glow <= 0.01 ? Math.min(0.85, 0.75 * hitF) : 0;
      v.flash.visible = !flying && (glow > 0.01 || hitGlow > 0.01);
      if (v.flash.visible) {
        v.flash.texture = tex;
        v.flash.alpha = glow > 0.01 ? glow : hitGlow;
        v.flash.tint = glow > 0.01 ? 0xffd9a0 : hitM?.shielded ? 0x70b8ff : 0xff4a30;
        v.flash.anchor.copyFrom(v.sprite.anchor);
        v.flash.scale.copyFrom(v.sprite.scale);
        v.flash.position.copyFrom(v.sprite.position);
        v.flash.zIndex = v.sprite.zIndex + 0.1;
      }
      // A wall across a street three or more cells wide is drawn as one wall from its own picture (Oct 2 2026).
      if (art.on === 'street' && sim.cellsOf(t).length >= 2) this.chainWall(sim, v, t);
      else if (v.parts) { v.parts.forEach((s) => s.destroy()); v.parts = undefined; v.sprite.renderable = true; v.over.renderable = true; }
      // The parts of the limbs it was built from, grafted on its body.
      if (!art.flat) this.fates.graft(this.sorted, t, art, side, p.x, risen, scale, mirror, width, v.sprite.zIndex, v.sprite.visible, v.sprite.tint as number);
      // Its health, crest and marks sit over the TOP of what is drawn, not a fixed height over its foot: a tall
      // upgrade look (a reach neck, a superstructure) would stand up through them (fix pass, Sep 30 2026).
      // The top is read off the picture's own marks: its highest muzzle or graft point, a little above it.
      if (!art.flat) {
        const top = risen - (side.anchor[1] - limbTopShare(side)) * art.frame * scale;
        const foot = risen - width * 0.55;
        this.drawTowerMarks(this.marksG, t, p.x / K, foot / K, sim, Math.min(foot, top + 18 * K) / K);
      }
      else if (t.hp < t.maxHp) this.hpArc(this.marksG, p.x / K, p.y / K - 8, 20, t.hp / t.maxHp);
    }
    for (const [id, v] of this.limbs) {
      if (v.seen === this.frameNo) continue;
      v.parts?.forEach((s) => s.destroy());
      v.parts = undefined;
      v.sprite.renderable = true;
      this.limbs.delete(id);
      v.over.destroy();
      v.flash.destroy();
      // Gone from the board: carried off by the researcher that tore it out, or withered where it stood.
      const thief = sim.enemies.find((e) => e.carrying && e.carrying.cell === v.ent.cell && e.carrying.family === v.ent.family);
      const to = thief ? project(g, thief.pos.x, thief.pos.y, this.heightAt(sim, thief.pos.x, thief.pos.y)) : null;
      this.fates.bury(v.ent, v.sprite, v.shade, v.art, v.atlas, v.back, to ? { x: to.x, y: to.y - 20 } : null);
    }
    this.fates.step(Math.min(0.25, dtReal));
  }

  /**
   * A Spine Wall of two or more cells is a CHAIN of wall segments, one standard wall picture on each of its cells,
   * each laid across the street the way the wall lies (Collins, Oct 2 2026: "you should be chaining wall segments,
   * e.g. a wall covering two spaces should be two wall images chained, not a giant one"). The whole sprite is not
   * drawn (it stays for its shadow, marks and picking).
   */
  private chainWall(sim: Sim, v: LimbView, t: Tower): void {
    const g = this.geo;
    const cells = sim.cellsOf(t);
    const pts = cells.map((c) => { const cc = sim.cellCenter(c); return { c, p: project(g, cc.x, cc.y, this.heightOf(sim, c)) }; });
    const meanY = pts.reduce((n, q) => n + q.p.y, 0) / pts.length;
    const meanX = pts.reduce((n, q) => n + q.p.x, 0) / pts.length;
    const dx = v.sprite.position.x - meanX;
    const dy = v.sprite.position.y - meanY;
    if (!v.parts) v.parts = [];
    while (v.parts.length < pts.length) { const s = new Sprite(); this.sorted.addChild(s); v.parts.push(s); }
    while (v.parts.length > pts.length) v.parts.pop()!.destroy();
    // Back to front, so a nearer segment covers the one behind it.
    const order = [...pts].sort((a, b) => a.p.y - b.p.y);
    order.forEach((q, i) => {
      const s = v.parts![i];
      s.texture = v.sprite.texture;
      s.anchor.copyFrom(v.sprite.anchor);
      s.scale.copyFrom(v.sprite.scale);
      s.position.set(q.p.x + dx, q.p.y + dy);
      s.zIndex = v.sprite.zIndex + i * 0.001;
      s.tint = v.sprite.tint;
      s.alpha = v.sprite.alpha;
      s.visible = v.sprite.visible;
    });
    v.sprite.renderable = false;
    v.over.renderable = false;
  }

  private laneRunsAlongX(sim: Sim, cell: number): boolean {
    // The sim's own read of the street (Sim.laneAlongX), so a wall is drawn across the street it was built across.
    if (sim.map.cells[cell] === CellType.Road) return sim.laneAlongX(cell);
    const next = sim.flowNextOf(cell);
    if (next >= 0) return Math.abs((next % sim.cfg.gridW) - (cell % sim.cfg.gridW)) > 0;
    const W = sim.cfg.gridW;
    const open = (c: number) => c >= 0 && c < sim.map.cells.length && sim.map.cells[c] !== CellType.Block;
    return open(cell - 1) && open(cell + 1) && !(open(cell - W) && open(cell + W));
  }

  protected drawNextReach(_g: Graphics, t: Tower, next: number, now: number): void {
    nextReachRing(this.aimG, t.pos, next, now);
  }

  protected drawReach(_g: Graphics, t: Tower, reach: number, ground = reach): void {
    if (reach > ground + 0.5) this.aimG.circle(t.pos.x, t.pos.y, ground).stroke({ width: 1, color: 0x9fd8ff, alpha: 0.2 });
    this.aimG.circle(t.pos.x, t.pos.y, reach).stroke({ width: 1.2, color: 0x9fd8ff, alpha: 0.45 });
  }

  /**
   * The limb being placed, drawn faint where it would stand and the way it would face (right-click
   * turns it a quarter): a lopsided limb shows which side it will turn to the street before it is placed.
   */
  private placeGhost: Sprite | null = null;
  private syncPlaceGhost(sim: Sim): void {
    const pv = this.preview;
    const found = pv && pv.kind === 'tower' && pv.family ? this.art.limbs.get(pv.family) : undefined;
    // A Spine Wall shows exactly where it will stand before it is placed: one faint segment on each cell it will
    // take, laid across the street (Collins, Oct 2 2026: "walls should have a shadow over where they are going to
    // appear when placing so it's not surprising to users").
    this.syncWallGhost(sim, pv && pv.kind === 'tower' && found && found.art.on === 'street' ? pv : null, found);
    if (!pv || !found || found.art.flat || found.art.on === 'street') {
      if (this.placeGhost) this.placeGhost.visible = false;
      return;
    }
    if (!this.placeGhost) {
      this.placeGhost = new Sprite();
      this.world.addChild(this.placeGhost);
    }
    const { art, atlas } = found;
    const g = this.geo;
    const ground = pv.cells ?? [pv.cell];
    let x = 0;
    let y = 0;
    for (const c of ground) { const p = sim.cellCenter(c); x += p.x / ground.length; y += p.y / ground.length; }
    const facing = pv.facing ?? 'S';
    const view = limbView(g, facing);
    const { side, mirror } = limbSideOf(art, view.back, view.mirror);
    const n = ground.length;
    const size = limbSizeFor(pv.family!, n, facing);
    const h = this.heightOf(sim, ground[0]);
    const step = FACING_STEP[facing];
    const p = n === 2
      ? project(g, x - step[0] * g.cell * LONG_BACK, y - step[1] * g.cell * LONG_BACK, h)
      : project(g, x, y, h);
    const plated = art.plate ? this.plateOnBoard(sim, ground, h) : null;
    const width = plated ? plated.width : 2 * g.a * LIMB_FILL * LIMB_SCALE * size;
    const scale = width / (side.body * art.frame);
    const s = this.placeGhost;
    s.texture = atlas.frame(side.anims.idle.start, art.frame, art.cols);
    s.anchor.set(side.anchor[0], side.anchor[1]);
    s.scale.set(mirror ? -scale : scale, scale);
    s.position.set(plated ? plated.x : p.x, plated ? plated.y : p.y);
    s.alpha = pv.valid ? 0.8 : 0.4;
    s.tint = pv.valid ? 0xffffff : 0xff8070;
    s.visible = true;
  }


  private wallGhosts: Sprite[] = [];
  private syncWallGhost(sim: Sim, pv: PlacementPreview | null, found: ReturnType<typeof this.art.limbs.get>): void {
    const cells = pv ? (pv.cells ?? [pv.cell]) : [];
    while (this.wallGhosts.length < cells.length) { const sp = new Sprite(); this.world.addChild(sp); this.wallGhosts.push(sp); }
    this.wallGhosts.forEach((sp, i) => { sp.visible = i < cells.length; });
    if (!pv || !found || !cells.length) return;
    const { art, atlas } = found;
    const g = this.geo;
    const side = art;
    // The way it lies: along its own cells; one cell, across the street the sim reads there.
    const sorted = [...cells].sort((a, b) => a - b);
    const alongX = sorted.length >= 2
      ? sorted[1] - sorted[0] === 1
      : (sim.placementFor(sorted[0], 'spine')?.facing ?? 'S') === 'E';
    const mirror = !alongX !== (g.turn % 2 === 1);
    const scale = ((g.a * WALL_ONE) / (side.body * art.frame)) * (art.size ?? 1) * (art.lift ?? 1);
    const order = sorted.map((c) => { const cc = sim.cellCenter(c); return project(g, cc.x, cc.y, this.heightOf(sim, c)); }).sort((a, b) => a.y - b.y);
    order.forEach((q, i) => {
      const sp = this.wallGhosts[i];
      sp.texture = atlas.frame(side.anims.idle.start, art.frame, art.cols);
      sp.anchor.set(side.anchor[0], side.anchor[1]);
      sp.scale.set(mirror ? -scale : scale, scale);
      sp.position.set(q.x, q.y);
      sp.alpha = pv.valid ? 0.75 : 0.35;
      sp.tint = pv.valid ? 0xffffff : 0xff8070;
      sp.visible = true;
    });
  }
  /** A cell of a shaped limb's ground, outlined (its picture is a placeholder until its own art is drawn). */
  protected drawFootprintCell(_g: Graphics, sim: Sim, cell: number): void {
    const p = this.tileOf(sim, cell, this.heightOf(sim, cell));
    const g = this.geo;
    this.marksG.poly([
      (p.x + g.a) / K, p.y / K, (p.x + 2 * g.a) / K, (p.y + g.b) / K,
      (p.x + g.a) / K, (p.y + 2 * g.b) / K, p.x / K, (p.y + g.b) / K,
    ]).fill({ color: 0xffe08a, alpha: 0.12 }).stroke({ width: 1.2, color: 0xffe08a, alpha: 0.75 });
  }

  /**
   * The district being placed (Nov 22 2026), drawn over the smoke where it would stand: its blocks as raised boxes at
   * the storeys they would take, its streets sunk dark, green where it can go and red where it cannot; each mouth lit
   * by what it meets (green: joins a street, red: runs into a wall, amber: a new gate); every slot it fits as it is
   * turned now outlined green, the ones it fits only turned another way outlined faint amber.
   */
  protected drawDistrictGhost(_g: Graphics, sim: Sim, gh: DistrictGhost): void {
    const m = this.marksG;
    const g = this.geo;
    const px = sim.cfg.cellPx;
    const sx = sim.map.slotsX;
    const pt = (x: number, y: number, up = 0) => { const q = project(g, x * px, y * px, up); return [q.x / K, q.y / K]; };
    const outline = (slot: number, inset: number) => {
      const x0 = (slot % sx) * PLATE + inset;
      const y0 = Math.floor(slot / sx) * PLATE + inset;
      const x1 = x0 + PLATE - 2 * inset;
      const y1 = y0 + PLATE - 2 * inset;
      return [...pt(x0, y0), ...pt(x1, y0), ...pt(x1, y1), ...pt(x0, y1)];
    };
    const pulse = 0.55 + 0.35 * Math.sin(this.pulse * 3);
    for (const slot of gh.fits) {
      if (slot === gh.slot) continue;
      m.poly(outline(slot, 0.15)).fill({ color: 0x9ad068, alpha: 0.22 * pulse }).stroke({ width: 3.2, color: 0xc8ff80, alpha: 0.4 + 0.6 * pulse });
    }
    for (const slot of gh.fitsTurned) {
      if (slot === gh.slot) continue;
      m.poly(outline(slot, 0.3)).fill({ color: 0xe0b050, alpha: 0.06 }).stroke({ width: 1.6, color: 0xe0b050, alpha: 0.6 });
    }
    if (gh.slot === null) return;
    const ok = gh.ok;
    const ox = (gh.slot % sx) * PLATE;
    const oy = Math.floor(gh.slot / sx) * PLATE;
    if (gh.free) {
      const top = ok ? 0xa8d878 : 0xe07a68;
      const side = ok ? 0x4c7a30 : 0x8a2a20;
      const street = ok ? 0x22301a : 0x301612;
      // Nearest last: by the screen depth of each cell's middle.
      const order: Array<{ x: number; y: number; d: number }> = [];
      for (let y = 0; y < PLATE; y++) for (let x = 0; x < PLATE; x++) order.push({ x, y, d: project(g, (ox + x + 0.5) * px, (oy + y + 0.5) * px).y });
      order.sort((a, b) => a.d - b.d);
      for (const { x, y } of order) {
        const ch = gh.rows[y][x];
        const X = ox + x;
        const Y = oy + y;
        if (ch === '.' || ch === 'P') {
          m.poly([...pt(X, Y), ...pt(X + 1, Y), ...pt(X + 1, Y + 1), ...pt(X, Y + 1)]).fill({ color: street, alpha: 0.72 });
          continue;
        }
        const h = Math.max(1, gh.heights?.[y * PLATE + x] ?? (ch === 'B' ? 3 : ch === 'A' ? 2 : 1)) * 0.8;
        const corners: Array<[number, number]> = [[X, Y], [X + 1, Y], [X + 1, Y + 1], [X, Y + 1]];
        // The four sides, farthest first, then the roof.
        const faces = corners.map((c, i) => {
          const n = corners[(i + 1) % 4];
          return { poly: [...pt(c[0], c[1]), ...pt(n[0], n[1]), ...pt(n[0], n[1], h), ...pt(c[0], c[1], h)], d: (pt(c[0], c[1])[1] + pt(n[0], n[1])[1]) / 2 };
        }).sort((a, b) => a.d - b.d);
        for (const f of faces) m.poly(f.poly).fill({ color: side, alpha: 0.8 });
        m.poly([...pt(X, Y, h), ...pt(X + 1, Y, h), ...pt(X + 1, Y + 1, h), ...pt(X, Y + 1, h)])
          .fill({ color: top, alpha: 0.78 }).stroke({ width: 0.6, color: 0x10140a, alpha: 0.35 });
      }
    }
    m.poly(outline(gh.slot, 0)).stroke({ width: 3, color: ok ? 0xc8f090 : 0xff6050, alpha: 0.95 });
    // The mouths: what each meets.
    for (const e of gh.edges) {
      if (e.fit === 'walls' || e.fit === 'free') continue;
      const color = e.fit === 'joins' ? 0xc8ff80 : e.fit === 'clash' ? 0xff3a28 : 0xf0c050;
      for (const [cx, cy] of mouthCellsOf(e.edge)) {
        const X = ox + cx;
        const Y = oy + cy;
        m.poly([...pt(X + 0.15, Y + 0.15), ...pt(X + 0.85, Y + 0.15), ...pt(X + 0.85, Y + 0.85), ...pt(X + 0.15, Y + 0.85)])
          .fill({ color, alpha: 0.95 }).stroke({ width: 1.5, color: 0x0a0806, alpha: 0.8 });
      }
      if (e.fit === 'clash') {
        // A cross over the wrong edge, so the eye finds it.
        const [ax, ay] = mouthCellsOf(e.edge)[0];
        const X = ox + ax + (e.edge === 'n' || e.edge === 's' ? 1 : 0.5);
        const Y = oy + ay + (e.edge === 'n' || e.edge === 's' ? 0.5 : 1);
        m.moveTo(...(pt(X - 0.9, Y - 0.9, 1.5) as [number, number])).lineTo(...(pt(X + 0.9, Y + 0.9, 1.5) as [number, number])).stroke({ width: 4, color: 0xff3a28, alpha: 0.95 });
        m.moveTo(...(pt(X + 0.9, Y - 0.9, 1.5) as [number, number])).lineTo(...(pt(X - 0.9, Y + 0.9, 1.5) as [number, number])).stroke({ width: 4, color: 0xff3a28, alpha: 0.95 });
      }
    }
  }

  protected drawPreviewCell(_g: Graphics, sim: Sim, cell: number, ok: boolean): void {
    const p = this.tileOf(sim, cell, this.heightOf(sim, cell));
    const g = this.geo;
    this.marksG.poly([
      (p.x + g.a) / K, p.y / K, (p.x + 2 * g.a) / K, (p.y + g.b) / K,
      (p.x + g.a) / K, (p.y + 2 * g.b) / K, p.x / K, (p.y + g.b) / K,
    ]).fill({ color: ok ? 0x76b04a : 0xb03a2a, alpha: 0.45 }).stroke({ width: 1, color: ok ? 0xc8f090 : 0xff8070, alpha: 0.9 });
  }

  /**
   * A crown's shelter on the iso board: the ring on the ground (the aim layer is in board px, as the reach is), and a gold
   * ring at the foot of every limb inside it (the marks layer, limb to limb as drawEffectLinks).
   */
  protected override drawCrownReach(_g: Graphics, sim: Sim, t: Tower, hot: boolean): void {
    this.aimG.circle(t.pos.x, t.pos.y, ROYAL.crownRadius).fill({ color: CROWN_GOLD, alpha: hot ? 0.1 : 0.05 })
      .stroke({ width: hot ? 2 : 1.5, color: CROWN_GOLD, alpha: hot ? 0.9 : 0.55 });
    for (const u of crownCovers(sim, t)) {
      const p = this.onGround(sim, u.pos.x, u.pos.y);
      this.marksG.circle(p.x / K, (p.y - this.geo.a * 0.5) / K, 18).stroke({ width: 2, color: CROWN_GOLD, alpha: 0.9 });
    }
  }

  /** What a limb affects, drawn limb to limb (they stand on roofs, not on the street). */
  protected drawEffectLinks(_g: Graphics, sim: Sim, t: Tower): void {
    const spec = towerSpec(t.family);
    const links = sim.effectLinks(t);
    const at = (u: Tower) => {
      const p = this.onGround(sim, u.pos.x, u.pos.y);
      return { x: p.x / K, y: (p.y - this.geo.a * 0.5) / K };
    };
    const m = this.marksG;
    const me = at(t);
    if (spec.engine) {
      const col = ({ funnel: 0xffd060, amplify: 0xff80c8, mosaic: 0x70e8c8, twin: 0xa8a0ff, tap: 0xc070a0, mitosis: 0x98e070, capacitor: 0x80c8ff, boomerang: 0xffc050, press: 0x4fd0c8, reliquary: 0xf0e8c8 } as Record<string, number>)[spec.engine.kind] ?? 0xffffff;
      if (spec.engine.gather !== undefined) {
        const s = towerStats(t);
        this.aimG.circle(t.pos.x, t.pos.y, spec.engine.gather * s.reach + (s.aoe - spec.aoe)).stroke({ width: 1, color: col, alpha: 0.4 });
      }
      for (const u of links.sources) {
        const p = at(u);
        m.moveTo(p.x, p.y).lineTo(me.x, me.y).stroke({ width: 1.5, color: col, alpha: 0.75 });
        m.circle(p.x, p.y, 17).stroke({ width: 1.2, color: col, alpha: 0.6 });
      }
      for (const u of links.targets) {
        const p = at(u);
        m.moveTo(me.x, me.y).lineTo(p.x, p.y).stroke({ width: 3.5, color: col, alpha: 0.9 });
        m.circle(p.x, p.y, 22 + Math.sin(this.pulse * 3) * 2).stroke({ width: 2.5, color: col, alpha: 0.95 });
      }
      return;
    }
    if (t.family === 'choir' || t.family === 'ward') {
      const col = t.family === 'choir' ? 0xc8a0f0 : 0x9fc4ff;
      this.aimG.circle(t.pos.x, t.pos.y, sim.auraOf(t).radius).stroke({ width: 1, color: col, alpha: 0.45 });
      for (const u of links.targets) { const p = at(u); m.circle(p.x, p.y, 20).stroke({ width: 2, color: col, alpha: 0.85 }); }
    }
  }

  // ------------------------------------------------------------ units

  /**
   * A red ring at the feet of an enemy that is eating the core, pulsing (steady with reduce motion or flashes). It is
   * drawn over the sprites (the marks layer, as the hit marks are): an eater stands at the core's foot, where the core's
   * picture covers the ground. White when the limb in hand would reach it, so where to put the limb shows before the click.
   */
  private eaterRing(e: Enemy, p: Pt, reach: { x: number; y: number; r: number } | null): void {
    const html = document.documentElement.classList;
    const still = html.contains('reduce-motion') || html.contains('reduce-flashes');
    const pulse = still ? 1 : 0.6 + 0.4 * Math.sin(performance.now() / 160);
    const covered = !!reach && Math.hypot(e.pos.x - reach.x, e.pos.y - reach.y) <= reach.r;
    const rx = (this.geo.a / K) * 0.8;
    const ry = rx * 0.5;
    const x = p.x / K;
    const y = p.y / K;
    this.marksG.ellipse(x, y, rx + 1.5, ry + 1.5).stroke({ width: 4, color: 0x1a0606, alpha: 0.5 });
    this.marksG.ellipse(x, y, rx, ry).stroke({ width: covered ? 3 : 2.5, color: covered ? 0xffffff : 0xff3b2f, alpha: covered ? 1 : pulse });
    if (covered) this.marksG.ellipse(x, y, rx + 5, ry + 3).stroke({ width: 2, color: 0xff3b2f, alpha: 0.85 });
  }

  private syncUnits(sim: Sim, dt: number): void {
    const g = this.geo;
    // The core's eaters: forget the old ones; and the reach of a limb in hand, which lights the rings it would cover.
    for (const [id, at] of this.coreEaters) if (sim.time - at > CORE_EATER_S) this.coreEaters.delete(id);
    let reach: { x: number; y: number; r: number } | null = null;
    const pv = this.preview;
    if (this.coreEaters.size && pv?.kind === 'tower' && pv.family) {
      const cells = pv.cells ?? [pv.cell];
      const cs = cells.map((c) => sim.cellCenter(c));
      reach = {
        x: cs.reduce((n, c) => n + c.x, 0) / cs.length, y: cs.reduce((n, c) => n + c.y, 0) / cs.length,
        r: sim.previewStats(pv.family, cells, pv.facing, pv.pips ?? sim.pendingPips).range,
      };
    }
    for (const e of sim.enemies) {
      const spec = enemySpec(e.kind);
      if (spec.fixed) continue; // a field station or turret: drawn as a building (syncStations)
      const r = ENEMY_SIZE[e.kind];
      const air = sim.isAirborne(e);
      const up = air ? FLY_UP : this.heightAt(sim, e.pos.x, e.pos.y);
      const p = project(g, e.pos.x, e.pos.y, up);
      const ate = this.coreEaters.get(e.id);
      if (ate !== undefined && sim.time - ate <= CORE_EATER_S) this.eaterRing(e, p, reach);
      const found = this.art.units.get(e.kind);
      if (air) this.groundG.circle(e.pos.x, e.pos.y, r * 0.9).fill({ color: 0x000000, alpha: 0.28 });
      if (e.burrowed && !found?.art.anims.states?.burrowed) {
        // Underground: only a travelling mound of broken street (drawn, when it has no picture of its own).
        this.groundG.circle(e.pos.x, e.pos.y, r + 3).fill({ color: 0x3a2c18, alpha: 0.85 });
        this.groundG.circle(e.pos.x - 2, e.pos.y - 2, r).fill({ color: 0x6b573a, alpha: 0.9 });
      }
      if (!found) {
        this.plain.units++;
        const col = CASTE_COLORS[spec.caste];
        this.marksG.circle(p.x / K, p.y / K - r, r + 1.5).fill({ color: 0x0d0805, alpha: 0.85 });
        this.marksG.circle(p.x / K, p.y / K - r, r).fill(col);
        this.unitMarks(sim, e, p.x / K, p.y / K - r, r);
        continue;
      }
      const { art } = found;
      let v = this.units.get(e.id);
      // A unit promoted into another kind is drawn as that kind from now on.
      if (v && v.art !== art) { v.sprite.destroy(); v.ghost.destroy(); v.shade.destroy(); this.units.delete(e.id); v = undefined; }
      if (!v) {
        const sprite = new Sprite();
        const ghost = new Sprite();
        for (const s of [sprite, ghost]) s.anchor.set(art.anchor[0], art.anchor[1]);
        ghost.alpha = GHOST_ALPHA;
        const shade = new Sprite(this.shade());
        shade.anchor.set(0.5, 0.5);
        this.sorted.addChild(shade, sprite);
        this.ghosts.addChild(ghost);
        // It starts out facing the way the street leads.
        const next = sim.flowNextOf(sim.cellAt(e.pos.x, e.pos.y));
        const to = next >= 0 ? sim.cellCenter(next) : sim.core;
        const first = headingOf(g, to.x - e.pos.x, to.y - e.pos.y);
        v = { sprite, ghost, art, heading: first, want: first, wantFor: 0, last: { ...e.pos }, phase: (e.id * 0.618) % 1, attackT: 0, seen: 0, shade, ent: e, unit: found, fx: newFx(e, art), scale0: 1 };
        this.units.set(e.id, v);
      }
      v.seen = this.frameNo;
      v.ent = e;

      const dx = e.pos.x - v.last.x;
      const dy = e.pos.y - v.last.y;
      const moved = Math.hypot(dx, dy);
      v.last = { ...e.pos };
      const attacking = (e.targetId !== null && e.targetId !== undefined) || !!e.deployed || !!e.flameTo;
      if (moved > 0.02) {
        // A new heading has to hold for a moment before it is taken: no flicker at a corner.
        const h = headingOf(g, dx, dy);
        if (h === v.want) v.wantFor += dt; else { v.want = h; v.wantFor = 0; }
        if (v.want !== v.heading && v.wantFor >= 0.12) v.heading = v.want;
        // The legs keep time with the ground covered, so feet do not slide.
        const clip0 = art.anims.walk[viewOf(v.heading).view];
        const loopDist = Math.max(8, spec.speed * ((clip0?.count ?? 12) / (clip0?.fps ?? 12)));
        v.phase = (v.phase + moved / loopDist) % 1;
      } else if (attacking) {
        const s = e.flameTo ?? this.targetOf(sim, e);
        if (s) v.heading = headingOf(g, s.x - e.pos.x, s.y - e.pos.y);
      }
      const { view, mirror } = viewOf(v.heading);
      const walk = art.anims.walk[view] ?? art.anims.walk.SW ?? Object.values(art.anims.walk)[0]!;
      const strike = attacking ? art.anims.attack?.[view] : undefined;
      // The state the sim holds it in, when there is a picture of it (drawn toward the lower left, mirrored by heading).
      const states = art.anims.states;
      // A skin it walks in (the carapace lord's shell cracked, then gone) stands in for its frozen state picture.
      const skin = skinOf(art, e, view, spec.hitShield);
      const stripped = e.kind === 'carapace' && e.hitShield !== undefined && e.hitShield <= 0 && !skin;
      const state = !states ? undefined
        : e.burrowed ? states.burrowed
          : !air && (e.groundedUntil ?? 0) > sim.time ? states.grounded
            : stripped ? states.stripped
              : e.carrying || (e.stole ?? 0) > 0 ? states.carrying
                : undefined;
      // What happened to it since the last frame (read from the sim, never written to it): struck, fired, promoted.
      observe(v.fx, e, dt, e.kind, attacking);
      if (strike) v.attackT += dt; else v.attackT = 0;
      const period = strike && spec.rate > 0 ? 1 / spec.rate : strike ? strike.count / strike.fps : 1;
      const pick = choose(art, view, v.fx, {
        state, deployed: e.deployed ? states?.deployed : undefined, walk, skin, strike, phase: v.phase, attackT: v.attackT, period,
      });
      const tex = this.unitFrame(found, pick.clip, pick.at);
      const braced = pick.clip === art.anims.braced?.[view] || pick.clip === art.anims.braced?.SW;
      v.gun = braced ? { clip: 'braced', view: 'SW' } : pick.clip === states?.deployed ? { clip: 'deployed', view: 'SW' }
        : pick.clip === strike ? { clip: 'attack', view } : { clip: 'walk', view };
      const scale = ((2 * r * UNIT_PX) / (art.body * art.frame)) * (BOSS_SCALE[e.kind] ?? 1) * (pick.clip.scale ?? 1);
      const anchor = pick.clip.anchor ?? art.anchor;
      v.scale0 = scale / (pick.clip.scale ?? 1);
      // A burrowed unit with a picture of its mound is seen as that mound; without one, not at all.
      const hidden = (!!e.burrowed && !state) || (sim.isCloaked(e) && !sim.isRevealed(e));
      // A state is drawn once, toward the lower left: it is mirrored when the unit faces right, as the views are.
      const stateMirror = mirror;
      for (const s of [v.sprite, v.ghost]) {
        s.texture = tex;
        s.anchor.set(anchor[0], anchor[1]);
        s.position.set(p.x, p.y);
        s.scale.set(stateMirror ? -scale : scale, scale);
        s.visible = !hidden;
      }
      v.ghost.visible = !hidden && !e.burrowed;
      v.sprite.zIndex = depth(g, e.pos.x, e.pos.y) * 100 + (air ? 400 : 50);
      if (e.kind === 'flametrooper' && v.sprite.visible) {
        const s = v.sprite;
        const ground = project(g, e.pos.x, e.pos.y, this.heightAt(sim, e.pos.x, e.pos.y));
        const to = e.flameTo ? project(g, e.flameTo.x, e.flameTo.y, this.heightAt(sim, e.flameTo.x, e.flameTo.y)) : null;
        this.throwers.push({
          id: e.id, pos: { x: s.position.x, y: s.position.y }, anchor: { x: s.anchor.x, y: s.anchor.y }, scaleX: s.scale.x, scaleY: s.scale.y,
          frame: art.frame, view, at: pick.clip === strike ? pick.at : null,
          // The stream runs low over the ground, at about the height the nozzle is held.
          to: to ? { x: to.x, y: to.y - r * UNIT_PX * 0.35 } : null, ground, z: v.sprite.zIndex, k: (g.a * Math.SQRT2) / g.cell,
        });
      }
      // It stands ON the ground: a soft shadow under its feet (a flier's is drawn on the ground below it).
      const onGround = project(g, e.pos.x, e.pos.y, this.heightAt(sim, e.pos.x, e.pos.y));
      const sw = 2 * r * UNIT_PX * 1.25;
      v.shade.position.set(onGround.x, onGround.y);
      v.shade.width = sw;
      v.shade.height = sw * (g.b / g.a);
      v.shade.zIndex = v.sprite.zIndex - 1;
      v.shade.visible = !air && !hidden && !e.burrowed;
      v.shade.alpha = 0.85;
      // Struck: a pale red flash for the first moment of the flinch (every unit, with a flinch clip or not).
      v.sprite.tint = v.fx.hitT < 0.09 && !CALM.flashes ? 0xffb4a4 : sim.isCloaked(e) ? 0xd8b0ff : 0xffffff;
      this.unitMarks(sim, e, p.x / K, (p.y - r * UNIT_PX * 0.9) / K, r, v.sprite.zIndex);
      this.unitMoments(e, v.fx, p.x / K, (p.y - r * UNIT_PX * 0.9) / K, r, !!art.anims['walk-stripped']);
    }
    for (const [id, v] of this.units) {
      if (v.seen === this.frameNo) continue;
      // Eaten: gone with hp left, a Maw's tongue on it. It rides the tongue to the mouth (never just vanishes).
      if (v.ent.hp > 0 && this.eaten(sim, id, v)) {
        v.ghost.destroy();
        v.shade.destroy();
        this.units.delete(id);
        continue;
      }
      v.ghost.destroy();
      this.units.delete(id);
      // Gone with no hp left: it died, and falls where it stood (then lies there as the sim's corpse).
      if (v.ent.hp <= 0) {
        const { view, mirror } = viewOf(v.heading);
        const clip = v.art.anims.death?.[view] ?? v.art.anims.death?.SW ?? null;
        const air = sim.isAirborne(v.ent);
        this.dying.push({
          sprite: v.sprite, shade: v.shade, art: v.art, clip, t: 0, unit: v.unit, scale: v.scale0,
          unitId: id, kind: v.ent.kind, x: v.ent.pos.x, y: v.ent.pos.y, air,
          up: air ? FLY_UP : this.heightAt(sim, v.ent.pos.x, v.ent.pos.y), mirror, prog: 0, extras: [],
        });
      } else {
        v.sprite.destroy();
        v.shade.destroy();
      }
    }
    this.syncDying(sim, dt);
    this.drawBroodlings(sim, dt);
    this.syncShelters(sim);
    this.syncStations(sim);
    this.cladBlocks(sim);
    this.drawCreepCare(sim);
    for (const [id, v] of this.allyViews) {
      if (v.seen === this.frameNo) continue;
      v.sprite.destroy();
      v.shade.destroy();
      this.allyViews.delete(id);
    }
  }

  /** Where the Maws' mouths and their targets are now, for their tongues (src/render/mawTongue.ts). */
  private tongueView(sim: Sim): TongueView {
    return {
      mouth: (towerId) => {
        const t = sim.towers.find((x) => x.id === towerId);
        const v = this.limbs.get(towerId);
        if (!t || !v || !v.sprite.visible) return null;
        const side = v.back && v.art.back ? v.art.back : v.art;
        const size = Math.abs(v.sprite.scale.y) * v.art.frame * side.body;
        const m = this.mouthOf(sim, t.pos, { family: 'maw' });
        // From the front, the inside of its mouth on the frame drawn now: the tongue grows from its throat
        // and is cut to its gape (src/render/mawMouth.ts), placed as its picture is drawn (mirrored, sized, risen).
        const inside = v.back ? null : mawMouthFrame(v.fireFrame);
        const s = v.sprite;
        const F = v.art.frame;
        const place = (q: [number, number]) => ({ x: s.position.x + (q[0] - s.anchor.x) * F * s.scale.x, y: s.position.y + (q[1] - s.anchor.y) * F * s.scale.y });
        return {
          x: m ? m.x : v.sprite.x, y: m ? m.y : v.sprite.y - size * 0.45, size, back: v.back, z: v.sprite.zIndex,
          ...(inside ? { throat: place(inside.throat), gape: inside.gape.map(place) } : {}),
        };
      },
      body: (unitId) => {
        const u = this.units.get(unitId);
        if (!u || !u.sprite.visible) return null;
        const r = ENEMY_SIZE[u.ent.kind];
        return { x: u.sprite.x, y: u.sprite.y - r * UNIT_PX * 0.9, z: u.sprite.zIndex };
      },
    };
  }

  /**
   * A unit gone with hp left: eaten by a Maw whose tongue is on it (or, eaten beside it by a Maw that just
   * struck, one the tongue reaches for now). Its sprite is handed to the tongue, in its flinch, facing the
   * mouth. False when no Maw took it: it left some other way.
   */
  private eaten(sim: Sim, id: number, v: UnitView): boolean {
    const e = v.ent;
    let maw = sim.towers.find((t) => t.family === 'maw' && t.lastTargetId === id && this.tongues.aimedAt(id));
    if (!maw) {
      maw = this.mawStruck.find((t) => Math.hypot(t.pos.x - e.pos.x, t.pos.y - e.pos.y) <= towerStats(t).range + 10);
      if (!maw) return false;
      // The unit is still in this.units: its body can be found for the new tongue.
      this.tongues.strike(maw.id, id, this.tongueView(sim));
    }
    const { view, mirror } = viewOf(headingOf(this.geo, maw.pos.x - e.pos.x, maw.pos.y - e.pos.y));
    const clip = v.art.anims.hit?.[view] ?? v.art.anims.hit?.SW ?? v.art.anims.walk[view] ?? v.art.anims.walk.SW ?? Object.values(v.art.anims.walk)[0];
    if (clip) {
      v.sprite.texture = this.unitFrame(v.unit, clip, Math.floor(clip.count * 0.45));
      const a = clip.anchor ?? v.art.anchor;
      v.sprite.anchor.set(a[0], a[1]);
      const k = v.scale0 * (clip.scale ?? 1);
      v.sprite.scale.set(mirror ? -k : k, k);
    }
    v.sprite.tint = 0xffffff;
    v.sprite.visible = true;
    return this.tongues.take(id, v.sprite, ENEMY_SIZE[e.kind] * UNIT_PX * 0.9);
  }

  /**
   * The fallen: each plays its fall once, then lies as the sim's corpse until the creep digests it (it sinks,
   * darkens and fades while src/render/corpseFx.ts draws the veins and bubbles), or until it is folded into its
   * cell's heap. A corpse the renderer never saw fall (a heap, a body past the frame) is laid down as its last
   * fall frame. Everything is placed again every frame, so the dead stay put when the camera turns.
   */
  private syncDying(sim: Sim, dt: number): void {
    const t0 = performance.now();
    const g = this.geo;
    const byId = new Map(sim.corpses.map((c) => [c.id, c]));
    const claimed = new Set<number>();
    for (const d of this.dying) {
      if (d.corpseId === undefined && !d.lost) {
        const c = sim.corpses.find((x) => x.unitId === d.unitId);
        if (c) d.corpseId = c.id; else d.lost = true;
      }
      if (d.corpseId !== undefined) claimed.add(d.corpseId);
    }
    for (const c of sim.corpses) {
      if (claimed.has(c.id) || this.units.has(c.unitId)) continue;
      const d = this.layBody(sim, c.kind, c.unitId, c.pos.x, c.pos.y, (c.id & 1) === 1);
      if (!d) continue;
      d.corpseId = c.id;
      this.dying.push(d);
    }
    const core = project(g, sim.core.x, sim.core.y, this.heightAt(sim, sim.core.x, sim.core.y));
    const views: BodyView[] = [];
    const keep: Dying[] = [];
    const fall = BALANCE.corpseFallSeconds;
    const melt = BALANCE.corpseDigestSeconds;
    for (const d of this.dying) {
      d.t += dt;
      const falling = d.clip ? d.clip.count / d.clip.fps : 0;
      if (d.clip) {
        const f = Math.min(d.clip.count - 1, Math.floor(d.t * d.clip.fps));
        d.sprite.texture = this.unitFrame(d.unit, d.clip, f);
        // A fall cut with a bigger window than the walk (a flier falling to the ground) keeps the walk's size and feet.
        const a = d.clip.anchor ?? d.art.anchor;
        d.sprite.anchor.set(a[0], a[1]);
      }
      const c = d.corpseId !== undefined ? byId.get(d.corpseId) : undefined;
      let alpha = 1;
      if (d.lost) {
        // No corpse for it (should not happen any more): it fades where it stood.
        const gone = d.t - falling - LIE_STILL;
        alpha = gone <= 0 ? 1 : Math.max(0, 1 - gone / FADE);
      } else if (c) {
        // Eased toward the sim's own progress (it moves in 10 Hz steps).
        const want = c.digest === undefined ? 0 : Math.max(0, Math.min(1, (c.digest - fall) / melt));
        d.prog += (want - d.prog) * Math.min(1, dt * 10);
      } else {
        // Its corpse is gone: digested (it was nearly dissolved) or folded into a heap (it fades out).
        if (d.out === undefined) {
          d.out = 0;
          if (d.prog > 0.4) {
            const p = project(g, d.x, d.y, this.heightAt(sim, d.x, d.y));
            this.corpseFx.arrive(p.x, p.y, this.bodyCaste.get(d.corpseId!) ?? null, core);
          }
        }
        d.out += dt;
        d.prog = Math.min(1, d.prog + dt * 3);
        alpha = Math.max(0, 1 - d.out / 0.35);
      }
      if (c) this.bodyCaste.set(c.id, mainCaste(c.meat));
      const p = d.prog;
      // It sinks into the creep, spreads a little, darkens to the creep's red and fades over the last of it.
      const k = d.scale * (d.clip?.scale ?? 1);
      const sx = d.mirror ? -1 : 1;
      d.sprite.scale.set(sx * k * (1 + 0.15 * p), k * (1 - 0.6 * p));
      d.sprite.tint = lerpColor(0xffffff, 0x7a2024, Math.min(1, p * 1.6));
      alpha *= p < 0.6 ? 1 : Math.max(0, 1 - (p - 0.6) / 0.4);
      const gh = (d.gh ??= this.heightAt(sim, d.x, d.y));
      const up = d.t < falling || d.air ? d.up : gh;
      const at = project(g, d.x, d.y, up);
      d.sprite.position.set(at.x, at.y);
      d.sprite.alpha = alpha;
      d.sprite.zIndex = depth(g, d.x, d.y) * 100 + 40;
      const ground = project(g, d.x, d.y, gh);
      d.shade.position.set(ground.x, ground.y);
      d.shade.alpha = 0.85 * alpha * (1 - p);
      d.shade.zIndex = d.sprite.zIndex - 1;
      d.shade.visible = true;
      // A heap: its other bodies around it, darker.
      const more = c?.heap ? Math.min(3, c.heap - 1) : 0;
      while (d.extras.length < more) {
        const kinds = c?.kinds ?? [d.kind];
        const kind = kinds[(d.extras.length + 1) % kinds.length];
        const s = this.bodySprite(kind, (d.extras.length & 1) === 0);
        if (!s) break;
        this.sorted.addChild(s.sprite);
        d.extras.push(s.sprite);
      }
      d.extras.forEach((s, i) => {
        const ox = [-5, 6, 1][i] ?? 0;
        const oy = [3, 2, -4][i] ?? 0;
        const q = project(g, d.x + ox, d.y + oy, gh);
        s.position.set(q.x, q.y);
        s.alpha = alpha;
        s.tint = lerpColor(0xb4a6a6, 0x7a2024, Math.min(1, p * 1.6));
        s.zIndex = d.sprite.zIndex - 2 + (oy > 0 ? 3 : 0);
        const kk = Math.abs(s.scale.y) || 1;
        s.scale.y = Math.sign(s.scale.y) * kk;
      });
      if (alpha <= 0) {
        d.sprite.destroy(); d.shade.destroy();
        for (const s of d.extras) s.destroy();
        if (d.corpseId !== undefined) this.bodyCaste.delete(d.corpseId);
        continue;
      }
      if (c) {
        const size = 2 * ENEMY_SIZE[d.kind] * UNIT_PX * (1 + (c.heap ? 0.4 : 0));
        views.push({ id: c.id, x: ground.x, y: ground.y, size, prog: p, digesting: c.digest !== undefined, caste: this.bodyCaste.get(c.id) ?? null });
      }
      keep.push(d);
    }
    this.dying = keep;
    this.corpseFx.draw(views, core, this.fxView(sim).scale, dt);
    // What the dead cost a frame (ms, smoothed; the beats read it).
    this.bodyMs += (performance.now() - t0 - this.bodyMs) * 0.1;
  }

  /** A dead body's picture: the last frame of its kind's fall, sized as the kind is on the board. */
  private bodySprite(kind: EnemyKind, mirror: boolean): { sprite: Sprite; clip: Clip | null; unit: LoadedUnit; scale: number } | null {
    const found = this.art.units.get(kind);
    if (!found) return null;
    const { art } = found;
    const clip = art.anims.death?.SW ?? null;
    const sprite = new Sprite();
    if (clip) sprite.texture = this.unitFrame(found, clip, clip.count - 1);
    const a = clip?.anchor ?? art.anchor;
    sprite.anchor.set(a[0], a[1]);
    const scale = ((2 * ENEMY_SIZE[kind] * UNIT_PX) / (art.body * art.frame)) * (BOSS_SCALE[kind] ?? 1);
    const k = scale * (clip?.scale ?? 1);
    sprite.scale.set(mirror ? -k : k, k);
    return { sprite, clip, unit: found, scale };
  }

  /** Lay down a body the renderer did not see fall: already lying, its fall done. */
  private layBody(sim: Sim, kind: EnemyKind, unitId: number, x: number, y: number, mirror: boolean): Dying | null {
    const b = this.bodySprite(kind, mirror);
    if (!b) return null;
    const shade = new Sprite(this.shade());
    shade.anchor.set(0.5, 0.5);
    const sw = 2 * ENEMY_SIZE[kind] * UNIT_PX * 1.25;
    shade.width = sw;
    shade.height = sw * (this.geo.b / this.geo.a);
    this.sorted.addChild(shade, b.sprite);
    const t = b.clip ? b.clip.count / b.clip.fps + 1 : 1;
    return {
      sprite: b.sprite, shade, art: b.unit.art, clip: b.clip, t, unit: b.unit, scale: b.scale,
      unitId, kind, x, y, up: this.heightAt(sim, x, y), air: false, mirror, prog: 0, extras: [],
    };
  }

  /** Frame `at` of a unit's clip, from whichever atlas page the clip is on. */
  private unitFrame(u: LoadedUnit, clip: Clip, at: number): Texture {
    const i = clip.start + (((Math.floor(at) % clip.count) + clip.count) % clip.count);
    return (u.pages[clip.page ?? 0] ?? u.atlas).frame(i, u.art.frame, u.art.cols);
  }

  /**
   * What is drawn in code with a unit's moments (src/render/unitAnim.ts): chips of its shell flying
   * off, the dust of a gun digging in, a boss's arrival and the royal's command spreading out.
   */
  private unitMoments(e: Enemy, fx: UnitFx, x: number, y: number, r: number, shellIsPicture: boolean): void {
    const g = this.marksG;
    if (shellIsPicture && fx.chipT < 0.35) {
      const k = fx.chipT / 0.35;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + e.id;
        const d = r * 0.6 + k * (r + 10);
        g.rect(x + Math.cos(a) * d - 1.2, y + Math.sin(a) * d * 0.7 - 1.2 - k * 4, 2.4, 2.4).fill({ color: 0xd9a441, alpha: 1 - k });
      }
    }
    if (fx.digT < 0.6) {
      const k = fx.digT / 0.6;
      this.groundG.ellipse(e.pos.x, e.pos.y, r * (1.2 + k * 1.6), r * (1.2 + k * 1.6)).fill({ color: 0xb8a27a, alpha: 0.45 * (1 - k) });
    }
    const boss = e.kind === 'royal' || e.kind === 'consort';
    if (boss && fx.enterT < 1.6) {
      const k = fx.enterT / 1.6;
      this.groundG.circle(e.pos.x, e.pos.y, r * (0.8 + k * 3)).stroke({ width: 3 * (1 - k) + 0.5, color: 0xf0c850, alpha: 0.9 * (1 - k) });
      this.groundG.circle(e.pos.x, e.pos.y, r * (0.4 + k * 1.8)).stroke({ width: 2, color: 0xfff0b0, alpha: 0.7 * (1 - k) });
    }
    if (boss && fx.specialT < 0.9) {
      const k = fx.specialT / 0.9;
      const reach = e.kind === 'royal' ? BALANCE.royalAuraRadius : 40;
      this.groundG.circle(e.pos.x, e.pos.y, r + k * (reach - r)).stroke({ width: 2.5, color: 0xf0c850, alpha: 0.75 * (1 - k) });
    }
  }

  /** Which kind a unit's art is (the art set is keyed by kind). */
  private kindOfArt(art: UnitArt): string {
    for (const [kind, u] of this.art.units) if (u.art === art) return kind;
    return '';
  }

  private targetOf(sim: Sim, e: Enemy): Pt | null {
    if (e.targetId === -1) return sim.core;
    if (e.targetId === null || e.targetId === undefined) return null;
    return sim.towers.find((t) => t.id === e.targetId)?.pos ?? null;
  }

  /** What is drawn ON a unit whatever it looks like: its health and what has been done to it. */
  private unitMarks(sim: Sim, e: Enemy, x: number, y: number, r: number, z?: number): void {
    const g = this.marksG;
    const s = r + 3;
    if (sim.isCloaked(e)) {
      if (!sim.isRevealed(e)) {
        g.circle(x, y, s).stroke({ width: 1.2, color: 0xcfc0e8, alpha: 0.28 + 0.12 * Math.sin(this.pulse * 3 + e.id) });
        return;
      }
      g.circle(x, y, s + 3).stroke({ width: 1.5, color: 0xd8a0ff, alpha: 0.9 });
    }
    if (e.burrowed) return;
    // What is done to it, as pictures on it (src/render/fx.ts): a web, a puff of poison, flames.
    const pics = this.fx.ready();
    const burning = e.burnUntil !== undefined && e.burnUntil > sim.time;
    const snared = e.slowUntil !== undefined && e.slowUntil > sim.time;
    const poisoned = e.poisonUntil !== undefined && e.poisonUntil > sim.time;
    // At the unit's own depth (z): a block in front of it hides what is done to it, as it hides the unit.
    if (pics) this.fx.status({ x: x * K, y: y * K }, s * K, snared, poisoned, burning, e.id, z);
    if (burning && !pics) {
      const fl = Math.abs(Math.sin(this.pulse * 7 + e.id));
      g.poly([x - 4, y - s, x, y - s - 6 - fl * 4, x + 4, y - s]).fill({ color: 0xff8a30, alpha: 0.85 });
      g.poly([x - 2, y - s, x + 1, y - s - 3 - fl * 3, x + 3, y - s]).fill({ color: 0xffe070, alpha: 0.9 });
    }
    if (e.kind === 'matron') this.groundG.circle(e.pos.x, e.pos.y, 90).stroke({ width: 1, color: 0xb890e0, alpha: 0.3 + 0.1 * Math.sin(this.pulse * 1.5) });
    if (e.kind === 'drummer') this.groundG.circle(e.pos.x, e.pos.y, r + 8 + Math.sin(this.pulse * 5) * 3).stroke({ width: 1.5, color: 0xe0a03a, alpha: 0.55 });
    // The shell is its picture (whole, cracked, gone) when it has walking skins; the ring is for when it has none.
    if (e.kind === 'carapace' && e.hitShield !== undefined && e.hitShield > 0 && !this.art.units.get('carapace')?.art.anims['walk-stripped']) {
      g.circle(x, y, s + 3).stroke({ width: 2, color: 0xe8dca0, alpha: 0.3 + 0.08 * e.hitShield });
    }
    // A carried limb: a pip over the head, unless the unit has a picture of itself carrying one.
    if (e.carrying && !this.art.units.get(e.kind)?.art.anims.states?.carrying) g.circle(x, y - s - 4, 3).fill(FAMILY_COLORS[e.carrying.family]);
    if (e.extractId !== undefined && !e.carrying) {
      const prey = sim.towers.find((t) => t.id === e.extractId);
      if (prey && Math.hypot(prey.pos.x - e.pos.x, prey.pos.y - e.pos.y) < 40) {
        const p = this.onGround(sim, prey.pos.x, prey.pos.y);
        if (pics) this.fx.tether({ x: x * K, y: y * K }, { x: p.x, y: p.y - this.geo.a * 0.5 }, this.pulse);
        else g.moveTo(x, y).lineTo(p.x / K, (p.y - this.geo.a * 0.5) / K).stroke({ width: 1.5, color: 0x4fa9a4, alpha: 0.6 + 0.3 * Math.sin(this.pulse * 6) });
      }
    }
    if (snared && !pics) g.circle(x, y, s + 1).stroke({ width: 1.5, color: 0x9cc45f, alpha: 0.8 });
    if (poisoned && !pics) {
      g.circle(x + 3, y - s - 3, 2).fill({ color: 0xb8cc55, alpha: 0.9 });
      g.circle(x - 3, y - s - 5, 1.5).fill({ color: 0xb8cc55, alpha: 0.7 });
    }
    if (e.hp < e.maxHp) this.hpArc(g, x, y - 4, s + 2, e.hp / e.maxHp);
  }

  /**
   * SCIENCE FIELD STATIONS (Oct 2 2026; DESIGN.md "SCIENCE FORWARD BASES"): a station is drawn the way the city is, on the
   * lot it stands on, in its tile set's own rendering (public/art/station/<set>/<building|active|fortified|ruin>.webp,
   * tools/art/stations.mjs); its turret on the street at its side (<set>/turret.webp). Over it: a filling ring while it
   * is being built, its stage pips and a ring for the time to its next stage, and a teal dart line when a turret or an
   * escort's battery fires. Its wreck lies where it fell until the creep digests it (its corpse).
   */
  private stationViews = new Map<number, Sprite>();
  private wreckViews = new Map<number, Sprite>();
  private stationTex = new Map<string, Texture | null | 'loading'>();
  private stationTexture(key: string): Texture | null {
    const t = this.stationTex.get(key);
    if (t === undefined) {
      this.stationTex.set(key, 'loading');
      loadArt(`station/${key}.webp`).then((tex) => this.stationTex.set(key, tex ?? null), () => this.stationTex.set(key, null));
      return null;
    }
    return t === 'loading' ? null : t;
  }
  private stationSetAt(sim: Sim, cell: number): string {
    const W = sim.cfg.gridW;
    const slot = Math.floor(Math.floor(cell / W) / PLATE) * sim.map.slotsX + Math.floor((cell % W) / PLATE);
    return this.setOfSlot(sim, slot) ?? 'suburb';
  }
  private placeStation(sim: Sim, v: Sprite, key: string, at: { x: number; y: number }, cell: number): void {
    const set = this.stationSetAt(sim, cell);
    const tex = this.stationTexture(`${set}/${key}`) ?? this.stationTexture(`suburb/${key}`);
    v.visible = !!tex;
    if (!tex) return;
    const h = sim.map.cells[cell] === CellType.Block ? sim.map.heights[cell] : 0;
    const p = project(this.geo, at.x, at.y, h);
    v.texture = tex;
    v.anchor.set(0.5, 0.94);
    const view = limbView(this.geo, 'S');
    v.scale.set(view.back ? (view.mirror ? 1 : -1) : view.mirror ? -1 : 1, 1);
    v.position.set(p.x, p.y);
    v.zIndex = (this.cellZ.get(cell) ?? (p.y * 10)) + 6;
  }
  /**
   * THE SCIENCE INSTALLATION (Collins, Oct 2 2026: "it should transform the whole square section of the wall into
   * something else, so it's very noticeable"). A station takes over its WHOLE BLOCK (Sim.stationBlock): every wall
   * face of the block that the camera sees is re-clad and every roof tile covered, laid on the block's own faces at
   * its own height (an affine map of the flat pictures of tools/art/installation.mjs onto each face and roof
   * diamond), at every camera turn; apparatus stands on its roofs and a lit entrance faces the street. While it is
   * built the cladding spreads over the block from its site (scaffold); then it stands; fortified at stage 3; the
   * wreck is the same block gutted, until the creep digests it. The block's own roof props are hidden under it.
   */
  private cladViews = new Map<string, { sig: string; sprites: Sprite[]; cells: number[] }>();
  private cladTex = new Map<string, Texture | null | 'loading'>();
  private cladTexture(id: string): Texture | null {
    const t = this.cladTex.get(id);
    if (t === undefined) {
      this.cladTex.set(id, 'loading');
      loadArt(`installation/${id}.webp`).then((tex) => this.cladTex.set(id, tex ?? null), () => this.cladTex.set(id, null));
      return null;
    }
    return t === 'loading' ? null : t;
  }
  private cladBlocks(sim: Sim): void {
    const want: Array<{ key: string; cells: number[]; site: number; state: string; done: number }> = [];
    for (const e of sim.enemies) {
      if (e.kind !== 'fieldstation' || !e.blockCells?.length) continue;
      const building = (e.buildProgress ?? 1) < 1;
      const state = building ? 'building' : (e.stationStage ?? 1) >= 3 ? 'fortified' : 'active';
      // While it is built, the cladding spreads over the block from its site.
      const done = building ? Math.max(1, Math.ceil((e.buildProgress ?? 0) * e.blockCells.length)) : e.blockCells.length;
      want.push({ key: `s${e.id}`, cells: e.blockCells, site: e.siteCell ?? e.blockCells[0], state, done });
    }
    for (const c of sim.corpses) {
      if (c.kind !== 'fieldstation') continue;
      const cells = sim.stationBlock(c.cell);
      if (cells.length) want.push({ key: `w${c.id}`, cells, site: c.cell, state: 'ruin', done: cells.length });
    }
    // A wreck smokes: dark puffs rise from its roofs and fade (Reduce motion: a still haze).
    for (const w of want) {
      if (w.state !== 'ruin') continue;
      for (const [i, cell] of w.cells.filter((_, k) => k % 3 === 0).entries()) {
        const cc = sim.cellCenter(cell);
        const top = this.onGround(sim, cc.x, cc.y);
        const h = (sim.map.heights[cell] ?? 1) * this.geo.level / K;
        for (let j = 0; j < 3; j++) {
          const ph = CALM.motion ? 0.3 + j * 0.2 : ((this.pulse * 0.25 + j / 3 + i * 0.17) % 1);
          const r = 6 + ph * 14;
          this.marksG.circle(top.x / K + Math.sin(ph * 5 + i) * 4, top.y / K - h - 4 - ph * 34, r).fill({ color: 0x9a948c, alpha: 0.5 * (1 - ph) });
        }
      }
    }
    const keep = new Set(want.map((w) => w.key));
    for (const [k, v] of this.cladViews) {
      if (keep.has(k)) continue;
      for (const sp of v.sprites) sp.destroy();
      for (const c of v.cells) { const pr = this.props.get(c); if (pr) pr.visible = true; }
      this.cladViews.delete(k);
    }
    for (const w of want) {
      const loaded = ['facade-' + w.state, 'roof-' + w.state, 'entrance', ...['dish', 'tanks', 'mast', 'module', 'crates', 'pylon'].map((x) => 'apparatus-' + x)].map((x) => this.cladTexture(x) ? 1 : 0).join('');
      const sig = `${this.turned}:${this.mapSig}:${w.state}:${w.done}:${loaded}`;
      const had = this.cladViews.get(w.key);
      if (had?.sig === sig) continue;
      if (had) for (const sp of had.sprites) sp.destroy();
      const sprites = this.buildCladding(sim, w.cells.slice(0, w.done), w.site, w.state);
      this.cladViews.set(w.key, { sig, sprites, cells: w.cells });
    }
  }
  private buildCladding(sim: Sim, cells: number[], site: number, state: string): Sprite[] {
    const g = this.geo;
    const W = sim.cfg.gridW;
    const out: Sprite[] = [];
    const facade = this.cladTexture(`facade-${state}`);
    const roofTex = this.cladTexture(`roof-${state}`);
    const entrance = state === 'ruin' || state === 'building' ? null : this.cladTexture('entrance');
    if (!facade || !roofTex) return out;
    const mine = new Set(cells);
    const door = sim.stationDoor(site);
    const doorV = door >= 0 ? viewCell(g, door % W, Math.floor(door / W)) : null;
    // A little of the tile set's light, so the dark installation still belongs to its district.
    const set = this.stationSetAt(sim, site);
    const tints = this.art.biomeArt(set)?.roofTint ?? ROOF_TINT;
    const lit = (_k: number) => lerpColour(tints[tints.length - 1] ?? 0xffffff, 0xffffff, 0.6);
    const face = (tex: Texture, x: number, y: number, dir: 1 | -1, z: number, shade: number): void => {
      const sp = new Sprite(tex);
      // Texture x (its width) runs along the face (a, dir * b); texture y (its height) straight down one level.
      sp.setFromMatrix(new Matrix(g.a / tex.width, (dir * g.b) / tex.width, 0, g.level / tex.height, x, y));
      sp.tint = shade;
      sp.zIndex = z;
      this.sorted.addChild(sp);
      out.push(sp);
    };
    let entranceDone = false;
    for (const cell of cells) {
      const v = viewCell(g, cell % W, Math.floor(cell / W));
      const vx = v.x;
      const vy = v.y;
      const h = this.heightV(sim, vx, vy);
      if (h <= 0) continue;
      const p = this.tileAt(vx, vy);
      const z = (vx + vy + 1) * 100;
      const light = lit(cell);
      // The south face (toward +view y) and the east face (toward +view x), level by level, where they show.
      const southOpen = this.heightV(sim, vx, vy + 1);
      const eastOpen = this.heightV(sim, vx + 1, vy);
      const doorSouth = !!doorV && doorV.x === vx && doorV.y === vy + 1;
      const doorEast = !!doorV && doorV.x === vx + 1 && doorV.y === vy;
      for (let l = southOpen; l < h; l++) {
        const ent = entrance && l === 0 && !entranceDone && (doorSouth || (!doorV && southOpen === 0));
        if (ent) entranceDone = true;
        face(ent ? entrance! : facade, p.x, p.y + g.b - (l + 1) * g.level, 1, z + 0.5, lerpColour(light, 0xffffff, 0.2));
      }
      for (let l = eastOpen; l < h; l++) {
        const ent = entrance && l === 0 && !entranceDone && doorEast;
        if (ent) entranceDone = true;
        face(ent ? entrance! : facade, p.x + g.a, p.y + 2 * g.b - (l + 1) * g.level, -1, z + 0.5, lerpColour(light, 0x9a9a9a, 0.35));
      }
      // The roof: the flat picture laid on the roof diamond (texture x toward the right corner, y toward the left).
      const Y = p.y - h * g.level;
      const roof = new Sprite(roofTex);
      // A hair larger than the diamond (k), round its middle, so no seam of the old roof shows between tiles.
      const k = 1.06;
      roof.setFromMatrix(new Matrix((k * g.a) / roofTex.width, (k * g.b) / roofTex.width, (-k * g.a) / roofTex.height, (k * g.b) / roofTex.height, p.x + g.a, Y + g.b - k * g.b));
      roof.tint = light;
      roof.zIndex = z + 1.5;
      this.sorted.addChild(roof);
      out.push(roof);
      // The science caste's light: a teal lift over the roof (added light), so the claimed block reads on a dark set as
      // well as a pale one; and a glowing teal line round its roofline where the block ends (the edge of what is theirs).
      if (state !== 'building' && state !== 'ruin') {
        const k2 = 1.04;
        const lift = new Graphics();
        lift.poly([p.x + g.a, Y + g.b - k2 * g.b, p.x + g.a + k2 * g.a, Y + g.b, p.x + g.a, Y + g.b + k2 * g.b, p.x + g.a - k2 * g.a, Y + g.b])
          .fill({ color: state === 'fortified' ? 0x105450 : 0x0b4844, alpha: 1 });
        lift.blendMode = 'add';
        lift.zIndex = z + 1.55;
        this.sorted.addChild(lift);
        out.push(lift as unknown as Sprite);
      }
      if (state !== 'ruin') {
        const T = { x: p.x + g.a, y: Y };
        const R = { x: p.x + 2 * g.a, y: Y + g.b };
        const Bt = { x: p.x + g.a, y: Y + 2 * g.b };
        const Lf = { x: p.x, y: Y + g.b };
        const outside = (dvx: number, dvy: number) => {
          const n = boardCell(g, vx + dvx, vy + dvy);
          return !(n.x >= 0 && n.y >= 0 && n.x < W && n.y < sim.map.h && mine.has(n.y * W + n.x));
        };
        const edges: Array<[{ x: number; y: number }, { x: number; y: number }]> = [];
        if (outside(0, -1)) edges.push([T, R]);
        if (outside(1, 0)) edges.push([R, Bt]);
        if (outside(0, 1)) edges.push([Bt, Lf]);
        if (outside(-1, 0)) edges.push([Lf, T]);
        if (edges.length) {
          const line = new Graphics();
          const col = state === 'building' ? 0x3a8e88 : 0x5ff0e6;
          for (const [u, w2] of edges) line.moveTo(u.x, u.y).lineTo(w2.x, w2.y).stroke({ width: 7, color: col, alpha: 0.22 });
          for (const [u, w2] of edges) line.moveTo(u.x, u.y).lineTo(w2.x, w2.y).stroke({ width: 2.4, color: col, alpha: 0.95 });
          line.blendMode = 'add';
          line.zIndex = z + 4.5;
          this.sorted.addChild(line);
          out.push(line as unknown as Sprite);
        }
      }
      // The block's own roof props are hidden under the installation.
      const pr = this.props.get(cell);
      if (pr) pr.visible = false;
      // Apparatus on some of its roofs (fewer while it is built; none on the wreck).
      const every = state === 'fortified' ? 1 : state === 'active' ? 2 : 3;
      if (state !== 'ruin' && (cell * 7 + 3) % every === 0) {
        const ids = state === 'building' ? ['crates'] : ['dish', 'tanks', 'mast', 'module', 'crates', 'pylon'];
        const id = cell === site ? (state === 'building' ? 'crates' : 'module') : ids[(cell * 13 + 5) % ids.length];
        const t = this.cladTexture(`apparatus-${id}`);
        if (t) {
          const ap = new Sprite(t);
          ap.anchor.set(0.5, 0.92);
          ap.scale.set(id === 'dish' ? 1.15 : 1.5);
          ap.position.set(p.x + g.a, Y + g.b);
          ap.zIndex = z + 5;
          this.sorted.addChild(ap);
          out.push(ap);
        }
      }
    }
    return out;
  }

  /**
   * CREEP CARE (Oct 2 2026): a unit of yours healing on the creep shows it, quietly: two small pale-green plus marks
   * rising and fading over it, on a slow beat, only while it is hurt and standing on creep (Reduce motion: still).
   */
  private drawCreepCare(sim: Sim): void {
    const g = this.marksG;
    const units = [...sim.broodlings, ...sim.mothers, ...sim.mules, ...sim.infestors, ...sim.harriers];
    for (const u of units) {
      if (u.hp >= u.maxHp || !sim.unitOnCreep(u.pos)) continue;
      const p = this.onGround(sim, u.pos.x, u.pos.y);
      for (let i = 0; i < 2; i++) {
        const ph = CALM.motion ? 0.4 : ((this.pulse * 0.7 + i * 0.5 + (u.id % 7) * 0.13) % 1);
        const x = p.x / K + (i ? 5 : -4);
        const y = p.y / K - 14 - ph * 12;
        const a = 0.75 * (1 - ph);
        g.moveTo(x - 2.5, y).lineTo(x + 2.5, y).stroke({ width: 1.4, color: 0xa8f0a0, alpha: a });
        g.moveTo(x, y - 2.5).lineTo(x, y + 2.5).stroke({ width: 1.4, color: 0xa8f0a0, alpha: a });
      }
    }
  }

  private syncStations(sim: Sim): void {
    const g = this.marksG;
    const seen = new Set<number>();
    for (const e of sim.enemies) {
      const spec = enemySpec(e.kind);
      if (!spec.fixed) {
        // An escort's dart battery darting your units: a short teal line.
        if (e.dartTo && e.escortOf !== undefined && (e.auxCooldown ?? 0) > BALANCE.escortDart.interval - 0.15) {
          const a = this.onGround(sim, e.pos.x, e.pos.y);
          const b = this.onGround(sim, e.dartTo.x, e.dartTo.y);
          g.moveTo(a.x / K, a.y / K - 6).lineTo(b.x / K, b.y / K - 4).stroke({ width: 1.5, color: 0x7fe6e0, alpha: 0.9 });
        }
        continue;
      }
      seen.add(e.id);
      let v = this.stationViews.get(e.id);
      if (!v) { v = new Sprite(); this.sorted.addChild(v); this.stationViews.set(e.id, v); }
      const cell = sim.cellAt(e.pos.x, e.pos.y);
      if (spec.fixed === 'turret') this.placeStation(sim, v, 'turret', e.pos, cell);
      else v.visible = false; // the station IS its block (cladBlocks)
      const top = this.onGround(sim, e.pos.x, e.pos.y);
      const tx = top.x / K;
      const ty = top.y / K - (spec.fixed === 'turret' ? 18 : 12 + (sim.map.heights[cell] ?? 1) * this.geo.level / K);
      if (e.hp < e.maxHp) this.hpArc(g, tx, ty, 10, e.hp / e.maxHp);
      if (spec.fixed === 'turret') {
        // Its dart: a teal line to what it struck, for a beat after it fires.
        const tu = spec.turret!;
        if (e.dartTo && (e.auxCooldown ?? 0) > tu.interval - 0.15) {
          const b = this.onGround(sim, e.dartTo.x, e.dartTo.y);
          g.moveTo(tx, ty + 8).lineTo(b.x / K, b.y / K - 4).stroke({ width: 1.5, color: 0x7fe6e0, alpha: 0.95 });
          g.circle(b.x / K, b.y / K - 4, 2.5).fill({ color: 0xbff7f2, alpha: 0.9 });
        }
        continue;
      }
      if ((e.buildProgress ?? 1) < 1) {
        // Being built: a ring fills as the engineer works.
        const f = e.buildProgress ?? 0;
        g.circle(tx, ty + 14, 9).stroke({ width: 2, color: 0x1a2a2c, alpha: 0.8 });
        g.arc(tx, ty + 14, 9, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2).stroke({ width: 3, color: 0x5fd6cf, alpha: 0.95 });
        continue;
      }
      // Its stage, and how long until it grows again (the threat you have to answer).
      const stage = e.stationStage ?? 1;
      for (let i = 0; i < 3; i++) g.circle(tx - 8 + i * 8, ty + 8, 2.6).fill({ color: i < stage ? 0x5fd6cf : 0x24343a, alpha: 0.95 });
      if (stage < 3) {
        const from = stage === 1 ? 0 : BALANCE.stationStage2At;
        const to = stage === 1 ? BALANCE.stationStage2At : BALANCE.stationStage3At;
        const f = Math.min(1, ((e.stationAge ?? 0) - from) / (to - from));
        g.arc(tx, ty + 8, 13, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2).stroke({ width: 1.5, color: 0xe08a5f, alpha: 0.8 });
      }
    }
    for (const [id, v] of this.stationViews) if (!seen.has(id)) { v.destroy(); this.stationViews.delete(id); }
    // Wrecks: a destroyed station's corpse, until the creep digests it.
    const wrecks = new Set<number>();
    for (const c of sim.corpses) {
      if (c.kind !== 'fieldstation') continue;
      wrecks.add(c.id);
      let v = this.wreckViews.get(c.id);
      if (!v) { v = new Sprite(); this.sorted.addChild(v); this.wreckViews.set(c.id, v); }
      v.visible = false; // the wreck IS its block, gutted (cladBlocks)
    }
    for (const [id, v] of this.wreckViews) if (!wrecks.has(id)) { v.destroy(); this.wreckViews.delete(id); }
  }

  /**
   * SHELTERS (Oct 2 2026; DESIGN.md "SHELTERS AND THE INFESTOR"): drawn over the building they stand on, from their own
   * pictures (public/art/shelter/<intact|infested-1..3|ruin>.webp, tools/art/shelters.mjs) once loaded, else the
   * district's landmark, tinted. On the ground: an Infestor's burrowing as a filling ring at the door; an infested
   * shelter's stage pips and, while it is still protected this wave, a soft green ring (it will pay at the clear).
   */
  private shelterViews = new Map<number, Sprite>();
  /** Each block cell's depth as the board was last built (a shelter is sorted as its lot's blocks are). */
  private cellZ = new Map<number, number>();
  private shelterTex = new Map<string, Texture | null | 'loading'>();
  private shelterTexture(key: string): Texture | null {
    const t = this.shelterTex.get(key);
    if (t === undefined) {
      this.shelterTex.set(key, 'loading');
      loadArt(`shelter/${key}.webp`).then((tex) => this.shelterTex.set(key, tex ?? null), () => this.shelterTex.set(key, null));
      return null;
    }
    return t === 'loading' ? null : t;
  }

  private syncShelters(sim: Sim): void {
    const g = this.marksG;
    const W = sim.cfg.gridW;
    for (const sh of sim.shelters) {
      let v = this.shelterViews.get(sh.id);
      if (!v) { v = new Sprite(); this.sorted.addChild(v); this.shelterViews.set(sh.id, v); }
      const key = sh.state === 'intact' ? 'intact' : sh.state === 'ruin' ? 'ruin' : `infested-${sh.stage}`;
      const slot = Math.floor(Math.floor(sh.cells[0] / W) / PLATE) * sim.map.slotsX + Math.floor((sh.cells[0] % W) / PLATE);
      const set = this.setOfSlot(sim, slot) ?? 'suburb';
      // Drawn the way the city is (Collins, Oct 2 2026: "it doesn't match ... out of place"): a structure in its own
      // tile set's rendering (tools/art/shelters.mjs), standing on its levelled 2x2 lot like a landmark, at its native size.
      const tex = this.shelterTexture(`${set}/${key}`) ?? this.shelterTexture(`suburb/${key}`);
      const xs = sh.cells.map((c) => c % W);
      const ys = sh.cells.map((c) => Math.floor(c / W));
      const h = sim.map.heights[sh.cells[0]];
      const p = project(this.geo, ((Math.min(...xs) + Math.max(...xs) + 1) / 2) * this.geo.cell, ((Math.min(...ys) + Math.max(...ys) + 1) / 2) * this.geo.cell, h);
      v.visible = !!tex;
      if (tex) {
        v.texture = tex;
        v.anchor.set(0.5, 0.94);
        // Round or symmetrical enough to mirror with the camera, as the landmarks are.
        const view = limbView(this.geo, 'S');
        v.scale.set(view.back ? (view.mirror ? 1 : -1) : view.mirror ? -1 : 1, 1);
        v.position.set(p.x, p.y);
        v.zIndex = Math.max(...sh.cells.map((c) => this.cellZ.get(c) ?? 0)) + 6;
      }
      const door = sim.cellCenter(sh.door);
      const d = this.onGround(sim, door.x, door.y);
      const dx = d.x / K;
      const dy = d.y / K;
      // The shelter that stands from the start is pointed at until the first wave (sim.openingShelter): a ring round
      // its lot with a ping going out from it, and a chevron over its roof; in the green of a protected shelter when it
      // is his, pale when it is theirs. The chevron and the lines keep their size ON SCREEN (the board opens zoomed out
      // to show the whole city: drawn in board units they were a few pixels).
      if (sim.openingShelter === sh) {
        // One screen pixel, in the marks' units (the canvas is drawn larger than it is shown).
        const u = (this.app.renderer.width / Math.max(1, this.app.canvas.clientWidth)) / (this.camScale * K);
        const cx = p.x / K;
        const cy = p.y / K;
        const beat = (Math.sin(this.pulse * 2) + 1) / 2;
        const colour = sh.state === 'infested' ? 0x9ce07a : 0xf0e2c8;
        // Round its 2x2 lot (a diamond four half-tiles wide), and never under 30 pixels across on screen.
        const rx = Math.max((this.geo.a * 2.4) / K, 30 * u);
        const ry = rx * (this.geo.b / this.geo.a);
        g.ellipse(cx, cy, rx, ry).stroke({ width: 2.5 * u, color: colour, alpha: 0.6 + beat * 0.35 });
        const ping = (this.pulse / 5) % 1;
        g.ellipse(cx, cy, rx * (1 + ping * 0.9), ry * (1 + ping * 0.9)).stroke({ width: 2 * u, color: colour, alpha: 0.55 * (1 - ping) });
        const roof = (tex ? p.y - v.height * 0.94 : p.y - this.geo.a * 2) / K;
        const tip = roof - (8 + beat * 8) * u;
        g.poly([cx - 13 * u, tip - 20 * u, cx + 13 * u, tip - 20 * u, cx, tip]).fill({ color: colour, alpha: 0.96 }).stroke({ width: 2 * u, color: 0x10140c, alpha: 0.9 });
      }
      if (sh.state === 'intact' && sh.burrowBy !== undefined) {
        const f = Math.min(1, (sh.burrowT ?? 0) / BALANCE.infestChannel);
        g.circle(dx, dy, 14).stroke({ width: 2, color: 0x2a1a30, alpha: 0.8 });
        g.arc(dx, dy, 14, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2).stroke({ width: 3, color: 0xb06ad0, alpha: 0.95 });
      }
      if (sh.state === 'infested') {
        const top = this.onGround(sim, sh.pos.x, sh.pos.y);
        const tx = top.x / K;
        const ty = top.y / K - 34;
        for (let i = 0; i < 3; i++) g.circle(tx - 8 + i * 8, ty, 2.6).fill({ color: i < sh.stage ? 0xe8c84a : 0x3a2a2a, alpha: 0.95 });
        if (sim.shelterProtected(sh)) g.circle(dx, dy, 12 + Math.sin(this.pulse * 3) * 1.5).stroke({ width: 1.5, color: 0x9ce07a, alpha: 0.6 });
        if (sh.hp < sh.maxHp) this.hpArc(g, tx, ty + 8, 10, sh.hp / sh.maxHp);
      }
    }
    for (const [id, v] of this.shelterViews) if (!sim.shelters.some((sh) => sh.id === id)) { v.destroy(); this.shelterViews.delete(id); }
  }

  private drawBroodlings(sim: Sim, dt: number): void {
    const g = this.marksG;
    const geo = this.geo;
    // A Broodmother is drawn with her own pictures when they are made, else as a great broodling.
    const walkers = [
      ...sim.broodlings.map((b) => ({ b, mother: undefined as Broodmother | undefined, mule: false })),
      ...sim.mothers.map((m) => ({ b: { id: m.id, pos: m.pos, hp: m.hp, maxHp: m.maxHp, cooldown: m.cooldown, motherId: m.denId } as Broodling, mother: m, mule: false })),
      // Spore Mules (Oct 2 2026): drawn from the broodling's pictures, swollen and spore-green, until their own are made.
      ...sim.mules.map((m) => ({ b: { id: m.id, pos: m.pos, hp: m.hp, maxHp: m.maxHp, cooldown: 0, motherId: m.sacId } as Broodling, mother: undefined as Broodmother | undefined, mule: true })),
    ].map((w) => ({ ...w, kind: '' as '' | 'infestor' | 'harrier' }));
    // Infestors and Harriers (Oct 2 2026): their own pictures, else the Broodmother's (violet) / a broodling's (amber).
    for (const u of sim.infestors) walkers.push({ b: { id: u.id, pos: u.pos, hp: u.hp, maxHp: u.maxHp, cooldown: 0, motherId: u.cystId } as Broodling, mother: undefined, mule: false, kind: 'infestor' });
    for (const u of sim.harriers) walkers.push({ b: { id: u.id, pos: u.pos, hp: u.hp, maxHp: u.maxHp, cooldown: u.cooldown, motherId: u.glandId } as Broodling, mother: undefined, mule: false, kind: 'harrier' });
    for (const { b, mother, mule, kind } of walkers) {
      const id = kind ? (this.art.allies.has(kind) ? kind : kind === 'infestor' ? (this.art.allies.has('broodmother') ? 'broodmother' : 'broodling') : 'broodling')
        : mother ? (this.art.allies.has('broodmother') ? 'broodmother' : 'broodling')
        : b.puppet ? `puppet-${b.puppet.kind ?? 'royal'}` : 'broodling';
      const stand = kind && id !== kind; // drawn from another unit's pictures until its own are made
      const found = this.art.allies.get(id);
      if (found) {
        const { art } = found;
        let v = this.allyViews.get(b.id);
        if (!v) {
          const sprite = new Sprite();
          const shade = new Sprite(this.shade());
          shade.anchor.set(0.5, 0.5);
          this.sorted.addChild(shade, sprite);
          v = { sprite, shade, unit: found, heading: 'SW' as Heading, last: { ...b.pos }, phase: (b.id * 0.618) % 1, cd: b.cooldown, biteT: Infinity, hp: b.hp, hitT: Infinity, seen: 0 };
          this.allyViews.set(b.id, v);
        }
        v.seen = this.frameNo;
        const dx = b.pos.x - v.last.x;
        const dy = b.pos.y - v.last.y;
        const moved = Math.hypot(dx, dy);
        v.last = { ...b.pos };
        const speed = kind === 'infestor' ? BALANCE.infestorSpeed : kind === 'harrier' ? BALANCE.harrierSpeed : mother ? BALANCE.motherSpeed : mule ? BALANCE.muleSpeed : b.puppet?.speed ?? BALANCE.broodSpeed;
        const { view, mirror } = viewOf(v.heading);
        const walk = art.anims.walk[view] ?? art.anims.walk.SW ?? Object.values(art.anims.walk)[0]!;
        // An Infestor boring into a shelter faces it (Oct 2 2026: it drills into the door, it does not overlap the building).
        const burrowing = kind === 'infestor' ? sim.shelters.find((x) => x.burrowBy === b.id && x.state === 'intact') : undefined;
        if (burrowing) v.heading = headingOf(geo, burrowing.pos.x - b.pos.x, burrowing.pos.y - b.pos.y);
        else if (moved > 0.02) {
          v.heading = headingOf(geo, dx, dy);
          v.phase = (v.phase + moved / Math.max(8, speed * (walk.count / walk.fps))) % 1;
        }
        // Read from the sim only: a bite winds its cooldown up again; a blow takes hp off.
        v.biteT += dt;
        v.hitT += dt;
        if (b.cooldown > v.cd + 0.05) v.biteT = 0;
        if (b.hp < v.hp) v.hitT = 0;
        v.cd = b.cooldown;
        v.hp = b.hp;
        const bite = art.anims.attack?.[view];
        const biteFor = bite ? playFor(bite, 0.7) : 0;
        const bore = burrowing ? art.anims.special?.[view] : undefined;
        const clip = bore ?? (bite && v.biteT < biteFor ? bite : walk);
        const at = bore ? ((sim.time * bore.fps) % bore.count) : clip === bite ? (v.biteT / biteFor) * clip.count : v.phase * clip.count;
        const r = kind === 'infestor' ? INFESTOR_R : kind === 'harrier' ? HARRIER_R : mother ? MOTHER_R : mule ? MULE_R : b.puppet ? ENEMY_SIZE[b.puppet.kind ?? 'royal'] : 4.5;
        const scale = ((2 * r * UNIT_PX) / (art.body * art.frame)) * (clip.scale ?? 1);
        const p = this.onGround(sim, b.pos.x, b.pos.y);
        const a = clip.anchor ?? art.anchor;
        v.sprite.texture = this.unitFrame(found, clip, at);
        v.sprite.anchor.set(a[0], a[1]);
        // The last fifth of its burrow: drawn down into the door.
        const sink = burrowing ? Math.max(0, ((burrowing.burrowT ?? 0) / BALANCE.infestChannel - 0.8) / 0.2) : 0;
        v.sprite.position.set(p.x, p.y + sink * 10);
        v.sprite.scale.set(mirror ? -scale : scale, scale * (1 - 0.35 * sink));
        v.sprite.alpha = 1 - 0.85 * sink;
        // A Broodmother drawn from the broodling's pictures is darker and heavier (until her own are made);
        // a sedated one is greyed.
        const sedated = mother && (mother.stunnedUntil ?? 0) > sim.time;
        v.sprite.tint = v.hitT < 0.09 ? 0xffb4a4 : sedated ? 0x9a9aa8 : mule ? 0xc4e07a : stand ? (kind === 'infestor' ? 0x9a70c8 : 0xf0d070) : mother && id === 'broodling' ? 0xd08a90 : 0xffffff;
        // A mule carries its node: a glowing spore sac riding on its back.
        if (mule) {
          const sx = p.x / K;
          const sy = (p.y - r * UNIT_PX * 1.5) / K;
          g.circle(sx, sy, 3.2).fill({ color: 0x2a3a10, alpha: 0.85 });
          g.circle(sx, sy, 2.4).fill({ color: 0xd8f070, alpha: 0.55 + 0.3 * Math.sin(this.pulse * 3 + b.id) });
        }
        v.sprite.zIndex = depth(geo, b.pos.x, b.pos.y) * 100 + 50;
        const sw = 2 * r * UNIT_PX * 1.25;
        v.shade.position.set(p.x, p.y);
        v.shade.width = sw;
        v.shade.height = sw * (geo.b / geo.a);
        v.shade.zIndex = v.sprite.zIndex - 1;
        v.shade.alpha = 0.85;
        if (b.hp < b.maxHp) this.hpArc(g, p.x / K, (p.y - r * UNIT_PX * 1.8) / K, r + 4, b.hp / b.maxHp);
        continue;
      }
      const p = this.onGround(sim, b.pos.x, b.pos.y);
      const x = p.x / K;
      const y = p.y / K - 3;
      g.ellipse(x, y + 3, 5, 2.5).fill({ color: 0x000000, alpha: 0.3 });
      const rr = kind === 'infestor' ? INFESTOR_R : kind === 'harrier' ? HARRIER_R : mother ? MOTHER_R : mule ? MULE_R : b.puppet ? 8 : 4.5;
      g.circle(x, y, rr).fill({ color: 0x0d0805, alpha: 0.8 });
      g.circle(x, y, rr - 1).fill(kind === 'infestor' ? 0x7a4a9a : kind === 'harrier' ? 0xe0c060 : b.puppet ? 0xd4a72c : mother ? 0x9e3a4c : mule ? 0xa8c858 : 0xc75a68);
      if (b.hp < b.maxHp) this.hpArc(g, x, y, rr + 2, b.hp / b.maxHp);
    }
  }

  /** A world point as client (CSS) coordinates: for the command UI's box select. */
  clientOf(sim: Sim, wx: number, wy: number): { x: number; y: number } {
    const p = this.onGround(sim, wx, wy);
    const rect = this.app.canvas.getBoundingClientRect();
    return {
      x: rect.left + ((p.x * this.camScale + this.camX) / this.app.renderer.width) * rect.width,
      y: rect.top + ((p.y * this.camScale + this.camY) / this.app.renderer.height) * rect.height,
    };
  }

  /**
   * The command layer on the ground (Collins, Oct 1 2026: Broodmothers and their warriors are selectable
   * and orderable): a ring under every selected unit (a Broodmother's shows her mode: her egg count in
   * brood mode, her net's reach in fight mode), each selected unit's orders as a path of waypoints with a
   * flag (move), a claw (attack) or a bar (hold), the rally points of open Pits and Dens, and nets thrown.
   */
  private drawCommand(sim: Sim, dtReal: number): void {
    // Drawn on the marks layer, OVER the board (a ring on the ground was hidden by the blocks and the
    // limbs in front of it): every point is projected where it stands, and a circle on the ground becomes
    // the ellipse the camera sees.
    const raw = this.marksG;
    const P = (x: number, y: number): { x: number; y: number } => { const p = this.onGround(sim, x, y); return { x: p.x / K, y: p.y / K }; };
    const g = {
      circle: (x: number, y: number, r: number) => {
        // At the height of its centre: an edge point over a roof next to a street blew a small ring up into a
        // giant ellipse (a Broodmother's egg ring by a building, Oct 2 2026).
        const h = this.heightAt(sim, x, y);
        const at = (px: number, py: number) => { const q = project(this.geo, px, py, h); return { x: q.x / K, y: q.y / K }; };
        const c = at(x, y);
        const e = at(x + r, y);
        const n = at(x, y + r);
        const rx = Math.max(Math.hypot(e.x - c.x, e.y - c.y), Math.hypot(n.x - c.x, n.y - c.y));
        return raw.ellipse(c.x, c.y, rx, rx * (this.geo.b / this.geo.a));
      },
      moveTo: (x: number, y: number) => { const c = P(x, y); raw.moveTo(c.x, c.y); return g; },
      lineTo: (x: number, y: number) => { const c = P(x, y); raw.lineTo(c.x, c.y); return g; },
      stroke: (o: { width: number; color: number; alpha?: number }) => { raw.stroke({ ...o, width: o.width / K * 1.6 }); return g; },
      rect: (x: number, y: number, w: number, h: number) => { const c = P(x + w / 2, y + h / 2); return raw.rect(c.x - w / 2 / K * 1.6, c.y - h / 2 / K * 1.6, w / K * 1.6, h / K * 1.6); },
    };
    const SEL = 0xf0c060;
    const ATT = 0xe0603a;
    const MOV = 0x9fd27a;
    const pulse = 0.55 + 0.25 * Math.sin(this.pulse * 2);
    const flag = (p: { x: number; y: number }, color: number): void => {
      g.circle(p.x, p.y, 5).stroke({ width: 2, color, alpha: 0.9 });
      g.circle(p.x, p.y, 1.8).fill({ color, alpha: 0.9 });
    };
    const claw = (p: { x: number; y: number }): void => {
      g.moveTo(p.x - 5, p.y - 5).lineTo(p.x + 5, p.y + 5).moveTo(p.x + 5, p.y - 5).lineTo(p.x - 5, p.y + 5)
        .stroke({ width: 2.2, color: ATT, alpha: 0.95 });
    };
    const drawOrders = (from: { x: number; y: number }, orders: UnitOrder[] | undefined): void => {
      let at = from;
      for (const o of orders ?? []) {
        if (o.kind === 'hold') { g.rect(at.x - 5, at.y - 1.5, 10, 3).fill({ color: SEL, alpha: 0.85 }); continue; }
        const to = o.kind === 'move' || o.kind === 'attack' ? o.to : o.kind === 'return' ? sim.bodyPoint() : null;
        if (!to) continue;
        const color = o.kind === 'attack' ? ATT : MOV;
        g.moveTo(at.x, at.y).lineTo(to.x, to.y).stroke({ width: 1.2, color, alpha: 0.55 });
        if (o.kind === 'attack') claw(to); else flag(to, color);
        at = to;
      }
    };
    for (const b of sim.broodlings) {
      if (!this.selectedUnits.has(b.id)) continue;
      g.circle(b.pos.x, b.pos.y, 8).stroke({ width: 1.6, color: SEL, alpha: pulse + 0.2 });
      drawOrders(b.pos, b.orders);
    }
    for (const m of sim.mules) {
      if (!this.selectedUnits.has(m.id)) continue;
      // A selected Spore Mule: its ring, its orders, and the creep it would spread if it rooted here.
      g.circle(m.pos.x, m.pos.y, MULE_R + 6).stroke({ width: 2, color: MOV, alpha: pulse + 0.2 });
      g.circle(m.pos.x, m.pos.y, m.strain.radius * sim.cfg.cellPx).stroke({ width: 1, color: 0xd8f070, alpha: 0.35 });
      drawOrders(m.pos, m.orders);
    }
    for (const m of sim.mothers) {
      if (!this.selectedUnits.has(m.id)) continue;
      const modeColor = m.mode === 'fight' ? ATT : SEL;
      g.circle(m.pos.x, m.pos.y, MOTHER_R + 7).stroke({ width: 2.4, color: modeColor, alpha: pulse + 0.25 });
      if (m.mode === 'brood') {
        // Brood mode: her eggs round her, one per warrior she keeps, filled as they hatch.
        const cap = sim.motherBroodCap(m);
        const have = sim.broodlings.filter((x) => x.motherUnit === m.id).length;
        for (let i = 0; i < cap; i++) {
          const a = (i / Math.max(1, cap)) * Math.PI * 2 - Math.PI / 2;
          const ex = m.pos.x + Math.cos(a) * (MOTHER_R + 12);
          const ey = m.pos.y + Math.sin(a) * (MOTHER_R + 12);
          if (i < have) g.circle(ex, ey, 2.4).fill({ color: SEL, alpha: 0.9 });
          else g.circle(ex, ey, 2.4).stroke({ width: 1, color: SEL, alpha: 0.6 });
        }
      } else {
        // Fight mode: her net's reach (dashed while it is cooling down).
        const ready = m.netCd <= 0;
        const steps = 36;
        const R = BALANCE.netRange;
        for (let i = 0; i < steps; i++) {
          if (!ready && i % 2) continue;
          const a0 = (i / steps) * Math.PI * 2;
          const a1 = ((i + 1) / steps) * Math.PI * 2;
          g.moveTo(m.pos.x + Math.cos(a0) * R, m.pos.y + Math.sin(a0) * R)
            .lineTo(m.pos.x + Math.cos(a1) * R, m.pos.y + Math.sin(a1) * R)
            .stroke({ width: 1, color: ATT, alpha: ready ? 0.45 : 0.22 });
        }
      }
      drawOrders(m.pos, m.orders);
    }
    // Rally points: a flag on the street, a line from the limb.
    for (const t of sim.towers) {
      if (!this.rallyFor.has(t.id) || (t.family !== 'hatch' && t.family !== 'brood')) continue;
      const p = sim.rallyOf(t);
      g.moveTo(t.pos.x, t.pos.y).lineTo(p.x, p.y).stroke({ width: 1.4, color: SEL, alpha: 0.5 });
      g.circle(p.x, p.y, 7).stroke({ width: 2, color: SEL, alpha: 0.95 });
      g.moveTo(p.x, p.y).lineTo(p.x + 6, p.y - 9).stroke({ width: 1.6, color: SEL, alpha: 0.95 });
    }
    // Nets: a ring of strands closing on the crowd.
    for (const n of this.nets) n.t += dtReal;
    this.nets = this.nets.filter((n) => n.t < 0.9);
    for (const n of this.nets) {
      const k = n.t / 0.9;
      const r = n.r * (1.25 - 0.25 * k);
      const alpha = 0.9 * (1 - k);
      g.circle(n.at.x, n.at.y, r).stroke({ width: 2, color: 0xe8e0c8, alpha });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI;
        g.moveTo(n.at.x - Math.cos(a) * r, n.at.y - Math.sin(a) * r).lineTo(n.at.x + Math.cos(a) * r, n.at.y + Math.sin(a) * r)
          .stroke({ width: 0.8, color: 0xe8e0c8, alpha: alpha * 0.6 });
      }
    }
  }

  /**
   * The townsfolk fleeing the crash (DESIGN.md: the map at minute zero is a neighbourhood). The crowd is
   * stepped from the sim's clock by the base class and only reads the sim; here each is drawn walking the
   * way it flees, with a panic bob, from the civilian's pictures (tools/art/units.mjs ALLIES) or, without
   * them, as a small drawn figure. The creep taking one leaves a puff.
   */
  private drawTownsfolk(sim: Sim, dtReal: number): void {
    this.syncCivilians(sim);
    const geo = this.geo;
    const found = this.art.allies.get('civilian');
    const ease = Math.min(1, Math.max(0.05, dtReal * 14));
    for (const c of this.civ?.list ?? []) {
      let v = this.civViews.get(c.id);
      if (!v) {
        const sprite = new Sprite();
        const shade = new Sprite(this.shade());
        shade.anchor.set(0.5, 0.5);
        const fig = found ? null : new Graphics();
        this.sorted.addChild(shade, sprite);
        if (fig) this.sorted.addChild(fig);
        v = { sprite, shade, fig, shown: { ...c.pos }, heading: headingOf(geo, c.dir.x, c.dir.y), phase: (c.id * 0.618) % 1, seen: 0 };
        this.civViews.set(c.id, v);
      }
      v.seen = this.frameNo;
      const ox = v.shown.x;
      const oy = v.shown.y;
      v.shown.x += (c.pos.x - v.shown.x) * ease;
      v.shown.y += (c.pos.y - v.shown.y) * ease;
      const moved = Math.hypot(v.shown.x - ox, v.shown.y - oy);
      if (moved > 0.01) v.heading = headingOf(geo, c.dir.x, c.dir.y);
      const running = c.state === 'flee' || c.state === 'leaving';
      v.phase = (v.phase + moved / (running ? 18 : 26)) % 1;
      const p = this.onGround(sim, v.shown.x, v.shown.y);
      const z = depth(geo, v.shown.x, v.shown.y) * 100 + 48;
      // A little smaller than a responder (5): townsfolk, not soldiers.
      const r = 4.5;
      const cower = c.state === 'cower';
      const bob = running && moved > 0.01 ? Math.abs(Math.sin(this.pulse * 5 + c.id)) * 3 : cower ? Math.sin(this.pulse * 9 + c.id) * 0.8 : 0;
      const sw = 2 * r * UNIT_PX * 1.2;
      v.shade.position.set(p.x, p.y);
      v.shade.width = sw;
      v.shade.height = sw * (geo.b / geo.a);
      v.shade.zIndex = z - 1;
      v.shade.alpha = 0.75 * c.alpha;
      if (found && v.fig === null) {
        const { art } = found;
        const { view, mirror } = viewOf(v.heading);
        const walk = art.anims.walk[view] ?? art.anims.walk.SW ?? Object.values(art.anims.walk)[0]!;
        // Standing still (calm and not strolling, or frozen in fear): the first frame of its run.
        const at = moved > 0.01 ? v.phase * walk.count : 0;
        const scale = ((2 * r * UNIT_PX) / (art.body * art.frame)) * (walk.scale ?? 1);
        const a = walk.anchor ?? art.anchor;
        v.sprite.texture = this.unitFrame(found, walk, at);
        v.sprite.anchor.set(a[0], a[1]);
        v.sprite.position.set(p.x, p.y - bob);
        // Cowering: crouched low.
        v.sprite.scale.set(mirror ? -scale : scale, scale * (cower ? 0.82 : 1));
        v.sprite.alpha = c.alpha;
        v.sprite.zIndex = z;
      } else if (v.fig) {
        v.sprite.visible = false;
        v.fig.clear();
        this.drawCivilian(v.fig, c, 0, 0, K * 1.15);
        v.fig.position.set(p.x, p.y);
        v.fig.zIndex = z;
      }
    }
    for (const [id, v] of this.civViews) {
      if (v.seen === this.frameNo) continue;
      v.sprite.destroy();
      v.shade.destroy();
      v.fig?.destroy();
      this.civViews.delete(id);
    }
    // Taken by the creep: a puff of red where it stood.
    for (const pf of this.civPuffs) {
      const k = 1 - pf.t / 0.9;
      const p = this.onGround(sim, pf.x, pf.y);
      const x = p.x / K;
      const y = (p.y - 4) / K;
      // A burst of the creep's own wet red where it stood, and a few flecks thrown up.
      this.marksG.ellipse(x, y + 2, 3 + k * 6, (3 + k * 6) * 0.5).fill({ color: 0x3a0c14, alpha: 0.55 * (1 - k) });
      this.marksG.circle(x, y - k * 5, 2 + k * 4).fill({ color: 0x8e2334, alpha: 0.7 * (1 - k) });
      for (let i = 0; i < 4; i++) {
        const ang = i * 1.57 + 0.4;
        this.marksG.circle(x + Math.cos(ang) * k * 9, y - k * 7 + Math.sin(ang) * k * 4, 1.2 * (1 - k) + 0.3).fill({ color: 0xc8566b, alpha: 0.8 * (1 - k) });
      }
    }
  }

  // ------------------------------------------------------------ what flies

  /** How high above the ground (in board pixels) a limb on this cell shoots from. */
  private muzzle(sim: Sim, wx: number, wy: number): number {
    return this.heightAt(sim, wx, wy) * this.geo.level + this.geo.a * 0.55;
  }

  /**
   * WHERE A LIMB'S SHOT LEAVES IT, on the screen (Sep 30 2026, Collins: "the shots aligning with coming
   * from where the art would indicate"): its muzzle, marked by eye on its art (tools/art/muzzles.mjs),
   * placed as its picture is drawn right now: the view the camera sees (from behind, mirrored), its size
   * (LIMB_SCALE, a BIG limb's two cells), a long limb set back, a plinth rising. `from` is where the sim
   * says the shot began: the limb standing there; or, with `family` and `dir`, the limb of that family
   * the shot flew out of (a shot is first seen a step along its way). `k` picks one of several muzzles.
   * Null when no limb is found or its art has no muzzle: the caller keeps its old point.
   */
  private mouthOf(sim: Sim, from: Pt, o: { family?: string; dir?: Pt; k?: number } = {}): { x: number; y: number; wx: number; wy: number } | null {
    let best: Tower | null = null;
    let score = Infinity;
    for (const t of sim.towers) {
      if (o.family && t.family !== o.family) continue;
      const dx = from.x - t.pos.x, dy = from.y - t.pos.y;
      let d = Math.hypot(dx, dy);
      if (o.dir) {
        // Behind the shot, along the line it flies: how far off that line the limb stands.
        const m = Math.hypot(o.dir.x, o.dir.y) || 1;
        const along = (dx * o.dir.x + dy * o.dir.y) / m;
        if (along < -2 || along > 160) continue;
        d = Math.abs(dx * o.dir.y - dy * o.dir.x) / m + along * 0.02;
        if (d > 10) continue;
      } else if (d > 3) continue;
      if (d < score) { score = d; best = t; }
    }
    if (!best) return null;
    const v = this.limbs.get(best.id);
    if (!v || !v.sprite.visible) return null;
    const side = v.back && v.art.back ? v.art.back : v.art;
    const pts = side.muzzle;
    if (!pts?.length) return null;
    const m = pts[Math.abs(o.k ?? 0) % pts.length];
    const s = v.sprite;
    const F = v.art.frame;
    return {
      x: s.position.x + (m[0] - s.anchor.x) * F * s.scale.x,
      y: s.position.y + (m[1] - s.anchor.y) * F * s.scale.y,
      wx: best.pos.x, wy: best.pos.y,
    };
  }

  /** The release mark of the side of a throwing limb the camera sees (src/render/releases.ts), or null. */
  private releaseOf(v: LimbView): { frame: number; at: [number, number] } | null {
    const r = RELEASE[v.family];
    if (!r) return null;
    return (v.back && r.back) || r.front;
  }

  /**
   * A thrower standing at `from` (the lobber, the sling): where on the screen it lets go of what it throws,
   * placed as its picture is drawn now, and how many seconds of its firing clip are left before it does.
   */
  private letGoOf(sim: Sim, from: Pt): { x: number; y: number; wait: number } | null {
    const t = sim.towers.find((u) => Math.hypot(u.pos.x - from.x, u.pos.y - from.y) < 3);
    const v = t ? this.limbs.get(t.id) : undefined;
    const rel = v ? this.releaseOf(v) : null;
    const fire = v ? (v.back && v.art.back ? v.art.back : v.art).anims.fire ?? v.art.anims.fire : undefined;
    // Not playing its throw (held, stunned): it lets go from its muzzle, as before.
    if (!v || !rel || !fire || !v.sprite.visible || v.fireT < 0) return null;
    const s = v.sprite;
    const F = v.art.frame;
    const wait = Math.max(0, releaseTime(v.fireDur, fire.count, rel.frame) - v.fireT);
    return { x: s.position.x + (rel.at[0] - s.anchor.x) * F * s.scale.x, y: s.position.y + (rel.at[1] - s.anchor.y) * F * s.scale.y, wait };
  }

  /** Where a hive gun's shell leaves it (the cannon's barrel, the mortar's tube), on the screen: src/render/unitMuzzles.ts. */
  private gunOf(sim: Sim, from: Pt): { x: number; y: number; wx: number; wy: number } | null {
    const e = sim.enemies.find((u) => Math.hypot(u.pos.x - from.x, u.pos.y - from.y) < 3);
    const v = e ? this.units.get(e.id) : undefined;
    if (!e || !v?.gun || !v.sprite.visible) return null;
    const marks = UNIT_MUZZLES[e.kind];
    if (!marks) return null;
    const m = marks[v.gun.clip]?.[v.gun.view] ?? marks.attack?.[v.gun.view] ?? marks.braced?.SW ?? marks.deployed?.SW;
    if (!m) return null;
    const s = v.sprite;
    const F = v.art.frame;
    return {
      x: s.position.x + (m[0] - s.anchor.x) * F * s.scale.x,
      y: s.position.y + (m[1] - s.anchor.y) * F * s.scale.y,
      wx: e.pos.x, wy: e.pos.y,
    };
  }

  protected drawShots(g: Graphics, sim: Sim): void {
    const geo = this.geo;
    const at = (wx: number, wy: number, upPx: number): Pt => {
      const p = project(geo, wx, wy);
      return { x: p.x / K, y: (p.y - upPx) / K };
    };
    // With the effects sheet, shots, arcs and shells are pictures (src/render/fx.ts); the dots are what is drawn without it.
    const dots = !this.fx.ready();
    for (const p of dots ? sim.projectiles : []) {
      let v = this.shots.get(p.id);
      if (!v) { v = { up0: this.muzzle(sim, p.pos.x, p.pos.y), ttl0: Math.max(0.05, p.ttl), seen: 0 }; this.shots.set(p.id, v); }
      v.seen = this.frameNo;
      // It leaves the limb up on its roof and comes down to the street as it flies.
      const f = Math.min(1, 1 - p.ttl / v.ttl0);
      const up = v.up0 + (14 - v.up0) * Math.min(1, f * 2.2);
      const s = at(p.pos.x, p.pos.y, up);
      if (p.fromFamily === 'impaler') {
        const m = Math.hypot(p.vel.x, p.vel.y) || 1;
        const t = at(p.pos.x - (p.vel.x / m) * 14, p.pos.y - (p.vel.y / m) * 14, up);
        g.moveTo(t.x, t.y).lineTo(s.x, s.y).stroke({ width: 3, color: 0xf4efdd, alpha: 0.95 });
      } else {
        const col = p.fromFamily === 'tangler' ? 0x9cc45f : p.fromFamily === 'blighter' ? 0xb8cc55 : 0xf2c069;
        g.circle(s.x, s.y, p.fromFamily === 'burster' ? 5 : 3).fill(col);
      }
    }
    for (const [id, v] of this.shots) if (v.seen !== this.frameNo) this.shots.delete(id);

    for (const a of dots ? sim.arcs : []) {
      const from = at(a.from.x, a.from.y, this.muzzle(sim, a.from.x, a.from.y));
      const to = at(a.to.x, a.to.y, this.muzzle(sim, a.to.x, a.to.y) * 0.6);
      const midX = (from.x + to.x) / 2 + Math.sin(this.pulse * 30) * 4;
      const midY = (from.y + to.y) / 2 + Math.cos(this.pulse * 27) * 4;
      g.moveTo(from.x, from.y).lineTo(midX, midY).lineTo(to.x, to.y).stroke({ width: 2, color: 0xcfeef8, alpha: Math.min(1, a.ttl * 4) });
    }
    // A HARRIER's quills (Oct 2 2026): a thin pale streak from its back to what it hit.
    for (const q of dots ? sim.quills : []) {
      const from = at(q.from.x, q.from.y, 8);
      const to = at(q.to.x, q.to.y, 6);
      g.moveTo(from.x, from.y).lineTo(to.x, to.y).stroke({ width: 1.6, color: 0xf4ead0, alpha: Math.min(1, q.ttl * 8) });
    }
    const lobbed = (from: Pt, to: Pt, f: number, arc: number, r: number, col: number): void => {
      const a = at(from.x, from.y, this.muzzle(sim, from.x, from.y));
      const b = at(to.x, to.y, this.heightAt(sim, to.x, to.y) * geo.level + 6);
      const x = a.x + (b.x - a.x) * f;
      const y = a.y + (b.y - a.y) * f - Math.sin(f * Math.PI) * arc;
      const sh = at(from.x + (to.x - from.x) * f, from.y + (to.y - from.y) * f, 0);
      g.ellipse(sh.x, sh.y, r, r * 0.5).fill({ color: 0x000000, alpha: 0.28 });
      g.circle(x, y, r).fill(col);
    };
    for (const s of dots ? sim.shells : []) lobbed(s.from, s.to, 1 - s.ttl / s.flight, 22, s.stun ? 2.5 : 4.5, s.side === 'body' ? 0xd8b060 : s.stun ? 0xdff5f2 : 0x2a1a0e);
    for (const b of dots ? sim.bileFlights : []) lobbed(b.from, b.to, 1 - b.ttl / 0.9, 18, 6, 0xc4b83a);
    for (const c of dots ? sim.clotFlights : []) lobbed(c.from, c.to, 1 - c.ttl / 1.2, 20, 7, 0x9c3120);
    // A seedling shot up from the landing site: the pod itself (art: 'seed-pod'), turned along its arc,
    // with its shadow on the ground. Without the picture, a pink dot.
    const pod = this.art.sprite('creep', 'seed-pod');
    const live = new Set<number>();
    for (const f of sim.seedFlights) {
      const t = 1 - f.ttl / SEEDLING_FLIGHT;
      if (!pod) {
        lobbed(f.from, f.to, Math.max(0, t - 0.1), 70, 6, 0x7a2a2a);
        lobbed(f.from, f.to, t, 70, 9, 0xf0b4b0);
        continue;
      }
      live.add(f.id);
      const a = at(f.from.x, f.from.y, this.muzzle(sim, f.from.x, f.from.y));
      const b = at(f.to.x, f.to.y, this.heightAt(sim, f.to.x, f.to.y) * geo.level + 6);
      const place = (u: number) => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * 70 });
      const here = place(t);
      const ahead = place(Math.min(1, t + 0.02));
      const sh = at(f.from.x + (f.to.x - f.from.x) * t, f.from.y + (f.to.y - f.from.y) * t, 0);
      g.ellipse(sh.x, sh.y, 7, 3.5).fill({ color: 0x000000, alpha: 0.28 });
      let s = this.pods.get(f.id);
      if (!s) {
        s = new Sprite(pod);
        s.anchor.set(0.5, 0.5);
        s.zIndex = 1e9;
        this.sorted.addChild(s);
        this.pods.set(f.id, s);
      }
      // The picture flies toward its lower left (POD_HEADING); it is turned to fly along the arc.
      s.rotation = Math.atan2(ahead.y - here.y, ahead.x - here.x) - POD_HEADING;
      s.position.set(here.x * K, here.y * K);
      // It pulses as it flies: a living thing. Its four drawn frames (seed-pod, seed-pod-1 … -3: rest,
      // swelling, full, easing; tools/art/templates/core.mjs podSprites) beat twice in the flight; without
      // them the one picture is stretched in and out.
      const beat = this.art.sprite('creep', `seed-pod-${Math.floor(t * 8) % 4}`);
      const k = (geo.a * 0.8) / pod.width;
      if (this.art.sprite('creep', 'seed-pod-1')) {
        s.texture = Math.floor(t * 8) % 4 === 0 || !beat ? pod : beat;
        s.scale.set(k, k);
      } else s.scale.set(k * (1 + 0.08 * Math.sin(t * 20)), k);
    }
    for (const [id, s] of this.pods) if (!live.has(id)) { s.destroy(); this.pods.delete(id); }
  }

  /** Seedling pods in the air, by the id of their flight. */
  private pods = new Map<number, Sprite>();
}

/**
 * How high a limb's picture reaches, as a share of its frame from the top: its highest marked point
 * (muzzles, graft points; tools/art/muzzles.mjs, tools/art/templates/limb.mjs) less a margin for what
 * rises over it (a crest of spines, the lip of a mouth). Without marks: the frame's middle.
 */
function limbTopShare(side: LimbSide): number {
  const ys = [...(side.muzzle ?? []), ...(side.grafts ?? [])].map((q) => q[1]);
  return ys.length ? Math.max(0, Math.min(...ys) - 0.07) : 0.5;
}

/**
 * How many cells across a limb's picture is drawn, from its footprint: one cell 1; a LONG limb of two
 * LONG_SIZE; a square its side; a line of three a little longer than a long one; a T, an L or a zigzag
 * (Oct 1 2026, src/sim/footprint.ts) the short side of its bounding box, so a placeholder fills the bulk
 * of its ground until its own art is drawn (its ground is outlined on the board, src/render/render.ts).
 */
/**
 * Which of a limb's pictures the camera sees, and whether mirrored: its front or its back (limbView), except that an
 * elbow or an L (art.side, art.backSide) has its own picture where any other limb's would be mirrored.
 */
export function limbSideOf(art: LimbArt, back: boolean, mirror: boolean): { side: LimbSide; mirror: boolean } {
  if (mirror && !back && art.side) return { side: art.side, mirror: false };
  if (mirror && back && art.backSide) return { side: art.backSide, mirror: false };
  return { side: back && art.back ? art.back : art, mirror };
}

export function limbSizeFor(family: TowerFamily, cells: number, facing?: RootDir): number {
  const spec = towerSpec(family);
  if (spec.shape) {
    const fp = footprintOf(spec, facing ?? 'S');
    if (spec.shape === 'line3') return LONG_SIZE * 1.2;
    return Math.min(fp.w, fp.h);
  }
  if (cells === 2) return LONG_SIZE;
  return cells > 1 ? Math.sqrt(cells) : 1;
}
