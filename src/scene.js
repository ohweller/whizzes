// The Garden Valley view, drawn once when the page loads. Every colour is a CSS variable, so themes only change style.css.
// The places are worked out the first time they are needed, not while the page opens: esbuild runs a file when require asks for it.
let ART;const art=n=>(ART??={...require('./places-a.js'),...require('./wild.js')})[n];
export const warm=()=>{art('CAMP');};
let sd=1;const rn=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;},f1=n=>+n.toFixed(1);
const pts=a=>a.map((p,i)=>(i?'L':'M')+f1(p[0])+' '+f1(p[1])).join('');
// one far ridge line, softly uneven
const ridge=(seed,y,amp,step)=>{sd=seed;const a=[[-520,340]];let v=0;for(let x=-520;x<=920;x+=step){v=v*.55+(rn()-.5)*amp;a.push([x,y+v+Math.sin(x/97+seed)*amp*.35]);}a.push([920,340]);return pts(a)+'z';};
// one peak: a lit face, a shaded face and a snow cap that follows the same broken ridge line
const peak=(seed,x,top,w,snow)=>{sd=seed;const base=150,h=base-top,L=[],R=[],C=[];for(let i=1;i<=9;i++){const t=i/9;L.push([x-w*t*(.86+rn()*.2),top+h*t]);R.push([x+w*t*(.84+rn()*.22),top+h*t]);C.push([x+(i%2?-1:1)*w*(.05+rn()*.07)+w*.1*t,top+h*t]);}
  const n=snow,a=L.slice(0,n),b=R.slice(0,n),c=C.slice(0,n),low=(p,q,m)=>Array.from({length:m-1},(_,i)=>{const t=(i+1)/m;return[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t+(i%2?-1:1)*h*.045+(rn()-.5)*3];});
  return{lit:pts([[x,top],...R,[C[8][0],base],...[...C].reverse()])+'z',shade:pts([[x,top],...L,[C[8][0],base],...[...C].reverse()])+'z',
    sl:pts([[x,top],...b,...low(b[n-1],c[n-1],4),...[...c].reverse()])+'z',ss:pts([[x,top],...a,...low(a[n-1],c[n-1],4),...[...c].reverse()])+'z'};};
const PK=[[21,-330,40,150,3],[5,-190,58,120,3],[33,-70,30,130,4],[9,60,50,96,3],[14,176,2,138,4],[27,318,44,112,3],[8,440,22,140,4],[41,600,48,130,3],[12,760,34,150,3]].map(a=>peak(...a));
const PO=[0,2,4,6,8,1,3,5,7];
const firD=(x,y,h)=>{const w=h*.2;return`M${f1(x)} ${f1(y-h)}l${f1(w*.62)} ${f1(h*.36)}h${f1(-w*.26)}l${f1(w*.5)} ${f1(h*.3)}h${f1(-w*.3)}l${f1(w*.5)} ${f1(h*.34)}H${f1(x-w*1.06)}l${f1(w*.5)} ${f1(-h*.34)}h${f1(-w*.3)}l${f1(w*.5)} ${f1(-h*.3)}h${f1(-w*.26)}z`;};
const band=(seed,x0,x1,gap,yf,h0,h1,skip)=>{sd=seed;let d='';for(let x=x0;x<x1;x+=gap*(.55+rn()*.9)){if(skip&&skip(x))continue;const h=h0+(h1-h0)*rn()**1.6;d+=firD(x,yf(x)+2,h);}return d;};
const FAR=band(3,-500,900,6.5,x=>124+Math.sin(x/80)*3,8,19),
  MID=band(17,-480,880,11,x=>136+Math.abs(x-210)*.055,13,30,x=>x>150&&x<306);
