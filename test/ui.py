import sys
from playwright.sync_api import sync_playwright
errs=[]
def shot(pg,n):pg.screenshot(path=f'/tmp/s-rooms/{n}.png')
import os;os.makedirs('/tmp/s-rooms',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    c=b.new_context(viewport={'width':390,'height':700},device_scale_factor=1,has_touch=True);pg=c.new_page()
    pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto('file://'+__import__('os').path.abspath('dist/index.html')+'');shot(pg,'home')
    T=lambda a:pg.click(f'[data-a="{a}"]',timeout=4000)
    pg.evaluate("localStorage.setItem('whizzes.set',JSON.stringify({motion:'calm',sound:false}))");pg.reload();T('setup');pg.wait_for_timeout(300);shot(pg,'setup');T('custom');pg.wait_for_timeout(100);T('ver:b');pg.wait_for_timeout(300);shot(pg,'ver');T('setver:b:1');T('tog:tubes')
    T('start');pg.wait_for_timeout(400);shot(pg,'intro')
    seen=set();n=0
    st=lambda:pg.evaluate("()=>{const s=__whizz.S(),g=s.g,m=g.players[0];return{ph:g.phase,r:g.round,res:s.res,intro:s.intro,ask:m.asks[0]?.k||null,st:m.st,heat:__whizz.E.fizzleChance(g,m),pot:m.pot.length,anim:!!s.anim,boom:m.boom}}")
    while n<4000:
        n+=1;s=st()
        if s['ph']=='over' and pg.query_selector('[data-a=again]'):pg.wait_for_timeout(300);shot(pg,'over');break
        if s['anim']:pg.wait_for_timeout(120);continue
        if n%90==0:
            pg.reload();pg.wait_for_timeout(200);s2=st();assert (s2['r'],s2['pot'])>=(s['r'],s['pot']) or s2['r']>s['r'],(s,s2);continue
        def once(k):
            if k not in seen:seen.add(k);pg.wait_for_timeout(300);shot(pg,k)
        btn=pg.query_selector('.sheet footer .b.go') or pg.query_selector('.sheet .two button:nth-child(2)') or pg.query_selector('.sheet [data-a^="ans:"]')
        if pg.query_selector('.sheet'):
            once(('ask_'+s['ask']) if s['ask'] else 'res')
            if btn:
                try:btn.click(timeout=1500)
                except Exception:pass
            pg.wait_for_timeout(40);continue
        if s['ph']=='shop' and pg.query_selector('.jars'):
            once('shop')
            for k in 'rgbo':
                pg.click(f'[data-a="chip:{k}"]');pg.wait_for_timeout(30)
                if 'shopchip' not in seen:once('shopchip')
                add=pg.query_selector_all('.sheet .opt .b.go')
                if add:add[-1].click()
                else:pg.click('.sheet .close')
            once('basket')
            T('buy');y=pg.query_selector('[data-a=buyyes]');y and y.click();pg.wait_for_timeout(50);continue
        if s['ph']=='gems' and pg.query_selector('[data-a=gems]'):
            once('gems');x=pg.query_selector('[data-a^="plan:"]:not([disabled])');x and x.click();T('gems');pg.wait_for_timeout(50);continue
        if s['ph']=='draw' and s['st']=='draw' and pg.query_selector('[data-a=draw]:not([disabled])'):
            if s['pot']>=5:once('draw')
            if s['heat']<.3:
                T('draw');y=pg.query_selector('[data-a=drawyes]');y and y.click()
                if 'rev' not in seen:pg.wait_for_timeout(330);seen.add('rev');shot(pg,'rev')
            else:
                T('stop');y=pg.query_selector('[data-a=stopyes]');y and y.click()
        pg.wait_for_timeout(60)
    print('steps',n,'final',st(),'seen',sorted(seen))
    ov=pg.evaluate("()=>document.documentElement.scrollWidth>innerWidth");print('overflow',ov)
    
    for w,h,th,n in [(1280,800,'day','desk'),(390,844,'night','night'),(360,600,'sea','small')]:
        c2=b.new_context(viewport={'width':w,'height':h});q=c2.new_page();q.on('pageerror',lambda e:errs.append(str(e)));q.goto('file://'+__import__('os').path.abspath('dist/index.html')+'')
        q.evaluate("t=>localStorage.setItem('whizzes.set',JSON.stringify({motion:'calm',sound:false,theme:t}))",th);q.reload();q.click('[data-a=setup]');q.click('[data-a=start]');q.wait_for_timeout(200)
        q.query_selector('.sheet footer .b.go').click()
        for _ in range(4):
            q.wait_for_timeout(700);d=q.query_selector('[data-a=draw]:not([disabled])');d and d.click()
        q.wait_for_timeout(900);q.screenshot(path=f'/tmp/s-rooms/{n}.png');print(n,'clipped',q.evaluate("()=>{const e=document.querySelector('.play');return e&&[e.scrollHeight,e.clientHeight,document.querySelector('.cta').getBoundingClientRect().bottom,innerHeight]}"))
    print('errors',errs[:5]);b.close()
