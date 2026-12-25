/**
 * Round 38: what a sea selected, and why, in words a child can say back.
 *
 * Collins: "a colour drifting ... reads as decoration unless the game says why: surviving bites pushed your line toward camouflage ...
 * at each crossing, tell the player in one short line what their sea selected for and show it on their animal". The playbook's rule for
 * creature games (Cambrian Monsters, Ten Million Babies): no animal changes because it wants to; the young are born a little different
 * and the sea chooses which of them live. So every mark is told as WHO LIVED: "your young that ... lived", never "you grew".
 *
 * The colour is camouflage now, not a drift: a line that lived in the open water turns toward the colour of that water, one that lived
 * on the floor toward the floor, faster where hunters found it more often. The hues were measured from the art (scratch hues.py: the
 * chroma-weighted mean hue of the upper 55% of each sea painting for the water, the lowest 22% for the floor, and of each body skin).
 */
import type { Genome } from './sim';
import { hexHue, PAINTS } from './forms';

/** Each sea painting's water and floor hue, and how coloured the floor is (a grey floor reads as no colour: use the water). */
const SEA: Record<string, [number, number, number]> = {
  alum: [222, 218, 0.02], baltic: [191, 0, 0.09], burgess: [205, 209, 0.37], china: [186, 43, 0.45], choke: [203, 248, 0.05], cincinnati: [186, 40, 0.2],
  crater: [146, 121, 0.06], emu: [194, 58, 0.23], fezouata: [205, 194, 0.23], garden: [185, 42, 0.32], greenland: [206, 205, 0.29], guanshan: [122, 41, 0.34],
  hudson: [135, 64, 0.14], ice: [197, 200, 0.15], kaili: [193, 64, 0.11], last: [42, 32, 0.32], linyi: [185, 95, 0.1], marble: [189, 167, 0.14], mud: [184, 43, 0.35],
  phosphate: [68, 31, 0.55], qingjiang: [237, 243, 0.16], reef: [191, 183, 0.1], spence: [192, 308, 0.03], utah: [194, 189, 0.08], whitesea: [175, 38, 0.45], xiaoshiba: [87, 60, 0.11],
};
/** Each skin's own hue before any turn (the body is drawn hue-rotated by g.hue). */
const SKIN_HUE: Record<string, number> = { arrow: 207, bark: 24, bristle: 353, chord: 19, coral: 10, ember: 24, koi: 1, lava: 10, lobo: 328, mackerel: 201, mandi: 13, moll: 26, moon: 288, mosaic: 241, nudi: 357, opal: 353, poison: 221, priap: 358, radio: 14, ray: 220, scales: 19, shield: 2, toad: 32, trilo: 214 };

/** 'bluer', 'more olive': the direction a line's colour moved, named by where it was going. */
const MORE: Record<string, string> = { red: 'redder', 'orange-brown': 'more orange-brown', 'sandy brown': 'browner', olive: 'more olive', green: 'greener', 'sea green': 'more sea green', blue: 'bluer', 'deep blue': 'bluer', violet: 'more violet', pink: 'pinker' };
const wrap = (h: number) => ((h % 360) + 360) % 360, arc = (a: number, b: number) => ((b - a + 540) % 360) - 180;
/** The colour you see on the body now. */
/** Dec 25 2026: a back painted in Looks is what hunters see from above, so it is the colour the sea selects on (paintCol turns it with g.hue, as the skin). */
export const seenHue = (g: Genome) => wrap((g.paint?.back ? hexHue(PAINTS[g.paint.back]) : SKIN_HUE[g.skin ?? ''] ?? SKIN_HUE[g.plan] ?? 200) + g.hue);
/** A colour's everyday name. */
export const hueName = (h: number) => { h = wrap(h); return h < 15 || h >= 345 ? 'red' : h < 32 ? 'orange-brown' : h < 52 ? 'sandy brown' : h < 72 ? 'olive' : h < 150 ? 'green' : h < 172 ? 'sea green' : h < 235 ? 'blue' : h < 275 ? 'deep blue' : h < 315 ? 'violet' : 'pink'; };

