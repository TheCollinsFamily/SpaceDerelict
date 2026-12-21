/**
 * The deep past: the two stages before the Cambrian. No drawing and no browser in here (deepdraw.ts draws it), so tests can play it.
 *   0  First life (4,000 million years ago, by one idea of it): a bubble of fat with RNA inside, in a warm pore of a vent chimney.
 *      Parasite strands copy themselves off you; neighbor bubbles with more RNA swell and take your fat. Three divisions, an
 *      invention at each, and then the crossing: a purple bacterium swallowed that stays alive inside, the first mitochondrion.
 *   1  The cell: what that merger made. Cilia, whips, darts and shells; hunting cells; and anything eaten may stay and become an
 *      organ. Until now every daughter is a copy (mitosis). After four divisions a cell of your own kind comes near, and the way out is
 *      to fuse with it: half of each, mixed (meiosis and fertilisation), the first sex. From then on a line calls a mate.
 * Much of this is speculation, and says so: nobody knows how life began. The cells of stage 1 are modern stand-ins: the fossils of
 * single cells this old show little more than outlines.
 */
import type { OriginKey } from './origins';
export type Stage = 0 | 1;
export type DeepPart = 'copy' | 'motor' | 'wall' | 'dna' | 'pump' | 'pili' | 'sense' | 'toxin' | 'cilia' | 'whip' | 'pseudo' | 'eyespot' | 'vacuole' | 'darts' | 'shell' | 'mouth' | 'colony';
/** What lives inside: mitochondria, chloroplasts, and a spirochete that stayed. */
export type Guest = 'mito' | 'chloro' | 'spiro';
export interface Invention { key: DeepPart; name: string; does: string; science: string; guess?: boolean; /** An upgrade: the level it brings its organelle to. */ lv?: number }
const I = (key: DeepPart, name: string, does: string, science: string, guess = false): Invention => ({ key, name, does, science, guess });
export const INVENT: Record<Stage, Invention[]> = {
  0: [
    I('copy', 'A copying ribozyme', 'Every letter you take in counts half again.', 'A strand of RNA that copies RNA has been made in the lab, though none copies itself whole yet. The first one may have been the first gene.', true),
    I('motor', 'A rotary motor', 'A spinning tail: you swim twice as fast.', 'The bacterial flagellum is a true rotary motor, turning up to some 100,000 times a minute on a flow of protons.'),
    I('wall', 'A wall', 'Parasite strands can no longer stick, and you can take more heat.', 'Almost every bacterium has a wall outside its membrane. Penicillin works by stopping it being built.'),
    I('dna', 'Write it in DNA', 'Heat hurts you half as much, and parasites take half as much.', 'DNA is RNA with one oxygen taken off, and the change makes it far harder to break. Life seems to have started with RNA and moved its genes over.', true),
    I('pump', 'A proton pump', 'Warm water feeds you instead of hurting you.', 'Every living cell makes its energy from a difference of protons across a membrane. In alkaline vents that difference was there for free: perhaps that is where it was learnt.', true),
    I('pili', 'Grappling hairs', 'Dash farther, and get your breath back sooner.', 'Many bacteria throw out a hair, grip, and pull it back in, so that they jerk along a surface. It is called twitching.'),
    I('sense', 'A chemical sense', 'Arrows show you the nearest food.', 'E. coli swims straight while things get better and tumbles when they get worse. It is enough to find food.'),
    I('toxin', 'A poison of your own', 'What touches you is hurt: parasites die, rivals shrink.', 'Bacteria make bacteriocins, poisons for their own close relatives, the ones that want what they want.'),
  ],
  1: [
    I('cilia', 'Cilia', 'Rows of beating hairs all round you: you turn on the spot and swim faster.', 'A Paramecium has thousands, beating in waves like wind over grass. Your windpipe is lined with the same.'),
    I('whip', 'A whip', 'One long beating flagellum: the fastest a cell can go.', 'Not the bacterial motor: a different whip, bent from inside by protein motors. Your sperm swim with one.'),
    I('pseudo', 'False feet', 'You can flow round cells as big as you and swallow them.', 'An amoeba pours itself out in arms and wraps its food. Swallowing whole is what the merger made possible.'),
    I('eyespot', 'An eyespot', 'You see much farther, and you feel where the light is.', 'Euglena has a red spot that shades a light sensor as it spins, and steers toward the sun.'),
    I('vacuole', 'A water pump', 'You heal by yourself.', 'Fresh water floods into a cell. A contractile vacuole fills and empties every few seconds, so the cell does not burst.'),
    I('darts', 'Darts', 'You fire poison threads at what is ahead.', 'Some ciliates fire harpoons out of their skin, toxicysts, and Didinium paralyses a Paramecium with them before swallowing it whole.'),
    I('shell', 'A shell', 'Bites on you do half.', 'Foraminifera build shells of chalk and glued sand grains. The pyramids of Giza are built of their skeletons.'),
    I('mouth', 'A mouth', 'Everything you eat counts for more.', 'Ciliates have a fixed mouth, the cytostome, with a funnel of cilia sweeping food into it.'),
  ],
};
/** Round 35: each organelle of the cell can be made more intricate twice, never bigger. Each level is a real structure, drawn, with its
 *  science. An upgrade takes no new room. */
