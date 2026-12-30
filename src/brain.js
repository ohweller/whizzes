// How Expert thinks. Two parts:
//  - a small net (brainnet.js, made by sim/brain/export.py) that gives the chance to win from what everyone can see at the table;
//  - a look-ahead through my own bag: every chip still in it is weighed by how many there are, several chips deep.
// It never reads the order of a bag, the seed or the coming event cards. The twin of sim/net2.h, dp2.h and pol2.h: keep them in step.
import {TRACK,TAILS} from './data.js';
import {book,val,has,isFinal,acts,potsHidden,canFlask,shopList,maxBuy,fizzleChance,buyable} from './engine.js';
import {NET} from './brainnet.js';import {lastLeaf,ODD} from './closer.js';
const KINDS=['b1','b2','b4','g1','g2','g4','k1','o1','p1','r1','r2','r4','w1','w2','w3','y1','y2','y4'],ID={};KINDS.forEach((c,i)=>ID[c]=i);
const VAL=KINDS.map(val),COL=KINDS.map(c=>c[0]),B1=0,G1=3,K1=6,O1=7,P1=8,R1=9,W1=12,Y1=15,WHITE=KINDS.map(c=>+(c[0]==='w'));
const VK=[0,1,2,3,4,5,-1,-1,6,7,8,9,-1,-1,-1,10,11,12]; // chips whose worth depends on the version of their color
const PB=47,VX=72,ZG=4*PB+2*VX,NI=ZG+24,H1=64,H2=16;
const PTS=TRACK.map(t=>t.pts),COINS=TRACK.map(t=>t.coins),GEM=TRACK.map(t=>+t.ruby);
const min=Math.min,max=Math.max,imul=Math.imul;
// ---- the net: a first layer shared by everything, then a small head for each round, for "my drawing just ended" (0) and "my basket is chosen" (1)
let NETS;const S1=new Float64Array(H1),S2=new Float64Array(H1),T2=new Float64Array(H2);
// Unpacks the nets. Asked for on the first safe draw, so that no real decision has to wait for it.
export function load(){if(NETS)return;const raw=atob(NET.data),f=NET.scales,L={};let at=0,sc=0,acc=0,have=0;
  for(const name in NET.nets){const spec=NET.nets[name],take=(n,bits)=>{const s=f[sc++],o=new Float32Array(n),curve=NET.curves[bits];for(let i=0;i<n;i++){while(have<bits){acc|=raw.charCodeAt(at++)<<have;have+=8;}o[i]=curve[acc&(1<<bits)-1]*s;acc>>>=bits;have-=bits;}return o;};
    const[x,y]=spec.bits,a=new Float32Array((NI+1)*H1),heads={};for(const[from,to]of spec.in)for(let i=from;i<to;i++)a.set(take(H1,x),i*H1);a.set(take(H1,x),NI*H1);
    for(const h of NET.heads){const b=new Float32Array(H1*H2);for(let r=0;r<8;r++)b.set(take(8*H2,y),r*8*H2);heads[h]={b,bb:take(H2,y),c:take(H2,y),c2:take(H1,y),cb:f[sc++]};}
    L[name]={a,heads};}
  NETS=L;}
