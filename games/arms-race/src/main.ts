/** Arms Race: the screens, the input, the loop and the save. The rules are sim.ts, the pictures draw.ts, the editor editor.ts. */
import { BEAST, BEASTS, Beast, NEED, PART, PARTS, PlanKey, PLAN, PLANS, PartKey, TIERS } from './data';
import { Bot, clamp, cloneGenome, Difficulty, Ev, Genome, newGenome, Save, Sim } from './sim';
import { drawBeast, drawBody, icon, partName, PARTS_ART, pic, preload, Scene, straight, tierArt } from './draw';
import { Editor, size } from './editor';
import * as au from './audio';
import { ACTIONS, Action, bind, keys, label, reset } from './keys';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const SAVE = 'arms-race.save', SET = 'arms-race.set';
const cv = $<HTMLCanvasElement>('sea'), c = cv.getContext('2d', { alpha: false })!, scene = new Scene(cv, c), editor = new Editor($<HTMLCanvasElement>('ed-cv'));
const set = { gore: true, shake: true, ...JSON.parse(localStorage.getItem(SET) ?? '{}') } as { gore: boolean; shake: boolean; fx?: number; music?: number };
if (set.fx !== undefined) au.vol.fx = set.fx; if (set.music !== undefined) au.vol.music = set.music; scene.gore = set.gore;
const keep = () => localStorage.setItem(SET, JSON.stringify({ ...set, fx: au.vol.fx, music: au.vol.music }));

type Mode = 'title' | 'start' | 'play' | 'edit' | 'pause' | 'log' | 'set' | 'end';
let mode: Mode = 'title', sim = demo(), bot: Bot | null = new Bot(), before: Mode = 'title', acc = 0, last = 0, saveT = 0, hinted = new Set<string>(), binding: Action | null = null, speed = 1;
const mouse = { x: 0, y: 0, l: false, r: false, used: false }, down = new Set<string>(); let dashQ = false, shockQ = false;
function demo() { const s = new Sim(newGenome('claw', 'grasp'), 'easy'); s.tier = 5; s.growth = 10; const g = newGenome('claw', 'grasp'); g.parts.push({ k: 'eye', s: 0.9, side: -1, rot: 0.1, size: 1 }, { k: 'eye', s: 0.84, side: -1, rot: -0.1, size: 1 }, { k: 'eye', s: 0.86, side: 1, rot: 0, size: 1 }, { k: 'feeler', s: 0.94, side: -1, rot: 0, size: 1 }, { k: 'flaps', s: 0.5, side: 1, rot: 0, size: 1 }, { k: 'spine', s: 0.45, side: -1, rot: 0, size: 1 }, { k: 'spine', s: 0.3, side: -1, rot: 0, size: 1 }); s.parts = new Set(PARTS.map((p) => p.key)); s.me = s.body(g, 0, 200, 110); s.npcs = []; s.populate(true); s.populateFood(true); return s; }

function show(m: Mode) {
  mode = m; const demoing = m === 'title' || m === 'start'; scene.mag = demoing ? 1.9 : 1.3; scene.shift = demoing ? 150 : 0; for (const [id, on] of [['title', m === 'title'], ['start', m === 'start'], ['hud', m === 'play' || m === 'pause'], ['pause', m === 'pause'], ['log', m === 'log'], ['set', m === 'set'], ['end', m === 'end']] as const) $(id).hidden = !on; $('hud').style.visibility = m === 'pause' ? 'hidden' : '';
  document.body.classList.toggle('playing', m === 'play'); if (m === 'title') { const s = read(); $('t-go').hidden = !s; if (s) $('t-go').textContent = `Continue: ${TIERS[s.tier].title}, generation ${s.gen}`; }
}
const read = (): Save | null => { try { const s = JSON.parse(localStorage.getItem(SAVE) ?? 'null'); return s?.v === 1 ? s : null; } catch { return null; } };
const write = () => { if (!bot) localStorage.setItem(SAVE, JSON.stringify(sim.save())); };

