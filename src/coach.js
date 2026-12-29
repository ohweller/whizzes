// The coach. It works out odds from what the player can see: never the order of the bag, the seed or the coming event cards.
import {TRACK} from './data.js';
import {BUYS,VALUES} from './tipsdata.js';
import * as E from './engine.js';
const {val,has,isFinal}=E,plural=(n,w)=>`${n} ${n===1?w:w==='ruby'?'rubies':w+'s'}`;
const NAME={w:'white',o:'pumpkin',g:'green',b:'blue',r:'red',y:'yellow',p:'purple',k:'black',t:'locoweed'};
export const chipName=c=>['o','k','p','t'].includes(c[0])&&c[1]==='1'?NAME[c[0]]:`${NAME[c[0]]} ${c[1]}`;
export const basketName=l=>l.length?l.map(chipName).join(' and '):'nothing';
// Everything below is given this view and nothing else. The bag is sorted, so its order cannot leak out.
export function look(g,i){
  const p=g.players[i];
  return structuredClone({cfg:g.cfg,event:g.event,round:g.round,phase:g.phase,supply:g.supply,players:g.players.map((q,j)=>j===i?{...q,bag:[...q.bag].sort()}:{id:j})});
}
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
export function gainText(v){const n=Math.round(Math.abs(v));return n<1?'comes out about even':`${v>0?'gains':'loses'} about ${plural(n,'point')}`;}
const oddsText=o=>o.shield?'Your shield covers this draw':o.fizz?`${pct(o.fizz)} to fizzle, ${gainText(o.gain)}`:'Nothing left can fizzle you';
const sentence=o=>`Drawing has a ${pct(o.fizz)} chance to fizzle and ${gainText(o.gain)}.`;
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
const key=b=>[...b].sort().join('+');
/* what the coach says. Each takes the real game and a seat, and looks only through look(). */
export function hint(real,i){
  const g=look(real,i),p=g.players[i],q=p.asks[0];
  if(q){
    if(q.k==='peek'){const v=q.chips.map((c,j)=>[E.wouldFizzle(g,p,c)?-9:after(g,p,c)-(c[0]==='w'?val(c)*.8:0),j]).sort((a,b)=>b[0]-a[0]||a[1]-b[1])[0],now=worth(g,p,p.pos,false)+endBonus(g,p);
      return v[0]>now?{b:`Place the ${chipName(q.chips[v[1]])}`,t:q.chips[v[1]][0]==='w'?'It is worth the extra whites':'It moves you up and is not white'}:{b:'Put them back',t:'None of these helps you enough'};}
    if(q.k==='putback')return{b:'Put it back',t:'Fewer whites means safer draws'};
    if(q.k==='fizzle'&&tested(g))return g.round<=6?{b:'Go shopping',t:'In our tests, best in rounds 1 to 6'}:{b:'Take the points',t:'In our tests, best from round 7'};
    return null;
  }
  if(g.phase==='draw'&&p.st==='draw'&&!p.ready){
    const o=drawOdds(g,p),h=p.hold||[],safe=h.find(c=>!E.wouldFizzle(g,p,c));
    if(safe)return{b:`Use the ${chipName(safe)}`,t:'It has to go in, and it is safe now'};
    if(h.length&&p.bag.length&&!o.full)return{b:'Draw',t:'Your held white will fizzle you anyway, so go further first'};
    if(!p.bag.length||o.full)return{b:'Stop',t:o.full?'You are at the top of the road':'Your bag is empty'};
    if(E.canFlask(g,p)&&o.fizz&&val(E.lastPlaced(p))>=2&&g.round>=6)return{b:'Use your flask',t:`Put that ${chipName(E.lastPlaced(p))} back`};
    return{b:o.go?'Draw':'Stop',t:oddsText(o)};
  }
  if(g.phase==='shop'&&!p.cart){
    const a=buyAdvice(g,p);if(!a)return p.coins<3?null:{b:'No shop tip',t:'These rules have not been tested yet'};
    const n=Math.round(a.best.win);return a.known?{b:`Try ${basketName(a.best.b)}`,t:a.ties.length?`Too close to call with ${basketName(a.ties[0].b)}`:`+${n} wins in 100 in our tests`}:{b:`Try ${basketName(a.best.b)}`,t:'A guess from tests of single chips'};
  }
  if(g.phase==='gems'&&!p.rdone&&tested(g))return g.round<=6?{b:'Move your start up',t:'In our tests it beat filling the flask'}:{b:'Your choice',t:'At the end, 2 rubies make 1 point'};
  return null;
}
// A warning before a clearly bad move, or null. a is the move about to be made.
export function warn(real,i,a){
  const g=look(real,i),p=g.players[i],q=p.asks[0];
  if(a.t==='answer'&&q){
    if(q.k==='peek'&&a.v!==null&&E.wouldFizzle(g,p,q.chips[a.v])&&!(p.shield>0))return{t:'That one fizzles!',d:`The ${chipName(q.chips[a.v])} takes your whites over the limit. You can put them all back.`};
    if(q.k==='fizzle'&&a.v==='points'&&tested(g)&&g.round<=4)return{t:'Take the points now?',d:'This early, new chips help more. In our tests, always taking the points won far fewer games.'};
    return null;
  }
  if(g.phase==='draw'&&p.st==='draw'&&!q){
    const o=drawOdds(g,p);
    if(a.t==='draw'&&!p.hold?.length&&!o.go&&(o.fizz>=.5||o.fizz>=.25&&o.gain<=LINE(g)-.5))return{t:'Risky draw!',d:sentence(o)};
    if(a.t==='stop'&&p.bag.length&&!o.full&&o.go){if(!o.fizz)return{t:'Stop already?',d:`${o.shield?'You are shielded':'Nothing left in your bag can fizzle you'}, so one more draw is safe.`};if(o.gain>=1)return{t:'Stop already?',d:sentence(o)};}
    return null;
  }
  if(g.phase==='shop'&&a.t==='buy'){
    const A=buyAdvice(g,p);if(!A)return null;
    const mine=a.cart.length?A.row.find(x=>key(x.b)===key(a.cart))?.win:0,known=A.known&&mine!==undefined,w=known?mine:A.known?guess(g,a.cart):mine,best=known||!A.known?A.best.win:guess(g,A.best.b);
    if(w==null||best==null||best-w<5)return null;
    const n=Math.round(best-w);return{t:a.cart.length?'There is a better buy':'Leave without buying?',d:`${known?'In our tests':'Our best guess'}: ${basketName(A.best.b)} wins about ${n} more in 100 games than ${basketName(a.cart)}.`};
  }
  return null;
}
