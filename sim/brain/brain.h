// The Hard player: Medium's way of thinking with every weight in one list, so that train.c can tune them all at once.
// Used by train.c only. The app's version is src/bots.js.
#pragma once
#include "play.h"
#include <math.h>
#define NP_ 9
enum{ // where each group of weights starts in the list
  T_V=0,                    // log worth of a chip in the shop: [version 0-3][round 0-7][shop chip]; pumpkins by red's version, black in version 0
  T_PW=T_V+4*8*NSHOP,       // what a chip's power is worth when drawn, in points: [version][colour]
  T_WC=T_PW+4*NCOL,T_WG=T_WC+NP_,T_SF=T_WG+NP_,T_BR=T_SF+NP_,T_FZ=T_BR+NP_, // by round: a coin, a ruby, not fizzling, bravery, a coin after a fizzle
  T_BK=T_FZ+NP_,            // log factor on black by standing [owned 0,1,2+][stand]
  T_FD=T_BK+18,             // worth lost per chip already owned, as a share: [version][colour]
  T_MX=T_FD+4*NCOL,         // bonus die, share while a rival still draws, last-round weight, its spread, peek: white penalty, colour bonus
  T_PR=T_MX+6,              // log factor on colour a at version x because colour b is at version y: [a][x][b][y]
  T_SY=T_PR+5*4*5*4,        // log factor on a chip per chip of another colour owned (up to 5): [version of a][a][colour b]
  T_FL=T_SY+4*NCOL*NCOL,    // flask by round: used when the white's size + FH*(white total-5) is above this
  T_FH=T_FL+NP_,T_GP=T_FH+1, // braver per 10 points behind the leader (rounds 1-5, 6-8, last), at most 10 points
  T_TW=T_GP+3,              // log factor on two-chip baskets, by round
  T_DP=T_TW+8,              // chips of look-ahead when stopping: 1 or 2. Not tuned
  T_B2=T_DP+1,              // black by standing with 2 players
  T_CV=T_B2+18,             // 1 = picks and upgrades chips by the app's old rule of thumb, as Medium does. Not tuned
  T_CT=T_CV+1,              // what staying in is worth after a safe chip, by how much white still fits (0-7), in points; not in the last round
  T_CL=T_CT+8,              // the same in the last round
  T_KF=T_CL+8,              // worth of drawing a white while the flask is full: by size
  T_LD=T_KF+3,              // bravery per 10 points behind, by round (on top of T_GP)
  T_LA=T_LD+NP_,            // bravery per 10 points ahead of the best rival, by round
  T_NB=T_LA+NP_,            // bravery per chip in the bag above 12
  T_ST=T_NB+1,              // shop: log factor on size 1, 2, 4 per 10 points behind (rounds 1-4, 5-8)
  T_BW=T_ST+6,              // shop: log factor on size 1, 2, 4 per chip owned above 15
  T_N=T_BW+3};
