/* ===== Session logger: one log per launch, kept on this device (last 10) ===== */
var CLOG = (function () {
  'use strict';
  var VERSION = '{{VERSION}}', MAX = 3000, KEEP = 10, DBN = 'deckhouse-logs', STORE = 'sessions';
  var t0 = Date.now();
  var sess = { id: new Date(t0).toISOString().replace(/[-:T]/g, '').slice(0, 14) + '-' + Math.random().toString(36).slice(2, 6), started: t0, updated: t0, version: VERSION, errors: 0, entries: [], env: null, snap: '' };
  var snapFn = null, hostLog = null, timer = 0, dbp = null;

  function safe(f, d) { try { return f(); } catch (e) { return d; } }
  function trim(s, n) { s = String(s); return s.length > n ? s.slice(0, n) + '…(' + (s.length - n) + ' more)' : s; }
  function ser(d) {
    if (d === undefined) return '';
    if (typeof d === 'string') return trim(d, 600);
    return trim(safe(function () { return JSON.stringify(d); }, String(d)), 600);
  }
  function env() {
    var n = navigator, w = window, sc = screen || {};
    var host = safe(function () { return w.solitaireHost && w.solitaireHost.info ? w.solitaireHost.info : null; }, null);
    return {
      version: VERSION, started: new Date(t0).toISOString(), page: safe(function () { return location.protocol + '//' + location.host; }, '?'),
      userAgent: n.userAgent, platform: n.platform, language: n.language, timezone: safe(function () { return Intl.DateTimeFormat().resolvedOptions().timeZone; }, '?'),
      screen: sc.width + 'x' + sc.height + ' @' + (w.devicePixelRatio || 1) + 'x', viewport: w.innerWidth + 'x' + w.innerHeight,
      online: n.onLine, reducedMotion: safe(function () { return matchMedia('(prefers-reduced-motion: reduce)').matches; }, '?'),
      colorScheme: safe(function () { return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }, '?'),
      storage: safe(function () { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); return 'ok'; }, 'blocked'),
      indexedDB: w.indexedDB ? 'yes' : 'no', host: host ? JSON.stringify(host) : 'none (browser)'
    };
  }
  sess.env = env();

  function add(lvl, msg, data) {
    var e = { t: Date.now() - t0, l: lvl, m: trim(msg, 400), d: ser(data) };
    sess.entries.push(e);
    if (sess.entries.length > MAX) sess.entries.splice(1, sess.entries.length - MAX);
    if (lvl === 'error') sess.errors++;
    sess.updated = Date.now();
    if (hostLog) safe(function () { hostLog(line(e)); });
    schedule(lvl === 'error' ? 50 : 1500);
  }
  function stamp(ms) {
    var s = ms / 1000, m = Math.floor(s / 60);
    return '+' + ('0' + m).slice(-2) + ':' + ('0' + (s % 60).toFixed(3)).slice(-6);
  }
  function line(e) { return '[' + stamp(e.t) + '] ' + (e.l.toUpperCase() + '     ').slice(0, 5) + ' ' + e.m + (e.d ? '  ' + e.d : ''); }

  /* ----- IndexedDB (falls back to memory only) ----- */
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (res) {
      try {
        var rq = indexedDB.open(DBN, 1);
        rq.onupgradeneeded = function () { rq.result.createObjectStore(STORE, { keyPath: 'id' }); };
        rq.onsuccess = function () { res(rq.result); };
        rq.onerror = rq.onblocked = function () { res(null); };
      } catch (e) { res(null); }
    });
    return dbp;
  }
  function tx(mode, fn) {
    return db().then(function (d) {
      if (!d) return null;
      return new Promise(function (res) {
        try {
          var t = d.transaction(STORE, mode), s = t.objectStore(STORE), r = fn(s);
          t.oncomplete = function () { res(r && 'result' in r ? r.result : true); };
          t.onerror = t.onabort = function () { res(null); };
        } catch (e) { res(null); }
      });
    });
  }
  function takeSnap() {
    if (!snapFn) return;
    sess.snap = trim(safe(function () { return JSON.stringify(snapFn(), null, 1); }, 'snapshot failed'), 60000);
  }
  function flush() {
    clearTimeout(timer); timer = 0;
    takeSnap();
    var rec = JSON.parse(JSON.stringify(sess));
    return tx('readwrite', function (s) { s.put(rec); }).then(prune);
  }
  var due = 0;
  function schedule(ms) {
    var at = Date.now() + ms;
    if (timer && due <= at) return;
    clearTimeout(timer); due = at; timer = setTimeout(flush, ms);
  }
  function prune() {
    return tx('readonly', function (s) { return s.getAll(); }).then(function (all) {
      if (!all || all.length <= KEEP) return;
      all.sort(function (a, b) { return b.started - a.started; });
      var drop = all.slice(KEEP);
      return tx('readwrite', function (s) { drop.forEach(function (r) { s.delete(r.id); }); });
    });
  }
  function sessions() {
    var cur = JSON.parse(JSON.stringify(sess));
    return tx('readonly', function (s) { return s.getAll(); }).then(function (all) {
      all = (all || []).filter(function (r) { return r.id !== cur.id; });
      all.push(cur);
      all.sort(function (a, b) { return b.started - a.started; });
      return all;
    });
  }
  function clearOld() {
    return tx('readonly', function (s) { return s.getAllKeys(); }).then(function (keys) {
      return tx('readwrite', function (s) { (keys || []).forEach(function (k) { if (k !== sess.id) s.delete(k); }); });
    });
  }

  /* ----- report text ----- */
  function reportOf(r, live) {
    if (live) { takeSnap(); r = JSON.parse(JSON.stringify(sess)); }
    var out = ['Deckhouse log', 'Session: ' + r.id, 'Version: ' + r.version, 'Written: ' + new Date().toISOString(), 'Entries: ' + r.entries.length + '   Errors: ' + r.errors, '', '--- Environment ---'];
    Object.keys(r.env || {}).forEach(function (k) { out.push(k + ': ' + r.env[k]); });
    out.push('', '--- Events ---');
    r.entries.forEach(function (e) { out.push(line(e)); });
    if (r.snap) { out.push('', '--- Game state at ' + (live ? 'this moment' : 'last save') + ' ---', r.snap); }
    return out.join('\n') + '\n';
  }
  function fileName(r) { return 'deckhouse-log-' + r.id + '.txt'; }

  /* ----- global error capture ----- */
  window.addEventListener('error', function (ev) {
    var loc = ev.filename ? ' (' + String(ev.filename).split('/').pop() + ':' + ev.lineno + ':' + ev.colno + ')' : '';
    add('error', (ev.message || 'Script error') + loc, ev.error && ev.error.stack ? trim(ev.error.stack, 1500) : undefined);
  });
  window.addEventListener('unhandledrejection', function (ev) {
    var r = ev.reason;
    add('error', 'Unhandled promise rejection: ' + (r && r.message ? r.message : String(r)), r && r.stack ? trim(r.stack, 1500) : undefined);
  });
  ['error', 'warn'].forEach(function (k) {
    var orig = console[k];
    console[k] = function () {
      try { add(k === 'error' ? 'error' : 'warn', 'console.' + k + ': ' + [].map.call(arguments, function (a) { return a && a.stack ? a.stack : (typeof a === 'string' ? a : ser(a)); }).join(' ')); } catch (e) {}
      if (orig) return orig.apply(console, arguments);
    };
  });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); });
  window.addEventListener('pagehide', function () { add('info', 'page hidden'); flush(); });

  add('info', 'session start', { version: VERSION, ua: navigator.userAgent.slice(0, 120) });
  flush();

  return {
    add: add, info: function (m, d) { add('info', m, d); }, warn: function (m, d) { add('warn', m, d); }, error: function (m, d) { add('error', m, d); },
    version: VERSION, session: sess, flush: flush, sessions: sessions, clearOld: clearOld, reportOf: reportOf, fileName: fileName,
    setSnapshot: function (f) { snapFn = f; }, setHost: function (f) { hostLog = f; },
    getEnv: env
  };
})();
