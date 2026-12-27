/** Round 47 (Collins, Dec 22 2026: "it needs to read things for them ... I mean it should for evryone so they learn"): every card and line
 *  of words the game shows is read aloud, for every player. Dec 23 2026 (Collins: "whatever you used for audio is fucking awful and
 *  obviously a computer talking, we have way better on rfab"): read by the game's own narrator, never the browser's voice. Each sentence
 *  plays a file the RFab narrator made (tools/art/voice.cjs --read, the same voice as the origins, seas and animals); a sentence with no
 *  file is silent and is logged in `readMissed`, and tests/readvoice.test.ts fails while any sentence the game can show has none.
 *  A new reading cuts off the one before (the newest words are the ones on screen). Off with ?mute or the narrator's volume at 0. */
import { sayRead, hushVoice, narr } from './audio';
import { sentences, clipFor } from './readkey';
import { READ_BANK } from './readvoice';

const bank = { exact: new Set(READ_BANK.exact), silent: new Set(READ_BANK.silent), patterns: READ_BANK.patterns.map(([k, h]) => [new RegExp(k), h] as [RegExp, string]) };
let last = '', lastAt = -1e9;
/** What was asked to be read, newest last, muted or not, so a headless check can see it without hearing it. */
export const readLog: string[] = [];
/** Every sentence asked to be read this visit (for the harvest walk, tools/readwalk.cjs), and those the narrator has no file for. */
export const readHeard = new Set<string>(), readMissed = new Set<string>();
if (typeof window !== 'undefined') (window as unknown as { armsraceRead: unknown }).armsraceRead = { heard: readHeard, missed: readMissed, clipsFor: (t: string) => clipsFor(t) };

/** Plain words from a card's HTML: headings and paragraphs, not its buttons. */
export function cardWords(el: HTMLElement): string {
  /* round 169 (one whole run read as a film: the cell's end card took 55 s, every organelle and its use, and what came next was dropped): an end card (.yourcell) reads its heading and its lead lines */ const brief = !!el.querySelector('.yourcell');
  const parts: string[] = []; el.querySelectorAll(brief ? 'h1, h2, h3, p.lead' : 'h1, h2, h3, p, li, .lead, .read').forEach((n) => { if (n.closest('button')) return; const t = (n as HTMLElement).innerText ?? n.textContent ?? ''; if (t.trim() && !parts.some((p) => p.includes(t.trim()))) parts.push(t.trim()); });
  return parts.join('. ').replace(/([?!])\./g, '$1') /* round 170: "Where now?." */.replace(/\.\s*\./g, '.').replace(/\s+/g, ' ').trim();
}

/** The narrator's files for a text, in order (sentences it has no file for are left out, and logged). */
export function clipsFor(text: string): string[] {
  const out: string[] = [];
  for (const s of sentences(text)) { readHeard.add(s); const c = clipFor(bank, s); if (c === null) { readMissed.add(s); if (readMissed.size < 400) console.warn('[read] no narrator file: ' + s); } else if (c) out.push(c); }
  return out;
}

/** Round 169 (one whole run's narration read as a film: "Where now? You have divided, and the water carries you on. The whole way ahead is on
 *  the map ..." was said in full at every one of the four divisions, and "The copy changed. Each division copies your genes ..." three times):
 *  the sentences of a card already said in this visit. A card read again (once) says its heading and only what is new on it. */
const toldOnce = new Set<string>();
export function readAloud(text: string, end?: () => void, once = false, /** round 169: a story line: while waiting its turn it is not thrown out for a lesser one */ keep = false) {
  let t = text.replace(/[·•]/g, ',').replace(/\s+/g, ' ').trim(); if (!t) { end?.(); return; }
  if (once) { const ss = sentences(t); t = ss.filter((x) => !toldOnce.has(x)).join(' '); ss.forEach((x) => toldOnce.add(x)); /* round 170 ("The copy changed." was said at every division): a card seen again says only what is new on it, and nothing if nothing is */ if (!t) { end?.(); return; } }
  const now = performance.now(); if (t === last && now - lastAt < 8000 && !end) return; last = t; lastAt = now;
  readLog.push(t); if (readLog.length > 50) readLog.shift();
  sayRead(clipsFor(t), end, t, keep);
}
/** Stops a reading now (an origin, a sea or an animal being told is left alone). */
export function hushRead() { last = ''; if (/^read_/.test(narr.playing)) hushVoice(); }
