/* Spike (Lakilester) No-ACE plan: every turn order (High Caps v18). Builds on spike_plan_odds.js (same laki_model states, spreads).
 *
 *   node spike_plan_orders.js [N=800] [seed=1] [window s=10] [toss=3]
 *
 * A plan is 5 turns of Mario's action + Sushie's: Mario SS (Shooting Star 6, 0 FP, once), W (Whacka's Bump +25 HP / FP, once),
 * PB (Power Bounce, 3 FP), J (Jump 1 + 1 = 2, 0 FP); Sushie SQ (Squirt 5 with a full mash, 3 FP) or BF (Belly Flop 3, 0 FP).
 * Mario acts first, then Sushie, then Lakilester's Spiny Toss at Mario (3 guarded, 4 not). 10 HP / 10 FP, no FP Plus. A plan is
 * feasible if every action is paid for and Mario is alive at the start of turns 1-5.
 * Kill by T5: the fixed damage F (SS, J, SQ, BF) is known in advance, so P(kill by T5) depends only on the bounce turns and the need
 * 50 - F: each bounce turn is a fresh flowers lock (nothing carries: the toss, Sushie, items draw in between) with the window and press
 * spread; the last bounce turn plans the exact remaining need (P(>= R) at its best frame), an earlier one the frame that maximises
 * sum_b P(b) * V(R - b) (V: what the later bounce turns reach). Turn 6: if Mario survives the 5th toss, a 6th turn of the best of
 * SS (if unused) / J and SQ / BF, or a Power Bounce if 3 FP are left (another read). The bounce frames are picked for
 * P(kill by T5) + LAMBDA * P(kill on T6 only), i.e. "kill by T5 if possible, else leave what T6 can finish". */
