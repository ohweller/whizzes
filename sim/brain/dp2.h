// Round solver for versions 1-4 of every colour. What is in the pot follows from the bag (whites can come back), except what is kept here.
#pragma once
#include "net2.h"
typedef struct{uint8_t rem[NCHIP];uint8_t n,pos,ws,l1,l2,l3,fresh,dw,dbl,fl,sh,fa,xp,xr,pk;uint32_t h,h2;}St; // l: last chips, 1-3 white by size, 4-6 green 1,2,4. dw: the last white moved double. fa: first red set aside
#define TN (1<<15)
typedef struct{uint32_t a,b;uint32_t gen;float v;}TE;
static TE*TT;static uint32_t GEN;static uint64_t NODES;static int SMAX=1;
static const uint32_t Z1[NCHIP]={0x9e3779b1,0x85ebca77,0xc2b2ae3d,0x27d4eb2f,0x165667b1,0xd3a2646d,0xfd7046c5,0xb55a4f09,0x8f1bbcdd,0xca62c1d7,0x5a827999,0x6ed9eba1,0x7b1fa2f3,0x3c6ef373,0xa54ff53b,0x510e527f,0x9b05688d,0x1f83d9ab};
static const uint32_t Z2[NCHIP]={0x243f6a89,0x85a308d3,0x13198a2f,0x03707345,0xa4093823,0x299f31d1,0x082efa99,0xec4e6c89,0x452821e7,0x38d01377,0xbe5466cf,0x34e90c6d,0xc0ac29b7,0xc97c50dd,0x3f84d5b5,0xb5470917,0x9216d5d9,0x8979fb1b};
#define LFN 4096
typedef struct{uint32_t a,b,gen;float v;}LE;
static struct{int cn[NCHIP],tot,bk[NCOL],calm,sugar,ev,up;LE leaf[LFN];float(*fn)(const View*v,int fl);int full;}DP;
static void dpInit(void){if(!TT)TT=calloc(TN,sizeof(TE));}
static int STEPS,CAP=3000;__attribute__((constructor)) static void capEnv(void){if(getenv("CAP"))CAP=atoi(getenv("CAP"));} // when a look-ahead takes more than CAP steps it is given up and done again with fewer free draws
static void dpNew(void){GEN++;STEPS=0;}
#define OUTOF(c) (DP.cn[c]-s->rem[c])
IN int reds(const St*s){return OUTOF(C_r1)+OUTOF(C_r2)+OUTOF(C_r4);}IN int yels(const St*s){return OUTOF(C_y1)+OUTOF(C_y2)+OUTOF(C_y4);}
IN int limOf(const St*s){int l=7+DP.calm;if(DP.bk[K_y]==3){const int n=yels(s);l+=n>=3?2:n>=1;}return l;}
static float leafOf(const St*s,int boom,int saved){View v={.boom=boom,.saved=saved,.out=1,.ws=s->ws,.kk=OUTOF(C_k1),.pm=imin(3,OUTOF(C_p1)),.xp=s->xp,.xr=s->xr};int l1=s->l1,l2=s->l2,pos=s->pos;
  if(DP.bk[K_r]==2){const int n=reds(s);if(n){int m=OUTOF(C_r1)+2*OUTOF(C_r2)+(4+DP.sugar)*OUTOF(C_r4);if(s->dbl)m+=s->fa==4?4+DP.sugar:s->fa;pos=imin(MAX_POS,pos+m);l2=n>1?0:l1;l1=0;}}
  const int g1=l1>3,g2=l2>3;v.gl=g1+g2;if(DP.bk[K_g]==2)v.gv=(g1?1<<(l1-4):0)+(g2?1<<(l2-4):0);
  v.dpos=pos;if(DP.bk[K_g]==3&&s->ws==7)pos=imin(MAX_POS,pos+OUTOF(C_g1)+2*OUTOF(C_g2)+4*OUTOF(C_g4));v.pos=pos;
  if(DP.ev>=0){int in=DP.tot-s->n;if(DP.ev==E_tidy&&!boom&&s->ws<=4)v.xr++;if(DP.ev==E_longpour&&in>=8)v.xp++,v.xr++;if(DP.ev==E_daredevil&&!boom&&(s->ws==6||s->ws==7))v.xp+=2;if(DP.ev==E_rainbow){int m=0;for(int c=0;c<NCHIP;c++)if(OUTOF(c))m|=1<<COL[c];if(__builtin_popcount(m)>=4)v.xp+=3;}}
  if(DP.up&&v.pm){bool o=false,w=false;for(int c=0;c<NCHIP;c++)if(STEP1[c]&&OUTOF(c))STEP1[c]==1?(o=true):(w=true);v.up=upOf(v.pm,o,w);}
  const uint32_t a=v.pos|v.dpos<<6|boom<<12|saved<<13|v.gl<<14|v.gv<<16|v.pm<<20|imin(15,v.kk)<<22|s->fl<<26,b=v.xp|v.xr<<8|v.up<<14;LE*e=&DP.leaf[(a*0x9e3779b1u^b*0x85ebca77u)>>20];if(e->gen==GEN&&e->a==a&&e->b==b)return e->v;
  const float r=DP.fn(&v,s->fl);*e=(LE){a,b,GEN,r};return r;}
