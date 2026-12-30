# One phone passed around, on the built page.  python3 test/pass.py [scenario ...]   (build first; no arguments: all of them)
import os,sys,json,time,shutil,tempfile
os.environ.setdefault('WEB','9010')
import friends as F
from friends import phone,tap,errs,sync_playwright,ROOT
OUT='/tmp/pass';os.makedirs(OUT,exist_ok=True)
Q="()=>{const s=__whizz.S(),p=__whizz.PS,g=s.g;return{scr:s.screen,k:p.P.k,i:p.P.i,seat:p.P.seat,what:p.P.what,ph:g?.phase,r:g?.round,ev:g?.event,busy:!!s.anim||!!s.show,sheet:s.sheet?.k||'',step:!!g&&g.phase==='draw'&&__whizz.E.lockstep(g),ask:g?.players[p.P.i]?.asks[0]?.k||''}}"
def shot(p,n):p.screenshot(path=f'{OUT}/{n}.png')
def setup(p,names,bots=0,cfg=None,seed=None):
    p.evaluate("c=>{localStorage.setItem('whizzes.cfg',JSON.stringify(c));localStorage.setItem('whizzes.passseats','null')}",dict(cfg or {}));p.goto('about:blank');p.goto(p.home)
    tap(p,'friends');tap(p,'pass')
    for k in range(len(names)-2):tap(p,'padd')
    for k in range(bots):tap(p,'paddbot')
    for e,n in zip(p.query_selector_all('[data-pn]'),names):e.fill(n)
    if seed is not None:p.evaluate("s=>{const N=__whizz.E;window.__seed=s}",seed)
def fits(p,tag):
    # nothing may stick out sideways, and the buttons people need must be on the screen
    r=p.evaluate("()=>{const W=innerWidth,H=innerHeight,bad=[];if(document.documentElement.scrollWidth>W+1)bad.push('wide '+document.documentElement.scrollWidth);for(const e of document.querySelectorAll('[data-a=imme],.tbl .btn,.sheet footer .b')){const b=e.getBoundingClientRect();if(b.bottom>H+1||b.right>W+1||b.left<-1||b.top<0)bad.push(e.dataset.a+' '+Math.round(b.top)+'-'+Math.round(b.bottom))}return bad}")
    if r:print('  does not fit:',tag,r[:4],p.viewport_size,flush=True);p.bad.append((tag,r));shot(p,'bad-'+tag.replace('/','-'))
def go(p,names,reload=False,shots='',sizes=False,limit=1500,until=None,offline=False):
    t=time.time();c={'covers':{},'moves':0,'seen':set(),'asks':{},'beats':0,'cards':set()};last=None;idle=0;p.bad=[]
    while True:
        assert time.time()-t<limit,('too slow or stuck',s,errs,shot(p,'stuck'))
        s=p.evaluate(Q)
        if s['ev']:c['cards'].add(s['ev'])
        if until and until(s):return c
        if s['busy'] or s['scr']!='game':p.wait_for_timeout(60);continue
        key=(s['k'],s['what'],s['ph'],s['step'],s['ask'])
        txt=p.evaluate("()=>document.querySelector('#app').innerText")
        if s['k']!='mine' and s['sheet']!='tlook':assert "in the bag" not in txt and 'fizzles (' not in txt and not p.query_selector('.jars,.tools'),('private',s,txt[:300])
        if s['k']=='mine':assert p.evaluate("()=>{const w=[...document.querySelectorAll('.rv')].length,P=__whizz.PS.P;return P.open&&P.i===P.seat}"),s
        if key not in c['seen']:
            c['seen'].add(key);tag='/'.join(str(x) for x in key if x)
            if shots:p.wait_for_timeout(650);shot(p,shots+'-'+tag.replace('/','-').replace('True','step'))
            if sizes and s['k'] in('cover','tbl','intro','ask','res'):
                for w,h in((320,568),(700,390),(568,320),(390,700)):p.set_viewport_size({'width':w,'height':h});p.wait_for_timeout(120);fits(p,tag+f'/{w}')
            if reload and s['k']!='over':
                a=p.evaluate("()=>JSON.stringify(__whizz.S().g.players.filter(p=>!p.bot).map(p=>[p.bag,p.pot,p.pts,p.asks,p.ready,p.cart,p.rubies]))");p.reload();n=p.evaluate(Q);b=p.evaluate("()=>JSON.stringify(__whizz.S().g.players.filter(p=>!p.bot).map(p=>[p.bag,p.pot,p.pts,p.asks,p.ready,p.cart,p.rubies]))")
                assert a==b,('a refresh changed the game',s,a,b);assert n['k']!='mine' and n['r']==s['r'],('landed on a private screen',s,n)
                if s['k']=='mine':assert n['k']=='cover' and n['seat']==s['i'],(s,n)
                c['reloads']=c.get('reloads',0)+1;continue
        if s['k']=='over':return c
        now=(s['k'],s['seat'],s['what'],s['ph'],s['r'])
        if s['k']=='cover' and now!=last:c['covers'][s['r']]=c['covers'].get(s['r'],0)+1
        last=now;c['moves']+=1
        if s['ask']:c['asks'][s['ask']]=c['asks'].get(s['ask'],0)+1
        try:act(p,s,c)
        except AssertionError:raise
        except Exception as e:
            idle+=1
            if idle>40:shot(p,'stuck');raise
            p.wait_for_timeout(80)
