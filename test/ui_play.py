# real play-throughs: random taps, refresh at every phase, all rivals/rounds, tubes and twists
import sys,os,random,json
from playwright.sync_api import sync_playwright
random.seed(int((sys.argv+['1'])[1]));errs=[];refreshed={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for gi,(n,rd) in enumerate([(1,5),(2,7),(3,9),(3,5),(1,7),(2,5)]):
        c=b.new_context(viewport={'width':random.choice([320,390,844]),'height':random.choice([568,700])});pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto('file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'../dist/index.html')))
        bk={k:random.randint(1,4) for k in 'gbryp'};cfg=dict(n=n,rounds=rd,books=bk,tubes=bool(gi%2),events=True,rivals=['bold','expert','careful'],twists=dict(finale=gi%2==0,together=gi==3,hidden=gi==2,rich=True))
        pg.evaluate("c=>{localStorage.setItem('whizzes.cfg',JSON.stringify(c));localStorage.setItem('whizzes.set',JSON.stringify({motion:'calm',sound:false}))}",cfg);pg.reload();pg.click('[data-a=setup]');pg.wait_for_timeout(350);pg.click('[data-a=start]')
        last=None;same=0;k=0
        J="()=>{const s=__whizz.S(),g=s.g;return g?{ph:g.phase,ask:g.players[0].asks[0]?.k||'',r:g.round,n:g.n,res:s.res,intro:s.intro,scr:s.screen,busy:!!s.anim,st:g.players[0].st,fc:__whizz.E.fizzleChance(g,g.players[0]),win:g.winners||null}:null}"
        while k<6000:
            k+=1;s=pg.evaluate(J)
            if s['ph']=='over' and s['res']>=s['r'] and not s['busy']:break
            key=json.dumps([s['n'],s['res'],s['intro'],s['ph']]);same=same+1 if key==last else 0;last=key
            if same>400:print('STUCK',cfg,s,pg.inner_text('#app')[:300]);break
            tag=(s['ph'],s['ask'],s['res']<s['r'],bool(s['busy']))
            if refreshed.get(tag,0)<3 and random.random()<.35:
                refreshed[tag]=refreshed.get(tag,0)+1;pg.reload();pg.wait_for_timeout(30);t=pg.evaluate(J)
                if not t:
                    if s['ph']!='over':print('LOST',s)
                    else:pg.click('[data-a=resume]')
                elif t['n']<s['n']:print('WENT BACK',s,t)
                continue
            els=pg.evaluate("()=>[...document.querySelectorAll('.sheet [data-a],#app [data-a]')].filter(e=>!e.disabled&&!e.closest('[inert]')&&!/^(home|theme|tog|how|homeover)/.test(e.dataset.a)).map(e=>e.dataset.a)")
            els=[e for e in els if not(e=='draw' and s['fc']>.4 and random.random()<.8) and not(e=='stop' and s['fc']<.2 and random.random()<.9)]
            if els:
                a=random.choice(els)
                pr=[e for e in els if e.split(':')[0] in('draw','ans','begin','seen','roll','dice','skipst','buy','gems','close','stop')]
                if pr and random.random()<.75:a=random.choice(pr)
                pg.evaluate("a=>{const e=[...document.querySelectorAll('[data-a]')].find(e=>e.dataset.a===a&&!e.closest('[inert]'));if(e){const f=()=>e.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));f();if(Math.random()<.3)f()}}",a)
            pg.wait_for_timeout(random.choice([5,20,60,120]))
        print('game',gi,n,rd,'steps',k,s['ph'],s['win'],'over UI',bool(pg.query_selector('[data-a=again]')));c.close()
    print('refreshed',refreshed);print('errors',errs[:5]);b.close()
