/** Jan 2 2027 (the stand-in: "whether prey growing shells really changes how you hunt"). Measured on 9fceb62d: a pilot that kept biting a shelled
 *  prey's head took it from 14 to 4.1 health in 8 s, one that went round to its tail after the first bite to 3.7: the same hunt, a little slower.
 *  Now a shell turns a bite from the front and the prey clamps shut with its shell to you: biting the head gets nowhere, going round to the tail
 *  kills it. A mouth that cracks still gets through. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedRun } from '../src/seed';
import { newRun, opened } from '../src/run';
import { newGenome, oval, Sim } from '../src/sim';

const hunt = (pilot: 'head' | 'tail') => {
  seedRun('SHELLS'); const s = new Sim(oval(newGenome('arrow'), 2), 'normal', 0, newRun(1, opened([]))); s.run!.draft = null; s.run!.owed = []; s.toSea(1); s.run!.draft = null; s.npcs = [];
  const me = s.me, n = s.spawn('kunmingella', me.x + 220, me.y); n.len = me.len * 0.7; n.hard = n.wears.shell = true; n.quick = false; n.max = n.hp = 14; n.a = Math.PI; me.a = 0; s.lay(n);
  let tail = false, glances = 0, dead = -1;
  for (let i = 0; i < 60 * 8 && dead < 0; i++) {
    s.terrorIn = 1e9; s.nextEvent = 1e9; s.fork = null; s.shed = null; s.mate = null; s.lurkers = []; me.hp = me.st.hp; s.npcs = s.npcs.filter((q) => !q.b.hunts);
    const k = tail ? -0.8 : 0.45, tx = n.x + Math.cos(n.a) * n.len * k, ty = n.y + Math.sin(n.a) * n.len * k, d = Math.hypot(tx - me.x, ty - me.y) || 1;
    s.step(1 / 60, { dx: (tx - me.x) / d, dy: (ty - me.y) / d, dash: false, shock: false });
    for (const e of s.evs as { k: string; by?: string }[]) { if (e.k === 'bite' && e.by === 'you' && pilot === 'tail') tail = true; if (e.k === 'glance') glances++; } s.evs = [];
    if (n.hp <= 0) dead = s.time;
  }
  return { hp: Math.max(0, n.hp), glances, dead };
};

test('a shell turns bites on the head, and going round to the tail is how you kill it', () => {
  const head = hunt('head'), tail = hunt('tail');
  assert.ok(head.glances >= 3, `the shell turned the head-on bites: ${JSON.stringify(head)}`);
  assert.ok(head.hp > 10, `eight seconds of biting its head barely marks it: ${JSON.stringify(head)}`);
  assert.ok(tail.dead > 0, `a pilot that goes round to the tail kills it inside eight seconds: ${JSON.stringify(tail)}`);
});

/** Jan 2 2027, round 8 (Immunity rebuilt): on 9fceb62d a prey of the Immunity answer took 73% of a sting, so a venom hunter stung and waited (dead in 3.3 s).
 *  Now one that carries it shakes the sting off: no health lost to it, half a second of shaking, then it bolts. */
test('an immune prey shakes off a sting: the poison takes nothing, and it bolts', () => {
  seedRun('IMMUNE'); const s = new Sim(oval(newGenome('arrow'), 2), 'normal', 0, newRun(1, opened([]))); s.run!.draft = null; s.run!.owed = []; s.toSea(1); s.run!.draft = null; s.npcs = []; s.answers.hardy = 1;
  const me = s.me, n = s.spawn('kunmingella', me.x + 500, me.y); n.hard = n.quick = n.spiny = false; n.immune = true; n.max = n.hp = 8; s.lay(n); n.poison = 3.4;
  let shrugs = 0, fled = false;
  for (let i = 0; i < 60 * 3; i++) { s.terrorIn = 1e9; s.nextEvent = 1e9; s.fork = null; s.shed = null; s.mate = null; s.lurkers = []; me.hp = me.st.hp; s.step(1 / 60, { dx: 0, dy: 0, dash: false, shock: false }); for (const e of s.evs as { k: string }[]) if (e.k === 'shrug') shrugs++; s.evs = []; if (n.state === 'flee') fled = true; }
  assert.equal(n.hp, 8, 'the sting took nothing'); assert.equal(shrugs, 1, 'it was seen shaking it off'); assert.ok(fled, 'it bolted');
});

/** Jan 2 2027, round 9 (thorns rebuilt): on 9fceb62d a mouth kept on a thorned prey's head killed it in 6 s and lost no health (a jab of 1, scaled by the sea,
 *  was over the player's health, so "never the last of you" spared every one). Now the thorned front stops the bite and costs a fifth of you a jab; the side gets in. */
