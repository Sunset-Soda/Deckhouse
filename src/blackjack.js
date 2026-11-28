/* ===== Blackjack against the dealer: beat the dealer to 21 without going over ===== */
(function () {
  var bankMem = 500;
  try { var sv = +localStorage.getItem('sol-bj-bank'); if (sv > 0) bankMem = sv; } catch (e) {}
  function saveBank() { try { localStorage.setItem('sol-bj-bank', String(bankMem)); } catch (e) {} }
  function val(c) { return c.r === 1 ? 11 : c.r >= 10 ? 10 : c.r; }
  function total(hand) {
    var t = 0, aces = 0;
    hand.forEach(function (c) { t += val(c); if (c.r === 1) aces++; });
    while (t > 21 && aces) { t -= 10; aces--; }
    return { t: t, soft: aces > 0 };
  }
  function isBJ(h) { return h.length === 2 && total(h).t === 21; }
  function draw(s, hand, up) { var c = s.deck.pop(); c.up = up; hand.push(c); return c; }
  var openBet = 0;
  function settle(s, result) {
    openBet = 0;
    var b = s.bet * (s.doubled ? 2 : 1), d = result === 'bj' ? Math.floor(b * 1.5) : result === 'win' ? b : result === 'lose' ? -b : 0;
    s.dealer.forEach(function (c) { c.up = true; });
    s.phase = 'done'; s.result = result; s.delta = d; s.bank += d; s.score = s.bank; bankMem = s.bank; saveBank();
  }
  function newState(bet, rand) {
    var deck = [], i;
    bet = bet || 25;
    if (openBet) { bankMem -= openBet; openBet = 0; saveBank(); }
    if (bankMem < bet) { bankMem = 500; }
    for (i = 0; i < 52; i++) deck.push(stdCard(i, true));
    shuffle(deck, rand);
    var s = { deck: deck, player: [], dealer: [], phase: 'play', bet: bet, bank: bankMem, doubled: false, result: null, delta: 0, score: bankMem, moves: 0 };
    draw(s, s.player, true); draw(s, s.dealer, true); draw(s, s.player, true); draw(s, s.dealer, false);
    var pb = isBJ(s.player), db = isBJ(s.dealer);
    openBet = bet;
    if (pb || db) settle(s, pb && db ? 'push' : pb ? 'bj' : 'lose');
    return s;
  }
  function dealerPhase(s) { s.phase = 'dealer'; s.dealer.forEach(function (c) { c.up = true; }); }
  function resolve(s) {
    var p = total(s.player).t, d = total(s.dealer).t;
    settle(s, d > 21 || p > d ? 'win' : p < d ? 'lose' : 'push');
  }
  function legal(s, mv) {
    if (s.phase !== 'play') return false;
    if (mv.k === 'hit' || mv.k === 'stand') return true;
    return mv.k === 'double' && s.player.length === 2 && s.bank >= s.bet * 2;
  }
  function apply(s0, mv) {
    var s = clone(s0);
    if (mv.k === 'hit') { draw(s, s.player, true); if (total(s.player).t > 21) settle(s, 'lose'); else if (total(s.player).t === 21) dealerPhase(s); }
    else if (mv.k === 'stand') dealerPhase(s);
    else if (mv.k === 'double') { s.doubled = true; draw(s, s.player, true); if (total(s.player).t > 21) settle(s, 'lose'); else dealerPhase(s); }
    s.moves += 1; return s;
  }
  function step(s0) {
    var s = clone(s0);
    if (total(s.dealer).t < 17) draw(s, s.dealer, true); else resolve(s);
    return s;
  }
  function advice(s) {
    var p = total(s.player), u = val(s.dealer[0]), t = p.t, canD = legal(s, { k: 'double' }), act;
    if (p.soft) act = t >= 19 ? 'stand' : t === 18 ? ([2, 7, 8].indexOf(u) >= 0 ? 'stand' : 'hit') : 'hit';
    else if (t >= 17) act = 'stand';
    else if (t >= 13) act = u <= 6 ? 'stand' : 'hit';
    else if (t === 12) act = u >= 4 && u <= 6 ? 'stand' : 'hit';
    else if (t === 11) act = canD ? 'double' : 'hit';
    else if (t === 10) act = canD && u <= 9 ? 'double' : 'hit';
    else if (t === 9) act = canD && u >= 3 && u <= 6 ? 'double' : 'hit';
    else act = 'hit';
    return act;
  }
  function verdict(s) {
    var r = s.result, p = total(s.player).t, d = total(s.dealer).t;
    if (r === 'bj') return 'Blackjack! You win ' + s.delta + ' chips';
    if (r === 'win') return (d > 21 ? 'Dealer busts with ' + d : 'You beat the dealer ' + p + ' to ' + d) + ' and win ' + s.delta + ' chips';
    if (r === 'push') return 'Push at ' + p + ', your bet comes back';
    return (p > 21 ? 'You bust with ' + p : d === 21 && s.dealer.length === 2 ? 'Dealer has blackjack' : 'Dealer wins ' + d + ' to ' + p) + ' and you lose ' + (-s.delta) + ' chips';
  }
  var LABELS = { hit: 'Hit', stand: 'Stand', double: 'Double' }, KEYS = { hit: '1', stand: '2', double: '3' };
  GAMES.blackjack = {
    id: 'blackjack', title: 'Blackjack', cols: 6, fitH: 4.4, noUndo: true, actionsOnTable: true,
    tip: 'Get closer to 21 than the dealer without going over. Hit takes a card, Stand ends your turn, Double takes one card for twice the bet. Blackjack pays 3 to 2. Your chips carry over between hands.',
    option: { key: 'bet', label: 'Bet per hand', values: [{ v: 10, label: '10 chips' }, { v: 25, label: '25 chips' }, { v: 50, label: '50 chips' }, { v: 100, label: '100 chips' }], def: 25 },
    newState: newState,
    actions: function (s) { return s.phase === 'play' ? ['hit', 'stand', 'double'].filter(function (k) { return legal(s, { k: k }); }).map(function (k) { return { label: LABELS[k], key: KEYS[k], mv: { k: k } }; }) : []; },
    layout: function (s, g) {
      var ch = g.ch, cw = g.cw, tagH = 24, slots = [], cards = [], step = Math.min(cw * 0.8, (g.W - cw * 3) / Math.max(s.dealer.length, s.player.length, 1));
      var dT = total(s.dealer.filter(function (c) { return c.up; })).t;
      slots.push({ key: 'dealer', x: 0, y: 0, w: g.W, h: tagH, cls: 'tag', label: 'Dealer · ' + (s.phase === 'play' ? val(s.dealer[0]) + ' showing' : dT) });
      slots.push({ key: 'deck', x: g.col(0), y: tagH + 4, label: '' });
      function row(list, y) {
        var n = list.length, w = (n - 1) * step + cw, x0 = Math.max(g.col(1), (g.W - w) / 2);
        list.forEach(function (c, k) { cards.push(placeCard(c, x0 + k * step, y, k + 1, c.up)); });
      }
      row(s.dealer, tagH + 4);
      var by = tagH + 4 + ch + g.rowGap, bh = 52, acts = GAMES.blackjack.actions(s), bw = Math.min(Math.max(cw * 1.8, 120), (g.W - 12) / Math.max(acts.length, 1) - 12);
      var bx = (g.W - (acts.length * bw + (acts.length - 1) * 12)) / 2;
      acts.forEach(function (a, i) { slots.push({ key: 'act:' + a.mv.k, x: bx + i * (bw + 12), y: by, w: bw, h: bh, cls: 'bigbtn', label: a.label + '  [' + a.key + ']' }); });
      var ly = by + bh + 8, pT = total(s.player);
      slots.push({ key: 'you', x: 0, y: ly, w: g.W, h: tagH, cls: 'tag', label: 'You · ' + pT.t + (pT.soft && pT.t < 21 ? ' (soft)' : '') + ' · bet ' + s.bet * (s.doubled ? 2 : 1) });
      row(s.player, ly + tagH + 4);
      return { slots: slots, cards: cards, height: ly + tagH + 4 + ch + 8 };
    },
    where: function () { return null; },
    grab: function () { return null; },
    tap: function (s, src) {
      if (src.kind === 'slot' && /^act:/.test(src.key)) { var mv = { k: src.key.slice(4) }; return legal(s, mv) ? { mv: mv } : {}; }
      return {};
    },
    moveFor: function () { return null; },
    legal: legal, apply: apply, step: step,
    pending: function (s) { return s.phase === 'dealer'; },
    status: function (s) {
      if (s.phase === 'done') return verdict(s) + '.';
      if (s.phase === 'dealer') return 'Dealer turns the hole card and draws to 17…';
      return 'Your move: you have ' + total(s.player).t + (total(s.player).soft ? ' (soft)' : '') + ' against the dealer\'s ' + val(s.dealer[0]) + '. H for advice.';
    },
    sig: function (s) { return s.player.map(function (c) { return c.id; }).join(',') + '#' + s.dealer.length + '#' + s.phase; },
    won: function (s) { return s.result === 'win' || s.result === 'bj'; },
    over: function (s) { return s.phase === 'done' && !(s.result === 'win' || s.result === 'bj'); },
    overMsg: verdict,
    canAutoFinish: function () { return false; }, autoFinish: function () { return null; },
    hints: function (s) {
      if (s.phase !== 'play') return [];
      var a = advice(s), out = [{ mv: { k: a }, score: 100 }];
      ['hit', 'stand'].forEach(function (k) { if (k !== a) out.push({ mv: { k: k }, score: 10 }); });
      return out;
    },
    describe: function (s, mv) {
      var p = total(s.player).t, u = val(s.dealer[0]);
      return { hit: 'Hit: ' + p + ' is too low against the dealer\'s ' + u, stand: 'Stand on ' + p + ' against the dealer\'s ' + u, double: 'Double down: ' + p + ' is a strong spot against the dealer\'s ' + u }[mv.k];
    },
    marks: function () { return { src: [], dst: [], slots: [] }; },
    stats: function (s) { return { score: { label: 'Chips', value: s.bank }, moves: { label: 'Bet', value: s.bet * (s.doubled ? 2 : 1) }, extra: { label: 'Cards left', value: s.deck.length } }; },
    extra: function (s) { return { label: 'Cards left', value: s.deck.length }; },
    cascade: function () { var out = []; for (var su = 0; su < 4; su++) for (var r = 13; r >= 1; r--) out.push({ id: su * 13 + r - 1, r: r, s: su, slot: 'deck' }); return out; }
  };
})();
