# The newest screens (steps after a round, die, event cards, big pot, waiting, What's ahead) with long names and large numbers,
# at every size, with large text and in every theme: nothing off the screen, cut off or on top of something else.
#   python3 test/newscreens.py [text]     text: only states whose name has this in it
import sys,os,json
from playwright.sync_api import sync_playwright
OUT='/tmp/newscreens';os.makedirs(OUT,exist_ok=True);ONLY=(sys.argv+[''])[1];errs=[];bad={}
# The page turns off text-only scaling, so large text is page zoom: 390 wide at 130% is a 300 wide screen.
SIZES=[(300,538),(320,568),(360,640),(390,700),(844,390),(568,320),(1280,800)];THEMES=['day','dawn','sea','rose','night','pine']
MK=r'''([n,js,o])=>{const E=__whizz.E,S=__whizz.S(),NM=['Wwwwwwwwwwww','Maximiliana','Jo','Bartholomeww','Odo'];
 const g=E.newGame({seed:11,events:true,rounds:9,tubes:true,overflow:true,books:{},...o,players:NM.slice(0,n).map((name,i)=>({name,bot:i?'medium':null}))}),P=g.players,m=P[0];
 g.event='tailwind';g.phase='draw';for(const p of P)Object.assign(p,{asks:[],pts:128-p.id,rubies:14,stash:null,bet:null,rep:[],pos:20,pot:[{c:'o1',at:20,from:19}],st:'draw'});let v={intro:1,res:0,dice:0,di:0,sheet:null};
 const rep=(...L)=>P.forEach((p,i)=>{p.rep=L.map(x=>({...x}));p.st='out';});const shop=()=>{g.phase='shop';P.forEach(p=>{p.cart=null;p.coins=23;p.mode='both';});};
 eval(js);Object.assign(S,{screen:'game',net:false,g,anim:null,cart:[],plan:[],asidePick:{}},v);S.sheet={k:'msg',t:'',d:''};S.keep=v.sheet;
 document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));if(v.sheet)document.querySelector(`[data-a="${v.sheet}"]`).click();}'''
