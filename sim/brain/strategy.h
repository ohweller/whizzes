// Strategies described in a small text file (see strategies.txt). Anything a strategy leaves out is done by its base bot.
#pragma once
#include "bots.h"
#include <ctype.h>
#include <math.h>
#define MAXR 24
typedef struct{
  char name[64];int base;
  double risk[MAXR+1];bool hasRisk;         // by round
  int ngap;struct{int lo,hi;double add;}gap[12];   // added to the risk when my points minus the best rival's are in lo..hi
  double noise;                             // shopping noise, -1 = the base bot's
  int nbuy;struct{int r0,r1,c0,c1,n;uint8_t chip[NCHIP],most[NCHIP];}buy[64]; // most: only while owning fewer than this many of that colour
  // Shopping by value: each chip has a worth by round, the best-worth basket is bought. Worth drops by fade for each chip of that colour owned.
  bool hasVal;double val[MAXR+1][NCHIP],fade[NCOL];int want[NCOL],cap[NCOL];
  bool custom;int shape,shop;                           // shape: 0 any, 1 one chip, 2 two chips when possible. shop: 1 = a random affordable basket
  bool hasTab;float tab[MAXR+1][NCHIP][5];float syn[NCOL][NCOL]; // tab: worth by round and by how many of that colour are owned (0,1,2,3,4+). syn[a][b]: extra worth of colour a per chip of colour b owned (up to 5)
  bool react;double blk[18],die,dieWait,brave,braveR,last,lastS,scarce; // reactions to the other players: see reactGain and valueShop
  bool hasStop;int stopw[MAXR+1];           // draw while the white total is at most this
  bool hasGain;double gain[MAXR+1];         // expert stopping: draw while the average gain is above this
  bool hasFlask;int flaskWhite,flaskR0,flaskR1;double flaskRisk;
  int nrub;struct{int r0,r1,n;uint8_t it[3];}rub[24];
  int nfiz;struct{int r0,r1;int shop;}fiz[24];
}Strat;
static void stratInit(Strat*s,const char*name,int base){memset(s,0,sizeof *s);snprintf(s->name,sizeof s->name,"%s",name);s->base=base;s->noise=-1;s->flaskWhite=1;s->flaskR0=1;s->flaskR1=MAXR;s->flaskRisk=.18;for(int k=0;k<NCOL;k++)s->cap[k]=999;}
static int levelOf(const char*n){for(int i=0;i<NLV;i++)if(!strcmp(n,LV_NAME[i]))return i;return -1;}
static void bad(const char*where,const char*what){fprintf(stderr,"%s: cannot read '%s'\n",where,what);exit(2);}
static double num(const char*w,const char*t){char*e;double v=strtod(t,&e);if(e==t||*e)bad(w,t);return v;}
static void range(const char*w,const char*t,int*a,int*b,int top){ // "3", "3-6", "3-" or "-10..5" for gaps
  char*e;const char*dd=strstr(t,"..");
  if(dd){*a=dd==t?-9999:strtol(t,&e,10);if(dd!=t&&e!=dd)bad(w,t);if(!dd[2])*b=9999;else{*b=strtol(dd+2,&e,10);if(*e)bad(w,t);}return;}
  *a=strtol(t,&e,10);if(e==t)bad(w,t);if(!*e){*b=*a;return;}if(*e!='-')bad(w,t);if(!e[1]){*b=top;return;}const char*q=e+1;*b=strtol(q,&e,10);if(*e)bad(w,t);}
