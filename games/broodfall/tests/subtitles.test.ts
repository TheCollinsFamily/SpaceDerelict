/**
 * Subtitles for every film that speaks (Bruno, Nov 30 2026; src/meta/subtitles.ts, src/ui/subtitle.ts): a long line is
 * shown in parts of two lines of 42 letters at most, each part on with its own first word; the cut scenes' words have
 * their times in public/media/scenes/subs.json (tools/media/subtitles.ts), the opening film's lines in bmovie.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SUB_LEAD, SUB_MAX, alignWords, partAt, splitLine, timedParts } from '../src/meta/subtitles';
import { lineAt, soundAt, type Bmovie } from '../src/ui/bmovie';
// @ts-expect-error: a .mjs of the tools, no types
import { CAPTIONS, SUBTITLES } from '../tools/art/bmovie.mjs';
import { MUSIC_CAPTIONS, NARRATION } from '../content/media';
import { FILMS } from '../content/cutscenes';
import { DEFAULT_SETTINGS, captionOf, settingsFrom, shortSound, soundsOn, wordsOn } from '../src/meta/settings';

const PUBLIC = path.join(__dirname, '..', 'public');
const read = <T>(f: string): T | null => (fs.existsSync(path.join(PUBLIC, f)) ? (JSON.parse(fs.readFileSync(path.join(PUBLIC, f), 'utf8')) as T) : null);

describe('a line in its parts', () => {
  it('leaves a short line whole', () => {
    expect(splitLine('You are happy to see me. Why?')).toEqual(['You are happy to see me. Why?']);
  });
  it('divides a long line into parts that fit, and loses no word', () => {
    const line = 'A species that has come as far as yours in technology has obviously evolved past cruelty and violence, and we are so very glad of it.';
    const parts = splitLine(line);
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) expect(p.length).toBeLessThanOrEqual(SUB_MAX);
    expect(parts.join(' ')).toBe(line);
  });
  it('divides at the end of a sentence before a comma, and at a comma before the middle of a clause', () => {
    expect(splitLine('Look who is here. Clerks. Lab sisters. Consorts. Matrons. No sash. No training. You are not the Host.')[0]).toMatch(/\.$/);
    expect(splitLine('Maybe I could uplift your congregations before other people, so you don\'t have to suffer.', 70)).toEqual(
      ['Maybe I could uplift your congregations before other people,', 'so you don\'t have to suffer.']);
  });
  it('does not end a part on a word that belongs to what follows it', () => {
    const parts = splitLine('And by now it is getting pretty obvious you are not here just to get rid of data centres.', 60);
    expect(parts).toEqual(['And by now it is getting pretty obvious', 'you are not here just to get rid of data centres.']);
  });
  it('makes parts of about the same length', () => {
    const parts = splitLine('one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty');
    expect(parts.length).toBe(2);
    expect(Math.abs(parts[0].length - parts[1].length)).toBeLessThan(20);
  });
});

describe('when each part is on screen', () => {
  const line = 'So they just send an endless wave of troops to an enemy that appears to grow more powerful the more it kills?';
  const words = line.split(' ');
  it('starts a part just before its first word, when the words were heard', () => {
    const w = words.map((_, i) => 10 + i * 0.5);
    const parts = timedParts(line, 10, 22, w);
    expect(parts.length).toBe(2);
    const first = parts[0].text.split(' ').length;
    expect(parts[0].t0).toBe(10);
    expect(parts[1].t0).toBeCloseTo(w[first] - SUB_LEAD, 3);
    expect(parts[0].t1).toBe(parts[1].t0);
    expect(parts[1].t1).toBe(22);
  });
  it('goes by the share of the letters when the words were not heard, or do not fit the line', () => {
    const byLetters = timedParts(line, 10, 22);
    expect(byLetters[1].t0).toBeGreaterThan(14);
    expect(byLetters[1].t0).toBeLessThan(18);
    expect(timedParts(line, 10, 22, [1, 2, 3])).toEqual(byLetters);
  });
  it('shows the last part that has started', () => {
    const parts = timedParts(line, 10, 22);
    expect(partAt(parts, 10)).toBe(0);
    expect(partAt(parts, parts[1].t0 - 0.01)).toBe(0);
    expect(partAt(parts, parts[1].t0)).toBe(1);
    expect(partAt(parts, 21.9)).toBe(1);
  });
});

describe('the words\' times, from what was heard', () => {
  const heard = [['visitor', 1.7], ['welcome', 2.4], ['welcome', 3.1], ['we', 4], ['are', 4.2], ['so', 4.5], ['happy', 4.9], ['you', 5.6], ['came', 5.9], ['you', 10.2], ['are', 10.4]]
    .map(([w, start]) => ({ w: w as string, start: start as number }));
  it('gives each word its own time, whatever its capitals and stops', () => {
    const a = alignWords('Visitor! Welcome, welcome. We are so happy you came.', heard, 1.6, 9.9);
    expect(a.matched).toBe(1);
    expect(a.times).toEqual([1.7, 2.4, 3.1, 4, 4.2, 4.5, 4.9, 5.6, 5.9]);
  });
  it('puts a word that was not heard between its neighbours, and never out of order', () => {
    const a = alignWords('Visitor! Welcome, dear welcome. We are so glad you came.', heard, 1.6, 9.9);
    expect(a.matched).toBeCloseTo(8 / 10, 5);
    expect(a.times[2]).toBeCloseTo(2.75, 2);
    for (let i = 1; i < a.times.length; i++) expect(a.times[i]).toBeGreaterThanOrEqual(a.times[i - 1]);
  });
  it('hears only the words of its own stretch of the film', () => {
    const a = alignWords('You are happy to see me. Why?', heard, 9.975, 13.8);
    expect(a.times[0]).toBe(10.2);
    expect(a.times[1]).toBe(10.4);
  });
});

describe('the baked cut scenes (public/media/scenes/subs.json)', () => {
  interface Cue { shot: string; text?: string; t0: number; t1: number }
  const man = read<{ films: Record<string, { cues: Cue[] }> }>('media/scenes/scenes.json');
  const subs = read<{ films: Record<string, Record<string, { text: string; t0: number; w: number[] }>> }>('media/scenes/subs.json');
  // A film baked again has new cues: run `npx vite-node tools/media/subtitles.ts -- <film>` after every bake.
  it.runIf(!!man)('has the times of every word of every line of every film, made from the cues as they are now', () => {
    expect(subs).not.toBeNull();
    const stale: string[] = [];
    for (const [id, f] of Object.entries(man!.films)) for (const c of f.cues) {
      if (!c.text) continue;
      const h = subs!.films[id]?.[c.shot];
      if (!h || h.text !== c.text || Math.abs(h.t0 - c.t0) > 0.02 || h.w.length !== c.text.trim().split(/\s+/).length) { stale.push(`${id} ${c.shot}`); continue; }
      for (let i = 0; i < h.w.length; i++) {
        expect(h.w[i]).toBeGreaterThanOrEqual(c.t0);
        expect(h.w[i]).toBeLessThanOrEqual(c.t1);
        if (i) expect(h.w[i]).toBeGreaterThanOrEqual(h.w[i - 1]);
      }
    }
    expect(stale).toEqual([]);
  });
  it.runIf(!!man && !!subs)('shows no part longer than two lines of 42 letters, and none for less than a second', () => {
    let divided = 0;
    for (const [id, f] of Object.entries(man!.films)) for (const c of f.cues) {
      if (!c.text) continue;
      const parts = timedParts(c.text, c.t0, c.t1, subs!.films[id]?.[c.shot]?.w);
      if (parts.length > 1) divided++;
      for (const p of parts) {
        expect(p.text.length, `${id} ${c.shot}`).toBeLessThanOrEqual(SUB_MAX);
        expect(p.t1 - p.t0, `${id} ${c.shot}: "${p.text}"`).toBeGreaterThanOrEqual(1);
      }
    }
    expect(divided).toBeGreaterThan(0);
  });
});

describe('the opening film\'s lines (public/art/intro/bmovie.json)', () => {
  const b = read<Bmovie & { shots: Record<string, number> }>('art/intro/bmovie.json');
  it.runIf(!!b)('are the tool\'s, in order, inside the picture, each short enough to show whole', () => {
    expect(b!.lines).toEqual(SUBTITLES(b!.shots));
    expect(b!.lines!.length).toBeGreaterThan(0);
    let prev = 0;
    for (const l of b!.lines!) {
      expect(l.from).toBeGreaterThanOrEqual(prev);
      expect(l.to - l.from).toBeGreaterThanOrEqual(1);
      expect(l.to).toBeLessThanOrEqual(b!.cardAt);
      expect(l.text.length).toBeLessThanOrEqual(SUB_MAX);
      prev = l.to;
    }
  });
  it('shows a line only while it is said', () => {
    const film = { lines: [{ text: 'A', from: 1, to: 3 }, { text: 'B', who: 'Radio', from: 3, to: 5 }] };
    expect(lineAt(film, 0.9)).toBeNull();
    expect(lineAt(film, 1)?.text).toBe('A');
    expect(lineAt(film, 3)?.who).toBe('Radio');
    expect(lineAt(film, 5)).toBeNull();
    expect(lineAt({}, 2)).toBeNull();
  });
});

describe('the newsreels\' announcer (public/media/media.json)', () => {
  const media = read<{ narration: Record<string, { seconds: number; line?: string }> }>('media/media.json');
  it.runIf(!!media)('has the words of every line he says, for the subtitle', () => {
    for (const [id, n] of Object.entries(media!.narration)) {
      const line = n.line ?? NARRATION[id]?.line;
      expect(line, id).toBeTruthy();
      for (const p of timedParts(line!, 0, n.seconds)) expect(p.t1 - p.t0, id).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('closed captions (Bruno, Nov 30 2026: the sounds named in type, by their own setting)', () => {
  it('is its own setting, off until the player says so', () => {
    expect(DEFAULT_SETTINGS.captions).toBe(false);
    expect(settingsFrom({}).captions).toBe(false);
    expect(settingsFrom({ captions: true }).captions).toBe(true);
    expect(settingsFrom({ captions: 'yes' }).captions).toBe(false);
  });
  it('names the sounds only when it is on, and carries the words too', () => {
    expect(soundsOn({ captions: false })).toBe(false);
    expect(soundsOn({ captions: true })).toBe(true);
    expect(wordsOn({ subtitles: false, captions: false })).toBe(false);
    expect(wordsOn({ subtitles: true, captions: false })).toBe(true);
    expect(wordsOn({ subtitles: false, captions: true })).toBe(true);
  });
  it('sets a sound in square brackets, its first letter a capital, and never twice', () => {
    expect(captionOf('a siren wails')).toBe('[A siren wails]');
    expect(captionOf('[A siren wails]')).toBe('[A siren wails]');
    expect(captionOf('  ')).toBe('');
  });
  it('cuts a long list of sounds to the whole items that fit', () => {
    const long = 'a hard click on the console, the call cut off mid-word, then only the low hum of the ship';
    expect(shortSound(long)).toBe('a hard click on the console, the call cut off mid-word');
    expect(shortSound('a chair spinning, a whoop')).toBe('a chair spinning, a whoop');
  });

  const b = read<Bmovie & { shots: Record<string, number> }>('art/intro/bmovie.json');
  it.runIf(!!b)('the opening film: its sounds are the tool\'s, one at a time, in order, each up a second at least', () => {
    expect(b!.sounds).toEqual(CAPTIONS(b!.shots, b!.cardAt));
    expect(b!.sounds!.length).toBeGreaterThan(5);
    let prev = 0;
    for (const c of b!.sounds!) {
      expect(c.text).toMatch(/^\[.+\]$/);
      expect(c.text.length).toBeLessThanOrEqual(SUB_MAX);
      expect(c.from).toBeGreaterThanOrEqual(prev);
      expect(c.to - c.from).toBeGreaterThanOrEqual(1);
      expect(c.to).toBeLessThanOrEqual(b!.cardAt);
      prev = c.to;
    }
    expect(soundAt(b!, b!.sounds![0].from)?.text).toBe(b!.sounds![0].text);
    expect(soundAt({}, 3)).toBeNull();
  });

  interface Cue { shot: string; text?: string; t0: number; t1: number }
  const man = read<{ films: Record<string, { cues: Cue[] }> }>('media/scenes/scenes.json');
  const subs = read<{ sounds?: Record<string, Record<string, { text: string; t0: number }>> }>('media/scenes/subs.json');
  // A film baked again has new cues: run `npx vite-node tools/media/subtitles.ts -- <film>` after every bake.
  it.runIf(!!man)('the cut scenes: every shot where nobody speaks has its sound, made from the cues as they are now', () => {
    const stale: string[] = [];
    let n = 0;
    for (const [id, f] of Object.entries(man!.films)) for (const c of f.cues) {
      const sound = c.text ? undefined : FILMS.find((x) => x.id === id)?.shots.find((s) => s.id === c.shot)?.sound;
      if (!sound) continue;
      n++;
      const h = subs?.sounds?.[id]?.[c.shot];
      if (!h || h.text !== captionOf(shortSound(sound)) || Math.abs(h.t0 - c.t0) > 0.02 || h.text.length > SUB_MAX) stale.push(`${id} ${c.shot}`);
    }
    expect(stale).toEqual([]);
    expect(n).toBeGreaterThan(0);
  });

  const media = read<{ music: Record<string, unknown> }>('media/media.json');
  it.runIf(!!media)('the newsreels: every piece of music has its caption', () => {
    for (const id of Object.keys(media!.music)) expect(MUSIC_CAPTIONS[id], id).toBeTruthy();
  });
});
