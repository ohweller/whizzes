# Time of every Expert decision in Chrome slowed down 6 times. python3 sim/chrome.py [games] [set]
import subprocess,sys,tempfile,os
from playwright.sync_api import sync_playwright
root=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');n=int((sys.argv+['12'])[1]);st=(sys.argv+['12','1'])[2]
js="""import * as E from './src/engine.js';import {decide} from './src/bots.js';
window.run=(s,set)=>{const o=[],r=Math.random,b=()=>set==='m'?1+Math.floor(r()*4):+set,g=E.newGame({seed:s*7919+1,books:{g:b(),b:b(),r:b(),y:b(),p:b()},events:s%2>0,players:[0,1,2,3].map(i=>({name:'p'+i,bot:i%2?'hard':'ace'}))});
while(g.phase!=='over'){const i=E.waitingOn(g)[0],p=g.players[i],q=p.asks[0]?.k||'',t=performance.now(),a=decide(g,i);const d=performance.now()-t;if(p.bot==='ace'&&(g.phase==='shop'&&!q||q==='peek'||g.phase==='draw'&&!q&&E.fizzleChance(g,p)>0))o.push([q||g.phase+(g.round===9?'9':''),d]);E.act(g,i,a);}return o;};"""
out=tempfile.mktemp(suffix='.js');subprocess.run(['node','-e',"require('esbuild').buildSync({stdin:{contents:process.argv[1],resolveDir:'.'},bundle:true,minify:true,format:'iife',outfile:process.argv[2]})",js,out],cwd=root,check=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page();c=pg.context.new_cdp_session(pg);c.send('Emulation.setCPUThrottlingRate',{'rate':6});pg.add_script_tag(path=out);T={}
    for s in range(n):
        for k,d in pg.evaluate("([s,x])=>run(s,x)",[s,st]):T.setdefault(k,[]).append(d)
    for k,l in T.items():
        first=l[0];l.sort();print(f"{k:6s} {len(l):5d} decisions  middle {l[len(l)//2]:.1f} ms  95% {l[int(len(l)*.95)]:.1f}  99% {l[int(len(l)*.99)]:.1f}  most {l[-1]:.1f}  (first {first:.1f})")
    b.close()
