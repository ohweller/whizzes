#pragma once
#include "dp2.h"
typedef struct{const Brain*b[2];const Net*n;int shop,draw,depth;unsigned rmask;int pd,ps;const char*nm;int ex;float md,ms;}Pol; // b[1]: 2 players. rmask bits 0-15 draw rounds, 16-31 shop rounds
static Brain MED[2],HB[6][2];static double TAB[5][8][NSHOP];
static void loadB(const char*f,Brain*b,bool two){*b=MED[two];b->t[T_CV]=0;FILE*h=fopen(f,"r");if(!h){perror(f);exit(2);}int i;float v;while(fscanf(h,"%d %f",&i,&v)==2)if(i>=0&&i<T_N)b->t[i]=v;fclose(h);}
static void allInit(void){engineInit();botsInit();brainInit();dpInit();FILE*f=fopen("medium.tab","r");for(int s=1;s<5;s++)for(int r=0;r<8;r++)for(int j=0;j<NSHOP;j++)if(fscanf(f,"%lf",&TAB[s][r][j])!=1)exit(2);fclose(f);brainMedium(&MED[0],TAB,false);brainMedium(&MED[1],TAB,true);
  const char*F[6]={0,"hard/b1.txt","hard/b2.txt","hard/b3.txt","hard/b4.txt","hard/m.txt"};for(int s=1;s<6;s++)for(int t=0;t<2;t++)loadB(F[s],&HB[s][t],t);}
IN int setOf(const int*bk){for(int i=1;i<5;i++)if(bk[VC[i]]!=bk[VC[0]])return 5;return bk[VC[0]];}
static void setPol(Pol*p,int set,bool medium){for(int t=0;t<2;t++)p->b[t]=medium?&MED[t]:&HB[set][t];}
typedef struct{uint8_t n,it[3];}Bk;
static int baskets(const Game*g,const Player*p,Bk*L){Shop h;shopFor(g,p,&h);const bool three=maxBuy(g)>2;int n=0;L[n++]=(Bk){0};for(int x=0;x<h.n;x++){L[n++]=(Bk){1,{h.c[x]}};for(int y=x+1;y<h.n;y++)if(h.pr[x]+h.pr[y]<=p->coins&&h.k[x]!=h.k[y]){L[n++]=(Bk){2,{h.c[x],h.c[y]}};if(three)for(int z=y+1;z<h.n;z++)if(h.pr[x]+h.pr[y]+h.pr[z]<=p->coins&&h.k[z]!=h.k[x]&&h.k[z]!=h.k[y])L[n++]=(Bk){3,{h.c[x],h.c[y],h.c[z]}};}}return n;}
#define MB 700
static int shopVals(const Game*g,int i,const Net*n,Bk*L,float*v){const Player*p=&g->p[i];const int m=baskets(g,p,L);float x[NI],s0[H1];facts(g,i,1,NULL,0,x,NULL);netL1(n,x,s0);int cn[NCHIP],nb=fullCnt(p,cn);const Head*hd=&n->h[headOf(1,g->round)];
  for(int q=0;q<m;q++){float y[PB],s[H1];memcpy(s,s0,sizeof s);memcpy(y,x,sizeof y);for(int k=0;k<L[q].n;k++)cn[L[q].it[k]]++;bagFacts(y,cn,nb+L[q].n,p->start);for(int k=0;k<L[q].n;k++)cn[L[q].it[k]]--;
    #define ADD(f,dv) do{const float d_=(dv);if(d_!=0){const float*w=n->a[f];for(int h=0;h<H1;h++)s[h]+=d_*w[h];}}while(0)
    for(int f=0;f<22;f++)ADD(f,y[f]-x[f]);for(int k=0;k<L[q].n;k++){const int c=L[q].it[k];if(VK[c]>=0)ADD(4*PB+VK[c]*4+g->bk[COL[c]]-1,.5f);}
    v[q]=sigm(netTop(hd,s));}
  return m;}
