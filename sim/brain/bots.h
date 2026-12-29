// The four computer players, ported line for line from src/bots.js, plus a random player that verify uses to reach
// choices the bots never make. Sums are done in the same order as the app, so even the last binary digit agrees.
#pragma once
#include "engine.h"
enum{LV_CAREFUL,LV_TYPICAL,LV_BOLD,LV_EXPERT,LV_RANDOM,NLV};
static const char*const LV_NAME[NLV]={"careful","typical","bold","expert","random"};
static const double LV_RISK[NLV]={.12,.24,.40,0,0};
#define MAXL 25
static double wCoin[MAXL],wGem[MAXL],wStart[MAXL]; // by rounds left
static double WORTH[MAXL][2][MAX_POS+1];           // worth(): rounds left, fizzled, position
static double CHIPV[5][MAXL][NCHIP];               // chipV(): rule version, rounds left, chip
static int left(const Game*g){return g->rounds-g->round;}
static double chipB(int b,int c){const double v=VAL[c];
  switch(COL[c]){
    case K_o:return .75;case K_k:return b==1?1.9:2.1;
    case K_g:return b==1?.9+.62*v:b==2?1+.8*v:b==3?.6+.85*v:.8+.68*v;
    case K_b:return b==1?.5+1.15*v:b==2?.7+.95*v:b==3?1+.72*v:.6+.95*v;
    case K_r:return b==1?.4+1.0*v:b==2?.9+.8*v:b==3?.7+.95*v:1.1+.85*v;
    case K_y:return b==1?1.7+.8*v:b==2?1.6+.75*v:b==3?1.7+.75*v:1.6+.8*v;
    case K_p:return b==1?1.9:b==2?2.6:b==3?1.8:2;}
  return 0;}
static void botsInit(void){
  for(int L=0;L<MAXL;L++){double a=.22+.05*L;wCoin[L]=L==0?.2:(a<.62?a:.62);wGem[L]=L==0?.5:.55+.07*L;wStart[L]=L==0?0:.3*L+.1;
    for(int pos=0;pos<=MAX_POS;pos++){int t=imin(LAST,pos+1);double gem=T_RUBY[t]?wGem[L]:0,c=L==0?(double)(T_COINS[t]/5):T_COINS[t]*wCoin[L],P=T_PTS[t];WORTH[L][0][pos]=gem+(P+c+.9);WORTH[L][1][pos]=gem+(P>c?P:c);}
    for(int b=1;b<=4;b++)for(int c=0;c<NCHIP;c++)CHIPV[b][L][c]=(chipB(b,c)+.25)*(.35+.11*L);}
}
IN double chipV(const Game*g,int c){return CHIPV[g->bk[COL[c]]][left(g)][c];}
// ---- shared seeded random source, the twin of seededRand() in src/bots.js
IN uint32_t fm(uint32_t h){h^=h>>16;h*=0x85ebca6bu;h^=h>>13;h*=0xc2b2ae35u;h^=h>>16;return h;}
IN uint32_t randKey(const Game*g,int i){return fm(fm(fm(g->seed^0x51ed270bu)+(i+1)*0x9e3779b9u)+(CRN?(uint32_t)g->round:g->n));}
IN double randAt(uint32_t key,uint32_t k){return fm(key+k*0x9e3779b9u)/4294967296.0;}
// ---- what one more draw is worth (expert)
typedef struct{const Game*g;const Player*p;int L,bg,wsum,gsum,l2g,lastG;bool dare;}EB;
IN double endBonus(const EB*e,int extra){ // extra = a chip imagined on top, or -1
  double v=0;const Player*p=e->p;int w=e->wsum;
  if(e->bg==3||e->dare){if(extra>=0&&COL[extra]==K_w)w+=VAL[extra];}
  if(e->bg<=2){int n=0,s=0;const int np=p->npot;
    if(extra>=0){if(COL[extra]==K_g){n++;s+=VAL[extra];}if(np&&COL[p->pot[np-1].c]==K_g){n++;s+=VAL[p->pot[np-1].c];}}
    else for(int i=imax(0,np-2);i<np;i++)if(COL[p->pot[i].c]==K_g){n++;s+=VAL[p->pot[i].c];}
    if(e->bg==1)v+=n*wGem[e->L];else v+=s*.18*e->L;
  }else if(e->bg==3&&w==7)v+=(e->gsum+(extra>=0&&COL[extra]==K_g?VAL[extra]:0))*.55;
  if(e->dare&&(w==6||w==7))v+=2;
  return v;}
