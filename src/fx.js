// Animations and sounds. Self-contained: nothing here reads the game or waits for anything.
// fx.sync(facts) after every render spots moments by itself; fx.play(name, opts) is for taps and draws.
// Rules kept here: only transform and opacity move, every element and timer is cleaned up,
// nothing takes a tap, and no effect ever depends on something the player cannot see.
const $=s=>typeof s==='string'?document.querySelector(s):s;
const rand=(a,b)=>a+Math.random()*(b-a),pickOne=a=>a[Math.floor(Math.random()*a.length)];
const PIN='#road .pin.you',PINBITS='#road .pin.you>*',NOW='#road .stone.now .sf';
const K='ogbryp';
let opt={sound:true,motion:'full',fast:false};
const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion:reduce)'):{matches:false};
export const level=()=>reduced.matches?'off':opt.motion;
const full=()=>level()==='full';

/* ---------- sound: every noise is made from oscillators and filtered hiss ---------- */
const CEIL=.4,MAXV=26;let ac=null,desk=null,voices=0,lastHop=0;
// A mixing desk with a soft ceiling, so stacked sounds can never get louder than CEIL.
function makeDesk(ctx){const inp=ctx.createGain(),sh=ctx.createWaveShaper(),c=new Float32Array(1025);inp.gain.value=.8;
  for(let i=0;i<1025;i++)c[i]=CEIL*Math.tanh((i/512-1)/CEIL);sh.curve=c;inp.connect(sh).connect(ctx.destination);
  const hiss=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),d=hiss.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return{ctx,inp,hiss};}
function voice(k,src,g,t,len,v){const n=k.ctx.currentTime+t;voices++;src.onended=()=>{voices--;src.disconnect();g.disconnect();};
  g.gain.setValueAtTime(.0001,n);g.gain.linearRampToValueAtTime(v,n+Math.min(.012,len*.2));g.gain.exponentialRampToValueAtTime(.0001,n+len);g.connect(k.inp);src.start(n);src.stop(n+len+.02);}
// Each sound wanders a little in pitch and strength, so repeats do not grate.
const player=k=>{const p=1+rand(-.012,.012),vol=rand(.88,1);return{
  note(f,at=0,len=.18,v=.1,type='sine',to=0){if(voices>MAXV)return;const o=k.ctx.createOscillator(),g=k.ctx.createGain(),n=k.ctx.currentTime+at;o.type=type;o.frequency.setValueAtTime(f*p,n);if(to)o.frequency.exponentialRampToValueAtTime(to*p,n+len);o.connect(g);voice(k,o,g,at,len,v*vol);},
  puff(f,at=0,len=.12,v=.06,to=0,q=1.2){if(voices>MAXV)return;const s=k.ctx.createBufferSource(),b=k.ctx.createBiquadFilter(),g=k.ctx.createGain(),n=k.ctx.currentTime+at;s.buffer=k.hiss;s.loop=true;s.loopStart=rand(0,.4);b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f*p,n);if(to)b.frequency.exponentialRampToValueAtTime(to*p,n+len);s.connect(b).connect(g);voice(k,s,g,at,len,v*vol);},
  bell(f,at=0,len=.5,v=.06){this.note(f,at,len,v);this.note(f*2.76,at,len*.4,v*.22);},
  knock(f,at=0,v=.12){this.note(f*1.5,at,.09,v,'sine',f*.8);this.puff(f*6,at,.03,v*.5);}};};
