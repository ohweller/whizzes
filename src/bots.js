// The engine that plays the computer players in botbook.js. They use only what a person at the table could know:
// what everyone has bought, but never the order of a bag.
import {TRACK,BOOKS,UNLOCK,TUBES} from './data.js';
import {LEVEL_BLOCKS,STYLE_BLOCKS,OLD_NAMES,DEFAULT} from './botbook.js';import {VALUES,BLACKS,BLACKS_ALONE} from './buyvalues.js';
import {book,moveOf,wouldFizzle,fizzleChance,score,canFlask,shopList,maxBuy,gemMoves,isFinal,heat,limit,has,val,acts,actsAs,bowlPts,spilling,lastPlaced,potsHidden} from './engine.js';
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
export function drawGain(g,p,extra=()=>0){ // average change in worth from one more draw, with every chip left in the bag equally likely
  const n=p.bag.length;if(!n)return -1;const stay=worth(g,p,p.pos,false)+endBonus(g,p)+extra(p.pos,false);let s=0;
  const cnt={};for(const c of p.bag)cnt[c]=(cnt[c]||0)+1;
  for(const c of Object.keys(cnt).sort()){const b=wouldFizzle(g,p,c)&&!(p.shield>0);const spill=spilling(g,p),e=actsAs(g,p,c),k=e[0],bk=book(g,k);
    const pos=Math.min(52,p.pos+moveOf(g,p,c)+(!spill&&k==='y'&&bk===5?Math.round(avg(p)):0));
    let v=worth(g,p,pos,b,spill?bowlPts(p)+val(c)/2:undefined)+endBonus(g,p,c);if(!b&&!spill){if(k==='k')v+=.8;if(k==='p')v+=bk===6?1.5:.7;if(k==='t'&&bk===4)v+=.3;if(k==='r'&&bk===6)v+=1;if(k==='b'&&bk===5&&p.pot.filter(x=>acts(x)[0]==='o').length>=val(e))v+=val(e);if(k==='b'&&bk===6)v+=wGem(g)*p.pot.slice(-val(e)).filter(x=>x.c==='w1').length;if(k==='b'&&book(g,'b')===1)v+=.5*val(e);if(k==='y')v+=.8;
      if(k==='b'&&book(g,'b')===3&&TRACK[pos].ruby)v+=wGem(g);if(k==='b'&&book(g,'b')===4&&TRACK[pos].ruby)v+=val(e);if(k==='r'&&book(g,'r')===2)v+=val(c)*.6;}
    s+=(v+extra(pos,b))*cnt[c];}
  return s/n-stay;}
const chipV=(g,c)=>{ // rough worth of owning a chip, by rule version
  const k=c[0],v=val(c),b=book(g,k),L=left(g);
  const B={o:{1:.75,2:v===6?6.6:.75},k:{1:1.9,2:2.1,5:2.5,6:2.3},g:{1:.9+.62*v,2:1+.8*v,3:.6+.85*v,4:.8+.68*v,5:.7+.7*v,6:1.1+.62*v},b:{1:.5+1.15*v,2:.7+.95*v,3:1+.72*v,4:.6+.95*v,5:.4+.95*v,6:1+.8*v},r:{1:.4+1.0*v,2:.9+.8*v,3:.7+.95*v,4:1.1+.85*v,5:.8+.88*v,6:.9+.85*v},y:{1:1.7+.8*v,2:1.6+.75*v,3:1.7+.75*v,4:1.6+.8*v,5:2.3+.8*v,6:1.7+.8*v},p:{1:1.9,2:2.6,3:1.8,4:2,5:2.1,6:3.7},t:{1:2.1,2:2.8,3:4.2,4:2.2,5:3.8}}[k][b];
  return (B+.25)*(.35+.11*L);};
