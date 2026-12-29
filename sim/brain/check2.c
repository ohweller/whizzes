#include <time.h>
#define CRN 1
#define BRAIN 1
#include "pol2.h"
static float toy(const View*v,int fl){return (v->boom&&!v->saved?.02f*v->pos:.5f+.04f*v->pos)+.15f*v->gl+.05f*v->gv+.1f*v->pm+.07f*imin(v->kk,3)+.2f*fl+(T_RUBY[imin(LAST,v->pos+1)]?.2f:0)+.03f*v->xp+.06f*v->xr+.01f*v->dpos;}
static double got;static Game G;static int R0,P0;static void hk(Game*g,Player*p){if(p==&g->p[0]){View v;viewOf(g,p,&v);v.xr+=p->rubies-R0;v.xp+=p->pts-P0;got=toy(&v,p->flask);}}
int main(int c,char**a){setlinebuf(stdout);allInit();HOOK=hk;const int from=atoi(a[1]),to=atoi(a[2]);
  for(int t=from;t<to;t++){Cfg o;const char S[2]={t%5==4?'m':'1'+t%5,0};setCfg(&o,4,S,fm(t),0);newGame(&G,777+t,&o);G.event=t%3==2?(int[]){E_calm,E_sugar,E_tidy,E_rainbow,E_longpour,E_daredevil}[t/3%6]:-1;Player*p=&G.p[0];R0=p->rubies;P0=p->pts;for(int q=0;q<4;q++){int c=xr()%NCHIP;if(COL[c]==K_w)continue;p->bag[p->nbag++]=c;p->cnt[c]++;}G.round=7;St s;dpGame(&G,p);stFrom(p,&s);DP.fn=toy;DP.full=1;NODES=0;const double v=dpVal(&s,0);const double nn=NODES;static Game Z;Z=G;double m=0,m2=0;const int N=20000;
    for(int k=0;k<N;k++){G=Z;Player*p=&G.p[0];G.seed=fm(k+t*100000);G.lock=0;G.ndraw=2;for(int j=0;j<4;j++)G.h1[j]=mixRound(G.seed^0x9e3779b9u,j+101);p->sorted=-1;sortBag(p);shuffle(&G,0,p->bag,p->nbag);p->sorted=0;
      while(p->st==ST_DRAW||p->nask){Act x;if(p->nask){const Ask*q=&p->ask[0];if(q->k==Q_PEEK){St s;stFrom(p,&s);St z=s;z.fresh=0;int b=-1;float bv=dpVal(&z,0);for(int j=0;j<q->n;j++){float y=dpPlace(&s,q->opt[j],0);if(y>bv){bv=y;b=j;}}x.v=b;}else if(q->k==Q_ASIDE)break;else x.v=1;answer(&G,0,&x);continue;}
        if(!p->nbag||p->pos>=52){goOut(&G,p);break;}
        if(p->shield||!riskyChips(&G,p)){drawOne(&G,p);continue;}St s;stFrom(p,&s);const float d=dpDraw(&s,0),e=leafOf(&s,0,0),f=canFlask(&G,p)?dpFlask(&s,0):-1;if(f>d&&f>e){x.t=A_FLASK;act(&G,0,&x);}else if(d>=e)drawOne(&G,p);else goOut(&G,p);}
      m+=got;m2+=got*got;}
    m/=N;const double se=sqrt((m2/N-m*m)/N);printf("%sset %s g%d b%d r%d y%d p%d event %s bag %d: solver %.4f engine %.4f +-%.4f z %.1f (%.0fk)\n",fabs(v-m)>3*se?"!!! ":"",S,G.bk[K_g],G.bk[K_b],G.bk[K_r],G.bk[K_y],G.bk[K_p],G.event<0?"-":EVENT_NAME[G.event],Z.p[0].nbag,v,m,1.96*se,(v-m)/se,nn/1e3);}
}
