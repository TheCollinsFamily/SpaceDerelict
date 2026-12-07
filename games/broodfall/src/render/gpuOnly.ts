/**
 * ART HELD ON THE GRAPHICS CARD ONLY (Dec 6 2026; Bruno: "make the loading of the game itself more efficient to save
 * up on RAM and allow it to be played on low-power PCs", and no loss of picture quality).
 *
 * PixiJS loads a picture as a decoded copy in the page (an ImageBitmap, 4 bytes a pixel), then sends it to the
 * graphics card the first time it is drawn, and keeps BOTH copies: it would need the page's copy again only to send it
 * once more. So each atlas was held twice. Here, once the graphics card holds a picture, the page's copy is closed.
 * What the screen shows does not change: the board was always drawn from the graphics card's copy, pixel for pixel.
 *
 * The page's copy is needed again in three cases, and all are handled:
 *   - PixiJS frees the graphics card's copy of a picture not drawn for a minute (its garbage collector: ImageSource
 *     sets autoGarbageCollect), and sends it again from the page's copy when it is drawn again. With that copy closed,
 *     the picture came back EMPTY: a prop or a limb back on the screen after a minute was not drawn (found Dec 6 2026,
 *     tools/measure/ram.mjs at wave 8). So a picture held here is never collected: it stays on the graphics card
 *     until the game frees it (unloadArt). Before, its page copy stayed for good, which cost as much RAM.
 *   - The graphics card loses its memory (a lost WebGL context: a driver reset, a laptop's sleep). Each picture is
 *     decoded again from its file and sent again; until it is back it is drawn transparent.
 *   - The board reads the core's pixels to know if the pointer is on it (IsoRenderer.coreDrawnAt). For those atlases a
 *     map of their alpha, a quarter of their size each way, is kept before the copy is closed (`alphaAt`).
 * A picture whose pixels are read in full (the creep sheet, recoloured for the streets) is not given here.
 */
import { Texture, type Renderer, type TextureSource } from 'pixi.js';

/** A picture's alpha, every 4th pixel each way: 1/64 of the RAM of its decoded copy. */
const MASK_STEP = 4;
interface Mask { w: number; h: number; a: Uint8Array }

/** `?copies=keep`: both copies are kept, as before (tools/measure/ram.mjs compares the two). */
const KEEP_COPIES = typeof location !== 'undefined' && new URLSearchParams(location.search).get('copies') === 'keep';

const waiting = new Map<TextureSource, { url: string; mask: boolean }>();
const held = new Map<TextureSource, { url: string; mask: boolean }>();
/** With `?copies=keep`: the pictures that would have been held on the graphics card only (for `checkHeld`). */
const kept = new Map<TextureSource, { url: string; mask: boolean }>();
const masks = new WeakMap<TextureSource, Mask>();

/**
 * Hands a loaded picture over: its decoded copy is closed once the graphics card holds it (`settleGpuOnly`).
 * `mask`: keep a map of its alpha first (a picture the board reads pixels of).
 */
export function gpuOnly(source: TextureSource, url: string, mask = false): void {
  if (typeof ImageBitmap === 'undefined' || !(source.resource instanceof ImageBitmap)) return;
  if (KEEP_COPIES) { kept.set(source, { url, mask }); return; }
  if (!held.has(source)) waiting.set(source, { url, mask });
}

/**
 * Sends waiting pictures to the graphics card and closes their decoded copies. Call it after a frame is drawn: each
 * picture is sent at most once, as the first draw of it would have sent it. A picture already drawn is on the card,
 * and is settled at once. Of the others, at most one is sent a frame (Dec 6 2026): an atlas is up to 64 MB, and several
 * that came in together (a wave's units) made one long frame, a hitch. A picture drawn before its turn is sent by that
 * draw, as before.
 *
 * A big picture is sent in strips, one strip a frame (Dec 7 2026). The core's next stages are up to 8547 x 8547
 * pixels (290 MB): sent in one call, the page stopped for 474 to 796 ms in a siege. In strips of 4 MB it stops for
 * about 5 to 10 ms a frame, and once for about 130 ms (the graphics card gets the memory for the whole picture). The
 * texture on the card is the same, pixel for pixel. PixiJS gets it only when the last strip is in, so it never draws
 * half a picture. If the board draws the picture before that, PixiJS sends it whole, as before, and the strips stop.
 */
export function settleGpuOnly(renderer: Renderer): void {
  if (!waiting.size || (renderer as { context?: { isLost?: boolean } }).context?.isLost) return;
  const uid = (renderer as unknown as { uid: number }).uid;
  let sent = 0;
  for (const [source, w] of waiting) {
    const onCard = !!(source as unknown as { _gpuData?: Record<number, unknown> })._gpuData?.[uid];
    if (!onCard) {
      if (staging?.source === source || staging || sent >= 1) continue;
      sent++;
      if (!source.destroyed && canStage(renderer, source)) { staging = startStaging(renderer, source); continue; }
    }
    if (staging?.source === source) dropStaging(); // drawn before its strips were in: PixiJS sent it whole
    waiting.delete(source);
    if (source.destroyed) continue;
    settle(renderer, source, w);
  }
  if (staging) stepStaging(renderer);
}

