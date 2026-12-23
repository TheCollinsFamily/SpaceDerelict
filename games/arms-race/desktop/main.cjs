/** Evolution: Cambrian Explosion as a desktop game: one full-screen window, no console, no browser. F11 or Alt+Enter: window or full screen. */
const { app, BrowserWindow, Menu, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const G = path.join(__dirname, '..');
const DIST = path.join(G, 'dist', 'index.html');
const SPLASH = path.join(__dirname, 'splash.html');
app.setName('Evolution Cambrian Explosion');
if (process.platform === 'win32') app.setAppUserModelId('org.pragmatist.evolution-cambrian-explosion'); // the taskbar groups and labels it as the game, not as Electron
app.setPath('userData', path.join(app.getPath('appData'), 'Arms Race')); // the game's first name: where everybody's saves are
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
const HIDDEN = !!process.env.ARMS_RACE_HIDDEN; // tools/play.cjs: the same game, muted, in a window off the edge of the screen that never takes focus (a window never shown at all is slowed to 1 frame a second)
if (HIDDEN) app.commandLine.appendSwitch('mute-audio');
if (process.env.ARMS_RACE_USER_DATA) app.setPath('userData', process.env.ARMS_RACE_USER_DATA);
Menu.setApplicationMenu(null);
if (!app.requestSingleInstanceLock()) app.quit();

/** True when a source file is newer than the last build (or there is no build). */
function stale() {
  const built = fs.existsSync(path.join(G, 'dist/game.js')) && fs.existsSync(DIST) ? fs.statSync(path.join(G, 'dist/game.js')).mtimeMs : 0;
  if (!fs.existsSync(path.join(G, 'src'))) return false;
  let newest = 0;
  const walk = (p) => { const s = fs.statSync(p); if (s.isDirectory()) fs.readdirSync(p).forEach((e) => walk(path.join(p, e))); else newest = Math.max(newest, s.mtimeMs); };
  walk(path.join(G, 'src')); walk(path.join(G, 'public', 'index.html')); walk(path.join(G, 'public', 'style.css'));
  return newest > built;
}
/** Round 57 (Collins: "when I start the game it loads to a black screen"): the rebuild ran with spawnSync, which froze the window
 * black until it was done. Now it runs beside the splash; a failed build is written to build.log in the save folder and the last good
 * build is opened all the same. */
function rebuild() {
  return new Promise((done) => {
    let out = '';
    const p = spawn(process.execPath, [path.join(G, 'tools/build.cjs')], { cwd: G, windowsHide: true, env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' } });
    p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
    p.on('error', (e) => { out += String(e); done(false); });
    p.on('close', (code) => {
      if (code !== 0) try { fs.writeFileSync(path.join(app.getPath('userData'), 'build.log'), new Date().toISOString() + ' build failed (' + code + ')\n' + out); } catch { /* the game opens anyway */ }
      done(code === 0);
    });
  });
}
app.whenReady().then(async () => {
  const win = new BrowserWindow({ title: 'Evolution: Cambrian Explosion', icon: path.join(__dirname, 'icon.ico'), fullscreen: !HIDDEN, width: 1600, height: 900, backgroundColor: '#02090d', show: false, ...(HIDDEN ? { x: -12000, y: -12000, focusable: false, skipTaskbar: true } : {}), webPreferences: { backgroundThrottling: false, preload: path.join(__dirname, 'preload.cjs') } });
  // Shown when its first page (the splash or the game's own loading screen) has painted, or after 0.6 s in the sea's dark colour at worst.
  if (HIDDEN) win.showInactive(); else { const up = () => { if (!win.isDestroyed() && !win.isVisible()) win.show(); }; win.once('ready-to-show', up); setTimeout(up, 600); }
  win.webContents.on('before-input-event', (e, i) => {
    if (i.type === 'keyDown' && (i.key === 'F11' || (i.alt && i.key === 'Enter'))) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
  ipcMain.on('quit', () => app.quit());
  const query = HIDDEN ? { mute: '1' } : {};
  if (!stale()) { win.loadFile(DIST, { query }); return; } // up to date: the page's own loading screen is up from its first paint
  await win.loadFile(SPLASH).catch(() => {});
  const ok = await rebuild();
  if (!fs.existsSync(DIST)) { // no build at all, and this one failed: say so on the splash rather than leave the window dark
    win.webContents.executeJavaScript("var e=document.getElementById('err');e.hidden=false;e.textContent='The game could not be built. The reason is in build.log in the Arms Race save folder.';document.querySelector('.bar').hidden=true;").catch(() => {});
    return;
  }
  if (!ok) console.error('build failed: opening the last good build');
  win.loadFile(DIST, { query: { ...query, warm: '1' } });
});
app.on('window-all-closed', () => app.quit());
