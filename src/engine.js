// Pure rules engine. State is plain JSON; act() mutates and returns {ok} or {ok:false,err}.
import {TRACK,LAST,MAX_POS,TAILS,TUBES,DIE,supplyFor,START_BAG,BUYABLE,UNLOCK,BOOKS,EVENTS} from './data.js';
import {TRACKS,TOP_SPACE,NUM,POWER_KEYS,HELPERS,HELPER_KEYS,TYPES,TOKEN,POWERS,costOf,typeKeys} from './essence.js';
export const colour=c=>c[0], val=c=>+c[1];
// Counter-based random: each stream (one per player's bag, one for the table) is independent of timing,
// so message order can never change a draw, and a refresh can never re-roll one.
function mix(a,b,c){let h=(a^0x9e3779b9)>>>0;for(const x of [b,c,a]){h=Math.imul(h^(x>>>0),0x85ebca6b)>>>0;h=(h^(h>>>13))>>>0;h=Math.imul(h,0xc2b2ae35)>>>0;h=(h^(h>>>16))>>>0;}return h>>>0;}
export function rnd(g,s,n){const lim=4294967296-4294967296%n;let x;do{x=mix(g.seed,s+101,g.rc[s]++);}while(x>=lim);return x%n;}
const sum=a=>a.reduce((x,y)=>x+y,0);
export function book(g,c){const b=g.cfg.books;return c==='k'?(b.k>=5?b.k:g.players.length===2?2:1):c==='o'?(g.cfg.big?2:1):c==='w'?1:c==='t'?b.t||1:b[c];}
// Colours on sale in this game.
export const buyable=g=>g.cfg.books.t?[...BUYABLE,'t']:BUYABLE;
// A locoweed that copies stands for the chip it copied, for as long as it is in the pot. x.c is always the real chip.
export const acts=x=>x.as||x.c;
const isK=k=>x=>acts(x)[0]===k;
export const rule=(g,c)=>BOOKS[c][book(g,c)];
export const has=(g,e)=>g.event===e;
export const isFinal=g=>g.round===g.cfg.rounds;
const INSTEP=new Set(['stampede','skunk','avalanche','goldrush']);
export const lockstep=g=>isFinal(g)||INSTEP.has(g.event)||!!g.cfg.twists.together;
// Lights Out: the player still drawing cannot see their own whites, pot or chances.
export const dark=(g,p)=>has(g,'lights')&&g.phase==='draw'&&p.st==='draw';
export const potsHidden=g=>g.phase==='draw'&&(has(g,'fog')||!!g.cfg.twists.hidden);
export function newGame(o){
  const g={v:1,gid:o.gid||Math.random().toString(36).slice(2,10),seed:(o.seed??Math.floor(Math.random()*2**32))>>>0,cfg:{rounds:o.rounds??9,books:{g:1,b:1,r:1,y:1,p:1,...o.books},tubes:!!o.tubes,big:!!o.big,overflow:!!o.overflow,coach:!!o.coach,events:o.events!==false,twists:{...o.twists},...(o.essence&&{essence:true}),...(o.helpers&&{helpers:true})},
    round:0,phase:'',step:0,event:null,deck:[],supply:supplyFor(o.players.length,o),players:[],rc:[],first:0,n:0,askN:0,hist:[]};
  g.rc=Array(o.players.length+1).fill(0);const T=o.players.length;
  g.players=o.players.map((p,i)=>({id:i,name:p.name,bot:p.bot||null,bag:[...START_BAG],pot:[],aside:[],hold:[],bowl:[],next:[],pts:0,rubies:g.cfg.twists.rich?3:1,flask:true,start:0,tube:0,head:0,rats:0,pos:0,st:'idle',asks:[],rep:[],n:0,tally:{fizz:0,safe7:0,best:0,flask:0,die:0,draws:0,white:0,shakes:0,rubies:0}}));
  for(const p of g.players)for(const c of p.bag)g.supply[c]--;
  const d=Object.keys(EVENTS);for(let i=d.length-1;i>0;i--){const j=rnd(g,T,i+1);[d[i],d[j]]=[d[j],d[i]];}g.deck=d;if(more(g))openMore(g,o.pick);
  startRound(g);return g;
}
const table=g=>g.players.length;
/* ---- Essence with its neighbors, and the helpers. Each has its own switch. Nothing here runs, and no field is added, with both off ---- */
const more=g=>!!(g.cfg.essence||g.cfg.helpers);
function shuffled(g,a){const d=[...a],T=table(g);for(let i=d.length-1;i>0;i--){const j=rnd(g,T,i+1);[d[i],d[j]]=[d[j],d[i]];}return d;}
// Helpers: one of each type, picked before the game or left to chance.
function openMore(g,pick={}){if(g.cfg.helpers)g.helpers=Object.keys(TYPES).map(t=>{const L=typeKeys(t),d=shuffled(g,L)[0];return L.includes(pick?.[t])?pick[t]:d;});
  if(g.cfg.essence)g.near=shuffled(g,POWER_KEYS).slice(0,3);for(const p of g.players)Object.assign(p,{power:null,ess:0,used:[],away:[],tail:0,tailNext:0});}
export const hasPower=(p,k)=>p.power===k;
const inPot=p=>[...p.pot.map(x=>x.c),...(p.bowl||[])];
export const colorsIn=p=>[...new Set(inPot(p).map(c=>c[0]))].filter(k=>k!=='w');
export const besides=(g,p)=>{const n=table(g);return[...new Set([(p.id+1)%n,(p.id+n-1)%n])].filter(i=>i!==p.id).map(i=>g.players[i]);};
// Locoweed 6: every one in the pot is a space of its own, on top of the color.
export const locoSpaces=(g,p)=>g.cfg.books.t===6?inPot(p).filter(c=>c[0]==='t').length:0;
// How far the essence gets: colors, whites at exactly 7, neighbors who fizzled, and the guide.
export function essenceOf(g,p){const e={colors:colorsIn(p),seven:whiteSum(p)===7?1:0,fizz:besides(g,p).filter(q=>q.boom).length,more:p.more||0,loco:locoSpaces(g,p)};e.n=Math.min(TOP_SPACE,e.colors.length+e.loco+e.seven+e.fizz+e.more);return e;}
// What a space pays this player: every neighbor has a row of prizes of their own.
export const prizeAt=(p,n)=>TRACKS[p.power]?.[n]||null;
// Lower spaces worth offering: something else than the space you are on, and not clearly less. The nearest two at most.
const about=z=>z?(z.pts||0)+(z.tail||0)*.7+(z.ruby||0)*.85+(z.chip?.7:0):0,covers=(a,b)=>['pts','tail','ruby','chip'].every(k=>k==='chip'?!b.chip||a?.chip===b.chip:(a?.[k]||0)>=(b[k]||0));
export function lowerSpaces(p,n){const top=prizeAt(p,n),L=[];for(let i=n-1;i>0&&L.length<2;i--){const z=prizeAt(p,i);if(!z||about(z)<about(top)-.35||[top,...L.map(j=>prizeAt(p,j))].some(a=>covers(a,z)))continue;L.push(i);}return L;}
// What a neighbor who pays at once gives for this space.
export function payout(p,at){
  if(hasPower(p,'tidy6')&&!p.boom&&whiteSum(p)<=NUM.tidyWhites)return Math.ceil(at/NUM.tidyPer);
  if(hasPower(p,'collect')&&at>=NUM.collectFrom){const n={};for(const c of inPot(p))if(c[0]!=='w')n[c[0]]=(n[c[0]]||0)+1;return NUM.collectPts*Object.values(n).filter(x=>x>=NUM.collectOwn).length;}
  return 0;}
