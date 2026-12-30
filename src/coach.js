// The coach. It says what Expert would do in your seat, in every kind of game, and why. Like Expert it goes by what everyone can see:
// never the order of the bag, the seed or the coming event cards.
import {TRACK,BOOKS} from './data.js';
import {BUYS,VALUES} from './tipsdata.js';
import * as E from './engine.js';
import {decide} from './bots.js';import {HELPERS,POWERS} from './essence.js';import {PEOPLE} from './people.js';
const personOf=k=>PEOPLE[Object.keys(POWERS).indexOf(k)];
const {val,has,isFinal}=E,plural=(n,w)=>`${n} ${n===1?w:w==='ruby'?'rubies':w+'s'}`;
const NAME={w:'white',o:'pumpkin',g:'green',b:'blue',r:'red',y:'yellow',p:'purple',k:'black',t:'locoweed'};
export const chipName=c=>['o','k','p','t'].includes(c[0])&&c[1]==='1'?NAME[c[0]]:`${NAME[c[0]]} ${c[1]}`;
export const basketName=l=>l.length?l.map(chipName).join(' and '):'nothing';
// Everything below is given this view and nothing else. Bags are sorted, so no order can leak out. Only chips you were shown keep their place.
// What a rival owns is no secret, as everyone sees what they buy. If pots are hidden, what is in a rival's pot goes back with the rest.
export function look(g,i){
  const hide=E.potsHidden(g),order=(b,n=0)=>[...b.slice(0,b.length-n).sort(),...(n?b.slice(-n):[])];
  return structuredClone({cfg:g.cfg,event:g.event,round:g.round,phase:g.phase,step:g.step,ess:g.ess,near:g.near,helpers:g.helpers,foot:g.foot,beat:g.beat,supply:g.supply,seed:0,rc:g.rc.map(()=>0),deck:[],players:g.players.map((q,j)=>j===i?{...q,bag:order(q.bag,q.seen||0)}
    :hide?{...q,bag:order([...q.bag,...q.pot.map(x=>x.c)]),pot:[],pos:q.start,st:'draw',boom:false,hold:[],bowl:[],asks:[]}:{...q,bag:order(q.bag)})});
}
// Expert's move in this seat. The last one is kept, because the screen asks again and again.
let was='',is=null;
export function best(g,i){const k=i+JSON.stringify(g);if(k!==was){was=k;try{is=decide(g,i,()=>.5,'ace');}catch{is=null;}}return is;}
const left=g=>g.cfg.rounds-g.round;
const wCoin=g=>isFinal(g)?.2:Math.min(.62,.22+.05*left(g)),wGem=g=>isFinal(g)?.5:.55+.07*left(g);
// What a space is worth in points, with coins and rubies turned into points. This is the sum the simulator tested.
function worth(g,p,pos,boom,bowl=E.bowlPts(p)){
  const T=TRACK[Math.min(53,pos+1)],pts=(T.pts+bowl)*(isFinal(g)&&g.cfg.twists.finale?2:1),c=isFinal(g)?Math.floor(T.coins/5):T.coins*wCoin(g);
  return(T.ruby?wGem(g):0)+(boom?Math.max(pts,c):pts+c+.9);
}
function endBonus(g,p,extra){
  let v=0;const pot=p.pot.map(E.acts);if(extra&&!E.spilling(g,p))pot.push(E.actsAs(g,p,extra));
  const G=E.book(g,'g'),l2=pot.slice(-2).filter(c=>c[0]==='g'),sum=a=>a.reduce((n,c)=>n+val(c),0),w=sum(pot.filter(c=>c[0]==='w'));
  if(G===1)v+=l2.length*wGem(g);if(G===2)v+=sum(l2)*.18*left(g);if(G===3&&w===7)v+=sum(pot.filter(c=>c[0]==='g'))*.55;
  if(G===5&&!isFinal(g))v+=sum(l2)*.4;if(G===6)v+=l2.length*1.2;
  if(E.book(g,'p')===6)pot.forEach((c,i)=>{if(c[0]==='p'&&pot[i+1])v+=val(pot[i+1]);});
  if(has(g,'daredevil')&&(w===6||w===7))v+=2;
  return v;
}
// What the pot would be worth right after placing one chip.
function after(g,p,c){
  const boom=E.wouldFizzle(g,p,c)&&!(p.shield>0),spill=E.spilling(g,p),e=E.actsAs(g,p,c),k=e[0],b=E.book(g,k),n=p.bag.length;
  const extra=!spill&&k==='y'&&b===5&&n?Math.round(p.bag.reduce((a,x)=>a+val(x),0)/n):0,pos=Math.min(52,p.pos+E.moveOf(g,p,c)+extra);
  let v=worth(g,p,pos,boom,spill?E.bowlPts(p)+val(c)/2:undefined)+endBonus(g,p,c);
  if(boom||spill)return v;
  if(k==='k')v+=.8;if(k==='p')v+=b===6?1.5:.7;if(k==='t'&&b===4)v+=.3;if(k==='y')v+=.8;
  if(k==='r'&&b===6)v+=1;if(k==='r'&&b===2)v+=val(c)*.6;
  if(k==='b'){if(b===1)v+=.5*val(e);if(b===3&&TRACK[pos].ruby)v+=wGem(g);if(b===4&&TRACK[pos].ruby)v+=val(e);
    if(b===5&&p.pot.filter(x=>E.acts(x)[0]==='o').length>=val(e))v+=val(e);if(b===6)v+=wGem(g)*p.pot.slice(-val(e)).filter(x=>x.c==='w1').length;}
  return v;
}
// How much better or worse than an even draw is still worth taking. Whole-game tests did best with a little below even.
const LINE=g=>isFinal(g)?-.2:g.round<=3?-1:-.55;
export function drawOdds(g,p){
  if(!p.bag.length)return{fizz:0,gain:-1,go:false};
  const now=worth(g,p,p.pos,false)+endBonus(g,p),fizz=p.shield>0?0:E.fizzleChance(g,p);
  const gain=p.bag.reduce((a,c)=>a+after(g,p,c),0)/p.bag.length-now;
  const full=p.pos>=52&&!g.cfg.overflow;
  return{fizz,gain,shield:p.shield>0,go:!full&&(fizz===0||gain>LINE(g)),full};
}
const pct=x=>`${Math.min(99,Math.max(1,Math.round(100*x)))}%`;
const total=(g,q)=>{const at=E.score(q),c=Math.floor(TRACK[at].coins/5),v=E.potPts(q)*(g.cfg.twists.finale?2:1);return q.pts+(q.boom?Math.max(v,c):v+c);};
// Am I ahead if the last round ended right now?
const ahead=(g,p)=>!E.potsHidden(g)&&g.players.every(q=>q===p||total(g,q)<total(g,p));
function why(g,p,o,go){
  if(o.shield)return'Your shield covers this draw';if(!o.fizz)return'Nothing left can fizzle you';
  const T=TRACK[E.stopAt(g,p)],t=isFinal(g)?go?ahead(g,p)?'A few more points make it safer':'You need more points to win':ahead(g,p)?'You are ahead, so play it safe':'More risk than it is worth'
    :go?g.round<=3?'A fizzle costs little this early':o.fizz<.2?'The risk is small':'What you could gain is worth it':T.ruby?'Take the ruby here':'A fizzle would cost too much';
  return`${pct(o.fizz)} to fizzle. ${t}`;}