const thorned = (side: boolean) => {
  seedRun('THORNS'); const s = new Sim(oval(newGenome('arrow'), 2), 'normal', 0, newRun(1, opened([]))); s.run!.draft = null; s.run!.owed = []; s.toSea(1); s.run!.draft = null; s.npcs = [];
  const me = s.me, n = s.spawn('kunmingella', me.x + 220, me.y); n.len = me.len * 0.7; n.hard = n.wears.shell = n.quick = false; n.spiny = n.wears.thorn = true; n.max = n.hp = 10; n.a = Math.PI; me.a = 0; s.lay(n);
  let lost = 0, dead = false; const full = me.st.hp;
  for (let i = 0; i < 60 * 8 && !dead; i++) {
    s.terrorIn = 1e9; s.nextEvent = 1e9; s.fork = null; s.shed = null; s.mate = null; s.lurkers = []; s.npcs = s.npcs.filter((q) => !q.b.hunts);
    const off = side ? n.len * 0.55 : 0, k = side ? 0 : 0.45, tx = n.x + Math.cos(n.a) * n.len * k - Math.sin(n.a) * off, ty = n.y + Math.sin(n.a) * n.len * k + Math.cos(n.a) * off, d = Math.hypot(tx - me.x, ty - me.y) || 1, was = me.hp;
    s.step(1 / 60, { dx: (tx - me.x) / d, dy: (ty - me.y) / d, dash: false, shock: false }); s.evs = []; lost += Math.max(0, was - me.hp); me.hp = full; if (n.hp <= 0) dead = true;
  }
  return { lost, dead, hp: n.hp };
};
test('thorns stop a bite on the front and hurt; coming in from the side kills it unhurt', () => {
  const front = thorned(false), side = thorned(true);
  assert.ok(!front.dead && front.lost >= 3, 'eight seconds on its thorned head: no kill, and the thorns cost you: ' + JSON.stringify(front));
  assert.ok(side.dead && side.lost === 0, 'from the side it dies, and you are not hurt: ' + JSON.stringify(side));
});

/** Jan 2 2027, round 10 (the hunters' answers change how you survive). Better aim: on 9fceb62d a dash straight away from a crouching hunter was never caught
 *  (12 s, six seeds), so the answer was only a number. Now a hunter that carries it leads its leap to where you are going and stays on you while you are
 *  ahead of it: a straight run is caught in about 2 s; a hard turn to the side just as its red line goes solid gets out of its path. */
const aimed = (pilot: 'straight' | 'late') => {
  seedRun('AIM1'); const s = new Sim(oval(newGenome('arrow'), 2), 'normal', 0, newRun(1, opened([]))); s.run!.draft = null; s.run!.owed = []; s.toSea(1); s.run!.draft = null; s.npcs = []; s.answers.aim = 1;
  const me = s.me, n = s.spawn('lyrarapax', me.x + 330, me.y); n.len = me.len * 1.3; n.aims = true; n.a = Math.PI; n.state = 'hunt'; n.t = 5; s.lay(n);
  let first = -1, breakT = 0, sideA = 0; const t0 = s.time, full = me.st.hp;
  for (let i = 0; i < 60 * 4; i++) {
    s.terrorIn = 1e9; s.nextEvent = 1e9; s.fork = null; s.shed = null; s.mate = null; s.lurkers = []; s.npcs = s.npcs.filter((q) => q === n); s.clearTo = -1; n.hp = n.max;
    const ax = me.x - n.x, ay = me.y - n.y, d = Math.hypot(ax, ay) || 1; let dx = 0, dy = 0, dash = false;
    if (n.state === 'coil' && n.t <= 0.5 && breakT <= s.time) { breakT = s.time + 0.55; sideA = Math.atan2(ay, ax) + (pilot === 'straight' ? 0 : -1.3); }
    if (breakT > s.time) { dx = Math.cos(sideA); dy = Math.sin(sideA); dash = true; } else if (n.state !== 'coil' && n.state !== 'lunge') { const k = d > 420 ? -0.3 : 0.18; dx = ax / d * k; dy = ay / d * k; }
    s.step(1 / 60, { dx, dy, dash, shock: false });
    for (const e of s.evs as { k: string; b?: string }[]) if (e.k === 'hurt' && e.b === 'lyrarapax' && first < 0) first = s.time - t0; s.evs = []; me.hp = full;
  }
  return first;
};
test('better aim: a straight dash away is run down; a late turn to the side gets clear', () => {
  const straight = aimed('straight'), late = aimed('late');
  assert.ok(straight > 0 && straight < 3, 'dashing straight away is caught within 3 s: ' + straight);
  assert.equal(late, -1, 'turning hard as the line goes solid is not bitten in 4 s: ' + late);
});

