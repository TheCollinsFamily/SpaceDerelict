/** Evolution: Cambrian Explosion: every sound is made in code. Nothing is loaded, and nothing sounds until start(). */
let ac: AudioContext | null = null, master: GainNode, fx: GainNode, music: GainNode, noise: AudioBuffer, low: BiquadFilterNode;
export const vol = { fx: 0.7, music: 0.5, /** The narrator; 0 is off. */ voice: 0.9 };
export const muted = () => /[?&]mute/.test(location.search);
export function start() {
  if (ac || muted()) { ac?.resume(); return; }
  ac = new AudioContext(); master = ac.createGain(); master.gain.value = 0.7; const comp = ac.createDynamicsCompressor(); master.connect(comp).connect(ac.destination);
  fx = ac.createGain(); music = ac.createGain(); low = ac.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 620; fx.connect(master); music.connect(low).connect(master); level();
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // The sea: slow filtered noise.
  const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 210; const g = ac.createGain(); g.gain.value = 0.16; s.connect(f).connect(g).connect(music); s.start();
  const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 0.07; lfo.connect(lg).connect(g.gain); lfo.start(); chord();
}
/** Silences the game's own sound while a film plays. */
let hushed = false; export const hush = (on: boolean) => { hushed = on; level(); };
export function level() { if (!ac) return; fx.gain.setTargetAtTime(hushed ? 0 : vol.fx, ac.currentTime, 0.05); music.gain.setTargetAtTime(hushed ? 0 : bed(), ac.currentTime, talking() ? 0.25 : 0.6); }
/** The music's level: lower while the narrator speaks. */
const bed = () => vol.music * (talking() ? 0.32 : 1);
const CH = [[55, 82.4, 130.8, 196], [49, 73.4, 116.5, 174.6], [43.7, 65.4, 103.8, 155.6], [51.9, 77.8, 123.5, 185]]; let ci = 0, danger = 0;
export const setDanger = (d: number) => { if (!ac) return; danger += (d - danger) * 0.05; low.frequency.setTargetAtTime(520 + danger * 1500, ac.currentTime, 0.4); };
function chord() {
  if (!ac) return; const t = ac.currentTime, n = CH[ci++ % CH.length];
  n.forEach((f, i) => { for (const det of [-4, 5]) { const o = ac!.createOscillator(), g = ac!.createGain(); o.type = i < 2 ? 'sine' : 'triangle'; o.frequency.value = f; o.detune.value = det; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.055 / (1 + i * 0.4), t + 5); g.gain.linearRampToValueAtTime(0, t + 15); o.connect(g).connect(music); o.start(t); o.stop(t + 15.2); } });
  if (Math.random() < 0.7) { const f = n[3] * [2, 3, 2.5][ci % 3]; tone(f, 2.6, 0.035, 'sine', f, 3 + Math.random() * 4, music); }
  setTimeout(chord, 10500);
}
function tone(f: number, len: number, g: number, type: OscillatorType = 'sine', to = f, delay = 0, out?: GainNode) { if (!ac) return; const t = ac.currentTime + delay, o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + Math.min(0.03, len * 0.2)); a.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(a).connect(out ?? fx); o.start(t); o.stop(t + len + 0.05); }
function hiss(len: number, g: number, freq: number, q = 1, to = freq, type: BiquadFilterType = 'bandpass', delay = 0) { if (!ac) return; const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + len); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f).connect(a).connect(fx); s.start(t, Math.random()); s.stop(t + len + 0.05); }
/** The music steps back for a moment. */
/** Round 59: the music drops out altogether for a moment (a near miss), then comes back. */
function drop(s: number) { if (!ac || hushed) return; const t = ac.currentTime; music.gain.setTargetAtTime(0, t, 0.03); music.gain.setTargetAtTime(bed(), t + s, 0.4); }
function duck(s: number) { if (!ac || hushed) return; const t = ac.currentTime; music.gain.setTargetAtTime(bed() * 0.2, t, 0.06); music.gain.setTargetAtTime(bed(), t + s, 0.5); }
export const sfx = {
  /** n: how many mouthfuls came right before this one. The note climbs. */
  eat: (n = 0) => { const f = 300 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21][n] / 12); tone(f, 0.1, 0.1, 'sine', f * 1.5); },
  bite: () => { hiss(0.09, 0.5, 1700, 1.4, 500); tone(130, 0.12, 0.3, 'triangle', 60); },
  /** Round 129 (Collins, Dec 25 2026, playing a hunter in the first sea: the eating noise was "comical, not something being eaten": the climbing sine note above): in the animal seas a mouthful is a short wet tear, falling filtered noise, over a soft low thump. n only shifts it a little, so a run of mouthfuls does not play a tune. The cell stage keeps eat(). */
  chew: (n = 0) => { const k = 1 + ((n * 7) % 5 - 2) * 0.04; hiss(0.11, 0.42, 1100 * k, 1.1, 260, 'lowpass'); hiss(0.07, 0.22, 2400 * k, 2.2, 700, 'bandpass', 0.03); tone(95 * k, 0.13, 0.22, 'sine', 55); },
  clink: () => { tone(1900, 0.09, 0.12, 'square', 1500); hiss(0.05, 0.25, 4200, 4); },
  kill: () => { hiss(0.3, 0.7, 900, 0.8, 160); tone(90, 0.35, 0.4, 'sawtooth', 38); },
  hurt: () => { tone(170, 0.32, 0.4, 'sawtooth', 62); hiss(0.2, 0.5, 500, 0.7, 130); },
  block: () => { tone(620, 0.14, 0.2, 'square', 420); hiss(0.07, 0.3, 3000, 3); },
  dash: () => hiss(0.34, 0.35, 420, 0.8, 1500),
  dodge: () => hiss(0.5, 0.3, 1500, 1.2, 260),
  /* round 59: a near miss: the music drops out for a second under two heartbeats */ near: () => { drop(1.1); for (const q of [0.05, 0.72]) { tone(62, 0.2, 0.75, 'sine', 36, q); tone(54, 0.18, 0.5, 'sine', 32, q + 0.2); } },
  shock: () => { for (let i = 0; i < 5; i++) tone(700 + Math.random() * 1600, 0.1, 0.12, 'sawtooth', 120, i * 0.045); hiss(0.35, 0.45, 3800, 0.6, 700); },
  /** A part nobody in your line ever had. A drop, a swell, and a chord that opens. */
  find: () => { duck(3.2); tone(98, 1.6, 0.5, 'sine', 41); hiss(0.9, 0.4, 260, 0.7, 2600); [261.6, 329.6, 392, 523.3, 659.3, 784, 1046.5].forEach((f, i) => { tone(f, 1.9 - i * 0.12, 0.12, 'triangle', f, 0.12 + i * 0.085); tone(f * 1.004, 2.2, 0.05, 'sine', f, 0.2 + i * 0.085); }); for (let i = 0; i < 9; i++) tone(1568 * 2 ** ([0, 4, 7, 12][i % 4] / 12), 0.5, 0.028, 'sine', 1568, 0.9 + i * 0.11); tone(130.8, 2.6, 0.2, 'sine', 130.8, 0.75); },
  arm: (k: string) => { switch (k) {
    case 'ram': case 'club': tone(120, 0.22, 0.45, 'triangle', 42); hiss(0.12, 0.5, 600, 0.8, 120); break; case 'smash': tone(900, 0.05, 0.3, 'square', 90); tone(80, 0.3, 0.5, 'sine', 34); hiss(0.1, 0.6, 2600, 0.8, 300); break;
    case 'popper': tone(1500, 0.06, 0.25, 'square', 200); hiss(0.2, 0.3, 1200, 2, 3200); break; case 'dart': hiss(0.14, 0.4, 2600, 2, 700); break; case 'boom': tone(64, 0.8, 0.6, 'sine', 30); tone(190, 0.4, 0.25, 'sawtooth', 60); break;
    case 'arc': for (let i = 0; i < 3; i++) tone(900 + Math.random() * 1500, 0.07, 0.1, 'sawtooth', 160, i * 0.035); break; case 'mine': tone(70, 0.5, 0.5, 'sine', 32); hiss(0.4, 0.5, 900, 0.6, 120); break; case 'spray': hiss(0.5, 0.35, 900, 0.8, 320); break;
    case 'quills': hiss(0.16, 0.4, 3600, 1.5, 900); tone(700, 0.08, 0.1, 'square', 300); break; default: hiss(0.1, 0.3, 1500, 1.2, 500); tone(240, 0.08, 0.14, 'triangle', 120); } },
  /** Your call, and the answer: higher and quicker to come the closer you are. */
  ping: (near = 0) => { const f = 196 * (1 + near * 0.5); tone(f, 0.75, 0.15, 'sine', f * 1.5); tone(f * 1.5, 0.6, 0.06, 'sine', f * 2, 0.12); },
  pong: (near = 0) => { const f = 294 * (1 + near * 0.5), v = 0.05 + near * 0.12; tone(f * 1.5, 0.5, v, 'sine', f); tone(f, 0.7, v, 'sine', f * 1.25, 0.16); },
  rush: () => { tone(48, 2.6, 0.55, 'sawtooth', 64); hiss(2.4, 0.6, 130, 0.6, 420, 'lowpass'); [110, 165, 220].forEach((f, i) => tone(f, 1.2, 0.16, 'sawtooth', f * 1.5, i * 0.1)); }, trample: () => { tone(95, 0.16, 0.4, 'triangle', 45); hiss(0.12, 0.45, 420, 0.8, 120); },
  open: () => { duck(3); [196, 247, 294, 392, 494, 587, 784].forEach((f, i) => tone(f, 2, 0.1, 'triangle', f, i * 0.1)); tone(98, 2.6, 0.35, 'sine', 98); },
  part: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.5, 0.13, 'triangle', f, i * 0.09)),
  log: () => { tone(659, 0.4, 0.07, 'sine'); tone(988, 0.6, 0.05, 'sine', 988, 0.12); },
  call: () => { tone(220, 0.9, 0.2, 'sine', 330); tone(330, 1.1, 0.14, 'sine', 495, 0.5); },
  alarm: () => { tone(74, 1.3, 0.36, 'sawtooth', 52); tone(78, 1.3, 0.25, 'sawtooth', 55); },
  /** round 55: you outgrew a pack: a deep swell and a rising chord */ big: () => { tone(48, 1.4, 0.55, 'sine', 150); [262, 330, 392, 523, 659].forEach((f, i) => tone(f, 1.1, 0.11, 'triangle', f * 1.03, 0.12 + i * 0.08)); },
  grow: () => { tone(55, 3.2, 0.5, 'sine', 110); [220, 277, 330, 440, 554].forEach((f, i) => tone(f, 2.4, 0.09, 'triangle', f, 0.4 + i * 0.28)); hiss(2.8, 0.25, 200, 0.6, 1600); },
  die: () => { tone(110, 1.8, 0.45, 'sawtooth', 28); hiss(1.2, 0.4, 500, 0.6, 60); },
  /** The terrors: something coming, its voice, a blow, and the eyes. */
  dread: () => { duck(9); tone(41, 5, 0.6, 'sawtooth', 29); tone(43.5, 5, 0.4, 'sawtooth', 30); hiss(5, 0.7, 70, 0.5, 160, 'lowpass'); tone(622, 3.4, 0.03, 'sine', 587, 1.2); tone(659, 3.4, 0.03, 'sine', 622, 1.2); },
  roar: () => { duck(4); tone(62, 2.4, 0.7, 'sawtooth', 31); tone(93, 2, 0.35, 'sawtooth', 44); hiss(2.2, 0.8, 240, 0.7, 70); }, slam: () => { tone(58, 0.8, 0.9, 'sine', 24); hiss(0.5, 0.9, 700, 0.6, 90); tone(140, 0.25, 0.4, 'square', 50); },
  look: () => { duck(3); tone(880, 2.6, 0.05, 'sine', 830); tone(932, 2.6, 0.05, 'sine', 880); for (let i = 0; i < 5; i++) { tone(52, 0.16, 0.6, 'sine', 38, 0.2 + i * 0.56); tone(48, 0.16, 0.45, 'sine', 34, 0.38 + i * 0.56); } },
  rumble: () => { hiss(4, 0.9, 90, 0.5, 60, 'lowpass'); },
  /** Round 59: an organelle grows on the division screen (lv: its new level): a soft pop and a chime that climbs, higher each level. */
  organ: (lv = 1) => { tone(170, 0.16, 0.32, 'sine', 80); hiss(0.07, 0.22, 2600, 3, 900); const b = [523.3, 659.3, 784][Math.min(2, Math.max(0, lv - 1))]; [1, 1.25, 1.5, 2].forEach((m, i) => tone(b * m, 0.55 - i * 0.06, 0.1, 'triangle', b * m, 0.05 + i * 0.06)); tone(b * 4, 0.7, 0.03, 'sine', b * 4, 0.3); },
  /** Round 59, the moments (DeepView.beat). sym: a low hush, the food bag cracking open at 1.3 s, and the light coming up at 3 s. */
  sym: () => { duck(5.5); tone(55, 4.4, 0.4, 'sine', 82); hiss(1.2, 0.12, 260, 0.7, 700); for (let i = 0; i < 7; i++) tone(1300 + Math.random() * 1700, 0.06, 0.07, 'square', 420, 1.3 + i * 0.035); hiss(0.4, 0.35, 3000, 1, 500, 'bandpass', 1.3);
    tone(98, 2.6, 0.35, 'sine', 98, 3.0); [196, 247, 294, 392, 494, 587, 784, 988].forEach((f, i) => { tone(f, 2.2 - i * 0.1, 0.1, 'triangle', f, 3.0 + i * 0.07); tone(f * 1.003, 2.4, 0.04, 'sine', f, 3.05 + i * 0.07); }); },
  /** cilia: a whoosh, then a shimmer climbing as the wave runs round you, and a bright chord. */
  cilia: () => { duck(4.5); hiss(0.8, 0.3, 300, 0.8, 3200); for (let i = 0; i < 14; i++) tone(880 * 2 ** ([0, 2, 4, 7, 9, 12, 14][i % 7] / 12) * (i >= 7 ? 2 : 1), 0.35, 0.04, 'sine', 880, 0.35 + i * 0.06); [523.3, 659.3, 784, 1046.5].forEach((f, i) => tone(f, 1.8, 0.09, 'triangle', f, 1.25 + i * 0.05)); tone(130.8, 2.2, 0.25, 'sine', 130.8, 1.2); },
  /** colony: a heartbeat, one beat a cell, then the call going out. */
  colony: () => { duck(4); for (let i = 0; i < 4; i++) { tone(72, 0.2, 0.55, 'sine', 40, 0.1 + i * 0.32); tone(64, 0.16, 0.35, 'sine', 36, 0.24 + i * 0.32); } [196, 247, 294, 392, 494, 587].forEach((f, i) => tone(f, 1.8, 0.09, 'triangle', f, 1.85 + i * 0.06)); tone(220, 1.2, 0.18, 'sine', 330, 2.1); tone(330, 1.3, 0.12, 'sine', 495, 2.5); },
  /** sex: two notes drawing together into one, the halves joining in a chord, and a swell as the new cell is born. */
  sex: () => { duck(6.5); tone(311, 2.0, 0.08, 'sine', 392, 0.3); tone(494, 2.0, 0.08, 'sine', 392, 0.3); tone(392, 1.0, 0.1, 'triangle', 392, 2.3); hiss(0.6, 0.3, 500, 0.7, 2400, 'bandpass', 2.6);
    tone(55, 3.2, 0.5, 'sine', 110, 2.8); [261.6, 329.6, 392, 523.3, 659.3, 784, 1046.5].forEach((f, i) => { tone(f, 2.4 - i * 0.12, 0.11, 'triangle', f, 3.0 + i * 0.09); tone(f * 1.004, 2.6, 0.05, 'sine', f, 3.05 + i * 0.09); }); for (let i = 0; i < 9; i++) tone(1568 * 2 ** ([0, 4, 7, 12][i % 4] / 12), 0.5, 0.03, 'sine', 1568, 3.6 + i * 0.11); },
  /** The stakes: a colony cell knocked loose (a tear and a falling note), taken back (a rising three), lost (two notes falling away). */
  loose: () => { hiss(0.25, 0.5, 1400, 1, 300); tone(420, 0.6, 0.22, 'triangle', 180); },
  rejoin: () => [392, 523.3, 659.3, 784].forEach((f, i) => tone(f, 0.4, 0.12, 'triangle', f, i * 0.07)),
  lost: () => { tone(330, 1.1, 0.12, 'sine', 220); tone(262, 1.3, 0.1, 'sine', 165, 0.35); },
  ui: () => tone(520, 0.05, 0.06, 'sine', 620), snap: () => { tone(260, 0.07, 0.14, 'triangle', 420); },
};