// single trees get a sunny side
export const fir=(x,y,h)=>`<g transform="translate(${x} ${y}) scale(${(h/40).toFixed(2)})"><path d="M-1.600 1h3.200v-6h-3.200z" class="trunk"/><path d="${firD(0,-3,37)}" class="fir"/><path d="M0 -40l4.600 13.300h-1.900l3.700 11.100h-2.200l3.700 12.600H0z" class="fir2"/></g>`;
// The house at the end of the road: a tall timber gable full of lit glass, a side wing, a stone chimney and a deck.
const STONES=[[31.5,-57,3.6,2],[37,-56,2.6,1.8],[32,-52.5,2.6,1.8],[36.6,-51.6,3.2,2],[31.6,-48,3.4,2],[37,-47,2.6,1.8],[32.6,-43.4,2.8,1.8]].map(([x,y,a,b],i)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" class="${i%2?'st2':'st3'}"/>`).join('');
// The pot over the fire in the cabin's fireplace: the last space. Chips drawn after it is reached float in it.
const LOGS='<path d="M-30 1L24 -7M30 1L-24 -7" class="flog"/>',FLAME='<path d="M-20 -1C-28 -13 -17 -16 -17 -26C-9 -20 -8 -15 -7 -11C-6 -19 0 -22 1 -31C9 -23 9 -16 9 -11C12 -14 14 -18 14 -23C22 -15 26 -10 19 -1z" class="fl1"/><path d="M-12 -1C-16 -8 -10 -11 -9 -16C-4 -12 -4 -8 -3 -6C-1 -11 2 -13 3 -18C8 -12 8 -8 8 -6C11 -8 11 -10 12 -12C16 -7 15 -4 11 -1z" class="fl2"/>';
const RING=[[-34,2,8],[-22,6,8.5],[-8,8,8],[7,8,8.500],[21,6,8],[34,2,8]].map(([x,y,r],i)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${(r*.62).toFixed(1)}" class="${i%2?'st2':'st3'}"/>`).join('');
export const pot=(chips=[],now)=>`<g class="cpot ${now?'on':''}"><ellipse cy="7" rx="52" ry="9" class="shd"/>${LOGS}${FLAME}<g class="steam"><path d="M-14 -88c-7 -7 6 -12 0 -20"/><path d="M4 -90c-7 -8 7 -13 0 -23"/><path d="M20 -87c-6 -6 6 -11 0 -18"/></g>
<path d="M-38 -74C-52 -44 -36 -16 0 -16S52 -44 38 -74z" class="iron"/><path d="M-34 -66C-42 -44 -32 -27 -16 -21C-26 -34 -28 -50 -25 -66z" class="iron2"/><path d="M-40 -62c-13 -2 -15 14 -3 17M40 -62c13 -2 15 14 3 17" class="ihan"/><path d="M-27 -21l-5 13M27 -21l5 13" class="ihan"/>
<ellipse cy="-75" rx="43" ry="11.500" class="iron3"/><ellipse cy="-75" rx="37" ry="8.500" class="brew"/>${chips.slice(-5).map((c,i,a)=>`<g class="c-${c[0]}" transform="translate(${((i-(a.length-1)/2)*15).toFixed(1)} ${-78+(i%2?2.5:-1.5)})"><ellipse rx="8.500" ry="6.500" class="fchip"/><text y="3.800" class="fnum">${c[1]||''}</text></g>`).join('')||'<circle cx="-13" cy="-76" r="3" class="bub"/><circle cx="4" cy="-73.500" r="4" class="bub"/><circle cx="18" cy="-77" r="2.500" class="bub"/>'}
${RING}</g>`;
// The fireplace fills the big window, so the fire and the pot can be seen from the road.
let lastCabin=['',''];
export const cabinArt=(chips,now)=>{const k=chips+'|'+now;if(k!==lastCabin[0])lastCabin=[k,drawCabin(chips,now)];return lastCabin[1];};
const drawCabin=(chips,now)=>`<g class="cabin"><ellipse cx="3" cy="1" rx="56" ry="4" class="shd"/><path d="M34 -62c-4 -5 4 -8 0 -13s5 -8 2 -13" class="smoke"/><path d="M28 -36V-60H40V-30z" class="st1"/>${STONES}<path d="M26.500 -60h15v-3h-15z" class="st2"/>
<path d="M20 -8V-28H49V-8z" class="log2"/><path d="M27 -24.500h8.500v14H27zM38 -24.500h8.500v14H38z" class="glow"/><path d="M31.200 -24.500v14M42.200 -24.500v14M27 -17.500h8.500M38 -17.500h8.500" class="mul"/><path d="M12 -45H43L55 -25.500H16z" class="roof"/><path d="M16 -27.500H54L55.200 -24.800H16z" class="roof2"/>
<path d="M-27 -8V-35L-2 -61 23 -35V-8z" class="log"/><path d="M-22 -9V-35.500L-2 -56 18 -35.500V-9z" class="glow"/><path d="M-22 -9V-20H18V-9z" class="glow2"/><path d="M-22 -22.500H18M-12 -46V-9M8 -46V-9" class="mul"/><path d="M-2 -58V-9" class="beam"/><path d="M-24 -35.500H20M-24.500 -9V-37M20.500 -9V-37M-14 -35.500L-2 -47 10 -35.500" class="beam"/>
<path d="M-9 -34V-49L-2 -55.500 5 -49V-34z" class="st1"/><path d="M-21 -9V-37H17V-9z" class="st1"/><path d="M-19.500 -34h5M-12 -35.500h6M8 -35.500h6M-20 -28h3.500M12.500 -27h3.500M-20 -20h3.500M12.500 -19h3.500M-20 -13h3.500M12.500 -13h3.500M-6 -44h4M0 -48h3" class="stl"/><path d="M-15.500 -9V-31C-10 -35.500 6 -35.500 11.500 -31V-9z" class="fbox"/><path d="M-23 -39.500H19V-36.500H-23z" class="roof"/><g transform="translate(-2 -11) scale(.255)">${pot(chips,now)}</g>
<path d="M-2 -67L-36 -31.500 -32.500 -28 -2 -60 28.500 -28 32 -31.500z" class="roof"/><path d="M-2 -67L-36 -31.500 -34.600 -30 -2 -64.200 30.600 -30 32 -31.500z" class="roof2"/>
<path d="M-50 -8.500H56V-5H-50z" class="deck"/><path d="M-46 -5V0M-28 -5V0M24 -5V0M40 -5V0M53 -5V0" class="leg"/><path d="M-49 -16.500H-29M27 -16.500H55M-48.500 -16.500V-8M-42 -16.500V-8M-35.500 -16.500V-8M-29.500 -16.500V-8M27.500 -16.500V-8M34 -16.500V-8M41 -16.500V-8M48 -16.500V-8M54.500 -16.500V-8" class="rail"/><path d="M-13 -5H9V-2.600H-13zM-15 -2.600H11V0H-15z" class="log2"/></g>`;
export const cabin=cabinArt([],false);

// Pictures for a few of the round cards.
const box=(v,b)=>`<svg class="evart" viewBox="${v}" aria-hidden="true">${b}</svg>`;
// Bigfoot mid-stride, about 60 tall, standing on y 0. He is on the card and beside his space on the road.
export const BIGFOOT='<path d="M-9 -30L-17 -6 -22 -1 -10 0 -6 -5 0 -26 7 -14 5 -2 18 0 17 -5 14 -6 16 -18 8 -32 10 -46C18 -38 20 -32 18 -24L23 -23C27 -34 22 -44 13 -52 12 -62 4 -66 -1 -63 -6 -61 -6 -56 -5 -52 -14 -48 -18 -40 -20 -26L-15 -24C-14 -32 -12 -36 -9 -39z" class="bf"/><path d="M2 -58C6 -60 10 -57 10 -54 8 -51 4 -51 2 -53z" class="bff"/><circle cx="7" cy="-56" r="1.300" class="bfe"/>';
export const CARDART={
  smore:box('-70 -56 140 62','<path d="M-66 -4L-8 -28" class="stk"/><rect x="-22" y="-44" width="30" height="24" rx="7" transform="rotate(-20 -7 -32)" class="mal"/><path d="M-16 -42C-10 -46 0 -48 4 -45" class="mat"/><path d="M66 -40C48 -44 34 -40 22 -34M62 4C46 -2 34 -10 22 -20M8 6C6 -4 4 -8 2 -14" class="arm"/><circle cx="19" cy="-33" r="6" class="hnd"/><circle cx="19" cy="-22" r="6" class="hnd h2"/><circle cx="1" cy="-13" r="6" class="hnd h3"/>'),
  bigfoot:box('-70 -70 140 76',`<path d="M-66 2V-40M-66 -40L-78 -16H-54zM-66 -56L-76 -32H-56z" class="tr"/><path d="M58 2V-30M58 -30L46 -8H70zM58 -48L49 -24H67z" class="tr"/>${BIGFOOT}<path d="M36 -58l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" class="fl"/>`),
  fireworks:box('-70 -62 140 68','<path d="M-20 -16H20L15 4H-15z" class="fwp"/><g transform="translate(26 -26) rotate(28)"><rect x="-20" y="-3" width="40" height="6" rx="3" class="fwp"/><circle cy="-6" r="4" class="fwp"/></g><g class="b1" transform="translate(-34 -40)"><path d="M0 -16V-6M0 16V6M-16 0H-6M16 0H6M-11 -11L-4 -4M11 11L4 4M-11 11L-4 4M11 -11L4 -4"/></g><g class="b2" transform="translate(2 -44)"><path d="M0 -14V-5M0 14V5M-14 0H-5M14 0H5M-10 -10L-4 -4M10 10L4 4M-10 10L-4 4M10 -10L4 -4"/></g><g class="b3" transform="translate(48 -48) scale(.8)"><path d="M0 -14V-5M0 14V5M-14 0H-5M14 0H5M-10 -10L-4 -4M10 10L4 4M-10 10L-4 4M10 -10L4 -4"/></g>'),
  thermos:box('-60 -62 120 68','<path d="M-16 -40H16V-4C16 2 12 4 8 4H-8C-12 4 -16 2 -16 -4z" class="th"/><path d="M-16 -30H16V-10H-16z" class="th2"/><path d="M-13 -52H13V-40H-13z" class="th3"/><path d="M16 -32H26V-12H16" class="thh"/><path d="M-5 -24C-5 -30 6 -30 6 -24 6 -20 0 -20 0 -17M0 -13V-12.900" class="thq"/><path d="M-26 -44C-32 -50 -22 -54 -28 -60M32 -42C26 -48 36 -52 30 -58" class="stm"/>'),
  lastin:box('-70 -56 140 62','<ellipse cy="-8" rx="62" ry="13" class="pl"/><circle cx="-34" cy="-22" r="11" class="hd"/><circle cx="0" cy="-26" r="12" class="hd rd"/><circle cx="34" cy="-22" r="11" class="hd"/><path d="M-39 -24h4M-32 -24h4M29 -24h4M36 -24h4M-38 -17h8M30 -17h8" class="fc"/><path d="M-6 -30l4 2M6 -30l-4 2M-4 -19q4 -4 8 0" class="fc"/><path d="M-60 -10C-30 -2 30 -2 60 -10 40 8 -40 8 -60 -10z" class="pl2"/><path d="M-52 -34C-58 -40 -48 -44 -54 -50M18 -42C12 -48 22 -50 16 -56M54 -34C48 -40 58 -44 52 -50" class="stm"/>'),
  get stampede(){const e=art('ELKS');return box('-80 -58 160 64',`<g class="run">${e}</g><g class="run r2" transform="translate(-52 -2) scale(.72)">${e}</g><g class="run r3" transform="translate(56 0) scale(.6)">${e}</g><path d="M-78 3H78" class="dust"/>`);},
  get bets(){return box('-44 -52 88 58',art('CAMP'));},
  raccoon:box('-60 -52 120 58','<path d="M-52 4C-58 -20 -46 -28 -30 -28S-4 -20 -10 4z" class="rbag"/><path d="M-44 -27C-38 -36 -22 -36 -16 -27z" class="rbag2"/><g class="peek"><path d="M4 4C2 -12 8 -20 24 -20S46 -12 44 4z" class="rf"/><path d="M8 -36L6 -50 19 -43zM40 -36L42 -50 29 -43z" class="rf"/><ellipse cx="24" cy="-29" rx="21" ry="16" class="rf"/><path d="M4 -31C10 -39 20 -36 24 -31 28 -36 38 -39 44 -31 40 -23 30 -23 24 -27 18 -23 8 -23 4 -31z" class="rm"/><circle cx="15" cy="-31" r="3" class="re"/><circle cx="33" cy="-31" r="3" class="re"/><ellipse cx="24" cy="-22" rx="8" ry="6" class="rw"/><ellipse cx="24" cy="-24" rx="3.200" ry="2.200" class="rm"/><path d="M6 -6C-2 -8 -10 -10 -14 -16" class="rarm"/><circle cx="-17" cy="-20" r="8" class="rchip"/></g>')};
const STARS=(()=>{sd=77;let s='';for(let i=0;i<90;i++)s+=`<circle cx="${f1(-480+rn()*1360)}" cy="${f1(-330+rn()*370)}" r="${(.5+rn()**3*1.3).toFixed(2)}"/>`;return`<g class="stars">${s}</g>`;})();
const body=`<circle cx="306" cy="52" r="58" class="halo"/><circle cx="306" cy="52" r="15" class="sun"/><path d="${ridge(11,88,20,26)}" class="m1"/><path d="${ridge(23,104,22,22)}" class="m2"/>${PO.map(i=>PK[i]).map(p=>`<path d="${p.shade}" class="ms"/><path d="${p.lit}" class="ml"/><path d="${p.ss}" class="ss2"/><path d="${p.sl}" class="sl2"/>`).join('')}<path d="M-520 118C-200 104 60 112 200 112S560 100 920 120V420H-520z" class="mist"/><path d="${FAR}" class="t1"/><path d="M-520 126C-200 116 40 124 200 122S600 116 920 128V500H-520z" class="g1"/><path d="${MID}" class="t2"/><path d="M-520 178C-240 140 20 146 200 140S640 142 920 182V500H-520z" class="g2"/><path d="M-520 262C-200 214 60 226 210 214S640 214 920 266V600H-520z" class="g3"/>`;
export const land=id=>`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="k1"/><stop offset=".62" class="k2"/><stop offset="1" class="k3"/></linearGradient></defs><rect x="-520" y="-420" width="1440" height="190" class="skyf"/><rect x="-520" y="-232" width="1440" height="360" fill="url(#${id})"/>${STARS}${body}`;
const FRONT=firD(368,330,58)+firD(391,334,84)+band(5,-500,-30,17,()=>334,34,84)+band(6,408,900,17,()=>334,34,84);
// the near ground. The panel under the map continues it, so the picture never ends in a hard edge.
export const front=`<path d="${FRONT}" class="near"/><path d="M-520 318C-200 330 40 326 200 325S600 330 920 316V700H-520z" class="near"/>`;
export const homeArt=`<svg class="hero" viewBox="0 -130 390 434" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${land('skh')}<path d="M206 165C222 176 262 186 262 202S150 232 128 262 150 330 190 372H342C262 334 214 292 224 262S330 226 322 200 232 176 219 165z" class="rd1"/>${fir(112,176,50)}${fir(88,186,66)}${fir(318,174,44)}${fir(356,196,76)}<g transform="translate(212 168) scale(1.62)">${cabin}</g><path d="${firD(26,290,74)+firD(-4,300,116)+firD(56,300,50)+firD(366,292,88)+firD(338,300,52)+firD(396,300,124)+band(31,-500,-20,24,()=>300,60,120)+band(32,410,900,24,()=>300,60,120)}" class="near"/><path d="M-520 268C-200 290 40 284 200 290S600 286 920 262V900H-520z" class="near"/></svg>`;
export const overArt=`<svg class="ohill" viewBox="0 -60 390 250" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${land('sko')}<path d="M206 158C214 164 230 170 226 182H262C258 170 226 164 219 158z" class="rd1"/>${fir(112,170,50)}${fir(88,178,64)}${fir(320,172,48)}${fir(348,180,66)}<g transform="translate(212 162) scale(1.5)">${cabin}</g></svg>`;
// The open cloth bag. This is only the gathered neck; the round body under it is CSS, so it grows with the chips.
export const bagTop=`<svg class="neck" viewBox="0 0 340 150" aria-hidden="true"><path d="M58 42C76 6 264 6 282 42 276 76 64 76 58 42z" class="bgin"/><path d="M58 42C44 22 72 8 92 18 108 2 138 6 152 15 170 2 200 2 212 14 230 2 258 6 266 20 288 14 298 28 282 42 268 24 246 26 232 30 214 20 194 22 178 29 160 20 138 22 122 30 100 24 78 24 58 42z" class="bgback"/><path d="M58 42C70 60 92 54 106 62 124 54 140 66 158 64 174 72 196 60 212 66 228 56 248 62 258 56 272 56 278 50 282 42 286 58 276 70 278 82H62C64 70 54 58 58 42z" class="bgrim"/><path d="M62 80H278C318 92 340 118 340 151H0C0 118 22 92 62 80z" class="bgbody"/><path d="M100 88q-6 8-16 19M138 90q-3 8-7 18M202 90q3 8 7 18M240 88q6 8 16 19" class="bgfold"/><path d="M60 80C110 92 230 92 280 80" class="cord"/><g class="bow"><path d="M232 87C212 70 196 88 210 97 220 102 230 94 232 87 236 72 256 68 260 82 260 94 242 96 232 87zM232 87C228 98 220 102 222 112M232 87C240 96 246 98 248 108" class="cord"/><circle cx="232" cy="87" r="5" class="knot"/></g></svg>`;
/* Places beside the road: space, name, drawing. Our own simple scenes, about 72 wide and 50 tall, standing on y 0. Add, move or rename one here and nowhere else. */
export const LANDMARKS=[
 [3,'Crouch town center','CROUCH'],
 [6,'Moose meadow','MOOSE'],
 [9,'Terrace Lakes golf course','GOLF'],
 [12,'Starlight Mountain Theatre','STAGE'],
 [15,'Warm pool','POOL'],
 [18,'Payette River rafting','RAFT'],
 [21,'Kirkham Hot Springs','KIRKHAM'],
 [25,'Elk at the forest edge','ELKS'],
 [29,'Sleigh rides','SLEIGH'],
 [33,'Campfire','CAMP'],
 [38,'Rainbow Bridge','BRIDGE'],
 [43,'Fire lookout','LOOKOUT']
];
/* Small unnamed things for the other side of the road and the quiet stretches: space, side (1 is the near side), drawing. */
export const SIDE=Object.fromEntries(LANDMARKS.map(([i],n)=>[i,n%2]));
export const EXTRAS=[[2,1,'BALSAM'],[5,1,'COTTONTAIL'],[8,1,'BOULDERS'],[11,1,'LUPINE'],[14,1,'CORDS'],[17,1,'CANOES'],[20,1,'COTTONTAIL'],[23,1,'BALSAM'],[27,1,'BOULDERS'],[31.5,0,'CANOES'],[32,1,'CORDS'],[34.5,0,'LUPINE'],[37,1,'COTTONTAIL'],[41,0,'BOULDERS'],[43,1,'BALSAM'],[44,0,'CORDS'],[48,1,'BOULDERS'],[50,0,'LUPINE']];
// Where a thing stands when its space is u steps ahead: x, ground y, size. Far side: on the grass inside the bend. Near side: outside the bend, sinking behind the front trees as you pass.
const FARSIDE=[[-2,-84,254,1.55],[-1,24,249,1.55],[0,122,242,1.5],[1,190,236,1.32],[2,232,226,1.08],[3,250,216,.84],[4,268,211,.62],[5,286,208,.46],[6.300,300,206,.26]],
  NEARSIDE=[[2,236,346,1.2],[2.500,284,328,1.1],[3,322,316,1.05],[3.400,352,300,1],[4,392,240,.8],[5,364,162,.7],[6,300,146,.5],[7,246,142,.4]];
// The left meadow, across the road: smaller, further back, and slower to slide away.
const LEFTSIDE=[[-3,-60,190,1],[-2,-14,184,.94],[-1,28,178,.88],[0,58,172,.8],[2,90,162,.66],[4,112,153,.52],[6,128,146,.4],[8.500,142,140,.28]];
const spotPos=(L,u)=>{for(let i=1;i<L.length;i++)if(u<=L[i][0]&&u>=L[i-1][0]){const a=L[i-1],b=L[i],t=(u-a[0])/(b[0]-a[0]);return[1,2,3].map(k=>a[k]+(b[k]-a[k])*t);}return null;};
let lastAt=null,nameOf=null,tapped=0,sign=[];
// The name label. Draw it last, so nothing covers it.
export const placeName=()=>sign;
export const tapPlace=i=>{nameOf=i;tapped++;};
/* Everything beside the road for a view standing at cam. at is the space you rest on, or null while the pin is moving.
   A place's name shows for a moment when you reach or pass it, or when you tap it. */
let spots;
export function scenery(cam,at){
  if(at===null)nameOf=null;else if(at!==lastAt){const got=LANDMARKS.filter(([i])=>i<=at&&(lastAt===null?i===at:i>lastAt)).at(-1);nameOf=got&&cam-got[0]<=1.500?got[0]:null;lastAt=at;}
  // Each thing's drawing is put together once; a frame only works out where it stands.
  spots??=[...LANDMARKS.map(([i,n,a])=>[i,SIDE[i]?2:0,a,n]),...EXTRAS].sort((a,b)=>b[0]-a[0]).map(([i,side,a,name])=>[i,[FARSIDE,NEARSIDE,LEFTSIDE][side],`<ellipse cy="1" rx="${name?36:24}" ry="3.500" class="shd"/>${art(a)}${name?'<rect x="-40" y="-56" width="80" height="60" fill="transparent"/>':''}`,name]);
  const o=[];sign=[];for(const[i,L,html,name]of spots){const p=spotPos(L,i-cam);if(!p)continue;const[x,y,k]=p;
    o.push([(name?'l':'x')+i,'spot',`translate(${f1(x)} ${f1(y)}) scale(${k.toFixed(3)})`,html,name&&'spot:'+i,y]);
    if(name&&nameOf===i){const w=name.length*6.8+20,cx=Math.max(w/2+8,Math.min(382-w/2,x));sign=[[`n${i}-${tapped}`,'spotn',`translate(${f1(cx)} ${f1(Math.max(116,y-(i===43?66:60)*k-16))})`,`<rect x="${f1(-w/2)}" y="-12" width="${f1(w)}" height="24" rx="12"/><text y="5">${name}</text>`]];}}
  return o.sort((a,b)=>a[5]-b[5]);}
