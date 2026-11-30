/**
 * THE WORDS OF A FILM IN TYPE (Bruno, Nov 30 2026: every film that speaks has subtitles). One element and one look
 * for the cut scenes (src/ui/cutscene.ts), the newsreels (src/ui/newsreel.ts) and the opening film (src/ui/bmovie.ts).
 * The words show only when Settings ask for them (`subtitles`; the first start asks: src/ui/subtitleAsk.ts).
 */
import './subtitle.css';

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

/** The element's HTML (put it inside the film's own box). `cls`: a class the film's own checks look for. */
export const subEl = (cls = ''): string => `<div class="film-sub${cls ? ` ${cls}` : ''}"></div>`;

/**
 * A line as it is set: the speaker's name over the words (no name: the film's one voice). `sound`: a closed caption
 * ("[A siren wails]", Settings → Closed captions) on its own line over them, or alone when nobody speaks.
 */
export const subHtml = (text: string, who?: string, sound?: string): string =>
  `${sound ? `<i>${esc(sound)}</i>` : ''}${text ? `${who ? `<b>${esc(who)}</b>` : ''}${esc(text)}` : ''}`;

/** Show these words (an empty string takes them off). */
export function setSub(el: HTMLElement, html: string): void {
  if (html) { el.innerHTML = html; el.classList.add('on'); } else el.classList.remove('on');
}
