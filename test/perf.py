# How fast a phone feels: 5 players, processor slowed 4 times.  PEER=<dir with peer> WEB=8791 python3 test/perf.py
from sweep import *
import statistics as st
LAYER="()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)))"
with sync_playwright() as pw:
    try:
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
        print('memory MB, nodes, listeners after each of 5 games:',mem);print('message size, end of game:',size);print('errors',errs)
    finally:sig.kill()
