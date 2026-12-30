// The engine that plays the computer players in botbook.js. They use only what a person at the table could know:
// what everyone has bought, but never the order of a bag.
import {TRACK,BOOKS,UNLOCK,TUBES} from './data.js';
import {LEVEL_BLOCKS,STYLE_BLOCKS,OLD_NAMES,DEFAULT} from './botbook.js';import {VALUES,BLACKS,BLACKS_ALONE} from './buyvalues.js';import {PLANS} from './plans.js';import {closer,canClose} from './closer.js';import {load,brainShop,brainDraw,brainPeek,knowsShop,knowsDraw} from './brain.js';
import {RATING,potBonus,chipBonus,thriftBonus,extraMove,pickSpace} from './essencebots.js';
import {book,moveOf,wouldFizzle,fizzleChance,score,canFlask,shopList,maxBuy,gemMoves,isFinal,heat,limit,has,val,acts,actsAs,bowlPts,spilling,lastPlaced,potsHidden,twinsOk,secondOff,cartCost,echo,tailsBetween} from './engine.js';
// Lists the levels. The level:style names and the names from earlier versions are in here too, so every
// Object.hasOwn(LEVELS,bot) check accepts them, but they stay out of Object.keys and Object.entries.
export const LEVELS={},STYLES=STYLE_BLOCKS;export {DEFAULT};
for(const k in LEVEL_BLOCKS){const b=LEVEL_BLOCKS[k];LEVELS[k]={...b,t:b.name,level:k,style:'balanced'};
  for(const s in STYLES)Object.defineProperty(LEVELS,k+':'+s,{value:{...LEVELS[k],style:s}});}
for(const k in OLD_NAMES)Object.defineProperty(LEVELS,k,{value:LEVELS[OLD_NAMES[k]]});
export const levelOf=bot=>Object.hasOwn(LEVELS,bot)?LEVELS[bot]:LEVELS[DEFAULT];
// The entry for this round. Shorter games use the end of a list, longer ones repeat its start.
const now=(g,list)=>list[Math.max(0,list.length-1-left(g))];
const left=g=>g.cfg.rounds-g.round;
// What a coin, ruby and start step are worth in points, given rounds left.
const wCoin=g=>isFinal(g)?.2:Math.min(.62,.22+.05*left(g)), wGem=g=>isFinal(g)?.5:.55+.07*left(g), wStart=g=>isFinal(g)?0:.3*left(g)+.1;
const avg=p=>p.bag.length?p.bag.reduce((a,c)=>a+val(c),0)/p.bag.length:0; // what is in the bag is known, its order is not
function worth(g,p,pos,boom,bowl=bowlPts(p)){const T=TRACK[Math.min(53,pos+1)],gem=T.ruby?wGem(g):0,c=(isFinal(g)?Math.floor(T.coins/5):T.coins*wCoin(g));
  return gem+(boom?Math.max(T.pts+bowl,c):T.pts+bowl+c+.9);}
function endBonus(g,p,extra){let v=0;const pot=p.pot.map(acts);if(extra&&!spilling(g,p))pot.push(actsAs(g,p,extra));
  const l2=pot.slice(-2).filter(c=>c[0]==='g');if(book(g,'g')===1)v+=l2.length*wGem(g);if(book(g,'g')===2)v+=l2.reduce((a,c)=>a+val(c),0)*.18*left(g);
  if(book(g,'g')===3){const w=pot.filter(c=>c[0]==='w').reduce((a,c)=>a+val(c),0);if(w===7)v+=pot.filter(c=>c[0]==='g').reduce((a,c)=>a+val(c),0)*.55;}
  if(book(g,'g')===5&&!isFinal(g))v+=l2.reduce((a,c)=>a+val(c),0)*.4;if(book(g,'g')===6)v+=l2.length*1.2;
  if(book(g,'p')===6)pot.forEach((c,i)=>{if(c[0]==='p'&&pot[i+1])v+=val(pot[i+1]);});
  if(has(g,'daredevil')){const w=pot.filter(c=>c[0]==='w').reduce((a,c)=>a+val(c),0);if(w===6||w===7)v+=2;}
  return v;}
