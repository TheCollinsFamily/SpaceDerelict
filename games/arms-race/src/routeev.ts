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
import { makeRoute, here as mapHere, reach, type NodeKind, type RNode, type Route } from './route';
import { PLACES, PLACE_START, type PlaceKey } from './places';
import { COND, CONDS } from './run';
import { SHORE, SITES, PART, BEAST, type PartKey } from './data';
import { FOSSIL_BOONS } from './fossils';

export interface Pick<T> { label: string; gain: string; cost: string; can?: (g: T) => boolean; do: (g: T) => void }
export interface Arrival<T> { /** round 168: a header in place of the kind's own */ head?: string; key: string; kind: NodeKind; name: string; line: string; science?: string; art: string; picks: Pick<T>[] }
const none = () => {};

/** Round 160 (the stand-in: "some event picks should leave something that shows on the map later ... a parasite you carried becomes a later stop,
 *  the eggs you stole bring a hunting parent onto your path, or a colony cell opens a new branch. That way a choice still matters three stops on"):
 *  what a pick leaves on the route map, to meet later. short: the words on the stop; line: what its card says. */
export const MARKS: Record<string, { short: string; line: string }> = {
  mother: { short: 'Her mother', line: 'The mother of the eggs you ate hunts here, and she has your smell.' },
  fluke: { short: 'Fluke off', line: 'The fluke you carry wants off here, onto a bigger animal.' },
  bloom: { short: 'Parasite', line: 'The parasite you swallowed with the burst giant blooms in you here.' },
  colony: { short: 'Colony', line: 'A rich water only a colony can hold: two of you opened this way.' },
};
type Map0 = Route | null | undefined;
/** The stop an earlier choice can be left on: one the player can still reach, `ahead` columns past where they are (one, if that is past the end);
 *  never the old giant, a bought stop or one already marked. Null if there is none. */
