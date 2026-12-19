/** The editor, between generations: drag parts onto the body, pull them off, wheel to turn a part or to fatten the body. */
import { BEAST, PART, PARTS, PartKey, PLAN, TIERS } from './data';
import { capacity, clamp, cloneGenome, Genome, genomeCost, girthAt, Placed, Sim, skin, stats, Stats } from './sim';
import { drawBody, drawPart, icon, pic, straight } from './draw';
import { sfx } from './audio';

const $ = (id: string) => document.getElementById(id)!;
export class Editor {
  g!: Genome; from!: Genome; s!: Sim; open = false; drag: { p: Placed; isNew: boolean } | null = null; mx = 0; my = 0; hover = -1; time = 0; seen = new Set<PartKey>(); done: (g: Genome) => void = () => {}; info: PartKey | null = null; flash = 0;
  constructor(readonly cv: HTMLCanvasElement) {
    cv.addEventListener('pointermove', (e) => { this.at(e); });
    cv.addEventListener('pointerdown', (e) => { this.at(e); if (this.hover < 0) return; const p = this.g.parts[this.hover]; if (e.button === 2) { this.g.parts.splice(this.hover, 1); sfx.snap(); this.refresh(); return; } this.g.parts.splice(this.hover, 1); this.drag = { p, isNew: false }; this.show(p.k); sfx.ui(); this.refresh(); });
    addEventListener('pointermove', (e) => { if (this.open && this.drag) this.at(e); });
    addEventListener('pointerup', () => { if (this.open && this.drag) this.drop(); });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('wheel', (e) => { e.preventDefault(); if (!this.open) return; const d = -Math.sign(e.deltaY); if (this.drag) { this.drag.p.rot += d * 0.14; return; } if (this.hover >= 0) { this.g.parts[this.hover].rot += d * 0.14; return; } const q = this.spot(); if (q && q.near < 20) { const i = Math.round(clamp(q.s, 0, 1) * 4); this.g.girth[i] = clamp(this.g.girth[i] + d * 0.06, 0.6, 1.6); this.refresh(); } }, { passive: false });
    ($('ed-hue') as HTMLInputElement).oninput = (e) => { this.g.hue = +(e.target as HTMLInputElement).value; };
    ($('ed-len') as HTMLInputElement).oninput = (e) => { this.g.len = +(e.target as HTMLInputElement).value / 100; this.refresh(); };
    $('ed-undo').onclick = () => { this.g = cloneGenome(this.from); this.sliders(); this.refresh(); sfx.ui(); };
    $('ed-go').onclick = () => { if (this.problem()) return; this.close(); this.done(this.g); };
  }
  begin(s: Sim, done: (g: Genome) => void) { this.s = s; this.g = cloneGenome(s.me.g); this.from = cloneGenome(s.me.g); this.done = done; this.open = true; this.drag = null; this.info = null; $('editor').hidden = false; this.sliders(); this.cards(); this.refresh(); $('ed-title').textContent = `Generation ${s.gen + 1}`; $('ed-sub').textContent = `${PLAN[this.g.plan].name}, ${PLAN[this.g.plan].perk.toLowerCase()}`; this.show(null); }
  close() { this.open = false; $('editor').hidden = true; s0(this.s.parts).forEach((p) => this.seen.add(p)); }
  sliders() { ($('ed-hue') as HTMLInputElement).value = String(this.g.hue); ($('ed-len') as HTMLInputElement).value = String(Math.round(this.g.len * 100)); }
  left() { return this.s.dna - genomeCost(this.g) + genomeCost(this.from) - (this.drag ? 0 : 0); }
  problem() { if (!this.g.parts.some((p) => PART[p.k].group === 'Mouths')) return 'It has no mouth. It would starve.'; if (this.g.parts.length > capacity(this.s.tier)) return 'Too many parts for a body this size.'; return ''; }

