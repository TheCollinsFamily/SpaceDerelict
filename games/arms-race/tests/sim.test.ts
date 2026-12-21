/** The rules. The long bot runs are in their own files, so they run side by side. Run: npm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { ANIMS, BASIC, BEAST, BEASTS, BODIES, costOf, DIETS, KIN, NEED, PART, PARTS, PLANS, RATIO, SITES, TIERS } from '../src/data';
import { spill } from '../src/sim';
import { addPart, fits, live, newGenome, oval, room, Sim, stats, taken, cloneGenome, Genome, Save, sockets, settle } from '../src/sim';
import { play, show } from './bots';

const everyone = (t: typeof TIERS[number]) => [...t.small, ...t.peers, ...t.hunters, t.apex, ...t.fixed];
const art = (n: string) => assert.ok(existsSync('public/art/' + n + '.webp'), 'no picture ' + n);

test('every animal, part and roster is real data', () => {
  assert.equal(new Set(BEASTS.map((b) => b.id)).size, BEASTS.length, 'two animals share an id');
  for (const b of BEASTS) { assert.ok(RATIO[b.id] > 0, 'ratio ' + b.id); assert.ok(KIN[b.id], b.id + ' has no family'); art('a_' + b.id); if (ANIMS[b.id]) art('w_' + b.id); assert.ok(SITES.flat().some((t) => everyone(t).includes(b.id)), b.id + ' lives nowhere'); for (const p of b.parts) assert.ok(PART[p], b.id + ' carries ' + p); }
  for (const p of PARTS) assert.ok(BASIC.includes(p.key) || !!p.trophy || BEASTS.some((b) => b.parts.includes(p.key)), p.key + ' is carried by nobody');
  for (const t of TIERS) {
    art('bg_' + t.bg); t.props.forEach((p) => art('s_' + p)); for (const id of everyone(t)) assert.ok(BEAST[id], id); [...t.hunters, t.apex].forEach((i) => { art('e_' + i); assert.ok(BEAST[i].hunts, i + ' is listed as a hunter'); });
    for (const o of [...t.small, ...t.peers]) assert.ok(!BEAST[o].hunts, o + ' hunts but is listed as prey'); for (const o of t.fixed) assert.equal(BEAST[o].life, 'fixed', o);
  }
  const early = new Set(TIERS.slice(0, 8).flatMap(everyone).flatMap((i) => BEAST[i].parts)); for (const p of PARTS) assert.ok(BASIC.includes(p.key) || !!p.trophy || early.has(p.key), p.key + ' comes too late');
});

test('the nine beginnings do what their cards say', () => {
  for (const d of DIETS) assert.equal(PLANS.filter((p) => p.diet === d.key).length, 3, d.name);
  for (const p of PLANS) {
    art('a_' + p.beast); art('b_' + p.key); assert.ok(BODIES[p.key], p.key); const g = newGenome(p.key), st = stats(g, 0);
    assert.deepEqual([st.plant, st.meat, st.hunts], p.diet === 'meat' ? [false, true, true] : p.diet === 'plant' ? [true, false, false] : [true, true, true], p.key + ' eats what it says');
    assert.equal(g.parts.length, 0, 'the first animal carries no parts'); const o = oval(g, 0); assert.ok(!o.first); assert.deepEqual(o.parts.map((x) => x.k), live(g).map((x) => x.k), 'the oval can do what the animal could'); assert.ok(fits(o, 0));
  }
});

test('where a part sits, how big it is and how big you are all matter', () => {
  const g = oval(newGenome('chord'), 0), back = stats(g, 0).speed, h = cloneGenome(g); h.parts.find((p) => p.k === 'flagellum')!.s = 1;
  assert.ok(stats(h, 0).speed < back * 0.93, 'a flagellum on the head should push less');
  const fat = cloneGenome(g); fat.girth = [1.4, 1.4, 1.4, 1.4, 1.4]; assert.ok(stats(fat, 0).hp > stats(g, 0).hp && stats(fat, 0).speed < back, 'fat is tougher and slower');
  const fin = cloneGenome(g); fin.parts.find((p) => p.k === 'flagellum')!.k = 'tail';
  assert.ok(stats(fin, 0).speed < stats(g, 0).speed, 'a tail fin is worse than a flagellum at half a centimetre'); assert.ok(stats(fin, 4).speed > stats(g, 4).speed * 1.15, 'and far better at seven');
});

test('sockets: small parts can be spammed, big ones cover more', () => {
  const g = oval(newGenome('arrow'), 0), n = sockets(g, 0); g.parts = g.parts.filter((p) => p.side === 0); let k = 0; while (addPart(g, 0, 'spine', 1, 0.5, -1)) k++; assert.equal(k, n - spill(g, -1, 0) - spill(g, -1, 1), 'one small spine a socket');
  assert.ok(!addPart(g, 0, 'spine', 1, 0.5, -1), 'full is full'); const t = taken(g, 0, -1); assert.equal(new Set(t).size, n, 'no two share a socket');
  const b = oval(newGenome('arrow'), 0); b.parts = []; assert.ok(addPart(b, 0, 'spine', 4, 0.5, -1)); assert.equal(taken(b, 0, -1).filter((x) => x >= 0).length, 4);
  assert.ok(!addPart(b, 0, 'leg', 1, 0.5, -1), 'legs do not go on the back'); assert.ok(!addPart(b, 0, 'flaps', 1, 1, 0), 'flaps do not go on the nose');
  assert.ok(costOf('spine', 4) < 4 * costOf('spine', 1), 'big is cheaper in DNA'); const many = cloneGenome(b); many.parts = []; for (let i = 0; i < 4; i++) addPart(many, 0, 'spine', 1, 0.5, -1); assert.ok(stats(many, 0).spines < stats(b, 0).spines, 'one huge part does more with its sockets than small ones would');
  for (let tier = 0; tier < TIERS.length; tier++) { const s = settle(cloneGenome(g), tier); assert.ok(fits(s, tier)); assert.equal(s.parts.length, g.parts.length); const r = room(s, tier); assert.ok(r.used <= r.all); assert.equal(taken(s, tier, -1).filter((x) => x >= 0).length, n, 'nothing overlaps after growing'); }
});

test('floating still never wins', () => { const r = play('chord', 'normal', 1, 12, () => ({ dx: 0, dy: 0, dash: false, shock: false })); show('idle', r); assert.ok(r.tier <= 1); });

test('animals turn without snapping', () => {
  const s = new Sim(newGenome('arrow'), 'normal'); s.tier = 5; s.npcs = []; s.populate(true); let worst = 0;
  for (let i = 0; i < 60 * 20; i++) {
    const was = new Map(s.npcs.map((n) => [n.id, n.spine.map((p) => ({ ...p }))])); s.me.hurt = 9; s.step(1 / 60, { dx: 0, dy: 0, dash: false, shock: false }); s.evs = [];
    for (const n of s.npcs) { const o = was.get(n.id); if (!o || n.b.life === 'fixed' || s.zoomLeft < 1) continue; const out = (x: number, y: number) => Math.abs(x - s.me.x) > s.half || Math.abs(y - s.me.y) > 480; if (out(o[4].x, o[4].y) && out(n.x, n.y)) continue; /* a far shoal may be set down out of sight: tests/shoal.test.ts */ assert.equal(n.spine.length, 9); for (let k = 0; k < 9; k++) assert.ok(Number.isFinite(n.spine[k].x + n.spine[k].y)); if (n.b.life === 'swim') for (let k = 0; k < 9; k++) worst = Math.max(worst, Math.hypot(n.spine[k].x - o[k].x, n.spine[k].y - o[k].y) / n.len); }
  }
  console.log('farthest any part of a swimmer moved in one frame, in body lengths:', worst.toFixed(3)); assert.ok(worst < 0.16, 'something snapped round');
});

