// The extra chip versions, locoweed, big pumpkins, the overflow bowl and 5 players.
import test from 'node:test';import A from 'node:assert/strict';
import * as E from '../src/engine.js';import {TRACK,SUPPLY,BOOKS,TWISTS,VERSIONS,EXTRAS,supplyFor} from '../src/data.js';
import {decide,LEVELS} from '../src/bots.js';import {soundGame} from '../src/room.js';
const mk=(books={},o={})=>E.newGame({seed:7,events:false,players:Array.from({length:o.n||3},(_,i)=>({name:'P'+i})),...o,books});
const D=(g,i)=>{const r=E.act(g,i,{t:'draw'});A.ok(r.ok,r.err);},S=(g,i)=>{const r=E.act(g,i,{t:'stop'});A.ok(r.ok,r.err);};
const answer=(g,i,v)=>E.act(g,i,{t:'answer',id:g.players[i].asks[0]?.id,v});
const N=(g,i,k,v)=>{A.equal(g.players[i].asks[0]?.k,k);const r=answer(g,i,v);A.ok(r.ok,r.err);};
const load=(g,i,cs)=>{g.players[i].bag.push(...[...cs].reverse());for(const c of cs)g.supply[c]--;}; // from the supply, so counts still add up
const run=(g,i,cs)=>{load(g,i,cs);cs.forEach(()=>D(g,i));};
const rest=g=>g.players.forEach((p,i)=>{if(p.st==='draw')S(g,i);});
const rep=(g,i,k)=>g.players[i].rep.filter(x=>x.k===k);
const bots=(g,upto,skip=[])=>{for(let k=0;k<500&&!upto(g);k++){const i=E.waitingOn(g).find(i=>!skip.includes(i));if(i===undefined)return;const r=E.act(g,i,decide(g,i,()=>.5));A.ok(r.ok,r.err);}};
const all=g=>{const t={...g.supply};for(const p of g.players)for(const c of[...p.bag,...p.pot.map(x=>x.c),...p.aside,...(p.stash?[p.stash]:[]),...(p.hold||[]),...(p.bowl||[]),...(p.next||[]),...p.asks.filter(q=>q.k==='peek').flatMap(q=>q.chips)])t[c]++;return t;};

test('base supply adds up to 216; 5 players and extras change it, 2 to 4 do not',()=>{const n=s=>Object.values(s).reduce((a,b)=>a+b,0);
  A.equal(n(SUPPLY),216);for(const k of[2,3,4])A.deepEqual(supplyFor(k,{books:{}}),SUPPLY);
  const five=supplyFor(5,{big:true,books:{t:1}});for(const c in SUPPLY)A.ok(five[c]>SUPPLY[c]);A.equal(five.w1,25);A.equal(five.t1,30);A.equal(five.o6,13);
  A.ok(!('o6'in mk().supply)&&!('t1'in mk().supply));});
test('prices of the new versions match the rule photos',()=>{const P=(k,v)=>Object.values(BOOKS[k][v].price).join('/');
  A.deepEqual(['g5','g6','b5','b6','r5','r6','y5','y6','p5','p6','k5','k6','t1','t2','t3','t4','t5','o2'].map(x=>P(x[0],x[1])),['5/9/16','4/8/14','8/15/19','5/10/18','6/11/18','7/11/17','10/14/20','8/12/18','9','16','10','9','8','10','16','10','12','3/22']);
  for(const k in VERSIONS)for(let v=1;v<=VERSIONS[k];v++)if(k!=='t'||v)for(const f of['price','when','short','long','eg'])A.ok(BOOKS[k][v][f],k+v+f);});
test('new options are off by default and black keeps its usual rule',()=>{const g=mk();A.equal(E.book(g,'k'),1);A.equal(E.book(mk({},{n:2}),'k'),2);A.equal(E.book(mk({k:5},{n:2}),'k'),5);A.equal(E.book(mk({k:6}),'k'),6);const l=E.shopList(g).map(x=>x.c);A.ok(!l.includes('o6')&&!l.includes('t1'));});

