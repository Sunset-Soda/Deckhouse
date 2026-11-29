'use strict';
/* Exposes the optional window.solitaireHost hook the page looks for (see README). Runs before the page's scripts. */
const { contextBridge, ipcRenderer } = require('electron');
const fs = require('fs'), path = require('path');
function appImageWritable() {
  const p = process.env.APPIMAGE || '';
  try { fs.accessSync(p, fs.constants.W_OK); fs.accessSync(path.dirname(p), fs.constants.W_OK); return true; } catch (e) { return false; }
}
contextBridge.exposeInMainWorld('solitaireHost', {
  info: { shell: 'electron', electron: process.versions.electron, chrome: process.versions.chrome, platform: process.platform, arch: process.arch, appImage: !!process.env.APPIMAGE, canInstall: !!appImageWritable() },
  log: (line) => ipcRenderer.send('host:log', String(line)),
  saveLog: (name, text) => ipcRenderer.invoke('host:saveLog', String(name), String(text)),
  logFolder: () => ipcRenderer.invoke('host:logDir'),
  installUpdate: (info) => ipcRenderer.invoke('host:install', JSON.parse(JSON.stringify(info || {}))),
  onUpdateProgress: (cb) => { ipcRenderer.on('host:updateProgress', (_e, p) => cb(p)); },
  restart: () => ipcRenderer.send('host:restart'),
  openLogFolder: () => ipcRenderer.send('host:openLogDir')
});
