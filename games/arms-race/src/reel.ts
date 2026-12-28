/** Round 174 (the RFab Station stand-in, on round 173: "end each run with a short documentary epilogue ... made from that run's own moments"):
 *  each turning point that is shot as a film (the colony of five, the first sea, every new sea's wide shot, each giant's arrival and fall, and
 *  the line's last moment) keeps one small frame here, with its date and place. When the line ends, by death, extinction or the last sea, the
 *  frames play again in order behind bars, a slow push on each, a line in the lower third, the narrator telling the line's story; then a
 *  closing card says how long the line lasted and what it became, and the end screen comes. A click or a key skips it.
 *  Cheap on memory: at most MAX frames a run, each a 640x360 JPEG (about 40 KB); where the page may not read its canvas back (the game opened
 *  from its file: its pictures taint the canvas), the 640x360 copy itself is kept (0.9 MB each, about 7 MB at most). */
import { readAloud, hushRead, clipsFor } from './read';

export type Take = { /** round 176, for a check: where the line's last frame came from (told: killer and your animal as hunter and hunted; near: that hunter near; last: your animal's last living frame; now: drawn at the take) and how old it was */ via?: string; k: 'colony' | 'first' | 'sea' | 'giant' | 'fall' | 'end'; ma: number; place: string; say: string; /** the JPEG, when the page may read its own canvas back ('' when it may not: a page opened from a file) */ src: string; pic: CanvasImageSource; /** round 175, for a check only (reelOld): the same moment as round 174 kept it, uncropped and uncleaned */ old?: CanvasImageSource };
export const MAX = 8, TW = 1280, TH = 720 /* round 176: was 640x360, soft when pushed in at full screen */, OW = 640, OH = 360 /* round 174's size, for the --old check */;
export const reel: Take[] = [];

/** What the narrator says over each kind of frame: the line's story told in the past, as a documentary closes. Fixed sentences, so every one
 *  has the narrator's own file (tools/art/voice.cjs makes them; tools/art/read-collect.cjs finds them here). Seas and giants take turns. */
export const TOLD = {
  colony: ['Five cells held on, and became one body.'] /* round 175: the lines are as long as they are said (tests/play175): the long ones made shorter, so the whole runs 30 to 45 s */,
  first: ['Its children settled on the sea floor.'],
  firstAlone: ['It began small, on the sea floor.'],
  sea: ['Then the sea changed, and the line went with it.', 'The line went on, into stranger water.', 'Again the sea changed, and the line with it.', 'Most things died in each new sea. Not this line.'],
  giant: ['Then came a giant, the biggest hunter it had ever met.', 'Another giant came up out of the dark.'],
  fall: ['Instead of fleeing, it brought the giant down.', 'And another giant fell.'],
  end: ['This is where the last of them was taken.'],
  endWon: ['And at the end of it all, it swam up into the light.'],
  lost: ['Then the line was gone, pressed into the stone.'],
  won: ['It outlived the Cambrian. Its line is still swimming.'],
} as const;

/** A new run: the frames of the last one go. */
export function reelClear() { reel.length = 0; }

/** Round 175 (the stand-in: "compose every epilogue frame around the subject, so a viewer can tell whose story it is"): what a frame is of,
 *  on the canvas (its pixels): your animal, the giant, or the killer and your animal; `min` is the narrowest the shot may be, of the canvas's
 *  width (a sea's wide shot keeps its sea round you; a giant's fall is close). */
export type Box = { x: number; y: number; w: number; h: number; min: number };
/** The 16:9 part of a W x H canvas a frame keeps: round its subject with room (half again its size), never narrower than `min` of the canvas,
 *  never past its edges; with no subject, the middle (as round 174 kept every frame). */
export function frameOn(W: number, H: number, f?: Box): [number, number, number, number] {
  let cw = Math.min(W, H * 16 / 9); if (f) cw = Math.min(cw, Math.max(f.w * 1.5, f.h * 1.5 * 16 / 9, W * f.min)); const ch = cw * 9 / 16;
  const cx = f ? f.x + f.w / 2 : W / 2, cy = f ? f.y + f.h / 2 : H / 2; return [Math.max(0, Math.min(W - cw, cx - cw / 2)), Math.max(0, Math.min(H - ch, cy - ch / 2)), cw, ch];
}
/** Round 176 (the stand-in: "the killer has to read as the killer ... side by side, with the killer facing your animal"): for the line's last frame.
 *  Your animal and a hunter, side by side (more across than above each other, near enough to share a frame) and apart (their bodies' middle
 *  lines further apart than a fifth of their two lengths), the hunter turned to you. */
