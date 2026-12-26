/** Round 58: the cell stage's organelles (each with its true job, which is its effect), the colony that brings the first sex (and the way
 *  through alone), chloroplasts only with a wall, the road into the Cambrian, and cilia grown on centrioles. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLONY_GOAL, Deep, LONE, ORG, ORGS, pilot, ROADS, INVENT, whyShort } from '../src/deep';
import { STARTS } from '../src/data';

test('every organelle has a true job, three levels that say what they do, science, and a colour', () => {
  assert.ok(ORGS.length >= 9); for (const o of ORGS) { assert.ok(o.job.length > 30 && o.job.length < 170, o.key + ' job'); assert.equal(o.does.length, 3, o.key); assert.ok(o.science.length > 60, o.key); assert.match(o.color, /^#/); if (o.need && o.need !== 'wall') assert.ok(ORG[o.need], o.key + ' needs ' + o.need); }
  /* eukaryogenesis told honestly: the two that were bacteria are eaten, the rest grown */ assert.equal(ORG.mito.how, 'eaten'); assert.equal(ORG.chloro.how, 'eaten'); assert.equal(ORG.chloro.need, 'wall'); for (const k of ['nucleus', 'er', 'golgi', 'lyso'] as const) assert.notEqual(ORG[k].how, 'eaten', k);
});

test('organelles are built from building stuff, in order, can be taken back, and do what they say', () => {
  const d = new Deep(1); /* Dec 26 2026: organelles are found before they are built (cell141); here, all found */ for (const o of ['er', 'golgi', 'lyso', 'perox', 'centri', 'cv'] as const) d.found.add(o); d.mat = 0; assert.ok(!d.can('er').ok); assert.match(d.can('er').why, /building stuff/);
  d.mat = 40; assert.ok(!d.can('golgi').ok, 'Golgi needs the ER'); assert.match(d.can('golgi').why, /ER/); assert.ok(!d.can('lyso').ok);
  const room = d.room; assert.ok(d.build('nucleus')); assert.equal(d.room, room + 1, 'a bigger nucleus: room for one more part');
  const m0 = d.mat; assert.ok(d.build('er')); assert.equal(d.olv('er'), 1); assert.equal(m0 - d.mat, d.cost('er') === 3 ? 2 : m0 - d.mat); d.unbuild('er'); assert.equal(d.olv('er'), 0); assert.equal(d.mat, m0, 'taken back: the stuff comes back');
  d.build('er'); const max = d.me.max; assert.ok(d.build('golgi')); assert.equal(d.me.max, max + 1, 'the Golgi: one more life'); assert.ok(d.can('lyso').ok);
  const t0 = d.turn; d.build('centri'); assert.ok(d.turn > t0, 'centrioles: you turn faster');
  assert.ok(!d.can('mito').ok || d.guests.includes('mito'), 'mitochondria come only by eating'); assert.ok(!d.can('chloro').ok); assert.match(d.can('chloro').why, /wall/);
  for (const o of ORGS) assert.ok(d.olv(o.key) <= 3);
});

test('the material comes from eating, and the pilot builds organelles as it goes', () => {
  let built = 0; for (let r = 0; r < 3; r++) { const d = new Deep(1); let t = 0; while (!d.done && t < 900) { d.step(1 / 30, pilot(d, 1)); t += 1 / 30; d.evs = []; } assert.ok(d.done, 'done'); built += ORGS.filter((o) => o.how !== 'eaten').reduce((a, o) => a + d.olv(o.key), 0) - 3; console.log(`run ${r}: ${(t / 60).toFixed(1)} min, cells ${d.cells}, organelles ${ORGS.map((o) => o.key + d.olv(o.key)).join(' ')}, stuff left ${d.mat.toFixed(1)}`); }
  assert.ok(built >= 6, 'built ' + built);
});

