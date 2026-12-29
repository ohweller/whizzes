// Win rates in the app's own engine, with matched seeds. One seat is tried with each bot in turn against the same table.
//   node sim/arena.mjs --who ace,ace0,hard --table hhh|mmm|mix|000|aaa --set 1 --players 4 --events 0 --secs 150 --seed 1
// ace0 = the Expert of 0.9.19 (Hard, with the last-round code). nc = today's without the last-round code. Letters: h hard, m medium, 0 ace0, a ace.
// Results are added to a log (--log), --sum prints the log.
import fs from 'node:fs';import * as E from '../src/engine.js';import {decide,LEVELS} from '../src/bots.js';
const a=process.argv.slice(2),opt=(k,d)=>{const i=a.indexOf('--'+k);return i<0?d:a[i+1];},log=opt('log','/tmp/arena.txt');
Object.assign(LEVELS,{ace0:{...LEVELS.ace,brain:false},nc:{...LEVELS.ace,closer:false}});
if(a.includes('--sum')){const T={};for(const l of fs.readFileSync(log,'utf8').trim().split('\n')){const[k,...v]=l.split(' '),o=T[k]??=[0,0,0,0,0];v.forEach((x,i)=>o[i]+=+x);}
  for(const k in T){const[n,w,d,d2,p]=T[k],m=d/n;console.log(k.padEnd(44),String(n).padStart(7),'games  win',(100*w/n).toFixed(2),'+-',(196*Math.sqrt(w/n*(1-w/n)/n)).toFixed(2),' v first',(100*m).toFixed(2),'+-',(196*Math.sqrt(Math.max(0,d2/n-m*m)/n)).toFixed(2),' points',(p/n).toFixed(1));}process.exit();}
const who=opt('who','ace,hard').split(','),tb=opt('table','hhh'),set=opt('set','1'),np=+opt('players','4'),ev=opt('events','0')==='1',secs=+opt('secs','150'),sd=+opt('seed','1'),L={h:'hard',m:'medium',0:'ace0',a:'ace'};
const fm=h=>{h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);return(h^(h>>>16))>>>0;},S=who.map(()=>[0,0,0,0,0]),t0=performance.now();
for(let s=0;performance.now()-t0<secs*1e3;s++){let first=0;const h0=fm(sd*1000003+s);who.forEach((b,q)=>{let h=h0;const rand=()=>{h=(h+0x9e3779b9)>>>0;return fm(h)/4294967296;},seed=Math.floor(rand()*2**32),bk={},me=s%np;for(const k of'gbryp')bk[k]=set==='m'?1+Math.floor(rand()*4):+set;const seats=Array.from({length:np},(_,i)=>i===me?b:tb==='mix'?(rand()<.5?'hard':'medium'):L[tb[i%tb.length]]);
    const g=E.newGame({seed,rounds:9,books:bk,events:ev,players:seats.map(b=>({name:b,bot:b}))});while(g.phase!=='over')for(const i of E.waitingOn(g)){if(!E.waitingOn(g).includes(i))continue; // someone else's move may have ended this seat's turn (Elk Stampede)
      const r=E.act(g,i,decide(g,i,rand));if(!r.ok)throw Error(r.err);if(g.phase!=='draw')break;}
    const w=g.winners.includes(me)?1/g.winners.length:0,o=S[q];if(!q)first=w;o[0]++;o[1]+=w;o[2]+=w-first;o[3]+=(w-first)**2;o[4]+=g.players[me].pts;});}
fs.appendFileSync(log,who.map((b,q)=>`${tb}-set${set}-${np}p-ev${+ev}:${b} ${S[q].join(' ')}`).join('\n')+'\n');console.log(S[0][0],'games',who.map((b,q)=>b+' '+(100*S[q][1]/S[q][0]).toFixed(1)).join(', '));
