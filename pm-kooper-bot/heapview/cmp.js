const fs=require('fs'),crypto=require('crypto');
eval(fs.readFileSync(__dirname+'/sim.js','utf8')+';global.Heap=Heap;global.PCS=[PC_MALLOC,PC_TAIL,PC_FREE,PC_REALLOC];');
const [M,T,F,R]=PCS;const ref=JSON.parse(fs.readFileSync(__dirname+'/py_ref.json'));let bad=0,tot=0;
for(const f of ['goombario','neutraljump']){
  const d=JSON.parse(fs.readFileSync(__dirname+'/../data/omo11/heaplog_'+f+'.json'));
  const h=new Heap(Object.entries(d.start_nodes).map(([k,v])=>[parseInt(k,16),v]),0x802FB800,1918);
  d.events.forEach((e,i)=>{let r=-1;
    if(e.a0===h.head){if(e.pc===M)r=h.malloc(e.a1);else if(e.pc===T)r=h.mallocTail(e.a1);else if(e.pc===F)h.free(e.a1);else if(e.pc===R)r=h.realloc(e.a1,e.a2);}
    const s=JSON.stringify(h.blocks()).replace(/,/g,', ');
    const md=crypto.createHash('md5').update(s).digest('hex');tot++;
    if(md!==ref[f][i][1]||r!==ref[f][i][0]){bad++;if(bad<4)console.log('mismatch',f,i,r,ref[f][i][0]);}
  });
}
console.log('events compared',tot,'mismatches',bad);