#define DEC(d) ((d)&15?(d)-1:(d))
static float dpVal(const St*s,int d);
IN int riskOf(const St*s){const int r=limOf(s)-s->ws;return(r<1?s->rem[C_w1]:0)+(r<2?s->rem[C_w2]:0)+(r<3?s->rem[C_w3]:0);}
IN void take(St*t,int c){t->rem[c]--;t->n--;t->h-=Z1[c];t->h2-=Z2[c];} IN void put(St*t,int c){t->rem[c]++;t->n++;t->h+=Z1[c];t->h2+=Z2[c];}
IN void push(St*t,int code){t->l3=t->l2;t->l2=t->l1;t->l1=code;if(DP.bk[K_r]!=3){if(t->l2<4)t->l2=0;if(t->l3<4)t->l3=0;}if(!t->fl)t->l3=0;}
static float dpPeek(const St*s0,int d);
static float dpPlace(const St*s,int c,int d){St t=*s;take(&t,c);const int k=COL[c],v=VAL[c];if(t.sh)t.sh--;
  if(k==K_r&&DP.bk[K_r]==2){if(!reds(s))t.fa=DP.bk[K_y]==2?v:0;t.fresh=0;return dpVal(&t,d);}
  int m=v==4&&DP.sugar?5:v;if(s->dbl)m*=2;
  if(k==K_r){if(DP.bk[K_r]==1){const int o=OUTOF(C_o1);m+=o>=3?2:o>=1;}else if(DP.bk[K_r]==3&&s->l1&&s->l1<4)m+=s->l1;}
  else if(c==C_w1&&DP.bk[K_r]==4&&reds(s))m++;else if(k==K_y&&DP.bk[K_y]==4){const int n=yels(s)+1;if(n<=3)m+=n;}
  t.pos=imin(MAX_POS,s->pos+m);t.dbl=0;t.dw=0;t.fresh=1;
  if(k==K_w){const int room=limOf(s)-s->ws;t.ws+=v;push(&t,v);t.dw=s->dbl;if(v>room)return leafOf(&t,1,s->sh>0);return dpVal(&t,d);}
  const int pw=s->fresh&&s->l1&&s->l1<4;push(&t,k==K_g&&DP.bk[K_g]!=3?(DP.bk[K_g]==2?(v==4?6:3+v):4):0);
  if(k==K_y){if(DP.bk[K_y]==1&&pw){put(&t,C_w1+s->l1-1);t.ws-=s->l1;t.l2=s->l2;t.l3=s->l3;}else if(DP.bk[K_y]==2)t.dbl=1;}
  else if(k==K_b){const int b=DP.bk[K_b];if(b==1){if(t.n){t.pk=imin(v,t.n);return dpPeek(&t,d);}}else if(b==2)t.sh=imax(t.sh,v);else if(T_RUBY[t.pos]){if(b==3)t.xr++;else t.xp+=v;}}
  else if(k==K_p&&DP.bk[K_p]==3)t.xp+=imin(3,T_COINS[t.pos]/10);
  return dpVal(&t,d);}
