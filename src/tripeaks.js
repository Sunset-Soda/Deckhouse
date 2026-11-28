/* ===== TriPeaks: clear three peaks by playing cards one rank above or below the waste card ===== */
(function () {
  var X = [[1.5, 4.5, 7.5], [1, 2, 4, 5, 7, 8], [0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]];
  var START = [0, 3, 9, 18], ROW = [], POS = [], KIDS = [], i, r, p;
  for (r = 0; r < 4; r++) for (p = 0; p < X[r].length; p++) { ROW[START[r] + p] = r; POS[START[r] + p] = p; }
  for (i = 0; i < 28; i++) {
    KIDS[i] = [];
    if (ROW[i] < 3) {
      var x = X[ROW[i]][POS[i]], nr = ROW[i] + 1;
      for (p = 0; p < X[nr].length; p++) if (Math.abs(X[nr][p] - x) === 0.5) KIDS[i].push(START[nr] + p);
    }
  }
  function newState(o, rand) {
    var deck = [], k;
    for (k = 0; k < 52; k++) deck.push(stdCard(k, false));
    shuffle(deck, rand);
    var pk = deck.splice(0, 28);
    for (k = 18; k < 28; k++) pk[k].up = true;
    var w = deck.pop(); w.up = true;
    return { pk: pk, stock: deck, waste: [w], streak: 0, score: 0, moves: 0 };
  }
  function exposed(s, i) { if (!s.pk[i]) return false; return KIDS[i].every(function (j) { return !s.pk[j]; }); }
  function adj(a, b) { var d = Math.abs(a - b); return d === 1 || d === 12; }
  function legal(s, mv) {
    if (mv.k === 'draw') return s.stock.length > 0;
    return mv.k === 'play' && exposed(s, mv.i) && s.waste.length > 0 && adj(s.pk[mv.i].r, topOf(s.waste).r);
  }
  function apply(s0, mv) {
    var s = clone(s0);
    if (mv.k === 'draw') { var c = s.stock.pop(); c.up = true; s.waste.push(c); s.streak = 0; }
    else {
      var card = s.pk[mv.i]; s.pk[mv.i] = null; s.waste.push(card); s.streak++;
      s.score += 10 * s.streak;
      for (var j = 0; j < 28; j++) if (s.pk[j] && !s.pk[j].up && exposed(s, j)) s.pk[j].up = true;
      for (var pe = 0; pe < 3; pe++) if (!s.pk[pe] && !s._pk) { /* peak bonus applied below */ }
      if (!s.pk[mv.i] && ROW[mv.i] === 0) s.score += 100;
    }
    s.moves += 1;
    return s;
  }
  function sig(s) { return s.pk.map(function (c) { return c ? c.id : '-'; }).join(',') + '#' + s.stock.length + '#' + topOf(s.waste).id; }
  function won(s) { return s.pk.every(function (c) { return !c; }); }
  /* longest chain of plays that needs no stock card (the stock is face down, so a hint may not peek at it) */
  function chain(rem, top, budget) {
    var best = 0, nodes = { n: 0 };
    function ex(i) { if (rem[i]) return false; return true; }
    function exposedR(j) { return !rem[j] ? KIDS[j].every(function (k) { return rem[k]; }) : false; }
    function dfs(topRank, depth) {
      if (depth > best) best = depth;
      if (nodes.n++ > budget) return;
      for (var j = 0; j < 28; j++) {
        if (exposedR(j) && adj(rank[j], topRank)) { rem[j] = true; dfs(rank[j], depth + 1); rem[j] = false; }
      }
    }
    var rank = chain.rank;
    dfs(top, 0);
    return best;
  }
  function getHints(s, seen) {
    var out = [], j;
    chain.rank = s.pk.map(function (c) { return c ? c.r : 0; });
    var wt = topOf(s.waste).r;
    for (j = 0; j < 28; j++) {
      if (!legal(s, { k: 'play', i: j })) continue;
      var rem = s.pk.map(function (c) { return !c; });
      rem[j] = true;
      var len = 1 + chain(rem, s.pk[j].r, 4000), mv = { k: 'play', i: j };
      var ns = apply(s, mv); if (seen && seen.has(sig(ns))) continue;
      out.push({ mv: mv, score: 40 + len * 5 + KIDS.filter(function (k) { return k.indexOf(j) >= 0; }).length });
    }
    if (s.stock.length) { var d = { k: 'draw' }, nd = apply(s, d); if (!(seen && seen.has(sig(nd)))) out.push({ mv: d, score: 10 }); }
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }
  function describe(s, mv) {
    if (mv.k === 'draw') return 'Turn over the next card from the stock' + (s.streak ? ' (this ends your streak of ' + s.streak + ')' : '');
    return 'Play ' + cardName(s.pk[mv.i]) + ' onto ' + cardName(topOf(s.waste));
  }
  GAMES.tripeaks = {
    id: 'tripeaks', title: 'TriPeaks', cols: 10, fitH: 3.9,
    tip: 'Click an uncovered card that is one rank above or below the card on the waste pile (A and K connect). Click the stock when you are stuck.',
    newState: newState,
    layout: function (s, g) {
      var ch = g.ch, slots = [], cards = [], k;
      for (k = 0; k < 28; k++) { var c = s.pk[k]; if (c) cards.push(placeCard(c, g.col(X[ROW[k]][POS[k]]), ROW[k] * ch * 0.5, ROW[k] + 1)); }
      var sy = ch * 2.5 + g.rowGap;
      slots.push({ key: 'stock', x: g.col(3.5), y: sy });
      slots.push({ key: 'waste', x: g.col(5), y: sy });
      s.stock.forEach(function (c2, q) { cards.push(placeCard(c2, g.col(3.5), sy, q + 1, false)); });
      s.waste.forEach(function (c2, q) { cards.push(placeCard(c2, g.col(5), sy, q + 1, true)); });
      return { slots: slots, cards: cards, height: sy + ch + 8 };
    },
    where: function (s, id) { for (var k = 0; k < 28; k++) if (s.pk[k] && s.pk[k].id === id) return 'k' + k; return null; },
    grab: function (s, id) {
      for (var k = 0; k < 28; k++) if (s.pk[k] && s.pk[k].id === id) return { ids: [id], key: 'k' + k, drag: false };
      for (var q = 0; q < s.stock.length; q++) if (s.stock[q].id === id) return { stock: true };
      return null;
    },
    stockMove: function (s) { return s.stock.length ? { k: 'draw' } : null; },
    tap: function (s, src) {
      if (src.kind === 'stock' || (src.kind === 'slot' && src.key === 'stock')) { return s.stock.length ? { mv: { k: 'draw' } } : {}; }
      if (src.kind !== 'card') return {};
      var mv = { k: 'play', i: +src.key.slice(1) };
      return legal(s, mv) ? { mv: mv } : { shake: src.ids };
    },
    legal: legal, apply: apply, sig: sig, won: won, canAutoFinish: function () { return false; }, autoFinish: function () { return null; },
    hints: getHints, describe: describe,
    marks: function (s, mv) {
      if (mv.k === 'draw') return { src: s.stock.length ? [topOf(s.stock).id] : [], dst: [], slots: [] };
      return { src: [s.pk[mv.i].id], dst: [topOf(s.waste).id], slots: [] };
    },
    extra: function (s) { return { label: 'Streak', value: s.streak }; },
    cascade: function () { var out = []; for (var s = 0; s < 4; s++) for (var r = 13; r >= 1; r--) out.push({ id: s * 13 + r - 1, r: r, s: s, slot: 'waste' }); return out; }
  };
})();
