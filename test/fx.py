# Film strips of each effect with a frozen clock, so frames are exact however slow the machine is.
# Usage: python3 test/fx.py [day|sea|...] [full|calm|off] [moment ...]   -> /tmp/fx/<moment>-<motion>.png
import sys,os,io
from PIL import Image
from playwright.sync_api import sync_playwright
theme=sys.argv[1] if len(sys.argv)>1 else 'day';motion=sys.argv[2] if len(sys.argv)>2 else 'full';only=sys.argv[3:]
here=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));os.makedirs('/tmp/fx',exist_ok=True)
SEEK="""T=>{for(const a of document.getAnimations()){if(a.__s===undefined){a.__s=T;a.pause();}const t=a.effect.getComputedTiming(),c=T-a.__s;if(c>=t.endTime)a.finish();else a.currentTime=c;}}"""
W="const S=__whizz.S(),g=S.g,m=g.players[0];g.players.slice(1).forEach(p=>{p.st='out'});"
def pot(cs,nxt=None):  # put known chips in the pot, and one on top of the bag
    return W+f"m.pot=[];m.pos=m.start;for(const c of {cs!r}){{const f=m.pos;m.pos+=+c[1];m.pot.push({{c,at:m.pos,from:f}})}};m.placed=m.pot.length;m.fresh=true;"+(f"m.bag=m.bag.filter(c=>c!=='k1');m.bag.push({nxt!r});" if nxt else '')
D=[100,330,440,560,900]
M={'orange':(pot(['o1','w1'],'o1'),'draw',D),'big':(pot(['o1','w1'],'g4'),'draw',D),'w1':(pot(['o1'],'w1'),'draw',D),'w2':(pot(['w1'],'w2'),'draw',D),'w3':(pot(['w1','w1'],'w3'),'draw',D),
 'near':(pot(['w3','w2','o1'],'w2'),'draw',D),'fizzle':(pot(['w3','w2','o1'],'w3'),'draw',[440,620,780,950,1200]),'rubyspace':(pot(['w3'],'o1'),'draw',[440,600,700,800,900]),
 'stop':(pot(['w3','g2','o1']).replace("p.st='out'","p.st='draw'"),'stop',[30,150,300,600,850]),'stop7':(pot(['w3','w3','o1','w1','g4']),'stop',[30,150,300,500,900]),'shake':(pot(['w3']),'shake',[60,150,240,330,430]),'flask':(pot(['o1','g2','w1']),'flask',[40,120,220,320,420])}
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def page():
        pg=b.new_context(viewport={'width':390,'height':700},has_touch=True).new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type in('error','warning') else None)
        pg.clock.install();pg.goto('file://'+here+'/dist/index.html');pg.evaluate("a=>{localStorage.clear();localStorage.setItem('whizzes.set',JSON.stringify({theme:a[0],motion:a[1],check:false}));localStorage.setItem('whizzes.cfg',JSON.stringify({events:false}))}",[theme,motion]);pg.reload();return pg
    def strip(pg,name,trigger,times,settle=0):
        ims=[];t=0;pg.clock.pause_at(pg.evaluate('Date.now()')/1000+3);trigger();pg.evaluate(SEEK,0)
        for x in times:
            while t<x:
                d=min(40,x-t);pg.clock.run_for(d);t+=d;pg.evaluate(SEEK,t)
            ims.append(Image.open(io.BytesIO(pg.screenshot())))
        for _ in range(60):pg.clock.run_for(100);t+=100;pg.evaluate(SEEK,t)
        o=Image.new('RGB',(sum(i.width for i in ims)+6*len(ims),700),'red');X=0
        for i in ims:o.paste(i,(X,0));X+=i.width+6
        o.save(f'/tmp/fx/{name}-{motion}.png');print(name,'left behind:',pg.evaluate("document.querySelectorAll('.fx>*').length"))
    click=lambda pg,a:pg.evaluate("a=>(document.querySelector(`[data-a=\"${a}\"]`)||(()=>{throw Error('no '+a+' in '+document.querySelector('#app').innerText.slice(0,300))})()).click()",a)
    def start(pg):
        click(pg,'setup');pg.clock.run_for(350);click(pg,'start');pg.clock.run_for(700)
    for name,(js,a,times) in M.items():
        if only and name not in only:continue
        pg=page();start(pg);click(pg,'begin');pg.clock.run_for(350);pg.evaluate("()=>{"+js+"}");click(pg,'track');click(pg,'close');pg.clock.run_for(2000);pg.evaluate("()=>document.getAnimations().forEach(a=>{try{a.finish()}catch{}})")
        strip(pg,name,lambda:click(pg,a),times);pg.context.close()
    def want(n):return not only or n in only
    if want('push'):
        pg=page();start(pg);pg.evaluate("()=>{"+W+"m.rats=3;m.pos=3;m.pts=2}");strip(pg,'push',lambda:click(pg,'begin'),[250,450,600,750,1000]);pg.context.close()
    if want('last'):
        pg=page();start(pg);pg.evaluate("()=>{"+W+"g.round=9;S.res=8}");strip(pg,'last',lambda:click(pg,'begin'),[60,200,350,500,800]);pg.context.close()
    if want('results'):
        pg=page();start(pg);click(pg,'begin');pg.evaluate("()=>{"+pot(['w3','g4','o1','b4','r4','y4','p1','g4','b4','o1'])+"}");strip(pg,'results',lambda:click(pg,'stop'),[700,1000,1300,1450,1600]);
        if want('results'):
            pg.clock.run_for(400);click(pg,'seen');pg.clock.run_for(400);pg.evaluate("()=>{const S=__whizz.S();S.cart=['g1','b1']}");click(pg,'bagall');click(pg,'close');pg.clock.run_for(400);strip(pg,'buy',lambda:click(pg,'buy'),[30,150,280,400,540])
        pg.context.close()
    for won in(1,0):
        n='win' if won else 'lose'
        if want(n):
            pg=page();start(pg);pg.evaluate("w=>{"+W+"g.phase='over';g.round=9;S.intro=9;S.res=8;g.hist=[[5,4,3,2],[9,8,7,6]];g.winners=[w?0:1];m.pts=w?50:20;g.players[1].pts=40;for(const p of g.players){p.lastPot=[];p.lastRep=[];p.lastScore=9}}",won);pg.clock.run_for(400);click(pg,'begin');pg.clock.run_for(400);strip(pg,n,lambda:click(pg,'seen'),[60,300,700,1200,1800]);pg.context.close()
    print('errors',errs[:5]);b.close()
