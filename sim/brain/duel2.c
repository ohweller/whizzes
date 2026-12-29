// duel2 seed games table set np events variant...   variant = name[:key=value...]  n=net s=shop d=depth pd,ps peek depth/free  r,q round masks. raw results are added to raw.txt
#define CRN 1
#define BRAIN 1
#include "pol2.h"
#include <time.h>
static double now(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec+t.tv_nsec*1e-9;}
int main(int c,char**v){allInit();const uint32_t base=strtoul(v[1],0,10);const int n=atoi(v[2]);const char tb=*v[3];const char*set=v[4];const int np=atoi(v[5]),ev=atoi(v[6]);const int nv=c-7;static Pol P[16];static char nm[16][200];
  for(int k=0;k<nv;k++){snprintf(nm[k],200,"%s",v[7+k]);char s[200];strcpy(s,nm[k]);P[k]=(Pol){.depth=1,.pd=1,.ps=1};unsigned r=0x3fe,q=0x3fe;strtok(s,":");for(char*t;(t=strtok(NULL,":"));){char*e=strchr(t,'=')+1;if(*t=='n'){Net*N=malloc(sizeof*N);FILE*f=fopen(e,"rb");if(!f||fread(N,sizeof*N,1,f)!=1)return 2;fclose(f);P[k].n=N;}
      else if(!strncmp(t,"pd",2))P[k].pd=atoi(e);else if(!strncmp(t,"ps",2))P[k].ps=atoi(e);else if(!strncmp(t,"md",2))P[k].md=atof(e);else if(*t=='s')P[k].shop=atoi(e);else if(*t=='d'){P[k].draw=1;P[k].depth=atoi(e);}else if(*t=='x')P[k].ex=atoi(e);else if(*t=='r')r=strtoul(e,0,16);else if(*t=='q')q=strtoul(e,0,16);}P[k].rmask=r|q<<16;}
  static double W[16],D[16],D2[16],S[16],T[16],G[16],GG[16];static Game g;int s=0;const double lim=getenv("LIM")?atof(getenv("LIM")):150,t0=now();
  for(;s<n&&now()-t0<lim;s++){const uint32_t seed=fm(base+s);Cfg o;setCfg(&o,np,set,fm(seed^0x5bd1e995u),ev);const int sn=setOf(o.books);Pol H={0},M={0};setPol(&H,sn,false);setPol(&M,1,true);const int h=s%np;double w0=0;for(int k=0;k<nv;k++){memcpy(P[k].b,H.b,sizeof H.b);Ctl C[4];uint32_t mx=fm(seed^77);for(int i=0;i<np;i++){const Pol*q=i==h?&P[k]:tb=='h'?&H:tb=='m'?&M:tb=='1'?&P[nv-1]:(mx>>i&1?&H:&M);C[i]=(Ctl){0,NULL,q};}newGame(&g,seed,&o);const double t=now();playOn(&g,C);T[k]+=now()-t;const double w=g.winners>>h&1?1.0/__builtin_popcount(g.winners):0;if(!k)w0=w;W[k]+=w;D[k]+=w-w0;D2[k]+=(w-w0)*(w-w0);S[k]+=g.p[h].pts;double b=-99;for(int i=0;i<np;i++)if(i!=h)b=fmax(b,g.p[i].pts);G[k]+=g.p[h].pts-b;GG[k]+=(g.p[h].pts-b)*(g.p[h].pts-b);}}
  FILE*r=fopen("raw.txt","a");for(int k=0;k<nv;k++){printf("%c set %s %dp ev%d %d games %-44s win %.2f (%+.2f +-%.2f) points %.2f gap %.2f %.2f ms/game\n",tb,set,np,ev,s,nm[k],100*W[k]/s,100*D[k]/s,196*sqrt((D2[k]/s-D[k]/s*D[k]/s)/s),S[k]/s,G[k]/s,1e3*T[k]/s);fprintf(r,"%c-%s-%dp-ev%d %s %d %.6f %.6f %.6f %.1f %.1f %.1f\n",tb,set,np,ev,nm[k],s,W[k],D[k],D2[k],S[k],G[k],GG[k]);}fclose(r);
  return 0;}
