/**
 * NEW CAMPAIGN, ASKED FIRST (src/meta/carry.ts). One card for both buttons that start one: the main menu's, and the
 * desk's after the campaign is complete (that one started at once, and took every letter with it: a playtester,
 * Dec 14 2026). It says what starts again, and lets him keep the letters and YOKE's memory. Esc or CANCEL changes nothing.
 */
import type { CampaignState } from '../meta/campaign';
import { hasTalk } from '../meta/carry';

/** 'keep': the letters and YOKE's memory go along. 'fresh': nothing does. null: he changed his mind. */
export type NewCampaignAnswer = 'keep' | 'fresh' | null;

export function askNewCampaign(s: CampaignState): Promise<NewCampaignAnswer> {
  const open = document.querySelector('.cp-newcampaign');
  if (open) return Promise.resolve(null);
  return new Promise((resolve) => {
    const talk = hasTalk(s);
    const pop = document.createElement('div');
    // On the page, not in the ship's screen: the ship redraws its screen whole, which would take the card with it.
    pop.className = 'cp-objectors cp-money cp-newcampaign';
    pop.style.position = 'fixed';
    pop.style.zIndex = '50';
    pop.innerHTML = `<div class="cp-objectors-card" role="dialog" aria-modal="true" aria-label="New campaign">
      <div class="cp-acct-h">START A NEW CAMPAIGN?</div>
      <p>${s.ended ? 'The finished campaign is replaced.' : 'The campaign you are in is replaced.'} Its territories, standing, field notes, lineages and genes start again from nothing.</p>
      ${talk ? '<p>You can keep the people: your letters, and what YOKE remembers of you. Erase them, and every conversation is gone for good.</p>' : ''}
      <div class="cp-acct-btns">${talk
    ? '<button class="screen-btn" data-new="keep">NEW CAMPAIGN, KEEP THE CONVERSATIONS</button><button data-new="fresh">NEW CAMPAIGN, ERASE THE CONVERSATIONS</button>'
    : '<button class="screen-btn" data-new="fresh">NEW CAMPAIGN</button>'}<button data-new="cancel">CANCEL</button></div></div>`;
    const close = (a: NewCampaignAnswer) => {
      window.removeEventListener('keydown', onKey, true);
      pop.remove();
      resolve(a);
    };
    // Nothing behind the card takes a key while it is up; Tab, Enter and Space still work its buttons.
    const onKey = (ev: KeyboardEvent) => {
      ev.stopPropagation();
      if (ev.key === 'Escape') { ev.preventDefault(); close(null); }
    };
    window.addEventListener('keydown', onKey, true);
    pop.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const a = (ev.target as HTMLElement).closest<HTMLElement>('[data-new]')?.dataset.new;
      if (a) close(a === 'keep' || a === 'fresh' ? a : null);
    });
    document.body.appendChild(pop);
    pop.querySelector<HTMLButtonElement>('button')?.focus();
  });
}
