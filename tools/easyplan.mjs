// Plays the plan on the Tips page (src/easyplan.js) and nothing else, against 3 Medium players, and says how often it wins. An even share is 25.
// node tools/easyplan.mjs [games]            check the plan for every Set, next to Expert
// node tools/easyplan.mjs find <set> <mins>  try small changes to that Set's shopping lists and keep the ones that win more
import * as E from '../src/engine.js';import {decide} from '../src/bots.js';import {TRACK} from '../src/data.js';import {EASY} from '../src/easyplan.js';
const part=r=>r<=3?0:r<=6?1:2;
// The parts of the plan that never changed what it won enough to print a number for: at most 2 black chips, shop after a fizzle up to round 6, and when to use the flask.
const MAXK=2,SHOP=6,FLASK=7;
function easy(g,i,buy){const p=g.players[i],q=p.asks[0],r=g.round,hard=()=>decide(g,i,()=>.5,'hard');
  if(q)return q.k==='fizzle'?{t:'answer',id:q.id,v:r<=SHOP?'shop':'points'}:hard();
  if(g.phase==='draw'){if(p.st!=='draw'||p.ready)return null;const m=hard();if(m.t==='use')return m;if(!p.bag.length||p.pos>=52&&!g.cfg.overflow)return{t:'stop'};if(p.hold?.length)return{t:'draw'};
    const f=p.shield>0?0:E.fizzleChance(g,p);if(!f)return{t:'draw'};
    if(E.canFlask(g,p)&&(r===9?f>=.01:r>=FLASK&&f>=.05&&+E.lastPlaced(p)[1]>=2))return{t:'flask'};
    if(r===9){const end=q=>{const c=Math.floor(TRACK[E.score(q)].coins/5);return q.pts+(q.boom?Math.max(E.potPts(q),c):E.potPts(q)+c);},best=Math.max(...g.players.filter(q=>q!==p).map(q=>end(q)+(q.st==='draw'?2:0)));return{t:f<=(end(p)>best?.1:EASY.behind)?'draw':'stop'};}
    const n=part(r),far=E.score(p)>=EASY.goal[n];return{t:f<=(!far?EASY.before[n]:TRACK[E.score(p)].ruby?.15:EASY.after[n])?'draw':'stop'};}
  if(g.phase==='shop'){let m=p.coins;const c=[],S=Object.fromEntries(E.shopList(g).filter(x=>x.open&&x.left>0).map(x=>[x.c,x.price]));
    for(const x of[...buy[part(r)],'o1']){if(x==='k1'&&[...p.bag,...p.pot.map(y=>y.c)].filter(y=>y==='k1').length>=MAXK)continue;if(c.length<2&&S[x]<=m&&!c.some(y=>y[0]===x[0])){c.push(x);m-=S[x];}}return{t:'buy',cart:c};}
  return hard();}
function rate(who,set,N,from){let w=0;const each=[];for(let s=from;s<from+N;s++){let x=s*77+set;const rand=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/2**32;},A=s%4;
  const g=E.newGame({seed:s*37+set,events:false,overflow:true,big:set>4,books:{g:set,b:set,r:set,y:set,p:set,...(set>4?{k:set,t:set-4}:{})},players:[0,1,2,3].map(i=>({name:'p'+i,bot:i===A&&typeof who==='string'?who:'medium'}))});
  while(g.phase!=='over'){const i=E.waitingOn(g)[0],q=E.act(g,i,i===A&&typeof who!=='string'?easy(g,i,who):decide(g,i,rand));if(!q.ok)throw Error(q.err);}
  const v=g.winners.includes(A)?1/g.winners.length:0;w+=v;each.push(v);}return{w:100*w/N,each};}
const [a,set,mins]=process.argv.slice(2);
if(a!=='find')for(const s of[1,2,3,4,5,6]){const N=+a||2000;console.log(`Set ${s}: easy plan ${rate(EASY.buy[s],s,N,9e6).w.toFixed(1)}, Expert ${rate('ace',s,Math.ceil(N/4),9e6).w.toFixed(1)}`);}
else{let z=set*991+7,P=EASY.buy[set],from=4e5;const R=n=>{z=(Math.imul(z,1664525)+1013904223)>>>0;return Math.floor(z/2**32*n);},all=['o1','k1','g1','g2','g4','b1','b2','b4','r1','r2','r4','y1','y2','y4','p1',...(set>4?['t1','o6']:[])],end=Date.now()+(+mins||10)*6e4;
  while(Date.now()<end){const Q=structuredClone(P),L=Q[R(3)],op=R(4),j=R(L.length);if(!op&&L.length>1)L.splice(j,1);else if(op===1&&L.length<5)L.splice(j,0,all[R(all.length)]);else if(op===2){const m=R(L.length);[L[j],L[m]]=[L[m],L[j]];}else L[j]=all[R(all.length)];
    if(new Set(L).size<L.length||JSON.stringify(P)===JSON.stringify(Q))continue;let n=0,s=0,ss=0,ok=false;
    for(const m of[600,1200,2400]){const a=rate(P,+set,m,from),b=rate(Q,+set,m,from);from+=m;a.each.forEach((v,i)=>{const d=b.each[i]-v;s+=d;ss+=d*d;n++;});const d=s/n,se=Math.sqrt(ss)/n;if(d<se*.3)break;if(d>2.6*se||m===2400&&d>1.6*se){ok=true;break;}}
    if(ok){P=Q;console.log(JSON.stringify(P));}}
  console.log('final',rate(P,+set,8000,9e6).w.toFixed(1),JSON.stringify(P));}
