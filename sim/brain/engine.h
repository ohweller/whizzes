// The rules, ported line for line from src/engine.js. Numbers come from build/tables.h (made from src/data.js).
// FULL=1 also keeps what only the app's screens show (reports, last pot...), so verify can compare the whole state.
#pragma once
#include <stdint.h>
#include <stdlib.h>
#include <stdio.h>
#include <string.h>
#include <stdbool.h>
#include <stddef.h>
#include "build/tables.h"
// CRN=1 (matched luck, lab.c): every player's counter restarts at a place fixed by the round, so draw number n of a round uses the
// same random number whatever happened before. Same shuffle, same odds; only which numbers are read differs from the app.
#ifndef CRN
#define CRN 0
#endif
#ifndef FULL
#define FULL 0
#endif
#define IN static inline __attribute__((always_inline))
#define NO static __attribute__((noinline))
#define lk(x) __builtin_expect(!!(x),1)
#define un(x) __builtin_expect(!!(x),0)
#define MAXP 4
#define MAXBAG 256
#define NONE 255
IN int imin(int a,int b){return a<b?a:b;} IN int imax(int a,int b){return a>b?a:b;}

enum{PH_EVENT,PH_DRAW,PH_SCORE,PH_SHOP,PH_GEMS,PH_OVER};
enum{ST_DRAW=1,ST_OUT};
enum{Q_EVENT,Q_PEEK,Q_PUTBACK,Q_ASIDE,Q_START,Q_PICK,Q_BOOST,Q_TRADE,Q_UPGRADE,Q_FIZZLE};
enum{M_NONE,M_POINTS,M_SHOP,M_BOTH};
enum{G_POT,G_FLASK,G_TUBE};
enum{A_NONE,A_DRAW,A_STOP,A_FLASK,A_SHAKE,A_ANSWER,A_BUY,A_GEMS};
enum{RD_DRAW=1,RD_STOP};
enum{R_NONE,R_GAIN,R_DIE,R_BLACK,R_GREEN,R_LEAP,R_PURPLE,R_SPACE,R_EVENT,R_SCORE,R_COINS,R_TUBE,R_BOOST};

typedef struct{int id;uint8_t k,ev,n,max;int16_t pts,coins;uint8_t opt[26];}Ask; // n = options, chips or 0
typedef struct{uint8_t c,at,from,d;}Pot;
typedef struct{uint8_t k,chip,f,n,m,start,ruby,pts;}Rep;
typedef struct{
  int nbag,npot,naside,nask,pos,shield,dbl,fresh,st,ready,placed; // hot
  int boom,saved,pts,rubies,flask,start,tube,head,rats,coins,mode,ncart,rdone,cartDone; // ncart -1 = not chosen yet
  int wsum,firstw,mask;            // running facts about the pot: white total, first white, colours
  int pc[NCOL];                    // chips of each colour in the pot
  int cnt[NCHIP];                  // chips of each kind in the bag
  int sorted;                      // bag[0..sorted) is known to be in order
  uint8_t cart[4];
  Ask ask[8];
  uint8_t bag[MAXBAG];Pot pot[MAXBAG];uint8_t aside[MAXBAG];
#if FULL
  Rep rep[64],lastRep[64];int nrep,nlastRep;Pot lastPot[MAXBAG];int nlastPot,lastBoom,lastScore,gotPts,gemPts,got,shrt,lastDrawn,drawN,n;uint8_t bought[4];int nbought;
#endif
}Player;
typedef struct{
  uint32_t seed,h1[MAXP+1],rc[MAXP+1];
  int np,rounds,round,phase,step,event,first,n,askN,nasks,ndraw,lock;
  int tubes,events,rich,finale,together,bk[NCOL];
  int supply[NCHIP];
  uint8_t deck[NEV];int ndeck;
  uint32_t winners;
  Player p[MAXP];
#if FULL
  int16_t hist[24][MAXP];int nhist;int beat;
#endif
}Game;
typedef struct{int np,rounds,books[NCOL],tubes,events,rich,finale,together;}Cfg;
typedef struct{int t,v,n;uint8_t it[MAXBAG];}Act; // it: basket, ruby plan, or where each saved red goes (0 pot,1 keep,2 bag)
#if FULL
#define REP(p,...) do{if((p)->nrep<64)(p)->rep[(p)->nrep++]=(Rep){__VA_ARGS__};}while(0)
#define F(...) __VA_ARGS__
#else
#define REP(p,...) do{}while(0)
#define F(...)
#endif
#define X NONE