let A; // the first layer of the net in use
const pick=V=>{const n=NETS['v'+V.g+V.b+V.r+V.y+V.p]||NETS.all;A=n.a;return n.heads;};
function first(x,s){for(let h=0,k=NI*H1;h<H1;h++)s[h]=A[k+h];for(let i=0;i<NI;i++)if(x[i]!==0)axpy(s,x[i],i);}
function axpy(s,v,i){const k=i*H1;for(let h=0;h<H1;h++)s[h]+=v*A[k+h];}
function top(n,s){const{b,bb,c,c2}=n,t=T2;let z=n.cb;for(let k=0;k<H2;k++)t[k]=bb[k];for(let h=0,q=0;h<H1;h++,q+=H2){const v=s[h];if(v<=0)continue;z+=v*c2[h];for(let k=0;k<H2;k++)t[k]+=v*b[q+k];}for(let k=0;k<H2;k++)if(t[k]>0)z+=t[k]*c[k];return 1/(1+Math.exp(-z));}
// ---- what everyone can see, as numbers
const TS=[0];for(let t=0;t<400;t++)TS.push(TS[t]+ +TAILS.has(t%50));const tails=(a,b)=>a<b?TS[min(400,b)]-TS[min(400,a)]:0;
const known=(p,own)=>{const n=new Int32Array(18),add=c=>{n[ID[c]]++;};p.bag.forEach(add);for(const x of p.pot)add(x.c);p.aside.forEach(add);for(const q of p.asks)if(q.k==='peek')q.chips.forEach(add);if(!own&&p.stash)add(p.stash);return n;};
const far=p=>p.pot.reduce((a,x)=>a+(x.c[0]==='p'?min(3,Math.floor(COINS[x.at]/10)):0),0);
// How a pot would count if its drawing ended here. xp, xr: points and rubies it earns beyond what is already on the score.
const STEP=KINDS.map(c=>'gbry'.includes(c[0])&&val(c)<3?val(c):0),upOf=(m,one,two)=>m>2&&one?3:m>1&&two?2:m>0&&one?1:0; // up: how much the best purple 4 upgrade in the pot adds
function viewOf(g,p,V){const pot=p.pot.map(acts),n=k=>pot.filter(c=>c[0]===k).length,sugar=has(g,'sugar');let pos=p.pos,l1=pot.at(-1),l2=pot.at(-2),w=0,gs=0,xp=0,xr=0,gv=0,gl=0;for(const c of pot){if(c[0]==='w')w+=val(c);if(c[0]==='g')gs+=val(c);}
  p.aside.forEach((c,i)=>{pos=min(52,pos+(val(c)===4&&sugar?5:val(c))*(!i&&p.dbl?2:1));l2=l1;l1=c;});
  if(V.g!==3)for(const c of[l1,l2])if(c&&c[0]==='g'){gl++;if(V.g===2)gv+=val(c);}
  const dpos=pos;if(V.g===3&&w===7)pos=min(52,pos+gs);if(V.p===3)xp+=far(p);
  if(g.event){if(has(g,'tidy')&&!p.boom&&w<=4)xr++;if(has(g,'rainbow')&&new Set([...pot,...p.aside].map(c=>c[0])).size>=4)xp+=3;if(has(g,'longpour')&&pot.length+p.aside.length>=8){xp++;xr++;}if(has(g,'daredevil')&&!p.boom&&(w===6||w===7))xp+=2;}
  let up=0;if(V.p===4&&!isFinal(g))up=upOf(min(3,n('p')),p.pot.some(x=>STEP[ID[x.c]]===1),p.pot.some(x=>STEP[ID[x.c]]===2));
  return{up,pos,dpos,boom:+!!p.boom,saved:+!!p.saved,out:+(p.st!=='draw'),ws:w,kk:n('k'),gl,gv,pm:min(3,n('p')),xp,xr};}
function endTotal2(V,pts,rub,v){const t=v.pos+1,pm=v.pm,five=Math.floor(COINS[t]/5);let r=rub+GEM[t]+(V.g===1?v.gl:0),s=pts+(v.boom&&!v.saved?max(PTS[t],five):PTS[t]+five);
  if(V.p===1){s+=pm>2?2:pm>0?1:0;if(pm===2)r++;}if(V.p===2){s+=pm===3?6:pm===2?3:pm;r+=pm&1;}return 2*(s+(r>>1));}
function bagFacts(x,o,cn,n,start){let v=0,w=0;for(let c=0;c<18;c++){x[o+c]=cn[c]*(c===W1?.25:.5);v+=cn[c]*VAL[c];if(WHITE[c])w+=cn[c]*VAL[c];}
  x[o+18]=(n-14)*.12;x[o+19]=(v/n-1.5)*2;x[o+20]=(w/n-.8)*2;x[o+21]=(start+6*v/(w+1)-14)*.1;x[o+26]=start*.12;}
