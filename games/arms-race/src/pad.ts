/**
 * Controller. In the water the left stick swims and the buttons act. Everywhere else the left stick moves a pointer that works exactly like the
 * mouse (so the editor needs no second set of rules): A clicks and drags, the shoulder buttons are the wheel, the right stick scrolls, B goes back.
 */
import { keys } from './keys';
import type { Slot } from './arms';

export const pad = { on: false, x: 0, y: 0, dash: false, /** Buttons with weapons on them that are down: A, X or the left trigger, the two shoulders. */ use: [] as Slot[], /** A was pressed just now. */ tap: false };
let cx = innerWidth / 2, cy = innerHeight / 2, was: boolean[] = [], over: Element | null = null, held: Element | null = null, wheelT = 0;
const dot = document.createElement('div'); dot.id = 'cursor'; dot.hidden = true; document.body.append(dot);
const dead = (v: number) => Math.abs(v) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82;
const press = (code: string) => dispatchEvent(new KeyboardEvent('keydown', { code, cancelable: true }));
const hit = () => document.elementFromPoint(cx, cy);
const send = (type: string, el: Element | null, button = 0) => el?.dispatchEvent(new PointerEvent(type, { bubbles: type !== 'pointerenter', cancelable: true, clientX: cx, clientY: cy, button, pointerId: 1, pointerType: 'mouse' }));
const button = (el: Element | null) => el?.closest('button, input, label') ?? null;
/** Puts the pointer on something, for a screen that has one obvious first thing. */
export function point(el: Element | null) { if (!el) return; const r = el.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; }

export function poll(mode: string, dt: number) {
  const g = [...(navigator.getGamepads?.() ?? [])].find((p) => p?.connected); if (!g) { pad.on = false; dot.hidden = true; return; }
  const b = g.buttons.map((x) => x.pressed), X = dead(g.axes[0] ?? 0), Y = dead(g.axes[1] ?? 0), hitNow = (i: number) => !!b[i] && !was[i], up = (i: number) => !b[i] && !!was[i], busy = X || Y || b.some(Boolean);
  if (busy && !pad.on) { pad.on = true; } if (!pad.on) { was = b; return; }
  if (mode === 'play') {
    dot.hidden = true; pad.x = X; pad.y = Y; if (hitNow(7)) pad.dash = true; if (hitNow(0)) pad.tap = true; pad.use = ([['l', b[0]], ['r', b[2] || b[6]], ['q', b[4]], ['x', b[5]]] as [Slot, boolean][]).filter((q) => q[1]).map((q) => q[0]); if (hitNow(3)) press(keys.mate); if (hitNow(8)) press(keys.log); if (hitNow(9)) press('Escape'); was = b; return;
  }
  dot.hidden = false; const v = 620 * dt * (innerHeight / 900), big = Math.hypot(X, Y); if (big) { cx = Math.max(2, Math.min(innerWidth - 3, cx + X * big * v)); cy = Math.max(2, Math.min(innerHeight - 3, cy + Y * big * v)); }
  dot.style.transform = `translate(${cx}px, ${cy}px)`; const el = hit(), bt = button(el);
  if (bt !== over) { over?.classList.remove('padover'); over = bt; bt?.classList.add('padover'); send('pointerenter', bt); } if (big) send('pointermove', el);
  if (hitNow(0)) { if (mode === 'card') press('Space'); else { held = bt ?? el; send('pointerdown', el); } }
  if (up(0) && held) { send('pointerup', hit()); if (button(hit()) === held && held instanceof HTMLElement) held.click(); held = null; }
  if (hitNow(2) && mode === 'edit') send('pointerdown', el, 2);
  wheelT -= dt; for (const [i, d] of [[4, 100], [5, -100]]) if (b[i] && wheelT <= 0) { wheelT = 0.2; el?.dispatchEvent(new WheelEvent('wheel', { deltaY: d, bubbles: true, clientX: cx, clientY: cy })); }
  const ry = dead(g.axes[3] ?? 0); if (ry) { let s: Element | null = el; while (s && s.scrollHeight <= s.clientHeight + 4) s = s.parentElement; if (s) s.scrollTop += ry * 900 * dt; }
  if (bt instanceof HTMLInputElement && bt.type === 'range') for (const [i, d] of [[14, -1], [15, 1]]) if (hitNow(i)) { bt.value = String(+bt.value + d * Math.max(+bt.step || 1, (+bt.max - +bt.min) / 20)); bt.dispatchEvent(new Event('input', { bubbles: true })); }
  if (hitNow(1) || hitNow(9)) press('Escape'); if (hitNow(8)) press(keys.log); was = b;
}
/** Round 76: a touch screen is the main pointer (prompts say Tap there, and Click on a computer). */
export const touchFirst = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
