/** The campaign save and the pending deployment, in localStorage (never trusted to exist). */
import type { EnemyKind } from '../sim/types';
import { migrateFinale, type CampaignState } from './campaign';
import { YOKE_AVATAR, type YokeMode } from './yokeAvatar';
import { gainOf, settingsFrom, type Channel, type Settings } from './settings';
import { migrateDefence } from './defence';

const KEY = 'broodfall-campaign';
const PENDING = 'broodfall-campaign-pending';

export interface PendingDeployment {
  territory: string;
  dares: string[];
  experiment?: string;
  objectors: EnemyKind[];
}

export function loadCampaign(): CampaignState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as CampaignState;
    if (!s || s.version !== 1) return null;
    // A counter-attack launched with no warning (a save from before Oct 1 2026) is staged again instead.
    migrateDefence(s);
    // A save that ended at its ally's finale, from before the last mission existed: the last mission is open to it.
    migrateFinale(s);
    return s;
  } catch { return null; }
}

export function saveCampaign(s: CampaignState): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ }
}

export function clearCampaign(): void {
  try { localStorage.removeItem(KEY); localStorage.removeItem(PENDING); } catch { /* ok */ }
}

export function savePending(p: PendingDeployment): void {
  try { localStorage.setItem(PENDING, JSON.stringify(p)); } catch { /* ok */ }
}

export function loadPending(): PendingDeployment | null {
  try {
    const raw = localStorage.getItem(PENDING);
    return raw ? JSON.parse(raw) as PendingDeployment : null;
  } catch { return null; }
}

export function clearPending(): void {
  try { localStorage.removeItem(PENDING); } catch { /* ok */ }
}

/**
 * YOKE's link to rfab.ai: who answers, the player's own API key, the API root, and
 * whether her voice is off.
 *   avatar    her Living Avatar on rfab.ai: a body, a voice, a mind that remembers him
 *   kimi      text from Kimi K2.6 (POST /api/broodfall/ship-ai)
 *   scripted  the lore book's own lines; spends nothing, needs no network
 */
export interface YokeSettings { mode: YokeMode; key: string; base: string; muted: boolean }
const YOKE = 'broodfall-yoke';
/** Settings saved since the avatar exists carry this mark; older ones never chose between her and Kimi. */
const YOKE_SAVED = 2;
/**
 * Where rfab.ai is. Served from this PC (`npm start`, `vite preview`, the beats) the page has
 * the /rfab-api proxy; anywhere else — a web host, a desktop wrap's file:// page, what a player
 * runs — there is no proxy and no key, and the game talks to https://api.rfab.ai itself with
 * its own player token (src/meta/yokePlayer.ts). VITE_RFAB_API_BASE overrides both at build time.
 */
function rfabApiBase(): string {
  const forced = import.meta.env?.VITE_RFAB_API_BASE as string | undefined;
  if (forced) return forced;
  let host = '';
  try { host = location.hostname; } catch { /* no page (tests): the proxy */ return '/rfab-api'; }
  return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]' ? '/rfab-api' : 'https://api.rfab.ai';
}
export const RFAB_API_BASE: string = rfabApiBase();

/**
 * The dev server on this PC (`npm start`, `vite preview`): the page is on localhost and talks to
 * rfab.ai through the /rfab-api proxy, which adds this PC's RFAB_API_KEY. Only there may YOKE fall
 * back to the avatar owner's own star when rfab.ai has no player route yet (src/meta/yokeAvatar.ts
 * AvatarLink ownerFallback) — the intercom's console then says "DEV: talking to the owner's YOKE". A build
 * served anywhere else never does.
 */
export function ownerYokeAllowed(base: string, host?: string): boolean {
  let h = host;
  if (h === undefined) { try { h = location.hostname; } catch { return false; } }
  const local = h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '[::1]';
  return local && base.replace(/\/$/, '') === '/rfab-api';
}
/** The avatar is who answers by default, when content/lore/yoke-avatar.json names one. */
export const DEFAULT_YOKE: YokeSettings = { mode: YOKE_AVATAR ? 'avatar' : 'kimi', key: '', base: RFAB_API_BASE, muted: false };