const hot=(g,p,c,boom)=>g.cfg.essence?potBonus(g,p,c,boom):0; // the essence step and the neighbor
export function drawGain(g,p,extra=()=>0){ // average change in worth from one more draw, with every chip left in the bag equally likely
  const n=p.bag.length;if(!n)return -1;const stay=worth(g,p,p.pos,false)+endBonus(g,p)+extra(p.pos,false)+hot(g,p);let s=0;
  const cnt={};for(const c of p.bag)cnt[c]=(cnt[c]||0)+1;
  for(const c of Object.keys(cnt).sort()){const b=wouldFizzle(g,p,c)&&!(p.shield>0);const spill=spilling(g,p),e=actsAs(g,p,c),k=e[0],bk=book(g,k);
    const pos=Math.min(52,p.pos+moveOf(g,p,c)+(!spill&&k==='y'&&bk===5?Math.round(avg(p)):0));
    let v=worth(g,p,pos,b,spill?bowlPts(p)+val(c)/2:undefined)+endBonus(g,p,c);if(!b&&!spill){if(k==='k')v+=.8;if(k==='p')v+=bk===6?1.5:.7;if(k==='t'&&bk===4)v+=.3;if(k==='r'&&bk===6)v+=1;if(k==='b'&&bk===5&&p.pot.filter(x=>acts(x)[0]==='o').length>=val(e))v+=val(e);if(k==='b'&&bk===6)v+=wGem(g)*p.pot.slice(-val(e)).filter(x=>x.c==='w1').length;if(k==='b'&&book(g,'b')===1)v+=.5*val(e);if(k==='y')v+=.8;
      if(k==='b'&&book(g,'b')===3&&TRACK[pos].ruby)v+=wGem(g);if(k==='b'&&book(g,'b')===4&&TRACK[pos].ruby)v+=val(e);if(k==='r'&&book(g,'r')===2)v+=val(c)*.6;}
    s+=(v+extra(pos,b)+hot(g,p,c,b))*cnt[c];}
  return s/n-stay;}
const chipV=(g,c)=>{ // rough worth of owning a chip, by rule version
  const k=c[0],v=val(c),b=book(g,k),L=left(g);
  const B={o:{1:.75,2:v===6?6.6:.75},k:{1:1.9,2:2.1,5:2.5,6:2.3},g:{1:.9+.62*v,2:1+.8*v,3:.6+.85*v,4:.8+.68*v,5:.7+.7*v,6:1.1+.62*v},b:{1:.5+1.15*v,2:.7+.95*v,3:1+.72*v,4:.6+.95*v,5:.4+.95*v,6:1+.8*v},r:{1:.4+1.0*v,2:.9+.8*v,3:.7+.95*v,4:1.1+.85*v,5:.8+.88*v,6:.9+.85*v},y:{1:1.7+.8*v,2:1.6+.75*v,3:1.7+.75*v,4:1.6+.8*v,5:2.3+.8*v,6:1.7+.8*v},p:{1:1.9,2:2.6,3:1.8,4:2,5:2.1,6:3.7},t:{1:2.1,2:2.8,3:4.2,4:2.2,5:3.8,6:.75}}[k][b];
  return (B+.25)*(.35+.11*L);};
// Every basket the player could buy. The list is already limited to chips on sale, so only colours and coins need checking.
function baskets(g,p,money=p.coins,most){const twins=most===undefined&&twinsOk(g,p),off=twins?secondOff(g,p):0,shop=most===undefined;most??=maxBuy(g);const l=shopList(g).filter(x=>x.open&&x.left&&x.price<=money*(p.half&&shop?2:1)),r=[[]];
  const go=(i,basket,coins)=>{for(let j=i;j<l.length;j++){const{c,price}=l[j];const again=basket.some(x=>x[0]===c[0]);if(price-(again?off:0)>coins||again&&(!twins||new Set(basket.map(x=>x[0])).size<basket.length||basket.includes(c)&&l[j].left<2))continue;const n=[...basket,c];r.push(n);if(n.length<most)go(twins?j:j+1,n,coins-price+(again?off:0));}};
  go(0,[],p.half&&shop?999:money);return p.half&&shop?r.filter(c=>cartCost(g,p,c)<=money):r;}