const U = (key: DeepPart, lv: number, name: string, does: string, science: string, guess = false): Invention => ({ key, name, does, science, guess, lv });
export const UPGRADE: Partial<Record<DeepPart, [Invention, Invention]>> = {
  cilia: [U('cilia', 2, 'Cilia beating in waves', 'Faster still.', 'Each cilium stands on a basal body, and each beats a moment after its neighbour, so waves run over the cell like wind over grass: metachronal waves.'),
    U('cilia', 3, 'Cirri: cilia fused into legs', 'Faster still, and you turn quicker.', 'Euplotes fuses tufts of cilia into stiff cirri and walks on them over the bottom, like a tiny many-legged animal.')],
  whip: [U('whip', 2, 'Inside the whip: nine pairs and two', 'Faster.', 'Cut a whip across and there are nine pairs of tubes round two in the middle. Dynein motors walk along them and bend it. Your sperm and the cilia in your windpipe are built the same way.'),
    U('whip', 3, 'Hairs on the whip', 'Faster still.', 'Some algae grow stiff hairs, mastigonemes, along their whip. They turn the push around, so the whip in front pulls the cell along.')],
  pseudo: [U('pseudo', 2, 'A skeleton that builds itself', 'You can swallow bigger things.', 'Threads of actin grow at the front edge and push it out, and myosin squeezes the back forward. Your white blood cells crawl the same way.'),
    U('pseudo', 3, 'Lysosomes', 'Everything you swallow counts for more.', 'Small sacs of digestive enzymes fuse with each food vacuole and break the meal down inside you.')],
  eyespot: [U('eyespot', 2, 'A light sensor beside the spot', 'You see farther.', 'The red spot is only a shade. The sensor beside it is made of rhodopsin, the same family of protein your own eyes see with.'),
    U('eyespot', 3, 'An eye in one cell', 'You see much farther.', 'Warnowiid dinoflagellates grow an ocelloid: a lens, a cornea-like layer and a dark retina-like cup, in a single cell. What it watches is not known.', true)],
  vacuole: [U('vacuole', 2, 'Collecting canals', 'You heal faster.', 'In Paramecium a star of canals gathers water from all over the cell and feeds it into the vacuole, which squeezes it out.'),
    U('vacuole', 3, 'A second pump', 'You heal faster still.', 'A Paramecium has two water pumps, one near each end, taking turns.')],
  darts: [U('darts', 2, 'Loaded and docked', 'Your darts reload faster and reach farther.', 'Each capsule is packed in the Golgi and waits docked under the skin, ready to fire at a touch. They are called extrusomes.'),
    U('darts', 3, 'A coiled harpoon', 'Your darts hit much harder.', 'Polykrikos, a single cell, fires coiled harpoons much like a jellyfish\'s stinging cells. A jellyfish\'s capsule fires at over five million times gravity: one of the fastest movements in life.')],
  shell: [U('shell', 2, 'Chamber by chamber', 'More life.', 'A foraminiferan adds one chamber at a time, each bigger than the last, in a spiral. The shell is the story of its life.'),
    U('shell', 3, 'Spines and threads', 'Bites on you do even less.', 'Floating forams grow long spines and spread sticky threads of their cell along them, a net that catches food.')],
  mouth: [U('mouth', 2, 'A funnel of beating plates', 'Food counts for more.', 'Rows of cilia fused into plates, membranelles, beat round the mouth and pour food into it.'),
    U('mouth', 3, 'A way out', 'Food counts for more still.', 'Paramecium even has a fixed spot where waste leaves the cell: the cytoproct.')],
};
/** Round 33 (Collins: "one upgrade should be to add a cell to become multicellular and add more for more hard points"). */
export const COLONY: Invention = I('colony', 'Stay together', 'A daughter does not let go: one more cell, room for two more organelles, and more life. A little slower.', 'Choanoflagellates, the closest living relatives of animals, sometimes stay joined after dividing, in rosettes of cells. Animals may have begun that way.');
/** What each part of a cell becomes in the first animal, where one matches (round 33). The rest comes back as DNA. */
export const CELL_TO: Partial<Record<DeepPart, string>> = { darts: 'venom', eyespot: 'eye', cilia: 'cilia', whip: 'flagellum', motor: 'flagellum', pseudo: 'grasp', mouth: 'gut', vacuole: 'gill', shell: 'plate', sense: 'feeler', toxin: 'spray', pili: 'hairs' };
export const GUEST: Record<Guest, { name: string; from: string; does: string; science: string }> = {
  mito: { name: 'Mitochondria', from: 'purple bacteria', does: 'Energy: you swim faster and dash sooner.', science: 'Every mitochondrion in you was once a free bacterium. It still has its own small ring of DNA, passed down only from mothers.' },
  chloro: { name: 'A chloroplast', from: 'blue-green bacteria', does: 'You feed on light near the surface.', science: 'A cell swallowed a cyanobacterium and did not digest it. Every plant and seaweed descends from that meal.' },
  spiro: { name: 'A spirochete', from: 'spiral bacteria', does: 'It wriggles at your edge: you turn faster and swim faster.', science: 'Lynn Margulis thought the whips of cells came from spirochetes that moved in. Almost nobody agrees now. It might have happened anyway.' },
};
export const STAGES = [
  { title: 'First life', ma: 4000, where: 'A warm pore in a vent chimney, by one idea of it', need: [40, 56, 72], line: 'Nobody knows how life began. This is one guess, and the game tells you where it guesses.' },
  { title: 'The cell', ma: 1800, where: 'Shallow water over the microbial mats', need: [55, 66, 78, 90], line: 'The cells here are modern stand-ins. Fossil cells this old show little more than outlines.' },
];

