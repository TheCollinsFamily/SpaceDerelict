/**
 * Bots play counted runs and the averages are printed. Tuning, not a test.
 *   node tools/tune.cjs 16 1:1 1:0 9:1        16 whole runs each of ladder step : care of the pilot
 *   node tools/tune.cjs worth 12 [keys...]    what each mutation and pair does by itself, 12 runs each
 */
const esbuild = require('esbuild'), path = require('path'), { spawnSync } = require('child_process'), G = path.join(__dirname, '..'), a = process.argv.slice(2), n = a[0] === 'worth' ? a.shift() : 'tune', O = path.join(G, 'dist-test', n + '.cjs');
esbuild.buildSync({ entryPoints: [path.join(G, 'tests', n + '.ts')], bundle: true, platform: 'node', format: 'cjs', outfile: O, logLevel: 'error' });
process.exit(spawnSync(process.execPath, [O, ...a], { stdio: 'inherit', cwd: G }).status);
