/**
 * Round 152 (the stand-in: "a strange place with a speculative-biology event and a choice that has a price ... a calm place to heal or regrow a
 * lost life ... danger (more hunters but a rare part) ... a rival or elite, and a bought sea from the tree"): what happens on arriving at a
 * stop of the route map (src/route.ts), in each game. Every stop that is not a plain way shows a card; a strange stop's card is one of its
 * game's events, each a real piece of biology pushed a little, each with a choice that costs something. The pilot (and the tests) take the
 * first pick. What a pick does is plain arithmetic on the run, so a test can check it.
 */
import type { Deep, DeepPart } from './deep';
import { INVENT, EITHER } from './deep';
import { type Sim, type Genome, live, oval, cloneGenome, clearFor, shedFit } from './sim';
import { makeRoute, type NodeKind, type RNode, type Route } from './route';
import { PLACES, PLACE_START, type PlaceKey } from './places';
import { COND, CONDS } from './run';
import { SHORE, SITES, PART, type PartKey } from './data';
import { FOSSIL_BOONS } from './fossils';

export interface Pick<T> { label: string; gain: string; cost: string; can?: (g: T) => boolean; do: (g: T) => void }
export interface Arrival<T> { key: string; kind: NodeKind; name: string; line: string; science?: string; art: string; picks: Pick<T>[] }
const none = () => {};

// ── The cell ────────────────────────────────────────────────────────────────
/** A gene the cell has not got, any of them (a rare one is not held back by the Fossil record): what the danger stop gives. */
export function rareGene(d: Deep, r: () => number = Math.random): DeepPart | null {
  const fresh = INVENT[1].map((i) => i.key).filter((k) => !d.ulv[k]); return fresh.length ? fresh[Math.floor(r() * fresh.length)] : null;
}
/** Round 153 (the stand-in: "make the strange stops into real choices about the body ... it grafts on, swaps or loses a part ... Each option has
 *  a visible gain and a real price ... The effect must be on screen in play, not just a stat"): an event is made for the cell or animal that
 *  meets it, so a card names the very part it gives or takes. */