/* shopping */
// True when the game's rules match the tests closely enough to lean on them. They used 4 players, 9 rounds and Sets 1 to 4.
const tested=g=>!g.cfg.essence&&g.cfg.rounds===9&&g.players.length>2&&!isFinal(g)&&!g.cfg.big&&!(g.cfg.books.k>=5)&&!g.cfg.books.t&&['g','b','r','y','p'].every(k=>g.cfg.books[k]<=4);
const same=g=>['1','2','3','4'].find(s=>['g','b','r','y','p'].every(k=>String(g.cfg.books[k])===s));
export const buyRow=(s,r,c)=>BUYS[s]?.[r]?.[c]?.split('|').map(x=>{const[b,w]=x.split(' ');return{b:b.split('+'),win:parseFloat(w),tie:w.endsWith('~')};});
const sold=(g,p,b)=>E.cartError(g,p,b)===null;
// A chip's worth from the single-chip tests. Null when its rule was never tested.
const chipWin=(g,c)=>{const v=['o','k'].includes(c[0])?1:g.cfg.books[c[0]];return VALUES[c[0]==='o'||c[0]==='k'?same(g)||1:v]?.[c]?.[g.round-1]??null;};
const guess=(g,b)=>b.reduce((a,c)=>{const v=chipWin(g,c);return a===null||v===null?null:a+v;},0);
function baskets(g,p){
  const l=E.shopList(g).filter(x=>x.open&&x.left&&x.price<=p.coins),r=[];
  const go=(i,b,m)=>{for(let j=i;j<l.length;j++){const x=l[j];if(x.price>m||b.some(c=>c[0]===x.c[0]))continue;const n=[...b,x.c];r.push(n);if(n.length<E.maxBuy(g))go(j+1,n,m-x.price);}};
  go(0,[],p.coins);return r;
}
export function buyAdvice(g,p){
  if(!tested(g))return null;
  const s=same(g),row=s&&!has(g,'sale')&&!has(g,'queue')?buyRow(s,g.round,p.coins)?.filter(x=>sold(g,p,x.b)):null;
  if(row?.length)return{known:true,row,best:row[0],ties:row.slice(1).filter(x=>x.tie)};
  const all=baskets(g,p).map(b=>({b,win:guess(g,b)})).filter(x=>x.win!==null).sort((a,b)=>b.win-a.win||(a.b.join()<b.b.join()?-1:1));
  return all.length?{known:false,row:all,best:all[0],ties:[]}:null;
}
/* the overall plan: four parts of the game, each with one idea. A short game skips to the later parts sooner. */
export const PARTS=[
  {t:'Build your bag',s:'Go far. A fizzle is fine.',d:'Points are small now, but a new chip helps in every round to come. So go for coins. If you fizzle, you can still go shopping.'},
  {t:'Get big chips',s:'Buy strong chips. Fizzle less.',d:'You can afford the chips that move you far now. Fizzling starts to hurt, because you lose either the points or the shopping.'},
  {t:'Score points',s:'Stop while you are safe.',d:'A new chip gets only a round or two of use, so points matter most. Stop sooner, and take a ruby space when you land on one.'},
  {t:'Beat the leader',s:'Ahead? Stop. Behind? Draw.',d:'Only the final score counts now. If you are ahead, stop early. If you are behind, a safe pot will not win it, so keep drawing.'}];
