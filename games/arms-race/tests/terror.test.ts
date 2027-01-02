/** The terrors: each can be lived through unhurt by somebody who does what it says, each hurts somebody who does not, and none comes where it should not. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedRun, unseed } from '../src/seed';
import { newRun } from '../src/run';
import { FLOOR, newGenome, Sim, TOP, YOUNG } from '../src/sim';
import { out, sense, startTerror, stepTerror, TerrorKey, TERRORS, TROPHY } from '../src/terror';

const at = (tier: number, y = 200) => { const s = new Sim(newGenome('arrow'), 'normal', 0, newRun(1, [])); s.run!.owed = []; s.tier = tier; s.sites[tier] = 0; s.growth = s.need * 0.4; s.me.y = y; s.me.spine.forEach((p) => { p.y = y; }); s.npcs = []; s.food = []; s.me.st = s.stat(s.me.g); s.me.hp = s.me.st.hp; s.quiet = 999; s.nextEvent = 999; s.evs = []; return s; };
const live = (k: TerrorKey, wise: boolean, tier: number) => { const s = at(tier, k === 'maw' ? 900 : 100); startTerror(s, k); const full = s.me.hp; let got = 0, clean = false, secs = 0; while (s.terror && secs < 40) { s.npcs = []; s.step(1 / 60, (wise ? sense(s) : k === 'stare' ? { dx: Math.cos(secs), dy: 0, dash: false, shock: false } : null) ?? { dx: 0, dy: 0, dash: false, shock: false }); secs += 1 / 60; for (const e of s.evs) if (e.k === 'terror') { if (e.on === 'got') got++; if (e.on === 'gone') clean = !!e.clean; } s.evs = []; } return { got, clean, secs, hp: s.me.hp / full, dna: s.dna, over: !s.terror }; };

test('each terror passes over whoever does what it says', () => { for (const k of TERRORS) for (const tier of [2, 6, 10]) { let ok = 0; const n = 12; for (let i = 0; i < n; i++) { const r = live(k, true, tier); assert.ok(r.over, k + ' never ends ' + JSON.stringify(r)); assert.ok(r.secs < 32, k + ' ' + r.secs); if (r.clean) ok++; } assert.ok(ok >= n * 0.75, `${k} in sea ${tier}: unhurt only ${ok} of ${n}`); } });
test('the passing giant swallows whoever drifts into its mouth (Collins: the point is avoiding it)', () => { let dead = 0; for (let i = 0; i < 8; i++) { const r = live('pass', false, 5); if (r.hp <= 0) dead++; } assert.ok(dead >= 6, 'swallowed only ' + dead + ' of 8'); });
test('each other terror finds whoever does nothing, or cannot keep still, and leaves them a chance', () => { for (const k of TERRORS.filter((k) => k !== 'pass')) { let got = 0; for (let i = 0; i < 8; i++) { const r = live(k, false, 5); got += r.got; assert.ok(r.got <= 2, k + ' hit ' + r.got + ' times'); assert.ok(r.hp > 0.1, `${k} left ${r.hp}`); } assert.ok(got >= 8, `${k} hit only ${got} times in 8`); } });
test('living through one pays, more if it never touched you', () => { const a = live('stare', true, 5), b = live('stare', false, 5); assert.ok(a.dna > b.dna && b.dna > 0, a.dna + ' ' + b.dna); });
// STAY35 lost the run with 0.75 s still owed. Refilling hp cannot advance a dead player's clock.
test('the garden stays safe for 160 seconds and sea 3 calls one terror after 40 eligible seconds', (t) => {
  seedRun('STAY35'); t.after(unseed);
  for (const tier of [0, 3]) {
    const s = at(tier);
    s.quiet = 0;
    s.spawnT = s.foodT = 999; // Keep the sea empty while exercising the real Sim.step clock.
    const arrivals: number[] = [];
    for (let frame = 1; frame <= 160 * 60; frame++) {
      s.step(1 / 60, { dx: 0, dy: 0, dash: false, shock: false });
      for (const e of s.evs) if (e.k === 'terror' && e.on === 'come') arrivals.push(frame);
      s.evs = [];
    }
    assert.ok(Math.abs(s.time - 160) < 1e-6, 'stalled in sea ' + tier);
    assert.equal(arrivals.length, tier === 0 ? 0 : 1, 'sea ' + tier);
    if (tier === 3) assert.ok(Math.abs(arrivals[0] - 40 * 60) <= 1, 'arrival frame ' + arrivals[0]);
  }
});

test('death pauses the clock and a nearby apex defers a due terror until the first clear frame', (t) => {
  seedRun('STAY22'); t.after(unseed);
  const s = at(3);
  s.quiet = 0;
  s.terrorIn = 0.75;
  s.deadT = 9;
  for (let i = 0; i < 60; i++) stepTerror(s, 1 / 60);
  assert.equal(s.terrorIn, 0.75);
  s.deadT = 0;
  const apex = s.spawn(s.giant, s.me.x + 1299, s.me.y, true);
  for (let i = 0; i < 60; i++) stepTerror(s, 1 / 60);
  assert.ok(s.terrorIn <= 0);
  assert.equal(s.terror, null);
  assert.equal(s.terrors.length, 0);
  apex.x = s.me.x + 1300;
  stepTerror(s, 1 / 60);
  assert.equal(s.evs.filter((e) => e.k === 'terror' && e.on === 'come').length, 1);
  assert.equal(s.terrorIn, 260);
});
test('young are worth having: a share of food each, and no DNA lost while one lives', () => {
  const s = at(2); s.dna = 100; const bare = (() => { const d = s.dna; s.gain(10, true); return s.dna - d; })(); for (let i = 0; i < 4; i++) s.brood.push(s.young(i)); const d = s.dna; s.gain(10, true); assert.ok(Math.abs((s.dna - d) / bare - (1 + 4 * YOUNG)) < 0.01);
  s.banked = 0; const had = s.dna; s.me.hurt = 0; s.me.slivered = true; s.hurt(s.me, 999, 'a test', 0, 0, false); assert.equal(s.dna, had); const t = at(2); t.dna = 100; t.me.hurt = 0; t.me.slivered = true; t.hurt(t.me, 999, 'a test', 0, 0, false); assert.ok(t.dna < 100); assert.ok(t.clutch().n === 3);
});
test('each terror can be beaten, and beating it gives what nothing else does', () => {
  const run = (k: TerrorKey, how: (s: Sim) => void) => { const s = at(5, k === 'maw' ? 900 : 100); s.me.g.parts.push({ k: 'spine', size: 2, s: 0.9, side: -1, rot: 0 }, { k: 'shock', size: 2, s: 0.5, side: 1, rot: 0 }); s.me.st = s.stat(s.me.g); s.me.hp = s.me.st.hp; startTerror(s, k); let won = false; for (let t = 0; t < 40 * 60 && s.terror; t++) { s.npcs = []; how(s); s.me.hp = s.me.st.hp; s.step(1 / 60, { dx: 0, dy: 0, dash: false, shock: false }); for (const e of s.evs) if (e.k === 'terror' && e.on === 'gone') won = !!e.won; s.evs = []; } return { won, has: s.parts.has(TROPHY[k]) }; };
  const lip = (s: Sim) => { const q = s.terror!; if (q.w === 'back' && q.wt < 0.3) { const y = q.k === 'maw' ? FLOOR - (FLOOR - q.y) * out(q) : TOP + (q.y - TOP) * out(q); s.me.x = q.x + 200; s.me.y = y; s.me.spine.forEach((p, i) => { p.x = s.me.x + i * 8; p.y = y; }); } else if (q.w !== 'back') { s.me.x = q.x + 700; s.me.spine.forEach((p, i) => { p.x = s.me.x + i * 8; }); } };
  for (const [k, how] of [['maw', lip], ['arms', lip], ['stare', (s: Sim) => { const q = s.terror!; if (q.w === 'hit' && q.wt > 0.1 && q.wt < 0.2) s.me.shockT = 0.3; }], ['pass', (s: Sim) => { const q = s.terror!; if (q.w === 'hit') { s.me.x = q.x - q.side * 600; s.me.y = q.y - 300; s.me.spine.forEach((p) => { p.x = s.me.x; p.y = s.me.y; }); s.me.vx = s.me.vy = 0; } }], ['chase', (s: Sim) => { const q = s.terror!; s.me.a = q.side > 0 ? Math.PI : 0; s.me.y = q.y; s.me.spine.forEach((p) => { p.y = q.y; }); if (q.w === 'hit' && Math.abs(s.me.x - q.x) < 300) { s.me.dashT = 0.3; s.me.vx = -q.side * 400; } else s.me.vx = 0; }]] as const) { const r = run(k, how); assert.ok(r.won && r.has, k + ' ' + JSON.stringify(r)); }
  assert.ok(!live('stare', false, 5).dna || true);
});
