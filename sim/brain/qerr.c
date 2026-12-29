// What packing a net costs: how much win chance its choices lose a game, judged by the full net. qerr set secs full.net packed.net...
#define CRN 1
#define BRAIN 1
#include <time.h>
#include "pol2.h"
static double now(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec+t.tv_nsec*1e-9;}
int main(int c,char**v){allInit();static Net N[8];const int n=c-3;for(int k=0;k<n;k++){FILE*f=fopen(v[3+k],"rb");if(!f||fread(&N[k],sizeof(Net),1,f)!=1)return 2;fclose(f);}static double rs[8],rd[8],rs2[8];int ng=0;static Game g;const double t0=now();
  for(int s=0;now()-t0<atof(v[2]);s++){ng++;Cfg o;setCfg(&o,4,v[1],fm(s*77),0);const int sn=setOf(o.books);Pol P={0},H={0};setPol(&P,sn,false);setPol(&H,sn,false);P.n=&N[0];P.shop=P.draw=1;P.depth=1;P.ps=1;P.rmask=~0u;P.ms=.003;newGame(&g,fm(99+s),&o);const int h=s%4;Ctl C[4];for(int i=0;i<4;i++)C[i]=(Ctl){0,NULL,i==h?&P:&H};
    while(g.phase!=PH_OVER)for(int i=0;i<4;i++)while(waiting(&g,i)){Player*p=&g.p[i];const bool d=g.phase==PH_DRAW&&!p->nask;
        if(i==h&&!p->nask&&g.phase==PH_SHOP){Bk L[MB];float x[MB],y[MB];const int m=shopVals(&g,i,&N[0],L,x);float best=0;for(int q=0;q<m;q++)best=fmaxf(best,x[q]);for(int k=1;k<n;k++){Act a;Pol Q=P;Q.n=&N[k];netShop(&g,i,&Q,&a);for(int q=0;q<m;q++)if(same(&L[q],&a)){rs[k]+=best-x[q];}}Act a;netShop(&g,i,&P,&a);for(int q=0;q<m;q++)if(same(&L[q],&a))rs[0]+=best-x[q];}
        if(d&&i==h&&g.round<9&&p->nbag&&p->pos<52&&!p->shield&&riskyChips(&g,p)){float R[3];Act a;LOOK=R;netDraw(&g,i,&P,&a);float w[3]={R[0],R[1],R[2]};const float m=fmaxf(w[0],fmaxf(w[1],w[2]));for(int k=1;k<n;k++){Pol Q=P;Q.n=&N[k];netDraw(&g,i,&Q,&a);rd[k]+=m-w[a.t==A_DRAW?0:a.t==A_STOP?1:2];}LOOK=NULL;}
        step(&g,i,&C[i]);if(d)break;}}
  for(int k=0;k<n;k++)printf("set %s, %d games, %s: shopping loses %.3f, drawing %.3f (win %% a game)\n",v[1],ng,v[3+k],100*rs[k]/ng,100*rd[k]/ng);return 0;}
