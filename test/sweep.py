# Awkward moments in friends rooms, on real pages.  PEER=<dir with peer> WEB=8771 python3 test/sweep.py [name ...]
import re
from friends import *
errs.clear();ONLY=[a for a in sys.argv[1:]];T=[]
def case(f):T.append(f);return f
def wait(p,js,t=15000):p.wait_for_function(js,timeout=t)
def new(b,name='Hailey',**k):
    p=phone(b,name,**k);tap(p,'friends');p.fill('#nm',name);tap(p,'newroom');wait(p,"__whizz.F.room?.isHost");return p,p.evaluate("__whizz.F.room.code")
def join(b,code,name,**k):
    p=phone(b,name,url=URL+'#'+code,**k);p.fill('#nm',name);tap(p,'joinroom');wait(p,"__whizz.F.room&&(__whizz.F.room.lobbyOk||__whizz.F.room.offer||__whizz.F.room.X)",20000);return p
def begin(ps):tap(ps[0],'netstart');[wait(p,"__whizz.S().screen==='game'") for p in ps]
def end(p,change="") :# host only: play the rest of the game out inside the rules, then show it
    p.evaluate("(ch)=>{const r=__whizz.F.room,E=__whizz.E,g=r.X.g;let k=0;while(g.phase!=='over'&&k++<9000){const i=E.waitingOn(g)[0],p=g.players[i],q=p.asks[0];let a;if(q){const v={event:()=>q.opts.at(-1),peek:()=>null,putback:()=>true,aside:()=>q.chips.map(()=>'pot'),fizzle:()=>'points',start:()=>'pot',pick:()=>q.opts[0],boost:()=>0,trade:()=>0,upgrade:()=>null}[q.k]();a={t:'answer',id:q.id,v};}else a=g.phase==='shop'?{t:'buy',cart:[]}:g.phase==='gems'?{t:'gems',plan:[]}:{t:p.pot.length<3?'draw':'stop'};const z=E.act(g,i,a);if(!z.ok)throw Error(q?.k+z.err);}r.castX();}",change)
@case
def lobby_refresh(b):
    h,c=new(b);tap(h,'badd');h.reload();wait(h,"__whizz.F.room?.isHost");assert h.evaluate("[__whizz.F.room.code,__whizz.F.room.bots.length,__whizz.S().screen].join()")==c+',1,room'
@case
def service_down(b):
    p=phone(b,'Off',url=f'http://127.0.0.1:{WEB}/?sig=8799');tap(p,'friends');p.fill('#nm','Off');tap(p,'newroom');p.wait_for_timeout(4000);e=p.evaluate("__whizz.S().screen");assert e=='room',e;assert "Can't reach" in p.inner_text('#app'),p.inner_text('#app');errs.clear()
@case
def event_answer_lost(b):
    h,c=new(b);g=join(b,c,'Sam');begin([h,g])
    # make a question everybody gets, then lose the answer by refreshing straight after the tap
    h.evaluate("()=>{const x=__whizz.F.room.X,g=x.g;for(const p of g.players)p.asks=[{id:++g.askN,k:'event',ev:'fork',opts:['ruby','spaces']}];g.phase='event';__whizz.F.room.castX()}")
    wait(g,"__whizz.S().g.players[1].asks[0]?.k==='event'");g.evaluate("__whizz.F.room.link.send=()=>{}");g.wait_for_timeout(500);g.click('.sheet [data-a^="ans:"]');assert g.evaluate('!!__whizz.F.room.pend');g.reload();wait(g,"__whizz.S().screen==='game'")
    g.wait_for_timeout(500);assert g.query_selector('.sheet [data-a^="ans:"]'),'no way to answer: '+g.inner_text('#app')[:200]
@case
def colours(b):
    h,c=new(b);g=join(b,c,'Sam');begin([h,g]);out=[]
    for p in (h,g):
        step(p);p.wait_for_timeout(400);step(p);p.wait_for_timeout(1200);p.evaluate("__whizz.S().sheet={k:'menu'};__whizz.S().anim=null");p.evaluate("dispatchEvent(new KeyboardEvent('x'))");tap(p,'menu') if not p.query_selector('.board') else None
        out.append(p.evaluate("()=>{const f=(q)=>Object.fromEntries([...document.querySelectorAll(q)].map(l=>[l.querySelector('b').textContent,l.querySelector('i').style.background]));return JSON.stringify([f('.board li'),f('.seats li')].map(o=>Object.entries(o).sort()))}"))
    import json;a=[x for o in out for x in json.loads(o)];assert all(x==a[0] for x in a),a