// ---- random numbers: same mix() as engine.js. The first of its three rounds only depends on the stream, so it is kept in h1.
IN uint32_t mixRound(uint32_t h,uint32_t x){h=(h^x)*0x85ebca6bu;h^=h>>13;h*=0xc2b2ae35u;h^=h>>16;return h;}
IN uint32_t mixC(uint32_t h1,uint32_t seed,uint32_t c){return mixRound(mixRound(h1,c),seed);}
static uint64_t FM[MAXBAG+1];static uint64_t LIM[MAXBAG+1];
static int TAILSUM[2048];
static void engineInit(void){for(int n=1;n<=MAXBAG;n++){FM[n]=UINT64_MAX/n+1;LIM[n]=4294967296ull-4294967296ull%n;}
  for(int t=0;t<2047;t++)TAILSUM[t+1]=TAILSUM[t]+TAIL50[t%50];}
IN uint32_t modn(uint32_t x,int n){return n==1?0:(uint32_t)(((__uint128_t)(FM[n]*x)*(unsigned)n)>>64);}
IN uint32_t rnd(Game*g,int s,int n){uint32_t x;do x=mixC(g->h1[s],g->seed,g->rc[s]++);while(un(x>=LIM[n]));return modn(x,n);}
// Fisher-Yates from the top, the same numbers as calling rnd(g,s,i+1) for i=n-1..1, but worked out in one batch.
IN void shuffle(Game*g,int s,uint8_t*restrict a,int n){
  if(n<2)return;
  uint32_t r[MAXBAG+8]__attribute__((aligned(32)));const uint32_t h=g->h1[s],sd=g->seed,c0=g->rc[s];const int m=(n-1+7)&~7;
  for(int i=0;i<m;i++)r[i]=mixC(h,sd,c0+i);
  // every limit is above 2^32-MAXBAG, so anything below that needs no redraw
  uint32_t hi=0;for(int i=0;i<m;i++)hi|=(r[i]>=0xffffff00u);
  if(un(hi)){for(int i=n-1;i>0;i--){int j=rnd(g,s,i+1);uint8_t t=a[i];a[i]=a[j];a[j]=t;}return;}
  g->rc[s]=c0+n-1;
  for(int i=n-1,k=0;i>0;i--,k++){int j=modn(r[k],i+1);uint8_t t=a[i];a[i]=a[j];a[j]=t;}
}
// ---- small helpers
#define has(g,e) ((g)->event==(e))
IN bool isFinal(const Game*g){return g->round==g->rounds;}
IN int score(const Player*p){return imin(LAST,p->pos+1);}
IN bool unlocked(const Game*g,int c){return g->round>=UNLOCK[COL[c]];}
IN int priceOf(const Game*g,int c){int v=PRICE[g->bk[COL[c]]][c];return v<0?-1:imax(0,v-has(g,E_sale));}
IN int maxBuy(const Game*g){return has(g,E_queue)?3:2;}
IN void bagPush(Player*p,int c){p->bag[p->nbag++]=c;p->cnt[c]++;}
IN int bagPop(Player*p){int c=p->bag[--p->nbag];p->cnt[c]--;return c;}
static void bagRemove(Player*p,int c){int i=0;while(p->bag[i]!=c)i++;memmove(p->bag+i,p->bag+i+1,p->nbag-i-1);p->nbag--;p->cnt[c]--;if(p->sorted>i)p->sorted--;}
IN void putBack(Game*g,Player*p,int id,int c){int i=rnd(g,id,p->nbag+1);memmove(p->bag+i+1,p->bag+i,p->nbag-i);p->bag[i]=c;p->nbag++;p->cnt[c]++;p->sorted=0;}
IN void sortBag(Player*p){if(p->sorted==p->nbag)return;int k=0;for(int c=0;c<NCHIP;c++){int m=p->cnt[c];
    if(lk(m<=8)){uint64_t v=0x0101010101010101ull*c;memcpy(p->bag+k,&v,8);}else memset(p->bag+k,c,m);k+=m;}p->sorted=k;}
IN bool give(Game*g,Player*p,int c){if(!g->supply[c])return false;g->supply[c]--;bagPush(p,c);return true;}
IN bool gain(Game*g,Player*p,int c){if(give(g,p,c))return true;REP(p,R_NONE,c,X,X,X,X,X,X);return false;}
IN Ask*addAsk(Game*g,Player*p,int k){if(un(p->nask>=8)){fprintf(stderr,"too many questions\n");abort();}
  Ask*a=&p->ask[p->nask++];a->id=++g->askN;a->k=k;a->n=a->max=a->ev=0;a->pts=a->coins=0;g->nasks++;return a;}
