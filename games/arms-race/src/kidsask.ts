/**
 * The cell stage's questions on the children's Mudpuppy tablets (Collins, Dec 22 2026: "Yes, The Cell earns Mudpuppy coins, the same way
 * the other Learning Lab games do"). A tablet game pays only a right answer, so the cell stage now asks: ONE question at each division
 * card, where the game is already paused, never in a chase. Only under `?kids` (src/kids.ts sets it up); nothing here runs for anyone else.
 *
 * What is asked is what that go just taught, said again on the card first (the part the child took by eating, what it does, where its
 * genes came from, the food vacuole, splitting in two, the big hunter), or, between those, a Mudpuppy School question from the tablet
 * (science, and the maths and reading the child is behind on). Nothing is asked before it was taught. The question and each choice are
 * read aloud, the choice's button lit while it is read (the children of four and five cannot read; a picture question for them shows
 * three cells). One guess: a miss lights the right answer, says why, and the child taps it once to go on (or it goes on by itself).
 * "I don't know yet" is on every question and is a miss said kindly. Every answer goes to the tablet (`MudpuppyTablet.cellAnswer` /
 * `cellSchoolAnswer`, mudpuppy-tablet kiosk/CellStage.kt), which records it for the child's school and pays a right one as a Learning
 * Lab game does (one coin, or the school's pay for a child set up in Mudpuppy School). A wrong answer takes nothing he has in the game.
 *
 * The log (`[cell] ask ...`, `[cell] answered ...`) says what was asked, the choices, the right one's number and how it went.
 */
import { hushRead, clipsFor } from './read';
import { sayRead } from './audio';
import type { Deep, DeepEv, DeepPart, Kind } from './deep';
import { DeepView } from './deepdraw';

interface Bridge {
  cellAnswer?(skill: string, curr: string, q: string, right: boolean, dontKnow: boolean, choices: number, what: string): number;
  cellSchool?(): string;
  cellSchoolAnswer?(key: string, choice: string): string;
  /** Dec 23 2026 (kiosk/CellStage.kt): a line in Mudpuppy's own voice, never Android's (false: his voice cannot be had now), whether one
   *  is still being said, and stop. */
  cellSay?(text: string): boolean;
  cellSaying?(): boolean;
  cellHush?(): void;
}
const tablet = (): Bridge | undefined => (window as unknown as { MudpuppyTablet?: Bridge }).MudpuppyTablet;
const log = (line: string) => console.log('[cell] ' + line);

/** What a part is, said to a child (the game's own `science` lines are for grown-ups). */
export const PART: Partial<Record<DeepPart, { name: string; fact: string; does: string; pic: boolean }>> = {
  cilia: { name: 'cilia', fact: 'Cilia are tiny hairs all around a cell. They beat like oars, so the cell can swim and turn at once.', does: 'Beat like tiny oars, to swim and turn', pic: true },
  whip: { name: 'a whip', fact: 'A whip is one long hair at the back of a cell. It beats and pushes the cell along fast, like a tail.', does: 'Push the cell along, like a tail does', pic: true },
  eyespot: { name: 'an eyespot', fact: 'An eyespot is a red spot that senses light, so the cell knows which way is bright.', does: 'Sense which way the light is coming', pic: true },
  vacuole: { name: 'a water pump', fact: 'A water pump squirts out the water that leaks into a cell, so the cell does not burst.', does: 'Pump out water so it does not burst', pic: false },
  shell: { name: 'a cell wall', fact: 'A cell wall is a hard coat a cell builds outside its skin, so bites hurt it less.', does: 'Keep the cell safe from hard bites', pic: true },
  pseudo: { name: 'false feet', fact: 'False feet: the cell pours itself out in arms and wraps them around its food.', does: 'Reach out and wrap around the food', pic: true },
  darts: { name: 'darts', fact: 'Darts are poison threads a cell shoots at the cells it hunts.', does: 'Shoot poison at the cells it hunts', pic: false },
  mouth: { name: 'a mouth', fact: 'A mouth is one place on the cell where all its food goes in.', does: 'Let all the food in at one place', pic: false },
  /* round 45: the new either/or parts */
  tricho: { name: 'spring threads', fact: 'Spring threads are tiny threads packed under the skin. When a hunter bites, they shoot out and push it away.', does: 'Push a biter away', pic: false },
  rays: { name: 'sticky rays', fact: 'Sticky rays are long stiff spikes all around a cell. Food that touches them sticks.', does: 'Catch food that touches them', pic: true },
  veil: { name: 'a feeding veil', fact: 'A feeding veil is a thin sheet a cell throws over a bigger cell, to melt it with juice and eat it.', does: 'Melt a bigger cell to eat it', pic: false },
  taste: { name: 'a sense of taste', fact: 'Feelers let a cell taste the water, so it can find food it cannot see.', does: 'Taste the water to find food', pic: true },
};
/** Parts that look plainly different from each other in a small picture: the other two pictures of a picture question. */
const LOOKS: DeepPart[] = ['cilia', 'whip', 'shell', 'eyespot', 'pseudo', 'rays', 'taste'];
const MANY: Partial<Record<Kind, string>> = { prey: 'Paramecia', alga: 'Euglenas', foram: 'Forams', amoeba: 'Amoebas', didi: 'Didinia' };

