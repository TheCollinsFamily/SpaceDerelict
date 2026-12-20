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
}
if (process.argv.includes('--test')) {
  const T = path.join(G, 'tests'), O = path.join(G, 'dist-test');
  const files = fs.readdirSync(T).filter((f) => f.endsWith('.test.ts'));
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
