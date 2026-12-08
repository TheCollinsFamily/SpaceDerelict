/** What the page may ask of the desktop window: quit, and full screen (desktop/main.cjs). */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('broodfallDesktop', {
  quit: () => ipcRenderer.send('bf-quit'),
  toggleFullscreen: () => ipcRenderer.send('bf-fullscreen'),
});

// The mouse's back and forward buttons (3 and 4) are not the window's history: the game has no Back (desktop/main.cjs).
for (const type of ['mousedown', 'mouseup', 'auxclick']) {
  window.addEventListener(type, (e) => { if (e.button === 3 || e.button === 4) e.preventDefault(); }, true);
}
