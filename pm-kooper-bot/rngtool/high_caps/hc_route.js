/* High Caps "Route test" mode (high_caps/README.md, "Route test and Max modes"): the shortest time that still gets the bounce damage
 * the route needs. Loaded by the High Caps page after hc_max.js (build_page.py appends it); node tests load it as a module.
 *
 * Every bounce turn has a need K (bounces = damage with Normal Boots' 1 per hit; the runner's "Bounces needed", or derived: the kill
 * from Enemy HP left and first-hit damage, or, for Lakilester in route mode, the per-turn target below). The plan is then
 *   1. the SOONEST frame (from now + the reaction lead) whose chance of K+ with the learned press spread reaches Best chance,
 *      looking up to the Look ahead setting (short: a few seconds);
 *   2. if none, the frame with the least expected time up to 60 s: wait + (1 - P(K+)) x the cost of an extra turn (Settings:
 *      Extra turn (s), the enemy's and the partner's turn and the menus, default 15 s).
 * Lakilester's multi-turn route (laki_route.js's route text): lakiRouteDP picks each bounce turn's K to minimise the expected time to
 * the kill (the waits for K at Best chance from LAKI_WAIT, the bounce counts that come with them, an extra turn for every turn that
 * runs, and extra turns after the route's end if he still stands), and gives P(down by the route's last turn).
 * LAKI_WAIT[K][edge] = [mean wait (s) to the first frame with P(K+) >= edge under the press spread (sd 0.96: 7/23/38/27/5% on -2..+2),
 * share of states with such a frame within 60 s, the bounce-count distribution on that frame with the spread (index = bounces)],
 * from 600 random states of laki_model (1 damage a hit, no HP limit); only entries reached by 90%+ of states are kept. */
