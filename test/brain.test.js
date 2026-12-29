import test from 'node:test';import A from 'node:assert/strict';
import * as E from '../src/engine.js';import {decide} from '../src/bots.js';import {brainShop,brainDraw,brainPeek,knowsShop,knowsDraw} from '../src/brain.js';import {NET} from '../src/brainnet.js';import {soundGame} from '../src/room.js';
const fm=h=>{h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);return(h^(h>>>16))>>>0;},dice=s=>()=>{s=(s+0x9e3779b9)>>>0;return fm(s)/4294967296;};
const books=s=>Object.fromEntries([...'gbryp'].map((k,i)=>[k,+(s[i]||s[0])])),mk=(s,o={})=>E.newGame({seed:s*7919+3,books:books(NET.sets[s%NET.sets.length]==='all'?String(1+s%4):NET.sets[s%NET.sets.length]),players:[0,1,2,3].slice(0,2+s%3).map(i=>({name:'p'+i,bot:i%2?'hard':'ace'})),...o});
const shuffled=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
test('Expert never uses the order of a bag, the seed, the coming cards or a rival\'s secret choice',()=>{const seen={draw:0,shop:0,peek:0};
  for(let s=0;s<30;s++){const g=mk(s,{events:s%2>0,overflow:s%3===0,twists:s%5===0?{together:true}:{}}),r=dice(s);
    for(let k=0;g.phase!=='over';k++){const w=E.waitingOn(g),i=w[k%w.length],p=g.players[i],h=structuredClone(g);h.seed=fm(k);h.gid='x';h.rc=h.rc.map(()=>k);h.deck=shuffled(h.deck,r);h.players.forEach((q,j)=>{q.bag=shuffled(q.bag,r);if(j!==i){if(q.ready)q.ready=q.ready==='draw'?'stop':'draw';if(g.phase==='shop'&&q.cart&&q.mode!=='points')q.cart=null;}});
      const a=decide(g,i,dice(k)),b=decide(h,i,dice(k));A.deepEqual(b,a);if(p.bot==='ace'){const q=p.asks[0]?.k;if(q==='peek')seen.peek++;else if(!q&&g.phase==='shop')seen.shop++;else if(!q&&g.phase==='draw'&&E.fizzleChance(g,p)>0)seen.draw++;}
      A.ok(E.act(g,i,a).ok);if(k%40===0)A.ok(soundGame(g));}}
  A.ok(seen.draw>300&&seen.shop>150,JSON.stringify(seen));});
test('it uses its net only in the games it has practiced',()=>{const p0=g=>g.players[0],ok=mk(2,{events:false});ok.phase='draw';A.ok(knowsShop(ok)&&knowsDraw(ok,p0(ok)));
  for(const o of[{rounds:7},{tubes:true},{big:true},{essence:true},{books:{...books('1'),t:1}},{books:books('5')},{books:books('6')},{books:{...books('1'),k:5}},{twists:{finale:true}},{players:Array.from({length:5},(_,i)=>({name:'p'+i,bot:'ace'}))}])A.ok(!knowsShop(mk(2,{events:false,...o})),JSON.stringify(o).slice(0,60));
  const fog=mk(2,{events:false,twists:{hidden:true}});fog.phase='draw';A.ok(!knowsDraw(fog,p0(fog)));});
test('it buys what it can pay for, and its look-ahead gives chances',()=>{let n=0;for(let s=0;s<12;s++){const g=mk(s,{events:true}),r=dice(s);while(g.phase!=='over'){const i=E.waitingOn(g)[0],p=g.players[i];if(!p.asks.length&&g.phase==='shop'){A.equal(E.cartError(g,p,brainShop(g,i)),null);n++;}
      if(!p.asks.length&&g.phase==='draw'&&E.fizzleChance(g,p)>0&&!(p.shield>0)&&knowsDraw(g,p)){const v=brainDraw(g,i,'draw',true);for(const x of[v.draw,v.stop])A.ok(x>=0&&x<=1);A.equal(v.flask>=0,E.canFlask(g,p));}
      E.act(g,i,decide(g,i,r));}}A.ok(n>100);});
test('the net steps aside when Essence is on, which it never trained for',()=>{const B={g:1,b:1,r:1,y:1,p:1};const mk=essence=>E.newGame({seed:5,rounds:9,overflow:true,essence,books:B,players:[0,1,2,3].map(i=>({name:'P'+i,bot:'ace'}))});
  A.ok(knowsShop(mk(false)));A.ok(!knowsShop(mk(true)));});