const N=[293.66,329.63,369.99,440,493.88,587.33,659.26,739.99,880,987.77,1174.66]; // D major pentatonic
const HUE={o:0,g:1,b:2,r:3,y:4,p:5,k:0};
const SFX={
  bag:s=>{s.puff(700,0,.1,.13,1100);s.puff(900,.1,.1,.13,600);},
  draw(s,o){if(o.colour==='w')return SFX.white(s,o);const i=HUE[o.colour]??0,v=o.value||1;s.note(N[i]*.5,0,.09,.12,'sine',N[i]);s.note(N[i],.05,.2,.1,'triangle');if(v>1)s.note(N[i+2],.12,.22,.08,'triangle');if(v>3)s.bell(N[i+4],.19,.4,.05);},
  // One, two or three soft knocks; the pitch climbs with the whites already showing.
  white(s,o){const v=o.value||1,f=150*2**((o.heat||0)/14);for(let i=0;i<v;i++)s.knock(f*(1-i*.09),i*.085,.13+v*.02);if(v===3)s.note(f*.5,.17,.3,.14,'sine',f*.36);
    if(o.room===0)SFX.near(s);else if(o.room<=2)for(let i=0;i<(3-o.room)*2;i++)s.puff(2600,.3+i*.055,.03,.035);},
  near:s=>{for(let i=0;i<6;i++)s.puff(2900,.26+i*.04,.025,.035);s.puff(1900,.56,.34,.05,500,.8);s.note(880,.56,.26,.035,'sine',520);},
  // Glug, glug, a silly raspberry, then one last drip.
  fizzle:s=>{[210,270,240,330].forEach((f,i)=>s.note(f,i*.075,.08,.12,'sine',f*1.7));for(let i=0;i<11;i++)s.note(150-i*7,.32+i*.042,.04,.07,'sawtooth',120-i*6);s.puff(900,.3,.5,.05,250);s.note(620,1,.09,.09,'sine',1300);},
  hop:(s,o)=>{const t=performance.now();if(t-lastHop<70)return;lastHop=t;s.note(330+(o.n||0)*5,0,.045,.035,'triangle');},
  rubyspace:s=>{s.bell(N[8],0,.4,.05);s.bell(N[10],.09,.5,.04);},
  ruby:s=>{s.bell(N[7],0,.35,.05);s.bell(N[9],.08,.5,.05);},
  stop:s=>{s.note(N[3],0,.18,.09,'triangle');s.note(N[0],.12,.36,.1,'triangle');},
  stop7:s=>{[0,2,3,5].forEach((n,i)=>s.note(N[n],i*.085,.24,.085,'triangle'));s.bell(N[8],.36,.7,.05);},
  bigpot:s=>{[3,5,7].forEach((n,i)=>s.note(N[n],i*.1,.3,.08,'triangle'));s.note(N[0]*.5,.2,.5,.08);},
  die:s=>{[0,.07,.16,.28,.43].forEach((t,i)=>s.knock(420+(i%2)*110,t,.085-i*.009));s.bell(N[7],.56,.4,.045);},
  pick:(s,o)=>{const f=N[HUE[o.colour]??2];s.note(f,0,.09,.07,'triangle');s.puff(1800,0,.03,.03);},
  buy:(s,o)=>{const n=Math.min(3,o.count||1);for(let i=0;i<n;i++){s.note(520,.1+i*.09,.1,.07,'sine',260);s.knock(170,.24+i*.09,.12);}s.puff(700,.3+n*.09,.1,.04,1000);},
  flask:s=>{[300,380,470,590].forEach((f,i)=>s.note(f,i*.065,.075,.09,'sine',f*1.5));s.puff(1200,.24,.16,.03,2400);},
  shake:s=>{for(let i=0;i<7;i++){s.puff(rand(1300,2100),i*.07,.05,.06);s.knock(rand(210,300),i*.07+.015,.045);}},
  push:s=>{s.puff(400,0,.45,.07,1500,.7);s.note(N[1],.16,.16,.05,'triangle');s.note(N[4],.27,.26,.06,'triangle');},
  phew:s=>{s.puff(1700,0,.32,.05,520,.8);s.note(740,.02,.26,.03,'sine',470);},
  round:s=>{s.note(N[0],0,.18,.08,'triangle');s.note(N[3],.1,.3,.08,'triangle');},
  lastround:s=>{[0,.42].forEach(t=>{s.bell(N[0],t,.9,.09);s.note(N[0]*.5,t,.7,.07);});s.bell(N[3],.84,1.1,.08);},
  waiting:s=>{s.bell(N[5],0,.3,.06);s.bell(N[7],.15,.45,.06);},
  win:s=>{[0,2,3,5,3,5,7].forEach((n,i)=>s.note(N[n],[0,.12,.24,.36,.56,.68,.8][i],i===6?.8:.22,.085,'triangle'));s.note(N[0]*.5,.36,.4,.09);s.note(N[0]*.5,.8,.8,.09);s.bell(N[10],.95,.9,.035);},
  lose:s=>{s.note(N[4],0,.3,.07,'triangle');s.note(N[3],.2,.3,.07,'triangle');s.note(N[0],.42,.8,.08,'triangle');s.note(N[0]*.5,.42,.9,.06);}
};
// The browser only allows sound after a tap, so the desk is built on the first one.
function wake(){if(!opt.sound||document.hidden)return;try{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();desk=makeDesk(ac);}if(ac.state!=='running')ac.resume().catch(()=>{});}catch{}}
function sound(name,o){if(!opt.sound||!ac||document.hidden||!SFX[name])return;const go=()=>{try{SFX[name](player(desk),o);}catch{}};
  if(ac.state==='running')go();else{const t=performance.now();ac.resume().then(()=>{if(performance.now()-t<250&&!document.hidden)go();}).catch(()=>{});}}
