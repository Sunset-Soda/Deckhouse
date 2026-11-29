'use strict';
const { app, BrowserWindow, Menu, shell, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const updater = require('./updater');

/* AppImages run without the setuid chrome-sandbox helper, so Chromium's sandbox must be off on Linux. */
if (process.platform === 'linux') app.commandLine.appendSwitch('no-sandbox');

const logDir = () => path.join(app.getPath('userData'), 'logs');
let liveLog = null;

function openLiveLog() {
  try {
    fs.mkdirSync(logDir(), { recursive: true });
    const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
    liveLog = path.join(logDir(), 'session-' + stamp + '.log');
    /* keep the newest 20 files */
    const old = fs.readdirSync(logDir()).filter((f) => /^session-.*\.log$/.test(f)).sort();
    old.slice(0, Math.max(0, old.length - 19)).forEach((f) => { try { fs.unlinkSync(path.join(logDir(), f)); } catch (e) {} });
  } catch (e) { liveLog = null; }
}

ipcMain.on('host:log', (_e, line) => {
  if (!liveLog || typeof line !== 'string') return;
  fs.appendFile(liveLog, line.slice(0, 4000) + '\n', () => {});
});
ipcMain.handle('host:saveLog', async (e, name, text) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const safe = String(name || 'deckhouse-log.txt').replace(/[^\w.\-]/g, '_');
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('downloads'), safe), filters: [{ name: 'Text', extensions: ['txt'] }] });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, String(text), 'utf8');
  return r.filePath;
});
ipcMain.handle('host:install', async (e, info) => {
  const log = (m) => { if (liveLog) fs.appendFile(liveLog, 'updater: ' + m + '\n', () => {}); };
  try {
    await updater.install(info, (p) => { if (!e.sender.isDestroyed()) e.sender.send('host:updateProgress', p); });
    log('installed ' + (info && info.tag));
    return true;
  } catch (err) { log('install failed: ' + err.message); throw new Error(err.message); }
});
ipcMain.on('host:restart', () => {
  const target = updater.appImagePath();
  if (!target) return;
  app.relaunch({ execPath: target });
  app.exit(0);
});
ipcMain.handle('host:logDir', () => logDir());
ipcMain.on('host:openLogDir', () => { shell.openPath(logDir()); });

function createWindow() {
  const win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 380, minHeight: 560, backgroundColor: '#1b1b22', title: 'Deckhouse', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: false, spellcheck: false }
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, '..', 'index.html'));
  /* the page only ever links out (release pages, downloads): send those to the real browser */
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (ev, url) => { if (!url.startsWith('file://')) { ev.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); } });
  win.webContents.on('render-process-gone', (_e, d) => { if (liveLog) fs.appendFileSync(liveLog, 'RENDERER GONE ' + JSON.stringify(d) + '\n'); });
}

const lock = app.requestSingleInstanceLock();
if (!lock) app.quit();
else {
  app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
  app.whenReady().then(() => { openLiveLog(); createWindow(); });
  app.on('window-all-closed', () => app.quit());
}
