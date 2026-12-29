// How the computer players use the Hot Springs expansion. Like bots.js, only with what a person at the table could know.
import {TRAIL,TOP_SPOT,NUM,HELPERS} from './springs.js';
import {TRACK} from './data.js';
import {val,acts,isFinal,has,climbs,fizzleChance,wouldFizzle,heat,helpNow,nearNow,spilling,whiteSum,lastPlaced,tradeable,price,cartCost,thriftPays,moveOf} from './engine.js';
const left=g=>g.cfg.rounds-g.round,ruby=g=>isFinal(g)?.5:.55+.07*left(g),startStep=g=>.3*left(g)+.1,pumpkin=g=>.35+.11*left(g);
// Which neighbor to take: the share of games in 100 that each one wins, from tools/springs.mjs.
export const RATING={tidy6:23,edge:25,twins:25,peek:26,thrift:24,collect:27,climber:25,scrap:25};
export const prizeWorth=(g,z)=>(z.pts||0)+(z.ruby||0)*ruby(g)+(z.chip||z.start?(isFinal(g)?1:z.start?startStep(g):pumpkin(g)):0);
const trailWorth=(g,p,n)=>{let v=0;for(let i=p.trail+1;i<=Math.min(TOP_SPOT,p.trail+n);i++)v+=prizeWorth(g,TRAIL[i]);return v;};
// What this pot would earn from the trail and the neighbor if it ended here with one more chip c.
// boom: that chip fizzles the pot.
export function potBonus(g,p,c,boom=false){const q=c?{...p,boom,pot:[...p.pot,{c}]}:p,k=p.power;let v=0;
  const n=climbs(q).length;v+=trailWorth(g,p,n);
  if(k==='climber'&&Math.min(n,TOP_SPOT-p.trail)>=NUM.climbSteps)v+=NUM.climbPts+NUM.climbRuby*ruby(g);
  if(k==='tidy6'&&!boom&&q.pot.length+(p.bowl||[]).length>=NUM.tidyChips&&whiteSum(q)<=NUM.tidyWhites)v+=NUM.tidyPts;
  if(k==='edge')v+=NUM.edgePts*((p.edge||0)+(c&&!boom&&heat(g,p)>=NUM.edgeAt?1:0));
  return v;}
const owned=p=>[...p.bag,...p.pot.map(x=>x.c),...p.aside,...(p.bowl||[]),...(p.hold||[]),...(p.next||[]),...(p.stash?[p.stash]:[])];
// Extra worth, in points, of buying one more chip.
export function chipBonus(g,p,c){const own=owned(p).filter(x=>x[0]===c[0]).length,L=left(g);let v=0;
  if(p.power==='collect'&&own<NUM.collectOwn)v+=NUM.collectPts*[.12,.35,1][Math.max(0,own+3-NUM.collectOwn)]*(L>1||own+1>=NUM.collectOwn?1:0);
  if(p.trail<TOP_SPOT&&L>1){if(val(c)>=4&&!owned(p).some(x=>val(x)>=4))v+=.5;}
  return v;}
export const thriftBonus=(g,p,cart)=>thriftPays(g,p,cart)?NUM.thriftPts+NUM.thriftRuby*ruby(g):0;
const act=(k,c)=>({t:'help',k,...(c&&{c})});
const dieWorth=g=>(4+ruby(g)+(isFinal(g)?0:startStep(g)+pumpkin(g)))/6;
// Something to do before the usual move, or null. stops: would the bot stop now? value: how much it likes a chip.
export function extraMove(g,p,{stops,value,basket}){
  const can=k=>helpNow(g,p,k),cost=k=>HELPERS[k].cost*ruby(g),r=p.shield>0?0:fizzleChance(g,p);
  if(g.phase==='draw'){
    if(can('lift')){const a=TRACK[Math.min(53,p.pos+1)],b=TRACK[Math.min(53,p.pos+4)],coin=isFinal(g)?.2:Math.min(.62,.22+.05*left(g));if(Math.max(1,b.pts-a.pts+(b.coins-a.coins)*coin)>cost('lift'))return act('lift');}
    if(can('mail')){const best=[...new Set(p.bag)].filter(c=>c[0]!=='w').map(c=>[moveOf(g,p,c)+(c[0]==='r'?-1:0),c]).sort((a,b)=>b[0]-a[0])[0];if(best&&best[0]>=4&&p.bag.length>=9&&best[0]*.45>cost('mail'))return act('mail',best[1]);}
    if(!p.bag.length)return null;
    const next=p.seen?p.bag.at(-1):null;
    if(next){if(wouldFizzle(g,p,next)&&!p.shield)return can('fire')&&val(next)+heat(g,p)<=7+NUM.fire&&left(g)<6?act('fire'):p.bag.length>2?{t:'shake'}:{t:'stop'};return{t:'draw'};}
    if(nearNow(g,p)&&p.power==='peek'&&r>0&&(stops||r>=.2))return{t:'near'};
    if(can('library')&&r>0&&stops&&p.bag.length>=4)return act('library');
    if(can('fire')&&stops&&r>=.25&&!spilling(g,p)){const avg=p.bag.filter(c=>c[0]!=='w').reduce((a,c)=>a+val(c),0)/p.bag.length;if(avg>=1.2||isFinal(g))return act('fire');}
    return null;}
  if(g.phase==='shop'&&can('trade')){const now=basket(p.coins);let best=null,gain=cost('trade')*1.1;
    for(const c of tradeable(g,p)){const cost1=value(c),d=basket(p.coins+price(g,c))-now-cost1;if(d>gain){gain=d;best=c;}}if(best)return act('trade',best);}
  if(g.phase==='gems'){
    if(can('tow'))return act('tow');
    if(can('photo')){const v=val(lastPlaced(p));if(v>=(isFinal(g)?2:left(g)<3?3:4))return act('photo');}
    if(can('guide')&&left(g)<=1&&trailWorth(g,p,NUM.guide)+Math.max(0,p.trail+NUM.guide-TOP_SPOT)>cost('guide'))return act('guide'); // the trail gets climbed anyway, so an early ruby is better spent elsewhere
    if(can('band')&&left(g)<=3&&dieWorth(g)>cost('band')+.2)return act('band');
    if(nearNow(g,p)&&p.power==='scrap'&&left(g)>=2)return{t:'near'};}
  return null;}
