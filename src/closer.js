// The last round, played to win. Points are worthless once the game is over, so this looks only at the chance to finish first.
// It deals out what is left in every bag many times (what is in a bag is known to all, its order to nobody), sees where the rivals
// tend to finish, then compares stopping, drawing on and using the flask by how often each would win.
import {TRACK} from './data.js';
import {book,val,has,isFinal,limit,heat,canFlask,potsHidden,fizzleChance,acts} from './engine.js';
const LIMIT=.25,DEALS=72,TABLES=72; // a rival is taken to stop when its danger is above LIMIT; how many times to deal its own bag for each choice, and the rivals' bags
// It does not know the essence step or the neighbors, so in those games Expert plays the last round as Hard does.
const RULES={w:1,o:2,k:2,g:4,b:4,r:4,y:4,p:4}; // versions this can play out in its head
// Round cards that change the rules or the pay in ways it does not know. In those rounds Expert plays as Hard does.
export const ODD=new Set(['skunk','avalanche','goldrush','double','poker','shortcut','lightning','geyser','goat','rope','treasure']);
export const canClose=(g,p)=>isFinal(g)&&!ODD.has(g.event)&&!g.cfg.essence&&!potsHidden(g)&&!g.cfg.tubes&&!g.cfg.books.t&&!p.asks.length&&!p.hold?.length&&p.pos<52&&Object.keys(RULES).every(k=>book(g,k)<=RULES[k]);
// Its own dice, started from what is on the table, so the same table always gives the same choice.
function dice(g){let h=g.round*7+g.players.length;const mixIn=x=>{h=Math.imul(h^x,0x85ebca6b);h^=h>>>13;};
  for(const p of g.players){mixIn(p.pos);mixIn(p.pts*64+p.rubies);mixIn(p.bag.length);for(const c of [...p.bag].sort())mixIn(c.charCodeAt(0)*8+val(c));}
  return n=>{h=(h+0x9e3779b9)|0;let x=h;x=Math.imul(x^x>>>16,0x85ebca6b);x=Math.imul(x^x>>>13,0xc2b2ae35);return((x^x>>>16)>>>0)%n;};}
const KIND='wogbrypk',W=0,O=1,G=2,B=3,R=4,Y=5,P=6,K=7,code=c=>KIND.indexOf(c[0])*8+val(c);
// One pot as plain numbers. a, z: the last chip and the one before it.
function potOf(g,p){const pot=p.pot.map(acts).map(code),n=[0,0,0,0,0,0,0,0];let far=0,green=0,w=0;for(let i=0;i<pot.length;i++){n[pot[i]>>3]++;if(pot[i]>>3===G)green+=pot[i]&7;if(pot[i]>>3===W)w+=pot[i]&7;if(pot[i]>>3===P)far+=Math.min(3,Math.floor(TRACK[p.pot[i].at].coins/10));}
  return{pos:p.pos,room:limit(g,p)-heat(g,p),w,a:pot.at(-1)??-1,z:pot.at(-2)??-1,fresh:!!p.fresh,n,far,green,aside:p.aside.map(code),dbl:!!p.dbl,shield:p.shield,flask:p.flask,chips:pot.length,rubies:p.rubies,pts:p.pts,boom:!!p.boom,saved:!!p.saved,out:p.st!=='draw',from:p.pot.at(-1)?.from??p.pos,wasDbl:!!p.pot.at(-1)?.d};}