export function readsAsHunt(me: { x: number; y: number; len: number; spine: { x: number; y: number }[] }, n: { x: number; y: number; a: number; len: number; spine: { x: number; y: number }[] }) {
  let d = 1e9; for (const p of me.spine) for (const q of n.spine) d = Math.min(d, Math.hypot(p.x - q.x, p.y - q.y));
  /* measured on the bodies as drawn (their spines), not where the sim's head and heading are: a body trails its head */
  const mid = (sp: { x: number; y: number }[]) => sp[Math.floor(sp.length / 2)], a = mid(me.spine), b = mid(n.spine), h0 = n.spine[0], h1 = n.spine[1] ?? b;
  const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y), facing = Math.cos(Math.atan2(h0.y - h1.y, h0.x - h1.x) - Math.atan2(a.y - h0.y, a.x - h0.x));
  return d > 0.2 * (me.len + n.len) && dy < 0.7 * dx && Math.hypot(dx, dy) < 1.6 * (me.len + n.len) && facing > 0.5;
}
/** For a check: which of readsAsHunt's tests fail ('' when none do). */
export function huntWhy(me: Parameters<typeof readsAsHunt>[0], n: Parameters<typeof readsAsHunt>[1]) {
  let d = 1e9; for (const p of me.spine) for (const q of n.spine) d = Math.min(d, Math.hypot(p.x - q.x, p.y - q.y));
  const mid = (sp: { x: number; y: number }[]) => sp[Math.floor(sp.length / 2)], a = mid(me.spine), b = mid(n.spine), h0 = n.spine[0], h1 = n.spine[1] ?? b;
  const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y), facing = Math.cos(Math.atan2(h0.y - h1.y, h0.x - h1.x) - Math.atan2(a.y - h0.y, a.x - h0.x));
  return [d > 0.2 * (me.len + n.len) ? '' : `touching ${d.toFixed(0)}`, dy < 0.7 * dx ? '' : `above ${dy.toFixed(0)}/${dx.toFixed(0)}`, Math.hypot(dx, dy) < 1.6 * (me.len + n.len) ? '' : `far ${Math.hypot(dx, dy).toFixed(0)}`, facing > 0.5 ? '' : `facing ${facing.toFixed(2)}`].filter(Boolean).join(' ');
}
/** Round 179: the killer's head turned to your animal's middle (readsAsHunt's facing test alone, without its distance and level tests). */
export function facesYou(me: { spine: { x: number; y: number }[] }, n: { spine: { x: number; y: number }[] }) {
  const a = me.spine[Math.floor(me.spine.length / 2)], h0 = n.spine[0], h1 = n.spine[1] ?? h0;
  return Math.cos(Math.atan2(h0.y - h1.y, h0.x - h1.x) - Math.atan2(a.y - h0.y, a.x - h0.x)) > 0.5;
}
/** Round 175, for a check only: also keep each moment as round 174 did, to put the two side by side (tools/epilogue.cjs --old). */
export const reelOld = { on: false };
const shrink = (cv: CanvasImageSource & { width: number; height: number }, r: [number, number, number, number]) => { const o = document.createElement('canvas'); o.width = OW; o.height = OH; o.getContext('2d')!.drawImage(cv, r[0], r[1], r[2], r[3], 0, 0, OW, OH); return o; };
/** Keeps a frame of `cv` as it is now, framed on `focus` (round 175; without one, cropped to 16:9 from its middle). `old`: the same moment
 *  before it was drawn clean, kept beside it when reelOld is on. */
