/**
 * The editor, between generations. The body is an oval with sockets along its back and belly and one at each end. Drag a part to a socket, wheel
 * over it to change its size (a bigger one covers more sockets), drag it off for its DNA back. The round handles in the body make it fatter or
 * thinner there; the end of the ruler makes it longer.
 */
import { ANSWER, AnswerKey, BEAST, costOf, GROUPS, KITS, kitsOf, MEMORY, PART, PARTS, PartKey, Placed, PLAN, SCALE, SIZES } from './data';
import { addPart, began, biteRate, clamp, cloneGenome, fits, Genome, genomeCost, girthAt, oval, refuses, room, settle, Sim, skin, sockets, socketS, spotFor, stats, taken, works } from './sim';
import { drawBeast, drawBody, drawPart, icon, pic, straight } from './draw';
import { sfx } from './audio';

const $ = (id: string) => document.getElementById(id)!;
/** Where a clicked card puts its part if the player does not drag it. */
const HOME: Partial<Record<PartKey, [number, -1 | 0 | 1]>> = { tail: [0, 0], flagellum: [0, 0], eye: [0.85, -1], lens: [0.85, -1], spot: [0.85, -1], feeler: [0.95, -1], leg: [0.5, 1], bristle: [0.5, 1], gnath: [0.8, 1], flaps: [0.5, 1], siphon: [0.25, 1], gill: [0.65, 1], gut: [0.5, 1], heart: [0.6, 1], cilia: [0.4, 1], rasp: [0.95, 1], ribbon: [0.4, -1], stalk: [0.85, -1], lateral: [0.5, -1], glow: [0.8, -1], paddle: [0.3, 1], chamber: [0.4, -1], enroll: [0.45, -1], helmet: [0.85, -1], ink: [0.2, 1], pouch: [0.45, 1] };
const OUT: Partial<Record<PartKey, number>> = { spine: 0.11, feeler: 0.1, eye: 0.06, lens: 0.04, leg: 0.09, bristle: 0.08, flaps: 0.08, gnath: 0.05, ribbon: 0.04, stalk: 0.12, paddle: 0.13, chamber: 0.12, enroll: 0.03, pouch: 0.06, glow: 0.04 };

