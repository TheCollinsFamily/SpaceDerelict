/**
 * A whole campaign PLAYED with no crash (Bruno, Dec 7 2026): mission 1 to the last mission, each mission built by
 * plan() as the page builds it and played to its end by the bot in the real sim. tools/measure/campaign-soak.ts
 * runs many more (every ally, many seeds); this one keeps the walk itself from breaking. About 20 s.
 */
import { describe, expect, it } from 'vitest';
import { campaign } from '../tools/measure/campaign-soak';

describe('the campaign, played', () => {
  it('seed 1, allied with the Delegation: every mission ends, nothing throws, the campaign ends', () => {
    const { results, ended } = campaign(1, 'delegation');
    expect(results.filter((r) => r.fault).map((r) => `#${r.n} ${r.territory}: ${r.fault}`)).toEqual([]);
    expect(results[0].first).toBe(true);
    expect(results.some((r) => r.last)).toBe(true);
    expect(ended).toBe(true);
  }, 180_000);
});