// ── Title and start ──────────────────────────────────────────────────────────
let plan: PlanKey = 'back', mouth: PartKey = 'grasp', diff: Difficulty = 'normal';
$('t-go').onclick = () => { const s = read(); if (s) { au.start(); sim = Sim.load(s); sim.populateFood(true); bot = null; preload(tierArt(sim.tier)); scene.tier = -1; scene.snap(sim); hint('resume', ''); show('play'); } };
$('t-new').onclick = () => { au.start(); au.sfx.ui(); cards(); show('start'); };
$('t-log').onclick = () => openLog('title'); $('t-set').onclick = () => openSet('title'); $('t-quit').onclick = () => (window as any).desktop?.quit(); $('t-quit').hidden = !(window as any).desktop;
function cards() {
  $('s-plans').innerHTML = ''; for (const p of PLANS) { const b = document.createElement('button'); b.className = 'plan' + (p.key === plan ? ' on' : ''); const k = document.createElement('canvas'); k.width = 380; k.height = 170; drawBody(k.getContext('2d')!, { ...straight(newGenome(p.key, mouth), 190, 78, 270), amp: 0.02 }, 0); b.append(k); b.insertAdjacentHTML('beforeend', `<b>${p.name}</b><span>${p.line}</span><em>${p.perk}</em>`); b.onclick = () => { plan = p.key; au.sfx.ui(); cards(); }; $('s-plans').append(b); }
  for (const [id, v] of [['s-grasp', 'grasp'], ['s-rasp', 'rasp']] as const) { $(id).classList.toggle('on', mouth === v); $(id).onclick = () => { mouth = v; au.sfx.ui(); cards(); }; }
  for (const d of ['easy', 'normal', 'hard'] as const) { $('s-' + d).classList.toggle('on', diff === d); $('s-' + d).onclick = () => { diff = d; au.sfx.ui(); cards(); }; }
}
$('s-back').onclick = () => show('title');
$('s-go').onclick = async () => { $('s-go').textContent = 'Hatching…'; await preload([...tierArt(0), 'bg_nest']); $('s-go').textContent = 'Hatch'; begin(); };
function begin() { sim = new Sim(newGenome(plan, mouth), diff); sim.populateFood(true); bot = null; hinted.clear(); editor.seen.clear(); scene.tier = -1; scene.sightNow = 300; scene.snap(sim); show('play'); era(0); write(); preload(tierArt(1)); setTimeout(() => hint('move', 'Your body follows the mouse. Click to dash.'), 3500); setTimeout(() => hint('eat', mouth === 'grasp' ? 'Touch small animals with your arms to bite them, then swim through the pieces.' : 'Swim through green algae, and the mats on the sea floor, to graze.'), 11000); }

// ── Input ────────────────────────────────────────────────────────────────────
cv.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.used = true; });
cv.addEventListener('pointerdown', (e) => { mouse.used = true; mouse.x = e.clientX; mouse.y = e.clientY; if (e.button === 0) dashQ = true; if (e.button === 2) shockQ = true; });
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  if (binding) { e.preventDefault(); if (e.code !== 'Escape') bind(binding, e.code); binding = null; settings(); return; }
  if (e.code === 'Escape') { if (mode === 'play') show('pause'); else if (mode === 'pause') show('play'); else if (mode === 'log' || mode === 'set') show(before); else if (mode === 'start') show('title'); return; }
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
  const i = { dx, dy, dash: dashQ, shock: shockQ }; dashQ = shockQ = false; return i;
}

