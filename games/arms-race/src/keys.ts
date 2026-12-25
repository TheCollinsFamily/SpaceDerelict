/** Every key the game listens to, in one table. Settings shows each with a button to change it. Esc is fixed. */
export type Action = 'up' | 'left' | 'down' | 'right' | 'dash' | 'slow' | 'shock' | 'use1' | 'use2' | 'mate' | 'spurt' | 'log';
export const ACTIONS: { id: Action; name: string; def: string }[] = [
  { id: 'up', name: 'Swim up', def: 'KeyW' }, { id: 'left', name: 'Swim left', def: 'KeyA' }, { id: 'down', name: 'Swim down', def: 'KeyS' }, { id: 'right', name: 'Swim right', def: 'KeyD' },
  { id: 'dash', name: 'Dash (also left mouse button, when no weapon is on it)', def: 'Space' }, { id: 'slow', name: 'Swim slowly (hold)', def: 'ShiftLeft' }, { id: 'shock', name: 'Right-button weapon (also right mouse button)', def: 'KeyF' }, { id: 'use1', name: 'First weapon key', def: 'KeyQ' }, { id: 'use2', name: 'Second weapon key', def: 'KeyR' }, { id: 'mate', name: 'Call a mate', def: 'KeyE' }, { id: 'spurt', name: 'Growth spurt (when the body is full)', def: 'KeyG' }, { id: 'log', name: 'Species book', def: 'Tab' },
];
const K = 'arms-race.keys';
export const keys: Record<Action, string> = Object.fromEntries(ACTIONS.map((a) => [a.id, a.def])) as Record<Action, string>;
try { Object.assign(keys, JSON.parse(localStorage.getItem(K) ?? '{}')); } catch { /* defaults */ }
// A line of keys saved before there was a slow key may already use Shift for something else.
if (ACTIONS.some((a) => a.id !== 'slow' && keys[a.id] === keys.slow)) keys.slow = ACTIONS.some((a) => keys[a.id] === 'KeyC') ? 'ControlLeft' : 'KeyC';
// The weapon keys came later as well: they step aside for whatever was on them.
for (const id of ['use1', 'use2'] as const) if (ACTIONS.some((a) => a.id !== id && keys[a.id] === keys[id])) keys[id] = ['KeyQ', 'KeyR', 'KeyZ', 'KeyX', 'KeyV', 'KeyG'].find((c) => !ACTIONS.some((a) => a.id !== id && keys[a.id] === c)) ?? keys[id];
export function bind(a: Action, code: string) { const old = ACTIONS.find((x) => keys[x.id] === code); if (old && old.id !== a) keys[old.id] = keys[a]; keys[a] = code; localStorage.setItem(K, JSON.stringify(keys)); }
export function reset() { for (const a of ACTIONS) keys[a.id] = a.def; localStorage.removeItem(K); }
export const label = (code: string) => code.replace(/^Key|^Digit/, '').replace('ShiftLeft', 'Shift').replace('ArrowUp', '↑').replace('ArrowDown', '↓').replace('ArrowLeft', '←').replace('ArrowRight', '→');
