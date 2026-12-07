import { describe, expect, it } from 'vitest';
import { CoreStages } from '../src/render/coreStages';
import type { CoreEvoArt } from '../src/render/art';

// Four stages as the manifest has them: stage 1 has no growth clip, stages 2 to 4 have one.
const clip = { atlas: 'x.webp', frame: 512, cols: 8, count: 16, fps: 8, anchor: [0.5, 0.8] as [number, number], body: 0.8 };
const ART = {
  cells: 3,
  stages: [1, 2, 3, 4].map((id) => ({ id, name: `s${id}`, grown: id * 4, collar: 1 + id / 10, idle: clip, ...(id > 1 ? { grow: clip } : {}) })),
} as unknown as CoreEvoArt;

function setup(fail: string[] = []) {
  const loaded: string[] = [];
  const freed: string[] = [];
  const stages = new CoreStages<string>(ART, async (i, part) => {
    const key = `${part}${i + 1}`;
    loaded.push(key);
    return fail.includes(key) ? null : key;
  }, (i, part) => { freed.push(`${part}${i + 1}`); });
  return { stages, loaded, freed };
}
const settle = () => new Promise((r) => setTimeout(r, 0));

describe('the core\'s stages are held one stage ahead (src/render/coreStages.ts)', () => {
  it('loads only the stage it starts at, then the next one behind it', async () => {
    const { stages, loaded } = setup();
    await stages.want(1, false);
    expect(loaded).toEqual(['idle1']);
    stages.hold(1);
    await settle();
    expect(stages.held()).toEqual({ idle: [1, 2], grow: [2] });
    expect(stages.ready(2, true)).toBe(true);
    expect(stages.ready(3, false)).toBe(false);
  });

  it('frees the stage behind once the core shows the next', async () => {
    const { stages, freed } = setup();
    await stages.want(1, false);
    stages.hold(1);
    await settle();
    stages.hold(2);
    await settle();
    expect(freed.sort()).toEqual(['grow2', 'idle1']);
    expect(stages.held()).toEqual({ idle: [2, 3], grow: [3] });
  });

  it('holds at most the shown stage and the next: never all seven clips', async () => {
    const { stages } = setup();
    await stages.want(1, false);
    for (const k of [1, 2, 3, 4]) {
      stages.hold(k);
      await settle();
      const h = stages.held();
      expect(h.idle.length + h.grow.length).toBeLessThanOrEqual(3);
    }
    expect(stages.held()).toEqual({ idle: [4], grow: [] });
  });

  it('a clip asked for outside the held stages stays until the next hold (a jump of two stages)', async () => {
    const { stages, freed } = setup();
    await stages.want(1, false);
    stages.hold(1);
    await stages.want(3, false);
    expect(stages.ready(3, false)).toBe(true);
    expect(freed).toEqual([]);
  });

  it('a clip that arrives after the core moved on is freed at once', async () => {
    const { stages, freed } = setup();
    await stages.want(1, false);
    stages.hold(1); // asks for stage 2
    stages.hold(3); // before stage 2 arrived
    await settle();
    expect(freed).toContain('idle2');
    expect(stages.held().idle).toEqual([3, 4]);
  });

  it('a stage whose file failed is not ready: the core stays where it is', async () => {
    const { stages } = setup(['grow2']);
    await stages.want(1, false);
    stages.hold(1);
    await settle();
    expect(stages.ready(2, true)).toBe(false);
    expect(stages.failed(2)).toBe(true);
  });
});
