// gl_end: the v312 lock + plan on model games (no emulator): a random true state in the menu, its coin's spin starts for IDLE frames
// (timing jitter JIT), GLB.relock from an anchor 0..W draws back, merge, the plan (aim, HORIZON 900 frames from IDLE + LEAD, the page's
// press spread 25/50/25), then the truth: the true state's hits on the planned frame and its neighbours.
// usage: node sim_lock.js CFGJSON NEED IDLE_S[,IDLE_S...] TRIALS [W] [AIM]  -> per idle: real chance (spread), exact-press chance, page's p,
// wait (s) from the earliest frame, blind P(hits >= need) per frame, the oracle's best p with the spread
const G = require(require('path').join(__dirname, '..', '..', 'gl_bounce.js'));
const c = JSON.parse(process.argv[2]), need = +process.argv[3], idles = process.argv[4].split(',').map(Number), T = +process.argv[5];
const W = +(process.argv[6] || 20000), AIM = +(process.argv[7] || 0.9), JIT = 0.3, LEAD = 60, N = 900;
const PD = [[-1, 0.25], [0, 0.5], [1, 0.25]];
function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; }; }
const R = rng(+(process.env.RS || 11));
function events(o, n) { const E = []; let s = o.s >>> 0, nc = o.nc;
  for (let f = 0; f < n; f++) { if (f === nc) { const r = G.rint(s, 100); s = r[0]; E.push({ f: f + (R() - 0.5) * 2 * JIT, d: true, c: 0.9 });
      if (r[1] >= 70) E.push({ f: f + 24 + (R() - 0.5) * 2 * JIT, d: false, c: 0.9 }); nc = f + (r[1] >= 70 ? 48 : 24); } s = G.rint(s, 1)[0]; }
  return E.sort((a, b) => a.f - b.f).filter(e => e.f < n - 2); }
const out = {};
for (const sec of idles) out[sec] = { real: 0, exact: 0, p: 0, wait: [], aimed: 0, oracle: 0, blind: 0, n: 0 };
for (let t = 0; t < T; t++) {
  const anchor = (R() * 4294967296) >>> 0, ntrue = Math.floor(R() * W); let s = anchor; for (let i = 0; i < ntrue; i++) s = G.adv(s);
  const o = { s, nc: Math.floor(R() * 24) }, g = 100;
  for (const sec of idles) {
    const IDLE = Math.round(sec * 30), E = events(o, IDLE).map(e => ({ f: e.f + g, d: e.d, c: e.c }));
    const L = G.relock(anchor, 0, W, E, null, { keep: 400 }); if (!L) continue;
    const S = G.merge(L.states).slice(0, 48), from = g + IDLE + LEAD;
    const Tb = G.table(S, L.g0, from, N, c), C = G.chances(S, Tb, need, PD), P = G.plan(C, from, from, AIM);
    const tr = G.idle(o, L.g0 - g), tT = G.table([Object.assign({ w: 1 }, tr)], L.g0, from, N, c)[0];
    const hitAt = A => tT[A - from + 1];
    const r = out[sec]; r.n++;
    let real = 0; for (const [e, q] of PD) if (hitAt(P.A + e) >= need) real += q;
    r.real += real; r.exact += hitAt(P.A) >= need ? 1 : 0; r.p += P.p; r.wait.push(P.wait / 30); if (P.aimed) r.aimed++;
    let best = 0, nb = 0; for (let i = 1; i <= N; i++) { let p = 0; for (const [e, q] of PD) if (tT[i + e] >= need) p += q; if (p > best) best = p; if (tT[i] >= need) nb++; }
    r.oracle += best; r.blind += nb / N;
  }
}
for (const sec of idles) { const r = out[sec], w = r.wait.sort((a, b) => a - b);
  console.log(JSON.stringify({ need, idle_s: sec, n: r.n, real: +(r.real / r.n).toFixed(3), exactPress: +(r.exact / r.n).toFixed(3), pagep: +(r.p / r.n).toFixed(3),
    aimed: r.aimed + '/' + r.n, medianWait_s: +w[w.length >> 1].toFixed(1), oracleSpread: +(r.oracle / r.n).toFixed(3), blindPerFrame: +(r.blind / r.n).toFixed(4) })); }
