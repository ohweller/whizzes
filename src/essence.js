// Essence and neighbors: every number, rule text and prize of this expansion. The people are in people.js, the rules run in engine.js.
// The essence flask has spaces 0 to 10. What each space pays is the same for everyone: an extra rat tail, or points.
export const TAIL={tail:1},PRIZES=[null,TAIL,null,TAIL,null,TAIL,null,{pts:1},{pts:1},{pts:2},{pts:2}];
export const TOP_SPACE=PRIZES.length-1;
// The numbers inside the powers, set by playing many games with bots.
export const NUM={peekCost:2,edgeCost:3,edgeAt:6,edgePts:1,climberCost:3,climberSpaces:1,scrapCost:3,
  tidyWhites:6,tidyPer:2,collectFrom:7,collectOwn:2,collectPts:1,thriftFrom:2,thriftMore:5,thriftCoins:2,thriftRuby:1,thriftPts:1,twinsFrom:2,twinsMore:4,twinsOff:4,
  lift:2,fire:1,library:3,tow:3,guide:1};
const N=NUM,s=(n,w)=>n===1?`a ${w}`:`${n} ${w}s`;
// n: the shortest form. d: the rule. when: 'draw' = spend essence in the next drawing part, 'count' = pays by the space you reach. chip: a gift for the bag at the start of the game.
export const POWERS={
  tidy6:{n:'Neat pot',when:'count',d:`Stop safely with whites at ${N.tidyWhites} or less, and score 1 point for every ${N.tidyPer} spaces your essence reaches, rounded up.`},
  edge:{n:'Dare',when:'draw',cost:N.edgeCost,d:`Spend ${N.edgeCost} essence when your whites are at ${N.edgeAt} or more: if your next chip does not fizzle you, score ${s(N.edgePts,'point')}.`},
  twins:{n:'Buy a pair',when:'count',d:`Reach space ${N.twinsFrom} and you may buy two chips of one color in this round's shopping. From space ${N.twinsMore}, the second costs ${N.twinsOff} coins less.`},
  peek:{n:'Peek',when:'draw',cost:N.peekCost,d:`Spend ${N.peekCost} essence to look at your next chip before you choose to draw or stop. You cannot shake your bag until you draw it.`},
  thrift:{n:'Save coins',when:'count',d:`Reach space ${N.thriftFrom}, then leave the stall with ${N.thriftCoins} or more coins, and gain a ruby. From space ${N.thriftMore}, also score ${s(N.thriftPts,'point')}.`},
  collect:{n:'Collector',when:'count',d:`Reach space ${N.collectFrom} and score ${s(N.collectPts,'point')} for each color you have ${N.collectOwn} or more of in your pot. White does not count.`},
  climber:{n:'Stairs',when:'draw',cost:N.climberCost,d:`Spend ${N.climberCost} essence to move ${N.climberSpaces===1?'1 space':N.climberSpaces+' spaces'} further along the road, without drawing.`},
  scrap:{n:'Sweep',when:'draw',cost:N.scrapCost,d:`Spend ${N.scrapCost} essence to sweep a white 1 out of your bag until the round ends.`}};
export const POWER_KEYS=Object.keys(POWERS);
export const costOf=k=>NUM[k+'Cost']||0;
// Helpers are free: everyone has 3 tokens, one for each helper in the game.
// when: 'first' = before your first draw, 'draw' = while drawing, 'shop' = at the stall before you buy, 'end' = after the scores
export const HELPERS={
  lift:{t:'Lift Operator',b:'Lift',when:'first',d:`Start this round ${N.lift} spaces further. Use before your first draw.`},
  fire:{t:'Fire Chief',b:'Fire',when:'draw',d:`Your white limit is ${N.fire} higher this round.`},
  mail:{t:'Mail Carrier',b:'Mail',when:'first',d:'Pick any chip in your bag to be your first chip. Use before your first draw.'},
  library:{t:'Librarian',b:'Look',when:'draw',d:`See your next ${N.library} chips, in order.`},
  tow:{t:'Tow Truck',b:'Tow',when:'end',d:`After a fizzle, start the next round ${N.tow} spaces further.`},
  band:{t:'Marching Band',b:'Band',when:'end',d:'Roll the bonus die, even if you were not the furthest.'},
  photo:{t:'Photographer',b:'Photo',when:'end',d:'Score the number on the last chip in your pot.'},
  trade:{t:'Trading Post',b:'Trade',when:'shop',d:'Before you buy, hand back a chip for its price in coins.'},
  guide:{t:'Trail Guide',b:'Guide',when:'draw',d:`Your essence reaches ${N.guide} space${N.guide===1?"":"s"} further this round.`}};
export const HELPER_KEYS=Object.keys(HELPERS);