def click(p,sel):p.click(sel,timeout=1500)
def act(p,s,c):
    p.wait_for_timeout(310) # a second tap within 0.3 s is ignored on purpose
    if s['sheet']:
        for q in('.sheet [data-a^=hiredo]','.sheet [data-a=stopyes]','.sheet [data-a=drawyes]','.sheet [data-a=buyyes]','.sheet [data-a=close]'):
            if p.query_selector(q):return click(p,q)
    k=s['k']
    if k=='cover':return click(p,'[data-a=imme]')
    if k=='intro':return click(p,'[data-a=begin]')
    if k=='res':
        r=p.query_selector('.sheet button.dbox') or p.query_selector('.sheet [data-a=dice]') or p.query_selector('.sheet [data-a=seen]');return r.click(timeout=1500)
    if k=='ask' or s['ask']:
        go=p.query_selector_all('.sheet [data-a^="ans:"]:not([disabled])');c['turn']=c.get('turn',0)+1;return go[c['turn']%len(go)].click(timeout=1500)
    if k=='tbl':
        L=p.evaluate("()=>__whizz.S().g.players.filter(p=>!p.bot&&p.st==='draw'&&!p.ready&&!p.asks.length).map(p=>[p.id,__whizz.E.fizzleChance(__whizz.S().g,p)])")
        if not L:return p.wait_for_timeout(100)
        i,f=L[-1];c['beats']+=1;h=p.query_selector(f'[data-a="hspower:{i}"]') or p.query_selector(f'.tmore [data-a^="hire:"][data-a$=":{i}"]')
        if h:c['asks']['hs']=c['asks'].get('hs',0)+1;return h.click(timeout=1500)
        return click(p,f'[data-a="{"tstop" if f>.3 or not p.query_selector(chr(46)+"tbl [data-a=\"tdraw:"+str(i)+"\"]:not([disabled])") else "tdraw"}:{i}"]')
    h=p.query_selector('[data-a=hspower]') or p.query_selector('.hbtn[data-a^="hire:"]') or p.query_selector('button.hrow[data-a^="hire:"]')
    if h:c['asks']['hs']=c['asks'].get('hs',0)+1;return h.click(timeout=1500)
    if s['what']=='draw':
        f=p.evaluate("()=>{const g=__whizz.S().g,m=g.players[__whizz.PS.P.i];return m.bag.length?__whizz.E.fizzleChance(g,m):1}");return click(p,'[data-a=stop]' if f>(.3 if s['i']%2 else .45) else '[data-a=draw]')
    if s['what']=='shop':
        if not p.query_selector('.jar.in'):
            j=p.query_selector('.jar:not(.dim):not(.shut):not(.in)')
            if j:
                j.click(timeout=1500);p.wait_for_timeout(320);a=p.query_selector('.buy .b.go')
                if a:return a.click(timeout=1500)
                return click(p,'.sheet [data-a=close]')
        return click(p,'[data-a=buy]')
    if s['what']=='gems':
        r=p.query_selector('[data-a^="plan:"]:not([disabled])')
        if r and s['r']%2:r.click(timeout=1500);p.wait_for_timeout(60)
        return click(p,'[data-a=gems]')
def check(p,names,c,tag):
    g=p.evaluate("()=>{const g=__whizz.S().g;return{n:g.hist.length,rounds:g.cfg.rounds,pts:g.players.map(p=>p.pts)}}");assert g['n']==g['rounds'],g
    assert p.evaluate("()=>localStorage.getItem('whizzes.stats')") is None,'counted in the personal stats'
    body=p.inner_text('#app');assert 'You win' not in body and 'You\n' not in body,body[:300]
    assert not errs,errs;assert not p.bad,p.bad;print('ok ',tag,'points',g['pts'],'covers per round',c['covers'],'asks',c['asks'],'reloads',c.get('reloads',0),'cards',len(c['cards']),flush=True)
