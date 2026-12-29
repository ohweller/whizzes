# Full solo games with every expansion option on. Answers every question it meets, and fails if a screen has nothing to tap.
# The page clock runs 12 times as fast.  python3 test/exp_play.py [seed]
import sys,os,random,json,time
from playwright.sync_api import sync_playwright
OUT='/tmp/exp';os.makedirs(OUT,exist_ok=True);random.seed(int((sys.argv+['1'])[1]));errs=[];seen={};bad=[]
FAST="(()=>{const st=window.setTimeout,n=performance.now.bind(performance);window.setTimeout=(f,d,...a)=>st(f,(d||0)/12,...a);performance.now=()=>n()*12})()"
GAMES=[(dict(g=5,b=5,r=6,y=6,p=5,k=5,t=2),dict(together=False),390,700,True),(dict(g=5,b=1,r=6,y=5,p=1,k=6,t=4),{},360,600,False),(dict(g=6,b=6,r=2,y=1,p=5,k=5,t=5),dict(rich=True),390,700,False),(dict(g=5,b=2,r=6,y=6,p=2,k=6,t=1),dict(together=True),360,600,True),(dict(g=4,b=1,r=5,y=3,p=4,t=4),{},390,700,True)]
STEP='''()=>{const S=__whizz.S(),g=S.g,E=__whizz.E,m=g.players[0],q=m.asks[0],vis=e=>!e.disabled&&e.ariaDisabled!=='true'&&!e.closest('[inert]')&&e.getClientRects().length,L=[...document.querySelectorAll('#app [data-a]')].filter(vis).map(e=>e.dataset.a);
 return{L,over:g.phase==='over'&&S.res>=g.round,ph:g.phase,r:g.round,ask:q&&g.phase!=='event'&&!(g.phase==='draw'&&S.intro<g.round)?q.k:null,mine:E.waitingOn(g).includes(0),anim:!!S.anim,sheet:!!document.querySelector('.sheet'),fc:E.fizzleChance(g,m),full:!m.bag.length,pos:m.pos,wide:document.documentElement.scrollWidth>innerWidth+1,cut:(p=>p?p.scrollHeight>p.clientHeight+1:false)(document.querySelector('.play')),n:g.n}}'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for gi,(bk,tw,w,h,tubes) in enumerate(GAMES):
        c=b.new_context(viewport={'width':w,'height':h});c.add_init_script(FAST);pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto('file://'+os.path.abspath(os.environ.get('PAGE') or os.path.join(os.path.dirname(__file__),'../dist/index.html')))
        pg.evaluate("c=>{localStorage.setItem('whizzes.cfg',JSON.stringify(c));localStorage.setItem('whizzes.set',JSON.stringify({motion:'off',sound:false,buzz:false}))}",dict(exp=True,n=4,rounds=9,books=bk,tubes=tubes,big=True,overflow=True,events=True,springs=gi in(0,1,3),twists=tw,coach=gi==1));pg.reload();pg.click('[data-a=setup]');pg.wait_for_timeout(60);pg.click('[data-a=start]')
        # a richer bag, so every color's question comes up
        pg.evaluate("()=>{const g=__whizz.S().g,m=g.players[0];for(const c of['p1','p1','p1','p1','y1','y2','g1','g2','r1','r2','t1','t1','b1','o6'])if(g.supply[c]){g.supply[c]--;m.bag.unshift(c);}m.rubies+=2;}")
        t0=time.time();dead=0;moves=0
        while time.time()-t0<100:
            s=pg.evaluate(STEP)
            if s['wide'] or s['cut']:bad.append((gi,'too big',s['ph'],s['ask'],s['wide'],pg.evaluate("()=>{const p=document.querySelector('.play');return p&&p.scrollHeight-p.clientHeight}")));pg.screenshot(path=f'{OUT}/big{gi}.png')
            if s['over']:break
            L=s['L'];act=[a for a in L if a.split(':')[0] in('ans','begin','seen','roll','dice','skipst','buy','buyyes','gems','draw','stop','drawyes','stopyes','useyes','use','rebag','aside','spend','close','coachgo','plan','put','autoans','flask','hire','hiredo','hspeek','hsscrap','put2')]
            if s['ask'] and not s['anim']:
                k=s['ask'];new=k not in seen;seen[k]=seen.get(k,0)+1
                if new:pg.wait_for_timeout(30);pg.screenshot(path=f'{OUT}/ask-{k}.png')
                if 'autoans' in L:bad.append((gi,'unknown question',k))
            if s['mine'] and not s['anim'] and not act:
                dead+=1
                if dead>60:bad.append((gi,'nothing to tap',s));pg.screenshot(path=f'{OUT}/dead{gi}.png');break
            else:dead=0
            sheet=[a for a in act if a.split(':')[0] in('ans','begin','seen','roll','dice','skipst','buyyes','drawyes','stopyes','useyes','close','coachgo','spend','aside','put','put2','hiredo')]
            if s['sheet'] and sheet:act=sheet
            elif s['ph']=='shop' and random.random()<.6:act=[a for a in L if a.startswith('chip:')] or act
            elif any(a.startswith(('hire:','hspeek')) for a in act) and random.random()<.5:act=[a for a in act if a.startswith(('hire:','hspeek'))]
            elif 'draw' in act:
                use=[a for a in act if a.startswith(('use:','rebag:'))]
                act=use if use and random.random()<(0 if gi in(0,3) else .15) else ['draw'] if s['fc']<.25 and not s['full'] else ['stop']
            if act:
                a=random.choice(act);moves+=1;pg.evaluate("a=>[...document.querySelectorAll('[data-a]')].find(e=>e.dataset.a===a&&!e.disabled&&!e.closest('[inert]'))?.click()",a)
                if a.split(':')[0]in('use','rebag','spend','hiredo','hspeek','hsscrap','put2'):seen[a.split(':')[0]+' tap']=seen.get(a.split(':')[0]+' tap',0)+1
            pg.wait_for_timeout(35)
        if not s['over']:bad.append((gi,'did not finish',s['ph'],s['r'],s['ask']))
        pg.screenshot(path=f'{OUT}/over{gi}.png');print('game',gi,'finished' if s['over'] else 'STUCK','round',s['r'],moves,'taps',round(time.time()-t0),'s',flush=True);c.close()
    b.close()
ALL=['hiredo tap','hspeek tap','start','next','fizzle','peek','putback','aside','pay','back','hold','spend','prize','trade','upgrade','boost','use tap','rebag tap'];print('questions and moves',seen,'not met',[k for k in ALL if k not in seen]);print('errors',errs[:5]);print('bad',bad[:8]);sys.exit(bool(errs or bad))
