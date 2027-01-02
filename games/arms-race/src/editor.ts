import { fitPart, tradeTip } from './tryPart';
import { SEA_SYNERGIES } from './families';
/**
 * The editor, between generations. The body is an oval with sockets along its back and belly and one at each end. Drag a part to a socket, wheel
 * over it to change its size (a bigger one covers more sockets), drag it off for its DNA back. The round handles in the body make it fatter or
 * thinner there; the end of the ruler makes it longer.
 */
import { readAloud } from './read';
import { rivalsOf, ANSWER, AnswerKey, BEAST, costOf, GROUPS, KITS, kitsOf, MEMORY, PART, PARTS, PartKey, Placed, PLAN, POWER, SCALE, SIZES } from './data';
import { faceOf, holds, LIMB_LEN, turnRange } from './sim';
import { limbOf } from './forms';
import { clearFor, rivalsOn, addPart, CROWD, live, roomFor, began, biteRate, clamp, cloneGenome, fits, Genome, genomeCost, oval, refuses, room, settle, Sim, skin, sockets, segCap, segCost, socketS, spotFor, stats, taken, works } from './sim';
import { drawBeast, drawBody, drawPart, dyeOf, icon, paintCol, pic, preload, segTints, SKIN_ART, straight } from './draw';
import { SHAPES, shapeOf } from './shapes';
import { BODY_PLANS, Build, BUILD, BUILDS, buildOf, LAYERS, missing, planOf } from './bodies';
import { Form, formOf, FORMS, formsOf, LIMB, nameOf, PAINTS, SKIN, SKINS, tag, Tag, TRIMS } from './forms';
/**
 * Dec 25 2026 (Collins: "the branched gut variations' explanations are confusing and unclear, do we have this problem elsewhere": yes, "Softer.", "Weaker
 * strokes.", "Less health." with no number and no "than what"). Under every form, worked out from its own numbers: how it differs from the plain part.
 */
function against(k: PartKey, F: Form): string {
  const pc = (v: number) => Math.round(Math.abs(v) * 100), out: string[] = [], plain = PART[k].name.toLowerCase();
  if (F.pow && Math.abs(F.pow - 1) > 0.01) out.push(`works like a part ${pc(F.pow - 1)}% ${F.pow > 1 ? 'bigger' : 'smaller'}`);
  if (F.bite) { const [d, t, r] = F.bite; if (Math.abs(d - 1) > 0.01) out.push(`bites ${pc(d - 1)}% ${d > 1 ? 'harder' : 'softer'}`); if (Math.abs(t - 1) > 0.01) out.push(`bites ${t < 1 ? `${Math.round((1 / t - 1) * 100)}% more` : `${pc(1 - 1 / t)}% less`} often`); if (Math.abs(r - 1) > 0.01) out.push(`reaches ${pc(r - 1)}% ${r > 1 ? 'farther' : 'less far'}`); }
  const A = F.arm && armOf({ k, s: 0, side: 0, size: 2, rot: 0 }); if (F.arm && A) { const a = F.arm, rel = (x: number | undefined, y: number | undefined, up: string, down: string) => { if (x === undefined || !y || Math.abs(x / y - 1) < 0.01) return; out.push((x > y ? up : down).replace('%', pc(x / y - 1) + '%')); };
    rel(a.dmg, A.dmg, 'hits % harder', 'hits % softer'); if (a.every !== undefined && A.every && Math.abs(a.every / A.every - 1) > 0.01) out.push(`strikes ${a.every < A.every ? `${Math.round((A.every / a.every - 1) * 100)}% more` : `${pc(1 - A.every / a.every)}% less`} often`); rel(a.reach, A.reach, 'reaches % farther', 'reaches % less far'); rel(a.push, A.push, 'throws % farther', 'throws % less far'); rel(a.stun, A.stun, 'stuns % longer', 'stuns % shorter'); /* Dec 25 2026: what the plain one does not do at all, or no longer does, in seconds */ const gone = (x: number | undefined, y: number | undefined, on: string, off: string) => { if (x === undefined || Math.abs(x - (y ?? 0)) < 0.01) return; out.push(x && !y ? on.replace('N', String(x)) : !x && y ? off : ''); }; gone(a.bleed, A.bleed, 'wounds bleed for N s', 'no wound'); gone(a.poison, A.poison, 'poisons for N s', 'no poison'); gone(a.slow, A.slow, 'slows for N s', 'does not slow'); }
  const W: Partial<Record<keyof NonNullable<Form['x']>, [string, string]>> = { speed: ['you swim % faster', 'you swim % slower'], turn: ['you turn % tighter', 'you turn % wider'], sight: ['you see % farther', 'you see % less far'], breathBack: ['breath comes back % faster', 'breath comes back % slower'], dash: ['your dash is % stronger', 'your dash is % weaker'], food: ['food is worth % more', 'food is worth % less'], hide: [/* Dec 25 2026: hide multiplies how far hunters see you (sim.ts), so more is worse */ 'hunters see you from % farther', 'hunters see you from % less far'], bite: ['you bite % harder', 'you bite % softer'] };
  for (const [s, v] of Object.entries(F.x ?? {}) as [keyof NonNullable<Form['x']>, number][]) { if (!v) continue; const w = W[s]; if (w) out.push(w[v > 0 ? 0 : 1].replace('%', pc(v) + '%')); else if (s === 'hp') out.push(`${v > 0 ? '+' : '−'}${Math.abs(v)} health`); else if (s === 'spines' && v > 0) out.push(`stabs what touches you, ${Math.round(v * POWER[2] / 1.8 / POWER[2] * 100)}% as hard as a medium spine` /* stats: x adds v × POWER[size] / 1.8 to spines, which a medium spine sets to POWER[2] */); else if (s === 'venom' && v > 0) out.push('poisons what bites you'); }
  /* Dec 25 2026: what a mouth form does that the plain one does not (sim.ts mouths: a wound bleeds 2 s + 1 a size step, poison lasts 2 s + 0.7 a step; medium here) */ if (F.tags) { const f = (FORMS[k] ?? []).indexOf(F) + 1, has = (t: Tag, n: number) => tag({ k, f: n }, t); if (has('bleed', f) && !has('bleed', 0)) out.push(`wounds bleed for ${(2 + 2) * (has('gash', f) ? 2 : 1)} s`); if (has('poison', f) && !has('poison', 0)) out.push(`poisons for ${2 + 2 * 0.7} s`); if (has('crack', 0) && !has('crack', f) && !has('pierce', f)) out.push('no longer cracks shells'); if (has('bleed', 0) && !has('bleed', f)) out.push('no wound'); }
  /* Dec 25 2026: a kind of limb, against the jointed limb, in what it does for what it holds */ if (F.limb) { const l = { ...LIMB, ...F.limb }, rel = (v: number, was: number, up: string, down: string) => { if (Math.abs(v / was - 1) > 0.01) out.push((v > was ? up : down).replace('%', pc(v / was - 1) + '%')); };
    rel(l.len, LIMB.len, 'it is % longer', 'it is % shorter'); rel(l.sense, LIMB.sense, 'a sense on it works % harder', 'a sense on it works % less hard'); rel(l.reach, LIMB.reach, 'a weapon on it reaches % farther', 'a weapon on it reaches % less far'); rel(l.hold, LIMB.hold, 'a grip on it holds % longer', 'a grip on it holds % less long'); }
  return out.length ? `Against the plain ${plain}: ${out.join(', ')}.` : '';
}
import { sfx } from './audio';
import { ACTIVE, armOf, BONDS, Slot, SLOTS, WAYS } from './arms';
import { armRate, binds, punch } from './war';
import { MUT } from './run';
import { keys, label } from './keys';

const $ = (id: string) => document.getElementById(id)!;
const OUT: Partial<Record<PartKey, number>> = { ram: 0.1, club: 0.12, lash: 0.13, dart: 0.1, quills: 0.08, smash: 0.12, popper: 0.11, blade: 0.11, spray: 0.07, leech: 0.07, boom: 0.07, mine: 0.07, guard: 0.06, arc: 0.06, valve: 0.07, nose: 0.06, spine: 0.11, feeler: 0.1, eye: 0.06, lens: 0.04, leg: 0.09, bristle: 0.08, flaps: 0.08, gnath: 0.05, ribbon: 0.04, stalk: 0.12, paddle: 0.13, chamber: 0.12, enroll: 0.03, pouch: 0.06, glow: 0.04 };