// Every basket the player could buy. The list is already limited to chips on sale, so only colours and coins need checking.
function baskets(g,p,money=p.coins,most=maxBuy(g)){const l=shopList(g).filter(x=>x.open&&x.left&&x.price<=money),r=[[]];
  const go=(i,basket,coins)=>{for(let j=i;j<l.length;j++){const{c,price}=l[j];if(price>coins||basket.some(x=>x[0]===c[0]))continue;const n=[...basket,c];r.push(n);if(n.length<most)go(j+1,n,coins-price);}};
  go(0,[],money);return r;}
// ---- watching the rivals
const ownBag=p=>[...p.bag,...(p.stash?[p.stash]:[]),...p.pot.map(x=>x.c),...p.aside,...(p.bowl||[]),...(p.hold||[]),...(p.next||[])],count=(p,k)=>ownBag(p).filter(c=>c[0]===k).length;
// My blacks against each neighbour's: 0 behind both, 1 level with one, 2 ahead of one, 3 level with both, 4 ahead of one and level with one, 5 ahead of both.
function blackKeeps(g,p){const P=g.players,n=P.length,m=count(p,'k'),q=[1,n-1].map(d=>count(P[(p.id+d)%n],'k')),a=q.filter(x=>m>x).length,e=q.filter(x=>m===x).length;
  return BLACKS[n===2?'two':'more'][Math.min(2,m)][a===2?5:a?(e?4:2):e===2?3:e];}
