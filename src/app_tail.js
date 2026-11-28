  /* ---------- theme picker (same skins and behaviour as Cubley) ---------- */
  var deckReady = false;
  var opts = [].slice.call(document.querySelectorAll('#ddList .opt'));
  var SKINS = opts.map(function (o) { return o.getAttribute('data-skin'); });
  var dd = { root: $('dd'), btn: $('ddBtn'), list: $('ddList'), name: $('ddName'), sw: $('ddSw'), active: 0 };
  var title = $('title');
  function renderTitle(s) {
    title.textContent = '';
    if (s !== 'grape') { title.textContent = curTitle; return; }
    var k = 0, word = document.createElement('span');
    word.className = 'rn-word'; word.setAttribute('aria-hidden', 'true');
    curTitle.split('').forEach(function (ch) {
      var l = document.createElement('span'); l.className = 'rn v' + (k % 5); l.textContent = ch; word.appendChild(l); k++;
    });
    title.appendChild(word);
  }
  function setSkin(s, persist) {
    if (SKINS.indexOf(s) < 0) s = 'cherry';
    document.documentElement.setAttribute('data-skin', s);
    renderTitle(s);
    opts.forEach(function (o) {
      var on = o.getAttribute('data-skin') === s;
      o.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) {
        dd.name.textContent = o.textContent;
        ['--s1', '--s2', '--s3'].forEach(function (k) { dd.sw.style.setProperty(k, o.style.getPropertyValue(k)); });
      }
    });
    if (persist) store('sol-skin', s);
    CLOG.info('theme', s);
    if (typeof useDeckForSkin === 'function' && deckReady) useDeckForSkin(s);
  }
  var modeBtns = [].slice.call(document.querySelectorAll('#modeSw button'));
  function setMode(m, persist) {
    if (m === 'light' || m === 'dark') document.documentElement.setAttribute('data-theme', m);
    else { m = 'auto'; if (persist) document.documentElement.removeAttribute('data-theme'); }
    modeBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-mode') === m ? 'true' : 'false'); });
    if (persist) store('sol-mode', m);
  }
  function selectedIndex() { for (var i = 0; i < opts.length; i++) if (opts[i].getAttribute('aria-selected') === 'true') return i; return 0; }
  function highlight(i) {
    dd.active = (i + opts.length) % opts.length;
    opts.forEach(function (o, j) { o.classList.toggle('active', j === dd.active); });
    dd.list.setAttribute('aria-activedescendant', opts[dd.active].id);
    if (opts[dd.active].scrollIntoView) opts[dd.active].scrollIntoView({ block: 'nearest' });
  }
  function openDD() { dd.list.hidden = false; dd.btn.setAttribute('aria-expanded', 'true'); highlight(selectedIndex()); dd.list.focus(); }
  function closeDD(refocus) { dd.list.hidden = true; dd.btn.setAttribute('aria-expanded', 'false'); dd.list.removeAttribute('aria-activedescendant'); if (refocus) dd.btn.focus(); }
  function choose(i) { setSkin(opts[i].getAttribute('data-skin'), true); closeDD(true); }
  dd.btn.addEventListener('click', function () { if (dd.list.hidden) openDD(); else closeDD(false); });
  dd.btn.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (dd.list.hidden) openDD(); } });
  opts.forEach(function (o, i) {
    o.addEventListener('click', function () { choose(i); });
    o.addEventListener('pointermove', function () { if (dd.active !== i) highlight(i); });
  });
  dd.list.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowDown') { e.preventDefault(); highlight(dd.active + 1); }
    else if (k === 'ArrowUp') { e.preventDefault(); highlight(dd.active - 1); }
    else if (k === 'Home') { e.preventDefault(); highlight(0); }
    else if (k === 'End') { e.preventDefault(); highlight(opts.length - 1); }
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); choose(dd.active); }
    else if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); closeDD(true); }
    else if (k === 'Tab') closeDD(false);
  });
  document.addEventListener('pointerdown', function (e) { if (!dd.list.hidden && !dd.root.contains(e.target)) closeDD(false); });
  modeBtns.forEach(function (b) { b.addEventListener('click', function () { setMode(b.getAttribute('data-mode'), true); }); });

  /* ---------- custom cards: point at a folder of .png / .jpg ---------- */
  var deck = { faces: {}, backs: [], back: 0, urls: [], skipped: [], total: 0 };
  var RANKW = { ace: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, jack: 11, knave: 11, queen: 12, king: 13 };
  var RANKL = { a: 1, j: 11, q: 12, k: 13 };
  var SUITL = { s: 0, h: 1, d: 2, c: 3 };
  function suitOfWord(t) {
    var m = /^(spades?|spd|hearts?|hrt|diamonds?|dmd|dia|clubs?|clb)\d*$/.exec(t);
    if (!m) return -1;
    var w = m[1].charAt(0);
    return w === 's' ? 0 : w === 'h' ? 1 : w === 'd' ? 2 : 3;
  }
  function shortForm(compact) {
    var m = /^(?:card)?(a|[2-9]|10|j|q|k)([shdc])$/.exec(compact);
    if (m) return { r: m[1] === '10' ? 10 : RANKL[m[1]] || +m[1], s: SUITL[m[2]] };
    m = /^(?:card)?([shdc])(a|[2-9]|10|j|q|k|0?[1-9]|1[0-3])$/.exec(compact);
    if (m) return { r: RANKL[m[2]] || +m[2], s: SUITL[m[1]] };
    return null;
  }
  function parseName(name) {
    var base = name.replace(/\.[^.]+$/, '').toLowerCase()
      .replace(/♠/g, ' spades ').replace(/[♥♡]/g, ' hearts ').replace(/[♦♢]/g, ' diamonds ').replace(/[♣♧]/g, ' clubs ');
    if (/joker|blank|empty/.test(base)) return null;
    if (/back|cover|reverse/.test(base)) return { back: true };
    var sf = shortForm(base.replace(/[^a-z0-9]/g, ''));
    if (sf) return sf;
    var tokens = base.split(/[^a-z0-9]+/).filter(Boolean), suit = -1, rank = 0, i, t;
    for (i = 0; i < tokens.length; i++) { sf = shortForm(tokens[i]); if (sf && tokens.length > 1) return sf; }
    for (i = 0; i < tokens.length; i++) { var sv = suitOfWord(tokens[i]); if (sv >= 0) { suit = sv; break; } }
    for (i = 0; i < tokens.length && !rank; i++) if (RANKW[tokens[i]]) rank = RANKW[tokens[i]];
    if (!rank) for (i = 0; i < tokens.length; i++) { t = tokens[i]; if (/^0*\d{1,2}$/.test(t) && +t >= 1 && +t <= 13) rank = +t; }
    if (!rank) for (i = 0; i < tokens.length; i++) if (RANKL[tokens[i]]) { rank = RANKL[tokens[i]]; break; }
    if (suit < 0) for (i = 0; i < tokens.length; i++) if (SUITL[tokens[i]] !== undefined && tokens[i].length === 1) { suit = SUITL[tokens[i]]; break; }
    return rank && suit >= 0 ? { r: rank, s: suit } : null;
  }
  function pathOf(f) { return f.webkitRelativePath || f._path || f.name; }
  function isImg(f) { return /\.(png|jpe?g)$/i.test(f.name) && f.name.charAt(0) !== '.'; }

  function medianAR(files) {
    return Promise.all(files.slice(0, 20).map(function (f) {
      return new Promise(function (res) {
        var im = new Image(), u = URL.createObjectURL(f);
        im.onload = function () { URL.revokeObjectURL(u); res(im.naturalWidth && im.naturalHeight ? im.naturalWidth / im.naturalHeight : 0); };
        im.onerror = function () { URL.revokeObjectURL(u); res(0); };
        im.src = u;
      });
    })).then(function (a) {
      a = a.filter(Boolean).sort(function (x, y) { return x - y; });
      return a.length ? Math.min(0.9, Math.max(0.5, a[Math.floor(a.length / 2)])) : 5 / 7;
    });
  }
  /* ---- saved card sets, each assignable to themes ---- */
  var decks = [], map = {}, activeId = null, useTok = 0, note = '', delArmed = null;
  try { map = JSON.parse(load('sol-map') || '{}') || {}; } catch (e) { map = {}; }
  function saveMap() { store('sol-map', JSON.stringify(map)); }
  function curSkin() { return document.documentElement.getAttribute('data-skin') || 'cherry'; }
  function skinName(s) { var o = opts.filter(function (x) { return x.getAttribute('data-skin') === s; })[0]; return o ? o.textContent : s; }
  function deckById(id) { for (var i = 0; i < decks.length; i++) if (decks[i].id === id) return decks[i]; return null; }
  function blankRt() { return { faces: {}, backs: [], back: 0, urls: [], skipped: [], total: 0, ar: 5 / 7 }; }

  function rtFrom(files) {
    var rt = blankRt(), best = {}, backs = [];
    rt.total = files.length;
    files.slice().sort(function (a, b) { return pathOf(a).length - pathOf(b).length || pathOf(a).localeCompare(pathOf(b)); }).forEach(function (f) {
      var p = parseName(f.name);
      if (!p) { rt.skipped.push(pathOf(f)); return; }
      if (p.back) { backs.push(f); return; }
      var key = p.r + '-' + p.s;
      if (!best[key]) best[key] = f;
    });
    Object.keys(best).forEach(function (k) { var u = URL.createObjectURL(best[k]); rt.urls.push(u); rt.faces[k] = u; });
    backs.forEach(function (f) { var u = URL.createObjectURL(f); rt.urls.push(u); rt.backs.push({ name: f.name, url: u }); });
    var faceFiles = Object.keys(best).map(function (k) { return best[k]; });
    return medianAR(faceFiles.length ? faceFiles : backs).then(function (ar) {
      rt.ar = faceFiles.length || backs.length ? ar : 5 / 7;
      return rt;
    });
  }
  function setRuntime(rt, id) {
    deck.urls.forEach(function (u) { URL.revokeObjectURL(u); });
    deck = rt; AR = rt.ar; activeId = id;
    var saved = id ? load('sol-back-' + id) : null;
    rt.backs.forEach(function (b, i) { if (b.name === saved) rt.back = i; });
    applyDeck(); render(); renderDeckUI();
  }
  function applyDeck() {
    deckVer++;
    var b = deck.backs[deck.back];
    cardEls.forEach(function (el) {
      var back = el.lastChild;
      if (b) { back.style.backgroundImage = 'url("' + b.url + '")'; back.classList.add('custom'); }
      else { back.style.backgroundImage = ''; back.classList.remove('custom'); }
    });
  }
  /* load whichever set belongs to this theme (or the theme's own cards) */
  function useDeckForSkin(skin) {
    var id = map[skin] || null;
    if (id && !deckById(id)) id = null;
    if (id === activeId) { renderDeckUI(); return; }
    var tok = ++useTok;
    if (!id) { setRuntime(blankRt(), null); return; }
    var files = deckById(id).recs.map(function (r) { var f = new File([r.blob], r.name, { type: r.type }); f._path = r.path; return f; });
    rtFrom(files).then(function (rt) {
      if (tok !== useTok) { rt.urls.forEach(function (u) { URL.revokeObjectURL(u); }); return; }
      setRuntime(rt, id);
    });
  }

  /* ---- storage: sets live in IndexedDB, the theme-to-set map in localStorage ---- */
  function idb(fn) {
    return new Promise(function (res) {
      try {
        var rq = indexedDB.open('solitaire-deck', 2);
        rq.onupgradeneeded = function () {
          var db = rq.result;
          if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
          if (!db.objectStoreNames.contains('decks')) db.createObjectStore('decks', { keyPath: 'id' });
        };
        rq.onsuccess = function () { try { fn(rq.result, res); } catch (e) { res(null); } };
        rq.onerror = function () { res(null); };
      } catch (e) { res(null); }
    });
  }
  function dbPut(rec) { return idb(function (db, res) { var tx = db.transaction('decks', 'readwrite'); tx.objectStore('decks').put(rec); tx.oncomplete = function () { res(true); }; tx.onerror = function () { res(null); }; }); }
  function dbDel(id) { return idb(function (db, res) { var tx = db.transaction('decks', 'readwrite'); tx.objectStore('decks').delete(id); tx.oncomplete = function () { res(true); }; tx.onerror = function () { res(null); }; }); }
  function dbAll() { return idb(function (db, res) { var rq = db.transaction('decks').objectStore('decks').getAll(); rq.onsuccess = function () { res(rq.result || []); }; rq.onerror = function () { res(null); }; }); }
  function dbLegacy() {
    return idb(function (db, res) {
      var rq = db.transaction('kv', 'readwrite').objectStore('kv').get('files');
      rq.onsuccess = function () { var v = rq.result || null; if (v) db.transaction('kv', 'readwrite').objectStore('kv').delete('files'); res(v); };
      rq.onerror = function () { res(null); };
    });
  }
  function newId() { return 'd' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }
  function uniqueName(base) {
    var n = base, k = 2;
    while (decks.some(function (d) { return d.name === n; })) n = base + ' ' + (k++);
    return n;
  }
  function countOf(files) { var rt = { faces: 0 }; var seen = {}, backs = 0; files.forEach(function (f) { var p = parseName(f.name); if (!p) return; if (p.back) backs++; else seen[p.r + '-' + p.s] = 1; }); return { faces: Object.keys(seen).length, backs: backs }; }

  function importFiles(list) {
    var files = [].slice.call(list).filter(isImg);
    if (!files.length) { note = 'No .png or .jpg files were found in that folder.'; renderDeckUI(); return; }
    note = 'Reading ' + files.length + ' images…'; renderDeckUI();
    var p0 = pathOf(files[0]), folder = p0.indexOf('/') > 0 ? p0.split('/')[0] : 'Card set';
    rtFrom(files).then(function (rt) {
      var c = countOf(files);
      if (!c.faces && !c.backs) {
        rt.urls.forEach(function (u) { URL.revokeObjectURL(u); });
        deck.total = files.length; deck.skipped = rt.skipped;
        note = 'No cards were recognised in that folder (' + files.length + ' images). Rename the files like ace_of_spades.png and try again.';
        renderDeckUI(); return;
      }
      var rec = { id: newId(), name: uniqueName(folder), created: Date.now(), faces: c.faces, backs: c.backs,
        recs: files.map(function (f) { return { name: f.name, path: pathOf(f), type: f.type, blob: f }; }) };
      decks.push(rec);
      var sk = curSkin(); map[sk] = rec.id; saveMap();
      note = 'Saved as “' + rec.name + '” and set for ' + skinName(sk) + '.';
      useTok++;
      setRuntime(rt, rec.id);
      dbPut(rec).then(function (ok) { if (!ok) { note += ' It could not be stored in this browser, so it will be gone when you close the page.'; renderDeckUI(); } });
    });
  }

  /* ---- sheet UI ---- */
  function fillSelect(sel, value) {
    sel.textContent = '';
    var o0 = document.createElement('option'); o0.value = ''; o0.textContent = "Theme's own cards"; sel.appendChild(o0);
    decks.forEach(function (d) { var o = document.createElement('option'); o.value = d.id; o.textContent = d.name; sel.appendChild(o); });
    sel.value = value && deckById(value) ? value : '';
  }
  function usedBy(id) { return SKINS.filter(function (s) { return map[s] === id; }); }
  function renderSets() {
    var box = $('setList'); box.textContent = '';
    if (!decks.length) { var e = document.createElement('p'); e.className = 'none'; e.textContent = 'No saved sets yet. Add a folder to make the first one.'; box.appendChild(e); return; }
    decks.forEach(function (d) {
      var row = document.createElement('div'); row.className = 'setrow';
      var inp = document.createElement('input'); inp.type = 'text'; inp.className = 'setname'; inp.value = d.name; inp.maxLength = 40; inp.id = 'nm-' + d.id; inp.setAttribute('aria-label', 'Name of this card set');
      inp.addEventListener('change', function () { var v = inp.value.trim(); if (!v) { inp.value = d.name; return; } d.name = v; dbPut(d); renderDeckUI(); });
      var meta = document.createElement('div'); meta.className = 'meta';
      var by = usedBy(d.id).map(skinName);
      meta.textContent = d.faces + ' faces' + (d.backs ? ', ' + d.backs + (d.backs > 1 ? ' backs' : ' back') : '') + (by.length ? '. Used by ' + (by.length > 4 ? by.slice(0, 4).join(', ') + ' and ' + (by.length - 4) + ' more' : by.join(', ')) : '. Not used by any theme yet');
      var acts = document.createElement('div'); acts.className = 'row';
      var b1 = document.createElement('button'); b1.type = 'button'; b1.className = 'btn small ghost'; b1.textContent = 'Use for ' + skinName(curSkin());
      b1.disabled = map[curSkin()] === d.id;
      b1.addEventListener('click', function () { map[curSkin()] = d.id; saveMap(); note = ''; useDeckForSkin(curSkin()); renderDeckUI(); });
      var b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'btn small ghost'; b2.textContent = 'Use for all themes';
      b2.disabled = usedBy(d.id).length === SKINS.length;
      b2.addEventListener('click', function () { SKINS.forEach(function (s) { map[s] = d.id; }); saveMap(); note = ''; useDeckForSkin(curSkin()); renderDeckUI(); });
      var b3 = document.createElement('button'); b3.type = 'button'; b3.className = 'btn small ghost'; b3.textContent = delArmed === d.id ? 'Delete it?' : 'Delete';
      b3.addEventListener('click', function () {
        if (delArmed !== d.id) { delArmed = d.id; renderSets(); return; }
        delArmed = null; decks = decks.filter(function (x) { return x.id !== d.id; });
        Object.keys(map).forEach(function (s) { if (map[s] === d.id) delete map[s]; });
        saveMap(); dbDel(d.id); note = ''; useDeckForSkin(curSkin()); renderDeckUI();
      });
      acts.appendChild(b1); acts.appendChild(b2); acts.appendChild(b3);
      row.appendChild(inp); row.appendChild(meta); row.appendChild(acts); box.appendChild(row);
    });
  }
  function renderMap() {
    var box = $('mapList');
    if (!box.firstChild) {
      SKINS.forEach(function (s) {
        var r = document.createElement('div'); r.className = 'maprow';
        var sw = document.createElement('span'); sw.className = 'sw';
        var o = opts.filter(function (x) { return x.getAttribute('data-skin') === s; })[0];
        ['--s1', '--s2', '--s3'].forEach(function (k) { sw.style.setProperty(k, o.style.getPropertyValue(k)); });
        var lb = document.createElement('label'); lb.textContent = o.textContent; lb.setAttribute('for', 'mp-' + s);
        var sel = document.createElement('select'); sel.id = 'mp-' + s; sel.dataset.skin = s;
        sel.addEventListener('change', function () {
          if (sel.value) map[s] = sel.value; else delete map[s];
          saveMap(); note = '';
          if (s === curSkin()) useDeckForSkin(s);
          renderSets(); renderDeckUI();
        });
        r.appendChild(sw); r.appendChild(lb); r.appendChild(sel); box.appendChild(r);
      });
    }
    [].forEach.call(box.querySelectorAll('select'), function (sel) { fillSelect(sel, map[sel.dataset.skin]); });
  }
  function renderDeckUI() {
    var sk = curSkin(), n = Object.keys(deck.faces).length, bk = deck.backs.length, skp = deck.skipped.length, st = $('deckStatus');
    $('curThemeName').textContent = skinName(sk);
    var cs = $('curDeckSel'); fillSelect(cs, map[sk]);
    var base;
    if (!activeId) base = skinName(sk) + " is using the theme's own cards.";
    else base = skinName(sk) + ' is using “' + deckById(activeId).name + '”: ' + n + ' of 52 faces' + (bk ? ' and ' + bk + (bk > 1 ? ' backs' : ' back') : '') + (skp ? '. ' + skp + ' ' + (skp > 1 ? 'files were' : 'file was') + ' not recognised' : '') + '.' + (n < 52 ? " Missing faces use the theme's design." : '');
    st.textContent = (note ? note + ' ' : '') + (note && /^(No |Reading)/.test(note) ? '' : base);
    renderSets(); renderMap();
    var grid = $('deckGrid'); grid.textContent = '';
    for (var s = 0; s < 4; s++) for (var r = 1; r <= 13; r++) {
      var d = document.createElement('div'), u = deck.faces[r + '-' + s];
      d.className = 'th' + (u ? ' have' : '') + (s === 1 || s === 2 ? ' red' : '');
      if (u) d.style.backgroundImage = 'url("' + u + '")'; else d.textContent = RANK_LABELS[r - 1] + SUITS[s];
      grid.appendChild(d);
    }
    grid.hidden = !activeId;
    var sel2 = $('backSel'); sel2.textContent = '';
    deck.backs.forEach(function (b, i) { var o = document.createElement('option'); o.value = i; o.textContent = b.name; sel2.appendChild(o); });
    sel2.value = deck.back; $('backRow').hidden = deck.backs.length < 2;
    var list = $('skipList'); list.textContent = '';
    deck.skipped.slice(0, 60).forEach(function (p) { var li = document.createElement('li'); li.textContent = p; list.appendChild(li); });
    $('skipBox').hidden = !skp; $('skipSum').textContent = skp + ' file' + (skp > 1 ? 's' : '') + ' not recognised';
  }
  $('backSel').addEventListener('change', function (e) {
    deck.back = +e.target.value; if (activeId && deck.backs[deck.back]) store('sol-back-' + activeId, deck.backs[deck.back].name);
    applyDeck();
  });
  $('curDeckSel').addEventListener('change', function (e) {
    var sk = curSkin(); if (e.target.value) map[sk] = e.target.value; else delete map[sk];
    saveMap(); note = ''; useDeckForSkin(sk); renderDeckUI();
  });
  function openDeck() { note = ''; $('deckOv').hidden = false; renderDeckUI(); $('deckPick').focus(); }
  $('btnCards').addEventListener('click', openDeck);
  $('deckDone').addEventListener('click', function () { $('deckOv').hidden = true; $('btnCards').focus(); });
  $('deckPick').addEventListener('click', function () { $('deckInput').value = ''; $('deckInput').click(); });
  $('deckInput').addEventListener('change', function (e) { importFiles(e.target.files); });
  function initDecks() {
    return dbAll().then(function (all) {
      decks = (all || []).sort(function (a, b) { return a.created - b.created; });
      return decks.length ? null : dbLegacy();
    }).then(function (legacy) {
      if (legacy && legacy.length) {
        var files = legacy.map(function (r) { var f = new File([r.blob], r.name, { type: r.type }); f._path = r.path; return f; });
        var c = countOf(files), rec = { id: newId(), name: 'My cards', created: Date.now(), faces: c.faces, backs: c.backs, recs: legacy };
        decks.push(rec); SKINS.forEach(function (s) { map[s] = rec.id; }); saveMap(); dbPut(rec);
      }
      useDeckForSkin(curSkin()); renderDeckUI();
    });
  }

  /* drop a whole folder anywhere on the page */
  function walk(entry) {
    return new Promise(function (res) {
      if (entry.isFile) { entry.file(function (f) { f._path = entry.fullPath.replace(/^\//, ''); res([f]); }, function () { res([]); }); }
      else if (entry.isDirectory) {
        var reader = entry.createReader(), all = [];
        (function next() {
          reader.readEntries(function (batch) {
            if (!batch.length) { Promise.all(all.map(walk)).then(function (a) { res([].concat.apply([], a)); }); return; }
            all = all.concat([].slice.call(batch)); next();
          }, function () { res([]); });
})();
      } else res([]);
    });
  }
  function hasFiles(e) { return e.dataTransfer && [].indexOf.call(e.dataTransfer.types || [], 'Files') >= 0; }
  document.addEventListener('dragenter', function (e) { if (hasFiles(e)) { e.preventDefault(); document.body.classList.add('dropping'); } });
  document.addEventListener('dragover', function (e) { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
  document.addEventListener('dragleave', function (e) { if (!e.relatedTarget) document.body.classList.remove('dropping'); });
  document.addEventListener('drop', function (e) {
    if (!hasFiles(e)) return;
    e.preventDefault(); document.body.classList.remove('dropping');
    var items = [].slice.call(e.dataTransfer.items || []);
    var entries = items.map(function (i) { return i.webkitGetAsEntry && i.webkitGetAsEntry(); }).filter(Boolean);
    $('deckOv').hidden = false;
    if (entries.length) Promise.all(entries.map(walk)).then(function (a) { importFiles([].concat.apply([], a)); });
    else importFiles(e.dataTransfer.files);
  });

  /* ---------- start ---------- */
  buildCards();
  setSkin(load('sol-skin') || 'cherry', false);
  var m0 = load('sol-mode'); setMode(m0 === 'light' || m0 === 'dark' ? m0 : 'auto', false);
  CLOG.info('ui ready', { skin: curSkin(), game: load('sol-game') || 'klondike' });
  switchGame(load('sol-game') || 'klondike');
  initDecks().then(function () { deckReady = true; });
})();
