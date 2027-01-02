/** Jan 2 2027 (a 20-minute newcomer run in real time: the line ended at minute 17 in Qingjiang, three lives to Burgessomedusa in 100 s, each young
 *  taking over inside the swarm and dying to two stings a second apart with no warning). The same swarm: six jellies about a player with two young,
 *  on Fair in sea three, flown by two pilots: one that swims a slow circle through them (a newcomer grazing) and one that does the same but swims
 *  away from the nearest jelly for 5 s once stung. JELLY_PRINT=1 prints every life. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedRun } from '../src/seed';
import { newRun, opened } from '../src/run';
import { newGenome, oval, Sim } from '../src/sim';

type Life = { from: number; hits: number[]; warned: number[]; end?: number; by?: string; gap?: number };
const play = (pilot: 'graze' | 'late') => {
  seedRun('JELLY'); const s = new Sim(oval(newGenome('arrow'), 2), 'normal', 0, newRun(1, opened([]))); s.run!.draft = null; s.run!.owed = []; s.toSea(2); s.run!.draft = null;
  s.zoomLeft = 1; s.terrorIn = 1e9; s.nextEvent = 1e9; s.brood = [s.young(0), s.young(1)]; for (const b of [s.me, ...s.brood]) { b.st = { ...b.st, hp: 12 }; b.alive = true; b.hp = 12; } /* the body the run had in Qingjiang: 12 health, two stings */
  const J: any[] = []; const place = (j: any) => { const a = Math.random() * Math.PI * 2, r = 220 + Math.random() * 260; j.x = s.me.x + Math.cos(a) * r; j.y = s.me.y + Math.sin(a) * r; };
  for (let i = 0; i < 6; i++) { const j = s.spawn('burgessomedusa', s.me.x, s.me.y); place(j); J.push(j); }
  assert.ok(J.every((j) => !!j.b.spiny && j.b.life === 'drift'), 'Burgessomedusa stings by touch');
  let runTo = -1, me = s.me, ang = 0; const lives: Life[] = [{ from: 0, hits: [], warned: [] }];
  for (let i = 0; i < 60 * 240 && s.run!.over !== 'lost'; i++) {
    s.lurkers = []; s.terrorIn = 1e9; s.nextEvent = 1e9; s.fork = null; s.shed = null; s.mate = null; s.growth = 0;
    s.npcs = s.npcs.filter((n) => J.includes(n)); for (const j of J) if (Math.hypot(j.x - s.me.x, j.y - s.me.y) > 800) place(j); /* the swarm stays about you, as it did in the run */
    const near = J.reduce((a, j) => (Math.hypot(j.x - s.me.x, j.y - s.me.y) < Math.hypot(a.x - s.me.x, a.y - s.me.y) ? j : a)), dn = Math.hypot(near.x - s.me.x, near.y - s.me.y) || 1;
    ang += 0.35 / 60; let dx = -Math.sin(ang), dy = Math.cos(ang);
    if (pilot === 'late' && s.time < runTo) { dx = (s.me.x - near.x) / dn; dy = (s.me.y - near.y) / dn; }
    s.step(1 / 60, { dx, dy, dash: false, shock: false });
    const L = lives[lives.length - 1];
    for (const e of s.evs as any[]) { if (e.k === 'hurt') { L.hits.push(+s.time.toFixed(1)); runTo = s.time + 5; } if (e.k === 'sliver') L.warned.push(+s.time.toFixed(1)); if (e.k === 'die') { L.end = +s.time.toFixed(1); L.by = e.by; } }
    s.evs = [];
    if (s.me !== me) { me = s.me; runTo = -1; lives.push({ from: +s.time.toFixed(1), hits: [], warned: [], gap: Math.round(Math.min(...J.map((j) => Math.hypot(j.x - s.me.x, j.y - s.me.y) - j.len * 0.5)))}); }
  }
  return { lives, over: s.run!.over === 'lost' ? `line died out at ${s.time.toFixed(1)} s` : 'line alive after 240 s' };
};

test('a jelly swarm: a young takes over clear of the bells, is not stung in its peace, and the death that ends the line was warned first', () => {
  const R = { graze: play('graze'), late: play('late') };
  if (process.env.JELLY_PRINT) for (const [p, r] of Object.entries(R)) { console.log(`PILOT ${p}: ${r.over}`); r.lives.forEach((l, i) => console.log(`  life ${i + 1}: from ${l.from}s${l.gap !== undefined ? ` (${l.gap} px from the nearest bell)` : ''}, stings at ${l.hits.join(', ') || '-'}, warned at ${l.warned.join(', ') || '-'}, ${l.end !== undefined ? `dies at ${l.end}s, ${(l.end - l.from).toFixed(1)} s after it began` : 'alive'}`)); }
  for (const r of Object.values(R)) for (const l of r.lives.slice(1)) { assert.ok((l.gap ?? 0) > 0, `a young took over inside a bell: ${JSON.stringify(l)}`); assert.ok(!l.hits.some((t) => t < l.from + 5), `stung inside the peace after a take-over: ${JSON.stringify(l)}`); }
  /* round 11: the warning hit is the last life's only */ for (const r of Object.values(R)) for (const l of r.lives.filter((q) => q.end !== undefined).slice(-1)) if (/died out/.test(r.over)) assert.ok(l.warned.length > 0 && l.warned[0] < l.end!, `a death to stings with no warning before it: ${JSON.stringify(l)}`);
  assert.ok(R.graze.lives.some((l) => l.hits.length > 0), 'the jellies still sting a player who swims through them');
});
