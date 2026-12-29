// Hot Springs and neighbors: every number, rule text and prize of this expansion. The people are in people.js, the rules run in engine.js.
// The trail: 12 spots. A prize is points, rubies, a chip, or a start move.
export const TRAIL=[null,{ruby:1},{pts:1},{chip:'o1'},{pts:1},{ruby:1},{start:1},{pts:2},{ruby:1},{chip:'o1'},{pts:2},{ruby:1},{pts:3}];
export const TOP_SPOT=TRAIL.length-1;
// The four ways to climb. n: a short name for a screen with little room.
export const CLIMBS={pumpkins:{t:'3 or more pumpkins',n:'3 pumpkins'},big:{t:'A chip of 4 or higher',n:'A 4 or higher'},trio:{t:'3 chips of one color, not white',n:'3 of a color'},whites:{t:'Whites at 7 or more, fizzled or not',n:'7 whites'}};
// The numbers inside the powers, set by playing many games with bots.
export const NUM={climbPumpkins:3,climbWhites:7,tidyChips:5,tidyWhites:5,tidyPts:5,edgeAt:7,edgePts:1,twinsOff:3,thriftCoins:2,thriftRuby:1,thriftPts:1,collectOwn:3,collectPts:1,climbSteps:2,climbRuby:1,climbPts:1,scrapCost:2,scrapMax:2,lift:3,fire:2,library:3,tow:4,guide:2};
const N=NUM,s=(n,w)=>n===1?`a ${w}`:`${n} ${w}s`,both=(p,r)=>[r&&(r===1?'a ruby':r+' rubies'),p&&s(p,'point')].filter(Boolean).join(' and ');
// d: the rule in a line or two. n: the shortest form.
export const POWERS={
  tidy6:{n:`Neat pot: ${s(N.tidyPts,'point')}`,d:`Stop safely with ${N.tidyChips} or more chips in your pot and whites at ${N.tidyWhites} or less: gain ${s(N.tidyPts,'point')}.`},
  edge:{n:'Points for daring',d:`Each chip you add safely while your whites are already at ${N.edgeAt} or more scores ${s(N.edgePts,'point')}.`},
  twins:{n:'Buy 2 of one color',d:`At the stall you may buy two chips of the same color, even two of the same chip. The second costs ${N.twinsOff} coins less.`},
  peek:{n:'Peek once a round',d:'Once a round, peek at your next chip before you choose to draw or stop.'},
  thrift:{n:`Save ${N.thriftCoins} coins`,d:`Leave the stall with ${N.thriftCoins} or more coins and gain ${both(N.thriftPts,N.thriftRuby)}.`},
  collect:{n:'Points for big colors',d:`At the end of the game, score ${s(N.collectPts,'point')} for each color you own ${N.collectOwn} or more of. White does not count.`},
  climber:{n:`Climb ${N.climbSteps} at once`,d:`Climb ${N.climbSteps} or more steps on the trail after a round and gain ${both(N.climbPts,N.climbRuby)}.`},
  scrap:{n:'Throw out white 1s',d:`Up to ${N.scrapMax} times a game, when you spend rubies, pay ${N.scrapCost} rubies to throw away a white 1 for good.`}};
export const POWER_KEYS=Object.keys(POWERS);
// when: 'first' = before your first draw, 'draw' = while drawing, 'shop' = at the stall, 'end' = while spending rubies
export const HELPERS={
  lift:{t:'Lift Operator',b:'Lift',cost:1,when:'first',d:`Start this round ${N.lift} spaces further. Use before your first draw.`},
  fire:{t:'Fire Chief',b:'Fire',cost:2,when:'draw',d:`Your white limit is ${N.fire} higher this round.`},
  mail:{t:'Mail Carrier',b:'Mail',cost:2,when:'first',d:'Pick any chip in your bag to be your first chip. Use before your first draw.'},
  library:{t:'Librarian',b:'Look',cost:1,when:'draw',d:`See your next ${N.library} chips, in order.`},
  tow:{t:'Tow Truck',b:'Tow',cost:1,when:'end',d:`After a fizzle, start the next round ${N.tow} spaces further.`},
  band:{t:'Marching Band',b:'Band',cost:1,when:'end',d:'Roll the bonus die, even if you were not the furthest.'},
  photo:{t:'Photographer',b:'Photo',cost:2,when:'end',d:'Score the number on the last chip in your pot.'},
  trade:{t:'Trading Post',b:'Trade',cost:1,when:'shop',d:'Before you buy, hand back a chip for its price in coins.'},
  guide:{t:'Trail Guide',b:'Guide',cost:1,when:'end',d:`Climb ${N.guide} more steps on the trail. Each step past the top is a point.`}};
export const HELPER_KEYS=Object.keys(HELPERS);
