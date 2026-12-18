// stdin { anchor, W, events, c, need, from, pace? } -> T5's plan (relock + Power Bounce) and the bomb's closing frames (quick / sure)
const G = require(process.env.GLB || require('path').join(__dirname, '..', '..', 'gl_bounce.js'));
const PD = [[-1, 0.25], [0, 0.5], [1, 0.25]];
let inp = ''; process.stdin.on('data', d => inp += d); process.stdin.on('end', () => { const q = JSON.parse(inp);
  const R = G.relock(q.anchor >>> 0, 0, q.W, q.events, null, { keep: 400 }), S = G.merge(R.states).slice(0, 48);
  const T = G.table(S, R.g0, q.from, 600, q.c), C = G.chances(S, T, q.need, PD), P = G.plan(C, q.from, q.from, 0.9);
  const S24 = G.merge(R.states).slice(0, 24), quick = G.ggPlan(S24, R.g0, P.A, q.c, PD, { aim: 0.99, w: 30 }), sure = G.ggPlan(S24, R.g0, P.A, q.c, PD, { aim: 0.85, w: 300 });
  console.log(JSON.stringify({ A: P.A, p: P.p, top: S[0].w, quick: { c: quick.c, p: quick.p, cmin: quick.cmin }, sure: { c: sure.c, p: sure.p, cmin: sure.cmin } })); });
