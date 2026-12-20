/* ChargeTime v333: the seed of a shaking text box from its per frame bits (charge_live/tools/encc_jungle_fit.py's pageN_bits.txt: NG NF, then
 * NF rows of 2 NG bits, x then y per glyph, -1 unknown). Every 2^32 seed before frame 0's draws is tried on frame 0 (rand_int(10000) % 2 each
 * draw, its redraws counted); each hit is then chained: frame j+1 at the smallest gap 0..GMAX of extra draws after frame j that fits.
 * usage: gcc -O3 -fopenmp -o S encc_jungle_search.c && ./S page1_bits.txt 300   -> "SEED s end e gaps ..." per seed that fits every frame */
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#define MUL 0x5D588B65u
#define DIV 429453u
static inline uint32_t adv(uint32_t s){return s*MUL+1u;}
static inline uint32_t draw(uint32_t *s){uint32_t v;do{*s=adv(*s);v=*s/DIV;}while(v>10000u);return v;}
int NG,NF,GMAX; signed char B[400][128];
static int frameok(uint32_t s,int j,uint32_t *end){for(int i=0;i<2*NG;i++){uint32_t v=draw(&s);if(B[j][i]>=0&&(int)(v&1)!=B[j][i])return 0;} if(end)*end=s;return 1;}
int main(int c,char**v){FILE*f=fopen(v[1],"r");GMAX=atoi(v[2]);fscanf(f,"%d %d",&NG,&NF);for(int j=0;j<NF;j++)for(int i=0;i<2*NG;i++){int b;fscanf(f,"%d",&b);B[j][i]=b;}
 uint32_t hits[4096];int nh=0;
 #pragma omp parallel for schedule(dynamic,1)
 for(long long hi=0;hi<65536;hi++){for(uint32_t lo=0;lo<65536;lo++){uint32_t s=((uint32_t)hi<<16)|lo; if(frameok(s,0,0)){
   #pragma omp critical
   { if(nh<4096) hits[nh++]=s; } }}}
 fprintf(stderr,"frame0 hits %d\n",nh);
 int surv=0;
 for(int h=0;h<nh;h++){uint32_t s=hits[h],e;int gaps[400];frameok(s,0,&e);int ok=1;
   for(int j=1;j<NF&&ok;j++){int found=-1;uint32_t t=e;for(int g=0;g<=GMAX;g++){uint32_t ee;if(frameok(t,j,&ee)){found=g;e=ee;break;}t=adv(t);} if(found<0){ok=0;printf("# %08x dies at frame %d\n",hits[h],j);break;} gaps[j]=found;}
   if(ok){surv++;printf("SEED %08x end %08x gaps",hits[h],e);for(int j=1;j<NF;j++)printf(" %d",gaps[j]);printf("\n");}}
 printf("survivors %d of %d\n",surv,nh);}