typedef struct{double safe[MAX_POS+1],boom[MAX_POS+1];}Extra; // what else a space is worth right now, because of the other players
IN double drawGainX(const Game*g,const Player*p,const Extra*x){
  const int n=p->nbag;if(!n)return -1;
  EB e={g,p,left(g),g->bk[K_g],p->wsum,0,0,0,has(g,E_daredevil)};
  if(e.bg==3)for(int i=0;i<p->npot;i++)if(COL[p->pot[i].c]==K_g)e.gsum+=VAL[p->pot[i].c];
  const double(*W)[MAX_POS+1]=WORTH[e.L];const double now=W[0][p->pos]+endBonus(&e,-1)+(x?x->safe[p->pos]:0);double s=0;
  const int room=p->shield>0?99:whiteRoom(g,p),bb=g->bk[K_b],br=g->bk[K_r];
  for(int c=0;c<NCHIP;c++){if(!p->cnt[c])continue; // kinds in chip order, as in the app
    const int k=COL[c],val=VAL[c];const bool b=k==K_w&&val>room;const int pos=imin(52,p->pos+moveOf(g,p,c));
    double v=W[b][pos]+endBonus(&e,c)+(x?(b?x->boom:x->safe)[pos]:0);
    if(!b)switch(k){
      case K_k:v+=.8;break;case K_p:v+=.7;break;case K_y:v+=.8;break;
      case K_b:if(bb==1)v+=.5*val;if(bb==3&&T_RUBY[pos])v+=wGem[e.L];if(bb==4&&T_RUBY[pos])v+=val;break;
      case K_r:if(br==2)v+=val*.6;break;}
    s+=v*p->cnt[c];}
  return s/n-now;}
static double drawGain(const Game*g,const Player*p){return drawGainX(g,p,NULL);}
// ---- shopping: every basket in the app's order, each with its own shopping noise.
// Written without branches where it can be: which chips are affordable is close to a coin toss for the processor.
typedef struct{int n;uint8_t c[NSHOP+1],k[NSHOP+1];int pr[NSHOP+1];double w[NSHOP+1];}Shop;
IN void shopFor(const Game*g,const Player*p,Shop*s){
  int n=0;const int sale=has(g,E_sale),L=left(g);
  for(int j=0;j<NSHOP;j++){const int c=SHOP_ORDER[j],k=COL[c],b=g->bk[k],pr=imax(0,PRICE[b][c]-sale);
    s->c[n]=c;s->k[n]=k;s->pr[n]=pr;s->w[n]=CHIPV[b][L][c];n+=(pr<=p->coins)&(g->supply[c]>0)&(g->round>=UNLOCK[k]);}
  s->n=n;}
