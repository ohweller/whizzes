import test from 'node:test';import A from 'node:assert/strict';
import * as E from '../src/engine.js';import {TRACK,SUPPLY,EVENTS,TAILS} from '../src/data.js';import {decide,LEVELS} from '../src/bots.js';
const mk=(o={})=>E.newGame({seed:7,events:false,players:Array.from({length:o.n||3},(_,i)=>({name:'P'+i})),...o});
// set the next chips to be drawn
const load=(g,i,cs)=>{const p=g.players[i];p.bag=[...p.bag,...[...cs].reverse()];};
const D=(g,i)=>{const r=E.act(g,i,{t:'draw'});A.ok(r.ok,r.err);};const S=(g,i)=>{const r=E.act(g,i,{t:'stop'});A.ok(r.ok,r.err);};
const N=(g,i,v)=>{const q=g.players[i].asks[0];A.ok(q,'expected a question');const r=E.act(g,i,{t:'answer',id:q.id,v});A.ok(r.ok,r.err);};
const run=(g,i,cs)=>{load(g,i,cs);cs.forEach(()=>D(g,i));};
const rest=(g,not=[])=>g.players.forEach((p,i)=>{if(!not.includes(i)&&p.st==='draw')S(g,i);});
const rep=(g,i,k)=>g.players[i].rep.filter(x=>x.k===k);
test('start: bag, ruby, flask, supply',()=>{const g=mk();const p=g.players[0];A.equal(p.bag.length,9);A.equal(p.rubies,1);A.ok(p.flask);A.equal(g.supply.w1,20-12);A.equal(g.phase,'draw');});
test('chips move their value; score is the next space',()=>{const g=mk();run(g,0,['o1','g4']);A.equal(g.players[0].pos,5);A.equal(E.score(g.players[0]),6);});
test('7 is safe, 8 fizzles, chip still placed',()=>{const g=mk();run(g,0,['w3','w3','w1']);A.equal(g.players[0].boom,false);run(g,0,['w1']);const p=g.players[0];A.ok(p.boom);A.equal(p.pos,8);A.equal(p.st,'out');A.ok(!E.act(g,0,{t:'draw'}).ok);});
test('flask: only last white, once, not after a fizzle',()=>{const g=mk();run(g,0,['w3','o1']);A.ok(!E.act(g,0,{t:'flask'}).ok);run(g,0,['w2']);A.ok(E.act(g,0,{t:'flask'}).ok);A.equal(g.players[0].pos,4);A.equal(E.whiteSum(g.players[0]),3);run(g,0,['w1']);A.ok(!E.act(g,0,{t:'flask'}).ok);
  const h=mk();run(h,0,['w3','w3','w3']);A.ok(!E.act(h,0,{t:'flask'}).ok);});
test('fizzle: no die, still ruby, points or shop',()=>{const g=mk();run(g,0,['w3','w3','w2']);rest(g);const p=g.players[0];A.equal(p.asks[0].k,'fizzle');A.equal(rep(g,0,'die').length,0);A.equal(p.rubies,2);const b=p.pts;N(g,0,'points');A.equal(p.pts,b+TRACK[9].pts);A.deepEqual(p.cart,[]);
  const h=mk();run(h,0,['w3','w3','w2']);rest(h);N(h,0,'shop');A.equal(h.players[0].pts,0);A.equal(h.players[0].coins,9);});
