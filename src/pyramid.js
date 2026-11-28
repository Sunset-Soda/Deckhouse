/* ===== Pyramid: clear the pyramid by pairing cards that add up to 13 ===== */
(function () {
  var ROW = [], POS = [], i0, r0, p0;
  for (r0 = 0, i0 = 0; r0 < 7; r0++) for (p0 = 0; p0 <= r0; p0++, i0++) { ROW[i0] = r0; POS[i0] = p0; }
  function idxOf(r, p) { return r * (r + 1) / 2 + p; }
  function newState(o, rand) {
    var deck = [], i;
    for (i = 0; i < 52; i++) deck.push(stdCard(i, true));
    shuffle(deck, rand);
    var pyr = deck.splice(0, 28);
    deck.forEach(function (c) { c.up = false; });
    return { pyr: pyr, stock: deck, waste: [], redeals: 2, score: 0, moves: 0 };
  }
  function exposed(s, i) {
    if (!s.pyr[i]) return false;
    var r = ROW[i]; if (r === 6) return true;
    var a = idxOf(r + 1, POS[i]);
    return !s.pyr[a] && !s.pyr[a + 1];
  }
  function cardAt(s, tok) {
    if (tok === 'w') return topOf(s.waste) || null;
    var i = +tok.slice(1);
    return exposed(s, i) ? s.pyr[i] : null;
  }
  function legal(s, mv) {
    var a, b;
    switch (mv.k) {
      case 'king': a = cardAt(s, mv.a); return !!a && a.r === 13;
      case 'pair': a = cardAt(s, mv.a); b = cardAt(s, mv.b); return !!a && !!b && mv.a !== mv.b && a.r + b.r === 13;
      case 'draw': return s.stock.length > 0;
      case 'recycle': return s.stock.length === 0 && s.waste.length > 0 && s.redeals > 0;
    }
    return false;
  }
  function take(s, tok) { if (tok === 'w') return s.waste.pop(); var i = +tok.slice(1), c = s.pyr[i]; s.pyr[i] = null; return c; }
  function apply(s0, mv) {
    var s = clone(s0);
    switch (mv.k) {
      case 'king': take(s, mv.a); s.score += 5; break;
      case 'pair': take(s, mv.a); take(s, mv.b); s.score += 10; break;
      case 'draw': var c = s.stock.pop(); c.up = true; s.waste.push(c); break;
      case 'recycle': s.stock = s.waste.reverse(); s.stock.forEach(function (x) { x.up = false; }); s.waste = []; s.redeals--; break;
    }
    s.moves += 1;
    return s;
  }
  function sig(s) { return s.pyr.map(function (c) { return c ? c.id : '-'; }).join(',') + '#' + s.stock.map(function (c) { return c.id; }).join(',') + '#' + s.waste.map(function (c) { return c.id; }).join(',') + '#' + s.redeals; }
  function won(s) { return s.pyr.every(function (c) { return !c; }); }
  function avail(s) {
    var out = [], i;
    for (i = 0; i < 28; i++) if (exposed(s, i)) out.push('p' + i);
    if (s.waste.length) out.push('w');
    return out;
  }
  function uncovers(s, tok) {
    if (tok === 'w') return 0;
    var i = +tok.slice(1), r = ROW[i], n = 0, p = POS[i];
    if (r === 0) return 0;
    [[r - 1, p - 1], [r - 1, p]].forEach(function (q) {
      if (q[1] < 0 || q[1] > q[0]) return;
      var j = idxOf(q[0], q[1]), a = idxOf(q[0] + 1, q[1]), b = a + 1;
      if (s.pyr[j] && (a === i || !s.pyr[a]) && (b === i || !s.pyr[b])) n++;
    });
    return n;
  }
  function getHints(s, seen) {
    var out = [], av = avail(s), x, y;
    function consider(mv, score) { var ns = apply(s, mv); if (seen && seen.has(sig(ns))) return; out.push({ mv: mv, score: score }); }
    av.forEach(function (t) { var c = cardAt(s, t); if (c && c.r === 13) consider({ k: 'king', a: t }, 90 + uncovers(s, t)); });
    for (x = 0; x < av.length; x++) for (y = x + 1; y < av.length; y++) {
      var a = cardAt(s, av[x]), b = cardAt(s, av[y]);
      if (a.r + b.r === 13) consider({ k: 'pair', a: av[x], b: av[y] }, 60 + 10 * (uncovers(s, av[x]) + uncovers(s, av[y])) - (av[x] === 'w' || av[y] === 'w' ? 5 : 0));
    }
    if (s.stock.length) consider({ k: 'draw' }, 20); else if (legal(s, { k: 'recycle' })) consider({ k: 'recycle' }, 10);
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }
  function describe(s, mv) {
    switch (mv.k) {
      case 'king': return 'Remove ' + cardName(cardAt(s, mv.a)) + ', a king counts as 13 on its own';
      case 'pair': return 'Pair ' + cardName(cardAt(s, mv.a)) + ' with ' + cardName(cardAt(s, mv.b)) + ', they add up to 13';
      case 'draw': return 'Turn over the next card from the stock';
      case 'recycle': return 'Turn the waste back into the stock (' + s.redeals + (s.redeals === 1 ? ' redeal' : ' redeals') + ' left)';
    }
    return '';
  }
  function tokOfId(s, id) {
    for (var i = 0; i < 28; i++) if (s.pyr[i] && s.pyr[i].id === id) return 'p' + i;
    if (s.waste.length && topOf(s.waste).id === id) return 'w';
    return null;
  }
  GAMES.pyramid = {
    id: 'pyramid', title: 'Pyramid', cols: 7, fitH: 5.2,
    tip: 'Click two uncovered cards that add up to 13 (J = 11, Q = 12). A king goes on its own. Click the stock to turn a card.',
    newState: newState,
    layout: function (s, g) {
      var ch = g.ch, slots = [], cards = [], i;
      for (i = 0; i < 28; i++) {
        var c = s.pyr[i]; if (!c) continue;
        cards.push(placeCard(c, g.col((6 - ROW[i]) / 2 + POS[i]), ROW[i] * ch * 0.5, ROW[i] + 1, true));
      }
      var sy = ch * 4 + g.rowGap;
      slots.push({ key: 'stock', x: g.col(0), y: sy, label: (!s.stock.length && s.redeals > 0 && s.waste.length) ? '↻' : '' });
      slots.push({ key: 'waste', x: g.col(1), y: sy });
      s.stock.forEach(function (c, k) { cards.push(placeCard(c, g.col(0), sy, k + 1, false)); });
      s.waste.forEach(function (c, k) { cards.push(placeCard(c, g.col(1), sy, k + 1, true)); });
      return { slots: slots, cards: cards, height: sy + ch + 8 };
    },
    where: function (s, id) { return tokOfId(s, id); },
    grab: function (s, id) {
      for (var i = 0; i < 28; i++) if (s.pyr[i] && s.pyr[i].id === id) return { ids: [id], key: 'p' + i, drag: false };
      if (s.waste.length && topOf(s.waste).id === id) return { ids: [id], key: 'w', drag: false };
      for (var k = 0; k < s.stock.length; k++) if (s.stock[k].id === id) return { stock: true };
      return null;
    },
    stockMove: function (s) { return s.stock.length ? { k: 'draw' } : legal(s, { k: 'recycle' }) ? { k: 'recycle' } : null; },
    tap: function (s, src, sel) {
      if (src.kind === 'stock' || (src.kind === 'slot' && src.key === 'stock')) { var m = this.stockMove(s); return m ? { mv: m } : {}; }
      if (src.kind !== 'card') return {};
      var tok = src.key, card = cardAt(s, tok);
      if (!card) return { shake: src.ids };
      if (card.r === 13) return { mv: { k: 'king', a: tok } };
      if (sel && sel.tok === tok) return {};
      if (sel) {
        var mv = { k: 'pair', a: sel.tok, b: tok };
        if (legal(s, mv)) return { mv: mv };
      }
      return { sel: { id: src.id, ids: [src.id], tok: tok } };
    },
    legal: legal, apply: apply, sig: sig, won: won, canAutoFinish: function () { return false; }, autoFinish: function () { return null; },
    hints: getHints, describe: describe,
    marks: function (s, mv) {
      function idOf(t) { var c = cardAt(s, t); return c ? c.id : null; }
      var src = [], dst = [];
      if (mv.k === 'king') src = [idOf(mv.a)];
      else if (mv.k === 'pair') { src = [idOf(mv.a)]; dst = [idOf(mv.b)]; }
      else if (mv.k === 'draw' && s.stock.length) src = [topOf(s.stock).id];
      return { src: src, dst: dst, slots: mv.k === 'recycle' ? ['stock'] : [] };
    },
    extra: function (s) { return { label: 'Redeals', value: s.redeals }; },
    cascade: function () { var out = []; for (var s = 0; s < 4; s++) for (var r = 13; r >= 1; r--) out.push({ id: s * 13 + r - 1, r: r, s: s, slot: 'waste' }); return out; }
  };
})();
