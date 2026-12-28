// Finds stop or draw positions in real bot games, plays each one on many times both ways, and keeps the clear ones in src/puzzles.js.
// node tools/make-puzzles.mjs [times each way] [how many to keep] [seed]
import fs from 'node:fs';import * as E from '../src/engine.js';import {decide} from '../src/bots.js';import {look,drawOdds} from '../src/coach.js';
const TIMES=+process.argv[2]||1200,WANT=+process.argv[3]||24;
let h=+process.argv[4]||20261228;const rand=()=>{h=(h+0x9e3779b9)|0;let t=h^h>>>16;t=Math.imul(t,0x21f0aaad);t^=t>>>15;t=Math.imul(t,0x735a2d97);return((t^t>>>15)>>>0)/4294967296;};
const step=g=>{const i=E.waitingOn(g)[0],r=E.act(g,i,decide(g,i,rand));if(!r.ok)throw Error(r.err);};
// Everything hidden is dealt again: the bags are mixed and the luck to come is new.
const deal=g=>{const x=structuredClone(g);x.seed=Math.floor(rand()*2**32);for(const p of x.players){p.bag.sort();for(let i=p.bag.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[p.bag[i],p.bag[j]]=[p.bag[j],p.bag[i]];}}return x;};
const end=(g,t)=>{const x=structuredClone(g);E.act(x,0,{t});while(x.phase!=='over')step(x);return[x.players[0].pts,x.winners.includes(0)?1/x.winners.length:0];};
const out=[],have={draw:0,stop:0},set={1:0,2:0,3:0,4:0};let first=0,tried=0;const rd={};
while(out.length<WANT){
  const s=1+Math.floor(rand()*4);if(set[s]>=WANT/4)continue;
  const g=E.newGame({seed:Math.floor(rand()*2**32),events:false,books:{g:s,b:s,r:s,y:s,p:s},players:['expert','typical','careful','bold'].map(b=>({name:b,bot:b}))});
  const at=1+Math.floor(rand()*8);if((rd[at]||0)>=4)continue;const skip=2+Math.floor(rand()*5);let pick=null;
  while(g.phase!=='over'&&g.round<=at&&!pick){const p=g.players[0];
    if(g.phase==='draw'&&g.round===at&&E.waitingOn(g)[0]===0&&p.st==='draw'&&!p.asks.length&&p.pot.length>=skip&&!p.aside.length&&!p.shield&&!p.dbl&&!E.canFlask(g,p)&&p.pos<50){const o=drawOdds(g,p);if(o.fizz>=.08&&o.fizz<=.75&&Math.abs(o.gain)>.8)pick=o;else if(p.pot.length>skip+2)break;}
    if(!pick)step(g);}
  if(!pick)continue;tried++;
  let n=0,d=0,d2=0,w=0;for(;n<TIMES;n++){const x=deal(g),a=end(x,'draw'),b=end(x,'stop'),v=a[0]-b[0];d+=v;d2+=v*v;w+=a[1]-b[1];if(n===150&&Math.abs(d/n)<.5)break;}
  d/=n;w=100*w/n;const m=1.96*Math.sqrt((d2/n-d*d)/n),best=d>0?'draw':'stop';
  if(n<TIMES||Math.abs(d)<2*m||Math.abs(d)<.6||w*d<0||have[best]>=WANT/2)continue; // clear answers only
  const p=look(g,0).players[0];have[best]++;set[s]++;rd[g.round]=(rd[g.round]||0)+1;
  out.push({set:s,round:g.round,start:E.base(p),pos:p.pos,pot:p.pot.map(x=>x.c),bag:p.bag,limit:E.limit(g,p),best,pts:+Math.abs(d).toFixed(1),margin:+m.toFixed(1),times:n});
  console.log(out.length,'of',tried,JSON.stringify(out.at(-1)),'wins',w.toFixed(1),'coach',pick.gain.toFixed(2));
}
out.sort((a,b)=>a.round-b.round);
fs.writeFileSync(new URL('../src/puzzles.js',import.meta.url),`// Made by tools/make-puzzles.mjs. Real positions from bot games in Sets 1 to 4, 4 players, no event cards.
// Each was played to the end \`times\` times both ways. pts = how many more points the better choice ended with, margin = its margin of error.
export const PUZZLES=[\n${out.map(x=>'  '+JSON.stringify(x)).join(',\n')}\n];\n`);