const copy=s=>({...s,n:[...s.n],aside:s.aside.length?[...s.aside]:s.aside});
// Every chip still in a bag. Nobody can tell which chip a raccoon hid from a rival, so it counts as still being there.
const bagOf=(p,own)=>[...p.bag,...(!own&&p.stash?[p.stash]:[]),...p.asks.flatMap(q=>q.k==='peek'?q.chips:[])].sort().map(code);
// How often it would win by stopping now, by drawing on, and by using the flask first (-1 when it cannot). bias: added to drawing on, for bold styles.
function table(g,p){
  const roll=dice(g),V={g:book(g,'g'),b:book(g,'b'),r:book(g,'r'),y:book(g,'y')},pv=book(g,'p'),two=g.players.length===2,twice=g.cfg.twists.finale?2:1,sugar=has(g,'sugar'),wind=has(g,'tailwind');
  const move=(s,c)=>{const k=c>>3;let m=c&7;if(m===4&&sugar)m=5;if(s.dbl)m*=2;
    if(k===R){if(V.r===1)m+=s.n[O]>2?2:s.n[O]?1:0;else if(V.r===3&&s.a>=0&&s.a>>3===W)m+=s.a&7;}else if(c===1&&V.r===4&&s.n[R])m++;else if(k===Y&&V.y===4&&s.n[Y]<3)m+=s.n[Y]+1;
    if(wind&&!s.chips)m+=2;return m;};
  const add=(s,c)=>{const k=c>>3,m=move(s,c);s.from=s.pos;s.wasDbl=s.dbl;s.pos=Math.min(52,s.pos+m);s.dbl=false;s.z=s.a;s.a=c;s.n[k]++;s.chips++;if(k===G)s.green+=c&7;else if(k===P)s.far+=Math.min(3,Math.floor(TRACK[s.pos].coins/10));};
  const place=(s,c,bag,sh)=>{const k=c>>3,v=c&7,after=s.fresh&&s.a>=0&&s.a>>3===W;add(s,c);s.fresh=true;
    if(k===W){s.w+=v;s.room-=v;if(s.room<0){s.boom=true;s.saved=sh>0;s.out=true;}return;}
    if(k===B){if(V.b===2)s.shield=Math.max(s.shield,v);else if(V.b===3){if(TRACK[s.pos].ruby)s.rubies++;}else if(V.b===4){if(TRACK[s.pos].ruby)s.pts+=v;}else peek(s,bag,v);}
    else if(k===Y){if(V.y===1&&after){const w=s.z;s.w-=w&7;s.room+=w&7;s.n[W]--;s.chips--;s.z=-1;bag.push(w);}else if(V.y===2)s.dbl=true;else if(V.y===3&&(s.n[Y]===1||s.n[Y]===3))s.room++;}};
  const take=(s,c,bag)=>{const sh=s.shield;if(sh)s.shield--;if(c>>3===R&&V.r===2){s.aside=[...s.aside,c];s.fresh=false;}else place(s,c,bag,sh);};
  const pull=bag=>{const j=roll(bag.length),c=bag[j];bag[j]=bag[bag.length-1];bag.pop();return c;};
  const peek=(s,bag,v)=>{const l=[];while(l.length<v&&bag.length)l.push(pull(bag));let b=-1,bv=0;for(let i=0;i<l.length;i++){const c=l[i],w=c>>3===W;if(w&&(c&7)>s.room)continue;const x=move(s,c)-(w?(c&7)*2:-1.3);if(x>bv){bv=x;b=i;}}
    for(let i=0;i<l.length;i++)if(i!==b)bag.push(l[i]);if(b>=0)take(s,l[b],bag);else s.fresh=false;};
  const unflask=(s,bag)=>{const c=s.a;s.pos=s.from;s.dbl=s.wasDbl;s.a=s.z;s.z=-1;s.w-=c&7;s.room+=c&7;s.n[W]--;s.chips--;s.flask=false;s.fresh=s.a>=0;bag.push(c);};
  const chance=(s,bag)=>{if(s.shield>0||!bag.length)return 0;let n=0;for(const c of bag)if(c<8&&c>s.room)n++;return n/bag.length;};
  // The final total, as total*100+space so that ties break as in the rules. Black and the bonus die depend on the others: see key().
  const end=s0=>{let s=s0;if(s.aside.length){s=copy(s0);for(const c of s0.aside)add(s,c);}
    const at=s.pos;let pos=s.pos,pts=s.pts,ru=s.rubies,m=s.n[P];if(V.g===3&&s.w===7)pos=Math.min(52,pos+s.green);if(V.g===1)ru+=(s.a>>3===G?1:0)+(s.z>=0&&s.z>>3===G?1:0);
    if(pv===1&&m){pts+=m>2?2:1;if(m===2)ru++;}else if(pv===2&&m){pts+=[0,1,3,6][Math.min(3,m)];if(m!==2)ru++;}else if(pv===3)pts+=s.far;
    if(has(g,'tidy')&&!s.boom&&s.w<=4)ru++;if(has(g,'longpour')&&s.chips>=8){pts++;ru++;}if(has(g,'daredevil')&&!s.boom&&(s.w===6||s.w===7))pts+=2;if(has(g,'rainbow')&&s.n.filter(x=>x).length>3)pts+=3;
    const T=TRACK[pos+1],a=T.pts*twice,c=Math.floor(T.coins/5);if(T.ruby)ru++;return{pts:pts+(s.boom&&!s.saved?Math.max(a,c):a+c),ru,pos,at,safe:!s.boom,k:s.n[K]};};
  const key=(e,ru,pts)=>(e.pts+pts+(e.ru+ru>>1))*100+e.pos;
  // ---- where the rivals end up
  const N=g.players.length,R0=[];for(let d=1;d<N;d++){const q=g.players[(p.id+d)%N],s=potOf(g,q);R0.push([s,s.out?null:bagOf(q,false),s.out?end(s):null]);}
  const tables=[];for(let t=0;t<TABLES;t++){const E=R0.map(([s0,b0,e])=>{if(e)return e;const s=copy(s0),bag=[...b0];while(!s.out&&bag.length&&s.pos<52){const c=chance(s,bag);if(c>.16&&s.flask&&s.fresh&&s.a>>3===W&&(s.a&7)>1){unflask(s,bag);continue;}if(c>LIMIT)break;take(s,pull(bag),bag);}return end(s);});
    // The bonus die, with each face met in turn, goes to whoever is furthest.
    const f=t%6,top=Math.max(-1,...E.filter(e=>e.safe).map(e=>e.at));let best=-1,lifted=-1;E.forEach(e=>{const win=key(e,0,0),die=e.safe&&e.at===top?key(e,f===3?1:0,f<2?1:f===2?2:0):win;lifted=Math.max(lifted,die);best=Math.max(best,win);});
    tables.push({f,top,best,lifted,l:E[0].k,r:E[E.length-1].k});}
  const seen=new Map();
  const winsAs=e=>{const id=((e.pts*64+e.ru)*64+e.pos)*64*2*32+(e.at*2+(e.safe?1:0))*32+e.k;let v=seen.get(id);if(v!==undefined)return v;v=0;
    for(const t of tables){const black=e.k>t.l&&e.k>t.r?1:0,mine=e.safe&&e.at>=t.top,x=key(e,black+(mine&&t.f===3?1:0),mine?(t.f<2?1:t.f===2?2:0):0),o=mine&&e.at>t.top?t.best:t.lifted;v+=x>o?1:x===o?.5:0;}
    v/=tables.length;seen.set(id,v);return v;},wins=s=>winsAs(end(s));
  return{roll,wins,winsAs,take,pull,unflask,chance,twice};}