test('bonus die: furthest safe pot, ties all roll',()=>{const g=mk();run(g,0,['o1','o1']);run(g,1,['g2']);rest(g);A.equal(rep(g,0,'die').length,1);A.equal(rep(g,1,'die').length,1);A.equal(rep(g,2,'die').length,0);});
test('rat tails and head start',()=>{A.equal(TAILS.size,23);A.equal(E.tailsBetween(19,20),0);A.equal(E.tailsBetween(17,20),1);A.equal(E.tailsBetween(16,20),2);A.equal(E.tailsBetween(48,52),2);A.equal(E.tailsBetween(0,50),23);});
const toShop=(g,coins)=>{rest(g);while(g.players.some(p=>p.asks.length))g.players.forEach((p,i)=>{if(p.asks.length)E.act(g,i,decide(g,i));});g.players.forEach(p=>p.coins=coins);};
test('shop: limits, colours, unlock rounds, prices',()=>{const g=mk();run(g,0,['o1']);toShop(g,30);const b=c=>E.act(g,0,{t:'buy',cart:c});A.ok(!b(['g1','g2']).ok);A.ok(!b(['g1','b1','r1']).ok);A.ok(!b(['y1']).ok);A.ok(!b(['p1']).ok);A.ok(!b(['b4','r4']).ok);A.ok(!b(['w1']).ok);A.ok(b(['g4','r4']).ok);A.ok(E.act(g,0,{t:'unbuy'}).ok);A.ok(b(['g4','r4']).ok);A.equal(g.supply.g4,13);});
test('scarce chip goes to the earlier seat, the other rechooses',()=>{const g=mk();toShop(g,10);g.supply.k1=1;g.players.forEach((_,i)=>E.act(g,i,{t:'buy',cart:i<2?['k1']:[]}));A.equal(g.players[1].cart,null);A.equal(g.players[1].short,'k1');A.ok(g.players[0].bag.includes('k1'));E.act(g,1,{t:'buy',cart:[]});A.notEqual(g.phase,'shop');});
test('rubies: start and flask cost 2',()=>{const g=mk();g.players[0].rubies=5;g.players[0].flask=false;toShop(g,0);const r0=g.players[0].rubies;g.players.forEach((_,i)=>E.act(g,i,{t:'buy',cart:[]}));A.equal(g.phase,'gems');const s=g.players[0].start;A.ok(!E.act(g,0,{t:'gems',plan:['flask','flask']}).ok);A.ok(E.act(g,0,{t:'gems',plan:['flask','pot']}).ok);A.equal(g.players[0].start,s+1);A.ok(g.players[0].flask);A.equal(g.players[0].rubies,r0-4);});
const B=(k,v,o={})=>mk({books:{[k]:v},...o});
test('blue 1 peek',()=>{const g=B('b',1);load(g,0,['b2','o1','g4']);D(g,0);A.equal(g.players[0].asks[0].chips.length,2);A.ok(!E.act(g,0,{t:'draw'}).ok);N(g,0,1);A.equal(g.players[0].pos,6);A.ok(g.players[0].bag.includes('o1'));});
test('blue 2 shield windows',()=>{const g=B('b',2);run(g,0,['b2','w3','w3']);A.equal(g.players[0].shield,0);const h=B('b',2);run(h,0,['w3','w3','b1','w3']);A.ok(h.players[0].boom&&h.players[0].saved);rest(h);A.equal(h.players[0].mode,'both');A.equal(rep(h,0,'die').length,0);
  const k=B('b',2);run(k,0,['b4','o1','o1','b2']);A.equal(k.players[0].shield,2);const m=B('b',2);run(m,0,['b2','b4']);A.equal(m.players[0].shield,4);const z=B('b',2);run(z,0,['w3','w3','b1','o1','w3']);A.ok(!z.players[0].saved);});
test('blue 3 and 4 on ruby spaces',()=>{let g=B('b',3);run(g,0,['o1','b4']);A.equal(g.players[0].rubies,2);g=B('b',4);run(g,0,['o1','b4']);A.equal(g.players[0].pts,4);});
test('red versions',()=>{let g=B('r',1);run(g,0,['r1']);A.equal(g.players[0].pos,1);run(g,0,['o1','r2']);A.equal(g.players[0].pos,5);run(g,0,['o1','o1','r1']);A.equal(g.players[0].pos,10);
  g=B('r',2);run(g,0,['r4','o1']);A.equal(g.players[0].pos,1);S(g,0);N(g,0,['pot']);A.equal(g.players[0].pos,5);
  g=B('r',2);run(g,0,['r4']);S(g,0);N(g,0,['keep']);A.deepEqual(g.players[0].aside,['r4']);
  g=B('r',3);run(g,0,['w2','r1']);A.equal(g.players[0].pos,5);run(g,0,['r1']);A.equal(g.players[0].pos,6);
  g=B('r',4);run(g,0,['w1','r1','w1','w2']);A.equal(g.players[0].pos,6);A.equal(E.whiteSum(g.players[0]),4);});
test('yellow versions',()=>{let g=B('y',1);run(g,0,['w3','y1']);N(g,0,true);A.equal(E.whiteSum(g.players[0]),0);A.equal(g.players[0].pos,4);g=B('y',1);run(g,0,['w3','o1','y1']);A.equal(g.players[0].asks.length,0);
  g=B('y',2);run(g,0,['y1','g2','o1']);A.equal(g.players[0].pos,6);
  g=B('y',3);run(g,0,['y1','w3','w3','w2']);A.ok(!g.players[0].boom);run(g,0,['y1','y1','w1']);A.ok(!g.players[0].boom);run(g,0,['w1']);A.ok(g.players[0].boom);
  g=B('y',4);run(g,0,['y1','y1','y1','y1']);A.equal(g.players[0].pos,2+3+4+1);});