/** For tests: play one sound into an OfflineAudioContext. */
export const renderSound=(ctx,name,o={})=>{voices=0;SFX[name](player(makeDesk(ctx)),o);};

/* ---------- pictures ---------- */
const live=new Set(),timers=new Set(),MAXE=70;let low,high;
const later=(f,ms)=>{const t=setTimeout(()=>{timers.delete(t);f();},ms);timers.add(t);return t;};
const after=(ms,f)=>ms>0?later(f,ms):f();
function layers(){if(low?.isConnected)return;const mk=c=>{const d=document.createElement('div');d.className='fx '+c;d.setAttribute('aria-hidden','true');document.body.append(d);return d;};low=mk('fx-low');high=mk('fx-high');}
const svg=(d,vb='0 0 24 24')=>`<svg viewBox="${vb}">${d}</svg>`;
const ART={
  pot:svg('<path d="M5 13H43C46 27 40 38 34 39H14C8 38 2 27 5 13z" class="fx-pot"/><path d="M13 39l-3 5M35 39l3 5" class="fx-leg"/><path d="M2 12H46" class="fx-rim"/><path d="M11 20c0 6 2 9 4 11" class="fx-shine"/>','0 0 48 46'),
  lid:svg('<path d="M4 12C8 3 36 3 40 12z" class="fx-pot"/><circle cx="22" cy="3" r="3" class="fx-knob"/>','0 0 44 14'),
  rat:svg('<path d="M3 17C-6 15-5 4 3 6" class="fx-tail"/><path d="M3 20C3 9 15 7 23 11L36 18C36 21 32 21 28 21H5C3 21 3 21 3 20z" class="fx-rat"/><circle cx="22" cy="10" r="4" class="fx-ear"/><circle cx="29" cy="15.500" r="1.300" class="fx-eye"/>','0 0 38 24'),
  drop:svg('<path d="M12 2c4 7 7 10 7 14a7 7 0 0 1-14 0c0-4 3-7 7-14z" class="fx-w"/>'),
  gem:svg('<path d="M6 4h12l5 6-11 12L1 10z" class="fx-r"/>'),
  star:svg('<path d="M12 1c1 7 4 10 11 11-7 1-10 4-11 11-1-7-4-10-11-11 7-1 10-4 11-11z" class="fx-b"/>'),
  die:svg('<rect x="2" y="2" width="20" height="20" rx="5" class="fx-d"/><g class="fx-i"><circle cx="7.500" cy="7.500" r="2"/><circle cx="16.500" cy="7.500" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="7.500" cy="16.500" r="2"/><circle cx="16.500" cy="16.500" r="2"/></g>')
};
// Where something sits once its own entrance has finished (page boxes ignore running transforms).
function box(e){e=$(e);if(!e)return null;
  if(!(e instanceof HTMLElement)){const r=e.getBoundingClientRect();return r.width?{x:r.left+r.width/2,y:r.top+r.height/2,l:r.left,t:r.top,w:r.width,h:r.height}:null;}
  let l=0,t=0,n=e;while(n){l+=n.offsetLeft;t+=n.offsetTop;const cs=getComputedStyle(n),f=cs.position==='fixed';if(cs.translate!=='none'){const[a,b='0']=cs.translate.split(' ');l+=parseFloat(a)*(a.endsWith('%')?n.offsetWidth/100:1);t+=parseFloat(b)*(b.endsWith('%')?n.offsetHeight/100:1);}const p=f?null:n.offsetParent;for(let q=n.parentElement;q&&!f;q=q.parentElement){if(q!==document.body&&q!==document.documentElement){l-=q.scrollLeft;t-=q.scrollTop;}if(q===p)break;}if(!p&&!f){l-=scrollX;t-=scrollY;}n=p;}
  const w=e.offsetWidth,h=e.offsetHeight;return w?{x:l+w/2,y:t+h/2,l,t,w,h}:null;}
