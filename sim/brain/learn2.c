// learn2 out init|new secs lr0 lr1 lambda table-letters sets np-list event-share policy(0 Hard, 1 net itself)
//   letters: h three Hards, m three Mediums, x mixed, s all the learner. np-list e.g. 4443322. sets e.g. 1 or 1234m
#define CRN 0
#define BRAIN 1
#include "pol2.h"
#include <time.h>
static double now(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec+t.tv_nsec*1e-9;}
static Net N,E,PN,G_,M1,M2;static int gn;static int64_t gt;static double LR;
static void adam(void){float*restrict w=(float*)&N,*restrict e=(float*)&E,*restrict g=(float*)&G_,*restrict m1=(float*)&M1,*restrict m2=(float*)&M2;gt++;const float inv=1.f/gn,c1=1/(1-pow(.9,gt)),c2=1/(1-pow(.999,gt)),lr=LR,ed=gt<3000?.995f:.9995f;
  static size_t from=1;if(from==1)from=getenv("HEADS")?offsetof(Net,h)/sizeof(float):0;
  for(size_t i=from;i<NWT;i++){const float x=g[i]*inv;m1[i]=.9f*m1[i]+.1f*x;m2[i]=.999f*m2[i]+.001f*x*x;w[i]-=lr*(m1[i]*c1/(sqrtf(m2[i]*c2)+1e-7f)+1e-4f*w[i]);e[i]=ed*e[i]+(1-ed)*w[i];}memset(g,0,sizeof G_);gn=0;}
static double LS[NH];static uint64_t LN[NH];
static void fit(int hd,const float*x,float y){const Net*n=&N;const Head*d=&n->h[hd];Head*gd=&G_.h[hd];float s[H1],t[H2],z=d->cb;netL1(n,x,s);memcpy(t,d->bb,sizeof t);for(int h=0;h<H1;h++){const float v=s[h];if(v<=0)continue;z+=v*d->c2[h];for(int j=0;j<H2;j++)t[j]+=v*d->b[h][j];}for(int j=0;j<H2;j++)if(t[j]>0)z+=t[j]*d->c[j];
  const float e=sigm(z)-y;LS[hd]+=e*e;LN[hd]++;gd->cb+=e;float dt[H2],ds[H1]={0};for(int j=0;j<H2;j++){dt[j]=t[j]>0?e*d->c[j]:0;if(t[j]>0)gd->c[j]+=e*t[j];gd->bb[j]+=dt[j];}
  for(int h=0;h<H1;h++){if(s[h]<=0)continue;float a=e*d->c2[h];gd->c2[h]+=e*s[h];for(int j=0;j<H2;j++){a+=dt[j]*d->b[h][j];gd->b[h][j]+=s[h]*dt[j];}ds[h]=a;G_.ab[h]+=a;}
  for(int i=0;i<NI;i++){const float v=x[i];if(v==0)continue;float*w=G_.a[i];for(int h=0;h<H1;h++)w[h]+=v*ds[h];}
  if(++gn>=256)adam();}
