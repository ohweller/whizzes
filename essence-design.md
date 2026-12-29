# Essence and neighbors
Mechanisms and prize spaces were given by the owner. People, powers, helper numbers, art and wording are our own.
All numbers and rule texts: src/essence.js. People: src/people.js only. Rules: src/engine.js. Bots: src/essencebots.js. Balance: node tools/essence.mjs.

- Count, before the bonus die: 1 for each color (not white, big pot counts, chips set aside do not), 1 for whites at exactly 7, 1 for each player next to you who fizzled. Spaces 0 to 10.
- Spaces 1, 3, 5: a rat tail next round. 7, 8: 1 point. 9, 10: 2 points. Last round: 1 point a space and nothing else.
- Essence stays through the next drawing part as fuel. peek, edge, climber and scrap spend it; tidy6, collect, twins and thrift pay at once by space.
## Decided while building
- Going down is offered at 2, 4, 6 (to a rat tail) and at 7, 8 (to 5). The marker, and so next round's essence, goes down too.
- An essence rat tail adds to the usual rat tails, so Locoweed 1 counts it.
- scrap: the white 1 is away for this round only. For good was far too strong when it can be bought again and again.
- peek: no shaking until the chip is drawn.
- Essence counts a shielded fizzle as a fizzle.
- Helpers after the scores (tow, band, photo) are used at the stall, or on the ruby page when there was no stall.
- Locoweed 6 (11 coins, only with Essence on): moves 1, and each one in the pot is 1 more space on top of the color. Turning Essence off turns it off too. Surprise me picks a locoweed version, or none, only with Essence on.
