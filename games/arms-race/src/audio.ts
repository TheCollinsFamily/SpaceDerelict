/** Evolution: Cambrian Explosion: every sound is made in code. Nothing is loaded, and nothing sounds until start(). */
let ac: AudioContext | null = null, master: GainNode, fx: GainNode, music: GainNode, noise: AudioBuffer, low: BiquadFilterNode;
export const vol = { fx: 0.7, music: 0.5 };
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
export function level() { if (!ac) return; fx.gain.setTargetAtTime(hushed ? 0 : vol.fx, ac.currentTime, 0.05); music.gain.setTargetAtTime(hushed ? 0 : vol.music, ac.currentTime, 0.1); }
const CH = [[55, 82.4, 130.8, 196], [49, 73.4, 116.5, 174.6], [43.7, 65.4, 103.8, 155.6], [51.9, 77.8, 123.5, 185]]; let ci = 0, danger = 0;
export const setDanger = (d: number) => { if (!ac) return; danger += (d - danger) * 0.05; low.frequency.setTargetAtTime(520 + danger * 1500, ac.currentTime, 0.4); };
function chord() {
  if (!ac) return; const t = ac.currentTime, n = CH[ci++ % CH.length];
  n.forEach((f, i) => { for (const det of [-4, 5]) { const o = ac!.createOscillator(), g = ac!.createGain(); o.type = i < 2 ? 'sine' : 'triangle'; o.frequency.value = f; o.detune.value = det; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.055 / (1 + i * 0.4), t + 5); g.gain.linearRampToValueAtTime(0, t + 15); o.connect(g).connect(music); o.start(t); o.stop(t + 15.2); } });
  if (Math.random() < 0.7) { const f = n[3] * [2, 3, 2.5][ci % 3]; tone(f, 2.6, 0.035, 'sine', f, 3 + Math.random() * 4, music); }
  setTimeout(chord, 10500);
}
function tone(f: number, len: number, g: number, type: OscillatorType = 'sine', to = f, delay = 0, out?: GainNode) { if (!ac) return; const t = ac.currentTime + delay, o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + Math.min(0.03, len * 0.2)); a.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(a).connect(out ?? fx); o.start(t); o.stop(t + len + 0.05); }
function hiss(len: number, g: number, freq: number, q = 1, to = freq, type: BiquadFilterType = 'bandpass') { if (!ac) return; const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + len); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f).connect(a).connect(fx); s.start(t, Math.random()); s.stop(t + len + 0.05); }
export const sfx = {
  /** n: how many mouthfuls came right before this one. The note climbs. */
  eat: (n = 0) => { const f = 300 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21][n] / 12); tone(f, 0.1, 0.1, 'sine', f * 1.5); },
  bite: () => { hiss(0.09, 0.5, 1700, 1.4, 500); tone(130, 0.12, 0.3, 'triangle', 60); },
  clink: () => { tone(1900, 0.09, 0.12, 'square', 1500); hiss(0.05, 0.25, 4200, 4); },
  kill: () => { hiss(0.3, 0.7, 900, 0.8, 160); tone(90, 0.35, 0.4, 'sawtooth', 38); },
  hurt: () => { tone(170, 0.32, 0.4, 'sawtooth', 62); hiss(0.2, 0.5, 500, 0.7, 130); },
  block: () => { tone(620, 0.14, 0.2, 'square', 420); hiss(0.07, 0.3, 3000, 3); },
  dash: () => hiss(0.34, 0.35, 420, 0.8, 1500),
  dodge: () => hiss(0.5, 0.3, 1500, 1.2, 260),
  shock: () => { for (let i = 0; i < 5; i++) tone(700 + Math.random() * 1600, 0.1, 0.12, 'sawtooth', 120, i * 0.045); hiss(0.35, 0.45, 3800, 0.6, 700); },
  part: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.5, 0.13, 'triangle', f, i * 0.09)),
  log: () => { tone(659, 0.4, 0.07, 'sine'); tone(988, 0.6, 0.05, 'sine', 988, 0.12); },
  call: () => { tone(220, 0.9, 0.2, 'sine', 330); tone(330, 1.1, 0.14, 'sine', 495, 0.5); },
  alarm: () => { tone(74, 1.3, 0.36, 'sawtooth', 52); tone(78, 1.3, 0.25, 'sawtooth', 55); },
  grow: () => { tone(55, 3.2, 0.5, 'sine', 110); [220, 277, 330, 440, 554].forEach((f, i) => tone(f, 2.4, 0.09, 'triangle', f, 0.4 + i * 0.28)); hiss(2.8, 0.25, 200, 0.6, 1600); },
  die: () => { tone(110, 1.8, 0.45, 'sawtooth', 28); hiss(1.2, 0.4, 500, 0.6, 60); },
  rumble: () => { hiss(4, 0.9, 90, 0.5, 60, 'lowpass'); },
  ui: () => tone(520, 0.05, 0.06, 'sine', 620), snap: () => { tone(260, 0.07, 0.14, 'triangle', 420); },
};
