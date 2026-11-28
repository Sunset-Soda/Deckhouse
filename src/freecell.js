/* ===== FreeCell ===== */
(function () {
  function isRed(c) { return c.s === 1 || c.s === 2; }
  function newState(o, rand) {
    var deck = [], i;
    for (i = 0; i < 52; i++) deck.push(stdCard(i, true));
    shuffle(deck, rand);
    var tab = [[], [], [], [], [], [], [], []];
    deck.forEach(function (c, k) { tab[k % 8].push(c); });
    return { tab: tab, cells: [null, null, null, null], found: [[], [], [], []], score: 0, moves: 0 };
  }
  function canTab(card, col) {
    if (!col.length) return true;
    var t = topOf(col);
    return isRed(t) !== isRed(card) && t.r === card.r + 1;
  }
  function canFound(card, pile) {
    if (!pile.length) return card.r === 1;
    var t = topOf(pile);
    return t.s === card.s && t.r === card.r - 1;
  }
  function foundTarget(s, card) {
    var i;
    for (i = 0; i < 4; i++) if (s.found[i].length && canFound(card, s.found[i])) return i;
    if (card.r === 1) for (i = 0; i < 4; i++) if (!s.found[i].length) return i;
    return -1;
  }
  function seqStart(col) {
    var i = col.length - 1;
    while (i > 0 && isRed(col[i - 1]) !== isRed(col[i]) && col[i - 1].r === col[i].r + 1) i--;
    return i;
  }
  function freeCells(s) { return s.cells.filter(function (c) { return !c; }).length; }
  function emptyCols(s) { return s.tab.filter(function (c) { return !c.length; }).length; }
  function maxMove(s, destEmpty) { return (freeCells(s) + 1) * Math.pow(2, emptyCols(s) - (destEmpty ? 1 : 0)); }
  function isWon(s) { return s.found.every(function (p) { return p.length === 13; }); }
  function legal(s, mv) {
    var col, card;
    switch (mv.k) {
      case 't2t':
        col = s.tab[mv.from]; if (!col || mv.from === mv.to || mv.idx < 0 || mv.idx >= col.length || mv.idx < seqStart(col)) return false;
        card = col[mv.idx];
        return canTab(card, s.tab[mv.to]) && col.length - mv.idx <= maxMove(s, s.tab[mv.to].length === 0);
      case 't2c': return s.tab[mv.from].length > 0 && s.cells[mv.to] === null;
      case 'c2t': card = s.cells[mv.from]; return !!card && canTab(card, s.tab[mv.to]);
      case 't2f': card = topOf(s.tab[mv.from]); return !!card && canFound(card, s.found[mv.to]);
      case 'c2f': card = s.cells[mv.from]; return !!card && canFound(card, s.found[mv.to]);
    }
    return false;
  }
  function apply(s0, mv) {
    var s = clone(s0), c;
    switch (mv.k) {
      case 't2t': var run = s.tab[mv.from].splice(mv.idx); Array.prototype.push.apply(s.tab[mv.to], run); break;
      case 't2c': s.cells[mv.to] = s.tab[mv.from].pop(); break;
      case 'c2t': c = s.cells[mv.from]; s.cells[mv.from] = null; s.tab[mv.to].push(c); break;
      case 't2f': c = s.tab[mv.from].pop(); s.found[mv.to].push(c); s.score += 10; break;
      case 'c2f': c = s.cells[mv.from]; s.cells[mv.from] = null; s.found[mv.to].push(c); s.score += 10; break;
    }
    s.moves += 1;
    return s;
  }
  function sig(s) {
    function ids(a) { return a.map(function (c) { return c.id; }).join(','); }
    var cells = s.cells.filter(Boolean).map(function (c) { return c.id; }).sort(function (a, b) { return a - b; }).join(',');
    return s.tab.map(ids).join('|') + '#' + s.found.map(function (p) { return p.length; }).join(',') + '#' + cells;
  }
  function canAutoFinish(s) {
    if (isWon(s)) return false;
    return s.tab.every(function (col) { for (var i = 1; i < col.length; i++) if (col[i].r >= col[i - 1].r) return false; return true; });
  }
  function autoFinish(s) {
    var i, c, f;
    for (i = 0; i < 4; i++) { c = s.cells[i]; if (c) { f = foundTarget(s, c); if (f >= 0) return { k: 'c2f', from: i, to: f }; } }
    for (i = 0; i < 8; i++) { c = topOf(s.tab[i]); if (c) { f = foundTarget(s, c); if (f >= 0) return { k: 't2f', from: i, to: f }; } }
    return null;
  }
  function evalState(s) {
    var v = 0, i, k;
    s.found.forEach(function (p) { v += p.length * 10; });
    v += emptyCols(s) * 5 + freeCells(s) * 2;
    s.tab.forEach(function (col) { for (k = 1; k < col.length; k++) if (isRed(col[k - 1]) !== isRed(col[k]) && col[k - 1].r === col[k].r + 1) v += 1; });
    return v;
  }
  function firstEmptyCell(s) { for (var i = 0; i < 4; i++) if (!s.cells[i]) return i; return -1; }
  function getHints(s, seen) {
    var out = [], base = evalState(s), c, d, i;
    function consider(mv) {
      if (!legal(s, mv)) return;
      var ns = apply(s, mv);
      if (seen && seen.has(sig(ns))) return;
      var delta = evalState(ns) - base;
      if (mv.k === 't2c' && delta < -2.5) return;
      out.push({ mv: mv, score: delta });
    }
    for (c = 0; c < 8; c++) {
      var col = s.tab[c], st0 = col.length ? seqStart(col) : 0;
      if (col.length) { for (d = 0; d < 4; d++) consider({ k: 't2f', from: c, to: d }); }
      var emptyDone = false;
      for (i = st0; i < col.length; i++) {
        for (d = 0; d < 8; d++) {
          if (d === c) continue;
          if (!s.tab[d].length) { if (emptyDone) continue; if (i === 0) continue; emptyDone = true; }
          consider({ k: 't2t', from: c, idx: i, to: d });
        }
      }
      var ec = firstEmptyCell(s);
      if (col.length && ec >= 0) consider({ k: 't2c', from: c, to: ec });
    }
    var emptyDone2 = false;
    for (i = 0; i < 4; i++) {
      if (!s.cells[i]) continue;
      for (d = 0; d < 4; d++) consider({ k: 'c2f', from: i, to: d });
      emptyDone2 = false;
      for (d = 0; d < 8; d++) { if (!s.tab[d].length) { if (emptyDone2) continue; emptyDone2 = true; } consider({ k: 'c2t', from: i, to: d }); }
    }
    out.sort(function (a, b) { return b.score - a.score; });
    return out.slice(0, 8);
  }
  function describe(s, mv) {
    var col, card, dest, n;
    switch (mv.k) {
      case 't2t': col = s.tab[mv.from]; card = col[mv.idx]; dest = topOf(s.tab[mv.to]); n = col.length - mv.idx;
        return 'Move ' + cardName(card) + (n > 1 ? ' and the ' + (n - 1) + (n > 2 ? ' cards' : ' card') + ' on it' : '') + (dest ? ' onto ' + cardName(dest) : ' to the empty column');
      case 't2c': return 'Park ' + cardName(topOf(s.tab[mv.from])) + ' in a free cell';
      case 'c2t': dest = topOf(s.tab[mv.to]); return 'Move ' + cardName(s.cells[mv.from]) + ' from the free cell ' + (dest ? 'onto ' + cardName(dest) : 'into the empty column');
      case 't2f': return 'Send ' + cardName(topOf(s.tab[mv.from])) + ' up to the foundation';
      case 'c2f': return 'Send ' + cardName(s.cells[mv.from]) + ' from the free cell up to the foundation';
    }
    return '';
  }
  function loc(s, id) {
    var i, k;
    for (i = 0; i < 8; i++) for (k = 0; k < s.tab[i].length; k++) if (s.tab[i][k].id === id) return { p: 'tab', i: i, idx: k };
    for (i = 0; i < 4; i++) if (s.cells[i] && s.cells[i].id === id) return { p: 'cell', i: i, idx: 0 };
    for (i = 0; i < 4; i++) for (k = 0; k < s.found[i].length; k++) if (s.found[i][k].id === id) return { p: 'found', i: i, idx: k };
    return null;
  }
  function moveFor(s, ids, destKey) {
    var l = loc(s, ids[0]); if (!l) return null;
    var parts = destKey.split(':'), dp = parts[0], di = +parts[1];
    if (dp === 'tab') { if (l.p === 'tab') return { k: 't2t', from: l.i, idx: l.idx, to: di }; if (l.p === 'cell') return { k: 'c2t', from: l.i, to: di }; }
    if (dp === 'found' && ids.length === 1) { if (l.p === 'tab') return { k: 't2f', from: l.i, to: di }; if (l.p === 'cell') return { k: 'c2f', from: l.i, to: di }; }
    if (dp === 'cell' && ids.length === 1 && l.p === 'tab') return { k: 't2c', from: l.i, to: di };
    return null;
  }
  GAMES.freecell = {
    id: 'freecell', title: 'FreeCell', cols: 8,
    tip: 'Drag, or click a card then where it goes. Double-click sends a card to the foundation, a column, or a free cell.',
    newState: newState,
    layout: function (s, g) {
      var ch = g.ch, slots = [], cards = [], i, tabY = ch + g.rowGap;
      for (i = 0; i < 4; i++) slots.push({ key: 'cell:' + i, x: g.col(i), y: 0 });
      for (i = 0; i < 4; i++) slots.push({ key: 'found:' + i, x: g.col(4 + i), y: 0, label: 'A' });
      s.cells.forEach(function (c, k) { if (c) cards.push(placeCard(c, g.col(k), 0, 1, true)); });
      s.found.forEach(function (p, f) { p.forEach(function (c, k) { cards.push(placeCard(c, g.col(4 + f), 0, k + 1, true)); }); });
      var limit = Math.max(ch * 3.8, g.vh - 70), maxH = ch;
      s.tab.forEach(function (col, c) {
        var off = ch * 0.27, nat = Math.max(0, col.length - 1) * off, avail = limit - ch, f = nat > avail ? Math.max(0.4, avail / nat) : 1, y = tabY;
        col.forEach(function (card, idx) { cards.push(placeCard(card, g.col(c), y, idx + 10, true)); y += off * f; });
        var h = col.length ? (y - off * f - tabY) + ch : ch;
        if (h > maxH) maxH = h;
        slots.push({ key: 'tab:' + c, x: g.col(c), y: tabY, h: Math.max(h, ch) });
      });
      return { slots: slots, cards: cards, height: tabY + maxH + 8 };
    },
    where: function (s, id) { var l = loc(s, id); return l ? (l.p === 'tab' || l.p === 'cell' || l.p === 'found' ? l.p + ':' + l.i : null) : null; },
    grab: function (s, id) {
      var l = loc(s, id); if (!l) return null;
      if (l.p === 'tab') { if (l.idx < seqStart(s.tab[l.i])) return null; return { ids: s.tab[l.i].slice(l.idx).map(function (x) { return x.id; }), key: 'tab:' + l.i, drag: true }; }
      if (l.p === 'cell') return { ids: [id], key: 'cell:' + l.i, drag: true };
      return null;
    },
    moveFor: moveFor,
    auto: function (s, ids) {
      var l = loc(s, ids[0]); if (!l) return null;
      var card = l.p === 'tab' ? s.tab[l.i][l.idx] : s.cells[l.i], d, f, cand;
      if (ids.length === 1) { f = foundTarget(s, card); if (f >= 0) { cand = moveFor(s, ids, 'found:' + f); if (cand && legal(s, cand)) return cand; } }
      for (d = 0; d < 8; d++) { if (!s.tab[d].length) continue; cand = moveFor(s, ids, 'tab:' + d); if (cand && legal(s, cand)) return cand; }
      for (d = 0; d < 8; d++) { if (s.tab[d].length) continue; if (l.p === 'tab' && l.idx === 0) break; cand = moveFor(s, ids, 'tab:' + d); if (cand && legal(s, cand)) return cand; }
      if (l.p === 'tab' && ids.length === 1) { d = firstEmptyCell(s); if (d >= 0) return { k: 't2c', from: l.i, to: d }; }
      return null;
    },
    legal: legal, apply: apply, sig: sig, won: isWon, canAutoFinish: canAutoFinish, autoFinish: autoFinish,
    hints: getHints, describe: describe,
    marks: function (s, mv) {
      function id(a) { return a.length ? a[a.length - 1].id : null; }
      var src = [], dst = null, slot = null;
      switch (mv.k) {
        case 't2t': src = s.tab[mv.from].slice(mv.idx).map(function (c) { return c.id; }); dst = id(s.tab[mv.to]); slot = 'tab:' + mv.to; break;
        case 't2c': src = [id(s.tab[mv.from])]; slot = 'cell:' + mv.to; break;
        case 'c2t': src = [s.cells[mv.from].id]; dst = id(s.tab[mv.to]); slot = 'tab:' + mv.to; break;
        case 't2f': src = [id(s.tab[mv.from])]; dst = id(s.found[mv.to]); slot = 'found:' + mv.to; break;
        case 'c2f': src = [s.cells[mv.from].id]; dst = id(s.found[mv.to]); slot = 'found:' + mv.to; break;
      }
      return { src: src, dst: dst === null ? [] : [dst], slots: dst === null && slot ? [slot] : [] };
    },
    extra: function (s) { return { label: 'Free cells', value: freeCells(s) }; },
    cascade: function (s) {
      var out = [];
      for (var f = 3; f >= 0; f--) for (var r = 12; r >= 0; r--) { var c = s.found[f][r]; if (c) out.push({ id: c.id, r: c.r, s: c.s, slot: 'found:' + f }); }
      return out;
    }
  };
})();
