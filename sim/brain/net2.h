// One small value net for every chip set: chance to win from a public position. A shared first layer, then a small head for each
// round and kind (0: my drawing just ended, 1: my basket is chosen).
#pragma once
#include "brain.h"
#define PB 47
#define VX 72
#define NI (4*PB+2*VX+24)
#define H1 64
#define H2 16
#define NH 18
IN int headOf(int kind,int r){return kind*9+r-1;}
typedef struct{float b[H1][H2],bb[H2],c[H2],c2[H1],cb;}Head;
typedef struct{float a[NI][H1],ab[H1];Head h[NH];}Net;
#define NWT (sizeof(Net)/sizeof(float))
static uint64_t XS=88172645463325252ull;
IN uint64_t xr(void){XS^=XS<<13;XS^=XS>>7;XS^=XS<<17;return XS;}
IN double xu(void){return(xr()>>11)*(1.0/9007199254740992.0);}
static double gauss(void){return sqrt(-2*log(xu()+1e-300))*cos(6.283185307179586*xu());}
static void netInit(Net*n){memset(n,0,sizeof*n);for(int i=0;i<NI;i++)for(int h=0;h<H1;h++)n->a[i][h]=gauss()*(i<4*PB?.1:.03);for(int q=0;q<NH;q++){Head*d=&n->h[q];for(int h=0;h<H1;h++)for(int k=0;k<H2;k++)d->b[h][k]=gauss()*.15;for(int k=0;k<H2;k++)d->c[k]=gauss()*.1;d->cb=-1.1;}}
static void netL1(const Net*restrict n,const float*restrict x,float*restrict s){memcpy(s,n->ab,sizeof n->ab);for(int i=0;i<NI;i++){const float v=x[i];if(v==0)continue;const float*w=n->a[i];for(int h=0;h<H1;h++)s[h]+=v*w[h];}}
static float netTop(const Head*restrict n,const float*restrict s){float t[H2],z=n->cb;memcpy(t,n->bb,sizeof t);for(int h=0;h<H1;h++){const float v=s[h];if(v<=0)continue;z+=v*n->c2[h];const float*w=n->b[h];for(int k=0;k<H2;k++)t[k]+=v*w[k];}for(int k=0;k<H2;k++)if(t[k]>0)z+=t[k]*n->c[k];return z;}
IN float sigm(float z){return 1/(1+expf(-z));}
static float netV(const Net*n,int hd,const float*x){float s[H1];netL1(n,x,s);return sigm(netTop(&n->h[hd],s));}
// ---- what anyone at the table can see
IN int fullCnt(const Player*p,int*cn){int n=0;memcpy(cn,p->cnt,sizeof(int)*NCHIP);for(int q=0;q<p->npot;q++)cn[p->pot[q].c]++;for(int q=0;q<p->naside;q++)cn[p->aside[q]]++;if(p->nask&&p->ask[0].k==Q_PEEK)for(int q=0;q<p->ask[0].n;q++)cn[p->ask[0].opt[q]]++;for(int c=0;c<NCHIP;c++)n+=cn[c];return n;}
// How a pot would count if its drawing ended here. xp, xr: points and rubies it earns beyond what is already on the score
typedef struct{int pos,dpos,boom,saved,out,ws,kk,gl,gv,pm,xp,xr,up;}View; // up: how much the best purple 4 upgrade in the pot adds
IN int upOf(int m,bool one,bool two){return m>2&&one?3:m>1&&two?2:m>0&&one?1:0;}
static const int8_t STEP1[NCHIP]={1,2,0,1,2,0,0,0,0,1,2,0,0,0,0,1,2,0}; // chips purple 4 can upgrade, by size
static void viewOf(const Game*g,const Player*p,View*v){const int*bk=g->bk;int pos=p->pos,np=p->npot,l1=np?p->pot[np-1].c:NONE,l2=np>1?p->pot[np-2].c:NONE;
  for(int i=0;i<p->naside;i++){pos=imin(MAX_POS,pos+(VAL[p->aside[i]]==4&&has(g,E_sugar)?5:VAL[p->aside[i]])*(!i&&p->dbl?2:1));l2=l1;l1=p->aside[i];}
  v->boom=p->boom;v->saved=p->saved;v->out=p->st==ST_OUT;v->ws=p->wsum;v->kk=p->pc[K_k];v->pm=imin(3,p->pc[K_p]);v->gl=v->gv=v->xp=v->xr=v->up=0;if(bk[K_p]==4&&!isFinal(g)&&v->pm){bool o=false,w=false;for(int i=0;i<np;i++){o|=STEP1[p->pot[i].c]==1;w|=STEP1[p->pot[i].c]==2;}v->up=upOf(v->pm,o,w);}
  const int g1=l1!=NONE&&COL[l1]==K_g,g2=l2!=NONE&&COL[l2]==K_g;if(bk[K_g]!=3)v->gl=g1+g2;if(bk[K_g]==2)v->gv=(g1?VAL[l1]:0)+(g2?VAL[l2]:0);
  v->dpos=pos;if(bk[K_g]==3&&p->wsum==7){int m=0;for(int i=0;i<np;i++)if(COL[p->pot[i].c]==K_g)m+=VAL[p->pot[i].c];pos=imin(MAX_POS,pos+m);}v->pos=pos;
  if(bk[K_p]==3)for(int i=0;i<np;i++)if(COL[p->pot[i].c]==K_p)v->xp+=imin(3,T_COINS[p->pot[i].at]/10);
  if(g->event>=0){const int chips=np+p->naside,cols=__builtin_popcount(p->mask|(p->naside?1<<K_r:0));if(has(g,E_tidy)&&!p->boom&&p->wsum<=4)v->xr++;if(has(g,E_rainbow)&&cols>=4)v->xp+=3;if(has(g,E_longpour)&&chips>=8)v->xp++,v->xr++;if(has(g,E_daredevil)&&!p->boom&&(p->wsum==6||p->wsum==7))v->xp+=2;}}
