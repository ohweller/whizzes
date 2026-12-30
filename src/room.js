// Rooms. One phone (the host) applies every move, one at a time, and sends everyone the full game.
// This file knows nothing about screens or WebRTC: `net` is handed in, so it can be tested on a fake bad network.
import * as E from './engine.js';
import {decide,LEVELS,DEFAULT} from './bots.js';
import {mend,EVENTS,TWISTS,VERSIONS,MAX_PLAYERS,locoVersions} from './data.js';
import {POWER_KEYS,HELPER_KEYS,TOP_SPACE} from './essence.js';
import {cleanLook,wear} from './badge.js';
export const SLOTS=5, BEAT=2000, HOST_QUIET=20000, TURN_WAIT=6000, REOPEN=6000, COLD=90000, DAY=864e5, PROTO=1;
const ABC='BCDFGHJKLMNPQRSTVWXZ';
export const cleanName=s=>String(s??'').normalize('NFC').replace(/[\u{10000}-\u{10ffff}]/gu,c=>c.normalize('NFKC')).replace(/[^\p{L}\p{M}\p{N} .\-'’]|[\u{10000}-\u{10ffff}]/gu,'').replace(/\s+/g,' ').replace(/^[\p{M} ]+/u,'').slice(0,12).trim();
export const cleanCode=s=>String(s??'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);
export const slotId=(code,e)=>`whizzes1-${code}-${e%SLOTS}`;
/* ---- nothing from another phone is trusted ---- */
const okStr=s=>s.length<=40&&!/[<>&"`\\]/.test(s);
function plain(v,d=0){if(v===null||v===undefined||typeof v==='boolean')return true;if(typeof v==='number')return Number.isFinite(v)&&Math.abs(v)<=2**33;if(typeof v==='string')return okStr(v);
  if(d>9||typeof v!=='object')return false;if(Array.isArray(v))return v.length<=600&&v.every(x=>plain(x,d+1));return Object.entries(v).length<=80&&Object.entries(v).every(([k,x])=>/^\w{1,14}$/.test(k)&&k!=='__proto__'&&plain(x,d+1));}
const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b,CH=/^(w[123]|o[16]|[kpt]1|[gbry][124])$/,chips=a=>Array.isArray(a)&&a.length<=300&&a.every(c=>typeof c==='string'&&CH.test(c));
const ASK={near:q=>Array.isArray(q.opts)&&q.opts.every(k=>POWER_KEYS.includes(k)),ess:q=>Array.isArray(q.opts)&&q.opts.every(v=>int(v,0,TOP_SPACE)),event:q=>Array.isArray(q.opts)&&q.opts.every(o=>typeof o==='string'),peek:q=>chips(q.chips),putback:q=>chips([q.chip]),aside:q=>chips(q.chips),flip:q=>int(q.pts,0,99),fizzle:q=>int(q.pts,0,99)&&int(q.coins,0,99),start:()=>true,pick:q=>chips(q.opts),boost:q=>int(q.max,0,9),trade:q=>int(q.max,0,3),prize:()=>true,upgrade:q=>Array.isArray(q.opts)&&q.opts.every(chips),next:q=>int(q.max,1,4)&&chips(q.opts),pay:()=>true,back:q=>chips(q.opts),hold:q=>chips(q.chips),spend:q=>int(q.coins,0,999)};
const some=c=>c===undefined||chips([c]),pile=a=>a===undefined||chips(a),flag=b=>b===undefined||typeof b==='boolean';
const pot=a=>Array.isArray(a)&&a.length<=300&&a.every(x=>x&&chips([x.c])&&int(x.at,0,52)&&int(x.from,0,52)&&some(x.as)&&some(x.plus));
const REPK=['die','gain','none','tube','black','green','purple','leap','space','event','score','coins','boost','gift','near','ess','help','luck'];
const reps=a=>Array.isArray(a)&&a.length<=80&&a.every(r=>r&&REPK.includes(r.k)&&(r.chip===undefined||chips([r.chip]))&&(r.k!=='gift'&&r.k!=='luck'||int(r.from,0,MAX_PLAYERS-1))&&(r.k!=='tube'||int(r.n,1,12))&&(r.k!=='near'||POWER_KEYS.includes(r.pow))&&(r.k!=='help'||HELPER_KEYS.includes(r.h))&&(r.k!=='ess'||int(r.n,0,TOP_SPACE)&&int(r.at,0,TOP_SPACE)&&Array.isArray(r.colors)&&r.colors.every(c=>typeof c==='string'&&/^[ogbrypkt]$/.test(c))&&[r.seven,r.fizz,r.more].every(v=>int(v,0,9))&&(r.loco===undefined||int(r.loco,0,60)))&&['pts','ruby','start','tail','pay','go'].every(k=>r[k]===undefined||int(r[k],k==='pts'&&r.k==='event'?-9:0,99))&&(r.gave===undefined||chips([r.gave]))&&[r.wager,r.skunk].every(v=>v===undefined||int(v,0,9))&&[undefined,1,-1].includes(r.flip)&&(r.k!=='die'||['pt1','pt2','ruby','start','orange'].includes(r.f)));
const essenceOk=g=>{try{return E.soundEssence(g);}catch{return false;}};
export function soundGame(g){
  if(!g||typeof g!=='object'||!plain(g)||g.v!==1||typeof g.gid!=='string'||!int(g.seed,0,2**32)||!g.cfg||!int(g.cfg.rounds,1,12)||!int(g.round,1,g.cfg.rounds)||!['event','draw','score','shop','gems','over'].includes(g.phase))return false;
  const n=g.players?.length;if(!int(n,2,MAX_PLAYERS)||!'gbryp'.split('').every(k=>int(g.cfg.books?.[k],1,VERSIONS[k]))||!(g.cfg.books.k==null||[1,5,6].includes(g.cfg.books.k))||!(g.cfg.books.t==null||int(g.cfg.books.t,0,locoVersions(g.cfg.essence)))||!flag(g.cfg.big)||!flag(g.cfg.overflow)||!flag(g.cfg.coach)||!flag(g.cfg.essence)||!flag(g.cfg.helpers)||(g.cfg.essence||g.cfg.helpers)&&!essenceOk(g)||g.foot!==undefined&&!int(g.foot,0,60)||[g.skunk,...(Array.isArray(g.gold)?g.gold:[g.gold])].some(v=>v!==undefined&&!int(v,0,n-1))||g.cfg.springs!==undefined||!Array.isArray(g.rc)||g.rc.length!==n+1||!g.rc.every(x=>int(x,0,1e7))||(g.event!==null&&!Object.hasOwn(EVENTS,g.event))||!Array.isArray(g.deck)||!g.deck.every(e=>Object.hasOwn(EVENTS,e))||!int(g.first,0,n-1)||!g.cfg.twists||!Object.keys(g.cfg.twists).every(t=>Object.hasOwn(TWISTS,t)))return false;
  if(!g.supply||!Object.entries(g.supply).every(([c,v])=>CH.test(c)&&int(v,0,99))||!Array.isArray(g.hist)||g.hist.length>12||!g.hist.every(r=>Array.isArray(r)&&r.length===n&&r.every(Number.isFinite))||(g.phase==='over'&&!(Array.isArray(g.winners)&&g.winners.every(i=>int(i,0,n-1)))))return false;
  return g.players.every((p,i)=>p&&p.id===i&&typeof p.name==='string'&&(p.bot===null||Object.hasOwn(LEVELS,p.bot))&&chips(p.bag)&&pot(p.pot)&&chips(p.aside)&&[p.hold,p.bowl,p.next,p.lastBowl].every(pile)&&int(p.pts,0,999)&&int(p.rubies,0,199)&&int(p.start,0,52)&&int(p.tube,0,12)&&int(p.pos,0,52)&&['idle','draw','out'].includes(p.st)&&reps(p.rep)&&Array.isArray(p.asks)&&p.asks.length<20&&p.asks.every(q=>q&&Object.hasOwn(ASK,q.k)&&int(q.id,0,1e6)&&ASK[q.k](q))&&(p.stash==null||chips([p.stash]))&&(p.bet==null||int(p.bet,0,MAX_PLAYERS))&&[p.slid,p.slides,p.cut,p.found].every(v=>v===undefined||int(v,0,99))&&(p.give==null||chips([p.give]))&&[undefined,-1,0,1].includes(p.flip)&&(p.rope==null||Array.isArray(p.rope)&&p.rope.length<3&&p.rope.every(v=>int(v,0,n-1)))&&(p.strike==null||chips([p.strike.c]))&&(p.sip===undefined||[-1,0,2].includes(p.sip))&&(p.cart===null||chips(p.cart))&&(p.lastPot===undefined||pot(p.lastPot))&&(p.lastRep===undefined||reps(p.lastRep)));
}
export function sound(x){try{if(!x||typeof x!=='object'||!int(x.no,1,9999)||!int(x.e,0,1e5)||!int(x.v,0,1e7)||!soundGame(x.g))return false;const n=x.g.players.length;
  return int(x.host,0,n-1)&&['ids','acks','errs','sub','tag'].every(k=>Array.isArray(x[k])&&x[k].length===n)&&x.ids.every(i=>i===null||typeof i==='string'&&/^[\w-]{4,40}$/.test(i))&&x.acks.every(a=>int(a,0,1e7))&&x.errs.every(e=>e===null||typeof e==='string'&&okStr(e))&&x.tag.every(t=>int(t,0,1e5))&&(x.looks===undefined||Array.isArray(x.looks)&&x.looks.length===n&&x.looks.every(l=>l===null||cleanLook(l)!==null))&&Array.isArray(x.away)&&x.away.every(i=>int(i,0,n-1));}catch{return false;}}
const age=(a,b)=>a.no-b.no||a.e-b.e||a.v-b.v; // newer game, then newer host, then newer move
const read=s=>{try{if(typeof s!=='string'||s.length>3e5)return null;const m=JSON.parse(s);return m&&typeof m==='object'&&typeof m.t==='string'?m:null;}catch{return null;}};
const copy=x=>JSON.parse(JSON.stringify(x));

export class Room{
  constructor({net,id,name,look,ver,now=Date.now,rand=Math.random,save=()=>{},on=()=>{},older=()=>false,pace=1}){Object.assign(this,{older,net,id,name:cleanName(name)||'Friend',look:cleanLook(look),ver,now,rand,saveFn:save,on,pace});this.born=this.lastTick=now();this.hk=0;this.reset();}
  reset(){this.mode='off';this.code='';this.lobby=[];this.bots=[];this.cfg=null;this.X=null;this.links=[];this.link=null;this.cands=[];this.offer=null;this.pend=null;this.next=null;this.status='';this.handle?.close();this.handle=null;this.dialH?.close();this.dialH=null;this.scoutH?.close();this.scoutH=null;this.lastHost=0;this.lastDial=-1e9;this.lastBeat=0;this.lastScout=0;this.prev=null;this.freshTill=0;this.botAt=0;this.claiming=false;this.why='';this.cold=false;this.coldTries=0;this.lobbyOk=false;this.reclaim=0;this.retryHost=0;this.want=undefined;this.mine=null;this.claimed=false;}
  get seat(){return this.X?this.X.ids.indexOf(this.id):-1;}
  self(){return{id:this.id,name:this.name,look:this.look};}
  /* ---- icons ---- */
  worn(){return wear(this.X?this.X.g.players.map((p,i)=>({name:p.name,bot:p.bot,look:this.X.looks?.[i]})):[...this.lobby,...this.bots]);}
  dress(i,look){const X=this.X;if(!X||!look||i<0||X.looks?.[i]===look)return false;X.looks??=X.ids.map(()=>null);X.looks[i]=look;return true;}
  setLook(v){this.look=cleanLook(v)||this.look;if(!this.isHost)return this.tellLook();if(this.X){if(this.dress(this.seat,this.look))this.castX();}else{const p=this.lobby.find(q=>q.id===this.id);if(p)p.look=this.look;this.castLobby();}}
  // A guest repeats its icon until the host's copy shows it.
  tellLook(){if(this.mode==='guest'&&this.link&&this.look&&(this.X?this.seat>=0&&this.X.looks?.[this.seat]!==this.look:this.lobbyOk&&!this.lobby.some(p=>p.look===this.look)))this.put(this.link,{t:'look',look:this.look});}
  get isHost(){return this.mode==='host';}
  change(k='change',d){this.on(k,d);}
  store(left=false){if(this.code)this.saveFn(this.code,{left,x:this.X,at:this.now(),host:this.isHost,lobby:this.X?null:this.isHost?{who:this.lobby,bots:this.bots,cfg:this.cfg}:{},name:this.name});}
  setStatus(s){if(s!==this.status){this.status=s;this.change();}}
  /* ---- starting, joining, coming back ---- */
  create(cfg,code){this.reset();this.cfg=cfg;this.code=code||Array.from({length:4},()=>ABC[Math.floor(this.rand()*ABC.length)]).join('');this.lobby=[this.self()];this.claimed=!!code;this.mode='opening';this.host(0);}
  join(code){this.reset();this.code=cleanCode(code);this.mode='guest';this.lastHost=this.now();this.setStatus('Joining');this.dial();}
  resume(code,s){this.reset();this.code=code;if(s.name)this.name=cleanName(s.name)||this.name;if(s.x)mend(s.x.g);this.X=s.x&&sound(s.x)?s.x:null;this.lastHost=this.now();
    // After a long break, or after leaving, look for the others first. If nobody is there, reopen the room.
    this.cold=!!this.X&&this.seat>=0&&(!!s.left||this.now()-(s.at||0)>COLD);
    if(this.X&&!this.cold&&this.seat>=0&&this.X.host===this.seat){this.mode='guest';this.status='Reconnecting';this.host(this.X.e,true);}
    else if(!this.X&&s.host&&s.lobby){this.cfg=s.lobby.cfg;this.bots=s.lobby.bots||[];this.lobby=[this.self()];this.claimed=true;this.mode='opening';this.host(0,true);}
    else{this.mode='guest';this.status='Reconnecting';this.dial();}this.change();}
  // Leaving on purpose: my seat is kept and a bot plays it. A host first hands the room to someone who is connected.
  leave(){const X=this.X;if(this.mode==='opening'){this.reset();return this.change();} // never opened: nothing to keep, and an older save stays as it was
    if(this.isHost){const n=this.heir();if(X&&X.g.phase!=='over')X.sub[this.seat]=true;if(X)this.handOver(n);else{this.store(true);this.cast({t:'bye',lobby:this.links.find(o=>o.in)?.who??null});}}
    else{this.store(true);this.put(this.link,{t:'bye'});}this.reset();this.change();}
  here(i){return this.links.some(l=>l.in&&l.who===this.X?.ids[i]);}
  heir(){const n=this.X?.ids.length||0;for(let k=1;k<n;k++){const i=(this.seat+k)%n;if(this.here(i))return i;}return-1;}
  handOver(i){const X=this.X;if(i>=0){X.host=i;X.v++;}this.store(true);this.cast({t:'bye',next:i,x:X});}
  // Give the hosting to someone else and stay in the game.
  passHost(i){if(!this.isHost||!this.X||i===this.seat||!this.here(i)||this.now()<this.freshTill)return false;this.handOver(i);this.handle?.close();this.handle=null;this.claiming=false;this.links=[];this.scoutH?.close();this.scoutH=null;this.mode='guest';this.lastHost=this.now();this.lastDial=this.now()-4800;this.store();this.setStatus('Reconnecting');this.change();return true;}
  /* ---- hosting ---- */
  letGo(){this.reset();this.change('twin');}
  host(e,back,then){if(this.claiming)return;if(this.older())return this.letGo();this.claiming=true;const code=this.code;this.handle?.close();
    const h=this.net.claim(slotId(code,e),{
      ok:()=>{if(this.handle!==h)return h.close();this.claiming=false;const was=this.mode;this.mode='host';this.dialH?.close();this.dialH=null;this.link=null;this.cands=[];then?.();this.lastScout=was==='host'?this.lastScout:this.now()-1e9;this.setStatus('');this.lines();this.store();this.change();},
      taken:()=>{if(this.handle!==h)return h.close();this.claiming=false;this.handle?.close();this.handle=null;if(!this.X&&!back&&!this.claimed){return this.create(this.cfg);}this.mode='guest';this.setStatus('Reconnecting');this.dial();if(!this.X){this.reclaim=this.now()+4000;}},
      fail:()=>{if(this.handle!==h)return;this.claiming=false;if(this.mode!=='host')this.setStatus("Can't reach the room service");this.retryHost=this.now()+3000;this.hostArgs=[e,back,then];},
      twin:()=>{if(this.handle===h)this.letGo();}, // the same phone opened this room in a newer tab
      link:l=>this.greet(l)});this.handle=h;}
  greet(l){l.seen=this.now();l.onmsg=s=>{const m=read(s);if(!m||!this.isHost)return;l.seen=this.now();try{this.fromGuest(l,m);}catch(e){this.lastErr=e;}};l.onclose=()=>this.drop(l);this.links.push(l);}
  drop(l){if(!this.links.includes(l))return;this.links=this.links.filter(o=>o!==l);try{l.close();}catch{}if(!this.X){if(l.who&&!this.links.some(o=>o.who===l.who)){this.lobby=this.lobby.filter(p=>p.id===this.id||p.id!==l.who);this.castLobby();}}else this.lines();}
  put(l,m){try{l?.send(JSON.stringify(m));}catch{}}
  cast(m){for(const l of this.links)if(l.in)this.put(l,m);}
  castLobby(){this.cast({t:'lobby',who:this.lobby.map(p=>p.name),looks:this.lobby.map(p=>p.look||null),bots:this.bots,cfg:this.cfg});this.store();this.change();}
  castX(){this.X.v++;this.store();this.cast({t:'x',x:this.X});this.change();}
  lines(){if(!this.isHost||!this.X)return;if(this.cold&&!this.missing().length)this.cold=false;const a=this.X.ids.map((id,i)=>id&&i!==this.seat&&!this.links.some(l=>l.in&&l.who===id)?i:-1).filter(i=>i>=0);if(a.join()!==this.X.away.join()){this.X.away=a;this.castX();}}
  fromGuest(l,m){
    if(m.t==='pong'){l.rtt=this.now()-(+m.at||0);return;}
    if(m.t==='bye'){const i=this.X&&l.in?this.X.ids.indexOf(l.who):-1;l.in=false;if(i>=0&&this.X.g.phase!=='over')this.X.sub[i]=true;return this.drop(l);}
    if(m.t==='scout'){return this.put(l,{t:'here',e:this.X?.e??0,no:this.X?.no??0,v:this.X?.v??0});}
    if(m.t==='hi')return this.hello(l,m);
    if(m.t==='sync'&&l.in&&this.X)return this.put(l,{t:'x',x:this.X});
    if(m.t==='look'&&l.in){const v=cleanLook(m.look);if(!v)return;if(this.X){if(this.dress(this.X.ids.indexOf(l.who),v))this.castX();return;}const p=this.lobby.find(q=>q.id===l.who);if(p&&p.look!==v){p.look=v;this.castLobby();}return;}
    if(m.t==='act'&&l.in&&this.X){const i=this.X.ids.indexOf(l.who);if(i<0||m.no!==this.X.no||!Number.isInteger(m.s))return;
      if(m.s<=this.X.acks[i])return this.put(l,{t:'x',x:this.X}); // a repeat: already done
      if(m.s!==this.X.acks[i]+1)return this.put(l,{t:'x',x:this.X});if(this.now()<this.freshTill)return;this.apply(i,m.a);}
  }
  hello(l,m){
    if(m.p!==PROTO||m.ver!==this.ver){this.put(l,{t:'ver',ver:this.ver});this.change('version',String(m.ver).slice(0,12));return;}
    if(typeof m.id!=='string'||!/^[\w-]{4,40}$/.test(m.id))return;const born=+m.born||0,k=+m.k||0,twin=this.links.find(o=>o!==l&&o.who===m.id);
    if(twin&&(twin.born>born||twin.born===born&&twin.k>k)){l.in=false;this.links=this.links.filter(q=>q!==l);l.close();return;} // an old hello that arrived late
    l.who=m.id;l.born=born;l.k=k;
    for(const o of this.links)if(o!==l&&o.who===l.who){if(o.born!==born)this.put(o,{t:'twin'});o.in=false;this.links=this.links.filter(q=>q!==o);}
    const x=this.X;
    if(m.x&&x&&sound(m.x)&&m.x.ids.includes(this.id)){const fresh=this.prev&&this.now()<this.freshTill&&m.x.no===x.no&&m.x.e===this.prev.e&&m.x.v>this.prev.v;
      if(fresh||(age(m.x,x)>0)){const e=Math.max(x.e,m.x.e+(m.x.e>=x.e&&!fresh&&!this.cold?1:0)),subs=this.cold?x.sub:null; // in a reopened room, the copy that got furthest wins, whoever brings it
        this.prev=fresh?{e:m.x.e,v:m.x.v}:null;this.X=m.x;if(subs)this.X.sub=subs;this.X.e=e;this.X.host=this.seat;this.X.v=Math.max(x.v,m.x.v)+1;if(!fresh&&e!==x.e&&e%SLOTS!==x.e%SLOTS){const X=this.X;l.in=false;this.cast({t:'moved'});return this.host(e,true,()=>{this.X=X;});}this.lines();this.castX();}}
    if(this.X)return this.seatFor(l,m);
    const old=this.lobby.find(p=>p.id===l.who);if(!old&&this.lobby.length+this.bots.length>=MAX_PLAYERS)return this.put(l,{t:'no',why:'That room is full.'});
    const base=cleanName(m.name)||'Friend';let nm=base;for(let k=2;[...this.lobby,...this.bots].some(p=>p!==old&&p.name===nm);k++)nm=base.slice(0,10)+' '+k;const look=cleanLook(m.look);if(old){old.name=nm;old.look=look||old.look;}else this.lobby.push({id:l.who,name:nm,look});l.in=true;this.castLobby();
  }
  offers(){const W=this.worn();return this.X.g.players.map((p,i)=>({i,name:p.name,look:W[i].t+':'+W[i].c,bot:!!p.bot,tag:this.X.tag[i],on:!p.bot&&(i===this.seat||this.links.some(l=>l.in&&l.who===this.X.ids[i]))})).filter(o=>o.i!==this.seat);}
  seatFor(l,m){const X=this.X;let i=X.ids.indexOf(l.who);
    if(i<0&&m.claim&&Number.isInteger(m.claim.i)&&m.claim.i!==this.seat&&X.g.players[m.claim.i]){const c=m.claim;
      if(c.tag===X.tag[c.i]){const free=!X.ids[c.i],old=this.links.find(o=>o.in&&o.who===X.ids[c.i]);if(old){this.put(old,{t:'lost'});old.in=false;}
        i=c.i;X.ids[i]=l.who;X.tag[i]++;X.sub[i]=false;const p=X.g.players[i];if(free){p.bot=null;const nm=cleanName(m.name);if(nm&&!X.g.players.some(q=>q.name===nm))p.name=nm;}X.acks[i]=0;if(X.looks)X.looks[i]=null;this.dress(i,cleanLook(m.look));l.in=true;this.lines();this.castX();return;}}
    if(i<0)return this.put(l,{t:'seats',list:this.offers()});
    l.in=true;if(X.sub[i])X.sub[i]=false;this.dress(i,cleanLook(m.look));const a=X.away.length;this.lines();if(X.away.length===a)this.castX();}
  /* ---- the game ---- */
  start(cfg=this.cfg){if(!this.isHost)return;const again=!!this.X,seats=again?this.X.g.players.map((p,i)=>({name:p.name,bot:p.bot||(this.X.ids[i]?null:DEFAULT),id:this.X.ids[i]})):[...this.lobby.map(p=>({name:p.name,bot:null,id:p.id,look:p.look})),...this.bots.map(b=>({...b,id:null}))];if(seats.length<2||seats.length>MAX_PLAYERS)return;
    const n=seats.length,o=this.X;this.X={no:(o?.no||0)+1,e:o?.e||0,v:(o?.v||0),host:seats.findIndex(s=>s.id===this.id),ids:seats.map(s=>s.id),acks:o?o.acks.map(()=>0):Array(n).fill(0),errs:Array(n).fill(null),sub:o?o.sub.map((x,i)=>x===true||o.away.includes(i)):Array(n).fill(false),tag:o?o.tag:Array(n).fill(0),looks:o?o.looks||Array(n).fill(null):seats.map(s=>s.look||null),away:[],
      g:E.newGame({...cfg,seed:Math.floor(this.rand()*2**32),gid:Math.floor(this.rand()*2**40).toString(36),players:seats.map(({name,bot})=>({name,bot}))})};this.pend=null;this.lines();this.castX();}
  apply(i,a,own){const X=this.X,g=copy(X.g);let r;try{r=a&&typeof a==='object'&&typeof a.t==='string'?E.act(g,i,a):{ok:false,err:'Not allowed'};}catch{r={ok:false,err:'Not allowed'};}
    if(r.ok){X.g=g;this.prev=null;}if(!own){X.acks[i]++;}X.errs[i]=r.ok?null:r.err;this.castX();return r;}
  // My own move. Guests keep resending it until the host confirms.
  do(a){if(!this.X||this.seat<0)return{ok:false,err:'No game'};if(this.isHost){if(this.cut())return{ok:false,err:'Reconnecting'};if(this.now()<this.freshTill)return{ok:false,err:'One moment'};return this.apply(this.seat,a,true);}
    if(this.pend){if(a.t==='roll'&&this.pend.a.t==='roll')return{ok:true,wait:true};if(this.pend.a.t!=='roll'||this.next)return{ok:false,err:'Still sending your last move'};this.next=a;return{ok:true,wait:true};} // tapping the die never holds up the next move
    this.pend={no:this.X.no,s:this.X.acks[this.seat]+1,a,at:this.now()};this.put(this.link,{t:'act',...this.pend});return{ok:true,wait:true};}
  cut(){return this.isHost&&this.handle?.up===false&&this.X?.ids.some((id,i)=>id&&i!==this.seat)&&!this.links.some(l=>l.in&&this.now()-l.seen<6000);}
  // A bot can play for someone who is away: true until they are back, 'once' for this round only.
  playFor(i,on){if(this.isHost&&this.X.away.includes(i)){this.X.sub[i]=on==='once'?this.X.g.round:!!on;this.castX();}}
  // A bot seat can be opened for a person to claim, and an open seat given back to a bot. Never a seat somebody owns.
  openSeat(i,open){const X=this.X,p=X?.g.players[i];if(!this.isHost||!p||X.ids[i])return;p.bot=open?null:DEFAULT;X.sub[i]=false;this.castX();}
  missing(){return this.X?this.X.g.players.map((p,i)=>!p.bot&&!this.X.sub[i]&&i!==this.seat&&!this.here(i)?i:-1).filter(i=>i>=0):[];}
  playOn(){if(!this.isHost||!this.X)return;for(const i of this.missing())if(this.X.ids[i])this.X.sub[i]=true;else this.X.g.players[i].bot=DEFAULT;this.castX();}
  runBots(){const X=this.X,g=X.g;if(g.phase==='over'||this.now()<this.freshTill)return;
    if(X.sub.some(s=>typeof s==='number'&&s!==g.round)){X.sub=X.sub.map(s=>typeof s==='number'&&s!==g.round?false:s);return this.castX();}if(this.now()<this.botAt)return;
    const w=E.waitingOn(g).filter(i=>g.players[i].bot||X.sub[i]);if(!w.length)return;const i=w[Math.floor(this.rand()*w.length)];
    const key=g.round+g.phase;if(this.bkey!==key){this.bkey=key;if(g.phase==='draw'){this.botAt=this.now()+(g.players.some((p,j)=>!p.bot&&!X.sub[j])?1500:300)*this.pace;return;}}
    let a=null;try{a=decide(g,i,this.rand,g.players[i].bot||DEFAULT);}catch{}if(!a)return;this.apply(i,a,true);
    const people=g.players.some((p,j)=>!p.bot&&!X.sub[j]&&p.st==='draw');this.botAt=this.now()+(g.phase==='draw'&&!E.lockstep(g)?(people?1200:260)/w.length:120)*this.pace*(.7+this.rand()*.6);}
  /* ---- being a guest ---- */
  dial(){this.lastDial=this.now();this.dialH?.close();this.cands=[];const ids=Array.from({length:SLOTS},(_,k)=>slotId(this.code,k));
    this.dialH=this.net.dial(ids,{link:l=>{l.seen=this.now();l.onmsg=s=>{const m=read(s);if(m&&this.mode==='guest'){l.seen=this.now();try{this.fromHost(l,m);}catch(e){this.lastErr=e;}}};l.onclose=()=>{this.cands=this.cands.filter(c=>c!==l);if(this.link===l){this.link=null;this.setStatus('Reconnecting');this.lastDial=Math.min(this.lastDial,this.now()-3000);}};this.cands.push(l);this.put(l,{t:'scout'});},fail:()=>{if(!this.X)this.why='service';}});}
  hi(claim){this.put(this.link,{t:'hi',p:PROTO,ver:this.ver,id:this.id,born:this.born,k:++this.hk,name:this.name,look:this.look,x:this.X&&this.seat>=0?this.X:undefined,claim});}
  fromHost(l,m){
    if(m.t==='here'){l.rank=[+m.no||0,+m.e||0,+m.v||0];l.heard=this.now();const best=c=>c.rank;const cmp=(a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2];
      if(this.link&&this.link!==l&&cmp(best(l),best(this.link))<=0){l.close();this.cands=this.cands.filter(c=>c!==l);return;}
      if(this.link!==l){const o=this.link;this.link=l;if(o){this.cands=this.cands.filter(c=>c!==o);o.close();}this.hi(this.want);}return;}
    if(l!==this.link)return;this.lastHost=this.now();this.cold=false;this.coldTries=0;
    if(m.t==='x'){if(!sound(m.x))return;const mine=this.X;if(m.x.ids.indexOf(this.id)<0)return;if(mine&&age(m.x,mine)<0&&this.seat>=0)return;this.X=m.x;this.gotX=this.now();this.offer=null;this.want=undefined;const p=this.pend;if(p&&(p.no!==m.x.no||m.x.acks[this.seat]>=p.s)){this.pend=null;const n=this.next,err=p.no===m.x.no&&!n?m.x.errs[this.seat]:null;this.next=null;if(err)this.change('refused',err);if(n&&p.no===m.x.no)this.do(n);}
      if(this.pend&&this.pend.s!==m.x.acks[this.seat]+1)this.pend.s=m.x.acks[this.seat]+1;this.store();this.status='';this.change();return;}
    if(m.t==='beat'){this.put(l,{t:'pong',at:m.at});this.tellLook();if(this.X&&(m.no!==this.X.no||m.e!==this.X.e||m.v>this.X.v)){if(this.behind||m.no!==this.X.no||m.e!==this.X.e||this.now()-(this.gotX||0)>1500)this.put(l,{t:'sync'});this.behind=true;}else this.behind=false;if(!m.no&&!this.lobbyOk)this.hi();if(m.no&&!this.X&&!this.offer)this.hi(this.want);if(this.status&&this.X)this.setStatus('');return;}
    if(m.t==='lobby'){this.lobbyOk=true;this.coach=m.cfg?.coach===true;this.X=null;this.lobby=(Array.isArray(m.who)?m.who:[]).slice(0,MAX_PLAYERS).map((n,i)=>({name:cleanName(n),look:cleanLook(m.looks?.[i])}));this.bots=(Array.isArray(m.bots)?m.bots:[]).slice(0,MAX_PLAYERS-1).map(b=>({name:cleanName(b?.name),bot:Object.hasOwn(LEVELS,b?.bot)?b.bot:DEFAULT}));this.status='';this.store();this.change();return;}
    if(m.t==='seats'){this.want=undefined;this.offer=(Array.isArray(m.list)?m.list:[]).slice(0,MAX_PLAYERS).filter(o=>o&&int(o.i,0,MAX_PLAYERS-1)&&int(o.tag,0,1e5)).map(o=>({i:o.i,tag:o.tag,bot:!!o.bot,on:!!o.on,name:cleanName(o.name),look:cleanLook(o.look)}));if(this.X&&this.seat>=0){this.X=null;this.change('lost');}this.status='';this.change('seats');return;}
    if(m.t==='lost'||m.t==='twin'||m.t==='no'||m.t==='ver'){const c=this.code;const why=m.t==='no'&&typeof m.why==='string'&&okStr(m.why)?m.why:'';this.reset();this.code='';this.change(m.t==='ver'?'version':m.t,m.t==='ver'?String(m.ver).slice(0,12):why||c);return;}
    if(m.t==='bye'){l.close();this.link=null;
      if(!this.X){if(!m.lobby){this.reset();this.change('closed');return;}
        this.lobbyOk=false;this.lastDial=this.now()-4000;this.setStatus('Reconnecting');if(m.lobby===this.id){this.lobby=[this.self()];this.claimed=true;this.host(0,true);}return;}
      if(this.seat>=0&&sound(m.x)&&m.x.ids[this.seat]===this.id&&age(m.x,this.X)>=0){this.X=m.x;this.store();}
      // The next host takes over on the next tick. Everyone else waits for them, and steps in only if they don't show up.
      if(int(m.next,0,MAX_PLAYERS-1)){this.lastHost=this.now()-HOST_QUIET+9000;this.lastDial=this.now()-4800;}else this.lastHost=this.now()-HOST_QUIET+2500;
      this.setStatus('Reconnecting');this.change();return;}
    if(m.t==='moved'){l.close();this.link=null;this.lastDial=-1e9;}
  }
  claimSeat(i){const o=this.offer?.find(q=>q.i===i);if(!o)return;this.want={i,tag:o.tag};this.hi(this.want);}
  takeOver(){const cold=this.cold,e=this.X.e+(cold&&this.coldTries++<3?0:1),prev={e:this.X.e,v:this.X.v};this.host(e,true,()=>{const X=this.X;this.prev=prev;if(cold)X.sub=X.sub.map(()=>false);X.sub[this.seat]=false;X.e=e;X.host=this.seat;X.v+=1;this.freshTill=this.now()+3500;this.links=[];const p=this.pend,n=this.next;this.pend=this.next=null;if(p&&p.no===X.no)this.mine=n||p.a;});}
  /* ---- a clock tick, a few times a second ---- */
  tick(){if(this.mode!=='off'&&this.older())return this.letGo(); // before anything else: two tabs share one seat and one id
    const t=this.now(),gap=t-this.lastTick;this.lastTick=t;if(gap>5000)this.wake(gap); // the clock stood still: this phone slept, and nobody else went quiet
    if(this.mode==='off'&&!this.claiming)return;
    if(this.retryHost&&t>=this.retryHost){this.retryHost=0;this.host(...this.hostArgs);}
    if(this.reclaim&&t>=this.reclaim&&!this.X&&this.mode==='guest'&&!this.link){this.reclaim=0;return this.host(0,true);}
    if(this.isHost){
      if(t-this.lastBeat>=BEAT){this.lastBeat=t;this.cast({t:'beat',at:t,no:this.X?.no||0,e:this.X?.e||0,v:this.X?.v||0});for(const l of [...this.links])if(t-l.seen>14000)this.drop(l);this.lines();if(!this.cold&&this.dress(this.seat,this.look))this.castX();const c=this.cut();if(c!==(this.status==='Reconnecting'))this.setStatus(c?'Reconnecting':'');
        if(this.handle?.up===false&&!this.claiming&&t-(this.lastUp||0)>4000){this.lastUp=t;if(c||!this.links.some(l=>l.in))this.host(this.X?.e||0,true);else this.handle.check?.();}}
      if(this.X&&(this.X.away.length||t-this.lastScout>1e8)&&t-this.lastScout>9000)this.scout();
      if(this.mine&&t>=this.freshTill){const a=this.mine;this.mine=null;this.apply(this.seat,a,true);}
      if(this.X&&!this.cut())this.runBots();return;}
    if(this.mode!=='guest')return;
    if(this.pend&&this.link&&t-this.pend.at>1300){this.pend.at=t;this.put(this.link,{t:'act',no:this.pend.no,s:this.pend.s,a:this.pend.a});}
    for(const c of this.cands)if(!c.heard&&t-(c.asked||0)>1500){c.asked=t;this.put(c,{t:'scout'});}
    if(this.link&&t-this.link.seen>9000){const l=this.link;this.link=null;l.close();this.setStatus('Reconnecting');}
    if(this.link&&!this.X&&!this.offer&&!this.lobbyOk&&t-(this.hiAt||0)>2500){this.hiAt=t;this.hi(this.want);}
    if(this.link&&this.want&&t-(this.hiAt||0)>2500){this.hiAt=t;this.hi(this.want);}
    if(!this.link&&!this.claiming&&t-this.lastDial>6000)this.dial();
    if(this.X&&this.seat>=0&&!this.link&&!this.claiming){const X=this.X,line=X.ids.map((id,i)=>id&&i!==X.host?i:-1).filter(i=>i>=0),turn=Math.max(0,line.indexOf(this.seat));if(this.cold?t-this.lastHost>REOPEN+turn*1500:X.host===this.seat||t-this.lastHost>HOST_QUIET+turn*TURN_WAIT){this.lastHost=this.cold?t:t-HOST_QUIET+8000-turn*TURN_WAIT;this.takeOver();}}
  }
  // A host looks for a newer host, in case the others moved on while this phone was asleep.
  scout(){this.lastScout=this.now();this.scoutH?.close();const mine=slotId(this.code,this.X?.e||0),ids=Array.from({length:SLOTS},(_,k)=>slotId(this.code,k)).filter(i=>i!==mine);
    this.scoutH=this.net.dial(ids,{link:l=>{l.onmsg=s=>{const m=read(s);if(m?.t==='here'&&this.isHost&&this.X&&((+m.no)-this.X.no||(+m.e)-this.X.e)>0){this.handle?.close();this.handle=null;this.claiming=false;this.retryHost=0;this.links=[];this.scoutH?.close();this.scoutH=null;this.mode='guest';this.lastHost=this.now();this.setStatus('Reconnecting');this.dial();}else l.close();};this.put(l,{t:'scout'});},fail:()=>{}});}
  // The phone woke up or came back to this page.
  wake(slept=1e9){const t=this.now();if(slept>3500){if(t-(this.wokeAt??-1e9)<1000)return;this.wokeAt=t;}if(this.mode==='guest'){this.lastHost=t;if(slept>3500&&(!this.link||t-this.link.seen>3000)){this.link?.close();this.link=null;this.dial();}}
    else if(this.isHost&&slept>3500){for(const l of this.links)l.seen=t;if(this.X)this.scout();this.handle?.check?.();}}
}
