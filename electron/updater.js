'use strict';
/* In-place AppImage updates, modelled on Marquee's: download the release's AppImage next to the running one, and only swap it in
 * when the whole file checks out (right size, matches GitHub's checksum when given, and is really a program). */
const fs = require('fs');
const crypto = require('crypto');
const { net } = require('electron');

const REPO = 'Sunset-Soda/Deckhouse';
const ALLOWED = 'https://github.com/' + REPO + '/releases/download/';
const UA = 'Deckhouse-updater';

/* the AppImage being run, when it can be replaced where it sits; otherwise '' */
function appImagePath() {
  const p = process.env.APPIMAGE || '';
  try { fs.accessSync(p, fs.constants.W_OK); fs.accessSync(require('path').dirname(p), fs.constants.W_OK); return p; } catch (e) { return ''; }
}

async function install(info, progress) {
  const target = appImagePath();
  if (!target) throw new Error('this copy is not an AppImage that can replace itself');
  const url = String((info && info.url) || '');
  if (!url.startsWith(ALLOWED)) throw new Error('the release has no AppImage to download');
  const part = target + '.new', want = Number(info.size) || 0, sha = crypto.createHash('sha256');
  let got = 0;
  try {
    const res = await net.fetch(url, { headers: { 'User-Agent': UA } });
    if (!res.ok || !res.body) throw new Error('GitHub answered ' + res.status);
    const total = Number(res.headers.get('content-length')) || want;
    const out = fs.createWriteStream(part);
    const done = new Promise((ok, bad) => { out.on('finish', ok); out.on('error', bad); });
    const reader = res.body.getReader();
    for (;;) {
      const { done: end, value } = await reader.read();
      if (end) break;
      sha.update(value); got += value.length;
      if (!out.write(value)) await new Promise((r) => out.once('drain', r));
      if (progress && total) progress(Math.min(1, got / total));
    }
    out.end(); await done;
    if (want && got !== want) throw new Error('the download was cut short (' + got + ' of ' + want + ' bytes)');
    if (info.sha256 && sha.digest('hex') !== info.sha256) throw new Error('the download does not match its checksum');
    const fd = fs.openSync(part, 'r'), head = Buffer.alloc(4);
    fs.readSync(fd, head, 0, 4, 0); fs.closeSync(fd);
    if (head.toString('latin1') !== '\x7fELF') throw new Error('the download is not a program');
    const mode = fs.statSync(target).mode;
    fs.chmodSync(part, (mode | 0o100) & 0o7777);
    fs.renameSync(part, target);
  } finally {
    try { fs.unlinkSync(part); } catch (e) { /* already moved or never created */ }
  }
}

module.exports = { install, appImagePath };
