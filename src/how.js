/* ===== How to play: shown from the "How to play" button, one entry per game ===== */
(function () {
  var HOW = {
    klondike: {
      goal: 'Build all four suits up from Ace to King on the foundation piles at the top right.',
      play: [
        'The seven columns hold hidden cards (face down) and a face-up card on top. Build columns down in alternating colours, for example a red 6 on a black 7.',
        'You can move a card, or a whole run of face-up cards, onto another column. Moving a card off a hidden one turns it over.',
        'Only a King (with anything on it) can go into an empty column.',
        'Click the stock to turn over cards onto the waste pile (1 or 3 at a time, your choice in the options). When the stock runs out, click it again to flip the waste back over.',
        'Drag cards, or click a card and then where it goes. Double-click a card to send it to its best spot, usually the foundation.'
      ],
      tips: ['Turn over hidden cards whenever you can.', 'Do not empty a column unless a King is ready to fill it.', 'Aces and 2s can go up right away, but keep mid-rank cards on the table if they might be needed to build on.']
    },
    freecell: {
      goal: 'Move every card to the four foundation piles, building each suit from Ace to King.',
      play: [
        'All 52 cards are face up in eight columns. Build columns down in alternating colours.',
        'The four free cells at the top left each hold one card. Use them as temporary parking.',
        'You can move several cards at once as a run, but only as many as your empty free cells and empty columns allow.',
        'Any card can go into an empty column.',
        'Drag, or click a card then where it goes. Double-click sends a card to the foundation, a column or a free cell.'
      ],
      tips: ['Try not to fill the free cells early.', 'Empty a column to give yourself room to manoeuvre.', 'Look for the Aces and 2s buried in the columns first.']
    },
    spider: {
      goal: 'Clear all the cards by building complete runs from King down to Ace in one suit. Each finished run leaves the table.',
      play: [
        'Build columns down in rank, any suit: a 6 can go on a 7 of any suit.',
        'You can only move a run if all its cards are the same suit and in order.',
        'When you are stuck, click the stock to deal one new card onto every column. Every column needs at least one card first.',
        'An empty column takes any card or run.',
        'Choose 1, 2 or 4 suits in the options. One suit is the easiest, four suits is very hard.'
      ],
      tips: ['Aim to make same-suit runs so you can move them.', 'Try to empty a column early, and save the stock for when you have no other moves.']
    },
    yukon: {
      goal: 'Build all four suits up from Ace to King on the foundation piles.',
      play: [
        'All cards are dealt: seven columns with hidden cards under a row of face-up ones. There is no stock.',
        'Build columns down in alternating colours.',
        'The twist: you can move any face-up card, together with every card on top of it, even if they are not in order.',
        'Only a King (with its cards) can go into an empty column.',
        'Drag, or click a card then where it goes. Double-click sends a card to the foundation.'
      ],
      tips: ['Flip hidden cards over as early as possible.', 'Moving a card with a messy pile on top is fine, just be sure you can put it back.']
    },
    golf: {
      goal: 'Clear all seven columns by moving their bottom cards onto the waste pile.',
      play: [
        'Only the bottom (uncovered) card of each column can be played.',
        'Play a card that is exactly one rank higher or lower than the top card of the waste pile. Suit does not matter.',
        'Ranks do not wrap around: a King only connects to a Queen, and an Ace only connects to a 2.',
        'When nothing fits, click the stock to turn over a new card onto the waste pile.',
        'The game ends when you clear the columns, or when the stock is empty and no card fits.'
      ],
      tips: ['Look for long chains before you draw. A run like 5, 4, 3, 4, 5 clears many cards in one go.', 'Keep an eye on which column hides the cards you need.']
    },
    pyramid: {
      goal: 'Clear the whole pyramid by removing cards in pairs that add up to 13.',
      play: [
        'A card is free when no other card overlaps it. Only free cards can be used.',
        'Click two free cards that add up to 13: Ace = 1, Jack = 11, Queen = 12. For example 6 and 7, or Queen and Ace.',
        'A King is worth 13, so click it on its own to remove it.',
        'Click the stock to turn a card onto the waste pile. The top waste card can be paired with a free pyramid card.',
        'You can turn the waste back into the stock twice.'
      ],
      tips: ['Free the cards at the bottom of the pyramid that block the most others.', 'Hold off on pairing cards if a better pair is hiding underneath.']
    },
    tripeaks: {
      goal: 'Clear all three peaks. Aim to make long runs without drawing.',
      play: [
        'The cards at the bottom of the peaks are face up. Covered cards turn over when the cards on top of them are gone.',
        'Click a free card that is one rank above or below the card on the waste pile. Suit does not matter, and Ace connects to King both ways.',
        'When nothing fits, click the stock to turn a new card onto the waste pile.',
        'Clear the peaks to win, or run out of stock with no move left to lose.'
      ],
      tips: ['Check the whole board for a long chain before you play the first card.', 'Uncover the cards that unlock the most hidden cards first.']
    },
    accordion: {
      goal: 'Squeeze all 52 cards into a single pile.',
      play: [
        'The cards start in a row of 52 piles (shown wrapping across the table). Only the top card of each pile matters.',
        'Move a pile onto the pile directly to its left, or the pile three places to its left, if the top cards match in suit or in rank.',
        'The whole pile moves, and the row closes up behind it.',
        'Click a card to move it. If both moves are possible, a box asks which one you want.',
        'You lose when there are two or more piles left and no moves.'
      ],
      tips: ['Before moving, think about what the new top card will match next.', 'Jumping over two piles often keeps more options open than moving one place.']
    },
    crazy8: {
      goal: 'Be the first to play all your cards.',
      play: [
        'On your turn play a card that matches the top card of the discard pile by suit or by rank.',
        'An 8 is wild: play it any time and name the suit that the next player must follow.',
        'If you cannot play, click the stock to draw. With the default rules you keep drawing until you can play.',
        'House rules add action cards. By default a 2 makes the next player draw two, an Ace reverses direction, a Queen skips a player, and a card matching the top card exactly can be played out of turn (jump-in).',
        'When you are about to play your second-to-last card you must call Last card! with the big button (or L) first, or you draw two. The gear button (Settings, House rules tab) lists exactly what is switched on, and lets you change the rules before your first move or after a game ends.'
      ],
      tips: ['Save your 8s for when you are stuck.', 'Play the suit you hold most of when choosing a new suit.', 'Watch the bots\' card counts and use skips and draw cards on the one closest to going out.']
    },
    gofish: {
      goal: 'Collect the most books. A book is all four cards of one rank (two with the Pairs rule).',
      play: [
        'On your turn click one of your cards to ask another player for that rank. You must hold at least one card of that rank.',
        'If they have any, they give you all of them and you ask again.',
        'If they have none they say "Go fish" and you draw a card from the pool. If it is the rank you asked for you go again (with the default Lucky fish rule), otherwise the turn passes.',
        'Complete a book and it is laid down in front of you automatically.',
        'The game ends when all the books are made. The most books wins, and a tie counts as a win. The gear button (Settings, House rules tab) lets you turn house rules on and off before the first move.'
      ],
      tips: ['Ask for the rank you hold most of.', 'If a player has just asked for a rank, they hold it, so ask them for it.']
    },
    hearts: {
      goal: 'Finish the hand with the fewest points. Each heart is worth 1 point and the Queen of Spades is worth 13.',
      play: [
        'You play against three bots. Each of you has 13 cards. The player with the 2 of clubs leads it.',
        'Each trick, everyone plays one card. You must follow the suit that was led if you can. The highest card of the led suit takes the trick and the cards in it (and their points) and leads next.',
        'Hearts cannot be led until a heart has been played in an earlier trick. In the very first trick nobody can play a heart or the Queen of Spades unless they have no choice.',
        'If you cannot follow suit you can play anything: it is the time to dump hearts or the Queen of Spades.',
        'Shooting the moon: if one player takes all 26 points, that player scores 0 and everyone else scores 26.',
        'The hand ends after 13 tricks. The lowest score wins, and a tie for lowest counts as a win.'
      ],
      tips: ['Lead low cards and try to dodge the tricks that hold points.', 'Throw the Queen of Spades and high hearts on someone else when you are void in a suit.', 'Press H and the hint explains why it picks each card.']
    },
    gin: {
      goal: 'Get your unmatched cards (deadwood) down to 10 points or less, then knock with a lower total than your opponent.',
      play: [
        'Each of you has 10 cards. Melds are sets (three or four cards of the same rank) or runs (three or more in a row of the same suit, Ace low).',
        'Every card not in a meld is deadwood: Ace = 1, face cards = 10, other cards at face value. Your melds are grouped on the left of your hand with your deadwood count above it.',
        'On your turn draw one card, from the stock or the top of the discard pile, then discard one card. You may not discard the card you just took from the discard pile.',
        'After a discard that leaves 10 or less deadwood you can knock to end the hand. Click the card to discard and choose Knock. With 0 deadwood you go gin.',
        'If your deadwood is lower than your opponent\'s, you win. If theirs is equal or lower, you are undercut and they win. There are no lay-offs in this version.'
      ],
      tips: ['Keep cards that are close to a meld, such as two of a rank or two in a row.', 'Discard high unmatched cards early.']
    },
    blackjack: {
      goal: 'Get closer to 21 than the dealer without going over.',
      play: [
        'Number cards count as their number, Jack, Queen and King count as 10, and an Ace counts as 11 or 1, whichever is better.',
        'You and the dealer each get two cards. One of the dealer\'s cards is face down.',
        'Hit takes another card. Stand keeps what you have. Double takes exactly one more card for twice the bet and is only allowed on your first two cards.',
        'If you go over 21 you bust and lose. The dealer then reveals their card and must draw until reaching 17 or more.',
        'A winning hand pays the bet. A two-card 21 (blackjack) pays 3 to 2. A tie is a push and the bet comes back.',
        'Your chips carry over between hands. Pick the bet size in the options. If you run out you are topped up to 500.'
      ],
      tips: ['Press H for the basic-strategy move.', 'Hitting a hard 12 to 16 is risky; against a dealer 2 to 6 it is usually better to stand.']
    }
  };
  Object.keys(HOW).forEach(function (id) { if (GAMES[id]) GAMES[id].how = HOW[id]; });
})();
