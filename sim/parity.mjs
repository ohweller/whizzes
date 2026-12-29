// Do the C player and src/brain.js decide alike? node sim/parity.mjs path/to/parity net games sets(1234m) events(0/1)
import {spawnSync} from 'node:child_process';import * as E from '../src/engine.js';import {decide} from '../src/bots.js';import {brainShop,brainDraw,brainPeek,knowsShop,knowsDraw} from '../src/brain.js';
const [,,bin,net,N,sets='1',ev='0']=process.argv,K=['b1','b2','b4','g1','g2','g4','k1','o1','p1','r1','r2','r4','w1','w2','w3','y1','y2','y4'],EV=(await import('node:fs')).readFileSync(new URL('./events.txt',import.meta.url),'utf8').trim().split(/\s+/);
const fm=h=>{h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);return(h^(h>>>16))>>>0;},cnt=a=>K.map(k=>a.filter(c=>c===k).length).join(' '),id=c=>K.indexOf(c);
const lines=[],mine=[],time={shop:[],draw:[],peek:[]};let sd=+(process.env.SEED||1);
for(let s=0;s<+N;s++){let h=fm(sd+s);const rand=()=>{h=(h+0x9e3779b9)>>>0;return fm(h)/4294967296;},S=sets[s%sets.length],b={};for(const k of'gbryp')b[k]=S==='m'?1+Math.floor(rand()*4):+S;const np=[4,4,4,3,2][s%5];
  const g=E.newGame({seed:Math.floor(rand()*2**32),books:b,events:ev==='1',players:Array.from({length:np},(_,i)=>({name:'p'+i,bot:i%2?'hard':'ace'}))});
  while(g.phase!=='over'){const i=E.waitingOn(g)[0],p=g.players[i],q=p.asks[0];let kind=null,t=performance.now(),r;
    if(g.round<9&&!(g.event&&!EV.includes(g.event))){ // the last round is counted by each in its own way
      if(q?.k==='peek'&&knowsDraw(g,p)){kind='peek';const v=brainPeek(g,i,decide(g,i,rand,'hard').v);r=String(v??-1);}else if(!q&&g.phase==='draw'&&p.bag.length&&knowsDraw(g,p)&&!(p.shield>0)&&E.fizzleChance(g,p)>0){kind='draw';const v=brainDraw(g,i,decide(g,i,rand,'hard').t,true);r=v.t+' '+[v.draw,v.stop,v.flask].map(x=>x.toFixed(6)).join(' ');}
      else if(!q&&g.phase==='shop'&&knowsShop(g)){kind='shop';const m=brainShop(g,i,decide(g,i,rand,'hard').cart,true);r=m.v.toFixed(6)+[...m.best].sort().map(x=>' '+x).join('');}}
    if(kind){time[kind].push(performance.now()-t);mine.push([kind,r]);const L=[i,np,g.round,g.phase==='shop'?3:1,g.event?EV.indexOf(g.event):-1,b.g,b.b,b.r,b.y,b.p,K.map(k=>g.supply[k]).join(' ')];
      for(const p of g.players){const w=p.asks[0];L.push(p.pts,p.rubies,+p.flask,p.start,p.pos,p.st==='draw'?0:1,+p.boom,+p.saved,+p.fresh,+p.dbl,p.shield,p.coins,cnt([...p.bag]),p.pot.length,...p.pot.map(x=>[id(x.c),x.at,x.from,+!!x.d].join(' ')),p.aside.length,...p.aside.map(id),w?.k==='peek'?w.chips.length:0,...(w?.k==='peek'?w.chips.map(id):[]));}lines.push(L.join(' '));}
    const a=decide(g,i,rand,kind&&s%2?'medium':undefined),z=E.act(g,i,a);if(!z.ok)throw Error(z.err);}}
const o=spawnSync(bin,[net],{input:lines.join('\n')+'\n',maxBuffer:1e9,cwd:bin.replace(/\/build\/.*/,'')}).stdout.toString().trim().split('\n');let bad=0,worst=0;const by={};
mine.forEach(([k,r],i)=>{const a=r.split(' '),b=o[i].split(' '),num=x=>!isNaN(x)&&k!=='peek';const same=a.filter(x=>!num(x)).join()===b.filter(x=>!num(x)).join()&&(k!=='peek'||r===o[i]);by[k]??=[0,0];by[k][0]++;if(!same){by[k][1]++;if(bad++<8)console.log(k,'js',r,'| c',o[i]);}a.forEach((x,j)=>{if(num(x)&&num(b[j]))worst=Math.max(worst,Math.abs(x-b[j]));});});
console.log(mine.length,'decisions; asked, different:',JSON.stringify(by),'largest difference in a chance',worst.toFixed(6));
for(const k in time){const t=time[k].sort((a,b)=>a-b);if(t.length)console.log(k,'ms: middle',t[t.length>>1].toFixed(2),'99%',t[Math.floor(t.length*.99)].toFixed(2),'most',t.at(-1).toFixed(2));}