static void buyBest(const Game*g,int i,double noise,Act*a){
  const Player*p=&g->p[i];Shop s;shopFor(g,p,&s);const int most=maxBuy(g);
  a->t=A_BUY;a->n=0;if(!s.n)return;const uint32_t key=randKey(g,i);double bv=0; // the empty basket is worth 0; every real one is worth more
  if(lk(most==2)){ // List the pairs, then work out all their noise at once. Each basket keeps the noise numbers it has in the app.
    enum{MP=NSHOP*NSHOP/2+8};double W1[MP],W2[MP],V[MP];uint32_t at[MP];uint8_t X1[MP],X2[MP];int m=0;uint32_t r=0,bat=0;
    s.k[s.n]=NONE;
    for(int x=0;x<s.n;x++){const double w=s.w[x],v=noise?w*(1+noise*(randAt(key,r)-.5)):w;if(v>bv){bv=v;bat=r;a->it[0]=s.c[x];a->n=1;}r++;
      const int room=p->coins-s.pr[x];int y=x+1;while(s.k[y]==s.k[x])y++; // colours stand together in the shop's order
      for(;y<s.n;y++){W1[m]=w;W2[m]=s.w[y];at[m]=r;X1[m]=x;X2[m]=y;const int ok=s.pr[y]<=room;m+=ok;r+=2*ok;}}
    if(noise)for(int q=0;q<m;q++)V[q]=W1[q]*(1+noise*(randAt(key,at[q])-.5))+W2[q]*(1+noise*(randAt(key,at[q]+1)-.5));
    else for(int q=0;q<m;q++)V[q]=W1[q]+W2[q];
    int best=-1;for(int q=0;q<m;q++)if(un(V[q]>=bv)&&(V[q]>bv||at[q]<bat)){bv=V[q];bat=at[q];best=q;} // on a tie the earlier basket stays
    if(best>=0){a->it[0]=s.c[X1[best]];a->it[1]=s.c[X2[best]];a->n=2;}
    return;}
  uint32_t r=0;
  #define NZ(w) (noise?(w)*(1+noise*(randAt(key,r++)-.5)):(w))
  for(int x=0;x<s.n;x++){double v=NZ(s.w[x]);if(v>bv){bv=v;a->n=1;a->it[0]=s.c[x];}
    for(int y=x+1;y<s.n;y++){if(s.pr[x]+s.pr[y]>p->coins||s.k[x]==s.k[y])continue;double v2=NZ(s.w[x]);v2+=NZ(s.w[y]);if(v2>bv){bv=v2;a->n=2;a->it[0]=s.c[x];a->it[1]=s.c[y];}
      for(int z=y+1;z<s.n;z++){if(s.pr[x]+s.pr[y]+s.pr[z]>p->coins||s.k[x]==s.k[z]||s.k[y]==s.k[z])continue;double v3=NZ(s.w[x]);v3+=NZ(s.w[y]);v3+=NZ(s.w[z]);if(v3>bv){bv=v3;a->n=3;a->it[0]=s.c[x];a->it[1]=s.c[y];a->it[2]=s.c[z];}}}}
}
static void gemPlan(const Game*g,const Player*p,bool ex,Act*a){
  int r=p->rubies,flask=p->flask,tube=p->tube,start=p->start;const int L=left(g);a->t=A_GEMS;a->n=0;
  for(int k=0;k<20;k++){const int m=gemMoves(g,r,flask,tube,start);if(!m)break;int x=-1;
    if(isFinal(g))x=(m>>G_TUBE&1)&&TB_PTS[tube+1]>1?G_TUBE:-1;
    else if((m>>G_FLASK&1)&&(L<3||r>=4||(ex&&L<6)))x=G_FLASK;
    else if(L==1&&!(m>>G_TUBE&1))x=-1;
    else{x=G_POT;if(m>>G_TUBE&1){const int t=tube+1;double tv=TB_PTS[t]?TB_PTS[t]:TB_CHIP[t]>=0?chipV(g,TB_CHIP[t]):1;if(tv+(tube>5?.25*L:0)>wStart[L])x=G_TUBE;}if(!(m>>x&1))x=-1;}
    if(x<0)break;a->it[a->n++]=x;r-=2;if(x==G_FLASK)flask=1;if(x==G_POT)start++;if(x==G_TUBE){tube++;if(TB_RUBY[tube])r++;}}
}
IN int optAt(const Ask*q,int o){for(int j=0;j<q->n;j++)if(q->opt[j]==o)return j;return -1;}
static void botAnswer(const Game*g,int i,Act*a){
  const Player*p=&g->p[i];const Ask*q=&p->ask[0];const int L=left(g);a->t=A_ANSWER;a->v=0;
  switch(q->k){
    case Q_EVENT:{int o;if(optAt(q,O_spaces)>=0)o=L>0&&p->rubies%2?O_ruby:O_spaces;else if(optAt(q,O_oranges)>=0)o=L==0||p->rubies%2?O_ruby:O_oranges;else if(optAt(q,O_clean)>=0)o=L>=3?O_clean:O_no;
      else o=optAt(q,O_b1)>=0&&g->supply[C_b1]>0?O_b1:optAt(q,O_r1)>=0&&g->supply[C_r1]>0?O_r1:O_no;a->v=optAt(q,o);return;}
    case Q_PEEK:{int best=-1;double bv=0;const int room=whiteRoom(g,p);for(int j=0;j<q->n;j++){const int c=q->opt[j];const bool w=COL[c]==K_w;if(w&&VAL[c]>room)continue;double v=moveOf(g,p,c)-(w?VAL[c]*1.6:0)+(w?0:1);if(v>bv){bv=v;best=j;}}a->v=best;return;}
    case Q_PUTBACK:a->v=1;return;
    case Q_ASIDE:memset(a->it,0,q->n);return;
    case Q_START:{const int t=p->tube+1;const double tv=t>NTUBE?-1:TB_PTS[t]?TB_PTS[t]:TB_RUBY[t]?wGem[L]:TB_CHIP[t]>=0?chipV(g,TB_CHIP[t]):0;a->v=tv+.25*L*(p->tube>5?1:.3)>wStart[L];return;}
    case Q_PICK:{int b=0;for(int j=1;j<q->n;j++)if(chipV(g,q->opt[j])>chipV(g,q->opt[b]))b=j;a->v=b;return;}
    case Q_BOOST:a->v=g->tubes||L>=2?q->max:0;return;
    case Q_TRADE:a->v=L==0?q->max:q->max>=2||L<=2?q->max:0;return;
    case Q_UPGRADE:{int b=-1;double bv=0;for(int j=0;j<q->n;j++){if(!g->supply[q->opt[2*j+1]])continue;double v=chipV(g,q->opt[2*j+1])-chipV(g,q->opt[2*j]);if(b<0||v>bv){bv=v;b=j;}}a->v=b;return;}
    case Q_FIZZLE:a->v=!(q->pts>=q->coins*wCoin[L]);return;
  }}