typedef struct{float x[NI],greedy;bool has,odd;}Rec;
static Rec R[MAXP][2][10];static bool ODDR[MAXP][10];static Pol PL[MAXP];static bool REC[MAXP];
static void hook(Game*g,Player*p){const int i=p-g->p;if(!REC[i])return;Rec*r=&R[i][0][g->round];facts(g,i,0,NULL,0,r->x,NULL);r->has=true;}
static void recShop(Game*g,int i,const Act*a){Rec*r=&R[i][1][g->round];facts(g,i,1,a->it,a->n,r->x,NULL);r->has=true;}
int main(int c,char**v){setlinebuf(stdout);allInit();XS^=time(NULL)*0x9e3779b97f4a7c15ull;for(int i=0;i<20;i++)xr();const char*out=v[1];const double secs=atof(v[3]),lr0=atof(v[4]),lr1=atof(v[5]),lam=atof(v[6]);const char*mix=v[7],*sets=v[8],*nps=v[9];const double evs=atof(v[10]);const bool self=atoi(v[11]);
  if(!strcmp(v[2],"new"))netInit(&N);else{FILE*f=fopen(v[2],"rb");if(!f||fread(&N,sizeof N,1,f)!=1)return 2;fclose(f);}E=N;PN=N;
  Pol H[6],M,me;memset(H,0,sizeof H);memset(&M,0,sizeof M);for(int s=1;s<6;s++)setPol(&H[s],s,false);setPol(&M,1,true);HOOK=hook;static Game g;const double t0=now();double tl=t0;uint64_t games=0;const int nmix=strlen(mix),ns=strlen(sets),nn=strlen(nps);SMAX=1;X9=24;
  for(;;games++){if(games%64==0){const double t=now()-t0;if(t>secs)break;LR=lr0*pow(lr1/lr0,t/secs);}
    const char tb=mix[xr()%nmix];const int np=nps[xr()%nn]-'0',s0=xr()%np;const char*set=&sets[xr()%ns];Cfg o;setCfg(&o,np,set,(uint32_t)xr(),xu()<evs);{int bk[NCOL];memcpy(bk,o.books,sizeof bk);const Pol*h=&H[setOf(bk)];me=*h;if(self){me.n=&PN;me.shop=me.draw=1;me.depth=0;me.rmask=~0u;me.pd=0;me.ps=1;me.ex=1;}
    for(int i=0;i<np;i++){const bool mine=i==s0||tb=='s';PL[i]=mine?me:tb=='h'?*h:tb=='m'?M:(xr()&1?*h:M);REC[i]=mine||(!self&&tb=='h');}}
    memset(ODDR,0,sizeof ODDR);for(int i=0;i<np;i++)for(int k=0;k<2;k++)for(int r=0;r<10;r++)R[i][k][r].has=R[i][k][r].odd=false;for(int i=0;i<np;i++)if(REC[i])for(int r=1;r<10;r++)ODDR[i][r]=(xr()&7)==0;
    newGame(&g,(uint32_t)xr(),&o);int shopSeen=0;
    while(g.phase!=PH_OVER){if(g.lock&&g.phase==PH_DRAW)g.lock=0;
      if(g.phase==PH_SHOP&&shopSeen!=g.round){shopSeen=g.round;for(int i=0;i<np;i++)if(REC[i]&&g.p[i].ncart==0){Act a={.n=0};recShop(&g,i,&a);}}
      for(int i=0;i<np;i++)while(waiting(&g,i)){Player*p=&g.p[i];const bool d=g.phase==PH_DRAW&&!p->nask;Act a;const int rd=g.round;
        if(d&&p->nbag&&p->pos<52&&(p->shield||!riskyChips(&g,p))){drawOne(&g,p);if(!g.ndraw)flow(&g);break;}
        polDecide(&g,i,&PL[i],&a);
        if(REC[i]&&d&&ODDR[i][rd]&&p->nbag&&p->pos<52){const double u=xu();if(u<.35)a.t=a.t==A_DRAW?A_STOP:A_DRAW;else if(u<.42&&canFlask(&g,p))a.t=A_FLASK;}
        if(REC[i]&&g.phase==PH_SHOP&&!p->nask){Rec*r=&R[i][1][rd];r->odd=false;if(xu()<.3){Bk L[MB];const int m=baskets(&g,p,L);if(m>1){float x[NI];facts(&g,i,1,a.it,a.n,x,NULL);r->greedy=netV(&E,headOf(1,rd),x);r->odd=true;int q=0,best=-1;const bool rich=xu()<.7;
              for(int t=0;t<6;t++){q=1+xr()%(m-1);int cost=0;for(int k=0;k<L[q].n;k++)cost+=priceOf(&g,L[q].it[k]);if(cost>best){best=cost;a.n=L[q].n;memcpy(a.it,L[q].it,3);}if(!rich)break;}}}
          recShop(&g,i,&a);}
        if(!act(&g,i,&a)){if(p->nask&&p->ask[0].k==Q_UPGRADE)skipUpgrade(&g,i);else abort();}
        if(d)break;}}
    const float share=1.f/__builtin_popcount(g.winners);const bool mir=np>2;
    for(int i=0;i<np;i++)if(REC[i]){float t=g.winners>>i&1?share:0;bool ok=true;
      for(int r=9;r>0;r--){
        if(r<9){Rec*q=&R[i][1][r];if(q->has){const int hd=headOf(1,r);if(ok){if(mir&&xr()&1)mirror(q->x);fit(hd,q->x,t);}t=q->odd?q->greedy:ok?lam*t+(1-lam)*netV(&E,hd,q->x):netV(&E,hd,q->x);ok=true;}}
        Rec*q=&R[i][0][r];if(!q->has)continue;const int hd=headOf(0,r);if(ok){if(mir&&xr()&1)mirror(q->x);fit(hd,q->x,t);}
        if(ODDR[i][r])ok=false;else{t=ok?(r==9?netV(&E,hd,q->x):lam*t+(1-lam)*netV(&E,hd,q->x)):netV(&E,hd,q->x);ok=true;}}}
    if(now()-tl>150){tl=now();FILE*f=fopen(out,"wb");fwrite(&E,sizeof E,1,f);fclose(f);}
  }
  FILE*f=fopen(out,"wb");fwrite(&E,sizeof E,1,f);fclose(f);printf("%.2fM games, rmse leaf",games/1e6);for(int r=0;r<18;r++)printf("%s%.4f",r==9?" | shop ":" ",LN[r]?sqrt(LS[r]/LN[r]):0);puts("");return 0;}
