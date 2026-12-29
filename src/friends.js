// Playing with friends: the join, lobby and in-game room controls. ui.js hands in the shared bits; room.js holds the rules.
import {Room,cleanCode,cleanName} from './room.js';
import {peerNet} from './peernet.js';
import {LEVELS,DEFAULT,STYLES} from './bots.js';
const mix=(level,style)=>{const k=style&&style!=='balanced'?level+':'+style:level;return Object.hasOwn(LEVELS,k)?k:level;};
import {MAX_PLAYERS} from './data.js';
import {readLook,firstTag} from './badge.js';
import {newer} from './fresh.js';
const DAY=864e5,BOTS=['Odo','Pim','Vesna','Bram','Tilly'];
export function friends(U){ // U: store,esc,btn,ic,sheet,set,cfg(),toast,render,VERSION,S,onGame,onQuit,color
  const{store,esc,btn,ic,S}=U;const TAB=Math.random().toString(36).slice(2);let room=null,net=null,beat=0,hidden=0,pill='',sentAt=0,last='';
  const myId=()=>{let i=store.get('id',null);if(!/^[a-z0-9]{12,30}$/.test(i||'')){i=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>(b%36).toString(36)).join('');store.set('id',i);}return i;};
  const saves=()=>{const L=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k?.startsWith('whizzes.room.')){const s=store.get(k.slice(8),null);if(s&&!s.x?.g?.cfg?.springs&&Date.now()-s.at<DAY&&/^[A-Z]{4}$/.test(k.slice(13)))L.push({code:k.slice(13),...s});else{localStorage.removeItem(k);localStorage.removeItem('whizzes.tab.'+k.slice(13));i=-1;}}}}catch{}return L.sort((a,b)=>b.at-a.at);};
  const server=()=>{const q=new URLSearchParams(location.search),p=q.get('sig');return p&&/^(127\.0\.0\.1|localhost)$/.test(location.hostname)?{host:q.has('pub')?'pub.localhost':'127.0.0.1',port:+p,path:'/',secure:false}:{};};
  function open(){beat||=setInterval(pulse,250);net??=peerNet(server());room=new Room({net,id:myId(),name:U.set.name,look:U.look(),ver:U.VERSION,save:(c,d)=>store.set('room.'+c,d),on:hear,older(){const t=this.code&&store.get('tab.'+this.code,null);return!!t&&t!==TAB;}});return room;}
  const lost=()=>navigator.onLine===false?'No internet':'Reconnecting';
  const NONET='<p class="lead nonet" role="status">You are offline. Rooms need the internet. Passing one phone, or playing against bots, works without it.</p>';
  // Says so and stops when the phone has no connection at all.
  const cut=()=>{if(navigator.onLine!==false)return false;S.sheet={k:'msg',t:'No internet',d:'A room needs the internet. You can still pass one phone, or play against bots.'};return true;};
  const passBtn=c=>S.want?'':`<h3>All on one phone</h3>${btn('pass','Pass one phone',c)}<p class="note">For a plane or a long drive. Works with no internet.</p>`;
  const mine=c=>store.set('tab.'+c,TAB); // the tab that opened a room last keeps it
  const MSG={lost:['Your seat moved','You opened this room on another phone, so this one let go of the seat.'],twin:['Open somewhere else','This room is open in another tab or window. Carry on there.'],closed:['The room closed','The host left before the game started.']};
  function hear(k,d){if(!room)return;if(room.code)last=room.code;if(k==='version')U.fresh.check(true);if(k==='refused'){U.unstick();U.toast(d||'That move was not allowed');}
    if(room.mode==='off'){const m=k==='no'?['Could not join',d||'That room would not let you in.']:MSG[k];quit();if(k==='version')S.sheet={k:'clash',code:last,newer:newer(d,U.VERSION)};else if(m)S.sheet={k:'msg',t:m[0],d:m[1]};U.render();return;}
    if(room.code){store.set('cur',room.code);try{if(location.hash!=='#'+room.code)history.replaceState(null,'','#'+room.code);}catch{}}
    U.onGame(room);}
  // The room's heartbeat. It stops by itself when there is no room.
  function pulse(){if(!room){clearInterval(beat);beat=0;return;}room.tick();const p=api.pillNow()+(room&&!room.X?room.status+(performance.now()-(S.joinAt||0)>14000):'');if(p!==pill){pill=p;U.render();}U.nudge(performance.now()-sentAt);}
  function quit(){store.del('cur');try{history.replaceState(null,'',location.pathname+location.search);}catch{}room=null;U.onQuit();}
  // Exactly four letters after the #, whatever a chat app put behind them.
  const codeIn=h=>/^#([A-Za-z]{4})(?![A-Za-z])/.exec(h)?.[1].toUpperCase()||'';
  const nameOf=i=>room.X.g.players[i].name,list=a=>a.length<3?a.join(' and '):a.slice(0,-1).join(', ')+' and '+a.at(-1);
  const link=()=>location.origin+location.pathname+'#'+room.code;
  const codeBox=()=>`<div class="code"><small>Room code</small><b class="disp">${esc(room.code)}</b>${btn('share','Share the link','go')}</div>`;
  const setName=()=>{const v=cleanName(document.querySelector('#nm')?.value??U.set.name);if(!v||v==='You'){U.toast('Type your name first');document.querySelector('#nm')?.focus();return false;}U.set.name=v;store.set('set',U.set);return true;};
  const api={
    get room(){return room;},get pend(){return!!room?.pend;},pendIs:t=>(room?.next||room?.pend?.a)?.t===t,
    act(a){const r=room.do(a);if(r.ok)sentAt=performance.now();return r;},
    label(i){const X=room?.X;if(!X)return'';return X.sub[i]?'Bot playing':X.away.includes(i)?'Away':'';},
    recent(){const L=saves().filter(s=>s.x?.g?.phase!=='over').slice(0,3); // finished games are done with
      return L.length?`${U.S.screen==='games'?'':'<h3>Your rooms</h3>'}${L.map(s=>{const g=s.x?.g,h=Math.max(1,Math.ceil((DAY-(Date.now()-s.at))/36e5));return`<button class="row rm" data-a="back2:${s.code}"><b class="disp">${s.code}</b><span class="tx"><span>${g?`Round ${+g.round||1} of ${+g.cfg?.rounds||9}`:'Not started'}</span><small>${g?esc(g.players.map(p=>p.name).join(', ')):'Lobby'} · kept ${h} h</small></span><span class="chev">›</span></button>`;}).join('')}`:'';},
    joinView(){return`<div class="page fr"><header class="top"><button class="close" data-a="homeover" aria-label="Back">${ic('x')}</button><h1 class="disp">Play with friends</h1></header>
      <label class="fld"><span>Your name</span><input id="nm" maxlength="12" autocomplete="nickname" autocapitalize="words" placeholder="Name" value="${U.set.name==='You'?'':esc(U.set.name)}"></label>${U.iconRow()}${U.fresh.offline?NONET+passBtn('go big'):''}
      ${S.want?'':btn('newroom','Start a room','go big')}
      <h3>${S.want?'Room '+esc(S.want):'Or join one'}</h3><div class="join">${S.want?'':`<input id="cd" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="CODE" aria-label="Room code">`}${btn('joinroom','Join',S.want?'go big':'')}</div>${U.fresh.offline?'':passBtn('big')}${S.want?'':api.recent()}</div>`;},
    lobbyView(){const top=`<header class="top"><button class="close" data-a="leaveroom" aria-label="Leave room">${ic('x')}</button><h1 class="disp">${room.offer?'Pick your seat':'Your room'}</h1></header>`;
      if(room.offer)return`<div class="page fr">${top}<p class="lead">This game has started. Which seat is yours?</p>${room.offer.map(o=>`<button class="row" data-a="claim:${o.i}">${U.face(readLook(o.look)||{t:firstTag(o.name),c:o.i},'av')}<span class="tx"><b>${esc(o.name)}</b><span>${o.bot?'A bot has this seat. Take over':o.on?'Playing on another phone':'Away'}</span></span><span class="chev">›</span></button>`).join('')}<p class="note">Taking a seat moves it to this phone.</p></div>`;
      if(!room.lobby.length||room.mode==='opening'||(!room.isHost&&room.status)){const slow=performance.now()-(S.joinAt||0)>14000;return`<div class="page fr">${top}${codeBox()}<div class="hold">${U.fresh.offline?'No internet. Friends rooms need it. This carries on when you are back online.':room.X?'Getting your game back':room.mode==='opening'&&room.status?esc(room.status)+'. Trying again':room.isHost||room.claiming?'Opening your room':slow?'Still looking. Check the code, and that someone has the room open.':'Joining'}</div></div>`;}
      const H=room.isHost,n=room.lobby.length+room.bots.length,W=room.worn();
      return`<div class="page fr">${top}${codeBox()}${H&&room.handle?.up===false?'<p class="note">Reconnecting</p>':''}<h3>Players</h3><ul class="seats">${room.lobby.map((p,i)=>`<li>${U.face(W[i],'av')}<b>${esc(p.name)}</b><small>${i===0?'Host':''}</small></li>`).join('')}${room.bots.map((b,i)=>`<li>${U.face(W[room.lobby.length+i],'av')}<b>${esc(b.name)}</b>${H?btn('bedit:'+i,LEVELS[b.bot].t+' bot')+`<button class="close" data-a="bdel:${i}" aria-label="Remove ${esc(b.name)}">${ic('x')}</button>`:`<small>${LEVELS[b.bot].t} bot</small>`}</li>`).join('')}</ul>${(H?U.cfg().coach:room.coach)?'<p class="note">The coach is on for everyone in this room.</p>':''}${U.iconRow()}
        ${H?`<div class="pair">${btn('badd','Add a bot','',n<MAX_PLAYERS?'':'disabled')}${btn('netsetup','Game setup')}</div><p class="note">${n<2?'Share the code, or add a bot.':'You can start whenever everyone is in.'}</p><div class="dock">${btn('netstart','Start game','go',n<2?'disabled':'')}</div>`:`<div class="hold">Waiting for ${esc(room.lobby[0]?.name||'the host')} to start<small>Everyone is ready.</small></div>`}</div>`;},
    botSheet(s){const b=s.solo!==undefined?U.solo(s.solo):room?.bots[s.i];if(!b)return'';const L=LEVELS[s.lv],row=(a,k,t,d,on)=>`<button class="row ver ${on?'on':''}" data-a="${a}:${k}" aria-pressed="${!!on}"><span class="tx"><b>${t}</b><span>${d}</span></span></button>`;
      return U.sheet('Bot',`<label class="fld"><span>Name</span><input id="bn" maxlength="12" autocomplete="off" value="${esc(s.nm??b.name)}"></label><h3>Level</h3>${Object.entries(LEVELS).map(([k,l])=>row('blvl',k,l.t,l.about||l.d||'',L.level===k)).join('')}<h3>Style</h3>${Object.entries(STYLES).map(([k,y])=>row('bsty',k,y.name,y.about,(L.style||'balanced')===k)).join('')}`,{key:'bot'+(s.solo??s.i),c:'tall',foot:btn('bsave','Done','go')});},
    // The part of Scores that belongs to a room.
    strip(){return`<div class="strip"><span>Room</span><b class="disp">${esc(room.code)}</b>${btn('share','Share')}</div>`;},
    menu(){const X=room.X,W=room.worn(),H=room.isHost;return`<h3>Who is here</h3><ul class="seats">${X.g.players.map((p,i)=>{const own=X.ids[i],on=i===room.seat||i===X.host||(own&&!X.away.includes(i)),b=[];
        if(H&&i!==room.seat&&X.g.phase!=='over'){if(p.bot)b.push(btn('seat:open:'+i,'Open seat'));else if(!own)b.push(btn('seat:bot:'+i,'Give to a bot'));else if(X.away.includes(i))b.push(X.sub[i]?btn('seat:stop:'+i,'Stop bot'):btn('seat:cover:'+i,'Let a bot play')+btn('seat:once:'+i,'This round only'));else b.push(btn('seat:host:'+i,'Make host'));}
        return`<li>${U.face(W[i],'av')}<b>${esc(p.name)}</b><small>${i===X.host?'Host':p.bot?LEVELS[p.bot].t+' bot':!own?'Open seat':X.sub[i]?'Bot playing':on?'Here':'Away'}</small>${b.length?`<div class="acts">${b.join('')}</div>`:''}</li>`;}).join('')}</ul>`;},
    pillNow(){if(!room)return'';if(room.X&&room.seat>=0){if(room.isHost&&room.cut())return lost();if(!room.isHost&&(room.status||!room.link))return lost();if(room.pend&&performance.now()-sentAt>1200)return'Slow connection';}return'';},
    // One quiet line at the top of the game, only when there is something to say.
    bar(waitMe){const p=api.pillNow();if(p)return`<div class="netp" role="status">${p}</div>`;if(!room?.X||room.X.g.phase==='over')return'';const m=room.isHost?room.missing():[];
      if(m.length&&room.cold)return`<div class="netp act"><span>Waiting for ${esc(list(m.map(nameOf)))} to come back</span>${btn('playon','Play on with bots')}</div>`;
      const w=m.find(i=>U.waitingOn(room.X.g).includes(i));if(w!==undefined&&U.waitingOn(room.X.g).every(i=>m.includes(i)))return`<div class="netp act"><span>${esc(nameOf(w))} is ${room.X.ids[w]?'away':'an open seat'}</span>${btn('seat:'+(room.X.ids[w]?'cover':'bot')+':'+w,'Let a bot play')}</div>`;
      return waitMe?'<div class="netp me" role="status">Everyone is waiting for you</div>':'';},
    boot(){
      document.addEventListener('visibilitychange',()=>{if(document.hidden)hidden=Date.now();else if(room)room.wake(Date.now()-hidden);});addEventListener('pageshow',e=>{if(e.persisted)room?.wake();});
      addEventListener('hashchange',()=>{const c=codeIn(location.hash);if(c&&c!==room?.code){room?.leave();api.enter(c);U.render();}});
      const h=codeIn(location.hash),cur=store.get('cur',null);if(h){api.enter(h);return true;}if(cur&&store.get('room.'+cur,null)&&!store.get('room.'+cur,null).x?.g?.cfg?.springs){api.enter(cur);return true;}return false;},
    forget(){S.want=null;if(!room&&location.hash)try{history.replaceState(null,'',location.pathname+location.search);}catch{}},
    enter(c){const s=store.get('room.'+c,null);S.sheet=null;mine(c);S.joinAt=performance.now();if(s&&!s.x?.g?.cfg?.springs&&Date.now()-s.at<DAY&&(s.x||s.host)){S.screen='room';open().resume(c,s);}else{S.want=c;S.screen='friends';if(U.set.name!=='You'){S.want=null;S.screen='room';open().join(c);}}},
    ACT:{
      friends(){S.want=null;S.screen='friends';S.sheet=null;U.fresh.check();},
      // The refresh button on a version clash: really fetch the newest page, then go back to the room.
      async freshen(){const s=S.sheet;if(!s||s.wait)return;S.sheet={...s,wait:true};U.toast('Checking');
        const got=await U.fresh.check(true);if(S.sheet?.k!=='clash')return;const hash=s.code?'#'+s.code:'';if(got||!U.fresh.on)return U.fresh.go(hash);
        S.sheet={...s,wait:false};if(U.fresh.offline){U.toast('No internet. Try again in a moment');return;}
        if(s.newer){U.toast('Not ready yet. Try again in a minute');return;}if(s.code)api.enter(s.code);U.render();},back2(c){api.enter(c);},
      newroom(){if(cut()||!setName())return;S.joinAt=performance.now();S.screen='room';open().create(U.cfg());},
      joinroom(){if(cut()||!setName())return;const c=S.want||cleanCode(document.querySelector('#cd')?.value);if(c.length!==4){U.toast('Codes are 4 letters');return;}S.want=null;mine(c);S.joinAt=performance.now();S.screen='room';open().join(c);},
      claim(i){room.claimSeat(+i);U.toast('Taking that seat');},leaveroom(){if(room)room.leave();if(room)quit();},
      async share(){const url=link(),text=`Play The Whizzes of Whitingberg with me. Room ${room.code}`;try{if(navigator.share){await navigator.share({title:'The Whizzes of Whitingberg',text,url});return;}}catch(e){if(e?.name==='AbortError')return;}try{await navigator.clipboard.writeText(url);U.toast('Link copied');}catch{S.sheet={k:'msg',t:'Room '+room.code,d:'Send your friends this code. They tap Play with friends, then Join.'};U.render();}},
      badd(){if(room.lobby.length+room.bots.length>=MAX_PLAYERS)return;const used=[...room.lobby,...room.bots].map(p=>p.name);room.bots.push({name:BOTS.find(b=>!used.includes(b))||'Bot',bot:DEFAULT});room.castLobby();},
      bdel(i){S.sheet=null;room.bots.splice(+i,1);room.castLobby();},bedit(i){S.sheet={k:'bot',i:+i,lv:room.bots[+i].bot};},blvl(k){S.sheet={...S.sheet,nm:document.querySelector('#bn')?.value,lv:mix(k,LEVELS[S.sheet.lv].style)};},bsty(k){S.sheet={...S.sheet,nm:document.querySelector('#bn')?.value,lv:mix(LEVELS[S.sheet.lv].level,k)};},
      bsave(){const s=S.sheet,solo=s.solo!==undefined?U.solo(s.solo):null,b=solo||room.bots[s.i],v=cleanName(document.querySelector('#bn')?.value);if(!b){S.sheet=null;return;}
        if(v&&(solo?solo.taken(v):[...room.lobby,...room.bots.filter(x=>x!==b)].some(p=>p.name===v))){U.toast('That name is taken');return;}S.sheet=null;if(solo)solo.set(v||b.name,s.lv);else{if(v)b.name=v;b.bot=s.lv;room.castLobby();}},
      netsetup(){S.screen='setup';S.sheet=null;},setupdone(){room.cfg=U.cfg();S.screen='room';room.castLobby();},netstart(){room.start(U.cfg());},
      seat(what,i){i=+i;if(what==='open')room.openSeat(i,true);if(what==='bot')room.openSeat(i,false);if(what==='cover')room.playFor(i,true);if(what==='once')room.playFor(i,'once');if(what==='stop')room.playFor(i,false);if(what==='host')U.toast(room.passHost(i)?nameOf(i)+' is hosting now':'Try again in a moment');},
      playon(){room.playOn();}
    }};
  return api;}
