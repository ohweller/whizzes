// One phone, passed around the table. The engine knows nothing about this: here we only decide whose turn it is to hold the phone.
// Every screen is one of these (P.k):
//   cover  a plain screen that says who gets the phone. Nothing private is on it.
//   mine   the private screen of seat P.i. Only the "I'm Sam" button opens it, and a lock or a refresh closes it.
//   ask    a question about something everyone can see. P.i answers it, and nobody needs to look away.
//   tbl    everyone picks Draw or Stop on one shared screen, for rounds where all draw in step.
//   res, intro, over   for the whole table.
// While P.k is not mine or ask, P.i is -1: there is no "you".
import * as E from './engine.js';
import {spaceNo,EVENTS,MAX_PLAYERS,UNLOCK} from './data.js';
import {decide,LEVELS,DEFAULT} from './bots.js';
import {COLORS,readLook,makeLook,cleanTag,wear} from './badge.js';
import {cleanName} from './room.js';
import {NUM} from './essence.js';
const BOTS=['Odo','Pim','Vesna','Bram','Tilly'],DAY=864e5;
export function passUI(U){ // U: the shared bits of ui.js
  const{HS,S,store,esc,btn,ic,chip,face,dot,star,plural,cname,potChip,sheet}=U,P={k:'',i:-1,seat:-1,what:'',open:false,last:''};let timer=0,showT=0;
  const on=()=>!!S.pass&&!S.net&&!!S.g,name=i=>esc(S.g.players[i].name),human=i=>!S.g.players[i].bot;
  // First player first, then around the table. The engine hands out scarce chips in this order too.
  const order=()=>S.g.players.map((_,k)=>(S.g.first+k)%S.g.players.length);
  const list=a=>a.length<3?a.join(' and '):a.slice(0,-1).join(', ')+' and '+a.at(-1);
  /* who gets the phone next */
  const wantsGems=i=>{const g=S.g,p=g.players[i];return!S.pass.plans[i]&&E.canSpend(g,p);};
  function target(){const g=S.g,need=U.resNeed(),O=order().filter(human),ask=O.find(i=>g.players[i].asks.length);
    if(S.show)return{k:'tbl'};if(S.res<need)return{k:'res'};if(g.phase==='over')return{k:'over'};
    if(['event','draw'].includes(g.phase)&&S.intro<g.round)return{k:'intro'};
    if(g.phase==='draw'){
      if(E.lockstep(g))return ask===undefined?{k:'tbl'}:E.potsHidden(g)?{k:'visit',i:ask,what:'draw'}:{k:'ask',i:ask};
      const i=O.find(i=>g.players[i].st==='draw'||g.players[i].asks.length);return i===undefined?{k:'tbl'}:{k:'visit',i,what:'draw'};}
    if(ask!==undefined)return{k:'ask',i:ask};
    // Shopping and rubies are one visit: the ruby plan waits here until the engine asks for it.
    if(g.phase==='shop'){const i=O.find(i=>!g.players[i].cart||wantsGems(i));if(i!==undefined)return{k:'visit',i,what:g.players[i].cart?'gems':'shop'};}
    if(g.phase==='gems'){const i=O.find(i=>!g.players[i].rdone);if(i!==undefined)return{k:'visit',i,what:'gems'};}
    return{k:'tbl'};}
  function close(){if(P.k==='mine'){S.sheet=null;S.anim=null;}P.open=false;}
  function sync(){if(!on())return;
    if(P.open&&P.k==='mine'&&S.anim)return; // my chip is still on show
    drain();const t=target();
    if(t.k!=='visit'){close();Object.assign(P,{k:t.k,i:t.k==='ask'?t.i:-1,seat:-1,what:''});}
    else if(P.open&&P.seat===t.i)Object.assign(P,{k:'mine',i:t.i,what:t.what});
    else{close();Object.assign(P,{k:'cover',i:-1,seat:t.i,what:t.what});}
    S.pass.seat=P.seat;}
  /* bots, and ruby plans made at the stall */
  // Chips already in someone's basket this round are as good as gone, so nobody has to come back and choose again.
  function stock(g){if(!on()||g.phase!=='shop')return g;const supply={...g.supply};for(const p of g.players)for(const c of p.cart||[])supply[c]--;return{...g,supply};}
  function plans(){const g=S.g,L=S.pass.plans;if(!['shop','gems'].includes(g.phase)){S.pass.plans={};return;}if(g.phase!=='gems')return;
    for(const i of Object.keys(L)){const p=g.players[i];if(p.asks.length)continue;const a=L[i];delete L[i];
      // Rubies that came in since then open the question again.
      if(!p.rdone&&p.rubies===a.r+(a.due||0))E.act(g,+i,{t:'gems',plan:a.plan});if(g.phase!=='gems')return;}}
  const botAct=i=>{const a=decide(stock(S.g),i);return!!a&&E.act(S.g,i,a).ok;};
  // Everything bots can do without making anyone wait, or giving anything away.
  function drain(){const g=S.g;let did=false;for(let n=0;n<900&&g.phase!=='over';n++){plans();const w=E.waitingOn(g),people=w.some(human);let i=order().find(i=>w.includes(i)&&!human(i));if(i===undefined)break;
      if(g.phase==='draw'&&people!==E.lockstep(g))break;
      if(g.phase==='shop'&&!g.players[i].asks.length){i=order().find(i=>!g.players[i].cart);if(i===undefined||human(i))break;}
      if(!botAct(i))break;did=true;}if(did)U.save();}
  function loop(){clearTimeout(timer);if(!on()||S.screen!=='game'||S.show||S.g.phase!=='draw'||S.res<U.resNeed()||S.intro<S.g.round)return;
    const g=S.g,bots=E.waitingOn(g).filter(i=>!human(i));if(!bots.length)return;const step=E.lockstep(g);
    timer=setTimeout(()=>{if(S.g!==g||!on()||S.screen!=='game')return;const m=mark();
      if(!step)botAct(bots[Math.floor(Math.random()*bots.length)]);
      else for(let n=0;n<60;n++){const i=E.waitingOn(g).find(i=>!human(i));if(i===undefined||!botAct(i)||g.beat!==m.beat||g.phase!=='draw')break;}
      after(m);U.save();U.render();U.loop();},step?650:(1300/bots.length)*(.7+Math.random()*.6));}
  /* drawing in step */
  const mark=()=>({beat:S.g.beat,phase:S.g.phase,step:S.g.phase==='draw'&&E.lockstep(S.g)});
  // When the last chips lead straight to another screen, they stay in view for a moment first.
  function after(m){const g=S.g;if(!m.step||g.beat===m.beat&&g.phase===m.phase)return;if(target().k==='tbl')return;
    S.show=true;clearTimeout(showT);showT=setTimeout(()=>{S.show=false;U.render();U.loop();},g.phase==='draw'?900:1700);}
  function pick(i,t){const g=S.g,p=g.players[i];if(P.k!=='tbl'||S.show||!p||p.bot)return false;const m=mark(),r=E.act(g,i,t);if(!r.ok){U.toast(r.err);return false;}after(m);U.save();return true;}
  const rowOf=p=>S.g.phase==='over'?{...p,pot:p.lastPot||[],bowl:p.lastBowl||[]}:p;
  function tblView(){const g=S.g,hide=E.potsHidden(g),L=order().map(i=>g.players[i]),e=g.event&&EVENTS[g.event];
    return`<div class="page tbl n${L.length}">${bar(e&&!E.isFinal(g)?`<button class="tev" data-a="event">${esc(g.phase==='draw'&&U.roundNow[g.event]?.(g,null)||e.t)}</button>`:'')}<p class="tsay">${S.show?'&nbsp;':'<b>Phone flat.</b> Each taps Stop or Draw in secret.'}</p><ol>${L.map(p=>{const q=rowOf(p),i=p.id,s=E.score(q),h=E.heat(g,q),lim=E.limit(g,q),out=p.st!=='draw',see=!hide||out&&g.phase!=='draw',c=E.lastPlaced(q),can=!out&&!p.bot&&!p.ready&&!p.asks.length&&!S.show,x=q.pot.at(-1);
      const dk=E.dark(g,p),state=p.boom?'<em class="bad">Fizzled</em>':out?'<em>Stopped</em>':p.ready?`<em class="rdy">${TICK}Ready</em>`:S.show||!can?'<em></em>':'';
      const more=!can?'':[E.canFlask(g,p)?`<button data-a="tflask:${i}">${ic('flask')}Undo white</button>`:'',...(HS.on()||HS.hel()?[HS.powerBtn(p,i),...HS.ready(p,['first','draw']).map(k=>HS.useBtn(k,i))]:[]),...(hide?[]:[...(p.hold||[]).map((c,k)=>p.hold.indexOf(c)<k?'':`<button data-a="tuse:${i}:${k}" class="${!dk&&E.wouldFizzle(g,p,c)?'bad':''}">${chip(c,24)}${!dk&&E.wouldFizzle(g,p,c)?'Fizzles':'Use'}</button>`),...p.aside.map((c,k)=>p.aside.indexOf(c)<k?'':`<button data-a="tbag:${i}:${k}">${chip(c,24)}To bag</button>`)])].join('');
      return`<li class="${out?'out':''} ${p.boom?'boom':''}"><button class="tpw" data-a="tlook:${i}" aria-label="${esc(p.name)}. Tap to see the pot">${dot(p)}<span class="tx"><b>${esc(p.name)}${HS.faceOf(p,22)}</b><small>${see?`Space ${spaceNo(s)}`:'Hidden'}</small>${see?`<small class="${!out&&!dk&&h>=lim-1?'hot':''}">${dk?'?':h} of ${lim} whites</small>`:''}</span>${see&&c?`<span class="tpc" data-k="c${p.drawN||0}-${q.pot.length}-${(q.bowl||[]).length}">${x&&!q.bowl?.length?potChip(x,36):chip(c,36)}</span>`:''}</button>${state||`<button class="btn stop" data-a="tstop:${i}"><b>Stop</b>${see?`<span class="pay">${star(E.potPts(p,E.stopAt(g,p)))}</span>`:''}</button><button class="btn go" data-a="tdraw:${i}" ${p.bag.length?'':'disabled'}><b>Draw</b></button>`}${more?`<div class="tmore">${more}</div>`:''}</li>`;}).join('')}</ol></div>`;}
  const TICK='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // One person's own look at the shared screen: the pot for all, the bag only after a second tap.
  function lookSheet(s){const g=S.g,p=g.players[s.i],hide=E.potsHidden(g)||E.dark(g,p),pot=q=>`<h3>Pot: space ${spaceNo(E.score(q))}, whites ${E.heat(g,q)} of ${E.limit(g,q)}</h3><div class="wrap">${q.pot.map(x=>potChip(x,38)).join('')||'Empty so far.'}</div>${q.bowl?.length?`<h3>In the big pot</h3><div class="wrap">${q.bowl.map(c=>chip(c,38)).join('')}</div>`:''}`;
    if(s.bag)return sheet(esc(p.name),`<p class="lead">${U.riskText(g,p)}.</p>${HS.on()||HS.hel()?HS.nextUp(p):''}${hide&&!E.dark(g,p)?pot(p):''}${E.dark(g,p)?'':U.sackHTML(p.bag)}`,{key:'tbag'+s.i,c:'bagsheet',foot:btn('close','Hide it','go')});
    return sheet(esc(p.name),`${HS.about(p)}${hide?`<p class="lead">${E.dark(g,p)?'It is too dark to see.':'Pots are hidden this round.'}</p>`:pot(rowOf(p))}`,{key:'tlook'+s.i,foot:!p.bot&&p.st==='draw'&&!S.show?btn('tpeek:'+s.i,`${esc(p.name)} only: my bag`):''});}
  /* screens for the table */
  const bar=(x='')=>{const g=S.g;return`<div class="pbar"><button class="rd" data-a="menu" aria-label="Menu and scores"><b>${E.isFinal(g)?'Last round':`Round ${g.round}`}</b>${E.isFinal(g)?'':`<small>of ${g.cfg.rounds}</small>`}</button>${x}${U.menuButton}</div>`;};
  const DO={draw:'Your turn to draw',shop:'Your turn at the stall',gems:'Your turn to spend rubies'};
  // What the last person did, as everyone at the table would have seen.
  function lately(){const g=S.g;if(P.what!=='draw'||E.lockstep(g))return'';const O=order(),q=O.slice(0,O.indexOf(P.seat)).filter(human).map(i=>g.players[i]).filter(p=>p.st!=='draw').at(-1);
    return q?`${esc(q.name)} ${E.potsHidden(g)?'is done':q.boom?`fizzled on space ${spaceNo(E.score(q))}`:`stopped on space ${spaceNo(E.score(q))}`}`:'';}
  const coverView=()=>{const n=name(P.seat),was=lately();return`<div class="page cover" data-k="cv${P.seat}${P.what}">${bar()}<div class="cvm">${was?`<p class="cvw">${was}</p>`:''}${face(U.worn()[P.seat],'av')}<p>Pass to</p><h1 class="disp">${n}</h1><p>${DO[P.what]}</p></div><button class="b go big" data-a="imme">I'm ${n}</button></div>`;};
  function introSheet(){const g=S.g,e=g.event&&EVENTS[g.event],top=Math.max(...g.players.map(p=>p.pts)),final=E.isFinal(g);
    const news=[g.round===UNLOCK.y?'Yellow chips are now on sale.':'',g.round===UNLOCK.p?'Purple chips are now on sale.':'',g.round===6?'Everyone gets one more white 1.':'',final?'Everyone draws together. No more shopping: every 5 coins and every 2 rubies become a point.':g.round===g.cfg.rounds-1?'Next round is the last, so this is your final trip to the stall.':''].filter(Boolean);
    const rows=order().map(i=>{const p=g.players[i],rats=g.round>1?E.tailsBetween(p.pts,top):0,start=p.next?.length?p.next:g.phase==='draw'?[...p.pot.map(x=>x.c),...(p.bowl||[])]:[],from={};for(const r of[...(g.round>1?p.lastRep||[]:[]),...p.rep])if(r.k==='gift')from[r.from]=(from[r.from]||0)+1;
      const L=[p.start?`<em>${ic('flag')}+${p.start}</em>`:'',rats?`<em>${U.TAIL}+${rats}</em>`:'',p.head?`<em>Event +${p.head}</em>`:'',start.length?`<em>${start.map(c=>chip(c,24)).join('')}in the pot</em>`:'',...p.rep.filter(r=>r.k==='luck').map(r=>`<em>Gave ${chip(r.gave,24)} got ${chip(r.chip,24)}${r.ruby?ic('ruby')+'+2':''}</em>`),...p.rep.filter(r=>r.k==='gain').map(r=>`<em>Gains ${chip(r.chip,24)}</em>`),...Object.entries(from).map(([j,k])=>`<em>${chip('k1',24)}${k>1?'×'+k:''} from ${name(j)}</em>`)].join('');
      return L?`<li>${dot(p)}<b>${name(i)}</b><span>${L}</span></li>`:'';}).join('');
    return sheet(final?'Last round!':`Round ${g.round} of ${g.cfg.rounds}`,`${e?`<div class="evc"><small>${e.kind==='now'?'Happens now':'All round'}</small>${U.CARDART[g.event]||''}<h3 class="disp">${e.t}</h3><p>${e.d}</p>${g.event==='bigfoot'&&g.foot?`<p class="took"><b>He is on space ${spaceNo(g.foot)}</b></p>`:g.phase==='draw'&&U.roundNow[g.event]?.(g,null)?`<p class="took"><b>${esc(U.roundNow[g.event](g,null))}</b></p>`:''}</div>`:''}${rows?`<h3>Head starts</h3><ul class="heads">${rows}</ul>`:''}${news.map(n=>`<p class="news">${n}</p>`).join('')}${!e&&!rows&&!news.length?`<p class="lead">${name(order()[0])} goes first.</p>`:''}`,{lock:true,key:'pin'+g.round,c:'mid',foot:btn('begin','Start','go')});}
  // The name goes on top of every question, because "you" could be anyone here.
  const named=(html,i)=>html.replace('<div class="sb">',()=>`<div class="sb"><div class="pwho">${dot(S.g.players[i])}<b>${name(i)}</b></div>`);
  function askSheet(i){const g=S.g,q=g.players[i].asks[0];if(!q)return'';if(q.k!=='event')return named(U.ask(U.askView(q)),i);
    const e=EVENTS[q.ev],A=(o,t,c)=>btn('ans:'+encodeURIComponent(JSON.stringify(o)),t,c);
    return named(sheet(e.t,`<p class="lead">${e.d}</p>`,{lock:true,key:'ask'+q.id,foot:q.ev==='potluck'?q.opts.map(o=>A(o,cname(o))).join(''):q.ev==='bets'||q.ev==='poker'?`<div class="guess">${q.opts.map(o=>A(o,o,'go')).join('')}</div>`:q.opts.map((o,k)=>A(o,U.EVT[o]||esc(o),k?'':'go')).join('')}),i);}
  function view(){const g=S.g,plain=`<div class="page plainp">${bar()}</div>`;let main=plain,over='';
    if(P.k==='mine'){const m=g.players[P.i];main=P.what==='shop'&&!S.anim?U.shopView():P.what==='gems'&&!S.anim?U.gemView():U.drawView();if(m.asks[0]&&!S.anim)over=U.ask(U.askView(m.asks[0]));}
    else if(P.k==='cover')main=coverView();else if(P.k==='tbl')main=tblView();else if(P.k==='over')main=U.overView();
    else if(P.k==='intro')over=introSheet();else if(P.k==='ask')over=askSheet(P.i);
    else if(P.k==='res'){const r=U.resNeed(),L=S.dice<r?U.steps(r):[];over=L.length?U.stepView(r,L):U.resultView(r);}
    return main+(S.sheet?U.sheets():over);}
  /* the list of people, kept for next time */
  let seats=null,uid=0;
  const people=()=>{if(seats)return seats;const old=store.get('passseats',null);
    seats=(Array.isArray(old)?old:[]).slice(0,MAX_PLAYERS).map(s=>s&&typeof s==='object'?s.bot?{bot:Object.hasOwn(LEVELS,s.bot)?s.bot:DEFAULT,name:cleanName(s.name)||'Bot'}:{name:cleanName(s.name),tag:cleanTag(s.tag),c:Object.hasOwn(COLORS,s.c)?s.c:0}:null).filter(Boolean);
    if(!seats.length)seats=[{name:U.set.name==='You'?'':U.set.name,tag:U.set.tag,c:U.set.color}];seats.forEach(s=>s.u=++uid);while(seats.length<2)add();return seats;};
  const keep=()=>store.set('passseats',seats.map(({u,...s})=>s)),find=u=>people().find(s=>s.u===+u),lookOf=s=>s.bot?null:makeLook(s.tag,s.name,s.c);
  function add(bot){const L=seats,used=L.filter(s=>!s.bot).map(s=>s.c);L.push(bot?{bot:DEFAULT,name:BOTS.find(b=>!L.some(s=>s.name===b))||'Bot',u:++uid}:{name:'',tag:'',c:Math.max(0,COLORS.findIndex((_,i)=>!used.includes(i))),u:++uid});}
  function setView(){const L=people(),W=wear(L.map(s=>({name:s.name,bot:s.bot,look:lookOf(s)}))),s=saved(),full=L.length>=MAX_PLAYERS;
    return`<div class="page fr pset"><header class="top"><button class="close" data-a="homeover" aria-label="Back">${ic('x')}</button><h1 class="disp">Pass one phone</h1></header><p class="lead">Everyone plays on this phone. No internet needed.</p>${s?contBtn(s):''}
      <h3>Who is playing?</h3><ul class="seats">${L.map((s,i)=>`<li data-k="ps${s.u}">${s.bot?`${face(W[i],'av')}<b>${esc(s.name)}</b>${btn('pbot:'+s.u,LEVELS[s.bot].t+' bot')}`:`<button class="pic1" data-a="picon:${s.u}" aria-label="Icon for ${esc(s.name)||'this person'}">${face(W[i],'av')}</button><input data-pn="${s.u}" maxlength="12" autocomplete="off" autocapitalize="words" placeholder="Name" aria-label="Name ${i+1}" value="${esc(s.name)}">`}${L.length>2?`<button class="close" data-a="pdel:${s.u}" aria-label="Remove ${esc(s.name)||'this person'}">${ic('x')}</button>`:''}</li>`).join('')}</ul>
      <div class="pair">${btn('padd','Add a person','',full?'disabled':'')}${btn('paddbot','Add a bot','',full?'disabled':'')}</div><p class="note">Tap an icon to change its letters or color.</p>${btn('psetup','Game setup')}<div class="dock">${btn('pstart','Start game','go')}</div></div>`;}
  /* saving */
  const goodSeats=(p,g)=>!!p&&Array.isArray(p.seats)&&p.seats.length===g.players.length&&p.seats.every((l,i)=>g.players[i].bot?l===null:!!readLook(l))&&!!p.plans&&typeof p.plans==='object';
  const saved=()=>{const s=store.get('pass',null);if(s)U.mend(s.g);return s&&Date.now()-s.t<DAY&&U.goodGame(s.g,true)&&goodSeats(s.pass,s.g)?s:null;};
  const save=()=>store.set('pass',{g:S.g,pass:S.pass,intro:S.intro,res:S.res,t:Date.now(),ver:U.VERSION});
  const contBtn=s=>`<button class="b go big" data-a="presume">Continue passing<small>Round ${s.g.round} of ${s.g.cfg.rounds}, ${esc(list(s.g.players.map(p=>p.name)))}</small></button>`;
  const fresh=()=>{clearTimeout(timer);clearTimeout(showT);Object.assign(P,{k:'',i:-1,seat:-1,what:'',open:false,last:''});U.reset();Object.assign(S,{screen:'game',net:false,sheet:null,cart:[],plan:[],spend:[],asidePick:{},risk:0,dice:0,di:0,anim:null,show:false});};
  function begin(){const L=people();fresh();Object.assign(S,{intro:0,res:0,pass:{seats:L.map(lookOf),plans:{},seat:-1},g:E.newGame({...U.cfg(),players:L.map(s=>({name:s.name,bot:s.bot}))})});U.save();}
  function leave(){clearTimeout(timer);clearTimeout(showT);if(S.g?.phase==='over')store.del('pass');else if(on())save();Object.assign(S,{pass:null,g:null,sheet:null,anim:null,show:false,screen:'home'});P.k='';P.i=-1;P.open=false;}
  const ACT={
    pass(){S.screen='pass';S.sheet=null;S.ps=false;},padd(){people();if(seats.length<MAX_PLAYERS)add();keep();},paddbot(){people();if(seats.length<MAX_PLAYERS)add(1);keep();},
    pdel(u){if(people().length>2)seats=seats.filter(s=>s.u!==+u);keep();},pbot(u){S.sheet={k:'bot',solo:'p'+u,lv:find(u).bot};},
    picon(u){const s=find(u);S.sheet={k:'icon',tag:s.tag,color:s.c,name:s.name,seat:+u};},psetup(){S.ps=true;S.screen='setup';S.sheet=null;},
    pstart(){const L=people(),blank=L.find(s=>!s.name),all=L.map(s=>s.name.toLowerCase()),twin=L.find((s,i)=>all.indexOf(s.name.toLowerCase())<i);
      if(L.filter(s=>!s.bot).length<2)return U.toast('Add one more person');if(blank||twin){U.toast(blank?'Type every name first':'Two people have the same name');document.querySelector(`[data-pn="${(blank||twin).u}"]`)?.focus();return;}keep();begin();},
    presume(){const s=saved();if(!s)return;fresh();Object.assign(S,{g:s.g,pass:s.pass,intro:s.intro,res:s.res});},
    // The only way onto a private screen.
    imme(){if(P.k!=='cover')return;const k=S.g.gid+S.g.round+P.seat+P.what;if(P.last!==k){P.last=k;Object.assign(S,{cart:[],plan:[],spend:[],asidePick:{},risk:0});}S.sheet=null;P.open=true;U.reset();},
    tdraw(i){pick(+i,{t:'draw'});},tstop(i){pick(+i,{t:'stop'});},tflask(i){if(pick(+i,{t:'flask'}))U.toast('White put back');},tuse(i,k){pick(+i,{t:'use',i:+k});},tbag(i,k){pick(+i,{t:'rebag',i:+k});},
    tlook(i){S.sheet={k:'tlook',i:+i};},tpeek(i){S.sheet={k:'tlook',i:+i,bag:true};}};
  return{pick,on,P,ACT,sync,loop,view,setView,lookSheet,stock,saved,save,contBtn,begin,leave,mark,after,
    mi:()=>P.i,count:()=>people().length,looks:()=>S.g.players.map((p,i)=>({name:p.name,bot:p.bot,look:S.pass.seats[i]})),
    key:()=>on()&&S.screen==='game'?P.k+(P.k==='tbl'?'':P.i+'.'+P.seat+P.what):'',
    // The phone was put away: whatever was private is covered before anyone picks it up again.
    lock(){if(!on())return;if(S.sheet?.k==='tlook')S.sheet=null;if(P.k==='mine'){close();P.k='';P.i=-1;}},
    gems(plan){S.pass.plans[P.i]={plan,r:S.g.players[P.i].rubies,due:E.thriftPays(S.g,S.g.players[P.i])?NUM.thriftRuby:0};U.save();},
    bot:id=>{const s=find(id.slice(1));return s&&{name:s.name,set(n,lv){s.name=n;s.bot=lv;keep();},taken:n=>people().some(x=>x!==s&&x.name===n)};},
    icon(s){const p=find(s.seat);if(!p)return;p.tag=cleanTag(s.tag);p.c=s.color;p.name=cleanName(s.name)||p.name;keep();const e=document.querySelector(`[data-pn="${p.u}"]`);if(e)e.value=p.name;},
    typed(e){const s=find(e.dataset.pn);if(!s)return;s.name=cleanName(e.value);keep();U.render();}};}
