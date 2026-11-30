/**
 * A CUT SCENE AS A FILM (Collins, Oct 3 2026: "I think videos make sense for all of them"; content/cutscenes.ts has the
 * shot lists, tools/media/cutscenes.ts makes and bakes them).
 *
 * A faction scene that names a `film` plays as that film, full screen, before its card is read: ONE baked file
 * (public/media/scenes/<film>.mp4) with its own sound, and the cues of public/media/scenes/scenes.json saying which line
 * of the scene is said when, so that the words are set in type under the picture (the speaker's name over them).
 *
 * A click, Esc, Enter or Space skips. Its sound follows Settings (voices) through the game's buses. Under automation it
 * plays only with localStorage['broodfall-media-auto'] = 'on', as the newsreels. A film that is not baked yet is simply
 * not there: the scene is its card alone (src/ui/campaignUi.ts sceneHtml).
 */
import './cutscene.css';
import { routeMedia } from '../audio/engine';
import { gain, loadSettings } from '../meta/storage';
import { showLoader, watchBuffering } from './loader';
import { mediaUrl } from './newsreel';
import { subHtml, setSub } from './subtitle';
import { partAt, timedParts, type SubPart } from '../meta/subtitles';
import type { Scene } from '../../content/campaign';
import { speakerOf, spokenText } from '../../content/media';

export interface FilmCue { shot: string; line?: number; who?: string; text?: string; t0: number; t1: number }
export interface FilmArt { video: string; poster: string; seconds: number; cues: FilmCue[] }
interface ScenesArt { films: Record<string, FilmArt> }
/** public/media/scenes/subs.json (tools/media/subtitles.ts): when each word of a line starts, by film and shot. */
type SubsArt = Record<string, Record<string, { text: string; t0: number; w: number[] }>>;

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

