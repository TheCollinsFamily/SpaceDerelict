/**
 * Round 162 (the stand-in: "parts should form families or synergies that change how you play. For example, lure plus glow organ draws prey in,
 * and shell plus spines makes you a fortress. Each family needs a downside: weight, breath or visibility. Some of these should be speculative
 * organs that only certain body plans can grow. Use both stages").
 *
 * A family is bigger than a pair (data.ts KITS, deep.ts CELL_KITS, which only add): it changes how you play AND it costs you something, one of
 * three prices, always said beside it: weight (slower), breath (dashes cost more) or being seen (hunters notice you from farther).
 * Three Cambrian organs grow only on one body frame (`frame`, the shape a body plan gives: serpent = worm, crawler = leaf, torpedo = fish); one
 * cell family forms only on some cell shapes (`forms`). The rules are where play already is: sim.ts stats() and hurt(), deep.ts harm() and speed.
 */
import type { CellForm } from './slots';

export type Price = 'weight' | 'breath' | 'seen';
export interface Family { key: string; name: string; stage: 'sea' | 'cell'; need: string[][]; does: string; price: Price; cost: string; /** sea: grows only on this body frame (Genome.shape) */ frame?: string; /** cell: forms only on these shapes */ forms?: CellForm[] }
export const PRICE_NAME: Record<Price, string> = { weight: 'Weight', breath: 'Breath', seen: 'Seen' };

/** What a family changes, in numbers, so the rules and the words cannot drift apart (tests/families162.test.ts reads both). */
export const FAM = {
  angler: { pull: 520, drift: 95, seen: 1.35 },
  bastion: { hurt: 0.65, slow: 0.85 },
  bellows: { dash: 1.4, puff: 1.4 },
  strangler: { hold: 2, squeeze: 1.5, slow: 0.9 },
  limpet: { fail: 0.8, floor: 220, slow: 0.85 },
  sonar: { sight: 1.2, feel: 900, seen: 1.2 },
  lighthouse: { reach: 2, seen: 1.33 },
  urchin: { hurt: 0.67, slow: 0.85 },
  rocket: { dash: 1.4, puff: 1.33 },
  /* round 166 (the stand-in: "a player should face real trade-offs between cell organelles and families, the way they already do with Cambrian parts"):
   * three more cell families, so the cell has six like the sea */
  harpooner: { reload: 0.67, seen: 1.2 },
  engulfer: { gulp: 0.25, slow: 0.9 },
  sentinel: { sight: 1.3, puff: 1.2 },
};

export const FAMILIES: Family[] = [
  { key: 'angler', name: 'Angler', stage: 'sea', need: [['lure'], ['glow']], does: 'A lit bulb on a stalk: small animals near you swim to it, into your mouth.', price: 'seen', cost: 'Hunters notice you from a third farther.' },
  { key: 'bastion', name: 'Bastion', stage: 'sea', need: [['valve', 'plate', 'helmet', 'enroll'], ['spine', 'quills']], does: 'Shell and spines: every bite on you does a third less.', price: 'weight', cost: 'You swim and turn 15% slower.' },
  { key: 'bellows', name: 'Jet bellows', stage: 'sea', need: [['siphon'], ['chamber', 'gill']], does: 'Your dash is a jet of water: 40% faster.', price: 'breath', cost: 'Every dash takes 40% more breath.' },
  { key: 'strangler', name: 'Strangler', stage: 'sea', frame: 'worm', need: [['coil'], ['grasp', 'tentacle', 'hooks']], does: 'What your coils catch stays held twice as long, and your bites on it do half again.', price: 'weight', cost: 'A tenth slower.' },
  { key: 'limpet', name: 'Limpet', stage: 'sea', frame: 'leaf', need: [['skirt'], ['valve', 'plate', 'helmet']], does: 'Clamped down on the sea floor, four bites in five fail.', price: 'weight', cost: 'You swim and turn 15% slower.' },
  { key: 'sonar', name: 'Sonar', stage: 'sea', frame: 'fish', need: [['melon'], ['lateral', 'feeler', 'nose']], does: 'Clicks and their echoes: with the melon, you see half again as far and feel what is buried from farther off.', price: 'seen', cost: 'Your clicks carry: hunters notice you from a fifth farther.' },
  { key: 'lighthouse', name: 'Lighthouse', stage: 'cell', need: [['glow'], ['lure']], does: 'Your light and your sugar: food drifts to you from twice as far.', price: 'seen', cost: 'Big hunters notice you from a third farther.' },
  { key: 'urchin', name: 'Urchin', stage: 'cell', forms: ['star'], need: [['shell'], ['tricho', 'darts']], does: 'A spiked star in a hard wall: bites on you do a third less.', price: 'weight', cost: 'You swim 15% slower.' },
  { key: 'harpooner', name: 'Harpooner', stage: 'cell', need: [['whip'], ['darts']], does: 'A whip to close in, darts to finish: your darts load a third faster.', price: 'seen', cost: 'Big hunters notice you from a fifth farther.' },
  { key: 'engulfer', name: 'Engulfer', stage: 'cell', need: [['pseudo'], ['vacuole']], does: 'False feet and a water pump to hold the swelling: you swallow cells a quarter bigger than before.', price: 'weight', cost: 'You swim 10% slower.' },
  { key: 'sentinel', name: 'Sentinel', stage: 'cell', need: [['eyespot'], ['cilia']], does: 'An eyespot and cilia that turn you at once: you see a third farther.', price: 'breath', cost: 'Every dash takes a fifth more breath.' },
  { key: 'rocket', name: 'Rocket', stage: 'cell', forms: ['rod', 'tail'], need: [['jet'], ['gas']], does: 'A long body and a full gas bag: dashes go 40% farther.', price: 'breath', cost: 'Every dash takes a third more breath.' },
];
/** Round 167 (the stand-in: "Builds must combine. Add 3-4 named organ synergies. Each should be announced in play with an effect you can see,
 *  and listed in the Codex once found"): an organelle built inside the cell working with a part on it. A family is parts together; a synergy is
 *  what you build inside meeting what you wear outside. org: [organelle, how many at least]; part: one of these on the cell. */
