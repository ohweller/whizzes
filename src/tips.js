// The Tips page, the Practice puzzles, and the coach's words on the game screens. ui.js hands in the shared bits.
import {BUYS,BUY_GAMES,HABITS} from './tipsdata.js';
import {EASY,EASY_WIN,EASY_GAMES} from './easyplan.js';
import {PUZZLES} from './puzzles.js';
import {spaceNo,TRACK,BOOKS,COLOURS,SET_NAMES} from './data.js';
import * as E from './engine.js';
import {hint,warn,plan,goal,PARTS,buyRow,basketName,chipName} from './coach.js';
const num=n=>n.toLocaleString('en-US'),whole=n=>Math.round(Math.abs(n)),wins=n=>`${n} ${n===1?'win':'wins'}`;
const range=(id,s)=>HABITS[id][s];
// The short rules. Each number comes straight from HABITS (whole games) or BUYS, for the Set on show.
export function simpleRules(s){
  const H=id=>range(id,s),row=buyRow(s,1,10),R=(t,d,h)=>({t,d,v:h[0],close:Math.abs(h[0])<=h[1],games:h[2]});
  const black=row[0].b.join()==='k1';
  return[
    ...(black?[{t:'10 coins in round 1? Buy a black chip.',d:`It beat the next best buy by about ${wins(whole(row[0].win-row[1].win))} in 100 games. The number here is compared with buying nothing that round.`,v:row[0].win,games:BUY_GAMES}]:[]),
    R('Do not take the points every time you fizzle.','Always taking the points cost this many wins. Shopping in rounds 1 to 6, then taking the points, did as well as anything we tried.',H('points')),
    R('Take some risk.',`Always stopping once the chance to fizzle passed 12% cost this many wins, next to weighing up each draw. Stopping past 36% cost only ${whole(H('third')[0])}.`,H('timid')),
    R('About even? Draw once more.','Drawing when it looked even, or a tiny bit bad, won this many more games than stopping there.',H('brave')),
    R('Spend rubies on your start space.','Moving the start up every time won this many more games than the usual mix.',H('start')),
    R('Do not keep refilling the flask.','Filling the flask first, every time, cost this many wins against the usual mix.',H('refill')),
    R('Save your flask for later.','Using it from round 6, on a white 2 or 3, won this many more games than using it in any round.',H('lateflask'))
  ];
}
const shuffled=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
// Shopping puzzles: coin counts where one buy was clearly the best in the tests, next to two that were clearly worse.
export function buyPuzzles(){
  const L=[];for(const s in BUYS)for(const r in BUYS[s])for(const c in BUYS[s][r]){const row=buyRow(s,r,c);if(+r>6||row[1]?.tie)continue;const bad=row.filter(x=>row[0].win-x.win>=4);if(bad.length>=2)L.push({buy:true,set:+s,round:+r,coins:+c,best:row[0],bad});}
  return L;
}
export function tipsUI(U){ // U: S,ic,btn,chip,st,esc,sheet,cfg,held,mi,save
  const{S,ic,btn,chip,st,sheet}=U;
  const T=()=>S.tp??={tab:'tips',set:[1,2,3,4,5,6].find(n=>['g','b','r','y','p'].every(k=>U.cfg().books[k]===n))||1,round:1};
  const seg=(a,o,v,l)=>`<div class="seg" role="group" aria-label="${l}">${o.map(([k,t])=>`<button data-a="${a}:${k}" class="${String(v)===String(k)?'on':''}" aria-pressed="${String(v)===String(k)}">${t}</button>`).join('')}</div>`;
  const basket=(b,z=34)=>`<span class="tb" role="img" aria-label="${basketName(b)}">${b.map(c=>chip(c,z)).join('')}</span>`;
  const plus=n=>`${n>0?'+':n<0?'−':''}${whole(n)}`;
  function buyTable(s,r){
    return`<table class="tt"><thead><tr><th scope="col">Coins</th><th scope="col">Best buy</th><th scope="col">Extra wins</th></tr></thead><tbody>${Object.keys(BUYS[s][r]).map(c=>{const row=buyRow(s,r,c),ties=row.slice(1).filter(x=>x.tie),more=ties.length-2;
      return`<tr><th scope="row">${st('coin',c)}</th><td>${ties.length?'<small>Too close to call</small>':''}<span class="tbs">${[row[0],...ties.slice(0,2)].map(x=>basket(x.b)).join('<em>or</em>')}</span>${more>0?`<small>and ${more} more</small>`:''}</td><td><b>${plus(row[0].win)}</b></td></tr>`;}).join('')}</tbody></table>`;}
  function tips(t){
    const P=EASY,b=P.buy[t.set],pc=x=>Math.round(100*x)+'%',card=(n,when,rules,buy)=>`<div class="tpart"><i>${n+1}</i><div><small>${when}</small><b>${PARTS[n].t}</b><p>${PARTS[n].s}</p><ul>${rules.map(x=>`<li>${x}</li>`).join('')}</ul>${buy?`<p class="tl">Buy the first one you can afford, then the next one that fits:</p><span class="tbs">${buy.map(c=>chip(c,36)).join('<em>›</em>')}</span>`:''}</div></div>`;
    const stop=j=>`Get to space ${spaceNo(P.goal[j])} first. Until then, only stop if the chance to fizzle is over ${pc(P.before[j])}.`,after=j=>`Past space ${spaceNo(P.goal[j])}, stop when it is over ${pc(P.after[j])}.`;
    return`<h3>Chip rules</h3>${seg('tpset',[1,2,3,4,5,6].map(n=>[n,n]),t.set,'Chip set')}<p class="note">Set ${t.set}: ${SET_NAMES[t.set]}${t.set>4?', with the expansion':''}.</p>
    <h3>The whole plan</h3>
    ${card(0,'Rounds 1 to 3',[stop(0),after(0),'If you fizzle, go shopping.'],b[0])}
    ${card(1,'Rounds 4 to 6',[stop(1),after(1),'If you fizzle, still go shopping.'],b[1])}
    ${card(2,'Rounds 7 and 8',[stop(2),after(2),'On a ruby space, stop unless the risk is tiny.','If you fizzle, take the points.'],b[2])}
    ${card(3,'Last round',['Use your flask on the first white that brings any risk.','Ahead of everyone? Stop.',`Behind? Keep drawing, up to about ${pc(P.behind)}.`],null)}
    <div class="tpart x"><div><b>All game</b><ul><li>Spend rubies on your start space. Fill the flask only after round 7.</li><li>Before the last round, save your flask for a white 2 or 3 in round 7 or 8.</li><li>Two black chips are enough.</li></ul></div></div>
    <p class="note">A computer that knew only this page won ${EASY_WIN[t.set]} of 100 games against 3 Medium players. An even share is 25. The coach plays better still, because it works out every draw.</p>
    <h3>With the expansion</h3><div class="tpart x"><div><b>Essence</b><ul><li>Buy colors you do not have yet. Each different color in your pot is 1 essence.</li><li>Pick any neighbor you like. In our tests they all win about the same.</li><li>In the last round every essence is a point, so colors matter most then.</li></ul></div></div><div class="tpart x"><div><b>Favors</b><ul><li>One you never use is 2 points, so only use it when it earns more.</li><li>Auctioneer: save it for a chip that costs 14 or more.</li><li>Junk Hauler: use it around round 4, so you get all 4 rounds.</li><li>Fire Chief: use it when you are about to stop.</li></ul></div></div>
    ${t.set>4?'':`<details class="tdet" data-k="td1"><summary>What to buy with each number of coins</summary>${seg('tpround',[1,2,3,4,5,6,7,8].map(n=>[n,n]),t.round,'Round')}${buyTable(t.set,t.round)}<p class="note">Extra wins in 100 games, next to buying nothing that round. Coin counts that hardly ever came up are left out.</p></details>
    <details class="tdet" data-k="td2"><summary>What each habit is worth</summary><p class="note">The number is wins gained or lost in 100 games.</p><div class="trs">${simpleRules(t.set).map(r=>`<div class="tr1"><b class="n ${r.v<0?'neg':''}">${r.close?'0':plus(r.v)}</b><span><b>${r.t}</b><span>${r.close?'Too close to call. ':''}${r.d}</span></span></div>`).join('')}</div></details>`}
    <details class="tdet" data-k="td3"><summary>How we tested</summary><div class="how1"><p>A computer played these games, not people.</p><p>Every game had 4 players: 1 strong computer player and 3 computer rivals of mixed skill. With 4 players, winning 25 in 100 is an even share.</p><p>Games had 9 rounds, with no event cards and no prize tubes.</p><p><b>Buys:</b> ${num(BUY_GAMES)} games for each coin count. Each buy was played to the end from the same spot.</p><p><b>Simple rules:</b> 40,000 to 60,000 whole games for each one, changing one habit at a time.</p><p>Friends may play in other ways, so treat these as good hints, not promises.</p></div></details>`;}
  /* practice */
  function next(){
    const P=S.pz??={n:0,right:0};if(!P.draw?.length)P.draw=shuffled(PUZZLES);if(!P.buy?.length)P.buy=shuffled(buyPuzzles());
    P.n++;P.pick=null;P.q=P.n%2?P.draw.pop():P.buy.pop();if(P.q.buy)P.opts=shuffled([P.q.best,...shuffled(P.q.bad).slice(0,2)]);
  }
  const counts=a=>{const o={};for(const c of a)o[c]=(o[c]||0)+1;return Object.entries(o).sort((a,b)=>'wogbrypk'.indexOf(a[0][0])-'wogbrypk'.indexOf(b[0][0])||a[0][1]-b[0][1]);};
  const heatOf=q=>q.pot.filter(c=>c[0]==='w').reduce((a,c)=>a+ +c[1],0);
  const verdict=(ok,t,lines)=>`<div class="pv ${ok?'ok':'no'}" role="status"><b>${ok?'Yes!':'Not this time.'} ${t}</b>${lines.map(l=>`<p>${l}</p>`).join('')}</div>`;
  const ruleLines=(cs,s)=>{const k=[...new Set(cs.map(c=>c[0]))].filter(k=>!['w','o'].includes(k));return k.length?`<div class="prs">${k.map(k=>`<p>${chip(k,24)}<span>${BOOKS[k][k==='k'?1:s].short}</span></p>`).join('')}</div>`:'';};
  function drawPuzzle(q,P){
    const h=heatOf(q),bad=q.bag.filter(c=>c[0]==='w'&&h+ +c[1]>q.limit).length,sp=TRACK[Math.min(53,q.pos+1)],b=(v,t)=>`<button class="btn ${v==='draw'?'go':'stop'} ${P.pick&&q.best===v?'best':''}" data-a="pzpick:${v}" ${P.pick?'disabled':''}><b>${t}</b>${v==='stop'?`<span class="pay">${st('coin',sp.coins)}${st('star',sp.pts)}${sp.ruby?st('ruby',1):''}</span>`:''}</button>`;
    return`<p class="kick">Round ${q.round} of 9, Set ${q.set}</p><h2 class="disp">Stop or draw?</h2>
      <h3>Your pot: <span class="${h>=q.limit-1?'hotx':''}">${h} of ${q.limit} whites</span></h3><div class="wrap">${q.pot.map(c=>chip(c,34)).join('')}</div>
      <h3>Left in your bag: ${q.bag.length}</h3><div class="wrap">${counts(q.bag).map(([c,n])=>`<span class="cx">${chip(c,34)}<b>×${n}</b></span>`).join('')}</div>${P.pick?'':ruleLines([...q.pot,...q.bag],q.set)}
      <div class="pcta">${b('stop','Stop')}${b('draw','Draw')}</div>${P.pick?verdict(P.pick===q.best,q.best==='draw'?'Draw is better.':'Stop is better.',[`${bad} of ${q.bag.length} chips left ${bad===1?'fizzles':'fizzle'} you. That is ${Math.round(100*bad/q.bag.length)}%.`,`We played this spot ${num(q.times)} times each way. ${q.best==='draw'?'Drawing':'Stopping'} ended about ${q.pts} points better.`]):''}`;}
  function buyPuzzle(q,P){
    return`<p class="kick">Round ${q.round} of 9, Set ${q.set}</p><h2 class="disp">What to buy?</h2><p class="lead">You have ${st('coin',q.coins)} to spend. Which buy won the most games?</p>${P.pick?verdict(P.opts[+P.pick]===q.best,`Best: ${basketName(q.best.b)}.`,[`The numbers are extra wins in 100 games, next to buying nothing. From ${num(BUY_GAMES)} computer games with 4 players.`]):''}
      ${P.opts.map((o,i)=>`<button class="pbuy ${P.pick&&o===q.best?'best':''} ${P.pick===String(i)&&o!==q.best?'miss':''}" data-a="pzpick:${i}" ${P.pick?'disabled':''}>${basket(o.b,44)}<b>${basketName(o.b)}</b>${P.pick?`<em>${plus(o.win)}</em>`:''}</button>`).join('')}
      ${P.pick?'':ruleLines(P.opts.flatMap(o=>o.b),q.set)}`;}
  function practice(){
    if(!S.pz)next();const P=S.pz,done=P.n-(P.pick?0:1);
    return`<div class="pz card" data-k="pz${P.n}">${P.q.buy?buyPuzzle(P.q,P):drawPuzzle(P.q,P)}</div><p class="note mid">${done?`${P.right} of ${done} right so far`:'No timer. Have a go.'}</p>
      <div class="dock">${btn('pznext',P.pick?'Next puzzle':'Skip',P.pick?'go':'')}</div>`;}
  /* the coach on the game screens. It is part of the game's own settings, so in a room only the host can turn it on, for everyone. */
  // In Lights Out the coach would give away what the card hides, so it goes quiet while you draw.
  const on=()=>S.g?.cfg.coach===true&&!(S.g.event==='lights'&&S.g.phase==='draw'),line=h=>`<button class="coach" data-a="coach" aria-label="Coach: ${h.b}. ${h.t}. Tap for more"><small>${planName()}</small><b>${h.b}</b><span>${h.t}</span><em>Why?</em></button>`,planName=()=>`Plan: ${plan(U.stock(S.g),U.mi()).t}`;
  const parts=n=>`<ol class="cparts">${PARTS.map((x,j)=>`<li class="${j===n?'on':j<n?'done':''}"><i>${j+1}</i><span>${x.t}</span></li>`).join('')}</ol>`;
  const now=()=>on()?hint(U.stock(S.g),U.mi()):null;
  const GO={draw:['Stop here','stopyes','Draw anyway','drawyes'],stop:['Draw','drawyes','Stop anyway','stopyes'],buy:['Look again','close','Buy it anyway','buyyes'],empty:['Keep shopping','close','Leave','buyyes'],answer:['Go back','close','Do it anyway','coachgo']};
  const api={
    view:()=>{const t=T();return`<div class="page tips"><header class="top"><button class="close" data-a="tipsx" aria-label="Close">${ic('x')}</button><h1 class="disp">${t.tab==='tips'?'Tips':'Practice'}</h1></header>${seg('tptab',[['tips','Tips'],['practice','Practice']],t.tab,'Page')}${t.tab==='tips'?tips(t):practice()}</div>`;},
    strip:()=>{const h=now();return h?line(h):on()&&S.g.phase==='draw'?'<div class="coach off"></div>':'';},
    ask:html=>{const h=now();return h&&S.g.players[U.mi()].asks.length?html.replace('<div class="sb">',()=>'<div class="sb">'+line(h)):html;},
    setup:room=>{const k=room?'coachAll':'coach',v=!!U.cfg()[k];return`<button class="tog" data-a="tog:${k}" role="switch" aria-checked="${v}"><span><b>Coach${room?' for everyone':''}</b><small>${room?'Every player gets a plan, hints and warnings':'A plan for each round, hints, and a warning before bad moves'}</small></span><i class="${v?'on':''}"></i></button>`;},
    menu:()=>S.net?(on()?'<p class="note">The host turned the coach on for everyone.</p>':''):`<button class="tog" data-a="coachtog" role="switch" aria-checked="${on()}"><span><b>Coach</b><small>Quiet hints, and a warning before bad moves</small></span><i class="${on()?'on':''}"></i></button>`,
    sheet(s){
      if(s.w){const[a,b,c,d]=GO[s.w];return sheet(s.t,`<p class="lead">${s.d}</p>`,{key:'warn',foot:btn(b,a,'go')+btn(d,c)});}
      const h=now(),G=U.stock(S.g),i=U.mi(),P=plan(G,i),o=goal(G,i);
      return sheet('Coach',`${h?`<div class="cnow"><small>Right now</small><b>${h.b}</b><p>${h.t}.</p>${h.x?`<p class="note">${h.x}</p>`:''}</div>`:''}
        ${o&&(o.now||o.next)?`<h3>What you are drawing for</h3><ul class="cgoal">${o.now?`<li><span>Stop here</span>${st('coin',o.coins)}${basket(o.now)}</li>`:''}${o.next?`<li><span>${o.more} ${o.more===1?'space':'spaces'} more</span>${st('coin',o.then)}${basket(o.next)}</li>`:''}</ul>`:''}
        <h3>The plan</h3>${parts(P.n)}<p>${P.d}</p>${P.more.map(x=>`<p>${x}</p>`).join('')}
        <p class="note">The coach plays like our best computer player. It counts the chips in your bag, but never knows which one comes next.${S.net?' The host turned it on for everyone.':''}</p>`,{key:'coach',c:'tall',foot:btn('close','OK','go')+(S.net?'':btn('coachtog','Turn coach off'))});},
    // At the start of every round: where we are in the game, and the one idea for now.
    intro(){if(!on())return'';const P=plan(U.stock(S.g),U.mi());return`<div class="cplan"><small>Coach's plan</small>${parts(P.n)}<b>${P.t}</b><p>${P.d}</p>${P.more.length?`<p>${P.more[0]}</p>`:''}</div>`;},
    // With the coach on, its warnings stand in for the plain "are you sure" checks.
    wrap(A){
      const was={draw:A.draw,stop:A.stop,buy:A.buy,ans:A.ans};
      const check=(w,a,yes)=>{const x=warn(S.g,U.mi(),a);if(x){S.sheet={k:'coach',w,...x};return;}yes();},drawing=()=>on()&&!U.held()&&S.g.phase==='draw'&&S.g.players[U.mi()].st==='draw';
      A.draw=()=>drawing()?check('draw',{t:'draw'},()=>A.drawyes()):was.draw();
      A.stop=()=>drawing()?check('stop',{t:'stop'},()=>A.stopyes()):was.stop();
      A.buy=()=>{const x=on()?warn(U.stock(S.g),U.mi(),{t:'buy',cart:S.cart}):null;if(x)S.sheet={k:'coach',w:S.cart.length?'buy':'empty',...x};else was.buy();};
      A.ans=v=>{let x=null;if(on())try{x=warn(S.g,U.mi(),{t:'answer',v:JSON.parse(decodeURIComponent(v))});}catch{}if(x){S.coachAns=v;S.sheet={k:'coach',w:'answer',...x};}else was.ans(v);};
      A.coachgo=()=>{S.sheet=null;was.ans(S.coachAns);};
      A.coach=()=>{S.sheet={k:'coach'};};
      A.coachtog=()=>{if(S.net||!S.g)return;S.g.cfg.coach=S.g.cfg.coach!==true;if(S.sheet?.k==='coach')S.sheet=null;U.save();};
      Object.assign(A,{tips(){S.screen='tips';S.sheet=null;S.tp=null;T();},tipsx(){S.screen='home';},tptab(k){T().tab=k;scrollTo(0,0);},tpset(n){T().set=+n;},tpround(n){T().round=+n;},
        pznext(){next();scrollTo(0,0);},pzpick(v){const P=S.pz;if(!P||P.pick)return;P.pick=v;if(P.q.buy?P.opts[+v]===P.q.best:v===P.q.best)P.right++;}});
    }
  };
  return api;
}