  cards() {
    const box = $('ed-parts'); box.innerHTML = '';
    for (const grp of ['Mouths', 'Senses', 'Movement', 'Weapons and armor'] as const) {
      const h = document.createElement('h3'); h.textContent = grp; box.append(h); const row = document.createElement('div'); row.className = 'row'; box.append(row);
      for (const p of PARTS.filter((x) => x.group === grp)) {
        const have = this.s.parts.has(p.key), b = document.createElement('button'); b.className = 'card' + (have ? '' : ' locked') + (have && !this.seen.has(p.key) && this.s.gen > 1 ? ' new' : ''); b.dataset.k = p.key; b.setAttribute('aria-label', have ? `${p.name}, ${p.cost} DNA` : 'Unknown part');
        const c = document.createElement('canvas'); c.width = c.height = 112; const x = c.getContext('2d')!; x.translate(56, 56); if (!have) x.filter = 'brightness(0) invert(.75) opacity(.34)'; icon(x, p.key, 72); b.append(c); const t = document.createElement('span'); t.textContent = have ? String(p.cost) : '?'; b.append(t); row.append(b);
        b.onpointerenter = () => this.show(p.key);
        b.onpointerdown = (e) => { e.preventDefault(); this.at(e); if (!have) return; if (p.cost > this.left()) { this.say(`That costs ${p.cost} DNA. You have ${Math.floor(this.left())}.`); return; } if (this.g.parts.length >= capacity(this.s.tier)) { this.say('No room for another part. Pull one off, or grow.'); return; } this.drag = { p: { k: p.key, s: 0.5, side: -1, rot: 0, size: 1 }, isNew: true }; sfx.ui(); };
      }
    }
  }
  show(k: PartKey | null) {
    this.info = k; const el = $('ed-info'); if (!k) { el.innerHTML = '<p>Drag a part onto the body. Drag it off to get its DNA back.</p><p>Wheel over a part turns it. Wheel over the body makes it fatter or thinner there: more health, less speed.</p>'; return; }
    const p = PART[k], have = this.s.parts.has(k), T = TIERS[this.s.tier], who = [...new Set([...T.small, ...T.peers, ...T.hunters, T.apex, ...T.fixed])].filter((i) => BEAST[i].parts.includes(k)).map((i) => BEAST[i].name);
    el.innerHTML = have ? `<h4>${p.name} <b>${p.cost} DNA</b></h4><p>${p.does}</p><p class="sci">${p.science}</p>` : `<h4>Unknown part</h4><p>${who.length ? 'Carried in these waters by ' + who.slice(0, 4).join(', ') + '. Kill one and eat what it drops.' : 'Nothing in these waters carries it. Watch for carcasses sinking from above.'}</p>`;
  }
  say(t: string) { $('ed-warn').textContent = t; this.flash = 2.5; }
  refresh() {
    const a = stats(this.from, this.s.tier), b = stats(this.g, this.s.tier), L = this.left(); $('ed-dna').textContent = String(Math.floor(L)); const cap = capacity(this.s.tier); $('ed-cap').textContent = `${this.g.parts.length} of ${cap} parts`;
    const bite = (g: Genome, s: Stats) => g.parts.reduce((n, p) => n + ({ grasp: 3.2, cone: 2.7, probo: 3 } as Record<string, number>)[p.k] * s.bite || n, 0);
    const rows: [string, number, number, number, string?][] = [['Speed', a.speed, b.speed, 330], ['Turning', a.turn, b.turn, 5], ['Health', a.hp, b.hp, 20], ['Sight', a.sight, b.sight, 900], ['Bite', bite(this.from, a), bite(this.g, b), 14], ['Spines', a.spines, b.spines, 8], ['Armor', a.plates, b.plates, 6], ['Breath', a.breathBack, b.breathBack, 0.5]];
    $('ed-stats').innerHTML = rows.map(([n, x, y, m]) => `<div class="st"><span>${n}</span><i><u style="width:${clamp(Math.min(x, y) / m * 100, 0, 100)}%"></u><em class="${y >= x ? 'up' : 'down'}" style="width:${clamp(Math.abs(y - x) / m * 100, 0, 100)}%"></em></i></div>`).join('') + `<div class="eats">${b.plant && b.meat ? 'Eats plants and meat' : b.plant ? 'Eats plants only' : b.meat ? 'Eats meat only' : 'Cannot eat'}</div>`;
    const why = this.problem(); ($('ed-go') as HTMLButtonElement).disabled = !!why; if (why) { $('ed-warn').textContent = why; this.flash = 99; } else if (this.flash > 50) this.flash = 0;
    document.querySelectorAll<HTMLElement>('#ed-parts .card').forEach((c) => { const k = c.dataset.k as PartKey; c.classList.toggle('dear', this.s.parts.has(k) && PART[k].cost > L); });
  }

