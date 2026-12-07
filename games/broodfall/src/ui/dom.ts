/**
 * DOM WRITES ONLY WHEN THE VALUE CHANGES (Dec 6 2026, Bruno: "anything that makes the game run smoother, less
 * hiccups"). The game updates the HUD each frame. A write of a text or a style makes the browser calculate the
 * styles and the layout of the page again in that frame, also for the same value. These functions write only a
 * new value.
 */

/** Sets an element's text, when it is not that text already. */
export function setText(el: HTMLElement | null | undefined, text: string): void {
  if (el && el.textContent !== text) el.textContent = text;
}

/** Sets one inline style of an element (camelCase name), when it is not that value already. */
export function setStyle(el: HTMLElement | null | undefined, name: 'width' | 'left' | 'top' | 'background', value: string): void {
  if (el && el.style[name] !== value) el.style[name] = value;
}
