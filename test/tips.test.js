import test from 'node:test';import A from 'node:assert/strict';import fs from 'node:fs';import zlib from 'node:zlib';
import * as E from '../src/engine.js';import {decide} from '../src/bots.js';
import {hint,warn,look,best,plan,goal,PARTS,partOf,buyRow,drawOdds} from '../src/coach.js';import {BUYS,VALUES,HABITS,BUY_GAMES} from '../src/tipsdata.js';
import {PUZZLES} from '../src/puzzles.js';import {simpleRules,buyPuzzles} from '../src/tips.js';import {Room,soundGame} from '../src/room.js';import {world} from './fakenet.js';import {START_BAG,TRACK} from '../src/data.js';
const roll=s=>()=>{s=(s+0x9e3779b9)|0;let t=s^s>>>16;t=Math.imul(t,0x21f0aaad);t^=t>>>15;t=Math.imul(t,0x735a2d97);return((t^t>>>15)>>>0)/4294967296;};
const mixed=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
// The same table as the player sees it, with everything hidden dealt again.
const redeal=(g,r)=>{const x=structuredClone(g);x.seed=Math.floor(r()*2**32);x.rc=x.rc.map(()=>Math.floor(r()*999));x.deck=mixed(x.deck,r);for(const p of x.players)p.bag=[...mixed(p.bag.slice(0,p.bag.length-(p.seen||0)),r),...(p.seen?p.bag.slice(-p.seen):[])];return x;};
// Every move worth asking about, so warnings are compared as well as hints.
const moves=(g,p)=>{const q=p.asks[0];if(q)return q.k==='peek'?[null,...q.chips.keys()].map(v=>({t:'answer',v})):[{t:'answer',v:'points'},{t:'answer',v:'shop'}];if(g.phase==='shop')return[[],...E.shopList(g).filter(x=>x.open&&x.left&&x.price<=p.coins).map(x=>[x.c])].map(cart=>({t:'buy',cart}));return[{t:'draw'},{t:'stop'}];};
const says=(g,i)=>JSON.stringify([hint(g,i),plan(g,i),goal(g,i),...moves(g,g.players[i]).map(a=>warn(g,i,a))]);

