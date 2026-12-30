# The step screens after a round. Plays random games inside the page and reads every screen: each total must be the last one
# plus what the screen says was won, from the true score before the round to the total on the results sheet.
#   python3 test/steps.py [games] [seed]
import sys,os,json
from playwright.sync_api import sync_playwright
N=int((sys.argv+['120'])[1]);SEED=int((sys.argv+['','1'])[2]) if len(sys.argv)>2 else 1;errs=[]
JS=r'''([seed,exp,hot])=>{let z=seed;const R=n=>{z=(z*48271)%2147483647;return z%n;},pick=a=>a[R(a.length)],E=__whizz.E,S=__whizz.S(),bad=[],seen={};
 const top=exp?6:4,books={};for(const k of 'gbryp')books[k]=1+R(top);if(exp){if(R(2))books.k=5+R(2);if(R(2))books.t=1+R(hot?6:5);}
 const n=2+R(4),g=E.newGame({seed,rounds:3,books,tubes:!!R(2),big:exp&&!!R(2),overflow:!!R(2),events:true,essence:hot,helpers:!!R(2),twists:{finale:!R(3),rich:!R(3)},players:Array.from({length:n},(_,i)=>({name:'P'+i,bot:i?'medium':null}))});
 if(R(2))g.deck=['raccoon','bets','stampede','rainbow','echo','bigfoot','fireworks','rapids','thermos','skunk','goldrush','potluck','double','double','poker','poker','rope','rope','treasure','lightning','geyser','goat','lights','shortcut','avalanche'].sort(()=>R(2)-.5).concat();
 for(const p of g.players){if(R(2))p.start=R(45);p.pts=R(9);p.tube=R(12);for(const c of['g1','g2','p1','p1','b1','k1','k1','r1','y1',...(exp?['t1']:[])])if(g.supply[c]>0&&R(2)){g.supply[c]--;p.bag.push(c);}p.bag.sort(()=>R(2)-.5);}
 if(hot){for(const p of g.players)p.ess=R(11);}
 const val={flip:()=>!!R(3),near:q=>pick(q.opts),ess:q=>pick(q.opts),event:q=>pick(q.opts),peek:q=>{const i=q.chips.findIndex(c=>c[0]!=='w');return i<0?null:i;},putback:()=>true,aside:q=>q.chips.map(()=>pick(['pot','keep','bag'])),fizzle:()=>pick(['points','shop']),start:()=>pick(['pot','tube']),pick:q=>pick(q.opts),boost:q=>R(q.max+1),trade:q=>R(q.max+1),prize:()=>pick(['start','ruby']),upgrade:q=>{const L=q.opts.map((o,i)=>i).filter(i=>g.supply[q.opts[i][1]]);return L.length?pick(L):null;},next:q=>pick(q.opts),pay:()=>true,back:q=>pick(q.opts),hold:()=>0,spend:q=>{const o=E.shopList(g).filter(x=>x.open&&x.left&&x.price<=q.coins);return o.length?[pick(o).c]:[];}};
 const extra=()=>{for(const p of g.players){if(p.asks.length)continue;for(let k=0;k<3&&E.nearNow(g,p)&&R(2);k++)E.act(g,p.id,{t:'near'});for(const k of g.helpers||[])if(R(2)&&E.helpNow(g,p,k))E.act(g,p.id,{t:'help',k,c:k==='mail'?p.bag[0]:k==='trade'?E.tradeable(g,p)[0]:undefined});}};
 const move=()=>{if(hot&&!R(3))extra();if(!E.waitingOn(g).length)return;const i=pick(E.waitingOn(g)),p=g.players[i],q=p.asks[0];let a;if(q)a={t:'answer',id:q.id,v:val[q.k](q)};
  else if(g.phase==='shop'){const o=E.shopList(g).filter(x=>x.open&&x.left&&x.price<=p.coins);a={t:'buy',cart:o.length&&R(3)?[pick(o).c]:[]};}
  else if(g.phase==='gems'){const m=E.gemMoves(g,p);a={t:'gems',plan:m.length&&R(3)?[pick(m)]:[]};}
  else a={t:p.bag.length&&(p.pot.length<2||E.fizzleChance(g,p)<.3+R(3)/10)?'draw':'stop'};const r=E.act(g,i,a);if(!r.ok&&r.err!=='Sold out')throw Error(JSON.stringify([a,r,q]));};
 const $$=(s,e=document)=>[...e.querySelectorAll(s)],num=e=>+e.textContent.replace(/\D/g,''),pts=e=>{const t=$$('[aria-label]',e).map(x=>x.getAttribute('aria-label')).join(' ')+' '+e.textContent;return [...t.matchAll(/(-?\d+) points?/g)].reduce((a,m)=>a+ +m[1],0);};
 const redraw=()=>{S.sheet={k:'msg',t:'',d:''};document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));},tap=a=>{const b=document.querySelector(`.sheet [data-a=${a}]`);if(b)b.click();return!!b;};
 const look=(r,from,to,when,tubeFrom)=>{const h=JSON.parse(JSON.stringify(g)),say=(...x)=>bad.push([seed,when,'round '+r,...x]);Object.assign(S,{screen:'game',net:false,g:h,res:r-1,dice:r-1,di:0,anim:null,sheet:null,intro:r,cart:[],plan:[]});redraw();
  let run=[...from],k=0;const sheet=()=>document.querySelector('.sheet');
  while(sheet()?.querySelector('.plan')&&k++<20){const T=sheet().getAttribute('aria-label');if(hot&&k===1&&T!=='Essence')say(T,'essence is not the first step');seen[T]=(seen[T]||0)+1;
   if(sheet().querySelector('.dice')){const names=$$('.dcol .dwho b').map(e=>e.textContent),mine=!!sheet().querySelector('.cube.roll');if(mine!==names.includes('You'))say(T,'only my own die tumbles');
     $$('.dcol').forEach((c,i)=>{const w=names[i],j=w==='You'?0:+w.slice(1);run[j]+=pts(c.querySelector('.dgot .sr'));});
     const t=$$('.stot .srun').map(num);if(t.join()!==run.join())say(T,t,'not',run);if($$('.stot .ahead').length!==(Math.max(...run)?run.filter(x=>x===Math.max(...run)).length:0))say(T,'leader not marked');}
   else{const L=$$('.srow li,.crow');if(L.length!==n)say(T,'players missing');L.forEach((e,i)=>{for(const z of e.querySelectorAll('.spay,.prz,.ccell.paid b'))run[i]+=pts(z);const t=num(e.querySelector('.srun'));if(t!==run[i])say(T,'P'+i,'says',t,'should be',run[i],e.innerText.replace(/\s+/g,' '));});}
   {const c=$$('.rv .pt').map(num);if(c.length&&c.join()!==run.slice(1).join())say(T,'the cards behind give away',c,'but so far it is',run.slice(1));}
   const before=h.gid;if(!tap('dice')){say(T,'no way on',sheet().innerText);break;}}
  if(sheet()?.querySelector('.plan,.rank'))say('the steps did not lead on',sheet().getAttribute('aria-label'));
  Object.assign(S,{res:r-1,dice:r,di:0,again:false});redraw();if(!sheet()?.querySelector('.rank'))say('no results page');
  const rank={};$$('.rank li').forEach(e=>{const w=e.querySelector('.who b').textContent;rank[w]=num(e.querySelector('.pt'));});
  g.players.forEach((p,i)=>{if(rank[p.name]!==to[i])say('results',p.name,rank[p.name],'not',to[i]);if(run[i]!==to[i])say('last step',p.name,run[i],'but results',to[i]);});if(!/results/.test(sheet()?.getAttribute('aria-label')))say('no results');};
 let from=null,done=0,r=1,k=0;
 while(k++<4000){if(g.phase==='draw'||g.phase==='event'){if(g.round>r||from===null){if(from)look(r,from,g.hist[r-1],'late');r=g.round;}from=g.players.map(p=>p.pts);}
  const was=g.phase,ptsWas=g.players.map(p=>p.pts),gotWas=g.players.map(p=>p.got||0);move();
  if((was==='draw'||was==='event')&&!['draw','event'].includes(g.phase)&&g.round===r){const pay=[4,5].includes(E.book(g,'b'));from=ptsWas.map((x,i)=>x+(pay?(g.players[i].got||0)-gotWas[i]:0));}
  if(['shop','gems'].includes(g.phase)&&g.round===r&&!g.players[0].asks.length&&(done!==r||!R(3))){done=r;look(r,from,g.players.map(p=>p.pts),'live '+g.phase);}
  if(g.phase==='over'){look(r,from,g.players.map(p=>p.pts),'over');break;}}
 if(g.phase!=='over')bad.push([seed,'never ended']);S.screen='home';S.g=null;return{bad:bad.slice(0,4),seen};}'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':390,'height':700});pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file://'+os.path.abspath(os.environ.get('PAGE') or os.path.join(os.path.dirname(__file__),'../dist/index.html')));pg.evaluate("localStorage.setItem('whizzes.set',JSON.stringify({motion:'off',sound:false,buzz:false}))");pg.reload()
    bad=[];seen={}
    for i in range(N):
        r=pg.evaluate(JS,[SEED*1000+i,i%2==1,i%4>1]);bad+=r['bad']
        for k,v in r['seen'].items():seen[k]=seen.get(k,0)+v
    b.close()
print(N,'games, screens read:',json.dumps(seen));print('wrong',len(bad));[print('  ',x) for x in bad[:12]];print('errors',errs[:4]);sys.exit(bool(bad or errs))
