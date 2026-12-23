/**
 * The cell stage on the children's Mudpuppy tablets (Collins, Dec 22 2026: "If kids haven't played this build yet, get it onto the
 * tablets"). Opened as `index.html?kids` inside the tablet's web tile (mudpuppy-tablet `kiosk/CellStage.kt`), the page is ONLY the cell
 * stage: no intro film, no title, no menus, no way into the rest of the game. A finger held on the screen swims the cell toward it,
 * lifting it stops, a tap dashes (the mouse controls of `deepInput` in main.ts, unchanged). At the end of the stage it starts a new
 * cell stage. Nothing here changes the game for anyone who opens it without `?kids`.
 *
 * What a child did is written to the tablet's log as `[cell] ...` console lines (the web tile copies them into the log, mudpuppy-tablet
 * `ui/WebTileScreen.kt`), with the same numbers the pilot bot reports (tests/kidcell.ts): bites taken, hunters killed and when, deaths,
 * in the first three minutes and at the end of each stage. A minute in which the child really steered (a finger down 8 s or more, or 4
 * taps) is reported to the tablet as `MudpuppyTablet.playedMinute('cell')`; an open page with nobody touching it reports nothing.
 *
 * Questions (Collins, Dec 22 2026: "The Cell earns Mudpuppy coins, the same way the other Learning Lab games do"): one at each division
 * card, on what that go taught, or from Mudpuppy School; a right one pays a coin through the tablet. All of it is src/kidsask.ts.
 *
 * Imported first by main.ts, so all of this runs before the game's own start-up reads its settings and plays its intro.
 */
import { Deep } from './deep';
import * as au from './audio';
import * as ask from './kidsask';

export const KIDS = typeof location !== 'undefined' && /[?&]kids(=|&|$)/.test(location.search);
/** Round 47 (Collins: "two buttons either strait to cmabrien or strait to cell stages they struggle with the full campaign concept"):
 *  ?kids&sea is the tablet's other tile: the Cambrian alone. It opens on the creature picker, never goes to the deep past, and every way
 *  back to the title comes back to the picker. ?kids alone stays the cell stage alone. */
export const SEA = KIDS && /[?&]sea(=|&|$)/.test(location.search);
/** The cell stage alone (?kids without sea). */
export const CELL = KIDS && !SEA;

interface Tablet { playedMinute?(game: string): void; gore?(): boolean; kidName?(): string; kidAge?(): number }
const tablet = (): Tablet | undefined => (window as unknown as { MudpuppyTablet?: Tablet }).MudpuppyTablet;
const say = (line: string) => console.log('[cell] ' + line);
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** One go at the cell stage, counted the way tests/kidcell.ts counts its bot. */
interface Go { n: number; t: number; bites: number; kills: number; firstKill: number; deaths: number; divs: number; met: boolean; told3: boolean }
let go: Go | null = null, gos = 0;
/** Round 44 (Collins: "give the 4-year-olds a quieter first minute"): a child under six gets a first minute in which no big hunter comes
 *  for him (Deep.calm). The age comes from the tablet bridge (kidAge); unknown: quiet too, it costs
 *  an older child only a calm start. */
const age = (): number => { try { const t = tablet(); const a = t?.kidAge?.(); if (typeof a === 'number' && a > 0) return a; } catch { /* no bridge */ } return 0; };
let QUIET = 60;
const fresh = (): Go => ({ n: ++gos, t: 0, bites: 0, kills: 0, firstKill: -1, deaths: 0, divs: 0, met: false, told3: false });
const sum = (g: Go) => `${g.bites} bites taken, ${g.kills} hunters killed${g.firstKill >= 0 ? ` (first at ${Math.round(g.firstKill)} s)` : ''}, ${g.deaths} deaths, ${g.divs} divisions, met a big hunter: ${g.met ? 'yes' : 'no'}`;

if (KIDS) setUp();

