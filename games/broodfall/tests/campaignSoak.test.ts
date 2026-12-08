/**
 * A whole campaign PLAYED with no crash (Bruno, Dec 7 2026): mission 1 to the last mission, each mission built by
 * plan() as the page builds it and played to its end by the bot in the real sim. tools/measure/campaign-soak.ts
 * runs many more (every ally, many seeds); this one keeps the walk itself from breaking, and puts every command a
 * player can send through the sim at least once. About 35 s.
 */
import { describe, expect, it } from 'vitest';
import { campaign, PLAYER_COMMANDS } from '../tools/measure/campaign-soak';

describe('the campaign, played', () => {
  it('seed 1, allied with the Delegation: every mission ends, defences too, nothing throws, the campaign ends', () => {
    const { results, ended, commands } = campaign(1, 'delegation');
    expect(results.filter((r) => r.fault).map((r) => `#${r.n} ${r.territory}: ${r.fault}`)).toEqual([]);
    expect(results[0].first).toBe(true);
    expect(results.some((r) => r.last)).toBe(true);
    // A counter-attack is called and defended, on the board remembered from the win there.
    expect(results.some((r) => r.defence)).toBe(true);
    expect(ended).toBe(true);
    // Every command a player can send went through the sim at least once (the bot's EXERCISE switch), but those the
    // campaign cannot offer (their note in PLAYER_COMMANDS says why).
    const untested = Object.entries(PLAYER_COMMANDS).filter(([k, note]) => !note && !commands[k]?.ok).map(([k]) => k);
    expect(untested).toEqual([]);
  }, 180_000);
});
