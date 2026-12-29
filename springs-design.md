# Hot Springs and Neighbors: our own expansion

Rebuilt from the designer's final report; the longer file was never saved. Where detail is missing, decide it, write it down here in your clone's copy, and flag it in your report. All numbers are guesses until measured with bots.

## Hot Springs trail
- After each round, each player goes 1 step up a 12-spot trail for each of these that is true of their pot:
  - 2 or more pumpkins
  - a chip of 4 or higher
  - 3 chips of one color (white does not count)
  - 4 or more whites (the sum, as everywhere else in the game). A fizzle always counts as this one.
- Take every prize you reach or pass. The trail never resets.
- Prizes on the spots: to be set by the builder: a mix of points, rubies, a pumpkin, start up 1. Fixed, no choices.
- Last round: prizes that are not points or rubies become 1 point each.
- Shown as a strip of 12 dots, and as its own step in the walk-through after a round.

## Neighbors: each player picks 1 of 2 at the start, all at once, public
A person is only a name, one line and a face. Powers have their own key. With 5 players two may share a power (only 8 exist).

| key | person for now | power |
|---|---|---|
| tidy6 | Dot Harkness | Stop safely with 6 or more chips and whites at 2 or less: 2 points |
| edge | Teo Urrutia | Each safe chip drawn with whites at 6 or more scores 1 point |
| twins | Priya Raman | You may buy two chips of the same color |
| peek | Walt Nakagawa | Once a round, peek at your next chip before you choose |
| thrift | Hamid Rostami | Leave the shop with 3 or more coins and gain a ruby |
| collect | Mabel Yoon | Game end: 2 points for each color you own 3 or more of |
| climber | Sam Delacroix | Climb 2 or more trail steps in one round: gain a ruby |
| scrap | Ingrid Solheim | Once a round, pay 3 rubies to scrap a white 1 for good |

Likely too strong: peek, twins, scrap. Likely too weak: tidy6, thrift.

## Helpers: 3 of 9 each game, each usable once per player, paid in rubies (cost)
| key | name | cost | power |
|---|---|---|---|
| lift | Lift Operator | 1 | Start this round 3 spaces further |
| fire | Fire Chief | 2 | White limit is 2 higher this round (likely too strong) |
| mail | Mail Carrier | 2 | Pick any chip in your bag to be your first chip |
| library | Librarian | 1 | See your next 3 chips |
| tow | Tow Truck | 1 | After a fizzle, start next round 4 further |
| band | Marching Band | 2 | Roll the bonus die, furthest or not |
| photo | Photographer | 2 | Score the number on your last chip |
| trade | Trading Post | 1 | Hand back a chip for its price in coins |
| guide | Trail Guide | 2 | Climb 2 extra trail steps |

## Order of work
1. Trail, plus tidy6, edge, thrift, collect, and the two-card pick (existing question box).
2. climber, twins. 3. peek, scrap. 4. Helpers: lift, tow, band, photo, guide first; then fire, mail, library, trade.
Watch: the "4 or more whites" step may raise fizzle rates.

## What was decided while building (first version)
- Climbs, changed: 3 pumpkins, not 2; whites at 7, not 4 (at 4 every pot got the step for free). With the old pair everyone was at the top by round 6. Now most reach it in round 7 or 8. After the top there is nothing more to climb.
- A climb is counted on the pot as it was when drawing ended, before purple trades or upgrades. Big pot chips count.
- Prizes 1 to 12: ruby, 1 point, pumpkin, 1 point, ruby, start up 1, 2 points, ruby, pumpkin, 2 points, ruby, 3 points. A start move can be a tube.
- Order: event, neighbor, trail, then the pot.
- tidy6: 5 chips, whites 5 or less, 5 points. edge: from 7 whites. twins: the second chip costs 3 less, stall only. thrift: 2 coins kept, a ruby and a point. collect: 1 point a color. climber: a ruby and a point, only for steps really climbed. scrap: 2 rubies, twice a game. peek: as designed; the bag may still be shaken after.
- Helpers: guide costs 1 and scores 1 for each step past the top. band costs 1. The rest as designed. tow, band, photo and guide are paid while spending rubies.
- All numbers are in src/springs.js. People are in src/people.js. Measure with tools/springs.mjs.