test('the coach says the same whatever order the bag is in',()=>{
  const r=roll(5),seen={},warned=new Set();let checks=0;
  for(let n=0;n<36;n++){
    const b=()=>n<16?1+n%4:1+Math.floor(r()*6),g=E.newGame({seed:n+1,coach:true,events:n%2===1,tubes:n%5===0,overflow:n%7===0,rounds:n%6===5?5:9,books:{g:b(),b:b(),r:b(),y:b(),p:b(),...(n>28&&{t:1+n%5})},players:Array.from({length:2+n%4},(_,i)=>({name:'P'+i,bot:['bold','expert','typical','careful'][i%4]}))});
    while(g.phase!=='over'){
      const i=E.waitingOn(g)[0];
      if(i===0){const before=JSON.stringify(g),a=says(g,0);A.equal(JSON.stringify(g),before,'the coach must not touch the game');
        for(let k=0;k<4;k++){A.equal(says(redeal(g,r),0),a);checks++;}
        const h=hint(g,0);if(h)seen[g.players[0].asks[0]?.k||g.phase]=(seen[g.players[0].asks[0]?.k||g.phase]||0)+1;for(const m of moves(g,g.players[0]))if(warn(g,0,m))warned.add(m.t);}
      A.ok(E.act(g,i,decide(g,i,r)).ok);
    }
  }
  A.ok(checks>4000);for(const k of['draw','shop','gems','peek','fizzle'])A.ok(seen[k]>5,'never saw a hint for '+k);A.deepEqual([...warned].sort(),['answer','buy','draw','stop']);
});
test('the coach is never handed the bag order, the seed, the deck or a rival\'s bag',()=>{
  const g=E.newGame({seed:3,players:[{name:'A'},{name:'B'}]}),v=look(g,0);
  A.deepEqual(v.players[0].bag,[...g.players[0].bag].sort());A.equal(v.seed,0);A.ok(v.rc.every(x=>x===0));A.deepEqual(v.deck,[]);A.deepEqual(v.players[1].bag,[...g.players[1].bag].sort());
  const h=E.newGame({seed:4,events:false,twists:{hidden:true},players:[{name:'A'},{name:'B'}]});E.act(h,1,{t:'draw'});const w=look(h,0).players[1];A.deepEqual(w.pot,[]);A.equal(w.bag.length,h.players[1].bag.length+h.players[1].pot.length);A.equal(w.pos,h.players[1].start);
  // Reading a hidden thing through the real game would show up here.
  const src=fs.readFileSync(new URL('../src/coach.js',import.meta.url),'utf8');A.ok(!/real\.(?!$)/m.test(src),'only look() may read the real game');A.equal(src.match(/look\(real,i\)/g).length,4);
});
test('the odds and the words are right',()=>{
  const g=E.newGame({seed:1,events:false,coach:true,players:[{name:'A'},{name:'B'},{name:'C'},{name:'D'}]}),p=g.players[0],put=(c,at)=>p.pot.push({c,at,from:at-1});
  A.deepEqual(hint(g,0),{b:'Draw',t:'Nothing left can fizzle you'});A.match(warn(g,0,{t:'stop'}).d,/safe/);
  p.pot=[];['w3','w2','w1','w1','g1'].forEach((c,j)=>put(c,j+1));p.pos=8;p.bag=['w1','w2','w1','o1'];
  const o=drawOdds(look(g,0),look(g,0).players[0]);A.equal(o.fizz,.75);g.round=7;A.deepEqual(hint(g,0),{b:'Stop',t:'75% to fizzle. Take the ruby here'});A.equal(warn(g,0,{t:'draw'}).d,'75% to fizzle. Take the ruby here.');A.equal(warn(g,0,{t:'stop'}),null);
});
test('the coach always says what Expert would do, in every kind of game, and gives a reason',()=>{const r=roll(9);let n=0,miss=0;
  for(let s=0;s<40;s++){const g=E.newGame({seed:s+1,events:s%2===0,essence:s%4===1,helpers:s%4>1,tubes:s%7===0,overflow:s%5>0,big:s%6===0,twists:s%9===0?{hidden:true}:{},rounds:[5,7,9][s%3],books:{g:1+s%6,b:1+s%6,r:1+s%6,y:1+s%6,p:1+s%6,...(s%5===0&&{t:1+s%5})},players:[0,1,2].map(i=>({name:'p'+i,bot:'hard'}))});
    while(g.phase!=='over'){const i=E.waitingOn(g)[0],a=decide(g,i,i?r:()=>.5,i?undefined:'ace');if(i===0){n++;const b=best(look(g,0),0);if(b.t!==a.t||b.t!=='help'&&JSON.stringify(b.v??b.cart??b.plan??0)!==JSON.stringify(a.v??a.cart??a.plan??0))miss++;const h=hint(g,0);if(h){A.ok(h.b&&h.t);A.doesNotMatch(JSON.stringify(h),/undefined|null|NaN/);}else A.ok(g.phase==='gems'||g.phase==='shop','silent at '+g.phase);}
      A.ok(E.act(g,i,a).ok);}}
  A.ok(n>2500);A.ok(miss<=2,miss+' of '+n+' choices were not what Expert would do');});
test('the plan moves through its four parts, and the goal is a real buy further on',()=>{const g=E.newGame({seed:2,events:false,players:[{name:'A'},{name:'B'},{name:'C'}]}),at=n=>{g.round=n;return partOf(g);};
  A.deepEqual([1,3,4,6,7,8,9].map(at),[0,0,1,1,2,2,3]);A.equal(PARTS.length,4);g.round=1;const o=goal(g,0);A.ok(o.next.length&&o.then>o.coins&&o.more>0);A.equal(TRACK[E.score(g.players[0])+o.more].coins,o.then);A.ok(E.cartCost(g,g.players[0],o.next)<=o.then);
  g.round=9;A.equal(goal(g,0),null);g.players[1].pts=20;g.players[0].pts=12;A.match(plan(g,0).more[0],/8 points behind/);});