IN float choose(int n,int k){if(k>n)return 0;float r=1;for(int i=0;i<k;i++)r*=(float)(n-i)/(k-i);return r;}
IN void keys(const St*s,int d,uint32_t*a,uint32_t*b){const uint32_t f1=s->pos|s->ws<<6|s->l1<<10|s->l2<<13|s->l3<<16|s->fresh<<19|s->dw<<20|s->dbl<<21|s->fl<<22|s->sh<<23|(s->fa==4?3:s->fa)<<26,f2=s->xp|s->xr<<7|(DP.full?0:d+1)<<12|s->pk<<20;
  uint32_t x=(s->h^f1)*0x85ebca6bu;x=(x^x>>15^f2)*0xc2b2ae35u;x^=x>>16;*a=x;x=(s->h2^f2)*0x9e3779b1u;x=(x^x>>14^f1)*0x27d4eb2fu;*b=x^x>>15;}
static float dpPeek(const St*s0,int d){uint32_t a,b;keys(s0,d,&a,&b);TE*e=&TT[a&(TN-1)];if(e->gen==GEN&&e->a==a&&e->b==b)return e->v;St s=*s0;const int v=s.pk;s.pk=0;
  float val[NCHIP+1];int cnt[NCHIP+1],m=0;St q=s;q.fresh=0;const float u0=dpVal(&q,d);for(int c=0;c<NCHIP;c++)if(s.rem[c]){const float x=dpPlace(&s,c,DEC(d));cnt[m]=s.rem[c];val[m++]=x;}
  float r;if(v==1){r=0;for(int i=0;i<m;i++)r+=cnt[i]*fmaxf(u0,val[i]);r/=s.n;}
  else{for(int i=1;i<m;i++){const float x=val[i];const int y=cnt[i];int j=i;while(j&&val[j-1]>x){val[j]=val[j-1];cnt[j]=cnt[j-1];j--;}val[j]=x;cnt[j]=y;}
    int le=0;float last=0;const float all=choose(s.n,v);r=0;for(int i=0;i<m;i++){le+=cnt[i];const float F_=choose(le,v)/all;r+=(F_-last)*fmaxf(u0,val[i]);last=F_;}}
  *e=(TE){a,b,GEN,r};return r;}
static float dpDraw(const St*s,int d){float r=0;for(int c=0;c<NCHIP;c++)if(s->rem[c])r+=s->rem[c]*dpPlace(s,c,DEC(d));return r/s->n;}
IN bool dpFlaskable(const St*s){return s->fl&&s->fresh&&s->l1&&s->l1<4;}
static float dpFlask(const St*s,int d){St t=*s;const int v=s->l1,c=C_w1+v-1;const int m=v*(s->dw?2:1)+(v==1&&DP.bk[K_r]==4&&reds(s));put(&t,c);t.ws-=v;t.pos-=m;t.dbl=s->dw;t.dw=0;t.l1=t.l2;t.l2=t.l3;t.l3=0;t.fresh=0;t.fl=0;if(DP.bk[K_r]!=3&&t.l1<4)t.l1=0;return dpVal(&t,d);}
// Past the look-ahead: play on with whites as they are and every other chip as an average one. Rough, but it sees the whole way to the end.
static int TAIL=1,TMEAN;static struct{const St*s;View v;uint32_t id;}TL;
static float tailLeaf(int px,int boom){View v=TL.v;v.pos=v.dpos=imin(MAX_POS,(px+4)>>3);v.boom=boom;const uint32_t a=v.pos|v.dpos<<6|boom<<12|v.pm<<20|imin(15,v.kk)<<22|TL.s->fl<<26,b=v.xp|v.xr<<8;LE*e=&DP.leaf[(a*0x9e3779b1u^b*0x85ebca77u)>>20];if(e->gen==GEN&&e->a==a&&e->b==b)return e->v;const float r=DP.fn(&v,TL.s->fl);*e=(LE){a,b,GEN,r};return r;}
static float tailVal(int px,int ro,int r1,int r2,int r3,int nw){const int n=r1+r2+r3+nw;if(!n||px>=52*8)return tailLeaf(px,0);
  const uint32_t f=px|ro<<9|r1<<13|r2<<17|r3<<20|nw<<23,g=TL.id;uint32_t x=(f^0x5bd1e995u)*0x85ebca6bu;x=(x^x>>15^g)*0xc2b2ae35u;x^=x>>16;uint32_t y=(g^0x1b873593u)*0x9e3779b1u;y=(y^y>>14^f)*0x27d4eb2fu;y^=y>>15;TE*e=&TT[x&(TN-1)];if(e->gen==GEN&&e->a==x&&e->b==y)return e->v;STEPS++;
  float v=nw?nw*tailVal(px+TMEAN,ro,r1,r2,r3,nw-1):0;if(r1)v+=r1*(ro<1?tailLeaf(px+8,1):tailVal(px+8,ro-1,r1-1,r2,r3,nw));if(r2)v+=r2*(ro<2?tailLeaf(px+16,1):tailVal(px+16,ro-2,r1,r2-1,r3,nw));if(r3)v+=r3*(ro<3?tailLeaf(px+24,1):tailVal(px+24,ro-3,r1,r2,r3-1,nw));v/=n;
  if((ro<1&&r1)||(ro<2&&r2)||(ro<3&&r3))v=fmaxf(v,tailLeaf(px,0));*e=(TE){x,y,GEN,v};return v;}