/** How each trophy is won, for whoever looks at it locked. */
const TROPHY_HOW = { pass: 'Ride on the back of the passing giant until it lets you go.', maw: 'When the thing under the sand sinks back, bite its lip, three times.', arms: 'When the arms from above draw back, bite them, three times.', stare: 'When the face in the dark opens its eyes, blind it with a shock or a cloud of ink, twice.', chase: 'Turn on the thing that chases you, and meet its mouth at a dash with a weapon or spines in front, three times.' };
export class Editor {
  g!: Genome; from!: Genome; s!: Sim; open = false; drag: { p: Placed; isNew: boolean; selected?: number; x: number; y: number; moved: boolean; /** Dec 25 2026: taken off the tip of this limb */ from?: Placed } | null = null; grip: { i: number; y: number; was: number } | 'len' | null = null;
  mx = 0; my = 0; hover = -1; sel = -1; time = 0; seen = new Set<PartKey>(); /** Dec 26 2026: the sea's gifts already answered (kept or taken off) */ answered = new Set<string>(); done: (g: Genome) => void = () => {}; info: PartKey | null = null; flash = 0; morph = 0; lit = ''; news: { up?: AnswerKey; down?: AnswerKey } | null = null; /** The form last chosen of each part: the next one starts in it. */ last: Partial<Record<PartKey, number>> = {};
  /** Round 129: opens the Build tab (false), the Looks tab (true) or neither (null). */
  tab: (look: boolean | null) => void = () => {};
  constructor(readonly cv: HTMLCanvasElement) {
    // Cards own the drag gesture. Page without having to find a gap between cards.
    const rack = $('ed-parts');
    const pages = () => {
      ($('ed-prev') as HTMLButtonElement).disabled = rack.scrollTop < 1;
      ($('ed-next') as HTMLButtonElement).disabled = rack.scrollTop + rack.clientHeight >= rack.scrollHeight - 1;
    };
    rack.onscroll = pages;
    new ResizeObserver(pages).observe(rack);
    for (const [id, sign] of [['ed-prev', -1], ['ed-next', 1]] as const) $(id).onclick = () => {
      rack.scrollBy(0, sign * Math.max(40, rack.clientHeight - 48)); sfx.ui();
    };
    cv.addEventListener('pointermove', (e) => this.at(e));
    cv.addEventListener('pointerdown', (e) => {
      this.at(e);
      /* Dec 25 2026: the part at a limb's tip comes off it into the hand (right click: off altogether) */ const lb = this.limbAt(); if (lb?.hold) { const h = lb.hold; lb.hold = undefined; if (e.button === 2) { sfx.snap(); this.refresh(); return; } this.drag = { p: { k: h.k, size: h.size, f: h.f, s: 0.5, side: -1, rot: 0 }, isNew: false, x: this.mx, y: this.my, moved: false, from: lb }; this.show(h.k, h.size, h.f); this.pick(-1); sfx.ui(); this.refresh(); return; }
      if (this.hover < 0) { this.pick(-1); const h = this.handle(); if (h !== null) { this.grip = h === 'len' ? 'len' : { i: h, y: this.my, was: this.g.girth[h] }; } return; }
      const p = this.g.parts[this.hover]; if (e.button === 2) { this.off(this.hover); return; }
      this.g.parts.splice(this.hover, 1); this.drag = { p, isNew: false, x: this.mx, y: this.my, moved: false }; this.show(p.k, p.size, p.f); this.pick(-1); sfx.ui(); this.refresh();
    });
    addEventListener('pointermove', (e) => { if (this.open && (this.drag || this.grip)) this.at(e); });
    addEventListener('pointerup', () => { if (!this.open) return; this.grip = null; if (this.drag) { this.drop(); this.under(); /* a clicked part goes to the end of the list: without this the wheel sized whichever part took its old place */ } });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('wheel', (e) => { if (!this.open || (e.target !== cv && !this.drag)) return; const d = -Math.sign(e.deltaY); if (this.drag) { this.resize(this.drag.p, d, -1); return; } if (this.hover >= 0) { this.resize(this.g.parts[this.hover], d, this.hover); return; } const i = this.station(); if (i >= 0) this.fatten(i, this.g.girth[i] + d * 0.06); }, { passive: true });
    ($('ed-hue') as HTMLInputElement).oninput = (e) => { this.g.hue = +(e.target as HTMLInputElement).value; this.paints(this.g.skin ?? this.g.plan); this.recolor(); };
    ($('ed-len') as HTMLInputElement).oninput = (e) => this.stretch(+(e.target as HTMLInputElement).value / 100);
    $('ed-undo').onclick = () => { this.hush(); this.g = cloneGenome(this.from); this.pick(-1); this.sliders(); this.shapes(); this.skins(); this.recolor(); this.refresh(); sfx.ui(); };
    $('ed-go').onclick = () => { if (this.problem()) return; this.close(); this.done(this.g); };
    const t = (id: string, go: (p: Placed, i: number) => void) => { $(id).onclick = () => { const p = this.g.parts[this.sel]; if (p) go(p, this.sel); }; };
    /* Round 129 (R126b, at a tablet's 1007 x 602 the body's length and segments ran off the panel): a tab can also be closed, by clicking it again (null: neither is open) */
    const tab = this.tab = (look: boolean | null) => { $('ed-looks').hidden = look !== true; $('ed-build').hidden = look !== false; $('ed-t-look').classList.toggle('on', look === true); $('ed-t-build').classList.toggle('on', look === false); }; $('ed-t-build').onclick = () => { tab($('ed-t-build').classList.contains('on') ? null : false); sfx.ui(); }; $('ed-t-look').onclick = () => { tab($('ed-t-look').classList.contains('on') ? null : true); sfx.ui(); };
    $('ed-seg-more').onclick = () => { this.segment(1); this.skins(); }; /* round 143 (Collins, 05:19: "how do we expand the body or get more of those, it's not obvious"): the same, beside the socket count */ $('ed-grow').onclick = () => { this.segment(1); this.skins(); }; $('ed-seg-less').onclick = () => { this.segment(-1); this.skins(); };
    t('tb-use', (p) => { const k = p.k, now = binds(this.g)[k] ?? 'auto', at = SLOTS.indexOf(now), next = SLOTS[(at + 1) % SLOTS.length], was = (Object.entries(binds(this.g)) as [PartKey, Slot][]).find(([q, s]) => q !== k && s === next && next !== 'auto'); this.g.keys = { ...this.g.keys, [k]: next, ...(was ? { [was[0]]: 'auto' } : {}) }; sfx.ui(); this.tool(); this.refresh(); });
    t('tb-less', (p, i) => this.resize(p, -1, i)); t('tb-more', (p, i) => this.resize(p, 1, i)); t('tb-left', (p) => this.turn(p, 1)); t('tb-right', (p) => this.turn(p, -1)); t('tb-copy', (p) => this.copy(p)); t('tb-off', (_p, i) => this.off(i));
  }
  begin(s: Sim, done: (g: Genome) => void) {
    this.s = s; this.from = oval(s.me.g, s.tier); this.g = cloneGenome(this.from); this.done = done; this.open = true; this.laid = ''; this.drag = this.grip = null; this.sel = this.hover = -1; this.info = null; this.flash = 0; this.morph = s.me.g.first ? 2.4 : 0; $('editor').hidden = false;
    $('ed-parts').scrollTop = 0; $('ed-adjust').scrollTop = 0; this.sliders(); this.shapes(); this.skins(); preload(SKIN_ART).then(() => this.open && this.skins()); this.cards(); this.refresh(); $('ed-title').textContent = s.me.g.first ? 'The first change' : `Generation ${s.gen + 1}`;
    $('ed-sub').textContent = s.me.g.first ? `Your line leaves ${began(this.g).name} behind. From here its body is yours to build.` : `${PLAN[this.g.plan].kin} line. ${PLAN[this.g.plan].perk}.`; this.show(null); this.pick(-1); this.sea(); this.kits(); this.gift(); /* round 129 (R126b): the Build choices start open only when the whole panel fits without a scroll; else closed, so length, segments and Hatch show (a tablet, and later seas with more rows) */ this.tab(false); { const R = $('ed-right'); if (R.scrollHeight > R.clientHeight + 1 || $('ed-adjust').scrollHeight > $('ed-adjust').clientHeight + 1) this.tab(null); }
  }
  /** What the body is made of, what lies over it and what runs along it, each shown on a small body in this one's colors; and the animal it adds up to. */
  layers() {
    const key = [this.g.skin, this.g.hue, this.g.trim, this.g.cover, this.g.shell, this.g.sides, this.s.tier, this.s.gen, ...BUILDS.map((x) => x.cost - (buildOf(this.g, x.layer)?.cost ?? 0) > this.left() ? 1 : 0)].join(); if (key === this.laid) return; this.laid = key;
    const box = $('ed-layers'), T = this.s.tier, ink = { plan: this.g.plan, skin: this.g.skin, hue: this.g.hue, trim: this.g.trim, len: 1, girth: [1, 1.1, 1.2, 1.2, 1.1], parts: [] }; box.innerHTML = '';
    for (const [l, title, none] of LAYERS) {
      const now = buildOf(this.g, l); box.insertAdjacentHTML('beforeend', `<div class="look">${title} <b>${now ? now.name : none}</b></div>`); const row = document.createElement('div'); row.className = 'row'; box.append(row);
      for (const o of [undefined, ...BUILDS.filter((x) => x.layer === l)] as (Build | undefined)[]) {
        const b = document.createElement('button'), c = document.createElement('canvas'), later = !!o && o.tier > T && o !== now, dear = !!o && o !== now && o.cost - (now?.cost ?? 0) > this.left(); c.width = 108; c.height = 92; drawBody(c.getContext('2d')!, { ...straight({ ...ink, ...(o ? { [l]: o.key } : {}) } as Genome, 54, o?.layer === 'shell' ? 58 : o?.key === 'spike' ? 60 : o?.key === 'lobe' || o?.key === 'leg' ? 38 : 46, o?.key === 'cone' || o?.key === 'branch' ? 66 : 88, 1), amp: 0.01 }, T);
        b.append(c); b.className = (o === now ? 'on' : '') + (later ? ' later' : dear ? ' dear' : ''); b.title = o?.name ?? none; b.setAttribute('aria-label', o ? `${o.name}. ${o.does} ${o.cost} DNA` : none);
        b.onpointerenter = () => { this.info = null; const to = o ? BODY_PLANS.filter((p) => p.need[l]?.includes(o.key)) : []; $('ed-info').innerHTML = o ? `<h4>${o.name} <b>${o.cost} DNA</b></h4>${later ? `<p class="form">Opens in sea ${o.tier + 1}.</p>` : ''}<p>${o.does}</p>${to.length ? `<p class="goes">Part of: ${to.map((p) => p.name.toLowerCase()).join(', ')}.</p>` : ''}<p class="sci">${o.science}</p>` : `<h4>${none}</h4><p>Costs nothing. What was paid for the other comes back.</p>`; };
        b.onclick = () => { if (later) { this.say(`${o!.name} opens in sea ${o!.tier + 1}.`); return; } const more = (o?.cost ?? 0) - (now?.cost ?? 0); if (o !== now && more > this.left()) { this.short(`${o!.name} costs ${o!.cost} DNA. You have ${Math.floor(this.left() + (now?.cost ?? 0))} for it.`); return; } if (o) this.g[l] = o.key; else delete this.g[l]; sfx.snap(); this.refresh(); }; row.append(b);
      }
    }
    const is = planOf(this.g), el = $('ed-plan'); el.className = is ? 'is' : ''; el.hidden = false; if (is) { el.innerHTML = `Body plan: <b>${is.name}</b>, as ${BEAST[is.beast].name} had it. ${is.does}`; return; }
    const near = BODY_PLANS.map((p) => ({ p, m: missing(this.g, p) })).filter(({ p }) => LAYERS.every(([l]) => !p.need[l] || BUILDS.find((x) => x.layer === l && x.key === p.need[l]![0])!.tier <= T)).sort((a, b) => a.m.length - b.m.length)[0]; /* round 129 (R126b): at the first change, where the critic found too much at once, this can wait */ el.hidden = !!this.s.me.g.first; el.innerHTML = near ? `No plan an animal ever had, yet. Nearest: <b>${near.p.name}</b>, with ${near.m.join(' and ')}.` : 'No plan an animal ever had, yet.';
  }
  /** Dec 26 2026 (Collins: "the randomly evolved parts were confusing and could not be removed but also did not seem to take up slots ... player should at
   *  least have choice"): what the last sea grew on the line is shown first, named, with why, and the player keeps it or takes it off, here, in one click. */
  gift() {
    const el = $('ed-gift'), w = (this.g.gift ?? []).filter((x) => !this.answered.has(x) && this.g[x.split(':')[0] as 'cover' | 'shell' | 'sides'] === x.split(':')[1] && BUILD[x]);
    if (!w.length) { el.hidden = true; return; } const x = w[w.length - 1], b = BUILD[x], l = x.split(':')[0] as 'cover' | 'shell' | 'sides', where = LAYERS.find(([k]) => k === l)![1].toLowerCase();
    el.hidden = false; el.innerHTML = `<p><b>The sea grew ${b.name.toLowerCase()} on your line.</b> ${b.does} Free, and it lies ${where === 'made of' ? 'in the skin' : where}, so it uses no socket. Yours to keep or not.</p><div class="row"><button class="go">Keep it</button><button>Take it off</button></div>`;
    const [keep, off] = el.querySelectorAll('button'); keep.onclick = () => { this.answered.add(x); sfx.ui(); this.gift(); };
    off.onclick = () => { this.answered.add(x); delete this.g[l]; this.g.gift = (this.g.gift ?? []).filter((y) => y !== x); sfx.snap(); this.laid = ''; this.refresh(); this.gift(); };
  }
  /** The outlines a body can have, as small silhouettes. */
  shapes() {
    const box = $('ed-shapes'), now = shapeOf(this.g); box.innerHTML = ''; $('ed-shape').textContent = now.name;
    for (const o of SHAPES) {
      const b = document.createElement('button'), c = document.createElement('canvas'); c.width = 120; c.height = 60; const x = c.getContext('2d')!, t: Genome = { plan: this.g.plan, hue: 0, len: 1, girth: [1, 1, 1, 1, 1], parts: [], shape: o.key }; x.fillStyle = '#e8dcc0'; x.beginPath();
      for (let i = 0; i <= 60; i++) x.lineTo(8 + i / 60 * 104, 30 - skin(t, i / 60, -1) * 108); for (let i = 60; i >= 0; i--) x.lineTo(8 + i / 60 * 104, 30 + skin(t, i / 60, 1) * 108); x.fill();
      b.append(c); b.className = o === now ? 'on' : ''; b.title = o.name; b.setAttribute('aria-label', o.name + '. ' + o.does);
      b.onpointerenter = () => { this.info = null; $('ed-info').innerHTML = `<h4>${o.name}</h4><p>${o.does}</p><p class="dimmer">Costs nothing. The dots in the body still fatten or thin it.</p><p class="sci">${o.science}</p>`; };
      b.onclick = () => { if (o.key === 'oval') delete this.g.shape; else this.g.shape = o.key; sfx.snap(); this.shapes(); this.refresh(); }; box.append(b);
    }
  }
  /** The skins, and the colors the parts end in. They cost nothing and change nothing but looks. */
  skins() {
    const box = $('ed-skins'), now = this.g.skin ?? this.g.plan; box.innerHTML = ''; for (const k of SKINS) { const b = document.createElement('button'), i = pic('b_' + k.key); b.title = k.name; b.setAttribute('aria-label', k.name); b.className = k.key === now ? 'on' : ''; const c = document.createElement('canvas'); c.width = 96; c.height = 44; if (i) c.getContext('2d')!.drawImage(i, i.naturalWidth * 0.26, 0, i.naturalWidth * 0.48, i.naturalHeight, 0, 0, 96, 44); b.append(c); b.onclick = () => { this.g.skin = k.key; sfx.ui(); this.skins(); this.recolor(); this.refresh(); }; box.append(b); }
    this.paints(now);
    $('ed-skin').textContent = SKIN[now].name; const t = $('ed-trims'); t.innerHTML = ''; TRIMS.forEach((col, n) => { const b = document.createElement('button'); b.className = (this.g.trim ?? 0) === n ? 'on' : ''; b.style.setProperty('background', n ? col : SKIN[now].trim, 'important'); b.title = n ? 'Second color' : "The skin's own second color"; b.setAttribute('aria-label', b.title + ' ' + (n || '')); b.onclick = () => { this.g.trim = n; sfx.ui(); this.skins(); this.recolor(); }; t.append(b); });
  }
  /** Dec 25 2026: pattern, back, belly and segment tints (Genome.paint; draw.ts paintOn). The skin's own colour is the first dot. */
  paints(now: string) {
    const P = this.g.paint ??= {}, own = dyeOf(this.g).base, set = () => { sfx.ui(); this.skins(); this.recolor(); };
    const pats = $('ed-pats'); pats.innerHTML = ''; for (const [k, name] of [['', 'Plain'], ['stripes', 'Stripes'], ['spots', 'Spots'], ['bands', 'Bands']] as const) { const b = document.createElement('button'); b.textContent = name; b.className = (P.pat ?? '') === k ? 'on' : ''; b.onclick = () => { if (k) P.pat = k; else delete P.pat; set(); }; pats.append(b); }
    for (const [id, w] of [['ed-backs', 'back'], ['ed-bellies', 'belly']] as const) { const box = $(id); box.innerHTML = ''; PAINTS.forEach((col, n) => { const b = document.createElement('button'); b.className = (P[w] ?? 0) === n ? 'on' : ''; b.style.setProperty('background', n ? paintCol(this.g, n) : own, 'important'); b.setAttribute('aria-label', (w === 'back' ? 'Back ' : 'Belly ') + (n || 'own')); b.onclick = () => { if (n) P[w] = n; else delete P[w]; set(); }; box.append(b); }); }
    const box = $('ed-segtints'); box.innerHTML = ''; for (let i = 0; i < segTints(this.g); i++) { const t = P.seg?.[i] ?? 0, b = document.createElement('button'); b.style.setProperty('background', t ? paintCol(this.g, t) : own, 'important'); b.setAttribute('aria-label', 'Segment ' + (i + 1)); b.textContent = String(i + 1); b.onclick = () => { const seg = P.seg ??= []; while (seg.length <= i) seg.push(0); seg[i] = (seg[i] + 1) % PAINTS.length; set(); }; box.append(b); }
  }
  /** The cards show parts in the body's own colors. */
  recolor() { clearTimeout(this.paint); this.paint = window.setTimeout(() => { if (this.open) { this.cards(); this.refresh(); this.tool(); } }, 120); }
  paint = 0; laid = '';
  /** Both sizes are direct purchases. Keep the mounted form on a resize. */
  tipGroup = '';
  tipPage = 0;
  tips() {
    const box = $('tb-tips'), arm = this.g.parts[this.sel];
    box.replaceChildren();
    box.hidden = true;
    box.onwheel = null;
    if (arm?.k !== 'limb' || arm.loan) return;
    const old = arm.hold;
    const keys = [...new Set(old ? [old.k, ...this.s.parts] : this.s.parts)].filter(holds);
    if (!keys.length) return;
    box.hidden = false;
    const inGroup = (group: string) => keys.filter(k => PART[k].group === group);
    const groups = GROUPS.filter(g => inGroup(g).length);
    if (!inGroup(this.tipGroup).length) this.tipGroup = old ? PART[old.k].group : groups[0];
    const list = inGroup(this.tipGroup), pages = Math.ceil(list.length / 4);
    this.tipPage = Math.min(this.tipPage, pages - 1);
    box.innerHTML = '<strong>' + (old ? 'Swap ' + nameOf(old) : 'Fit tip') + '</strong>';
    const browse = (group: string, page: number) => {
      if (this.drag || (page === this.tipPage && group === this.tipGroup)) return;
      this.tipGroup = group;
      this.tipPage = page;
      this.show(arm.k, arm.size, arm.f);
      this.previewTip = -1;
      this.tips();
      sfx.ui();
    };
    for (const group of groups) {
      const tab = document.createElement('button');
      tab.textContent = group + ' · ' + inGroup(group).length;
      tab.setAttribute('aria-pressed', String(group === this.tipGroup));
      tab.onclick = () => browse(group, 0);
      box.append(tab);
    }
    const row = document.createElement('div');
    row.className = 'tip-row';
    box.append(row);
    const arrow = (step: number) => {
      const b = document.createElement('button');
      b.textContent = step < 0 ? '‹' : '›';
      b.setAttribute('aria-label', step < 0 ? 'Previous' : 'Next');
      b.disabled = this.tipPage + step < 0 || this.tipPage + step >= pages;
      b.onclick = () => browse(this.tipGroup, this.tipPage + step);
      return b;
    };
    if (pages > 1) {
      box.firstElementChild!.append(' · ' + (this.tipPage + 1) + '/' + pages);
      row.append(arrow(-1));
      box.onwheel = e => {
        if (e.ctrlKey || !(e.deltaY || e.deltaX)) return;
        e.preventDefault();
        browse(this.tipGroup, clamp(this.tipPage + Math.sign(e.deltaY || e.deltaX), 0, pages - 1));
      };
    }
    const shelf = document.createElement('div');
    shelf.className = 'tip-shelf';
    row.append(shelf);
    if (pages > 1) row.append(arrow(1));
    for (const k of list.slice(this.tipPage * 4, this.tipPage * 4 + 4)) {
      const pair = document.createElement('div');
      pair.className = 'tip-pair';
      shelf.append(pair);
      for (const size of [1, 2]) {
        const resize = old?.k === k;
        const f = (resize ? old.f : this.last[k]) ?? 0;
        const fit = tradeTip(this.g, this.sel, k, f, size);
        if (!fit) continue;
        box.hidden = false;
        const b = document.createElement('button'), c = document.createElement('canvas');
        const delta = genomeCost(fit.g) - genomeCost(this.g);
        const price = delta > 0 ? '−' + delta : delta < 0 ? '+' + -delta : 'Free';
        b.dataset.tip = k;
        b.dataset.size = String(size);
        b.setAttribute('aria-disabled', String(delta > this.left()));
        b.classList.toggle('refund', delta < 0);
        b.setAttribute('aria-label', SIZES[size] + ' ' + nameOf({ k, f }) + ', ' + price + ' DNA');
        c.width = c.height = 96;
        const x = c.getContext('2d')!;
        x.translate(48, 48);
        icon(x, k, size === 1 ? 64 : 88, 0, f, dyeOf(this.g));
        b.append(c);
        b.insertAdjacentHTML('beforeend', '<small>' + (size === 1 ? 'S ' : 'M ') + price + '</small>');
        b.onpointerenter = () => {
          if (this.drag) return;
          this.show(k, size, f);
          const left = Math.floor(this.left() - delta);
          const note = document.createElement('p');
          note.className = 'fit-note ' + (left < 0 ? 'weak' : 'good');
          note.textContent = (resize ? (size === 2 ? 'Enlarge' : 'Shrink') : old ? 'Replace ' + nameOf(old) : 'Fit on ' + nameOf(arm)) +
            ' · ' + (left < 0 ? 'Need ' + -left + ' more DNA' : left + ' DNA left');
          $('ed-info').firstElementChild?.after(note);
          this.preview = left < 0 ? null : fit.g;
          this.previewTip = fit.index;
        };
        b.onpointerleave = () => this.show(arm.k, arm.size, arm.f);
        b.onclick = () => {
          if (this.drag) return;
          const next = tradeTip(this.g, this.sel, k, f, size);
          if (!next) return;
          const missing = Math.ceil(genomeCost(next.g) - genomeCost(this.g) - this.left());
          if (missing > 0) { this.short('Need ' + missing + ' more DNA.'); return; }
          this.rivalOff(k);
          this.g = next.g;
          this.pick(next.index);
          this.show(k, size, f);
          this.refresh();
          sfx.snap();
        };
        pair.append(b);
      }
      const label = document.createElement('span');
      label.textContent = nameOf({ k, f: (old?.k === k ? old.f : this.last[k]) ?? 0 });
      pair.append(label);
    }
  }
  tool() {
    this.tips();
    const p = this.g.parts[this.sel], box = $('tb-forms'); box.innerHTML = ''; if (!p) return; const use = $('tb-use'), up = p.size < 4 ? costOf(p.k, p.size + 1) - costOf(p.k, p.size) : 0; $('tb-more').textContent = up ? `+ ${up} DNA` : '+'; ($('tb-more') as HTMLButtonElement).disabled = !up; ($('tb-less') as HTMLButtonElement).disabled = p.size < 2; use.hidden = !ACTIVE.includes(p.k); if (!use.hidden) use.innerHTML = `Fires: <b>${slotName(binds(this.g)[p.k] ?? 'auto')}</b>`; const F = FORMS[p.k]; box.hidden = !F; if (!F) return; box.style.gridTemplateColumns = `repeat(${F.length + 1}, 1fr)`;
    formsOf(p.k).forEach((n) => { const b = document.createElement('button'), c = document.createElement('canvas'); c.width = c.height = 104; const x = c.getContext('2d')!; x.translate(52, 52); icon(x, p.k, 88, 0, n, dyeOf(this.g)); b.append(c); b.insertAdjacentHTML('beforeend', `<span>${nameOf({ k: p.k, f: n })}</span>`); b.className = (p.f ?? 0) === n ? 'on' : ''; b.onpointerenter = () => this.show(p.k, p.size, n); b.onpointerleave = () => this.show(p.k, p.size, p.f); b.onclick = () => { p.f = n; this.last[p.k] = n; sfx.snap(); this.show(p.k, p.size, n); this.tool(); this.refresh(); }; box.append(b); });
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
    const box = $('ed-kits'); box.innerHTML = ''; const on = kitsOf(this.g.parts), far = (k: typeof KITS[number]) => on.has(k.key) ? -1 : k.need.filter((g) => !g.some((p) => this.s.parts.has(p))).length, all = [...KITS].sort((a, b) => far(a) - far(b)), n = Math.max(6, Math.min(12, all.filter((k) => far(k) < 1).length)); for (const k of all.slice(0, n)) {
      const d = document.createElement('button'); d.className = 'kit' + (on.has(k.key) ? ' on' : ''); const worn = (p: PartKey) => this.g.parts.some((q) => q.k === p), best = k.need.map((g) => g.find(worn) ?? g.find((p) => this.s.parts.has(p)) ?? g[0]);
      const c = document.createElement('canvas'); c.width = 74 * best.length; c.height = 74; const x = c.getContext('2d')!; best.forEach((p, i) => { x.save(); x.translate(37 + 74 * i, 37); if (!this.s.parts.has(p)) x.filter = 'brightness(0) invert(.75) opacity(.34)'; else if (!worn(p)) x.globalAlpha = 0.5; icon(x, p, 60); x.restore(); }); d.append(c); d.insertAdjacentHTML('beforeend', `<b>${k.name}</b>`); box.append(d);
      d.onpointerenter = () => { this.info = null; $('ed-info').innerHTML = `<h4>${k.name}</h4><p>${k.does}</p><p class="dimmer">Needs ${k.need.map((g) => g.map((p) => this.s.parts.has(p) ? PART[p].name.toLowerCase() : '<b class="weak">' + PART[p].name.toLowerCase() + '</b>').join(' or ')).join(', and ')} on the body.${on.has(k.key) ? ' <b>Working now.</b>' : ''}</p>`; };
    } if (n < all.length) box.insertAdjacentHTML('beforeend', `<span class="more">and ${all.length - n} more</span>`);
  }
  close() { this.open = false; this.lit = ''; $('editor').hidden = true; [...this.s.parts].forEach((p) => this.seen.add(p)); }
  sliders() { ($('ed-len') as HTMLInputElement).max = String(150 + 6 * (this.g.segs ?? 0)); ($('ed-hue') as HTMLInputElement).value = String(this.g.hue); ($('ed-len') as HTMLInputElement).value = String(Math.round(this.g.len * 100)); }
  left() { return this.s.dna - genomeCost(this.g) + genomeCost(this.from); }
  /** Round 129: the body is not the one it came in with (a part on or off, a size, a form, a segment). */
  changed() { const k = (g: Genome) => g.parts.map((p) => p.k + p.size + (p.f ?? 0) + JSON.stringify(p.hold ?? null)).sort().join() + '|' + (g.segs ?? 0); return k(this.g) !== k(this.from); }
  problem() { return live(this.g).some((p) => PART[p.k].group === 'Mouths') ? '' : 'It has no mouth. It would starve.'; }

