# Draws the app icons from the house in src/scene.js.  python3 tools/make-icons.py
import subprocess,os
from playwright.sync_api import sync_playwright
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
cabin,fir=subprocess.check_output(['node','--input-type=module','-e',"import {cabin,fir} from './src/scene.js';console.log(cabin+'@@@'+[[12,74,30],[24,75,44],[90,75,30],[79,74,22]].map(a=>fir(...a)).join(''))"],text=True).split('@@@')
css=open('src/style.css').read()
def page(k,r):return f'''<meta charset="utf-8"><style>{css} html,body{{background:none!important;margin:0}}svg{{display:block;width:100vw;height:100vh}}</style><body data-theme="day"><svg viewBox="0 0 100 100"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5FAAD3"/><stop offset="1" stop-color="#DCEEF0"/></linearGradient><clipPath id="c"><rect width="100" height="100" rx="{r}"/></clipPath></defs><g clip-path="url(#c)"><rect width="100" height="100" fill="url(#s)"/>
<g transform="translate(50 50) scale({k}) translate(-50 -50)"><path d="M-40 72L-8 34 10 52 28 24 46 50 66 30 84 50 102 32 140 72z" class="ml"/><path d="M28 24L20 35 25 33 29 38 33 34 37 37zM66 30L58 38 63 37 67 41 71 36 75 39zM-8 34L-15 42 -9 41 -5 44 0 42z" class="sl2"/><path d="M-60 72C-10 62 40 64 160 72V160H-60z" class="g2"/>{fir}<path d="M40 81C44 92 32 96 28 130H76C72 100 57 92 52 81z" class="rd1"/><g transform="translate(47.5 82) scale(.81)">{cabin}</g></g></g></svg>'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for n,s,k,r in [('icon-180',180,1.06,0),('icon-192',192,1.06,22),('icon-512',512,1.06,22),('icon-maskable-512',512,.8,0)]:
        g=b.new_page(viewport={'width':s,'height':s});g.set_content(page(k,r));g.screenshot(path=n+'.png',omit_background=True);g.close()
    b.close()
