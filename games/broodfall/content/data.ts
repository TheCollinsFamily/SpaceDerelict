/**
 * Broodfall content — pure data, no logic. Adding a tower/enemy/organ is a row here
 * plus (later) a manifest row for its art. Balance lives here, not in sim code.
 */
import type { EnemySpec, TowerSpec } from '../src/sim/types';

export const TOWERS: readonly TowerSpec[] = [
  // hits: what a limb can shoot. Fliers need 'air' or 'both'. Default 'both'.
  {
    family: 'spitter', name: 'Spitter', weight: 30,
    cost: { war: 13 }, range: 95, rate: 1.4, damage: 8, aoe: 0,
    maxHp: 60, interest: 0, eatThreshold: 0, advanced: false, hits: 'both',
  },
  {
    family: 'burster', name: 'Burster', weight: 16,
    cost: { war: 29 }, range: 85, rate: 0.5, damage: 12, aoe: 45,
    maxHp: 70, interest: 1, eatThreshold: 0, advanced: true, hits: 'ground',
  },
  {
    family: 'lasher', name: 'Lasher', weight: 22,
    cost: { war: 19 }, range: 55, rate: 1.0, damage: 18, aoe: 30,
    maxHp: 110, interest: 0, eatThreshold: 0, advanced: false, hits: 'ground',
  },
  {
    // A BIG limb: a mouth that eats bodies whole takes four cells of one flat roof. It is paid for its ground.
    // Before it took more than one cell: range 45, damage 10, maxHp 130.
    family: 'maw', name: 'Maw', weight: 14,
    cost: { war: 20 }, range: 52, rate: 0.8, damage: 15, aoe: 0,
    span: [2, 2], maxHp: 312, interest: 1, eatThreshold: 25, advanced: true, hits: 'ground',
  },
  {
    // In-street barricade; chewers get barbs back (thorns).
    // A LONG limb: a wall two cells long, across a street two lanes wide or along a roof. It is paid for its ground.
    // Before it took more than one cell: damage 4, maxHp 520.
    family: 'spine', name: 'Spine Wall', weight: 12,
    cost: { war: 10 }, range: 0, rate: 0, damage: 5, aoe: 0,
    span: [1, 2], maxHp: 832, interest: 0, eatThreshold: 0, advanced: false, hits: 'ground',
  },
  {
    // Bait that bites: pulses a toxic pheromone cloud onto the nearest street
    // (poisons, and REVEALS cloaked bodies it touches).
    family: 'lure', name: 'Lure Gland', weight: 8,
    cost: { war: 15 }, range: 85, rate: 0, damage: 0, aoe: 0,
    pheromone: { dps: 5, radius: 30, interval: 3.5 },
    maxHp: 50, interest: 4, eatThreshold: 0, advanced: true, hits: 'ground',
  },
  {
    // Control: hit enemies wade through mucus. Weak damage, strong tempo.
    // A BIG limb: a bed is a bed: four cells of one flat roof. It is paid for its ground.
    // Before it took more than one cell: range 80, damage 4, aoe 30, maxHp 70.
    family: 'tangler', name: 'Snare Bed', weight: 12,
    cost: { war: 16 }, range: 92, rate: 0.9, damage: 6, aoe: 38,
    slowMult: 0.55, slowDur: 1.8,
    shape: 'L4', maxHp: 168, interest: 1, eatThreshold: 0, advanced: false, hits: 'ground',
  },
  {
    // Damage over time: spore clouds that keep eating. Poison ignores armor caps,
    // so this is the second answer to the phalanx besides rapid fire.
    family: 'blighter', name: 'Blight Vent', weight: 10,
    cost: { war: 14 }, range: 90, rate: 0.6, damage: 3, aoe: 38,
    poisonDps: 7, poisonDur: 3.5,
    shape: 'T', maxHp: 65, interest: 2, eatThreshold: 0, advanced: true, hits: 'ground',
  },
  {
    // Artillery: a bone harpoon that skewers a whole file and ignores shields.
    // A LONG limb: the ballista lies along its harpoon, on two cells of one flat roof. It is turned to fit. It is paid for its ground.
    // Before it took more than one cell: range 150, damage 34, maxHp 80.
    family: 'impaler', name: 'Impaler', weight: 8,
    cost: { war: 36 }, range: 165, rate: 0.35, damage: 43, aoe: 0,
    // It fires down its rail (Nov 22 2026): off either end, at most 43 degrees off its length (a quarter of the round each end). Lay it along a street.
    pierce: true, lineOfFire: 0.75,
    shape: 'line3', maxHp: 128, interest: 2, eatThreshold: 0, advanced: true, hits: 'both',
  },
  {
    // Support: a resonance organ that syncs the limbs around it to a faster beat.
    family: 'choir', name: 'Choir Node', weight: 7,
    cost: { war: 22 }, range: 0, rate: 0, damage: 0, aoe: 0,
    rateAura: 0.15, auraRadius: 95,
    shape: 'T', maxHp: 60, interest: 2, eatThreshold: 0, advanced: true,
  },
  {
    // Logistics: hurls a creep clot to a chosen distant spot — forward ground
    // to build on before the body arrives. Click the built sling, then right-click ground to throw.
    family: 'sling', name: 'Spore Sling', weight: 8,
    // damage/aoe: the clot lands with a thud (12 in a 36px splash) — the payload
    // its eaten verbs ride on.
    cost: { war: 22 }, range: 0, rate: 0, damage: 12, aoe: 36,
    maxHp: 70, interest: 2, eatThreshold: 0, advanced: true,
  },
  {
    // The barracks seat: keeps a brood of skirmishers fighting in the streets.
    // A BIG limb (Collins, Sep 29 2026: towers over several squares "are a core part of
    // the strategy in tower defence"): she takes four cells of one flat roof. For that she
    // keeps five broodlings (broodCount) where she kept three, and is more than twice as hard to kill.
    // Before she was big: broodCount 3, maxHp 140.
    // Oct 1 2026 (Collins): "Brood and Broodmother Den different ... the other spawning a Broodmother,
    // which can either be clicked and set in brood mode, where it stays stationary and spawns more
    // warriors, or be in fighting mode, where it can cast a net slowing enemies". The den is where she is
    // born and reborn; SHE is the unit (src/sim/sim.ts updateMothers). broodCount: the warriors she keeps
    // while parked in brood mode. The family id stays 'brood' (old pips, decks and saves name it).
    family: 'brood', name: 'Broodmother Den', weight: 8,
    cost: { war: 30 }, range: 0, rate: 0, damage: 0, aoe: 0,
    broodCount: 5, span: [2, 2],
    maxHp: 320, interest: 2, eatThreshold: 0, advanced: true,
  },
  {
    // BROOD PIT (Collins, Oct 1 2026: "one spawning fighters from your base"): a steady stream of
    // defenders from home. Its warriors are born at the body and walk to the pit's rally point (the pit
    // itself until the player sets one), where they guard; they take orders like a Broodmother's.
    family: 'hatch', name: 'Brood Pit', weight: 8,
    cost: { war: 20 }, range: 0, rate: 0, damage: 0, aoe: 0,
    broodCount: 3,
    maxHp: 110, interest: 1, eatThreshold: 0, advanced: false,
  },
  {
    // The ANTI-WALL (Collins, Sep 27 2026): a swamp IN the street the column
    // walks straight through — bogged, burned, and anything weak is DIGESTED
    // outright, in mass. Mid and heavy bodies wade out hurt and slowed.
    family: 'swamp', name: 'Digestive Swamp', weight: 10,
    cost: { war: 18 }, range: 0, rate: 0, damage: 10, aoe: 0,
    swamp: { dps: 10, slow: 0.5, execute: 30, radius: 32 },
    maxHp: 260, interest: 1, eatThreshold: 0, advanced: false, hits: 'ground',
  },
  {
    // The chain seat: one strike arcs through a whole squad in falling steps —
    // arcs are separate small hits, so shield walls soak them badly.
    // A BIG limb: the frond spreads over four cells of one flat roof. It is paid for its ground.
    // Before it took more than one cell: range 90, damage 12, maxHp 70.
    family: 'frond', name: 'Galvanic Frond', weight: 9,
    cost: { war: 24 }, range: 103, rate: 0.7, damage: 18, aoe: 0,
    chains: 3,
    shape: 'T', maxHp: 168, interest: 2, eatThreshold: 0, advanced: true, hits: 'both',
  },
  {
    // The player-aimed artillery seat: click it, click ground — a bile glob
    // arcs out and detonates. The sling's interaction, weaponized.
    family: 'lobber', name: 'Bile Lobber', weight: 8,
    cost: { war: 28 }, range: 250, rate: 0, damage: 55, aoe: 55,
    aimedVolley: true,
    maxHp: 90, interest: 2, eatThreshold: 0, advanced: true, hits: 'ground',
  },
  {
    // The debuff seat: caustic mist SHREDS armor — everyone's hits bite deeper
    // into a shredded target, so it turns the phalanx into a board-wide puzzle.
    // Mist clings: it also REVEALS cloaked bodies it coats.
    // A BIG limb: the sprinkler takes four cells of one flat roof. It is paid for its ground.
    // Before it took more than one cell: range 85, damage 2, aoe 40, maxHp 65.
    family: 'mister', name: 'Caustic Mister', weight: 8,
    cost: { war: 6 }, range: 98, rate: 0.5, damage: 3, aoe: 50,
    shred: 8, shredDur: 4,
    span: [2, 2], maxHp: 156, interest: 2, eatThreshold: 0, advanced: true, hits: 'both',
  },
  {
    // The global sniper seat: one slow board-wide eye that executes the support
    // castes (drummers, tenders, bombers) the frontline can't reach. It also SEES:
    // cloaked bodies within 180px are revealed to every limb.
    family: 'ocular', name: 'Ocular Stalk', weight: 6,
    cost: { war: 20 }, range: 9999, rate: 0.12, damage: 60, aoe: 0,
    sniper: true, detects: 180,
    maxHp: 75, interest: 3, eatThreshold: 0, advanced: true, hits: 'both',
  },
  {
    // Focus-fire beam that ramps on a held target. When nothing is in its own
    // reach it RELAYS: idle prisms chain their charge through each other to the
    // prism that is firing (Red Alert 2's prism tower, routed through a network).
    family: 'prism', name: 'Arc Prism', weight: 9,
    cost: { war: 26 }, range: 105, rate: 0.8, damage: 14, aoe: 0,
    prismLink: 150,
    maxHp: 80, interest: 2, eatThreshold: 0, advanced: true, hits: 'both',
  },
  {
    // Point artillery: YOU choose where it lands. Click it, click the map — it
    // shells that marker whenever the hive is there, at very long range.
    family: 'bombard', name: 'Spore Bombard', weight: 8,
    cost: { war: 30 }, range: 320, rate: 0.4, damage: 30, aoe: 42,
    markerFire: true,
    span: [2, 2], maxHp: 85, interest: 2, eatThreshold: 0, advanced: true, hits: 'ground',
  },
  {
    // Force field: a regenerating shield on every OTHER limb in its radius. The
    // answer to the science caste picking off your outer layer.
    // A BIG limb: the dome takes four cells of one flat roof. For that it shields a wider
    // ground and is more than twice as hard to kill. Before it was big: auraRadius 95, maxHp 90.
    family: 'ward', name: 'Ward Membrane', weight: 9,
    cost: { war: 16 }, range: 0, rate: 0, damage: 0, aoe: 0,
    wardShield: 70, auraRadius: 95,
    maxHp: 90, interest: 2, eatThreshold: 0, advanced: true,
  },
  {
    // The shotgun: a fan of quills — brutal up close, spreads thin at range.
    family: 'quill', name: 'Quill Fan', weight: 12,
    // 5 x 5 at 0.9/s = ~22 dps point-blank (all pellets land), a spitter's ~2x
    // for 20 war — spread thins it at range. (7-dmg pellets for 18 was ~3x.)
    cost: { war: 20 }, range: 72, rate: 0.9, damage: 5, aoe: 0,
    pellets: 5, spread: 0.9,
    shape: 'L3', maxHp: 80, interest: 1, eatThreshold: 0, advanced: false, hits: 'both',
  },
  {
    // One direction only, very long, and the shell SKIPS like a stone: it lands,
    // bounces on down the line and lands again. Set its facing in its panel.
    // A LONG limb: the mortar lies along the way it fires, on two cells of one flat roof. It is paid for its ground.
    // Before it took more than one cell: range 330, damage 26, aoe 32, maxHp 85.
    family: 'skipper', name: 'Skipping Mortar', weight: 8,
    cost: { war: 26 }, range: 363, rate: 0.35, damage: 33, aoe: 35,
    skips: 2, directional: true,
    span: [1, 2], maxHp: 136, interest: 2, eatThreshold: 0, advanced: true, hits: 'ground',
  },
  {
    // The anti-air specialist: flak webs that only hit FLIERS — and drag them
    // down into the streets for a couple of seconds, where ground limbs can reach.
    family: 'net', name: 'Netcaster', weight: 10,
    cost: { war: 20 }, range: 170, rate: 0.8, damage: 14, aoe: 26,
    grounds: 2,
    maxHp: 70, interest: 1, eatThreshold: 0, advanced: false, hits: 'air',
  },
  {
    // The flamethrower: sprays burning oil across a cone. BURN is contagious —
    // a burning body sets its neighbours alight — so it melts swarms, and fire
    // lights up the cloaked.
    family: 'ember', name: 'Ember Sac', weight: 10,
    cost: { war: 22 }, range: 70, rate: 0.8, damage: 4, aoe: 0,
    cone: 0.45, burnDps: 8, burnDur: 3,
    shape: 'line3', maxHp: 80, interest: 1, eatThreshold: 0, advanced: false, hits: 'ground',
  },
  {
    // The combo engine (Collins, Sep 27 2026): copies EVERY bonus from the limbs
    // around it — their inherited pips plus each one's own family bonus — and
    // feeds them to the one limb it points at. Sacrifice it and the next build
    // HARVESTS everything it was channelling, permanently.
    // SCIENCE is the combo currency (Collins, Sep 27 2026: "the real core of the
    // game is building combo runaways, and this is what we use the science
    // currency for"). Every combo engine is priced in science meat.
    family: 'conduit', name: 'Marrow Conduit', weight: 7,
    cost: { science: 30 }, range: 0, rate: 0, damage: 0, aoe: 0,
    conduit: { gather: 80, reach: 160 }, engine: { kind: 'funnel', reach: 160, gather: 80 }, directional: true,
    shape: 'L3', maxHp: 70, interest: 2, eatThreshold: 0, advanced: true, hits: 'ground',
  },
  {
    // DEPTH engine: every bonus count on the limb it points at ×1.5, ROUNDED
    // DOWN, per type (1→1, 2→3, 3→4, 4→6, 6→9...). Applies after conduits and
    // mosaics feed the target, so engines chain. Two amps: ×1.5 twice.
    family: 'amp', name: 'Resonance Amplifier', weight: 5,
    cost: { science: 42 }, range: 0, rate: 0, damage: 0, aoe: 0,
    engine: { kind: 'amplify', reach: 160, touch: true }, directional: true,
    shape: 'line3', maxHp: 70, interest: 3, eatThreshold: 0, advanced: true, hits: 'ground',
  },
  {
    // BREADTH engine: gives the limb it points at ONE bonus of EACH distinct type
    // found around it (families and their pips), max one per type.
    family: 'mosaic', name: 'Mosaic Node', weight: 6,
    cost: { science: 26 }, range: 0, rate: 0, damage: 0, aoe: 0,
    engine: { kind: 'mosaic', reach: 160, gather: 90 }, directional: true,
    maxHp: 70, interest: 2, eatThreshold: 0, advanced: true, hits: 'ground',
  },
  {
    // VOLUME engine (Collins, Sep 27 2026): the limb it points at fires TWICE the
    // projectiles (×2 per gland — two glands ×4). On producers it doubles output.
    family: 'twin', name: 'Twinning Gland', weight: 6,
    cost: { science: 38 }, range: 0, rate: 0, damage: 0, aoe: 0,
    engine: { kind: 'twin', reach: 160 }, directional: true,
    maxHp: 70, interest: 2, eatThreshold: 0, advanced: true, hits: 'ground',
  },
  {
    // The BONUS FARM (Collins, Sep 27 2026): holds the limb it points at in
    // stasis (it stops working entirely) — and can be sacrificed as many times as
    // you like WITHOUT disappearing: each sacrifice harvests a copy of the tapped
    // limb's bonuses (its inherited pips + its own family bonus). No salvage.
    family: 'tap', name: 'Marrow Tap', weight: 6,
    cost: { science: 24 }, range: 0, rate: 0, damage: 0, aoe: 0,
    engine: { kind: 'tap', reach: 120 }, directional: true,
    maxHp: 90, interest: 2, eatThreshold: 0, advanced: true, hits: 'ground',
  },
  {
    // Collins, Sep 27 2026: takes the limb ADJACENT to it and, once per cleared
    // wave, buds a level-one no-upgrade copy into a free space next to the node.
    // Stops when those spaces are full — harvest the copies regularly.
    family: 'mitosis', name: 'Mitosis Node', weight: 5,
    cost: { science: 34 }, range: 0, rate: 0, damage: 0, aoe: 0,
    engine: { kind: 'mitosis', reach: 40 }, directional: true,
    maxHp: 80, interest: 3, eatThreshold: 0, advanced: true, hits: 'ground',
  },
  {
    // While its target has nothing to shoot it BANKS shots; when the hive comes
    // the target fires at 400% speed until the bank runs dry.
    family: 'capacitor', name: 'Capacitor Sac', weight: 6,
    cost: { science: 22 }, range: 0, rate: 0, damage: 0, aoe: 0,
    engine: { kind: 'capacitor', reach: 160 }, directional: true,
    maxHp: 70, interest: 2, eatThreshold: 0, advanced: true, hits: 'ground',
  },
  {
    // Point it at a projectile limb: after a hit, that limb's shots fly BACK to the
    // node, striking everything on the way. Long reach — place it far away.
    family: 'boomerang', name: 'Boomerang Node', weight: 6,
    cost: { science: 20 }, range: 0, rate: 0, damage: 0, aoe: 0,
    engine: { kind: 'boomerang', reach: 320, projectileOnly: true }, directional: true,
    maxHp: 70, interest: 2, eatThreshold: 0, advanced: true, hits: 'ground',
  },
  {
    // Its target's war-caste kills pay SCIENCE instead — fund more engines.
    family: 'press', name: 'Meat Press', weight: 6,
    cost: { science: 18 }, range: 0, rate: 0, damage: 0, aoe: 0,
    engine: { kind: 'press', reach: 160 }, directional: true,
    shape: 'L4', maxHp: 80, interest: 1, eatThreshold: 0, advanced: true, hits: 'ground',
  },
  {
    // Death insurance: if its target dies, the target's bonuses are banked for your
    // next build. Weak alone, so it comes as a PAIR — one pick, two placements.
    family: 'reliquary', name: 'Reliquary', weight: 6,
    cost: { science: 16 }, range: 0, rate: 0, damage: 0, aoe: 0,
    engine: { kind: 'reliquary', reach: 160 }, directional: true, pair: true,
    maxHp: 80, interest: 1, eatThreshold: 0, advanced: true, hits: 'ground',
  },
  {
    // The CREEP LANCE (Collins, Sep 28 2026): a creep thrower that shoots creep in a
    // medium-length LINE along its facing instead of spreading all around —
    // new ground in a straight strip (right-click turns it). Its reach grows the
    // line, its splash widens it, its tempo grows it faster. Unlocked by the
    // Runner Gland. If it dies, what stood only on its strip withers.
    // A LONG limb: the nozzle lies along the way it lays its creep, on two cells of one flat roof. It is paid for its ground.
    // Before it took more than one cell: maxHp 90.
    family: 'lance', name: 'Creep Lance', weight: 8,
    cost: { war: 20 }, range: 0, rate: 0, damage: 0, aoe: 0,
    directional: true,
    shape: 'line3', maxHp: 144, interest: 1, eatThreshold: 0, advanced: true, hits: 'ground',
  },
  {
    // The TRAP CAGE (experiment "Puppet Queen"): never drawn — the experiment hands
    // you one. A royal brought below half hp within its reach is CAUGHT and grafted:
    // she fights her own, leading your side (a puppet, no leash).
    // A BIG limb: a cage that holds a queen takes four cells of one flat roof. For that it
    // reaches further and is twice as hard to kill. Before it was big: range 50, maxHp 200.
    family: 'cage', name: 'Trap Cage', weight: 0,
    cost: { war: 15 }, range: 70, rate: 0, damage: 0, aoe: 0, span: [2, 2],
    maxHp: 400, interest: 3, eatThreshold: 0, advanced: true, hits: 'ground',
  },
  {
    // The SEEDLING: never drawn. The Seeding Gland grows one every two turns, free, and shoots
    // it up from the landing site to where it is placed. Weak on purpose: a spitter's half.
    // It is worth having because it is free, and worth EATING: its pip is a little tempo.
    family: 'sprout', name: 'Seedling', weight: 0,
    cost: {}, range: 75, rate: 0.8, damage: 8, aoe: 0,
    maxHp: 60, interest: 0, eatThreshold: 0, advanced: false, hits: 'both',
  },
];