test('green versions',()=>{let g=B('g',1);run(g,0,['g1','g1','o1']);rest(g);A.equal(rep(g,0,'green')[0].ruby,1);
  g=B('g',2);run(g,0,['g2','g1']);rest(g);A.equal(g.players[0].asks[0].k,'pick');N(g,0,'r1');A.ok(g.players[0].bag.includes('r1'));
  g=B('g',3);run(g,0,['g4','w3','w3','w1']);const x=g.players[0].pos;S(g,0);rest(g);A.equal(g.players[0].pos,x+4);
  g=B('g',4);g.players[0].rubies=3;run(g,0,['g1','g1']);rest(g);A.equal(g.players[0].asks[0].max,2);const s=g.players[0].start;N(g,0,2);A.equal(g.players[0].start,s+2);});
test('purple versions',()=>{let g=B('p',1);run(g,1,['g4','g4']);run(g,0,['p1','p1','p1']);rest(g);N(g,0,'start');A.deepEqual(rep(g,0,'purple')[0],{k:'purple',pts:2,start:1});A.equal(g.players[0].start,1);
  g=B('p',2);run(g,1,['g4','g4']);run(g,0,['p1','p1','p1']);rest(g);const b=g.players[0].pts;N(g,0,3);A.equal(g.players[0].start,2);A.ok(g.players[0].pts>=b+6);A.ok(g.players[0].bag.includes('y4'));A.equal(g.players[0].pot.length,0);
  g=B('p',3);run(g,0,['p1','g4','g4','p1','g4','g4','g4','g4','p1']);rest(g);A.equal(rep(g,0,'purple')[0].pts,1+2);
  g=B('p',4);run(g,0,['p1','p1','p1','r1']);rest(g);A.ok(g.players[0].asks[0].opts.some(o=>o[1]==='r4'));});
test('black with 2 and with 3+ players',()=>{let g=mk({n:2});run(g,0,['k1']);run(g,1,['k1','g4']);rest(g);A.equal(rep(g,0,'black')[0].ruby,0);A.equal(rep(g,1,'black')[0].ruby,0);
  g=mk({n:4});run(g,0,['k1','k1']);run(g,1,['k1']);run(g,3,['k1','k1']);rest(g);A.equal(rep(g,0,'black')[0].ruby,0);A.equal(rep(g,1,'black')[0].ruby,0);A.equal(rep(g,2,'black').length,0);});
test('tubes: choose where each start move goes',()=>{const g=mk({tubes:true,books:{p:1}});run(g,1,['g4','g4']);run(g,0,['p1','p1','p1']);rest(g);for(const p of g.players)while(p.asks.length&&p.id!==0)E.act(g,p.id,decide(g,p.id));N(g,0,'start');N(g,0,'tube');A.equal(g.players[0].tube,1);A.equal(g.players[0].start,0);});
test('pot end is capped at 15 points and 35 coins',()=>{const g=mk();g.players[0].pos=50;run(g,0,['g4']);A.equal(g.players[0].pos,52);A.equal(E.score(g.players[0]),53);});
test('final round reveals together',()=>{const g=mk({rounds:1});D(g,0);A.equal(g.players[0].pot.length,0);D(g,1);A.equal(g.players[0].pot.length,0);S(g,2);A.equal(g.players[0].placed,1);A.equal(g.players[1].placed,1);A.equal(g.players[2].st,'out');});
const play=(o)=>{const g=E.newGame(o);let k=0;while(g.phase!=='over'){A.ok(k++<6000,'stuck '+g.phase);const w=E.waitingOn(g);A.ok(w.length,'nobody to wait for in '+g.phase);const i=w[k%w.length];const a=decide(g,i,Math.random);A.ok(a,'no move');const r=E.act(g,i,a);A.ok(r.ok,JSON.stringify([a,r,g.phase]));
  if(k%7===0){const t={};for(const c in g.supply)t[c]=g.supply[c];for(const p of g.players){for(const c of [...p.bag,...p.pot.map(x=>x.c),...p.aside,...(p.stash?[p.stash]:[]),...p.asks.filter(q=>q.k==='peek').flatMap(q=>q.chips)])t[c]++;A.ok(p.rubies>=0);}A.deepEqual(t,SUPPLY);}}return g;};