def new(b,home=F.URL,w=390,h=700):
    p=phone(b,'pass',w,h,home);p.home=home;p.evaluate("localStorage.setItem('whizzes.set',JSON.stringify({motion:'off',sound:false}))");p.goto('about:blank');p.goto(home);return p
def full(b,tag,names,bots=0,cfg=None,**k):
    p=new(b);setup(p,names,bots,cfg);shot(p,tag+'-setup');tap(p,'pstart');c=go(p,names,**k);shot(p,tag+'-over');check(p,names,c,tag);p.context.close()
NINE=dict(rounds=9,events=True)
def two(b):full(b,'two',['Hailey','Sam'],cfg=dict(rounds=9,events=False))
def three(b):full(b,'three',['Hailey','Sam','Jo'],cfg=NINE,shots='three',reload=True)
def five(b):full(b,'five',['Hailey','Sam','Jo','Alexandrina','Max'],cfg=dict(rounds=9,events=True),sizes=True)
def bot(b):full(b,'bot',['Hailey','Sam'],bots=2,cfg=dict(rounds=9,events=True,tubes=True),shots='bot',reload=True)
def sets(b): # every chip version that asks something, with tubes and all the extras
    for n,books in enumerate([dict(g=4,b=1,r=2,y=1,p=1),dict(g=2,b=1,r=6,y=6,p=4,t=4),dict(g=5,b=6,r=6,y=5,p=5,k=5,t=2)]):full(b,f'sets{n}',['Hailey','Sam','Jo'],bots=n%2,cfg=dict(rounds=5,events=True,tubes=True,exp=True,big=True,books=books),shots=f'sets{n}',reload=n==1)
def together(b):full(b,'together',['Hailey','Sam','Jo'],bots=1,cfg=dict(rounds=5,events=True,twists=dict(together=True)),shots='tog',reload=True,sizes=True);full(b,'secret',['Hailey','Sam'],cfg=dict(rounds=5,events=False,books=dict(g=1,b=1,r=2,y=1,p=1),twists=dict(together=True,hidden=True)),shots='sec',reload=True)
def cards(b): # each event card once, put on top of the pile before round 2
    p=new(b);H=p.home
    for e in p.evaluate("()=>0") or os.environ.get('CARDS','').split() or ['stampede','raccoon','bets','samples','clean','headstart','swap','underdog','fog','skunk','avalanche','goldrush','potluck','double','poker','shortcut','lightning','geyser','lights','goat','rope','treasure']:
        p.context.close();p=new(b);setup(p,['Hailey','Sam','Jo'],cfg=dict(rounds=5,events=True));tap(p,'pstart')
        c=go(p,[],until=lambda s:s['ph'] in('shop','gems') and s['r']==1);p.evaluate("e=>{const g=__whizz.S().g;g.deck.push(e);g.players.forEach(p=>p.rubies+=2)}",e)
        c=go(p,[],shots='card-'+e,sizes=e in('stampede','headstart'),until=lambda s:s['r']==3);assert e in c['cards'];assert not p.bad and not errs,(p.bad,errs);print('ok  card',e,'covers in round 2:',c['covers'].get(2,0),'asks',c['asks'],flush=True)
    p.context.close()
def lock(b): # locking the phone covers the screen, keeps the basket, and a quick tap cannot open the next person's cover
    p=new(b);setup(p,['Hailey','Sam'],cfg=dict(events=False));tap(p,'pstart');hide="v=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>v});document.dispatchEvent(new Event('visibilitychange'))}"
    go(p,[],until=lambda s:s['k']=='mine' and s['what']=='draw');tap(p,'bag');p.evaluate(hide,True);s=p.evaluate(Q);assert s['k']=='cover' and not s['sheet'],s;assert 'left' not in p.inner_text('#app');p.evaluate(hide,False)
    p.wait_for_timeout(350);tap(p,'imme');p.wait_for_timeout(350);p.evaluate("()=>{__whizz.S().risk=1}");n=p.evaluate("__whizz.S().g.players[0].drawN||0");tap(p,'draw');p.evaluate(hide,True);p.wait_for_timeout(500);assert p.evaluate("__whizz.S().g.players.map(p=>p.drawN||0)")[1]==0;assert p.evaluate(Q)['k']=='cover';p.evaluate(hide,False)
    p.evaluate("()=>{document.querySelector('[data-a=imme]').click()}");p.wait_for_timeout(400)
    if p.evaluate(Q)['k']=='cover':tap(p,'imme');p.wait_for_timeout(350)
    go(p,[],until=lambda s:s['k']=='mine' and s['what']=='shop' and bool(p.query_selector('.jar.in')));p.evaluate(hide,True);assert p.evaluate(Q)['k']=='cover' and not p.query_selector('.jar');p.evaluate(hide,False);p.wait_for_timeout(350);tap(p,'imme');assert p.query_selector('.jar.in'),'basket lost'
    # leaving, and coming back from the home page, next to a solo game
    p.wait_for_timeout(350);p.evaluate("()=>{__whizz.S().sheet={k:'sure',w:'leave'}}");p.reload();p.wait_for_timeout(350);tap(p,'menu');shot(p,'menu');tap(p,'home');tap(p,'leaveyes');p.wait_for_timeout(200);shot(p,'home');tap(p,'setup');tap(p,'start');assert p.evaluate("()=>!__whizz.PS.on()&&__whizz.S().g.players[0].bot===null");p.reload();assert p.evaluate("()=>!__whizz.PS.on()&&!!__whizz.S().g")
    p.evaluate("()=>{localStorage.removeItem('whizzes.save');__whizz.S().g=null;__whizz.S().screen='home'}");p.goto('about:blank');p.goto(p.home);assert p.evaluate(Q)['k']=='cover' or p.evaluate(Q)['k']=='res',p.evaluate(Q);assert not errs,errs;print('ok  lock, basket, leave, next to a solo game',flush=True);p.context.close()
