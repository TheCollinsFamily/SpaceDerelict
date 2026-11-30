/**
 * THE TEXT SIZE TIP of the first deployment (a playtester, Nov 30 2026: the first screens are dense with small text,
 * and "only noticed the settings once I got to the Ship"). A small card at the right edge of the board shows the
 * four text sizes of Settings as buttons. A click on a size sets it at once, and the card stays, so the player can
 * try the next one. GOT IT closes it, and it does not come again (storage `broodfall-text-tip-seen`). It is due only on the
 * first deployment and only while the text is still the size the game starts with (src/meta/settings.ts textTipDue).
 *
 * The card is not a mode and it stops nothing: the board plays beside it and no key is taken. It keeps its own size
 * and its own place when the text size changes, so the button under the pointer stays under the pointer.
 */
import './textTip.css';
import { TEXT_SIZES, textTipDue } from '../meta/settings';
import { loadSettings, markTextTipSeen, saveSettings, textTipSeen } from '../meta/storage';
import { applySettings } from './settings';

/**
 * Under automation the card is put only with localStorage['broodfall-text-tip'] = 'on', as the subtitle card is
 * (src/ui/subtitleAsk.ts): the tools that walk the first deployment click and take pictures with nothing over the board.
 */
export function tipAllowed(): boolean {
  if (typeof navigator === 'undefined' || !navigator.webdriver) return true;
  try { return localStorage.getItem('broodfall-text-tip') === 'on'; } catch { return false; }
}

/** Show the tip over the board if it is due (once a page). `first`: this run is the first deployment. */
export function showTextTip(first: boolean): void {
  const wrap = document.getElementById('stage-wrap');
  if (!wrap || document.getElementById('text-tip')) return;
  if (!tipAllowed() || !textTipDue({ first, seen: textTipSeen(), textScale: loadSettings().textScale })) return;
  const el = document.createElement('div');
  el.id = 'text-tip';
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', 'Text size');
  const cur = loadSettings().textScale;
  el.innerHTML = `<div class="tt-head">TEXT SIZE</div>
      <div class="tt-what">Too small? Pick a size.</div>
      <div class="tt-sizes">${TEXT_SIZES.map((t) => `<button type="button" data-scale="${t.scale}" class="${t.scale === cur ? 'on' : ''}" aria-pressed="${t.scale === cur}">${t.name}</button>`).join('')}</div>
      <div class="tt-foot">Later: Settings, the ⚙ button or Esc.</div>
      <button type="button" class="tt-close" data-close>GOT IT</button>`;
  // Its place is counted in px and then kept: the bars round the board grow with the text, and the card must not move with them.
  // Below the wave banner (34% down the board's box, src/style.css #banner) and above the view buttons, which a short
  // window puts at the bottom right. The card is narrow: it stands in the margin the hint line leaves at each side
  // (190 px, src/hud/themes/ship.css #hint), so a hint that grows to three lines does not go under it.
  const place = (): void => {
    const r = wrap.getBoundingClientRect();
    el.style.top = `${Math.round(Math.max(r.top + 8, Math.min(r.top + r.height * 0.52, r.bottom - el.offsetHeight - 100)))}px`;
  };
  // The bars round the board get their full height in the first second of a run (the hand of cards is drawn then), so
  // the place follows the board's box until the player's first click on the card. From then on only a new window size moves it.
  const settle = new ResizeObserver(place);
  settle.observe(wrap);
  window.addEventListener('resize', place);
  el.addEventListener('click', (ev) => {
    settle.disconnect();
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (b.dataset.close !== undefined) { markTextTipSeen(); window.removeEventListener('resize', place); el.remove(); return; }
    saveSettings({ ...loadSettings(), textScale: Number(b.dataset.scale) });
    applySettings();
    // The buttons stay as they are (the one clicked keeps the focus): only the mark moves.
    for (const x of el.querySelectorAll<HTMLButtonElement>('button[data-scale]')) {
      x.classList.toggle('on', x === b);
      x.setAttribute('aria-pressed', String(x === b));
    }
  });
  // A child of the board's own box: the organ stage, the end card and every screen over the board cover it.
  wrap.appendChild(el);
  place();
}
