/**
 * THE SETTINGS SCREEN — reachable from the main menu (SETTINGS), the ship (⚙ Settings in the room
 * bar) and a deployment (Esc with nothing in hand, or the ⚙ button by the view controls; the run
 * is paused while it is open). The model is src/meta/settings.ts; it is kept by src/meta/storage.ts.
 *
 *   SOUND          master / music / effects / voice (src/audio/engine.ts reads them as they move;
 *                  voice also levels YOKE's lines and the boss's message); YOKE's voice on/off;
 *                  mute when the window is not in front
 *   THE SCREEN     HUD style (src/hud/themes.ts), text size, reduce motion, reduce flashes, content
 *                  (SFW: films blurred where they show nudity, every AI mind kept clean; UNRESTRICTED: neither),
 *                  caste colours (the colour-blind-safe set)
 *   THE BOARD      turn keys, edge scroll, zoom speed, the speed a deployment starts at
 *   YOKE           her live mind on/off, his own RFab key, and her account and model: a SLOT, filled by
 *                  src/ui/yokeAccount.ts (`registerSettingsSection('yoke-account', …)`). All of it is here and only
 *                  here (Collins, Oct 26 2026: "all that stuff should be in settings not cluttering the ui")
 *   THE GAME       replay the opening film, play landing films (always / first time per tile set /
 *                  never: src/ui/landing.ts), forget everything (twice, to be sure)
 */
import './settings.css';
import { CALM, CASTE_TINTS, TEXT_SIZES, type Channel, type Settings } from '../meta/settings';
import { DEFAULT_KEYS, KEY_SECTIONS, keyLabel, rebind, type KeyAction } from '../meta/keys';
import { refreshKbds } from './keyText';
import { DEFAULT_YOKE, forgetEverything, loadSettings, loadYoke, saveSettings, saveYoke } from '../meta/storage';
import { CASTE_COLORS } from '../render/render';
import { HUD_THEMES, applyHud, currentHud } from '../hud/themes';
import { loadIntroArt, playIntro, type IntroHandle } from './intro';

export type SettingsPlace = 'menu' | 'ship' | 'run';

export interface SettingsOpen {
  where: SettingsPlace;
  /** Called when the screen closes (the caller re-reads what it shows: her voice, the speed). */
  onClose?: () => void;
  /**
   * 'yoke-link': open on her account with the link code asked for (the money pop-up's LINK AN RFAB ACCOUNT).
   * 'yoke-mind': open on her account with the model list open (CHANGE IN SETTINGS under the intercom and the Letters).
   */
  focus?: 'yoke-link' | 'yoke-mind';
  /** A deployment's SAVE AND EXIT: the caller keeps the run and leaves for the main menu or the desktop. */
  onSaveExit?: (to: 'menu' | 'desktop') => void;
  /** The opening film started from here (a deployment waits for it before it goes on). */
  onIntro?: (h: IntroHandle) => void;
}

/** Sections other sessions fill (YOKE's account and model): id → a function that draws into its box. */
const sections = new Map<string, (box: HTMLElement, focus?: string) => void>();
/** The YOKE connect session registers its section here; until it does, the slot says what will be there. */
export function registerSettingsSection(id: 'yoke-account' | string, draw: (box: HTMLElement, focus?: string) => void): void {
  sections.set(id, draw);
}

let root: HTMLElement | null = null;
let current: SettingsOpen | null = null;
let confirmReset = false;
let listening: KeyAction | null = null;
/** Why the last key pressed for a binding was not taken (shown under the keys until the next change). */
let keyNote = '';
/**
 * The page of the screen shown: one at a time (a playtester, Dec 5 2026: "the options menu is a bit busy, most games
 * split it into different tabs"). It opens on SOUND, or on YOKE when it is opened for her account.
 */
type SettingsTab = 'sound' | 'screen' | 'board' | 'yoke' | 'keys';
const TABS: Array<[SettingsTab, string]> = [['sound', 'SOUND'], ['screen', 'THE SCREEN'], ['board', 'THE BOARD'], ['yoke', 'YOKE & THE GAME'], ['keys', 'KEYS']];
let tab: SettingsTab = 'sound';

export const settingsOpen = (): boolean => !!current;