// ── What happened ────────────────────────────────────────────────────────────
let danger = 0;
function happen(e: Ev) {
  const sfx = au.sfx, loud = !bot; const S = <K extends keyof typeof sfx>(k: K) => { if (loud) (sfx[k] as () => void)(); };
  switch (e.k) {
    case 'eat': S('eat'); scene.bits(e.x, e.y, e.food === 'meat' ? '#e08a78' : '#b9dc6a', 5, 70); if (e.val > 1) scene.text(e.x, e.y - 14, '+' + e.val, '#f4e7b8'); break;
    case 'bite': scene.blood(e.x, e.y, e.blood, e.clink ? 1 : 4); if (e.by === 'you') S(e.clink ? 'clink' : 'bite'); if (e.clink) { scene.bits(e.x, e.y, '#fff2c8', 7); hint('shell', 'Its shell turned your bite. Strike from behind, or find a heavier mouth.'); } break;
    case 'kill': scene.blood(e.x, e.y, e.b.blood, clamp(e.len / 9, 6, 34), e.len * 0.9); scene.bits(e.x, e.y, '#e8d6b0', 12); if (e.mine) { S('kill'); if (set.shake) scene.cam.shake = Math.max(scene.cam.shake, clamp(e.len / 22, 2, 16)); if (e.apex) banner(`${e.b.name} is dead`, 'Whatever ruled this water was just eaten by you.'); } break;
    case 'part': S('part'); if (loud) { toast(`<canvas width="120" height="120"></canvas><div><small>New part</small><b>${partName(e.part)}</b><p>${PART[e.part].does}</p></div>`, 'gold', (el) => { const x = el.querySelector('canvas')!.getContext('2d')!; x.translate(60, 60); icon(x, e.part, 78); }); hint('mate', `Call a mate (${label(keys.mate)}) to put it on your body.`, 4200); } break;
    case 'log': S('log'); if (loud) toast(`<canvas width="200" height="120"></canvas><div><small>${e.b.ma} million years ago, ${e.b.where}</small><b><i>${e.b.name}</i></b><p>${e.b.note}</p></div>`, '', (el) => { const x = el.querySelector('canvas')!.getContext('2d')!; const im = pic('a_' + e.b.id); const go = () => portrait(x, e.b, 200, 120); if (im) go(); else setTimeout(go, 600); }); break;
    case 'hurt': S('hurt'); scene.blood(e.x, e.y, PLAN[sim.me.g.plan].blood, 10, 110); scene.flash = 1; if (set.shake) scene.cam.shake = 12; break;
    case 'block': S('block'); scene.bits(e.x, e.y, '#fff2c8', 12); scene.text(e.x, e.y - 30, 'blocked', '#fff2c8'); break;
    case 'dash': S('dash'); { const t = sim.me.spine[13]; scene.bubbles(t.x, t.y, 9); } break;
    case 'shock': S('shock'); scene.ring(e.x, e.y, e.r, '#bfeaff'); if (set.shake) scene.cam.shake = 8; break;
    case 'die': S('die'); scene.blood(sim.me.x, sim.me.y, PLAN[sim.me.g.plan].blood, 34, 190); if (loud) banner(e.by[0].toUpperCase() + e.by.slice(1) + ' killed you', (e.swap ? 'You go on as one of your own brood.' : 'Somewhere else, another of your eggs hatches.') + (e.lost ? ` ${e.lost} unspent DNA lost.` : ''), 'bad'); break;
    case 'grow': S('grow'); if (loud) { era(e.tier); write(); } preload(tierArt(Math.min(7, e.tier + 1))); break;
    case 'call': S('call'); hint('follow', 'Something answered. Follow the warm light.'); break;
    case 'mate': if (bot) { const g = bot.design(sim); sim.hatch(g); } else { mode = 'edit'; $('hud').hidden = true; document.body.classList.remove('playing'); size2(); editor.begin(sim, (g) => { sim.hatch(g); scene.snap(sim); write(); au.sfx.call(); show('play'); last = performance.now(); }); } break;
    case 'alarm': S('alarm'); hint('hunt', 'A hunter has seen you. It lunges, then tires. That is your moment.'); break;
    case 'event': if (e.what === 'slide') { S('rumble'); if (loud) banner('The slope is giving way', 'Swim up.', 'bad'); } else if (loud && e.what === 'carcass') { hint('carcass', 'A carcass is sinking nearby. It may carry something new.'); } break;
    case 'shore': if (loud) { banner('Nothing here is bigger than you', 'There is one more place to go. Swim up to the light.'); S('grow'); } break;
    case 'end': if (!bot) { write(); ending(); } break;
  }
}
function era(t: number) { const T = TIERS[t], el = $('era'); el.innerHTML = `<small>${T.ma} million years ago · ${T.where}</small><h2>${T.title}</h2><p>${T.line}</p>`; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); el.onanimationend = () => el.classList.remove('go'); }
function banner(a: string, b: string, cls = '') { const el = $('banner'); el.className = cls; el.innerHTML = `<b>${a}</b><span>${b}</span>`; void el.offsetWidth; el.classList.add('go'); el.onanimationend = () => el.classList.remove('go'); }
function toast(html: string, cls: string, paint?: (el: HTMLElement) => void) { const el = document.createElement('div'); el.className = 'toast ' + cls; el.innerHTML = html; paint?.(el); const box = $('toasts'); box.prepend(el); while (box.children.length > 2) box.lastElementChild!.remove(); setTimeout(() => el.classList.add('out'), 7500); setTimeout(() => el.remove(), 8200); }
let hintT = 0; function hint(id: string, t: string, wait = 0) { if (bot || hinted.has(id) || !t) return; hinted.add(id); setTimeout(() => { const el = $('hint'); el.textContent = t; el.classList.add('on'); clearTimeout(hintT); hintT = window.setTimeout(() => el.classList.remove('on'), 6500); }, wait); }
function portrait(x: CanvasRenderingContext2D, b: Beast, W: number, H: number) { const i = pic('a_' + b.id); if (!i) return; const k = Math.min(W * 0.94 / i.naturalWidth, H * 0.94 / i.naturalHeight); x.drawImage(i, (W - i.naturalWidth * k) / 2, (H - i.naturalHeight * k) / 2, i.naturalWidth * k, i.naturalHeight * k); }

