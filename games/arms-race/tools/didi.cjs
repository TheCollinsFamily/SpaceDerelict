// The kid-like cell player against the big hunter (tests/kidcell.ts): how often a kid gets behind it and kills it in the first minutes.
// node tools/didi.cjs [kids=120] [minutes=3] [turn]   (turn: try another DIDI.turn without editing src/deep.ts)
const path = require('path'), esbuild = require('esbuild'), G = path.join(__dirname, '..'), out = path.join(G, 'dist-test', 'didi-tool-' + process.pid + '.cjs');
const [kids = '120', minutes = '3', turn] = process.argv.slice(2);
esbuild.buildSync({ stdin: { contents: `import { kidCell, told } from './tests/kidcell'; import { DIDI } from './src/deep'; ${turn ? `DIDI.turn = ${Number(turn)};` : ''} console.log(told(kidCell(${Number(kids)}, ${Number(minutes)})));`, resolveDir: G, loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'error' });
try { require(out); } finally { require('fs').rmSync(out, { force: true }); }