function moneyFacts(x,o,gap,rub,flask,pts,lead){x[o+22]=gap*.1;x[o+23]=Math.tanh(gap/3);x[o+24]=rub*.25;x[o+25]=+flask;x[o+27]=rub&1;x[o+28]=tails(pts,lead)*.2;}
function viewFacts(x,o,v,fin){const t=v.pos+1;x[o+30]=v.out;x[o+31]=v.boom;x[o+32]=(v.pos-15)*.08;x[o+33]=PTS[t]*.2;x[o+34]=fin?Math.floor(COINS[t]/5)*.2:COINS[t]*.08;x[o+35]=GEM[t];x[o+36]=v.out?0:v.ws*.15;x[o+37]=v.kk*.5;x[o+38]=v.gl*.5;x[o+39]=+(v.pm===1);x[o+40]=+(v.pm===2);x[o+41]=+(v.pm>2);x[o+29]=v.up*.4;x[o+44]=v.saved;x[o+45]=v.gv*.2;x[o+46]=(v.pos-v.dpos)*.2;}
function viewVers(x,o,V,v){x[o+51+V.g]+=v.gl*.5;x[o+55+V.g]+=v.gv*.2;if(v.pm)x[o+59+(V.p-1)*3+v.pm]+=1;}
// Everything in x that depends on points, rubies and the flask.
function money(t,pts,rub,flask,x){let lead=pts,best=-99;for(let d=1;d<t.n;d++){lead=max(lead,t.pts[d]);best=max(best,t.pts[d]);}moneyFacts(x,0,pts-best,rub,flask,pts,lead);
  for(let d=1;d<t.n;d++)moneyFacts(x,t.slot[d]*PB,t.pts[d]-pts,t.rub[d],t.flask[d],t.pts[d],lead);x[ZG]=pts*.03-.5;x[ZG+1]=(lead-pts)*.1;}
function finals(t,pts,rub,v,x){const a=endTotal2(t.V,pts,rub,v);for(let d=1;d<t.n;d++){const f=(endTotal2(t.V,t.pts[d],t.rub[d],t.v[d])-a)*.5,o=t.slot[d]*PB;x[o+42]=f*.15;x[o+43]=Math.tanh(f*.7);}}
const NONE={up:0,pos:0,dpos:0,boom:0,saved:0,out:0,ws:0,kk:0,gl:0,gv:0,pm:0,xp:0,xr:0};
function facts(g,me,kind,x){load();x.fill(0);const n=g.players.length,V={};for(const k of'bgryp')V[k]=book(g,k);const t={V,n,fin:isFinal(g),pts:[],rub:[],flask:[],slot:[],v:[]};
  for(let d=0;d<n;d++){const p=g.players[(me+d)%n],s=t.slot[d]=d<2?d:d===n-1?2:3,v=t.v[d]=kind?NONE:viewOf(g,p,V),cn=known(p),o=s*PB,y=d?4*PB+VX:4*PB;if(!kind&&!d)v.out=1;
    t.pts[d]=p.pts+v.xp;t.rub[d]=p.rubies+v.xr;t.flask[d]=+!!p.flask;let m=0;for(let c=0;c<18;c++){m+=cn[c];if(VK[c]>=0)x[y+VK[c]*4+V[COL[c]]-1]+=cn[c]*.5;}if(!d){t.cn=cn;t.size=m;}
    bagFacts(x,o,cn,m,p.start);if(kind)x[o+29]=d?p.coins*.08-1:0;else{viewFacts(x,o,v,t.fin);viewVers(x,y,V,v);}}
  money(t,t.pts[0],t.rub[0],t.flask[0],x);if(t.fin&&!kind)finals(t,t.pts[0],t.rub[0],t.v[0],x);x[ZG+2]=+(n===2);x[ZG+3]=+(n===3);['g','b','r','y','p'].forEach((k,j)=>{x[ZG+3+j*4+V[k]]=1;});return t;}
// ---- shopping: the basket after which I win most often. usual: the plan's basket, kept unless another is clearly better.

