/**
 * Round 152 (the stand-in: "a strange place with a speculative-biology event and a choice that has a price ... a calm place to heal or regrow a
 * lost life ... danger (more hunters but a rare part) ... a rival or elite, and a bought sea from the tree"): what happens on arriving at a
 * stop of the route map (src/route.ts), in each game. Every stop that is not a plain way shows a card; a strange stop's card is one of its
 * game's events, each a real piece of biology pushed a little, each with a choice that costs something. The pilot (and the tests) take the
 * first pick. What a pick does is plain arithmetic on the run, so a test can check it.
 */
import type { Deep, DeepPart } from './deep';
import { INVENT } from './deep';
import type { Sim } from './sim';
import { makeRoute, type NodeKind, type RNode, type Route } from './route';
import { PLACES, PLACE_START, type PlaceKey } from './places';
import { COND, CONDS } from './run';
import { SHORE, SITES } from './data';
import { FOSSIL_BOONS } from './fossils';

export interface Pick<T> { label: string; gain: string; cost: string; can?: (g: T) => boolean; do: (g: T) => void }
export interface Arrival<T> { key: string; kind: NodeKind; name: string; line: string; science?: string; art: string; picks: Pick<T>[] }
const none = () => {};

// ── The cell ────────────────────────────────────────────────────────────────
/** A gene the cell has not got, any of them (a rare one is not held back by the Fossil record): what the danger stop and the virus give. */
export function rareGene(d: Deep, r: () => number = Math.random): DeepPart | null {
  const fresh = INVENT[1].map((i) => i.key).filter((k) => !d.ulv[k]); return fresh.length ? fresh[Math.floor(r() * fresh.length)] : null;
}
export const CELL_EVENTS: Record<string, Arrival<Deep>> = {
  virus: { key: 'virus', kind: 'strange', name: 'A virus at the membrane', art: 'ev_virus', line: 'A giant virus has clamped onto you and is pushing its genes in. It will copy itself in you, or you will keep what it carries.',
    science: 'About a twelfth of a human genome is old viruses that wrote themselves in and stayed. Some of their genes now do our own work: the placenta is built with one.',
    picks: [
      { label: 'Let it write itself in', gain: 'A gene you do not have, now.', cost: 'One less health, for the rest of the run.', do: (d) => { const k = rareGene(d); if (k) d.unlock(k, 1); d.me.max = Math.max(2, d.me.max - 1); d.me.hp = Math.min(d.me.hp, d.me.max); } },
      { label: 'Shut it out', gain: 'Nothing is written in you.', cost: 'The fight costs a third of your food toward dividing.', do: (d) => { d.me.got *= 0.67; } },
    ] },
  drift: { key: 'drift', kind: 'strange', name: 'Loose genes in the water', art: 'ev_drift', line: 'A cell burst here, and its DNA is drifting in rings and strands. You could take it in.',
    science: 'Bacteria take up loose DNA from the water and use it: it was how DNA was first shown to carry genes, in 1944. Cells with a nucleus do it far less.',
    picks: [
      { label: 'Take them in', gain: 'Every division from now offers one more card.', cost: 'Every division needs a fifth more food.', do: (d) => { d.cards += 1; d.needK *= 1.2; } },
      { label: 'Leave them', gain: '', cost: '', do: none },
    ] },
  lodger: { key: 'lodger', kind: 'strange', name: 'The alga that would not die', art: 'ev_lodger', line: 'You swallowed a green alga, and it is still alive inside you, still making food from the light.',
    science: 'Every chloroplast began as a swallowed cell that was never digested. Some sea slugs still steal chloroplasts from the algae they eat and live on their light for months.',
    picks: [
      { label: 'Keep it', gain: 'Green lodgers: it feeds you in the light.', cost: 'You swim 8% slower, for the rest of the run.', can: (d) => !d.ulv.symb, do: (d) => { d.unlock('symb', 1); d.spK *= 0.92; } },
      { label: 'Digest it', gain: 'A third of a division\u2019s food, now.', cost: 'You lose the lodger for good.', do: (d) => { d.me.got += d.need * 0.33; } },
    ] },
  cyst: { key: 'cyst', kind: 'strange', name: 'A cyst in the mud', art: 'ev_cyst', line: 'An old cell walled itself up here and waited out bad water. The wall is cracking.',
    science: 'Many protists can turn into cysts, dried and walled, and wake years later. Some cysts in old lake mud have been woken after a century.',
    picks: [
      { label: 'Crack it and eat it', gain: 'Healed, and a quarter of a division\u2019s food.', cost: 'The giant overhead comes for you now.', do: (d) => { d.me.hp = d.me.max; d.me.got += d.need * 0.25; d.nextGiant = d.time + 3; } },
      { label: 'Wall yourself in a while', gain: 'One more copy of you: a burst undone.', cost: 'Half your food toward dividing.', do: (d) => { d.copyK += 1; d.me.got *= 0.5; } },
    ] },
};
export const CELL_EVENT_KEYS = Object.keys(CELL_EVENTS);
/** The card on arriving at a cell stop (null: a plain way on, no card). */
export function cellArrive(d: Deep, n: RNode): Arrival<Deep> | null {
  const P = PLACES[n.key as PlaceKey];
  switch (n.kind) {
    case 'strange': return CELL_EVENTS[n.ev ?? 'virus'];
    case 'calm': return { key: 'calm', kind: 'calm', name: 'Still water', art: 'rt_c_calm', line: `${P.name}, and nothing hunting near: few hunters here, and time to mend.`, picks: [
      { label: 'Mend', gain: 'Healed whole, and a quarter of a division\u2019s food.', cost: '', do: (x) => { x.me.hp = x.me.max; x.me.got += x.need * 0.25; } },
      { label: 'Grow a spare copy', gain: 'One more copy of you: a burst undone.', cost: '', do: (x) => { x.copyK += 1; } },
    ] };
    case 'danger': return { key: 'danger', kind: 'danger', name: 'Hunting water', art: 'rt_c_danger', line: `${P.name}, thick with hunters: half again as many as anywhere. What drew them is here too.`, picks: [
      { label: 'Go in', gain: 'Your next division offers a rare gene, one no other cell here gives.', cost: 'Half again as many hunters.', do: none },
    ] };
    case 'rival': return { key: 'rival', kind: 'rival', name: 'The Stentor\u2019s water', art: 'rt_c_rival', line: `${P.name}. The giant Stentor feeds here, and it rises for you from below, angry, before your next division.`, picks: [
      { label: 'Face it', gain: 'Divide here and you take its prize: a rare gene, and 8 more microfossils.', cost: 'The biggest hunter of the water, early and angry.', do: none },
    ] };
    case 'bought': return { key: 'bought', kind: 'bought', name: P.name, art: P.art, line: `${P.line} You opened it in the Fossil record.`, picks: [
      { label: 'Drift in', gain: P.prize, cost: P.risk, do: none },
    ] };
    default: return null;
  }
}