  // ── Changing things ────────────────────────────────────────────────────────
  /** One size up or down. i is its place in the body, or -1 while it is in the hand. */
  resize(p: Placed, d: number, i: number) {
    const size = clamp(p.size + d, 1, 4); if (size === p.size) return; const more = costOf(p.k, size) - (i < 0 ? 0 : costOf(p.k, p.size));
    if (d > 0 && more > this.left()) { this.short(`${SIZES[size]} ${PART[p.k].name.toLowerCase()}: you need ${more} DNA and have ${Math.floor(this.left())}.`); return; }
    if (i >= 0) {
      // Its neighbours may shuffle along to make room.
      const t = cloneGenome(this.g); t.parts[i].size = size; if (!fits(t, this.s.tier)) { this.say(`No free socket left ${p.side ? 'on that side' : 'next to it'}. Make something else smaller, or press "+ 2 sockets" at the top to add a body segment.`); return; } settle(t, this.s.tier); this.g = t;
    } else p.size = size;
    sfx.snap(); this.show(p.k, size, p.f); this.refresh();
  }
  /** Dec 25 2026 (Collins: turning a part has to change where it bites and fires): one step around, the way the button's arrow goes on the screen, as far as it can turn. */
  turn(p: Placed, d: number) { const k = p.side > 0 || (!p.side && p.s < 0.5) ? 1 : -1, [lo, hi] = turnRange(p), r = clamp((p.rot || 0) + d * k * 0.26, lo, hi); if (Math.abs(r - (p.rot || 0)) < 1e-6) { this.say('It turns no farther that way.'); return; } p.rot = r; sfx.ui(); }
  /** Which way a part points on the screen (the body faces right). */
  dirOf(p: Placed) { return !p.side ? (p.s > 0.5 ? p.rot || 0 : Math.PI - (p.rot || 0)) : p.side * faceOf(p); }
  /** The tip of a jointed limb, where it holds a part. */
  tip(p: Placed) { const o = this.pos(p), a = this.dirOf(p), l = this.geo().U * LIMB_LEN(p.size) * limbOf(p).len; return { x: o.x + Math.cos(a) * l, y: o.y + Math.sin(a) * l }; }
  /** The limb whose tip is under the pointer. */
  limbAt() { const R = this.geo().U * 0.075; let best: Placed | null = null, bd = R; for (const p of this.g.parts) if (p.k === 'limb') { const t = this.tip(p), d = Math.hypot(t.x - this.mx, t.y - this.my); if (d < bd) { bd = d; best = p; } } return best; }
  off(i: number) { this.g.parts.splice(i, 1); this.pick(-1); this.hover = -1; sfx.snap(); this.refresh(); }
  copy(p: Placed) {
    const c = costOf(p.k, p.size); if (c > this.left()) { this.short(`Another costs ${c} DNA. You have ${Math.floor(this.left())}.`); return; } const side = p.side || (PART[p.k].belly ? 1 : -1), T = this.s.tier;
    if (!addPart(this.g, T, p.k, p.size, p.s, side) && !addPart(this.g, T, p.k, p.size, p.s, (PART[p.k].belly ? 1 : -side) as 1 | -1)) { this.say('No room for another that size.'); return; } Object.assign(this.g.parts[this.g.parts.length - 1], { rot: p.rot, f: p.f }); sfx.snap(); this.refresh();
  }
  /** One body segment more or less: a little length, and a socket on the back and on the belly. */
  segment(d: number) {
    const n = this.g.segs ?? 0, T = this.s.tier, cost = segCost(n + 1) - segCost(n); if (d > 0 && n >= segCap(T)) { this.say(`${segCap(T)} is as many as a body can have in this sea. Every new sea allows one more.`); return; } if (d < 0 && !n) return; if (d > 0 && cost > this.left()) { this.short(`Another segment costs ${cost} DNA. You have ${Math.floor(this.left())}.`); return; }
    const t = cloneGenome(this.g); t.segs = n + d; t.len = clamp(t.len + 0.06 * d, 0.7, 1.5 + 0.06 * t.segs); if (!fits(t, T)) { this.say('Its sockets are in use. Take something off first.'); return; } settle(t, T); this.g = t; sfx.snap(); this.sliders(); this.refresh();
  }
  fatten(i: number, v: number) { this.g.girth[i] = clamp(v, 0.55, 1.75); this.refresh(); }
  stretch(v: number) { const t = cloneGenome(this.g); t.len = clamp(v, 0.7, 1.5 + 0.06 * (t.segs ?? 0)); if (!fits(t, this.s.tier)) { this.say('A shorter body has fewer sockets than you are using.'); this.sliders(); return; } const n = sockets(this.g, this.s.tier); if (sockets(t, this.s.tier) !== n) settle(t, this.s.tier); this.g = t; this.sliders(); this.refresh(); }
  pick(i: number) {
    this.tipGroup = '';
    this.tipPage = 0;
    this.sel = i;
    const part = this.g.parts[i];
    $('ed-tool').dataset.dock = part?.k === 'limb' ? (part.side > 0 ? 'top' : 'bottom') : '';
    $('ed-tool').hidden = i < 0; this.tool();
  }

