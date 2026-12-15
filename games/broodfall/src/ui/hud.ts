/**
 * DOM HUD: the empire's operator software. Reads sim state, renders panels,
 * translates sim events into the broadcast voice, and reports player intent
 * back to main.ts via callbacks.
 */
import { Sim, towerSpec } from '../sim/sim';
import { UPGRADES, UPGRADE_COST } from '../../content/upgrades';
import { BALANCE as B } from '../../content/data';
import { artUrl, loadManifest, type LimbArt } from '../render/art';
import { idleFrames, phaseOf } from '../render/idleClock';
import { aliveSwitchedOn } from './alive';
import { setStyle, setText } from './dom';
import { onSmallArt, smallArt, swapSmallArt } from './smallArt';

/** The limbs' baked pictures, once the manifest has loaded: a card shows its limb (null: text only). */
let limbArt: Record<string, LimbArt> | null = null;

/** `?smallahead=0`: the hand makes copies only of the limbs that it can draw now (see the hand's rebuild). */
const AHEAD = typeof location === 'undefined' || new URLSearchParams(location.search).get('smallahead') !== '0';

/** The first idle frame of a limb, as a CSS background `size` px square, cut from its atlas. */
function cardArt(family: string, size: number): string {
  const a = limbArt?.[family];
  if (!a) return '';
  const i = a.anims.idle.start;
  const k = size / a.frame;
  const sheet = a.cols * a.frame * k;
  const url = smallArt(new URL(artUrl(a.atlas), document.baseURI).href, sheet);
  return `background-image:url("${url}");background-size:${sheet}px auto;background-position:-${(i % a.cols) * size}px -${Math.floor(i / a.cols) * size}px`;
}

/**
 * The hand's limbs are alive (Oct 1 2026, notes/VIDEO-AUDIT.md): each card's picture steps through its limb's own
 * idle, the frames the board plays (no video, no new art), on ONE timer at the idle's 12 frames a second, each card
 * in its own phase. A frame is written only when it changes; nothing is read from the layout. Still under Settings >
 * Reduce motion (html.reduce-motion), in a hidden tab, and under automation unless asked for (src/ui/alive.ts).
 */
let cardTimer = 0;
function animateCards(hand: HTMLElement, size: number): void {
  if (cardTimer || !aliveSwitchedOn()) return;
  const t0 = performance.now();
  cardTimer = window.setInterval(() => {
    if (document.hidden || document.documentElement.classList.contains('reduce-motion')) return;
    const t = (performance.now() - t0) / 1000;
    for (const el of hand.querySelectorAll<HTMLElement>('.card-art[data-limb]')) {
      const a = limbArt?.[el.dataset.limb!];
      if (!a || a.anims.idle.count < 2) continue;
      const f = idleFrames(a.anims.idle, t, phaseOf(Number(el.dataset.k) + 1)).a;
      if (el.dataset.f === String(f)) continue;
      el.dataset.f = String(f);
      el.style.backgroundPosition = `-${(f % a.cols) * size}px -${Math.floor(f / a.cols) * size}px`;
    }
  }, 1000 / 12);
}
import type { Caste, CasteFocus, OrganId, RootDir, SimEvent, TargetMode, Tower, TowerFamily, UpgradeChoice } from '../sim/types';

import { CARD_DESC, layerTag } from '../../content/limbText';
import { evolutionDelta, handCard, limbCard, traitsLine } from './limbStats';
import { hideLimbCard, showHandCard } from './limbCard';
export { PIP_DESC, layerTag } from '../../content/limbText';

