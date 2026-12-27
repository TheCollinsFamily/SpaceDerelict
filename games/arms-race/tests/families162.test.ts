/** Round 162 (the stand-in: "parts should form families or synergies that change how you play ... Each family needs a downside: weight, breath
 *  or visibility. Some of these should be speculative organs that only certain body plans can grow. Use both stages"; "make the goal count only
 *  real generations"). The pictures, at play zoom and on the part screen, are on the round 162 page; this holds the rules under them. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PART, PART_RATIO, type PartKey } from '../src/data';
import { Deep, INVENT } from '../src/deep';
import { FAM, FAMILIES, cellFams, famRows, seaFams } from '../src/families';
import { goalMet, newLine } from '../src/lineage';
import { newRun, opened } from '../src/run';
import { addPart, newGenome, oval, Sim, stats, type Genome } from '../src/sim';
import { applyMoves } from '../src/slots';
import { seedRun } from '../src/seed';

const T = 6, body = (moves: string[] = []): Genome => { const g = oval(newGenome('arrow'), T); g.parts = []; applyMoves(g, moves); return g; };
const put = (g: Genome, k: PartKey) => [0.5, 0.86, 0.3, 0.68, 0.12].some((s) => [-1, 1, 0].some((side) => addPart(g, T, k, 2, s, side as -1 | 0 | 1)));
const FRAME_MOVE: Record<string, string> = { worm: 'thin', leaf: 'flat', fish: 'tall' };

test('every family is made of real parts, says what it gives, and has a price of weight, breath or being seen', () => {
  const cell = new Set(INVENT[1].map((i) => i.key as string));
  assert.ok(FAMILIES.filter((f) => f.stage === 'sea').length >= 6 && FAMILIES.filter((f) => f.stage === 'cell').length >= 3, 'both stages');
  for (const f of FAMILIES) {
    for (const n of f.need) for (const k of n) assert.ok(f.stage === 'sea' ? PART[k as PartKey] : cell.has(k), `${f.key}: ${k} is a real part`);
    assert.ok(['weight', 'breath', 'seen'].includes(f.price) && f.cost.length > 10 && f.does.length > 10, f.key);
    assert.ok(FAM[f.key as keyof typeof FAM], `${f.key} has its numbers`);
  }
  for (const p of ['weight', 'breath', 'seen']) assert.ok(FAMILIES.some((f) => f.price === p), `some family costs ${p}`);
});

test('three speculative organs, one for each body plan\'s frame, grow only on that frame, and are drawn', () => {
  const frames = new Set<string>();
  for (const k of ['coil', 'skirt', 'melon'] as PartKey[]) {
    const P = PART[k]; assert.ok(P.frame && P.maybe, k); frames.add(P.frame!);
    assert.equal(put(body(), k), false, `${k} does not grow on the plain body`);
    assert.ok(put(body([FRAME_MOVE[P.frame!]]), k), `${k} grows on its own frame`);
    assert.ok(fs.existsSync(`public/art/p_${k}_0.webp`) && PART_RATIO[`${k}_0`] > 0, `${k} has its picture`);
    assert.ok(FAMILIES.some((f) => f.frame === P.frame && f.need.some((n) => n.includes(k))), `${k} begins a family of its frame`);
  }
  assert.deepEqual([...frames].sort(), ['fish', 'leaf', 'worm']);
});

test('a Cambrian family changes the numbers it says, and takes its price', () => {
  const pair = (moves: string[], ks: PartKey[]) => { const g = body(moves); for (const k of ks) assert.ok(put(g, k), k); return g; };
  // angler: seen from farther
  const a0 = stats(pair([], ['lure']), T), a1 = stats(pair([], ['lure', 'glow']), T); assert.ok(a1.fams!.has('angler') && !a0.fams!.has('angler'));
  assert.ok(a1.hide > a0.hide * 1.2, 'the angler is seen from farther');
  // bastion: slower and turns slower
  const b0 = stats(pair([], ['plate']), T), b1 = stats(pair([], ['plate', 'spine']), T); assert.ok(b1.fams!.has('bastion'));
  assert.ok(b1.speed < b0.speed * 0.9 && b1.turn < b0.turn * 0.92, 'the bastion is heavy');
  // bellows: a longer dash, more breath
  const j1 = stats(pair([], ['siphon', 'chamber']), T); assert.ok(j1.fams!.has('bellows') && j1.puff! > 1.3);
  // a frame family only on its frame
  assert.ok(stats(pair(['tall'], ['melon', 'feeler']), T).fams!.has('sonar'));
  assert.ok(!seaFams(['melon', 'feeler'], undefined).has('sonar') && seaFams(['melon', 'feeler'], 'fish').has('sonar'));
  // the part screen: begun families with what they lack, the body included
  const rows = famRows('sea', new Set(['coil']), undefined, (k) => k, (b) => 'body:' + b); const st = rows.find((r) => r.key === 'strangler')!;
  assert.ok(st && !st.on && st.lack.includes('body:worm'), 'the strangler says it needs a sea serpent');
});

test('the bastion takes a third off a bite', () => {
  const lost = (ks: PartKey[]) => { seedRun('FAM162'); const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(1, opened([]))); s.toSea(2); s.npcs = []; const g = body(); for (const k of ks) assert.ok(put(g, k), k);
    s.me.g = g; s.me.st = s.stat(g); s.me.hp = s.me.st.hp; s.me.hurt = 0; const n = s.spawn(s.T.small[0], s.me.x + 60, s.me.y); const hp = s.me.hp; s.hurt(s.me, 1, 'a test bite', s.me.x, s.me.y, false, n); return hp - s.me.hp; };
  const plain = lost(['plate']), bastion = lost(['plate', 'spine']); assert.ok(plain > 0, 'the bite lands');
  assert.ok(Math.abs(bastion / plain - FAM.bastion.hurt) < 0.02, `a third less: ${bastion} of ${plain}`);
});

test('a cell family forms only on its shapes, and costs what it says', () => {
  const d = new Deep(1); d.stage = 1; d.has = new Set(['shell', 'tricho']); d.form = 'round'; assert.ok(!d.fams.has('urchin')); const v0 = d.speed;
  d.form = 'star'; assert.ok(d.fams.has('urchin'), 'a star with a wall and threads is an urchin');
  const star = new Deep(1); star.stage = 1; star.has = new Set(['shell']); star.form = 'star'; assert.ok(d.speed < star.speed * 0.9, 'the urchin is slower'); void v0;
  assert.ok(cellFams(new Set(['jet', 'gas']), 'rod').has('rocket') && !cellFams(new Set(['jet', 'gas']), 'round').has('rocket'));
  const l = new Deep(1); l.stage = 1; l.has = new Set(['glow', 'lure']); assert.ok(l.fams.has('lighthouse') && l.seenK > 1.3, 'the lighthouse is seen');
});

test('the long-family goal counts generations of animals, never a cell dividing', () => {
  const L = newLine('kin', 'none'); for (let i = 0; i < 30; i++) L.fore.push({ stage: 'cell', at: 'x', end: 'Divided', died: false, t: i });
  assert.equal(goalMet(L, { tier: 1, won: false, kills: 0 }), false, 'thirty divisions are not a family');
  for (let i = 0; i < 7; i++) L.fore.push({ stage: 'sea', at: 'x', end: 'Bred', died: false, t: i }); assert.equal(goalMet(L, { tier: 1, won: false, kills: 0 }), false);
  L.fore.push({ stage: 'sea', at: 'x', end: 'Killed', died: true, t: 9 }); assert.ok(goalMet(L, { tier: 1, won: false, kills: 0 }), 'eight generations');
  const main = fs.readFileSync('src/main.ts', 'utf8'); assert.ok(main.includes('The cell line: ') && main.includes('generations of animals'), 'the record shows the cell line as one row');
});