test('a save comes back the same, and one from the first version still opens', () => {
  const s = new Sim(newGenome('lobo'), 'hard'); s.dna = 40; s.tier = 3; s.growth = 20; s.parts.add('eye'); s.sites = [0, 1, 0, 1]; s.giant = 'redlichia'; s.answers = { shell: 2 }; const t = Sim.load(JSON.parse(JSON.stringify(s.save())));
  assert.deepEqual(t.save(), s.save()); assert.ok(NEED.length === TIERS.length);
  const P = (k: string, s: number, side: number) => ({ k, s, side, rot: 0, size: 1 }), g = { plan: 'claw', hue: 20, len: 1.1, girth: [1, 1, 1.2, 1, 1], parts: [P('grasp', 0.97, 1), P('tail', 0.02, -1), P('eye', 0.86, -1), P('spine', 0.4, -1), P('spine', 0.3, -1), P('plate', 0.5, -1), P('flaps', 0.5, 1)] } as unknown as Genome;
  const old = { ...s.save(), v: 1, g, parts: ['grasp', 'tail', 'eye', 'spine', 'plate', 'flaps'], hist: [{ tier: 0, gen: 1, g }] } as unknown as Save, u = Sim.load(old);
  assert.equal(u.me.g.plan, 'radio'); assert.equal(u.tier, 3); assert.equal(u.dna, 40); assert.equal(u.me.g.parts.length, 7, 'every old part found a socket'); assert.ok(fits(u.me.g, 3)); assert.ok(u.parts.has('flagellum'));
});