const FEED_LINES: Partial<Record<SimEvent['kind'], (e: SimEvent) => { text: string; cls: string }>> = {
  // A kill is not meat yet: the body is "resource acquired" when the creep digests it (src/sim/types.ts Corpse).
  kill: (e) => e.kind === 'kill'
    ? { text: `specimen neutralized — ${e.caste} caste`, cls: e.caste === 'science' ? 'sci' : e.caste === 'royal' ? 'royal' : '' }
    : { text: '', cls: '' },
  digested: (e) => {
    if (e.kind !== 'digested') return { text: '', cls: '' };
    const caste = e.meat.royal > 0 ? 'royal' : e.meat.science > 0 ? 'science' : 'war';
    // The chyme the body rendered beside its meat (DESIGN.md "Chyme"): the link between eating and organs, as it happens.
    const what = [...(['war', 'science', 'royal'] as const).filter((k) => e.meat[k] > 0).map((k) => `${e.meat[k]} ${k}`), ...(e.chyme ? [`${e.chyme} ◆ chyme`] : [])].join(' + ');
    if (!what) return { text: '', cls: '' };
    return { text: e.bodies > 1 ? `resource acquired — ${e.bodies} specimens digested (${what})` : `resource acquired — ${what}`, cls: caste === 'science' ? 'sci' : caste === 'royal' ? 'royal' : '' };
  },
  eaten: () => ({ text: 'specimen consumed whole', cls: 'hot' }),
  built: (e) => e.kind === 'built'
    ? { text: e.pips > 0 ? `limb cultivated (+${e.pips} traits)` : 'limb cultivated', cls: '' }
    : { text: '', cls: '' },
  cannibalized: (e) => e.kind === 'cannibalized'
    ? { text: `limb eaten: ${e.donor} → ${e.into}`, cls: 'hot' }
    : { text: '', cls: '' },
  butchered: (e) => e.kind === 'butchered'
    ? { text: `limb reclaimed: ${e.family} (+${e.refund} meat salvage)`, cls: 'hot' }
    : { text: '', cls: '' },
  'organ-built': (e) => e.kind === 'organ-built'
    ? { text: `internal structure grown: ${e.organ}`, cls: '' }
    : { text: '', cls: '' },
  'wave-start': (e) => e.kind === 'wave-start'
    ? { text: `assault from the ${sideWords(e.sides).toLowerCase()} — tier ${e.tier}`, cls: 'hot' }
    : { text: '', cls: '' },
  'researchers-arrive': () => ({ text: 'curious specimens inbound', cls: 'sci' }),
  'clot-hurled': () => ({ text: 'growth medium deployed downrange', cls: '' }),
  'clot-landed': () => ({ text: 'remote site seeded — new ground taking', cls: 'hot' }),
  'bile-landed': (e) => e.kind === 'bile-landed'
    ? { text: e.hits > 0 ? `bile strike: ${e.hits} specimens dissolving` : 'bile strike: no contacts', cls: 'hot' }
    : { text: '', cls: '' },
  'broodling-lost': () => ({ text: 'expendable subunit expended', cls: '' }),
  'meat-stolen': (e) => e.kind === 'meat-stolen'
    ? { text: `ASSET PILFERED: ${e.amount} war meat — intercept the courier`, cls: 'hot' }
    : { text: '', cls: '' },
  'meat-recovered': (e) => e.kind === 'meat-recovered'
    ? { text: `courier neutralized — ${e.amount} meat recovered`, cls: 'sci' }
    : { text: '', cls: '' },
  'tower-stolen': (e) => e.kind === 'tower-stolen'
    ? { text: `SPECIMEN LOSS: a ${e.family} is being carried off — intercept`, cls: 'hot' }
    : { text: '', cls: '' },
  'courier-tagged': () => ({ text: 'COURIER TAGGED — your limbs hold fire on it: let it run home with a limb', cls: 'sci' }),
  'royal-captured': (e) => e.kind === 'royal-captured' ? { text: `ROYAL CAGED: the ${e.enemy} is grafted and walks for you now`, cls: 'royal' } : { text: '', cls: '' },
  'tower-recovered': (e) => e.kind === 'tower-recovered'
    ? { text: e.refunded ? `${e.family} recovered — ground taken, meat refunded` : `${e.family} recovered and re-rooted`, cls: 'sci' }
    : { text: '', cls: '' },
  'cannon-deployed': (e) => e.kind === 'cannon-deployed'
    ? { text: e.enemy === 'dartgun' ? 'sedation battery emplaced — shield your limbs' : 'siege cannon emplaced — silence it', cls: 'hot' }
    : { text: '', cls: '' },
  promoted: (e) => e.kind === 'promoted'
    ? { text: `local response promoted: ${e.from} → ${e.to}`, cls: 'royal' }
    : { text: '', cls: '' },
  'royal-incoming': () => ({ text: 'priority asset detected: ROYAL', cls: 'royal' }),
  'royal-escaped': () => ({ text: 'the royal got away: another will come in a later wave', cls: 'royal' }),
  evolved: (e) => e.kind === 'evolved'
    ? { text: `${e.family} evolved — stage ${e.stage}${e.choice}: ${e.name}`, cls: e.stage === 3 ? 'royal' : 'sci' }
    : { text: '', cls: '' },
  reborn: (e) => e.kind === 'reborn'
    ? { text: `${e.family} reborn from the reliquary`, cls: 'sci' }
    : { text: '', cls: '' },
  budded: (e) => e.kind === 'budded'
    ? { text: `mitosis: a ${e.family} buds`, cls: 'sci' }
    : { text: '', cls: '' },
  'meat-cleared': (e) => e.kind === 'meat-cleared'
    ? { text: `unspent meat spoiled: ${e.war} war${e.science > 0 ? `, ${e.science} science` : ''}${e.chyme ? ` · ${e.scienceIn} unspent science rendered into +${e.chyme} ◆ chyme` : ''}`, cls: 'hot' }
    : { text: '', cls: '' },
  'node-grown': (e) => e.kind === 'node-grown'
    ? { text: `spore bladder: +${e.count} creep node${e.count > 1 ? 's' : ''}`, cls: 'sci' }
    : { text: '', cls: '' },
  // Spore Mules and the brood-on-creep rule (Collins, Oct 2 2026).
  'mule-born': () => ({ text: 'mule sac: a SPORE MULE is ready — select it, walk it out, DEPLOY (D)', cls: 'sci' }),
  'mule-rooted': () => ({ text: 'spore mule rooted: a new creep node', cls: 'sci' }),
  'mule-lost': () => ({ text: 'SPORE MULE LOST before it rooted — escort the next one', cls: 'hot' }),
  'mother-off-creep': () => ({ text: 'the creep under a Broodmother is gone: she stops brooding and fights', cls: 'hot' }),
  'chyme-tally': (e) => e.kind === 'chyme-tally'
    ? { text: `◆ chyme rendered: +${e.earned} (${e.digested} digested${e.rumen ? `, ${e.rumen} from the Rumen` : ''}${e.science ? `, ${e.science} from leftover science` : ''}, ${e.ration} for the clear) · ${e.bank} for organs`, cls: 'sci' }
    : { text: '', cls: '' },
  'shelf-opened': (e) => e.kind === 'shelf-opened' ? { text: `new organs on the shelf: ${e.title.toLowerCase()} (${e.line})`, cls: 'sci' } : { text: '', cls: '' },
  'court-opened': () => ({ text: 'the court takes the field: royal meat for the decrees', cls: 'royal' }),
  'organ-upgraded': (e) => e.kind === 'organ-upgraded'
    ? { text: `organ levelled: ${e.organ} → LV${e.level}`, cls: 'sci' }
    : { text: '', cls: '' },
  'relic-banked': (e) => e.kind === 'relic-banked'
    ? { text: `reliquary banks ${e.pips} bonuses from the fallen ${e.family}`, cls: 'sci' }
    : { text: '', cls: '' },
  'structure-lost': (e) => e.kind === 'structure-lost'
    ? { text: `limb lost: ${e.what}`, cls: 'hot' }
    : { text: '', cls: '' },
  'royal-decree': (e) => e.kind === 'royal-decree'
    ? { text: `royal decree: ${e.name}${e.family ? ` (${e.family})` : ''}`, cls: 'royal' }
    : { text: '', cls: '' },
  'limb-promoted': (e) => e.kind === 'limb-promoted'
    ? { text: `consort's favour: the ${e.family} is promoted (+1 ${e.family} bonus)`, cls: 'royal' }
    : { text: '', cls: '' },
  'surgery-under-fire': (e) => e.kind === 'surgery-under-fire'
    ? { text: `SURGERY UNDER FIRE: the ${e.family} grafts for ${e.seconds.toFixed(1)}s — it holds fire and bleeds`, cls: 'hot' }
    : { text: '', cls: '' },
  'graft-took': (e) => e.kind === 'graft-took'
    ? { text: `graft took: the ${e.family} is in the fight`, cls: 'sci' }
    : { text: '', cls: '' },
  burrowed: () => ({ text: 'burrowed through: a new way into the city (and out of it)', cls: 'hot' }),
  'sealed-in': () => ({ text: 'the body has walled itself in: burrow through a wall into the smoke to grow again', cls: 'hot' }),
};

export interface HudCallbacks {
  onSelectCard(index: number | null): void;
  onDiscardCard(index: number): void;
  onArmOrgan(organ: OrganId | null): void;
  onRoyalSurge(): void;
  onSpeed(mult: number): void;
  onRestart(): void;
  onSetPriority(towerId: number, mode?: TargetMode, caste?: CasteFocus): void;
  onSetFacing(towerId: number, dir: RootDir): void;
  onEvolve(towerId: number, choice: UpgradeChoice): void;
  /** A royal decree bought on a limb (its panel): the crown. */
  onCrown(towerId: number): void;
  /** The crown button is hovered (the limb's id) or left (null): the board previews the crown's shelter. */
  onCrownHover(towerId: number | null): void;
  /** An evolution choice is hovered (the limb and the choice) or left (null): the board previews the reach it gives. */
  onEvolveHover(pick: { towerId: number; choice: UpgradeChoice } | null): void;
}