// ── The narrator ─────────────────────────────────────────────────────────────
/** One voice at a time: a new line stops the old one, and the music steps back while it speaks. Lines are public/voice/<kind>_<key>.webm
 *  (origin_, sea_, beast_, plan_), made by tools/art/voice.cjs. `narr.asked` lists every line the game asked for, muted or not, so a
 *  headless check (always ?mute) can see which line was asked for without anything being heard. */
export const narr = { asked: [] as string[], playing: '', /** Round 169 (the stand-in: "for one full run ... write out every narrator line in order with its time, and flag lines that cut each other off"): what the narrator did, in order: a line asked for, started, left waiting, dropped (a newer one took its place while it waited), cut (stopped mid-way), ended. at: performance.now() in ms. */ log: [] as { at: number; k: 'start' | 'wait' | 'drop' | 'cut' | 'end' | 'yield'; name: string; text?: string }[] };
const nlog = (k: 'start' | 'wait' | 'drop' | 'cut' | 'end' | 'yield', name: string, text?: string) => { narr.log.push({ at: Math.round(performance.now()), k, name, text }); if (narr.log.length > 4000) narr.log.shift(); };
let readText = '';
let voiceEl: HTMLAudioElement | null = null, next = ''; const said = new Map<string, number>();
export const talking = () => (!!voiceEl && !voiceEl.paused && !voiceEl.ended) || between;
/** In the short breath between two sentences of one reading: he is still talking (Dec 23 2026: nothing cuts in there either). */
let between = false;
/** Speaks a line. `again`: seconds before the same line may be said again, so a sea or a species just told is not told twice running. */
export function say(name: string, again = 180) {
  narr.asked.push(name); const now = performance.now() / 1000;
  if (muted() || vol.voice <= 0 || now - (said.get(name) ?? -1e9) < again) return;
  // Dec 23 2026 (Collins: "once its starts saying something new lines CAN NOT TRIGGER or its in a constant state of saying a few words then
  // something else triggers"): nothing cuts the narrator off. A line asked for while he talks waits for him (only the latest one waits).
  if (talking()) { if (next && next !== name) nlog('drop', next); next = name; nlog('wait', name); return; }
  said.set(name, now); hushVoice(); const el = new Audio(`voice/${name}.webm`); el.volume = Math.min(1, vol.voice); voiceEl = el; narr.playing = name; nlog('start', name);
  const done = () => { if (voiceEl === el) { nlog('end', name); voiceEl = null; narr.playing = ''; level(); if (waitRead?.keep && performance.now() - waitRead.at < KEEP_WAIT) { const w = waitRead; waitRead = null; sayRead(w.names, w.end, w.text, true); return; } const n = next; next = ''; if (n) say(n); else if (waitRead && performance.now() - waitRead.at < (waitRead.keep ? KEEP_WAIT : 6000)) { const w = waitRead; waitRead = null; sayRead(w.names, w.end, w.text, w.keep); } else waitRead = null; } };
  el.onended = el.onerror = done; el.play().then(level, done);
}
/** Dec 23 2026: the words on screen, read by the same narrator (src/read.ts): a sentence a file (voice/read_<hash>.webm), one after the
 *  other. Nothing cuts him off (Dec 23 2026): a new reading waits for the one before, as for a story (an origin, a sea, an animal, a body) is never cut off by one: the newest reading
 *  waits for it, and is dropped if the story ran on for more than six seconds after it was asked. `end` is called when it has all been
 *  said, cut off or dropped (the tablet's questions wait on it). */
