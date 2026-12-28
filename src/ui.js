import * as E from './engine.js';
import {wearLook,looksHTML,setLook} from './looks.js';
import {TRACK,MAX_POS,SUPPLY,BOOKS,COLOURS,BUYABLE,VARIED,EVENTS,TWISTS,TUBES,SET_NAMES,UNLOCK} from './data.js';
import {decide,LEVELS,DEFAULT} from './bots.js';
import {friends} from './friends.js';
import {DEFS} from './icons.js';
import {land,front,cabin,homeArt,overArt,bagTop,scenery,placeName,tapPlace} from './scene.js';
import {fx} from './fx.js';
import {fxSync,fxDraw,stillFx,quickFx,quietNote} from './fxfacts.js';
import {HOWTO,RULES,fill} from './rules.js';
import {tipsUI} from './tips.js';
import {COLORS,cleanTag,makeLook,wear} from './badge.js';
import {cleanName} from './room.js';
import {fresh} from './fresh.js';
export const VERSION='0.9.11';
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{return JSON.parse(localStorage.getItem('whizzes.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('whizzes.'+k,JSON.stringify(v))}catch{}},del(k){try{localStorage.removeItem('whizzes.'+k)}catch{}}};
const NAMES=['Odo','Pim','Vesna'],rname=i=>typeof cfg.names?.[i]==='string'&&cfg.names[i]||NAMES[i];
let set={theme:'day',sound:true,buzz:true,odds:true,motion:'full',check:true,name:'You',...store.get('set',{})};
if(typeof set.name!=='string'||!set.name)set.name='You';
set.tag=cleanTag(set.tag);if(!Object.hasOwn(COLORS,set.color))set.color=0;
const myLook=()=>makeLook(set.tag,set.name,set.color);
let cfg={rivals:Array(3).fill(DEFAULT),n:3,books:{g:1,b:1,r:1,y:1,p:1},rounds:9,tubes:false,events:true,twists:{},...store.get('cfg',{})};
{const ok=v=>[1,2,3,4,5,6].includes(v),b=cfg.books||{},r=Array.isArray(cfg.rivals)?cfg.rivals:[];cfg.books=Object.fromEntries(VARIED.map(k=>[k,ok(b[k])?b[k]:1]));cfg.rivals=Array(3).fill(DEFAULT).map((d,i)=>Object.hasOwn(LEVELS,r[i])?r[i]:d);if(![1,2,3].includes(cfg.n))cfg.n=3;if(![5,7,9].includes(cfg.rounds))cfg.rounds=9;if(!cfg.twists||typeof cfg.twists!=='object')cfg.twists={};}
let S={screen:'home',g:null,sheet:null,cart:[],plan:[],asidePick:{},intro:0,res:0,dice:0,di:0,anim:null,how:0},timer=0,due=0,dueG=null,busy=false;
// A damaged save must never stop the game from opening, so check its shape before using it.
const goodGame=g=>{try{const num=(...a)=>a.every(Number.isFinite),chips=a=>a.every(c=>Object.hasOwn(SUPPLY,c)),n=g.players.length;
  return g.v===1&&n>=2&&n<=5&&['event','draw','score','shop','gems','over'].includes(g.phase)&&num(g.seed,g.round,g.step,g.first,g.n,g.askN,g.cfg.rounds)&&!!g.cfg.twists&&(g.event===null||Object.hasOwn(EVENTS,g.event))&&VARIED.every(k=>[1,2,3,4,5,6].includes(g.cfg.books[k]))
    &&Array.isArray(g.deck)&&g.rc.length===n+1&&num(...g.rc)&&Object.keys(SUPPLY).every(c=>num(g.supply[c]))&&g.hist.every(h=>h.length===n&&num(...h))&&(g.phase!=='over'||g.winners.every(i=>g.players[i]))
    &&g.players.every((p,i)=>p.id===i&&typeof p.name==='string'&&!!p.name&&(i===0||Object.hasOwn(LEVELS,p.bot))&&num(p.pts,p.rubies,p.start,p.tube,p.rats,p.head,p.pos)&&p.pos>=0&&p.pos<=MAX_POS&&p.tube>=0&&p.tube<=12&&chips(p.bag)&&chips(p.aside)&&chips(p.pot.map(x=>x.c))&&Array.isArray(p.rep)
      &&p.asks.every(q=>num(q.id)&&(!['peek','aside'].includes(q.k)||chips(q.chips))&&(!['pick','event','upgrade'].includes(q.k)||Array.isArray(q.opts)))&&(p.cart==null||chips(p.cart)));}catch{return false;}};
const saved=()=>{const s=store.get('save',null);return s&&Date.now()-s.t<864e5&&goodGame(s.g)?s:null;};
const save=()=>{if(S.net){store.set('rview',{gid:S.g.gid,intro:S.intro,res:S.res});return;}if(S.g)store.set('save',{g:S.g,intro:S.intro,res:S.res,t:Date.now(),ver:VERSION});};
/* buzz. Sounds and animations live in fx.js */
const buzz=p=>{if(set.buzz)try{navigator.vibrate?.(p)}catch{}};
const chime=()=>{fx.play('waiting');buzz(60);};
/* bits */
const ic=(n,c='')=>`<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-${n}"/></svg>`;
const shape=(k,c='')=>`<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${k}"/></svg>`;
const chip=(c,s=36,x='',key='')=>`<span class="chip c-${c[0]} ${x}" style="--s:${s}px" ${key?`data-k="${key}"`:''} role="img" aria-label="${COLOURS[c[0]].colour}${c[1]?' '+c[1]:''}"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${c[0]}"/></svg>${c[1]?`<b>${c[1]}</b>`:''}</span>`;
const st=(n,v)=>`<span class="st" role="img" aria-label="${plural(v,{coin:'coin',star:'point',ruby:'ruby'}[n])}">${ic(n)}${v}</span>`,coin=v=>st('coin',v),star=v=>st('star',v),gem=v=>st('ruby',v);
/* our own symbol for what each rule version does */
const P=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`,U=n=>`<svg class="fillic" viewBox="0 0 24 24" aria-hidden="true"><use href="#s-${n}"/></svg>`;
const FLAG=P('M6 21V4h12l-3 4 3 4H6'),RSYM={o:{1:'+1'},w:{1:'!'},k:{1:FLAG,2:FLAG},g:{1:U('ruby'),2:P('M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7C8 7 7 3 9.500 3S12 7 12 7s0-4 2.500-4S16 7 12 7'),3:'=7',4:FLAG},b:{1:P('M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6'),2:P('M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z'),3:U('ruby'),4:U('star')},r:{1:P('M4 12h15M13 6l6 6-6 6'),2:P('M7 3h10M7 21h10M8 3c0 6 8 6 8 9s-8 3-8 9M16 3c0 6-8 6-8 9s8 3 8 9'),3:'+W',4:'W2'},y:{1:P('M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3'),2:'×2',3:'8+',4:P('M3 20h5v-5h5v-5h5V5h3')},p:{1:P('M5 20v-5M12 20V10M19 20V4'),2:P('M4 8h15l-4-4M20 16H5l4 4'),3:P('M2 20L9 7l4 7 3-4 6 10z'),4:P('M12 21V5M5 12l7-7 7 7')}};
const sym=(k,v)=>`<span class="sym" aria-hidden="true">${RSYM[k][v]}</span>`;
const plural=(n,w)=>`${n} ${n===1?w:w==='ruby'?'rubies':w+'s'}`,cname=c=>`${COLOURS[c[0]].colour.toLowerCase()} ${c[1]}`;
const btn=(a,t,c='',x='')=>`<button class="b ${c}" data-a="${a}" ${x}>${t}</button>`;
// Everything on screen is seen from my seat: seat 0 against bots, any seat in a room.
const mi=()=>S.net&&F.room?Math.max(0,F.room.seat):0,me=()=>S.g.players[mi()],worn=()=>S.net&&F.room?.X?F.room.worn():wear(S.g.players.map((p,i)=>({name:p.name,bot:p.bot,look:i?null:myLook()}))),pc=id=>COLORS[worn()[id].c][1],others=g=>[...g.players.slice(mi()+1),...g.players.slice(0,mi())];
// Two letters shrink to fit the circle; --f is the letter size as a share of its width.
const fit=t=>t.length<2?.54:/[^A-Z0-9]|[MW]/.test(t)?.42:.5;
const face=(w,k='pd')=>`<i class="${k}" style="background:${COLORS[w.c][1]};--f:${fit(w.t)}">${esc(w.t)}</i>`,dot=p=>face(worn()[p.id]);
const leads=(g,p)=>p.pts>0&&p.pts===Math.max(...g.players.map(q=>q.pts)),lead=(g,p)=>`<em class="pt ${leads(g,p)?'first':''}">${star(p.pts)}</em>`;
/* the road, seen from where you stand: slot 0 is your space, slot 1 the next, and so on up to the cabin */
const WAY=[[-150,286,1.06],[-42,282,1.06],[50,276,1.05],[136,271,1.03],[220,262,1],[298,244,.95],[346,206,.85],[318,177,.68],[266,164,.55],[220,157,.46],[186,150,.38],[172,142,.31],[182,135,.26],[198,131,.22],[208,128,.19],[213,126,.17],[216,124,.15],[217,122,.13]];
const slot=u=>{const x=Math.min(WAY.length-3.001,Math.max(0,u+2)),i=Math.floor(x),t=x-i,q=[WAY[Math.max(0,i-1)],WAY[i],WAY[i+1],WAY[i+2]||WAY[i+1]];return[0,1,2].map(k=>{const[a,b,c,d]=q.map(v=>v[k]);return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);});};
// Things on the road are lists of [key, class, transform, inside], so a frame only has to move them.
const at3=(x,y,k)=>`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(3)})`;
const pin=(id,x,y,col,t,r,k,me)=>['p'+id,`pin ${me?'you':''}`,at3(x,y,k),`<path d="M0 0C${-r*.5} ${-r*.8} ${-r} ${-r*1.2} ${-r} ${-r*1.6}a${r} ${r} 0 1 1 ${2*r} 0C${r} ${-r*1.2} ${r*.5} ${-r*.8} 0 0z" fill="${col}"/><text y="${-r*1.6+(t.length<2?5:4)}" ${t.length<2?'':`style="font-size:${(2*r*fit(t)).toFixed(1)}px"`}>${esc(t)}</text>`];
// One smooth ribbon that narrows with distance, built once per frame for both its edge and its surface.
const ribbon=(a,b,ws)=>{const n=Math.max(1,Math.ceil((b-a)*3)),P=Array.from({length:n+1},(_,i)=>slot(a+(b-a)*i/n)),N=P.map((_,i)=>{const p=P[Math.max(0,i-1)],q=P[Math.min(n,i+1)],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;return[(p[1]-q[1])/l,(q[0]-p[0])/l];});
  return ws.map(([w,v])=>{const side=k=>P.map((p,i)=>`${(p[0]+k*N[i][0]*w*p[2]/2).toFixed(1)} ${(p[1]+k*N[i][1]*w*p[2]/2).toFixed(1)}`);return`<path d="M${side(1).join('L')}L${side(-1).reverse().join('L')}z" style="fill:var(${v})"/>`;}).join('');};
let cam=null,camTo=null,hop=0,raf=0;
// A stone shows its space number. Far stones are too small to read, so they show only a ruby.
function stone(i,u,x,y,k,ruby){const near=k>.66;return['s'+i,`stone ${Math.abs(u)<.5?'now':u<0?'past':ruby?'ruby':''}`,at3(x,y,k),`<ellipse cy="3" rx="25" ry="16.500" class="ss"/><ellipse rx="25" ry="16.500" class="sf"/>${near?`<text y="7">${i}</text>`:''}${ruby?`<use href="#s-ruby" x="${near?13:-8}" y="${near?-24:-9}" width="${near?17:16}" height="${near?17:16}"/>`:''}`];}
// Moose tracks between the stones, stepping left and right along the road.
const HOOF='M-1 -6C-5 -5 -6 1 -4.500 5C-3 7 -1 6 -.8 4zM1 -6C5 -5 6 1 4.500 5C3 7 1 6 .8 4z';
function track(i,u){const[x,y,k]=slot(u),b=slot(u+.05),a=slot(u-.05),dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,t=Math.atan2(dy,dx)*180/Math.PI+90,side=i%2?1:-1;
  return['h'+i,'hoof',`translate(${(x-dy/l*side*8*k).toFixed(1)} ${(y+dx/l*side*8*k).toFixed(1)}) scale(${(k*1.05).toFixed(2)} ${(k*.8).toFixed(2)}) rotate(${t.toFixed(0)})`,`<path d="${HOOF}"/>`];}
function roadList(){const g=S.g;if(!g)return[];const m=me(),home=E.base(m),hide=E.potsHidden(g)&&g.players.some(p=>p.st==='draw'),end=54-cam,top=Math.min(end,14.9),at=Math.round(cam);
  const o=[['way','','',ribbon(-1.9,top,[[60,'--edge'],[55,'--road']])]];const cs=slot(Math.min(end,14.9)),ck=Math.max(.6,Math.min(1.7,cs[2]*1.75));
  o.push(['cabin','',at3(cs[0],cs[1]+2-ck*3,ck),cabin],...scenery(cam,camTo===cam?at:null));
  for(let i=Math.min(53,Math.floor(cam+14));i>=Math.max(0,Math.ceil(cam-1.6));i--){const u=i-cam,[x,y,k]=slot(u),T=TRACK[i];
    if(k>.4&&i<53)o.push(track(i,u+.5));o.push(stone(i,u,x,y,k,T.ruby));if(i===home&&u<-.4)o.push(['flag','sflag',at3(x+4*k,y-8*k,k),`<path d="M0 0V-34"/><path d="M0 -34H22L16 -27L22 -20H0z" class="ff"/>`]);}
  const seen={},W=worn();if(!hide)for(const p of others(g).sort((a,b)=>E.score(b)-E.score(a))){const q=E.score(p),u=q-cam;if(u<-1.3||u>13)continue;const[x,y,k]=slot(u),n=seen[q]=(seen[q]??-1)+1;o.push(pin(p.id,x+(n*15+(q===at?-20:-9))*k,y-9*k,p.boom?'#6B7280':COLORS[W[p.id].c][1],W[p.id].t,13,Math.max(.98,k)));}
  const[x,y]=slot(0);o.push(pin('me',x,y-10-hop,COLORS[W[mi()].c][1],W[mi()].t,15,1,1),...placeName());return o;}
// The view glides along the road, hopping one space at a time.
const still=()=>stillFx(set),quick=()=>quickFx(set);
function rollTo(t){if(cam===null||still()){cam=camTo=t;return;}if(camTo===t)return;const from=cam,d=Math.abs(t-from),dur=t<from?450:Math.min(1300,170*d+120)*(quick()?.5:1),t0=performance.now();let last=Math.floor(from);camTo=t;cancelAnimationFrame(raf);
  const step=now=>{const f=Math.min(1,Math.max(0,(now-t0)/dur));cam=f===1?t:from+(t-from)*f;hop=t>from?Math.abs(Math.sin(Math.PI*cam))*13:0;if(t>from&&Math.floor(cam)>last){last=Math.floor(cam);fx.play('hop',{n:last});}
    if(f===1)hop=0;drawRoad();if(f<1)raf=requestAnimationFrame(step);};raf=requestAnimationFrame(step);}
function map(){return`<svg class="hill" viewBox="0 36 390 294" preserveAspectRatio="xMidYMax meet" role="img" aria-label="The road ahead. You are at space ${E.score(me())} of 53"><g data-still="land"></g></svg><svg class="hill over" viewBox="0 36 390 294" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g id="road" data-still="road"></g></svg><svg class="hill over" viewBox="0 36 390 294" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g data-still="front"></g></svg>`;}
// The scenery never changes, so it is put in once and left alone. The road is redrawn only when something on it moved.
const STILL={land:land('sky'),front};
function drawRoad(){const r=$('#road');if(!r)return;
  const L=roadList(),old=new Map([...r.children].map(e=>[e.k,e])),set=(e,n,v)=>{if(e[n]!==v){e[n]=v;e.setAttribute(n==='tf'?'transform':'class',v);}};let at=r.firstElementChild;
  for(const[k,c,t,h,tap]of L){let e=old.get(k);if(e)old.delete(k);else{e=document.createElementNS('http://www.w3.org/2000/svg','g');e.k=k;if(tap)e.dataset.a=tap;}
    if(e.h!==h){e.h=h;e.innerHTML=h;}set(e,'tf',t);set(e,'cl',c);if(e===at)at=at.nextElementSibling;else r.insertBefore(e,at);}
  for(const e of old.values())e.remove();}
const dress=()=>{for(const e of document.querySelectorAll('[data-still]:empty'))if(STILL[e.dataset.still])e.innerHTML=STILL[e.dataset.still];drawRoad();};
const trip=()=>{const q=E.score(me());return`<button class="trip" data-a="track" aria-label="See the whole road. You are at space ${q} of 53">Space ${q}<i class="bar2"><b style="width:${q/53*100}%"></b></i></button>`;};
/* draw screen */
const PSTATE=p=>p.boom?['fizz','Fizzled']:p.st==='draw'?(p.ready?['ready','Ready']:['draw','Drawing']):['stop','Stopped'];
function rival(g,p,hide){let[k,t]=PSTATE(p);const lb=S.net&&k==='draw'&&F.label(p.id);if(lb){k='gone';t=lb;}const L=E.limit(g,p),h=E.heat(g,p);
  const say=k==='draw'?(hide?'Hidden':`Whites ${h} of ${L}`):t;
  return`<button class="rv s-${k}" data-a="rival:${p.id}" aria-label="${esc(p.name)}, ${t}${hide?'':`, space ${E.score(p)}`}${k==='draw'&&!hide?`, whites ${h} of ${L}`:''}, ${plural(p.pts,'point')}${leads(g,p)?', in the lead':''}. Tap to see their pot"><span class="nm">${dot(p)}<b>${esc(p.name)}</b></span><span class="sp">${hide?'Drawing':`Space ${E.score(p)}`}${lead(g,p)}</span><small class="${k==='draw'&&!hide&&h>=L-1?'hot':''}">${say}</small></button>`;}
// What each event does, short enough for one line.
const EVLINE={tailwind:'First chip moves 2 extra',calm:'White limit is 1 higher',judges:'No fizzle? 2 extra points',sale:'Every chip costs 1 less',queue:'You may buy 3 chips',dazzle:'Top 2 safe pots roll the bonus die',goggles:'Fizzle and shop: keep half your points',cushion:'Your first white does not count',tidy:'Stop on 4 whites or less for a ruby',rainbow:'4 colors in your pot: 3 points',longpour:'8 chips in your pot: 1 point, 1 ruby',fog:'Rival pots are hidden',sugar:'Every 4 moves 5',crowd:'All but the furthest gain a pumpkin',daredevil:'Stop on 6 or 7 whites for 2 points',pocket:'3 extra coins to spend',samples:'2 free pumpkins or a ruby',clean:'2 rubies to throw out a white 1',dip:'Everyone got a free chip',headstart:'3 extra spaces or a ruby',swap:'Swap a pumpkin for a blue or red',underdog:'Last place got a ruby and pumpkin',refill:'Everyone topped up their flask',toast:'Leader: 1 point. Others: a ruby'};
const barHTML=(g,m)=>`<div class="bar"><button class="rd" data-a="menu" aria-label="Menu and scores"><b>${E.isFinal(g)?'Last round':`Round ${g.round}`}</b>${E.isFinal(g)?'':`<small>of ${g.cfg.rounds}</small>`}</button>${trip()}<button class="mine ${leads(g,m)?'first':''}" data-a="menu" aria-label="${plural(m.pts,'point')}, ${plural(m.rubies,'ruby')}${leads(g,m)?', you are in the lead':''}">${star(m.pts)}${gem(m.rubies)}</button></div>`;
const evHTML=g=>{const e=g.event&&EVENTS[g.event];return e?`<button class="evt" data-a="event" aria-label="${esc(e.t)}: ${esc(e.d)}"><b>This round</b> ${esc(EVLINE[g.event]||e.t)}</button>`:'';};
// The next draw in plain numbers: how many chips in the bag would fizzle this pot.
const riskText=(g,m)=>{const n=m.bag.length,k=m.bag.filter(c=>E.wouldFizzle(g,m,c)).length;if(!n)return'Your bag is empty';if(!k)return'No chip left can fizzle you';return set.odds?`${k} of ${n} chips left ${k===1?'fizzles':'fizzle'} (${Math.round(100*k/n)}%)`:'Some chips left can fizzle you';};
const overBy=(g,p)=>`${plural(E.heat(g,p),'white')}, ${E.heat(g,p)-E.limit(g,p)} over`;
function fuseHTML(g,m,note){const h=E.heat(g,m),L=E.limit(g,m),room=L-h,out=m.st!=='draw';
  return`<div class="fuse ${m.boom?'over':room<=1?'hot':room<=3?'warm':''}"><div class="fz">${m.boom?`<span><b>${h}</b> ${h===1?'white':'whites'}, <b>${h-L}</b> over</span><em>Your pot fizzled</em>`:`<span><b>${h}</b> of ${L} whites</span><em class="${!out&&E.fizzleChance(g,m)>0?'risk':''}">${out?'You stopped in time':riskText(g,m)}</em>`}</div><div class="pips" aria-hidden="true">${Array.from({length:Math.max(L,h)},(_,i)=>`<i class="${i<h?'on':''} ${i>=L?'ov':''}"></i>`).join('')}</div>${note?`<p>${esc(note)}</p>`:''}</div>`;}
// The whole pot in the order drawn, newest chip last and larger. Tap it to see every chip.
const potHTML=(g,m)=>{const n=m.pot.length;return`<button class="chips" data-a="bagall" aria-label="Your pot, ${plural(n,'chip')}, newest last">${n?m.pot.map((x,i)=>`<span class="cb ${i<n-1?'':'newest'}" data-k="p${g.round}-${i}-${x.c}">${chip(x.c,i<n-1?30:42)}</span>`).join(''):'<span class="empty">Your pot is empty. Draw your first chip.</span>'}</button>`;};
// Chips kept beside the pot. Same chips share one button, so the row stays short.
const sideHTML=(g,m)=>{const row=(label,L,f)=>L.length?`<div class="side"><span>${label}</span>${[...new Set(L)].sort().map(c=>f(c,L.indexOf(c),L.filter(x=>x===c).length)).join('')}</div>`:'',can=m.st==='draw'&&!m.ready&&!m.asks.length,x=n=>n>1?`<i>×${n}</i>`:'';
  return row('Saved',m.aside,(c,i,n)=>can?`<button data-a="rebag:${i}" aria-label="Put your saved ${cname(c)} back in your bag">${chip(c,28)}${x(n)}<b>To bag</b></button>`:`<em>${chip(c,28)}${x(n)}</em>`);};
const SHAKE='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9a8.500 8.500 0 0 1 15-2M20 15a8.500 8.500 0 0 1-15 2M19.500 2.500V7H15M4.500 21.500V17H9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const held=()=>busy||(S.net&&F.pend);
function drawView(){const busy=held(),g=S.g,m=me(),hide=E.potsHidden(g)&&g.players.some(p=>p.st==='draw'),sp=E.score(m),T=TRACK[sp],out=m.st!=='draw',ff=E.canFlask(g,m);
  rollTo(S.anim?.k==='shake'?(cam??sp):sp);const waitMe=!S.net&&!out&&g.phase==='draw'&&others(g).every(p=>p.st!=='draw'||p.ready);
  const note=m.boom?'':m.shield&&!out?`Shielded for ${plural(m.shield,'draw')}`:m.dbl?'Next chip moves double':'';
  const t=(a,i,l,c='',x='')=>`<button class="tool ${c}" data-a="${a}" ${x}>${i}<span>${l}</span></button>`;
  const pay=`${coin(T.coins)}${star(T.pts)}${T.ruby?gem(1):''}`;
  return`<div class="play"><div class="scene">${map()}
  ${barHTML(g,m)}
  ${waitMe?`<div class="wait">Everyone is blaming you</div>`:''}</div>
  <div class="panel">${evHTML(g)}<div class="rivals n${g.players.length-1}">${others(g).map(p=>rival(g,p,hide)).join('')}</div>
  ${fuseHTML(g,m,note)}${C.strip()}${sideHTML(g,m)}${potHTML(g,m)}
  <div class="cta">${out||m.ready?`<div class="hold">${blameLine(m)}${m.ready||m.boom?'':`<span class="pay">${pay}</span>`}</div>`:`<button class="btn stop" data-a="stop" ${busy?'aria-disabled="true"':''}><b>Stop</b><span class="pay">${pay}</span></button><button class="btn go" data-a="draw" ${!m.bag.length?'disabled':busy?'aria-disabled="true"':''}><b>Draw</b></button>`}</div>
  <div class="tools">${seeBag(m)}${ff?t('flask',ic('flask'),'Undo white','fl'):t('flaskinfo',ic('flask'),m.flask?'Flask':'Empty',m.flask?'':'off')}${t('shake',SHAKE,'Shake','',out||m.ready||busy||m.bag.length<2?'disabled':'')}${t('guide',ic('book'),'Rules')}</div>
  ${S.anim?animView():''}</div></div>`;}
// The drawn chip shows in the panel, never over the road, so you can watch your pin hop.
function animView(){const a=S.anim;if(a.k==='shake')return`<div class="reveal" data-k="sh"><div class="bagshake">${ic('bag')}</div></div>`;
  return`<div class="reveal ${a.boom?'bad':''}" data-k="r${a.n}"><div class="pop"><span class="spin">${chip(a.c,76)}</span><span class="say"><b class="big">${esc(a.t)}</b>${a.s?`<span class="cap">${esc(a.s)}</span>`:''}</span></div></div>`;}
/* sheets */
const sheet=(title,body,o={})=>`<div class="veil" ${o.lock?'':'data-a="close"'}></div><section class="sheet ${o.c||''}" role="dialog" aria-modal="true" tabindex="-1" aria-label="${esc(title)}" data-k="${o.key||title}"><header><h2 class="disp">${title}</h2>${o.lock?'':`<button class="close" data-a="close" aria-label="Close">${ic('x')}</button>`}</header><div class="sb">${body}</div>${o.foot?`<footer>${o.foot}</footer>`:''}</section>`;
const books=()=>S.g&&S.screen==='game'?S.g.cfg.books:cfg.books;
const ruleOf=k=>k==='k'?BOOKS.k[(S.g&&S.screen==='game'?S.g.players.length:cfg.n+1)===2?2:1]:BOOKS[k][k==='o'||k==='w'?1:books()[k]];
const symOf=k=>sym(k,k==='k'||k==='o'||k==='w'?1:books()[k]);
const priceTag=(c,p,far)=>`<span class="tag ${far?'far':''}"><i class="mini c-${c[0]}">${c[1]}</i>${coin(p)}</span>`;
const tags=k=>Object.entries(ruleOf(k).price).map(([v,p])=>priceTag(k+v,p)).join('')||'<span class="tag bad">Danger</span>';
const guideRows=()=>['w',...BUYABLE].map(k=>`<button class="row" data-a="chip:${k}"><span class="cs">${chip(k,48)}${symOf(k)}</span><span class="tx"><span class="h2"><b>${COLOURS[k].colour}</b><span class="tags">${tags(k)}</span></span><span>${ruleOf(k).short}</span></span></button>`).join('');
const WHEN={draw:'Works as you draw',end:'Works after everyone stops',none:'No power'};
function chipDetail(k){const r=ruleOf(k);return`<div class="det"><div class="dh"><span class="cs">${chip(k,62)}${symOf(k)}</span><div><p class="kick">${VARIED.includes(k)?`Set ${books()[k]} rule`:'Same in every game'}</p><p class="rule">${r.short}</p></div></div><p>${r.long}</p><p class="eg"><b>Example</b> ${r.eg}</p><p class="when">${WHEN[r.when]}${UNLOCK[k]?` · On sale from round ${UNLOCK[k]}`:''}</p></div>`;}
const counts=a=>{const o={};for(const c of a)o[c]=(o[c]||0)+1;return Object.entries(o).sort((a,b)=>'wogbrypk'.indexOf(a[0][0])-'wogbrypk'.indexOf(b[0][0])||a[0][1]-b[0][1]);};
const countRow=a=>`<div class="cnt">${counts(a).map(([c,n])=>`<button data-a="chip:${c}">${chip(c,42)}<b>×${n}</b></button>`).join('')||'<p>Nothing left.</p>'}</div>`;
const seeBag=m=>`<button class="tool see" data-a="bag" aria-label="See what's in the bag, ${plural(m.bag.length,'chip')}">${ic('bag')}<span>See what's in the bag</span></button>`;
// The open bag. Chips are sorted by colour and number, so nothing here hints at what comes out next.
function sackHTML(bag){const by={};for(const[c,n]of counts(bag))(by[c[0]]??=[]).push([c,n]);const G=Object.values(by);
  return`<div class="sack">${bagTop}<div class="inbag ${G.length>5?'many':''}"><p><b>${bag.length}</b> ${bag.length===1?'chip':'chips'} left</p>${G.map(a=>`<div class="grp">${a.map(([c,n])=>`<button data-a="chip:${c}" aria-label="${n} of ${cname(c)}">${chip(c,G.length>5?36:44)}<b>×${n}</b></button>`).join('')}</div>`).join('')}</div></div><p class="note mid">${bag.length?'They come out in any order.':'Every chip is out. Time to stop.'}</p>`;}
function graph(g){const H=[g.players.map(()=>0),...g.hist],mx=Math.max(10,...H.flat()),W=320,h=130,n=g.cfg.rounds,x=i=>24+i*(W-34)/n,y=v=>h-18-v*(h-30)/mx;
  return`<svg class="graph" viewBox="0 0 ${W} ${h}" role="img" aria-label="Points by round">${[0,.5,1].map(f=>`<path d="M24 ${y(mx*f)}H${W-8}" class="gl"/><text x="20" y="${y(mx*f)+4}" text-anchor="end">${Math.round(mx*f)}</text>`).join('')}${Array.from({length:n},(_,i)=>`<text x="${x(i+1)}" y="${h-3}" text-anchor="middle">${i+1}</text>`).join('')}${[...g.players].reverse().map(p=>`<path d="${H.map((r,i)=>(i?'L':'M')+x(i)+' '+y(r[p.id])).join('')}" stroke="${pc(p.id)}" class="ln"/><circle cx="${x(H.length-1)}" cy="${y(H.at(-1)[p.id])}" r="4" fill="${pc(p.id)}"/>`).join('')}</svg>`;}
const board=(g,tap)=>`<ol class="board ${tap?'taps':''}">${[...g.players].sort((a,b)=>b.pts-a.pts).map(p=>`<li class="${p.id===mi()?'me':''}" ${tap?`data-a="pl:${p.id}" role="button" tabindex="0"`:''}>${dot(p)}<b>${esc(p.name)}</b><small>${p.bot?LEVELS[p.bot].t:S.net?F.label(p.id):''}</small>${gem(p.rubies)}${lead(g,p)}${tap?'<span class="chev">›</span>':''}</li>`).join('')}</ol>`;
const tubesView=p=>`<div class="tubes">${TUBES.map((t,i)=>i?`<span class="${i<=p.tube?'done':i===p.tube+1?'next':''}"><small>${i}</small>${t.ruby?gem(1):t.pts?star(t.pts):chip(t.chip,26)}</span>`:'').join('')}</div>`;
function sheets(){const s=S.sheet;if(!s)return'';const g=S.g;
  switch(s.k){
    case'guide':return sheet('Chip guide',`<p class="lead">These are the rules in this game. Tap a chip for an example.</p>${guideRows()}`,{c:'tall'});
    case'chip':{const k=s.c[0],shop=S.screen==='game'&&g.phase==='shop'&&S.res>=g.round&&!me().cart&&BUYABLE.includes(k);return sheet(COLOURS[k].colour+' chip',chipDetail(k)+(shop?buyRows(k):`<div class="tags big">${tags(k)}</div>${Object.keys(ruleOf(k).price).length?'':''}`),{key:'chip'+k,foot:btn(s.back?'back':'close',s.back?'Back to guide':shop?'Back to stall':'Close','dark')});}
    case'bag':return sheet('In your bag',sackHTML(me().bag),{key:'bag',c:'bagsheet'});
    case'rival':{const p=g.players[s.i],hide=E.potsHidden(g)&&g.players.some(x=>x.st==='draw');return sheet(esc(p.name),`<div class="facts">${star(p.pts)}${gem(p.rubies)}<span>Flask ${p.flask?'full':'empty'}</span><span>Start ${p.start}</span></div>${hide&&p.id!==mi()?'<p>Pots are hidden until everyone has finished.</p>':`<h3>Pot: space ${E.score(p)}, whites ${E.heat(g,p)} of ${E.limit(g,p)}</h3><div class="wrap">${p.pot.map(x=>chip(x.c,38)).join('')||'Empty so far.'}</div><h3>All ${p.id===mi()?'your':'their'} chips</h3>${countRow([...p.bag,...p.pot.map(x=>x.c),...p.aside])}`}${g.cfg.tubes?`<h3>Tubes</h3>${tubesView(p)}`:''}`);}
    case'event':{const e=EVENTS[g.event];return sheet(e.t,`<p class="lead">${e.d}</p>`);}
    case'track':return sheet('The road to the cabin',`<p class="lead">Your score is the space after your last chip.</p><div class="trk">${TRACK.map((t,i)=>`<span class="${i===E.score(me())?'me':''} ${t.ruby?'gem':''}"><b>${i}</b>${coin(t.coins)}${star(t.pts)}${t.ruby?ic('ruby'):''}</span>`).join('')}</div>`,{c:'tall'});
    case'flask':return sheet('Your flask',`<p class="lead">${me().flask?'Full. Right after you draw a white that does not fizzle you, tap it to put that white back.':'Empty. Refill it for 2 rubies after shopping.'}</p>`);
    case'bot':return F.botSheet(s);
    case'coach':return C.sheet(s);
    case'clash':return sheet('Time to refresh',`<p class="lead">${s.newer?'This room has a newer version of the game. Refresh to get it, and you go straight back to the room.':'This room is on an older version of the game. Ask the others to refresh, then try again.'}</p>`,{foot:btn('freshen',s.newer?'Refresh now':'Try again','go')});
    case'msg':return sheet(esc(s.t),`<p class="lead">${esc(s.d)}</p>`,{foot:btn('close','OK','go')});
    case'pl':{const p=g.players[s.i];return sheet(esc(p.name),playerStats(g,p),{key:'pl'+s.i,c:'tall',foot:btn(g.phase==='over'&&S.res>=g.round?'close':'menu','Back','dark')});}
    case'menu':return sheet('Scores',`${S.net?F.strip():''}${board(g,1)}${roundTable(g)}${g.hist.length?`<h3>Points by round</h3>${graph(g)}`:''}${g.cfg.tubes?`<h3>Your tubes</h3>${tubesView(me())}`:''}<div class="mbtn">${btn('guide','Chip guide')}${btn('how','How to play')}${btn('settings','Settings')}${btn('home',S.net?'Leave room':'Leave game')}</div>${C.menu()}${S.net?F.menu():''}<p class="note">Your game is saved on ${S.net?'every phone':'this phone'} after every move.</p>`,{c:'tall'});
    case'sure':{const m=me(),w={stop:['Stop already?',`Nothing left in your bag can fizzle you, so another draw is free.`,'Draw instead','draw','Stop anyway','stopyes'],risk:['Risky draw!',`${Math.round(E.fizzleChance(g,m)*100)} in 100 chance to fizzle. Stopping now keeps ${plural(TRACK[E.score(m)].coins,'coin')} and ${plural(TRACK[E.score(m)].pts,'point')}.`,'Stop here','stopyes','Draw anyway','drawyes'],coins:['Leave without buying?',`You still have ${plural(s.n,'coin')}. Unspent coins are lost.`,'Keep shopping','close','Leave','buyyes'],leave:['Leave the game?',S.net?'A bot plays for you until you come back. Your seat is kept for 24 hours.':'It stays saved on this phone for 24 hours. Tap Continue to come back.','Keep playing','close','Leave','leaveyes']}[s.w];
      return sheet(w[0],`<p class="lead">${w[1]}</p>`,{key:'sure'+s.w,foot:btn(w[3],w[2],'go')+btn(w[5],w[4])});}
    case'stats':return sheet('Your stats',statsBody());
    case'icon':return iconSheet(s);
    case'settings':return sheet('Settings',`${iconRow()}${looksHTML(set,chip)}${tog('sound','Sound',set.sound)}${tog('buzz','Buzz',set.buzz)}<h3>Animations</h3>${seg('motion',[['full','Full'],['calm','Calm'],['off','Off']],set.motion)}${quietNote()}${tog('odds','Show exact fizzle chance',set.odds)}${tog('check','Check before risky moves',set.check,'Asks first if you might regret it')}<p class="note">Version ${VERSION}</p>`);
    case'ver':{const k=s.c;return sheet(COLOURS[k].colour+' chip',`<p class="lead">Pick how the ${COLOURS[k].colour.toLowerCase()} chip works.</p>${[1,2,3,4].map(v=>{const r=BOOKS[k][v];return`<button class="row ver ${cfg.books[k]===v?'on':''}" data-a="setver:${k}:${v}"><span class="cs">${chip(k,46)}${sym(k,v)}</span><span class="tx"><b>Set ${v}: ${r.short}</b><span>${r.long}</span><span class="tags">${Object.entries(r.price).map(([a,p])=>priceTag(k+a,p)).join('')}</span></span></button>`;}).join('')}`,{c:'tall'});}
  }return'';}
/* your icon: letters, color and name, with a live preview */
const iconRow=()=>`<button class="row icr" data-a="icon">${face({t:myLook().split(':')[0],c:set.color},'av')}<span class="tx"><b>Your icon</b><span>Letters and color</span></span><span class="chev">›</span></button>`;
const iconName=s=>F.room?(F.room.X?.g.players[F.room.seat]?.name||F.room.name):cleanName(s.name)||'You';
function iconSheet(s){const n=iconName(s),t=makeLook(s.tag,n,0).split(':')[0];
  return sheet('Your icon',`<div class="icp">${face({t,c:s.color},'av')}<b>${esc(n)}</b></div><div class="icf"><label class="fld"><span>Letters</span><input id="itag" maxlength="2" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${esc(makeLook('',n,0).split(':')[0])}" value="${esc(s.tag)}"></label>${F.room?'':`<label class="fld"><span>Name</span><input id="iname" maxlength="12" autocomplete="nickname" autocapitalize="words" placeholder="Name" value="${s.name==='You'?'':esc(s.name)}"></label>`}</div>
  <h3>Color</h3><div class="sws" role="group" aria-label="Color">${COLORS.map(([k,c],i)=>`<button data-a="icol:${i}" style="background:${c}" class="${i===s.color?'on':''}" aria-pressed="${i===s.color}" aria-label="${k}"></button>`).join('')}</div><p class="note">If two players in a room pick the same color, the later seat gets the next free one.</p>`,{key:'icon',foot:btn('iconok','Done','go')});}
const tog=(a,t,v,d='')=>`<button class="tog" data-a="tog:${a}" role="switch" aria-checked="${!!v}"><span><b>${t}</b>${d?`<small>${d}</small>`:''}</span><i class="${v?'on':''}"></i></button>`;
/* questions from the engine */
function askView(q){const m=me(),g=S.g,A=(v,t,c='',x='')=>btn('ans:'+encodeURIComponent(JSON.stringify(v)),t,c,x),L={lock:true,key:'ask'+q.id};
  switch(q.k){
    case'peek':return sheet('Pick one',`<p class="lead">Place one chip in your pot. The rest go back in your bag.</p><div class="picks">${q.chips.map((c,i)=>{const f=E.wouldFizzle(g,m,c);return`<button class="pk ${f?'bad':''}" data-a="ans:${i}">${chip(c,58)}<b>${f?'Fizzles!':'Move '+E.moveOf(g,m,c)}</b></button>`;}).join('')}</div>`,{...L,foot:A(null,'Put them all back','dark')});
    case'putback':return sheet('Put the white back?',`<div class="picks">${chip(q.chip,64)}</div><p class="lead">Your yellow chip can return this ${cname(q.chip)} to your bag. You keep the distance.</p>`,{...L,foot:A(true,'Put it back','go')+A(false,'Leave it')});
    case'aside':{const pick=q.chips.map((c,i)=>S.asidePick[i]||'pot');return sheet('Saved red chips',q.chips.map((c,i)=>`<div class="as">${chip(c,44)}<div class="seg">${[['pot','Add to pot'],['keep','Save'],['bag','To bag']].map(([v,t])=>`<button data-a="aside:${i}:${v}" class="${pick[i]===v?'on':''}" aria-pressed="${pick[i]===v}">${t}</button>`).join('')}</div></div>`).join(''),{...L,foot:A(pick,'Done','go')});}
    case'fizzle':return sheet('Your pot fizzled!',`<p class="lead">Take one. You still keep rubies and chip prizes.</p><div class="two"><button data-a="ans:%22points%22">${ic('star')}<b class="disp">${q.pts}</b><span>${q.pts===1?'point':'points'}</span></button><button data-a="ans:%22shop%22">${ic('coin')}<b class="disp">${q.coins}</b><span>coins to spend</span></button></div>`,L);
    case'start':{const t=TUBES[m.tube+1];return sheet('Move which one?',`<div class="two"><button data-a="ans:%22pot%22">${ic('flag')}<b>Start space</b><span>${E.isFinal(g)?'No use in the last round':`${m.start} to ${m.start+1}, for good`}</span></button>${!t?'':`<button data-a="ans:%22tube%22">${t.ruby?ic('ruby'):t.pts?ic('star'):chip(t.chip,40)}<b>Next tube</b><span>Gain ${t.ruby?'a ruby':t.pts?plural(t.pts,'point'):'a '+cname(t.chip)}</span></button>`}</div>${tubesView(m)}`,L);}
    case'pick':return sheet('Free chip',`<p class="lead">Pick one for your bag.</p><div class="picks">${q.opts.map(c=>`<button class="pk" data-a="ans:${encodeURIComponent(JSON.stringify(c))}">${chip(c,58)}<b>${COLOURS[c[0]].colour} ${c[1]}</b></button>`).join('')}</div>`,L);
    case'boost':return sheet('Cheap start boost',`<p class="lead">Pay 1 ruby to move your start up 1. You have ${plural(m.rubies,'ruby')}.</p>`,{...L,foot:Array.from({length:q.max},(_,i)=>A(i+1,`Pay ${i+1}`,'go')).join('')+A(0,'No thanks')});
    case'prize':return sheet('Pick your purple prize',`<p class="lead">You have 3 or more purples, so you can take either one.</p><div class="two"><button data-a="ans:%22start%22">${ic('flag')}<b>2 points</b><span>and your start up 1${g.cfg.tubes&&m.tube<12?', or a tube':''}</span></button><button data-a="ans:%22ruby%22">${ic('ruby')}<b>1 point</b><span>and a ruby</span></button></div>`,L);
    case'trade':return sheet('Trade purples?',`<p class="lead">Traded chips are gone for good.</p>${[['1','a black 1, 1 point, 1 ruby'],['2','a green 1, a blue 2, 3 points, start up 1'],['3','a yellow 4, 6 points, 1 ruby, start up 2']].slice(0,q.max).map(([n,t])=>`<button class="row" data-a="ans:${n}">${chip('p1',40)}<span class="tx"><b>Give ${n}</b><span>Gain ${t}</span></span></button>`).join('')}`,{...L,foot:A(0,'Keep them','dark')});
    case'upgrade':return sheet('Upgrade a chip',q.opts.map((o,i)=>`<button class="row up" data-a="ans:${i}">${chip(o[0],44)}<b>becomes</b>${chip(o[1],44)}</button>`).join(''),{...L,foot:A(null,'No thanks','dark')});
  }return'';}
const EVT={oranges:'2 pumpkins',ruby:'1 ruby',clean:'Pay 2 rubies',no:'No thanks',spaces:'3 extra spaces',b1:'Get a blue 1',r1:'Get a red 1'};
// Where this round starts: your own start space, plus rat tails for being behind the leader.
const TAIL='<svg class="tail" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20c7 1 5-7 10-7s2 6 6 4-1-11-5-13"/></svg>';
function startCard(m){const at=E.base(m);if(!at)return'';return`<div class="startc"><span class="n disp">+${at}</span><span class="tx"><b>Head start of ${plural(at,'space')}</b><span>${[m.start?`${ic('flag')} Your start +${m.start}`:'',m.rats?`${TAIL} Rat tails +${m.rats}`:'',m.head?`Event +${m.head}`:''].filter(Boolean).map(x=>`<em>${x}</em>`).join('')}</span></span></div>`;}
function introView(){const g=S.g,m=me(),q=m.asks[0]?.k==='event'?m.asks[0]:null,e=g.event&&EVENTS[g.event],news=[g.round===UNLOCK.y?'Yellow chips are now on sale.':'',g.round===UNLOCK.p?'Purple chips are now on sale.':'',g.round===6?'Everyone gets one more white 1.':'',E.isFinal(g)?'Everyone reveals each draw together. There is no more shopping: every 5 coins and every 2 rubies become a point.':g.round===g.cfg.rounds-1?'Next round is the last, so this is your final trip to the stall.':'',...m.rep.map(r=>r.k==='gain'?`You gain a ${cname(r.chip)}.`:'')].filter(Boolean);
  return sheet(E.isFinal(g)?'Last round!':`Round ${g.round} of ${g.cfg.rounds}`,`${e?`<div class="evc"><small>${e.kind==='now'?'Happens now':'All round'}</small><h3 class="disp">${e.t}</h3><p>${e.d}</p></div>`:''}${startCard(m)}${news.map(n=>`<p class="news">${n}</p>`).join('')}`,{lock:true,key:'in'+g.round,c:'mid',foot:q?q.opts.map((o,i)=>btn('ans:'+encodeURIComponent(JSON.stringify(o)),EVT[o],i?'':'go')).join(''):btn('begin','Start brewing','go')});}
const DIEF={pt1:'1 point',pt2:'2 points',ruby:'a ruby',start:'start up 1',orange:'a pumpkin'};
function repLines(p,rep,boom,sp){const L=[];for(const r of rep){const n=[r.pts?plural(r.pts,'point'):'',r.ruby?(r.ruby>1?r.ruby+' rubies':'a ruby'):'',r.start?`start up ${r.start}`:''].filter(Boolean).join(', ');
  if(r.k==='die')L.push(['Bonus die',DIEF[r.f]]);if(r.k==='black')L.push(['Black chips',n]);if(r.k==='green')L.push(['Green chips',n]);if(r.k==='purple')L.push(['Purple chips',n]);if(r.k==='leap')L.push(['Green leap',`${r.m} spaces`]);if(r.k==='space')L.push([sp?`Ruby on space ${sp}`:'Ruby space','a ruby']);if(r.k==='event')L.push(['Event',n]);if(r.k==='gain')L.push(['Free chip',cname(r.chip)]);if(r.k==='none')L.push(['None left',cname(r.chip)]);if(r.k==='boost')L.push(['Start boost',`up ${r.n}`]);if(r.k==='tube')L.push(['Tube '+r.n,(t=>t.ruby?'a ruby':t.pts?plural(t.pts,'point'):cname(t.chip))(TUBES[r.n])]);if(r.k==='score')L.push(['Pot',plural(r.pts,'point')]);if(r.k==='coins')L.push(['Coins',plural(r.pts,'point')]);}
  return L;}
function resNeed(){const g=S.g;return ['shop','gems','over'].includes(g.phase)?g.round:g.round-1;}
// Each player's total after round r and what that round added.
function roundSum(g,p,r,live){const tot=live?p.pts:g.hist[r-1]?.[p.id]??p.pts;return{tot,gain:tot-(g.hist[r-2]?.[p.id]||0)};}
const rubiesIn=rep=>rep.reduce((a,x)=>{const t=x.k==='tube'?TUBES[x.n]:x.k==='die'&&x.f==='ruby'?{ruby:1}:x;return a+(+t.ruby||0);},0);
const plus=n=>n>0?'+'+n:String(n);
function myResult(g,M,r,live){const{tot,gain}=roundSum(g,M.p,r,live),rb=rubiesIn(M.rep),L=repLines(M.p,M.rep,M.boom,M.s),shop=live&&!E.isFinal(g),big=(i,v,w,x)=>`<div>${ic(i)}<b>${v}</b><span>${w}</span><small>${x}</small></div>`;
  return`<section class="res1 ${M.boom?'bad':''}"><p>${M.boom?`Fizzled on space ${M.s}`+(live?`: ${overBy(g,M.p)}`:''):`Stopped safely on space ${M.s}`}</p><div class="got">${big('star',plus(gain),gain===1?'point':'points',`${tot} in total`)}${big('ruby',plus(rb),rb===1?'ruby':'rubies',live?`${M.p.rubies} in total`:'this round')}${shop?big('coin',M.p.coins||0,'coins','to spend'):''}</div>${L.length?`<ul>${L.map(([a,b])=>`<li><span>${a}</span><b>${b}</b></li>`).join('')}</ul>`:''}</section>`;}
function rankRow(g,x,r,live,i){const{tot,gain}=roundSum(g,x.p,r,live),rb=rubiesIn(x.rep),up=x.rep.reduce((a,l)=>a+(l.start||0)+(l.k==='die'&&l.f==='start'?1:0),0),ex=[rb?plural(rb,'ruby'):'',up?`start up ${up}`:'',...x.rep.filter(l=>l.chip&&l.k==='gain').map(l=>cname(l.chip))].filter(Boolean);
  return`<li class="${x.p.id===mi()?'me':''}">${dot(x.p)}<span class="who"><b>${esc(x.p.name)}</b><small class="${x.boom?'bad':''}">${x.boom?'Fizzled on':'Space'} ${x.s}${ex.length?`, ${ex.join(', ')}`:''}</small></span><em>${plus(gain)}</em><span class="pt ${i?'':'first'}">${star(tot)}</span></li>`;}
/* The bonus die, on top of everything and the same for everyone. Whoever went furthest without a fizzle rolls. */
const DF=['pt1','pt2','ruby','pt1','start','orange'],DFI={pt1:n=>ic('star')+'<b>1</b>',pt2:n=>ic('star')+'<b>2</b>',ruby:()=>gem(1),start:()=>ic('flag')+'<b>+1</b>',orange:()=>chip('o1',44)},DTURN={pt1:'0deg,0deg',pt2:'0deg,-90deg',ruby:'-90deg,0deg',start:'90deg,0deg',orange:'0deg,90deg'};
/* After a round: one screen for each thing that paid out, in the order of play, then the results. */
const STEPS=[['die','Bonus die'],['gain','Free chips'],['black','Black chips'],['green','Green chips'],['purple','Purple chips'],['space','Ruby spaces'],['event','Event'],['tube','Test tube']],SKIND={leap:'green',boost:'green',none:'gain'},SCOL={black:'k',green:'g',purple:'p'};
function steps(r){const g=S.g,live=r===g.round&&g.phase!=='over',P=g.players.map(p=>({p,rep:(live?p.rep:p.lastRep)||[],boom:live?p.boom:p.lastBoom,s:live?E.score(p):p.lastScore,pot:(live?p.pot:p.lastPot)||[]}));
  return STEPS.map(([k,t])=>({k,t,rows:P.map(x=>({...x,got:x.rep.filter(e=>(SKIND[e.k]||e.k)===k),ch:SCOL[k]?x.pot.filter(c=>c.c[0]===SCOL[k]).map(c=>c.c):[]})).filter(x=>x.got.length||k==='black'&&x.ch.length)})).filter(x=>x.rows.some(y=>y.got.length));}
const who=x=>x.p.id===mi(),whoHTML=x=>`<div class="dwho">${dot(x.p)}<b>${who(x)?'You':esc(x.p.name)}</b></div>`;
function dieHTML(R){return`<p class="dwhy">${R.length>1?'A tie for furthest without a fizzle. Each rolls.':'Furthest without a fizzle rolls.'}</p><div class="dice n${R.length}">${R.map((x,i)=>{const f=x.got[0].f,[a,b]=DTURN[f].split(',');return`<div class="dcol">${whoHTML(x)}<div class="dbox"><div class="cube" style="--rx:${a};--ry:${b};--i:${i}">${DF.map((q,j)=>`<i class="f${j}">${DFI[q]()}</i>`).join('')}</div></div><p class="dgot" style="--i:${i}" role="status">${who(x)?'You get':'Gets'} <b>${DIEF[f]}</b></p></div>`;}).join('')}</div>`;}
const payHTML=e=>e.k==='leap'?`<b>+${plural(e.m,'space')}</b>`:e.k==='gain'?chip(e.chip,40):e.k==='none'?'<small>None left</small>':e.k==='boost'?ic('flag')+`<b>+${e.n}</b>`:[e.pts?star(e.pts):'',e.k==='tube'?repLines(null,[e])[0][1]:'',e.ruby?gem(e.ruby):'',e.start?`<span class="st" role="img" aria-label="Start up ${e.start}">${ic('flag')}+${e.start}</span>`:''].join('');
function stepView(r,L){const i=Math.min(S.di||0,L.length-1),x=L[i],end=i===L.length-1;
  return sheet(x.t,`${x.k==='die'?dieHTML(x.rows):`<ol class="srow">${x.rows.map((y,j)=>`<li class="${who(y)?'me':''} ${y.got.length?'':'nil'}" style="--i:${j}">${whoHTML(y)}<span class="sch">${x.k==='space'?`Space ${y.s}`:y.ch.slice(0,6).map(c=>chip(c,30)).join('')+(y.ch.length>6?`<small>+${y.ch.length-6}</small>`:'')}</span><span class="spay">${y.got.map(payHTML).join('')||'<small>None</small>'}</span></li>`).join('')}</ol>`}<div class="sdots" aria-label="Step ${i+1} of ${L.length}">${L.length>1?L.map((_,j)=>`<i class="${j===i?'on':''}"></i>`).join(''):''}</div>`,{lock:true,key:'st'+r+x.k,c:'mid',foot:(end?'':btn('skipst','Skip'))+btn('dice',end?'See results':'Next','go')});}
function resultView(r){const g=S.g,live=r===g.round&&g.phase!=='over',ps=g.players.map(p=>({p,rep:live?p.rep:p.lastRep,boom:live?p.boom:p.lastBoom,s:live?E.score(p):p.lastScore})),T=x=>roundSum(g,x.p,r,live).tot,by=[...ps].sort((a,b)=>T(b)-T(a)),top=T(by[0]);
  return sheet(`Round ${r} results`,`${myResult(g,ps[mi()],r,live)}<div class="rankh"><span>Everyone</span><span>Round</span><span>Total</span></div><ol class="rank">${by.map(x=>rankRow(g,x,r,live,T(x)===top?0:1)).join('')}</ol>`,{lock:true,key:'res'+r,c:'tall',foot:btn('seen',g.phase==='over'?'See who won':g.phase==='shop'&&!me().cart?'Go to the stall':'Next','go')});}
/* shop */
function buyRows(k){const g=S.g,m=me(),left=m.coins-S.cart.reduce((a,c)=>a+E.price(g,c),0);
  return`<div class="buy">${E.shopList(g).filter(x=>x.c[0]===k).map(x=>{const inb=S.cart.includes(x.c),free=S.cart.filter(c=>c[0]!==k),avail=m.coins-free.reduce((a,c)=>a+E.price(g,c),0),why=!x.open?`From round ${UNLOCK[k]}`:!x.left?'Sold out':x.price>avail?`${x.price-avail} short`:free.length>=E.maxBuy(g)?'Basket full':'';
    return`<div class="opt ${why&&!inb?'no':''}">${chip(x.c,42)}<span>${coin(x.price)}<small>${x.left} left</small></span>${inb?btn('unput:'+x.c,'Remove'):why?`<em class="noway">${why}</em>`:btn('put:'+x.c,S.cart.some(c=>c[0]===k)?'Swap':'Add','go')}</div>`;}).join('')}</div>`;}
// Who everyone is waiting for, by name, with a clock.
const EXCUSE=['is counting coins','is reading every label','is haggling','went back for one more look','is asking about refunds','lost the shopping list','is sniffing the pumpkins','is blaming the line'],WT={k:'',t:0};
const waitSecs=()=>Math.max(0,Math.floor((Date.now()-WT.t)/1000)),clock=n=>`${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`,excuse=()=>EXCUSE[(Math.floor(waitSecs()/7)+S.g.round)%EXCUSE.length];
const startClock=()=>{const g=S.g,k=g.gid+g.round+g.phase;if(WT.k!==k){WT.k=k;WT.t=Date.now();}};
const names=L=>L.length<3?L.join(' and '):L.length+' slowpokes';
function blameLine(m){startClock();const g=S.g,L=E.waitingOn(g).filter(i=>i!==mi()).map(i=>g.players[i]),ask=L.length&&L.every(p=>p.asks.length);
  return`<span class="blame">${L.length?`<span>Blame ${esc(names(L.map(p=>p.name)))}</span> <i class="wclock">${clock(waitSecs())}</i>`:'<span>Nearly there</span>'}</span><small>${m.boom?'You fizzled.':m.ready?'You are ready.':'You are safe.'}${L.length?` ${L.length>1?'They are':esc(L[0].name)+' is'} still ${ask||g.phase!=='draw'?'choosing':'drawing'}`:''}</small>`;}
function waitView(doing){const g=S.g;startClock();
  const w=E.waitingOn(g).filter(i=>i!==mi()),late=g.players.filter(p=>w.includes(p.id)),done=g.players.filter(p=>!w.includes(p.id)),row=(p,x)=>`<li class="${x?'late':''}">${dot(p)}<b>${p.id===mi()?'You':esc(p.name)}</b><span>${x?esc(S.net&&F.label(p.id)||doing):'Done'}</span></li>`;
  return`<div class="page waitp"><h1 class="disp">${late.length===1?`Blame ${esc(late[0].name)}`:late.length?'Who is holding us up?':'Nearly there'}</h1>${late.length===1&&doing==='Still shopping'?`<p class="lead"><span>${esc(late[0].name)}</span> <span class="wx">${excuse()}</span></p>`:''}<div class="wclock" aria-hidden="true">${clock(waitSecs())}</div><ol>${late.map(p=>row(p,1)).join('')}${done.map(p=>row(p,0)).join('')}</ol></div>`;}
setInterval(()=>{const c=document.querySelector('.wclock');if(!c||!S.g)return;c.textContent=clock(waitSecs());const x=document.querySelector('.wx');if(x)x.textContent=excuse();},1000);
function shopView(){const g=S.g,m=me(),spent=S.cart.reduce((a,c)=>a+E.price(g,c),0),n=E.maxBuy(g);
  if(m.cart||(S.net&&F.pendIs('buy')))return waitView('Still shopping');
  const left=m.coins-spent;return`<div class="page stall"><header class="top"><h1 class="disp">Chip stall</h1><div class="purse">${coin(left)}${gem(m.rubies)}</div></header>
  <div class="cols"><span>${m.short?`<b>Someone earlier took the last ${cname(m.short)}.</b> Choose again.`:`Pick up to ${n} colors`}</span><i>1</i><i>2</i><i>4</i></div>
  ${C.strip()}<div class="jars">${BUYABLE.map(k=>{const L=E.shopList(g).filter(x=>x.c[0]===k),open=L[0].open,inb=S.cart.find(c=>c[0]===k),can=open&&L.some(x=>x.left&&x.price<=left);return`<button class="jar ${open?'':'shut'} ${inb?'in':''} ${can||inb?'':'dim'}" data-a="chip:${k}">${chip(inb||k,46)}<span class="tx"><b>${COLOURS[k].colour}</b>${!open?`<span class="noway">Not until round ${UNLOCK[k]}</span>`:!L.some(x=>x.left)?'<span class="noway">Sold out</span>':`<span>${ruleOf(k).short}</span>`}</span>${[1,2,4].map(v=>{const x=L.find(x=>x.c===k+v);return x?`<i class="${inb===x.c?'got':x.price<=left&&x.left&&open?'':'far'}" aria-label="${cname(x.c)} costs ${x.price}${!open?', not on sale yet':!x.left?', sold out':x.price>left&&inb!==x.c?', too expensive':''}">${inb===x.c||(open&&x.left&&x.price<=left)?ic('coin'):'<svg class="nox" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5L19 19M19 5L5 19"/></svg>'}${x.price}</i>`:'<i class="none"></i>';}).join('')}</button>`;}).join('')}</div>
  <div class="dock"><div class="slots">${Array.from({length:n},(_,i)=>S.cart[i]?`<button data-a="unput:${S.cart[i]}" aria-label="Remove ${cname(S.cart[i])}">${chip(S.cart[i],46)}</button>`:'<i></i>').join('')}</div><button class="b sq" data-a="bagall" aria-label="Your chips">${ic('bag')}</button>${btn('buy',S.cart.length?'Buy':'Buy nothing',S.cart.length?'go':'')}</div></div>`;}
function gemView(){const g=S.g,m=me(),s={r:m.rubies,flask:m.flask,tube:m.tube,start:m.start};let gain=0;for(const x of S.plan){s.r-=2;if(x==='flask')s.flask=true;if(x==='pot')s.start++;if(x==='tube'){s.tube++;if(TUBES[s.tube].ruby)s.r++;}}
  const mv=E.gemMoves(g,m,s),t=TUBES[s.tube+1],R=(k,i,a,b)=>`<button class="row" data-a="plan:${k}" ${mv.includes(k)?'':'disabled'}>${i}<span class="tx"><b>${a}</b><span>${b}</span></span><span class="cost">${gem(2)}</span></button>`;
  return`<div class="page"><header class="top"><h1 class="disp">Spend rubies</h1><div class="purse">${gem(s.r)}</div></header><p class="lead">${E.isFinal(g)?'Last chance. Leftover rubies become 1 point for every 2.':'Or save them for later.'}</p>${C.strip()}
  ${E.isFinal(g)?'':R('pot',`<span class="big">${ic('flag')}</span>`,'Move your start up 1',`Now at ${s.start}. Lasts all game.`)+R('flask',`<span class="big">${ic('flask')}</span>`,s.flask?'Flask is full':'Refill your flask','Undo one white in a later round.')}
  ${g.cfg.tubes&&t?R('tube',`<span class="big">${t.ruby?ic('ruby'):t.pts?ic('star'):chip(t.chip,34)}</span>`,'Next tube',`Gain ${t.ruby?'a ruby':t.pts?plural(t.pts,'point'):'a '+cname(t.chip)}`)+tubesView({tube:s.tube}):''}
  <div class="dock">${btn('unplan','Undo','',S.plan.length?'':'disabled')}${btn('gems',S.plan.length?'Done':'Save them','go')}</div></div>`;}
// Points won in each round, with fizzles in red. Rounds nobody has played yet stay blank.
const gains=(g,i)=>g.hist.map((h,r)=>h[i]-(r?g.hist[r-1][i]:0));
function roundTable(g){if(!g.hist.length)return'<p class="note">Round by round scores show up here after round 1.</p>';const n=g.cfg.rounds,R=Array.from({length:n},(_,i)=>i);
  return`<h3>Round by round</h3><div class="rt"><table><thead><tr><th></th>${R.map(r=>`<th scope="col">${r+1}</th>`).join('')}<th scope="col">All</th></tr></thead><tbody>${[...g.players].sort((a,b)=>b.pts-a.pts).map(p=>{const G=gains(g,p.id),top=r=>Math.max(...g.players.map(q=>gains(g,q.id)[r]));return`<tr class="${p.id===mi()?'me':''}"><th scope="row">${dot(p)}<span>${esc(p.name)}</span></th>${R.map(r=>r<G.length?`<td class="${p.tally?.log?.[r]?.[1]?'bust':G[r]===top(r)&&G[r]?'hi':''}">${G[r]}</td>`:'<td></td>').join('')}<td class="all">${p.pts}</td></tr>`;}).join('')}</tbody></table></div><p class="note"><span class="k hi">Best</span> of the round, <span class="k bust">fizzled</span></p>`;}
function playerStats(g,p){const t=p.tally||{},G=gains(g,p.id),won=G.filter((v,r)=>v&&v===Math.max(...g.players.map(q=>gains(g,q.id)[r]))).length;
  return`<div class="stats2 three">${[['Points',p.pts],['Rubies',p.rubies],['Start space',p.start],...(p.rats?[['Rat tails','+'+p.rats]]:[]),['Furthest space',t.best||0],['Fizzles',t.fizz||0],['Best rounds',won],['Bonus die rolls',t.die||0],['Rubies won',t.rubies||0],['Chips owned',p.bag.length+p.pot.length+p.aside.length+(p.hold?.length||0)]].map(([k,v])=>`<div><b class="disp">${v}</b><span>${k}</span></div>`).join('')}</div>${G.length?`<h3>Each round</h3><table class="er"><thead><tr><th>Round</th><th>Space</th><th>Points</th><th>Total</th></tr></thead><tbody>${G.map((v,r)=>{const L=t.log?.[r];return`<tr><td>${r+1}</td><td class="${L?.[1]?'bust':''}">${L?L[0]+(L[1]?' fizzled':''):''}</td><td>+${v}</td><td><b>${g.hist[r][p.id]}</b></td></tr>`;}).join('')}</tbody></table>`:''}<h3>All ${p.id===mi()?'your':'their'} chips</h3>${countRow([...p.bag,...p.pot.map(x=>x.c),...p.aside])}`;}
function awards(g){const n=p=>p.id===mi()?'You':p.name,T=g.players.filter(p=>p.tally),L=[];const top=(k,icon,t,d,min=1,f=p=>p.tally[k])=>{if(!T.length)return;const v=Math.max(...T.map(f));if(v<min)return;const w=T.filter(p=>f(p)===v);if(w.length>2)return;L.push([icon,t,w.map(n).join(' & '),d(v)]);};
  top('fizz',shape('w'),'Most fizzles',v=>plural(v,'fizzle'));top('best',ic('flag'),'Longest road',v=>`Reached space ${v}`);top('safe7',ic('flask'),'Nerves of steel',v=>`Stopped at exactly 7 whites ${v===1?'once':v+' times'}`);
  top('die',ic('star'),'Bonus die magnet',v=>plural(v,'roll'),2);top('rubies',ic('ruby'),'Ruby hunter',v=>`${v} rubies won`,3);top('white',shape('w'),'White magnet',v=>`Drew ${v} whites`,8);top('shakes',ic('bag'),'Bag shaker',v=>plural(v,'shake'),2);
  const jump=T.map(p=>[p,Math.max(...g.hist.map((h,i)=>h[p.id]-(i?g.hist[i-1][p.id]:0)))]).sort((a,b)=>b[1]-a[1])[0];if(jump)L.push([ic('star'),'Biggest round',n(jump[0]),plural(jump[1],'point')]);
  const clean=T.filter(p=>!p.tally.fizz);if(!clean.length||clean.length>2)return L.slice(0,6);L.splice(2,0,[ic('flask'),'Never fizzled',clean.map(n).join(' & '),'Not once']);return L.slice(0,6);}
function record(){const g=S.g,m=me();if(!m.tally||S.counted===g.gid)return;S.counted=g.gid;const a=store.get('stats',{}),seen=Array.isArray(a.seen)?a.seen:[a.last];if(seen.includes(g.gid))return;a.seen=[...seen,g.gid].slice(-60);const t=m.tally,add=(k,v)=>a[k]=(a[k]||0)+v,mx=(k,v)=>a[k]=Math.max(a[k]||0,v);a.last=g.gid;add('games',1);const w=g.winners.includes(mi());add('wins',w?1:0);a.streak=w?(a.streak||0)+1:0;mx('bestStreak',a.streak);mx('high',m.pts);mx('far',t.best);add('fizz',t.fizz);add('rounds',g.hist.length);add('seven',t.safe7);add('chips',t.draws);mx('worst',t.fizz);store.set('stats',a);}
function statsBody(){const a=store.get('stats',{});if(!a.games)return'<p class="lead">Finish a game and your stats will show up here.</p>';const pc=(x,y)=>y?Math.round(100*x/y)+'%':'0%';
  return`<div class="stats2">${[['Games',a.games],['Wins',`${a.wins} <small>${pc(a.wins,a.games)}</small>`],['Best score',a.high],['Furthest space',a.far],['Best win streak',a.bestStreak],['Fizzles',`${a.fizz} <small>${pc(a.fizz,a.rounds)} of rounds</small>`],['Most in one game',plural(a.worst,'fizzle')],['Stopped at exactly 7',a.seven],['Chips drawn',a.chips]].map(([k,v])=>`<div><b class="disp">${v}</b><span>${k}</span></div>`).join('')}</div>`;}
function overView(){const g=S.g,w=g.winners.map(i=>g.players[i].name),mine=g.winners.includes(mi()),tied=g.players.filter(p=>p.pts===Math.max(...g.players.map(q=>q.pts))).length>g.winners.length;
  record();return`<div class="page over"><div class="ohero" data-theme="${mine&&!['night','pine'].includes(set.theme)?'dawn':set.theme}">${overArt}<h1 class="disp">${mine?(w.length>1?'You share the win!':'You win!'):esc(w.join(' and '))+(w.length>1?' win':' wins')}</h1><p>${mine?'The cabin is yours':'They get the cabin'}</p></div>${tied?'<p class="lead">Tied on points, so the pot that went furthest in the last round wins.</p>':''}${board(g,1)}<h3>Awards</h3><div class="aw">${awards(g).map(([i,t,w,d])=>`<div>${i}<span><small>${t}</small><b>${esc(w)}</b><small>${d}</small></span></div>`).join('')}</div>${roundTable(g)}<h3>Points by round</h3>${graph(g)}<div class="dock">${btn('homeover','Home')}${S.net&&!F.room.isHost?`<div class="hold">Waiting for ${esc(g.players[F.room.X.host].name)}</div>`:btn('again','Play again','go')}</div></div>`;}
/* outer screens */
const homeView=()=>{const s=saved();return`<div class="home">${homeArt}<h1 class="disp"><span>The Whizzes</span><span>of Whitingberg</span></h1><div class="hb"><p>Draw chips, follow the road to the cabin, and stop before your pot fizzles.</p>${s?`<button class="b go big" data-a="resume">Continue<small>Round ${s.g.round} of ${s.g.cfg.rounds}, ${plural(s.g.players[0].pts,'point')}</small></button>`:''}${btn('friends','Play with friends',s?'big':'go big')}${btn('setup',s?'New game against bots':'Play against bots','big')}<nav class="four">${btn('how','How to play')}${btn('tips','Tips and practice')}${btn('stats','Your stats')}${btn('settings','Settings')}</nav>${F.recent()}</div></div>`;};
const seg=(a,o,v)=>`<div class="seg">${o.map(([k,t])=>`<button data-a="${a}:${k}" class="${String(v)===String(k)?'on':''}">${t}</button>`).join('')}</div>`;
function setupView(){const W=wear([{name:set.name,look:myLook()},...NAMES.map((_,i)=>({name:rname(i),bot:1}))]),same=[1,2,3,4].find(n=>VARIED.every(k=>cfg.books[k]===n));
  return`<div class="page setup"><header class="top"><button class="close" data-a="${F.room?'setupdone':'homeover'}" aria-label="Back">${ic('x')}</button><h1 class="disp">${F.room?'Game setup':'New game'}</h1></header>
  ${F.room?'':`<h3>Rivals</h3>${seg('n',[[1,'1'],[2,'2'],[3,'3']],cfg.n)}<div class="rvs">${NAMES.slice(0,cfg.n).map((_,i)=>[rname(i),i]).map(([n,i])=>`<button class="card" data-a="lvl:${i}">${face(W[i+1])}<b>${esc(n)}</b><span>${LEVELS[cfg.rivals[i]].t}</span></button>`).join('')}</div><p class="note">Tap a rival to change its name, level or style.</p>`}
  <h3>Chip rules</h3><div class="presets">${[1,2,3,4].map(n=>`<button data-a="preset:${n}" class="${same===n?'on':''}">Set ${n}<small>${SET_NAMES[n]}</small></button>`).join('')}<button data-a="preset:0">Surprise me</button><button data-a="custom" class="${S.custom||!same?'on':''}" aria-expanded="${!!S.custom}">Mix your own</button></div>
  ${!S.custom?'':VARIED.map(k=>`<button class="row" data-a="ver:${k}"><span class="cs">${chip(k,46)}${sym(k,cfg.books[k])}</span><span class="tx"><span class="h"><b>${COLOURS[k].colour}</b><small>Set ${cfg.books[k]} rule</small></span><span>${BOOKS[k][cfg.books[k]].short}</span></span><span class="chev">›</span></button>`).join('')}
  <h3>Rounds</h3>${seg('rounds',[[5,'5 quick'],[7,'7'],[9,'9 full']],cfg.rounds)}
  <h3>Extras</h3>${tog('events','Event cards','' +cfg.events==='true','A new twist each round')}${tog('tubes','Prize tubes',cfg.tubes,'A second track with 12 prizes')}${Object.entries(TWISTS).map(([k,t])=>tog('tw-'+k,t.t,cfg.twists[k],t.d)).join('')}${C.setup(!!F.room)}
  <div class="dock">${F.room?btn('setupdone','Done','go'):btn('start','Start game','go')}</div></div>`;}
const RI={ruby:gem,coin,star},marks=(t,z)=>fill(t,(k,n)=>k==='flask'?ic(k):RI[k]?(n?RI[k](n):ic(k)):chip(k,z),esc);
const HOW=HOWTO.map(([h,t,p])=>[h,t,()=>marks(p,60)]);
const rulesView=()=>`<div class="page rulesp"><header class="top"><button class="close" data-a="howx" aria-label="Close">${ic('x')}</button><h1 class="disp">All the rules</h1></header>${RULES.map(r=>`<details data-k="ru-${r.id}"><summary>${esc(r.title)}</summary>${r.lines.map(l=>`<p>${marks(l,24)}</p>`).join('')}</details>`).join('')}</div>`;
const howView=()=>{const[h,t,p]=HOW[S.how];return`<div class="page how"><header class="top"><button class="close" data-a="howx" aria-label="Close">${ic('x')}</button><h1 class="disp">How to play</h1></header><div class="hc card" data-k="h${S.how}"><div class="pic">${p()}</div><h2 class="disp">${h}</h2><p>${t}</p></div><div class="dots">${HOW.map((_,i)=>`<i class="${i===S.how?'on':''}"></i>`).join('')}</div>${btn('rules','See all the rules')}<div class="dock">${btn('howb','Back','',S.how?'':'disabled')}${S.how<HOW.length-1?btn('hown','Next','go'):btn('howx','Got it','go')}</div></div>`;};
function gameView(){const g=S.g,m=me(),need=resNeed();if(g.phase==='over'&&S.res<need)S.sheet=null; // no peeking at the final scores
  let main,over='';
  if(S.res<need){main=g.phase==='over'||need<g.round?`<div class="page">${S.anim?animView():''}</div>`:drawView();{const L=S.dice<need?steps(need):[];over=S.anim?'':L.length?stepView(need,L):resultView(need);}}
  else if(g.phase==='over')main=overView();
  else if(g.phase==='shop')main=shopView();
  else if(g.phase==='gems')main=m.rdone||(S.net&&F.pendIs('gems'))?waitView('Still spending rubies'):gemView();
  else{main=drawView();if(S.intro<g.round||m.asks[0]?.k==='event'&&!(S.net&&F.pend))over=introView();}
  if(m.asks[0]&&!S.anim&&!(S.net&&F.pend)&&m.asks[0].k!=='event'&&!(S.res<need&&need<g.round))over=C.ask(askView(m.asks[0]));
  return main+(S.net?F.bar(onlyMe()):'')+(S.sheet?sheets():over);}
const onlyMe=()=>{const w=E.waitingOn(S.g);return w.length===1&&w[0]===mi()&&S.intro>=S.g.round&&!S.anim&&(S.g.phase!=='draw'||me().placed>0);};
/* tiny DOM patcher, so a bot's move never swallows your tap */
function patch(a,b){if(a.nodeType!==b.nodeType||a.nodeName!==b.nodeName||(a.nodeType===1&&a.getAttribute('data-k')!==b.getAttribute('data-k'))){a.replaceWith(b);return;}
  if(a.nodeType===3){if(a.data!==b.data)a.data=b.data;return;}if(a.nodeType!==1||a.dataset.still&&a.dataset.still===b.dataset.still)return;
  for(const x of[...a.attributes])if(!b.hasAttribute(x.name))a.removeAttribute(x.name);for(const x of b.attributes)if(a.getAttribute(x.name)!==x.value)a.setAttribute(x.name,x.value);
  const A=[...a.childNodes],B=[...b.childNodes];for(let i=0;i<Math.max(A.length,B.length);i++){if(!B[i])A[i].remove();else if(!A[i])a.append(B[i]);else patch(A[i],B[i]);}}
let was='',lastScreen='',lastView='',viewAt=0,opener='';
function render(){wearLook(set);const v={friends:F.joinView,room:F.lobbyView,home:homeView,setup:setupView,tips:C.view,how:howView,rules:rulesView,game:gameView}[S.screen]();const h=S.screen==='game'?v:v+sheets();if(h===was){dress();N.look();return;}was=h;const t=document.createElement('div');t.id='app';t.innerHTML=h;const key=S.screen+(S.screen==='game'?S.g.phase:''),sh=t.querySelector('.sheet')?.dataset.k||'',view=key+'|'+sh,had=lastView.split('|')[1];
  if(sh)for(const e of t.children)if(!e.matches('.veil,.sheet'))e.inert=true;
  if(view!==lastView&&sh&&!had)opener=document.activeElement?.closest?.('[data-a]')?.dataset.a||opener;
  patch($('#app'),t);dress();was=h;if(key!==lastScreen){lastScreen=key;scrollTo(0,0);}
  if(view!==lastView){const first=!lastView;lastView=view;viewAt=performance.now();const f=x=>x?.focus({preventScroll:true});
    if(sh)f($('.sheet'));else if(!first&&(document.activeElement===document.body||!document.activeElement))f(opener&&document.querySelector(`[data-a="${CSS.escape(opener)}"]`)||$('[data-a=draw]'));}
  fxSync(S,set,S.g&&me(),S.g&&resNeed());N.look();}
/* play */
const REV=(g,p,c,before)=>{const at=p.pos-before;if(g.phase==='over')p={...p,pot:p.lastPot};if(p.boom)return['Fizzled',overBy(g,p)];if(c[0]==='r'&&p.aside.includes(c)&&E.book(g,'r')===2)return['Saved','Use it after you stop'];const v=E.book(g,'b'),hit=c[0]==='b'&&(v===3||v===4)&&TRACK[p.pos]?.ruby;if(hit)return[`+${at}`,v===3?`Blue sits on ruby space ${p.pos}: 1 ruby`:`Blue sits on ruby space ${p.pos}: ${plural(+c[1],'point')}`];return[`+${at}`,c[0]==='w'?`Whites ${E.heat(g,p)} of ${E.limit(g,p)}`:`${COLOURS[c[0]].colour} ${c[1]}`];};
let animT=0,wasWaiting=false;
function reveal(c,before,then){const g=S.g,p=me(),[t,s]=REV(g,p,c,before);S.anim={k:'chip',c,t,s,boom:p.boom,n:(p.drawN||0)+'-'+g.n};$('#live').textContent=`${COLOURS[c[0]].colour} ${c[1]}. ${t} ${s}`;
  buzz(p.boom?[90,50,180]:c[0]==='w'?35:15);
  render();fxDraw(g,p,c,before,set);clearTimeout(animT);setTimeout(()=>{busy=false;render();},quick()?120:380);animT=setTimeout(()=>{S.anim=null;render();loop();},p.boom?1500:quick()?420:900);}
function doAct(a){if(S.net){const r=F.act(a);if(!r.ok){toast(r.err);return false;}return true;}const r=E.act(S.g,0,a);if(!r.ok){toast(r.err);render();return false;}save();return true;}
function humanDraw(){if(held()||S.g.phase!=='draw'||me().st!=='draw')return;const g=S.g,at=me().pos,n=me().drawN||0;
  if(S.net){busy=true;clearTimeout(animT);S.anim={k:'shake'};render();fx.play('bag');setTimeout(()=>{if(!S.net||S.g.gid!==g.gid||!doAct({t:'draw'}))F0();},quick()?90:220);return;}
  if(E.lockstep(S.g)){if(doAct({t:'draw'})){if((me().drawN||0)>n){busy=true;reveal(me().lastDrawn,at);}else render();loop();}return;}
  busy=true;clearTimeout(animT);S.anim={k:'shake'};render();fx.play('bag');
  setTimeout(()=>{if(S.g!==g||S.screen!=='game'){if(S.g===g){busy=false;S.anim=null;}return;}const before=me().pos;if(doAct({t:'draw'}))reveal(me().lastDrawn,before);else{busy=false;S.anim=null;}loop();},quick()?90:260);}
function loop(){clearTimeout(timer);if(S.screen!=='game'||!S.g)return;const g=S.g;if(g.phase==='over')return;
  if(S.net){const w=onlyMe();if(w&&!wasWaiting){chime();if(document.hidden)document.title='Your turn! '+TITLE;}wasWaiting=w;return;}
  const wait=E.waitingOn(g),bots=wait.filter(i=>i>0);const meWait=wait.length===1&&wait[0]===0&&g.phase==='draw'&&me().placed>0&&S.intro>=g.round;if(meWait&&!wasWaiting&&!E.lockstep(g)){chime();if(document.hidden)document.title='Your turn! '+TITLE;}wasWaiting=meWait;
  if(!bots.length)return;if(S.res<resNeed()&&['shop','gems'].includes(g.phase))return;if(g.phase==='draw'&&S.intro<g.round)return;
  const lock=E.lockstep(g),human=me().st==='draw';let d=g.phase!=='draw'?60:lock?(human?90:500):(human?1300:520)/bots.length;if(S.anim&&lock)d=Math.max(d,500);
  // Taps call loop() too: keep the move already due, or steady tapping would hold the rivals up for ever.
  const now=performance.now(),at=now+d*(.7+Math.random()*.6);due=dueG===g&&due>now?Math.min(due,at):at;dueG=g;
  timer=setTimeout(()=>{due=0;if(S.g!==g||S.screen!=='game')return;const i=bots[Math.floor(Math.random()*bots.length)],n=me().drawN||0,before=me().pos;const a=decide(g,i);if(a)E.act(g,i,a);save();if((me().drawN||0)>n){busy=true;reveal(me().lastDrawn,before);}else render();loop();},due-now);}
const TITLE='The Whizzes of Whitingberg';let toastT;function toast(t){const e=$('#toast');e.textContent=t;e.className='on';clearTimeout(toastT);toastT=setTimeout(()=>e.className='',1800);}
function begin(){S.net=false;cam=camTo=null;const b=cfg.books;Object.assign(S,{screen:'game',sheet:null,cart:[],plan:[],asidePick:{},intro:0,res:0,dice:0,di:0,anim:null,g:E.newGame({rounds:cfg.rounds,books:b,tubes:cfg.tubes,events:cfg.events,twists:cfg.twists,coach:!!cfg.coach,players:[{name:set.name||'You'},...NAMES.slice(0,cfg.n).map((_,i)=>({name:rname(i),bot:cfg.rivals[i]}))]})});busy=false;save();render();loop();}
const keep=()=>{store.set('set',set);store.set('cfg',cfg);};
const F0=()=>{busy=false;if(S.anim?.k==='shake')S.anim=null;render();};
const gameCfg=()=>({rounds:cfg.rounds,books:{...cfg.books},tubes:!!cfg.tubes,events:!!cfg.events,twists:{...cfg.twists},coach:!!cfg.coachAll});
const ACT={
  shake(){if(held()||!doAct({t:'shake'}))return;busy=true;clearTimeout(animT);S.anim={k:'shake'};buzz([30,40,30,40,30]);render();fx.play('shake');setTimeout(()=>{busy=false;S.anim=null;toast('Bag shaken');render();loop();},quick()?250:550);},
  custom(){S.custom=!S.custom;},stats(){S.sheet={k:'stats'};},setup(){S.screen='setup';S.sheet=null;},how(){if(S.screen!=='how'&&S.screen!=='rules')S.from=S.screen;S.screen='how';S.how=0;S.sheet=null;},rules(){if(S.screen!=='how'&&S.screen!=='rules')S.from=S.screen;S.screen='rules';S.sheet=null;},howx(){S.screen=S.from&&S.from!=='how'?S.from:'home';},hown(){S.how++;},howb(){S.how--;},
  icon(){const nm=$('#nm')?.value;S.sheet={k:'icon',tag:set.tag,color:set.color,name:cleanName(nm)||set.name,from:S.sheet?.k};},icol(i){S.sheet={...S.sheet,color:+i};},
  iconok(){const s=S.sheet;set.tag=cleanTag(s.tag);set.color=s.color;if(!F.room){set.name=cleanName(s.name)||set.name;if(S.g){S.g.players[0].name=set.name;save();}const e=$('#nm');if(e&&set.name!=='You')e.value=set.name;}keep();F.room?.setLook(myLook());S.sheet=s.from?{k:s.from}:null;},
  settings(){S.sheet={k:'settings'};},home(){if(S.g?.phase!=='over')S.sheet={k:'sure',w:'leave'};else ACT.leaveyes();},leaveyes(){if(S.net){F.ACT.leaveroom();return;}save();S.screen='home';S.sheet=null;},homeover(){if(S.net){F.ACT.leaveroom();return;}F.forget();if(S.g?.phase==='over')store.del('save');S.screen='home';S.sheet=null;},
  resume(){const s=saved();if(!s)return;cam=camTo=null;Object.assign(S,{screen:'game',g:s.g,intro:s.intro,res:s.res,dice:0,di:0,sheet:null,cart:[],plan:[],anim:null});busy=false;},
  start(){begin();},again(){if(S.net){F.room.start(S.g.cfg);return;}begin();},close(){S.sheet=null;},back(){S.sheet={k:'guide'};},menu(){S.sheet={k:'menu'};},guide(){S.sheet={k:'guide'};},bag(){S.sheet={k:'bag'};},pl(i){S.sheet={k:'pl',i:+i};},bagall(){S.sheet={k:'rival',i:mi()};},event(){S.sheet={k:'event'};},track(){S.sheet={k:'track'};},flaskinfo(){S.sheet={k:'flask'};},rival(i){S.sheet={k:'rival',i:+i};},chip(c){S.sheet={k:'chip',c,back:S.sheet?.k==='guide'};},
  motion(v){set.motion=v;keep();},spot(i){tapPlace(+i);},look(k,v){setLook(set,k,v);keep();},tog(k){if(k in set)set[k]=!set[k];else if(k.startsWith('tw-')){k=k.slice(3);cfg.twists={...cfg.twists,[k]:!cfg.twists[k]};}else cfg[k]=!cfg[k];keep();},
  n(v){cfg.n=+v;keep();},rounds(v){cfg.rounds=+v;keep();},lvl(i){S.sheet={k:'bot',solo:+i,lv:cfg.rivals[i]};},preset(n){for(const k of VARIED)cfg.books[k]=+n||1+Math.floor(Math.random()*4);keep();},ver(c){S.sheet={k:'ver',c};},setver(k,v){cfg.books[k]=+v;S.sheet=null;keep();},
  rebag(i){const c=me().aside[+i];if(held()||!c||!doAct({t:'rebag',i:+i}))return;fx.play('bag');toast(`${COLOURS[c[0]].colour} ${c[1]} is back in your bag`);},
  begin(){S.intro=S.g.round;save();},draw(){S.sheet=null;const m=me();if(set.check&&!busy&&S.g.phase==='draw'&&m.st==='draw'&&!(m.shield>0)&&S.risk!==S.g.round&&E.fizzleChance(S.g,m)>=.5){S.risk=S.g.round;S.sheet={k:'sure',w:'risk'};return;}humanDraw();},drawyes(){S.sheet=null;humanDraw();},stop(){const m=me();if(set.check&&!busy&&m.bag.length&&m.pos<52&&E.fizzleChance(S.g,m)===0){S.sheet={k:'sure',w:'stop'};return;}ACT.stopyes();},
  stopyes(){S.sheet=null;if(busy)return;doAct({t:'stop'});},flask(){if(S.anim?.k==='shake')return;if(E.canFlask(S.g,me()))fx.play('flask');if(doAct({t:'flask'})){toast('White put back');}},
  ans(v){const q=me().asks[0];if(!q)return;const before=me().pos,n=me().pot.length;if(doAct({t:'answer',id:q.id,v:JSON.parse(decodeURIComponent(v))})){S.asidePick={};if(q.k==='event')S.intro=S.g.round;if(!S.net&&q.k==='peek'&&v!=='null'){busy=true;reveal(q.chips[+v],before);}save();}},aside(i,v){S.asidePick={...S.asidePick,[i]:v};},
  dice(){const n=resNeed();if(++S.di>=steps(n).length){S.dice=n;S.di=0;}},skipst(){S.dice=resNeed();S.di=0;},
  seen(){S.res=resNeed();S.cart=[];S.plan=[];save();},
  put(c){S.cart=[...S.cart.filter(x=>x[0]!==c[0]),c];S.sheet=null;fx.play('pick',{colour:c[0],delay:20});},unput(c){S.cart=S.cart.filter(x=>x!==c);},buy(){const left=me().coins-S.cart.reduce((a,c)=>a+E.price(S.g,c),0),can=E.shopList(S.g).some(x=>x.open&&x.left&&x.price<=left);if(set.check&&!S.cart.length&&can){S.sheet={k:'sure',w:'coins',n:left};return;}ACT.buyyes();},buyyes(){S.sheet=null;if(S.cart.length)fx.play('buy',{count:S.cart.length});if(doAct({t:'buy',cart:S.cart})){S.cart=[];S.plan=[];}},
  plan(k){S.plan=[...S.plan,k];fx.play('pick');},unplan(){S.plan=S.plan.slice(0,-1);},gems(){if(doAct({t:'gems',plan:S.plan}))S.plan=[];}
};
// A second tap meant for the last screen must not press whatever has just appeared under the finger.
const GUARD=new Set(['rebag','draw','stop','flask','shake','ans','begin','seen','buy','gems','again','homeover']);
// Friends rooms: every change from any phone comes through here, including the answer to my own move.
// The newest version, and playing offline. In a room the host is asked to refresh first; the others then follow.
const N=fresh({atHome:()=>S.screen==='home'&&!S.sheet&&!F.room,may:()=>!F.room||F.room.isHost,playing:()=>S.screen==='game'||!!F.room,save:()=>{if(S.g)save();},render:()=>render()});
const F=friends({fresh:N,solo:i=>({name:rname(i),set(n,lv){cfg.names={...cfg.names,[i]:n};cfg.rivals[i]=lv;keep();},taken:n=>[set.name,...[0,1,2].filter(j=>j!==i).map(rname)].includes(n)}),sheet,store,esc,btn,ic,set,cfg:gameCfg,toast,render:()=>render(),VERSION,S,waitingOn:E.waitingOn,face,iconRow,look:myLook,unstick:()=>F0(),
  nudge:ago=>{if(S.net&&busy&&S.anim?.k==='shake'&&!F.pend&&ago>1500)F0();},
  onQuit(){clearTimeout(animT);busy=false;Object.assign(S,{net:false,g:null,anim:null,sheet:null,screen:'home'});cam=camTo=null;document.title=TITLE;},
  onGame(room){const X=room.X;
    if(!X||room.seat<0){if(S.net)Object.assign(S,{net:false,g:null,anim:null,sheet:null});busy=false;if(S.screen!=='setup'||!room.isHost||X)S.screen='room';render();return;}
    const old=S.net&&S.g?.gid===X.g.gid?S.g.players[room.seat]:null,g=S.g=X.g;S.net=true;if(g.phase==='over')record();
    if(!old){const v=store.get('rview',{}),same=v.gid===g.gid;clearTimeout(animT);busy=false;cam=camTo=null;Object.assign(S,{dice:0,di:0,anim:null,sheet:null,cart:[],plan:[],asidePick:{},risk:0,intro:same?v.intro:0,res:same?v.res:g.round===1&&g.phase!=='over'?0:g.round-1,screen:'game'});save();}
    const m=me(),drew=old&&(m.drawN||0)>(old.drawN||0),took=old&&old.asks[0]?.k==='peek'&&m.pot.length>old.pot.length;
    if(S.screen==='game'&&(drew||took)){busy=true;reveal(took?m.pot.at(-1).c:m.lastDrawn,old.pos);}else{if(S.anim?.k==='shake'&&!F.pend&&m.ready){busy=false;S.anim=null;}render();}
    loop();}});
Object.assign(ACT,F.ACT);
// Tips, practice and the coach live in tips.js and coach.js.
const C=tipsUI({S,ic,btn,chip,st,sheet,cfg:()=>cfg,held,mi,save});C.wrap(ACT);GUARD.add('coachgo');
export function boot(){document.body.insertAdjacentHTML('afterbegin',DEFS+'<div id="live" role="status"></div>');
  document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled||b.ariaDisabled==='true')return;const[k,...r]=b.dataset.a.split(':');if(S.screen==='game'&&GUARD.has(k)&&performance.now()-viewAt<300)return;const f=ACT[k];if(!f)return;f(...r);render();loop();});
  document.addEventListener('input',e=>{const s=S.sheet,k={itag:'tag',iname:'name'}[e.target.id];if(s?.k!=='icon'||!k)return;const v=k==='tag'?cleanTag(e.target.value):e.target.value;if(k==='tag'&&!e.isComposing&&e.target.value!==v)e.target.value=v;S.sheet={...s,[k]:v};render();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.sheet){S.sheet=null;render();}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(S.g)save();}else{document.title=TITLE;loop();}});
  window.__whizz={S:()=>S,E,F};
  N.boot();const stay=N.stay();F.boot();if(S.screen==='room'||S.screen==='friends'){render();return;}
  const s=saved(),raw=store.get('save',null);if(!s&&raw?.g&&!(raw.g.v>1)&&!goodGame(raw.g))store.del('save');
  if(s&&s.g.phase!=='over'&&!stay)ACT.resume();
  try{render();loop();}catch(e){clearTimeout(timer);store.del('save');Object.assign(S,{screen:'home',g:null,sheet:null});render();}
  if(raw&&!S.g&&!saved()&&!(Date.now()-raw.t>=864e5))toast(raw.g?.v>1?'Your saved game needs a newer version. Please refresh.':'Your saved game was damaged and could not be opened.');}
