import '../../../../tools/rfab-key.cjs'; // the RFab key as Windows holds it now, not as this process was started with (repo tools/rfab-key.cjs)
/**
 * THE SUBTITLE FILE OF THE CUT SCENES (Bruno, Nov 30 2026): public/media/scenes/subs.json, when each word of each line
 * of each baked film is said. With it, a long line shows in parts and each part comes on with its own first word
 * (src/meta/subtitles.ts, src/ui/cutscene.ts). Without it the parts still show, timed by their share of the letters.
 *
 *   npx vite-node tools/media/subtitles.ts                 every baked film
 *   npx vite-node tools/media/subtitles.ts -- <film> ...   those films only
 *
 * RUN IT AFTER EVERY BAKE of a film (tools/media/cutscenes.ts bake, talkbake): tests/subtitles.test.ts fails while a
 * film's times are older than its cues.
 *
 * It also writes the CLOSED CAPTIONS of the shots where nobody speaks (Settings → Closed captions): the sound each
 * such shot was asked to have (content/cutscenes.ts `sound`), in square brackets, by film and shot.
 *
 * It hears the BAKED film (Deepgram through RFab, POST /api/audio/transcribe: about 1,000 tokens a minute of film,
 * $0.40 for all nineteen on Nov 30 2026), and keeps what it heard in art-src-new/subs/ (git-ignored), so a second
 * run of the same film costs nothing. Needs RFAB_API_KEY only for a film it has not heard.
 */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, api, ff } from './lib.mjs';
import { alignWords, splitStarts } from '../../src/meta/subtitles';
import { captionOf, shortSound } from '../../src/meta/settings';
import { FILMS } from '../../content/cutscenes';

const OUT = path.join(ROOT, 'public', 'media', 'scenes');
const RAW = path.join(ROOT, 'art-src-new', 'subs');

interface Cue { shot: string; line?: number; who?: string; text?: string; t0: number; t1: number }
interface Heard { size: number; words: Array<{ w: string; start: number; end: number }> }
export interface SubsFile {
  films: Record<string, Record<string, { text: string; t0: number; w: number[] }>>;
  /** The closed captions of the silent shots: by film, then shot. */
  sounds?: Record<string, Record<string, { text: string; t0: number }>>;
}

/** Every word of a baked film with its times. Kept by the film's size: a new bake is heard again. */
async function hear(id: string): Promise<Heard> {
  const film = path.join(OUT, `${id}.mp4`);
  const size = fs.statSync(film).size;
  const cache = path.join(RAW, `${id}.words.json`);
  if (fs.existsSync(cache)) { const j = JSON.parse(fs.readFileSync(cache, 'utf8')) as Heard; if (j.size === size && j.words?.length) return j; }
  if (!process.env.RFAB_API_KEY) throw new Error(`${id}: not heard yet, and RFAB_API_KEY is not set`);
  fs.mkdirSync(RAW, { recursive: true });
  const sound = path.join(RAW, `${id}.mp3`);
  ff(['-i', film, '-vn', '-ac', '1', '-ar', '16000', '-b:a', '64k', sound], 'sound');
  const r = await api('/api/audio/transcribe', { method: 'POST', body: JSON.stringify({ audioBase64: fs.readFileSync(sound).toString('base64') }) });
  fs.rmSync(sound, { force: true });
  const words = ((r.words ?? []) as Array<{ word?: string; punctuated_word?: string; text?: string; start: number; end: number }>)
    .map((x) => ({ w: String(x.word ?? x.punctuated_word ?? x.text ?? ''), start: x.start, end: x.end })).filter((x) => x.w);
  if (!words.length) throw new Error(`${id}: no word heard`);
  const out = { size, words };
  fs.writeFileSync(cache, JSON.stringify(out));
  return out;
}

async function main() {
  const man = JSON.parse(fs.readFileSync(path.join(OUT, 'scenes.json'), 'utf8')) as { films: Record<string, { cues: Cue[] }> };
  const asked = process.argv.slice(2).filter((a) => a !== '--');
  const ids = asked.length ? asked : Object.keys(man.films);
  const file = path.join(OUT, 'subs.json');
  const subs: SubsFile = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { films: {} };
  let bad = 0;
  for (const id of ids) {
    const f = man.films[id];
    if (!f) { console.warn(`[subs] ${id}: not a baked film`); bad++; continue; }
    const heard = await hear(id);
    const lines: SubsFile['films'][string] = {};
    let low = 1;
    for (const c of f.cues) {
      if (!c.text) continue;
      const a = alignWords(c.text, heard.words, c.t0, c.t1);
      lines[c.shot] = { text: c.text, t0: c.t0, w: a.times };
      low = Math.min(low, a.matched);
      // A long line whose words were mostly not heard: its parts would come on at the wrong moments.
      if (a.matched < 0.6 && splitStarts(c.text).length > 1) { console.warn(`[subs] ${id} ${c.shot}: only ${Math.round(a.matched * 100)}% of its words heard: "${c.text}"`); bad++; }
    }
    subs.films[id] = lines;
    // The shots where nobody speaks: what is heard, from the shot list.
    const shots = FILMS.find((x) => x.id === id)?.shots ?? [];
    const sounds: Record<string, { text: string; t0: number }> = {};
    for (const c of f.cues) {
      const sound = c.text ? '' : shots.find((s) => s.id === c.shot)?.sound ?? '';
      if (sound) sounds[c.shot] = { text: captionOf(shortSound(sound)), t0: c.t0 };
    }
    (subs.sounds ??= {})[id] = sounds;
    console.log(`[subs] ${id}: ${Object.keys(lines).length} lines, ${heard.words.length} words heard, the worst line ${Math.round(low * 100)}% heard`);
  }
  // A film that is no longer baked leaves the file.
  for (const id of Object.keys(subs.films)) if (!man.films[id]) { delete subs.films[id]; delete subs.sounds?.[id]; }
  fs.writeFileSync(file, JSON.stringify(subs));
  console.log(`[subs] ${file}: ${Object.keys(subs.films).length} films`);
  if (bad) process.exitCode = 1;
}

void main();
