/* ===== UI: one table, many games ===== */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var table = $('table'), bar = $('hintbar');
  var AR = 5 / 7;                       /* card width / height; follows imported cards */
  var game = null, gameId = 'klondike', opt = null, st = null, hist = [], startedAt = null, won = false, finalMs = 0;
  var hint = null, sel = null, drag = null, lastClick = null, finishing = false, over = false, aiTimer = 0;
  var cardEls = [], slotEls = {}, G = null, curTitle = 'Klondike', deckVer = 0;

  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmtTime(ms) { var s = Math.floor(ms / 1000), m = Math.floor(s / 60); return m + ':' + ('0' + (s % 60)).slice(-2); }

  /* ---------- cards and slots ---------- */
  function buildCards() {
    for (var id = 0; id < 104; id++) {
      var el = document.createElement('div');
      el.className = 'pc'; el.dataset.id = id; el.style.display = 'none';
      el.innerHTML = '<div class="face"><span class="ix"></span><span class="pip"></span></div><div class="back"></div>';
      cardEls[id] = el; table.appendChild(el);
    }
  }
  function paintFace(el, r, s) {
    var key = r + '-' + s + '-' + deckVer;
    if (el._k === key) return;
    el._k = key;
    var face = el.firstChild, url = deck.faces[r + '-' + s];
    face.className = 'face' + (isRedS(s) ? ' red' : '') + (url ? ' custom' : '');
    face.firstChild.innerHTML = '<b>' + RANK_LABELS[r - 1] + '</b><i>' + SUITS[s] + '</i>';
    face.lastChild.textContent = SUITS[s];
    face.style.backgroundImage = url ? 'url("' + url + '")' : '';
  }
  function slotEl(key) {
    var el = slotEls[key];
    if (!el) { el = document.createElement('div'); el.className = 'slot'; el.dataset.key = key; table.insertBefore(el, table.firstChild); slotEls[key] = el; }
    return el;
  }

  /* ---------- layout and render ---------- */
  function geometry() {
    var W = table.clientWidth, cols = game.cols, vh = window.innerHeight;
    var gap = Math.max(4, Math.min(16, W * 0.014));
    var cw = Math.floor(Math.min(game.fitH ? 190 : 150, (W - (cols - 1) * gap) / cols));
    if (game.fitH) cw = Math.min(cw, Math.max(46, Math.floor(Math.max(300, vh - (table.getBoundingClientRect().top + window.scrollY) - 28) / game.fitH * AR)));
    var ch = Math.round(cw / AR), x0 = Math.max(0, Math.floor((W - (cols * cw + (cols - 1) * gap)) / 2));
    return { W: W, gap: gap, cw: cw, ch: ch, vh: vh, rowGap: Math.max(10, gap * 1.7), col: function (i) { return x0 + i * (cw + gap); } };
  }
  function render() {
    if (!st || !game) return;
    G = geometry();
    if (!G.W) return;
    table.style.setProperty('--cw', G.cw + 'px'); table.style.setProperty('--ch', G.ch + 'px');
    var L = game.layout(st, G), seenSlots = {}, shown = {};
    L.slots.forEach(function (sl) {
      var el = slotEl(sl.key); seenSlots[sl.key] = 1; el._h = sl.h || G.ch;
      el.classList.toggle('tag', sl.cls === 'tag'); el.style.width = sl.w ? sl.w + 'px' : ''; el.classList.toggle('bigbtn', sl.cls === 'bigbtn'); el.style.height = sl.cls === 'bigbtn' ? sl.h + 'px' : '';
      el.style.setProperty('--x', sl.x + 'px'); el.style.setProperty('--y', sl.y + 'px');
      var lb = sl.label || ''; if (el.textContent !== lb) el.textContent = lb;
    });
    Object.keys(slotEls).forEach(function (k) { if (!seenSlots[k]) { slotEls[k].parentNode.removeChild(slotEls[k]); delete slotEls[k]; } });
    L.cards.forEach(function (c) {
      var el = cardEls[c.id]; shown[c.id] = 1;
      paintFace(el, c.r, c.s);
      el.style.setProperty('--x', c.x + 'px'); el.style.setProperty('--y', c.y + 'px'); el.style.setProperty('--z', c.z);
      el.style.display = ''; el.classList.toggle('up', !!c.up);
    });
    cardEls.forEach(function (el, id) { if (!shown[id]) el.style.display = 'none'; });
    table.style.height = L.height + 'px';
    updateChrome();
  }
  function updateChrome() {
    var ex = game.extra(st), sc = { label: 'Score', value: st.score }, mo = { label: 'Moves', value: st.moves };
    if (game.stats) { var gs = game.stats(st); sc = gs.score; mo = gs.moves; ex = gs.extra; }
    $('stScore').textContent = sc.value; $('stScoreLbl').textContent = sc.label;
    $('stMoves').textContent = mo.value; $('stMovesLbl').textContent = mo.label;
    $('stStock').textContent = ex.value; $('stExtraLbl').textContent = ex.label;
    $('stTime').textContent = fmtTime(won ? finalMs : startedAt ? Date.now() - startedAt : 0);
    $('btnUndo').disabled = !hist.length || finishing || !!game.noUndo;
    $('btnFinish').hidden = !(game.canAutoFinish(st) && !won && !finishing);
    cardEls.forEach(function (el, id) { el.classList.toggle('sel', !!(sel && sel.ids.indexOf(id) >= 0)); });
  }
  setInterval(function () { if (st && startedAt && !won) $('stTime').textContent = fmtTime(Date.now() - startedAt); }, 1000);

  /* ---------- moves ---------- */
  function doMove(mv) {
    if (won || over || !game.legal(st, mv)) return false;
    hist.push(st);
    st = game.apply(st, mv);
    if (startedAt === null) startedAt = Date.now();
    CLOG.info('move', { game: gameId, n: st.moves, mv: mv });
    clearHint(); clearSel();
    render();
    afterChange();
    return true;
  }
  /* win or loss check, then let computer players take their turns one at a time */
  var evShown = null, bannerTimer = 0;
  function showBanner(list) {
    var el = $('ruleBanner'); clearTimeout(bannerTimer);
    if (!list.length) return;
    var first = list[0], skin = document.documentElement.getAttribute('data-skin');
    var inner = el.querySelector('.rb-card'); inner.textContent = '';
    var g = document.createElement('div'); g.className = 'rb-glyph'; g.textContent = first.glyph; g.setAttribute('aria-hidden', 'true');
    var t = document.createElement('div'); t.className = 'rb-title';
    if (skin === 'grape') { first.title.split('').forEach(function (ch, i) { var l = document.createElement('span'); l.className = ch === ' ' ? 'rb-sp' : 'rn v' + (i % 5); l.textContent = ch === ' ' ? '\u00a0' : ch; t.appendChild(l); }); }
    else t.textContent = first.title;
    var sub = document.createElement('div'); sub.className = 'rb-sub'; sub.textContent = list.map(function (e, i) { return i ? e.title + ' ' + e.sub : e.sub; }).join('  ·  ');
    inner.appendChild(g); inner.appendChild(t); inner.appendChild(sub);
    el.setAttribute('aria-label', list.map(function (e) { return e.title + ' ' + e.sub; }).join('. '));
    el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
    bannerTimer = setTimeout(function () { el.hidden = true; el.classList.remove('go'); }, reducedMotion ? 1800 : 2100);
  }
  function afterChange() {
    clearTimeout(aiTimer);
    if (game.events && st !== evShown) { evShown = st; showBanner(game.events(st)); }
    if (game.won(st)) { onWin(); return; }
    if (game.over && game.over(st)) { onLose(); return; }
    if (game.status) idleBar();
    if (game.pending && game.pending(st)) {
      aiTimer = setTimeout(function () {
        if (!st || !game.pending(st) || won || over) return;
        st = game.step(st);
        CLOG.info('bot step', { game: gameId, n: st.moves });
        clearHint(); render(); afterChange();
      }, game.aiDelay ? game.aiDelay(st) : 750);
    }
  }
  function onLose() {
    over = true; finalMs = startedAt ? Date.now() - startedAt : 0;
    CLOG.info('game over', { game: gameId, msg: game.overMsg(st) });
    updateChrome(); idleBar();
    $('winTitle').textContent = game.overMsg(st) + '.';
    $('wScore').nextElementSibling.textContent = st.hands ? 'Cards left' : 'Score';
    $('wScore').textContent = st.hands ? st.hands[0].length : st.score; $('wMoves').textContent = st.moves; $('wTime').textContent = fmtTime(finalMs);
    setTimeout(function () { if (over) { $('winOv').classList.remove('trails'); $('winOv').hidden = false; $('winNew').focus(); } }, 900);
  }
  function undo() {
    if (!hist.length || finishing || game.noUndo) return;
    clearTimeout(aiTimer); over = false;
    CLOG.info('undo', { game: gameId });
    st = hist.pop();
    if (game.setOption) st = game.setOption(st, opt);
    won = false; clearCascade(); clearHint(); clearSel();
    $('winOv').hidden = true;
    render();
  }
  function newGame() {
    clearTimeout(aiTimer);
    $('ruleBanner').hidden = true; $('chooseOv').hidden = true; evShown = null;
    CLOG.info('new game', { game: gameId, option: opt, rules: game.rules });
    st = game.newState(opt); hist = []; startedAt = null; won = false; over = false; finalMs = 0; finishing = false;
    $('winTitle').textContent = 'You won!'; $('wScore').nextElementSibling.textContent = 'Score';
    clearCascade(); clearHint(); clearSel(); $('winOv').hidden = true;
    cardEls.forEach(function (el) { el.classList.add('nomove'); });
    render();
    void table.offsetWidth;
    cardEls.forEach(function (el) { el.classList.remove('nomove'); });
    idleBar();
    afterChange();
  }
  function onWin() {
    won = true; finalMs = Date.now() - startedAt;
    CLOG.info('game won', { game: gameId, moves: st.moves, ms: finalMs });
    $('winTitle').textContent = 'You won!'; $('wScore').nextElementSibling.textContent = 'Score';
    idleBar();
    var secs = Math.max(1, Math.round(finalMs / 1000));
    if (secs >= 30) st.score += Math.round(700000 / secs);
    updateChrome();
    $('wScore').textContent = st.score; $('wMoves').textContent = st.moves; $('wTime').textContent = fmtTime(finalMs);
    function show() { if (!won) return; $('winOv').classList.toggle('trails', !!casc); $('winOv').hidden = false; $('winNew').focus(); }
    if (reducedMotion) setTimeout(show, 650); else cascade().then(show);
  }
  function runFinish() {
    if (finishing) return;
    finishing = true; clearHint(); clearSel(); updateChrome();
    var iv = setInterval(function () {
      var mv = game.autoFinish(st);
      if (!mv || won) { clearInterval(iv); finishing = false; updateChrome(); return; }
      finishing = false; doMove(mv); finishing = !won;
    }, 110);
  }