test('green 5: pick a start chip no bigger than the green, one for each green',()=>{const g=mk({g:5,b:3});run(g,0,['b4','r2','w2','g1','g2']);rest(g);const p=g.players[0];
  A.deepEqual(p.asks.filter(q=>q.k==='next').map(q=>q.max),[1,2]);A.ok(!p.asks[1].opts.includes('b4'));A.ok(!answer(g,0,'r2').ok);
  N(g,0,'next','g1');A.ok(!p.asks[0].opts.includes('g1'));N(g,0,'next','r2');bots(g,g=>g.round===2&&g.phase==='draw');
  A.deepEqual(p.pot.map(x=>x.c),['g1','r2']);A.equal(p.pos,E.base(p)+3);A.deepEqual(p.next,[]);A.deepEqual(all(g),SUPPLY);});
test('green 5: may be refused, asks nothing in the last round, and the start chip uses its power',()=>{let g=mk({g:5});run(g,0,['g1']);rest(g);N(g,0,'next',null);bots(g,g=>g.round===2&&g.phase==='draw');A.equal(g.players[0].pot.length,0);
  g=mk({g:5},{rounds:1});for(const i of[0,1,2])load(g,i,['g1']);for(const i of[0,1,2])D(g,i);rest(g);A.equal(g.phase,'over');
  g=mk({g:5,b:1});run(g,0,['g1','g4']);load(g,0,['b2','o1','o1']);D(g,0);N(g,0,'peek',null);run(g,0,['o1','o1']);S(g,0);rest(g);A.equal(g.players[0].asks.length,0,'greens no longer last');
  g=mk({g:5,b:2});run(g,0,['b2','g4']);rest(g);N(g,0,'next','b2');bots(g,g=>g.round===2&&g.phase==='draw');A.equal(g.players[0].shield,2);});
test('green 5: with the only small chip taken, the second question goes away',()=>{const g=mk({g:5});run(g,0,['g4','g1']);g.players[0].pot[0].c='g4';rest(g);N(g,0,'next','g1');A.ok(!g.players[0].asks.some(q=>q.k==='next'));});
test('green 6: a die roll for each green in the last two, even after a fizzle',()=>{let g=mk({g:6});run(g,1,['r4','r4','r4']);run(g,0,['g1','g4']);rest(g);A.equal(rep(g,0,'die').length,2);A.equal(rep(g,1,'die').length,1);
  g=mk({g:6});run(g,0,['w3','w3','g1','w3']);rest(g);A.ok(g.players[0].boom);A.equal(rep(g,0,'die').length,1);});
