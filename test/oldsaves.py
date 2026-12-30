# Games and settings saved by every earlier version since 0.9.0 (pages taken from git history) must open in this one and play on.
#   python3 test/oldsaves.py [saves per version] [version ...]
import sys,os,re,subprocess,http.server,threading,json
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));N=int((sys.argv+['6'])[1]);PORT=int(os.environ.get('WEB',8571));errs=[];bad=[];ONLY=sys.argv[2:]
git=lambda *a:subprocess.run(['git','-C',ROOT,*a],capture_output=True,text=True).stdout
PAGES={'/new.html':open(ROOT+'/dist/index.html').read()};VERS=[]
for c in git('log','--first-parent','--format=%h','--','dist/index.html').split():
    m=re.search(r"VERSION='([\d.]+)'",git('show',c+':src/ui.js'))
    if m and m[1].startswith(('0.9','1.')) and m[1] not in VERS:VERS.append(m[1]);PAGES[f'/{m[1]}.html']=git('show',c+':dist/index.html')
class H(http.server.BaseHTTPRequestHandler):
    def log_message(s,*a):pass
    def do_GET(s):
        b=PAGES.get(s.path.split('?')[0]);s.send_response(200 if b else 404);s.send_header('content-type','text/html; charset=utf-8');s.end_headers();s.wfile.write((b or '').encode())
threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1',PORT),H).serve_forever,daemon=True).start()
PLAY=r'''([seed,moves,end])=>{const E=__whizz.E,g=__whizz.S().g;let z=seed+7;const R=n=>{z=(z*48271)%2147483647;return z%n;},pick=a=>a[R(a.length)];
 const val={event:q=>pick(q.opts),peek:()=>null,putback:()=>true,flip:()=>false,aside:q=>q.chips.map(()=>pick(['pot','keep'])),fizzle:()=>pick(['points','shop']),start:()=>pick(['pot','tube']),pick:q=>pick(q.opts),boost:()=>1,trade:()=>0,prize:()=>'start',upgrade:()=>null,next:q=>pick(q.opts),pay:()=>true,back:()=>null,hold:()=>0,spend:()=>[]};
 for(let k=0;k<moves&&g.phase!=='over';k++){const w=E.waitingOn(g);if(!w.length)return['STUCK',g.round,JSON.stringify({ph:g.phase,ev:g.event,step:g.step,ps:g.players.map(p=>({st:p.st,ready:p.ready,asks:p.asks,cart:p.cart,rd:p.rdone,mode:p.mode,bag:p.bag.length,hold:p.hold}))})];const i=pick(w),p=g.players[i],q=p.asks[0];let a;if(q)a={t:'answer',id:q.id,v:val[q.k](q)};else if(g.phase==='shop'){const o=E.shopList(g).filter(x=>x.open&&x.left&&x.price<=p.coins);a={t:'buy',cart:o.length?[pick(o).c]:[]};}else if(g.phase==='gems'){const m=E.gemMoves(g,p);a={t:'gems',plan:m.length?[pick(m)]:[]};}else a={t:p.bag.length&&(p.pot.length<2||E.fizzleChance(g,p)<.3)?'draw':'stop'};const r=E.act(g,i,a);if(!r.ok&&r.err!=='Sold out')throw Error(JSON.stringify([a,r,q]));}
 if(!end){const need=['shop','gems','over'].includes(g.phase)?g.round:g.round-1,late=R(2)&&need>0;localStorage.setItem('whizzes.save',JSON.stringify({g,intro:late?g.round-1:g.round,res:late?need-1:need,t:Date.now(),ver:'old'}));}return[g.phase,g.round,JSON.stringify(g.players.map(p=>[p.pts,p.rubies,p.bag.length]))];}'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);cur='';pg=b.new_page(viewport={'width':390,'height':700});pg.on('pageerror',lambda e:errs.append((cur,str(e))));U=f'http://127.0.0.1:{PORT}/'
    for v in ONLY or VERS:
        ph=set()
        for i in range(N):
            cur=f'{v} #{i}';pg.goto(U+v+'.html');pg.evaluate("i=>{const s=__whizz.S();s.screen='home';s.g=null;localStorage.clear();localStorage.setItem('whizzes.set',JSON.stringify({sound:false,motion:'off',theme:['day','night','sea'][i%3]}));localStorage.setItem('whizzes.cfg',JSON.stringify({n:1+i%3,rounds:5,books:{g:1+i%4,b:1+(i+1)%4,r:1+(i+2)%4,y:1+(i+3)%4,p:1+i%4},tubes:i%2===0,events:true,twists:i%4===3?{hidden:true,finale:true}:{}}))}",i);pg.reload()
            pg.click('[data-a=setup]');pg.wait_for_timeout(330);pg.click('[data-a=start]');pg.wait_for_timeout(30);was=pg.evaluate(PLAY,[i*31+1,[3,25,60,95,130,900][i%6]+i,False]);ph.add(was[0])
            if was[0]=='STUCK':print(cur,'old version stuck',was);continue
            pg.evaluate("window.__whizz.S().screen='gone';window.__whizz.S().g=null");pg.goto(U+'new.html');pg.wait_for_timeout(60)
            if was[0]=='over':
                if not pg.query_selector('[data-a=resume]'):bad.append((cur,'no Continue'));continue
                pg.click('[data-a=resume]');pg.wait_for_timeout(60)
            now=pg.evaluate("()=>{const g=__whizz.S().g;return g&&[g.phase,g.round,JSON.stringify(g.players.map(p=>[p.pts,p.rubies,p.bag.length]))]}")
            if not now:bad.append((cur,'dropped',was,pg.inner_text('#toast')));continue
            if now[1]<was[1]:bad.append((cur,'changed',was,now))
            for _ in range(14): # read every screen that is waiting
                x=pg.evaluate("()=>{const t=document.querySelector('#app').innerText;if(/undefined|NaN|null/.test(t))return t.slice(0,200);for(const a of['roll','dice','seen','begin']){const e=document.querySelector(`.sheet [data-a=${a}]`);if(e){e.click();break;}}}")
                if x:bad.append((cur,'broken words',x));break
                pg.wait_for_timeout(25)
            end=pg.evaluate(PLAY,[i,3000,True])
            if end[0]=='STUCK':bad.append((cur,'stuck',end));continue
            pg.evaluate("()=>{const s=__whizz.S();s.sheet={k:'msg',t:'',d:''};document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))}")
            for _ in range(30):
                if pg.query_selector('.over'):break
                pg.evaluate("()=>{for(const a of['roll','dice','seen']){const e=document.querySelector(`.sheet [data-a=${a}]`);if(e){e.click();break;}}}");pg.wait_for_timeout(40)
            if not pg.query_selector('.over'):bad.append((cur,'did not reach the end',pg.inner_text('#app')[:150]))
        print(v,'saved in',sorted(ph),flush=True)
    b.close()
print('versions',len(VERS),'bad',len(bad));[print('  ',x) for x in bad[:12]];print('errors',errs[:5]);sys.exit(bool(bad or errs or not VERS))