// Comes before the bonus die. First everyone's count, with a question for those who may want a lower space; then the prizes.
function essenceStep(g){
  if(g.ess===0){for(const p of g.players){p.count=essenceOf(g,p);p.ess=p.count.n;const low=isFinal(g)?[]:lowerSpaces(p,p.ess);if(low.length)ask(g,p,{k:'ess',opts:[p.ess,...low]});}g.ess=1;return;}
  for(const p of g.players){const z=isFinal(g)?{pts:p.ess}:prizeAt(p,p.ess)||{},pay=isFinal(g)?0:payout(p,p.ess),e={k:'ess',...p.count,at:p.ess,pts:(z.pts||0)+pay};if(pay)e.pay=pay;if(z.tail){e.tail=z.tail;p.tailNext+=z.tail;}if(z.ruby){e.ruby=z.ruby;p.rubies+=z.ruby;}if(z.chip&&give(g,p,z.chip))e.chip=z.chip;p.pts+=e.pts;p.rep.push(e);p.count=null;}
  g.ess=2;}
// A saved game, or one from another phone, is checked with this before it is used.
export function soundEssence(g){const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b,some=(L,K,n)=>Array.isArray(L)&&L.length<=n&&L.every(k=>K.includes(k));const E=!!g.cfg.essence;return(!g.cfg.helpers&&g.helpers===undefined||some(g.helpers,HELPER_KEYS,3)&&(!g.cfg.helpers||g.helpers.length===3))&&(!E||some(g.near,POWER_KEYS,3)&&int(g.ess,0,2))
  &&g.players.every(p=>(E?p.power===null&&p.asks.some(q=>q.k==='near')||POWER_KEYS.includes(p.power):p.power===null)&&some(p.used,HELPER_KEYS,3)&&int(p.ess,0,TOP_SPACE)&&Array.isArray(p.away)&&p.away.length<30&&p.away.every(c=>c==='w1')&&[p.tail,p.tailNext,p.head,p.tow,p.hot,p.more,p.edge,p.dare,p.up,p.lock,p.half||0,p.haul||0].every(v=>int(v,0,200))&&int(p.seen,0,Math.min(NUM.library,p.bag.length))
    &&p.asks.every(q=>(q.k!=='near'||some(q.opts,POWER_KEYS,3))&&(q.k!=='ess'||Array.isArray(q.opts)&&[2,3].includes(q.opts.length)&&q.opts.every(v=>int(v,0,TOP_SPACE)))));}
// Twins: may this player buy two of one color, and how much less is the second?
export const twinsOk=(g,p)=>hasPower(p,'twins')&&g.phase==='shop'&&p.ess>=NUM.twinsFrom;
const twinsOff=p=>p.ess>=NUM.twinsMore?NUM.twinsOff:0;
// The auctioneer takes half off the dearest chip.
const halfOff=(g,p,cart)=>p.half&&cart.length?Math.floor(Math.max(...cart.map(c=>price(g,c)))/2):0;
export const cartCost=(g,p,cart,shop=true)=>sum(cart.map(c=>price(g,c)))-(shop?halfOff(g,p,cart):0)-(shop&&twinsOk(g,p)&&new Set(cart.map(c=>c[0])).size<cart.length?twinsOff(p):0);
export const secondOff=(g,p)=>twinsOk(g,p)?twinsOff(p):0;
// Will this basket leave enough coins for the thrifty neighbor?
export const thriftPays=(g,p,cart=p.cart)=>hasPower(p,'thrift')&&p.ess>=NUM.thriftFrom&&p.mode!=='points'&&!isFinal(g)&&!!cart&&p.coins-cartCost(g,p,cart)>=NUM.thriftCoins;
export const thriftPts=p=>p.ess>=NUM.thriftMore?NUM.thriftPts:0;
const drawing=(g,p)=>g.phase==='draw'&&p.st==='draw'&&!p.ready,ending=(g,p)=>g.phase==='gems'&&!p.rdone||g.phase==='shop';
// Can the player spend essence on the neighbor's power right now?
export const nearNow=(g,p)=>{const c=costOf(p.power);if(!c||p.ess<c||p.asks.length||!drawing(g,p))return false;
  return p.power==='peek'?p.bag.length>0&&!p.seen:p.power==='edge'?p.bag.length>0&&!p.dare&&whiteSum(p)>=NUM.edgeAt:p.power==='climber'?p.pos<MAX_POS:p.bag.includes('w1');};
function askNeighbor(g,p){if(!nearNow(g,p))return no('Not now');p.ess-=costOf(p.power);
  if(p.power==='peek'){p.seen=1;p.lock=1;}if(p.power==='edge')p.dare=1;
  if(p.power==='climber'){const a=p.pos;p.pos=Math.min(MAX_POS,p.pos+NUM.climberSpaces);p.up+=p.pos-a;}
  if(p.power==='scrap'){p.bag.splice(p.bag.indexOf('w1'),1);p.away.push('w1');p.seen=0;}
  g.n++;return{ok:true};}
// Chips the trading post takes: anything with a price.
export const tradeable=(g,p)=>[...new Set([...p.bag,...p.pot.filter(x=>!x.nx).map(x=>x.c)])].filter(c=>c[0]!=='w'&&rule(g,c[0]).price[val(c)]!==undefined).sort();
// Is this helper in the game, unused, and any use at this very moment?
export function helpNow(g,p,k){if(!g.helpers?.includes(k)||p.used.includes(k)||p.asks.length)return false;const w=HELPERS[k].when;
  if(w==='first'||w==='draw'){if(!drawing(g,p)||w==='first'&&p.begun)return false;return k==='lift'?p.pos<MAX_POS:k==='fire'||k==='guide'?true:p.bag.length>0&&!p.seen;}
  if(w==='shop')return g.phase==='shop'&&!p.cart&&(k==='trade'?tradeable(g,p).length>0:k==='junk'?p.bag.includes('w1')||p.pot.some(x=>x.c==='w1'&&!x.nx):true);
  return ending(g,p)&&(k==='tow'?p.boom&&!isFinal(g):k==='photo'?!!lastPlaced(p):true);}
// Anything left to do on the page where rubies are spent? Helpers can be used at the stall, so they only ask for that page when there was no stall.
export const canSpend=(g,p)=>gemMoves(g,p).length>0||!!g.helpers&&(isFinal(g)||p.mode==='points')&&g.helpers.some(k=>helpNow(g,p,k));
function takeAway(g,p,c){let i=p.bag.indexOf(c);if(i>=0){p.bag.splice(i,1);p.seen=0;}else{i=p.pot.findIndex(x=>x.c===c&&!x.nx);p.pot.splice(i,1);}g.supply[c]++;}
function hire(g,p,a){const k=a.k;if(typeof k!=='string'||!Object.hasOwn(HELPERS,k)||!helpNow(g,p,k))return no('Not now');
  if(k==='mail'&&!p.bag.includes(a.c)||k==='trade'&&!tradeable(g,p).includes(a.c))return no('Pick a chip');
  p.used.push(k);const note=o=>p.rep.push({k:'help',h:k,...(HELPERS[k].when==='end'&&{late:1}),...o});
  if(k==='lift'){p.head+=NUM.lift;p.pos=Math.min(MAX_POS,p.pos+NUM.lift);note();}
  if(k==='fire'){p.hot=NUM.fire;note();}
  if(k==='guide'){p.more=NUM.guide;note();}
  if(k==='library'){p.lock=0;p.seen=Math.min(NUM.library,p.bag.length);note();}
  if(k==='mail'){p.bag.splice(p.bag.indexOf(a.c),1);p.begun=true;p.lastDrawn=a.c;p.drawN=(p.drawN||0)+1;note({chip:a.c});handle(g,p,a.c,0);}
  if(k==='tow'){p.tow=NUM.tow;note();}
  if(k==='band'){note();for(let i=0;i<NUM.band;i++)rollDie(g,p,'h');}
  if(k==='auction'){p.half=1;note();}
  if(k==='junk'){p.seen=0;const i=p.bag.indexOf('w1');if(i>=0)p.bag.splice(i,1);else p.pot.splice(p.pot.findIndex(x=>x.c==='w1'&&!x.nx),1);p.away.push('w1');p.haul=NUM.haul+1;note({chip:'w1'});}
  if(k==='photo'){const v=val(lastPlaced(p))+NUM.photo;p.pts+=v;note({pts:v});}
  if(k==='trade'){p.coins+=price(g,a.c);takeAway(g,p,a.c);note({chip:a.c});}
  g.n++;flow(g);return{ok:true};}