export function spotAhead(R: Map0, ahead = 2): RNode | null {
  if (!R) return null; const h = mapHere(R), base = h ? h.col : -1, open = reach(R);
  for (const a of [ahead, 1]) { const col = base + a; if (col >= R.cols || col < 0) continue; const q = R.nodes.filter((n) => n.col === col && open.has(n.id) && !n.mark && n.kind !== 'rival' && n.kind !== 'bought'); if (q.length) return q[Math.floor(q.length / 2)]; }
  return null;
}
/** Leave a mark on that stop: it becomes a stop of this kind (and this event, for a strange one). */
export function markAhead(R: Map0, mark: string, kind: NodeKind, ev?: string, ahead = 2): RNode | null { const n = spotAhead(R, ahead); if (!n) return null; n.kind = kind; n.mark = mark; if (ev) n.ev = ev; else delete n.ev; return n; }
/** The words a pick's card adds when it leaves a mark (empty when there is no stop left to put it on). */
const ahead = (R: Map0, t: string) => (spotAhead(R) ? ' ' + t : '');
/** A colony opens a new way: a rich water in the next column, joined from where the cell is and on to the column after. */
export function addBranch(d: Deep): RNode | null {
  const R = d.map; if (!R) return null; const h = mapHere(R), col = (h ? h.col : -1) + 1; if (col >= R.cols) return null;
  const inCol = R.nodes.filter((n) => n.col === col), taken = new Set(inCol.map((n) => n.lane)), want = h ? h.lane : 0;
  let lane = [...Array(R.lanes).keys()].filter((l) => !taken.has(l)).sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0]; if (lane === undefined) lane = R.lanes++;
  const keys = new Set(inCol.map((n) => n.key)), key = d.placesOpen.find((k) => k !== 'gather' && !keys.has(k)) ?? inCol[0]?.key ?? 'mat';
  const n: RNode = { id: R.nodes.length, col, lane, kind: 'feast', key, mark: 'colony', next: [] }; R.nodes.push(n); if (h) h.next.push(n.id);
  const nx = R.nodes.filter((m) => m.col === col + 1).sort((a, b) => Math.abs(a.lane - lane) - Math.abs(b.lane - lane)); n.next = nx.slice(0, 2).map((m) => m.id).sort((a, b) => R.nodes[a].lane - R.nodes[b].lane);
  if (h) h.next.sort((a, b) => R.nodes[a].lane - R.nodes[b].lane); return n;
}
/** Events that only come as a mark left by an earlier pick: never dealt to a map at random. */
const FOLLOW = new Set(['bloomout', 'flukeout']);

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
    picks: (d) => [
      { label: 'Wake it and stay together', gain: 'It joins you: one more cell in your colony, two more health, room for two more parts.' + (d.map && (mapHere(d.map)?.col ?? -1) + 1 < d.map.cols ? ' Together you open a new way: a rich water only a colony reaches, next on your map.' : ''), cost: 'Two to feed: every division needs a quarter more food.', do: (x) => { x.cells++; x.me.max += 2; x.me.hp += 2; x.needK *= 1.25; x.evs.push({ k: 'colony' }); addBranch(x); } },
      { label: 'Crack it and eat it', gain: 'Healed whole, and a quarter of a division\u2019s food.', cost: 'The noise brings the giant overhead, now.', do: (x) => { x.me.hp = x.me.max; x.me.got += x.need * 0.25; x.nextGiant = x.time + 3; } },
    ] },
  spiro: { key: 'spiro', name: 'A spiral at your edge', art: 'ev_spiro', line: 'A corkscrew bacterium has stuck to your skin and is lashing about. It could drive you along, or be your next meal.',
    science: 'Mixotricha, in the guts of termites, is pushed along by thousands of spiral bacteria stuck to its skin, not by its own hairs. Lynn Margulis thought whips began this way.',
    picks: (d) => { const w = d.has.has('whip') ? 'whip' : d.has.has('cilia') ? 'cilia' : null; return [
      { label: 'Let it drive you', gain: 'A spirochete wriggles at your edge: you swim and turn faster.', cost: w ? `It does your ${lower(gName(w))}\u2019s work, and the ${lower(gName(w))} withers: lost for good.` : 'It feeds on you: one less health, for the rest of the run.', can: (x) => !x.guests.includes('spiro'), do: (x) => { x.guests.push('spiro'); cellPay(x, w); } },
      { label: 'Eat it, keep its motor', gain: (d.org.centri ?? 0) < 3 ? 'Its spinning parts become more of your centrioles: you turn faster, and whips grow from them.' : 'A third of a division\u2019s food: your centrioles are full grown.', cost: 'It lashes as it dies: you lose two health now.', do: (x) => { if ((x.org.centri ?? 0) < 3) x.org.centri = (x.org.centri ?? 0) + 1; else { x.me.got += x.need * 0.33; x.me.r *= 1.05; } x.me.hp = Math.max(1, x.me.hp - 2); } },
    ]; } },
  /* ── Round 159 (the stand-in: "at least 8 written events per game, each with 2–3 options ... Some options only appear for certain parts or
   *  body plans"): four more for the cell. An option a part or a shape opens is only dealt to a cell that has it, and says so. As round 153 asked,
   *  every choice shows on the cell: its size, its organelles, its genes or its colony change. */
  /* round 160: a stop the burst giant's parasite leaves on the map (MARKS.bloom); never dealt at random */
  bloomout: { key: 'bloomout', name: 'Your parasite blooms', art: 'ev_bloomout', line: 'The parasite bacterium you took in with the burst giant has been eating and dividing inside you all this time. Now it fills you.',
    science: 'Some bacteria live inside amoebae and other protists, safe from the world, multiplying until they burst their host. Legionella, the cause of Legionnaires\u2019 disease, lives this way in amoebae.',
    picks: () => [
      { label: 'Burst it out through your skin', gain: 'The parasite is gone: the health it took comes back.', cost: 'It tears you open on the way out: you are a tenth smaller.', do: (x) => { x.lifeK += 1; x.me.max += 1; x.me.hp += 1; x.me.r *= 0.9; } },
      { label: 'Wall it in and farm it', gain: 'Walled in a vacuole it makes food for you: every division needs a tenth less food, and lysosomes grow to keep it.', cost: 'It keeps the health it took.', do: (x) => { x.needK *= 0.9; x.org.lyso = Math.min(3, (x.org.lyso ?? 0) + 1); x.farmed = true /* round 161: the campaign hands it on (Gut lodgers) */; } },
    ] },
  broth: { key: 'broth', name: 'A burst giant', art: 'ev_broth', line: 'Something far bigger than you has burst here. Its insides hang in the water in a cloud, and the bacteria are already coming for it.',
    science: 'When a cell dies and bursts, bacteria bloom on it within minutes. Some protists live by following such clouds, and some giant amoebae swallow a whole dead cell at a time.',
    picks: (d) => [
      { label: 'Gorge on it', gain: 'Half a division\u2019s food, now: you swell a sixth bigger.', cost: 'A parasite bacterium comes in with it and stays: one less health, for the rest of the run.' + ahead(d.map, 'Two waters on, it blooms in you (a stop on your map).'), do: (x) => { x.me.got += x.need * 0.5; x.me.r *= 1.16; lifeDown(x); markAhead(x.map, 'bloom', 'strange', 'bloomout'); } },
      { label: 'Eat the bacteria that eat it', gain: 'Healed whole, and more lysosomes grow in you to digest them: a quarter of a division\u2019s food.', cost: 'The cloud draws the giant overhead, now.', do: (x) => { x.me.got += x.need * 0.25; x.me.hp = x.me.max; x.org.lyso = Math.min(3, (x.org.lyso ?? 0) + 1); x.nextGiant = x.time + 3; } },
      ...(d.has.has('pseudo') ? [{ label: 'False feet: flow round all of it', gain: 'You wrap the whole cloud: a full division\u2019s food, healed whole, and a fifth bigger.', cost: 'So full you swim 8% slower, for the rest of the run.', do: (x: Deep) => { x.me.got += x.need; x.me.hp = x.me.max; x.me.r *= 1.2; x.spK *= 0.92; } }] : []),
    ] },
  snare: { key: 'snare', name: 'A tentacle has you', art: 'ev_snare', line: 'A stalked hunter has stuck a sucking tentacle into your skin. It does not chase: it waits, and drinks.',
    science: 'Suctorians are ciliates that lose their hairs as adults, stand on a stalk and suck other ciliates dry through hollow tentacles, like drinking straws.',
    picks: (d) => [
      { label: 'Tear free', gain: 'Smaller and lighter: you swim a tenth faster, for the rest of the run.', cost: 'You leave a tenth of yourself on the tentacle, and one health for the rest of the run.', do: (x) => { x.me.r *= 0.9; x.spK *= 1.1; lifeDown(x); } },
      { label: 'Wait until it lets go', gain: 'Your peroxisomes grow to clear its juices from you: you keep every part.', cost: 'You lose two health now.', do: (x) => { x.me.hp = Math.max(1, x.me.hp - 2); x.org.perox = Math.min(3, (x.org.perox ?? 0) + 1); } },
      ...(d.has.has('zap') ? [{ label: 'Charged skin: shock it off', gain: 'It lets go, and you eat the burnt tip: a quarter of a division, and a little bigger.', cost: 'The shock costs you one health now.', do: (x: Deep) => { x.me.hp = Math.max(1, x.me.hp - 1); x.me.got += x.need * 0.25; x.me.r *= 1.06; } }]
        : d.has.has('shell') ? [{ label: 'Cell wall: let it slide off', gain: 'It cannot get through: you keep every part and every health, and your Golgi thickens the wall where it pushed.', cost: 'It holds you while it tries: the giant has time to find you.', do: (x: Deep) => { x.nextGiant = x.time + 4; x.org.golgi = Math.min(3, (x.org.golgi ?? 0) + 1); } }] : []),
    ] },
  swarm: { key: 'swarm', name: 'A fog of bacteria', art: 'ev_swarm', line: 'The water ahead is thick with bacteria, a swarm so dense it clouds the light. They are food, and they are many.',
    science: 'Bacteria talk to each other with chemicals, and when enough gather they change together: they glow, or build a slime city. It is called quorum sensing.',
    picks: (d) => [
      { label: 'Eat a way through', gain: 'Half a division\u2019s food, now: you come out a sixth bigger.', cost: 'Big and full, you swim 8% slower, for the rest of the run.', do: (x) => { x.me.got += x.need * 0.5; x.me.r *= 1.16; x.spK *= 0.92; } },
      { label: 'Let them coat you', gain: 'A living film on you, a tenth thicker: one more health, for the rest of the run.', cost: 'They take their share: every division needs a tenth more food.', do: (x) => { x.lifeK += 1; x.me.max += 1; x.me.hp += 1; x.needK *= 1.1; x.me.r *= 1.1; } },
      ...(d.has.has('lure') ? [{ label: 'Sweet lure: call the swarm to you', gain: 'They pour in to your sugar, and lysosomes grow to take them: half a division now, and every division needs a tenth less food.', cost: 'Every hunter smells it too: the giant comes now.', do: (x: Deep) => { x.me.got += x.need * 0.5; x.needK *= 0.9; x.org.lyso = Math.min(3, (x.org.lyso ?? 0) + 1); x.nextGiant = x.time + 2; } }]
        : d.has.has('glow') ? [{ label: 'Cold light: glow with them', gain: 'They take you for one of them and feed you: healed whole, and a little bigger.', cost: 'Your light shows you to hunters: one less health, for the rest of the run.', do: (x: Deep) => { x.me.got += x.need * 0.25; x.me.r *= 1.06; x.me.hp = x.me.max; lifeDown(x); } }] : []),
    ] },
  mate: { key: 'mate', name: 'A stranger of your kind', art: 'ev_mate', line: 'Another cell of your own kind has drifted against you, and its membrane is opening to yours.',
    science: 'Two single cells can fuse and mix their genes, then split again: syngamy, the first sex. Paramecia pair up and swap half their nuclei through a bridge between them.',
    picks: (d) => { const k = newGene(d), w = wornGene(d); return [
      { label: 'Fuse and mix your genes', gain: (k ? `${gName(k)} grows on you now` : 'Its genes, though you have them all, and its body: a tenth bigger') + ', and you are healed whole.', cost: w ? `Its genes write over your ${lower(gName(w))}: lost for good.` : 'One less health, for the rest of the run.', do: (x) => { if (k) wearGene(x, k); else x.me.r *= 1.1; cellPay(x, w); x.me.hp = x.me.max; } },
      { label: 'Eat it', gain: 'Half a division\u2019s food, now: a sixth bigger.', cost: 'It is your own kind: its poisons are made for you. You lose two health now.', do: (x) => { x.me.got += x.need * 0.5; x.me.r *= 1.16; x.me.hp = Math.max(1, x.me.hp - 2); } },
      ...(d.form === 'star' || d.form === 'flat' ? [{ label: `${d.form === 'star' ? 'Star' : 'Flat'} shape: lock arms and stay`, gain: 'It joins you: one more cell in your colony, two more health.' + (d.map && (mapHere(d.map)?.col ?? -1) + 1 < d.map.cols ? ' Together you open a new way: a rich water only a colony reaches, next on your map.' : ''), cost: 'Two to feed: every division needs a quarter more food.', do: (x: Deep) => { x.cells++; x.me.max += 2; x.me.hp += 2; x.needK *= 1.25; x.evs.push({ k: 'colony' }); addBranch(x); } }] : []),
    ]; } },
};
/** An event's card, made for the one who meets it. */
export const eventCard = <T,>(e: EvDef<T>, x: T): Arrival<T> => ({ key: e.key, kind: 'strange', name: e.name, line: e.line, science: e.science, art: e.art, picks: e.picks(x) });
export const CELL_EVENT_KEYS = Object.keys(CELL_EVENTS).filter((k) => !FOLLOW.has(k));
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
/** Round 159: what a body plan opens on an event: the plan the line began with, or a body that now has that plan's look. */
const crawlerOf = (s: Sim) => s.run?.plan === 'crawler' || s.me.g.shell === 'shield';
const serpentOf = (s: Sim) => s.run?.plan === 'serpent' || (!s.me.g.first && ((s.me.g.segs ?? 0) >= 3 || s.me.g.shape === 'worm'));
const torpedoOf = (s: Sim) => s.run?.plan === 'torpedo' || s.me.g.shape === 'fish';
export const SEA_EVENTS: Record<string, EvDef<Sim>> = {
  fluke: { key: 'fluke', name: 'A fluke asks for a ride', art: 'ev_fluke', line: 'A tiny worm has settled on your head. It wants to be carried somewhere a bigger animal will eat you, and it is willing to pay its way.',
    science: 'Parasites that change their hosts are real: a fluke makes snails climb into the light, and a barnacle grows roots through a crab and takes its body over. Some give their host something back.',
    picks: (s) => { const k = firstFit(s, ['leech', 'hooks', 'spine']), t = takeable(s, ['Senses', 'Defense', 'Weapons', 'Movement']); return [
      { label: 'Carry it', gain: k ? `It roots in and grows a ${pName(k)} of its own on you.` : 'It roots in.', cost: 'It drinks from you too: a tenth less health, for the rest of the run.' + ahead(s.run?.map, 'Two seas on, it wants off (a stop on your map).'), do: (x) => { if (k) { graft(x, k); if (x.run) x.run.fluke = k; } const e = evK(x); e.hp *= 0.9; restat(x); const n = markAhead(x.run?.map, 'fluke', 'strange', 'flukeout'); if (n) n.sub = 'calm'; } },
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
  /* ── Round 159: four more for the Cambrian, with options the body plan or a part opens. Every choice shows on the body (round 153). */
  /* round 160: the stop where the fluke you carried gets off (MARKS.fluke); never dealt at random */
  flukeout: { key: 'flukeout', name: 'The fluke gets off', art: 'ev_flukeout', line: 'The fluke on your head has been waiting for this sea. A bigger animal swims here, and it wants to be eaten by it, with you or without you.',
    science: 'A fluke\u2019s life runs through two or three hosts, and it changes each one so it gets eaten by the next: snails climb into the light, ants cling to grass tips, fish swim near the surface where the birds are.',
    picks: (s) => { const k = (s.run?.fluke as PartKey | undefined), has = !!k && worn(s).includes(k), t = has ? k! : takeable(s, ['Weapons', 'Senses']); return [
      { label: 'Let it go to its next host', gain: 'It leaves you whole: the health it drank is yours again.', cost: t ? `It takes the ${pName(t)} it grew on you with it.` : 'It tears loose: you come out smaller.', do: (x) => { if (t) cut(x, t); else resize(x, 0.94); evK(x).hp /= 0.9; if (x.run) delete x.run.fluke; restat(x); } },
      { label: 'Keep carrying it', gain: 'It pays to stay: 50 DNA, and it fattens you for its next host.', cost: 'It still drinks from you: a tenth less health again, for the rest of the run.', do: (x) => { x.dna += 50; resize(x, 1.05); evK(x).hp *= 0.9; restat(x); } },
    ]; } },
  carcass: { key: 'carcass', name: 'A drowned giant', art: 'ev_carcass', line: 'The body of a giant lies on the sea floor, still whole. Nothing has dared it yet.',
    science: 'A dead whale on the deep floor feeds a whole town of animals for decades: a whale fall. Bone-eating worms live nowhere else.',
    picks: (s) => { const t = takeable(s, ['Senses', 'Movement', 'Defense']), crawl = crawlerOf(s), k = crawl ? firstFit(s, ['plate', 'helmet', 'enroll']) : null, pouch = canGraft(s, 'pouch') && !worn(s).includes('pouch'); return [
      { label: 'Eat the carcass', gain: '80 DNA, now.', cost: t ? `A tapeworm comes in with it and eats your ${pName(t)} away.` : 'A tapeworm comes in with it and swells you: a tenth less DNA from every meal.', do: (x) => { x.dna += 80; if (t) cut(x, t); else { resize(x, 1.06); evK(x).dna *= 0.9; } } },
      { label: 'Lay your eggs in it', gain: pouch ? 'One more egg, and a Brood pouch grows on you to carry the next.' : 'One more egg: your young hatch on a feast.', cost: pouch ? 'The scavengers come while you lay: you lose a third of your health now.' : 'The scavengers come while you lay: a third of your health now, and laying leaves you smaller.', do: (x) => { x.run!.eggs++; if (pouch) graft(x, 'pouch'); else resize(x, 0.94); hurt(x, 0.33); } },
      ...(crawl ? [{ label: 'Shield crawler: moult inside its ribs', gain: (k ? `Healed whole, and a ${pName(k)} grows on you in the safety of its bones.` : 'Healed whole, and you come out of the moult bigger.'), cost: 'The moult takes time: 30 DNA spent.', do: (x: Sim) => { if (k) graft(x, k); else resize(x, 1.06); x.me.hp = x.me.st.hp; x.dna = Math.max(0, x.dna - 30); } }] : []),
    ]; } },
  crevice: { key: 'crevice', name: 'Pinned against the rock', art: 'ev_crevice', line: 'A hunter\u2019s arm has caught you and holds you against the rock. It is pulling you toward its mouth.',
    science: 'Lizards drop their tails, crabs their claws, and some worms let their back half go to escape. Shedding a part to live is called autotomy, and the part often grows back.',
    picks: (s) => { const t = takeable(s, ['Movement', 'Weapons', 'Senses', 'Defense']), mus = canGraft(s, 'muscle') && !worn(s).includes('muscle'), k = firstFit(s, ['plate', 'helmet', 'enroll']), out: Pick<Sim>[] = [
      { label: 'Shed a limb to escape', gain: 'Lighter, and you remember: 12% faster, for the rest of the run.', cost: t ? `Your ${pName(t)} stays in its grip.` : 'You let your back end go: a shorter body, with less health.', do: (x) => { if (t) cut(x, t); else resize(x, 0.9); evK(x).sp *= 1.12; restat(x); } },
      { label: 'Fight free', gain: mus ? 'You bite until it lets go: 40 DNA, and the fight builds Muscle in you.' : 'You bite until it lets go: 40 DNA, and you come out bigger for it.', cost: 'You lose 40% of your health now.', do: (x) => { if (mus) graft(x, 'muscle'); else resize(x, 1.05); hurt(x, 0.4); x.dna += 40; } },
    ];
    if (crawlerOf(s)) out.push({ label: 'Shield crawler: wedge in under your shield', gain: k ? `It cannot lever you out: you lose nothing, rest there (healed a quarter), and your shield grows a ${pName(k)}.` : 'It cannot lever you out: you lose nothing, rest there (healed a quarter), and come out bigger.', cost: 'It waits you out: 25 DNA of feeding lost.', do: (x) => { if (k) graft(x, k); else resize(x, 1.04); x.me.hp = Math.min(x.me.st.hp, x.me.hp + x.me.st.hp * 0.25); x.dna = Math.max(0, x.dna - 25); } });
    else if (serpentOf(s)) out.push({ label: 'Long body: slip through the crack', gain: 'You pour out of its grip whole, and come out longer and faster: 6% faster, for the rest of the run.', cost: 'The rock scrapes you: you lose 15% of your health now.', do: (x) => { resize(x, 1.06); hurt(x, 0.15); evK(x).sp *= 1.06; restat(x); } });
    else if (worn(s).includes('ink')) out.push({ label: 'Ink: blind it and go', gain: 'You keep every part, and it loses you in the cloud.', cost: 'The ink takes time to make again: 30 DNA, and you come out smaller for the effort.', do: (x) => { resize(x, 0.96); x.dna = Math.max(0, x.dna - 30); } });
    return out; } },
  upwell: { key: 'upwell', name: 'The cold rising', art: 'ev_upwell', line: 'Cold water is welling up from the deep here, dark and thick with food, and cold enough to slow a heart.',
    science: 'Where deep water rises, it brings up what sank: the richest fishing grounds on Earth are upwellings. The cold also holds more oxygen than warm water.',
    picks: (s) => { const gill = worn(s).includes('gill'), more = gill && canGraft(s, 'gill'); return [
      { label: 'Feed in it', gain: '70 DNA, now, and you grow fat against the cold.', cost: 'The cold gets into you: a tenth less health, for the rest of the run.', do: (x) => { x.dna += 70; resize(x, 1.06); evK(x).hp *= 0.9; restat(x); } },
      { label: 'Ride it up and away', gain: 'It throws you along: 10% faster, for the rest of the run.', cost: 'The cold shock takes a third of your health now, and you come out of it smaller.', do: (x) => { evK(x).sp *= 1.1; resize(x, 0.94); hurt(x, 0.33); restat(x); } },
      ...(gill ? [{ label: 'Gills: breathe the cold deep', gain: more ? 'Your gills drink the rich cold and a second gill grows: healed whole, and a tenth more health for the rest of the run.' : 'Your gills drink the rich cold: healed whole, a tenth more health for the rest of the run, and you grow on it.', cost: 'They grow big to do it: you swim 5% slower, for the rest of the run.', do: (x: Sim) => { if (more) graft(x, 'gill'); else resize(x, 1.05); evK(x).hp *= 1.1; evK(x).sp *= 0.95; restat(x); x.me.hp = x.me.st.hp; } }] : []),
    ]; } },
  /* Round 168 (the stand-in: "Add 2-3 events in the seas that offer trade-offs, such as a carcass, a toxic bloom, or a burrow with an egg"; the
   * carcass and another animal's eggs were there already): a red tide, a burrow with an egg in it, a warm seep. */
  redtide: { key: 'redtide', name: 'A red tide', art: 'ev_redtide', line: 'The water ahead has turned the colour of rust. Small animals lie dead in it by the thousand, and the bloom that killed them is still in the water.',
    science: 'Some algae poison the water when they bloom: red tides still kill fish, birds and whales. The dead feed the scavengers for weeks.',
    picks: (s) => { const slime = worn(s).includes('slime'); return [
      { label: 'Feed through it', gain: '90 DNA, now: the dead are everywhere, and you grow fat on them.', cost: 'The poison gets in: you lose 40% of your health now, and a twentieth of it for the rest of the run.', do: (x) => { x.dna += 90; resize(x, 1.05); hurt(x, 0.4); evK(x).hp *= 0.95; restat(x); } },
      { label: 'Wait for it to clear', gain: 'Healed whole while you wait at its edge.', cost: 'The others eat first: 30 DNA of feeding lost, and you come out of the wait thinner.', do: (x) => { resize(x, 0.95); x.me.hp = x.me.st.hp; x.dna = Math.max(0, x.dna - 30); } },
      ...(slime ? [{ label: 'Slime: coat yourself and go in', gain: '70 DNA, now, the poison slides off you, and you grow on the dead.', cost: 'The slime is spent on it: you lose 10% of your health now.', do: (x: Sim) => { x.dna += 70; resize(x, 1.04); hurt(x, 0.1); } }] : []),
    ]; } },
  burrow: { key: 'burrow', name: 'An egg in a burrow', art: 'ev_burrow', line: 'A burrow opens in the mud, and just inside it lies a single big egg. Whatever dug the burrow is deeper in, and it is not asleep.',
    science: 'Many Cambrian animals lived in burrows, and their tunnels are the commonest fossils of the age. Some living mantis shrimps guard a single clutch in their burrow for months.',
    picks: (s) => { const dig = worn(s).includes('shovel'), k = firstFit(s, ['hooks', 'gnath', 'mandible']); return [
      { label: 'Snatch the egg', gain: 'One more egg: a life in hand.', cost: 'The owner strikes out of the dark: you lose 30% of your health, and a bite of you goes with it.', do: (x) => { x.run!.eggs++; resize(x, 0.95); hurt(x, 0.3); } },
      { label: 'Wait at the mouth and take the owner', gain: k ? `80 DNA, and you take its ${pName(k)} for your own.` : '80 DNA, and you grow on it.', cost: 'It fights in its own tunnel: you lose half your health.', do: (x) => { x.dna += 80; if (k) graft(x, k); else resize(x, 1.06); hurt(x, 0.5); } },
      ...(dig ? [{ label: 'Digging scoop: dig in from the side', gain: 'One more egg, it never wakes, and the digging builds you up.', cost: 'The digging takes time: 25 DNA of feeding lost.', do: (x: Sim) => { x.run!.eggs++; resize(x, 1.04); x.dna = Math.max(0, x.dna - 25); } }] : []),
    ]; } },
  vent: { key: 'vent', name: 'A warm seep', art: 'ev_vent', line: 'Warm water seeps up through the floor here, and orange mats of bacteria grow thick around it. Everything near it grows fast.',
    science: 'Seeps and vents feed life with chemicals, not sunlight. Warm water speeds up growth, but holds less oxygen, so animals there run short of breath.',
    picks: (s) => { const gill = worn(s).includes('gill'); return [
      { label: 'Grow in the warmth', gain: 'You come out bigger, with a tenth more health for the rest of the run.', cost: 'The warm water holds little air: you swim 6% slower, for the rest of the run.', do: (x) => { resize(x, 1.08); evK(x).hp *= 1.1; evK(x).sp *= 0.94; restat(x); } },
      { label: 'Graze its mats', gain: '60 DNA, now, and you grow on them.', cost: 'The hot water scalds: you lose a quarter of your health now.', do: (x) => { x.dna += 60; resize(x, 1.05); hurt(x, 0.25); } },
      ...(gill ? [{ label: 'Gills: breathe its rich water', gain: 'Healed whole, 30 DNA, and you grow in the rich water.', cost: 'Your gills swell in the heat: you swim 3% slower, for the rest of the run.', do: (x: Sim) => { resize(x, 1.04); x.me.hp = x.me.st.hp; x.dna += 30; evK(x).sp *= 0.97; restat(x); } }] : []),
    ]; } },
  clutch: { key: 'clutch', name: 'Another animal\u2019s eggs', art: 'ev_clutch', line: 'A clutch of eggs is stuck to the rock, not yours. Their mother is nowhere to be seen.',
    science: 'Some fish lay their eggs in other fishes\u2019 nests, and the cuckoo catfish has its young eat the hosts\u2019 eggs. Brood parasites are found in birds, fish and insects.',
    picks: (s) => { const lure = worn(s).includes('lure'), fast = torpedoOf(s), pouch = canGraft(s, 'pouch') && !worn(s).includes('pouch'); return [
      { label: 'Eat them', gain: '60 DNA, now, and you grow on them.', cost: 'Their mother comes back as you eat: you lose a quarter of your health.' + ahead(s.run?.map, 'And she follows: two seas on, a hunting ground on your map is hers.'), do: (x) => { x.dna += 60; resize(x, 1.06); hurt(x, 0.25); const n = markAhead(x.run?.map, 'mother', 'danger'); if (n) n.sub = 'hunted'; } },
      { label: 'Raise them as your own', gain: pouch ? 'One more egg, carried in a Brood pouch that grows on you.' : 'One more egg: a life in hand.', cost: pouch ? 'Feeding them takes from you: 15% less DNA from every meal.' : 'Feeding them takes from you: 15% less DNA from every meal, and you grow thin.', do: (x) => { x.run!.eggs++; if (pouch) graft(x, 'pouch'); else resize(x, 0.94); evK(x).dna *= 0.85; } },
      ...(lure ? [{ label: 'Lure: bait it with them', gain: 'Your lure smells of eggs now: a fifth more DNA from every meal.', cost: 'Heavy with them, you swim 8% slower, for the rest of the run, and you are bigger to see.', do: (x: Sim) => { evK(x).dna *= 1.2; evK(x).sp *= 0.92; resize(x, 1.05); restat(x); } }]
        : fast ? [{ label: 'Torpedo: snatch them and run', gain: '40 DNA, and you are gone before she comes: you grow on them.', cost: 'You burn hard: 10% less health now.', do: (x: Sim) => { x.dna += 40; resize(x, 1.04); hurt(x, 0.1); } }] : []),
    ]; } },
};
/** Round 168: the reward for killing a sea's giant at the end of its sea (Sim.bout): one of three, each a different way to grow on it. */
const paid = (x: Sim) => { if (x.bout) x.bout.paid = true; };
export function boutCard(s: Sim, id: string, title: string): Arrival<Sim> {
  const B = BEAST[id], name = B?.name ?? 'The giant', k = firstFit(s, (B?.parts ?? []) as PartKey[]);
  return { head: 'The giant is beaten', key: 'bout', kind: 'rival', name: `${name} is dead`, art: `a_${id}`, line: `The giant of ${title} lies dead, and the way on is open. What do you take from it?`, picks: [
    { label: 'Its weapon', gain: k ? `Its ${pName(k)}, grown on you now.` : '90 DNA: none of its parts fits you, so you take its worth.', cost: '', do: (x) => { if (k) graft(x, k); else x.dna += 90; paid(x); } },
    { label: 'Its strength', gain: 'Choose one of three of the giants\u2019 own mutations.', cost: '', do: (x) => { x.run!.owed.push('giant'); x.dealT = 0.4; paid(x); } },
    { label: 'Its flesh', gain: 'Healed whole, and a tenth more health for the rest of the run.', cost: '', do: (x) => { evK(x).hp *= 1.1; restat(x); x.me.hp = x.me.st.hp; paid(x); } },
  ] };
}
export const SEA_EVENT_KEYS = Object.keys(SEA_EVENTS).filter((k) => !FOLLOW.has(k));
/** The card on arriving at a Cambrian stop. title: the sea's name. */
export function seaArrive(s: Sim, n: RNode, title: string): Arrival<Sim> | null {
  switch (n.kind) {
    case 'strange': return eventCard(SEA_EVENTS[n.ev ?? 'fluke'] ?? SEA_EVENTS.fluke, s);
    case 'calm': return { key: 'calm', kind: 'calm', name: COND.refuge.name, art: 'rt_s_calm', line: `${title}: a sheltered corner with half as many hunters. Time to mend, or to lay.`, picks: [
      { label: 'Lay again', gain: 'One more egg: a lost life comes back.', cost: '', do: (x) => { x.run!.eggs++; } },
      { label: 'Feed in peace', gain: 'Healed whole, and 40 DNA.', cost: '', do: (x) => { x.me.hp = x.me.st.hp; x.dna += 40; } },
    ] };
    case 'danger': if (n.mark === 'mother') return { key: 'danger', kind: 'danger', name: 'The eggs\u2019 mother', art: 'rt_s_danger', line: `${title}: ${MARKS.mother.line} Four more hunters than usual are here with her.`, picks: [
      { label: 'Go in', gain: 'Your moult here offers a rare part, and you lay an extra egg when you leave.', cost: 'Four more hunters than usual, and she is hunting for you.', do: none },
    ] };
      return { key: 'danger', kind: 'danger', name: COND.hunted.name, art: 'rt_s_danger', line: `${title}: four more hunters than usual. Something rare grows here, and the moult can give it to you.`, picks: [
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
  return makeRoute(3, r, { lanes: 4 /* round 160: four lanes, so paths branch and rejoin */, fill: (c) => spots.map((x) => ({ ...x, name: x.key + '@' + c })) /* a kind of water can come again further on: the cell drifts between waters, it does not visit named seas */, events: CELL_EVENT_KEYS });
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
