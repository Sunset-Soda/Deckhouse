/* ===== Klondike ===== */
(function () {
  function isRed(c) { return c.s === 1 || c.s === 2; }
  function deal(rand, draw) {
    var deck = [], i, j;
    for (i = 0; i < 52; i++) deck.push(stdCard(i, false));
    shuffle(deck, rand);
    var tab = [];
    for (i = 0; i < 7; i++) {
      var col = [];
      for (j = 0; j <= i; j++) { var c = deck.pop(); c.up = (j === i); col.push(c); }
      tab.push(col);
    }
    return { tab: tab, found: [[], [], [], []], stock: deck, waste: [], score: 0, moves: 0, draw: draw || 1 };
  }
  function canTab(card, col) {
    if (!col.length) return card.r === 13;
    var t = topOf(col);
    return t.up && isRed(t) !== isRed(card) && t.r === card.r + 1;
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
  function isWon(s) { return s.found.every(function (p) { return p.length === 13; }); }
  function legal(s, mv) {
    var col, card;
    switch (mv.k) {
      case 't2t': col = s.tab[mv.from]; card = col && col[mv.idx]; return !!card && card.up && mv.from !== mv.to && canTab(card, s.tab[mv.to]);
      case 't2f': card = topOf(s.tab[mv.from]); return !!card && card.up && canFound(card, s.found[mv.to]);
      case 'w2t': card = topOf(s.waste); return !!card && canTab(card, s.tab[mv.to]);
      case 'w2f': card = topOf(s.waste); return !!card && canFound(card, s.found[mv.to]);
      case 'f2t': card = topOf(s.found[mv.from]); return !!card && canTab(card, s.tab[mv.to]);
      case 'draw': return s.stock.length > 0;
      case 'recycle': return s.stock.length === 0 && s.waste.length > 0;
    }
    return false;
  }
  function apply(s0, mv) {
    var s = clone(s0), d = 0, c, i;
    function flip(col) { var t = topOf(col); if (t && !t.up) { t.up = true; d += 5; } }
    switch (mv.k) {
      case 't2t': var run = s.tab[mv.from].splice(mv.idx); Array.prototype.push.apply(s.tab[mv.to], run); flip(s.tab[mv.from]); break;
      case 't2f': c = s.tab[mv.from].pop(); s.found[mv.to].push(c); d += 10; flip(s.tab[mv.from]); break;
      case 'w2t': c = s.waste.pop(); s.tab[mv.to].push(c); d += 5; break;
      case 'w2f': c = s.waste.pop(); s.found[mv.to].push(c); d += 10; break;
      case 'f2t': c = s.found[mv.from].pop(); s.tab[mv.to].push(c); d -= 15; break;
      case 'draw': for (i = 0; i < s.draw && s.stock.length; i++) { c = s.stock.pop(); c.up = true; s.waste.push(c); } break;
      case 'recycle': s.stock = s.waste.reverse(); s.stock.forEach(function (x) { x.up = false; }); s.waste = []; d -= (s.draw === 1 ? 100 : 20); break;
    }
    s.score = Math.max(0, s.score + d);
    s.moves += 1;
    return s;
  }
  function sig(s) {
    function ids(a) { return a.map(function (c) { return c.id + (c.up ? 'u' : 'd'); }).join(','); }
    return s.tab.map(ids).join('|') + '#' + s.found.map(ids).join('|') + '#' + ids(s.waste) + '#' + ids(s.stock);
  }
  function canAutoFinish(s) {
    if (s.stock.length || s.waste.length) return false;
    return s.tab.every(function (col) { return col.every(function (c) { return c.up; }); });
  }
  function autoFinishMove(s) {
    for (var c = 0; c < 7; c++) {
      var card = topOf(s.tab[c]);
      if (!card) continue;
      var f = foundTarget(s, card);
      if (f >= 0) return { k: 't2f', from: c, to: f };
    }
    return null;
  }
  function foundRanks(s) { var fr = [0, 0, 0, 0]; s.found.forEach(function (p) { if (p.length) fr[p[0].s] = p.length; }); return fr; }
  function safeToFound(s, card) {
    var fr = foundRanks(s), opp = isRed(card) ? [0, 3] : [1, 2];
    return card.r <= Math.min(fr[opp[0]], fr[opp[1]]) + 2;
  }
  function wasteMoveCount(s) {
    var w = topOf(s.waste); if (!w) return 0;
    var n = foundTarget(s, w) >= 0 ? 1 : 0;
    s.tab.forEach(function (col) { if (canTab(w, col)) n++; });
    return n;
  }
  function foundMoveCount(s) {
    var n = 0;
    s.tab.forEach(function (col) { var c = topOf(col); if (c && c.up && foundTarget(s, c) >= 0) n++; });
    var w = topOf(s.waste); if (w && foundTarget(s, w) >= 0) n++;
    return n;
  }
  function kingWaiting(s) {
    var w = topOf(s.waste);
    if (w && w.r === 13) return true;
    return s.tab.some(function (col) { for (var i = 1; i < col.length; i++) if (col[i].up && col[i].r === 13) return true; return false; });
  }
  function getHints(s, seen) {
    var out = [];
    function consider(mv, score) {
      var ns = apply(s, mv);
      if (seen && seen.has(sig(ns))) return;
      out.push({ mv: mv, score: score });
    }
    var w = topOf(s.waste), f, d, c, i, mv, sc;
    if (w) {
      f = foundTarget(s, w);
      if (f >= 0) consider({ k: 'w2f', to: f }, safeToFound(s, w) ? 100 : 45);
      var emptyDoneW = false;
      for (d = 0; d < 7; d++) {
        if (!canTab(w, s.tab[d])) continue;
        if (!s.tab[d].length) { if (emptyDoneW) continue; emptyDoneW = true; }
        consider({ k: 'w2t', to: d }, w.r === 13 ? 72 : 70);
      }
    }
    for (c = 0; c < 7; c++) {
      var col = s.tab[c], firstUp = 0;
      while (firstUp < col.length && !col[firstUp].up) firstUp++;
      for (i = firstUp; i < col.length; i++) {
        var card = col[i], reveals = i > 0 && !col[i - 1].up;
        if (i === col.length - 1) {
          f = foundTarget(s, card);
          if (f >= 0) consider({ k: 't2f', from: c, to: f }, (safeToFound(s, card) ? 100 : 45) + (reveals ? 15 : 0));
        }
        var emptyDone = false;
        for (d = 0; d < 7; d++) {
          if (d === c || !canTab(card, s.tab[d])) continue;
          if (!s.tab[d].length) { if (emptyDone) continue; emptyDone = true; if (i === 0) continue; }
          mv = { k: 't2t', from: c, idx: i, to: d };
          if (reveals) sc = 90 + firstUp;
          else {
            var ns = apply(s, mv);
            if (i === 0) sc = kingWaiting(s) ? 50 : 25;
            else if (foundMoveCount(ns) > foundMoveCount(s)) sc = 60;
            else if (wasteMoveCount(ns) > wasteMoveCount(s)) sc = 55;
            else continue;
          }
          consider(mv, sc);
        }
      }
    }
    if (s.stock.length) consider({ k: 'draw' }, 20);
    else if (s.waste.length) consider({ k: 'recycle' }, 10);
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }
  function describe(s, mv) {
    var col, card, dest, n;
    switch (mv.k) {
      case 't2t':
        col = s.tab[mv.from]; card = col[mv.idx]; dest = topOf(s.tab[mv.to]); n = col.length - mv.idx;
        return 'Move ' + cardName(card) + (n > 1 ? ' and the ' + (n - 1) + (n > 2 ? ' cards' : ' card') + ' on it' : '') + (dest ? ' onto ' + cardName(dest) : ' to the empty column') + (mv.idx > 0 && !col[mv.idx - 1].up ? ', turning over a hidden card' : '');
      case 't2f': return 'Send ' + cardName(topOf(s.tab[mv.from])) + ' up to the foundation';
      case 'w2f': return 'Send ' + cardName(topOf(s.waste)) + ' from the waste up to the foundation';
      case 'w2t': card = topOf(s.waste); dest = topOf(s.tab[mv.to]); return 'Play ' + cardName(card) + ' from the waste ' + (dest ? 'onto ' + cardName(dest) : 'into the empty column');
      case 'f2t': return 'Move ' + cardName(topOf(s.found[mv.from])) + ' back down to the table';
      case 'draw': return s.draw === 3 ? 'Draw three cards from the stock' : 'Draw a card from the stock';
      case 'recycle': return 'Flip the waste pile back over to reuse the stock';
    }
    return '';
  }
  function loc(s, id) {
    var i, k;
    for (i = 0; i < 7; i++) for (k = 0; k < s.tab[i].length; k++) if (s.tab[i][k].id === id) return { p: 'tab', i: i, idx: k };
    for (i = 0; i < 4; i++) for (k = 0; k < s.found[i].length; k++) if (s.found[i][k].id === id) return { p: 'found', i: i, idx: k };
    for (k = 0; k < s.waste.length; k++) if (s.waste[k].id === id) return { p: 'waste', i: 0, idx: k };
    for (k = 0; k < s.stock.length; k++) if (s.stock[k].id === id) return { p: 'stock', i: 0, idx: k };
    return null;
  }
  function keyOf(l) { return l.p === 'tab' || l.p === 'found' ? l.p + ':' + l.i : l.p; }
  function moveFor(s, ids, destKey) {
    var l = loc(s, ids[0]); if (!l) return null;
    var parts = destKey.split(':'), dp = parts[0], di = +parts[1];
    if (dp === 'tab') {
      if (l.p === 'tab') return { k: 't2t', from: l.i, idx: l.idx, to: di };
      if (l.p === 'waste') return { k: 'w2t', to: di };
      if (l.p === 'found') return { k: 'f2t', from: l.i, to: di };
    }
    if (dp === 'found' && ids.length === 1) {
      if (l.p === 'tab') return { k: 't2f', from: l.i, to: di };
      if (l.p === 'waste') return { k: 'w2f', to: di };
    }
    return null;
  }
  GAMES.klondike = {
    id: 'klondike', title: 'Klondike', cols: 7, liveOption: true,
    tip: 'Drag, or click a card then where it goes. Double-click sends a card to its best spot.',
    option: { key: 'draw', label: 'Cards drawn from the stock', values: [{ v: 1, label: 'Draw 1' }, { v: 3, label: 'Draw 3' }], def: 1 },
    newState: function (o, rand) { return deal(rand, o); },
    setOption: function (s, o) { s.draw = o; return s; },
    layout: function (s, g) {
      var cw = g.cw, ch = g.ch, slots = [], cards = [], i;
      slots.push({ key: 'stock', x: g.col(0), y: 0, label: (!s.stock.length && s.waste.length) ? '↻' : '' });
      slots.push({ key: 'waste', x: g.col(1), y: 0 });
      for (i = 0; i < 4; i++) slots.push({ key: 'found:' + i, x: g.col(3 + i), y: 0, label: 'A' });
      var tabY = ch + g.rowGap;
      s.stock.forEach(function (c, k) { cards.push(placeCard(c, g.col(0), 0, k + 1, false)); });
      var fan = s.draw === 3 ? Math.round(cw * 0.22) : 0, wn = s.waste.length;
      s.waste.forEach(function (c, k) { var depth = wn - 1 - k, off = depth < 3 ? (Math.min(wn, 3) - 1 - depth) * fan : 0; cards.push(placeCard(c, g.col(1) + off, 0, k + 1, true)); });
      s.found.forEach(function (p, f) { p.forEach(function (c, k) { cards.push(placeCard(c, g.col(3 + f), 0, k + 1, true)); }); });
      var limit = Math.max(ch * 3.8, g.vh - 70), maxH = ch;
      s.tab.forEach(function (col, c) {
        var offD = ch * 0.115, offU = ch * 0.27, nat = 0, k;
        for (k = 0; k < col.length - 1; k++) nat += col[k].up ? offU : offD;
        var avail = limit - ch, f = nat > avail ? Math.max(0.42, avail / nat) : 1, y = tabY;
        col.forEach(function (card, idx) { cards.push(placeCard(card, g.col(c), y, idx + 10)); y += (card.up ? offU : offD) * f; });
        var h = col.length ? (y - (col[col.length - 1].up ? offU : offD) * f - tabY) + ch : ch;
        if (h > maxH) maxH = h;
        slots.push({ key: 'tab:' + c, x: g.col(c), y: tabY, h: Math.max(h, ch) });
      });
      return { slots: slots, cards: cards, height: tabY + maxH + 8 };
    },
    where: function (s, id) { var l = loc(s, id); return l ? keyOf(l) : null; },
    grab: function (s, id) {
      var l = loc(s, id); if (!l) return null;
      if (l.p === 'stock') return { stock: true };
      if (l.p === 'tab') { var c = s.tab[l.i][l.idx]; if (!c.up) return null; return { ids: s.tab[l.i].slice(l.idx).map(function (x) { return x.id; }), key: keyOf(l), drag: true }; }
      if (l.p === 'waste') return id === topOf(s.waste).id ? { ids: [id], key: 'waste', drag: true } : null;
      return id === topOf(s.found[l.i]).id ? { ids: [id], key: keyOf(l), drag: true } : null;
    },
    stockMove: function (s) { return s.stock.length ? { k: 'draw' } : s.waste.length ? { k: 'recycle' } : null; },
    moveFor: moveFor,
    auto: function (s, ids) {
      var l = loc(s, ids[0]); if (!l) return null;
      var card = l.p === 'tab' ? s.tab[l.i][l.idx] : l.p === 'waste' ? topOf(s.waste) : l.p === 'found' ? topOf(s.found[l.i]) : null;
      if (!card) return null;
      var isTop = l.p === 'waste' || l.p === 'found' || (l.p === 'tab' && l.idx === s.tab[l.i].length - 1), mv = null, d, f;
      if (isTop && l.p !== 'found') { f = foundTarget(s, card); if (f >= 0) mv = moveFor(s, ids, 'found:' + f); }
      if (!mv) {
        for (var pass = 0; pass < 2 && !mv; pass++) for (d = 0; d < 7 && !mv; d++) {
          var empty = s.tab[d].length === 0;
          if (empty !== (pass === 1)) continue;
          var cand = moveFor(s, ids, 'tab:' + d);
          if (!cand || !legal(s, cand)) continue;
          if (l.p === 'tab' && l.idx === 0 && empty) continue;
          mv = cand;
        }
      }
      return mv;
    },
    legal: legal, apply: apply, sig: sig, won: isWon,
    canAutoFinish: canAutoFinish, autoFinish: autoFinishMove,
    hints: getHints, describe: describe,
    marks: function (s, mv) {
      function id(a) { return a.length ? a[a.length - 1].id : null; }
      var src = [], dst = null, slot = null;
      switch (mv.k) {
        case 't2t': src = s.tab[mv.from].slice(mv.idx).map(function (c) { return c.id; }); dst = id(s.tab[mv.to]); slot = 'tab:' + mv.to; break;
        case 't2f': src = [id(s.tab[mv.from])]; dst = id(s.found[mv.to]); slot = 'found:' + mv.to; break;
        case 'w2t': src = [id(s.waste)]; dst = id(s.tab[mv.to]); slot = 'tab:' + mv.to; break;
        case 'w2f': src = [id(s.waste)]; dst = id(s.found[mv.to]); slot = 'found:' + mv.to; break;
        case 'f2t': src = [id(s.found[mv.from])]; dst = id(s.tab[mv.to]); slot = 'tab:' + mv.to; break;
        case 'draw': src = [id(s.stock)]; break;
        case 'recycle': slot = 'stock'; break;
      }
      return { src: src, dst: dst === null ? [] : [dst], slots: dst === null && slot ? [slot] : [] };
    },
    extra: function (s) { return { label: 'Stock', value: s.stock.length }; },
    cascade: function (s) {
      var out = [];
      for (var f = 3; f >= 0; f--) for (var r = 12; r >= 0; r--) { var c = s.found[f][r]; if (c) out.push({ id: c.id, r: c.r, s: c.s, slot: 'found:' + f }); }
      return out;
    }
  };
})();
