// How strong each neighbor and helper is, from games between bots of one level. Even share is 25% with 4 players.
//   node tools/essence.mjs powers  --games 8000 --bot medium --players 4 --sets 1,2,3,4,mix
//   node tools/essence.mjs helpers --games 4000        one seat may use that helper, the others may not
//   node tools/essence.mjs plain                      the same games with the expansion off, for the fizzle rate and points
import {fork} from 'node:child_process';import {fileURLToPath} from 'node:url';
import * as E from '../src/engine.js';import {decide} from '../src/bots.js';import {POWER_KEYS,HELPER_KEYS,NUM,POWERS,HELPERS} from '../src/essence.js';
const at=process.argv.slice(2),mode=at[0],opt=(k,d)=>{const i=at.indexOf('--'+k);return i<0?d:at[i+1];};
const games=+opt('games',4000),bot=opt('bot','medium'),np=+opt('players',4),sets=opt('sets','1,2,3,4,mix').split(','),seed0=+opt('seed',1),J=+opt('jobs',2),only=opt('only'),rounds=+opt('rounds',9),tubes=opt('tubes')==='1',loco=+opt('loco',0);
if(opt('num'))Object.assign(NUM,JSON.parse(opt('num')));// try other numbers without editing
const fm=h=>{h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);return(h^(h>>>16))>>>0;};
if(process.send){const j=+process.env.J,R={},T={rounds:0,fizz:0,pts:0,seats:0,ess:0,essr:0,used:0},hits={};const put=(k,w,p)=>{const x=R[k]||(R[k]=[0,0,0,0]);x[0]++;x[1]+=w;x[2]+=w*w;x[3]+=p;};
  for(const h of (mode==='helpers'?(only?only.split(','):[...HELPER_KEYS.filter(k=>HELPERS[k].type),'none']):[null]))for(let m=j;m<games;m+=J){let s=fm(seed0*7919+m*31);const rand=()=>{s=(s+0x9e3779b9)>>>0;return fm(s)/4294967296;};
    const st=sets[m%sets.length],books={};for(const k of'gbryp')books[k]=st==='mix'?1+Math.floor(rand()*6):+st;
    if(loco)books.t=loco;const g=E.newGame({seed:Math.floor(rand()*2**32),rounds,books,overflow:true,tubes,events:true,essence:mode!=='plain'&&opt('ess','1')==='1',helpers:mode==='helpers',players:Array.from({length:np},(_,i)=>({name:'B'+i,bot}))});const lucky=Math.floor(m/sets.length)%np;
    if(mode!=='plain'&&!g.cfg.essence){if(mode==='helpers'){g.helpers=h==='none'?[]:[h];for(const p of g.players)p.used=p.id===lucky||h==='none'?[]:[h];}}else if(mode!=='plain'){for(const p of g.players){const q=p.asks.find(q=>q.k==='near');E.act(g,p.id,{t:'answer',id:q.id,v:q.opts[0]});}let d=[];for(const p of g.players){if(!d.length)d=[...POWER_KEYS];if(POWERS[p.power].chip){p.bag.splice(p.bag.lastIndexOf(POWERS[p.power].chip),1);g.supply[POWERS[p.power].chip]++;}p.power=d.splice(Math.floor(rand()*d.length),1)[0];if(POWERS[p.power].chip){p.bag.push(POWERS[p.power].chip);g.supply[POWERS[p.power].chip]--;}}
      if(mode==='helpers'){g.helpers=h==='none'?[]:[h];for(const p of g.players)p.used=p.id===lucky||h==='none'?[]:[h];}}
    for(let n=0;g.phase!=='over';n++){const w=E.waitingOn(g),r0=g.round;
      if(!w.length)throw Error('stuck '+g.phase);
      const i=w[0],a=decide(g,i,rand),r=E.act(g,i,a);if(!r.ok)throw Error(r.err+JSON.stringify(a)+JSON.stringify(g.players[i]));if(n>9000)throw Error('loop '+JSON.stringify(a));
      if(mode!=='plain'&&g.round>r0||g.phase==='over')for(const p of g.players)for(const e of p.lastRep||[]){if(e.k==='ess'){T.ess+=e.n;T.essr++;T.pay=(T.pay||0)+e.pts;}if(e.k==='near'||e.k==='ess'&&e.pay){if(e.k==='ess')e.pow=p.power;const x=hits[e.pow]||(hits[e.pow]=[0,0,0]);x[0]++;x[1]+=(e.k==='ess'?e.pay:e.pts)||0;x[2]+=e.ruby||0;}}}
    for(const p of g.players){const w=g.winners.includes(p.id)?1/g.winners.length:0;T.seats++;T.rounds+=rounds;T.fizz+=p.tally.fizz;T.pts+=p.pts;
      if(mode==='helpers'){if(p.id===lucky){put(h,w,p.pts);if(p.used.length)put(h+' (used)',w,p.pts);}}else put(p.power||'all',w,p.pts);}}
  process.send({R,T,hits});process.disconnect();
}else{const A=[];for(let j=0;j<J;j++)fork(fileURLToPath(import.meta.url),at,{env:{...process.env,J:j}}).on('message',o=>{A.push(o);if(A.length<J)return;const R={},T={},H={};
  for(const o of A){for(const k in o.R){const x=R[k]||(R[k]=[0,0,0,0]);o.R[k].forEach((v,i)=>x[i]+=v);}for(const k in o.T)T[k]=(T[k]||0)+o.T[k];for(const k in o.hits){const x=H[k]||(H[k]=[0,0,0]);o.hits[k].forEach((v,i)=>x[i]+=v);}}
  console.log(`${mode}, ${bot}, ${np} players, sets ${sets}, ${rounds} rounds${tubes?', tubes':''}: fizzle ${(100*T.fizz/T.rounds).toFixed(1)}%, ${(T.pts/T.seats).toFixed(1)} points, essence ${(T.ess/T.essr).toFixed(1)}`);
  for(const[k,[n,w,w2,p]]of Object.entries(R).sort((a,b)=>b[1][1]/b[1][0]-a[1][1]/a[1][0]))console.log('  '+k.padEnd(18),(100*w/n).toFixed(1).padStart(5)+'% +-',(196*Math.sqrt((w2/n-(w/n)**2)/n)).toFixed(1),`${(p/n).toFixed(1)} points, ${n} seats`,H[k]?`pays ${(H[k][0]/n).toFixed(1)} times, ${(H[k][1]/n).toFixed(1)} pts ${(H[k][2]/n).toFixed(1)} rubies`:'');});}