/** Crushing jaws: on 9fceb62d it only took a fifth off what armour stops. Now a bite from a hunter that carries it cannot be blocked (no glance, no shell
 *  snapping shut), and shows a crack on you; only your flinch can still save you, and running away is untouched. */
test('crushing jaws bite through armour: standing on your defences does not hold', () => {
  seedRun('CR1'); const s = new Sim(oval(newGenome('arrow'), 2), 'normal', 0, newRun(1, opened([]))); s.run!.draft = null; s.run!.owed = []; s.toSea(1); s.run!.draft = null; s.npcs = []; s.answers.crack = 1;
  const me = s.me; me.st.valve = 1; me.st.flinch = 0; me.st.hp = me.hp = 40 /* round 11: enough to live through a lunge, now that no warning hit saves a life with eggs to spare */;
  const n = s.spawn('lyrarapax', me.x + 260, me.y); n.len = me.len * 1.3; n.crush = true; n.a = Math.PI; n.state = 'hunt'; n.t = 5; s.lay(n);
  let hits = 0, crunches = 0, blocks = 0; const full = me.st.hp;
  for (let i = 0; i < 60 * 12; i++) {
    s.terrorIn = 1e9; s.nextEvent = 1e9; s.fork = null; s.shed = null; s.mate = null; s.lurkers = []; s.npcs = s.npcs.filter((q) => q === n); s.clearTo = -1; n.hp = n.max;
    s.step(1 / 60, { dx: 0, dy: 0, dash: false, shock: false });
    for (const e of s.evs as { k: string; b?: string }[]) { if (e.k === 'hurt' && e.b === 'lyrarapax') hits++; if (e.k === 'crunch') crunches++; if (e.k === 'block') blocks++; } s.evs = []; me.hp = full;
  }
  assert.ok(hits >= 2, 'its bites land through the shell: ' + hits); assert.equal(blocks, 0, 'none was blocked'); assert.ok(crunches >= hits, 'each showed the crunch');
});

/** Jan 2 2027, round 12 (the player's counter-move): a cracking mouth splits a shell the sea grew at the first bite (a blow, and the prey reels), and it stays soft.
 *  Held in place head on for 3 s: Mandibles took 3.0 of 14, hooks 0.2 (they glance). On 9fceb62d it was 1.4 against 1.3: the mouth hardly mattered. */
const counterBite = (mouth: 'mandible' | 'hooks') => {
  seedRun('SP1'); const s = new Sim(oval(newGenome('arrow'), 2), 'normal', 0, newRun(1, opened([]))); s.run!.draft = null; s.run!.owed = []; s.toSea(1); s.run!.draft = null; s.npcs = []; s.answers.shell = 1;
  const g = JSON.parse(JSON.stringify(s.me.g)); g.parts = g.parts.filter((q: { k: string }) => !['hooks', 'mandible', 'gnath', 'cone', 'rasp', 'probo'].includes(q.k)); g.parts.push({ k: mouth, s: 0, side: 0, size: 1, rot: 0 }); s.hatch(g);
  const me = s.me, n = s.spawn('kunmingella', me.x + 220, me.y); n.len = me.len * 0.7; n.hard = n.wears.shell = true; n.quick = n.spiny = n.wears.thorn = false; n.max = n.hp = 14; n.a = Math.PI; me.a = 0; s.lay(n);
  let splits = 0; const full = me.st.hp;
  for (let i = 0; i < 60 * 3; i++) {
    n.vx = n.vy = 0; n.state = 'calm'; n.a = Math.PI; s.terrorIn = 1e9; s.nextEvent = 1e9; s.fork = null; s.shed = null; s.mate = null; s.lurkers = []; s.npcs = s.npcs.filter((q) => !q.b.hunts);
    const tx = n.x + Math.cos(n.a) * n.len * 0.45, ty = n.y + Math.sin(n.a) * n.len * 0.45, d = Math.hypot(tx - me.x, ty - me.y) || 1;
    s.step(1 / 60, { dx: (tx - me.x) / d, dy: (ty - me.y) / d, dash: false, shock: false }); for (const e of s.evs as { k: string }[]) if (e.k === 'split') splits++; s.evs = []; me.hp = full;
  }
  return { took: 14 - n.hp, splits, shell: n.wears.shell };
};
test('a cracking mouth splits the sea\'s shell for good and out-bites a mouth that glances', () => {
  const m = counterBite('mandible'), h = counterBite('hooks');
  assert.equal(m.splits, 1, 'split once'); assert.equal(m.shell, false, 'the shell is gone'); assert.equal(h.splits, 0, 'hooks do not split it');
  assert.ok(m.took > h.took * 5, 'mandibles out-bite hooks on a shelled front: ' + JSON.stringify({ m, h }));
});