function settle(renderer: Renderer, source: TextureSource, w: { url: string; mask: boolean }): void {
  const bmp = source.resource;
  if (!(bmp instanceof ImageBitmap) || !bmp.width) return;
  if (w.mask) masks.set(source, alphaMap(bmp));
  // Never collected by PixiJS: it could not be sent again from a closed copy (see the top of this file).
  source.autoGarbageCollect = false;
  renderer.texture.initSource(source);
  bmp.close();
  held.set(source, w);
  source.once('destroy', () => held.delete(source));
}

/** A picture with more pixels than this is sent in strips (`?strips=0`: never, to compare). */
const STAGE_PIXELS = typeof location !== 'undefined' && new URLSearchParams(location.search).get('strips') === '0' ? Infinity : 4 * 1024 * 1024;
/** About this many bytes are sent a frame. */
const STRIP_BYTES = 4 * 1024 * 1024;

/** PixiJS's WebGL texture system: the parts of it that a picture sent in strips uses. */
interface GlTextures {
  _gl: WebGL2RenderingContext;
  _premultiplyAlpha: boolean;
  _activeTextureLocation: number;
  _boundTextures: Array<TextureSource | null>;
  _uploads: Record<string, { id: string; upload(source: TextureSource, glTexture: { texture: WebGLTexture; target: number; width: number; height: number }, gl: WebGL2RenderingContext, version: number): void }>;
  _mapFormatToInternalFormat: Record<string, number>;
  _mapFormatToFormat: Record<string, number>;
  _mapFormatToType: Record<string, number>;
  getGlSource(source: TextureSource): { texture: WebGLTexture };
}
let staging: { source: TextureSource; gl: WebGL2RenderingContext; tex: WebGLTexture; y: number; rows: number } | null = null;

function glTextures(renderer: Renderer): GlTextures | null {
  const t = renderer.texture as unknown as Partial<GlTextures>;
  const version = (renderer as unknown as { context?: { webGLVersion?: number } }).context?.webGLVersion;
  return version === 2 && t._gl && t._uploads && t._mapFormatToInternalFormat && t._boundTextures ? t as GlTextures : null;
}

function canStage(renderer: Renderer, source: TextureSource): boolean {
  const bmp = source.resource;
  return !!glTextures(renderer) && bmp instanceof ImageBitmap && bmp.width * bmp.height > STAGE_PIXELS
    && bmp.width === source.pixelWidth && bmp.height === source.pixelHeight && source.viewDimension === '2d'
    && source.uploadMethodId === 'image' && !source.autoGenerateMipmaps;
}

function startStaging(renderer: Renderer, source: TextureSource): NonNullable<typeof staging> {
  const sys = glTextures(renderer)!;
  const gl = sys._gl;
  const tex = gl.createTexture()!;
  withTexture(sys, tex, () => {
    gl.texImage2D(gl.TEXTURE_2D, 0, sys._mapFormatToInternalFormat[source.format], source.pixelWidth, source.pixelHeight, 0,
      sys._mapFormatToFormat[source.format], sys._mapFormatToType[source.format], null);
  });
  return { source, gl, tex, y: 0, rows: Math.max(1, Math.floor(STRIP_BYTES / (source.pixelWidth * 4))) };
}

/** Sends the next strip. After the last, hands the texture to PixiJS and settles the picture. */
function stepStaging(renderer: Renderer): void {
  const s = staging!;
  const sys = glTextures(renderer);
  const bmp = s.source.resource;
  if (!sys || sys._gl !== s.gl || s.source.destroyed || !(bmp instanceof ImageBitmap) || !bmp.width) { dropStaging(); return; }
  const gl = s.gl;
  const h = Math.min(s.rows, s.source.pixelHeight - s.y);
  withTexture(sys, s.tex, () => {
    const premultiply = s.source.alphaMode === 'premultiply-alpha-on-upload';
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
    sys._premultiplyAlpha = premultiply;
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, s.y);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, s.y, s.source.pixelWidth, h, sys._mapFormatToFormat[s.source.format],
      sys._mapFormatToType[s.source.format], bmp);
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
  });
  s.y += h;
  if (s.y < s.source.pixelHeight) return;
  // All in: PixiJS makes its texture for the picture as it does on a first draw, but takes this one in place of sending.
  staging = null;
  const id = s.source.uploadMethodId;
  const real = sys._uploads[id];
  sys._uploads[id] = {
    id,
    upload(source, glTexture, g, version) {
      if (source !== s.source) { real.upload(source, glTexture, g, version); return; }
      g.deleteTexture(glTexture.texture);
      glTexture.texture = s.tex;
      g.bindTexture(glTexture.target, s.tex);
      glTexture.width = source.pixelWidth;
      glTexture.height = source.pixelHeight;
    },
  };
  const w = waiting.get(s.source);
  waiting.delete(s.source);
  try { if (w) settle(renderer, s.source, w); else gl.deleteTexture(s.tex); } finally { sys._uploads[id] = real; }
}

