/** Evolution: Cambrian Explosion: the screens, the input, the loop and the save. The rules are sim.ts, the pictures draw.ts, the editor editor.ts. */
import { ANSWER, AnswerKey, BEAST, BEASTS, Beast, costOf, Diet, DIETS, FIGHTS, KIN, LAST, NEED, PART, PARTS, PartKey, PLAN, RATIO, SHORE, SITES, START, STARTS, STYLE, Tier, TIERS, UNLOCK } from './data';
import { addPart, began, Bot, clamp, cloneGenome, Difficulty, Ev, Genome, live, newGenome, oval, Save, Sim } from './sim';
import { COND, FEATS, KIN_NAMES, LADDER, Meta, MUT, MutKey, MUTS, newMeta, newRun, opened, PAIRS, pairOf, Relict } from './run';
import { COAT, FORMS, SKIN, SKINS } from './forms';
import { SHAPES } from './shapes';
import { beastArt, BODY_ART, drawBeast, drawBody, icon, measure, partName, PARTS_ART, pic, preload, Scene, SKIN_ART, straight, tierArt } from './draw';
import { Editor, size } from './editor';
import * as au from './audio';
import { pad, point, poll } from './pad';
import { ACTIONS, Action, bind, keys, label, reset } from './keys';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const SAVE = 'arms-race.save', RUN = 'arms-race.run', META = 'arms-race.meta', BOOK = 'arms-race.book', SET = 'arms-race.set';
const cv = $<HTMLCanvasElement>('sea'), c = cv.getContext('2d', { alpha: false })!, scene = new Scene(cv, c), editor = new Editor($<HTMLCanvasElement>('ed-cv'));
const set = { gore: true, shake: true, cards: true, ...JSON.parse(localStorage.getItem(SET) ?? '{}') } as { gore: boolean; shake: boolean; cards: boolean; fx?: number; music?: number };
if (set.fx !== undefined) au.vol.fx = set.fx; if (set.music !== undefined) au.vol.music = set.music; scene.gore = set.gore;
const keep = () => localStorage.setItem(SET, JSON.stringify({ ...set, fx: au.vol.fx, music: au.vol.music }));

/** Every animal ever eaten, in all runs. It opens new ways to begin. */
const book: Record<string, number> = JSON.parse(localStorage.getItem(BOOK) ?? '{}');
const noted = (log: Record<string, number>) => { for (const k in log) book[k] = Math.max(book[k] ?? 0, log[k]); localStorage.setItem(BOOK, JSON.stringify(book)); };
const shut = (id: string) => !!START[id].locked && (book[START[id].beast] ?? 0) < UNLOCK;

/** What is kept between counted runs: what was found, the lines that were lost, and how high the ladder is open. */
const meta: Meta = { ...newMeta(), ...JSON.parse(localStorage.getItem(META) ?? '{}') }, keepMeta = () => localStorage.setItem(META, JSON.stringify(meta));

type Mode = 'draft' | 'grave' | 'lines' | 'film' | 'fork' | 'title' | 'start' | 'play' | 'edit' | 'pause' | 'log' | 'set' | 'end' | 'card';
let mode: Mode = 'title', sim = demo(), bot: Bot | null = new Bot(), before: Mode = 'title', acc = 0, last = 0, saveT = 0, hinted = new Set<string>(), binding: Action | null = null, speed = 1, /** A dodge slows the water for an instant. */ slowT = 0;
const mouse = { x: 0, y: 0, l: false, r: false, used: false }, down = new Set<string>(); let dashQ = false, shockQ = false;
function demo() {
  const s = new Sim(newGenome('radio'), 'easy'); s.tier = 5; s.sites[5] = Math.floor(Math.random() * SITES[5].length); s.growth = 10; const g = oval(newGenome('radio'), 5); g.parts = []; g.girth = [0.8, 1, 1.15, 1.2, 1.05];
  for (const [k, size, at, side] of [['grasp', 2, 1, 0], ['tail', 2, 0, 0], ['eye', 2, 0.87, -1], ['eye', 1, 0.72, -1], ['spine', 1, 0.55, -1], ['spine', 1, 0.45, -1], ['spine', 2, 0.32, -1], ['spine', 1, 0.2, -1], ['feeler', 1, 0.95, -1], ['flaps', 2, 0.55, 1], ['flaps', 1, 0.3, 1], ['gill', 1, 0.75, 1]] as [PartKey, number, number, -1 | 0 | 1][]) addPart(g, 5, k, size, at, side);
  s.parts = new Set(PARTS.map((p) => p.key)); s.me = s.body(g, 0, 200, 110); s.npcs = []; s.populate(true); s.populateFood(true); return s;
}

function show(m: Mode) {
  mode = m; const demoing = m === 'title' || m === 'start'; scene.mag = demoing ? 1.9 : 1.3; scene.shift = demoing ? 150 : 0; for (const [id, on] of [['film', m === 'film'], ['title', m === 'title'], ['start', m === 'start'], ['hud', m === 'play' || m === 'pause' || m === 'card'], ['card', m === 'card'], ['pause', m === 'pause'], ['log', m === 'log'], ['set', m === 'set'], ['fork', m === 'fork'], ['end', m === 'end'], ['draft', m === 'draft'], ['grave', m === 'grave'], ['lines', m === 'lines']] as const) $(id).hidden = !on; $('hud').style.visibility = m === 'pause' || m === 'card' ? 'hidden' : '';
  document.body.classList.toggle('playing', m === 'play'); if (m === 'title') { const r = read(RUN), s = read(SAVE), at = (s: Save) => (SITES[s.tier][s.sites?.[s.tier] ?? 0] ?? TIERS[s.tier]).title; $('t-go').hidden = !r; $('t-go2').hidden = !s; if (r) $('t-go').textContent = `Continue: ${at(r)}, ${r.run!.eggs} ${r.run!.eggs === 1 ? 'egg' : 'eggs'} left`; if (s) $('t-go2').textContent = `Continue endless: ${at(s)}, generation ${s.gen}`; $('t-new').classList.toggle('main', !r); }
  if (m === 'pause') have($('p-muts'), true);
}
const read = (slot: string): Save | null => { try { const s = JSON.parse(localStorage.getItem(slot) ?? 'null'); return s?.v === 1 || s?.v === 2 ? s : null; } catch { return null; } };
const write = () => { if (!bot) { if (!sim.run) localStorage.setItem(SAVE, JSON.stringify(sim.save())); else if (!sim.run.over) localStorage.setItem(RUN, JSON.stringify(sim.save())); localStorage.setItem(BOOK, JSON.stringify(book)); } };
noted(read(SAVE)?.log ?? {}); noted(read(RUN)?.log ?? {});

// ── Films ────────────────────────────────────────────────────────────────────
let after: (() => void) | null = null;
/** Plays a film over everything and then goes on. Any key, click or button skips it; a film that cannot play is simply passed over. */
function film(name: 'intro' | 'ordovician' | 'last', then: () => void) {
  const v = $<HTMLVideoElement>('film-v'); after = then; show('film'); au.hush(true); v.src = `film/${name}.webm`; v.muted = au.muted(); v.volume = clamp(au.vol.fx * 1.3, 0, 1); v.onended = v.onerror = endFilm;
  // A browser will not play sound before the first click; better silent than not at all.
  v.play().catch(() => { if (after !== then) return; v.muted = true; v.play().catch(endFilm); });
}
function endFilm() { const go = after; if (!go) return; after = null; const v = $<HTMLVideoElement>('film-v'); v.onended = v.onerror = null; v.pause(); v.removeAttribute('src'); v.load(); au.hush(false); dashQ = shockQ = false; down.clear(); last = performance.now(); go(); }
$('film').onpointerdown = (e) => { e.preventDefault(); endFilm(); };

