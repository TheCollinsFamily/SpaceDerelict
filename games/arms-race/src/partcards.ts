/** Round 148 (the stand-in: "each card should show its part big and clear on the cell, the way a roguelike shows its relic or card art, with
 *  the gain and the price as two lines"): the division choice's card for each part of the cell stage: its painting (public/art/pc_<key>.webp,
 *  tools/art/partcards.cjs) and two short lines, what it gives and what it costs. The full line is still read aloud and in the gene panel. */
import type { DeepPart } from './deep';

export const CARD: Partial<Record<DeepPart, { gain: string; cost: string }>> = {
  cilia: { gain: 'Swim any way at once, slip round hunters, sweep food in.', cost: 'Slower than a whip. Never with a whip.' },
  whip: { gain: 'The fastest a cell can swim.', cost: 'Turns in wide arcs. Never with cilia.' },
  pseudo: { gain: 'Flow round cells bigger than you and swallow them.', cost: 'A soft body: never with a cell wall.' },
  eyespot: { gain: 'See big hunters coming from off the screen.', cost: 'Never with a sense of taste.' },
  vacuole: { gain: 'You heal by yourself.', cost: 'Nothing but this division\u2019s choice.' },
  darts: { gain: 'Fire poison threads at what is ahead.', cost: 'Never with spring threads.' },
  shell: { gain: 'Bites on you do half.', cost: 'Heavy and stiff: no big prey. Never with false feet.' },
  tricho: { gain: 'A bite on you is stopped and the biter stunned.', cost: 'They reload. Never with darts.' },
  rays: { gain: 'Food sticks to you; hunters are slowed in the glue.', cost: 'You swim slower. No mouth, no veil.' },
  taste: { gain: 'Arrows to the genes you need; a mate reads you sooner.', cost: 'Never with an eyespot.' },
  veil: { gain: 'Cling to a giant and digest it: a huge meal.', cost: 'You must hold on. No mouth, no rays.' },
  mouth: { gain: 'Everything you eat counts for more.', cost: 'No sticky rays, no feeding veil.' },
  gas: { gain: 'A tenth faster; ride the current.', cost: 'The current throws you about.' },
  symb: { gain: 'Fed by the light, all the time.', cost: 'Meals count 15% less; nothing in the dark.' },
  glow: { gain: 'Flash a biter off; see in the dark; win a mate sooner.', cost: 'The Didinium sees you from farther off.' },
  /* round 156 */ jet: { gain: 'Your dash jets half again as far.', cost: 'Each jet costs more breath.' },
  zap: { gain: 'Stun what bites you, then recharge.', cost: 'Its bite still lands.' },
  lure: { gain: 'Food drifts to you from far off.', cost: 'Hunters smell you from farther off.' },
  heat: { gain: 'Seeps feed you fast and never burn.', cost: '8% slower in cool water.' },
};
/** An upgrade's card: its own line, and the price of taking a better level rather than a new part. */
export const UP_COST = 'No new part this division.';
