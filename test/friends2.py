# Four phones: edit a bot, host leaves by the button, comes back, a phone vanishes, bot covers, new phone takes the seat, finish, rematch.
from friends import *
with sync_playwright() as pw:
  try:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-features=WebRtcHideLocalIpsWithMdns']);T0=time.time();say=lambda *a:print(round(time.time()-T0),'s',*a,flush=True)
    code,ps=room(b,4);h,s,j,a=ps;tap(h,'badd');h.wait_for_timeout(200);tap(h,'bedit:0');h.wait_for_timeout(350);h.fill('#bn','Rusty');tap(h,'bsty:movers');h.wait_for_timeout(150);shot(h,'botedit');tap(h,'bsave');h.wait_for_timeout(500)
    assert 'Rusty' in a.inner_text('.seats'),a.inner_text('.seats');say('bot renamed on every phone');tap(h,'netstart')
    play(ps,lambda S:S[0].get('r',0)>=2 and S[0]['ph']=='draw');shot(a,'five');say('round 2 with 4 people and a bot')
    def clear(p):
        for _ in range(80):
            if p.query_selector('[data-a=menu]') and not p.query_selector('.veil'):return
            step(p);p.wait_for_timeout(60)
    clear(h);tap(h,'menu');h.wait_for_timeout(350);shot(h,'hostmenu');tap(h,'home');h.wait_for_timeout(350);shot(h,'leave');tap(h,'leaveyes');t=time.time();rest=[s,j,a]
    while not any(p.evaluate(ST).get('host') for p in rest):time.sleep(.1);assert time.time()-t<40
    say('host left; new host after',round(time.time()-t,1),'s');h.wait_for_timeout(300);shot(h,'home-after')
    r=s.evaluate(ST)['r'];play(rest,lambda S:S[0].get('r',0)>r);say('game carried on without the old host')
    tap(h,'back2:'+code);h.wait_for_function("__whizz.S().net&&!__whizz.F.room.X.sub[__whizz.F.room.seat]",timeout=20000);say('old host is back in the same seat',h.evaluate(ST))
    r=s.evaluate(ST)['r'];play(ps,lambda S:all(x.get('r',0)>r for x in S));say('everyone playing')
    seat=a.evaluate("__whizz.F.room.seat");a.context.close();t=time.time();left=[h,s,j];host=[p for p in left if p.evaluate(ST)['host']][0]
    while not host.query_selector(f'[data-a="seat:cover:{seat}"]'):
        for p in left:step(p)
        time.sleep(.05);assert time.time()-t<60
    shot(host,'away');say('a phone vanished; the offer to let a bot play came after',round(time.time()-t,1),'s');tap(host,f'seat:cover:{seat}')
    r=s.evaluate(ST)['r'];play(left,lambda S:S[0].get('r',0)>r);say('bot covered')
    n=phone(b,'AlexNew');tap(n,'friends');n.fill('#nm','Alex');n.fill('#cd',code);tap(n,'joinroom');n.wait_for_selector(f'[data-a="claim:{seat}"]',timeout=15000);shot(n,'claim');tap(n,f'claim:{seat}');n.wait_for_function("__whizz.S().net",timeout=15000);say('a new phone took the seat',n.evaluate(ST));ps=[h,s,j,n]
    S=play(ps,lambda S:all(x.get('ph')=='over' for x in S),400);say('finished on all four',len({p.evaluate("JSON.stringify(__whizz.S().g.players.map(p=>[p.name,p.pts]))") for p in ps})==1)
    host=[p for p in ps if p.evaluate(ST)['host']][0]
    for p in ps:
        for _ in range(20):
            if p.query_selector('.over'):break
            step(p);p.wait_for_timeout(100)
    shot(host,'over');tap(host,'again');play(ps,lambda S:all(x.get('ph')!='over' and x.get('r')==1 for x in S),30);say('rematch started for everyone');print('errors',errs)
  finally:sig.kill()