export const partOf=g=>isFinal(g)?3:left(g)>=6?0:left(g)>=3?1:2;
// What Expert would buy with this many coins at the end of this round.
function wish(g,i,coins){const v=structuredClone(g),p=v.players[i];v.phase='shop';p.asks=[];p.cart=null;p.coins=coins;p.power=null;v.event=null;delete v.helpers;v.cfg={...v.cfg,essence:false,helpers:false};
  try{const a=decide(v,i,()=>.5,'ace');return a?.t==='buy'&&a.cart.length?a.cart:null;}catch{return null;}}
const cost=(g,b)=>b.reduce((a,c)=>a+E.price(g,c),0);
// While drawing: what stopping here would buy, and how much further the next better buy is.
export const goal=(real,i)=>goalOf(look(real,i),i);
function goalOf(g,i){
  const p=g.players[i];if(g.phase!=='draw'||isFinal(g)||p.st!=='draw')return null;
  const at=E.stopAt(g,p),c=TRACK[at].coins,now=wish(g,i,c);
  for(let n=1;n<=8&&at+n<54;n++){const c2=TRACK[at+n].coins;if(c2===c)continue;const b=wish(g,i,c2);if(b&&(!now||cost(g,b)>=cost(g,now)+3))return{now,coins:c,more:n,next:b,then:c2};}
  return{now,coins:c};
}
// The plan for this round, with a line on what is special about this game.
export function plan(real,i){
  const g=look(real,i),p=g.players[i],n=partOf(g),x=[];
  if(isFinal(g)&&!E.potsHidden(g)&&g.phase==='draw'){const r=g.players.filter(q=>q!==p).map(q=>q.pts),d=Math.max(...r)-p.pts;x.push(d>0?`You start this round ${plural(d,'point')} behind the leader.`:d<0?`You start this round ${plural(-d,'point')} ahead.`:'You start this round level with the leader.');}
  if(g.cfg.essence)x.push(isFinal(g)?'Every essence is 1 point this round, so more colors help.':n<2?'With Essence, new colors help twice: they move you, and each color in your pot is 1 essence.':'Different colors in your pot still earn you essence prizes.');
  const f=(g.helpers||[]).filter(k=>!p.used?.includes(k)).length;if(f&&n>1)x.push(`You have ${plural(f,'favor')} left. Use one if it wins you more than ${g.cfg.helpers?'2 points':'nothing'}.`);
  return{n,...PARTS[n],more:x};
}
// Why a chip is worth its price, in a few words.
function whyBuy(g,b){const c=[...b].sort((a,z)=>E.price(g,z)-E.price(g,a))[0],k=c[0],v=val(c);
  if(k==='k')return left(g)>=4?'Black can pay you every round, so get it early':'Black can still pay you a few times';
  if(v===6)return'It moves you 6 every time you draw it';if(v>=4)return`It moves you ${v} every time you draw it`;
  if(k==='o')return'A cheap chip that is not white, so your bag gets safer';
  if(left(g)<3&&k==='p')return'Purple pays points, and points count most now';
  return b.length>1?'Two chips that are not white make your bag safer':'It moves you on, and makes your bag safer';}
