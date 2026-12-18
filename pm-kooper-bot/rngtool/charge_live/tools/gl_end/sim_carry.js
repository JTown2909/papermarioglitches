// gl_end: a lock made in an earlier menu (X s of coin, GLB.relock 0..W draws), carried through turns that are a fixed function of the
// inputs (the input reads are +-1 frame: BR branches per kept state, modelled as fresh states except the true one), then Y s of coin in
// the target menu (GLB.rescore on the carried set) and the plan with the press 25/50/25. Target 'pb' (a bounce turn, cfg c, need) or 'cc'
// (a Close Call roll rand_int(100) < 30 on the lever + T0, no AI draw). usage: node sim_carry.js pb|cc CFGJSON NEED X_S Y_S[,..] BR TRIALS
const G = require(require('path').join(__dirname, '..', '..', 'gl_bounce.js'));
const [kind, cj, needS, xS, yS, brS, tS] = process.argv.slice(2);
const c = JSON.parse(cj), need = +needS, X = +xS, Ys = yS.split(',').map(Number), BR = +brS, T = +tS, W = 20000, N = 900, LEAD = 60;
const PD = [[-1, 0.25], [0, 0.5], [1, 0.25]];
function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; }; }
const R = rng(+(process.env.RS || 5));
function events(o, n) { const E = []; let s = o.s >>> 0, nc = o.nc;
  for (let f = 0; f < n; f++) { if (f === nc) { const r = G.rint(s, 100); s = r[0]; E.push({ f: f + (R() - 0.5) * 0.6, d: true, c: 0.9 });
      if (r[1] >= 70) E.push({ f: f + 24 + (R() - 0.5) * 0.6, d: false, c: 0.9 }); nc = f + (r[1] >= 70 ? 48 : 24); } s = G.rint(s, 1)[0]; }
  return E.sort((a, b) => a.f - b.f).filter(e => e.f < n - 2); }
// the outcome of the lever on frame i (from state o at frame 0)
function ccAt(o, K) { const q = G.idle(o, K + (c.T0 || 26)); return G.rint(q.s, 100)[1] < 30 ? 1 : 0; }   // idle() steps coin + step to the roll frame
const rnd = () => ({ s: (R() * 4294967296) >>> 0, nc: Math.floor(R() * 24) });
const res = {}; Ys.forEach(y => res[y] = { real: 0, n: 0, lockTop: 0 });
for (let t = 0; t < T; t++) {
  // 1. the earlier menu's lock
  const anchor = (R() * 4294967296) >>> 0, ntrue = Math.floor(R() * W); let s = anchor; for (let i = 0; i < ntrue; i++) s = G.adv(s);
  const o1 = { s, nc: Math.floor(R() * 24) }, g = 100;
  let S1;
  if (X > 0) { const L = G.relock(anchor, 0, W, events(o1, Math.round(X * 30)).map(e => ({ f: e.f + g, d: e.d, c: e.c })), null, { keep: 400 });
    S1 = L ? G.merge(L.states).slice(0, 48).map(st => { const tr = G.idle(o1, L.g0 - g), qt = G.idle(tr, 8), q = G.idle(st, 8); return { w: st.w, truth: q.s === qt.s && q.nc === qt.nc }; }) : [];
  } else S1 = [];
  // 2. the carry: the true branch of the true state is the truth; every other branch a fresh state
  const truth = rnd(); const cands = [];
  for (const st of S1) for (let b = 0; b < BR; b++) cands.push(Object.assign(st.truth && b === 0 ? { s: truth.s, nc: truth.nc } : rnd(), { pr: Math.log(st.w / BR), w: st.w / BR, n: 0 }));
  if (!S1.some(x => x.truth)) cands.push(Object.assign({}, truth, { pr: Math.log(1e-6), w: 1e-6, n: 0 }));   // the lock was wrong: truth nearly excluded
  const top1 = S1.length ? (S1[0].truth ? 1 : 0) : 0;
  for (const Y of Ys) {
    let S;
    if (Y > 0) { const E = events(truth, Math.round(Y * 30)); const Rr = G.rescore({ pool: cands.map(x => Object.assign({}, x)), g0: 0 }, E, {}); S = Rr.states; }
    else { const z = cands.reduce((a, x) => a + x.w, 0); S = cands.map(x => Object.assign({}, x, { w: x.w / z })); }
    S = S.sort((a, b) => b.w - a.w).slice(0, 200);
    const from = Math.round(Y * 30) + LEAD; let best = null;
    // the table: per state, the outcome on each frame from - 1 .. from + N
    const rows = S.map(st => { const r = new Uint8Array(N + 2); if (kind === 'cc') { let q = G.idle(st, from - 1 + (c.T0 || 26)); for (let i = 0; i < N + 2; i++) { r[i] = G.rint(q.s, 100)[1] < 30 ? 1 : 0; q = G.idle(q, 1); } } return r; });
    if (kind === 'pb') { const Tb = G.table(S, 0, from, N, c); for (let j = 0; j < S.length; j++) for (let i = 0; i < N + 2; i++) rows[j][i] = Tb[j][i] >= need ? 1 : 0; }
    const p = new Float64Array(N); let Wt = 0; S.forEach(x => Wt += x.w);
    S.forEach((st, j) => { for (let i = 0; i < N; i++) for (const [e, q] of PD) if (rows[j][i + 1 + e]) p[i] += st.w / Wt * q; });
    let A = p.findIndex(x => x >= 0.9); if (A < 0) { A = 0; for (let i = 0; i < N; i++) if (p[i] > p[A]) A = i; }
    const tr = new Uint8Array(3); for (let e = -1; e <= 1; e++) { const fr = from + A + e; tr[e + 1] = kind === 'cc' ? ccAt(truth, fr) : (G.bounces(G.idle(truth, fr), 0, c) >= need ? 1 : 0); }
    const real = 0.25 * tr[0] + 0.5 * tr[1] + 0.25 * tr[2];
    res[Y].real += real; res[Y].n++; res[Y].lockTop += top1; res[Y].wait = (res[Y].wait || 0) + A / 30;
  }
}
for (const Y of Ys) { const r = res[Y]; console.log(JSON.stringify({ kind, need, X_s: X, Y_s: Y, BR, n: r.n, real: +(r.real / r.n).toFixed(3), lockTopAtX: +(r.lockTop / r.n).toFixed(2), meanWait_s: +(r.wait / r.n).toFixed(1) })); }
