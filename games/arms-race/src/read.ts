/** Round 47 (Collins, Dec 22 2026: "it needs to read things for them ... I mean it should for evryone so they learn"): every card and line
 *  of words the game shows is read aloud, for every player, in the browser's own voice. A new reading cuts off the one before (the newest
 *  words are the ones on screen). Off with ?mute (every headless check) or the narrator's volume at 0 in Settings. The tablet's questions
 *  (kidsask.ts) speak on their own and silence this first. */
import { muted, vol } from './audio';

type Win = { speechSynthesis?: SpeechSynthesis };
const synth = () => (typeof window !== 'undefined' ? (window as unknown as Win).speechSynthesis : undefined);
let last = '', lastAt = -1e9;
/** What was asked to be read, newest last, muted or not, so a headless check can see it without hearing it. */
export const readLog: string[] = [];

/** Plain words from a card's HTML: headings and paragraphs, not its buttons. */
export function cardWords(el: HTMLElement): string {
  const parts: string[] = []; el.querySelectorAll('h1, h2, h3, p, li, .lead, .read').forEach((n) => { if (n.closest('button')) return; const t = (n as HTMLElement).innerText ?? n.textContent ?? ''; if (t.trim() && !parts.some((p) => p.includes(t.trim()))) parts.push(t.trim()); });
  return parts.join('. ').replace(/\.\s*\./g, '.').replace(/\s+/g, ' ').trim();
}

export function readAloud(text: string) {
  const t = text.replace(/[·•]/g, ',').replace(/\s+/g, ' ').trim(); if (!t) return;
  const now = performance.now(); if (t === last && now - lastAt < 8000) return; last = t; lastAt = now;
  readLog.push(t); if (readLog.length > 50) readLog.shift();
  const s = synth(); if (!s || muted() || vol.voice <= 0 || typeof SpeechSynthesisUtterance !== 'function') return;
  try { s.cancel(); const u = new SpeechSynthesisUtterance(t); u.rate = 0.95; u.volume = Math.min(1, vol.voice); s.speak(u); } catch { /* no voice here */ }
}
export function hushRead() { last = ''; try { synth()?.cancel(); } catch { /* none */ } }
