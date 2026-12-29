import test from 'node:test';import A from 'node:assert/strict';
import * as E from '../src/engine.js';import {decide,LEVELS,STYLES,levelOf,planOf} from '../src/bots.js';import {soundGame} from '../src/room.js';import {BOOKS,TWISTS} from '../src/data.js';
import {LEVEL_BLOCKS,STYLE_BLOCKS,OLD_NAMES,DEFAULT} from '../src/botbook.js';import {VALUES,BLACKS} from '../src/buyvalues.js';import {PLANS} from '../src/plans.js';import {closer,canClose} from '../src/closer.js';
const levels=Object.keys(LEVEL_BLOCKS),styled=levels.flatMap(l=>Object.keys(STYLE_BLOCKS).map(s=>l+':'+s)),every=[...levels,...styled,...Object.keys(OLD_NAMES)];
const fm=h=>{h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);return(h^(h>>>16))>>>0;};
const dice=s=>()=>{s=(s+0x9e3779b9)>>>0;return fm(s)/4294967296;};
const keys=(o,l,at)=>{for(const k of Object.keys(o))A.ok(l.includes(k),at+' has an unknown setting: '+k);for(const k of l)A.ok(k in o,at+' is missing '+k);};
const num=(v,a,b,at)=>A.ok(typeof v==='number'&&v>=a&&v<=b,at+' should be a number from '+a+' to '+b);
const list=(v,ok,at)=>A.ok(Array.isArray(v)&&v.length===9&&v.every(ok),at+' should be a list of 9');
test('every level block is valid',()=>{for(const[k,b]of Object.entries(LEVEL_BLOCKS)){A.match(k,/^[a-z][a-z0-9]*$/);A.ok(b.name&&b.about&&b.name.length<15,k);
  if(b.plan){keys(b,['name','about','plan','slips','rubies',...('brain'in b?['brain']:[]),...('closer'in b?['closer']:[])],k);if('brain'in b)A.equal(b.brain,true);if('closer'in b)A.equal(b.closer,true);A.ok(b.plan in PLANS,k+' plan');num(b.slips,0,2,k);list(b.rubies,x=>['start','flask','save'].includes(x),k+' rubies');continue;}
  keys(b,['name','about','buying','slips','stop','flask','rubies','fizzle','watches',...(b.stop==='odds'?['bravery']:[])],k);
  A.ok(b.buying==='guess'||b.buying in VALUES||b.buying>=0&&b.buying<=1,k+' buying');num(b.slips,0,2,k+' slips');if(b.stop==='odds')list(b.bravery,x=>x>=-3&&x<=3,k+' bravery');else num(b.stop,0,1,k+' stop');
  if(b.flask!=='early'){A.ok([1,2,3].includes(b.flask.white),k+' flask');num(b.flask.from,1,10,k+' flask');}
  if(!['mixed','flask sooner'].includes(b.rubies))list(b.rubies,x=>['start','flask','save'].includes(x),k+' rubies');if(b.fizzle!=='even')list(b.fizzle,x=>x==='shop'||x==='points',k+' fizzle');
  for(const w in b.watches)A.ok(['blacks','bonusDie','lastRound'].includes(w),k+' watches '+w);}A.ok(DEFAULT in LEVEL_BLOCKS);});
test('every style block is valid',()=>{for(const[k,b]of Object.entries(STYLE_BLOCKS)){A.match(k,/^[a-z][a-z0-9]*$/);keys(b,['name','about','likes','pairs','bravery'],k);A.ok(b.name&&b.about);num(b.bravery,-2,2,k);
  for(const q in b.likes){A.ok('ogbrypkt124'.includes(q)&&q.length===1,k+' likes '+q);num(b.likes[q],0,5,k);}for(const q of b.pairs){A.ok('ogbrypkt'.includes(q.buy)&&'ogbrypkt'.includes(q.own));num(q.atLeast,1,20,k);num(q.times,0,5,k);if(q.version)num(q.version,1,6,k);}}});