test('the coach is off unless asked for, and travels with the game',()=>{
  const mk=o=>E.newGame({players:[{name:'A'},{name:'B'}],...o});A.equal(mk({}).cfg.coach,false);const g=mk({coach:true});A.equal(g.cfg.coach,true);A.ok(soundGame(g));g.cfg.coach='yes';A.ok(!soundGame(g));
});
/* the numbers */
const file=f=>zlib.gunzipSync(fs.readFileSync(new URL(`tips-results/${f}.gz`,import.meta.url))).toString(),rows=f=>file(f).trim().split('\n').map(l=>JSON.parse(l)),r1=x=>+x.toFixed(1);
test('the buy tables match the result files',t=>{
  for(const s of['1','2','3','4']){let n=0;
    for(const x of rows(`f_casual_${s}.json`)){n++;const row=buyRow(s,x.round,x.coins),raw=Object.fromEntries(x.buys.map(b=>[b[0],b]));A.equal(x.players,4);A.equal(x.games,BUY_GAMES);A.equal(row[0].b.join('+'),x.best);
      for(const q of row){const b=raw[q.b.join('+')];A.ok(b,'not in the file');A.equal(q.win,r1(b[1]));if(q!==row[0])A.equal(q.tie,b[5]>=-b[6]);}
      A.equal(row.filter(q=>q.tie).length,x.buys.filter(b=>b[0]!==x.best&&b[0]!=='nothing'&&b[5]>=-b[6]).length,'a close call is missing');}
    A.equal(n,Object.values(BUYS[s]).reduce((a,o)=>a+Object.keys(o).length,0));
    for(const x of rows(`v_casual_${s}.json`))A.equal(VALUES[s][x.chip][x.round-1],r1(x.all[1]));}
  const live='/home/claude/whizzes-sim/sim/results/tables/';if(fs.existsSync(live))for(const f of fs.readdirSync(new URL('tips-results/',import.meta.url))){const p=live+f.slice(0,-3);if(!fs.existsSync(p)||fs.readFileSync(p,'utf8')!==file(f.slice(0,-3)))t.diagnostic(`${f.slice(0,-3)} has changed since. Run tools/make-tips.mjs.`);}
});
test('every simple rule is backed by whole games in the result files',()=>{
  const name={brave:'gain-0.6',timid:'risk0.12',third:'risk0.36',start:'start_only',refill:'flask_then_start',lateflask:'flask0w2_r6-9',points:'always_points',shop6:'shop_to6'},all=[...JSON.parse(file('stop.json')),...JSON.parse(file('stop2.json'))];
  A.deepEqual(Object.keys(HABITS).sort(),Object.keys(name).sort());
  for(const id in HABITS)for(const s in HABITS[id]){const x=all.find(x=>x.set===s&&x.name===name[id]);A.deepEqual(HABITS[id][s],[x.dWin,x.dWinMargin,x.games]);A.ok(x.games>=40000&&x.games<=60000&&x.players===4&&x.events===0);}
  // The words say which way each rule goes, so the numbers must agree in every Set.
  for(const s of['1','2','3','4']){for(const id of['brave','start','lateflask'])A.ok(HABITS[id][s][0]>HABITS[id][s][1],id);for(const id of['timid','third','refill','points'])A.ok(HABITS[id][s][0]<-HABITS[id][s][1],id);A.ok(Math.abs(HABITS.shop6[s][0])<1.1);
    const R=simpleRules(s);A.equal(R.length,7);A.equal(buyRow(s,1,10)[1].tie,false);}
});
test('the puzzles are possible positions with a clear answer',()=>{
  A.ok(PUZZLES.length>=20&&buyPuzzles().length>=20);
  for(const q of PUZZLES){A.ok(q.pts>=.6&&q.pts>=2*q.margin-.1);A.ok(q.pos<50&&TRACK[q.pos]);const own=[...q.pot,...q.bag];for(const c of new Set(START_BAG))if(c!=='g1')A.ok(own.filter(x=>x===c).length>=START_BAG.filter(x=>x===c).length,'a starting chip is missing');}
  for(const q of buyPuzzles())for(const b of q.bad)A.ok(q.best.win-b.win>=4);
});
test('in a room, the host\'s choice reaches every phone',()=>{
  for(const coach of[true,false]){const W=world(77),mk=n=>{const d=W.device();return new Room({net:d.net,id:'phone-'+n,name:n,ver:'t',now:W.now,rand:W.rand,save(){},on(){}});},h=mk('Ann'),b=mk('Bob');
    h.create({rounds:9,books:{g:1,b:1,r:1,y:1,p:1},events:false,twists:{},coach});W.run(500);b.join(h.code);W.run(9000);A.equal(b.coach,coach,'the lobby says so');h.start();W.run(3000);
    A.equal(h.X.g.cfg.coach,coach);A.equal(b.X.g.cfg.coach,coach);}
});
test('the easy plans: real chips for that Set, and they win at least an even share against Mediums',async()=>{const {EASY,EASY_WIN}=await import('../src/easyplan.js');const {execFileSync}=await import('node:child_process');
  for(const s in EASY.buy)for(const L of EASY.buy[s]){A.equal(new Set(L).size,L.length);for(const c of L)A.ok(/^(o1|k1|p1|[gbry][124])$/.test(c)||s>4&&/^(t1|o6)$/.test(c),s+c);}
  for(const m of execFileSync('node',['tools/easyplan.mjs','400'],{encoding:'utf8'}).matchAll(/Set (\d): easy plan ([\d.]+)/g))A.ok(Math.abs(+m[2]-EASY_WIN[m[1]])<9,m[0]);});