/** nuc (round 47): a picture of a cell's inside instead of a part: 'two' nuclei (copied, ready to split), 'none', or 'food' (one nucleus, two food bags). */
export interface Choice { label: string; spoken: string; part?: DeepPart; nuc?: 'two' | 'none' | 'food' }
/** One of the page's own questions. curr: the Mudpuppy School item it practises (the backend's curriculum); q: its stable key. */
export interface Own { kind: 'own'; key: string; skill: string; curr: string; teach: string; text: string; choices: Choice[]; right: number; why: string; what: string }
interface School { kind: 'school'; key: string; item: string; text: string; spoken: string; readChoices: boolean; choices: { id: string; label: string; spoken: string }[] }
type Q = Own | School;

/** What this go taught, from the game's own events (src/kids.ts hands them over as they happen). */
interface Taught { parts: { k: DeepPart; from: Kind }[]; vacuole: boolean; hunter: boolean; divided: boolean; /** round 47: he saw his nucleus copy itself */ copied?: boolean }
let taught: Taught = { parts: [], vacuole: false, hunter: false, divided: false, copied: false };
let age = 0, kid = '', lastOwn = false, lastKey = '', goN = 0;
const askedAt = new Set<string>();

/** Per child: how many times each own question was answered right, and the ones missed (asked again at a later division until right). */
interface Mem { right: Record<string, number>; missed: string[] }
const memKey = () => `arms-race.kids.ask.${kid || 'child'}`;
const mem = (): Mem => { try { const m = JSON.parse(localStorage.getItem(memKey()) ?? '{}'); return { right: m.right ?? {}, missed: m.missed ?? [] }; } catch { return { right: {}, missed: [] }; } };
const keep = (m: Mem) => { try { localStorage.setItem(memKey(), JSON.stringify(m)); } catch { /* storage off: this visit only */ } };