@case
def stats_once(b):
    h,c=new(b);g=join(b,c,'Sam');begin([h,g]);end(h);wait(g,"__whizz.S().g?.phase==='over'")
    h.wait_for_timeout(500);h.evaluate("()=>{document.querySelector('.sheet [data-a=roll]')?.click();document.querySelector('[data-a=skipst],[data-a=dice]')?.click()}");h.wait_for_timeout(200);tap(h,'seen');h.wait_for_selector('.over');h.wait_for_timeout(400);tap(h,'again')
    wait(g,"__whizz.S().g?.phase!=='over'");n=g.evaluate("JSON.parse(localStorage.getItem('whizzes.stats')||'{}').games||0");assert n==1,f'guest counted {n} after a quick rematch'
    end(h);wait(h,"__whizz.S().g.phase==='over'");h.wait_for_timeout(700);h.evaluate("()=>{document.querySelector('.sheet [data-a=roll]')?.click();document.querySelector('[data-a=skipst],[data-a=dice]')?.click()}");h.wait_for_timeout(200);tap(h,'seen',3000);h.wait_for_selector('.over')
    # another game ends, then the finished room is opened again
    h.evaluate("()=>{const a=JSON.parse(localStorage.getItem('whizzes.stats'));if(a.seen)a.seen.push('solo');a.last='solo';a.games++;localStorage.setItem('whizzes.stats',JSON.stringify(a))}");h.reload();h.wait_for_selector('.over');n=h.evaluate("JSON.parse(localStorage.getItem('whizzes.stats')).games");assert n==3,f'host counted {n}, not 3'
@case
def two_tabs(b):
    h,c=new(b);g=join(b,c,'Sam');begin([h,g]);t=h.context.new_page();t.goto(URL+'#'+c);wait(t,"__whizz.F.room?.isHost");wait(h,"__whizz.S().sheet?.k==='msg'",6000);wait(g,"__whizz.F.room.link",20000);wait(t,"__whizz.F.room.links.some(l=>l.in)&&!__whizz.F.room.X.away.length",20000)
@case
def two_tabs_host_gone(b):
    h,c=new(b);g=join(b,c,'Sam');k=join(b,c,'Jo');begin([h,g,k]);h.context.close();g.wait_for_timeout(1500);t=g.context.new_page();t.on('pageerror',lambda e:errs.append(str(e)));t.goto(URL+'#'+c);t0=time.time()
    wait(g,"__whizz.S().sheet?.t==='Open somewhere else'",8000);print('   older tab let go after',round(time.time()-t0,1),'s');wait(t,"__whizz.F.room?.isHost",40000);wait(k,"__whizz.F.room.link&&!__whizz.F.room.status",20000);print('   newer tab hosts after',round(time.time()-t0,1),'s')
    t.wait_for_timeout(5000);assert t.evaluate("__whizz.F.room.isHost&&__whizz.F.room.handle.up&&__whizz.F.room.links.some(l=>l.in)") and not g.evaluate("!!__whizz.F.room")
@case
def two_tabs_in_lobby(b):
    h,c=new(b);g=join(b,c,'Sam');t=g.context.new_page();t.goto(URL+'#'+c);wait(t,"__whizz.F.room?.lobbyOk");wait(g,"__whizz.S().sheet?.t==='Open somewhere else'");assert h.evaluate("__whizz.F.room.lobby.length")==2
@case
def other_link(b):
    h,c=new(b);h2,c2=new(b,'Jo');g=join(b,c,'Sam')
    g.evaluate("location.hash='#settings'");g.wait_for_timeout(300);assert g.evaluate("__whizz.F.room?.code")==c,'an unrelated # left the room'
    g.evaluate(f"location.hash='#{c2}'");wait(g,"__whizz.F.room?.lobbyOk");assert g.evaluate("__whizz.F.room.code+location.hash")==c2+'#'+c2;wait(h,"__whizz.F.room.lobby.length===1");wait(h2,"__whizz.F.room.lobby.length===2")
    g.go_back();g.wait_for_timeout(1500);assert g.evaluate("!!__whizz.F.room&&__whizz.S().screen==='room'")
