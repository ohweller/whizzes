# How fast a phone feels: 5 players, processor slowed 4 times.  PEER=<dir with peer> WEB=8791 python3 test/perf.py [limits]
# Then the screens, held to limits that count work (elements, moving things, page size), so a busy computer cannot fail them.
# "limits" runs only that part, in about a minute.
from sweep import *
import statistics as st
LAYER="()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)))"
import gzip
STAGE="""()=>{window.R=a=>{const b=document.createElement('button');b.dataset.a=a;document.body.append(b);b.click();b.remove()};
 window.stand=n=>{const S=__whizz.S(),g=S.g;g.phase='draw';g.event=null;S.intro=g.round;S.res=S.dice=g.round-1;S.sheet=S.anim=null;g.players.forEach((p,i)=>{p.asks=[];p.boom=false;p.st=i?'out':'draw';p.pos=i?Math.max(0,n-1-i*2):n-1;p.pot=i?[]:['o1','g1','b2'].map((c,k)=>({c,at:Math.max(0,n-5+k*2),from:0}))});R('motion:full')};
 window.stage=k=>{const S=__whizz.S(),g=S.g;S.sheet=S.anim=null;g.phase='shop';S.intro=g.round;S.di=0;S.cart=[];S.res=g.round-(k==='shop'?0:1);S.dice=g.round-(k==='shop'||k==='results'?0:1);g.players.forEach((p,i)=>{p.asks=[];p.st='out';p.boom=false;p.pos=20-i*3;p.pot=[{c:'k1',at:12,from:10},{c:'g1',at:15,from:12}];p.coins=20;p.cart=null;p.rolled=0;p.rep=[{k:'black',pts:1},{k:'green',ruby:1},{k:'score',pts:5}];if(!i&&k==='die')p.rep.unshift({k:'die',f:'pt2'})});R('motion:full')}}"""
