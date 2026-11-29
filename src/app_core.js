
  /* ---------- selection and taps ---------- */
  function clearSel() { sel = null; cardEls.forEach(function (el) { el.classList.remove('sel'); }); }
  function select(s) { sel = s; cardEls.forEach(function (el, id) { el.classList.toggle('sel', s.ids.indexOf(id) >= 0); }); }
  function shake(ids) { ids.forEach(function (id) { var el = cardEls[id]; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }); }
  function handleTap(src) {
    var mv;
    if (game.tap) {
      var r = game.tap(st, src, sel) || {};
      if (r.mv) { doMove(r.mv); return; }
      if (r.sel) { select(r.sel); return; }
      if (r.choose) { askChoice(r.choose); return; }
      if (r.shake) shake(r.shake);
      clearSel(); return;
    }
    if (src.kind === 'stock' || (src.kind === 'slot' && src.key === 'stock')) {
      clearSel(); mv = game.stockMove && game.stockMove(st); if (mv) doMove(mv); return;
    }
    if (src.kind === 'card') {
      var now = performance.now();
      if (lastClick && lastClick.id === src.id && now - lastClick.t < 380) {
        lastClick = null; clearSel();
        mv = game.auto && game.auto(st, src.ids);
        if (mv) doMove(mv); else shake(src.ids);
        return;
      }
      lastClick = { id: src.id, t: now };
      if (sel) {
        if (sel.id !== src.id) {
          mv = game.moveFor(st, sel.ids, src.key);
          if (mv && game.legal(st, mv)) { doMove(mv); return; }
          shake(sel.ids);
        } else { clearSel(); return; }
      }
      select({ id: src.id, ids: src.ids }); return;
    }
    if (src.kind === 'slot' && sel) {
      mv = game.moveFor(st, sel.ids, src.key);
      if (mv && game.legal(st, mv)) doMove(mv); else shake(sel.ids);
    }
  }

  /* ---------- pointer: drag, click, double-click ---------- */
  function onDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (drag || finishing || won) return;
    var t = e.target.closest('.pc,.slot');
    if (!t || !table.contains(t)) { clearSel(); return; }
    var src;
    if (t.classList.contains('pc')) {
      var id = +t.dataset.id, g = game.grab(st, id);
      if (!g) return;
      src = g.stock ? { kind: 'stock' } : { kind: 'card', id: id, ids: g.ids, key: g.key, nodrag: !g.drag };
    } else src = { kind: 'slot', key: t.dataset.key };
    var movers = src.ids && !src.nodrag ? src.ids : [];
    drag = { src: src, sx: e.clientX, sy: e.clientY, moved: false, pid: e.pointerId, els: movers.map(function (i) { return cardEls[i]; }) };
    try { table.setPointerCapture(e.pointerId); } catch (_) {}
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.pid) return;
    var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved) {
      if (!drag.els.length || Math.hypot(dx, dy) < 6) return;
      drag.moved = true; clearHint();
      drag.els.forEach(function (el, k) { el.classList.add('drag'); el.style.zIndex = 1000 + k; });
    }
    drag.els.forEach(function (el) { el.style.setProperty('--dx', dx + 'px'); el.style.setProperty('--dy', dy + 'px'); });
  }
  function overlap(a, b) {
    var w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return w > 0 && h > 0 ? w * h : 0;
  }
  function pickDrop(d) {
    var first = cardEls[d.src.ids[0]].getBoundingClientRect(), best = null, bestA = G.cw * G.ch * 0.1;
    Object.keys(slotEls).forEach(function (key) {
      var mv = game.moveFor(st, d.src.ids, key);
      if (!mv || !game.legal(st, mv)) return;
      var el = slotEls[key], r = el.getBoundingClientRect();
      var a = overlap(first, { left: r.left, right: r.right, top: r.top, bottom: r.top + (el._h || G.ch) });
      if (a > bestA) { bestA = a; best = mv; }
    });
    return best;
  }
  function endDrag(e, cancelled) {
    if (!drag || e.pointerId !== drag.pid) return;
    var d = drag; drag = null;
    try { table.releasePointerCapture(e.pointerId); } catch (_) {}
    if (!d.moved) { if (!cancelled) handleTap(d.src); return; }
    var mv = cancelled ? null : pickDrop(d);
    d.els.forEach(function (el) { el.classList.remove('drag'); el.style.removeProperty('--dx'); el.style.removeProperty('--dy'); el.style.zIndex = ''; });
    if (mv) doMove(mv);
  }
  table.addEventListener('pointerdown', onDown);
  table.addEventListener('pointermove', onMove);
  table.addEventListener('pointerup', function (e) { endDrag(e, false); });
  table.addEventListener('pointercancel', function (e) { endDrag(e, true); });
  table.addEventListener('dragstart', function (e) { e.preventDefault(); });

  /* ---------- hints ---------- */
  function setBar(html, on, withPlay) {
    bar.className = 'hintbar' + (on ? ' on' : '');
    bar.innerHTML = '<span class="msg">' + html + '</span>' + (withPlay ? '<button type="button" class="btn" id="hintPlay">Play it <kbd>Enter</kbd></button>' : '');
    if (withPlay) $('hintPlay').addEventListener('click', playHint);
  }
  function idleBar() {
    if (game && game.status && st) { setBar(esc(game.status(st)), false, false); addActions(); return; }
    setBar('Stuck? Press <kbd>H</kbd> for a hint, then <kbd>Enter</kbd> to play it.', false, false);
  }
  function addActions() {
    if (!game.actions || game.actionsOnTable || !st || won || over) return;
    game.actions(st).forEach(function (a) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn small choice';
      b.innerHTML = esc(a.label) + ' <kbd>' + a.key.toUpperCase() + '</kbd>';
      b.addEventListener('click', function () { doMove(a.mv); });
      bar.appendChild(b);
    });
  }
  var MC = /^([*~]?)(10|[2-9AJQK])([\u2660\u2665\u2666\u2663])(.*)$/;
  function miniCard(tok, extra) {
    var m = MC.exec(tok); if (!m) return null;
    var c = document.createElement('span'), red = m[3] === '\u2665' || m[3] === '\u2666';
    c.className = 'mc' + (red ? ' red' : '') + (m[1] === '*' ? ' hi' : '') + (m[1] === '~' ? ' dim' : '');
    c.textContent = m[2] + m[3]; c.setAttribute('aria-label', m[2] + ' of ' + { '\u2660': 'spades', '\u2665': 'hearts', '\u2666': 'diamonds', '\u2663': 'clubs' }[m[3]]);
    return { el: c, note: m[4].trim() };
  }
  function renderHowEx(scenes) {
    var box = $('howEx'); box.textContent = ''; $('howExBox').hidden = !scenes.length;
    scenes.forEach(function (sc, i) {
      var d = document.createElement('div'); d.className = 'exscene';
      var p = document.createElement('p'); p.className = 'exsay'; p.textContent = (scenes.length > 1 ? (i + 1) + '. ' : '') + sc.say; d.appendChild(p);
      (sc.rows || []).forEach(function (r) {
        var row = document.createElement('div'); row.className = 'exrow';
        if (r.label) { var l = document.createElement('span'); l.className = 'exlab'; l.textContent = r.label; row.appendChild(l); }
        r.cards.forEach(function (t) {
          var parts = t.split('/'), first = miniCard(parts[0]);
          if (!first) { var x = document.createElement('span'); x.className = 'mtx'; x.textContent = t; row.appendChild(x); return; }
          if (parts.length > 1) {
            var st = document.createElement('span'); st.className = 'mpile'; st.style.setProperty('--n', parts.length);
            parts.slice().reverse().forEach(function (q, k) { var mc = miniCard(q); if (mc) { mc.el.style.setProperty('--k', k); st.appendChild(mc.el); } });
            row.appendChild(st);
          } else {
            row.appendChild(first.el);
            if (first.note) { var n = document.createElement('span'); n.className = 'mtx small'; n.textContent = first.note; row.appendChild(n); }
          }
        });
        d.appendChild(row);
      });
      box.appendChild(d);
    });
  }
  function openHow() {
    var h = game.how; if (!h) return;
    clearTimeout(aiTimer);
    $('howTitle').textContent = 'How to play ' + game.title;
    $('howIdea').textContent = h.idea || ''; $('howIdea').hidden = !h.idea;
    $('howGoal').textContent = 'Goal: ' + h.goal;
    renderHowEx(h.example || []);
    [['howList', h.play], ['howTips', h.tips || []]].forEach(function (pair) {
      var ul = $(pair[0]); ul.textContent = '';
      pair[1].forEach(function (t) { var li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
    });
    $('howTipsBox').hidden = !(h.tips && h.tips.length);
    $('howOv').hidden = false; $('howTitle').focus(); $('howOv').querySelector('.sheet').scrollTop = 0;
  }
  function closeHow() { $('howOv').hidden = true; if (st) afterChange(); }
  $('btnHow').addEventListener('click', function (e) { openHow(); e.currentTarget.blur(); });
  $('howClose').addEventListener('click', closeHow);
  $('howOv').addEventListener('pointerdown', function (e) { if (e.target === $('howOv')) closeHow(); });
  function closeChoose() { $('chooseOv').hidden = true; }
  function askChoice(c) {
    clearSel();
    var grid = $('chooseGrid'); grid.textContent = '';
    $('chooseTitle').textContent = c.prompt;
    grid.style.gridTemplateColumns = c.options.length === 4 ? 'repeat(2, minmax(0, 1fr))' : 'repeat(auto-fit, minmax(9rem, 1fr))';
    c.options.forEach(function (o, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'chbtn' + (o.red ? ' red' : '');
      b.innerHTML = (o.glyph ? '<span class="chg" aria-hidden="true">' + esc(o.glyph) + '</span>' : '') + '<span class="chn">' + esc(o.name || o.label) + '</span><kbd>' + (i + 1) + '</kbd>';
      b.setAttribute('aria-label', o.label);
      b.addEventListener('click', function () { closeChoose(); doMove(o.mv); });
      grid.appendChild(b);
    });
    $('chooseOv').hidden = false; grid.firstChild.focus();
  }
  $('chooseCancel').addEventListener('click', closeChoose);
  $('chooseOv').addEventListener('pointerdown', function (e) { if (e.target === $('chooseOv')) closeChoose(); });
  function clearMarks() {
    cardEls.forEach(function (el) { el.classList.remove('hint-src', 'hint-dst'); });
    Object.keys(slotEls).forEach(function (k) { slotEls[k].classList.remove('hint-dst'); });
  }
  function clearHint() { var had = !!hint; hint = null; clearMarks(); if (had) idleBar(); }
  function markHint(mv) {
    clearMarks();
    var m = game.marks(st, mv);
    m.src.forEach(function (id) { if (id !== null && cardEls[id]) cardEls[id].classList.add('hint-src'); });
    m.dst.forEach(function (id) { if (cardEls[id]) cardEls[id].classList.add('hint-dst'); });
    m.slots.forEach(function (k) { if (slotEls[k]) slotEls[k].classList.add('hint-dst'); });
  }
  function showHint() {
    CLOG.info('hint', { game: gameId });
    if (won || over || finishing) return;
    if (game.pending && game.pending(st)) { clearMarks(); hint = null; setBar('Wait for your turn, then press <kbd>H</kbd>.', false, false); return; }
    var cur = game.sig(st);
    if (hint && hint.sig === cur) hint.i = (hint.i + 1) % hint.list.length;
    else {
      var seen = new Set(hist.map(game.sig)); seen.add(cur);
      var list = game.hints(st, seen);
      if (!list.length) {
        clearMarks(); hint = null;
        setBar('No useful moves are left from here. Try <b>Undo</b>, or start a new game.', false, false);
        return;
      }
      hint = { list: list, i: 0, sig: cur };
    }
    var h = hint.list[hint.i], n = hint.list.length;
    markHint(h.mv);
    setBar('<b>Hint ' + (hint.i + 1) + ' of ' + n + '.</b> ' + esc(game.describe(st, h.mv)) + '. Press <kbd>Enter</kbd> to play it' + (n > 1 ? ', or <kbd>H</kbd> for another idea.' : '.'), true, true);
  }
  function playHint() {
    if (!hint) return;
    var mv = hint.list[hint.i].mv;
    clearHint();
    doMove(mv);
  }

  /* ---------- buttons, game tabs and options ---------- */
  function newGameClick() { newGame(); }
  $('btnHint').addEventListener('click', function (e) { showHint(); e.currentTarget.blur(); });
  $('btnUndo').addEventListener('click', function (e) { undo(); e.currentTarget.blur(); });
  $('btnNew').addEventListener('click', function (e) { newGameClick(); e.currentTarget.blur(); });
  $('btnFinish').addEventListener('click', runFinish);
  $('winNew').addEventListener('click', newGame);
  $('winClose').addEventListener('click', function () { $('winOv').hidden = true; clearCascade(); });

  function buildOptions() {
    var box = $('optSw'); box.textContent = '';
    if (!game.option) { box.hidden = true; return; }
    box.hidden = false; box.setAttribute('aria-label', game.option.label);
    game.option.values.forEach(function (v) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = v.label; b.dataset.v = v.v;
      b.setAttribute('aria-pressed', v.v === opt ? 'true' : 'false');
      b.addEventListener('click', function () { setOpt(v.v, true); b.blur(); });
      box.appendChild(b);
    });
  }
  function setOpt(v, persist) {
    opt = v;
    [].forEach.call($('optSw').querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', +b.dataset.v === v ? 'true' : 'false'); });
    if (persist) store('sol-opt-' + gameId, String(v));
    if (!st) return;
    if (game.liveOption) { st = game.setOption(st, v); clearHint(); render(); } else newGame();
  }
  /* game dropdown: same markup and behaviour as the theme dropdown, so every theme styles it */
  var gd = { root: $('gdd'), btn: $('gddBtn'), list: $('gddList'), name: $('gddName'), ico: $('gddIco'), active: 0 };
  var gopts = [].slice.call(gd.list.querySelectorAll('.opt'));
  function gSelected() { for (var i = 0; i < gopts.length; i++) if (gopts[i].getAttribute('aria-selected') === 'true') return i; return 0; }
  function gHighlight(i) {
    gd.active = (i + gopts.length) % gopts.length;
    gopts.forEach(function (o, j) { o.classList.toggle('active', j === gd.active); });
    gd.list.setAttribute('aria-activedescendant', gopts[gd.active].id);
    if (gopts[gd.active].scrollIntoView) gopts[gd.active].scrollIntoView({ block: 'nearest' });
  }
  function gOpen() { gd.list.hidden = false; gd.btn.setAttribute('aria-expanded', 'true'); gHighlight(gSelected()); gd.list.focus(); }
  function gClose(refocus) { gd.list.hidden = true; gd.btn.setAttribute('aria-expanded', 'false'); gd.list.removeAttribute('aria-activedescendant'); if (refocus) gd.btn.focus(); }
  function gChoose(i) { var id = gopts[i].getAttribute('data-game'); gClose(true); if (id !== gameId) switchGame(id); }
  gd.btn.addEventListener('click', function () { if (gd.list.hidden) gOpen(); else gClose(false); });
  gd.btn.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (gd.list.hidden) gOpen(); } });
  gopts.forEach(function (o, i) {
    o.addEventListener('click', function () { gChoose(i); });
    o.addEventListener('pointermove', function () { if (gd.active !== i) gHighlight(i); });
  });
  gd.list.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowDown') { e.preventDefault(); gHighlight(gd.active + 1); }
    else if (k === 'ArrowUp') { e.preventDefault(); gHighlight(gd.active - 1); }
    else if (k === 'Home') { e.preventDefault(); gHighlight(0); }
    else if (k === 'End') { e.preventDefault(); gHighlight(gopts.length - 1); }
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); gChoose(gd.active); }
    else if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); gClose(true); }
    else if (k === 'Tab') gClose(false);
  });
  document.addEventListener('pointerdown', function (e) { if (!gd.list.hidden && !gd.root.contains(e.target)) gClose(false); });

  function switchGame(id) {
    if (!GAMES[id]) id = 'klondike';
    gameId = id; game = GAMES[id]; store('sol-game', id);
    CLOG.info('game', id);
    curTitle = game.title; renderTitle(curSkin());
    gopts.forEach(function (o) {
      var on = o.getAttribute('data-game') === id;
      o.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) { gd.name.textContent = o.lastChild.textContent; gd.ico.textContent = o.querySelector('.gico').textContent; }
    });
    var saved = load('sol-opt-' + id);
    opt = null;
    if (game.option) {
      opt = game.option.def;
      game.option.values.forEach(function (v) { if (String(v.v) === saved) opt = v.v; });
    }
    if (game.ruleDefs) {
      try { var sr = JSON.parse(load(game.rulesKey) || 'null'); if (sr) Object.keys(game.ruleDefaults).forEach(function (k) { if (k in sr) game.rules[k] = sr[k]; }); } catch (e) {}
    }
    ruleLine();
    buildOptions();
    $('tip').textContent = game.tip;
    st = null; sel = null; hint = null;
    newGame();
    if (game.ruleDefs && !load('sol-rules-seen-' + id) && !(id === 'crazy8' && load('sol-rules-seen'))) openSettings('rules');
  }

  function overlayOpen() { return !$('howOv').hidden || !$('chooseOv').hidden || !$('winOv').hidden || !$('deckOv').hidden || !$('setOv').hidden; }
  document.addEventListener('keydown', function (e) {
    var t = e.target, k = e.key;
    if (casc && casc.running) { e.preventDefault(); e.stopPropagation(); skipCascade(); return; }
    if (k === 'Escape') {
      if (!$('howOv').hidden) { closeHow(); return; }
      if (!$('chooseOv').hidden) { closeChoose(); return; }
      if (!$('setOv').hidden) { closeSettings(); return; }
      if (!$('deckOv').hidden) { $('deckOv').hidden = true; $('btnCards').focus(); return; }
      if (!$('winOv').hidden) { $('winOv').hidden = true; clearCascade(); return; }
      if (sel) { clearSel(); return; }
      if (hint) { clearHint(); return; }
      return;
    }
    if (!$('chooseOv').hidden && /^[1-9]$/.test(k)) { var cb = $('chooseGrid').children[+k - 1]; if (cb) { e.preventDefault(); cb.click(); } return; }
    if (overlayOpen()) return;
    var tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || (t.closest && t.closest('.dd-list'))) return;
    if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === 'h' || k === 'H') { e.preventDefault(); showHint(); }
    else if (k === 'Enter') { if (hint) { e.preventDefault(); e.stopPropagation(); playHint(); } }
    else if (k === 'u' || k === 'U') { e.preventDefault(); undo(); }
    else if (k === 'n' || k === 'N') { e.preventDefault(); newGameClick(); }
    else if (game.actions && st) {
      var act = game.actions(st).filter(function (a) { return a.key === k.toLowerCase(); })[0];
      if (act) { e.preventDefault(); doMove(act.mv); }
    }
  }, true);
  window.addEventListener('resize', render);
  if (window.ResizeObserver) new ResizeObserver(function () { render(); }).observe(table);