function dropStaging(): void {
  if (staging && !staging.gl.isContextLost()) staging.gl.deleteTexture(staging.tex);
  staging = null;
}

/** Runs `f` with `tex` bound, then binds again what PixiJS thinks is bound there. */
function withTexture(sys: GlTextures, tex: WebGLTexture, f: () => void): void {
  const gl = sys._gl;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  try { f(); } finally {
    const was = sys._boundTextures[sys._activeTextureLocation];
    gl.bindTexture(gl.TEXTURE_2D, was ? sys.getGlSource(was).texture : null);
  }
}

/** The alpha (0..255) of a picture at one of its pixels, when its decoded copy is closed and its map was kept. */
export function alphaAt(source: TextureSource, x: number, y: number): number | undefined {
  const m = masks.get(source);
  if (!m) return undefined;
  const mx = Math.min(m.w - 1, Math.max(0, Math.floor(x / MASK_STEP)));
  const my = Math.min(m.h - 1, Math.max(0, Math.floor(y / MASK_STEP)));
  return m.a[my * m.w + mx];
}

function alphaMap(bmp: ImageBitmap): Mask {
  const w = Math.max(1, Math.ceil(bmp.width / MASK_STEP));
  const h = Math.max(1, Math.ceil(bmp.height / MASK_STEP));
  const a = new Uint8Array(w * h);
  try {
    const c = new OffscreenCanvas(w, h);
    const g = c.getContext('2d', { willReadFrequently: true });
    if (g) {
      // Nearest pixel, not a blend: a pixel of the map is one real pixel of the picture.
      g.imageSmoothingEnabled = false;
      g.drawImage(bmp, 0, 0, w, h);
      const d = g.getImageData(0, 0, w, h).data;
      for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
    }
  } catch { /* no canvas: the map stays empty, and the core is picked by its box */ }
  return { w, h, a };
}

/**
 * The graphics card lost its memory: every picture it held is decoded again from its file and sent again. Until one
 * is back, it is drawn as an empty picture of its size (never the closed copy, which would stop the drawing).
 */
export function watchContextLoss(canvas: HTMLCanvasElement): void {
  canvas.addEventListener('webglcontextlost', () => {
    staging = null; // its texture went with the context
    for (const source of held.keys()) {
      const blank = document.createElement('canvas');
      blank.width = 1;
      blank.height = 1;
      source.resource = blank;
    }
  });
  canvas.addEventListener('webglcontextrestored', () => {
    const all = [...held];
    held.clear();
    for (const [source, w] of all) {
      void fetch(w.url).then((r) => r.blob()).then((b) => createImageBitmap(b)).then((bmp) => {
        if (source.destroyed) { bmp.close(); return; }
        source.resource = bmp;
        source.update();
        waiting.set(source, w);
      }).catch(() => { /* drawn empty; a missing file says so in the console */ });
    }
  });
}

/** For the beats: how many pictures wait for the graphics card, and how many are held there only. */
export function gpuOnlyCount(): { waiting: number; held: number } {
  return { waiting: waiting.size, held: held.size };
}

/**
 * The proof that nothing on the screen changed (tools/measure/ram.mjs): for up to `max` pictures held on the graphics
 * card only (the smaller ones, a check reads them back whole, the first by file name), their pixels there against the
 * file decoded again. With `?copies=keep` the same pictures, with both copies kept: the two must give equal numbers.
 * `same`: the pixels whose colour and alpha are equal. Semi-transparent pixels may differ by the rounding of
 * premultiplied alpha, which is the same rounding as before this change; `worst` is the largest difference of one
 * channel at an opaque pixel (0: identical).
 */
export async function checkHeld(renderer: Renderer, max = 6): Promise<Array<{ url: string; pixels: number; same: number; worst: number; worstAny: number }>> {
  const out: Array<{ url: string; pixels: number; same: number; worst: number; worstAny: number }> = [];
  const small = [...(KEEP_COPIES ? kept : held)].filter(([s]) => !s.destroyed && s.pixelWidth * s.pixelHeight <= 2048 * 2048)
    .sort((a, b) => a[1].url.localeCompare(b[1].url)).slice(0, max);
  for (const [source, w] of small) {
    const gpu = renderer.extract.pixels(new Texture({ source }));
    const bmp = await createImageBitmap(await (await fetch(w.url)).blob());
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    const g = c.getContext('2d')!;
    g.drawImage(bmp, 0, 0);
    bmp.close();
    const file = g.getImageData(0, 0, c.width, c.height).data;
    const a = gpu.pixels;
    let same = 0, worst = 0, worstAny = 0;
    const n = Math.min(a.length, file.length) / 4;
    for (let i = 0; i < n; i++) {
      const j = i * 4;
      const d = Math.max(Math.abs(a[j] - file[j]), Math.abs(a[j + 1] - file[j + 1]), Math.abs(a[j + 2] - file[j + 2]), Math.abs(a[j + 3] - file[j + 3]));
      if (d === 0) same++;
      else if (file[j + 3] === 255) worst = Math.max(worst, d);
      worstAny = Math.max(worstAny, d);
    }
    out.push({ url: w.url, pixels: n, same, worst, worstAny });
  }
  return out;
}
