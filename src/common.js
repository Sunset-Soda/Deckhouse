/* ===== shared card helpers ===== */
var SUITS = ['♠︎', '♥︎', '♦︎', '♣︎'];
var SUIT_NAMES = ['spades', 'hearts', 'diamonds', 'clubs'];
var RANK_LABELS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
var GAMES = {};
function isRedS(s) { return s === 1 || s === 2; }
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function topOf(a) { return a[a.length - 1]; }
function mkCard(id, r, s, up) { return { id: id, r: r, s: s, up: !!up }; }
function stdCard(id, up) { var b = id % 52; return mkCard(id, b % 13 + 1, Math.floor(b / 13), up); }
function shuffle(a, rand) {
  rand = rand || Math.random;
  for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
function cardName(c) { return RANK_LABELS[c.r - 1] + SUITS[c.s]; }
function placeCard(c, x, y, z, up) { return { id: c.id, r: c.r, s: c.s, up: up === undefined ? !!c.up : up, x: x, y: y, z: z }; }

/* ---- shared helpers for the games against computer players ---- */
var BOT_NAMES = ['Maya', 'Theo', 'Ivy', 'Jasper', 'Luna', 'Felix', 'Nora', 'Oscar', 'Zara', 'Milo', 'Ruby', 'Hugo', 'Esme', 'Kai', 'Piper', 'Leo', 'Wren', 'Atlas', 'Juno', 'Rex', 'Sage', 'Finn', 'Dot', 'Otto', 'Cleo', 'Bo', 'Pip', 'Moxie', 'Gus', 'Tilly', 'Ace', 'Birdie', 'Nico', 'Poppy', 'Sunny', 'Ziggy'];
function botNames(n, rand) {
  var pool = BOT_NAMES.slice(), out = ['You'], i;
  rand = rand || Math.random;
  for (i = 0; i < n; i++) out.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  return out;
}
function pointsOf(c) { return c.r >= 10 ? 10 : c.r; }
/* a hand in a row (wrapping when there are many cards), centred; returns the placed cards and the height used */
function fanHand(g, list, y, up, z0) {
  var cw = g.cw, ch = g.ch, W = g.W - cw, natural = cw + g.gap, n = list.length;
  var step = n > 1 ? Math.min(natural, W / (n - 1)) : 0, rows = 1, per = n || 1;
  if (step < cw * 0.4) { step = cw * 0.4; per = Math.floor(W / step) + 1; rows = Math.ceil(n / per); }
  var rowW = Math.min(n, per) > 1 ? (Math.min(n, per) - 1) * step + cw : cw, x0 = Math.max(0, (g.W - rowW) / 2), cards = [];
  list.forEach(function (c, k) { var r = Math.floor(k / per), q = k % per; cards.push(placeCard(c, x0 + q * step, y + r * ch * 0.55, (z0 || 0) + k + 1 + r * 40, up)); });
  return { cards: cards, height: (rows - 1) * ch * 0.55 + ch };
}
/* a face-down fan squeezed into a given width, starting at x */
function backFan(g, list, x, y, width, z0) {
  var cw = g.cw, n = list.length, step = n > 1 ? Math.min(cw * 0.3, (width - cw) / (n - 1)) : 0;
  return list.map(function (c, k) { return placeCard(c, x + k * step, y, (z0 || 0) + k + 1, false); });
}