export function keep(k: Take['k'], cv: HTMLCanvasElement, ma: number, place: string, focus?: Box, old?: HTMLCanvasElement | null) {
  if (k !== 'colony' && reel.some((t) => t.k === 'end')) return; if ((k === 'colony' || k === 'first' || k === 'end') && reel.some((t) => t.k === k)) return;
  if (!cv.width || !cv.height) return;
  const pool = k === 'first' && !reel.some((t) => t.k === 'colony') ? TOLD.firstAlone : TOLD[k], n = reel.filter((t) => t.k === k).length;
  const o = document.createElement('canvas'); o.width = TW; o.height = TH; let src = '', pic: CanvasImageSource = o;
  try { o.getContext('2d')!.drawImage(cv, ...frameOn(cv.width, cv.height, focus), 0, 0, TW, TH); } catch { return; }
  try { src = o.toDataURL('image/jpeg', 0.8); if (typeof Image !== 'undefined') { const i = new Image(); i.src = src; pic = i; } } catch { src = ''; }
  const t: Take = { k, ma, place, say: pool[Math.min(n, pool.length - 1)], src, pic }; if (reelOld.on) try { t.old = shrink(old ?? cv, frameOn((old ?? cv).width, (old ?? cv).height)); } catch { /* a check's extra */ }
  file(t);
}
/** Round 176, FOR TESTING ONLY (tools/epilogue.cjs --quick): a frame kept in an earlier run, put back in its place, so a reshoot can start in a late sea. */
export function putTake(k: Take['k'], src: string, ma: number, place: string) { const i = new Image(); i.src = src; file({ k, ma, place, say: '', src, pic: i, old: i }); }
function file(t: Take) {
  const k = t.k; if (k === 'colony') reel.unshift(t); else reel.push(t);
  /* at most MAX: the line's last frame always has a place; the giants' arrivals go first (their falls tell more), then the middle seas */
  while (reel.length > (reel.some((q) => q.k === 'end') ? MAX : MAX - 1)) { let i = reel.findIndex((q) => q.k === 'giant'); if (i < 0) i = reel.findIndex((q, j) => q.k === 'sea' && j < reel.length - 2); if (i < 0) i = 1; reel.splice(i, 1); }
  /* told in the order they will be seen: a dropped giant's arrival does not leave the next one "another" (the line's end keeps the words it was given) */
  const seen: Record<string, number> = {}; for (const q of reel) { if (q.k === 'end') continue; const m = seen[q.k] = (seen[q.k] ?? -1) + 1, P = q.k === 'first' && reel[0].k !== 'colony' ? TOLD.firstAlone : TOLD[q.k]; q.say = P[Math.min(m, P.length - 1)]; }
  if (typeof Audio !== 'undefined') for (const l of [...reel.map((q) => q.say), TOLD.lost[0], TOLD.won[0], TOLD.endWon[0]]) void lineSecs(l);
}

export type Card = { name: string; span: string; lasted: string; became: string; fate: string; won: boolean };
/** How far the epilogue has got, for a check that cannot see it: the frame shown (-1 none, reel.length the closing card). */
export const playing = { on: false, i: -1, t: 0, t0: undefined as number | undefined, skipped: false, /** round 175: each frame, its line, how long the narrator's file runs, and how long the frame was held */ log: [] as { i: number; line: string; clip: number; planned: number; held: number }[] };

const PER = 4, LONGEST = 9, CARD = 6.5, FADE = 0.8, GAP = 0.6, SHORTEST = 3;
/** Round 175 (the stand-in: the timing was "worked out, not measured"): how long the narrator takes to say `line`, from his own files (their
 *  lengths, read from the files themselves; sound or none), so each frame is held for its line and a breath after, not a fixed 4 s that cut a
 *  long line short or left dead air after a short one. A line with no file is held PER. */
