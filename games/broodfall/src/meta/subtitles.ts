/**
 * THE WORDS OF A FILM, IN PARTS (Bruno, Nov 30 2026: subtitles for every film that speaks).
 *
 * A subtitle holds two lines of 42 letters at most, the norm of film subtitles. A longer line is divided into parts
 * of about the same length, at the end of a sentence when there is one, else at a comma, else between two words.
 * Each part comes on when its first word is said: by the word's own time when the film has been heard
 * (public/media/scenes/subs.json, made by tools/media/subtitles.ts), else by its share of the letters.
 */

/** The most letters a subtitle shows at one time: two lines of 42. */
export const SUB_MAX = 84;
/** A part comes on this long before its first word (the eye needs a moment). */
export const SUB_LEAD = 0.12;

export interface SubPart { text: string; t0: number; t1: number }

const wordsOf = (text: string): string[] => text.trim().split(/\s+/).filter(Boolean);

/** Words a part does not end on: an article, a preposition, a conjunction, a pronoun or a helper verb belongs to what follows it. */
const LEADS = new Set(('a an the of to in on at by for from with into over under about and or but nor so that which who whom whose when where while if as than because '
  + 'i you he she it we they my your his her its our their this these those is are was were be been am do does did has have had will would shall should can could may might must not no').split(' '));
/** Words a part starts on well: the head of a clause. */
const HEADS = new Set('and or but so that which who whom whose when where while if because before after until though although unless'.split(' '));
const bare = (w: string): string => w.toLowerCase().replace(/[^a-z']/g, '');

/**
 * How bad it is to divide between these two words: nothing at the end of a sentence, a little at a comma, more inside
 * a clause, and most right after a word that belongs to what follows it ("the", "of", "you are"). The head of a
 * clause ("and", "that", "who") is a good first word.
 */
function breakCost(word: string, next: string): number {
  if (/[.!?…]["')\]]?$/.test(word)) return 0;
  if (/[,;:—–]["')\]]?$/.test(word)) return 0.25;
  if (LEADS.has(bare(word))) return 1.6;
  return HEADS.has(bare(next)) ? 0.5 : 0.8;
}

/** The first word of each part (the first is always 0), for a line divided into parts of `max` letters at most. */
export function splitStarts(text: string, max = SUB_MAX): number[] {
  const words = wordsOf(text);
  const whole = words.join(' ');
  if (whole.length <= max || words.length < 2) return [0];
  const lenOf = (a: number, z: number) => words.slice(a, z).join(' ').length;
  for (let n = Math.ceil(whole.length / max); n <= words.length; n++) {
    const ideal = whole.length / n;
    let best: { cost: number; starts: number[] } | null = null;
    const walk = (from: number, left: number, cost: number, starts: number[]) => {
      if (best && cost >= best.cost) return;
      if (left === 1) {
        const len = lenOf(from, words.length);
        if (len > max) return;
        const c = cost + ((len - ideal) / ideal) ** 2;
        if (!best || c < best.cost) best = { cost: c, starts };
        return;
      }
      for (let end = from + 1; end <= words.length - (left - 1); end++) {
        const len = lenOf(from, end);
        if (len > max) break;
        walk(end, left - 1, cost + ((len - ideal) / ideal) ** 2 + breakCost(words[end - 1], words[end]), [...starts, end]);
      }
    };
    walk(0, n, 0, [0]);
    if (best) return (best as { cost: number; starts: number[] }).starts;
  }
  return [0];
}

/** A line in its parts (one part when it is short). */
export function splitLine(text: string, max = SUB_MAX): string[] {
  const words = wordsOf(text);
  const starts = splitStarts(text, max);
  return starts.map((s, i) => words.slice(s, starts[i + 1] ?? words.length).join(' '));
}

/**
 * The parts of a line said from `t0` to `t1`, each with its time on the film's clock. `wordTimes`: when each word of
 * the line starts (one a word); without them, or when they do not fit the line, a part starts at its share of the letters.
 */
export function timedParts(text: string, t0: number, t1: number, wordTimes?: readonly number[] | null, max = SUB_MAX): SubPart[] {
  const words = wordsOf(text);
  const starts = splitStarts(text, max);
  if (starts.length === 1) return [{ text: words.join(' '), t0, t1 }];
  const heard = !!wordTimes && wordTimes.length === words.length && wordTimes.every((x) => Number.isFinite(x));
  const total = words.join(' ').length;
  const at = starts.map((s, i) => {
    if (i === 0) return t0;
    const t = heard ? wordTimes![s] - SUB_LEAD : t0 + (t1 - t0) * (words.slice(0, s).join(' ').length / total);
    return Math.min(t1, Math.max(t0, t));
  });
  // Never out of order, and never a part too short to read.
  for (let i = 1; i < at.length; i++) at[i] = Math.max(at[i], at[i - 1]);
  return starts.map((s, i) => ({
    text: words.slice(s, starts[i + 1] ?? words.length).join(' '),
    t0: +at[i].toFixed(3), t1: +(at[i + 1] ?? t1).toFixed(3),
  }));
}

/** The part on screen at `t` (the last one that has started). */
export function partAt(parts: readonly SubPart[], t: number): number {
  let k = 0;
  for (let i = 1; i < parts.length; i++) if (t >= parts[i].t0) k = i;
  return k;
}

const norm = (w: string): string => w.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');

/**
 * When each word of a line starts, from what was heard of the film between `t0` and `t1`. The line's words are matched
 * to the heard words in order (the longest run of the same words); a word that was not heard gets a time between its
 * neighbours. `matched`: the share of the line's words that were heard.
 */
export function alignWords(text: string, heard: ReadonlyArray<{ w: string; start: number }>, t0: number, t1: number): { times: number[]; matched: number } {
  const want = wordsOf(text).map(norm);
  const got = heard.filter((h) => h.start >= t0 - 0.15 && h.start <= t1 + 0.15).map((h) => ({ w: norm(h.w), start: h.start }));
  const n = want.length;
  const m = got.length;
  // The longest common run of words, in order.
  const lcs: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) lcs[i][j] = want[i] && want[i] === got[j].w ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
  const times: Array<number | null> = new Array<number | null>(n).fill(null);
  let i = 0;
  let j = 0;
  let hits = 0;
  while (i < n && j < m) {
    if (want[i] && want[i] === got[j].w) { times[i] = got[j].start; hits++; i++; j++; }
    else if (lcs[i + 1][j] >= lcs[i][j + 1]) i++;
    else j++;
  }
  // A word that was not heard: between the heard words on each side of it (the line's own start and end at its two ends).
  const out: number[] = [];
  for (let k = 0; k < n; k++) {
    if (times[k] !== null) { out.push(times[k]!); continue; }
    let a = k - 1;
    while (a >= 0 && times[a] === null) a--;
    let z = k + 1;
    while (z < n && times[z] === null) z++;
    const ta = a >= 0 ? times[a]! : t0;
    const tz = z < n ? times[z]! : t1;
    out.push(ta + ((tz - ta) * (k - a)) / (z - a));
  }
  for (let k = 0; k < n; k++) out[k] = +Math.min(t1, Math.max(t0, k ? Math.max(out[k], out[k - 1]) : out[k])).toFixed(3);
  return { times: out, matched: n ? hits / n : 1 };
}