export type Kind = 'base' | 'fat' | 'bact' | 'alga' | 'blue' | 'purple' | 'spiro' | 'cheat' | 'rival' | 'prey' | 'didi' | 'amoeba' | 'kin';
export interface Thing { id: number; k: Kind; x: number; y: number; vx: number; vy: number; a: number; r: number; hp: number; t: number; got: number; stuck: boolean; c: number }
export interface Vent { x: number; y: number; r: number }
export interface Cell { x: number; y: number; vx: number; vy: number; a: number; r: number; hp: number; max: number; got: number; breath: number; dashT: number; hurt: number; cool: number; wrap: number; spin: number }
export type DeepEv = { k: 'eat'; x: number; y: number; kind: Kind; r: number; c: number } | { k: 'hurt'; x: number; y: number } | { k: 'divide'; stage: Stage; n: number } | { k: 'guest'; g: Guest } | { k: 'merge' } | { k: 'colony' } | { k: 'fuse' } | { k: 'burst' } | { k: 'shake'; n: number } | { k: 'steal'; x: number; y: number; mine: boolean } | { k: 'dart'; x: number; y: number; to: { x: number; y: number } };
export interface DeepInput { dx: number; dy: number; dash: boolean }

const { abs, atan2, cos, floor, hypot, max, min, random, sin, PI } = Math, rnd = (a: number, b: number) => a + random() * (b - a), clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v;
/** How far around you the world is kept: a little more than the screen, so that it is full. */
const SPAN = 950, FOOD: Partial<Record<Kind, number>> = { base: 1, fat: 1.4, bact: 1.5, alga: 2, blue: 1.6, purple: 1.6, spiro: 2, prey: 4, rival: 3, didi: 6, amoeba: 9, cheat: 0.6 };
let ids = 1;