test('learned values are complete',()=>{for(const n in VALUES)for(const s in VALUES[n]){A.equal(Object.keys(VALUES[n][s]).length,15);for(const c in VALUES[n][s]){A.ok(BOOKS[c[0]][1].price[c[1]]);A.equal(VALUES[n][s][c].length,8);for(const v of VALUES[n][s][c])num(v,0.01,100,n+s+c);}}for(const t of[BLACKS.two,BLACKS.more])A.ok(t.length===3&&t.every(r=>r.length===6));});
test('every trained plan is complete',()=>{const shop=['o1','g1','g2','g4','b1','b2','b4','r1','r2','r4','y1','y2','y4','p1','k1'],nums=(l,n,at)=>A.ok(Array.isArray(l)&&l.length===n&&l.every(Number.isFinite),at);
  for(const n in PLANS)for(const s of[1,2,3,4,'mix']){const L=PLANS[n][s],at=n+' '+s;A.ok(L,at);for(const v of s==='mix'?[1,2,3,4]:[s]){A.deepEqual(Object.keys(L.value[v]).sort(),[...shop].sort());for(const c of shop){nums(L.value[v][c],8,at+c);A.ok(L.value[v][c].every(x=>x>0),at+c);}
      for(const k of'gbrypk')num(L.power[v][k],-9,9,at+k);for(const k of'ogbryp')num(L.fade[v][k],-2,2,at+k);for(const k of'ogbrypk')for(const z in L.with[v][k])num(L.with[v][k][z],-2,2,at+k+z);}
    for(const k of['coin','ruby','safe','bravery','fizzle','flask'])nums(L[k],9,at+k);for(const k of['black','black2'])nums(L[k],18,at+k);nums(L.two,8,at);nums(L.behind,3,at);for(const k of['flaskHeat','die','dieWait','last','lastSpread','peekWhite','peekColor'])A.ok(Number.isFinite(L[k]),at+k);}});
test('a set gets its own plan and any other game the one for mixes',()=>{const at=b=>planOf({cfg:{books:b}},LEVELS.hard),all=v=>({g:v,b:v,r:v,y:v,p:v});for(const v of[1,2,3,4])A.equal(at(all(v)),PLANS.hard[v]);for(const b of[all(5),all(6),{...all(2),r:3},{...all(1),p:6}])A.equal(at(b),PLANS.hard.mix);A.equal(planOf({cfg:{books:all(1)}},LEVELS.medium),null);});
test('levels are listed; old names and level:style names are accepted but not listed',()=>{A.deepEqual(Object.keys(LEVELS),levels);for(const n of every){A.ok(Object.hasOwn(LEVELS,n),n);A.ok(LEVELS[n].t);}
  for(const n of['medium:','medium:nope','nope','constructor','__proto__','balanced'])A.ok(!Object.hasOwn(LEVELS,n),n);
  for(const n of[null,undefined,'nope','toString'])A.equal(levelOf(n).level,DEFAULT);for(const n of['careful','typical','bold','expert'])A.ok(Object.hasOwn(LEVELS,n));A.ok(STYLES.balanced);});
test('every level and style plays whole games over all options, with no refused move or unsound state',()=>{
  for(let s=0;s<200;s++){const r=dice(s*77+5),R=n=>Math.floor(r()*n),b={};for(const k of'gbryp')b[k]=1+R(6);if(R(2))b.t=1+R(5);if(!R(3))b.k=5+R(2);
    const g=E.newGame({seed:R(2**31),rounds:[1,5,7,9,12][R(5)],books:b,tubes:R(2)>0,events:R(2)>0,big:R(2)>0,overflow:R(2)>0,twists:Object.fromEntries(Object.keys(TWISTS).filter(()=>!R(4)).map(t=>[t,true])),players:Array.from({length:2+R(4)},(_,i)=>({name:'p'+i,bot:every[(s*3+i)%every.length]}))});
    for(let k=0;g.phase!=='over';k++){A.ok(k<9000,'stuck');const w=E.waitingOn(g),i=w[R(w.length)],a=decide(g,i,r);A.ok(a,g.phase);const q=E.act(g,i,a);A.ok(q.ok,q.err+JSON.stringify(a));if(k%40===0)A.ok(soundGame(g));}}});
test('no level or style looks at the order of a bag, the seed or the cards to come',()=>{let seen=0;
  for(let s=0;s<every.length*2;s++){const b={};for(const k of'gbryp')b[k]=1+(s*7+k.charCodeAt(0))%6;const g=E.newGame({seed:s*7919+3,rounds:7,books:b,tubes:s%2>0,players:[0,1,2].map(i=>({name:'p'+i,bot:every[(s+i*5)%every.length]}))});
    for(let k=0;g.phase!=='over';k++){const w=E.waitingOn(g),i=w[k%w.length],h=structuredClone(g);for(const p of h.players)p.bag.reverse();h.seed=1;h.gid='x';h.rc=h.rc.map(()=>9);h.deck.reverse();
      const a=decide(g,i,dice(k));A.deepEqual(decide(h,i,dice(k)),a);seen++;A.ok(E.act(g,i,a).ok);}}A.ok(seen>2000);});