  // ── Panels ─────────────────────────────────────────────────────────────────
  cards() {
    const gone = this.s.kinds >= this.s.memory ? this.s.fading() : undefined; $('ed-mem').innerHTML = gone ? `Your line is full. The next new part replaces <b>${PART[gone].name}</b>, the longest unused.` : `Your line remembers ${Math.min(this.s.kinds, this.s.memory)} of ${this.s.memory} kinds of part.`;
    { const n = live(this.g).length, room = roomFor(this.s.tier), over = n - room; $('ed-mem').innerHTML += over > 0 ? ` <b class="weak">${n} parts, room for ${room}: ${Math.round(over * CROWD * 100)}% slower.</b>` : ` ${n} of ${room} parts before the body is crowded.`; }
    const box = $('ed-parts'); box.innerHTML = '';
    /* Round 129 (R126b, the round 126 critic, f08: "dozens of '?' boxes … a first mate should offer a few obvious choices"): only the parts this line knows are shown, and a kind with none is left out. The line under them says how many it remembers. */
    for (const grp of GROUPS) {
      const mine = PARTS.filter((x) => x.group === grp && this.s.parts.has(x.key)); if (!mine.length) continue;
      const h = document.createElement('h3'); h.textContent = grp; box.append(h); const row = document.createElement('div'); row.className = 'row'; box.append(row);
      for (const p of mine) {
        const have = this.s.parts.has(p.key), b = document.createElement('button'); b.className = 'card' + (have ? '' : ' locked') + (p.key === gone ? ' fading' : '') + (have && !this.seen.has(p.key) && this.s.gen > 1 ? ' new' : '') + (have && this.bonds(p.key).length ? ' bonds' : ''); b.dataset.k = p.key; b.setAttribute('aria-label', have ? `${p.name}, ${p.cost} DNA` : 'Unknown part');
        const c = document.createElement('canvas'); c.width = c.height = 112; const x = c.getContext('2d')!; x.translate(56, 56); if (!have) x.filter = 'brightness(0) invert(.75) opacity(.34)'; icon(x, p.key, 84, 0, have ? this.last[p.key] ?? 0 : 0, have ? dyeOf(this.g) : undefined); b.append(c); const t = document.createElement('span'); t.textContent = have ? String(p.cost) : '?'; b.append(t); row.append(b);
        b.onpointerleave = () => {
          this.preview = null;
          if (!this.infoSize && this.info === p.key) {
            this.info = null;
            $('ed-info').querySelector('.fit-note')?.remove();
          }
        };
        b.onpointerenter = () => { if (!this.drag) this.show(p.key, 0, this.last[p.key]); };
        b.onpointerdown = (e) => { e.preventDefault(); this.at(e); if (!have) return; if (p.cost > this.left()) { this.short(`That costs ${p.cost} DNA. You have ${Math.floor(this.left())}.`); return; } const selected = this.sel; this.pick(-1); this.drag = { selected, p: { k: p.key, s: 0.5, side: -1, rot: 0, size: 1, f: this.last[p.key] ?? 0 }, isNew: true, x: this.mx, y: this.my, moved: false }; this.show(p.key, 1, this.last[p.key]); sfx.ui(); };
      }
    }
  }
  /** The mutations of this line that this part works with. */
  bonds(k: PartKey) { return [...(this.s.run?.muts ?? [])].filter((m) => m !== 'junk' && BONDS[m].with.includes(k)); }
  previewTip = -1;
  preview: Genome | null = null;
  infoSize = 0; infoForm = 0;
  show(k: PartKey | null, size = 0, f = 0) {
    this.preview = null;
    this.infoSize = size; this.infoForm = f; this.info = k; const el = $('ed-info'); el.scrollTop = 0; if (!k) { /* round 129 (R126b: "a wall of instructions"): until the body changes, only the first step; the rest once it has */ el.dataset.stage = String(this.changed()); el.innerHTML = '<p class="first"><b>Drag</b> a part to a socket. Drag it off to get its DNA back.</p>' + (this.changed() ? '<p><b>Wheel</b> over a part to change its size. A bigger part covers more sockets, and does more with each of them than small ones would.</p><p><b>Click</b> a part to choose its form, turn it or copy it. Most parts come in three forms at the same price. Pull the dots in the body to fatten or thin it, and the ruler to make it longer. <b>Body segments</b> cost DNA and add a socket above and below.</p>' : ''); return; }
    const p = PART[k], form = formOf({ k, f }), name = nameOf({ k, f }), others = FORMS[k] ? formsOf(k).filter((n) => n !== (f || 0)).map((n) => nameOf({ k, f: n })) : [], T = this.s.T, arm = armOf({ k, f, size: size || 1, s: 0, side: 0, rot: 0 }), goes = this.bonds(k), who = [...new Set([...T.small, ...T.peers, ...T.hunters, this.s.giant, ...T.fixed])].filter((i) => BEAST[i].parts.includes(k)).map((i) => BEAST[i].name), w = works(k, this.s.tier);
    el.innerHTML = !this.s.parts.has(k) && p.trophy ? `<h4>${p.name}</h4><p>${p.does}</p><p class="dimmer">No animal you can kill carries it. ${TROPHY_HOW[p.trophy]}</p>` : this.s.parts.has(k) ? `<h4>${size ? SIZES[size] + ' ' + name.toLowerCase() : name} <b>${size ? costOf(k, size) : p.cost} DNA</b></h4>${form ? `<p class="form">${form.does}</p>${against(k, form) ? `<p class="dimmer">${against(k, form)}</p>` : ''}` : ''}${size ? `<p class="form">${size > 1 ? `Works ${Math.round(POWER[size] / POWER[1] * 10) / 10} times as hard as a small one.` : 'Medium works 2.2 times as hard, huge 5.4 times.'}</p>` : ''}${arm ? `<p class="goes">${WAYS[arm.way]}. ${Math.round(punch({ k, f, size: size || 1, s: 0, side: 0, rot: 0 }) * this.s.stat(this.g).arms * 10) / 10} damage every ${arm.every} seconds${[arm.stun && 'stuns', arm.push && 'throws back', arm.poison && 'poisons', arm.bleed && 'bleeds', arm.slow && 'slows', arm.leech && 'feeds you', arm.pierce && 'goes through shell'].filter(Boolean).map((x) => ', ' + x).join('')}.${ACTIVE.includes(k) ? ' Can go on a button.' : ''}</p>` : ''}${goes.map((m) => `<p class="goes"><b>${MUT[m].name}:</b> ${BONDS[m].does}</p>`).join('')}<p${form ? ' class="dimmer"' : ''}>${p.does}</p><p class="dimmer">${p.where}${w < 0.995 ? ` <b class="${w < 0.6 ? 'weak' : ''}">At your size it works at ${Math.round(w * 100)}%.</b>` : ''}</p>${others.length ? `<p class="dimmer">Also as <b>${others.slice(0, -1).join('</b>, <b>')}${others.length > 1 ? '</b> and <b>' : ''}${others[others.length - 1]}</b>: click it on the body.</p>` : ''}<p class="sci">${form?.science ?? p.science}</p>` : `<h4>Unknown part</h4><p>${who.length ? 'Carried in these waters by ' + who.slice(0, 4).join(', ') + '. Kill one, and eat what it drops.' : 'Nothing in these waters carries it. Watch for carcasses sinking from above.'}</p>`;
    if (this.s.parts.has(k)) {
      const pair = SEA_SYNERGIES.find(y => y.org === k || y.part.includes(k));
      if (pair) {
        const worn = new Set<string>(live(this.g).map(p => p.k));
        const mates = (pair.org === k ? pair.part : [pair.org]) as PartKey[];
        const action = [
          ...mates.filter(m => worn.has(m)).map(m => (worn.has(k) ? 'Active: ' : '+ ') + PART[m].name),
          ...mates.filter(m => !worn.has(m) && this.s.parts.has(m)).map(m => PART[m].name + ' (' + PART[m].cost + ' DNA)')
        ].join(' / ') || 'Unknown part';
        el.firstElementChild?.insertAdjacentHTML('afterend', `<p class="pair-note"><b>${pair.name}</b> &middot; ${action}<br>${pair.does}</p>`);
      }
      if (!size && !this.drag) {
        const fit = fitPart(this.g, this.s.tier, k, 1, f, this.sel);
        const trial = fit?.g;
        this.previewTip = fit?.tip ? fit.index : -1;
        const missing = Math.ceil(p.cost - this.left());
        const detail = !trial ? 'No free socket. Shrink a part or add a segment.'
          : missing > 0 ? 'Need ' + missing + ' more DNA.'
          : 'Click to fit &middot; ' + Math.floor(this.s.dna + genomeCost(this.from) - genomeCost(trial)) + ' DNA left';
        if (trial && missing <= 0) this.preview = trial;
        el.firstElementChild?.insertAdjacentHTML('afterend', '<p class="fit-note ' + (this.preview ? 'good' : 'weak') + '">' +
          (this.preview && fit?.tip ? '<b>' + nameOf(fit.g.parts[fit.index]) + '</b> &middot; ' : '') + detail + '</p>');
      }
    }
    { const r = rivalsOf(k); if (r.length && this.s.parts.has(k)) el.innerHTML = el.innerHTML.replace('</h4>', '</h4>' + r.map((x) => { const on = this.g.parts.some((q) => q.k === x.k && !q.loan); return `<p class="rival${on ? ' on' : ''}"><b>${on ? `Takes off your ${PART[x.k].name.toLowerCase()}` : `Rules out ${PART[x.k].name.toLowerCase()}`}.</b> ${x.why}</p>`; }).join('')); }
  }
  /** Takes off what k rules out, and says so. */
  rivalOff(k: PartKey) { const r = rivalsOn(this.g, k); if (!r.length) return; this.g = clearFor(this.g, k); this.say(`${r.map((x) => PART[x.k].name).join(' and ')} came off. ${r[0].why}`); }
  say(t: string) { this.owed = ''; $('ed-warn').textContent = t; this.flash = 3.5; /* round 47: read aloud */ readAloud(t); }
  /** The funds and body a DNA shortfall was quoted for. Once either changes the quote is wrong, so refresh() takes it down. */
  owed = '';
  quote() { return this.left() + '|' + JSON.stringify([this.g.segs ?? 0, this.g.parts, LAYERS.map(([l]) => this.g[l] ?? null)]); }
  short(t: string) { this.say(t); this.owed = this.quote(); }
  hush() { this.owed = ''; this.flash = 0; $('ed-warn').textContent = ''; }
  refresh() {
    if (this.owed && this.owed !== this.quote()) this.hush();
    this.tips();
    const lit = this.g.parts.map((p) => p.k).sort().join(); if (lit !== this.lit) { const had = kitsOf(this.lit.split(',').filter(Boolean).map((k) => ({ k: k as PartKey, s: 0, side: 0, size: 1, rot: 0 }))), now = kitsOf(this.g.parts); if (this.lit && [...now].some((k) => !had.has(k))) sfx.part(); this.lit = lit; this.kits(); }
    const T = this.s.tier, a = this.s.stat(this.s.me.g), b = this.s.stat(this.g), L = this.left(), r = room(this.g, T); $('ed-dna').textContent = String(Math.floor(L)); $('ed-cap').textContent = `${r.used} of ${r.all} sockets used` /* round 143: what adds more is the button under it */; /* Dec 26 2026 (Collins: "how do we expand the body or get more of those, it's not obvious") */ $('ed-cap').classList.toggle('weak', r.used >= r.all); { const n = this.g.segs ?? 0, c = segCost(n + 1) - segCost(n), full = n >= segCap(T), gb = $('ed-grow') as HTMLButtonElement; gb.hidden = full; gb.textContent = `+ 2 sockets \u00b7 ${c} DNA`; gb.title = `Add a body segment for ${c} DNA: one more ring of the body, with a socket on its back and one on its belly`; gb.disabled = c > L; gb.classList.toggle('call', r.used >= r.all && c <= L); } { /* Round 137 (real time, seas 6 and 7: the line reached the late seas on 2,540 DNA with a growth spurt at 1,050; the spurt was offered only as a key in play, and this screen, where DNA is spent, never named it): what the body cannot use buys a growth spurt here */ const sp = this.s.spurtCost(), e = $('ed-spurt') as HTMLButtonElement; e.hidden = L < sp; if (!e.hidden) { e.innerHTML = `<b>Growth spurt, ${sp.toLocaleString('en-US')} DNA</b><small>${Math.round(this.s.growth / this.s.need * 100)}% of the way to the next sea, then ${Math.round(Math.min(1, this.s.growth / this.s.need + 0.3) * 100)}%</small>`; e.onclick = () => { if (this.s.spurt()) { sfx.snap(); this.refresh(); } }; } } { const c = this.s.clutch(b); $('ed-brood').innerHTML = this.s.m('cannibal') ? `<b>${Math.max(2, c.n)} rivals</b> hatch with you. Eat them first.` : c.n ? `<b>${c.n} young</b> hatch with you: +${c.n * 5}% DNA, and a body to go on in if you die.${c.why.length ? ` <i>3 ${c.why.map(([w, n]) => (n > 0 ? '+ ' : '− ') + Math.abs(n) + ' ' + w).join(' ')}</i>` : ''}` : 'No young hatch with you.'; }
    const rows: [string, number, number, number][] = [['Speed', a.speed, b.speed, 330], ['Floor speed', a.speed + a.floor, b.speed + b.floor, 400], ['Turning', a.turn, b.turn, 5], ['Health', a.hp, b.hp, 24], ['Sight', a.sight, b.sight, 900], ['Bite', biteRate(this.s.me.g, T, a), biteRate(this.g, T, b), 16], ['Weapons', armRate(this.s.me.g, a), armRate(this.g, b), 10], ['Spines', a.spines, b.spines, 12], ['Armor', a.plates, b.plates, 9], ['Dodging', a.slip + a.flinch, b.slip + b.flinch, 0.8], ['Breath', a.breathBack, b.breathBack, 0.45], ['Food value', a.food, b.food, 1.7]];
    $('ed-stats').innerHTML = rows.filter(([, x, y]) => Math.max(Math.abs(x), Math.abs(y)) > 1e-6 /* round 129 (R126b, "~14 stat bars"): a row that is nothing now and nothing after is left out */).map(([n, x, y, m]) => `<div class="st"><span>${n}</span><i><u style="width:${clamp(Math.min(x, y) / m * 100, 0, 100)}%"></u><em class="${y >= x ? 'up' : 'down'}" style="width:${clamp(Math.abs(y - x) / m * 100, 0, 100)}%"></em></i></div>`).join('') + `<div class="eats">${b.graze ? '<span class="good">Eats only plants: more health, weapons 30% harder, a herd, and the stampede.</span>' : b.split > 0.005 ? `<span class="bad">Eats plants and meat: two guts to feed, so every mouthful is worth ${Math.round(b.split * 100)}% less. A gut helps.</span>` : b.plant && b.meat ? 'Eats plants and meat' : b.plant ? 'Eats plants' : b.meat ? 'Eats meat only' : 'Cannot eat'}</div>`; { const n = this.g.segs ?? 0, c = segCost(n + 1) - segCost(n), full = n >= segCap(T), more = $('ed-seg-more') as HTMLButtonElement; $('ed-seg-n').textContent = `${n} of ${segCap(T)}`; more.textContent = full ? 'Most for this sea' : `+ ${c} DNA`; more.disabled = full; more.style.color = c > L && !full ? '#ff9a7c' : ''; ($('ed-seg-less') as HTMLButtonElement).disabled = !n; } if (this.sel >= 0) this.tool();
    // Compare with the parent, including parts carried on limbs. A second fin keeps the pair alive.
    const worn = new Set<string>(live(this.g).map(p => p.k));
    const ready = new Set<string>();
    for (const y of SEA_SYNERGIES) {
      if (worn.has(y.org) && !y.part.some(k => worn.has(k))) y.part.forEach(k => ready.add(k));
      if (!worn.has(y.org) && y.part.some(k => worn.has(k))) ready.add(y.org);
    }
    const pairs = SEA_SYNERGIES.filter(y => a.syns?.has(y.key) || b.syns?.has(y.key));
    if (pairs.length) $('ed-stats').insertAdjacentHTML('afterbegin', pairs.map(y => {
      const state = !b.syns?.has(y.key) ? 'Lost' : a.syns?.has(y.key) ? 'Active' : 'New';
      return `<div class="pair-line ${state === 'Lost' ? 'lost' : ''}" title="${y.does} ${y.look}"><b>${state}</b> ${y.name}</div>`;
    }).join(''));
    if (this.info) this.show(this.info, this.infoSize, this.infoForm);
    this.layers(); if (this.info === null && !this.drag && $('ed-info').dataset.stage !== String(this.changed())) this.show(null); /* round 129: the help's next step, once the body has changed */ const why = this.problem(); ($('ed-go') as HTMLButtonElement).disabled = !!why; if (why) { $('ed-warn').textContent = why; this.flash = 99; } else if (this.flash > 50) this.flash = 0;
    document.querySelectorAll<HTMLElement>('#ed-parts .card').forEach(c => {
      const k = c.dataset.k as PartKey, dear = PART[k].cost > L;
      const partner = ready.has(k) && this.s.parts.has(k);
      const canFit = partner && !dear && !!fitPart(this.g, T, k);
      c.classList.toggle('pair-ready', canFit);
      c.classList.toggle('pair-wait', partner && !canFit);
      c.classList.toggle('dear', dear);
    });
  }