// Organs live in content/underground.ts (the organ stage).

export const ENEMIES: readonly EnemySpec[] = [
  // WAR CASTE — the response ladder. Risk is the danger weight of ONE body:
  // wave budgets multiply cheap ranks at full rate and risky specialists slowly.
  { kind: 'responder', caste: 'war', hp: 20, speed: 42, damage: 4, rate: 1.0, meat: 2, threatOnKill: 1, risk: 1 },
  { kind: 'skitterling', caste: 'war', hp: 12, speed: 66, damage: 3, rate: 1.6, meat: 1, threatOnKill: 0, risk: 1 },
  { kind: 'militia', caste: 'war', hp: 45, speed: 38, damage: 7, rate: 1.0, meat: 2, threatOnKill: 2, risk: 2 },
  { kind: 'soldier', caste: 'war', hp: 90, speed: 34, damage: 14, rate: 1.1, meat: 2, threatOnKill: 3, risk: 3 },
  { kind: 'splitter', caste: 'war', hp: 75, speed: 36, damage: 8, rate: 1.0, meat: 3, threatOnKill: 3, risk: 5, splitInto: { kind: 'skitterling', count: 2 } },
  { kind: 'flier', caste: 'war', hp: 55, speed: 58, damage: 9, rate: 1.2, meat: 3, threatOnKill: 3, risk: 4, flies: true },
  { kind: 'elite', caste: 'war', hp: 200, speed: 30, damage: 24, rate: 1.2, meat: 3, threatOnKill: 5, risk: 6 },
  { kind: 'mortar', caste: 'war', hp: 95, speed: 26, damage: 10, rate: 0.45, meat: 5, threatOnKill: 4, risk: 8, standoff: true },
  { kind: 'sapper', caste: 'war', hp: 130, speed: 44, damage: 20, rate: 1.4, meat: 4, threatOnKill: 4, risk: 9, sapper: true },
  { kind: 'carapace', caste: 'war', hp: 160, speed: 28, damage: 18, rate: 1.0, meat: 6, threatOnKill: 5, risk: 8, hitShield: 6 },
  { kind: 'phalanx', caste: 'war', hp: 750, speed: 20, damage: 26, rate: 0.9, meat: 8, threatOnKill: 6, risk: 10, armorCap: 12, giant: true },
  // Siege cannon: walks until something of yours is in reach, then DEPLOYS and
  // lobs shells over blocks until destroyed. Outranges most limbs.
  // Tuned (measured over 10 seeds): 20 dmg / 2.6s from 165px out-demolished
  // everything that could reach it; 12 / 3.2s from 150px is pressure that the
  // long limbs (impaler, bombard counter-battery, lobber, ocular) can answer.
  { kind: 'cannon', caste: 'war', hp: 160, speed: 24, damage: 0, rate: 0, meat: 7, threatOnKill: 5, risk: 11,
    cannon: { range: 150, interval: 3.2, damage: 12, aoe: 28 } },
  // War support: each one is a kill-priority decision, not a stat block.
  { kind: 'drummer', caste: 'war', hp: 70, speed: 36, damage: 5, rate: 0.8, meat: 5, threatOnKill: 3, risk: 8, speedAura: true },
  { kind: 'bomber', caste: 'war', hp: 60, speed: 46, damage: 0, rate: 0, meat: 3, threatOnKill: 3, risk: 7, bomber: true },
  { kind: 'tunneler', caste: 'war', hp: 110, speed: 40, damage: 16, rate: 1.1, meat: 5, threatOnKill: 4, risk: 9, tunneler: true },
  // Stalker: CLOAKED. Only limbs with detection (or inside a detection aura) can
  // target it; area effects (swamp, clouds, splash) still touch it.
  { kind: 'stalker', caste: 'war', hp: 85, speed: 40, damage: 12, rate: 1.0, meat: 4, threatOnKill: 3, risk: 7, cloaked: true },
  // Shadewing: a CLOAKED FLIER — needs a limb that reaches the air AND can see it.
  { kind: 'shadewing', caste: 'war', hp: 60, speed: 56, damage: 10, rate: 1.2, meat: 4, threatOnKill: 3, risk: 9, flies: true, cloaked: true },
  // FLAMETROOPER (Collins, Oct 2 2026: "an enemy unit of war caste with a flamethrower that is way better against
  // units and targets them first, only going after the base if all units are clear"). The hive's answer to your
  // walking units: it hunts the nearest of them in sight and hoses a short cone (a warrior lasts about a second
  // in it, a Broodmother about eight). With none in sight it is a weak soldier: its flame does little to limbs
  // (damage 4), and its body is thin, so limbs at range kill it before it matters. A counter to stacks, not a wall-breaker.
  { kind: 'flametrooper', caste: 'war', hp: 85, speed: 36, damage: 4, rate: 1.0, meat: 3, threatOnKill: 3, risk: 6,
    flamer: { sight: 170, range: 54, unitDps: 30, coneCos: 0.82 } },
  // AEGIS DEACON (Collins, Oct 2 2026: "a unit for both the warriors and the science team that gives a shield around it in
  // a dome that takes a certain amount of damage before breaking ... but it's ineffective against damage from units, who
  // automatically target shield units first"). Walks in the column under a bronze dome that soaks your LIMBS' fire for
  // every war body within its radius; your walking units' blows pass straight through it, and they go for the deacon
  // first. Big pool, slow to come back. The answer to a tower-only defence: send units in, or burn through the pool.
  { kind: 'aegis', caste: 'war', hp: 110, speed: 28, damage: 8, rate: 1.0, meat: 4, threatOnKill: 3, risk: 7,
    dome: { radius: 46, pool: 300, recharge: 9 } },
  // Ghost sapper: a CLOAKED sapper — climbs your perches and eats limbs unseen.
  { kind: 'ghostsapper', caste: 'war', hp: 120, speed: 42, damage: 18, rate: 1.3, meat: 5, threatOnKill: 4, risk: 12, sapper: true, cloaked: true },
  { kind: 'tender', caste: 'war', hp: 80, speed: 34, damage: 6, rate: 0.5, meat: 6, threatOnKill: 2, risk: 8, healer: true },
  // SCIENCE CASTE — they come for YOU, not for the core. Never in war waves.
  // Smart by default (Collins, Sep 27 2026): they read your gun coverage, walk
  // AROUND it, and go for your most vulnerable limb to steal it — so they live
  // on the periphery, probing for gaps. Kill the courier and the limb comes home.
  { kind: 'researcher', caste: 'science', hp: 34, speed: 36, damage: 0, rate: 0, meat: 12, threatOnKill: 1, risk: 3, stealsLimbs: true },
  { kind: 'thief', caste: 'science', hp: 45, speed: 52, damage: 0, rate: 0, meat: 10, threatOnKill: 1, risk: 4, thief: true },
  // Infiltrator: a CLOAKED researcher — limb theft you can't see coming without detection.
  { kind: 'infiltrator', caste: 'science', hp: 40, speed: 38, damage: 0, rate: 0, meat: 14, threatOnKill: 1, risk: 5, stealsLimbs: true, cloaked: true },
  // Sedation battery: the science cannon. Routes through your gaps like the rest
  // of its caste, deploys in reach of your weakest limb, and darts it: each hit
  // STUNS (holds fire) so the researchers can walk in. Shields stop the darts.
  { kind: 'dartgun', caste: 'science', hp: 90, speed: 30, damage: 0, rate: 0, meat: 16, threatOnKill: 2, risk: 7, stealsLimbs: true,
    // Stun uptime ~30% on one limb, and reach 130 so long guns can answer it:
    // harassment that opens a window, never a lock (measured: 2.5s/3.2s at
    // 150px stun-locked the outer layer for minutes and collapsed every run).
    // A science VISIT, not a siege: 8 darts, then it packs up and goes home.
    cannon: { range: 130, interval: 4, damage: 4, aoe: 0, stun: 1.2, ammo: 8 } },
  // SCIENCE FORWARD BASES (Collins, Oct 2 2026: "give the science faction units that can build spawning locations, and
  // even their own towers if you don't deal with them, and then you need to mount attacks on these areas"; "the enemy
  // can also build bases, causing you to need to be able to prepare to attack them, or they spawn more and more through
  // the new bases"). The ENGINEER walks past your creep to a quiet street and raises a FIELD STATION there. The station
  // never moves: it sends study parties from close by, and the longer it stands the more it sends (stage 2: a dart
  // battery and a war escort into every siege, a turret; stage 3: thieves, soldiers, a second turret). TURRETS dart
  // your walking units and stun limbs in reach. Kill the engineer on its way, or mount an attack on the station.
  { kind: 'engineer', caste: 'science', hp: 70, speed: 34, damage: 0, rate: 0, meat: 14, threatOnKill: 1, risk: 6, engineer: true },
  { kind: 'fieldstation', caste: 'science', hp: 650, speed: 0, damage: 0, rate: 0, meat: 30, threatOnKill: 3, risk: 10, fixed: 'station', giant: true },
  { kind: 'sciturret', caste: 'science', hp: 300, speed: 0, damage: 0, rate: 0, meat: 10, threatOnKill: 1, risk: 4, fixed: 'turret', giant: true,
    turret: { range: 140, interval: 1.4, damage: 9, stun: 0.9 } },
  // LENS BEARER: the science caste's dome. It walks with a study party or an engineer and keeps them under a glass
  // field your limbs' fire breaks on; smaller than the deacon's, back sooner. Your units walk through it.
  { kind: 'lensbearer', caste: 'science', hp: 60, speed: 36, damage: 0, rate: 0, meat: 10, threatOnKill: 1, risk: 5,
    dome: { radius: 40, pool: 140, recharge: 5 } },
  // GIANT (Collins, Nov 7 2026: maws were "accidently eating giant units like the royals"): a body a Maw can never
  // swallow whole however worn down it is (royals, the phalanx, the science structures). The Maw bites it like a
  // lasher instead, so the kill pays its meat through the creep. Only the Royal Diet experiment lets a royal go down.
  // ROYAL CASTE — only with a royal event. Royals are super-strong WARRIORS
  // (they march and chew like the war caste) whose real weight is empowering
  // the war caste around them: presence aura, and the consort promotes ranks.
  { kind: 'royal', caste: 'royal', hp: 1100, speed: 17, damage: 34, rate: 0.9, meat: 3, threatOnKill: 0, risk: 40, royalAura: true, giant: true },
  { kind: 'consort', caste: 'royal', hp: 420, speed: 24, damage: 20, rate: 0.9, meat: 1, threatOnKill: 4, risk: 14, royalAura: true, promotes: { interval: 5 }, giant: true },
  // Veil matron: royal power-up-others in its purest form — every war body within
  // 90px of her is CLOAKED while she lives. She is visible; kill her first.
  { kind: 'matron', caste: 'royal', hp: 380, speed: 22, damage: 16, rate: 0.9, meat: 1, threatOnKill: 4, risk: 13, veilAura: 90, giant: true },
];

