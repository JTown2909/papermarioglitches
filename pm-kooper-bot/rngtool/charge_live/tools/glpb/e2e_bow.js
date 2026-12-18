// stdin { mode: 't2' | 't3', ... } -> the T2 plan and the carried T3 candidates / the T3 plan from them
const G = require(process.env.GLB || require('path').join(__dirname, '..', '..', 'gl_bounce.js'));
const PD = [[-1, 0.25], [0, 0.5], [1, 0.25]];
let inp = ''; process.stdin.on('data', d => inp += d); process.stdin.on('end', () => { const q = JSON.parse(inp), t0 = Date.now();
  if (q.mode === 't2') {
    const R = G.relock(q.anchor >>> 0, 0, q.W, q.events, null, { keep: 400 }), S = G.merge(R.states).slice(0, 48);
    const T = G.table(S, R.g0, q.from, 900, q.c2), C = G.chances(S, T, q.need2, PD), P = G.plan(C, q.from, q.from, 0.9);
    const SA = G.merge(R.states), cands = []; for (const o of SA) for (const [e, w] of PD) { const r = G.lpCarry(G.idle(o, 0), P.A + e - R.g0, q.c2); if (r && r.kill) cands.push({ s: r.s, nc: r.nc, w: o.w * w, at: R.g0 + r.f, e }); }
    console.log(JSON.stringify({ A: P.A, p: P.p, top: S[0].w, cands, ms: Date.now() - t0 }));
  } else {
    const W = G.carryWeigh(q.cands, q.events), S = W.states.filter(x => x.w > 1e-4).slice(0, 48);
    const T = G.table(S, W.g0, q.from, 900, q.c3), C = G.chances(S, T, q.need3, PD), P = G.plan(C, q.from, q.from, q.aim || 0.9);
    const C6 = G.chances(S, T, 6, PD);
    console.log(JSON.stringify({ A: P.A, p: P.p, pp: P.pp, p6: C6.p[P.A - q.from], top: S[0].w, nS: S.length, best: W.best, wait: P.wait, ms: Date.now() - t0 }));
  } });