static int endTotal2(const int*bk,int pts,int rub,const View*v){const int t=imin(LAST,v->pos+1),pm=v->pm,b=bk[K_p];int r=rub+v->xr+T_RUBY[t]+(bk[K_g]==1?v->gl:0),s=pts+v->xp+(v->boom&&!v->saved?imax(T_PTS[t],T_COINS[t]/5):T_PTS[t]+T_COINS[t]/5);
  if(b==1){s+=pm>=3?2:pm>0;r+=pm==2;}if(b==2){s+=pm==3?6:pm==2?3:pm;r+=pm&1;}return 2*(s+r/2);}
IN void bagFacts(float*x,const int*cn,int n,int start){float v=0,w=0;for(int c=0;c<NCHIP;c++){x[c]=cn[c]*(c==C_w1?.25f:.5f);v+=cn[c]*VAL[c];if(COL[c]==K_w)w+=cn[c]*VAL[c];}
  x[18]=(n-14)*.12f;x[19]=(v/n-1.5f)*2;x[20]=(w/n-.8f)*2;x[21]=(start+6*v/(w+1)-14)*.1f;x[26]=start*.12f;}
static const int8_t VK[NCHIP]={0,1,2,3,4,5,-1,-1,6,7,8,9,-1,-1,-1,10,11,12}; // chips whose worth depends on the version: 13 kinds
IN void bagVers(float*y,const int*bk,const int*cn){for(int c=0;c<NCHIP;c++)if(VK[c]>=0)y[VK[c]*4+bk[COL[c]]-1]+=cn[c]*.5f;}
IN void moneyFacts(float*q,int d,int gap,int rub,int flask,int pts,int top){q[22]=gap*.1f;q[23]=tanhf(gap/3.f);q[24]=rub*.25f;q[25]=flask;q[27]=rub&1;q[28]=tailsBetween(pts,top)*.2f;}
IN void viewFacts(float*x,const View*v,int fin){const int t=imin(LAST,v->pos+1);
  x[30]=v->out;x[31]=v->boom;x[32]=(v->pos-15)*.08f;x[33]=T_PTS[t]*.2f;x[34]=(fin?T_COINS[t]/5:T_COINS[t])*(fin?.2f:.08f);x[35]=T_RUBY[t];x[36]=v->out?0:v->ws*.15f;x[37]=v->kk*.5f;x[38]=v->gl*.5f;x[39]=v->pm==1;x[40]=v->pm==2;x[41]=v->pm>=3;x[29]=v->up*.4f;x[44]=v->saved;x[45]=v->gv*.2f;x[46]=(v->pos-v->dpos)*.2f;}