// ── The Cambrian ────────────────────────────────────────────────────────────
/** What the Cambrian's events change for the rest of a run (kept on the run, so a saved run keeps it): health, speed and DNA, as factors. */
export interface EvK { hp: number; sp: number; dna: number }
export const evK = (s: Sim): EvK => (s.run ? (s.run.evK ??= { hp: 1, sp: 1, dna: 1 }) : { hp: 1, sp: 1, dna: 1 });
const hurt = (s: Sim, f: number) => { s.me.hp = Math.max(1, s.me.hp * (1 - f)); };
const restat = (s: Sim) => { s.me.st = s.stat(s.me.g); s.me.hp = Math.min(s.me.hp, s.me.st.hp); };
export const SEA_EVENTS: Record<string, Arrival<Sim>> = {
  fluke: { key: 'fluke', kind: 'strange', name: 'A fluke asks for a ride', art: 'ev_fluke', line: 'A tiny worm has settled on your head. It wants to be carried somewhere a bigger animal will eat you.',
    science: 'Parasites that change how their host behaves are real: a fluke makes snails climb into the light, a fungus walks ants up stems. Some give their host something back.',
    picks: [
      { label: 'Carry it', gain: 'Every meal is worth a quarter more DNA.', cost: 'A tenth less health, for the rest of the run.', do: (s) => { const k = evK(s); k.dna *= 1.25; k.hp *= 0.9; restat(s); } },
      { label: 'Scrape it off', gain: '', cost: 'It bites as it goes: 20 DNA.', do: (s) => { s.dna = Math.max(0, s.dna - 20); } },
    ] },
  husk: { key: 'husk', kind: 'strange', name: 'A giant\u2019s empty moult', art: 'ev_husk', line: 'The whole skin of a giant lies here, hollow, every spine and joint still in place.',
    science: 'Many Cambrian "fossils" are moults, not bodies: an arthropod sheds its whole skin to grow. Hermit crabs still move into what others left behind.',
    picks: [
      { label: 'Wear its plates', gain: 'A tenth more health, for the rest of the run.', cost: 'You swim 6% slower, for the rest of the run.', do: (s) => { const k = evK(s); k.hp *= 1.1; k.sp *= 0.94; restat(s); } },
      { label: 'Eat the soft lining', gain: '50 DNA, now.', cost: 'It is half rotten: you lose a third of your health.', do: (s) => { s.dna += 50; hurt(s, 0.33); } },
    ] },
  mat: { key: 'mat', kind: 'strange', name: 'A glowing mat', art: 'ev_mat', line: 'A mat of old bacteria glows in colours nothing else here has. It is food, and it is not only food.',
    science: 'Microbial mats ruled the sea floor for three billion years before animals grazed them away. Some made poisons; some still do, in red tides.',
    picks: [
      { label: 'Graze it', gain: '80 DNA, now.', cost: 'It is poison: you lose two fifths of your health.', do: (s) => { s.dna += 80; hurt(s, 0.4); } },
      { label: 'Taste the edge', gain: '20 DNA, now.', cost: '', do: (s) => { s.dna += 20; } },
    ] },
  twin: { key: 'twin', kind: 'strange', name: 'Your egg has split', art: 'ev_twin', line: 'One of your eggs has split in two inside its shell: two of the same young, curled together.',
    science: 'Polyembryony: armadillos always have identical quadruplets from one egg, and some tiny wasps get two thousand young from one.',
    picks: [
      { label: 'Let both live', gain: 'One more egg.', cost: '40 DNA to feed them both.', can: (s) => s.dna >= 40, do: (s) => { s.dna -= 40; s.run!.eggs++; } },
      { label: 'Keep one strong', gain: 'Your line has a twentieth more health, for the rest of the run.', cost: 'No extra egg.', do: (s) => { evK(s).hp *= 1.05; restat(s); } },
    ] },
};
export const SEA_EVENT_KEYS = Object.keys(SEA_EVENTS);
/** The card on arriving at a Cambrian stop. title: the sea's name. */
export function seaArrive(s: Sim, n: RNode, title: string): Arrival<Sim> | null {
  switch (n.kind) {
    case 'strange': return SEA_EVENTS[n.ev ?? 'fluke'];
    case 'calm': return { key: 'calm', kind: 'calm', name: COND.refuge.name, art: 'rt_s_calm', line: `${title}: a sheltered corner with half as many hunters. Time to mend, or to lay.`, picks: [
      { label: 'Lay again', gain: 'One more egg: a lost life comes back.', cost: '', do: (x) => { x.run!.eggs++; } },
      { label: 'Feed in peace', gain: 'Healed whole, and 40 DNA.', cost: '', do: (x) => { x.me.hp = x.me.st.hp; x.dna += 40; } },
    ] };
    case 'danger': return { key: 'danger', kind: 'danger', name: COND.hunted.name, art: 'rt_s_danger', line: `${title}: four more hunters than usual. Something rare grows here, and the moult can give it to you.`, picks: [
      { label: 'Go in', gain: 'Your moult here offers a rare part, and you lay an extra egg when you leave.', cost: 'Four more hunters than usual.', do: none },
    ] };
    case 'rival': return { key: 'rival', kind: 'rival', name: COND.old.name, art: 'rt_s_rival', line: `${title}. The giant here has outlived everything: half again the health of any other.`, picks: [
      { label: 'Face it', gain: 'Kill it and choose a mutation twice.', cost: 'The oldest, toughest giant of the sea.', do: none },
    ] };
    case 'bought': return { key: 'bought', kind: 'bought', name: title, art: 'rt_s_bought', line: `${title}: a sea you opened in the Fossil record.`, picks: [
      { label: 'Swim in', gain: 'Its own animals, and the parts they carry.', cost: '', do: none },
    ] };
    default: return null;
  }
}