// ── HUD ──────────────────────────────────────────────────────────────────────
let hudKey = '';
function hud() {
  const s = sim, me = s.me, T = TIERS[s.tier], loose = Math.floor(s.dna - s.banked), hp = Math.max(0, me.hp), can = [...s.parts].some((p) => PART[p].cost <= s.dna) && s.dna - s.banked >= 15 || [...s.parts].some((p) => !editor.seen.has(p) && s.gen > 0 && !me.g.parts.some((q) => q.k === p));
  const k = [hp.toFixed(1), me.st.hp, Math.floor(s.dna), loose, s.tier, s.growth.toFixed(0), me.breath.toFixed(2), me.charge.toFixed(2), !!s.mate, can, s.shore].join(); if (k === hudKey) return; hudKey = k;
  $('h-when').textContent = `${T.ma} Ma`; $('h-where').textContent = T.title; $('h-size').textContent = size(s.cm() * me.g.len);
  $('h-hp').innerHTML = Array.from({ length: Math.ceil(me.st.hp) }, (_, i) => `<i style="--f:${clamp(hp - i, 0, 1)}"></i>`).join(''); $('h-hp').classList.toggle('low', hp <= me.st.hp * 0.34);
  $('h-breath').style.width = me.breath * 100 + '%'; $('h-charge').parentElement!.hidden = !me.st.shock; $('h-charge').style.width = me.charge * 100 + '%';
  $('h-grow').style.width = clamp(s.growth / NEED[s.tier], 0, 1) * 100 + '%'; $('h-tiers').innerHTML = TIERS.map((_, i) => `<i class="${i < s.tier ? 'was' : i === s.tier ? 'now' : ''}"></i>`).join('');
  $('h-dna').textContent = String(Math.floor(s.dna)); $('h-loose').textContent = loose > 0 && s.diff !== 'easy' ? `${loose} not yet passed on` : ''; const m = $('h-mate'); m.innerHTML = s.shore ? 'Swim up to the light' : s.mate ? 'Find your mate' : `<kbd>${label(keys.mate)}</kbd> Call a mate`; m.classList.toggle('glow', can && !s.mate && !s.shore);
}
/** Arrows at the edge of the screen: your mate, a part, the shore, and what your antennae smell. */
function marks() {
  const W = cv.width, H = cv.height, r = devicePixelRatio, me = sim.me; c.setTransform(1, 0, 0, 1, 0, 0);
  const arrow = (x: number, y: number, col: string, big: number, a = 1) => { const p = scene.toScreen(x, y), m = 46 * r; if (p.x > m && p.x < W - m && p.y > m && p.y < H - m) return; const an = Math.atan2(p.y - H / 2, p.x - W / 2), k = Math.min((W / 2 - m) / Math.abs(Math.cos(an) || 1e-6), (H / 2 - m) / Math.abs(Math.sin(an) || 1e-6)), z = big * r; c.save(); c.globalAlpha = a; c.translate(W / 2 + Math.cos(an) * k, H / 2 + Math.sin(an) * k); c.rotate(an); c.fillStyle = col; c.strokeStyle = 'rgba(2,12,16,.7)'; c.lineWidth = 2 * r; c.beginPath(); c.moveTo(z, 0); c.lineTo(-z * 0.7, -z * 0.7); c.lineTo(-z * 0.3, 0); c.lineTo(-z * 0.7, z * 0.7); c.closePath(); c.stroke(); c.fill(); c.restore(); };
  if (sim.mate) arrow(sim.mate.x, sim.mate.y, '#ffc07a', 17); if (sim.shore) arrow(me.x, -1600, '#f2fff6', 19); for (const f of sim.food) if (f.kind === 'part') arrow(f.x, f.y, '#ffe08a', 13);
  if (me.st.smell) { const near = (x: number, y: number) => 1 - Math.hypot(x - me.x, y - me.y) / me.st.smell; const hs = sim.npcs.filter((n) => n.b.hunts && near(n.x, n.y) > 0).sort((a, b) => near(b.x, b.y) - near(a.x, a.y)).slice(0, 3); for (const n of hs) { const k = near(n.x, n.y); arrow(n.x, n.y, n.state === 'hunt' || n.state === 'lunge' ? '#ff5a46' : '#c9574a', n.apex ? 15 : 10, 0.35 + k * 0.65); } let b: { x: number; y: number } | null = null, bd = 1e9; for (const f of sim.food) if (f.kind === 'meat' ? me.st.meat : f.kind !== 'part' && me.st.plant && f.val > 1) { const d = Math.hypot(f.x - me.x, f.y - me.y); if (d < bd && d < me.st.smell) { bd = d; b = f; } } if (b) arrow(b.x, b.y, '#b9dc6a', 9, 0.8); }
}

