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
  /* v326 (console 12-19 08:55: Jr. Troopa's line, 65673 kernel hits through SHK.solve on the page's thread, an 843 ms task): solve() in
   * workers. Each pass (SHK.solvePasses) verifies every hit in n slices; the hits' solutions are then taken in the hits' order up to
   * opt.max + as solve() does, and SHK.solveEnd relabels: the same { sols, pass, relabel }. core: the SHK module (its src()); without
   * workers: null (the caller solves on its thread). The pool is kept for the next read. */
  const SV = { ws: null, url: null, id: 0, jobs: {} };
  const SVSRC = '\nself.onmessage=e=>{const d=e.data,S=self.SHK,out=[];for(let i=0;i<d.hits.length;i++){const r=S.verify(d.hits[i],d.chain,d.A,d.ref,d.eq,d.gmin,d.gmax,d.cap,d.NG,d.wide,d.tol);if(r.length)out.push([d.i0+i,r]);}self.postMessage({id:d.id,part:d.part,out});};';
  function solveW(core, hits, P, gmin, gmax, cap, NG, opt) {
    opt = opt || {};
    if (!core || !core.src || typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') return null;
    try { if (!SV.ws) { SV.url = URL.createObjectURL(new Blob([core.src() + SVSRC], { type: 'text/javascript' })); SV.ws = [];
      const n = Math.max(1, opt.workers || Math.min(4, ((typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4) - 1));
      for (let i = 0; i < n; i++) { const w = new Worker(SV.url); w.onmessage = e => { const J = SV.jobs[e.data.id]; if (J) J.got(e.data); }; w.onerror = () => { Object.values(SV.jobs).forEach(J => J.fail()); SV.ws = null; }; SV.ws.push(w); } } }
    catch (e) { SV.ws = null; return null; }
    const max = opt.max || 32, passes = core.solvePasses(opt), ws = SV.ws, H = Uint32Array.from(hits), chain = P.chain.map(c => ({ f: c.f, list: c.list, abs: c.abs, meas: c.meas }));
    return new Promise((res, rej) => {
      let k = 0;
      const next = () => {
        if (k >= passes.length) { delete SV.jobs[id]; return res(core.solveEnd([], null, P, gmin, gmax)); }
        const [wide, tol] = passes[k], n = Math.min(ws.length, Math.max(1, H.length)), per = Math.ceil(H.length / n), parts = new Array(n); let left = n;
        SV.jobs[id] = { got: d => { parts[d.part] = d.out; if (--left > 0) return;
          const sols = []; outer: for (const P1 of parts) for (const [, r] of P1) { for (const x of r) sols.push(x); if (sols.length > max) break outer; }
          if (sols.length) { delete SV.jobs[id]; return res(core.solveEnd(sols, (wide ? 'wide' : 'narrow') + (tol ? '+tol' + tol : ''), P, gmin, gmax)); }
          k++; next(); }, fail: () => { delete SV.jobs[id]; rej(new Error('worker')); } };
        for (let i = 0; i < n; i++) { const a = i * per, z = Math.min(H.length, a + per);
          ws[i].postMessage({ id, part: i, i0: a, hits: H.slice(a, z), chain, A: P.A, ref: P.ref, eq: P.eq, gmin, gmax, cap, NG, wide, tol }); }
      };
      const id = ++SV.id; next();
    });
  }
  G.SHKSEARCH = { run, WSRC, solveW };
})(typeof window !== 'undefined' ? window : globalThis);
