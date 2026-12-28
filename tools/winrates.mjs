// Win rates for any bots in src/botbook.js. Each named bot plays alone against a table of copies of the last one, on fresh games.
//   npm run winrates -- easy medium:combo medium           each against three Mediums, chip sets 1 to 4 (even share 25%)
//   npm run winrates -- easy medium --sets 5,6 --players 2,3,4 --games 4000 --events 1 --seed 7 --json
//   --mix seats different bots from the list at random instead
import {fork} from 'node:child_process';import {cpus} from 'node:os';import {fileURLToPath} from 'node:url';
import * as E from '../src/engine.js';import {decide,LEVELS} from '../src/bots.js';
const at=[...process.argv.slice(2)],opt=(k,d)=>{const i=at.indexOf('--'+k);return i<0?d:at.splice(i,2)[1];},flag=k=>{const i=at.indexOf('--'+k);if(i<0)return false;at.splice(i,1);return true;};
const sets=opt('sets','1,2,3,4'),pls=opt('players','4'),gm=opt('games','2000'),ev=opt('events','0'),sd=opt('seed'),J=+opt('jobs',Math.max(1,Math.min(8,cpus().length))),json=flag('json'),mode=flag('mix')?'mix':'alone',names=at;
if(names.length<2||names.some(n=>!Object.hasOwn(LEVELS,n))){console.log('Name two or more bots. Levels: '+Object.keys(LEVELS).join(', ')+'. A style can follow, as in medium:combo.');process.exit(1);}
const fm=h=>{h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);return(h^(h>>>16))>>>0;};
if(process.send){
  const j=+process.env.J,base=+sd,out=[];
  for(const np of pls.split(',').map(Number))for(const st of sets.split(',')){const R={};let ms=0,mx=0,nd=0,over=0;
    const cells=mode==='mix'?[null]:names.slice(0,-1).map(n=>[n,names.at(-1)]);
    for(const [ci,cell] of cells.entries())for(let m=j;m<+gm;m+=J){let h=fm(base+m*31+ci*7919*1009+np*77);const rand=()=>{h=(h+0x9e3779b9)>>>0;return fm(h)/4294967296;};
      let seat;if(cell){seat=Array(np).fill(cell[1]);seat[(m/J|0)%np]=cell[0];}else{seat=[...names];for(let i=seat.length-1;i>0;i--){const k=Math.floor(rand()*(i+1));[seat[i],seat[k]]=[seat[k],seat[i]];}seat=seat.slice(0,np);}
      const bk={};for(const k of 'gbryp')bk[k]=st==='mix'?1+Math.floor(rand()*6):+st;
      const g=E.newGame({seed:Math.floor(rand()*4294967296),rounds:9,books:bk,events:ev==='1',players:seat.map(b=>({name:b,bot:b}))});
      while(g.phase!=='over'){const i=E.waitingOn(g)[0],t=nd%50?0:performance.now(),a=decide(g,i,rand);if(t){const d=performance.now()-t;ms+=d;mx=Math.max(mx,d);over++;}nd++;const r=E.act(g,i,a);if(!r.ok)throw Error(r.err+JSON.stringify(a));}
      seat.forEach((b,i)=>{if(cell&&i!==(m/J|0)%np)return;const k=cell?cell.join(' v '):b,x=R[k]||(R[k]=[0,0,0,0]),w=g.winners.includes(i)?1/g.winners.length:0;x[0]++;x[1]+=w;x[2]+=w*w;x[3]+=g.players[i].pts;});}
    out.push({np,st,R,ms,over,mx});}
  process.send(out);process.disconnect();
}else{const seed=sd||String(Math.floor(Math.random()*2**31)),all=[];let done=0;
  for(let j=0;j<J;j++)fork(fileURLToPath(import.meta.url),[...names,'--sets',sets,'--players',pls,'--games',gm,'--events',ev,'--seed',seed,'--jobs',J,...(mode==='mix'?['--mix']:[])].map(String),{env:{...process.env,J:j}}).on('message',o=>{all.push(o);if(++done<J)return;
    all[0].forEach((c,i)=>{const T={};let ms=0,ov=0,mx=0;for(const o of all){ms+=o[i].ms;ov+=o[i].over;mx=Math.max(mx,o[i].mx);for(const k in o[i].R){const t=T[k]||(T[k]=[0,0,0,0]);o[i].R[k].forEach((v,q)=>t[q]+=v);}}
      const L=Object.entries(T).sort((a,b)=>cellOrder(a[0])-cellOrder(b[0])).map(([k,[n,w,w2,p]])=>({name:k,games:n,win:+(100*w/n).toFixed(2),margin:+(196*Math.sqrt((w2/n-(w/n)**2)/n)).toFixed(2),points:+(p/n).toFixed(1)}));
      if(!json){console.log(`\n${c.np} players, ${c.st==='mix'?'mixed versions':'chip set '+c.st}${+ev?', event cards':''}. Even share ${(100/c.np).toFixed(1)}%. ${(ms/ov).toFixed(3)} ms a decision.`);for(const r of L)console.log('  '+r.name.replace(' v ',' against ').padEnd(36),(r.win.toFixed(1)+'%').padStart(6),'+-',r.margin.toFixed(1),`  ${r.points} points`);}
      else console.log(JSON.stringify({players:c.np,set:c.st,events:+ev,even:+(100/c.np).toFixed(1),avgMs:+(ms/ov).toFixed(4),maxMs:+mx.toFixed(1),rows:L}));});});}
function cellOrder(k){return names.indexOf(k.split(' v ')[0]);}
