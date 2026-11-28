/* ===== Spider (two decks, 1, 2 or 4 suits) ===== */
(function () {
  function newState(suits, rand) {
    var deck = [], i;
    for (i = 0; i < 104; i++) {
      var g = Math.floor(i / 13), s = suits === 1 ? 0 : suits === 2 ? g % 2 : g % 4;
      deck.push(mkCard(i, i % 13 + 1, s, false));
    }
    shuffle(deck, rand);
    var tab = [], c, k;
    for (c = 0; c < 10; c++) tab.push([]);
    for (k = 0; k < 54; k++) tab[k % 10].push(deck.pop());
    tab.forEach(function (col) { col[col.length - 1].up = true; });
    return { tab: tab, stock: deck, found: [], score: 500, moves: 0, suits: suits };
  }
  function runStart(col) {
    var i = col.length - 1;
    while (i > 0 && col[i - 1].up && col[i - 1].s === col[i].s && col[i - 1].r === col[i].r + 1) i--;
    return i;
  }
  function hasEmpty(s) { return s.tab.some(function (c) { return !c.length; }); }
  function legal(s, mv) {
    if (mv.k === 'deal') return s.stock.length >= 10 && !hasEmpty(s);
    var col = s.tab[mv.from];
    if (!col || mv.from === mv.to || mv.idx < 0 || mv.idx >= col.length || !col[mv.idx].up || mv.idx < runStart(col)) return false;
    var dest = s.tab[mv.to];
    return !dest.length || topOf(dest).r === col[mv.idx].r + 1;
  }
  function checkComplete(s, c) {
    var col = s.tab[c], n = col.length;
    if (n < 13) return false;
    var run = col.slice(n - 13);
    for (var i = 0; i < 13; i++) if (!run[i].up || run[i].r !== 13 - i || run[i].s !== run[0].s) return false;
    s.found.push(col.splice(n - 13));
    s.score += 100;
    if (col.length) topOf(col).up = true;
    return true;
  }
  function apply(s0, mv) {
    var s = clone(s0), c;
    if (mv.k === 'deal') {
      for (c = 0; c < 10; c++) { var card = s.stock.pop(); card.up = true; s.tab[c].push(card); }
      for (c = 0; c < 10; c++) checkComplete(s, c);
    } else {
      var run = s.tab[mv.from].splice(mv.idx);
      Array.prototype.push.apply(s.tab[mv.to], run);
      var from = s.tab[mv.from];
      if (from.length) topOf(from).up = true;
      checkComplete(s, mv.to);
      s.score = Math.max(0, s.score - 1);
    }
    s.moves += 1;
    return s;
  }
  function sig(s) { return s.tab.map(function (col) { return col.map(function (c) { return c.id + (c.up ? 'u' : 'd'); }).join(','); }).join('|') + '#' + s.stock.length + '#' + s.found.length; }
  /* after a move, does the column it left show a card that can join a same-suit run elsewhere? */
  function exposesJoin(ns, from) {
    var col = ns.tab[from]; if (!col.length) return false;
    var t = topOf(col);
    for (var d = 0; d < 10; d++) { if (d === from || !ns.tab[d].length) continue; var dt = topOf(ns.tab[d]); if (dt.r === t.r + 1 && dt.s === t.s) return true; }
    return false;
  }
  function getHints(s, seen) {
    var out = [], c, d, i;
    function consider(mv, score) {
      var ns = apply(s, mv);
      if (seen && seen.has(sig(ns))) return;
      out.push({ mv: mv, score: score });
    }
    for (c = 0; c < 10; c++) {
      var col = s.tab[c], rs = col.length ? runStart(col) : 0;
      for (i = rs; i < col.length; i++) {
        var card = col[i], reveals = i > 0 && !col[i - 1].up, emptyDone = false;
        for (d = 0; d < 10; d++) {
          if (d === c) continue;
          var dest = s.tab[d];
          if (!dest.length) { if (emptyDone || i === 0) continue; emptyDone = true; }
          else if (topOf(dest).r !== card.r + 1) continue;
          var mv = { k: 'move', from: c, idx: i, to: d }, sc, same = dest.length && topOf(dest).s === card.s;
          var ns = apply(s, mv);
          var splits = i > 0 && col[i - 1].up && col[i - 1].s === card.s && col[i - 1].r === card.r + 1;
          if (ns.found.length > s.found.length) sc = 100;
          else if (splits) continue;
          else if (reveals) sc = 85 + (same ? 5 : 0);
          else if (same) sc = 70 + Math.min(10, col.length - i);
          else if (exposesJoin(ns, c)) sc = dest.length ? 40 : 30;
          else continue;
          consider(mv, sc);
        }
      }
    }
    if (legal(s, { k: 'deal' })) consider({ k: 'deal' }, 15);
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }
  function describe(s, mv) {
    if (mv.k === 'deal') return hasEmpty(s) ? 'Fill every empty column first' : 'Deal a new row of ten cards from the stock';
    var col = s.tab[mv.from], card = col[mv.idx], dest = topOf(s.tab[mv.to]), n = col.length - mv.idx;
    return 'Move ' + cardName(card) + (n > 1 ? ' and the ' + (n - 1) + (n > 2 ? ' cards' : ' card') + ' on it' : '') + (dest ? ' onto ' + cardName(dest) : ' to the empty column') + (mv.idx > 0 && !col[mv.idx - 1].up ? ', turning over a hidden card' : '');
  }
  function loc(s, id) {
    var i, k;
    for (i = 0; i < 10; i++) for (k = 0; k < s.tab[i].length; k++) if (s.tab[i][k].id === id) return { p: 'tab', i: i, idx: k };
    for (k = 0; k < s.stock.length; k++) if (s.stock[k].id === id) return { p: 'stock', i: 0, idx: k };
    return null;
  }
  function moveFor(s, ids, destKey) {
    var l = loc(s, ids[0]); if (!l || l.p !== 'tab') return null;
    var parts = destKey.split(':'); if (parts[0] !== 'tab') return null;
    return { k: 'move', from: l.i, idx: l.idx, to: +parts[1] };
  }
  GAMES.spider = {
    id: 'spider', title: 'Spider', cols: 10,
    tip: 'Build runs down in the same suit. Complete K to A in one suit to clear it. Click the stock to deal a row (every column needs a card first).',
    option: { key: 'suits', label: 'Suits', values: [{ v: 1, label: '1 suit' }, { v: 2, label: '2 suits' }, { v: 4, label: '4 suits' }], def: 1 },
    newState: newState,
    layout: function (s, g) {
      var ch = g.ch, slots = [], cards = [], i;
      slots.push({ key: 'stock', x: g.col(0), y: 0, label: '' });
      for (i = 0; i < 8; i++) slots.push({ key: 'found:' + i, x: g.col(2 + i), y: 0, label: i < 8 ? 'K' : '' });
      s.stock.forEach(function (c, k) { var pile = Math.floor(k / 10); cards.push(placeCard(c, g.col(0) + pile * Math.round(g.cw * 0.16), 0, k + 1, false)); });
      s.found.forEach(function (run, f) { run.forEach(function (c, k) { cards.push(placeCard(c, g.col(2 + f), 0, k + 1, true)); }); });
      var tabY = ch + g.rowGap, limit = Math.max(ch * 3.8, g.vh - 70), maxH = ch;
      s.tab.forEach(function (col, c) {
        var offD = ch * 0.1, offU = ch * 0.24, nat = 0, k;
        for (k = 0; k < col.length - 1; k++) nat += col[k].up ? offU : offD;
        var avail = limit - ch, f = nat > avail ? Math.max(0.35, avail / nat) : 1, y = tabY;
        col.forEach(function (card, idx) { cards.push(placeCard(card, g.col(c), y, idx + 10)); y += (card.up ? offU : offD) * f; });
        var h = col.length ? (y - (col[col.length - 1].up ? offU : offD) * f - tabY) + ch : ch;
        if (h > maxH) maxH = h;
        slots.push({ key: 'tab:' + c, x: g.col(c), y: tabY, h: Math.max(h, ch) });
      });
      return { slots: slots, cards: cards, height: tabY + maxH + 8 };
    },
    where: function (s, id) { var l = loc(s, id); return l ? (l.p === 'tab' ? 'tab:' + l.i : 'stock') : null; },
    grab: function (s, id) {
      var l = loc(s, id); if (!l) return null;
      if (l.p === 'stock') return { stock: true };
      var col = s.tab[l.i]; if (!col[l.idx].up || l.idx < runStart(col)) return null;
      return { ids: col.slice(l.idx).map(function (x) { return x.id; }), key: 'tab:' + l.i, drag: true };
    },
    stockMove: function (s) { return s.stock.length >= 10 ? { k: 'deal' } : null; },
    moveFor: moveFor,
    auto: function (s, ids) {
      var l = loc(s, ids[0]); if (!l || l.p !== 'tab') return null;
      var card = s.tab[l.i][l.idx], best = null, bs = -1, d;
      for (d = 0; d < 10; d++) {
        if (d === l.i) continue;
        var mv = { k: 'move', from: l.i, idx: l.idx, to: d }; if (!legal(s, mv)) continue;
        var dest = s.tab[d], sc = dest.length ? (topOf(dest).s === card.s ? 3 : 2) : (l.idx === 0 ? -1 : 1);
        if (sc > bs && sc >= 0) { bs = sc; best = mv; }
      }
      return best;
    },
    legal: legal, apply: apply, sig: sig,
    won: function (s) { return s.found.length === 8; },
    canAutoFinish: function () { return false }, autoFinish: function () { return null; },
    hints: getHints, describe: describe,
    marks: function (s, mv) {
      function id(a) { return a.length ? a[a.length - 1].id : null; }
      if (mv.k === 'deal') return { src: s.stock.length ? [id(s.stock)] : [], dst: [], slots: [] };
      var dst = id(s.tab[mv.to]);
      return { src: s.tab[mv.from].slice(mv.idx).map(function (c) { return c.id; }), dst: dst === null ? [] : [dst], slots: dst === null ? ['tab:' + mv.to] : [] };
    },
    extra: function (s) { return { label: 'Deals left', value: Math.floor(s.stock.length / 10) }; },
    cascade: function (s) {
      var out = [];
      for (var f = s.found.length - 1; f >= 0; f--) s.found[f].forEach(function (c) { out.push({ id: c.id, r: c.r, s: c.s, slot: 'found:' + f }); });
      return out;
    }
  };
})();