/* what the coach says right now. Each takes the real game and a seat, and looks only through look(). */
const prizeText=z=>!z?'nothing':[z.pts&&plural(z.pts,'point'),z.tail&&plural(z.tail,'rat tail'),z.ruby&&plural(z.ruby,'ruby'),z.chip&&`a ${chipName(z.chip)}`].filter(Boolean).join(' and ');
const EV={ruby:'Take the ruby',spaces:'Take the spaces',oranges:'Take the pumpkins',clean:'Pay for it',no:'Say no',sip:'Take a sip'};
function answer(g,p,q,v){
  const none=(b,t)=>({b,t}),chipOr=(t,f)=>v===null||v===undefined?none(f,'It does not help you enough here'):{b:`Pick the ${chipName(v)}`,t};
  switch(q.k){
    case'near':return{b:'Pick any',t:'In our tests they all win about the same'};
    case'ess':{const z=isFinal(g)?null:E.prizeAt(p,v);return{b:v===q.opts[0]?`Stay on ${v}`:`Go down to ${v}`,t:z?`It pays ${prizeText(z)}`:'It is worth the most here'};}
    case'flip':return v?{b:'Flip it',t:'You are behind, so a gamble helps'}:{b:'Keep the points',t:'You are in front, so no need to gamble'};
    case'event':if(q.ev==='poker')return{b:`Bet ${v}`,t:v==='3'?'You start in front, so bet big':'You have ground to make up, so bet small'};if(q.ev==='potluck')return{b:`Give the ${chipName(v)}`,t:'It costs you little, and the priciest gift wins rubies'};if(v==='short'||v==='trail')return v==='short'?{b:'Take the shortcut',t:'Your bag is light on whites'}:{b:'Stay on the trail',t:'Your bag has a lot of whites'};
      return EV[v]?{b:EV[v],t:v==='sip'?'You are behind, so a gamble helps':v==='no'&&q.opts.includes('sip')?'You are in front, so no need to gamble':'Worth the most from here'}:q.ev==='bets'?{b:`Guess ${v}`,t:'About 3 in 10 pots fizzle'}:chipOr('Worth the most from here','None');
    case'peek':return v===null?{b:'Put them back',t:'None of these helps you enough'}:{b:`Place the ${chipName(q.chips[v])}`,t:q.chips[v][0]==='w'?'It is worth the extra whites':'It moves you up and is not white'};
    case'putback':return{b:'Put it back',t:'Fewer whites means safer draws'};
    case'aside':return{b:'Put them in your pot',t:'Every space counts'};
    case'fizzle':return v==='shop'?{b:'Go shopping',t:left(g)>3?'New chips pay you back every round':'Chips still pay back more than the points'}:{b:'Take the points',t:'Too late for new chips to pay back'};
    case'start':return v==='tube'?{b:'Move up the tube',t:'The next prize is worth it'}:{b:'Move your start',t:'It helps in every round to come'};
    case'prize':return v==='ruby'?{b:'Take the ruby',t:'It helps pay for your flask'}:{b:'Move your start',t:'It helps in every round to come'};
    case'pick':return chipOr('The best of these for your bag','None');
    case'next':case'back':return chipOr('The furthest one that is not white','None');
    case'hold':return{b:`Keep the ${chipName(q.chips[v])}`,t:'Whites are better left out'};
    case'upgrade':return v===null?{b:'Skip it',t:'Nothing here gets better'}:{b:`Get the ${chipName(q.opts[v][1])}`,t:'The biggest step up'};
    case'pay':return v?{b:'Pay the ruby',t:'3 spaces are worth more here'}:{b:'Keep the ruby',t:'It is worth more than 3 spaces here'};
    case'boost':case'trade':return v?{b:`Trade ${v}`,t:'It is a good swap right now'}:{b:'Skip it',t:'Keep it for later'};
    case'spend':return{b:v.length?`Buy ${basketName(v)}`:'Buy nothing',t:'The most for these coins'};
  }
  return null;}
