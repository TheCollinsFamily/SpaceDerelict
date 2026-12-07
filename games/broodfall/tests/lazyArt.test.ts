import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LazyArt, UNITS_AT_ANY_MOMENT, artNeeds } from '../src/render/lazyArt';
import { Sim, enemySpec } from '../src/sim/sim';

// Nov 30 2026: the page loaded every limb and unit at its start, 2.7 GB of decoded pictures, behind the main menu.
describe('art that loads when a deployment needs it', () => {
  const make = () => {
    const loads: string[] = [];
    const art = new LazyArt<{ file: string }, { id: string }>(
      { spitter: { file: 'a' }, mortar: { file: 'b' }, broken: { file: 'c' } },
      async (id) => { loads.push(id); return id === 'broken' ? null : { id }; });
    return { art, loads };
  };

  it('loads nothing until something asks', () => {
    const { art, loads } = make();
    expect(loads).toEqual([]);
    expect(art.size).toBe(0);
    expect(art.loaded('spitter')).toBeUndefined();
    expect(loads).toEqual([]);
  });

  it('the first ask starts one load, and the art is there when the load ends', async () => {
    const { art, loads } = make();
    expect(art.get('spitter')).toBeUndefined();
    expect(art.get('spitter')).toBeUndefined();
    await art.want('spitter');
    expect(loads).toEqual(['spitter']);
    expect(art.get('spitter')).toEqual({ id: 'spitter' });
    expect(art.has('spitter')).toBe(true);
    expect([...art].map(([id]) => id)).toEqual(['spitter']);
    expect(art.askedFor).toEqual(['spitter']);
  });

  it('art that failed stays out, and is not loaded a second time', async () => {
    const { art, loads } = make();
    await art.wantAll(['broken', 'broken', 'mortar']);
    expect(art.get('broken')).toBeUndefined();
    expect(art.get('mortar')).toEqual({ id: 'mortar' });
    expect(loads).toEqual(['broken', 'mortar']);
  });

  it('a name that the manifest does not have loads nothing', async () => {
    const { art, loads } = make();
    await art.want('spitter@bone');
    expect(art.get('nothing')).toBeUndefined();
    expect(loads).toEqual([]);
    art.set('spitter@bone', { id: 'look' });
    expect(art.loaded('spitter@bone')).toEqual({ id: 'look' });
  });

  it('a load that throws does not break the caller', async () => {
    const art = new LazyArt<number, number>({ a: 1 }, async () => { throw new Error('no file'); });
    await expect(art.want('a')).resolves.toBeUndefined();
    expect(art.get('a')).toBeUndefined();
  });
});

describe('what a deployment needs soon', () => {
  const manifest = JSON.parse(readFileSync(join(__dirname, '..', 'public', 'art', 'manifest.json'), 'utf8')) as { limbs: Record<string, unknown>; units: Record<string, unknown> };

  it('is the hand, the board, the next wave and the units that come at any moment', () => {
    const sim = new Sim({ gridW: 50, gridH: 40, cellPx: 26, seed: 7 });
    const needs = artNeeds(sim);
    for (const c of sim.hand) expect(needs.limbs).toContain(c.family);
    for (const k of Object.keys(sim.previewNextWave())) expect(needs.units).toContain(k);
    for (const k of UNITS_AT_ANY_MOMENT) { expect(needs.units).toContain(k); expect(enemySpec(k).caste).toBe('science'); }
  });

  it('is a small part of the art: not every limb, not every unit', () => {
    const sim = new Sim({ gridW: 50, gridH: 40, cellPx: 26, seed: 7 });
    const needs = artNeeds(sim);
    expect(needs.limbs.length).toBeLessThan(Object.keys(manifest.limbs).length / 2);
    expect(needs.units.length).toBeLessThan(Object.keys(manifest.units).length / 2);
  });

  it('the art set does not load every limb or unit at its start', () => {
    const src = readFileSync(join(__dirname, '..', 'src', 'render', 'art.ts'), 'utf8');
    expect(src).toMatch(/set\.limbs = new LazyArt\(/);
    expect(src).toMatch(/set\.units = new LazyArt\(/);
    expect(src).not.toMatch(/set\.limbs\.set\(id/);
  });
});

describe('art that left the board is freed (LazyArt.drop, IsoRenderer.freeUnusedArt)', () => {
  it('a dropped piece is out, and the next ask loads it again', async () => {
    let loads = 0;
    const art = new LazyArt<number, { n: number }>({ a: 1 }, async () => ({ n: ++loads }));
    await art.want('a');
    expect(art.get('a')).toEqual({ n: 1 });
    expect(art.drop('a')).toEqual({ n: 1 });
    expect(art.has('a')).toBe(false);
    expect(art.dropped).toBe(1);
    expect(art.get('a')).toBeUndefined(); // starts the load again
    await art.want('a');
    expect(art.get('a')).toEqual({ n: 2 });
  });

  it('dropping a piece that is not in does nothing', () => {
    const art = new LazyArt<number, number>({ a: 1 }, async () => 1);
    expect(art.drop('a')).toBeUndefined();
    expect(art.dropped).toBe(0);
  });

  it('the board never frees what the hand, the board or the next wave needs, nor what a sprite on the stage draws', () => {
    const src = readFileSync(join(__dirname, '..', 'src', 'render', 'isoRender.ts'), 'utf8');
    const body = src.slice(src.indexOf('private freeUnusedArt('), src.indexOf('private freeUnusedArt(') + 1600);
    expect(body).toMatch(/walk\(this\.app\.stage\)/);
    expect(body).toMatch(/needs\.units\.includes/);
    expect(body).toMatch(/needs\.limbs\.includes/);
    expect(body).toMatch(/FREE_AFTER_MS/);
  });
});