test('every sea has life in the open water, not only on the floor', () => {
  for (let t = 0; t < TIERS.length; t++) { const s = new Sim(newGenome('arrow'), 'easy'); s.tier = t; s.npcs = []; s.populate(true); const open = s.npcs.filter((n) => n.b.life !== 'crawl' && n.b.life !== 'fixed').length; assert.ok(open >= 36, `${open} in open water in sea ${t}`); assert.ok(s.npcs.length < 180, `${s.npcs.length} animals is too many to draw`); }
});

test('a bite takes health, more on hard than on easy, and enough of them kill', () => {
  const took = (d: 'easy' | 'normal' | 'hard', plan: 'radio' | 'moll') => { const s = new Sim(newGenome(plan), d), h = s.me.hp; s.hurt(s.me, 1, 'test', s.me.x, s.me.y, false); return h - s.me.hp; };
  assert.ok(took('easy', 'radio') > 0 && took('normal', 'radio') > took('easy', 'radio') && took('hard', 'radio') > took('normal', 'radio')); assert.ok(took('normal', 'moll') > 0 && took('normal', 'moll') < took('normal', 'radio'));
  const s = new Sim(newGenome('radio'), 'normal'); s.hurt(s.me, 999, 'test', s.me.x, s.me.y, false); assert.ok(s.evs.some((e) => e.k === 'die')); assert.equal(s.deaths, 1);
});

test('a save from before the Ordovician opens, and goes on past the shore', () => {
  const a = new Sim(newGenome('arrow'), 'normal'); a.tier = 7; a.sites = [0, 1, 0, 1, 0, 1, 0, 0]; const old = JSON.parse(JSON.stringify(a.save())); old.done = true;
  const s = Sim.load(old); assert.equal(s.tier, 7); assert.ok(s.T.title); assert.equal(s.done, false); s.terrorIn = 9999; s.gain(1e4, true); for (let i = 0; i < 4000 && !s.ashore; i++) { s.me.hp = s.me.st.hp; s.step(1 / 60, { dx: 0, dy: -1, dash: false, shock: false }); }
  assert.ok(s.ashore, 'reaches the shore again'); s.onward(); assert.ok(s.fork); s.go(s.fork![0]); for (let i = 0; i < 600; i++) s.step(1 / 60, { dx: 1, dy: 0, dash: false, shock: false }); assert.equal(s.tier, 8); assert.ok(s.npcs.length > 20, 'the new age is alive: ' + s.npcs.length); // 30 to 128 after ten seconds in 40 tries (round 30); 40 failed 1 in 6
});
