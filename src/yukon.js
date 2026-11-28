/* ===== Yukon: Klondike-style build, but any face-up card can be moved together with the cards on top of it ===== */
(function () {
  function red(c) { return c.s === 1 || c.s === 2; }
  function newState(o, rand) {
    var deck = [], i, j, tab = [];
    for (i = 0; i < 52; i++) deck.push(stdCard(i, false));
    shuffle(deck, rand);
    for (i = 0; i < 7; i++) {
      var col = [];
      for (j = 0; j < i; j++) { var d = deck.pop(); d.up = false; col.push(d); }
      for (j = 0; j < (i === 0 ? 1 : 5); j++) { var u = deck.pop(); u.up = true; col.push(u); }
      tab.push(col);
    }
    return { tab: tab, found: [[], [], [], []], score: 0, moves: 0 };
  }
  function canTab(card, col) {
    if (!col.length) return card.r === 13;
    var t = topOf(col); return t.up && red(t) !== red(card) && t.r === card.r + 1;
  }
  function canFound(card, pile) { return pile.length ? topOf(pile).s === card.s && topOf(pile).r === card.r - 1 : card.r === 1; }
  function foundTarget(s, card) {
    var i;
    for (i = 0; i < 4; i++) if (s.found[i].length && canFound(card, s.found[i])) return i;
    if (card.r === 1) for (i = 0; i < 4; i++) if (!s.found[i].length) return i;
    return -1;
  }
  function legal(s, mv) {
    var card;
    if (mv.k === 't2t') { card = s.tab[mv.from] && s.tab[mv.from][mv.idx]; return !!card && card.up && mv.from !== mv.to && canTab(card, s.tab[mv.to]); }
    if (mv.k === 't2f') { card = s.tab[mv.from] && topOf(s.tab[mv.from]); return !!card && card.up && canFound(card, s.found[mv.to]); }
    return false;
  }
  function apply(s0, mv) {
    var s = clone(s0), d = 0;
    function flip(col) { var t = topOf(col); if (t && !t.up) { t.up = true; d += 5; } }
    if (mv.k === 't2t') { Array.prototype.push.apply(s.tab[mv.to], s.tab[mv.from].splice(mv.idx)); flip(s.tab[mv.from]); }
    else { s.found[mv.to].push(s.tab[mv.from].pop()); d += 10; flip(s.tab[mv.from]); }
    s.score = Math.max(0, s.score + d); s.moves += 1; return s;
  }
  function won(s) { return s.found.every(function (p) { return p.length === 13; }); }
  function sig(s) {
    function ids(a) { return a.map(function (c) { return c.id + (c.up ? 'u' : 'd'); }).join(','); }
    return s.tab.map(ids).join('|') + '#' + s.found.map(ids).join('|');
  }
  function foundMoves(s) {
    var n = 0; s.tab.forEach(function (c) { var t = topOf(c); if (t && t.up && foundTarget(s, t) >= 0) n++; }); return n;
  }
  function revealCount(s) {
    var n = 0;
    s.tab.forEach(function (col, c) {
      var i = 0; while (i < col.length && !col[i].up) i++;
      if (i === 0 || i >= col.length) return;
      var card = col[i], ok = (i === col.length - 1 && foundTarget(s, card) >= 0);
      for (var d = 0; d < 7 && !ok; d++) if (d !== c && s.tab[d].length && canTab(card, s.tab[d])) ok = true;
      if (ok) n++;
    });
    return n;
  }
  function safe(s, card) {
    var fr = [0, 0, 0, 0]; s.found.forEach(function (p) { if (p.length) fr[p[0].s] = p.length; });
    var opp = red(card) ? [0, 3] : [1, 2];
    return card.r <= Math.min(fr[opp[0]], fr[opp[1]]) + 2;
  }
  function getHints(s, seen) {
    var out = [], c, i, d, f;
    function consider(mv, score) { var ns = apply(s, mv); if (seen && seen.has(sig(ns))) return; out.push({ mv: mv, score: score }); }
    for (c = 0; c < 7; c++) {
      var col = s.tab[c], first = 0;
      while (first < col.length && !col[first].up) first++;
      for (i = first; i < col.length; i++) {
        var card = col[i], reveals = i > 0 && !col[i - 1].up, emptyDone = false;
        if (i === col.length - 1) { f = foundTarget(s, card); if (f >= 0) consider({ k: 't2f', from: c, to: f }, (safe(s, card) ? 100 : 45) + (reveals ? 15 : 0)); }
        for (d = 0; d < 7; d++) {
          if (d === c || !canTab(card, s.tab[d])) continue;
          if (!s.tab[d].length) { if (emptyDone || i === 0) continue; emptyDone = true; }
          var mv = { k: 't2t', from: c, idx: i, to: d }, sc;
          if (reveals) sc = 90 + first;
          else {
            var ns = apply(s, mv), gain = 12 * (revealCount(ns) - revealCount(s)) + 10 * (foundMoves(ns) - foundMoves(s));
            if (gain > 0) sc = 40 + gain;
            else if (!s.tab[d].length && card.r === 13 && i > 0) sc = 30;
            else if (card.r === 13 && !s.tab[d].length) continue;
            else sc = 2;
          }
          consider(mv, sc);
        }
      }
    }
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }
  function loc(s, id) {
    var i, k;
    for (i = 0; i < 7; i++) for (k = 0; k < s.tab[i].length; k++) if (s.tab[i][k].id === id) return { p: 'tab', i: i, idx: k };
    for (i = 0; i < 4; i++) for (k = 0; k < s.found[i].length; k++) if (s.found[i][k].id === id) return { p: 'found', i: i, idx: k };
    return null;
  }
  function moveFor(s, ids, key) {
    var l = loc(s, ids[0]); if (!l || l.p !== 'tab') return null;
    var parts = key.split(':'), di = +parts[1];
    if (parts[0] === 'tab') return { k: 't2t', from: l.i, idx: l.idx, to: di };
    if (parts[0] === 'found' && ids.length === 1) return { k: 't2f', from: l.i, to: di };
    return null;
  }
  function autoFinishMove(s) {
    for (var c = 0; c < 7; c++) { var t = topOf(s.tab[c]); if (t) { var f = foundTarget(s, t); if (f >= 0) return { k: 't2f', from: c, to: f }; } }
    return null;
  }
  GAMES.yukon = {
    id: 'yukon', title: 'Yukon', cols: 7,
    tip: 'Like Klondike with no stock: build down in alternating colours, and move any face-up card together with everything on top of it. Only kings fill empty columns. Double-click sends a card up.',
    newState: newState,
    layout: function (s, g) {
      var cw = g.cw, ch = g.ch, slots = [], cards = [], i;
      for (i = 0; i < 4; i++) slots.push({ key: 'found:' + i, x: g.col(3 + i), y: 0, label: 'A' });
      var tabY = ch + g.rowGap, limit = Math.max(ch * 3.8, g.vh - 70), maxH = ch;
      s.found.forEach(function (p, f) { p.forEach(function (c, k) { cards.push(placeCard(c, g.col(3 + f), 0, k + 1, true)); }); });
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
    where: function (s, id) { var l = loc(s, id); return l ? (l.p === 'tab' ? 'tab:' + l.i : 'found:' + l.i) : null; },
    grab: function (s, id) {
      var l = loc(s, id); if (!l || l.p !== 'tab') return null;
      var c = s.tab[l.i][l.idx]; if (!c.up) return null;
      return { ids: s.tab[l.i].slice(l.idx).map(function (x) { return x.id; }), key: 'tab:' + l.i, drag: true };
    },
    moveFor: moveFor,
    auto: function (s, ids) {
      var l = loc(s, ids[0]); if (!l || l.p !== 'tab') return null;
      var card = s.tab[l.i][l.idx], mv = null, d, f;
      if (l.idx === s.tab[l.i].length - 1) { f = foundTarget(s, card); if (f >= 0) return { k: 't2f', from: l.i, to: f }; }
      for (var pass = 0; pass < 2 && !mv; pass++) for (d = 0; d < 7 && !mv; d++) {
        if ((s.tab[d].length === 0) !== (pass === 1)) continue;
        var cand = { k: 't2t', from: l.i, idx: l.idx, to: d };
        if (!legal(s, cand) || (pass === 1 && l.idx === 0)) continue;
        mv = cand;
      }
      return mv;
    },
    legal: legal, apply: apply, sig: sig, won: won,
    canAutoFinish: function (s) { return s.tab.every(function (c) { return c.every(function (x) { return x.up; }); }) && !!autoFinishMove(s); },
    autoFinish: autoFinishMove,
    hints: getHints,
    describe: function (s, mv) {
      if (mv.k === 't2f') return 'Send ' + cardName(topOf(s.tab[mv.from])) + ' up to the foundation';
      var col = s.tab[mv.from], card = col[mv.idx], dest = topOf(s.tab[mv.to]), n = col.length - mv.idx;
      return 'Move ' + cardName(card) + (n > 1 ? ' and the ' + (n - 1) + (n > 2 ? ' cards' : ' card') + ' on it' : '') + (dest ? ' onto ' + cardName(dest) : ' to the empty column') + (mv.idx > 0 && !col[mv.idx - 1].up ? ', turning over a hidden card' : '');
    },
    marks: function (s, mv) {
      if (mv.k === 't2f') { var fp = s.found[mv.to]; return { src: [topOf(s.tab[mv.from]).id], dst: fp.length ? [topOf(fp).id] : [], slots: fp.length ? [] : ['found:' + mv.to] }; }
      var d = topOf(s.tab[mv.to]);
      return { src: s.tab[mv.from].slice(mv.idx).map(function (c) { return c.id; }), dst: d ? [d.id] : [], slots: d ? [] : ['tab:' + mv.to] };
    },
    extra: function (s) { return { label: 'Foundation', value: s.found.reduce(function (n, p) { return n + p.length; }, 0) }; },
    cascade: function (s) { var out = []; for (var f = 3; f >= 0; f--) for (var r = 12; r >= 0; r--) { var c = s.found[f][r]; if (c) out.push({ id: c.id, r: c.r, s: c.s, slot: 'found:' + f }); } return out; }
  };
})();