function give(g,p,c){if(!g.supply[c])return false;g.supply[c]--;
  if(c==='k1'&&book(g,'k')===5){const q=g.players[(p.id+1)%table(g)];q.bag.push(c);q.rep.push({k:'gift',chip:c,from:p.id});moveStart(g,p,1);}else p.bag.push(c);
  return true;}
// Like give(), but tells the player when the supply has run out.
function gain(g,p,c){return give(g,p,c)||(p.rep.push({k:'none',chip:c,...late(g)}),false);}
// Marks a prize that came after the round was scored, so the step screens can show it after the scores.
const late=g=>g.phase==='shop'||g.phase==='gems'?{late:1}:{};
export const unlocked=(g,c)=>g.round>=(UNLOCK[c]||1);
function ask(g,p,a){a.id=++g.askN;p.asks.push(a);}
export function tailsBetween(a,b){let n=0;for(let t=a;t<b;t++)if(TAILS.has(t%50))n++;return n;}
function startRound(g){
  g.round++;g.phase='event';g.step=0;g.event=null;delete g.foot;delete g.skunk;delete g.pass;delete g.gold;
  if(g.round>1)g.first=(g.first+1)%table(g);
  for(const p of g.players){Object.assign(p,{pot:[],hold:[],bowl:[],st:'draw',boom:false,saved:false,shield:0,dbl:false,fresh:false,ready:null,rep:[],asks:[],head:0,rats:0,coins:0,mode:null,cart:null,rdone:false,placed:0,got:0,short:null,stash:null,bet:null,sip:0});if(g.cfg.events)Object.assign(p,{slid:0,slides:0,give:null,flip:0,cut:0,rope:null,strike:null,found:0});if(more(g))Object.assign(p,{head:p.tow||0,tow:0,tail:p.tailNext,tailNext:0,begun:false,seen:0,hot:0,more:0,edge:0,dare:0,up:0,lock:0,half:0});}
  if(g.round===1&&g.cfg.essence)for(const p of g.players)ask(g,p,{k:'near',opts:g.near});
  if(g.cfg.essence)g.ess=0;
  if(g.round===6)for(const p of g.players)give(g,p,'w1');
  if(g.cfg.events){g.event=g.deck.pop();if(!g.deck.length)g.deck=Object.keys(EVENTS);eventNow(g);}
  flow(g);
}
const FOOT=[0,7,9,11,13,15,18,21,24,27];
function eventNow(g){
  const e=g.event,P=g.players,min=Math.min(...P.map(p=>p.pts));
  // Bigfoot stands about as far along as pots get in this round.
  if(e==='bigfoot'){const a=P.map(p=>p.start).sort((x,y)=>x-y);g.foot=Math.min(MAX_POS,a[a.length>>1]+FOOT[Math.min(9,g.round)]+rnd(g,table(g),4));}
  if(e==='skunk')g.skunk=rnd(g,table(g),P.length);
  // Ropes: two by two. With an odd number of players, one rope holds three.
  if(e==='rope'){const L=shuffled(g,P.map(p=>p.id)),R=[];while(L.length)R.push(L.splice(0,L.length===3?3:2));for(const r of R)for(const i of r)P[i].rope=r.filter(j=>j!==i);}
  if(e==='potluck'){const L=P.filter(p=>colored(p).length);if(L.length>1)for(const p of L)ask(g,p,{k:'event',ev:e,opts:colored(p)});return;}
  for(const p of P){
    if(e==='underdog'&&p.pts===min){p.rubies++;gain(g,p,'o1');}
    if(e==='raccoon'&&p.bag.length>1)p.stash=p.bag.splice(rnd(g,table(g),p.bag.length),1)[0];
    if(EVENTS[e].ask){
      if(e==='bets'){ask(g,p,{k:'event',ev:e,opts:EVENTS[e].ask.slice(0,P.length+1)});continue;}
      if(e==='clean'&&(p.rubies<2||!p.bag.includes('w1')))continue;
      if(e==='swap'&&!p.bag.includes('o1'))continue;
      ask(g,p,{k:'event',ev:e,opts:EVENTS[e].ask.filter(o=>!(o==='b1'||o==='r1')||g.supply[o]>0)});
    }
  }
}
const colored=p=>[...new Set(p.bag)].filter(c=>c[0]!=='w').sort((a,b)=>'okgbrypt'.indexOf(a[0])-'okgbrypt'.indexOf(b[0])||val(a)-val(b));
// Everyone's gift goes to someone else, never back to the giver.
function dealPotluck(g){const L=shuffled(g,g.players.filter(p=>p.give).map(p=>p.id)).map(i=>g.players[i]),C=L.map(p=>p.give),top=Math.max(...C.map(c=>price(g,c)));
  for(const p of L)p.bag.splice(p.bag.indexOf(p.give),1);
  L.forEach((p,i)=>{const j=(i+1)%L.length;p.bag.push(C[j]);const win=price(g,C[i])===top;if(win)p.rubies+=2;p.rep.push({k:'luck',gave:C[i],chip:C[j],from:L[j].id,...(win&&{ruby:2})});p.give=null;});}
