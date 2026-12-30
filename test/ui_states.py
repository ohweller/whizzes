# Opens every screen and question from a saved game, at many sizes and themes; checks fit, labels, double taps and bad saves.
import sys,os,json
from playwright.sync_api import sync_playwright
OUT='/tmp/s-bugs/states';os.makedirs(OUT,exist_ok=True);QUICK='--quick' in sys.argv
URL='file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'../dist/index.html'))
SIZES=[(320,568),(360,600),(390,664),(844,390),(568,320),(932,430),(667,375),(768,1024),(1280,800)];THEMES=['day','night','sea','rose'];errs=[];bad=[]
MK='''(o)=>{const E=__whizz.E,g=E.newGame({seed:o.seed||5,rounds:o.rounds||9,events:false,tubes:!!o.tubes,books:{b:3,y:3,...o.books},twists:o.twists,players:[{name:'You'},...['Odo','Pim','Vesna'].slice(0,o.n||3).map(name=>({name,bot:'typical'}))]});
 const m=g.players[0],A=(i,a)=>{const r=E.act(g,i,a);if(!r.ok)throw Error(JSON.stringify([a,r]))},load=(i,cs)=>g.players[i].bag.push(...[...cs].reverse());
 const all=(t,i)=>{if(E.lockstep(g))g.players.forEach((p,j)=>{if(j!==i&&p.st==='draw'&&!p.ready)A(j,{t:'stop'})});A(i,{t})};
 if(o.event)g.event=o.event;if(o.rub)m.rubies=o.rub;if(o.tube)m.tube=o.tube;if(o.pts)g.players.forEach((p,i)=>p.pts=o.pts-i);if(o.noflask)m.flask=false;
 if(o.pre)eval(o.pre);
 if(o.draw){load(0,o.draw);for(const _ of o.draw)all('draw',0)}
 if(o.rest){if(o.far)g.players[1].pos=48;g.players.forEach((p,i)=>{if(p.st==='draw')A(i,{t:'stop'})})}
 const ans=(i,q)=>({start:'pot',fizzle:'shop',pick:(q.opts||[])[0],boost:0,trade:0,prize:'start',upgrade:null,peek:null,aside:(q.chips||[]).map(()=>'pot'),putback:false,flip:false,event:(q.opts||[])[0]})[q.k];
 let k=0;const go=until=>{while(g.phase!==until&&k++<300){let did=0;g.players.forEach((p,i)=>{const q=p.asks[0];if(q){A(i,{t:'answer',id:q.id,v:ans(i,q)});did=1}else if(g.phase==='shop'&&!p.cart){A(i,{t:'buy',cart:[]});did=1}else if(g.phase==='gems'&&!p.rdone&&g.phase!==until){A(i,{t:'gems',plan:[]});did=1}});if(!did)break}};
 if(o.ask){let z=0;while(m.asks[0]?.k!==o.ask&&z++<50)g.players.forEach((p,i)=>{const q=p.asks[0];if(q&&!(i===0&&q.k===o.ask))A(i,{t:'answer',id:q.id,v:ans(i,q)})});if(m.asks[0]?.k!==o.ask)throw Error('no '+o.ask)}
 if(o.to)go(o.to);if(o.coins)m.coins=o.coins;
 const s={g,intro:o.intro??g.round,res:o.res??(['shop','gems','over'].includes(g.phase)?g.round:g.round-1),t:Date.now(),ver:'0.3'};localStorage.setItem('whizzes.save',JSON.stringify(s));return g.phase}'''
