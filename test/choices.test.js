// Two choices the rulebook gives: the smaller purple prize (Set 1), and a saved red going back in the bag (Set 2).
import test from 'node:test';import A from 'node:assert/strict';
import * as E from '../src/engine.js';import {SUPPLY} from '../src/data.js';import {decide} from '../src/bots.js';import {soundGame} from '../src/room.js';
const mk=(books={},o={})=>E.newGame({seed:7,events:false,players:[0,1,2].map(i=>({name:'P'+i})),...o,books});
const ok=r=>A.ok(r.ok,r.err),no=r=>A.ok(!r.ok),act=(g,i,a)=>E.act(g,i,a),D=(g,i=0)=>ok(act(g,i,{t:'draw'}));
const load=(g,i,cs)=>{g.players[i].bag.push(...[...cs].reverse());for(const c of cs)g.supply[c]--;};
const run=(g,i,cs)=>{load(g,i,cs);for(const _ of cs)D(g,i);};
const rest=g=>g.players.forEach((p,i)=>{if(p.st==='draw')ok(act(g,i,{t:'stop'}));});
const all=g=>{const t={...g.supply};for(const p of g.players)for(const c of[...p.bag,...p.pot.map(x=>x.c),...p.aside])t[c]++;return t;};
const say=(g,v,i=0)=>act(g,i,{t:'answer',id:g.players[i].asks[0]?.id,v}),purples=(n,o)=>{const g=mk({},o);run(g,0,Array(n).fill('p1'));rest(g);return g;};
const pay=g=>g.players[0].rep.filter(r=>r.k==='purple');
test('purple 1: 3 or more may take the prize for 2',()=>{
  for(const n of[3,5]){const g=purples(n),p=g.players[0],{pts,rubies}=p;A.equal(p.asks[0].k,'prize');A.ok(soundGame(JSON.parse(JSON.stringify(g))));for(const v of[null,2,'x'])no(say(g,v));A.equal(pay(g).length,0);
    ok(say(g,'ruby'));A.deepEqual(pay(g),[{k:'purple',pts:1,ruby:1}]);A.ok(p.pts>pts&&p.rubies>rubies);A.equal(p.start,0);}
  const g=purples(3);ok(say(g,'start'));A.deepEqual(pay(g),[{k:'purple',pts:2,start:1}]);A.equal(g.players[0].start,1);});
test('purple 1: no question when there is nothing to choose',()=>{for(const n of[1,2])A.ok(!purples(n).players[0].asks.some(q=>q.k==='prize'));
  const last=o=>{const g=mk({},{rounds:1,...o});load(g,0,['p1','p1','p1']);for(let k=0;k<3;k++)for(const i of[0,1,2])D(g,i);rest(g);return g;};
  let g=last({});A.equal(g.phase,'over');A.deepEqual(g.players[0].lastRep.filter(r=>r.k==='purple'),[{k:'purple',pts:2,start:1}]);
  g=last({tubes:true});while(g.players[0].asks[0]?.k==='start')ok(say(g,'pot'));A.equal(g.players[0].asks[0].k,'prize');ok(say(g,'start'));A.equal(g.players[0].asks[0].k,'start');});
test('red 2: a saved chip can go back in the bag while drawing',()=>{const g=mk({r:2}),p=g.players[0];run(g,0,['r4','r1','w1']);const pos=p.pos,n=p.bag.length,flask=E.canFlask(g,p);
  A.deepEqual(p.aside,['r4','r1']);for(const i of[-1,2,'0',undefined,.5])no(act(g,0,{t:'rebag',i}));ok(act(g,0,{t:'rebag',i:0}));
  A.deepEqual(p.aside,['r1']);A.equal(p.bag.length,n+1);A.ok(p.bag.includes('r4'));A.equal(p.pos,pos);A.equal(E.canFlask(g,p),flask,'the flask still works on the last white');A.deepEqual(all(g),SUPPLY);
  ok(act(g,0,{t:'stop'}));A.equal(p.asks[0].k,'aside');no(act(g,0,{t:'rebag',i:0}));A.deepEqual(p.asks[0].chips,['r1']);});
test('red 2: works on a chip from an earlier round, not under other rules or after choosing in step',()=>{let g=mk({r:2});run(g,0,['r4']);ok(act(g,0,{t:'stop'}));ok(say(g,['keep']));
  for(let k=0;k<300&&!(g.round===2&&g.phase==='draw');k++){const i=E.waitingOn(g)[0];ok(act(g,i,decide(g,i,()=>.5)));}
  A.deepEqual(g.players[0].aside,['r4']);ok(act(g,0,{t:'rebag',i:0}));A.ok(g.players[0].bag.includes('r4'));
  g=mk({r:1});g.players[0].aside=['r4'];no(act(g,0,{t:'rebag',i:0}));
  g=mk({r:2},{twists:{together:true}});g.players[0].aside=['r4'];D(g);no(act(g,0,{t:'rebag',i:0}));});
test('bots: take the start move, the ruby for a late flask, and leave saved reds alone',()=>{const g=purples(3),p=g.players[0],pick=()=>decide(g,0,()=>.5).v;A.equal(pick(),'start');
  p.flask=false;p.rubies=1;p.pos=2;A.equal(pick(),'start');g.round=7;A.equal(pick(),'ruby');p.rubies=2;A.equal(pick(),'start');p.flask=true;p.start=52;A.equal(pick(),'ruby');
  for(let s=1;s<6;s++){const g=E.newGame({seed:s,books:{r:2,p:1},events:false,players:[0,1,2].map(i=>({name:'B'+i,bot:'medium'}))});for(let k=0;k<3000&&g.phase!=='over';k++){const i=E.waitingOn(g)[0],a=decide(g,i,()=>.5);A.notEqual(a.t,'rebag');ok(act(g,i,a));}A.equal(g.phase,'over');}});
