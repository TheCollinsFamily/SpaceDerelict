/**
 * The playtest zips: Broodfall as a folder that a tester unpacks and starts, with no Node and no install.
 * Each zip is Electron's own program for one system, this game's desktop app (desktop/*.cjs) and the
 * built game (the `game` folder that desktop/main.cjs serves when it is there).
 *   node tools/pack-playtest.mjs                 Windows, macOS Apple silicon, macOS Intel
 *   node tools/pack-playtest.mjs win             one or more of: win  mac-arm  mac-intel  linux
 *   node tools/pack-playtest.mjs --no-build win  use dist-playtest/ as it is
 * The zips go to dist-release/ (not in git). Electron comes from its official release, in the version of
 * node_modules/electron, checked against that package's checksums, and is kept in Electron's own cache.
 * Needs `zip` and `unzip` on the PATH (Linux, macOS, WSL). About 4 minutes for the three zips.
 *
 * No zip has a signature. Windows shows its SmartScreen warning one time. macOS refuses a downloaded
 * app until the tester clears the download mark (HOW TO PLAY.txt in each zip has the steps). The macOS
 * app keeps Electron's program name: a new name there changes Info.plist, and that needs a signature.
 */
import { spawnSync } from 'child_process';
import { createRequire } from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const GAME = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { downloadArtifact } = require('@electron/get');
const { version: electronVersion } = require('electron/package.json');
const { version: gameVersion } = require('../package.json');

const TARGETS = {
  win: { platform: 'win32', arch: 'x64', label: 'windows' },
  'mac-arm': { platform: 'darwin', arch: 'arm64', label: 'mac-apple-silicon' },
  'mac-intel': { platform: 'darwin', arch: 'x64', label: 'mac-intel' },
  linux: { platform: 'linux', arch: 'x64', label: 'linux' },
};
const DIST = 'dist-playtest';
const OUT = path.join(GAME, 'dist-release');
// Outside the game folder: a file sync of the game folder must not send each staged copy.
const STAGE = path.join(os.homedir(), '.cache', 'broodfall-pack');
// Stored, not squeezed: these are compressed already, and they are most of the game.
const STORED = '.mp4:.webm:.png:.jpg:.jpeg:.webp:.mp3:.ogg:.opus:.m4a:.glb:.woff2:.pak:.dat';

const args = process.argv.slice(2);
const noBuild = args.includes('--no-build');
const wanted = args.filter((a) => !a.startsWith('--'));
const names = wanted.length ? wanted : ['win', 'mac-arm', 'mac-intel'];
for (const n of names) if (!TARGETS[n]) { console.error(`Unknown system "${n}". Use: ${Object.keys(TARGETS).join(', ')}`); process.exit(1); }