long=['o1','g4','b4','r4','y4','p1','k1','w2','w3','o1','g2']
ST={ 'intro':dict(intro=0),'intro_event':dict(intro=0,event='swap',pre="m.asks.push({k:'event',ev:'swap',opts:['b1','r1','no'],id:++g.askN});g.phase='event'"),
 'draw_long':dict(draw=long,event='daredevil',pts=48),'draw_first':dict(event='calm'),'boom':dict(draw=['w3','w3','w2']),'saved':dict(books=dict(r=2),draw=['r4','r2','r1','r4']),'one_rival':dict(n=1,draw=['w3','w3','w1']),'last_round':dict(rounds=1,draw=['w1','g4']),'hidden':dict(twists=dict(hidden=True),draw=['o1']),
 'peek':dict(books=dict(b=1),draw=['w3','w3','b4'],pre="m.bag=['g4','y4','w3','k1']",ask='peek'),'putback':dict(books=dict(y=1),draw=['w3','y1'],ask='putback'),'aside':dict(books=dict(r=2),draw=['r4','r2','r1'],rest=1,ask='aside'),'fizzle':dict(draw=['w3','w3','w3'],rest=1,ask='fizzle'),
 'start':dict(tubes=1,tube=6,draw=['k1','k1'],rest=1,far=1,ask='start'),'pick':dict(books=dict(g=2),draw=['g2'],rest=1,far=1,ask='pick'),'boost':dict(books=dict(g=4),rub=4,draw=['g1','g1'],rest=1,far=1,ask='boost'),'trade':dict(books=dict(p=2),draw=['p1']*3,rest=1,far=1,ask='trade'),'upgrade':dict(books=dict(p=4),draw=['p1','p1','p1','b1','r1','g1','y1','r2'],rest=1,far=1,ask='upgrade'),
 'results':dict(draw=long[:7],rest=1,to='shop',res=0),'shop':dict(draw=long[:7],rest=1,to='shop',coins=35),'shop3':dict(event='queue',draw=long[:7],rest=1,to='shop',coins=35,pre="m.short='k1'"),'gems':dict(tubes=1,rub=9,noflask=1,draw=['o1'],rest=1,to='gems'),'over':dict(rounds=1,pts=99,rest=1,to='over')}
OVER='''()=>{const o=[],W=innerWidth,H=innerHeight,vis=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width&&r.height&&c.visibility!=='hidden'};
 if(document.documentElement.scrollWidth>W)o.push('page wider than screen');
 const sh=document.querySelector('.sheet'),root=sh||document.querySelector('#app');
 for(const e of root.querySelectorAll('button,.tag,h1,h2,.lead,.pays,.fz,.hold,.st')){if(!vis(e)||e.closest('.chips'))continue;const r=e.getBoundingClientRect(),sc=e.closest('.sb,.page,.side,.hb');
  if(!e.closest('.side')&&(r.left<-1||r.right>W+1))o.push('off side: '+(e.dataset.a||e.className)+' '+Math.round(r.left)+'-'+Math.round(r.right));
  if(!sc&&(r.bottom>H+1||r.top<-1))o.push('off top/bottom: '+(e.dataset.a||e.className)+' '+Math.round(r.top)+'-'+Math.round(r.bottom));
  if(e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline'&&!e.classList.contains('evt'))o.push('text wider than box: '+(e.dataset.a||e.className)+' '+e.scrollWidth+'>'+e.clientWidth);
  if(e.tagName==='BUTTON'){const n=(e.getAttribute('aria-label')||e.innerText||'').trim()||[...e.querySelectorAll('[aria-label]')].length;if(!n)o.push('no label: '+e.dataset.a)}}
 const p=document.querySelector('.play');if(p&&!sh){if(p.scrollHeight>p.clientHeight+1)o.push('play clipped '+p.scrollHeight+'>'+p.clientHeight);const k=[...p.children].filter(e=>!e.matches('.reveal')).map(e=>[e,e.getBoundingClientRect()]);for(let i=0;i<k.length;i++)for(let j=i+1;j<k.length;j++){const a=k[i][1],b=k[j][1];if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)o.push('overlap '+k[i][0].className+' / '+k[j][0].className)}}
 const sb=document.querySelector('.sheet .sb');if(sb&&sb.clientHeight<80&&sb.scrollHeight>sb.clientHeight+4)o.push('sheet body squeezed '+sb.clientHeight);
 return [...new Set(o)]}'''
