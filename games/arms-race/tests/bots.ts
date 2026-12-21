/** Bots that play the real rules, start to shore. */
import assert from 'node:assert/strict';
import { PlanKey } from '../src/data';
import { Bot, Sim, Difficulty, newGenome, Input } from '../src/sim';

export interface Run { minutes: number; deaths: number; done: boolean; tier: number; parts: number; tierMin: number[]; gens: number; firstPart: number; by: Record<string, number>; dna: number; kills: number }
export function play(plan: PlanKey, diff: Difficulty, care = 1, maxMin = 110, input?: (s: Sim) => Input, evolve = true): Run {
  const s = new Sim(newGenome(plan), diff), bot = new Bot(care); s.populateFood(true);
  const tierMin: number[] = [], by: Record<string, number> = {}; let last = 0, firstPart = -1, dna = 0;
  while (s.time < maxMin * 60 && !s.done) {
    if (evolve && !input && bot.wants(s) && !s.mate) s.call();
    const i = input ? input(s) : bot.input(s); s.step(1 / 30, i);
    for (const e of s.evs) { if (e.k === 'mate') { dna += s.dna - s.banked; s.hatch(bot.design(s)); } if (e.k === 'grow') { tierMin.push((s.time - last) / 60); last = s.time; } if (e.k === 'part' && firstPart < 0) firstPart = s.time; if (e.k === 'die') by[e.by] = (by[e.by] ?? 0) + 1; }
    s.evs = []; s.onward(); if (s.fork) s.go(s.fork[Math.floor(Math.random() * s.fork.length)]);
    assert.ok(Number.isFinite(s.me.x + s.me.y + s.growth + s.dna), 'a number broke');
    assert.ok(s.dna >= -0.001, 'spent DNA it did not have');
  }
  return { minutes: s.time / 60, deaths: s.deaths, done: s.done, tier: s.tier, parts: s.parts.size, tierMin, gens: s.gen, firstPart, by, dna, kills: s.kills };
}
export const show = (n: string, r: Run) => console.log(`${n.padEnd(26)} ${r.done ? 'ashore' : 'tier ' + r.tier} ${r.minutes.toFixed(1)} min, ${r.deaths} deaths, ${r.gens} gens, ${r.parts} parts, ${r.kills} kills, first part ${r.firstPart.toFixed(0)}s, tiers ${r.tierMin.map((x) => x.toFixed(1)).join(' ')} ${JSON.stringify(r.by)}`);