static void botDecide(const Game*g,int i,int lv,Act*a){
  const Player*p=&g->p[i];const bool ex=lv==LV_EXPERT;
  if(p->nask){botAnswer(g,i,a);return;}
  if(g->phase==PH_DRAW){
    if(!p->nbag||p->pos>=52){a->t=A_STOP;return;}
    const int bad=p->shield>0?0:riskyChips(g,p);
    if(!bad){a->t=A_DRAW;return;} // no danger: every bot draws, and none uses the flask
    const double r=(double)bad/p->nbag;
    if(r>.18&&canFlask(g,p)){const int w=VAL[p->pot[p->npot-1].c];if((w>=2||heatOf(g,p)>=limitOf(g,p))&&(w>=2||r>.3)){a->t=A_FLASK;return;}}
    a->t=(ex?drawGain(g,p)>0:r<=LV_RISK[lv])?A_DRAW:A_STOP;return;}
  if(g->phase==PH_SHOP){buyBest(g,i,ex?0:lv==LV_TYPICAL?.5:.8,a);return;}
  gemPlan(g,p,ex,a);
}
// Any legal move at random. The twin of randomMove() in verify.mjs.
static void randomDecide(const Game*g,int i,Act*a){
  const Player*p=&g->p[i];const uint32_t key=randKey(g,i);uint32_t r=0;
  #define RN(n) ((int)(randAt(key,r++)*(n)))
  if(p->nask){const Ask*q=&p->ask[0];a->t=A_ANSWER;a->v=0;
    switch(q->k){
      case Q_EVENT:{int o[4],n=0;for(int j=0;j<q->n;j++)if(!(q->opt[j]==O_b1&&!g->supply[C_b1])&&!(q->opt[j]==O_r1&&!g->supply[C_r1]))o[n++]=j;a->v=o[RN(n)];return;}
      case Q_PEEK:{int v=RN(q->n+1);a->v=v==q->n?-1:v;return;}
      case Q_ASIDE:for(int j=0;j<q->n;j++)a->it[j]=RN(3);return;
      case Q_PICK:a->v=RN(q->n);return;
      case Q_BOOST:case Q_TRADE:a->v=RN(q->max+1);return;
      case Q_UPGRADE:{int v=RN(q->n+1);a->v=v==q->n?-1:v;return;}
      default:a->v=RN(2);return;}}
  if(g->phase==PH_DRAW){
    if(!p->nbag){a->t=A_STOP;return;}
    if(canFlask(g,p)&&RN(4)==0){a->t=A_FLASK;return;}
    if(p->nbag>=2&&RN(20)==0){a->t=A_SHAKE;return;}
    a->t=RN(8)==0?A_STOP:A_DRAW;return;}
  if(g->phase==PH_SHOP){Shop s;shopFor(g,p,&s);a->t=A_BUY;a->n=0;int coins=p->coins,used=0;for(int k=0;k<maxBuy(g);k++){int j=RN(s.n+1);if(j==s.n)break;if(used>>s.k[j]&1||s.pr[j]>coins)continue;coins-=s.pr[j];used|=1<<s.k[j];a->it[a->n++]=s.c[j];}return;}
  int R=p->rubies,flask=p->flask,tube=p->tube,start=p->start;a->t=A_GEMS;a->n=0;
  for(int k=0;k<20;k++){int m=gemMoves(g,R,flask,tube,start),o[3],n=0;for(int x=0;x<3;x++)if(m>>x&1)o[n++]=x;int j=RN(n+1);if(j==n)break;int x=o[j];a->it[a->n++]=x;R-=2;if(x==G_FLASK)flask=1;if(x==G_POT)start++;if(x==G_TUBE){tube++;if(TB_RUBY[tube])R++;}}
}