test('blue 5: points only with enough pumpkins, whatever their size',()=>{const g=mk({b:5},{big:true});run(g,0,['o1','b2']);const p=g.players[0];A.equal(p.pts,0);run(g,0,['o6','b2']);A.equal(p.pts,2);run(g,0,['b4']);A.equal(p.pts,2);run(g,0,['b1']);A.equal(p.pts,3);});
test('blue 6: a ruby for each white 1 just before it',()=>{const g=mk({b:6}),p=g.players[0];run(g,0,['w1','b1']);A.equal(p.rubies,2);run(g,0,['b1']);A.equal(p.rubies,2);run(g,0,['w1','w2','b2']);A.equal(p.rubies,3);run(g,0,['b4']);A.equal(p.rubies,4);});
test('red 5: moves as far as the best red so far',()=>{const g=mk({r:5});run(g,0,['r1','r4','r1','r2']);A.equal(g.players[0].pos,1+4+4+4);});
test('red 6: hold a chip, use it between draws',()=>{const g=mk({r:6}),p=g.players[0];load(g,0,['r1','g4','o1']);D(g,0);A.deepEqual(p.hold,['g4']);A.equal(p.pos,1);A.ok(!E.act(g,0,{t:'use',i:1}).ok);A.ok(!E.act(g,0,{t:'use'}).ok);A.ok(E.act(g,0,{t:'use',i:0}).ok);A.equal(p.pos,5);A.deepEqual(p.hold,[]);D(g,0);A.equal(p.pos,6);});
test('red 6: held chips must be used after stopping, in the order you choose, and a white can still fizzle you',()=>{
  let g=mk({r:6}),p=g.players[0];load(g,0,['w3','w3','r1','w2']);D(g,0);D(g,0);D(g,0);A.deepEqual(p.hold,['w2']);S(g,0);A.ok(p.boom);A.equal(p.pot.length,4);
  g=mk({r:6});p=g.players[0];load(g,0,['r1','g4','r1','b1','o1']);D(g,0);D(g,0);A.deepEqual(p.hold,['g4','b1']);S(g,0);N(g,0,'hold',1);A.equal(p.asks[0].k,'peek');N(g,0,'peek',0);A.deepEqual(p.pot.map(x=>x.c),['r1','r1','b1','o1','g4']);A.ok(!p.boom);
  g=mk({r:6});p=g.players[0];load(g,0,['r1','g4','w3','w3','w3']);for(let i=0;i<4;i++)D(g,0);A.ok(p.boom);A.equal(p.pot.at(-1).c,'g4');A.deepEqual(p.hold,[]);});
test('red 6: a held white can be taken back with the flask; an empty bag holds nothing',()=>{let g=mk({r:6}),p=g.players[0];load(g,0,['r1','w3']);D(g,0);E.act(g,0,{t:'use',i:0});A.ok(E.act(g,0,{t:'flask'}).ok);A.equal(p.pos,1);
  g=mk({r:6});g.players[0].bag=['r1'];D(g,0);A.deepEqual(g.players[0].hold,[]);});
test('yellow 5: adds a hidden chip and puts it back, with no fizzle risk',()=>{const g=mk({y:5}),p=g.players[0];load(g,0,['w3','w3','y2','w3']);const n=p.bag.length;D(g,0);D(g,0);D(g,0);A.equal(p.pos,6+5);A.equal(p.pot.at(-1).plus,'w3');A.ok(!p.boom);A.equal(p.bag.length,n-3);
  const h=mk({y:5});h.players[0].bag=['y4'];D(h,0);A.equal(h.players[0].pos,4);});
test('yellow 6: 1 ruby for 3 more spaces, once',()=>{const g=mk({y:6}),p=g.players[0];run(g,0,['y1']);A.ok(!answer(g,0,2).ok);N(g,0,'pay',true);A.equal(p.pos,4);A.equal(p.pot[0].at,4);A.equal(p.rubies,0);run(g,0,['y1']);A.equal(p.asks.length,0);p.rubies=1;run(g,0,['y1']);N(g,0,'pay',false);A.equal(p.pos,6);A.equal(p.rubies,1);p.pos=50;run(g,0,['y1']);N(g,0,'pay',true);A.equal(p.pos,52);});
test('purple 5: a second small shop, then the normal one; points in the last round',()=>{let g=mk({p:5}),p=g.players[0];p.pos=30;run(g,0,['p1','p1']);rest(g);const v=TRACK[31].pts+TRACK[32].pts;while(p.asks[0]?.k!=='spend'){A.ok(p.asks.length);answer(g,0,'pot');}A.equal(p.asks[0].coins,v);
  A.ok(!answer(g,0,['g1','g2']).ok);A.ok(!answer(g,0,['g4','b4']).ok);A.ok(!answer(g,0,'x').ok);const s=g.supply.g1;N(g,0,'spend',['g1','o1']);A.equal(g.supply.g1,s-1);A.equal(g.phase,'shop');A.equal(p.cart,null);A.ok(p.coins>0);
  g=mk({p:5});run(g,0,['p1']);rest(g);A.ok(!g.players[0].asks.some(q=>q.k==='spend'),'too few points to buy anything');
  g=mk({p:5},{rounds:1});p=g.players[0];p.pos=30;for(const i of[0,1,2])load(g,i,['p1']);for(const i of[0,1,2])D(g,i);rest(g);A.equal(p.lastRep.find(x=>x.k==='purple').pts,Math.floor(TRACK[31].pts/5));});
