/* ===== Golf: clear seven columns by playing cards one rank above or below the waste card ===== */
(function () {
  function newState(o, rand) {
    var deck = [], i, c;
    for (i = 0; i < 52; i++) deck.push(stdCard(i, true));
    shuffle(deck, rand);
    var cols = [];
    for (c = 0; c < 7; c++) cols.push(deck.splice(0, 5));
    var waste = [deck.pop()];
    return { cols: cols, stock: deck, waste: waste, score: 0, moves: 0 };
  }
  function fits(s, card) { return !!card && Math.abs(card.r - topOf(s.waste).r) === 1; }
  function legal(s, mv) {
    if (mv.k === 'draw') return s.stock.length > 0;
    if (mv.k === 'play') { var col = s.cols[mv.col]; return !!col && fits(s, topOf(col)); }
    return false;
  }
  function apply(s0, mv) {
    var s = clone(s0), c;
    if (mv.k === 'play') { c = s.cols[mv.col].pop(); s.waste.push(c); }
    else { c = s.stock.pop(); c.up = true; s.waste.push(c); }
    s.moves += 1; return s;
  }
  function left(s) { return s.cols.reduce(function (n, c) { return n + c.length; }, 0); }
  function sig(s) { return s.cols.map(function (c) { return c.map(function (x) { return x.id; }).join('.'); }).join('|') + '#' + s.stock.length + '#' + topOf(s.waste).id; }
  function anyPlay(s) { return s.cols.some(function (c) { return fits(s, topOf(c)); }); }
  function chain(s, memo) {
    var k = sig(s), best = 0;
    if (memo[k] !== undefined) return memo[k];
    memo[k] = 0;
    s.cols.forEach(function (c, i) { if (fits(s, topOf(c))) { var v = 1 + chain(apply(s, { k: 'play', col: i }), memo); if (v > best) best = v; } });
    memo[k] = best; return best;
  }
  function getHints(s, seen) {
    var out = [], memo = {};
    s.cols.forEach(function (c, i) {
      if (!fits(s, topOf(c))) return;
      var mv = { k: 'play', col: i }, ns = apply(s, mv);
      if (seen && seen.has(sig(ns))) return;
      out.push({ mv: mv, score: 50 + 10 * chain(ns, memo) + c.length });
    });
    if (s.stock.length) { var d = { k: 'draw' }, nd = apply(s, d); if (!(seen && seen.has(sig(nd)))) out.push({ mv: d, score: 10 }); }
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }
  function colOf(s, id) { for (var i = 0; i < 7; i++) if (s.cols[i].some(function (c) { return c.id === id; })) return i; return -1; }
  GAMES.golf = {
    id: 'golf', title: 'Golf', cols: 7, fitH: 4.9,
    tip: 'Click an uncovered card that is one rank higher or lower than the card on the waste pile (no wrapping, a king ends a run). Click the stock when you are stuck. Clear all seven columns to win.',
    newState: newState,
    layout: function (s, g) {
      var ch = g.ch, slots = [], cards = [], step = ch * 0.3;
      s.cols.forEach(function (col, i) { col.forEach(function (c, k) { cards.push(placeCard(c, g.col(i), k * step, k + 1, true)); }); });
      var y = 4 * step + ch + g.rowGap * 1.4;
      slots.push({ key: 'stock', x: g.col(2), y: y, label: '' });
      slots.push({ key: 'waste', x: g.col(4), y: y });
      s.stock.forEach(function (c, k) { cards.push(placeCard(c, g.col(2), y, k + 1, false)); });
      s.waste.forEach(function (c, k) { cards.push(placeCard(c, g.col(4), y, k + 1, true)); });
      return { slots: slots, cards: cards, height: y + ch + 8 };
    },
    where: function (s, id) { var i = colOf(s, id); return i < 0 ? null : 'c' + i; },
    grab: function (s, id) {
      var i = colOf(s, id);
      if (i >= 0) return topOf(s.cols[i]).id === id ? { ids: [id], key: 'c' + i, drag: false } : { ids: [id], key: 'c' + i, drag: false, covered: true };
      if (s.stock.some(function (c) { return c.id === id; })) return { stock: true };
      return null;
    },
    stockMove: function (s) { return s.stock.length ? { k: 'draw' } : null; },
    tap: function (s, src) {
      if (src.kind === 'stock' || (src.kind === 'slot' && src.key === 'stock')) { return s.stock.length ? { mv: { k: 'draw' } } : {}; }
      if (src.kind !== 'card') return {};
      var i = colOf(s, src.id), mv = { k: 'play', col: i };
      return i >= 0 && topOf(s.cols[i]).id === src.id && legal(s, mv) ? { mv: mv } : { shake: [src.id] };
    },
    legal: legal, apply: apply, sig: sig,
    won: function (s) { return left(s) === 0; },
    over: function (s) { return left(s) > 0 && !s.stock.length && !anyPlay(s); },
    overMsg: function (s) { return 'No moves left with ' + left(s) + (left(s) === 1 ? ' card' : ' cards') + ' still in the columns'; },
    canAutoFinish: function () { return false; }, autoFinish: function () { return null; },
    hints: getHints,
    describe: function (s, mv) { return mv.k === 'draw' ? 'Nothing fits, so turn over the next card from the stock' : 'Play ' + cardName(topOf(s.cols[mv.col])) + ' onto ' + cardName(topOf(s.waste)); },
    marks: function (s, mv) { return mv.k === 'draw' ? { src: s.stock.length ? [topOf(s.stock).id] : [], dst: [], slots: [] } : { src: [topOf(s.cols[mv.col]).id], dst: [], slots: ['waste'] }; },
    stats: function (s) { return { score: { label: 'Cards left', value: left(s) }, moves: { label: 'Moves', value: s.moves }, extra: { label: 'Stock', value: s.stock.length } }; },
    extra: function (s) { return { label: 'Stock', value: s.stock.length }; },
    cascade: function () { var out = []; for (var su = 0; su < 4; su++) for (var r = 13; r >= 1; r--) out.push({ id: su * 13 + r - 1, r: r, s: su, slot: 'waste' }); return out; }
  };
})();
