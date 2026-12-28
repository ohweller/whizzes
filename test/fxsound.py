# Renders every sound off-line (peak level, length, no silence), then plays one full solo game with sound on
# and checks that nothing is left behind, also when the page is hidden.  python3 test/fxsound.py
import os,subprocess
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));errs=[]
js=subprocess.check_output(['node_modules/.bin/esbuild','src/fx.js','--bundle','--format=iife','--global-name=FX'],cwd=R).decode()
SND={'bag':{},'draw':{'colour':'g','value':4},'white':{'value':3,'heat':6,'room':1},'near':{},'phew':{},'fizzle':{},'hop':{'n':9},'rubyspace':{},'ruby':{},'stop':{},'stop7':{},'bigpot':{},'die':{},'pick':{'colour':'b'},'buy':{'count':2},'flask':{},'shake':{},'push':{},'round':{},'lastround':{},'waiting':{},'win':{},'lose':{}}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':390,'height':700})
    pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type in('error','warning') else None)
    pg.goto('about:blank');pg.evaluate(js+';window.FX=FX')
    for n,o in SND.items():
        k,l=pg.evaluate("async([n,o])=>{const c=new OfflineAudioContext(1,44100*3,44100);FX.renderSound(c,n,o);const d=(await c.startRendering()).getChannelData(0);let m=0,l=0;d.forEach((v,i)=>{v=Math.abs(v);if(v>m)m=v;if(v>.002)l=i});return[m,l/44100]}",[n,o])
        print(f'{n:10} peak {k:.2f} length {l:.2f}s',end='\n' if .01<k<.41 else '  CHECK\n')
    pg.goto('file://'+R+'/dist/index.html');pg.evaluate("localStorage.clear();localStorage.setItem('whizzes.set',JSON.stringify({check:false}));localStorage.setItem('whizzes.cfg',JSON.stringify({n:2,rounds:5}))");pg.reload();pg.click('[data-a=setup]');pg.wait_for_timeout(350);pg.click('[data-a=start]')
    ST="()=>{const s=__whizz.S(),g=s.g,m=g.players[0];return[g.phase,g.round,s.res,m.st,__whizz.E.fizzleChance(g,m),!!s.anim,document.querySelectorAll('.fx-p').length]}";mx=0;hid=False
    for i in range(3000):
        s=pg.evaluate(ST);mx=max(mx,s[6])
        if s[0]=='over' and s[2]>=s[1]:break
        if s[6] and s[1]==2 and not hid:
            hid=True;print('hidden, left on screen:',pg.evaluate("()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));const n=document.querySelectorAll('.fx-p').length;delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));return n}"))
        for q in['.sheet [data-a=begin]','.sheet footer [data-a=roll]','.sheet [data-a=dice]','.sheet [data-a=seen]','.sheet footer .b.go','.sheet .two button:nth-child(2)','.sheet [data-a^="ans:"]','[data-a=buy]','[data-a=gems]','[data-a=stop]' if s[4]>.3 else '[data-a=draw]']:
            e=pg.query_selector(q)
            if e:
                if 'buy' in q:
                    j=pg.query_selector('.jar:not(.dim):not(.shut):not(.in)')
                    if j and not pg.query_selector('.jar.in'):
                        j.click();pg.wait_for_timeout(300);a=pg.query_selector('.buy .b.go')
                        if a:a.click();break
                        pg.click('.sheet .close');break
                try:e.click(timeout=800)
                except Exception:pass
                break
        pg.wait_for_timeout(90)
    print('solo game',s,'steps',i,'most pieces at once',mx);pg.wait_for_timeout(3500);print('left behind',pg.evaluate("document.querySelectorAll('.fx-p').length"),'errors',errs[:5]);b.close()
