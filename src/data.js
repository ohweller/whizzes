// Game data for The Whizzes of Whitingberg. All wording here is original.
export const LAST = 53, MAX_POS = 52;
const RUBY = new Set([5,9,13,16,20,24,28,30,34,36,40,42,46,50,52]);
const PSTEP = [6,10,14,18,22,26,29,32,35,38,41,44,48,51,53];
export const TRACK = Array.from({length:54},(_,i)=>({
  coins: i<=15 ? i : i===53 ? 35 : 15+Math.floor((i-15)/2),
  pts: PSTEP.filter(s=>s<=i).length, ruby: RUBY.has(i) }));
export const TAILS = new Set([1,4,7,10,...Array.from({length:19},(_,i)=>12+2*i)]);
export const TUBES = [null,{ruby:1},{pts:1},{chip:'b1'},{pts:2},{chip:'k1'},{pts:2},{chip:'r2'},{pts:3},{chip:'p1'},{pts:3},{chip:'y4'},{pts:4}];
export const DIE = ['pt1','pt1','pt2','ruby','start','orange'];
// Chip counts for 2 to 4 players. They add up to 216.
export const SUPPLY = {w1:20,w2:8,w3:4,o1:20,g1:15,g2:10,g4:13,b1:14,b2:10,b4:10,r1:12,r2:8,r4:10,y1:13,y2:6,y4:10,p1:15,k1:18};
const WHITES5 = {w1:25,w2:10,w3:5}; // exactly enough for 5 bags, with the extra white 1 in round 6
// The supply for one game. 5 players get a quarter more of everything, rounded up.
export function supplyFor(n,cfg={}){
  const s={...SUPPLY,...(cfg.big?{o6:10}:{})};
  if(n>4)for(const c in s)s[c]=WHITES5[c]??Math.ceil(s[c]*1.25);
  if(cfg.books?.t)s.t1=30;
  return s;
}
export const MAX_PLAYERS = 5;
// Locoweed 6 works in the Essence step, so it is only offered when Essence is on.
export const locoVersions=essence=>essence?6:5;
export const START_BAG = ['w1','w1','w1','w1','w2','w2','w3','o1','g1'];
export const COLOURS = { // chips go by their colour, except pumpkins (orange) and locoweed (blue-green)
  w:{colour:'White'}, o:{colour:'Pumpkin'}, g:{colour:'Green'}, b:{colour:'Blue'}, r:{colour:'Red'}, y:{colour:'Yellow'}, p:{colour:'Purple'}, k:{colour:'Black'}, t:{colour:'Locoweed'} };