@case
def link_then_solo(b):
    p=phone(b,'New',url=URL+'#BCDF');p.wait_for_selector('#nm');tap(p,'homeover');assert p.evaluate("location.hash")=='',p.evaluate("location.hash")
    tap(p,'setup');tap(p,'start');p.wait_for_timeout(400);p.reload();assert p.evaluate("__whizz.S().screen")=='game',p.evaluate("__whizz.S().screen")
    p.wait_for_timeout(500);step(p);p.wait_for_timeout(400);tap(p,'menu');gid=p.evaluate("__whizz.S().g.gid");p.evaluate("location.hash='#BCDG'");p.wait_for_timeout(300);assert not p.query_selector('.board'),'solo scores left open over the room page'
    assert p.evaluate("JSON.parse(localStorage.getItem('whizzes.save')).g.gid")==gid
@case
def last_round_scores(b):
    h,c=new(b);g=join(b,c,'Sam');begin([h,g]);g.wait_for_timeout(400);step(g);g.wait_for_timeout(600);tap(g,'menu') if not g.query_selector('.sheet') else g.evaluate("__whizz.S().sheet={k:'menu'}");end(h);wait(g,"__whizz.S().g.phase==='over'");g.wait_for_timeout(300);assert not g.query_selector('.sheet .board'),'final scores visible before the last results'
@case
def sleep_minute(b):
    # the page is frozen; its own clock tick runs before it hears that it woke up
    h,c=new(b);g=join(b,c,'Sam');begin([h,g]);e=h.evaluate("__whizz.F.room.X.e");g.evaluate("()=>{const r=__whizz.F.room,n=r.now;let off=6e4;r.now=()=>n()+off;}");g.wait_for_timeout(5000);assert h.evaluate("__whizz.F.room.isHost")and not g.evaluate("__whizz.F.room.isHost"),['the sleeper took the game over']+[q.evaluate('[__whizz.F.room.mode,__whizz.F.room.status,__whizz.F.room.X?.e]') for q in (h,g)]
@case
def small_five(b):
    h,c=new(b,w=360,h=600);tap(h,'badd');tap(h,'badd');tap(h,'badd');g=join(b,c,'Wwwwwwwwwwww',w=360,h=600);shot(g,'small-lobby');begin([h,g])
    for p in (h,g):
        for _ in range(12):
            if not p.query_selector('.sheet'):break
            step(p);p.wait_for_timeout(300)
    shot(g,'small-draw');r=g.evaluate("()=>[document.documentElement.scrollWidth,document.querySelector('.play').scrollHeight,innerHeight,...['.cta','.tools','.rivals'].map(q=>{const r=document.querySelector(q).getBoundingClientRect();return r.bottom})]");print('   small',r);assert r[0]<=360 and max(r[3:])<=601,r
@case
def scenery_kept(b):
    h,c=new(b);tap(h,'badd');begin([h]);h.wait_for_timeout(500);step(h);h.wait_for_timeout(1500);h.evaluate("__whizz.F.room.runBots=()=>{}")
    r=h.evaluate("async()=>{const r=__whizz.F.room,q=s=>document.querySelector(s),a=q('[data-still=land]').firstChild,road=q('#road'),n=()=>[...road.children].map(e=>e.k),was=new Map([...road.children].map(e=>[e.k,e])),p=r.X.g.players[0];p.pos+=3;r.change();await new Promise(f=>setTimeout(f,1200));const k=n().filter(x=>x[0]!=='n');return[a===q('[data-still=land]').firstChild,road===q('#road'),k.filter(x=>was.has(x)).every(x=>was.get(x)===[...road.children].find(e=>e.k===x)),new Set(k).size===k.length,k.at(-1),k.filter(x=>x[0]==='s').map(x=>+x.slice(1)).every((v,i,l)=>!i||v<l[i-1])]}");assert r==[True,True,True,True,'pme',True],r
    s=h.evaluate("()=>{for(const e of document.querySelectorAll('.spot[data-a]')){const r=e.querySelector('rect:last-child').getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;if(document.elementFromPoint(x,y)?.closest('[data-a]')===e)return[x,y]}}");assert s,'no landmark can be tapped';h.mouse.click(*s);h.wait_for_timeout(200);assert h.query_selector('.spotn')