test('3000 random full games finish with no lost chips',()=>{const L=Object.keys(LEVELS),R=n=>Math.floor(Math.random()*n);for(let i=0;i<3000;i++){const b={};for(const k of 'gbryp')b[k]=1+R(4);play({seed:R(2**32),rounds:[3,6,9,12][R(4)],books:b,tubes:R(2)===0,events:R(3)>0,twists:{rich:R(4)===0,finale:R(4)===0,together:R(4)===0},players:Array.from({length:2+R(3)},(_,i)=>({name:'B'+i,bot:L[R(4)]}))});}});
test('round 6 adds a white',()=>{const g=play({seed:3,events:false,players:[{name:'a',bot:'careful'},{name:'b',bot:'careful'}]});for(const p of g.players)A.equal(p.bag.filter(c=>c==='w1').length,5);});
test('saved game continues identically (refresh cannot re-roll)',()=>{for(let s=1;s<200;s++){const g=mk({seed:s});D(g,0);const h=JSON.parse(JSON.stringify(g));D(g,0);D(h,0);A.deepEqual(g,h);const a=mk({seed:s}),b=mk({seed:s});D(a,0);D(a,1);D(b,1);D(b,0);A.deepEqual(a.players[0].pot,b.players[0].pot);}});
test('draws are fair (chi-square)',()=>{const n=90000,pos=Array.from({length:9},()=>({}));for(let s=0;s<n/3;s++){const g=E.newGame({seed:(s*2654435761)>>>0,events:false,players:[{name:'a'},{name:'b'},{name:'c'}]});for(const p of g.players)[...p.bag].forEach((c,i)=>pos[i][c]=(pos[i][c]||0)+1);}
  const e={w1:4,w2:2,w3:1,o1:1,g1:1};let worst=0;for(const o of pos){let x=0;for(const c in e){const E0=n*e[c]/9;x+=(o[c]-E0)**2/E0;}worst=Math.max(worst,x);}A.ok(worst<24,'chi '+worst);});

test('shake: same chips, new saved order, fair, only while drawing',()=>{const f={};let moved=0;for(let s=0;s<20000;s++){const g=mk({seed:s*7919});run(g,0,['o1']);const p=g.players[0],b=[...p.bag];A.ok(E.act(g,0,{t:'shake'}).ok);A.deepEqual([...p.bag].sort(),[...b].sort());if(p.bag.join()!==b.join())moved++;const t=p.bag.at(-1);f[t]=(f[t]||0)+1;}
  A.ok(moved>19000);for(const[c,n]of[['w1',4],['w2',2],['w3',1],['o1',1],['g1',1]])A.ok(Math.abs(f[c]/20000-n/9)<.012,c);
  const g=mk();S(g,0);A.ok(!E.act(g,0,{t:'shake'}).ok);});

/* regressions */
const EV=(e,o={})=>{const g=mk(o);g.event=e;return g;};
test('flask gives back a double move and the first-chip bonus',()=>{let g=B('y',2);run(g,0,['y1','w2']);A.equal(g.players[0].pos,5);A.ok(E.act(g,0,{t:'flask'}).ok);run(g,0,['g2']);A.equal(g.players[0].pos,5);
  g=EV('tailwind');run(g,0,['w1']);A.ok(E.act(g,0,{t:'flask'}).ok);A.equal(g.players[0].pos,0);run(g,0,['g2']);A.equal(g.players[0].pos,4);run(g,0,['o1']);A.equal(g.players[0].pos,5);});
test('a saved red placed after stopping is still the next chip',()=>{let g=mk({books:{r:2,y:2}});run(g,0,['r2','y1']);S(g,0);N(g,0,['pot']);A.equal(g.players[0].pos,5);
  g=mk({books:{r:2,y:2}});run(g,0,['r2','r4','y1']);S(g,0);N(g,0,['pot','pot']);A.equal(g.players[0].pos,1+4+4);
  g=EV('tailwind',{books:{r:2}});run(g,0,['r1']);S(g,0);N(g,0,['pot']);A.equal(g.players[0].pos,3);});