export class Deep {
  stage: Stage = 0; div = 0; has = new Set<DeepPart>(); guests: Guest[] = []; things: Thing[] = []; vents: Vent[] = []; evs: DeepEv[] = []; time = 0; dna = 0; deaths = 0;
  /** The crossing: after the last division of a stage, its way out is open. ending: seconds into the film of it. */
  open = false; ending = 0; done = false; pick: Invention[] | null = null; origin: OriginKey | null = null;
  /** Played alone (jumped into from the title), the stage ends at its own end. cells: the cell stage's colony, each one room for two organelles. */
  only: Stage | null = null; cells = 1; /** How intricate each organelle has been made: 1 when picked, up to 3. */ lvs: Partial<Record<DeepPart, number>> = {};
  lv(k: DeepPart) { return this.has.has(k) ? this.lvs[k] ?? 1 : 0; }
  up(k: DeepPart, a: number) { return 1 + a * max(0, this.lv(k) - 1); }
  me: Cell = { x: 0, y: 0, vx: 0, vy: 0, a: 0, r: 16, hp: 5, max: 5, got: 0, breath: 1, dashT: 0, hurt: 0, cool: 0, wrap: 0, spin: 0 };
  constructor(stage: Stage = 0, origin: OriginKey | null = null) { this.origin = origin; const give = ({ rna: 'copy', vent: 'pump', pyrite: 'wall' } as Partial<Record<OriginKey, DeepPart>>)[origin ?? 'soup'];
    if (give) this.has.add(give); if (origin === 'space') this.has.add(INVENT[0][floor(random() * INVENT[0].length)].key); this.enter(stage); }
  /** The origin's gift, while still in first life. */
  is(o: OriginKey) { return this.origin === o && this.stage === 0; }
  get divs() { return this.stage ? 4 : 3; }
  get room() { return this.stage ? 2 * this.cells : 99; }
  get held() { return INVENT[1].filter((i) => this.has.has(i.key)).length; }
  get need() { return Math.round(STAGES[this.stage].need[min(this.divs - 1, this.div)] * (this.is('pond') ? 0.8 : 1)); }
  get speed() { const h = this.has, m = this.guests.filter((g) => g === 'mito').length; return (this.stage ? 150 : 95) * (h.has('motor') ? 2 : 1) * (h.has('cilia') ? 1.3 * this.up('cilia', 0.08) : 1) * (h.has('whip') ? 1.55 * this.up('whip', 0.1) : 1) * (1 + 0.1 * m) * (this.guests.includes('spiro') ? 1.12 : 1) * (1 - 0.06 * (this.cells - 1)); }
  get turn() { return this.lv('cilia') >= 3 ? 11 : this.has.has('cilia') || this.guests.includes('spiro') ? 9 : 4.5; }
  /** The biggest thing you can swallow, beside your own size. */
  /** Seconds between darts. */
  get reload() { return 1.1 - 0.3 * max(0, min(1, this.lv('darts') - 1)); }
  get gulp() { return this.has.has('pseudo') ? 1.05 + 0.1 * (this.lv('pseudo') > 1 ? 1 : 0) : 0.7; }
  sight() { return (this.stage ? 560 : 420) * (this.has.has('eyespot') ? 1.6 * this.up('eyespot', 0.15) : 1); }
  enter(stage: Stage) {
    this.stage = stage; this.div = 0; this.open = false; this.ending = 0; this.things = []; this.vents = []; const me = this.me; me.got = 0; me.r = stage ? 22 : 16; me.max = me.hp = stage ? 6 : this.is('lipid') ? 6 : 4; if (this.has.has('wall') && !stage) me.hp = me.max += 2; me.wrap = 0;
    if (stage === 1 && !this.guests.includes('mito')) this.guests.push('mito'); this.fill(true);
  }
  fill(all = false) {
    const me = this.me, near = (n: number, k: (t: Thing) => boolean) => this.things.filter(k).length < n, put = (k: Kind, r: number, hp = 1) => { const a = random() * 2 * PI, d = all ? rnd(90, SPAN) : rnd(560, SPAN); this.things.push({ id: ids++, k, x: me.x + cos(a) * d, y: me.y + sin(a) * d, vx: 0, vy: 0, a: random() * 7, r, hp, t: random() * 5, got: 0, stuck: false, c: floor(random() * 4) }); };
    this.things = this.things.filter((t) => t.hp > 0 && hypot(t.x - me.x, t.y - me.y) < SPAN * 1.3); this.vents = this.vents.filter((v) => hypot(v.x - me.x, v.y - me.y) < SPAN * 1.5);
    if (this.stage === 0) {
      for (let i = 0; i < 4; i++) if (near(this.is('soup') ? 150 : 100, (t) => t.k === 'base')) this.clump('base', 5, 4 + floor(random() * 5), put); for (let i = 0; i < 4; i++) if (near(18, (t) => t.k === 'fat')) put('fat', 7);
      if (near(4 + this.div * 2, (t) => t.k === 'cheat')) put('cheat', 6); if (near(5 + this.div, (t) => t.k === 'rival')) put('rival', rnd(10, 18 + 6 * this.div));
      if (this.open && near(4, (t) => t.k === 'purple')) { put('purple', 9, 1); const p = this.things[this.things.length - 1], a = random() * 7, q = rnd(250, 650); p.x = me.x + cos(a) * q; p.y = me.y + sin(a) * q; }
      while (this.vents.length < 3) { const a = random() * 7, d = all ? rnd(350, SPAN * 1.2) : SPAN * 1.3; this.vents.push({ x: me.x + cos(a) * d, y: me.y + sin(a) * d, r: rnd(150, 260) }); }
    } else {
      for (let i = 0; i < 3; i++) if (near(56, (t) => t.k === 'bact')) this.clump('bact', 6, 3 + floor(random() * 4), put); for (let i = 0; i < 4; i++) if (near(16, (t) => t.k === 'alga')) put('alga', 9);
      for (const k of ['blue', 'purple', 'spiro'] as const) if (near(5, (t) => t.k === k)) put(k, 7);
      if (this.open && near(3, (t) => t.k === 'kin')) { put('kin', me.r * 0.95, 1); const p = this.things[this.things.length - 1], a = random() * 7, q = rnd(260, 620); p.x = me.x + cos(a) * q; p.y = me.y + sin(a) * q; }
      if (near(4 + this.div, (t) => t.k === 'prey')) put('prey', rnd(11, 16 + 3 * this.div), 2); if (near(2 + this.div, (t) => t.k === 'didi')) put('didi', rnd(24, 30 + 6 * this.div), 6 + this.div * 2); if (near(1 + floor(this.div / 2), (t) => t.k === 'amoeba')) put('amoeba', rnd(46, 60), 14);
    }
  }

