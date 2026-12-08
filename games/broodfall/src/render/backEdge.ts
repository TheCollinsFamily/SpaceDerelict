/**
 * THE BACK EDGE OF A DROP (a playtester, Dec 8 2026: "Height levels should be easier to see - the rear of a block that
 * has a cliff could have a darker shading like the lighter colour on the front"). A roof's two front edges get a lit lip
 * (the creep art's edge-lip tiles) and a wall under them. Its two back edges show nothing when the ground behind them is
 * lower, so a plateau ran on into the lower roof behind it. Here that edge is darkened, and more for a deeper drop.
 *
 * Drawn in code, no new art (Bruno, Dec 8 2026): a few bands of the roof diamond along the edge, darker at the edge,
 * baked once into a texture for each side and depth (src/render/isoRender.ts lays it over the roof, as the edge shades).
 *
 * The look is 'strong': a dark rim at the edge, a wide shade that fades in across the roof, and a line on the edge.
 * ?backEdge=off draws none (the picture before), ?backEdge=line the first, lighter study (a narrow shade and a thin line).
 */
import { Graphics, Rectangle, type Renderer, type Texture } from 'pixi.js';

export type BackEdgeStyle = 'off' | 'line' | 'strong';

/** Strong, chosen by Bruno on Dec 8 2026 from notes/screens/2026-12-08/backedge-*.png (tools/shot-backedge.mjs). */
export const BACK_EDGE: BackEdgeStyle = ((): BackEdgeStyle => {
  const q = new URLSearchParams(globalThis.location?.search ?? '').get('backEdge');
  return q === 'off' || q === 'line' ? q : 'strong';
})();

/** The colour of the shade: the edge-shade tiles' (tools/art/templates/terrain.mjs edgeTiles). */
const SHADE = 0x0e0608;
/**
 * Each style, for a drop of one level and of two or more: how far in from the edge the shade reaches (a share of the
 * diamond), how dark it is at the edge, how fast it fades (the power of its curve), the dark rim it starts with (a share
 * of the diamond, drawn at full strength), and the line on the edge (its width; 0: none).
 */
const LOOK: Record<Exclude<BackEdgeStyle, 'off'>, Array<{ reach: number; strength: number; power: number; rim: number; line: number }>> = {
  line: [{ reach: 0.22, strength: 0.62, power: 2, rim: 0, line: 1.8 }, { reach: 0.3, strength: 0.82, power: 2, rim: 0, line: 2.4 }],
  strong: [{ reach: 0.36, strength: 0.8, power: 1.4, rim: 0.045, line: 3 }, { reach: 0.46, strength: 0.92, power: 1.2, rim: 0.065, line: 4 }],
};
const BANDS = 10;

type Pt = { x: number; y: number };
const mix = (p: Pt, q: Pt, f: number): Pt => ({ x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f });

/**
 * The shade along one back edge of a roof tile 2a wide and 2b tall (its top-left at 0,0): 'north' is the edge from the
 * top corner to the right one (the cell behind on the view's y), 'west' from the left corner to the top one.
 * `deep`: the drop is two levels or more.
 */
export function drawBackEdge(g: Graphics, a: number, b: number, side: 'north' | 'west', deep: boolean, style: BackEdgeStyle): void {
  if (style === 'off') return;
  const T = { x: a, y: 0 };
  const R = { x: 2 * a, y: b };
  const B = { x: a, y: 2 * b };
  const L = { x: 0, y: b };
  // The edge (e0 → e1) and where each of its ends goes as the band moves in across the roof.
  const [e0, e1, in0, in1] = side === 'north' ? [T, R, L, B] : [L, T, B, R];
  const look = LOOK[style][deep ? 1 : 0];
  const band = (f0: number, f1: number, alpha: number) => {
    const a0 = mix(e0, in0, f0);
    const a1 = mix(e1, in1, f0);
    const b1 = mix(e1, in1, f1);
    const b0 = mix(e0, in0, f1);
    g.poly([a0.x, a0.y, a1.x, a1.y, b1.x, b1.y, b0.x, b0.y]).fill({ color: SHADE, alpha });
  };
  if (look.rim > 0) band(0, look.rim, look.strength);
  const fade = look.reach - look.rim;
  for (let k = 0; k < BANDS; k++) {
    const t = 1 - k / BANDS;
    band(look.rim + (fade * k) / BANDS, look.rim + (fade * (k + 1)) / BANDS, look.strength * t ** look.power);
  }
  if (look.line > 0) g.moveTo(e0.x, e0.y).lineTo(e1.x, e1.y).stroke({ width: look.line, color: SHADE, alpha: deep ? 0.95 : 0.88 });
}

/** The textures, baked once for each tile size, side and depth. */
export class BackEdges {
  private made = new Map<string, Texture>();
  constructor(private renderer: Renderer) {}

  texture(a: number, b: number, side: 'north' | 'west', deep: boolean): Texture | null {
    if (BACK_EDGE === 'off') return null;
    const key = `${a}x${b}-${side}-${deep ? 2 : 1}`;
    let tex = this.made.get(key);
    if (!tex) {
      const g = new Graphics();
      drawBackEdge(g, a, b, side, deep, BACK_EDGE);
      tex = this.renderer.generateTexture({ target: g, frame: new Rectangle(0, 0, 2 * a, 2 * b), resolution: 2, antialias: true });
      g.destroy();
      this.made.set(key, tex);
    }
    return tex;
  }

  destroy(): void {
    for (const t of this.made.values()) t.destroy(true);
    this.made.clear();
  }
}

/** One set of textures for each renderer: the board and the district preview (src/render/platePreview.ts) share it. */
const SHARED = new WeakMap<Renderer, BackEdges>();
export function backEdgesFor(renderer: Renderer): BackEdges {
  let e = SHARED.get(renderer);
  if (!e) { e = new BackEdges(renderer); SHARED.set(renderer, e); }
  return e;
}