const secsOf = new Map<string, Promise<number>>();
export function lineSecs(line: string): Promise<number> {
  const had = secsOf.get(line); if (had) return had; const names = clipsFor(line); if (!names.length || typeof Audio === 'undefined') return Promise.resolve(0);
  const p = Promise.all(names.map((n) => new Promise<number>((ok) => { const a = new Audio(); a.preload = 'metadata'; const t = setTimeout(() => ok(0), 2500); a.onloadedmetadata = () => { clearTimeout(t); ok(Number.isFinite(a.duration) ? a.duration : 0); }; a.onerror = () => { clearTimeout(t); ok(0); }; a.src = `voice/${n}.webm`; }))).then((d) => d.reduce((x, y) => x + y, 0)); secsOf.set(line, p); return p; /* read once, as each frame is kept, so the epilogue starts at once */
}
/** How long a frame with a line of `secs` is held: the line and a breath, never under SHORTEST nor over LONGEST; the card longer, to read it. */
export const holdFor = (secs: number, card = false) => card ? Math.max(CARD, secs + 2) : secs > 0 ? Math.min(LONGEST, Math.max(SHORTEST, secs + GAP)) : PER;
/** Plays the epilogue over everything, then calls done (once), also when skipped. With no frames it goes straight on. */
export function playReel(card: Card, done: () => void) {
  if (!reel.length || typeof document === 'undefined') { done(); return; }
  const lines = [...reel.map((t) => t.say), card.won ? TOLD.won[0] : TOLD.lost[0]], secs = lines.map(() => 0); let known = false;
  Promise.all(lines.map((l, j) => lineSecs(l).then((v) => { secs[j] = v; }))).then(() => { known = true; }); playing.log = [];
  const imgs = reel.map((t) => t.pic);
  const k = document.createElement('canvas'); k.id = 'reel'; k.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:9999;background:#000;cursor:pointer;touch-action:none'; document.body.append(k);
  const x = k.getContext('2d')!, touch = matchMedia('(pointer: coarse)').matches; let i = -1, t0 = 0, said = false, saidAt = 0, ended = false, raf = 0; Object.assign(playing, { on: true, i: -1, t: 0, skipped: false, t0: undefined });
  const finish = (skip: boolean) => { if (ended) return; ended = true; playing.on = false; playing.skipped = skip; cancelAnimationFrame(raf); removeEventListener('keydown', key, true); k.remove(); if (skip) hushRead(); done(); };
  const key = (e: KeyboardEvent) => { e.preventDefault(); e.stopImmediatePropagation(); finish(true); };
  /* the tap that skips must not land on the end screen that comes up under it: its click is swallowed */ const eat = (e: Event) => { e.preventDefault(); e.stopImmediatePropagation(); };
  addEventListener('keydown', key, true); k.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); addEventListener('click', eat, true); setTimeout(() => removeEventListener('click', eat, true), 600); finish(true); });
  const logged = (now: number) => { if (i >= 0) playing.log.push({ i, line: lines[i], clip: +secs[i].toFixed(2), planned: +holdFor(secs[i], i >= reel.length).toFixed(2), held: +((now - t0) / 1000).toFixed(2) }); };
  const next = (now: number) => { logged(now); i++; t0 = now; said = false; saidAt = 0; playing.i = i; readAloud(lines[i], () => { said = true; saidAt = performance.now(); }, false, true); };
  const draw = (now: number) => {
    if (ended) return; raf = requestAnimationFrame(draw);
    const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr); if (k.width !== W || k.height !== H) { k.width = W; k.height = H; }
    if (i < 0) { if (!known && now - (playing.t0 ??= now) < 1500) return; next(now); } const t = (now - t0) / 1000; playing.t = t;
    /* held for its line and a breath; with sound, if the narrator is late (still finishing a line before it), until he has said it and a breath, up to 4 s more */
    const plan = holdFor(secs[i], i >= reel.length), heard = said && saidAt > 0 ? (saidAt - t0) / 1000 + GAP : 0, dwell = said ? Math.max(plan, Math.min(plan + 4, heard)) : plan + 4;
    if (t >= dwell) { if (i >= reel.length) { logged(now); finish(false); return; } next(now); }
    const T = (now - t0) / 1000, bar = H * 0.11, u = Math.max(H / 900, W / 1500) /* a phone's short, wide screen: sized by its width too */; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    const shotAt = (j: number, tt: number, a: number) => { const im = imgs[j]; if (im instanceof HTMLImageElement && (!im.complete || !im.naturalWidth)) return; const ph = H - bar * 2, s = Math.max(W / TW, ph / TH) * (1 + 0.09 * Math.min(1, tt / LONGEST)), w = TW * s, h = TH * s, dx = (j % 2 ? -1 : 1) * W * 0.02 * Math.min(1, tt / LONGEST);
      x.save(); x.beginPath(); x.rect(0, bar, W, ph); x.clip(); x.globalAlpha = a; x.drawImage(im, (W - w) / 2 + dx, bar + (ph - h) / 2, w, h); x.restore(); };
    if (i < reel.length) {
      if (i > 0 && T < FADE) shotAt(i - 1, 99, 1); shotAt(i, T, Math.min(1, T / FADE));
      const tk = reel[i], a = Math.min(1, Math.max(0, (T - 0.5) / 0.6)) * Math.min(1, Math.max(0, (dwell - T) / 0.5)); x.globalAlpha = a; x.textAlign = 'center'; x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 14 * u;
      const y = H - bar - 70 * u, ma = `${tk.ma.toLocaleString('en')} Ma`, rest = `  ·  ${tk.place}`; x.font = `600 ${40 * u}px Georgia, serif`; const wm = x.measureText(ma).width, wr = x.measureText(rest).width, x0 = W / 2 - (wm + wr) / 2;
      x.textAlign = 'left'; x.fillStyle = '#e7c977'; x.fillText(ma, x0, y); x.fillStyle = '#f1e8cf'; x.fillText(rest, x0 + wm, y); x.shadowBlur = 0; x.globalAlpha = 1;
    } else {
      if (T < FADE) shotAt(reel.length - 1, 99, 1 - T / FADE);
      const a = Math.min(1, Math.max(0, (T - 0.4) / 0.8)); x.globalAlpha = a; x.textAlign = 'center'; const cy = H / 2;
      x.fillStyle = '#e7c977'; x.font = `600 ${22 * u}px Georgia, serif`; x.fillText(card.span.toUpperCase().split('').join(String.fromCharCode(8202)), W / 2, cy - 110 * u);
      x.fillStyle = '#f1e8cf'; x.font = `${66 * u}px Georgia, serif`; x.fillText(card.name, W / 2, cy - 28 * u);
      x.font = `italic ${30 * u}px Georgia, serif`; x.fillStyle = '#d9cfb4'; x.fillText(card.lasted, W / 2, cy + 34 * u); x.fillText(card.became, W / 2, cy + 78 * u);
      x.font = `600 ${26 * u}px Georgia, serif`; x.fillStyle = card.won ? '#9fe0b0' : '#c9a98a'; x.fillText(card.fate, W / 2, cy + 140 * u); x.globalAlpha = 1;
    }
    x.fillStyle = '#000'; x.fillRect(0, 0, W, bar); x.fillRect(0, H - bar, W, bar);
    x.globalAlpha = 0.45; x.fillStyle = '#cfc6ae'; x.textAlign = 'right'; x.font = `${18 * u}px Georgia, serif`; x.fillText(touch ? 'Tap to skip' : 'Click or press a key to skip', W - 28 * u, H - bar / 2 + 6 * u); x.globalAlpha = 1;
  };
  raf = requestAnimationFrame(draw);
}

