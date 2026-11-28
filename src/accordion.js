/* ===== Accordion: squeeze 52 cards into one pile by matching suit or rank with the pile 1 or 3 to the left ===== */
(function () {
  var PER = 9;
  function newState(o, rand) {
    var deck = [], i;
    for (i = 0; i < 52; i++) deck.push(stdCard(i, true));
    shuffle(deck, rand);
    return { piles: deck.map(function (c) { return [c]; }), score: 0, moves: 0 };
  }
  function match(a, b) { return a.r === b.r || a.s === b.s; }
  function legal(s, mv) {
    var a = s.piles[mv.i], b = s.piles[mv.to];
    return mv.k === 'mv' && !!a && !!b && (mv.to === mv.i - 1 || mv.to === mv.i - 3) && match(topOf(a), topOf(b));
  }
  function apply(s0, mv) {
    var s = clone(s0), moved = s.piles.splice(mv.i, 1)[0];
    Array.prototype.push.apply(s.piles[mv.to], moved);
    s.moves += 1; return s;
  }
  function movesOf(s) {
    var out = [], i;
    for (i = 1; i < s.piles.length; i++) [i - 1, i - 3].forEach(function (t) { var mv = { k: 'mv', i: i, to: t }; if (t >= 0 && legal(s, mv)) out.push(mv); });
    return out;
  }
  function sig(s) { return s.piles.map(function (p) { return p.map(function (c) { return c.id; }).join('.'); }).join(','); }
  function getHints(s, seen) {
    var out = [];
    movesOf(s).forEach(function (mv) {
      var ns = apply(s, mv); if (seen && seen.has(sig(ns))) return;
      out.push({ mv: mv, score: 40 + 6 * movesOf(ns).length + (mv.i - mv.to === 3 ? 4 : 0) - mv.i * 0.01 });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }
  function pileOf(s, id) { for (var i = 0; i < s.piles.length; i++) if (s.piles[i].some(function (c) { return c.id === id; })) return i; return -1; }
  GAMES.accordion = {
    id: 'accordion', title: 'Accordion', cols: PER, fitH: 3.7,
    tip: 'Click a card to move its pile onto the pile one or three places to its left, if the top cards match in suit or rank. Squeeze all 52 cards into a single pile.',
    newState: newState,
    layout: function (s, g) {
      var ch = g.ch, slots = [], cards = [], rows = Math.ceil(s.piles.length / PER), ry = ch * 0.42;
      slots.push({ key: 'home', x: g.col(0), y: 0 });
      s.piles.forEach(function (p, i) {
        var r = Math.floor(i / PER), x = g.col(i % PER);
        p.forEach(function (c, k) { cards.push(placeCard(c, x, r * ry, i * 60 + k + 1, true)); });
      });
      return { slots: slots, cards: cards, height: (Math.max(rows, 1) - 1) * ry + ch + 8 };
    },
    where: function (s, id) { var i = pileOf(s, id); return i < 0 ? null : 'p' + i; },
    grab: function (s, id) { var i = pileOf(s, id); return i < 0 ? null : { ids: [topOf(s.piles[i]).id], key: 'p' + i, drag: false }; },
    tap: function (s, src) {
      if (src.kind !== 'card') return {};
      var i = pileOf(s, src.id), opts = [];
      if (i < 0) return {};
      [i - 1, i - 3].forEach(function (t) {
        var mv = { k: 'mv', i: i, to: t };
        if (t >= 0 && legal(s, mv)) opts.push({ label: (i - t === 1 ? 'Next to it ' : 'Jump three ') + cardName(topOf(s.piles[t])), glyph: cardName(topOf(s.piles[t])), name: i - t === 1 ? 'Onto the pile next to it' : 'Jump over two piles', red: isRedS(topOf(s.piles[t]).s), mv: mv });
      });
      if (!opts.length) return { shake: [topOf(s.piles[i]).id] };
      return opts.length === 1 ? { mv: opts[0].mv } : { choose: { prompt: 'Move ' + cardName(topOf(s.piles[i])) + ' onto…', options: opts } };
    },
    legal: legal, apply: apply, sig: sig,
    won: function (s) { return s.piles.length === 1; },
    over: function (s) { return s.piles.length > 1 && !movesOf(s).length; },
    overMsg: function (s) { return 'No moves left with ' + s.piles.length + ' piles remaining'; },
    canAutoFinish: function () { return false; }, autoFinish: function () { return null; },
    hints: getHints,
    describe: function (s, mv) { return 'Move ' + cardName(topOf(s.piles[mv.i])) + ' onto ' + cardName(topOf(s.piles[mv.to])) + (mv.i - mv.to === 3 ? ', jumping over two piles' : ''); },
    marks: function (s, mv) { return { src: [topOf(s.piles[mv.i]).id], dst: [topOf(s.piles[mv.to]).id], slots: [] }; },
    stats: function (s) { return { score: { label: 'Piles', value: s.piles.length }, moves: { label: 'Moves', value: s.moves }, extra: { label: 'Tallest', value: Math.max.apply(null, s.piles.map(function (p) { return p.length; })) } }; },
    extra: function (s) { return { label: 'Piles', value: s.piles.length }; },
    cascade: function () { var out = []; for (var su = 0; su < 4; su++) for (var r = 13; r >= 1; r--) out.push({ id: su * 13 + r - 1, r: r, s: su, slot: 'home' }); return out; }
  };
})();
