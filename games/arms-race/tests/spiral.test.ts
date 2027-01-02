/** Jan 1 2027 (two real-time newcomer runs each ended with four lives lost in about a minute; SPIRAL_PRINT=1 prints every life): the same sea-three situation (Fair, one Haikoucaris that comes straight for you, two young beside
 *  you) played by three pilots: one that never dodges, one that swims straight away whenever the hunter is near, and one that only runs for 8 s
 *  after it has been hit (a newcomer learning the hard way). Prints each life: when it began, its hits, its end. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedRun } from '../src/seed';
import { newRun, opened } from '../src/run';
import { newGenome, oval, Sim } from '../src/sim';

const play = (pilot: 'still' | 'flee' | 'late') => {
  seedRun('SPIRAL'); const s = new Sim(oval(newGenome('arrow'), 2), 'normal', 0, newRun(1, opened([]))); s.run!.draft = null; s.run!.owed = []; s.toSea(2); s.run!.draft = null;
  s.zoomLeft = 1; s.terrorIn = 1e9; s.nextEvent = 1e9; s.brood = [s.young(0), s.young(1)]; for (const b of s.brood) { b.alive = true; b.hp = b.st.hp; }
  let H: any = null, runTo = -1, quiet = 0; const lives: { from: number; hits: number[]; sliver?: number; end?: number; by?: string }[] = [{ from: 0, hits: [] }]; let me = s.me;
  for (let i = 0; i < 60 * 240 && s.run!.over !== 'lost'; i++) {
    s.lurkers = []; s.terrorIn = 1e9; s.nextEvent = 1e9; s.fork = null; s.shed = null; s.mate = null; s.growth = 0;
    if ((!H || H.hp <= 0 || Math.hypot(H.x - s.me.x, H.y - s.me.y) > 1600) && s.time >= quiet) { H = s.spawn('haikoucaris', s.me.x + 520, s.me.y); H.peace = 0; }
    s.npcs = s.npcs.filter((n) => n === H); if (H.state === 'calm' && (H.peace ?? 0) <= 0) { H.state = 'hunt'; H.tx = s.me.x; H.ty = s.me.y; }
    const d = Math.hypot(H.x - s.me.x, H.y - s.me.y) || 1, away = (pilot === 'flee' && d < 420) || (pilot === 'late' && s.time < runTo);
    s.step(1 / 60, { dx: away ? (s.me.x - H.x) / d : 0, dy: away ? (s.me.y - H.y) / d : 0, dash: false, shock: false });
    const L = lives[lives.length - 1];
    for (const e of s.evs as any[]) { if (e.k === 'hurt') { L.hits.push(+s.time.toFixed(1)); runTo = s.time + 8; } if (e.k === 'sliver') L.sliver = +s.time.toFixed(1); if (e.k === 'die') { L.end = +s.time.toFixed(1); L.by = e.by; } }
    s.evs = [];
    if (s.me !== me) { if (Math.hypot(s.me.x - me.x, s.me.y - me.y) > 1500) quiet = s.time + 8 /* an egg hatched far off: the game clears that water; a new hunter finds it after a while */; me = s.me; runTo = -1; lives.push({ from: +s.time.toFixed(1), hits: [] }); }
  }
  return { lives, over: s.run!.over === 'lost' ? `line died out at ${s.time.toFixed(1)} s` : 'line alive after 240 s' };
};

test('the death spiral: the last life takes two hits, the first one says so, and a line that never dodges still dies out', () => {
  const R = Object.fromEntries((['still', 'late', 'flee'] as const).map((p) => [p, play(p)]));
  if (process.env.SPIRAL_PRINT) for (const [p, r] of Object.entries(R)) { console.log(`PILOT ${p}: ${r.over}`); r.lives.forEach((l, i) => console.log(`  life ${i + 1}: from ${l.from}s, hits at ${l.hits.join(', ') || '-'}${l.sliver !== undefined ? ` (sliver at ${l.sliver}s)` : ''}, ${l.end !== undefined ? `dies at ${l.end}s, ${(l.end - l.from).toFixed(1)} s after it began` : 'alive'}`)); }
  /* round 11: the warning hit is the LAST life's only (it was every life's, and that net was all of the ease since 9fceb62d: bots 26 -> 39 of 48) */ for (const l of R.still.lives.filter((q) => q.end !== undefined).slice(-1)) { assert.equal(l.hits.length, 2, `a life ended on its first hit: ${JSON.stringify(l)}`); assert.ok(l.sliver === l.hits[0], 'the first hit was the warning'); }
  assert.match(R.still.over, /died out/, 'a line that never dodges still dies out: the hunters are as hard as before');
  const life = (r: typeof R.still) => { const ended = r.lives.filter((q) => q.end !== undefined); return ended.reduce((a, q) => a + q.end! - q.from, 0) / Math.max(1, ended.length); };
  assert.ok(life(R.late) > life(R.still) * 1.1 /* round 11: 1.4 while every life had a warning hit to run from; measured 17.1 s against 14.4 s with the last life's only */, `a line that runs once hit lives longer a life (${life(R.late).toFixed(1)} s) than one that never dodges (${life(R.still).toFixed(1)} s)`);
  assert.match(R.flee.over, /alive/, 'and one that keeps away is never caught');
});