// In Set 4 the plan is hard to beat, so the net has to be surer there.
const clearly=V=>V.g===4&&V.b===4&&V.r===4&&V.y===4&&V.p===4?.02:.003;
const X=new Float64Array(NI),Y=new Float64Array(NI);
export function brainShop(g,i,usual,full){const p=g.players[i],t=facts(g,i,1,X),head=pick(t.V)[8+g.round],l=shopList(g).filter(x=>x.open&&x.left>0&&x.price<=p.coins),most=maxBuy(g),cn=t.cn,all=[];first(X,S1);const key=c=>[...c].sort().join(),old=usual&&key(usual);let best=[],bv=-1,ov=-1;
  const go=(from,cart,coins)=>{const b=new Float64Array(PB);for(const c of cart)cn[ID[c]]++;bagFacts(b,0,cn,t.size+cart.length,p.start);for(const c of cart)cn[ID[c]]--;S2.set(S1);for(let f=0;f<22;f++){const d=b[f]-X[f];if(d!==0)axpy(S2,d,f);}for(const c of cart){const k=ID[c];if(VK[k]>=0)axpy(S2,.5,4*PB+VK[k]*4+t.V[c[0]]-1);}
    const v=top(head,S2);if(full)all.push([v,cart]);if(v>bv){bv=v;best=cart;}if(old!==undefined&&key(cart)===old)ov=v;
    if(cart.length<most)for(let j=from;j<l.length;j++)if(l[j].price<=coins&&!cart.some(c=>c[0]===l[j].c[0]))go(j+1,[...cart,l[j].c],coins-l[j].price);};
  go(0,[],p.coins);if(ov>=0&&bv<=ov+clearly(t.V))best=usual;return full?{all,best,v:best===usual?ov:bv}:best;}
// ---- drawing: a look ahead through my own bag. What is in the pot follows from what is left in the bag, except what is kept in the state.
// l1-l3: the last chips, 1-3 a white by size, 4-6 a green 1, 2, 4. dw: the last white moved double. fa: the first red set aside. d: 16 x safe draws used + chips still to look ahead + 1.
const Z1=new Int32Array([0x9e3779b1,0x85ebca77,0xc2b2ae3d,0x27d4eb2f,0x165667b1,0xd3a2646d,0xfd7046c5,0xb55a4f09,0x8f1bbcdd,0xca62c1d7,0x5a827999,0x6ed9eba1,0x7b1fa2f3,0x3c6ef373,0xa54ff53b,0x510e527f,0x9b05688d,0x1f83d9ab]);
const Z2=new Int32Array([0x243f6a89,0x85a308d3,0x13198a2f,0x03707345,0xa4093823,0x299f31d1,0x082efa99,0xec4e6c89,0x452821e7,0x38d01377,0xbe5466cf,0x34e90c6d,0xc0ac29b7,0xc97c50dd,0x3f84d5b5,0xb5470917,0x9216d5d9,0x8979fb1b]);
const TN=1<<15,TA=new Int32Array(TN),TB=new Int32Array(TN),TG=new Int32Array(TN),TV=new Float32Array(TN);let GEN=0,FREE=1,STEPS=0;const CAP=3000; // a look-ahead of more than CAP steps is given up and done again with fewer free draws
let D=null; // this decision: whole bag cn, versions, limits, leaf values
class St{constructor(){this.rem=new Uint8Array(18);this.n=this.pos=this.ws=this.l1=this.l2=this.l3=this.fresh=this.dw=this.dbl=this.fl=this.sh=this.fa=this.xp=this.xr=this.pk=this.h=this.h2=0;}
  from(s){this.rem.set(s.rem);this.n=s.n;this.pos=s.pos;this.ws=s.ws;this.l1=s.l1;this.l2=s.l2;this.l3=s.l3;this.fresh=s.fresh;this.dw=s.dw;this.dbl=s.dbl;this.fl=s.fl;this.sh=s.sh;this.fa=s.fa;this.xp=s.xp;this.xr=s.xr;this.pk=0;this.h=s.h;this.h2=s.h2;return this;}}