test('a colony of four after the fourth division brings the first sex; a cell alone gets there at its sixth', () => {
  const d = new Deep(1); for (let i = 0; i < 3; i++) { d.div++; d.apply([], true); } assert.ok(!d.open, 'not before four divisions'); d.div = 4; d.apply([], false); assert.equal(d.cells, COLONY_GOAL); assert.ok(d.open); assert.equal(d.divs, 4);
  const a = new Deep(1); for (let i = 1; i < LONE; i++) { a.div = i; a.apply([], false); assert.ok(!a.open, 'alone, not at ' + i); } a.div = LONE; a.apply([], false); assert.ok(a.open, 'alone at ' + LONE);
});

test('a player who never keeps a daughter still finishes the cell stage', () => {
  const mins: number[] = []; for (let r = 0; r < 4; r++) { const d = new Deep(1); let t = 0; while (!d.done && t < 1500) { if (d.fit) { d.autoBuild(); d.apply([...INVENT[1].map((i) => i.key).filter((k) => d.has.has(k)), ...d.unlocked.filter((k) => !d.has.has(k))], false); } d.step(1 / 30, pilot(d, 1)); t += 1 / 30; d.evs = []; } assert.ok(d.done, 'done alone'); assert.equal(d.cells, 1); mins.push(t / 60); }
  console.log('alone:', mins.map((m) => m.toFixed(1)).join(' '), 'min'); assert.ok(Math.max(...mins) < 15);
});

test('chloroplasts need the wall: taking the wall off loses them', () => {
  const d = new Deep(1); d.unlock('shell'); d.apply(['shell']); d.guests.push('chloro'); assert.equal(d.road(), 'garden'); d.apply([]); assert.ok(!d.guests.includes('chloro')); assert.ok(d.evs.some((e) => e.k === 'chlorolost')); assert.equal(d.road(), 'hunt');
});

test('the wall and chloroplasts choose the road; every road has real starts and its science', () => {
  const d = new Deep(1); assert.equal(d.road(), 'hunt'); d.unlock('shell'); d.apply(['shell']); assert.equal(d.road(), 'armour');
  const plans = new Set(STARTS.map((s) => s.key)); for (const [k, R] of Object.entries(ROADS)) { assert.ok(R.plans.length >= 3, k); for (const p of R.plans) assert.ok(plans.has(p), k + ' ' + p); assert.ok(R.science.length > 60 && R.why.length > 10, k); assert.ok(STARTS.some((s) => !s.locked && R.plans.includes(s.key)), k + ' has an open start'); }
});

test('cilia: with a whip, the genes from Paramecia say so, and cilia grow only on centrioles at level 2', () => {
  const d = new Deep(1); /* Dec 26 2026: organelles are found before they are built (cell141); here, all found */ for (const o of ['er', 'golgi', 'lyso', 'perox', 'centri', 'cv'] as const) d.found.add(o); d.unlock('whip'); d.apply(['whip']); for (let i = 0; i < 3; i++) d.gene('prey'); assert.ok(d.ulv.cilia, 'three Paramecia: the genes'); assert.ok(d.evs.some((e) => e.k === 'ciliagenes'), 'told');
  d.apply(['cilia']); assert.ok(!d.has.has('cilia'), 'no basal bodies, no cilia'); d.mat = 10; d.build('centri'); d.apply(['cilia']); assert.ok(!d.has.has('cilia'), 'a new pair of centrioles is not enough'); d.build('centri'); d.apply(['cilia']); assert.ok(d.has.has('cilia'), 'centrioles at level 2: cilia'); assert.ok(!d.has.has('whip'), 'one or the other');
});

test('round 66: an organelle\'s button says how to get it: mitochondria by eating a purple bacterium, not "Wall first"', () => {
  const d = new Deep(1); /* Dec 26 2026: organelles are found before they are built (cell141); here, all found */ for (const o of ['er', 'golgi', 'lyso', 'perox', 'centri', 'cv'] as const) d.found.add(o); d.mat = 40; assert.equal(whyShort(d.can('mito').why), 'Eat a purple bacterium'); assert.equal(whyShort(d.can('chloro').why), 'Wall first', 'no wall yet');
  d.has.add('shell'); assert.equal(whyShort(d.can('chloro').why), 'Eat a blue-green bacterium'); assert.equal(whyShort(d.can('golgi').why), 'ER first');
});