export interface Picked { hue: number; moved: number; place: string; colour: string; line: string; short: string; why: string; /** One short line a 7-year-old can read. */ kid: string }
/**
 * Where the line lived in this sea (floor or water) and how often hunters found it decide its colour: it moves toward that place's
 * colour, 30 degrees plus 4 for each bite (up to 70) a sea, and not at all when it already matches (within 12).
 */
export function camouflage(g: Genome, bg: string, floor: boolean, bites: number): Picked {
  const s = SEA[bg] ?? [195, 40, 0.3], onFloor = floor && s[2] >= 0.08, target = onFloor ? s[1] : s[0], now = seenHue(g), d = arc(now, target);
  const place = onFloor ? `the ${hueName(target)} floor` : `the ${hueName(target)} water`, step = Math.abs(d) < 12 ? 0 : d;
  const hue = ((g.hue + step + 540) % 360) - 180, colour = hueName(now + step), seen = 'Hunters hunt by sight.';
  if (!step) return { hue: g.hue, moved: 0, place, colour, short: 'colour kept', why: `already matched ${place}`, kid: `You already matched ${place}, so you hid from hunters.`, line: `${seen} Your colour already matched ${place}, so the young that kept it lived, and it stayed.` };
  const to = hueName(target), there = Math.abs(d - step) < 12;
  return { hue, moved: step, place, colour, short: hueName(now) === colour ? `closer to ${place}` /* round 107 (R106d): a move inside one colour name is not "now blue" when it came in blue */ : `now ${colour}`, why: (onFloor ? 'hid on ' : 'hid in ') + place.replace(/^the /, ''), kid: there ? `Babies were born in different colours. Hunters ate the ones they could see. The ones that matched ${place} grew up.` : `Babies were born in different colours. Hunters ate the ones they could see. The ${colour} ones grew up.`, line: `${seen} Your young that looked like ${place} were seen less, and lived to have young. Your line ${hueName(now) === colour /* round 108: agrees with the "closer to" badge (round 107) */ ? `is now closer to ${place}` : there ? `now matches ${place}` : `is getting ${MORE[to]}`}.` };
}

/** What a gift of a build says: who lived, then what the whole line has now. */
export type Lived = 'bites' | 'floor' | 'plankton' | 'open' | 'hunt';
export function builtLine(build: string, why: Lived, bites: number) {
  const n = build.toLowerCase(), first = {
    bites: `Hunters bit you ${bites} times. Your young with tougher bodies lived more often, and had young of their own.`,
    floor: 'You lived on the sea floor. Your young that could walk on it found more food, and lived.',
    plankton: 'You ate plankton. Your young with more branches caught more of it, and lived.',
    open: 'You swam the open water. Your young that swam best got away from hunters, and lived.',
    hunt: 'You hunted. Your young that swam fastest caught more food, and lived.',
  }[why], kid = {
    bites: 'Some babies were born tougher. Hunters bit the soft ones. The tough ones grew up.', floor: 'Some babies were born with legs. On the floor they found more food and grew up.',
    plankton: 'Some babies were born branchier. They caught more plankton and grew up.', open: 'Some babies were born faster. The slow ones got caught. The fast ones grew up.', hunt: 'Some babies were born faster. They caught more food and grew up.',
  }[why], how: 'eat' | 'starve' = why === 'bites' || why === 'open' ? 'eat' : 'starve';
  return { line: `${first} Now your whole line has the start of ${n}.`, short: `+ ${n}`, kid, how, why: { bites: `bitten ${bites} times`, floor: 'lived on the floor', plankton: 'ate plankton', open: 'swam open water', hunt: 'hunted' }[why] };
}

/** The rule, the same words every time, so a child learns the pattern. */
export const RULE = 'Nobody chose this, not even you. The young that fit the sea lived and had young: that is natural selection.';
