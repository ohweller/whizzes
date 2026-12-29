# Installing, playing offline and updating, on the real built page.  python3 test/offline.py   (build first)
import os,re,shutil,subprocess,tempfile,threading,time,http.server,functools
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));WEB=8671;SIG=WEB+1;OUT='/tmp/off';os.makedirs(OUT,exist_ok=True)
TOP=tempfile.mkdtemp();D=TOP+'/whizzes';os.mkdir(D);PAGE=open(ROOT+'/dist/index.html').read();VER=re.search(r"VERSION='([\d.]+)'",open(ROOT+'/src/ui.js').read())[1]
for f in ['sw.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png']:shutil.copy(f'{ROOT}/{f}',D)
def deploy(build,ver=VER):
    h=re.sub(r'(<meta name="build" content=")\w+',r'\g<1>'+build,PAGE);assert VER in h;open(D+'/index.html','w').write(h.replace('"'+VER+'"','"'+ver+'"').replace('`'+VER+'`','`'+ver+'`'))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def end_headers(s):s.send_header('Cache-Control','max-age=600');super().end_headers() # like GitHub Pages
class Srv(http.server.ThreadingHTTPServer):allow_reuse_address=True;daemon_threads=True
srv=Srv(('127.0.0.1',WEB),functools.partial(H,directory=TOP));threading.Thread(target=srv.serve_forever,daemon=True).start()
sig=subprocess.Popen(['node',ROOT+'/node_modules/peer/dist/bin/peerjs.js','--host','127.0.0.1','--port',str(SIG)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
U=f'http://127.0.0.1:{WEB}/whizzes/';errs=[]
B="document.querySelector('meta[name=build]').content"
def phone(b,url=U,**k):
    c=b.new_context(viewport={'width':390,'height':700},has_touch=True,**k);p=c.new_page();p.on('pageerror',lambda e:errs.append(str(e)));p.goto(url);return p
def build(p,n,t=8000):p.wait_for_function(f"{B}==='{n}'",timeout=t)
def tap(p,a):p.click(f'[data-a="{a}"]',timeout=5000)
def seen(p):p.evaluate("()=>document.dispatchEvent(new Event('visibilitychange'))")
def wait(p,ms=15500):p.wait_for_timeout(ms) # checks are at least 15 s apart
NOEV="()=>localStorage.setItem('whizzes.cfg',JSON.stringify({events:false}))" # some event cards ask first
def ok(t):print('ok ',t,flush=True)
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-features=WebRtcHideLocalIpsWithMdns'])
        deploy('aaa1');p=phone(b);p.wait_for_function("navigator.serviceWorker.controller",timeout=9000)
        p.wait_for_function("caches.open('whizzes-1').then(c=>c.keys()).then(k=>k.length===6)")
        m=p.context.new_cdp_session(p).send('Page.getAppManifest');assert not m['errors'] and m['url'].endswith('/whizzes/manifest.webmanifest'),m
        p.screenshot(path=OUT+'/home.png');ok('first visit: worker running, 6 files kept, manifest clean')
        srv.shutdown();srv.server_close();p.context.set_offline(True);p.reload();tap(p,'setup');tap(p,'start');p.wait_for_function("__whizz.S().g");g=p.evaluate("__whizz.S().g.gid")
        p.reload();assert p.evaluate("__whizz.S().g.gid")==g;p.goto(U+'index.html');assert p.evaluate("__whizz.S().g.gid")==g;ok('offline: opens, starts a game and brings it back')
        p.evaluate("localStorage.removeItem('whizzes.save')");p.goto(U+'?x=1');p.goto(U);p.wait_for_timeout(200)
        if p.evaluate("__whizz.S().screen")!='home':p.evaluate("()=>{__whizz.S().screen='home';__whizz.S().g=null;localStorage.removeItem('whizzes.save')}");p.goto(U)
        tap(p,'tips');p.wait_for_timeout(200);p.screenshot(path=OUT+'/tips.png');p.goto(U);tap(p,'friends');p.wait_for_selector('.nonet');p.screenshot(path=OUT+'/friends.png')
        p.fill('#nm','Hailey');tap(p,'newroom');p.wait_for_timeout(300);assert re.search('needs? (the internet|it)',p.inner_text('body')),p.inner_text('body');ok('offline: tips open, friends says it needs the internet');p.goto(U)
        srv=Srv(('127.0.0.1',WEB),functools.partial(H,directory=TOP));threading.Thread(target=srv.serve_forever,daemon=True).start()
        deploy('bbb2');p.context.set_offline(False);p.reload();build(p,'bbb2');ok('back online: a plain open gets the newest');wait(p)
        deploy('ccc3');seen(p);build(p,'ccc3');assert p.evaluate("__whizz.S().screen")=='home' and p.url==U,p.url;ok('update on the home screen: refreshed by itself, address tidy');
        p.evaluate(NOEV);p.reload();tap(p,'setup');tap(p,'start');g=p.evaluate("__whizz.S().g.gid");p.wait_for_timeout(700);tap(p,'begin');wait(p)
        deploy('ddd4');seen(p);p.wait_for_selector('#fresh');p.wait_for_timeout(1200);assert p.evaluate(B)=='ccc3';p.screenshot(path=OUT+'/pill.png');ok('update mid-game: only the button')
        p.click('#fresh');build(p,'ddd4');assert p.evaluate("__whizz.S().g.gid")==g;ok('tapped it: new version, same game')
        wait(p);deploy('eee5');seen(p);p.wait_for_selector('#fresh');tap(p,'menu');tap(p,'home');y=p.query_selector('[data-a=leaveyes]');y and y.click();build(p,'eee5');p.wait_for_timeout(300);assert p.evaluate("__whizz.S().screen")=='home' and p.query_selector('[data-a=resume]');ok('ignored it, then went home: refreshed and stayed home, Continue is there')
        p.context.close()
        # a clash: the guest has the old version, the host the new one
        S=f'{U}?sig={SIG}';set1="n=>localStorage.setItem('whizzes.set',JSON.stringify({name:n,motion:'off',sound:false}))"
        deploy('old1','0.1.0');q=phone(b,S);q.evaluate(set1,'Sam');q.reload();q.wait_for_timeout(1500) # its first look for a new version comes just after the page is drawn
        deploy('new2','0.2.0');h=phone(b,S);h.evaluate(set1,'Hailey');h.reload();tap(h,'friends');tap(h,'newroom');h.wait_for_selector('.seats li',timeout=15000);code=h.evaluate("__whizz.F.room.code")
        tap(q,'friends');q.fill('#cd',code);tap(q,'joinroom');q.wait_for_selector('[data-a=freshen]',timeout=20000);assert q.evaluate(B)=='old1';q.wait_for_timeout(300);q.screenshot(path=OUT+'/clash.png')
        tap(q,'freshen');build(q,'new2');h.wait_for_function("__whizz.F.room.lobby.length===2",timeout=20000);ok('clash, guest behind: Refresh now fetched the new one and went back into the room')
        q.context.close()
        # the other way round: the host is behind, so the host gets the button
        deploy('new3','0.3.0');q=phone(b,S);q.evaluate(set1,'Jo');q.reload();tap(q,'friends');q.fill('#cd',code);tap(q,'joinroom');q.wait_for_selector('[data-a=freshen]',timeout=20000);assert 'older' in q.inner_text('.sheet')
        h.wait_for_selector('#fresh');h.screenshot(path=OUT+'/hostpill.png');h.click('#fresh');build(h,'new3');h.wait_for_function("__whizz.F.room?.isHost&&__whizz.F.room.lobby.length",timeout=20000)
        tap(q,'freshen');h.wait_for_function("__whizz.F.room.lobby.length===2",timeout=25000);ok('clash, host behind: host got the button, kept the room, friend joined')
        q.context.close();h.context.close()
        # stale server: ask says new, the page that comes back is still old
        deploy('sss1');p=phone(b,service_workers='block');n=[0];p.on('load',lambda _:n.__setitem__(0,n[0]+1));new=open(D+'/index.html').read().replace('sss1','sss2')
        p.context.route('**/whizzes/*',lambda r:r.fulfill(body=new,content_type='text/html') if r.request.resource_type=='fetch' else r.continue_());wait(p);seen(p);p.wait_for_selector('#fresh',timeout=9000);p.wait_for_timeout(2500);assert n[0]<=1,n;ok('stale server: one try, then the button, no loop');p.context.close()
        # a single file, and a locked frame
        for name,go in [('file',lambda p:p.goto('file://'+ROOT+'/dist/index.html')),('frame',lambda p:p.set_content(f'<iframe sandbox="allow-scripts" style="width:380px;height:680px" src="{U}"></iframe>'))]:
            c=b.new_context(viewport={'width':390,'height':700});p=c.new_page();bad=[];p.on('pageerror',lambda e:bad.append(str(e)));p.on('console',lambda m:bad.append(m.text) if m.type in('error','warning') else None);go(p);f=p.frames[-1]
            f.click('[data-a=setup]');f.click('[data-a=start]');f.wait_for_function("__whizz.S().g");p.wait_for_timeout(500);assert not bad,(name,bad);c.close();ok(name+': plays, nothing complains')
        print('errors',errs);assert not errs;b.close()
finally:sig.kill();shutil.rmtree(TOP)
