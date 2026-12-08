/**
 * THE ORGAN STAGE (Collins, Sep 28 2026 — a town stage like BALL x PIT's):
 * between waves you grow shaped organs around the half-buried meteor. Theme
 * organs unlock limbs into your draw and power them by level; zone organs
 * boost whatever touches their zone; roots connect and carry adjacency.
 *
 * House rule (no armed-mode toggles on the board): pick an organ in the
 * palette, HOVER the board for a ghost footprint and the consequence preview,
 * RIGHT-CLICK to rotate, CLICK to grow. Click a grown theme organ (or the
 * meteor) to level it — hover shows the price and what the level gives.
 */
import { organSpec, type Sim } from '../sim/sim';
import { neighbours4 } from '../sim/underground';
import {
  DEPOSITS, FEATURES, FEATURE_FAVORED_LEVEL, FEATURE_LEVEL, METEOR_THEME, ORGAN_BY_ID, ORGAN_DEFS,
  ORGAN_LEVEL_POTENCY, ORGAN_LEVEL_TEMPO, ORGAN_SHELF, SHELF_AFTER,
} from '../../content/underground';
import { BALANCE } from '../../content/data';
import { placementAnchor } from './organPlace';
import { TOWERS } from '../../content/data';
import { strainIcons, strainLabel } from './strain';
import { artUrl, loadManifest } from '../render/art';
import { coreStageOf } from '../render/coreStage';
import { UnderAlive } from './underAlive';
import { skylineLife } from './skylineLife';
import type { Organ, OrganId, OrganPrice, TowerFamily } from '../sim/types';
import { isKey, typing } from '../meta/keys';
import { loadSettings, organSummaryOpen, organsShowAll, setOrganSummaryOpen, setOrgansShowAll } from '../meta/storage';

const COLOR: Record<OrganId, string> = {
  forge: '#d8cfb0', venom: '#6aa84f', gut: '#b5654a', nerve: '#e0c040', lattice: '#8fc7c0',
  womb: '#c07aa0', marrow: '#efe6d2', resonance: '#9a88e8', heart: '#b8352a', brain: '#c9a2b8',
  gland: '#4fa9a4', root: '#8f4a3d', atrophy: '#5a4a48',
  bladder: '#a8c878', pacemaker: '#e89a6a', budder: '#c8e0a0', cyst: '#98b060', swell: '#b8d890', catapult: '#d0b070',
  mire: '#7a9a70', acid: '#c8d040', runner: '#a0c070',
  scaffold: '#e6dcc0',
  seeder: '#e8a0a0', mule: '#c0d870', infestor: '#b06ad0', harrier: '#e0e070', rumen: '#c8cf55',
};
const GLYPH: Record<OrganId, string> = {
  forge: '⚒', venom: '☣', gut: '∞', nerve: 'ϟ', lattice: '▦', womb: '◉', marrow: '⊞', resonance: '◎',
  heart: '♥', brain: '✺', gland: '◆', root: '⟟', atrophy: '⊘',
  bladder: '✿', pacemaker: '♪', budder: '❀', cyst: '•', swell: '◍', catapult: '➶',
  mire: '≋', acid: '☠', runner: '⇶',
  scaffold: '▲',
  seeder: '⇡', mule: '♞', infestor: '⛫', harrier: '➹', rumen: '⊛',
};
const VERB: Partial<Record<TowerFamily, string>> = {
  spitter: 'tempo', impaler: 'armor-pierce', blighter: 'poison', maw: 'richer meat', frond: 'arcs',
  tangler: 'slow', brood: 'regrowth', spine: 'hp + caltrops', prism: 'focus ramp',
};
const famName = (f: TowerFamily) => TOWERS.find((t) => t.family === f)?.name ?? f;

/**
 * THE SCAN (Collins, Sep 29 2026, of the scanner concept: "go with the scanner board design,
 * it looks AWESOME and could be grown up with like a blink or scan"). The stage is the ship's
 * ground-penetrating scan: black, faint strata, organs glowing in false colour. The tiles are
 * made by tools/art/templates/under.mjs; without them the stage keeps its old look.
 * GLOW: the false colour an organ's outline and light take (the colour of its tile).
 */
const GLOW: Record<string, string> = {
  forge: '#f0dcb0', venom: '#c8f040', gut: '#e0404a', nerve: '#9cc8ff', lattice: '#60e0d8',
  womb: '#ff80b0', marrow: '#ffa030', resonance: '#b078ff', heart: '#ff4040', brain: '#e0a8d8',
  gland: '#40e0c0', root: '#d05050', atrophy: '#9a8a80',
  bladder: '#a8f060', pacemaker: '#ff8030', budder: '#b8f080', cyst: '#c0d040', swell: '#b8f090', catapult: '#e8c080',
  mire: '#70b050', acid: '#f0e040', runner: '#80e050',
  scaffold: '#f0e8d0', seeder: '#ff6a50', rumen: '#e0ec50',
};
interface ScanArt {
  tile: number; tiles: Record<string, string>; meteor: string | null;
  /** The city above, per tile set (tools/art/templates/under.mjs SKYLINES), and the meteor above the street line. */
  skylines: Record<string, string>; dome: string | null;
  /**
   * The meteor as ONE picture per stage of the core (tools/art/templates/core-evo.mjs, bakeCoreScan):
   * what is above its ground line stands over the street, what is below fills the meteor's cells.
   * line: the share of its height above the line; aspect: its width over its height.
   */
  stages: Array<{ id?: number; file: string; line: number; aspect: number }>;
  /**
   * THE STAGE ALIVE (Collins, Sep 30 2026: "should the organ screen have them alive? ... yeah"): one
   * looping clip per organ tile, deposit, feature and core stage (tools/art/templates/under-loops.mjs),
   * baked to a horizontal strip of frames and played as a CSS sprite animation (no <video> per cell).
   */
  loops: { fps: number; tiles: Record<string, ScanLoop>; stages: Record<string, ScanLoop> } | null;
  /**
   * THE ORGANS ALIVE AS WHOLE SHAPES (Collins, Oct 1 2026: "it animated it by square, not by organ ... It
   * needed to animate the organs in their full shape, then cut them out so they could work on the square
   * grid"): an organ of several cells has ONE picture and ONE loop of the whole organ
   * (tools/art/templates/under-shapes.mjs), each cut into its cells here, turned with the organ.
   * cell: one cell's size in a frame (pixels); only shapes that agree with content/underground.ts are kept.
   */
  shapes: { fps: number; cell: [number, number]; organs: Record<string, ScanShape> } | null;
}
interface ScanLoop { strip: string; count: number; pingpong?: boolean }
interface ScanShape { atlas: string; still: string; count: number; cols: number; fw: number; fh: number; shape: Array<[number, number]>; pingpong?: boolean }

/**
 * The inline style that plays a loop strip: its frames in steps, in phase with `anchor` (a
 * performance.now() time at which it shows its first frame), so a cell drawn again carries on
 * where it was, and the dome and the meteor's cells (both anchored at 0) show the same frame.
 */
/** "+1 from the Sewer Main", "+1 from the Sewer Main" -> "+2 from the Sewer Main"; joined with "and". */
export function liftText(why: string[]): string {
  const sum = new Map<string, number>();
  for (const w of why) {
    const m = w.match(/^\+(\d+) from (.+)$/);
    if (m) sum.set(m[2], (sum.get(m[2]) ?? 0) + Number(m[1]));
  }
  return [...sum].map(([what, n]) => `+${n} from ${what}`).join(' and ');
}

function loopStyle(l: ScanLoop, fps: number, anchor: number): string {
  const dur = (l.count / fps) * 1000;
  const period = l.pingpong ? 2 * dur : dur;
  const t = (((performance.now() - anchor) % period) + period) % period;
  return `background-image:url('${l.strip}');--n:${l.count};--ud:${Math.round(dur)}ms;--uw:${-Math.round(t)}ms;--udir:${l.pingpong ? 'alternate' : 'normal'};`;
}
/** A steady phase per organ or cell, so the organs do not all breathe together. */
/** A tile cell's loop, for the canvas that draws it (src/ui/underAlive.ts): strip|frames|anchor|ping-pong. */
const loopData = (l: ScanLoop, anchor: number) => ` data-loop="${l.strip}|${l.count}|${Math.round(anchor)}|${l.pingpong ? 1 : 0}"`;
const phaseOf = (k: number) => -(((k * 2654435761) >>> 0) % 100000);
/**
 * One cell's piece of the still of a whole organ (its first frame: what it scans in as, and what shows
 * without its loop), turned with the organ. The piece is drawn as the cell's first child, in the
 * picture's own frame: for a quarter turn the box is the cell's height wide and its width high.
 */
