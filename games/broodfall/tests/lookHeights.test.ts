/**
 * An upgrade look is never shorter than its base look (playtest, Dec 7 2026: "some evolutions make a limb
 * smaller"). Measured on the real atlases, with the lift the board draws it with (tools/art/lib/lookHeight.mjs).
 * When it fails after a limb is baked again: node tools/art/look-lift.mjs
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
// @ts-expect-error an art tool in plain JS
import { LOOK_RISE, drawnHeight } from '../tools/art/lib/lookHeight.mjs';

const art = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art');
const manifest = JSON.parse(readFileSync(join(art, 'manifest.json'), 'utf8'));
const hasDwebp = spawnSync('dwebp', ['-version']).status === 0;

describe.skipIf(!hasDwebp)('upgrade looks (Dec 7 2026)', () => {
  it('each upgrade look draws at least 5% taller than its base look', () => {
    const short: string[] = [];
    let checked = 0;
    for (const [family, base] of Object.entries<any>(manifest.limbs)) {
      if (base.flat) continue; // a pool lies flat: its size is its reach, not its height
      const b = drawnHeight(art, base);
      for (const [key, look] of Object.entries<any>(base.variants ?? {})) {
        const v = drawnHeight(art, look);
        checked++;
        if (v < LOOK_RISE * b - 1e-3) short.push(`${family}@${key}: ${Math.round((v / b) * 100)}% of its base look`);
      }
    }
    expect(checked).toBeGreaterThan(40);
    expect(short).toEqual([]);
  }, 60_000);
});
