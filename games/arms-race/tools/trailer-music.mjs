/**
 * Music candidates for the Steam trailer: one instrumental per style, all asked for at once (Eleven Music v2 through RFab).
 *   node tools/trailer-music.mjs            -> promo/trailer/music/<id>.mp3 (a take already there is not made again)
 * Collins (Dec 21 2026): "we need music ... generally we use electro swing but I don't think that works here".
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { songTakes } from '../../broodfall/tools/audio/rfab-audio.mjs';

const G = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(G, 'promo', 'trailer', 'music');
fs.mkdirSync(OUT, { recursive: true });
const ARC = 'Made for a 60 second video game trailer: it starts small and curious for about 15 seconds, builds steadily, has a clear big lift at about 25 seconds, grows huge and menacing at about 45 seconds, and resolves on a strong final hit at about 58 seconds, then a short tail. No vocals.';
export const STYLES = {
  'a-documentary': { title: 'Deep Time', genres: ['epic nature documentary score', 'orchestral'], moods: ['awe', 'wonder', 'rising', 'epic'], tempo: 'medium',
    instruments: ['strings', 'harp', 'french horns', 'taiko drums', 'celesta', 'low brass'],
    freeform: 'The score of a grand nature documentary about the first animals in the ancient sea: shimmering harp and celesta wonder that grows into soaring strings, horns and big taiko drums. ' + ARC },
  'b-synth': { title: 'Abyssal Pulse', genres: ['dark synthwave', 'cinematic electronic'], moods: ['mysterious', 'driving', 'tense', 'epic'], tempo: 'medium',
    instruments: ['analog synth arpeggios', 'deep sub bass', 'glassy pads', 'electronic drums', 'big synth brass'],
    freeform: 'Underwater sci-fi electronic: glassy bubbling arpeggios over a deep pulsing sub bass, then driving electronic drums and huge detuned synth brass as something enormous rises from the deep. ' + ARC },
  'c-primal': { title: 'First Teeth', genres: ['primal tribal percussion', 'cinematic'], moods: ['primal', 'hungry', 'dangerous', 'powerful'], tempo: 'fast',
    instruments: ['tribal drums', 'frame drums', 'low drones', 'bone rattles', 'deep cellos', 'war horns'],
    freeform: 'The hunt in a primeval sea: sparse wooden knocks and rattles, then pounding tribal drums, deep droning cellos and low war horns, raw and predatory. ' + ARC },
  'd-tiny-to-giant': { title: 'From a Single Cell', genres: ['playful orchestral', 'quirky to epic', 'adventure game score'], moods: ['playful', 'curious', 'growing', 'triumphant'], tempo: 'medium',
    instruments: ['marimba', 'pizzicato strings', 'bubbly synth plucks', 'woodwinds', 'full orchestra', 'big drums'],
    freeform: 'A tiny creature growing into a giant: it begins quirky and bubbly, little marimba and pizzicato and bubbly plucks like a microscopic world, then the same playful melody grows bigger and bigger until full orchestra and big drums play it as a triumphant, slightly menacing epic. ' + ARC },
};
const res = await Promise.allSettled(Object.entries(STYLES).map(async ([id, st]) => {
  const out = path.join(OUT, id + '.mp3'); if (fs.existsSync(out)) return out;
  const takes = await songTakes({ id: 'evo-trailer-' + id, model: 'elevenlabs:music_v2', spec: { title: st.title, form: 'instrumental', targetSeconds: 66, language: 'en',
    style: { instrumental: true, genres: st.genres, moods: st.moods, tempo: st.tempo, instruments: st.instruments, freeform: st.freeform } } });
  fs.copyFileSync(takes[0], out); return out;
}));
res.forEach((r, i) => console.log(Object.keys(STYLES)[i], r.status === 'fulfilled' ? r.value : 'FAILED ' + r.reason.message));
