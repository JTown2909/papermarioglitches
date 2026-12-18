// stdin: { anchor, W, events [{f,d,c}], kind, c, need, from, N } -> stdout: { A, p, pp, aimed, top, n, g0, truthN }
const G = require(process.env.GLB || require('path').join(__dirname, '..', '..', 'gl_bounce.js'));
let inp = ''; process.stdin.on('data', d => inp += d); process.stdin.on('end', () => {
  const q = JSON.parse(inp), t0 = Date.now();
  const R = G.relock(q.anchor >>> 0, 0, q.W, q.events, q.kind, { keep: 400 }); if (!R) { console.log(JSON.stringify({ fail: 'no relock' })); return; }
  const S = G.merge(R.states).slice(0, 48), c = q.c;
  const T = G.table(S, R.g0, q.from, q.N, c), PD = [[-1, 0.25], [0, 0.5], [1, 0.25]], C = G.chances(S, T, q.need, PD), P = G.plan(C, q.from, q.from, q.aim || 0.9);
  console.log(JSON.stringify(Object.assign(P, { top: S[0].w, nS: S.length, g0: R.g0, ms: Date.now() - t0, topN: S[0].n, best: R.best })));
});