// The gold and the X wait about as far along as pots get in this round, always a few draws from the front.
function hide(g){const a=g.players.map(p=>p.pos).sort((x,y)=>x-y),far=a.at(-1)+(g.event==='goldrush'?5:3);g.foot=Math.min(LAST,Math.max(far,a[a.length>>1]+FOOT[Math.min(9,g.round)]-(g.event==='treasure'?3:1)+rnd(g,table(g),4)));}
const SURPRISE=['g1','b1','r1','b2','r2','g2','y1','y2','p1'];
export const base=p=>Math.min(MAX_POS,p.start+p.rats+p.head);
// How far the last chip will move again on Echo Canyon if this pot stops now, and the space that makes.
export const echo=(g,p)=>has(g,'echo')&&!p.boom&&lastPlaced(p)?Math.min(val(lastPlaced(p)),MAX_POS-p.pos):0;
export const stopAt=(g,p)=>Math.min(LAST,p.pos+1+echo(g,p));
export const score=p=>Math.min(LAST,p.pos+1);
export const limit=(g,p)=>7+(has(g,'calm')?1:0)-(has(g,'rapids')?1:0)-(p.cut||0)+(p.hot||0)+(p.sip||0)+(book(g,'y')===3?((n=>n>=3?2:n>=1?1:0)(p.pot.filter(isK('y')).length)):0);
// Every white drawn, in order. Whites in the bowl still count.
const whites=p=>[...p.pot.map(x=>x.c),...(p.bowl||[])].filter(c=>c[0]==='w').map(val);
export const whiteSum=p=>sum(whites(p));
export const heat=(g,p)=>sum(whites(p));
// The overflow bowl: half its total is added to the points the pot is worth.
export const spilling=(g,p)=>!!g.cfg.overflow&&p.pos>=MAX_POS;
export const bowlPts=p=>Math.floor(sum((p.bowl||[]).map(val))/2);
export const potPts=(p,at=score(p))=>TRACK[at].pts+bowlPts(p);
// What a chip counts as if it is placed now.
export function actsAs(g,p,c){if(c[0]!=='t'||book(g,'t')!==2)return c;const l=p.pot.findLast(x=>x.c[0]!=='w');return l?acts(l):c;}
// The goat eats one white per player.
export const goatWaits=(g,p)=>has(g,'goat')&&!p.stash;
// How far a chip would move now. Yellow 5 also adds a chip nobody has seen yet, and yellow 6 may add 3 for a ruby: neither is included.
export function moveOf(g,p,c){
  if(spilling(g,p)||goatWaits(g,p)&&c[0]==='w')return 0;
  c=actsAs(g,p,c);let m=val(c),k=c[0];
  if(k==='r'&&book(g,'r')===5)m=Math.max(m,...p.pot.filter(isK('r')).map(x=>val(acts(x))));
  if(m===4&&has(g,'sugar'))m=5;
  if(k==='t'){const b=book(g,'t');
    if(b===1)m=Math.min(4,1+p.rats);
    if(b===3)m=new Set([...p.pot.map(x=>x.c[0]).filter(x=>x!=='w'),'t']).size;
    if(b===5)m=Math.max(1,whiteSum(p));}
  if(k==='w'&&has(g,'rapids'))m*=2;
  if(p.dbl)m*=2; // twice its number, then bonuses
  if(k==='r'){const b=book(g,'r');
    if(b===1){const o=p.pot.filter(isK('o')).length;m+=o>=3?2:o>=1?1:0;}
    if(b===3){const l=p.pot.at(-1);if(l&&l.c[0]==='w')m+=val(l.c);}}
  if(k==='w'&&c==='w1'&&book(g,'r')===4&&p.pot.some(isK('r')))m+=1;
  if(k==='y'&&book(g,'y')===4){const n=p.pot.filter(isK('y')).length+1;if(n<=3)m+=n;}
  if(!p.placed&&has(g,'tailwind'))m+=2;
  if(k==='w'&&has(g,'geyser')&&whiteSum(p)+val(c)===7&&limit(g,p)>=7)m+=5;
  return m;
}
// The biggest white that would still be safe to draw now.
const whiteRoom=(g,p)=>goatWaits(g,p)?9:limit(g,p)-heat(g,p);
export const wouldFizzle=(g,p,c)=>!p.boom&&c[0]==='w'&&val(c)>whiteRoom(g,p);
export function fizzleChance(g,p){if(!p.bag.length)return 0;const room=whiteRoom(g,p);let n=0;for(const c of p.bag)if(c[0]==='w'&&val(c)>room)n++;return n/p.bag.length;}
// The bag is shuffled once when drawing opens and the order is saved in the state; the next chip is the last one.
// A chip that goes back mid-round slots in at a random depth, like dropping it into a real bag.
function shuffleBag(g,p){if(p.seen)p.seen=0;p.bag.sort();for(let i=p.bag.length-1;i>0;i--){const j=rnd(g,p.id,i+1);[p.bag[i],p.bag[j]]=[p.bag[j],p.bag[i]];}}
function putBack(g,p,c){if(p.seen)p.seen=0;p.bag.splice(rnd(g,p.id,p.bag.length+1),0,c);}
const takeNext=(g,p)=>{if(p.seen)p.seen--;return p.bag.pop();};
function place(g,p,c,sh){
  if(goatWaits(g,p)&&c[0]==='w'){p.stash=c;p.fresh=false;return;}
  if(c[0]==='w'&&g.skunk===p.id)g.pass=1;
  const prevWhite=p.fresh&&p.pot.at(-1)?.c[0]==='w',boom=wouldFizzle(g,p,c),d=p.dbl,spill=spilling(g,p);
  if(g.cfg.essence){if(p.dare&&!boom&&!p.boom)p.edge++;p.dare=0;p.up=0;}
  if(spill)p.bowl.push(c);
  else{
    const e=actsAs(g,p,c),x={c,at:0,from:p.pos};let m=moveOf(g,p,c);p.dbl=false;
    if(e[0]==='y'&&book(g,'y')===5&&p.bag.length){x.plus=takeNext(g,p);m+=val(x.plus);putBack(g,p,x.plus);}
    x.at=p.pos=Math.min(MAX_POS,p.pos+m);if(d)x.d=d;if(e!==c)x.as=e;if(!p.fresh&&p.pot.length)x.nf=1; // nf: something else came between this chip and the one before it
    p.pot.push(x);
  }
  p.placed++;p.fresh=true;
  if(g.event==='treasure'&&!p.found&&!boom&&!spill&&score(p)===g.foot)p.found=1;
  // Lightning strikes a pot once. The chip it pulls goes straight back in the bag.
  if(boom&&has(g,'lightning')&&!p.strike&&p.bag.length){const c2=takeNext(g,p),ok=c2[0]!=='w';putBack(g,p,c2);p.strike={c:c2,ok};if(ok){if(p.st==='draw'){p.st='out';finishDraw(g,p);}return;}}
  if(boom){p.boom=true;if(sh>0)p.saved=true;if(p.st==='draw'){p.st='out';finishDraw(g,p);}return;}
  if(!spill)power(g,p,prevWhite);
}
// What the chip just placed does. A chip that fills the pot (with the bowl in play) cannot affect later chips.
function power(g,p,prevWhite){
  const c=acts(p.pot.at(-1)),k=c[0],v=val(c),b=k==='o'||k==='w'||k==='k'?0:book(g,k),full=spilling(g,p),before=p.pot.slice(0,-1);
  if(k==='b'){
    if(b===1&&p.bag.length&&!full){const n=Math.min(v,p.bag.length),cs=[];for(let i=0;i<n;i++)cs.push(takeNext(g,p));ask(g,p,{k:'peek',chips:cs});}
    if(b===2&&!full)p.shield=Math.max(p.shield,v);
    if(b===3&&TRACK[p.pos].ruby){p.rubies++;p.got++;}
    if(b===4&&TRACK[p.pos].ruby){p.pts+=v;p.got+=v;}
    if(b===5&&before.filter(isK('o')).length>=v){p.pts+=v;p.got+=v;}
    if(b===6){const n=before.slice(-v).filter(x=>x.c==='w1').length;p.rubies+=n;p.got+=n;}
  }
  if(k==='r'&&b===6&&p.bag.length&&!full)p.hold.push(takeNext(g,p));
  if(k==='y'){if(b===1&&prevWhite)ask(g,p,{k:'putback',chip:p.pot.at(-2).c});if(b===2&&!full)p.dbl=true;if(b===6&&p.rubies&&p.pos<MAX_POS)ask(g,p,{k:'pay'});}
  if(k==='t'&&b===4){const o=[...new Set(before.map(x=>x.c).filter(x=>x[0]!=='w'))];if(o.length)ask(g,p,{k:'back',opts:o});}
}
// A chip out of the bag: reds that wait (red 2) go beside the pot, everything else is placed.
function handle(g,p,c,sh){if(c[0]==='r'&&book(g,'r')===2){p.aside.push(c);p.fresh=false;}else place(g,p,c,sh);}
function useShield(p){const sh=p.shield;if(p.shield)p.shield--;return sh;}
function drawOne(g,p){
  if(!p.bag.length){p.st='out';return finishDraw(g,p);}
  if(g.helpers)p.begun=true;const sh=useShield(p),c=takeNext(g,p);p.lastDrawn=c;p.drawN=(p.drawN||0)+1;handle(g,p,c,sh);
}
function finishDraw(g,p){if(p.aside.length)ask(g,p,{k:'aside',chips:[...p.aside]});}
const useHeld=(g,p,i)=>place(g,p,p.hold.splice(i,1)[0],useShield(p));
// Chips that place themselves: start chips picked last round (green 5), and held chips (red 6) once the player has stopped.
function settle(g,p){
  while(!p.asks.length){
    if(p.next?.length){const c=p.next.shift();if(p.st==='draw')handle(g,p,c,0);else putBack(g,p,c);}
    else if(p.st==='out'&&p.hold?.length){if(new Set(p.hold).size>1)ask(g,p,{k:'hold',chips:[...p.hold]});else useHeld(g,p,0);}
    else return;
  }
}
const busy=g=>g.players.some(p=>p.asks.length);
// The whole pot slides, so every chip keeps its place in line. A pot that has made it to the end stays there.
function slide(p,n){if(p.pos>=MAX_POS)return;const d=Math.min(n,p.pos);p.pos-=d;p.slides+=d;for(const x of p.pot){x.at=Math.max(0,x.at-d);x.from=Math.max(0,x.from-d);}}
// Drives everything that needs no more input.
function flow(g){
  for(let guard=0;guard<200;guard++){
    if(g.phase==='event'){
      if(busy(g))return;if(g.event==='potluck')dealPotluck(g);
      const top=Math.max(...g.players.map(p=>p.pts));
      for(const p of g.players){p.rats=g.round>1?tailsBetween(p.pts,top)+(p.tail||0):0;p.pos=base(p);shuffleBag(g,p);}
      if(g.event==='goldrush'||g.event==='treasure')hide(g);
      g.phase='draw';continue;
    }
    if(g.phase==='draw'){
      for(const p of g.players)settle(g,p);
      const act=g.players.filter(p=>p.st==='draw');
      if(g.pass){delete g.pass;g.skunk=(g.skunk+1)%g.players.length;}
      if(has(g,'avalanche')&&!busy(g))for(const q of g.players)if(q.boom&&!q.slid){q.slid=1;for(const p of act)slide(p,2);}
      if(has(g,'goldrush')&&!g.gold&&!busy(g)){const L=g.players.filter(p=>!p.boom&&score(p)>=g.foot);if(L.length){const top=Math.max(...L.map(score));g.gold=L.filter(p=>score(p)===top).map(p=>p.id);for(const i of g.gold){g.players[i].rubies+=2;g.players[i].rep.push({k:'event',ruby:2});}}}
      if(has(g,'stampede')&&act.length&&!busy(g)&&g.players.some(p=>p.boom)){for(const p of act){p.ready=null;p.st='out';finishDraw(g,p);}continue;}
      if(lockstep(g)&&act.length&&!busy(g)&&act.every(p=>p.ready)){
        g.beat=(g.beat||0)+1;
        for(const p of act){const r=p.ready;p.ready=null;if(r==='stop'){p.st='out';finishDraw(g,p);}else drawOne(g,p);}
        continue;
      }
      if(act.length||busy(g))return;
      g.phase='score';g.step=0;continue;
    }
    if(g.phase==='score'){if(busy(g))return;if(!scoreStep(g))continue;return;}
    if(g.phase==='shop'){if(g.players.some(p=>!p.cart))return;if(!resolveShop(g))return;g.phase='gems';for(const p of g.players)p.rdone=!canSpend(g,p);continue;}
    if(g.phase==='gems'){if(busy(g)||g.players.some(p=>!p.rdone))return;endRound(g);if(g.phase==='over')return;return;}
    return;
  }
}
function moveStart(g,p,n){for(let i=0;i<n;i++){if(g.cfg.tubes&&p.tube<12)ask(g,p,{k:'start'});else bump(g,p,'pot');}}
// Once the last tube is reached, start moves still waiting for an answer can only go to the pot.
function tubesFull(g,p){if(p.tube<12)return;p.asks=p.asks.filter(q=>q.k!=='start'||bump(g,p,'pot'));}
function bump(g,p,w){
  if(w==='pot'||p.tube>=12){p.start=Math.min(MAX_POS,p.start+1);return;}
  p.tube++;const t=TUBES[p.tube];if(t.ruby)p.rubies++;if(t.pts)p.pts+=t.pts;if(t.chip)gain(g,p,t.chip);p.rep.push({k:'tube',n:p.tube,...late(g)});
}
const PRIZE=[0,{pts:1},{pts:1,ruby:1},{pts:2,start:1}]; // purple 1: for 1, 2, and 3 or more
function purplePrize(g,p,n){const v=PRIZE[n];p.pts+=v.pts;p.rubies+=v.ruby||0;p.rep.push({k:'purple',...v});if(v.start)moveStart(g,p,1);}
// In the last round a start move is only worth something as a tube. Without one, the smaller prize can never come out ahead.
const prizeChoice=(g,p)=>!isFinal(g)||g.cfg.tubes&&p.tube<12;
// by: the color that paid for it. Without one, it is the bonus die for going furthest.
function rollDie(g,p,by){const f=DIE[rnd(g,table(g),6)];p.rep.push({k:'die',f,...(by&&{by})});
  if(f==='pt1')p.pts++;if(f==='pt2')p.pts+=2;if(f==='ruby')p.rubies++;if(f==='orange')gain(g,p,'o1');if(f==='start')moveStart(g,p,1);}
