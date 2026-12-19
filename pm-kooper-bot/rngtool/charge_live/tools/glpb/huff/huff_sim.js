/* v328: Huff N. Puff's bounce plan, simulated with the verified model (GLB.bounces with the Tuff Puffs): the last Charge's lock (exact: its
 * seed and first coin, the state on its frame 60), D frames to Mario's bounce menu with Huff's turn's x draws somewhere in them (route.x),
 * the menu's coin starts for WAIT seconds (relsim.js's events, +-0.3 frame), the page's relock window (glpb_live.js gbWin: [D + D/48 - 1 +
 * x0 - 4, D + D/24 + 1 + x1 + 4]), its 48 top states, the plan (GLB.table / chances / plan: the earliest frame at the aim from the
 * menu's WAIT s on, else the best in 30 s), the runner's press on it + e (-1 / 0 / 0 / +1). Prints the odds of the kill count and of the
 * fallback, against blind (an A on a random frame).
 * usage: node huff_sim.js normal|risky [TRIALS=200] [WAITS=4,8,15] [AIM=0.9] */
const G = require('../../../gl_bounce.js');
const R0 = (process.argv[2] || 'risky') === 'normal' ? { need: 5, need2: 4, B: 15, x: [8, 26] } : { need: 7, need2: 6, B: 12, x: [135, 137, 139] };
const T = +(process.argv[3] || 200), WAITS = (process.argv[4] || '4,8,15').split(',').map(Number), AIM = +(process.argv[5] || 0.9);
const c = { v: 70, H0: 49, P: 39, B: R0.B, hp: 60, tuff: 0 }, PD = [[-1, 0.25], [0, 0.5], [1, 0.25]];
function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; }; }
const R = rng(328);
function events(o, n, jit) { const E = []; let s = o.s >>> 0, nc = o.nc;
  for (let f = 0; f < n; f++) { if (f === nc) { const r = G.rint(s, 100); s = r[0]; E.push({ f: f + (R() - 0.5) * 2 * jit, d: true, c: 0.9 }); if (r[1] >= 70) E.push({ f: f + 24 + (R() - 0.5) * 2 * jit, d: false, c: 0.9 }); nc = f + (r[1] >= 70 ? 48 : 24); }
    s = G.rint(s, 1)[0]; }
  return E.sort((a, b) => a.f - b.f); }
const out = {}; for (const w of WAITS) out[w] = { n: 0, ok: 0, ok2: 0, p: 0, aimed: 0, blind: 0, blind2: 0, wait: 0 };
for (let t = 0; t < T; t++) {
  // the anchor (a lock's state on its frame 60) and D frames of coin + step to the menu, Huff's x draws at a random frame among them
  const a = { s: (R() * 4294967296) >>> 0, nc: Math.floor(R() * 24) }, D = 400 + Math.floor(R() * 300), x = R0.x[Math.floor(R() * R0.x.length)], fx = Math.floor(R() * D);
  let o = G.idle(a, fx); let s = o.s; for (let i = 0; i < x; i++) s = G.adv(s); o = G.idle({ s, nc: o.nc }, D - fx);     // the true state at the menu's frame 0
  const E0 = events(o, 1800, 0.3);     // the page's frames = the true state's (frame 0 = the menu's)
  for (const w of WAITS) {
    const F = w * 30, E = E0.filter(e => e.f <= F); if (E.filter(e => e.d).length < 3) continue;
    const g0 = Math.floor(E.find(e => e.d).f) - 2, Dg = D + g0, lo = Math.max(0, Dg + Math.floor(Dg / 48) - 1 + R0.x[0] - 4), hi = Dg + Math.ceil(Dg / 24) + 1 + R0.x[R0.x.length - 1] + 4;
    const L = G.relock(a.s, lo, hi, E, null, { keep: 400, sd: 0.5 }); if (!L) continue;
    const S = G.merge(L.states).slice(0, 48), from = Math.max(F + 30, L.g0 + 1), Tb = G.table(S, L.g0, from, 900, c), C = G.chances(S, Tb, R0.need, PD), C2 = G.chances(S, Tb, R0.need2, PD), P = G.plan(C, from, from, AIM);
    const e = [-1, 0, 0, 1][Math.floor(R() * 4)], A = P.A + e;
    const hits = G.bounces(G.idle(o, Math.max(0, A)), 0, c), bA = F + 30 + Math.floor(R() * 60), hb = G.bounces(G.idle(o, bA), 0, c);
    const O = out[w]; O.n++; O.ok += hits >= R0.need; O.ok2 += hits >= R0.need2; O.p += P.p; O.aimed += P.aimed ? 1 : 0; O.blind += hb >= R0.need; O.blind2 += hb >= R0.need2; O.wait += (P.A - from) / 30;
  }
}
for (const w of WAITS) { const O = out[w], f = k => (100 * O[k] / O.n).toFixed(1) + '%';
  console.log((process.argv[2] || 'risky') + ' wait ' + w + ' s (' + O.n + '): x' + R0.need + ' ' + f('ok') + ' (plans said ' + (100 * O.p / O.n).toFixed(1) + '%, ' + f('aimed') + ' at the aim), x' + R0.need2 + '+ ' + f('ok2') + ' · blind x' + R0.need + ' ' + f('blind') + ', x' + R0.need2 + '+ ' + f('blind2') + ' · the press ' + (O.wait / O.n).toFixed(1) + ' s after the plan could start'); }