// ── Title and start ──────────────────────────────────────────────────────────
let plan = 'arrow', diff: Difficulty = 'normal', counted = true, step = meta.level;
const goOn = (slot: string) => { const s = read(slot); if (s) { au.start(); sim = Sim.load(s); sim.populateFood(true); bot = null; queue = []; preload([...tierArt(sim.tier), ...beastArt(began(sim.me.g).beast)]); scene.tier = -1; scene.snap(sim); hint('resume', ''); show('play'); } };
$('t-go').onclick = () => goOn(RUN); $('t-go2').onclick = () => goOn(SAVE); $('t-lines').onclick = () => openLines('title');
$('t-new').onclick = () => { au.start(); au.sfx.ui(); cards(); show('start'); };
$('t-log').onclick = () => openLog('title'); $('t-film').onclick = () => film('intro', () => show('title')); $('t-set').onclick = () => openSet('title'); $('t-quit').onclick = () => (window as any).desktop?.quit(); $('t-quit').hidden = !(window as any).desktop;
const DOT: Record<Diet, string> = { meat: 'Eats meat', plant: 'Eats plants', both: 'Eats both' };
let small: [HTMLCanvasElement, string, boolean][] = [], still = 0;
/** Three columns by diet, nine animals in each; the one you point at is shown large beside them. */
function cards() {
  $('s-plans').innerHTML = ''; small = []; preload(STARTS.flatMap((s) => beastArt(s.beast))); if (shut(plan)) plan = 'arrow';
  for (const d of DIETS) {
    const col = document.createElement('div'); col.className = 'diet ' + d.key; col.innerHTML = `<header><b>${d.name}</b><span>${d.line}</span></header>`;
    for (const p of STARTS.filter((x) => x.diet === d.key).sort((a, b) => STARTS.findIndex((x) => x.id === a.key) - STARTS.findIndex((x) => x.id === b.key))) { const no = shut(p.id), b = document.createElement('button'); b.className = 'plan'; b.dataset.p = p.id; b.disabled = no; if (no) b.title = `Eat ${UNLOCK} of them in any game to begin as one`; const k = document.createElement('canvas'); k.width = 340; k.height = 150; small.push([k, p.beast, no]); b.append(k); b.insertAdjacentHTML('beforeend', `<b>${p.name}</b><span>${no ? `Eaten ${book[p.beast] ?? 0} of ${UNLOCK}` : p.kin}</span>`); b.onclick = () => { plan = p.id; au.sfx.ui(); chosen(); }; b.ondblclick = () => $('s-go').click(); col.append(b); }
    $('s-plans').append(col);
  }
  for (const d of ['easy', 'normal', 'hard'] as const) $('s-' + d).onclick = () => { diff = d; au.sfx.ui(); chosen(); }; $('s-run').onclick = () => { counted = true; au.sfx.ui(); chosen(); }; $('s-free').onclick = () => { counted = false; au.sfx.ui(); chosen(); };
  $('s-less').onclick = () => { step = Math.max(0, step - 1); au.sfx.ui(); chosen(); }; $('s-more').onclick = () => { step = Math.min(meta.top, step + 1); au.sfx.ui(); chosen(); }; chosen();
}
function chosen() {
  const p = START[plan]; document.querySelectorAll<HTMLElement>('.plan').forEach((b) => b.classList.toggle('on', b.dataset.p === plan)); for (const d of ['easy', 'normal', 'hard'] as const) $('s-' + d).classList.toggle('on', diff === d);
  $('s-run').classList.toggle('on', counted); $('s-free').classList.toggle('on', !counted); $('s-step').hidden = !counted; $('s-diff').hidden = counted; $('s-level').textContent = LADDER[step].name; $<HTMLButtonElement>('s-less').disabled = !step; $<HTMLButtonElement>('s-more').disabled = step >= meta.top; $('s-more').title = step >= meta.top && step < LADDER.length - 1 ? `Outlive the Ordovician on ${LADDER[step].name} to open ${LADDER[step + 1].name}` : '';
  $('s-hard-line').textContent = counted ? LADDER[step].rule + (step > 2 ? ' And everything below it.' : step < 2 ? ' No eggs left, and the line is gone.' : '') : 'Death never ends it. ' + { easy: 'Half damage, and dying costs nothing.', normal: 'Dying costs half your unspent DNA.', hard: 'Faster hunters, deeper bites. Dying costs all your unspent DNA.' }[diff];
  $('s-who').innerHTML = `<h2><i>${p.name}</i></h2><p class="tag ${p.diet}"><b>${DOT[p.diet]}</b> ${p.kin}</p><p>${p.line}</p><dl><dt>Food</dt><dd>${p.eats}.</dd><dt>Gift</dt><dd class="gift">${p.perk}.</dd><dt>Starts with</dt><dd>${p.born.filter((b) => b.k !== 'spot').map((b) => PART[b.k].name.toLowerCase()).join(' and ')}</dd><dt>Becomes</dt><dd class="oval"><canvas id="s-oval" width="300" height="84"></canvas>At its first mating, a plain body to shape yourself. It starts out in ${(SKIN[COAT[p.id] ?? p.key]).name.toLowerCase()}.</dd></dl>`;
  const x = $<HTMLCanvasElement>('s-oval').getContext('2d')!; preload(['b_' + (COAT[p.id] ?? p.key)]).then(() => { const g = oval(newGenome(plan), 0); x.clearRect(0, 0, 300, 84); drawBody(x, { ...straight(g, 150, 42, 270), amp: 0 }, 0); });
}
function parade(dt: number) {
  still += dt; for (const [k, id, no] of small) { const x = k.getContext('2d')!; x.clearRect(0, 0, k.width, k.height); x.filter = no ? 'brightness(0) invert(.62) opacity(.42)' : 'none'; const len = Math.min(k.width * 0.88, k.height * 0.88 / RATIO[id]); drawBeast(x, id, k.width / 2, k.height / 2, len, still); }
  const k = $<HTMLCanvasElement>('s-big'), x = k.getContext('2d')!, id = START[plan].beast; sea(x, k, 'garden'); drawBeast(x, id, k.width / 2, k.height * 0.5, Math.min(k.width * 0.74, k.height * 0.74 / RATIO[id]), still);
}
function sea(x: CanvasRenderingContext2D, k: HTMLCanvasElement, bg: string) { const i = pic('bg_' + bg); x.clearRect(0, 0, k.width, k.height); if (!i) return; const z = Math.max(k.width / i.naturalWidth, k.height / i.naturalHeight); x.drawImage(i, (k.width - i.naturalWidth * z) / 2, (k.height - i.naturalHeight * z) / 2, i.naturalWidth * z, i.naturalHeight * z); }
$('s-back').onclick = () => show('title');
$('s-go').onclick = async () => { $('s-go').textContent = 'Hatching…'; await preload([...tierArt(0), 'bg_nest', ...beastArt(START[plan].beast)]); $('s-go').textContent = 'Hatch'; begin(); };
function begin() {
  const wild = meta.lines.filter((l) => !l.won && l.tier > 0).slice(0, 6); meta.level = step; keepMeta();
  sim = new Sim(newGenome(plan), diff, Object.keys(book).length > 8 ? Math.floor(Math.random() * SITES[0].length) : 0, counted ? newRun(step, opened(meta.feats), wild.length ? wild[Math.floor(Math.random() * wild.length)] : null) : null); sim.populateFood(true); bot = null; queue = []; fresh = []; hinted.clear(); editor.seen.clear(); scene.tier = -1; scene.sightNow = 300; scene.snap(sim); show('play'); era(0); write(); preload(tierArt(1));
  setTimeout(() => hint('move', 'Your body follows the mouse. Click to dash.'), 3500); setTimeout(() => hint('eat', { meat: 'Touch small animals with your mouth to bite them, then swim through the pieces.', plant: 'Swim through green algae and pale plankton to graze. Mats grow on the sea floor.', both: 'Graze on algae and plankton, or bite small animals and eat the pieces.' }[START[plan].diet]), 11000);
}

// ── Input ────────────────────────────────────────────────────────────────────
cv.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.used = true; });
cv.addEventListener('pointerdown', (e) => { mouse.used = true; mouse.x = e.clientX; mouse.y = e.clientY; if (e.button === 0) dashQ = true; if (e.button === 2) shockQ = true; });
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  if (binding) { e.preventDefault(); if (e.code !== 'Escape') bind(binding, e.code); binding = null; settings(); return; }
  if (mode === 'film') { e.preventDefault(); if (!e.repeat) endFilm(); return; }
  if (mode === 'fork' || mode === 'draft') { if (e.code === 'Escape') { over = mode; show('pause'); } return; } if (mode === 'grave') return;
  if (mode === 'card') { if (['Escape', 'Space', 'Enter', keys.dash, keys.mate].includes(e.code)) { e.preventDefault(); if (!e.repeat) closeCard(); } return; }
  if (e.code === 'Escape') { if (mode === 'play') show('pause'); else if (mode === 'pause') unpause(); else if (mode === 'log' || mode === 'set' || mode === 'lines') show(before); else if (mode === 'start') show('title'); return; }
  if (e.code === keys.log) { e.preventDefault(); if (mode === 'play') openLog('play'); else if (mode === 'log') show(before); return; }
  if (mode !== 'play' || e.repeat) return; down.add(e.code); if (['up', 'left', 'down', 'right'].some((k) => keys[k as Action] === e.code)) mouse.used = false;
  if (e.code === keys.dash) { e.preventDefault(); dashQ = true; } if (e.code === keys.shock) shockQ = true; if (e.code === keys.mate) callMate();
});
addEventListener('keyup', (e) => down.delete(e.code)); addEventListener('blur', () => { down.clear(); if (mode === 'play' && !bot && !/noblur/.test(location.search)) show('pause'); });
const callMate = () => { if (!sim.mate) sim.call(); };
$('h-mate').onclick = callMate;
function input() {
  let dx = 0, dy = 0; if (down.has(keys.up)) dy--; if (down.has(keys.down)) dy++; if (down.has(keys.left)) dx--; if (down.has(keys.right)) dx++; const n = Math.hypot(dx, dy); if (n) { dx /= n; dy /= n; }
  else if (mouse.used) { const r = devicePixelRatio, p = scene.toWorld(mouse.x * r, mouse.y * r), X = p.x - sim.me.x, Y = p.y - sim.me.y, d = Math.hypot(X, Y), m = clamp((d - 26) / 150, 0, 1); if (d > 1) { dx = X / d * m; dy = Y / d * m; } }
  if (pad.on && !n) { mouse.used = false; dx = pad.x; dy = pad.y; if (pad.dash) dashQ = true; if (pad.shock) shockQ = true; pad.dash = pad.shock = false; }
  if (down.has(keys.slow)) { dx *= 0.42; dy *= 0.42; }
  const i = { dx, dy, dash: dashQ, shock: shockQ }; dashQ = shockQ = false; return i;
}

