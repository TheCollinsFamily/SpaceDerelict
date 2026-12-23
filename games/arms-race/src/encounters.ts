/** Positions in the 900-high camera frame, excluding the overscan used for sprites. */
type Target = { x: number; y: number; half: number; gap: number; rank: number };
export function encounterCards<T extends Target>(targets: T[], width: number, player: { x: number; y: number }, swimmers: { x: number; y: number; rx: number; ry: number }[] = []) {
  const cards: { target: T; x: number; y: number; side: number }[] = [];
  const visible = targets.filter(t => t.x >= 0 && t.x <= width && t.y >= 0 && t.y <= 900);
  visible.sort((a, b) => b.rank - a.rank);
  for (const t of visible) {
    const clampX = (x: number) => Math.max(t.half + 12, Math.min(width - t.half - 12, x));
    for (const side of [-1, 1]) {
      let x = clampX(t.x);
      const y = t.y + side * (t.gap + 32);
      if (y < 104 || y > 786) continue;
      // Slide just far enough to clear a bystander, without detaching the tip.
      for (const o of swimmers) {
        if (Math.abs(o.y - y) >= o.ry + 28 || Math.abs(o.x - x) >= o.rx + t.half + 6) continue;
        const clear = o.x + (x < o.x ? -1 : 1) * (o.rx + t.half + 6);
        if (Math.abs(clear - t.x) <= t.half - 14) x = clampX(clear);
      }
      // Reserve the pointer and the full bob, even at opposite phases.
      if (cards.some(c => Math.abs(c.x - x) < c.target.half + t.half + 10 && Math.abs(c.y - y) < 78)) continue;
      if (Math.abs(player.x - x) < t.half + 40 && Math.abs(player.y - y) < 62) continue;
      if (visible.some(o => o !== t && Math.abs(o.x - x) < t.half + 24 && Math.abs(o.y - y) < o.gap + 14)) continue;
      cards.push({ target: t, x, y, side });
      break;
    }
    if (cards.length === 2) break;
  }
  return cards;
}