/** Settings as they were saved, made whole. `hasAvatar`: an avatar is named (a mode that needs one falls to Kimi without). */
export function yokeFrom(raw: unknown, hasAvatar: boolean = !!YOKE_AVATAR): YokeSettings {
  const best: YokeMode = hasAvatar ? 'avatar' : 'kimi';
  const base = { ...DEFAULT_YOKE, mode: best };
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;
  // "scripted" was always a choice (it spends nothing) and is kept. "kimi" was the only live
  // YOKE before she had a body: only one saved since then is a choice against the avatar.
  const mode: YokeMode = r.mode === 'scripted' ? 'scripted' : r.mode === 'kimi' && r.v === YOKE_SAVED ? 'kimi' : best;
  return {
    mode,
    key: typeof r.key === 'string' ? r.key : '',
    // A saved '/rfab-api' is the dev server's proxy: a built game has none, and goes to rfab.ai itself.
    base: typeof r.base === 'string' && r.base && !(r.base === '/rfab-api' && DEFAULT_YOKE.base !== '/rfab-api') ? r.base : DEFAULT_YOKE.base,
    muted: r.muted === true,
  };
}

export function loadYoke(): YokeSettings {
  try { return yokeFrom(JSON.parse(localStorage.getItem(YOKE) ?? 'null')); } catch { return { ...DEFAULT_YOKE }; }
}

export function saveYoke(y: YokeSettings): void {
  try { localStorage.setItem(YOKE, JSON.stringify({ ...y, v: YOKE_SAVED })); } catch { /* private mode */ }
}

/**
 * The player's token for YOKE on rfab.ai (src/meta/yokePlayer.ts): a guest token until he links
 * an RFab account, then one bound to it. Kept apart from the settings; the menu's RESET forgets
 * it with everything else (his free talk is counted on rfab.ai, not here).
 */
const YOKE_PLAYER = 'broodfall-yoke-player';
export const playerTokenStore = {
  load(): string | null {
    try { const t = localStorage.getItem(YOKE_PLAYER); return t && /^bf[gc]_[A-Za-z0-9_-]{40,64}$/.test(t) ? t : null; } catch { return null; }
  },
  save(token: string): void { try { localStorage.setItem(YOKE_PLAYER, token); } catch { /* private mode: a new player next time */ } },
  clear(): void { try { localStorage.removeItem(YOKE_PLAYER); } catch { /* ok */ } },
};

// ------------------------------------------------------------------ the first launch (src/meta/onboarding.ts)

const INTRO = 'broodfall-intro-seen';

/** The opening cinematic has played once (to its end, or skipped). */
export function introSeen(): boolean {
  try { return localStorage.getItem(INTRO) === '1'; } catch { return true; }
}

export function markIntroSeen(): void {
  try { localStorage.setItem(INTRO, '1'); } catch { /* private mode: it plays again next time */ }
}

const SUBS_ASKED = 'broodfall-subtitles-asked';

/** The first start's question, subtitles on or off (src/ui/subtitleAsk.ts), has been put once. Private mode: as asked. */
export function subtitlesAsked(): boolean {
  try { return localStorage.getItem(SUBS_ASKED) === '1'; } catch { return true; }
}

export function markSubtitlesAsked(): void {
  try { localStorage.setItem(SUBS_ASKED, '1'); } catch { /* ok */ }
}

const TEXT_TIP = 'broodfall-text-tip-seen';

/** The text size tip of the first deployment (src/ui/textTip.ts) was closed once. Private mode: as seen. */
export function textTipSeen(): boolean {
  try { return localStorage.getItem(TEXT_TIP) === '1'; } catch { return true; }
}

export function markTextTipSeen(): void {
  try { localStorage.setItem(TEXT_TIP, '1'); } catch { /* ok */ }
}

const REVEAL = 'broodfall-reveal-seen';

/** The reveal after mission 1 (src/ui/bmovie.ts playReveal) has played once. Private mode: as seen (never twice). */
export function revealSeen(): boolean {
  try { return localStorage.getItem(REVEAL) === '1'; } catch { return true; }
}

