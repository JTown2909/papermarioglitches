/* v129: Final Bowser's plan shares in a worker (fb14_live.js fb14Share). The worker gets the model's own functions (their source
 * text: fbStep and what it calls) and constants, and runs fb14ShareSync on plain copies of the sampled states. A live plan
 * (fbsBegin .. fbsEnd) records each share it lacks; fbsEnd sends them in one job and the plan stops ("Planning ...");
 * the answer fills the cache and the plan is made again (the same states and frames: every share is a hit). A share is
 * keyed by its states (each one's fixed draw fb14U, its weight, its frame), the turn, the kind and the Cloud Nine box's
 * frame; a cached share answers any frames inside its own. window.__fbsSync: no worker. */
const FBS_STALE = 3000, FBS_FRESH = 600, FBS_PAD = 60, FBS_WAIT = 4000;
const FBS = { w: null, ok: null, seq: 0, live: false, want: [], cache: [], pend: new Set(), t0: 0 };
function fbsSrc() {
  const fns = [fbRi, fbEv, fbVars, fbStep, fbRun, fbClone, fbNew, fbInputEv, fbSkipEv, fb14ShareSync];
  return 'let FBV = 0; const FB_RID = new Float64Array(1011);\nconst fbAdv = ' + fbAdv.toString() + ';\nconst mod20 = ' + mod20.toString() + ';\n'
    + 'const FB14_DELTA = ' + JSON.stringify(FB14_DELTA) + ', FB14_AIAFTER = ' + JSON.stringify(FB14_AIAFTER) + ', FB14_JELLY = ' + JSON.stringify(FB14_JELLY) + ', FB14_SKIP = ' + JSON.stringify(FB14_SKIP) + ', FB14_PBTH = ' + JSON.stringify(FB14_PBTH) + ', FB14_PBTH1 = ' + JSON.stringify(FB14_PBTH1) + ', FB14_P1X = ' + JSON.stringify(FB14_P1X) + ', FB14_SLAMGUARD = ' + FB14_SLAMGUARD + ';\n'
    + 'const FB14_WAVE_POST = ' + JSON.stringify(FB14_WAVE_POST) + ', FB14_WAVE_POST_B = ' + JSON.stringify(FB14_WAVE_POST_B) + ';\nconst FB14_REVIVE_SP = ' + JSON.stringify(FB14_REVIVE_SP) + ';\nlet FB14 = { box: null };\n'
    + 'const FB14_SHROOMS = ' + FB14_SHROOMS + ';\nconst fbShroomLeft = ' + fbShroomLeft.toString() + ';\nconst fbShroomUse = ' + fbShroomUse.toString() + ';\n'     // v152 (console 11-25 16:55: v149's Life Shroom helpers were not in the worker: "fbShroomLeft is not defined", every share job after a hit died)
    + fns.map(f => f.toString()).join('\n')
    + '\nonmessage = e => { const d = e.data; FB14 = { box: d.boxP != null ? { P: d.boxP } : null }; const out = d.jobs.map(j => { const r = fb14ShareSync(j.L, j.a, j.b, d.turn, j.kind); if (j.k != null && j.k !== 1) for (let i = 0; i < r.length; i++) r[i] *= j.k; return r; }); postMessage({ id: d.id, part: d.part, out }, out.map(x => x.buffer)); };';
}
function fbsOn() {
  if (window.__fbsSync || typeof Worker === 'undefined') return false;
  if (FBS.ok === false) return false;
  if (!FBS.w) { try { FBS.ws = []; const src = URL.createObjectURL(new Blob([fbsSrc()], { type: 'text/javascript' }));
    for (let k = 0; k < FBS_NW(); k++) { const w = new Worker(src); w.onmessage = fbsDone; w.onerror = e => { slog('fbsWorkerError', { msg: String(e.message || e).slice(0, 160) }); FBS.ok = false; FBS.w = null; }; FBS.ws.push(w); }
    FBS.w = FBS.ws[0]; FBS.ok = true; } catch (e) { FBS.ok = false; return false; } }
  return true;
}
// v310: a state's copy for a queued round (a sampled wrapper keeps its own weight and its draw u)
function fbsSnap(S) { const C = fbClone(S); C.w = S.w; C.lw = S.lw; C.u = fb14U(S.base || S); return C; }
// v310: the frame a share over a.. needs a state at (fb14ShareSync's first run); a state already past it reads 0 on every frame
const fbsLead = kind => (kind === 'cn' ? 200 : kind === 'skip' ? FB14_SKIP.ai - 1 : 0);
function fbsPast(L, a, kind) { let n = 0; for (const S of L) if (S.f > a - S.l + fbsLead(kind)) n++; return n; }
const fbsBoxP = () => (FB14.box && FB14.box.P != null ? FB14.box.P : null);
function fbsKey(L, turn, kind) {
  let h = 2166136261 >>> 0; const mix = x => { h = Math.imul(h ^ (x >>> 0), 16777619) >>> 0; };
  for (const S of L) { mix(Math.round(fb14U(S.base || S) * 1e6)); mix(Math.round(S.w * (S.lw == null ? 1 : S.lw) * 1e6) | 0); mix(S.f | 0); mix(S.l | 0); }
  return turn + ':' + kind + ':' + L.length + ':' + h + ':' + fbsBoxP();
}
// the same states (seeds, frames, lags) whatever their weights: what a stale share must share (v129: a share of another lock's
// states with the same count stood in for a new lock's, test_console_1107)
function fbsIds(L) { let h = 2166136261 >>> 0; const mix = x => { h = Math.imul(h ^ (x >>> 0), 16777619) >>> 0; }; for (const S of L) { const B = S.base || S; mix(B.s); mix(B.nc | 0); mix(S.f | 0); mix(S.l | 0); } return h; }
// a plan of this turn waits on a job (sent or queued) for at most FBS_WAIT ms
function fbsWaiting(turn) { const now = performance.now(); if (FBS.next && FBS.next.hard && FBS.next.turn === turn && now - FBS.next.t < FBS_WAIT) return true;
  return Object.values(FBS.jobs || {}).some(J => J.hard && J.turn === turn && now - J.t0 < FBS_WAIT); }
