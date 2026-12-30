// How the computer players use the Essence expansion. Like bots.js, only with what a person at the table could know.
import {TRACKS,TOKEN,TOP_SPACE,NUM,HELPERS,POWERS,costOf} from './essence.js';
import {TRACK} from './data.js';
import {val,isFinal,fizzleChance,wouldFizzle,heat,helpNow,nearNow,spilling,whiteSum,lastPlaced,tradeable,price,thriftPays,thriftPts,moveOf,besides,colorsIn,locoSpaces} from './engine.js';
const left=g=>g.cfg.rounds-g.round,ruby=g=>isFinal(g)?.5:.55+.07*left(g),startStep=g=>.3*left(g)+.1,pumpkin=g=>.35+.11*left(g),spaceWorth=g=>.3+(isFinal(g)?.1:.5*Math.min(.62,.22+.05*left(g)));
// Which neighbor to take: the share of games in 100 that each one wins, from tools/essence.mjs.
export const RATING={tidy6:23,edge:25,twins:27,peek:26,thrift:25,collect:25,climber:24,scrap:25};
const FUEL={peek:.75,edge:.6,climber:0,scrap:1.1}; // what one use of a power is worth, in points
const useWorth=(g,k)=>k==='climber'?NUM.climberSpaces*spaceWorth(g):k==='scrap'?.8:FUEL[k]||0;
// What reaching space n is worth: its prize, what the neighbor pays at once, and the essence left to spend next round. pot: the pot as it would be.
export function spaceValue(g,pot,n,boom){const k=pot.power;if(isFinal(g))return n;const z=TRACKS[k]?.[n]||{};let v=(z.pts||0)+(z.tail||0)*spaceWorth(g)+(z.ruby||0)*ruby(g)+(z.chip?pumpkin(g)*.6:0);
  if(costOf(k))v+=Math.min(k==='edge'||k==='peek'?3:9,Math.floor(n/costOf(k)))*useWorth(g,k);
  if(k==='tidy6'&&!boom&&whiteSum(pot)<=NUM.tidyWhites)v+=Math.ceil(n/NUM.tidyPer);
  if(k==='collect'&&n>=NUM.collectFrom){const c={};for(const x of pot.pot)if(x.c[0]!=='w')c[x.c[0]]=(c[x.c[0]]||0)+1;v+=NUM.collectPts*Object.values(c).filter(x=>x>=NUM.collectOwn).length;}
  if(k==='thrift'&&n>=NUM.thriftFrom)v+=.8*(ruby(g)+(n>=NUM.thriftMore?NUM.thriftPts:0));
  if(k==='twins')v+=n>=NUM.twinsMore?1.2:n>=NUM.twinsFrom?.6:0;return v;}
// What this pot would earn in the essence step if it ended here with one more chip c. boom: that chip fizzles the pot. Neighbors still drawing fizzle about 1 time in 3.
export function potBonus(g,p,c,boom=false){const q=c?{...p,boom,pot:[...p.pot,{c}]}:p,base=colorsIn(q).length+locoSpaces(g,q)+(whiteSum(q)===7?1:0)+(p.more||0);let ways=[1];
  if(g.phase==='draw')for(const o of besides(g,p)){const f=o.boom?1:o.st==='draw'?.33:0,w=Array(ways.length+1).fill(0);ways.forEach((x,i)=>{w[i]+=x*(1-f);w[i+1]+=x*f;});ways=w;}
  let v=0;ways.forEach((x,i)=>{if(x)v+=x*spaceValue(g,q,Math.min(TOP_SPACE,base+i),boom);});
  return v+NUM.edgePts*((p.edge||0)+(c&&!boom&&p.dare?1:0));}