const POOL=Array.from({length:160},()=>new St());
const out=(s,c)=>D.cn[c]-s.rem[c],reds=s=>out(s,R1)+out(s,R1+1)+out(s,R1+2),yels=s=>out(s,Y1)+out(s,Y1+1)+out(s,Y1+2);
const lim=s=>{let l=7+D.calm;if(D.V.y===3){const n=yels(s);l+=n>2?2:n>0?1:0;}return l;};
function ups(s,pm){if(!D.up||!pm)return 0;let o=false,w=false;for(let c=0;c<18;c++)if(STEP[c]&&out(s,c)){if(STEP[c]===1)o=true;else w=true;}return upOf(pm,o,w);}
function leaf(s,boom,saved){const V=D.V;let l1=s.l1,l2=s.l2,pos=s.pos,xp=s.xp,xr=s.xr;
  if(V.r===2){const n=reds(s);if(n){let m=out(s,R1)+2*out(s,R1+1)+(4+D.sugar)*out(s,R1+2);if(s.dbl)m+=s.fa===4?4+D.sugar:s.fa;pos=min(52,pos+m);l2=n>1?0:l1;l1=0;}}
  const g1=+(l1>3),g2=+(l2>3),gl=g1+g2,gv=V.g===2?(g1?1<<l1-4:0)+(g2?1<<l2-4:0):0,dpos=pos;if(V.g===3&&s.ws===7)pos=min(52,pos+out(s,G1)+2*out(s,G1+1)+4*out(s,G1+2));
  if(D.ev){if(D.ev==='tidy'&&!boom&&s.ws<=4)xr++;if(D.ev==='longpour'&&D.size-s.n>=8){xp++;xr++;}if(D.ev==='daredevil'&&!boom&&(s.ws===6||s.ws===7))xp+=2;if(D.ev==='rainbow'){const m=new Set();for(let c=0;c<18;c++)if(out(s,c))m.add(COL[c]);if(m.size>3)xp+=3;}}
  const kk=out(s,K1),pm=min(3,out(s,P1)),up=ups(s,pm),id=(pos|dpos<<6|boom<<12|saved<<13|gl<<14|gv<<16|pm<<20|min(15,kk)<<22|s.fl<<26)+(xp|xr<<8|up<<12)*134217728;let r=D.leaf.get(id);if(r===undefined){r=D.fn({up,pos,dpos,boom,saved,out:1,ws:s.ws,kk,gl,gv,pm,xp,xr},s.fl);D.leaf.set(id,r);}return r;}
const less=d=>d&15?d-1:d;
const danger=s=>{const r=lim(s)-s.ws;return(r<1?s.rem[W1]:0)+(r<2?s.rem[W1+1]:0)+(r<3?s.rem[W1+2]:0);};
const take=(t,c)=>{t.rem[c]--;t.n--;t.h=t.h-Z1[c]|0;t.h2=t.h2-Z2[c]|0;},put=(t,c)=>{t.rem[c]++;t.n++;t.h=t.h+Z1[c]|0;t.h2=t.h2+Z2[c]|0;};
function push(t,code){t.l3=t.l2;t.l2=t.l1;t.l1=code;if(D.V.r!==3){if(t.l2<4)t.l2=0;if(t.l3<4)t.l3=0;}if(!t.fl)t.l3=0;}
function place(s,c,d,L){const t=POOL[L].from(s),V=D.V,v=VAL[c],k=COL[c];take(t,c);if(t.sh)t.sh--;
  if(k==='r'&&V.r===2){if(!reds(s))t.fa=V.y===2?v:0;t.fresh=0;return value(t,d,L+1);}
  let m=v===4&&D.sugar?5:v;if(s.dbl)m*=2;
  if(k==='r'){if(V.r===1){const o=out(s,O1);m+=o>2?2:o>0?1:0;}else if(V.r===3&&s.l1&&s.l1<4)m+=s.l1;}else if(c===W1&&V.r===4&&reds(s))m++;else if(k==='y'&&V.y===4){const n=yels(s)+1;if(n<4)m+=n;}
  t.pos=min(52,s.pos+m);t.dbl=0;t.dw=0;t.fresh=1;
  if(k==='w'){const room=lim(s)-s.ws;t.ws+=v;push(t,v);t.dw=s.dbl;return v>room?leaf(t,1,s.sh>0?1:0):value(t,d,L+1);}
  const pw=s.fresh&&s.l1&&s.l1<4;push(t,k==='g'&&V.g!==3?V.g===2?v===4?6:3+v:4:0);
  if(k==='y'){if(V.y===1&&pw){put(t,W1+s.l1-1);t.ws-=s.l1;t.l2=s.l2;t.l3=s.l3;}else if(V.y===2)t.dbl=1;}
  else if(k==='b'){if(V.b===1){if(t.n){t.pk=min(v,t.n);return peek(t,d,L+1);}}else if(V.b===2)t.sh=max(t.sh,v);else if(GEM[t.pos]){if(V.b===3)t.xr++;else t.xp+=v;}}
  else if(k==='p'&&V.p===3)t.xp+=min(3,Math.floor(COINS[t.pos]/10));
  return value(t,d,L+1);}