// ── Making each game's map ──────────────────────────────────────────────────
/** The cell's map: one column for each of the three divisions that move it on (the fourth takes it to where its kind gather). Its places are
 *  the ones open; those the Fossil record opened stand as bought stops. */
export function cellMap(d: Deep, r: () => number = Math.random): Route {
  const spots = d.placesOpen.filter((k) => k !== 'gather').map((k) => ({ key: k, bought: !PLACE_START.includes(k) }));
  return makeRoute(3, r, { fill: () => spots, events: CELL_EVENT_KEYS });
}
/** The Cambrian's map: one column for each sea from the second to the seventh (the last Cambrian sea is the end). A stop is a sea and its
 *  giant, and the year it has: a danger stop is a hunting ground, a calm one a quiet corner, a rival one the old one, the rest the usual
 *  weather. Seas the Fossil record has not opened are left out; those it opened stand as bought stops. */
export function seaMap(s: Sim, r: () => number = Math.random): Route {
  const bought = new Set(FOSSIL_BOONS.filter((b) => b.kind === 'sea').map((b) => b.what)), hard = (s.run?.level ?? 1) >= 4;
  const M = makeRoute(SHORE - 1, r, { events: SEA_EVENT_KEYS, fill: (c) => SITES[c + 1].flatMap((t, site) => (s.shutSeas.has(t.title) ? [] : t.giants.map((g) => ({ key: site + ':' + g, bought: bought.has(t.title) })))) });
  const bag = CONDS.filter((c) => !['refuge', 'hunted', 'old'].includes(c.key) && !(hard && c.easy)).map((c) => c.key);
  for (const n of M.nodes) n.sub = n.kind === 'danger' ? 'hunted' : n.kind === 'calm' ? (hard ? 'calm' : 'refuge') : n.kind === 'rival' ? 'old' : n.kind === 'strange' ? 'calm' : bag[Math.floor(r() * bag.length)];
  return M;
}
/** The pilot's answer to a stop's card: the first pick it can take. */
export function autoPick<T>(a: Arrival<T> | null, g: T) { const p = a?.picks.find((x) => !x.can || x.can(g)); p?.do(g); return p ?? null; }
