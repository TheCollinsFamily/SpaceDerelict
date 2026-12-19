/**
 * Copies the painted Cambrian art and its measurements from the kids' game (Ten Million Babies / Cambrian Monsters,
 * RFab frontend repo) into this game. Run again only if that art changes: node tools/import-art.cjs
 * Not copied: the cartoon children, smiling plankton and worm, machines, films.
 */
const fs = require('fs'), path = require('path'), os = require('os');
const F = 'C:/Users/Merry/dev/reality-fabricator/reality-fabricator-frontend';
const SRC = F + '/src/kids/games/arcade/cambrian-monsters';
const DATA = F + '/src/app/components/arcade/games/cambrian-monsters/cambrian-monsters.data.ts';
const HERE = path.join(__dirname, '..');
const OUT = path.join(HERE, 'public', 'art');
fs.mkdirSync(OUT, { recursive: true });
const esbuild = require(path.join(HERE, 'node_modules', 'esbuild'));
const tmp = path.join(os.tmpdir(), 'arms-race-cm.cjs');
esbuild.buildSync({ entryPoints: [DATA], bundle: true, platform: 'node', outfile: tmp });
const d = require(tmp);

const keep = (f) => /^(a_|w_|e_|bg_|p_|s_)/.test(f) && !/driller|bg_lab|bg_map/.test(f)
  || /^h_(back|claw|lobo|tent|trilo)[23]\.webp$/.test(f) || /^g_(back|claw|lobo|tent|trilo)[23]\.webp$/.test(f) || /^o_(egg|eggs|bubble|bit)\.webp$/.test(f);
let n = 0, bytes = 0;
for (const f of fs.readdirSync(SRC)) if (f.endsWith('.webp') && keep(f)) {
  fs.copyFileSync(path.join(SRC, f), path.join(OUT, f)); n++; bytes += fs.statSync(path.join(OUT, f)).size;
}
const anims = {}, rigs = {};
for (const [k, v] of Object.entries(d.CM_ANIMS)) if (k !== 'driller') anims[k] = v;
for (const [k, v] of Object.entries(d.CM_RIGS)) if (/[23]$/.test(k)) rigs[k] = v;
const ratios = {};
for (const b of d.CM_BEASTS) if (b.id !== 'driller') ratios[b.id] = typeof d.CM_RATIO === 'object' && d.CM_RATIO[b.id] || d.cmRatio(b.id);
fs.writeFileSync(path.join(HERE, 'src', 'rigs.json'), JSON.stringify({ anims, rigs, ratios }));
console.log(n + ' pictures, ' + (bytes / 1e6).toFixed(1) + ' MB', 'ratio sample', ratios.opabinia, ratios.ottoia);