// ---- watching the rivals
const ownBag=p=>[...p.bag,...(p.away||[]),...(p.stash?[p.stash]:[]),...p.pot.map(x=>x.c),...p.aside,...(p.bowl||[]),...(p.hold||[]),...(p.next||[])],count=(p,k)=>ownBag(p).filter(c=>c[0]===k).length;
// My blacks against each neighbour's: 0 behind both, 1 level with one, 2 ahead of one, 3 level with both, 4 ahead of one and level with one, 5 ahead of both.
function blackStand(g,p){const P=g.players,n=P.length,m=count(p,'k'),q=[1,n-1].map(d=>count(P[(p.id+d)%n],'k')),a=q.filter(x=>m>x).length,e=q.filter(x=>m===x).length;
  return[Math.min(2,m),a===2?5:a?(e?4:2):e===2?3:e];}
const blackKeeps=(g,p)=>{const[m,s]=blackStand(g,p);return BLACKS[g.players.length===2?'two':'more'][m][s];};
// What a space is worth on top of its own points, because of where the rivals are: the bonus die, and first place in the last round.
function rivalry(g,p,w){
  if(!w.bonusDie&&!w.lastRound||potsHidden(g))return;
  const R=g.players.filter(q=>q!==p),fin=x=>x>9?1:1/(1+Math.exp(-x)),coins=T=>isFinal(g)?Math.floor(T.coins/5):0;
  let top=0,open=1,best=-99;for(const q of R){const T=TRACK[score(q)],busy=q.st==='draw';if(!q.boom){top=Math.max(top,q.pos);if(busy)open*=.4;}
    best=Math.max(best,q.pts+q.rubies/2+(q.boom?Math.max(T.pts,coins(T)):T.pts+coins(T))+(busy?1.5:0));}
  return(pos,boom)=>{const T=TRACK[Math.min(53,pos+1)];let v=!boom&&pos>=top?(w.bonusDie||0)*open:0;
    if(isFinal(g)&&w.lastRound)v+=w.lastRound*fin((p.pts+p.rubies/2+(boom?Math.max(T.pts,coins(T)):T.pts+coins(T))-best)/1.5);return v;};}
// ---- the trained levels. A plan (plans.js) is a long list of weights found by playing; everything else is the same thinking as above.
const shopNo=g=>Math.max(0,Math.min(7,8-left(g))),roundNo=g=>Math.max(0,8-left(g));
// The plan for this game: its own chip set if every color has the same version, otherwise the one for mixes.
export function planOf(g,lv){const S=PLANS[lv.plan];if(!S)return null;const b=g.cfg.books,v=b.g;return v<5&&b.b===v&&b.r===v&&b.y===v&&b.p===v&&S[v]||S.mix;}
// Which version's weights a color uses. Pumpkins go with red. Versions 5 and 6 have none of their own.
const planV=(g,L,k)=>{const b=g.cfg.books,v=k==='k'?1:k==='o'?b.r:b[k];return k==='t'||k==='k'&&b.k>=5||v>4?0:L.value[v]?v:+Object.keys(L.value)[0];};
const pairWeight=(g,L,k)=>{const P=L.pairs?.[k+g.cfg.books[k]];let s=0;if(P)for(const o in P)s+=P[o][g.cfg.books[o]-1]||0;return s;};
// What one more chip is worth, before looking at what the player owns.
function planWorth(g,L,c){const r=shopNo(g),v=planV(g,L,c[0]);if(v&&L.value[v][c])return L.value[v][c][r]*Math.exp(pairWeight(g,L,c[0]));
  const V=L.value[1]||Object.values(L.value)[0];return chipV(g,c)*(V.b2[r]+V.r2[r])/5.7/(.35+.11*left(g));}
