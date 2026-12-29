# Monkey taps: anything on screen, any time, plus Back, refresh, double taps, turning the phone, typing junk.
#   python3 test/monkey.py solo|pass|room [seed] [seconds]
import sys,os,random,time,json,collections
MODE=(sys.argv+['solo'])[1];SEED=int((sys.argv+['','1'])[2] if len(sys.argv)>2 else 1);SECS=int(sys.argv[3]) if len(sys.argv)>3 else 120
from friends import *
random.seed(SEED);bad=collections.Counter();hit=collections.Counter();log=collections.deque(maxlen=14)
# every tappable thing that a finger could really reach right now
FIND="""()=>[...document.querySelectorAll('[data-a],button,summary,input,select,a[href]')].map((e,i)=>{e.dataset.mk=i;const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
 if(!r.width||e.closest('[inert]')||x<0||y<0||x>innerWidth||y>innerHeight)return null;const t=document.elementFromPoint(x,y);if(!t||!(e===t||e.contains(t)))return null;
 return{i,a:e.dataset.a||e.tagName,x,y,type:e.tagName==='INPUT'?e.type:''}}).filter(Boolean)"""
# things that must always be true
LOOK="""()=>{const o=[],s=__whizz.S(),g=s.g,app=document.querySelector('#app'),txt=document.body.innerText;
 if(txt.trim().length<8)o.push('blank page');if(/undefined|NaN|\\[object|null\\b/.test(txt))o.push('junk text: '+(txt.match(/.{0,25}(undefined|NaN|\\[object|null\\b).{0,15}/)||[''])[0]);
 if(/blame/i.test(txt))o.push('the word');
 if(document.documentElement.scrollWidth>innerWidth+1)o.push('page slides sideways on '+s.screen);
 const live=[...document.querySelectorAll('[data-a]')].filter(e=>!e.closest('[inert]')&&!e.disabled&&e.getBoundingClientRect().width);if(!live.length)o.push('nothing to tap on '+s.screen+' '+(g&&g.phase));
 if(g)for(const p of g.players){if(p.gems<0||p.pts<0||!Number.isFinite(p.pts))o.push('bad number '+p.name+' '+[p.gems,p.coins,p.pts])}
 return o}"""
def monkey(p):
    if p.url.startswith('about'):p.goto(URL)
    r=random.random()
    try:
        if r<.012:log.append('reload');p.reload();p.wait_for_timeout(150);return
        if r<.022:log.append('back');p.go_back(timeout=2500);p.wait_for_timeout(100);return
        if r<.034:v=random.choice([(320,568),(390,664),(390,844),(844,390),(1280,800)]);log.append(str(v));p.set_viewport_size(dict(width=v[0],height=v[1]));p.wait_for_timeout(120);return
        if r<.045:k=random.choice(['Escape','Enter','Tab','Space']);log.append(k);p.keyboard.press(k);return
        L=p.evaluate(FIND)
        if not L:p.wait_for_timeout(200);return
        fast=[e for e in L if e['a'].split(':')[0] in('draw','stop','ans','begin','seen','dice','skipst','roll','buy','buyyes','gems','again','start','setup','resume','pp','ppgo','newroom','startroom')]
        e=random.choice(fast if fast and random.random()<.45 else random.choice([L,[x for x in L if x['a'].split(':')[0] not in('close','chip','spot')] or L]))
        # leaving for another site, or wiping saved data, isn't a bug to find
        if e['a']=='A':return
        hit[e['a'].split(':')[0]]+=1;log.append(e['a'])
        if e['type'] in('text','search'):p.fill(f'[data-mk="{e["i"]}"]',random.choice(['','<b>x</b>','🐟🐟🐟🐟🐟🐟🐟🐟','A very very very long name indeed','ABCD','"\'&']),timeout=1500);return
        n=random.choice([1,1,1,1,2,3]);
        for _ in range(n):p.mouse.click(e['x'],e['y'])
        if random.random()<.05:p.mouse.wheel(0,random.choice([-500,500]))
        p.wait_for_timeout(random.choice([10,40,310,330]))
    except Exception as x:
        if 'Timeout' in str(x) or 'context' in str(x) or 'navigat' in str(x) or 'attached' in str(x):return
        raise
def check(p):
    try:o=p.evaluate(LOOK)
    except Exception:return
    if any('nothing to tap' in x for x in o): # only counts if it lasts
        p.wait_for_timeout(1500)
        try:o=p.evaluate(LOOK)
        except Exception:return
    for x in o:
        bad[x]+=1
        if bad[x]==1:print('!!',p.nm,x,'| after',list(log)[-8:],flush=True);shot(p,f'mk-{MODE}-{SEED}-{len(bad)}')
with sync_playwright() as pw:
    try:
        b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);ne=0;t=time.time();n=0
        if MODE=='room':
            ps=room(b,3)[1];tap(ps[0],'badd');ps[0].wait_for_timeout(300);tap(ps[0],'netstart')
        else:ps=[phone(b,'solo')]
        while time.time()-t<SECS:
            p=random.choice(ps);monkey(p);n+=1;check(p)
            if len(errs)>ne:
                print('ERR',errs[ne][:300],'| after',list(log),flush=True);ne=len(errs)
        # still playable afterwards? a fresh game must start and take a chip
        for p in ps:
            p.goto('about:blank');p.set_viewport_size(dict(width=390,height=700));p.goto(URL);p.wait_for_timeout(500);print(p.nm,'opens on',p.evaluate(ST))
        if MODE=='room': # and the room must still be able to finish its game
            S=[p.evaluate(ST) for p in ps]
            for p in ps:
                r=p.query_selector('[data-a^="rejoin"],[data-a=resume],[data-a^="again:"]')
                if S[ps.index(p)].get('scr')!='game':print('  ',p.nm,'home shows',p.evaluate("[...document.querySelectorAll('[data-a]')].map(e=>e.dataset.a).join(' ')")[:300])
        print(MODE,SEED,'taps',n,'kinds',len(hit),'errors',len(errs),'bad',dict(bad));print('  hit',dict(hit.most_common(70)))
    finally:sig.kill()