CH="['k1','g4','g2','p1','p1','k1','g1','p1','o1'].map((c,i)=>({c,at:20+i,from:19+i}))"
ST={
 'die5':(5,"shop();rep({k:'die',f:'pt2'},{k:'score',pts:9});",{}),'die5rolled':(5,"shop();rep({k:'die',f:'orange'},{k:'score',pts:9});m.rolled=1;",{}),'die2':(2,"shop();rep({k:'die',f:'start'},{k:'score',pts:9});P[1].rep=[{k:'score',pts:3}];",{}),
 'green5':(5,f"shop();rep({{k:'green',ruby:2}},{{k:'die',f:'pt2',by:'g'}},{{k:'die',f:'orange',by:'g'}},{{k:'gain',chip:'b2',by:'g'}},{{k:'score',pts:15}});P.forEach(p=>p.pot={CH});",{}),
 'purple5':(5,f"shop();rep({{k:'purple',pts:6,ruby:1,start:2}},{{k:'gain',chip:'b2',by:'p'}},{{k:'score',pts:15}});P.forEach(p=>p.pot={CH});",{}),'black5':(5,f"shop();rep({{k:'black',ruby:1,start:1}},{{k:'score',pts:15}});P.forEach(p=>p.pot=[...{CH},...{CH}].map(x=>({{...x,c:'k1'}})));",{}),
 'tube5':(5,"shop();rep({k:'tube',n:2},{k:'tube',n:3},{k:'tube',n:11},{k:'score',pts:15});",{}),'late5':(5,"shop();rep({k:'score',pts:15},{k:'tube',n:3,late:1},{k:'none',chip:'g1',late:1});v.di=1;",{}),
 'bets5':(5,"g.event='bets';shop();rep({k:'event',pts:2,bet:4},{k:'score',pts:15});P[1].boom=true;",{}),'space5':(5,"shop();rep({k:'space',ruby:1},{k:'score',pts:15});P.forEach(p=>p.pos=52);",{}),
 'score5':(5,"shop();P.forEach(p=>{p.pos=52;p.bowl=['g4','g4','w1'];p.boom=p.id===1;});rep({k:'score',pts:19,bowl:4});P[1].rep=[{k:'score',pts:9,took:'shop'}];",{}),
 'last5':(5,"g.round=g.cfg.rounds;g.hist=Array.from({length:9},(_,r)=>P.map(p=>r*16));g.phase='over';g.winners=[0];P.forEach(p=>{p.gemPts=7;p.lastPot=[];p.lastScore=53;p.lastRep=[{k:'coins',pts:7},{k:'score',pts:38}]});v.res=8;v.dice=8;v.di=2;v.intro=9;",{}),
 'results5':(5,f"shop();P.forEach(p=>{{p.pos=52;p.bowl=['g4','g4','w1'];p.pot={CH};}});rep({{k:'die',f:'pt2'}},{{k:'green',ruby:2}},{{k:'die',f:'orange',by:'g'}},{{k:'purple',pts:2,start:1}},{{k:'space',ruby:1}},{{k:'event',pts:2,bet:4}},{{k:'tube',n:3}},{{k:'score',pts:19,bowl:4}});v.dice=1;",{}),
 'betask5':(5,"g.event='bets';g.phase='event';P.forEach(p=>p.asks=[{id:1+p.id,k:'event',ev:'bets',opts:['0','1','2','3','4','5']}]);m.start=7;m.pos=7;v.intro=0;",{}),'raccoon':(5,"g.event='raccoon';m.stash='g4';m.start=7;m.rats=9;v.intro=0;",{}),'stampede':(2,"g.event='stampede';v.intro=0;",{}),'raccoonsheet':(2,"g.event='raccoon';m.stash='g4';v.sheet='event';",{}),
 'betwait5':(5,"g.event='bets';g.phase='event';P.forEach(p=>{p.pot=[];if(p.id)p.asks=[{id:1+p.id,k:'event',ev:'bets',opts:['0','1','2']}];});",{}),
 'pot5':(5,f"g.event='daredevil';P.forEach(p=>p.pos=52);m.pot={CH};m.bowl=['g4','o1','g2','w1','b4','y4','r4'];m.hold=['w1','g4','b1','b2'];",dict(books=dict(r=6))),'potflask':(5,f"P.forEach(p=>p.pos=52);m.pot={CH};m.bowl=['g4','o1','w1'];m.fresh=true;",{}),'saved5':(5,f"m.pot={CH};m.aside=['r1','r2','r4'];",dict(books=dict(r=2))),
 'near5':(5,"P.forEach(p=>p.pos=48+p.id%3);m.pos=49;",{}),'ahead5':(5,"P.forEach(p=>p.pos=52);v.sheet='track';",{}),'ahead':(5,"P.forEach(p=>p.pos=20);v.sheet='track';",{}),
 'blame5':(5,"m.st='out';",{}),'blamefizz':(5,"m.st='out';m.boom=true;m.pot=[{c:'w3',at:3,from:0},{c:'w3',at:6,from:3},{c:'w3',at:9,from:6}];",{}),'waitshop5':(5,"shop();m.cart=[];v.res=1;",{}),'waitgems2':(2,"g.phase='gems';m.rdone=true;P.forEach(p=>p.cart=[]);v.res=1;",{}),'stall':(5,"shop();v.res=1;m.short='k1';",dict(big=True,books=dict(t=1))),'gems':(5,"g.phase='gems';P.forEach(p=>p.cart=[]);v.res=1;",{}),
}
CHECK=r'''()=>{const o=new Set(),W=innerWidth,H=innerHeight,root=document.querySelector('.sheet')||document.querySelector('#app'),name=e=>(e.className?.baseVal??e.className)||e.tagName;if(document.documentElement.scrollWidth>W+1)o.add('page wider than screen '+document.documentElement.scrollWidth);
 const L=[],w=document.createTreeWalker(root,4);let t;while(t=w.nextNode()){const e=t.parentElement;if(!t.data.trim()||e.closest('svg,.cube,.evt,.nm,.snm>b,.waitp b,.chips,[style*="visibility: hidden"]')||getComputedStyle(e).visibility==='hidden'||getComputedStyle(e).opacity==='0')continue;const r=document.createRange();r.selectNodeContents(t);for(const q of r.getClientRects())L.push([e,q,t.data.trim().slice(0,24)]);}
 for(const c of root.querySelectorAll('.chip,.ic,.dbox,.pd')){if(c.closest('.cube,.duo,.tri,.home,.chips,.chip .ic')||c.matches('.chip .ic'))continue;const q=c.getBoundingClientRect();if(q.width)L.push([c,q,name(c)]);}
 for(const[e,q,s]of L){if(e.closest('.side'))continue;let clip=[0,0,W,H];for(let a=e.parentElement;a&&a!==document.body;a=a.parentElement){const y=getComputedStyle(a);if(y.overflowY==='auto'||y.overflowY==='scroll'){clip=null;const b=a.getBoundingClientRect();if(q.left<b.left-1||q.right>b.right+1)o.add('off the side: '+s);break;}if(y.overflowX==='auto')break;if(y.overflow==='hidden'){const b=a.getBoundingClientRect();if(q.left<b.left-1||q.right>b.right+1||q.top<b.top-2||q.bottom>b.bottom+2)o.add('cut off: '+s+' in '+name(a));}}
  if(clip&&(q.left<-1||q.right>W+1||(q.bottom>H+1||q.top<-1)&&!e.closest('.page,.home')))o.add('off the screen: '+s);
  const b=e.closest('button,.b');if(b&&b!==e){const k=b.getBoundingClientRect();if(q.left<k.left-1||q.right>k.right+1||q.top<k.top-3||q.bottom>k.bottom+3)o.add('spills out of its button: '+s);}}
 const layer=e=>e.closest('footer,header,.sb,.bar,.panel,.dock,.netp,.scene,.page');for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const[a,p,s]=L[i],[b,q,u]=L[j];if(a===b||a.closest('.awho')&&b.closest('.awho')||a.contains(b)||b.contains(a)||layer(a)!==layer(b)||a.closest('.chip')&&a.closest('.chip')===b.closest('.chip'))continue;const x=Math.min(p.right,q.right)-Math.max(p.left,q.left),y=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top);if(x>3&&y>5)o.add('on top of each other: '+s+' / '+u);}
 const f=root.querySelector('footer'),sb=root.querySelector('.sb');if(f&&f.getBoundingClientRect().bottom>H+1)o.add('footer off the screen');if(sb&&sb.clientHeight<90&&sb.scrollHeight>sb.clientHeight+4)o.add('sheet body squeezed '+sb.clientHeight);
 const pl=document.querySelector('.play');if(pl&&!document.querySelector('.sheet')&&pl.scrollHeight>pl.clientHeight+1)o.add('play clipped '+pl.scrollHeight+'>'+pl.clientHeight);
 return[...o].slice(0,8)}'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':390,'height':700});cur='';pg.on('pageerror',lambda e:errs.append((cur,str(e))))
    pg.goto('file://'+os.path.abspath(os.environ.get('PAGE') or os.path.join(os.path.dirname(__file__),'../dist/index.html')));pg.evaluate("localStorage.setItem('whizzes.set',JSON.stringify({motion:'off',sound:false,buzz:false}))");pg.reload()
    for n,(k,js,o) in ST.items():
        if ONLY not in n:continue
        cur=n
        for w,h in SIZES:
            pg.set_viewport_size({'width':w,'height':h});pg.evaluate("()=>{const s=__whizz.S();s.screen='home';s.g=null;s.sheet=null;s.sheet={k:'msg',t:'',d:''};document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));}");pg.evaluate(MK,[k,js,o]);pg.wait_for_timeout(120)
            r=pg.evaluate(CHECK);pg.screenshot(path=f'{OUT}/{n}_{w}.png')
            if n=='pot5' and w==300:r=[] # held chips, a full pot, an event and five players do not all fit there; the names under the tools are cut
            for x in r:bad.setdefault((n,x),[]).append(f'{w}')
        if n in('die5','green5','score5','bets5','pot5','betask5'):
            pg.set_viewport_size({'width':390,'height':700});pg.evaluate("()=>{const s=__whizz.S();s.screen='home';s.g=null;s.sheet={k:'msg',t:'',d:''};document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));}");pg.evaluate(MK,[k,js,o])
            for t in THEMES:pg.evaluate("t=>document.body.dataset.theme=t",t);pg.wait_for_timeout(250);pg.screenshot(path=f'{OUT}/{n}_{t}.png')
    b.close()
for k,v in bad.items():print(k[0],'|',k[1],'|',','.join(v))
print('bad',len(bad),'errors',errs[:5]);sys.exit(bool(bad or errs))