let loading: Promise<ScenesArt | null> | null = null;
let art: ScenesArt | null = null;
let subs: SubsArt = {};
/** The baked films (none when no film has been baked: every scene is then its card), and their words' times when there are any. */
export function loadScenes(): Promise<ScenesArt | null> {
  loading ??= Promise.all([
    fetch(mediaUrl('media/scenes/scenes.json'), { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)),
    fetch(mediaUrl('media/scenes/subs.json'), { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
  ])
    .then(([j, w]: [ScenesArt | null, { films?: SubsArt } | null]) => { subs = w?.films ?? {}; return (art = j && j.films ? j : null); })
    .catch(() => null);
  return loading;
}
/** A scene's baked film; null when it has none (yet). */
export const filmArt = (id: string | undefined): FilmArt | null => (id && art?.films[id]) || null;
export const filmPosterUrl = (id: string | undefined): string | undefined => { const f = filmArt(id); return f ? mediaUrl(f.poster) : undefined; };

/** A cue's line: who speaks, and the words as the scene has them now (the take's own words if it was rewritten since). */
export function cueWords(scene: Scene, c: FilmCue): { who: string; words: string } {
  if (c.line === undefined) return { who: '', words: '' };
  const line = scene.lines[c.line] ?? '';
  const now = spokenText(line);
  const words = now && now === c.text ? now : c.text ?? now;
  const who = (now === c.text ? speakerOf(line) : c.who) || c.who || '';
  return { who, words };
}
/** The line under the picture: the speaker's name over the words. */
export function cueHtml(scene: Scene, c: FilmCue): string {
  const { who, words } = cueWords(scene, c);
  return subHtml(words, who);
}
/**
 * A cue's line in the parts it shows in (src/meta/subtitles.ts): a long line is divided, and each part comes on with
 * its first word. The words' times are used only while they are this cue's (the same words, the same start): after a
 * new bake they are stale until tools/media/subtitles.ts has run, and the parts go by their share of the letters.
 */
export function cueParts(filmId: string, words: string, c: FilmCue): SubPart[] {
  const heard = subs[filmId]?.[c.shot];
  const fits = !!heard && heard.text === words && Math.abs(heard.t0 - c.t0) < 0.02;
  return timedParts(words, c.t0, c.t1, fits ? heard!.w : null);
}

let playing: { id: string; cue: string; t: number } | null = null;
export interface FilmHandle { skip(): void; done: Promise<'ended' | 'skipped'> }

/** Play a baked film over everything. `kicker`: the small line over it (who, what). */
export function playCutscene(id: string, scene: Scene, opts: { kicker?: string } = {}): FilmHandle {
  let finish: (h: 'ended' | 'skipped') => void = () => {};
  const done = new Promise<'ended' | 'skipped'>((r) => { finish = r; });
  const f = filmArt(id);
  if (!f) { finish('skipped'); return { skip: () => {}, done }; }
  const el = document.createElement('div');
  // The id the rest of the game reads as "a film is playing" (main.ts), with its own look.
  el.id = 'newsreel';
  el.className = 'cs-film';
  el.dataset.film = id;
  el.innerHTML = `<div class="cs-screen">
      <video class="cs-v" playsinline preload="auto" poster="${mediaUrl(f.poster)}"></video>
      <div class="cs-kicker">${esc(opts.kicker ?? scene.title.toUpperCase())}</div>
      <div class="cs-sub film-sub"></div>
    </div>
    <button class="nr-skip cs-skip" type="button">SKIP ▸ <span>Esc</span></button>`;
  document.body.appendChild(el);
  const v = el.querySelector<HTMLVideoElement>('video')!;
  const sub = el.querySelector<HTMLElement>('.cs-sub')!;
  const unwatch = watchBuffering(v, el);
  playing = { id, cue: '', t: 0 };
  let over = false;
  const timers: number[] = [];
  const later = (ms: number, fn: () => void) => { timers.push(window.setTimeout(() => { if (!over) fn(); }, ms)); };

  const close = (how: 'ended' | 'skipped') => {
    if (over) return;
    over = true;
    for (const t of timers) clearTimeout(t);
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKey, true);
    unwatch();
    el.classList.add('leaving');
    window.setTimeout(() => { v.pause(); v.removeAttribute('src'); v.load(); el.remove(); }, 450);
    playing = null;
    finish(how);
  };
  const onKey = (ev: KeyboardEvent) => { if (ev.key === 'Escape' || ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); close('skipped'); } };
  window.addEventListener('keydown', onKey, true);
  el.addEventListener('click', (ev) => { ev.stopPropagation(); close('skipped'); });

  // The line being said, by the film's own clock: set in type over the picture only when Settings ask for it (off by
  // default: Collins, Oct 4 2026, "the words over the screen look dumb"). The scene's card has its words either way.
  const subtitles = loadSettings().subtitles;
  el.classList.toggle('cs-nosub', !subtitles);
  let shown = '';
  let raf = 0;
  const parts = new Map<string, { who: string; parts: SubPart[] }>();
  const partsOf = (c: FilmCue) => {
    let p = parts.get(c.shot);
    if (!p) { const { who, words } = cueWords(scene, c); p = { who, parts: words ? cueParts(id, words, c) : [] }; parts.set(c.shot, p); }
    return p;
  };
  const tick = () => {
    const t = v.currentTime;
    const c = f.cues.find((x) => x.line !== undefined && t >= x.t0 && t < x.t1);
    const line = c && subtitles ? partsOf(c) : null;
    const k = line && line.parts.length ? partAt(line.parts, t) : -1;
    const key = c && k >= 0 ? `${c.shot}#${k}` : '';
    if (playing) { playing.t = t; playing.cue = f.cues.find((x) => t >= x.t0 && t < x.t1)?.shot ?? ''; }
    if (key === shown) return;
    shown = key;
    setSub(sub, line && k >= 0 ? subHtml(line.parts[k].text, line.who) : '');
  };
  // By the film's own clock, read every frame (`timeupdate` comes only four times a second: late for a part of a line).
  const frame = () => { if (over) return; tick(); raf = requestAnimationFrame(frame); };
  raf = requestAnimationFrame(frame);
  v.addEventListener('timeupdate', tick);
  v.addEventListener('ended', () => later(500, () => close('ended')));
  v.addEventListener('error', () => close('skipped'));

  v.src = mediaUrl(f.video);
  // Through the voice bus (Settings, ducking); when there is no running sound, the element's own volume.
  if (!routeMedia(v, 'voice')) v.volume = Math.max(0, Math.min(1, gain('voice')));
  const start = () => { void v.play().then(() => el.classList.add('on'), () => { v.muted = true; void v.play().then(() => el.classList.add('on'), () => close('skipped')); }); };
  if (v.readyState >= 3) start();
  else {
    const w = showLoader('scan', { host: el, delay: 0 });
    v.addEventListener('playing', () => w.hide(), { once: true });
    later(9000, () => w.hide());
    let begun = false;
    const once = () => { if (!begun) { begun = true; start(); } };
    v.addEventListener('canplay', once, { once: true });
    later(3000, once);
  }
  // It cannot run for ever: a film that never ends (a stalled network) closes a while after its length.
  later((f.seconds + 20) * 1000, () => close('ended'));
  return { skip: () => close('skipped'), done };
}

// For the beats (tools/shot-cutscenes.mjs).
(window as unknown as { __bfScenes: unknown }).__bfScenes = {
  load: loadScenes,
  films: () => Object.keys(art?.films ?? {}),
  state: () => ({ playing, loaded: !!art }),
};
