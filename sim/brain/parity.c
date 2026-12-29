// Reads positions written by parity.mjs and prints what the C player would do and its numbers.
#define CRN 1
#define BRAIN 1
#include "pol2.h"
int main(int c,char**v){allInit();static Net NA,N1;FILE*f=fopen(v[1],"rb");if(fread(&NA,sizeof NA,1,f)!=1)return 2;fclose(f);char o1[300];snprintf(o1,300,"%s.1",v[1]);f=fopen(o1,"rb");const bool own=f;if(f){if(fread(&N1,sizeof N1,1,f)!=1)return 2;fclose(f);}static Game g;static Pol P;P.shop=P.draw=1;P.depth=P.ps=1;P.pd=0;P.ms=.003f;P.rmask=~0u;int me,np;
  while(scanf("%d %d",&me,&np)==2){memset(&g,0,sizeof g);g.np=np;g.rounds=9;int b[5];if(scanf("%d %d %d %d %d %d %d",&g.round,&g.phase,&g.event,b,b+1,b+2,b+3)!=7||scanf("%d",b+4)!=1)return 3;for(int k=0;k<NCOL;k++)g.bk[k]=1;for(int k=0;k<5;k++)g.bk[VC[k]]=b[k];g.bk[K_k]=np==2?2:1;setPol(&P,setOf(g.bk),false);const Net*N=own&&setOf(g.bk)==1?&N1:&NA;P.n=N;P.ms=setOf(g.bk)==4?.02f:.003f;for(int k=0;k<NCHIP;k++)if(scanf("%d",&g.supply[k])!=1)return 3;
    for(int i=0;i<np;i++){Player*p=&g.p[i];int out,fr,n;if(scanf("%d %d %d %d %d %d %d %d %d %d %d %d",&p->pts,&p->rubies,&p->flask,&p->start,&p->pos,&out,&p->boom,&p->saved,&fr,&p->dbl,&p->shield,&p->coins)!=12)return 3;p->fresh=fr;p->st=out?ST_OUT:ST_DRAW;for(int k=0;k<NCHIP;k++){if(scanf("%d",&p->cnt[k])!=1)return 3;p->nbag+=p->cnt[k];}
      if(scanf("%d",&n)!=1)return 3;p->npot=n;for(int k=0;k<n;k++){int a,q,r,d;if(scanf("%d %d %d %d",&a,&q,&r,&d)!=4)return 3;p->pot[k]=(Pot){a,q,r,d};}potFacts(p);if(scanf("%d",&n)!=1)return 3;p->naside=n;for(int k=0;k<n;k++){int a;if(scanf("%d",&a)!=1)return 3;p->aside[k]=a;}if(scanf("%d",&n)!=1)return 3;if(n){p->nask=1;p->ask[0].k=Q_PEEK;p->ask[0].n=n;for(int k=0;k<n;k++){int a;if(scanf("%d",&a)!=1)return 3;p->ask[0].opt[k]=a;}}}
    Act a={0};
    if(g.phase==PH_SHOP){Bk L[MB];static float x[MB];g.p[me].ncart=-1;netShop(&g,me,&P,&a);const int m=shopVals(&g,me,N,L,x);int q=0;for(int k=0;k<m;k++)if(same(&L[k],&a))q=k;printf("%.6f",x[q]);for(int k=0;k<18;k++)for(int j=0;j<a.n;j++)if(a.it[j]==k)printf(" %s",CHIP_NAME[k]);puts("");}
    else if(g.p[me].nask){netPeek(&g,me,&P,&a);printf("%d\n",a.v);}
    else{float L[3];LOOK=L;netDraw(&g,me,&P,&a);printf("%s %.6f %.6f %.6f\n",a.t==A_FLASK?"flask":a.t==A_DRAW?"draw":"stop",L[0],L[1],L[2]);}}
  return 0;}
