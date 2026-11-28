/* ===== Go Fish against computer players, with switchable house rules ===== */
(function () {
  var NAMES = ['You', 'Bot', 'Bot', 'Bot'];
  function use(s) { if (s && s.names) NAMES = s.names; }
  var DEFS = [
    { g: 'Rules', key: 'fishAgain', name: 'Lucky fish', desc: 'If the card you fish up is the rank you asked for, you go again. Off: going fishing always ends your turn.' },
    { g: 'Rules', key: 'pairs', name: 'Pairs', desc: 'A book is just two of a rank, so there are 26 books to collect and games are shorter.' },
    { g: 'Rules', key: 'table', name: 'Ask the table', desc: 'Your ask goes to every opponent at once, and each of them hands over all the cards of that rank.' },
    { g: 'Rules', key: 'bigHands', name: 'Big hands', desc: 'Everyone starts with 7 cards, however many players there are (normally 5 with three or four players).' },
    { g: 'Rules', key: 'streak', name: 'Hot streak', desc: 'Three successful asks in a row earns a bonus card from the pool.' },
    { g: 'Rules', key: 'emptyEnds', name: 'Sudden finish', desc: 'The game ends the moment anyone runs out of cards, and the most books wins.' }
  ];
  var DEFAULTS = { fishAgain: true, pairs: false, table: false, bigHands: false, streak: false, emptyEnds: false };
  var PRESETS = [
    { label: 'Classic', rules: {} },
    { label: 'Quick', rules: { pairs: true, bigHands: true, emptyEnds: true } },
    { label: 'Wild', rules: { table: true, streak: true, bigHands: true } }
  ];
  function rulesNow() { var r = clone(DEFAULTS), k, cur = GAMES.gofish && GAMES.gofish.rules; if (cur) for (k in cur) r[k] = cur[k]; return r; }
  function plural(r) { return RANK_LABELS[r - 1] + (r === 6 ? "'s" : 's'); }
  function ev(s, title, sub, glyph) { s.events.push({ title: title, sub: sub, glyph: glyph }); }
  function bookWord(s) { return s.rules.pairs ? 'pair' : 'book'; }
  function newState(opp, rand) {
    var n = opp + 1, deck = [], i, p, hands = [], R = rulesNow();
    for (i = 0; i < 52; i++) deck.push(stdCard(i, false));
    shuffle(deck, rand);
    for (p = 0; p < n; p++) hands.push([]);
    for (i = 0; i < (R.bigHands || n === 2 ? 7 : 5); i++) for (p = 0; p < n; p++) hands[p].push(deck.pop());
    var s = { hands: hands, stock: deck, books: hands.map(function () { return []; }), asked: hands.map(function () { return []; }), streak: hands.map(function () { return 0; }),
      turn: 0, players: n, names: botNames(opp, Math.random), rules: R, bs: R.pairs ? 2 : 4, log: '', events: [], done: false, score: 0, moves: 0 };
    NAMES = s.names;
    hands.forEach(function (h, q) { h.forEach(function (c) { c.up = q === 0; }); checkBooks(s, q); });
    refillAll(s); finishCheck(s);
    return s;
  }
  function checkBooks(s, p) {
    var cnt = {}, made = [];
    s.hands[p].forEach(function (c) { cnt[c.r] = (cnt[c.r] || 0) + 1; });
    Object.keys(cnt).forEach(function (r) {
      var left = cnt[r];
      while (left >= s.bs) { s.books[p].push(+r); made.push(+r); left -= s.bs; }
      if (left < cnt[r]) { var drop = cnt[r] - left, k = 0; s.hands[p] = s.hands[p].filter(function (c) { if (c.r === +r && k < drop) { k++; return false; } return true; }); }
    });
    return made;
  }
  function dealTo(s, p, n) { for (var i = 0; i < n && s.stock.length; i++) { var c = s.stock.pop(); c.up = p === 0; s.hands[p].push(c); } }
  function refill(s, p) { if (!s.hands[p].length && s.stock.length) { dealTo(s, p, Math.min(5, s.stock.length)); checkBooks(s, p); } }
  function refillAll(s) { for (var p = 0; p < s.players; p++) refill(s, p); }
  function bookCount(s) { return s.books.reduce(function (n, b) { return n + b.length; }, 0); }
  function totalBooks(s) { return 13 * (4 / s.bs); }
  function finishCheck(s) {
    if (bookCount(s) === totalBooks(s) || (!s.stock.length && s.hands.filter(function (h) { return h.length; }).length <= 1)) s.done = true;
  }
  function nextPlayer(s) {
    var p = s.turn, k;
    for (k = 0; k < s.players; k++) { p = (p + 1) % s.players; refill(s, p); if (s.hands[p].length) return p; }
    return -1;
  }
  function targets(s, me) { var out = []; for (var p = 0; p < s.players; p++) if (p !== me && s.hands[p].length) out.push(p); return out; }
  function legal(s, mv) {
    if (s.done || mv.k !== 'ask') return false;
    var me = s.turn;
    if (!s.hands[me].some(function (c) { return c.r === mv.rank; })) return false;
    if (s.rules.table) return mv.to === -1 && targets(s, me).length > 0;
    return mv.to !== me && mv.to >= 0 && mv.to < s.players && s.hands[mv.to].length > 0;
  }
  function apply(s0, mv) {
    use(s0);
    var s = clone(s0), me = s.turn, you = me === 0, R = s.rules, who = you ? 'You' : NAMES[me], again = false, txt, got = [];
    s.events = [];
    var tg = R.table ? targets(s, me) : [mv.to];
    tg.forEach(function (q) {
      var mine = s.hands[q].filter(function (c) { return c.r === mv.rank; });
      s.hands[q] = s.hands[q].filter(function (c) { return c.r !== mv.rank; });
      s.asked[q] = s.asked[q].filter(function (r) { return r !== mv.rank; });
      mine.forEach(function (c) { got.push(c); });
    });
    s.asked[me].push(mv.rank);
    s.moves += 1;
    var tname = R.table ? 'the table' : (mv.to === 0 ? 'you' : NAMES[mv.to]);
    if (got.length) {
      got.forEach(function (c) { c.up = you; s.hands[me].push(c); });
      txt = who + ' asked ' + tname + ' for ' + plural(mv.rank) + ' and got ' + got.length + '.';
      if (R.table && got.length >= 2) ev(s, 'Table ask!', who + (you ? ' take ' : ' takes ') + got.length + ' ' + RANK_LABELS[mv.rank - 1] + (got.length === 1 ? '' : 's') + ' from the table', '⚑');
      again = true; s.streak[me] += 1;
      if (R.streak && s.streak[me] >= 3) {
        s.streak[me] = 0;
        if (s.stock.length) { dealTo(s, me, 1); txt += ' Hot streak: a bonus card from the pool.'; ev(s, 'Hot streak!', who + (you ? ' get' : ' gets') + ' a bonus card', '★'); }
      }
    } else {
      s.streak[me] = 0;
      txt = who + ' asked ' + tname + ' for ' + plural(mv.rank) + '. Go fish!';
      if (s.stock.length) {
        var c = s.stock.pop(); c.up = you; s.hands[me].push(c);
        if (c.r === mv.rank && R.fishAgain) { again = true; txt += ' ' + who + ' fished up the ' + RANK_LABELS[c.r - 1] + ' and go' + (you ? '' : 'es') + ' again.'; ev(s, 'Lucky fish!', who + (you ? ' caught' : ' catches') + ' the ' + RANK_LABELS[c.r - 1] + ' and go' + (you ? '' : 'es') + ' again', '≋'); }
        else if (you) txt += ' You drew ' + cardName(c) + '.';
      }
    }
    var made = checkBooks(s, me);
    if (made.length) {
      txt += ' ' + who + (you ? ' lay' : ' lays') + ' down a ' + bookWord(s) + ' of ' + made.map(plural).join(' and ') + '.';
      if (R.pairs) ev(s, 'Pair!', who + (you ? ' lay' : ' lays') + ' down ' + made.map(plural).join(' and '), '2');
    }
    if (R.emptyEnds && s.hands.some(function (h) { return !h.length; })) {
      var who0 = s.hands.findIndex(function (h) { return !h.length; });
      s.done = true; txt += ' ' + (who0 === 0 ? 'You are' : NAMES[who0] + ' is') + ' out of cards.'; ev(s, 'Sudden finish!', (who0 === 0 ? 'You are' : NAMES[who0] + ' is') + ' out of cards', '!');
    }
    refillAll(s);
    s.log = txt;
    finishCheck(s);
    if (s.done) return s;
    if (again && !s.hands[me].length) again = false;
    if (!again) { var nx = nextPlayer(s); if (nx < 0) s.done = true; else s.turn = nx; }
    finishCheck(s);
    return s;
  }
  function sig(s) { return s.hands.map(function (h) { return h.map(function (c) { return c.id; }).sort().join('.'); }).join('|') + '#' + s.turn + '#' + s.stock.length; }
  function candidates(s, me) {
    var cnt = {}, out = [];
    s.hands[me].forEach(function (c) { cnt[c.r] = (cnt[c.r] || 0) + 1; });
    Object.keys(cnt).forEach(function (r) {
      if (s.rules.table) {
        var known = targets(s, me).filter(function (p) { return s.asked[p].indexOf(+r) >= 0; }).length;
        if (targets(s, me).length) out.push({ mv: { k: 'ask', to: -1, rank: +r }, score: 40 + 12 * cnt[r] + 25 * known + Math.random() * 3 });
        return;
      }
      for (var p = 0; p < s.players; p++) {
        if (p === me || !s.hands[p].length) continue;
        var kn = s.asked[p].indexOf(+r) >= 0;
        out.push({ mv: { k: 'ask', to: p, rank: +r }, score: 40 + 12 * cnt[r] + (kn ? 40 : 0) + Math.random() * 3 });
      }
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }
  function describe(s, mv) {
    var n = s.hands[0].filter(function (c) { return c.r === mv.rank; }).length;
    if (s.rules.table) return 'Ask the whole table for ' + plural(mv.rank) + (n > 1 ? ', you hold ' + n + ' of them' : '');
    var known = s.asked[mv.to].indexOf(mv.rank) >= 0;
    return 'Ask ' + NAMES[mv.to] + ' for ' + plural(mv.rank) + (known ? ', they asked for those earlier so they have some' : n > 1 ? ', you hold ' + n + ' of them' : '');
  }
  function best(s) { return Math.max.apply(null, s.books.map(function (b) { return b.length; })); }
  GAMES.gofish = {
    id: 'gofish', title: 'Go Fish', cols: 7, fitH: 4.4, noUndo: true,
    tip: 'Click one of your cards to ask for that rank. If they have any you take them all and go again; otherwise you go fishing. Four of a rank is a book (two with the Pairs rule). Most books wins. Use Rules to switch house rules on and off.',
    option: { key: 'opp', label: 'Number of opponents', values: [{ v: 1, label: '1 bot' }, { v: 2, label: '2 bots' }, { v: 3, label: '3 bots' }], def: 2 },
    rules: clone(DEFAULTS), ruleDefs: DEFS, rulePresets: PRESETS, ruleDefaults: DEFAULTS, rulesKey: 'sol-rules-gofish', rulesNote: '',
    canEditRules: function (s) { return s.moves === 0 || s.done; },
    rulesLine: function (r) { var on = DEFS.filter(function (d) { return r[d.key]; }).map(function (d) { return d.name; }); return on.length ? 'House rules: ' + on.join(' · ') : 'House rules: none'; },
    events: function (s) { return s.events || []; },
    newState: newState,
    layout: function (s, g) {
      use(s);
      var cw = g.cw, ch = g.ch, tagH = 24, slots = [], cards = [], n = s.players - 1, areaW = g.W / n, i, bw = bookWord(s);
      function cnt(p) { var n = s.books[p].length; return n + ' ' + bw + (n === 1 ? '' : 's'); }
      function lst(p) { var t = s.books[p].map(function (r) { return RANK_LABELS[r - 1]; }).join(' '); return t ? ' (' + t + ')' : ''; }
      for (i = 0; i < n; i++) {
        var hand = s.hands[i + 1], w = Math.min(areaW, cw * 4), ax = i * areaW + (areaW - w) / 2;
        slots.push({ key: 'opp:' + i, x: ax, y: 0, w: w, h: tagH, cls: 'tag', label: (s.turn === i + 1 && !s.done ? '▶ ' : '') + NAMES[i + 1] + ' · ' + hand.length + ' cards · ' + cnt(i + 1) + lst(i + 1) });
        backFan(g, hand, ax, tagH + 4, w).forEach(function (c) { cards.push(c); });
      }
      var my = tagH + 4 + ch + g.rowGap * 1.4;
      slots.push({ key: 'stock', x: g.col(3), y: my, label: '' });
      s.stock.forEach(function (c, k) { cards.push(placeCard(c, g.col(3), my, k + 1, false)); });
      slots.push({ key: 'poolinfo', x: g.col(4) + cw * 0.2, y: my + ch * 0.35, w: cw * 2.2, h: tagH, cls: 'tag', label: s.stock.length + ' in the pool' });
      var ly = my + ch + g.rowGap * 1.4;
      slots.push({ key: 'hand', x: 0, y: ly, w: g.W, h: tagH, cls: 'tag', label: (s.turn === 0 && !s.done ? '▶ ' : '') + 'Your hand · ' + s.hands[0].length + ' cards · ' + cnt(0) + lst(0) });
      var sorted = s.hands[0].slice().sort(function (a, b) { return a.r - b.r || a.s - b.s; }), fh = fanHand(g, sorted, ly + tagH + 4, true, 0);
      fh.cards.forEach(function (c) { cards.push(c); });
      return { slots: slots, cards: cards, height: ly + tagH + 4 + fh.height + 8 };
    },
    where: function () { return null; },
    grab: function (s, id) { return s.hands[0].some(function (c) { return c.id === id; }) ? { ids: [id], key: 'hand', drag: false } : null; },
    tap: function (s, src) {
      use(s);
      if (s.done || s.turn !== 0 || src.kind !== 'card') return {};
      var c = s.hands[0].filter(function (x) { return x.id === src.id; })[0];
      if (!c) return {};
      var tg = targets(s, 0);
      if (!tg.length) return { shake: [src.id] };
      if (s.rules.table || tg.length === 1) return { mv: { k: 'ask', to: s.rules.table ? -1 : tg[0], rank: c.r } };
      return { choose: { prompt: 'Ask who for ' + plural(c.r) + '?', options: tg.map(function (q) { return { label: NAMES[q], glyph: RANK_LABELS[c.r - 1], name: NAMES[q] + ' · ' + s.hands[q].length + ' cards', mv: { k: 'ask', to: q, rank: c.r } }; }) } };
    },
    moveFor: function () { return null; },
    legal: function (s, mv) { return s.turn === 0 && legal(s, mv); },
    apply: apply,
    step: function (s) { use(s); return apply(s, candidates(s, s.turn)[0].mv); },
    pending: function (s) { return !s.done && s.turn !== 0; },
    status: function (s) {
      use(s);
      var lead = s.log ? s.log + ' ' : '';
      if (s.done) { var mine = s.books[0].length, b = best(s); return lead + (mine === b ? (s.books.filter(function (x) { return x.length === b; }).length > 1 ? 'You tied for the most ' + bookWord(s) + 's.' : 'You collected the most ' + bookWord(s) + 's!') : 'The game is over.'); }
      return lead + (s.turn === 0 ? 'Your turn: click a card to ask for that rank.' : NAMES[s.turn] + ' is thinking…');
    },
    sig: sig,
    won: function (s) { return s.done && s.books[0].length === best(s); },
    over: function (s) { return s.done; },
    overMsg: function (s) {
      use(s);
      var b = 0, w = 0;
      s.books.forEach(function (x, i) { if (x.length > b) { b = x.length; w = i; } });
      return NAMES[w] + ' finished with ' + b + ' ' + bookWord(s) + 's, you had ' + s.books[0].length;
    },
    canAutoFinish: function () { return false; }, autoFinish: function () { return null; },
    hints: function (s, seen) { use(s); if (s.turn !== 0 || s.done) return []; return candidates(s, 0).filter(function (h) { return !(seen && seen.has(sig(apply(s, h.mv)))); }); },
    describe: function (s, mv) { use(s); return describe(s, mv); },
    marks: function (s, mv) { return { src: s.hands[0].filter(function (c) { return c.r === mv.rank; }).map(function (c) { return c.id; }), dst: [], slots: [] }; },
    stats: function (s) { return { score: { label: 'Your ' + bookWord(s) + 's', value: s.books[0].length }, moves: { label: 'Asks', value: s.moves }, extra: { label: 'Pool', value: s.stock.length } }; },
    extra: function (s) { return { label: 'Pool', value: s.stock.length }; },
    cascade: function () { var out = []; for (var su = 0; su < 4; su++) for (var r = 13; r >= 1; r--) out.push({ id: su * 13 + r - 1, r: r, s: su, slot: 'stock' }); return out; }
  };
})();
