# A short look at Tips, Practice and the coach on a 390 by 700 screen. python3 test/tips_shots.py [theme] [out folder]
import sys,os,json
from playwright.sync_api import sync_playwright
theme=sys.argv[1] if len(sys.argv)>1 else 'day';out=sys.argv[2] if len(sys.argv)>2 else '/tmp/s-tips';os.makedirs(out,exist_ok=True);errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':390,'height':700},has_touch=True).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file://'+os.path.abspath('dist/index.html'))
    pg.evaluate("t=>localStorage.setItem('whizzes.set',JSON.stringify({fast:true,sound:false,theme:t}))",theme);pg.reload()
    T=lambda a:pg.click(f'[data-a="{a}"]',timeout=5000)
    def shot(n,full=False):
        pg.wait_for_timeout(350);pg.screenshot(path=f'{out}/{theme}-{n}.png',full_page=full)
        small=pg.evaluate("()=>[...document.querySelectorAll('.tips *,.coach,.coach *,.sheet *')].filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())&&!e.closest('.chip,.sym')&&parseFloat(getComputedStyle(e).fontSize)<14).map(e=>e.className+':'+e.textContent.slice(0,20))")
        wide=pg.evaluate("()=>document.documentElement.scrollWidth>innerWidth");assert not small and not wide,(n,small,wide)
    shot('home');T('tips');shot('tips');T('tpset:3');T('tpround:4');shot('tips-full',True)
    T('tptab:practice');shot('draw-puzzle');T('pzpick:draw');shot('draw-answer',True);T('pznext');shot('buy-puzzle');T('pzpick:0');shot('buy-answer',True);T('tipsx')
    T('setup');T('tog:events');assert pg.get_attribute('[data-a="tog:coach"]','aria-checked')=='false';T('tog:coach');pg.locator('[data-a="tog:coach"]').scroll_into_view_if_needed();shot('setup')
    T('start');T('begin');pg.wait_for_timeout(400)
    # Put the same position on the table every time, then ask for the moves the coach should question.
    put=lambda js:pg.evaluate("js=>{const s=__whizz.S(),g=s.g,p=g.players[0];s.anim=null;eval(js)}",js)
    pot="p.pot=['g1','w1','b1','w2','w3'].map((c,j)=>({c,at:j+3,from:j+2}));p.pos=9;p.bag=['w1','w2','w3','w2'];p.placed=5;p.fresh=false;p.asks=[];"
    pg.wait_for_timeout(2500);put(pot+"g.round=4;s.intro=4;s.res=3");T('track');pg.click('.sheet .close');shot('coach-draw');T('draw');shot('coach-warn');pg.click('.sheet .close') if pg.query_selector('.sheet .close') else None
    T('coach');shot('coach-sheet');pg.click('.sheet .close');T('menu');shot('coach-menu');pg.click('.sheet .close')
    put("g.phase='shop';s.res=g.round;g.players.forEach(q=>{q.st='out';q.asks=[]});p.coins=15;p.cart=null;s.cart=['o1']");T('chip:k');pg.click('.sheet .close');shot('coach-shop');T('buy');shot('coach-buy')
    if pg.query_selector('.sheet .close'):pg.click('.sheet .close')
    print('errors',errs)
    # A new solo game, then friends: the room screens must still open.
    pg=b.new_context(viewport={'width':390,'height':700}).new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto('file://'+os.path.abspath('dist/index.html'));T('setup');T('start');pg.wait_for_timeout(500);pg.query_selector('.sheet footer .b').click();pg.wait_for_timeout(300);T('menu');T('home');T('leaveyes');T('friends');pg.wait_for_selector('[data-a=newroom]',timeout=3000);print('friends opens after a solo game')
    assert not errs;b.close()
