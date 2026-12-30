// The rules, in our own plain words. Every line is checked against the game by test/rules.test.js.
// Marks inside a text are drawn by the screens:
//   [w3] a chip, [ruby] [coin] [star] [flask] an icon, [coin 15] an icon with a number.
import {TUBES,EVENTS,TWISTS,EXTRAS} from './data.js';
import {HELPERS} from './essence.js';
export const MARK=/\[(\w+)(?: (\d+))?\]/g;
// Turns marked text into HTML. text(s) handles the plain parts, draw(name,number) the marks.
export const fill=(s,draw,text=x=>x)=>{let o='',at=0;for(const m of s.matchAll(MARK)){o+=text(s.slice(at,m.index))+draw(m[1],m[2]);at=m.index+m[0].length;}return o+text(s.slice(at));};

// The short version, one page each: [title, text, picture].
export const HOWTO=[
  ['Draw chips from your bag','Everyone draws at the same time. Each chip moves you up the road by its number.','[o1] [g2]'],
  ['Watch your whites','White chips move you too, but their numbers add up. Go over 7 and your pot fizzles.','[w3] [w2] [w3]'],
  ['Stop in time','You score the space just past your last chip: coins to spend, points to keep, and sometimes a ruby.','[coin 15] [star 3] [ruby 1]'],
  ['If you fizzle','Pick the points or the shopping, not both. You also miss the bonus die, which goes to the furthest safe pot.','[star 4] or [coin 17]'],
  ['Shop for better chips','Buy up to 2 chips of different colors. They go in your bag for the next round. Each color has its own rule. Tap a chip to see it.','[b2] [r4]'],
  ['Spend rubies','2 rubies move your start up 1 for good, or refill your flask. The flask puts back a white you just drew.','[ruby 2] [flask]'],
  ['Catch up','Behind the leader? You get a push, so you start the round further along.','[star 16] [star 20]'],
  ['Win','In the last round, spare coins and rubies turn into points. Then the most points wins.','[star 50]']
];