/** Put the saved settings into force: text size, motion, flashes, caste colours. Run at start and on every change. */
export function applySettings(s: Settings = loadSettings()): void {
  const html = document.documentElement;
  html.style.setProperty('--ui-scale', String(s.textScale));
  html.classList.toggle('text-large', s.textScale > 1); // the top bar takes its compact layout (src/hud/themes/ship.css)
  html.classList.toggle('reduce-motion', s.reduceMotion);
  html.classList.toggle('reduce-flashes', s.reduceFlashes);
  const t = CASTE_TINTS[s.casteTints];
  const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
  html.style.setProperty('--war', hex(t.war));
  html.style.setProperty('--science', hex(t.science));
  html.style.setProperty('--royal', hex(t.royal));
  html.dataset.casteTints = s.casteTints;
  CALM.flashes = s.reduceFlashes;
  CALM.motion = s.reduceMotion;
  // The board reads its caste colours from this object every frame.
  Object.assign(CASTE_COLORS as unknown as Record<string, number>, t);
  // The view's turn buttons name the keys that turn it (they said Q and E after the keys were changed: bug hunt, Nov 22 2026).
  const L = keyLabel(s.keys.turnLeft), R = keyLabel(s.keys.turnRight);
  const left = document.getElementById('view-turn-left'), right = document.getElementById('view-turn-right');
  if (left) { left.textContent = `⟲ ${L}`; left.title = `Turn the view a quarter turn (${L})`; }
  if (right) { right.textContent = `${R} ⟳`; right.title = `Turn the view a quarter turn the other way (${R})`; }
  // Every other key named on screen (src/ui/keyText.ts).
  refreshKbds();
}

export function openSettings(o: SettingsOpen): void {
  current = o;
  confirmReset = false;
  listening = null;
  tab = o.focus ? 'yoke' : 'sound';
  if (!root) {
    root = document.createElement('div');
    root.id = 'settings';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Settings');
    document.body.appendChild(root);
    root.addEventListener('click', onClick);
    root.addEventListener('input', onInput);
    window.addEventListener('keydown', onKey, true);
  }
  root.classList.remove('hidden');
  render();
}

export function closeSettings(): void {
  if (!root || !current) return;
  const o = current;
  current = null;
  root.classList.add('hidden');
  o.onClose?.();
}

const PLACE: Record<SettingsPlace, string> = { menu: 'MAIN CONSOLE', ship: 'SHIPBOARD', run: 'DEPLOYMENT PAUSED' };
const pct = (v: number) => `${Math.round(v * 100)}%`;

