/**
 * THE FIRST START'S QUESTION (Bruno, Nov 30 2026: "subtitle question on first start"). Before the opening film plays
 * for the first time, one card asks: subtitles ON, WITH SOUNDS, or OFF? The answer is Settings → Subtitles on films
 * (and, for WITH SOUNDS, Closed captions: the sounds named too, "[A siren wails]"), where it can be changed at any time. It is asked once (storage `broodfall-subtitles-asked`); a player from before this card keeps
 * the setting he has and is not asked.
 *
 * No mode to arm: the pointer over ON shows a line set as a subtitle is set (over WITH SOUNDS, a sound over it), the
 * pointer over OFF takes it away, and the click is the answer. The click is also the page's first, so the film that follows can be heard at once (in a
 * browser the BEGIN card is then not needed). Esc leaves the setting as it is (off) and goes on. Tab and Enter work
 * as they do on any two buttons.
 */
import './subtitle.css';
import { resumeAudio } from '../audio/engine';
import { loadSettings, markSubtitlesAsked, saveSettings } from '../meta/storage';
import { setSub, subEl, subHtml } from './subtitle';

/**
 * Under automation the card is put only with localStorage['broodfall-subs-ask'] = 'on', as the newsreels are
 * (src/ui/newsreel.ts): the beats that walk a first start are not held up by it (tools/shot-onboarding.mjs asks for it).
 */
export function askAllowed(): boolean {
  if (typeof navigator === 'undefined' || !navigator.webdriver) return true;
  try { return localStorage.getItem('broodfall-subs-ask') === 'on'; } catch { return false; }
}

/** The line the pointer over ON shows, in the subtitles' own type. */
export const ASK_SAMPLE = 'The words of every film show here as they are said.';
/** The sound the pointer over WITH SOUNDS shows over it. */
export const ASK_SOUND = '[A siren wails]';
export type AskAnswer = 'on' | 'cc' | 'off' | 'left';

const say = (v: string) => { (window as unknown as Record<string, string>).__bfSubsAsk = v; };

/** Ask, and resolve when it is answered (or left with Esc). */
export function askSubtitles(): Promise<AskAnswer> {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.id = 'subs-ask';
    el.innerHTML = `<div class="sa-kicker">Before the picture starts</div>
      <div class="sa-big">SUBTITLES?</div>
      <div class="sa-what">The words of each film, set in type as they are said.</div>
      <div class="sa-btns"><button type="button" data-subs="on">ON</button><button type="button" data-subs="cc">WITH SOUNDS</button><button type="button" data-subs="off">OFF</button></div>
      <div class="sa-small">With sounds: closed captions, the sounds of a film named too<br>You can change this at any time in Settings · Esc leaves them off</div>
      ${subEl('sa-sample')}`;
    document.body.appendChild(el);
    say('asking');
    const sample = el.querySelector<HTMLElement>('.sa-sample')!;
    const preview = (a: AskAnswer | '') => setSub(sample, a === 'on' || a === 'cc' ? subHtml(ASK_SAMPLE, undefined, a === 'cc' ? ASK_SOUND : undefined) : '');
    let over = false;
    const close = (how: AskAnswer) => {
      if (over) return;
      over = true;
      window.removeEventListener('keydown', onKey, true);
      if (how !== 'left') saveSettings({ ...loadSettings(), subtitles: how !== 'off', captions: how === 'cc' });
      markSubtitlesAsked();
      el.classList.add('leaving');
      window.setTimeout(() => el.remove(), 380);
      say(how);
      resolve(how);
    };
    // Nothing behind the card takes a key while it is up. Tab, Enter and Space still do what they do on a button.
    const onKey = (ev: KeyboardEvent) => {
      ev.stopPropagation();
      if (ev.key === 'Escape') { ev.preventDefault(); close('left'); }
    };
    window.addEventListener('keydown', onKey, true);
    for (const b of el.querySelectorAll<HTMLButtonElement>('button[data-subs]')) {
      const a = b.dataset.subs as 'on' | 'cc' | 'off';
      b.addEventListener('pointerenter', () => preview(a));
      b.addEventListener('focus', () => preview(a));
      b.addEventListener('pointerleave', () => preview(''));
      b.addEventListener('blur', () => preview(''));
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        // This click lets the page play sound: the film starts heard, with no second card to click.
        void resumeAudio().then(() => close(a));
      });
    }
  });
}