/** "S" / "N+E" (Sim.gateSide letters) as words: "SOUTH", "NORTH AND EAST". A lone letter read like a typo (Nov 26 2026). */
/**
 * The line under the phase (Nov 26 2026 playtest: "WAVE 1" under ASSAULT FORMING read as the wave to come, when it was
 * the last one started). In a wave: that wave, its tier and its risk. Between waves (forming, the draft): the wave that
 * comes, ITS tier, and what it brings; the last wave's risk is not shown there. "OF 12" on a hold order.
 */
export function waveLine(o: {
  siege: boolean; wave: number; tierOf: (wave: number) => number; holdWaves: number | null;
  risk: number; mass: number; next: string; intelHidden: boolean;
}): string {
  const n = o.siege ? o.wave : o.wave + 1;
  const of = o.holdWaves && n <= o.holdWaves ? ` OF ${o.holdWaves}` : '';
  return `WAVE ${n}${of} · TIER ${o.tierOf(n)}`
    + (o.siege && o.risk > 0 ? ` · RISK ${o.risk}` : '')
    + ` · MASS ${o.mass}`
    + (o.next ? ` · NEXT: ${o.next}` : o.intelHidden ? ' · NEXT: unknown' : '');
}

export function sideWords(sides: string): string {
  const name: Record<string, string> = { N: 'NORTH', S: 'SOUTH', E: 'EAST', W: 'WEST' };
  const parts = sides.split('+').map((s) => name[s.trim()] ?? s.trim()).filter(Boolean);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} AND ${parts[parts.length - 1]}` : parts[0] ?? sides;
}

export class Hud {
  private cb: HudCallbacks;
  private el = {
    meat: {
      war: document.querySelector('#meat-war .meat-val') as HTMLElement,
      science: document.querySelector('#meat-science .meat-val') as HTMLElement,
      royal: document.querySelector('#meat-royal .meat-val') as HTMLElement,
      chyme: document.querySelector('#meat-chyme .meat-val') as HTMLElement,
      chymeBox: document.getElementById('meat-chyme') as HTMLElement,
      chymeGain: document.getElementById('chyme-gain') as HTMLElement,
    },
    biomassFill: document.getElementById('biomass-fill')!,
    biomassText: document.getElementById('biomass-text')!,
    phaseName: document.getElementById('phase-name')!,
    waveInfo: document.getElementById('wave-info')!,
    threat: document.querySelector('#dial-threat b') as HTMLElement,
    interest: document.querySelector('#dial-interest b') as HTMLElement,
    coreFill: document.getElementById('core-hp-fill')!,
    hand: document.getElementById('hand')!,
    feed: document.getElementById('feed')!,
    hint: document.getElementById('hint')!,
    overlay: document.getElementById('overlay')!,
    overlayTitle: document.getElementById('overlay-title')!,
    overlayBody: document.getElementById('overlay-body')!,
  };

  selectedCard: number | null = null;
  armedOrgan: OrganId | null = null;
  /** Limb whose inspect panel is open (null = closed). */
  inspectedId: number | null = null;
  private lastHandKey = '';
  private lastEvolveKey = '';
  private lastDirective: 'hold' | 'royal' | 'harvest' = 'hold';

  /** Mission 1 (src/meta/onboarding.ts): a plain tower-defence game; nothing on screen speaks of the ship, the Board or the globe. */
  plain = false;
  /** Mission 1: the HUD parts already shown (once shown, a part stays). */
  private revealed = new Set<string>();

  /**
   * MISSION 1 SHOWS ONE THING AT A TIME (Sep 30 2026 fix pass; notes/PERSONA-ONBOARDING-2026-09-30.md).
   * A new player's first screen showed every system at once. In mission 1 each HUD part waits,
   * hidden (src/onboard.css, body.first-mission), until the run makes it matter: science and royal
   * meat when the first of it is eaten, the threat and interest dials and the ORGANS button after the
   * first wave (the organ stage opens then), creep nodes and plinths when an organ grows them, royal
   * surge with the first royal point, cannibalize once a few limbs stand after the second wave.
   * A part comes in with a short glow, and stays. Nothing about the run changes, only what is drawn.
   */
  private revealForMission1(sim: Sim): void {
    const organ = (id: string) => sim.organs.some((o) => o.organ === id);
    const now: Array<[string, boolean]> = [
      ['science', sim.meat.science > 0],
      ['royal', sim.meat.royal > 0],
      // CHYME the moment the first body is digested (wave 1): the link between eating and organs is seen as it happens.
      ['chyme', sim.chyme >= 1],
      ['dials', sim.wavesCleared >= 1],
      ['organs', sim.wavesCleared >= 1],
      ['nodes', sim.creepNodes > 0 || organ('bladder') || organ('cyst')],
      ['plinths', sim.plinths > 0 || organ('scaffold')],
      ['surge', sim.meat.royal > 0],
      ['cannibal', sim.pendingPips.length > 0 || (sim.wavesCleared >= 2 && sim.towers.length >= 3)],
    ];
    for (const [part, on] of now) {
      if (!on || this.revealed.has(part)) continue;
      this.revealed.add(part);
      document.body.classList.add(`m1-${part}`);
    }
  }

  constructor(cb: HudCallbacks) {
    void loadManifest().then((m) => { limbArt = m?.limbs ?? null; this.lastHandKey = ''; });
    // A small copy of a limb's atlas is ready (src/ui/smallArt.ts): the cards that show that atlas show the copy.
    onSmallArt((atlas, copy) => swapSmallArt(this.el.hand.querySelectorAll<HTMLElement>('.card-art'), atlas, copy));
    this.cb = cb;
    for (const btn of document.querySelectorAll<HTMLElement>('.organ-btn[data-organ]')) {
      btn.addEventListener('click', () => {
        const organ = btn.dataset.organ as OrganId;
        this.armedOrgan = this.armedOrgan === organ ? null : organ;
        this.selectedCard = null;
        cb.onArmOrgan(this.armedOrgan);
        cb.onSelectCard(null);
      });
    }
    document.getElementById('royal-surge')!.addEventListener('click', () => cb.onRoyalSurge());
    document.getElementById('inspect-close')!.addEventListener('click', () => { this.inspectedId = null; });
    for (const btn of document.querySelectorAll<HTMLButtonElement>('#inspect-modes button')) {
      btn.addEventListener('click', () => {
        if (this.inspectedId !== null) cb.onSetPriority(this.inspectedId, btn.dataset.mode as TargetMode);
      });
    }
    for (const btn of document.querySelectorAll<HTMLButtonElement>('#inspect-castes button')) {
      btn.addEventListener('click', () => {
        if (this.inspectedId !== null) cb.onSetPriority(this.inspectedId, undefined, btn.dataset.caste as CasteFocus);
      });
    }
    for (const btn of document.querySelectorAll<HTMLButtonElement>('#inspect-facing button')) {
      btn.addEventListener('click', () => {
        if (this.inspectedId !== null) cb.onSetFacing(this.inspectedId, btn.dataset.dir as RootDir);
      });
    }
    for (const btn of document.querySelectorAll<HTMLButtonElement>('#speed-box button')) {
      btn.addEventListener('click', () => {
        for (const b of document.querySelectorAll('#speed-box button')) b.classList.remove('on');
        btn.classList.add('on');
        cb.onSpeed(Number(btn.dataset.speed));
      });
    }
    document.getElementById('overlay-restart')!.addEventListener('click', () => cb.onRestart());
    // Evolution choices: delegated, because the buttons re-render as meat changes.
    document.getElementById('inspect-evolve')!.addEventListener('click', (ev) => {
      const crown = (ev.target as HTMLElement).closest<HTMLElement>('[data-crown]');
      if (crown && !crown.classList.contains('off') && this.inspectedId !== null) { cb.onCrown(this.inspectedId); this.lastEvolveKey = ''; return; }
      const btn = (ev.target as HTMLElement).closest<HTMLElement>('[data-choice]');
      if (!btn || btn.classList.contains('off') || this.inspectedId === null) return;
      cb.onEvolve(this.inspectedId, btn.dataset.choice as UpgradeChoice);
      cb.onEvolveHover(null); // that choice is taken: the next stage's buttons preview their own when hovered
    });
    // Hovering the crown button shows on the board what a crown here shelters, before it is bought (the hover rule).
    const evolveBox = document.getElementById('inspect-evolve')!;
    evolveBox.addEventListener('pointerover', (ev) => {
      const crown = (ev.target as HTMLElement).closest<HTMLElement>('[data-crown]');
      cb.onCrownHover(crown && this.inspectedId !== null ? this.inspectedId : null);
      // An evolution that changes the limb's reach shows the new reach on the board (a playtester, Dec 8 2026: "upon
      // highlighting an upgrade that changes range of a limb, I'd like to visually see how far it reaches").
      const pick = (ev.target as HTMLElement).closest<HTMLElement>('[data-choice]');
      cb.onEvolveHover(pick && this.inspectedId !== null ? { towerId: this.inspectedId, choice: pick.dataset.choice as UpgradeChoice } : null);
    });
    evolveBox.addEventListener('pointerleave', () => { cb.onCrownHover(null); cb.onEvolveHover(null); });
  }

  setHint(text: string): void {
    this.el.hint.textContent = text;
    // A hint of two or three lines grows upward: the view buttons above it read its height (--hint-h) and keep clear (Nov 26 2026).
    if (!this.hintWatched && typeof ResizeObserver !== 'undefined') {
      this.hintWatched = true;
      const hint = this.el.hint;
      new ResizeObserver(() => {
        hint.parentElement?.style.setProperty('--hint-h', `${hint.offsetHeight}px`);
      }).observe(hint);
    }
  }
  private hintWatched = false;

  pushEvents(events: SimEvent[]): void {
    for (const e of events) {
      if (e.kind === 'won') {
        const d = this.lastDirective;
        const title = d === 'royal' ? 'PRIORITY ASSET NEUTRALIZED'
          : d === 'harvest' ? 'SAMPLE QUOTA FILLED'
          : 'DEPLOYMENT ORDER FULFILLED';
        this.showOverlay(
          title,
          'Deployment complete. Asset recalled for redeployment.'
          + (this.plain ? '' : ' Your service metrics have been forwarded to the Procreation Licensing Board.'),
        );
        continue;
      }
      if (e.kind === 'lost') {
        this.showOverlay(
          'ASSET TERMINATED',
          'Field asset lost to local response. A replacement organism is being cultured. '
          + 'This outcome will not reflect well on your application.',
        );
        continue;
      }
      if (e.kind === 'banked') continue; // too chatty for the feed; the wallet ticks instead
      // The core struck (Nov 22 2026): the integrity bar jolts and what was lost lingers on it a moment (style.css #core-hp-wrap.hit).
      if (e.kind === 'core-hit') { this.coreStruck(e.amount); continue; }
      if (e.kind === 'limb-hit') continue;
      const line = FEED_LINES[e.kind]?.(e);
      if (!line || !line.text) continue;
      // The same line again counts on the newest one ("×3") and keeps it up longer (playtest, Nov 26 2026: a wave of
      // kills stacked nine "resource acquired — 2 war + 1 ◆ chyme" lines over the right of the board at 1366x768).
      const top = this.el.feed.firstElementChild as HTMLElement | null;
      if (top && top.dataset.text === line.text) {
        const n = Number(top.dataset.n ?? 1) + 1;
        top.dataset.n = String(n);
        top.textContent = `${line.text} ×${n}`;
        window.clearTimeout(Number(top.dataset.timer));
        top.dataset.timer = String(window.setTimeout(() => top.remove(), 6500));
        continue;
      }
      const div = document.createElement('div');
      div.className = `feed-item ${line.cls}`;
      div.textContent = line.text;
      div.dataset.text = line.text;
      this.el.feed.prepend(div);
      div.dataset.timer = String(window.setTimeout(() => div.remove(), 6500));
      while (this.el.feed.children.length > 9) this.el.feed.lastChild?.remove();
    }
  }

  /** When the integrity bar last jolted (ms): a swarm keeps it shaking, it does not restart it every bite. */
  private coreStruckAt = -1e9;
  private coreStruck(amount: number): void {
    const wrap = document.getElementById('core-hp-wrap');
    const bar = document.getElementById('core-hp-bar');
    if (!wrap || !bar) return;
    // What was lost: a pale band behind the fill that follows it down a moment later.
    if (!document.getElementById('core-hp-lag')) {
      const lag = document.createElement('div');
      lag.id = 'core-hp-lag';
      lag.style.width = this.el.coreFill.style.width || '100%';
      bar.prepend(lag);
    }
    const now = performance.now();
    if (now - this.coreStruckAt < (amount >= 20 ? 120 : 300)) return;
    this.coreStruckAt = now;
    wrap.classList.remove('hit', 'hit-heavy');
    void wrap.offsetWidth;
    wrap.classList.add(amount >= 20 ? 'hit-heavy' : 'hit');
  }

  /** The hand card under the pointer (its stat card is up), and when it was last refreshed. */
  private handHover: { el: HTMLElement; family: TowerFamily } | null = null;
  private handHoverAt = 0;
  private simRef: Sim | null = null;

  private showHandStats(el: HTMLElement, family: TowerFamily): void {
    this.handHover = { el, family };
    const sim = this.simRef;
    if (!sim) return;
    const banked = sim.pendingPips.length;
    showHandCard(family, handCard(sim, family), el.getBoundingClientRect(),
      `if placed now on the street${banked ? `, with the ${banked} trait${banked > 1 ? 's' : ''} your sacrifice banked` : ''}; a roof adds reach`);
  }

  /** Keep the hand card's stat card true (banked traits, organ levels), and gone when its card is. */
  private refreshHandStats(sim: Sim): void {
    this.simRef = sim;
    const h = this.handHover;
    if (!h) return;
    if (!h.el.isConnected) { this.handHover = null; hideLimbCard('hand'); return; }
    const now = performance.now();
    if (now - this.handHoverAt < 250) return;
    this.handHoverAt = now;
    this.showHandStats(h.el, h.family);
  }

  /** The limb inspect panel: hp, stats, traits, and its targeting controls. */
  private updateInspect(sim: Sim): void {
    const panel = document.getElementById('inspect')!;
    const t = this.inspectedId !== null ? sim.towers.find((x) => x.id === this.inspectedId) : undefined;
    if (!t) {
      this.inspectedId = null;
      panel.classList.add('hidden');
      return;
    }
    panel.classList.remove('hidden');
    const spec = towerSpec(t.family);
    const st = sim.statsOf(t);
    setText(document.getElementById('inspect-name')!, spec.name.toUpperCase());
    const frac = Math.max(0, t.hp / t.maxHp);
    const fill = document.getElementById('inspect-hp-fill')!;
    setStyle(fill, 'width', `${(frac * 100).toFixed(0)}%`);
    setStyle(fill, 'background', frac > 0.4 ? '#7fae52' : 'var(--accent)');
    setText(document.getElementById('inspect-hp-text')!, `${Math.ceil(t.hp)} / ${Math.ceil(t.maxHp)} HP`
      + ((t.shieldMax ?? 0) > 0 ? ` · SHIELD ${Math.ceil(t.shield ?? 0)}/${Math.ceil(t.shieldMax ?? 0)}` : ''));
    // The numbers in the stat card's own words (src/ui/limbStats.ts), compact; each explains itself under the pointer,
    // and hovering the limb on the board shows what each means and where it comes from.
    const card = limbCard(sim, t);
    const statsHtml = '<div class="is-grid">' + card.rows.filter((r) => r.key !== 'hp').map((r) => `<div class="is-${r.key}${r.trend ? ` ${r.trend}` : ''}" title="${r.explain}"><b>${r.label}</b> ${r.value.replace(' attacks/s', '/s')}`
      + `${r.base !== undefined ? ` <span class="is-ex">(base ${r.base})</span>` : ''}</div>`).join('')
      + ((t.streak ?? 0) > 0 && st.streakRamp > 0 ? `<div title="shots held on one target"><b>STREAK</b> ${t.streak}</div>` : '')
      + '</div>';
    const statsEl = document.getElementById('inspect-stats')!;
    if (statsEl.dataset.k !== statsHtml) { statsEl.dataset.k = statsHtml; statsEl.innerHTML = statsHtml; }
    // What it is affecting, in words (the board draws the links).
    setText(document.getElementById('inspect-effect')!, this.effectText(sim, t));
    const facingRow = document.getElementById('inspect-facing-wrap')!;
    facingRow.classList.toggle('hidden', !spec.directional);
    for (const b of document.querySelectorAll<HTMLElement>('#inspect-facing button')) {
      b.classList.toggle('on', (t.facing ?? 'N') === b.dataset.dir);
    }
    const grafting = t.graftUntil !== undefined && t.graftUntil > sim.time
      ? ` · GRAFTING ${(t.graftUntil - sim.time).toFixed(1)}s: holds fire, bleeds double` : '';
    const crowned = t.crowns ? ` · CROWNED${t.crowns > 1 ? ` ×${t.crowns}` : ''}` : '';
    const sheltered = sim.crownsOver(t);
    setText(document.getElementById('inspect-traits')!, traitsLine(t)
      + (t.promotions ? ` · promoted ×${t.promotions}` : '') + crowned
      + (sheltered ? ` · under ${sheltered} crown${sheltered > 1 ? 's' : ''}` : '') + grafting);
    this.renderEvolve(sim, t);
    const armed = st.rate > 0;
    document.getElementById('inspect-modes')!.classList.toggle('muted', !armed);
    document.getElementById('inspect-castes')!.classList.toggle('muted', !armed);
    for (const b of document.querySelectorAll<HTMLElement>('#inspect-modes button')) {
      b.classList.toggle('on', (t.priority ?? 'auto') === b.dataset.mode);
    }
    for (const b of document.querySelectorAll<HTMLElement>('#inspect-castes button')) {
      b.classList.toggle('on', (t.casteFocus ?? 'any') === b.dataset.caste);
    }
  }

  /**
   * EVOLVE: the limb's three-stage tree (Tower Dominion style). The path so far
   * reads as letters; the next stage offers its two options with their price;
   * later stages are shown faint so the player can plan a path.
   */
  private renderEvolve(sim: Sim, t: Tower): void {
    const tree = UPGRADES[t.family];
    const path = t.upgrades ?? [];
    const stage = path.length;
    const cost = stage < 3 ? UPGRADE_COST[stage] : null;
    const cap = sim.evolutionCapOf(t.family);
    const affordable = cost ? sim.canAfford(cost) && stage < cap : false;
    const crownCost = sim.decreeCost('crown');
    const key = `${t.id}|${path.join('')}|${affordable ? 1 : 0}|${cap}|${t.crowns ?? 0}|${sim.meat.royal >= crownCost ? 1 : 0}`;
    if (key === this.lastEvolveKey) return;
    this.lastEvolveKey = key;
    document.getElementById('inspect-path')!.textContent = path.length ? `· ${path.join('')}` : '';
    const box = document.getElementById('inspect-evolve')!;
    // Nothing to evolve and no decree to buy (mission 1: war only): the panel is health and targeting, no locked ladder.
    const bare = cap <= 0 && !sim.royalOpen;
    document.getElementById('inspect')!.classList.toggle('no-evolve', bare);
    if (bare) { box.innerHTML = ''; return; }
    const priceText = (c: { science?: number; royal?: number }) =>
      [c.science ? `${c.science}S` : '', c.royal ? `${c.royal}R` : ''].filter(Boolean).join(' + ');
    const rows: string[] = [];
    for (let i = 0; i < 3; i++) {
      const [a, b] = tree[i];
      if (i < stage) {
        const got = path[i] === 'A' ? a : b;
        rows.push(`<div class="evo-done">${i + 1}${path[i]} · <b>${got.name}</b> — ${got.text}</div>`);
      } else if (i === stage && i >= cap) {
        rows.push(`<div class="evo-later locked">${i + 1}: ${a.name} / ${b.name} — LOCKED${this.plain ? '' : ': take the territory on the globe that unlocks it'}</div>`);
      } else if (i === stage) {
        const price = priceText(UPGRADE_COST[i]);
        const opt = (o: typeof a, c: 'A' | 'B') => `<button class="evo-opt${affordable ? '' : ' off'}" data-choice="${c}"
          title="${o.text}"><b>${c} · ${o.name}</b><span>${o.text}</span>${evolutionDelta(sim, t, c).map((d) => `<em class="evo-delta"${d.more ? ` title="${d.more}"` : ''}>${d.text}</em>`).join('')}<i>${price}</i></button>`;
        rows.push(`<div class="evo-stage">${opt(a, 'A')}${opt(b, 'B')}</div>`);
      } else {
        rows.push(`<div class="evo-later">${i + 1}: ${a.name} / ${b.name}${i >= cap ? ` — LOCKED${this.plain ? '' : ' on the globe'}` : i === 2 ? ' (needs a royal point)' : ''}</div>`);
      }
    }
    if (stage >= 3) rows.push('<div class="evo-later">fully evolved</div>');
    // ROYAL DECREE on this limb: the crown (content/royal.ts). Every other limb near it is sheltered and hits harder.
    // Only where the court can come (royalOpen): a point can be spent there and nowhere else.
    if (!this.plain && sim.royalOpen) {
      const owned = t.crowns ?? 0;
      rows.push(`<div class="evo-stage evo-royal"><button class="evo-opt${sim.meat.royal >= crownCost ? '' : ' off'}" data-crown="1"
        title="Royal decree"><b>♛ ${owned ? `crown again (×${owned + 1})` : 'crown this limb'}</b><span>every OTHER limb within 120px takes 30% less harm and hits 25% harder${owned ? ' — crowns add' : ''}</span><i>${crownCost}R</i></button></div>`);
    }
    box.innerHTML = rows.join('');
  }

  /** One line: what this limb is doing to its neighbours right now. */
  private effectText(sim: Sim, t: Tower): string {
    const links = sim.effectLinks(t);
    const name = (u: Tower) => towerSpec(u.family).name;
    switch (t.family) {
      case 'conduit':
      case 'mosaic': {
        const pool = sim.conduitPool(t).length;
        const target = links.targets[0];
        const verb = t.family === 'conduit' ? 'FUNNELLING' : 'WEAVING';
        const what = t.family === 'conduit' ? 'bonus' : 'distinct type';
        return target
          ? `${verb} ${pool} ${what}${pool === 1 ? '' : (t.family === 'conduit' ? 'es' : 's')} from ${links.sources.length} limb${links.sources.length === 1 ? '' : 's'} → ${name(target).toUpperCase()} · sacrifice to harvest`
          : `pointed at nothing — right-click to rotate toward a limb · holding ${pool} to harvest`;
      }
      case 'amp': {
        const ts = links.targets;
        return ts.length
          ? `AMPLIFYING ${ts.length} limb${ts.length > 1 ? 's' : ''} touching it (${ts.map((x) => name(x)).join(', ').toUpperCase()}) — their bonus counts ×1.5`
          : 'touching no limb — every limb beside its length gets its bonus counts ×1.5';
      }
      case 'twin': {
        const target = links.targets[0];
        return target
          ? `TWINNING ${name(target).toUpperCase()} — ${sim.statsOf(target).volley}× projectiles per shot`
          : 'pointed at nothing — right-click to rotate toward a limb';
      }
      case 'tap': {
        const target = links.targets[0];
        return target
          ? `HOLDING ${name(target).toUpperCase()} IN STASIS · sacrifice this tap to harvest +${target.pips.length + 1} bonus${target.pips.length ? 'es' : ''} (it stays)`
          : 'pointed at nothing — right-click to rotate toward a limb to milk';
      }
      case 'mitosis': {
        const target = links.targets[0];
        return target
          ? `BUDDING ${name(target).toUpperCase()} — a plain copy next to this node every cleared wave (harvest them: it stops when the spaces are full)`
          : 'must point at an ADJACENT limb — right-click to rotate';
      }
      case 'capacitor': {
        const target = links.targets[0];
        return target
          ? `CHARGING ${name(target).toUpperCase()} — ${Math.floor(target.bank ?? 0)} shots banked (fired at 400% speed)`
          : 'pointed at nothing — right-click to rotate toward a limb';
      }
      case 'boomerang': {
        const target = links.targets[0];
        return target
          ? `CALLING BACK ${name(target).toUpperCase()}'s shots — after a hit they fly home to this node`
          : 'pointed at nothing — only projectile limbs qualify (not melee, beams, cones or shells)';
      }
      case 'press': {
        const target = links.targets[0];
        return target ? `PRESSING ${name(target).toUpperCase()} — its war kills pay science` : 'pointed at nothing — right-click to rotate';
      }
      case 'reliquary': {
        const target = links.targets[0];
        return target
          ? `GUARDING ${name(target).toUpperCase()} — if it dies, its ${target.pips.length + 1} bonus${target.pips.length ? 'es are' : ' is'} banked for you`
          : 'pointed at nothing — right-click to rotate';
      }
      case 'choir':
        return `SPEEDING ${links.targets.length} limb${links.targets.length === 1 ? '' : 's'} · +${Math.round((towerSpec('choir').rateAura ?? 0) * sim.auraOf(t).strength * 100)}% fire rate each`
          + (t.pips.length ? ' · sharing its hit bonuses' : '');
      case 'ward':
        return `SHIELDING ${links.targets.length} limb${links.targets.length === 1 ? '' : 's'} · +${Math.round((towerSpec('ward').wardShield ?? 0) * sim.auraOf(t).strength)} shield each`
          + (t.pips.length ? ' · sharing its hit bonuses' : '');
      case 'bombard':
        return t.marker === undefined ? 'NO MARKER — click it, then right-click the map' : 'shelling its marker (gold crosshair)';
      case 'skipper':
        return `firing ${t.facing ?? 'N'} only — right-click to rotate`;
      case 'brood': {
        const ms = sim.mothers.filter((m) => m.denId === t.id);
        const ws = sim.broodlings.filter((b) => b.motherId === t.id).length;
        if (ms.length === 0) return `bearing a Broodmother · ${ws} warriors in the field · right-click a street: rally point`;
        return `${ms.map((m) => `Broodmother ${m.mode === 'fight' ? 'FIGHTING' : 'BROODING'} ${Math.ceil(m.hp)}/${Math.ceil(m.maxHp)}`).join(' · ')} · ${ws} warriors · click her to command · right-click a street: rally point`;
      }
      case 'hatch':
        return `${sim.broodlings.filter((b) => b.motherId === t.id).length} warriors in the field · right-click a street: rally point · R: select them`;
      default: {
        // Which combo engines are working on THIS limb?
        const on = sim.towers.filter((c) => towerSpec(c.family).engine && sim.engineTargets(c).includes(t));
        if (!on.length) return '';
        if (sim.isTapped(t)) return 'TAPPED — held in stasis (it does nothing while a tap milks it)';
        const n = (f: string) => on.filter((c) => c.family === f).length;
        const parts = [
          n('conduit') ? `${n('conduit')} conduit${n('conduit') > 1 ? 's' : ''}` : '',
          n('mosaic') ? `${n('mosaic')} mosaic${n('mosaic') > 1 ? 's' : ''}` : '',
          n('amp') ? `${n('amp')} amplifier${n('amp') > 1 ? 's' : ''} (×1.5 each)` : '',
          n('twin') ? `${n('twin')} twinning gland${n('twin') > 1 ? 's' : ''} (×2 shots each)` : '',
          n('capacitor') ? `${n('capacitor')} capacitor${n('capacitor') > 1 ? 's' : ''}` : '',
          n('boomerang') ? 'a boomerang' : '',
          n('press') ? 'a meat press' : '',
          n('reliquary') ? `${n('reliquary')} reliquar${n('reliquary') > 1 ? 'ies' : 'y'}` : '',
          n('mitosis') ? 'a mitosis node' : '',
        ].filter(Boolean);
        return `FED by ${parts.join(' + ')}`;
      }
    }
  }

  private showOverlay(title: string, body: string): void {
    this.el.overlayTitle.textContent = title;
    this.el.overlayBody.textContent = body;
    this.el.overlay.classList.remove('hidden');
  }

  update(sim: Sim): void {
    setText(this.el.meat.war, String(Math.floor(sim.meat.war)));
    setText(this.el.meat.science, String(Math.floor(sim.meat.science)));
    setText(this.el.meat.royal, String(Math.floor(sim.meat.royal)));
    // CHYME accrues as the creep digests (DESIGN.md "Chyme"): the bank, a tick when it grows, and this wave's share so far.
    document.body.classList.toggle('organ-meat', sim.meatOrgans);
    const ch = Math.floor(sim.chyme);
    if (this.el.meat.chyme.textContent !== String(ch)) {
      const grew = ch > Number(this.el.meat.chyme.textContent || 0);
      setText(this.el.meat.chyme, String(ch));
      if (grew) { this.el.meat.chymeBox.classList.remove('tick'); void this.el.meat.chymeBox.offsetWidth; this.el.meat.chymeBox.classList.add('tick'); }
    }
    const wave = Math.floor(sim.waveChyme);
    setText(this.el.meat.chymeGain, sim.phase === 'siege' && wave > 0 ? `+${wave} this wave` : '');

    // Directive bar: the deployment order is the win condition.
    this.lastDirective = sim.directive.kind;
    const label = document.getElementById('biomass-label')!;
    // The last mission (cfg.lateHost): the countdown to the Host is part of the order.
    const hostIn = sim.hostTurnsLeft;
    const host = hostIn === null ? '' : hostIn > 0 ? ` · THE HOST IN ${hostIn} TURN${hostIn === 1 ? '' : 'S'}` : ' · THE HOST IS HERE';
    // Short enough to be read whole beside the widest phase line (it was cut off at "THE HOST ARRIVE…" on a 1280 screen).
    setText(label, hostIn !== null && sim.directive.kind === 'hold' ? `HOLD ${sim.directive.waves} WAVES${host}` : (sim.directive.kind === 'hold'
      ? (sim.directive.waves === 1 ? 'DIRECTIVE: HOLD THE SIEGE' : `DIRECTIVE: HOLD FOR ${sim.directive.waves} WAVES`)
      : sim.directive.kind === 'royal'
        ? 'DIRECTIVE: NEUTRALIZE THE ROYAL' // killed or caged: both tick it (Bruno, Dec 4 2026)
        : `DIRECTIVE: BANK ${sim.directive.science} SCIENCE SAMPLES`) + host);
    const labelTip = hostIn === null ? (sim.directive.kind === 'royal' ? 'Kill or cage the royal. Her consort and her matron do not count.' : '') : hostIn > 0 ? `The Host arrives in ${hostIn} turn${hostIn === 1 ? '' : 's'}. Until then only the science caste and the court come.` : 'The Host has arrived.';
    if (label.title !== labelTip) label.title = labelTip;
    label.parentElement?.classList.toggle('host', hostIn !== null);
    label.classList.toggle('host-late', hostIn !== null && hostIn > 0);
    label.classList.toggle('host-here', hostIn === 0);
    const prog = sim.directiveProgress();
    const frac = Math.min(1, prog.done / prog.goal);
    setStyle(this.el.biomassFill, 'width', `${(frac * 100).toFixed(1)}%`);
    setText(this.el.biomassText, `${Math.floor(prog.done)} / ${prog.goal}`);

    const sides = sim.waveIntelHidden ? '?' : [...new Set(sim.incomingGates.map((g) => sim.gateSide(g)))].join('+') || '?';
    setText(this.el.phaseName, sim.phase === 'draft'
      ? 'CHOOSE A DISTRICT'
      : sim.phase === 'growth'
        ? `ASSAULT FORMING: ${sides === '?' ? '?' : sideWords(sides)}`
        : 'SIEGE');
    this.el.phaseName.classList.toggle('siege', sim.phase === 'siege');
    const next = sim.phase === 'growth' && !sim.waveIntelHidden
      ? Object.entries(sim.previewNextWave()).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0)).slice(0, 4).map(([k, n]) => `${n} ${k}`).join(', ')
      : '';
    setText(this.el.waveInfo, waveLine({
      siege: sim.phase === 'siege', wave: sim.waveNumber, tierOf: (n) => sim.tierFor(n),
      holdWaves: sim.directive.kind === 'hold' ? sim.directive.waves : null, risk: sim.waveRisk, mass: Math.floor(sim.biomass),
      next, intelHidden: sim.waveIntelHidden && sim.phase === 'growth',
    }));
    setText(this.el.threat, String(Math.floor(sim.threat)));
    setText(this.el.interest, String(Math.floor(sim.interest)));
    // A closed caste (Sim.scienceOpen / royalOpen, Oct 30 2026): its dial, its meat and its button say nothing this deployment.
    document.body.classList.toggle('science-closed', !sim.scienceOpen && sim.meat.science <= 0);
    // An unfolding skirmish shows the court's meat and decrees once the court has come (Sim.courtShown, Nov 23 2026).
    document.body.classList.toggle('royal-closed', !sim.courtShown && sim.meat.royal <= 0);

    const coreFrac = Math.max(0, sim.coreHp / sim.coreMaxHp);
    setStyle(this.el.coreFill, 'width', `${(coreFrac * 100).toFixed(1)}%`);
    const lag = document.getElementById('core-hp-lag');
    setStyle(lag, 'width', `${(coreFrac * 100).toFixed(1)}%`);
    setStyle(this.el.coreFill, 'background', coreFrac > 0.4 ? 'var(--ok)' : 'var(--accent)');
    const coreNum = document.getElementById('core-hp-num');
    setText(coreNum, `${Math.max(0, Math.ceil(sim.coreHp))} / ${Math.round(sim.coreMaxHp)}`);

    // Cards: re-render only when the hand or affordability changes.
    // Mission 1 shows EAT A LIMB on a card only once it teaches eating (the explainer's own rule: revealed, or wave 1 cleared). Nov 26 2026.
    const eatTaught = !document.body.classList.contains('first-mission') || document.body.classList.contains('m1-cannibal') || sim.wavesCleared >= 1;
    const payState = (c: (typeof sim.hand)[number]) => (c.free || sim.canAfford(towerSpec(c.family).cost) ? 1 : eatTaught && sim.sacrificeDonorsFor(towerSpec(c.family).cost).length ? 2 : 0);
    const handKey = sim.hand.map((c) => `${c.id}:${payState(c)}`).join(',')
      + `|${this.selectedCard}`;
    if (handKey !== this.lastHandKey) {
      this.lastHandKey = handKey;
      // The small copies of every limb this hand can draw are made ahead, so a new card shows its copy at once.
      const odds = sim.drawWeights();
      for (const f of Object.keys(odds) as TowerFamily[]) if (odds[f] > 0) cardArt(f, 64);
      // Then the copies of all other limbs, one at a time behind those: the organ stage unlocks limbs between waves,
      // and a new limb goes into the hand at once. Before, its card showed the whole atlas until smallArt finished
      // its copy, and the first frames of that card waited for Chrome to decode the atlas: 486 and 887 ms at the end
      // of wave 1 (the desktop game). smallArt makes each copy one time only, so the next hands cost nothing.
      // `?smallahead=0`: only the limbs that the hand can draw now, as before (to compare).
      if (AHEAD) for (const f of Object.keys(limbArt ?? {})) cardArt(f, 64);
      this.el.hand.innerHTML = '';
      sim.hand.forEach((card, i) => {
        const spec = towerSpec(card.family);
        const div = document.createElement('div');
        const affordable = !!card.free || sim.canAfford(spec.cost);
        // Not in the bank, but eating one of your limbs would pay for it: its own colour, not the grey of "cannot".
        const donors = affordable || !eatTaught ? [] : sim.sacrificeDonorsFor(spec.cost);
        div.className = 'card'
          + (this.selectedCard === i ? ' selected' : '')
          + (affordable ? '' : donors.length ? ' by-sacrifice' : ' unaffordable');
        if (donors.length) {
          const names = [...new Set(donors.map((t) => towerSpec(t.family).name))];
          div.title = `Not enough meat in the bank, but eating one of your limbs pays for it: pick this card, then click ${names.length > 3 ? 'one of your limbs' : names.join(' or ')} to eat it (a limb pays back ${Math.round(B.salvageRate * 100)}% of its cost, and its bonuses carry into this one)`;
        }
        div.innerHTML = `<div class="card-top"><div class="card-name"></div><button class="card-discard" title="Discard (3 war meat)">✕</button></div><div class="card-tag"></div><div class="card-art"></div><div class="card-desc"></div><div class="card-cost"></div>`;
        (div.querySelector('.card-name') as HTMLElement).textContent = spec.name;
        const tag = layerTag(card.family);
        const tagEl = div.querySelector('.card-tag') as HTMLElement;
        tagEl.textContent = tag + (spec.detects !== undefined ? ' · DETECTS' : '');
        tagEl.classList.add(tag === 'GROUND' ? 'ground' : tag === 'SUPPORT' ? 'support' : 'air');
        (div.querySelector('.card-discard') as HTMLElement).addEventListener('click', (ev) => {
          ev.stopPropagation();
          this.cb.onDiscardCard(i);
          this.lastHandKey = '';
        });
        (div.querySelector('.card-desc') as HTMLElement).textContent = CARD_DESC[card.family];
        // The limb itself, from its baked art: the card is recognised by its picture, as on the board.
        const artEl = div.querySelector('.card-art') as HTMLElement;
        const art = cardArt(card.family, 64);
        if (art) { artEl.setAttribute('style', art); artEl.dataset.limb = card.family; artEl.dataset.k = String(card.id ?? i); animateCards(this.el.hand, 64); } else artEl.remove();
        // Each caste's price in its own span (the text is the same), so a HUD style can draw the caste (src/hud/themes).
        const costEl = div.querySelector('.card-cost') as HTMLElement;
        // A free card is priced like any other: the word where the number goes, why it is free where the caste goes.
        if (card.free) {
          const part = document.createElement('span');
          part.className = 'cc cc-free';
          part.innerHTML = `<b>FREE</b>${spec.pair ? '<u>PAIR</u>' : ''}`;
          if (spec.pair) part.title = 'The second of a pair: one pick, two placements';
          costEl.append(part);
        }
        else {
          (['war', 'science', 'royal'] as Caste[]).filter((c) => (spec.cost[c] ?? 0) > 0).forEach((c, k) => {
            if (k) costEl.append(' ');
            const part = document.createElement('span');
            part.className = `cc cc-${c}`;
            part.innerHTML = `<b>${spec.cost[c]}</b><u>${c[0].toUpperCase()}</u>`;
            costEl.append(part);
          });
        }
        // Hover: the stat card of what you would get placing it now (base, plus traits a sacrifice banked).
        div.addEventListener('pointerenter', () => this.showHandStats(div, card.family));
        div.addEventListener('pointerleave', () => { this.handHover = null; hideLimbCard('hand'); });
        div.addEventListener('click', () => {
          this.selectedCard = this.selectedCard === i ? null : i;
          this.armedOrgan = null;
          this.cb.onSelectCard(this.selectedCard);
          this.cb.onArmOrgan(null);
          this.lastHandKey = '';
        });
        this.el.hand.appendChild(div);
      });
    }

    this.updateInspect(sim);
    this.refreshHandStats(sim);
    if (this.plain) this.revealForMission1(sim);

    // Button states.
    // The royal button opens the ROYAL DECREES (src/ui/decrees.ts): lit when a point would buy one.
    const surge = document.getElementById('royal-surge')!;
    surge.classList.toggle('disabled', sim.meat.royal < 1);
    // Banked-traits indicator: lights up while a butchered limb's history waits
    // to be folded into the next build.
    const traits = document.getElementById('pending-traits');
    if (traits) {
      traits.classList.toggle('armed', sim.pendingPips.length > 0);
      setText(traits.querySelector<HTMLElement>('.cost'), sim.pendingPips.length > 0
        ? `${sim.pendingPips.length} trait${sim.pendingPips.length > 1 ? 's' : ''} banked — next build inherits`
        : 'click a limb while a card is armed: salvage + traits');
    }
    for (const btn of document.querySelectorAll<HTMLElement>('.organ-btn[data-organ]')) {
      btn.classList.toggle('armed', this.armedOrgan === btn.dataset.organ);
    }
  }
}