typedef struct{float t[T_N];}Brain;
static const int VC[5]={K_g,K_b,K_r,K_y,K_p};static int VI[NCOL];static int SHOPI[NCHIP];
static float PSG[MAX_POS+2],CSG[MAX_POS+2],C5G[MAX_POS+2];static bool RSG[MAX_POS+2];
static void brainInit(void){for(int k=0;k<NCOL;k++)VI[k]=-1;for(int i=0;i<5;i++)VI[VC[i]]=i;for(int j=0;j<NSHOP;j++)SHOPI[SHOP_ORDER[j]]=j;for(int q=0;q<=MAX_POS;q++){const int t=imin(LAST,q+1);PSG[q]=T_PTS[t];CSG[q]=T_COINS[t];C5G[q]=T_COINS[t]/5;RSG[q]=T_RUBY[t];}}
IN int verOf(const int*bk,int k){return k==K_k?0:k==K_o?bk[K_r]-1:bk[k]-1;}
static double pairSum(const Brain*b,const int*bk,int k){const int a=VI[k];if(a<0)return 0;double s=0;for(int j=0;j<5;j++)if(j!=a)s+=b->t[T_PR+((a*4+bk[k]-1)*5+j)*4+bk[VC[j]]-1];return s;}
IN int bpar(const Game*g){return imax(0,imin(8,g->round-1));}
static double brainWorthChip(const Game*g,const Brain*b,int c,int r){const int k=COL[c];return exp(b->t[T_V+(verOf(g->bk,k)*8+imin(r,7))*NSHOP+SHOPI[c]]+pairSum(b,g->bk,k));}
static double brainStay(const Game*g,int i,const Brain*b,Player*p,int depth,double*cont){
 const int n=p->nbag,r=bpar(g),L=g->rounds-g->round;const float*t=b->t,*pw=t+T_PW,*mx=t+T_MX;const bool f=L==0;
  const double wc=t[T_WC+r],wg=t[T_WG+r],sf=t[T_SF+r];
  int top=0;double open=1,best=-1e9;for(int j=0;j<g->np;j++)if(j!=i){const Player*q=&g->p[j];if(!q->boom){top=imax(top,q->pos);if(q->st==ST_DRAW)open*=mx[1];}
    if(f){const double v=q->pts+q->rubies*.5+(q->boom?fmax(PSG[q->pos],C5G[q->pos]):PSG[q->pos]+C5G[q->pos])+(q->st==ST_DRAW?1.5:0);best=fmax(best,v);}}
  const double die=mx[0]*open,me=p->pts+p->rubies*.5;const int gv=g->bk[K_g];int gsum=0;if(gv==3)for(int q=0;q<p->npot;q++)if(COL[p->pot[q].c]==K_g)gsum+=VAL[p->pot[q].c];
  if(!n){*cont=-1e9;return 0;}const int lastc=p->npot?p->pot[p->npot-1].c:-1,prev=p->npot>1?p->pot[p->npot-2].c:-1;const double gw=pw[(gv-1)*NCOL+K_g];
  #define GR(c) ((c)>=0&&COL[c]==K_g)
  // what the pot would pay at space q
  #define SPACE(q,boom) ({double v_=RSG[q]?wg:0;const double c_=f?C5G[q]:CSG[q]*wc;v_+=(boom)?fmax(PSG[q],c_):PSG[q]+c_+sf+((q)>=top?die:0);if(f)v_+=mx[2]/(1+exp(-(me+((boom)?fmax(PSG[q],C5G[q]):PSG[q]+C5G[q])-best)/fmax(.3,mx[3])));v_;})
  #define ENDS(x,y,w,gs) (gv==3?((w)==7?(gs)*gw:0):gv==1?(GR(x)+GR(y))*(wg+gw):gv==2?((GR(x)?VAL[x]:0)+(GR(y)?VAL[y]:0))*gw*L:(GR(x)+GR(y))*gw*(f?0:1))
  const double stay=SPACE(p->pos,false)+ENDS(lastc,prev,p->wsum,gsum);double s=0;const int room=p->shield>0?99:whiteRoom(g,p);
  for(int c=0;c<NCHIP;c++){if(!p->cnt[c])continue;const int k=COL[c],val=VAL[c];const bool bm=k==K_w&&val>room;const int q=imin(MAX_POS,p->pos+moveOf(g,p,c));
    double v=SPACE(q,bm)+ENDS(c,lastc,p->wsum+(k==K_w?val:0),gsum+(k==K_g?val:0));
    if(!bm&&room<90){const int rm=imax(0,imin(7,room-(k==K_w?val:0)));v+=t[(f?T_CL:T_CT)+rm];if(k==K_w&&p->flask)v+=t[T_KF+val-1];}
    if(!bm&&k!=K_w&&k!=K_g&&k!=K_o){const int bv=g->bk[k];const double w=pw[(k==K_k?0:bv-1)*NCOL+k];
      if(k==K_b)v+=bv<=2?w*val:w+(T_RUBY[q]?(bv==3?wg:val):0);else if(k==K_r)v+=bv==2?w*val:w;else if(k==K_p)v+=w+(bv==3?imin(3,T_COINS[q]/10):0);else v+=w;}
    if(depth>1&&!bm&&q<MAX_POS&&p->nbag>1){ // look one chip further: play on from there if that is worth more
      const int pos=p->pos,dbl=p->dbl,sh=p->shield,pl=p->placed,mask=p->mask,ws=p->wsum,fw=p->firstw,np=p->npot;
      p->pos=q;p->dbl=k==K_y&&g->bk[K_y]==2;if(sh)p->shield--;if(k==K_b&&g->bk[K_b]==2)p->shield=imax(p->shield,val);p->placed++;p->cnt[c]--;p->nbag--;potPush(p,c,pos,0);
      double ct;const double st=brainStay(g,i,b,p,depth-1,&ct);if(ct>st)v+=ct-st;
      p->pos=pos;p->dbl=dbl;p->shield=sh;p->placed=pl;p->mask=mask;p->wsum=ws;p->firstw=fw;p->npot=np;p->pc[k]--;p->cnt[c]++;p->nbag++;}
    s+=v*p->cnt[c];}
  *cont=s/n;return stay;}