  step(dt: number, inp: DeepInput) {
    if (this.pick || this.done) return; this.time += dt; const me = this.me, h = this.has;
    if (this.ending > 0) { this.ending += dt; me.vx *= 0.95; me.vy *= 0.95; if (this.ending > 5.5) { if (this.stage === 0 && this.only !== 0) { this.enter(1); this.evs.push({ k: 'divide', stage: 1, n: 0 }); } else this.done = true; } return; }
    // You.
    const want = hypot(inp.dx, inp.dy); let off = 0; if (want > 0.05) { const t = atan2(inp.dy, inp.dx); let d = t - me.a; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; off = abs(d); me.a += clamp(d, -this.turn * dt, this.turn * dt); }
    if (inp.dash && me.breath >= 0.35 && me.dashT <= 0) { me.dashT = h.has('pili') ? 0.45 : 0.3; me.breath -= 0.35; const shaken = this.things.filter((t) => t.stuck); for (const t of shaken) { t.stuck = false; t.hp = 0; this.addLetters(t.x, t.y, 2); } if (shaken.length) this.evs.push({ k: 'shake', n: shaken.length }); }
    const sp = this.speed * min(1, want) * (me.dashT > 0 ? 2.6 : max(0.2, cos(min(off, PI / 2)))), k = 1 - Math.pow(0.03, dt); me.vx += (cos(me.a) * sp - me.vx) * k; me.vy += (sin(me.a) * sp - me.vy) * k; me.x += me.vx * dt; me.y += me.vy * dt;
    me.dashT -= dt; me.hurt -= dt; me.cool -= dt; me.spin += dt * (1 + hypot(me.vx, me.vy) / 60); me.breath = min(1, me.breath + dt * (h.has('pili') ? 0.42 : 0.28) * (this.is('tide') ? 1.7 : 1) * (1 + 0.15 * this.guests.filter((g) => g === 'mito').length));
    if (h.has('vacuole')) me.hp = min(me.max, me.hp + dt * 0.12 * this.up('vacuole', 0.6)); if (this.guests.includes('chloro')) this.feed(dt * 0.35, false); if (this.is('metab')) this.feed(dt * 0.12, false);
    // Warm water.
    for (const v of this.vents) { const d = hypot(me.x - v.x, me.y - v.y); if (d > v.r + me.r) continue; if (h.has('pump')) { this.feed(dt * 1.3, false); me.hp = min(me.max, me.hp + dt * 0.3); } else this.harm(dt * (h.has('dna') ? 0.25 : 0.5) * (h.has('wall') ? 0.7 : 1), v.x, v.y, false); }
    // Everything else.
    for (const t of this.things) this.move(t, dt);
    if (h.has('darts') && me.cool <= 0) { const q = this.things.filter((t) => t.hp > 0 && ['prey', 'didi', 'amoeba', 'rival', 'cheat'].includes(t.k) && hypot(t.x - me.x, t.y - me.y) < 210 + 40 * (this.lv('darts') - 1) + t.r && cos(atan2(t.y - me.y, t.x - me.x) - me.a) > 0.5).sort((a, b) => hypot(a.x - me.x, a.y - me.y) - hypot(b.x - me.x, b.y - me.y))[0]; if (q) { me.cool = this.reload; q.hp -= this.lv('darts') >= 3 ? 2.4 : 1.4; q.t = -1.2; this.evs.push({ k: 'dart', x: me.x, y: me.y, to: { x: q.x, y: q.y } }); if (q.hp <= 0) this.drop(q); } }
    this.things = this.things.filter((t) => t.hp > 0); if (floor(this.time * 2) !== floor((this.time - dt) * 2)) this.fill();
    // The way out.
    if (this.open && !this.ending) { const want = this.stage ? 'kin' : 'purple', p = this.things.find((t) => t.k === want && hypot(t.x - me.x, t.y - me.y) < me.r + t.r + (me.wrap > 0 ? 60 : 24)); if (p) { me.wrap += dt; p.vx = me.vx; p.vy = me.vy; p.x += (me.x - p.x) * min(1, dt * 4); p.y += (me.y - p.y) * min(1, dt * 4); if (me.wrap > 2.2) { p.hp = 0; this.ending = 0.01; me.wrap = 0; this.evs.push({ k: this.stage ? 'fuse' : 'merge' }); } } else me.wrap = max(0, me.wrap - dt * 0.5); }
    me.r += ((this.stage ? 22 : 16) * (1 + 0.6 * me.got / this.need) - me.r) * min(1, dt * 2);
  }
  /** A thing's life: food drifts, parasites home in, rivals and hunters go after what they can eat. */
  move(t: Thing, dt: number) {
    const me = this.me, dx = me.x - t.x, dy = me.y - t.y, d = hypot(dx, dy) || 1, touch = d < me.r + t.r, h = this.has; t.t += dt;
    let ax = cos(t.t * 0.7 + t.id) * 12, ay = sin(t.t * 0.9 + t.id * 2) * 12, sp = 0; if (t.k === 'base' && this.is('clay') && d < 260) { ax += dx / d * 90; ay += dy / d * 90; }
    if (t.stuck) { t.x = me.x - cos(t.a) * (me.r + 2); t.y = me.y - sin(t.a) * (me.r + 2); t.a += dt * 0.3; me.got = max(0, me.got - dt * (h.has('dna') ? 0.35 : 0.7)); return; }
    const flee = (r: number, s: number) => { if (d < r) { ax -= dx / d * s; ay -= dy / d * s; } }, chase = (r: number, s: number) => { if (d < r) { ax += dx / d * s; ay += dy / d * s; } };
    switch (t.k) {
      case 'cheat': if (t.t > 0) chase(460, 170); if (touch) { if (h.has('toxin') || h.has('wall')) { t.vx -= dx / d * 300; t.vy -= dy / d * 300; t.t = -3; if (h.has('toxin')) { t.hp = 0; this.addLetters(t.x, t.y, 1); } } else { t.stuck = true; t.a = atan2(-dy, -dx) + PI; } } sp = 1; break;
      case 'rival': { const food = this.near(t, ['base', 'fat'], 260); if (food) { ax += (food.x - t.x) * 0.6; ay += (food.y - t.y) * 0.6; if (hypot(food.x - t.x, food.y - t.y) < t.r + food.r) { food.hp = 0; t.got += 1; t.r = min(40, t.r + 0.3); } } sp = 0.6;
        if (touch) { const mine = me.r + (this.is('lipid') ? 5 : 0) >= t.r || h.has('toxin'), k = dt * 3; if (mine) { t.r -= k; this.feed(k * 0.6, true); if (t.r < 6) { t.hp = 0; this.drop(t); } } else { me.got = max(0, me.got - k * 0.8); this.harm(dt * 0.25, t.x, t.y, false); } if (floor(t.t * 4) !== floor((t.t - dt) * 4)) this.evs.push({ k: 'steal', x: (t.x + me.x) / 2, y: (t.y + me.y) / 2, mine }); } break; }
      case 'prey': flee(300, 230); sp = 1; break;
      case 'kin': if (d < 520 && d > me.r + t.r + 10) chase(520, 60); sp = 0.35; break;
      case 'bact': case 'blue': case 'purple': case 'spiro': flee(120, 40); sp = 0.4; if (t.k === 'purple' && this.open) { sp = 0.25; } break;
      case 'didi': { const target = me.r < t.r * 1.25 && d < 380 && t.t % 8 < 4 ? me : this.near(t, ['prey', 'alga', 'bact'], 400); if (target) { const tx = target.x - t.x, ty = target.y - t.y, q = hypot(tx, ty) || 1, lunge = t.t % 3 < 0.5 && t.t > 0, wind = t.t % 3 > 2.2, f = lunge ? 640 : wind ? 20 : 140; ax += tx / q * f; ay += ty / q * f; if (target !== me && q < t.r + target.r) { (target as Thing).hp = 0; t.got++; } } sp = 1; if (touch && me.r < t.r * 1.25 && t.t > 0) { this.harm(1, t.x, t.y, true); t.t = -1; t.vx -= dx / d * 300; t.vy -= dy / d * 300; } break; }
      case 'amoeba': if (me.r < t.r * 0.95) chase(380, 40); sp = 0.25; if (touch && me.r < t.r * 0.95) this.harm(dt * 1.3, t.x, t.y, false); break;
    }
    const k = 1 - Math.pow(0.05, dt); t.vx += (ax * (sp || 0.3) - t.vx) * k; t.vy += (ay * (sp || 0.3) - t.vy) * k; t.x += t.vx * dt; t.y += t.vy * dt; if (hypot(t.vx, t.vy) > 5) t.a = atan2(t.vy, t.vx);
    // Eaten.
    if (touch && t.hp > 0 && !t.stuck && t.k !== 'cheat' && t.k !== 'rival' && !(t.k === 'purple' && this.stage === 0) && t.k !== 'kin' && t.r <= me.r * this.gulp) this.eat(t);
  }
  /** Food comes in patches: one put, then a few more beside it. */
  clump(k: Kind, r: number, n: number, put: (k: Kind, r: number) => void) { put(k, r); const a = this.things[this.things.length - 1]; for (let i = 1; i < n; i++) { put(k, r); const b = this.things[this.things.length - 1]; b.x = a.x + rnd(-70, 70); b.y = a.y + rnd(-70, 70); } }
  near(t: Thing, ks: Kind[], r: number) { let b: Thing | undefined, bd = r; for (const o of this.things) if (o !== t && o.hp > 0 && ks.includes(o.k)) { const d = hypot(o.x - t.x, o.y - t.y); if (d < bd) { bd = d; b = o; } } return b; }
  eat(t: Thing) {
    t.hp = 0; this.feed((FOOD[t.k] ?? 1) * (this.has.has('copy') && (t.k === 'base' || t.k === 'fat') ? 1.5 : 1) * (this.has.has('mouth') ? 1.3 * this.up('mouth', 0.1) : 1) * (this.lv('pseudo') >= 3 ? 1.12 : 1), t.k === 'fat'); this.evs.push({ k: 'eat', x: t.x, y: t.y, kind: t.k, r: t.r, c: t.c });
    // Something eaten that stays.
    const g: Guest | undefined = this.stage === 1 ? ({ purple: 'mito', blue: 'chloro', spiro: 'spiro' } as Partial<Record<Kind, Guest>>)[t.k] : undefined;
    if (g && random() < 0.1 && (g === 'mito' ? this.guests.filter((x) => x === 'mito').length < 4 : !this.guests.includes(g))) { this.guests.push(g); this.evs.push({ k: 'guest', g }); }
  }
  feed(v: number, fat: boolean) { const me = this.me; me.got += v; this.dna += v * 0.5; if (fat) me.hp = min(me.max, me.hp + v * 0.3); if (me.got >= this.need && !this.open && !this.pick && !this.ending) this.divide(); }
  divide() {
    const me = this.me; this.div++; me.got = 0; me.hp = me.max; this.dna += 10; this.evs.push({ k: 'divide', stage: this.stage, n: this.div });
    if (this.div >= this.divs) { this.open = true; return; } const left = INVENT[this.stage].filter((i) => !this.has.has(i.key)).sort(() => random() - 0.5);
    // In the cell: a new organelle (while there is room) and a way to make one you have more intricate, then staying together.
    const ups = this.stage ? INVENT[1].filter((i) => this.has.has(i.key) && this.lv(i.key) < 3).map((i) => UPGRADE[i.key]![this.lv(i.key) - 1]).sort(() => random() - 0.5) : [], fresh = this.held < this.room ? left : [];
    this.pick = !this.stage ? left.slice(0, 3) : [...(fresh.length && ups.length ? [fresh[0], ups[0]] : [...fresh, ...ups].slice(0, 2)), COLONY];
  }
  choose(k: DeepPart) { if (this.stage && this.has.has(k) && UPGRADE[k] && this.lv(k) < 3) { this.pick = null; this.lvs[k] = this.lv(k) + 1; if (k === 'shell' && this.lvs[k] === 2) { this.me.max += 2; this.me.hp += 2; } return; }
    if (this.stage && k !== 'colony' && this.held >= this.room) k = 'colony'; this.pick = null; if (k === 'colony') { this.cells++; this.me.max += 2; this.me.hp = this.me.max; return; } this.has.add(k); if (k === 'wall' || k === 'shell') this.me.max += 2; }
  harm(n: number, x: number, y: number, blow: boolean) {
    const me = this.me; if (blow && me.hurt > 0) return; n *= this.has.has('shell') && blow ? this.lv('shell') >= 3 ? 0.38 : 0.5 : 1; me.hp -= n; if (blow) { me.hurt = 0.8; const a = atan2(me.y - y, me.x - x); me.vx += cos(a) * 260; me.vy += sin(a) * 260; this.evs.push({ k: 'hurt', x: me.x, y: me.y }); }
    if (me.hp <= 0) { this.deaths++; me.got *= 0.5; me.hp = me.max; for (const t of this.things) t.stuck = false; me.x += rnd(-1, 1) * 1200; me.y += rnd(-1, 1) * 1200; this.things = []; this.vents = []; this.fill(true); this.evs.push({ k: 'burst' }); }
  }
  addLetters(x: number, y: number, n: number) { for (let i = 0; i < n; i++) this.things.push({ id: ids++, k: 'base', x: x + rnd(-20, 20), y: y + rnd(-20, 20), vx: rnd(-40, 40), vy: rnd(-40, 40), a: 0, r: 5, hp: 1, t: 0, got: 0, stuck: false, c: floor(random() * 4) }); }
  drop(t: Thing) { if (this.stage === 0) this.addLetters(t.x, t.y, 4); else for (let i = 0; i < 3; i++) this.things.push({ id: ids++, k: 'bact', x: t.x + rnd(-20, 20), y: t.y + rnd(-20, 20), vx: rnd(-40, 40), vy: rnd(-40, 40), a: 0, r: 6, hp: 1, t: 0, got: 0, stuck: false, c: 0 }); }
}