// ── What happened ────────────────────────────────────────────────────────────
let danger = 0, /** Mouthfuls in a row, for the rising note, and when the last one went down. */ run = 0, ateAt = 0, /** When a kill last slowed the water: a beat, not a habit. */ weighed = 0;
function happen(e: Ev) {
  const sfx = au.sfx, loud = !bot; const S = <K extends keyof typeof sfx>(k: K) => { if (loud) (sfx[k] as () => void)(); };
  switch (e.k) {
    case 'eat': if (loud) { run = performance.now() - ateAt < 900 ? Math.min(9, run + 1) : 0; ateAt = performance.now(); sfx.eat(run); } scene.bits(e.x, e.y, e.food === 'meat' ? '#e08a78' : '#b9dc6a', 5, 70); if (e.row >= 5) { const q = sim.me.spine[12]; scene.bubbles(q.x, q.y, 2); hint('row', 'Keep eating without a pause: you swim faster and get more from every bite.'); } if (e.row === 10) scene.text(sim.me.x, sim.me.y - 46, 'in full flow', '#c9f08a'); if (e.val > 1.3) scene.text(e.x, e.y - 14, '+' + (Math.round(e.val * 10) / 10), '#f4e7b8'); break;
    case 'bite': scene.blood(e.x, e.y, e.blood, e.clink ? 1 : 4); if (e.by === 'you') S(e.clink ? 'clink' : 'bite'); if (e.clink) { scene.bits(e.x, e.y, '#fff2c8', 7); hint('shell', 'Its shell turned your bite. Strike from behind, or find a heavier mouth.'); } break;
    case 'kill': if (e.mine && loud) { const id = e.b.id; book[id] = (book[id] ?? 0) + 1; const s = STARTS.find((x) => x.locked && x.beast === id); if (s && book[id] === UNLOCK) toast(`<canvas width="200" height="120"></canvas><div><small>A new way to begin</small><b><i>${s.name}</i></b><p>Your next line can start as one.</p></div>`, 'gold', (el) => portrait(el.querySelector('canvas')!.getContext('2d')!, e.b, 200, 120)); } scene.blood(e.x, e.y, e.b.blood, clamp(e.len / 9, 6, 34), e.len * 0.9); scene.bits(e.x, e.y, '#e8d6b0', 12); if (e.mine) { S('kill'); if (e.apex) slowT = 0.4; else if (e.len > sim.me.len * 0.8 && performance.now() - weighed > 4000) { weighed = performance.now(); slowT = Math.max(slowT, 0.12); } if (set.shake) scene.cam.shake = Math.max(scene.cam.shake, clamp(e.len / 22, 2, 16)); if (e.apex) banner(`${e.b.name} is dead`, 'Whatever ruled this water was just eaten by you. You are whole again, and a good deal bigger.'); } break;
    case 'part': S('part'); if (loud) { toast(`<canvas width="120" height="120"></canvas><div><small>New part</small><b>${partName(e.part)}</b><p>${PART[e.part].does}</p>${e.lost ? `<p class="dim">Unused too long, your line has lost: ${partName(e.lost).toLowerCase()}.</p>` : ''}</div>`, 'gold', (el) => { const x = el.querySelector('canvas')!.getContext('2d')!; x.translate(60, 60); icon(x, e.part, 78); }); hint('mate', `Call a mate (${label(keys.mate)}) to put it on your body.`, 4200); } break;
    case 'log': if (!loud || book[e.b.id] > 1) break; S('log'); if (set.cards) { queue.push(e.b); if (cardT <= 0) cardT = 0.5; } else toast(`<canvas width="200" height="120"></canvas><div><small>New in your species book</small><b><i>${e.b.name}</i></b><p>${e.b.note}</p></div>`, '', (el) => { const x = el.querySelector('canvas')!.getContext('2d')!; preload(['a_' + e.b.id]).then(() => portrait(x, e.b, 200, 120)); }); break;
    case 'hurt': S('hurt'); scene.blood(e.x, e.y, PLAN[sim.me.g.plan].blood, 10, 110); scene.flash = 1; if (set.shake) scene.cam.shake = 12; break;
    case 'block': S('block'); if (e.why === 'blocked') scene.bits(e.x, e.y, '#fff2c8', 12); scene.text(e.x, e.y - 30, e.why, '#fff2c8'); break;
    case 'coil': hint('coil', 'It glows and draws back before it strikes. Get out of its line, then bite it while it is spent.'); break;
    case 'dodge': S('dodge'); slowT = 0.22; scene.text(e.x, e.y - 44, 'missed you', '#ffe08a'); scene.bubbles(e.x, e.y, 14); break;
    case 'dash': S('dash'); { const t = sim.me.spine[13]; scene.bubbles(t.x, t.y, 9); } break;
    case 'shock': S('shock'); scene.ring(e.x, e.y, e.r, '#bfeaff'); if (set.shake) scene.cam.shake = 8; break;
    case 'die': S('die'); if (sim.run && !bot) write(); scene.blood(sim.me.x, sim.me.y, PLAN[sim.me.g.plan].blood, 34, 190); if (loud) banner(e.by[0].toUpperCase() + e.by.slice(1) + ' killed you', (sim.run?.over ? 'It was the last of its line.' : (e.swap ? 'You go on as one of your own brood.' : 'Somewhere else, another of your eggs hatches.') + (sim.run ? sim.run.eggs ? ` ${sim.run.eggs} ${sim.run.eggs === 1 ? 'egg' : 'eggs'} left.` : ' No eggs left. This is the last one.' : '')) + (e.lost >= 1 ? ` ${Math.round(e.lost)} unspent DNA lost.` : ''), 'bad'); break;
    case 'grow': S('grow'); if (loud) { era(e.tier); write(); } preload(tierArt(Math.min(LAST, e.tier + 1))); break;
    case 'call': S('call'); hint('follow', 'Something answered. Follow the warm light.'); break;
    case 'answer': editor.news = e; break;
    case 'fork': if (bot) sim.go(sim.fork![0]); else if (sim.fork) { write(); if (!sim.run?.draft) choose(); } break;
    case 'draft': if (!bot && sim.run?.draft) { write(); drafting(); } break;
    case 'mut': S('part'); if (loud) { scene.ring(sim.me.spine[5].x, sim.me.spine[5].y, 260, '#ffe08a'); if (e.pair) { const p = PAIRS.find((q) => q.key === e.pair)!; S('grow'); banner(p.name, p.does, 'duo'); } } break;
    case 'feat': meta.feats.includes(e.f) || meta.feats.push(e.f); keepMeta(); if (loud && !sim.run!.open.includes(MUTS.find((m) => m.feat === e.f)!.key)) { const m = MUTS.find((m) => m.feat === e.f)!; fresh.push(m.key); S('log'); toast(`${mu(m.key)}<div><small class="how">${FEATS[e.f]}</small><b>${m.name}</b><p>A new mutation. It can turn up from your next line on.</p></div>`, 'gold'); } break;
    case 'egg': if (e.n > 0 && loud) { S('log'); laidAt = performance.now(); scene.text(sim.me.x, sim.me.y - 50, 'an egg in reserve', '#ffe08a'); hint('egg', 'The first brood in every new sea leaves an egg behind. An egg is one more life.'); } break;
    case 'tail': S('block'); if (loud) banner('It got your tail', 'You got away. That works once in every sea.'); break;
    case 'relict': S(e.dead ? 'kill' : 'alarm'); if (loud) banner(e.name, e.dead ? 'You have eaten what you used to be.' : 'A line you lost is still alive in these waters. It has gone wild, and it is hungry.', e.dead ? '' : 'bad'); break;
    case 'extinct': if (loud) { const dead = bury(false); setTimeout(() => { if (sim.run?.over === 'lost') grave(dead); }, 3400); } break;
    case 'giant': S('alarm'); if (loud && set.shake) scene.cam.shake = 6; break;
    case 'note': if (e.t === 'caught unawares') hint('clean', 'It never saw you. A first bite like that hits twice as hard, and a quick kill leaves more meat.'); scene.text(e.x, e.y, e.t, ['unseen', 'caught unawares', 'free', 'curled up', 'stunned', 'it used to hunt you'].includes(e.t) ? '#ffe08a' : '#ff9a7c'); break;
    case 'burst': S('rumble'); scene.bits(e.x, e.y - 10, '#c8a86c', 40, 420); scene.blood(e.x, e.y - 20, '#a08450', 16, 160); if (set.shake) scene.cam.shake = 10; break;
    case 'mate': if (bot) { const g = bot.design(sim); sim.hatch(g); } else { mode = 'edit'; $('hud').hidden = true; document.body.classList.remove('playing'); size2(); editor.begin(sim, (g) => { sim.hatch(g); scene.snap(sim); write(); au.sfx.call(); show('play'); last = performance.now(); }); } break;
    case 'runs': hint('runs', 'You are bigger than it now. It is the one that runs.'); if (e.was) hint('was', `${e.b.name} hunted you one sea ago. Now you can hunt it.`); break;
    case 'alarm': S('alarm'); hint('hunt', 'A hunter has seen you. Watch for it to draw back.'); break;
    case 'event': if (e.what === 'slide') { S('rumble'); if (loud) banner('The slope is giving way', 'Swim up.', 'bad'); } else if (loud && e.what === 'carcass') { hint('carcass', 'A carcass is sinking nearby. It may carry something new.'); } else if (loud && e.what === 'school') hint('school', sim.me.st.plant ? 'Dash through the pale sparks in a shoal, then sweep back for plankton.' : 'A shoal is passing through. Easy hunting, or good cover.'); break;
    case 'shore': if (loud) { banner('Nothing here is bigger than you', sim.tier === LAST ? 'The way up is open. Swim to the light.' : 'The Cambrian is nearly over. Swim up to the light.'); S('grow'); } break;
    case 'end': if (bot) sim.onward(); else { write(); if (e.last && sim.run) { const won = bury(true); film('last', () => grave(won)); } else if (e.last) film('last', () => ending(true)); else ending(false); } break;
  }
}
function era(_t: number) { const T = sim.T, el = $('era'); el.innerHTML = `<small>${T.ma} million years ago · ${T.where}</small><h2>${T.title}</h2><p>${T.line}</p>${sim.tier || sim.sites[0] ? `<span>${T.twist}</span>` : ''}`; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); el.onanimationend = () => el.classList.remove('go'); }
function banner(a: string, b: string, cls = '') { const el = $('banner'); el.className = cls; el.innerHTML = `<b>${a}</b><span>${b}</span>`; void el.offsetWidth; el.classList.add('go'); el.onanimationend = () => el.classList.remove('go'); }
function toast(html: string, cls: string, paint?: (el: HTMLElement) => void) { const el = document.createElement('div'); el.className = 'toast ' + cls; el.innerHTML = html; paint?.(el); const box = $('toasts'); box.prepend(el); while (box.children.length > 2) box.lastElementChild!.remove(); setTimeout(() => el.classList.add('out'), 7500); setTimeout(() => el.remove(), 8200); }
let hintT = 0; function hint(id: string, t: string, wait = 0) { if (bot || hinted.has(id) || !t) return; hinted.add(id); setTimeout(() => { const el = $('hint'); el.textContent = t; el.classList.add('on'); clearTimeout(hintT); hintT = window.setTimeout(() => el.classList.remove('on'), 6500); }, wait); }
function portrait(x: CanvasRenderingContext2D, b: Beast, W: number, H: number) { const i = pic('a_' + b.id); if (!i) return; const k = Math.min(W * 0.94 / i.naturalWidth, H * 0.94 / i.naturalHeight); x.drawImage(i, (W - i.naturalWidth * k) / 2, (H - i.naturalHeight * k) / 2, i.naturalWidth * k, i.naturalHeight * k); }

