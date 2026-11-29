  /* ---------- settings sheet: house rules, updates, logs, about ---------- */
  var draft = null, ruleInputs = {}, roRules = false, curTab = 'rules';
  var REPO_DEF = '{{REPO}}';
  var tabEls = [].slice.call(document.querySelectorAll('#setTabs [role=tab]'));

  function ruleLine() {
    var p = $('ruleLine');
    $('winRules').hidden = !game.ruleDefs;
    p.hidden = !(game.ruleDefs && game.rulesLine);
    if (!p.hidden) p.textContent = game.rulesLine(game.rules);
  }
  function syncRules() {
    game.ruleDefs.forEach(function (d) {
      var r = ruleInputs[d.key], off = d.needs && !draft[d.needs];
      if (off) draft[d.key] = false;
      r.cb.checked = !!draft[d.key]; r.cb.disabled = !!off; r.row.classList.toggle('off', !!off);
      if (r.sel) { r.sel.disabled = !draft[d.key]; r.sel.value = String(draft[d.sub.key]); }
    });
  }
  function buildRules() {
    var box = $('ruleList'), grp = null, pre = $('rulePresets');
    box.textContent = ''; pre.textContent = ''; ruleInputs = {};
    $('rulesStart').textContent = roRules ? 'Got it' : 'Start game'; $('rulesCancel').hidden = roRules;
    $('rulesIntro').textContent = roRules ? 'These rules are locked for this game once the first move is made. You can change them at the end of the game, or before your first move in a new one. ' + (game.rulesNote || '') : 'Switch any rule on or off, then start the deal. Once the first move is made they lock until the game ends. ' + (game.rulesNote || '');
    $('rulesTitle').textContent = roRules ? 'Rules in play' : game.title + ' house rules';
    if (roRules) {
      game.ruleDefs.forEach(function (d) {
        if (!game.rules[d.key]) return;
        var row = document.createElement('div'); row.className = 'rule static';
        var tx = document.createElement('span'); tx.className = 'rtx';
        tx.innerHTML = '<b>' + esc(d.name) + (d.sub ? ' (' + game.rules[d.sub.key] + ')' : '') + '</b><small>' + esc(d.desc) + '</small>';
        row.appendChild(tx); box.appendChild(row);
      });
      return;
    }
    game.rulePresets.forEach(function (p) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn ghost small'; b.textContent = p.label;
      b.addEventListener('click', function () { draft = Object.assign({}, game.ruleDefaults, p.rules); syncRules(); });
      pre.appendChild(b);
    });
    game.ruleDefs.forEach(function (d, i) {
      if (d.g !== grp) { grp = d.g; var h = document.createElement('h3'); h.className = 'eyebrow'; h.textContent = grp + ' rules'; box.appendChild(h); }
      var row = document.createElement('label'); row.className = 'rule';
      var cb = document.createElement('input'); cb.type = 'checkbox';
      cb.addEventListener('change', function () { draft[d.key] = cb.checked; syncRules(); });
      var tx = document.createElement('span'); tx.className = 'rtx';
      tx.innerHTML = '<b>' + (i + 1) + ' · ' + esc(d.name) + '</b><small>' + esc(d.desc) + '</small>';
      var sel = null;
      if (d.sub) {
        sel = document.createElement('select'); sel.setAttribute('aria-label', d.sub.label);
        d.sub.values.forEach(function (v) { var o = document.createElement('option'); o.value = String(v); o.textContent = d.sub.label + ': ' + v; sel.appendChild(o); });
        sel.addEventListener('change', function () { draft[d.sub.key] = +sel.value; });
        sel.addEventListener('click', function (e) { e.stopPropagation(); });
        tx.appendChild(sel);
      }
      row.appendChild(cb); row.appendChild(tx); box.appendChild(row);
      ruleInputs[d.key] = { cb: cb, row: row, sel: sel };
    });
    syncRules();
  }

  /* tabs */
  function showTab(name, focus) {
    if (name === 'rules' && !game.ruleDefs) name = 'updates';
    curTab = name;
    tabEls.forEach(function (t) {
      var on = t.getAttribute('data-tab') === name;
      t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1;
      $('pane-' + t.getAttribute('data-tab')).hidden = !on;
      if (on && focus) t.focus();
    });
    if (name === 'updates') { renderUpdates(); if (load('sol-upd-auto') !== '0' && inst.state !== 'downloading' && (!upd || Date.now() - (upd.t || 0) > 5 * 60 * 1000)) checkUpdates(false); }
    if (name === 'logs') renderLogs();
    if (name === 'about') renderAbout();
    CLOG.info('settings tab', name);
  }
  tabEls.forEach(function (t, i) {
    t.addEventListener('click', function () { showTab(t.getAttribute('data-tab')); });
    t.addEventListener('keydown', function (e) {
      var vis = tabEls.filter(function (x) { return !x.hidden; }), k = e.key, j = vis.indexOf(t);
      if (k === 'ArrowRight') j = (j + 1) % vis.length; else if (k === 'ArrowLeft') j = (j + vis.length - 1) % vis.length;
      else if (k === 'Home') j = 0; else if (k === 'End') j = vis.length - 1; else return;
      e.preventDefault(); showTab(vis[j].getAttribute('data-tab'), true);
    });
  });

  function openSettings(tab) {
    clearTimeout(aiTimer);
    $('tab-rules').hidden = !game.ruleDefs;
    if (game.ruleDefs) {
      roRules = !!(game.canEditRules && st && !game.canEditRules(st));
      draft = Object.assign({}, game.ruleDefaults, game.rules); buildRules();
      $('rulePresets').hidden = roRules;
    }
    $('setOv').hidden = false;
    showTab(tab || (game.ruleDefs ? 'rules' : 'updates'));
    $('setTitle').focus(); $('setOv').querySelector('.sheet').scrollTop = 0;
  }
  function closeSettings() {
    if (!$('setOv').hidden && game.ruleDefs) store('sol-rules-seen-' + gameId, '1');
    $('setOv').hidden = true; $('btnSettings').focus();
    if (st) afterChange();
  }
  $('btnSettings').addEventListener('click', function () { openSettings(); });
  $('winRules').addEventListener('click', function () { $('winOv').hidden = true; clearCascade(); openSettings('rules'); });
  $('setClose').addEventListener('click', closeSettings);
  $('rulesCancel').addEventListener('click', closeSettings);
  $('setOv').addEventListener('pointerdown', function (e) { if (e.target === $('setOv')) closeSettings(); });
  $('rulesStart').addEventListener('click', function () {
    if (roRules) { closeSettings(); return; }
    game.rules = Object.assign({}, draft); store(game.rulesKey, JSON.stringify(game.rules));
    CLOG.info('rules saved', { game: gameId, rules: game.rules });
    $('setOv').hidden = true; store('sol-rules-seen-' + gameId, '1');
    ruleLine(); newGame();
  });

  /* ---------- updates ---------- */
  var host = window.solitaireHost, canInstall = !!(host && host.info && host.info.canInstall && typeof host.installUpdate === 'function');
  var inst = { state: 'idle', pct: 0, msg: '' };   /* install progress: idle, downloading, ready, error */
  var upd = null;   /* last result: {t, tag, name, body, url, dl, dlName, size, newer, err} */
  try { upd = JSON.parse(load('sol-upd-last') || 'null'); } catch (e) { upd = null; }
  function repo() { return (load('sol-upd-repo') || REPO_DEF).trim(); }
  function ver(s) { return String(s || '').replace(/^[^\d]*/, '').split(/[-+]/)[0].split('.').map(function (x) { return parseInt(x, 10) || 0; }); }
  function newerThan(a, b) { var x = ver(a), y = ver(b); for (var i = 0; i < Math.max(x.length, y.length); i++) { var d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; } return false; }
  function ago(t) {
    var s = Math.round((Date.now() - t) / 1000);
    if (s < 60) return 'just now'; if (s < 3600) return Math.round(s / 60) + ' min ago';
    if (s < 86400) return Math.round(s / 3600) + ' h ago'; return Math.round(s / 86400) + ' days ago';
  }
  function mb(n) { return n ? (n / 1048576).toFixed(n > 10485760 ? 0 : 1) + ' MB' : ''; }
  function dot() {
    var on = !!(upd && upd.newer && !upd.err);
    $('gearDot').hidden = !on; $('updDot').hidden = !on;
  }
  function renderUpdates() {
    $('updCur').textContent = 'v' + CLOG.version;
    $('updAuto').checked = load('sol-upd-auto') !== '0';
    $('updRepo').value = repo();
    var s = $('updStatus'), get = $('updGet'), ib = $('updInstall');
    get.hidden = true; ib.hidden = true; $('updRestart').hidden = true; $('updBar').hidden = true; $('updCheck').disabled = inst.state === 'downloading';
    $('updNotesBox').hidden = true; $('updNewBox').hidden = true;
    if (!upd) { s.textContent = 'Not checked yet.'; return; }
    if (upd.err) { s.textContent = upd.err + (upd.t ? ' (tried ' + ago(upd.t) + ')' : ''); return; }
    $('updNewBox').hidden = false; $('updNew').textContent = upd.tag;
    if (upd.newer) {
      s.textContent = 'A new version is ready: ' + upd.tag + (upd.name && upd.name !== upd.tag ? ' — ' + upd.name : '') + '. Checked ' + ago(upd.t) + '.';
      if (canInstall && upd.dl) {
        if (inst.state === 'downloading') {
          s.textContent = 'Downloading ' + upd.tag + '… ' + Math.round(inst.pct * 100) + '%';
          $('updBar').hidden = false; $('updBarFill').style.width = Math.round(inst.pct * 100) + '%'; $('updBar').setAttribute('aria-valuenow', Math.round(inst.pct * 100));
        } else if (inst.state === 'ready') {
          s.textContent = 'Deckhouse ' + upd.tag + ' is installed. Restart to start using it.'; $('updRestart').hidden = false;
        } else {
          if (inst.state === 'error') s.textContent = inst.msg;
          ib.hidden = false; ib.textContent = 'Install ' + upd.tag + (upd.size ? ' (' + mb(upd.size) + ')' : '');
          get.hidden = false; get.href = upd.url || upd.dl; get.textContent = 'Release page';
        }
      } else {
        get.hidden = false; get.href = upd.dl || upd.url;
        get.textContent = upd.dlName ? 'Download ' + upd.dlName + (upd.size ? ' (' + mb(upd.size) + ')' : '') : 'Open release page';
      }
    } else s.textContent = 'You are up to date. Checked ' + ago(upd.t) + '.';
    if (upd.body) { $('updNotesBox').hidden = false; $('updNotes').textContent = upd.body; }
  }
  function checkUpdates(silent) {
    var r = repo(), btn = $('updCheck');
    if (!/^[\w.-]+\/[\w.-]+$/.test(r)) {
      upd = { t: Date.now(), err: 'The update source "' + r + '" is not a valid owner/name.' };
      CLOG.warn('update check skipped', upd.err); if (!silent) renderUpdates(); return Promise.resolve();
    }
    if (!silent) { btn.disabled = true; $('updStatus').textContent = 'Checking…'; }
    CLOG.info('update check', { repo: r, current: CLOG.version });
    var ctl = window.AbortController ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, 9000);
    return fetch('https://api.github.com/repos/' + r + '/releases/latest', { cache: 'no-store', headers: { Accept: 'application/vnd.github+json' }, signal: ctl ? ctl.signal : undefined })
      .then(function (res) {
        if (res.status === 404) return { t: Date.now(), err: 'No release has been published for ' + r + ' yet.' };
        if (res.status === 403 || res.status === 429) return { t: Date.now(), err: 'GitHub is limiting requests right now. Try again in a little while.' };
        if (!res.ok) return { t: Date.now(), err: 'GitHub answered with an error (' + res.status + ').' };
        return res.json().then(function (j) {
          var a = (j.assets || []), pick = a.filter(function (x) { return /\.AppImage$/i.test(x.name); })[0] || null;
          return { t: Date.now(), tag: j.tag_name || j.name || '?', name: j.name || '', body: String(j.body || '').slice(0, 4000), url: j.html_url || '', dl: pick ? pick.browser_download_url : '', dlName: pick ? pick.name : '', size: pick ? pick.size : 0, sha: pick && /^sha256:/.test(pick.digest || '') ? pick.digest.slice(7) : '', newer: newerThan(j.tag_name || j.name, CLOG.version) };
        });
      })
      .catch(function (e) {
        return { t: Date.now(), err: (e && e.name === 'AbortError') ? 'GitHub took too long to answer.' : 'Could not reach GitHub. You may be offline, or this copy of the app is not allowed to connect.' };
      })
      .then(function (res) {
        clearTimeout(to); upd = res;
        if (!res.err) store('sol-upd-last', JSON.stringify(res));
        CLOG.info('update result', res.err ? { error: res.err } : { latest: res.tag, newer: res.newer, asset: res.dlName });
        dot(); btn.disabled = false;
        if (silent && res.newer && !res.err && load('sol-upd-told') !== res.tag) { store('sol-upd-told', res.tag); toast('Deckhouse ' + res.tag + ' is available. Settings \u203a Updates has it.'); }
        if (!silent || curTab === 'updates' && !$('setOv').hidden) renderUpdates();
        store('sol-upd-time', String(Date.now()));
      });
  }
  $('updCheck').addEventListener('click', function () { checkUpdates(false); });
  $('updAuto').addEventListener('change', function (e) { store('sol-upd-auto', e.target.checked ? '1' : '0'); CLOG.info('auto update check', e.target.checked); });
  $('updRepoSave').addEventListener('click', function () { var v = $('updRepo').value.trim(); store('sol-upd-repo', v); upd = null; try { localStorage.removeItem('sol-upd-last'); } catch (e) {} CLOG.info('update source', v); dot(); renderUpdates(); });
  $('updRepoReset').addEventListener('click', function () { try { localStorage.removeItem('sol-upd-repo'); localStorage.removeItem('sol-upd-last'); } catch (e) {} upd = null; dot(); renderUpdates(); });
  if (canInstall && typeof host.onUpdateProgress === 'function') host.onUpdateProgress(function (p) { inst.pct = p; if (curTab === 'updates' && !$('setOv').hidden) renderUpdates(); });
  $('updInstall').addEventListener('click', function () {
    if (!canInstall || !upd || !upd.dl || inst.state === 'downloading') return;
    inst = { state: 'downloading', pct: 0, msg: '' }; renderUpdates();
    CLOG.info('install update', { tag: upd.tag, size: upd.size });
    var tag = upd.tag;
    host.installUpdate({ tag: tag, url: upd.dl, size: upd.size, sha256: upd.sha, name: upd.dlName }).then(function () {
      inst = { state: 'ready', pct: 1, msg: '' }; CLOG.info('update installed', tag); renderUpdates();
    }, function (e) {
      var m = String(e && e.message || e).replace(/^Error invoking remote method '[^']*': (Error: )?/, '');
      inst = { state: 'error', pct: 0, msg: 'The update could not be installed: ' + m }; CLOG.error('update install failed', m); renderUpdates();
    });
  });
  $('updRestart').addEventListener('click', function () { CLOG.info('restart for update'); CLOG.flush(); try { host.restart(); } catch (e) { CLOG.error('restart failed', String(e)); } });
  var toastT = 0;
  function toast(msg) { var t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 8000); }
  $('toast').addEventListener('click', function () { $('toast').hidden = true; openSettings('updates'); });
  $('updGet').addEventListener('click', function () { CLOG.info('update download opened', upd && upd.tag); });
  if (upd && !upd.err && upd.tag) upd.newer = newerThan(upd.tag, CLOG.version);   /* re-evaluate after the app itself changed */
  dot();

  /* ---------- logs ---------- */
  var logCache = [];
  function dstr(t) { var d = new Date(t); return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); }
  function saveText(name, text) {
    var h = window.solitaireHost;
    if (h && typeof h.saveLog === 'function') { try { h.saveLog(name, text); CLOG.info('log saved by host', name); return 'host'; } catch (e) { CLOG.warn('host saveLog failed', String(e)); } }
    try {
      var a = document.createElement('a'), u = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
      a.href = u; a.download = name; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1500);
      return 'browser';
    } catch (e) { return 'none'; }
  }
  function copyText(text) {
    return (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { return true; }, function () { return false; });
  }
  function showText(text) { var d = $('logView'); d.open = true; var ta = $('logText'); ta.value = text; ta.focus(); ta.select(); }
  function logHint(msg) { $('logHint').textContent = msg; }
  function renderLogs() {
    var s = CLOG.session;
    $('logNow').textContent = 'This session: ' + s.entries.length + ' entries, ' + s.errors + (s.errors === 1 ? ' error' : ' errors') + '. Version ' + CLOG.version + '.';
    logHint(window.solitaireHost && window.solitaireHost.saveLog ? '' : 'If Download does nothing in your browser, use Copy and paste it into a message.');
    $('logText').value = CLOG.reportOf(null, true);
    CLOG.sessions().then(function (all) {
      logCache = all; var box = $('logList'); box.textContent = '';
      all.forEach(function (r, i) {
        var row = document.createElement('div'); row.className = 'setrow';
        var top = document.createElement('div'); top.className = 'logtop';
        var nm = document.createElement('b'); nm.textContent = dstr(r.started) + (i === 0 ? ' · now' : '');
        var mt = document.createElement('span'); mt.className = 'meta'; mt.textContent = 'v' + r.version + ' · ' + r.entries.length + ' entries' + (r.errors ? ' · ' + r.errors + ' error' + (r.errors === 1 ? '' : 's') : '');
        if (r.errors) mt.classList.add('bad');
        top.appendChild(nm); top.appendChild(mt); row.appendChild(top);
        var br = document.createElement('div'); br.className = 'row';
        var dl = document.createElement('button'); dl.type = 'button'; dl.className = 'btn ghost small'; dl.textContent = 'Download';
        dl.addEventListener('click', function () { var t = CLOG.reportOf(r, i === 0); var how = saveText(CLOG.fileName(r), t); CLOG.info('log downloaded', { id: r.id, how: how }); });
        var cp = document.createElement('button'); cp.type = 'button'; cp.className = 'btn ghost small'; cp.textContent = 'Copy';
        cp.addEventListener('click', function () { var t = CLOG.reportOf(r, i === 0); copyText(t).then(function (ok) { if (ok) { cp.textContent = 'Copied'; setTimeout(function () { cp.textContent = 'Copy'; }, 1500); } else { showText(t); logHint('Copy was blocked here. The log is selected below: press Ctrl+C (or Cmd+C).'); } }); });
        br.appendChild(dl); br.appendChild(cp); row.appendChild(br); box.appendChild(row);
      });
      if (!all.length) { var n = document.createElement('p'); n.className = 'none'; n.textContent = 'No logs yet.'; box.appendChild(n); }
    });
  }
  $('logDl').addEventListener('click', function () {
    var t = CLOG.reportOf(null, true), how = saveText(CLOG.fileName(CLOG.session), t);
    CLOG.info('log downloaded', { id: CLOG.session.id, how: how });
    logHint(how === 'none' ? 'Download is not available here. Use Copy instead.' : 'Saved as ' + CLOG.fileName(CLOG.session) + '. If nothing appeared, use Copy.');
  });
  $('logCopy').addEventListener('click', function () {
    var t = CLOG.reportOf(null, true);
    copyText(t).then(function (ok) { if (ok) logHint('Log copied. Paste it into a message to me.'); else { showText(t); logHint('Copy was blocked here. The log is selected below: press Ctrl+C (or Cmd+C).'); } });
  });
  $('logAll').addEventListener('click', function () {
    CLOG.sessions().then(function (all) {
      var t = all.map(function (r, i) { return CLOG.reportOf(r, i === 0); }).join('\n==========================================\n\n');
      var how = saveText('deckhouse-logs-all.txt', t); logHint(how === 'none' ? 'Download is not available here.' : 'Saved all ' + all.length + ' sessions in one file.');
    });
  });
  var clearArm = 0;
  $('logClear').addEventListener('click', function () {
    var b = $('logClear'), m = $('logClearMsg');
    if (!clearArm) { clearArm = setTimeout(function () { clearArm = 0; b.textContent = 'Delete old logs'; m.textContent = ''; }, 4000); b.textContent = 'Really delete?'; m.textContent = 'Keeps only this session.'; return; }
    clearTimeout(clearArm); clearArm = 0; b.textContent = 'Delete old logs';
    CLOG.clearOld().then(function () { m.textContent = 'Old logs deleted.'; renderLogs(); });
  });
  CLOG.setSnapshot(function () {
    var s = null; try { s = JSON.stringify(st); } catch (e) { s = 'unserialisable'; }
    return { app: CLOG.version, game: gameId, option: opt, rules: game && game.rules, skin: curSkin(), mode: load('sol-mode'), moves: st && st.moves, history: hist.length, won: won, over: over, saved: { game: load('sol-game'), skin: load('sol-skin') }, state: s && s.length > 30000 ? s.slice(0, 30000) + '…' : s };
  });
  if (window.solitaireHost && typeof window.solitaireHost.log === 'function') CLOG.setHost(function (l) { window.solitaireHost.log(l); });

  /* ---------- about ---------- */
  function renderAbout() {
    var e = CLOG.getEnv(), rows = [['Version', 'v' + CLOG.version], ['Theme', skinName(curSkin())], ['Game', game.title], ['Update source', repo()], ['Runs as', window.solitaireHost ? 'desktop app' : 'web page'], ['Window', e.viewport]];
    var dl = $('aboutList'); dl.textContent = '';
    rows.forEach(function (r) { var dt = document.createElement('dt'); dt.textContent = r[0]; var dd = document.createElement('dd'); dd.textContent = r[1]; dl.appendChild(dt); dl.appendChild(dd); });
  }

  /* quiet check shortly after start (never in the way) */
  setTimeout(function () {
    if (load('sol-upd-auto') === '0') return;
    var last = +load('sol-upd-time') || 0;
    if (Date.now() - last < 2 * 3600 * 1000) return;
    checkUpdates(true);
  }, 4000);

