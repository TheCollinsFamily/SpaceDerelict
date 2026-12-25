/**
 * Builds dist/ (one classic script, so dist/index.html opens by double-click too, with no server).
 *   node tools/build.cjs            build
 *   node tools/build.cjs --serve    build, then serve dist/ and open the browser version
 *   node tools/build.cjs --test     bundle tests/ and run them
 */
const esbuild = require('esbuild'), fs = require('fs'), path = require('path'), http = require('http');
const { spawn, spawnSync } = require('child_process');
const G = path.join(__dirname, '..'), D = path.join(G, 'dist');

function build() {
  fs.mkdirSync(D, { recursive: true });
  esbuild.buildSync({ entryPoints: [path.join(G, 'src/main.ts')], bundle: true, format: 'iife', target: 'chrome110', outfile: path.join(D, 'game.js'), loader: { '.json': 'json' }, logLevel: 'error' });
  fs.cpSync(path.join(G, 'public'), D, { recursive: true });
  /* Dec 25 2026: cpSync keeps public/index.html's own date, so dist/index.html looked hours old after a fresh build; it carries the build's time now */ const now = new Date(); fs.utimesSync(path.join(D, 'index.html'), now, now);
}
if (process.argv.includes('--test')) {
  const T = path.join(G, 'tests'), O = path.join(G, 'dist-test');
  /* Round 64: the whole-game bot simulations (balance: every start reaches the shore, a counted run fits an evening, care pays, the
   * ladder bites) are 90% of the suite's time: 33 minutes on this laptop, every file printing nothing until the slowest is done, so it looked
   * stalled. Measured per file in round 63's run; anything over about 7 minutes of test time is here. npm test runs the rest (rules, cells,
   * pictures, words, voice) in a few minutes; npm run test:slow runs these, after any change to the sea's rules, numbers or bots;
   * npm run test:all runs both. */
  const SLOW = ['unlocked1', 'unlocked2', 'unlocked3', 'unlocked4', 'unlocked5', 'unlocked6', 'shore1', 'shore2', 'shore3', 'runs', 'meet', 'evolve', 'care', 'danger', 'cell', 'giants', 'cell59', 'ice'].map((n) => n + '.test.ts');
  const which = process.argv.includes('--all') ? 'all' : process.argv.includes('--slow') ? 'slow' : 'fast';
  const files = fs.readdirSync(T).filter((f) => f.endsWith('.test.ts') && (which === 'all' || (which === 'slow') === SLOW.includes(f)));
  for (const f of SLOW) if (!fs.existsSync(path.join(T, f))) { console.error('tools/build.cjs SLOW names a test that is gone: ' + f); process.exit(1); }
  console.log(`${which === 'all' ? 'every' : which} test file: ${files.length}`);
  esbuild.buildSync({ entryPoints: files.map((f) => path.join(T, f)), bundle: true, platform: 'node', format: 'cjs', outdir: O, outExtension: { '.js': '.cjs' }, logLevel: 'error' });
  const r = spawnSync(process.execPath, ['--test', ...files.map((f) => path.join(O, f.replace('.ts', '.cjs')))], { stdio: 'inherit' });
  process.exit(r.status);
}
build();
console.log('built ' + path.join(D, 'index.html'));
if (process.argv.includes('--serve')) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.webm': 'video/webm' };
  http.createServer((q, s) => {
    const f = path.join(D, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(D) || !fs.existsSync(f)) { s.writeHead(404); s.end(); return; }
    s.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(f).pipe(s);
  }).listen(5201, '127.0.0.1', () => {
    console.log('http://127.0.0.1:5201/');
    if (!process.argv.includes('--quiet')) spawn('cmd', ['/c', 'start', '', 'http://127.0.0.1:5201/'], { windowsHide: true });
  });
}