def names(b):
    p=new(b);tap(p,'friends');shot(p,'friends');tap(p,'pass');tap(p,'pstart');assert 'name' in p.inner_text('#toast');L=p.query_selector_all('[data-pn]');L[0].fill('Sam');L[1].fill('sam');tap(p,'pstart');assert 'same name' in p.inner_text('#toast');L[1].fill('Jo');p.query_selector_all('.pic1')[1].click();p.fill('#itag','jj');tap(p,'icol:5');shot(p,'icon');tap(p,'iconok')
    tap(p,'paddbot');p.click('[data-a^="pbot:"]');p.fill('#bn','Tilly');tap(p,'blvl:hard') if p.query_selector('[data-a="blvl:hard"]') else None;tap(p,'bsave');tap(p,'psetup');shot(p,'psetup');assert not p.query_selector('.rvs');tap(p,'setupdone');p.reload();tap(p,'friends');tap(p,'pass');v=[e.input_value() for e in p.query_selector_all('[data-pn]')];assert v==['Sam','Jo'] and 'Tilly' in p.inner_text('.seats') and 'JJ' in p.inner_text('.seats'),v
    for w,h in((320,568),(700,390),(390,700)):p.set_viewport_size({'width':w,'height':h});p.wait_for_timeout(100);shot(p,f'pset-{w}');assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errs,errs;print('ok  names, icons, bot, remembered',flush=True);p.context.close()
def offline(b): # installed by one visit, then no server and no network at all
    import http.server,functools,threading
    D=tempfile.mkdtemp();[shutil.copy(f'{ROOT}/{f}',D) for f in('sw.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png')];shutil.copy(os.environ.get('DIST',ROOT+'/dist')+'/index.html',D)
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',9020),functools.partial(F.H,directory=D));threading.Thread(target=srv.serve_forever,daemon=True).start()
    p=new(b,'http://127.0.0.1:9020/');p.wait_for_function("navigator.serviceWorker.controller");p.wait_for_function("caches.open('whizzes-1').then(c=>c.keys()).then(k=>k.length===6)");srv.shutdown();srv.server_close();p.context.set_offline(True);errs.clear()
    p.reload();tap(p,'friends');shot(p,'offline-friends');setup(p,['Hailey','Sam','Jo'],cfg=dict(rounds=5));tap(p,'pstart');c=go(p,[],reload=True);errs[:]=[e for e in errs if 'ERR_INTERNET' not in e and 'Failed to load' not in e];check(p,[],c,'offline');p.context.close();shutil.rmtree(D)
def essence(b): # the essence, the neighbors and the helpers
    base=dict(rounds=5,events=True,tubes=True,essence=True,helpers=True)
    full(b,'ess',['Hailey','Sam','Jo'],bots=1,cfg=base,shots='ess',reload=True,sizes=True)
    full(b,'essstep',['Hailey','Sam'],cfg=dict(base,tubes=False,twists=dict(together=True,rich=True)),shots='essstep',reload=True,sizes=True)
ALL=dict(essence=essence,names=names,lock=lock,two=two,three=three,five=five,bot=bot,sets=sets,together=together,cards=cards,offline=offline)
if __name__=='__main__':
    try:
        with sync_playwright() as pw:
            b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
            for n in sys.argv[1:] or ALL:ALL[n](b)
    finally:F.sig.kill()