// ── HUD ──────────────────────────────────────────────────────────────────────
let hudKey = '', eggKey = '', mutKey = '', laidAt = 0;
function hud() {
  eggs();
  const s = sim, me = s.me, T = s.T, loose = Math.floor(s.dna - s.banked), hp = Math.max(0, me.hp), can = [...s.parts].some((p) => costOf(p, 1) <= s.dna) && s.dna - s.banked >= 15 || [...s.parts].some((p) => !editor.seen.has(p) && s.gen > 0 && !live(me.g).some((q) => q.k === p));
  const k = [hp.toFixed(1), me.st.hp, Math.floor(s.dna), loose, s.tier, s.growth.toFixed(0), me.breath.toFixed(2), me.charge.toFixed(2), !!s.mate, can, s.shore, JSON.stringify(s.answers), pad.on].join(); boss(); if (k === hudKey) return; hudKey = k;
  $('h-when').textContent = `${T.ma} Ma`; $('h-where').textContent = T.title; $('h-size').textContent = size(s.cm() * me.g.len);
  $('h-hp').innerHTML = Array.from({ length: Math.max(Math.ceil(me.st.hp), Math.ceil(hp)) }, (_, i) => `<i${i >= me.st.hp ? ' class="fat"' : ''} style="--f:${clamp(hp - i, 0, 1)}"></i>`).join(''); $('h-hp').classList.toggle('low', hp <= me.st.hp * 0.34);
  $('h-breath').style.width = me.breath * 100 + '%'; $('h-charge').parentElement!.hidden = !me.st.shock; $('h-charge').style.width = me.charge * 100 + '%';
  $('h-grow').style.width = clamp(s.growth / s.need, 0, 1) * 100 + '%'; $('h-tiers').innerHTML = TIERS.map((_, i) => `<i class="${i < s.tier ? 'was' : i === s.tier ? 'now' : ''}"></i>`).join('');
  $('h-dna').textContent = String(Math.floor(s.dna)); $('h-loose').textContent = loose > 0 && s.D.lose ? `${loose} not yet passed on` : ''; const m = $('h-mate'); m.innerHTML = s.shore ? 'Swim up to the light' : s.mate ? 'Find your mate' : `<kbd>${pad.on ? 'Y' : label(keys.mate)}</kbd> Call a mate`; m.classList.toggle('glow', can && !s.mate && !s.shore);
}
/** A mutation as a small round picture. */
const mu = (k: MutKey, on = false, n = '') => `<span class="mu${on ? ' on' : ''}" style="background-image:url(art/m_${k}.webp)" title="${MUT[k].name}: ${MUT[k].gift}">${n ? `<i>${n}</i>` : ''}</span>`;
/** The clutch, and what the line has become; lit while it is doing something. */
function eggs() {
  const r = sim.run, t = sim.t, me = sim.me, low = me.hp < me.st.hp / 3; $('h-eggs').hidden = $('h-muts').hidden = !r; if (!r) return;
  const e = r.eggs + '/' + sim.eggRoom; if (e !== eggKey) { eggKey = e; $('h-eggs').innerHTML = Array.from({ length: Math.max(sim.eggRoom, r.eggs) }, (_, i) => `<img src="art/u_egg.webp" alt="" class="${i >= r.eggs ? 'gone' : i === r.eggs - 1 && performance.now() - laidAt < 900 ? 'new' : ''}">`).join('') + (r.eggs ? '' : '<span>The last one</span>'); }
  const lit: Partial<Record<MutKey, string>> = { ...(t.stack ? { blood: String(t.stack) } : {}), ...(t.toxin > 0 ? { toxin: ' ' } : {}), ...(sim.hidden ? { still: ' ' } : {}), ...(t.spark <= 0 ? { static: ' ' } : {}), ...(low || t.rage > 0 ? { cornered: ' ' } : {}), ...(t.chain > 3 && t.meal > 0 ? { frenzy: 'x' + (0.67 + t.chain / 12).toFixed(1) } : {}), ...(me.hp > me.st.hp ? { fat: ' ' } : {}), ...(r.tail < sim.tier ? { tail: ' ' } : {}), ...(t.calm > 5 && me.hp < me.st.hp ? { regrow: ' ' } : {}), ...(sim.pair('reef') || me.y < 0 ? { sun: ' ' } : {}) };
  const k = r.muts.join() + JSON.stringify(lit); if (k !== mutKey) { mutKey = k; $('h-muts').innerHTML = r.muts.map((m) => mu(m, lit[m] !== undefined, (lit[m] ?? '').trim())).join(''); }
}
let seaKey = '';
/** The giant in front of you, and what the sea has grown against you. */
function boss() {
  const n = sim.npcs.find((q) => q.apex && q.seen > 0 && q.hp > 0), el = $('h-boss'), k = JSON.stringify(sim.answers); el.hidden = !n;
  if (n) { const spent = n.state === 'tired' || n.stun > 0; el.classList.toggle('spent', spent); el.querySelector('b')!.textContent = n.b.name; el.querySelector<HTMLElement>('.bar i')!.style.width = clamp(n.hp / n.max, 0, 1) * 100 + '%'; el.querySelector('span')!.textContent = spent ? 'Spent. Bite now.' : FIGHTS[STYLE[n.b.id]]; }
  if (k === seaKey) return; seaKey = k; const box = $('h-sea'); box.innerHTML = ''; for (const a of Object.keys(sim.answers) as AnswerKey[]) { const d = document.createElement('div'), c = document.createElement('canvas'); c.width = c.height = 72; const x = c.getContext('2d')!; x.translate(36, 36); icon(x, ANSWER[a].icon, 56); d.title = ANSWER[a].beat; d.append(c); d.insertAdjacentHTML('beforeend', `<span>${ANSWER[a].name}</span><i class="lv">${'●'.repeat(sim.has(a))}</i>`); box.append(d); }
}
let over: Mode = 'play'; const unpause = () => { if (over === 'draft' && sim.run?.draft) drafting(); else if (over === 'fork' && sim.fork) choose(); else show('play'); over = 'play'; };
let askedAt = 0, fresh: MutKey[] = [];
const ASK = { birth: ['Something in this egg is different', 'Every mutation gives something and takes something. It stays with your line to the end.'], sea: ['You have outgrown this sea', 'And your line is not what it was when it came here.'], giant: ['You ate the giant', 'Something of it stays with you. What giants leave is rarer than most.'], relict: ['You ate your own', 'What that line had become, yours can become as well.'], rare: ['Two giants, and you are still here', 'The eggs come out strange this time.'] } as const;
/** One of three, or none. The sea waits. */
function drafting() {
  const d = sim.run!.draft!; askedAt = performance.now(); over = 'play'; $('d-head').textContent = ASK[d.from][0]; $('d-sub').textContent = ASK[d.from][1]; const box = $('d-picks'); box.innerHTML = ''; const has = new Set<string>(sim.run!.muts);
  for (const k of d.picks) {
    const m = MUT[k], b = document.createElement('button'); b.className = 'pick' + (m.rare ? ' rare' : ''); b.dataset.m = k; const makes = pairOf(k, has).map((p) => `<p class="makes">With ${MUT[p.of.find((q) => q !== k)!].name.toLowerCase()} it becomes <b>${p.name}</b>. ${p.does}</p>`).join('');
    b.innerHTML = `<div class="art" style="background-image:url(art/m_${k}.webp)"></div><div class="txt"><h3>${m.name}</h3><p class="gift">${m.gift}</p><p class="price">${m.price}</p>${makes}<p class="sci">${m.science}</p></div>`; b.onclick = () => settle(k); box.append(b);
  }
  $('d-pass').textContent = `Let it pass for ${sim.pass} DNA`; $('d-pass').onclick = () => settle(null); const ag = $<HTMLButtonElement>('d-again'); ag.textContent = `Look again for ${sim.redeal} DNA`; ag.disabled = sim.dna < sim.redeal; ag.onclick = () => { if (performance.now() - askedAt < 450 || !sim.deal2()) return; au.sfx.grow(); sim.evs = sim.evs.filter((e) => e.k !== 'draft'); drafting(); write(); }; have($('d-have'), false); show('draft'); point(box.children[1] ?? box.firstElementChild);
}
function settle(k: MutKey | null) {
  if (!sim.run?.draft || performance.now() - askedAt < 450) return; au.sfx.ui(); sim.take(k); dashQ = shockQ = false; down.clear(); last = performance.now();
  if (sim.run.draft) { sim.evs = sim.evs.filter((e) => e.k !== 'draft'); drafting(); } else if (sim.fork) choose(); else show('play'); write();
}
/** What this line has become: as pictures, or in words for the pause screen. */
function have(box: HTMLElement, words: boolean) {
  const r = sim.run; box.innerHTML = !r || bot ? '' : words ? (r.muts.length ? '<h2>What your line has become</h2>' : '') + sim.pairs.map((p) => `<div class="mline duo"><b>${p.name}</b><p>${MUT[p.of[0]].name} and ${MUT[p.of[1]].name.toLowerCase()}. ${p.does}</p></div>`).join('') + r.muts.map(line).join('') : r.muts.map((m) => mu(m)).join('');
}
const line = (k: MutKey) => `<div class="mline">${mu(k)}<div><b>${MUT[k].name}</b><p>${MUT[k].gift} <span class="price">${MUT[k].price}</span></p></div></div>`;