test('purple 6: points for the number on the next chip',()=>{const g=mk({p:6,r:1});run(g,0,['o1','p1','r4','p1','p1']);rest(g);A.equal(rep(g,0,'purple')[0].pts,4+1);A.equal(rep(g,1,'purple').length,0);});
test('black 5: bought chips go left, start moves up, rubies come from the left pot and your own last two',()=>{const g=mk({k:5});run(g,1,['k1','g4','g4','k1']);run(g,0,['o1']);rest(g);
  A.equal(rep(g,0,'black')[0].ruby,2);A.equal(rep(g,1,'black')[0].ruby,1);A.equal(rep(g,2,'black').length,0);
  bots(g,g=>g.phase==='shop');g.players.forEach(p=>p.coins=10);const n=g.players[0].bag.length,s=g.players.map(p=>p.start);E.act(g,0,{t:'buy',cart:['k1']});E.act(g,1,{t:'buy',cart:[]});E.act(g,2,{t:'buy',cart:['k1']});
  const k=i=>g.players[i].bag.filter(c=>c==='k1').length;A.equal(g.players[0].bag.length,n+1);A.equal(k(0),1);A.equal(k(1),1);A.equal(g.players[0].start,s[0]+1);A.equal(g.players[2].start,s[2]+1);A.equal(rep(g,1,'gift')[0].from,0);});
test('black 5 with tubes: the free start move asks, and a black from a tube goes left too',()=>{const g=mk({k:5},{tubes:true}),p=g.players[0];p.tube=4;rest(g);bots(g,g=>g.phase==='shop');p.tube=4;p.asks=[];g.players.forEach(p=>{p.coins=10;p.rubies=0;});for(const i of[0,1,2])E.act(g,i,{t:'buy',cart:i?[]:['k1']});
  A.equal(g.phase,'gems');N(g,0,'start','tube');A.equal(p.tube,5);N(g,0,'start','pot');A.equal(g.round,2);A.equal([...g.players[1].bag].filter(c=>c==='k1').length,2);});
test('black 6: furthest moves up, next furthest gets a ruby, ties share, one player can win both',()=>{
  let g=mk({k:6});run(g,0,['g4','k1','g4','k1']);run(g,1,['k1']);rest(g);A.deepEqual(rep(g,0,'black'),[{k:'black',start:1,ruby:1}]);A.equal(rep(g,1,'black').length,0);
  g=mk({k:6});run(g,0,['g4','k1']);run(g,1,['g4','k1']);run(g,2,['g2','k1']);rest(g);A.deepEqual([0,1,2].map(i=>rep(g,i,'black')[0]),[{k:'black',start:1,ruby:0},{k:'black',start:1,ruby:0},{k:'black',start:0,ruby:1}]);
  g=mk({k:6});run(g,0,['k1']);rest(g);A.deepEqual(rep(g,0,'black'),[{k:'black',start:1,ruby:0}]);});

test('big pumpkin: 22 coins, moves 6, counts as one pumpkin, never upgraded',()=>{const g=mk({r:1,p:4},{big:true});run(g,1,['o6']);run(g,0,['o6','r1','p1','p1','p1']);A.equal(g.players[0].pos,6+2+3);A.ok(E.upgrades(g,g.players[0],3).every(([a])=>a[0]!=='o'));
  rest(g);bots(g,g=>g.phase==='shop');g.players.forEach(p=>p.coins=22);A.ok(!E.act(g,0,{t:'buy',cart:['o6','o1']}).ok);A.ok(E.act(g,0,{t:'buy',cart:['o6']}).ok);
  const h=mk();rest(h);bots(h,h=>h.phase==='shop');h.players[0].coins=30;A.ok(!E.act(h,0,{t:'buy',cart:['o6']}).ok);A.ok(!E.act(h,0,{t:'buy',cart:['t1']}).ok);});