/** Round 177 (the stand-in, of r176-take-7-end.jpg: "the killer is a 100 px arrow worm floating off to the lower right that reads as a
 *  passer-by ... when the killer is much smaller than your animal, frame it on the killer's head against your animal's body, the way a nature
 *  film cuts to the bite. If no such frame exists, use a two-shot where the killer is at least a third of your animal's length"). */
export const SMALL_KILLER = 0.5;
export const smallKiller = (me: { len: number }, n: { len: number }) => n.len < me.len * SMALL_KILLER;
/** The bite reads: the killer's head is at your animal's body, turned to it. */
export function readsAsBite(me: { len: number; spine: { x: number; y: number }[] }, n: { len: number; spine: { x: number; y: number }[] }) {
  const h0 = n.spine[0], h1 = n.spine[1] ?? h0; let best = me.spine[0], d = 1e9;
  for (const p of me.spine) { const e = Math.hypot(p.x - h0.x, p.y - h0.y); if (e < d) { d = e; best = p; } }
  /* turned to the middle of your animal's body (to the nearest point of it the way is no way at all once the head is on it) */ const mid = me.spine[Math.floor(me.spine.length / 2)]; void best;
  const facing = Math.cos(Math.atan2(h0.y - h1.y, h0.x - h1.x) - Math.atan2(mid.y - h0.y, mid.x - h0.x));
  return d < me.len * 0.32 + n.len * 0.35 && facing > 0.4;
}

/** Round 177 (the stand-in: "make the live sea feel filmed ... briefly cut to it like a cutaway in a nature film ... with one narrator line in
 *  the same register"): what the narrator says over a cutaway (main.ts), one line a cut, in turn. */
/** Round 180 (the stand-in: "film your own animal's big moments the way you now film other animals' ... replay the last 2-3 s in slow motion
 *  ... plus one narrator line about what your animal just did"): the lines of a replay (main.ts watchReplay). */
export const REPLAY = {
  escape: ['That was close. Badly hurt, it still got away.', 'Bitten and bleeding, but alive. In this sea, that counts as winning.'],
  kill: ['Its first of these. A hunter learns its prey one kill at a time.', 'Something new is on the menu. It will know this taste again.'],
};
export const CUT = {
  chase: ['Not every hunt in this sea is about you.', 'Elsewhere in the same water, another hunt has begun.', 'Something else is being hunted here today.', 'Out in the open water, a hunter has chosen its prey.'],
  giant: ['The giant has found other prey. For now, it is not you.', 'Even a giant must eat. Today, something else will feed it.'],
  /** round 178 (the stand-in: "If the kill lands during the cut, hold on it for a beat. If the prey escapes, the narrator line should say so") */
  kill: ['Caught. Here, a hunt is over in a moment.', 'And it is over. In this sea, something is always eaten.'],
  escape: ['This time, the prey gets away.', 'It escapes. Most hunts in this sea end this way.'],
} as const;