test('share the joy pays everyone when every pot fizzles',()=>{const g=EV('crowd');for(const i of [0,1,2])run(g,i,['w3','w3','w3']);for(const i of [0,1,2])A.equal(rep(g,i,'gain').length,1);});
test('two start moves with one tube left',()=>{const g=mk({tubes:true,books:{g:4}});const p=g.players[0];p.rubies=3;p.tube=11;run(g,1,['g4','g4']);run(g,0,['g1','g1']);rest(g);while(g.players[1].asks[0]){const q=g.players[1].asks[0].k;N(g,1,q==='start'?'pot':0);}while(p.asks[0]?.k==='start')N(g,0,'pot');const s=p.start;N(g,0,2);N(g,0,'tube');A.equal(p.tube,12);A.equal(p.start,s+1);A.ok(!p.asks.some(q=>q.k==='start'));});
test('upgraded chip stays in the pot, so pot events still count it',()=>{const g=EV('longpour',{books:{p:4}});run(g,1,['g4','g4','g4','g4']);run(g,0,['p1','r1','o1','o1','o1','o1','o1','o1']);rest(g);while(g.players[0].asks[0].k!=='upgrade')N(g,0,'pot');const s=g.supply.r2;N(g,0,0);A.equal(g.supply.r2,s-1);A.equal(rep(g,0,'event').length,1);});
test('last round fizzle takes the better side, counting events',()=>{for(const ev of ['goggles','pocket'])for(let at=0;at<50;at++){const g=EV(ev,{rounds:1});g.players[0].pos=at;load(g,0,['w3','w3','w3']);while(g.players[0].st==='draw'){D(g,0);for(const i of [1,2])if(g.players[i].st==='draw')S(g,i);}
  const p=g.players[0],T=TRACK[p.lastScore],got=p.lastRep.filter(x=>x.k==='score'||x.k==='coins').reduce((a,x)=>a+x.pts,0);A.equal(got,Math.max(T.pts,ev==='goggles'?Math.floor(T.pts/2)+Math.floor(T.coins/5):Math.floor((T.coins+3)/5)),ev+at);}});
test('sold-out prize is reported, not claimed',()=>{const g=EV('crowd');g.supply.o1=0;run(g,0,['g4']);rest(g);A.equal(rep(g,1,'gain').length,0);A.equal(rep(g,1,'none').length,1);});
test('malformed moves are refused without throwing or changing the game',()=>{const g=mk();for(const a of [null,undefined,1,'draw',{},{t:'answer'},{t:'nope'}]){const b=JSON.stringify(g);A.ok(!E.act(g,0,a).ok);A.equal(JSON.stringify(g),b);}toShop(g,30);for(const c of [null,[null],[{}],[1],['__proto__'],['g9'],['g'],[['g1']]])A.ok(!E.act(g,0,{t:'buy',cart:c}).ok);A.ok(E.act(g,0,{t:'buy',cart:[]}).ok);});
test('bots never react to the hidden bag order',()=>{let seen=0;for(let s=0;s<150;s++){const L=Object.keys(LEVELS),bk={};for(const k of 'gbryp')bk[k]=1+(s*7+k.charCodeAt(0))%4;const g=E.newGame({seed:s*7919+1,rounds:7,books:bk,tubes:s%2===0,players:L.slice(0,3+s%2).map(l=>({name:l,bot:l}))});let k=0;while(g.phase!=='over'&&k++<6000){const w=E.waitingOn(g),i=w[k%w.length];const h=JSON.parse(JSON.stringify(g));for(const p of h.players)p.bag.reverse();h.seed=1;h.rc=h.rc.map(()=>9);const a=decide(g,i,()=>.4),b=decide(h,i,()=>.4);A.deepEqual(b,a);seen++;A.ok(E.act(g,i,a).ok);}}A.ok(seen>9000);});
test('prices match the owner\'s rulebook photos',async()=>{const{BOOKS}=await import('../src/data.js');const P=(k,v)=>Object.values(BOOKS[k][v].price).join('/');
  A.deepEqual([1,2,3,4].map(v=>P('b',v)),['5/10/19','5/10/19','4/8/14','5/10/19']);A.deepEqual([1,2,3,4].map(v=>P('r',v)),['6/10/16','4/8/14','5/9/15','7/11/17']);A.deepEqual([1,2,3,4].map(v=>P('y',v)),['8/12/18','9/13/19','8/12/18','8/12/18']);A.deepEqual([1,2,3,4].map(v=>P('g',v)),['4/8/14','6/11/18','6/11/21','4/8/14']);A.deepEqual([1,2,3,4].map(v=>P('p',v)),['9','12','10','11']);A.equal(P('o',1),'3');A.equal(P('k',1),'10');});
test('yellow set 2 doubles the number, then adds bonuses',()=>{const g=B('y',2,{books:{y:2,r:1}});run(g,0,['o1','y1','r2']);A.equal(g.players[0].pos,1+1+4+1);});
test('two players, no black chips: nobody moves (owner confirmed)',()=>{const g=mk({n:2});run(g,0,['g2']);run(g,1,['g4']);rest(g);for(const i of[0,1]){A.equal(rep(g,i,'black').length,0);}
  const h=mk({n:2});run(h,0,['k1']);run(h,1,['g4']);rest(h);A.equal(rep(h,1,'black').length,0);A.equal(rep(h,0,'black')[0].ruby,1);});