const choose=(n,k)=>{if(k>n)return 0;let r=1;for(let i=0;i<k;i++)r*=(n-i)/(k-i);return r;};
let KA=0,KB=0;function keys(s,d){const f1=s.pos|s.ws<<6|s.l1<<10|s.l2<<13|s.l3<<16|s.fresh<<19|s.dw<<20|s.dbl<<21|s.fl<<22|s.sh<<23|(s.fa===4?3:s.fa)<<26,f2=s.xp|s.xr<<7|d+1<<12|s.pk<<20;
  let x=imul(s.h^f1,0x85ebca6b);x=imul(x^x>>>15^f2,0xc2b2ae35);KA=x^x>>>16;x=imul(s.h2^f2,0x9e3779b1);x=imul(x^x>>>14^f1,0x27d4eb2f);KB=x^x>>>15;}
// A blue that peeks: the best of the chips seen, or none of them.
function peek(s,d,L){keys(s,d);const a=KA,b=KB,at=a&TN-1;if(TG[at]===GEN&&TA[at]===a&&TB[at]===b)return TV[at];const v=s.pk,q=POOL[L].from(s);s.pk=0;q.fresh=0;const none=value(q,d,L+1),l=[];
  for(let c=0;c<18;c++)if(s.rem[c])l.push([place(s,c,less(d),L),s.rem[c]]);let r=0;
  if(v===1){for(const x of l)r+=x[1]*max(none,x[0]);r/=s.n;}else{l.sort((x,y)=>x[0]-y[0]);let le=0,last=0;const all=choose(s.n,v);for(const x of l){le+=x[1];const f=choose(le,v)/all;r+=(f-last)*max(none,x[0]);last=f;}}
  s.pk=v;TG[at]=GEN;TA[at]=a;TB[at]=b;TV[at]=r;return r;}
