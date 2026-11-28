/* ===== Gin Rummy against one computer player: one hand, knock when your leftover cards are worth 10 or less ===== */
(function () {
  var NAME = 'Bot';
  function val(c) { return c.r >= 10 ? 10 : c.r; }
  /* every possible meld in a hand, as lists of indexes */
  function allMelds(hand) {
    var out = [], byRank = {}, bySuit = {}, i;
    hand.forEach(function (c, k) { (byRank[c.r] = byRank[c.r] || []).push(k); (bySuit[c.s] = bySuit[c.s] || []).push(k); });
    Object.keys(byRank).forEach(function (r) {
      var g = byRank[r];
      if (g.length >= 3) {
        g.forEach(function (_, drop) { if (g.length === 4) out.push(g.filter(function (x, j) { return j !== drop; })); });
        if (g.length === 3) out.push(g.slice());
        if (g.length === 4) out.push(g.slice());
      }
    });
    Object.keys(bySuit).forEach(function (su) {
      var g = bySuit[su].slice().sort(function (a, b) { return hand[a].r - hand[b].r; });
      for (var a = 0; a < g.length; a++) {
        var run = [g[a]];
        for (var b = a + 1; b < g.length && hand[g[b]].r === hand[g[b - 1]].r + 1; b++) { run.push(g[b]); if (run.length >= 3) out.push(run.slice()); }
      }
    });
    return out;
  }
  function best(hand) {
    var melds = allMelds(hand), bestDead = 1e9, bestSet = [];
    function dfs(from, used, chosen) {
      var dead = 0;
      hand.forEach(function (c, k) { if (!(used & (1 << k))) dead += val(c); });
      if (dead < bestDead) { bestDead = dead; bestSet = chosen.slice(); }
      for (var m = from; m < melds.length; m++) {
        var mask = 0; melds[m].forEach(function (k) { mask |= 1 << k; });
        if (used & mask) continue;
        chosen.push(melds[m]); dfs(m + 1, used | mask, chosen); chosen.pop();
      }
    }
    dfs(0, 0, []);
    return { dead: bestDead, melds: bestSet };
  }
  function deadAfterDiscard(hand, id) { return best(hand.filter(function (c) { return c.id !== id; })).dead; }
  function bestDiscard(hand, avoid) {
    var pick = null, pd = 1e9;
    hand.forEach(function (c) {
      if (c.id === avoid) return;
      var d = deadAfterDiscard(hand, c.id);
      if (d < pd || (d === pd && val(c) > val(pick))) { pd = d; pick = c; }
    });
    return { card: pick, dead: pd };
  }
  function newState(o, rand) {
    var deck = [], i;
    for (i = 0; i < 52; i++) deck.push(stdCard(i, false));
    shuffle(deck, rand);
    var s = { hands: [[], []], stock: deck, discard: [], turn: 0, phase: 'draw', took: -1, over: false, winner: -1, how: '', score: 0, moves: 0, names: ['You', botNames(1, Math.random)[1]], log: '' };
    NAME = s.names[1];
    for (i = 0; i < 10; i++) { s.hands[0].push(deck.pop()); s.hands[1].push(deck.pop()); }
    s.hands[0].forEach(function (c) { c.up = true; });
    var up = deck.pop(); up.up = true; s.discard.push(up);
    return s;
  }
  function legal(s, mv) {
    if (s.over) return false;
    var hand = s.hands[s.turn];
    switch (mv.k) {
      case 'drawStock': return s.phase === 'draw' && s.stock.length > 2;
      case 'drawDiscard': return s.phase === 'draw' && s.discard.length > 0;
      case 'discard': return s.phase === 'discard' && mv.id !== s.took && hand.some(function (c) { return c.id === mv.id; });
      case 'knock': return s.phase === 'discard' && mv.id !== s.took && hand.some(function (c) { return c.id === mv.id; }) && deadAfterDiscard(hand, mv.id) <= 10;
    }
    return false;
  }
  function apply(s0, mv) {
    var s = clone(s0), me = s.turn, hand = s.hands[me], who = me === 0 ? 'You' : NAME, c;
    s.moves += 1;
    if (mv.k === 'drawStock') { c = s.stock.pop(); c.up = me === 0; hand.push(c); s.phase = 'discard'; s.took = -1; s.log = who + (me === 0 ? ' drew ' + cardName(c) + ' from the stock.' : ' drew from the stock.'); }
    else if (mv.k === 'drawDiscard') { c = s.discard.pop(); c.up = me === 0; hand.push(c); s.phase = 'discard'; s.took = c.id; s.log = who + ' took ' + cardName(c) + ' from the discard pile.'; }
    else {
      c = hand.splice(hand.map(function (x) { return x.id; }).indexOf(mv.id), 1)[0]; c.up = true; s.discard.push(c);
      if (mv.k === 'knock') {
        var kd = best(hand).dead, od = best(s.hands[1 - me]).dead;
        s.hands[1].forEach(function (x) { x.up = true; });
        s.over = true; s.how = kd === 0 ? 'gin' : 'knock';
        s.knDead = kd; s.opDead = od;
        s.winner = kd === 0 || kd < od ? me : 1 - me;
        s.log = who + (kd === 0 ? ' went gin' : ' knocked with ' + kd) + '. ' + (me === 0 ? NAME : 'You') + ' had ' + od + ' deadwood.' + (s.winner !== me ? ' Undercut!' : '');
        s.score = s.hands[0].length ? best(s.hands[0]).dead : 0;
      } else {
        s.log = who + ' discarded ' + cardName(c) + '.';
        s.phase = 'draw'; s.took = -1; s.turn = 1 - me;
        if (s.stock.length <= 2) { s.over = true; s.winner = 2; s.how = 'stock'; s.hands[1].forEach(function (x) { x.up = true; }); s.log += ' The stock has run out.'; }
      }
    }
    s.score = best(s.hands[0].slice(0, 10)).dead;
    return s;
  }
  function botMove(s) {
    var hand = s.hands[1];
    if (s.phase === 'draw') {
      var top = s.discard[s.discard.length - 1], cur = best(hand).dead, withTop = bestDiscard(hand.concat([top]), top.id);
      return withTop.dead < cur - 1 || (top && withTop.dead < cur && withTop.dead <= 10) ? { k: 'drawDiscard' } : { k: 'drawStock' };
    }
    var bd = bestDiscard(hand, s.took);
    return bd.dead <= (s.stock.length < 12 ? 10 : 6) ? { k: 'knock', id: bd.card.id } : { k: 'discard', id: bd.card.id };
  }
  function sig(s) { return s.hands[0].map(function (c) { return c.id; }).sort().join('.') + '#' + s.discard.length + '#' + s.stock.length + '#' + s.phase + '#' + s.turn; }
  function ordered(s) {
    var hand = s.hands[0], b = best(hand.length === 10 ? hand : hand), used = {}, out = [];
    b.melds.forEach(function (m) { m.forEach(function (k) { used[k] = 1; out.push(hand[k]); }); });
    hand.forEach(function (c, k) { if (!used[k]) out.push(c); });
    var dead = out.slice(b.melds.reduce(function (n, m) { return n + m.length; }, 0)).sort(function (x, y) { return x.s - y.s || x.r - y.r; });
    return out.slice(0, out.length - dead.length).concat(dead);
  }
  GAMES.gin = {
    id: 'gin', title: 'Gin Rummy', cols: 7, fitH: 3.6, noUndo: true,
    tip: 'Draw a card from the stock or the discard pile, then discard one. Make sets (three or four of a rank) and runs (three or more in a suit). When your leftover cards total 10 or less you can knock; beat the other player\'s leftovers to win. Melds are grouped at the left of your hand.',
    newState: newState,
    layout: function (s, g) {
      if (s.names) NAME = s.names[1];
      var cw = g.cw, ch = g.ch, tagH = 24, slots = [], cards = [], w = Math.min(g.W, cw * 6), ax = (g.W - w) / 2;
      slots.push({ key: 'opp', x: ax, y: 0, w: w, h: tagH, cls: 'tag', label: (s.turn === 1 && !s.over ? '▶ ' : '') + NAME + ' · ' + s.hands[1].length + ' cards' + (s.over ? ' · ' + best(s.hands[1]).dead + ' deadwood' : '') });
      if (s.over) { var oh = s.hands[1].slice().sort(function (a, b) { return a.s - b.s || a.r - b.r; }); fanHand({ W: g.W, cw: cw, ch: ch, gap: g.gap }, oh, tagH + 4, true, 0).cards.forEach(function (c) { cards.push(c); }); }
      else backFan(g, s.hands[1], ax, tagH + 4, w).forEach(function (c) { cards.push(c); });
      var my = tagH + 4 + ch + g.rowGap * 1.3;
      slots.push({ key: 'stock', x: g.col(2) + cw * 0.3, y: my, label: '' });
      slots.push({ key: 'discard', x: g.col(4) - cw * 0.3, y: my });
      s.stock.forEach(function (c, k) { cards.push(placeCard(c, g.col(2) + cw * 0.3, my, k + 1, false)); });
      s.discard.forEach(function (c, k) { cards.push(placeCard(c, g.col(4) - cw * 0.3, my, k + 1, true)); });
      var ly = my + ch + g.rowGap * 1.3, hand = ordered(s), me = best(s.hands[0]);
      slots.push({ key: 'hand', x: 0, y: ly, w: g.W, h: tagH, cls: 'tag', label: (s.turn === 0 && !s.over ? '▶ ' : '') + 'Your hand · ' + (s.hands[0].length === 10 ? me.dead + ' deadwood' : 'choose a card to discard') });
      var fh = fanHand(g, hand, ly + tagH + 4, true, 0); fh.cards.forEach(function (c) { cards.push(c); });
      return { slots: slots, cards: cards, height: ly + tagH + 4 + fh.height + 8 };
    },
    where: function () { return null; },
    grab: function (s, id) {
      if (s.hands[0].some(function (c) { return c.id === id; })) return { ids: [id], key: 'hand', drag: false };
      if (s.stock.some(function (c) { return c.id === id; })) return { stock: true };
      if (s.discard.length && s.discard[s.discard.length - 1].id === id) return { ids: [id], key: 'discard', drag: false };
      return null;
    },
    tap: function (s, src) {
      if (s.over || s.turn !== 0) return {};
      var onStock = src.kind === 'stock' || (src.kind === 'slot' && src.key === 'stock'), onDisc = (src.kind === 'slot' && src.key === 'discard') || (src.kind === 'card' && src.key === 'discard');
      if (s.phase === 'draw') {
        if (onStock) return legal(s, { k: 'drawStock' }) ? { mv: { k: 'drawStock' } } : {};
        if (onDisc) return { mv: { k: 'drawDiscard' } };
        return src.kind === 'card' ? { shake: [src.id] } : {};
      }
      if (src.kind !== 'card' || src.key !== 'hand') return {};
      var d = { k: 'discard', id: src.id }, kn = { k: 'knock', id: src.id };
      if (!legal(s, d)) return { shake: [src.id] };
      if (!legal(s, kn)) return { mv: d };
      var c = s.hands[0].filter(function (x) { return x.id === src.id; })[0], dd = deadAfterDiscard(s.hands[0], src.id);
      return { choose: { prompt: 'Discard ' + cardName(c) + '?', options: [{ label: 'Discard', glyph: '↓', name: 'Just discard', mv: d }, { label: 'Knock', glyph: dd === 0 ? 'GIN' : '✊', name: dd === 0 ? 'Go gin! (0 deadwood)' : 'Knock with ' + dd, mv: kn }] } };
    },
    moveFor: function () { return null; },
    legal: function (s, mv) { return s.turn === 0 && legal(s, mv); },
    apply: apply,
    step: function (s) { if (s.names) NAME = s.names[1]; return apply(s, botMove(s)); },
    pending: function (s) { return !s.over && s.turn === 1; },
    status: function (s) {
      if (s.names) NAME = s.names[1];
      var lead = s.log ? s.log + ' ' : '';
      if (s.over) return lead + (s.winner === 0 ? 'You win the hand!' : s.winner === 1 ? NAME + ' wins the hand.' : 'Nobody wins this hand.');
      if (s.turn === 1) return lead + NAME + ' is thinking…';
      return lead + (s.phase === 'draw' ? 'Your turn: click the stock or the top discard to draw.' : 'Click a card to discard it' + (best(s.hands[0].filter(function (c) { return c.id !== s.took; })).dead <= 10 ? ', or knock.' : '.'));
    },
    sig: sig,
    won: function (s) { return s.over && s.winner === 0; },
    over: function (s) { return s.over; },
    overMsg: function (s) {
      if (s.winner === 2) return 'The stock ran out before anyone knocked';
      if (s.winner === 1) return s.how === 'gin' ? NAME + ' went gin' : (s.knDead !== undefined && s.opDead !== undefined && s.turn === 1 ? NAME + ' knocked with ' + s.knDead + ' against your ' + s.opDead : 'Undercut: ' + NAME + ' had ' + s.opDead + ' against your ' + s.knDead);
      return '';
    },
    canAutoFinish: function () { return false; }, autoFinish: function () { return null; },
    hints: function (s, seen) {
      if (s.over || s.turn !== 0) return [];
      var hand = s.hands[0], out = [];
      if (s.phase === 'draw') {
        var top = s.discard[s.discard.length - 1], cur = best(hand).dead, wt = bestDiscard(hand.concat([top]), top.id);
        out.push({ mv: { k: wt.dead < cur ? 'drawDiscard' : 'drawStock' }, score: 100 });
        out.push({ mv: { k: wt.dead < cur ? 'drawStock' : 'drawDiscard' }, score: 50 });
        return out;
      }
      var bd = bestDiscard(hand, s.took);
      if (bd.dead <= 10) out.push({ mv: { k: 'knock', id: bd.card.id }, score: bd.dead <= 5 || s.stock.length < 12 ? 110 : 60 });
      out.push({ mv: { k: 'discard', id: bd.card.id }, score: 100 });
      hand.forEach(function (c) { if (c.id !== bd.card.id && legal(s, { k: 'discard', id: c.id })) out.push({ mv: { k: 'discard', id: c.id }, score: 40 - deadAfterDiscard(hand, c.id) }); });
      out.sort(function (a, b) { return b.score - a.score; });
      return out;
    },
    describe: function (s, mv) {
      if (mv.k === 'drawStock') return 'Draw from the stock, the top discard does not help your melds';
      if (mv.k === 'drawDiscard') return 'Take ' + cardName(s.discard[s.discard.length - 1]) + ' from the discard pile, it lowers your deadwood';
      var c = s.hands[0].filter(function (x) { return x.id === mv.id; })[0], d = deadAfterDiscard(s.hands[0], mv.id);
      return mv.k === 'knock' ? 'Discard ' + cardName(c) + ' and knock with ' + d + ' deadwood' : 'Discard ' + cardName(c) + ', leaving ' + d + ' deadwood';
    },
    marks: function (s, mv) {
      if (mv.k === 'drawStock') return { src: [topOf(s.stock).id], dst: [], slots: [] };
      if (mv.k === 'drawDiscard') return { src: [topOf(s.discard).id], dst: [], slots: [] };
      return { src: [mv.id], dst: [], slots: ['discard'] };
    },
    stats: function (s) { return { score: { label: 'Deadwood', value: best(s.hands[0].filter(function (c) { return c.id !== s.took || true; })).dead }, moves: { label: 'Turns', value: s.moves }, extra: { label: 'Stock', value: s.stock.length } }; },
    extra: function (s) { return { label: 'Stock', value: s.stock.length }; },
    cascade: function () { var out = []; for (var su = 0; su < 4; su++) for (var r = 13; r >= 1; r--) out.push({ id: su * 13 + r - 1, r: r, s: su, slot: 'discard' }); return out; }
  };
})();