static bool same(const Bk*b,const Act*a){if(b->n!=a->n)return false;for(int i=0;i<b->n;i++){bool f=false;for(int j=0;j<b->n;j++)f|=a->it[i]==b->it[j];if(!f)return false;}return true;}
static void netShop(const Game*g,int i,const Pol*P,Act*a){Bk L[MB];float v[MB];const int m=shopVals(g,i,P->n,L,v);int b=0;for(int q=0;q<m;q++)if(v[q]>v[b])b=q;if(P->ms>0){brainDecide(g,i,P->b[g->np==2],a);for(int q=0;q<m;q++)if(same(&L[q],a)&&v[b]<=v[q]+P->ms){b=q;break;}}a->t=A_BUY;a->n=L[b].n;memcpy(a->it,L[b].it,3);}
static float*LOOK;static void useLeaf(const Game*g,int i,const Pol*P){if(P->ex&&isFinal(g))leaf9(g,i,&HB[setOf(g->bk)][g->np==2]);else leafFrom(g,i,P->n);}
static void netDraw(const Game*g,int i,const Pol*P,Act*a){useLeaf(g,i,P);St s;const Player*p=&g->p[i];stFrom(p,&s);const int D=P->depth+1,sm=SMAX;float d,e,f;for(;;){d=dpDraw(&s,D),e=leafOf(&s,0,0),f=canFlask(g,p)?dpFlask(&s,D-1):-1;if(STEPS<=CAP||!SMAX)break;SMAX=SMAX>1;STEPS=0;GEN++;}SMAX=sm;if(LOOK){LOOK[0]=d;LOOK[1]=e;LOOK[2]=f;}brainDecide(g,i,P->b[g->np==2],a);const float v[3]={d,e,f};const int h=a->t==A_DRAW?0:a->t==A_STOP?1:2;int b=h;for(int q=0;q<3;q++)if(v[q]>v[b])b=q;if(b!=h&&v[b]>v[h]+P->md)a->t=b==0?A_DRAW:b==1?A_STOP:A_FLASK;}
static void netPeek(const Game*g,int i,const Pol*P,Act*a){const int sm=SMAX,D=P->pd;SMAX=P->ps;useLeaf(g,i,P);St s;const Player*p=&g->p[i];stFrom(p,&s);const Ask*q=&p->ask[0];St z=s;z.fresh=0;int b;brainDecide(g,i,P->b[g->np==2],a);const int h=a->v;for(;;){float w[27];w[0]=dpVal(&z,D+1);for(int j=0;j<q->n;j++)w[j+1]=dpPlace(&s,q->opt[j],D);b=h;for(int j=-1;j<q->n;j++)if(w[j+1]>w[b+1])b=j;if(b!=h&&!(w[b+1]>w[h+1]+P->md))b=h;if(STEPS<=CAP||!SMAX)break;SMAX=SMAX>1;STEPS=0;GEN++;}a->t=A_ANSWER;a->v=b;SMAX=sm;}
static void polDecide(const Game*g,int i,const Pol*P,Act*a){const Player*p=&g->p[i];const bool dr=P->draw&&(P->rmask>>g->round&1)&&g->phase==PH_DRAW&&!has(g,E_fog);
  if(dr&&p->nask&&p->ask[0].k==Q_PEEK){netPeek(g,i,P,a);return;}
  if(dr&&!p->nask&&p->nbag&&p->pos<52&&!p->shield&&riskyChips(g,p)){netDraw(g,i,P,a);return;}
  if(!p->nask&&g->phase==PH_SHOP&&P->shop&&(P->rmask>>(g->round+16)&1)){netShop(g,i,P,a);return;}
  brainDecide(g,i,P->b[g->np==2],a);}
static void brainAct(const Game*g,int i,const void*b,Act*a){polDecide(g,i,(const Pol*)b,a);}
static void playOn(Game*g,const Ctl*c){while(g->phase!=PH_OVER)for(int i=0;i<g->np;i++)while(waiting(g,i)){const bool d=g->phase==PH_DRAW&&!g->p[i].nask;step(g,i,&c[i]);if(d)break;}}
static void setCfg(Cfg*o,int np,const char*set,uint32_t r,int ev){memset(o,0,sizeof*o);o->np=np;o->rounds=9;o->events=ev;for(int k=0;k<NCOL;k++)o->books[k]=1;for(int k=0;k<5;k++)o->books[VC[k]]=*set=='m'?1+(r>>(2*k)&3):*set-'0';}