@case
def leave_twice(b):
    h,c=new(b);g=join(b,c,'Sam');begin([h,g])
    for p in (g,h):
        for _ in range(2):
            p.evaluate("__whizz.F.ACT.leaveroom()");p.wait_for_timeout(150);p.evaluate(f"document.querySelector('[data-a=\"back2:{c}\"]')?.click()");p.wait_for_timeout(250)
        h.wait_for_timeout(2000);t=time.time()
        while sum(q.evaluate("!!__whizz.F.room?.isHost") for q in (h,g))!=1 or not all(q.evaluate("__whizz.F.room?.X&&(__whizz.F.room.isHost?__whizz.F.room.links.some(l=>l.in):!!__whizz.F.room.link)&&!__whizz.F.room.X.sub.some(Boolean)&&!__whizz.F.room.X.away.length") for q in (h,g)):
            time.sleep(.2);assert time.time()-t<45,[q.evaluate("[__whizz.F.room?.mode,__whizz.F.room?.status,JSON.stringify(__whizz.F.room?.X?.sub),__whizz.F.room?.X?.away.join()]") for q in (h,g)]
        print('   settled after',round(time.time()-t,1),'s')
@case
def refresh_phases(b):
    h,c=new(b);g=join(b,c,'Sam');begin([h,g]);seen=set();t=time.time()
    while time.time()-t<150 and len(seen)<6:
        for k,p in enumerate((g,h)):
            s=p.evaluate("()=>{const s=__whizz.S(),g=s.g,m=g?.players[__whizz.F.room?.seat];return m?[g.phase+(m.asks[0]?'?':''),s.sheet?.k||'',g.gid,JSON.stringify([m.asks,m.pts,m.pot]),__whizz.F.room.pend?1:0,s.anim?1:0]:null}")
            if s and not s[4] and not s[5] and (k,s[0]) not in seen:
                seen.add((k,s[0]));p.reload();wait(p,"__whizz.S().screen==='game'");q=p.evaluate("()=>{const g=__whizz.S().g,m=g.players[__whizz.F.room.seat];return[g.gid,JSON.stringify([m.asks,m.pts,m.pot])]}");assert q==[s[2],s[3]],(s,q);wait(g,"__whizz.F.room.link&&!__whizz.F.room.status",25000)
        for p in (g,h):step(p);p.wait_for_timeout(60)
    print('   refreshed in',sorted(seen))
# Change the host's game by hand, then send it to every phone.
def rig(h,js):h.evaluate("()=>{const x=__whizz.F.room.X,g=x.g,P=g.players,E=__whizz.E;"+js+";__whizz.F.room.castX()}")
def clear(p,n=40):
    for _ in range(n):
        if not p.query_selector('.sheet'):return
        step(p);p.wait_for_timeout(120)
# Everyone draws one chip each and stops, so the round ends in a tie for the bonus die unless js says otherwise.
def finish_round(h,ps,js=''):
    for p in ps:clear(p)
    rig(h,"g.event=null;P.forEach(p=>{p.asks=[];p.start=p.rats=p.head=0;p.pos=10;p.flask=false;p.pot=[{c:'o1',at:10,from:9}];p.placed=1;});"+js)
    for p in ps:
        p.wait_for_timeout(350)
        if p.evaluate("__whizz.S().g.phase==='draw'&&__whizz.S().g.players[__whizz.F.room.seat].st==='draw'"):p.evaluate("__whizz.S().g.players[__whizz.F.room.seat].st==='draw'&&__whizz.F.act({t:'stop'})")