function shapeCut(s: ScanShape, [x, y]: [number, number], rot: number): string {
  const bw = Math.max(...s.shape.map((p) => p[0])) + 1, bh = Math.max(...s.shape.map((p) => p[1])) + 1;
  const r = ((rot % 4) + 4) % 4;
  const pos = (k: number, n: number) => (n > 1 ? (k / (n - 1)) * 100 : 0);
  return `<span class="shape-cut${r % 2 ? ' odd' : ''}" style="background-image:url('${s.still}');background-size:${bw * 100}% ${bh * 100}%;`
    + `background-position:${pos(x, bw)}% ${pos(y, bh)}%;--rot:${r * 90}deg"></span>`;
}

/** The tile set the board is drawn with, as the game says (empty on the old board). */
function boardBiome(): string {
  const api = (window as unknown as { broodfall?: { biome?: () => string } }).broodfall;
  try { return api?.biome?.() ?? ''; } catch { return ''; }
}
/** How long an organ takes to scan in when it grows, and a deposit when it resolves, in ms. */
const SCAN_IN = 700;

/** The skyline of the city above, as a thin wireframe: blocks of a few heights, the same every time. */
function skylineSvg(): string {
  let x = 0;
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const parts: string[] = [];
  while (x < 1000) {
    const w = 30 + rnd() * 70;
    // The meteor's dome stands where the middle three columns are: no buildings over it.
    if (x + w > 370 && x < 630) { x = 630; continue; }
    const h = 10 + rnd() * 34;
    parts.push(`<rect x="${x.toFixed(1)}" y="${(50 - h).toFixed(1)}" width="${(w - 4).toFixed(1)}" height="${h.toFixed(1)}"/>`);
    for (let k = 1; k < 4; k++) if (rnd() < 0.6) parts.push(`<line x1="${x.toFixed(1)}" y1="${(50 - h * k / 4).toFixed(1)}" x2="${(x + w - 4).toFixed(1)}" y2="${(50 - h * k / 4).toFixed(1)}"/>`);
    x += w;
  }
  return `<svg class="skyline" viewBox="0 0 1000 50" preserveAspectRatio="none">${parts.join('')}</svg>`;
}

export class UndergroundScreen {
  open = false;
  selected: OrganId | null = null;
  private rot = 0;
  private el = document.getElementById('under')!;
  private grid = document.getElementById('under-grid')!;
  private palette = document.getElementById('under-palette')!;
  private status = document.getElementById('under-status')!;
  private summary = document.getElementById('under-summary')!;
  /** The summary under the board is folded until he opens it, and stays as he left it (kept on this computer). */
  private give = document.getElementById('under-give')!;
  private giveToggle = document.getElementById('under-give-toggle')!;
  private hoverCell: number | null = null;
  /** The pointer on the board, in cells (a cell's middle is its column, row): where a picked organ is anchored. */
  private pointer: { x: number; y: number } | null = null;
  /** The card in the tray under the pointer ('core' for the meteor's): its whole text goes in the readout. */
  private paletteHover: string | null = null;
  private meatBox = document.getElementById('under-meat');
  private lastKey = '';
  /** The scan's pictures (absolute URLs), once loaded; null keeps the old look. */
  private scan: ScanArt | null = null;
  /** The canvas the living tiles are drawn on, once there are loops. */
  private alive: UnderAlive | null = null;
  /** When each organ was first seen, and each deposit first resolved: what is still scanning in. */
  private bornAt = new Map<number, number>();
  private revealedAt = new Map<number, number>();
  /** Organs and deposits that were there when the stage opened do not scan in again. */
  private settled = false;

  /** Mission 1: no word of the ship (a locked organ is only locked). */
  plain = false;