(function (G) {
  'use strict';
  const LAKI_WAIT = {"4":{"0.3":[0,1,[0,0,0,0,0.168,0.294,0.281,0.165,0.069,0.02,0.003,0.001,0,0,0,0,0,0,0,0]],"0.4":[0,1,[0,0,0,0,0.168,0.294,0.281,0.165,0.069,0.02,0.003,0.001,0,0,0,0,0,0,0,0]],"0.5":[0,1,[0,0,0,0,0.168,0.294,0.281,0.165,0.069,0.02,0.003,0.001,0,0,0,0,0,0,0,0]],"0.6":[0,1,[0,0,0,0,0.168,0.294,0.281,0.165,0.069,0.02,0.003,0.001,0,0,0,0,0,0,0,0]],"0.7":[0,1,[0,0,0,0,0.168,0.294,0.281,0.165,0.069,0.02,0.003,0.001,0,0,0,0,0,0,0,0]],"0.8":[0,1,[0,0,0,0,0.168,0.294,0.281,0.165,0.069,0.02,0.003,0.001,0,0,0,0,0,0,0,0]]},"5":{"0.3":[0,1,[0,0,0,0,0.166,0.295,0.281,0.165,0.069,0.02,0.003,0.001,0,0,0,0,0,0,0,0]],"0.4":[0,1,[0,0,0,0,0.146,0.306,0.284,0.169,0.07,0.02,0.004,0.001,0,0,0,0,0,0,0,0]],"0.5":[0,1,[0,0,0,0,0.145,0.306,0.285,0.169,0.07,0.02,0.004,0.001,0,0,0,0,0,0,0,0]],"0.6":[0.01,1,[0,0,0,0,0.133,0.311,0.287,0.171,0.073,0.021,0.004,0.001,0,0,0,0,0,0,0,0]],"0.7":[0.02,1,[0,0,0,0,0.117,0.316,0.295,0.17,0.075,0.022,0.004,0.001,0,0,0,0,0,0,0,0]],"0.8":[0.05,1,[0,0,0,0,0.042,0.345,0.322,0.185,0.078,0.022,0.006,0.001,0,0,0,0,0,0,0,0]]},"6":{"0.3":[0.01,1,[0,0,0,0,0.15,0.27,0.308,0.172,0.075,0.021,0.004,0.001,0,0,0,0,0,0,0,0]],"0.4":[0.05,1,[0,0,0,0,0.117,0.215,0.359,0.193,0.086,0.024,0.005,0.001,0,0,0,0,0,0,0,0]],"0.5":[0.05,1,[0,0,0,0,0.111,0.204,0.361,0.201,0.091,0.026,0.006,0.001,0,0,0,0,0,0,0,0]],"0.6":[0.08,1,[0,0,0,0,0.092,0.172,0.381,0.216,0.104,0.028,0.006,0.001,0,0,0,0,0,0,0,0]],"0.7":[0.16,1,[0,0,0,0,0.083,0.153,0.398,0.224,0.106,0.029,0.005,0.001,0,0,0,0,0,0,0,0]],"0.8":[0.29,1,[0,0,0,0,0.028,0.059,0.492,0.264,0.119,0.031,0.008,0,0,0,0,0,0,0,0,0]]},"7":{"0.3":[0.09,1,[0,0,0,0,0.127,0.217,0.227,0.269,0.121,0.031,0.007,0.001,0,0,0,0,0,0,0,0]],"0.4":[0.31,1,[0,0,0,0,0.091,0.174,0.157,0.358,0.156,0.052,0.01,0.002,0,0,0,0,0,0,0,0]],"0.5":[0.33,1,[0,0,0,0,0.084,0.162,0.144,0.374,0.168,0.054,0.013,0.002,0,0,0,0,0,0,0,0]],"0.6":[0.55,1,[0,0,0,0,0.069,0.136,0.113,0.434,0.181,0.052,0.014,0.001,0,0,0,0,0,0,0,0]],"0.7":[1.51,1,[0,0,0,0,0.059,0.118,0.099,0.456,0.201,0.051,0.013,0.002,0.001,0,0,0,0,0,0,0]],"0.8":[2.44,1,[0,0,0,0,0.023,0.044,0.04,0.567,0.247,0.061,0.017,0.003,0,0,0,0,0,0,0,0]]},"8":{"0.3":[0.33,1,[0,0,0,0,0.111,0.196,0.191,0.119,0.279,0.083,0.021,0.002,0,0,0,0,0,0,0,0]],"0.4":[2.41,1,[0,0,0,0,0.076,0.149,0.139,0.073,0.402,0.13,0.026,0.004,0,0,0,0,0,0,0,0]],"0.5":[2.45,1,[0,0,0,0,0.069,0.139,0.13,0.068,0.428,0.131,0.031,0.005,0,0,0,0,0,0,0,0]],"0.6":[3.96,1,[0,0,0,0,0.061,0.119,0.102,0.055,0.489,0.138,0.033,0.003,0,0,0,0,0,0,0,0]],"0.7":[17.04,0.965,[0,0,0,0,0.053,0.094,0.083,0.057,0.531,0.151,0.026,0.005,0,0,0,0,0,0,0,0]]},"9":{"0.3":[1.43,1,[0,0,0,0,0.101,0.197,0.178,0.103,0.042,0.302,0.066,0.011,0.001,0,0,0,0,0,0,0]],"0.4":[18.08,0.91,[0,0,0,0,0.063,0.137,0.129,0.077,0.035,0.445,0.094,0.017,0.002,0.001,0,0,0,0,0,0]],"0.5":[18.1,0.91,[0,0,0,0,0.06,0.125,0.124,0.069,0.034,0.472,0.1,0.015,0.002,0.001,0,0,0,0,0,0]]},"10":{"0.3":[7.4,1,[0,0,0,0,0.096,0.189,0.184,0.096,0.043,0.012,0.336,0.039,0.004,0,0,0,0,0,0,0]]},"11":{},"12":{},"13":{}};
  const EDGES = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8];
  const nearEdge = e => EDGES.reduce((a, x) => (Math.abs(x - e) < Math.abs(a - e) ? x : a), 0.4);
  const killHits = (hp, dmg0) => { if (!(hp < Infinity)) return 200; let n = 0, s = 0; while (s < hp && n < 200) { s += Math.max(1, dmg0 - n); n++; } return n; };
  /* the plan for need K over rows (Int8/Int16 per state, rows[i][k + 2] = bounces on frame from + k), weights w (sum 1), press spread
   * PD [[e, q]]: soonest frame with P >= edge within kShort, else the least wait + (1 - P) x turnS within kLong. rateMs = ms a frame. */
  function routePick(rows, w, kShort, kLong, PD, K, edge, turnS, rateMs) {
    const pAt = k => { let s = 0, sp = 0; for (let i = 0; i < rows.length; i++) { const r = rows[i]; if (r[k + 2] >= K) sp += w[i]; for (const [e, q] of PD) if (r[k + 2 + e] >= K) s += w[i] * q; } return [s, sp]; };
    for (let k = 0; k <= kShort; k++) { const [p, pp] = pAt(k); if (p >= edge - 1e-9) return { k, p, pp, wait: k * rateMs / 1000, mode: 'soon' }; }
    let best = null;
    for (let k = 0; k <= kLong; k++) { const [p, pp] = pAt(k), c = k * rateMs / 1000 + (1 - p) * turnS; if (!best || c < best.cost - 1e-9) best = { k, p, pp, wait: k * rateMs / 1000, cost: c, mode: 'tradeoff' }; }
    return best;
  }
  /* Lakilester route: route = [{ m: 'B' | 'W', p: partner damage }] from turn (1-based) with HP hp; edge = Best chance; turnS = s per
   * turn that runs after Mario's action. -> { K (this turn's need, or null on a non-bounce turn), exp (s, expected time to the kill),
   * pWin (P(down by the route's last turn)), plan: [K per bounce turn on the likeliest path] } */
  function lakiRouteDP(route, turn, hp, edge, turnS) {
    const E = nearEdge(edge), rest = route.slice(Math.max(0, turn - 1)), opts = [];
    for (const K in LAKI_WAIT) { const e = LAKI_WAIT[K][E]; if (e) opts.push({ K: +K, wait: e[0], D: e[2] }); }
    const w7 = (LAKI_WAIT[7] && LAKI_WAIT[7][E] ? LAKI_WAIT[7][E][0] : 1);
    const extra = h => Math.ceil(h / 12) * (turnS + w7);     // after the route: a turn of about 7 bounces and a 5-damage Squirt each
    const memo = new Map();
    function V(i, h) {
      if (h <= 0) return { v: 0, win: 1 };
      if (i >= rest.length) return { v: extra(h), win: 0 };
      const key = i * 1000 + h; if (memo.has(key)) return memo.get(key);
      const t = rest[i]; let r;
      if (t.m !== 'B') { const h2 = h - t.p; const n = V(i + 1, h2); r = { v: h2 <= 0 ? 0 : turnS + n.v, win: h2 <= 0 ? 1 : n.win, K: null }; }
      else { r = null;
        for (const o of opts) { let v = o.wait, win = 0;
          for (let b = 0; b < o.D.length; b++) { const q = o.D[b]; if (!q) continue; const h1 = h - b;
            if (h1 <= 0) { win += q; continue; } const h2 = h1 - t.p; if (h2 <= 0) { win += q; continue; }
            const n = V(i + 1, h2); v += q * (turnS + n.v); win += q * n.win; }
          if (!r || v < r.v - 1e-9) r = { v, win, K: o.K }; } }
      memo.set(key, r); return r;
    }
    const r0 = V(0, hp), plan = []; { let h = hp; for (let i = 0; i < rest.length && h > 0; i++) { const r = V(i, h), t = rest[i]; plan.push(r.K); if (t.m === 'B') { const o = opts.find(x => x.K === r.K); let m = 0, mb = 0; o.D.forEach((q, b) => { if (q > m) { m = q; mb = b; } }); h -= mb; } h -= t.p; } }
    return { K: r0.K == null ? null : r0.K, exp: +r0.v.toFixed(1), pWin: +r0.win.toFixed(3), plan, edge: E };
  }
  const API = { LAKI_WAIT, routePick, lakiRouteDP, killHits, nearEdge };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  Object.assign(G, { HCROUTE: API });

  /* ---------- the page ---------- */
  const $ = id => document.getElementById(id), P = () => G.__hcPage, HC = () => G.__hc;
  const num = k => (P() ? P().num(k) : 0);
  function turnS() { const e = $('hc-turn-s'), v =e ? parseFloat(e.value) : 15; return v > 0 ? v : 15; }
  /* the need K for boss id now, and what it comes from */
  G.hcRouteNeed = function (id) {
    const h = HC(); if (!h) return { K: 6, why: 'default' };
    const t = h.hcTarget(), hp = h.hcHp(), d0 = h.hcDmg0();
    if (typeof t === 'number') return { K: t, why: 'set' };
    if (id === 'laki' && G.LAKIR && G.LAKIR.on && typeof G.lakiParseRoute === 'function') {
      const R = G.LAKIR, rt = G.lakiParseRoute(R.text), cur = rt[R.turn - 1], hpl = hp < Infinity ? hp : 50;
      // v18: the Spike plan's goal - kill by the route's last turn (spike_plan.js), not the fastest expected time
      if (cur && cur.m === 'B' && R.deadline && G.SPIKE) { const sim = G.lakiSpikeSim ? G.lakiSpikeSim() : null, g = G.SPIKE.spikeGoal(rt, R.turn, hpl, sim);
        return { K: g.later ? null : Math.max(2, g.R), why: 'spike', spike: g }; }
      if (cur && cur.m === 'B') { const dp = lakiRouteDP(rt, R.turn, hpl, num('zwedge') || 0.4, turnS()); return { K: dp.K, why: 'route', dp }; }
    }
    if (hp < Infinity) return { K: killHits(hp, d0), why: 'kill' };
    return { K: 6, why: 'default' };
  };
  /* rows for Lakilester / Blooper from the lock (incremental scanners: hc_max.js's) */
  function rowsFor(id, S, from, n, ctx) {
    const C = G.HCMAXCORE; return S.map(o => { const r = new Int8Array(n + 5), sc = C.scanner(id, o, from - 2, ctx); for (let k = 0; k < n + 5; k++) r[k] = Math.min(127, sc.next()); return r; });
  }
  /* hc_live.js's hcxPlan calls this in Route mode -> its plan object */
  G.hcRoutePlan = function (id, B, S, now, rate) {
    const h = HC(), lead = Math.max(0.6, num('lead') || 1) * 1000, from = Math.ceil(B.frameNow(now + lead)) + 1;
    const need = G.hcRouteNeed(id);
    if (need.spike && G.SPIKE) {     // v18: the frame that maximises P(kill by the last turn) in the look-ahead (spike_plan.js)
      const g = need.spike, kS = Math.round(h.hcWin() * 1000 / rate), ctx0 = { dmg0: h.hcDmg0(), hp: h.hcHp(), dm: false };
      const rows = rowsFor(id, S, from, kS, ctx0), tot = S.reduce((a, o) => a + (o.w || 1), 0), w = S.map(o => (o.w || 1) / tot), PD = P().hcPD();
      const U = G.SPIKE.spikeU(g, h.hcWin()), pk = G.SPIKE.spikePick(rows, w, kS, PD, b => U(g.R - b));
      const p5 = (() => { let v = 0; rows.forEach((r, i) => { for (const [e, q] of PD) { const b = r[pk.k + 2 + e]; if (b !== undefined) v += w[i] * q * (g.R - b <= 0 ? 1 : g.later ? G.SPIKE.spikeV(g.later, g.R - b, h.hcWin()) : 0); } }); return v; })();
      let hi = 2; for (const r of rows) for (let k = 0; k <= pk.k + 4; k++) if (r[k] > hi) hi = r[k];
      const dist = {}; for (let k2 = 2; k2 <= Math.min(hi, 30); k2++) { let s2 = 0; rows.forEach((r, i) => { for (const [e, q] of PD) if (r[pk.k + 2 + e] >= k2) s2 += w[i] * q; }); dist[k2] = +s2.toFixed(3); }
      return { d: from + pk.k, g: g.later ? null : Math.max(2, g.R), p: p5, pp: p5, dist, hi, goal: 'route', need, wait: pk.k * rate / 1000, how: 'spike', spike: g, route: true };
    }
    const K = Math.max(2, need.K || 2), kShort = Math.round(h.hcWin() * 1000 / rate), kLong = Math.max(kShort, Math.round(60000 / rate));
    const ctx = { dmg0: h.hcDmg0(), hp: h.hcHp(), dm: !!G.hcxDM };
    const rows = rowsFor(id, S, from, kLong, ctx), tot = S.reduce((a, o) => a + (o.w || 1), 0), w = S.map(o => (o.w || 1) / tot);
    const pk = routePick(rows, w, kShort, kLong, P().hcPD(), K, num('zwedge') || 0.4, turnS(), rate);
    let hi = 2; for (const r of rows) for (let k = 0; k <= pk.k + 4; k++) if (r[k] > hi) hi = r[k];
    const dist = {}; for (let k2 = 2; k2 <= Math.max(K + 2, 2); k2++) { let s = 0; rows.forEach((r, i) => { for (const [e, q] of P().hcPD()) if (r[pk.k + 2 + e] >= k2) s += w[i] * q; }); dist[k2] = +s.toFixed(3); }
    return { d: from + pk.k, g: K, p: pk.p, pp: pk.pp, dist, hi, goal: 'route', need, wait: pk.wait, how: pk.mode, route: true };
  };
})(typeof window !== 'undefined' ? window : globalThis);