let chain = 0, waitRead: { names: string[]; at: number; end?: () => void; text?: string; keep?: boolean } | null = null;
export const story = () => talking() && /^(origin|sea|beast|plan)_/.test(narr.playing);
export function sayRead(names: string[], end?: () => void, text = '', keep = false) {
  if (muted() || vol.voice <= 0 || !names.length) { end?.(); return; }
  /* Dec 23 2026: nothing cuts the narrator off, a reading included: the newest one waits for him to finish */ if (talking()) { /* round 169 ("A colony of 5! Your line is ready ..." waited, and the next line threw it out): a kept line holds its place against a lesser one */ if (waitRead?.keep && !keep && performance.now() - waitRead.at < KEEP_WAIT) { nlog('drop', names[0], text); end?.(); return; } if (waitRead) nlog('drop', waitRead.names[0], waitRead.text); waitRead?.end?.(); waitRead = { names, at: performance.now(), end, text, keep }; nlog('wait', names[0], text); return; }
  hushVoice(); const my = ++chain; let i = 0; readText = text; nlog('start', names[0], text);
  const one = () => {
    if (my !== chain) { end?.(); return; } if (i >= names.length) { end?.(); return; }
    const name = names[i++], el = new Audio(`voice/${name}.webm`); el.volume = Math.min(1, vol.voice); voiceEl = el; narr.playing = name;
    const done = () => { if (voiceEl !== el) { end?.(); return; } voiceEl = null; narr.playing = ''; if (i >= names.length || (!keep && waitRead?.keep)) { if (i < names.length) nlog('yield', names[0], readText); nlog('end', names[0], readText); level(); end?.(); afterRead(); return; } /* round 170 (the campaign replayed: "Your line comes up into the Cambrian" waited behind the cell's long end card and was lost to the film): a story line does not wait for a card to be read to its end: the narrator finishes his sentence, then says it */ between = true; setTimeout(() => { between = false; one(); }, 90); };
    el.onended = el.onerror = done; el.play().then(level, done);
  };
  one();
}
/** A reading has been said to its end: what waited for it goes next (a line asked for more than six seconds ago is dropped: it is old news). */
/** Round 170 (a whole run read as a film: "A colony of 5! Your line is ready" and "Your cell comes up into the Cambrian" waited behind a long card and were thrown out as old news): a story line waits up to this long, and goes before a waiting animal's line. */
export const KEEP_WAIT = 30000;
function afterRead() { if (waitRead?.keep && performance.now() - waitRead.at < KEEP_WAIT) { const w = waitRead; waitRead = null; sayRead(w.names, w.end, w.text, true); return; } const n = next; next = ''; if (n) { say(n); return; } if (waitRead && performance.now() - waitRead.at < 6000) { const w = waitRead; waitRead = null; sayRead(w.names, w.end, w.text); } else if (waitRead) { nlog('drop', waitRead.names[0], waitRead.text); waitRead.end?.(); waitRead = null; } }
/** Stops the narrator now. */
export function hushVoice() { if (voiceEl && !voiceEl.ended && narr.playing) nlog('cut', narr.playing, /^read_/.test(narr.playing) ? readText : undefined); between = false; const el = voiceEl; voiceEl = null; narr.playing = ''; next = ''; chain++; if (el) { const f = el.onended as (() => void) | null; el.onended = el.onerror = null; el.pause(); el.removeAttribute('src'); el.load(); f?.(); } level(); }
/** The settings slider moved. */
export const voiceLevel = () => { if (voiceEl) voiceEl.volume = Math.min(1, vol.voice); if (vol.voice <= 0) hushVoice(); };
