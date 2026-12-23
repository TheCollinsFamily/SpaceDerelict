/**
 * Makes the game a real Windows program: release/Evolution Cambrian Explosion/Evolution Cambrian Explosion.exe, with the game's icon and
 * name (in Explorer, on the taskbar, in Task Manager), holding only the built game (no source, no tools, no tests), and puts shortcuts to it
 * on the Desktop and in the Start menu. The same folder is what goes to Steam.
 * Collins, Dec 23 2026, on the game folder with its .bat and on the taskbar's Electron atom: "doesnt look like proffesional start file to me".
 *   node tools/release.cjs              build, package, shortcuts
 *   node tools/release.cjs --no-links   build and package only
 * Saves stay where they always were (%APPDATA%\Arms Race), so the program and the .bat share them.
 */
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const G = path.join(__dirname, '..'), NAME = 'Evolution Cambrian Explosion', OUT = path.join(G, 'release', NAME), EXE = path.join(OUT, NAME + '.exe');
const pkg = JSON.parse(fs.readFileSync(path.join(G, 'package.json'), 'utf8')), E = path.join(G, 'node_modules', 'electron', 'dist');
const run = (cmd, args) => { const r = spawnSync(cmd, args, { cwd: G, stdio: 'inherit', windowsHide: true }); if (r.status !== 0) throw new Error(path.basename(cmd) + ' failed'); };

run(process.execPath, [path.join(G, 'tools', 'build.cjs')]);
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(E)) { if (f === 'electron.exe' || f === 'LICENSES.chromium.html') continue; fs.cpSync(path.join(E, f), path.join(OUT, f), { recursive: true }); }
fs.copyFileSync(path.join(E, 'electron.exe'), EXE);
fs.rmSync(path.join(OUT, 'resources', 'default_app.asar'), { force: true });
fs.renameSync(path.join(OUT, 'LICENSE'), path.join(OUT, 'LICENSE.electron.txt'));
const A = path.join(OUT, 'resources', 'app');
fs.mkdirSync(path.join(A, 'desktop'), { recursive: true }); fs.mkdirSync(path.join(A, 'public', 'art'), { recursive: true });
for (const f of ['main.cjs', 'preload.cjs', 'splash.html', 'icon.ico']) fs.copyFileSync(path.join(G, 'desktop', f), path.join(A, 'desktop', f));
fs.copyFileSync(path.join(G, 'public', 'art', 'u_logo.webp'), path.join(A, 'public', 'art', 'u_logo.webp')); // the splash's logo
fs.cpSync(path.join(G, 'dist'), path.join(A, 'dist'), { recursive: true });
fs.writeFileSync(path.join(A, 'package.json'), JSON.stringify({ name: 'evolution-cambrian-explosion', productName: NAME, version: pkg.version, main: 'desktop/main.cjs' }, null, 2));
// No src/ in the program, so desktop/main.cjs never tries to rebuild it.

const ver = pkg.version.split('.').concat(['0']).slice(0, 4).join('.');
run(path.join(G, 'node_modules', 'rcedit', 'bin', 'rcedit-x64.exe'), [EXE, '--set-icon', path.join(G, 'desktop', 'icon.ico'),
  '--set-version-string', 'ProductName', 'Evolution: Cambrian Explosion', '--set-version-string', 'FileDescription', 'Evolution: Cambrian Explosion',
  '--set-version-string', 'CompanyName', 'The Pragmatist Foundation', '--set-version-string', 'LegalCopyright', 'The Pragmatist Foundation',
  '--set-version-string', 'OriginalFilename', NAME + '.exe', '--set-version-string', 'InternalName', NAME,
  '--set-file-version', ver, '--set-product-version', ver]);

if (!process.argv.includes('--no-links') && process.platform === 'win32') {
  // Shortcuts by Windows Script Host (wscript shows no window, so nothing takes the focus from a game being played).
  const desk = path.join(process.env.USERPROFILE, 'Desktop'), start = path.join(process.env.APPDATA, 'Microsoft', 'Windows', 'Start Menu', 'Programs');
  const js = path.join(require('os').tmpdir(), 'ece-links.js'), q = (s) => JSON.stringify(s);
  fs.writeFileSync(js, [desk, start, G].map((d) => `var l = WScript.CreateObject('WScript.Shell').CreateShortcut(${q(path.join(d, NAME + '.lnk'))}); l.TargetPath = ${q(EXE)}; l.WorkingDirectory = ${q(OUT)}; l.IconLocation = ${q(EXE + ',0')}; l.Description = 'Evolution: Cambrian Explosion'; l.Save();`).join('\n'));
  run('wscript.exe', ['//B', '//Nologo', js]); fs.rmSync(js, { force: true });
  console.log('shortcuts: Desktop, Start menu, and the game folder');
}
let size = 0; const walk = (p) => { const s = fs.statSync(p); if (s.isDirectory()) fs.readdirSync(p).forEach((e) => walk(path.join(p, e))); else size += s.size; }; walk(OUT);
console.log('made ' + EXE + ' (' + (size / 1e6).toFixed(0) + ' MB in all)');