export interface EvDef<T> { key: string; name: string; art: string; line: string; science: string; picks: (x: T) => Pick<T>[] }
const gName = (k: DeepPart) => INVENT[1].find((i) => i.key === k)?.name ?? k;
const lower = (x: string) => x.replace(/^(A|An|The) /, (m) => m.toLowerCase());
/** A gene the cell has not got that shows on it (cilia need centrioles; the colony is not a part): an event's gift. */
const newGene = (d: Deep): DeepPart | null => { const q = INVENT[1].map((i) => i.key).filter((k) => !d.ulv[k] && !d.has.has(k) && k !== 'colony' && k !== 'cilia' && k !== 'shell' /* the wall has its own pick */ && !d.shut?.has(k) && !EITHER.some((g) => g.includes(k) && g.some((o) => o !== k && d.has.has(o))) /* round 158: never the either/or partner of a gene worn (it would swap, and the one it names as written over would already be gone) */); return q.length ? q[Math.floor(Math.random() * q.length)] : null; };
/** A part the cell wears now (what an event can take): the most recent first. */
const wornGene = (d: Deep): DeepPart | null => { const q = [...d.has].filter((k) => INVENT[1].some((i) => i.key === k) && k !== 'colony'); return q.length ? q[q.length - 1] : null; };
/** Put a gene on the cell now (and keep it, so it can be fitted again): of an either/or pair, it takes the other's place. */
export function wearGene(d: Deep, k: DeepPart) { for (const g of EITHER) if (g.includes(k)) for (const o of g) if (o !== k) d.has.delete(o); d.unlock(k, 1); d.has.add(k); d.lvs[k] = Math.max(d.lvs[k] ?? 0, d.ulv[k] ?? 1); }
/** Take a gene off the cell, for good: it is not offered again this run. */
export function loseGene(d: Deep, k: DeepPart) { if (d.has.has(k)) d.scars.push(k); d.has.delete(k); delete d.ulv[k]; delete d.lvs[k]; d.fresh = d.fresh.filter((x) => x !== k); }
const lifeDown = (d: Deep) => { d.lifeK -= 1; d.me.max = Math.max(2, d.me.max - 1); d.me.hp = Math.min(d.me.hp, d.me.max); };
const cellCost = (d: Deep, k: DeepPart | null, what: string) => k ? `Your ${lower(gName(k))} ${what}, for good.` : 'One less health, for the rest of the run.';
const cellPay = (d: Deep, k: DeepPart | null) => { if (k) loseGene(d, k); else lifeDown(d); };
export const CELL_EVENTS: Record<string, EvDef<Deep>> = {
  virus: { key: 'virus', name: 'A virus at the membrane', art: 'ev_virus', line: 'A giant virus has clamped onto you and is pushing its genes in. It will copy itself in you, or you will keep what it carries.',
    science: 'About a twelfth of a human genome is old viruses that wrote themselves in and stayed. Some of their genes now do our own work: the placenta is built with one.',
    picks: (d) => { const k = newGene(d), w = wornGene(d), walled = d.has.has('shell'); return [
      { label: 'Let it write itself in', gain: k ? `${gName(k)} grows on you now: a gene you did not have.` : 'Its genes, though you have them all.', cost: 'One less health, for the rest of the run.', do: (x) => { if (k) wearGene(x, k); lifeDown(x); } },
      walled ? { label: 'Burn it out', gain: 'Nothing is written in you, and its pieces feed you: a quarter of a division.', cost: cellCost(d, w, 'burns with it'), do: (x) => { cellPay(x, w); x.me.got += x.need * 0.25; } }
        : { label: 'Wall it out', gain: 'A cell wall grows round you now: two more health.', cost: `You swim a tenth slower${d.has.has('pseudo') ? ', and a walled cell has no false feet' : ''}.`, do: (x) => { wearGene(x, 'shell'); x.me.max += 2; x.me.hp += 2; x.spK *= 0.9; } },
    ]; } },
  drift: { key: 'drift', name: 'Loose genes in the water', art: 'ev_drift', line: 'A cell burst here, and its DNA is drifting in rings and strands. You could take it in, or take in only the water it is in.',
    science: 'Bacteria take up loose DNA from the water and use it: it was how DNA was first shown to carry genes, in 1944. Cells with a nucleus do it far less.',
    picks: (d) => { const k = newGene(d), w = wornGene(d); return [
      { label: 'Take the genes in', gain: k ? `${gName(k)} grows on you now.` : 'Its genes, though you have them all.', cost: w ? `They write over your ${lower(gName(w))}: lost for good.` : 'One less health, for the rest of the run.', do: (x) => { if (k) wearGene(x, k); cellPay(x, w); } },
      { label: 'Swell with the water', gain: 'You grow a third bigger, and a contractile vacuole grows to pump the water out: one more health, for the rest of the run.', cost: 'A bigger cell swims a tenth slower, and is easier to hit.', do: (x) => { x.me.r *= 1.3; x.org.cv = Math.min(3, (x.org.cv ?? 0) + 1); x.lifeK += 1; x.me.max += 1; x.me.hp += 1; x.spK *= 0.9; } },
    ]; } },
  lodger: { key: 'lodger', name: 'The alga that would not die', art: 'ev_lodger', line: 'You swallowed a green alga, and it is still alive inside you, still making food from the light.',
    science: 'Every chloroplast began as a swallowed cell that was never digested. Some sea slugs still steal chloroplasts from the algae they eat and live on their light for months.',
    picks: (d) => [
      { label: 'Keep it', gain: 'Green lodgers grow in you now: they feed you in the light.', cost: 'You swim 8% slower, for the rest of the run.', can: (x) => !x.has.has('symb'), do: (x) => { wearGene(x, 'symb'); x.spK *= 0.92; } },
      { label: 'Digest it, keep its membrane', gain: (d.org.er ?? 0) < 3 ? 'Its folded membrane becomes more of your ER: stings and poisons hurt you less.' : 'Its membrane, though your ER is full grown.', cost: 'The digesting takes a third of your food toward dividing.', do: (x) => { x.org.er = Math.min(3, (x.org.er ?? 0) + 1); x.me.got *= 0.67; } },
    ] },
  cyst: { key: 'cyst', name: 'A cyst in the mud', art: 'ev_cyst', line: 'An old cell of your own kind walled itself up here and waited out bad water. The wall is cracking.',
    science: 'Many protists can turn into cysts, dried and walled, and wake years later. Some cysts in old lake mud have been woken after a century.',
    picks: () => [
      { label: 'Wake it and stay together', gain: 'It joins you: one more cell in your colony, two more health, room for two more parts.', cost: 'Two to feed: every division needs a quarter more food.', do: (x) => { x.cells++; x.me.max += 2; x.me.hp += 2; x.needK *= 1.25; x.evs.push({ k: 'colony' }); } },
      { label: 'Crack it and eat it', gain: 'Healed whole, and a quarter of a division\u2019s food.', cost: 'The noise brings the giant overhead, now.', do: (x) => { x.me.hp = x.me.max; x.me.got += x.need * 0.25; x.nextGiant = x.time + 3; } },
    ] },
  spiro: { key: 'spiro', name: 'A spiral at your edge', art: 'ev_spiro', line: 'A corkscrew bacterium has stuck to your skin and is lashing about. It could drive you along, or be your next meal.',
    science: 'Mixotricha, in the guts of termites, is pushed along by thousands of spiral bacteria stuck to its skin, not by its own hairs. Lynn Margulis thought whips began this way.',
    picks: (d) => { const w = d.has.has('whip') ? 'whip' : d.has.has('cilia') ? 'cilia' : null; return [
      { label: 'Let it drive you', gain: 'A spirochete wriggles at your edge: you swim and turn faster.', cost: w ? `It does your ${lower(gName(w))}\u2019s work, and the ${lower(gName(w))} withers: lost for good.` : 'It feeds on you: one less health, for the rest of the run.', can: (x) => !x.guests.includes('spiro'), do: (x) => { x.guests.push('spiro'); cellPay(x, w); } },
      { label: 'Eat it, keep its motor', gain: (d.org.centri ?? 0) < 3 ? 'Its spinning parts become more of your centrioles: you turn faster, and whips grow from them.' : 'A third of a division\u2019s food: your centrioles are full grown.', cost: 'It lashes as it dies: you lose two health now.', do: (x) => { if ((x.org.centri ?? 0) < 3) x.org.centri = (x.org.centri ?? 0) + 1; else { x.me.got += x.need * 0.33; x.me.r *= 1.05; } x.me.hp = Math.max(1, x.me.hp - 2); } },
    ]; } },
};
/** An event's card, made for the one who meets it. */
export const eventCard = <T,>(e: EvDef<T>, x: T): Arrival<T> => ({ key: e.key, kind: 'strange', name: e.name, line: e.line, science: e.science, art: e.art, picks: e.picks(x) });
export const CELL_EVENT_KEYS = Object.keys(CELL_EVENTS);
/** The card on arriving at a cell stop (null: a plain way on, no card). */
export function cellArrive(d: Deep, n: RNode): Arrival<Deep> | null {
  const P = PLACES[n.key as PlaceKey];
  switch (n.kind) {
    case 'strange': return eventCard(CELL_EVENTS[n.ev ?? 'virus'] ?? CELL_EVENTS.virus, d);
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
/** Round 153: the animal's body as parts (the first animal's own parts made real), to change. */
const body = (s: Sim): Genome => s.me.g.first ? oval(s.me.g, s.tier) : cloneGenome(s.me.g);
const pName = (k: PartKey) => PART[k]?.name ?? k;
const worn = (s: Sim) => live(s.me.g).filter((p) => !p.loan).map((p) => p.k);
/** Grow a part on the animal now, where there is room (a rival part it wears gives way): false if it will not fit. */
export function graft(s: Sim, k: PartKey): boolean { const g = shedFit(clearFor(body(s), k), s.tier, k); if (!g) return false; s.parts.add(k); s.me.g = g; restat(s); return true; }
const canGraft = (s: Sim, k: PartKey) => !!shedFit(clearFor(body(s), k), s.tier, k);
/** Take a part off the animal now. */
export function cut(s: Sim, k: PartKey): boolean { const g = body(s), i = g.parts.findIndex((p) => p.k === k && !p.loan); if (i < 0) return false; const [q] = g.parts.splice(i, 1); (g.lost ??= []).push({ k, s: q.s, side: q.side }); s.me.g = g; restat(s); return true; }
/** The first of these parts that fits, or null. */
const firstFit = (s: Sim, ks: PartKey[]) => ks.find((k) => !worn(s).includes(k) && canGraft(s, k)) ?? null;
/** A part the animal wears, of these groups (in order), for an event to take; never its only mouth. */
const takeable = (s: Sim, groups: string[]) => { const w = worn(s), mouths = w.filter((k) => PART[k]?.group === 'Mouths').length; for (const gr of groups) { const k = [...w].reverse().find((x) => PART[x]?.group === gr && (gr !== 'Mouths' || mouths > 1)); if (k) return k; } return null; };
const resize = (s: Sim, f: number) => { const g = body(s); g.len = Math.max(0.6, Math.min(1.8, g.len * f)); s.me.g = g; restat(s); };
export const SEA_EVENTS: Record<string, EvDef<Sim>> = {
  fluke: { key: 'fluke', name: 'A fluke asks for a ride', art: 'ev_fluke', line: 'A tiny worm has settled on your head. It wants to be carried somewhere a bigger animal will eat you, and it is willing to pay its way.',
    science: 'Parasites that change their hosts are real: a fluke makes snails climb into the light, and a barnacle grows roots through a crab and takes its body over. Some give their host something back.',
    picks: (s) => { const k = firstFit(s, ['leech', 'hooks', 'spine']), t = takeable(s, ['Senses', 'Defense', 'Weapons', 'Movement']); return [
      { label: 'Carry it', gain: k ? `It roots in and grows a ${pName(k)} of its own on you.` : 'It roots in.', cost: 'It drinks from you too: a tenth less health, for the rest of the run.', do: (x) => { if (k) graft(x, k); const e = evK(x); e.hp *= 0.9; restat(x); } },
      { label: 'Scrape it off on rock', gain: 'Healed whole: it was eating you.', cost: t ? `The rock takes your ${pName(t)} with it.` : 'It bites as it goes: 30 DNA.', do: (x) => { if (t) cut(x, t); else x.dna = Math.max(0, x.dna - 30); x.me.hp = x.me.st.hp; } },
    ]; } },
  husk: { key: 'husk', name: 'A giant\u2019s empty moult', art: 'ev_husk', line: 'The whole skin of a giant lies here, hollow, every plate and joint still in place.',
    science: 'Many Cambrian "fossils" are moults, not bodies: an arthropod sheds its whole skin to grow. Hermit crabs still move into what others left behind.',
    picks: (s) => { const k = firstFit(s, ['plate', 'helmet', 'enroll', 'valve']); return [
      { label: 'Wear its plates', gain: k ? `A ${pName(k)} from the husk, on you now.` : 'Its plates, though there is no room on you for them.', cost: 'You swim 8% slower, for the rest of the run.', do: (x) => { if (k) graft(x, k); evK(x).sp *= 0.92; restat(x); } },
      { label: 'Eat the soft lining and grow', gain: 'You grow an eighth longer: more health and a bigger bite.', cost: 'It is half rotten: you lose a third of your health now, and a longer body turns slower.', do: (x) => { resize(x, 1.12); hurt(x, 0.33); } },
    ]; } },
  mat: { key: 'mat', name: 'A glowing mat', art: 'ev_mat', line: 'A mat of old bacteria glows in colours nothing else here has. It is food, and it is not only food.',
    science: 'Microbial mats ruled the sea floor for three billion years before animals grazed them away. Some bacteria glow, and the bobtail squid keeps them in an organ to hide its shadow.',
    picks: (s) => { const m = worn(s).filter((k) => PART[k]?.group === 'Mouths' && k !== 'rasp'), rasp = canGraft(s, 'rasp') || m.length > 0, glow = firstFit(s, ['glow']); return [
      { label: 'Graze it, and change how you eat', gain: rasp ? 'Your mouth becomes a Radula: it strips mats twice as fast and grazes algae.' : '80 DNA, now.', cost: rasp && m.length ? `You lose your ${[...new Set(m.map(pName))].join(' and ')}${m.some((k) => PART[k]?.meat) ? ': no more biting meat' : ''}.` : 'It is poison: you lose two fifths of your health.', do: (x) => { if (rasp) { for (const k of m) cut(x, k); if (!graft(x, 'rasp')) x.dna += 80; } else { x.dna += 80; hurt(x, 0.4); } } },
      { label: 'Take its light into you', gain: glow ? 'Its bacteria move into a Lantern organ on you: you see in the dark, and it draws small prey.' : '20 DNA, now.', cost: 'The light shows you to hunters too: a tenth less health, for the rest of the run.', do: (x) => { if (glow) graft(x, glow); else x.dna += 20; evK(x).hp *= 0.9; restat(x); } },
    ]; } },
  twin: { key: 'twin', name: 'Your egg has split', art: 'ev_twin', line: 'One of your eggs has split in two inside its shell: two of the same young, curled together and not quite apart.',
    science: 'Polyembryony: armadillos always have identical quadruplets from one egg. Twins that do not finish splitting are joined, and some share one body with doubled parts.',
    picks: (s) => { const g = body(s), side = g.parts.find((p) => p.side && !p.loan && !g.parts.some((q) => q.k === p.k && q.side === -p.side)); return [
      { label: 'Let both hatch', gain: 'One more egg: a life in hand.', cost: 'Both hatch small: your line is a tenth smaller from now on, with less health.', do: (x) => { x.run!.eggs++; resize(x, 0.9); } },
      { label: 'Let them grow as one', gain: side ? `The twin\u2019s half grows into you: a second ${pName(side.k)}, on your other side.` : 'The twin\u2019s half grows into you: a fuller body, a fifth more health.', cost: 'Two bodies\u2019 weight: you swim a tenth slower, for the rest of the run.', do: (x) => { const b = body(x), p = side && b.parts.find((q) => q.k === side.k && q.side === side.side && !q.loan); if (p) { b.parts.push({ ...JSON.parse(JSON.stringify(p)), side: -p.side as -1 | 1 }); x.me.g = b; } else { b.girth = b.girth.map((v) => v * 1.15); x.me.g = b; evK(x).hp *= 1.2; } evK(x).sp *= 0.9; restat(x); } },
    ]; } },
  polyps: { key: 'polyps', name: 'Polyps settle on you', art: 'ev_polyps', line: 'Larvae of little stinging polyps have settled on your skin. They want a ride to where the food is, and they sting.',
    science: 'Hermit crabs carry sea anemones on their shells: the anemone stings what comes for the crab, and eats its leftovers. A crab moving house takes its anemones with it.',
    picks: (s) => { const k = firstFit(s, ['guard', 'venom', 'quills']), t = takeable(s, ['Defense', 'Senses', 'Weapons', 'Movement']); return [
      { label: 'Let them grow', gain: k ? `${pName(k)} grow on you: they sting what grabs you.` : 'They settle, though there is no room on you.', cost: 'They take a share of every meal: a tenth less DNA from each.', do: (x) => { if (k) graft(x, k); evK(x).dna *= 0.9; } },
      { label: 'Roll them off in the sand', gain: '40 DNA: you eat the ones you crush.', cost: t ? `The sand grinds off your ${pName(t)} too.` : 'They sting you as they go: a quarter of your health.', do: (x) => { x.dna += 40; if (t) cut(x, t); else hurt(x, 0.25); } },
    ]; } },
};
export const SEA_EVENT_KEYS = Object.keys(SEA_EVENTS);
/** The card on arriving at a Cambrian stop. title: the sea's name. */
export function seaArrive(s: Sim, n: RNode, title: string): Arrival<Sim> | null {
  switch (n.kind) {
    case 'strange': return eventCard(SEA_EVENTS[n.ev ?? 'fluke'] ?? SEA_EVENTS.fluke, s);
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
  return makeRoute(3, r, { fill: (c) => spots.map((x) => ({ ...x, name: x.key + '@' + c })) /* a kind of water can come again further on: the cell drifts between waters, it does not visit named seas */, events: CELL_EVENT_KEYS });
}
/** The Cambrian's map: one column for each sea from the second to the seventh (the last Cambrian sea is the end). A stop is a sea and its
 *  giant, and the year it has: a danger stop is a hunting ground, a calm one a quiet corner, a rival one the old one, the rest the usual
 *  weather. Seas the Fossil record has not opened are left out; those it opened stand as bought stops. */
export function seaMap(s: Sim, r: () => number = Math.random): Route {
  const bought = new Set(FOSSIL_BOONS.filter((b) => b.kind === 'sea').map((b) => b.what)), hard = (s.run?.level ?? 1) >= 4;
  const M = makeRoute(SHORE - 1, r, { events: SEA_EVENT_KEYS, fill: (c) => SITES[c + 1].flatMap((t, site) => (s.shutSeas.has(t.title) ? [] : t.giants.map((g) => ({ key: site + ':' + g, bought: bought.has(t.title), name: t.title })))) });
  const bag = CONDS.filter((c) => !['refuge', 'hunted', 'old'].includes(c.key) && !(hard && c.easy)).map((c) => c.key);
  for (const n of M.nodes) n.sub = n.kind === 'feast' ? 'feast' /* round 158: the great bloom */ : n.kind === 'danger' ? 'hunted' : n.kind === 'calm' ? (hard ? 'calm' : 'refuge') : n.kind === 'rival' ? 'old' : n.kind === 'strange' ? 'calm' : bag[Math.floor(r() * bag.length)];
  return M;
}
/** The pilot's answer to a stop's card: the first pick it can take. */
export function autoPick<T>(a: Arrival<T> | null, g: T) { const p = a?.picks.find((x) => !x.can || x.can(g)); p?.do(g); return p ?? null; }
