//@ The 2^32 shake-bit search over worker threads (the WebAssembly kernel shared/shake_kernel/shake_kernel.c). Moved here from High Caps'
//@ bl_msg_live.js (v22) in ChargeTime v275 so both pages run the same search; page only (window.SHKSEARCH).
/* cons: { abs: [{ a, c, b }], pairs: [{ a1, c1, a2, c2 }] }: output u = a * s0 + c (mod 2^32) must have floor(u / 429453) & 1 == b; a pair's
 * two outputs must have equal bits. -> run(wasmB64, cons, { workers, cap }) = { done: Promise<hits (unchecked: the caller checks each)>,
 * stop() }. Without Worker / Blob / a kernel: null (the caller falls back). */
(function (G) {
  'use strict';
  const WSRC = 'let K=null;function inst(b64){const b=atob(b64),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);K=new WebAssembly.Instance(new WebAssembly.Module(u),{}).exports;}'
    + 'self.onmessage=e=>{const d=e.data;if(!K)inst(d.wasm);const M=new Uint32Array(K.memory.buffer),n=d.A.length,np=d.P1A.length;'
    + 'const put=(p,a)=>{const o=p/4;for(let i=0;i<a.length;i++)M[o+i]=a[i]>>>0;};put(K.ptrA(),d.A);put(K.ptrC(),d.C);put(K.ptrB(),d.B);put(K.ptrP1A(),d.P1A);put(K.ptrP1C(),d.P1C);put(K.ptrP2A(),d.P2A);put(K.ptrP2C(),d.P2C);'
    + 'const o=K.ptrOut()/4,hits=[];let lo=d.lo,left=d.count;'
    + 'while(left>0){const k=Math.min(left,1<<24),m=n>=4?K.scan(lo>>>0,k,n,np,1024):K.scanp(lo>>>0,k,n,np,1024);for(let i=0;i<m;i++)hits.push(M[o+i]>>>0);lo+=k;left-=k;if(hits.length>(d.cap||1e6))break;}self.postMessage(hits);};';
  function run(wasm, cons, opt) {
    opt = opt || {};
    if (!wasm || typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') return null;
    const A = cons.abs.map(x => x.a >>> 0), C = cons.abs.map(x => x.c >>> 0), B = cons.abs.map(x => x.b), P = cons.pairs || [];
    const P1A = P.map(x => x.a1 >>> 0), P1C = P.map(x => x.c1 >>> 0), P2A = P.map(x => x.a2 >>> 0), P2C = P.map(x => x.c2 >>> 0);
    const n = Math.max(1, opt.workers || Math.min(6, ((typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4) - 1)), span = Math.ceil(4294967296 / n);
    const url = URL.createObjectURL(new Blob([WSRC], { type: 'text/javascript' })), ws = [];
    let stopped = false, settle = null;
    const kill = () => { ws.forEach(w => { try { w.terminate(); } catch (e) {} }); ws.length = 0; try { URL.revokeObjectURL(url); } catch (e) {} };
    const stop = () => { if (stopped) return; stopped = true; kill(); if (settle) settle(null); };
    const done = new Promise(res => { const out = []; let left = n; settle = res;
      const fin = () => { if (--left === 0 && !stopped) { stopped = true; kill(); res(out); } };
      for (let i = 0; i < n; i++) { const w = new Worker(url); ws.push(w); w.onmessage = e => { out.push(...e.data); fin(); }; w.onerror = () => fin();
        const lo = i * span, count = Math.min(span, 4294967296 - lo); w.postMessage({ wasm, A, C, B, P1A, P1C, P2A, P2C, lo, count, cap: opt.cap }); } });
    return { done, stop };
  }
  G.SHKSEARCH = { run, WSRC };
})(typeof window !== 'undefined' ? window : globalThis);