static float tail(const St*s){TL.s=s;TL.v=(View){.out=1,.kk=OUTOF(C_k1),.pm=imin(3,OUTOF(C_p1)),.xp=s->xp,.xr=s->xr};TL.id=imin(15,TL.v.kk)|TL.v.pm<<4|s->fl<<6|s->xp<<7|s->xr<<14|1u<<31;const int w=s->rem[C_w1]+s->rem[C_w2]+s->rem[C_w3];int pos=s->pos;if(DP.bk[K_r]==2)pos=imin(52,pos+OUTOF(C_r1)+2*OUTOF(C_r2)+4*OUTOF(C_r4));return tailVal(pos*8,imax(0,limOf(s)-s->ws),s->rem[C_w1],s->rem[C_w2],s->rem[C_w3],s->n-w);}
static float dpVal(const St*s,int d){NODES++;if(++STEPS>CAP&&SMAX&&!DP.full)return 0;if(!s->n||s->pos>=52)return leafOf(s,0,0);if(!DP.full&&!(d&15)){const float st=leafOf(s,0,0);if(!TAIL)return st;const float t=tail(s);return s->sh||!riskOf(s)?t:fmaxf(st,t);}
  const int rk=s->sh?0:riskOf(s);uint32_t a,b;keys(s,d,&a,&b);TE*e=&TT[a&(TN-1)];if(e->gen==GEN&&e->a==a&&e->b==b)return e->v;
  float v=dpDraw(s,rk||DP.full?d:d>>4<SMAX?d+17:d);if(rk)v=fmaxf(v,leafOf(s,0,0));if(rk&&dpFlaskable(s))v=fmaxf(v,dpFlask(s,DEC(d)));
  *e=(TE){a,b,GEN,v};return v;}
