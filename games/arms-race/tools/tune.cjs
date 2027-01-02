/**
 * Bots play counted runs and the averages are printed. Tuning, not a test.
 *   node tools/tune.cjs 16 1:1 1:0 9:1        16 whole runs each of ladder step : care of the pilot
 *   node tools/tune.cjs worth 12 [keys...]    what each mutation and pair does by itself, 12 runs each
 *   node tools/tune.cjs reach                 how often each hunter's strike lands on a player who stands still, and on one who steps aside
 *   node tools/tune.cjs crowd 4              how much moves on the screen in every sea
 *   node tools/tune.cjs fear                 which hunters still hunt you as you grow
 *   node tools/tune.cjs graze 4              how grazing goes, beside hunting
 *   node tools/tune.cjs eyes 60              grazing by a pilot who sees only the screen
 *   node tools/tune.cjs stalk 40             hunting straight, dashing and by stalking
 *   node tools/tune.cjs without 18 [names]   whole runs with one thing taken away, to see what makes the game easy
 */
const esbuild = require('esbuild'), path = require('path'), { spawnSync } = require('child_process'), G = path.join(__dirname, '..'), a = process.argv.slice(2), n = ['worth', 'reach', 'crowd', 'fear', 'graze', 'eyes', 'stalk', 'without', 'builds', 'ways', 'seas169', 'race'].includes(a[0]) ? a.shift() : 'tune', O = path.join(G, 'dist-test', n + '.cjs');
esbuild.buildSync({ entryPoints: [path.join(G, 'tests', n + '.ts')], bundle: true, platform: 'node', format: 'cjs', outfile: O, logLevel: 'error' });
process.exit(spawnSync(process.execPath, [O, ...a], { stdio: 'inherit', cwd: G }).status);
