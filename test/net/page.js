// A page with no screen: a room over the real network that plays its own seat.
import {peerNet} from '../../src/peernet.js';import {Room} from '../../src/room.js';import * as E from '../../src/engine.js';import {decide} from '../../src/bots.js';
const q=new URLSearchParams(location.search),t0=Date.now(),log=[];const say=(...a)=>log.push([Date.now(),...a]);
const server=q.get('cloud')?{}:{host:'127.0.0.1',port:+q.get('port'),path:'/',secure:false,config:{iceServers:[]}};
if(q.get('relay'))server.config={iceServers:[{urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}],iceTransportPolicy:'relay'};
const id=localStorage.id||=('dev-'+Math.random().toString(36).slice(2,12));
const net=peerNet(server);let links=0,closes=0,back=0,v=0,sent=0;
const d0=net.dial,c0=net.claim;const spy=cb=>({...cb,link(l){links++;const t=l;cb.link(l);const o=t.onclose;t.onclose=()=>{closes++;say('onclose');o?.();};},ok(){say('claimed');cb.ok();},taken(){say('taken');cb.taken();},fail(){say('fail');cb.fail();}});
net.claim=(i,cb)=>c0(i,spy(cb));net.dial=(i,cb)=>d0(i,{...spy(cb)});
const R=new Room({net,id,name:q.get('name'),ver:'t',pace:+q.get('pace')||.15,save:(c,s)=>{localStorage.room=JSON.stringify([c,s]);},on:(k,d)=>{if(k!=='change')say(k,d);
  const X=R.X;if(X&&R.seat>=0){const n=X.no*1e9+X.e*1e6+X.v;if(n<v){back++;say('went back',v,n);}v=n;}
  const s=[R.mode,R.status,!!(R.link||R.isHost)].join('|');if(s!==say.last){say.last=s;say('state',s);}
  if(!say.live&&X&&R.seat>=0&&!R.status&&(R.isHost?R.links.some(l=>l.in):R.link)){say.live=1;say('live',Date.now()-t0);}}});
let next=0,last=Date.now();const auto=q.get('auto')!=='0';
const tick=()=>{const t=Date.now(),gap=t-last;last=t;if(gap>3500){say('slept',gap);R.wake(gap);}R.tick();
  if(!T.auto||!R.X||R.seat<0||R.pend||t<next)return;const g=R.X.g;if(g.phase==='over'||!E.waitingOn(g).includes(R.seat))return;next=t+T.slow;const a=decide(g,R.seat,Math.random,'typical');if(a){sent++;R.do(a);}};
setInterval(tick,100);
const T=self.T={R,net,log,auto,slow:+q.get('slow')||150,E,sum:()=>({mode:R.mode,status:R.status,seat:R.seat,no:R.X?.no,e:R.X?.e,v:R.X?.v,round:R.X?.g.round,phase:R.X?.g.phase,away:R.X?.away,links,closes,back,sent,inLinks:R.links.filter(l=>l.in).length,up:R.handle?.up,net:net.stats(),err:R.lastErr&&String(R.lastErr.stack||R.lastErr),bytes:R.X&&JSON.stringify(R.X).length})};
if(localStorage.room&&q.get('fresh')!=='1'){const[c,s]=JSON.parse(localStorage.room);R.resume(c,s);}