function scoreStep(g){
  if(g.cfg.essence&&g.ess<2){essenceStep(g);return false;}
  const P=g.players,n=P.length,order=P.map((_,i)=>P[(g.first+i)%n]),s=g.step++;
  if(s===0){ // bonus die
    // Echo Canyon: the last chip of a safe pot moves once more, before anyone compares pots.
    for(const p of P){const m=echo(g,p);if(!m)continue;p.pos+=m;if(p.pot.length)p.pot.at(-1).at=p.pos;p.rep.push({k:'event',go:m});}
    const safe=P.filter(p=>!p.boom);
    const ps=[...new Set(safe.map(score))].sort((a,b)=>b-a),cut=has(g,'dazzle')?rankCut(safe):ps[0]??Infinity;
    for(const p of order)if(!p.boom&&score(p)>=cut)rollDie(g,p);
  }
  if(s===1&&book(g,'k')===5)for(const p of order){ // black: paid by the left neighbour's pot, and by your own last two
    const r=P[(p.id+1)%n].pot.filter(isK('k')).length+p.pot.slice(-2).filter(isK('k')).length;if(r){p.rubies+=r;p.rep.push({k:'black',start:0,ruby:r});}}
  else if(s===1&&book(g,'k')===6){ // black: the two furthest spaces with a black chip
    const at=p=>p.pot.filter(isK('k')).map(x=>x.at),[a,b]=[...new Set(P.flatMap(at))].sort((x,y)=>y-x);
    for(const p of order){const l=at(p),st=l.includes(a)?1:0,ru=l.includes(b)?1:0;if(!st&&!ru)continue;p.rubies+=ru;p.rep.push({k:'black',start:st,ruby:ru});moveStart(g,p,st);}}
  else if(s===1)for(const p of order){ // black
    const c=x=>x.pot.filter(isK('k')).length,m=c(p);if(!m)continue;
    if(n===2){const o=c(P[1-p.id]);if(m>=o){p.rep.push({k:'black',start:1,ruby:m>o?1:0});if(m>o)p.rubies++;moveStart(g,p,1);}}
    else{const w=(m>c(P[(p.id+1)%n])?1:0)+(m>c(P[(p.id+n-1)%n])?1:0);if(w){p.rep.push({k:'black',start:1,ruby:w>1?1:0});if(w>1)p.rubies++;moveStart(g,p,1);}}
  }
  if(s===2)for(const p of order){ // green
    const b=book(g,'g'),l2=p.pot.slice(-2).filter(isK('g'));
    if(b===1&&l2.length){p.rubies+=l2.length;p.rep.push({k:'green',ruby:l2.length});}
    if(b===2)for(const x of l2){const o=(val(acts(x))===1?['o1']:val(acts(x))===2?['b1','r1']:['y1','p1']).filter(c=>g.supply[c]>0&&unlocked(g,c[0]));
      if(o.length===1){give(g,p,o[0]);p.rep.push({k:'gain',chip:o[0],by:'g'});}else if(o.length)ask(g,p,{k:'pick',opts:o});}
    if(b===3&&whiteSum(p)===7){const m=sum(p.pot.filter(isK('g')).map(x=>val(acts(x))));if(m){p.pos=Math.min(MAX_POS,p.pos+m);p.pot.at(-1).at=p.pos;p.rep.push({k:'leap',m});}}
    if(b===4&&l2.length&&p.rubies&&(!isFinal(g)||g.cfg.tubes))ask(g,p,{k:'boost',max:Math.min(l2.length,p.rubies)});
    if(b===5&&!isFinal(g)){for(const x of l2)ask(g,p,{k:'next',max:val(acts(x)),opts:[]});nextOpts(p);}
    if(b===6)for(const x of l2)rollDie(g,p,'g');
  }
  if(s===3)for(const p of order){ // purple
    const b=book(g,'p'),q=p.pot.filter(isK('p')),m=q.length;if(!m)continue;
    if(b===1){if(m>=3&&prizeChoice(g,p))ask(g,p,{k:'prize'});else purplePrize(g,p,Math.min(3,m));}
    if(b===2){const own=q.filter(x=>!x.as).length;if(own)ask(g,p,{k:'trade',max:Math.min(3,own)});}
    if(b===3){const v=sum(q.map(x=>Math.min(3,Math.floor(TRACK[x.at].coins/10))));if(v){p.pts+=v;p.rep.push({k:'purple',pts:v});}}
    if(b===4){const o=upgrades(g,p,m);if(o.length&&!isFinal(g))ask(g,p,{k:'upgrade',opts:o});}
    if(b===5){const v=sum(q.map(x=>TRACK[x.at].pts));if(isFinal(g)){const w=Math.floor(v/5);if(w){p.pts+=w;p.rep.push({k:'purple',pts:w});}}
      else if(shopList(g).some(x=>x.open&&x.left&&x.price<=v))ask(g,p,{k:'spend',coins:v});}
    if(b===6){const v=sum(p.pot.map((x,i)=>isK('p')(x)&&p.pot[i+1]?val(acts(p.pot[i+1])):0));if(v){p.pts+=v;p.rep.push({k:'purple',pts:v});}}
  }
  if(s===4)for(const p of order){ // ruby space, events, then the fizzle choice
    if(TRACK[score(p)].ruby){p.rubies++;p.rep.push({k:'space',ruby:1});}
    const e=(o)=>{p.pts+=o.pts||0;p.rubies+=o.ruby||0;p.rep.push({k:'event',...o});};
    if(has(g,'bets')&&p.bet!==null){const hit=p.bet===g.players.filter(q=>q.boom).length;if(hit)p.pts+=2;p.rep.push({k:'event',pts:hit?2:0,bet:p.bet});}
    if(has(g,'fireworks')&&p.boom)rollDie(g,p,'e');
    if(has(g,'bigfoot')&&!p.boom){const far=q=>Math.abs(score(q)-g.foot),d=far(p);if(d===Math.min(...P.filter(q=>!q.boom).map(far)))e({pts:2,...(d===0&&{ruby:1})});}
    if(g.skunk===p.id)e({pts:-Math.min(2,p.pts),skunk:1});
    // Nobody can lose points they do not have. If two pots tie for furthest, they share the bets. If every pot fizzled, nobody pays.
    if(has(g,'poker')&&p.bet){const safe=P.filter(q=>!q.boom),far=Math.max(...safe.map(score)),W=safe.filter(q=>score(q)===far),pay=!W.length?0:W.includes(p)?Math.floor(sum(P.filter(q=>!W.includes(q)).map(q=>q.bet||0))/W.length):-Math.min(p.bet,p.pts);e({pts:pay,wager:p.bet});}
    if(p.rope&&!p.boom&&p.rope.every(i=>!g.players[i].boom))e({pts:3});
    if(p.found){const L=SURPRISE.filter(c=>g.supply[c]>0&&unlocked(g,c[0]));if(L.length){const c=L[rnd(g,table(g),L.length)];give(g,p,c);p.rep.push({k:'gain',chip:c,by:'e'});}}
    if(has(g,'double')&&!p.boom&&potPts(p))ask(g,p,{k:'flip',pts:potPts(p)*(isFinal(g)&&g.cfg.twists.finale?2:1)});
    if(has(g,'tidy')&&!p.boom&&whiteSum(p)<=4)e({ruby:1});
    if(has(g,'rainbow')&&new Set(p.pot.map(x=>x.c[0])).size>=4)e({pts:3});
    if(has(g,'longpour')&&p.pot.length>=8)e({pts:1,ruby:1});
    if(has(g,'daredevil')&&!p.boom&&[6,7].includes(whiteSum(p)))e({pts:2});
    if(p.edge){const v=p.edge*NUM.edgePts;p.pts+=v;p.rep.push({k:'near',pow:'edge',pts:v});}
    const T=TRACK[score(p)];
    if(!p.boom||p.saved)p.mode='both';
    else if(isFinal(g)){const w=potPts(p)*(g.cfg.twists.finale?2:1);p.mode=w>=Math.floor(T.coins/5)?'points':'shop';}
    else ask(g,p,{k:'fizzle',pts:potPts(p),coins:T.coins});
  }
  if(s===5){
    for(const p of order){const T=TRACK[score(p)];let v=potPts(p)*(isFinal(g)&&g.cfg.twists.finale?2:1);
      if(p.mode==='shop')v=0;if(p.flip)v=p.flip>0?v*2:0;
      p.pts+=v;p.gotPts=v;p.rep.push({k:'score',pts:v,...(p.flip&&{flip:p.flip}),...(p.boom&&{took:p.mode}),...(p.bowl?.length&&{bowl:bowlPts(p)})});p.coins=p.mode==='points'?0:T.coins;}
    if(isFinal(g)){for(const p of order){const v=Math.floor(p.coins/5);if(v){p.pts+=v;p.rep.push({k:'coins',pts:v});}p.cart=[];p.rdone=!(g.cfg.tubes&&gemMoves(g,p).length);}g.phase='gems';if(g.helpers)for(const p of P){p.rdone=false;p.rdone=!canSpend(g,p);}return false;}
    for(const p of order)p.cart=p.mode==='points'?[]:null;
    g.phase='shop';
  }
  return false;
}
function rankCut(safe){const a=safe.map(score).sort((x,y)=>y-x);return a[Math.min(1,a.length-1)];}
export function upgrades(g,p,m){const r=[],add=(f,t)=>{for(const k of ['g','b','r','y'])if(p.pot.some(x=>x.c===k+f)&&g.supply[k+t]>0)r.push([k+f,k+t]);};
  add(1,2);if(m>=2)add(2,4);if(m>=3)add(1,4);return r;}