'use strict';
const path = require('path');
const L = require(path.join(__dirname, 'rngtool/high_caps/laki_model.js'));
const N = +process.argv[2] || 800; let rnd = (+process.argv[3] || 1) >>> 0;
const WIN = +process.argv[4] || 10, TOSS = +process.argv[5] || 3, LAMBDA = 0.5;
const r32 = () => (rnd = (Math.imul(rnd, 1103515245) + 12345) >>> 0);
const FPS = 30, M = 4, KMAX = 40, HP0 = 50;
const SPREADS = { 'page fit (sd 0.96)': [[-2, 0.07], [-1, 0.23], [0, 0.38], [1, 0.27], [2, 0.05]], perfect: [[0, 1]] };
function rowsFor(S0, W) { const S = { s: S0.s, nf: S0.nf, nc: S0.nc }, r = new Int8Array(W + 2 * M + 1); for (let i = 0; i < r.length; i++) { r[i] = L.bounces(S, i, i, 1, Infinity, 26); L.idle(S, i); } return r; }
const W = WIN * FPS, bigs = []; for (let n = 0; n < N; n++) bigs.push(rowsFor({ s: r32(), nf: r32() % 40, nc: r32() % 48 }, W));
const fmt = x => (100 * x).toFixed(1) + '%';
/* per spread: the frame distributions of every state, then the value tables */
function tables(PD) {
  const D = bigs.map(r => { const out = []; for (let k = 0; k <= W; k++) { const d = new Float64Array(KMAX + 1); for (const [e, q] of PD) d[Math.min(KMAX, r[k + M + e])] += q; out.push(d); } return out; });
  const SP = D.map(ds => ds.map(d => { const o = []; for (let b = 0; b <= KMAX; b++) if (d[b]) o.push(b, d[b]); return o; }));     // sparse (b, q) per frame
  // pK[R]: the last bounce turn, best frame for >= R
  const pK = new Float64Array(KMAX + 2); for (let R = 0; R <= KMAX + 1; R++) { if (R <= 2) { pK[R] = 1; continue; } let s = 0; for (const ds of D) { let best = 0; for (const d of ds) { let p = 0; for (let b = R; b <= KMAX; b++) p += d[b]; if (p > best) best = p; } s += best; } pK[R] = s / N; }
  /* a bounce turn with value U(R') after it (U given for R' <= 0 .. ): the state's best frame for sum_b d(b) U(R - b); returns the
   * averages of U and of the companion values (A, B) under that choice */
  function turn(U, A, Bv) { const v = [], a = [], b2 = []; for (let R = 0; R <= 60; R++) { let su = 0, sa = 0, sb = 0;
      const uu = [], aa = [], bbv = []; for (let b = 0; b <= KMAX; b++) { uu.push(U(R - b)); aa.push(A(R - b)); bbv.push(Bv(R - b)); }
      for (const ds of SP) { let bu = -1, ba = 0, bb = 0; for (const o of ds) { let u = 0, x = 0, y = 0; for (let j = 0; j < o.length; j += 2) { const b = o[j], q = o[j + 1]; u += q * uu[b]; x += q * aa[b]; y += q * bbv[b]; } if (u > bu) { bu = u; ba = x; bb = y; } } su += bu; sa += ba; sb += bb; }
      v.push(su / N); a.push(sa / N); b2.push(sb / N); } return { v, a, b: b2 }; }
  return { D, pK, turn };
}
/* the plans */
const MA = { SS: { d: 6, fp: 0 }, W: { d: 0, fp: 0 }, PB: { d: 0, fp: 3, pb: 1 }, J: { d: 2, fp: 0 } }, SA = { SQ: { d: 5, fp: 3 }, BF: { d: 3, fp: 0 } };
function simulate(plan) {     // -> null if infeasible, else { F, nb, hp6, fp6, ssLeft, bounceAt }
  let hp = 10, fp = 10, F = 0, nb = 0, ss = 0, w = 0; const at = [];
  for (let t = 0; t < plan.length; t++) { const [m, s] = plan[t];
    if (hp <= 0) return null;
    if (m === 'SS' && ss++) return null; if (m === 'W' && w++) return null;
    if (fp < MA[m].fp) return null; fp -= MA[m].fp; if (m === 'W') { hp = Math.min(10, hp + 25); fp = Math.min(10, fp + 25); }
    if (fp < SA[s].fp) return null; fp -= SA[s].fp;
    F += MA[m].d + SA[s].d; if (MA[m].pb) { nb++; at.push(t + 1); }
    hp -= TOSS; }
  return { F, nb, hp6: hp, fp6: fp, ssLeft: !ss, at };
}
const plans = []; const MS = Object.keys(MA), SS_ = Object.keys(SA);
(function gen(p) { if (p.length === 5) { const r = simulate(p); if (r) plans.push({ p: p.slice(), r }); return; } for (const m of MS) for (const s of SS_) { p.push([m, s]); gen(p); p.pop(); } })([]);
const txt = p => p.map(([m, s]) => m + '+' + s).join(', ');
const RUNNER = 'SS+SQ, PB+SQ, W+SQ, PB+SQ, J+BF';
const out = {};
for (const sp in SPREADS) {
  const T = tables(SPREADS[sp]), cache = new Map();
  /* value of a plan: P5 and P6 (cumulative) under the lexicographic objective */
  function evalPlan(r) {
    const need = HP0 - r.F, alive6 = r.hp6 > 0;
    const sus6 = r.fp6 >= 3 ? 5 : 3, fix6 = (r.ssLeft ? 6 : 2) + sus6, pb6 = r.fp6 >= 3 ? (r.fp6 - 3 >= 3 ? 5 : 3) : null;
    const t6 = R => (R <= 0 ? 1 : !alive6 ? 0 : R <= fix6 ? 1 : pb6 != null ? T.pK[Math.min(KMAX + 1, R - pb6)] : 0);     // T6 alone (R > 0)
    const key = [r.nb, alive6, fix6, pb6].join('|');
    if (!cache.has(key)) { let U = R => (R <= 0 ? 1 : LAMBDA * t6(R)), A = R => (R <= 0 ? 1 : 0), Bv = R => (R <= 0 ? 1 : t6(R));
      for (let i = 0; i < r.nb; i++) { const res = T.turn(U, A, Bv), v = res.v, a = res.a, b = res.b;
        U = R => (R <= 0 ? 1 : v[Math.min(60, R)]); A = R => (R <= 0 ? 1 : a[Math.min(60, R)]); Bv = R => (R <= 0 ? 1 : b[Math.min(60, R)]); }
      cache.set(key, { A, Bv }); }
    const c = cache.get(key); return { p5: c.A(need), p6: c.Bv(need) };
  }
  const rows = plans.map(x => Object.assign({ t: txt(x.p) }, x.r, evalPlan(x.r))).sort((a, b) => b.p5 - a.p5 || b.p6 - a.p6);
  out[sp] = rows;
  console.log('\n=== ' + sp + ', window ' + WIN + ' s, toss ' + TOSS + ' (' + plans.length + ' feasible plans, ' + N + ' states) ===');
  console.log('P(>=K) at the best frame, one bounce turn: ' + [7, 8, 9, 10, 11, 12, 14].map(K => K + ':' + fmt(T.pK[K])).join(' '));
  const show = (r, tag) => console.log((tag || '').padEnd(10) + r.t.padEnd(46) + ' fixed ' + String(r.F).padStart(2) + ' · ' + r.nb + ' bounce turn' + (r.nb === 1 ? ' ' : 's') + ' (T' + r.at.join(',T') + ') need ' + String(HP0 - r.F).padStart(2) + ' · P(kill by T5) ' + fmt(r.p5).padStart(6) + ' · by T6 ' + fmt(r.p6).padStart(6) + ' · T6 HP ' + r.hp6 + ' FP ' + r.fp6);
  console.log('Best plans:'); rows.slice(0, 12).forEach(r => show(r));
  console.log('The runner\'s plan and its Shooting Star placements (SS swapped with the action on T1-T5):');
  const base = RUNNER.split(', ').map(s => s.split('+'));
  for (let t = 0; t < 5; t++) { const p = base.map(x => x.slice()); const i = p.findIndex(x => x[0] === 'SS'); const tmp = p[t][0]; p[t][0] = 'SS'; p[i][0] = tmp;
    const r = rows.find(x => x.t === txt(p)); if (r) show(r, 'SS on T' + (t + 1)); else console.log(('SS on T' + (t + 1)).padEnd(10) + txt(p).padEnd(46) + ' infeasible (FP or HP)'); }
}
if (process.env.JSON) console.log(JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.slice(0, 40)]))));
/* TABLES=1: the page's tables (page fit spread, this window): V1 = P(the last bounce turn reaches R) at its best frame, V2 / V3 = with 1 / 2
 * more bounce turns after it (each earlier turn's frame maximising sum_b P(b) V(R - b)); R = 0 .. 60 (high_caps/spike_plan.js) */
if (process.env.TABLES) {
  const T = tables(SPREADS['page fit (sd 0.96)']), r3 = x => +x.toFixed(4);
  const V1 = []; for (let R = 0; R <= 60; R++) V1.push(r3(R <= 0 ? 1 : R > KMAX + 1 ? 0 : T.pK[Math.min(KMAX + 1, R)]));
  const f = a => R => (R <= 0 ? 1 : a[Math.min(60, R)]), zero = () => 0;
  const V2 = T.turn(f(V1), f(V1), zero).v.map(r3), V3 = T.turn(f(V2), f(V2), zero).v.map(r3);
  console.log('TABLES ' + JSON.stringify({ win: WIN, n: N, V1, V2, V3 }));
}
