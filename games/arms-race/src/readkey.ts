/** What the narrator says for the words on screen (Collins, Dec 23 2026: "whatever you used for audio is fucking awful and obviously a computer
 *  talking, we have way better on rfab"). Words are read sentence by sentence, each sentence by a file the RFab narrator made
 *  (tools/art/voice.cjs --read), never by the browser's voice. The same functions run in the game and in the tool, so the file the tool
 *  made for a sentence is the one the game looks up: they cannot drift apart.
 *  A key is the sentence as plain lower-case words, its numbers written #; in a pattern (a sentence the code fills in), * is any words. */

/** Short words with a full stop that do not end a sentence ("J. B. S. Haldane", "Mr. Darwin"). */
const ABBR = /(?:^|\s)(?:[A-Z]|Mr|Mrs|Dr|St|vs|etc|e\.g|i\.e|approx|ca)\.$/;

/** The sentences of a text, in order: split after . ! ? (and the ". " that joins a card's parts), never inside an abbreviation. */
export function sentences(text: string): string[] {
  const t = text.replace(/[·•]/g, ',').replace(/\s+/g, ' ').trim(); if (!t) return [];
  const out: string[] = []; let start = 0;
  const re = /[.!?…]+["'’”)]*\s+(?=["'‘“(]?[A-Z0-9*#¡¿])/g; let m: RegExpExecArray | null;
  while ((m = re.exec(t))) {
    const end = m.index + m[0].trimEnd().length, piece = t.slice(start, end);
    if (ABBR.test(t.slice(start, m.index + 1))) continue;
    if (piece.trim()) out.push(piece.trim()); start = m.index + m[0].length;
  }
  const rest = t.slice(start).trim(); if (rest) out.push(rest);
  return out.filter((s) => /[A-Za-z0-9*#]/.test(s));
}

/** The key of one sentence: lower case, plain quotes and dashes, numbers as #, no closing stop. */
export function keyOf(sentence: string): string {
  return sentence.toLowerCase().replace(/[‘’`´]/g, "'").replace(/[“”]/g, '"').replace(/[–—−]/g, '-').replace(/\u00a0/g, ' ')
    .replace(/\d+(?:,\d{3})*(?:\.\d+)?/g, '#').replace(/\s+/g, ' ').replace(/^["'(\s]+|[\s.!?…:;,"')]+$/g, '').trim();
}

/** A short fixed hash of a key (cyrb53, 13 hex digits): the file is voice/read_<hash>.webm. */
export function hashOf(key: string): string {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < key.length; i++) { const c = key.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
}

/** A pattern key (with * for words the code fills in) as a regular expression over keys. */
export function patternRe(key: string): RegExp {
  return new RegExp('^' + key.split('*').map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+?') + '$');
}

/** What the narrator has: the exact keys' hashes, the patterns (most words first) and the keys left silent on purpose. */
export interface Bank { exact: string[]; silent: string[]; patterns: [string, string][] }

/** The file for one sentence, '' if it is silent on purpose, null if the narrator has nothing for it. */
export function clipFor(bank: { exact: Set<string>; silent: Set<string>; patterns: [RegExp, string][] }, sentence: string): string | '' | null {
  const k = keyOf(sentence); if (!k) return ''; const h = hashOf(k);
  if (bank.exact.has(h)) return 'read_' + h;
  if (bank.silent.has(h)) return '';
  for (const [re, ph] of bank.patterns) if (re.test(k)) return bank.silent.has(ph) ? '' : 'read_' + ph;
  return null;
}
