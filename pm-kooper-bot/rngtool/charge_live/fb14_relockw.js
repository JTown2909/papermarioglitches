/* v326 (console 12-19 08:55, Final Bowser phase 2 T3: a 1883 ms task at T3's re-lock, fb14Relock3; 1640 ms of it fb14Advance stepping the
 * 12000 re-locked states from T2's lock (~frame 645) to the horizon (~1500)): the stepping runs in workers. fb14RlBegin: the inputs on
 * T2's lock's states here, one input a task (fb14Relock3Input, ~40-50 ms each), then the states in FBRL_NW parts to the workers, a part a
 * task (the model's own source text: fbsSrc, fb14_sharew.js). Each worker steps its part to the horizon, then its slam guard's copies to
 * their parents' frames; fbrlDone puts them in fb14Adopt's order (the parts' states in order, then the parts' copies in order), weighs them
 * (fb14Relock3Fin) and plans again. The same states, weights and log lines as the one-task re-lock (test_v326_nofreeze 3a).
 * Meanwhile fb14Plan says WAIT; an input (fb14Input: a confirm) finishes a pending re-lock on the page's thread first (fb14RlFlush), a
 * new lock (FB14.states replaced) drops it. window.__fb14RlSync: the one-task re-lock. */
const FBRL = { ws: null, ok: null, id: 0 };
const FBRL_NW = () => Math.max(1, Math.min(4, ((typeof navigator === 'object' && navigator.hardwareConcurrency) || 2) - 1));
const FBRL_ONMSG = '\nonmessage = e => { const d = e.data, L = d.L, K = []; for (const S of L) fbRun(S, d.h - S.l); for (const S of L) { if (!S.kids) continue; for (const G of S.kids) { fbRun(G, S.f); K.push(G); } S.kids = null; } postMessage({ id: d.id, part: d.part, L, K }); };';
function fbrlOn() {
  if (window.__fb14RlSync || typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof fbsSrc !== 'function' || FBRL.ok === false) return false;
  if (!FBRL.ws) { try { const url = URL.createObjectURL(new Blob([fbsSrc() + FBRL_ONMSG], { type: 'text/javascript' })); FBRL.ws = [];
    for (let k = 0; k < FBRL_NW(); k++) { const w = new Worker(url); w.onmessage = fbrlDone; w.onerror = e => fbrlError(e); FBRL.ws.push(w); } FBRL.ok = true; }
    catch (e) { FBRL.ok = false; FBRL.ws = null; return false; } }
  return true;
}
function fb14RlBegin(h) {
  if (!fbrlOn()) return fb14Relock3(h);
  const J = fb14Relock3Start(h); if (!J) return false;
  const n = Math.min(FBRL.ws.length, Math.max(1, J.L.length));
  Object.assign(J, { id: ++FBRL.id, t0: performance.now(), n, posted: 0, left: n, outL: new Array(n), outK: new Array(n), busy: false });
  FB14.rlJob = J; setTimeout(() => fbrlStep(J), 0);
  return 'pending';
}
// one stage a task (each well under 100 ms): T2's Do Nothing on the states, T3's Jelly, then one part to each worker
function fbrlStep(J) {
  if (FB14.rlJob !== J) return;
  if (FB14.states !== J.keepSt) { FB14.rlJob = null; slog('fb14RelockStale', { turn: 3, why: 'the states changed meanwhile (a new lock)' }); return; }
  if (J.nIn < J.xs.length) { J.busy = true; try { fb14Relock3Input(J, J.nIn); } finally { J.busy = false; } setTimeout(() => fbrlStep(J), 0); return; }
  if (J.posted === 0) { J.per = Math.ceil(J.L.length / J.n); slog('fb14RelockBegin', { turn: 3, states: J.L.length, parts: J.n, ms: Math.round(performance.now() - J.t0) }); }
  const i = J.posted++;
  try { FBRL.ws[i].postMessage({ id: J.id, part: i, h: J.hh, L: J.L.slice(i * J.per, (i + 1) * J.per) }); }
  catch (e) { slog('fb14RelockWorkerError', { msg: String(e.message || e).slice(0, 160) }); FBRL.ok = false; fb14RlFlush(); if (typeof fb14Plan === 'function') fb14Plan(); return; }
  if (J.posted < J.n) setTimeout(() => fbrlStep(J), 0);
}
function fbrlDone(e) {
  const d = e.data, J = FB14.rlJob; if (!J || d.id !== J.id) return;
  J.outL[d.part] = d.L; J.outK[d.part] = d.K; if (--J.left > 0) return;
  FB14.rlJob = null;
  if (FB14.states !== J.keepSt) { slog('fb14RelockStale', { turn: 3, why: 'the states changed meanwhile (a new lock)' }); return; }
  const t1 = performance.now(), L = [], K = []; for (const P of J.outL) for (const S of P) L.push(S); for (const P of J.outK) for (const G of P) K.push(G);
  for (const G of K) L.push(G); if (K.length) slog('fb14SlamGuardSplit', { n: K.length, states: L.length });     // (fb14Adopt's line)
  J.L = L; const ok = fb14Relock3Fin(J);
  slog('fb14RelockDone', { turn: 3, ok, ms: Math.round(performance.now() - J.t0), mainMs: Math.round(performance.now() - t1) });
  if (typeof fb14Plan === 'function') setTimeout(() => fb14Plan(), 0);     // (its own task)
}
// a pending re-lock finished on the page's thread (an input arrives; a worker failed): its own copy of the states (the workers got copies)
function fb14RlFlush() {
  const J = FB14.rlJob; if (!J || J.busy) return; FB14.rlJob = null;
  if (FB14.states !== J.keepSt) { slog('fb14RelockStale', { turn: 3, why: 'the states changed meanwhile (a new lock)' }); return; }
  while (J.nIn < J.xs.length) fb14Relock3Input(J, J.nIn);
  fb14Relock3Run(J); const ok = fb14Relock3Fin(J); slog('fb14RelockFlushed', { turn: 3, ok, ms: Math.round(performance.now() - J.t0) });
}
function fbrlError(e) { slog('fb14RelockWorkerError', { msg: String((e && e.message) || e).slice(0, 160) }); FBRL.ok = false; if (FB14.rlJob) { fb14RlFlush(); if (typeof fb14Plan === 'function') setTimeout(() => fb14Plan(), 0); } }
