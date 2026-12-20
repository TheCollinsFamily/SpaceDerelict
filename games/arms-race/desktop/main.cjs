/** Evolution: Cambrian Explosion as a desktop game: one full-screen window, no console, no browser. F11 or Alt+Enter: window or full screen. */
const { app, BrowserWindow, Menu, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const G = path.join(__dirname, '..');
const DIST = path.join(G, 'dist', 'index.html');
app.setName('Evolution Cambrian Explosion');
app.setPath('userData', path.join(app.getPath('appData'), 'Arms Race')); // the game's first name: where everybody's saves are
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
const HIDDEN = !!process.env.ARMS_RACE_HIDDEN; // tools/play.cjs: the same game, muted, in a window off the edge of the screen that never takes focus (a window never shown at all is slowed to 1 frame a second)
if (HIDDEN) app.commandLine.appendSwitch('mute-audio');
if (process.env.ARMS_RACE_USER_DATA) app.setPath('userData', process.env.ARMS_RACE_USER_DATA);
Menu.setApplicationMenu(null);
if (!app.requestSingleInstanceLock()) app.quit();

/** Rebuild when a source file is newer than the last build. */
function fresh() {
  const built = fs.existsSync(path.join(G, 'dist/game.js')) ? fs.statSync(path.join(G, 'dist/game.js')).mtimeMs : 0;
  let newest = 0;
  const walk = (p) => { const s = fs.statSync(p); if (s.isDirectory()) fs.readdirSync(p).forEach((e) => walk(path.join(p, e))); else newest = Math.max(newest, s.mtimeMs); };
  if (!fs.existsSync(path.join(G, 'src'))) return;
  walk(path.join(G, 'src')); walk(path.join(G, 'public', 'index.html')); walk(path.join(G, 'public', 'style.css'));
  if (newest > built) spawnSync(process.execPath, [path.join(G, 'tools/build.cjs')], { cwd: G, windowsHide: true, env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' } });
}
app.whenReady().then(() => {
  const win = new BrowserWindow({ fullscreen: !HIDDEN, width: 1600, height: 900, backgroundColor: '#02090d', show: !HIDDEN, ...(HIDDEN ? { x: -12000, y: -12000, focusable: false, skipTaskbar: true } : {}), webPreferences: { backgroundThrottling: false, preload: path.join(__dirname, 'preload.cjs') } });
  if (HIDDEN) win.showInactive();
  fresh();
  win.loadFile(DIST, HIDDEN ? { query: { mute: '1' } } : {});
  win.webContents.on('before-input-event', (e, i) => {
    if (i.type === 'keyDown' && (i.key === 'F11' || (i.alt && i.key === 'Enter'))) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
  ipcMain.on('quit', () => app.quit());
});
app.on('window-all-closed', () => app.quit());
