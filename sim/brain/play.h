#pragma once
#include "strategy.h"
struct Brain_;typedef struct{int lv;const Strat*s;const void*b;}Ctl; // s set = a strategy, b set = a list of weights (brain.h), otherwise the bot lv
#ifdef BRAIN
static void brainAct(const Game*g,int i,const void*b,Act*a);
#endif
IN void decide(const Game*g,int i,const Ctl*c,Act*a){
#ifdef BRAIN
  if(c->b){brainAct(g,i,c->b,a);return;}
#endif
  if(c->s)stratDecide(g,i,c->s,a);else if(un(c->lv==LV_RANDOM))randomDecide(g,i,a);else botDecide(g,i,c->lv,a);}
static uint64_t REFUSED; // moves the app refuses (a computer player picking an upgrade that has just sold out)
IN void step(Game*g,int i,const Ctl*c){Act a;decide(g,i,c,&a);
  if(un(!act(g,i,&a))){REFUSED++;if(g->p[i].nask&&g->p[i].ask[0].k==Q_UPGRADE)skipUpgrade(g,i);else{fprintf(stderr,"refused move: seed %u round %d phase %d type %d\n",g->seed,g->round,g->phase,a.t);abort();}}}
// Draws for one seat until it stops or has a question. Same moves as step() in a loop: every bot and strategy
// stops at the end of the pot and draws when no chip in the bag can fizzle, so those need no decision.
static void drawTurn(Game*g,int i,const Ctl*c){Player*p=&g->p[i];
  do{if(p->nbag&&p->pos<52&&(p->shield>0||!riskyChips(g,p))){g->n++;F(p->n++;)drawOne(g,p);if(!g->ndraw){flow(g);return;}}else step(g,i,c);
  }while(g->phase==PH_DRAW&&p->st==ST_DRAW&&!p->nask&&!g->lock);}
// Fast order of play: the lowest waiting seat moves. verify also replays other orders.
static void playGame(Game*g,uint32_t seed,const Cfg*o,const Ctl*c){
  newGame(g,seed,o);
  while(g->phase!=PH_OVER)for(int i=0;i<g->np;i++)while(waiting(g,i)){
    if(g->phase==PH_DRAW&&!g->lock&&!g->p[i].nask&&(c[i].s||c[i].lv!=LV_RANDOM)){drawTurn(g,i,&c[i]);continue;}
    step(g,i,&c[i]);if(g->lock&&g->phase==PH_DRAW)break;}
}
// Plays n games over random settings and returns a fingerprint of every result. The fast and the full build must agree (make test).
static uint64_t fingerprint(uint32_t seed,int n,const Strat*S,int ns,int swap){
  static Game g;uint64_t h=1469598103934665603ull;
  for(int k=0;k<n;k++){uint32_t s=fm(seed+k),r=fm(s^0xabcdef01u);Cfg o={0};
    #define R_(m) (r=fm(r+0x6d2b79f5u),(int)(r%(m)))
    o.np=2+R_(3);o.rounds=9;for(int c=0;c<NCOL;c++)o.books[c]=1+R_(4);o.tubes=R_(2);o.events=R_(2);o.rich=!R_(4);o.finale=!R_(4);o.together=!R_(4);
    Ctl c[MAXP];for(int i=0;i<MAXP;i++){int x=R_(4+(swap?0:1+ns));c[i]=x>LV_RANDOM?(Ctl){0,&S[x-5]}:swap==2?(Ctl){0,&S[x]}:(Ctl){x,NULL};}
    playGame(&g,s,&o,c);for(int i=0;i<g.np;i++){h=(h^(uint64_t)(g.p[i].pts*4096+g.p[i].pos*8+g.p[i].tube))*1099511628211ull;}h=(h^g.winners^((uint64_t)g.rc[0]<<8)^((uint64_t)g.n<<32))*1099511628211ull;}
  return h;}
