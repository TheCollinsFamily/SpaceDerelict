/**
 * Round 152 (the stand-in: "make the route through a run a real choice in both games, the way roguelites with a branching map do it ... a map
 * screen that shows the whole run ahead as a branching path, with node types the player plans around ... Plan the route as a whole, not one
 * fork at a time ... Do the cell first, then the Cambrian, sharing the code"). The one route map both games use: a run's stops laid out at
 * its start, column by column (the cell: one column a division; the Cambrian: one a sea), each stop a place or sea with a KIND on it, each
 * joined to one or two stops in the next column, so a player picks a path, not a fork. Each game says what a kind does there; this file
 * makes the map, walks it, and draws it. Pure but for drawing to an HTML string: tests/route152.test.ts checks every map it makes.
 */

export type NodeKind = 'way' | 'feast' | 'danger' | 'calm' | 'strange' | 'rival' | 'bought' /* round 158: feast, a richer feeding ground */;
export interface RNode { id: number; col: number; lane: number; kind: NodeKind; /** round 160: what an earlier choice left here (routeev.ts MARKS) */ mark?: string; /** the place (cell) or `site:giant` (Cambrian) */ key: string; /** a strange stop's event (src/routeev.ts) */ ev?: string; /** the Cambrian: the year this stop's sea has (run.ts CondKey) */ sub?: string; next: number[] }
export interface Route { nodes: RNode[]; cols: number; lanes: number; /** the stops taken, in order */ path: number[] }

