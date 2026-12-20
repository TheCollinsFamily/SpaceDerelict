/** The sea answering, the two ways through, and the ways to begin. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { ANSWERS, BEAST, KITS, PART, PLAN, SITES, STARTS, STYLE } from '../src/data';
import { addPart, live, newGenome, oval, Sim, stats, fits } from '../src/sim';

const art = (n: string) => assert.ok(existsSync('public/art/' + n + '.webp'), 'no picture ' + n);
const still = { dx: 0, dy: 0, dash: false, shock: false };

test('both sites of every step are real, and differ', () => {
  SITES.forEach((pair, t) => pair.forEach((s) => {
    art('bg_' + s.bg); s.props.forEach((p) => art('s_' + p)); for (const g of s.giants) { assert.ok(BEAST[g].hunts && STYLE[g], g + ' can fight'); art('e_' + g); }
    for (const i of s.hunters) { assert.ok(BEAST[i].hunts, i); art('e_' + i); } for (const i of [...s.small, ...s.peers]) assert.ok(!BEAST[i].hunts, i + ' hunts but is prey in ' + s.key); for (const i of s.fixed) assert.equal(BEAST[i].life, 'fixed', i);
    const sim = new Sim(newGenome('arrow'), 'easy'); sim.tier = t; sim.sites[t] = pair.indexOf(s); sim.npcs = []; sim.populate(true); assert.equal(sim.T.key, s.key); const open = sim.npcs.filter((n) => n.b.life !== 'crawl' && n.b.life !== 'fixed').length; assert.ok(open >= 36, `${open} in open water in ${s.key}`); assert.ok(sim.npcs.length < 180, `${sim.npcs.length} animals in ${s.key}`);
  }));
  for (const [a, b] of SITES.flatMap((p) => p.flatMap((a, i) => p.slice(i + 1).map((b) => [a, b])))) { const A = new Set([...a.small, ...a.peers, ...a.hunters]), B = [...b.small, ...b.peers, ...b.hunters]; assert.ok(B.filter((i) => A.has(i)).length / B.length < (SITES[0].includes(a) ? 0.95 : 0.5), /* The two Ediacaran seas really did share most of their animals. */ a.key + ' and ' + b.key + ' are too alike'); }
});

test('growing stops at a fork, and the sea waits for the choice', () => {
  const s = new Sim(newGenome('arrow'), 'normal'); s.gain(500, true); assert.ok(s.fork && s.fork.length === 2); const t = s.time; s.step(1 / 60, still); assert.equal(s.time, t, 'time stood still'); s.go(s.fork![1]); assert.equal(s.tier, 1); assert.equal(s.T.key, 'phosphate'); assert.ok(s.T.giants.includes(s.giant));
  const u = Sim.load(JSON.parse(JSON.stringify(s.save()))); assert.equal(u.T.key, 'phosphate'); assert.equal(u.giant, s.giant);
});

test('a habit is answered, an abandoned answer fades, and a new sea forgets some of it', () => {
  const s = new Sim(newGenome('arrow'), 'normal'); s.evs = []; for (let i = 0; i < 8; i++) s.push('shell'); s.respond(); assert.equal(s.has('shell'), 1); assert.deepEqual(s.evs.at(-1), { k: 'answer', up: 'shell', down: undefined });
  s.respond(); assert.equal(s.has('shell'), 1, 'nothing happened, nothing changes'); for (let i = 0; i < 13; i++) s.push('shell'); s.respond(); assert.equal(s.has('shell'), 2);
  s.tier = 1; s.npcs = []; s.populate(true); const prey = s.npcs.filter((n) => !n.b.hunts && n.b.life !== 'fixed' && n.b.life !== 'drift' && !n.b.hard), hard = prey.filter((n) => n.hard).length / prey.length; assert.ok(hard > 0.35 && hard < 0.85, 'about 60% wear shells: ' + hard.toFixed(2));
  for (let i = 0; i < 10; i++) s.push('toxin'); s.respond(); assert.equal(s.has('toxin'), 1); assert.equal(s.has('shell'), 1, 'shells fade when nobody bites the soft ones');
  s.go({ site: 0, giant: 'amplectobelua' }); assert.equal(s.has('shell') + s.has('toxin'), 0); assert.equal(new Set(ANSWERS.map((a) => a.key)).size, 7);
});

test('no mouth beats every answer', () => {
  // Shells blunt quick mouths and not crushing ones; thorns punish the crushing ones. So a good body early is not a good body for ever.
  const bite = (mouth: 'hooks' | 'mandible', hard: boolean) => { const s = new Sim(newGenome('arrow'), 'easy'); s.me = s.body({ ...oval(newGenome('arrow'), 2), parts: [{ k: mouth, s: 1, side: 0, size: 2, rot: 0 }] }, 0, 0, 100); s.npcs = []; const n = s.spawn('yunnanozoon', 30, 0); n.a = Math.PI; s.lay(n); n.hp = n.max = 50; n.hard = hard; s.mouths(s.me, 1 / 60); return 50 - n.hp; };
  assert.ok(bite('hooks', true) < bite('hooks', false) * 0.5); assert.ok(bite('mandible', true) > bite('mandible', false) * 0.7);
});

test('parts that work together can be built and do something', () => {
  for (const k of KITS) { const g = oval(newGenome('arrow'), 6); g.parts = []; for (const grp of k.need) assert.ok(addPart(g, 6, grp[0], 1, 0.5, PART[grp[0]].belly ? 1 : -1) || addPart(g, 6, grp[0], 1, 0.5, 1), k.key); assert.ok(stats(g, 6).kits.has(k.key), k.key + ' lights up'); g.parts.pop(); assert.ok(!stats(g, 6).kits.has(k.key), k.key + ' needs all of it'); }
});

test('twenty-seven ways to begin', () => {
  assert.equal(STARTS.length, 27); for (const s of STARTS) { art('a_' + s.beast); const g = newGenome(s.id); assert.equal(g.plan, s.key); assert.deepEqual(live(g), s.born); const st = stats(g, 0), d = PLAN[s.key].diet; assert.deepEqual([st.plant, st.meat], [d !== 'meat', d !== 'plant'], s.id); assert.ok(fits(oval(g, 0), 0)); if (s.locked) assert.ok(SITES.flat().some((t) => [...t.small, ...t.peers, ...t.hunters].includes(s.beast)), s.beast + ' can be met'); }
});

test('the two seas on offer have different giants whenever they can', () => {
  for (let i = 0; i < 300; i++) { const s = new Sim(newGenome('radio'), 'normal'); s.tier = i % 10; if (s.tier === 7) continue; s.growth = 1e6; s.checkGrow(); if (!s.fork) continue; const all = new Set(SITES[s.tier + 1].flatMap((t) => t.giants)), got = new Set(s.fork.map((w) => w.giant)); assert.equal(got.size, Math.min(all.size, s.fork.length), SITES[s.tier + 1].map((t) => t.key).join(' and ')); }
});