function render(): void {
  if (!root || !current) return;
  const s = loadSettings();
  const y = loadYoke();
  const hud = document.documentElement.dataset.hud ?? currentHud();
  const slider = (ch: Channel, label: string, note: string) => `<label class="st-row"><span>${label}<small>${note}</small></span>
    <input type="range" min="0" max="100" step="5" value="${Math.round(s.volume[ch] * 100)}" data-vol="${ch}" aria-label="${label}"><b>${pct(s.volume[ch])}</b></label>`;
  const toggle = (id: string, on: boolean, label: string, note = '') => `<div class="st-row"><span>${label}${note ? `<small>${note}</small>` : ''}</span>
    <button class="st-toggle${on ? ' on' : ''}" data-toggle="${id}" aria-pressed="${on}">${on ? 'ON' : 'OFF'}</button></div>`;
  const choice = (id: string, opts: Array<[string, string]>, cur: string) =>
    `<div class="st-choice">${opts.map(([v, l]) => `<button class="${v === cur ? 'on' : ''}" data-choice="${id}" data-value="${v}">${l}</button>`).join('')}</div>`;
  const tint = CASTE_TINTS[s.casteTints];
  const sw = (n: number, l: string) => `<span class="st-swatch" style="background:#${n.toString(16).padStart(6, '0')}">${l}</span>`;
  const yokeSlot = sections.has('yoke-account') ? '<div class="st-slot" data-slot="yoke-account"></div>'
    : '';
  // Her live mind: off is the scripted YOKE (her written lines, free, nothing asked of rfab.ai).
  const live = y.mode !== 'scripted';
  const mind = `${toggle('yoke-mind', live, 'YOKE\'s live mind', live ? 'on: she answers what you say (free up to $3, then your RFab account)' : 'off: her written lines only; free, nothing sent to rfab.ai')}
        ${live ? `<div class="st-row col"><span>Your own RFab key<small>optional: rfab.ai → Settings → API keys. Kept on this PC only.</small></span>
          <span class="st-keyrow"><input id="st-yoke-key" type="password" placeholder="${y.key ? 'Key saved — paste to replace' : 'RFab API key'}" autocomplete="off"><button class="st-btn" data-act="yoke-key">SAVE</button>${y.key ? '<button class="st-btn" data-act="yoke-forget">FORGET</button>' : ''}</span></div>` : ''}`;
  const pages: Record<Exclude<SettingsTab, 'keys'>, string> = {
    sound: `<h3>SOUND</h3>
        ${slider('master', 'Master', 'everything')}
        ${slider('voice', 'Voices', 'YOKE, the boss\'s message')}
        ${slider('music', 'Music', 'the ship, the siege, the organ stage, the fanfares')}
        ${slider('sfx', 'Effects', 'the body, the hive, the console')}
        ${toggle('yoke-voice', !y.muted, 'YOKE\'s voice', 'off: her words are read, not heard')}
        ${toggle('yoke-talk', s.yokeTalk, 'YOKE\'s talk', 'off: she stays quiet when you come aboard, except for the story')}
        ${toggle('unfocused', s.muteUnfocused, 'Mute when away', 'silent while another window is in front')}
        ${toggle('subtitles', s.subtitles, 'Subtitles on films', 'the words set in type over a film as they are said')}
        ${toggle('captions', s.captions, 'Closed captions', 'the sounds of a film named in type too, as [A siren wails]; shows the words as well')}`,
    screen: `<h3>THE SCREEN</h3>
        <div class="st-row col"><span>HUD style<small>how a deployment's screen is drawn</small></span>
          ${choice('hud', HUD_THEMES.map((t) => [t.id, t.name] as [string, string]), hud)}</div>
        <div class="st-row col"><span>Text size</span>${choice('text', TEXT_SIZES.map((t) => [String(t.scale), t.name] as [string, string]), String(s.textScale))}</div>
        ${toggle('motion', s.reduceMotion, 'Reduce motion', 'panels and banners do not slide or pulse')}
        ${toggle('flashes', s.reduceFlashes, 'Reduce flashes', 'no bright flash when something is hit')}
        <div class="st-row col"><span>Content<small>${s.content === 'unrestricted' ? 'YOKE and the letters hold nothing back, and nothing in a film is blurred' : 'YOKE and the letters keep it clean, and anything explicit in a film is blurred'}</small></span>
          ${choice('content', [['sfw', 'SFW'], ['unrestricted', 'UNRESTRICTED (NSFW)']], s.content)}</div>
        <div class="st-row col"><span>Caste colours<small>war · science · royal</small></span>
          ${choice('tints', [['standard', 'THE GAME\'S'], ['safe', 'COLOUR-BLIND SAFE']], s.casteTints)}
          <div class="st-swatches">${sw(tint.war, 'WAR')}${sw(tint.science, 'SCIENCE')}${sw(tint.royal, 'ROYAL')}</div></div>`,
    board: `<h3>THE BOARD</h3>
        ${toggle('edge', s.edgeScroll, 'Edge scroll', 'the pointer at the window\'s edge slides the board')}
        <label class="st-row"><span>Zoom speed<small>the wheel, per notch</small></span>
          <input type="range" min="105" max="135" step="5" value="${Math.round(s.zoomStep * 100)}" data-range="zoom" aria-label="Zoom speed"><b>${Math.round((s.zoomStep - 1) * 100)}%</b></label>
        <div class="st-row col"><span>A deployment starts at<small>the ❚❚ 1× 3× 8× buttons and their keys still change it in play</small></span>
          ${choice('speed', [['1', '1×'], ['3', '3×'], ['8', '8×']], String(s.speed))}</div>`,
    yoke: `<h3>YOKE — ACCOUNT &amp; MIND</h3>${mind}${live ? yokeSlot : ''}
        <h3>THE GAME</h3>
        <div class="st-row"><span>The opening film</span><button class="st-btn" data-act="intro">REPLAY THE OPENING</button></div>
        <div class="st-row col"><span>Play landing films<small>the asset falling on the city, before a deployment</small></span>
          ${choice('landing', [['always', 'ALWAYS'], ['first', 'FIRST TIME PER TILE SET'], ['never', 'NEVER']], s.landingFilms)}</div>
        <div class="st-row"><span>Reset progress<small>the campaign, the skirmish genes, every setting: the next start is a first launch</small></span>
          <button class="st-btn danger" data-act="reset">${confirmReset ? 'AGAIN TO CONFIRM — EVERYTHING IS LOST' : 'FORGET EVERYTHING'}</button></div>`,
  };
  const keymap = `    <div class="st-keymap"><h3>KEYS <small>click a key, then press the new one · a key another command has swaps with it · Esc stays the way back</small></h3>
      <div class="st-kcols">${KEY_SECTIONS.map((sec) => `<div class="st-ksec"><h4>${sec.title}</h4>${sec.note ? `<p class="st-knote">${sec.note}</p>` : ''}${sec.rows.map((r) => `
        <div class="st-row st-krow"><span>${r.label}</span><button class="st-key${listening === r.id ? ' listen' : ''}${s.keys[r.id] ? '' : ' unset'}" data-key="${r.id}">${listening === r.id ? 'PRESS…' : keyLabel(s.keys[r.id])}</button></div>`).join('')}</div>`).join('')}</div>
      <div class="st-row"><span class="st-kwarn">${keyNote}</span><button class="st-btn" data-act="keys-default">DEFAULT KEYS</button></div>
    </div>`;
  root.innerHTML = `<div class="st-card">
    <div class="st-head"><div><div class="st-kicker">ORBITAL TENDER "MERCIFUL YOKE" — ${PLACE[current.where]}</div><div class="st-title">SETTINGS</div></div>
      <button class="st-close" data-act="close" title="Close (Esc)">✕</button></div>
    ${current.where === 'run' && current.onSaveExit ? `<div class="st-exit">
      <button class="st-btn" data-act="resume">RESUME</button>
      <button class="st-btn" data-act="exit-menu">SAVE AND EXIT TO MAIN MENU</button>
      ${'broodfallDesktop' in window ? '<button class="st-btn" data-act="exit-desktop">SAVE AND QUIT TO DESKTOP</button>' : ''}
      <small>Your deployment is kept as it stands: RESUME DEPLOYMENT on the main menu goes back into it.</small></div>` : ''}
    <div class="st-tabs" role="tablist">${TABS.map(([id, name]) => `<button class="st-tab${id === tab ? ' on' : ''}" role="tab" aria-selected="${id === tab}" data-tab="${id}">${name}</button>`).join('')}</div>
    ${tab === 'keys' ? keymap : `<div class="st-cols st-one"><section>${pages[tab]}</section></div>`}
    <div class="st-foot">Esc closes${current.where === 'run' ? ' and the deployment goes on' : ''}.</div></div>`;
  const slot = root.querySelector<HTMLElement>('.st-slot[data-slot="yoke-account"]:not(.empty)');
  if (slot) sections.get('yoke-account')!(slot, current.focus);
  current.focus = undefined;
}

