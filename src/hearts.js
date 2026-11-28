/* ===== Hearts against three computer players: take as few points as you can ===== */
(function () {
  var NAMES = ['You', 'A', 'B', 'C'];
  function use(s) { if (s && s.names) NAMES = s.names; }
  function pts(c) { return c.s === 1 ? 1 : (c.s === 0 && c.r === 12) ? 13 : 0; }
  function rk(c) { return c.r === 1 ? 14 : c.r; }
  function newState(o, rand) {
    var deck = [], i, hands = [[], [], [], []];
    for (i = 0; i < 52; i++) deck.push(stdCard(i, false));
    shuffle(deck, rand);
    deck.forEach(function (c, k) { hands[k % 4].push(c); });
    hands.forEach(function (h, p) { h.forEach(function (c) { c.up = p === 0; }); h.sort(function (a, b) { return a.s - b.s || rk(a) - rk(b); }); });
    var lead = 0; hands.forEach(function (h, p) { if (h.some(function (c) { return c.s === 3 && c.r === 2; })) lead = p; });
    var s = { hands: hands, trick: [], turn: lead, lead: lead, taken: [[], [], [], []], broken: false, trickNo: 1, names: botNames(3, Math.random), log: '', done: false, points: [0, 0, 0, 0], score: 0, moves: 0 };
    NAMES = s.names; return s;
  }
  function ledSuit(s) { return s.trick.length ? s.trick[0].c.s : -1; }
  function legalCards(s, p) {
    var hand = s.hands[p], led = ledSuit(s), first = s.trickNo === 1, out;
    if (!s.trick.length) {
      if (first) { out = hand.filter(function (c) { return c.s === 3 && c.r === 2; }); return out.length ? out : hand.slice(); }
      out = hand.filter(function (c) { return s.broken || c.s !== 1; });
      return out.length ? out : hand.slice();
    }
    out = hand.filter(function (c) { return c.s === led; });
    if (out.length) return out;
    if (first) { var safe = hand.filter(function (c) { return pts(c) === 0; }); if (safe.length) return safe; }
    return hand.slice();
  }
  function legal(s, mv) {
    return !s.done && mv.k === 'play' && s.trick.length < 4 && legalCards(s, s.turn).some(function (c) { return c.id === mv.id; });
  }
  function finish(s) {
    s.done = true;
    var pts4 = s.taken.map(function (t) { return t.reduce(function (n, c) { return n + pts(c); }, 0); }), moon = pts4.indexOf(26);
    s.points = moon >= 0 ? pts4.map(function (v, i) { return i === moon ? 0 : 26; }) : pts4;
    s.moon = moon; s.score = s.points[0];
  }
  function apply(s0, mv) {
    use(s0);
    var s = clone(s0), p = s.turn, hand = s.hands[p], idx = hand.map(function (c) { return c.id; }).indexOf(mv.id), c = hand.splice(idx, 1)[0];
    c.up = true; s.trick.push({ p: p, c: c }); s.moves += 1;
    if (c.s === 1) s.broken = true;
    s.log = (p === 0 ? 'You' : NAMES[p]) + ' played ' + cardName(c) + '.';
    if (s.trick.length < 4) s.turn = (p + 1) % 4;
    return s;
  }
  function resolveTrick(s0) {
    use(s0);
    var s = clone(s0), led = ledSuit(s), win = s.trick[0];
    s.trick.forEach(function (t) { if (t.c.s === led && rk(t.c) > rk(win.c)) win = t; });
    var got = s.trick.map(function (t) { return t.c; }), n = got.reduce(function (a, c) { return a + pts(c); }, 0);
    got.forEach(function (c) { s.taken[win.p].push(c); });
    s.log = (win.p === 0 ? 'You take' : NAMES[win.p] + ' takes') + ' the trick' + (n ? ' and ' + n + (n === 1 ? ' point' : ' points') : '') + '.';
    s.trick = []; s.trickNo += 1; s.lead = s.turn = win.p;
    if (s.trickNo > 13) finish(s);
    return s;
  }
  function choose(s, p) {
    var L = legalCards(s, p), led = ledSuit(s), lowest = function (a) { return a.slice().sort(function (x, y) { return rk(x) - rk(y); })[0]; }, highest = function (a) { return a.slice().sort(function (x, y) { return rk(y) - rk(x); })[0]; };
    if (!s.trick.length) {
      var nh = L.filter(function (c) { return c.s !== 1; }), pool = nh.length ? nh : L;
      var safeSp = pool.filter(function (c) { return !(c.s === 0 && c.r >= 12 || c.s === 0 && c.r === 1); });
      return lowest(safeSp.length ? safeSp : pool);
    }
    var follow = L.filter(function (c) { return c.s === led; });
    if (follow.length) {
      var win = Math.max.apply(null, s.trick.filter(function (t) { return t.c.s === led; }).map(function (t) { return rk(t.c); })), last = s.trick.length === 3;
      var trickPts = s.trick.reduce(function (n, t) { return n + pts(t.c); }, 0), under = follow.filter(function (c) { return rk(c) < win; });
      if (under.length) return highest(under);
      if (led === 0 && win >= 13) { var q = follow.filter(function (c) { return c.r === 12; }); if (q.length && false) return q[0]; }
      if (last && !trickPts) { var nq = follow.filter(function (c) { return pts(c) === 0; }); return highest(nq.length ? nq : follow); }
      var nonQ = follow.filter(function (c) { return !(c.s === 0 && c.r === 12); });
      return lowest(nonQ.length ? nonQ : follow);
    }
    var qs = L.filter(function (c) { return c.s === 0 && c.r === 12; });
    if (qs.length) return qs[0];
    var hs = L.filter(function (c) { return c.s === 1; });
    if (hs.length) return highest(hs);
    return highest(L);
  }
  function pointsNow(s, p) { return s.taken[p].reduce(function (n, c) { return n + pts(c); }, 0); }
  function sig(s) { return s.hands.map(function (h) { return h.map(function (c) { return c.id; }).join('.'); }).join('|') + '#' + s.trick.map(function (t) { return t.c.id; }).join('.') + '#' + s.turn; }
  function whyPlay(s, c) {
    var led = ledSuit(s);
    if (!s.trick.length) return s.trickNo === 1 ? 'The 2 of clubs opens the hand' : 'Lead low so you are unlikely to take the trick';
    if (c.s !== led) return c.s === 0 && c.r === 12 ? 'You have no ' + SUIT_NAMES[led] + ', so get rid of the Queen of Spades (13 points)' : 'You have no ' + SUIT_NAMES[led] + ', so dump your most dangerous card';
    return 'Follow suit with a card that should not win the trick';
  }
  GAMES.hearts = {
    id: 'hearts', title: 'Hearts', cols: 7, fitH: 5.6, noUndo: true,
    tip: 'Follow the suit that was led. Every heart is worth 1 point and the Queen of Spades is worth 13, so avoid them. The lowest score wins. Take all 26 and you shoot the moon: everyone else scores 26. Hearts cannot be led until one has been played.',
    newState: newState,
    layout: function (s, g) {
      use(s);
      var cw = g.cw, ch = g.ch, tagH = 24, slots = [], cards = [], ct = function (p) { return pointsNow(s, p); };
      function lab(p) { return (s.turn === p && !s.done && s.trick.length < 4 ? '▶ ' : '') + (p === 0 ? 'Your hand' : NAMES[p]) + ' · ' + s.hands[p].length + ' cards · ' + ct(p) + ' pts'; }
      var topW = Math.min(g.W * 0.5, cw * 5.2), topX = (g.W - topW) / 2;
      slots.push({ key: 'n2', x: topX, y: 0, w: topW, h: tagH, cls: 'tag', label: lab(2) });
      backFan(g, s.hands[2], topX, tagH + 4, topW).forEach(function (c) { cards.push(c); });
      var my = tagH + 4 + ch + g.rowGap, st = ch * 0.17, sideW = cw * 1.9;
      slots.push({ key: 'n1', x: g.col(0), y: my, w: sideW, h: tagH, cls: 'tag', label: lab(1) });
      s.hands[1].forEach(function (c, k) { cards.push(placeCard(c, g.col(0), my + tagH + 4 + k * st, k + 1, false)); });
      slots.push({ key: 'n3', x: g.col(6) - sideW + cw, y: my, w: sideW, h: tagH, cls: 'tag', label: lab(3) });
      s.hands[3].forEach(function (c, k) { cards.push(placeCard(c, g.col(6), my + tagH + 4 + k * st, k + 1, false)); });
      var cx = g.col(3), pos = [[cx, my + ch * 1.15], [g.col(2) - cw * 0.1, my + ch * 0.6], [cx, my + ch * 0.1], [g.col(4) + cw * 0.1, my + ch * 0.6]];
      slots.push({ key: 'center', x: cx, y: my + ch * 0.6, w: cw, h: ch, label: '' });
      s.trick.forEach(function (t, k) { cards.push(placeCard(t.c, pos[t.p][0], pos[t.p][1], 100 + k, true)); });
      var ly = Math.max(my + tagH + 4 + 12 * st + ch, my + ch * 2.4) + g.rowGap * 0.6;
      slots.push({ key: 'hand', x: 0, y: ly, w: g.W, h: tagH, cls: 'tag', label: lab(0) });
      var fh = fanHand(g, s.hands[0], ly + tagH + 4, true, 0);
      fh.cards.forEach(function (c) { cards.push(c); });
      return { slots: slots, cards: cards, height: ly + tagH + 4 + fh.height + 8 };
    },
    where: function () { return null; },
    grab: function (s, id) { return s.hands[0].some(function (c) { return c.id === id; }) ? { ids: [id], key: 'hand', drag: false } : null; },
    tap: function (s, src) {
      if (src.kind !== 'card' || s.done || s.turn !== 0 || s.trick.length >= 4) return {};
      var mv = { k: 'play', id: src.id };
      return legal(s, mv) ? { mv: mv } : { shake: [src.id] };
    },
    moveFor: function () { return null; },
    legal: function (s, mv) { return s.turn === 0 && legal(s, mv); },
    apply: apply,
    step: function (s) { use(s); return s.trick.length === 4 ? resolveTrick(s) : apply(s, { k: 'play', id: choose(s, s.turn).id }); },
    pending: function (s) { return !s.done && (s.trick.length === 4 || s.turn !== 0); },
    status: function (s) {
      use(s);
      var lead = s.log ? s.log + ' ' : '';
      if (s.done) return lead + (s.moon >= 0 ? (s.moon === 0 ? 'You shot the moon!' : NAMES[s.moon] + ' shot the moon!') : 'Hand over.') + ' Final: you ' + s.points[0] + ', ' + NAMES[1] + ' ' + s.points[1] + ', ' + NAMES[2] + ' ' + s.points[2] + ', ' + NAMES[3] + ' ' + s.points[3] + '.';
      if (s.trick.length === 4) return lead;
      if (s.turn !== 0) return lead + NAMES[s.turn] + ' is playing…';
      return lead + (s.trick.length ? 'Follow ' + SUIT_NAMES[ledSuit(s)] + ' if you can.' : s.trickNo === 1 ? 'You hold the 2 of clubs, so you lead it.' : 'Your lead.') + (s.broken ? '' : ' Hearts not broken yet.');
    },
    sig: sig,
    won: function (s) { return s.done && s.points[0] === Math.min.apply(null, s.points); },
    over: function (s) { return s.done; },
    overMsg: function (s) {
      use(s);
      var m = Math.min.apply(null, s.points), w = s.points.indexOf(m);
      return (w === 0 ? 'You win' : NAMES[w] + ' wins') + ' with ' + m + (m === 1 ? ' point' : ' points') + (w === 0 ? '' : ', you took ' + s.points[0]);
    },
    canAutoFinish: function () { return false; }, autoFinish: function () { return null; },
    hints: function (s, seen) {
      use(s);
      if (s.turn !== 0 || s.done || s.trick.length >= 4) return [];
      var best = choose(s, 0), L = legalCards(s, 0);
      return L.map(function (c) { return { mv: { k: 'play', id: c.id }, score: c.id === best.id ? 100 : 50 - rk(c) }; }).sort(function (a, b) { return b.score - a.score; });
    },
    describe: function (s, mv) { use(s); var c = s.hands[0].filter(function (x) { return x.id === mv.id; })[0]; return 'Play ' + cardName(c) + '. ' + whyPlay(s, c); },
    marks: function (s, mv) { return { src: [mv.id], dst: [], slots: ['center'] }; },
    stats: function (s) { return { score: { label: 'Your points', value: pointsNow(s, 0) }, moves: { label: 'Trick', value: Math.min(s.trickNo, 13) }, extra: { label: 'Hearts', value: s.broken ? 'Broken' : 'Unbroken' } }; },
    extra: function (s) { return { label: 'Hearts', value: s.broken ? 'Broken' : 'Unbroken' }; },
    cascade: function () { var out = []; for (var su = 0; su < 4; su++) for (var r = 13; r >= 1; r--) out.push({ id: su * 13 + r - 1, r: r, s: su, slot: 'center' }); return out; }
  };
})();