IN void viewVers(float*y,const int*bk,const View*v){y[52+bk[K_g]-1]+=v->gl*.5f;y[56+bk[K_g]-1]+=v->gv*.2f;if(v->pm)y[60+(bk[K_p]-1)*3+v->pm-1]+=1;}
typedef struct{int T,fin,kind,pts[4],rub[4],top,best;View v[4];int slot[4];}Tab; // pts = with xp
// me's extra points e change every gap. Fills the parts of x that depend on points, rubies, flask
static void money(const Tab*t,int me,int pts,int rub,int flask,const Game*g,float*x){int top=pts;for(int j=0;j<t->T;j++)if(j!=me)top=imax(top,t->pts[j]);int best=-99;for(int j=0;j<t->T;j++)if(j!=me)best=imax(best,t->pts[j]);
  for(int d=0;d<t->T;d++){const int j=(me+d)%t->T;float*q=x+t->slot[d]*PB;if(!d)moneyFacts(q,0,pts-best,rub,flask,pts,top);else moneyFacts(q,d,t->pts[j]-pts,t->rub[j],g->p[j].flask,t->pts[j],top);}
  float*z=x+4*PB+2*VX;z[0]=pts*.03f-.5f;z[1]=(top-pts)*.1f;}
static void finals(const Tab*t,int me,const int*bk,int pts,int rub,const View*v,float*x){const int a=endTotal2(bk,pts,rub,v);for(int d=1;d<t->T;d++){const int j=(me+d)%t->T;View w=t->v[j];const float df=(endTotal2(bk,t->pts[j],t->rub[j],&w)-a)*.5f;x[t->slot[d]*PB+42]=df*.15f;x[t->slot[d]*PB+43]=tanhf(df*.7f);}}
static void facts(const Game*g,int me,int kind,const uint8_t*it,int nit,float*x,Tab*tb){
  memset(x,0,NI*sizeof(float));const int T=g->np;Tab t0;Tab*t=tb?tb:&t0;t->T=T;t->fin=isFinal(g);t->kind=kind;
  for(int j=0;j<T;j++){const Player*p=&g->p[j];View*v=&t->v[j];if(!kind){viewOf(g,p,v);if(j==me)v->out=1;}else memset(v,0,sizeof*v);t->pts[j]=p->pts+v->xp;t->rub[j]=p->rubies+v->xr;v->xp=v->xr=0;} // from here on extra points are in pts
  float*me2=x+4*PB,*rv=me2+VX;
  for(int d=0;d<T;d++){const int j=(me+d)%T,s=d==0?0:d==1?1:d==T-1?2:3;t->slot[d]=s;const Player*p=&g->p[j];float*q=x+s*PB,*y=d?rv:me2;int cn[NCHIP],n=fullCnt(p,cn);if(!d)for(int k=0;k<nit;k++)cn[it[k]]++,n++;
    bagFacts(q,cn,n,p->start);bagVers(y,g->bk,cn);if(kind)q[29]=d?p->coins*.08f-1:0;else{viewFacts(q,&t->v[j],t->fin);viewVers(y,g->bk,&t->v[j]);}}
  money(t,me,t->pts[me],t->rub[me],g->p[me].flask,g,x);if(t->fin&&!kind)finals(t,me,g->bk,t->pts[me],t->rub[me],&t->v[me],x);
  float*z=x+4*PB+2*VX;z[2]=T==2;z[3]=T==3;for(int k=0;k<5;k++)z[4+k*4+g->bk[VC[k]]-1]=1;}
static void mirror(float*x){float t[PB];memcpy(t,x+PB,sizeof t);memcpy(x+PB,x+2*PB,sizeof t);memcpy(x+2*PB,t,sizeof t);}