/** How each kind is drawn everywhere: its colour, its small glyph (a 24 x 24 SVG path), and its painting's key (public/art/rt_<c|s>_<kind>.webp). */
export const KIND_LOOK: Record<NodeKind, { color: string; glyph: string }> = {
  way: { color: '#7fd8d0', glyph: 'M3 9c3-2.5 6 2.5 9 0s6-2.5 9 0M3 15c3-2.5 6 2.5 9 0s6-2.5 9 0' },
  feast: { color: '#c3e85a', glyph: 'M4 13h16a8 8 0 0 1-16 0zM8 10c0-2 2-2 2-4M12 10c0-2 2-2 2-4M16 10c0-2 2-2 2-4' },
  danger: { color: '#ff6b5a', glyph: 'M3 6l3 7 3-6 3 7 3-7 3 6 3-7M5 18h14' },
  calm: { color: '#8fe08a', glyph: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z' },
  strange: { color: '#c79bff', glyph: 'M12 12.5a1 1 0 1 0 1-1a2.6 2.6 0 0 0-3.6 2.6a4.4 4.4 0 0 0 8.4-1.4a6.2 6.2 0 0 0-11.8-2.6A7.8 7.8 0 0 0 20 16' },
  rival: { color: '#ffb347', glyph: 'M4 18l1.5-10 4.5 4.5L12 5l2 7.5L18.5 8 20 18z' },
  bought: { color: '#ffd36e', glyph: 'M12 3l2.6 6 6.4.6-4.8 4.3 1.4 6.3L12 17l-5.6 3.2 1.4-6.3L3 9.6 9.4 9z' },
};
export const KINDS: NodeKind[] = ['way', 'feast', 'danger', 'calm', 'strange', 'rival', 'bought'];

/** What a game puts at a column: the places or seas that can stand there (bought: opened in the Fossil record, drawn as a bought stop). */
export interface Spot { key: string; bought?: boolean; /** round 153: what the player reads it as (a sea's name): no two stops of a run share one. Default: the key. */ name?: string }
export interface RouteOpts { lanes?: number; fill: (col: number) => Spot[]; events: string[] }

/** How often each kind is dealt (a bought stop comes from the game's own places, not from this). */
const WEIGHT: [NodeKind, number][] = [['way', 18], ['feast', 14], ['danger', 22], ['calm', 15], ['strange', 22], ['rival', 11]];

/** A run's whole map, made once at its start. r: the run's random (a seeded run makes the same map). */
export function makeRoute(cols: number, r: () => number, o: RouteOpts): Route {
  /* a map that misses one of its musts (a strange stop, a calm one, a rival before the end) is dealt again, with the same random */
  let R = deal1(cols, r, o); for (let i = 0; i < 30 && !musts(R); i++) R = deal1(cols, r, o); return R;
}
const musts = (R: Route) => R.cols < 2 || (R.nodes.some((n) => n.kind === 'strange') && R.nodes.some((n) => n.kind === 'calm') && R.nodes.some((n) => n.col === R.cols - 1 && n.kind === 'rival'));
function deal1(cols: number, r: () => number, o: RouteOpts): Route {
  const L = o.lanes ?? 3, nodes: RNode[] = [], byCol: RNode[][] = [], pick = <T,>(l: T[]) => l[Math.floor(r() * l.length)];
  const deal = (bar: NodeKind[]) => { const w = WEIGHT.filter(([k]) => !bar.includes(k)), sum = w.reduce((a, [, n]) => a + n, 0); let x = r() * sum; for (const [k, n] of w) if ((x -= n) < 0) return k; return w[0][0]; };
  const events = [...o.events].sort(() => r() - 0.5);
  /* round 153 (the stand-in: "Seas repeat in one run: Emu Bay, The Phosphate Shallows and The First Reefs each appear twice"): one stop for
   * each name a run, so a column has as many stops as it has names not yet used (fewer lanes where the age has fewer seas) */
  const used = new Set<string>(), nm = (x: Spot) => x.name ?? x.key;
  for (let c = 0; c < cols; c++) {
    const all = [...o.fill(c)].sort(() => r() - 0.5), seen = new Set<string>(), uniq = all.filter((x) => !used.has(nm(x)) && !seen.has(nm(x)) && !!seen.add(nm(x))), spots = uniq.length ? uniq : all.slice(0, 1);
    const want = c === 0 || r() < 0.6 ? L : L - 1, n = Math.max(1, Math.min(want, spots.length)), lanes = n >= L ? [...Array(L).keys()] : n === 1 ? [Math.floor(L / 2)] : ((o0) => Array.from({ length: n }, (_, i) => o0 + i))(Math.floor(r() * (L - n + 1))) /* round 153: stops sit side by side, so the column before and after can reach them all (top and bottom made two tracks that never met); round 160: any number of lanes, the same draw for three */;
    const bought = spots.filter((s) => s.bought), plain = spots.filter((s) => !s.bought), col: RNode[] = [];
    const withBought = bought.length > 0 && r() < 0.75, bLane = withBought ? pick(lanes) : -1;
    for (const lane of lanes) {
      const b = lane === bLane, s = b ? bought.shift()! : plain.shift() ?? bought.shift() ?? pick(spots), bar: NodeKind[] = []; used.add(nm(s));
      if (c === 0) bar.push('rival', 'calm'); if (col.some((x) => x.kind === 'strange')) bar.push('strange'); if (col.some((x) => x.kind === 'calm')) bar.push('calm'); if (col.some((x) => x.kind === 'rival')) bar.push('rival');
      const node: RNode = { id: nodes.length, col: c, lane, kind: b ? 'bought' : deal(bar), key: s.key, next: [] }; nodes.push(node); col.push(node);
    }
    /* the last column before the end always holds a rival to plan for, and never only rivals */
    if (c === cols - 1 && cols > 1 && !col.some((x) => x.kind === 'rival')) { const q = col.filter((x) => x.kind !== 'bought'); if (q.length > 1 || (q.length && col.length > 1)) pick(q).kind = 'rival'; }
    byCol.push(col);
  }
  /* every run has a strange stop and a calm one somewhere past the first column, or the map has nothing to plan around */
  for (const want of ['strange', 'calm'] as NodeKind[]) if (cols > 1 && !nodes.some((x) => x.kind === want)) { const q = nodes.filter((x) => x.col > 0 && x.kind === 'way' || (x.col > 0 && x.kind === 'danger')); if (q.length) pick(q).kind = want; }
  for (const x of nodes) if (x.kind === 'strange') x.ev = events.length ? events.shift() : o.events[x.id % Math.max(1, o.events.length)];
  /* the paths: each stop to the stops beside it in the next column; none cross; every stop can be reached, and every stop leads on */
  for (let c = 0; c + 1 < cols; c++) {
    const A = byCol[c], B = byCol[c + 1];
    for (const a of A) for (const b of B) if (Math.abs(a.lane - b.lane) <= 1) a.next.push(b.id);
    for (const a of A) if (!a.next.length) a.next.push([...B].sort((p, q) => Math.abs(p.lane - a.lane) - Math.abs(q.lane - a.lane))[0].id);
    for (const b of B) if (!A.some((a) => a.next.includes(b.id))) [...A].sort((p, q) => Math.abs(p.lane - b.lane) - Math.abs(q.lane - b.lane))[0].next.push(b.id);
    const lane = (id: number) => nodes[id].lane, ins = (id: number) => A.filter((a) => a.next.includes(id)).length;
    for (const a of A) for (const a2 of A) if (a.lane < a2.lane) for (const t of [...a.next]) for (const t2 of [...a2.next]) if (lane(t) > lane(t2) && a.next.includes(t) && a2.next.includes(t2)) {
      if (a.next.length > 1 && ins(t) > 1) a.next.splice(a.next.indexOf(t), 1); else if (a2.next.length > 1 && ins(t2) > 1) a2.next.splice(a2.next.indexOf(t2), 1); }
    /* a few joins left out, so paths differ: never one that leaves a stop with no way on or no way in */
    for (const a of A) for (const t of [...a.next]) if (a.next.length > 2 && ins(t) > 1 && r() < 0.35) a.next.splice(a.next.indexOf(t), 1) /* a stop keeps two ways on where it has them: one is no choice */;
    for (const a of A) a.next.sort((p, q) => lane(p) - lane(q));
  }
  return { nodes, cols, lanes: L, path: [] };
}
export const here = (R: Route): RNode | null => (R.path.length ? R.nodes[R.path[R.path.length - 1]] : null);
/** The stops the player can go to next: the first column at the start, then those joined to where they are. */
export const choices = (R: Route): RNode[] => { const h = here(R); return h ? h.next.map((i) => R.nodes[i]) : R.nodes.filter((x) => x.col === 0); };
/** Every stop still reachable from here. */
export function reach(R: Route): Set<number> { const out = new Set<number>(), todo = choices(R).map((x) => x.id); while (todo.length) { const i = todo.pop()!; if (out.has(i)) continue; out.add(i); todo.push(...R.nodes[i].next); } return out; }
export function take(R: Route, id: number): RNode { if (!choices(R).some((x) => x.id === id)) throw new Error('not a way on from here: ' + id); R.path.push(id); return R.nodes[id]; }
/** The route is done: the last column is behind. */
export const done = (R: Route) => !!here(R) && here(R)!.col >= R.cols - 1;

/** How a game draws its map: art(n) the face picture's url, label(n) the stop's name; start and end are the run's two fixed ends. */
export interface MapLook { game: 'c' | 's'; label: (n: RNode) => string; /** round 160: the short words on a stop an earlier choice left (routeev.ts MARKS) */ mark?: (n: RNode) => string; start: { name: string; art: string }; end: { name: string; art: string }; pick: boolean }
const glyph = (k: NodeKind) => `<svg class="rg" viewBox="0 0 24 24" aria-hidden="true"><path d="${KIND_LOOK[k].glyph}"/></svg>`;
export const kindBadge = (k: NodeKind) => `<span class="rbadge" style="--k:${KIND_LOOK[k].color}">${glyph(k)}</span>`;
/** The map, as HTML: columns left to right, the start and the end at the two sides, lines between stops (the path taken lit, the ways still
 *  open bright, the rest dim). Stops the player can go to now are buttons (class can); the rest are shown, not pressed. */
export function mapHtml(R: Route, M: MapLook): string {
  /* round 160 (the stand-in: "at 1024x768, every stop name and icon in both games' maps is readable with no overlap"): no more wobble off a stop's
   * lane (it pushed neighbours into each other); the map is as tall as its lanes need (style.css, --lanes) */
  const C = R.cols + 2, X = (col: number) => ((col + 1.5) / C) * 100, Y = (n: RNode) => ((n.lane + 0.5) / R.lanes) * 100;
  const H = here(R), can = new Set(choices(R).map((x) => x.id)), open = reach(R), on = new Set(R.path), sx = X(-1), ex = X(R.cols);
  const line = (x1: number, y1: number, x2: number, y2: number, cls: string) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}" vector-effect="non-scaling-stroke"/>`;
  let svg = '';
  for (const n of R.nodes) {
    if (n.col === 0) svg += line(sx, 50, X(0), Y(n), on.has(n.id) ? 'took' : !H ? 'open' : 'dim');
    if (n.col === R.cols - 1) svg += line(X(n.col), Y(n), ex, 50, on.has(n.id) ? 'open' : open.has(n.id) ? 'open' : 'dim');
    for (const t of n.next) { const m = R.nodes[t], took = on.has(n.id) && on.has(t), live = (on.has(n.id) && H?.id === n.id && can.has(t)) || (open.has(n.id) && open.has(t)); svg += line(X(n.col), Y(n), X(m.col), Y(m), took ? 'took' : live ? 'open' : 'dim'); }
  }
  const node = (n: RNode) => { const st = on.has(n.id) ? (H?.id === n.id ? 'here' : 'past') : can.has(n.id) && M.pick ? 'can' : open.has(n.id) ? 'ahead' : 'gone';
    const tag = st === 'can' ? 'button' : 'div';
    return `<${tag} class="rn ${st} k-${n.kind}" data-n="${n.id}" style="left:${X(n.col)}%;top:${Y(n)}%;--k:${KIND_LOOK[n.kind].color}"><span class="rface"><img src="art/rt_${M.game}_${n.kind}.webp" alt=""></span>${kindBadge(n.kind)}<small>${M.label(n)}</small>${n.mark && M.mark ? `<em class="rmark">${M.mark(n)}</em>` : ''}${st === 'here' ? '<em class="rhere">You</em>' : ''}</${tag}>`; };
  const end = (x: number, e: { name: string; art: string }, cls: string) => `<div class="rn rend ${cls}" style="left:${x}%;top:50%"><span class="rface"><img src="${e.art}" alt=""></span><small>${e.name}</small>${cls === 'start' && !H ? '<em class="rhere">You</em>' : ''}</div>`;
  return `<div class="rmap g-${M.game}" style="--cols:${C};--lanes:${R.lanes}"><svg class="rlines" viewBox="0 0 100 100" preserveAspectRatio="none">${svg}</svg>${end(sx, M.start, 'start')}${R.nodes.map(node).join('')}${end(ex, M.end, 'end')}</div>`;
}
