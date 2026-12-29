// What the Essence expansion looks like: the flask, the neighbors and the helpers. It borrows the shared pieces of ui.js.
import * as E from './engine.js';
import {TRACKS,TYPES,TOKEN,TOP_SPACE,NUM,POWERS,POWER_KEYS,HELPERS,costOf} from './essence.js';
import {PEOPLE} from './people.js';import {portrait} from './faces.js';
export const personFor=k=>PEOPLE[POWER_KEYS.indexOf(k)%PEOPLE.length];
export const FLASK='<svg class="ic eflask" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.500 3h5v6.500l5 8.500c1 1.700 0 3-1.700 3H6.200c-1.700 0-2.700-1.300-1.700-3l5-8.500z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M7.200 15.500h9.600l1.700 3c.4.700 0 1.300-.7 1.300H6.200c-.7 0-1.100-.6-.7-1.300z" fill="#35B5A6"/><path d="M8.500 3h7" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg>';
export function essenceUI(U){const{S,esc,btn,ic,chip,star,gem,plural,cname,sheet}=U,on=()=>!!S.g?.cfg.essence,hel=()=>!!S.g?.helpers?.length;
  const pic=(k,z,c)=>portrait(personFor(k),z,c),A1=v=>encodeURIComponent(JSON.stringify(v));
  // Flat little pictures for the helpers.
  const HI={lift:'M12 20V5M6 11l6-6 6 6',fire:'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-4 1-8z',mail:'M3 6h18v12H3zM3 7l9 7 9-7',library:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',tow:'M2 16V9h9v7M11 11h5l5 3v2h-2M5 18a1.500 1.500 0 1 0 0-.1M16 18a1.500 1.500 0 1 0 0-.1M4 9l7-6',band:'M4 4h16v16H4zM9 9h.01M15 15h.01M12 12h.01',photo:'M3 7h4l2-3h6l2 3h4v12H3zM12 9.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7',trade:'M4 8h15l-4-4M20 16H5l4 4',guide:'M4 20l5-8 4 4 7-12M15 4h5v5',auction:'M13 4l7 7M10 7l7 7M12 9L4 17l3 3 8-8M3 21.500h9',junk:'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6'};
  HI.any='M9 9a3 3 0 1 1 4.500 2.600C12.500 12.300 12 13 12 14M12 18h.01M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19';
  const hic=k=>`<svg class="ic hic" viewBox="0 0 24 24" aria-hidden="true"><path d="${HI[k]}" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const RAT='<svg class="tail" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20c7 1 5-7 10-7s2 6 6 4-1-11-5-13"/></svg>',tails=n=>`<span class="st" role="img" aria-label="${n===1?'a rat tail':n+' rat tails'}">${RAT}+${n}</span>`;
  /* the flask: spaces 0 to 10 */
  // A little flask, filled as far as there is essence left.
  const meter=n=>`<span class="emeter" role="img" aria-label="${n} essence left"><svg viewBox="0 0 30 40" aria-hidden="true"><path d="M10 3h10v9l7 14c2 5 0 11-6 11H9c-6 0-8-6-6-11l7-14z" class="eg"/><clipPath id="ef${n}"><rect y="${(37-n*2.7).toFixed(1)}" width="30" height="40"/></clipPath><path d="M10 3h10v9l7 14c2 5 0 11-6 11H9c-6 0-8-6-6-11l7-14z" class="el" clip-path="url(#ef${n})"/><path d="M8 3h14" class="ec"/></svg><b>${n}</b></span>`;
  const prize=z=>!z?'<span class="nil">0</span>':`${z.pts?star(z.pts):''}${z.tail?tails(z.tail):''}${z.ruby?gem(z.ruby):''}${z.chip?chip(z.chip,22):''}`;
  // Every neighbor has a row of prizes of their own.
  const spaces=(at,k,c='')=>`<ol class="espaces ${c}">${TRACKS[k].map((z,i)=>i?`<li class="${i===at?'at':i<at?'on':''}"><small>${i}</small>${prize(z)}</li>`:'').join('')}</ol>`;
  // Everything that moved the essence, piece by piece.
  const count=e=>`<span class="ecount">${e.colors.map(k=>chip(k,24)).join('')}${e.loco?`<i class="el6">Locoweed +${e.loco}</i>`:''}${e.seven?'<i class="e7">Exactly 7 whites</i>':''}${e.fizz?`<i class="ef">Next to a fizzle${e.fizz>1?' x2':''}</i>`:''}${e.more?`<i>${HELPERS.guide.t} +${e.more}</i>`:''}${e.colors.length+e.seven+e.fizz+e.more?'':'<i>No colors</i>'}</span>`;
  const how=e=>`<ul class="ehow"><li><span>Colors, not white</span><span>${e.colors.map(k=>chip(k,24)).join('')}</span><b>+${e.colors.length}</b></li>${e.loco?`<li><span>Each locoweed</span><b>+${e.loco}</b></li>`:''}<li><span>Whites at exactly 7</span><b>+${e.seven}</b></li><li><span>Neighbors who fizzled</span><b>+${e.fizz}</b></li>${e.more?`<li><span>${HELPERS.guide.t}</span><b>+${e.more}</b></li>`:''}</ul>`;
  /* the neighbors */
  const card=(k,z=64)=>{const q=personFor(k);return`<div class="ncard">${pic(k,z)}<div><b>${esc(q.name)}</b><small>${esc(q.line)}</small><p>${POWERS[k].d}</p></div></div>`;};
  const full=(k,z,at=0)=>card(k,z)+spaces(at,k,'erow');
  const faceOf=(p,z=20)=>p.power?pic(p.power,z,'mini'):'';
  const ask=(q,A,L)=>sheet('Pick your neighbor',`<p class="lead">They help you all game, and each pays different prizes for your essence.</p><div class="npick">${q.opts.map(k=>`<button data-a="ans:${A1(k)}">${full(k,60)}</button>`).join('')}</div>`,{...L,c:'tall'});
  // After the count: stay, or go down to a space that pays something else.
  const pays=(p,at)=>{const v=E.payout(p,at);return v?` and ${star(v)} from ${esc(personFor(p.power).name)}`:'';},gets=(p,at)=>{const z=E.prizeAt(p,at),v=E.payout(p,at);return z?prize(z)+pays(p,at):v?`${star(v)} from ${esc(personFor(p.power).name)}`:'no prize';};
  const askSpace=(q,p,L)=>{const[at,...lows]=q.opts,fuel=costOf(p.power);return sheet('Essence',`<div class="etop">${meter(at)}<p class="lead"><b>You reach space ${at}</b><span>${gets(p,at)}</span></p></div>${p.count?how(p.count):''}${spaces(at,p.power)}${fuel?`<p class="note">The spaces you stay on are essence to spend next round.</p>`:''}`,{...L,c:'mid',foot:btn('ans:'+A1(at),`Stay on ${at}`,'go')+lows.map(low=>btn('ans:'+A1(low),`<span>${lows.length>1?'Down':'Go down'} to ${low}</span><small class="blow">${prize(E.prizeAt(p,low))}</small>`)).join('')});};
  /* while drawing */
  const useBtn=(k,i)=>`<button class="hbtn" data-a="hire:${k}${i===undefined?'':':'+i}" aria-label="${HELPERS[k].t}, free, once a game">${hic(k)}<b>${HELPERS[k].b}</b><i>Free</i></button>`;
  const powerBtn=(p,i)=>E.nearNow(S.g,p)?`<button class="hbtn own" data-a="hspower${i===undefined?'':':'+i}" aria-label="${POWERS[p.power].n}, ${costOf(p.power)} essence"><b>${POWERS[p.power].n}</b><i>${costOf(p.power)} ${FLASK}</i></button>`:'';
  const ready=(p,w)=>(S.g.helpers||[]).filter(k=>w.includes(HELPERS[k].when)&&E.helpNow(S.g,p,k));
  const nextUp=p=>p.seen?`<span class="nextup" role="img" aria-label="Next ${p.seen>1?'chips':'chip'}: ${p.bag.slice(-p.seen).reverse().map(cname).join(', ')}"><b>Next</b>${p.bag.slice(-p.seen).reverse().map(c=>chip(c,30,E.wouldFizzle(S.g,p,c)?'danger':'')).join('')}</span>`:'';
  const favs=p=>`<span class="favs" role="img" aria-label="${plural(S.g.helpers.filter(k=>!p.used.includes(k)).length,'favor')} left">${S.g.helpers.map(k=>`<i class="${p.used.includes(k)?'off':''}">${hic(k)}</i>`).join('')}</span>`;
  function strip(m,busy){if(!(on()&&m.power)&&!hel())return'';const e=on()&&m.power&&E.essenceOf(S.g,m),B=busy?[]:[on()?powerBtn(m):'',...ready(m,['first','draw']).map(k=>useBtn(k))].filter(Boolean),w=B.length+(m.seen>1?2:m.seen?1:0);
    if(!e)return`<div class="hs fv ${w>3?'full':w>2?'full3':''}"><button class="htrail" data-a="essence" aria-label="Your favors">${favs(m)}<small>Favors</small></button>${nextUp(m)}${B.length?`<span class="hbtns">${B.join('')}</span>`:''}</div>`;
    return`<div class="hs ${w>3?'full':w>2?'full3':''}"><button class="hme" data-a="essence" aria-label="Your neighbor ${esc(personFor(m.power).name)}, the essence and your favors">${pic(m.power,38)}</button>${costOf(m.power)?`<button class="hme mt" data-a="essence" aria-label="${m.ess} essence left to spend">${meter(m.ess)}</button>`:''}<button class="htrail" data-a="essence" aria-label="Essence so far this round: ${e.n}"><span class="edots">${e.colors.map(k=>chip(k,17)).join('')||'<i></i>'}</span><small>${m.dare?'Next chip scores':`<b>${e.colors.length}</b> ${e.colors.length===1?'color':'colors'}<span> so far</span>`}</small></button>${nextUp(m)}${B.length?`<span class="hbtns">${B.join('')}</span>`:''}</div>`;}
  const whenText={first:'Before your first draw',draw:'While you draw',shop:'At the stall',end:'After the scores'};
  const helperRow=(k,p,t=1)=>{const used=p?.used.includes(k),now=p&&t&&E.helpNow(S.g,p,k),x=`${hic(k)}<span class="tx"><b>${HELPERS[k].t}</b><span>${HELPERS[k].d}</span><small>${used?'You used this one':now?'Tap to use, free':whenText[HELPERS[k].when]}</small></span>`;return now?`<button class="row hrow" data-a="hire:${k}">${x}</button>`:`<div class="row hrow ${used?'used':''}">${x}</div>`;};
  // Everything about the expansion on one sheet. p is nobody when the whole table looks.
  const info=p=>{const live=p&&S.g.phase==='draw',left=p?S.g.helpers?.filter(k=>!p.used.includes(k)).length:0;
    const ess=!on()?'':`${p?card(p.power)+(costOf(p.power)&&live?`<div class="etop">${meter(p.ess)}<p class="lead"><b>${p.ess} essence to spend</b><span>Kept from last round</span></p></div>`:'')+(live?`<h3>This round so far: ${E.essenceOf(S.g,p).n}</h3>${how(E.essenceOf(S.g,p))}`:'')+`<h3>What each space gives you</h3>${spaces(live?E.essenceOf(S.g,p).n:0,p.power)}`:S.g.players.filter(q=>q.power).map(q=>`<h3>${esc(q.name)}</h3>${full(q.power,48)}`).join('')}<p class="note">${E.isFinal(S.g)?'In the last round every space is 1 point instead.':'A rat tail starts you 1 space further next round.'}</p>`;
    const fav=!hel()?'':`<h3>Favors this game</h3><p class="note">Each one is free and works once.${S.g.cfg.helpers?` ${p?`You have ${left} left. `:''}One you never use is ${TOKEN} points at the end.`:''}</p>${S.g.helpers.map(k=>helperRow(k,p,!!p)).join('')}`;
    return sheet(on()?'Essence':'Favors',ess+fav,{key:'essence',c:'tall'});};
  const about=p=>hel()&&!on()?favs(p):on()&&p.power?`${full(p.power,52)}${costOf(p.power)?`<div class="abtrail">${meter(p.ess)}<small>${p.ess} essence</small></div>`:''}`:'';
  // Using a helper. The mail carrier and the trading post also need a chip.
  function hireSheet(s,p){const k=s.h,h=HELPERS[k],g=S.g;if(!E.helpNow(g,p,k))return'';const own=k==='mail'?[...new Set(p.bag)]:k==='trade'?E.tradeable(g,p):null,order=c=>'wogbrypkt'.indexOf(c[0])*10+ +c[1];
    const picks=own?`<div class="picks">${own.sort((a,b)=>order(a)-order(b)).map(c=>`<button class="pk" data-a="hiredo:${k}:${c}">${chip(c,52)}<b>${k==='trade'?`+${plural(E.price(g,c),'coin')}`:cname(c)}</b></button>`).join('')}</div>`:'';
    return sheet(h.t,`<div class="hbig">${hic(k)}</div><p class="lead">${h.d}</p>${picks}<p class="note">Free, but only once a game.${g.cfg.helpers?` Save it to the end for ${TOKEN} points.`:''}</p>`,{key:'hire'+k,foot:own?btn('close','Not now','dark'):btn('hiredo:'+k,'Use it','go')+btn('close','Not now')});}
  /* the stall and the ruby page */
  function stall(p,cart){if(!on()&&!hel())return'';const L=[],note=(k,t,x='')=>L.push(`<span class="hnote ${x}">${pic(k,28)}<span>${t}</span></span>`);
    if(p.power==='thrift'){if(p.ess<NUM.thriftFrom)note('thrift',`Essence ${p.ess}: nothing extra this time`);else note('thrift',`${E.thriftPays(S.g,p,cart)?'You leave with enough coins':`Leave with ${NUM.thriftCoins} or more coins`}: ${E.thriftPts(p)?star('+'+E.thriftPts(p)):''}${gem('+'+NUM.thriftRuby)}`,E.thriftPays(S.g,p,cart)?'on':'');}
    if(p.power==='twins'){const o=E.secondOff(S.g,p);note('twins',E.twinsOk(S.g,p)?`You may buy two of one color.${o?` The second costs ${o} less.`:''}`:`Essence ${p.ess}: no pairs this time`);}
    if(p.half)L.push(`<span class="hnote on">${hic('auction')}<span>Your priciest chip is half price</span></span>`);
    const T=ready(p,['shop','end']);if(T.length)L.push(`<span class="hbtns">${T.map(k=>useBtn(k)).join('')}</span>`);return L.length?`<div class="hstall">${L.join('')}</div>`:'';}
  const rubyRows=p=>hel()?ready(p,['end']).map(k=>helperRow(k,p)).join(''):'';
  /* after a round */
  const NAMES={near:e=>personFor(e.pow).name,help:e=>HELPERS[e.h].t},towText=e=>e.h==='tow'?`${NUM.tow} further next round`:'';
  const pay=e=>`${e.pts?star(e.pts):''}${e.ruby?gem(e.ruby):''}${e.chip&&e.k==='ess'?chip(e.chip,30):''}${e.tail?tails(e.tail):''}`;
  const say=(k,y)=>k==='ess'?y.got.map(e=>`${count(e)}<b class="eat">${e.at<e.n?`${e.n}, down to ${e.at}`:`Space ${e.at}`}</b>${e.pay?`<span class="hsay">${pic(y.p.power,22,'mini')}${star(e.pay)}</span>`:''}`).join(''):y.got.filter(e=>NAMES[e.k]).map(e=>`<span class="hsay">${e.k==='near'?pic(e.pow,26,'mini'):hic(e.h)}<small>${e.k==='help'?NAMES.help(e)+(towText(e)?': '+towText(e):''):esc(NAMES.near(e))}</small></span>`).join('');
  const why=()=>`<p class="ewhy"><span>1 for each color</span>${S.g.cfg.books.t===6?'<span>1 more for each locoweed</span>':''}<span>1 for exactly 7 whites</span><span>1 for each neighbor who fizzled</span></p>`;
  const line=e=>{const n=[e.pts?plural(e.pts,'point'):'',e.ruby?plural(e.ruby,'ruby'):'',e.tail?plural(e.tail,'rat tail'):'',e.k==='ess'&&e.chip?cname(e.chip):''].filter(Boolean).join(', ');
    return e.k==='ess'?[`Essence ${e.at}`,n||'no prize']:e.k==='near'?[esc(NAMES.near(e)),n]:e.k==='help'&&(n||e.late)?[NAMES.help(e),n||towText(e)||'used']:null;};
  return{on,hel,hic,favs,strip,ask,askSpace,info,about,hireSheet,stall,rubyRows,faceOf,pay,say,why,line,useBtn,powerBtn,ready,nextUp,card,pic};}
