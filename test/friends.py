# The real app, several phones, one local signalling server.  python3 test/friends.py [phones]
import sys,os,subprocess,threading,time,http.server,functools
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));NET=os.environ.get('PEER',ROOT);WEB=int(os.environ.get('WEB',8571));SIG=WEB+1;OUT='/tmp/fr';os.makedirs(OUT,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',WEB),functools.partial(H,directory=os.environ.get('DIST',ROOT+'/dist')));threading.Thread(target=srv.serve_forever,daemon=True).start()
PUB=os.environ.get('PUB') # PUB=1: a server that behaves like the public one
sig=subprocess.Popen(['node',ROOT+'/test/pubserver.mjs',str(SIG)] if PUB else ['node',NET+'/node_modules/peer/dist/bin/peerjs.js','--host','127.0.0.1','--port',str(SIG)],stdout=open('/tmp/pub.log','w'),stderr=subprocess.STDOUT);time.sleep(1.5)
errs=[];URL=f'http://127.0.0.1:{WEB}/?sig={SIG}'+('&pub=1' if PUB else '')
def phone(b,name,w=390,h=700,url=URL):
    c=b.new_context(viewport={'width':w,'height':h},has_touch=True);p=c.new_page();p.on('pageerror',lambda e:errs.append(name+': '+str(e)));p.on('console',lambda m:errs.append(name+': '+m.text) if m.type=='error' and 'vibrate' not in m.text and 'favicon' not in m.text and '404' not in m.text else None)
    p.goto(url);p.evaluate("localStorage.setItem('whizzes.set',JSON.stringify({motion:'calm',sound:false,check:false}))")
    if os.environ.get('CFG'):p.evaluate("c=>localStorage.setItem('whizzes.cfg',c)",os.environ['CFG'])
    p.goto('about:blank');p.goto(url);p.nm=name;return p
HS=[]
def tap(p,a,t=8000):p.click(f'[data-a="{a}"]',timeout=t)
def shot(p,n):p.screenshot(path=f'{OUT}/{n}.png')
ST="()=>{const s=__whizz.S(),g=s.g;return g?{scr:s.screen,ph:g.phase,r:g.round,me:s.net?__whizz.F.room.seat:0,host:!!__whizz.F.room?.isHost,ids:__whizz.F.room?.X?.host,v:__whizz.F.room?.X?.v}:{scr:s.screen}}"
def step(p,sh=None):
    try:return step1(p)
    except Exception as e:
        if 'not attached' in str(e) or 'Execution context' in str(e):return None # the screen changed under the tap
        raise
def step1(p):
    # one tap a person could make, or nothing
    for sel in ['.sheet [data-a=begin]','.sheet footer [data-a=roll]','.sheet [data-a=dice]','.sheet [data-a=seen]','.sheet footer .b.go','.sheet .two button:nth-child(2)','.sheet [data-a^="ans:"]','[data-a=buy]','[data-a=gems]']:
        e=p.query_selector(sel)
        if e and e.is_visible() and e.is_enabled():
            if sel=='[data-a=buy]':
                j=p.query_selector('.jar:not(.dim):not(.shut):not(.in)')
                if j and not p.query_selector('.jar.in'):
                    j.click(timeout=2000);p.wait_for_timeout(320);a=p.query_selector('.buy .b.go')
                    if a:a.click(timeout=2000)
                    else:tap(p,'close')
                    return'put'
            try:e.click(timeout=1500)
            except Exception:pass
            return sel
    for q in ('[data-a^="hiredo:"]','[data-a=hspower]','.hbtn[data-a^="hire:"]'):
        e=p.query_selector(q)
        if e and e.is_visible():
            HS.append(q);p.wait_for_timeout(310);e.click(timeout=1500);return q
    f=p.evaluate("()=>{const s=__whizz.S(),g=s.g;if(!g||s.screen!=='game'||g.phase!=='draw')return null;const m=g.players[__whizz.F.room?.seat??0];return m.st==='draw'&&!m.asks.length&&!m.ready?__whizz.E.fizzleChance(g,m):null}")
    if f is None:return None
    try:tap(p,'stop' if f>.25 else 'draw',900)
    except Exception:pass
    return'draw'
def play(ps,until,limit=240,shots=False):
    t=time.time();seen=set();same=0
    while time.time()-t<limit:
        S=[p.evaluate(ST) for p in ps]
        if until(S):return S
        for p in ps:step(p)
        if shots and S[0].get('ph') and (S[0]['ph'],S[0]['r']>1) not in seen:seen.add((S[0]['ph'],S[0]['r']>1));[shot(p,f"{i}-{S[0]['ph']}-{S[0]['r']}") for i,p in enumerate(ps[:2])]
        ps[0].wait_for_timeout(60)
    for i,p in enumerate(ps):shot(p,f'stuck{i}')
    raise SystemExit(f'STUCK {S} {errs}')
def room(b,n):
    h=phone(b,'Hailey');shot(h,'home');tap(h,'friends');h.fill('#nm','Hailey');shot(h,'friends');tap(h,'newroom');h.wait_for_selector('.seats li',timeout=15000);code=h.evaluate("__whizz.F.room.code");ps=[h]
    for k in range(1,n):
        nm=['Sam','Jo','Alex','Max'][k-1];p=phone(b,nm,url=URL+('#'+code if k==2 else ''))
        if k!=2:tap(p,'friends')
        p.fill('#nm',nm)
        if k!=2:p.fill('#cd',code.lower())
        tap(p,'joinroom');p.wait_for_selector('.seats li',timeout=20000);ps.append(p)
    h.wait_for_function(f"__whizz.F.room.lobby.length==={n}",timeout=15000);return code,ps
if __name__=='__main__':
    n=int(sys.argv[1]) if len(sys.argv)>1 else 2
    try:
        with sync_playwright() as pw:
            b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-features=WebRtcHideLocalIpsWithMdns']);t=time.time()
            code,ps=room(b,n);tap(ps[0],'badd');ps[0].wait_for_timeout(300);[shot(p,f'lobby{i}') for i,p in enumerate(ps[:2])];print('room',code,'ready in',round(time.time()-t,1),'s')
            tap(ps[0],'netstart');play(ps,lambda S:all(s.get('scr')=='game' for s in S));print('started',[p.evaluate(ST) for p in ps])
            play(ps,lambda S:S[0].get('r',0)>=2 and S[0]['ph']=='draw',shots=True);print('round 2 reached',round(time.time()-t),'s')
            for p in ps:p.reload()
            play(ps,lambda S:all(s.get('scr')=='game' for s in S),30);print('everyone refreshed at once: back in the game')
            
            for i in (0,1):
                for _ in range(60):
                    if ps[i].query_selector('[data-a=menu]') and not ps[i].query_selector('.veil'):break
                    step(ps[i]);ps[i].wait_for_timeout(80)
                try:tap(ps[i],'menu',2500);ps[i].wait_for_timeout(400);shot(ps[i],f'menu{i}');ps[i].click('.sheet .close',timeout=2500)
                except Exception as e:print('menu skipped')
            S=play(ps,lambda S:all(s.get('ph')=='over' for s in S),400,shots=True);print('game over on every phone',round(time.time()-t),'s',S)
            print('scores agree',len({p.evaluate("JSON.stringify(__whizz.S().g.players.map(p=>p.pts))") for p in ps})==1);print('errors',errs,'essence taps',len(HS))
    finally:sig.kill()