function fbsBegin() { FBS.live = true; FBS.want = []; }
// a cached share for these states over a..b (a slice of a wider one), else null; on a live plan the miss is recorded (zeros
// stand in until the worker answers: fbsEnd stops the plan before anything is scheduled)
function fbsLookup(L, a, b, turn, kind) {
  if (!FBS.cache.length && !FBS.live) return null;
  const key = fbsKey(L, turn, kind), c = FBS.cache.find(e => e.key === key && e.a <= a && e.b >= b);
  if (c) return c.sh.slice(a - c.a, b - c.a + 1);
  // v131 (log 15:27, T4 with 24000 states: no plan in 12 s, the worker's answers 0.9 s rising to 4.4 s): the states' weights move
  // with every shine, and with that many states the sample moves too, so an answer for the exact states never came back in time.
  // An answer for the same lock (fbsGen), turn, kind and frames stands in (newest first): under FBS_STALE ms old, or any age
  // while a fresher one is being worked out; the fresh one is still asked for (soft: the plan does not wait on it)
  const g = fbsGen(), now = performance.now(), o = FBS.cache.filter(e => e.gen === g && e.turn === turn && e.kind === kind && e.a <= a && e.b >= b && (now - e.t < FBS_STALE || FBS.pend.size || (!FBS.live && FBS.ok === true && FBS.w))).pop();     /* v200: off a live plan (the anchor, the broad check, the evidence log) any age of this lock's: never the page thread's own share (18:57: 150-300 ms stalls after fb14Plan) */
  if (o) { FBS.stale = (FBS.stale || 0) + 1; if (FBS.live && now - o.t > FBS_FRESH) fbsWant(key, a, b, kind, L, true); return o.sh.slice(a - o.a, b - o.a + 1); }
  // v199: an answer of this lock / turn / kind that covers the window's start and FBS_PART of it stands in too (the frames past its end
  // read 0 until the fresh one, asked for soft, is in): a plan from the frames it has instead of none while the worker catches up
  const o2 = FBS.cache.filter(e => e.gen === g && e.turn === turn && e.kind === kind && e.a <= a && e.b >= a + FBS_PART * (b - a) && now - e.t < 2 * FBS_STALE).pop();
  // v339 (console 12-21 17:01 T1: "RangeError: offset is out of bounds" here, the plan's tick thrown out): an answer that covers the start and
  // runs past b too is copied only up to b (it was copied to its own end, longer than the window). window.__fbsPartOld: v338
  if (o2) { FBS.part = (FBS.part || 0) + 1; if (FBS.live) fbsWant(key, a, b, kind, L, true); const r = new Float64Array(Math.max(0, b - a + 1)); r.set(o2.sh.slice(a - o2.a, (window.__fbsPartOld ? o2.b : Math.min(o2.b, b)) - o2.a + 1)); return r; }
  if (!FBS.live) return null;
  fbsWant(key, a, b, kind, L, false);
  return new Float64Array(Math.max(0, b - a + 1));
}
// the lock the states belong to: a share of another lock's states never stands in (test_console_1107)
const fbsGen = () => (typeof FB14 === 'object' && FB14 ? FB14.lockN + '/' + (FB14.relock || 0) + '/' + FB14.t0 : '');
// asked-for frames run FBS_PAD past the plan's (the plan's window moves on with the clock: the next ticks' fall inside it)
// v199 (console 11-30 18:57 T4: 12000 states after a fresh relock, each job 2.7-2.8 s = 165 frames, past the 60-frame pad: every
// answer came back short of the plan's moved window, the plan asked again and waited again; no plan for 7.5 s): the pad covers
// the last job's own time (and a margin), FBS_PAD at least, FBS_PADMAX at most
const FBS_PADMAX = 180, FBS_PART = 0.5;
function fbsPad() { const ms = FBS.lastMs || 0; return Math.min(FBS_PADMAX, Math.max(FBS_PAD, Math.ceil(1.4 * ms / 33.4) + 30)); }
function fbsWant(key, a, b, kind, L, soft) { if (!FBS.want.some(w => w.key === key && w.a === a && w.b === b)) FBS.want.push({ key, a, b, bx: b + fbsPad(), kind, L, ids: fbsIds(L), soft }); }
function fbsEnd(turn) {
  FBS.live = false; const W = FBS.want.filter(w => !FBS.pend.has(w.key + ':' + w.a + ':' + w.b)); FBS.want = [];
  const hard = W.some(w => !w.soft);
  if (!W.length) return FBS.pend.size > 0 && !FBS.softOnly;
  // v131: one job at a time (the 15:27 log's queue grew answer by answer); the newest round waits for the one being worked out
  // v310 (console 12-17 16:35 T2: a round queued here was sent by fbsDone 0.9 s later on the live states, which had stepped ~27 frames
  // past the round's first frame meanwhile; fb14ShareSync cannot run a state back, so every frame's AI fell before the state's own
  // frame and the whole answer came back 0. That answer then stood in (fbsLookup's stale share) for 1.5 s: "No edge" at 0.059 on
  // every frame, the beeps cancelled, 1.8 s before the press): a queued round keeps copies of the states as they were when asked
  if (FBS.jobs && Object.keys(FBS.jobs).length) { if (!window.__fbsNoSnap) for (const w of W) w.L = w.L.map(S => fbsSnap(S)); FBS.next = { W, turn, hard, t: performance.now() }; return hard; }
  return fbsSend(W, turn, hard);
}
/* v204 (test_v131 on a busy machine: 24000 states, the first plan 3.5 s, all of it one worker's job): a job is split across
 * FBS_NW workers (one per spare core, at most 4), each scoring a slice of the states; each slice's share is scaled by its part of
 * the states' weight and the slices are added up when the last one is in */
