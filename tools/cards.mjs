// Plays whole games in which every round has the same card, and says what the card does to the round.
// node tools/cards.mjs [games] [card ...]
import * as E from '../src/engine.js';import {decide} from '../src/bots.js';import {EVENTS} from '../src/data.js';
const N=+process.argv[2]||400,L=process.argv.slice(3);
// force: seat 0 always gives this answer to the card's question.
export function play(e,s,force,lv='medium',nine=true){let x=s*77+5;const R=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/2**32;};
  const g=E.newGame({seed:s*31+7,overflow:true,events:!!e,books:{g:1+s%4,b:1+(s>>2)%4,r:1+(s>>4)%4,y:1+(s>>6)%4,p:1+(s>>1)%4},players:[0,1,2,3].map(i=>({name:'p'+i,bot:lv}))});
  if(e){g.deck=Array(20).fill(e);}
  const t={fizz:0,n:0,pay:[0,0],ev:{},sp:0};let r=0;
  // The first card was drawn before we could choose it, so round 1 is played but not counted.
  while(g.phase!=='over'){const i=E.waitingOn(g)[0],p=g.players[i],q=p.asks[0];let a=decide(g,i,R);if(i===0&&force!==undefined&&q&&(q.k==='event'&&q.ev===e||q.k==='flip'&&e==='double'))a={t:'answer',id:q.id,v:typeof force==='function'?force(q,g,p):force};
    const o=E.act(g,i,a);if(!o.ok)throw Error(e+' '+o.err+JSON.stringify(a));if(g.round!==r){r=g.round;if(r>2)for(const p of g.players){t.n++;t.fizz+=p.lastBoom?1:0;t.sp+=p.lastScore;for(const z of p.lastRep)if(z.k==='event'||z.by==='e'||z.flip||z.k==='luck'){const k=z.k==='gain'?'chip':z.flip?'flip'+z.flip:z.k==='luck'?'luck '+z.gave+'>'+z.chip:z.ruby?'ruby':'pts'+z.pts;t.ev[k]=(t.ev[k]||0)+1;}}}}
  t.win=g.winners.includes(0)?1/g.winners.length:0;t.pts=g.players.reduce((a,p)=>a+p.pts,0)/4;return t;}
const go=(e,force,lv)=>{const T={n:0,fizz:0,sp:0,win:0,pts:0,ev:{}};for(let s=0;s<N;s++){const t=play(e,s,force,lv);for(const k of['n','fizz','sp','win','pts'])T[k]+=t[k];for(const k in t.ev)T.ev[k]=(T.ev[k]||0)+t.ev[k];}
  return`fizzles ${(100*T.fizz/T.n).toFixed(0)}%, space ${(T.sp/T.n).toFixed(1)}, points ${(T.pts/N).toFixed(1)}, seat 1 wins ${(100*T.win/N).toFixed(1)}%  ${Object.entries(T.ev).filter(([,v])=>v>T.n*.01).map(([k,v])=>`${k} ${(100*v/T.n).toFixed(0)}%`).join(', ')}`;};
if(process.argv[1].endsWith('cards.mjs')){console.log('no card'.padEnd(12),go(null));for(const e of L.length?L:Object.keys(EVENTS).slice(24)){console.log(e.padEnd(12),go(e));
  const o=e==='double'?[true,false]:e==='poker'?['1','3']:e==='shortcut'?['short','trail']:e==='potluck'?[q=>q.opts[0],q=>q.opts.find(c=>c==='g1')||q.opts[0],q=>q.opts.find(c=>c==='k1')||q.opts[0],(q,g)=>[...q.opts].sort((a,b)=>E.price(g,b)-E.price(g,a))[0]]:[];for(const f of o)console.log('   always',String(f).slice(0,40).padEnd(8),go(e,f));}}