export const BUYABLE = ['o','g','b','r','y','p','k'];
export const VARIED = ['g','b','r','y','p'];
export const VERSIONS = {g:6,b:6,r:6,y:6,p:6,t:6}; // how many versions each colour has. Black: its usual rule, or 5 or 6. Locoweed: 0 is off, and 6 needs Essence
export const UNLOCK = {y:2,p:3};
// when: 'draw' = happens as you draw, 'end' = happens after everyone stops
export const BOOKS = {
  o:{1:{price:{1:3},when:'none',short:'Just moves you 1.',long:'No special power. It is cheap, and every one makes your bag a little safer.',eg:'Draw it and move 1 space.'},
     2:{price:{1:3,6:22},when:'none',short:'Just moves you 1 or 6.',long:'No special power. The big pumpkin costs a lot, but it moves you 6. Pumpkins can never be upgraded.',eg:'Draw a pumpkin 6 and move 6 spaces.'}},
  w:{1:{price:{},when:'draw',short:'Total over 7 and you fizzle.',long:'Moves you its number, but the numbers add up. Go past your limit (normally 7) and your pot fizzles.',eg:'You have 3 + 2 + 1 = 6. A white 2 makes 8, so you fizzle.'}},
  k:{1:{price:{1:10},when:'end',short:'Beat a neighbor to move your start up.',long:'Count the black chips in your pot. More than one neighbor: move your start up 1. More than both: also gain a ruby.',eg:'You have 2. Left has 1, right has 2: move your start up 1.'},
     2:{price:{1:10},when:'end',short:'Tie or beat your rival for a bonus.',long:'Same number as your rival (at least 1): move your start up 1. More than your rival: also gain a ruby.',eg:'You have 2, they have 1: start up 1 and a ruby.'},
     5:{price:{1:10},when:'end',short:'Goes to your left neighbor, but pays you.',long:'Any black chip you gain goes in your left neighbor\'s bag, and your start moves up 1. After drawing, gain 1 ruby for each black in their pot. Also gain 1 ruby for each black among your own last two chips.',eg:'Your left neighbor drew 2 blacks: you gain 2 rubies.'},
     6:{price:{1:9},when:'end',short:'Furthest black moves its start up.',long:'Compare every black chip in every pot. The one furthest along moves its owner\'s start up 1. The next furthest wins its owner a ruby. Ties all get the prize, and you can win both.',eg:'Your blacks are on 20 and 14, the best rival black is on 11: start up 1 and a ruby.'}},
  g:{1:{price:{1:4,2:8,4:14},when:'end',short:'In your last two chips? Gain a ruby.',long:'For each green among the last two chips in your pot, gain 1 ruby.',eg:'You finish with green, then pumpkin: 1 ruby.'},
     2:{price:{1:6,2:11,4:18},when:'end',short:'In your last two chips? Win a free chip.',long:'For each green among your last two chips, add a chip to your bag. Green 1: a pumpkin. Green 2: a blue 1 or red 1. Green 4: a yellow 1 or purple 1. You only get a color that is on sale by then: yellow from round 2, purple from round 3.',eg:'You finish on a green 4. In round 2 you gain a yellow 1. From round 3, pick a yellow 1 or purple 1.'},
     3:{price:{1:6,2:11,4:21},when:'end',short:'Whites exactly 7? Leap forward.',long:'If your white chips total exactly 7, your last chip moves on by the total of all green numbers in your pot. The bonus die is rolled before this leap.',eg:'Whites are 7 and you have green 4 and green 1: move 5 more.'},
     4:{price:{1:4,2:8,4:14},when:'end',short:'In your last two chips? Cheap start boost.',long:'For each green among your last two chips, you may pay 1 ruby to move your start up 1.',eg:'Last two are both green: pay 2 rubies, move up 2.'},
     5:{price:{1:5,2:9,4:16},when:'end',short:'In your last two chips? Pick a chip to start with.',long:'For each green among your last two chips, pick a chip from your pot. Its number cannot be bigger than the green. It is placed for you at the start of the next round, power and all.',eg:'You finish on a green 2: start the next round with a red 2 already placed.'},
     6:{price:{1:4,2:8,4:14},when:'end',short:'In your last two chips? Roll the bonus die.',long:'For each green among your last two chips, roll the bonus die once. Its number does not matter, and a fizzle does not stop it.',eg:'Your last two are both green: roll twice.'}},
  b:{1:{price:{1:5,2:10,4:19},when:'draw',short:'Peek at that many chips, keep one.',long:'Draw as many extra chips as its number. Put one in your pot if you like. The rest go back.',eg:'Blue 2: look at 2 chips, place one or neither.'},
     2:{price:{1:5,2:10,4:19},when:'draw',short:'Shields your next few draws.',long:'If you fizzle within that many draws, you still get points and shopping, but no bonus die. Shields do not add up.',eg:'Blue 2: your next 2 draws are shielded.'},
     3:{price:{1:4,2:8,4:14},when:'draw',short:'Lands on a ruby space? Gain a ruby.',long:'If this chip lands on a ruby space, gain 1 ruby right away. Its number does not matter.',eg:'It lands on space 9: 1 ruby.'},
     4:{price:{1:5,2:10,4:19},when:'draw',short:'Lands on a ruby space? Gain points.',long:'If this chip lands on a ruby space, gain points equal to its number.',eg:'A blue 4 lands on space 13: 4 points.'},
     5:{price:{1:8,2:15,4:19},when:'draw',short:'Enough pumpkins? Gain points.',long:'If your pot already has at least as many pumpkins as this chip\'s number, gain that many points. The size of the pumpkins does not matter.',eg:'3 pumpkins in the pot: a blue 2 gives 2 points, a blue 4 gives none.'},
     6:{price:{1:5,2:10,4:18},when:'draw',short:'Gain rubies for recent white 1s.',long:'Look back over as many chips as its number. Gain 1 ruby for each white 1 among them.',eg:'White 1, green, white 1, then a blue 4: 2 rubies.'}},
  r:{1:{price:{1:6,2:10,4:16},when:'draw',short:'Goes further with pumpkins in the pot.',long:'With 1 or 2 pumpkins already in your pot, moves 1 extra. With 3 or more, moves 2 extra.',eg:'3 pumpkins in the pot: a red 2 moves 4.'},
     2:{price:{1:4,2:8,4:14},when:'draw',short:'Save it, then add it after you stop.',long:'Set it beside your pot. After you stop or fizzle, place it, keep it for a later round, or put it in your bag. While you are drawing, you can put it back in your bag whenever you like.',eg:'You stop, then place a saved red 4 and move 4 more.'},
     3:{price:{1:5,2:9,4:15},when:'draw',short:'After a white, adds that white.',long:'If the chip before it is white, it also moves that white number.',eg:'White 2, then red 1: the red moves 3.'},
     4:{price:{1:7,2:11,4:17},when:'draw',short:'Later white 1s move 2.',long:'Once a red is in your pot, each white 1 you draw moves 2 spaces. It still counts as only 1 toward a fizzle.',eg:'Red, then white 1: the white moves 2.'},
     5:{price:{1:6,2:11,4:18},when:'draw',short:'Moves as far as your best red.',long:'Moves its own number, or the biggest red number already in your pot if that is more.',eg:'Red 4 in the pot: a red 1 moves 4.'},
     6:{price:{1:7,2:11,4:17},when:'draw',short:'Draw a spare chip to use when you like.',long:'After placing it, draw one more chip and hold it beside your pot. Add it between draws, whenever you like. If you still have it when you stop or fizzle, it goes in then. You have to use it, even if it is a white that fizzles you.',eg:'You hold a white 2: add it now, while your whites are low.'}},
  y:{1:{price:{1:8,2:12,4:18},when:'draw',short:'Right after a white? Put that white back.',long:'If the chip you drew just before it was white, you may put that white back in your bag. You keep the distance.',eg:'White 3, then yellow: whites drop by 3.'},
     2:{price:{1:9,2:13,4:19},when:'draw',short:'Your next chip moves double.',long:'The next chip you place moves twice its number. Any bonus spaces are added after. The yellow number does not matter.',eg:'Yellow, then green 2: the green moves 4.'},
     3:{price:{1:8,2:12,4:18},when:'draw',short:'Raises your fizzle limit.',long:'Your first yellow raises your white limit by 1. Your third raises it by 1 more.',eg:'One yellow: you fizzle above 8, not 7.'},
     4:{price:{1:8,2:12,4:18},when:'draw',short:'Each one goes further than the last.',long:'Your first yellow moves 1 extra, your second 2 extra, your third 3 extra. After that, no extra.',eg:'Your second yellow is a 1: it moves 3.'},
     5:{price:{1:10,2:14,4:20},when:'draw',short:'Borrows the number of another chip.',long:'Draw one more chip and add its number to this move. That chip then goes back in your bag. A white is safe here and cannot fizzle you.',eg:'Yellow 2, then a white 3 comes out: move 5.'},
     6:{price:{1:8,2:12,4:18},when:'draw',short:'Pay a ruby to go 3 further.',long:'When you place it, you may pay 1 ruby to move it 3 more spaces. Only once for each chip.',eg:'Yellow 1 and a ruby: move 4.'}},
  p:{1:{price:{1:9},when:'end',short:'More of these, bigger bonus.',long:'1 in your pot: 1 point. 2: 1 point and a ruby. 3 or more: 2 points and move your start up 1, or take the prize for 2 if you like that better.',eg:'You drew 2: 1 point and a ruby.'},
     2:{price:{1:12},when:'end',short:'Trade them in for big prizes.',long:'Give up 1: a black, 1 point, 1 ruby. Give up 2: a green 1, a blue 2, 3 points, start up 1. Give up 3: a yellow 4, 6 points, 1 ruby, start up 2. One trade a round.',eg:'Trade 3: they leave your bag for good, but you gain 6 points and more.'},
     3:{price:{1:10},when:'end',short:'Worth more the further along it is.',long:'Look at the coin number under each purple. 0 to 9: nothing. 10 to 19: 1 point. 20 to 29: 2 points. 30 or more: 3 points.',eg:'One on a space with 12 coins and one on a space with 21 coins: 3 points.'},
     4:{price:{1:11},when:'end',short:'Upgrade a chip in your pot.',long:'1 in your pot: turn a 1 into a 2. 2: turn a 2 into a 4. 3 or more: turn a 1 into a 4. The color stays the same. You may use a smaller upgrade.',eg:'3 purples: swap a red 1 for a red 4.'},
     5:{price:{1:9},when:'end',short:'A bonus trip to the shop.',long:'Add up the point numbers under your purples. Spend that many coins on up to 2 chips of different colors, before the normal shop. In the last round, every 5 make a point instead.',eg:'Purples over 3 and 5 points: 8 coins to spend.'},
     6:{price:{1:16},when:'end',short:'Points for the chip that follows it.',long:'Each purple gives points equal to the number on the next chip in your pot. Extra moves do not count.',eg:'Purple, then red 4: 4 points.'}},
  t:{1:{price:{1:8},when:'draw',short:'Goes further when you are behind.',long:'Moves 1, plus 1 for each space you were pushed forward this round for being behind. It never moves more than 4.',eg:'You were pushed 2 spaces this round: move 3.'},
     2:{price:{1:10},when:'draw',short:'Copies your last colored chip.',long:'It becomes a copy of the last chip in your pot that is not white, with the same number and power. Nothing to copy? It just moves 1.',eg:'Blue 2, white 1, then locoweed: it acts as a blue 2.'},
     3:{price:{1:16},when:'draw',short:'Moves 1 for each color in your pot.',long:'Count the different colors in your pot, with locoweed included and white left out. Move that many.',eg:'Pumpkin, red and blue in the pot: locoweed moves 4.'},
     4:{price:{1:10},when:'draw',short:'Put a colored chip back in your bag.',long:'Moves 1. Then you may put one other chip that is not white from your pot back in your bag, to draw again. You keep the distance.',eg:'Put your red 4 back and hope to draw it again.'},
     5:{price:{1:12},when:'draw',short:'Moves as far as your whites add up to.',long:'Add up the white numbers in your pot and move that many. With no whites yet, it moves 1.',eg:'Whites at 6: locoweed moves 6.'},
     6:{price:{1:11},when:'end',short:'More essence for each one in your pot.',long:'Moves 1. In the Essence step, each locoweed in your pot is 1 more space. Locoweed also counts as a color, so the first one is worth 2 spaces.',eg:'Two locoweeds in the pot: 3 spaces.'}}
};
export const SET_NAMES = {1:'First Fair',2:'Second Helping',3:'High Hopes',4:'Grand Whizz',5:'Fifth Wonder',6:'Sixth Sense'};
// Extra rules, all off unless chosen. Each key is a switch in the game's cfg.
export const EXTRAS = {
  big:{t:'Big Pumpkins',d:'A pumpkin worth 6 is on sale for 22 coins.'},
  overflow:{t:'The big pot',d:'Reached the end? Keep drawing. Extra chips go in the big pot. Half their total becomes points, rounded down. They do nothing else, but whites count.'}
};
// Original event deck. kind 'now' = before drawing, 'round' = all round.
// Cards taken out of the deck may still sit in a game saved before that. Drop them, so the game goes on without them.
// The number on a space is the coins it pays, so what you stand on is what you can spend. From 15 on, two spaces in a row share a number.
export const spaceNo=n=>TRACK[Math.max(0,Math.min(53,n))].coins;
export function mend(g){if(g&&Array.isArray(g.deck)){g.deck=g.deck.filter(e=>Object.hasOwn(EVENTS,e));if(!g.deck.length)g.deck=Object.keys(EVENTS);if(g.event&&!Object.hasOwn(EVENTS,g.event)){g.event=null;for(const p of g.players||[])if(p?.ready)p.ready=null;}} // that card may have had everyone waiting to draw in step: let them choose again
  return g;}