function drawing(s,d,L){let r=0;for(let c=0;c<18;c++){const n=s.rem[c];if(n)r+=n*place(s,c,less(d),L);}return r/s.n;}
function flasked(s,d,L){const t=POOL[L].from(s),v=s.l1;put(t,W1+v-1);t.ws-=v;t.pos-=v*(s.dw?2:1)+(v===1&&D.V.r===4&&reds(s)?1:0);t.dbl=s.dw;t.dw=0;t.l1=t.l2;t.l2=t.l3;t.l3=0;t.fresh=1;t.fl=0;if(D.V.r!==3&&D.V.y!==1&&t.l1<4)t.l1=0;return value(t,d,L+1);}
// Past the look-ahead: play on with whites as they are and every other chip as an average one. Rough, but it sees all the way to the end of the pot.
let TS0=null,TID=0,TM=8,TK=0,TP=0;
function tailLeaf(px,boom){const s=TS0,pos=min(52,px+4>>3),id=(pos|pos<<6|boom<<12|TP<<20|min(15,TK)<<22|s.fl<<26)+(s.xp|s.xr<<8)*134217728;let r=D.leaf.get(id);if(r===undefined){r=D.fn({up:0,pos,dpos:pos,boom,saved:0,out:1,ws:0,kk:TK,gl:0,gv:0,pm:TP,xp:s.xp,xr:s.xr},s.fl);D.leaf.set(id,r);}return r;}
function tailValue(px,ro,r1,r2,r3,nw){const n=r1+r2+r3+nw;if(!n||px>=416)return tailLeaf(px,0);const f=px|ro<<9|r1<<13|r2<<17|r3<<20|nw<<23;let x=imul(f^0x5bd1e995,0x85ebca6b);x=imul(x^x>>>15^TID,0xc2b2ae35);x^=x>>>16;let y=imul(TID^0x1b873593,0x9e3779b1);y=imul(y^y>>>14^f,0x27d4eb2f);y^=y>>>15;
  const at=x&TN-1;if(TG[at]===GEN&&TA[at]===x&&TB[at]===y)return TV[at];STEPS++;
  let v=nw?nw*tailValue(px+TM,ro,r1,r2,r3,nw-1):0;if(r1)v+=r1*(ro<1?tailLeaf(px+8,1):tailValue(px+8,ro-1,r1-1,r2,r3,nw));if(r2)v+=r2*(ro<2?tailLeaf(px+16,1):tailValue(px+16,ro-2,r1,r2-1,r3,nw));if(r3)v+=r3*(ro<3?tailLeaf(px+24,1):tailValue(px+24,ro-3,r1,r2,r3-1,nw));v/=n;
  if(ro<1&&r1||ro<2&&r2||ro<3&&r3)v=max(v,tailLeaf(px,0));TG[at]=GEN;TA[at]=x;TB[at]=y;TV[at]=v;return v;}
function tail(s){TS0=s;TK=out(s,K1);TP=min(3,out(s,P1));TID=min(15,TK)|TP<<4|s.fl<<6|s.xp<<7|s.xr<<14|1<<31;const w=s.rem[W1]+s.rem[W1+1]+s.rem[W1+2];let pos=s.pos;if(D.V.r===2)pos=min(52,pos+out(s,R1)+2*out(s,R1+1)+4*out(s,R1+2));return tailValue(pos*8,max(0,lim(s)-s.ws),s.rem[W1],s.rem[W1+1],s.rem[W1+2],s.n-w);}
function value(s,d,L){if(++STEPS>CAP&&FREE)return 0;if(!s.n||s.pos>=52||L>150)return leaf(s,0,0);if(!(d&15)){const st=leaf(s,0,0),t=tail(s);return s.sh||!danger(s)?t:max(st,t);}const rk=s.sh?0:danger(s);keys(s,d);const a=KA,b=KB,at=a&TN-1;if(TG[at]===GEN&&TA[at]===a&&TB[at]===b)return TV[at];
  let v=drawing(s,rk?d:d>>4<FREE?d+17:d,L);if(rk){v=max(v,leaf(s,0,0));if(s.fl&&s.fresh&&s.l1&&s.l1<4)v=max(v,flasked(s,less(d),L));}
  TG[at]=GEN;TA[at]=a;TB[at]=b;TV[at]=v;return v;}