test('locoweed 1: rat tails plus 1, at most 4',()=>{for(const[r,m]of[[0,1],[2,3],[3,4],[9,4]]){const g=mk({t:1});g.players[0].rats=r;run(g,0,['t1']);A.equal(g.players[0].pos,m);}});
test('locoweed 2: copies number and power, skips whites, chains, and moves 1 alone',()=>{let g=mk({t:2,b:4});const p=g.players[0];run(g,0,['w1','t1']);A.equal(p.pos,2);A.equal(p.pot[1].as,undefined);p.pos=7;run(g,0,['b2','w1','w1','t1','t1']);A.equal(p.pos,7+2+1+1+2+2);A.equal(p.pts,2+2,'ruby spaces 9 and 13 paid the blue and the first copy');A.equal(p.pot.at(-1).as,'b2');});
test('locoweed 2: counts as the copy when pots are scored, but stays a locoweed chip',()=>{let g=mk({t:2,g:1});run(g,0,['g2','t1']);rest(g);A.equal(rep(g,0,'green')[0].ruby,2);
  g=mk({t:2,k:6});run(g,0,['k1','t1']);rest(g);A.deepEqual(rep(g,0,'black')[0],{k:'black',start:1,ruby:1});
  g=mk({t:2,p:2});run(g,0,['p1','t1']);rest(g);bots(g,g=>g.players[0].asks[0]?.k==='trade',[]);A.equal(g.players[0].asks[0].max,1);
  g=mk({t:2,y:3});run(g,0,['y1','t1','t1','w3','w3','w3']);A.ok(!g.players[0].boom);
  g=mk({t:2,y:2});run(g,0,['y1','t1','g1']);A.equal(g.players[0].pos,1+2+2);
  g=mk({t:2,r:6});load(g,0,['r2','o1','t1','g4']);D(g,0);D(g,0);A.deepEqual(g.players[0].hold,['o1','g4']);A.equal(g.players[0].pos,4);});
test('locoweed 3: one space for each colour, locoweed included, white not',()=>{const g=mk({t:3,r:5});run(g,0,['t1','w1','o1','r1','r1','t1']);A.equal(g.players[0].pos,1+1+1+1+1+3);});
test('locoweed 4: may put a coloured chip back, never a white or itself',()=>{const g=mk({t:4}),p=g.players[0];run(g,0,['t1']);A.equal(p.asks.length,0);run(g,0,['w1','r4','t1']);A.deepEqual(p.asks[0].opts,['t1','r4']);A.ok(!answer(g,0,'w1').ok);const n=p.bag.length;N(g,0,'back','r4');A.equal(p.bag.length,n+1);A.equal(p.pos,7);A.deepEqual(p.pot.map(x=>x.c),['t1','w1','t1']);run(g,0,['t1']);N(g,0,'back',null);});
test('locoweed 5: moves the white total, at least 1',()=>{const g=mk({t:5});run(g,0,['t1','w3','o1','w2','t1']);A.equal(g.players[0].pos,1+3+1+2+5);});