// Inside a scrolling sheet, only decorate what is actually in view.
const inView=e=>{const p=box(e),w=box(e?.closest('.sb'));return p&&(!w||(p.t>=w.t&&p.t+p.h<=w.t+w.h))?p:null;};
const speed=()=>opt.fast?.65:1;
function run(node,kf,ms,o={},own=true){if(!node?.animate)return null;let a;try{a=node.animate(kf,{duration:ms*speed(),delay:(o.delay||0)*speed(),easing:o.ease||'ease-out',fill:own?'both':'none',iterations:o.times||1});}catch{return null;}
  live.add(a);const end=()=>{live.delete(a);if(own)node.remove();};a.onfinish=end;a.oncancel=end;return a;}
const move=(sel,kf,ms,o)=>{const e=$(sel);return e&&run(e,kf,ms,o,false);};
function put(layer,cls,x,y,size,html=''){if(live.size>MAXE)return null;layers();const d=document.createElement('div');d.className='fx-p '+cls;d.style.cssText=`left:${x-size/2}px;top:${y-size/2}px;width:${size}px;height:${size}px`;d.innerHTML=html;layer().append(d);return d;}
const L=()=>low,H=()=>high,at=(x,y,s=1,r=0)=>`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s}) rotate(${r}deg)`;
const ring=(p,cls,size=70,o={})=>run(put(o.layer||L,'fx-ring '+cls,p.x,p.y,size),[{transform:'scale(.45)',opacity:.75},{transform:`scale(${o.to||1.5})`,opacity:0}],o.ms||420,o);
// Bits fly up and outwards only, away from the words underneath.
const burst=(p,n,cls,o={})=>{for(let i=0;i<n;i++){const a=(o.a0??200)+((o.a1??340)-(o.a0??200))*(n>1?i/(n-1):.5)+rand(-8,8),d=(o.d||54)*rand(.8,1.15),x=Math.cos(a*Math.PI/180)*d,y=Math.sin(a*Math.PI/180)*d,r0=(o.r0??.5);
  run(put(o.layer||L,cls,p.x,p.y,o.size||9,o.art||''),[{transform:at(x*r0,y*r0,.4),opacity:0},{transform:at(x*.8,y*.8,1),opacity:1,offset:.35},{transform:at(x,y+(o.fall||0),.3,o.spin||0),opacity:0}],o.ms||480,{delay:(o.delay||0)+(o.step||0)*i});}};
