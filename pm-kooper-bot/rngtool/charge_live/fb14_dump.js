/* v271 (README v271; logging only, no behaviour change): the Final Bowser T1-T4 state list in the log, so a seed-watch run can follow
 * the true lineage through every lock, plan and plan stop (12-12 16:35: T4's first three plans were true misses and were stopped as the
 * states moved; the live list was not in the log).
 *
 * Each state carries a lineage id (S.id, fb14LineId): FNV-1a over its tuple when its lock built it (s, nc, f, l, ph[0], ph[1], rg, st),
 * kept by every copy (fbClone), so the Do Nothing shifts and a slam's guarded copy share their parent's id. An analysis that knows the
 * true state's tuple at its lock (a replay of that lock's capture: f = M + 61) gets its id with window.__fb14.dump.lineId(tuple).
 *
 * A record (log event fb14Dump) is taken on the events in FB14D_EVS. At the event only a copy of each state's weight and its factors is
 * taken (typed arrays, ~0.2 ms for 12000); the encoding runs later, outside a plan's press window (FB14D_QUIET_PRE / POST around its
 * press), a few ms a record; inside that window no copy is taken either, but for a stop (whose plan then has no press). Fields:
 *   turn, tag (the event), t (its time), n (states), nIds (lineage ids alive), sumW (the weighed total), cut (ids under the weigh's cut),
 *   ids: base64 of the alive ids, ascending, as LEB128 deltas; q: one byte each, the id's share of the total, round(-4 log2 share)
 *   (255: under 2^-63.75); at most FB14D_IDS ids, the likeliest (more: the rest counted in nMore / wMore);
 *   rm: ids alive in the previous record of the turn (any share: the true lineage can sit at 1e-5) that are gone or fell 10x or more, as ids / rr (one reason
 *   byte each, FB14D_WHY: which factor fell most since that record), at most FB14D_RM.
 * At most FB14D_TURN records a turn (an attempt's T1-T4), the lock's and the plans' first. window.__fb14Dump = false turns it off. */
const FB14D_EVS = new Set(['fb14Lock', 'fb14Plan', 'beepsStopped', 'beepsCancelled', 'fb14Replan', 'fb14Refine', 'fb14ReplanMoved', 'fb14ReplanNear', 'fb14HitFresh', 'fb14CarryFreshIn', 'fb14CoinWarn', 'fb14NoEdge', 'boltRead']);
const FB14D_RATE = { fb14NoEdge: 2000, boltRead: 1500, beepsCancelled: 300 };     // ms between two records of the same event (a burst of them is one record)
const FB14D_TURN = 24, FB14D_IDS = 3000, FB14D_RM = 1500, FB14D_RMQ = 1e-12, FB14D_QUIET_PRE = 1500, FB14D_QUIET_POST = 1200, FB14D_SLICE = 60;
const FB14D_STOPS = new Set(['beepsStopped', 'beepsCancelled', 'fb14Replan']);
const FB14D_WHY = ['gone', 'err', 'coin', 'missHit', 'attack', 'bolt', 'prior', 'others'];
const FB14D = { q: [], n: {}, last: {}, prev: {}, timer: null, att: 0, lastTurn: null };
function fb14LineId(o) { let h = 2166136261 >>> 0; const mix = x => { h = Math.imul(h ^ (x | 0), 16777619) >>> 0; };
  mix(o.s >>> 0); mix(o.nc | 0); mix(o.f | 0); mix(o.l | 0); mix(o.ph ? o.ph[0] | 0 : 0); mix(o.ph ? o.ph[1] | 0 : 0); mix(o.rg | 0); mix(o.st ? 1 : 0); return h >>> 0; }
