/* High Caps Caps panel: Lakilester wait simulation (node high_caps/caps_laki_sim.js N H SEED > out.json); pooled by caps_gen.js --laki out1.json ... */
// Lakilester waits: first frame with >= K from the lock (+3 s lead like ladder.c), over random states
const R=require('path').join(__dirname,'..')+'/';
const L=require(R+'high_caps/laki_model.js'), MX=require(R+'high_caps/hc_max.js');
const N=+process.argv[2]||300, H=+process.argv[3]||18000, LEAD=90, Ks=[5,6,7,8,9,10,11,12,13];
let rnd=+process.argv[4]||4242;const r32=()=>{rnd=(Math.imul(rnd,1103515245)+12345)>>>0;return rnd;};
const first={};for(const K of Ks)first[K]=[];
const nb={};for(const K of Ks)nb[K]={n:0,e1:0,e2:0};
for(let i=0;i<N;i++){const sc=MX.scanner('laki',{s:r32(),nf:r32()%40,nc:r32()%48,f0:0},0,{dmg0:1,hp:Infinity,LAKI:L});
  const a=new Int8Array(H+LEAD+3);for(let d=0;d<a.length;d++)a[d]=sc.next();
  for(const K of Ks){let f=-1;for(let d=LEAD;d<a.length;d++)if(a[d]>=K){f=d-LEAD;break;}first[K].push(f);
    for(let d=LEAD;d<a.length-2;d++)if(a[d]>=K&&!(a[d-1]>=K)){const q=nb[K];q.n++;q.e1+=a[d+1]>=K;q.e2+=a[d+2]>=K;}}}
const out={};for(const K of Ks){const v=first[K].filter(x=>x>=0).sort((a,b)=>a-b),n=first[K].length,q=nb[K];
  const at=p=>{const i=Math.ceil(p*n)-1;return i<v.length?v[i]/30:null;};out[K]={found:v.length,n,med:at(0.5),p90:at(0.9),c1:q.n?q.e1/q.n:null,c2:q.n?q.e2/q.n:null,nfirst:q.n};}
console.log(JSON.stringify(out));