export function setUp(a: number, name: string) {
  age = a; kid = name;
  const css = document.createElement('style');
  css.textContent = `#kask { position: fixed; inset: 0; z-index: 90; display: flex; align-items: center; justify-content: center; padding: 2vh 4vw 12vh; background: rgba(2, 8, 10, .95); color: #e8dcc0; font-family: Georgia, serif; touch-action: manipulation; }
    #kask .card { width: min(900px, 92vw); display: flex; flex-direction: column; align-items: center; gap: .55em; text-align: center; }
    #kask .who { font-size: 15px; letter-spacing: .12em; text-transform: uppercase; color: #9fdc8a; }
    #kask .teach { font-size: 20px; line-height: 1.35; max-width: 46em; opacity: .92; }
    #kask .q { font-size: 27px; font-weight: 600; line-height: 1.2; }
    #kask .row { display: flex; gap: 14px; justify-content: center; width: 100%; }
    #kask .row button { flex: 1 1 0; max-width: 270px; min-height: 84px; padding: 10px 12px; border-radius: 16px; border: 3px solid #4f7f6e; background: #10313a; color: #f4ecd6; font: 600 20px Georgia, serif; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; text-align: center; }
    #kask .row button canvas { width: 132px; height: 132px; border-radius: 12px; }
    #kask .row button.lit { border-color: #6fc8ff; box-shadow: 0 0 0 4px rgba(111, 200, 255, .45); }
    #kask .row button.right { border-color: #7be07b; background: #1d5a2c; animation: kaskp 0.9s ease-in-out infinite; }
    #kask .row button.wrong { border-color: #777; opacity: .55; }
    #kask .dk { min-height: 52px; padding: 8px 22px; border-radius: 26px; border: 2px solid #8a8070; background: #1c2224; color: #e8dcc0; font: 18px Georgia, serif; }
    #kask .dk.lit { border-color: #6fc8ff; box-shadow: 0 0 0 4px rgba(111, 200, 255, .45); }
    #kask .why { min-height: 2.8em; font-size: 20px; line-height: 1.35; color: #ffe9a8; max-width: 44em; }
    #kask .coin { display: flex; justify-content: center; margin-top: 6px; align-items: center; gap: 8px; font: 700 26px Georgia, serif; color: #ffd75e; }
    #kask .coin i { width: 30px; height: 30px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #fff2a8, #e0a820 60%, #9a6a10); box-shadow: 0 0 12px #ffd75e; }
    @keyframes kaskp { 50% { transform: scale(1.05); } }`;
  document.head.appendChild(css);
  // The division card (src/main.ts fitScreen): "The cell divides: N of 4". The game waits there; the question comes first.
  new MutationObserver(look).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });
  // For a walk (DevTools on the emulator, a headless check): what an event taught, handed over by hand. Only under ?kids.
  (window as unknown as { armsraceKids?: unknown }).armsraceKids = { heard, taught: () => taught };
}

/** A new go at the cell stage: nothing of it is taught yet. */
export function newGo(n: number) { goN = n; taught = { parts: [], vacuole: false, hunter: false, divided: false, copied: false }; }

/** One of the game's events: what it taught the child. */
export function heard(e: DeepEv) {
  if (e.k === 'gene' && e.lv === 1 && PART[e.part] && !taught.parts.some((p) => p.k === e.part)) taught.parts.push({ k: e.part, from: e.from });
  else if (e.k === 'vacuole') taught.vacuole = true;
  else if (e.k === 'loom') taught.hunter = true;
  else if (e.k === 'copy') taught.copied = true;
}

function look() {
  const ui = document.getElementById('deep-ui'); if (!ui || ui.hidden || document.getElementById('kask')) return;
  const m = /The cell divides: (\d+) of (\d+)/.exec(ui.querySelector('h2')?.textContent ?? ''); if (!m) return;
  const at = `${goN}:${m[1]}`; if (askedAt.has(at)) return; askedAt.add(at);
  taught.divided = true;
  const d = (window as unknown as { armsrace?: { deep: Deep | null } }).armsrace?.deep ?? null;
  const q = pick(); if (q) show(q, d, Number(m[1]));
}

// ── Which question ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

const shuffle = <T>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** Three choices with the right one somewhere; the right answer is never the only longest one (a child learns that tell). */
function three(right: Choice, others: Choice[]): { choices: Choice[]; right: number } {
  let wrong = shuffle([...others]).slice(0, 2);
  const longest = (c: Choice[]) => Math.max(...c.map((x) => x.label.length));
  if (right.label.length > longest(wrong)) { const long = [...others].sort((a, b) => b.label.length - a.label.length)[0]; if (long && !wrong.includes(long)) wrong = [long, wrong[0]]; }
  const choices = shuffle([right, ...wrong]);
  return { choices, right: choices.indexOf(right) };
}
const SAY_PIC = ['this one', 'this one', 'or this one'];