const full=(g,i,at=51)=>{g.players[i].pos=at;run(g,i,['g4']);A.equal(g.players[i].pos,52);};
test('overflow: later chips go in the bowl for half points, rounded down, with no powers',()=>{const g=mk({b:4},{overflow:true}),p=g.players[0];full(g,0);run(g,0,['b4','o1','w2']);A.deepEqual(p.bowl,['b4','o1','w2']);A.equal(p.pts,0);A.equal(p.pot.length,1);A.equal(p.pos,52);A.equal(E.bowlPts(p),3);rest(g);A.equal(rep(g,0,'die').length,1);bots(g,g=>g.phase!=='score');A.deepEqual(rep(g,0,'score')[0],{k:'score',pts:18,bowl:3});
  bots(g,g=>g.round===2);A.deepEqual(p.lastBowl,['b4','o1','w2']);A.deepEqual(all(g),SUPPLY);});
test('overflow: whites in the bowl still fizzle, and the flask can take the last one back',()=>{const g=mk({},{overflow:true}),p=g.players[0];full(g,0);run(g,0,['w3','w3']);A.ok(E.act(g,0,{t:'flask'}).ok);A.deepEqual(p.bowl,['w3']);A.equal(p.pos,52);run(g,0,['w3','w3']);A.ok(p.boom);rest(g);A.equal(p.asks.find(q=>q.k==='fizzle').pts,15+Math.floor(9/2));});
test('overflow: the chip that fills the pot cannot affect later ones, and off means the old way',()=>{let g=mk({y:2},{overflow:true}),p=g.players[0];p.pos=51;run(g,0,['y4']);A.equal(p.dbl,false);
  g=mk({b:1},{overflow:true});p=g.players[0];p.pos=50;run(g,0,['b4']);A.equal(p.asks.length,0);g=mk({r:6},{overflow:true});p=g.players[0];p.pos=51;run(g,0,['r1']);A.deepEqual(p.hold,[]);
  g=mk({r:2},{overflow:true});p=g.players[0];run(g,0,['r4']);full(g,0);S(g,0);N(g,0,'aside',['pot']);A.deepEqual(p.bowl,['r4']);
  g=mk();p=g.players[0];full(g,0);run(g,0,['g4']);A.equal(p.pot.length,2);A.deepEqual(p.bowl,[]);});

test('an upgrade that sold out meanwhile is refused, and a computer player picks another or none',()=>{const g=mk({p:4});for(const i of[0,1])run(g,i,['p1','r1']);g.supply.r2=1;rest(g);N(g,0,'upgrade',0);A.ok(!answer(g,1,0).ok);A.equal(decide(g,1).v,null);A.ok(answer(g,1,null).ok);});
test('a saved game from before these options still loads and finishes',()=>{for(let s=0;s<60;s++){let g=E.newGame({seed:s,rounds:9,books:{g:1+s%4,b:1+s%3,r:1+s%4,y:1+s%4,p:1+s%4},tubes:s%2>0,players:[0,1,2].map(i=>({name:'B'+i,bot:'typical'}))});bots(g,g=>g.n>s*4);
  delete g.cfg.big;delete g.cfg.overflow;for(const p of g.players)for(const k of['hold','bowl','next','lastBowl'])delete p[k];g=JSON.parse(JSON.stringify(g));A.ok(soundGame(g));for(let k=0;g.phase!=='over';k++){A.ok(k<6000);const w=E.waitingOn(g),i=w[k%w.length];A.ok(E.act(g,i,decide(g,i)).ok);A.ok(soundGame(g));}A.deepEqual(all(g),SUPPLY);}});
test('the safety check refuses bad new values',()=>{const g=mk({t:2,k:5},{big:true,overflow:true,n:5});A.ok(soundGame(g));for(const f of[g=>g.cfg.books.t=6,g=>g.cfg.books.k=3,g=>g.cfg.big='yes',g=>g.cfg.books.g=7,g=>g.players[0].bowl=['o9'],g=>g.players[0].hold='w1',g=>g.players[0].next=[1],g=>g.players[0].pot=[{c:'t1',at:1,from:0,as:'zz'}],g=>g.players.push({...g.players[0],id:5})]){const h=structuredClone(g);f(h);A.ok(!soundGame(h),String(f));}});
const R=n=>Math.floor(Math.random()*n),pickCfg=()=>{const b={};for(const k of'gbryp')b[k]=1+R(6);b.t=R(6);if(R(3))b.k=[5,6][R(2)];
  return{seed:R(2**32),rounds:[1,3,6,9,12][R(5)],books:b,tubes:R(2)>0,events:R(3)>0,big:R(2)>0,overflow:R(2)>0,twists:Object.fromEntries(Object.keys(TWISTS).filter(()=>!R(4)).map(t=>[t,true])),players:Array.from({length:2+R(4)},(_,i)=>({name:'B'+i,bot:Object.keys(LEVELS)[R(4)]}))};};