// Green 6 rolls the bonus die again and again. The plans were trained without it and passed over greens 2 and 4: with these Expert wins 70% against 3 Mediums in Set 6, not 50%.
export const GREEN6={g2:1.5,g4:3};
function planWants(g,p,lv,L){const own={},st=STYLES[lv.style],two=g.players.length===2;for(const c of ownBag(p))own[c[0]]=(own[c[0]]||0)+1;
  return c=>{const k=c[0],v=planV(g,L,k);let e=0;
    if(k==='k'){const[m,s]=blackStand(g,p);e=Math.log((two?L.black2:L.black)[m*6+s]);}
    if(v){if(k!=='k')e-=L.fade[v][k]*Math.min(5,own[k]||0);const W=L.with[v][k];for(const z in W)e+=W[z]*Math.min(5,own[z]||0);}
    let x=(lv.brain&&GREEN6[c]&&book(g,'g')===6?GREEN6[c]:1)*planWorth(g,L,c)*Math.exp(e)*(st.likes[k]??1)*(st.likes[c[1]]??1);
    for(const q of st.pairs)if(q.buy===k&&(!q.version||q.version===book(g,k))&&(own[q.own]||0)>=q.atLeast)x*=q.times;return x;};}
// The average gain from one more chip, as drawGain, with the plan's weights.
export function planGain(g,p,L,riv=table(g,p,L)){
  const r=roundNo(g),F=isFinal(g),coin=L.coin[r]??.2,gem=L.ruby[r]??.5,safe=L.safe[r]??.9,gb=book(g,'g'),pw=k=>{const v=planV(g,L,k);return v?L.power[v][k]:0;},P={};for(const k of'gbrypk')P[k]=pw(k);
  const space=(pos,boom,bowl)=>{const T=TRACK[Math.min(53,pos+1)],five=Math.floor(T.coins/5),c=F?five:T.coins*coin,pts=(T.pts+bowl)*(F&&g.cfg.twists.finale?2:1);
    let v=(T.ruby?gem:0)+(boom?Math.max(pts,c):pts+c+safe+(riv&&pos>=riv.top?riv.die:0));if(F&&riv)v+=L.last/(1+Math.exp(-(riv.me+(boom?Math.max(pts,five):pts+five)-riv.best)/Math.max(.3,L.lastSpread)));return v;};
  const ends=pot=>{let v=0;const n=pot.length,G=[pot[n-1],pot[n-2]].filter(c=>c&&c[0]==='g');
    if(gb===1)v=G.length*(gem+P.g);else if(gb===2)for(const c of G)v+=val(c)*P.g*left(g);else if(gb===4)v=F?0:G.length*P.g;else if(gb===5)for(const c of G)v+=F?0:val(c)*.4;else if(gb===6)v=G.length*1.2;
    if(gb===3||g.event==='daredevil'){let w=0,s=0;for(const c of pot){if(c[0]==='w')w+=val(c);if(c[0]==='g')s+=val(c);}if(gb===3&&w===7)v+=s*P.g;if(g.event==='daredevil'&&(w===6||w===7))v+=2;}
    if(book(g,'p')===6)for(let i=0;i+1<n;i++)if(pot[i][0]==='p')v+=val(pot[i+1]);return v;};
  const pot=p.pot.map(acts),n=p.bag.length,spill=spilling(g,p),cnt={};if(!n)return-1;
  for(const c of p.bag)cnt[c]=(cnt[c]||0)+1;let s=0;
  for(const c of Object.keys(cnt).sort()){const boom=wouldFizzle(g,p,c)&&!(p.shield>0),e=actsAs(g,p,c),k=e[0],b=book(g,k),x=val(e),pos=Math.min(52,p.pos+moveOf(g,p,c)+(!spill&&k==='y'&&b===5?Math.round(avg(p)):0)),next=spill?pot:[...pot,e];
      let v=space(pos,boom,bowlPts(p)+(spill?val(c)/2:0))+ends(next);
      if(!boom&&!spill){
        if(k==='k')v+=P.k;else if(k==='p')v+=b===6?1.5:b===5?.7:P.p+(b===3?Math.min(3,Math.floor(TRACK[pos].coins/10)):0);else if(k==='y')v+=b>4?.8:P.y;else if(k==='r')v+=b===6?1:b===5?0:b===2?P.r*x:P.r;else if(k==='t')v+=b===4?.3:0;
        else if(k==='b')v+=b<3?P.b*x:b<5?P.b+(TRACK[pos].ruby?(b===3?gem:x):0):b===5?(pot.filter(q=>q[0]==='o').length>=x?x:0):gem*p.pot.slice(-x).filter(q=>q.c==='w1').length;
      }
      s+=(v+hot(g,p,c,boom))*cnt[c];}
  return s/n-space(p.pos,false,bowlPts(p))-ends(pot)-hot(g,p);}