const owned=p=>[...p.bag,...p.pot.map(x=>x.c),...p.aside,...(p.bowl||[]),...(p.hold||[]),...(p.next||[]),...(p.stash?[p.stash]:[]),...p.away];
// Extra worth, in points, of buying one more chip: a color that may be missing from the pot, and a second one for the collector.
export function chipBonus(g,p,c){const own=owned(p).filter(x=>x[0]===c[0]).length,L=left(g),per=.3*(L-1)+1;let v=[.5,.17,.05][own]*per||0;if(c[0]==='t'&&g.cfg.books.t===6)v+=.5*per; // each locoweed 6 that comes out is one more space
  if(p.power==='collect')v+=NUM.collectPts*(L-1)*([.08,.3,.15,.05][own]||0);return v;}
export const thriftBonus=(g,p,cart)=>thriftPays(g,p,cart)?thriftPts(p)+NUM.thriftRuby*ruby(g):0;
const act=(k,c)=>({t:'help',k,...(c&&{c})}),near={t:'near'};
// Something to do before the usual move, or null. stops: would the bot stop now? value: how much it likes a chip.
export function extraMove(g,p,{stops,value,basket}){
  const can=k=>helpNow(g,p,k),r=p.shield>0?0:fizzleChance(g,p),power=nearNow(g,p)?p.power:null;
  if(g.phase==='draw'){
    if(can('lift')||can('guide')&&isFinal(g))return act(can('lift')?'lift':'guide');
    if(can('mail')){const best=[...new Set(p.bag)].filter(c=>c[0]!=='w').map(c=>[moveOf(g,p,c)+(c[0]==='r'?-1:0),c]).sort((a,b)=>b[0]-a[0])[0];if(best&&(best[0]>=(g.cfg.helpers?5:4)&&p.bag.length>=9||isFinal(g)&&(!g.cfg.helpers||best[0]>=4)))return act('mail',best[1]);}
    if(power==='climber'||power==='scrap')return near; // sooner is better: the spaces and the safer bag both help the rest of the round
    if(!p.bag.length)return null;
    const next=p.seen?p.bag.at(-1):null;
    if(next){if(wouldFizzle(g,p,next)&&!p.shield)return p.bag.length>2&&!p.lock?{t:'shake'}:{t:'stop'};if(power==='edge')return near;return{t:'draw'};}
    if(power==='peek'&&r>0&&(stops||r>=.15))return near;
    if(can('library')&&r>0&&stops&&p.bag.length>=4&&(left(g)<6||r<.4))return act('library');
    if(can('fire')&&stops&&r>=.2&&!spilling(g,p)&&p.bag.some(c=>c[0]==='w'&&val(c)+heat(g,p)===7+NUM.fire))return act('fire');
    if(power==='edge'&&(!stops||r<=.3))return near;
    return null;}
  const keep=g.cfg.helpers?TOKEN:0;
  if(g.phase==='shop'||g.phase==='gems'){
    if(can('tow'))return act('tow');if(can('band')&&(NUM.band>1||!keep))return act('band');
    if(can('photo')){const v=val(lastPlaced(p))+NUM.photo;if(v>(isFinal(g)?keep:left(g)<2?2.5:left(g)<4?3.5:4.5))return act('photo');}}
  if(g.phase==='shop'&&can('trade')){const now=basket(p.coins);let best=null,gain=.4+.06*left(g)+(keep?1.2:0);
    for(const c of tradeable(g,p)){const d=basket(p.coins+price(g,c))-now-value(c);if(d>gain){gain=d;best=c;}}if(best)return act('trade',best);}
  if(g.phase==='shop'&&can('auction')){const d=basket(p.coins,{...p,half:1})-basket(p.coins);if(d>.8+.12*left(g)+(keep?.5:0))return act('auction');}
  if(g.phase==='shop'&&can('junk')&&left(g)>=1&&(!keep||left(g)<=5&&left(g)>=2))return act('junk');
  return null;}
export const pickSpace=(g,p,opts)=>{const f=s=>spaceValue(g,p,s,p.boom);return opts.reduce((a,b)=>f(b)>f(a)?b:a);};
