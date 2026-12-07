/**
 * SMALL COPIES OF AN ATLAS FOR THE HUD (Dec 7 2026, Bruno: "anything that makes the game run smoother, less hiccups").
 *
 * A hand card and a roster portrait show one frame of a limb's or a unit's atlas as a CSS background, scaled down to
 * about 64 px. The atlas is up to 4096 x 2048 pixels (32 MB decoded). Chrome keeps only small decoded pictures in its
 * cache, so it decoded the whole atlas again for many repaints of the card, and the frame waited for it: 90 to 550 ms
 * each time (a trace of a siege on the desktop game, see HANDOFF.md).
 * Here each atlas is decoded one time, off the page's thread, at the size that the HUD shows it (in device pixels),
 * and kept as a small picture: a 4096 x 2048 limb atlas shown 64 px a frame becomes 1024 x 512 (2 MB).
 * Until the small copy is ready, the HUD shows the atlas itself, as before. Copies are made one at a time (each
 * decode holds the whole atlas in RAM for a moment).
 */

const made = new Map<string, string>();
const queued = new Set<string>();
let chain: Promise<void> = Promise.resolve();
/** The pictures of the copies, decoded and held, so a copy shows at once (no empty frame) when the HUD takes it. */
const held: HTMLImageElement[] = [];
/** The HUD parts to tell when a copy is ready: `(atlas, copy)`, both as CSS URLs. */
const waiters = new Set<(atlas: string, copy: string) => void>();

const query = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
/** `?smallart=0`: always the atlas itself, as before (to compare). */
const OFF = query?.get('smallart') === '0';
/**
 * How the atlas is scaled down (`?smallq=low|medium|high`, to compare). 'low' gives the picture the browser drew
 * from the atlas itself: measured on the hand's cards, at most 3 of 255 apart in one colour, 0.02 to 0.05 on average.
 * 'medium' and 'high' are sharper than before (up to 48 apart), so they would change the look.
 */
const QUALITY: ResizeQuality = (['low', 'medium', 'high'] as const).find((q) => q === query?.get('smallq')) ?? 'low';
const GPU = query?.get('smallgpu') === '1';

/**
 * The URL to show `url` (an absolute URL) from, drawn `cssW` CSS pixels wide in all (its background-size, height
 * auto): its copy when that is ready, else `url` itself, and the copy is started. The copy keeps the atlas's shape.
 */
export function smallArt(url: string, cssW: number): string {
  if (OFF || typeof createImageBitmap === 'undefined' || typeof OffscreenCanvas === 'undefined') return url;
  const dpr = typeof devicePixelRatio === 'number' && devicePixelRatio > 0 ? devicePixelRatio : 1;
  const w = Math.max(1, Math.ceil(cssW * dpr));
  const key = `${url}@${w}`;
  const done = made.get(key);
  if (done) return done;
  if (!queued.has(key)) {
    queued.add(key);
    chain = chain.then(() => make(url, w)).then((copy) => {
      if (!copy) return;
      made.set(key, copy);
      for (const f of [...waiters]) f(url, copy);
    });
  }
  return url;
}

/** Calls `f(atlas, copy)` each time a copy is ready, so the caller can show it where it shows the atlas. */
export function onSmallArt(f: (atlas: string, copy: string) => void): void { waiters.add(f); }

/** Shows `copy` in place of `atlas` in each of `els` that shows the atlas now (its inline background-image). */
export function swapSmallArt(els: Iterable<HTMLElement>, atlas: string, copy: string): void {
  for (const el of els) if (el.style.backgroundImage.includes(atlas)) el.style.backgroundImage = `url("${copy}")`;
}

async function make(url: string, w: number): Promise<string | null> {
  try {
    const blob = await (await fetch(url)).blob();
    // Only the width is given: the height keeps the atlas's shape.
    const bmp = await createImageBitmap(blob, { resizeWidth: w, resizeQuality: QUALITY });
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    // A canvas in main memory, not on the graphics card: convertToBlob then reads no pixels back from the card. On
    // the card, it waited for the card's queue, up to 741 ms at the end of a wave (a trace on the desktop game).
    // `?smallgpu=1` uses a canvas on the card, as before (to compare).
    const g = c.getContext('2d', { willReadFrequently: !GPU });
    if (!g) { bmp.close(); return null; }
    g.drawImage(bmp, 0, 0);
    bmp.close();
    const copy = URL.createObjectURL(await c.convertToBlob({ type: 'image/png' }));
    const img = new Image();
    img.src = copy;
    await img.decode();
    held.push(img);
    return copy;
  } catch {
    return null;
  }
}
