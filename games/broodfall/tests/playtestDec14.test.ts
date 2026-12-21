/**
 * The Dec 14 2026 playtest (notes/PLAYTEST-FEEDBACK-2026-12-15.md): the talk a new campaign keeps, the goals that break,
 * the goals a landing can meet, the lore a writer gets, and what "royal" means in a goal.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { DARES, EXPERIMENTS, REQUISITIONS, TERRITORIES } from '../content/campaign';
import { ORDERS as DIRECTIVES } from '../content/directives';
import { HOBBIES } from '../content/hobby';
import { boardFor, daresFor, experimentsFor, newCampaign, plan, summaryFor, type CampaignState } from '../src/meta/campaign';
import { hasTalk, keepTalk, mindIdOf, redated } from '../src/meta/carry';
import { canMeet, sends } from '../src/meta/feasible';
import { brokenBy, evaluate, goalBroken, instance, type RunReport } from '../src/meta/goals';
import { awaiting, dueThreads, openLetters, sendLetter, thread } from '../src/meta/letters';
import { FAR_CORNERS, FOR_LETTERS, LORE_LIMIT, NOT_FOR_YOKE, loreForLetters, loreForYoke } from '../src/meta/loreFor';
import { threadDue } from '../src/meta/onboarding';
import { campaignIdFor } from '../src/meta/shipAi';
import type { RunStats } from '../src/sim/types';

const stats = (over: Partial<RunStats> = {}): RunStats => ({
  kills: {}, killsByFamily: {}, killsByCause: {}, families: [], limbsLost: 0, cannibalized: 0, limbsGrown: 0, ...over,
} as unknown as RunStats);
const dare = (id: string) => instance(DARES.find((d) => d.id === id)!, 0);
const sited = (over: Partial<CampaignState> = {}): CampaignState => ({ ...newCampaign(7), captures: 6, deployments: 8, ...over });

describe('a new campaign can keep the conversations', () => {
  const old = (): CampaignState => {
    const s = openLetters({ ...sited(), said: ['mate-review', 'catgirl', 'desk-open'], greetingsSaid: ['catgirl', 'back-5', 'earth-0'] });
    return sendLetter(s, 'mirelle', 'Are you still on the edge of things?');
  };

  it('YOKE goes on with the mind she had, through any number of campaigns; a fresh one has its own', () => {
    const a = old(), b = keepTalk(a, newCampaign(8)), c = keepTalk(b, newCampaign(9));
    expect(mindIdOf(a)).toBe(campaignIdFor(7));
    expect(mindIdOf(b)).toBe(campaignIdFor(7));
    expect(mindIdOf(c)).toBe(campaignIdFor(7));
    expect(mindIdOf(newCampaign(8))).toBe(campaignIdFor(8));
    expect(summaryFor(b)).toMatch(/new posting/);
    expect(summaryFor(newCampaign(8))).not.toMatch(/new posting/);
  });

  it('the letters go along, and one that waits is answered after the next deployment', () => {
    const a = old(), b = keepTalk(a, newCampaign(8));
    expect(thread(b, 'mirelle')!.turns.length).toBe(thread(a, 'mirelle')!.turns.length);
    expect(awaiting(thread(b, 'mirelle')!)).toBe(true);
    expect(dueThreads(b)).toEqual([]);
    expect(dueThreads({ ...b, deployments: 1 })).toContain('mirelle');
    // The campaign left behind is not changed.
    expect(thread(a, 'mirelle')!.turns.every((t) => t.at === 8)).toBe(true);
    expect(redated(b.letters!, 0)).toBe(b.letters);
  });

  it('only the threads\' own lines count as said: the story plays again, and nobody is introduced twice', () => {
    const b = keepTalk(old(), newCampaign(8));
    expect(b.said).toEqual(expect.arrayContaining(['mate-review', 'catgirl']));
    expect(b.said).not.toContain('desk-open');
    expect(b.greetingsSaid ?? []).not.toContain('back-5');
    expect(b.greetingsSaid ?? []).not.toContain('earth-0');
    expect(threadDue({ ...b, faction: 'faithful', factionSince: 1, captures: 6, deployments: 8 } as CampaignState)).not.toBe('catgirl');
    expect(b.held).toEqual(newCampaign(8).held);
    expect(b.notes).toBe(0);
  });

  it('there is nothing to keep before the first mission is over', () => {
    expect(hasTalk(null)).toBe(false);
    expect(hasTalk(newCampaign(1, { onboarding: true }))).toBe(false);
    expect(hasTalk(old())).toBe(true);
  });
});

describe('a goal that is lost says so, and why', () => {
  it('"Only spitters" breaks on any other limb, and names it', () => {
    const g = dare('only-spitters');
    expect(goalBroken(g, { stats: stats() })).toBeNull();
    expect(goalBroken(g, { stats: stats({ families: ['spitter'] }) })).toBeNull();
    expect(goalBroken(g, { stats: stats({ families: ['spitter', 'spine'] }) })).toMatch(/^you grew /);
    expect(brokenBy(g, stats({ families: ['spitter'] }), { grow: 'spine' })).toBe(true);
    expect(brokenBy(g, stats({ families: ['spitter'] }), { grow: 'spitter' })).toBe(false);
    // Broken already: no second warning.
    expect(brokenBy(g, stats({ families: ['spine'] }), { grow: 'lasher' })).toBe(false);
  });

  it('"Never cannibalize" breaks on the first limb eaten; limbs lost past the form\'s limit', () => {
    expect(brokenBy(dare('no-eating'), stats(), { grow: 'spitter', eat: true })).toBe(true);
    expect(brokenBy(dare('no-eating'), stats(), { grow: 'spitter' })).toBe(false);
    expect(goalBroken(dare('no-eating'), { stats: stats({ cannibalized: 1 }) })).not.toBeNull();
    const keep = instance(REQUISITIONS.find((r) => r.id === 'preserve-limbs')!, 2);
    expect(goalBroken(keep, { stats: stats({ limbsLost: 3 }) })).toBeNull();
    expect(goalBroken(keep, { stats: stats({ limbsLost: 4 }) })).toBe('4, the limit was 3');
  });

  it('the report carries the reason with the result', () => {
    const r = { won: true, wavesCleared: 5, coreEndFrac: 1, scienceBanked: 0, stats: stats({ families: ['spitter', 'lasher'] }) } as RunReport;
    const [got] = evaluate([dare('only-spitters')], r);
    expect(got.met).toBe(false);
    expect(got.broken).toBeTruthy();
    const [ok] = evaluate([dare('only-spitters')], { ...r, stats: stats({ families: ['spitter'] }) });
    expect(ok.met).toBe(true);
    expect(ok.broken).toBeUndefined();
  });
});

describe('the briefing offers only what the landing can meet', () => {
  it('counts the waves as the sim sends them (measured Dec 15 2026, holds of 9 and 12)', () => {
    const at = (waves: number) => sends({ directive: { kind: 'hold', waves } });
    expect(at(1).largest).toBe(18);
    expect(at(3).largest).toBe(50);
    // Measured 91 and 98: a field station adds an escort to a siege, which the estimate leaves out (never over).
    for (const [waves, seen] of [[9, 91], [12, 98]]) { expect(at(waves).largest).toBeLessThanOrEqual(seen); expect(at(waves).largest).toBeGreaterThan(seen * 0.94); }
    expect(at(7).kinds.militia).toBe(29);
    expect(at(7).kinds.flier).toBe(29);
  });

  it('every landing, as an attack and as a defence, gets three forms it can meet', () => {
    for (const t of TERRITORIES) for (const deployments of [1, 4, 9, 15]) {
      const s = sited({ deployments });
      for (const st of [s, { ...s, held: [...s.held, t.id], underAttack: t.id }]) {
        const p = plan(st, t.id);
        expect(p.board.length, t.id).toBe(3);
        for (const g of p.board) expect(canMeet(g, p.config), `${t.id} ${g.def.id}`).toBe(true);
        expect(daresFor(p).length, t.id).toBeGreaterThanOrEqual(4);
      }
    }
  });

  it('"Everything burns" and "Forest" wait for a long landing, and are offered on one', () => {
    const ids = (id: string) => daresFor(plan(sited(), id)).map((d) => d.id);
    for (const id of ['granary', 'cul-de-sac', 'temple']) { expect(ids(id)).not.toContain('everything-burns'); expect(ids(id)).not.toContain('forest'); }
    for (const id of ['foundry', 'queens-hollow']) { expect(ids(id)).toContain('everything-burns'); expect(ids(id)).toContain('forest'); }
  });

  it('a harvest never asks for more science than ends it; a defence offers no royal experiment', () => {
    const samples = REQUISITIONS.find((r) => r.id === 'samples')!;
    expect(canMeet(instance(samples, 0), plan(sited(), 'granary').config)).toBe(false);
    expect(canMeet(instance(samples, 2), plan(sited(), 'university').config)).toBe(true);
    const s = sited();
    const def = { ...s, held: [...s.held, 'foundry'], underAttack: 'foundry' };
    const ids = experimentsFor(def, 'foundry').map((e) => e.id);
    expect(ids).not.toContain('royal-diet');
    expect(ids).not.toContain('puppet-queen');
    expect(experimentsFor(s, 'foundry').map((e) => e.id)).toContain('royal-diet');
  });

  it('every form, dare and experiment can still be met somewhere', () => {
    // The tissue form needs the Brood Womb (its Den and Brood Pit heal), so a campaign that holds it is tried too (Dec 21 2026).
    const womb = sited({ lineages: [...sited().lineages, 'womb'] });
    const plans = TERRITORIES.flatMap((t) => [plan(sited(), t.id), plan(womb, t.id)]);
    const tier = (id: string) => TERRITORIES.find((t) => t.id === id)!.tier;
    for (const d of [...REQUISITIONS, ...DARES]) expect(plans.some((p) => canMeet(instance(d, tier(p.territory)), p.config)), d.id).toBe(true);
    for (const e of EXPERIMENTS) expect(TERRITORIES.some((t) => experimentsFor(sited(), t.id).some((x) => x.id === e.id)), e.id).toBe(true);
  });

  it('the board is the same when he backs out and comes back', () => {
    const s = sited(), p = plan(s, 'foundry');
    expect(plan(s, 'foundry').board.map((g) => g.def.id)).toEqual(p.board.map((g) => g.def.id));
    expect(boardFor(s, 'foundry', undefined, p.config).map((g) => g.def.id)).toEqual(p.board.map((g) => g.def.id));
  });
});

describe('the lore each writer gets', () => {
  const book = readFileSync('content/lore/ship-ai-lorebook.md', 'utf8');

  it('every heading and bullet named is in the book', () => {
    for (const t of NOT_FOR_YOKE) expect(book).toContain(`\n## ${t}`);
    for (const t of FOR_LETTERS) expect(new RegExp(`^#{2,3} ${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'm').test(book), t).toBe(true);
    for (const t of FAR_CORNERS) expect(book).toContain(`\n- **${t}`);
  });

  it('YOKE\'s fits under rfab.ai\'s limit whole, to its last section, without the designers\' parts', () => {
    const l = loreForYoke(book);
    expect(l.length).toBeLessThan(LORE_LIMIT);
    expect(l.startsWith('## 1. Who YOKE is')).toBe(true);
    expect(l).toContain('## 17. What the asset keeps');
    expect(l).toContain('he never goes down and never meets anyone');
    expect(l).not.toContain('## 14. OPEN');
    expect(l).not.toContain('### Earth news');
  });

  it('a letter writer gets the canon at under half the size, and not the reveal', () => {
    const l = loreForLetters(book);
    expect(l.length).toBeLessThan(LORE_LIMIT / 2);
    expect(l).toContain('What she knows of the Empire');
    expect(l).toContain('The Sons of Man');
    expect(l).toContain('he never goes down and never meets anyone');
    expect(l).not.toContain('What the asset keeps: the reveal');
    expect(l).not.toContain('Form AN-3');
  });
});

describe('"royal" means one thing in a goal', () => {
  const goals = [...REQUISITIONS, ...DARES, ...EXPERIMENTS.map((e) => e.goal), ...HOBBIES.flatMap((h) => h.steps), ...DIRECTIVES];

  it('a goal that any of the three meets names the three; one that only the royal meets says so', () => {
    for (const g of goals) {
      const any = /^(stat:royals(Eaten|Captured)|family:cage)$/.test(g.measure), one = g.measure === 'kills:royal';
      if (any) expect(g.text, g.id).toMatch(/a royal, a consort or a matron/);
      if (one) expect(g.text, g.id).toMatch(/consort/i);
    }
    expect(goals.filter((g) => /royals(Eaten|Captured)|family:cage|kills:royal/.test(g.measure)).length).toBeGreaterThanOrEqual(5);
  });
});