# elements, counting what each <use> copies; and things that never stop moving
COUNT="()=>{const n=e=>{let t=1;if(e.localName==='use'){const s=document.querySelector(e.getAttribute('href'));if(s)t+=n(s)}for(const c of e.children)t+=n(c);return t};return[[...document.body.children].filter(e=>!e.querySelector('defs #p-w')).reduce((a,e)=>a+n(e),0),document.getAnimations().filter(a=>a.playState==='running'&&a.effect.getTiming().iterations===Infinity).length]}"
#        most elements, most endless movements. About a fifth above what they were when set.
LIMITS={'home':(300,3),'road 1':(760,1),'road 13':(1120,5),'road 29':(850,1),'road 45':(710,0),'road 53':(520,5),'scores':(640,0),'settings':(1400,0),'steps':(1080,0),'die':(1060,1),'results':(1000,0),'shop':(330,0)}
def limits(b):
    raw=open(os.environ.get('DIST',ROOT+'/dist')+'/index.html','rb').read();bad=[];say=lambda k,v,m:(print(f'      {k:34}{v:>8}  limit {m}'),v>m and bad.append(k))
    print('screens, against their limits:');say('page size, KB',len(raw)//1000,560);say('page size zipped, KB',len(gzip.compress(raw))//1000,220)
    p=phone(b,'Solo');p.evaluate("localStorage.setItem('whizzes.set',JSON.stringify({motion:'full',sound:false,check:false}))");p.reload();p.evaluate(STAGE)
    def see(k,js=None):
        if js:p.evaluate(js)
        p.wait_for_timeout(2700);n,a=p.evaluate(COUNT);say(k+': elements',n,LIMITS[k][0]);say(k+': endless movements',a,LIMITS[k][1])
    see('home');tap(p,'setup');tap(p,'start')
    for n in(1,13,29,45,53):see(f'road {n}',f'stand({n})')
    see('scores',"R('menu')");see('settings',"R('settings')")
    for k in('steps','die','results','shop'):see(k,f"stage('{k}')")
    # along the whole road: how much is put in, taken out and rewritten while the pin moves
    p.evaluate('stand(1)');p.wait_for_timeout(900)
    w=p.evaluate("async()=>{const o={put:0,inside:0};const m=new MutationObserver(L=>{for(const r of L)for(const e of r.addedNodes)o[r.target.id==='road'?'put':'inside']++});m.observe(document.querySelector('#road'),{childList:true,subtree:true});for(let n=5;n<=53;n+=4){stand(n);await new Promise(r=>setTimeout(r,950))}m.disconnect();const k=[...document.querySelectorAll('#road>g')].map(e=>e.k);return[o.put,o.inside,k.length-new Set(k).size]}")
    say('whole road: things put on it',w[0],260);say('whole road: parts redrawn',w[1],900);say('whole road: doubles',w[2],0)
    if bad:raise SystemExit('OVER THE LIMIT: '+', '.join(bad))
with sync_playwright() as pw:
    try:
        if 'limits' in sys.argv:limits(pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']));raise SystemExit(print('errors',errs))
        b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-features=WebRtcHideLocalIpsWithMdns','--js-flags=--expose-gc'])
        h,c=new(b,h=780);[tap(h,'badd') for _ in range(3)];g=join(b,c,'Sam');begin([h,g]);h.evaluate("__whizz.F.room.runBots=()=>{}")
        for _ in range(12):
            if not h.query_selector('.sheet'):break
            step(h);h.wait_for_timeout(400)
        h.wait_for_timeout(1500);cdp=h.context.new_cdp_session(h);cdp.send('Performance.enable');cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
        M=lambda:{m['name']:m['value'] for m in cdp.send('Performance.getMetrics')['metrics']}
        def cost(js,n=1):
            a=M();r=h.evaluate(js);z=M();print('     ',{k:round((z[k]-a[k])*1000/n,1) for k in('TaskDuration','ScriptDuration','RecalcStyleDuration','LayoutDuration')},'ms each');return r
        print('one update from another phone:');cost("async()=>{const r=__whizz.F.room;for(let i=0;i<30;i++){const q=r.X.g.players[(r.seat+1)%5];q.pos=6+i%5;q.pts=i%7;r.change();await new Promise(f=>requestAnimationFrame(f))}}",30)
        hops=[]
        print('a hop of 4 spaces (per frame):')
        for k in range(3):
            r=cost("""async()=>{const r=__whizz.F.room,p=r.X.g.players[r.seat];p.pos=(p.pos+4)%44;r.change();const f=[];let a=performance.now(),e=a+850;while(a<e){await new Promise(q=>requestAnimationFrame(q));const n=performance.now();f.push(n-a);a=n}return f}""");hops+=r
        print('      frames in 0.85 s:',len(hops)//3,' middle gap',round(st.median(hops),1),' worst',round(max(hops),1),'ms')
        taps=[]
        for a in ('menu','close')*4:
            h.wait_for_timeout(350);taps.append(h.evaluate("async a=>{const t=performance.now();document.querySelector(`[data-a=\"${a}\"]`).click();await new Promise(r=>requestAnimationFrame(()=>setTimeout(r)));return performance.now()-t}",a))
        print('tap to picture, Scores:',round(st.median(taps)),'worst',round(max(taps)),'ms')
        d=[]
        for _ in range(4):
            h.evaluate("()=>{const p=__whizz.S().g.players[0];p.st='draw';p.asks=[];p.boom=false;p.pos=3;p.pot=[];__whizz.F.room.change()}");h.wait_for_timeout(1500)
            d.append(h.evaluate("async()=>{const t=performance.now();document.querySelector('[data-a=draw]').click();const a=performance.now();await new Promise(r=>requestAnimationFrame(()=>setTimeout(r)));const b=performance.now();while(__whizz.S().anim?.k!=='chip'&&performance.now()-t<3000)await new Promise(r=>requestAnimationFrame(r));return[a-t,b-t,performance.now()-t].map(Math.round)}"));h.wait_for_timeout(1500)
        print('draw tap [handler, first picture, chip shown]:',d)
        cost("()=>{const r=__whizz.F.room,o=r.on;r.on=()=>{};for(let i=0;i<20;i++)r.castX();r.on=o}",20);print('      ^ saving and sending one move, without drawing')
        cdp.send('Emulation.setCPUThrottlingRate',{'rate':1});mem=[];size=[]
        for k in range(5):
            end(h);size.append(h.evaluate("JSON.stringify(__whizz.F.room.X).length"));h.evaluate("__whizz.F.room.start(__whizz.S().g.cfg)")
            h.evaluate("async()=>{for(let i=0;i<150;i++){__whizz.F.room.castX();if(i%5==0)await new Promise(r=>requestAnimationFrame(r))}}");h.wait_for_timeout(300);h.evaluate("gc()");m=M();mem.append((round(m['JSHeapUsedSize']/1e6,1),int(m['Nodes']),int(m['JSEventListeners'])))
        print('memory MB, nodes, listeners after each of 5 games:',mem);print('message size, end of game:',size);limits(b);print('errors',errs)
    finally:sig.kill()