const tag=(t,p,layer=L)=>{const d=put(layer,'fx-tag',p.x,p.y,0);if(!d)return;d.textContent=t;run(d,[{transform:'translate(-50%,-50%) scale(.6)',opacity:0},{transform:'translate(-50%,-50%) scale(1.06)',opacity:1,offset:.14},{transform:'translate(-50%,-50%) scale(1)',opacity:1,offset:.75},{transform:'translate(-50%,-80%) scale(1)',opacity:0}],900);};
const wave=(sel,k=1.8,step=28)=>document.querySelectorAll(sel).forEach((e,i)=>run(e,[{transform:'none'},{transform:`scaleY(${k})`},{transform:'none'}],240,{delay:i*step},false));
const nudge=(sel,px,n,ms)=>move(sel,Array.from({length:n*2+1},(_,i)=>({transform:`translateX(${i===0||i===n*2?0:(i%2?px:-px)*(1-i/(n*2+1))}px)`})),ms);
const banner=()=>{const s=$('.sheet');if(s)return[{x:innerWidth/2,y:32},H];const b=box('.scene');return[{x:b?b.x:innerWidth/2,y:(b?b.t:0)+Math.max(78,Math.min(94,(b?b.h:0)*.36))},L];};
// The pin parts only: they have no place of their own, so moving them cannot lose the pin.
const pinMove=(kf,ms,o)=>document.querySelectorAll(PINBITS).forEach(e=>run(e,kf,ms,o,false));
const smallChip=(k,s)=>`<span class="chip c-${k}" style="--s:${s}px"><svg viewBox="0 0 24 24"><use href="#i-${k}"/></svg></span>`;
const sweat=(d=0)=>{const p=box(PIN);if(p)[[15,-6,0],[-16,-9,110]].slice(0,full()?2:1).forEach(([x,y,t])=>run(put(L,'',p.x+x,p.y+y,12,ART.drop),[{transform:at(0,0,.3),opacity:0},{transform:at(x*.5,-9),opacity:1,offset:.35},{transform:at(x,8,.8),opacity:0}],520,{delay:d+t}));};
const VIS={
  bag(o){move(o.el||'.bagshake .ic',[{transform:'none'},{transform:'rotate(-9deg) scale(1.04,.95)'},{transform:'rotate(8deg) scale(.96,1.05)'},{transform:'rotate(-4deg)'},{transform:'none'}],260);},
  draw(o){if(o.colour==='w')return VIS.white(o);const e=o.el||'.pop .chip',p=box(e);if(!p)return;const c='c-'+o.colour;ring(p,c,84,{delay:110,to:1.3});if(full())burst(p,o.big?8:5,'fx-dot '+c,{r0:.75,d:o.big?72:62,delay:130});
    if(o.big)move(e,[{transform:'none'},{transform:'scale(1.12)'},{transform:'none'}],260,{delay:200});},
  // The bigger the white, the harder it lands.
  white(o){const e=o.el||'.pop .chip',v=o.value||1,p=box(e);
    if(v===1)move(e,[{transform:'none'},{transform:'translateY(5px)'},{transform:'none'}],200,{delay:190});
    if(v===2)move(e,[{transform:'none'},{transform:'rotate(-11deg)'},{transform:'rotate(10deg)'},{transform:'none'}],300,{delay:170});
    if(v>=3){move(e,[{transform:'none'},{transform:'translateY(-12px) scale(1.1)'},{transform:'translateY(5px) scale(1.06,.9)',offset:.6},{transform:'none'}],340,{delay:150});if(p&&full())burst({x:p.x,y:p.y+p.h*.3},6,'fx-dot fx-dust',{a0:180,a1:360,r0:.8,d:64,size:10,delay:340,ms:340});}
    if(o.room===0)return VIS.near(o);if(o.room<=2)nudge('.pips',o.room===1?3:2,o.room===1?4:2,o.room===1?340:220);},
  near(o){wave('.pips i',2,26);sweat(Math.max(200,o.land||0));},
  phew(){sweat();},
  // A little pot boils over in the empty end of the card: bubbles, the lid flies, then it sits down crooked.
  fizzle(o){const card=box('.pop'),say=box('.pop .say');if(card){const room=say?card.l+card.w-(say.l+say.w)-20:0,z=Math.min(56,room),X=card.l+card.w-14-Math.max(z,40)/2,Y=card.y+10,top=z>=34?Y-z*.42:card.t+6;
      if(z>=34){run(put(L,'fx-foot2',X,Y,z,ART.pot),[{transform:'scale(.6)',opacity:0},{transform:'scale(1.08,.94)',opacity:1,offset:.12},{transform:'rotate(-5deg)',opacity:1,offset:.2},{transform:'rotate(5deg)',opacity:1,offset:.28},{transform:'rotate(-4deg)',opacity:1,offset:.36},{transform:'none',opacity:1,offset:.46},{transform:'none',opacity:1,offset:.9},{transform:'none',opacity:0}],1250);
        run(put(L,'fx-lid',X,Y-z*.34,z*.92,ART.lid),[{transform:at(0,0),opacity:0},{transform:at(0,0),opacity:1,offset:.12},{transform:at(1,-4,1,-6),opacity:1,offset:.26},{transform:at(4,-50,1,170),opacity:1,offset:.45},{transform:at(2,-2,1,368),opacity:1,offset:.66,easing:'ease-out'},{transform:at(3,-1,1,374),opacity:1,offset:.72},{transform:at(3,-1,1,371),opacity:1,offset:.9},{transform:at(3,-1,1,371),opacity:0}],1250,{ease:'ease-in-out'});}
      for(let i=0,n=full()?9:4;i<n;i++){const s=rand(7,15),x=rand(-20,20);run(put(L,'fx-bub',X+x*.7,top,s),[{transform:at(0,4,.2),opacity:0},{transform:at(x*.2,-16),opacity:1,offset:.35},{transform:at(x*.5,-46,1.2),opacity:.9,offset:.9},{transform:at(x*.5,-48,1.7),opacity:0}],rand(440,600),{delay:260+i*(full()?50:90)});}}
    const q=box(PIN);if(q){burst({x:q.x,y:q.t+4},full()?4:2,'fx-dot fx-smoke',{size:13,d:30,delay:300,ms:540});later(()=>pinMove([{transform:'none'},{transform:'rotate(20deg)'},{transform:'rotate(-15deg)'},{transform:'rotate(9deg)'},{transform:'none'}],560),(o.land||0)+40);}},
  rubyspace(){const p=box(PIN);if(!p)return;burst({x:p.x,y:p.t+4},full()?5:3,'',{art:ART.gem,size:13,d:38,ms:520});pinMove([{transform:'none'},{transform:'translateY(-8px)'},{transform:'none'}],300);move('.stop .pay .st:last-child',[{transform:'none'},{transform:'scale(1.25)'},{transform:'none'}],300,{delay:80});},
  ruby(o){const e=o.el||'.mine .st:last-child .ic, .purse .st:last-child .ic',p=box(e);if(!p)return;move(e,[{transform:'none'},{transform:'scale(1.35) rotate(-8deg)'},{transform:'none'}],320);run(put($(e).closest('.sheet')?H:L,'',p.l,p.t+1,13,ART.star),[{transform:at(0,0,.2),opacity:0},{transform:at(0,0,1.1,45),opacity:1,offset:.4},{transform:at(0,0,.2,90),opacity:0}],480);},
  // The pin sits down on its stone and a gold ripple runs outwards from it, never across the number.
  stop(){const p=box(NOW);pinMove([{transform:'translateY(-9px)'},{transform:'scale(1.12,.86)'},{transform:'none'}],280);if(p){const d=put(L,'fx-ring fx-rip',p.x,p.y,p.w);if(d){d.style.height=p.h+'px';d.style.top=p.t+'px';run(d,[{transform:'scale(1.02)',opacity:0},{transform:'scale(1.06)',opacity:1,offset:.3},{transform:'scale(1.55)',opacity:0}],480,{delay:110});}}},
  stop7(){VIS.stop();wave('.pips i',2.2,40);const[p,l]=banner();tag('Exactly 7!',p,l);if(full())for(const a of[160,-20])burst(p,3,'',{art:ART.star,layer:l,size:13,d:84,a0:a,a1:a+40,ms:600,step:30});},
  bigpot(){const e=$('.got>div:first-child .ic'),p=box(e);if(!p)return;move('.got>div:first-child b',[{transform:'none'},{transform:'scale(1.16)'},{transform:'none'}],380);move(e,[{transform:'none'},{transform:'scale(1.4) rotate(72deg)'},{transform:'rotate(72deg)'}],460);burst(p,full()?5:3,'',{art:ART.star,layer:H,d:40,a0:180,a1:320,size:11,delay:100,ms:520});},
  // The die tumbles along the empty middle of its own line and never over the prize.
  die(){const li=[...document.querySelectorAll('.res1 li')].find(e=>/die/i.test(e.firstElementChild?.textContent||'')),p=li&&inView(li);if(!p)return;const a=box(li.firstElementChild),b=box(li.lastElementChild),x0=a.l+a.w+16,x1=b.l-18;if(x1-x0<20)return;const d=Math.min(100,x1-x0);
    run(put(H,'',x1,p.y,20,ART.die),[{transform:at(-d,-8,1,-300),opacity:0},{transform:at(-d*.7,2,1,-200),opacity:1,offset:.2},{transform:at(-d*.4,-7,1,-110),opacity:1,offset:.4},{transform:at(0,0,1,0),opacity:1,offset:.65},{transform:at(0,0),opacity:1,offset:.88},{transform:at(0,0,.7),opacity:0}],900);},
  pick(){move('.slots>button:last-of-type',[{transform:'translateY(-14px) scale(1.12)'},{transform:'translateY(2px) scale(1,.93)'},{transform:'none'}],240);},
  // Copies fly, because the stall itself is gone the moment you pay.
  buy(){const bag=$('.dock [data-a=bagall]'),b=box(bag),chips=[...document.querySelectorAll('.slots .chip')].map(e=>[e,box(e)]).filter(x=>x[1]);if(!b||!chips.length)return;
    const g=put(H,'fx-bag',b.x,b.y,b.w);if(g){g.append(bag.firstElementChild.cloneNode(true));run(g,[{transform:'none',opacity:1},{transform:'none',opacity:1,offset:.5},{transform:'scale(1.14,.86)',opacity:1,offset:.64},{transform:'scale(.95,1.08)',opacity:1,offset:.78},{transform:'none',opacity:0}],620);}
    chips.forEach(([e,p],i)=>{const c=put(H,'',p.x,p.y,p.w);if(!c)return;c.append(e.cloneNode(true));const x=b.x-p.x,y=b.y-p.y;run(c,[{transform:'none',opacity:1},{transform:at(x*.6,y-52,.9,90),opacity:1,offset:.5,easing:'ease-in'},{transform:at(x,y-6,.45,170),opacity:1,offset:.95},{transform:at(x,y,.3,180),opacity:0}],400,{delay:i*70});});},
  // The white is whisked out where it lies, then the bag bumps as it lands back inside.
  flask(){const f=box('.tool.fl .ic'),c=$('.newest .chip'),p=box(c);if(f)for(let i=0;i<(full()?4:2);i++)run(put(L,'fx-bub',f.x+rand(-9,9),f.y-6,rand(5,9)),[{transform:at(0,0,.3),opacity:0},{transform:at(rand(-5,5),-8),opacity:.9,offset:.4},{transform:at(rand(-8,8),-18,1.2),opacity:0}],400,{delay:i*60});
    if(p){const d=put(L,'',p.x,p.y,p.w);if(d){d.append(c.cloneNode(true));run(d,[{transform:'none',opacity:1},{transform:at(0,-5,1.12,-40),opacity:1,offset:.35},{transform:at(0,0,.15,-260),opacity:0}],360,{ease:'ease-in'});}}
    move('.tool.see .ic',[{transform:'none'},{transform:'scale(1.18,.84)'},{transform:'scale(.95,1.1)'},{transform:'none'}],260,{delay:300});},
  shake(o){move(o.el||'.bagshake .ic',[0,-13,12,-11,10,-7,5,0].map((r,i)=>({transform:`translateY(${i%2?-7:0}px) rotate(${r}deg)`})),520);},
  // A rat scurries in behind you and shoves.
  push(o){const p=box(PIN);if(p){const x=p.l-16,y=p.t+p.h-6;run(put(L,'',x,y,42,ART.rat),[{transform:at(-46,0),opacity:1},{transform:at(-30,-4,1,-6),offset:.12},{transform:at(-15,0,1,4),offset:.24},{transform:at(-3,-3,1,-4),offset:.34},{transform:at(4,0),offset:.44},{transform:at(0,0),opacity:1,offset:.6},{transform:at(0,0),opacity:1,offset:.7},{transform:at(-46,0),opacity:1}],900,{ease:'linear'});
      pinMove([{transform:'none'},{transform:'translateX(9px) rotate(14deg)'},{transform:'rotate(-7deg)'},{transform:'none'}],340,{delay:350});if(full())burst({x:x-4,y:y+8},3,'fx-dot fx-dust',{a0:185,a1:240,d:20,size:7,delay:330,ms:340});}
    if(o.n)tag(`Rat tails +${o.n}`,...banner());},
  round(){move('.rd b',[{transform:'none'},{transform:'scale(1.08)'},{transform:'none'}],320);move('.btn.go',[{transform:'none'},{transform:'scale(1.03)'},{transform:'none'}],320,{delay:120});},
  lastround(){move('.rd',[{transform:'none'},{transform:'scale(1.1)'},{transform:'none'},{transform:'scale(1.05)'},{transform:'none'}],800);const c=box('#road .cabin');if(c)burst(c,full()?6:3,'',{art:ART.star,size:12,d:40,ms:640,step:50});},
  waiting(){move('.btn.go',[{transform:'none'},{transform:'translateY(-4px)'},{transform:'none'},{transform:'translateY(-2px)'},{transform:'none'}],420);},
  // Chips flutter down either side of the heading and are gone before the scores.
  win(){const r=box('.ohero');if(!r)return;const n=full()?14:6,h=r.h;for(let i=0;i<n;i++){const s=rand(18,28),x=r.l+r.w*(i%2?rand(.77,.97):rand(.03,.23));run(put(H,'',x,-18,s,smallChip(K[i%6],s)),[{transform:at(0,0,1,rand(-40,40)),opacity:1},{transform:at(rand(-16,16),h*.6,1,rand(-160,160)),opacity:1,offset:.7},{transform:at(rand(-22,22),h*.92,.8,rand(-260,260)),opacity:0}],rand(1200,1800),{delay:rand(0,600),ease:'cubic-bezier(.3,.3,.7,1)'});}
    move('.ohero .cabin',[{transform:'none'},{transform:'translateY(-6px) scale(1.04)'},{transform:'scale(1.04,.95)'},{transform:'none'}],520,{delay:120});move('.ohero h1',[{transform:'scale(.9)'},{transform:'scale(1.05)'},{transform:'none'}],420);},
  // Losing is quiet: evening light warms up in the cabin windows.
  lose(){document.querySelectorAll('.ohero .glow, .ohero .glow2').forEach(e=>run(e,[{opacity:.25},{opacity:1}],1100,{ease:'ease-in-out'},false));move('.ohero h1',[{opacity:.3},{opacity:1}],500);}
};

