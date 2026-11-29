/* Unit test for electron/updater.js with Electron's net.fetch stubbed. */
const Module = require('module'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
let body = Buffer.alloc(0), status = 200;
const orig = Module._load;
Module._load = function (req, ...a) { if (req === 'electron') return { net: { fetch: async () => ({ ok: status === 200, status, headers: { get: () => String(body.length) }, body: new Response(body).body }) } }; return orig.call(this, req, ...a); };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'upd-')), target = path.join(dir, 'Deckhouse.AppImage');
process.env.APPIMAGE = target;
const u = require('../electron/updater.js');
const U = 'https://github.com/Sunset-Soda/Deckhouse/releases/download/v9/Deckhouse-9.AppImage';
const elf = Buffer.concat([Buffer.from([0x7f, 0x45, 0x4c, 0x46]), crypto.randomBytes(300000)]);
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
let pass = 0, fail = 0; const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); c ? pass++ : fail++; };
(async () => {
  fs.writeFileSync(target, 'old', { mode: 0o755 });
  const expect = async (info, re, m) => { try { await u.install(info); ok(false, m + ' (no error)'); } catch (e) { ok(re.test(e.message), m + ': ' + e.message); } ok(fs.readFileSync(target, 'utf8') === 'old' && !fs.existsSync(target + '.new'), '  old file untouched, no leftovers'); };
  body = elf;
  await expect({ url: 'https://evil.example/x.AppImage', size: elf.length }, /no AppImage/, 'foreign url refused');
  await expect({ url: U, size: elf.length + 5 }, /cut short/, 'wrong size refused');
  await expect({ url: U, size: elf.length, sha256: 'ab'.repeat(32) }, /checksum/, 'bad checksum refused');
  body = Buffer.from('#!/bin/sh\necho hi'); await expect({ url: U, size: body.length }, /not a program/, 'non-ELF refused');
  body = elf; let last = 0;
  await u.install({ url: U, size: elf.length, sha256: sha(elf) }, (p) => { last = p; });
  ok(fs.readFileSync(target).equals(elf) && (fs.statSync(target).mode & 0o111) && last === 1 && !fs.existsSync(target + '.new'), 'good download installed, executable, progress reached 100%');
  console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