const codeOf=(c,V)=>c?c[0]==='w'?val(c):c[0]==='g'&&V.g!==3?V.g===2?val(c)===4?6:3+val(c):4:0:0;
const again=()=>{if(STEPS<=CAP||!FREE)return false;FREE=FREE>1?1:0;STEPS=0;GEN=GEN+1|0;return true;};
function begin(g,i,free){GEN=GEN+1|0;FREE=free;STEPS=0;const p=g.players[i],t=facts(g,i,0,X),head=pick(t.V)[g.round-1],cn=known(p,true),V=t.V;let size=0;for(const x of cn)size+=x;first(X,S1);const base=X.slice();
  const fn=(v,fl)=>{Y.set(base);viewFacts(Y,0,v,t.fin);Y.fill(0,4*PB+52,4*PB+VX);viewVers(Y,4*PB,V,v);const pts=p.pts+v.xp,rub=p.rubies+v.xr;if(pts!==t.pts[0]||rub!==t.rub[0]||fl!==t.flask[0])money(t,pts,rub,fl,Y);if(t.fin)finals(t,pts,rub,v,Y);S2.set(S1);for(let k=0;k<NI;k++){const dv=Y[k]-base[k];if(dv!==0)axpy(S2,dv,k);}return top(head,S2);};
  // The last round needs no net: it deals out the rivals' bags and counts who comes first.
  const last=t.fin?lastLeaf(g,p):null;D={cn,V,size,calm:+has(g,'calm')-has(g,'rapids')+(p.hot||0)+(p.sip||0),sugar:+has(g,'sugar'),ev:g.event,up:V.p===4&&!t.fin,leaf:new Map(),fn:last||fn};
  const s=new St(),pot=p.pot.map(x=>x.c),n=pot.length;for(const c of p.bag)s.rem[ID[c]]++;for(const q of p.asks)if(q.k==='peek')for(const c of q.chips)s.rem[ID[c]]++;for(let c=0;c<18;c++){s.n+=s.rem[c];s.h=s.h+imul(Z1[c],s.rem[c])|0;s.h2=s.h2+imul(Z2[c],s.rem[c])|0;}
  s.pos=p.pos;s.ws=t.v[0].ws;s.fresh=+!!p.fresh;s.dbl=+!!p.dbl;s.sh=p.shield;s.fl=+!!p.flask;s.fa=V.y===2&&p.aside.length?val(p.aside[0]):0;s.l1=codeOf(pot[n-1],V);s.l2=codeOf(pot[n-2],V);s.l3=s.fl?codeOf(pot[n-3],V):0;
  if(V.r!==3){if(s.l2<4)s.l2=0;if(s.l3<4)s.l3=0;}s.dw=s.l1&&s.l1<4&&p.pot[n-1].d?1:0;if(V.p===3)s.xp=far(p);let m=0,q=0;for(let c=0;c<18;c++)if(!WHITE[c]){m+=s.rem[c]*VAL[c];q+=s.rem[c];}TM=q?Math.floor((m*8+(q>>1))/q):8;return s;}
// Draw, stop or flask, when the next chip could fizzle the pot. full: the three chances to win as well.
export function brainDraw(g,i,usual,full){const s=begin(g,i,1),fl=canFlask(g,g.players[i]);let d,e,f;do{d=drawing(s,2,0);e=leaf(s,0,0);f=fl?flasked(s,1,0):-1;}while(again());let t=usual,v=t==='draw'?d:t==='stop'?e:f;for(const[k,x]of[['draw',d],['stop',e],['flask',f]])if(Math.fround(x)>Math.fround(v)){t=k;v=x;}return full?{t,draw:d,stop:e,flask:f}:t;}
export const steps=()=>STEPS;
// Which of the chips a blue shows to place (null for none). usual: Hard's answer, kept on a tie.
export function brainPeek(g,i,usual){const s=begin(g,i,1),z=new St().from(s);z.fresh=0;let w,none;do{none=Math.fround(value(z,1,0));w=g.players[i].asks[0].chips.map(c=>Math.fround(place(s,ID[c],0,0)));}while(again());let b=usual,v=b===null?none:w[b];if(none>v){b=null;v=none;}w.forEach((x,j)=>{if(x>v){b=j;v=x;}});return b;}
// ---- the games it has practiced. Anything else is played as Hard does.
const table=g=>g.players.length<=4&&g.cfg.rounds===9&&!g.cfg.essence&&!g.cfg.tubes&&!g.cfg.big&&!g.cfg.books.t&&book(g,'k')<3&&!g.cfg.twists.finale&&['g','b','r','y','p'].every(k=>g.cfg.books[k]>=1&&g.cfg.books[k]<=4);
export const knowsShop=table;
export const knowsDraw=(g,p)=>table(g)&&!potsHidden(g)&&!has(g,'stampede')&&!ODD.has(g.event)&&!has(g,'rapids')&&!has(g,'echo')&&p.pos<52&&!p.hold?.length;