// ── Field notes, settings, pause ─────────────────────────────────────────────
function openLog(from: Mode) {
  before = from; const src = from === 'title' ? read()?.log ?? {} : sim.log, got = BEASTS.filter((b) => src[b.id]); $('l-count').textContent = `${got.length} of ${BEASTS.length} species taken`; const box = $('l-list'); box.innerHTML = ''; if (!got.length) box.innerHTML = '<p class="none">Nothing yet. What you kill is written down here.</p>';
  for (const b of got.sort((a, d) => d.ma - a.ma)) { const el = document.createElement('article'); el.innerHTML = `<canvas width="300" height="170"></canvas><b><i>${b.name}</i></b><small>${b.ma} Ma · ${b.where} · ${size(b.cm)} · taken ${src[b.id]}</small><p>${b.note}</p>`; box.append(el); preload(['a_' + b.id]).then(() => portrait(el.querySelector('canvas')!.getContext('2d')!, b, 300, 170)); }
  show('log');
}
$('l-back').onclick = () => show(before); $('p-go').onclick = () => show('play'); $('p-log').onclick = () => openLog('pause'); $('p-set').onclick = () => openSet('pause'); $('p-quit').onclick = () => { write(); sim = demo(); bot = new Bot(); scene.tier = -1; scene.snap(sim); preload(tierArt(5)); show('title'); };
function openSet(from: Mode) { before = from; settings(); show('set'); }
$('set-back').onclick = () => show(before);
function settings() {
  const sl = (id: string, v: number, go: (n: number) => void) => { const e = $<HTMLInputElement>(id); e.value = String(v * 100); e.oninput = () => { go(+e.value / 100); au.level(); keep(); }; }; sl('v-fx', au.vol.fx, (n) => (au.vol.fx = n)); sl('v-music', au.vol.music, (n) => (au.vol.music = n));
  for (const [id, k] of [['v-gore', 'gore'], ['v-shake', 'shake']] as const) { const e = $<HTMLInputElement>(id); e.checked = set[k]; e.onchange = () => { set[k] = e.checked; scene.gore = set.gore; keep(); }; }
  $('v-keys').innerHTML = ''; for (const a of ACTIONS) { const d = document.createElement('div'); d.innerHTML = `<span>${a.name}</span>`; const b = document.createElement('button'); b.textContent = binding === a.id ? 'Press a key' : label(keys[a.id]); b.onclick = () => { binding = a.id; settings(); }; d.append(b); $('v-keys').append(d); } $('v-reset').onclick = () => { reset(); settings(); };
}

