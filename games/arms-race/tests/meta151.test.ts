/** Round 151 (the stand-in: "build up the meta game between runs ... a real progression screen: fossils are spent on a visible unlock tree for
 *  each game: starting bodies or starting parts, new part pools that enter the drafts, and new seas or places ... rising difficulty rungs"). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PART, PARTS, SITES } from '../src/data';
import { draftFor, Deep, INVENT } from '../src/deep';
import { FOSSIL_BOONS, FOSSIL_BRANCHES, MICRO_BOONS, MICRO_BRANCHES, newPurse, owns, ready, shutPool, shutSeas, spend, type Purse } from '../src/fossils';
import { LADDER, newRun, opened } from '../src/run';
import { seedRun } from '../src/seed';
import { newGenome, SHED_AT, SHED_LATE, shedFor, Sim } from '../src/sim';
import { PLACES } from '../src/places';

const rich = (): Purse => ({ ...newPurse(), have: 9999 });

test('each tree is rows of cards, each opening the next, and every card has its painting', () => {
  for (const [boons, branches] of [[FOSSIL_BOONS, FOSSIL_BRANCHES], [MICRO_BOONS, MICRO_BRANCHES]] as const) for (const br of branches) {
    const row = boons.filter((b) => b.branch === br.key); assert.ok(row.length >= 2, `${br.key} has ${row.length}`);
    row.forEach((b, i) => { assert.equal(b.needs, i ? row[i - 1].key : undefined, `${b.key} opens after the card before it`); const art = b.art ?? (b.kind === 'place' ? PLACES[b.what as keyof typeof PLACES].art : ''); assert.ok(art && fs.existsSync(`public/art/${art}.webp`), `${b.key}: painting ${art}`); });
  }
  for (const b of FOSSIL_BOONS) for (const k of b.pool ?? []) assert.ok(PART[k as keyof typeof PART], `${b.key}: ${k} is a part`);
  for (const b of MICRO_BOONS) for (const k of b.pool ?? []) assert.ok(INVENT[1].some((i) => i.key === k), `${b.key}: ${k} is a cell part`);
  for (const b of FOSSIL_BOONS.filter((x) => x.kind === 'sea')) assert.ok(SITES.some((t) => t.some((s) => s.title === b.what)), `${b.what} is a sea`);
  const p = rich(); assert.ok(!ready(p, FOSSIL_BOONS.find((b) => b.key === 'pool:grip')!), 'not before the card on its left'); spend(p, 'pool:lights', 25); assert.ok(ready(p, FOSSIL_BOONS.find((b) => b.key === 'pool:grip')!));
});

test('a moult pool keeps its parts out of the moult until it is bought; the deeper moult deals four', () => {
  const run = (p: Purse) => { const seen = new Set<string>(), sizes: number[] = []; for (let i = 0; i < 60; i++) { seedRun('POOL' + i); const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(1, opened([]))); s.tier = 1 + (i % 5); s.shutParts = shutPool(p, FOSSIL_BOONS) as typeof s.shutParts; s.moultCards = owns(p, 'more:moult') ? 4 : 3; const o = shedFor(s, Math.random); o.forEach((k) => seen.add(k)); sizes.push(o.length); } return { seen, sizes }; };
  const pool = FOSSIL_BOONS.filter((b) => b.kind === 'pool').flatMap((b) => b.pool!);
  const none = run(newPurse()); assert.deepEqual(pool.filter((k) => none.seen.has(k)), [], 'nothing from an unbought pool'); assert.ok(none.sizes.every((n) => n <= 3));
  const p = rich(); for (const b of FOSSIL_BOONS) spend(p, b.key, b.cost); const all = run(p);
  console.log('moult: parts seen with nothing bought', none.seen.size, 'with everything', all.seen.size, '; pool parts seen', pool.filter((k) => all.seen.has(k)).length, 'of', pool.length, '; four cards', all.sizes.filter((n) => n === 4).length, 'of 60');
  assert.ok(pool.filter((k) => all.seen.has(k)).length >= pool.length / 2); assert.ok(all.sizes.filter((n) => n === 4).length >= 40);
});

test('a sea not yet bought never opens at a fork; bought, it does', () => {
  const fork = (p: Purse, tier: number) => { seedRun('SEA' + tier); const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(1, opened([]))); s.tier = tier; s.shutSeas = shutSeas(p); s.offer(); return (s.fork ?? []).map((w) => SITES[tier + 1][w.site].title); };
  for (const [tier, sea] of [[3, 'Guanshan'], [4, 'The Spence Shale'], [5, 'Linyi']] as const) { assert.ok(!fork(newPurse(), tier).includes(sea), `${sea} shut`); const p = rich(); for (const b of FOSSIL_BOONS) spend(p, b.key, b.cost); const f = fork(p, tier); assert.ok(f.includes(sea), `${sea} open: ${f}`); assert.equal(f.length, 3); }
});

test('a cell pool keeps its parts out of the division draft until bought; the richer division deals four', () => {
  const deal = (p: Purse) => { const seen = new Set<string>(), sizes: number[] = []; for (let i = 0; i < 80; i++) { seedRun('CELL' + i); const d = new Deep(1); d.shut = shutPool(p, MICRO_BOONS) as typeof d.shut; d.cards = owns(p, 'more:div') ? 4 : 3; const o = draftFor(d, Math.random) ?? []; o.forEach((k) => seen.add(k)); sizes.push(o.length); } return { seen, sizes }; };
  const pool = MICRO_BOONS.filter((b) => b.kind === 'pool').flatMap((b) => b.pool!);
  const none = deal(newPurse()); assert.deepEqual(pool.filter((k) => none.seen.has(k)), []);
  const p = rich(); for (const b of MICRO_BOONS) spend(p, b.key, b.cost); const all = deal(p);
  console.log('division: pool parts seen', pool.filter((k) => all.seen.has(k)).length, 'of', pool.length, '; four cards', all.sizes.filter((n) => n === 4).length, 'of 80');
  assert.equal(pool.filter((k) => all.seen.has(k)).length, pool.length); assert.ok(all.sizes.filter((n) => n === 4).length >= 60);
});

test('the rungs: Hard 1 names its later moult, and it comes later', () => {
  assert.match(LADDER[2].rule, /moult/); assert.ok(SHED_LATE > SHED_AT);
  const at = (level: number, f: number) => { const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(level, opened([]))); s.run!.owed = []; s.tier = 1; s.zoomLeft = 1; s.growth = s.need * f; s.evs = []; s.checkGrow(); return !!s.shed; };
  assert.ok(at(1, 0.55)); assert.ok(!at(2, 0.55), 'not yet on Hard 1'); assert.ok(at(2, 0.8));
});
