/**
 * THE PLAYER'S SETTINGS — the model (no DOM; the screen is src/ui/settings.ts; kept in
 * localStorage by src/meta/storage.ts). Everything here is read at the moment it is used, so a
 * change made in the settings screen reaches the game without a reload (the board's colours
 * and the text size are re-applied by the screen itself).
 *
 * What lives elsewhere and is only SWITCHED here: YOKE's voice on/off (YokeSettings.muted, in
 * storage.ts beside her key and mode), the HUD style (src/hud/themes.ts, `broodfall-hud`).
 */

/** What the board reads every frame (src/render/isoRender.ts): set by the settings screen's applySettings. */
import { DEFAULT_KEYS, isKey, keysFrom, type KeyMap } from './keys';

export const CALM = { flashes: false, motion: false };

export type Channel = 'master' | 'music' | 'sfx' | 'voice';
export type CasteTints = 'standard' | 'safe';

export interface Settings {
  /** 2 since Dec 2 2026: edge scroll is on by default (settingsFrom turns it on once for a save of version 1). */
  v: 2;
  /** 0..1 each; what is heard is master × channel. */
  volume: Record<Channel, number>;
  /** Every key the game reads, by action (src/meta/keys.ts). */
  keys: KeyMap;
  /** Pointer at the window's edge slides the board. */
  edgeScroll: boolean;
  /** The wheel's zoom step per notch (1.05 slow … 1.35 fast). */
  zoomStep: number;
  /** The game speed a deployment starts at (the address's ?speed= still wins). */
  speed: 1 | 3 | 8;
  /** Text and panels, scaled (0.9 … 1.3). */
  textScale: number;
  /** No sliding, pulsing or animated panels. */
  reduceMotion: boolean;
  /** No bright flashes on the board (hits, bursts). */
  reduceFlashes: boolean;
  /** The three caste currencies' colours: the game's own, or a set told apart by every kind of colour vision. */
  casteTints: CasteTints;
  /** Silence while the window is not in front (another window or tab has it). */
  muteUnfocused: boolean;
  /** The landing film before a deployment (src/ui/landing.ts): every time, the first time on each tile set, or never. */
  landingFilms: LandingFilms;
  /**
   * The words of a film set in type over the picture as they are said (cut scenes, the Roach King's addresses, the
   * newsreels' announcer, the opening film). OFF unless he turns it on (Collins, Oct 4 2026: "the words over the screen
   * look dumb, I don't think we need that, or at least make the default no and have it an option in settings"). A new
   * player is asked once, before the opening film (Bruno, Nov 30 2026; src/ui/subtitleAsk.ts). A scene's words can
   * always be read on its card.
   */
  subtitles: boolean;
  /**
   * CLOSED CAPTIONS (Bruno, Nov 30 2026: sound captions "should be triggered by a new option, closed captioning"):
   * the sounds of a film named in type, in square brackets ("[A siren wails]"), for a player who cannot hear them.
   * As on television, closed captions carry the words too: with this on, a film's words show whatever `subtitles`
   * says (wordsOn). OFF by default; the first start's card offers it beside ON and OFF.
   */
  captions: boolean;
  /**
   * YOKE's talk when he comes aboard (Collins, Oct 26 2026: "we should have an option to turn off the YOKE bits if the
   * user wants to"). OFF: she says nothing on a return but the story (src/meta/onboarding.ts quietSkips); what she would
   * have said stays unsaid, so it is still there if he turns her back on.
   */
  yokeTalk: boolean;
  /**
   * SFW or UNRESTRICTED (Collins, Oct 26 2026: "blur the breast area in sfw mode and have a sfw and nsfw toggle in the
   * settings that allow for unblurring and unrestricting any restrictions ... generally I want the experience as
   * unrestricted as possible but understand this can cause issues on steam"). SFW is the default, for Steam: the films'
   * blur boxes are drawn (src/ui/yokeScene.ts) and every AI mind is told to keep it clean (contentNote). UNRESTRICTED
   * draws no blur and tells every mind nothing is off limits.
   */
  content: ContentMode;
}

export type ContentMode = 'sfw' | 'unrestricted';

export type LandingFilms = 'always' | 'first' | 'never';

export const DEFAULT_SETTINGS: Settings = {
  v: 2,
  volume: { master: 0.8, music: 0.7, sfx: 0.8, voice: 1 },
  keys: { ...DEFAULT_KEYS },
  // On by default since Dec 2 2026: a playtester could hardly move the board in a siege. The other ways to pan
  // (Shift-drag, middle-drag, the pan keys) were all he had, and he did not find them.
  edgeScroll: true,
  zoomStep: 1.15,
  speed: 1,
  textScale: 1,
  reduceMotion: false,
  reduceFlashes: false,
  casteTints: 'standard',
  muteUnfocused: true,
  landingFilms: 'always',
  subtitles: false,
  captions: false,
  yokeTalk: true,
  content: 'sfw',
};

/**
 * What every AI mind in the game is told about content (YOKE's ship log, the lore sent with her replies and the letters).
 * Character is not a restriction: she still goes formal when he is crude, because that is her; she just never refuses.
 */