TOT="()=>[...document.querySelectorAll('.sheet .srun')].map(e=>+e.textContent)"
@case
def bets_wait(b):
    # after my own guess the draw buttons must not sit there dead: the screen says who we are waiting for
    h,c=new(b);g=join(b,c,'Sam');k=join(b,c,'Jo');begin([h,g,k])
    rig(h,"g.event='bets';g.phase='event';P.forEach(p=>{p.stash=null;p.bet=null;p.pot=[];p.st='draw';p.asks=[{id:++g.askN,k:'event',ev:'bets',opts:['0','1','2','3']}]})")
    wait(g,"document.querySelectorAll('.guess .b').length===4");g.wait_for_timeout(400);g.click('.guess .b:nth-child(2)');wait(g,"__whizz.S().g.players[1].bet===1");g.wait_for_timeout(300)
    t=g.inner_text('.play');assert 'You are ready' in t and not g.query_selector('[data-a=draw]'),t
    g.reload();wait(g,"__whizz.S().screen==='game'&&!!document.querySelector('.play')");g.wait_for_timeout(400);assert not g.query_selector('.guess') and 'You are ready' in g.inner_text('.play'),'the guess was asked again'
    k.context.close();wait(h,"__whizz.F.room.X.away.includes(2)",30000);h.evaluate("__whizz.F.room.playFor(2,true)");wait(h,"__whizz.S().g.players[2].bet!=null",15000);h.click('.guess .b:nth-child(1)');wait(g,"__whizz.S().g.phase==='draw'&&__whizz.S().g.players.every(p=>p.bet!=null)")
@case
def die_tie(b):
    # two people tie: each taps their own die, a refresh keeps the roll, and someone who never taps does not hold up the other
    h,c=new(b);g=join(b,c,'Sam');begin([h,g]);finish_round(h,[h,g])
    for p in(h,g):wait(p,"document.querySelectorAll('.sheet .cube').length===2")
    a=g.evaluate(TOT);assert g.evaluate("document.querySelectorAll('.cube.idle').length")==2;assert not g.query_selector('[data-a=dice]');g.click('.sheet footer [data-a=roll]');wait(h,"document.querySelectorAll('.cube.roll').length===1");wait(g,"document.querySelectorAll('.cube.roll').length===1")
    f=g.evaluate("(__whizz.S().g.players[1].rep.find(r=>r.k==='die')).f");gain={'pt1':1,'pt2':2}.get(f,0);assert g.evaluate(TOT)[1]==a[1]+gain
    g.reload();wait(g,"document.querySelectorAll('.sheet .cube').length===2");assert g.evaluate("document.querySelectorAll('.cube.roll').length")==1,'the roll was forgotten'
    wait(g,"!!document.querySelector('.sheet [data-a=dice]')",13000);assert not g.query_selector('.cube.idle')
@case
def die_then_buy(b):
    # roll, skip, on to the stall and buy at once, with a slow line: the buy must still go through
    h,c=new(b);g=join(b,c,'Sam');begin([h,g]);finish_round(h,[h,g],"P.forEach(p=>{p.pos=20;p.pot[0].at=20;})");wait(g,"!!document.querySelector('.sheet footer [data-a=roll]')");g.wait_for_timeout(350)
    g.evaluate("()=>{const l=__whizz.F.room.link,s=l.send.bind(l);l.send=m=>setTimeout(()=>s(m),5000)}");g.click('.sheet footer [data-a=roll]');g.click('.sheet [data-a=skipst]');g.wait_for_timeout(330);tap(g,'seen');g.wait_for_timeout(330)
    g.evaluate("__whizz.S().cart=['o1']");g.evaluate("document.querySelector('[data-a=buy]').click()");wait(g,"__whizz.S().g.players[1].cart?.join()==='o1'||__whizz.S().g.players[1].bought?.join()==='o1'",25000);assert g.evaluate("document.querySelector('#toast').className")!='on',g.inner_text('#toast')
@case
def scores_hidden(b):
    # the Scores sheet was open when the round ended: it must not show the new totals before the step screens do
    h,c=new(b);g=join(b,c,'Sam');begin([h,g]);clear(g);clear(h);g.evaluate("__whizz.F.act({t:'stop'})");wait(g,"__whizz.S().g.players[1].st==='out'");g.wait_for_timeout(200);tap(g,'menu');g.wait_for_selector('.sheet .board')
    finish_round(h,[h]);wait(g,"!['draw','score'].includes(__whizz.S().g.phase)");g.wait_for_timeout(300);assert not g.query_selector('.sheet .board') and g.query_selector('.sheet .plan')
