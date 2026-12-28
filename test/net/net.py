# Real browser pages playing over src/peernet.js and a local PeerJS server.  python3 test/net/net.py [scenario ...]
import sys,os,subprocess,threading,time,json,http.server,functools,tempfile,signal,random
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));OUT=tempfile.mkdtemp(prefix='whizzes-net-')
WEB=int(os.environ.get('WEB',8461));SIG=WEB+1;CLOUD=os.environ.get('CLOUD')
subprocess.run([ROOT+'/node_modules/.bin/esbuild',ROOT+'/test/net/page.js','--bundle','--format=iife','--outfile='+OUT+'/page.js','--log-level=warning'],check=True)
open(OUT+'/index.html','w').write('<!DOCTYPE html><meta charset=utf-8><title>net test</title><script src=page.js></script>')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',WEB),functools.partial(H,directory=OUT));threading.Thread(target=srv.serve_forever,daemon=True).start()
sig=None
def signal_up():
    global sig;sig=subprocess.Popen(['node',ROOT+'/node_modules/peer/dist/bin/peerjs.js','--host','127.0.0.1','--port',str(SIG)],stdout=subprocess.DEVNULL,stderr=subprocess.STDOUT);time.sleep(1.2)
def signal_down():
    global sig
    if sig:sig.kill();sig.wait();sig=None
class Table:
    def __init__(s,b,n,cfg=None,bots=0,**q):
        s.b=b;s.q=q;s.pages=[];s.errs=[]
        for i in range(n):s.add('P%d'%i)
        p=s.pages[0];s.js(p,"([c,b])=>{T.R.create(c);T.R.bots=b;}",[{**dict(rounds=9,books=dict(g=1,b=1,r=1,y=1,p=1),tubes=True,events=True,twists={}),**(cfg or {})},[dict(name='Bot%d'%k,bot='typical') for k in range(bots)]])
        s.wait(p,"T.R.isHost&&T.R.handle.up",20);s.code=s.js(p,"T.R.code");t=time.time()
        for g in s.pages[1:]:s.js(g,"c=>T.R.join(c)",s.code)
        s.wait(p,f"T.R.lobby.length==={n}",40);print(f'   {n} pages in the room after {time.time()-t:.1f}s')
        s.js(p,"T.R.start()")
        for g in s.pages:s.wait(g,"T.R.X&&T.R.seat>=0",15)
    def add(s,name,**q):
        c=s.b.new_context();p=c.new_page();p.on('pageerror',lambda e:s.errs.append(str(e)));z={'name':name,'port':SIG,**s.q,**q}
        if CLOUD:z['cloud']=1
        p.goto(f'http://127.0.0.1:{WEB}/?'+'&'.join(f'{k}={v}' for k,v in z.items()));s.pages.append(p);return p
    def js(s,p,f,a=None):return p.evaluate(f,a)
    def wait(s,p,f,t=30):
        try:p.wait_for_function(f,timeout=t*1000,polling=50)
        except Exception as e:raise AssertionError(f'waited {t}s for {f}: '+json.dumps(s.sums())+' '+json.dumps([s.js(q,"T.log.slice(-12)") for q in s.pages if not q.is_closed()])) from None
    def live(s):return [p for p in s.pages if not p.is_closed()]
    def sums(s):return [s.js(p,"T.sum()") for p in s.live()]
    def hosts(s):return [p for p in s.live() if s.js(p,"T.R.isHost")]
    def finish(s,t=240):
        t0=time.time()
        for p in s.live():s.wait(p,"T.R.X&&T.R.X.g.phase==='over'",t)
        for _ in range(40):
            x=[s.js(p,"JSON.stringify(T.R.X)") for p in s.live()]
            if len(set(x))==1 and len(s.hosts())==1:break
            time.sleep(.5)
        else:raise AssertionError('pages disagree '+json.dumps(s.sums()))
        assert not s.errs,s.errs
        for z in s.sums():assert not z['err'],z
        assert not any(z['back'] for z in s.sums()),('state went backwards',s.sums())
        print(f'   game over after {time.time()-t0:.0f}s, all {len(s.live())} agree',[(z['mode'],z['e'],z['v'],'closes',z['closes'],z['bytes']) for z in s.sums()])
    def shut(s):
        for p in s.live():p.context.close()
def full2(b):
    T=Table(b,2);T.finish();T.shut()
def full4(b):
    T=Table(b,4);T.finish();T.shut()
ALL={k:v for k,v in list(globals().items()) if callable(v) and getattr(v,'__module__',None)=='__main__' and k in('full2','full4')}
def main():
    names=sys.argv[1:] or list(ALL);bad=0
    with sync_playwright() as p:
        for n in names:
            if not CLOUD:signal_down();signal_up()
            b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-features=WebRtcHideLocalIpsWithMdns,SpareRendererForSitePerProcess'])
            print('--',n,flush=True);t=time.time()
            try:ALL[n](b);print(f'   ok {time.time()-t:.0f}s',flush=True)
            except Exception as e:bad+=1;print('   FAILED',str(e)[:3500],flush=True)
            b.close()
    signal_down();print('failed',bad);sys.exit(bad>0)
if __name__=='__main__':main()