// Where the rivals are, as far as anyone can see.
function table(g,p,L){if(potsHidden(g))return null;const R=g.players.filter(q=>q!==p);let top=0,open=1,best=-1e9;
  for(const q of R){const T=TRACK[score(q)],five=isFinal(g)?Math.floor(T.coins/5):0,busy=q.st==='draw';if(!q.boom){top=Math.max(top,q.pos);if(busy)open*=L.dieWait;}
    best=Math.max(best,q.pts+q.rubies*.5+(q.boom?Math.max(T.pts,five):T.pts+five)+(busy?1.5:0));}
  return{top,best,die:L.die*open,me:p.pts+p.rubies*.5};}
function planDraw(g,p,L,brave){const r=roundNo(g);
  if(canFlask(g,p)){let w=0;for(const x of p.pot)if(x.c[0]==='w')w+=val(x.c);if(val(lastPlaced(p))+L.flaskHeat*(w-5)>(L.flask[r]??1.5))return'flask';}
  const lead=Math.max(0,...g.players.filter(q=>q!==p).map(q=>q.pts)),behind=L.behind[isFinal(g)?2:r<5?0:1]*Math.max(-1,Math.min(1,(lead-p.pts)/10));
  return planGain(g,p,L)>-(L.bravery[r]??0)-behind-brave?'draw':'stop';}
// ---- shopping
// What each chip is worth to this bot. Only chips in the same shop are ever compared, so the scale does not matter.
function wants(g,p,lv){
  const r=Math.max(0,Math.min(7,8-left(g))),mix=lv.buying==='guess'?0:typeof lv.buying==='number'?lv.buying:1,V=VALUES[lv.buying]||VALUES.learned,sets=Object.values(V),mean=c=>sets.reduce((a,s)=>a+s[c][r],0)/sets.length;
  const own={},st=STYLES[lv.style];for(const c of ownBag(p))own[c[0]]=(own[c[0]]||0)+1;
  // Chips with no learned value (versions 5 and 6, locoweed, the big pumpkin) go on the same scale by way of blue 2 and red 2.
  const scale=(V[1].b2[r]+V[1].r2[r])/(2.8+2.4+.5)/(.35+.11*left(g));
  const learned=c=>{const k=c[0],b=book(g,k);
    if(k==='k'&&b<3)return mean('k1')*(lv.watches.blacks?blackKeeps(g,p):BLACKS_ALONE[Math.min(2,own.k||0)]);
    return c==='o1'?mean(c):V[b]?.[c]&&k!=='t'?V[b][c][r]:chipV(g,c)*scale;};
  return c=>{let v=mix===0?chipV(g,c):mix===1?learned(c):chipV(g,c)**(1-mix)*learned(c)**mix;v*=(st.likes[c[0]]??1)*(st.likes[c[1]]??1);
    for(const q of st.pairs)if(q.buy===c[0]&&(!q.version||q.version===book(g,c[0]))&&(own[q.own]||0)>=q.atLeast)v*=q.times;return v;};
}
function shop(g,p,lv,rand,money,most,full){const b=baskets(g,p,money,most),L=planOf(g,lv),want=L?planWants(g,p,lv,L):wants(g,p,lv),two=L?L.two[shopNo(g)]:1,worthOf={},hs=!!g.cfg.essence;let bv=-1,bc=[];
  // Essence: the rest is counted in points, so bring it to the same scale by way of a pumpkin.
  const scale=hs?want('o1')/Math.max(.1,chipV(g,'o1')):1;for(const x of shopList(g))worthOf[x.c]=want(x.c)+(hs?chipBonus(g,p,x.c)*scale:0);
  for(const c of b){const v=c.reduce((a,x)=>a+worthOf[x]*(1+lv.slips*(rand()-.5)),0)*(c.length>1?two:1)+(hs&&most===undefined?thriftBonus(g,p,c)*scale:0);if(v>bv){bv=v;bc=c;}}return full?{v:bv/scale,worth:c=>worthOf[c]/scale}:bc;}