  geo() { const W = this.cv.width, H = this.cv.height, L = Math.min(W * 0.36, H * 0.62) * this.g.len; return { cx: W * 0.505, cy: H * 0.47, L }; }
  at(e: PointerEvent) {
    const r = this.cv.getBoundingClientRect(); this.mx = (e.clientX - r.left) * this.cv.width / r.width; this.my = (e.clientY - r.top) * this.cv.height / r.height; if (!this.open || this.drag) return;
    const { cx, cy, L } = this.geo(); let best = L * 0.085; this.hover = -1;
    this.g.parts.forEach((p, i) => { const tip = p.k === 'tail' && p.s < 0.12, off = tip ? 0 : skin(this.g, this.s.tier, p.s, p.side) * L * 0.86 + L * (['spine', 'eye', 'feeler'].includes(p.k) ? 0.08 : 0.03); const front = ['grasp', 'probo', 'comb', 'feeler'].includes(p.k) ? L * 0.08 : p.k === 'tail' || p.k === 'gill' || p.k === 'siphon' ? -L * 0.1 : 0, d = Math.hypot(cx - L / 2 + p.s * L + front - this.mx, cy + p.side * off - this.my); if (d < best) { best = d; this.hover = i; } });
    if (this.hover >= 0 && this.info !== this.g.parts[this.hover].k) this.show(this.g.parts[this.hover].k);
    this.cv.style.cursor = this.hover >= 0 ? 'grab' : 'default';
  }
  /** Where on the skin the pointer is, if it is near the body. */
  spot(): { s: number; side: -1 | 1; near: number } | null { const { cx, cy, L } = this.geo(), s = (this.mx - (cx - L / 2)) / L; if (s < -0.16 || s > 1.16) return null; const side = this.my < cy ? -1 : 1, e = skin(this.g, this.s.tier, s, side) * L, d = Math.abs(this.my - cy) - e; return d > L * 0.24 ? null : { s: clamp(s, 0.02, 0.99), side, near: d }; }
  drop() {
    const d = this.drag!; this.drag = null; const q = this.spot();
    if (q) { d.p.s = q.s; d.p.side = q.side; this.g.parts.push(d.p); sfx.snap(); } else sfx.ui(); this.refresh();
  }
  draw(dt: number) {
    this.time += dt; const c = this.cv.getContext('2d')!, W = this.cv.width, H = this.cv.height, { cx, cy, L } = this.geo(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingQuality = 'high';
    const bg = pic('bg_nest') ?? pic('bg_' + TIERS[this.s.tier].bg); if (bg) { const k = Math.max(W / bg.naturalWidth, H / bg.naturalHeight); c.drawImage(bg, (W - bg.naturalWidth * k) / 2, (H - bg.naturalHeight * k) / 2, bg.naturalWidth * k, bg.naturalHeight * k); }
    const g = c.createRadialGradient(cx, cy, L * 0.25, cx, cy, W * 0.6); g.addColorStop(0, 'rgba(4,26,32,.25)'); g.addColorStop(1, 'rgba(2,10,14,.93)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const view = cloneGenome(this.g); let ghost: Placed | null = null;
    if (this.drag) { const q = this.spot(); if (q) { this.drag.p.s = q.s; this.drag.p.side = q.side; view.parts.push(this.drag.p); } else ghost = this.drag.p; }
    const pose = straight(view, cx, cy, L / view.len, this.time * 2.2); pose.amp = 0.004; drawBody(c, pose, this.s.tier, this.drag ? (ghost ? -1 : view.parts.length - 1) : this.hover);
    if (!this.drag && this.hover < 0) { const q = this.spot(); if (q && q.near < 20) { const i = Math.round(q.s * 4), x = cx - L / 2 + i / 4 * L, e = L * 0.14 * girthAt(this.g, i / 4); c.strokeStyle = 'rgba(255,233,168,.8)'; c.lineWidth = 2; c.setLineDash([5, 6]); c.beginPath(); c.moveTo(x, cy - e); c.lineTo(x, cy + e); c.stroke(); c.setLineDash([]); } }
    if (ghost) { c.save(); c.translate(this.mx, this.my); c.globalAlpha = 0.85; drawPart(c, { ...ghost, side: -1, s: 0.5 }, L, '#d9c3a4', { phase: this.time * 2, bite: 0 }); c.restore(); }
    // The bar under it is its real size now.
    const cm = this.s.cm(); c.strokeStyle = 'rgba(232,220,192,.6)'; c.lineWidth = 2; const y = cy + L * 0.36; c.beginPath(); c.moveTo(cx - L / 2, y - 6); c.lineTo(cx - L / 2, y + 6); c.moveTo(cx - L / 2, y); c.lineTo(cx + L / 2, y); c.moveTo(cx + L / 2, y - 6); c.lineTo(cx + L / 2, y + 6); c.stroke(); c.fillStyle = '#e8dcc0'; c.textAlign = 'center'; c.font = `500 ${Math.round(H * 0.018)}px Bahnschrift, "Segoe UI", sans-serif`; c.fillText(size(cm * this.g.len), cx, y + H * 0.035);
    if (this.flash > 0) { this.flash -= dt; $('ed-warn').style.opacity = String(Math.min(1, this.flash)); } else $('ed-warn').style.opacity = '0';
  }
}
const s0 = (s: Set<PartKey>) => [...s];
export const size = (cm: number) => cm < 1 ? `${(cm * 10).toFixed(1)} mm` : `${cm.toFixed(1)} cm`;