// What a space is worth on top of its own points, because of where the rivals are: the bonus die, and first place in the last round.
function rivalry(g,p,w){
  if(!w.bonusDie&&!w.lastRound||potsHidden(g))return;
  const R=g.players.filter(q=>q!==p),fin=x=>x>9?1:1/(1+Math.exp(-x)),coins=T=>isFinal(g)?Math.floor(T.coins/5):0;
  let top=0,open=1,best=-99;for(const q of R){const T=TRACK[score(q)],busy=q.st==='draw';if(!q.boom){top=Math.max(top,q.pos);if(busy)open*=.4;}
    best=Math.max(best,q.pts+q.rubies/2+(q.boom?Math.max(T.pts,coins(T)):T.pts+coins(T))+(busy?1.5:0));}
  return(pos,boom)=>{const T=TRACK[Math.min(53,pos+1)];let v=!boom&&pos>=top?(w.bonusDie||0)*open:0;
    if(isFinal(g)&&w.lastRound)v+=w.lastRound*fin((p.pts+p.rubies/2+(boom?Math.max(T.pts,coins(T)):T.pts+coins(T))-best)/1.5);return v;};}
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
function shop(g,p,lv,rand,money,most){const b=baskets(g,p,money,most),want=wants(g,p,lv),worthOf={};let bv=-1,bc=[];for(const x of shopList(g))worthOf[x.c]=want(x.c);for(const c of b){const v=c.reduce((a,x)=>a+worthOf[x]*(1+lv.slips*(rand()-.5)),0);if(v>bv){bv=v;bc=c;}}return bc;}
// A held chip is best used at once, while the flask can still take back a white. One that would fizzle waits: it has to be used in the end anyway.
const useNow=(g,p)=>(p.hold||[]).findIndex(c=>!wouldFizzle(g,p,c));
export function decide(g,i,rand=Math.random,level){
  const p=g.players[i],lv=levelOf(level||p.bot),q=p.asks[0];
  if(q){const A=v=>({t:'answer',id:q.id,v});
    switch(q.k){
      case'event':{const o=q.opts;if(q.ev==='bets')return A(String(Math.max(0,Math.min(o.length-1,Math.round(g.players.length*.3+rand()-.5)))));if(o.includes('spaces'))return A(left(g)>0&&p.rubies%2?'ruby':'spaces');if(o.includes('oranges'))return A(isFinal(g)||p.rubies%2?'ruby':'oranges');if(o.includes('clean'))return A(left(g)>=3?'clean':'no');return A(['b1','r1'].find(c=>o.includes(c)&&g.supply[c]>0)||'no');}
      case'peek':{let best=null,bv=0;q.chips.forEach((c,j)=>{const f=wouldFizzle(g,p,c);if(f)return;let v=moveOf(g,p,c)-(c[0]==='w'?val(c)*1.6:0)+(c[0]!=='w'?1:0);if(v>bv){bv=v;best=j;}});return A(best);}
      case'putback':return A(true);
      case'aside':return A(q.chips.map(()=>'pot'));
      case'start':{const t=TUBES[p.tube+1];const tv=!t?-1:t.pts||(t.ruby?wGem(g):t.chip?chipV(g,t.chip):0);return A(tv+.25*left(g)*(p.tube>5?1:.3)>wStart(g)?'tube':'pot');}
      case'pick':return A([...q.opts].sort((a,b)=>chipV(g,b)-chipV(g,a))[0]);
      case'boost':return A(g.cfg.tubes||left(g)>=2?q.max:0);
      // The start move is nearly always worth more. A ruby wins only when it pays for the flask late in the game, or the start cannot move.
      case'prize':{const r=p.rubies+(TRACK[score(p)].ruby?1:0);return A(p.start>=52&&!g.cfg.tubes||r===1&&!p.flask&&left(g)>0&&left(g)<3?'ruby':'start');}
      case'trade':return A(isFinal(g)?q.max:q.max>=2||left(g)<=2?q.max:0);
      case'upgrade':{const o=q.opts.map((x,j)=>[chipV(g,x[1])-chipV(g,x[0]),j]).filter(([,j])=>g.supply[q.opts[j][1]]>0).sort((a,b)=>b[0]-a[0])[0];return A(o?o[1]:null);}
      case'next':{const o=q.opts.filter(c=>c[0]!=='w').sort((a,b)=>val(b)-val(a)||chipV(g,b)-chipV(g,a));return A(o[0]??null);}
      case'pay':return A(worth(g,p,Math.min(52,p.pos+3),p.boom)-worth(g,p,p.pos,p.boom)>wGem(g));
      case'back':{const o=q.opts.filter(c=>val(c)>1).sort((a,b)=>val(b)-val(a));return A(p.st==='draw'?o[0]??null:null);}
      case'hold':return A(Math.max(0,q.chips.findIndex(c=>c[0]!=='w')));
      case'spend':return A(shop(g,p,lv,rand,q.coins,2));
      case'fizzle':return A(Array.isArray(lv.fizzle)?now(g,lv.fizzle):q.pts>=q.coins*wCoin(g)?'points':'shop');
    }}
  // Bots never put a saved red (red 2) back mid-round: drawing it again only saves it again, so it can move no further and makes no other draw safer.
  if(g.phase==='draw'){
    if(p.st!=='draw'||p.ready)return null;
    const u=useNow(g,p);if(u>=0)return{t:'use',i:u};
    if(!p.bag.length||p.pos>=52&&!g.cfg.overflow)return{t:'stop'};
    if(p.hold?.length)return{t:'draw'}; // the held white will fizzle this pot anyway, so go as far as possible
    const r=p.shield>0?0:fizzleChance(g,p);
    const brave=STYLES[lv.style].bravery,f=lv.flask;
    if(canFlask(g,p)){const w=val(lastPlaced(p)),h=heat(g,p),L=limit(g,p),round=9-left(g);
      if(f==='early'?r>.18&&(w>=2||h>=L)&&(w>=2||r>.3):r>0&&w>=f.white&&round>=(f.big&&w>=3?f.big:f.from))return{t:'flask'};}
    if(lv.stop!=='odds')return{t:r<=lv.stop+brave*.1?'draw':'stop'};
    return{t:r===0||drawGain(g,p,rivalry(g,p,lv.watches))>-now(g,lv.bravery)-brave?'draw':'stop'};
  }
  if(g.phase==='shop'&&!p.cart)return{t:'buy',cart:shop(g,p,lv,rand)};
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