/* ---------- api ---------- */
/** Play one moment. Never throws, never blocks. opts: el, colour, value, big, heat, room, n, count, delay (ms). */
export function play(name,o={}){after(o.delay||0,()=>{sound(name,o);if(level()!=='off'&&!document.hidden&&Object.hasOwn(VIS,name))try{VIS[name](o);}catch(e){console.warn('fx',name,e);}});}
/** Stop everything and remove every element and timer. */
export function clear(){for(const t of timers)clearTimeout(t);timers.clear();for(const a of[...live])a.cancel();live.clear();low?.replaceChildren();high?.replaceChildren();}
let was=null;
/** Tell fx what is on screen after a render; it works out which moments have just happened. */
export function sync(s){const on=opt.sound,lv=level();opt={sound:!!s.sound,motion:['full','calm','off'].includes(s.motion)?s.motion:'full',fast:!!s.fast};
  if(document.body.dataset.motion!==level())document.body.dataset.motion=level();
  if(lv!==level()&&level()==='off')clear();if(!opt.sound&&on&&ac)ac.suspend().catch(()=>{});if(opt.sound&&!on){wake();sound('pick',{});}
  const b=was;was=s;if(b&&b.screen!==s.screen)clear();if(!s.game||!b||b.game!==s.game){s.seen=s.result?.round;return;}
  if(s.dice&&s.dice!==b.dice&&!String(s.dice).endsWith('wait'))sound(String(s.dice).endsWith('die')?'die':'ruby',{});
  if(s.intro>b.intro){play(s.last?'lastround':'round');if(s.push)play('push',{n:s.push,delay:s.last?700:200});}
  // Got away with it: a safe chip when the odds shown just before were bad.
  if(s.drawn>b.drawn&&s.round===b.round&&b.risk>=.4&&!s.boom&&s.room>0)play('phew',{delay:420*speed()});
  const stopped=s.out&&!b.out&&s.round===b.round;if(stopped)play(s.white===7?'stop7':'stop');
  const r=s.result;if(r&&r.round!==b.seen&&$('.res1')){let d=stopped?500:150;s.seen=r.round;if(r.big)play('bigpot',{delay:d});else if(r.ruby)play('ruby',{delay:d,el:'.got>div:nth-child(2) .ic'});}
  else{s.seen=b.seen;if(s.rubies>b.rubies&&!r&&!s.over)play('ruby');}
  if(s.over&&!b.over)play(s.won?'win':'lose');}
if(typeof document!=='undefined'){
  for(const t of['pointerup','touchend','click','keydown'])addEventListener(t,wake,{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();ac?.suspend().catch(()=>{});}else if(opt.sound&&ac)ac.resume().catch(()=>{});});
  reduced.addEventListener?.('change',()=>{document.body.dataset.motion=level();if(level()==='off')clear();});
}
export const fx={play,sync,clear,level,renderSound,busy:()=>({live:live.size,timers:timers.size,nodes:document.querySelectorAll('.fx-p').length})};
