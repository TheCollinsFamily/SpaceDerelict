/**
 * The Limb Codex shows small baked pictures on its tiles and look chips (tools/codex/bake-thumbs.mjs), not whole
 * atlases (a playtester, Dec 2 2026: the codex "tanks performance"). Every limb and every look in the art manifest
 * has its picture, cut from the atlas and frame the manifest names now. When one fails, bake them again:
 *   BROODFALL_BROWSER=chrome node tools/codex/bake-thumbs.mjs
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const art = join(__dirname, '..', 'public', 'art');
const manifest = JSON.parse(readFileSync(join(art, 'manifest.json'), 'utf8'));
const thumbs = JSON.parse(readFileSync(join(art, 'codex', 'thumbs.json'), 'utf8'));

interface Cut { file: string; atlas: string; bytes: number; f: number }

function check(name: string, cut: Cut | undefined, atlas: string, f: number): string[] {
  if (!cut) return [`${name}: no picture`];
  const bad: string[] = [];
  if (!existsSync(join(art, cut.file))) bad.push(`${name}: ${cut.file} is missing`);
  if (cut.atlas !== atlas) bad.push(`${name}: cut from ${cut.atlas}, the atlas now is ${atlas}`);
  else if (cut.bytes !== statSync(join(art, atlas)).size) bad.push(`${name}: ${atlas} changed after the picture was cut`);
  if (cut.f !== f) bad.push(`${name}: cut from frame ${cut.f}, the first idle frame now is ${f}`);
  return bad;
}

describe('the codex pictures', () => {
  it('every limb and every look has one, cut from its atlas as it is now', () => {
    const bad: string[] = [];
    for (const [family, a] of Object.entries<any>(manifest.limbs)) {
      bad.push(...check(family, thumbs[family], a.atlas, a.anims.idle.start));
      for (const [k, v] of Object.entries<any>(a.variants ?? {})) bad.push(...check(`${family} (${k})`, thumbs[family]?.looks?.[k], v.atlas, v.anims.idle.start));
    }
    expect(bad).toEqual([]);
  });

  it('they are small: the tiles and chips of every limb load less than 2 MB', () => {
    let total = 0;
    for (const t of Object.values<any>(thumbs)) {
      total += statSync(join(art, t.file)).size;
      for (const l of Object.values<any>(t.looks)) total += statSync(join(art, l.file)).size;
    }
    expect(total).toBeLessThan(2 * 1024 * 1024);
  });
});