/** Every own question this go can ask, the newest teaching first. Exported for the test (tests/kidsask.ts). */
export function ownQuestions(t: Taught, older: boolean): Own[] {
  const out: Own[] = [];
  /* Round 47 (Collins: "Where's the learning? ... build the first piece of it into the play"): he watched his own nucleus grow, stretch
   * and pinch in two before his cell split (deepdraw.ts nuclei()). The first question asks about what he saw. Young: which picture is
   * ready to split; older: what a cell copies first. */
  if (t.copied) {
    const teach = 'Before a cell splits, it copies its nucleus. The nucleus holds the cell\'s instructions, and each new cell needs one. You saw yours turn into two!';
    if (!older) {
      const { choices, right } = three({ label: '', spoken: '', nuc: 'two' }, [{ label: '', spoken: '', nuc: 'none' }, { label: '', spoken: '', nuc: 'food' }]); choices.forEach((c, i) => { c.spoken = SAY_PIC[i]; });
      out.push({ kind: 'own', key: 'nucleus-copy', skill: 'science.cell-division', curr: 'sci.6.cells', teach, text: 'Which cell is ready to split in two?', choices, right, why: 'This one. It has copied its nucleus, so each new cell gets one.', what: 'copying the nucleus' });
    } else {
      const { choices, right } = three({ label: 'Its nucleus, for each new cell', spoken: 'its nucleus, for each new cell' }, [{ label: 'Its food, so each new cell is full', spoken: 'its food, so each new cell is full' }, { label: 'Its skin, so it can grow a new one', spoken: 'its skin, so it can grow a new one' }, { label: 'Nothing: it just tears in half', spoken: 'nothing: it just tears in half' }]);
      out.push({ kind: 'own', key: 'nucleus-copy', skill: 'science.cell-division', curr: 'sci.6.cells', teach, text: 'What does a cell copy before it splits in two?', choices, right, why: 'Its nucleus. The nucleus holds the instructions, so each new cell needs its own.', what: 'copying the nucleus' });
    }
  }
  for (const { k, from } of [...t.parts].reverse()) {
    const p = PART[k]!, many = MANY[from] ?? 'cells';
    const teach = `You ate ${many}, and their genes gave you ${p.name}. ${p.fact}`;
    if (p.pic && !older) {
      const r = { label: '', spoken: '', part: k }, others = LOOKS.filter((x) => x !== k).map((x) => ({ label: '', spoken: '', part: x }));
      const { choices, right } = three(r, others); choices.forEach((c, i) => { c.spoken = SAY_PIC[i]; });
      out.push({ kind: 'own', key: `part:${k}`, skill: 'science.cell-parts', curr: 'sci.6.cells', teach, text: `Which cell has ${p.name}?`, choices, right, why: `This one has ${p.name}. ${p.fact}`, what: `knowing ${p.name}` });
    } else {
      const r = { label: p.does, spoken: p.does }, others = (Object.keys(PART) as DeepPart[]).filter((x) => x !== k).map((x) => ({ label: PART[x]!.does, spoken: PART[x]!.does }));
      const { choices, right } = three(r, others);
      out.push({ kind: 'own', key: `does:${k}`, skill: 'science.cell-parts', curr: 'sci.6.cells', teach, text: `What ${/^(a|an) /.test(p.name) ? 'does' : 'do'} ${p.name} do for a cell?`, choices, right, why: p.fact, what: `knowing ${p.name}` });
    }
  }
  if (t.parts.length) {
    const { k, from } = t.parts[t.parts.length - 1], p = PART[k]!, many = MANY[from] ?? 'cells';
    const r = { label: `Genes from the ${many} I ate`, spoken: `genes from the ${many} I ate` };
    const { choices, right } = three(r, [{ label: 'A present from the sunlight', spoken: 'a present from the sunlight' }, { label: 'The grains of sand at the very bottom', spoken: 'the grains of sand at the very bottom' }, { label: 'The bubbles rising in the warm water', spoken: 'the bubbles rising in the warm water' }]);
    out.push({ kind: 'own', key: 'genes-from-food', skill: 'science.genes', curr: 'sci.8.genetics', teach: `You got ${p.name} by eating ${many}. Cells really can take genes from what they eat, and the genes build new parts.`, text: `Where did your ${p.name.replace(/^(a|an) /, '')} come from?`, choices, right, why: `From the genes of the ${many} you ate. Cells can take genes from what they eat.`, what: 'genes from food' });
  }
  if (t.hunter) {
    const { choices, right } = three({ label: 'Other cells, swallowed whole', spoken: 'other cells, swallowed whole' }, [{ label: 'Little stones from the sea floor', spoken: 'little stones from the sea floor' }, { label: 'Only the sunshine and the air', spoken: 'only the sunshine and the air' }, { label: 'Nothing at all, ever', spoken: 'nothing at all, ever' }]);
    out.push({ kind: 'own', key: 'didinium-eats', skill: 'science.food-chains', curr: 'sci.3.food-chains', teach: 'That big cell coming at you was a hunter. Hunters like Didinium swallow other cells whole.', text: 'What does the big hunter eat?', choices, right, why: 'A Didinium eats other cells. It swallows them whole.', what: 'the big hunter' });
  }
  if (t.vacuole) {
    const { choices, right } = three({ label: 'Into a bag inside the cell', spoken: 'into a bag inside the cell' }, [{ label: 'Straight out the other side', spoken: 'straight out the other side' }, { label: 'Up into the sky above', spoken: 'up into the sky above' }, { label: 'Back into the water at once', spoken: 'back into the water at once' }]);
    out.push({ kind: 'own', key: 'food-vacuole', skill: 'science.cell-eating', curr: 'sci.6.cells', teach: 'When you swallow food, it goes into a bag inside you, a food vacuole. It feeds you only once it is digested.', text: 'Where does food go when a cell swallows it?', choices, right, why: 'Into a bag inside the cell, a food vacuole, where it is digested.', what: 'the food vacuole' });
  }
  if (t.divided) {
    const { choices, right } = three({ label: 'It splits into two', spoken: 'it splits into two' }, [{ label: 'It lays a little egg', spoken: 'it lays a little egg' }, { label: 'It plants a seed', spoken: 'it plants a seed' }, { label: 'It builds a nest first', spoken: 'it builds a nest first' }]);
    out.push({ kind: 'own', key: 'divide', skill: 'science.cell-division', curr: 'sci.6.cells', teach: 'You split in two! Each half is a new cell, a daughter cell. That is how one cell makes a new one.', text: 'How does a cell make a new cell?', choices, right, why: 'It splits into two. Each half is a new cell.', what: 'how cells divide' });
  }
  return out;
}