export function markRevealSeen(): void {
  try { localStorage.setItem(REVEAL, '1'); } catch { /* ok */ }
}

const EXPLAIN_SACRIFICE = 'broodfall-explain-sacrifice-seen';

/** The EAT A LIMB explainer (src/ui/sacrificeExplainer.ts) has been shown once. Private mode: as seen (never twice). */
export function sacrificeExplained(): boolean {
  try { return localStorage.getItem(EXPLAIN_SACRIFICE) === '1'; } catch { return true; }
}

export function markSacrificeExplained(): void {
  try { localStorage.setItem(EXPLAIN_SACRIFICE, '1'); } catch { /* ok */ }
}

const ORGANS_ALL = 'broodfall-organs-show-all';

/**
 * The organ stage shows every organ, the locked ones and the ones that open after a later wave too. Off by default:
 * only what can be grown now (a playtester, Dec 5 2026: "the organ stage menu throws a lot at you instantly").
 */
export function organsShowAll(): boolean {
  try { return localStorage.getItem(ORGANS_ALL) === '1'; } catch { return false; }
}

export function setOrgansShowAll(on: boolean): void {
  try { localStorage.setItem(ORGANS_ALL, on ? '1' : '0'); } catch { /* ok */ }
}

const ORGAN_SUMMARY = 'broodfall-organ-summary';

/**
 * The organ stage's summary under the board ("what your organs give the surface") is open. Off by default: open, it
 * took the room of the hover text above it (a playtester, Dec 8 2026).
 */
export function organSummaryOpen(): boolean {
  try { return localStorage.getItem(ORGAN_SUMMARY) === '1'; } catch { return false; }
}

export function setOrganSummaryOpen(on: boolean): void {
  try { localStorage.setItem(ORGAN_SUMMARY, on ? '1' : '0'); } catch { /* ok */ }
}

// ------------------------------------------------------------------ the comics he keeps (src/meta/comics.ts)

const COMICS = 'broodfall-comics';

/** The comics on his shelf and the ones he has opened. Kept apart from the campaign: a new campaign does not empty it. */
export interface ComicShelf { have: string[]; read: string[] }

export function loadComics(): ComicShelf {
  try {
    const raw = JSON.parse(localStorage.getItem(COMICS) || 'null') as Partial<ComicShelf> | null;
    const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
    return { have: list(raw?.have), read: list(raw?.read) };
  } catch { return { have: [], read: [] }; }
}

export function saveComics(shelf: ComicShelf): void {
  try { localStorage.setItem(COMICS, JSON.stringify(shelf)); } catch { /* private mode: earned again from the save next time */ }
}

/** This browser played before the campaign existed (skirmish records): it is not a first launch. */
export function veteran(): boolean {
  try { return !!localStorage.getItem('broodfall-meta'); } catch { return false; }
}

/** Everything the game keeps, gone: the next start is a first launch again (the menu's RESET). */
export function forgetEverything(): void {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith('broodfall-')) localStorage.removeItem(k);
  } catch { /* ok */ }
}

// ------------------------------------------------------------------ the player's settings (src/meta/settings.ts)

const SETTINGS = 'broodfall-settings';
let cachedSettings: Settings | null = null;

/** The settings in force (read once, then kept; the settings screen writes through saveSettings). */
export function loadSettings(): Settings {
  if (cachedSettings) return cachedSettings;
  try { cachedSettings = settingsFrom(JSON.parse(localStorage.getItem(SETTINGS) ?? 'null')); } catch { cachedSettings = settingsFrom(null); }
  return cachedSettings;
}

export function saveSettings(s: Settings): void {
  cachedSettings = settingsFrom(s);
  try { localStorage.setItem(SETTINGS, JSON.stringify(cachedSettings)); } catch { /* private mode: kept for this page */ }
}

/** What a sound on this channel plays at now (YOKE's voice, the boss's message; music and effects when there are any). */
export const gain = (ch: Exclude<Channel, 'master'>): number => gainOf(loadSettings(), ch);
