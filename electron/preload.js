'use strict';
/* Exposes the optional window.solitaireHost hook the page looks for (see README). Runs before the page's scripts. */
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('solitaireHost', {
  info: { shell: 'electron', electron: process.versions.electron, chrome: process.versions.chrome, platform: process.platform, arch: process.arch, appImage: !!process.env.APPIMAGE },
  log: (line) => ipcRenderer.send('host:log', String(line)),
  saveLog: (name, text) => ipcRenderer.invoke('host:saveLog', String(name), String(text)),
  logFolder: () => ipcRenderer.invoke('host:logDir'),
  openLogFolder: () => ipcRenderer.send('host:openLogDir')
});