test('when pots are hidden, a bot does not use them',()=>{let seen=0;for(let s=0;s<40;s++){const g=E.newGame({seed:s*31+7,events:false,twists:{hidden:true},players:[0,1,2].map(i=>({name:'p'+i,bot:'medium'}))});
  for(let k=0;g.phase!=='over';k++){const w=E.waitingOn(g),i=w[k%w.length],a=decide(g,i,dice(k));if(g.phase==='draw'){const h=structuredClone(g);for(const p of h.players)if(p.id!==i){p.pos=30;p.boom=false;p.st='out';}A.deepEqual(decide(h,i,dice(k)),a);seen++;}E.act(g,i,a);}}A.ok(seen>500);});
test('each level clearly beats the one below it',()=>{ // an alarm for big slips; the real measuring is done with npm run winrates
  for(let up=1;up<levels.length;up++){if(LEVEL_BLOCKS[levels[up]].closer)continue; // the next test measures this one
    let w=0;const N=320;for(let m=0;m<N;m++){const r=dice(m*31+up*9001),me=m%4,s=1+(m>>2)%4,g=E.newGame({seed:Math.floor(r()*2**32),books:{g:s,b:s,r:s,y:s,p:s},events:false,players:[0,1,2,3].map(i=>({name:'p'+i,bot:levels[i===me?up:up-1]}))});
      while(g.phase!=='over'){const i=E.waitingOn(g)[0];E.act(g,i,decide(g,i,r));}if(g.winners.includes(me))w+=1/g.winners.length;}
    A.ok(w/N>.27,levels[up]+' won only '+w/N);}});

test('in a game its net has not practiced, Expert plays as Hard until the last round, and from the same last rounds it wins more',()=>{let hard=0,ace=0,n=0,same=0; // the same luck for both, so a few games are enough for an alarm
  const go=(g,seat,bot)=>{g=structuredClone(g);while(g.phase!=='over'){const i=E.waitingOn(g)[0];A.ok(E.act(g,i,decide(g,i,()=>.5,i===seat?bot:'hard')).ok);}return g.winners.includes(seat)?1/g.winners.length:0;};
  for(let s=0;s<160;s++){const b=1+s%4,g=E.newGame({seed:s*7919+3,overflow:false,twists:{finale:true},books:{g:b,b,r:b,y:b,p:b},events:false,players:[0,1,2,3].map(i=>({name:'p'+i,bot:'hard'}))});
    while(!(g.round===9&&g.phase==='draw')){const i=E.waitingOn(g)[0],a=decide(g,i,()=>.5);if(s<8){A.deepEqual(decide(g,i,()=>.5,'ace'),a);same++;}E.act(g,i,a);}
    for(let i=0;i<4;i++){hard+=go(g,i,'hard');ace+=go(g,i,'ace');n++;}}
  A.ok(same>1000);A.ok(ace>hard,`${ace} against ${hard} of ${n}`);});
test('the last round: stops when that wins for sure, draws when stopping loses for sure',()=>{const mk=(me,rival)=>{const g=E.newGame({seed:5,rounds:1,events:false,players:[{name:'a',bot:'ace'},{name:'b',bot:'ace'}]});
    for(const[p,o]of[[g.players[0],me],[g.players[1],rival]])Object.assign(p,o);const p=g.players[0];p.pot=[{c:'w3',at:3,from:0},{c:'w3',at:6,from:3}];p.bag=['w1','w1','w1','w1','w2','w2','o1','g1'];p.pos=20;p.flask=false;return g;};
  const ahead=mk({pts:90},{pts:0,st:'out',pos:5}),behind=mk({pts:0},{pts:1,st:'out',pos:20});for(const g of[ahead,behind])A.ok(canClose(g,g.players[0]));
  const a=closer(ahead,ahead.players[0]),b=closer(behind,behind.players[0]);A.equal(a.stop,1);A.equal(a.best,'stop');A.equal(b.stop,0);A.ok(b.draw>0);A.equal(b.best,'draw');A.deepEqual(decide(ahead,0),{t:'stop'});A.deepEqual(decide(behind,0),{t:'draw'});});