// For the look-ahead in brain.js: the chance to win once my pot has ended as in v (see viewOf there).
export function lastLeaf(g,p){const{winsAs,twice}=table(g,p),gb=book(g,'g'),pb=book(g,'p');return v=>{const T=TRACK[v.pos+1],a=T.pts*twice,c=Math.floor(T.coins/5),m=v.pm;let ru=p.rubies+v.xr+(T.ruby?1:0)+(gb===1?v.gl:0),pts=p.pts+v.xp+(v.boom&&!v.saved?Math.max(a,c):a+c);
    if(pb===1){pts+=m>2?2:m?1:0;if(m===2)ru++;}else if(pb===2&&m){pts+=[0,1,3,6][m];if(m!==2)ru++;}return winsAs({pts,ru,pos:v.pos,at:v.dpos,safe:!v.boom,k:v.kk});};}
export function closer(g,p,bias=0){
  const{roll,wins,take,pull,unflask,chance}=table(g,p);
  // ---- my own bag. Each deal is played to the end once, noting the chance to win and the danger at every step.
  // Then the best of many simple plans is found: "stop once the chance to win is at least x, or the danger is more than y".
  const me=potOf(g,p),mine=bagOf(p,true),XS=[.05,.1,.15,.2,.25,.3,.35,.4,.45,.5,.55,.6,.7,.8,.9,2],YS=[.1,.2,.3,.4,.55,1.1];
  const go=(s0,b0)=>{const sum=new Float64Array(XS.length*YS.length);
    for(let d=0;d<DEALS;d++){const s=copy(s0),bag=[...b0],W=[],C=[];for(;;){if(!bag.length||s.pos>=52||s.out){W.push(wins(s));C.push(9);break;}take(s,pull(bag),bag);
        if(!s.out&&s.flask&&s.fresh&&s.a>=0&&s.a>>3===0&&(s.a&7)>1&&chance(s,bag)>.16)unflask(s,bag);
        const c=s.out?9:chance(s,bag);W.push(c===0?-1:wins(s));C.push(c);if(s.out)break;}
      for(let x=0;x<XS.length;x++)for(let y=0;y<YS.length;y++){let i=0;while(C[i]===0||C[i]<9&&W[i]<XS[x]&&C[i]<=YS[y])i++;sum[x*YS.length+y]+=W[i];}}
    return Math.max(...sum)/DEALS;};
  const stop=wins(me),draw=go(me,mine);let fl=-1;if(canFlask(g,p)){const s=copy(me),bag=[...mine];unflask(s,bag);fl=go(s,bag);}
  return{stop,draw,flask:fl,best:fl>=draw&&fl+bias>stop?'flask':draw+bias>stop?'draw':'stop'};}