// A held chip is best used at once, while the flask can still take back a white. One that would fizzle waits: it has to be used in the end anyway.
const useNow=(g,p)=>(p.hold||[]).findIndex(c=>!wouldFizzle(g,p,c));
// Two round cards that are about where or when you stop.
function eventMove(g,p,m){if(g.phase!=='draw'||!m||p.st!=='draw')return m;const r=p.shield>0?0:fizzleChance(g,p),R=g.players.filter(q=>q!==p);
  if(g.event==='echo'&&p.pot.length){const v=echo(g,p);if(m.t==='draw'&&v>=3&&r>(v>3?.12:.2))return{t:'stop',forEvent:1};if(m.t==='stop'&&v<2&&r<.24&&p.bag.length&&p.pos<50)return{t:'draw',forEvent:1};}
  if(g.event==='bigfoot'&&m.t==='draw'&&r>.08){const d=Math.abs(score(p)-g.foot);if(d<=1&&!R.some(q=>!q.boom&&Math.abs(score(q)-g.foot)<d))return{t:'stop',forEvent:1};}
  const e=g.event,go={t:'draw',forEvent:1},halt={t:'stop',forEvent:1},can=p.bag.length&&p.pos<50;
  // Points that hang on not fizzling: stop a little sooner.
  if(m.t==='draw'&&(e==='rope'&&r>.24&&p.rope?.every(i=>!g.players[i].boom)))return halt;
  // In the dark a bot loses count now and then too. What it gets wrong hangs only on what everyone can see.
  if(e==='lights'&&r>.08&&r<.45&&(p.pos*7+p.bag.length*5+p.id*3+g.round)%7===0)return m.t==='stop'?can?go:m:halt;
  if(m.t!=='stop'||!can)return m;
  if(e==='lightning'&&!p.strike&&r*p.bag.filter(c=>c[0]==='w').length/p.bag.length<.17)return go;
  if(e==='skunk'&&g.skunk===p.id&&p.pts>1&&r<.27&&p.bag.some(c=>c[0]==='w'&&!wouldFizzle(g,p,c)))return go;
  if(e==='goldrush'&&!g.gold&&r<.3&&p.bag.filter(c=>!wouldFizzle(g,p,c)&&score(p)+moveOf(g,p,c)>=g.foot).length>p.bag.length*.4)return go;
  if(e==='treasure'&&!p.found&&r<.28&&p.bag.filter(c=>!wouldFizzle(g,p,c)&&score(p)+moveOf(g,p,c)===g.foot).length>=p.bag.length*.3)return go;
  return m;}
// Cards that change what a stop or a draw is worth.
const ONMOVE=new Set(['echo','bigfoot','rope','lightning','skunk','goldrush','treasure','lights']);
// The usual move, with the Essence extras first when they are in the game.
export function decide(g,i,rand=Math.random,level){
  const p=g.players[i],q=p?.asks[0];if(q)return usual(g,i,rand,level);if(ONMOVE.has(g.event)){const m=eventMove(g,p,usual(g,i,rand,level));if(m?.forEvent)return{t:m.t};if(!g.cfg.essence&&!g.helpers)return m;}
  if(!g.cfg.essence&&!g.helpers)return usual(g,i,rand,level);
  if(g.phase==='draw'?p.st!=='draw'||p.ready:g.phase==='shop'?p.cart:g.phase==='gems'?p.rdone:true)return usual(g,i,rand,level);
  const m=g.phase==='draw'?usual(g,i,rand,level):null,lv={...levelOf(level||p.bot),slips:0};let one;
  const x=m&&!['draw','stop'].includes(m.t)?null:extraMove(g,p,{stops:m?.t==='stop',value:c=>(one??=shop(g,p,lv,rand,999,undefined,true)).worth(c)||0,basket:(money,q=p)=>shop(g,q,lv,rand,money,undefined,true).v});
  // Never go past the end of the road on a tip.
  if(x&&!(x.t==='draw'&&p.pos>=52&&!g.cfg.overflow))return x;return m||usual(g,i,rand,level);}