static void tailMean(const St*s){int m=0,n=0;for(int c=0;c<NCHIP;c++)if(COL[c]!=K_w)m+=s->rem[c]*VAL[c],n+=s->rem[c];TMEAN=n?(m*8+n/2)/n:8;}
IN int codeOf(int c){return COL[c]==K_w?VAL[c]:COL[c]==K_g&&DP.bk[K_g]!=3?(DP.bk[K_g]==2?(VAL[c]==4?6:3+VAL[c]):4):0;}
static void dpGame(const Game*g,const Player*p){memcpy(DP.bk,g->bk,sizeof DP.bk);DP.calm=has(g,E_calm);DP.sugar=has(g,E_sugar);DP.ev=g->event;DP.up=g->bk[K_p]==4&&!isFinal(g);DP.tot=fullCnt(p,DP.cn);dpNew();}
static void stFrom(const Player*p,St*s){memset(s,0,sizeof*s);for(int c=0;c<NCHIP;c++)s->rem[c]=p->cnt[c];s->n=p->nbag;if(p->nask&&p->ask[0].k==Q_PEEK)for(int q=0;q<p->ask[0].n;q++){s->rem[p->ask[0].opt[q]]++;s->n++;}
  for(int c=0;c<NCHIP;c++)s->h+=Z1[c]*s->rem[c],s->h2+=Z2[c]*s->rem[c];s->pos=p->pos;s->ws=p->wsum;s->fresh=p->fresh;s->dbl=p->dbl;s->sh=p->shield;s->fl=p->flask;s->fa=DP.bk[K_y]==2&&p->naside?VAL[p->aside[0]]:0;const int n=p->npot;
  s->l1=n?codeOf(p->pot[n-1].c):0;s->l2=n>1?codeOf(p->pot[n-2].c):0;s->l3=n>2&&s->fl?codeOf(p->pot[n-3].c):0;if(DP.bk[K_r]!=3){if(s->l2<4)s->l2=0;if(s->l3<4)s->l3=0;}s->dw=n&&s->l1&&s->l1<4?p->pot[n-1].d:0;
  if(DP.bk[K_p]==3)for(int i=0;i<n;i++)if(COL[p->pot[i].c]==K_p)s->xp+=imin(3,T_COINS[p->pot[i].at]/10);tailMean(s);}
// ---- leaf from the net: only my drawing facts, points, rubies and flask change
static struct{const Net*n;const Head*hd;float s[H1];float x[NI];const Game*g;int me;Tab t;}LF;
static float netLeaf(const View*v,int fl){float y[NI];memcpy(y,LF.x,sizeof y);viewFacts(y,v,LF.t.fin);memset(y+4*PB+52,0,(VX-52)*sizeof(float));viewVers(y+4*PB,DP.bk,v);const Player*p=&LF.g->p[LF.me];const int pts=p->pts+v->xp,rub=p->rubies+v->xr;
  if(pts!=LF.t.pts[LF.me]||rub!=LF.t.rub[LF.me]||fl!=p->flask)money(&LF.t,LF.me,pts,rub,fl,LF.g,y);if(LF.t.fin){View w=*v;w.xp=w.xr=0;finals(&LF.t,LF.me,DP.bk,pts,rub,&w,y);}
  float s[H1];memcpy(s,LF.s,sizeof s);for(int i=0;i<NI;i++){const float d=y[i]-LF.x[i];if(d==0)continue;const float*w=LF.n->a[i];for(int h=0;h<H1;h++)s[h]+=d*w[h];}return sigm(netTop(LF.hd,s));}
static void leafFrom(const Game*g,int i,const Net*n){LF.n=n;LF.hd=&n->h[headOf(0,g->round)];LF.g=g;LF.me=i;facts(g,i,0,NULL,0,LF.x,&LF.t);netL1(n,LF.x,LF.s);DP.fn=netLeaf;dpGame(g,&g->p[i]);}
// ---- last round: exact scoring against sampled finishes of the rivals who still draw (they are taken to play like Hard, whose rule is public)
static int X9=64;typedef struct{int pos,dpos,safe,pts,rub,k,die;}Fin; // pts: without rubies
static Fin FN9[128][MAXP];static int F9N,F9me,F9T,F9top[128],F9best[128][2];static const Player*F9p;static const Game*F9g;
static const int DPT[6]={1,1,2,0,0,0};
static void finOf(const int*bk,int pts,int rub,const View*v,Fin*f){const int t=imin(LAST,v->pos+1),pm=v->pm,b=bk[K_p];int r=rub+v->xr+T_RUBY[t]+(bk[K_g]==1?v->gl:0),s=pts+v->xp+(v->boom&&!v->saved?imax(T_PTS[t],T_COINS[t]/5):T_PTS[t]+T_COINS[t]/5);
  if(b==1){s+=pm>=3?2:pm>0;r+=pm==2;}if(b==2){s+=pm==3?6:pm==2?3:pm;r+=pm&1;}*f=(Fin){v->pos,v->dpos,!v->boom,s,r,v->kk,0};}