// One setting: "key words = values". Also used by --set on the command line.
static void stratSet(Strat*s,const char*line,const char*where){
  char buf[1024],*tok[64];int n=0;snprintf(buf,sizeof buf,"%s",line);char*eq=strchr(buf,'=');if(!eq)bad(where,line);*eq=0;char*val=eq+1;
  for(char*p=buf;*p;p++)if(*p==',')*p=' ';for(char*p=val;*p;p++)if(*p==',')*p=' ';
  char*key[4];int nk=0;for(char*t=strtok(buf," \t\r\n");t&&nk<4;t=strtok(NULL," \t\r\n"))key[nk++]=t;
  for(char*t=strtok(val," \t\r\n");t&&n<64;t=strtok(NULL," \t\r\n"))tok[n++]=t;
  if(!nk)bad(where,line);const char*k=key[0];int r0=1,r1=MAXR;
  #define NEED(c) do{if(!(c))bad(where,line);}while(0)
  #define ROUNDS(j) do{if(nk>(j)){NEED(key[j][0]=='r');range(where,key[j]+1,&r0,&r1,MAXR);}}while(0)
  if(!strcmp(k,"base")){NEED(nk==1&&n==1);int l=levelOf(tok[0]);NEED(l>=0&&l!=LV_RANDOM);s->base=l;}
  else if(!strcmp(k,"risk")){NEED(n>=1&&n<=MAXR);if(nk>1){NEED(n==1&&nk==2);ROUNDS(1);if(!s->hasRisk){NEED(s->base!=LV_EXPERT);for(int r=0;r<=MAXR;r++)s->risk[r]=LV_RISK[s->base];}for(int r=r0;r<=r1&&r<=MAXR;r++)s->risk[r]=num(where,tok[0]);}
    else for(int r=1;r<=MAXR;r++)s->risk[r]=num(where,tok[imin(r,n)-1]);s->hasRisk=true;}
  else if(!strcmp(k,"risk_gap")){NEED(nk==2&&n==1&&s->ngap<12);range(where,key[1],&s->gap[s->ngap].lo,&s->gap[s->ngap].hi,9999);s->gap[s->ngap++].add=num(where,tok[0]);}
  else if(!strcmp(k,"noise")){NEED(nk==1&&n==1);s->noise=num(where,tok[0]);}
  else if(!strcmp(k,"buy")){NEED(nk==3&&key[2][0]=='c'&&s->nbuy<64);ROUNDS(1);int j=s->nbuy++;s->buy[j].r0=r0;s->buy[j].r1=r1;range(where,key[2]+1,&s->buy[j].c0,&s->buy[j].c1,99);NEED(n<=NCHIP);
    for(int q=0;q<n;q++){int c=0;char*lt=strchr(tok[q],'<');s->buy[j].most[q]=lt?num(where,lt+1):255;if(lt)*lt=0;while(c<NCHIP&&strcmp(CHIP_NAME[c],tok[q]))c++;NEED(c<NCHIP&&PRICE[1][c]>=0);s->buy[j].chip[q]=c;}s->buy[j].n=n;}
  else if(!strcmp(k,"value")){NEED(n==1&&nk>=2&&nk<=3);if(nk==3)ROUNDS(1);const char*nm=key[nk-1];bool any=false;for(int c=0;c<NCHIP;c++)if(PRICE[1][c]>=0&&(!strcmp(nm,CHIP_NAME[c])||(!nm[1]&&nm[0]==CHIP_NAME[c][0]))){any=true;for(int r=r0;r<=r1&&r<=MAXR;r++)s->val[r][c]=num(where,tok[0]);}NEED(any);s->hasVal=true;}
  else if(!strcmp(k,"tab")){NEED(nk==3&&n==5);ROUNDS(1);int c=0;while(c<NCHIP&&strcmp(CHIP_NAME[c],key[2]))c++;NEED(c<NCHIP);for(int r=r0;r<=r1&&r<=MAXR;r++)for(int q=0;q<5;q++)s->tab[r][c][q]=num(where,tok[q]);s->hasTab=true;}
  else if(!strcmp(k,"syn")){NEED(nk==3&&n==1);const char*L="bgkoprwy",*a=strchr(L,key[1][0]),*b=strchr(L,key[2][0]);NEED(a&&b);s->syn[a-L][b-L]=num(where,tok[0]);s->custom=true;}
  else if(!strcmp(k,"react")){NEED(nk==2);const char*w=key[1];s->react=true;if(!strcmp(w,"black")){NEED(n==18);for(int q=0;q<18;q++)s->blk[q]=num(where,tok[q]);}
    else if(!strcmp(w,"die")){NEED(n==2);s->die=num(where,tok[0]);s->dieWait=num(where,tok[1]);}else if(!strcmp(w,"brave")){NEED(n==2);s->brave=num(where,tok[0]);s->braveR=num(where,tok[1]);}
    else if(!strcmp(w,"last")){NEED(n==2);s->last=num(where,tok[0]);s->lastS=num(where,tok[1]);}else if(!strcmp(w,"scarce")){NEED(n==1);s->scarce=num(where,tok[0]);}else bad(where,line);}
  else if(!strcmp(k,"stop_white")){NEED(n>=1&&nk<=2);ROUNDS(1);for(int r=r0;r<=r1&&r<=MAXR;r++)s->stopw[r]=num(where,tok[0]);s->hasStop=true;}
  else if(!strcmp(k,"like")){} // handled by stratLoad
  else if(!strcmp(k,"fade")||!strcmp(k,"want")||!strcmp(k,"cap")){NEED(n==1&&nk==2);const char*q=strchr("bgkoprwy",key[1][0]);NEED(q&&!key[1][1]);double v=num(where,tok[0]);int x=0;while("bgkoprwy"[x]!=key[1][0])x++;if(*k=='f')s->fade[x]=v;else if(*k=='w')s->want[x]=v;else s->cap[x]=v;s->custom=true;}
  else if(!strcmp(k,"basket")){NEED(n==1&&nk==1);s->shape=!strcmp(tok[0],"any")?0:!strcmp(tok[0],"one")?1:!strcmp(tok[0],"two")?2:-1;NEED(s->shape>=0);}
  else if(!strcmp(k,"shop")){NEED(n==1&&nk==1);s->shop=!strcmp(tok[0],"best")?0:!strcmp(tok[0],"random")?1:!strcmp(tok[0],"nothing")?2:-1;NEED(s->shop>=0);}
  else if(!strcmp(k,"gain")){NEED(n==1&&nk<=2);ROUNDS(1);for(int r=r0;r<=r1&&r<=MAXR;r++)s->gain[r]=num(where,tok[0]);s->hasGain=true;}
  else if(!strcmp(k,"flask_white")){NEED(nk==1&&n==1);s->flaskWhite=num(where,tok[0]);s->hasFlask=true;}
  else if(!strcmp(k,"flask_risk")){NEED(nk==1&&n==1);s->flaskRisk=num(where,tok[0]);s->hasFlask=true;}
  else if(!strcmp(k,"flask_rounds")){NEED(nk==1&&n==1);range(where,tok[0],&s->flaskR0,&s->flaskR1,MAXR);s->hasFlask=true;}
  else if(!strcmp(k,"rubies")){NEED(nk<=2&&n>=1&&n<=3&&s->nrub<24);ROUNDS(1);int j=s->nrub++;s->rub[j].r0=r0;s->rub[j].r1=r1;for(int q=0;q<n;q++){if(!strcmp(tok[q],"save")){NEED(q==n-1);break;}int x=!strcmp(tok[q],"start")?G_POT:!strcmp(tok[q],"flask")?G_FLASK:!strcmp(tok[q],"tube")?G_TUBE:-1;NEED(x>=0);s->rub[j].it[s->rub[j].n++]=x;}}
  else if(!strcmp(k,"fizzle")){NEED(nk<=2&&n==1&&s->nfiz<24);ROUNDS(1);NEED(!strcmp(tok[0],"points")||!strcmp(tok[0],"shop"));int j=s->nfiz++;s->fiz[j].r0=r0;s->fiz[j].r1=r1;s->fiz[j].shop=tok[0][0]=='s';}
  else bad(where,line);
}
// Writes the shopping values and stopping of a strategy in the same format stratLoad reads. Equal rounds are joined.
static void stratWrite(FILE*f,const Strat*s,int rounds){
  fprintf(f,"[%s]\nbase = %s\n",s->name,LV_NAME[s->base]);
  if(s->hasVal)for(int j=0;j<NSHOP;j++){const int c=SHOP_ORDER[j];for(int r=UNLOCK[COL[c]],e;r<rounds;r=e+1){e=r;while(e+1<rounds&&s->val[e+1][c]==s->val[r][c])e++;fprintf(f,"value r%d-%d %s = %.3f\n",r,e,CHIP_NAME[c],s->val[r][c]);}}
  for(int k=0;k<NCOL;k++)if(s->fade[k])fprintf(f,"fade %c = %.3f\n","bgkoprwy"[k],s->fade[k]);
  if(s->hasGain)for(int r=1,e;r<=rounds;r=e+1){e=r;while(e+1<=rounds&&s->gain[e+1]==s->gain[r])e++;fprintf(f,"gain r%d-%d = %.3f\n",r,e,s->gain[r]);}
}
static int stratLoad(const char*file,Strat*S,int max){
  FILE*f=fopen(file,"r");if(!f){perror(file);exit(2);}char line[1024];int n=0,ln=0;Strat*s=NULL;
  while(fgets(line,sizeof line,f)){char where[300];ln++;snprintf(where,sizeof where,"%.250s line %d",file,ln);char*h=strchr(line,'#');if(h)*h=0;char*p=line;while(isspace((unsigned char)*p))p++;if(!*p)continue;for(char*e=p+strlen(p);e>p&&isspace((unsigned char)e[-1]);)*--e=0;
    if(*p=='['){char*e=strchr(p,']');if(!e||n>=max)bad(where,p);*e=0;if(levelOf(p+1)>=0){fprintf(stderr,"%s: '%s' is a bot's name\n",where,p+1);exit(2);}s=&S[n++];stratInit(s,p+1,LV_TYPICAL);}
    else if(!s)bad(where,p);
    else if(!strncmp(p,"like",4)){char*e=strchr(p,'=');if(!e)bad(where,p);e++;while(isspace((unsigned char)*e))e++;int j=0;while(j<n-1&&strcmp(S[j].name,e))j++;if(j==n-1)bad(where,p);char nm[64];memcpy(nm,s->name,64);*s=S[j];memcpy(s->name,nm,64);} // like = other: start as a copy of an earlier strategy
    else stratSet(s,p,where);}
  fclose(f);return n;}