function pick(): Q | null {
  const m = mem(), own = ownQuestions(taught, age >= 6).filter((q) => q.key !== lastKey);
  const known = (k: string) => (m.right[k] ?? 0) >= 2;
  const missed = own.find((q) => m.missed.includes(q.key));
  const fresh = own.find((q) => !(q.key in m.right) && !m.missed.includes(q.key));
  const school = (): School | null => { try { if (!canSay()) return null; const s = tablet()?.cellSchool?.(); if (!s) return null; const j = JSON.parse(s); return { kind: 'school', ...j }; } catch { return null; } };
  // A miss first (it comes back until it is right), then what this go taught that he has never answered; a School question every
  // other time; then anything taught that he does not know yet; then a School question; then a review.
  if (missed) return missed;
  if (fresh) return fresh;
  if (lastOwn) { const s = school(); if (s) return s; }
  const unknown = own.find((q) => !known(q.key)); if (unknown) return unknown;
  const s = school(); if (s) return s;
  return own.sort((a, b) => (m.right[a.key] ?? 0) - (m.right[b.key] ?? 0))[0] ?? null;
}

// ── Reading aloud ────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/* Dec 23 2026 (Collins: "whatever you used for audio is fucking awful and obviously a computer talking, we have way better on rfab"):
 * never the computer's voice. The page's own questions are read by the game's narrator, from files made for every sentence they can
 * have (tools/art/voice.cjs --read collects them all from ownQuestions). A Mudpuppy School question is the tablet's (any words, any
 * numbers), so Mudpuppy says it in his own voice (MudpuppyTablet.cellSay); a tablet without that does not get School questions here. */
