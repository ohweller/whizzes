// What the Essence expansion looks like: the flask, the neighbors and the helpers. It borrows the shared pieces of ui.js.
import * as E from './engine.js';
import {PRIZES,TOP_SPACE,NUM,POWERS,POWER_KEYS,HELPERS,costOf} from './essence.js';
import {PEOPLE} from './people.js';import {portrait} from './faces.js';
export const personFor=k=>PEOPLE[POWER_KEYS.indexOf(k)%PEOPLE.length];
export const FLASK='<svg class="ic eflask" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.500 3h5v6.500l5 8.500c1 1.700 0 3-1.700 3H6.200c-1.700 0-2.700-1.300-1.700-3l5-8.500z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M7.200 15.500h9.600l1.700 3c.4.700 0 1.300-.7 1.300H6.200c-.7 0-1.100-.6-.7-1.300z" fill="#35B5A6"/><path d="M8.500 3h7" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg>';
export function essenceUI(U){const{S,esc,btn,ic,chip,star,gem,plural,cname,sheet}=U,on=()=>!!S.g?.cfg.essence;
  const pic=(k,z,c)=>portrait(personFor(k),z,c),A1=v=>encodeURIComponent(JSON.stringify(v));
  // Flat little pictures for the helpers.
  const HI={lift:'M12 20V5M6 11l6-6 6 6',fire:'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-4 1-8z',mail:'M3 6h18v12H3zM3 7l9 7 9-7',library:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',tow:'M2 16V9h9v7M11 11h5l5 3v2h-2M5 18a1.500 1.500 0 1 0 0-.1M16 18a1.500 1.500 0 1 0 0-.1M4 9l7-6',band:'M4 4h16v16H4zM9 9h.01M15 15h.01M12 12h.01',photo:'M3 7h4l2-3h6l2 3h4v12H3zM12 9.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7',trade:'M4 8h15l-4-4M20 16H5l4 4',guide:'M4 20l5-8 4 4 7-12M15 4h5v5'};
  const hic=k=>`<svg class="ic hic" viewBox="0 0 24 24" aria-hidden="true"><path d="${HI[k]}" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const RAT='<svg class="tail" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20c7 1 5-7 10-7s2 6 6 4-1-11-5-13"/></svg>',tails=n=>`<span class="st" role="img" aria-label="${n===1?'a rat tail':n+' rat tails'}">${RAT}+${n}</span>`;
  /* the flask: spaces 0 to 10 */
  // A little flask, filled as far as there is essence left.
  const meter=n=>`<span class="emeter" role="img" aria-label="${n} essence left"><svg viewBox="0 0 30 40" aria-hidden="true"><path d="M10 3h10v9l7 14c2 5 0 11-6 11H9c-6 0-8-6-6-11l7-14z" class="eg"/><clipPath id="ef${n}"><rect y="${(37-n*2.7).toFixed(1)}" width="30" height="40"/></clipPath><path d="M10 3h10v9l7 14c2 5 0 11-6 11H9c-6 0-8-6-6-11l7-14z" class="el" clip-path="url(#ef${n})"/><path d="M8 3h14" class="ec"/></svg><b>${n}</b></span>`;
  const prize=z=>!z?'<span class="nil">0</span>':z.tail?tails(z.tail):star(z.pts);
  const spaces=at=>`<ol class="espaces">${PRIZES.map((z,i)=>i?`<li class="${i===at?'at':i<at?'on':''}"><small>${i}</small>${prize(z)}</li>`:'').join('')}</ol>`;
  // Everything that moved the essence, piece by piece.
  const count=e=>`<span class="ecount">${e.colors.map(k=>chip(k,24)).join('')}${e.seven?'<i class="e7">Exactly 7 whites</i>':''}${e.fizz?`<i class="ef">Next to a fizzle${e.fizz>1?' x2':''}</i>`:''}${e.more?`<i>${HELPERS.guide.t} +${e.more}</i>`:''}${e.colors.length+e.seven+e.fizz+e.more?'':'<i>No colors</i>'}</span>`;
  const how=e=>`<ul class="ehow"><li><span>Colors, not white</span><span>${e.colors.map(k=>chip(k,24)).join('')}</span><b>+${e.colors.length}</b></li><li><span>Whites at exactly 7</span><b>+${e.seven}</b></li><li><span>Neighbors who fizzled</span><b>+${e.fizz}</b></li>${e.more?`<li><span>${HELPERS.guide.t}</span><b>+${e.more}</b></li>`:''}</ul>`;
  /* the neighbors */
  const card=(k,z=64)=>{const q=personFor(k);return`<div class="ncard">${pic(k,z)}<div><b>${esc(q.name)}</b><small>${esc(q.line)}</small><p>${POWERS[k].d}</p></div></div>`;};
  const faceOf=(p,z=20)=>p.power?pic(p.power,z,'mini'):'';
  const ask=(q,A,L)=>sheet('Pick your neighbor',`<p class="lead">One neighbor helps you all game. Others may pick the same one.</p><div class="npick">${q.opts.map(k=>`<button data-a="ans:${A1(k)}">${card(k,60)}</button>`).join('')}</div>`,{...L,c:'tall'});
  // After the count: stay, or go down to a space that pays something else.
  const pays=(p,at)=>{const v=E.payout(p,at);return v?` and ${star(v)} from ${esc(personFor(p.power).name)}`:'';},gets=(p,at)=>{const z=PRIZES[at],v=E.payout(p,at);return z?prize(z)+pays(p,at):v?`${star(v)} from ${esc(personFor(p.power).name)}`:'no prize';};
  const askSpace=(q,p,L)=>{const[at,low]=q.opts,fuel=costOf(p.power);return sheet('Essence',`<div class="etop">${meter(at)}<p class="lead"><b>You reach space ${at}</b><span>${gets(p,at)}</span></p></div>${p.count?how(p.count):''}${spaces(at)}${fuel?`<p class="note">The spaces you stay on are essence to spend next round.</p>`:''}`,{...L,c:'mid',foot:btn('ans:'+A1(at),`Stay on ${at}`,'go')+btn('ans:'+A1(low),`<span>Go down to ${low}</span><small class="blow">${prize(PRIZES[low])}</small>`)});};
  /* while drawing */
  const useBtn=(k,i)=>`<button class="hbtn" data-a="hire:${k}${i===undefined?'':':'+i}" aria-label="${HELPERS[k].t}, free, once a game">${hic(k)}<b>${HELPERS[k].b}</b><i>Free</i></button>`;
  const powerBtn=(p,i)=>E.nearNow(S.g,p)?`<button class="hbtn own" data-a="hspower${i===undefined?'':':'+i}" aria-label="${POWERS[p.power].n}, ${costOf(p.power)} essence"><b>${POWERS[p.power].n}</b><i>${costOf(p.power)} ${FLASK}</i></button>`:'';
  const ready=(p,w)=>S.g.helpers.filter(k=>w.includes(HELPERS[k].when)&&E.helpNow(S.g,p,k));
  const nextUp=p=>p.seen?`<span class="nextup" role="img" aria-label="Next ${p.seen>1?'chips':'chip'}: ${p.bag.slice(-p.seen).reverse().map(cname).join(', ')}"><b>Next</b>${p.bag.slice(-p.seen).reverse().map(c=>chip(c,30,E.wouldFizzle(S.g,p,c)?'danger':'')).join('')}</span>`:'';
  function strip(m,busy){if(!on()||!m.power)return'';const e=E.essenceOf(S.g,m),B=busy?[]:[powerBtn(m),...ready(m,['first','draw']).map(k=>useBtn(k))].filter(Boolean),w=B.length+(m.seen>1?2:m.seen?1:0);
    return`<div class="hs ${w>3?'full':w>2?'full3':''}"><button class="hme" data-a="essence" aria-label="Your neighbor ${esc(personFor(m.power).name)}, the essence and the helpers">${pic(m.power,38)}</button>${costOf(m.power)?`<button class="hme mt" data-a="essence" aria-label="${m.ess} essence left to spend">${meter(m.ess)}</button>`:''}<button class="htrail" data-a="essence" aria-label="Essence so far this round: ${e.n}"><span class="edots">${e.colors.map(k=>chip(k,17)).join('')||'<i></i>'}</span><small>${m.dare?'Next chip scores':`<b>${e.colors.length}</b> ${e.colors.length===1?'color':'colors'}<span> so far</span>`}</small></button>${nextUp(m)}${B.length?`<span class="hbtns">${B.join('')}</span>`:''}</div>`;}
  const whenText={first:'Before your first draw',draw:'While you draw',shop:'At the stall',end:'After the scores'};
  const helperRow=(k,p,t=1)=>{const used=p?.used.includes(k),now=p&&t&&E.helpNow(S.g,p,k),x=`${hic(k)}<span class="tx"><b>${HELPERS[k].t}</b><span>${HELPERS[k].d}</span><small>${used?'You used this one':now?'Tap to use, free':whenText[HELPERS[k].when]}</small></span>`;return now?`<button class="row hrow" data-a="hire:${k}">${x}</button>`:`<div class="row hrow ${used?'used':''}">${x}</div>`;};
  // Everything about the expansion on one sheet. p is nobody when the whole table looks.
  const info=p=>{const live=p&&S.g.phase==='draw';return sheet('Essence',`${p?card(p.power)+(costOf(p.power)&&live?`<div class="etop">${meter(p.ess)}<p class="lead"><b>${p.ess} essence to spend</b><span>Kept from last round</span></p></div>`:''):S.g.players.map(q=>`<h3>${esc(q.name)}</h3>${card(q.power,48)}`).join('')}${live?`<h3>This round so far: ${E.essenceOf(S.g,p).n}</h3>${how(E.essenceOf(S.g,p))}`:''}<h3>What each space gives</h3>${spaces(p&&live?E.essenceOf(S.g,p).n:0)}<p class="note">${E.isFinal(S.g)?'In the last round every space is 1 point instead.':'A rat tail starts you 1 space further next round.'}</p><h3>Helpers this game</h3><p class="note">${p?`You have ${plural(3-p.used.length,'token')} left. `:''}One token for each helper, so each works once for you.</p>${S.g.helpers.map(k=>helperRow(k,p,!!p)).join('')}`,{key:'essence',c:'tall'});};
  const about=p=>on()&&p.power?`${card(p.power,52)}${costOf(p.power)?`<div class="abtrail">${meter(p.ess)}<small>${p.ess} essence</small></div>`:''}`:'';
  // Using a helper. The mail carrier and the trading post also need a chip.
  function hireSheet(s,p){const k=s.h,h=HELPERS[k],g=S.g;if(!E.helpNow(g,p,k))return'';const own=k==='mail'?[...new Set(p.bag)]:k==='trade'?E.tradeable(g,p):null,order=c=>'wogbrypkt'.indexOf(c[0])*10+ +c[1];
    const picks=own?`<div class="picks">${own.sort((a,b)=>order(a)-order(b)).map(c=>`<button class="pk" data-a="hiredo:${k}:${c}">${chip(c,52)}<b>${k==='trade'?`+${plural(E.price(g,c),'coin')}`:cname(c)}</b></button>`).join('')}</div>`:'';
    return sheet(h.t,`<div class="hbig">${hic(k)}</div><p class="lead">${h.d}</p>${picks}<p class="note">Free, but only once a game.</p>`,{key:'hire'+k,foot:own?btn('close','Not now','dark'):btn('hiredo:'+k,'Use it','go')+btn('close','Not now')});}
  /* the stall and the ruby page */
  function stall(p,cart){if(!on())return'';const L=[],note=(k,t,x='')=>L.push(`<span class="hnote ${x}">${pic(k,28)}<span>${t}</span></span>`);
    if(p.power==='thrift'){if(p.ess<NUM.thriftFrom)note('thrift',`Essence ${p.ess}: nothing extra this time`);else note('thrift',`${E.thriftPays(S.g,p,cart)?'You leave with enough coins':`Leave with ${NUM.thriftCoins} or more coins`}: ${E.thriftPts(p)?star('+'+E.thriftPts(p)):''}${gem('+'+NUM.thriftRuby)}`,E.thriftPays(S.g,p,cart)?'on':'');}
    if(p.power==='twins'){const o=E.secondOff(S.g,p);note('twins',E.twinsOk(S.g,p)?`You may buy two of one color.${o?` The second costs ${o} less.`:''}`:`Essence ${p.ess}: no pairs this time`);}
    const T=ready(p,['shop','end']);if(T.length)L.push(`<span class="hbtns">${T.map(k=>useBtn(k)).join('')}</span>`);return L.length?`<div class="hstall">${L.join('')}</div>`:'';}
  const rubyRows=p=>on()?ready(p,['end']).map(k=>helperRow(k,p)).join(''):'';
  /* after a round */
  const NAMES={near:e=>personFor(e.pow).name,help:e=>HELPERS[e.h].t},towText=e=>e.h==='tow'?`${NUM.tow} further next round`:'';
  const pay=e=>`${e.pts?star(e.pts):''}${e.ruby?gem(e.ruby):''}${e.tail?tails(e.tail):''}`;
  const say=(k,y)=>k==='ess'?y.got.map(e=>`${count(e)}<b class="eat">${e.at<e.n?`${e.n}, down to ${e.at}`:`Space ${e.at}`}</b>${e.pay?`<span class="hsay">${pic(y.p.power,22,'mini')}${star(e.pay)}</span>`:''}`).join(''):y.got.filter(e=>NAMES[e.k]).map(e=>`<span class="hsay">${e.k==='near'?pic(e.pow,26,'mini'):hic(e.h)}<small>${e.k==='help'?NAMES.help(e)+(towText(e)?': '+towText(e):''):esc(NAMES.near(e))}</small></span>`).join('');
  const why=()=>`<p class="ewhy"><span>1 for each color</span><span>1 for exactly 7 whites</span><span>1 for each neighbor who fizzled</span></p>`;
  const line=e=>{const n=[e.pts?plural(e.pts,'point'):'',e.ruby?plural(e.ruby,'ruby'):'',e.tail?'a rat tail':''].filter(Boolean).join(', ');
    return e.k==='ess'?[`Essence ${e.at}`,n||'no prize']:e.k==='near'?[esc(NAMES.near(e)),n]:e.k==='help'&&(n||e.late)?[NAMES.help(e),n||towText(e)||'used']:null;};
  return{on,strip,ask,askSpace,info,about,hireSheet,stall,rubyRows,faceOf,pay,say,why,line,useBtn,powerBtn,ready,nextUp,card,pic};}
