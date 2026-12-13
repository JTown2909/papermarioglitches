#!/bin/bash
# The v24 strategy study (high_caps/README.md "v24"): build blsim, check its ports against the JS models, the tables and the runs.
# ~25 min on 4 threads. Output in the current folder.
set -e
D=$(cd "$(dirname "$0")" && pwd); R=$(cd "$D/../.." && pwd)
gcc -O2 -pthread -o blsim "$D/blsim.c" -lm
./blsim chk 10 1 2>/dev/null > chk.json
node -e "const d=require(process.cwd()+'/chk.json'),{blBounces}=require('$R/powerbounce/blmodel.js'),BM=require('$R/high_caps/bl_msg.js');
let a=0;for(const[s,nc,b]of d.b)if(blBounces(s,0,{coinNext:nc,dmg0:1,kmax:28,per:26})===b)a++;
let m=0,t=0;for(const[s,cn,d0,d1,d2,d3,A,ph,sB,ncB,safe,L]of d.m){let c={s,cn,drips:[d0,d1,d2,d3]};for(let r=0;r<A;r++)c=BM.holdRow(c,r);const st={s:c.s,A,cn:c.cn,drips:c.drips},bs=BM.battleState(st,L,L+93);if(bs.s===sB&&bs.nc===ncB)m++;if(BM.textSafe(st,L)===!!safe)t++;}
console.log('ports: bounces',a+'/'+d.b.length,'battle states',m+'/'+d.m.length,'textSafe',t+'/'+d.m.length);"
for hb in 2 4 0; do E=""; [ $hb = 4 ] && E="HBD=4"; [ $hb = 0 ] && E="NOHB=1"; env $E ./blsim v 2000 1 > vt$hb.json 2> vt$hb.log; done
./blsim t1 2000 21 400 60 10 > f_base.txt 2>/dev/null
SPREAD=45 ./blsim t1 2000 21 300 60 10 > f_s45.txt 2>/dev/null
HBD=4 ./blsim t1 2000 21 300 60 10 > f_hb4.txt 2>/dev/null
NOHB=1 ./blsim t1 2000 21 300 60 10 > f_nohb.txt 2>/dev/null
./blsim t1 2000 21 300 60 5 > f_search5.txt 2>/dev/null
CONFSH=0 NOSEARCH=1 ./blsim t1 2000 21 300 20 10 > f_oracle.txt 2>/dev/null
SPREAD=perfect ./blsim t1 2000 21 300 60 10 > f_perfect.txt 2>/dev/null