CON='''()=>{const L=c=>{c=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*c[0]+.7152*c[1]+.0722*c[2]},P=s=>(s.match(/[\\d.]+/g)||[]).map(Number),o={};
 const w=document.createTreeWalker(document.querySelector('.sheet')||document.querySelector('#app'),4);let n;while(n=w.nextNode()){const e=n.parentElement;if(!n.data.trim()||e.closest('svg,.chip,:disabled,.off'))continue;const cs=getComputedStyle(e);let b=e,bg,op=1;for(let x=e;x&&x.nodeType===1;x=x.parentElement)op*=+getComputedStyle(x).opacity;while(b){const q=P(getComputedStyle(b).backgroundColor);if(q.length&&(q[3]??1)>.95){bg=q;break}b=b.parentElement}if(!bg)continue;const f=P(cs.color).slice(0,3).map((v,i)=>v*op+bg[i]*(1-op)),a=L(f),c=L(bg.slice(0,3)),r=(Math.max(a,c)+.05)/(Math.min(a,c)+.05),big=parseFloat(cs.fontSize)>=24||parseFloat(cs.fontSize)>=18.6&&+cs.fontWeight>=700;if(r<(big?3:4.5))o[(e.className||e.tagName)+'<'+(e.parentElement.className||e.parentElement.tagName)]=r.toFixed(2)+(op<1?' (faded)':'')}return o}'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);con={}
    c=b.new_context(viewport={'width':390,'height':664});pg=c.new_page();pg.on('pageerror',lambda e:errs.append((cur,str(e))));cur=''
    pg.goto(URL)
    def wipe():pg.evaluate("()=>{const s=__whizz.S();s.screen='home';s.g=null;localStorage.clear()}") if pg.evaluate('()=>!!window.__whizz') else pg.evaluate('()=>localStorage.clear()')
    def openstate(n,theme='day'):
        global cur
        cur=n;o=dict(ST[n]);
        wipe();pg.evaluate("t=>localStorage.setItem('whizzes.set',JSON.stringify({sound:false,motion:'calm',theme:t}))",theme);r=pg.evaluate(MK,o);pg.reload();pg.wait_for_timeout(260);return r
    for n in ST:
        openstate(n)
        for w,h in SIZES:
            pg.set_viewport_size({'width':w,'height':h});pg.wait_for_timeout(260)
            for x in pg.evaluate(OVER):bad.append((n,w,h,x))
            pg.screenshot(path=f'{OUT}/{n}_{w}.png')
        pg.set_viewport_size({'width':390,'height':664})
        for t in THEMES:
            pg.evaluate("t=>{document.body.dataset.theme=t}",t);pg.wait_for_timeout(700)
            for k,v in pg.evaluate(CON).items():con.setdefault((t,k),(v,n))
            if n in('draw_long','shop','results'):pg.screenshot(path=f'{OUT}/{n}_{t}.png')
    # menus and other sheets
    VIEWS={'menu':'[data-a=menu]','guide':'[data-a=guide]','bag':'[data-a=bag]','track':'[data-a=track]','rival':'[data-a="rival:1"]','chip':'.cb','event':'[data-a=event]','flaskinfo':'[data-a^=flask]'}
    for n,sel in VIEWS.items():
        openstate('draw_long');pg.click(sel);pg.wait_for_timeout(300)
        for w,h in SIZES:
            pg.set_viewport_size({'width':w,'height':h});pg.wait_for_timeout(260)
            for x in pg.evaluate(OVER):bad.append(('sheet '+n,w,h,x))
            pg.screenshot(path=f'{OUT}/sheet_{n}_{w}.png')
        pg.set_viewport_size({'width':390,'height':664})
        for t in THEMES:
            pg.evaluate("t=>{document.body.dataset.theme=t}",t);pg.wait_for_timeout(700)
            for k,v in pg.evaluate(CON).items():con.setdefault((t,k),(v,'sheet '+n))
    wipe()
    for n,cl in {'home':[],'setup':['setup'],'how':['how'],'settings':['settings'],'ver':['setup','custom','ver:p']}.items():
        pg.reload();[ (pg.click(f'[data-a="{a}"]'),pg.wait_for_timeout(450)) for a in cl]
        for w,h in SIZES:
            pg.set_viewport_size({'width':w,'height':h});pg.wait_for_timeout(260)
            for x in pg.evaluate(OVER):bad.append((n,w,h,x))
            pg.screenshot(path=f'{OUT}/{n}_{w}.png')
        pg.set_viewport_size({'width':390,'height':664})
        for t in THEMES:
            pg.evaluate("t=>{document.body.dataset.theme=t}",t);pg.wait_for_timeout(700)
            for k,v in pg.evaluate(CON).items():con.setdefault((t,k),(v,n))
    openstate('draw_long')
    for w,h in SIZES:
        pg.set_viewport_size({'width':w,'height':h})
        for e in pg.evaluate("()=>{const g=__whizz.S().g,o=[],b=document.querySelector('.evt'),m=document.querySelector('.mine');m.lastChild.lastChild.data='12';for(const t of ['Double Dazzle','Safety Goggles',\"Leader's Toast\",'Pocket Money','Rainbow Brew']){b.textContent=t;if(innerWidth!==568&&b.scrollWidth>b.clientWidth)o.push(t+' '+b.scrollWidth+'>'+b.clientWidth)}return o}"):bad.append(('event name cut',w,h,e))
    print('LAYOUT',len(bad));[print(' ',x) for x in bad]
    print('CONTRAST');[print(' ',k,v) for k,v in con.items()]
    # behaviour
    ph=lambda:pg.evaluate("()=>{const s=__whizz.S(),g=s.g;return g&&{ph:g.phase,r:g.round,res:s.res,intro:s.intro,scr:s.screen,cart:g.players[0].cart,pot:g.players[0].pot.length,ask:g.players[0].asks.length,flask:g.players[0].flask,anim:s.anim&&s.anim.k,w:g.players[0].tube}}")
    def dbl(sel):bx=pg.query_selector(sel).bounding_box();x,y=bx['x']+bx['width']*.8,bx['y']+bx['height']/2;pg.mouse.click(x,y);pg.wait_for_timeout(70);pg.mouse.click(x,y);pg.wait_for_timeout(500)
    fails=[]
    def ck(n,ok,i=''):print(('ok  ' if ok else 'FAIL'),n,i);ok or fails.append(n)
    openstate('results');pg.evaluate("()=>document.querySelector('.sheet [data-a=roll]')?.click()")
    for _ in range(9):
        if not pg.query_selector('[data-a=dice]') or 'stall' in pg.inner_text('[data-a=dice]'):break
        pg.click('[data-a=dice]');pg.wait_for_timeout(400)
    dbl('[data-a=dice]');s=ph();ck('double tap on Go to the stall buys nothing by accident',s['ph']=='shop' and s['cart'] is None,s)
    openstate('over');pg.evaluate("()=>{__whizz.S().screen='home';__whizz.S().g=null;const s=JSON.parse(localStorage['whizzes.save']);s.res=0;localStorage['whizzes.save']=JSON.stringify(s)}");pg.reload();pg.query_selector('[data-a=resume]') and pg.click('[data-a=resume]');pg.wait_for_timeout(450);pg.evaluate("()=>document.querySelector('.sheet [data-a=roll]')?.click()")
    for _ in range(9):
        if not pg.query_selector('[data-a=dice]') or not pg.inner_text('[data-a=dice]').startswith('Next'):break
        pg.click('[data-a=dice]');pg.wait_for_timeout(400)
    dbl('[data-a=dice]');s=ph();ck('double tap on See who won keeps the finished game',s['ph']=='over',s)
    openstate('start');k=pg.evaluate("()=>__whizz.S().g.players[0].asks.length")
    openstate('last_round');pg.wait_for_timeout(300);pg.evaluate("()=>{const g=__whizz.S().g;g.players[0].bag.push('o1');g.players.slice(1).forEach(p=>{p.st='draw';p.ready='draw'})}");pg.click('[data-a=draw]');pg.wait_for_timeout(60);ck('last round shows the drawn chip',bool(pg.query_selector('.pop')),ph())
    openstate('last_round');pg.evaluate("()=>{const g=__whizz.S().g;g.players.slice(1).forEach(p=>p.st='out');g.players[0].bag.push('w3','w3','w3')}");
    for _ in range(3):pg.click('[data-a=draw]:not([aria-disabled=true])');pg.evaluate("()=>document.querySelector('[data-a=drawyes]')?.click()");pg.wait_for_timeout(60);last=bool(pg.query_selector('.pop'));pg.wait_for_timeout(600 if _<2 else 0)
    ck('last chip of the game is shown, not a blank page',last,ph())
    openstate('one_rival');pg.evaluate("()=>{const p=__whizz.S().g.players[0];p.bag.push('o1');p.fresh=true}");pg.click('[data-a=draw]');pg.evaluate("()=>document.querySelector('[data-a=flask]')?.click()");pg.wait_for_timeout(600);ck('flask tap while a draw is under way is ignored',ph()['flask'],ph())
    openstate('one_rival');pg.evaluate("()=>{__whizz.S().g.players[0].st='out'}");n0=pg.evaluate("()=>__whizz.S().g.n")
    for _ in range(60):pg.evaluate("()=>document.querySelector('[data-a=menu],[data-a=close]').click()");pg.wait_for_timeout(30)
    ck('steady tapping does not hold the rivals up',pg.evaluate("()=>__whizz.S().g.n")>n0)
    openstate('hidden');pg.click('[data-a="rival:1"]');ck('hidden rival does not say Nothing left','Nothing left' not in pg.inner_text('.sheet'))
    openstate('draw_long');pg.focus('[data-a=draw]');pg.evaluate("()=>{__whizz.S().g.players[0].bag.push('o1','o1')}");pg.keyboard.press('Enter');pg.wait_for_timeout(900);ck('keyboard focus stays on Draw',pg.evaluate("()=>document.activeElement?.dataset?.a")=='draw')
    pg.click('[data-a=menu]');pg.wait_for_timeout(50);ck('focus moves into an opened sheet',pg.evaluate("()=>!!document.activeElement.closest('.sheet')"))
    for _ in range(25):pg.keyboard.press('Tab')
    ck('Tab cannot reach the game behind a sheet',pg.evaluate("()=>!document.activeElement.closest('.play')"));pg.keyboard.press('Escape');pg.wait_for_timeout(50);ck('focus returns when the sheet closes',pg.evaluate("()=>document.activeElement?.dataset?.a")=='menu')
    good=json.loads((openstate('draw_long'),pg.evaluate("()=>localStorage['whizzes.save']"))[1])
    def mut(f):
        d=json.loads(json.dumps(good));f(d);return json.dumps(d)
    def dele(k):return lambda d:d['g'].pop(k)
    BAD={'not json':'{oops','null game':'{"g":null}','empty game':json.dumps({'g':{'v':1},'t':good['t']}),'array':'[1,2]','string':'"hi"','no players':mut(dele('players')),'no bag':mut(lambda d:d['g']['players'][0].pop('bag')),'bad chip':mut(lambda d:d['g']['players'][0]['bag'].append('q9')),'bad pot':mut(lambda d:d['g']['players'][1]['pot'].append(None)),'bad event':mut(lambda d:d['g'].update(event='zzz')),'bad phase':mut(lambda d:d['g'].update(phase='zzz')),'bad books':mut(lambda d:d['g']['cfg']['books'].update(b=9)),'no supply':mut(dele('supply')),'bad pos':mut(lambda d:d['g']['players'][0].update(pos=999)),'bad ask':mut(lambda d:d['g']['players'][0]['asks'].append({'k':'peek','id':1})),'no rc':mut(dele('rc')),'future version':mut(lambda d:d['g'].update(v=99)),'no hist':mut(dele('hist')),'bad stash':mut(lambda d:d['g']['players'][0].update(stash='q9')),'bad rubies':mut(lambda d:d['g']['players'][0].update(rubies=None)),'html name':mut(lambda d:d['g']['players'][1].update(name='<img src=x onerror=window.pwn=1>'))}
    for n,v in BAD.items():
        cur='save '+n;k=len(errs);wipe();pg.evaluate("v=>{localStorage.setItem('whizzes.save',v)}",v);pg.reload();pg.wait_for_timeout(150);ck('opens with bad save: '+n,bool(pg.query_selector('[data-a=setup],[data-a=draw]')) and len(errs)==k and not pg.evaluate("()=>window.pwn"),errs[k:][:1])
    for key,v in [('set','5'),('set','{"theme":7,"name":null}'),('set','null'),('cfg','"x"'),('cfg','{"n":9,"rivals":["zz"],"books":{"g":7},"rounds":0,"twists":null}'),('cfg','{"books":null}')]:
        cur=key+v;k=len(errs);wipe();pg.evaluate("([k,v])=>{localStorage.setItem('whizzes.'+k,v)}",[key,v]);pg.reload();
        try:pg.click('[data-a=setup]',timeout=1500);pg.wait_for_timeout(450);pg.click('[data-a=start]',timeout=1500);pg.wait_for_timeout(100);ok=bool(pg.query_selector('[data-a=begin],[data-a^=ans]'))
        except Exception as e:ok=False
        ck('starts with bad settings: '+key+' '+v,ok and len(errs)==k,errs[k:][:1])
    print('page errors',len(errs),errs[:6]);print('FAILS',fails);b.close();sys.exit(bool(fails or errs or bad))