let reading = 0;
/** The narrator reads it; resolves when it has been said (or at once, muted, or when it has no file). */
function speak(text: string): Promise<void> {
  return new Promise((done) => { let over = false; const end = () => { if (over) return; over = true; clearTimeout(t); setTimeout(done, 150); }; const t = setTimeout(end, Math.max(4000, text.length * 120)); sayRead(clipsFor(text), end); });
}
const canSay = () => typeof tablet()?.cellSay === 'function';
/** Mudpuppy says it (a School question): resolves when he has finished, or at once if his voice cannot be had. */
function mudpuppy(text: string): Promise<void> {
  return new Promise((done) => {
    let ok = false; try { ok = !!tablet()?.cellSay?.(text); } catch { /* bridge gone */ } if (!ok) { done(); return; }
    const until = performance.now() + Math.max(5000, text.length * 120) + 8000;
    const wait = () => { let on = false; try { on = !!tablet()?.cellSaying?.(); } catch { /* none */ } if (on && performance.now() < until) setTimeout(wait, 120); else setTimeout(done, 150); };
    setTimeout(wait, 300);
  });
}
const hush = () => { reading++; hushRead(); try { tablet()?.cellHush?.(); } catch { /* none */ } };

// ── The card ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

function show(q: Q, d: Deep | null, div: number) {
  const el = document.createElement('div'); el.id = 'kask';
  const choices = q.kind === 'own' ? q.choices : q.choices.map((c) => ({ label: c.label, spoken: c.spoken }) as Choice);
  const teach = q.kind === 'own' ? q.teach : `A question from Mudpuppy School${q.item ? `: ${q.item.replace(/[.?!]+$/, '')}` : ''}`;
  el.innerHTML = `<div class="card"><div class="who">Before your daughter cell: a question</div><div class="teach"></div><div class="q"></div><div class="row"></div><button class="dk">I don't know yet</button><div class="why"></div></div>`;
  (el.querySelector('.teach') as HTMLElement).textContent = teach;
  (el.querySelector('.q') as HTMLElement).textContent = q.text;
  const row = el.querySelector('.row') as HTMLElement, dk = el.querySelector('.dk') as HTMLButtonElement, why = el.querySelector('.why') as HTMLElement;
  const btns = choices.map((c) => {
    const b = document.createElement('button');
    if (c.part) { const cv = document.createElement('canvas'); cv.width = cv.height = 132; b.append(cv); picture(cv, d, c.part); } else if (c.nuc) { const cv = document.createElement('canvas'); cv.width = cv.height = 132; b.append(cv); inside(cv, c.nuc); } else b.textContent = c.label;
    row.append(b); return b;
  });
  document.body.append(el);
  const shownAt = performance.now(), young = age > 0 ? age <= 6 : true;
  let done = false, heardAll = !young;
  const rightIx = q.kind === 'own' ? q.right : -1;
  log(`ask ${q.kind} ${q.key} at division ${div}: '${q.text}' [${choices.map((c) => c.part ?? (c.nuc ? 'nucleus:' + c.nuc : c.label)).join(' / ')}]${q.kind === 'own' ? ` right #${q.right + 1}` : ''}`);

  // Read it all: the teaching, the question, then each choice with its button lit, then "I don't know yet" lit. The page's own question
  // by the narrator, a School question by Mudpuppy himself, every line of it.
  const say = q.kind === 'own' ? speak : mudpuppy;
  const run = ++reading;
  const lit = (i: number) => { btns.forEach((b, j) => b.classList.toggle('lit', j === i)); dk.classList.toggle('lit', i === -2); };
  (async () => {
    if (run !== reading) return; await say(q.kind === 'own' ? q.teach : 'A question from Mudpuppy School.');
    if (run !== reading) return; await say(q.kind === 'own' ? q.text : q.spoken || q.text);
    if (q.kind === 'own' || q.readChoices) for (let i = 0; i < choices.length; i++) { if (run !== reading) return; lit(i); await say(choices[i].spoken || choices[i].label); }
    if (run !== reading) return; lit(-2); await say("Or tap: I don't know yet."); if (run === reading) lit(-1);
    heardAll = true;
  })();
  // A young child's answer is taken once it was read to him (25 s at most); every child's after the first second (a finger already down).
  const open = () => !done && performance.now() - shownAt > 1000 && (heardAll || performance.now() - shownAt > 25_000);

  const close = () => { hush(); el.remove(); };
  const finish = (right: boolean, dontKnow: boolean, ix: number, verdict?: { rightIx: number; answer: string; speak: string[]; coins: number }) => {
    done = true; hush(); lit(-1);
    let coins = 0, rIx = rightIx;
    if (q.kind === 'own') {
      try { coins = tablet()?.cellAnswer?.(q.skill, q.curr, q.key, right, dontKnow, choices.length, q.what) ?? 0; } catch { /* not on a tablet */ }
      const m = mem(); if (right) { m.right[q.key] = (m.right[q.key] ?? 0) + 1; m.missed = m.missed.filter((k) => k !== q.key); } else if (!m.missed.includes(q.key)) m.missed.push(q.key); keep(m);
      lastOwn = true;
    } else { coins = verdict?.coins ?? 0; rIx = verdict?.rightIx ?? -1; lastOwn = false; }
    lastKey = q.key;
    log(`answered ${right ? 'right' : dontKnow ? "I don't know yet" : `wrong (#${ix + 1})`}: ${q.key}${coins > 0 ? `, +${coins} coin` : ''}`);
    btns.forEach((b, j) => { if (j === rIx) b.classList.add('right'); else if (j === ix) b.classList.add('wrong'); });
    dk.style.visibility = 'hidden';
    if (right) {
      why.innerHTML = `<div>Right!</div>${coins > 0 ? `<div class="coin"><i></i>+${coins} coin${coins === 1 ? '' : 's'}</div>` : ''}`;
      void say(['Yes! That is right!', 'Right!', 'You got it!'][Math.floor(Math.random() * 3)]);
      // It goes by itself (a tap to close it would land on the division card under it once it is gone).
      setTimeout(close, 2600);
      return;
    }
    // A miss: what is right, said and written, and he taps it himself to go on (or it goes on by itself after 14 s).
    const line = q.kind === 'own' ? q.why : [verdict?.answer ? `The answer: ${verdict.answer}.` : '', ...(verdict?.speak ?? [])].filter(Boolean).join(' ');
    why.textContent = line;
    const kind = dontKnow ? ["That's okay! Now you will know.", 'Good to say so!', "No problem. Let's learn it."][Math.floor(Math.random() * 3)] : 'Not that one.';
    const run2 = ++reading;
    (async () => { await say(`${kind} ${line}`); if (run2 === reading && rIx >= 0) await say('Tap the right one.'); })();
    const go = () => { clearTimeout(auto); log(`did the right one: ${q.key}`); close(); };
    const auto = setTimeout(close, 14_000);
    if (rIx >= 0) { const b = btns[rIx], at = performance.now(); b.onclick = () => { if (performance.now() - at > 700) go(); }; } else setTimeout(close, 4000);
  };

  btns.forEach((b, i) => { b.onclick = () => {
    if (!open()) return;
    if (q.kind === 'own') finish(i === q.right, false, i);
    else { const v = schoolVerdict(q, q.choices[i].id); if (v) finish(v.right, false, i, v); else close(); }
  }; });
  dk.onclick = () => {
    if (!open()) return;
    if (q.kind === 'own') finish(false, true, -1);
    else { const v = schoolVerdict(q, ''); if (v) finish(false, true, -1, v); else close(); }
  };
}

function schoolVerdict(q: School, choice: string): { right: boolean; rightIx: number; answer: string; speak: string[]; coins: number } | null {
  try {
    const s = tablet()?.cellSchoolAnswer?.(q.key, choice); if (!s) return null;
    const j = JSON.parse(s);
    return { right: !!j.right, rightIx: q.choices.findIndex((c) => c.id === j.rightId), answer: j.answer ?? '', speak: j.speak ?? [], coins: Number(j.coins) || 0 };
  } catch { return null; }
}

/** Round 47: a cell's inside, drawn plainly and big: its nucleus (or two, or none) and food bags, on the same water. */
function inside(cv: HTMLCanvasElement, k: 'two' | 'none' | 'food') {
  const x = cv.getContext('2d')!, w = cv.width, c = w / 2, R = 46, g = x.createRadialGradient(c, c, 0, c, c, w * 0.7);
  g.addColorStop(0, '#1a5a64'); g.addColorStop(1, '#04161d'); x.fillStyle = g; x.fillRect(0, 0, w, w);
  const cg = x.createRadialGradient(c - R * 0.3, c - R * 0.35, R * 0.1, c, c, R); cg.addColorStop(0, 'rgba(200,250,245,.6)'); cg.addColorStop(1, 'rgba(90,170,190,.5)'); x.fillStyle = cg; x.beginPath(); x.arc(c, c, R, 0, Math.PI * 2); x.fill(); x.strokeStyle = 'rgba(235,255,255,.95)'; x.lineWidth = 3; x.stroke();
  const nuc = (nx: number, r: number) => { const ng = x.createRadialGradient(nx - r * 0.3, c - r * 0.3, 0, nx, c, r); ng.addColorStop(0, '#d8ccff'); ng.addColorStop(1, '#6a56bd'); x.fillStyle = ng; x.beginPath(); x.arc(nx, c, r, 0, Math.PI * 2); x.fill(); };
  const bag = (bx: number, by: number) => { x.fillStyle = 'rgba(255,206,96,.85)'; x.beginPath(); x.arc(bx, by, 9, 0, Math.PI * 2); x.fill(); x.strokeStyle = 'rgba(255,240,200,.9)'; x.lineWidth = 1.5; x.stroke(); };
  if (k === 'two') { nuc(c - R * 0.42, 13); nuc(c + R * 0.42, 13); }
  else if (k === 'food') { nuc(c - R * 0.05, 16); bag(c + R * 0.5, c - R * 0.3); bag(c + R * 0.45, c + R * 0.38); }
}
/** A small picture of a cell with one part, as the division card draws its parts (DeepView.mini), on the same water. */
function picture(cv: HTMLCanvasElement, d: Deep | null, k: DeepPart) {
  const x = cv.getContext('2d')!, w = cv.width, g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w * 0.7);
  g.addColorStop(0, '#1a5a64'); g.addColorStop(1, '#04161d'); x.fillStyle = g; x.fillRect(0, 0, w, w);
  try { if (d) { new DeepView(cv, x).mini(d, new Set([k]), { [k]: 1 }, w / 2, w / 2, 38); return; } } catch { /* the drawing changed: the plain cell below */ }
  x.fillStyle = '#9fdc8a'; x.beginPath(); x.arc(w / 2, w / 2, 30, 0, Math.PI * 2); x.fill();
}