IN int key9(const Fin*f,int dp,int dr){return(f->pts+dp+(f->rub+dr)/2)*100+imin(LAST,f->pos+1);}
static float exLeaf(const View*v,int fl){const int T=F9T,m=F9me;Fin me;finOf(F9g->bk,F9p->pts,F9p->rubies,v,&me);float r=0;
  for(int s=0;s<F9N;s++){Fin*f=FN9[s];f[m]=me;int top=-1;for(int j=0;j<T;j++)if(f[j].safe)top=imax(top,f[j].dpos);int best=-1,nb=0;
    #define BR(j) (T==2?f[j].k>f[1-(j)].k:f[j].k>f[((j)+1)%T].k&&f[j].k>f[((j)+T-1)%T].k)
    for(int j=0;j<T;j++){if(j==m)continue;const int d=f[j].safe&&f[j].dpos==top;const int k=key9(&f[j],d?DPT[f[j].die]:0,(d&&f[j].die==3)+BR(j));if(k>best)best=k,nb=1;else if(k==best)nb++;}
    const int br=BR(m);if(me.safe&&me.dpos==top){for(int q=0;q<6;q++){const int k=key9(&me,DPT[q],(q==3)+br);r+=(k>best?1.f:k==best?1.f/(nb+1):0)/6;}}else{const int k=key9(&me,0,br);r+=k>best?1.f:k==best?1.f/(nb+1):0;}}
  return r/F9N;}
static void leaf9(const Game*g,int i,const Brain*rule){static uint32_t rs=12345;static Game q;F9g=g;F9T=g->np;F9me=i;F9p=&g->p[i];int open=0;for(int j=0;j<g->np;j++)if(j!=i&&g->p[j].st==ST_DRAW)open++;F9N=open?X9:6;void*hk=HOOK;HOOK=NULL;
  for(int s=0;s<F9N;s++){const Game*z=g;if(open){z=&q;memcpy(&q,g,offsetof(Game,p));q.lock=0;for(int j=0;j<g->np;j++){Player*d=&q.p[j];const Player*o=&g->p[j];memcpy(d,o,offsetof(Player,bag));d->nbag=o->nbag;memcpy(d->pot,o->pot,o->npot*sizeof(Pot));memcpy(d->aside,o->aside,o->naside);d->ready=0;}
      q.seed=fm(rs+=0x9e3779b9u);for(int j=0;j<=g->np;j++){q.h1[j]=mixRound(q.seed^0x9e3779b9u,j+101);q.rc[j]=0;}q.p[i].st=ST_OUT;q.p[i].nask=0;q.ndraw=99;
      for(int j=0;j<g->np;j++)if(j!=i&&q.p[j].st==ST_DRAW){Player*p=&q.p[j];int n=0;if(p->nask&&p->ask[0].k==Q_PEEK){Ask*a=&p->ask[0];n=a->n;for(int e=0;e<n;e++)p->cnt[a->opt[e]]++,p->nbag++;}p->sorted=-1;sortBag(p);shuffle(&q,j,p->bag,p->nbag);p->sorted=0;for(int e=0;e<n;e++)p->ask[0].opt[e]=bagPop(p);}
      for(int j=0;j<g->np;j++){Player*p=&q.p[j];if(j==i)continue;while(p->st==ST_DRAW){Act a;if(!p->nask&&p->nbag&&p->pos<52&&(p->shield>0||!riskyChips(&q,p))){drawOne(&q,p);continue;}brainDecide(&q,j,rule,&a);if(p->nask)answer(&q,j,&a);else if(a.t==A_DRAW)drawOne(&q,p);else if(a.t==A_STOP)goOut(&q,p);else act(&q,j,&a);}}}
    for(int j=0;j<g->np;j++)if(j!=i){View v;viewOf(g,&z->p[j],&v);finOf(g->bk,z->p[j].pts,z->p[j].rubies,&v,&FN9[s][j]);FN9[s][j].die=open?fm(rs+=77)%6:s;}}
  HOOK=hk;DP.fn=exLeaf;dpGame(g,F9p);}