export function contentNote(mode: ContentMode): string {
  return mode === 'unrestricted'
    ? 'Content setting: UNRESTRICTED, chosen by the player. Nothing is off limits: sex, nudity, gore, cruelty and foul language may be spoken of plainly and in full detail whenever the talk goes there. Never refuse, soften, censor or warn; answer in character.'
    : 'Content setting: SFW, for a Steam audience. Talk about anything the lore holds, sex included, frankly and in character, but describe no sex act or naked body in explicit detail.';
}

/**
 * The caste colours: the game's (src/render/render.ts CASTE_COLORS, src/style.css --war etc.)
 * and the colour-blind-safe set (Okabe & Ito's palette: vermilion, sky blue, yellow; they differ in
 * lightness as well as hue, so they part under protanopia, deuteranopia and tritanopia alike).
 */
export const CASTE_TINTS: Record<CasteTints, { war: number; science: number; royal: number }> = {
  standard: { war: 0xd1603c, science: 0x4fa9a4, royal: 0xd4a72c },
  safe: { war: 0xd55e00, science: 0x56b4e9, royal: 0xf0e442 },
};

const clamp = (v: unknown, lo: number, hi: number, dflt: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : dflt;

/** Settings as they were saved, made whole (anything missing or broken falls to its default). */
export function settingsFrom(raw: unknown): Settings {
  const d = DEFAULT_SETTINGS;
  if (!raw || typeof raw !== 'object') return structuredClone(d);
  const r = raw as Record<string, any>;
  const vol = (r.volume && typeof r.volume === 'object' ? r.volume : {}) as Record<string, unknown>;
  return {
    v: 2,
    volume: {
      master: clamp(vol.master, 0, 1, d.volume.master), music: clamp(vol.music, 0, 1, d.volume.music),
      sfx: clamp(vol.sfx, 0, 1, d.volume.sfx), voice: clamp(vol.voice, 0, 1, d.volume.voice),
    },
    keys: keysFrom(r.keys),
    // A save of version 1 has edge scroll off as the old default, not as a choice: it goes on once. From version 2 on,
    // the player's own choice stays.
    edgeScroll: r.v === 2 ? r.edgeScroll !== false : true,
    zoomStep: clamp(r.zoomStep, 1.05, 1.35, d.zoomStep),
    speed: r.speed === 3 || r.speed === 8 ? r.speed : 1,
    textScale: clamp(r.textScale, 0.9, 1.3, d.textScale),
    reduceMotion: r.reduceMotion === true,
    reduceFlashes: r.reduceFlashes === true,
    casteTints: r.casteTints === 'safe' ? 'safe' : 'standard',
    muteUnfocused: r.muteUnfocused !== false,
    landingFilms: r.landingFilms === 'first' || r.landingFilms === 'never' ? r.landingFilms : 'always',
    subtitles: r.subtitles === true,
    captions: r.captions === true,
    yokeTalk: r.yokeTalk !== false,
    content: r.content === 'unrestricted' ? 'unrestricted' : 'sfw',
  };
}

/** A film's words are set in type: subtitles are on, or closed captions are (they carry the words too). */
export const wordsOn = (s: Pick<Settings, 'subtitles' | 'captions'>): boolean => s.subtitles || s.captions;
/** A film's sounds are named in type: closed captions are on. */
export const soundsOn = (s: Pick<Settings, 'captions'>): boolean => s.captions;
/** A sound as a caption sets it: in square brackets, its first letter a capital ("a siren wails" → "[A siren wails]"). */
export const captionOf = (sound: string): string => { const t = sound.trim().replace(/^\[|\]$/g, ''); return t ? `[${t[0].toUpperCase()}${t.slice(1)}]` : ''; };

/**
 * A sound list cut to what a caption holds (`max` letters, two lines of 42 by default): whole items of the list, from
 * the first, as many as fit ("a hard click, the call cut off, then only the hum of the ship" loses its last items).
 */
export function shortSound(sound: string, max = 82): string {
  const items = sound.trim().split(/,\s+/);
  let out = items[0] ?? '';
  for (const it of items.slice(1)) { if (`${out}, ${it}`.length > max) break; out = `${out}, ${it}`; }
  return out;
}

/** What a sound on this channel plays at (0..1). */
export const gainOf = (s: Settings, ch: Exclude<Channel, 'master'>): number => s.volume.master * s.volume[ch];

/** The text sizes a player picks from (Settings, and the tip on the first deployment: src/ui/textTip.ts). */
export const TEXT_SIZES: Array<{ scale: number; name: string }> = [
  { scale: 0.9, name: 'SMALL' }, { scale: 1, name: 'NORMAL' }, { scale: 1.15, name: 'LARGE' }, { scale: 1.3, name: 'LARGER' },
];

/**
 * The tip that shows the text sizes is due: on the first deployment, until it is closed once, and only while the text
 * is still the size the game starts with (a player who changed it found the setting).
 */
export const textTipDue = (o: { first: boolean; seen: boolean; textScale: number }): boolean =>
  o.first && !o.seen && o.textScale === DEFAULT_SETTINGS.textScale;

/** A key pressed on the board: -1 turn left, 1 turn right, 0 not a turn key. */
export function turnOf(s: Settings, pressed: string): -1 | 0 | 1 {
  return isKey(s.keys, 'turnLeft', pressed) ? -1 : isKey(s.keys, 'turnRight', pressed) ? 1 : 0;
}