function change(next: Settings): void {
  saveSettings(next);
  applySettings(loadSettings());
  render();
}

function onInput(ev: Event): void {
  const t = ev.target as HTMLInputElement;
  const s = structuredClone(loadSettings());
  if (t.dataset.vol) {
    s.volume[t.dataset.vol as Channel] = Number(t.value) / 100;
    saveSettings(s);
    const b = t.parentElement?.querySelector('b');
    if (b) b.textContent = pct(s.volume[t.dataset.vol as Channel]);
    return;
  }
  if (t.dataset.range === 'zoom') {
    s.zoomStep = Number(t.value) / 100;
    saveSettings(s);
    const b = t.parentElement?.querySelector('b');
    if (b) b.textContent = `${Math.round((s.zoomStep - 1) * 100)}%`;
  }
}

function onClick(ev: MouseEvent): void {
  const el = (ev.target as HTMLElement).closest<HTMLElement>('button');
  if (!el || !root) { if (ev.target === root) closeSettings(); return; }
  const d = el.dataset;
  const s = structuredClone(loadSettings());
  if (d.act !== 'reset') confirmReset = false;
  if (d.tab) { tab = d.tab as SettingsTab; listening = null; keyNote = ''; render(); return; }
  if (d.act === 'close' || d.act === 'resume') { closeSettings(); return; }
  if (d.act === 'exit-menu' || d.act === 'exit-desktop') {
    const go = current?.onSaveExit;
    current = null; // left, not closed: the run's own onClose is not wanted
    go?.(d.act === 'exit-menu' ? 'menu' : 'desktop');
    return;
  }
  if (d.act === 'yoke-key') {
    const key = root.querySelector<HTMLInputElement>('#st-yoke-key')?.value.trim() ?? '';
    if (key) { saveYoke({ ...loadYoke(), key, mode: 'kimi' }); render(); }
    return;
  }
  if (d.act === 'yoke-forget') { saveYoke({ ...loadYoke(), key: '', mode: DEFAULT_YOKE.mode }); render(); return; }
  if (d.act === 'intro') {
    const o = current;
    closeSettings();
    void loadIntroArt().then((art) => { const h = playIntro(art); o?.onIntro?.(h); });
    return;
  }
  if (d.act === 'reset') {
    if (!confirmReset) { confirmReset = true; render(); return; }
    forgetEverything();
    location.href = location.pathname;
    return;
  }
  if (d.key) { listening = d.key as KeyAction; keyNote = ''; render(); return; }
  if (d.act === 'keys-default') { s.keys = { ...DEFAULT_KEYS }; keyNote = ''; change(s); return; }
  if (d.toggle) {
    if (d.toggle === 'yoke-mind') { const y = loadYoke(); saveYoke({ ...y, mode: y.mode === 'scripted' ? DEFAULT_YOKE.mode : 'scripted' }); render(); return; }
    if (d.toggle === 'yoke-voice') { const y = loadYoke(); saveYoke({ ...y, muted: !y.muted }); render(); return; }
    if (d.toggle === 'motion') s.reduceMotion = !s.reduceMotion;
    if (d.toggle === 'flashes') s.reduceFlashes = !s.reduceFlashes;
    if (d.toggle === 'edge') s.edgeScroll = !s.edgeScroll;
    if (d.toggle === 'unfocused') s.muteUnfocused = !s.muteUnfocused;
    if (d.toggle === 'subtitles') s.subtitles = !s.subtitles;
    if (d.toggle === 'captions') s.captions = !s.captions;
    if (d.toggle === 'yoke-talk') s.yokeTalk = !s.yokeTalk;
    change(s);
    return;
  }
  if (d.choice) {
    const v = d.value ?? '';
    if (d.choice === 'hud') { applyHud(v, true); render(); return; }
    if (d.choice === 'text') s.textScale = Number(v);
    if (d.choice === 'content') s.content = v === 'unrestricted' ? 'unrestricted' : 'sfw';
    if (d.choice === 'tints') s.casteTints = v === 'safe' ? 'safe' : 'standard';
    if (d.choice === 'landing') s.landingFilms = v === 'first' || v === 'never' ? v : 'always';
    if (d.choice === 'speed') s.speed = (Number(v) === 3 ? 3 : Number(v) === 8 ? 8 : 1);
    change(s);
  }
}