/** Wave composition per threat tier (spawned over the siege's spawn window). */
/**
 * Escalation is MORE enemies and HIGHER TYPES, never stat inflation
 * (Collins, Sep 26 2026: "hardening is boring"). Each tier introduces a new
 * verb: fliers ignore the streets, sappers climb your perches, the phalanx
 * shrugs off big hits.
 */
/** WAR waves only — science visits with the researchers, royals with the siege. */
export const WAVE_TABLE: readonly Partial<Record<string, number>>[] = [
  // Rows 0-2 retuned Nov 23 2026 (Collins: "round one should be losable but still something of a tutorial"): more bodies
  // and the skitterlings' rush in the first waves, so a body that builds nothing or builds blind loses the core in wave 1-2
  // while a chokepoint clears it (DESIGN.md "The world unfolds"). Were { responder: 8 }, { responder: 8, militia: 6,
  // skitterling: 4 }, { militia: 12, soldier: 6, splitter: 1 }.
  { responder: 12, skitterling: 6 },                           // tier 0: first response
  { responder: 10, militia: 14, soldier: 2, skitterling: 10 }, // tier 1: militia muster
  { militia: 16, soldier: 8, splitter: 3, skitterling: 8 },    // tier 2: the army arrives
  { militia: 8, soldier: 8, elite: 2, flier: 4, drummer: 1, splitter: 2, stalker: 1, flametrooper: 1 },  // tier 3: air support, war-drums, the first shadows, the first flamer
  { soldier: 10, elite: 5, flier: 5, sapper: 3, bomber: 2, drummer: 1, splitter: 2, mortar: 1, cannon: 1, stalker: 2, shadewing: 1, flametrooper: 2, aegis: 1 },  // tier 4: sappers climb, siege engines, shadows take wing
  { soldier: 12, elite: 7, flier: 6, sapper: 4, phalanx: 2, tender: 2, bomber: 2, carapace: 1, mortar: 2, cannon: 1, stalker: 2, shadewing: 2, ghostsapper: 1, flametrooper: 2, aegis: 2 },  // tier 5: the shield wall marches tended
  { elite: 10, flier: 8, sapper: 5, phalanx: 3, drummer: 2, tender: 3, tunneler: 4, bomber: 4, carapace: 3, mortar: 3, splitter: 4, cannon: 2, stalker: 4, shadewing: 3, ghostsapper: 2, flametrooper: 3, aegis: 3 }, // tier 6: everything they have
];

