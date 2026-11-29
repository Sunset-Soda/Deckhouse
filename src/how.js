/* ===== How to play: shown from the "How to play" button, one entry per game =====
 * idea:    the whole game in one plain sentence
 * goal:    how you win
 * play:    short numbered steps
 * example: worked pictures. Each scene is { say, rows: [{ label?, cards: [...] }] }.
 *          Card tokens: '6♠' a card, '*6♠' highlighted, '~6♠' faded, '6♠/9♠' a pile (6♠ on top of 9♠), '→' an arrow.
 * tips:    a few pointers */
(function () {
  var HOW = {
    klondike: {
      idea: 'Move cards between columns to uncover the hidden ones, then send every card up to the four piles at the top right, Ace first.',
      goal: 'Get all 52 cards onto the four foundation piles, one pile per suit, Ace up to King.',
      play: [
        'The seven columns start with face-down cards and one face-up card on top.',
        'Stack cards on a column going DOWN in number and switching colour: a red 6 goes on a black 7.',
        'You can move one card or a whole stack of face-up cards. When you move the last face-up card off a column, the card under it flips over.',
        'Only a King can go into an empty column.',
        'Click the stock (top left) to turn over a card. Cards you can use are on the pile next to it.',
        'Aces go to the foundation first. Then 2, 3, 4… of the same suit on top of them.'
      ],
      example: [
        { say: 'The red 6 can go onto the black 7 (one number lower, different colour).', rows: [{ cards: ['7♣', '←', '*6♦'] }] },
        { say: 'It cannot go onto the black 5 (wrong number) or the red 7 (same colour).', rows: [{ cards: ['~5♠', '✗', '6♦', '✗', '~7♥'] }] }
      ],
      tips: ['Turn over hidden cards whenever you can.', 'Do not empty a column unless a King is ready to fill it.', 'Press H for a hint.']
    },
    freecell: {
      idea: 'Everything is face up. Use the four free cells as parking spots while you rearrange the columns, then send cards up to the foundations.',
      goal: 'Get all 52 cards onto the four foundation piles, Ace up to King, one pile per suit.',
      play: [
        'Stack cards on a column going DOWN in number and switching colour: a red 6 goes on a black 7.',
        'The four free cells (top left) each hold one card. Put a card there to get it out of the way, take it back out when you can place it.',
        'You can move a few cards at once. The more free cells and empty columns you have, the longer the stack you can move.',
        'Any card can go into an empty column.',
        'Aces and then 2, 3, 4… of the same suit go up to the foundations (top right).'
      ],
      example: [
        { say: 'You need the 4♥ that sits under the K♠. Park the K♠ in a free cell, then the 4♥ is free to move.', rows: [{ label: 'Column', cards: ['4♥/K♠'] }, { label: 'Free cell', cards: ['*K♠'] }] }
      ],
      tips: ['Try not to fill the free cells early.', 'Empty a column to give yourself room.', 'Dig out the Aces and 2s first.']
    },
    spider: {
      idea: 'Build full King-to-Ace runs of a single suit. Each finished run disappears. Clear them all.',
      goal: 'Remove all eight complete runs (King down to Ace, all one suit).',
      play: [
        'Stack cards on a column going DOWN in number, any suit: a 6 can go on any 7.',
        'But you can only pick up a stack if it is all the same suit and in order. Mixed stacks are stuck together.',
        'When you complete King, Queen… down to Ace in one suit, that run leaves the table by itself.',
        'Stuck? Click the stock to deal one new card onto every column. Every column must have at least one card first.',
        'Any card or run can go into an empty column.'
      ],
      example: [
        { say: 'The 6♥ can go on the 7♠ (one number lower, suit does not matter). Here a same-suit stack (6♥ with the 5♥ on it) moves as one piece.', rows: [{ cards: ['7♠', '←', '*5♥/6♥'] }] }
      ],
      tips: ['Aim for same-suit runs so you can move them later.', 'Empty a column early. Use the stock only when you have no other move.', 'One suit in the options is the easy mode.']
    },
    yukon: {
      idea: 'Like Klondike, but there is no stock and you can move any face-up card together with everything on top of it.',
      goal: 'Get all 52 cards onto the four foundation piles, one pile per suit, Ace up to King.',
      play: [
        'All the cards are dealt out. Some are face down; flip them by moving the face-up cards off them.',
        'Stack cards on a column going DOWN in number and switching colour: a red 6 goes on a black 7.',
        'The twist: pick up any face-up card and the whole pile on top of it moves with it, in any order. Only the bottom card of the group has to fit.',
        'Only a King (with whatever is on it) can go into an empty column.',
        'Aces go up first, then 2, 3, 4… of the same suit.'
      ],
      example: [
        { say: 'You want to put the red 6♦ onto the black 7♣. Move the 6♦ and the two cards sitting on it. Only the 6♦ needs to fit.', rows: [{ cards: ['7♣', '←', '*6♦', '9♠', '2♥'] }] }
      ],
      tips: ['Flip hidden cards over as early as you can.', 'Moving a messy pile is fine, just make sure you can sort it out later.']
    },
    golf: {
      idea: 'Play the bottom card of any column onto the pile if it is one higher or one lower than the pile’s top card. Clear all the columns.',
      goal: 'Remove every card from the seven columns.',
      play: [
        'Look at the top card of the pile at the bottom. This is the card you must match.',
        'You can play a column’s bottom card (the one with nothing below it) if it is one number higher or one number lower. Suit does not matter.',
        'The card you played becomes the new top card. Keep going as long as something fits.',
        'Numbers do not wrap: a King only goes with a Queen, and an Ace only goes with a 2.',
        'When nothing fits, click the stock to turn over a new card onto the pile.'
      ],
      example: [
        { say: 'The pile shows 7♣. The 6♦ and the 8♥ are one lower and one higher, so either can be played. The K♠ cannot.', rows: [{ label: 'Pile', cards: ['7♣'] }, { label: 'Bottom cards', cards: ['*6♦', '*8♥', '~K♠', '~3♣'] }] },
        { say: 'Play the 8♥. Now the pile shows 8♥, so a 9 or a 7 fits next. A chain like 6, 7, 8, 7, 6 clears lots of cards in one go.', rows: [{ label: 'Pile', cards: ['*8♥'] }] }
      ],
      tips: ['Look for long chains before you draw from the stock.', 'Watch which column hides the cards you need.']
    },
    pyramid: {
      idea: 'Remove cards in pairs that add up to 13. Clear the whole pyramid.',
      goal: 'Remove all the cards in the pyramid.',
      play: [
        'A card is “free” when no other card is lying over it. You can only use free cards.',
        'Click two free cards that add up to 13 to remove them. Ace = 1, Jack = 11, Queen = 12.',
        'A King is worth 13 by itself, so click it alone to remove it.',
        'Click the stock to turn a card onto the waste pile. The top waste card counts as a free card too.',
        'You can turn the waste back into the stock twice.'
      ],
      example: [
        { say: 'These pairs add up to 13, so each pair can be removed:', rows: [{ cards: ['*6♣', '+', '*7♦', '=', '13'] }, { cards: ['*Q♠', '+', '*A♥', '=', '13'] }, { cards: ['*K♦', '=', '13', '(alone)'] }] }
      ],
      tips: ['Free the cards that block the most others first.', 'Hold off on a pair if a better match is hiding underneath.']
    },
    tripeaks: {
      idea: 'Play any free card that is one higher or one lower than the pile’s top card. Clear all three peaks.',
      goal: 'Remove every card from the three peaks.',
      play: [
        'Cards at the bottom of the peaks are face up. Others flip over once the cards covering them are gone.',
        'Click a face-up, uncovered card that is one higher or one lower than the top card of the pile at the bottom. Suit does not matter.',
        'Ace and King count as neighbours, so a King can go on an Ace and an Ace on a King.',
        'Click the stock to turn a new card onto the pile when nothing fits.',
        'You win when all the peaks are gone.'
      ],
      example: [
        { say: 'The pile shows 5♣. The 6♦ (one higher) and the 4♠ (one lower) both fit. The J♣ does not.', rows: [{ label: 'Pile', cards: ['5♣'] }, { label: 'Free cards', cards: ['*6♦', '*4♠', '~J♣'] }] }
      ],
      tips: ['Look across the whole board for a long chain before you play.', 'Uncover the cards that free the most hidden ones first.']
    },
    accordion: {
      idea: 'Pick up one pile and drop it on top of an earlier pile. You can only move LEFT, and only onto a pile that matches. Keep going until everything is one pile.',
      goal: 'End with all 52 cards in a single pile.',
      play: [
        'The cards start in a long row of single-card piles (it wraps onto several lines).',
        'Only the top card of a pile counts. For a single card, that is the card you see.',
        'Pick a pile. It can go onto the pile right next to it on the left, or onto the pile three places to the left. Not two, not four: only one or three.',
        'It can only go there if the top cards match: the same suit (both hearts, say) or the same number (both 6s).',
        'The whole pile moves, and the row closes up. The moved card is now the one on top.',
        'If both moves are possible you get to choose. If no pile can move and there is more than one left, the game is lost.'
      ],
      example: [
        { say: 'Here are five piles. We will try to move the last one, the 6♠.', rows: [{ cards: ['4♥', '9♠', '6♥', '2♣', '*6♠'] }] },
        { say: 'One place left is the 2♣: different suit and number, so no. Three places left is the 9♠: both spades, so yes!', rows: [{ cards: ['4♥', '*9♠', '6♥', '~2♣', '*6♠'] }] },
        { say: 'The 6♠ jumps three places left onto the 9♠. The row closes up. The pile now shows a 6♠ on top.', rows: [{ cards: ['4♥', '*6♠/9♠', '6♥', '2♣'] }] },
        { say: 'Now the 6♥ is right next to the 6♠ pile. Both are 6s, so it can move one place left.', rows: [{ cards: ['4♥', '*6♠/9♠', '*6♥', '2♣'] }] },
        { say: 'The row is shorter again. Keep matching the card on top of each pile with the one to its left, or three to its left.', rows: [{ cards: ['4♥', '6♥/6♠/9♠', '2♣'] }] }
      ],
      tips: ['Before you move, think about which card will be on top afterwards and what it can match.', 'Jumping three places can keep more options open than moving one place.', 'Press H for a hint. It shows which pile to move and where.']
    },
    crazy8: {
      idea: 'Match the top card of the pile by suit or number and get rid of all your cards before anyone else does. Eights are wild.',
      goal: 'Be the first to play all your cards.',
      play: [
        'On your turn, play a card that matches the top card by suit (both hearts) or by number (both 7s).',
        'An 8 can be played on anything. You then name the suit the next player has to match.',
        'Can’t play? Click the stock to draw. With the default rules you keep drawing until you get a card you can play.',
        'House rules add action cards (see the gear button, House rules). By default: a 2 makes the next player draw two, an Ace reverses direction, a Queen skips the next player, and an identical card can be played out of turn (jump-in).',
        'When you are about to play your second-to-last card, press the big Last card! button (or L) first, or you draw two.'
      ],
      example: [
        { say: 'The top card is 7♥. You hold these cards. Highlighted ones can be played; the 3♣ cannot.', rows: [{ label: 'Top card', cards: ['7♥'] }, { label: 'Your hand', cards: ['*7♣', '*K♥', '*8♠', '~3♣'] }] },
        { say: '7♣ matches the number. K♥ matches the suit. 8♠ is wild: play it and choose any suit.', rows: [] }
      ],
      tips: ['Save your 8s for when you are stuck.', 'When you choose a suit, pick the one you hold most of.', 'Use skips and draw cards on the bot with the fewest cards left.']
    },
    gofish: {
      idea: 'Ask other players for a number you hold. If they have it, you take their cards. Collect four of a kind to make a book.',
      goal: 'Make the most books. A book is all four cards of one number.',
      play: [
        'On your turn, click one of your cards. That asks another player for that number. You can only ask for a number you already hold.',
        'If they have any, they hand over all of them and you ask again.',
        'If they have none, they say “Go fish” and you draw a card. If you draw the number you asked for, you go again. Otherwise it is the next player’s turn.',
        'When you have all four cards of a number, the book is laid down for you.',
        'The game ends when every book is made. Most books wins. The gear button (House rules) can change the rules before your first move.'
      ],
      example: [
        { say: 'You hold two 9s. You ask Leo for 9s. Leo has one, so he gives you 9♦ and you now hold three 9s. You get to ask again.', rows: [{ label: 'Your hand', cards: ['*9♣', '*9♥', '5♠', '2♦'] }, { label: 'From Leo', cards: ['→', '*9♦'] }] }
      ],
      tips: ['Ask for the number you hold the most of.', 'If a player just asked for a number, they hold it. Ask them for it later.']
    },
    hearts: {
      idea: 'Four players, 13 tricks. Every heart costs you 1 point and the Queen of Spades costs 13. Take as few points as you can.',
      goal: 'Finish with the lowest score. Hearts are 1 point each, the Queen of Spades is 13.',
      play: [
        'Each player has 13 cards. Whoever holds the 2 of clubs starts.',
        'A trick is one card from each player. You MUST play the same suit as the first card if you have one.',
        'The highest card of that suit wins the trick. The winner takes the cards (and any points in them) and plays first in the next trick.',
        'If you have none of the suit, you may play anything. This is your chance to dump hearts or the Queen of Spades on someone else.',
        'Nobody can lead a heart until a heart has been played in an earlier trick. In the first trick no hearts or Queen of Spades unless you have no choice.',
        'Shoot the moon: if one player wins all 26 points, they score 0 and everyone else scores 26.'
      ],
      example: [
        { say: 'Someone leads a diamond. You hold diamonds, so you must play one. Your 3♦ is low, so someone else will probably win the trick.', rows: [{ label: 'Led', cards: ['9♦'] }, { label: 'Your hand', cards: ['*3♦', '~K♦', '~Q♠', '~7♥'] }] },
        { say: 'If you had no diamonds you could throw the Q♠ on whoever takes the trick, and that costs them 13 points.', rows: [] }
      ],
      tips: ['Play low cards to avoid winning tricks with points in them.', 'When you cannot follow suit, throw the Queen of Spades and high hearts.', 'Press H and the hint tells you why it picks that card.']
    },
    gin: {
      idea: 'Draw a card, discard a card, and group your hand into sets and runs. When the cards left over are worth 10 or less, knock.',
      goal: 'Knock with fewer leftover points than your opponent.',
      play: [
        'You hold 10 cards. A set is three or four cards of the same number. A run is three or more cards in a row of the same suit, Ace low.',
        'Cards that are not in a set or run are “deadwood” and count against you: Ace = 1, King, Queen and Jack = 10, other cards = their number.',
        'On your turn draw one card (from the stock or the top of the discard pile), then discard one card. You cannot discard the card you just picked from the discard pile.',
        'When your deadwood is 10 or less, click a card to discard and choose Knock. If it is 0, that is Gin.',
        'The lower total wins. If your opponent’s total is the same or lower, they undercut you and win instead.'
      ],
      example: [
        { say: 'A set, a run and some leftover cards (deadwood):', rows: [{ label: 'Set', cards: ['7♠', '7♥', '7♦'] }, { label: 'Run', cards: ['4♣', '5♣', '6♣'] }, { label: 'Deadwood', cards: ['9♥ (9)', 'K♠ (10)'] }] },
        { say: 'Those leftovers are worth 9 + 10 = 19. You need to get that down to 10 or less before you can knock. Discard the K♠ and you are at 9.', rows: [] }
      ],
      tips: ['Keep cards that are close to a set or run, like two of a number or two in a row.', 'Get rid of high leftover cards early.']
    },
    blackjack: {
      idea: 'Get a hand worth closer to 21 than the dealer’s, without going over 21.',
      goal: 'Beat the dealer’s hand without going over 21.',
      play: [
        'Number cards are worth their number. Jack, Queen and King are worth 10. An Ace is worth 11 or 1, whichever helps you.',
        'You and the dealer get two cards each. One of the dealer’s cards is face down.',
        'Hit takes another card. Stand keeps what you have. Double takes exactly one more card for twice the bet, and only on your first two cards.',
        'Go over 21 and you bust and lose. Then the dealer reveals their card and keeps drawing until they have 17 or more.',
        'Win and you get your bet. A two-card 21 (blackjack) pays 3 to 2. A tie is a push and you get your bet back.',
        'Your chips carry over. If you run out you are topped up to 500.'
      ],
      example: [
        { say: 'A♥ + 6♦: the Ace counts as 11, so you have 17. If you hit and a card would push you over 21, the Ace quietly counts as 1 instead.', rows: [{ label: 'You', cards: ['A♥', '6♦', '=', '17'] }, { label: 'Dealer', cards: ['10♣', '?'] }] },
        { say: 'K♠ + 6♦ is a hard 16 (no Ace to bend). Another card could bust you. Press H and the hint tells you whether to hit or stand.', rows: [{ label: 'You', cards: ['K♠', '6♦', '=', '16'] }] }
      ],
      tips: ['Press H for the basic-strategy move.', 'Against a dealer showing 2 to 6, it is usually best to stand on 12 or more.']
    }
  };
  Object.keys(HOW).forEach(function (id) { if (GAMES[id]) GAMES[id].how = HOW[id]; });
})();