static double brainGain(const Game*g,int i,const Brain*b){static Player q;const int DEPTH=b->t[T_DP];const Player*p=&g->p[i];if(DEPTH>1){memcpy(&q,p,offsetof(Player,ask));memcpy(q.pot,p->pot,p->npot*sizeof(Pot));p=&q;}double c;const double s=brainStay(g,i,b,(Player*)p,DEPTH,&c);return c-s;}
static void brainDecide(const Game*g,int i,const Brain*b,Act*a){
  const Player*p=&g->p[i];const int r=bpar(g);const float*t=b->t;
  if(p->nask){const Ask*q=&p->ask[0];
    if(q->k==Q_FIZZLE){a->t=A_ANSWER;a->v=q->pts<q->coins*t[T_FZ+r];return;}
    if(q->k==Q_PEEK){int best=-1;double bv=0;const int room=whiteRoom(g,p);for(int j=0;j<q->n;j++){const int c=q->opt[j];const bool w=COL[c]==K_w;if(w&&VAL[c]>room)continue;const double v=moveOf(g,p,c)-(w?VAL[c]*t[T_MX+4]:-t[T_MX+5]);if(v>bv){bv=v;best=j;}}a->t=A_ANSWER;a->v=best;return;}
    if(t[T_CV]>0&&(q->k==Q_PICK||q->k==Q_UPGRADE)){botAnswer(g,i,a);return;}
    if(q->k==Q_PICK){int x=0;for(int j=1;j<q->n;j++)if(brainWorthChip(g,b,q->opt[j],r)>brainWorthChip(g,b,q->opt[x],r))x=j;a->t=A_ANSWER;a->v=x;return;}
    if(q->k==Q_UPGRADE){int x=-1;double bv=0;for(int j=0;j<q->n;j++){if(!g->supply[q->opt[2*j+1]])continue;const double v=brainWorthChip(g,b,q->opt[2*j+1],r)-brainWorthChip(g,b,q->opt[2*j],r);if(x<0||v>bv){bv=v;x=j;}}a->t=A_ANSWER;a->v=x;return;}
    botAnswer(g,i,a);return;}
  if(g->phase==PH_DRAW){
    if(!p->nbag||p->pos>=52){a->t=A_STOP;return;}
    if((p->shield>0?0:riskyChips(g,p))==0){a->t=A_DRAW;return;}
    if(canFlask(g,p)&&VAL[p->pot[p->npot-1].c]+t[T_FH]*(p->wsum-5)>t[T_FL+r]){a->t=A_FLASK;return;}
    int top=0;for(int j=0;j<g->np;j++)if(j!=i)top=imax(top,g->p[j].pts);const double gp=t[T_GP+(r<5?0:r<8?1:2)]*fmax(-1,fmin(1,(top-p->pts)/10.));
    const double ld=(top-p->pts)/10.;a->t=brainGain(g,i,b)>-t[T_BR+r]-gp-(ld>0?t[T_LD+r]*fmin(2,ld):-t[T_LA+r]*fmin(2,-ld))-t[T_NB]*(p->nbag+p->npot-12)?A_DRAW:A_STOP;return;}
  if(g->phase==PH_SHOP){
    Shop h;shopFor(g,p,&h);const int most=maxBuy(g);a->t=A_BUY;a->n=0;double f[NCOL];int own[NCOL],all[NCOL]={0};for(int k=0;k<NCOL;k++)own[k]=-1;for(int c=0;c<NCHIP;c++)all[COL[c]]+=p->cnt[c];for(int k=0;k<NCOL;k++)all[k]=imin(5,all[k]+p->pc[k]);int lead=0,size=p->nbag+p->npot;for(int j=0;j<g->np;j++)if(j!=i)lead=imax(lead,g->p[j].pts);const double bh=fmax(-1.5,fmin(1.5,(lead-p->pts)/10.));double zf[5];for(int q=0;q<3;q++)zf[q==2?4:q+1]=bh*t[T_ST+(r<4?0:3)+q]+(size-15)*t[T_BW+q];const double tw=exp(t[T_TW+imin(r,7)]);
    for(int j=0;j<h.n;j++){const int k=h.k[j];if(own[k]<0){own[k]=owned(p,k);f[k]=pairSum(b,g->bk,k)+(k==K_k?t[(g->np==2?T_B2:T_BK)+imin(2,own[k])*6+blackStand(g,i)]:-t[T_FD+verOf(g->bk,k)*NCOL+k]*imin(own[k],5));const float*sy=t+T_SY+(verOf(g->bk,k)*NCOL+k)*NCOL;for(int z=0;z<NCOL;z++)f[k]+=sy[z]*all[z];}
      h.w[j]=exp(t[T_V+(verOf(g->bk,k)*8+imin(r,7))*NSHOP+SHOPI[h.c[j]]]+f[k]+zf[VAL[h.c[j]]]);}
    double bv=0;for(int x=0;x<h.n;x++){if(h.w[x]>bv){bv=h.w[x];a->n=1;a->it[0]=h.c[x];}
      for(int y=x+1;y<h.n;y++){if(h.pr[x]+h.pr[y]>p->coins||h.k[x]==h.k[y])continue;const double v=(h.w[x]+h.w[y])*tw;if(v>bv){bv=v;a->n=2;a->it[0]=h.c[x];a->it[1]=h.c[y];}
        if(most>2)for(int z=y+1;z<h.n;z++)if(h.pr[x]+h.pr[y]+h.pr[z]<=p->coins&&h.k[x]!=h.k[z]&&h.k[y]!=h.k[z]&&(h.w[x]+h.w[y]+h.w[z])*tw>bv){bv=(h.w[x]+h.w[y]+h.w[z])*tw;a->n=3;a->it[0]=h.c[x];a->it[1]=h.c[y];a->it[2]=h.c[z];}}}
    return;}
  // rubies: the start space until round 6, save in 7, refill the flask in 8, prize tubes when they beat the start space
  int R=p->rubies,flask=p->flask,tube=p->tube,start=p->start;a->t=A_GEMS;a->n=0;const int L=g->rounds-g->round;
  for(;;){const int m=gemMoves(g,R,flask,tube,start);int x=-1;if(!m)break;
    if(m>>G_TUBE&1){const int u=tube+1;const double tv=TB_PTS[u]?TB_PTS[u]:TB_CHIP[u]>=0?chipV(g,TB_CHIP[u]):1;if(isFinal(g)?TB_PTS[u]>1:tv+(tube>5?.25*L:0)>wStart[L])x=G_TUBE;}
    if(x<0&&!isFinal(g)){if(L==1&&(m>>G_FLASK&1))x=G_FLASK;else if(L>2&&(m>>G_POT&1))x=G_POT;}
    if(x<0)break;a->it[a->n++]=x;R-=2;if(x==G_FLASK)flask=1;if(x==G_POT)start++;if(x==G_TUBE){tube++;if(TB_RUBY[tube])R++;}}
}
// Medium, written as weights. tab = the learned values, [set 1-4][round 0-7][shop chip]
static void brainMedium(Brain*b,const double tab[5][8][NSHOP],bool two){
  memset(b,0,sizeof *b);float*t=b->t;
  static const double B34[18]={.72,.91,.95,1.03,.95,.95,.73,.72,.77,.82,.8,.77,.55,.55,.55,.6,.6,.62},B2[18]={.95,1.02,.95,1.02,.95,.95,.8,.87,.71,.87,.71,.71,.6,.62,.58,.62,.58,.58},BR[9]={1,1,1,.55,.55,.55,.55,.55,.2};
  for(int v=0;v<4;v++)for(int r=0;r<8;r++)for(int j=0;j<NSHOP;j++){double x=tab[v+1][r][j];const int k=COL[SHOP_ORDER[j]];if(k==K_k||k==K_o){x=0;for(int s=1;s<5;s++)x+=tab[s][r][j]/4;}t[T_V+(v*8+r)*NSHOP+j]=log(x);}
  for(int v=0;v<4;v++){t[T_PW+v*NCOL+K_k]=.8;t[T_PW+v*NCOL+K_p]=v==2?-.3:.7;t[T_PW+v*NCOL+K_y]=.8;}
  t[T_PW+0*NCOL+K_b]=.5;t[T_PW+1*NCOL+K_r]=.6;t[T_PW+1*NCOL+K_g]=.18;t[T_PW+2*NCOL+K_g]=.55;
  for(int r=0;r<9;r++){const int L=8-r;t[T_WC+r]=wCoin[L];t[T_WG+r]=wGem[L];t[T_SF+r]=.9;t[T_BR+r]=BR[r];t[T_DP]=1;t[T_CV]=1;t[T_FZ+r]=r<6?.9:.2;t[T_FL+r]=r>=5?1.5:4.5;}
  for(int q=0;q<18;q++){t[T_BK+q]=log(B34[q]);t[T_B2+q]=log(B2[q]);}
  const float m[6]={1,.4,8,1.5,1.6,1};memcpy(t+T_MX,m,sizeof m);
}