// Every chip of a colour the player owns, wherever it is.
IN int owned(const Player*p,int k){int n=p->pc[k];for(int c=0;c<NCHIP;c++)if(COL[c]==k)n+=p->cnt[c];for(int i=0;i<p->naside;i++)n+=COL[p->aside[i]]==k;return n;}
// How my blacks stand against my neighbours': 0 behind both, 1 level with one, 2 ahead of one, 3 level with both, 4 ahead of one and level with the other, 5 ahead of both.
// With 2 players the one rival counts as both neighbours.
IN int blackStand(const Game*g,int i){const int n=g->np,m=owned(&g->p[i],K_k),a=owned(&g->p[(i+1)%n],K_k),b=owned(&g->p[(i+n-1)%n],K_k);const int f=(m>a)+(m>b),e=(m==a)+(m==b);return f==2?5:f==1?(e?4:2):e==2?3:e;}
// Extra stopping worth from the table: the bonus die for the furthest safe pot, and in the last round the race for first place.
static double reactGain(const Game*g,int i,const Strat*s){
  const Player*p=&g->p[i];Extra x;memset(&x,0,sizeof x);const bool f=isFinal(g);int top=-1,busy=0;
  for(int j=0;j<g->np;j++)if(j!=i){const Player*q=&g->p[j];if(q->boom)continue;top=imax(top,q->pos);busy+=q->st==ST_DRAW;}
  if(s->die>0){double pr=1;for(int k=0;k<busy;k++)pr*=s->dieWait;for(int q=imax(0,top);q<=MAX_POS;q++)x.safe[q]+=s->die*pr;}
  if(f&&s->last>0){double best=-1e9;for(int j=0;j<g->np;j++)if(j!=i){const Player*q=&g->p[j];const int t=score(q);const double a=T_PTS[t],c=T_COINS[t]/5,v=q->pts+q->rubies*.5+(q->boom?fmax(a,c):a+c)+(q->st==ST_DRAW?1.5:0);best=fmax(best,v);}
    const double me=p->pts+p->rubies*.5;for(int q=p->pos;q<=MAX_POS;q++){const int t=imin(LAST,q+1);const double a=T_PTS[t],c=T_COINS[t]/5;x.safe[q]+=s->last/(1+exp(-(me+a+c-best)/s->lastS));x.boom[q]+=s->last/(1+exp(-(me+fmax(a,c)-best)/s->lastS));}}
  return drawGainX(g,p,&x);}
