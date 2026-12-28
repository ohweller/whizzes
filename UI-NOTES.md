# What the screens need for the new options

All of this is now on the screens (setup: turn on Expansion). It stays here as a map of the fields. Old saves and old settings still work.

## Must do first
- `SUPPLY` is still the 2 to 4 player base supply. For a real game use `supplyFor(n, cfg)`, or just `g.supply`.
- Chip codes added: `o6` (Pumpkin 6) and `t1` (Locoweed). `COLOURS.t` has the name. Every other name is unchanged.
- `BUYABLE` and `VARIED` are unchanged. During a game use `E.buyable(g)`, which adds `t` when it is on.
- Rule text during a game: use `E.rule(g, k)`. Do not look up `BOOKS[k][...]` by hand: black can be 1, 2, 5 or 6, and pumpkin is 1 or 2.
- New art and style: a `c-t` chip style in blue-green, an `i-t` icon (our own simple plant), and a fifth player colour in `PC`.
- `RSYM` symbols: `g b r y p` need 5 and 6, `k` needs 5 and 6, `o` needs 2, `t` needs 1 to 5. `symOf` always uses 1 for black and pumpkin, so change that.

## Setup screen (all are fields of the cfg given to `newGame` or `Room.create`)
| Field | Values | Default |
|---|---|---|
| `books.g b r y p` | 1 to 6 (`VERSIONS` has the limits) | 1 |
| `books.k` | leave out for the usual rule, or 5 or 6 | left out |
| `books.t` | 0 or left out is off, 1 to 5 | off |
| `big` | true or false | false |
| `overflow` | true or false | false |
- `EXTRAS` has a title and line of text for `big` and `overflow`. `SET_NAMES` now has 5 and 6.
- Lists written as `[1,2,3,4]` (presets, version picker, random) must go to 6. "Each colour has 4 versions" is out of date.
- Presets 5 and 6 should set black to 5 or 6 too. Presets 1 to 4 should clear `books.k`. Locoweed is chosen on its own.
- Up to 5 players (`MAX_PLAYERS`): 4 rivals in solo, 5 seats in a room. `NAMES` needs a fourth rival name. Check the rival row, map pins, scores and graph with 5.

## New questions (`p.asks[0]`, answered with `{t:'answer', id, v}`)
| `k` | Fields | `v` | Say something like |
|---|---|---|---|
| `next` (green 5) | `max`, `opts` chip codes | a code from `opts`, or null | Pick a chip to start the next round with. Asked once per green. |
| `pay` (yellow 6) | none | true or false | Pay 1 ruby to move 3 more? Happens while drawing. |
| `back` (locoweed 4) | `opts` chip codes | a code from `opts`, or null | Put a chip back in your bag? Happens while drawing. |
| `hold` (red 6) | `chips` | index in `chips` | Which held chip goes in first? Only after stopping or a fizzle. No skip. |
| `spend` (purple 5) | `coins` | array of codes, may be empty | Bonus shop: up to 2 chips of different colours. |
- For `spend`, check a basket with `E.cartError(g, p, cart, q.coins, 2)` and list chips with `E.shopList(g)`. The normal shop still follows.
- An unknown question must not leave the screen blank: the game waits until it is answered.
- `upgrade` can answer "Sold out" if a rival took the chip first. Grey out options where `g.supply[o[1]]` is 0. "No thanks" always works.
- With black 5 and tubes, a `start` question can appear after shopping, in the `shop` or `gems` phase. Show it there.

## New move
- `{t:'use', i}` puts held chip `p.hold[i]` in the pot (red 6). Allowed while drawing, with no open question and not `p.ready`. Give each held chip a button by the pot, and mark it when `E.wouldFizzle(g, p, chip)`.
- Before Stop, warn if a held white would fizzle the pot, because it has to be used.
- After `use`, read what happened from the pot, not from `p.lastDrawn` (that is only the last chip drawn).

## New things to show for each player
- `p.hold`: held chips. `p.bowl`: chips in the overflow bowl, in order. `p.next`: chips picked for the next round. `p.lastBowl`: last round's bowl. Any may be missing in an old save, so use `|| []`.
- `E.bowlPts(p)` is the bowl's points now. `E.potPts(p)` is pot plus bowl: use it for "Stop now for" and wherever `TRACK[...].pts` is shown.
- With `cfg.overflow`, Draw stays useful at the last space. `E.spilling(g, p)` is true when the next chip goes in the bowl. Say so, and say that whites still count.
- `E.lastPlaced(p)` is the chip the flask would take back; it may be in the bowl.
- Pot chips: `x.as` is the chip a locoweed copied (show both), `x.plus` is the chip a yellow 5 borrowed ("+3 from a white 3"), `x.nx` marks a chip picked for the next round (its number is the order).
- `E.moveOf` leaves out the yellow 5 bonus and the yellow 6 ruby move, so show "2 or more" for those. It is 0 when the chip goes in the bowl.
- A round can open with chips already in the pot, and with a question already waiting (a start chip's power).

## Results lines (`p.rep`)
- `gift`: `{chip, from}`: a black chip arrived from player `from` (black 5). It can arrive while shopping, so show it with the next results or as a short message.
- `score` may have `bowl`: how much of the points came from the bowl.
- `die` can appear more than once (green 6). `black` may have `start: 0` with rubies.
- Points and rubies won while drawing (blue 5 and 6) change `p.pts` and `p.rubies` at once, with a running count in `p.got`.

## Build
- `dist` was not rebuilt. Run the build after the screen changes. All phones in a room need the same version, so raise `VERSION`.