@case
def slow_reader(b):
    # someone who fizzled and took points has nothing to buy, so the next round starts while they still read the steps
    h,c=new(b);g=join(b,c,'Sam');begin([h,g]);finish_round(h,[h,g],"P[1].boom=true;P[1].st='out';P[1].rubies=0;P[1].bag=P[1].bag.filter(c=>c!=='w1');P[1].pot=[{c:'w3',at:3,from:0},{c:'w3',at:6,from:3},{c:'w3',at:9,from:6}];P[1].pos=9")
    wait(g,"__whizz.S().g.players[1].asks[0]?.k==='fizzle'");g.wait_for_timeout(350);g.click('[data-a="ans:%22points%22"]');wait(g,"!!document.querySelector('.sheet .plan')");a=g.evaluate("()=>[__whizz.S().g.round,document.querySelector('.sheet').getAttribute('aria-label')]");t=g.evaluate(TOT)
    for _ in range(60):
        if g.evaluate("__whizz.S().g.round")>a[0]:break
        step(h);h.wait_for_timeout(150)
    assert g.evaluate("__whizz.S().g.round")==a[0]+1;g.wait_for_timeout(300);assert g.evaluate(TOT)==t or 'die' in a[1].lower(),(t,g.evaluate(TOT))
    seen=[]
    for _ in range(12):
        if g.query_selector('.rank'):break
        seen.append(g.evaluate("document.querySelector('.sheet').getAttribute('aria-label')"));g.wait_for_timeout(200);g.evaluate("document.querySelector('.sheet [data-a=dice]')?.click()")
    assert g.query_selector('.rank') and len(set(seen))==len(seen),seen;r=g.evaluate("[__whizz.S().g.hist[0].join(),[...document.querySelectorAll('.rank li')].sort((a,b)=>a.classList.contains('me')-b.classList.contains('me')).map(e=>e.querySelector('.pt').textContent).join()]");assert r[0]==r[1],r
    g.wait_for_timeout(350);tap(g,'seen');g.wait_for_timeout(300);assert g.query_selector('.sheet') and 'Round 2' in g.inner_text('.sheet')
@case
def die_host_leaves(b):
    # the host leaves without rolling: the next host carries on, a bot has the seat, and nobody waits for that die
    h,c=new(b);g=join(b,c,'Sam');k=join(b,c,'Jo');begin([h,g,k]);finish_round(h,[h,g,k]);wait(g,"document.querySelectorAll('.sheet .cube').length===3");wait(k,"document.querySelectorAll('.sheet .cube').length===3");h.evaluate("__whizz.F.ACT.leaveroom()")
    wait(g,"__whizz.F.room.isHost||__whizz.F.room.X.host!==0",40000);wait(k,"__whizz.F.room.link||__whizz.F.room.isHost",40000)
    for p in(g,k):
        wait(p,"!!document.querySelector('.sheet footer [data-a=roll]')",9000)
        for _ in range(30):
            if p.evaluate("(m=>m.rolled===__whizz.S().g.round)(__whizz.S().g.players[__whizz.F.room.seat])"):break
            p.evaluate("document.querySelector('.sheet footer [data-a=roll]')?.click()");p.wait_for_timeout(400)
    for p in(g,k):wait(p,"!document.querySelector('.cube.idle')",9000)
    play([g,k],lambda S:all(s.get('r',0)>=2 for s in S),60)
if __name__=='__main__':
    bad=0
    try:
        with sync_playwright() as pw:
            for f in T:
                if ONLY and f.__name__ not in ONLY:continue
                b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-features=WebRtcHideLocalIpsWithMdns']);errs.clear();t=time.time()
                try:f(b);assert not errs,errs;print('ok  ',f.__name__,round(time.time()-t),'s',flush=True)
                except Exception as e:bad+=1;print('FAIL',f.__name__,re.sub(r'\s+',' ',str(e))[:400],errs[:3],flush=True)
                b.close()
    finally:sig.kill()
    sys.exit(bad)
