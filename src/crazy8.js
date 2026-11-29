/* ===== Crazy Eights against computer players, with switchable house rules ===== */
(function () {
  var NAMES = ['You', 'Bot 1', 'Bot 2', 'Bot 3'];
  var POOL = ['Maya', 'Theo', 'Ivy', 'Jasper', 'Luna', 'Felix', 'Nora', 'Oscar', 'Zara', 'Milo', 'Ruby', 'Hugo', 'Esme', 'Kai', 'Piper', 'Leo', 'Wren', 'Atlas', 'Juno', 'Rex', 'Sage', 'Finn', 'Dot', 'Otto', 'Cleo', 'Bo', 'Pip', 'Moxie', 'Gus', 'Tilly', 'Ace', 'Birdie', 'Nico', 'Poppy', 'Sunny', 'Ziggy'];
  function useNames(s) { if (s && s.names) NAMES = s.names; }
  function pickNames(n, rand) {
    var pool = POOL.slice(), out = ['You'], i, j;
    rand = rand || Math.random;
    for (i = 0; i < n; i++) { j = Math.floor(rand() * pool.length); out.push(pool.splice(j, 1)[0]); }
    return out;
  }
  var DEFS = [
    { g: 'Standard', key: 'stack', name: 'Stacking draw cards', desc: 'When a 2 is played, the next player can answer with a 2 of their own instead of drawing. The penalty adds up (2, 4, 6…) until someone has to take it all. Needs rule 6.', needs: 'twoDraw' },
    { g: 'Standard', key: 'untilPlayable', name: 'Draw until playable', desc: 'If you cannot play, keep drawing from the stock until you get a card that fits. Off: you draw one card, may play it if it fits, otherwise your turn passes.' },
    { g: 'Standard', key: 'jump', name: 'Jump-in', desc: 'Out of turn, play a card that matches the top card in rank and suit (7♥ on 7♥). Play carries on from you. A single deck has no twins, so this adds a second deck. Click a matching card when it is not your turn.' },
    { g: 'Standard', key: 'reverse', name: 'Ace reversal', desc: 'An Ace reverses the direction of play. With two players it works like a skip.' },
    { g: 'Standard', key: 'skip', name: 'Queen skip', desc: 'A Queen skips the next player. With two players you simply go again.' },
    { g: 'Standard', key: 'twoDraw', name: 'Two draw', desc: 'A 2 makes the next player draw two cards and lose their turn.' },
    { g: 'Standard', key: 'multi8', name: 'Multiple eights', desc: 'Play several 8s in one turn. Only the suit of the last one counts.' },
    { g: 'Standard', key: 'announce', name: 'Last card announcement', desc: 'When you play down to one card you must call it: press L (or the Last card! button) before you play that second-to-last card. Opponents call theirs automatically.' },
    { g: 'Standard', key: 'penalty', name: 'Last card penalty', desc: 'Forget to call and you draw two cards. Needs rule 8.', needs: 'announce' },
    { g: 'Standard', key: 'single', name: 'Single-card turns', desc: 'Only one card per turn. Off: you may keep playing further cards of the same rank in the same turn, then press E to end it.' },
    { g: 'Chaotic', key: 'swap7', name: 'Seven swap', desc: 'Playing a 7 swaps your whole hand with the player you pick.' },
    { g: 'Chaotic', key: 'zero', name: 'Zero rotation', desc: 'A deck has no zero, so a 10 plays that part: everyone passes their entire hand to the next player in the direction of play.' },
    { g: 'Chaotic', key: 'four', name: 'Four-card penalty', desc: 'If you cannot play you draw four cards at once and lose your turn, instead of drawing one at a time.' },
    { g: 'Chaotic', key: 'roulette', name: 'Eight roulette', desc: 'Nobody chooses the suit for an 8: it is spun at random. The next player can answer with another 8 to spin again.' },
    { g: 'Chaotic', key: 'mercy', name: 'Mercy rule', desc: 'Whoever reaches the card limit loses on the spot, and the player with the fewest cards wins.', sub: { key: 'mercyAt', label: 'Card limit', values: [10, 12, 15, 20] } },
    { g: 'Chaotic', key: 'silent', name: 'Silent game', desc: 'No talking at the table: opponents stop narrating their plays, so the status line only says whose turn it is. Watch the cards.' }
  ];
  var DEFAULTS = { stack: false, untilPlayable: true, jump: true, reverse: true, skip: true, twoDraw: true, multi8: false, announce: true, penalty: true, single: true,
    swap7: false, zero: false, four: false, roulette: false, mercy: false, mercyAt: 15, silent: false };
  var PRESETS = [
    { label: 'Suggested', rules: {} },
    { label: 'Classic', rules: { jump: false, reverse: false, skip: false, twoDraw: false, announce: false, penalty: false } },
    { label: 'Chaos', rules: { stack: true, multi8: true, swap7: true, zero: true, four: false, roulette: true, mercy: true, silent: false } }
  ];

  function mod(a, n) { return ((a % n) + n) % n; }
  function pts(c) { return c.r === 8 ? 50 : c.r >= 11 ? 10 : c.r === 1 ? 1 : c.r; }
  function who2(w) { return w === 0 ? 'You' : NAMES[w]; }
  function ev(s, title, sub, glyph) { s.events.push({ title: title, sub: sub, glyph: glyph }); }
  function nm(s, p) { return p === 0 ? 'You' : NAMES[p]; }
  function say(s, who, t) { s.log = (s.rules.silent && who !== 0) ? '' : t; }
  function rulesNow() { var r = clone(DEFAULTS), k, cur = GAMES.crazy8 && GAMES.crazy8.rules; if (cur) for (k in cur) r[k] = cur[k]; return r; }

  function newState(opponents, rand) {
    var names = pickNames(opponents, Math.random);
    NAMES = names;
    var R = rulesNow(), players = opponents + 1, per = players === 2 ? 7 : 5, deck = [], i, p, total = R.jump ? 104 : 52;
    for (i = 0; i < total; i++) deck.push(stdCard(i, false));
    shuffle(deck, rand);
    var hands = [];
    for (p = 0; p < players; p++) hands.push([]);
    for (i = 0; i < per; i++) for (p = 0; p < players; p++) hands[p].push(deck.pop());
    hands[0].forEach(function (c) { c.up = true; });
    var starter = null;
    while (!starter) { var c = deck.pop(); if (c.r === 8) deck.unshift(c); else starter = c; }
    starter.up = true;
    return { hands: hands, stock: deck, discard: [starter], suit: starter.s, turn: 0, dir: 1, players: players, winner: -1, loser: -1, owe: 0, chain: null, drew: false,
      called: false, names: names, events: [], fx: { skip: 0, flip: 0, draw: 0 }, jumper: -1, stall: 0, last: -1, rules: R, score: 0, moves: 0, log: '' };
  }

  function isTwin(s, c) { var t = topOf(s.discard); return c.r === t.r && c.s === t.s; }
  function cleanTurn(s) { return !s.owe && s.chain === null && !s.drew; }
  function canJump(s, who, c) { return s.rules.jump && s.winner < 0 && s.turn !== who && cleanTurn(s) && isTwin(s, c); }
  function playableFor(s, c) {
    var R = s.rules;
    if (s.owe > 0) return R.stack && R.twoDraw && c.r === 2;
    if (s.chain !== null) return c.r === s.chain;
    return c.r === 8 || c.s === s.suit || c.r === topOf(s.discard).r;
  }
  function hasPlay(s) { return s.hands[s.turn].some(function (c) { return playableFor(s, c); }); }
  function canDraw(s) { return s.stock.length > 0 || s.discard.length > 1; }
  function findCard(hand, id) { return hand.filter(function (x) { return x.id === id; })[0]; }
  function extraOk(s, c, mv, who) {
    var R = s.rules;
    if (c.r === 8 && !R.roulette && !(mv.suit >= 0 && mv.suit <= 3)) return false;
    if (c.r === 7 && R.swap7 && !(mv.swap >= 0 && mv.swap < s.players && mv.swap !== who)) return false;
    return true;
  }
  function legalAny(s, mv) {
    if (s.winner >= 0) return false;
    var who, hand, c;
    if (mv.k === 'jump') {
      who = mv.who; if (!(who >= 0 && who < s.players)) return false;
      c = findCard(s.hands[who], mv.id);
      return !!c && canJump(s, who, c) && extraOk(s, c, mv, who);
    }
    who = s.turn; hand = s.hands[who];
    switch (mv.k) {
      case 'play': c = findCard(hand, mv.id); return !!c && playableFor(s, c) && extraOk(s, c, mv, who);
      case 'call': return who === 0 && s.rules.announce && !s.called && hand.length === 2 && hasPlay(s);
      case 'draw': return s.chain === null && (s.owe > 0 || (!s.drew && !hasPlay(s) && canDraw(s)));
      case 'end': return s.chain !== null || s.drew || (!s.owe && !hasPlay(s) && !canDraw(s));
    }
    return false;
  }
  function legal(s, mv) { return (mv.k === 'jump' ? mv.who === 0 : s.turn === 0) && legalAny(s, mv); }

  function finish(s, w) {
    s.winner = w;
    if (w === 0) s.score = s.hands.reduce(function (t, h, i) { return i ? t + h.reduce(function (a, x) { return a + pts(x); }, 0) : t; }, 0);
  }
  function fewest(s, skip) {
    var best = -1, i;
    for (i = 0; i < s.players; i++) if (i !== skip && (best < 0 || s.hands[i].length < s.hands[best].length)) best = i;
    return best;
  }
  function checkMercy(s) {
    var R = s.rules, i;
    if (!R.mercy || s.winner >= 0) return;
    for (i = 0; i < s.players; i++) if (s.hands[i].length >= R.mercyAt) {
      s.loser = i; finish(s, fewest(s, i));
      s.log = who2(i) + (i === 0 ? ' have' : ' has') + ' hit the mercy limit of ' + R.mercyAt + ' cards.';
      ev(s, 'Mercy!', who2(i) + (i === 0 ? ' hit ' : ' hits ') + R.mercyAt + ' cards', '☠');
      return;
    }
  }
  function drawCards(s, who, n) {
    var k, d;
    for (k = 0; k < n; k++) {
      if (!s.stock.length) {
        if (s.discard.length < 2) break;
        var top = s.discard.pop(); s.stock = shuffle(s.discard.map(function (x) { x.up = false; return x; })); s.discard = [top];
      }
      d = s.stock.pop(); d.up = who === 0; s.hands[who].push(d);
    }
  }
  function setUp(s) { s.hands.forEach(function (h, p) { h.forEach(function (c) { c.up = p === 0; }); }); }
  function endTurn(s, who) {
    var fx = s.fx, n = s.players, skip = fx.skip, next;
    s.fx = { skip: 0, flip: 0, draw: 0 }; s.chain = null; s.drew = false;
    if (who === 0) s.called = false;
    if (fx.flip) { if (n === 2) skip += fx.flip; else if (fx.flip % 2) s.dir = -s.dir; }
    next = mod(who + s.dir * (1 + skip), n);
    if (fx.draw) { next = mod(who + s.dir, n); s.owe += fx.draw; }
    s.turn = next;
  }
  function playCard(s, who, mv, jumped) {
    var R = s.rules, hand = s.hands[who], c = hand.splice(hand.map(function (x) { return x.id; }).indexOf(mv.id), 1)[0], txt, called, more = false;
    c.up = true; s.discard.push(c); s.stall = 0;
    if (c.r === 8) s.suit = R.roulette ? Math.floor(Math.random() * 4) : mv.suit; else s.suit = c.s;
    txt = who2(who) + (who === 0 ? (jumped ? ' jumped in with ' : ' played ') : (jumped ? ' jumped in with ' : ' played ')) + cardName(c);
    if (c.r === 8) txt += R.roulette ? ' and the wheel landed on ' + SUITS[s.suit] : ' and chose ' + SUITS[s.suit];
    if (!hand.length) { say(s, who, txt + '.'); finish(s, who); return; }
    var nxt = nm(s, mod(who + s.dir, s.players));
    if (jumped) ev(s, 'Jump-in!', who2(who) + ' matched ' + cardName(c), '⚡');
    if (c.r === 8 && R.roulette) ev(s, 'Eight roulette!', 'The wheel lands on ' + SUITS[s.suit] + ' ' + SUIT_NAMES[s.suit], SUITS[s.suit]);
    if (c.r === 2 && R.twoDraw) {
      s.fx.draw += 2;
      if (s.owe > 0 && R.stack) ev(s, 'Stacked!', (s.owe + s.fx.draw) + ' cards now owed by ' + nxt, '+' + (s.owe + s.fx.draw));
      else ev(s, 'Two draw!', nxt + (nxt === 'You' ? ' draw 2 cards' : ' draws 2 cards'), '+2');
    }
    if (c.r === 1 && R.reverse) { s.fx.flip++; ev(s, 'Reverse!', s.players === 2 ? 'Two players, so it skips' : 'Play changes direction', '⇄'); }
    if (c.r === 12 && R.skip) { s.fx.skip++; ev(s, 'Skipped!', nxt + (nxt === 'You' ? ' lose a turn' : ' loses a turn'), '⊘'); }
    if (R.announce && hand.length === 1) {
      called = who === 0 ? s.called : mv.call !== false;
      if (called) { txt += ' and called "Last card!"'; ev(s, 'Last card!', who2(who) + (who === 0 ? ' are' : ' is') + ' down to one', '☝'); }
      else if (R.penalty) { drawCards(s, who, 2); txt += ', forgot to call Last card and drew 2'; ev(s, 'Penalty!', who2(who) + (who === 0 ? ' forgot' : ' forgot') + ' to call it: draw 2', '!'); }
      if (who === 0) s.called = false;
    }
    if (c.r === 7 && R.swap7) {
      var tmp = s.hands[who]; s.hands[who] = s.hands[mv.swap]; s.hands[mv.swap] = tmp; setUp(s);
      ev(s, 'Seven swap!', who2(who) + ' ⇄ ' + nm(s, mv.swap), '⇄');
      txt += ' and swapped hands with ' + (mv.swap === 0 ? 'you' : NAMES[mv.swap]);
    }
    if (c.r === 10 && R.zero) {
      var nh = [], i; for (i = 0; i < s.players; i++) nh[mod(i + s.dir, s.players)] = s.hands[i];
      s.hands = nh; setUp(s); ev(s, 'Hands rotate!', 'Everyone passes their cards along', '↻'); txt += ' and everyone passed their hand along';
    }
    say(s, who, txt + '.');
    checkMercy(s);
    if (s.winner >= 0) return;
    hand = s.hands[who];
    if (!(c.r === 7 && R.swap7) && !(c.r === 10 && R.zero)) {
      if (c.r === 8 && R.multi8) more = hand.some(function (x) { return x.r === 8; });
      if (!R.single) more = more || hand.some(function (x) { return x.r === c.r; });
    }
    if (more && c.r === 8 && R.multi8) ev(s, 'Multiple eights!', 'Play another 8 or end the turn', '88');
    if (more) s.chain = c.r; else endTurn(s, who);
  }
  function maybeJumper(s) {
    s.jumper = -1;
    if (s.winner >= 0 || !s.rules.jump || !cleanTurn(s) || Math.random() > 0.3) return;
    var c = [], i;
    for (i = 1; i < s.players; i++) if (i !== s.turn && i !== s.last && s.hands[i].some(function (x) { return isTwin(s, x); })) c.push(i);
    if (c.length) s.jumper = c[Math.floor(Math.random() * c.length)];
  }
  function apply(s0, mv) {
    var s = clone(s0), who, R = s.rules;
    s.events = [];
    if (mv.k === 'call') { s.called = true; s.log = 'You called "Last card!"'; return s; }
    who = mv.k === 'jump' ? mv.who : s.turn;
    s.jumper = -1;
    if (mv.k === 'jump') { s.fx = { skip: 0, flip: 0, draw: 0 }; s.turn = who; playCard(s, who, mv, true); }
    else if (mv.k === 'play') playCard(s, who, mv, false);
    else if (mv.k === 'draw') {
      var n = s.owe > 0 ? s.owe : R.four ? 4 : 1, before = s.hands[who].length;
      if (s.owe > 0) { ev(s, 'Penalty cards!', who2(who) + (who === 0 ? ' take ' : ' takes ') + s.owe, '+' + s.owe); s.owe = 0; }
      else if (R.four) ev(s, 'Four-card penalty!', who2(who) + (who === 0 ? ' draw' : ' draws') + ' four and lose' + (who === 0 ? '' : 's') + ' the turn', '+4');
      drawCards(s, who, n);
      say(s, who, who2(who) + (who === 0 ? ' drew ' : ' drew ') + (s.hands[who].length - before) + (s.hands[who].length - before === 1 ? ' card.' : ' cards.'));
      checkMercy(s);
      if (s.winner < 0) {
        if (n > 1 || R.four) endTurn(s, who);
        else if (!R.untilPlayable) { s.drew = true; if (!hasPlay(s)) endTurn(s, who); }
      }
    } else {
      var stuck = s.chain === null && !s.drew && !hasPlay(s) && !canDraw(s);
      say(s, who, who2(who) + (stuck ? ' had to pass.' : ' ended the turn.'));
      endTurn(s, who);
      if (stuck && ++s.stall >= s.players * 2) { finish(s, fewest(s, -1)); s.log = 'Nobody can play and the stock is empty.'; }
    }
    s.last = who; s.moves += 1;
    if (s.winner < 0) maybeJumper(s);
    return s;
  }

  function bestSuit(hand, skipId, fallback) {
    var cnt = [0, 0, 0, 0], best = fallback;
    hand.forEach(function (c) { if (c.id !== skipId && c.r !== 8) cnt[c.s]++; });
    var m = Math.max.apply(null, cnt);
    if (m > 0) best = cnt.indexOf(m);
    return best;
  }
  function fewestOther(s, who) { return fewest(s, who); }
  function shapeMv(s, who, c, jump, bot) {
    var R = s.rules, hand = s.hands[who], mv = { k: jump ? 'jump' : 'play', id: c.id };
    if (jump) mv.who = who;
    if (c.r === 8 && !R.roulette) mv.suit = bestSuit(hand, c.id, s.suit);
    if (c.r === 7 && R.swap7) mv.swap = fewestOther(s, who);
    if (bot && R.penalty && Math.random() < 0.1) mv.call = false;
    return mv;
  }
  function aiMove(s) {
    var who = s.turn, hand = s.hands[who], R = s.rules, plays = hand.filter(function (c) { return playableFor(s, c); });
    if (!plays.length) {
      if (s.chain !== null || s.drew) return { k: 'end' };
      return (s.owe > 0 || canDraw(s)) ? { k: 'draw' } : { k: 'end' };
    }
    var minO = s.hands[fewestOther(s, who)].length, nextN = s.hands[mod(who + s.dir, s.players)].length;
    function pri(c) {
      var p = c.r === 8 ? -100 : pts(c);
      if (R.swap7 && c.r === 7) p += hand.length > minO + 1 ? 80 : -20;
      if (R.zero && c.r === 10) p += hand.length >= minO + 2 ? 70 : -10;
      if (nextN <= 2 && ((R.twoDraw && c.r === 2) || (R.skip && c.r === 12))) p += 30;
      return p;
    }
    plays.sort(function (a, b) { return pri(b) - pri(a); });
    return shapeMv(s, who, plays[0], false, true);
  }
  function step(s) {
    if (autoOwe(s)) return apply(s, { k: 'draw' });
    if (s.jumper >= 0) {
      var j = s.jumper, tw = s.hands[j].filter(function (x) { return isTwin(s, x); })[0];
      if (tw && canJump(s, j, tw)) return apply(s, shapeMv(s, j, tw, true, true));
    }
    return apply(s, aiMove(s));
  }
  function autoOwe(s) { return s.turn === 0 && s.owe > 0 && !(s.rules.stack && s.rules.twoDraw && s.hands[0].some(function (c) { return c.r === 2; })); }
  function pending(s) { return s.winner < 0 && (s.turn !== 0 || s.jumper >= 0 || autoOwe(s)); }
  function sig(s) {
    return s.hands.map(function (h) { return h.map(function (c) { return c.id; }).sort().join(','); }).join('|') + '#' + s.stock.length + '#' + topOf(s.discard).id + '#' + s.suit + '#' + s.turn + '#' + s.dir +
      '#' + s.owe + '#' + s.chain + '#' + s.drew + '#' + s.called + '#' + s.winner;
  }

  function needCall(s) { var h = s.hands[0]; return s.rules.announce && s.rules.penalty && !s.called && h.length === 2; }
  function getHints(s, seen) {
    var out = [], hand = s.hands[0], R = s.rules;
    if (s.turn !== 0 || s.winner >= 0) return out;
    function add(mv, score) {
      if (!legal(s, mv)) return;
      var ns = apply(s, mv); if (seen && seen.has(sig(ns))) return;
      out.push({ mv: mv, score: score });
    }
    var plays = hand.filter(function (c) { return playableFor(s, c); });
    if (plays.length && needCall(s)) add({ k: 'call' }, 300);
    var minO = s.hands[fewest(s, 0)].length;
    plays.forEach(function (c) {
      var sc = c.r === 8 ? 20 : 50 + pts(c);
      if (R.swap7 && c.r === 7) sc += hand.length > minO + 1 ? 60 : -30;
      if (R.zero && c.r === 10) sc += hand.length >= minO + 2 ? 55 : -20;
      add(shapeMv(s, 0, c, false, false), sc);
    });
    if (s.chain !== null || s.drew) add({ k: 'end' }, 5);
    else if (!plays.length) add(s.owe > 0 || canDraw(s) ? { k: 'draw' } : { k: 'end' }, 10);
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }
  function describe(s, mv) {
    var R = s.rules;
    if (mv.k === 'call') return 'Call "Last card!" first, so the next card does not cost you a penalty';
    if (mv.k === 'end') return s.chain !== null || s.drew ? 'End your turn' : 'Nothing to play or draw, so pass';
    if (mv.k === 'draw') return s.owe > 0 ? 'Take the ' + s.owe + ' penalty cards' : R.four ? 'You cannot play, so take four cards from the stock' : 'You cannot play, so draw a card from the stock';
    var c = findCard(s.hands[mv.who || 0], mv.id);
    return (mv.k === 'jump' ? 'Jump in with ' : 'Play ') + cardName(c) +
      (c.r === 8 && !R.roulette ? ' and call ' + SUITS[mv.suit] + ', the suit you hold most of' : '') +
      (c.r === 7 && R.swap7 ? ' and swap hands with ' + NAMES[mv.swap] + ' (' + s.hands[mv.swap].length + ' cards)' : '');
  }
  function status(s) {
    var R = s.rules, lead = s.log ? s.log + ' ' : '';
    if (s.winner >= 0) {
      return (s.log ? s.log + ' ' : '') + (s.loser === 0 ? 'You lose this one.' : s.winner === 0 ? 'You win!' : NAMES[s.winner] + ' wins.');
    }
    if (s.turn !== 0) return lead + NAMES[s.turn] + ' is playing…' + (R.jump && cleanTurn(s) && s.hands[0].some(function (c) { return isTwin(s, c); }) ? ' You can jump in with the matching card!' : '');
    if (autoOwe(s)) return lead + 'You must draw ' + s.owe + ' cards…';
    if (s.owe > 0) return lead + 'You owe ' + s.owe + ' cards. ' + (R.stack && R.twoDraw && s.hands[0].some(function (c) { return c.r === 2; }) ? 'Play a 2 to pass it on, or click the stock to take them.' : 'Click the stock to take them.');
    if (s.chain !== null) return lead + 'Play another ' + RANK_LABELS[s.chain - 1] + ', or press E to end your turn.';
    if (hasPlay(s)) return lead + (s.drew ? 'You can play the card you drew, or press E to end your turn.' : 'Your turn. Match ' + SUITS[s.suit] + ' or the rank, or play any 8.') + (needCall(s) ? ' Press L to call Last card first.' : '') + ' H for a hint.';
    return lead + (canDraw(s) ? (R.four ? 'No card to play. Click the stock — it will cost four cards.' : 'No card to play. Click the stock to draw.') : 'Nothing left to draw. Press E to pass.');
  }
  function playMv(s, c, jump) {
    var R = s.rules, base = { k: jump ? 'jump' : 'play', id: c.id }, i, opts = [];
    if (jump) base.who = 0;
    function sw(extra) { return Object.assign({}, base, extra); }
    if (c.r === 7 && R.swap7) {
      for (i = 1; i < s.players; i++) opts.push({ label: NAMES[i] + ' (' + s.hands[i].length + ')', glyph: '⇄', name: NAMES[i] + ' · ' + s.hands[i].length + ' cards', mv: sw({ swap: i }) });
      return { choose: { prompt: 'Swap hands with…', options: opts } };
    }
    if (c.r === 8 && !R.roulette) {
      return { choose: { prompt: 'Choose the new suit', options: [0, 1, 2, 3].map(function (su) { return { label: SUITS[su] + ' ' + SUIT_NAMES[su], glyph: SUITS[su], name: SUIT_NAMES[su].charAt(0).toUpperCase() + SUIT_NAMES[su].slice(1), red: isRedS(su), mv: sw({ suit: su }) }; }) } };
    }
    return { mv: base };
  }
  GAMES.crazy8 = {
    id: 'crazy8', title: 'Crazy Eights', cols: 8, fitH: 4.7, noUndo: true, actionsOnTable: true,
    tip: 'Click a card that matches the suit or rank of the top card. Eights are wild. Click the stock only when you cannot play. First to empty their hand wins. Open Settings (the gear) to switch house rules on and off.',
    option: { key: 'opp', label: 'Number of opponents', values: [{ v: 1, label: '1 bot' }, { v: 2, label: '2 bots' }, { v: 3, label: '3 bots' }], def: 2 },
    events: function (s) { return s.events || []; },
    rulesNote: 'Eights are always wild.', canEditRules: function (s) { return s.moves === 0 || s.winner >= 0; }, rules: clone(DEFAULTS), ruleDefs: DEFS, rulePresets: PRESETS, ruleDefaults: DEFAULTS, rulesKey: 'sol-rules-crazy8',
    rulesLine: function (r) { var on = DEFS.filter(function (d) { return r[d.key]; }).map(function (d) { return d.name + (d.sub ? ' (' + r[d.sub.key] + ')' : ''); }); return on.length ? 'House rules: ' + on.join(' · ') : 'House rules: none, classic eights'; },
    aiDelay: function (s) { return s.rules.jump ? 1300 : 750; },
    newState: newState,
    actions: function (s) {
      if (s.winner >= 0 || s.turn !== 0) return [];
      var out = [];
      if (s.rules.announce && s.hands[0].length === 2) out.push({ label: 'Last card!', key: 'l', mv: { k: 'call' } });
      if (s.chain !== null || s.drew) out.push({ label: 'End turn', key: 'e', mv: { k: 'end' } });
      return out.filter(function (a) { return legal(s, a.mv); });
    },
    layout: function (s, g) {
      var cw = g.cw, ch = g.ch, slots = [], cards = [], n = s.players - 1, areaW = g.W / n, tagH = 24, i;
      for (i = 0; i < n; i++) {
        var hand = s.hands[i + 1], ax = i * areaW + (areaW - Math.min(areaW, cw * 4)) / 2, span = Math.min(areaW, cw * 4) - cw;
        var step = hand.length > 1 ? Math.min(cw * 0.3, span / (hand.length - 1)) : 0;
        slots.push({ key: 'opp:' + i, x: ax, y: 0, w: Math.min(areaW, cw * 4), h: tagH, cls: 'tag', label: (s.turn === i + 1 && s.winner < 0 ? '▶ ' : '') + NAMES[i + 1] + ' · ' + hand.length + (hand.length === 1 ? ' card' : ' cards') });
        hand.forEach(function (c, k) { cards.push(placeCard(c, ax + k * step, tagH + 4, k + 1, false)); });
      }
      var my = tagH + 4 + ch + g.rowGap * 1.4;
      slots.push({ key: 'stock', x: g.col(3), y: my, label: '' });
      slots.push({ key: 'discard', x: g.col(4) + cw * 0.15, y: my });
      slots.push({ key: 'suit', x: g.col(5) + cw * 0.4, y: my + ch * 0.3, w: cw * 1.6, h: tagH * 2, cls: 'tag', label: 'Suit: ' + SUITS[s.suit] + (s.dir < 0 ? ' ↺' : '') });
      s.stock.forEach(function (c, k) { cards.push(placeCard(c, g.col(3), my, k + 1, false)); });
      s.discard.forEach(function (c, k) { cards.push(placeCard(c, g.col(4) + cw * 0.15, my, k + 1, true)); });
      var btnH = 52, by = my + ch + g.rowGap * 0.8, ly = by + btnH + 8, hy = ly + tagH + 4, mine = s.hands[0], W = g.W - cw;
      var acts = s.turn === 0 && s.winner < 0 ? GAMES.crazy8.actions(s) : [], bw = Math.min(Math.max(cw * 2.4, 150), (g.W - 12) / Math.max(acts.length, 1)), bx = (g.W - (acts.length * bw + (acts.length - 1) * 12)) / 2;
      acts.forEach(function (a, i) { slots.push({ key: a.mv.k === 'call' ? 'call' : 'end', x: bx + i * (bw + 12), y: by, w: bw, h: btnH, cls: 'bigbtn', label: a.label + '  [' + a.key.toUpperCase() + ']' }); });
      slots.push({ key: 'hand', x: 0, y: ly, w: g.W, h: tagH, cls: 'tag', label: (s.turn === 0 && s.winner < 0 ? '▶ ' : '') + 'Your hand · ' + mine.length + (mine.length === 1 ? ' card' : ' cards') });
      var natural = cw + g.gap, stepH = mine.length > 1 ? Math.min(natural, W / (mine.length - 1)) : 0, rows = 1, perRow = mine.length;
      if (stepH < cw * 0.4) { stepH = cw * 0.4; perRow = Math.floor(W / stepH) + 1; rows = Math.ceil(mine.length / perRow); }
      var rowW = Math.min(mine.length, perRow) > 1 ? (Math.min(mine.length, perRow) - 1) * stepH + cw : cw, x0 = Math.max(0, (g.W - rowW) / 2);
      mine.forEach(function (c, k) { var r = Math.floor(k / perRow), q = k % perRow; cards.push(placeCard(c, x0 + q * stepH, hy + r * ch * 0.55, k + 1 + r * 40, true)); });
      return { slots: slots, cards: cards, height: hy + (rows - 1) * ch * 0.55 + ch + 8 };
    },
    where: function () { return null; },
    grab: function (s, id) {
      if (s.hands[0].some(function (c) { return c.id === id; })) return { ids: [id], key: 'hand', drag: false };
      if (s.stock.some(function (c) { return c.id === id; })) return { stock: true };
      return null;
    },
    tap: function (s, src) {
      if (s.winner >= 0) return {};
      var mine = s.hands[0].map(function (c) { return c.id; });
      if (src.kind === 'slot' && (src.key === 'call' || src.key === 'end')) { var am = { k: src.key }; return legal(s, am) ? { mv: am } : {}; }
      if (src.kind === 'stock' || (src.kind === 'slot' && src.key === 'stock')) {
        if (s.turn !== 0) return {};
        var m = s.owe > 0 || (s.chain === null && !s.drew && canDraw(s) && !hasPlay(s)) ? { k: 'draw' } : { k: 'end' };
        return legal(s, m) ? { mv: m } : { shake: mine };
      }
      if (src.kind !== 'card') return {};
      var c = findCard(s.hands[0], src.id);
      if (!c) return {};
      if (s.turn !== 0) return canJump(s, 0, c) ? playMv(s, c, true) : { shake: [src.id] };
      if (!playableFor(s, c)) return { shake: [src.id] };
      return playMv(s, c, false);
    },
    moveFor: function () { return null; },
    legal: legal, legalAny: legalAny, apply: apply, sig: sig, step: step, pending: pending, status: status,
    won: function (s) { return s.winner === 0; },
    over: function (s) { return s.winner >= 0; },
    overMsg: function (s) {
      if (s.loser === 0) return 'You hit the mercy limit';
      if (s.loser > 0) return NAMES[s.loser] + ' hit the mercy limit and ' + NAMES[s.winner] + ' wins';
      return s.log && /Nobody can play/.test(s.log) ? 'Stalemate: ' + NAMES[s.winner] + ' holds the fewest cards' : NAMES[s.winner] + ' went out first';
    },
    canAutoFinish: function () { return false; }, autoFinish: function () { return null; },
    hints: getHints, describe: describe,
    marks: function (s, mv) {
      if (mv.k === 'play' || mv.k === 'jump') return { src: [mv.id], dst: [], slots: ['discard'] };
      if (mv.k === 'draw') return { src: s.stock.length ? [topOf(s.stock).id] : [], dst: [], slots: [] };
      return { src: [], dst: [], slots: [] };
    },
    stats: function (s) { return { score: { label: 'Your cards', value: s.hands[0].length }, moves: { label: 'Turns', value: s.moves }, extra: { label: 'Stock', value: s.stock.length } }; },
    extra: function (s) { return { label: 'Stock', value: s.stock.length }; },
    cascade: function () { var out = []; for (var su = 0; su < 4; su++) for (var r = 13; r >= 1; r--) out.push({ id: su * 13 + r - 1, r: r, s: su, slot: 'discard' }); return out; }
  };
  ['layout', 'tap', 'apply', 'step', 'status', 'describe', 'hints', 'overMsg', 'marks', 'actions', 'legal', 'legalAny', 'pending'].forEach(function (k) {
    var f = GAMES.crazy8[k];
    GAMES.crazy8[k] = function (s) { useNames(s); return f.apply(null, arguments); };
  });
})();
