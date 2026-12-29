# The Whizzes of Whitingberg

A push-your-luck bag-building game for phones. Play against bots or with friends using a 4-letter room code.

- `npm install`, then `node build.mjs` builds everything into one page, `index.html`.
- `npm test` runs the rules and room tests. `python3 test/friends.py 2` plays a real game between browser pages.

## Bots

Every computer player is a block of plain data in `src/botbook.js`; `src/bots.js` is the one engine that plays them all.

- A **level** says how well a bot plays: how it values chips, how brave it is each round, and what it does with the flask, rubies and fizzles. A **style** says what it likes, and works with every level: `medium:combo`.
- To add or change a bot, edit one block. The top of the file explains each setting. A new level shows up by itself wherever `LEVELS` is listed.
- `npm run winrates -- easy medium:combo medium` plays each named bot against a table of the last one and prints its win rate. Add `--sets 5,6`, `--players 2,3`, `--events 1` or `--games 5000`.
- **Hard** has a trained plan instead: a list of weights in `src/plans.js`, one plan for each of chip sets 1 to 4 and one for every other mix, where each version's values are added up. `sim/train.c` finds them by playing millions of games against Medium, and `sim/export.py` writes the file. It decides in well under a millisecond, so there is no thinking pause.
- **Expert** (`ace` in the code, because old saves use `expert` for another bot) is Hard until the last round. There `src/closer.js` deals out all the bags about 70 times in its head and stops, draws or uses the flask, whichever wins most often. It is a small step above Hard: the game is mostly luck.
- Shopping values live in `src/buyvalues.js` and come from simulation. `npm test` checks that every block is complete.
- Bots see only what everyone at the table can see: never the order of a bag.

## Offline and updates

- The root needs `index.html`, `sw.js`, `manifest.webmanifest`, `icon-180.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` and `.nojekyll`.
- Every build has its own number in the page. `src/fresh.js` compares it with the live page and refreshes or offers to. `sw.js` keeps the offline copy and does not change between builds.
- `python3 tools/make-icons.py` redraws the icons. `python3 test/offline.py` checks installing, offline play and updates.
