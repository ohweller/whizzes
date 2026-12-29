// Every computer player, as plain data. bots.js reads these blocks, so adding a bot means adding one block here.
// Then run `npm test` (it checks every block) and `npm run winrates -- yourbot medium` (it shows how strong the bot is).
//
// A LEVEL says how well a bot plays. Lists of 9 are one entry for each round; shorter games use the end of the list.
//   name, about   what people see
//   buying        'learned' = the shopping values in buyvalues.js, worked out by simulation. 'guess' = a rough rule of thumb.
//                 A number from 0 to 1 mixes the two. Any other name added to VALUES in buyvalues.js works too.
//   slips         0 = always buys its favourite, 1 = often buys something else
//   stop          a number: draws while the chance of a fizzle is at most this. Or 'odds': weighs up what the next chip could bring.
//   bravery       only with 'odds': how many points it is ready to give up on average for one more chip. More = braver.
//   flask         'early' = when the odds look bad. {white:2,from:6} = on a white 2 or bigger, from round 6. {white:2,from:6,big:3} = a white 3 from round 3
//   rubies        for each round: 'start' (move the start space), 'flask' (fill the flask if it is empty, keep the rest), 'save'. Or 'mixed' = a bit of both, 'flask sooner' = the same but refills the flask earlier.
//   fizzle        for each round: take 'shop' or 'points' after a fizzle. Or 'even' = compares the two.
//   plan          the name of a trained plan in plans.js, one for each chip set and one for mixes. It takes the place of buying, stop,
//                 bravery, flask, fizzle and watches, so a block with a plan leaves those out.
//   closer        true = in the last round it deals out every bag many times in its head and does what wins most often (closer.js).
//   brain         true = shops and draws by its chance to win, with a net and a look-ahead (brain.js), in the kinds of game it has
//                 practiced. In any other game it follows its plan, as Hard does.
//   watches       what it notices about its rivals, only things everyone can see:
//                   blacks: buys black only as far as it beats the neighbours. bonusDie: what the furthest safe pot is worth (points).
//                   lastRound: how many points first place is worth when choosing to draw or stop in the last round.
const all=x=>Array(9).fill(x);
export const LEVEL_BLOCKS={
  easy:{name:'Easy',about:'Works out the odds, but buys by feel.',
    buying:'guess',slips:0,stop:'odds',bravery:all(0),flask:'early',rubies:'flask sooner',fizzle:'even',watches:{}},
  medium:{name:'Medium',about:'Knows which chips pay off, saves its flask and watches its rivals.',
    buying:'learned',slips:0,stop:'odds',bravery:[1,1,1,.55,.55,.55,.55,.55,.2],flask:{white:2,from:6},
    rubies:['start','start','start','start','start','start','save','flask','save'],
    fizzle:['shop','shop','shop','shop','shop','shop','points','points','points'],
    watches:{blacks:true,bonusDie:1,lastRound:8}},
  hard:{name:'Hard',about:'Has practiced every chip set and has a plan for each one.',plan:'hard',slips:0,
    rubies:['start','start','start','start','start','start','save','flask','save']},
  ace:{name:'Expert',about:'Weighs every choice by its chance to win.',plan:'hard',brain:true,closer:true,slips:0,
    rubies:['start','start','start','start','start','start','save','flask','save']}
};
// The bot used when nobody chose one.
export const DEFAULT='medium';
// Names from earlier versions. Saved games and rooms still use them, so 'expert' stays with the old bot and today's Expert is 'ace'.
export const OLD_NAMES={careful:'easy',typical:'easy',bold:'easy:risk',expert:'easy'};
// A STYLE says what a bot likes. It goes after the level, as in 'medium:combo', and works with every level.
//   likes      how much more (or less) it wants a colour (o g b r y p k t) or a size (1 2 4)
//   pairs      {buy,version,own,atLeast,times}: wants `buy` more once it has that many of `own`. Leave out version for any version.
//   bravery    points added to the level's bravery (0.1 of it is added to a number in stop)
export const STYLE_BLOCKS={
  balanced:{name:'Balanced',about:'Buys a bit of everything.',likes:{},pairs:[],bravery:0},
  movers:{name:'Big movers',about:'Saves up for the biggest numbers.',likes:{4:1.3},pairs:[],bravery:0},
  combo:{name:'Combo builder',about:'Collects chips that work together.',likes:{},bravery:0,
    pairs:[{buy:'r',version:1,own:'o',atLeast:2,times:1.3},{buy:'o',version:1,own:'r',atLeast:2,times:1.3},{buy:'y',own:'y',atLeast:1,times:1.1},{buy:'g',own:'g',atLeast:2,times:1.1},{buy:'p',own:'p',atLeast:1,times:1.1},{buy:'b',version:2,own:'b',atLeast:1,times:1.1},{buy:'r',version:4,own:'r',atLeast:1,times:1.1}]},
  pumpkin:{name:'Pumpkin lover',about:'Never says no to a pumpkin.',likes:{o:1.5},pairs:[],bravery:0},
  risk:{name:'Risk taker',about:'Always wants one more chip.',likes:{},pairs:[],bravery:.4}
};