function fb14IdAll(turn) { for (const S of FB14.states) if (S.id == null) S.id = fb14LineId(S); }
function fb14DumpTurn() { const s = typeof fb14Step === 'function' && fb14Step(); return s && s.fb14 >= 1 && s.fb14 <= 4 ? s.fb14 : null; }
/* the hook (page_template.html slog): the copy now, the record later */
function fb14DumpHook(ev, data) {
  if (!FB14D_EVS.has(ev) || window.__fb14Dump === false || typeof FB14 !== 'object' || !FB14.on || !FB14.states || !FB14.states.length) return;
  if (ev === 'boltRead' && data && data.clk && data.clk !== 'fb14') return;
  const turn = ev === 'fb14Lock' && data && data.turn ? data.turn : fb14DumpTurn(); if (!turn) return;
  if (!FB14D_STOPS.has(ev) && fb14DumpQuiet(performance.now())) { FB14D.skipped = (FB14D.skipped || 0) + 1; return; }     // nothing at all inside a live plan's press window (a stop has no press left)
  if (FB14D.lastTurn != null && turn < FB14D.lastTurn) FB14D.att++; FB14D.lastTurn = turn;     // (an earlier turn again: a new attempt)
  const key = FB14D.att + ':' + turn, now = performance.now(), lk = key + ev, gap = FB14D_RATE[ev] || 0;
  if (gap && FB14D.last[lk] != null && now - FB14D.last[lk] < gap) return; FB14D.last[lk] = now;
  if ((FB14D.n[key] || 0) >= FB14D_TURN) return; FB14D.n[key] = (FB14D.n[key] || 0) + 1;
  const L = FB14.states, n = L.length, A = new Float64Array(n * 6), I = new Uint32Array(n);
  for (let i = 0; i < n; i++) { const S = L[i]; if (S.id == null) S.id = fb14LineId(S); I[i] = S.id; const o = i * 6;
    A[o] = S.w; A[o + 1] = S.lw == null ? 1 : S.lw; A[o + 2] = S.err || 0; A[o + 3] = S.pc || 0; A[o + 4] = S.pm || 0; A[o + 5] = Math.log(Math.max(1e-300, S.pv == null ? 1 : S.pv)); }     // (the attack factor's log; the bolt factor's in B)
  const B = new Float64Array(n); for (let i = 0; i < n; i++) { const S = L[i]; B[i] = Math.log(Math.max(1e-300, S.pb == null ? 1 : S.pb)); }
  FB14D.q.push({ key, turn, tag: ev, t: Math.round(now), A, B, I, n, plan: data && data.target != null ? data.target : data && data.from != null ? data.from : undefined });
  fb14DumpKick();
}
function fb14DumpQuiet(now) { const P = typeof st === 'object' && st ? st.plan : null; return !!(P && P.tPress && !P.stopped && now > P.tPress - FB14D_QUIET_PRE && now < P.tPress + FB14D_QUIET_POST); }
function fb14DumpKick() { if (FB14D.timer == null && FB14D.q.length) FB14D.timer = setTimeout(fb14DumpRun, FB14D_SLICE); }
function fb14DumpRun() {
  FB14D.timer = null; if (!FB14D.q.length) return;
  if (!window.__fb14DumpNow && fb14DumpQuiet(performance.now())) { fb14DumpKick(); return; }
  const R = FB14D.q.shift(); try { slog('fb14Dump', fb14DumpEncode(R)); } catch (e) { slog('fb14DumpError', { msg: String(e).slice(0, 160) }); }
  fb14DumpKick();
}
function fb14DumpEncode(R) {
  // per lineage id: the summed weight and the factors of its heaviest copy
  const by = new Map(), n = R.n, A = R.A; let sumW = 0, mx = 0;
  for (let i = 0; i < n; i++) { const o = i * 6, err = A[o + 2]; if (err > FB_MAXERR) continue; const v = A[o] * A[o + 1]; if (v > mx) mx = v; }
  let cut = 0;
  for (let i = 0; i < n; i++) { const o = i * 6, id = R.I[i], err = A[o + 2], v = err > FB_MAXERR ? 0 : A[o] * A[o + 1], kept = v > 0 && v >= mx * ZW_CUT;
    let e = by.get(id); if (!e) { e = { w: 0, top: -1, i: i, err, kept: false }; by.set(id, e); }
    if (kept) { e.w += v; sumW += v; e.kept = true; } if (v > e.top) { e.top = v; e.i = i; e.err = err; } }
  const all = [...by.entries()], alive = all.filter(([, e]) => e.kept); cut = all.length - alive.length;
  alive.sort((x, y) => y[1].w - x[1].w); const shown = alive.slice(0, FB14D_IDS), more = alive.slice(FB14D_IDS);
  shown.sort((x, y) => x[0] - y[0]);
  const qOf = w => { const s = w / (sumW || 1); return s <= 0 ? 255 : Math.min(255, Math.max(0, Math.round(-4 * Math.log2(s)))); };
  const rec = { turn: R.turn, tag: R.tag, t: R.t, n, nIds: alive.length, sumW: +sumW.toPrecision(4), cut, plan: R.plan,
    ids: fb14B64(fb14Leb(shown.map(x => x[0]))), q: fb14B64(Uint8Array.from(shown.map(x => qOf(x[1].w)))) };
  if (more.length) { rec.nMore = more.length; rec.wMore = +(more.reduce((a, x) => a + x[1].w, 0) / (sumW || 1)).toPrecision(3); }
  // which states the evidence took out since the turn's previous record, and the factor that fell most
  const P = FB14D.prev[R.key], cur = new Map(); for (const [id, e] of all) { const o = e.i * 6; cur.set(id, { s: sumW ? e.w / sumW : 0, err: e.err, pc: A[o + 3], pm: A[o + 4], pv: A[o + 5], pb: R.B[e.i], w: A[o] }); }
  if (P) { const rm = [];
    for (const [id, p] of P.m) { if (p.s < FB14D_RMQ) continue; const c = cur.get(id); if (c && c.s >= p.s / 10) continue;
      let why = 0; if (c) { if (c.err > FB_MAXERR && p.err <= FB_MAXERR) why = 1; else { const d = [[2, c.pc - p.pc], [3, (p.pm - c.pm) * 4.6], [4, c.pv - p.pv], [5, c.pb - p.pb], [6, Math.log(Math.max(1e-300, c.w)) - Math.log(Math.max(1e-300, p.w))]]; d.sort((a, b) => a[1] - b[1]); why = d[0][1] < -0.7 ? d[0][0] : 7; } }
      rm.push([id, why]); }
    rm.sort((x, y) => x[0] - y[0]); if (rm.length > FB14D_RM) { rec.rmMore = rm.length - FB14D_RM; rm.length = FB14D_RM; }
    if (rm.length) { rec.rm = fb14B64(fb14Leb(rm.map(x => x[0]))); rec.rr = fb14B64(Uint8Array.from(rm.map(x => x[1]))); rec.rmN = rm.length;
      const tally = {}; for (const [, w] of rm) tally[FB14D_WHY[w]] = (tally[FB14D_WHY[w]] || 0) + 1; rec.rmWhy = tally; }
    rec.since = P.tag + '@' + P.t; }
  FB14D.prev[R.key] = { m: cur, tag: R.tag, t: R.t };
  return rec;
}
function fb14Leb(ids) { const out = []; let prev = 0; for (const id of ids) { let d = (id - prev) >>> 0; prev = id; while (d >= 128) { out.push((d & 127) | 128); d = Math.floor(d / 128); } out.push(d); } return Uint8Array.from(out); }
function fb14B64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); }
/* reading a record back (tests, analysis): { ids: [...], share: Map id -> share, rm: [[id, why], ...] } */
function fb14DumpDecode(rec) {
  const u = b => Uint8Array.from(atob(b || ''), c => c.charCodeAt(0)), leb = b => { const a = u(b), out = []; let v = 0, k = 1, prev = 0; for (const x of a) { v += (x & 127) * k; if (x & 128) k *= 128; else { prev = (prev + v) >>> 0; out.push(prev); v = 0; k = 1; } } return out; };
  const ids = leb(rec.ids), q = u(rec.q), share = new Map(); ids.forEach((id, i) => share.set(id, q[i] === 255 ? 0 : Math.pow(2, -q[i] / 4)));
  const rm = rec.rm ? leb(rec.rm).map((id, i) => [id, FB14D_WHY[u(rec.rr)[i]]]) : [];
  return { ids, share, rm };
}
if (typeof window === 'object' && window.__fb14) window.__fb14.dump = { lineId: fb14LineId, decode: fb14DumpDecode, D: FB14D, EVS: FB14D_EVS, run: () => { while (FB14D.q.length) { const R = FB14D.q.shift(); slog('fb14Dump', fb14DumpEncode(R)); } } };
