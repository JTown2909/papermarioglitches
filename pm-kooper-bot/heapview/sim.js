/* ---- exact port of heapsim.py (43F0.c allocator) ---- */
const PC_MALLOC=0x8002902C,PC_TAIL=0x80029124,PC_FREE=0x800291DC,PC_REALLOC=0x80029284,HEAD_GENERAL=0x802FB800;
function align16(n){return Math.floor((n+15)/16)*16;}
class Heap{
  constructor(nodes,head,nextId){this.n=new Map();for(const [a,v] of nodes)this.n.set(a,v.slice(0,4));this.head=head;this.nextId=nextId;}
  clone(){return new Heap(this.n,this.head,this.nextId);}
  *walk(){let a=this.head;for(;;){const v=this.n.get(a);yield [a,v[0],v[1],v[2],v[3]];if(!v[0])return;a=v[0];}}
  blocks(){const r=[];for(const [a,nx,ln,al,id] of this.walk())r.push([a+16,ln,al,id]);return r;}
  malloc(size){
    size=align16(size);if(!size)return 0;
    let smallest=0,prev=null,nof=0;
    for(const [a,nx,ln,al] of this.walk()){if(!al&&ln>=size&&(ln<smallest||!smallest)){prev=a;smallest=ln;nof=nx;}}
    if(!smallest)return 0;
    const ns=size+16;
    if(smallest>=ns){const nw=prev+ns;this.n.set(prev,[nw,size,1,this.nextId&0xFFFF]);const old=this.n.get(nw);this.n.set(nw,[nof,smallest-ns,0,old?old[3]:0]);}
    else this.n.set(prev,[nof,smallest,1,this.nextId&0xFFFF]);
    this.nextId++;return prev+16;
  }
  mallocTail(size){
    size=align16(size);if(!size)return 0;
    let found=null,fl=0,nof=0;
    for(const [a,nx,ln,al] of this.walk()){if(!al&&ln>=size){found=a;fl=ln;nof=nx;}}
    if(!fl)return 0;
    const ns=size+16;let cur;
    if(fl>=ns){const nw=found+fl-size;this.n.set(found,[nw,fl-ns,0,this.n.get(found)[3]]);const old=this.n.get(nw);this.n.set(nw,[nof,size,1,old?old[3]:0]);cur=nw;}
    else{this.n.set(found,[nof,fl,1,this.n.get(found)[3]]);cur=found;}
    return cur+16;
  }
  free(addr){
    if(!addr)return 1;let node=addr-16;const nv=this.n.get(node);
    if(!nv||!nv[2])return 1;
    let nxt=nv[0],len=nv[1];
    if(nxt&&!this.n.get(nxt)[2]){const d=this.n.get(nxt);len+=d[1]+16;this.n.delete(nxt);nxt=d[0];}
    let tmp=this.head;
    for(;;){const hl=this.n.get(tmp)[0];
      if(hl===node){const t=this.n.get(tmp);if(!t[2]){len+=16+t[1];this.n.delete(node);node=tmp;}break;}
      if(node<tmp||!hl)break;tmp=hl;}
    const oid=this.n.get(node)[3];this.n.set(node,[nxt,len,0,oid]);return 0;
  }
  realloc(addr,newSize){
    const cur=addr-16,ns=align16(newSize),cv=this.n.get(cur);
    if(!cv||!cv[2])return 0;
    let nxt=cv[0],nlen=cv[1],dead=0;
    if(nxt&&!this.n.get(nxt)[2]){dead=nxt;const d=this.n.get(nxt);nxt=d[0];nlen+=16+d[1];}
    if(nlen<ns){ /* moving realloc (heapsim.py raises here): game mallocs, copies, frees; next block left untouched */
      const r=this.malloc(ns);if(!r)return 0;this.free(addr);return r;}
    if(dead)this.n.delete(dead);
    if(ns+16<nlen){const fb=addr+ns;cv[0]=fb;cv[1]=ns;this.n.set(fb,[nxt,nlen-ns-16,0,0]);}
    else{cv[0]=nxt;cv[1]=nlen;}
    return addr;
  }
}
