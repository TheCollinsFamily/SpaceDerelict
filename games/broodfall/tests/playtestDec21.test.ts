/**
 * A playtester's Dec 21 2026 report: the "Restore limb tissue" form, which only a limb grown from an eaten Broodmother
 * Den or Brood Pit can meet, said nothing of how, and was offered on landings that deal neither.
 */
import { describe, expect, it } from 'vitest';
import { REQUISITIONS, TERRITORIES } from '../content/campaign';
import { newCampaign, plan, type CampaignState } from '../src/meta/campaign';
import { canMeet } from '../src/meta/feasible';
import { goalText, instance } from '../src/meta/goals';
import { themeOf } from '../src/sim/sim';

const sited = (over: Partial<CampaignState> = {}): CampaignState => ({ ...newCampaign(7), captures: 6, deployments: 8, ...over });
const tissue = REQUISITIONS.find((r) => r.id === 'tissue')!;

describe('the tissue form', () => {
  it('says how tissue is restored', () => {
    expect(goalText(instance(tissue, 0))).toMatch(/Broodmother Den or Brood Pit/);
  });

  it('is met only where a Den or a Brood Pit can be dealt', () => {
    const p = plan(sited(), TERRITORIES[TERRITORIES.length - 1].id);
    const healers = new Set([themeOf('brood'), themeOf('hatch')]);
    const none = (p.config.organPool ?? []).filter((o) => !healers.has(o));
    expect(canMeet(instance(tissue, 0), { ...p.config, organPool: none, startOrgans: [] })).toBe(false);
    expect(canMeet(instance(tissue, 0), { ...p.config, organPool: [...none, themeOf('hatch') as never] })).toBe(true);
  });
});
