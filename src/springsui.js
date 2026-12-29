// What the Hot Springs expansion looks like: the trail, the neighbors and the helpers. It borrows the shared pieces of ui.js.
import * as E from './engine.js';
import {TRAIL,TOP_SPOT,CLIMBS,NUM,POWERS,POWER_KEYS,HELPERS} from './springs.js';
import {PEOPLE} from './people.js';import {portrait} from './faces.js';
export const personFor=k=>PEOPLE[POWER_KEYS.indexOf(k)%PEOPLE.length];
export function springsUI(U){const{S,esc,btn,ic,chip,star,gem,plural,cname,sheet}=U,on=()=>!!S.g?.cfg.springs;
  const pic=(k,z,c)=>portrait(personFor(k),z,c),cost=k=>gem(HELPERS[k].cost);
  // Flat little pictures for the helpers.
  const HI={lift:'M12 20V5M6 11l6-6 6 6',fire:'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-4 1-8z',mail:'M3 6h18v12H3zM3 7l9 7 9-7',library:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',tow:'M2 16V9h9v7M11 11h5l5 3v2h-2M5 18a1.500 1.500 0 1 0 0-.1M16 18a1.500 1.500 0 1 0 0-.1M4 9l7-6',band:'M4 4h16v16H4zM9 9h.01M15 15h.01M12 12h.01',photo:'M3 7h4l2-3h6l2 3h4v12H3zM12 9.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7',trade:'M4 8h15l-4-4M20 16H5l4 4',guide:'M4 20l5-8 4 4 7-12M15 4h5v5'};
  const hic=k=>`<svg class="ic hic" viewBox="0 0 24 24" aria-hidden="true"><path d="${HI[k]}" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  /* the trail */
  const prize=(z,s=20)=>z.pts?star(z.pts):z.ruby?gem(z.ruby):z.chip?chip(z.chip,s):`<span class="st" role="img" aria-label="Start up ${z.start}">${ic('flag')}+${z.start}</span>`;
  const dots=(at,from=at)=>`<span class="tdots" role="img" aria-label="Trail spot ${at} of ${TOP_SPOT}">${TRAIL.map((_,i)=>i?`<i class="${i<=from?'on':i<=at?'new':''}"></i>`:'').join('')}</span>`;
  const bigTrail=at=>`<ol class="trail">${TRAIL.map((z,i)=>i?`<li class="${i<=at?'on':i===at+1?'next':''}"><small>${i}</small>${prize(z)}</li>`:'').join('')}</ol>`;
  const climbList=p=>{const L=E.climbs(p);return`<ul class="climbs">${Object.entries(CLIMBS).map(([k,c])=>`<li class="${L.includes(k)?'on':''}"><i aria-hidden="true">${L.includes(k)?'✓':''}</i>${c.t}${L.includes(k)?'<em>1 step</em>':''}</li>`).join('')}</ul>`;};
  /* the neighbors */
  const card=(k,z=64)=>{const q=personFor(k);return`<div class="ncard">${pic(k,z)}<div><b>${esc(q.name)}</b><small>${esc(q.line)}</small><p>${POWERS[k].d}</p></div></div>`;};
  const faceOf=(p,z=20)=>p.power?pic(p.power,z,'mini'):'';
  const ask=(q,A,L)=>sheet('Pick your neighbor',`<p class="lead">One neighbor helps you all game.</p><div class="npick">${q.opts.map(k=>`<button data-a="ans:${encodeURIComponent(JSON.stringify(k))}">${card(k,72)}</button>`).join('')}</div>`,{...L,c:'mid'});
  /* while drawing */
  const useBtn=(k,i)=>`<button class="hbtn" data-a="hire:${k}${i===undefined?'':':'+i}" aria-label="${HELPERS[k].t}, ${plural(HELPERS[k].cost,'ruby')}">${hic(k)}<b>${HELPERS[k].b}</b>${cost(k)}</button>`;
  const ready=(p,w)=>S.g.helpers.filter(k=>w.includes(HELPERS[k].when)&&E.helpNow(S.g,p,k));
  const nextUp=p=>p.seen?`<span class="nextup" role="img" aria-label="Next ${p.seen>1?'chips':'chip'}: ${p.bag.slice(-p.seen).reverse().map(cname).join(', ')}"><b>Next</b>${p.bag.slice(-p.seen).reverse().map(c=>chip(c,30,E.wouldFizzle(S.g,p,c)?'danger':'')).join('')}</span>`:'';
  function strip(m,busy){if(!on()||!m.power)return'';const n=E.climbs(m).length,B=busy?[]:[E.nearNow(S.g,m)&&m.power==='peek'?`<button class="hbtn own" data-a="hspeek"><b>Peek</b></button>`:'',...ready(m,['first','draw']).map(k=>useBtn(k))].filter(Boolean),A=B.join('');
    return`<div class="hs ${B.length+(m.seen>1?2:m.seen?1:0)>3?'full':B.length+(m.seen>1?2:m.seen?1:0)>2?'full3':''}"><button class="hme" data-a="springs" aria-label="Your neighbor ${esc(personFor(m.power).name)}, the trail and the helpers">${pic(m.power,38)}</button><button class="htrail" data-a="springs" aria-label="Hot Springs trail, spot ${m.trail} of ${TOP_SPOT}. This pot climbs ${plural(n,'step')} so far">${dots(Math.min(TOP_SPOT,m.trail+n),m.trail)}<small>${m.trail>=TOP_SPOT?'Top of the trail':n?`Climbs ${n} so far`:`Trail: spot ${m.trail}`}</small></button>${nextUp(m)}${A?`<span class="hbtns">${A}</span>`:''}</div>`;}
  const whenText={first:'Before your first draw',draw:'While you draw',shop:'At the stall',end:'When you spend rubies'};
  const helperRow=(k,p,t=1)=>{const used=p?.used.includes(k),now=p&&t&&E.helpNow(S.g,p,k),x=`${hic(k)}<span class="tx"><b>${HELPERS[k].t}</b><span>${HELPERS[k].d}</span><small>${used?'You used this one':now?'Tap to use':whenText[HELPERS[k].when]}</small></span>${used?'':cost(k)}`;return now?`<button class="row hrow" data-a="hire:${k}">${x}</button>`:`<div class="row hrow ${used?'used':''}">${x}</div>`;};
  // Everything about the expansion on one sheet. p is nobody when the whole table looks.
  const info=p=>sheet('Hot Springs and neighbors',`${p?card(p.power)+`<h3>Trail: spot ${p.trail} of ${TOP_SPOT}</h3>`:S.g.players.map(q=>`<h3>${esc(q.name)}</h3>${card(q.power,48)}${dots(q.trail)}`).join('')+'<h3>Trail prizes</h3>'}${bigTrail(p?p.trail:0)}<p class="note">After each round, your pot climbs 1 step for each of these:</p>${p?climbList(p):`<ul class="climbs">${Object.values(CLIMBS).map(c=>`<li><i></i>${c.t}</li>`).join('')}</ul>`}<h3>Helpers this game</h3><p class="note">Each one works once for you, for the rubies shown.</p>${S.g.helpers.map(k=>helperRow(k,p,!!p)).join('')}`,{key:'springs',c:'tall'});
  const about=p=>on()&&p.power?`${card(p.power,52)}<div class="abtrail"><small>Trail</small>${dots(p.trail)}<small>${p.trail} of ${TOP_SPOT}</small></div>`:'';
  // Paying a helper. The mail carrier and the trading post also need a chip.
  function hireSheet(s,p){const k=s.h,h=HELPERS[k],g=S.g;if(!E.helpNow(g,p,k))return'';const own=k==='mail'?[...new Set(p.bag)]:k==='trade'?E.tradeable(g,p):null,order=c=>'wogbrypkt'.indexOf(c[0])*10+ +c[1];
    const picks=own?`<div class="picks">${own.sort((a,b)=>order(a)-order(b)).map(c=>`<button class="pk" data-a="hiredo:${k}:${c}">${chip(c,52)}<b>${k==='trade'?`+${plural(E.price(g,c),'coin')}`:cname(c)}</b></button>`).join('')}</div>`:'';
    return sheet(h.t,`<div class="hbig">${hic(k)}</div><p class="lead">${h.d}</p>${picks}<p class="note">You have ${plural(p.rubies,'ruby')}. ${own?`This costs ${h.cost}. `:''}Once a game.</p>`,{key:'hire'+k,foot:own?btn('close','Not now','dark'):btn('hiredo:'+k,`Pay ${plural(h.cost,'ruby')}`,'go')+btn('close','Not now')});}
  /* the stall and the ruby page */
  function stall(p,cart){if(!on())return'';const L=[],pays=E.thriftPays(S.g,p,cart);
    if(p.power==='thrift')L.push(`<span class="hnote ${pays?'on':''}">${pic('thrift',28)}<span>${pays?'You leave with enough coins':`Leave with ${NUM.thriftCoins} or more coins`}: ${NUM.thriftPts?star('+'+NUM.thriftPts):''}${gem('+'+NUM.thriftRuby)}</span></span>`);
    if(p.power==='twins')L.push(`<span class="hnote">${pic('twins',28)}<span>Two of one color is fine. The second costs ${NUM.twinsOff} less.</span></span>`);
    const T=ready(p,['shop']);if(T.length)L.push(useBtn(T[0]));return L.length?`<div class="hstall">${L.join('')}</div>`:'';}
  function rubyRows(p){if(!on())return'';const scrap=E.nearNow(S.g,p)&&p.power==='scrap',H=ready(p,['end']);
    return(scrap?`<button class="row" data-a="hsscrap">${pic('scrap',46)}<span class="tx"><b>Throw away a white 1</b><span>Gone for good. ${plural(NUM.scrapMax-p.scraps,'time')} left this game.</span></span><span class="cost">${gem(NUM.scrapCost)}</span></button>`:'')+H.map(k=>helperRow(k,p)).join('');}
  /* after a round */
  const NAMES={near:e=>personFor(e.pow).name,help:e=>HELPERS[e.h].t};
  const pay=e=>`${e.pts?star(e.pts):''}${e.ruby?gem(e.ruby):''}${e.chip&&e.k==='trail'?chip(e.chip,26):''}${e.start?`<span class="st" role="img" aria-label="Start up ${e.start}">${ic('flag')}+${e.start}</span>`:''}`;
  const say=(k,y)=>k==='trail'?(e=>dots(e?e.to:y.p.trail,e?e.from:undefined))(y.got[0]):y.got.filter(e=>NAMES[e.k]).map(e=>`<span class="hsay">${e.k==='near'?pic(e.pow,26,'mini'):hic(e.h)}<small>${e.pow==='scrap'?'A white 1 is gone':e.k==='help'?NAMES.help(e)+(e.h==='tow'?`: ${NUM.tow} further next round`:''):esc(NAMES.near(e))}</small></span>`).join('');
  // My four climbs, above the list for everyone.
  const why=y=>{const L=y?.got.find(e=>e.why)?.why||[];return`<ul class="climbs four4">${Object.entries(CLIMBS).map(([k,c])=>`<li class="${L.includes(k)?'on':''}"><i aria-hidden="true">${L.includes(k)?'✓':''}</i>${c.n}</li>`).join('')}</ul>`;};
  const line=e=>{const n=[e.pts?plural(e.pts,'point'):'',e.ruby?plural(e.ruby,'ruby'):'',e.start?`start up ${e.start}`:'',e.chip&&e.k==='trail'?cname(e.chip):''].filter(Boolean).join(', ');
    return e.k==='trail'?[`Trail to ${e.to}`,n]:e.k==='near'?[esc(NAMES.near(e)),n||'a white 1 is gone']:e.k==='help'&&(n||e.late)?[NAMES.help(e),n||(e.h==='tow'?`${NUM.tow} further next round`:'paid')]:null;};
  return{on,strip,ask,info,about,hireSheet,stall,rubyRows,faceOf,pay,say,why,line,useBtn,ready,nextUp,card,pic};}
