// How good are quick look-aheads? Regret, judged by a deep one, on positions of net-shopping games. depth2 net secs set
#define CRN 1
#define BRAIN 1
#include "pol2.h"
#include <time.h>
static double now(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec+t.tv_nsec*1e-9;}
int main(int c,char**v){allInit();static Net N;FILE*f=fopen(v[1],"rb");if(fread(&N,sizeof N,1,f)!=1)return 2;Pol P,H;memset(&P,0,sizeof P);memset(&H,0,sizeof H);
  static const struct{int d,s,t,cap;}K[]={{1,0,0,1<<30},{1,3,0,5000},{1,3,0,1<<30},{2,3,0,1<<30},{0,0,1,1<<30},{0,1,1,1<<30},{1,0,1,1<<30},{1,1,1,1<<30},{1,1,1,3000},{2,0,1,1<<30},{2,1,1,1<<30},{1,3,1,1<<30},{-1}};enum{NK=13};static double rg[NK][2],T[NK],mx[NK];static double st[NK],mst[NK];int nd=0,ng=0;static Game g;const double t0=now(),lim=atof(v[2]);
  for(int s=0;now()-t0<lim;s++){ng++;Cfg o;setCfg(&o,4,v[3],fm(s*77),0);const int sn=setOf(o.books);setPol(&P,sn,false);setPol(&H,sn,false);P.n=&N;P.shop=1;P.rmask=~0u;newGame(&g,fm(99+s),&o);const int h=s%4;Ctl C[4];for(int i=0;i<4;i++)C[i]=(Ctl){0,NULL,i==h?&P:&H};
    while(g.phase!=PH_OVER)for(int i=0;i<4;i++)while(waiting(&g,i)){const bool d=g.phase==PH_DRAW&&!g.p[i].nask;Player*p=&g.p[i];if(d&&i==h&&p->nbag&&p->pos<52&&!p->shield&&riskyChips(&g,p)&&(g.round==9||xu()<.35)){const int f9=g.round==9;if(f9)leaf9(&g,i,P.b[0]);else leafFrom(&g,i,&N);St q;stFrom(p,&q);const bool fl=canFlask(&g,p);nd++;Act a;brainDecide(&g,i,P.b[0],&a);const int hc=a.t==A_DRAW?0:a.t==A_STOP?1:2;
          SMAX=2;TAIL=1;CAP=1<<30;const float R[3]={dpDraw(&q,4),leafOf(&q,0,0),fl?dpFlask(&q,3):-1},m=fmaxf(R[0],fmaxf(R[1],R[2]));
          for(int k=0;k<NK;k++){int b=hc;if(K[k].d>=0){const double t=now();SMAX=K[k].s;TAIL=K[k].t;CAP=K[k].cap;GEN++;STEPS=0;float w[3];double tot=0;for(;;){w[0]=dpDraw(&q,K[k].d+1);w[1]=leafOf(&q,0,0);w[2]=fl?dpFlask(&q,K[k].d):-1;tot+=STEPS;if(STEPS<=CAP||!SMAX)break;SMAX=SMAX>1;STEPS=0;GEN++;}for(int j=0;j<3;j++)if(w[j]>w[b])b=j;const double e=now()-t;T[k]+=e;mx[k]=fmax(mx[k],e);st[k]+=tot;mst[k]=fmax(mst[k],tot);}rg[k][f9]+=(m-R[b])/(f9?1:.35);}}
        step(&g,i,&C[i]);if(d)break;}}
  printf("%d games\n",ng);for(int k=0;k<NK;k++)printf("depth %d free %d tail %d cap %d: loses %.2f in rounds 1-8, %.2f in 9 (win %% a game). %.0f us, most %.1f ms; steps %.0f, most %.0f\n",K[k].d,K[k].s,K[k].t,K[k].cap,100*rg[k][0]/ng,100*rg[k][1]/ng,1e6*T[k]/nd,1e3*mx[k],st[k]/nd,mst[k]);return 0;}