function run(cmd, cmdArgs, opts = {}) {
  const r = spawnSync(cmd, cmdArgs, { stdio: 'inherit', ...opts });
  if (r.error) throw new Error(`${cmd} did not start: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`${cmd} ${cmdArgs.join(' ')} failed with code ${r.status}`);
}

/** A copy that uses no disk where the file system can link, and a real copy where it cannot. */
function linkTree(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) linkTree(a, b);
    else { try { fs.linkSync(a, b); } catch { fs.copyFileSync(a, b); } }
  }
}

const HOW_WINDOWS = `BROODFALL - playtest build {BUILD}

HOW TO START (Windows 10 or 11, 64-bit)
1. Unpack the full zip to a folder. Do not start the game from inside the zip.
2. Double-click Broodfall.exe.
3. Windows can show "Windows protected your PC". Click "More info", then "Run anyway".
   This build has no publisher signature. Windows shows the warning one time.

KEYS
- F11 or Alt+Enter: full screen on or off.
- Esc: cancel, go back, and open Settings. Settings can change each key.
- Alt+F4: quit.

The game keeps its saves in %APPDATA%\\Broodfall. To start as a new player, delete that folder.
The ship's AI needs an internet connection. All other parts of the game work without one.
`;

const HOW_MAC = `BROODFALL - playtest build {BUILD}

HOW TO START (macOS 12 or later, {CHIP})
This build has no Apple signature, so macOS refuses it until you do step 2 one time.
1. Unpack the zip. Move the "Broodfall" folder to a place of your choice.
2. Open the Terminal app. Type the command below with a space at its end, drag Broodfall.app
   into the Terminal window, then press Return:
       xattr -cr
3. Double-click Broodfall.app.
4. If macOS says that the app is damaged, do step 2 again with this command, then do step 3:
       codesign --force --deep --sign -

To see which chip your Mac has: Apple menu, About This Mac. "Apple M1" or later is Apple silicon.

KEYS
- Esc: cancel, go back, and open Settings. Settings can change each key.
- F11: full screen on or off.
- Cmd+Q: quit.

The game keeps its saves in ~/Library/Application Support/Broodfall. To start as a new player,
delete that folder.
The ship's AI needs an internet connection. All other parts of the game work without one.
`;

const HOW_LINUX = `BROODFALL - playtest build {BUILD}

HOW TO START (Linux, 64-bit)
1. Unpack the zip.
2. Run the file "broodfall" in the unpacked folder.
3. If it does not start and a message names the "sandbox", start it from a terminal in that folder:
   ./broodfall --no-sandbox

KEYS
- F11 or Alt+Enter: full screen on or off.
- Esc: cancel, go back, and open Settings. Settings can change each key.
- Alt+F4: quit.

The game keeps its saves in ~/.config/Broodfall. To start as a new player, delete that folder.
The ship's AI needs an internet connection. All other parts of the game work without one.
`;

const t0 = Date.now();
const secs = () => `${((Date.now() - t0) / 1000).toFixed(0)} s`;

if (!noBuild) {
  console.log(`Building the game into ${DIST}/ ...`);
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  run(npm, ['run', 'build'], { cwd: GAME, env: { ...process.env, BROODFALL_DIST: DIST } });
}
const built = path.join(GAME, DIST);
if (!fs.existsSync(path.join(built, 'index.html'))) throw new Error(`${DIST}/index.html is missing: build the game first`);

const git = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: GAME, encoding: 'utf8' });
const build = `${new Date().toISOString().slice(0, 10)}-${(git.stdout || '').trim() || 'nogit'}`;
fs.mkdirSync(OUT, { recursive: true });

for (const name of names) {
  const t = TARGETS[name];
  console.log(`\n[${name}] Electron ${electronVersion} ${t.platform}-${t.arch} (${secs()})`);
  const electronZip = await downloadArtifact({
    version: electronVersion, artifactName: 'electron', platform: t.platform, arch: t.arch,
    checksums: require('electron/checksums.json'),
  });

  const stage = path.join(STAGE, name);
  fs.rmSync(stage, { recursive: true, force: true });
  const top = path.join(stage, 'Broodfall');
  fs.mkdirSync(top, { recursive: true });
  run('unzip', ['-q', electronZip, '-d', top]);

  let resources, how;
  if (t.platform === 'darwin') {
    fs.renameSync(path.join(top, 'Electron.app'), path.join(top, 'Broodfall.app'));
    resources = path.join(top, 'Broodfall.app', 'Contents', 'Resources');
    how = HOW_MAC.replace('{CHIP}', t.arch === 'arm64' ? 'Apple silicon: M1 or later' : 'Intel processor');
    for (const f of ['LICENSE', 'LICENSES.chromium.html', 'version']) fs.rmSync(path.join(top, f), { force: true });
  } else {
    resources = path.join(top, 'resources');
    if (t.platform === 'win32') { fs.renameSync(path.join(top, 'electron.exe'), path.join(top, 'Broodfall.exe')); how = HOW_WINDOWS; }
    else { fs.renameSync(path.join(top, 'electron'), path.join(top, 'broodfall')); how = HOW_LINUX; }
  }
  fs.rmSync(path.join(resources, 'default_app.asar'), { force: true });

  // The desktop app: Electron runs resources/app/ when it is there.
  const appDir = path.join(resources, 'app');
  fs.mkdirSync(path.join(appDir, 'desktop'), { recursive: true });
  for (const f of fs.readdirSync(path.join(GAME, 'desktop'))) fs.copyFileSync(path.join(GAME, 'desktop', f), path.join(appDir, 'desktop', f));
  fs.copyFileSync(path.join(GAME, 'broodfall.ico'), path.join(appDir, 'broodfall.ico'));
  fs.writeFileSync(path.join(appDir, 'package.json'), JSON.stringify({ name: 'broodfall', productName: 'Broodfall', version: gameVersion, main: 'desktop/main.cjs' }, null, 2));

  linkTree(built, path.join(resources, 'game'));
  fs.writeFileSync(path.join(top, 'HOW TO PLAY.txt'), how.replace('{BUILD}', build).replace(/\n/g, '\r\n'));

  const zip = path.join(OUT, `Broodfall-playtest-${build}-${t.label}.zip`);
  fs.rmSync(zip, { force: true });
  console.log(`[${name}] zip ... (${secs()})`);
  // -y: a macOS app is full of symbolic links, and a link stored as a copy breaks its frameworks.
  run('zip', ['-r', '-y', '-q', '-n', STORED, zip, 'Broodfall'], { cwd: stage });
  fs.rmSync(stage, { recursive: true, force: true });
  console.log(`[${name}] ${path.relative(GAME, zip)}  ${(fs.statSync(zip).size / 2 ** 30).toFixed(2)} GB (${secs()})`);
}
console.log(`\nDone in ${secs()}.`);