test('bots never react to hidden bag order with the new options',()=>{let seen=0;for(let s=0;s<120;s++){const g=E.newGame(pickCfg());for(let k=0;g.phase!=='over';k++){const w=E.waitingOn(g),i=w[k%w.length],h=structuredClone(g);for(const p of h.players)p.bag.reverse();h.seed=1;const a=decide(g,i,()=>.4);A.deepEqual(decide(h,i,()=>.4),a);A.ok(E.act(g,i,a).ok);seen++;}}A.ok(seen>9000);});
test('3000 random games over every option: no chip lost, every state safe',()=>{const asked={},used={};for(let n=0;n<3000;n++){const o=pickCfg(),g=E.newGame(o),want=supplyFor(o.players.length,o);let k=0;
  while(g.phase!=='over'){A.ok(k++<9000,'stuck '+JSON.stringify(o));const w=E.waitingOn(g);A.ok(w.length,'nobody to wait for in '+g.phase+JSON.stringify(o));const i=w[R(w.length)],a=decide(g,i);for(const q of g.players[i].asks.slice(0,1))asked[q.k]=1;used[a?.t]=1;
    const r=E.act(g,i,a);A.ok(r.ok,JSON.stringify([a,r,g.phase,o]));A.ok(soundGame(g),'unsafe in '+g.phase+JSON.stringify(o));A.deepEqual(all(g),want);for(const p of g.players)A.ok(p.rubies>=0);}}
  for(const q of['next','pay','back','hold','spend'])A.ok(asked[q],q+' never came up');A.ok(used.use);});

test('prizes say where they came from: green dice, chips from green and purple, tubes after the scores, and what a fizzle took',()=>{
  let g=mk({g:6});run(g,0,['g4']);rest(g);A.deepEqual(rep(g,0,'die').map(r=>r.by),[undefined,'g']);
  g=mk({g:6});run(g,0,['g1']);run(g,1,['r4','r4']);rest(g);A.deepEqual(rep(g,0,'die').map(r=>r.by),['g']);bots(g,g=>g.phase==='shop');A.ok(!E.act(g,0,{t:'roll'}).ok,'a green die is not the bonus die');A.ok(E.act(g,1,{t:'roll'}).ok);
  g=mk({},{tubes:true});g.players[0].rubies=4;run(g,0,['o1']);rest(g);bots(g,g=>g.phase==='gems');const a=rep(g,0,'tube').length;A.ok(rep(g,0,'tube').every(r=>!r.late));A.ok(E.act(g,0,{t:'gems',plan:['tube']}).ok);const L=g.round>1?g.players[0].lastRep:g.players[0].rep;A.deepEqual(L.filter(r=>r.k==='tube').slice(a).map(r=>r.late),[1]);
  g=mk({});run(g,0,['w3','w3','w3']);rest(g);while(g.players[0].asks[0]?.k!=='fizzle')bots(g,g=>g.players[0].asks[0]?.k==='fizzle');A.ok(E.act(g,0,{t:'answer',id:g.players[0].asks[0].id,v:'shop'}).ok);bots(g,g=>g.phase==='shop');A.equal(rep(g,0,'score')[0].took,'shop');A.equal(rep(g,1,'score')[0].took,undefined);});
