/**
 * THE LORE EACH WRITER GETS. The lore book (content/lore/ship-ai-lorebook.md) is the designers' file: its status notes,
 * its open questions, the pools of written lines and who said what on which day are in it, 85,000 characters and growing.
 * It was sent whole with every letter and every answer of YOKE's on the second rung. rfab.ai keeps the first 60,000 and
 * drops the rest without a word, so the last sections (what the asset keeps; no direct contact) never reached a writer,
 * and the player paid for the line pools each time (a playtester, Dec 14 2026: his allowance went "within a day").
 *
 * A letter writer gets the canon of the Empire. YOKE gets her whole book without the designers' parts. Sections are found
 * by their headings; tests/loreFor.test.ts holds that every heading named here is in the book, and that both fit.
 */
/** rfab.ai's limit on the lore of one call (rfab-backend app/domain/broodfall/shipAi.js LIMITS.loreChars). */
export const LORE_LIMIT = 60000;

/** The designers' sections: nothing in them is for a writer. Matched at the start of a "## " heading. */
export const NOT_FOR_YOKE = ['14. OPEN', '16. Her lines'];
/** Corners of Earth that no conversation of his needs (the book itself says of one "lore, not a line"): left out to fit. */
export const FAR_CORNERS = ['Korea (', 'America (', 'Latin America ('];

/** What a person who writes to him may know: the Empire, its people, and how the job is done. Headings of any level. */
export const FOR_LETTERS = [
  'What she knows of him, in this history',
  'What she knows of the Empire',
  'The Sons of Man, as she sees them',
  'Her attitude to bodies and the old world',
  '19. No direct contact',
];

/** The whole text under a heading, down to the next one of its own level or above ('' when the book has none). */
function section(book: string, title: string): string {
  const lines = book.split('\n');
  const at = lines.findIndex((l) => /^#{2,3} /.test(l) && l.replace(/^#+ /, '').startsWith(title));
  if (at < 0) return '';
  const level = lines[at].match(/^#+/)![0].length;
  const end = lines.findIndex((l, i) => i > at && /^#{1,3} /.test(l) && l.match(/^#+/)![0].length <= level);
  return lines.slice(at, end < 0 ? undefined : end).join('\n').trim();
}

const withoutCorners = (t: string): string => t.split(/^(?=- |#{1,3} )/m)
  .filter((b) => !FAR_CORNERS.some((c) => b.startsWith(`- **${c}`))).join('');

/** Who decided a thing and when is for the designers: "(Collins, Oct 12 2026)", "Collins, Oct 12 2026:", "**PROPOSAL:**". */
const unsigned = (t: string): string => withoutCorners(t)
  .replace(/,\s*Collins,\s+[A-Z][a-z]+\s+\d+(?:\s+\d{4})?(?=\))/g, '')
  .replace(/\s*\(Collins(?:,\s+[A-Z][a-z]+\s+\d+(?:\s+\d{4})?)?\)/g, '')
  .replace(/Collins,\s+[A-Z][a-z]+\s+\d+(?:\s+\d{4})?[:;,]\s*/g, '')
  .replace(/\s*\(\*\*PROPOSAL\*\*\)/g, '')
  .replace(/\*\*PROPOSAL:\*\*\s*/g, '')
  // Which file or line it came from: "(`content/greetings.ts`, `back-5`)", "(TP 11.0)" stays (she recites it).
  .replace(/\s*\([^()]*`[^()]*\)/g, '')
  // The file is wrapped at 110 columns; the model needs no wrapping.
  .replace(/([^\n|])\n {2,}(?![-*\d])/g, '$1 ');

/** YOKE's: the whole book from its first section on, without the designers' parts. */
export function loreForYoke(book: string): string {
  const parts = book.split(/^(?=## )/m);
  return unsigned(parts.slice(1).filter((p) => !NOT_FOR_YOKE.some((t) => p.startsWith(`## ${t}`))).join('').trim());
}

/** A letter writer's. Not the reveal (section 17): YOKE tells that, and only when he asks her. */
export function loreForLetters(book: string): string {
  return unsigned(['The canon of the world you live in, from the ship\'s own book. "She" in it is YOKE, the mind of his ship, and "he" is the technician you write to. You are neither.',
    ...FOR_LETTERS.map((t) => section(book, t)).filter(Boolean)].join('\n\n'));
}
