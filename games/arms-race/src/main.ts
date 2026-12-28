/** Evolution: Cambrian Explosion: the screens, the input, the loop and the save. The rules are sim.ts, the pictures draw.ts, the editor editor.ts. */
import { CARD, UP_COST } from './partcards';
import { KIDS, CELL as KIDS_CELL, SEA as KIDS_SEA } from './kids';
import { readAloud, cardWords, readLog } from './read'; import { keep as keepTake, playReel, reel, reelClear, playing as reelPlaying, TOLD, reelOld, putTake, readsAsHunt, huntWhy, readsAsBite, facesYou, smallKiller, CUT, REPLAY, TW as SHOT_W, TH as SHOT_H } from './reel'; /* round 174 */ /* the cell stage on the children's tablets (?kids): first, so it runs before the start-up below (src/kids.ts) */
import { startLine } from './march'; import { lurkBox } from './lurk';
import { ANSWER, AnswerKey, BEAST, BEASTS, Beast, BEST, Deed, DeedKey, DEEDS, costOf, Diet, DIETS, FIGHTS, KIN, LAST, NEED, PART, PARTS, PartKey, PLAN, RATIO, SHORE, SITES, START, STARTS, STYLE, Tier, TIERS, UNLOCK } from './data';
import { addPart, began, Bot, clamp, cloneGenome, Difficulty, Ev, Genome, live, newGenome, oval, rivalsOn, room, Save, segCap, segCost, shellBox, Sim } from './sim';
import { Batch, BATCHES, ICE_BOONS, inBatch, shutParts } from './run';
import { armOf, BONDS, Slot } from './arms';
import { binds, bondOf, ready } from './war';
import { BEATEN, HOW, startTerror, TerrorKey } from './terror';
import { cellDivs, CHOICE_TRAIT, FORM_TRAIT, foreTime, GOAL, KIN_GENS, seaGens, GOALS, goalMet, HARD, HARDS, newLine, type GoalKey, type HardKey, type Lineage, type Trait } from './lineage';
import { CARRY, CELL_START_FORMS, CELL_HEAT, dailyCode, dailyHeat, HEATS, heatOf, heatOpen, heatPay, isDaily, KITS, MODS, newHeatMeta, SEA_HEAT, SEA_PLAN, SEA_PLANS, type Game, type HeatMeta } from './heat';
import { BOUT, FLOOR, TOP, VIEW_H, FRAME_NAME, keepWidth, meal, preyOf, shedCard, shedFor } from './sim';
import { applyMoves, BODY_MOVE, bodyOffer, CELL_FORM, CELL_FORMS, CELL_SLOT, CELL_SLOTS, cellCap, type CellForm, type FormDef, cellCount, cellKits, drawZones, kitLine, kitList, slotPills, SEA_SLOTS, seaBest, seaCap, seaCount, seaKits, seaPlace, seaSlotOf, seaSlotsFor, slotBar, SLOT_CSS, zoneAt, type CellSlot, type Chip, type SeaSlot, type Zone } from './slots';
import { DREAD } from './dread';
import { LORE } from './lore';
import { COND, FEATS, KIN_NAMES, LADDER, ladderMeta, Meta, MUT, MutKey, MUTS, newMeta, newRun, opened, PAIRS, pairOf, Relict } from './run';
import { COAT, FORMS, nameOf, SKIN, SKINS } from './forms';
import { SHAPES } from './shapes';
import { BODY_PLANS, BodyPlan, BUILD, BUILDS, Layer, planOf } from './bodies';
import { beastArt, BODY_ART, drawBeast, drawBody, OWN_LOOK, KIND_COL, partSpots, icon, measure, partName, PARTS_ART, pic, preload, Scene, SKIN_ART, straight, tierArt } from './draw';
import { Editor, size } from './editor';
import * as au from './audio';
import { pad, point, poll, touchFirst } from './pad';
import { ACTIONS, Action, bind, keys, label, reset } from './keys';
import { seedRun, unseed, runSeed, clean as cleanSeed } from './seed';
import { FAMILIES, famHtml, famLine, famRows, FORM_WORDS, SEA_SYNERGIES, SYNERGIES, type Family } from './families';
import { CELL_KITS, CELL_TO, FOUND_LINE, COLONY, COLONY_GOAL, Deep, DeepEv, DeepPart, GENE_SCIENCE, Guest, GUEST, INVENT, Kind, LONE, ORG, ORGS, type Org, type OrgDef, ROADS, ROAD_GIFT, onRoad, type RoadKey, partDoes, partName as cellPart, pilot as deepPilot, PURPLES, rivals, SOURCE, whyShort } from './deep';
import { CELL_ART, DeepView, rewind, SPLIT, orgIcon, popFx, SCAR_AT } from './deepdraw';
import { PLACES, PLACE_START, WAYS, type PlaceKey } from './places';
import { newPurse, earn, spend, owns, fossilsFor, microFor, knownParts, openPlaces, FOSSIL_BOONS, MICRO_BOONS, ANIMAL_COST, STRAIN_COST, FOSSIL_BRANCHES, MICRO_BRANCHES, ready as boonReady, shutPool, shutSeas, type Boon, type Branch , plansOwned, shapesOwned, kitsOwned } from './fossils';
import { cellPurse, STRAINS, STRAIN, WATERS, newCellMeta, isOpen, progress, countDeed, nextStrain, startRun, endRun, mmss, AIMS, wildOpen, wildProgress, openWilds, type CellDeedKey, type StrainKey } from './cellrun';
import { WILDS, WILD, WILD_TO, choose as wildChoose, draft as wildDraft, type WildKey } from './wild';
import { mapHtml, choices as mapChoices, kindBadge, KIND_LOOK, KINDS, type MapLook, type NodeKind, type RNode, type Route } from './route';
import { cellArrive, seaArrive, cellMap, seaMap, autoPick, type Arrival, CELL_EVENTS, SEA_EVENTS, eventCard, graft, wearGene, MARKS, boutCard } from './routeev';
import { RULE, hueName, seenHue } from './select';
import type { Change } from './sim';
import { Origin, OriginKey, ORIGINS } from './origins';
import { Age, ageOf, AGES, newIn, PART_AGE } from './ages';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const SAVE = 'arms-race.save', RUN = 'arms-race.run', META = 'arms-race.meta', BOOK = 'arms-race.book', SET = 'arms-race.set';
const cv = $<HTMLCanvasElement>('sea'), c = cv.getContext('2d', { alpha: false })!, scene = new Scene(cv, c), editor = new Editor($<HTMLCanvasElement>('ed-cv'));
const set = { gore: true, shake: true, cards: true, ...JSON.parse(localStorage.getItem(SET) ?? '{}') } as { gore: boolean; shake: boolean; cards: boolean; fx?: number; music?: number; voice?: number; /** round 143: text size (0.9 to 1.3) */ ts?: number; /** round 155: camera distance (0: the game's own, nearer from the third sea) */ cam?: number; /** the narrator level to come back to when it is switched on again */ narr?: number; /** round 165: game speed (0.75 to 1.25), colourblind-safe colours */ speed?: number; cb?: boolean };
if (set.fx !== undefined) au.vol.fx = set.fx; if (set.music !== undefined) au.vol.music = set.music; if (set.voice !== undefined) au.vol.voice = set.voice; scene.gore = set.gore; scene.camSet = set.cam ?? 0;
const keep = () => localStorage.setItem(SET, JSON.stringify({ ...set, fx: au.vol.fx, music: au.vol.music, voice: au.vol.voice }));

/** Every animal ever eaten, in all runs. It opens new ways to begin. */
const book: Record<string, number> = JSON.parse(localStorage.getItem(BOOK) ?? '{}');
const noted = (log: Record<string, number>) => { for (const k in log) book[k] = Math.max(book[k] ?? 0, log[k]); localStorage.setItem(BOOK, JSON.stringify(book)); };
const shut = (id: string) => !!START[id].locked && !meta.starts!.includes(id);
/** Round 58: the road the cell took into the Cambrian, while its first animal is being picked (null: a Cambrian game with no cell stage before
 *  it: every start as always), and what finishes the hand-off once one is picked. Round 63: every start is offered; the road's are lit and bring ROAD_GIFT DNA. */
let cellRoad: RoadKey | null = null, cellFinish: (() => void) | null = null;
/** Round 64: while a locked cell is hovered, the card on the right keeps the picked animal's height, so nothing on the screen moves (style.css .held). */
const holdCard = (on: boolean) => { const a = document.querySelector<HTMLElement>('#start .pickup aside'); if (!a) return; if (on) { if (!a.classList.contains('held')) { a.style.height = a.offsetHeight + 'px'; a.classList.add('held'); } } else { a.style.height = ''; a.classList.remove('held'); a.scrollTop = 0; } };
/** Round 63: a start on the cell's road (lit, with its gift); every start is still offered (R62a). */
const roadGift = (id: string) => !!cellRoad && onRoad(cellRoad, START[id].key);
/** The end card's road: its name, why, the science, and the animals on it (pictures, roadPics). */
const roadHtml = (rk: RoadKey) => { const R = ROADS[rk], other = (Object.keys(ROADS) as RoadKey[]).filter((k) => k !== rk).map((k) => ROADS[k].name.replace(/^The /, '').toLowerCase()); return `<div class="road road-${rk}"><h3>Into the Cambrian: ${R.name}</h3><p><b>${R.why}</b> ${R.line}</p><div class="roadpics">${STARTS.filter((s) => !s.locked && R.plans.includes(s.key)).map((s) => `<figure><canvas data-beast="${s.beast}" width="180" height="100"></canvas><figcaption>${s.name}</figcaption></figure>`).join('')}</div><small>${R.science}</small><small class="dim">No wall: the hunter road. A wall: the armoured road. A wall and chloroplasts: the garden road. (Not this time: the ${other.join(' and the ')}.)</small></div>`; };
function roadPics(el: HTMLElement, _rk: RoadKey) { el.querySelectorAll<HTMLCanvasElement>('.roadpics canvas').forEach((k) => { const b = BEAST[k.dataset.beast!]; if (b) preload(['a_' + b.id]).then(() => portrait(k.getContext('2d')!, b, k.width, k.height)); }); }

/** What is kept between counted runs: what was found, the lines that were lost, and how high the ladder is open. */
const meta: Meta = ladderMeta({ ...newMeta(), ...JSON.parse(localStorage.getItem(META) ?? '{}') }), keepMeta = () => localStorage.setItem(META, JSON.stringify(meta));
// Before deeds were counted, an animal opened when three of it had been eaten. What was open stays open, and what was killed counts.
if (!meta.starts) { const sum = (of: (b: Beast) => boolean) => BEASTS.reduce((a, b) => a + (of(b) ? book[b.id] ?? 0 : 0), 0); meta.starts = STARTS.filter((s) => s.locked && (book[s.beast] ?? 0) >= UNLOCK).map((s) => s.id); meta.deeds = { kill: sum(() => true), hunter: sum((b) => !!b.hunts), giant: sum((b) => TIERS.some((t) => t.giants.includes(b.id))), ...(meta.runs ? { sea: Math.min(LAST, meta.far) + 1 } : {}), ...meta.deeds }; }
meta.batches ??= []; meta.deeds ??= {};
const done = (d: Deed) => Math.min(d.n, Math.floor(meta.deeds![d.k as DeedKey] ?? 0)), meter = (d: Deed) => `<span class="meter"><i style="width:${done(d) / d.n * 100}%"></i></span>`;
/** Puts what was just done toward everything it counts for, and opens what is due. */
function reckon() {
  const did = sim.did; if (!Object.keys(did).length) return; sim.did = {}; const D = meta.deeds!; for (const k of Object.keys(did) as DeedKey[]) D[k] = BEST.has(k) ? Math.max(D[k] ?? 0, did[k]!) : (D[k] ?? 0) + did[k]!;
  for (const b of BATCHES) if (!meta.batches!.includes(b.key) && done(b.deed) >= b.deed.n) { meta.batches!.push(b.key); sim.shut = new Set(shutParts(meta.batches!)); if (sim.run) for (const m of inBatch(b.key)) if (!sim.run.open.includes(m)) sim.run.open.push(m); moments.push({ batch: b }); freshB.push(b); }
  for (const s of STARTS) if (s.locked && !meta.starts!.includes(s.id) && done(DEEDS[s.id]) >= DEEDS[s.id].n) { meta.starts!.push(s.id); au.sfx.log(); const b = BEAST[s.beast]; preload(['a_' + b.id]).then(() => toast(`<canvas width="200" height="120"></canvas><div><small class="how">${DEEDS[s.id].text}: done</small><b><i>${s.name}</i></b><p>A new animal to begin as.</p></div>`, 'gold', (el) => portrait(el.querySelector('canvas')!.getContext('2d')!, b, 200, 120))); }
  keepMeta();
}
let freshB: Batch[] = [];
/** Round 141: every unlock count, and the animals open, as this line began: the end card says how far this one line moved each (a new player's first death is mostly progress). */
let deedsAt: Partial<Record<DeedKey, number>> = {}, startsAt: string[] = [];
/** Round 141: the end card's "Opened by this line" animals and "Closest to opening" (the three shut animals nearest done, each with what this line added). */
function nearlyOpen() {
  const anim = (s: (typeof STARTS)[number], h: string) => `<div class="mline near"><canvas class="nearpic" width="150" height="72" data-beast="${s.beast}"></canvas><div>${h ? `<small>${h}</small><br>` : ''}<b><i>${s.name}</i></b>`;
  const opened = STARTS.filter((s) => s.locked && meta.starts!.includes(s.id) && !startsAt.includes(s.id)).map((s) => `${anim(s, 'Opened by this line: a new animal to begin as')}<p>${DEEDS[s.id].text}: done.</p></div></div>`);
  const near = STARTS.filter((s) => shut(s.id)).map((s) => { const d = DEEDS[s.id], now = done(d), was = Math.min(d.n, Math.floor(deedsAt[d.k as DeedKey] ?? 0)); return { s, d, now, add: Math.max(0, now - was), f: now / d.n }; })
    .sort((a, b) => b.f - a.f || b.add - a.add).slice(0, 3).filter((x) => x.now > 0);
  const rows = near.map(({ s, d, now, add }) => `${anim(s, '')}<p>${d.text}: <b class="cnt">${now} of ${d.n}</b>${add ? `<em class="add"> +${add} from this line</em>` : ''}</p>${meter(d)}</div></div>`);
  return opened.join('') + (rows.length ? `<h3 class="nearh">Closest to opening<span>${STARTS.filter((s) => shut(s.id)).length} animals still shut</span></h3>` + rows.join('') : '');
}
/** A game played by a person: their hands on the weapons, and only what they have opened in the water. */
const mine = () => { sim.hands = true; sim.shut = new Set(shutParts(meta.batches!)); moments = []; moment = null; $('moment').hidden = true; asked = false; };

type Mode = /* round 165 */ 'hub' | 'records' | /* round 161 */ 'camp' | 'bridge' | 'event' | 'mapview' | 'bodyview' | 'shed' | 'shop' | 'cellstart' | 'age' | 'deep' | 'ask' | 'draft' | 'grave' | 'lines' | 'film' | 'fork' | 'title' | 'start' | 'play' | 'edit' | 'pause' | 'log' | 'set' | 'end' | 'card';
/** The bot that plays inside armsrace.step(n, true), for the walk's played lineage (round 37). */
let stepBot: Bot | null = null;
/** Round 149: the careful bot steering the player's own animal in real time (armsrace.pilot), for a tool's whole played run; every screen still comes up for the tool to click, but at a mate it designs the body itself. */
let pilot: Bot | null = null, pilotAsk = 0;
let trophyNow = false; /* round 54 */
let mode: Mode = 'title', sim = demo(), bot: Bot | null = new Bot(), before: Mode = 'title', acc = 0, last = 0, saveT = 0, hinted = new Set<string>(), binding: Action | null = null, speed = 1, /** A dodge slows the water for an instant. */ slowT = 0;
const mouse = { x: 0, y: 0, l: false, r: false, used: false }, down = new Set<string>(); let dashQ = false, shockQ = false, leftQ = false;
/** Dec 23 2026 (review: "Show shut animals as their real art, desaturated and dimmed with a lock or a rim light, so I can see what I'm working toward"):
 *  a shut animal is drawn as itself, faded to grey-blue and dimmed, over a soft pale rim of its own outline, with a small gold lock in the corner.
 *  It was a pure black or grey hatched cut-out, which read as missing art (a smooth worm like Wronascolex became a blob). */
function shutBeast(x: CanvasRenderingContext2D, id: string, cx: number, cy: number, len: number, t: number, lock: number) {
  x.save(); x.filter = 'brightness(0) invert(.85) blur(' + Math.max(1.5, len / 90).toFixed(1) + 'px) opacity(.55)'; drawBeast(x, id, cx, cy, len * 1.02, t);
  x.filter = 'grayscale(.85) brightness(.62) contrast(1.1)'; drawBeast(x, id, cx, cy, len, t); x.filter = 'none';
  lockGlyph(x, lock); x.restore();
}
/** The small gold padlock in a shut tile's top-right corner (s: its size). */
function lockGlyph(x: CanvasRenderingContext2D, s: number) {
  x.save(); const w = x.canvas.width, X = w - s * 0.95, Y = s * 0.35; x.globalAlpha = 0.92; x.lineWidth = Math.max(1.5, s * 0.11); x.strokeStyle = '#e9c77a'; x.fillStyle = 'rgba(20, 30, 36, .85)';
  x.beginPath(); x.arc(X + s * 0.32, Y + s * 0.36, s * 0.2, Math.PI, 0); x.stroke(); x.beginPath(); x.roundRect(X, Y + s * 0.34, s * 0.64, s * 0.5, s * 0.08); x.fill(); x.stroke();
  x.fillStyle = '#e9c77a'; x.beginPath(); x.arc(X + s * 0.32, Y + s * 0.56, s * 0.06, 0, Math.PI * 2); x.fill(); x.restore();
}
function demo() {
  const s = new Sim(newGenome('radio'), 'easy'); s.tier = 5; s.sites[5] = 0; /* Dec 23 2026: always the Burgess cliff and its waterfall behind the title (it was one of six at random, some dark and muddy) */ s.growth = 10; const g = oval(newGenome('radio'), 5); g.parts = []; g.girth = [0.8, 1, 1.15, 1.2, 1.05];
  for (const [k, size, at, side] of [['grasp', 2, 1, 0], ['tail', 2, 0, 0], ['eye', 2, 0.87, -1], ['eye', 1, 0.72, -1], ['spine', 1, 0.55, -1], ['spine', 1, 0.45, -1], ['spine', 2, 0.32, -1], ['spine', 1, 0.2, -1], ['feeler', 1, 0.95, -1], ['flaps', 2, 0.55, 1], ['flaps', 1, 0.3, 1], ['gill', 1, 0.75, 1]] as [PartKey, number, number, -1 | 0 | 1][]) addPart(g, 5, k, size, at, side);
  s.parts = new Set(PARTS.map((p) => p.key)); s.me = s.body(g, 0, 200, 110); s.npcs = []; s.populate(true); s.populateFood(true); return s;
}

/** Round 153: how near a test tool's camera is in the water (armsrace.strange's zoom; 0: as the game has it). */
let testZoom = 0;
function show(m: Mode) {
  /* round 47: the children's Cambrian has no title: back is the creature picker */ if (KIDS_SEA && m === 'title' && document.body.classList.contains('ready')) { counted = false; diff = 'easy'; cards(); m = 'start'; }
  /* Round 70 ("not food for you", "riding it 3 of 5" showed through the shore's end screen): the sea stops behind a screen, so its floating words froze there; they go when an end screen comes up */ if (m !== 'play') scene.fx = scene.fx.filter((f) => f.kind !== 'text') /* round 70, the critic: any screen or card over the sea (the sea choice, a card, an end): "old text from the sea shows through every overlay" */; /* Round 38: the end of a life closes the body editor; it stayed open under the end screen (seen in a played life). */ if ((m === 'end' || m === 'grave' || m === 'title' || m === 'start') && editor.open) editor.close();
  /* Round 66: a banner ends when you leave the sea: hidden under a film its animation started again when the sea came back, so "You have
     outgrown The Quiet Garden" was shown a second time in the next sea (the critic, crossing frame 048) */ if (m !== 'play') $('banner').classList.remove('go');
  mode = m; if (m !== 'deep') $('deep-ui').hidden = true; else { /* round 169 (one whole run read as a film: the first sea's line, "The Quiet Garden ...", was said over the start of the cell, then again when the Cambrian began): begin() owes it before the cell opens; the Cambrian's start owes it again */ seaOwed = ''; if (/^sea_/.test(au.narr.playing)) au.hushVoice(); } /* A trip to the deep past owed by a death never carries into another game: it is owed again at the next death. */ if (m === 'grave' || m === 'title' || m === 'start') { deepOwed = false; if (m !== 'grave') campTrip = false; } if (m === 'start') $('s-deep').hidden = !meta.deep; const demoing = m === 'title' || m === 'start'; scene.mag = demoing ? 1.9 : testZoom || 1.3; scene.shift = demoing ? 150 : 0; for (const [id, on] of [['film', m === 'film'], ['title', m === 'title'], ['start', m === 'start'], ['cellstart', m === 'cellstart'], ['shop', m === 'shop'], ['hud', m === 'play' || m === 'pause' || m === 'card'], ['card', m === 'card'], ['pause', m === 'pause'], ['log', m === 'log'], ['set', m === 'set'], ['fork', m === 'fork'], ['event', m === 'event'], ['mapview', m === 'mapview'], ['bodyview', m === 'bodyview'], ['end', m === 'end'], ['draft', m === 'draft'], ['shed', m === 'shed'], ['grave', m === 'grave'], ['lines', m === 'lines'], ['ask', m === 'ask'], ['age', m === 'age'], ['camp', m === 'camp'], ['bridge', m === 'bridge'], ['hub', m === 'hub'], ['records', m === 'records']] as const) $(id).hidden = !on; $('hud').style.visibility = m === 'pause' || m === 'card' ? 'hidden' : '';
  document.body.classList.toggle('playing', m === 'play'); if (m === 'title') { const r = read(RUN), s = read(SAVE), at = (s: Save) => (SITES[s.tier][s.sites?.[s.tier] ?? 0] ?? TIERS[s.tier]).title; $('t-go').hidden = !r; $('t-go2').hidden = !s; if (r) $('t-go').textContent = `Continue: ${at(r)}, ${r.run!.eggs} ${r.run!.eggs === 1 ? 'egg' : 'eggs'} left`; if (s) $('t-go2').textContent = `Continue endless: ${at(s)}, generation ${s.gen}`; /* polish r56p: one primary button on the title: Continue when there is a run to go on with, else Campaign */ $('t-camp').classList.toggle('main', !r && !s); $('t-go').classList.toggle('main', !!r); $('t-go2').classList.toggle('main', !r && !!s); }
  if (m === 'pause') { have($('p-muts'), true); runLine(); }
  /* round 143: the title's demo sea is never seeded */ if (m === 'title') unseed();
  /* round 58: a road picked up from a cell stage never carries into a game begun from the title */ if (m === 'title') { cellRoad = null; cellFinish = null; campNow = null; document.body.classList.remove('roadpick'); }
}
const read = (slot: string): Save | null => { try { const s = JSON.parse(localStorage.getItem(slot) ?? 'null'); return s?.v === 1 || s?.v === 2 ? s : null; } catch { return null; } };
const write = () => { if (!bot) { if (!sim.run) localStorage.setItem(SAVE, JSON.stringify(sim.save())); else if (!sim.run.over) localStorage.setItem(RUN, JSON.stringify(sim.save())); localStorage.setItem(BOOK, JSON.stringify(book)); } };
noted(read(SAVE)?.log ?? {}); noted(read(RUN)?.log ?? {});

// ── Films ────────────────────────────────────────────────────────────────────
let after: (() => void) | null = null;
/** Plays a film over everything and then goes on. Any key, click or button skips it; a film that cannot play is simply passed over. */
function film(name: string, then: () => void) {
  const v = $<HTMLVideoElement>('film-v'); after = then; show('film'); au.hush(true); v.src = `film/${name}.webm`; v.muted = au.muted(); v.volume = clamp(au.vol.fx * 1.3 * (au.talking() ? 0.4 : 1), 0, 1); v.onended = v.onerror = endFilm;
  // A browser will not play sound before the first click; better silent than not at all.
  v.play().catch(() => { if (after !== then) return; v.muted = true; v.play().catch(endFilm); });
}
function endFilm() { const go = after; if (!go) return; after = null; const v = $<HTMLVideoElement>('film-v'); v.onended = v.onerror = null; v.pause(); v.removeAttribute('src'); v.load(); au.hush(false); dashQ = shockQ = false; down.clear(); last = performance.now(); go(); }
$('film').onpointerdown = (e) => { e.preventDefault(); endFilm(); };

// ── Title and start ──────────────────────────────────────────────────────────
let plan = 'arrow', diff: Difficulty = 'normal', counted = true, step = meta.level;
const goOn = (slot: string) => { const s = read(slot); if (s) { au.start(); sim = Sim.load(s); sim.populateFood(true); bot = null; queue = []; mine(); preload([...tierArt(sim.tier), ...beastArt(began(sim.me.g).beast)]); scene.tier = -1; scene.snap(sim); hint('resume', ''); show('play'); } };
$('t-go').onclick = () => goOn(RUN); $('t-go2').onclick = () => goOn(SAVE); $('t-lines').onclick = () => openLines('title'); $('s-lines').onclick = () => openLines('start');
const into = async (only: 0 | 1 | null) => { au.start(); au.sfx.ui(); deepOnly = only === 1 && campNow ? null /* round 161: a campaign's cell run goes on into the Cambrian */ : only;
  /* Round 47 (Collins: "Titan left 0.6 seconds after the cell appeared, after waiting 8.5 seconds for it"): the children's page is only the
   * cell stage. It waited for the first Cambrian sea's pictures and set up a Cambrian game behind the cell, none of which it shows: about
   * 3 s more on a tablet after the 17.6 MB of the title's pictures (also gone, below). Straight in, a short move out, no words. */
  if (KIDS_CELL && only === 1) { deep = null; deepCard = false; dview ??= new DeepView(scene.cv, scene.cv.getContext('2d')!); au.setDanger(0); deep = new Deep(1); deep.only = 1; show('deep'); last = performance.now(); cellOpen(deep, 2.2, ''); return; }
  await preload([...tierArt(0), 'bg_nest', ...beastArt(START[plan].beast)]); /* Round 38 (Collins: "it should not go right into this from the campaign ... you started playing with the more spore like system then it
     zaps you to the past"): the campaign opens in the Cambrian and goes to the past at 50 DNA; "First life" still goes straight there. */
  /* Collins: "not replay that part of future campaigns, its more for first time players to be like mores coming". */
  if (only === null && !meta.tasted) { begin(); campTrip = true; return; } begin(); if (only !== 1) { toDeep('start'); return; }
  deep = null; deepCard = false; dview ??= new DeepView(scene.cv, scene.cv.getContext('2d')!); au.setDanger(0); deep = new Deep(1); deep.only = 1; cellSetup(deep); campCell(deep); if (!campNow) { const m = cm(); m.begun = Math.max(m.begun ?? 0, m.runs) + 1; keepMeta(); } /* round 167: a run begun is counted */ show('deep'); last = performance.now(); /* round 144: the start screen chose the cell, the water and the aim (the old picker, cellOpen, opened a second time after it) */ dview!.intro = 4; dview!.tell('A true cell: a nucleus, its ribosomes, and little else. Everything more, it must swallow, or build.', 6); { const aim = deep.aim; if (aim) setTimeout(() => dview?.tell(`${ROADS[aim].name}: ${AIMS[aim].need}`, 6), 6500); } };
/** Dec 23 2026 (Collins: "each time they get one, the game teaches what it is and does in a nature-documentary style"): the narrator's
 *  line for each organelle the cell gets for the first time, said over its wildlife-film moment (DeepView 'org'): what it is, then what it
 *  does for you. (The first mitochondrion and chloroplast are swallowed, and have their own moment, 'sym'.) */
const ORG_FILM: Record<Org, string> = {
  nucleus: 'At the heart of the cell lies the nucleus: a store of genes, the plans for everything the cell will ever make. More genes kept ready means room for more parts.',
  cv: 'A contractile vacuole: a star of fine canals that gathers the water seeping into the cell and squirts it out, again and again. A cell holed by a sucker or a drill now floods more slowly, and loses less.',
  ribo: 'Ribosomes: tens of thousands of tiny machines, reading the genes and building proteins. With more of them, the cell slowly mends its own wounds.',
  er: 'Around the nucleus, folds of membrane spread out: the endoplasmic reticulum. It makes new membrane, and breaks down poisons. From now on, stings and venom hurt this cell less.',
  golgi: 'Beside it, a stack of flattened sacs appears: the Golgi body. It packs what the cell makes and ships it where it is needed. New membrane reaches the skin, and the cell can take one more blow.',
  lyso: 'The Golgi buds off tiny bags of acid: lysosomes. Each one empties into a meal, and food now breaks down far faster.',
  perox: 'Small round bodies, each with a crystal at its heart: peroxisomes. They burn fat. Every fatty meal will now go further.',
  centri: 'Beside the nucleus, two tiny barrels of tubes, set at right angles: the centrioles. Every whip and every cilium grows from one, and the cell turns more nimbly.',
  mito: 'A purple bacterium, swallowed but never digested, lives on inside the cell: its first mitochondrion. It burns food with oxygen, and from now on the cell swims faster.',
  chloro: 'Against the odds, the bacterium lives on inside the cell: the first chloroplast. From now on, light is food.',
};
/** The organelles the cell has now (to see, when a division screen closes, which ones are new). */
const orgsHad = (d: Deep) => new Set(ORGS.map((o) => o.key).filter((o) => d.olv(o) > 0));
/** Each organelle the cell did not have when the division screen opened: its moment, one after another, once the screen has closed. */
/** Each organelle the cell did not have when the division screen opened gets its film: the first as the screen closes, each next one six
 *  seconds after the one before has ended (the narrator has said its line by then, and the player has swum a little), never over a card. */
let orgFilmQ: Org[] = [];
function newOrgFilms(d: Deep, had: Set<Org>) { if (deepAuto || !dview) return; for (const o of ORGS.map((x) => x.key)) if (o !== 'mito' && o !== 'chloro' && !had.has(o) && d.olv(o) > 0 && !orgFilmQ.includes(o)) orgFilmQ.push(o); if (!orgFilmQ.length) return; /* after the split has played out, not over it */ const go = () => { if (deep !== d) { orgFilmQ = []; return; } if (dview!.split > 0 || dview!.beat || deepCard || document.getElementById('kask')) { setTimeout(go, 400); return; } nextOrgFilm(d); }; go(); }
function nextOrgFilm(d: Deep) { const o = orgFilmQ.shift(); if (!o || !dview || deep !== d) { orgFilmQ = []; return; }
  dview.beatGo('org', { o, go: () => { au.sfx.sym(); dview!.tell(ORG_FILM[o], 7, { k: 'orgfilm' + o, must: true, now: true }); }, end: () => { if (!orgFilmQ.length) return; const later = () => { if (deep !== d) { orgFilmQ = []; return; } if (deepCard || dview?.beat || document.getElementById('kask')) { setTimeout(later, 1500); return; } nextOrgFilm(d); }; setTimeout(later, 6000); } }); }
/** Round 56: the cell stage on its own is a run. Its record, kept for good. */
const cm = () => (meta.cell ??= newCellMeta());
/** A deed done in the cell stage: counted (in any cell play), and a cell it opens is said at once. */
let driveCare = 1, wildForce: WildKey[] | null = null; /* round 139: test hooks (armsrace.drive, armsrace.wildOnly) */
/** Round 139: what burst the cell, said on the card (the game keeps each burst's time and cause). */
const BURST_BY: Partial<Record<string, string>> = { didi: 'a Didinium', amoeba: 'an amoeba', lacry: 'a swan cell', helio: 'a sun cell', coleps: 'a pack of Coleps', stentor: 'the giant Stentor', rival: 'a rival cell', cheat: 'a cheat cell' };
const burstBy = (d: Deep) => { const b = d.bursts[d.bursts.length - 1], who = b && BURST_BY[b.by]; return who ? `Burst by ${who} at ${Math.floor(b.t / 60)}:${String(b.t % 60).padStart(2, '0')}. ` : ''; };
const wildSet = new WeakSet<Deep>(), wildTold = new Set<string>(); /** round 138: true after the first time (a wild organelle explains itself once a session) */ const d1 = (k: string) => { const was = wildTold.has(k); wildTold.add(k); return was; };
/** Round 138: the first division offers three wild organelles; one is taken for the run. Each is its painting, its name and what it does. */
function wildScreen(d: Deep) { const offer = d.wild.offer!; let sel: WildKey | null = null;
  deepShow(`<h2>Something new inside you</h2><p class="lead">The copy of your genes carries a change. Keep one: it stays for this whole run.</p><div class="wilds">${offer.map((k) => { const w = WILD[k]; return `<button class="wild" data-w="${k}" style="--wc:${w.color}"><img src="art/w_${k}.webp" alt=""><b>${w.name}</b><span>${w.does}</span><em class="carry">Into the Cambrian it becomes <b>${PART[WILD_TO[k] as PartKey].name.toLowerCase()}</b> on your first animal: ${PART[WILD_TO[k] as PartKey].does}</em><small>${w.science}</small></button>`; }).join('')}</div><nav><button id="dw-go" class="main" disabled>Keep it</button></nav>`, (el) => {
    el.classList.add('wildpick'); const keep = el.querySelector<HTMLButtonElement>('#dw-go')!;
    el.querySelectorAll<HTMLButtonElement>('.wild').forEach((b) => { b.onclick = () => { sel = b.dataset.w as WildKey; au.sfx.ui(); el.querySelectorAll('.wild').forEach((x) => x.classList.toggle('on', x === b)); keep.disabled = false; keep.textContent = `Keep ${WILD[sel].name.toLowerCase()}`; readAloud(`${WILD[sel].name}. ${WILD[sel].does}`); }; b.ondblclick = () => keep.click(); });
    keep.onclick = () => { if (!sel) return; au.sfx.grow(); wildChoose(d, sel); deepHide(); }; }); }
/** Round 147 (the stand-in: "a choice at every division: ... offer two or three parts with real trade-offs ... so builds differ from run to
 *  run"): the copy of your genes changes as you divide; take one of three. Two are often rivals (a whip or cilia), so taking one shuts the other. */
function draftScreen(d: Deep) { const offer = d.draft!; let sel: DeepPart | null = null; const lvOf = (k: DeepPart) => (d.ulv[k] ?? 0) + 1;
  const card = (k: DeepPart) => { const lv = lvOf(k), rv = rivals(k), hasR = rv.filter((q) => d.ulv[q] || d.has.has(q)), price = hasR.length ? `Takes the place of ${hasR.map((q) => cellPart(q, d.ulv[q] ?? 1).toLowerCase()).join(' or ')}.` : rv.length ? `Not with ${rv.map((q) => cellPart(q).toLowerCase()).join(' or ')}.` : ''; /* round 148: the part's own painting, big, and two lines: what it gives, what it costs */ const cd = CARD[k], gain = lv > 1 ? partDoes(k, lv) : cd?.gain ?? partDoes(k, lv), cost = lv > 1 ? UP_COST : cd?.cost ?? price;
    return `<button class="wild draftc" data-k="${k}" style="--wc:${lv > 1 ? '#ffd27a' : '#8fe0d8'}"><div class="pcart"><img src="art/pc_${k}.webp" alt="" onerror="this.remove()"><canvas width="230" height="230"></canvas>${lv > 1 ? `<i class="lvl">Level ${lv}</i>` : ''}</div><b>${cellPart(k, lv)}</b><span class="gain">+ ${gain}</span><span class="cost">− ${cost}</span></button>`; };
  deepShow(`<h2>The copy changed</h2><p class="lead">Each division copies your genes, and the copy is never quite the same. Take one of these into this line: you fit it on the next screen.</p><div class="wilds">${offer.map(card).join('')}</div><nav><button id="dw-go" class="main" disabled>Take it</button></nav>`, (el) => { bodyBtn(el); /* round 154 */
    el.classList.add('wildpick'); const keep = el.querySelector<HTMLButtonElement>('#dw-go')!;
    el.querySelectorAll<HTMLButtonElement>('.draftc').forEach((b) => { const k = b.dataset.k as DeepPart, cv = b.querySelector('canvas')!, x = cv.getContext('2d')!, v = new DeepView(cv, x); try { v.spots = []; v.mini(d, new Set([k]), { [k]: lvOf(k) }, 115, 115, 70, 1); } catch { /* the words carry it */ } /* round 148: the drawn cell only shows where a painting is missing */ const im = b.querySelector('img'); if (im) cv.style.display = 'none'; im?.addEventListener('error', () => { cv.style.display = ''; });
      b.onclick = () => { sel = k; au.sfx.ui(); el.querySelectorAll('.draftc').forEach((q) => q.classList.toggle('on', q === b)); keep.disabled = false; keep.textContent = `Take ${cellPart(k, lvOf(k)).toLowerCase()}`; readAloud(`${cellPart(k, lvOf(k))}. ${partDoes(k, lvOf(k))}`); }; b.ondblclick = () => keep.click(); });
    keep.onclick = () => { if (!sel) return; au.sfx.grow(); d.draftPick(sel); deepHide(); }; }); }
function cellDeed(k: CellDeedKey) { const got = countDeed(cm(), k), wilds = openWilds(cm()); keepMeta(); for (const w of wilds) setTimeout(() => { au.sfx.grow(); dview?.tell(`Open for your next runs: ${w.name.toLowerCase()}!`, 4); }, 2600); for (const s of got) setTimeout(() => { au.sfx.grow(); dview?.tell(`New cell to start as: the ${s.name}!`, 4); }, 1800); }
/** The picker before a cell run: which cell to start as (shut ones show their deed and how far along it is) and how deep the water is. A first-ever run goes straight in. */
function cellOpen(d: Deep, intro: number, line: string) {
  const m = cm(), go = (s: StrainKey, w: number, aim: RoadKey | null = null) => { m.last = s; m.level = w; m.aim = aim; keepMeta(); startRun(d, s, w, aim); deepHide(); dview!.intro = intro; if (line) dview!.tell(line, 6); if (aim) setTimeout(() => dview?.tell(`${ROADS[aim].name}: ${AIMS[aim].need}`, 6), line ? 6500 : 1500); };
  if (m.runs === 0 && m.open.length === 1 && m.top === 0) { go('plain', 0); return; }
  let sel: StrainKey = m.last && isOpen(m, m.last) ? m.last : 'plain', w = Math.min(m.level ?? m.top, m.top), aim: RoadKey | null = m.aim ?? null;
  /* round 138: a road to aim for, each one its Cambrian animals in a picture and one short line of what it asks; tap again to aim for none */
  const aimTile = (k: RoadKey) => { const R = ROADS[k], only = (q: { key: string }) => !(Object.keys(ROADS) as RoadKey[]).some((o) => o !== k && ROADS[o].plans.includes(q.key)) /* its own animal: the mollusc is on two roads, so both tiles showed it */, st = STARTS.find((q) => !q.locked && R.plans.includes(q.key) && only(q)) ?? STARTS.find((q) => !q.locked && R.plans.includes(q.key)), n = m.roads?.[k] ?? 0; return `<button class="aim" data-a="${k}"><div class="roadpics"><canvas data-beast="${st?.beast ?? ''}" width="180" height="100"></canvas></div><b>${R.name}</b><span>${AIMS[k].need}</span>${n ? `<small>Reached ${n} time${n > 1 ? 's' : ''}</small>` : ''}</button>`; };
  const tile = (s: (typeof STRAINS)[number]) => { const open = isOpen(m, s.key), n = progress(m, s);
    return `<button class="strain${open ? '' : ' shut'}" data-s="${s.key}"><canvas class="cpic" width="220" height="220"></canvas><b>${s.name}</b>${open ? '' : `<span class="deed">${s.deed!.text}</span><span class="cbar"><i style="width:${n / s.deed!.n * 100}%"></i></span><small>${n} of ${s.deed!.n}</small>`}</button>`; };
  /* Dec 23 2026 (Collins, of "The cell: a run of its own" and its paragraph of rules, over grey dots: "this is not how you start a documentary ...
   * where are the images ... the choices you have should be intuative dont say it"): it opens as a film does, the time and the place, read by the
   * narrator; each cell is its own living picture (its gift is what you see on it: cilia, a shell, darts, a gold crown); the gift of the one you
   * pick is one short line under them; no rules are explained. */
  deepShow(`<div class="docopen"><p class="when">1,800 million years ago.</p><p class="where">Shallow water, over the microbial mats.</p></div><div class="strains">${STRAINS.map(tile).join('')}</div>${m.runs > 0 ? `<div class="aims"><p>Aim for</p>${(Object.keys(ROADS) as RoadKey[]).map(aimTile).join('')}</div>` : ''}<div class="water"><button id="cw-less" aria-label="Shallower">−</button><div><span id="cw-pips"></span><b id="cw-name"></b><span id="cw-rule"></span><small id="cw-best"></small></div><button id="cw-more" aria-label="Deeper">+</button></div><nav><button id="cr-go" class="main">Start</button>${KIDS_CELL ? '' : '<button id="dg-home">Back to the title</button>'}</nav>`, (el) => {
    el.classList.add('cellpick'); cellPics(el, d); roadPics(el, 'hunt'); const show2 = () => { el.querySelectorAll<HTMLElement>('.aim').forEach((b) => b.classList.toggle('on', b.dataset.a === aim)); el.querySelectorAll<HTMLElement>('.strain').forEach((b) => b.classList.toggle('on', b.dataset.s === sel)); { const s = STRAIN[sel], g = el.querySelector<HTMLElement>('.strain.on .gift'); el.querySelectorAll('.strain .gift').forEach((x) => x.remove()); const b = el.querySelector<HTMLElement>('.strain.on'); if (b && s.key !== 'plain') b.insertAdjacentHTML('beforeend', `<span class="gift">${s.gift}${s.cost ? ` <small>${s.cost}</small>` : ''}</span>`); void g; } $('cw-name').textContent = WATERS[w].name; $('cw-rule').textContent = w ? WATERS[w].rule + (w > 1 ? ' And everything above it.' : '') : WATERS[w].rule; const b = m.best[w]; $('cw-best').textContent = b ? 'Your best here: ' + mmss(b) : ''; el.querySelector('.water')!.setAttribute('style', `--deep:${w / (WATERS.length - 1)}`); $('cw-pips').innerHTML = WATERS.map((_, i) => `<i class="${i <= w ? 'on' : i <= m.top ? '' : 'shut'}"></i>`).join(''); $<HTMLButtonElement>('cw-less').disabled = !w; $<HTMLButtonElement>('cw-more').disabled = w >= m.top; };
    el.querySelectorAll<HTMLButtonElement>('.strain').forEach((b) => { b.onclick = () => { const s = STRAIN[b.dataset.s as StrainKey]; au.sfx.ui(); if (isOpen(m, s.key)) { sel = s.key; show2(); readAloud(`${s.name}. ${s.gift} ${s.cost}`); } else readAloud(`${s.name}. Not open yet. ${s.deed!.text}. So far ${progress(m, s)} of ${s.deed!.n}.`); }; });
    $('cw-less').onclick = () => { w = Math.max(0, w - 1); au.sfx.ui(); show2(); readAloud(WATERS[w].name + '. ' + WATERS[w].rule); }; $('cw-more').onclick = () => { w = Math.min(m.top, w + 1); au.sfx.ui(); show2(); readAloud(WATERS[w].name + '. ' + WATERS[w].rule); };
    el.querySelector<HTMLButtonElement>('#dg-home')?.addEventListener('click', () => { deep = null; deepHide(); show('title'); });
    el.querySelectorAll<HTMLButtonElement>('.aim').forEach((b) => { b.onclick = () => { const k = b.dataset.a as RoadKey; au.sfx.ui(); aim = aim === k ? null : k; show2(); if (aim) readAloud(`${ROADS[aim].name}. ${AIMS[aim].need}`); }; });
    $('cr-go').onclick = () => { au.sfx.ui(); go(sel, w, aim); }; show2(); });
}
/** What each cell carries, drawn on it: its gift is what you see. */
const STRAIN_PARTS: Record<StrainKey, { add: DeepPart[]; cells?: number }> = { plain: { add: [] }, crowned: { add: [] }, armoured: { add: ['shell'] }, swift: { add: ['cilia'] }, sunproof: { add: ['pili'] }, hunter: { add: ['darts'] }, quick: { add: [], cells: 2 }, whip: { add: ['whip'] }, amoeboid: { add: ['pseudo'] } };
/** The cell picker's living pictures: each tile's cell, drawn by the game's own cell painter, swimming in place; a shut one greyed, with the lock. Runs while the picker shows. */
function cellPics(el: HTMLElement, d: Deep) {
  const tiles = [...el.querySelectorAll<HTMLButtonElement>('.strain')].map((b) => { const k = b.querySelector('canvas')!, x = k.getContext('2d')!, key = b.dataset.s as StrainKey, P = STRAIN_PARTS[key]; return { b, k, x, key, v: new DeepView(k, x), has: new Set<DeepPart>([...d.has, ...P.add]), lvs: Object.fromEntries(P.add.map((p) => [p, 1])) as Partial<Record<DeepPart, number>>, cells: P.cells ?? 1, col: STRAIN[key].color }; });
  const t0 = performance.now(), frame = () => { if (!el.isConnected || el.hidden || !el.classList.contains('cellpick')) return; const t = (performance.now() - t0) / 1000;
    for (const p of tiles) { const { x, k } = p, C = k.width / 2, shut = p.b.classList.contains('shut'), on = p.b.classList.contains('on'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, k.width, k.height);
      const g = x.createRadialGradient(C, C, 10, C, C, C); g.addColorStop(0, shut ? 'rgba(120,140,140,.16)' : p.col + (on ? '55' : '30')); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, k.width, k.height);
      x.save(); if (shut) x.filter = 'grayscale(.9) brightness(.55) contrast(1.1)'; const bob = Math.sin(t * 1.3 + C) * 3, s = 1 + (on ? 0.04 * Math.sin(t * 2.2) : 0); x.translate(C, C + bob); x.scale(s, s); x.rotate(Math.sin(t * 0.5 + p.cells) * 0.25); x.translate(-C, -C);
      try { p.v.spots = []; p.v.mini(d, p.has, p.lvs, C, C, p.cells > 1 ? 52 : 66, p.cells); } catch { x.fillStyle = p.col; x.beginPath(); x.arc(C, C, 60, 0, Math.PI * 2); x.fill(); }
      x.restore(); x.filter = 'none';
      if (p.key === 'sunproof') { /* a thin sun-gold sheen: the rays slide off it */ x.save(); x.globalAlpha = shut ? 0.25 : 0.7; x.strokeStyle = '#ffb86b'; x.lineWidth = 3; x.shadowColor = '#ffb86b'; x.shadowBlur = 12; x.beginPath(); x.arc(C, C + bob, 76, 0, Math.PI * 2); x.stroke(); x.restore(); }
      if (p.key === 'crowned') { x.save(); x.translate(C, C - 78 + bob); x.fillStyle = shut ? '#6d6a5e' : '#ffd36e'; x.strokeStyle = shut ? '#8f8b7c' : '#fff1c2'; x.lineWidth = 2; x.shadowColor = shut ? 'transparent' : '#ffd36e'; x.shadowBlur = 14; x.beginPath(); x.moveTo(-30, 12); x.lineTo(-30, -6); x.lineTo(-15, 4); x.lineTo(0, -14); x.lineTo(15, 4); x.lineTo(30, -6); x.lineTo(30, 12); x.closePath(); x.fill(); x.stroke(); x.restore(); }
      if (shut) lockGlyph(x, k.height * 0.2); }
    requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
}
/** The run counted into the record, as a block for the end card. */
/** Round 59: the end card brags about THIS run, two or three facts from its log (Deep.savedCells, lostCells, symAt, nears, cells), big and short.
 *  On the tablet the words are hidden (still read aloud): each fact is its picture, and dots for its number. */
type BragK = 'saved' | 'lost' | 'chloro' | 'near' | 'fused';
function brag(d: Deep): string {
  const f: [BragK, number, string][] = [];
  if (d.savedCells > 0) f.push(['saved', d.savedCells, d.savedCells > 1 ? `Bites tore ${d.savedCells} cells from the colony, and every one was brought back.` : 'A bite tore a cell away, and she was brought back.']);
  else if (d.lostCells > 0) f.push(['lost', d.lostCells, d.lostCells > 1 ? `Bites cost the colony ${d.lostCells} cells.` : 'A bite cost the colony one cell.']);
  if (d.symAt >= 0) f.push(['chloro', 1, `The first chloroplast settled in at ${mmss(d.symAt)}.`]);
  if (d.nears > 0) f.push(['near', d.nears, d.nears > 1 ? `Escaped the hunters by a hair ${d.nears} times.` : 'Escaped the hunters by a hair, once.']);
  f.push(['fused', d.cells, `The line fused at ${d.cells} cells.`]);
  return `<style>#deep-ui .brag{display:flex;gap:14px;justify-content:center;margin:14px 0 6px}#deep-ui .brag div{display:flex;flex-direction:column;align-items:center;gap:6px;max-width:220px;padding:10px 12px;border-radius:14px;background:rgba(255,230,170,.08);border:1px solid rgba(255,220,150,.35)}#deep-ui .brag canvas{width:84px;height:84px}#deep-ui .brag p{margin:0;font-size:19px;line-height:1.25;font-weight:600;color:#ffeccc;text-align:center}.kids #deep-ui .brag p{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}.kids #deep-ui .brag canvas{width:120px;height:120px}</style><div class="brag">${f.slice(0, 3).map(([k, n, s]) => `<div><canvas width="168" height="168" data-brag="${k}" data-n="${n}"></canvas><p>${s}</p></div>`).join('')}</div>`;
}
/** The brag's pictures: what happened, and a dot for each time. */
function bragPics(el: HTMLElement) {
  el.querySelectorAll<HTMLCanvasElement>('canvas[data-brag]').forEach((k) => { const c = k.getContext('2d')!, k0 = k.dataset.brag as BragK, n = Math.min(6, +(k.dataset.n ?? 1)), S = 168, cell = (x: number, y: number, r: number, a = 1, hue = 175) => { c.globalAlpha = a; c.fillStyle = `hsla(${hue},60%,62%,.55)`; c.strokeStyle = `hsl(${hue},70%,82%)`; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = 'rgba(150,110,230,.95)'; c.beginPath(); c.arc(x, y, r * 0.36, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; };
    c.clearRect(0, 0, S, S);
    if (k0 === 'saved') { cell(64, 70, 30); cell(116, 70, 24); c.strokeStyle = '#ffd36b'; c.lineWidth = 5; c.beginPath(); c.arc(90, 70, 50, -2.6, -0.5); c.stroke(); c.fillStyle = '#ffd36b'; c.beginPath(); c.moveTo(136, 44); c.lineTo(146, 62); c.lineTo(126, 60); c.fill(); }
    else if (k0 === 'lost') { cell(60, 72, 30); cell(128, 54, 20, 0.35); c.setLineDash([6, 6]); c.strokeStyle = 'rgba(255,140,120,.8)'; c.lineWidth = 3; c.beginPath(); c.moveTo(88, 66); c.lineTo(110, 59); c.stroke(); c.setLineDash([]); }
    else if (k0 === 'chloro') { cell(84, 76, 54); orgIcon(c, 'chloro', 84, 76, 56); }
    else if (k0 === 'near') { c.fillStyle = 'rgba(230,120,80,.85)'; c.beginPath(); c.arc(56, 76, 46, 0.55, Math.PI * 2 - 0.55); c.lineTo(56, 76); c.closePath(); c.fill(); c.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { const a = 0.55 + i * 0.14; c.beginPath(); c.moveTo(56 + Math.cos(a) * 46, 76 + Math.sin(a) * 46); c.lineTo(56 + Math.cos(a + 0.07) * 34, 76 + Math.sin(a + 0.07) * 34); c.lineTo(56 + Math.cos(a + 0.14) * 46, 76 + Math.sin(a + 0.14) * 46); c.fill(); c.beginPath(); c.moveTo(56 + Math.cos(-a) * 46, 76 + Math.sin(-a) * 46); c.lineTo(56 + Math.cos(-a - 0.07) * 34, 76 + Math.sin(-a - 0.07) * 34); c.lineTo(56 + Math.cos(-a - 0.14) * 46, 76 + Math.sin(-a - 0.14) * 46); c.fill(); } cell(132, 76, 20); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 3; for (const y of [62, 76, 90]) { c.beginPath(); c.moveTo(100, y); c.lineTo(110, y); c.stroke(); } }
    else { const m = Math.max(2, Math.min(6, n)); for (let i = 0; i < m; i++) { const a = i / m * Math.PI * 2 - Math.PI / 2; cell(84 + Math.cos(a) * 32, 74 + Math.sin(a) * 32, 20); } c.fillStyle = 'rgba(255,240,200,.9)'; c.beginPath(); c.arc(84, 74, 9, 0, Math.PI * 2); c.fill(); }
    if (k0 !== 'chloro') for (let i = 0; i < n; i++) { c.fillStyle = '#ffd36b'; c.beginPath(); c.arc(84 + (i - (n - 1) / 2) * 20, 152, 7, 0, Math.PI * 2); c.fill(); } });
}
/** Round 166: the cell run kept part-way (Deep.snap), at its start, at each division and at each new water; gone when the run ends. Cell runs played
*  alone only, also every 30 s of play. A campaign's cell run is short and goes on into the Cambrian, whose run is kept. */
const CELL_RUN = 'arms-race.cellrun'; let keptAt = '';
/** round 167: also when a choice on screen is answered, so a run continued after it goes straight on into play */
const keptKey = (d: Deep) => `${d.div}/${d.route.length}/${+d.fit}${+!!d.wild.offer}${+!!d.draft}${+!!d.arrive}${+!!d.placeOffer}/${Math.floor(d.time / 30)}`;
function cellKeep(d: Deep) { if (d.stage !== 1 || d.only !== 1 || KIDS_CELL || d.lost || d.done || d.dying > 0 || deepAuto) return; const at = keptKey(d) /* and every 30 s between */; if (at === keptAt) return; keptAt = at; try { localStorage.setItem(CELL_RUN, d.snap()); } catch { /* full: the run goes on, unsaved */ } }
const cellKept = (): Deep | null => { try { const s = localStorage.getItem(CELL_RUN); return s ? Deep.from(s) : null; } catch { return null; } };
function cellResume() { const d = cellKept(); if (!d) return; au.start(); au.sfx.ui(); deep = null; deepCard = false; deepOnly = 1; dview ??= new DeepView(scene.cv, scene.cv.getContext('2d')!); au.setDanger(0); deep = d; wildSet.add(d); keptAt = keptKey(d); hubOn = false; show('deep'); last = performance.now(); dview!.tell(`Back in ${PLACES[d.place]?.name ?? 'the water'}: ${d.div} of ${d.divs} divisions made.`, 5); }
function cellRecord(d: Deep, won: boolean) { try { localStorage.removeItem(CELL_RUN); } catch { /* */ } keptAt = ''; const m = cm(), road = d.road(), r = endRun(m, won, d.time, d.water, d.aim, won ? road : null), mf = earn(cellPurse(m), heatPay(microFor({ div: d.div, won, water: d.water, risk: d.route.slice(1).reduce((a, k) => a + PLACES[k].danger - 1, 0) }), heatOf('c', d.heat)) /* round 158 */); seen158('c', d.has); const hl158 = heatEnd('c', d.heat, won, runSeed() ?? ''); keepMeta(); const nx = nextStrain(m), b = m.best[d.water];
  return `<div class="runrec"><h3>Cell run ${m.runs}: ${won ? 'done in ' + mmss(d.time) : 'over'}</h3><p>${STRAIN[d.strain as StrainKey]?.name ?? 'Plain cell'}, in ${WATERS[d.water].name}. ${d.deaths ? d.deaths + (d.deaths > 1 ? ' bursts' : ' burst') : 'Not one burst'}.${b ? ` Best in this water: ${mmss(b)}${r.best ? ' (a new best!)' : ''}.` : ''}</p><p>The way it went: ${d.route.map((k) => PLACES[k].name).join(' → ')}${d.route.length > 1 ? '' : ', and no farther'}.</p><p class="new"><b>${mf} microfossils</b> left in the rock: ${cellPurse(m).have} to spend in the Fossil record.</p>${hl158}${r.deeper ? `<p class="new">Deeper water is open: <b>${WATERS[m.top].name}</b>. ${WATERS[m.top].rule}</p>` : ''}${r.opened.map((s) => `<p class="new">New cell to start as: <b>${s.name}</b>. ${s.gift}</p>`).join('')}${d.aim ? `<p class="${r.reached ? 'new' : ''}">${r.reached ? `You aimed for <b>${ROADS[d.aim].name.replace(/^The /, 'the ')}</b>, and got there.` : `You aimed for ${ROADS[d.aim].name.replace(/^The /, 'the ')}${won ? `; your cell took ${ROADS[road].name.replace(/^The /, 'the ')}` : ''}.`}</p>` : ''}${r.wilds.map((w) => `<p class="new">A wild organelle is open for your next runs: <b>${w.name}</b>. ${w.does}</p>`).join('')}${nx ? `<p>Next to open: <b>${nx.name}</b>. ${nx.deed!.text}: ${progress(m, nx)} of ${nx.deed!.n}.</p>` : '<p>Every cell is open.</p>'}${(() => { const w = WILDS.find((q) => q.deed && !wildOpen(m).includes(q.key)); return w ? `<p>Next wild organelle: <b>${w.name}</b>. ${w.deed!.text}: ${wildProgress(m, w)} of ${w.deed!.n}.</p>` : ''; })()}</div>`; }
/** Round 138 (the stand-in's round: the cell stage needs "its own run-end screen (your cell, what it became, what it opened)"): the top of a
 *  cell run's end card, your cell as it ended, drawn by the stage's own cell drawing, and what it became: its wild organelle (its painting), its
 *  parts and the organelles it grew, each with its level. */
function yourCell(d: Deep, won: boolean, head: string) { const lv = (n: number) => n > 1 ? `, level ${n}` : ''; /* Dec 26 2026: 'Mitochondria III' was misread by the voice in every take; a level in words reads for a child too */
  const parts = INVENT[1].filter((i) => d.has.has(i.key)).map((i) => `<li>${i.name}${lv(d.lv(i.key))}</li>`).join(''), orgs = ORGS.filter((o) => d.olv(o.key) > 0).map((o) => `<li style="--oc:${o.color}">${o.name}${lv(d.olv(o.key))}</li>`).join(''), w = d.wild.key && WILD[d.wild.key];
  return `<div class="yourcell${won ? '' : ' lost'}"><canvas width="360" height="360"></canvas><div><h2>${head}</h2><p class="lead">${STRAIN[d.strain as StrainKey]?.name ?? 'Plain cell'}, in ${WATERS[d.water].name}, ${mmss(d.time)}. ${d.cells > 1 ? `A colony of ${d.cells} cells.` : 'One cell.'}</p>${w ? `<div class="ycwild" style="--wc:${w.color}"><img src="art/w_${w.key}.webp" alt=""><p><b>${w.name}</b>${d.wild.used ? ` <small>used ${d.wild.used} time${d.wild.used > 1 ? 's' : ''}</small>` : ''}<br>${w.does}</p></div>` : ''}<h3>What it became</h3><ul class="ycparts">${parts || '<li>No parts</li>'}</ul><ul class="ycorgs">${orgs}</ul></div></div>`; }
function yourCellPic(el: HTMLElement, d: Deep, won: boolean) { const k = el.querySelector<HTMLCanvasElement>('.yourcell canvas'); if (!k) return; const x = k.getContext('2d')!, v = new DeepView(k, x), C = k.width / 2, t0 = performance.now();
  const frame = () => { if (!el.isConnected || el.hidden || !k.isConnected) return; const t = (performance.now() - t0) / 1000; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, k.width, k.height); const g = x.createRadialGradient(C, C, 10, C, C, C); g.addColorStop(0, won ? 'rgba(127,216,208,.32)' : 'rgba(150,140,130,.2)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, k.width, k.height);
    x.save(); if (!won) x.filter = 'grayscale(.85) brightness(.7)'; x.translate(C, C + Math.sin(t * 1.2) * 4); x.rotate(Math.sin(t * 0.4) * 0.2 - 0.3); x.translate(-C, -C); try { v.spots = []; v.mini(d, d.has, d.lvs, C, C, d.cells > 1 ? 70 : 104, d.cells, { org: d.org, guests: d.guests }); } catch { x.fillStyle = '#7fd8d0'; x.beginPath(); x.arc(C, C, 90, 0, 7); x.fill(); } x.restore(); requestAnimationFrame(frame); };
  frame(); }
$('t-camp').onclick = () => { if (!meta.tasted) { into(null); return; } /* round 161: after the first taste, the campaign is its own mode */ au.start(); au.sfx.ui(); campScreen(); }; $('t-life').onclick = () => into(0); $('t-cell').onclick = () => { if (KIDS_CELL) { into(1); return; } au.start(); au.sfx.ui(); openHub('c'); };
/* round 165: "The cell" and "The Cambrian" open the stage's own front end; its New run is what these buttons did */ const newCell = () => { hubOn = true; au.start(); au.sfx.ui(); cellStart(); };
const newSea = () => { hubOn = !KIDS_SEA; au.start(); au.sfx.ui(); if (KIDS_SEA) { counted = false; diff = 'easy'; } readPlan = ''; cards(); show('start'); };
$('t-new').onclick = () => { if (KIDS_SEA) { newSea(); return; } au.start(); au.sfx.ui(); openHub('s'); };
$('t-log').onclick = () => openLog('title'); $('t-film').onclick = () => film('intro', () => show('title')); $('t-set').onclick = () => openSet('title'); $('t-quit').onclick = () => (window as any).desktop?.quit(); $('t-quit').hidden = !(window as any).desktop;
const DOT: Record<Diet, string> = { meat: 'Eats meat', plant: 'Eats plants', both: 'Eats both' };
let small: [HTMLCanvasElement, string, boolean][] = [], still = 0;
/** Three columns by diet, nine animals in each; the one you point at is shown large beside them. */
function cards() {
  $('s-plans').innerHTML = ''; small = []; preload(STARTS.flatMap((s) => beastArt(s.beast))); if (shut(plan) || (cellRoad && !roadGift(plan))) plan = (cellRoad && STARTS.find((s) => !shut(s.id) && roadGift(s.id))?.id) || 'arrow'; /* round 63: from the cell, the first pick starts on the road (a lean); any other is a click away */
  /* round 58: the road the cell took, above the animals */ { let rb = document.getElementById('s-road'); if (!rb) { rb = document.createElement('div'); rb.id = 's-road'; $('s-plans').before(rb); } rb.hidden = !cellRoad; document.body.classList.toggle('roadpick', !!cellRoad); if (cellRoad) { const R = ROADS[cellRoad]; rb.innerHTML = `<small>Your cell's road into the Cambrian</small><b>${R.name}</b><span>${R.why} ${R.line} Pick any first animal. The ones on your road are lit, and bring a gift: ${ROAD_GIFT} more DNA to spend.</span>`; } }
  for (const d of DIETS) {
    const col = document.createElement('div'); col.className = 'diet ' + d.key; col.innerHTML = `<header><b>${d.name}</b><span>${d.line}</span></header>`;
    for (const p of STARTS.filter((x) => x.diet === d.key).sort((a, b) => STARTS.findIndex((x) => x.id === a.key) - STARTS.findIndex((x) => x.id === b.key))) { const no = shut(p.id), b = document.createElement('button'); b.className = 'plan'; b.dataset.p = p.id; b.classList.toggle('shut', no); b.classList.toggle('onroad', !no && roadGift(p.id)); b.onpointerenter = b.onfocus = () => { if (no) { holdCard(true); peek = p.id; chosen(); if (KIDS_SEA && shut(p.id)) readAloud(`${p.name}. Not open yet. ${DEEDS[p.id].text}. So far ${done(DEEDS[p.id])} of ${DEEDS[p.id].n}.`); } }; b.onpointerleave = b.onblur = () => { if (peek) { peek = null; chosen(); holdCard(false); } }; const k = document.createElement('canvas'); k.width = 340; k.height = 150; small.push([k, p.beast, no]); b.append(k); b.insertAdjacentHTML('beforeend', `<b>${p.name}</b>${!no && roadGift(p.id) ? `<span class="gift">Your road's gift: +${ROAD_GIFT} DNA</span>` : ''}${no ? `<span class="deed">${DEEDS[p.id].text}<br>${done(DEEDS[p.id])} of ${DEEDS[p.id].n}</span>${meter(DEEDS[p.id])}` : `<span>${p.kin}</span>`}`); b.onclick = () => { if (no) { peek = p.id; chosen(); return; } peek = null; plan = p.id; au.sfx.ui(); chosen(); }; b.ondblclick = () => $('s-go').click(); col.append(b); }
    $('s-plans').append(col);
  }
  for (const d of ['easy', 'normal', 'hard'] as const) $('s-' + d).onclick = () => { diff = d; au.sfx.ui(); chosen(); }; $('s-run').onclick = () => { counted = true; au.sfx.ui(); chosen(); }; $('s-free').onclick = () => { counted = false; au.sfx.ui(); chosen(); };
  $('s-less').onclick = () => { step = Math.max(0, step - 1); au.sfx.ui(); chosen(); }; $('s-more').onclick = () => { step = Math.min(meta.top, step + 1); au.sfx.ui(); chosen(); }; chosen(); setupDraw('s') /* round 158 */;
}
let peek: string | null = null;
let readPlan = '';
function chosen() {
  const p = START[peek ?? plan], no = shut(p.id); /* round 47: the creature you pick is read aloud */ if (!peek && plan !== readPlan) setTimeout(() => { if (mode !== 'start' || plan === readPlan) return; readPlan = plan; readAloud(cardWords($('s-who'))); }, 0); document.querySelectorAll<HTMLElement>('.plan').forEach((b) => b.classList.toggle('on', b.dataset.p === plan)); for (const d of ['easy', 'normal', 'hard'] as const) $('s-' + d).classList.toggle('on', diff === d);
  $('s-run').classList.toggle('on', counted); $('s-free').classList.toggle('on', !counted); $('s-step').hidden = !counted; $('s-diff').hidden = counted; $('s-level').textContent = LADDER[step].name; $<HTMLButtonElement>('s-less').disabled = !step; $<HTMLButtonElement>('s-more').disabled = step >= meta.top; $('s-more').title = step >= meta.top && step < LADDER.length - 1 ? `Outlive the Ordovician on ${LADDER[step].name} to open ${LADDER[step + 1].name}` : '';
  $('s-hard-line').textContent = counted ? LADDER[step].rule + (step > 2 ? ' And everything below it.' : step < 2 ? ' No eggs left, and the line is gone.' : '') : 'Death never ends it. ' + { easy: 'Half damage, and dying costs nothing.', normal: 'Dying costs half your unspent DNA.', hard: 'Faster hunters, deeper bites. Dying costs all your unspent DNA.' }[diff];
  $('s-who').innerHTML = shut(p.id) ? `<h2><i>${p.name}</i></h2><p class="tag ${p.diet}"><b>${DOT[p.diet]}</b> ${p.kin}</p><div class="todo"><b>Not open yet</b><p>${DEEDS[p.id].text}, in any games together. So far: ${done(DEEDS[p.id])} of ${DEEDS[p.id].n}.</p>${meter(DEEDS[p.id])}</div><p>${p.line}</p><dl><dt>Food</dt><dd>${p.eats}.</dd><dt>Gift</dt><dd class="gift">${p.perk}.</dd></dl>` : `<h2><i>${p.name}</i></h2><p class="tag ${p.diet}"><b>${DOT[p.diet]}</b> ${p.kin}</p><p>${p.line}</p><dl><dt>Food</dt><dd>${p.eats}.</dd><dt>Gift</dt><dd class="gift">${p.perk}.</dd>${p.diet === 'plant' ? '<dt>As a grazer</dt><dd>Eat only plants and you get more health and stronger weapons, other grazers join you, and grazing fills a stampede: for a few seconds nothing can stop you.</dd>' : p.diet === 'both' ? '<dt>As both</dt><dd>You can live on anything, for a small loss on every mouthful.</dd>' : ''}<dt>Starts with</dt><dd>${p.born.filter((b) => b.k !== 'spot').map((b) => PART[b.k].name.toLowerCase()).join(' and ')}</dd><dt>Becomes</dt><dd class="oval"><canvas id="s-oval" width="300" height="84"></canvas>At its first mating, a plain body to shape yourself. It keeps its own skin.</dd></dl>`;
  /* round 63: on the road, the card says what the road gives (never a gate: R62a) */ if (!shut(p.id) && roadGift(p.id)) $('s-who').querySelector('p.tag')!.insertAdjacentHTML('afterend', `<div class="roadgift"><b>On your cell's road: +${ROAD_GIFT} DNA</b><p>${ROADS[cellRoad!].why}</p></div>`); /* the road is named in the banner above; this sentence has its narrator file */
  if (no) return; const x = $<HTMLCanvasElement>('s-oval').getContext('2d')!; preload(['b_' + (COAT[p.id] ?? p.key)]).then(() => { const g = oval(newGenome(plan), 0); x.clearRect(0, 0, 300, 84); drawBody(x, { ...straight(g, 150, 42, 270), amp: 0 }, 0); });
}
function parade(dt: number) {
  still += dt; for (const [k, id, no] of small) { const x = k.getContext('2d')!; x.clearRect(0, 0, k.width, k.height); const len = Math.min(k.width * 0.88, k.height * 0.88 / RATIO[id]); if (no) shutBeast(x, id, k.width / 2, k.height / 2, len, still, k.height * 0.34); else { x.filter = 'none'; drawBeast(x, id, k.width / 2, k.height / 2, len, still); } }
  const k = $<HTMLCanvasElement>('s-big'), x = k.getContext('2d')!, id = START[peek ?? plan].beast; sea(x, k, 'garden'); { const len = Math.min(k.width * 0.74, k.height * 0.74 / RATIO[id]); if (peek && shut(peek)) shutBeast(x, id, k.width / 2, k.height * 0.5, len, still, k.height * 0.16); else drawBeast(x, id, k.width / 2, k.height * 0.5, len, still); } x.filter = 'none';
}
function sea(x: CanvasRenderingContext2D, k: HTMLCanvasElement, bg: string) { const i = pic('bg_' + bg); x.clearRect(0, 0, k.width, k.height); if (!i) return; const z = Math.max(k.width / i.naturalWidth, k.height / i.naturalHeight); x.drawImage(i, (k.width - i.naturalWidth * z) / 2, (k.height - i.naturalHeight * z) / 2, i.naturalWidth * z, i.naturalHeight * z); }
$('s-back').onclick = () => (hubOn ? openHub('s') : show('title')) /* round 165: back to the stage's own front end */;
$('s-deep').onclick = async () => { deepOnly = null; await preload([...tierArt(0), 'bg_nest', ...beastArt(START[plan].beast)]); begin(); toDeep('start'); };
$('s-go').onclick = async () => { /* round 58: the first animal of a line that came up from the cell */ if (cellFinish) { await preload(beastArt(START[plan].beast)); const f = cellFinish; cellFinish = null; document.body.classList.remove('roadpick'); f(); return; } $('s-go').textContent = 'Hatching…'; seedRun(cleanSeed($<HTMLInputElement>('s-code').value)); await preload([...tierArt(0), 'bg_nest', ...beastArt(START[plan].beast)]); $('s-go').textContent = 'Hatch'; begin(); };
/* The deep past: first life and the cell (deep.ts), before the Cambrian. Your first death sends you back; after that a lineage may start there. */
/** Round 33: the stage jumped into from the title (null: the campaign, or a trip owed by a death). */
let deepOnly: 0 | 1 | null = null;
/** Round 38: the DNA at which a counted run that has never been to the deep past is sent there. */
/* Round 38: measured with the game's bot swimming and never mating, 50 DNA came in a median of 17 s (7 to 33): no taste of the game at all.
   150 comes in about 40 s for the bot and longer for a child who swims slower (the bot gathers ~106 DNA in its first 30 s, ~220 in a minute). */
const TRIP_DNA = 150;
/** Round 38: a campaign that has not been to the past yet: it goes at TRIP_DNA, whether or not this player has been before. */
let campTrip = false;
/** deepDriven (round 59, a test hook): the pilot steers, but everything else is the player's game: the moments, the cards, the division screen. */
let deepDriven = false;
let deepAuto = false, deep: Deep | null = null, dview: DeepView | null = null, rewT = -1, deepOwed = false, deepAcc = 0, deepCard = false;
const dui = () => $('deep-ui'), science = (o: Origin) => o.slides.slice(0, -1).join(' ');
function toDeep(why: 'first' | 'start') { if (why === 'first') deepOnly = null; deep = null; deepCard = false; dview ??= new DeepView(scene.cv, scene.cv.getContext('2d')!); au.setDanger(0); show('deep'); if (why === 'first') rewT = 0; else pickOrigin(); }
function deepShow(html: string, wire: (el: HTMLElement) => void) { if (dview) dview.sayT = 0; /* round 56: no news line showing through a card */ const el = dui(); el.innerHTML = html; el.hidden = false; deepCard = true; wire(el); /* round 47: every card is read aloud */ readAloud(cardWords(el), undefined, true /* round 169: a card seen again says its heading and what is new */); }
function deepHide() { dui().classList.remove('cellpick', 'dv-on', 'kfit-on', 'kidsend'); dui().hidden = true; dui().innerHTML = ''; deepCard = false; last = performance.now(); }
function pickOrigin() {
  rewT = -1; const tried = new Set(meta.origins ?? []);
  deepShow(`<h2>How did life begin?</h2><p class="lead">Nobody knows. Here are the ideas scientists have had. Pick one: you start as it says, and it gives you something to start with.</p><div class="origins">${ORIGINS.map((o) => `<button data-o="${o.key}" style="--pic:url(art/op_${o.key}.webp)"><b>${o.name}</b><small>${o.who}</small><span>${science(o)}</span><em>${o.gives}</em>${tried.has(o.key) ? '<i>Tried</i>' : ''}</button>`).join('')}</div>`, (el) => el.querySelectorAll<HTMLButtonElement>('[data-o]').forEach((b) => { b.onclick = () => { const o = ORIGINS.find((x) => x.key === b.dataset.o)!; au.sfx.ui(); meta.origins = [...new Set([...(meta.origins ?? []), o.key])]; keepMeta(); deepHide(); deep = new Deep(0, o.key); deep.only = deepOnly === 0 ? 0 : null; au.say('origin_' + o.key, 0); film('o_' + o.key, () => { show('deep'); last = performance.now(); dview!.intro = 4; dview!.tell(o.slides[o.slides.length - 1].replace(/^Begin /, 'You begin '), 6); }); }; }));
}
/** Round 39 (Collins: "unlockable things you can pick between and configer on cell division"): the cell divides and the daughter is fitted.
 *  The parts whose genes you have taken by eating are cards with their picture; a tap puts one on or takes it off, the cell is drawn as it
 *  will be, and staying together makes room for two more. Parts not yet taken show what to eat for them. */
/** Round 59 (the owner's reviewer, after round 58: "the division screen is now a spreadsheet ... that screen should be the best moment of each
 *  round, where you watch your cell get stronger"): the cell is the star. It is drawn big in the middle, live; the organelles stand round it,
 *  each a button with its own picture, its name, its job in a few words and what its next level costs. A click on one (or on it inside the
 *  cell) grows it there and then: it is drawn bigger or more of it at once, its colour flares out of it, and it chimes (sfx.organ). The full
 *  sentence of its job and what the next level does come only on pointing at it. Parts and the colony are their own tabs round the same cell.
 *  The words on the screen were cut by more than half (measured by tools/cell59.cjs: notes/cell-r59). */
const DV_CSS = `
  #deep-ui.dv-on { padding: 2vh 3vw; gap: 0; background: radial-gradient(ellipse at 50% 52%, rgba(16,62,72,.93), rgba(2,10,14,.97) 72%); }
  .dv { display: grid; grid-template-rows: auto auto 1fr auto; width: 100%; max-width: 1240px; height: 100%; gap: 1.2vh; }
  .dv-top { display: flex; align-items: center; justify-content: center; gap: 1.4em; position: relative; }
  #deep-ui .dv-top h2 { font-size: 1.55rem; }
  .dv-stuff { position: absolute; right: 0; display: flex; align-items: center; gap: .35em; font: 600 1.25rem Georgia, serif; color: #ffd690; }
  #deep-ui .dv-stuff small { font-weight: 400; font-size: .85rem; } #deep-ui .dv-hex { position: static; display: inline-block; width: .9em; height: .9em; background: #ffc46a; clip-path: polygon(25% 5%, 75% 5%, 100% 50%, 75% 95%, 25% 95%, 0 50%); vertical-align: -.1em; }
  #deep-ui .dv-tabs { display: flex; justify-content: center; gap: .5em; }
  #deep-ui .dv-tabs button { font: 600 1rem Georgia, serif; padding: .35em 1.3em; border-radius: 30px; border: 1px solid rgba(160,230,240,.3); background: rgba(6,30,36,.8); color: rgba(232,220,192,.8); cursor: pointer; position: relative; }
  #deep-ui .dv-tabs button.on { background: #e9d9a8 !important; color: #10282c !important; border-color: #fff2c4; }
  #deep-ui .dv-tabs button .dot { position: absolute; top: -4px; right: -2px; width: 12px; height: 12px; border-radius: 50%; background: #9dff86; box-shadow: 0 0 8px #9dff86; }
  #deep-ui .dv-tabs .shake { animation: dvshake .35s; }
  .dv-main { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 1.6vw; min-height: 0; }
  .dv-col { display: flex; flex-direction: column; gap: .55em; justify-content: center; }
  .dv-col.l { align-items: flex-end; } .dv-col.r { align-items: flex-start; }
  .dv-stage { position: relative; display: flex; flex-direction: column; align-items: center; gap: .6em; }
  .dv-stage canvas { width: min(61vh, 460px); height: min(61vh, 460px); border-radius: 50%; box-shadow: 0 0 60px rgba(120,220,240,.18), inset 0 0 0 2px rgba(160,230,240,.25); cursor: pointer; }
  .dv-say { /* Dec 23 2026 (Collins: hovering made "evrythign pop appart"): the caption is exactly as wide as the cell and tall enough for three lines, so what it says never moves the organelles */ width: min(61vh, 460px); height: 6.4rem /* round 78: in rem, not em, so setting the words smaller (fitSay) never changes the box; taller for the effect line (there is room above Divide at 1280 x 800) */; overflow: hidden; text-align: center; font-size: .98rem; line-height: 1.45; color: rgba(232,220,192,.78); }
  #deep-ui .dv-say b { font-size: 1.07em /* round 78: em, so the name shrinks with the rest when fitSay sets the box smaller */; margin-right: .3em; } #deep-ui .dv-say em { display: block; color: #ffd690; } #deep-ui .dv-say b + em { font-style: normal; margin: .05em 0 .2em; } /* round 78: the effect, right under the name */
  .dv-chip { position: relative; display: flex; align-items: center; gap: .7em; width: min(19.5vw, 265px); padding: .35em .7em .35em .4em; border-radius: 40px; border: 2px solid rgba(160,230,240,.18); background: rgba(6,30,36,.78); color: #e8dcc0; text-align: left; font: inherit; cursor: pointer; transition: transform .15s, border-color .15s, background .15s, opacity .15s; }
  .dv-col.l .dv-chip { flex-direction: row-reverse; text-align: right; padding: .35em .4em .35em .7em; }
  .dv-chip canvas { width: 46px; height: 46px; flex: none; border-radius: 50%; background: radial-gradient(circle, rgba(40,110,120,.7), rgba(4,24,30,.9)); }
  .dv-chip .dv-t { display: flex; flex-direction: column; min-width: 0; flex: 1; }
  #deep-ui .dv-chip b { font-size: 1rem; line-height: 1.15; } #deep-ui .dv-chip small { font-size: .78rem; color: rgba(232,220,192,.66); line-height: 1.25; }
  .dv-pips { display: inline-flex; gap: 3px; margin: 2px 0; } .dv-col.l .dv-pips { justify-content: flex-end; }
  .dv-pips i { position: static !important; width: 9px; height: 9px; border-radius: 50%; background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.3); }
  .dv-pips i.on { background: var(--c); border-color: #fff; box-shadow: 0 0 6px var(--c); }
  .dv-cost { flex: none; font: 600 .95rem Georgia, serif; color: #ffd690; white-space: nowrap; }
  .dv-chip.can { border-color: rgba(255,214,120,.75); box-shadow: 0 0 16px rgba(255,200,100,.25); }
  .dv-chip.can:hover, .dv-chip.hl { transform: scale(1.05); border-color: #fff0b8; background: rgba(30,70,70,.9); }
  .dv-chip.poor .dv-cost { color: rgba(255,170,140,.85); } .dv-chip.shut { opacity: .5; } .dv-chip.shut .dv-cost { font: italic 400 .8rem Georgia, serif; color: rgba(232,220,192,.6); white-space: normal; max-width: 6.2em; text-align: right; line-height: 1.15; } /* round 66: a longer reason ("Eat a purple bacterium") wraps in its corner, not into the button */
  .dv-chip.top .dv-cost { color: #9dff86; }
  .dv-chip.pop { animation: dvpop .5s cubic-bezier(.2,1.8,.4,1); } .dv-chip.no { animation: dvshake .35s; }
  .dv-chip .dv-u { position: absolute; top: -8px; width: 26px; height: 26px; border-radius: 50%; border: 1px solid rgba(255,255,255,.4); background: #233c40; color: #fff; font-size: 15px; line-height: 1; padding: 0; cursor: pointer; }
  .dv-col.r .dv-u { right: -6px; } .dv-col.l .dv-u { left: -6px; }
  .dv-chip.part.on { border-color: #ffe680; background: rgba(60,70,30,.85); box-shadow: 0 0 18px rgba(255,230,128,.3); }
  .dv-chip.part.on .dv-cost::before { content: '✓'; color: #ffe680; font-size: 1.2rem; }
  .dv-chip.locked { opacity: .45; filter: grayscale(.8); border-style: dashed; cursor: default; }
  .dv-chip .new { position: static !important; color: #9dff86 !important; font: 600 .72rem system-ui, sans-serif !important; letter-spacing: .06em; }
  .dv-big { width: min(21vw, 290px); padding: .9em 1.1em; border-radius: 18px; flex-direction: column !important; align-items: flex-start; gap: .2em; }
  .dv-col.l .dv-big { align-items: flex-end; }
  .dv-big.on { border-color: #ffe680; background: rgba(60,70,30,.85); box-shadow: 0 0 18px rgba(255,230,128,.3); }
  .dv-cpips { display: flex; gap: 6px; justify-content: center; } .dv-cpips i { position: static !important; width: 16px; height: 16px; border-radius: 50%; background: rgba(255,255,255,.12); border: 1px solid rgba(255,255,255,.3); }
  .dv-cpips i.on { background: #b8f4ff; border-color: #fff; } .dv-cpips i.new { background: #ffe680; box-shadow: 0 0 10px #ffe680; }
  #deep-ui .dv-go { display: flex; justify-content: center; } #deep-ui .dv-go button { font-size: 1.25rem; padding: .5em 3.2em; border-radius: 40px; background: linear-gradient(#fff2cf, #e2c98a); color: #14282c; border: none; font-weight: 600; }
  @keyframes dvpop { 0% { transform: scale(1); } 40% { transform: scale(1.14); } 100% { transform: scale(1); } }
  @keyframes dvshake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
  @media (prefers-reduced-motion: reduce) { .dv-chip.pop, .dv-chip.no, #deep-ui .dv-tabs .shake { animation: none; } }`;
const css59 = (id: string, text: string) => { if (document.getElementById(id)) return; const s = document.createElement('style'); s.id = id; s.textContent = text; document.head.appendChild(s); };
/** Draws each organelle's picture into the canvases marked data-oi. */
const drawIcons = (el: HTMLElement) => el.querySelectorAll<HTMLCanvasElement>('canvas[data-oi]').forEach((cv) => { const x = cv.getContext('2d')!; x.clearRect(0, 0, cv.width, cv.height); orgIcon(x, cv.dataset.oi as Org, cv.width / 2, cv.height / 2, cv.width * 0.72); });
/** The few words a lock on an organelle needs (Deep.can's reason, shorter). */

/** Organelles whose job was read aloud this run, on being grown (once each, not every time). */
const toldOrg = new WeakMap<Deep, Set<Org>>();
/** Round 52 / 59: on the children's tablets the division is the reward. Round 59: no printed words at all (the heading is there for the
 *  question, src/kidsask.ts, and is not shown): the cell big and live in the middle; the organelles that can grow now stand beside it as big
 *  round pictures that bob; a tap grows one in the cell at once, with its flare and chime, and its job is read aloud. The new part, if any,
 *  is the picture in the gold ring. Go (an arrow) fits the rest the way a player who does not think about it would (Deep.autoFit). */
function kidsFit(d: Deep) {
  css59('kfit-css', `
    #deep-ui.kfit-on { background: radial-gradient(circle at 50% 45%, rgba(20,70,80,.96), rgba(2,10,14,.98) 70%); }
    .kfit { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100%; gap: 10px; text-align: center; }
    .kfit-h { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); margin: 0; }
    .kfit-row { display: flex; align-items: center; justify-content: center; gap: 26px; }
    .kfit-stage { position: relative; width: min(62vh, 430px); height: min(62vh, 430px); }
    .kfit-stage canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
    .kfit-rays { position: absolute; inset: -18%; border-radius: 50%; background: repeating-conic-gradient(rgba(255,222,130,.28) 0 7deg, transparent 7deg 22deg); -webkit-mask: radial-gradient(circle, #000 30%, transparent 70%); mask: radial-gradient(circle, #000 30%, transparent 70%); animation: kfitspin 14s linear infinite, kfitin .5s .7s both; }
    .kfit-orgs { display: grid; grid-template-columns: repeat(2, auto); gap: 14px; }
    .kfit-o { position: relative; width: min(16vh, 100px); height: min(16vh, 100px); border-radius: 50%; border: 4px solid #ffd56a; background: radial-gradient(circle, rgba(60,130,140,.95), rgba(6,34,42,.95)); box-shadow: 0 0 22px rgba(255,214,110,.55); padding: 0; cursor: pointer; animation: kfitbob 1.6s ease-in-out infinite; touch-action: manipulation; }
    .kfit-o:nth-child(2n) { animation-delay: .4s; } .kfit-o:nth-child(3n) { animation-delay: .8s; }
    .kfit-o canvas { width: 100%; height: 100%; display: block; }
    #deep-ui .kfit-o .plus { position: absolute; right: -6px; top: -6px; width: 32px; height: 32px; border-radius: 50%; background: #9dff86; color: #10301a; font: 800 26px/31px system-ui, sans-serif; text-align: center; box-shadow: 0 0 10px #9dff86; }
    .kfit-o.done { animation: kfitpop .45s cubic-bezier(.2,1.8,.4,1); border-color: #9dff86; box-shadow: 0 0 22px rgba(157,255,134,.6); }
    #deep-ui .kfit-o.done .plus { display: none; } .kfit-o.gone { opacity: .35; filter: grayscale(.6); animation: none; box-shadow: none; border-color: rgba(255,255,255,.3); }
    .kfit-badge { position: relative; width: min(30vh, 220px); height: min(30vh, 220px); border-radius: 50%; box-shadow: 0 0 60px 18px rgba(255,214,110,.55), inset 0 0 40px rgba(255,236,170,.5); border: 6px solid #ffd56a; animation: kfitpop .7s .7s cubic-bezier(.2,1.8,.4,1) both; overflow: hidden; }
    .kfit-badge canvas { width: 100%; height: 100%; display: block; }
    #deep-ui .kfit-go { width: 112px !important; height: 112px !important; min-width: 0 !important; border-radius: 50% !important; padding: 0 0 0 8px !important; font-size: 54px !important; line-height: 1; animation: kfitin .4s 1.2s both; box-shadow: 0 0 30px rgba(255,230,160,.45); }
    @keyframes kfitpop { 0% { transform: scale(0); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
    @keyframes kfitin { 0% { opacity: 0; } 100% { opacity: 1; } }
    @keyframes kfitbob { 0%, 100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-6px) scale(1.04); } }
    @keyframes kfitspin { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .kfit-o, .kfit-rays { animation: none; } }`);
  const k0 = d.fresh.find((k) => d.ulv[k] && (k !== 'cilia' || d.olv('centri') >= 2)) ?? null;
  const before = new Set<DeepPart>(INVENT[1].map((i) => i.key).filter((k) => d.has.has(k))), after = new Set<DeepPart>([...before, ...(k0 ? [k0] : [])]), lvs = { ...d.ulv } as Partial<Record<DeepPart, number>>;
  const order: Org[] = ['er', 'golgi', 'centri', 'lyso', 'cv', 'mito', 'nucleus', 'ribo', 'perox', 'chloro'], grow = order.filter((o) => d.can(o).ok).slice(0, 6);
  deepShow(`<div class="kfit"><h2 class="kfit-h">The cell divides: ${d.div} of ${d.divs}</h2><div class="kfit-row">${grow.length ? `<div class="kfit-orgs">${grow.map((o) => `<button class="kfit-o" data-b="${o}" aria-label="${ORG[o].name}"><canvas data-oi="${o}" width="160" height="160"></canvas><i class="plus">+</i></button>`).join('')}</div>` : ''}<div class="kfit-stage"><div class="kfit-rays"></div><canvas id="kfit-cv" width="560" height="560"></canvas></div>${k0 ? '<div class="kfit-badge"><canvas id="kfit-part" width="300" height="300"></canvas></div>' : ''}</div><nav><button id="dg-on" class="main kfit-go" aria-label="Go">▶</button></nav></div>`, (el) => {
    el.classList.add('kfit-on'); const ui = dui(); ui.classList.add('kfit-on'); drawIcons(el); const had = orgsHad(d);
    const cv = el.querySelector('#kfit-cv') as HTMLCanvasElement, x = cv.getContext('2d')!, v = new DeepView(cv, x), t0 = performance.now(), C = 280;
    const pcv = el.querySelector('#kfit-part') as HTMLCanvasElement | null; if (pcv && k0) { const px = pcv.getContext('2d')!, pv = new DeepView(pcv, px), g = px.createRadialGradient(150, 150, 0, 150, 150, 160); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.35, '#3a8a8a'); g.addColorStop(1, '#06222a'); px.fillStyle = g; px.fillRect(0, 0, 300, 300); pv.mini(d, new Set([k0]), { [k0]: lvs[k0] }, 150, 150, 92); }
    let kspots: { o: Org; x: number; y: number; r: number }[] = [], khl: Org | null = null, pop: { o: Org; t0: number } | null = null;
    /* tap anything inside the cell: it lights up and its job is read aloud */ cv.onpointerdown = (e) => { const r = cv.getBoundingClientRect(), X = (e.clientX - r.left) * cv.width / r.width, Y = (e.clientY - r.top) * cv.height / r.height; let best: Org | null = null, bd = 1e9; for (const s of kspots) { const q = Math.hypot(s.x - X, s.y - Y) - s.r; if (q < 24 && q < bd) { bd = q; best = s.o; } } if (best) { khl = best; au.sfx.ui(); readAloud(`${ORG[best].name}. ${ORG[best].job}`); } };
    el.querySelectorAll<HTMLButtonElement>('.kfit-o').forEach((b) => { b.onclick = () => { const o = b.dataset.b as Org; if (!d.build(o)) { au.sfx.snap(); return; } d.evs = d.evs.filter((e) => e.k !== 'built'); au.sfx.organ(d.olv(o)); pop = { o, t0: performance.now() }; khl = o; readAloud(`${ORG[o].name}. ${ORG[o].job}`);
      b.classList.remove('done'); void b.offsetWidth; b.classList.add('done'); el.querySelectorAll<HTMLButtonElement>('.kfit-o').forEach((q) => { const ok = d.can(q.dataset.b as Org).ok; q.classList.toggle('gone', !ok); q.disabled = !ok; }); }; });
    const frame = () => { if (!cv.isConnected) return; const now = performance.now(), s = (now - t0) / 1000, popT = 0.7, on = s >= popT, k = on ? Math.min(1, (s - popT) / 0.5) : 0, pk = pop ? (now - pop.t0) / 700 : 1;
      x.clearRect(0, 0, 560, 560); const bounce = (on ? 1 + 0.18 * Math.sin(k * Math.PI) * (1 - k * 0.5) : 1) * (pk < 1 ? 1 + 0.06 * Math.sin(pk * Math.PI) : 1), n = d.cells;
      x.save(); x.translate(C, C); x.scale(bounce, bounce); x.translate(-C, -C); v.spots = []; v.hl = khl; v.mini(d, on ? after : before, lvs, C, n > 1 ? C - 60 : C, n > 1 ? 108 : 168, n, { org: d.org, guests: d.guests }); kspots = v.spots; v.spots = null; x.restore();
      if (pop && pk < 1) { const sp = kspots.find((q) => q.o === pop!.o); popFx(x, sp?.x ?? C, sp?.y ?? C, Math.max(16, sp?.r ?? 30), pk, ORG[pop.o].color); } else pop = null;
      if (on && k < 1 && k0) { x.save(); x.globalAlpha = 1 - k; x.strokeStyle = '#fff3c0'; x.lineWidth = 18 * (1 - k) + 2; x.beginPath(); x.arc(C, C, 160 + 120 * k, 0, Math.PI * 2); x.stroke(); x.restore(); }
      requestAnimationFrame(frame); };
    frame();
    (el.querySelector('#dg-on') as HTMLButtonElement).onclick = () => { const cells = d.cells; d.autoFit(); if (d.cells === cells) dview!.leave(d, ['Your sister']); ui.classList.remove('kfit-on'); deepHide(); newOrgFilms(d, had); };
  });
}
/** The few words for each part on its button (its whole sentence comes on pointing at it). */
/** Round 156: what each new gene past the first in a division costs, in building stuff; round 157: and a new shape. */
const GENE_COST = 1, FORM_COST = 2;
const PART_SHORT: Partial<Record<DeepPart, string>> = { jet: 'A dash that jets far', zap: 'Stun what bites you', lure: 'Bait food to you', cilia: 'Swim any way, turn on the spot', whip: 'Fastest, but turns wide', pseudo: 'Wrap and swallow big cells', eyespot: 'See big hunters coming', vacuole: 'Heal by yourself', darts: 'Fire poison darts', shell: 'Bites do half; heavy', tricho: 'Stop a bite, stun the biter', rays: 'Food sticks to you; slower', taste: 'Arrows to genes you need', veil: 'Cling to giants and digest them', mouth: 'Each meal counts more', gas: 'Faster; the current takes you', symb: 'Fed by light; meals count less', glow: 'Flash at a bite; you are seen', heat: 'Seeps feed, not burn; stiff elsewhere' };
function fitScreen(d: Deep) {
  if (KIDS) { kidsFit(d); return; }
  css59('dv-css', DV_CSS); const had = orgsHad(d); /* Dec 23 2026: what is new when it closes gets its film */
  const all = d.unlocked, lvs = Object.fromEntries(all.map((k) => [k, d.ulv[k]!])) as Partial<Record<DeepPart, number>>, src = (k: DeepPart) => SOURCE[(Object.keys(SOURCE) as Kind[]).find((q) => SOURCE[q]!.gives.includes(k))!]!;
  const sel = new Set<DeepPart>(all.filter((k) => d.has.has(k))); let colony = d.cells < 6; const room = () => d.room + (colony ? 2 : 0);
  /* round 156 (the stand-in: "At each ... division (cell), you place parts into slots on the creature ... Every part takes space, costs DNA"): each gene has its place on the cell (front, rear, skin, inside: slots.ts), each place holds so many; one new gene a division is free, each more costs a building stuff */
  css59('sl-css', SLOT_CSS); /* round 157: the cell's shape, chosen on its own tab; a change costs FORM_COST building stuff */ let form: CellForm = d.form; const formCost = () => form !== d.form ? FORM_COST : 0; const cells = () => d.cells + (colony ? 1 : 0), slotFull = (k: DeepPart) => cellCount([...sel].filter((q) => !rivals(k).includes(q)))[CELL_SLOT[k]] >= cellCap(cells(), form)[CELL_SLOT[k]], wore = new Set(d.has), geneCost = () => Math.max(0, [...sel].filter((k) => !wore.has(k)).length - 1) * GENE_COST + formCost();
  for (const k of d.fresh) if (k !== 'cilia' || d.olv('centri') >= 2) if (sel.size < room() && !rivals(k).some((x) => sel.has(x)) && !slotFull(k) && geneCost() + GENE_COST <= d.mat) sel.add(k);
  const built: Org[] = [], locked = (Object.keys(SOURCE) as Kind[]).map((q) => ({ q, n: d.next(q) })).filter(({ n }) => n && !d.ulv[n.k]);
  const told = toldOrg.get(d) ?? new Set<Org>(); toldOrg.set(d, told);
  const head = d.div <= 4 ? `The cell divides: ${d.div} of ${d.divs}` : `The cell divides: ${d.div}`;
  const orgChip = (o: OrgDef) => `<div class="dv-chip org" data-o="${o.key}" style="--c:${o.color}"><canvas data-oi="${o.key}" width="92" height="92"></canvas><span class="dv-t"><b>${o.name}</b><span class="dv-pips"></span><small>${o.short}</small></span><span class="dv-cost"></span><button class="dv-u" data-u="${o.key}" title="Take back" hidden>↶</button></div>`;
  const partChip = (k: DeepPart) => `<button class="dv-chip part" data-k="${k}"><canvas width="92" height="92"></canvas><span class="dv-t"><b>${cellPart(k, d.ulv[k])}</b><small><i class="dv-slot" style="color:${CELL_SLOTS.find((q) => q.key === CELL_SLOT[k])!.col}">${CELL_SLOTS.find((q) => q.key === CELL_SLOT[k])!.name}</i> ${PART_SHORT[k] ?? ''}</small>${d.fresh.includes(k) ? '<i class="new">NEW</i>' : ''}</span><span class="dv-cost"></span></button>`;
  const lockChip = ({ q, n }: { q: Kind; n: ReturnType<Deep['next']> }) => `<div class="dv-chip locked" data-l="${n!.k}"><canvas width="92" height="92"></canvas><span class="dv-t"><b>${cellPart(n!.k)}</b><small>Eat ${n!.left} more ${n!.left === 1 ? SOURCE[q]!.name : SOURCE[q]!.many}</small></span></div>`;
  const formChip = (f: FormDef) => `<button class="dv-chip form" data-f="${f.key}"><canvas width="92" height="92"></canvas><span class="dv-t"><b>${f.name}</b><small>${f.does}</small></span><span class="dv-cost"></span></button>`;
  const parts = [...all.map(partChip), ...locked.slice(0, Math.max(0, 10 - all.length)).map(lockChip)], ph = Math.ceil(parts.length / 2);
  const ORG_L = ORGS.slice(0, 5), ORG_R = ORGS.slice(5);
  deepShow(`<div class="dv"><div class="dv-top"><h2>${head}</h2><span class="dv-stuff" title="Building stuff, from what you ate">${'<i class="dv-hex"></i>'}<span id="fit-mat"></span> <small>building stuff</small></span></div>
    <nav class="dv-tabs"><button data-tab="org" class="on">Organelles</button><button data-tab="parts">Parts <span id="fit-room"></span>${d.fresh.length ? '<i class="dot"></i>' : ''}</button><button data-tab="col">Colony <span id="fit-colpips"></span></button><button data-tab="shape">Shape</button></nav>
    <div class="dv-main"><div class="dv-col l" data-for="org">${ORG_L.map(orgChip).join('')}</div><div class="dv-col l" data-for="parts" hidden>${parts.slice(0, ph).join('')}${all.length ? '' : '<div class="dv-say">No parts yet: eat other cells for their genes.</div>'}</div><div class="dv-col l" data-for="shape" hidden>${CELL_FORMS.slice(0, 3).map(formChip).join('')}</div><div class="dv-col l" data-for="col" hidden><button class="dv-chip dv-big" id="fit-keep"><b>Keep her</b><small>Stay together: room for two more parts, two more lives</small></button></div>
      <div class="dv-stage"><canvas id="fit-cv" width="520" height="520"></canvas><div class="dv-say" id="fit-say"></div></div>
      <div class="dv-col r" data-for="org">${ORG_R.map(orgChip).join('')}</div><div class="dv-col r" data-for="parts" hidden>${parts.slice(ph).join('')}</div><div class="dv-col r" data-for="shape" hidden>${CELL_FORMS.slice(3).map(formChip).join('')}</div><div class="dv-col r" data-for="col" hidden><button class="dv-chip dv-big" id="fit-go"><b>Let her go</b><small>Faster alone, but no colony</small></button></div></div>
    <nav class="dv-go"><button id="dg-on" class="main">Divide</button></nav></div>`, (el) => { bodyBtn(el); /* round 154 */
    el.classList.add('dv-on'); dui().classList.add('dv-on'); drawIcons(el);
    const water = (x: CanvasRenderingContext2D, w: number, h = w) => { const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7); g.addColorStop(0, '#1a5a64'); g.addColorStop(1, '#04161d'); x.fillStyle = g; x.fillRect(0, 0, w, h); };
    const cv = el.querySelector('#fit-cv') as HTMLCanvasElement, x = cv.getContext('2d')!, v = new DeepView(cv, x), C = 260;
    el.querySelectorAll<HTMLElement>('[data-k], [data-l]').forEach((b) => { const k = (b.dataset.k ?? b.dataset.l) as DeepPart, m = b.querySelector('canvas')!, mx = m.getContext('2d')!, mv = new DeepView(m, mx); water(mx, 92); mv.mini(d, new Set([k]), { [k]: b.dataset.l ? 1 : lvs[k] }, 46, 46, 25); });
    let tab: 'org' | 'parts' | 'col' | 'shape' = 'org', hover: Org | null = null, hoverK: DeepPart | null = null, spots: { o: Org; x: number; y: number; r: number }[] = [], pop: { o: Org | null; t0: number; col: string } | null = null;
    const sayEl = $('fit-say'), touch = touchFirst() /* round 76: Click on a computer, Tap on a touch screen */, idle = () => tab === 'org' ? (touch ? 'Tap an organelle to grow it.' : 'Click an organelle to grow it.') : tab === 'parts' ? (touch ? 'Tap a part to put it on or take it off.' : 'Click a part to put it on or take it off.') : `<b>${COLONY_GOAL} cells bring a mate: the first sex.</b> A hard bite can knock one loose.`;
    /* round 78: the box keeps one size (Dec 23: so nothing moves), and what does not fit in it is set smaller, never cut off */ const fitSay = () => { let r = 0.98; sayEl.style.fontSize = ''; while (sayEl.scrollHeight > sayEl.clientHeight + 1 && r > 0.78) { r -= 0.04; sayEl.style.fontSize = r + 'rem'; } };
    /* round 78 (his "the screen doesn't say what the nucleus and mitochondria do in play"): what it does in play first, under its name, then what it is */ const say = (o: Org | null, read = false) => { const D = o ? ORG[o] : null, L = o ? d.olv(o) : 0; sayEl.innerHTML = D ? `<b>${D.name}</b>${L < 3 ? `<em>Next: ${D.does[L]}</em>` : ' '}${D.job}` : idle(); fitSay(); if (D && read) readAloud(`${D.name}. ${D.job}`); };
    const sayPart = (k: DeepPart | null) => { if (!k && (tab === 'parts' || tab === 'shape')) { slotsUi(); return; } sayEl.innerHTML = k ? `${pills(k)}<b>${cellPart(k, d.ulv[k])}</b> ${partDoes(k, d.ulv[k])}${CELL_TO[k] ? `<em>In the animal: ${PART[CELL_TO[k] as PartKey].name.toLowerCase()}. Genes from ${src(k).many}.</em>` : ''}` : idle(); fitSay(); };
    const pips = (L: number) => [1, 2, 3].map((i) => `<i class="${i <= L ? 'on' : ''}"></i>`).join('');
    /* round 156: on the Parts tab the caption carries the places (how full each is, lit for the part pointed at) and the pairs: the screen has no room for more */
    const pills = (k: DeepPart | null) => slotPills(CELL_SLOTS, cellCount(sel), cellCap(cells(), form), new Set(k ? [CELL_SLOT[k]] : [])), kline = (k: DeepPart | null) => famLine(famRows('cell', new Set(k ? [...sel, k] : sel), form, (q) => cellPart(q as DeepPart), (b) => FORM_WORDS[b] ?? b)) /* round 162 */ + kitLine(cellKits(CELL_KITS, new Set(k ? [...sel, k] : sel), (q) => cellPart(q))), gcLine = () => { const gc = geneCost(); return gc ? ` <em>These new genes cost ${gc} building stuff.</em>` : ''; };
    const slotsUi = () => { if ((tab === 'parts' || tab === 'shape') && !hoverK) { sayEl.innerHTML = pills(null) + kline(null) + (gcLine() || '<span class="sl-kline">One new gene a division is free; each more costs a building stuff.</span>'); fitSay(); } };
    const refresh = () => { $('fit-mat').textContent = String(Math.floor(d.mat - geneCost())); $('fit-room').textContent = `${sel.size}/${room()}`; slotsUi();
      const cells = d.cells + (colony ? 1 : 0); $('fit-colpips').textContent = `${Math.min(cells, COLONY_GOAL)}/${COLONY_GOAL}`;
      el.querySelectorAll<HTMLElement>('.dv-chip.org').forEach((ch) => { const o = ch.dataset.o as Org, L = d.olv(o), cn = d.can(o), cost = ch.querySelector('.dv-cost')!; ch.querySelector('.dv-pips')!.innerHTML = pips(L);
        ch.classList.toggle('can', cn.ok); ch.classList.toggle('top', L >= 3); ch.classList.toggle('poor', !cn.ok && /building stuff/.test(cn.why)); ch.classList.toggle('shut', !cn.ok && L < 3 && !/building stuff/.test(cn.why)); ch.classList.toggle('hl', hover === o);
        cost.innerHTML = L >= 3 ? 'Full' : cn.ok || /building stuff/.test(cn.why) ? `${d.cost(o)}<i class="dv-hex"></i>` : whyShort(cn.why); (ch.querySelector('.dv-u') as HTMLElement).hidden = !built.includes(o); });
      el.querySelectorAll<HTMLElement>('.dv-chip.part').forEach((b) => b.classList.toggle('on', sel.has(b.dataset.k as DeepPart)));
      el.querySelectorAll<HTMLElement>('.dv-chip.form').forEach((b) => { b.classList.toggle('on', b.dataset.f === form); b.querySelector('.dv-cost')!.innerHTML = b.dataset.f === d.form ? 'Yours' : `${FORM_COST}<i class="dv-hex"></i>`; });
      $('fit-keep').classList.toggle('on', colony); $('fit-go').classList.toggle('on', !colony); ($('fit-keep') as HTMLButtonElement).disabled = d.cells >= 6; };
    const shake = (n: Element) => { n.classList.remove('no', 'shake'); void (n as HTMLElement).offsetWidth; n.classList.add(n.tagName === 'BUTTON' && n.closest('.dv-tabs') ? 'shake' : 'no'); };
    const grow = (o: Org) => { const ch = el.querySelector(`.dv-chip.org[data-o="${o}"]`)!; if (!d.build(o)) { shake(ch); sayEl.innerHTML = `<b>${ORG[o].name}</b> ${d.can(o).why}.`; au.sfx.snap(); return; }
      built.push(o); d.evs = d.evs.filter((e) => e.k !== 'built'); au.sfx.organ(d.olv(o)); pop = { o, t0: performance.now(), col: ORG[o].color }; hover = o; say(o, !told.has(o)); told.add(o); ch.classList.remove('pop'); void (ch as HTMLElement).offsetWidth; ch.classList.add('pop'); refresh(); };
    const setTab = (t: typeof tab) => { tab = t; el.querySelectorAll<HTMLElement>('[data-for]').forEach((c) => { c.hidden = c.dataset.for !== t; }); el.querySelectorAll<HTMLElement>('.dv-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t)); hover = null; hoverK = null; say(null); slotsUi(); };
    el.querySelectorAll<HTMLButtonElement>('.dv-tabs button').forEach((b) => { b.onclick = () => { au.sfx.ui(); setTab(b.dataset.tab as typeof tab); }; });
    const at = (e: PointerEvent) => { const r = cv.getBoundingClientRect(), X = (e.clientX - r.left) * cv.width / r.width, Y = (e.clientY - r.top) * cv.height / r.height; let best: Org | null = null, bd = 1e9; for (const s of spots) { const q = Math.hypot(s.x - X, s.y - Y) - s.r; if (q < 16 && q < bd) { bd = q; best = s.o; } } return best; };
    cv.onpointermove = (e) => { const o = at(e); if (o !== hover) { hover = o; say(o); refresh(); } }; cv.onpointerleave = () => { if (hover) { hover = null; say(null); refresh(); } };
    cv.onpointerdown = (e) => { const o = at(e); if (!o) return; if (tab !== 'org') setTab('org'); hover = o; if (d.can(o).ok) grow(o); else { say(o, true); refresh(); } };
    el.querySelectorAll<HTMLElement>('.dv-chip.org').forEach((ch) => { const o = ch.dataset.o as Org; ch.onpointerenter = () => { hover = o; say(o); refresh(); }; ch.onpointerleave = () => { if (hover === o) { hover = null; say(null); refresh(); } };
      ch.onclick = (e) => { if ((e.target as HTMLElement).closest('.dv-u')) return; grow(o); }; });
    el.querySelectorAll<HTMLButtonElement>('.dv-u').forEach((b) => { b.onclick = () => { const o = b.dataset.u as Org; if (ORGS.some((q) => q.need === o && d.olv(q.key) > 0 && d.olv(o) === 1 && built.includes(q.key))) { shake(b.parentElement!); sayEl.textContent = 'Something is built on it: take that back first.'; return; } d.unbuild(o); built.splice(built.lastIndexOf(o), 1); au.sfx.snap(); refresh(); }; });
    el.querySelectorAll<HTMLButtonElement>('.dv-chip.part').forEach((b) => { const k = b.dataset.k as DeepPart; b.onpointerenter = () => { hoverK = k; sayPart(k); }; b.onpointerleave = () => { if (hoverK === k) { hoverK = null; sayPart(null); } };
      b.onclick = () => { if (k === 'cilia' && d.olv('centri') < 2 && !sel.has(k)) { setTab('org'); hover = 'centri'; refresh(); sayEl.innerHTML = '<b>Cilia grow from centrioles.</b> Grow your centrioles to level 2 first.'; shake(el.querySelector('.dv-chip.org[data-o="centri"]')!); return; }
        if (!sel.has(k) && slotFull(k)) { shake(b); sayEl.innerHTML = `<b>Your ${CELL_SLOTS.find((q) => q.key === CELL_SLOT[k])!.name.toLowerCase()} is full.</b> Take a part off it first, or keep your daughter: each cell more makes room.`; au.sfx.snap(); return; }
        if (!sel.has(k) && !wore.has(k) && [...sel].some((q) => !wore.has(q)) && geneCost() + GENE_COST > d.mat) { shake(b); sayEl.innerHTML = `<b>Not enough building stuff.</b> One new gene a division is free; each more costs ${GENE_COST}.`; au.sfx.snap(); return; }
        if (sel.has(k)) sel.delete(k); else if (rivals(k).some((q) => sel.has(q))) { /* round 44: an either/or pair: one swaps for the other */ for (const q of rivals(k)) sel.delete(q); sel.add(k); } else if (sel.size < room()) sel.add(k); else { shake(el.querySelector('.dv-tabs [data-tab="parts"]')!); shake(b); sayEl.innerHTML = '<b>No room.</b> Take a part off, or keep your daughter for two more.'; return; }
        au.sfx.snap(); if (sel.has(k)) { pop = { o: null, t0: performance.now(), col: 'rgba(255,230,140,.9)' }; } refresh(); }; });
    /* round 157: a shape: the cell on the big picture takes it at once; one that would leave a place over-full says which */ el.querySelectorAll<HTMLElement>('.dv-chip.form').forEach((b) => { const f = b.dataset.f as CellForm, F = CELL_FORM[f], m = b.querySelector('canvas')!, mx = m.getContext('2d')!; water(mx, 92); new DeepView(m, mx).mini(d, new Set(), {}, 46, 46, 22, 1, { org: {}, guests: [] }, f);
      const tell = () => { const c0 = cellCap(cells(), d.form), c1 = cellCap(cells(), f), dl = CELL_SLOTS.map((q) => c1[q.key] - c0[q.key] ? `${c1[q.key] > c0[q.key] ? '+' : '−'}${Math.abs(c1[q.key] - c0[q.key])} ${q.name.toLowerCase()}` : '').filter(Boolean); sayEl.innerHTML = `<b>${F.name}</b> ${F.does}<em>${F.science}</em>${dl.length ? ` Places: ${dl.join(', ')}.` : ''}`; fitSay(); };
      b.onpointerenter = tell; b.onpointerleave = () => slotsUi();
      b.onclick = () => { const n = cellCount(sel), cp = cellCap(cells(), f), over = CELL_SLOTS.filter((q) => n[q.key] > cp[q.key]); if (over.length) { shake(b); sayEl.innerHTML = `<b>${F.name}</b> holds fewer genes on the ${over.map((q) => q.name.toLowerCase()).join(' and ')} than you wear there: take one off on the Parts tab first.`; au.sfx.snap(); return; }
        const was = form; form = f; if (geneCost() > d.mat) { form = was; shake(b); sayEl.innerHTML = `<b>Not enough building stuff.</b> A new shape costs ${FORM_COST}.`; au.sfx.snap(); return; } au.sfx.snap(); pop = { o: null, t0: performance.now(), col: 'rgba(184,244,255,.9)' }; refresh(); tell(); }; });
    $('fit-keep').onclick = () => { if (d.cells >= 6) return; colony = true; au.sfx.snap(); pop = { o: null, t0: performance.now(), col: 'rgba(184,244,255,.9)' }; refresh(); }; $('fit-go').onclick = () => { colony = false; while (sel.size > room()) sel.delete([...sel].pop()!); for (const k of [...sel].reverse()) if (cellCount(sel)[CELL_SLOT[k]] > cellCap(cells(), form)[CELL_SLOT[k]]) sel.delete(k); au.sfx.snap(); refresh(); };
    $('fit-keep').onpointerenter = () => { sayEl.innerHTML = `<b>Staying together.</b> ${COLONY.science}`; }; $('fit-keep').onpointerleave = () => say(null);
    const frame = () => { if (!cv.isConnected) return; const now = performance.now(), pk = pop ? (now - pop.t0) / 700 : 1, b = pk < 1 ? 1 + 0.05 * Math.sin(pk * Math.PI) : 1, n = tab === 'col' ? d.cells + (colony ? 1 : 0) : 1;
      water(x, 520); x.save(); x.translate(C, C); x.scale(b, b); x.translate(-C, -C); v.spots = []; v.hl = hover; v.mini(d, sel, lvs, C, n > 1 ? C - 70 : sel.has('whip') ? C - 22 : C, n > 1 ? 96 : 168 / ({ round: 1, rod: 1.3, star: 1.22, flat: 1.25, tail: 1.55 } as Record<CellForm, number>)[form] /* round 157: a long or spiked shape still fits the picture */, n, { org: d.org, guests: d.guests }, form); spots = v.spots; v.spots = null; x.restore();
      /* round 156: the places on the cell, on the Parts tab: front at the top, rear below, skin at the side, inside in the middle */ if ((tab === 'parts' || tab === 'shape') && n === 1) { const R = 168, cy = sel.has('whip') ? C - 22 : C, zs: Zone<CellSlot>[] = [{ key: 'front', x: C, y: cy - R * 0.98, r: 46, lx: 92, ly: 40 }, { key: 'rear', x: C, y: cy + R * 1.12, r: 46, lx: 92, ly: 486 }, { key: 'skin', x: C + R * 0.86, y: cy + 10, r: 42, lx: 440, ly: 40 }, { key: 'inside', x: C - 30, y: cy + 50, r: 46, lx: 440, ly: 486 }] /* round 157: labels off the cell, on leader lines */; drawZones(x, CELL_SLOTS, zs, new Set(hoverK ? [CELL_SLOT[hoverK]] : []), null, cellCount(sel), cellCap(cells(), form), now / 1000); }
      if (pop && pk < 1) { const sp = pop.o ? spots.find((q) => q.o === pop!.o) : null; popFx(x, sp?.x ?? C, sp?.y ?? C, Math.max(18, sp ? sp.r : 60), pk, pop.col); } else pop = null;
      requestAnimationFrame(frame); };
    refresh(); say(null); frame();
    (el.querySelector('#dg-on') as HTMLButtonElement).onclick = () => { au.sfx.part(); if (!colony) dview!.leave(d, ['Your sister']); d.mat = Math.max(0, d.mat - geneCost()); d.form = form; d.apply([...sel], colony); el.classList.remove('dv-on'); dui().classList.remove('dv-on'); deepHide(); newOrgFilms(d, had); };
  });
}
const told48 = new Set<string>(); let loomTold = false;
function deepInput() {
  let dx = 0, dy = 0; if (down.has(keys.up)) dy--; if (down.has(keys.down)) dy++; if (down.has(keys.left)) dx--; if (down.has(keys.right)) dx++; const n = Math.hypot(dx, dy); if (n) { dx /= n; dy /= n; }
  else if (mouse.used) { const r = devicePixelRatio, X = mouse.x * r - scene.cv.width / 2, Y = mouse.y * r - scene.cv.height / 2, d = Math.hypot(X, Y), m = clamp((d - 20) / 150, 0, 1); if (d > 1) { dx = X / d * m; dy = Y / d * m; } }
  if (pad.on && !n) { mouse.used = false; dx = pad.x; dy = pad.y; }
  if (down.has(keys.slow)) { dx *= 0.42; dy *= 0.42; } const dash = dashQ || leftQ || pad.tap || pad.dash; dashQ = leftQ = shockQ = pad.tap = pad.dash = false; return { dx, dy, dash };
}
function deepFrame(dt: number) {
  const x = scene.cv.getContext('2d')!; if (rewT >= 0) { rewT += dt; rewind(x, scene.cv.width, scene.cv.height, rewT); if (rewT > 7.4) pickOrigin(); return; }
  if (!deep) { x.fillStyle = '#020608'; x.fillRect(0, 0, scene.cv.width, scene.cv.height); return; }
  const d = deep; cellKeep(d); /* round 138: the wild organelles this player has open, once per run (none on the children's page) */ if (!wildSet.has(d)) { wildSet.add(d); d.wild.open = wildForce ? [...wildForce] : KIDS || KIDS_CELL ? [] /* round 138: none on any children's page: no new card for small children, so the children's Divide (kidsFit, autoFit) is never offered one to keep unasked */ : wildOpen(cm()); /* round 139: an offer made as the run started (the two deepest waters) was drawn before this list was known: draw it again from the player's own */ if (d.wild.offer && !d.wild.key) d.wild.offer = d.wild.open.length ? wildDraft(d.wild.open) : null; }
  if (!deepCard) {
    for (const e of d.evs) deepHappen(e); d.evs = [];
    /* round 59: a big moment (DeepView.beat): the world runs at a tenth of its speed, nothing steers, and no card opens under it */ if (dview!.beat) { d.step(Math.min(dt, 0.05) * 0.1, { dx: 0, dy: 0, dash: false }); for (const e of d.evs) deepHappen(e); d.evs = []; }
    else if (d.wild.offer && dview!.split <= 0 && !deepAuto) wildScreen(d);
    else if (d.draft && dview!.split <= 0 && !deepAuto) draftScreen(d);
    else if (d.fit && dview!.split <= 0 && !deepAuto) fitScreen(d);
    else if (d.arrive && dview!.split <= 0 && !deepAuto) cellArriveScreen(d) /* round 152: a stop's card */;
    else if (d.placeOffer && dview!.split <= 0 && !deepAuto) placeScreen(d);
    else if (d.lost) { const rec = cellRecord(d, false); deepShow(`${yourCell(d, false, 'Your line has ended')}<p class="lead">${burstBy(d)}${d.water >= 5 ? `In ${WATERS[d.water].name}, one burst ends the run.` : `That was the last copy of your line: ${d.deaths} bursts, in ${WATERS[d.water].name}.`}</p>${d.line ? `<h3 class="ycopen">Your family line</h3>${familyList(d.line, null)}` : ''}<h3 class="ycopen">What it opened</h3>${rec}<nav class="stick"><button id="dg-again" class="main">${d.line ? 'Begin the line again' : 'Another cell run'}</button>${KIDS_CELL ? '' : '<button id="dg-fossil">Fossil record</button><button id="dg-home">Back to the title</button>'}</nav>`, (el) => { el.querySelector<HTMLButtonElement>('#dg-fossil')?.addEventListener('click', () => { au.sfx.ui(); deep = null; deepHide(); openShop('title', 'cell'); }); el.querySelector<HTMLButtonElement>('#dg-again')!.onclick = () => { au.sfx.ui(); deep = null; deepHide(); into(1); }; el.querySelector<HTMLButtonElement>('#dg-home')?.addEventListener('click', () => { deep = null; deepHide(); show('title'); }); yourCellPic(el, d, false); }); }
    else if (d.done && d.stage === 0) deepShow(`<h2>First life: done</h2><p class="lead">You ate purple bacteria, and the third stayed alive inside you. It will become the first mitochondrion, and you a true cell: that is the next stage.</p><nav><button id="dg-next" class="main">Go on: the cell</button><button id="dg-home">Back to the title</button></nav>`, (el) => { (el.querySelector('#dg-next') as HTMLButtonElement).onclick = () => { au.sfx.ui(); d.done = false; d.only = null; deepOnly = null; d.enter(1); d.evs.push({ k: 'divide', stage: 1, n: 0 }); deepHide(); }; (el.querySelector('#dg-home') as HTMLButtonElement).onclick = () => { deep = null; deepHide(); show('title'); }; });
    else if (d.done) { const rk = d.road(); const hand = sim.fromCell([...(d.wild.key ? [d.wild.key] : []), ...d.has] /* round 140: the wild organelle goes on too, first, so it has the room */, d.cells, { ...CELL_TO, ...WILD_TO }, CARRY[d.form].moves /* round 158: the cell's shape becomes the animal's body */), nm = (k: string) => k === 'colony' ? 'Staying together' : k in WILD ? WILD[k as WildKey].name :[...INVENT[0], ...INVENT[1]].find((i) => i.key === k)?.name ?? k, handHtml = `<ul class="hand">${d.form !== 'round' ? `<li>${CARRY[d.form].line.replace(/: /, ': <b>')}</b></li>` : ''}${hand.placed.map(([k, p]) => `<li>${nm(k)} <b>becomes ${PART[p].name.toLowerCase()}</b>, on your first animal</li>`).join('')}${hand.extra ? `<li>${d.cells} cells together <b>become ${hand.extra} more body segment${hand.extra > 1 ? 's' : ''}</b>: more room for parts</li>` : ''}${hand.refund.map(([k, n, why]) => `<li>${nm(k)}: <span class="back">${why}, so ${n} DNA back</span></li>`).join('')}</ul>`; const g = d.guests, count = (k: Guest) => g.filter((q) => q === k).length, dna = Math.round(d.dna), runRec = deepOnly === 1 ? cellRecord(d, true) : ''; const alone = deepOnly === 1 && !KIDS_CELL; deepShow(`${alone ? `${yourCell(d, true, `Cell run ${cm().runs}: done in ${mmss(d.time)}`)}<h3 class="ycopen">What it opened</h3>${runRec}${brag(d)}<h3 class="ycopen">Two become one: the first sex</h3><p class="lead">Each cell gives half its genes (meiosis), and the new cell is a mix of both (fertilisation). Take it on into the Cambrian, and this is what it becomes:</p>${handHtml}` : `<h2>Two become one: the first sex</h2><p class="lead">Each cell gives half its genes (meiosis), and the new cell is a mix of both (fertilisation).</p>${brag(d)}${handHtml}${runRec}`}<div class="picks">${(['mito', 'chloro', 'spiro'] as Guest[]).filter(count).map((k) => `<div><b>${GUEST[k].name}${count(k) > 1 ? ' ×' + count(k) : ''}</b><em>${{ mito: 'In the Cambrian: a little faster, and your breath comes back sooner.', chloro: 'In the Cambrian: you heal faster, and food goes further.', spiro: 'In the Cambrian: you turn faster, and swim a little faster.' }[k]}</em><span>${GUEST[k].science}</span></div>`).join('')}</div>${d.trophy ? `<p class="lead"><b>You brought down the Stentor, and wear its crown.</b> Your first animal starts bigger, and in the first two seas with hunters they smell the Stentor on you and run from you at first. Its body also gave you ${Deep.TROPHY} of this DNA.</p>` : ''}${roadHtml(rk)}<p class="lead">You bring ${dna} DNA with you.</p><nav class="stick">${alone ? '<button id="dg-again" class="main">Another cell run</button><button id="dg-fossil">Fossil record</button><button id="dg-on">Into the Cambrian</button>' : `<button id="dg-on" class="main">Into the Cambrian</button>${deepOnly === 1 && !KIDS_CELL ? '<button id="dg-again">Another cell run</button>' : ''}`}${deepOnly !== null ? '<button id="dg-home">Back to the title</button>' : ''}</nav>`, (el) => { el.querySelector<HTMLButtonElement>('#dg-again')?.addEventListener('click', () => { au.sfx.ui(); deep = null; deepHide(); into(1); }); el.querySelector<HTMLButtonElement>('#dg-fossil')?.addEventListener('click', () => { au.sfx.ui(); deep = null; deepHide(); openShop('title', 'cell'); }); el.querySelector<HTMLButtonElement>('#dg-home')?.addEventListener('click', () => { deep = null; deepHide(); show('title'); }); roadPics(el, rk); bragPics(el); if (alone) yourCellPic(el, d, true); /* round 59: open at the top, on the brag */ requestAnimationFrame(() => { el.scrollTop = 0; }); (el.querySelector('#dg-on') as HTMLButtonElement).onclick = () => { au.sfx.ui(); /* round 58: first the animal, on the road the cell took, in the start picker; then the hand-off */ const finish = () => { const gift = roadGift(plan) ? ROAD_GIFT : 0; cellRoad = null; if (began(sim.me.g).id !== plan) sim.bornAs(plan); const hand = sim.fromCell([...(d.wild.key ? [d.wild.key] : []), ...d.has] /* round 140: the wild organelle goes on too, first, so it has the room */, d.cells, { ...CELL_TO, ...WILD_TO }, CARRY[d.form].moves /* round 161: the shape the card promised was never grown */); if (d.trophy) { sim.stentor(); if (KIDS_CELL) try { localStorage.setItem('armsrace-crown', '1'); } catch {} /* the tablet's Cambrian tile wears it next */ } const traits = legacyTraits(d, hand); if (sim.run) { sim.run.legacy = traits.map((t) => t.key.replace(/^choice:/, '')); const L = sim.run.line161; if (L) { L.traits = traits; L.cell = { form: d.form, strain: STRAIN[d.strain as StrainKey]?.name ?? 'Plain cell', water: WATERS[d.water].name, cells: d.cells, has: [...d.has], guests: [...g] }; } } campNow = null; sim.takeCell(hand); sim.wearCrown(); deepOnly = null; sim.inner = [...g]; sim.dna += dna + gift; sim.sexAt = sim.dna; meta.deep = (meta.deep ?? 0) + 1; keepMeta(); deep = null; deepHide(); write(); const on = () => { show('play'); scene.snap(sim); }, onward = () => { if (seen('a_garden')) on(); else film('a_garden', () => { localStorage.setItem('arms-race.film.a_garden', '1'); on(); }); }; if (KIDS_CELL) onward(); else bridgeScreen(d, traits, onward) /* round 161 */; }; if (KIDS_CELL) { finish(); return; } cellRoad = rk; cellFinish = finish; deepHide(); readPlan = ''; cards(); show('start'); }; }); }
    else if (dview && dview.stop > 0) { /* round 43: a hit-stop (a catch, a kill, a bite): the world holds still, the view still breathes */ dview.stop = Math.max(0, dview.stop - dt); }
    else { deepAcc += dt * speed /* round 54: the test hook freezes the cell stage too, so a recording's own steps are the only ones */; const st = 1 / 60; let n = 0; while (deepAcc >= st && n++ < 8) { deepAcc -= st; d.step(st, deepAuto || (deepDriven && !d.fit && !d.wild.offer && !d.placeOffer) /* round 138: driven, a division waiting for its screen is left to the screen, as a player meets it (the pilot fitted it itself) */ ? deepPilot(d, deepAuto ? 1 : driveCare) : deepInput()); for (const e of d.evs) deepHappen(e); d.evs = []; } }
  }
  dview!.draw(d, deepCard ? 0 : dt);
  if (d.ending > 0) { /* round 39: the last swallow is seen for three seconds before the light takes it */ const k = Math.min(1, d.stage ? d.ending / 2.5 : Math.max(0, (d.ending - 3.2) / 2.3)); x.fillStyle = d.stage ? `rgba(240,255,245,${k * 0.85})` : `rgba(235,215,255,${k * 0.85})`; x.fillRect(0, 0, scene.cv.width, scene.cv.height); }
}
/** What happens in the deep past, shown and said. Round 58 (Collins: "it triggers way too frequently talking about how much DNA I kept,
 *  you are the big one now, etc."): a line only for a moment that matters. Every line goes through DeepView.tell's gate: each kind once a
 *  run (news: a line that says something new each time, such as a count or a name), at least DeepView.GAP s between lines (a warning, must,
 *  only MUST_GAP), and routine events (a meal, a full stomach, a colony cell staying, a better level of a part) say nothing: the screen
 *  shows them. */
const SYN_COL: Record<string, string> = { powerhouse: '#ffd36e', sunengine: '#8ff08a', digestcup: '#ffb35a', ironwall: '#dfefff', /* round 168: the Cambrian's */ ambush: '#ff6a52', breather: '#bfeaff', filtergut: '#9ff08a', fortress: '#ff8a8a', panicjet: '#7fc8ff' };
/** Round 168: a sea giant's reward card, waiting for play to be in front of you. */ let boutWait: Arrival<Sim> | null = null;
function deepHappen(e: DeepEv) {
  if (e.k === 'place') { /* round 145: an arrival card (DeepView.arriveDraw) names the place, what you play with there, its risk and its prize */ if (dview) dview.arrive = { k: e.place, t: 0 }; const P = PLACES[e.place]; readAloud(`${P.name}. ${P.feature}`); return; }
  const sfx = au.sfx, v = dview!, say = (s: string, t: number, o: { k?: string; news?: boolean; must?: boolean; now?: boolean; lit?: 'count' | 'bar' | 'colony'; stale?: () => boolean } = {}) => v.tell(s, t, o); v.hear(e); const dk = ({ outgrow: 'coleps', neckstuck: 'neck', torefree: 'torefree', kill: 'kills', trophy: 'stentor', /* round 138 */ nearmiss: 'near' } as Partial<Record<string, CellDeedKey>>)[e.k]; if (dk && deep && deep.stage === 1) cellDeed(dk);
  switch (e.k) {
    /* round 138: the wild organelles act (src/wild.ts), each once told what it did, the first time */
    case 'wild' as any: break;
    /* round 167: a synergy forms: told once a run, with a ring of its colour round the cell and its effect drawn from then on (DeepView.synFx); kept for the Codex */
    case 'syn': { const y = SYNERGIES.find((x) => x.key === e.key); if (!y) break; const me = deep!.me; v.flashT = Math.max(v.flashT, 0.35); for (let i = 0; i < 3; i++) v.fx.push({ x: me.x, y: me.y, t: i * 0.18, k: 'ring', c: SYN_COL[y.key] ?? '#ffe08a', r: 0 } as never); sfx.grow();
      say(`${y.name}! ${y.does}`, 7, { news: true, must: true } /* round 169: not `now`: the synergy forms in the same moment as the organelle that makes it, and said at once it threw out that organelle's own line ("...the first chloroplast. From now on, light is food." was never said); it waits its turn after it */); if (!KIDS_CELL) { const m = cm(); if (!(m.syn167 ??= []).includes(y.key)) { m.syn167.push(y.key); keepMeta(); } } break; }
    /* Dec 26 2026: an organelle found in the water (deep.ts FIND): what it is, told as it happens; it can be grown from the next division */
    case 'suckheld': sfx.dodge(); say('The tentacles have hold of the cell, and they are hauling it in. Only a hard struggle tears a cell free.', 3.5, { k: 'suckheld', must: true }); break;
    case 'vampup': sfx.ping(1); say('The mat bulges. Something is coming up from underneath.', 2.5, { k: 'vampup' }); break;
    case 'vampgrab': sfx.dodge(); say('A vampire amoeba, Vampyrella. It waits under the mat, and when a cell passes over it, it rises, clamps on, drills a hole and drinks it out. The cells that get away are the ones that thrash.', 6, { k: 'vampgrab', must: true, now: true }); break;
    case 'vampdown': break;
    case 'thrown': sfx.dodge(); say('Thrown out, right beside its mouth.', 2.5, { k: 'thrown' }); break;
    case 'found': sfx.find(); say(FOUND_LINE[e.o as keyof typeof FOUND_LINE], 5, { k: 'found-' + e.o, must: true }); break;
    case 'lash' as any: sfx.ping(1); if (!d1('lash')) say('The thread has caught it. Held off at the thread\'s length, the hunter cannot reach the cell.', 3, { k: 'lash' }); break;
    case 'flash' as any: sfx.ping(0); if ((e as any).n && !d1('flash')) say('A flash of light, and the hunter is blinded. For a few seconds it hunts nothing at all.', 3, { k: 'flash' }); break;
    case 'slime' as any: sfx.dodge(); if (!d1('slime')) say('Slime spreads round the cell. Whatever swims into it slows to a crawl, its mouth gummed shut.', 3, { k: 'slime' }); break;
    case 'plate' as any: sfx.snap(); if (!d1('plate')) say(`A chalk plate takes the bite and breaks away. ${(e as any).n} left; they grow back.`, 3, { k: 'plate' }); break;
    case 'plateback' as any: sfx.find(); break;
    case 'snap' as any: sfx.dash(); if (!d1('snap')) say('The spring band snaps, and the cell is flung clear. It takes a few seconds to stretch again.', 3, { k: 'snap' }); break;
    case 'kill': sfx.eat(5); if (trophyNow) { trophyNow = false; break; } say('Caught from behind, the hunter is eaten. Its insides spill into the water, a feast for whatever gets there first.', 3, { k: 'kill' }); break;
    case 'eat': if (Math.random() < 0.35) sfx.eat(Math.floor(Math.random() * 6)); break;
    case 'hurt': sfx.hurt(); break; case 'shake': sfx.dash(); say('A sudden dash, and the parasite is shaken loose.', 2, { k: 'shake' }); break;
    case 'dying': sfx.die(); say('The membrane bursts. Far from here, a copy of this cell drifts on, with half of what it had.', 5, { k: 'dying', news: true, must: true }); break;
    case 'divide': sfx.grow(); if (e.n > 0 && !deepAuto) dview!.split = SPLIT; if (e.stage === 1 && e.n === 0) { deepShow(`<h2>The first mitochondrion</h2><p class="lead">Every complex cell since, yours included, carries its children. Lynn Margulis argued for it for years against nearly everyone, and was right.</p><p class="lead">Next: the cell, 1,800 million years ago.</p><nav><button id="dg-on" class="main">Go on</button></nav>`, (el) => { (el.querySelector('#dg-on') as HTMLButtonElement).onclick = () => { au.sfx.ui(); deepHide(); }; }); } break;
    /* round 58: the way out opens when the colony is big enough (or, alone, at the last division) */
    /* round 169 */ case 'courting': say('Half won over. The stranger circles closer, tasting the water around the cell.', 5, { k: 'courting', must: true }); break;
    /* round 148: the finale's stages */ case 'fin': say(['A pack of Didinia cuts you off, and a giant circles the stranger.', 'Close enough. Stay by it while it decides, and keep the hunters off.', 'It has chosen you. Join it!'][e.stage - 1], 5, { k: 'fin' + e.stage, must: true, now: e.stage === 3 /* round 169: the first two wait for the line before ("A colony of 5! Your line is ready ..." was thrown out by the first, a second later) */ }); break;
    case 'opened': if (e.colony && !deepAuto) { v.beatGo('colony', { go: () => { sfx.colony(); say(deep?.branches ? `A colony of ${e.cells}! Your line is ready. Now go where your kind gather: one of them will call.` /* round 149: the finale is a place now */ : `A colony of ${e.cells}! A cell of your own kind is coming. Find it and join it: the first sex.`, 5, { k: 'opened', must: true, now: true, lit: 'colony' }); } }); break; } sfx.open(); say(deep?.branches ? 'Your line is ready. Now go where your kind gather: one of them will call, and if the two join, it will be the first sex.' : e.colony ? `A colony of ${e.cells}. And somewhere near, a cell of the same kind is drifting closer. If the two meet and join, it will be the first sex.` : 'Even alone, the line is ready. Somewhere near, a cell of the same kind is drifting closer. If the two meet and join, it will be the first sex.', 5, { k: 'opened', must: true }); break;
    case 'purple': if (e.n === 1) /* round 75 (R62b, the critic: the counter's "1 of 3" against the banner's "2 to go"): the counter's own words, and the counter lit */ say(`Purple bacteria eaten: ${e.n} of ${PURPLES}.`, 3, { k: 'purple', lit: 'count', stale: () => !deep || deep.purples !== e.n /* round 77 */ }); break;
    case 'gene': sfx.part(); break;
    case 'built': break;
    /* round 59: endosymbiosis is a moment, not a card (DeepView.beat 'sym') */ case 'guest': { const g = e.g, line = { mito: deep && deep.olv('mito') === 1 ? ORG_FILM.mito : 'Another bacterium survives inside: one more mitochondrion.', chloro: 'Against the odds, the bacterium lives on inside the cell: the first chloroplast. From now on, light is food.', spiro: 'A spiral bacterium clings on, wriggling at the cell\'s edge.' }[g]; if (deepAuto) { sfx.part(); say(line, 4, { k: 'guest' + g, must: true /* round 169: the story of the cell, never dropped for a lesser line */ }); break; } v.beatGo('sym', { g, go: () => { sfx.sym(); say(line, 4.5, { k: 'guest' + g, must: true, now: true }); } }); } break;
    /* round 59, the stakes: a colony cell knocked loose, taken back, or lost */
    case 'loose': sfx.loose(); v.shake = Math.max(v.shake, 10); say('A bite tears one cell from the colony. She drifts loose, and there is only a moment to take her back.', 4, { k: 'loose', must: true }); break;
    case 'rejoin': sfx.rejoin(); if (deep) v.payoff(deep.me); break;
    case 'lostcell': sfx.lost(); say('She drifts off into the dark. The colony is one cell smaller.', 4, { k: 'lostcell', must: true }); break;
    /* round 59: cilia, after the whip: a moment */ case 'ciliagot': if (deepAuto) break; v.beatGo('cilia', { whip: e.whip, go: () => { sfx.cilia(); say('Cilia: thousands of tiny oars. Now the cell can turn on the spot.', 4, { k: 'ciliagot', must: true, now: true }); } }); break;
    /* round 58 (Collins: "chloroplast upgrade should only happen when you have cell walls") */
    case 'nochloro': say('That blue-green bacterium could have stayed as a chloroplast, but only in a cell with a wall. Without one, the cell digests it.', 4.5, { k: 'nochloro', must: true }); break;
    case 'chlorolost': say('Without a wall, the chloroplasts could not stay.', 3.5, { k: 'chlorolost' }); break;
    /* round 58 (Collins: "it made me want cilia ... but no idea how to get them") */
    case 'ciliagenes': sfx.find(); say('The genes for cilia are in the cell now. At the next division, the whip could give way to them.', 4.5, { k: 'ciliagenes', must: true }); break;
    case 'merge': if (deepAuto) { sfx.open(); say('The third one did not die. It lives inside you.', 5); break; } /* round 59: the first mitochondrion is a moment; first life's fade to the cell starts as it ends */ v.beatGo('sym', { g: 'mito', go: () => { sfx.sym(); say('The third one did not die. It lives inside you.', 5, { now: true }); }, end: () => { if (deep && deep.stage === 0) deep.ending = Math.max(deep.ending, 3.2); } }); break;
    case 'colony': sfx.open(); break; /* round 58: the colony grows on screen and on the division card; no line */
    /* Round 42: the science said at the moment you do it, once each, in a kid's words */
    case 'vacuole': if (e.first && !dview?.beat) say('Swallowed whole, in a bag of the cell\'s own membrane: a food vacuole. It is not food yet.', 4.5, { k: 'vacuole' }); break;
    case 'digested': if (e.first) say('Digested. Only now does it feed the cell.', 4, { k: 'digested', lit: 'bar' }); break;
    case 'full': break; /* round 58: the help line says it, once (deepdraw cue) */
    case 'loom': say('Something big has noticed the cell.', 3, { k: 'loom' }); break;
    /* round 48 */ case 'carcass': say('A dead animal from the world above has sunk to the mat. Everything is coming to eat it, and the hunters with them.', 5, { k: 'carcass' }); break;
    case 'latch': say(e.on === 'wound' ? 'Inside the wound, the cell feeds from within, hidden from anything far off.' : e.on === 'hunter' ? 'In through its soft back end. The hunter thrashes to throw the cell out, and if it does, its mouth is right there.' : 'In through its mouth. Now it is digested from the inside.', 5, { k: 'latch-' + e.on }); sfx.eat(3); break;
    case 'giant': say('Something enormous is coming.', 3, { k: 'giant', must: true }); break;
    case 'gulped': say('Its mouth very nearly had the cell.', 2.5, { k: 'gulped' }); break;
    /* round 50: the hunter from below, the split under threat, and the payoff. Each division's riser is a different one: its name is news. */
    case 'shadow': say(e.boss ? 'The biggest hunter in this water is rising, right under the cell: a Stentor.' : e.n > 1 ? `Two ${e.name ?? 'hunters'} are coming up, one on each side.` : e.behind ? `Something big is rising behind the cell: a ${e.name ?? 'hunter'}.` : `Something big is coming up from below: a ${e.name ?? 'hunter'}.`, 3, { k: 'shadow-' + (e.name ?? '') + e.n, must: true }); break;
    case 'pinch': say(e.boss ? 'The cell is splitting, with the giant right on it. Its mouth is very close.' : 'The cell is splitting in two, and the hunter is right on it. Its mouth is very close.', 2.5, { k: 'pinch' + e.boss, must: true }); break;
    case 'made': say(e.boss ? 'Two cells now, against the giant, and from behind it is soft.' : 'Two cells now, and the hunter turns to run. From behind, it is soft.', 3, { k: 'made' + e.boss, must: true }); break;
    case 'torn': sfx.eat(3); say('It tore away the other half, and all the food stored in it. Before the cell can split again, it has to eat.', 4, { k: 'torn', news: true, must: true }); break;
    case 'escaped': say('It got away this time.', 2.5, { k: 'escaped' }); break;
    /* round 52 */ case 'lapEnd': say(e.n > 0 ? `${e.n} of them eaten.` : 'They are gone.', 3, { k: 'lapEnd' }); break;
    /* round 54: the turn-arounds, said once a run each */
    case 'feast': setTimeout(() => dview?.tell('Small food everywhere here: a chance to grow back fast.', 3.5, { k: 'feast' }), 2600); break;
    case 'nibbled': sfx.alarm(); say(touchFirst() ? 'The Coleps are nibbling at the cell. A sudden dash shakes them off.' : 'The Coleps are nibbling at the cell. A sudden dash shakes them off.', 4, { k: 'nibbled', must: true }); /* round 76: Click on a computer */ break;
    case 'colshake': if (e.first) say('Shaken off. They need a moment to come back.', 2.5, { k: 'colshake' }); break;
    case 'outgrow': sfx.big(); say('Now the Coleps are the smaller ones, and they scatter.', 3.5, { k: 'outgrow' }); break;
    case 'bossgone': if (e.back) say(`The Stentor gets away, and tears off ${e.cost} DNA. It will be back, and angrier.`, 4, { k: 'bossgone', must: true }); else say('The Stentor is gone for good. No crown this time.', 3.5, { k: 'bossgone2' }); break;
    case 'rematch': sfx.alarm(); say('The Stentor is back, and angrier. Its crown spins up before it feeds, and its foot is where it is weakest.', 4, { k: 'rematch', must: true }); break;
    case 'scatgulp': sfx.eat(Math.min(9, 2 + e.n)); break;
    case 'neckstuck': say('It missed, and now its neck is stretched out, its head unguarded.', 2.2, { k: 'neckstuck', must: true }); break;
    case 'neckbite': sfx.kill(); say('A bite to the head: a big mouthful.', 2.5, { k: 'neckbite' }); break;
    case 'thrash': break;
    case 'torefree': sfx.dash(); say('Torn free. The sun cell pulls its rays in, and for a moment it is soft.', 3, { k: 'torefree', must: true }); break;
    case 'vortex': if (e.first) say('The giant Stentor. It draws the water into its mouth, and everything in the water with it. Its one weak spot is the glowing foot that holds it down.', 4.5, { k: 'vortex', must: true }); else say('Its crown is spinning, and the water is pulling toward its mouth.', 2.2, { k: 'vortexspin', must: true }); break;
    case 'dizzy': say('It is dizzy, and its glowing foot lies open.', 2.2, { k: 'dizzy', must: true }); break;
    case 'closecall': sfx.dodge(); say('Close. The cell slips out of its mouth.', 2.5, { k: 'closecall' }); break;
    case 'trophy': sfx.grow(); trophyNow = true; /* the kill line that follows it in the same step stays quiet */ say(`The Stentor is brought down. Its crown goes to the cell, and ${e.dna} DNA.`, 4, { k: 'trophy', must: true }); break;
    case 'lastpip': sfx.alarm(); say('One life left. One more bite would end the line.', 2.5, { k: 'lastpip', must: true }); break;
    /* round 59: a near miss: two heartbeats as the music drops out for a second, no words (the tablet gets the edge pulse only) */ case 'nearmiss': if (!deepAuto && !deep?.gentle) sfx.near(); break;
    case 'pipsafe': sfx.find(); say('That was close. The line goes on, on its last life.', 3, { k: 'pipsafe' }); break;
    /* round 53: the first of each new hunter you meet is named, with how to beat it */
    case 'meet': { const L: Partial<Record<string, string>> = { lacry: 'A swan cell, Lacrymaria. Its neck stretches out to many times its body\'s length, and the head at the end of it grabs whatever it touches. Its head glows red before it strikes, and it strikes in a straight line.', helio: 'A sun cell. Its stiff rays are sticky, and they hold whatever touches them while the poison works.', coleps: 'A pack of Coleps, each in a barrel of hard plates. Too hard to bite, they nibble at the cell together, like a pack.', didi: 'A Didinium. It is a barrel ringed by two belts of cilia, with a snout at the front that fires poison darts. It hunts the Paramecium above all, and swallows it whole, though its prey can be bigger than itself. Its back end is soft.', suct: 'A suctorian. As a young cell it swam; grown, it settles on a stalk and never moves again. Its tentacles are hollow, tipped with knobs that stick, and through them it sucks its prey dry.' }; const s = L[e.kind]; if (s) say(s, 4, { k: 'meet-' + e.kind, must: true }); break; }
    case 'scar': say('The new daughter carries a scar, from the one that was taken.', 3.5, { k: 'scar' }); break;
    case 'revenge': sfx.eat(3); say(e.boss ? 'The giant is brought down. Now the cell is the biggest thing here, and everything runs from it.' : 'The thing that hunted the cell is food now.', 4, { k: 'revenge' + e.boss }); break;
    case 'grown': { if (grewD !== deep) { grewD = deep; grewFits = new Set(); grewSaid = false; } const names = e.fits.map((k) => SOURCE[k]?.many).filter(Boolean) as string[]; /* the first time; after that only when something new now fits in you */ const fresh = names.filter((n) => !grewFits.has(n)); names.forEach((n) => grewFits.add(n)); if (!grewSaid) { grewSaid = true; say((names.length ? `The cell came out of it bigger. ${names.join(' and ')} fit inside it now.` : 'The cell came out of it bigger.') + ' What swam below it is its size now.', 5, { k: 'grown' }); } else if (fresh.length) say(`${fresh.join(' and ')} fit inside the cell now.`, 3.5, { k: 'grown-' + fresh.join() }); break; }
    case 'fuse': if (deepAuto) { sfx.open(); say('Two cells, one: half of you, half of it.', 4, { k: 'fuse', must: true }); break; } /* round 59: the first sex is the stage's last and biggest moment; the stage's white fade picks up where it ends */ v.beatGo('sex', { go: () => { sfx.sex(); say('Two cells, one: half of you, half of it.', 4, { k: 'fuse', must: true, now: true }); }, end: () => { if (deep) deep.ending = Math.max(deep.ending, 4.6); } }); break;
  }
}
/** Round 58: what the "you came out of it bigger" line has already named, this run. */
let grewFits = new Set<string>(), grewSaid = false, grewD: Deep | null = null;
/** What the ice gave every run: lived-through waves, at best, in any run before. */
function frost() { const n = meta.ice ?? 0, r = sim.run; if (!r) return; if (n >= 1) r.eggs++; if (n >= 2) sim.dna += 40; if (n >= 3) { r.frost = true; sim.me.st = sim.stat(sim.me.g); sim.me.hp = sim.me.st.hp; } if (n >= 5) { const k = (['maw', 'greatarm', 'lenses', 'sieve', 'fluke'] as PartKey[])[Math.floor(Math.random() * 5)]; sim.parts.add(k); } }
function begin() {
  deepOwed = false; asideSaid.clear(); /* round 169 */ giantSaid.clear(); boutN = 0; /* round 170 */ cutTiers.clear(); cutLast = -1e9; cutTier = -1; cut = null; /* round 177: a new line gets its own cutaways */ reelClear(); /* round 176: a new line's clock starts at 0, so the last line's living frames go too */ alive = aliveTold = aliveMe = null; firstTake = true; /* round 174: a new line, a new reel (begin() runs before the cell, so the colony is kept after it) */
  const wild = meta.lines.filter((l) => !l.won && l.tier > 0).slice(0, 6); meta.level = step; keepMeta();
  sim = new Sim(newGenome(plan), diff, firstSite ?? (Object.keys(book).length > 8 ? Math.floor(Math.random() * SITES[0].length) : 0), counted ? newRun(step, opened(meta.feats, meta.batches), wild.length ? wild[Math.floor(Math.random() * wild.length)] : null) : null); frost(); boons(); start158(); if (KIDS_SEA) try { if (localStorage.getItem('armsrace-crown')) { localStorage.removeItem('armsrace-crown'); sim.stentor(); sim.wearCrown(); } } catch {} /* round 55: a crown won on The Cell tile */ sim.populateFood(true); bot = null; queue = []; mine(); fresh = []; freshB = []; deedsAt = { ...meta.deeds }; startsAt = [...meta.starts!]; bookAt = new Set(Object.keys(book)); hinted.clear(); learned.clear(); editor.seen.clear(); scene.tier = -1; scene.sightNow = 300; scene.snap(sim); show('play'); era(0); write(); preload(tierArt(1));
  setTimeout(() => hint('move', 'Your body follows the mouse. Click to dash.'), 3500); setTimeout(() => hint('eat', { meat: 'Touch small animals with your mouth to bite them, then swim through the pieces.', plant: 'Swim through green algae and pale plankton to graze. Mats grow on the sea floor.', both: 'Graze on algae and plankton, or bite small animals and eat the pieces.' }[START[plan].diet]), 11000);
}

// ── Input ────────────────────────────────────────────────────────────────────
cv.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.used = true; });
cv.addEventListener('pointerdown', (e) => { mouse.used = true; mouse.x = e.clientX; mouse.y = e.clientY; if (moment) { skipMoment(); return; } /* round 59 */ if (cutHolds()) { cutSkip(); return; } /* round 177 */ if (replayHolds()) { replaySkip(); return; } /* round 180 */ if (mode === 'deep' && dview?.beat && !deepCard) { dview.beatSkip(); return; } if (e.button === 0) leftQ = mouse.l = true; if (e.button === 2) shockQ = mouse.r = true; });
addEventListener('pointerup', (e) => { if (e.button === 0) mouse.l = false; if (e.button === 2) mouse.r = false; });
$('moment').onpointerdown = () => skipMoment();
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  if (binding) { e.preventDefault(); if (e.code !== 'Escape') bind(binding, e.code); binding = null; settings(); return; }
  if (mode === 'film') { e.preventDefault(); if (!e.repeat) endFilm(); return; }
  if (mode === 'fork' || mode === 'draft') { if (e.code === 'Escape') { over = mode; show('pause'); } return; } if (mode === 'grave') return;
  /* Round 38 (Collins: "esekape while in the game is doing nothing"): the deep past pauses like the sea does, and comes back with its card. */
  /* round 59: a big moment in the cell stage is skipped like a film */ if (mode === 'deep' && dview?.beat && !deepCard && ['Space', 'Enter', keys.dash].includes(e.code)) { e.preventDefault(); if (!e.repeat) dview.beatSkip(); return; }
  if (mode === 'deep' && e.code === 'Escape') { e.preventDefault(); if (!e.repeat) { over = 'deep'; show('pause'); } return; }
  if (mode === 'card') { if (['Escape', 'Space', 'Enter', keys.dash, keys.mate].includes(e.code)) { e.preventDefault(); if (!e.repeat) closeCard(); } return; }
  if (mode === 'ask') { if ([keys.mate, 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); if (!e.repeat) $(document.activeElement === $('a-no') && e.code !== keys.mate ? 'a-no' : 'a-go').click(); } else if (e.code === 'Escape') $('a-no').click(); return; }
  if ((cutHolds() || replayHolds()) && ['Space', 'Enter', keys.dash].includes(e.code)) { e.preventDefault(); if (!e.repeat) { if (rp) replaySkip(); else cutSkip(); } return; } /* round 177: a cutaway is skipped like a film */
  if (moment && ['Escape', 'Space', 'Enter', keys.dash].includes(e.code)) { e.preventDefault(); if (!e.repeat) skipMoment(); return; }
  if (e.code === 'Escape') { if (mode === 'play') show('pause'); else if (mode === 'pause') unpause(); else if (mode === 'log' || mode === 'set' || mode === 'lines') show(before); else if (mode === 'start' && !cellFinish) show('title'); else if (mode === 'camp') show('title'); else if (mode === 'cellstart' && campNow) campScreen(); return; }
  if (e.code === keys.log) { e.preventDefault(); if (mode === 'play') openLog('play'); else if (mode === 'log') show(before); return; }
  if (mode !== 'play' || e.repeat) return; down.add(e.code); if (['up', 'left', 'down', 'right'].some((k) => keys[k as Action] === e.code)) mouse.used = false;
  if (e.code === keys.dash) { e.preventDefault(); dashQ = true; } if (e.code === keys.shock) shockQ = true; if (e.code === keys.mate) callMate(); else if (e.code === keys.spurt) buySpurt() /* round 85: the growth spurt's key */;
});
addEventListener('keyup', (e) => down.delete(e.code)); addEventListener('blur', () => { down.clear(); mouse.l = mouse.r = false; if (mode === 'play' && !bot && !/noblur/.test(location.search)) show('pause'); });
const callMate = () => { if (!sim.mate) sim.call(); };
$('h-mate').onclick = callMate;
function input() {
  let dx = 0, dy = 0; if (down.has(keys.up)) dy--; if (down.has(keys.down)) dy++; if (down.has(keys.left)) dx--; if (down.has(keys.right)) dx++; const n = Math.hypot(dx, dy); if (n) { dx /= n; dy /= n; }
  else if (mouse.used) { const r = devicePixelRatio, p = scene.toWorld(mouse.x * r, mouse.y * r), X = p.x - sim.me.x, Y = p.y - sim.me.y, d = Math.hypot(X, Y), m = clamp((d - 26) / 150, 0, 1); if (d > 1) { dx = X / d * m; dy = Y / d * m; } }
  if (pad.on && !n) { mouse.used = false; dx = pad.x; dy = pad.y; if (pad.dash) dashQ = true; pad.dash = false; }
  const on = binds(sim.me.g), armed = (s: Slot) => Object.values(on).includes(s), use: Slot[] = []; if (armed('l')) { if (leftQ || mouse.l || pad.tap) use.push('l'); } else if (leftQ || pad.tap) dashQ = true; if (shockQ || mouse.r || down.has(keys.shock)) use.push('r'); if (down.has(keys.use1)) use.push('q'); if (down.has(keys.use2)) use.push('x'); if (pad.on) use.push(...pad.use); leftQ = pad.tap = false;
  if (down.has(keys.slow)) { dx *= 0.42; dy *= 0.42; }
  const i = { dx, dy, dash: dashQ, shock: shockQ, use }; dashQ = shockQ = false; return i;
}

// ── What happened ────────────────────────────────────────────────────────────
/** Round 117 (R62d and K2, round 62's critic: the deep-memory card "freezes giant fights"): a fight is on while the giant you have seen is within 1,000 units and not calm (500 if calm), or a hunter within 700 is hunting, coiling or lunging. No card, part moment or deep trip opens over it; they wait until it is over. */
const fighting = () => mode === 'play' && !!sim && sim.deadT <= 0 && (!!sim.terror || sim.boutOn() /* round 169 */ || sim.npcs.some((q) => q.hp > 0 && !q.frozen && ((q.apex && q.seen > 0 && Math.hypot(q.x - sim.me.x, q.y - sim.me.y) < (q.state === 'calm' ? 500 : 1000)) || (q.b.hunts && !q.apex && (q.state === 'hunt' || q.state === 'coil' || q.state === 'lunge') && Math.hypot(q.x - sim.me.x, q.y - sim.me.y) < 700))));
let danger = 0, /** Mouthfuls in a row, for the rising note, and when the last one went down. */ run = 0, ateAt = 0, /** When a kill last slowed the water: a beat, not a habit. */ weighed = 0;
function happen(e: Ev) {
  const sfx = au.sfx, loud = !bot; /* The sea behind the title and the start screen is a bot's: its words would float over the menus. */ /** Round 102: a world x moved left so words about n letters long, centred there, end left of any note on screen (#toasts) at that height */ const offNote = (x: number, y: number, n: number) => { const p = scene.toScreen(x, y), k = cv.getBoundingClientRect().width / cv.width, half = n * 4.6 / k; for (const el of $('toasts').children) { const r = (el as HTMLElement).getBoundingClientRect(), sx = p.x * k, sy = p.y * k; if (sy > r.top - 14 && sy < r.bottom + 14 && sx + half * k > r.left - 8) return x - ((sx + half * k) - (r.left - 8)) / k / scene.z; } return x; }; const say = (x: number, y: number, t: string, c: string, art?: string | HTMLCanvasElement) => { if (loud) scene.text(x, y, t, c, art); }; const S = <K extends keyof typeof sfx>(k: K) => { if (loud) (sfx[k] as () => void)(); };
  switch (e.k) {
    case 'eat': mealAt = sim.time; if (e.food === 'meat' && sim.me.st.hunts && !learned.has('eat')) { learned.add('eat'); if ($('hint').textContent!.startsWith('Touch small animals')) { clearTimeout(hintT); $('hint').classList.remove('on'); } } /* round 113: a biter that has eaten meat has learnt the eat line */ /* round 110 (the round 110 critic, c04): the hungry hint is done once the line eats; left up it reads as an order still to follow */ if ($('hint').classList.contains('on') && $('hint').textContent!.startsWith('Hungry?')) { clearTimeout(hintT); $('hint').classList.remove('on'); } if (loud) { run = performance.now() - ateAt < 900 ? Math.min(9, run + 1) : 0; ateAt = performance.now(); sfx.chew(run); /* round 129: Collins, the eat note sounded comic */ } scene.bits(e.x, e.y, e.food === 'meat' ? '#e08a78' : '#b9dc6a', 5, 70); if (e.row >= 5) { const q = sim.me.spine[12]; scene.bubbles(q.x, q.y, 2); hint('row', 'Keep eating without a pause: you swim faster and get more from every bite.'); } if (e.row === 10) say(sim.me.x, sim.me.y - 46, 'in full flow', '#c9f08a'); /* round 127 (R126a: the critic's "Eaten in this sea" went 3 to 35 and it never saw why): every bite shows, the small ones too (a frond's meat is worth 1); the same picture close by adds up in one word */ ((e.grew ?? 0) >= 0.05 && say(e.x, e.y - 14, '+' + (Math.round(e.grew! * 10) / 10) + ' eaten', '#f4e7b8', /* round 127 (R126a): the picture of what it was */ e.food === 'meat' ? (e.beast ? 'a_' + e.beast : 'f_meat') : e.food === 'algae' ? (e.bad ? 'f_toxic' : 'f_algae') : e.food === 'plankton' ? 'f_plankton' : e.food === 'mat' ? 'f_mat' : undefined) /* Round 105 (R102b, the round 102 critic: 'stray "+2" and "+4.0" numbers floating on the rocks with nothing next to them'): the number names the bar it fills, 'Eaten in this sea' */) /* round 71: the number is what the bite put on 'Eaten in this sea' (diet, mutations, a zoom that adds nothing), so it matches the counter */; break;
    case 'bite': scene.blood(e.x, e.y, e.blood, e.clink ? 1 : 4); /* round 155 (the stand-in: "hooks visibly grab and tear prey") */ if (e.mouth && GRAB.has(e.mouth) && !e.clink) scene.act('hook', e.x, e.y, e.a ?? 0, Math.max(16, sim.me.len * 0.32)); if (e.by === 'you') S(e.clink ? 'clink' : 'bite'); if (e.by === 'arm' && e.n >= 1) say(e.x + (Math.random() - 0.5) * 30, e.y - 18, String(Math.round(e.n)), '#ffd9a0'); if (e.clink) { scene.bits(e.x, e.y, '#fff2c8', 7); hint('shell', 'Its shell turned your bite. Strike from behind, or find a heavier mouth.'); } break;
    case 'firstcatch': /* round 113: the first catch in the first shoal */ momentHold = Math.max(momentHold, performance.now() + 1400); if (loud) { scene.ring(e.x, e.y, 150, '#ffd86a'); scene.ring(e.x, e.y, 80, '#fff4c8'); scene.bits(e.x, e.y, '#ffd86a', 26); slowT = Math.max(slowT, 0.22); say(e.x, e.y - 30, '+' + e.pieces, '#ffd86a'); } break;
    case 'kill': /* round 114 (the round 114 critic, f07: 'It froze the game, and I never saw the bite itself'): in the first sea a kill of yours plays out for 1.8 s, the bite, the spill and its eating, before a species card or a part's moment stops the sea */ if (e.mine && loud && sim.tier === 0 && !e.apex) { cardT = Math.max(cardT, 1.8); momentHold = Math.max(momentHold, performance.now() + 1800); }
      if (e.mine && loud) { const id = e.b.id; if (BEAST[id]) book[id] = (book[id] ?? 0) + 1; } scene.blood(e.x, e.y, e.b.blood, clamp(e.len / 9, 6, 34), e.len * 0.9); scene.bits(e.x, e.y, '#e8d6b0', 12); if (e.mine) { S('kill'); if (e.apex) slowT = 0.4; else if (e.len > sim.me.len * 0.8 && performance.now() - weighed > 4000) { weighed = performance.now(); slowT = Math.max(slowT, 0.12); } if (set.shake) scene.cam.shake = Math.max(scene.cam.shake, clamp(e.len / 22, 2, 16)); if (e.apex) banner(`${e.b.name} is dead`, 'Whatever ruled this water was just eaten by you. You are whole again, and a good deal bigger.', 'kill'); /* round 96 (R94d): drawn as the sea's biggest win (style.css #banner.kill) */ } break;
    case 'part': if (loud) { if (e.from && set.cards) gifts.set(e.from, { part: e.part, lost: e.lost }); else if (performance.now() - partCardAt < 12000 || moment?.part) {
        /* round 136 (real time in the Burgess Shale: after two trophy cards, seven part cards one after another, a new part every 3.5 s as the line ate, ~40 s of the sea under cards): one full card, then for 12 s new parts come as a note in the corner, the way new animals do */
        const P = PART[e.part]; toast(`<canvas width="120" height="120"></canvas><div><small>New part${e.from && BEAST[e.from] ? ', from ' + BEAST[e.from].name : ''}</small><b>${P.name}</b><p>${P.does}${e.lost ? ` Unused too long, your line has lost: ${partName(e.lost).toLowerCase()}.` : ''}</p></div>`, '', (el) => { const x = el.querySelector('canvas')!.getContext('2d')!; x.translate(60, 60); icon(x, e.part, 96); });
      } else moments.push({ part: e.part, lost: e.lost, from: e.from }); } break;
    case 'arm': if (e.part === 'crest' || e.part === 'spinneret') { /* round 156 */ scene.kick[e.part] = 1; scene.act(e.part === 'crest' ? 'flare' : 'snag', e.x, e.y, e.a, e.r, e.to?.[0]); } else if (e.part !== 'guard') scene.blow(e); else { scene.kick.guard = 1; /* round 155 */ if (e.to?.[0]) scene.act('sting', e.x, e.y, e.a, Math.max(14, sim.me.len * 0.22), e.to[0]); } if (loud) sfx.arm(e.part); if (set.shake && !e.npc && ['smash', 'boom', 'ram', 'club'].includes(e.part)) scene.cam.shake = Math.max(scene.cam.shake, 5); break;
    case 'bond': scene.ring(e.x, e.y, e.r, e.color); break;
    case 'scent': hint('scent', e.big > 1 ? 'That much blood carries far. Scavengers are coming for it, and something may follow them.' : 'The blood spreads, and scavengers come to eat. They do not look up while they do.'); if (loud) sfx.ping(0); break;
    case 'rush': S('rush'); if (loud) banner('Stampede', 'Nothing can bite you. Run them down.', 'duo'); if (set.shake) scene.cam.shake = 14; break;
    case 'trample': S('trample'); scene.bits(e.x, e.y, '#d8c49a', 10, 240); scene.star(e.x, e.y, 70, 0.8); if (set.shake) scene.cam.shake = Math.max(scene.cam.shake, 7); break;
    case 'herd': S('log'); hint('herd', 'A grazer has joined you. They keep company with animals that eat no meat, and hide you among them.'); break;
    case 'ping': scene.wave(e.x, e.y, e.a, e.near); if (loud) sfx.ping(e.near); break;
    case 'pong': scene.wave(e.x, e.y, Math.atan2(sim.me.y - e.y, sim.me.x - e.x), 0.6, '#ffe2b0', 250); if (loud) sfx.pong(clamp(1 - Math.hypot(sim.me.x - e.x, sim.me.y - e.y) / 1800, 0, 1)); break;
    case 'feast': S('kill'); scene.blood(e.x, e.y, '#b3202a', 26, 200); say(e.x, e.y - 40, `+${e.dna} DNA`, '#ffe08a'); break;
    case 'loan': S('part'); say(sim.me.x, sim.me.y - 52, `stolen: ${partName(e.part).toLowerCase()}`, '#ffe08a'); break;
    case 'help': S('alarm'); if (loud) banner('Something heard you', 'And it has seen what bit you.'); break;
    case 'again': S('grow'); scene.ring(sim.me.x, sim.me.y, 420, '#f4d8ff'); if (loud) banner('You start over', 'Small again, and alive. That works once in every sea.', 'duo'); break;
    case 'sib': if (loud) { if (e.left) hint('sib', 'Your own brothers and sisters. They want the same thing you do.'); else banner('The last of the clutch', 'There is nobody left in it but you.', 'duo'); } break;
    case 'log': /* round 127 (R126a: "First kill" cards for fronds the critic never knew it had eaten): the kill shows where it happened, the animal and what its first kill paid (a 'log' is always a first kill), before its card */ if (e.x !== undefined && e.dna) say(e.x, e.y! - 40, '+' + e.dna + ' DNA', '#ffd86a', 'a_' + e.b.id); if (!loud || book[e.b.id] > 1) break; S('log'); { const lit = spotlight(e.b); if (lit && set.cards) { queue.push(e.b); if (cardT <= 0) cardT = 0.5; } else { if (lit && !stepBot) au.say('beast_' + e.b.id); } if (!set.cards || !lit) toast(`<canvas width="200" height="120"></canvas><div><small>New in your species book</small><b><i>${e.b.name}</i></b><p>${e.b.note}</p></div>`, '', (el) => { const x = el.querySelector('canvas')!.getContext('2d')!; preload(['a_' + e.b.id]).then(() => portrait(x, e.b, 200, 120)); }); } break;
    case 'hurt': S('hurt'); scene.blood(e.x, e.y, PLAN[sim.me.g.plan].blood, 10, 110); /* round 127 (R126a, the round 126 critic, f33: "I lost 1.5 health and couldn't tell what hit me"): by your animal, what did it (its picture) and what it cost */ { const d = Math.round(e.n * 10) / 10, b = e.b ?? Object.keys(BEAST).find((k) => BEAST[k].name === e.by); say(sim.me.x, sim.me.y - 50, '\u2212' + d, '#ff8a78', e.g ? scene.attacker(e.g, e.sib) : b ? 'a_' + b : e.by === 'toxic algae' ? 'f_toxic' : undefined); /* no new words: the ice, the air and the dead water already say so */ } scene.flash = 1; if (sim.tier === 0 && sim.npcs.some((q) => q.apex && q.b.name === e.by)) scene.struck = 1.3; if (set.shake) scene.cam.shake = 12; break;
    case 'block': S('block'); /* round 155 (the stand-in: "the plates spark when a bite is blocked") */ if (e.hard && e.at) scene.act('spark', e.at.x, e.at.y, Math.atan2(e.at.y - e.y, e.at.x - e.x), Math.max(16, sim.me.len * 0.3)); if (e.why === 'blocked') scene.bits(e.x, e.y, '#fff2c8', 12); say(e.x, e.y - 30, e.why, '#fff2c8'); break;
    case 'coil': hint('coil', 'It glows and draws back before it strikes. Get out of its line, then bite it while it is spent.'); break;
    case 'dodge': S('dodge'); slowT = 0.22; say(e.x, e.y - 44, 'missed you', '#ffe08a'); scene.bubbles(e.x, e.y, 14); break;
    case 'dash': S('dash'); { const t = sim.me.spine[13]; scene.bubbles(t.x, t.y, 9); } break;
    case 'shock': S('shock'); scene.ring(e.x, e.y, e.r, '#bfeaff'); if (set.shake) scene.cam.shake = 8; break;
    case 'die': S('die'); if (loud) { scene.fx = scene.fx.filter((f) => f.kind !== 'text'); scene.hushText = performance.now() + 2600; } if (sim.run && !bot) write(); scene.blood(sim.me.x, sim.me.y, PLAN[sim.me.g.plan].blood, 34, 190); if (loud) banner(e.by[0].toUpperCase() + e.by.slice(1) + ' killed you', (sim.run?.over ? 'It was the last of its line.' : (e.swap ? 'One of your young takes over, right here. No DNA lost.' : 'You had no young left. An egg hatches, far from here.') + (sim.run ? sim.run.eggs ? ` ${sim.run.eggs} ${sim.run.eggs === 1 ? 'egg' : 'eggs'} left.` : ' No eggs left. This is the last one.' : '')) + (e.lost >= 1 ? ` ${Math.round(e.lost)} unspent DNA lost.` : ''), 'bad'); break;
    case 'crown': if (loud && !bot) { scene.flash = 0.6; hint('crown' + sim.tier, e.left ? 'The hunters here smell the Stentor on you. For now they run from you!' : 'The last of the Stentor\u2019s crown: for now the hunters here still run from you.'); } break;
    case 'grow': if (loud && !bot && !stepBot && sim.mark && sim.mark.changes.length && sim.mark.tier === e.tier - 1 && (sim.mark.changes.some((c) => c.part) || choseShown !== sim.mark.tier)) for (const ch of sim.mark.changes) if (ch.part || choseShown !== sim.mark.tier) moments.push({ sea: { sea: sim.mark.sea, before: sim.mark.before, changes: [ch] } });
      S('grow'); preload(DREAD); if (loud) { era(e.tier); write(); } preload(tierArt(Math.min(LAST, e.tier + 1))); break;
    case 'call': S('call'); hint('follow', 'Something answered. Follow the warm light.'); break;
    case 'answer': editor.news = e; break;
    // Round 31: the sea's answer in the water, once a sea: its name and why on the banner, a ring on each animal that carries it.
    case 'answered': if (!bot) { const A = ANSWER[e.key]; banner('The sea answers you: ' + A.now.toLowerCase(), A.why + ' ' + A.beat, 'answer'); S('grow'); for (const p of e.at) scene.ring(p.x, p.y, 160, '#ffb060'); } break;
    case 'fork': if (bot) { sim.go(sim.fork![0]); /* round 152 */ if (sim.run?.arrive !== undefined) { const n = sim.run.map!.nodes[sim.run.arrive]; autoPick(seaArrive(sim, n, seaOf(n).T.title), sim); sim.run.arrive = undefined; } } else if (sim.fork) { write(); if (!sim.run?.draft) {
      /* Round 23: the choice used to cut in 0.26 s after the last bite. Now the moment is swum through first: the sea goes on, the body
         glows, and the line says what happened; then the choice. A save loaded at a choice opens it at once (crossT stays 0). */
      if (mode === 'play' && sim.time > 1) { sim.crossT = 2.6; S('grow'); $('era').classList.remove('go'); clearTimeout(hintT); $('hint').classList.remove('on'); /* Round 37: a sea's hint does not follow you into the next. */ banner('You have outgrown ' + sim.T.title, sim.mark ? (sim.mark.same ? `Your line ${sim.mark.why}, so this sea left it as it was.` /* round 85: was "It left its mark on your line: no change: it already fitted, because already matched the blue water." */ : `It left its mark on your line: ${sim.mark.what}, because ${sim.mark.why}.`) : 'The sea is too small for what you have become.'); scene.ring(sim.me.x, sim.me.y, 420, '#ffe08a'); }
      const open = () => { if (!sim.fork) return; if (sim.crossT > 0 || mode === 'pause') { setTimeout(open, 100); return; } if (mode === 'play') choose(); }; open();
    } } break;
    case 'draft': if (!bot && sim.run?.draft) { write(); drafting(); } break;
    /* round 149 */ case 'shed': if (bot) sim.takeShed(sim.shed?.[0] ?? null); else if (sim.shed) shedding(); break;
    case 'mut': S('part'); if (loud) { scene.ring(sim.me.spine[5].x, sim.me.spine[5].y, 260, '#ffe08a'); if (e.pair) { const p = PAIRS.find((q) => q.key === e.pair)!; S('grow'); banner(p.name, p.does, 'duo'); } } break;
    case 'feat': meta.feats.includes(e.f) || meta.feats.push(e.f); keepMeta(); if (loud && !sim.run!.open.includes(MUTS.find((m) => m.feat === e.f)!.key)) { const m = MUTS.find((m) => m.feat === e.f)!; fresh.push(m.key); S('log'); toast(`${mu(m.key)}<div><small class="how">${FEATS[e.f]}</small><b>${m.name}</b><p>A new mutation. It can turn up from your next line on.</p></div>`, 'gold'); } break;
    case 'egg': if (e.n > 0 && loud) { S('log'); laidAt = performance.now(); say(sim.me.x, sim.me.y - 50, 'an egg in reserve', '#ffe08a'); hint('egg', 'One life more. The first brood in every new sea leaves an egg behind, and an egg is a life.'); } break;
    case 'nofood': if (loud) { /* Round 102 (R98c, the round 98 critic: '"not food for you" floats in grey over the water, and I can\'t tell which animal it means'): it is a piece of food, never an animal: it names the piece, brighter; round 102, its own critic (c04: the longer words ran under a species card): words that would land under a note move left of it */ say(offNote(e.x, e.y - 14, 24), e.y - 14, `${({ algae: 'Algae', plankton: 'Plankton', meat: 'Meat' } as Record<string, string>)[e.what ?? ''] ?? (e.plant ? 'Algae' : 'Meat')}: not food for you`, '#dfeaee'); hint('nofood', e.plant ? 'Your mouth cannot eat algae or plankton: it bites meat. Touch small animals with your mouth, then swim through the pieces.' : 'Your mouth eats only algae, plankton and mats. Leave the animals and graze.'); } break;
    case 'tail': S('block'); if (loud) banner('It got your tail', 'You got away. That works once in every sea.'); break;
    case 'relict': S(e.dead ? 'kill' : 'alarm'); if (loud) banner(e.name, e.dead ? 'You have eaten what you used to be.' : 'A line you lost is still alive in these waters. It has gone wild, and it is hungry.', e.dead ? '' : 'bad'); break;
    case 'extinct': if (loud) { take('end'); const dead = bury(false); setTimeout(() => { if (sim.run?.over === 'lost') epilogue(dead, () => grave(dead)); }, 3400); } break;
    case 'giant': S('alarm'); if (loud && set.shake) scene.cam.shake = 6; break;
    /* round 168: a synergy formed at sea, and the giant at a sea's end */
    case 'syn': { const y = SEA_SYNERGIES.find((x) => x.key === e.key); if (!y) break; S('grow'); for (const r of [160, 260, 360]) scene.ring(e.x, e.y, r, SYN_COL[y.key] ?? '#ffe08a'); if (loud) { banner(`${y.name}!`, `${y.does} ${y.look}`, 'answer'); if (!(meta.syn168 ??= []).includes(y.key)) { meta.syn168.push(y.key); keepMeta(); } } break; }
    case 'bout': if (e.on === 'come') { S('alarm'); if (loud && set.shake) scene.cam.shake = 8; scene.ring(e.x, e.y, 420, '#ff5a3a'); const gid = sim.npcs.find((n) => n.id === sim.bout?.id)?.b.id ?? '', st = STYLE[gid]; /* round 169 (one whole run read as a film: through the fight the narrator read the gentle species cards, "Bradgatia. A lettuce of fronds ..."): the giant is told as it comes, and the cards wait for the fight's end (fighting()) */ if (loud && gid && !giantSaid.has(gid)) { giantSaid.add(gid); au.say('beast_' + gid, 0); } /* round 170: a giant met again in a later sea is not introduced twice */ if (loud) takeGiant = BEAST[gid || sim.giant]?.name ?? 'A giant'; takeGiantId = sim.bout?.id ?? -1; scene.film('giant', 5, 0.6, { x: e.x, y: e.y, mix: 0.5, bars: 0.11 }) /* round 171: the camera pulls back to take in the giant and you, behind a letterbox; you keep control */; if (loud) banner(`${e.name}: the giant of ${sim.T.title}`, `It will not let you leave. ${st ? FIGHTS[st] + ' ' : ''}Kill it and choose a reward, or stay alive near it for ${BOUT.hold} seconds and it gives up.`, 'duo'); }
      else if (e.on === 'won') { S('grow'); scene.ring(e.x, e.y, 500, '#ffd86a'); const id = sim.npcs.find((n) => n.id === sim.bout?.id)?.b.id ?? sim.giant; takeGiant = BEAST[id]?.name ?? takeGiant; takeGiantKind = id; takeGiantId = sim.bout?.id ?? takeGiantId; /* round 174: the fall's frame names the giant */ if (!(meta.bouts168 ??= []).includes(id)) { meta.bouts168.push(id); keepMeta(); } const a = boutCard(sim, id, sim.T.title); if (bot) autoPick(a, sim); else { boutWait = a; if (loud) { readAloud(boutLine(BOUT_WON)); /* round 171 (the stand-in: "a slow-motion beat on the giant's last hit"): the last hit plays at a third of the speed while the camera pushes in on the giant behind a letterbox; its reward waits for the shot */ slowT = 1.5; scene.film('fall', 3.6, 1.75, { x: e.x, y: e.y, mix: 0.85, bars: 0.11 }); /* round 172: a push-in that clearly enlarges the giant */ } } }
      else if (loud) { banner('It gives up', `${e.name} turns away. The way on is open, and you take nothing from it.`); readAloud(boutLine(BOUT_FLED)); } break;
    /* round 142 (Collins: "large meat eating things tied to the bottom and underground worms"): the floor's hunters (lurk.ts), told once each as they happen */
    case 'lurk': if (e.what === 'snap') { if (e.on === 'warn') { S('rumble'); hint('snapstalk', 'A snapstalk rears back. Rooted to the floor, it strikes at anything that swims into its reach. No fossil like it is known: an imagined hunter, built the way sea anemones hunt today.'); say(e.x, e.y, 'rearing', '#ff9a7c'); }
        else if (e.on === 'hit') say(e.x, e.y, 'caught', '#ff9a7c'); else if (e.on === 'miss') say(e.x, e.y, 'missed', '#ffe9a8'); else if (e.on === 'free') say(e.x, e.y, 'free', '#ffe9a8'); }
      else { if (e.on === 'warn') { S('rumble'); hint('ottoia', 'The mud heaves. An Ottoia has tunnelled under the animal, and its spiny throat is coming up. Priapulid worms still hunt this way.'); say(e.x, e.y - 40, 'the mud heaves', '#ff9a7c'); }
        else if (e.on === 'hit') say(e.x, e.y, 'caught from below', '#ff9a7c'); else if (e.on === 'miss') { say(e.x, e.y, 'missed', '#ffe9a8'); hint('ottoia-miss', 'The worm has missed, and hangs out of its hole, spent. For a moment its soft throat can be bitten.'); } else if (e.on === 'bitten') say(e.x, e.y, 'bitten', '#ffe9a8'); }
      break;
    case 'note': if (e.t === 'caught unawares') hint('clean', 'It never saw you. A first bite like that hits twice as hard, and a quick kill leaves more meat.'); say(e.x, e.y, e.t, ['unseen', 'caught unawares', 'free', 'curled up', 'stunned', 'it used to hunt you', 'dash to stampede', 'yours now', 'finished', 'a piece of you swims off', 'the tail is back', 'taken'].includes(e.t) || /^[+x]/.test(e.t) ? '#ffe08a' : '#ff9a7c'); break;
    case 'burst': S('rumble'); scene.bits(e.x, e.y - 10, '#c8a86c', 40, 420); scene.blood(e.x, e.y - 20, '#a08450', 16, 160); if (set.shake) scene.cam.shake = 10; break;
    case 'mate': if (bot || stepBot) { const g = (bot ?? stepBot)!.design(sim); sim.hatch(g); } else { mode = 'edit'; $('hud').hidden = true; document.body.classList.remove('playing'); size2(); editor.begin(sim, (g) => { sim.hatch(g); const pl = planOf(g); if (pl && !(meta.plans ??= []).includes(pl.key)) { meta.plans.push(pl.key); keepMeta(); moments.push({ plan: pl }); } scene.snap(sim); write(); au.sfx.call(); show('play'); last = performance.now(); const on = binds(g), l = (Object.keys(on) as PartKey[]).find((k) => on[k] === 'l'); if (l) hint('left', `${pad.on ? 'A' : 'Left click'} now uses your ${partName(l).toLowerCase()}. Dash with ${pad.on ? 'the right trigger' : label(keys.dash)}.`, 900); else if (Object.keys(on).length) hint('auto', 'Your weapons fire by themselves at what attacks you. In the editor you can put them on buttons.', 900); }); } break;
    case 'runs': hint('runs', 'You are bigger than it now. It is the one that runs.'); if (e.was) hint('was', `${e.b.name} hunted you one sea ago. Now you can hunt it.`); break;
    case 'alarm': S('alarm'); hint('hunt', 'A hunter has seen you. Watch for it to draw back.'); break;
    case 'lost': if (loud) { say(e.x, e.y - 30, e.left ? `one of your young is gone, ${e.left} left` : 'the last of your young is gone', '#ff9a7c'); } break;
    case 'terror': {
      const big = set.shake ? (n: number) => { scene.cam.shake = Math.max(scene.cam.shake, n); } : () => {};
      if (e.on === 'come') { S('dread'); big(7); if (loud) { banner(DREADS[e.what][0], DREADS[e.what][1], 'terror'); hint('how-' + e.what, HOW[e.what], 3200); } }
      else if (e.on === 'warn') { if (e.what === 'stare') { S('look'); if (loud && sim.terror && !sim.terror.n) banner('It is looking', 'Do not move.', 'terror'); } else if (e.what === 'chase') { S('roar'); big(16); } else if (e.what === 'pass') { S('roar'); big(9); } else { S('rumble'); big(9); } }
      else if (e.on === 'strike') { S('slam'); big(22); if (e.what === 'maw') { scene.bits(e.x, FLOOR - 30, '#c8a86c', 70, 620); scene.bubbles(e.x, e.y, 24); } else if (e.what === 'arms') scene.bubbles(e.x, e.y, 34); else if (e.what === 'stare') S('roar'); }
      else if (e.on === 'got') big(26);
      else if (e.on === 'blow') { S('slam'); big(14); scene.ring(e.x, e.y, 160, '#ffd9a0'); if (loud && sim.terror) say(e.x, e.y - 50, e.what === 'pass' ? `riding it ${Math.floor(sim.terror.rode)} of 5` : `${sim.terror.beat} of ${BEATEN[e.what]}`, '#ffd9a0'); }
      else if (e.dna !== undefined && loud) { S('part'); if (e.won) banner('You beat it', `${e.dna} DNA, and something of it is yours.`, 'duo'); else banner(e.clean ? 'It never touched you' : 'You lived through it', `${e.dna} DNA. ${e.clean ? 'Something it shook loose is drifting nearby. ' : ''}${DREADS[e.what][2]}`, 'duo'); }
      break;
    }
    case 'event': if (e.what === 'moult') { S('rumble'); if (loud) banner(`${e.name ?? 'A giant'} is moulting`, 'Out of its old skin it is soft and slow: for a few moments the most open it will ever be. The old skin drifts off with something in it.', 'good'); } else if (e.what === 'slide') { S('rumble'); if (loud) banner('The slope is giving way', 'Swim up.', 'bad'); } else if (loud && e.what === 'carcass') { hint('carcass', 'A carcass is sinking nearby. It may carry something new.'); } else if (loud && e.what === 'school' && sim.tier === 0 && !sim.firstCatch && sim.time < 30 && !sim.me.st.plant) hint('eat', 'Touch small animals with your mouth to bite them, then swim through the pieces.'); /* round 113: the first shoal's line for a biter is the bite, the line it would have had at 11 s */ else if (loud && e.what === 'school') hint('school', sim.me.st.plant ? 'Dash through the pale sparks in a shoal, then sweep back for plankton.' : 'A shoal is passing through. Easy hunting, or good cover.'); break;
    case 'shore': if (loud) { banner('Nothing here is bigger than you', sim.tier === LAST ? 'The way up is open. Swim to the light.' : 'The Cambrian is nearly over. Swim up to the light.'); S('grow'); } break;
    /* round 149: the end of the Cambrian, the sea dying round you (Sim.dusk) */ case 'dusk': if (!loud) break; if (e.on === 'come') { S('dread'); if (set.shake) scene.cam.shake = 12; banner('The sea is dying', 'The end of the Cambrian. The deep water has lost its oxygen and it is rising, and everything starving is coming for you. Hold on.', 'terror'); readAloud('The end of the Cambrian. The deep water has lost its oxygen, and it is rising. Everything that is starving is coming this way.') /* round 169: the dying sea was not narrated */; }
      else if (e.on === 'giant') { S('dread'); banner('The last giant', 'The biggest thing left in the dying sea has found you. Get past it.', 'terror'); readAloud('The biggest thing left in the dying sea has found it.'); } else { S('grow'); banner('The way up is open', 'Swim up to the light, before the dead water reaches you.'); readAloud('Above, the water is still alive. The way up is open.'); } break;
    case 'ice': if (!loud) break; preload(['u_ice']); if (e.on === 'wave') { S('dread'); if (set.shake) scene.cam.shake = 14; banner(e.n === 1 ? 'The ice' : `The ice: wave ${e.n}`, e.n === 1 ? 'The Ordovician is ending. The sea is freezing from above and dying from below, and everything in it is starving. Nothing is meant to live through this. Hold on until the crack opens.' : `Harder than the last. Stay between the ice and the dead water.`, 'terror'); if (e.n === 1) readAloud('The Ordovician is ending. The sea is freezing from above and dying from below. Nothing is meant to live through this.'); }
      else { S('grow'); const had = meta.ice ?? 0; meta.ice = Math.max(had, e.n); keepMeta(); const won = ICE_BOONS.filter((b) => b.n > had && b.n <= e.n); banner('A crack opens in the ice', `You lived through wave ${e.n}. Swim up through it and your line lives on. Or stay for wave ${e.n + 1}${(ICE_BOONS.find((b) => b.n > e.n) ? ': ' + ICE_BOONS.find((b) => b.n > e.n)!.n + ' waves opens ' + ICE_BOONS.find((b) => b.n > e.n)!.name.toLowerCase() + ' for every run' : '')}. The crack closes in 30 seconds.`); for (const b of won) setTimeout(() => toast(`<b>Opened for every run: ${b.name}</b> ${b.does}`, 'good'), 5000); } break;
    case 'end': if (bot) sim.onward(); else { write(); if (e.last && sim.run) { take('end', true); const won = bury(true); film('last', () => epilogue(won, () => grave(won))); } else if (e.last) film('last', () => ending(true)); else ending(false); } break;
  }
}
/** Round 174 (the stand-in: "end each run with a short documentary epilogue ... made from that run's own moments"): a frame of the sea kept
 *  for the line's epilogue (src/reel.ts). Sea shots call it at their height (scene.onPeak); the first sea a moment after it opens; the end
 *  as the line ends. Only a counted line of a player, never the pilot's. */
let takeGiant = '', takeGiantId = -1, takeGiantKind = '', firstTake = false, owed: ('first' | 'sea' | 'giant' | 'fall')[] = [];
/** Round 175 (the stand-in: "compose every epilogue frame around the subject ... hide the floating body pieces and other clutter in kept
 *  frames"): a kept frame is the sea drawn once more, clean (Scene.clean: no torn meat, sparks, rings, words or bars), framed on its subject:
 *  your animal in a sea, the giant at its arrival and its fall; then the sea is drawn again as it was, so the player never sees the clean one. */
const copyCv = (src: HTMLCanvasElement, into?: HTMLCanvasElement | null) => { const o = into && into.width === src.width && into.height === src.height ? into : document.createElement('canvas'); o.width = src.width; o.height = src.height; o.getContext('2d')!.drawImage(src, 0, 0); return o; };
/** Round 176 (the stand-in: "make the kept frames look like the best stills in the game, not cut-down screen grabs"): a frame is aimed at a
 *  box in the sea (its units, not the screen's), and the camera composes it: the sea is drawn once more, clean, on a canvas the frame's own
 *  size (1280x720), the camera on the box's middle, near enough that the box fills it with room (never nearer than `min` of what the player
 *  sees across now, nor farther than a little past it). Then the sea is drawn again as it was, so the player never sees it. */
type Aim = { x: number; y: number; w: number; h: number; min: number };
const aimOf = (pts: { x: number; y: number }[], pad: number, min: number): Aim => { const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y), x = Math.min(...xs) - pad, y = Math.min(...ys) - pad; return { x, y, w: Math.max(...xs) + pad - x, h: Math.max(...ys) + pad - y, min }; };
const aimBoth = (a: Aim, b: Aim, min: number): Aim => { const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y, min }; };
const aimMe = (min: number) => aimOf(sim.me.spine, sim.me.len * 0.22, min);
/** Two subjects in one frame when they fit in about what the player sees across; else the first alone. */
const aimPair = (a: Aim, b: Aim, min: number, see: number): Aim => { const u = aimBoth(a, b, min); return Math.max(u.w * 1.6, u.h * 1.6 * 16 / 9) <= see * 1.05 ? u : a; };
/** The giant of a giant's shot: the one its bout was with (dying, or with its bout already over, as at its fall), by its id. */
const giantNow = () => sim.npcs.find((n) => n.id === takeGiantId || n.id === sim.bout?.id);
/** How much of the sea, across, the player sees in play (a shot's push-in or pull-back left out). */
const seeAcross = () => cv.width * VIEW_H / (Math.max(1, cv.height) * scene.mag * scene.nearNow);
function drawClean(f: () => void, aim?: Aim) {
  const w = scene.words, W0 = cv.width, H0 = cv.height, see = seeAcross(), cx = scene.cam.x, cy = scene.cam.y; scene.clean = true; scene.words = false;
  if (aim) { const vw = clamp(Math.max(aim.w * 1.6, aim.h * 1.6 * 16 / 9, see * aim.min), 200, see * 1.5); cv.width = SHOT_W; cv.height = SHOT_H; scene.frame = { x: aim.x + aim.w / 2, y: aim.y + aim.h / 2, z: SHOT_W / vw }; }
  scene.draw(sim, 0, { still: true });
  try { f(); } finally { scene.frame = null; if (aim) { cv.width = W0; cv.height = H0; } scene.cam.x = cx; scene.cam.y = cy; scene.clean = false; scene.keepMeat = ''; scene.words = w; scene.draw(sim, 0, { still: true }); }
}
/** The line's last living moments, kept while a hunter is near (every 0.75 s of play), each framed on your animal and that hunter: `alive` the
 *  latest, `aliveTold` the latest where the two read as hunter and hunted (round 176, the stand-in: "the killer has to read as the killer ...
 *  side by side, with the killer facing your animal and fully in shot. If they overlap, use the last clean frame where they don't"). */
type Alive = { cv: HTMLCanvasElement; foeName: string; t: number };
/** `aliveMe`: with no hunter near, your animal alone, every 1.5 s, so the line's last frame is never taken after its body is gone. */
let alive: Alive | null = null, aliveTold: Alive | null = null, aliveMe: Alive | null = null, aliveWhy = '';
function watchAlive() {
  if (!sim?.run || bot || stepBot || mode !== 'play' || scene.shot || sim.deadT > 0 || sim.run.over) return;
  const me = sim.me, near = sim.npcs.filter((n) => n.b.hunts && n.hp > 0 && Math.hypot(n.x - me.x, n.y - me.y) < 650).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y));
  /* round 179: your animal alone is kept every 1.5 s whoever is near (it is the frame used when no frame of its killer turned to it will do) */ const due = (q: Alive | null, s: number) => sim.time - (q?.t ?? -9) >= s;
  /* and only with nothing half its size or more over it (the round-179 campaign's last frame had its killer lying across it, turned away) */ /* round 179b (r179-take-7-end-phone.jpg passed with an Ottoia worm across your animal and a snapstalk fanned out behind it: the floor's hunters are not in sim.npcs, so the rule never saw them; and animals fixed to the floor were let through): nor a floor hunter drawn over the box round it, nor an animal fixed to the floor of its length or more that reaches it */
  const lurkIn = (b: { x0: number; y0: number; x1: number; y1: number }) => sim.lurkers.find((L) => { const k = lurkBox(L); return !!k && k.x0 < b.x1 && k.x1 > b.x0 && k.y0 < b.y1 && k.y1 > b.y0; }), mb = pairBox(me, me), meBox = { x0: mb.x0 - me.len * 0.6, y0: mb.y0 - me.len * 0.6, x1: mb.x1 + me.len * 0.6, y1: mb.y1 + me.len * 0.6 };
  const overMe = !!lurkIn(meBox) || sim.npcs.some((o) => o.hp > 0 && (o.b.life !== 'fixed' ? o.len >= me.len * 0.5 : o.len >= me.len) && o.spine.some((q) => me.spine.some((p) => Math.hypot(p.x - q.x, p.y - q.y) < 0.3 * (me.len + o.len))));
  if (due(aliveMe, 1.5) && !overMe) drawClean(() => { aliveMe = { cv: copyCv(cv, aliveMe?.cv), foeName: '', t: sim.time }; }, aimMe(0.45));
  if (!near.length || !due(alive, 0.75)) return;
  /* round 176: and nothing else over your animal (a second hunter on top of it hides whose story it is) */ const over = (o: Sim['npcs'][number]) => o.spine.some((q) => me.spine.some((p) => Math.hypot(p.x - q.x, p.y - q.y) < 0.25 * (me.len + o.len)));
  const hides = (n: Sim['npcs'][number]) => sim.npcs.find((o) => o !== n && o.hp > 0 && o.b.life !== 'fixed' && o.len >= me.len * 0.5 /* small prey drifting by does not hide it */ && over(o));
  /* round 177: a killer much smaller than your animal reads at the bite (readsAsBite), and is framed on its head against your animal's body */ const reads = (n: Sim['npcs'][number]) => smallKiller(me, n) ? readsAsBite(me, n) : readsAsHunt(me, n);
  const aimBite = (n: Sim['npcs'][number]) => { const h0 = n.spine[0], reach = n.len + me.len * 0.22; return aimOf([...n.spine, ...me.spine.filter((p) => Math.hypot(p.x - h0.x, p.y - h0.y) < reach)], n.len * 0.3, 0.12); };
  /* round 178 (the stand-in, of r177-end-phone.jpg: "a red animal overlaps the orange one in the middle, so it's unclear which is yours. Fix that with the same overlap rule"): nor anything a third of your animal's size or more inside the box round the two of them */
  const clutter = (n: Sim['npcs'][number]) => { const b = pairBox(me, n); return sim.npcs.find((o) => o !== n && o.hp > 0 && o.b.life !== 'fixed' && o.len >= me.len * 0.33 && o.spine.some((q) => q.x > b.x0 && q.x < b.x1 && q.y > b.y0 && q.y < b.y1)); };
  /* round 179 (the stand-in, of r178-take-7-end-phone.jpg: "the anomalocaridid points right, away from your red animal ... Your rule says the killer must face your animal, and this frame breaks it. Find out why it passed"): it passed as the 'near' frame, kept of any hunter near with no test at all, used when the 'told' one was over 6 s old (that one was 29 s old). A near frame is now kept only of a hunter turned to your animal, with nothing over it or crowding it. */
  const faces = (n: Sim['npcs'][number]) => smallKiller(me, n) ? readsAsBite(me, n) : facesYou(me, n) && Math.hypot(n.x - me.x, n.y - me.y) < 2 * (me.len + n.len) /* close enough to share a frame as hunter and hunted (a near frame 2.8 s before death was a wide shot of the reef) */;
  const clear = (n: Sim['npcs'][number]) => !hides(n) && !clutter(n) && !lurkIn(pairBox(me, n)) /* round 179b: no floor hunter in the two's box */, told = near.find((n) => reads(n) && clear(n)), n0 = told ?? near.find((n) => faces(n) && clear(n)); aliveWhy = `${sim.time.toFixed(2)} ${near.map((q) => `${q.b.name}:${reads(q) ? 'hunt' : 'no ' + (smallKiller(me, q) ? 'bite' : huntWhy(me, q))}${hides(q) ? '/hid by ' + hides(q)!.b.name : ''}${clutter(q) ? '/crowded by ' + clutter(q)!.b.name : ''}`).join(',')}`; if (!n0) return; const n = n0;
  drawClean(() => { alive = { cv: copyCv(cv, alive?.cv), foeName: n.b.name, t: sim.time }; if (told) aliveTold = { cv: copyCv(cv, aliveTold?.cv), foeName: n.b.name, t: sim.time }; }, smallKiller(me, n) ? aimBite(n) : aimBoth(aimMe(0.4), aimOf(n.spine, n.len * 0.22, 0.4), 0.4));
}
function take(k: 'first' | 'sea' | 'giant' | 'fall' | 'end', won = false) {
  if (!sim?.run || bot || stepBot) return; if (k !== 'end') { owed.push(k); return; } const T = sim.T, old = reelOld.on ? copyCv(cv) : null;
  /* the killer and your animal as hunter and hunted; else the last moment with that hunter near; else your animal's last living frame */
  const by = (sim.killedBy ?? '').toLowerCase(), fresh = (q: Alive | null, s: number) => !!q && sim.time - q.t < s, killer = (q: Alive | null) => !!q && !won && !!q.foeName && by.includes(q.foeName.toLowerCase());
  /* round 179: never another hunter's frame for your death: the killer turned to your animal, recent; else its told frame up to 40 s back; else your animal alone */ const last = fresh(aliveMe, 20) ? aliveMe : null;
  const a = killer(aliveTold) && fresh(aliveTold, 6) ? aliveTold : killer(alive) && fresh(alive, 4) ? alive : killer(aliveTold) && fresh(aliveTold, 40) ? aliveTold : won ? null : last;
  if (a) keepTake('end', a.cv, T.ma, T.title, undefined, old); else drawClean(() => keepTake('end', cv, T.ma, T.title, undefined, old), aimMe(0.45));
  { const e = reel.at(-1); if (e?.k === 'end') e.via = `${a === aliveTold ? 'told' : a === alive ? 'near' : a ? 'last' : 'now'}${a ? ` ${(sim.time - a.t).toFixed(1)} s before` : ''}; by ${sim.killedBy ?? '?'}; told ${aliveTold ? `${aliveTold.foeName} ${(sim.time - aliveTold.t).toFixed(1)} s before` : 'none'}`; }
  if (won) { const e = reel.at(-1); if (e?.k === 'end') e.say = TOLD.endWon[0]; }
}
/** Frames owed by this frame's shots, kept after it is drawn (a shot's height is found inside the drawing). */
function takeOwed() {
  /* round 175: a fallen giant is meat, in slices along where its body was (sim.ts): its fall keeps those slices, by the one that brought it down */ const carcass = () => sim.food.filter((f) => f.kind === 'meat' && f.beast === takeGiantKind);
  if (!owed.length) return; const ks = owed; owed = []; if (!sim?.run) return; const T = sim.T, old = reelOld.on ? copyCv(cv) : null;
  const see = seeAcross();
  for (const k of ks) {
    const g = k === 'giant' || k === 'fall' ? giantNow() : undefined, h = scene.shot, cc = k === 'fall' && !g ? carcass() : [], gA = g ? aimOf(g.spine, g.len * 0.18, 0.5) : undefined;
    const aim = k === 'giant' ? gA ?? (h?.fx !== undefined && h.fy !== undefined ? { x: h.fx - 240, y: h.fy - 160, w: 480, h: 320, min: 0.55 } : aimMe(0.55))
      : k === 'fall' ? (gA ? aimPair(gA, aimMe(0.42), 0.42, see) : cc.length ? aimPair(aimOf(cc, 40, 0.42), aimMe(0.42), 0.42, see) : aimMe(0.42))
      : aimMe(k === 'sea' ? 0.62 : 0.5);
    if (k === 'fall') scene.keepMeat = takeGiantKind;
    drawClean(() => keepTake(k, cv, T.ma, k === 'giant' || k === 'fall' ? takeGiant || T.title : T.title, undefined, old), aim);
  }
}
scene.onPeak = (k) => { if (k === 'sea' || k === 'giant' || k === 'fall') take(k); };
/* Round 177 (the stand-in: "make the live sea feel filmed, not just its stills. When another animal in view makes a kill, flees, or a giant
 * hunts something that isn't you, briefly cut to it like a cutaway in a nature film. Hold the bars and a slow push for 3-4 s, with one narrator
 * line in the same register, then hand control back smoothly. Make it rare, never during your own fight, and skippable"): a cutaway. When the
 * sea is quiet round your animal and a hunter in view (a giant included) is chasing something else, the camera leaves you for that chase:
 * the letterbox, a slow push, the narrator's line (reel.ts CUT); your animal glides, held, and is handed back as the camera comes home. Once a
 * sea at most, not in its first CUT_FIRST s, CUT_GAP s apart; a hunter coming for you, or a key, a click or a tap, ends it at once. */
type Npc177 = Sim['npcs'][number];
const CUT_T = 4.2, CUT_FIRST = 20, CUT_GAP = 45, CUT_BEAT = 1.2, CUT_BARS = 0.11, CUT_PAD = 0.18, HOLD177 = { dx: 0, dy: 0, dash: false, shock: false };
let cutHpSeen = 0, cutHurtAt = -1e9; /* round 178: when your animal was last hurt (a cut that began while it was being hurt ended at its first step) */
let cut: { h: Npc177; p: Npc177; t0: number; see: number; d0: number; hp0: number; out: '' | 'kill' | 'escape'; said: boolean; ended?: string } | null = null, cutTiers = new Set<number>(), cutLast = -1e9, cutLook = 0, cutTier = -1, cutSeaAt = 0, cutN = 0;
const cutLog: { tier: number; t: number; hunter: string; prey: string; giant: boolean; line: string; out?: string; ended?: string; staged?: boolean }[] = [];
/** A hunter that is after you, near: no cutaway, and one under way ends. */
const cutDanger = () => { const me = sim.me; return sim.bout || sim.npcs.some((n) => n.b.hunts && n.hp > 0 && (((n.state === 'hunt' || n.state === 'lunge' || n.state === 'coil') && Math.hypot(n.x - me.x, n.y - me.y) < 420 /* round 178: your own fight, not a hunter's interest from across the water (at 650, in Emu Bay and the Burgess Shale three samples in four were 'danger', and no cut came in 900 s) */) || Math.hypot(n.x - me.x, n.y - me.y) < 200 + n.len * 0.6 /* or right beside you, whatever it is doing */)); };
/** The cutaway holds your animal (it glides) until the camera is on its way home. */
const cutHolds = () => !!cut && scene.shot?.k === 'cut' && scene.shot.t < scene.shot.T * 0.72;
function cutSkip(why = 'skipped') { const s = scene.shot; if (cut && s?.k === 'cut' && s.t < s.T * 0.67) { if (s.t < 0.5 && why !== 'skipped') { cutTiers.delete(sim.tier); cutLast = -1e9; /* round 178: a cut gone in a flash does not use up the sea's one */ } s.t = s.T * 0.67; cut.ended = why; const l = cutLog.at(-1); if (l) l.ended = why; } }
/* Round 178 (the stand-in, of r177-cut-1-phone.jpg: "most of the frame is empty seabed ... Nothing in it is chasing anything"; "make every cutaway
 * frame the hunt the way a nature film would. Hunter and prey must both be fully in shot, well clear of the bars, with the hunter facing its prey.
 * The live camera has to hold that framing for the whole 3-4 s ... If the pair can't be framed ... don't cut away"): the shot is fitted to the box
 * round the two bodies, every frame of it. */
type Bodyish = { len: number; spine: { x: number; y: number }[] };
/** The world box round two bodies: their spines, with a breadth of body round each. */
function pairBox(a: Bodyish, b: Bodyish) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const n of [a, b]) { const r = n.len * 0.3 /* legs, fins and spines reach past the spine (a hunter's legs touched the bar at 0.22) */; for (const q of n.spine) { x0 = Math.min(x0, q.x - r); y0 = Math.min(y0, q.y - r); x1 = Math.max(x1, q.x + r); y1 = Math.max(y1, q.y + r); } } return { x0, y0, x1, y1 }; }
/** How much of the sea, across, holds the box with a margin on every side, between the bars, on this screen's shape (the phone's is wider and lower). */
function pairView(b: ReturnType<typeof pairBox>) { const aspect = cv.width / Math.max(1, cv.height), usable = 1 - 2 * CUT_BARS - 0.04; return Math.max((b.x1 - b.x0) * (1 + 2 * CUT_PAD), (b.y1 - b.y0) * (1 + 2 * CUT_PAD) / usable * aspect, 200); }
/** The hunter turned to its prey (1 straight at it), and how fast it closes on it (world units a second). */
const cutFacing = (h: Npc177, p: Npc177) => Math.cos(Math.atan2(p.y - h.y, p.x - h.x) - h.a);
const cutClosing = (h: Npc177, p: Npc177) => { const dx = p.x - h.x, dy = p.y - h.y, d = Math.max(1, Math.hypot(dx, dy)); return ((h.vx - p.vx) * dx + (h.vy - p.vy) * dy) / d; };
/** Why a chase is not one to cut to ('' when it is): both on the screen now, the hunter turned to its prey and closing on it, the two framable. */
function cutNot(h: Npc177, p: Npc177, staged = false): string {
  const me = sim.me, hw = sim.half, hv = sim.halfV, on = (n: Npc177) => Math.abs(n.x - scene.cam.x) < hw - n.len * 0.3 && Math.abs(n.y - scene.cam.y) < hv - n.len * 0.3;
  if (!staged && (!on(h) || !on(p))) return 'off-screen';
  /* round 179 (the stand-in, of r178-cut-1-phone.jpg: "the only other animal is a tiny shrimp far off at the top right. Nothing says 'chase'"): a prey that reads as one, at least a quarter of the hunter's length, and close ahead of its head */ if (p.len < h.len * 0.25) return 'small-prey'; if (cutGap(h, p) > h.len * 1.2 + p.len * 0.5) return 'prey-far'; if (Math.hypot(h.x - me.x, h.y - me.y) < 300 + h.len * 0.5) return 'beside-you';
  if (cutFacing(h, p) < 0.5) return 'not-facing'; if (cutClosing(h, p) < 8) return 'not-closing';
  /* round 178: close on the hunt: the pair fits in at most 0.7 of the play view, so the cut is a real push-in (at 1.2 views the cut was as wide as play), and your own animal is not in its frame */ const b = pairBox(h, p), vw = pairView(b); if (vw > sim.half * 2 * (staged ? (h.apex ? 1.7 : 1.1) /* round 179: a staged pair is set down as close as it can be; a giant's is bigger than play, and pulled back for as a giant's arrival is (zoom 0.6) */ : 0.7)) return 'too-spread';
  const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, vh = vw * cv.height / Math.max(1, cv.width); if (me.spine.some((q) => Math.abs(q.x - cx) < vw / 2 + me.len * 0.3 && Math.abs(q.y - cy) < vh / 2 + me.len * 0.3)) return 'you-in-frame';
  /* round 179 (the quick proof: a big animal swimming across the front of the hunt): nothing half the hunter's size or more in the frame, and nothing the prey's size over the two */ if (sim.npcs.some((o) => o !== h && o !== p && o.hp > 0 && ((o.b.life !== 'fixed' && o.b.life !== 'crawl' /* the seabed's own crawlers are its floor, not its foreground */ && o.len >= h.len * 0.5 && o.spine.some((q) => Math.abs(q.x - cx) < vw / 2 && Math.abs(q.y - cy) < vh / 2)) || (o.len >= p.len * 0.6 && o.spine.some((q) => q.x > b.x0 - o.len * 0.35 && q.x < b.x1 + o.len * 0.35 && q.y > b.y0 - o.len * 0.35 && q.y < b.y1 + o.len * 0.35 /* its body's breadth, not its spine (a spiny seabed animal stood over the hunter) */))))) return 'crowded';
  return '';
}
/** From the hunter's head to the nearest of its prey's body. */
function cutGap(h: Npc177, p: Npc177) { const q0 = h.spine[0]; let d = 1e9; for (const q of p.spine) d = Math.min(d, Math.hypot(q.x - q0.x, q.y - q0.y)); return d; }
/* Round 179 (the stand-in: "A documentary never waits 300 s and hopes for a chase. It films the chase it knows is coming ... when the sea has been
 * quiet for a while, have the sim start a hunt near your animal but outside its frame. Pick a hunter and a prey of readable size, put them close
 * and closing, and then cut to it"): after CUT_STAGE s of a sea with no chase to cut to, a hunter and a prey a quarter to four fifths its length,
 * both out of sight, are set down past the edge of your view and past the hunter's sight of you, the prey just ahead of its head, the two going
 * away from you; the hunter is given the prey, and peace from you for the cut, and the camera cuts to them. */
const CUT_STAGE = 25; let cutStageNow = false, cutStageWhy = '';
/** Round 179, for a test only (armsrace.seaAt): which of the first seas the next run begins in. */ let firstSite: number | null = null; let cutSpawned = -1;
function cutStage(): { h: Npc177; p: Npc177 } | null {
  const me = sim.me, hw = sim.half, hv = sim.halfV, out = (n: Npc177) => Math.abs(n.x - scene.cam.x) > hw + n.len || Math.abs(n.y - scene.cam.y) > hv + n.len;
  const free = (n: Npc177) => n.hp > 0 && n.b.life !== 'fixed' && !n.line && !n.frozen && !n.move && !(n.caught && n.caught > sim.time) && n.state !== 'lunge' && n.state !== 'coil' && out(n);
  const hunters = sim.npcs.filter((n) => n.b.hunts && free(n) && !(n.apex && (sim.boutOn() || sim.waitsForGiant()))).sort((a, b) => Number(!!a.apex) - Number(!!b.apex) /* a giant only when no other hunter will do */);
  /* none of the sea's hunters about yet (the first sea brings its hunters in later): one of them comes in, out of sight, as the sea brings them */ if (!hunters.some((n) => !n.apex) && sim.T.hunters.length && cutSpawned !== sim.tier /* once a sea: a staging that keeps failing does not fill the sea with hunters */) { cutSpawned = sim.tier; const n = sim.spawn(sim.T.hunters[Math.floor(Math.random() * sim.T.hunters.length)]); if (free(n)) hunters.unshift(n); }
  cutStageWhy = `hunters=${hunters.length}:`;
  for (const h of hunters) {
    const prey = sim.npcs.filter((o) => o !== h && !o.b.hunts && !o.hard && free(o) && o.len >= h.len * 0.3 && o.len < h.len * 0.8).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y));
    const p = prey[0]; if (!p) { cutStageWhy += ` ${h.b.name}:no-prey;`; continue; }
    const side0 = Math.abs(me.vx) > 30 ? Math.sign(me.vx) : Math.random() < 0.5 ? -1 : 1;
    for (let tryN = 0; tryN < 6; tryN++) { const side = tryN % 2 ? -side0 : side0, a = (side > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 0.4, ux = Math.cos(a), uy = Math.sin(a);
    const span = h.len * 1.3 + p.len, far = Math.max(hw + span * 0.6 + 60, 700 + span * 0.5) /* past the screen's edge and the hunter's sight of you */;
    const low = p.b.life === 'crawl' /* a crawler keeps to the seabed, and the hunter comes in just above it */, gap = h.len * 0.5 + h.len * 0.3 + p.len * 0.5, v = 110;
    const cy = low ? p.y : clamp(me.y + (Math.random() - 0.5) * hv * (0.6 + tryN * 0.25) /* each try a little higher or lower */, Math.max(TOP, sim.lid) + 220, FLOOR - 200), hx = me.x + side * far - ux * span * 0.25, hy = low ? p.y - h.len * 0.12 : cy - uy * span * 0.25;
    const keep = [h, p].map((n) => ({ n, o: { x: n.x, y: n.y, a: n.a, vx: n.vx, vy: n.vy, prey: n.prey, state: n.state, t: n.t, peace: n.peace, tx: n.tx, ty: n.ty, from: n.from, mx: n.mx, my: n.my }, sp: n.spine.map((q) => ({ ...q })) }));
    Object.assign(h, { x: hx, y: hy, a, vx: ux * v, vy: uy * v, prey: p, state: 'calm', t: 2, peace: CUT_T + 2, tx: hx + ux * gap, ty: hy + uy * gap }); sim.lay(h);
    Object.assign(p, { x: hx + ux * gap, y: low ? p.y : hy + uy * gap, a: low ? (side > 0 ? 0 : Math.PI) : a, vx: ux * v * 0.4, vy: uy * v * 0.4, state: 'flee', t: 1.5, from: { x: hx, y: hy }, tx: hx + ux * gap * 3, ty: hy + uy * gap * 3 }); sim.lay(p);
    const no = cutNot(h, p, true); if (!no) return { h, p }; if (tryN === 5) cutStageWhy += ` ${h.b.name}>${p.b.name} ${no};`;
    for (const k of keep) { Object.assign(k.n, k.o); k.n.spine = k.sp; } /* not this pair: both back where they were */ }
  }
  return null;
}
function cutFind(): { h: Npc177; p: Npc177 } | null {
  let best: { h: Npc177; p: Npc177 } | null = null, c = -1e9;
  for (const h of sim.npcs) { const p = h.prey; if (!p || p.hp <= 0 || h.hp <= 0 || !h.b.hunts || cutNot(h, p)) continue; const k = cutClosing(h, p); if (k > c) { c = k; best = { h, p }; } }
  return best;
}
function cutSay(k: 'kill' | 'escape' | 'chase') { if (!cut || cut.said) return; cut.said = true; const L = k === 'kill' ? CUT.kill : k === 'escape' ? CUT.escape : cut.h.apex ? CUT.giant : CUT.chase, line = L[cutN++ % L.length]; const l = cutLog.at(-1); if (l) { l.line = line; l.out = k; } readAloud(line, undefined, false, true); }
function watchCut(dt: number) {
  if (cut) { const s = scene.shot; if (!s || s.k !== 'cut') { cut = null; return; } const { h, p } = cut, b = pairBox(h, p), vw = pairView(b);
    /* tracked: the box's middle and its fit, every frame, a slow push only within the margin */ s.fx = (b.x0 + b.x1) / 2; s.fy = (b.y0 + b.y1) / 2; s.zoom = cut.see / vw * (1 + 0.08 * Math.min(1, s.t / s.T));
    /* the payoff: a kill held a beat; an escape said */ if (!cut.out) { if (p.hp <= 0) { cut.out = 'kill'; if (s.t < s.T * 0.67) s.T += CUT_BEAT; cutSay('kill'); } else if (h.prey !== p || Math.hypot(p.x - h.x, p.y - h.y) > cut.d0 * 1.35 + 60) { cut.out = 'escape'; cutSay('escape'); } }
    if (!cut.said && s.t >= 2.4 /* round 178: late enough that a kill or an escape is said as what it is (at 1.6 s both got the chase's line) */) cutSay('chase');
    if (vw > cut.see * 1.5 && !cut.out) cutSkip('drew-apart');
    /* round 178: while the camera is away and your animal cannot be steered, the sea does not take it: hunters near it are held off, as an ink cloud holds them (sim.ts); hurt or a giant's bout, and the cut ends at once (a hunter wandering near ended most cuts at their start) */
    if (scene.shot?.k === 'cut' && s.t < s.T * 0.72) for (const n of sim.npcs) if (n.b.hunts && n.hp > 0 && n !== h && Math.hypot(n.x - sim.me.x, n.y - sim.me.y) < 900) { n.peace = Math.max(n.peace, 0.6); if (n.state === 'hunt' || n.state === 'lunge' || n.state === 'coil') n.state = 'calm'; }
    if (sim.bout) cutSkip('giant-came'); else if (sim.me.hp < cut.hp0) cutSkip('you-hurt'); return; }
  if (!sim?.run || bot || stepBot || mode !== 'play') return; if (sim.tier !== cutTier) { cutTier = sim.tier; cutSeaAt = sim.time; }
  if (sim.me.hp < cutHpSeen - 1e-6) cutHurtAt = sim.time; cutHpSeen = sim.me.hp;
  if ((cutLook -= dt) > 0) return; cutLook = 0.25; if (sim.time - cutHurtAt < 3) return;
  if (moment || scene.shot || heldT > 0 || sim.deadT > 0 || sim.run.over || sim.run.draft || sim.fork || sim.terror || sim.dusk || sim.mate /* round 178: a mate on its way opens the editor, which stopped a cut half-way */ || au.talking() || cutDanger()) return;
  /* round 179: a sea with no hunters but its giant ("Nothing here hunts yet"): its giant comes in out of sight and then straight for your animal, so it is filmed as it comes, on other prey, before it finds you */
  const giantOnly = !sim.T.hunters.length && sim.npcs.some((n) => n.apex && n.hp > 0 && n.state === 'calm' && Math.hypot(n.x - sim.me.x, n.y - sim.me.y) > 800);
  const forced = cutStageNow; if (!forced && (cutTiers.has(sim.tier) || (sim.time - cutSeaAt < CUT_FIRST && !giantOnly) || sim.time - cutLast < CUT_GAP)) return;
  const found = forced ? null : cutFind(), staged = !found && (forced || giantOnly || sim.time - cutSeaAt >= CUT_FIRST + CUT_STAGE), f = found ?? (staged ? cutStage() : null); if (!f) return; cutStageNow = false; const b = pairBox(f.h, f.p);
  cut = { h: f.h, p: f.p, t0: sim.time, see: sim.half * 2 /* the play view across, before the shot */, d0: Math.hypot(f.p.x - f.h.x, f.p.y - f.h.y), hp0: sim.me.hp, out: '', said: false }; cutTiers.add(sim.tier); cutLast = sim.time; cutLog.push({ tier: sim.tier, t: +sim.time.toFixed(1), hunter: f.h.b.name, prey: f.p.b.name, giant: !!f.h.apex, line: '', staged });
  /* a cut, as a film cuts: on the pair at once, not a pan across the sea */ scene.film('cut', CUT_T, cut.see / pairView(b), { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, mix: 1, bars: CUT_BARS, hard: true });
}
/* Round 180 (the stand-in: "film your own animal's big moments the way you now film other animals'. When the player has a narrow escape (lost a
 * lot of health and got away), or kills a species for the first time, replay the last 2-3 s in slow motion once the danger has passed. Use the bars
 * and a tighter framing on the two animals, plus one narrator line about what your animal just did. Keep it rare (no more than one every couple of
 * minutes), skippable, and never while a hunter is still on you"): a replay. The bodies near your animal are kept RING_S seconds back, RING_HZ times a
 * second (the ring: each one's fields and spine). When the moment is over and the water is safe, the sea stops; the kept moments from REPLAY_BEFORE s
 * before it to REPLAY_AFTER s after are put back on those same bodies and drawn again at REPLAY_RATE of their pace, behind the bars, framed as a
 * cutaway frames its pair; then the sea as it is now is put back, and the camera comes home. */
type Spined = { x: number; y: number; len: number; spine: { x: number; y: number }[] };
type Snap = { n: Spined; f: Record<string, unknown>; sp: { x: number; y: number }[] };
type RingFrame = { t: number; me: Snap; npcs: Snap[] };
const RING_HZ = 30, RING_S = 15, REPLAY_GAP = 120, REPLAY_RATE = 0.45, REPLAY_BEFORE = 2.0, REPLAY_AFTER = 0.6, REPLAY_ESCAPE = 0.35 /* of full health lost in 8 s */;
const ring: RingFrame[] = []; let ringAt = -1e9, ringTier = -1;
const snapOf = (n: Spined): Snap => ({ n, f: { ...n }, sp: n.spine.map((q) => ({ x: q.x, y: q.y })) });
const putSnap = (s: Snap) => { Object.assign(s.n, s.f); s.n.spine = s.sp.map((q) => ({ x: q.x, y: q.y })); };
function ringRec() {
  if (sim.tier !== ringTier) { ring.length = 0; ringTier = sim.tier; } if (sim.time - ringAt < 1 / RING_HZ) return; ringAt = sim.time; const me = sim.me;
  ring.push({ t: sim.time, me: snapOf(me), npcs: sim.npcs.filter((n) => Math.abs(n.x - me.x) < 1500 && Math.abs(n.y - me.y) < 1600).map(snapOf) }); while (ring.length && ring[0].t < sim.time - RING_S) ring.shift();
}
const hurtLog: { t: number; n: number }[] = [];
let staged180: Npc177 | null = null; /* round 180, for a test: the animal a staged escape or kill is using */
let rpWant: { kind: 'escape' | 'kill'; t: number; at: number; foe: Spined | null; name: string } | null = null, rpLast = -1e9, rpN = 0;
let rp: { kind: 'escape' | 'kill'; evT: number; foe: Spined | null; frames: RingFrame[]; save: { npcs: Sim['npcs']; snaps: Snap[]; fx: typeof scene.fx }; framed: Spined | null; len: number; T: number; see: number; back: boolean } | null = null;
const replayLog: { tier: number; t: number; kind: string; foe: string; line: string; frames: number; ended?: string; foeFound?: boolean; foeFrames?: number }[] = [];
/** A hurt or a first kill of yours, from happen(): the moment a replay may be owed. */
function replayNote(e: Ev) {
  if (bot || stepBot || !sim.run) return;
  if (e.k === 'hurt') { hurtLog.push({ t: sim.time, n: e.n }); while (hurtLog.length && hurtLog[0].t < sim.time - 8) hurtLog.shift(); const lost = hurtLog.reduce((a, h) => a + h.n, 0);
    if (lost >= sim.me.st.hp * REPLAY_ESCAPE && sim.me.hp > 0) { const foe = e.b ? sim.npcs.filter((n) => n.b.id === e.b && n.hp > 0).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0] ?? null : null; rpWant = { kind: 'escape', t: sim.time, at: rpWant?.kind === 'escape' ? rpWant.at : sim.time, foe: foe ?? (rpWant?.kind === 'escape' ? rpWant.foe : null), name: foe?.b.name ?? (rpWant?.name ?? '') }; } }
  if (e.k === 'kill' && e.mine && !e.apex && !book[e.b.id] && !rpWant /* the first one waiting keeps its place; an escape outranks it */) { const last = ring.at(-1), s = last?.npcs.filter((q) => (q.n as Npc177).b?.id === e.b.id).sort((a, b) => Math.hypot(a.n.x - e.x, a.n.y - e.y) - Math.hypot(b.n.x - e.x, b.n.y - e.y))[0];
    rpWant = { kind: 'kill', t: sim.time, at: sim.time, foe: s?.n ?? null, name: e.b.name }; }
}
const replayHolds = () => !!rp && scene.shot?.k === 'replay';
function replayBack(why = '') { if (!rp || rp.back) return; rp.back = true; for (const s of rp.save.snaps) putSnap(s); sim.npcs = rp.save.npcs; scene.fx = rp.save.fx; const s = scene.shot; if (s?.k === 'replay' && s.t < s.T * 0.67) s.t = s.T * 0.67; if (why) { const l = replayLog.at(-1); if (l) l.ended = why; } }
function replaySkip() { replayBack('skipped'); }
/** Each frame of the main loop while a replay is on: the kept moment for this point of the shot, put on the bodies; or the sea as it is, put back. */
function replayTick() {
  const s = scene.shot; if (!rp) return; if (!s || s.k !== 'replay') { replayBack(); rp = null; return; } if (rp.back) return;
  const held = s.T * 0.67; if (s.t >= held) { replayBack(); return; }
  const rt = rp.frames[0].t + Math.min(rp.len, s.t * REPLAY_RATE); let f = rp.frames[0]; for (const q of rp.frames) { if (q.t <= rt) f = q; else break; }
  const inF = new Set(f.npcs.map((q) => q.n)); for (const q of f.npcs) putSnap(q); putSnap(f.me);
  sim.npcs = [...(f.npcs.map((q) => q.n) as Sim['npcs']), ...rp.save.npcs.filter((n) => !inF.has(n) && !rp!.frames.some((g) => g.npcs.some((q) => q.n === n)))];
  const foe0 = rp.foe && inF.has(rp.foe) ? rp.foe : null, foe = foe0 && pairView(pairBox(sim.me, foe0)) <= rp.see ? foe0 : null /* too far off to share the frame: your animal alone */, b = foe ? pairBox(sim.me, foe) : pairBox(sim.me, sim.me), vw = pairView(b) * (foe ? 1 : 1.6) /* alone, a little room round it */; rp.framed = foe;
  s.fx = (b.x0 + b.x1) / 2; s.fy = (b.y0 + b.y1) / 2; s.zoom = rp.see / vw * (1 + 0.06 * Math.min(1, s.t / held));
}
function watchReplay() {
  if (rp || !rpWant || !sim?.run || bot || stepBot || mode !== 'play') return;
  if (sim.time - rpWant.at > 12 || sim.tier !== ringTier) { rpWant = null; return; } /* the ring keeps 15 s: a moment not shown by then is let go */
  if (moment || scene.shot || heldT > 0 || sim.deadT > 0 || sim.run.over || sim.run.draft || sim.fork || sim.terror || sim.dusk || sim.mate || au.talking() || cutDanger() || sim.time - (hurtLog.at(-1)?.t ?? -9) < 2 || sim.time - rpWant.t < 1.2 || sim.time - rpLast < REPLAY_GAP) return;
  const w = rpWant; rpWant = null; const frames = ring.filter((f) => f.t >= w.t - REPLAY_BEFORE && f.t <= w.t + REPLAY_AFTER); if (frames.length < 20) return;
  const refs = new Set<Spined>([sim.me, ...sim.npcs]); for (const f of frames) for (const q of f.npcs) refs.add(q.n);
  const len = frames.at(-1)!.t - frames[0].t, T = len / REPLAY_RATE / 0.67, see = sim.half * 2;
  rp = { kind: w.kind, evT: w.t, foe: w.foe, frames, save: { npcs: sim.npcs.slice(), snaps: [...refs].map(snapOf), fx: scene.fx }, framed: null, len, T, see, back: false }; scene.fx = [] /* the present's blood and bits are set aside: the replay is before them */; rpLast = sim.time;
  const L = REPLAY[w.kind], line = L[rpN++ % L.length]; replayLog.push({ tier: sim.tier, t: +sim.time.toFixed(1), kind: w.kind, foe: w.name, line, frames: frames.length, foeFound: !!w.foe, foeFrames: frames.filter((f) => f.npcs.some((q) => q.n === w.foe)).length });
  putSnap(frames[0].me); const b = w.foe ? pairBox(sim.me, w.foe) : pairBox(sim.me, sim.me);
  scene.film('replay', T, see / pairView(b), { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, mix: 1, bars: CUT_BARS, hard: true }); replayTick(); readAloud(line, undefined, false, true);
}
/** The epilogue, then `then` (the end screen): how long the line lasted and what it became, on its closing card. */
function epilogue(l: Relict, then: () => void) {
  if (bot || stepBot || !reel.length) { then(); return; } const T = sim.T, from = reel[0].ma, years = from - T.ma, diet = START[plan]?.diet, role = diet === 'meat' ? 'hunter' : diet === 'plant' ? 'grazer' : 'forager';
  const got = [...sim.parts].slice(-3).map((k) => partName(k).toLowerCase()), list = got.length > 1 ? `${got.slice(0, -1).join(', ')} and ${got.at(-1)}` : got[0] ?? '';
  const len = size(sim.cm() * sim.me.g.len), an = /^[aeiou8]/i.test(len) || /^1[18]\b/.test(len) ? 'an' : 'a';
  playReel({ name: l.name, won: !!l.won, span: years > 0 ? `${from.toLocaleString('en')} to ${T.ma} million years ago` : `${T.ma} million years ago`,
    lasted: years > 0 ? `It lasted ${years.toLocaleString('en')} million years, and you played ${l.gens} of its ${l.gens === 1 ? 'generation' : 'generations'}.` : `You played ${l.gens} of its ${l.gens === 1 ? 'generation' : 'generations'}.`,
    became: `It became ${an} ${len} ${role}${list ? ` with ${list}` : ''}.`, fate: l.won ? 'Still swimming' : `Extinct at ${l.at}` }, then);
}
/** A sea to be told by the narrator once the player is really in it (begin() also runs behind a trip to the deep past). */
let seaOwed = '';
/** Round 169 (one whole run heard as a film: in the seas the narrator spoke only for a new sea or a new species, with 76 to 153 s of silence
 *  between, eight times in 40 minutes): after QUIET_SEA seconds of silence in play, he says what is happening, at most twice a sea: the sea's
 *  own twist first, then lines for the moment (a hunter near, wounded, half grown, grazing, ...), up to three a sea, a line again three seas later at the soonest. */
const QUIET_SEA = 42 /* round 170: was 55, and with the line's own length the quiet ran past a minute */, ASIDES: { when: () => boolean; line: string }[] = [
  { when: () => sim.npcs.some((q) => q.b.hunts && q.hp > 0 && Math.hypot(q.x - sim.me.x, q.y - sim.me.y) < 700), line: 'Something is watching from the dark. In this sea, everything is somebody\'s meal.' },
  { when: () => sim.me.hp < sim.me.st.hp * 0.5, line: 'Wounded, it keeps low and keeps eating. Hurt animals are the ones hunters choose.' },
  { when: () => sim.growth >= sim.need * 0.5, line: 'More than half grown. Soon this sea will be too small for it.' },
  { when: () => true, line: 'For now, it feeds. Every mouthful is a little more of the animal it will become.' },
  { when: () => sim.tier >= 2, line: 'The water is full of eyes now. Being seen is the new danger of this age.' },
  { when: () => true, line: 'Every animal here is an experiment. Most of these body plans will vanish, and only a few will inherit the sea.' },
  { when: () => sim.tier >= 3, line: 'Half a billion years from now, all that is left of this moment will be a stain in the rock.' },
  { when: () => sim.growth < sim.need * 0.3, line: 'Hunger makes an animal bold, and boldness gets animals eaten.' },
  /* round 170 (a long sea used up its lines and went quiet for 109 s before its giant) */
  { when: () => true, line: 'Somewhere in this water is the ancestor of every animal alive today. Nobody can say which one.' },
  { when: () => sim.tier >= 1, line: 'Most of what lives here will leave no trace at all. We know these seas from a few lucky graves.' },
  { when: () => true, line: 'It does not know it is part of a story. It only knows it is hungry.' },
  { when: () => sim.me.hp < sim.me.st.hp * 0.6, line: 'A wound, a full gut, a near miss. Every day here is decided in a moment.' },
];
let quietT = 0, quietTier = -1, quietN = 0, seaPlayT = 0; /** what was said in quiet water, and in which sea: a line comes back three seas later at the soonest */ const asideSaid = new Map<string, number>();
function quietSea(dt: number) {
  if (bot || stepBot || !sim.run) { quietT = 0; return; } if (mode !== 'play') return; /* round 170 (a scene replayed: 82 s of silence round a moult): a screen over the sea pauses the quiet, it does not start it again */ if (sim.tier !== quietTier) { quietTier = sim.tier; quietN = 0; quietT = 0; }
  if (au.talking() || sim.boutOn() || sim.terror || sim.deadT > 0 /* not fighting(): a hunter hunting near is most of a sea's play, and the first heard run got no line at all */) { quietT = 0; return; } if ((quietT += dt) < QUIET_SEA || quietN >= 5 /* round 170: was 3 */) return; quietT = 0; const free = (l: string) => !asideSaid.has(l) || sim.tier - asideSaid.get(l)! >= 3;
  const tw = sim.T.twist && !asideSaid.has(sim.T.twist) ? sim.T.twist : ASIDES.find((x) => free(x.line) && x.when())?.line; if (!tw) return; asideSaid.set(tw, sim.tier); quietN++; readAloud(tw);
}
function era(_t: number) { spotN = 0; const T = sim.T, el = $('era'); if (!bot && !stepBot) seaOwed = T.key; el.innerHTML = `<small>${T.ma} million years ago · ${T.where}</small><h2>${T.title}</h2><p>${T.line}</p>${sim.tier || sim.sites[0] ? `<span>${T.twist}</span>` : ''}`; el.classList.remove('go');
  /* round 171 (the stand-in: "a held wide shot of the new sea before the title"): the camera pulls back over the new sea behind a letterbox, the sea holding still for SEA_HOLD seconds, and only then the title (the first sea has its own film) */
  /* round 173 (the stand-in: "make the start of each new sea play like a film's opening title ... The wide shot is the place for the title"): the title is set in the lower third of the held wide shot, as a film's title and not the dark band (style.css #era.film), and goes before the hold ends; then the camera eases back to play's zoom, and only after that the panels come in one at a time (style.css body:not(.cine)); the first hint waits for all of it (hint()) */
  const held = sim.tier > 0 && !bot && !stepBot; el.classList.toggle('film', held);
  if (held) { el.innerHTML = `<small>${T.ma} Ma · ${T.where}</small><h2>${T.title}</h2><p>${T.line}</p>`; heldT = SEA_HOLD; eraOwed = false; scene.film('sea', SEA_HOLD + 1.6, 0.5, { bars: 0.11 }) /* round 172: half the zoom; round 173: past the hold, so the camera's way back to play is part of the shot */; } showEra(); }
const SEA_HOLD = 4.4; let heldT = 0, eraOwed = false;
function showEra() { const el = $('era'); eraOwed = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); el.onanimationend = () => el.classList.remove('go'); /* round 66: one message at a time in the band: the sea's title takes the last sea's banner away */ $('banner').classList.remove('go'); }
/** Round 66 (the critic: "your messages all land in the middle of the screen, right on top of my animal, and they stack"): a banner and a
 *  sea's title share one band above the animal (style.css #banner, #era), and a new one takes the one before it away. */
/** Round 71 (the stand-in: species notes and a hint line still showed, faded, behind "The slope is giving way"): when a banner or a card takes
 *  the screen, the side notes (toasts) and the hint go at once, with no fade left showing behind it. */
function hush() { const h = $('hint'); h.style.transition = 'none'; h.classList.remove('on'); void h.offsetWidth; h.style.transition = ''; clearTimeout(hintT); for (const t of [...$('toasts').children]) t.remove(); }
function banner(a: string, b: string, cls = '') { /* round 72 (the walk's 26-slope-card: the slope's banner, raised in the same step the Opabiniid card opened, showed through the card): not while a card is up; it is news of the sea, which the card has stopped */ if (!$('moment').hidden) return; $('era').classList.remove('go'); hush(); const el = $('banner'); el.className = cls; el.innerHTML = `<b>${a}</b><span>${b}</span>`; void el.offsetWidth; el.classList.add('go'); el.onanimationend = () => el.classList.remove('go'); }
function toast(html: string, cls: string, paint?: (el: HTMLElement) => void, tries = 0) { /* round 71: it waits while a banner or a card has the screen (the walk's slope shot: kills under the banner brought their notes up behind it), as a hint does, for up to 10 s */ /* Round 98 (R94c, the round 94 critic: "Too much text at once in the first sea ... The giant's hint, two cards and a tutorial line all compete while I'm meant to be steering"): one note at a time, and none while a tutorial line is up; the next waits (up to 24 s) */ const box0 = $('toasts'); if (busyBand() || !$('moment').hidden || heldT > 0 || !!scene.shot /* round 173: not in a film shot; the first hint and the side cards wait for a sea's opening title to go */ || $('hint').classList.contains('on') || [...box0.children].some((x) => !x.classList.contains('out'))) { if (tries < 30) setTimeout(() => toast(html, cls, paint, tries + 1), 800); return; } const el = document.createElement('div'); el.className = 'toast ' + cls; el.innerHTML = html; paint?.(el); const box = $('toasts'); box.prepend(el); while (box.children.length > 1) box.lastElementChild!.remove(); setTimeout(() => el.classList.add('out'), 7500); setTimeout(() => el.remove(), 8200); }
/** Round 66: a tip never comes over a banner, a sea's title or a crossing (it waits for them, up to 12 s, then is dropped), and the first
 *  lessons (TAUGHT) are given once a player, not once a page load: the critic met 'Your body follows the mouse' in the sixth sea. */
const TAUGHT = new Set(['move', 'eat']); const taught = (): string[] => { try { return JSON.parse(localStorage.getItem('arms-race.taught') ?? '[]'); } catch { return []; } };
const busyBand = () => $('banner').classList.contains('go') || $('era').classList.contains('go') || (mode === 'play' && sim.crossT > 0);
/** Round 113: lessons the player has already done; a line for one still waiting in the queue is dropped, not shown late */
const learned = new Set<string>();
let hintT = 0, hintFree = 0, bossAt = -1e9; function hint(id: string, t: string, wait = 0) { if (bot || hinted.has(id) || !t) return; const key = TAUGHT.has(id) ? id + ':' + (id === 'eat' ? START[plan].diet : '') : ''; if (key && taught().includes(key)) return; hinted.add(id);
  const show = (tries: number) => { if (learned.has(id)) return; /* round 98 (R94c): nor while a species note is up, so a note and a tutorial line are never on screen together; and not over another line, which it would replace unread */ if (busyBand() || !$('moment').hidden || heldT > 0 || !!scene.shot /* round 173: not in a film shot; the first hint and the side cards wait for a sea's opening title to go */ || $('hint').classList.contains('on') || performance.now() < hintFree || performance.now() - bossAt < 7000 /* round 113: a line waits 1.5 s after the last one, and 7 s after the giant's bar comes up, so each is read */ || [...$('toasts').children].some((x) => !x.classList.contains('out'))) { if (tries < 30) setTimeout(() => show(tries + 1), 800); return; } if (key) try { localStorage.setItem('arms-race.taught', JSON.stringify([...new Set([...taught(), key])])); } catch {} const el = $('hint'); el.textContent = t; el.classList.add('on'); hintFree = performance.now() + 8000; clearTimeout(hintT); hintT = window.setTimeout(() => el.classList.remove('on'), 6500); }; setTimeout(() => show(0), wait); }
function portrait(x: CanvasRenderingContext2D, b: Beast, W: number, H: number) { const i = pic('a_' + b.id); if (!i) return; const k = Math.min(W * 0.94 / i.naturalWidth, H * 0.94 / i.naturalHeight); x.drawImage(i, (W - i.naturalWidth * k) / 2, (H - i.naturalHeight * k) / 2, i.naturalWidth * k, i.naturalHeight * k); }

// ── HUD ──────────────────────────────────────────────────────────────────────
let barTier = -1, barW = 0, hudKey = '', armKey = '', lastDna = 0, eggKey = '', mutKey = '', laidAt = 0;
/** Round 71 (R66c, the critics: "all three cards are blank teal boxes"): the pictures on the cards of the seas you may go to next are
 *  fetched once you are halfway through this sea, so they are there the moment the choice opens, even on a slow machine. */
let warmed = -1; const warm = () => { if (warmed === sim.tier || sim.growth < sim.need * 0.5 || !SITES[sim.tier + 1]) return; warmed = sim.tier; preload(SITES[sim.tier + 1].flatMap((T) => ['bg_' + T.bg, ...T.giants.map((i) => 'a_' + i), ...T.peers.slice(0, 2).map((i) => 'a_' + i)])); };
/** Round 81 (R78c, the round 78 critic: "DNA to spend climbs to 8135 ... while parts cost 15 to 35, so spending is no choice at all"): the cheapest
 *  next thing your DNA buys, as the editor prices it: a part you have found and do not wear, one size more of a part you wear, or, when the body
 *  is full, one more segment. The HUD says it under the count, with what is still to go, so the number always says what it is for. */
/** Round 82 (R78c): the parts that answer what the sea does back, as each answer's own "beat" line names them (data.ts ANSWERS). Immunity is
 *  answered by any mouth, so it names none. */
const ASKS: Partial<Record<AnswerKey, PartKey[]>> = { shell: ['mandible', 'gnath', 'cone'], thorn: ['probo'], swift: ['pigment', 'venom', 'shock'], crack: ['pigment', 'flaps'], aim: ['plate', 'helmet', 'enroll'], toxin: ['gut'] };
/** What this sea asks of your body now, strongest answer first: the cheapest part that answers it, worn or not, found or not. */
function seaAsks(s: Sim): { what: string; cost: number; worn: boolean; found: boolean } | null {
  const on = live(s.me.g); for (const [k, lv] of Object.entries(s.answers).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))) { const ks = ASKS[k as AnswerKey]; if (!lv || !ks) continue;
    if (ks.some((p) => on.some((q) => q.k === p))) continue; /* already answered by what you wear: say the next thing */
    const have = ks.filter((p) => s.parts.has(p)).sort((a, b) => costOf(a, 1) - costOf(b, 1)), p = have[0] ?? ks[0]; return { what: PART[p].name, cost: costOf(p, 1), worn: false, found: !!have.length }; }
  return null;
}
/** Round 83 (R82a, the round 82 critic: "By the third sea I have over a thousand DNA and the game still tells me to save for a ten-point part"):
 *  no one thing costs near that (the dearest part is 45, 162 at full size; a segment about 100), so the goal a big total can be told against is
 *  the whole body: the most the editor would let you spend now, segments to the cap and the room filled with the dearest steps open to you. */
function bodyCeiling(s: Sim): number {
  const g = s.me.g, on = live(g), r = room(g, s.tier), n = g.segs ?? 0, cap = Math.max(n, segCap(s.tier)), steps: number[] = [];
  for (const k of s.parts) if (PART[k] && !on.some((q) => q.k === k) && !rivalsOn(g, k).length && !(PART[k].group === 'Mouths' && on.some((q) => PART[q.k]?.group === 'Mouths'))) for (let j = 0; j < 4; j++) steps.push(costOf(k, j + 1) - (j ? costOf(k, j) : 0));
  for (const p of on) if (!p.loan && PART[p.k]) for (let j = p.size; j < 4; j++) steps.push(costOf(p.k, j + 1) - costOf(p.k, j));
  const free = Math.max(0, r.all - r.used + 2 * (cap - n)); steps.sort((a, b) => b - a);
  return segCost(cap) - segCost(n) + steps.slice(0, free).reduce((a, c) => a + c, 0);
}
function nextBuy(s: Sim): { what: string; cost: number } | null {
  const g = s.me.g, on = live(g), r = room(g, s.tier), free = r.all - r.used; let best: { what: string; cost: number } | null = null; const take = (what: string, cost: number) => { if (cost > 0 && (!best || cost < best.cost)) best = { what, cost }; };
  /* a new part first (it changes what you can do), then room for one, then a bigger part (a size step is cheap, so it is said last), else full */
  if (free >= 1) for (const k of s.parts) if (PART[k] && !on.some((q) => q.k === k) && !rivalsOn(g, k).length && !(PART[k].group === 'Mouths' && on.some((q) => PART[q.k]?.group === 'Mouths'))) take(PART[k].name, costOf(k, 1)); /* a rival, or a second mouth, is a swap, not more */
  if (!best && (g.segs ?? 0) < segCap(s.tier)) { const n = g.segs ?? 0; take('a longer body', segCost(n + 1) - segCost(n)); }
  if (!best && free >= 1) for (const p of on) if (!p.loan && p.size < 4 && PART[p.k]) take(`bigger ${PART[p.k].name.toLowerCase()}`, costOf(p.k, p.size + 1) - costOf(p.k, p.size));
  return best;
}
const buySpurt = () => { if ($('h-next').classList.contains('buy') && sim.spurt()) { au.sfx.find(); hudKey = ''; } }; $('h-next').onclick = buySpurt;
function hud() {
  eggs(); belt(); warm(); legacyHud();
  const s = sim, me = s.me, T = s.T, loose = Math.floor(s.dna - s.banked), hp = Math.max(0, me.hp), afford = [...s.parts].some((p) => costOf(p, 1) <= s.dna) && s.dna - s.banked >= 15, can = afford || [...s.parts].some((p) => !editor.seen.has(p) && s.gen > 0 && !live(me.g).some((q) => q.k === p));
  const k = [hp.toFixed(1), me.st.hp, Math.floor(s.dna), loose, s.tier, s.growth.toFixed(0), me.breath.toFixed(2), me.charge.toFixed(2), !!s.mate, can, s.shore, s.gen, s.parts.size, JSON.stringify(s.answers), pad.on].join(); boss(); if (k === hudKey) return; hudKey = k;
  { /* Round 37: health over the most (fat) reads as the most plus a bonus, never "20 / 12". */ const top = Math.round(me.st.hp), on = Math.min(hp, top), more = hp - top, f = (v: number) => Math.ceil(v * 10) / 10 % 1 ? v.toFixed(1) : String(Math.ceil(v)); $('h-hpn').textContent = `${f(on)} / ${top}${more >= 0.5 ? ` +${Math.round(more)} fat` : ''}`; } $('h-grown').textContent = `${Math.floor(s.growth)} / ${Math.round(s.need)}`; { const n = Math.floor(s.dna), g = $('h-gene'); if (n > lastDna + 3) { g.classList.remove('up'); void g.offsetWidth; g.classList.add('up'); } lastDna = n; }
  $('h-when').textContent = `${T.ma} Ma`; $('h-where').textContent = T.title; $('h-size').textContent = size(s.cm() * me.g.len);
  $('h-hp').innerHTML = Array.from({ length: Math.max(Math.ceil(me.st.hp), Math.ceil(hp)) }, (_, i) => `<i${i >= me.st.hp ? ' class="fat"' : ''} style="--f:${clamp(hp - i, 0, 1)}"></i>`).join(''); $('h-hp').classList.toggle('low', hp <= me.st.hp * 0.34);
  $('h-breath').style.width = me.breath * 100 + '%'; $('h-charge').parentElement!.hidden = true; $('h-charge').style.width = me.charge * 100 + '%';
  { /* round 67 (round 66's critic: the bar full while the count said 0 / 1170): in a new sea, or after a jump, the bar is set at once, not slid over 0.3 s from where the last sea left it */ const bar = $('h-grow'), w = clamp(s.growth / s.need, 0, 1); if (s.tier !== barTier || Math.abs(w - barW) > 0.25) { bar.style.transition = 'none'; bar.style.width = w * 100 + '%'; void bar.offsetWidth; bar.style.transition = ''; } else bar.style.width = w * 100 + '%'; barTier = s.tier; barW = w; } $('h-tiers').innerHTML = TIERS.map((_, i) => `<i class="${i < s.tier ? 'was' : i === s.tier ? 'now' : ''}"></i>`).join('');
  $('h-dna').textContent = String(Math.floor(s.dna)); { /* Round 88 (R86c, the round 86 critic: "best now: ... not found yet" ... let DNA pile up with no clear choice): a part the sea asks for that you have not found is no buy; the line names the next part you can buy instead */ const q0 = seaAsks(s), q = q0 && q0.found ? q0 : null, b = q ?? nextBuy(s), e = $('h-next'), n = Math.floor(s.dna), f = (v: number) => v.toLocaleString('en-US'); /* round 82: what the sea wants comes first; round 83: "best now" (the voice of "sea asks" was heard as "Seahawks"), and once the DNA is three times the next buy, the whole body is the goal */
    const rich = !q && (!b || (n >= 3 * b.cost && n >= 100)), top = rich ? bodyCeiling(s) : 0;
    const sp = rich && n >= top ? s.spurtCost() : 0; /* round 84: once the body is paid for, DNA buys a growth spurt: the goal and, when it can be had, a click */
    /* Round 95 (R94a, the round 94 critic: "The box says '38' and 'next: Cilia, 10'. If I have 38 and Cilia costs 10, why don't I have it?" and "two ways to spend with no costs or results shown"): parts are bought when you hatch, so a part in reach is 'ready to build', right above the button that builds it; with the body full, the spurt is the first step and the mate call the second */
    e.textContent = sp ? (n < sp ? `growth spurt: ${f(n)} / ${f(sp)}` : `first: growth spurt (${label(keys.spurt)}), ${f(sp)}`) : !b ? 'call a mate to redesign' : q && !q.found ? `best now: ${q.what}, not found yet` : n >= b!.cost ? `build next: ${b!.what}, ${b!.cost}` : `build next: ${b!.what}, ${b!.cost - n} to go`; /* Round 101 (R98b, the round 98 critic: "The DNA box changes its own advice and its wording ('best', 'ready', 'next') from one moment to the next, and 'hatch' against 'call a mate' is never explained"): one wording whatever the part is and however near; a part the sea asks for keeps its colour (.ask) */ spurtFirst = !!sp && n >= sp; /* Round 103 (R102a, the round 102 critic: "It shows enough DNA for the part it names, yet the only button is about calling a mate, and 'keep N safe' is never explained. A new player can't tell how to build"): a part you can pay for says where it arrives */ $('h-loop').textContent = !sp && !!b && n >= b.cost && (!q || q.found) ? 'it grows on your next child' : ''; /* Round 104 (R103a, round 103's cold reader: "What happens to the other 48 DNA after Cilia is bought" and "I'm not sure whether the 4 DNA is spent, kept or carried over"): what a mate leaves you, kept */ $('h-keep').textContent = sp || !b ? '' : n >= b.cost ? `after a mate, you keep the other ${f(n - b.cost)}` : n > 0 ? `after a mate, you keep all ${f(n)}` : ''; /* round 105 (R104a, round 104's cold reader: '"Safe" sits right above "lose 29", so at first the two lines seem to contradict each other'): the risk comes first, and this line says when, not 'safe' */ e.classList.toggle('ok', sp ? n >= sp : !!b && n >= b.cost && (!q || q.found)); e.classList.toggle('ask', !rich && !!q); e.classList.toggle('buy', !!sp && n >= sp); } /* Round 88 (R86c: "an unexplained 'not yet passed on' number"): what a death would cost you now, in those words */ $('h-loose').textContent = s.atRisk() > 0 ? `die before a mate: lose ${s.atRisk().toLocaleString('en-US')}` /* round 104 (R103a): the death's own rule (sim.atRisk), not a copy that left out the pouch, the hoard and a living brood */ /* round 103 (R102a): what 'safe' kept you from, said */ /* round 101 (R98b): the button's own words, not 'hatch' */ /* round 95 (R94a: '"375 at risk until you hatch" suggests I should spend before something happens, but it doesn't say what'): what to do, beside the button that does it */ /* round 89: "lost if you die now" under 240 DNA read as a mystery: the 20 is what a death would take, and hatching makes it safe */ : ''; const m = $('h-mate'); m.innerHTML = s.shore ? 'Swim up to the light' : s.dusk ? 'No time to mate: the sea is dying' : s.mate ? 'Find your mate' : `<kbd>${pad.on ? 'Y' : label(keys.mate)}</kbd> ${spurtFirst ? 'Then call a mate' : afford ? 'Call a mate to build' : 'Call a mate'}` /* round 102 (R101a, seen in round 101's shots: at 4 DNA "Call a mate to build" sat under "build next: Cilia, 6 to go"): "to build" only when a part can be paid for; a new part found still lights the button (can) */ + ``; /* Round 93 (R90c, the round 90 critic: "DNA piles up unspent (808, 1630) and the game doesn't push the player into the editor. 'Build your body' ... never shows"): the body is built only at a hatching, and past the first generation nothing said so; while the DNA can buy something, the button says what mating is for */ m.classList.toggle('glow', can && !s.mate && !s.shore);
}
const KEYS: Record<Slot, () => string> = { l: () => pad.on ? 'A' : 'Left click', r: () => pad.on ? 'X' : 'Right click', q: () => pad.on ? 'LB' : label(keys.use1), x: () => pad.on ? 'RB' : label(keys.use2), auto: () => 'Automatic' };
/** The weapons on buttons, with their button, darkened until they are ready again; and the stampede of a grazer. */
function belt() {
  const on = binds(sim.me.g), ks = (Object.keys(on) as PartKey[]).sort((a, b) => 'lrqxa'.indexOf(on[a]![0]) - 'lrqxa'.indexOf(on[b]![0])), k = ks.map((p) => p + on[p] + (live(sim.me.g).find((q) => q.k === p)?.f ?? 0)).join() + pad.on + label(keys.use1) + label(keys.use2), box = $('h-arms');
  if (k !== armKey) { armKey = k; box.innerHTML = ''; for (const p of ks) { const d = document.createElement('div'), c = document.createElement('canvas'); d.className = 'arm'; c.width = c.height = 96; const x = c.getContext('2d')!; x.translate(48, 48); icon(x, p, 78, 0, live(sim.me.g).find((q) => q.k === p)?.f ?? 0); d.append(c); d.insertAdjacentHTML('beforeend', `<i></i><span>${KEYS[on[p]!]()}</span>`); d.title = partName(p); box.append(d); } }
  /* round 151 (the stand-in on round 150: the "Left click" and "Automatic" labels overlap their buttons): at tablet width the row ran under the "Eaten in this sea" box; then it stands above that box instead */ const em = parseFloat(getComputedStyle(box).fontSize) || 16, pr = $('h-prog').getBoundingClientRect(); document.body.classList.toggle('armsup', ks.length > 0 && pr.width > 0 && (19.2 + ks.length * 4.7) * em > pr.left - 6) /* its natural place: from 19.2em, 4.3em a button and .4em between */;
  ks.forEach((p, i) => { const d = box.children[i] as HTMLElement, r = ready(sim, p); d.style.setProperty('--r', String(r)); d.classList.toggle('ready', r >= 1); });
  const g = sim.me.st.graze; $('h-ire').hidden = !g; if (g) { const full = sim.ire >= 1, run = sim.rush > 0; $('h-ire').classList.toggle('full', full || run); $('h-ire-t').textContent = run ? 'Stampede!' : full ? 'Stampede ready: dash' : 'Stampede: graze to fill it'; $('h-ire').querySelector<HTMLElement>('.bar i')!.style.width = (run ? sim.rush / (sim.m('herd') ? 9 : 4.5) : sim.ire) * 100 + '%'; }
}

// ── The moment of something new ──────────────────────────────────────────────
interface Moment { /** Round 38: what was set in the moment text, so the scene's two halves swap it once. */ said?: number; part?: PartKey; /** Round 135: other new parts waiting at the same time, on the same card. */ also?: Moment[]; lost?: PartKey; from?: string; batch?: Batch; plan?: BodyPlan; /** Round 38: what a sea chose, shown on the animal after the crossing. */ sea?: { sea: string; before: Genome; changes: Change[] } }
/** The last sea whose choice the fork screen already showed: its colour-only change is not shown twice. */
let choseShown = -1; let choseTold: unknown = null; /* round 80: the crossing whose lesson was counted */
/** Round 114: the first catch in the first shoal is also the first kill of its kind, whose part moment stops the sea and wipes the words of play; it waits until then, so the catch is seen first */
let momentHold = 0;
let partCardAt = -1e9, moments: Moment[] = [], moment: Moment | null = null, momentT = 0, momentAt = 0, asked = false;
const pics = (n: number, part: PartKey, dark = false) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d')!; x.translate(n / 2, n / 2); if (dark) x.filter = 'brightness(0) invert(.75) opacity(.34)'; icon(x, part, n * 0.8); return c; };
/** A new part, or a whole batch of new things: the sea stops for it. */
function openMoment(m: Moment) {
  moment = m; momentT = 0; momentAt = performance.now(); leftQ = dashQ = shockQ = false; $('moment').hidden = false; /* round 70 (the critic: 'The slope is giving way' showed through the Opabiniid card): a moment is the only words while it is up */ $('banner').classList.remove('go'); scene.fx = scene.fx.filter((f) => f.kind !== 'text'); hush(); const el = $('m-text');
  if (m.batch) {
    const b = m.batch; au.sfx.open(); el.innerHTML = `<small>${b.deed.text}: done</small><h2>${b.name}</h2><p>${b.line} From now on these can turn up in every game:</p><div class="things"></div>`; const box = el.querySelector('.things')!; for (const p of b.parts) { const f = document.createElement('figure'); f.append(pics(140, p)); f.insertAdjacentHTML('beforeend', `<figcaption>${partName(p)}</figcaption>`); box.append(f); } for (const k of inBatch(b.key)) box.insertAdjacentHTML('beforeend', `<figure>${mu(k)}<figcaption>${MUT[k].name}</figcaption></figure>`); return;
  }
  if (m.sea) { au.sfx.find(); seaText(m, 0); return; }
  if (m.plan) { const b = BEAST[m.plan.beast]; preload(['a_' + b.id]); au.sfx.open(); au.say('plan_' + m.plan.key); el.innerHTML = `<small>Your body has become</small><h2>${m.plan.name}</h2><p>${m.plan.does}</p><p class="dim">The plan of ${b.name}, ${b.ma} million years ago. Body plans found: ${meta.plans!.length} of ${BODY_PLANS.length}.</p>`; return; }
  /* round 135 (a real-time run into Sirius Passet: seven part cards one after another, the new sea under them for half a minute): new parts waiting together share one card */
  if (!m.also) { m.also = []; while (m.also.length < 5 && moments[0]?.part && !moments[0].batch && !moments[0].sea && !moments[0].plan) m.also.push(moments.shift()!); }
  partCardAt = performance.now();
  const p = PART[m.part!], fit = sim.run ? sim.run.muts.filter((k) => BONDS[k].with.includes(p.key)).slice(0, 3) : []; au.sfx.find(); el.innerHTML = `<small>${m.from && BEAST[m.from] ? `Eaten for the first time, ${BEAST[m.from].name} gave your line` : [...sim.parts].length < 12 ? 'A new part for your body' : 'New part'}</small><h2>${p.name}</h2><p>${p.does}</p>${fit.length ? `<div class="bonds">${fit.map((k) => `<span class="b">${mu(k)} ${MUT[k].name}: ${BONDS[k].does}</span>`).join('')}</div>` : ''}<p class="dim">${m.lost ? `Unused too long, your line has lost: ${partName(m.lost).toLowerCase()}. ` : ''}Call a mate (${pad.on ? 'Y' : label(keys.mate)}) to put it on.</p>`;
  if (m.also.length) { const box = document.createElement('div'); box.className = 'also'; for (const a of m.also) { const f = document.createElement('figure'); f.append(pics(64, a.part!)); f.insertAdjacentHTML('beforeend', `<figcaption><b>${PART[a.part!].name}</b>${a.from && BEAST[a.from] ? `<small>${BEAST[a.from].name}</small>` : ''}${a.lost ? `<small>lost: ${partName(a.lost).toLowerCase()}</small>` : ''}</figcaption>`); box.append(f); } el.append(box); }
}
/** Round 38 (the reader: "the selection is only written, never shown"): first the scene, your babies and a hunter that eats the ones it can see
 *  (or the soft ones), then the ones that lived, wearing it. */
const SCENE = 4.4;
function seaText(m: Moment, half: number) {
  if (m.said === half) return; m.said = half; const s = m.sea!, c = s.changes[0], gift = c.part ? c : undefined, nm = gift ? gift.short.replace(/^\+ /, '') : '', el = $('m-text');
  if (!half) { el.innerHTML = `<small>In ${s.sea}</small><h2>${gift ? 'Your babies are born different' : 'Your babies are born in different colours'}</h2><p class="kid"><b>${!gift ? 'A hunter looks for them.' : c.how === 'eat' ? 'A hunter comes.' : 'There is not enough food for all.'}</b> ${!gift ? 'It catches the ones it can see.' : c.how === 'eat' ? 'It catches the ones with no ' + nm + '.' : 'The ones with no ' + nm + ' go hungry.'}</p>`; return; }
  el.innerHTML = `<small>${gift ? 'The babies that grew up were born with this' : 'The babies that grew up were born this colour'}</small><h2>${((gift ?? s.changes[0]).short.replace(/^\+ /, '')).replace(/^./, (ch) => ch.toUpperCase())}</h2>${s.changes.map((c) => `<p class="kid">${c.kid ?? c.why}</p>`).join('')}<p class="kid who">${!gift ? 'The hunter only picked who it could see. Nobody picked who was born which colour.' : c.how === 'eat' ? 'The hunter only picked who it could catch. Nobody picked who was born with ' + nm + '.' : 'Nobody picked who was born with ' + nm + '. The ones that suited this sea grew up and had babies.'}</p>`;
}
const MOMENT = () => moment?.batch ? 6 : moment?.sea ? SCENE + 5.6 : moment?.plan ? 4.6 : 3.4 + 0.9 * (moment?.also?.length ?? 0);
function skipMoment() { if (moment && performance.now() - momentAt > 450) momentT = Math.max(momentT, MOMENT() - 0.25); }
function drawMoment(dt: number) {
  momentT += dt; const L = MOMENT(), el = $('moment'); el.style.opacity = String(clamp((L - momentT) / 0.25, 0, 1)); if (momentT >= L) { moment = null; el.hidden = true; el.style.opacity = ''; leftQ = dashQ = shockQ = false; scene.ring(sim.me.spine[4].x, sim.me.spine[4].y, 240, '#ffe08a'); scene.bits(sim.me.spine[4].x, sim.me.spine[4].y, '#ffe08a', 22, 260); return; }
  const k = $<HTMLCanvasElement>('m-cv'), x = k.getContext('2d')!, t = momentT, W = k.width, H = k.height; x.clearRect(0, 0, W, H); x.save(); x.translate(W / 2, H / 2); const pop = t < 0.42 ? 1 + 2.2 * Math.pow(1 - t / 0.42, 2) * (t < 0.06 ? 0 : 1) : 1 + 0.03 * Math.sin(t * 3); x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283 + t * 0.22 * (i % 2 ? 1 : -0.6), R = (i % 2 ? 370 : 290) * Math.min(1, t * 4), w = i % 2 ? 0.07 : 0.13, g = x.createRadialGradient(0, 0, 30, 0, 0, R); g.addColorStop(0, 'rgba(255,214,120,.42)'); g.addColorStop(1, 'rgba(255,190,90,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R, a - w, a + w); x.fill(); }
  for (const [d, w] of [[0, 16], [0.13, 7]] as const) { const q = clamp((t - d) / 0.8, 0, 1); if (q > 0 && q < 1) { x.strokeStyle = `rgba(255,240,200,${1 - q})`; x.lineWidth = w * (1 - q); x.beginPath(); x.arc(0, 0, 60 + 330 * (1 - (1 - q) ** 3), 0, 7); x.stroke(); } }
  for (let i = 0; i < 46; i++) { const a = i * 2.39996, sp = 120 + (i * 61) % 260, q = clamp(t / (0.9 + i % 5 * 0.28), 0, 1); if (q >= 1) continue; const r = 40 + sp * (1 - (1 - q) ** 2); x.fillStyle = `rgba(255,${200 + i % 50},${120 + i % 100},${1 - q})`; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r + q * q * 40, 5 * (1 - q) + 1, 0, 7); x.fill(); }
  const g = x.createRadialGradient(0, 0, 10, 0, 0, 230); g.addColorStop(0, `rgba(255,236,180,${t < 0.16 ? 1 : 0.4})`); g.addColorStop(1, 'rgba(255,200,90,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 230, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; x.scale(pop, pop);
  if (moment!.sea && t < SCENE) { seaText(moment!, 0); const S = moment!.sea, now = sim.me.g, was = S.before.first && !now.first ? oval(S.before, sim.tier) : S.before, hunter = sim.T.hunters?.[0];
    x.globalCompositeOperation = 'source-over'; x.setTransform(1, 0, 0, 1, W / 2, H / 2); /* Third reading: on a dark panel red and blue were equally easy to see. A colour scene is drawn in the water the hunters search, so the matching babies are the ones you can hardly see. */ x.fillStyle = S.changes[0].moved ? `hsla(${seenHue(now)}, 48%, 34%, .94)` : 'rgba(4,14,20,.82)'; x.beginPath(); x.roundRect(-480, -330, 960, 400, 26); x.fill();
    const hx = -620 + (t - 0.6) / (SCENE - 1.2) * 1240, C0 = S.changes[0], eat = C0.how !== 'starve', lay = C0.part?.split(':')[0] as keyof Genome | undefined; /* it swims head first, left to right, along the row of the ones that do not fit */
    /* Babies that differ ONLY in the change shown: the part taken off, or the colour put back (the second reading tied the colour to the legs). */
    const other: Genome = { ...cloneGenome(now) } as Genome; if (lay) { delete (other as any)[lay]; other.gift = (other.gift ?? []).filter((x) => !x.startsWith(lay + ':')); } else other.hue = now.hue - (C0.moved ?? 0);
    for (let i = 0; i < 6; i++) { const lose = i < 3, X = -300 + (i % 3) * 300 + (lose ? 0 : 0), Y = lose ? -190 : -40, starveAt = 1.0 + (i % 3) * 0.7, gone = lose && (eat ? hx > X - 20 : t > starveAt + 1.4), g = lose ? other : now, L = 120 / Math.max(1, g.len);
      if (lose && !eat && t > starveAt && !gone) { const q = (t - starveAt) / 1.4; x.save(); x.globalAlpha = 1 - q; x.filter = `grayscale(${q}) brightness(${1 - q * 0.5})`; drawBody(x, { ...straight(g, X - 60, Y + q * 60, L * (1 - q * 0.25), t * 1 + i), amp: 0.01 }, sim.tier); x.restore(); x.textAlign = 'center'; x.font = '400 19px Bahnschrift, "Segoe UI"'; x.fillStyle = `rgba(220,210,200,${0.7 * (1 - q)})`; x.fillText('no ' + (C0.part ? C0.short.replace(/^\+ /, '') : ''), X, Y + 52); continue; }
      if (gone) { if (!eat) continue; const q = clamp((hx - X + 20) / 160, 0, 1); if (q < 1) { x.fillStyle = `rgba(255,120,90,${1 - q})`; for (let k = 0; k < 9; k++) { const a = k * 0.7 + i; x.beginPath(); x.arc(X + Math.cos(a) * 60 * q, Y + Math.sin(a) * 40 * q, 6 * (1 - q) + 1, 0, 7); x.fill(); } } continue; }
      drawBody(x, { ...straight(g, X - 60, Y + Math.sin(t * 2 + i) * 8, L, t * 4 + i), amp: 0.04 }, sim.tier);
      /* What tells them apart, in words, under each baby: the eye alone cannot see leaf scales at this size. */ const gift = S.changes.find((c) => c.part), nm = gift ? gift.short.replace(/^\+ /, '') : '';
      x.textAlign = 'center'; x.font = lose ? '400 19px Bahnschrift, "Segoe UI"' : '700 19px Bahnschrift, "Segoe UI"'; x.fillStyle = lose ? 'rgba(220,210,200,.7)' : '#ffd36e'; x.fillText(gift ? (lose ? 'no ' + nm : nm) : hueName(seenHue(g)), X, Y + 52); }
    if (!eat) return void x.restore();
    if (hunter && hx > -620 && hx < 620) { x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 20; drawBeast(x, hunter, hx, -190, Math.min(300, 220 / RATIO[hunter]), t); x.restore(); }
    x.restore();
    return; }
  if (moment!.sea) { seaText(moment!, 1); const was0 = moment!.sea.before, now = sim.me.g, was = was0.first && !now.first ? oval(was0, sim.tier) : was0, Lw = 250 / Math.max(1, was.len), Ln = 400 / Math.max(1, now.len); x.save(); x.globalAlpha = 0.45; x.scale(1 / pop, 1 / pop); drawBody(x, { ...straight(was, -430, -60, Lw, t * 4), amp: 0.03 }, sim.tier); x.restore(); x.fillStyle = 'rgba(255,230,170,.8)'; x.font = '400 60px Georgia, serif'; x.textAlign = 'center'; x.fillText('→', -150, -40); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 18; drawBody(x, { ...straight(now, 0, -60, Ln, t * 4), amp: 0.03 }, sim.tier); }
  else if (moment!.part) { x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 24; icon(x, moment!.part, 270, t); } else if (moment!.plan) { x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 18; drawBody(x, { ...straight(sim.me.g, 0, 10, 400 / Math.max(1, sim.me.g.len), t * 4), amp: 0.03 }, sim.tier); } else { const ps = moment!.batch!.parts, n = ps.length || 1; if (ps.length) ps.forEach((p, i) => { x.save(); x.translate((i - (n - 1) / 2) * 230, 0); icon(x, p, 215, t); x.restore(); }); else { x.font = '400 150px "Palatino Linotype", Georgia, serif'; x.textAlign = 'center'; x.fillStyle = '#ffe9b8'; x.fillText('✦', 0, 50); } } x.restore();
}
/** The first time there is enough to change with, and nobody was ever called. */
function askMate() {
  asked = true; leftQ = dashQ = shockQ = false; $('a-text').innerHTML = `You have <b>${Math.floor(sim.dna)} DNA</b> and have never called a mate. Mating is how you change: a partner answers, you follow the calls to it, and then you design the body your children get. The parts you found go on there.`; $('a-go').innerHTML = `Call a mate <kbd>${pad.on ? 'A' : label(keys.mate)}</kbd>`; const k = $<HTMLCanvasElement>('a-pic'), x = k.getContext('2d')!; sea(x, k, sim.T.bg);
  x.strokeStyle = '#ffc07a'; x.lineCap = 'round'; for (let i = 0; i < 4; i++) { x.globalAlpha = 0.85 - i * 0.18; x.lineWidth = 9 - i * 1.6; x.beginPath(); x.arc(230, 150, 120 + i * 52, -0.5, 0.5); x.stroke(); } x.globalAlpha = 1; const b = PLAN[sim.me.g.plan].beast; if (sim.me.g.first) { const id = began(sim.me.g).beast; drawBeast(x, id, 190, 150, Math.min(250, 170 / RATIO[id]), 1); drawBeast(x, id, 620, 150, Math.min(190, 130 / RATIO[id]), 2); } else { void b; drawBody(x, { ...straight(sim.me.g, 190, 150, 230, 1), amp: 0.04 }, sim.tier); drawBody(x, { ...straight(sim.me.g, 620, 150, 170, 2), amp: 0.04, roll: -1 }, sim.tier); }
  show('ask'); $('a-go').focus(); point($('a-go'));
}
$('a-go').onclick = () => { show('play'); last = performance.now(); callMate(); leftQ = dashQ = false; }; $('a-no').onclick = () => { au.sfx.ui(); show('play'); last = performance.now(); leftQ = dashQ = false; };

/** A mutation as a small round picture. */
const mu = (k: MutKey, on = false, n = '') => `<span class="mu${on ? ' on' : ''}" style="background-image:url(art/m_${k}.webp)" title="${MUT[k].name}: ${MUT[k].gift}">${n ? `<i>${n}</i>` : ''}</span>`;
/** The clutch, and what the line has become; lit while it is doing something. */
function eggs() {
  const r = sim.run, t = sim.t, me = sim.me, low = me.hp < me.st.hp / 3; $('h-line').hidden = $('h-muts').hidden = !r; const y = sim.helpers, yk = y + ' ' + sim.gen; if (yk !== youngKey) { youngKey = yk; $('h-young').hidden = !y && sim.gen < 2; $('h-young').innerHTML = `<div class="lab"><span>Young</span><b>${y ? `${'<i></i>'.repeat(y)} +${y * 5}% DNA` : 'none left'}</b></div>`; } if (!r) return;
  const e = r.eggs + '/' + sim.eggRoom; if (e !== eggKey) { eggKey = e; $('h-eggs').innerHTML = Array.from({ length: Math.max(sim.eggRoom, r.eggs) }, (_, i) => `<img src="art/u_egg.webp" alt="" class="${i >= r.eggs ? 'gone' : i === r.eggs - 1 && performance.now() - laidAt < 900 ? 'new' : ''}">`).join('') + (r.eggs ? '' : '<span>This is the last</span>'); }
  const lit: Partial<Record<MutKey, string>> = { ...(t.stack ? { blood: String(t.stack) } : {}), ...(t.toxin > 0 ? { toxin: ' ' } : {}), ...(sim.hidden ? { still: ' ' } : {}), ...(t.spark <= 0 ? { static: ' ' } : {}), ...(low || t.rage > 0 ? { cornered: ' ' } : {}), ...(t.chain > 3 && t.meal > 0 ? { frenzy: 'x' + (0.67 + t.chain / 12).toFixed(1) } : {}), ...(me.hp > me.st.hp ? { fat: ' ' } : {}), ...(r.tail < sim.tier ? { tail: ' ' } : {}), ...(t.calm > 5 && me.hp < me.st.hp ? { regrow: ' ' } : {}), ...(sim.pair('reef') || me.y < 0 ? { sun: ' ' } : {}) };
  const k = r.muts.join() + JSON.stringify(lit); if (k !== mutKey) { mutKey = k; $('h-muts').innerHTML = r.muts.map((m) => mu(m, lit[m] !== undefined, (lit[m] ?? '').trim())).join(''); }
}
let seaKey = '', youngKey = '', spurtFirst = false;
/** Round 94: where a thing out of view is, in words ('to your left', 'above you'), or '' while it is on screen. */
function offWay(x: number, y: number) { const p = scene.toScreen(x, y), W = cv.width, H = cv.height; if (p.x > 0 && p.x < W && p.y > 0 && p.y < H) return ''; const dx = p.x - W / 2, dy = p.y - H / 2; return Math.abs(dx) * H > Math.abs(dy) * W ? (dx < 0 ? 'to your left' : 'to your right') : dy < 0 ? 'above you' : 'below you'; }
/** The giant in front of you, and what the sea has grown against you. */
function boss() {
  /* round 123 (R122f, the stand-in on round 122: a full first sea waiting on its giant must show why): while it waits, the giant's bar is up even out of sight (it says where), the edge arrow points to it, and the eaten bar glows its red (body.waiting) */
  const wait = sim.waitsForGiant(); document.body.classList.toggle('waiting', wait);
  const bo = sim.boutOn() ? sim.npcs.find((q) => q.id === sim.bout!.id && q.hp > 0) : undefined /* round 168: the giant at a sea's end */, n = bo ?? sim.npcs.find((q) => q.apex && (q.seen > 0 || wait) && q.hp > 0), el = $('h-boss'), k = JSON.stringify(sim.answers); if (n && el.hidden) bossAt = performance.now(); el.hidden = !n;
  if (n) { const spent = n.state === 'tired' || n.stun > 0; el.classList.toggle('spent', spent); el.querySelector('b')!.textContent = bo ? `${n.b.name}, giant of ${sim.T.title}: ${sim.bout!.far ? 'too far: swim back to it, its clock waits' : `stay alive near it ${Math.ceil(BOUT.hold - sim.bout!.t)} s or kill it`}` : n.b.name; el.classList.toggle('bout168', !!bo); el.querySelector<HTMLElement>('.bar i')!.style.width = clamp(n.hp / n.max, 0, 1) * 100 + '%'; /* Round 94 (R90d, the round 90 critic: "the off-screen boss bar ('Spent. Bite now.' with no boss in view) leave[s] it unclear what is a threat and where it is"): out of view, the bar says which way it is, and a red arrow at the screen's edge (marks()) points to it */ /* round 126 (the round 126 cold critic: "'Out of sight, above you' showed while the giant was on screen", only its tail in view): out of sight only while no part of its body is on screen */ const w = [n, ...n.spine].some((p) => offWay(p.x, p.y) === '') ? '' : offWay(n.x, n.y); el.querySelector('span')!.textContent = (spent ? 'Spent. Bite now.' : FIGHTS[STYLE[n.b.id]]) + (w ? ` Out of sight, ${w}.` : ''); }
  if (k === seaKey) return; seaKey = k; const box = $('h-sea'); box.innerHTML = ''; for (const a of Object.keys(sim.answers) as AnswerKey[]) { const d = document.createElement('div'), c = document.createElement('canvas'); c.width = c.height = 72; const x = c.getContext('2d')!; x.translate(36, 36); icon(x, ANSWER[a].icon, 56); d.title = ANSWER[a].beat; d.append(c); d.insertAdjacentHTML('beforeend', `<span>${ANSWER[a].name}</span><i class="lv">${'●'.repeat(sim.has(a))}</i>`); box.append(d); }
}
let over: Mode = 'play'; const unpause = () => { if (over === 'draft' && sim.run?.draft) drafting(); else if (over === 'fork' && sim.fork) choose(); else if (over === 'deep') { show('deep'); if (deepCard) dui().hidden = false; last = performance.now(); } else show('play'); over = 'play'; };
let askedAt = 0, fresh: MutKey[] = [];
/** What is said when a terror comes, how to live, and what is known. */
const DREADS: Record<TerrorKey, [string, string, string]> = {
  pass: ['Something enormous is coming', 'Stay away from its mouth: it swallows whole.', 'Aegirocassis strained the water like a whale, and was two meters long. Nothing this big has been found.'],
  maw: ['The floor is moving', 'It comes up where the sand trembles. Get out from over it.', 'Omnidens is known from its mouth alone.'],
  arms: ['Something is reaching down', 'Stay out from under the shadow.', 'No fossil this big has been found. Most animals never leave one.'],
  stare: ['The light is going', 'Something is looking for you. When its eyes open, do not move.', 'Some hunters of that sea had sixteen thousand lenses in each eye.'],
  chase: ['Swim', 'It is faster than it looks. Keep dashing, and do not turn back.', 'No fossil this big has been found. Most animals never leave one.'],
};
const ASK = { birth: ['Something in this egg is different', 'Every mutation gives something and takes something. It stays with your line to the end.'], sea: ['You have outgrown this sea', 'And your line is not what it was when it came here.'], giant: ['You ate the giant', 'Something of it stays with you. What giants leave is rarer than most.'], relict: ['You ate your own', 'What that line had become, yours can become as well.'], rare: ['Two giants, and you are still here', 'The eggs come out strange this time.'] } as const;
/** One of three, or none. The sea waits. */
function drafting() {
  const d = sim.run!.draft!; askedAt = performance.now(); over = 'play'; $('d-head').textContent = ASK[d.from][0]; $('d-sub').textContent = ASK[d.from][1]; const box = $('d-picks'); box.innerHTML = ''; const has = new Set<string>(sim.run!.muts);
  for (const k of d.picks) {
    const m = MUT[k], b = document.createElement('button'); b.className = 'pick' + (m.rare ? ' rare' : ''); b.dataset.m = k; const makes = pairOf(k, has).map((p) => `<p class="makes">With ${MUT[p.of.find((q) => q !== k)!].name.toLowerCase()} it becomes <b>${p.name}</b>. ${p.does}</p>`).join('');
    b.innerHTML = `<div class="art" style="background-image:url(art/m_${k}.webp)"></div><div class="txt"><h3>${m.name}</h3><p class="gift">${m.gift}</p><p class="price">${m.price}</p><div class="bond"></div>${makes}<p class="sci">${m.science}</p></div>`; b.querySelector('.bond')!.append(...fitting(k)); b.onclick = () => settle(k); box.append(b);
  }
  $('d-pass').textContent = `Let it pass for ${sim.pass} DNA`; $('d-pass').onclick = () => settle(null); const ag = $<HTMLButtonElement>('d-again'); ag.textContent = `Look again for ${sim.redeal} DNA`; ag.disabled = sim.dna < sim.redeal; ag.onclick = () => { if (performance.now() - askedAt < 450 || !sim.deal2()) return; au.sfx.grow(); sim.evs = sim.evs.filter((e) => e.k !== 'draft'); drafting(); write(); }; have($('d-have'), false); show('draft'); point(box.children[1] ?? box.firstElementChild);
}
/** Round 149 (the stand-in: "a draft of body parts at each moult or growth step with art cards like the cell's"): the moult, halfway through a
 *  sea: two or three parts, each with its painting (public/art/pk_<key>.webp, tools/art/cparts.cjs; the part's own drawing where there is none),
 *  what it gives and what it costs this animal (Sim.shed, shedCard). The one taken grows on the body now. */
/**
 * Round 156 (the stand-in for Collins: "make building the body a real choice ... At each moult ... you place parts into slots on the creature,
 * shown large ... Every part takes space, costs DNA and has a trade-off, and some pairs work together ... Picking a part changes the large
 * preview live, so you see your build before you commit"). The moult is a build screen: pick a part from the offer and it grows on the
 * large animal at once, in the first place it fits; the places it could go light up, and pointing at one shows it there before the click
 * moves it. A part already worn is picked up from the picture and moved or taken off the same way. One new part is free with the moult,
 * each more costs its DNA. The pairs it would complete light up beside it; what it costs and gains in speed, turning, health and sight is
 * measured under the picture.
 */
type Put = { k: PartKey; slot: SeaSlot; fresh: boolean };
let shedApi: { pick(k: PartKey): void; to(slot: SeaSlot): void; drop(id: string): void; body(k: string): void; state(): { put: Put[]; moves: string[]; cost: number; slots: Record<SeaSlot, number>; cap: Record<SeaSlot, number> } } | null = null;
/** Round 157, FOR TESTING ONLY: the body changes the next moult offers (a test's choice), or null for the game's own. */
let bodyO157: string[] | null = null;
function shedding() {
  css59('sl-css', SLOT_CSS); const o = sim.shed!, tier = sim.tier, g0 = sim.me.g, base = g0.first ? oval(g0, tier) : cloneGenome(g0), before = sim.stat(base);
  /* round 157 (the stand-in: "let the moult change the body itself"): three body changes offered beside the parts; the places follow the body */ const bodyO = bodyO157 ?? bodyOffer(base, tier, Math.random); bodyO157 = null; let moves: string[] = [], view: 'parts' | 'body' = 'parts';
  const cv = $<HTMLCanvasElement>('sh-cv'), x = cv.getContext('2d')!, W = cv.width, H = cv.height, box = $('sh-picks'), go = $<HTMLButtonElement>('sh-go'), sayEl = $('sh-say');
  let keep = base.parts.map((_, i) => i), put: Put[] = [], hand: { k: PartKey; at: number | string } | null = null, hot: SeaSlot | null = null, ghost: Put[] | null = null, zones: Zone<SeaSlot>[] = [], said = '';
  const fresh = () => put.filter((p) => p.fresh), cost = (ps = put, mv = moves) => { const c = [...ps.filter((p) => p.fresh).map((p) => PART[p.k].cost), ...mv.map((k) => BODY_MOVE[k].cost)]; return c.length ? c.reduce((a, b) => a + b, 0) - Math.max(...c) : 0; };
  const build = (ps: Put[] = put, mv = moves) => { let g = cloneGenome(base); g.parts = keep.map((i) => ({ ...base.parts[i] })); keepWidth(applyMoves(g, mv)); const bad: Put[] = []; for (const p of ps) { const r = seaPlace(g, tier, p.k, p.slot, addPart, cloneGenome); if ('g' in r) g = r.g; else bad.push(p); } return { g, bad }; };
  const chips = () => { const c: Record<SeaSlot, Chip[]> = { head: [], back: [], belly: [], flanks: [], tail: [] }; keep.forEach((i) => { const q = base.parts[i]; c[seaSlotOf(q)].push({ id: 'b' + i, label: PART[q.k].name, can: !q.loan }); }); put.forEach((p, j) => c[p.slot].push({ id: 'p' + j, label: PART[p.k].name, fresh: p.fresh })); return c; };
  const lit = () => new Set<SeaSlot>(hand ? seaSlotsFor(hand.k) : []);
  const pct = (a: number, b: number) => Math.round((b / a - 1) * 100), trade = (g: Genome) => { const b = sim.stat(g), out: string[] = [], f = (n: number, w: string) => n && out.push(`<span class="${n > 0 ? 'up' : 'dn'}">${n > 0 ? '+' : ''}${n}% ${w}</span>`);
    f(pct(before.speed, b.speed), 'speed'); f(pct(before.turn, b.turn), 'turning'); f(pct(before.sight, b.sight), 'sight'); f(pct(Math.max(0.1, before.bite), Math.max(0.1, b.bite)), 'bite'); const hp = Math.round(b.hp - before.hp); if (hp) out.push(`<span class="${hp > 0 ? 'up' : 'dn'}">${hp > 0 ? '+' : ''}${hp} health</span>`); return out.length ? out.join(' · ') : 'No change in speed, turning, sight, bite or health.'; };
  const draw = () => { if (!shedApi) return; if ($('shed').hidden) { requestAnimationFrame(draw); return; } const { g } = build(ghost ?? put), cap = seaCap(tier, g), len = Math.min(W * 0.5 / g.len, 470), p = { ...straight(g, W * 0.5, H * 0.53, len, 0), amp: 0, legible: true, time: performance.now() / 1000 };
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); const sp = p.spine, L = p.len, at = (u: number) => sp[Math.min(sp.length - 1, Math.round(u * (sp.length - 1)))];
    const hd = at(0.08), tl = at(0.92), md = at(0.45); zones = [{ key: 'head', x: hd.x, y: hd.y, r: L * 0.15, lx: Math.min(W - 80, hd.x + 30), ly: 30 }, { key: 'tail', x: tl.x, y: tl.y, r: L * 0.14, lx: Math.max(80, tl.x - 20), ly: 30 }, { key: 'back', x: md.x, y: md.y - L * 0.19, r: L * 0.13, lx: md.x, ly: 30 }, { key: 'belly', x: md.x, y: md.y + L * 0.19, r: L * 0.13, lx: md.x + 150, ly: H - 26 }, { key: 'flanks', x: md.x, y: md.y, r: L * 0.1, lx: md.x - 150, ly: H - 26 }] /* round 157: the labels stand off the body, on leader lines */;
    drawBody(x, p, tier); const n = seaCount(g); drawZones(x, SEA_SLOTS, zones, lit(), hot, n, cap, performance.now() / 1000);
    if (hand) { const s2 = partSpots(p).filter((s) => s.q.k === hand!.k); x.save(); x.strokeStyle = '#ffe27a'; x.lineWidth = 3; for (const s of s2) { x.beginPath(); x.arc(s.x, s.y, 26 + 4 * Math.sin(performance.now() / 160), 0, 7); x.stroke(); } x.restore(); }
    requestAnimationFrame(draw); };
  const over = (g: Genome) => { const n = seaCount(g), cp = seaCap(tier, g); return SEA_SLOTS.filter((d) => n[d.key] > cp[d.key]).map((d) => d.key); };
  const refresh = () => { const { g, bad } = build(); for (const b of bad) put.splice(put.indexOf(b), 1); const c = cost(), poor = c > sim.dna, cap = seaCap(tier, g), full = over(g);
    $('sh-slots').innerHTML = slotBar(SEA_SLOTS, chips(), cap, lit(), hot);
    $('sh-view').querySelectorAll<HTMLElement>('button').forEach((b) => b.classList.toggle('on', b.dataset.t === view)); box.hidden = view !== 'parts'; $('sh-moves').hidden = view !== 'body';
    $('sh-moves').querySelectorAll<HTMLElement>('.bp').forEach((b) => { const k = b.dataset.m!, on = moves.includes(k); b.classList.toggle('placed', on); b.querySelector('.dna')!.textContent = on ? '' : fresh().length || moves.length ? `${BODY_MOVE[k].cost} DNA` : 'free'; }); $('sh-kits').innerHTML = famHtml(famRows('sea', new Set(live(g).map((p) => p.k)), g.shape, (k) => PART[k as PartKey].name.toLowerCase(), (b) => FRAME_NAME[b] ?? b)) /* round 162 */ + kitList(seaKits(g));
    $('sh-dna').innerHTML = `DNA ${Math.floor(sim.dna)}${c ? ` · this build costs <b>${c}</b>` : fresh().length ? ' · the first new part is free' : ''}`;
    box.querySelectorAll<HTMLElement>('.bp').forEach((b) => { const k = b.dataset.k as PartKey, on = put.some((p) => p.fresh && p.k === k); b.classList.toggle('placed', on); b.classList.toggle('on', hand?.k === k); b.querySelector('.dna')!.textContent = on ? '' : fresh().length ? `${PART[k].cost} DNA` : 'free'; });
    const changed = put.length > 0 || moves.length > 0 || keep.length < base.parts.length; go.disabled = !changed || poor || full.length > 0; go.textContent = poor ? 'Not enough DNA' : full.length ? `Too much on the ${full.join(' and ')}` : fresh().length || moves.length ? `Grow ${[...moves.map((k) => BODY_MOVE[k].name.toLowerCase()), ...fresh().map((p) => PART[p.k].name.toLowerCase())].join(' and ')}` : changed ? 'Keep this body' : 'Grow it';
    if (full.length && !said) said = `Your ${full.join(' and ')} now hold${full.length > 1 ? '' : 's'} fewer parts than you wear there: take one off.`;
    sayEl.innerHTML = (said ? said + '<br>' : '') + trade(g); wire(); };
  const pick = (k: PartKey) => { const j = put.findIndex((p) => p.fresh && p.k === k); if (j >= 0) { put.splice(j, 1); hand = null; said = `<b>${PART[k].name}</b> taken back.`; au.sfx.snap(); refresh(); return; }
    const t = [...put], r = seaBest(build().g, tier, k, addPart, cloneGenome); if (!('g' in r)) { said = `<b>${PART[k].name}:</b> ${r.why}`; hand = { k, at: -1 }; refresh(); return; }
    t.push({ k, slot: r.slot, fresh: true }); if (cost(t) > sim.dna) { said = `<b>${PART[k].name}</b> costs ${PART[k].cost} DNA: you have ${Math.floor(sim.dna)}.`; refresh(); return; }
    put = t; hand = { k, at: put.length - 1 }; au.sfx.grow(); said = `<b>${PART[k].name}</b> grows on your ${r.slot}. ${shedCard(sim, k).cost} The lit places are where else it can go.`; refresh(); };
  const to = (slot: SeaSlot) => { if (!hand || !lit().has(slot)) return; const k = hand.k; let t = [...put];
    if (typeof hand.at === 'number' && hand.at >= 0) t[hand.at] = { ...t[hand.at], slot }; else if (typeof hand.at === 'string') { const i = +hand.at.slice(1); keep = keep.filter((q) => q !== i); t.push({ k, slot, fresh: false }); } else { t.push({ k, slot, fresh: true }); if (cost(t) > sim.dna) { said = `Not enough DNA for ${PART[k].name.toLowerCase()}.`; refresh(); return; } }
    const { bad } = build(t); if (bad.length) { if (typeof hand.at === 'string') keep = [...keep, +hand.at.slice(1)].sort((a, b) => a - b); const r = seaPlace(build().g, tier, k, slot, addPart, cloneGenome); said = `<b>${PART[k].name}:</b> ${'why' in r ? r.why : 'it does not fit there.'}`; au.sfx.snap(); refresh(); return; }
    put = t; hand = { k, at: put.findIndex((p) => p.k === k && p.slot === slot) }; ghost = null; au.sfx.ui(); said = `<b>${PART[k].name}</b> moved to your ${slot}.`; refresh(); };
  const drop = (id: string) => { if (id[0] === 'b') { const i = +id.slice(1); if (base.parts[i]?.loan) return; keep = keep.filter((q) => q !== i); said = `<b>${PART[base.parts[i].k].name}</b> taken off: its place is free.`; } else { const j = +id.slice(1), p = put[j]; put.splice(j, 1); said = `<b>${PART[p.k].name}</b> ${p.fresh ? 'taken back' : 'taken off'}.`; } hand = null; au.sfx.snap(); refresh(); };
  const wire = () => { $('sh-slots').querySelectorAll<HTMLElement>('.sl-slot').forEach((el) => { const sl = el.dataset.slot as SeaSlot; el.onclick = (e) => { if ((e.target as HTMLElement).closest('.sl-x')) return; to(sl); }; el.onpointerenter = () => { if (lit().has(sl)) { hot = sl; ghostAt(sl); } }; el.onpointerleave = () => { hot = null; ghost = null; }; });
    $('sh-slots').querySelectorAll<HTMLButtonElement>('.sl-x').forEach((b) => { b.onclick = () => drop(b.dataset.id!); }); };
  /** Pointing at a lit place: the animal drawn with the part in hand there, before the click. */
  const ghostAt = (sl: SeaSlot) => { if (!hand) return; const t = [...put]; if (typeof hand.at === 'number' && hand.at >= 0) t[hand.at] = { ...t[hand.at], slot: sl }; else if (hand.at === -1) t.push({ k: hand.k, slot: sl, fresh: true }); else return; ghost = build(t).bad.length ? null : t; };
  const xy = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height] as const; };
  cv.onpointermove = (e) => { const [X, Y] = xy(e), z = hand ? zoneAt(zones, X, Y, lit()) : null; if (z !== hot) { hot = z; ghost = null; if (z) ghostAt(z); $('sh-slots').querySelectorAll<HTMLElement>('.sl-slot').forEach((el) => el.classList.toggle('hot', el.dataset.slot === z)); } };
  cv.onpointerleave = () => { hot = null; ghost = null; };
  cv.onpointerdown = (e) => { const [X, Y] = xy(e), z = hand ? zoneAt(zones, X, Y, lit()) : null; if (z) { to(z); return; }
    const { g } = build(), len = Math.min(W * 0.5 / g.len, 470), p = { ...straight(g, W * 0.5, H * 0.53, len, 0), amp: 0, legible: true }, s = partSpots(p).filter((q) => !q.q.loan).sort((a, b) => Math.hypot(a.x - X, a.y - Y) - Math.hypot(b.x - X, b.y - Y))[0];
    if (!s || Math.hypot(s.x - X, s.y - Y) > 46) { hand = null; said = ''; refresh(); return; }
    const j = put.findIndex((q) => q.k === s.q.k), i = keep.find((q) => base.parts[q].k === s.q.k && Math.abs(base.parts[q].s - s.q.s) < 0.02 && base.parts[q].side === s.q.side);
    hand = j >= 0 ? { k: s.q.k, at: j } : i !== undefined ? { k: s.q.k, at: 'b' + i } : null; if (hand) { au.sfx.ui(); said = `<b>${PART[s.q.k].name}</b> picked up: ${PART[s.q.k].does} Point at a lit place to move it there, or take it off with ✕ below.`; } refresh(); };
  /** Round 157: a body change, on or off; the picture changes at once, and a change that leaves a place over-full says so. */
  const body = (k: string) => { const M = BODY_MOVE[k]; if (moves.includes(k)) { moves = moves.filter((q) => q !== k); said = `<b>${M.name}</b> taken back.`; au.sfx.snap(); refresh(); return; }
    const t = [...moves.filter((q) => { const A = BODY_MOVE[q].axis; return !(A === M.axis || (A === 'frame' && M.axis === 'shape') || (M.axis === 'frame' && A === 'shape') || (A === 'frame' && M.axis === 'sides') || (M.axis === 'frame' && A === 'sides')); }), k];
    if (cost(put, t) > sim.dna) { said = `<b>${M.name}</b> costs ${M.cost} DNA: you have ${Math.floor(sim.dna)}.`; refresh(); return; }
    moves = t; au.sfx.grow(); const before2 = seaCap(tier, build(put, []).g), now = seaCap(tier, build().g), d = SEA_SLOTS.map((q) => now[q.key] - before2[q.key] ? `${now[q.key] > before2[q.key] ? '+' : '−'}${Math.abs(now[q.key] - before2[q.key])} ${q.name.toLowerCase()}` : '').filter(Boolean);
    said = `<b>${M.name}.</b> ${M.does}${d.length ? ` Places: ${d.join(', ')}.` : ''}`; refresh(); };
  $('sh-view').querySelectorAll<HTMLButtonElement>('button').forEach((b) => { b.onclick = () => { view = b.dataset.t as typeof view; au.sfx.ui(); refresh(); }; });
  $('sh-moves').innerHTML = ''; for (const k of bodyO) { const M = BODY_MOVE[k], b = document.createElement('button'), gk = keepWidth(applyMoves(cloneGenome(base), [k])), cv2 = document.createElement('canvas'); cv2.width = 128; cv2.height = 128; b.className = 'bp'; b.dataset.m = k;
    const c0 = seaCap(tier, base), c1 = seaCap(tier, gk), dl = SEA_SLOTS.map((q) => c1[q.key] - c0[q.key] ? `${c1[q.key] > c0[q.key] ? '+' : '−'}${Math.abs(c1[q.key] - c0[q.key])} ${q.name.toLowerCase()}` : '').filter(Boolean).join(' · ');
    const x2 = cv2.getContext('2d')!; drawBody(x2, { ...straight(gk, 64, 64, Math.min(108 / gk.len, 100), 0), amp: 0 }, tier);
    b.innerHTML = `<span class="ic"></span><span><small>Body${dl ? ' · ' + dl : ''}</small><span class="dna"></span><h3>${M.name}</h3><p class="gift">${M.does}</p></span>`; b.querySelector('.ic')!.replaceWith(cv2); b.onclick = () => body(k); $('sh-moves').append(b); }
  box.innerHTML = ''; for (const k of o) { const P = PART[k], c = shedCard(sim, k), b = document.createElement('button'); b.className = 'bp'; b.dataset.k = k;
    b.innerHTML = `<span class="ic"></span><span><small>${P.group === 'Defense' ? 'Armour' : P.group} · ${seaSlotsFor(k).join(', ')}</small><span class="dna"></span><h3>${P.name}</h3><p class="gift">+ ${c.gain}</p><p class="price">− ${c.cost}</p></span>`; b.querySelector('.ic')!.replaceWith(pics(128, k));
    b.onclick = () => pick(k); b.onpointerenter = () => { if (!hand) { sayEl.innerHTML = `<b>${P.name}</b> ${P.does}`; } }; box.append(b); }
  go.onclick = () => { const { g } = build(); au.sfx.grow(); if (!put.length && !moves.length && keep.length === base.parts.length) { sim.takeShed(null); } else sim.takeBuild(g, fresh().map((p) => p.k), cost()); shedApi = null; dashQ = shockQ = false; down.clear(); last = performance.now(); write(); show('play'); };
  $('sh-skip').onclick = () => { sim.takeShed(null); shedApi = null; show('play'); }; said = ''; refresh(); show('shed'); requestAnimationFrame(draw); point(box.firstElementChild);
  shedApi = { pick, to, drop, body, state: () => ({ put: put.map((p) => ({ ...p })), moves: [...moves], cost: cost(), slots: seaCount(build().g), cap: seaCap(tier, build().g) }) };
}
function settle(k: MutKey | null) {
  if (!sim.run?.draft || performance.now() - askedAt < 450) return; au.sfx.ui(); sim.take(k); dashQ = shockQ = false; down.clear(); last = performance.now();
  if (sim.run.draft) { sim.evs = sim.evs.filter((e) => e.k !== 'draft'); drafting(); } else if (sim.fork) choose(); else show('play'); write();
}
/** The parts a mutation works with: lit when they are on the body, plain when the line has them, dark when they are still to be found. */
function fitting(k: MutKey): HTMLElement[] {
  const g = sim.me.g, q = bondOf(k, g), B = BONDS[k], row = document.createElement('div'), p = document.createElement('p'); row.className = 'ps'; const on = (x: PartKey) => live(g).some((y) => y.k === x);
  if (k !== 'junk') for (const x of [...B.with].sort((a, b) => +on(b) - +on(a) || +sim.parts.has(b) - +sim.parts.has(a)).slice(0, 6)) { const s = document.createElement('span'), have = sim.parts.has(x); s.className = on(x) ? 'worn' : have ? 'have' : ''; s.title = have || on(x) ? partName(x) : 'A part you have not found'; s.append(pics(72, x, !have && !on(x))); row.append(s); }
  p.innerHTML = `${q ? '<span class="now">With what you wear:</span>' : 'With any of these:'} ${B.does}`; return k === 'junk' ? [p] : [row, p];
}
/** What this line has become: as pictures, or in words for the pause screen. */
function have(box: HTMLElement, words: boolean) {
  const r = sim.run; box.innerHTML = !r || bot ? '' : words ? (r.muts.length ? '<h2>What your line has become</h2>' : '') + sim.pairs.map((p) => `<div class="mline duo"><b>${p.name}</b><p>${MUT[p.of[0]].name} and ${MUT[p.of[1]].name.toLowerCase()}. ${p.does}</p></div>`).join('') + r.muts.map(line).join('') : r.muts.map((m) => mu(m)).join('');
}
const line = (k: MutKey) => `<div class="mline">${mu(k)}<div><b>${MUT[k].name}</b><p>${MUT[k].gift} <span class="price">${MUT[k].price}</span></p><p class="fit">${!bot && sim.bond(k) ? '<b>Working with your parts:</b>' : `With ${BONDS[k].with.slice(0, 4).map((p) => PART[p].name.toLowerCase()).join(', ')}:`} ${BONDS[k].does}</p></div></div>`;

// ── The end of a line ────────────────────────────────────────────────────────
/** Writes the line into the record of lost ones, and opens what it earned. */
/** Round 37: names that only fit a line that died out (the critic saw "the unlucky" on a won screen). */
const LOST_ONLY = ['the unlucky', 'the last'];
function bury(won: boolean): Relict {
  const r = sim.run!, used = new Set(meta.lines.map((l) => l.name)), from = began(sim.me.g).name, names = KIN_NAMES.filter((n) => !won || !LOST_ONLY.includes(n)).map((n) => `${from} ${n}`), free = names.filter((n) => !used.has(n)), name = (free.length ? free : names)[Math.floor(Math.random() * (free.length || names.length))];
  const line: Relict = { g: cloneGenome(sim.me.g), tier: sim.tier, muts: [...r.muts], name, by: r.by, at: sim.T.title, gens: sim.gen, won, level: r.level, min: sim.time / 60 }; meta.lines.unshift(line); meta.lines = meta.lines.slice(0, 24); /* round 144 */ /* round 161: the campaign's goal pays at the line's end */ const L161 = r.line161, met161 = !!L161 && !L161.ended && goalMet(L161, { tier: sim.tier, won, kills: sim.kills }); if (L161 && !L161.ended) L161.ended = won ? 'won' : 'lost'; fossilsGot = (met161 ? earn(purse(), GOAL[L161!.goal].pay) : 0) + earn(purse(), Math.max(0, heatPay(fossilsFor({ tier: sim.tier, won, fresh: Object.keys(sim.log).filter((k) => !bookAt.has(k)).length }), heatOf('s', r.heat ?? [])) /* round 158 */ - (r.shore ?? 0) /* round 149: what the shore already paid */)); seen158('s', sim.me.g.parts.map((p) => p.k)); heat158 = heatEnd('s', r.heat, won || !!r.shore, runSeed() ?? ''); meta.runs++; meta.far = Math.max(meta.far, sim.tier + (won ? 1 : 0)); rung = false;
  if (won) { meta.wins++; if (r.level >= meta.top && meta.top < LADDER.length - 1) { meta.top = r.level + 1; rung = true; } } keepMeta(); localStorage.removeItem(RUN); localStorage.setItem(BOOK, JSON.stringify(book)); return line;
}
let rung = false; /** Round 158: the heat line for the end screen. */ let heat158 = '';
/** Drawn at once with what has loaded (round 37: the critic saw the end screen's left half empty), and again when every body picture is in. */
const fossil = (k: HTMLCanvasElement, l: Relict, size: number) => { const x = k.getContext('2d')!, draw = () => { x.clearRect(0, 0, k.width, k.height); x.filter = 'sepia(.75) saturate(.75) brightness(.92) contrast(1.15) drop-shadow(0 5px 5px rgba(0,0,0,.75))'; drawBody(x, { ...straight(l.g, k.width / 2, k.height / 2, size), amp: 0.05, look: new Set(l.muts) }, l.tier); x.filter = 'none'; }; draw(); preload(BODY_ART).then(draw); };
const living = (k: HTMLCanvasElement, l: Relict, size: number) => { const x = k.getContext('2d')!, draw = () => { x.clearRect(0, 0, k.width, k.height); x.filter = 'drop-shadow(0 8px 10px rgba(0,0,0,.6))'; drawBody(x, { ...straight(l.g, k.width / 2, k.height / 2, size), amp: 0.05, look: new Set(l.muts) }, l.tier); x.filter = 'none'; }; draw(); preload([...BODY_ART, ...SKIN_ART]).then(draw); };
function grave(l: Relict) {
  /* Round 137: a line that outlived the ice is shown alive, in its own colours and look, on open water; a line that died is a fossil */
  const T = sim.T; $('grave').classList.toggle('won', l.won); if (l.won) living($<HTMLCanvasElement>('g-body'), l, 640 / Math.max(1, l.g.len)); else fossil($<HTMLCanvasElement>('g-body'), l, 640 / Math.max(1, l.g.len));
  { /* the whole line, sea by sea, and what each sea chose; and every part it learned, in the order it learned them */ const N = Math.min(TIERS.length, l.tier + 1); $('g-chose').innerHTML = N >= 2 ? lineStrip($<HTMLCanvasElement>('g-line'), N) || 'Your family, sea by sea.' : '';
    const got = [...sim.parts], box = $('g-learned'); box.innerHTML = got.length ? `<h3>What your line learned<span>${got.length} ${got.length === 1 ? 'part' : 'parts'}</span></h3>` : ''; for (const k of got) { const f = document.createElement('figure'); f.title = PART[k].does; f.append(pics(72, k)); f.insertAdjacentHTML('beforeend', `<figcaption>${partName(k)}</figcaption>`); box.append(f); } } { const L = sim.run?.line161, box = $('g-family'); box.innerHTML = L ? familyHtml(L, l) : ''; } /* round 161 */ $('g-name').textContent = l.name; $('g-when').textContent = l.won ? `Still swimming, ${T.ma} million years ago` : `Extinct, ${T.ma} million years ago`;
  $('g-how').textContent = l.won ? 'The ice drank the sea, some 85 of every hundred kinds of sea animal died out, and this one did not.' : `${/^(the|toxic)/.test(l.by) ? l.by[0].toUpperCase() + l.by.slice(1) : l.by} ate the last of them at ${T.title}. ${l.tier >= 7 ? 'They had outlived the whole Cambrian.' : l.tier >= 4 ? 'They had come a long way from the garden.' : 'Most lines end like this, and early.'}`.replace(/^(The (?:dead water|ice|mudslide|open air)|Toxic algae) ate/, '$1 killed');
  $('g-nums').innerHTML = [[`${l.tier + 1} of 11`, 'seas'], [l.min < 1 ? Math.max(1, Math.round(l.min * 60)) + ' s' : Math.round(l.min) + ' min', 'swimming'], [String(l.gens), 'generations'], [String(sim.kills), 'animals killed'], [LADDER[l.level].name, 'ladder']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('');
  $('g-muts').innerHTML = sim.pairs.map((p) => `<div class="mtag duo"><b>${p.name}</b></div>`).join('') + l.muts.map((m) => `<div class="mtag">${mu(m)}<b>${MUT[m].name}</b></div>`).join('');
  $('g-new').innerHTML = fossilLine() + heat158 /* round 158 */ + (rung ? `<div class="mline duo"><small>The ladder goes on</small><br><b>${LADDER[l.level + 1].name}</b><p>${LADDER[l.level + 1].rule}</p></div>` : '') + freshB.map((b) => `<div class="mline duo"><small>Opened by this line</small><br><b>${b.name}</b><p>${[...b.parts.map(partName), ...inBatch(b.key).map((k) => MUT[k].name)].join(', ')}</p></div>`).join('') + fresh.map((k) => `<div class="mline">${mu(k)}<div><small>Found by this line</small><br><b>${MUT[k].name}</b><p>${MUT[k].gift}</p></div></div>`).join('') + nearlyOpen();
  $('g-new').querySelectorAll<HTMLCanvasElement>('canvas.nearpic').forEach((k) => { const b = BEAST[k.dataset.beast!]; if (b) preload(['a_' + b.id]).then(() => portrait(k.getContext('2d')!, b, k.width, k.height)); });
  if (rung) step = l.level + 1; $('g-again').textContent = `Lay another ${START[plan]?.name ?? 'egg'}`; $('g-again').onclick = () => { au.sfx.ui(); counted = true; $('s-go').click(); }; $('g-other').onclick = () => { counted = true; cards(); show('start'); }; $('g-title').onclick = () => $('p-quit').click(); $('g-lines').onclick = () => openLines('grave'); au.sfx.grow(); show('grave'); point($('g-again'));
}
/** Every mutation there is, how to find the rest, what they make together, and the lines that are gone. */
function openLines(from: Mode) {
  before = from; const got = opened(meta.feats, meta.batches), box = $('n-list'); $('n-count').textContent = `${meta.batches!.length} of ${BATCHES.length} sets, ${STARTS.filter((s) => !shut(s.id)).length} of ${STARTS.length} animals and ${got.length} of ${MUTS.length} mutations open. ${meta.runs} ${meta.runs === 1 ? 'line' : 'lines'}, ${meta.wins} still swimming.`;
  box.innerHTML = `<h3>The cell: cells to start as<span>Each opens for good by a deed in the cell stage. Pick one when you play the cell stage on its own.</span></h3><div class="batches cellb">${STRAINS.map((s) => { const c = cm(), o = isOpen(c, s.key); return `<div class="batch${o ? ' got' : ''}"><h4>${s.name}</h4><p>${s.gift}${s.cost ? ' ' + s.cost : ''}</p><p class="need">${o ? 'Open' : `${s.deed!.text}: ${progress(c, s)} of ${s.deed!.n}`}</p></div>`; }).join('')}</div><h3>The cell: how deep the water is<span>Finish a cell run in the deepest water open to open the next. Cell runs: ${cm().runs}, finished ${cm().wins}.</span></h3><div class="batches cellb">${WATERS.map((w, i) => `<div class="batch${i <= cm().top ? ' got' : ''}"><h4>${w.name}</h4><p>${w.rule}</p><p class="need">${i <= cm().top ? (cm().best[i] ? 'Best: ' + mmss(cm().best[i]) : 'Open') : 'Finish a run in ' + WATERS[i - 1].name}</p></div>`).join('')}</div><h3>The cell: wild organelles<span>One of three is offered at a run's first division, to keep for the run. Each one opens for good by a deed.</span></h3><div class="batches cellb wildb">${WILDS.map((w) => { const got = wildOpen(cm()).includes(w.key); return `<div class="batch${got ? ' got' : ''}" style="--wc:${w.color}"><img src="art/w_${w.key}.webp" alt=""><h4>${w.name}</h4><p>${w.does}</p><p class="need">${got ? 'Open' : `${w.deed!.text}: ${wildProgress(cm(), w)} of ${w.deed!.n}`}</p></div>`; }).join('')}</div><h3>New things for evolution to use<span>Each set opens for good, in every kind of game, when its deed is done.</span></h3><div class="batches"></div><h3>From the ice<span>The end of the Ordovician, in the last sea of a run. Waves lived through in one run, at best: ${meta.ice ?? 0}.</span></h3><div class="batches">${ICE_BOONS.map((b) => `<div class="batch${(meta.ice ?? 0) >= b.n ? ' got' : ''}"><h4>${b.name}</h4><p>${b.does}</p><p class="need">${(meta.ice ?? 0) >= b.n ? 'Open' : `Live through ${b.n} ${b.n === 1 ? 'wave' : 'waves'} of the ice`}</p></div>`).join('')}</div><h3>Animals to begin as<span>Any games together count.</span></h3><div class="batches">${STARTS.filter((s) => shut(s.id)).map((s) => `<div class="batch"><h4><i>${s.name}</i></h4><p class="need">${DEEDS[s.id].text}. ${done(DEEDS[s.id])} of ${DEEDS[s.id].n}</p>${meter(DEEDS[s.id])}</div>`).join('') || '<p>Every one of them is open.</p>'}</div><h3>Body plans<span>Made in the egg, from what a body is made of, what lies over it and what runs along it. ${(meta.plans ?? []).length} of ${BODY_PLANS.length} found.</span></h3><div class="batches">${BODY_PLANS.map((p) => `<div class="batch${meta.plans?.includes(p.key) ? ' got' : ''}"><h4>${p.name}</h4><p>${p.does}</p><p class="need">${(Object.entries(p.need) as [Layer, string[] | null][]).filter(([, w]) => w).map(([l, w]) => BUILD[l + ':' + w![0]].name).join(' + ')}</p></div>`).join('')}</div><h3>Mutations<span>They only add choices. No line starts stronger than the first one did.</span></h3><div class="mgrid">${[...MUTS].sort((a, b) => +got.includes(b.key) - +got.includes(a.key)).map((m) => got.includes(m.key) ? line(m.key) : `<div class="mline shut">${mu(m.key).replace(/title="[^"]*"/, '')}<div><b>Not found yet</b><p>${m.feat ? FEATS[m.feat] : BATCHES.find((b) => b.key === m.batch)!.deed.text}.</p></div></div>`).join('')}</div><h3>What two of them make</h3><div class="mgrid">${PAIRS.map((p) => p.of.every((k) => got.includes(k)) ? `<div class="mline duo"><b>${p.name}</b><p>${MUT[p.of[0]].name} and ${MUT[p.of[1]].name.toLowerCase()}. ${p.does}</p></div>` : '<div class="mline duo shut"><b>Not found yet</b><p>One half of it is still missing.</p></div>').join('')}</div><h3>Lost lines<span>${meta.lines.some((l) => !l.won) ? 'One of these may still be out there when you start again.' : 'None yet.'}</span></h3><div class="lost"></div>`;
  const sets = box.querySelector('.batches:not(.cellb)')!; for (const b of BATCHES) { const open = meta.batches!.includes(b.key), d = document.createElement('div'); d.className = 'batch' + (open ? ' got' : ''); d.innerHTML = `<h4>${b.name}</h4><p>${b.line}</p><div class="row"></div><p class="need">${open ? 'Open' : `${b.deed.text}. ${done(b.deed)} of ${b.deed.n}`}</p>${open ? '' : meter(b.deed)}`; const r = d.querySelector('.row')!; for (const p of b.parts) { const f = document.createElement('figure'); f.title = PART[p].does; f.append(pics(110, p, !open)); f.insertAdjacentHTML('beforeend', `<figcaption>${partName(p)}</figcaption>`); r.append(f); } for (const k of inBatch(b.key)) r.insertAdjacentHTML('beforeend', `<figure>${mu(k)}<figcaption>${MUT[k].name}</figcaption></figure>`); sets.append(d); }
  const row = box.querySelector('.lost')!; for (const l of meta.lines) { const d = document.createElement('div'), k = document.createElement('canvas'); k.width = 360; k.height = 170; d.append(k); d.insertAdjacentHTML('beforeend', `<b>${l.name}</b><small>${l.won ? 'Outlived the Ordovician' : `Reached ${l.at ?? TIERS[l.tier].title}. Ended by ${l.by}`}</small><small>${LADDER[l.level].name}, ${Math.round(l.min)} min, ${l.muts.length} mutations</small>`); row.append(d); fossil(k, l, 210 / Math.max(1, l.g.len)); }
  show('lines');
}
$('n-back').onclick = () => show(before);
/** Two or three real places, and what each would cost and give. */
/** Round 38 (Collins: "at each crossing, tell the player in one short line what their sea selected for and show it on their animal"):
 *  over the ways on, the animal as it came into this sea and as it leaves, both on this sea's own water, and who lived and why. */
/** Compare the same pose before and after selection. Keep both visible at rest. */
function specimen(g: Genome, id: 'was' | 'now', caption: string) {
  const hue = seenHue(g);
  return `<figure class="${id}"><div class="sample"><canvas id="f-${id}" width="400" height="190"></canvas></div>
    <figcaption><strong>${caption}</strong><span style="--tone:hsl(${hue},58%,52%)">${hueName(hue)}</span></figcaption></figure>`;
}
function revealSelection(pair: HTMLElement) {
  const sample = pair.querySelector<HTMLElement>('.now .sample')!;
  const old = $<HTMLCanvasElement>('f-was'), overlay = document.createElement('canvas');
  overlay.width = old.width; overlay.height = old.height;
  overlay.getContext('2d')!.drawImage(old, 0, 0);
  overlay.className = 'reveal';
  sample.append(overlay);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    overlay.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 100% 0 0)' }],
      { duration: 1450, easing: 'ease-in-out' });
  }
  sample.onpointermove = e => {
    for (const animation of overlay.getAnimations()) animation.cancel();
    const box = sample.getBoundingClientRect();
    sample.style.setProperty('--cut', 100 * Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)) + '%');
    sample.classList.add('comparing');
  };
  sample.onpointerleave = () => sample.classList.remove('comparing');
}
function chose() {
  const m = sim.mark, el = $('f-chose'); el.hidden = !m; if (!m) return;
  choseShown = m.tier;
  const tier = sim.tier, bg = sim.T.bg, now = sim.me.g;
  const was = m.before.first && !now.first ? oval(m.before, tier) : m.before;
  const paint = (g: Genome, id: string) => {
    const c = $<HTMLCanvasElement>(id), x = c.getContext('2d')!;
    sea(x, c, bg);
    const L = Math.min(230 / Math.max(1, g.len), 116 / 0.6);
    drawBody(x, { ...straight(g, c.width / 2, c.height * 0.52, L, 1), amp: 0.04 }, tier);
  };
  const gift = m.changes.find(c => c.part);
  el.innerHTML = `<div class="pair">${m.same ? specimen(now, 'now', 'Unchanged') :
    specimen(was, 'was', 'Before') + '<b class="to">&rarr;</b>' + specimen(now, 'now', gift?.short ?? 'After')}
    ${m.same ? '' : '<small>Move across the right picture to compare</small>'}</div>${(() => { /* Round 80 (R78b, the round 78 critic: the same "now blue ... that is natural selection" panel opens almost every sea choice, word for word): the whole lesson the first 3 times (RULE stays the same words, so the pattern is learnt), then one line: what changed and why, the rest on hover. */
    const full = `${m.changes.map((c) => c.kid ? `<p class="kid">${c.kid}</p>` : '').join('')}${m.lines.map((l) => `<p class="long">${l}</p>`).join('')}<p class="rule">${RULE}</p>`, told = meta.toldSel ?? 0, short = told >= 3;
    if (choseTold !== m) { choseTold = m; meta.toldSel = told + 1; keepMeta(); }
    const tip = [...m.changes.map((c) => c.kid ?? ''), ...m.lines, RULE].filter(Boolean).join(' ').replace(/<[^>]+>/g, '').replace(/"/g, '&quot;');
    return `<div class="why${short ? ' brief' : ''}"${short ? ` title="${tip}"` : ''}><small>What happened in ${m.sea}</small>${m.changes.map((c) => `<b class="chg">${c.short}</b>${short && c.why ? `<span class="chw">${c.why}</span>` : ''}`).join(' ')}${short ? `<p class="rule">Natural selection again: the young that fit this sea lived.</p>` : full}</div>`; })()}`;
  const pair = el.querySelector<HTMLElement>('.pair')!;
  preload(['bg_' + bg, ...BODY_ART, ...SKIN_ART]).then(() => {
    if (!pair.isConnected) return;
    paint(now, 'f-now');
    if (!m.same) { paint(was, 'f-was'); revealSelection(pair); }
  });
}
function choose() {
  askedAt = performance.now(); chose(); forkRoute(); const box = $('f-ways'); box.innerHTML = ''; box.className = sim.fork!.length > 2 ? 'three' : ''; show('fork'); preload([...new Set(sim.fork!.flatMap((w) => tierArt(sim.tier + 1, w.site)))]);
  for (const w of sim.fork!) {
    const T = SITES[sim.tier + 1][w.site], G = BEAST[w.giant], b = document.createElement('button'); b.className = 'way'; const here = [...new Set([...T.small, ...T.peers, ...T.hunters, w.giant])], fresh = here.filter((i) => !book[i]).length, count = (p: PartKey) => here.filter((i) => BEAST[i].parts.includes(p)).length, age = ageOf(T), dawn = age > ageOf(sim.T), want = [...new Set(here.flatMap((i) => BEAST[i].parts))].filter((p) => !sim.parts.has(p) && PART_AGE[p][0] <= age && !sim.shut.has(p)).sort((x, y) => (dawn ? +(PART_AGE[y][0] === age) - +(PART_AGE[x][0] === age) : 0) || count(y) - count(x)).slice(0, 8);
    const k = document.createElement('canvas'); k.className = 'sea'; k.width = 900; k.height = 400; b.append(k); if (w.node !== undefined && sim.run?.map) { const n = sim.run.map.nodes[w.node]; b.dataset.n = String(n.id); b.style.setProperty('--k', KIND_LOOK[n.kind].color); b.classList.add('rk-' + n.kind); b.insertAdjacentHTML('beforeend', `<em class="rkind">${kindBadge(n.kind)}${KIND_NAME.s[n.kind][0]}<span>${KIND_NAME.s[n.kind][1]}</span></em>${offerHtml(seaArrive(sim, n, T.title), n.kind, n.mark)}`); } b.insertAdjacentHTML('beforeend', `<div class="txt"><small>${T.ma} million years ago · ${T.where}</small><h3>${T.title}</h3><p class="line">${T.line}</p><p class="twist">${T.twist}</p>${w.cond && w.cond !== 'calm' ? `<div class="year"><b>${COND[w.cond].name}</b><span class="risk">${COND[w.cond].risk}</span><span class="prize">${COND[w.cond].prize}</span></div>` : sim.run ? `<div class="year"><b>${COND.calm.name}</b><span>Nothing out of the way.</span></div>` : ''}${dawn ? `<p class="dawn">A new age: <b>${AGES[age].title}</b>. ${newIn(age).filter((p) => want.includes(p)).length} kinds of part are new here.</p>` : ''}<p>Ruled by <i>${G.name}</i>, ${size(G.cm)} long. ${fresh ? `${fresh} animals here are not in your book.` : 'You have eaten everything here before.'}</p><div class="got"><span>${want.length ? 'Parts you lack:' : 'You have every part found here.'}</span></div></div>`);
    for (const p of want) { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d')!; x.translate(48, 48); icon(x, p, 76); c.title = partName(p) + (dawn && PART_AGE[p][0] === age ? ' (new in this age)' : ''); if (dawn && PART_AGE[p][0] === age) c.className = 'new'; /* Pointing at a part names it on the card itself: a tooltip comes late and never with a pad. */ const lab = b.querySelector('.got span')!, was = lab.textContent; c.onpointerenter = () => { lab.innerHTML = '<b>' + partName(p) + '</b>: ' + PART[p].does; }; c.onpointerleave = () => { lab.textContent = was; }; /* Round 86: each part's name under its icon, not only on hover ("Parts you lack:" was a row of bare icons) */ const pt = document.createElement('div'); pt.className = 'pt' + (c.className ? ' new' : ''); pt.append(c); pt.insertAdjacentHTML('beforeend', `<i>${partName(p)}</i>`); pt.onpointerenter = c.onpointerenter; pt.onpointerleave = c.onpointerleave; c.onpointerenter = c.onpointerleave = null; b.querySelector('.got')!.append(pt); }
    preload(['bg_' + T.bg, 'a_' + G.id, ...T.peers.slice(0, 2).map((i) => 'a_' + i)]).then(() => { k.classList.add('drawn'); const x = k.getContext('2d')!; sea(x, k, T.bg); x.save(); x.filter = 'brightness(.12) opacity(.8) blur(2px)'; const L = Math.min(620, 330 / RATIO[G.id]); drawBeast(x, G.id, 560, 175, L, 1); x.restore(); T.peers.filter((i) => BEAST[i].life !== 'fixed').slice(0, 2).forEach((i, n) => { drawBeast(x, i, 150 + n * 130, 270 + n * 45, Math.min(130, 90 / RATIO[i]), n); }); });
    b.onclick = () => { if (!sim.fork || performance.now() - askedAt < 350) return; au.sfx.ui(); const was = ageOf(sim.T); sim.go(w); dashQ = shockQ = false; last = performance.now(); if (ageOf(sim.T) > was) { /* Collins, Dec 25 2026: "the narration should start when the video is and go into the beginning of play, not wait for the beginning of play": the new sea is told from the film's first frame (the film plays under him, as film() already lowers it while he talks); the old trigger at the start of play finds it said and stays quiet */ if (!bot && !stepBot) au.say('sea_' + sim.T.key); dawnOf(ageOf(sim.T), true); } else show('play'); }; box.append(b);
  }
  point(box.firstElementChild);
}
/** Into a new age: its film the first time (any click skips it), then what has just evolved here and which animals carry it. */
const seen = (f: string) => localStorage.getItem('arms-race.film.' + f) === '1' || (f === 'ordovician' && localStorage.getItem('arms-race.ordovician') === '1');
function dawnOf(a: Age, withFilm: boolean) {
  const A = AGES[a]; if (withFilm && !seen(A.film)) { film(A.film, () => { localStorage.setItem('arms-race.film.' + A.film, '1'); dawnOf(a, false); }); return; }
  const T = sim.T, here = [...new Set([...T.small, ...T.peers, ...T.hunters, T.apex, ...T.fixed])], parts = newIn(a).filter((p) => here.some((i) => BEAST[i]?.parts.includes(p)));
  const old = a > 0 ? (Object.keys(PART_AGE) as PartKey[]).filter((p) => PART_AGE[p][1] && PART_AGE[p][0] < a && sim.parts.has(p)).length : 0;
  $('ag-when').textContent = A.when; $('ag-title').textContent = A.title; $('ag-line').textContent = A.line;
  $('ag-have').textContent = old ? `You bring ${old} kinds of part from the ages before. These are new:` : 'New here:';
  const box = $('ag-parts'); box.innerHTML = ''; box.classList.toggle('many', parts.length > 12);
  for (const p of parts) { const who = here.filter((i) => BEAST[i]?.parts.includes(p)).map((i) => BEAST[i].name), d = document.createElement('div'); d.className = 'part'; d.title = PART_AGE[p][1]; const k = document.createElement('canvas'); k.width = k.height = 96; const x = k.getContext('2d')!; x.translate(48, 48); icon(x, p, 76); d.append(k); d.insertAdjacentHTML('beforeend', `<div><b>${partName(p)}</b><span>${PART[p].does}</span><small>${PART_AGE[p][1]} Here: ${who.slice(0, 3).join(', ')}.</small></div>`); box.append(d); }
  $('ag-film').hidden = !seen(A.film); $('ag-film').onclick = () => { au.sfx.ui(); film(A.film, () => dawnOf(a, false)); };
  $('ag-go').onclick = () => { au.sfx.ui(); dashQ = shockQ = false; last = performance.now(); show('play'); scene.snap(sim); };
  /* Dec 25 2026: the line itself, in the sea it is going into, wearing its look (every other screen between seas shows it) */ { const k = $<HTMLCanvasElement>('ag-me'), g = sim.me.g, tier = sim.tier, draw = () => { const x = k.getContext('2d')!; sea(x, k, T.bg); drawBody(x, { ...straight(g, k.width / 2, k.height * 0.55, Math.min(300 / Math.max(1, g.len), 140), 1), amp: 0.04 }, tier); }; draw(); preload(['bg_' + T.bg]).then(draw); }
  show('age'); point($('ag-go'));
}
/** Round 109 (R102d): when the line last ate (sim time), and in which sim, for the first sea's food pointer */
let mealAt = -1, mealSim: Sim | null = null; const HUNGRY = 15;
/** Round 111 (R110b, the round 110 critic: "Threats are announced but not shown ('Out of sight, below you')"): while the giant is out of view, the edge it is
 *  coming from glows red, more the nearer it is, and its shadow shows in the glow, turned the way it swims. Shown, not only told. */
function looming(n: { x: number; y: number; a: number; len: number; state: string; stun: number }): boolean {
  const W = cv.width, H = cv.height, r = devicePixelRatio, p = scene.toScreen(n.x, n.y); if (p.x > 0 && p.x < W && p.y > 0 && p.y < H) return false;
  const d = Math.hypot(n.x - sim.me.x, n.y - sim.me.y), near = Math.max(0, Math.min(1, 1 - (d - 500) / 1700)); if (near <= 0) return false;
  const spent = n.state === 'tired' || n.stun > 0, an = Math.atan2(p.y - H / 2, p.x - W / 2), k = Math.min(W / 2 / Math.abs(Math.cos(an) || 1e-6), H / 2 / Math.abs(Math.sin(an) || 1e-6)), ex = W / 2 + Math.cos(an) * k, ey = H / 2 + Math.sin(an) * k;
  const pulse = 0.85 + 0.15 * Math.sin(performance.now() / 300), R = (240 + 260 * near) * r, g = c.createRadialGradient(ex, ey, 0, ex, ey, R);
  g.addColorStop(0, spent ? `rgba(255,200,90,${0.7 * near * pulse})` : `rgba(255,60,40,${0.8 * near * pulse})`); g.addColorStop(1, 'rgba(255,60,40,0)');
  c.save(); c.fillStyle = g; c.fillRect(0, 0, W, H);
  /* the shadow: a long dark shape in the glow, as long as the giant is on screen (scaled), turned the way it swims, nearer the edge's middle as it comes */
  const L = Math.min(W * 0.4, n.len * scene.z * r * 0.9), sx = ex - Math.cos(an) * (L * 0.15 + 30 * r) * near, sy = ey - Math.sin(an) * (L * 0.15 + 30 * r) * near;
  c.translate(sx, sy); c.rotate(n.a); c.filter = `blur(${Math.round(10 * r)}px)`; c.fillStyle = `rgba(4,10,14,${0.35 + 0.45 * near})`; c.beginPath(); c.ellipse(0, 0, L / 2, L / 7, 0, 0, Math.PI * 2); c.fill(); c.restore(); return near > 0.25;
}
/** Arrows at the edge of the screen: your mate, a part, the shore, and what your antennae smell. */
/** Round 120 (R118c, round 118's critic: "prey drifts under the HUD panels: behind Health, behind DNA"): a panel with your animal, or something you can eat,
 * under it goes see-through, so what is under it can be seen and chased. It stays so 0.6 s after, so it does not flicker. */
const under: Record<string, number> = {};
function seeThrough() { const now = performance.now(), dpr = devicePixelRatio, pts: { x: number; y: number }[] = [];
  if (sim.deadT <= 0) for (const i of [0, 3, 6]) { const v = sim.me.spine[Math.min(i, sim.me.spine.length - 1)]; pts.push(scene.toScreen(v.x, v.y)); }
  for (const n of sim.npcs) if (preyOf(sim, n)) pts.push(scene.toScreen(n.x, n.y));
  for (const id of ['h-life', 'h-prog', 'h-gene']) { const el = document.getElementById(id); if (!el) continue; const r = el.getBoundingClientRect(); if (r.width < 4) continue;
    if (pts.some((p) => p.x / dpr > r.left - 12 && p.x / dpr < r.right + 12 && p.y / dpr > r.top - 12 && p.y / dpr < r.bottom + 12)) under[id] = now + 600; el.classList.toggle('under', (under[id] ?? 0) > now); } }
function marks() { seeThrough();
  if (scene.shot && scene.shotIn() > 0.1) return; /* round 172: no arrows or rings in a shot's frame */
  const W = cv.width, H = cv.height, r = devicePixelRatio, me = sim.me; c.setTransform(1, 0, 0, 1, 0, 0);
  const arrow = (x: number, y: number, col: string, big: number, a = 1) => { const p = scene.toScreen(x, y), m = 46 * r; if (p.x > m && p.x < W - m && p.y > m && p.y < H - m) return; const an = Math.atan2(p.y - H / 2, p.x - W / 2), k = Math.min((W / 2 - m) / Math.abs(Math.cos(an) || 1e-6), (H / 2 - m) / Math.abs(Math.sin(an) || 1e-6)), z = big * r; c.save(); c.globalAlpha = a; c.translate(W / 2 + Math.cos(an) * k, H / 2 + Math.sin(an) * k); c.rotate(an); c.fillStyle = col; c.strokeStyle = 'rgba(2,12,16,.7)'; c.lineWidth = 2 * r; c.beginPath(); c.moveTo(z, 0); c.lineTo(-z * 0.7, -z * 0.7); c.lineTo(-z * 0.3, 0); c.lineTo(-z * 0.7, z * 0.7); c.closePath(); c.stroke(); c.fill(); c.restore(); };
  /* Round 109 (R102d): in the first sea, a player who has eaten nothing for 15 s is shown the nearest thing their mouth can eat: a green ring on it, or an arrow at the edge while it is out of view, until they eat */
  if (mealSim !== sim || sim.time < mealAt) { mealSim = sim; mealAt = sim.time; }
  /* round 110 (the round 110 critic: "a green marker in a sea full of green things I can't eat"): white, not green; and the marked animal is held (sim.lure) */
  const hungry = !bot && sim.tier === 0 && !sim.mate && !sim.shore && !sim.fork && !sim.terror && sim.deadT <= 0 && sim.time - mealAt > HUNGRY, f = hungry ? meal(sim) : undefined; sim.lure = f?.n ?? null;
  if (f) { { arrow(f.x, f.y, '#f4fbff', 15); const p = scene.toScreen(f.x, f.y), k = 0.5 + 0.5 * Math.sin(performance.now() / 260); c.save(); c.shadowColor = '#000'; c.shadowBlur = 6 * r; c.strokeStyle = `rgba(246,251,255,${0.7 + 0.3 * k})`; c.lineWidth = 4.5 * r; c.beginPath(); c.arc(p.x, p.y, (38 + 10 * k) * r, 0, Math.PI * 2); c.stroke(); c.restore(); hint('meal', 'Hungry? The white ring is food. Touch it with your mouth.'); } }
  if (sim.mate) arrow(sim.mate.x, sim.mate.y, '#ffc07a', 17); { const n = sim.npcs.find((q) => q.apex && (q.seen > 0 || sim.waitsForGiant()) && q.hp > 0); /* round 112: the DNA panel dims while the giant looms (body.looming), so the glow and shadow are not behind it */ document.body.classList.toggle('looming', !!n && looming(n)); if (n) { arrow(n.x, n.y, n.state === 'tired' || n.stun > 0 ? '#ffd27a' : '#ff5a46', 18); } } /* round 94: the giant the bar names, whenever it is out of view (red; amber while it is spent) */ if (sim.shore) arrow(me.x, -1600, '#f2fff6', 19); for (const f of sim.food) if (f.kind === 'part') arrow(f.x, f.y, '#ffe08a', 13);
  if (me.st.smell) { const near = (x: number, y: number) => 1 - Math.hypot(x - me.x, y - me.y) / me.st.smell; const hs = sim.npcs.filter((n) => n.b.hunts && near(n.x, n.y) > 0).sort((a, b) => near(b.x, b.y) - near(a.x, a.y)).slice(0, 3); for (const n of hs) { const k = near(n.x, n.y); arrow(n.x, n.y, n.state === 'hunt' || n.state === 'lunge' ? '#ff5a46' : '#c9574a', n.apex ? 15 : 10, 0.35 + k * 0.65); } let b: { x: number; y: number } | null = null, bd = 1e9; for (const f of sim.food) if (f.kind === 'meat' ? me.st.meat : f.kind !== 'part' && me.st.plant && f.val > 1) { const d = Math.hypot(f.x - me.x, f.y - me.y); if (d < bd && d < me.st.smell) { bd = d; b = f; } } if (b) arrow(b.x, b.y, '#b9dc6a', 9, 0.8); }
  /* Dec 26 2026 (Collins: "maybe a way or early easy to get organ to sense them"): an eyespot (5 DNA) or an antenna catches the glint of a floating new part: a gold arrow at the edge, to 1,800 away */
  if (live(me.g).some((p) => p.k === 'spot' || p.k === 'feeler')) { let b: { x: number; y: number } | null = null, bd = 1800; for (const f of sim.food) if (f.kind === 'part') { const d = Math.hypot(f.x - me.x, f.y - me.y); if (d < bd) { bd = d; b = f; } } if (b) { arrow(b.x, b.y, '#ffd36e', 14, 0.95); hint('glint', 'The gold arrow: your eyespot has caught the glint of a new part.'); } }
}

// ── The card for a first kill ────────────────────────────────────────────────
let queue: Beast[] = [], cardT = 0, openAt = 0, shown: Beast | null = null, back: Mode = 'play';
const lives = (t: Tier, id: string) => [...t.small, ...t.peers, ...t.hunters, ...t.giants, ...t.fixed].includes(id);
const home = (b: Beast) => { const i = TIERS.findIndex((t) => lives(t, b.id)); return i >= 0 ? i : SITES.findIndex((p) => p.some((t) => lives(t, b.id))); };
const place = (b: Beast) => TIERS.find((t) => lives(t, b.id)) ?? SITES.flat().find((t) => lives(t, b.id)) ?? TIERS[0];
const ways = (b: Beast) => b.hunts ? 'Hunter' : b.life === 'fixed' ? 'Rooted to the sea floor' : b.life === 'drift' ? 'Drifter' : b.life === 'crawl' ? 'Walks or crawls' : 'Swimmer';
/** Everything the game has to say about one animal. From a kill it pauses the sea; from the species book it opens over it. */
/** Organs the first of a kind gave, to be told on its card. */
const gifts = new Map<string, { part: PartKey; lost?: PartKey }>();
/** Round 170 (a whole run read as a film: from 11:11 to 13:35 nine species cards were read one after another, "like reading a catalogue"): a sea
 *  narrates one or two of its animals, each one the player has just done something with: the first kill of a sea, a hunter, or an animal near
 *  your size or bigger, at least SPOT_GAP seconds after the last. The rest go into the species book quietly (a small card at the side, no voice). */
export const SPOT = { perSea: 2, gap: 75 };
let spotN = 0, spotAt = -1e9, spotClock = 0;
/** Round 170 (a scene replayed: "The giant gives up ..." twice in four minutes): the end of a giant's fight, said a different way each time in a run. */
const BOUT_WON = ['The giant of this sea is dead. For a while, nothing here hunts you.', 'The giant is dead. Its body will feed this whole sea for days.', 'Nothing this size has ever lost to an animal like you. Until now.'];
const BOUT_FLED = ['The giant gives up, and turns away into the dark. You are still alive, and that is enough.', 'It has had enough. The giant sinks back into the dark, and leaves this sea to you.', 'Outlasted. The giant turns away, still hungry, to look for easier prey.'];
let boutN = 0; const giantSaid = new Set<string>();
const boutLine = (a: string[]) => a[boutN++ % a.length];
function spotlight(b: Beast): boolean {
  if (spotN >= SPOT.perSea || spotClock - spotAt < SPOT.gap || sim.boutOn() || sim.terror) return false;
  const me = sim.cm() * sim.me.g.len, big = me > 0 && b.cm >= me * 0.8;
  if (spotN > 0 && !b.hunts && !big) return false;
  spotN++; spotAt = spotClock; return true;
}
function openCard(b: Beast, from: Mode) {
  const gift = from === 'play' ? gifts.get(b.id) : undefined; gifts.delete(b.id);
  shown = b; back = from; openAt = performance.now(); /* Dec 26 2026 (round 142, Collins: the animal pictures are tall "but not shown that way so they are always cut off"): a tall animal gets a tall frame where the card is one column (a phone) */ $('c-pic').classList.toggle('tall', (RATIO[b.id] ?? 0) >= 0.7); if (from !== 'play' || !stepBot) au.say('beast_' + b.id, from === 'play' ? 180 : 0); const log = book, got = BEASTS.filter((x) => log[x.id]).length, me = from === 'play' ? sim.cm() * sim.me.g.len : 0, k = me ? b.cm / me : 0; preload(['a_' + b.id, ...(b.hunts ? ['e_' + b.id] : [])]);
  $('c-text').innerHTML = `<small>${from === 'play' ? 'First kill. New in your species book' : `Taken ${log[b.id]} ${log[b.id] === 1 ? 'time' : 'times'}`}</small><h2><i>${b.name}</i></h2><p class="facts">${b.ma} million years ago. ${b.where}. ${size(b.cm)} long${k ? k > 1.15 ? `, ${k < 10 ? k.toFixed(1) : Math.round(k)} times your length` : k < 0.87 ? ', smaller than you' : ', about your size' : ''}.</p>${gift ? `<div class="gift"><canvas width="120" height="120"></canvas><div><small>It carried something your line never had</small><b>${partName(gift.part)}</b><span>${PART[gift.part].does}</span><span class="dim">${gift.lost ? `To make room, your line has lost: ${partName(gift.lost).toLowerCase()}. ` : ''}Call a mate (${pad.on ? 'Y' : label(keys.mate)}) to put it on.</span></div></div>` : ''}<p class="note">${b.note}${sim?.me.scars?.length && KIN[b.id].name === 'Trilobite' ? ' Like you, some trilobites survived attacks. If you found more healed bites on the right, would you blame the angle of attack or the way the prey turned?' : ''}</p>${LORE[b.id] ? `<p class="more">${LORE[b.id]}</p>` : ''}<p class="kin">One kind out of a larger group: <b>${KIN[b.id].name.toLowerCase()}</b>. ${KIN[b.id].line}</p><div class="had"><span>${ways(b)}${b.hard ? ', shelled' : ''}${b.spiny ? ', spined' : ''}. Carries</span><div id="c-parts"></div></div>`;
  for (const p of b.parts) { const el = document.createElement('figure'), c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d')!; x.translate(48, 48); icon(x, p, 72); el.append(c); const t = document.createElement('figcaption'); t.textContent = partName(p); el.append(t); if (from === 'play' && !sim.parts.has(p)) { el.className = 'want'; el.title = 'You do not have this yet'; } $('c-parts').append(el); }
  if (gift) { const x = $('c-text').querySelector<HTMLCanvasElement>('.gift canvas')!.getContext('2d')!; x.translate(60, 60); icon(x, gift.part, 100); au.sfx.find(); }
  $('c-count').textContent = `${got} of ${BEASTS.length} species`; $('c-go').textContent = from === 'play' ? 'Keep swimming' : 'Back to the book'; ($('c-stop').parentElement as HTMLElement).hidden = from !== 'play'; $<HTMLInputElement>('c-stop').checked = !set.cards; show('card');
}
function closeCard() { if (performance.now() - openAt < 350) return; shown = null; au.sfx.ui(); if (back === 'log') au.hushVoice(); dashQ = shockQ = false; down.clear(); if (back === 'log') { show('log'); return; } show('play'); if (queue.length) cardT = 0.25; }
$('c-go').onclick = closeCard; $('card').onclick = (e) => { if (e.target === $('card')) closeCard(); };
$<HTMLInputElement>('c-stop').onchange = (e) => { set.cards = !(e.target as HTMLInputElement).checked; if (!set.cards) { queue = []; for (const [from, g] of gifts) moments.push({ ...g, from }); gifts.clear(); } keep(); };
function drawCard(dt: number) { still += dt; const b = shown!, k = $<HTMLCanvasElement>('c-pic'), x = k.getContext('2d')!;
  /* Dec 26 2026 (Collins: "when it gives you the animal descriptions the videos are ... not shown that way so they are always cut off"): the canvas was drawn
   * 900 by 560 and the page stretched it over a box of another shape (tall on a tablet), cropping the animal's ends; it is now drawn at its box's own shape */
  { const r = Math.min(2, devicePixelRatio || 1), cw = Math.min(1800, Math.round(k.clientWidth * r)), ch = Math.min(1800, Math.round(k.clientHeight * r)); if (cw > 40 && ch > 40 && (k.width !== cw || k.height !== ch)) { k.width = cw; k.height = ch; } } sea(x, k, (lives(sim.T, b.id) && back === 'play' ? sim.T : place(b)).bg); const len = Math.min(k.width * 0.74, k.height * 0.72 / RATIO[b.id]), open = !!b.hunts && still % 5 > 4.1; drawBeast(x, b.id, k.width / 2, b.life === 'fixed' ? k.height * 0.95 - len * RATIO[b.id] / 2 : k.height / 2, len, still, open); }

// ── The species book, settings, pause ────────────────────────────────────────
function openLog(from: Mode) {
  before = from; document.querySelectorAll<HTMLElement>('#l-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === logTab)); if (logTab !== 'a') { codexPage(logTab); show('log'); return; } /* round 158: the codex */ const src = book, got = BEASTS.filter((b) => src[b.id]).length, box = $('l-list'); $('l-count').textContent = `${got} of ${BEASTS.length} species`; box.innerHTML = '';
  TIERS.forEach((T, t) => {
    const all = BEASTS.filter((b) => home(b) === t); if (!all.length) return; const h = document.createElement('h3'); h.innerHTML = `<b>${SITES[t].map((s) => s.title).join(', ').replace(/, ([^,]*)$/, ' and $1')}</b> ${T.ma} million years ago <span>${all.filter((b) => src[b.id]).length} of ${all.length}</span>`; box.append(h); const row = document.createElement('div'); row.className = 'shelf'; box.append(row);
    for (const b of all) {
      const have = src[b.id], el = document.createElement('button'); el.className = 'spec' + (have ? '' : ' unknown'); el.innerHTML = `<canvas width="240" height="130"></canvas><b>${have ? `<i>${b.name}</i>` : 'Not met yet'}</b><small>${have ? KIN[b.id].name : ways(b)}</small>`; row.append(el); if (have) el.onclick = () => openCard(b, 'log'); else el.disabled = true;
      preload(['a_' + b.id]).then(() => { const x = el.querySelector('canvas')!.getContext('2d')!; if (!have) x.filter = 'brightness(0) invert(.62) opacity(.42)'; portrait(x, b, 240, 130); });
    }
  });
  show('log');
}
/**
 * Round 165 (the stand-in, on the 17:31 directions' "making sure both cell and cambrian can work as their own games, flesh out things like the
 * menus and choices people expect in a game": "Each stage's own front end: a title screen with Continue, New run, Options ..., a Codex of parts
 * and families found so far, and a Records screen. It should look designed for this game, not like default buttons"). "The cell" and "The
 * Cambrian" on the title open their stage's own front end, painted in its own water, with its record beside the menu.
 */
let noKit = false; /** round 165, FOR TESTING: armsrace.moult builds without the starting kit */ let hubOn = false; const hubG = (): Game => ($('hub').dataset.g as Game | undefined) ?? 's';
const hubFos = (g: Game) => (g === 's' ? purse() : cellPurse(cm()));
function openHub(g: Game) {
  hubOn = true; const sea = g === 's', r = sea ? read(RUN) : null, s = sea ? read(SAVE) : null, P = hubFos(g), fos = sea ? 'fossils' : 'microfossils', where = (x: Save) => (SITES[x.tier][x.sites?.[x.tier] ?? 0] ?? TIERS[x.tier]).title;
  const box = $('hub'); box.dataset.g = g; $('hub-era').textContent = sea ? '545 million years ago' : '1,800 million years ago';
  $('hub-name').textContent = sea ? 'The Cambrian' : 'The cell';
  $('hub-sub').textContent = sea ? 'Hatch as one of the first animals. Grow teeth, shells and eyes, and keep your line alive from sea to sea.' : 'One cell in a shallow sea of bacteria. Swallow, build and divide, and outlast what hunts you.';
  const cheap = (sea ? FOSSIL_BOONS : MICRO_BOONS).filter((b) => !owns(P, b.key) && boonReady(P, b) && b.cost <= P.have).length;
  const items: [string, string, string, () => void, string?][] = [
    ...(r ? [['hub-go', 'Continue', `${where(r)}, ${r.run!.eggs} ${r.run!.eggs === 1 ? 'egg' : 'eggs'} left`, () => goOn(RUN), 'main'] as [string, string, string, () => void, string]] : []),
    ...(s ? [['hub-go2', 'Continue endless', `${where(s)}, generation ${s.gen}`, () => goOn(SAVE)] as [string, string, string, () => void]] : []),
    ...(!sea ? [cellKept() ? (() => { const k = cellKept()!; return ['hub-go', 'Continue', `${WATERS[k.water].name}, ${PLACES[k.place]?.name ?? ''}: ${k.div} of ${k.divs} divisions, ${k.has.size} genes`, cellResume, 'main']; })() : ['hub-go', 'Continue', 'No cell run under way: a run is kept at each division and each new water', () => {}, 'off']] as [string, string, string, () => void, string][] : []),
    ['hub-new', 'New run', sea ? 'Choose your first animal, its body plan and kit' : 'Choose your cell, its shape and kit', sea ? newSea : newCell, (sea ? r : cellKept()) ? '' : 'main'],
    ['hub-setup', 'Set up the run', 'Body plan, starting kit, run modifier, heat, today\u2019s run', () => { if (sea) { readPlan = ''; cards(); show('start'); } else cellStart(); hubOn = true; heatScreen(g); }],
    ['hub-shop', 'Unlocks', `${P.have} ${fos} to spend${cheap ? `, ${cheap} ${cheap === 1 ? 'unlock' : 'unlocks'} within reach` : ''}`, () => openShop('hub', g === 's' ? 'camb' : 'cell'), cheap ? 'glow' : ''],
    ['hub-log', 'Codex', sea ? 'Animals met, parts and families found' : 'Cells met, genes and families found', () => { logTab = 'p'; openLog('hub'); }],
    ['hub-rec', 'Records', 'Your best runs in this stage', () => openRecords(g)],
    ['hub-set', 'Options', 'Sound, speed, text size, colours, keys', () => openSet('hub')],
    ['hub-back', 'Back to the title', '', () => { hubOn = false; show('title'); }, 'back'],
  ];
  $('hub-nav').innerHTML = items.map(([id, t, sub, , k]) => `<button id="${id}" class="hb ${k ?? ''}"${k === 'off' ? ' disabled' : ''}><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</button>`).join('');
  for (const [id, , , fn] of items) $(id).onclick = () => { au.sfx.ui(); fn(); };
  const rec = stageRecords(g).slice(0, 4);
  $('hub-card').innerHTML = `<h3>Your line so far</h3><div class="hub-nums">${rec.map((x) => `<div><b>${x.v}</b><span>${x.k}</span></div>`).join('')}</div>`
    + `<div class="hub-mods"><h4>Before a run</h4><p>${hm(g).mod ? `Run modifier: <b>${MODS[g].find((x) => x.key === hm(g).mod)?.name ?? 'none'}</b>` : 'No run modifier chosen'} \u00b7 Kit: <b>${kitNow(g).name}</b>${heatOpen(winsOf(g)) ? ` \u00b7 Heat ${heatOf(g, hm(g).on)}` : ''}</p></div>`;
  show('hub');
}
/** Round 165: a stage's records, the four that matter first (the front end shows those). */
function stageRecords(g: Game): { k: string; v: string }[] {
  if (g === 's') { const L = meta.lines ?? [], best = L.reduce((a, l) => Math.max(a, l.gens ?? 0), 0), deep = L.reduce((a, l) => Math.max(a, l.tier), -1), H = hm('s');
    return [{ k: 'runs', v: String(meta.runs) }, { k: 'wins', v: String(winsOf('s')) }, { k: 'deepest sea', v: deep >= 0 ? TIERS[deep].title : '\u2014' }, { k: 'most generations', v: String(best) },
      { k: 'ladder rung open', v: LADDER[Math.min(LADDER.length - 1, meta.top)].name }, { k: 'best heat won', v: H.best >= 0 ? String(H.best) : '\u2014' }, { k: 'fossils found', v: String(purse().all) },
      { k: 'animals met', v: `${BEASTS.filter((b) => book[b.id]).length} of ${BEASTS.length}` }, { k: 'parts found', v: String(new Set(meta.seen158 ?? []).size) }, { k: 'daily runs won', v: String(Object.values(H.daily ?? {}).filter((d) => d.won).length) }]; }
  const m = cm(), H = hm('c'), fast = Object.entries(m.best).sort((a, b) => +b[0] - +a[0])[0];
  /* round 167 (the stand-in: "Records shows 0 runs while Continue offers a saved run"): runs begun, the one under way counted */ const under = cellKept() ? 1 : 0;
  return [{ k: 'runs', v: String(Math.max(m.begun ?? 0, m.runs + under)) }, { k: 'wins', v: String(m.wins) }, { k: 'deepest water open', v: WATERS[m.top].name }, { k: 'fastest win', v: fast ? `${mmss(fast[1])}, ${WATERS[+fast[0]].name.toLowerCase()}` : '\u2014' },
    { k: 'runs finished', v: String(m.runs) }, { k: 'run under way', v: under ? 'yes: Continue' : 'none' }, { k: 'best heat won', v: H.best >= 0 ? String(H.best) : '\u2014' }, { k: 'microfossils found', v: String(cellPurse(m).all) }, { k: 'cells to start as', v: `${m.open.length}` }, { k: 'genes found', v: String(new Set(m.seen158 ?? []).size) }, { k: 'daily runs won', v: String(Object.values(H.daily ?? {}).filter((d) => d.won).length) }];
}
/** Round 165: the Records screen: every number, then (the Cambrian) the last lines and how they ended, or (the cell) the fastest win in each water. */
function openRecords(g: Game) {
  $('rc-head').innerHTML = `Records <small>${g === 's' ? 'The Cambrian' : 'The cell'}</small>`; const box = $('rc-list');
  box.innerHTML = `<div class="rc-grid">${stageRecords(g).map((x) => `<div class="rc"><b>${x.v}</b><span>${x.k}</span></div>`).join('')}</div>`;
  if (g === 's') { const L = (meta.lines ?? []).slice(0, 8); box.innerHTML += `<h3>The last lines <span>${L.length ? 'newest first' : 'none yet: a line is kept when it ends'}</span></h3><ol class="rc-lines">${L.map((l) => `<li class="${l.won ? 'won' : ''}"><b>${l.name}</b><span>${l.at}, ${l.gens} ${l.gens === 1 ? 'generation' : 'generations'}, ${Math.round(l.min ?? 0)} min</span><em>${l.won ? 'won' : l.by ? `ended by ${l.by}` : 'ended'}</em></li>`).join('')}</ol>`; }
  else { const m = cm(); box.innerHTML += `<h3>Fastest win in each water <span>a water opens when the one above it is won</span></h3><ol class="rc-lines">${WATERS.map((w, i) => `<li class="${m.best[i] ? 'won' : ''}"><b>${w.name}</b><span>${i <= m.top ? w.rule : 'Not open yet'}</span><em>${m.best[i] ? mmss(m.best[i]) : '\u2014'}</em></li>`).join('')}</ol>`; }
  $('rc-back').onclick = () => { au.sfx.ui(); openHub(g); }; show('records');
}
$('l-back').onclick = () => (before === 'hub' ? openHub(hubG()) : show(before)); $('p-go').onclick = unpause; $('p-log').onclick = () => openLog('pause'); $('p-set').onclick = () => openSet('pause'); $('p-quit').onclick = () => { write(); sim = demo(); bot = new Bot(); scene.tier = -1; scene.snap(sim); preload(tierArt(5)); show('title'); };
function openSet(from: Mode) { before = from; settings(); show('set'); }
$('set-back').onclick = () => show(before);
function settings() {
  const sl = (id: string, v: number, go: (n: number) => void) => { const e = $<HTMLInputElement>(id); e.value = String(v * 100); e.oninput = () => { go(+e.value / 100); au.level(); keep(); }; }; sl('v-fx', au.vol.fx, (n) => (au.vol.fx = n)); sl('v-music', au.vol.music, (n) => (au.vol.music = n)); sl('v-voice', au.vol.voice, (n) => { au.vol.voice = n; au.voiceLevel(); });
  /* round 143: the narrator as a switch beside its slider (off is the slider at 0; on brings back the last level), and the text size */
  { const n = $<HTMLInputElement>('v-narr'); n.checked = au.vol.voice > 0; n.onchange = () => { if (n.checked) au.vol.voice = set.narr || 0.8; else { set.narr = au.vol.voice || set.narr; au.vol.voice = 0; } au.voiceLevel(); au.level(); keep(); settings(); }; }
  document.querySelectorAll<HTMLButtonElement>('#v-cam button').forEach((b) => { b.classList.toggle('on', +b.dataset.c! === (set.cam ?? 0)); b.onclick = () => { set.cam = +b.dataset.c!; scene.camSet = set.cam; keep(); au.sfx.ui(); settings(); }; });
  /* round 165 (the stand-in: "Options (volume, speed, colourblind-safe palette, text size)") */
  document.querySelectorAll<HTMLButtonElement>('#v-speed button').forEach((b) => { b.classList.toggle('on', +b.dataset.s! === (set.speed ?? 1)); b.onclick = () => { set.speed = +b.dataset.s!; keep(); au.sfx.ui(); settings(); }; });
  document.querySelectorAll<HTMLButtonElement>('#v-cb button').forEach((b) => { b.classList.toggle('on', +b.dataset.c! === (set.cb ? 1 : 0)); b.onclick = () => { set.cb = b.dataset.c === '1'; colours(); keep(); au.sfx.ui(); settings(); }; });
  document.querySelectorAll<HTMLButtonElement>('#v-ts button').forEach((b) => { b.classList.toggle('on', +b.dataset.t! === (set.ts ?? 1)); b.onclick = () => { set.ts = +b.dataset.t!; textSize(); keep(); au.sfx.ui(); settings(); }; });
  for (const [id, k] of [['v-gore', 'gore'], ['v-shake', 'shake'], ['v-cards', 'cards']] as const) { const e = $<HTMLInputElement>(id); e.checked = set[k]; e.onchange = () => { set[k] = e.checked; scene.gore = set.gore; keep(); }; }
  $('v-keys').innerHTML = ''; for (const a of ACTIONS) { const d = document.createElement('div'); d.innerHTML = `<span>${a.name}</span>`; const b = document.createElement('button'); b.textContent = binding === a.id ? 'Press a key' : label(keys[a.id]); b.onclick = () => { binding = a.id; settings(); }; d.append(b); $('v-keys').append(d); } $('v-reset').onclick = () => { reset(); settings(); };
}

// ── The two endings ──────────────────────────────────────────────────────────
/** The end of the Cambrian is the end of a chapter, with a way on; the end of the Ordovician is the end. */
/** The line sea by sea: the body it had leaving each sea, growing left to right, and under each what that sea chose (gold). Returns the words that go above it. Round 137: shared by the shore and the final screen. */
function lineStrip(k: HTMLCanvasElement, N: number): string {
  const x = k.getContext('2d')!; k.width = 1600; k.height = 500; const picked = sim.marks.filter((q) => q.tier < N - 1 && q.changes.length).length; const said = picked ? `Your family, sea by sea. <b>Gold is what helped your babies live in each sea.</b> Nobody picked it, not even you: babies are born different, and the ones that suited each sea lived and had babies, ${picked === 1 ? 'once' : picked + ' times'} over.` : ''; const last = TIERS.slice(0, N).map((_, t) => sim.hist.filter((h) => h.tier <= t).at(-1)!), gap = 1380 / (N - 1);
  /* Round 27: the line used to draw every generation 80 to 136 px long, and at that size every line looked like the same pill. Now they grow
     left to right, and the body you became stands at the right three times as large. */
  const at = (t: number) => t === N - 1 ? 1375 : 95 + t * (900 / Math.max(1, N - 2)), box = (t: number): [number, number] => t === N - 1 ? [290, 210] : [92 + 70 * t / Math.max(1, N - 2), 64 + 50 * t / Math.max(1, N - 2)];
  /* Fitted to its slot by its own geometry: a shell can reach far past the body (an orthocone two lengths), so the length is cut to fit,
     and the slot clips whatever still reaches out (pixels cannot be read back: the game runs from file://). */
  const fitted = (g: Genome, X: number, Y: number, [w, h]: [number, number], t: number) => { const sb = shellBox(g), lo = Math.min(0, sb?.x ?? 0), hi = Math.max(1, sb ? sb.x + sb.w : 1), span = (hi - lo) * 1.3, L = Math.min(w / span, h / (0.55 + (sb?.h ?? 0)));
    x.save(); x.beginPath(); x.rect(X - w * 0.62, Y - h * 0.75, w * 1.24, h * 1.5); x.clip(); drawBody(x, { ...straight(g, X - ((lo + hi) / 2 - 0.5) * L, Y, L), amp: 0.03 }, t); x.restore(); };
  preload([...BODY_ART, ...SKIN_ART]).then(() => { x.clearRect(0, 0, 1600, 330); x.strokeStyle = 'rgba(232,220,192,.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(50, 262); x.lineTo(1550, 262); x.stroke(); last.forEach((h, t) => { const X = at(t); fitted(h.g, X, t === N - 1 ? 132 : 165 - box(t)[1] / 2 + (t % 2) * 14, box(t), t); x.fillStyle = t > SHORE ? '#f0b45c' : '#e8dcc0'; x.beginPath(); x.arc(X, 262, 5, 0, 7); x.fill(); x.textAlign = 'center'; x.font = '600 18px Bahnschrift, "Segoe UI"'; const S = SITES[t][sim.sites[t] ?? 0] ?? TIERS[t]; x.fillText(S.ma + ' Ma', X, 290); x.font = `400 ${N > 8 ? 13 : 15}px Bahnschrift, "Segoe UI"`; x.fillStyle = 'rgba(232,220,192,.7)'; x.fillText(S.title, X, 312 + (N > 8 ? (t % 2) * 15 - 4 : 0));
      /* Round 38: under each body, what the sea before it chose, and why (gold: chosen; grey: the reason). */ const ch = sim.marks.find((q) => q.tier === t)?.changes ?? []; /* under the sea that did it (the reader saw them one sea too far right) */ /* each label wrapped to its own column, so the bigger type never runs into the next sea */ let Y = 346; /* round 137: eleven seas on the final screen leave ~100 px a column: the labels wrap to the column and shrink with it, or they ran into the next sea's */ const colW = Math.min(150, 900 / Math.max(1, N - 2) * 0.92), kf = Math.max(0.72, colW / 150); const fit = (w: string) => { const out: string[] = []; for (const word of w.split(' ')) { const l = out.length ? out[out.length - 1] + ' ' + word : word; if (out.length && x.measureText(l).width > colW) out.push(word); else if (out.length) out[out.length - 1] = l; else out.push(word); } return out; };
        ch.slice(0, 2).forEach((c) => { x.font = `700 ${Math.round(21 * kf)}px Bahnschrift, "Segoe UI"`; x.fillStyle = '#ffd36e'; for (const l of fit(c.short)) { x.fillText(l, X, Y); Y += Math.round(22 * kf); } x.font = `400 ${Math.round(17 * kf)}px Bahnschrift, "Segoe UI"`; x.fillStyle = 'rgba(232,220,192,.9)'; for (const l of fit(c.why)) { x.fillText(l, X, Y); Y += Math.round(19 * kf); } Y += 12; }); }); });
  return said;
}
function ending(final: boolean) {
  const d = sim.plant + sim.meat < 1 ? ({ meat: 'hunter', plant: 'grazer', both: 'omnivore' } as const)[START[plan]?.diet ?? 'both'] : sim.diet(), P = PLAN[sim.me.g.plan], years = TIERS[0].ma - sim.T.ma, N = final ? TIERS.length : SHORE + 1; $('e-head').textContent = final ? 'The ice and the shore' : 'The shore';
  $('e-text').innerHTML = final ? `<p>The ice at the south pole drank the sea. The water fell by something like 50 to 100 meters, the warm shelves dried out, and in about a million years some 85 of every hundred species of sea animal were gone. It was the first of the five great dyings, and by species the second worst.</p><p>${{ hunter: 'Yours lived by killing. The largest hunters went first. A line like yours gets through by being able to eat whatever is left.', grazer: 'Yours lived by grazing. The plankton failed, then came back, and the ones who had stayed small and patient were there to meet it.', omnivore: 'Yours ate whatever was there. When nine tenths of the menu disappears, that is the best plan anyone has had.' }[d]}</p><p>${P.fate}</p><p>And on the rocks above the tide there is a thin green crust. The first plants are out already. In about 70 million years something with a backbone will follow them up and look around.</p>`
    : `<p>Some time near the end of the Cambrian, an animal hauled itself out on a tidal flat and walked across the wet sand. The footprints are still there, in Wisconsin and Quebec. They are the oldest we have. The animal turned round and went back.</p><p>${{ hunter: 'You got here by killing. Everything your size that had shells, spines or speed lived, because of things like you. Eyes got better on both sides.', grazer: 'You got here without hunting. You outlasted the hunters by being too hard, too quick or too many to finish.', omnivore: 'You got here by eating whatever was there. That is not elegant, and it is how most lines survive a mass dying.' }[d]}</p><p>Again and again in these years the deep water went bad and the trilobites died back. Then the sea cooled, and cleared, and filled with plankton as it had never been filled before. What comes next has longer arms.</p>`;
  /* round 149 (the stand-in: the Cambrian a game of its own, its win screen with "the run's summary ... microfossils earned"): the shore pays the run's fossils for the Cambrian, once; the line's end pays only the rest */ const r = sim.run; let harder = ''; if (r && !final && !r.shore) { r.shore = earn(purse(), heatPay(fossilsFor({ tier: SHORE, won: true, fresh: Object.keys(sim.log).filter((k) => !bookAt.has(k)).length }), heatOf('s', r.heat ?? [])) /* round 158 */); seen158('s', sim.me.g.parts.map((p) => p.k)); harder += heatEnd('s', r.heat, true, runSeed() ?? ''); /* round 151 (the stand-in: "after a win, a harder rung unlocks, each one adding a named twist"): the shore opens the next rung */ if (r.level >= meta.top && meta.top < LADDER.length - 1) { meta.top = r.level + 1; step = meta.top; harder = `<p class="rung"><b>A harder rung is open: ${LADDER[meta.top].name}.</b> ${LADDER[meta.top].rule}</p>`; } keepMeta(); write(); }
  $('e-nums').innerHTML = [...(r?.shore && !final ? [[String(r.shore), 'fossils earned']] : []), [String(sim.gen), 'generations'], [years + ' million', 'years'], [String(sim.kills), 'animals killed'], [String(Object.keys(sim.log).length), 'species taken'], [String(sim.deaths), 'deaths'], [Math.round(sim.time / 60) + ' min', 'swimming']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('');
  $('e-chose').innerHTML = lineStrip($<HTMLCanvasElement>('e-line'), N);
  /* round 149: what the line chose on the way: the parts its moults grew and its mutations */ if (r && !final) $('e-text').insertAdjacentHTML('afterbegin', `<p class="chosen"><b>Grown at the moults:</b> ${sim.sheds.length ? sim.sheds.map((k) => PART[k].name).join(', ') : 'nothing'}. <b>Mutations:</b> ${r.muts.length ? r.muts.map((k) => MUT[k].name).join(', ') : 'none'}.</p>`);
  if (harder) $('e-text').insertAdjacentHTML('afterbegin', harder);
  $('e-on').textContent = final ? 'Keep swimming' : 'On into the Ordovician'; $('e-on').onclick = () => { if (final) { show('play'); scene.snap(sim); } else if (sim.run && localStorage.getItem('arms-race.ordovician')) { sim.onward(); scene.snap(sim); if (mode === 'end') show('play'); } else film('ordovician', () => { localStorage.setItem('arms-race.ordovician', '1'); sim.onward(); show('play'); scene.snap(sim); }); };
  au.sfx.grow(); show('end');
}
$('e-new').onclick = () => { cards(); show('start'); }; /* round 149 */ $('e-fossil').onclick = () => openShop('end', 'camb');

// ── The loop ─────────────────────────────────────────────────────────────────
function size2() { const r = devicePixelRatio || 1; for (const k of [cv, editor.cv]) { /* round 41: from the canvas's own box, not innerHeight (on a 3440x1440 screen the canvas came out 1439 high and was stretched a pixel) */ const b = k.getBoundingClientRect(), w = Math.round((b.width || innerWidth) * r), h = Math.round((b.height || innerHeight) * r); if (k.width !== w || k.height !== h) { k.width = w; k.height = h; } } }
addEventListener('resize', size2);
let frameErrors = 0;
/* Round 137: a circle or an ellipse that shrinks past nothing (a fading ring, a wave at its end) draws nothing; the canvas threw on a negative radius */
for (const C of [CanvasRenderingContext2D, typeof OffscreenCanvasRenderingContext2D !== 'undefined' ? OffscreenCanvasRenderingContext2D : null]) { if (!C) continue; const P = C.prototype as any, arc = P.arc, ell = P.ellipse;
  P.arc = function (x: number, y: number, r: number, a: number, b: number, ccw?: boolean) { return arc.call(this, x, y, r > 0 ? r : 0, a, b, ccw); };
  P.ellipse = function (x: number, y: number, rx: number, ry: number, ...rest: number[]) { return ell.call(this, x, y, rx > 0 ? rx : 0, ry > 0 ? ry : 0, ...rest); }; }
function frame(now: number) {
  /* Round 137 (real time, the last sea: a circle drawn with radius -0.39 threw, and because the next frame was asked for only after this one,
     the game froze for good, every frame the same, for 30 minutes): the next frame is asked for first, and an error in one frame is told, not fatal */
  requestAnimationFrame(frame); const dt0 = Math.min(0.05, (now - last) / 1000 || 0), dt = mode === 'play' || mode === 'deep' ? dt0 * (set.speed ?? 1) : dt0 /* round 165: Options, game speed (the sea and the cell, not the menus) */; last = now;
  try { poll(mode, dt); advance(dt); } catch (e) { frameErrors++; if (frameErrors <= 3) console.error('frame error (the game goes on)', e); }
}
function advance(dt: number) {
  if (mode === 'film') return; if (mode === 'deep') { deepFrame(dt); return; } if (KIDS_CELL && !(mode === 'pause' && over === 'deep')) return; if (mode === 'pause' && over === 'deep') { if (deep) dview!.draw(deep, 0); return; } /* round 38: the deep past stays behind its pause, still */
  const fight = fighting();
  if (mode === 'play' && deepOwed && sim.deadT <= 0 && !fight && !moment && !sim.run?.draft && !sim.fork) { deepOwed = false; toDeep('first'); return; } if (mode === 'edit') { editor.draw(dt); return; }
  if (mode === 'start') parade(dt); if (mode === 'cellstart') cellParade(dt); if (mode === 'card') drawCard(dt); if (moment) drawMoment(dt); else if (mode === 'play' && moments.length && !$('era').classList.contains('go') && !scene.shot /* round 172: a card waits for the camera's shot to end (the giant's fall opened its card over its own last moment) */ /* round 136 (arriving in the Burgess Shale, its title and line faded under two trophy cards): no card while a sea introduces itself; was only the sea's own card */ && !sim.terror && sim.deadT <= 0 && !sim.run?.draft && !sim.fork && !sim.dusk /* round 150: no card over the dying sea; it waits for the shore */ && cardT <= 0 && performance.now() >= momentHold && !fight) openMoment(moments.shift()!); if (mode === 'play' && !moment && !sim.terror && cardT > 0 && !fight && !scene.shot /* round 172: an animal's card waits for the camera's shot to end */ && (cardT -= dt) <= 0 && queue.length && sim.deadT <= 0) openCard(queue.shift()!, 'play');
  seaPlayT = mode === 'play' ? seaPlayT + dt : 0; if (mode === 'play') spotClock += dt * speed; if (seaOwed && mode === 'play' && !bot && seaPlayT > 0.5 /* round 169: begin() shows the sea for a frame before the cell opens, and its line started over the cell */) { au.say('sea_' + seaOwed); seaOwed = ''; } quietSea(dt * speed /* round 170: the sea's own clock (the test hook's speed is 1 for a player): a replay at a few frames a second, its sim sped up, counted the quiet at a fifth of the pace */);
  if (mode === 'play' && !bot && boutWait && scene.shot?.k !== 'fall' /* round 171: after the giant's fall is shown */) { const a = boutWait; boutWait = null; seaArriveScreen(a); } /* round 168 */ else if (mode === 'play' && !bot && sim.run?.arrive !== undefined && sim.run.map && !sim.fork && sim.crossT <= 0) seaArriveScreen() /* round 152: a stop's card, once its sea is in front of you */; else if (mode === 'play' && !bot && sim.run?.draft) drafting(); else if (mode === 'play' && !bot && sim.fork && sim.crossT <= 0 && !sim.evs.some((e) => e.k === 'fork')) choose(); /* the fork event plays the crossing first */
  const live = (mode === 'play' && !moment) || (!!bot && (mode === 'title' || mode === 'start'));
  scene.rate = speed; /* round 171: a shot runs on the sea's clock */
  /* round 172 (the stand-in: "the game's interface steps out of the way"): through a shot of the sea the panels fade (style.css body.cine), and come back as it ends */ document.body.classList.toggle('cine', mode === 'play' && !!scene.shot && (heldT > 0 /* round 173: from the first frame of a held beat, so the panels are gone before its title comes */ || scene.shotIn() > 0.15));
  if (live && rp) { replayTick(); acc = 0; /* round 180: a replay: the sea waits, the kept moment is drawn */ }
  else if (live && heldT > 0) { heldT -= dt * speed; acc = 0; /* round 171: a held beat of a shot: the sea waits, the camera moves */ if (heldT <= 0 && eraOwed) showEra(); }
  else if (live) { sim.half = scene.cv.width / 2 / scene.z; sim.halfV = scene.cv.height / 2 / scene.z; slowT = Math.max(0, slowT - dt); acc += dt * speed * (slowT > 0 ? 0.35 : 1); const st = 1 / 60; let n = 0; while (acc >= st && n++ < 8 * speed) { acc -= st; sim.step(st, cutHolds() ? HOLD177 /* round 177: held through a cutaway */ : bot ? bot.input(sim) : pilot ? (sim.time - pilotAsk > 1 && (pilotAsk = sim.time, pilot.wants(sim) && !sim.mate && !sim.fork && sim.call()), pilot.input(sim)) : input()); const es = sim.evs; sim.evs = []; for (const e of es) { replayNote(e); happen(e); } ringRec(); if ((mode as Mode) === 'edit') return; } }
  scene.words = mode === 'play' && !(heldT > 0) && !rp; /* round 85: no words of play under a menu; round 173: nor in a held beat */
  const first174 = firstTake && mode === 'play' && !scene.shot && sim.time >= 2.5; if (first174) scene.words = false; /* round 174: the first sea, kept for the epilogue, without the floating words of play */
  scene.draw(sim, live ? dt : 0); if (first174) { firstTake = false; take('first'); } takeOwed(); watchAlive(); /* round 175 */ watchCut(dt * speed); /* round 177 */ watchReplay(); /* round 180 */ if (bot && mode !== 'title' && mode !== 'start') bot = null;
  if (mode === 'play' && sim.time > 18 && sim.me.st.plant && !hinted.has('school') &&
      sim.npcs.some(n => sim.feeding(n) && Math.hypot(n.x - sim.me.x, n.y - sim.me.y) < 320))
    hint('school', 'Dash through the pale sparks in a shoal, then sweep back for plankton.');
  if (mode === 'play' && sim.time > 25 && scene.shows === 'prey' && sim.me.st.hunts) hint('gaze', `The pale light shows where it is looking. Come up slowly from behind (hold ${label(keys.slow)}), then dash.`);
  if (mode === 'play' && sim.time > 25 && scene.shows === 'hunter') hint('gaze2', 'Red light: a hunter that has not seen you yet. Stay behind it.');
  /* Round 38 (Collins: "how are we handling when a person gets sent to the past in the early game? maybe after the collect 50 dna"): the first
     trip to the deep past is owed at 50 DNA in a counted run, not at the first death (a death came at any time, or late, and read as a punishment). */
  if (mode === 'play' && !bot && !KIDS_SEA && (campTrip || (sim.run && !meta.deep && !sim.run.over && sim.gen === 1)) && sim.dna >= TRIP_DNA && sim.sexAt < 0 && !deepOwed) { deepOwed = true; if (campTrip) { meta.tasted = 1; keepMeta(); } campTrip = false; }
  if (mode === 'play') { hud(); reckon(); if (!asked && (sim.sexAt >= 0 ? sim.dna >= sim.sexAt + 60 : !campTrip && !deepOwed && !(sim.run && !meta.deep)) && !sim.terror && !moment && !moments.length && !sim.called && !sim.mate && sim.dna >= 60 && sim.deadT <= 0 && !danger && sim.gen === 1 && !sim.shore && !sim.fork && !sim.m('virgin')) { askMate(); return; } marks(); if ((saveT += dt) > 15) { saveT = 0; write(); } danger = !!sim.terror || sim.npcs.some((q) => q.b.hunts && (q.state === 'hunt' || q.state === 'coil' || q.state === 'lunge')) ? 1 : 0; au.setDanger(danger); if (sim.time > 40 && sim.gen === 1 && sim.dna > 24 && !sim.dusk) hint('first', `You have DNA to spend. Call a mate with ${label(keys.mate)}, and your children get a body you design.`); if (sim.me.st.sight < 440 && sim.tier >= 1) hint('blind', 'You can barely see. Something here has real eyes: find it, eat it, take them.'); if (sim.tier === SHORE && sim.anoxia < 1500 && sim.me.y > sim.anoxia - 900) hint('air', 'The violet water has no oxygen. Dive into it and you suffocate.'); if (sim.T.water.lid && sim.lid > -1400) hint('lid', sim.T.water.lid === 'ice' ? 'The ice comes down and goes back. Caught inside it, you cannot breathe.' : 'The surface is sinking. Above it there is only air, and you cannot breathe that.'); }
}
// For the walk script and for tuning: drive the real page without a hand on it.
/* Round 41: build the deep past's pictures while the title is up, so first life does not open on a stall. */
/* round 47: not on the children's page, where the cell is already swimming at 1.5 s and this would stall its first seconds */ if (!KIDS_CELL) setTimeout(() => { dview ??= new DeepView(scene.cv, scene.cv.getContext('2d')!); dview.warm().then(() => { /* one frame of each stage on a hidden canvas of the same size: the graphics card compiles its blurs and blends here, not 0.3 s into first life */ const cv = document.createElement('canvas'); cv.width = scene.cv.width; cv.height = scene.cv.height; const v = new DeepView(cv, cv.getContext('2d')!); v.quiet = true; return v.warm().then(() => { const end = new Deep(0); end.purples = 3; end.ending = 0.6; v.draw(new Deep(0), 0.016); v.hear({ k: 'merge' } as any); v.tell('The third one did not die. It lives inside you.', 1); v.draw(end, 0.016); v.draw(end, 0.3); v.draw(end, 0.3); v.draw(new Deep(1), 0.016); /* round 42: a full colony with every part at its top level, a giant stalking and bags digesting: their first draw cost 100-170 ms on a 3440x1440 screen, right after a part was fitted */ const full = new Deep(1), all = ['pump', 'pseudo', 'eyespot', 'shell', 'whip', 'cilia', 'vacuole', 'darts', 'mouth'] as DeepPart[]; for (const k of all) full.ulv[k] = 3; full.apply(all, true); full.apply(all, true); for (const k of all) full.lvs[k] = 3; for (let i = 0; i < 4; i++) full.swallow(i % 2 ? 'prey' : 'alga', 4); full.things.push({ id: -1, k: 'didi', x: full.me.x + 300, y: full.me.y, vx: 0, vy: 0, a: Math.PI, r: full.base * 1.7, hp: 9, t: 0, got: 0, stuck: false, c: 0, loom: true }); v.hear({ k: 'gene', part: 'pseudo', lv: 1, from: 'amoeba', n: 2 }); for (let i = 0; i < 12; i++) v.draw(full, 0.12); /* round 43: and a division coming out bigger (its first draw cost 100 ms on his screen, at the first division) */ { const dv = new Deep(1); v.draw(dv, 0.016); v.hear({ k: 'divide', stage: 1, n: 2 } as any); v.hear({ k: 'grown', r: 26, was: 22, fits: ['prey', 'amoeba'] } as any); for (let i = 0; i < 14; i++) v.draw(dv, 0.12); } /* and a new-part card (its first draw cost 133 ms in the five minutes on his screen) */ }); }).catch(() => {}); }, 1500);
(window as any).armsrace = { /** round 154, FOR TESTING ONLY: open the card armsrace.strange held back (hold: the body is shot in play first) */ strangeOpen: () => { const h = held; held = null; h?.(); return !!h; }, /** round 154, FOR TESTING ONLY: where your animal (or cell) is on the page, for a tool's crop */ meAt: () => { const r = scene.cv.getBoundingClientRect(), k = r.width / scene.cv.width; if (mode === 'deep') return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; const m = sim.me.spine[5]; return { x: r.left + ((m.x - scene.cam.x) * scene.z + scene.cv.width / 2) * k, y: r.top + ((m.y - scene.cam.y) * scene.z + scene.cv.height / 2) * k }; }, bodyView: (from: Mode = 'pause') => bodyView(from), /** Round 153, FOR TESTING ONLY (the stand-in: "Add a test-only way to open any event straight away with a given body, and shoot from that"): a strange stop's card, open now, on a fresh run with these parts on ('s': the Cambrian, at its first sea) or these genes worn ('c': the cell). Returns the card's picks. */
  strange: async (game: 'c' | 's', key: string, o: { parts?: string[]; code?: string; zoom?: number; tier?: number; hold?: boolean; calm?: boolean; bare?: boolean; plan?: string; form?: string } = {}) => { testZoom = o.zoom ?? 0;
    if (game === 's') { const e = SEA_EVENTS[key]; if (!e) return null; seedRun(o.code ?? 'STRANGE'); meta.deep = 1; meta.runs = Math.max(meta.runs, 3); counted = true; step = 1; diff = 'normal'; begin(); for (let i = 0; i < 4 && sim.run?.draft; i++) sim.take(o.bare ? null : sim.run.draft.picks[0]) /* the first sea's mutation, taken: the card comes at once; round 156 (the stand-in: "Shoot the sting proof without the dazzle mutation"): bare, none taken */; sim.toSea(Math.min(o.tier ?? 0, SHORE - 1)); scene.tier = -1; preload(tierArt(sim.tier)); if (o.plan && SEA_PLAN[o.plan]) { sim.run!.plan = o.plan; sim.me.g = keepWidth(applyMoves(sim.me.g.first ? oval(sim.me.g, sim.tier) : cloneGenome(sim.me.g), SEA_PLAN[o.plan].moves)); sim.me.st = sim.stat(sim.me.g); } /* round 159: a body plan's own option */ for (const k of o.parts ?? []) graft(sim, k as PartKey); sim.me.hp = sim.me.st.hp; if (o.calm) sim.npcs = [] /* a test's shot with no hunter over the animal */; scene.snap(sim); const a = eventCard(e, sim); if (o.hold) { held = () => seaArriveScreen(a); show('play'); } else seaArriveScreen(a); return a.picks.map((p) => ({ label: p.label, gain: p.gain, cost: p.cost, can: !p.can || p.can(sim) })); }
    const e = CELL_EVENTS[key]; if (!e) return null; cellSeed = o.code ?? 'STRANGE'; await into(1); const d = deep!; dview!.intro = 0; if (o.calm) d.things = d.things.filter((t) => t.k !== 'purple' && t.k !== 'didi') /* a test's shot: no swallowed-bacterium close-up or hunter mid-shot */; if (o.form) d.form = o.form as CellForm; /* round 159 */ for (const k of o.parts ?? []) wearGene(d, k as DeepPart); const a = eventCard(e, d), open = () => { cellForce = a; d.arrive = { id: -1, col: 0, lane: 0, kind: 'strange', key: 'mat', next: [] }; }; if (o.hold) held = open; else open(); return a.picks.map((p) => ({ label: p.label, gain: p.gain, cost: p.cost, can: !p.can || p.can(d) }));
  },
  /** Round 156, FOR TESTING ONLY: a fresh run at sea `tier` with these parts on and this much DNA, and the moult's build screen open with this offer. armsrace.build drives it as a player's clicks would. */
  moult: (o: { code?: string; tier?: number; parts?: string[]; offer?: string[]; body?: string[]; dna?: number; zoom?: number; keep?: boolean; frame?: string[] } = {}) => { bodyO157 = o.body ?? null; testZoom = o.zoom ?? 0; noKit = true /* round 165: the test builds exactly the parts asked, no starting kit */; if (!o.keep) { seedRun(o.code ?? 'MOULT'); meta.deep = 1; meta.runs = Math.max(meta.runs, 3); counted = true; step = 1; diff = 'normal'; begin(); for (let i = 0; i < 4 && sim.run?.draft; i++) sim.take(null); sim.toSea(Math.min(o.tier ?? 0, SHORE - 1)); scene.tier = -1; preload(tierArt(sim.tier)); $('era').classList.remove('go') /* the first sea's title, left from begin() */; } /* keep: the next moult of the same animal */ if (o.frame) { /* round 162 */ if (sim.me.g.first) sim.me.g = oval(sim.me.g, sim.tier); keepWidth(applyMoves(sim.me.g, o.frame)); sim.me.st = sim.stat(sim.me.g); } for (const k of o.parts ?? []) graft(sim, k as PartKey); sim.me.hp = sim.me.st.hp; if (o.dna !== undefined) sim.dna = o.dna; sim.shedAt = sim.tier; sim.shed = (o.offer as PartKey[] | undefined) ?? shedFor(sim, Math.random); shedding(); return { offer: [...sim.shed!], dna: sim.dna }; },
  /** Round 159, FOR TESTING ONLY: a fresh run at sea `tier`, outgrown at once, so the fork screen opens (the map's stops joined to it). */ forkAt: (tier = 0, code = 'FORK') => { seedRun(code); meta.deep = 1; meta.runs = Math.max(meta.runs, 3); counted = true; step = 1; diff = 'normal'; begin(); for (let i = 0; i < 4 && sim.run?.draft; i++) sim.take(null); sim.toSea(Math.min(tier, SHORE - 2)); scene.tier = -1; preload(tierArt(sim.tier)); $('era').classList.remove('go'); sim.offer(); for (let i = 0; i < 4 && sim.run?.draft; i++) sim.take(sim.run.draft.picks[0]); sim.evs = sim.evs.filter((e) => e.k !== 'draft' && e.k !== 'fork'); if (sim.fork) choose(); return sim.fork?.length ?? 0; },
  /** Round 170, FOR TESTING ONLY: a fresh run of the ladder's `level` (0 Gentle) begun straight in sea `tier`, playing (tools/scene.cjs replays one scene from here, not a whole film). */ seaAt: (tier = 2, level = 0, code = 'SCENE', first = '') => { /* round 179: the first sea by its title (it is chosen at random once the species book holds 9), to begin an earlier proof's sea again */ const fi = SITES[0].findIndex((T) => T.title === first); firstSite = fi >= 0 ? fi : null; seedRun(code); meta.deep = 1; meta.runs = Math.max(meta.runs, 3); counted = true; step = level; diff = 'normal'; begin(); for (let i = 0; i < 4 && sim.run?.draft; i++) sim.take(null); if (tier > 0) sim.toSea(Math.min(tier, SHORE - 2)); for (let i = 0; i < 4 && sim.run?.draft; i++) sim.take(sim.run.draft.picks[0]); sim.evs = sim.evs.filter((e) => e.k !== 'draft' && e.k !== 'fork'); scene.tier = -1; preload(tierArt(sim.tier)); scene.snap(sim); seaOwed = sim.T.key /* the sea it starts in is the one named, not the first */; firstSite = null; return { tier: sim.tier, level: sim.run?.level, title: sim.T.title }; },
  /** Round 160, FOR TESTING ONLY: a fresh cell run (seed `code`) that has just divided, its "Where now?" map open; walk: stops to take first, by lane. */ cellWhere: async (code = 'WHERE', walk: number[] = []) => { cellSeed = code; await into(1); const d = deep!; dview!.intro = 0; d.things = d.things.filter((t) => t.k !== 'didi'); for (const ln of walk) { const n = mapChoices(d.map!).find((x) => x.lane === ln) ?? mapChoices(d.map!)[0]; d.goNode(n.id); d.arrive = null; } placeScreen(d); return d.map!.nodes.map((n) => ({ id: n.id, col: n.col, lane: n.lane, kind: n.kind, mark: n.mark })); },
  /** Round 160, FOR TESTING ONLY: the run's map as it stands, on the screen a player chooses on (the cell's Where now?, the Cambrian's fork), after a test hook's event. */ mapNow: (game: 'c' | 's') => { if (game === 'c') { const d = deep!; d.arrive = null; cellForce = null; deepHide(); placeScreen(d); } else { sim.run!.arrive = undefined; sim.offer(); for (let i = 0; i < 4 && sim.run?.draft; i++) sim.take(sim.run.draft.picks[0]); sim.evs = sim.evs.filter((e) => e.k !== 'draft' && e.k !== 'fork'); if (sim.fork) choose(); } },
  /** Round 160, FOR TESTING ONLY: walk the map to stop `id` (through a stop joined to it) and open its card, as arriving there does. */ walkTo: (game: 'c' | 's', id: number) => { const R = game === 'c' ? deep!.map! : sim.run!.map!; const n = R.nodes[id], via = mapChoices(R).find((x) => x.id === id) ? null : mapChoices(R).find((x) => x.next.includes(id)); if (game === 'c') { const d = deep!; deepHide(); if (via) { d.goNode(via.id); d.arrive = null; } d.goNode(id); return d.arrive?.id ?? null; } if (via) R.path.push(via.id); R.path.push(id); sim.fork = null; $('fork').hidden = true; seaArriveScreen(seaArrive(sim, n, seaOf(n).T.title)!); return id; },
  build: () => shedApi, /** round 156: the body as it is now, for a test */ genome: () => ({ parts: sim.me.g.parts.map((q) => ({ k: q.k, s: q.s, side: q.side })), kits: [...sim.me.st.kits], dna: sim.dna }),
  /** Round 150, FOR TESTING ONLY (the stand-in on round 149: "add a way to start straight into the last sea with a drafted body, for testing only"): a counted run on rung `level` (0 Gentle, 1 Fair), walked to the last Cambrian sea with a moult part and a drafted mutation at each sea, grown there, so the dying sea begins at once. Never reached from a menu. */ finale: (level = 1, code = 'FINALE') => { seedRun(code); meta.deep = 1; meta.runs = Math.max(meta.runs, 3); counted = true; step = level; diff = 'normal'; begin(); sim.toLastSea(); preload(tierArt(sim.tier + 1)); scene.tier = -1; scene.snap(sim); return { tier: sim.tier, level: sim.run?.level, eggs: sim.run ? (sim as any).eggs ?? null : null, parts: [...sim.sheds], muts: [...(sim.run?.muts ?? [])] }; }, /** round 149 */ pilot: (on = true) => { pilot = on ? new Bot(1) : null; stepBot = pilot; }, /** round 169, FOR TESTING ONLY: the pilot steers, and nothing else changes (pilot() also makes it a stepping bot, which hushes the sea's narration): one whole run heard as a film */ steer: (on = true) => { pilot = on ? new Bot(1) : null; }, /** Dec 25 2026: the bot's pilot, for a tool that steers the real mouse in real time (scratch playtests) */ Bot, /** round 99: a tool raises a banner, with the game's own words, for its shots */ banner: (x: string, y: string, cls = '') => banner(x, y, cls), /** round 98: a tool raises a tutorial line, for its shots */ hint: (id: string, t: string) => hint(id, t), /** round 59: the pilot steers a real game (tools/play59.cjs) */ drive: (on = true, care = 1) => { deepDriven = on; driveCare = care; }, /** round 139: only these wild organelles are open in the next cell run (a playtest's pick), or null for the player's own */ wildOnly: (k: WildKey[] | null) => { wildForce = k; }, /** round 82: a tool puts one part on, by its name, and hatches (what a player does at a mate), for tools/dna82.cjs */ wear: (name: string) => { const p = PARTS.find((x) => x.name === name || x.key === name); if (!p || !sim.parts.has(p.key)) return false; /* only a part found, as for a player */ const g = cloneGenome(sim.me.g); if (!addPart(g, sim.tier, p.key, 1, 0.5, -1) && !addPart(g, sim.tier, p.key, 1, 0.5, 1) && !addPart(g, sim.tier, p.key, 1, 0.5, 0)) return false; sim.hatch(g); return true; }, /** round 47: what was read aloud */ readLog, get sim() { return sim; }, /** round 42: the deep view, for measuring what it holds */ get dview() { return dview; }, /** The narrator lines asked for (src/audio.ts). */ narr: au.narr, get deep() { return deep; }, /** Round 172, FOR TESTING ONLY: the sea camera's shot now (tools/moments.cjs waits on its clock), and whether the panels are faded. */ get shot() { return scene.shot ? { k: scene.shot.k, t: scene.shot.t, T: scene.shot.T, se: scene.shotIn(), cine: document.body.classList.contains('cine') } : null; }, /** Round 174: the frames kept for the epilogue, and how far it has played */ get reel() { return { takes: reel.map(({ k, ma, place, say, src, via }) => ({ k, ma, place, say, via, kb: src ? Math.round(src.length * 0.75 / 1024) : 0 })), ...reelPlaying }; }, reelOld: (on = true) => { reelOld.on = on; }, /** Round 177, FOR TESTING ONLY: the cutaway under way (how far in), and every cutaway of this page's life. */ cutNow: () => { const s = scene.shot; if (!cut || s?.k !== 'cut') return null; const b = pairBox(cut.h, cut.p), A = scene.toScreen(b.x0, b.y0), B = scene.toScreen(b.x1, b.y1), bar = cv.height * CUT_BARS; return { t: s.t, T: s.T, hunter: cut.h.b.name, prey: cut.p.b.name, preyDead: cut.p.hp <= 0, out: cut.out, line: cutLog.at(-1)?.line ?? '', facing: +cutFacing(cut.h, cut.p).toFixed(2), staged: !!cutLog.at(-1)?.staged, preyRatio: +(cut.p.len / cut.h.len).toFixed(2), gap: +(cutGap(cut.h, cut.p) / cut.h.len).toFixed(2) /* round 179: head to prey, in hunter lengths */, inShot: A.x >= cv.width * 0.02 && B.x <= cv.width * 0.98 && A.y >= bar + cv.height * 0.02 && B.y <= cv.height - bar - cv.height * 0.02 /* clear of the edges and the bars */, box: [Math.round(A.x), Math.round(A.y), Math.round(B.x), Math.round(B.y)] }; }, cutLog,
  /** Round 180, FOR TESTING ONLY: the replay now, as cutNow measures a cut: both in shot clear of the bars. */ replayNow: () => { const s = scene.shot; if (!rp || s?.k !== 'replay') return null; const foe = rp.framed /* what the shot is framed on: the two, or your animal alone when the other is too far off */, b = foe ? pairBox(sim.me, foe) : pairBox(sim.me, sim.me), A = scene.toScreen(b.x0, b.y0), B = scene.toScreen(b.x1, b.y1), bar = cv.height * CUT_BARS; return { t: s.t, T: s.T, held: s.T * 0.67, back: rp.back, toMoment: +(rp.frames[0].t + Math.min(rp.len, s.t * REPLAY_RATE) - rp.evT).toFixed(2) /* in the kept moment's own seconds, from the bite or the kill */, kind: rp.kind, foe: replayLog.at(-1)?.foe ?? '', foeIn: !!foe, line: replayLog.at(-1)?.line ?? '', inShot: A.x >= cv.width * 0.02 && B.x <= cv.width * 0.98 && A.y >= bar + cv.height * 0.02 && B.y <= cv.height - bar - cv.height * 0.02 }; }, replayLog,
  /** Round 180, FOR TESTING ONLY: the ring's last frame: its time and the animals in it. */ ringNow: () => ({ n: ring.length, t: ring.at(-1)?.t, names: ring.at(-1)?.npcs.map((q) => (q.n as Npc177).b?.name) }),
  /** Round 180, FOR TESTING ONLY: whether the narrator is speaking (a replay waits for him). */ talking: () => au.talking(),
  /** Round 180, FOR TESTING ONLY: the next replay need not wait REPLAY_GAP s after the last. */ replayReady: () => { rpLast = -1e9; rpWant = null; },
  /** Round 180, FOR TESTING ONLY (tools/replay.cjs): a narrow escape, in two steps. stageEscape: the nearest hunter of the sea (one brought in if none is about) is put a body's length from your animal, turned to it and coming; then, 2.4 s later in the tool, stagedBite: it bites through the game's own hurt() for REPLAY_ESCAPE and a tenth of your animal's health (never the last of it), tires and leaves it be. */
  stageEscape: () => { const me = sim.me, d = (n: Npc177) => Math.hypot(n.x - me.x, n.y - me.y); let h: Npc177 | undefined = sim.npcs.filter((n) => n.b.hunts && !n.apex && n.hp > 0 && n.b.life !== 'fixed').sort((a, b) => d(a) - d(b))[0]; if (!h && sim.T.hunters.length) h = sim.spawn(sim.T.hunters[0]); if (!h) h = sim.npcs.find((n) => n.apex && n.hp > 0); if (!h) return '';
    const side = Math.random() < 0.5 ? -1 : 1; Object.assign(h, { x: me.x + side * (me.len * 0.5 + h.len * 1.4), y: me.y, a: side > 0 ? Math.PI : 0, vx: -side * 90, vy: 0, state: 'calm', t: 2, peace: 2.6 }); sim.lay(h); staged180 = h; return h.b.name; },
  stagedBite: () => { const me = sim.me, h = staged180; if (!h || h.hp <= 0) return 0; const hp0 = me.hp; for (let i = 0; i < 4 && hp0 - me.hp < me.st.hp * (REPLAY_ESCAPE + 0.05); i++) { me.hurt = 0; /* not still flinching from the last, which hurt() waits out; armour takes some of each */ sim.hurt(me, me.st.hp * (REPLAY_ESCAPE + 0.1), h.b.name, (me.x + h.x) / 2, (me.y + h.y) / 2, false, h, true); } Object.assign(h, { state: 'tired', t: 3, peace: 8 }); staged180 = null; return +((hp0 - me.hp) / me.st.hp).toFixed(2) /* of full health */; },
  /** Round 180, FOR TESTING ONLY: a first kill, in two steps. stageKill: a small animal of the sea your animal has never caught, put just ahead of its head; then stagedKill: taken through the game's own harm() as your animal's kill (if your animal has not already eaten it). */
  stageKill: () => { const me = sim.me, ids = [...sim.T.small, ...sim.T.peers].filter((id) => !book[id] && BEAST[id] && !BEAST[id].hunts && (BEAST[id].life === 'swim' || BEAST[id].life === 'drift') /* a crawler drops to the seabed */); if (!ids.length) return ''; const n = sim.spawn(ids[0]), h0 = me.spine[0], h1 = me.spine[1];
    const a = Math.atan2(h0.y - h1.y, h0.x - h1.x); n.len = Math.min(n.len, me.len * 0.6); Object.assign(n, { x: h0.x + Math.cos(a) * (n.len * 0.6 + 30), y: h0.y + Math.sin(a) * (n.len * 0.6 + 30), a, vx: 0, vy: 0 }); sim.lay(n); staged180 = n; return n.b.name; },
  stagedKill: () => { const n = staged180; staged180 = null; if (!n) return false; if (n.hp > 0) sim.harm(n, n.hp + 1, true, sim.me.a); return true; },
  /** Round 179, FOR TESTING ONLY: stage a hunt and cut to it at the next look, as a quiet sea does after CUT_FIRST + CUT_STAGE s (tools/cutaway.cjs --quick). */ stageCut: () => { cutStageNow = true; }, /** Round 177, FOR TESTING ONLY: why there is no cutaway now (the first thing in its way), and the chases on at all. */ cutWhy: () => { const ch = sim.npcs.filter((h) => h.prey && h.prey.hp > 0 && h.hp > 0 && h.b.hunts); const why = moment ? 'moment' : scene.shot ? 'shot ' + scene.shot.k : heldT > 0 ? 'held' : au.talking() ? 'talking' : cutDanger() ? 'danger' : cutTiers.has(sim.tier) ? 'had one' : sim.time - cutSeaAt < CUT_FIRST ? 'early' : !cutFind() ? 'no-chase' : 'ready'; return { why, chases: ch.map((h) => `${h.b.name}>${h.prey!.b.name}: ${cutNot(h, h.prey!) || 'ok'}`).join(', '), staged: cutStageWhy }; },
  /** Round 177, FOR TESTING ONLY: this moment as play shows it with no cutaway (the camera on your animal, no bars, no push), as a JPEG; the screen then drawn again as it was. */ plainNow: () => { const sh = scene.shot, cx = scene.cam.x, cy = scene.cam.y, w = scene.words, mid = sim.me.spine[5]; scene.shot = null; scene.cam.x = mid.x; scene.cam.y = mid.y; scene.words = true; let url = ''; try { scene.draw(sim, 0, { still: true }); url = cv.toDataURL('image/jpeg', 0.85); } finally { scene.shot = sh; scene.cam.x = cx; scene.cam.y = cy; scene.words = w; scene.draw(sim, 0, { still: true }); } return url; }, /** Round 176, FOR TESTING ONLY: a moment's banner, cut short as a click would (it holds the sea still). */ skipMoment: () => { if (moment) momentT = Math.max(momentT, MOMENT() - 0.25); return !!moment; }, /** Round 176, FOR TESTING ONLY: the living frames the game holds for the line's end (whose, and when). */ aliveNow: () => ({ time: sim?.time, alive: alive && { foe: alive.foeName, t: alive.t }, told: aliveTold && { foe: aliveTold.foeName, t: aliveTold.t }, me: aliveMe && { t: aliveMe.t }, why: aliveWhy }), /** Round 176, FOR TESTING ONLY (tools/epilogue.cjs --quick): put back a frame kept in an earlier run. */ reelPut: (k: 'colony' | 'first' | 'sea' | 'giant' | 'fall', src: string, ma: number, place: string) => putTake(k, src, ma, place), reelLines: () => Object.values(TOLD).flat(), reelSrc: (i: number, which: 'new' | 'old' = 'new') => { const t = reel[i]; if (!t) return ''; if (which === 'old') { if (!t.old) return ''; try { const o = document.createElement('canvas'); o.width = 640; o.height = 360; o.getContext('2d')!.drawImage(t.old, 0, 0); return o.toDataURL('image/jpeg', 0.85); } catch { return ''; } } if (t.src) return t.src; try { const o = document.createElement('canvas'); o.width = 640; o.height = 360; o.getContext('2d')!.drawImage(t.pic, 0, 0); return o.toDataURL('image/jpeg', 0.85); } catch { return ''; } }, toDeep, deepPilot, /** For the trailer (round 31): n steps of the deep past by its pilot, choices taken, then one drawn frame. Used with speed(0). */ /** round 54: step with a given input (recordings of the turn-arounds), events played as in the game */ deepStep: (inp: { dx: number; dy: number; dash: boolean }, n = 1) => { const d = deep; if (!d) return; for (let i = 0; i < n; i++) { d.step(1 / 60, inp); for (const e of d.evs) deepHappen(e); d.evs = []; } }, deepTick: (n: number) => { const d = deep; if (!d) return; if (d.fit) d.autoFit(); for (let i = 0; i < n && !d.fit; i++) { d.step(1 / 60, deepPilot(d)); for (const e of d.evs) deepHappen(e); d.evs = []; } $('deep-ui').hidden = true; dview!.draw(d, n / 60); }, deepAt: (stage: 0 | 1, o: OriginKey, auto = true) => { deepAuto = auto; deep = new Deep(stage, o); dview ??= new DeepView(scene.cv, scene.cv.getContext('2d')!); deepCard = false; show('deep'); },  get mode() { return mode; }, /** round 137: what card holds the game, for a probe */ get momentNow() { return moment ? { kind: (moment as any).kind, title: (moment as any).title ?? (moment as any).name, t: (moment as any).t } : null; }, get momentsWaiting() { return moments.length; }, get frameErrors() { return frameErrors; }, /** round 138: the cell run for a probe */ get deepNow() { const d = deep; return d ? { stage: d.stage, div: d.div, got: Math.round(d.me.got), need: Math.round((d as any).need ?? 0), hp: d.me.hp, max: d.me.max, cells: d.cells, lost: !!(d as any).lost, done: d.done, open: d.open, fit: d.fit, time: Math.round(d.time), water: (d as any).water, strain: (d as any).strain, card: deepCard, auto: deepAuto, beat: (dview as any)?.beat ?? null, stop: dview?.stop, split: dview?.split, ending: d.ending, deaths: d.deaths, bursts: d.bursts, aim: d.aim, wild: d.wild.key, used: d.wild.used, saves: d.wild.saves, road: d.stage === 1 ? d.road() : null } : null; }, scene, editor, show, BEAST, TIERS, begin: (p: string, d: Difficulty, level = -1) => { plan = p; diff = d; counted = level >= 0; if (counted) step = level; begin(); }, meta, reckon, askMate, moment: (m: Moment) => { openMoment(m); }, drafting, openLines, MUTS, PAIRS, gallery: (k: HTMLCanvasElement, sets: string[][]) => { const x = k.getContext('2d')!; sea(x, k, 'garden'); sets.forEach((l, i) => { const X = 290 + i % 3 * 510, Y = 260 + Math.floor(i / 3) * 400, g = cloneGenome(sim.me.g); drawBody(x, { ...straight(g, X, Y, 330 * (l.includes('giant') ? 1.2 : 1), 1), amp: 0.05, look: new Set(l) }, 4); x.fillStyle = '#e8dcc0'; x.textAlign = 'center'; x.font = '24px Bahnschrift'; x.fillText(l.map((q) => MUT[q as MutKey].name).join(' + '), X, Y + 150); }); }, /** Bodies on a page, for looking at: tools/parts.cjs. */
  /** Round 72: one body alone on a clear canvas, for its silhouette (tools/shape72.cjs). */ lone: (k: HTMLCanvasElement, g: Genome, len: number, phase = 1) => { const x = k.getContext('2d')!; x.clearRect(0, 0, k.width, k.height); drawBody(x, { ...straight(g, k.width / 2, k.height / 2, len, phase), amp: 0.03 }, 4); }, bodies: (k: HTMLCanvasElement, list: { g: Genome; name: string }[], cols: number, w: number, h: number, len: number) => { const x = k.getContext('2d')!; sea(x, k, 'garden'); list.forEach((b, i) => { const X = w * (i % cols + 0.5), Y = h * (Math.floor(i / cols) + 0.46); drawBody(x, { ...straight(b.g, X, Y, len, 1), amp: 0.03 }, 4); x.fillStyle = '#e8dcc0'; x.textAlign = 'center'; x.font = '15px Bahnschrift'; x.fillText(b.name, X, h * (Math.floor(i / cols) + 0.96)); }); }, terror: (k: TerrorKey) => preload(DREAD).then(() => startTerror(sim, k)), FORMS, SKINS, SHAPES, BUILDS, BODY_PLANS, skins: () => preload(SKIN_ART), icons: (k: HTMLCanvasElement) => { const x = k.getContext('2d')!; x.fillStyle = '#12313a'; x.fillRect(0, 0, k.width, k.height); let i = 0; for (const q of PARTS) for (const f of FORMS[q.key] ? [0, 1, 2] : [0]) { x.save(); x.translate(50 + (i % 18) * 98, 50 + Math.floor(i / 18) * 98); icon(x, q.key, 84, 0, f); x.restore(); i++; } }, book, SITES, PARTS, choose, card: (id: string) => openCard(BEAST[id], 'play'), addPart, measure, set, PLAN, art: (ids: string[]) => preload(ids.flatMap((i) => ['a_' + i, 'w_' + i, 'e_' + i])), step: (n: number, auto = false, mates = false) => { const b = new Bot(); sim.hands = !auto; stepBot = auto ? b : null; for (let i = 0; i < n && mode === 'play'; i++) { if (auto && mates && b.wants(sim) && !sim.mate) sim.call(); sim.step(1 / 60, auto ? b.input(sim) : input()); const es = sim.evs; sim.evs = []; es.forEach(happen); } stepBot = null; moments = []; sim.hands = true; scene.draw(sim, 1 / 60); hud(); }, /** Round 37: a whole life played by the bot, as tools/walk.cjs plays a lineage: mates called and children designed by it. */ wants: () => new Bot().wants(sim), /** For the walk's pictures: shuts an unlock moment and the age title now, as waiting would. */ quiet: () => { moments = []; moment = null; $('moment').hidden = true; $('era').classList.remove('go'); }, /** Where the one you steer is on the screen, in CSS pixels. */ where: () => { const p = scene.toScreen(sim.me.spine[4].x, sim.me.spine[4].y), r = devicePixelRatio || 1; return { x: p.x / r, y: p.y / r, len: sim.me.len * scene.z / r }; }, speed: (n: number) => { speed = n; }, design: () => new Bot().design(sim), clone: cloneGenome, ending, film, /** A blind march, for looking at it: tools/march.cjs. */ marchLine: (s: Sim, x: number, d: 1 | -1, n: number) => startLine(s, s.me.x + x, d, n), load: (s: Save) => { sim = Sim.load(s); sim.populateFood(true); bot = null; mine(); scene.tier = -1; scene.snap(sim); show('play'); return preload(tierArt(sim.tier)); } };

size2(); show('title'); const seenIntro = localStorage.getItem('arms-race.intro') || /noblur/.test(location.search);
/* Round 57 (Collins: "it loads to a black screen ... no nice looking starter, missing loading animations"): the loading screen in
 * index.html (#boot, window.__boot) is up from the first paint; its bar follows the pictures coming in, and it fades out when they are
 * all in. The intro film now starts only then, and the loading screen stays over it until its first frame plays, so the film is seen
 * from its first second and never opens on black. */
const boot = (window as any).__boot as { p(f: number): void; off(): void } | undefined;
if (!seenIntro) localStorage.setItem('arms-race.intro', '1');
const begun = () => {
  document.body.classList.add('ready'); requestAnimationFrame(frame);
  if (seenIntro) { boot?.off(); return; }
  const v = $<HTMLVideoElement>('film-v'), off = () => boot?.off(); v.addEventListener('playing', off, { once: true }); setTimeout(off, 2500);
  film('intro', () => { off(); show('title'); });
};
/* Round 47: the children's page loads only what the cell stage draws (src/kids.ts starts it as soon as 'ready' is set); the boot water in
 * index.html moves on the screen until then. */
if (KIDS_CELL) preload([...CELL_ART, 'bg_deep1']).then(() => { document.body.classList.add('ready'); requestAnimationFrame(frame); });
else preload([...PARTS_ART, ...BODY_ART, ...tierArt(KIDS_SEA ? 0 : 5) /* round 47: the children's Cambrian loads the first sea only; the next loads as you grow toward it */, 'bg_nest', 'bg_garden'], (n, all) => boot?.p(n / all)).then(begun);
export type { Genome };

// ── Round 143: the cell stage's own start screen, seeds, text size ────────────────────────────────
/* The 17:31 directions: "making sure both cell and cambrian can work as their own games, flesh out things like the menus and choices people
   expect in a game". The cell had no start screen: its button dropped you straight into the water. Now: a choice of first cell (each a real
   part of the cell stage, its play text read from that part, so the screen never promises what the game does not do), a difficulty, a seed
   or a random run, the cell book and the settings, then Begin. */
/** Round 144: the cell stage's start screen, one screen for everything a cell run starts from (round 143 made a second one in front of the old
 *  picker, cellOpen, which then opened as well: two pickers in a row, and round 143's gave cilia, a whip, false feet or a wall free, round
 *  the cells earned by deeds). The cells are the strains (src/cellrun.ts), each drawn alive with its gift on it (Collins, Dec 23 2026: "the
 *  choices you have should be intuitive, dont say it"); a shut one shows its deed and its price in microfossils. Then how deep the water is,
 *  what to aim for, how hard, and the seed. The children's page keeps cellOpen. */
/** Round 152 (the stand-in: "merge the cell's two difficulty controls into one rung picker, and the line under Begin must name the rung that
 *  is picked"): the cell's rungs are one ladder, as the Cambrian's are: Gentle water (every harm 40% less, the old Easy) and then the waters
 *  (src/cellrun.ts WATERS), each opened by finishing the one above it. The old Hard (40% more) is gone: the deeper waters are the harder rungs. */
const GENTLE = { name: 'Gentle water', rule: 'Bites, stings and drills do 40% less. Three copies of your cell.', k: 0.6 };
const CS = 'arms-race.cellstart'; const cs: { diff?: string; gentle?: boolean } = { ...JSON.parse(localStorage.getItem(CS) ?? '{}') }; if (cs.gentle === undefined) cs.gentle = cs.diff === 'easy';
const csRung = () => (cs.gentle ? GENTLE : { ...WATERS[csWater], k: 1 });
let csPeek: StrainKey | null = null, csT = 0, cellSeed = '', csSel: StrainKey = 'plain', csWater = 0, csAim: RoadKey | null = null, csDeep: Deep | null = null;
const csKeep = () => localStorage.setItem(CS, JSON.stringify(cs));
type CsTile = { k: HTMLCanvasElement; key: StrainKey; v: DeepView; b: HTMLElement };
let csTiles: CsTile[] = [], csBig: DeepView | null = null;
/** A strain drawn alive, its gift on it, as on cellPics (the children's picker): R is the cell's radius, (cx, cy) its middle. */
function drawStrain(x: CanvasRenderingContext2D, v: DeepView, key: StrainKey, cx: number, cy: number, R: number, shut: boolean, on: boolean, t: number) {
  const d = csDeep!, P = STRAIN_PARTS[key], has = new Set<DeepPart>([...d.has, ...P.add]), lvs = Object.fromEntries(P.add.map((p) => [p, 1])) as Partial<Record<DeepPart, number>>, cells = P.cells ?? 1, col = STRAIN[key].color, k = R / 66;
  const g = x.createRadialGradient(cx, cy, 10 * k, cx, cy, 110 * k); g.addColorStop(0, shut ? 'rgba(120,140,140,.16)' : col + (on ? '55' : '30')); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(cx - 110 * k, cy - 110 * k, 220 * k, 220 * k);
  const bob = Math.sin(t * 1.3 + cx) * 3 * k; x.save(); if (shut) x.filter = 'grayscale(.9) brightness(.55) contrast(1.1)'; x.translate(cx, cy + bob); const s = 1 + (on ? 0.04 * Math.sin(t * 2.2) : 0); x.scale(s, s); x.rotate(Math.sin(t * 0.5 + cells) * 0.25); x.translate(-cx, -cy);
  try { v.spots = []; v.mini(d, has, lvs, cx, cy, cells > 1 ? R * 0.79 : R, cells); } catch { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, R * 0.9, 0, Math.PI * 2); x.fill(); }
  x.restore(); x.filter = 'none';
  if (key === 'sunproof') { x.save(); x.globalAlpha = shut ? 0.25 : 0.7; x.strokeStyle = '#ffb86b'; x.lineWidth = 3 * k; x.shadowColor = '#ffb86b'; x.shadowBlur = 12; x.beginPath(); x.arc(cx, cy + bob, 76 * k, 0, Math.PI * 2); x.stroke(); x.restore(); }
  if (key === 'crowned') { x.save(); x.translate(cx, cy - 78 * k + bob); x.scale(k, k); x.fillStyle = shut ? '#6d6a5e' : '#ffd36e'; x.strokeStyle = shut ? '#8f8b7c' : '#fff1c2'; x.lineWidth = 2; x.shadowColor = shut ? 'transparent' : '#ffd36e'; x.shadowBlur = 14; x.beginPath(); x.moveTo(-30, 12); x.lineTo(-30, -6); x.lineTo(-15, 4); x.lineTo(0, -14); x.lineTo(15, 4); x.lineTo(30, -6); x.lineTo(30, 12); x.closePath(); x.fill(); x.stroke(); x.restore(); }
}
function cellStart() {
  const m = cm(); csDeep ??= new Deep(1); csSel = m.last && isOpen(m, m.last) ? m.last : 'plain'; csWater = Math.min(m.level ?? m.top, m.top); csAim = m.aim ?? null; csPeek = null;
  const box = $('cs-plans'); box.innerHTML = ''; csTiles = [];
  for (const s of STRAINS) { const open = isOpen(m, s.key), n = progress(m, s), b = document.createElement('button'); b.classList.add('plan', 'cplan'); if (!open) b.classList.add('shut'); b.dataset.p = s.key;
    b.innerHTML = `<canvas width="220" height="220"></canvas><b>${s.name}</b>${open ? '' : `<span class="cbar"><i style="width:${n / s.deed!.n * 100}%"></i></span>`}`;
    b.onclick = () => { au.sfx.ui(); if (isOpen(cm(), s.key)) { csSel = s.key; csPeek = null; } else csPeek = s.key; cellChosen(); readAloud(isOpen(cm(), s.key) ? `${s.name}. ${s.gift} ${s.cost}` : `${s.name}. Not open yet. ${s.deed!.text}. So far ${progress(cm(), s)} of ${s.deed!.n}.`); };
    b.onpointerenter = b.onfocus = () => { csPeek = s.key; cellChosen(); }; b.onpointerleave = b.onblur = () => { csPeek = null; cellChosen(); };
    box.append(b); const k = b.querySelector('canvas')!; csTiles.push({ k, key: s.key, b, v: new DeepView(k, k.getContext('2d')!) }); }
  const big = $<HTMLCanvasElement>('cs-big'); csBig = new DeepView(big, big.getContext('2d')!);
  seedChip('cs'); setupDraw('c') /* round 158 */; $('cs-bookbox').hidden = true; document.querySelector<HTMLElement>('#cellstart .cellpick')!.hidden = false; cellChosen(); { let cb = document.getElementById('cs-camp'); if (!cb) { cb = document.createElement('span'); cb.id = 'cs-camp'; cb.className = 'cscamp'; document.querySelector('#cellstart .cellpick h2')!.append(cb); } cb.hidden = !campNow; if (campNow) cb.innerHTML = `<b>Campaign:</b> ${GOAL[campNow.goal].name}, ${HARD[campNow.hard].name.toLowerCase()}. When this cell's run is done, its line goes on into the Cambrian.`; } /* round 161 */ show('cellstart');
}
function cellChosen() {
  const m = cm(), key = csPeek ?? csSel, s = STRAIN[key], open = isOpen(m, key), P = cellPurse(m), price = STRAIN_COST[key] ?? 0;
  csTiles.forEach((t) => t.b.classList.toggle('on', t.key === csSel));
  const W = csRung(), best = cs.gentle ? 0 : m.best[csWater]; $('cs-line').innerHTML = `<b>${W.name}.</b> ${W.rule}`;
  $('cs-who').innerHTML = `<h2><i>${s.name}</i></h2>${key === 'plain' ? '<p class="tag">The classic start</p>' : ''}<dl><dt>Starts with</dt><dd class="gift">${s.gift}</dd>${s.cost ? `<dt>But</dt><dd>${s.cost}</dd>` : ''}</dl>${open ? '' : `<div class="cslock"><p><b>Not open yet.</b> ${s.deed!.text}: ${progress(m, s)} of ${s.deed!.n}.</p><button id="cs-buy"${P.have < price ? ' disabled' : ''}>Open it now: ${price} microfossils</button><small>You have ${P.have}.</small></div>`}`
    + `<div class="cswater"><button id="csw-less" aria-label="Easier"${cs.gentle ? ' disabled' : ''}>\u2212</button><div><small>How hard: ${cs.gentle ? 1 : csWater + 2} of ${WATERS.length + 1}</small><b>${W.name}</b><span>${W.rule}</span>${best ? `<small>Best: ${mmss(best)}</small>` : ''}</div><button id="csw-more" aria-label="Harder"${!cs.gentle && csWater >= m.top ? ' disabled' : ''}>+</button></div>`
    + (m.runs > 0 ? `<div class="csaims"><small>Aim for</small>${(Object.keys(ROADS) as RoadKey[]).map((k) => `<button data-a="${k}" class="${csAim === k ? 'on' : ''}" title="${AIMS[k].need}">${ROADS[k].name.replace(/^The /, '')}</button>`).join('')}</div>` : '');
  const buy = document.getElementById('cs-buy'); if (buy) buy.onclick = () => { if (!spend(cellPurse(cm()), 'strain:' + key, price)) return; cm().open.push(key); keepMeta(); au.sfx.grow(); csSel = key; csPeek = null; cellStart(); };
  $('csw-less').onclick = () => { if (csWater <= 0) cs.gentle = true; else csWater--; csKeep(); au.sfx.ui(); cellChosen(); readAloud(csRung().name + '. ' + csRung().rule); };
  $('csw-more').onclick = () => { if (cs.gentle) cs.gentle = false; else csWater = Math.min(cm().top, csWater + 1); csKeep(); au.sfx.ui(); cellChosen(); readAloud(csRung().name + '. ' + csRung().rule); };
  document.querySelectorAll<HTMLButtonElement>('.csaims button').forEach((b) => (b.onclick = () => { const k = b.dataset.a as RoadKey; csAim = csAim === k ? null : k; au.sfx.ui(); cellChosen(); if (csAim) readAloud(`${ROADS[csAim].name}. ${AIMS[csAim].need}`); }));
  const go = $<HTMLButtonElement>('cs-go'); go.disabled = !isOpen(m, csSel); go.textContent = csSel === 'plain' ? 'Begin' : `Begin as the ${STRAIN[csSel].name.toLowerCase()}`;
}
function cellParade(dt: number) {
  if (!csDeep) return; csT += dt; const t = csT;
  for (const p of csTiles) { const x = p.k.getContext('2d')!, C = p.k.width / 2; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, p.k.width, p.k.height); const shut = p.b.classList.contains('shut'); drawStrain(x, p.v, p.key, C, C, 66, shut, p.key === csSel, t); if (shut) lockGlyph(x, p.k.height * 0.2); }
  const k = $<HTMLCanvasElement>('cs-big'), x = k.getContext('2d')!, W = k.width, H = k.height, key = csPeek ?? csSel; x.setTransform(1, 0, 0, 1, 0, 0);
  const g = x.createRadialGradient(W * 0.5, H * 0.35, 20, W * 0.5, H * 0.5, W * 0.7); g.addColorStop(0, '#2f6f6a'); g.addColorStop(1, '#06222a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(200,240,230,.18)'; for (let i = 0; i < 40; i++) { const px = (i * 97.3 + t * (6 + (i % 5) * 3)) % W, py = (i * 53.1 + Math.sin(t * 0.5 + i) * 12 + H) % H; x.beginPath(); x.arc(px, py, 1 + (i % 3), 0, 6.3); x.fill(); }
  if (csBig) drawStrain(x, csBig, key, W / 2, H / 2, H * 0.3, !isOpen(cm(), key), true, t);
}
/** The cell book: the cells of the shallow water whose genes you take by eating them, with what each gives. */
function cellBook() {
  const list = $('cs-booklist'); list.innerHTML = ''; const art: Record<string, string> = { prey: 'cl_prey', alga: 'cl_alga', foram: 'cl_foram', amoeba: 'cl_amoeba', didi: 'cl_didi' };
  for (const [kind, src] of Object.entries(SOURCE)) { if (!src) continue; const first = INVENT[1].find((i) => i.key === src.gives[0]); const d = document.createElement('div'); d.className = 'cbook';
    d.innerHTML = `<img src="art/${art[kind] ?? 'cl_prey'}.webp" alt=""><div><h3><i>${src.name}</i></h3><p>Eat ${src.n} for each gene: ${src.gives.map((p) => src.what[p]).join(', then ')}.</p>${first ? `<p class="dimmer">${first.science}</p>` : ''}</div>`; list.append(d); }
  $('cs-bookbox').hidden = false; document.querySelector<HTMLElement>('#cellstart .cellpick')!.hidden = true;
}
$('cs-book').onclick = () => { au.sfx.ui(); cellBook(); }; $('cs-bookback').onclick = () => { $('cs-bookbox').hidden = true; document.querySelector<HTMLElement>('#cellstart .cellpick')!.hidden = false; };
$('cs-back').onclick = () => (campNow ? campScreen() : hubOn ? openHub('c') : show('title')); $('cs-set').onclick = () => openSet('cellstart');
$('cs-go').onclick = () => { if (!isOpen(cm(), csSel)) return; cellSeed = cleanSeed($<HTMLInputElement>('cs-code').value); into(1); };
/** Round 161: at the Cambrian's start, what the cell handed on, named, for the first sea's first 40 s. */
function legacyHud() { const el = $('legacy161'), L = sim.run?.line161, on = !!L?.traits.length && sim.tier === 0 && sim.time < 40; el.hidden = !on; if (!on) return; const k = L!.traits.map((t) => t.key).join(); if (el.dataset.k === k) return; el.dataset.k = k; el.innerHTML = `<small>What your cell handed on</small>${L!.traits.map((t) => `<b class="t-${t.kind}" title="${t.gives}">${t.name}</b>`).join('')}`; }
/** Round 161: the campaign's own first screen: what the line is for, and a hardship on both stages. Then the cell run's start screen. */
let campNow: { goal: GoalKey; hard: HardKey } | null = null;
const CAMP_KEY = 'arms-race.camp161';
function campScreen() {
  let pick: { goal: GoalKey; hard: HardKey } = campNow ?? { goal: 'far', hard: 'none' }; try { const s = JSON.parse(localStorage.getItem(CAMP_KEY) ?? 'null'); if (!campNow && s && GOAL[s.goal as GoalKey] && HARD[s.hard as HardKey]) pick = s; } catch {}
  const draw = () => {
    $('c-goals').innerHTML = GOALS.map((g) => `<button data-g="${g.key}" class="${pick.goal === g.key ? 'on' : ''}"><b>${g.name}</b><span>${g.need}</span><em>Met: ${g.pay} fossils</em></button>`).join('');
    $('c-hards').innerHTML = HARDS.map((h) => `<button data-h="${h.key}" class="${pick.hard === h.key ? 'on' : ''}"><b>${h.name}</b><span>${h.does}</span>${h.sea.length ? `<em>+${heatOf('c', h.cell) + heatOf('s', h.sea)} heat</em>` : ''}</button>`).join('');
    /* round 170 (the round 169 film was meant to be Gentle and was Fair: a new player's campaign began on Fair, and the only way down was the creature screen's rung, which a campaign never shows): the campaign chooses its rung */
    $('c-rungs').innerHTML = LADDER.slice(0, meta.top + 1).map((l, i) => `<button data-r="${i}" class="${step === i ? 'on' : ''}"><b>${l.name}</b><span>${l.rule}</span></button>`).join('');
    $('c-rungs').querySelectorAll<HTMLButtonElement>('button').forEach((b) => (b.onclick = () => { au.sfx.ui(); step = +b.dataset.r!; counted = true; draw(); }));
    $('c-goals').querySelectorAll<HTMLButtonElement>('button').forEach((b) => (b.onclick = () => { au.sfx.ui(); pick = { ...pick, goal: b.dataset.g as GoalKey }; draw(); }));
    $('c-hards').querySelectorAll<HTMLButtonElement>('button').forEach((b) => (b.onclick = () => { au.sfx.ui(); pick = { ...pick, hard: b.dataset.h as HardKey }; draw(); }));
  };
  draw(); $('c-back').onclick = () => { au.sfx.ui(); campNow = null; show('title'); };
  /* round 167: was 'c-go', the species card's button's id too: the card's button was never wired (a first kill's card would not close from it) and the campaign's button read 'Keep swimming' */ $('camp-go').onclick = () => { au.sfx.ui(); campNow = pick; localStorage.setItem(CAMP_KEY, JSON.stringify(pick)); cellStart(); };
  show('camp');
}
/** A campaign's cell run: the line begins, and the hardship lies on the cell and on the Cambrian still to come. */
function campCell(d: Deep) {
  const r = sim.run; if (!campNow || !r) return; const L = newLine(campNow.goal, campNow.hard), H = HARD[campNow.hard]; r.line161 = L; d.line = L;
  d.heat = [...new Set([...d.heat, ...H.cell])]; const had = r.heat ?? []; r.heat = [...new Set([...had, ...H.sea])]; if (H.sea.includes('clutch') && !had.includes('clutch')) r.eggs = Math.max(1, r.eggs - 1);
}
/** What the cell hands on, each named: its shape as a body plan, its organelles as organs, and what its choices left (src/lineage.ts). */
function legacyTraits(d: Deep, hand: ReturnType<Sim['fromCell']>): Trait[] {
  const T: Trait[] = [], f = FORM_TRAIT[d.form], nm = (k: string) => k in WILD ? WILD[k as WildKey].name : [...INVENT[0], ...INVENT[1]].find((i) => i.key === k)?.name ?? k;
  if (f) T.push({ key: 'form:' + d.form, name: f.name, from: CARRY[d.form].line.split(':')[0], gives: f.gives, kind: 'plan' });
  for (const [k, p] of hand.placed) if (p === 'glow') T.push({ key: 'choice:light', name: CHOICE_TRAIT.light.name, from: `${nm(k)}: ${CHOICE_TRAIT.light.from.toLowerCase()}`, gives: CHOICE_TRAIT.light.gives, kind: 'part' }); else T.push({ key: 'part:' + p, name: PART[p].name, from: nm(k), gives: PART[p].does, kind: 'part' });
  const choice = (k: string, from?: string) => T.push({ key: 'choice:' + k, name: CHOICE_TRAIT[k].name, from: from ?? CHOICE_TRAIT[k].from, gives: CHOICE_TRAIT[k].gives, kind: 'gift' });
  if (d.has.has('heat' as DeepPart)) choice('heat'); if (hand.extra) choice('colony', `A colony of ${d.cells} cells`); if (d.farmed) choice('lodgers'); choice(d.bursts.length ? 'bloodied' : 'hardy', d.bursts.length ? `${d.bursts.length} ${d.bursts.length > 1 ? 'copies' : 'copy'} of your cell burst, and the line went on` : undefined);
  for (const k of [...new Set(d.guests)] as Guest[]) T.push({ key: 'guest:' + k, name: GUEST[k].name, from: `From ${GUEST[k].from}`, gives: { mito: 'A little faster, and your breath comes back sooner.', chloro: 'You heal faster, and food goes further.', spiro: 'You turn faster, and swim a little faster.' }[k], kind: 'gift' });
  if (d.trophy) T.push({ key: 'crown', name: 'The Stentor’s crown', from: 'You brought down the giant Stentor', gives: 'You start bigger; the first hunters run from you.', kind: 'gift' });
  return T;
}
/** Round 161: between the stages, the cell large beside the animal it became, with each trait it hands on. */
function bridgeScreen(d: Deep, traits: Trait[], onward: () => void) {
  const L = sim.run?.line161, g = sim.me.g, B = began(g);
  $('b-head').textContent = L ? 'Your line comes up into the Cambrian' : 'Your cell comes up into the Cambrian';
  $('b-cellcap').innerHTML = `<b>${STRAIN[d.strain as StrainKey]?.name ?? 'Plain cell'}</b>${d.cells > 1 ? `, a colony of ${d.cells}` : ''}<br><small>${WATERS[d.water].name}, ${mmss(d.time)}</small>`;
  $('b-beastcap').innerHTML = `<b>${B.name}</b><br><small>Your first animal, in ${sim.T.title}</small>`;
  $('b-traits').innerHTML = traits.map((t) => `<li class="t-${t.kind}"><b>${t.name}</b><small>${t.from}</small><span>${t.gives}</span></li>`).join('');
  $('b-goal').innerHTML = L ? `<b>Goal:</b> ${GOAL[L.goal].name}. ${GOAL[L.goal].need} <b>Hardship:</b> ${HARD[L.hard].name}.` : '';
  const k = $<HTMLCanvasElement>('b-beast'), x = k.getContext('2d')!, paint = () => { x.clearRect(0, 0, k.width, k.height); x.filter = `drop-shadow(0 8px 10px rgba(0,0,0,.6)) ${OWN_LOOK}`; drawBody(x, { ...straight(g, k.width / 2, k.height / 2, 330 / Math.max(1, g.len)), amp: 0.05, look: new Set(), legible: true, halo: true } /* round 162: as in play */, 0); x.filter = 'none'; };
  paint(); preload([...BODY_ART, ...SKIN_ART, ...beastArt(B.beast)]).then(paint);
  /* round 165 (the stand-in: "give the campaign map a few forks between the cell and the Cambrian. Each fork is a choice that changes the next
   * stage, such as an inherited organ or a harder sea that pays more"): three ways up, one to take before the Cambrian starts */
  const worn = new Set(g.parts.map((q) => q.k)), organ = ([...d.has].map((k) => CELL_TO[k as DeepPart]).find((k) => k && k in PART && !worn.has(k as PartKey)) ?? (['eye', 'plate', 'spine'] as PartKey[]).find((k) => !worn.has(k)) ?? 'eye') as PartKey;
  const ways = [
    { key: 'organ', name: 'The inherited organ', gives: `One more part from what your cell carried: your first animal grows the ${PART[organ].name.toLowerCase()} too.`, takes: '20 DNA less to spend.', pic: `pk_${organ}` },
    { key: 'hard', name: 'The hunted sea', gives: 'The Cambrian pays 40% more fossils.', takes: 'Hunters swim 15% faster and bite a quarter harder.', pic: 'bg_burgess' },
    { key: 'calm', name: 'The sheltered shallows', gives: 'One more egg: one more life.', takes: 'Food gives a fifth less DNA (and pays a tenth more).', pic: 'bg_garden' },
  ];
  let way = ''; const go = $<HTMLButtonElement>('b-go'), draw = () => { $('b-fork').innerHTML = ways.map((w) => `<button class="bway${w.key === way ? ' on' : ''}" data-w="${w.key}"><img src="art/${w.pic}.webp" alt=""><b>${w.name}</b><span class="gv">+ ${w.gives}</span><span class="tk">\u2212 ${w.takes}</span></button>`).join(''); $('b-fork').querySelectorAll<HTMLButtonElement>('.bway').forEach((b) => (b.onclick = () => { au.sfx.ui(); way = b.dataset.w!; draw(); })); go.disabled = !way; go.textContent = way ? 'Into the Cambrian' : 'Choose a way up first'; };
  draw();
  go.onclick = () => { if (!way) return; au.sfx.ui(); const r = sim.run;
    if (way === 'organ') { graft(sim, organ); sim.dna = Math.max(0, sim.dna - 20); sim.me.hp = sim.me.st.hp; }
    else if (r && way === 'hard') r.heat = [...new Set([...(r.heat ?? []), 'swift', 'deep'])];
    else if (r && way === 'calm') { r.eggs++; r.heat = [...new Set([...(r.heat ?? []), 'lean'])]; }
    if (sim.run?.line161) (sim.run.line161 as { fork165?: string }).fork165 = way; write(); holdFor(onward); };
  /* round 170 (the stand-in: "Hold the screen for a beat of silence, or slow the scene, until the line is said"; the campaign replayed: the film that opens the first sea took the line's place): going on waits for the line, 20 s at most */
  let said = false, held: (() => void) | null = null; const holdFor = (f: () => void) => { if (said || au.muted() || au.vol.voice <= 0) { f(); return; } held = f; go.disabled = true; go.textContent = 'Listening\u2026'; setTimeout(() => { if (held) { const h = held; held = null; h(); } }, 20000); };
  show('bridge'); yourCellPic($('bridge'), d, true); readAloud(`${$('b-head').textContent}. ${traits.map((t) => t.name).join('. ')}.`, () => { said = true; if (held) { const h = held; held = null; setTimeout(h, 600) /* a beat of quiet before the film */; } }, false, true /* round 170: the step into a new age is never dropped */);
}
const BURST_WORD = (e: string) => e.startsWith('burst:') ? `Burst by ${BURST_BY[e.slice(6)] ?? 'something in the water'}` : e;
/** The forebears of a line, oldest first: a cell's divisions and bursts, then each animal and how it ended. */
function familyList(L: Lineage, l: Relict | null) {
  const row = (f: Lineage['fore'][number], i: number) => `<li class="${f.stage}${f.died ? ' died' : ''}"><i>${i + 1}</i><b>${BURST_WORD(f.end)}</b><small>${f.at}, ${foreTime(f)}</small></li>`;
  /* round 162: the cell's divisions are one row, the cell line; only the animals are numbered, as generations */ const cl = L.fore.filter((f) => f.stage === 'cell'), sea = L.fore.filter((f) => f.stage === 'sea'), last = cl[cl.length - 1];
  const cellRow = cl.length ? `<li class="cell${last.died ? ' died' : ''}"><i>·</i><b>The cell line: ${cl.length === 1 ? 'one cell' : `${cl.length} divisions`}</b><small>${BURST_WORD(last.end)}, ${last.at}</small></li>` : '';
  return `<ol class="family">${cellRow}${sea.map(row).join('')}${l?.won ? `<li class="sea now"><i>${sea.length + 1}</i><b>Still swimming</b><small>${l.at}</small></li>` : ''}</ol>`;
}
function familyHtml(L: Lineage, l: Relict) {
  const met = L.ended && goalMet(L, { tier: l.tier, won: !!l.won, kills: sim.kills }), G = GOAL[L.goal], c = L.cell;
  return `<h3>Your family line<span>${seaGens(L)} of ${KIN_GENS} generations of animals${cellDivs(L) ? `, after a cell line of ${cellDivs(L)}` : ''}</span></h3><p class="fgoal${met ? ' met' : ''}"><b>${G.name}:</b> ${met ? `met, ${G.pay} fossils` : `not met. ${G.need}`} <b>Hardship:</b> ${HARD[L.hard].name}</p>${c ? `<p class="fcell"><b>It began as a cell:</b> ${c.strain}, in ${c.water}${c.cells > 1 ? `, a colony of ${c.cells}` : ''}. It handed on ${L.traits.map((t) => t.name).join(', ') || 'nothing'}.</p>` : ''}${familyList(L, l)}`;
}
/** What the start screen chose, put on the new cell: the seed, the cell, the water, the aim, the difficulty, and what microfossils bought. */
function cellSetup(d: Deep) {
  seedRun(cellSeed); const m = cm(), P = cellPurse(m); m.last = csSel; m.level = csWater; m.aim = csAim; keepMeta();
  d.lifeK = owns(P, 'life') ? 1 : 0; startRun(d, csSel, csWater, csAim); d.hurtK = csRung().k; d.diffName = csRung().name;
  d.branches = true; d.placesOpen = openPlaces(P, PLACE_START); d.ways = WAYS + (owns(P, 'look') ? 1 : 0); /* round 151 */ d.shut = shutPool(P, MICRO_BOONS) as Set<DeepPart>; d.cards = owns(P, 'more:div') ? 4 : 3;
  /* round 152: the run's whole route, laid out now */ d.map = cellMap(d);
  /* round 158: heat, the shape it begins as, and no still water under that heat */ d.heat = heatOn('c'); d.form = formNow(); if (d.heat.includes('nocalm')) for (const n of d.map.nodes) if (n.kind === 'calm') n.kind = 'danger'; /* round 165: the starting kit */ wearGene(d, kitNow('c').part as DeepPart);
}

/** Round 152: the route map (src/route.ts): what each kind of stop is called and does, in each game, and the map drawn for each. */
const KIND_NAME: Record<'c' | 's', Record<NodeKind, [string, string]>> = {
  c: { way: ['A way on', 'The place as it is.'], feast: ['Feeding ground', 'Rich water: food nearly twice as thick, a fifth less to divide, and a quarter more hunters come to it.'], danger: ['Hunting water', 'Half again the hunters; a rare gene at the next division.'], calm: ['Still water', 'Few hunters: mend, or grow a spare copy.'], strange: ['Something strange', 'An event, and a choice with a price.'], rival: ['The Stentor’s water', 'The giant rises early and angry; divide through it for its prize.'], bought: ['A bought place', 'Opened in the Fossil record.'] },
  s: { way: ['A way on', 'The sea in its own weather.'], feast: ['Feeding ground', 'The great bloom: twice the algae and plankton and shoals everywhere, and three more hunters.'], danger: ['Hunting ground', 'Four more hunters; a rare part at the moult, an egg as you leave.'], calm: ['A quiet corner', 'Half the hunters: an egg back, or mend.'], strange: ['Something strange', 'An event, and a choice with a price.'], rival: ['The old one', 'A giant with half again the health; kill it for two mutations.'], bought: ['A bought sea', 'Opened in the Fossil record.'] },
};
const legend = (g: 'c' | 's') => `<div class="rlegend">${KINDS.map((k) => `<span>${kindBadge(k)}<b>${KIND_NAME[g][k][0]}</b><small>${KIND_NAME[g][k][1]}</small></span>`).join('')}<span><em class="rmark">!</em><b>Left by a choice</b><small>A stop an earlier pick of yours made: met there, later.</small></span></div>`;
const seaOf = (n: RNode) => { const [site, giant] = n.key.split(':'); return { T: SITES[n.col + 1][+site], giant }; };
const cellLook = (pick: boolean): MapLook => ({ game: 'c', pick, mark: (n) => MARKS[n.mark!]?.short ?? '', label: (n) => PLACES[n.key as PlaceKey].name, start: { name: PLACES.mat.name, art: `art/${PLACES.mat.art}.webp` }, end: { name: PLACES.gather.name, art: `art/${PLACES.gather.art}.webp` } });
const seaLook = (pick: boolean): MapLook => ({ game: 's', pick, mark: (n) => MARKS[n.mark!]?.short ?? '', label: (n) => seaOf(n).T.title, start: { name: SITES[0][sim.sites[0] ?? 0].title, art: `art/bg_${SITES[0][sim.sites[0] ?? 0].bg}.webp` }, end: { name: 'The last sea' /* chosen at its own fork: the last Cambrian sea, or another of its time */, art: `art/bg_${SITES[SHORE][0].bg}.webp` } });
/** What a stop is, for the panel beside the map (pointing at a stop fills it). */
function stopInfo(g: 'c' | 's', n: RNode) {
  const [kn, kl] = KIND_NAME[g][n.kind], head = `<div class="rihead">${kindBadge(n.kind)}<b>${kn}</b><span>${kl}</span></div>`;
  if (g === 'c') { const P = PLACES[n.key as PlaceKey]; return `${head}<h3>${P.name}</h3><p>${P.line}</p><p class="risk">${P.risk}</p><p class="prize">${P.prize}</p>`; }
  const { T, giant } = seaOf(n), C = COND[(n.sub ?? 'calm') as keyof typeof COND]; return `${head}<h3>${T.title} <small>${T.ma} million years ago</small></h3><p>${T.line}</p><p>Its giant: <b>${BEAST[giant]?.name ?? giant}</b>.${C && C.key !== 'calm' ? ` The year: <b>${C.name}</b>. ${C.risk} ${C.prize}` : ''}</p>`;
}
function wireMap(el: ParentNode, g: 'c' | 's', R: Route, info: HTMLElement | null, go?: (n: RNode) => void) {
  /* round 153 (the stand-in: the panel was "empty on a touch screen"): the panel always shows a stop: the one picked (a tap or a click keeps
   * it), else the nearest ahead (the first you can go to, else where you are); pointing at another shows that one while the pointer is on it */
  const bs = [...el.querySelectorAll<HTMLElement>('.rmap .rn[data-n]')], near = bs.find((b) => b.classList.contains('can')) ?? bs.find((b) => b.classList.contains('here')) ?? bs[0];
  let sel: HTMLElement | undefined = near; const showN = (b: HTMLElement | undefined) => { if (info && b) info.innerHTML = stopInfo(g, R.nodes[+b.dataset.n!]); };
  const mark = (b: HTMLElement | undefined) => { if (!info) return; sel = b; bs.forEach((x) => x.classList.toggle('sel', x === b)); showN(b); }; mark(near);
  bs.forEach((b) => { const n = R.nodes[+b.dataset.n!];
    b.onpointerenter = b.onfocus = () => showN(b); b.onpointerleave = b.onblur = () => showN(sel);
    b.onclick = () => { if (go && b.classList.contains('can')) go(n); else mark(b); }; });
}
/** A stop's card (src/routeev.ts): its painting, what it is, and its picks, each with what it gives and what it costs. */
/** Round 159 (the stand-in: "have each card say what that stop offers this run"): on a fork or place card, what this stop holds on this run: the
 *  event it is, by name, and each of its choices; or what its own card gives. */
function offerHtml<T>(a: Arrival<T> | null, kind: string, mark?: string) {
  /* round 160: a stop an earlier choice left says so first */ const m = mark && MARKS[mark] ? `<b class="omark">${MARKS[mark].short}.</b> ` : '';
  if (m && (!a || kind === 'danger' || kind === 'feast')) return `<p class="offer">${m}${MARKS[mark!].line}</p>`;
  if (!a || kind === 'danger' /* its badge line already says all it holds */) return '';
  if (m) return `<p class="offer">${m}<b>This run: ${a.name}.</b> ${a.picks.map((p) => p.label).join(' \u00b7 ')}</p>`;
  if (kind === 'strange') return `<p class="offer"><b>This run: ${a.name}.</b> ${a.picks.map((p) => p.label).join(' \u00b7 ')}</p>`;
  const p = a.picks.filter((q) => q.gain).map((q) => (a.picks.length > 1 ? `${q.label}: ` : '') + q.gain); return p.length ? `<p class="offer"><b>This run:</b> ${p.join(' Or ')}</p>` : '';
}
function arriveHtml<T>(a: Arrival<T>, x: T, g: 'c' | 's') {
  return `<div class="rcard" style="--k:${KIND_LOOK[a.kind].color}"><div class="rpic"><img src="art/${a.art}.webp" alt=""></div><div class="rtxt"><div class="rihead">${kindBadge(a.kind)}<b>${a.head ?? KIND_NAME[g][a.kind][0]}</b></div><h2>${a.name}</h2><p class="lead">${a.line}</p>${a.science ? `<p class="sci">${a.science}</p>` : ''}<div class="rpicks">${a.picks.map((p, i) => `<button class="rpk" data-i="${i}"${p.can && !p.can(x) ? ' disabled' : ''}><b>${p.label}</b>${p.gain ? `<span class="gain">+ ${p.gain}</span>` : ''}${p.cost ? `<span class="cost">\u2212 ${p.cost}</span>` : ''}</button>`).join('')}</div></div></div>`;
}
/** Round 153: a card a test tool opened (armsrace.strange), in place of the stop's own. */
let cellForce: Arrival<Deep> | null = null;
/** Round 155: the mouths that grip and tear, seen closing on a bite. */
const GRAB = new Set<string>(['hooks', 'grasp', 'mandible', 'pincer', 'shears', 'gnath']);
/** Round 154: a test tool's card, held back until it asks (armsrace.strangeOpen). */
let held: (() => void) | null = null;
function cellArriveScreen(d: Deep) {
  const a = cellForce ?? cellArrive(d, d.arrive!); if (!a) { d.arrive = null; return; }
  deepShow(arriveHtml(a, d, 'c'), (el) => { el.classList.add('rcardon'); const at = performance.now(); el.querySelectorAll<HTMLButtonElement>('.rpk').forEach((b) => (b.onclick = () => { if (performance.now() - at < 350) return; au.sfx.ui(); const p = a.picks[+b.dataset.i!]; p.do(d); d.arrive = null; cellForce = null; deepHide(); if (a.kind === 'strange') dview!.tell(p.gain, 5, { must: true }) /* round 153: what changed on you, said as you swim off */; })); });
}
function seaArriveScreen(a0?: Arrival<Sim>) {
  const r = sim.run!, n = a0 ? null : r.map!.nodes[r.arrive!], a = a0 ?? seaArrive(sim, n!, seaOf(n!).T.title); if (!a) { r.arrive = undefined; return; }
  $('ev-box').innerHTML = arriveHtml(a, sim, 's'); show('event'); const at = performance.now();
  $('ev-box').querySelectorAll<HTMLButtonElement>('.rpk').forEach((b) => (b.onclick = () => { if (performance.now() - at < 350) return; au.sfx.ui(); const p = a.picks[+b.dataset.i!], had = new Set(live(sim.me.g).map((q) => q.k)); p.do(sim); r.arrive = undefined; for (const q of live(sim.me.g)) if (!had.has(q.k)) scene.kick[q.k] = 20 /* round 160: a part the event grew is lit in its kind's colour for some six seconds, so it can be picked out */; scene.snap(sim) /* round 153: the body an event changed, drawn as it is now */; write(); last = performance.now(); show('play'); if (a.kind === 'strange') { /* round 153: what changed on you, said as you swim off, with a ring round you */ banner(p.label, p.gain, 'answer'); for (const k of [0, 1]) setTimeout(() => mode === 'play' && scene.ring(sim.me.spine[4].x, sim.me.spine[4].y, 150 + 60 * k, '#ffd36e'), 250 + 450 * k); } }));
  point($('ev-box').querySelector('.rpk'));
}
/** The pause menu's map: the whole run, where you are and what is behind you; nothing pressed. */
function mapView() {
  const cell = over === 'deep' && !!deep?.map, R = cell ? deep!.map! : sim.run?.map; if (!R) return; const g = cell ? 'c' : 's';
  $('mv-line').textContent = cell ? 'Your cell’s way from the mat to where its kind gather. Tap or point at a stop to see it.' : 'Your line’s way through the Cambrian, sea by sea, to the last sea. Tap or point at a stop to see it.';
  $('mv-map').innerHTML = mapHtml(R, cell ? cellLook(false) : seaLook(false));  $('mv-legend').innerHTML = legend(g);
  wireMap($('mv-map'), g, R, $('mv-info')); show('mapview');
}
$('mv-back').onclick = () => { au.sfx.ui(); show('pause'); };
/** Round 154 (the stand-in: "add \u201cYour body\u201d to the pause menu and the moult/division screens. It shows the creature large, with every part
 *  labelled and what each part does"): one screen for both games. The Cambrian animal is drawn as it is in play, to be read (draw.ts
 *  LEGIBLE), each part numbered where it sits, in its kind's colour; the cell is drawn by its own painter (DeepView.mini), its parts numbered
 *  round its edge where they stand, its organelles and lodgers listed. */
let bvFrom: Mode = 'pause';
const KIND_WORD: Record<string, string> = { Mouths: 'Mouth', Weapons: 'Weapon', Senses: 'Sense', Movement: 'Movement', Defense: 'Armour', Organs: 'Organ', Gene: 'Gene', Organelle: 'Organelle', Lodger: 'Lodger', Colony: 'Colony', Lost: 'Lost' };
const CELL_COL: Record<string, string> = { Gene: '#ffe45c', Organelle: '#8fe3ff', Lodger: '#7be38f', Colony: '#ffb46a', Lost: '#ff8a7a' };
function bodyBtn(el: HTMLElement) { const b = document.createElement('button'); b.className = 'deepbody'; b.textContent = 'Your body'; b.onclick = (e) => { e.stopPropagation(); au.sfx.ui(); bodyView('deep'); }; el.append(b); }
function bodyView(from: Mode) {
  bvFrom = from; const cv = $<HTMLCanvasElement>('bv-cv'), x = cv.getContext('2d')!, W = cv.width, H = cv.height; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H);
  type Row = { n: number; name: string; kind: string; does: string; lost?: boolean };
  const rows: Row[] = [], mark = (n: number, px: number, py: number, col: string, ax: number, ay: number) => { x.save(); x.strokeStyle = col; x.lineWidth = 3; x.globalAlpha = 0.9; x.beginPath(); x.moveTo(ax, ay); x.lineTo(px, py); x.stroke(); x.globalAlpha = 1; x.fillStyle = col; x.strokeStyle = '#0b1216'; x.lineWidth = 4; x.beginPath(); x.arc(px, py, 19, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#0b1216'; x.font = 'bold 22px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), px, py + 1); x.restore(); };
  const cell = !!deep && (from === 'deep' || over === 'deep');
  if (cell) { const d = deep!, R = 112, C = { x: W * 0.5, y: H * 0.5 }; const v = new DeepView(cv, x); v.spots = []; v.mini(d, d.has, d.lvs, C.x, C.y, d.cells > 1 ? R * 0.8 : R, d.cells, { org: d.org, guests: d.guests }); x.setTransform(1, 0, 0, 1, 0, 0);
    const genes = [...d.has].filter((k) => INVENT[1].some((i) => i.key === k));
    genes.forEach((k, i) => { const I = INVENT[1].find((q) => q.key === k)!, n = rows.length + 1, a = -Math.PI / 2 + (SCAR_AT[k] ?? i * 1.1), ax = C.x + Math.cos(a) * R * 0.95, ay = C.y + Math.sin(a) * R * 0.95; rows.push({ n, name: I.name, kind: 'Gene', does: I.does }); mark(n, C.x + Math.cos(a) * R * 1.45, C.y + Math.sin(a) * R * 1.32, CELL_COL.Gene, ax, ay); });
    for (const o of ORGS) { const lv = d.olv(o.key); if (lv > 0) rows.push({ n: rows.length + 1, name: `${o.name}${lv > 1 ? ` (level ${lv})` : ''}`, kind: 'Organelle', does: o.short }); }
    if (d.guests.includes('spiro')) rows.push({ n: rows.length + 1, name: GUEST.spiro.name, kind: 'Lodger', does: GUEST.spiro.does });
    if (d.cells > 1) rows.push({ n: rows.length + 1, name: `${d.cells} cells together`, kind: 'Colony', does: 'More health, and room for more parts: each cell carries two.' });
    for (const k of d.scars) rows.push({ n: rows.length + 1, name: INVENT[1].find((i) => i.key === k)?.name ?? k, kind: 'Lost', does: 'Taken by an event: a scar where it stood, and it is not offered again this run.', lost: true });
    $('bv-line').textContent = `Your cell: ${genes.length} part${genes.length === 1 ? '' : 's'} worn, room for ${d.room}. Numbers round the edge show where each part stands.`;
  } else { const g = sim.me.g /* round 155 (the stand-in: "make the first-sea painting match what the body screen shows"): the first animal is drawn here as it is in play, its painting */, len = Math.min(W * 0.46 / g.len, 520), pose = { ...straight(g, W * 0.5, H * 0.5, len, 0), amp: 0, legible: true };
    drawBody(x, pose, sim.tier); const spots = partSpots(pose), keys = [...new Set(g.parts.filter((q) => !q.loan).map((q) => q.k))];
    keys.forEach((k) => { const P = PART[k], n = rows.length + 1, col = KIND_COL[P.group] ?? '#fff'; rows.push({ n, name: P.name, kind: P.group, does: P.does }); const at = spots.filter((s) => s.q.k === k);
      at.forEach((s) => { const dx = s.x - W * 0.5, dy = s.y - H * 0.5, m = Math.hypot(dx, dy) || 1, out = 95 + 28 * (n % 3); mark(n, Math.max(26, Math.min(W - 26, s.x + dx / m * out)), Math.max(26, Math.min(H - 26, s.y + dy / m * out * 0.9 + (Math.abs(dy) < 20 ? (n % 2 ? -110 : 110) : 0))), col, s.x, s.y); }); });
    for (const q of g.lost ?? []) rows.push({ n: rows.length + 1, name: PART[q.k]?.name ?? q.k, kind: 'Lost', does: 'Taken by an event: a stump where it stood.', lost: true });
    $('bv-line').textContent = `Your animal in ${sim.T?.title ?? 'this sea'}: ${keys.length} kinds of part. Each is ringed in its kind's colour, in play too.`;
  }
  $('bv-list').innerHTML = rows.map((r) => `<li class="${r.lost ? 'lost' : ''}" style="--k:${KIND_COL[r.kind] ?? CELL_COL[r.kind] ?? '#ddd'}">${r.lost ? '<span class="n">\u2715</span>' : `<span class="n">${r.n}</span>`}<div><b>${r.name}</b><small>${KIND_WORD[r.kind] ?? r.kind}</small></div><span>${r.does}</span></li>`).join('');
  const kinds = cell ? Object.entries(CELL_COL) : Object.entries(KIND_COL); $('bv-key').innerHTML = kinds.map(([k, c]) => `<span style="--k:${c}"><i></i>${KIND_WORD[k] ?? k}</span>`).join('');
  show('bodyview');
}
$('bv-back').onclick = () => { au.sfx.ui(); show(bvFrom); if (bvFrom === 'deep') { dui().hidden = false; } };
$('p-body').onclick = () => { au.sfx.ui(); bodyView('pause'); }; $('sh-body').onclick = () => { au.sfx.ui(); bodyView('shed'); }; $('p-map').onclick = () => { au.sfx.ui(); mapView(); };

/** Round 144: after a division, where the cell drifts next (src/places.ts): who lives there, which genes come, how dangerous it is. */
const dots = (n: number) => `<span class="dots" aria-label="danger ${n} of 3">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(3 - n)}</span>`;
const routeHtml = (d: Deep, next = true) => `<ol class="route">${d.route.map((k, i) => `<li class="${i === d.route.length - 1 ? 'here' : ''}"><img src="art/${PLACES[k].art}.webp" alt=""><span>${PLACES[k].name}</span></li>`).join('')}${next ? '<li class="next"><span>?</span></li>' : ''}${Array.from({ length: Math.max(0, 3 - d.route.length) }, () => '<li class="later"><span></span></li>').join('')}</ol>`;
function placeScreen(d: Deep) {
  /* round 152: a run with a route map chooses on the map: the whole way ahead, and a card for each stop it can go to now */ if (d.map) {
    const R = d.map, offer = mapChoices(R);
    deepShow(`<h2>Where now?</h2><p class="lead">You have divided, and the water carries you on. The whole way ahead is on the map: plan a path to the stops you want. Each stop is a place, and what waits there.</p>${mapHtml(R, cellLook(true))}<div class="places rways">${offer.map((n) => { const P = PLACES[n.key as PlaceKey]; return `<button class="place" data-n="${n.id}" style="--tint:${P.tint};--k:${KIND_LOOK[n.kind].color}"><div class="pp"><img src="art/${P.art}.webp" alt=""></div><em class="rkind">${kindBadge(n.kind)}${KIND_NAME.c[n.kind][0]}</em><b>${P.name}</b><span>${KIND_NAME.c[n.kind][1]}</span>${offerHtml(cellArrive(d, n), n.kind, n.mark)}<em class="risk">${dots(P.danger)}${P.risk}</em><em class="prize">${P.prize}</em></button>`; }).join('')}</div>${legend('c')}`, (el) => {
      el.classList.add('placepick', 'mappick'); const at = performance.now(), go = (n: RNode) => { if (performance.now() - at < 350) return; au.sfx.ui(); d.goNode(n.id); deepHide(); };
      wireMap(el, 'c', R, null, go); el.querySelectorAll<HTMLButtonElement>('.place[data-n]').forEach((b) => { const n = R.nodes[+b.dataset.n!]; b.onclick = () => go(n); b.onpointerenter = b.onfocus = () => { const P = PLACES[n.key as PlaceKey]; readAloud(`${P.name}. ${KIND_NAME.c[n.kind][0]}. ${KIND_NAME.c[n.kind][1]}`); el.querySelector(`.rn[data-n="${n.id}"]`)?.classList.add('lit'); }; b.onpointerleave = b.onblur = () => el.querySelector(`.rn[data-n="${n.id}"]`)?.classList.remove('lit'); });
    }); return; }
  const offer = d.placeOffer!;
  deepShow(`<h2>Where now?</h2><p class="lead">You have divided, and the water carries you on. Choose where: it decides who lives there, which genes you can take, and how dangerous it is. Dangerous water leaves more microfossils.</p>${routeHtml(d)}<div class="places">${offer.map((k) => { const P = PLACES[k]; return `<button class="place" data-p="${k}" style="--tint:${P.tint}"><div class="pp"><img src="art/${P.art}.webp" alt=""></div><b>${P.name}</b><span>${P.line}</span><em class="risk">${dots(P.danger)}${P.risk}</em><em class="prize">${P.prize}</em></button>`; }).join('')}</div>`, (el) => {
    el.classList.add('placepick'); const at = performance.now();
    el.querySelectorAll<HTMLButtonElement>('.place').forEach((b) => { b.onclick = () => { if (performance.now() - at < 350) return; au.sfx.ui(); d.goPlace(b.dataset.p as PlaceKey); deepHide(); }; b.onpointerenter = b.onfocus = () => { const P = PLACES[b.dataset.p as PlaceKey]; readAloud(`${P.name}. ${P.risk} ${P.prize}`); }; });
  });
}

/** Round 144: the Cambrian's purse, what a run left, and what it buys on every new run. */
const purse = () => (meta.purse ??= newPurse());
let fossilsGot = 0, bookAt = new Set<string>();
function boons() { const P = purse(), r = sim.run; for (const p of knownParts(P)) sim.parts.add(p); if (!r) return; /* round 151 */ sim.shutParts = shutPool(P, FOSSIL_BOONS) as Set<PartKey>; sim.shutSeas = shutSeas(P); sim.moultCards = owns(P, 'more:moult') ? 4 : 3; if (owns(P, 'egg')) r.eggs++; if (owns(P, 'dna')) sim.dna += 30; /* round 152: the run's whole route, laid out at its start */ if (!r.map && sim.tier === 0) r.map = seaMap(sim); }
function fossilLine() {
  const P = purse(), next = [...FOSSIL_BOONS.filter((b) => !owns(P, b.key) && boonReady(P, b)).map((b) => ({ name: b.name, cost: b.cost })), ...STARTS.filter((s) => shut(s.id)).map((s) => ({ name: 'Wake ' + s.name, cost: ANIMAL_COST }))].sort((a, b) => a.cost - b.cost)[0];
  return `<div class="mline fos"><small>Left in the rock</small><br><b>${fossilsGot} fossils</b><p>${P.have} to spend in the Fossil record.${next ? ` ${next.name}: ${next.cost}${P.have >= next.cost ? ', and you can buy it now' : ''}.` : ''}</p></div>`;
}

/** Round 144: the Fossil record, the screen between runs: what each game's purse holds, what is open, and what is still shut and how to open it. */
let shopTab: 'camb' | 'cell' = 'camb';
function openShop(from: Mode, tab: 'camb' | 'cell') { before = from; shopTab = tab; shopDraw(); show('shop'); }
function shopDraw() {
  const cell = shopTab === 'cell', P = cell ? cellPurse(cm()) : purse(), list = $('sh-list'); list.innerHTML = '';
  document.querySelectorAll<HTMLElement>('#sh-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === shopTab));
  $('sh-have').innerHTML = `<b>${P.have}</b> ${cell ? 'microfossils' : 'fossils'}`;
  $('sh-line').textContent = cell ? `Every cell run leaves microfossils, a lost one too: more for each division and for deeper water. ${P.all} found in all.` : `Every Cambrian run leaves fossils, a lost one too: more for each sea and for each animal new to your book. ${P.all} found in all.`;
  const group = (title: string, line: string) => { const g = document.createElement('div'); g.className = 'shgroup'; g.innerHTML = `<h3>${title}<span>${line}</span></h3><div class="shcards"></div>`; list.append(g); return g.querySelector('.shcards')!; };
  const card = (into: Element, o: { key: string; name: string; does: string; cost: number; got: boolean; deed?: string; pic: (c: HTMLElement) => void; buy: () => void }) => {
    const c = document.createElement('div'); c.className = 'shcard' + (o.got ? ' got' : ''); c.innerHTML = `<div class="shpic"></div><b>${o.name}</b><p>${o.does}</p>${o.deed && !o.got ? `<p class="deed">Or free: ${o.deed}</p>` : ''}${o.got ? '<span class="owned">Yours</span>' : `<button${P.have < o.cost ? ' disabled' : ''}>${o.cost} ${cell ? 'microfossils' : 'fossils'}</button>`}`;
    o.pic(c.querySelector('.shpic')!); c.querySelector('button')?.addEventListener('click', () => { au.sfx.grow(); o.buy(); keepMeta(); shopDraw(); }); into.append(c); };
  const img = (src: string) => (el: HTMLElement) => { el.innerHTML = `<img src="art/${src}.webp" alt="">`; };
  const glyph = (t: string) => (el: HTMLElement) => { el.innerHTML = `<span class="glyph">${t}</span>`; };
  /* Round 151 (the stand-in: "fossils are spent on a visible unlock tree for each game ... each unlock has a painted card like the moult cards.
     Model it on the best of the genre: the Hades mirror, or Dead Cells' blueprints"): one row a branch, its boons left to right, each opening the
     next; a boon shows its painting, what it does, and Yours, its price, or what must come first. */
  const short = (b?: Boon) => { const t = (b?.name ?? '').replace(/^Known from birth: /, '').replace(/^A new (sea|place): /, ''); return t.charAt(0).toUpperCase() + t.slice(1); };
  const tree = (boons: Boon[], branches: Branch[]) => { const g = document.createElement('div'); g.className = 'shgroup shtree'; g.innerHTML = `<h3>What your ${cell ? 'microfossils' : 'fossils'} open<span>Each row opens left to right: a card opens once the one before it is yours.</span></h3>`; list.append(g);
    for (const br of branches) { const row = document.createElement('div'); row.className = 'shrow'; row.innerHTML = `<div class="lab"><b>${br.name}</b><span>${br.line}</span></div>`; g.append(row);
      boons.filter((b) => b.branch === br.key).forEach((b, i) => { if (i) row.insertAdjacentHTML('beforeend', '<i class="link"></i>'); const got = owns(P, b.key), open = boonReady(P, b), before = boons.find((x) => x.key === b.needs), n = document.createElement('div');
        n.className = 'node' + (got ? ' got' : open ? (P.have >= b.cost ? ' can' : '') : ' shut'); n.dataset.k = b.key; const src = b.art ?? (b.kind === 'place' ? PLACES[b.what as PlaceKey].art : '');
        n.innerHTML = `<div class="art">${src ? `<img src="art/${src}.webp" alt="">` : ''}</div><b>${short(b)}</b><p>${b.does}</p>${got ? '<span class="owned">Yours</span>' : open ? `<button${P.have < b.cost ? ' disabled' : ''}>${b.cost} ${cell ? 'microfossils' : 'fossils'}</button>` : `<span class="after">After ${short(before)}</span>`}`;
        n.querySelector('button')?.addEventListener('click', () => { if (!spend(P, b.key, b.cost)) return; au.sfx.grow(); keepMeta(); shopDraw(); }); row.append(n); }); } };
  if (cell) {
    tree(MICRO_BOONS, MICRO_BRANCHES);
    const m = cm(), a = group('Cells to start as', 'Each opens for good by its deed in the cell stage, or now, for microfossils.');
    for (const s of STRAINS) { if (s.key === 'plain') continue; const price = STRAIN_COST[s.key] ?? 30; card(a, { key: s.key, name: s.name, does: `${s.gift}${s.cost ? ' ' + s.cost : ''}`, cost: price, got: isOpen(m, s.key), deed: s.deed ? `${s.deed.text} (${progress(m, s)} of ${s.deed.n})` : '', pic: (el) => { el.innerHTML = '<canvas width="160" height="160"></canvas>'; const k = el.querySelector('canvas')!; csDeep ??= new Deep(1); drawStrain(k.getContext('2d')!, new DeepView(k, k.getContext('2d')!), s.key, 80, 80, 52, false, false, 0); }, buy: () => { if (spend(P, 'strain:' + s.key, price)) m.open.push(s.key); } }); }
  } else {
    tree(FOSSIL_BOONS, FOSSIL_BRANCHES);
    const a = group('Animals to begin as', 'Each wakes for good by its deed in a run, or now, for fossils.');
    for (const s of STARTS.filter((q) => q.locked)) card(a, { key: s.id, name: s.name, does: s.line, cost: ANIMAL_COST, got: !shut(s.id), deed: DEEDS[s.id] ? `${DEEDS[s.id].text} (${Math.min(done(DEEDS[s.id]), DEEDS[s.id].n)} of ${DEEDS[s.id].n})` : '', pic: (el) => { el.innerHTML = '<canvas width="200" height="120"></canvas>'; const k = el.querySelector('canvas')!, b = BEAST[s.beast]; preload(['a_' + b.id]).then(() => { const x = k.getContext('2d')!; if (shut(s.id)) x.filter = 'grayscale(.85) brightness(.6)'; drawBeast(x, b.id, 100, 60, Math.min(180, 90 / RATIO[b.id]), 0); }); }, buy: () => { if (spend(P, 'start:' + s.id, ANIMAL_COST)) meta.starts!.push(s.id); } });
  }
}
document.querySelectorAll<HTMLButtonElement>('#sh-tabs button').forEach((b) => (b.onclick = () => { shopTab = b.dataset.t as 'camb' | 'cell'; au.sfx.ui(); shopDraw(); }));
$('sh-back').onclick = () => { if (before === 'hub') openHub(hubG()); else if (before === 'cellstart') cellStart(); else if (before === 'start') { cards(); show('start'); } else show(before); };
$('t-fossil').onclick = () => openShop('title', 'camb'); $('s-fossil').onclick = () => openShop('start', 'camb'); $('cs-fossil').onclick = () => openShop('cellstart', 'cell'); $('g-fossil').onclick = () => openShop('grave', 'camb');

/** Round 144: the road through the seas on the fork: every sea of the run as a column of its places, the ones taken lit, the next column the
 *  choice in front of you, and the ones after it still dark (a map, as roguelites show one, of what the line has crossed and has still to). */
function forkRoute() {
  /* round 152: a run with a route map shows it: the whole run, where you are, and the stops you can go to now (each the card below) */ const R = sim.run?.map; if (R) { $('f-route').innerHTML = mapHtml(R, seaLook(true)); wireMap($('f-route'), 's', R, null, (n) => $<HTMLButtonElement>(`#f-ways .way[data-n="${n.id}"]`)?.click()); return; }
  const at = sim.tier, cols = SITES.map((ss, i) => `<li class="${i < at ? 'past' : i === at ? 'here' : i === at + 1 ? 'next' : 'later'}">${ss.map((T, j) => `<i class="${i <= at && sim.sites[i] === j ? 'took' : ''}" title="${T.title}"></i>`).join('')}<span>${i <= at ? SITES[i][sim.sites[i] ?? 0].title : i === at + 1 ? 'Now' : ''}</span></li>`).join('');
  $('f-route').innerHTML = `<ol class="seas">${cols}</ol>`;
}
/** A start screen's seed: "Random run" lit while the box is empty; typing a seed unlights it; pressing it clears the box. */
function seedChip(p: 's' | 'cs') { const r = $(p + '-rand'), i = $<HTMLInputElement>(p + '-code'); const lit = () => r.classList.toggle('on', !cleanSeed(i.value)); i.oninput = () => { i.value = cleanSeed(i.value); lit(); }; r.onclick = () => { i.value = ''; lit(); au.sfx.ui(); }; lit(); }
seedChip('s');
/** The pause menu's line: which game, how hard, and the seed to share. */
function runLine() { const cell = over === 'deep' && deep; $('p-map').hidden = !(cell ? deep!.map : sim.run?.map) /* round 152 */; const how = cell ? (deep!.diffName ?? 'normal') : counted ? LADDER[step].name : diff; $('p-run').innerHTML = `${cell ? 'The cell' : 'The Cambrian'} · ${how[0].toUpperCase() + how.slice(1)}${runSeed() ? ` · Seed <b>${runSeed()}</b>` : ''}`; }
/** Round 165: colourblind-safe colours (Okabe and Ito's palette): meat and plant, danger and safe, and the six kinds of part no longer lean on red
 *  against green. The paintings stay as painted. */
const KIND0 = { ...KIND_COL }, KIND_CB: Record<string, string> = { Mouths: '#e69f00', Weapons: '#d55e00', Senses: '#f0e442', Movement: '#56b4e9', Defense: '#0072b2', Organs: '#cc79a7' };
function colours() { Object.assign(KIND_COL, set.cb ? KIND_CB : KIND0); document.body.classList.toggle('cb', !!set.cb); }
colours();
function textSize() { document.body.style.fontSize = set.ts && set.ts !== 1 ? `calc(clamp(14px, 1.65vh, 22px) * ${set.ts})` : ''; }
textSize();

// ── Round 158: a run's setup on each start screen (body plan or shape, heat, the daily run), the heat screen, and the codex ──
/* The stand-in: "Start of a run, for each game: pick the starting form, a difficulty or 'heat' setting with named modifiers, and a seed or
 * daily option. The title menu offers Cell, Cambrian and Campaign, plus Settings and a Codex of parts and creatures you have discovered."
 * The rung (the ladder) is still picked as before; heat rides on top of it. src/heat.ts has the data. */
const hm = (g: Game): HeatMeta => (g === 's' ? (meta.heat158 ??= newHeatMeta()) : (cm().heat158 ??= newHeatMeta()));
const winsOf = (g: Game) => (g === 's' ? meta.wins + (meta.lines ?? []).filter((l) => l.won).length : cm().wins);
const daily158: Record<Game, boolean> = { c: false, s: false };
/** The heat modifiers a run of this game starts with: the day's two on a daily run, else the player's own once heat is open. */
const heatOn = (g: Game): string[] => (daily158[g] ? dailyHeat(g, dailyCode()) : [...(heatOpen(winsOf(g)) ? hm(g).on.filter((k) => HEATS[g].some((h) => h.key === k)) : []), ...(MODS[g].some((m) => m.key === hm(g).mod) ? [hm(g).mod!] : []) /* round 165: the run modifier, open from the first run */]);
/** Round 165: the starting kit chosen (the free one if the chosen one is not owned), and what it puts on at a run's start. */
const kitNow = (g: Game) => { const own = kitsOwned(g, g === 's' ? purse() : cellPurse(cm())), k = hm(g).kit; return KITS[g].find((x) => x.key === (k && own.includes(k) ? k : own[0]))!; };
const planNow = () => { const k = meta.plan158 ?? 'plain'; return plansOwned(purse()).includes(k) ? k : 'plain'; };
const formNow = (): CellForm => { const k = cm().form158 ?? 'round'; return shapesOwned(cellPurse(cm())).includes(k) ? k : 'round'; };
const planList = (g: Game) => g === 's' ? SEA_PLANS.map((p) => ({ key: p.key, name: p.name, does: p.does, own: plansOwned(purse()).includes(p.key), cost: p.cost, art: p.cost ? `mt_bp_${p.key}` : '' })) : CELL_START_FORMS.map((f) => ({ key: f.key as string, name: CELL_FORM[f.key].name, does: CELL_FORM[f.key].does, own: shapesOwned(cellPurse(cm())).includes(f.key), cost: f.cost, art: f.cost ? `mt_cf_${f.key}` : '' }));
/** The start screen's one line for the run's setup: what is chosen, and the button to the setup screen. */
function setupDraw(g: Game) {
  const box = $(g === 's' ? 's-setup' : 'cs-setup'), on = heatOn(g), H = heatOf(g, on), cur = planList(g).find((p) => p.key === (g === 's' ? planNow() : formNow()))!;
  box.innerHTML = `<button class="su-open"><span><small>${g === 's' ? 'Body plan' : 'Shape'}</small><b>${cur.name}</b></span><span><small>Heat</small><b class="${H ? 'hot' : ''}">${heatOpen(winsOf(g)) || daily158[g] ? H : 'locked'}</b></span><span><small>Kit</small><b>${kitNow(g).name}</b></span><span><small>Modifier</small><b>${MODS[g].find((x) => on.includes(x.key))?.name ?? 'none'}</b></span><span><small>Daily</small><b>${daily158[g] ? dailyCode() : 'off'}</b></span><em>Set up the run</em></button>`;
  box.querySelector<HTMLButtonElement>('.su-open')!.onclick = () => { au.sfx.ui(); heatScreen(g); };
}
/** The run's setup screen (the stand-in: "pick the starting form, a difficulty or 'heat' setting with named modifiers, and a seed or daily
 *  option"): the body plans or shapes (bought ones lit, the rest locked with their price), today's run, and every heat modifier as a card. */
function heatScreen(g: Game) {
  const m = hm(g), fos = g === 's' ? 'fossils' : 'microfossils', draw = () => { const on = heatOn(g), H = heatOf(g, on), open = heatOpen(winsOf(g)), day = dailyCode(), rec = m.daily?.[day], cur = g === 's' ? planNow() : formNow();
    $('ht-body').innerHTML = `<h2>Set up the run <small>${g === 's' ? 'The Cambrian' : 'The cell'}</small></h2>`
      + `<h3>${g === 's' ? 'Body plan' : 'Shape'} <small>${g === 's' ? 'what your first animal grows into when its body becomes yours' : 'what your cell begins as; a division can still change it'}</small></h3><div class="ht-plans">${planList(g).map((p) => `<button class="ht-plan${p.key === cur ? ' on' : ''}${p.own ? '' : ' shut'}" data-p="${p.key}">${p.art ? `<img src="art/${p.art}.webp" alt="">` : `<span class="ht-plain">${g === 's' ? 'As found' : 'Round'}</span>`}<b>${p.name}</b><small>${p.own ? p.does : `Locked: ${p.cost} ${fos} in the Fossil record`}</small></button>`).join('')}</div>`
      /* round 165 (the stand-in: "Starting body plans and starting kits unlock there, so a new run begins with a real choice. Each stage needs at least
       * one run modifier you choose before starting"): the kit, and one run modifier, open from the first run */
      + `<h3>Starting kit <small>${g === 's' ? 'a part your first animal is born with' : 'a gene your cell begins with'}</small></h3><div class="ht-plans ht-kits">${KITS[g].map((k) => { const own = kitsOwned(g, g === 's' ? purse() : cellPurse(cm())).includes(k.key); return `<button class="ht-kit${k.key === kitNow(g).key ? ' on' : ''}${own ? '' : ' shut'}" data-k="${k.key}"><img src="art/${k.art}.webp" alt=""><b>${k.name}</b><small>${own ? k.does : `Locked: ${k.cost} ${fos} in the Fossil record`}</small></button>`; }).join('')}</div>`
      + `<h3>Run modifier <small>${daily158[g] ? 'not on today\u2019s run: everyone plays it the same' : 'one at a time: each gives something and takes something'}</small></h3><div class="ht-mods${daily158[g] ? ' off' : ''}"><button class="ht-mod${m.mod ? '' : ' on'}" data-m=""${daily158[g] ? ' disabled' : ''}><b>None</b><span class="gv">The water as it is.</span></button>${MODS[g].map((x) => `<button class="ht-mod${m.mod === x.key ? ' on' : ''}" data-m="${x.key}"${daily158[g] ? ' disabled' : ''}><b>${x.name}</b><span class="gv">+ ${x.gives}</span><span class="tk">\u2212 ${x.takes}</span></button>`).join('')}</div>`
      + `<h3>Today\u2019s run <small>one seed for everyone today, and two heat modifiers it sets</small></h3><button class="ht-daily${daily158[g] ? ' on' : ''}"><b>${day}</b><span>${HEATS[g].filter((h) => dailyHeat(g, day).includes(h.key)).map((h) => h.name).join(' + ')}</span><em>${daily158[g] ? 'On: tap to play your own run' : 'Off: tap to play today\u2019s run'}</em>${rec ? `<small>${rec.won ? 'Won today' : 'Not won yet today'}</small>` : ''}</button>`
      + `<h3>Heat <small>${open ? `each point pays a tenth more ${fos}, on top of the rung you chose` : 'opens once you have won a run'}</small></h3><div class="ht-list${open && !daily158[g] ? '' : ' off'}">${HEATS[g].map((h) => `<button class="ht${on.includes(h.key) ? ' on' : ''}" data-h="${h.key}"${open && !daily158[g] ? '' : ' disabled'}><span class="ht-n">${h.heat}</span><b>${h.name}</b><small>${h.does}</small></button>`).join('')}</div>`
      + `<div class="ht-foot"><b class="ht-sum">Heat ${H}</b><span>${H ? `+${H * 10}% ${fos}` : 'No heat: the rung as it is.'}${m.best >= 0 ? ` \u00b7 Best won: heat ${m.best}` : ''}</span><button id="ht-none"${open && !daily158[g] ? '' : ' disabled'}>No heat</button><button id="ht-done" class="main">Done</button></div>`;
    const q = (sel: string) => $('ht-body').querySelectorAll<HTMLButtonElement>(sel);
    q('.ht-plan').forEach((b) => (b.onclick = () => { au.sfx.ui(); if (b.classList.contains('shut')) return; if (g === 's') meta.plan158 = b.dataset.p; else cm().form158 = b.dataset.p as CellForm; keepMeta(); draw(); }));
    q('.ht-kit').forEach((b) => (b.onclick = () => { au.sfx.ui(); if (b.classList.contains('shut')) return; m.kit = b.dataset.k; keepMeta(); draw(); }));
    q('.ht-mod').forEach((b) => (b.onclick = () => { au.sfx.ui(); m.mod = b.dataset.m || undefined; keepMeta(); draw(); }));
    q('.ht').forEach((b) => (b.onclick = () => { const k = b.dataset.h!; m.on = on.includes(k) ? on.filter((x) => x !== k) : [...on, k]; keepMeta(); au.sfx.ui(); draw(); }));
    q('.ht-daily')[0].onclick = () => { daily158[g] = !daily158[g]; const i = $<HTMLInputElement>(g === 's' ? 's-code' : 'cs-code'); i.value = daily158[g] ? day : ''; i.disabled = daily158[g]; i.dispatchEvent(new Event('input')); au.sfx.ui(); draw(); };
    $('ht-none').onclick = () => { m.on = []; keepMeta(); au.sfx.ui(); draw(); }; $('ht-done').onclick = () => { $('heat158').hidden = true; au.sfx.ui(); setupDraw(g); }; };
  draw(); $('heat158').hidden = false;
}
/** What a finished run says about its heat and the day (on both end screens), and the record it leaves. */
function heatEnd(g: Game, keys: string[] | undefined, won: boolean, code: string) {
  const H = heatOf(g, keys ?? []), m = hm(g); if (won && H > m.best) m.best = H; const daily = isDaily(code);
  if (daily) { const d = ((m.daily ??= {})[code] ??= { best: 0, won: false }); if (won) { d.won = true; d.best = Math.max(d.best, H); } }
  keepMeta(); if (!H && !daily) return '';
  return `<div class="mline heat158"><small>${daily ? `The daily run, ${code}` : 'Heat'}</small><br><b>Heat ${H}</b><p>${H ? `${HEATS[g].filter((h) => keys!.includes(h.key)).map((h) => h.name).join(', ')}. ${g === 's' ? 'Fossils' : 'Microfossils'} +${H * 10}%.` : 'No heat.'}${won && H && H >= m.best ? ' Your best heat won yet.' : ''}</p></div>`;
}
/** Every part grown and gene carried, kept for the codex. */
function seen158(g: Game, keys: Iterable<string>) { const m = g === 's' ? meta : cm(), s = new Set(m.seen158 ?? []); for (const k of keys) s.add(k); m.seen158 = [...s]; keepMeta(); }
let logTab: 'a' | 'c' | 'p' = 'a';
/** The codex's other two pages: the cells of the cell stage, and the parts (the animals' and the cell's), each found or not yet. */
function codexPage(t: 'c' | 'p') {
  const box = $('l-list'); box.innerHTML = '';
  if (t === 'c') { const art: Record<string, string> = { prey: 'cl_prey', alga: 'cl_alga', foram: 'cl_foram', amoeba: 'cl_amoeba', didi: 'cl_didi' }, met = cm().runs > 0, all = Object.entries(SOURCE).filter(([, s]) => s);
    $('l-count').textContent = met ? `${all.length} cells` : 'Play the cell stage to meet them'; const row = document.createElement('div'); row.className = 'cx-grid'; box.append(row);
    for (const [kind, src] of all) { const d = document.createElement('div'); d.className = 'cx' + (met ? '' : ' unknown'); d.innerHTML = `<img src="art/${art[kind] ?? 'cl_prey'}.webp" alt=""><div><b>${met ? `<i>${src!.name}</i>` : 'Not met yet'}</b><small>${met ? `Eat ${src!.n} for each gene: ${src!.gives.map((p) => src!.what[p]).join(', then ')}.` : ''}</small></div>`; row.append(d); }
    return; }
  const metB = new Set(Object.keys(book)), seenS = new Set([...(meta.seen158 ?? []), ...BEASTS.filter((b) => metB.has(b.id)).flatMap((b) => b.parts), ...knownParts(purse())]), seenC = new Set(cm().seen158 ?? []);
  const sea = PARTS.filter((p) => !p.key.startsWith('_')), cell = INVENT[1], n = sea.filter((p) => seenS.has(p.key)).length + cell.filter((c) => seenC.has(c.key)).length; $('l-count').textContent = `${n} of ${sea.length + cell.length} parts`;
  const shelf = (title: string, items0: { k: string; name: string; does: string; art: string; got: boolean }[]) => { const items = [...items0.filter((i) => i.got), ...items0.filter((i) => !i.got)] /* found first */; const h = document.createElement('h3'); h.innerHTML = `<b>${title}</b> <span>${items.filter((i) => i.got).length} of ${items.length}</span>`; box.append(h); const row = document.createElement('div'); row.className = 'cx-grid'; box.append(row);
    for (const i of items) { const d = document.createElement('div'); d.className = 'cx' + (i.got ? '' : ' unknown'); d.innerHTML = `<img src="art/${i.art}.webp" alt="" onerror="this.style.visibility='hidden'"><div><b>${i.got ? i.name : 'Not found yet'}</b><small>${i.got ? i.does : ''}</small></div>`; row.append(d); } };
  shelf('The animals\u2019 parts', sea.map((p) => ({ k: p.key, name: p.name, does: p.does, art: 'pk_' + p.key, got: seenS.has(p.key) })));
  shelf('The cell\u2019s genes', cell.map((c) => ({ k: c.key, name: c.name, does: c.does ?? '', art: 'pc_' + c.key, got: seenC.has(c.key) })));
  /* round 165 (the stand-in: "a Codex of parts and families found so far"): a family is found when every part it needs has been found; its card
   * says what it does and what it costs, and names the parts */
  const famShelf = (stage: 'sea' | 'cell', title: string, seen: Set<string>, name: (k: string) => string) => { const fs = FAMILIES.filter((f) => f.stage === stage), got = (f: Family) => f.need.every((n) => n.some((k) => seen.has(k)));
    const h = document.createElement('h3'); h.innerHTML = `<b>${title}</b> <span>${fs.filter(got).length} of ${fs.length}</span>`; box.append(h); const row = document.createElement('div'); row.className = 'cx-grid fam165'; box.append(row);
    for (const f of [...fs.filter(got), ...fs.filter((x) => !got(x))]) { const d = document.createElement('div'); d.className = 'cx' + (got(f) ? '' : ' unknown'); d.innerHTML = `<span class="famglyph">${f.name.charAt(0)}</span><div><b>${got(f) ? f.name : 'Not found yet'}</b><small>${got(f) ? `${f.does} <em>${f.cost}</em>` : ''}</small><small class="needs">${f.need.map((n) => n.map(name).join(' or ')).join(' + ')}${f.frame ? `, on a ${f.frame} body` : ''}</small></div>`; row.append(d); } };
  famShelf('sea', 'Families of parts: the animals', seenS, (k) => PART[k as PartKey]?.name ?? k); famShelf('cell', 'Families of genes: the cell', seenC, (k) => INVENT[1].find((i) => i.key === k)?.name ?? k);
  /* round 167: the synergies, each listed once it has formed in a run */ { const got = new Set(cm().syn167 ?? []), on = ORG as Record<string, { name: string }>, h = document.createElement('h3'); h.innerHTML = `<b>Synergies: what you build inside, with what you wear</b> <span>${SYNERGIES.filter((y) => got.has(y.key)).length} of ${SYNERGIES.length}</span>`; box.append(h); const row = document.createElement('div'); row.className = 'cx-grid fam165'; box.append(row);
    for (const y of [...SYNERGIES.filter((x) => got.has(x.key)), ...SYNERGIES.filter((x) => !got.has(x.key))]) { const d = document.createElement('div'), ok = got.has(y.key); d.className = 'cx' + (ok ? '' : ' unknown'); d.innerHTML = `<span class="famglyph" style="color:${SYN_COL[y.key]}">${ok ? '\u2726' : '?'}</span><div><b>${ok ? y.name : 'Not found yet'}</b><small>${ok ? `${y.does} <em>${y.look}</em>` : 'Build an organelle that works with a part you wear.'}</small>${ok ? `<small class="needs">${y.org[1] > 1 ? y.org[1] + ' ' : ''}${on[y.org[0]]?.name ?? y.org[0]} + ${y.part.map((k) => INVENT[1].find((i) => i.key === k)?.name ?? k).join(' or ')}</small>` : ''}</div>`; row.append(d); } }
  /* round 168: the Cambrian's synergies, an organ inside with a part outside, each listed once it has formed in a run */ { const got = new Set(meta.syn168 ?? []), h = document.createElement('h3'); h.innerHTML = `<b>Synergies: the animals’ organs, with what they wear</b> <span>${SEA_SYNERGIES.filter((y) => got.has(y.key)).length} of ${SEA_SYNERGIES.length}</span>`; box.append(h); const row = document.createElement('div'); row.className = 'cx-grid fam165'; box.append(row);
    for (const y of [...SEA_SYNERGIES.filter((x) => got.has(x.key)), ...SEA_SYNERGIES.filter((x) => !got.has(x.key))]) { const d = document.createElement('div'), ok = got.has(y.key); d.className = 'cx' + (ok ? '' : ' unknown'); d.innerHTML = `<span class="famglyph" style="color:${SYN_COL[y.key]}">${ok ? '\u2726' : '?'}</span><div><b>${ok ? y.name : 'Not found yet'}</b><small>${ok ? `${y.does} <em>${y.look}</em>` : 'Grow an organ that works with a part you wear.'}</small>${ok ? `<small class="needs">${PART[y.org as PartKey]?.name ?? y.org} + ${y.part.map((k) => PART[k as PartKey]?.name ?? k).join(' or ')}</small>` : ''}</div>`; row.append(d); } }
}
document.querySelectorAll<HTMLButtonElement>('#l-tabs button').forEach((b) => (b.onclick = () => { logTab = b.dataset.t as 'a' | 'c' | 'p'; au.sfx.ui(); openLog(before); }));
/** Round 158: what the start screen chose, put on a new Cambrian run: the body plan (the first animal grows into it when its body becomes
 *  yours), heat on a counted run (one egg fewer under A thin clutch; no quiet corners on the map under No quiet corners). Not on a line come
 *  up from the cell: its body comes from the cell's shape. */
function start158() {
  if (!cellRoad) { const P = SEA_PLAN[planNow()]; if (P.moves.length) for (const b of [sim.me, ...sim.brood]) if (b.g.first) b.g.grow0 = [...P.moves]; }
  const r = sim.run; if (!r) return; r.plan = planNow(); r.heat = heatOn('s'); if (r.heat.includes('clutch')) r.eggs = Math.max(1, r.eggs - 1);
  if (r.heat.includes('nocalm') && r.map) for (const n of r.map.nodes) if (n.kind === 'calm') { n.kind = 'danger'; n.sub = 'hunted'; }
  /* round 165: the starting kit (a line come up from the cell brings its own parts instead) */ if (!cellRoad && !noKit) { graft(sim, kitNow('s').part as PartKey); sim.me.hp = sim.me.st.hp; }
}
