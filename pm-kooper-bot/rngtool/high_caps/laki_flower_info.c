/* How many of the 2^32 seeds survive reading K background flowers in the Lakilester battle menu (battle 0x1905, stage flo_01).
 * Per spawn: rand_int(250) x, rand_int(40) z, rand_int(30) life, rand_int(20) wait, then the frame's step rand_int(1);
 * next spawn 20 + wait frames later; each other frame one step (rand_int(1)); coin frames rand_int(100) before the step
 * (coin schedule assumed known: c >= 70 -> +48 else +24). Tolerances: x +-TX, z +-TZ, life +-TL, wait exact (spawn frames seen).
 * usage: laki_flower_info TRUESEED TX TZ TL COINPHASE   (COINPHASE: frames from spawn 1 to the next coin draw) */
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
static inline uint32_t adv(uint32_t s){return s*0x5D588B65u+1u;}
static inline uint32_t internal(uint32_t *s,uint32_t mx){uint32_t d=0xFFFFFFFFu/(mx+1);if(!d)d=1;for(;;){*s=adv(*s);uint32_t v=*s/d;if(v<=mx)return v;}}
static inline uint32_t rint_(uint32_t *s,uint32_t mx){if(mx==0)return 0;if(mx==1)return internal(s,1000)>=501;if(mx==100)return internal(s,1009)/10;return internal(s,mx);}
typedef struct{int x,z,l,w;}F;
static int sim(uint32_t s,int K,int cp,F*o){ /* returns K spawns */
  int nc=cp; int f=0;
  for(int k=0;k<K;k++){
    o[k].x=rint_(&s,250);o[k].z=rint_(&s,40);o[k].l=rint_(&s,30);o[k].w=rint_(&s,20);
    int gap=20+o[k].w;
    for(int j=0;j<gap;j++){ if(f==nc){int c=rint_(&s,100);nc+= c>=70?48:24;} rint_(&s,1); f++; }
  }
  return K;}
int main(int c,char**v){uint32_t ts=strtoul(v[1],0,16);int TX=atoi(v[2]),TZ=atoi(v[3]),TL=atoi(v[4]),CP=atoi(v[5]);
  F t[4];sim(ts,4,CP,t);long n1=0,n2=0,n3=0,n4=0;
  for(uint64_t s=0;s<=0xFFFFFFFFull;s++){uint32_t q=(uint32_t)s;
    int x=rint_(&q,250);if(abs(x-t[0].x)>TX)continue;int z=rint_(&q,40);if(abs(z-t[0].z)>TZ)continue;int l=rint_(&q,30);if(abs(l-t[0].l)>TL)continue;int w=rint_(&q,20);if(w!=t[0].w)continue;
    n1++;F o[4];sim((uint32_t)s,4,CP,o);
    int ok=1;for(int k=1;k<4&&ok;k++){if(abs(o[k].x-t[k].x)>TX||abs(o[k].z-t[k].z)>TZ||abs(o[k].l-t[k].l)>TL||o[k].w!=t[k].w)ok=0; else {if(k==1)n2++; if(k==2)n3++; if(k==3)n4++;}}
  }
  printf("true %08x tol x%d z%d l%d: after 1 flower %ld, 2: %ld, 3: %ld, 4: %ld\n",ts,TX,TZ,TL,n1,n2,n3,n4);}