// ── The end of the Cambrian ──────────────────────────────────────────────────
function ending() {
  const d = sim.diet(), P = PLAN[sim.me.g.plan], years = TIERS[0].ma - TIERS[7].ma; $('e-text').innerHTML = `<p>Some time near the end of the Cambrian, an animal hauled itself out on a tidal flat and walked across the wet sand. The footprints are still there, in Wisconsin and Quebec. They are the oldest we have. The animal turned round and went back.</p><p>${{ hunter: 'You got here by killing. Everything your size learned shells, spines and speed because of things like you. Eyes got better on both sides.', grazer: 'You got here without hunting. You outlasted the hunters by being too hard, too quick or too many to finish.', omnivore: 'You got here by eating whatever was there. That is not elegant, and it is how most lines survive a mass dying.' }[d]}</p><p>${P.fate}</p>`;
  $('e-nums').innerHTML = [[String(sim.gen), 'generations'], [years + ' million', 'years'], [String(sim.kills), 'animals killed'], [String(Object.keys(sim.log).length), 'species taken'], [String(sim.deaths), 'deaths'], [Math.round(sim.time / 60) + ' min', 'swimming']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('');
  const k = $<HTMLCanvasElement>('e-line'), x = k.getContext('2d')!; k.width = 1600; k.height = 330; const last = TIERS.map((_, t) => sim.hist.filter((h) => h.tier <= t).at(-1)!); const art = ['back', 'claw', 'trilo', 'lobo', 'tent'].flatMap((p) => ['h_' + p + '2', 'h_' + p + '3']); preload(art).then(() => { x.clearRect(0, 0, 1600, 330); x.strokeStyle = 'rgba(232,220,192,.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(60, 262); x.lineTo(1540, 262); x.stroke(); last.forEach((h, t) => { const X = 130 + t * 192; drawBody(x, { ...straight(h.g, X, 130 + (t % 2) * 24, 80 + t * 8), amp: 0.03 }, t); x.fillStyle = '#e8dcc0'; x.beginPath(); x.arc(X, 262, 5, 0, 7); x.fill(); x.textAlign = 'center'; x.font = '600 19px Bahnschrift, "Segoe UI"'; x.fillText(TIERS[t].ma + ' Ma', X, 292); x.font = '400 15px Bahnschrift, "Segoe UI"'; x.fillStyle = 'rgba(232,220,192,.7)'; x.fillText(TIERS[t].title, X, 315); }); });
  au.sfx.grow(); show('end');
}
$('e-on').onclick = () => { show('play'); scene.snap(sim); }; $('e-new').onclick = () => { cards(); show('start'); };

// ── The loop ─────────────────────────────────────────────────────────────────
function size2() { const r = devicePixelRatio || 1; for (const k of [cv, editor.cv]) { const w = Math.round(innerWidth * r), h = Math.round(innerHeight * r); if (k.width !== w || k.height !== h) { k.width = w; k.height = h; } } }
addEventListener('resize', size2);
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; advance(dt); requestAnimationFrame(frame);
}
function advance(dt: number) {
  if (mode === 'edit') { editor.draw(dt); return; }
  const live = mode === 'play' || (!!bot && (mode === 'title' || mode === 'start'));
  if (live) { acc += dt * speed; const st = 1 / 60; let n = 0; while (acc >= st && n++ < 8 * speed) { acc -= st; sim.step(st, bot ? bot.input(sim) : input()); const es = sim.evs; sim.evs = []; for (const e of es) happen(e); if ((mode as Mode) === 'edit') return; } }
  scene.draw(sim, live ? dt : 0); if (bot && mode !== 'title' && mode !== 'start') bot = null;
  if (mode === 'play') { hud(); marks(); if ((saveT += dt) > 15) { saveT = 0; write(); } danger = sim.npcs.some((q) => q.b.hunts && (q.state === 'hunt' || q.state === 'lunge')) ? 1 : 0; au.setDanger(danger); if (sim.time > 40 && sim.gen === 1 && sim.dna > 24) hint('first', `You have DNA to spend. Call a mate with ${label(keys.mate)}.`); if (sim.me.st.sight === 300 && sim.tier >= 1) hint('blind', 'You have no eyes. Something here does: find it, eat it, take them.'); if (sim.tier === 7 && sim.anoxia < 1500) hint('air', 'The violet water has no oxygen. Dive into it and you suffocate.'); }
}
// For the walk script and for tuning: drive the real page without a hand on it.
(window as any).armsrace = { get sim() { return sim; }, get mode() { return mode; }, scene, editor, show, BEAST, TIERS, begin: (p: PlanKey, m: PartKey, d: Difficulty) => { plan = p; mouth = m; diff = d; begin(); }, step: (n: number, auto = false) => { const b = new Bot(); for (let i = 0; i < n && mode === 'play'; i++) { sim.step(1 / 60, auto ? b.input(sim) : input()); const es = sim.evs; sim.evs = []; es.forEach(happen); } scene.draw(sim, 1 / 60); hud(); }, speed: (n: number) => { speed = n; }, design: () => new Bot().design(sim), clone: cloneGenome, ending, load: (s: Save) => { sim = Sim.load(s); sim.populateFood(true); bot = null; scene.tier = -1; scene.snap(sim); show('play'); return preload(tierArt(sim.tier)); } };

size2(); show('title');
preload([...PARTS_ART, ...['back', 'claw', 'trilo', 'lobo', 'tent'].flatMap((p) => ['h_' + p + '2', 'g_' + p + '2', 'h_' + p + '3', 'g_' + p + '3']), ...tierArt(5), 'bg_nest']).then(() => { document.body.classList.add('ready'); requestAnimationFrame(frame); });
export type { Genome }; void BEAST; void drawBeast;