export class Editor {
  g!: Genome; from!: Genome; s!: Sim; open = false; drag: { p: Placed; isNew: boolean; x: number; y: number; moved: boolean } | null = null; grip: { i: number; y: number; was: number } | 'len' | null = null;
  mx = 0; my = 0; hover = -1; sel = -1; time = 0; seen = new Set<PartKey>(); done: (g: Genome) => void = () => {}; info: PartKey | null = null; flash = 0; morph = 0; lit = ''; news: { up?: AnswerKey; down?: AnswerKey } | null = null;
  constructor(readonly cv: HTMLCanvasElement) {
    cv.addEventListener('pointermove', (e) => this.at(e));
    cv.addEventListener('pointerdown', (e) => {
      this.at(e); if (this.hover < 0) { this.pick(-1); const h = this.handle(); if (h !== null) { this.grip = h === 'len' ? 'len' : { i: h, y: this.my, was: this.g.girth[h] }; } return; }
      const p = this.g.parts[this.hover]; if (e.button === 2) { this.off(this.hover); return; }
      this.g.parts.splice(this.hover, 1); this.drag = { p, isNew: false, x: this.mx, y: this.my, moved: false }; this.show(p.k, p.size); this.pick(-1); sfx.ui(); this.refresh();
    });
    addEventListener('pointermove', (e) => { if (this.open && (this.drag || this.grip)) this.at(e); });
    addEventListener('pointerup', () => { if (!this.open) return; this.grip = null; if (this.drag) this.drop(); });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('wheel', (e) => { if (!this.open || (e.target !== cv && !this.drag)) return; const d = -Math.sign(e.deltaY); if (this.drag) { this.resize(this.drag.p, d, -1); return; } if (this.hover >= 0) { this.resize(this.g.parts[this.hover], d, this.hover); return; } const i = this.station(); if (i >= 0) this.fatten(i, this.g.girth[i] + d * 0.06); }, { passive: true });
    ($('ed-hue') as HTMLInputElement).oninput = (e) => { this.g.hue = +(e.target as HTMLInputElement).value; };
    ($('ed-len') as HTMLInputElement).oninput = (e) => this.stretch(+(e.target as HTMLInputElement).value / 100);
    $('ed-undo').onclick = () => { this.g = cloneGenome(this.from); this.pick(-1); this.sliders(); this.refresh(); sfx.ui(); };
    $('ed-go').onclick = () => { if (this.problem()) return; this.close(); this.done(this.g); };
    const t = (id: string, go: (p: Placed, i: number) => void) => { $(id).onclick = () => { const p = this.g.parts[this.sel]; if (p) go(p, this.sel); }; };
    t('tb-less', (p, i) => this.resize(p, -1, i)); t('tb-more', (p, i) => this.resize(p, 1, i)); t('tb-left', (p) => { p.rot -= 0.2; sfx.ui(); }); t('tb-right', (p) => { p.rot += 0.2; sfx.ui(); }); t('tb-copy', (p) => this.copy(p)); t('tb-off', (_p, i) => this.off(i));
  }
  begin(s: Sim, done: (g: Genome) => void) {
    this.s = s; this.from = oval(s.me.g, s.tier); this.g = cloneGenome(this.from); this.done = done; this.open = true; this.drag = this.grip = null; this.sel = this.hover = -1; this.info = null; this.flash = 0; this.morph = s.me.g.first ? 2.4 : 0; $('editor').hidden = false;
    this.sliders(); this.cards(); this.refresh(); $('ed-title').textContent = s.me.g.first ? 'The first change' : `Generation ${s.gen + 1}`;
    $('ed-sub').textContent = s.me.g.first ? `Your line leaves ${began(this.g).name} behind. From here its body is yours to build.` : `${PLAN[this.g.plan].kin} line. ${PLAN[this.g.plan].perk}.`; this.show(null); this.pick(-1); this.sea(); this.kits();
  }
  /** What the sea has grown against this line, newest first: the thing to design for. */
  sea() {
    const el = $('ed-sea'), a = this.s.answers, n = this.news; this.news = null; el.innerHTML = '';
    const add = (k: AnswerKey, cls: string, text: string) => { const A = ANSWER[k], d = document.createElement('div'); d.className = cls; const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d')!; x.translate(48, 48); icon(x, A.icon, 74); d.append(c); d.insertAdjacentHTML('beforeend', text); el.append(d); };
    const lv = (k: AnswerKey) => '<i class="lv">' + '●'.repeat(this.s.has(k)) + '○'.repeat(3 - this.s.has(k)) + '</i>';
    if (n?.up) { const A = ANSWER[n.up]; add(n.up, 'new', `<div><b>${A.now} ${lv(n.up)}</b><p>${A.why} <em>${A.beat}</em></p></div>`); } if (n?.down) add(n.down, 'old', `<div><b>${ANSWER[n.down].name} ${a[n.down] ? lv(n.down) : 'gone'}</b><p>${ANSWER[n.down].gone}</p></div>`);
    for (const k of Object.keys(a) as AnswerKey[]) if (k !== n?.up && k !== n?.down) add(k, '', `<div title="${ANSWER[k].beat}"><b>${ANSWER[k].name} ${lv(k)}</b></div>`);
  }
  /** Parts that do more together. Lit when the body has them. */
  kits() {
    const box = $('ed-kits'); box.innerHTML = ''; const on = kitsOf(this.g.parts); for (const k of KITS) {
      const d = document.createElement('button'); d.className = 'kit' + (on.has(k.key) ? ' on' : ''); const worn = (p: PartKey) => this.g.parts.some((q) => q.k === p), best = k.need.map((g) => g.find(worn) ?? g.find((p) => this.s.parts.has(p)) ?? g[0]);
      const c = document.createElement('canvas'); c.width = 74 * best.length; c.height = 74; const x = c.getContext('2d')!; best.forEach((p, i) => { x.save(); x.translate(37 + 74 * i, 37); if (!this.s.parts.has(p)) x.filter = 'brightness(0) invert(.75) opacity(.34)'; else if (!worn(p)) x.globalAlpha = 0.5; icon(x, p, 60); x.restore(); }); d.append(c); d.insertAdjacentHTML('beforeend', `<b>${k.name}</b>`); box.append(d);
      d.onpointerenter = () => { this.info = null; $('ed-info').innerHTML = `<h4>${k.name}</h4><p>${k.does}</p><p class="dimmer">Needs ${k.need.map((g) => g.map((p) => this.s.parts.has(p) ? PART[p].name.toLowerCase() : '<b class="weak">' + PART[p].name.toLowerCase() + '</b>').join(' or ')).join(', and ')} on the body.${on.has(k.key) ? ' <b>Working now.</b>' : ''}</p>`; };
    }
  }
  close() { this.open = false; this.lit = ''; $('editor').hidden = true; [...this.s.parts].forEach((p) => this.seen.add(p)); }
  sliders() { ($('ed-hue') as HTMLInputElement).value = String(this.g.hue); ($('ed-len') as HTMLInputElement).value = String(Math.round(this.g.len * 100)); }
  left() { return this.s.dna - genomeCost(this.g) + genomeCost(this.from); }
  problem() { return this.g.parts.some((p) => PART[p.k].group === 'Mouths') ? '' : 'It has no mouth. It would starve.'; }

  // ── Changing things ────────────────────────────────────────────────────────
  /** One size up or down. i is its place in the body, or -1 while it is in the hand. */
  resize(p: Placed, d: number, i: number) {
    const size = clamp(p.size + d, 1, 4); if (size === p.size) return; const more = costOf(p.k, size) - (i < 0 ? 0 : costOf(p.k, p.size));
    if (d > 0 && more > this.left()) { this.say(`${SIZES[size]} ${PART[p.k].name.toLowerCase()}: you need ${more} DNA and have ${Math.floor(this.left())}.`); return; }
    if (i >= 0 && p.side) {
      // Its neighbours may shuffle along to make room.
      const t = cloneGenome(this.g); t.parts[i].size = size; if (!fits(t, this.s.tier)) { this.say('No free socket left on that side. Make something else smaller, or the body longer.'); return; } settle(t, this.s.tier); this.g = t;
    } else p.size = size;
    sfx.snap(); this.show(p.k, size); this.refresh();
  }
  off(i: number) { this.g.parts.splice(i, 1); this.pick(-1); this.hover = -1; sfx.snap(); this.refresh(); }
  copy(p: Placed) {
    const c = costOf(p.k, p.size); if (c > this.left()) { this.say(`Another costs ${c} DNA. You have ${Math.floor(this.left())}.`); return; } const side = p.side || (PART[p.k].belly ? 1 : -1), T = this.s.tier;
    if (!addPart(this.g, T, p.k, p.size, p.s, side) && !addPart(this.g, T, p.k, p.size, p.s, (PART[p.k].belly ? 1 : -side) as 1 | -1)) { this.say('No room for another that size.'); return; } this.g.parts[this.g.parts.length - 1].rot = p.rot; sfx.snap(); this.refresh();
  }
  fatten(i: number, v: number) { this.g.girth[i] = clamp(v, 0.55, 1.75); this.refresh(); }
  stretch(v: number) { const t = cloneGenome(this.g); t.len = clamp(v, 0.7, 1.5); if (!fits(t, this.s.tier)) { this.say('A shorter body has fewer sockets than you are using.'); this.sliders(); return; } const n = sockets(this.g, this.s.tier); if (sockets(t, this.s.tier) !== n) settle(t, this.s.tier); this.g = t; this.sliders(); this.refresh(); }
  pick(i: number) { this.sel = i; $('ed-tool').hidden = i < 0; }

  // ── Panels ─────────────────────────────────────────────────────────────────
  cards() {
    const gone = this.s.kinds >= this.s.memory ? this.s.fading() : undefined; $('ed-mem').innerHTML = gone ? `Your line is full. The next new part replaces <b>${PART[gone].name}</b>, the longest unused.` : `Your line remembers ${Math.min(this.s.kinds, this.s.memory)} of ${this.s.memory} kinds of part.`;
    const box = $('ed-parts'); box.innerHTML = '';
    for (const grp of GROUPS) {
      const h = document.createElement('h3'); h.textContent = grp; box.append(h); const row = document.createElement('div'); row.className = 'row'; box.append(row);
      for (const p of PARTS.filter((x) => x.group === grp)) {
        const have = this.s.parts.has(p.key), b = document.createElement('button'); b.className = 'card' + (have ? '' : ' locked') + (p.key === gone ? ' fading' : '') + (have && !this.seen.has(p.key) && this.s.gen > 1 ? ' new' : ''); b.dataset.k = p.key; b.setAttribute('aria-label', have ? `${p.name}, ${p.cost} DNA` : 'Unknown part');
        const c = document.createElement('canvas'); c.width = c.height = 112; const x = c.getContext('2d')!; x.translate(56, 56); if (!have) x.filter = 'brightness(0) invert(.75) opacity(.34)'; icon(x, p.key, 84); b.append(c); const t = document.createElement('span'); t.textContent = have ? String(p.cost) : '?'; b.append(t); row.append(b);
        b.onpointerenter = () => { if (!this.drag) this.show(p.key); };
        b.onpointerdown = (e) => { e.preventDefault(); this.at(e); if (!have) return; if (p.cost > this.left()) { this.say(`That costs ${p.cost} DNA. You have ${Math.floor(this.left())}.`); return; } this.pick(-1); this.drag = { p: { k: p.key, s: 0.5, side: -1, rot: 0, size: 1 }, isNew: true, x: this.mx, y: this.my, moved: false }; this.show(p.key, 1); sfx.ui(); };
      }
    }
  }
  show(k: PartKey | null, size = 0) {
    this.info = k; const el = $('ed-info'); if (!k) { el.innerHTML = '<p><b>Drag</b> a part to a socket. Drag it off to get its DNA back.</p><p><b>Wheel</b> over a part to change its size. A bigger part covers more sockets. Small ones give more for the room they take, so you can crowd them in.</p><p><b>Click</b> a part to turn it or copy it. Pull the dots in the body to fatten or thin it, and the ruler to make it longer.</p>'; return; }
    const p = PART[k], T = this.s.T, who = [...new Set([...T.small, ...T.peers, ...T.hunters, this.s.giant, ...T.fixed])].filter((i) => BEAST[i].parts.includes(k)).map((i) => BEAST[i].name), w = works(k, this.s.tier);
    el.innerHTML = this.s.parts.has(k) ? `<h4>${size ? SIZES[size] + ' ' + p.name.toLowerCase() : p.name} <b>${size ? costOf(k, size) : p.cost} DNA</b></h4><p>${p.does}</p><p class="dimmer">${p.where}${w < 0.995 ? ` <b class="${w < 0.6 ? 'weak' : ''}">At your size it works at ${Math.round(w * 100)}%.</b>` : ''}</p><p class="sci">${p.science}</p>` : `<h4>Unknown part</h4><p>${who.length ? 'Carried in these waters by ' + who.slice(0, 4).join(', ') + '. Kill one, and eat what it drops.' : 'Nothing in these waters carries it. Watch for carcasses sinking from above.'}</p>`;
  }
  say(t: string) { $('ed-warn').textContent = t; this.flash = 3.5; }
  refresh() {
    const lit = this.g.parts.map((p) => p.k).sort().join(); if (lit !== this.lit) { const had = kitsOf(this.lit.split(',').filter(Boolean).map((k) => ({ k: k as PartKey, s: 0, side: 0, size: 1, rot: 0 }))), now = kitsOf(this.g.parts); if (this.lit && [...now].some((k) => !had.has(k))) sfx.part(); this.lit = lit; this.kits(); }
    const T = this.s.tier, a = this.s.stat(this.s.me.g), b = this.s.stat(this.g), L = this.left(), r = room(this.g, T); $('ed-dna').textContent = String(Math.floor(L)); $('ed-cap').textContent = `${r.used} of ${r.all} sockets used`;
    const rows: [string, number, number, number][] = [['Speed', a.speed, b.speed, 330], ['Floor speed', a.speed + a.floor, b.speed + b.floor, 400], ['Turning', a.turn, b.turn, 5], ['Health', a.hp, b.hp, 24], ['Sight', a.sight, b.sight, 900], ['Bite', biteRate(this.s.me.g, T, a), biteRate(this.g, T, b), 16], ['Spines', a.spines, b.spines, 12], ['Armor', a.plates, b.plates, 9], ['Dodging', a.slip + a.flinch, b.slip + b.flinch, 0.8], ['Breath', a.breathBack, b.breathBack, 0.45], ['Food value', a.food, b.food, 1.7]];
    $('ed-stats').innerHTML = rows.map(([n, x, y, m]) => `<div class="st"><span>${n}</span><i><u style="width:${clamp(Math.min(x, y) / m * 100, 0, 100)}%"></u><em class="${y >= x ? 'up' : 'down'}" style="width:${clamp(Math.abs(y - x) / m * 100, 0, 100)}%"></em></i></div>`).join('') + `<div class="eats">${b.plant && b.meat ? b.hunts ? 'Eats plants and meat' : 'Eats plants and scraps' : b.plant ? 'Eats plants only' : b.meat ? 'Eats meat only' : 'Cannot eat'}</div>`;
    const why = this.problem(); ($('ed-go') as HTMLButtonElement).disabled = !!why; if (why) { $('ed-warn').textContent = why; this.flash = 99; } else if (this.flash > 50) this.flash = 0;
    document.querySelectorAll<HTMLElement>('#ed-parts .card').forEach((c) => { const k = c.dataset.k as PartKey; c.classList.toggle('dear', this.s.parts.has(k) && PART[k].cost > L); });
  }

  // ── Where things are on the screen ─────────────────────────────────────────
  geo() { const W = this.cv.width, H = this.cv.height, U = Math.min(W * 0.31, H * 0.56); return { cx: W * 0.515, cy: H * 0.47, U, L: U * this.g.len }; }
  /** The middle of a part as drawn. */
  pos(p: Placed) { const { cx, cy, L, U } = this.geo(), k = U * SCALE[p.size], organ = PART[p.k].group === 'Organs' && p.k !== 'gill'; if (!p.side) return { x: cx - L / 2 + p.s * L + (p.s > 0.5 ? 1 : -1) * (organ ? 0 : 0.09 * k), y: cy }; const e = skin(this.g, p.s, p.side) * L; return { x: cx - L / 2 + p.s * L, y: cy + p.side * (organ ? e * 0.35 : e + (OUT[p.k] ?? 0.03) * k) }; }
  at(e: PointerEvent) {
    const r = this.cv.getBoundingClientRect(); this.mx = (e.clientX - r.left) * this.cv.width / r.width; this.my = (e.clientY - r.top) * this.cv.height / r.height; if (!this.open) return;
    if (this.drag) { if (Math.hypot(this.mx - this.drag.x, this.my - this.drag.y) > 7) this.drag.moved = true; return; }
    const { cx, cy, U } = this.geo(); if (this.grip === 'len') { this.stretch(Math.round((this.mx - cx) * 2 / U * 20) / 20); return; } if (this.grip) { const d = (this.my - this.grip.y) * (this.grip.y > cy + 2 ? 1 : -1); this.fatten(this.grip.i, this.grip.was + d / (U * 0.13)); return; }
    let best = 1e9; this.hover = -1; this.g.parts.forEach((p, i) => { const q = this.pos(p), d = Math.hypot(q.x - this.mx, q.y - this.my); if (d < Math.max(U * 0.028, U * 0.062 * SCALE[p.size]) && d < best) { best = d; this.hover = i; } });
    const h = this.hover < 0 ? this.handle() : null; if (h !== null) this.hover = -1; if (this.hover >= 0) { const p = this.g.parts[this.hover]; this.show(p.k, p.size); }
    this.cv.style.cursor = this.hover >= 0 ? 'grab' : h === 'len' ? 'ew-resize' : h !== null ? 'ns-resize' : 'default';
  }
  ruler() { const { cx, cy, L, U } = this.geo(); return { y: cy + U * 0.52, a: cx - L / 2, b: cx + L / 2 }; }
  /** The shape handle under the pointer: 0 to 4 along the body, 'len' for the end of the ruler. */
  handle(): number | 'len' | null { const { cx, cy, L } = this.geo(), q = this.ruler(); if (Math.hypot(this.mx - q.b, this.my - q.y) < 20 * devicePixelRatio) return 'len'; for (let i = 0; i < 5; i++) if (Math.hypot(this.mx - this.hx(i, cx, L), this.my - cy) < 15 * devicePixelRatio) return i; return null; }
  hx(i: number, cx: number, L: number) { return cx - L / 2 + (0.08 + 0.84 * i / 4) * L; }
  station() { const { cx, cy, L, U } = this.geo(), s = (this.mx - cx + L / 2) / L; return s < 0 || s > 1 || Math.abs(this.my - cy) > U * 0.25 ? -1 : Math.round(s * 4); }
  /** The sockets the part in the hand would take: where, or why not. */
  aim(): { s: number; side: -1 | 0 | 1 } | string | null {
    const { cx, cy, L, U } = this.geo(), p = this.drag!.p, s = (this.mx - cx + L / 2) / L, dy = Math.abs(this.my - cy); if (s < -0.28 || s > 1.28 || dy > U * 0.42) return null;
    const end = (s < 0.03 || s > 0.97) && dy < U * 0.16, side = end ? 0 : this.my < cy ? -1 : 1; const no = refuses(p.k, side); if (no) return no;
    return spotFor(this.g, this.s.tier, p.k, p.size, s, side) ?? (end ? spotFor(this.g, this.s.tier, p.k, p.size, s, this.my < cy ? -1 : 1) : null) ?? 'No free sockets there.';
  }
  drop() {
    const d = this.drag!; this.drag = null; const p = d.p, T = this.s.tier;
    if (d.isNew && costOf(p.k, p.size) > this.left()) { this.say(`That costs ${costOf(p.k, p.size)} DNA. You have ${Math.floor(this.left())}.`); this.refresh(); return; }
    if (!d.moved) {
      // A click: on a part it selects it, on a card it puts the part where it usually goes.
      if (!d.isNew) { this.g.parts.push(p); this.pick(this.g.parts.length - 1); } else { const [s, side] = HOME[p.k] ?? (PART[p.k].group === 'Mouths' ? [1, 0] : [0.5, -1]) as [number, -1 | 0 | 1], alt = PART[p.k].belly ? 1 : -1; if (addPart(this.g, T, p.k, p.size, s, side) || addPart(this.g, T, p.k, p.size, s, (side || alt) as -1 | 1) || addPart(this.g, T, p.k, p.size, s, (side ? -side : 1) as -1 | 1)) sfx.snap(); else this.say('No free socket for it.'); } this.refresh(); return;
    }
    this.drag = d; const q = this.aim(); this.drag = null;
    if (q && typeof q === 'object') { p.s = q.s; p.side = q.side; this.g.parts.push(p); sfx.snap(); } else { if (typeof q === 'string') { this.say(q); if (!d.isNew) addPart(this.g, T, p.k, p.size, p.s, p.side); } sfx.ui(); } this.refresh();
  }

  // ── Drawing ────────────────────────────────────────────────────────────────
  draw(dt: number) {
    this.time += dt; this.morph = Math.max(0, this.morph - dt); const c = this.cv.getContext('2d')!, W = this.cv.width, H = this.cv.height, { cx, cy, L, U } = this.geo(), T = this.s.tier, px = devicePixelRatio; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.imageSmoothingQuality = 'high';
    const bg = pic('bg_nest') ?? pic('bg_' + this.s.T.bg); if (bg) { const k = Math.max(W / bg.naturalWidth, H / bg.naturalHeight); c.drawImage(bg, (W - bg.naturalWidth * k) / 2, (H - bg.naturalHeight * k) / 2, bg.naturalWidth * k, bg.naturalHeight * k); }
    const g = c.createRadialGradient(cx, cy, U * 0.25, cx, cy, W * 0.6); g.addColorStop(0, 'rgba(4,26,32,.3)'); g.addColorStop(1, 'rgba(2,10,14,.93)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    // The animal you were, going.
    const k = this.morph / 2.4, body = this.morph > 0 ? clamp(1.35 - k * 1.7, 0, 1) : 1; if (this.morph > 0) { c.globalAlpha = clamp((k - 0.3) / 0.45, 0, 1); drawBeast(c, PLAN[this.g.plan].beast, cx, cy, U, this.time); c.globalAlpha = body; }
    const view = cloneGenome(this.g), q = this.drag?.moved ? this.aim() : null; let held = !!this.drag?.moved, lit = this.hover;
    if (this.drag && q && typeof q === 'object') { view.parts.push({ ...this.drag.p, ...q }); lit = view.parts.length - 1; held = false; } else if (this.drag && !this.drag.moved && !this.drag.isNew) { view.parts.push(this.drag.p); lit = view.parts.length - 1; } else if (this.sel >= 0) lit = this.sel;
    const pose = straight(view, cx, cy, U, this.time * 2.2); pose.amp = 0.004; drawBody(c, pose, T, lit);
    c.globalAlpha = body; this.dots(c, view, q);
    if (held) { c.save(); c.translate(this.mx, this.my); c.globalAlpha = 0.85; const p = this.drag!.p; drawPart(c, { ...p, side: PART[p.k].belly ? 1 : -1, s: 0.9 }, U, '#d9c3a4', { phase: this.time * 2, bite: 0 }); c.restore(); if (typeof q === 'string') { c.fillStyle = '#ff9a7c'; c.textAlign = 'center'; c.font = `500 ${Math.round(H * 0.019)}px Bahnschrift, "Segoe UI", sans-serif`; c.fillText(q, this.mx, this.my - U * 0.16); } }
    // The ruler under it is its real size now, and its end is the length handle.
    const cm = this.s.cm(), r = this.ruler(), hot = !this.drag && (this.grip === 'len' || this.handle() === 'len'); c.strokeStyle = 'rgba(232,220,192,.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(r.a, r.y - 7); c.lineTo(r.a, r.y + 7); c.moveTo(r.a, r.y); c.lineTo(r.b, r.y); c.stroke(); this.knob(c, r.b, r.y, hot, px, true); c.fillStyle = '#e8dcc0'; c.textAlign = 'center'; c.font = `500 ${Math.round(H * 0.018)}px Bahnschrift, "Segoe UI", sans-serif`; c.fillText(size(cm * this.g.len), cx, r.y + H * 0.033);
    if (!this.drag) { const on = this.station() >= 0 || !!this.grip; for (let i = 0; i < 5; i++) { const x = this.hx(i, cx, L), h = this.grip && this.grip !== 'len' ? this.grip.i === i : this.hover < 0 && this.handle() === i; if (h) { const e = U * 0.14 * girthAt(this.g, i / 4); c.strokeStyle = 'rgba(255,233,168,.75)'; c.lineWidth = 1.5 * px; c.setLineDash([5, 6]); c.beginPath(); c.moveTo(x, cy - e); c.lineTo(x, cy + e); c.stroke(); c.setLineDash([]); } c.globalAlpha = (h ? 1 : on ? 0.8 : 0.34) * body; this.knob(c, x, cy, h, px, false); } c.globalAlpha = 1; }
    if (this.sel >= 0 && this.g.parts[this.sel]) { const p = this.g.parts[this.sel], o = this.pos(p), el = $('ed-tool'), far = U * (0.14 + 0.15 * SCALE[p.size]) / px; el.style.left = clamp(o.x / px, 300, W / px - 300) + 'px'; el.style.top = clamp(o.y / px + (p.side > 0 ? far : -far), 60, H / px - 90) + 'px'; $('tb-size').textContent = SIZES[p.size]; }
    if (this.flash > 0) { this.flash -= dt; $('ed-warn').style.opacity = String(Math.min(1, this.flash)); } else $('ed-warn').style.opacity = '0';
  }
  knob(c: CanvasRenderingContext2D, x: number, y: number, hot: boolean, px: number, wide: boolean) { const r = (hot ? 9 : 6.5) * px; c.fillStyle = hot ? '#ffe9a8' : 'rgba(232,220,192,.92)'; c.strokeStyle = 'rgba(4,16,20,.85)'; c.lineWidth = 1.5 * px; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); c.strokeStyle = '#10202a'; c.lineWidth = 1.6 * px; const a = r * 0.5, b = r * 0.22; c.beginPath(); if (wide) { c.moveTo(x - b, y - b * 1.2); c.lineTo(x - a, y); c.lineTo(x - b, y + b * 1.2); c.moveTo(x + b, y - b * 1.2); c.lineTo(x + a, y); c.lineTo(x + b, y + b * 1.2); } else { c.moveTo(x - b * 1.2, y - b); c.lineTo(x, y - a); c.lineTo(x + b * 1.2, y - b); c.moveTo(x - b * 1.2, y + b); c.lineTo(x, y + a); c.lineTo(x + b * 1.2, y + b); } c.stroke(); }
  /** The sockets: free ones are rings, bright while a part is in the hand; the ones it would take are filled. */
  dots(c: CanvasRenderingContext2D, view: Genome, q: { s: number; side: number } | string | null) {
    const { cx, cy, L, U } = this.geo(), T = this.s.tier, n = sockets(this.g, T), px = devicePixelRatio, d = this.drag, hold = !!d?.moved, last = view.parts.length - 1, aimed = hold && q !== null && typeof q === 'object';
    const ring = (x: number, y: number, free: boolean, mine: boolean, no: boolean) => { if (!free && !mine) return; c.beginPath(); c.arc(x, y, U * (mine ? 0.0125 : 0.009), 0, 7); if (mine) { c.fillStyle = '#ffe08a'; c.fill(); return; } c.fillStyle = 'rgba(3,14,18,.55)'; c.fill(); c.strokeStyle = no ? 'rgba(224,96,63,.55)' : hold ? '#ffe9a8' : 'rgba(255,240,206,.7)'; c.lineWidth = (hold && !no ? 2 : 1.3) * px; c.stroke(); };
    for (const side of [-1, 1] as const) { const t = taken(view, T, side); for (let i = 0; i < n; i++) { const s = socketS(n, i); ring(cx - L / 2 + s * L, cy + side * skin(this.g, s, side) * L * 0.97, t[i] < 0, aimed && t[i] === last, !!d && !!refuses(d.p.k, side)); } }
    for (const e of [0, 1]) { const i = view.parts.findIndex((p) => !p.side && p.s === e); ring(cx - L / 2 + e * L, cy, i < 0, aimed && i === last, !!d && !!refuses(d.p.k, 0)); }
  }
}
export const size = (cm: number) => cm < 1 ? `${(cm * 10).toFixed(1)} mm` : cm < 10 ? `${cm.toFixed(1)} cm` : `${Math.round(cm)} cm`;