  constructor(private getSim: () => Sim, private onClose: () => void) {
    this.foldSummary(organSummaryOpen());
    this.giveToggle.addEventListener('click', () => {
      const open = !this.give.classList.contains('open');
      this.foldSummary(open);
      setOrganSummaryOpen(open);
    });
    // The scan wraps the board: a depth ruler down its left and a scan line sweeping down it.
    const box = document.createElement('div');
    box.id = 'under-scanbox';
    this.grid.parentElement!.insertBefore(box, this.grid);
    box.innerHTML = '<div id="under-ruler"></div><div class="scanline"></div>';
    box.appendChild(this.grid);
    void loadManifest().then((m) => {
      const under = (m as unknown as { under?: { scan?: ScanArt; core?: { stages?: ScanArt['stages'] }; loops?: NonNullable<ScanArt['loops']>; shapes?: NonNullable<ScanArt['shapes']> } } | null)?.under;
      const art = under?.scan;
      if (!art || !Object.keys(art.tiles).length) return;
      const abs = (f: string) => new URL(artUrl(f), document.baseURI).href;
      this.scan = {
        tile: art.tile,
        tiles: Object.fromEntries([...Object.entries(art.tiles), ...(art.tiles.gut && !art.tiles.rumen ? [['rumen', art.tiles.gut]] : [])].map(([k, f]) => [k, abs(f as string)])),
        meteor: art.meteor ? abs(art.meteor) : null,
        skylines: Object.fromEntries(Object.entries(art.skylines ?? {}).map(([k, f]) => [k, abs(f)])),
        dome: art.dome ? abs(art.dome) : null,
        stages: (under?.core?.stages ?? []).map((s) => ({ ...s, file: abs(s.file) })),
        loops: under?.loops ? {
          fps: under.loops.fps,
          tiles: Object.fromEntries(Object.entries(under.loops.tiles ?? {}).map(([k, l]) => [k, { ...l, strip: abs(l.strip) }])),
          stages: Object.fromEntries(Object.entries(under.loops.stages ?? {}).map(([k, l]) => [k, { ...l, strip: abs(l.strip) }])),
        } : null,
        shapes: under?.shapes ? {
          fps: under.shapes.fps, cell: under.shapes.cell,
          organs: Object.fromEntries(Object.entries(under.shapes.organs ?? {})
            // A picture cut for another shape than the organ has now would put the wrong piece in a cell: keep the tiles then.
            .filter(([k, o]) => JSON.stringify(o.shape) === JSON.stringify(ORGAN_BY_ID[k as OrganId]?.shape))
            .map(([k, o]) => [k, { ...o, atlas: abs(o.atlas), still: abs(o.still) }])),
        } : null,
      };
      this.el.classList.add('scan');
      // The city above: the board's own kind of place when there is a picture of it, else a plain wireframe.
      document.getElementById('under-surface')!.insertAdjacentHTML('afterbegin', `${skylineSvg()}<div class="skyline-img"></div>`);
      const dome = document.getElementById('under-dome')!;
      if (this.scan.dome && !this.scan.stages.length) {
        dome.classList.add('art');
        dome.style.backgroundImage = `url('${this.scan.dome}')`;
      }
      this.paintAbove();
      const rows = this.getSim().under.h;
      document.getElementById('under-ruler')!.innerHTML = Array.from({ length: rows * 2 + 1 }, (_, i) =>
        `<i style="top:${(i / (rows * 2)) * 100}%" class="${i % 2 ? '' : 'major'}"></i>`).join('');
      this.lastKey = '';
      if (this.open) this.render();
    });
    document.getElementById('under-done')!.addEventListener('click', () => this.hide());
    this.palette.addEventListener('click', (ev) => {
      // Only what can be grown now, or every organ (src/meta/storage.ts organsShowAll).
      if ((ev.target as HTMLElement).closest('[data-organ-filter]')) {
        setOrgansShowAll(!organsShowAll());
        this.lastKey = '';
        this.render();
        return;
      }
      const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-organ]');
      if (!b || b.classList.contains('locked')) return;
      // A grown theme organ's card (or the meteor's) levels it, as clicking it on the board does (Collins, Nov 22
      // 2026: "how to upgrade it (clicking again) is not working": the card said "click it to level" and ignored it).
      if (b.classList.contains('built')) {
        const sim = this.getSim();
        const o = b.dataset.organ === 'core' ? null : sim.organs.find((x) => x.organ === b.dataset.organ);
        this.levelUp(o ?? null);
        return;
      }
      const id = b.dataset.organ as OrganId;
      this.selected = this.selected === id ? null : id;
      this.rot = 0;
      this.lastKey = '';
      this.render();
    });
    this.grid.addEventListener('click', (ev) => {
      const c = (ev.target as HTMLElement).closest<HTMLElement>('[data-cell]');
      this.pointer = this.pointerOf(ev);
      if (c) this.clickCell(Number(c.dataset.cell));
    });
    this.grid.addEventListener('contextmenu', (ev) => {
      ev.preventDefault();
      if (this.selected) { this.rot = (this.rot + 1) % 4; this.paintGhost(); this.updateStatus(); }
    });
    this.palette.addEventListener('mouseover', (ev) => {
      const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-organ]');
      const id = b?.dataset.organ ?? null;
      if (id !== this.paletteHover) { this.paletteHover = id; this.updateStatus(); }
    });
    this.palette.addEventListener('mouseleave', () => { this.paletteHover = null; this.updateStatus(); });
    this.grid.addEventListener('mousemove', (ev) => {
      const c = (ev.target as HTMLElement).closest<HTMLElement>('[data-cell]');
      const cell = c ? Number(c.dataset.cell) : null;
      const before = this.selected && this.hoverCell !== null ? this.anchorOf(this.hoverCell) : null;
      this.pointer = this.pointerOf(ev);
      const after = this.selected && cell !== null ? this.anchorOf(cell) : null;
      if (cell !== this.hoverCell || before !== after) {
        this.hoverCell = cell;
        this.status.classList.remove('warn');
        this.paintGhost();
        this.updateStatus();
      }
    });
    this.grid.addEventListener('mouseleave', () => {
      this.hoverCell = null;
      this.pointer = null;
      this.paintGhost();
      this.updateStatus();
    });
    window.addEventListener('keydown', (ev) => {
      if (!this.open) return;
      if (ev.key === 'Escape' && this.selected) { ev.preventDefault(); this.selected = null; this.lastKey = ''; this.render(); }
      if (!typing(ev.target) && isKey(loadSettings().keys, 'turnPiece', ev.key) && !ev.ctrlKey && !ev.metaKey && !ev.altKey) { this.rot = (this.rot + (ev.shiftKey ? 3 : 1)) % 4; this.paintGhost(); this.updateStatus(); }
    });
  }

  show(): void {
    this.open = true;
    this.lastKey = '';
    this.settled = false;
    this.el.classList.remove('hidden');
    // The scan boots: one sweep down the whole board as the stage opens.
    this.el.classList.remove('booting');
    void this.el.offsetWidth;
    this.el.classList.add('booting');
    window.setTimeout(() => this.el.classList.remove('booting'), 1100);
    // The dome's loop restarted when the stage was hidden: set it in phase again.
    const dome = document.getElementById('under-dome');
    if (dome) delete dome.dataset.file;
    this.render();
  }

  hide(): void {
    this.open = false;
    this.selected = null;
    this.el.classList.add('hidden');
    this.alive?.stop();
    this.onClose();
  }

  update(): void {
    if (this.open) this.render();
  }

  /** An organ's price: chyme (◆), or war/science in a run saved before chyme. */
  private priceText(c: OrganPrice): string {
    return [c.chyme ? `◆ ${c.chyme}` : '', c.war ? `${c.war}W` : '', c.science ? `${c.science}S` : ''].filter(Boolean).join(' ');
  }

  /** What the body has to buy organs with now, in words (the readout when something cannot be paid for). */
  private walletText(): string {
    const sim = this.getSim();
    if (sim.meatOrgans) return `${Math.floor(sim.meat.war)}W${sim.meat.science ? ` ${Math.floor(sim.meat.science)}S` : ''}`;
    return `◆ ${Math.floor(sim.chyme)} chyme`;
  }

  /** The pointer on the board in cells, from a mouse event over the grid. */
  private pointerOf(ev: MouseEvent): { x: number; y: number } | null {
    const r = this.grid.getBoundingClientRect();
    const u = this.getSim().under;
    if (!r.width || !r.height) return null;
    return { x: ((ev.clientX - r.left) / r.width) * u.w - 0.5, y: ((ev.clientY - r.top) / r.height) * u.h - 0.5 };
  }

  /** Where the picked organ grows for a hovered cell: the same answer for the ghost and the click (src/ui/organPlace.ts). */
  private anchorOf(cell: number): number {
    if (!this.selected) return cell;
    return placementAnchor(this.getSim(), this.selected, cell, this.rot, this.pointer?.x, this.pointer?.y).anchor;
  }

  /** Level a grown theme organ (null: the meteor), from the board or its card. */
  private levelUp(o: Organ | null): void {
    const sim = this.getSim();
    const r = sim.issue({ kind: 'upgrade-organ', organInstanceId: o ? o.id : -1 });
    if (!r.ok) this.flash(r.err === 'cannot afford' ? `not enough ${sim.meatOrgans ? 'meat' : 'chyme'} to level it: ${this.priceText(sim.organUpgradeCost(o))} needed, you have ${this.walletText()}` : String(r.err));
    this.lastKey = '';
    this.render();
  }

  private clickCell(cell: number): void {
    const sim = this.getSim();
    const organ = sim.organAt(cell);
    const onMeteor = sim.under.cells[cell].kind === 'meteor';
    if (!this.selected && (onMeteor || (organ && ORGAN_BY_ID[organ.organ].kind === 'theme'))) {
      this.levelUp(onMeteor ? null : organ!);
      return;
    } else if (this.selected && (onMeteor || (organ && ORGAN_BY_ID[organ.organ].kind === 'theme'))) {
      // Still holding a heart (a zone organ stays picked after it grows) and clicking a theme organ: nothing can grow
      // over it, so the click means the organ. Drop the pick and say how to level it (never spend chyme on a misclick).
      this.selected = null;
      this.lastKey = '';
      this.render();
      this.flash('put the picked organ down — click it again to level it');
      return;
    } else if (this.selected) {
      const r = sim.issue({ kind: 'build-organ', organ: this.selected, cell: this.anchorOf(cell), rot: this.rot });
      if (r.ok) {
        if (ORGAN_BY_ID[this.selected].kind === 'theme') this.selected = null;
      } else {
        this.flash(r.err === 'cannot afford' ? `not enough ${sim.meatOrgans ? 'meat' : 'chyme'} for the ${organSpec(this.selected).name}: ${this.priceText(sim.organCost(this.selected))}, you have ${this.walletText()}` : String(r.err));
      }
    }
    this.lastKey = '';
    this.render();
  }

  private flash(text: string): void {
    this.status.textContent = text.toUpperCase();
    this.status.classList.add('warn');
    window.setTimeout(() => { this.status.classList.remove('warn'); this.updateStatus(); }, 1400);
  }

  /** A tiny picture of an organ's shape for its palette button. */
  private shapeSvg(id: OrganId): string {
    const shape = ORGAN_BY_ID[id].shape;
    const w = Math.max(...shape.map((p) => p[0])) + 1;
    const h = Math.max(...shape.map((p) => p[1])) + 1;
    const cells = shape.map(([x, y]) => `<rect x="${x * 7}" y="${y * 7}" width="6" height="6" fill="${COLOR[id]}" stroke="#26200f" stroke-width="0.6"/>`).join('');
    return `<svg class="shape" width="${w * 7}" height="${h * 7}" viewBox="0 0 ${w * 7} ${h * 7}">${cells}</svg>`;
  }

  /** The meteor's picture for the core's stage now, when there are stage pictures. */
  private stageArt(): ScanArt['stages'][number] | null {
    const stages = this.scan?.stages ?? [];
    if (!stages.length) return null;
    return stages[Math.min(stages.length, coreStageOf(this.getSim().stats.limbsGrown, this.getSim().cfg.coreStage)) - 1];
  }

  /**
   * The meteor above the street line: the top of the SAME picture the cells below the line show
   * the bottom of (Collins, Sep 30 2026: it was "rendered twice, one above ground, one under").
   * As wide as the meteor's three columns; as tall as the picture is above its ground line.
   */
  private paintDome(): void {
    const art = this.stageArt();
    const dome = document.getElementById('under-dome');
    if (!art || !dome || dome.dataset.file === art.file) return;
    dome.dataset.file = art.file;
    dome.classList.add('art', 'staged');
    dome.style.backgroundImage = `url('${art.file}')`;
    dome.style.aspectRatio = String(art.aspect / art.line);
    // Alive: the same strip the meteor's cells play, in the same phase (both anchored at 0).
    const loop = this.stageLoop(art);
    dome.classList.toggle('alive', !!loop);
    for (const k of ['--n', '--ud', '--uw', '--udir']) dome.style.removeProperty(k);
    if (loop) dome.style.cssText += loopStyle(loop, this.scan!.loops!.fps, 0);
  }

  /** The loop strip of a core stage's picture, when there is one. */
  private stageLoop(art: ScanArt['stages'][number]): ScanLoop | null {
    return art.id != null ? this.scan?.loops?.stages[String(art.id)] ?? null : null;
  }

  /** The skyline of the board's tile set along the street line. */
  private paintAbove(): void {
    if (!this.scan) return;
    this.paintDome();
    const surface = document.getElementById('under-surface');
    const img = surface?.querySelector<HTMLElement>('.skyline-img');
    if (!surface || !img) return;
    const set = boardBiome();
    const url = this.scan.skylines[set] ?? this.scan.skylines.orthodox ?? null;
    if (img.dataset.set === set && img.dataset.url === (url ?? '')) return;
    img.dataset.set = set;
    img.dataset.url = url ?? '';
    img.style.backgroundImage = url ? `url('${url}')` : '';
    surface.classList.toggle('has-skyline', !!url);
    // Its light blinks, a wisp of smoke, a searchlight (src/ui/skylineLife.ts; the skyline only, Oct 1 2026).
    if (url) skylineLife(surface, set); else surface.querySelector('.skyline-life')?.remove();
  }

  private render(): void {
    this.paintAbove();
    const sim = this.getSim();
    const u = sim.under;
    const key = [
      this.selected, this.rot, Math.floor(sim.meat.war), Math.floor(sim.meat.science), Math.floor(sim.chyme), sim.lastChymeTally?.wave ?? 0, sim.coreLevel, coreStageOf(sim.stats.limbsGrown, sim.cfg.coreStage),
      sim.organs.map((o) => `${o.cell}${o.organ}${o.rot}${o.level}`).join(','), sim.wavesCleared,
    ].join('|');
    if (key === this.lastKey) return;
    this.lastKey = key;

    // What organs are bought with, in the stage itself (the top bar is hidden while it is open): CHYME, and what the
    // last wave earned of it and why (DESIGN.md "Chyme"). A run saved before chyme still shows its war and science.
    if (this.meatBox) {
      if (sim.meatOrgans) {
        this.meatBox.innerHTML = `<div class="meat um-war"><span class="meat-label">WAR</span><span class="meat-val">${Math.floor(sim.meat.war)}</span></div>`
          + `<div class="meat um-sci"><span class="meat-label">SCI</span><span class="meat-val">${Math.floor(sim.meat.science)}</span></div>`;
      } else {
        const t = sim.lastChymeTally;
        const tally = t && t.wave === sim.waveNumber
          ? `<div class="um-tally" title="Chyme is rendered from what the body EARNED: every body the creep digested (war 1, science 2, the court 4), plus the ration for clearing the wave. Meat left unspent renders nothing. It is kept from wave to wave.">WAVE ${t.wave} EARNED <b>+${t.earned}</b><span>${t.digested} from the bodies it digested${t.rumen ? ` · ${t.rumen} from the Rumen` : ''}${t.science ? ` · ${t.science} from leftover science` : ''} · ${t.ration} for the clear</span></div>`
          : `<div class="um-tally"><span>Chyme comes from what the body earns: every body the creep digests, and every wave it clears.</span></div>`;
        // THE SHELF UNFOLDS (Nov 23 2026): what came onto it at this clear, or what comes next.
        let news = '';
        if (sim.unfolds) {
          const fresh = ORGAN_SHELF.find((b) => b.after > 0 && b.after === sim.wavesCleared);
          const next = ORGAN_SHELF.find((b) => b.after > sim.wavesCleared);
          news = `<div class="um-news${fresh ? ' fresh' : ''}" title="A skirmish's shelf opens a block of organs at a time.">`
            + (fresh ? `<b>NEW ON THE SHELF: ${fresh.title}</b><span>${fresh.line}</span>` : next ? `<span>NEXT ON THE SHELF after wave ${next.after}: ${next.title.toLowerCase()}</span>` : '')
            + '</div>';
        }
        this.meatBox.innerHTML = tally + news
          + `<div class="meat um-chyme" title="CHYME: what the body renders from what it digests. Organs are bought with it, and it is KEPT from wave to wave."><span class="meat-label">◆ CHYME</span><span class="meat-val">${Math.floor(sim.chyme)}</span></div>`;
      }
    }
    // The board's shape, for the layout that fits it to the window (src/style.css #under-board).
    this.el.style.setProperty('--ug-w', String(u.w));
    this.el.style.setProperty('--ug-h', String(u.h));

    // A grown theme organ (and the meteor) is one of a kind: its card turns into its LEVEL card, lit in its own colour,
    // with the next level's price and what it gives, and a click on it levels it (Collins, Nov 22 2026: "the change when
    // something that can only have one of it has been placed is not super obvious ... the cost for upgrading it is not
    // obvious the benefits of upgrading it are not obvious").
    // Its LEVEL IN EFFECT, not only the level bought (a playtester, Dec 7 2026: show each organ's level in the list, and
    // explain it): a feature it touches and a heart zone over it add levels. The hover text says where each comes from.
    const fx = sim.organEffects();
    const levelCard = (key: string, name: string, glyph: string, color: string, glow: string, tile: string | undefined, bought: number, cost: OrganPrice, unlocks: readonly TowerFamily[], verb: string | undefined): string => {
      const afford = sim.canAffordOrgan(cost);
      const lvl = Math.max(bought, fx.get(key as OrganId | 'core')?.level ?? bought);
      return `<button class="under-organ built${afford ? '' : ' poor'}" data-organ="${key}" style="--acc:${glow}" title="Click to level it: ${this.priceText(cost)}">
        <b><span class="og" style="color:${color}">${glyph}</span> ${name}</b>
        <em class="own">✓ LV ${lvl}${lvl > bought ? `<small> · ${bought} bought</small>` : ''}</em>${tile ? `<img class="pal-tile" alt="" src="${tile}" style="--acc:${glow}">` : ''}
        <span>${unlocks.map(famName).join(', ')}${verb ? ` · shares ${verb}` : ''}</span>
        <i class="next">▲ LV ${lvl + 1} · ${this.priceText(cost)} · +${Math.round(ORGAN_LEVEL_POTENCY * 100)}% power &amp; speed</i>
      </button>`;
    };
    // Locked: not in this run's pool, or not on the shelf until a later wave. Hidden unless he asks for every organ.
    const lockedOf = (id: OrganId) => (!!sim.cfg.organPool && !sim.cfg.organPool.includes(id) && !(sim.cfg.startOrgans ?? []).includes(id))
      || sim.organOpensAfter(id) !== null;
    const showAll = organsShowAll();
    let hidden = 0;
    const shown = (ids: OrganId[]) => ids.filter((id) => {
      const off = !(ORGAN_BY_ID[id].kind === 'theme' && sim.organs.some((o) => o.organ === id)) && lockedOf(id);
      if (off && !showAll) hidden++;
      return !off || showAll;
    });
    const section = (title: string, all: OrganId[], lead = '') => { const ids = shown(all); return !ids.length && !lead ? '' : `<div class="pal-title">${title}</div><div class="pal-row">${lead}${ids.map((id) => {
      const d = ORGAN_BY_ID[id];
      const mine = sim.organs.filter((o) => o.organ === id);
      const glow = GLOW[id] ?? COLOR[id];
      if (d.kind === 'theme' && mine.length) {
        return levelCard(id, d.name, GLYPH[id], COLOR[id], glow, this.scan?.tiles[id], mine[0].level, sim.organUpgradeCost(mine[0]), d.unlocks ?? [], d.signature ? VERB[d.signature] ?? d.signature : undefined);
      }
      const price = sim.organCost(id);
      const afford = sim.canAffordOrgan(price);
      const pooled = !!sim.cfg.organPool && !sim.cfg.organPool.includes(id) && !(sim.cfg.startOrgans ?? []).includes(id);
      // An unfolding skirmish (Nov 23 2026): an organ not on the shelf yet says when it comes; one that came at this clear is NEW.
      const opens = sim.organOpensAfter(id);
      const locked = pooled || opens !== null;
      const fresh = sim.unfolds && !locked && SHELF_AFTER[id] > 0 && SHELF_AFTER[id] === sim.wavesCleared;
      const what = d.kind === 'theme' && d.unlocks ? d.unlocks.map(famName).join(', ') : d.blurb;
      return `<button class="under-organ${this.selected === id ? ' on' : ''}${afford ? '' : ' poor'}${locked ? ' locked' : ''}${fresh ? ' fresh' : ''}${mine.length ? ' has' : ''}" data-organ="${id}" style="--acc:${glow}" title="${d.blurb}">
        <b><span class="og" style="color:${COLOR[id]}">${GLYPH[id]}</span> ${d.name}</b>
        ${mine.length ? `<em class="own count">×${mine.length}</em>` : this.shapeSvg(id)}${this.scan?.tiles[id] ? `<img class="pal-tile" alt="" src="${this.scan.tiles[id]}" style="--acc:${glow}">` : ''}
        <span>${what}</span>
        ${fresh ? '<em class="new">NEW</em>' : ''}<i>${opens !== null && !pooled ? `OPENS AFTER WAVE ${opens}` : locked ? (this.plain ? 'LOCKED' : 'LOCKED — get it in the Gene Bay on the ship') : this.priceText(price)}${d.signature ? ` · shares ${VERB[d.signature] ?? d.signature}` : ''}</i>
      </button>`;
    }).join('')}</div>`; };
    const core = levelCard('core', METEOR_THEME.name, '☄', '#ff6a50', '#ff6a50', this.scan?.meteor ?? undefined, sim.coreLevel, sim.organUpgradeCost(null), METEOR_THEME.unlocks, VERB[METEOR_THEME.signature]);
    this.palette.innerHTML = section('THEMES — unlock limbs, power them by level', ORGAN_DEFS.filter((d) => d.kind === 'theme').map((d) => d.id), core)
      + section('ZONES, TISSUE & THE RUMEN', ORGAN_DEFS.filter((d) => d.kind === 'zone' || d.kind === 'root' || d.kind === 'chyme').map((d) => d.id))
      + section('CREEP — organs that make FREE creep nodes', ORGAN_DEFS.filter((d) => d.kind === 'creep').map((d) => d.id))
      // Three small kinds share one block, so the whole tray fits the window (each card says what it is; the readout says the rest).
      + section('MORE — free plinths, free seedlings, units you command', ORGAN_DEFS.filter((d) => d.kind === 'scaffold' || d.kind === 'seeder' || d.kind === 'unit').map((d) => d.id));
    const lockedCount = ORGAN_DEFS.filter((d) => !(d.kind === 'theme' && sim.organs.some((o) => o.organ === d.id)) && lockedOf(d.id)).length;
    if (lockedCount) {
      this.palette.insertAdjacentHTML('afterbegin', `<div class="pal-filter"><button type="button" data-organ-filter>${showAll
        ? 'SHOW ONLY WHAT YOU CAN GROW NOW'
        : `SHOW ALL ORGANS · ${hidden} LOCKED OR LATER`}</button></div>`);
    }

    const cells: string[] = [];
    for (let i = 0; i < u.cells.length; i++) {
      const c = u.cells[i];
      const row = Math.floor(i / u.w);
      const organ = sim.organAt(i);
      let cls = `uc depth-${Math.min(3, Math.floor(row / 2))} k-${c.kind}`;
      let style = '';
      let inner = '';
      let loopAttr = '';
      if (c.kind === 'feature' && c.feature) {
        const f = FEATURES[c.feature];
        inner = `<span class="glyph">${f.glyph}</span><span class="tag">${f.name}</span>`;
        cls += ` f-${c.feature}`;
      } else if (c.kind === 'deposit' && c.deposit && !organ && !sim.isUncovered(i)) {
        // Something is buried here — grow closer to find out what.
        inner = '<span class="glyph">?</span>';
        cls += ' d-unknown';
      } else if (c.kind === 'deposit' && c.deposit && !organ) {
        const d = DEPOSITS[c.deposit];
        inner = `<span class="glyph">${d.glyph}</span><span class="tag">${d.name}</span>`;
        cls += ` d-${c.deposit}`;
      } else if (c.kind === 'meteor' && i === u.cells.findIndex((x) => x.kind === 'meteor')) {
        inner = `<span class="tag core">METEOR CORE · LV ${Math.max(sim.coreLevel, fx.get('core')?.level ?? 0)} <em class="up">▲ ${this.priceText(sim.organUpgradeCost(null))}</em></span>`;
      }
      const scan = this.scan;
      if (scan) {
        // The ground under everything: soil darker as it goes down, the hard return of rock,
        // what is buried (or the unknown return until the body grows near), the fixed features.
        const tileOf = (): string | undefined => {
          if (c.kind === 'rock') return scan.tiles.rock;
          if (c.kind === 'feature' && c.feature) return scan.tiles[c.feature];
          if (c.kind === 'deposit' && c.deposit) return sim.isUncovered(i) ? scan.tiles[c.deposit] : scan.tiles.unknown;
          return scan.tiles[`soil-${Math.min(3, Math.floor(row / 2))}`];
        };
        const t = c.kind === 'meteor' ? undefined : tileOf();
        if (t) style = `background-image:url('${t}');`;
        // What is buried (once resolved) and the features are alive too, each in its own phase.
        const lk = c.kind === 'feature' ? c.feature : c.kind === 'deposit' && c.deposit && sim.isUncovered(i) ? c.deposit : null;
        const cellLoop = lk && !organ ? scan.loops?.tiles[lk] : undefined;
        let resolving = false;
        if (c.kind === 'deposit' && c.deposit && !organ && sim.isUncovered(i)) {
          if (!this.revealedAt.has(i)) this.revealedAt.set(i, this.settled ? performance.now() : 0);
          const age = performance.now() - this.revealedAt.get(i)!;
          if (age < SCAN_IN) { resolving = true; cls += ' scan-in'; style += `animation-delay:-${Math.round(age)}ms;`; }
        }
        if (cellLoop && !resolving) { cls += ' alive'; style = ''; loopAttr = loopData(cellLoop, phaseOf(i + 7919)); }
        const staged = this.stageArt();
        if (c.kind === 'meteor' && i === u.cells.findIndex((x) => x.kind === 'meteor') && staged) {
          // The bottom of the stage's one picture: exactly the meteor's 3 by 2 cells below its ground line.
          const loop = this.stageLoop(staged);
          inner += loop
            ? `<div class="meteor-img staged alive" style="${loopStyle(loop, scan.loops!.fps, 0)}"></div>`
            : `<div class="meteor-img staged" style="background-image:url('${staged.file}')"></div>`;
        } else if (c.kind === 'meteor' && i === u.cells.findIndex((x) => x.kind === 'meteor') && scan.meteor) {
          inner += `<div class="meteor-img" style="background-image:url('${scan.meteor}')"></div>`;
        }
        // The top row lies under the street: a Seeding Gland must touch it.
        if (row === 0 && this.selected && (ORGAN_BY_ID[this.selected] as { surface?: boolean }).surface) cls += ' surface-lane';
      }
      if (organ) {
        cls += ` has-organ o-${organ.organ}`;
        style = `background:${COLOR[organ.organ]};`;
        if (scan) {
          // An organ of several cells: this cell's piece of the one picture of the whole organ, turned with it.
          const whole = scan.shapes?.organs[organ.organ];
          const piece = whole ? whole.shape[organ.cells.indexOf(i)] : undefined;
          const t = scan.tiles[organ.organ];
          style = `--acc:${GLOW[organ.organ] ?? COLOR[organ.organ]};${t && !piece ? `background-image:url('${t}');` : ''}`;
          if (!this.bornAt.has(organ.id)) this.bornAt.set(organ.id, this.settled ? performance.now() : 0);
          const age = performance.now() - this.bornAt.get(organ.id)!;
          // It grows in cell by cell from the top: each row a little after the one above.
          const lag = (row - Math.min(...organ.cells.map((x) => Math.floor(x / u.w)))) * 90;
          if (age < SCAN_IN + lag) {
            cls += ' scan-in'; style += `animation-delay:${Math.round(lag - age)}ms;`;
            if (whole && piece) inner += shapeCut(whole, piece, organ.rot);
          } else {
            // Alive once scanned in: from its first frame (the still it scanned in as) when it has just
            // grown, else in its own phase; every cell of one organ in step.
            const loop = scan.loops?.tiles[organ.organ];
            const born = this.bornAt.get(organ.id)!;
            const anchor = born ? born + SCAN_IN : phaseOf(organ.id);
            if (whole && piece) {
              // The whole organ's loop: every cell of it on the one anchor, so all show the same frame.
              cls += ' alive';
              style = `--acc:${GLOW[organ.organ] ?? COLOR[organ.organ]};`;
              const [cw, ch] = scan.shapes!.cell;
              loopAttr = loopData({ strip: whole.atlas, count: whole.count, pingpong: whole.pingpong }, anchor)
                + ` data-cut="${whole.cols}|${whole.fw}|${whole.fh}|${piece[0] * cw}|${piece[1] * ch}|${cw}|${ch}|${organ.rot}"`;
            } else if (loop) { cls += ' alive'; style = `--acc:${GLOW[organ.organ] ?? COLOR[organ.organ]};`; loopAttr = loopData(loop, anchor); }
          }
          // Where two organs that share touch, the edge between them pulses.
          const shares = (n: number): boolean => {
            if (n < 0 || n >= u.cells.length) return false;
            if (u.cells[n].kind === 'meteor') return ORGAN_BY_ID[organ.organ].kind === 'theme' || organ.organ === 'root';
            const o = sim.organAt(n);
            if (!o || o === organ) return false;
            const a = ORGAN_BY_ID[organ.organ].kind, b = ORGAN_BY_ID[o.organ].kind;
            return (a === 'theme' || a === 'root') && (b === 'theme' || b === 'root')
              || (organ.organ === 'bladder' && b === 'creep') || (o.organ === 'bladder' && a === 'creep');
          };
          const w = u.w;
          const sides = [
            shares(i - w) ? 's-t' : '', shares(i + w) ? 's-b' : '',
            i % w !== 0 && shares(i - 1) ? 's-l' : '', i % w !== w - 1 && shares(i + 1) ? 's-r' : '',
          ].filter(Boolean);
          if (sides.length) inner += `<span class="share ${sides.join(' ')}"></span>`;
          // A Seeding Gland's launch tube: what it fires goes up through the street.
          if (organ.organ === ('seeder' as OrganId) && row === 0) { inner += '<span class="launch"></span>'; cls += ' has-launch'; }
        }
        // Borders only where the organ ends, so each shape reads as one body.
        const same = (n: number) => organ.cells.includes(n);
        const w = u.w;
        const edge = [
          !same(i - w) ? 'bt' : '', !same(i + w) ? 'bb' : '',
          i % w === 0 || !same(i - 1) ? 'bl' : '', i % w === w - 1 || !same(i + 1) ? 'br' : '',
        ].filter(Boolean).join(' ');
        cls += ` ${edge}`;
        if (i === organ.cells[0]) {
          const lv = ORGAN_BY_ID[organ.organ].kind === 'theme' ? `<span class="pow">LV${Math.max(organ.level, fx.get(organ.organ)?.level ?? 0)} <em class="up">▲ ${this.priceText(sim.organUpgradeCost(organ))}</em></span>` : '';
          inner += `<span class="organ">${GLYPH[organ.organ]}</span>${lv}`;
        } else if (organ.organ === 'bladder' && i === organ.cells[1]) {
          // The bladder's RECIPE, in the same marks as its nodes on the map and in the tray.
          const r = sim.bladderRate(organ);
          inner += `<span class="recipe">${strainIcons(sim.bladderStrain(organ))}</span><span class="rate">${r.per}/${r.every === 1 ? 'turn' : `${r.every} turns`}${r.atWaveStart ? ` +${r.atWaveStart}@wave` : ''}</span>`;
        }
      }
      cells.push(`<div class="${cls}" style="${style}" data-cell="${i}"${organ ? ` data-oid="${organ.id}"` : ''}${loopAttr}>${inner}</div>`);
    }
    // A zone organ's zone is always faintly on the scan: a soft pulsing ring round it. Not over another organ
    // (Oct 1 2026): a ring round each of its cells cut the organ back into squares; hovering the zone organ still
    // lights every cell of its zone, organs too.
    if (this.scan) {
      const w = u.w;
      for (const o of sim.organs) {
        if (ORGAN_BY_ID[o.organ].kind !== 'zone') continue;
        for (let i = 0; i < u.cells.length; i++) {
          if (o.cells.includes(i) || sim.organAt(i)) continue;
          if (o.cells.some((c) => Math.max(Math.abs((c % w) - (i % w)), Math.abs(Math.floor(c / w) - Math.floor(i / w))) <= 1)) {
            cells[i] = cells[i].replace('class="uc ', `class="uc zq `).replace('style="', `style="--zc:${GLOW[o.organ]};`);
          }
        }
      }
    }
    this.settled = true;
    this.grid.style.gridTemplateColumns = `repeat(${u.w}, 1fr)`;
    this.grid.innerHTML = cells.join('');
    // The living tiles are drawn on one canvas under the cells (src/ui/underAlive.ts).
    const fps = this.scan?.loops?.fps ?? this.scan?.shapes?.fps;
    if (fps) (this.alive ??= new UnderAlive(this.grid, fps)).scan();
    // Something is still scanning in: draw again when it has.
    if (this.scan && this.grid.querySelector('.scan-in')) {
      window.setTimeout(() => { this.lastKey = ''; if (this.open) this.render(); }, SCAN_IN + 600);
    }
    this.renderSummary();
    this.paintGhost();
    this.updateStatus();
  }

  private foldSummary(open: boolean): void {
    this.give.classList.toggle('open', open);
    this.giveToggle.setAttribute('aria-expanded', String(open));
  }

  /** What the organs are doing to the surface: every drawable theme, its level and shared verbs. */
  private renderSummary(): void {
    const sim = this.getSim();
    const fx = sim.organEffects();
    const rows: string[] = [];
    for (const [theme, e] of fx) {
      const name = theme === 'core' ? METEOR_THEME.name : ORGAN_BY_ID[theme].name;
      const fams = theme === 'core' ? METEOR_THEME.unlocks : ORGAN_BY_ID[theme].unlocks ?? [];
      const counts = new Map<string, number>();
      for (const p of e.pips) counts.set(p.family, (counts.get(p.family) ?? 0) + 1);
      const shared = [...counts].map(([f, n]) => `+${n > 1 ? `${n}× ` : ''}${VERB[f as TowerFamily] ?? f}`).join(', ');
      // Above the level bought (the card's LV): say where the rest comes from, or the two numbers read as a mistake.
      const lift = e.level > e.base ? ` <span class="lift">(LV${e.base} bought, ${liftText(e.why)})</span>` : '';
      rows.push(`<div><b>${name} LV${e.level}</b>${lift} → ${fams.map(famName).join(', ')}`
        + `${e.level > 1 ? ` · +${Math.round(ORGAN_LEVEL_POTENCY * (e.level - 1) * 100)}% power` : ''}`
        + `${shared ? ` · ${shared}` : ''}${e.draw > 1.01 ? ` · in your hand ×${e.draw.toFixed(1)} as often` : ''}${e.draw === 0 ? ' · ATROPHIED: never in your hand' : ''}</div>`);
    }
    const bl = sim.organs.filter((o) => o.organ === 'bladder');
    if (bl.length || sim.creepNodes > 0 || sim.organs.some((o) => ORGAN_BY_ID[o.organ].kind === 'creep')) {
      const recipes = bl.map((o) => { const r = sim.bladderRate(o); return `${r.per} every ${r.every === 1 ? 'turn' : `${r.every} turns`}${r.atWaveStart ? ` +${r.atWaveStart} at wave start` : ''}: ${strainIcons(sim.bladderStrain(o))} (${strainLabel(sim.bladderStrain(o))})`; });
      rows.push(`<div><b>CREEP NODES</b> → ${sim.creepNodes} in stock${recipes.length ? ` · bladders: ${recipes.join('; ')}` : ' · no bladder yet'}</div>`);
    }
    const glands = sim.organs.filter((o) => o.organ === 'scaffold');
    if (glands.length || sim.plinths > 0) {
      const soonest = glands.length ? Math.min(...glands.map((o) => sim.scaffoldTurnsLeft(o))) : 0;
      rows.push(`<div><b>PLINTHS</b> → ${sim.plinths} in stock${glands.length ? ` · next in ${soonest} turn${soonest === 1 ? '' : 's'}` : ' · no scaffold gland yet'}</div>`);
    }
    const core = sim.coreStrainBonus();
    if (core.radius || core.slow < 1 || core.dps) {
      rows.push(`<div><b>CORE CREEP</b> → ${[core.radius ? `+${core.radius} cells` : '', core.slow < 1 ? `mire −${Math.round((1 - core.slow) * 100)}%` : '', core.dps ? `burn ${core.dps}/s` : ''].filter(Boolean).join(' · ')}</div>`);
    }
    this.summary.innerHTML = rows.join('');
  }

  private ghostCells(): { cells: number[]; ok: boolean } | null {
    if (!this.selected || this.hoverCell === null) return null;
    const sim = this.getSim();
    const p = placementAnchor(sim, this.selected, this.hoverCell, this.rot, this.pointer?.x, this.pointer?.y);
    if (!p.cells) return null;
    return { cells: p.cells, ok: p.ok };
  }

  private paintGhost(): void {
    for (const el of this.grid.querySelectorAll('.ghost-ok, .ghost-bad, .hover, .zone')) el.classList.remove('ghost-ok', 'ghost-bad', 'hover', 'zone');
    const sim = this.getSim();
    const g = this.ghostCells();
    // A zone organ (being placed, or hovered) lights up the cells its zone covers.
    let zoneOf: number[] | null = null;
    if (g && this.selected && ORGAN_BY_ID[this.selected].kind === 'zone') zoneOf = g.cells;
    const hovered = this.hoverCell !== null ? sim.organAt(this.hoverCell) : undefined;
    if (!g && hovered && ORGAN_BY_ID[hovered.organ].kind === 'zone') zoneOf = hovered.cells;
    if (zoneOf) {
      const w = sim.under.w;
      for (let i = 0; i < sim.under.cells.length; i++) {
        if (zoneOf.includes(i)) continue;
        if (zoneOf.some((c) => Math.max(Math.abs((c % w) - (i % w)), Math.abs(Math.floor(c / w) - Math.floor(i / w))) <= 1)) {
          this.grid.querySelector(`[data-cell="${i}"]`)?.classList.add('zone');
        }
      }
    }
    for (const el of this.grid.querySelectorAll('.linked')) el.classList.remove('linked');
    if (!g && hovered && ORGAN_BY_ID[hovered.organ].kind === 'creep') {
      const u = sim.under;
      const touching = (a: number[], b: number[]) => a.some((c) => neighbours4(u, c).some((n) => b.includes(n)));
      const partners = sim.organs.filter((o) => o !== hovered && touching(o.cells, hovered.cells)
        && (hovered.organ === 'bladder' ? ORGAN_BY_ID[o.organ].kind === 'creep' : o.organ === 'bladder'));
      for (const o of partners) for (const c of o.cells) this.grid.querySelector(`[data-cell="${c}"]`)?.classList.add('linked');
    }
    if (g) {
      for (const c of g.cells) this.grid.querySelector(`[data-cell="${c}"]`)?.classList.add(g.ok ? 'ghost-ok' : 'ghost-bad');
    } else if (this.hoverCell !== null) {
      this.grid.querySelector(`[data-cell="${this.hoverCell}"]`)?.classList.add('hover');
    }
  }

  /** The consequence preview for what is under the pointer. */
  private updateStatus(): void {
    if (this.status.classList.contains('warn')) return;
    const sim = this.getSim();
    const u = sim.under;
    const i = this.hoverCell;
    if (i === null && this.paletteHover) { this.status.textContent = this.cardText(this.paletteHover); return; }
    if (i === null) {
      this.status.textContent = this.selected
        ? `${organSpec(this.selected).name}: hover the board — RIGHT-CLICK (or R) rotates — it must touch the meteor or an organ`
        : 'Pick an organ on the left, then click the board. Click a grown theme organ, the meteor, or its card to LEVEL it.';
      return;
    }
    const c = u.cells[i];
    const organ = sim.organAt(i);
    if (!this.selected) {
      if (c.kind === 'meteor' || (organ && ORGAN_BY_ID[organ.organ].kind === 'theme')) {
        this.status.textContent = this.levelText(organ ?? null);
        return;
      }
      if (organ && organ.organ === 'bladder') {
        const r = sim.bladderRate(organ);
        this.status.textContent = `SPORE BLADDER: grows ${r.per} node${r.per > 1 ? 's' : ''} every ${r.every === 1 ? 'turn' : `${r.every} turns`} (next in ${sim.bladderTurnsLeft(organ)})${r.atWaveStart ? ` (+${r.atWaveStart} when the wave starts)` : ''} — ${strainIcons(sim.bladderStrain(organ))} ${strainLabel(sim.bladderStrain(organ))} (lit: the organs shaping it)`;
        return;
      }
      if (organ && organ.organ === 'rumen') { this.status.textContent = this.rumenText(organ.cells, true); return; }
      if (organ) { this.status.textContent = `${organSpec(organ.organ).name}: ${ORGAN_BY_ID[organ.organ].blurb}`; return; }
      if (c.kind === 'feature' && c.feature) {
        const f = FEATURES[c.feature];
        // TOUCH, not cover: a feature is never grown over. A root next to it carries nothing from it (a playtester, Dec 7
        // 2026: a root from the gut to the sewers did not raise the gut).
        this.status.textContent = `${f.name}: fixed. An organ that TOUCHES it is +${FEATURE_LEVEL} level, a ${organSpec(f.favors).name} +${FEATURE_FAVORED_LEVEL}. The organ itself must touch it: a root does not carry the level.`;
        return;
      }
      if (c.kind === 'deposit' && c.deposit && !sim.isUncovered(i)) { this.status.textContent = 'Something is buried here. Grow within 2 cells to find out what — the deeper, the richer.'; return; }
      // COVER, not touch: a deposit pays when an organ is grown over its cell (a playtester, Dec 7 2026, did not know which).
      if (c.kind === 'deposit' && c.deposit) { this.status.textContent = `${this.depositText(c.deposit, c.pips?.map((p) => p.family), c.pay)}. Grow an organ OVER this cell to take it: paid once.`; return; }
      if (c.kind === 'rock') { this.status.textContent = 'Bedrock: nothing grows here.'; return; }
      this.status.textContent = 'Open ground.';
      return;
    }
    const g = this.ghostCells();
    const sel = this.selected;
    const d = ORGAN_BY_ID[sel];
    if (!g) { this.status.textContent = `${d.name} does not fit here (off the board) — right-click to rotate`; return; }
    if (!g.ok && (d as { surface?: boolean }).surface && !g.cells.some((x) => x < u.w)) {
      this.status.textContent = `${d.name} must touch the SURFACE: one of its cells in the top row, under the street (lit) — it fires what it grows up through the street`;
      return;
    }
    if (!g.ok) {
      this.status.textContent = `${d.name} can't grow here: every cell must be open ground, and it must touch the meteor or an organ`;
      return;
    }
    // What it would do here.
    const parts: string[] = [];
    if (d.unlocks) parts.push(`unlocks ${d.unlocks.map(famName).join(', ')}`);
    const touched = new Set<string>();
    for (const cell of g.cells) {
      for (const n of neighbours4(u, cell)) {
        if (g.cells.includes(n)) continue;
        const nc = u.cells[n];
        if (nc.kind === 'meteor') touched.add(METEOR_THEME.name);
        const o = sim.organAt(n);
        if (o && ORGAN_BY_ID[o.organ].kind === 'theme') touched.add(organSpec(o.organ).name);
        if (o && o.organ === 'root') touched.add('a root (carries adjacency)');
        // Only an organ with a level takes one from a feature (Sim.organEffects): a root, a zone or a creep organ beside
        // the Sewer Main showed "+1 level" and got none.
        if (nc.kind === 'feature' && nc.feature && d.kind === 'theme') {
          const f = FEATURES[nc.feature];
          touched.add(`${f.name} (+${f.favors === sel ? FEATURE_FAVORED_LEVEL : FEATURE_LEVEL} level)`);
        } else if (nc.kind === 'feature' && nc.feature && sel === 'root') touched.add(`${FEATURES[nc.feature].name} (no level: a root carries sharing, not levels)`);
      }
    }
    if (d.kind === 'theme' && touched.size) parts.push(`touches ${[...touched].join(', ')} — sharing ${VERB[d.signature!] ?? d.signature}`);
    else if (touched.size) parts.push(`touches ${[...touched].join(', ')}`);
    if (d.kind === 'zone') parts.push(d.blurb);
    if (sel === 'rumen') { this.status.textContent = `GROW THE RUMEN HERE (${this.priceText(sim.organCost(d.id))}): ${this.rumenText(g.cells, false)}`; return; }
    if (d.kind === 'creep') {
      const bladders = new Set<number>();
      for (const cell of g.cells) for (const n of neighbours4(u, cell)) { const o = sim.organAt(n); if (o && o.organ === 'bladder') bladders.add(o.id); }
      const meteorTouch = g.cells.some((cell) => neighbours4(u, cell).some((n) => u.cells[n].kind === 'meteor'));
      const recipe = d.creep === 'pace' || d.creep === 'bud' || d.creep === 'swell' || d.creep === 'catapult' || d.creep === 'mire' || d.creep === 'acid';
      if (recipe) {
        const coreToo = meteorTouch && (d.creep === 'swell' || d.creep === 'mire' || d.creep === 'acid');
        parts.push(bladders.size || coreToo
          ? `shapes ${bladders.size ? `${bladders.size} bladder${bladders.size > 1 ? 's' : ''}` : ''}${bladders.size && coreToo ? ' and ' : ''}${coreToo ? 'the CORE creep' : ''}`
          : 'touches NO bladder — it only shapes the bladders (or meteor) it touches');
      } else parts.push(d.blurb);
    }
    const deps = g.cells.map((x) => u.cells[x]).filter((x) => x.kind === 'deposit' && x.deposit && !x.claimed);
    for (const dep of deps) parts.push(`covers ${dep === undefined ? '' : this.depositText(dep.deposit!, dep.pips?.map((p) => p.family), dep.pay)}`);
    this.status.textContent = `GROW ${d.name.toUpperCase()} HERE (${this.priceText(sim.organCost(d.id))}): ${parts.join(' · ')}`;
  }

  /**
   * THE RUMEN where it stands (or would): which limbs' kills feed it, how much a body, and its ferment (DESIGN.md "THE RUMEN").
   * Its yield is all placement and play, so the readout says it in those terms.
   */
  private rumenText(cells: number[], grown: boolean): string {
    const sim = this.getSim();
    const r = sim.rumenFor(cells);
    const themeName = (t: OrganId | 'core') => (t === 'core' ? METEOR_THEME.name : organSpec(t).name);
    const fams = r.feeds.flatMap((t) => (t === 'core' ? METEOR_THEME.unlocks : ORGAN_BY_ID[t].unlocks ?? []));
    const feed = r.feeds.length
      ? `FEEDS ON what ${fams.map(famName).join(', ')} kill (it touches ${r.feeds.map(themeName).join(', ')}): +${r.perBody} ◆ a body, up to ${r.feedCap} a wave${grown ? ` (${Math.min(sim.rumenFed, r.feedCap)} this wave)` : ''}`
      : 'touches NO theme organ: no limb feeds it (grow it beside the meteor or a theme, or reach one with roots)';
    const bank = Math.floor(sim.chyme);
    const fermentNow = Math.min(r.fermentCap, Math.floor(bank / 10));
    const ferment = `FERMENTS what you keep: +1 ◆ per 10 banked at every clear, up to ${r.fermentCap} (level ${r.level}${r.level > 1 ? ': hearts and features raise both caps' : ': a heart zone or a feature raises both caps'}) — kept now ${bank}, so +${fermentNow}`;
    const made = grown ? ` · made ${Math.floor(sim.rumenEarned)} ◆ this run` : '';
    return `RUMEN: ${feed} · ${ferment}${made}`;
  }

  /** A grown theme organ (null: the meteor) under the pointer or its card: its level now, the next one's price and what it gives. */
  private levelText(organ: Organ | null): string {
    const sim = this.getSim();
    const cost = sim.organUpgradeCost(organ);
    const bought = organ ? organ.level : sim.coreLevel;
    // The level in effect: the level bought, and what the organ touches and lies in (organEffects).
    const e = sim.organEffects().get(organ ? organ.organ : 'core');
    const lv = Math.max(bought, e?.level ?? bought);
    const name = organ ? organSpec(organ.organ).name : METEOR_THEME.name;
    const fams = (organ ? ORGAN_BY_ID[organ.organ].unlocks ?? [] : METEOR_THEME.unlocks).map(famName).join(', ');
    const p = Math.round(ORGAN_LEVEL_POTENCY * 100), t = Math.round(ORGAN_LEVEL_TEMPO * 100);
    const now = lv > 1 ? ` (its limbs now +${p * (lv - 1)}% power, +${t * (lv - 1)}% speed)` : '';
    const from = lv > bought && e ? ` = ${bought} bought ${liftText(e.why)}` : '';
    const free = lv > bought ? '' : ' A feature it touches, or a heart zone over it, adds a level for free.';
    const pay = sim.canAffordOrgan(cost) ? 'CLICK TO LEVEL IT' : `NOT ENOUGH ${sim.meatOrgans ? 'MEAT' : 'CHYME'} YET (you have ${this.walletText()})`;
    return `${name.toUpperCase()} LV ${lv}${from}${now}. Each level: ${fams} +${p}% power, +${t}% speed, in your hand more often.${free} → LV ${lv + 1} for ${this.priceText(cost)}. ${pay}.`;
  }

  /** The whole of a card in the tray, for the readout while the pointer is on it. */
  private cardText(key: string): string {
    const sim = this.getSim();
    if (key === 'core') return this.levelText(null);
    const id = key as OrganId;
    const d = ORGAN_BY_ID[id];
    if (!d) return '';
    const mine = sim.organs.filter((o) => o.organ === id);
    if (d.kind === 'theme' && mine.length) return this.levelText(mine[0]);
    if (id === 'rumen' && mine.length) return this.rumenText(mine[0].cells, true);
    const locked = !!sim.cfg.organPool && !sim.cfg.organPool.includes(id) && !(sim.cfg.startOrgans ?? []).includes(id);
    const kind: Record<string, string> = {
      theme: `one of a kind: unlocks ${(d.unlocks ?? []).map(famName).join(', ')} into your draw${d.signature ? `, and shares ${VERB[d.signature] ?? d.signature} with the theme organs it touches` : ''}`,
      seeder: 'must touch the SURFACE (a cell in the top row): shoots a free Seedling limb up every 2 turns',
      unit: 'grows units you command: born at the body at the wave clear, paid for then',
      scaffold: 'FREE plinths: raise a limb, or level a roof for a big one',
    };
    const parts = [`${d.name.toUpperCase()} (${this.priceText(sim.organCost(id))})`, kind[d.kind] ?? '', d.blurb];
    if (mine.length) parts.push(`you have ${mine.length}`);
    const opens = sim.organOpensAfter(id);
    if (opens !== null) parts.push(`not on the shelf yet: it opens after wave ${opens}`);
    else parts.push(locked ? (this.plain ? 'LOCKED' : 'LOCKED — get it in the Gene Bay on the ship') : 'click to pick it, then click the board');
    return parts.filter(Boolean).join(' — ');
  }

  private depositText(kind: keyof typeof DEPOSITS, pips?: string[], pay?: { war?: number; science?: number; royal?: number; biomass?: number }): string {
    const d = DEPOSITS[kind];
    const p = pay ?? d.now;
    const now = [
      p.war ? `+${p.war} war` : '', p.science ? `+${p.science} science` : '',
      p.royal ? `+${p.royal} royal point${p.royal > 1 ? 's' : ''}` : '', p.biomass ? `+${p.biomass} mass` : '',
      pips?.length ? `banks ${pips.map((f) => famName(f as TowerFamily)).join(' + ')} for your next limb` : '',
    ].filter(Boolean).join(', ');
    return `${d.name.toUpperCase()}: ${now}`;
  }
}

