/**
 * Every upgrade look's lift written again (tools/art/lib/lookHeight.mjs): run it after a limb's base look is
 * baked again, since a lift is measured against the base look. tests/lookHeights.test.ts fails until it is run.
 *
 *   node tools/art/look-lift.mjs
 */
import { readManifest, putVariant } from './lib/manifest.mjs';

const m = readManifest();
for (const [family, base] of Object.entries(m.limbs ?? {})) {
  for (const [key, entry] of Object.entries(base.variants ?? {})) {
    putVariant(family, key, entry);
    const lift = readManifest().limbs[family].variants[key].lift;
    if (lift || entry.lift) console.log(`${family}@${key}: lift ${entry.lift ?? 1} -> ${lift ?? 1}`);
  }
}