function usual(g,i,rand=Math.random,level){
  const p=g.players[i],lv=levelOf(level||p.bot),q=p.asks[0],L=planOf(g,lv);
  const chipW=c=>L?planWorth(g,L,c):chipV(g,c);
  if(q){const A=v=>({t:'answer',id:q.id,v});
    switch(q.k){
      case'near':{let b=null,bv=-99;for(const k of q.opts){const v=RATING[k]+(rand()-.5)*12;if(v>bv){bv=v;b=k;}}return A(b);} // they are close to even, so a little chance keeps the table varied
      case'ess':return A(pickSpace(g,p,q.opts));
      case'flip':{const top=Math.max(...g.players.filter(x=>x!==p).map(x=>x.pts));return A(isFinal(g)?p.pts+q.pts<top+4:p.pts<top);}
      case'event':{const o=q.opts;// Sometimes a little generosity wins the rubies.
        if(q.ev==='potluck'){const L=[...o].sort((a,b)=>chipV(g,a)-chipV(g,b));return A(L[Math.min(L.length-1,Math.floor(rand()*2.2))]);}
        if(q.ev==='poker'){const at=x=>x.start+(g.round>1?tailsBetween(x.pts,Math.max(...g.players.map(y=>y.pts))):0)+avg(x),n=g.players.filter(x=>x!==p&&at(x)>at(p)).length;return A(n===0?'3':n===1&&rand()<.5?'2':'1');}
        if(o.includes('short'))return A(p.bag.filter(c=>c[0]==='w').length<p.bag.length/2?'short':'trail');if(o.includes('sip'))return A(g.players.some(q=>q.pts>p.pts)?'sip':'no');if(q.ev==='bets')return A(String(Math.max(0,Math.min(o.length-1,Math.round(g.players.length*.3+rand()-.5)))));if(o.includes('spaces'))return A(left(g)>0&&p.rubies%2?'ruby':'spaces');if(o.includes('oranges'))return A(isFinal(g)||p.rubies%2?'ruby':'oranges');if(o.includes('clean'))return A(left(g)>=3?'clean':'no');return A(['b1','r1'].find(c=>o.includes(c)&&g.supply[c]>0)||'no');}
      case'peek':{let best=null,bv=0;const pw=L?L.peekWhite:1.6,pc=L?L.peekColor:1;q.chips.forEach((c,j)=>{const f=wouldFizzle(g,p,c);if(f)return;let v=moveOf(g,p,c)-(c[0]==='w'?val(c)*pw:0)+(c[0]!=='w'?pc:0);if(v>bv){bv=v;best=j;}});return A(lv.brain&&knowsDraw(g,p)?brainPeek(g,i,best):best);}
      case'putback':return A(true);
      case'aside':return A(q.chips.map(()=>'pot'));
      case'start':{const t=TUBES[p.tube+1];const tv=!t?-1:t.pts||(t.ruby?wGem(g):t.chip?chipV(g,t.chip):0);return A(tv+.25*left(g)*(p.tube>5?1:.3)>wStart(g)?'tube':'pot');}
      case'pick':return A([...q.opts].sort((a,b)=>chipW(b)-chipW(a))[0]);
      case'boost':return A(g.cfg.tubes||left(g)>=2?q.max:0);
      // The start move is nearly always worth more. A ruby wins only when it pays for the flask late in the game, or the start cannot move.
      case'prize':{const r=p.rubies+(TRACK[score(p)].ruby?1:0);return A(p.start>=52&&!g.cfg.tubes||r===1&&!p.flask&&left(g)>0&&left(g)<3?'ruby':'start');}
      case'trade':return A(isFinal(g)?q.max:q.max>=2||left(g)<=2?q.max:0);
      case'upgrade':{const o=q.opts.map((x,j)=>[chipW(x[1])-chipW(x[0]),j]).filter(([,j])=>g.supply[q.opts[j][1]]>0).sort((a,b)=>b[0]-a[0])[0];return A(o?o[1]:null);}
      case'next':{const o=q.opts.filter(c=>c[0]!=='w').sort((a,b)=>val(b)-val(a)||chipV(g,b)-chipV(g,a));return A(o[0]??null);}
      case'pay':return A(worth(g,p,Math.min(52,p.pos+3),p.boom)-worth(g,p,p.pos,p.boom)>wGem(g));
      case'back':{const o=q.opts.filter(c=>val(c)>1).sort((a,b)=>val(b)-val(a));return A(p.st==='draw'?o[0]??null:null);}
      case'hold':return A(Math.max(0,q.chips.findIndex(c=>c[0]!=='w')));
      case'spend':return A(shop(g,p,lv,rand,q.coins,2));
      case'fizzle':return A(L?q.pts<q.coins*(L.fizzle[roundNo(g)]??.2)?'shop':'points':Array.isArray(lv.fizzle)?now(g,lv.fizzle):q.pts>=q.coins*wCoin(g)?'points':'shop');
    }}
  // Bots never put a saved red (red 2) back mid-round: drawing it again only saves it again, so it can move no further and makes no other draw safer.
  if(g.phase==='draw'){
    if(p.st!=='draw'||p.ready)return null;
    const u=useNow(g,p);if(u>=0)return{t:'use',i:u};
    if(!p.bag.length||p.pos>=52&&!g.cfg.overflow)return{t:'stop'};
    if(p.hold?.length)return{t:'draw'}; // the held white will fizzle this pot anyway, so go as far as possible
    const r=p.shield>0?0:fizzleChance(g,p);
    const brave=STYLES[lv.style].bravery,f=lv.flask;
    if(L&&lv.brain)load();
    if(L)return{t:r===0?'draw':lv.closer&&canClose(g,p)?closer(g,p,brave*.05).best:lv.brain&&knowsDraw(g,p)?brainDraw(g,i,planDraw(g,p,L,brave)):planDraw(g,p,L,brave)};
    if(canFlask(g,p)){const w=val(lastPlaced(p)),h=heat(g,p),L=limit(g,p),round=9-left(g);
      if(f==='early'?r>.18&&(w>=2||h>=L)&&(w>=2||r>.3):r>0&&w>=f.white&&round>=(f.big&&w>=3?f.big:f.from))return{t:'flask'};}
    if(lv.stop!=='odds')return{t:r<=lv.stop+brave*.1?'draw':'stop'};
    return{t:r===0||drawGain(g,p,rivalry(g,p,lv.watches))>-now(g,lv.bravery)-brave?'draw':'stop'};
  }
  // A style is a taste in shopping, so only the plain Expert shops with its net.
  if(g.phase==='shop'&&!p.cart)return{t:'buy',cart:lv.brain&&lv.style==='balanced'&&knowsShop(g)?brainShop(g,i,shop(g,p,lv,rand)):shop(g,p,lv,rand)};
  if(g.phase==='gems'&&!p.rdone){const s={r:p.rubies,flask:p.flask,tube:p.tube,start:p.start},plan=[];for(let k=0;k<20;k++){const m=gemMoves(g,p,s);if(!m.length)break;
      const plan1=Array.isArray(lv.rubies)?now(g,lv.rubies):'mixed',tube=()=>{const t=TUBES[s.tube+1];return m.includes('tube')&&(t.pts||(t.chip?chipV(g,t.chip):1))+(s.tube>5?.25*left(g):0)>wStart(g);};
      let x=null;if(isFinal(g))x=m.includes('tube')&&(TUBES[s.tube+1].pts||0)>1?'tube':null;
      else if(plan1==='mixed'){if(m.includes('flask')&&(left(g)<3||s.r>=4||lv.rubies==='flask sooner'&&left(g)<6))x='flask';else if(left(g)>1||m.includes('tube'))x=tube()?'tube':'pot';}
      else if(plan1==='flask'&&m.includes('flask'))x='flask';else if(tube())x='tube';else if(plan1==='start')x='pot';
      if(!m.includes(x))x=null;
      if(!x)break;plan.push(x);s.r-=2;if(x==='flask')s.flask=true;if(x==='pot')s.start++;if(x==='tube'){s.tube++;if(TUBES[s.tube].ruby)s.r++;}}
    return{t:'gems',plan};}
  return null;
}