IN void shiftAsk(Game*g,Player*p){p->nask--;g->nasks--;if(un(p->nask))memmove(p->ask,p->ask+1,p->nask*sizeof(Ask));}
IN int tailsBetween(int a,int b){return a<b?TAILSUM[b]-TAILSUM[a]:0;}
static void potFacts(Player*p){memset(p->pc,0,sizeof p->pc);p->wsum=p->firstw=p->mask=0;for(int i=0;i<p->npot;i++){int c=p->pot[i].c,k=COL[c];p->pc[k]++;p->mask|=1<<k;if(k==K_w){if(!p->firstw)p->firstw=VAL[c];p->wsum+=VAL[c];}}}
IN void potPush(Player*p,int c,int from,int d){int k=COL[c];p->pot[p->npot++]=(Pot){c,p->pos,from,d};p->pc[k]++;p->mask|=1<<k;if(k==K_w){if(!p->firstw)p->firstw=VAL[c];p->wsum+=VAL[c];}}
IN int limitOf(const Game*g,const Player*p){int n=p->pc[K_y];return 7+has(g,E_calm)+(g->bk[K_y]==3?(n>=3?2:n>=1):0);}
IN int heatOf(const Game*g,const Player*p){return p->wsum-(has(g,E_cushion)?p->firstw:0);}
IN int whiteRoom(const Game*g,const Player*p){return has(g,E_cushion)&&!p->pc[K_w]?99:limitOf(g,p)-heatOf(g,p);}
IN bool lastIs(const Player*p,int k){return p->npot&&COL[p->pot[p->npot-1].c]==k;}
IN int moveOf(const Game*g,const Player*p,int c){
  int m=VAL[c],k=COL[c];
  if(m==4&&has(g,E_sugar))m=5;
  if(p->dbl)m*=2;
  if(k==K_r){int b=g->bk[K_r];if(b==1){int o=p->pc[K_o];m+=o>=3?2:o>=1;}if(b==3&&lastIs(p,K_w))m+=VAL[p->pot[p->npot-1].c];}
  if(c==C_w1&&g->bk[K_r]==4&&p->pc[K_r])m+=1;
  if(k==K_y&&g->bk[K_y]==4){int n=p->pc[K_y]+1;if(n<=3)m+=n;}
  if(!p->placed&&has(g,E_tailwind))m+=2;
  return m;
}
IN int riskyChips(const Game*g,const Player*p){int r=whiteRoom(g,p);return (r<1?p->cnt[C_w1]:0)+(r<2?p->cnt[C_w2]:0)+(r<3?p->cnt[C_w3]:0);}
_Static_assert(sizeof(VAL)==18,"new chip kinds: check riskyChips, upgrades and the bots");
IN bool canFlask(const Game*g,const Player*p){return g->phase==PH_DRAW&&p->st==ST_DRAW&&p->flask&&p->fresh&&!p->ready&&!p->nask&&lastIs(p,K_w);}
// ---- setup and rounds
#define GONE (1u<<E_crowd|1u<<E_cushion|1u<<E_dip|1u<<E_goggles|1u<<E_judges|1u<<E_pocket|1u<<E_refill|1u<<E_toast)
static void flow(Game*g);static void startRound(Game*g);
static void newGame(Game*g,uint32_t seed,const Cfg*o){
  const int T=o->np;
  F(memset(g,0,sizeof *g);)
  g->seed=seed;for(int s=0;s<=T;s++){g->h1[s]=mixRound(seed^0x9e3779b9u,s+101);g->rc[s]=0;}
  g->np=T;g->rounds=o->rounds;g->round=0;g->step=0;g->event=-1;g->first=g->n=g->askN=g->nasks=0;g->winners=0;
  g->tubes=o->tubes;g->events=o->events;g->rich=o->rich;g->finale=o->finale;g->together=o->together;
  for(int k=0;k<NCOL;k++)g->bk[k]=o->books[k];g->bk[K_o]=g->bk[K_w]=1;g->bk[K_k]=T==2?2:1;
  for(int c=0;c<NCHIP;c++)g->supply[c]=SUPPLY0[c];
  for(int i=0;i<T;i++){Player*p=&g->p[i];memset(p,0,offsetof(Player,ask));for(int j=0;j<NSTART;j++){bagPush(p,START_BAG[j]);g->supply[START_BAG[j]]--;}
    p->rubies=o->rich?3:1;p->flask=1;F(p->shrt=p->lastDrawn=X;)}
  for(int i=0;i<NEV;i++)g->deck[i]=i;g->ndeck=NEV;shuffle(g,T,g->deck,NEV);
  startRound(g);
}
NO void eventNow(Game*g){
  const int e=g->event,T=g->np;int mn=1<<30,mx=-1;for(int i=0;i<T;i++){mn=imin(mn,g->p[i].pts);mx=imax(mx,g->p[i].pts);}
  for(int i=0;i<T;i++){Player*p=&g->p[i];
    if(e==E_dip){int o[3],n=0;if(g->supply[C_g1])o[n++]=C_g1;if(g->supply[C_b1])o[n++]=C_b1;if(g->supply[C_r1])o[n++]=C_r1;if(n){if(CRN)g->rc[T]=g->round<<16|0x8000|i<<8;int c=o[rnd(g,T,n)];give(g,p,c);REP(p,R_GAIN,c,X,X,X,X,X,X);}}
    if(e==E_underdog&&p->pts==mn){p->rubies++;gain(g,p,C_o1);}
    if(e==E_refill){if(p->flask)p->pts++;else p->flask=1;}
    if(e==E_toast){if(p->pts==mx)p->pts++;else p->rubies++;}
    if(EV_NASK[e]){
      if(e==E_clean&&(p->rubies<2||!p->cnt[C_w1]))continue;
      if(e==E_swap&&!p->cnt[C_o1])continue;
      Ask*a=addAsk(g,p,Q_EVENT);a->ev=e;for(int j=0;j<EV_NASK[e];j++){int o=EV_ASK[e][j];if((o==O_b1&&!g->supply[C_b1])||(o==O_r1&&!g->supply[C_r1]))continue;a->opt[a->n++]=o;}
    }
  }
}
static void startRound(Game*g){
  g->round++;g->phase=PH_EVENT;g->step=0;g->event=-1;
  if(g->round>1&&++g->first==g->np)g->first=0;
  g->lock=isFinal(g)||g->together;
  for(int i=0;i<g->np;i++){Player*p=&g->p[i];p->npot=0;p->st=ST_DRAW;p->boom=p->saved=p->shield=p->dbl=p->fresh=p->ready=p->head=p->rats=p->coins=p->mode=p->rdone=p->placed=0;p->ncart=-1;
    p->wsum=p->firstw=p->mask=0;memset(p->pc,0,sizeof p->pc);F(p->nrep=0;p->got=0;p->shrt=X;)}
  if(g->round==6)for(int i=0;i<g->np;i++)give(g,&g->p[i],C_w1);
  if(g->events){do{g->event=g->deck[--g->ndeck];if(!g->ndeck){for(int i=0;i<NEV;i++)g->deck[i]=i;g->ndeck=NEV;}}while(GONE>>g->event&1);eventNow(g);}
  flow(g);
}
// ---- drawing
IN void finishDraw(Game*g,Player*p){if(un(p->naside)){Ask*a=addAsk(g,p,Q_ASIDE);a->n=p->naside;}}
static void(*HOOK)(Game*,Player*)=NULL; // called when a seat's drawing ends, before scoring
IN void goOut(Game*g,Player*p){p->st=ST_OUT;g->ndraw--;if(HOOK)HOOK(g,p);finishDraw(g,p);}
static void place(Game*g,Player*p,int c,int sh){
  const int prevWhite=p->fresh&&lastIs(p,K_w),k=COL[c],v=VAL[c],from=p->pos,m=moveOf(g,p,c),d=p->dbl;const bool boom=k==K_w&&v>whiteRoom(g,p);
  p->dbl=0;p->placed++;p->pos=imin(MAX_POS,p->pos+m);potPush(p,c,from,d);p->fresh=1;
  if(boom){p->boom=1;if(sh>0)p->saved=1;goOut(g,p);return;}
  if(k==K_b){int b=g->bk[K_b];
    if(b==1&&p->nbag){int n=imin(v,p->nbag);Ask*a=addAsk(g,p,Q_PEEK);a->n=n;for(int i=0;i<n;i++)a->opt[i]=bagPop(p);}
    if(b==2)p->shield=imax(p->shield,v);
    if(b==3&&T_RUBY[p->pos]){p->rubies++;F(p->got++;)}
    if(b==4&&T_RUBY[p->pos]){p->pts+=v;F(p->got+=v;)}
  }else if(k==K_y){int b=g->bk[K_y];if(b==1&&prevWhite){Ask*a=addAsk(g,p,Q_PUTBACK);a->opt[0]=p->pot[p->npot-2].c;a->n=1;}if(b==2)p->dbl=1;}
}
IN void putAside(Player*p,int c){p->aside[p->naside++]=c;p->fresh=0;}
IN void drawOne(Game*g,Player*p){
  if(!p->nbag){goOut(g,p);return;}
  int sh=p->shield;if(sh)p->shield--;
  int c=bagPop(p);F(p->lastDrawn=c;p->drawN++;)
  if(COL[c]==K_r&&g->bk[K_r]==2){putAside(p,c);return;}
  place(g,p,c,sh);
}
// ---- start moves and tubes
static void bump(Game*g,Player*p,bool pot){
  if(pot||p->tube>=NTUBE){p->start=imin(MAX_POS,p->start+1);return;}
  int t=++p->tube;p->rubies+=TB_RUBY[t];p->pts+=TB_PTS[t];if(TB_CHIP[t]>=0)gain(g,p,TB_CHIP[t]);REP(p,R_TUBE,X,X,t,X,X,X,X);
}
static void moveStart(Game*g,Player*p,int n){for(int i=0;i<n;i++){if(g->tubes&&p->tube<NTUBE)addAsk(g,p,Q_START);else bump(g,p,true);}}
static void tubesFull(Game*g,Player*p){if(p->tube<NTUBE)return;int k=0;for(int i=0;i<p->nask;i++){if(p->ask[i].k==Q_START){bump(g,p,true);g->nasks--;}else p->ask[k++]=p->ask[i];}p->nask=k;}
IN bool potHas(const Player*p,int c){for(int i=0;i<p->npot;i++)if(p->pot[i].c==c)return true;return false;}
static int upgrades(const Game*g,const Player*p,int m,uint8_t*o){
  static const uint8_t U[4][3]={{C_g1,C_g2,C_g4},{C_b1,C_b2,C_b4},{C_r1,C_r2,C_r4},{C_y1,C_y2,C_y4}};static const uint8_t FT[3][2]={{0,1},{1,2},{0,2}};
  int n=0;for(int s=0;s<3&&s<m;s++)for(int k=0;k<4;k++){int f=U[k][FT[s][0]],t=U[k][FT[s][1]];if(potHas(p,f)&&g->supply[t]>0){o[2*n]=f;o[2*n+1]=t;n++;}}return n;}