const tube=t=>t.chip?`[${t.chip}]`:t.ruby?'[ruby 1]':`[star ${t.pts}]`;
// The whole rules page: sections with an id, a title and short lines.
export const RULES=[
  {id:'goal',title:'The goal',lines:[
    'Have the most points after the last round. A full game has 9 rounds.',
    'You all start with the same 9 chips: [w1] [w1] [w1] [w1] [w2] [w2] [w3] [o1] [g1]',
    'You also start with 1 ruby and a full flask.']},
  {id:'round',title:'A round, step by step',lines:[
    '1. If event cards are on, a new card is turned over.',
    '2. Players who are behind get a push up the road.',
    '3. Everyone draws chips at the same time, as fast or as slow as they like.',
    '4. You stop, or your pot fizzles.',
    '5. When everyone has finished, the pots are scored.',
    '6. You shop for new chips.',
    '7. You may spend rubies.',
    '8. The chips you drew go back in your bag with the new ones.']},
  {id:'draw',title:'Drawing chips',lines:[
    'A chip moves you up the road by its number. A [g2] moves you 2 spaces.',
    'Blue, red and yellow chips do their trick as you draw. Black, green and purple chips do theirs after everyone stops.',
    'Every color has a few different rules, called Sets. Tap a chip to see the rule in this game.',
    'The road ends at the big pot in the cabin fireplace. It is worth 35 coins and 15 points.']},
  {id:'whites',title:'Whites and fizzling',lines:[
    'The numbers on your white chips add up. A total of 7 is safe. Over 7, your pot fizzles.',
    'Example: [w3] [w3] [w1] makes 7, so you are safe. Any other white now makes you fizzle.',
    'Other colors never count toward this.',
    'The white that fizzles you still moves you. Then you cannot draw again this round.',
    'Some chips and event cards let you go higher than 7.']},
  {id:'stop',title:'Stopping',lines:[
    'You can stop after any chip.',
    'The number on a space is the coins it pays. Further up the road, two spaces in a row can share a number.',
    'You score the space just past your last chip. It shows your coins, your points, and sometimes a ruby.',
    'Example: your last chip is on space 12. You score space 13: [coin 13] [star 2] [ruby 1]']},
  {id:'flask',title:'The flask',lines:[
    'Just drew a white you do not want? The flask puts it back in your bag, and you move back too.',
    'It only works on the chip you just drew. It cannot undo a fizzle.',
    'It is as if you never drew that white. The chip before it counts as your last one again.',
    'It is empty after one use. Refill it for 2 rubies at the end of a round.']},
  {id:'shake',title:'Shaking the bag',lines:[
    'Shake mixes up the chips left in your bag. You can do it whenever it is your choice to draw or stop.',
    'It is just for luck. Every chip in the bag still has the same chance.']},
  {id:'score',title:'Scoring order',lines:[
    '1. Bonus die. The furthest pot that did not fizzle rolls it. If pots tie, they all roll.',
    '2. Black chips, then green chips, then purple chips.',
    '3. A ruby, if your space shows one.',
    '4. Points from your space.',
    '5. Coins from your space, to spend at the stall.',
    'The bonus die has 6 sides: 1 point, 1 point, 2 points, a ruby, start up 1, and a [o1].']},
  {id:'fizzle',title:'If you fizzled',lines:[
    'You do not roll the bonus die for the furthest pot.',
    'You still get prizes from your chips, and the ruby if your space has one.',
    'Then pick one: the points, or the coins to go shopping. Example: on space 17 you pick [star 4] or [coin 17].',
    'If you pick the points, you can still spend rubies.']},
  {id:'shop',title:'Shopping',lines:[
    'Buy up to 2 chips each round. They must be different colors.',
    'Pumpkin, green, blue, red and black chips are on sale from round 1. Yellow starts in round 2 and purple in round 3.',
    'Coins you do not spend are lost.',
    'Chips can sell out. If two players want the last one, the player earlier in line gets it and the other picks again.',
    'The front of the line moves to the next player each round.',
    'If a free prize chip has run out, you do not get it.']},
  {id:'rubies',title:'Rubies',lines:[
    'After shopping, 2 rubies move your start up 1. It stays there for the rest of the game.',
    '2 rubies also refill an empty flask.',
    'You can move your start more than once if you have the rubies. Any you keep are saved for later.']},
  {id:'push',title:'Rat tails: a push when you are behind',lines:[
    'If you are behind the leader, you start the round a bit further along.',
    'You get about 1 space for every 2 points you are behind. The game counts it for you.',
    'Example: the leader has 20 points. With 16 points you are pushed 2 spaces. With 19 you get no push.',
    'The push lasts for one round. There is none in round 1.']},
  {id:'six',title:'Round 6',lines:[
    'When round 6 starts, everyone gets one more [w1] for the rest of the game.',
    'A game of 5 rounds never gets this far.']},
  {id:'last',title:'The last round',lines:[
    'Everyone picks draw or stop, and then all the chips show at the same time.',
    'There is no shopping. You get the points on your space, and every 5 coins make 1 more point.',
    'Then every 2 rubies make 1 point. You cannot move your start or refill your flask.',
    'If you fizzle, you get the points or the coins. The game picks the one that is worth more.']},
  {id:'ties',title:'Ties',lines:[
    'If players tie on points, the one who got furthest in the last round wins.',
    'If that is a tie too, they share the win.']},
  {id:'tubes',title:'Prize tubes',lines:[
    'You can switch these on when you set up a game.',
    'Each time your start would move up 1, you can fill your next tube instead and get its prize. So 2 rubies can buy a tube.',
    'There are 12 tubes, always in this order: '+TUBES.slice(1).map(tube).join(' '),
    'You can still buy tubes with rubies after the last round.']},
  {id:'events',title:'Event cards',lines:[
    `There are ${Object.keys(EVENTS).length} cards. A new one comes up each round, and none comes up twice in a game.`,
    'Some cards happen right away, before anyone draws. The others last all round.',
    'You can switch the cards off when you set up a game.']},
  {id:'twists',title:'Twists',lines:[
    'These change the whole game. All of them are off unless you pick them.',
    ...Object.values(TWISTS).map(t=>`${t.t}: ${t.d}`)]},
  {id:'extras',title:'Extra chips',lines:[
    'The big pot is on unless you turn it off. The other two come with Sets 5 and 6, which are part of the expansion.',
    ...Object.values(EXTRAS).map(t=>`${t.t}: ${t.d}`),
    'Locoweed: one more color to buy, from round 1. How far it moves you changes. Tap it to see how.']},
  {id:'essence',title:'Expansion: Essence',lines:[
    'Part of the expansion. Switch it on in the game setup.',
    '3 neighbors come out each game. At the start everyone picks 1 of them. Several people can pick the same one.',
    'When everyone has finished drawing, and before the bonus die, your essence goes up from 0. Everybody counts, fizzled or not.',
    'It goes up 1 for each different color in your pot. White does not count. Locoweed does, and so do chips in the big pot. Chips set aside do not.',
    'One version of locoweed is only there with Essence on: every locoweed in your pot is 1 more space, on top of the color. Two of them are 3 spaces.',
    'It goes up 1 more if your whites add up to exactly 7.',
    'It goes up 1 more for each player right next to you whose pot fizzled. With 2 players that is 1 at most, otherwise 2.',
    'The flask stops at space 10.',
    'Every neighbor has different prizes for the 10 spaces. You get the prize of the space you stop on. A rat tail means you start the next round 1 space further.',
    'Some spaces give nothing. You may go down to a lower space when it pays something you would rather have.',
    'Your neighbor helps on top of that. Some pay out right away, by the space you reached. For others you spend essence.',
    'The essence you reached is yours to spend in the next drawing part, as often as you can pay. What is left is gone at the next count.',
    'In the last round there are no prizes and no neighbor pays. Every space is 1 point.']},
  {id:'favors',title:'Expansion: Favors',lines:[
    'Part of the expansion. It works with Essence or without it.',
    'There are 3 types of favor: Fireside, Market and Sundown. Every game has one of each type. Pick them in the game setup, or leave it to chance.',
    'Each favor works once a game for every player, and it is free.',
    'Fireside favors are for while you draw, Market favors are for the stall, and Sundown favors are for after the scores.',
    'Every favor you have not used by the end of the game is worth 2 points.',
    ...Object.values(HELPERS).filter(h=>h.type).map(h=>`${h.t}: ${h.d}`)]},
  {id:'players',title:'2 to 5 players',lines:[
    '2 to 5 can play. Bots count as players.',
    '2 players: match your rival on black chips, with at least 1, and your start moves up 1. Have more and you also get a ruby.',
    '3 to 5 players: look at the players on each side of you. Have more black chips than one of them and your start moves up 1. Beat both and you also get a ruby.',
    'If the game uses black Set 5 or Set 6, that rule takes over.',
    'With 5 players there is about a quarter more of every chip.']},
  {id:'rooms',title:'Playing in rooms',lines:[
    'Start a room and share its 4 letter code, or send the link. Up to 5 can play, bots included.',
    'Whoever starts the room is the host. The host sets up the game, adds bots and starts it.',
    'If you leave, a bot plays for you. Come back within 24 hours on the same phone and your seat is yours again.',
    'If your phone locks or loses its signal, just open the game again. While you are away, the host can let a bot play for you.',
    'On a new phone? Join with the code and pick your seat. The old phone lets go of it.',
    'If the host leaves, another player becomes the host and the game goes on. If the host\'s phone drops out, this takes about half a minute.',
    'A friend can join late by taking over a bot\'s seat.',
    'Everyone needs the same version of the game. If a phone cannot join, refresh the page on all of them.']},
  {id:'bots',title:'Bots',lines:[
    'Bots play by the same rules as you. They never know which chip comes next.',
    'There are four levels: Easy, Medium, Hard and Expert.']}
];