function onKey(ev: KeyboardEvent): void {
  if (!current) return;
  if (listening) {
    ev.preventDefault();
    ev.stopImmediatePropagation();
    if (ev.key === 'Escape') { listening = null; render(); return; }
    // A modifier pressed on its way to a combination: wait for the key itself.
    if (['Shift', 'Control', 'Alt', 'Meta'].includes(ev.key)) return;
    const s = structuredClone(loadSettings());
    const next = rebind(s.keys, listening, ev.key);
    keyNote = next ? '' : `${keyLabel(ev.key.toLowerCase())} cannot be used there: Esc, Enter, Tab and the modifier keys are kept, and a swap may not leave two commands on one key.`;
    if (next) s.keys = next;
    listening = null;
    change(s);
    return;
  }
  if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); closeSettings(); return; }
  // Nothing typed here reaches the board behind it.
  if (!(ev.target as HTMLElement).closest?.('#settings input')) ev.stopImmediatePropagation();
}

/** The ⚙ by the board's view buttons (a deployment). */
export function addRunButton(open: () => void): void {
  const box = document.getElementById('view-controls');
  if (!box || document.getElementById('view-settings')) return;
  const b = document.createElement('button');
  b.id = 'view-settings';
  b.title = 'Settings (Esc) — pauses the deployment';
  b.textContent = '⚙';
  b.addEventListener('click', open);
  box.appendChild(b);
}

/**
 * Edge scroll: the pointer within a few pixels of the window's edge slides the board, while
 * `active()` says the board is what is being looked at.
 */
export function installEdgeScroll(pan: (dx: number, dy: number) => void, active: () => boolean): void {
  let x = -1;
  let y = -1;
  window.addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; });
  document.addEventListener('pointerleave', () => { x = -1; y = -1; });
  let last = performance.now();
  const EDGE = 14;
  const SPEED = 900; // px a second
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (loadSettings().edgeScroll && !current && x >= 0 && active()) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dx = x < EDGE ? 1 : x > w - EDGE ? -1 : 0;
      const dy = y < EDGE ? 1 : y > h - EDGE ? -1 : 0;
      if (dx || dy) pan(dx * SPEED * dt, dy * SPEED * dt);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/** The speed button that is in force, lit (the HUD lights 1× by default). */
export function markSpeed(speed: number): void {
  for (const b of document.querySelectorAll<HTMLElement>('#speed-box button')) b.classList.toggle('on', Number(b.dataset.speed) === speed);
}

applySettings();
