/* v326 (Glitchless logs 12-19 09:20 / 09:24: ~40 tasks of 150-340 ms at Lava Piranha's relocks and plans; v324 narrowed only the first
 * stretch after the line, every later one still relocks over [0, 20000]: 100005 candidates, a pool of up to ~80000 that each new coin start
 * weighs again): a wide window's relock (GLB.relock, one anchor a worker) and its rescores (GLB.rescore on the pool the worker keeps) run
 * in workers (gl_bounce.js's own text). The page keeps the result as GLB gives it (states, g0, n, best, top, nE; the pool stays in the
 * worker: G.L.wk) and calls gbRelock again, which merges, logs and plans as before. A coin start that comes while a job runs is taken
 * when it is in (the latest one). The same states and plans (test_v326_nofreeze). window.__gbRelockSync: on the page's thread. */
const GBRW = { ws: null, ok: null, id: 0, jobs: {}, MIN: 2000 };     // MIN: the window width (draws) from which the relock goes to a worker
const GBRW_SRC = '\nconst PL = new Map(); self.onmessage = e => { const d = e.data, G = self.GLB; let R = null;'
  + ' if (d.op === "relock") { R = G.relock(d.anchor, d.lo, d.hi, d.E, d.kind, d.opt); if (R) { PL.set(d.id, { pool: R.pool, g0: R.g0, n: R.n }); while (PL.size > 6) PL.delete(PL.keys().next().value); } }'
  + ' else if (d.op === "rescore") { const P = PL.get(d.pid); if (P) R = Object.assign(G.rescore(P, d.E, d.opt), { n: P.n }); }'
  + ' if (R) delete R.pool; self.postMessage({ id: d.id, R }); };';
function gbrwOn() {
  if (window.__gbRelockSync || typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof GLB === 'undefined' || !GLB.src || GBRW.ok === false) return false;
  if (!GBRW.ws) { try { const url = URL.createObjectURL(new Blob([GLB.src() + GBRW_SRC], { type: 'text/javascript' })); GBRW.ws = [];
    const n = Math.max(1, Math.min(4, ((typeof navigator === 'object' && navigator.hardwareConcurrency) || 2) - 1));
    for (let k = 0; k < n; k++) { const w = new Worker(url); w.onmessage = e => { const f = GBRW.jobs[e.data.id]; if (f) { delete GBRW.jobs[e.data.id]; f(e.data.R); } };
      w.onerror = e => { GBRW.ok = false; if (typeof gbLog === 'function') gbLog('gbRelockWorkerError', { msg: String((e && e.message) || e).slice(0, 160) }); const J = GBRW.jobs; GBRW.jobs = {}; Object.values(J).forEach(f => f(undefined)); }; GBRW.ws.push(w); }
    GBRW.ok = true; } catch (e) { GBRW.ok = false; GBRW.ws = null; return false; } }
  return true;
}
const gbrwPost = (w, msg) => new Promise(res => { GBRW.jobs[msg.id] = res; GBRW.ws[w].postMessage(msg); });
// a job of G's ended: its result applies if G is still on that stretch (and, for a rescore, that lock); then gbRelock with the latest starts
function gbrwEnd(G, J, apply) {
  if (G.rw !== J) return; G.rw = null; const E = J.next || J.E;
  if (G.ev0 !== J.ev0 || (J.L === undefined ? G.L != null : G.L !== J.L)) { if (J.next) gbRelock(G, J.next); return; }
  if (apply === false) { G.L = null; GBRW.ok = false; gbRelock(G, E); return; }     // (a worker failed: on the page's thread from here)
  if (apply() === false) return;
  G.L.nE = J.E.length;     // (the starts it was weighed on: gbRelock goes on to its merge and plan, or rescores the newer starts; a rescore of the same starts is the same)
  gbRelock(G, E);
}
function gbrwRelock(G, E, lo, hi, kind) {
  if (G.rw) { G.rw.next = E; return true; }
  if (hi - lo < GBRW.MIN || (kind != null && kind !== 'lantern') || !G.anchors || !G.anchors.length || !gbrwOn()) return false;
  const J = G.rw = { ev0: G.ev0, E, t0: gbNow(), L: undefined }, opt = { keep: 400, sd: GBX.SD }, Ep = E.map(e => ({ f: e.f, d: e.d, c: e.c, t: e.t })), n = GBRW.ws.length;
  const ids = G.anchors.map(() => ++GBRW.id);
  Promise.all(G.anchors.map((a, i) => gbrwPost(i % n, { op: 'relock', id: ids[i], anchor: a, lo, hi, E: Ep, kind, opt }))).then(Rs => {
    if (Rs.some(R => R === undefined)) return gbrwEnd(G, J, false);
    gbrwEnd(G, J, () => {
      let best = null, bi = -1; Rs.forEach((R, i) => { if (R && (!best || R.best > best.best)) { best = Object.assign(R, { anchor: G.anchors[i] }); bi = i; } });
      if (!best) return false;     // (as the page's: no lock)
      G.L = Object.assign(best, { kind, win: [lo, hi], wk: { w: bi % n, pid: ids[bi] } });
      gbLog('gbRelockWorker', { op: 'relock', anchors: Rs.length, cands: best.n, ms: Math.round(gbNow() - J.t0) });
    });
  });
  return true;
}
function gbrwRescore(G, E) {
  if (G.rw) { G.rw.next = E; return true; }
  if (!gbrwOn()) { G.L = null; gbRelock(G, E); return true; }     // (the pool is in a worker that is gone: relock afresh)
  const L = G.L, J = G.rw = { ev0: G.ev0, E, t0: gbNow(), L };
  gbrwPost(L.wk.w, { op: 'rescore', id: ++GBRW.id, pid: L.wk.pid, E: E.map(e => ({ f: e.f, d: e.d, c: e.c, t: e.t })), opt: { keep: 400, sd: GBX.SD } }).then(R => {
    if (R === undefined) return gbrwEnd(G, J, false);
    if (R === null) { if (G.rw === J) { G.rw = null; if (G.L === L) { G.L = null; gbRelock(G, J.next || E); } } return; }     // (the worker dropped the pool: relock afresh)
    gbrwEnd(G, J, () => { G.L = Object.assign(R, { anchor: L.anchor, kind: L.kind, win: L.win, wk: L.wk }); });
  });
  return true;
}