export interface Synergy { key: string; name: string; org: [string, number]; part: string[]; does: string; look: string }
export const SYNERGIES: Synergy[] = [
  { key: 'powerhouse', name: 'Powerhouse', org: ['mito', 2], part: ['whip'], does: 'Two mitochondria feed the whip: your breath comes back a third faster.', look: 'Gold sparks run down the whip.' },
  { key: 'sunengine', name: 'Sun engine', org: ['chloro', 1], part: ['gas'], does: 'Gas vesicles float you up into the light: your chloroplasts feed you twice as fast.', look: 'Green motes of light rise off you.' },
  { key: 'digestcup', name: 'Digestive cup', org: ['lyso', 1], part: ['pseudo'], does: 'Lysosomes pour into the false feet\u2019s cup: while a meal digests, it mends you.', look: 'An amber glow inside you while you digest.' },
  { key: 'ironwall', name: 'Iron wall', org: ['perox', 1], part: ['shell'], does: 'Peroxisomes harden the wall from inside: bites do a fifth less.', look: 'A bright sheen runs round your wall.' },
];
export const SYN_K = { powerhouse: 1.35, sunengine: 2, digestcup: 0.12, ironwall: 0.8 };
/** Round 168 (the stand-in: "give the Cambrian the same depth as the cell ... 4-5 named part combos ... Each is announced when it forms, changes
 *  how the animal looks in play, and is listed in the Codex"): the Cambrian's synergies, like the cell's, are an organ inside (the Organs group:
 *  muscle, gill, gut, heart, panic gland) meeting a part outside. A family is two outer parts and has a price; a synergy has none, but the organ
 *  inside takes a place on the body that a weapon or a fin could have had. */
export interface SeaSynergy { key: string; name: string; org: string; part: string[]; does: string; look: string }
export const SEA_SYNERGIES: SeaSynergy[] = [
  { key: 'ambush', name: 'Ambush engine', org: 'muscle', part: ['mandible', 'shears', 'pincer', 'maw', 'gnath', 'smash', 'popper'], does: 'Striking muscle behind real jaws: every bite a quarter harder.', look: 'A red glow pulses at your jaws.' },
  { key: 'breather', name: 'Deep breather', org: 'gill', part: ['tail', 'flaps', 'ribbon', 'paddle', 'fluke', 'sail'], does: 'Gills fed by the water your fins push past them: breath comes back half again as fast.', look: 'A stream of bubbles runs back from your gills.' },
  { key: 'filtergut', name: 'Filter gut', org: 'gut', part: ['comb', 'sieve', 'pore', 'cone'], does: 'A branched gut behind a straining mouth: every mouthful feeds you a third more.', look: 'Green specks are drawn into your mouth.' },
  { key: 'fortress', name: 'Living fortress', org: 'heart', part: ['plate', 'helmet', 'valve', 'enroll'], does: 'A strong heart under armour: three more health, and you mend while you swim.', look: 'Your armour glows red with each heartbeat.' },
  { key: 'panicjet', name: 'Panic jet', org: 'adrenal', part: ['siphon', 'flagellum'], does: 'A panic gland wired to a jet: every dash goes a third farther.', look: 'A blue streak trails each dash.' },
];
export const SEA_SYN_K = { ambush: 1.25, breather: 1.5, filtergut: 1.33, fortress: 3, fortressHeal: 0.08, panicjet: 1.33 };
export const seaSyns = (keys: Iterable<string>): Set<string> => { const h = new Set(keys); return new Set(SEA_SYNERGIES.filter((y) => h.has(y.org) && y.part.some((k) => h.has(k))).map((y) => y.key)); };
export const FAMILY = Object.fromEntries(FAMILIES.map((f) => [f.key, f])) as Record<string, Family>;