// Braver when behind, safer when ahead, from round braveR on. Full strength at 10 points.
IN double nerve(const Game*g,int i,const Strat*s){if(!(s->brave>0)||g->round<s->braveR)return 0;int top=-999;for(int j=0;j<g->np;j++)if(j!=i)top=imax(top,g->p[j].pts);return s->brave*fmax(-1,fmin(1,(top-g->p[i].pts)/10.0));}
static void valueShop(const Game*g,int i,const Strat*s,Act*a){
  const Player*p=&g->p[i];Shop h;shopFor(g,p,&h);const int r=imin(g->round,MAXR),most=maxBuy(g);a->t=A_BUY;a->n=0;if(s->shop==2||!h.n)return;
  if(s->hasVal)for(int j=0;j<h.n;j++)h.w[j]=s->val[r][h.c[j]];
  int m=0,own[NCOL];for(int k=0;k<NCOL;k++)own[k]=-1;
  for(int j=0;j<h.n;j++){const int k=h.k[j];const int stand=k==K_k&&s->react&&s->blk[0]+s->blk[17]>0?blackStand(g,i):-1;if(own[k]<0)own[k]=owned(p,k);if(own[k]>=s->cap[k])continue;if(s->hasTab)h.w[j]=s->tab[r][h.c[j]][stand>=0?0:imin(own[k],4)]*(stand>=0?s->blk[imin(own[k],2)*6+stand]:1)*(s->scarce>0&&g->supply[h.c[j]]<=2?1+s->scarce:1);
    double sy=0;if(s->custom)for(int z=0;z<NCOL;z++)if(s->syn[k][z]!=0){if(own[z]<0)own[z]=owned(p,z);sy+=s->syn[k][z]*imin(own[z],5);}h.c[m]=h.c[j];h.k[m]=k;h.pr[m]=h.pr[j];h.w[m]=h.w[j]+sy-s->fade[k]*own[k]+(own[k]<s->want[k]?100:0);m++;}
  double bv=0;int seen=0;uint32_t q=s->shop==1?randKey(g,i):0;
  #define TRY(v,cnt,...) do{const double v_=(v)+(s->shape==2&&cnt>1?1000:0);bool t_;if(s->shop==1){seen++;q=fm(q+0x6d2b79f5u);t_=q%seen==0;}else t_=v_>bv;if(t_){bv=v_;a->n=cnt;const int z_[3]={__VA_ARGS__};for(int e_=0;e_<cnt;e_++)a->it[e_]=h.c[z_[e_]];}}while(0)
  for(int x=0;x<m;x++){TRY(h.w[x],1,x);if(s->shape==1)continue;
    for(int y=x+1;y<m;y++){if(h.pr[x]+h.pr[y]>p->coins||h.k[x]==h.k[y])continue;TRY(h.w[x]+h.w[y],2,x,y);
      if(most>2)for(int z=y+1;z<m;z++)if(h.pr[x]+h.pr[y]+h.pr[z]<=p->coins&&h.k[x]!=h.k[z]&&h.k[y]!=h.k[z])TRY(h.w[x]+h.w[y]+h.w[z],3,x,y,z);}}
}
// ---- playing it. Like the bots, a strategy sees only what a person at the table could: never the bag order.
#define RULE(arr,cnt,x) int x=-1;for(int _j=0;_j<cnt;_j++)if(g->round>=arr[_j].r0&&g->round<=arr[_j].r1){x=_j;break;}
static void stratDecide(const Game*g,int i,const Strat*s,Act*a){
  const Player*p=&g->p[i];
  if(p->nask){if(p->ask[0].k==Q_FIZZLE&&s->nfiz){RULE(s->fiz,s->nfiz,x)if(x>=0){a->t=A_ANSWER;a->v=s->fiz[x].shop;return;}}botAnswer(g,i,a);return;}
  if(g->phase==PH_DRAW){
    if(!p->nbag||p->pos>=52){a->t=A_STOP;return;}
    const int bd=p->shield>0?0:riskyChips(g,p);if(!bd){a->t=A_DRAW;return;}
    const double r=(double)bd/p->nbag;
    if(canFlask(g,p)){const int w=VAL[p->pot[p->npot-1].c];
      if(s->hasFlask?(r>s->flaskRisk&&w>=s->flaskWhite&&g->round>=s->flaskR0&&g->round<=s->flaskR1):(r>.18&&(w>=2||heatOf(g,p)>=limitOf(g,p))&&(w>=2||r>.3))){a->t=A_FLASK;return;}}
    double lim=s->hasRisk?s->risk[imin(g->round,MAXR)]:LV_RISK[s->base];
    if(s->ngap){int top=-1;for(int j=0;j<g->np;j++)if(j!=i)top=imax(top,g->p[j].pts);const int d=p->pts-top;for(int j=0;j<s->ngap;j++)if(d>=s->gap[j].lo&&d<=s->gap[j].hi){lim+=s->gap[j].add;break;}}
    if(s->hasStop){a->t=heatOf(g,p)<=s->stopw[imin(g->round,MAXR)]?A_DRAW:A_STOP;return;}
    a->t=(s->hasRisk||s->base!=LV_EXPERT?r<=lim:(s->react?reactGain(g,i,s):drawGain(g,p))>(s->hasGain?s->gain[imin(g->round,MAXR)]:0)-nerve(g,i,s))?A_DRAW:A_STOP;return;}
  if(g->phase==PH_SHOP){
    for(int j=0;j<s->nbuy;j++)if(g->round>=s->buy[j].r0&&g->round<=s->buy[j].r1&&p->coins>=s->buy[j].c0&&p->coins<=s->buy[j].c1){
      int coins=p->coins,used=0;a->t=A_BUY;a->n=0;
      for(int q=0;q<s->buy[j].n&&a->n<maxBuy(g);q++){const int c=s->buy[j].chip[q],pr=priceOf(g,c);if(pr>coins||used>>COL[c]&1||!g->supply[c]||!unlocked(g,c)||(s->buy[j].most[q]<255&&owned(p,COL[c])>=s->buy[j].most[q]))continue;coins-=pr;used|=1<<COL[c];a->it[a->n++]=c;}
      return;}
    if(s->hasVal||s->hasTab||s->shop||s->shape||s->custom){valueShop(g,i,s,a);return;}
    buyBest(g,i,s->noise>=0?s->noise:s->base==LV_EXPERT?0:s->base==LV_TYPICAL?.5:.8,a);return;}
  if(s->nrub){RULE(s->rub,s->nrub,x)if(x>=0){
    int r=p->rubies,flask=p->flask,tube=p->tube,start=p->start;a->t=A_GEMS;a->n=0;
    for(;;){const int m=gemMoves(g,r,flask,tube,start);int y=-1;for(int q=0;q<s->rub[x].n;q++)if(m>>s->rub[x].it[q]&1){y=s->rub[x].it[q];break;}
      if(y<0)return;a->it[a->n++]=y;r-=2;if(y==G_FLASK)flask=1;if(y==G_POT)start++;if(y==G_TUBE){tube++;if(TB_RUBY[tube])r++;}}}}
  gemPlan(g,p,s->base==LV_EXPERT,a);
}