function setUp() {
  // No intro film: the tablet opens straight into the cell.
  try { localStorage.setItem('arms-race.intro', '1'); } catch { /* storage off: the film can be skipped with a tap */ }
  // The tablet's GORE switch, through the web tile's bridge. The cell stage's own spill is food, not blood; this only keeps the game's
  // blood setting in step with the tablet, should anything from the sea ever be drawn here.
  try { const g = tablet()?.gore?.(); if (g !== undefined) { const s = JSON.parse(localStorage.getItem('arms-race.set') ?? '{}'); s.gore = !!g; localStorage.setItem('arms-race.set', JSON.stringify(s)); } } catch { /* no bridge: the game's default */ }
  // A tablet draws the canvas at one pixel a CSS pixel: about half the pixels of its native density, for a steady frame rate on a Tab A7 Lite.
  try { Object.defineProperty(window, 'devicePixelRatio', { get: () => 1, configurable: true }); } catch { /* read-only here: native density */ }
  document.documentElement.classList.add('kids'); if (SEA) document.documentElement.classList.add('sea');
  const css = document.createElement('style');
  css.textContent = `.kids, .kids body, .kids canvas { touch-action: none; overscroll-behavior: none; -webkit-user-select: none; user-select: none; }
    .kids:not(.sea) #title, .kids:not(.sea) #start, .kids:not(.sea) #hint, .kids:not(.sea) #hud, .kids:not(.sea) #pause, .kids #film span { display: none !important; }
    .kids.sea #title, .kids.sea #s-deep, .kids.sea #s-back, .kids.sea #p-quit, .kids.sea #t-quit { display: none !important; }
    .kids.sea button { min-height: 48px; touch-action: manipulation; }
    .kids.sea #s-lines, .kids.sea #start .seg, .kids.sea #s-step, .kids.sea #s-diff, .kids.sea #s-hard-line { display: none !important; }
    .kids.sea #start { overflow-y: auto; } .kids.sea #s-go { position: fixed; bottom: 14px; left: 50%; transform: translateX(-50%); font-size: 1.4em; padding: .45em 2em; z-index: 3; box-shadow: 0 4px 18px rgba(0,0,0,.6); }
    .kids #deep-ui { font-size: 17px; } .kids #deep-ui button { min-height: 52px; touch-action: manipulation; }
    .kids #deep-ui .fit canvas#fit-cv { max-height: 34vh; width: auto; }
    /* round 59: the stage's end card on the tablet has no printed words: the run's brag as pictures (read aloud), and one round button, again */
    .kids #deep-ui.kidsend { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4vh; }
    .kids #deep-ui.kidsend > :not(.brag):not(nav):not(style) { display: none !important; }
    .kids #deep-ui.kidsend .brag { gap: 3vw; } .kids #deep-ui.kidsend .brag div { padding: 2vh 2vw; }
    .kids #deep-ui.kidsend .brag canvas { width: min(26vh, 22vw) !important; height: min(26vh, 22vw) !important; }
    .kids #deep-ui.kidsend #kids-again { width: 120px !important; height: 120px !important; min-width: 0 !important; flex: none !important; border-radius: 50% !important; font-size: 64px; line-height: 1; padding: 0 !important; }`;
  document.head.appendChild(css);

  { const a = age(); QUIET = a >= 6 ? 0 : 60; let nm = ''; try { nm = tablet()?.kidName?.() ?? ''; } catch { /* no bridge */ } ask.setUp(a, nm); }
  countSteps();
  touch();
  minutes();
  startWhenReady();
  endings();
}

/** Watches every step of the live cell stage (the Deep that main.ts shows), without changing what a step does. */
function countSteps() {
  const step = Deep.prototype.step;
  Deep.prototype.step = function (this: Deep, dt, inp) {
    const before = this.evs.length, was = this.deaths, live = (window as unknown as { armsrace?: { deep: Deep | null } }).armsrace?.deep === this;
    step.call(this, dt, inp);
    if (live && go && this.stage === 1 && go.t === 0 && QUIET > 0) this.calm = Math.max(this.calm, this.time + QUIET);
    /* round 59: on the tablet a colony cell knocked loose swims back to you herself, with longer to reach her (deep.ts LOOSE) */ if (live) this.gentle = true;
    if (!live || !go || this.stage !== 1) return;
    go.t += dt;
    for (let i = before; i < this.evs.length; i++) {
      const e = this.evs[i];
      ask.heard(e);
      if (e.k === 'hurt') go.bites++;
      else if (e.k === 'kill') { go.kills++; if (go.firstKill < 0) { go.firstKill = go.t; say(`killed a hunter at ${Math.round(go.t)} s`); } }
      else if (e.k === 'divide' && e.n > 0) { go.divs = e.n; say(`divided ${e.n} of ${this.divs} at ${mmss(go.t)}`); }
      else if (e.k === 'loom' && !go.met) { go.met = true; say(`a big hunter came at ${Math.round(go.t)} s`); }
      else if (e.k === 'burst') say(`burst at ${mmss(go.t)}`);
    }
    if (this.deaths > was) go.deaths += this.deaths - was;
    if (!go.told3 && go.t >= 180) { go.told3 = true; say(`first 3 min of go ${go.n}: ${sum(go)}`); }
  };
}