/** The families a Cambrian body forms now: every need met by a part it wears, on its own frame where the family asks for one. */
export function seaFams(keys: Iterable<string>, shape: string | undefined): Set<string> {
  const has = new Set(keys); return new Set(FAMILIES.filter((f) => f.stage === 'sea' && (!f.frame || f.frame === shape) && f.need.every((n) => n.some((k) => has.has(k)))).map((f) => f.key));
}
/** The families a cell forms now. */
export function cellFams(has: Set<string>, form: CellForm): Set<string> {
  return new Set(FAMILIES.filter((f) => f.stage === 'cell' && (!f.forms || f.forms.includes(form)) && f.need.every((n) => n.some((k) => has.has(k)))).map((f) => f.key));
}
/** For a part screen: each family the body has begun, lit when whole, with what it still lacks (a part, or the body it needs). */
export interface FamRow { key: string; name: string; does: string; price: Price; cost: string; on: boolean; lack: string[] }
export function famRows(stage: 'sea' | 'cell', has: Set<string>, body: string | undefined, name: (k: string) => string, bodyName: (b: string) => string): FamRow[] {
  return FAMILIES.filter((f) => f.stage === stage).map((f) => {
    const lack = f.need.filter((n) => !n.some((k) => has.has(k))).map((n) => n.map(name).join(' or ')), place = f.frame ?? f.forms?.join('|'), wrong = place ? !place.split('|').includes(body ?? '') : false;
    if (wrong) lack.push(bodyName(place!)); return { key: f.key, name: f.name, does: f.does, price: f.price, cost: f.cost, on: !lack.length, lack, begun: f.need.some((n) => n.some((k) => has.has(k))) };
  }).filter((r) => r.begun).map(({ begun: _b, ...r }) => r).sort((a, b) => +b.on - +a.on);
}
/** The families as a block of the part screen: lit when whole; the price always shown. */
export const famHtml = (rows: FamRow[]) => rows.length ? `<div class="fam162"><h4>Families: a way to play, at a price</h4>${rows.slice(0, 4).map((r) => `<div class="fam${r.on ? ' on' : ''}"><b>${r.on ? '★ ' : ''}${r.name}</b> <span>${r.on ? '' : `Needs ${r.lack.join(' + ')}. `}${r.does}</span> <em class="price ${r.price}">${PRICE_NAME[r.price]}: ${r.cost}</em></div>`).join('')}</div>` : '';

/** Each step of the sea: the angler's bulb draws small animals that do not hunt toward your head (the lure's glow is a meal to them). */
export function famTick(s: { me: { x: number; y: number; a: number; len: number; st: { fams?: Set<string> }; alive: boolean }; npcs: { x: number; y: number; vx: number; vy: number; len: number; hp: number; apex?: boolean; b: { hunts?: unknown; life: string } }[]; fork?: unknown }, dt: number) {
  const me = s.me; if (!me.alive || s.fork || !me.st.fams?.has('angler')) return 0;
  const hx = me.x + Math.cos(me.a) * me.len * 0.5, hy = me.y + Math.sin(me.a) * me.len * 0.5; let n = 0;
  for (const o of s.npcs) { if (o.hp <= 0 || o.apex || o.b.hunts || o.b.life === 'fixed' || o.len >= me.len) continue; const dx = hx - o.x, dy = hy - o.y, d = Math.hypot(dx, dy) || 1; if (d > FAM.angler.pull || d < 12) continue; const k = FAM.angler.drift * dt * 6 / d; o.vx += dx * k; o.vy += dy * k; n++; }
  return n;
}
/** The same in one line, for the cell's division screen, which has room only for a caption. */
export const famLine = (rows: FamRow[]) => rows.length ? `<span class="sl-kline fam162l">${rows.slice(0, 1).map((r) => r.on ? `<b>★ ${r.name}:</b> ${r.does} <em class="price ${r.price}">${PRICE_NAME[r.price]}: ${r.cost}</em>` : `<i>${r.name}</i> needs ${r.lack.join(' + ')}. <em class="price ${r.price}">${PRICE_NAME[r.price]}</em>`).join(' ')}</span>` : '';
/** The cell shapes in words, for what a cell family needs. */
export const FORM_WORDS: Record<string, string> = { star: 'a star shape', rod: 'a rod shape', tail: 'a long tail', 'rod|tail': 'a rod or long-tailed shape' };