/**
 * THE LAST MISSION, WHILE THE HOST IS LATE (Collins, Oct 4 2026: "until then it's only science and royals"). One row a
 * turn (the last row again if the countdown is longer): the science caste in strength (it steals limbs and walks the
 * gaps in your fire) and the court on the march (it chews like the war caste, and a wave is not over while one of the
 * court stands). No war kind in any row: tests/lastMission.test.ts.
 */
export const COURT_WAVES: readonly Partial<Record<string, number>>[] = [
  { researcher: 6, thief: 1, consort: 1 },
  { researcher: 8, thief: 2, infiltrator: 1, consort: 1, matron: 1 },
  { researcher: 9, thief: 2, infiltrator: 2, dartgun: 1, consort: 2, matron: 1 },
  { researcher: 10, thief: 3, infiltrator: 2, dartgun: 1, lensbearer: 1, consort: 2, matron: 2 },
  { researcher: 12, thief: 3, infiltrator: 3, dartgun: 2, lensbearer: 2, royal: 1, consort: 2, matron: 2 },
];

export const BALANCE = {
  /**
   * 35 war (was 30; Dec 5 2026, a playtester: "not having enough meat for a two limbs"). Mission 1 deals a Spitter and
   * a Lasher, 32 war together. Measured on 300 first hands: two limbs that shoot fit in 211 at 30, 282 at 35, 297 at 40.
   */
  startMeat: { war: 35, science: 0, royal: 0 },
  coreHp: 1500,
  /** Directive targets (the win is a deployment order, never a biomass bar). */
  holdWaves: 12,
  // 80 until Nov 23 2026: the harvest order ended in wave 5 (4 min) while hold-12 ran 20. Retuned so every skirmish order
  // lasts a comparable run (about waves 8-10): DESIGN.md "The world unfolds", tools/measure/directives.measure.ts.
  harvestScience: 900,
  royalGuaranteeWave: 8,
  /** Biomass per second, base / per heart. */
  biomassBase: 1.1,
  biomassPerHeart: 1.6,
  biomassPerEat: 6,
  biomassPerKill: 0.8,
  /** Creep radius in px: base + growth/sec (hearts multiply growth). */
  // Oct 14 2026 (Collins, watching an opening): "the starting creep spread should be about twice as far as it is, this is
  // far too limiting to opening moves". Was 135 (5 street-hops, 30% of the city's 200 active cells at the start). Twice, 270,
  // is 10 hops and two thirds of the city at the start, and by 90 s the enemy finds no site for a forward base on half the
  // seeds (tools/creep-measure.ts). 200 is 7 hops, about half the city, the most the map takes with the stations intact.
  creepBase: 200,
  creepPerSec: 1.0,
  creepPerHeartBonus: 0.5,
  bodyBase: 70,
  bodyPerBiomass: 0.09,
  /** Phases. */
  growthSeconds: 27,
  siegeSpawnSeconds: 14,
  /**
   * When a wave is over (Collins, Oct 29 2026: "waves are not timed either they are done ... some amount of seconds
   * after the last enemy enters the board or when all enemies are dead (like in case you have a pesky scientists hiding
   * stoping a game from ending)"): the war and the court all dead ends it; science visitors still about end it
   * straggleSeconds after the last enemy came onto the board (they go home); and a wave that has somehow not ended
   * stuckSeconds after the last entry is called off, everyone left going home (a body stuck on a wall never holds a game).
   */
  straggleSeconds: 20,
  stuckSeconds: 60,
  /**
   * The science parties come in a wave's first this-many seconds (they came in the 27 s setup until Oct 29 2026). Set
   * so the science meat a run earns stays near what it was: measured over seeds 3, 5, 11, 12, 21 (hold 12, the autoplayer).
   */
  scienceWindowSeconds: 36,
  /** District drafting (map expansion) and wave rhythm. */
  draftEveryWaves: 3,
  draftCreepSurge: 45,
  callEarlyRate: 0.8,
  // 3 every 3.1 s until Nov 23 2026: a chokepoint ate the first waves a squad at a time and they never touched the core.
  squadSize: 4,
  squadInterval: 2.5,
  /**
   * The clearing wage in WAR meat (the limbs'). Was 22 + 4/wave until CHYME (Nov 22 2026). The organs no longer take war,
   * so the clear is now paid in chyme (the ration below) and the limbs' war comes from the bodies alone: measured, that
   * left the limbs' budget where it was (119 limbs a run against 120, the same win rate; halving the wage instead gave
   * 139 limbs and 10/10). The old numbers stay for a run saved before then (legacyWaveBonus*). DESIGN.md "Chyme".
   */
  waveBonusBase: 0,
  waveBonusPerWave: 0,
  legacyWaveBonusBase: 22,
  legacyWaveBonusPerWave: 4,
  /**
   * CHYME (Collins, Nov 22 2026: "a secondary currency like processed food should build for the organ stage based on what
   * you earned not what you had left"). The organs' currency, rendered by the body from what it EARNED, never from what
   * was left over: every BODY the creep (or a Maw) digests renders chymePerBody by its caste, as it is digested (a body
   * left lying off the creep renders nothing until the creep reaches it), plus a ration at every cleared wave
   * (chymeRationBase + chymeRationPerWave x the wave, x the entrances' meat wager). Per body, not a share of its meat: it
   * is seen from the first wave (+1 a body), and bodies grow about 17-fold over a run where meat grows 40-fold, so the
   * late waves do not drown the organ stage. Banked from wave to wave: it never spoils. Modelled and measured: DESIGN.md
   * "Chyme", tools/measure/organ-economy.measure.ts.
   */
  chymePerBody: { war: 1, science: 2, royal: 4 } as Record<'war' | 'science' | 'royal', number>,
  chymeRationBase: 38,
  chymeRationPerWave: 0,
  /** Verticality: range bonus per block height level above 1. */
  heightRangeBonus: 0.10,
  /** Waves grow with the campaign clock as well as the threat ladder. */
  waveCountScale: 0.09,
  /**
   * The RISK LAW (Collins, Sep 26 2026): count(kind) = row × (1 + (scale-1) ×
   * riskBaseline/risk). A soldier (risk = baseline) multiplies at full clock
   * rate; a risk-9 sapper grows at a third of it. One continuous law replaces
   * the old per-flag specialist cap.
   */
  riskBaseline: 3,
  /** Science-caste field units: thieves join researcher parties past this interest. */
  thiefInterestMin: 12,
  thiefSteal: 15,
  /** Standoff bombardiers besiege structures from outside melee. */
  mortarStandoff: 85,
  /** Science caste: smart routing + limb theft (their default behavior). */
  scienceReach: 36,          // px from the limb they sedate
  scienceExtractDps: 4,      // limb hp drained per second per sedating researcher
  /** Route cost per unit of gun dps covering a street cell (a plain street cell costs 10). */
  dangerWeight: 3,
  /** Royal presence aura (royal + consort). */
  royalAuraRadius: 120,
  royalAuraDamageMult: 1.5,  // war bodies near a royal hit structures this much harder
  royalAuraArmor: 0.7,       // ...and take this fraction of incoming damage
  /** Arc prism. */
  prismRampPerHit: 0.12,     // +12% per consecutive shot on the same target
  prismRelayBonus: 0.5,      // +50% beam damage per idle prism relaying charge
  pipStreak: 0.06,           // prism pip: any limb ramps +6% per consecutive shot per pip
  /** Shields (ward projection + membrane pips). */
  shieldRegen: 8,            // shield/s once undamaged for shieldRegenDelay
  shieldRegenDelay: 3,
  pipShield: 60,             // membrane pip: a PERMANENT personal shield on the new limb, per pip
  /** Bombard pip: sacrificing a bombard DOUBLES the new limb's range (once). */
  pipRangeDouble: 2,         // EVERY bombard pip doubles range again (x2, x4, x8...)
  /**
   * The most a limb's reach multiplies (Dec 21 2026). A playtester milked a Marrow Tap on a bombard-pipped limb some
   * hundreds of times: its reach doubled per pip to 1e153 and then to Infinity, and its reach ring (PixiJS draws a
   * circle with 2.3 x sqrt(radius) points) hung the page until the screen went black. At x64 every limb already
   * reaches across the largest board (70 x 50 cells), so this cap changes nothing in play.
   */
  maxReach: 1024,
  pipOcularDmg: 0.25,        // ocular pip: +25% damage vs support castes, per pip
  /** Science cannons join study parties past this interest. */
  dartgunInterestMin: 14,
  shellFlightSeconds: 1.1,
  /** Sappers crawl at this fraction of speed while scaling a block face. */
  sapperClimbFactor: 0.45,
  /** Threat tiers: tier = floor(threat / threatPerTier), clamped to table.
   *  46 → 34 (Sep 27): the payload rework made the body far stronger; the
   *  answer is HIGHER TYPES SOONER (more bodies measurably didn't bite — they
   *  just fed the economy). 10-seed sweep: 46 → 9/10, 38 → 7, 32 → 4.
   *  36 vs 37 straddles a tier boundary (naive 3/10 vs 7/10): 37 kept for
   *  margin — THIS is the difficulty knob. */
  // 21 until Nov 23 2026: the naive player won 30 of 30 and waves 2-5 never touched the core (notes/screens/2026-11-23/loop).
  // At 15 the air (tier 3) comes in wave 4 instead of 6; tier 6 is still gated by tier6Threat.
  threatPerTier: 15,
  /** The hive escalates procedurally as the campaign drags on. */
  threatPerWaveCleared: 5,
  /** Kill vengeance is real but not the main driver of escalation. */
  killThreatScale: 0.3,
  threatFromBiomass: 0.035,
  glandChallengeThreatPerSec: 0.5,
  glandCalmThreatScale: 0.6,
  /** The asset is inherently fascinating: researchers come even before lures. */
  baseInterest: 2,
  /** Discarding a clogged card costs a little war meat. */
  discardCost: 3,
  /** Interest → researcher parties. */
  researcherBaseInterval: 80,
  researcherMinInterval: 18,
  /** WAVE 1 IS THE WAR CASTE'S (Collins, Oct 31 2026: "generally in a game wave one should be mostly or only war
   *  caste"). No study party and no royal event before this wave, in any run whose castes are open; a defence's one
   *  siege stands for the late wave it is sized as (oneWave.asWave) and keeps them. The last mission's court waves are
   *  his own exception (COURT_WAVES, Oct 4 2026). src/sim/sim.ts castesMayCome; tests/castes.test.ts. */
  castesFromWave: 2,
  glandLureInterestBonus: 6,
  brainInterest: 3,
  interestPerPip: 0.5,
  studySeconds: 6,
  /**
   * THE WORLD UNFOLDS IN A SKIRMISH (Nov 23 2026, Collins: "remember you want an UNFOLDING game world, not dropping
   * everything (science, royals etc.) at once"). The organ shelf opens a block at a time (content/underground.ts
   * ORGAN_SHELF; a limit of two new organs a stage was tried and taken out the same day). From courtFromWave the court sends a detachment with every wave (consorts and veil matrons: royal
   * meat for the decrees, a mid-run layer), one more body every two waves, at most courtMax. Unspent SCIENCE is
   * rendered into chyme when a wave starts (scienceChymeRate science = 1 chyme) instead of spoiling. Skirmish only
   * (Sim.unfolds); the campaign has its own unlocks. DESIGN.md "The world unfolds".
   */
  /** An unfolding skirmish's first waves climb a tier a wave up to this one (Sim.tierFor). */
  tierLadder: 2,
  courtFromWave: 6,
  courtMax: 4,
  scienceChymeRate: 3,
  /**
   * GORGED (Nov 23 2026, src/sim/sim.ts gorgeOf): per bonus a limb carries from what it ate, its damage grows by
   * gorgePotency + gorgeSquare x bonuses (so the tenth meal is worth more than the first), its speed by gorgeTempo and
   * its body by gorgeHp. Four meals: x2.48 damage, x1.4 speed, x2 hp on top of what the four bonuses teach, so a limb
   * that ate four outfights the five limbs it was (each meal is a limb off the board: it has to be worth more than one).
   */
  gorgePotency: 0.25,
  gorgeSquare: 0.03,
  gorgeTempo: 0.1,
  gorgeHp: 0.25,
  /** Royal event. */
  // 240 until Nov 23 2026; the faster tier ladder (threatPerTier 15) would have brought her in wave 6. At 380, wave 8-9.
  royalThreat: 380,
  royalEscort: 6,
  // Royal meat is counted in POINTS (a consort/matron pays 1, the royal 3): a
  // point buys a surge or a limb's third evolution stage.
  royalSurgeCost: 1,
  royalSurgeBiomass: 120,
  /** Cards. */
  handSize: 4,
  brainAdvancedWeightMult: 2.2,
  /** Cannibalize: butchering a limb refunds this fraction of its cost toward the build. */
  salvageRate: 0.6,
  /**
   * SURGERY UNDER FIRE (DESIGN "Cannibalize-to-modify": between-wave time is for the big surgery):
   * a limb grafted with eaten bonuses DURING a siege grafts for graftSeconds + graftPerPip per
   * bonus — it holds fire, takes graftHarm × harm, and its open wound draws the climbers and
   * bombers within graftScent px. Between waves a graft takes at once.
   */
  graftSeconds: 3,
  graftPerPip: 0.5,
  graftHarm: 2,
  graftScent: 130,
  /** BURROW: war meat to dig a claimed district's wall open into the unclaimed city beside it. */
  burrowCost: 20,
  /** Cannibalize pip effects (multiplicative per pip unless noted). */
  pipRate: 0.25,      // spitter pip: +25% fire rate
  pipAoe: 12,         // burster pip: +12px aoe radius (adds aoe to non-aoe towers)
  pipYield: 0.3,      // maw pip: +30% meat from kills by this tower
  pipDamage: 0.2,     // lasher pip: +20% damage
  pipHp: 75,           // spine pip: +75 max hp...
  pipCaltrop: 40,      // ...and every KILL leaves caltrops (a 40-hp mini-wall) per pip
  caltropThorns: 3,    // chewers take this back per bite, per caltrop
  caltropTtl: 25,      // caltrops rot away after this long
  spineThornsFrac: 1,  // a spine wall's own thorns: its payload damage per bite taken
  pipInterest: 2,     // lure pip: +2 interest...
  pipCloud: 4,        // ...and every hit leaves a toxic pheromone cloud (+4 dps per pip)
  /** Amplifier: bonus counts ×this per amp (rounded down). Amp pip = the same, on the eater. */
  ampFactor: 1.5,
  /** Capacitor: banked shots fire at this multiple of the limb's rate. */
  capacitorSpeed: 4,
  // Doubling a meat press: every layer past the first adds this much to the pressed pay.
  pressExtraLayer: 0.5,
  /** Conduit: gives at most this many copies of each bonus type (Collins, Sep 27 2026). */
  funnelMaxCopies: 2,
  /** Twin pip: +1 projectile per shot per pip (a twinning GLAND doubles instead). */
  pipTwin: 1,
  twinSpread: 0.12,         // radians between twinned projectiles
  /** Mosaic pip: the limb draws one of each distinct family among neighbours within this radius. */
  mosaicPipRadius: 60,
  /** Conduit pip: the limb passively draws the family bonus of its N nearest neighbours. */
  pipDrawNeighbors: 1,
  pipDrawRadius: 90,
  /** BURN: contagious fire. */
  pipBurnDps: 3,      // ember pip: hits ignite +3 burn dps per pip
  pipBurnDur: 3,
  // Every copy of a status verb (snare, blight, ember, mister) also holds it this much longer.
  pipDurStep: 0.5,
  // Healing past full (brood pips) GROWS the limb: this share of the excess becomes max hp.
  overgrowFrac: 0.5,
  burnSpreadRadius: 22,   // px: a burning body ignites neighbours this close...
  burnSpreadInterval: 0.5, // ...on this pulse...
  burnSpreadFrac: 0.8,    // ...passing on this fraction of its fire (the chain cools as it runs)
  cloudRadius: 26,
  cloudTtl: 3,
  revealSeconds: 3,   // pheromone- or mist-marked cloaked bodies stay visible this long
  pipSlow: 0.1,       // tangler pip: hits slow ×0.9 per pip (compounds, no floor)
  pipSlowDur: 1.5,
  pipPoisonDps: 2,    // blighter pip: hits apply +2 poison dps
  pipPoisonDur: 2.5,
  pipPierceCap: 5,    // impaler pip: +5 to the armor cap this tower's hits respect
  pipRange: 0.08,     // choir pip: +8% range
  /** Support enemy tuning. */
  drummerSpeedMult: 1.35,
  drummerRadius: 90,
  tenderHeal: 14,
  tenderRadius: 80,
  /** Small radius on purpose: a charge kills ONE structure, never a whole cluster. */
  bomberBlastRadius: 42,
  bomberBlastDamage: 85,
  /** The desperation row of the wave table needs this much threat, not just the
   *  ladder — a standard hold-12 tops out around 330, so tier 6 belongs to long
   *  runs and deliberate escalation (royal bait, challenge gland). */
  // 192 until Nov 23 2026 (scaled with the tier ladder, 338 x threatPerTier/37; bladders every 2 turns, Sep 28). With the
  // ladder at 15 a tier, 192 brought "everything they have" in wave 6 and the runs broke there; at 320 it comes in wave 8.
  tier6Threat: 320,
  /** Tunnelers surface at this fraction of the gate->core flow distance. */
  tunnelerSurfaceFrac: 0.45,
  /** Spore sling: player-aimed creep logistics. */
  slingRange: 300,          // px: how far a clot can be hurled
  slingCooldown: 20,        // s between throws per sling
  clotFlightSeconds: 1.2,
  slingPatchRadius: 3,      // cells: landing patch starts this big...
  slingPatchGrow: 0.12,     // ...and grows this many cells/s...
  slingPatchMax: 8,         // ...up to this.
  pipSeep: 1,               // sling pip: the tower itself seeps creep, +1 cell per pip
  /** Tendril root: directional creep lobe. */
  rootBaseRadius: 2,        // cells of creep all around the organ
  rootGrowPerSec: 0.35,     // cells/s of lobe length in the chosen direction
  rootMaxLen: 14,
  /** Creep lance: a strip of creep along its facing. */
  lanceLength: 8,           // cells (x reach)
  lanceGrowPerSec: 0.6,     // cells/s the strip lengthens (x tempo)
  /** Trap cage pip: hits root the target this long per pip. */
  pipRoot: 0.6,
  /** Martyrs (the Sleepers): seconds after spawning they blow, radius, damage. */
  sleeperFuse: 9,
  sleeperRadius: 60,
  sleeperDamage: 70,
  /** Mating musk: a paired-off body stands still this long; each pair adds a body next wave. */
  mateStun: 4,
  /**
   * Trap Cage: seconds a grafted royal is still taken for one by her own (they do not strike her). Without it she was
   * caught in the middle of her court and killed in about 4 s, before a single kill (measured Oct 26 2026).
   */
  puppetGrace: 15,
  /** ...and her bite, times her own: a consort's 20 took six bites to fell a shield bearer, and the limbs got there first. */
  puppetBite: 2.5,
  /** Broodmother Den and Brood Pit: their warriors (and the Trap Cage's puppets walk the same way). */
  broodHp: 34,
  broodDamage: 7,
  broodRate: 1.0,           // attacks/s
  broodSpeed: 55,
  broodLeash: 110,          // px from the mother the brood will roam
  broodRespawn: 6,          // s to regrow a lost broodling
  broodEngageDist: 15,      // px: a hive walker stops to fight a broodling this close
  /** Brood Pit: a warrior born at the body every this many s (x tempo) while it has fewer than its broodCount. */
  pitCadence: 6,
  /** The Broodmother (a unit, born of a den). */
  motherHp: 240,
  motherSpeed: 32,
  motherBite: 12,
  motherRate: 0.8,          // bites/s in fight mode
  motherRespawn: 25,        // s for a den to bear a new one after she dies
  motherBrood: 7,           // s per warrior she broods while parked (x tempo)
  motherLeash: 120,         // px from her post she will chase the hive in fight mode
  motherEngageDist: 26,     // px: a hive walker stops to fight her this close (she is big)
  netCooldown: 10,          // s between nets
  netRange: 130,            // px she can throw it
  netRadius: 46,            // px it covers
  netSlow: 0.4,             // the netted move at this fraction of speed
  netDur: 4,                // s
  /** SPORE MULE (Collins, Oct 2 2026): grown by a Mule Sac, walked out under orders, rooted into a creep node. */
  muleHp: 90,               // as tough as ~3 warriors: a science party can take one, an escort can save it
  muleSpeed: 26,            // slower than a Broodmother: walking it out is a commitment
  mulePerSac: 2,            // a sac keeps at most this many alive (rooted ones do not count)
  muleEngageDist: 15,       // px: a hive walker stops to fight a walking mule this close
  muleScienceLure: 70,      // px: the science caste turns aside for a walking mule this close (a live sample)
  /**
   * SHELTERS, THE INFESTOR, THE HARRIER (Collins, Oct 2 2026; DESIGN.md "SHELTERS AND THE INFESTOR").
   * A drafted district may carry a shelter from the second draft on (shelterFromDraft), on one offer of a draft in
   * shelterOdds, at most shelterMax on the board, and only in a run that can grow an Infestor.
   */
  shelterFromDraft: 1,      // the starting board is already "the first few tiles" (Oct 2 2026)
  shelterOdds: 0.5,
  shelterMax: 2,
  shelterGuardRange: 120,   // px: an intact shelter's defenders shoot your walking units this close
  shelterGuardDamage: 9,    // per shot
  shelterGuardRate: 1.1,    // shots/s
  shelterHp: [520, 700, 900] as readonly number[], // an infested shelter's body, by stage
  shelterBoost: [0.1, 0.2, 0.35] as readonly number[], // the meat multiplier it pays at a protected wave clear, by stage
  shelterSeep: [2, 3, 4] as readonly number[],   // cells of creep it seeps round its door, by stage
  shelterGrowEvery: 2,      // protected wave clears per stage
  shelterProtected: 0.15,   // protected: it took less than this share of its max hp this wave
  shelterHealAtClear: 0.5,  // share of its max hp it regrows at every wave clear
  shelterDetour: 150,       // flow cost (10 a street cell): a war body goes for an infested shelter this far off its road
  shelterContact: 30,       // px from its door: the hive attacks it from here
  infestorHp: 150,          // big and soft: two war bodies' bites for a few seconds, a shelter's defenders for ~15 s
  infestorSpeed: 20,        // the slowest thing you have: walking it in is a commitment
  infestorCost: { war: 60 } as Partial<Record<'war' | 'science' | 'royal', number>>,
  infestorEvery: 3,         // turns between Infestors from one cyst (one at a time)
  infestChannel: 10,        // s burrowing in at the door, open to the shelter's defenders and the hive
  harrierHp: 70,
  harrierSpeed: 82,         // the fastest thing you have (warriors walk at 55)
  harrierRange: 170,        // px: it shoots from outside a science party's reach
  harrierDamage: 15,
  harrierRate: 0.9,         // shots/s
  harrierVsScience: 2.6,    // its quills are made for the soft castes
  harrierVsWar: 0.6,        // and poor against the war caste's armour: it does not hold a lane
  harrierCost: { war: 30 } as Partial<Record<'war' | 'science' | 'royal', number>>,
  harrierEvery: 2,          // turns between Harriers from one gland (one a gland)
  harrierMax: 3,            // on the board at once, however many glands
  harrierLeash: 140,
  /** SCIENCE FORWARD BASES (Oct 2 2026). An engineer is sent from engineerMinWave on, once interest reaches
   *  engineerInterestMin, every engineerEvery seconds of quiet, while fewer than stationMax stations stand. */
  engineerInterestMin: 10,
  engineerMinWave: 4,
  engineerEvery: 50,
  stationMax: 2,
  /** Seconds an engineer works on its site before the station is done. The station stands from the first moment,
   *  WEAK (stationBuildHp of its hp) and idle, and grows to full as it is built; kill or drive off the engineer and
   *  the build stops where it is. */
  engineerBuildTime: 18,
  stationBuildHp: 0.25,
  /** A tended station is repaired this many hp a second (no repair while your units are at its door). */
  stationRepair: 6,
  /** The engineer's escort, a study party it travels with: engineerEscort researchers, and a dart battery from escortDartWave,
   *  which darts your units near it (escortDart). Science, so the quiet between waves stays quiet. */
  engineerEscort: 2,
  escortDartWave: 6,
  escortDart: { range: 120, interval: 1.6, damage: 6 },
  /** What it sees: your walking units this close to a site, or to itself, count as a threat (px). */
  engineerSight: 140,
  /** A strike force: this many of your units near a station still being built makes it give up (below half built). */
  strikeForce: 3,
  /** Fleeing lasts this long (s), then it re-plans; after engineerReplans re-plans it goes home. */
  engineerFlee: 6,
  engineerReplans: 4,
  /** A site keeps this many cells from another station or site, and from an infested outpost. */
  stationSpacing: 7,
  /** The block a station takes over: at least stationBlockMin building cells (a lone lot is no block), at most stationBlockMax. */
  stationBlockMin: 2,
  stationBlockMax: 12,
  /** Where it builds: at least stationSiteMin cells from your creep (never at your wall), at most stationSiteMax from the body. */
  stationSiteMin: 2,
  stationSiteMax: 30,
  /** A station grows by age (s, any phase): stage 2 at stationStage2At, stage 3 at stationStage3At. */
  stationStage2At: 70,
  stationStage3At: 150,
  /** Quiet-time parties from a station: every stationPartyEvery[stage-1] seconds, stationPartyBase + stage researchers. */
  stationPartyEvery: [26, 19, 13] as number[],
  stationPartyBase: 1,
  /** Its war escort into every siege (spawned at the station when the siege starts): by stage. */
  stationSquad: [{}, { militia: 3 }, { soldier: 3, militia: 2 }] as Array<Partial<Record<string, number>>>,
  /** Turrets it raises beside itself: one at stage 2, a second at stage 3. */
  stationTurretsByStage: [0, 1, 2] as number[],
  /** CREEP CARE (Oct 2 2026, Collins: "the creep healing and making faster is great"): your walking units on creep
   *  move this much faster and heal this share of their max hp a second (at least creepRegenMin hp/s). */
  creepUnitSpeed: 1.25,
  creepRegenFrac: 0.025,
  creepRegenMin: 1,        // px: guarding, it fights the hive this far from its post
  /** LOW-MICRO (src/sim/groups.ts, Oct 2 2026): a unit at or under unitRetreatAt of its hp off the creep walks back
   *  onto it to heal, and goes back to what it was doing at unitRetreatHealed. Idle Brood Pit warriors within
   *  leakAnswerDist of the core answer any hive body that comes within leakRadius of it. A group order takes the
   *  tunnel only when it is faster than walking by this factor (via < direct x tunnelMargin). */
  unitRetreatAt: 0.35,
  unitRetreatHealed: 0.85,
  leakRadius: 120,
  leakAnswerDist: 420,
  tunnelMargin: 0.85,
  /** Siege fire (mortars, cannons) singles out a PARKED Broodmother within reach: this much more likely than a limb. */
  parkedMotherAggro: 1.5,
  // The hive ANSWERS your walking units (Oct 2 2026): from tier 2, every flamerPerUnits of your units on the board
  // when a siege starts adds one Flametrooper to it, up to flamerAnswerMax. A stack is still strong, but now answered.
  flamerPerUnits: 6,
  flamerAnswerMax: 4,
  flamerAnswerMinTier: 2,
  // DOMES (Oct 2 2026). A bearer's pool grows domeTierScale a tier. The hive ANSWERS a tower-heavy defence the way it
  // answers stacks: from tier domeAnswerMinTier, one more Aegis Deacon per domeLimbsPer limbs past domeLimbsFree on the
  // board, up to domeAnswerMax. A study party brings a Lens Bearer once interest reaches lensInterestMin; an engineer's
  // escort brings one from wave lensEscortWave; a field station sends one with its parties from stage 2.
  domeTierScale: 0.15,
  domeAnswerMinTier: 3,
  domeLimbsFree: 10,
  domeLimbsPer: 8,
  domeAnswerMax: 3,
  lensInterestMin: 10,
  lensEscortWave: 4,
  /** Digestive swamp: everything in it digests; the weak dissolve outright. */
  swampBiomassPerKill: 3,   // digested kills feed the mass on top of normal meat
  pipExecute: 10,           // swamp pip: payload digests anything left at or below +10 hp per pip
  /** Broodmother. */
  pipWaveHeal: 0.5,         // brood pip: heal 50% max hp per pip at every cleared wave
  pipBroodling: 1,          // brood pip ON a broodmother: +1 broodling each
  /** Netcaster / grounding. */
  pipGrounding: 1,          // net pip: hits drag fliers down 1s per pip — and the limb can now hit AIR
  /** Skipping mortar / skips. */
  skipDistance: 60,         // px each skip travels on down the line
  skipFalloff: 0.6,         // each skip lands at this fraction of the previous hit
  pipSkip: 1,               // skipper pip: every impact skips once more per pip
  /** Quill fan / extra targets. */
  pipExtraTarget: 1,        // quill pip: every shot also strikes one more target per pip
  /** Infiltrators (cloaked researchers) join study parties past this interest. */
  infiltratorInterestMin: 10,
  /** Galvanic frond chains. */
  chainRadius: 60,          // px an arc can jump
  chainFalloff: 0.65,       // damage multiplier per hop
  /** Bile lobber (player-aimed volley; damage/aoe/range live on its tower row now). */
  lobberCooldown: 12,
  bileFlightSeconds: 0.9,
  /** Pip effects for the new families. */
  pipChain: 1,              // frond pip: hits arc to +1 nearby enemy per pip
  pipKnock: 8,              // lobber pip: hits knock back 8px per pip
  pipShred: 3,              // mister pip: hits shred +3 armor cap for 2s per pip
  pipShredDur: 2,
  // NO CAPS on cannibalize stacking (Collins, Sep 27 2026): "the point of these
  // games is things that feel busted." Do not reintroduce one.
  /**
   * BODIES (Oct 1 2026; src/sim/types.ts Corpse). A body on the creep lies through its fall, then dissolves,
   * then its meat is banked. Off the creep it waits, and is digested the same way when the creep reaches it.
   */
  corpseFallSeconds: 0.7,
  corpseDigestSeconds: 1.6,
  /** Bodies lying in one cell before older ones merge into that cell's heap (meat summed, never lost). */
  corpseCellCap: 4,
  /** Separate bodies on the board before the oldest merge into heaps (performance; meat summed, never lost). */
  corpseBoardCap: 160,
  /**
   * The body itself fights: focused dps on the nearest intruder inside the body. ITS VENOM MATURES (Nov 23 2026, Collins:
   * "round one should be losable but still something of a tutorial"): a fresh crash bites at coreDpsStart, +coreDpsPerWave
   * for every wave cleared, up to coreDps. At 24 from the first second a player who built nothing lived to wave 5: the
   * meteor alone held the first three waves. The body grows, the enemy does not harden (DESIGN.md "The pressure curve").
   */
  coreDps: 24,
  coreDpsStart: 8,
  coreDpsPerWave: 3,
  coreReachScale: 0.6,
  projectileSpeed: 260,
} as const;