/** A finger held swims the cell toward it; lifted, the cell stops (a mouse would keep pulling). */
let down = 0, downSince = 0, taps = 0, heldMs = 0;
function touch() {
  const cv = () => document.getElementById('sea');
  addEventListener('pointerdown', (e) => { au.start(); /* the sound wakes at the first touch (a page may not start it by itself) */ if (e.pointerType === 'mouse') return; down++; downSince = performance.now(); taps++; }, true);
  const up = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') return; down = Math.max(0, down - 1); if (downSince) heldMs += performance.now() - downSince; downSince = down ? performance.now() : 0;
    if (down) return; const c = cv(); if (!c) return;
    // The game steers toward the last place it was pointed at; the middle of the screen is where the cell is, which is "stay".
    c.dispatchEvent(new PointerEvent('pointermove', { clientX: innerWidth / 2, clientY: innerHeight / 2, pointerType: 'touch', bubbles: true }));
  };
  addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
}

/** Real play, a minute at a time: the tablet is told only of a minute the child steered in. */
function minutes() {
  let n = 0;
  setInterval(() => {
    if (downSince) { heldMs += performance.now() - downSince; downSince = performance.now(); }
    const played = heldMs >= 8000 || taps >= 4, line = `minute: finger down ${Math.round(heldMs / 1000)} s, ${taps} taps`;
    heldMs = 0; taps = 0;
    if (!played) return;
    n++; say(`played minute ${n} (${line})${go ? `, go ${go.n} at ${mmss(go.t)}: ${sum(go)}` : ''}`);
    try { tablet()?.playedMinute?.('cell'); } catch { /* not on a tablet */ }
  }, 60_000);
}

/** Into the cell as soon as the game's pictures are in. */
function startWhenReady() {
  const t = setInterval(() => {
    const b = document.getElementById(SEA ? 't-new' : 't-cell');
    if (!document.body?.classList.contains('ready') || !b) return;
    clearInterval(t); newGo(b);
  }, 100);
}
function newGo(b: HTMLElement) {
  const ui = document.getElementById('deep-ui'); if (ui) { ui.hidden = true; ui.innerHTML = ''; ui.classList.remove('kidsend'); }
  go = fresh(); ask.newGo(go.n); say(`opened${SEA ? ' the Cambrian' : ''}, go ${go.n}${tablet()?.kidName ? ` (${tablet()!.kidName!()})` : ''}, screen ${innerWidth}x${innerHeight}`);
  b.click();
}

/** The cards that lead out of the cell stage (on to the Cambrian, back to the title) become one button: again. */
function endings() {
  const look = () => {
    const ui = document.getElementById('deep-ui'); if (!ui || ui.hidden) return;
    ui.querySelectorAll('#dg-home').forEach((x) => x.remove());
    const on = ui.querySelector<HTMLButtonElement>('#dg-on');
    if (on && /Cambrian/.test(on.textContent ?? '') && !on.dataset.kids) {
      if (go) say(`done in ${mmss(go.t)}: ${sum(go)}`);
      // The stage's end card talks of the animals and DNA to come: it is the end here, and a new cell begins.
      ui.querySelectorAll('.hand, .lead:last-of-type').forEach((x) => { if (/DNA|first animal/.test(x.textContent ?? '')) x.remove(); });
      // Collins (Dec 22 2026): the heading for the children is "Two cells join: a new way to make babies", not the game's own.
      ui.querySelectorAll('h2').forEach((h) => { if (/first sex|Two become one/.test(h.textContent ?? '')) h.textContent = 'Two cells join: a new way to make babies'; });
      const again = on.cloneNode(false) as HTMLButtonElement; again.dataset.kids = '1'; again.id = 'kids-again'; again.className = 'main'; again.textContent = '⟳'; again.setAttribute('aria-label', 'Again! A new cell'); ui.classList.add('kidsend'); ui.scrollTop = 0;
      again.onclick = () => { const b = document.getElementById('t-cell'); if (b) newGo(b); };
      on.replaceWith(again);
    }
  };
  new MutationObserver(look).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });
}