// ---- end of round
static bool gemAny(const Game*g,const Player*p){const bool f=isFinal(g);return p->rubies>=2&&((!f&&p->start<MAX_POS)||(!f&&!p->flask)||(g->tubes&&p->tube<NTUBE));}
IN int gemMoves(const Game*g,int r,int flask,int tube,int start){if(r<2)return 0;const bool f=isFinal(g);return ((!f&&start<MAX_POS)<<G_POT)|((!f&&!flask)<<G_FLASK)|((g->tubes&&tube<NTUBE)<<G_TUBE);}
#define ORDER(q) for(int _i=0,_j=g->first;_i<n;_i++,_j=_j+1==n?0:_j+1)for(Player*q=&g->p[_j];q;q=NULL)
static void scoreStep(Game*g){
  const int n=g->np,s=g->step++;Player*P=g->p;
  if(s==0){
    int top=-1,second=-1;for(int i=0;i<n;i++)if(!P[i].boom){int v=score(&P[i]);if(v>top){second=top;top=v;}else if(v>second)second=v;}
    const int cut=has(g,E_dazzle)&&second>=0?second:top; // top two pots, counting equal pots separately
    ORDER(p)if(!p->boom&&score(p)>=cut){if(CRN)g->rc[n]=g->round<<16|_j<<8;int f=DIE[rnd(g,n,NDIE)];REP(p,R_DIE,X,f,X,X,X,X,X);
      if(f==D_pt1)p->pts++;else if(f==D_pt2)p->pts+=2;else if(f==D_ruby)p->rubies++;else if(f==D_orange)gain(g,p,C_o1);else if(f==D_start)moveStart(g,p,1);}
    if(has(g,E_crowd))ORDER(p)if(p->boom||score(p)<top){if(gain(g,p,C_o1))REP(p,R_GAIN,C_o1,X,X,X,X,X,X);}
  }else if(s==1){
    ORDER(p){const int m=p->pc[K_k];if(!m)continue;
      if(n==2){int o=P[1-_j].pc[K_k];if(m>=o){REP(p,R_BLACK,X,X,X,X,1,m>o,X);if(m>o)p->rubies++;moveStart(g,p,1);}}
      else{int w=(m>P[(_j+1)%n].pc[K_k])+(m>P[(_j+n-1)%n].pc[K_k]);if(w){REP(p,R_BLACK,X,X,X,X,1,w>1,X);if(w>1)p->rubies++;moveStart(g,p,1);}}}
  }else if(s==2){const int b=g->bk[K_g];
    ORDER(p){if(!p->pc[K_g])continue;uint8_t l2[2];int l=0;for(int i=imax(0,p->npot-2);i<p->npot;i++)if(COL[p->pot[i].c]==K_g)l2[l++]=p->pot[i].c;
      if(b==1&&l){p->rubies+=l;REP(p,R_GREEN,X,X,X,X,X,l,X);}
      if(b==2)for(int i=0;i<l;i++){static const uint8_t O2[3][2]={{C_o1,NONE},{C_b1,C_r1},{C_y1,C_p1}};const uint8_t*q=O2[VAL[l2[i]]==1?0:VAL[l2[i]]==2?1:2];uint8_t o[2];int k=0;
        for(int j=0;j<2;j++)if(q[j]!=NONE&&g->supply[q[j]]>0&&unlocked(g,q[j]))o[k++]=q[j];
        if(k==1){give(g,p,o[0]);REP(p,R_GAIN,o[0],X,X,X,X,X,X);}else if(k){Ask*a=addAsk(g,p,Q_PICK);a->n=2;a->opt[0]=o[0];a->opt[1]=o[1];}}
      if(b==3&&p->wsum==7){int m=0;for(int i=0;i<p->npot;i++)if(COL[p->pot[i].c]==K_g)m+=VAL[p->pot[i].c];if(m){p->pos=imin(MAX_POS,p->pos+m);p->pot[p->npot-1].at=p->pos;REP(p,R_LEAP,X,X,X,m,X,X,X);}}
      if(b==4&&l&&p->rubies&&(!isFinal(g)||g->tubes)){Ask*a=addAsk(g,p,Q_BOOST);a->max=imin(l,p->rubies);}}
  }else if(s==3){const int b=g->bk[K_p];
    ORDER(p){const int m=p->pc[K_p];if(!m)continue;
      if(b==1){p->pts+=m>=3?2:1;if(m==2)p->rubies++;REP(p,R_PURPLE,X,X,X,X,m>=3?1:X,m==2?1:X,m>=3?2:1);if(m>=3)moveStart(g,p,1);}
      if(b==2){Ask*a=addAsk(g,p,Q_TRADE);a->max=imin(3,m);}
      if(b==3){int v=0;for(int i=0;i<p->npot;i++)if(COL[p->pot[i].c]==K_p)v+=imin(3,T_COINS[p->pot[i].at]/10);if(v){p->pts+=v;REP(p,R_PURPLE,X,X,X,X,X,X,v);}}
      if(b==4&&!isFinal(g)){uint8_t o[24];int k=upgrades(g,p,m,o);if(k){Ask*a=addAsk(g,p,Q_UPGRADE);a->n=k;memcpy(a->opt,o,2*k);}}}
  }else if(s==4){
    ORDER(p){const int sc=score(p);if(T_RUBY[sc]){p->rubies++;REP(p,R_SPACE,X,X,X,X,X,1,X);}
      #define EVT(a,b) do{p->pts+=(a)==X?0:(a);p->rubies+=(b)==X?0:(b);REP(p,R_EVENT,X,X,X,X,X,b,a);}while(0)
      switch(g->event){
        case E_judges:if(!p->boom)EVT(2,X);break;
        case E_tidy:if(!p->boom&&p->wsum<=4)EVT(X,1);break;
        case E_rainbow:if(__builtin_popcount(p->mask)>=4)EVT(3,X);break;
        case E_longpour:if(p->npot>=8)EVT(1,1);break;
        case E_daredevil:if(!p->boom&&(p->wsum==6||p->wsum==7))EVT(2,X);break;}
      const int coins=T_COINS[sc]+(has(g,E_pocket)?3:0);
      if(!p->boom||p->saved)p->mode=M_BOTH;
      else if(isFinal(g)){int w=T_PTS[sc]*(g->finale?2:1);p->mode=w>=coins/5+(has(g,E_goggles)?w/2:0)?M_POINTS:M_SHOP;}
      else{Ask*a=addAsk(g,p,Q_FIZZLE);a->pts=T_PTS[sc];a->coins=coins;}}
  }else if(s==5){const bool f=isFinal(g);
    ORDER(p){const int sc=score(p);int v=T_PTS[sc]*(f&&g->finale?2:1);if(p->mode==M_SHOP)v=has(g,E_goggles)?v/2:0;
      p->pts+=v;F(p->gotPts=v;)REP(p,R_SCORE,X,X,X,X,X,X,v);p->coins=p->mode==M_POINTS?0:T_COINS[sc]+(has(g,E_pocket)?3:0);
      if(f){int w=p->coins/5;if(w){p->pts+=w;REP(p,R_COINS,X,X,X,X,X,X,w);}p->ncart=0;p->rdone=!(g->tubes&&gemAny(g,p));}
      else p->ncart=p->mode==M_POINTS?0:-1;}
    g->phase=f?PH_GEMS:PH_SHOP;
  }
}
static bool resolveShop(Game*g){
  const int n=g->np;bool ok=true;
  ORDER(p){if(p->cartDone)continue;int miss=NONE;for(int i=0;i<p->ncart;i++)if(!g->supply[p->cart[i]]){miss=p->cart[i];break;}
    if(miss!=NONE){p->ncart=-1;F(p->shrt=miss;)ok=false;continue;}
    for(int i=0;i<p->ncart;i++)give(g,p,p->cart[i]);F(memcpy(p->bought,p->cart,4);p->nbought=p->ncart;)p->cartDone=1;}
  if(ok)for(int i=0;i<n;i++)g->p[i].cartDone=0;
  return ok;
}
static void endRound(Game*g){
  F(for(int i=0;i<g->np;i++)g->hist[g->nhist][i]=g->p[i].pts;g->nhist++;)
  for(int i=0;i<g->np;i++){Player*p=&g->p[i];
    F(memcpy(p->lastPot,p->pot,sizeof p->pot);p->nlastPot=p->npot;memcpy(p->lastRep,p->rep,sizeof p->rep);p->nlastRep=p->nrep;p->lastBoom=p->boom;p->lastScore=score(p);)
    for(int j=0;j<p->npot;j++)p->cnt[p->pot[j].c]++;p->nbag+=p->npot;p->npot=0;p->sorted=-1;sortBag(p);}
  if(isFinal(g)){int best=-1;
    for(int i=0;i<g->np;i++){Player*p=&g->p[i];int v=p->rubies/2;p->pts+=v;p->rubies-=2*v;F(p->gemPts=v;g->hist[g->nhist-1][i]=p->pts;)best=imax(best,p->pts*100+score(p));}
    g->phase=PH_OVER;for(int i=0;i<g->np;i++)if(g->p[i].pts*100+score(&g->p[i])==best)g->winners|=1u<<i;return;}
  startRound(g);
}
// Drives everything that needs no more input.
static void flow(Game*g){
  const int T=g->np;
  for(;;){
    if(g->nasks)return;
    switch(g->phase){
      case PH_EVENT:{int top=0;for(int i=0;i<T;i++)top=imax(top,g->p[i].pts);
        for(int i=0;i<T;i++){Player*p=&g->p[i];p->rats=g->round>1?tailsBetween(p->pts,top):0;p->pos=imin(MAX_POS,p->start+p->rats+p->head);sortBag(p);if(CRN)g->rc[i]=g->round<<16;shuffle(g,i,p->bag,p->nbag);if(CRN)g->rc[i]=g->round<<16|0x8000;p->sorted=0;}
        g->ndraw=T;g->phase=PH_DRAW;return;}
      case PH_DRAW:{
        if(g->ndraw){if(!g->lock)return;uint32_t act=0;for(int i=0;i<T;i++)if(g->p[i].st==ST_DRAW){if(!g->p[i].ready)return;act|=1u<<i;}
          F(g->beat++;)for(int i=0;i<T;i++)if(act>>i&1){Player*p=&g->p[i];int r=p->ready;p->ready=0;if(r==RD_STOP)goOut(g,p);else drawOne(g,p);}
          continue;}
        g->phase=PH_SCORE;g->step=0;continue;}
      case PH_SCORE:scoreStep(g);continue;
      case PH_SHOP:for(int i=0;i<T;i++)if(g->p[i].ncart<0)return;if(!resolveShop(g))return;g->phase=PH_GEMS;for(int i=0;i<T;i++)g->p[i].rdone=!gemAny(g,&g->p[i]);continue;
      case PH_GEMS:for(int i=0;i<T;i++)if(!g->p[i].rdone)return;endRound(g);return;
      default:return;
    }
  }
}
// ---- moves. Returns false, changing nothing that matters, when the app would refuse the move.
static bool answer(Game*g,int id,const Act*a){
  Player*p=&g->p[id];Ask*q=&p->ask[0];const int v=a->v;
  switch(q->k){
    case Q_EVENT:{const int o=q->opt[v];
      if(o==O_oranges){gain(g,p,C_o1);gain(g,p,C_o1);}else if(o==O_ruby)p->rubies++;else if(o==O_spaces)p->head=3;
      else if(o==O_clean){p->rubies-=2;bagRemove(p,C_w1);g->supply[C_w1]++;}
      else if(o==O_b1||o==O_r1){if(!give(g,p,o==O_b1?C_b1:C_r1)){for(int i=v;i+1<q->n;i++)q->opt[i]=q->opt[i+1];q->n--;return false;}bagRemove(p,C_o1);g->supply[C_o1]++;}
      shiftAsk(g,p);return true;}
    case Q_PEEK:{uint8_t cs[26];const int n=q->n;memcpy(cs,q->opt,sizeof cs);shiftAsk(g,p);for(int i=0;i<n;i++)if(i!=v)putBack(g,p,id,cs[i]);
      if(v<0){p->fresh=0;return true;}
      const int c=cs[v],sh=p->shield;if(sh)p->shield--;
      if(COL[c]==K_r&&g->bk[K_r]==2)putAside(p,c);else place(g,p,c,sh);return true;}
    case Q_PUTBACK:if(v){const int i=p->npot-2,c=p->pot[i].c;p->pot[i]=p->pot[i+1];p->npot--;potFacts(p);putBack(g,p,id,c);}shiftAsk(g,p);return true;
    case Q_ASIDE:{const int n=q->n;int k=0;for(int i=0;i<n;i++){const int c=p->aside[i];
        if(a->it[i]==0){const int from=p->pos,m=moveOf(g,p,c);p->dbl=0;p->placed++;p->pos=imin(MAX_POS,p->pos+m);potPush(p,c,from,0);}
        else if(a->it[i]==2)bagPush(p,c);else p->aside[k++]=c;}
      p->naside=k;shiftAsk(g,p);return true;}
    case Q_START:shiftAsk(g,p);bump(g,p,v==0);tubesFull(g,p);return true;
    case Q_PICK:{const int c=q->opt[v];if(!give(g,p,c)){int o=NONE;for(int i=0;i<q->n;i++)if(g->supply[q->opt[i]]){o=q->opt[i];break;}
        if(gain(g,p,o==NONE?c:o))REP(p,R_GAIN,o,X,X,X,X,X,X);}else REP(p,R_GAIN,c,X,X,X,X,X,X);
      shiftAsk(g,p);return true;}
    case Q_BOOST:shiftAsk(g,p);p->rubies-=v;if(v)REP(p,R_BOOST,X,X,v,X,X,X,X);moveStart(g,p,v);return true;
    case Q_TRADE:{shiftAsk(g,p);if(!v)return true;
      for(int t=0;t<v;t++){int i=0;while(COL[p->pot[i].c]!=K_p)i++;memmove(p->pot+i,p->pot+i+1,(p->npot-i-1)*sizeof(Pot));p->npot--;g->supply[C_p1]++;}potFacts(p);
      if(v==1)gain(g,p,C_k1);if(v==2){gain(g,p,C_g1);gain(g,p,C_b2);}if(v==3)gain(g,p,C_y4);
      static const uint8_t PT[4]={0,1,3,6},RB[4]={0,1,0,1};p->pts+=PT[v];p->rubies+=RB[v];REP(p,R_PURPLE,X,X,X,X,v-1,RB[v],PT[v]);moveStart(g,p,v-1);return true;}
    case Q_UPGRADE:{if(v>=0){const int f=q->opt[2*v],t=q->opt[2*v+1];if(!g->supply[t])return false;int i=0;while(p->pot[i].c!=f)i++;p->pot[i].c=t;g->supply[f]++;g->supply[t]--;potFacts(p);REP(p,R_GAIN,t,X,X,X,X,X,X);}
      shiftAsk(g,p);return true;}
    case Q_FIZZLE:p->mode=v?M_SHOP:M_POINTS;shiftAsk(g,p);return true;
  }
  return false;
}
IN bool act(Game*g,int i,const Act*a){
  Player*p=&g->p[i];
  switch(a->t){
    case A_DRAW:g->n++;F(p->n++;)if(g->lock){p->ready=RD_DRAW;flow(g);}else{drawOne(g,p);if(!g->ndraw)flow(g);}return true;
    case A_STOP:g->n++;F(p->n++;)if(g->lock){p->ready=RD_STOP;flow(g);}else{goOut(g,p);if(!g->ndraw)flow(g);}return true;
    case A_FLASK:{F(if(!canFlask(g,p))return false;)Pot x=p->pot[--p->npot];potFacts(p);putBack(g,p,i,x.c);p->pos=x.from;p->flask=0;p->fresh=0;p->placed--;p->dbl=x.d;g->n++;F(p->n++;)return true;}
    case A_SHAKE:p->sorted=-1;sortBag(p);shuffle(g,i,p->bag,p->nbag);p->sorted=0;g->n++;F(p->n++;)return true;
    case A_ANSWER:if(!answer(g,i,a))return false;g->n++;F(p->n++;)flow(g);return true;
    case A_BUY:p->ncart=a->n;memcpy(p->cart,a->it,4);F(p->shrt=X;)g->n++;F(p->n++;)flow(g);return true;
    case A_GEMS:for(int k=0;k<a->n;k++){p->rubies-=2;if(a->it[k]==G_FLASK)p->flask=1;else bump(g,p,a->it[k]==G_POT);}p->rdone=1;g->n++;F(p->n++;)flow(g);return true;
  }
  return false;
}
// What a sensible player does when an upgrade has just sold out: skip it.
static void skipUpgrade(Game*g,int i){Player*p=&g->p[i];shiftAsk(g,p);g->n++;F(p->n++;)flow(g);}
IN bool waiting(const Game*g,int i){const Player*p=&g->p[i];return p->nask||(g->phase==PH_DRAW?p->st==ST_DRAW&&!p->ready:g->phase==PH_SHOP?p->ncart<0:g->phase==PH_GEMS?!p->rdone:false);}