export const EVENTS = {
  tailwind:{t:'Tailwind',kind:'round',d:'Your first chip moves 2 extra.'},
  calm:{t:'Calm Fire',kind:'round',d:'Your white limit is 1 higher.'},
  sale:{t:'Market Day',kind:'round',d:'Every chip costs 1 less.'},
  queue:{t:'Big Basket',kind:'round',d:'You may buy 3 chips, all different colors.'},
  dazzle:{t:'Double Dazzle',kind:'round',d:'The two furthest pots that did not fizzle roll the bonus die.'},
  tidy:{t:'Tidy Brewers',kind:'round',d:'Stop with whites at 4 or less and gain a ruby.'},
  rainbow:{t:'Rainbow Brew',kind:'round',d:'Have 4 or more colors in your pot, white included, for 3 points.'},
  longpour:{t:'Long Pour',kind:'round',d:'Have 8 or more chips in your pot for 1 point and a ruby.'},
  fog:{t:'Thick Fog',kind:'round',d:'Rival pots are hidden until everyone has finished.'},
  sugar:{t:'Sugar Rush',kind:'round',d:'Every 4 moves 5.'},
  daredevil:{t:'Daredevils',kind:'round',d:'Stop with whites at 6 or 7 for 2 points.'},
  stampede:{t:'Elk Stampede',kind:'round',d:'Everyone draws in step. The first fizzle ends the round, and all other pots stop safely.'},
  raccoon:{t:'Raccoon Raid',kind:'now',d:'A raccoon hides 1 random chip from your bag. You get it back after this round.'},
  bets:{t:'Campfire Bets',kind:'now',d:'Guess how many pots will fizzle, yours too. A right guess scores 2 points.',ask:['0','1','2','3','4','5']},
  samples:{t:'Free Samples',kind:'now',d:'Choose 2 pumpkins or 1 ruby.',ask:['oranges','ruby']},
  clean:{t:'Spring Clean',kind:'now',d:'You may pay 2 rubies to throw away a white 1 for good.',ask:['clean','no']},
  headstart:{t:'Head Start',kind:'now',d:'Choose 3 extra spaces this round, or 1 ruby.',ask:['spaces','ruby']},
  swap:{t:'Swap Stall',kind:'now',d:'You may swap a pumpkin for a blue 1 or red 1.',ask:['b1','r1','no']},
  underdog:{t:'Underdog',kind:'now',d:'Whoever has the fewest points gains a ruby and a pumpkin.'},
  echo:{t:'Echo Canyon',kind:'round',d:'When you stop safely, your last chip moves again by its number.'},
  bigfoot:{t:'Bigfoot Photo',kind:'round',d:'The safe pot that stops nearest to Bigfoot scores 2 points. Right on his space also wins a ruby.'},
  fireworks:{t:'Fireworks Show',kind:'round',d:'Boom! Every pot that fizzles rolls the bonus die.'},
  thermos:{t:'Mystery Thermos',kind:'now',d:'Take a sip and it is a coin flip: your white limit is 2 higher this round, or 1 lower.',ask:['sip','no']},
  rapids:{t:'White Water',kind:'round',d:'Every white moves double, but your white limit is 1 lower.'},
  skunk:{t:'Skunk!',kind:'round',d:'Everyone draws in step. If you have the skunk and place a white, it runs to the next player. Whoever has it at the end loses 2 points.'},
  avalanche:{t:'Avalanche',kind:'round',d:'Everyone draws in step. Each time a pot fizzles, everyone still drawing slides back 2 spaces.'},
  goldrush:{t:'Gold Rush',kind:'round',d:'Everyone draws in step. The first to reach the gold without a fizzle grabs 2 rubies.'},
  potluck:{t:'Potluck',kind:'now',d:'Secretly give away a chip that is not white. The gifts are mixed and dealt back out, for good. The priciest gift wins 2 rubies.',ask:['chip']},
  double:{t:'Double or Nothing',kind:'round',d:'After you stop safely, you may flip a coin. The points on your space double or vanish. You keep your coins.'},
  poker:{t:'Poker Night',kind:'now',d:'Secretly bet 1 to 3 points. The furthest pot that does not fizzle wins all the other bets.',ask:['1','2','3']},
  shortcut:{t:'Shortcut',kind:'now',d:'Take the shortcut and start 6 spaces ahead, but your white limit is 2 lower. Or stay on the trail.',ask:['short','trail']},
  lightning:{t:'Lightning Strike',kind:'round',d:'If you fizzle, lightning pulls one more chip from your bag. If it is not white, your pot is saved and you stop there.'},
  geyser:{t:'Geyser',kind:'round',d:'Hit exactly 7 in whites and shoot ahead 5 spaces.'},
  lights:{t:'Lights Out',kind:'round',d:'Your whites and your fizzle chance are hidden. Remember what you drew and trust your gut.'},
  goat:{t:'Hungry Goat',kind:'round',d:'The goat eats the first white you draw. You get it back after this round.'},
  rope:{t:'Rope Team',kind:'round',d:'You are tied to a rival. If nobody on your rope fizzles, you each score 3 points.'},
  treasure:{t:'Treasure Map',kind:'round',d:'An X marks one space. Land right on it without a fizzle and win a surprise chip.'}
};
export const TWISTS = {
  rich:{t:'Rich Start',d:'Everyone starts with 3 rubies.'},
  finale:{t:'Grand Finale',d:'Pot points count double in the last round.'},
  hidden:{t:'Secret Pots',d:'Rival pots stay hidden until everyone has finished.'},
  together:{t:'All Together',d:'Everyone picks Draw or Stop in secret, then you all reveal at once. Every round.'}
};