/** A pilot for the tests: food it can take, away from what can hurt it, and the way out once it is open. */
const was = new WeakMap<Deep, { got: number; t: number }>();
export function pilot(d: Deep, care = 1): DeepInput {
  const me = d.me, w = was.get(d) ?? { got: -1, t: d.time }; if (abs(me.got - w.got) > 0.5) { w.got = me.got; w.t = d.time; } was.set(d, w); if (d.time - w.t > 20) care = 0.2; if (d.time - w.t > 26) w.t = d.time; if (d.pick) d.choose(d.pick[0].key); let fx = 0, fy = 0, dash = d.things.some((t) => t.stuck);
  for (const t of d.things) { const x = t.x - me.x, y = t.y - me.y, q = hypot(x, y) || 1; if (q > d.sight()) continue; const bad = (t.k === 'didi' && me.r < t.r * 1.25 && t.t % 8 < 4.5) || (t.k === 'amoeba' && me.r < t.r * 0.95) || (t.k === 'rival' && t.r > me.r + (d.is('lipid') ? 5 : 0) && !d.has.has('toxin')); if (bad && q < (t.k === 'rival' ? me.r + t.r + 25 : 260) * care) { fx -= x / q * (300 / q); fy -= y / q * (300 / q); if (q < 90 && t.k === 'didi') dash = true; } }
  if (!d.has.has('pump')) for (const v of d.vents) { const x = v.x - me.x, y = v.y - me.y, q = hypot(x, y) || 1; if (q < v.r + me.r + 6) { fx -= x / q; fy -= y / q; } }
  if (hypot(fx, fy) > 0.4) return { dx: fx, dy: fy, dash };
  let best: Thing | undefined, bd = 1e9; for (const t of d.things) { const ok = d.open ? t.k === (d.stage ? 'kin' : 'purple') : t.r <= me.r * d.gulp && !['cheat', 'didi', 'amoeba'].includes(t.k) && !(t.k === 'rival' && t.r > me.r + (d.is('lipid') ? 5 : 0) && !d.has.has('toxin')); if (!ok || (!d.has.has('pump') && d.vents.some((v) => hypot(t.x - v.x, t.y - v.y) < v.r + me.r + 10))) continue; const q = hypot(t.x - me.x, t.y - me.y) / (FOOD[t.k] ?? 1); if (q < bd) { bd = q; best = t; } }
  if (!best) return { dx: cos(d.time * 0.05 + 1), dy: sin(d.time * 0.07), dash };
  const x = best.x - me.x, y = best.y - me.y, q = hypot(x, y) || 1; return { dx: x / q, dy: y / q, dash: dash || (best.k === 'prey' && q < 140 && me.breath > 0.5) };
}