// ── The end of a line ────────────────────────────────────────────────────────
/** Writes the line into the record of lost ones, and opens what it earned. */
function bury(won: boolean): Relict {
  const r = sim.run!, used = new Set(meta.lines.map((l) => l.name)), from = began(sim.me.g).name, names = KIN_NAMES.map((n) => `${from} ${n}`), free = names.filter((n) => !used.has(n)), name = (free.length ? free : names)[Math.floor(Math.random() * (free.length || names.length))];
  const line: Relict = { g: cloneGenome(sim.me.g), tier: sim.tier, muts: [...r.muts], name, by: r.by, at: sim.T.title, gens: sim.gen, won, level: r.level, min: sim.time / 60 }; meta.lines.unshift(line); meta.lines = meta.lines.slice(0, 24); meta.runs++; meta.far = Math.max(meta.far, sim.tier + (won ? 1 : 0)); rung = false;
  if (won) { meta.wins++; if (r.level >= meta.top && meta.top < LADDER.length - 1) { meta.top = r.level + 1; rung = true; } } keepMeta(); localStorage.removeItem(RUN); localStorage.setItem(BOOK, JSON.stringify(book)); return line;
}
let rung = false;
const fossil = (k: HTMLCanvasElement, l: Relict, size: number) => { const x = k.getContext('2d')!; preload(BODY_ART).then(() => { x.clearRect(0, 0, k.width, k.height); x.filter = 'sepia(.75) saturate(.75) brightness(.92) contrast(1.15) drop-shadow(0 5px 5px rgba(0,0,0,.75))'; drawBody(x, { ...straight(l.g, k.width / 2, k.height / 2, size), amp: 0.05, look: new Set(l.muts) }, l.tier); x.filter = 'none'; }); };
function grave(l: Relict) {
  const T = sim.T; fossil($<HTMLCanvasElement>('g-body'), l, 640 / Math.max(1, l.g.len)); $('g-name').textContent = l.name; $('g-when').textContent = l.won ? `Still swimming, ${T.ma} million years ago` : `Extinct, ${T.ma} million years ago`;
  $('g-how').textContent = l.won ? 'The ice drank the sea, some 85 of every hundred kinds of sea animal died out, and this one did not.' : `${/^(the|toxic)/.test(l.by) ? l.by[0].toUpperCase() + l.by.slice(1) : l.by} ate the last of them at ${T.title}. ${l.tier >= 7 ? 'They had outlived the whole Cambrian.' : l.tier >= 4 ? 'They had come a long way from the garden.' : 'Most lines end like this, and early.'}`.replace(/^(The (?:dead water|ice|mudslide|open air)|Toxic algae) ate/, '$1 killed');
  $('g-nums').innerHTML = [[`${l.tier + 1} of 11`, 'seas'], [Math.round(l.min) + ' min', 'swimming'], [String(l.gens), 'generations'], [String(sim.kills), 'animals killed'], [LADDER[l.level].name, 'ladder']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('');
  $('g-muts').innerHTML = sim.pairs.map((p) => `<div class="mtag duo"><b>${p.name}</b></div>`).join('') + l.muts.map((m) => `<div class="mtag">${mu(m)}<b>${MUT[m].name}</b></div>`).join('');
  $('g-new').innerHTML = (rung ? `<div class="mline duo"><small>The ladder goes on</small><br><b>${LADDER[l.level + 1].name}</b><p>${LADDER[l.level + 1].rule}</p></div>` : '') + fresh.map((k) => `<div class="mline">${mu(k)}<div><small>Found by this line</small><br><b>${MUT[k].name}</b><p>${MUT[k].gift}</p></div></div>`).join('');
  if (rung) step = l.level + 1; $('g-again').textContent = `Lay another ${START[plan]?.name ?? 'egg'}`; $('g-again').onclick = () => { au.sfx.ui(); counted = true; $('s-go').click(); }; $('g-other').onclick = () => { counted = true; cards(); show('start'); }; $('g-title').onclick = () => $('p-quit').click(); $('g-lines').onclick = () => openLines('grave'); au.sfx.grow(); show('grave'); point($('g-again'));
}
/** Every mutation there is, how to find the rest, what they make together, and the lines that are gone. */
function openLines(from: Mode) {
  before = from; const got = opened(meta.feats), box = $('n-list'); $('n-count').textContent = `${got.length} of ${MUTS.length} mutations found. ${meta.runs} ${meta.runs === 1 ? 'line' : 'lines'}, ${meta.wins} still swimming.`;
  box.innerHTML = `<h3>Mutations<span>They only add choices. No line starts stronger than the first one did.</span></h3><div class="mgrid">${[...MUTS].sort((a, b) => +got.includes(b.key) - +got.includes(a.key)).map((m) => got.includes(m.key) ? line(m.key) : `<div class="mline shut">${mu(m.key).replace(/title="[^"]*"/, '')}<div><b>Not found yet</b><p>${FEATS[m.feat!]}.</p></div></div>`).join('')}</div><h3>What two of them make</h3><div class="mgrid">${PAIRS.map((p) => p.of.every((k) => got.includes(k)) ? `<div class="mline duo"><b>${p.name}</b><p>${MUT[p.of[0]].name} and ${MUT[p.of[1]].name.toLowerCase()}. ${p.does}</p></div>` : '<div class="mline duo shut"><b>Not found yet</b><p>One half of it is still missing.</p></div>').join('')}</div><h3>Lost lines<span>${meta.lines.some((l) => !l.won) ? 'One of these may still be out there when you start again.' : 'None yet.'}</span></h3><div class="lost"></div>`;
  const row = box.querySelector('.lost')!; for (const l of meta.lines) { const d = document.createElement('div'), k = document.createElement('canvas'); k.width = 360; k.height = 170; d.append(k); d.insertAdjacentHTML('beforeend', `<b>${l.name}</b><small>${l.won ? 'Outlived the Ordovician' : `Reached ${l.at ?? TIERS[l.tier].title}. Ended by ${l.by}`}</small><small>${LADDER[l.level].name}, ${Math.round(l.min)} min, ${l.muts.length} mutations</small>`); row.append(d); fossil(k, l, 210 / Math.max(1, l.g.len)); }
  show('lines');
}
$('n-back').onclick = () => show(before);
/** Two or three real places, and what each would cost and give. */
function choose() {
  askedAt = performance.now(); const box = $('f-ways'); box.innerHTML = ''; box.className = sim.fork!.length > 2 ? 'three' : ''; show('fork'); preload([...new Set(sim.fork!.flatMap((w) => tierArt(sim.tier + 1, w.site)))]);
  for (const w of sim.fork!) {
    const T = SITES[sim.tier + 1][w.site], G = BEAST[w.giant], b = document.createElement('button'); b.className = 'way'; const here = [...new Set([...T.small, ...T.peers, ...T.hunters, w.giant])], fresh = here.filter((i) => !book[i]).length, count = (p: PartKey) => here.filter((i) => BEAST[i].parts.includes(p)).length, want = [...new Set(here.flatMap((i) => BEAST[i].parts))].filter((p) => !sim.parts.has(p)).sort((x, y) => count(y) - count(x)).slice(0, 8);
    const k = document.createElement('canvas'); k.className = 'sea'; k.width = 900; k.height = 400; b.append(k); b.insertAdjacentHTML('beforeend', `<div class="txt"><small>${T.ma} million years ago · ${T.where}</small><h3>${T.title}</h3><p class="line">${T.line}</p><p class="twist">${T.twist}</p>${w.cond && w.cond !== 'calm' ? `<div class="year"><b>${COND[w.cond].name}</b><span class="risk">${COND[w.cond].risk}</span><span class="prize">${COND[w.cond].prize}</span></div>` : sim.run ? `<div class="year"><b>${COND.calm.name}</b><span>Nothing out of the way.</span></div>` : ''}<p>Ruled by <i>${G.name}</i>, ${size(G.cm)} long. ${fresh ? `${fresh} animals here are not in your book.` : 'You have eaten everything here before.'}</p><div class="got"><span>${want.length ? 'Parts you lack:' : 'You have every part found here.'}</span></div></div>`);
    for (const p of want) { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d')!; x.translate(48, 48); icon(x, p, 76); c.title = partName(p); b.querySelector('.got')!.append(c); }
    preload(['bg_' + T.bg, 'a_' + G.id, ...T.peers.slice(0, 2).map((i) => 'a_' + i)]).then(() => { const x = k.getContext('2d')!; sea(x, k, T.bg); x.save(); x.filter = 'brightness(.12) opacity(.8) blur(2px)'; const L = Math.min(620, 330 / RATIO[G.id]); drawBeast(x, G.id, 560, 175, L, 1); x.restore(); T.peers.filter((i) => BEAST[i].life !== 'fixed').slice(0, 2).forEach((i, n) => { drawBeast(x, i, 150 + n * 130, 270 + n * 45, Math.min(130, 90 / RATIO[i]), n); }); });
    b.onclick = () => { if (!sim.fork || performance.now() - askedAt < 350) return; au.sfx.ui(); sim.go(w); dashQ = shockQ = false; last = performance.now(); show('play'); }; box.append(b);
  }
  point(box.firstElementChild);
}
/** Arrows at the edge of the screen: your mate, a part, the shore, and what your antennae smell. */
function marks() {
  const W = cv.width, H = cv.height, r = devicePixelRatio, me = sim.me; c.setTransform(1, 0, 0, 1, 0, 0);
  const arrow = (x: number, y: number, col: string, big: number, a = 1) => { const p = scene.toScreen(x, y), m = 46 * r; if (p.x > m && p.x < W - m && p.y > m && p.y < H - m) return; const an = Math.atan2(p.y - H / 2, p.x - W / 2), k = Math.min((W / 2 - m) / Math.abs(Math.cos(an) || 1e-6), (H / 2 - m) / Math.abs(Math.sin(an) || 1e-6)), z = big * r; c.save(); c.globalAlpha = a; c.translate(W / 2 + Math.cos(an) * k, H / 2 + Math.sin(an) * k); c.rotate(an); c.fillStyle = col; c.strokeStyle = 'rgba(2,12,16,.7)'; c.lineWidth = 2 * r; c.beginPath(); c.moveTo(z, 0); c.lineTo(-z * 0.7, -z * 0.7); c.lineTo(-z * 0.3, 0); c.lineTo(-z * 0.7, z * 0.7); c.closePath(); c.stroke(); c.fill(); c.restore(); };
  if (sim.mate) arrow(sim.mate.x, sim.mate.y, '#ffc07a', 17); if (sim.shore) arrow(me.x, -1600, '#f2fff6', 19); for (const f of sim.food) if (f.kind === 'part') arrow(f.x, f.y, '#ffe08a', 13);
  if (me.st.smell) { const near = (x: number, y: number) => 1 - Math.hypot(x - me.x, y - me.y) / me.st.smell; const hs = sim.npcs.filter((n) => n.b.hunts && near(n.x, n.y) > 0).sort((a, b) => near(b.x, b.y) - near(a.x, a.y)).slice(0, 3); for (const n of hs) { const k = near(n.x, n.y); arrow(n.x, n.y, n.state === 'hunt' || n.state === 'lunge' ? '#ff5a46' : '#c9574a', n.apex ? 15 : 10, 0.35 + k * 0.65); } let b: { x: number; y: number } | null = null, bd = 1e9; for (const f of sim.food) if (f.kind === 'meat' ? me.st.meat : f.kind !== 'part' && me.st.plant && f.val > 1) { const d = Math.hypot(f.x - me.x, f.y - me.y); if (d < bd && d < me.st.smell) { bd = d; b = f; } } if (b) arrow(b.x, b.y, '#b9dc6a', 9, 0.8); }
}

// ── The card for a first kill ────────────────────────────────────────────────
let queue: Beast[] = [], cardT = 0, openAt = 0, shown: Beast | null = null, back: Mode = 'play';
const lives = (t: Tier, id: string) => [...t.small, ...t.peers, ...t.hunters, ...t.giants, ...t.fixed].includes(id);
const home = (b: Beast) => { const i = TIERS.findIndex((t) => lives(t, b.id)); return i >= 0 ? i : SITES.findIndex((p) => p.some((t) => lives(t, b.id))); };
const place = (b: Beast) => TIERS.find((t) => lives(t, b.id)) ?? SITES.flat().find((t) => lives(t, b.id)) ?? TIERS[0];
const ways = (b: Beast) => b.hunts ? 'Hunter' : b.life === 'fixed' ? 'Rooted to the sea floor' : b.life === 'drift' ? 'Drifter' : b.life === 'crawl' ? 'Walks or crawls' : 'Swimmer';
/** Everything the game has to say about one animal. From a kill it pauses the sea; from the species book it opens over it. */
function openCard(b: Beast, from: Mode) {
  shown = b; back = from; openAt = performance.now(); const log = book, got = BEASTS.filter((x) => log[x.id]).length, me = from === 'play' ? sim.cm() * sim.me.g.len : 0, k = me ? b.cm / me : 0; preload(['a_' + b.id, ...(b.hunts ? ['e_' + b.id] : [])]);
  $('c-text').innerHTML = `<small>${from === 'play' ? 'First kill. New in your species book' : `Taken ${log[b.id]} ${log[b.id] === 1 ? 'time' : 'times'}`}</small><h2><i>${b.name}</i></h2><p class="facts">${b.ma} million years ago. ${b.where}. ${size(b.cm)} long${k ? k > 1.15 ? `, ${k < 10 ? k.toFixed(1) : Math.round(k)} times your length` : k < 0.87 ? ', smaller than you' : ', about your size' : ''}.</p><p class="note">${b.note}</p><p class="kin"><b>${KIN[b.id].name}.</b> ${KIN[b.id].line}</p><div class="had"><span>${ways(b)}${b.hard ? ', shelled' : ''}${b.spiny ? ', spined' : ''}. Carries</span><div id="c-parts"></div></div>`;
  for (const p of b.parts) { const el = document.createElement('figure'), c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d')!; x.translate(48, 48); icon(x, p, 72); el.append(c); const t = document.createElement('figcaption'); t.textContent = partName(p); el.append(t); if (from === 'play' && !sim.parts.has(p)) { el.className = 'want'; el.title = 'You do not have this yet'; } $('c-parts').append(el); }
  $('c-count').textContent = `${got} of ${BEASTS.length} species`; $('c-go').textContent = from === 'play' ? 'Keep swimming' : 'Back to the book'; ($('c-stop').parentElement as HTMLElement).hidden = from !== 'play'; $<HTMLInputElement>('c-stop').checked = !set.cards; show('card');
}
function closeCard() { if (performance.now() - openAt < 350) return; shown = null; au.sfx.ui(); dashQ = shockQ = false; down.clear(); if (back === 'log') { show('log'); return; } show('play'); if (queue.length) cardT = 0.25; }
$('c-go').onclick = closeCard; $('card').onclick = (e) => { if (e.target === $('card')) closeCard(); };
$<HTMLInputElement>('c-stop').onchange = (e) => { set.cards = !(e.target as HTMLInputElement).checked; if (!set.cards) queue = []; keep(); };
function drawCard(dt: number) { still += dt; const b = shown!, k = $<HTMLCanvasElement>('c-pic'), x = k.getContext('2d')!; sea(x, k, (lives(sim.T, b.id) && back === 'play' ? sim.T : place(b)).bg); const len = Math.min(k.width * 0.74, k.height * 0.72 / RATIO[b.id]), open = !!b.hunts && still % 5 > 4.1; drawBeast(x, b.id, k.width / 2, b.life === 'fixed' ? k.height * 0.95 - len * RATIO[b.id] / 2 : k.height / 2, len, still, open); }

// ── The species book, settings, pause ────────────────────────────────────────
function openLog(from: Mode) {
  before = from; const src = book, got = BEASTS.filter((b) => src[b.id]).length, box = $('l-list'); $('l-count').textContent = `${got} of ${BEASTS.length} species`; box.innerHTML = '';
  TIERS.forEach((T, t) => {
    const all = BEASTS.filter((b) => home(b) === t); if (!all.length) return; const h = document.createElement('h3'); h.innerHTML = `<b>${SITES[t].map((s) => s.title).join(', ').replace(/, ([^,]*)$/, ' and $1')}</b> ${T.ma} million years ago <span>${all.filter((b) => src[b.id]).length} of ${all.length}</span>`; box.append(h); const row = document.createElement('div'); row.className = 'shelf'; box.append(row);
    for (const b of all) {
      const have = src[b.id], el = document.createElement('button'); el.className = 'spec' + (have ? '' : ' unknown'); el.innerHTML = `<canvas width="240" height="130"></canvas><b>${have ? `<i>${b.name}</i>` : 'Not met yet'}</b><small>${have ? KIN[b.id].name : ways(b)}</small>`; row.append(el); if (have) el.onclick = () => openCard(b, 'log'); else el.disabled = true;
      preload(['a_' + b.id]).then(() => { const x = el.querySelector('canvas')!.getContext('2d')!; if (!have) x.filter = 'brightness(0) invert(.62) opacity(.42)'; portrait(x, b, 240, 130); });
    }
  });
  show('log');
}
$('l-back').onclick = () => show(before); $('p-go').onclick = unpause; $('p-log').onclick = () => openLog('pause'); $('p-set').onclick = () => openSet('pause'); $('p-quit').onclick = () => { write(); sim = demo(); bot = new Bot(); scene.tier = -1; scene.snap(sim); preload(tierArt(5)); show('title'); };
function openSet(from: Mode) { before = from; settings(); show('set'); }
$('set-back').onclick = () => show(before);
function settings() {
  const sl = (id: string, v: number, go: (n: number) => void) => { const e = $<HTMLInputElement>(id); e.value = String(v * 100); e.oninput = () => { go(+e.value / 100); au.level(); keep(); }; }; sl('v-fx', au.vol.fx, (n) => (au.vol.fx = n)); sl('v-music', au.vol.music, (n) => (au.vol.music = n));
  for (const [id, k] of [['v-gore', 'gore'], ['v-shake', 'shake'], ['v-cards', 'cards']] as const) { const e = $<HTMLInputElement>(id); e.checked = set[k]; e.onchange = () => { set[k] = e.checked; scene.gore = set.gore; keep(); }; }
  $('v-keys').innerHTML = ''; for (const a of ACTIONS) { const d = document.createElement('div'); d.innerHTML = `<span>${a.name}</span>`; const b = document.createElement('button'); b.textContent = binding === a.id ? 'Press a key' : label(keys[a.id]); b.onclick = () => { binding = a.id; settings(); }; d.append(b); $('v-keys').append(d); } $('v-reset').onclick = () => { reset(); settings(); };
}

// ── The two endings ──────────────────────────────────────────────────────────
/** The end of the Cambrian is the end of a chapter, with a way on; the end of the Ordovician is the end. */
function ending(final: boolean) {
  const d = sim.diet(), P = PLAN[sim.me.g.plan], years = TIERS[0].ma - sim.T.ma, N = final ? TIERS.length : SHORE + 1; $('e-head').textContent = final ? 'The ice and the shore' : 'The shore';
  $('e-text').innerHTML = final ? `<p>The ice at the south pole drank the sea. The water fell by something like 50 to 100 meters, the warm shelves dried out, and in about a million years some 85 of every hundred species of sea animal were gone. It was the first of the five great dyings, and by species the second worst.</p><p>${{ hunter: 'Yours lived by killing. The largest hunters went first. A line like yours gets through by being able to eat whatever is left.', grazer: 'Yours lived by grazing. The plankton failed, then came back, and the ones who had stayed small and patient were there to meet it.', omnivore: 'Yours ate whatever was there. When nine tenths of the menu disappears, that is the best plan anyone has had.' }[d]}</p><p>${P.fate}</p><p>And on the rocks above the tide there is a thin green crust. The first plants are out already. In about 70 million years something with a backbone will follow them up and look around.</p>`
    : `<p>Some time near the end of the Cambrian, an animal hauled itself out on a tidal flat and walked across the wet sand. The footprints are still there, in Wisconsin and Quebec. They are the oldest we have. The animal turned round and went back.</p><p>${{ hunter: 'You got here by killing. Everything your size learned shells, spines and speed because of things like you. Eyes got better on both sides.', grazer: 'You got here without hunting. You outlasted the hunters by being too hard, too quick or too many to finish.', omnivore: 'You got here by eating whatever was there. That is not elegant, and it is how most lines survive a mass dying.' }[d]}</p><p>Again and again in these years the deep water went bad and the trilobites died back. Then the sea cooled, and cleared, and filled with plankton as it had never been filled before. What comes next has longer arms.</p>`;
  $('e-nums').innerHTML = [[String(sim.gen), 'generations'], [years + ' million', 'years'], [String(sim.kills), 'animals killed'], [String(Object.keys(sim.log).length), 'species taken'], [String(sim.deaths), 'deaths'], [Math.round(sim.time / 60) + ' min', 'swimming']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('');
  const k = $<HTMLCanvasElement>('e-line'), x = k.getContext('2d')!; k.width = 1600; k.height = 330; const last = TIERS.slice(0, N).map((_, t) => sim.hist.filter((h) => h.tier <= t).at(-1)!), gap = 1380 / (N - 1);
  preload(BODY_ART).then(() => { x.clearRect(0, 0, 1600, 330); x.strokeStyle = 'rgba(232,220,192,.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(50, 262); x.lineTo(1550, 262); x.stroke(); last.forEach((h, t) => { const X = 110 + t * gap; drawBody(x, { ...straight(h.g, X, 120 + (t % 2) * 40, (80 + t * 8) * Math.min(1, gap / 165)), amp: 0.03 }, t); x.fillStyle = t > SHORE ? '#f0b45c' : '#e8dcc0'; x.beginPath(); x.arc(X, 262, 5, 0, 7); x.fill(); x.textAlign = 'center'; x.font = '600 18px Bahnschrift, "Segoe UI"'; const S = SITES[t][sim.sites[t] ?? 0] ?? TIERS[t]; x.fillText(S.ma + ' Ma', X, 290); x.font = `400 ${N > 8 ? 13 : 15}px Bahnschrift, "Segoe UI"`; x.fillStyle = 'rgba(232,220,192,.7)'; x.fillText(S.title, X, 312 + (N > 8 ? (t % 2) * 15 - 4 : 0)); }); });
  $('e-on').textContent = final ? 'Keep swimming' : 'On into the Ordovician'; $('e-on').onclick = () => { if (final) { show('play'); scene.snap(sim); } else if (sim.run && localStorage.getItem('arms-race.ordovician')) { sim.onward(); scene.snap(sim); if (mode === 'end') show('play'); } else film('ordovician', () => { localStorage.setItem('arms-race.ordovician', '1'); sim.onward(); show('play'); scene.snap(sim); }); };
  au.sfx.grow(); show('end');
}
$('e-new').onclick = () => { cards(); show('start'); };

// ── The loop ─────────────────────────────────────────────────────────────────
function size2() { const r = devicePixelRatio || 1; for (const k of [cv, editor.cv]) { const w = Math.round(innerWidth * r), h = Math.round(innerHeight * r); if (k.width !== w || k.height !== h) { k.width = w; k.height = h; } } }
addEventListener('resize', size2);
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; poll(mode, dt); advance(dt); requestAnimationFrame(frame);
}
function advance(dt: number) {
  if (mode === 'film') return; if (mode === 'edit') { editor.draw(dt); return; }
  if (mode === 'start') parade(dt); if (mode === 'card') drawCard(dt); if (mode === 'play' && cardT > 0 && (cardT -= dt) <= 0 && queue.length && sim.deadT <= 0) openCard(queue.shift()!, 'play');
  if (mode === 'play' && !bot && sim.run?.draft) drafting(); else if (mode === 'play' && !bot && sim.fork) choose();
  const live = mode === 'play' || (!!bot && (mode === 'title' || mode === 'start'));
  if (live) { sim.half = scene.cv.width / 2 / scene.z; slowT = Math.max(0, slowT - dt); acc += dt * speed * (slowT > 0 ? 0.35 : 1); const st = 1 / 60; let n = 0; while (acc >= st && n++ < 8 * speed) { acc -= st; sim.step(st, bot ? bot.input(sim) : input()); const es = sim.evs; sim.evs = []; for (const e of es) happen(e); if ((mode as Mode) === 'edit') return; } }
  scene.draw(sim, live ? dt : 0); if (bot && mode !== 'title' && mode !== 'start') bot = null;
  if (mode === 'play' && sim.time > 18 && sim.me.st.plant && !hinted.has('school') &&
      sim.npcs.some(n => sim.feeding(n) && Math.hypot(n.x - sim.me.x, n.y - sim.me.y) < 320))
    hint('school', 'Dash through the pale sparks in a shoal, then sweep back for plankton.');
  if (mode === 'play' && sim.time > 25 && scene.shows === 'prey' && sim.me.st.hunts) hint('gaze', `The pale light shows where it is looking. Come up slowly from behind (hold ${label(keys.slow)}), then dash.`);
  if (mode === 'play' && sim.time > 25 && scene.shows === 'hunter') hint('gaze2', 'Red light: a hunter that has not seen you yet. Stay behind it.');
  if (mode === 'play') { hud(); marks(); if ((saveT += dt) > 15) { saveT = 0; write(); } danger = sim.npcs.some((q) => q.b.hunts && (q.state === 'hunt' || q.state === 'coil' || q.state === 'lunge')) ? 1 : 0; au.setDanger(danger); if (sim.time > 40 && sim.gen === 1 && sim.dna > 24) hint('first', `You have DNA to spend. Call a mate with ${label(keys.mate)}, and your children get a body you design.`); if (sim.me.st.sight < 440 && sim.tier >= 1) hint('blind', 'You can barely see. Something here has real eyes: find it, eat it, take them.'); if (sim.tier === SHORE && sim.anoxia < 1500) hint('air', 'The violet water has no oxygen. Dive into it and you suffocate.'); if (sim.T.water.lid && sim.lid > -1400) hint('lid', sim.T.water.lid === 'ice' ? 'The ice comes down and goes back. Caught inside it, you cannot breathe.' : 'The surface is sinking. Above it there is only air, and you cannot breathe that.'); }
}
// For the walk script and for tuning: drive the real page without a hand on it.
(window as any).armsrace = { get sim() { return sim; }, get mode() { return mode; }, scene, editor, show, BEAST, TIERS, begin: (p: string, d: Difficulty, level = -1) => { plan = p; diff = d; counted = level >= 0; if (counted) step = level; begin(); }, meta, drafting, openLines, MUTS, PAIRS, gallery: (k: HTMLCanvasElement, sets: string[][]) => { const x = k.getContext('2d')!; sea(x, k, 'garden'); sets.forEach((l, i) => { const X = 290 + i % 3 * 510, Y = 260 + Math.floor(i / 3) * 400, g = cloneGenome(sim.me.g); drawBody(x, { ...straight(g, X, Y, 330 * (l.includes('giant') ? 1.2 : 1), 1), amp: 0.05, look: new Set(l) }, 4); x.fillStyle = '#e8dcc0'; x.textAlign = 'center'; x.font = '24px Bahnschrift'; x.fillText(l.map((q) => MUT[q as MutKey].name).join(' + '), X, Y + 150); }); }, /** Bodies on a page, for looking at: tools/parts.cjs. */
  bodies: (k: HTMLCanvasElement, list: { g: Genome; name: string }[], cols: number, w: number, h: number, len: number) => { const x = k.getContext('2d')!; sea(x, k, 'garden'); list.forEach((b, i) => { const X = w * (i % cols + 0.5), Y = h * (Math.floor(i / cols) + 0.46); drawBody(x, { ...straight(b.g, X, Y, len, 1), amp: 0.03 }, 4); x.fillStyle = '#e8dcc0'; x.textAlign = 'center'; x.font = '15px Bahnschrift'; x.fillText(b.name, X, h * (Math.floor(i / cols) + 0.96)); }); }, FORMS, SKINS, SHAPES, skins: () => preload(SKIN_ART), icons: (k: HTMLCanvasElement) => { const x = k.getContext('2d')!; x.fillStyle = '#12313a'; x.fillRect(0, 0, k.width, k.height); let i = 0; for (const q of PARTS) for (const f of FORMS[q.key] ? [0, 1, 2] : [0]) { x.save(); x.translate(50 + (i % 18) * 98, 50 + Math.floor(i / 18) * 98); icon(x, q.key, 84, 0, f); x.restore(); i++; } }, book, SITES, choose, card: (id: string) => openCard(BEAST[id], 'play'), addPart, measure, set, PLAN, art: (ids: string[]) => preload(ids.flatMap((i) => ['a_' + i, 'w_' + i, 'e_' + i])), step: (n: number, auto = false) => { const b = new Bot(); for (let i = 0; i < n && mode === 'play'; i++) { sim.step(1 / 60, auto ? b.input(sim) : input()); const es = sim.evs; sim.evs = []; es.forEach(happen); } scene.draw(sim, 1 / 60); hud(); }, speed: (n: number) => { speed = n; }, design: () => new Bot().design(sim), clone: cloneGenome, ending, film, load: (s: Save) => { sim = Sim.load(s); sim.populateFood(true); bot = null; scene.tier = -1; scene.snap(sim); show('play'); return preload(tierArt(sim.tier)); } };

size2(); show('title'); const seenIntro = localStorage.getItem('arms-race.intro') || /noblur/.test(location.search);
if (!seenIntro) { localStorage.setItem('arms-race.intro', '1'); film('intro', () => show('title')); }
preload([...PARTS_ART, ...BODY_ART, ...tierArt(5), 'bg_nest', 'bg_garden']).then(() => { document.body.classList.add('ready'); requestAnimationFrame(frame); });
export type { Genome };