const HELP={fire:'You are about to stop, and this makes room for more',library:'It is a risky draw, so look first',mail:'A big chip first, and no risk',trade:'The coins buy something better',auction:'It saves the most on this buy',junk:'Fewer whites in the next rounds',tow:'It makes up for the fizzle',band:'Two free prizes',photo:'Your last chip is a big one'};
// What buying b wins in our tests, or null where they do not reach.
// While the bag is still growing, the best reason to draw is what it would buy.
let aimed='',aimIs='';
function aim(g,i,p,o){if(!o.fizz||o.shield||partOf(g)>1)return'';const k=i+JSON.stringify([p,g.round,g.supply,g.event]);if(k!==aimed){aimed=k;const G=goalOf(g,i);aimIs=G?.next&&G.more<=5?`${plural(G.more,'more space').replace('more spaces','more spaces')} could buy ${basketName(G.next)}`:'';}return aimIs&&`${pct(o.fizz)} to fizzle. ${aimIs}`;}
const winOf=(g,A,b)=>!A?null:b.length?A.row.find(x=>key(x.b)===key(b))?.win??(A.known?null:guess(g,b)):0;
const key=b=>[...b].sort().join('+');
export function hint(real,i){
  const g=look(real,i),p=g.players[i],q=p.asks[0],a=best(g,i);if(!a)return null;
  if(q)return a.t==='answer'?answer(g,p,q,a.v):null;
  if(a.t==='help')return{b:`Use ${HELPERS[a.k].t}`,t:a.c?`${a.k==='mail'?'Choose':'Hand back'} the ${chipName(a.c)}`:HELP[a.k]||HELPERS[a.k].d};
  if(a.t==='near')return{b:`Ask ${(personOf(p.power)?.name||'your neighbor').split(' ')[0]}`,t:'Now is a good time for that power'};
  if(g.phase==='draw'&&p.st==='draw'&&!p.ready){
    const o=drawOdds(g,p);
    if(a.t==='use')return{b:`Use the ${chipName(p.hold[a.i])}`,t:'It has to go in, and it is safe now'};
    if(a.t==='flask')return{b:'Use your flask',t:`Put that ${chipName(E.lastPlaced(p))} back. Fewer whites, so you can go further`};
    if(a.t==='shake')return{b:'Shake the bag',t:'Your next chip would fizzle you'};
    if(a.t==='draw')return{b:'Draw',t:p.hold?.length?'Your held white will fizzle you anyway, so go further first':p.seen?'You know the next chip is fine':aim(g,i,p,o)||why(g,p,o,true)};
    if(a.t==='stop')return{b:'Stop',t:!p.bag.length?'Your bag is empty':o.full?'You are at the top of the road':p.seen?'The next chip would fizzle you':why(g,p,o,false)};
    return null;
  }
  if(g.phase==='shop'&&a.t==='buy'){
    if(!a.cart.length)return p.coins<3?null:{b:'Buy nothing',t:'Nothing here helps you enough'};
    const w=winOf(g,buyAdvice(g,p),a.cart);
    return{b:`Buy ${basketName(a.cart)}`,t:whyBuy(g,a.cart),x:w>=1?`In our tests this won about ${Math.round(w)} more in 100 games than buying nothing.`:''};
  }
  if(g.phase==='gems'&&a.t==='gems'){const n=k=>a.plan.filter(x=>x===k).length,L=[n('pot')&&`Move your start up${n('pot')>1?' '+n('pot'):''}`,n('tube')&&'Move up the tube',n('flask')&&'Fill your flask'].filter(Boolean);
    return L.length?{b:L.join(', then ').replace(/then (.)/g,(m,c)=>'then '+c.toLowerCase()),t:n('flask')&&!n('pot')?'You will want it in the last rounds':'It helps in every round to come'}:p.rubies>1?{b:'Keep your rubies',t:'Every 2 left at the end make 1 point'}:null;}
  return null;
}
// A warning before a clearly bad move, or null. a is the move about to be made. It never argues with the hint.
export function warn(real,i,a){
  const g=look(real,i),p=g.players[i],q=p.asks[0];
  if(a.t==='answer'&&q){
    if(q.k==='peek'&&a.v!==null&&E.wouldFizzle(g,p,q.chips[a.v])&&!(p.shield>0))return{t:'That one fizzles!',d:`The ${chipName(q.chips[a.v])} takes your whites over the limit. You can put them all back.`};
    if(q.k==='fizzle'&&a.v==='points'&&left(g)>=5&&best(g,i)?.v==='shop')return{t:'Take the points now?',d:'This early, new chips help more. In our tests, always taking the points won far fewer games.'};
    return null;
  }
  if(g.phase==='draw'&&p.st==='draw'&&!q&&(a.t==='draw'||a.t==='stop')){
    const o=drawOdds(g,p),m=best(g,i)?.t;
    if(a.t==='draw'&&m==='stop'&&!p.hold?.length&&p.bag.length&&(o.fizz>=.5||o.fizz>=.25&&o.gain<=LINE(g)-.5))return{t:'Risky draw!',d:`${why(g,p,o,false)}.`};
    if(a.t==='stop'&&m==='draw'&&p.bag.length&&!o.full){if(!o.fizz)return{t:'Stop already?',d:`${o.shield?'You are shielded':'Nothing left in your bag can fizzle you'}, so one more draw is safe.`};if(o.gain>=1||g.round<=3&&o.fizz<.4)return{t:'Stop already?',d:`${why(g,p,o,true)}.`};}
    return null;
  }
  if(g.phase==='shop'&&a.t==='buy'){
    const m=best(g,i),b=m?.t==='buy'?m.cart:null;if(!b?.length||key(b)===key(a.cart))return null;
    const A=buyAdvice(g,p),w=winOf(g,A,b),v=winOf(g,A,a.cart);
    if(!a.cart.length&&(w===null?left(g)>=2:w>=5))return{t:'Leave without buying?',d:`You could still get ${basketName(b)}.`};
    if(w===null||v===null||w-v<5)return null;
    return{t:'There is a better buy',d:`In our tests, ${basketName(b)} wins about ${Math.round(w-v)} more in 100 games than ${basketName(a.cart)}.`};
  }
  return null;
}
