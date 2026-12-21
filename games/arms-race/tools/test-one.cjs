/** Runs only the named test files: node tools/test-one.cjs giants answers */
const esbuild = require('esbuild'), path = require('path'), { spawnSync } = require('child_process'); const G = path.join(__dirname, '..'), n = process.argv.slice(2), O = path.join(G, 'dist-test');
esbuild.buildSync({ entryPoints: n.map((f) => path.join(G, 'tests', f + '.test.ts')), bundle: true, platform: 'node', format: 'cjs', outdir: O, outExtension: { '.js': '.cjs' }, logLevel: 'error' });
process.exit(spawnSync(process.execPath, ['--test', ...n.map((f) => path.join(O, f + '.test.cjs'))], { stdio: 'inherit', cwd: G }).status);