  // ── Where things are on the screen ─────────────────────────────────────────
  geo() { const W = this.cv.width, H = this.cv.height, U = Math.min(W * 0.31, H * 0.56); return { cx: W * 0.515, cy: H * 0.47, U, L: U * this.g.len }; }
  /** The middle of a part as drawn. */
  /** Dec 26 2026 (Collins: "I could change some features like my mouth and not others like old eye spots and cilia"): a part is caught anywhere along what is drawn of it, from its socket out to where a whip, a tail or a fringe ends, not only at its socket. */
  reach(p: Placed, q: { x: number; y: number }) { const k = this.geo().U * SCALE[p.size], out = (p.side ? 0.25 : 1) * k, dx = p.side ? 0 : p.s > 0.5 ? 1 : -1, dy = p.side ? p.side : 0, t = Math.max(-0.15 * k, Math.min(out, (this.mx - q.x) * dx + (this.my - q.y) * dy)); return Math.hypot(q.x + dx * t - this.mx, q.y + dy * t - this.my); }
  pos(p: Placed) { const { cx, cy, L, U } = this.geo(), k = U * SCALE[p.size], organ = PART[p.k].group === 'Organs' && p.k !== 'gill'; if (!p.side) return { x: cx - L / 2 + p.s * L + (p.s > 0.5 ? 1 : -1) * (organ ? 0 : 0.09 * k), y: cy }; const e = skin(this.g, p.s, p.side) * L; return { x: cx - L / 2 + p.s * L, y: cy + p.side * (organ ? e * 0.35 : e + (OUT[p.k] ?? 0.03) * k) }; }
  at(e: PointerEvent) {
    const r = this.cv.getBoundingClientRect(); this.mx = (e.clientX - r.left) * this.cv.width / r.width; this.my = (e.clientY - r.top) * this.cv.height / r.height; if (!this.open) return;
    if (this.drag) { if (Math.hypot(this.mx - this.drag.x, this.my - this.drag.y) > 7) this.drag.moved = true; return; }
    const { cx, cy, U } = this.geo(); if (this.grip === 'len') { this.stretch(Math.round((this.mx - cx) * 2 / U * 20) / 20); return; } if (this.grip) { const d = (this.my - this.grip.y) * (this.grip.y > cy + 2 ? 1 : -1); this.fatten(this.grip.i, this.grip.was + d / (U * 0.13)); return; }
    const h = this.under(); if (this.hover >= 0) { const p = this.g.parts[this.hover]; this.show(p.k, p.size, p.f); }
    this.cv.style.cursor = this.hover >= 0 ? 'grab' : h === 'len' ? 'ew-resize' : h !== null ? 'ns-resize' : 'default';
  }
  /** Finds the part under the pointer, or else the shape handle there. */
  under() {
    const { U } = this.geo(); let best = 1e9; this.hover = -1; this.g.parts.forEach((p, i) => { const q = this.pos(p), d = this.reach(p, q); if (d < Math.max(U * 0.028, U * 0.062 * SCALE[p.size]) && d < best) { best = d; this.hover = i; } });
    return this.hover < 0 ? this.handle() : null;
  }
  ruler() { const { cx, cy, L, U } = this.geo(); return { y: cy + U * 0.52, a: cx - L / 2, b: cx + L / 2 }; }
  /** The shape handle under the pointer: 0 to 4 along the body, 'len' for the end of the ruler. */
  handle(): number | 'len' | null { const { cx, cy, L } = this.geo(), q = this.ruler(); if (Math.hypot(this.mx - q.b, this.my - q.y) < 20 * devicePixelRatio) return 'len'; for (let i = 0; i < 5; i++) if (Math.hypot(this.mx - this.hx(i, cx, L), this.my - cy) < 15 * devicePixelRatio) return i; return null; }
  hx(i: number, cx: number, L: number) { return cx - L / 2 + (0.08 + 0.84 * i / 4) * L; }
  /** Round 50: for films, the body without its shape knobs (the trailer showed them as stray dots on the animal). */
  clean = false;
  station() { const { cx, cy, L, U } = this.geo(), s = (this.mx - cx + L / 2) / L; return s < 0 || s > 1 || Math.abs(this.my - cy) > U * 0.25 ? -1 : Math.round(s * 4); }
  /** The sockets the part in the hand would take: where, or why not. */
  aim(): { s: number; side: -1 | 0 | 1 } | string | null {
    const { cx, cy, L, U } = this.geo(), p = this.drag!.p, s = (this.mx - cx + L / 2) / L, dy = Math.abs(this.my - cy); if (s < -0.28 || s > 1.28 || dy > U * 0.42) return null;
    const end = (s < 0.03 || s > 0.97) && dy < U * 0.16, side = end ? 0 : this.my < cy ? -1 : 1; const no = refuses(p.k, side); if (no) return no;
    const g = clearFor(this.g, p.k); return spotFor(g, this.s.tier, p.k, p.size, s, side) ?? (end ? spotFor(g, this.s.tier, p.k, p.size, s, this.my < cy ? -1 : 1) : null) ?? 'No free sockets there.';
  }
  drop() {
    const d = this.drag!; this.drag = null; const p = d.p, T = this.s.tier;
    if (d.isNew && costOf(p.k, p.size) > this.left()) { this.short(`That costs ${costOf(p.k, p.size)} DNA. You have ${Math.floor(this.left())}.`); this.refresh(); return; }
    if (d.from && (!d.moved || !this.limbAt())) { if (!d.moved || !holds(p.k)) { d.from.hold = { k: p.k, size: p.size, f: p.f }; this.refresh(); return; } }
    /* Dec 25 2026: dropped on the tip of a jointed limb, a mouth, weapon or sense small or medium is held there (and what it held before goes) */ const lb = d.moved && p.k !== 'limb' ? this.limbAt() : null; if (lb) { if (!holds(p.k)) this.say('A limb holds a mouth, a weapon or a sense.'); else if (p.size > 2) this.say('A limb holds only a small or medium part. Make it smaller first.'); else { lb.hold = { k: p.k, size: p.size, f: p.f }; sfx.snap(); this.refresh(); return; } if (d.from) { d.from.hold = { k: p.k, size: p.size, f: p.f }; this.refresh(); return; } }
    if (!d.moved) {
      // A click: on a part it selects it, on a card it puts the part where it usually goes.
      if (!d.isNew) { this.g.parts.push(p); this.pick(this.g.parts.length - 1); } else {
        const next = fitPart(this.g, T, p.k, p.size, p.f, d.selected);
        if (next) {
          this.rivalOff(p.k);
          this.g = next.g;
          sfx.snap();
          this.pick(next.index);
        } else this.say('No free socket. Shrink a part or add a segment.');
      }
      this.refresh(); return;
    }
    this.drag = d; const q = this.aim(); this.drag = null;
    if (q && typeof q === 'object') { this.rivalOff(p.k); p.s = q.s; p.side = q.side; this.g.parts.push(p); if (!q.side && p.size > 1) settle(this.g, T); sfx.snap(); if (d.isNew) this.pick(this.g.parts.length - 1); } else { if (typeof q === 'string') { this.say(q); if (!d.isNew && addPart(this.g, T, p.k, p.size, p.s, p.side)) Object.assign(this.g.parts[this.g.parts.length - 1], { f: p.f, rot: p.rot }); } sfx.ui(); } this.refresh();
  }