// Which chips a green 5 may still pick: not picked already, and no bigger than the green.
function nextOpts(p){p.asks=p.asks.filter(q=>q.k!=='next'||(q.opts=[...new Set(p.pot.filter(x=>!x.nx&&val(x.c)<=q.max).map(x=>x.c))]).length);}
export const price=(g,c)=>Math.max(0,rule(g,c[0]).price[val(c)]-(has(g,'sale')?1:0));
export const maxBuy=g=>has(g,'queue')?3:2;
export function shopList(g){return buyable(g).flatMap(k=>Object.keys(rule(g,k).price).map(v=>k+v)).map(c=>({c,price:price(g,c),left:g.supply[c],open:unlocked(g,c[0])}));}
export function cartError(g,p,cart,coins=p.coins,most){
  const shop=most===undefined,pair=shop&&twinsOk(g,p)?1:0;most??=maxBuy(g); // twins: one color may come twice
  if(!Array.isArray(cart)||cart.length>most)return 'Too many chips';if(cart.some(c=>typeof c!=='string'))return 'Not for sale';
  if(new Set(cart.map(c=>c[0])).size<cart.length-pair)return 'Pick different colors';
  for(const c of cart){if(!buyable(g).includes(c?.[0])||rule(g,c[0]).price[val(c)]===undefined)return 'Not for sale';if(!unlocked(g,c[0]))return 'Not on sale yet';if(g.supply[c]<cart.filter(x=>x===c).length)return 'Sold out';}
  if(cartCost(g,p,cart,shop)>coins)return 'Not enough coins';return null;
}
// Baskets are resolved in seat order from the first player, so a scarce chip goes to whoever is earlier.
function resolveShop(g){
  const n=table(g);let ok=true;
  for(let i=0;i<n;i++){const p=g.players[(g.first+i)%n];if(p.cartDone)continue;
    const miss=p.cart.find(c=>g.supply[c]<p.cart.filter(x=>x===c).length);if(miss){p.cart=null;p.short=miss;ok=false;continue;}
    if(thriftPays(g,p)){p.rubies+=NUM.thriftRuby;p.pts+=thriftPts(p);p.rep.push({k:'near',pow:'thrift',ruby:NUM.thriftRuby,pts:thriftPts(p),late:1});}
    for(const c of p.cart)give(g,p,c);p.bought=[...p.cart];p.cartDone=true;}
  if(ok)for(const p of g.players)p.cartDone=false;return ok;
}
export function gemMoves(g,p,s={r:p.rubies,flask:p.flask,tube:p.tube,start:p.start}){if(s.r<2)return[];const f=isFinal(g),o=[];if(!f&&s.start<MAX_POS)o.push('pot');if(!f&&!s.flask)o.push('flask');if(g.cfg.tubes&&s.tube<12)o.push('tube');return o;}
function endRound(g){
  g.hist.push(g.players.map(p=>p.pts));
  for(const p of g.players){p.next=isFinal(g)?[]:p.pot.filter(x=>x.nx).sort((a,b)=>a.nx-b.nx).map(x=>x.c);for(const x of p.pot)if(isFinal(g)||!x.nx)p.bag.push(x.c);p.lastBowl=p.bowl||[];p.bag.push(...p.lastBowl);p.bowl=[];if(p.stash){p.bag.push(p.stash);p.stash=null;}if(p.haul)p.haul--;if(p.away?.length)p.bag.push(...p.away.splice(p.haul?1:0));p.bag.sort();p.lastPot=p.pot;p.lastRep=p.rep;p.lastBoom=p.boom;p.lastScore=score(p);
    if(p.tally){const t=p.tally;if(p.boom)t.fizz++;else if(whiteSum(p)===7)t.safe7++;t.best=Math.max(t.best,score(p));(t.log??=[]).push([score(p),p.boom?1:0]);t.die+=p.rep.filter(x=>x.k==='die').length;t.draws+=p.pot.length;t.white+=p.pot.filter(x=>x.c[0]==='w').length;t.rubies+=p.rep.reduce((n,x)=>n+(x.ruby||0),0);}p.pot=[];}
  if(isFinal(g)){
    for(const p of g.players){const v=Math.floor(p.rubies/2);p.pts+=v;p.rubies-=2*v;p.gemPts=v;if(g.cfg.helpers){p.tokPts=TOKEN*g.helpers.filter(k=>!p.used.includes(k)).length;p.pts+=p.tokPts;}}
    g.hist[g.hist.length-1]=g.players.map(p=>p.pts);g.phase='over';
    const key=p=>p.pts*100+score(p),best=Math.max(...g.players.map(key));g.winners=g.players.filter(p=>key(p)===best).map(p=>p.id);return;
  }
  startRound(g);
}
const no=err=>({ok:false,err});
const count=(p,k,n=1)=>{if(p.tally)p.tally[k]+=n;};
export function act(g,i,a){const r=act1(g,i,a);if(r.ok){g.players[i].n++;if(a.t==='flask'||a.t==='shake')count(g.players[i],a.t==='flask'?'flask':'shakes');}return r;}
// The bonus die is settled with the scores. This only marks that its owner has tapped it, so every phone shows the roll together.
export const dieRound=g=>['shop','gems','over'].includes(g.phase)?g.round:g.round-1;
function rollShown(g,p){const r=dieRound(g),rep=r===g.round&&g.phase!=='over'?p.rep:p.lastRep||[];if(p.rolled===r||!rep.some(x=>x.k==='die'&&!x.by))return no('Nothing to roll');p.rolled=r;g.n++;return{ok:true};}
function act1(g,i,a){
  const p=g.players[i];if(!p)return no('No such player');if(!a||typeof a!=='object')return no('Unknown');
  if(a.t==='answer'){const r=answer(g,p,a);if(!r.ok)return r;g.n++;flow(g);return r;}
  if(a.t==='roll')return rollShown(g,p);
  if(p.asks.length)return no('Answer first');
  if(g.helpers&&a.t==='help')return hire(g,p,a);
  if(g.cfg.essence&&a.t==='near')return askNeighbor(g,p);
  if(g.phase==='draw'){
    if(p.st!=='draw')return no('You have finished');
    if(a.t==='flask'){if(!canFlask(g,p))return no('Flask not usable now');if(p.bowl?.length){putBack(g,p,p.bowl.pop());p.fresh=false;}else{const x=p.pot.pop();putBack(g,p,x.c);p.pos=x.from+(p.up||0);p.dbl=!!x.d;p.fresh=p.pot.length>0&&!x.nf;}p.flask=false; // as if that white was never drawn: the chip before it is the last one again
      p.placed--;g.n++;return{ok:true};}
    if(a.t==='use'){if(p.ready)return no('Waiting for the others');if(!Number.isInteger(a.i)||!p.hold?.[a.i])return no('No such chip');useHeld(g,p,a.i);g.n++;flow(g);return{ok:true};}
    if(a.t==='rebag'){if(p.ready)return no('Waiting for the others');if(book(g,'r')!==2||!Number.isInteger(a.i)||!p.aside[a.i])return no('No such chip');putBack(g,p,p.aside.splice(a.i,1)[0]);g.n++;return{ok:true};}
    if(a.t==='shake'){if(p.ready)return no('Waiting for the others');if(p.bag.length<2)return no('Nothing to shake');if(p.seen&&p.lock)return no('Draw the chip you saw first');shuffleBag(g,p);g.n++;return{ok:true};}
    if(a.t==='draw'||a.t==='stop'){
      if(a.t==='draw'&&!p.bag.length)return no('Your bag is empty');
      if(lockstep(g)){if(p.ready)return no('Waiting for the others');p.ready=a.t;}
      else if(a.t==='stop'){p.st='out';finishDraw(g,p);}else drawOne(g,p);
      g.n++;flow(g);return{ok:true};}
    return no('Not now');
  }
  if(g.phase==='shop'&&a.t==='buy'){if(p.cart)return no('Already done');const e=cartError(g,p,a.cart);if(e)return no(e);p.cart=[...a.cart];p.short=null;g.n++;flow(g);return{ok:true};}
  if(g.phase==='shop'&&a.t==='unbuy'){if(!p.cart||p.cartDone||p.mode==='points')return no('Too late');p.cart=null;g.n++;return{ok:true};}
  if(g.phase==='gems'&&a.t==='gems'){
    if(p.rdone)return no('Already done');
    const s={r:p.rubies,flask:p.flask,tube:p.tube,start:p.start};if(!Array.isArray(a.plan))return no('Bad plan');
    for(const m of a.plan){if(!gemMoves(g,p,s).includes(m))return no('Not allowed');s.r-=2;if(m==='flask')s.flask=true;if(m==='pot')s.start++;if(m==='tube'){s.tube++;if(TUBES[s.tube].ruby)s.r++;}}
    for(const m of a.plan){p.rubies-=2;if(m==='flask')p.flask=true;else bump(g,p,m);}
    tubesFull(g,p);p.rdone=true;g.n++;flow(g);return{ok:true};
  }
  return no('Not now');
}
export const canFlask=(g,p)=>g.phase==='draw'&&p.st==='draw'&&p.flask&&p.fresh&&!p.ready&&!p.asks.length&&lastPlaced(p)?.[0]==='w';
export const lastPlaced=p=>p.bowl?.length?p.bowl.at(-1):p.pot.at(-1)?.c;
function answer(g,p,a){
  const q=p.asks[0];if(!q||q.id!==a.id)return no('Question has gone');const v=a.v,done=()=>{p.asks.shift();return{ok:true};};
  switch(q.k){
    case'event':if(!q.opts.includes(v))return no('Pick one');
      if(q.ev==='bets'||q.ev==='poker'){p.bet=+v;return done();}
      if(q.ev==='potluck'){p.give=v;return done();}
      if(v==='short'){p.head+=6;p.cut=2;}
      if(v==='sip')p.sip=rnd(g,table(g),2)?2:-1;
      if(v==='oranges'){gain(g,p,'o1');gain(g,p,'o1');}if(v==='ruby')p.rubies++;if(v==='spaces')p.head+=3;
      if(v==='clean'){p.rubies-=2;p.bag.splice(p.bag.indexOf('w1'),1);g.supply.w1++;}
      if(v==='b1'||v==='r1'){if(!give(g,p,v)){q.opts=q.opts.filter(o=>o!==v);return no('Sold out');}p.bag.splice(p.bag.indexOf('o1'),1);g.supply.o1++;}
      return done();
    case'flip':if(typeof v!=='boolean')return no('Pick one');if(v)p.flip=rnd(g,table(g),2)?1:-1;return done();
    case'near':if(!q.opts.includes(v))return no('Pick one');p.power=v;if(POWERS[v].chip)give(g,p,POWERS[v].chip);return done();
    case'ess':if(!q.opts.includes(v))return no('Pick one');p.ess=v;return done();
    case'peek':{if(v!==null&&!(Number.isInteger(v)&&v>=0&&v<q.chips.length))return no('Pick one');p.asks.shift();
      q.chips.forEach((c,i)=>{if(i!==v)putBack(g,p,c);});
      if(v===null){p.fresh=false;return{ok:true};}
      handle(g,p,q.chips[v],useShield(p));return{ok:true};}
    case'putback':if(v){const x=p.pot.splice(-2,1)[0];putBack(g,p,x.c);}return done();
    case'aside':{if(!Array.isArray(v)||v.length!==q.chips.length||v.some(x=>!['pot','keep','bag'].includes(x)))return no('Choose for each');
      const keep=[];q.chips.forEach((c,i)=>{if(v[i]==='pot'&&spilling(g,p)){p.placed++;p.bowl.push(c);}else if(v[i]==='pot'){const from=p.pos,m=moveOf(g,p,c);p.dbl=false;p.placed++;p.pos=Math.min(MAX_POS,p.pos+m);p.pot.push({c,at:p.pos,from});}else if(v[i]==='bag')p.bag.push(c);else keep.push(c);});p.aside=keep;return done();}
    case'start':if(v!=='pot'&&v!=='tube')return no('Pick one');{p.asks.shift();const r=p.rubies;bump(g,p,v);tubesFull(g,p);if(g.phase==='gems'&&p.rubies>r)p.rdone=!canSpend(g,p);return{ok:true};}
    case'pick':if(!q.opts.includes(v))return no('Pick one');if(!give(g,p,v)){const o=q.opts.filter(c=>g.supply[c]);if(gain(g,p,o[0]||v))p.rep.push({k:'gain',chip:o[0],by:'g'});}else p.rep.push({k:'gain',chip:v,by:'g'});return done();
    case'boost':{if(!Number.isInteger(v)||v<0||v>q.max)return no('Bad number');p.asks.shift();p.rubies-=v;if(v)p.rep.push({k:'boost',n:v});moveStart(g,p,v);return{ok:true};}
    case'prize':if(v!=='start'&&v!=='ruby')return no('Pick one');p.asks.shift();purplePrize(g,p,v==='start'?3:2);return{ok:true};
    case'trade':{if(!Number.isInteger(v)||v<0||v>q.max)return no('Bad number');p.asks.shift();if(!v)return{ok:true};
      for(let i=0;i<v;i++){let j=p.pot.findIndex(x=>x.c==='p1'&&!x.nx);if(j<0)j=p.pot.findIndex(x=>x.c==='p1');p.pot.splice(j,1);g.supply.p1++;}
      const R=[0,{c:['k1'],pts:1,ruby:1,s:0},{c:['g1','b2'],pts:3,ruby:0,s:1},{c:['y4'],pts:6,ruby:1,s:2}][v];
      R.c.forEach(c=>gain(g,p,c));p.pts+=R.pts;p.rubies+=R.ruby;p.rep.push({k:'purple',pts:R.pts,ruby:R.ruby,start:R.s});moveStart(g,p,R.s);return{ok:true};}
    case'upgrade':{if(v===null)return done();const o=q.opts[v];if(!o)return no('Pick one');if(!g.supply[o[1]])return no('Sold out');
      p.pot.find(x=>x.c===o[0]).c=o[1];g.supply[o[0]]++;g.supply[o[1]]--;p.rep.push({k:'gain',chip:o[1],by:'p'});return done();}
    case'next':if(v!==null&&!q.opts.includes(v))return no('Pick one');p.asks.shift();if(v!==null){p.pot.find(x=>x.c===v&&!x.nx).nx=1+p.pot.filter(x=>x.nx).length;nextOpts(p);}return{ok:true};
    case'pay':if(typeof v!=='boolean')return no('Pick one');if(v){p.rubies--;p.pos=p.pot.at(-1).at=Math.min(MAX_POS,p.pos+3);}return done();
    case'back':if(v!==null&&!q.opts.includes(v))return no('Pick one');if(v!==null)putBack(g,p,p.pot.splice(p.pot.findIndex(x=>x.c===v),1)[0].c);return done();
    case'hold':if(!Number.isInteger(v)||!q.chips[v])return no('Pick one');p.asks.shift();useHeld(g,p,v);return{ok:true};
    case'spend':{const e=cartError(g,p,v,q.coins,2);if(e)return no(e);p.asks.shift();for(const c of v){give(g,p,c);p.rep.push({k:'gain',chip:c,by:'p'});}return{ok:true};}
    case'fizzle':if(v!=='points'&&v!=='shop')return no('Pick one');p.mode=v;return done();
  }
  return no('Unknown');
}
export function waitingOn(g){return g.players.filter(p=>p.asks.length||(g.phase==='draw'&&p.st==='draw'&&!p.ready)||(g.phase==='shop'&&!p.cart)||(g.phase==='gems'&&!p.rdone)).map(p=>p.id);}