// v206: at most 2, and 2 cores left free (v204's up to 4 gained ~nothing on the jobs measured and competes with the capture, the game and the audio thread)
const FBS_NW = () => Math.max(1, Math.min(2, ((typeof navigator === 'object' && navigator.hardwareConcurrency) || 2) - 2));
function fbsSend(W, turn, hard) {
  // v310: a share whose states already ran past its first frame would come back 0 on every frame (and stand in as a stale share): not sent
  if (!window.__fbsNoSnap) { const bad = W.filter(w => fbsPast(w.L, w.a, w.kind) > 0); if (bad.length) { slog('fbsPastStates', { turn, n: bad.length, a: bad[0].a, past: fbsPast(bad[0].L, bad[0].a, bad[0].kind), of: bad[0].L.length }); W = W.filter(w => !bad.includes(w)); if (!W.length) return hard; hard = W.some(w => !w.soft) || hard; } }
  const id = ++FBS.seq, nw = (FBS.ws && FBS.ws.length) || 1;
  const parts = Array.from({ length: nw }, () => []);
  for (const w of W) {
    const tot = w.L.reduce((x, S) => x + S.w * S.lw, 0) || 1, n = w.L.length, k = n >= 2000 ? nw : 1;
    for (let i = 0; i < k; i++) { const Ls = w.L.slice(Math.floor(i * n / k), Math.floor((i + 1) * n / k)); const t = Ls.reduce((x, S) => x + S.w * S.lw, 0);
      parts[i].push({ a: w.a, b: w.bx, kind: w.kind, k: k === 1 ? 1 : t / tot, L: Ls.map(S => fbClone(S)), wi: W.indexOf(w) }); }
  }
  const used = parts.map((P, i) => i).filter(i => parts[i].length);
  W.forEach(w => FBS.pend.add(w.key + ':' + w.a + ':' + w.b)); FBS.jobs = FBS.jobs || {}; FBS.jobs[id] = { W, t0: performance.now(), turn, gen: fbsGen(), hard, left: used.length, parts: used.map(i => parts[i]), out: W.map(() => null) }; FBS.softOnly = !hard;
  try { used.forEach((i, j) => (FBS.ws ? FBS.ws[i] : FBS.w).postMessage({ id, part: j, turn, boxP: fbsBoxP(), jobs: parts[i].map(({ wi, ...x }) => x) })); } catch (e) { slog('fbsPostError', { msg: String(e).slice(0, 120) }); FBS.ok = false; W.forEach(w => FBS.pend.delete(w.key + ':' + w.a + ':' + w.b)); delete FBS.jobs[id]; return false; }
  return hard;
}
function fbsDone(e) {
  const d = e.data, J = FBS.jobs && FBS.jobs[d.id]; if (!J) return;
  const P = J.parts ? J.parts[d.part || 0] : null;
  if (P) { P.forEach((q, i) => { const r = d.out[i], o = J.out[q.wi]; if (!o) J.out[q.wi] = r; else for (let x = 0; x < o.length; x++) o[x] += r[x]; }); if (--J.left > 0) return; }
  const out = P ? J.out : d.out; delete FBS.jobs[d.id];
  J.W.forEach((w, i) => { FBS.pend.delete(w.key + ':' + w.a + ':' + w.b); FBS.cache.push({ key: w.key, a: w.a, b: w.bx, sh: out[i], turn: J.turn, kind: w.kind, n: w.L.length, ids: w.ids, gen: J.gen, t: performance.now() }); });
  while (FBS.cache.length > 12) FBS.cache.shift();
  FBS.lastMs = performance.now() - J.t0; slog('fbsShares', { turn: J.turn, jobs: J.W.length, ms: Math.round(FBS.lastMs), pad: fbsPad() });
  const N = FBS.next; FBS.next = null;
  if (N && N.turn === J.turn) { const W = N.W.filter(w => !FBS.pend.has(w.key + ':' + w.a + ':' + w.b) && !FBS.cache.some(c => c.key === w.key && c.a <= w.a && c.b >= w.b)); if (W.length) fbsSend(W, N.turn, N.hard); }
  // v131 (log 15:31, T2: an answer every 100 ms for 7 s, each one a whole plan on the page's thread, the coin's shines lost in the
  // dropped pictures, every state then ruled out): only a plan that waits on the worker is made again here; a fresher answer
  // the plan did not wait for is picked up by the plan's own next tick
  if (J.hard && !FBS.pend.size) { if (typeof fb14Plan === 'function') { try { if (!fb14Plan()) { if (typeof makePlan === 'function') makePlan(); } else { fb14Show(); render(); } } catch (err) { slog('fbsReplanError', { msg: String(err).slice(0, 160) }); } } }
}