  /** While a part is held over a place it can go, the warning line says which of yours it would take off. */
  clash = '';
  warnRival(q: ReturnType<Editor['aim']>) { const r = this.drag && q && typeof q === 'object' ? rivalsOn(this.g, this.drag.p.k) : [], t = r.length ? `Drop it and your ${r.map((x) => PART[x.k].name.toLowerCase()).join(' and ')} comes off.` : ''; if (t === this.clash) return; this.clash = t; if (t) { $('ed-warn').textContent = t; this.flash = 2; } }
  // ── Drawing ────────────────────────────────────────────────────────────────
  draw(dt: number) {
    this.time += dt; this.morph = Math.max(0, this.morph - dt); const c = this.cv.getContext('2d')!, W = this.cv.width, H = this.cv.height, { cx, cy, L, U } = this.geo(), T = this.s.tier, px = devicePixelRatio; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.imageSmoothingQuality = 'high';
    const bg = pic('bg_nest') ?? pic('bg_' + this.s.T.bg); if (bg) { const k = Math.max(W / bg.naturalWidth, H / bg.naturalHeight); c.drawImage(bg, (W - bg.naturalWidth * k) / 2, (H - bg.naturalHeight * k) / 2, bg.naturalWidth * k, bg.naturalHeight * k); }
    const g = c.createRadialGradient(cx, cy, U * 0.25, cx, cy, W * 0.6); g.addColorStop(0, 'rgba(4,26,32,.3)'); g.addColorStop(1, 'rgba(2,10,14,.93)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    // The animal you were, going.
    const k = this.morph / 2.4, body = this.morph > 0 ? clamp(1.35 - k * 1.7, 0, 1) : 1; if (this.morph > 0) { c.globalAlpha = clamp((k - 0.3) / 0.45, 0, 1); drawBeast(c, PLAN[this.g.plan].beast, cx, cy, U, this.time); c.globalAlpha = body; }
    const q = this.drag?.moved ? this.aim() : null, view = this.drag && q && typeof q === 'object' ? clearFor(this.g, this.drag.p.k) : cloneGenome(this.g); this.warnRival(q); let held = !!this.drag?.moved, lit = this.hover;
    if (this.drag && q && typeof q === 'object') { view.parts.push({ ...this.drag.p, ...q }); lit = view.parts.length - 1; held = false; } else if (this.drag && !this.drag.moved && !this.drag.isNew) { view.parts.push(this.drag.p); lit = view.parts.length - 1; } else if (this.sel >= 0) lit = this.sel;
    const trial = !this.drag && !this.clean && this.info ? this.preview : null;
    if (trial) lit = this.previewTip >= 0 ? this.previewTip : trial.parts.length - 1;
    const pose = straight(trial ?? view, cx, cy, U, this.time * 2.2); pose.amp = 0.004; drawBody(c, pose, T, lit);
    c.globalAlpha = body; this.dots(c, trial ?? view, q);
    if (trial) {
      const o = this.previewTip >= 0 ? this.tip(trial.parts[lit]) : this.pos(trial.parts[lit]);
      c.save();
      c.strokeStyle = '#89e6d7';
      c.lineWidth = 2 * px;
      c.shadowColor = '#0d403c';
      c.shadowBlur = 5 * px;
      c.setLineDash([7 * px, 4 * px]);
      c.lineDashOffset = -this.time * 15 * px;
      c.beginPath();
      c.arc(o.x, o.y, U * (0.1 + Math.sin(this.time * 5) * 0.006), 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
    /* Dec 25 2026: the way a mouth, a weapon that fires ahead or a limb points, for the one picked or under the pointer; and the tip of every limb, where a part can be dropped */ if (!this.clean) { const sp = this.g.parts[this.sel >= 0 ? this.sel : this.hover]; if (sp && !trial && !this.drag && (PART[sp.k].group === 'Mouths' || armOf(sp)?.way === 'front' || sp.k === 'limb')) { const o = sp.k === 'limb' ? this.tip(sp) : this.pos(sp), a = this.dirOf(sp), l = U * 0.16, hx = o.x + Math.cos(a) * l, hy = o.y + Math.sin(a) * l; c.save(); c.strokeStyle = 'rgba(255,233,168,.85)'; c.fillStyle = 'rgba(255,233,168,.85)'; c.lineWidth = 2 * px; c.setLineDash([6 * px, 5 * px]); c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(hx, hy); c.stroke(); c.setLineDash([]); c.beginPath(); c.moveTo(hx + Math.cos(a) * 9 * px, hy + Math.sin(a) * 9 * px); c.lineTo(hx + Math.cos(a + 2.5) * 9 * px, hy + Math.sin(a + 2.5) * 9 * px); c.lineTo(hx + Math.cos(a - 2.5) * 9 * px, hy + Math.sin(a - 2.5) * 9 * px); c.fill(); c.restore(); }
      if (this.drag?.moved && this.drag.p.k !== 'limb') for (const p of this.g.parts) if (p.k === 'limb') { const t = this.tip(p), on = this.limbAt() === p; c.save(); c.strokeStyle = on ? '#ffe9a8' : 'rgba(232,220,192,.7)'; c.lineWidth = (on ? 3 : 2) * px; c.setLineDash([4 * px, 4 * px]); c.beginPath(); c.arc(t.x, t.y, U * (on ? 0.06 : 0.045), 0, 7); c.stroke(); c.restore(); } }
    if (held) { c.save(); c.translate(this.mx, this.my); c.globalAlpha = 0.85; const p = this.drag!.p; drawPart(c, { ...p, side: PART[p.k].belly ? 1 : -1, s: 0.9 }, U, dyeOf(this.g), { phase: this.time * 2, bite: 0 }); c.restore(); if (typeof q === 'string') { c.fillStyle = '#ff9a7c'; c.textAlign = 'center'; c.font = `500 ${Math.round(H * 0.019)}px Bahnschrift, "Segoe UI", sans-serif`; c.fillText(q, this.mx, this.my - U * 0.16); } }
    // The ruler under it is its real size now, and its end is the length handle.
    const cm = this.s.cm(), r = this.ruler(), hot = !this.drag && (this.grip === 'len' || this.handle() === 'len'); c.strokeStyle = 'rgba(232,220,192,.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(r.a, r.y - 7); c.lineTo(r.a, r.y + 7); c.moveTo(r.a, r.y); c.lineTo(r.b, r.y); c.stroke(); this.knob(c, r.b, r.y, hot, px, true); c.fillStyle = '#e8dcc0'; c.textAlign = 'center'; c.font = `500 ${Math.round(H * 0.018)}px Bahnschrift, "Segoe UI", sans-serif`; c.fillText(size(cm * this.g.len), cx, r.y + H * 0.033);
    if (!this.drag && !this.clean) { const on = this.station() >= 0 || !!this.grip; for (let i = 0; i < 5; i++) { const x = this.hx(i, cx, L), h = this.grip && this.grip !== 'len' ? this.grip.i === i : this.hover < 0 && this.handle() === i; if (h) { const e = skin(this.g, i / 4, -1) * L, e1 = skin(this.g, i / 4, 1) * L; c.strokeStyle = 'rgba(255,233,168,.75)'; c.lineWidth = 1.5 * px; c.setLineDash([5, 6]); c.beginPath(); c.moveTo(x, cy - e); c.lineTo(x, cy + e1); c.stroke(); c.setLineDash([]); } c.globalAlpha = (h ? 1 : on ? 0.8 : 0.34) * body; this.knob(c, x, cy, h, px, false); } c.globalAlpha = 1; }
    if (this.sel >= 0 && this.g.parts[this.sel]) { const p = this.g.parts[this.sel], o = this.pos(p), el = $('ed-tool'), far = U * (0.14 + 0.15 * SCALE[p.size]) / px; /* round 129 (R126b, f44: the third form ran under the right panel): the popup stays between the two panels, no wider than the gap */ const L0 = $('ed-left').getBoundingClientRect().right + 8, R0 = $('ed-right').getBoundingClientRect().left - 8, gap = Math.max(240, R0 - L0); el.style.maxWidth = gap + 'px'; const hw = Math.min(el.offsetWidth, gap) / 2; el.style.left = (R0 - L0 > 2 * hw ? clamp(o.x / px, L0 + hw, R0 - hw) : (L0 + R0) / 2) + 'px'; el.style.top = clamp(o.y / px + (p.side > 0 ? far : -far), 90, H / px - 190) + 'px'; $('tb-size').textContent = SIZES[p.size]; }
    if (this.flash > 0) { this.flash -= dt; $('ed-warn').style.opacity = String(Math.min(1, this.flash)); if (this.flash <= 0) $('ed-warn').textContent = ''; } else $('ed-warn').style.opacity = '0';
  }
  knob(c: CanvasRenderingContext2D, x: number, y: number, hot: boolean, px: number, wide: boolean) { const r = (hot ? 9 : 6.5) * px; c.fillStyle = hot ? '#ffe9a8' : 'rgba(232,220,192,.92)'; c.strokeStyle = 'rgba(4,16,20,.85)'; c.lineWidth = 1.5 * px; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); c.strokeStyle = '#10202a'; c.lineWidth = 1.6 * px; const a = r * 0.5, b = r * 0.22; c.beginPath(); if (wide) { c.moveTo(x - b, y - b * 1.2); c.lineTo(x - a, y); c.lineTo(x - b, y + b * 1.2); c.moveTo(x + b, y - b * 1.2); c.lineTo(x + a, y); c.lineTo(x + b, y + b * 1.2); } else { c.moveTo(x - b * 1.2, y - b); c.lineTo(x, y - a); c.lineTo(x + b * 1.2, y - b); c.moveTo(x - b * 1.2, y + b); c.lineTo(x, y + a); c.lineTo(x + b * 1.2, y + b); } c.stroke(); }
  /** The sockets: free ones are rings, bright while a part is in the hand; the ones it would take are filled. */
  dots(c: CanvasRenderingContext2D, view: Genome, q: { s: number; side: number } | string | null) {
    if (this.clean) return;
    const { cx, cy, L, U } = this.geo(), T = this.s.tier, n = sockets(this.g, T), px = devicePixelRatio, d = this.drag, hold = !!d?.moved, last = view.parts.length - 1, aimed = hold && q !== null && typeof q === 'object';
    const ring = (x: number, y: number, free: boolean, mine: boolean, no: boolean) => { if (!free && !mine) return; c.beginPath(); c.arc(x, y, U * (mine ? 0.0125 : 0.009), 0, 7); if (mine) { c.fillStyle = '#ffe08a'; c.fill(); return; } c.fillStyle = 'rgba(3,14,18,.55)'; c.fill(); c.strokeStyle = no ? 'rgba(224,96,63,.55)' : hold ? '#ffe9a8' : 'rgba(255,240,206,.7)'; c.lineWidth = (hold && !no ? 2 : 1.3) * px; c.stroke(); };
    for (const side of [-1, 1] as const) { const t = taken(view, T, side); for (let i = 0; i < n; i++) { const s = socketS(n, i); ring(cx - L / 2 + s * L, cy + side * skin(this.g, s, side) * L * 0.97, t[i] < 0, aimed && t[i] === last, !!d && !!refuses(d.p.k, side)); } }
    for (const e of [0, 1]) { const i = view.parts.findIndex((p) => !p.side && p.s === e); ring(cx - L / 2 + e * L, cy, i < 0, aimed && i === last, !!d && !!refuses(d.p.k, 0)); }
  }
}
export const slotName = (s: Slot) => ({ l: 'left click', r: 'right click', q: label(keys.use1), x: label(keys.use2), auto: 'by itself' })[s];
export const size = (cm: number) => cm < 1 ? `${(cm * 10).toFixed(1)} mm` : cm < 10 ? `${cm.toFixed(1)} cm` : `${Math.round(cm)} cm`;
