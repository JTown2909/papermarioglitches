/* Spike (Lakilester) No-ACE plan feasibility: Power Bounce odds for the plan
 *   T1 Shooting Star + Squirt / T2 Power Bounce 10 + Squirt / T3 Whacka's Bump + Squirt / T4 Power Bounce 9 + Squirt / T5 Jump + Belly Flop
 * Standalone analysis (does not touch the High Caps page). Uses the emulator-verified predictor rngtool/high_caps/laki_model.js
 * (Normal Boots: 1 damage a hit, so bounces = damage). Each bounce turn is a fresh menu (Lakilester's Spiny Toss, Sushie, items draw RNG
 * in between; the page re-reads the flowers every Mario menu), so T2 and T4 are independent locks: a random laki_model state each.
 *
 *   node spike_plan_odds.js [N=1500] [seed=1]
 *
 * For every random state and look-ahead window (from the lock + lead, the frames the runner can choose from) it computes the bounce
 * count of every target-screen confirm frame, then for each press spread:
 *   pK(K)   P(>= K) at the best frame for K (what the page's cap plan does), averaged over states  -> P(T2 >= 10), P(T4 >= 9)
 *   strict  P(T2 >= 10) * P(T4 >= 9)                                   (the plan as written)
 *   flex    T2 picks the frame maximising sum_b P(b) * q4(19 - b), T4 then needs 19 - b (q4 = pK on a fresh state): the plan as a
 *           budget (T2 + T4 >= 19 bounces), which is what route mode with the HP field already does on T4.
 *   page today  T2 on the route mode's 'mean' goal (the most bounces on average), T4 on the exact need (its 'cap' goal). */
'use strict';
const path = require('path');
const L = require(path.join(__dirname, 'rngtool/high_caps/laki_model.js'));
const N = +process.argv[2] || 1500;
let rnd = (+process.argv[3] || 1) >>> 0;
const r32 = () => (rnd = (Math.imul(rnd, 1103515245) + 12345) >>> 0);
const FPS = 30; // game frames a second (the page's ~33.4 ms frame)
const WINS = [1, 2, 5, 10, 30, 60];  // look-ahead, seconds
const M = 4;                      // spread margin, frames
const disc = (sd) => { const o = []; let t = 0; for (let e = -M; e <= M; e++) { const q = Math.exp(-e * e / (2 * sd * sd)); o.push([e, q]); t += q; } return o.map(([e, q]) => [e, q / t]).filter(x => x[1] > 1e-4); };
const SPREADS = {
  perfect: [[0, 1]],
  'page fit (sd 0.96)': [[-2, 0.07], [-1, 0.23], [0, 0.38], [1, 0.27], [2, 0.05]],
  'uniform +-1': [[-1, 1 / 3], [0, 1 / 3], [1, 1 / 3]],
  'normal sd 1.5': disc(1.5),
  'uniform +-2': [[-2, 0.2], [-1, 0.2], [0, 0.2], [1, 0.2], [2, 0.2]],
};
const KMAX = 16, NEED = 19;
function rowsFor(S0, W) { // bounce count for confirm frames -M .. W+M (relative to the window start)
  const S = { s: S0.s, nf: S0.nf, nc: S0.nc }, r = new Int8Array(W + 2 * M + 1);
  for (let i = 0; i < r.length; i++) { r[i] = L.bounces(S, i, i, 1, Infinity, 26); L.idle(S, i); }
  return r;
}
const bigs = [], WMAX = WINS[WINS.length - 1] * FPS, t0 = Date.now();
for (let n = 0; n < N; n++) {
  bigs.push(rowsFor({ s: r32(), nf: r32() % 40, nc: r32() % 48 }, WMAX));
  if (n && n % 250 === 0) process.stderr.write(n + ' states, ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s\n');
}
const distsOf = (r, W, PD) => { const out = []; for (let k = 0; k <= W; k++) { const d = new Float64Array(KMAX + 2); for (const [e, q] of PD) d[Math.min(KMAX + 1, r[k + M + e])] += q; out.push(d); } return out; };
const fmt = x => (100 * x).toFixed(x < 0.01 ? 2 : 1) + '%';
const OUT = {};
console.log('Spike No-ACE plan: Power Bounce odds (' + N + ' random laki_model states, Normal Boots, 1 damage a hit)\n');
for (const sp in SPREADS) {
  const PD = SPREADS[sp]; OUT[sp] = {};
  console.log('Press spread: ' + sp);
  console.log('  window | P(>=8) | P(>=9) | P(>=10) | P(>=11) | strict 10 then 9 | flex T2+T4>=19 | page today | E[T2] (flex plan)');
  for (const w of WINS) {
    const W = w * FPS, pK = new Float64Array(KMAX + 1);
    for (const big of bigs) { const ds = distsOf(big, W, PD);
      for (let K = 2; K <= KMAX; K++) { let best = 0; for (const d of ds) { let p = 0; for (let b = K; b <= KMAX + 1; b++) p += d[b]; if (p > best) best = p; } pK[K] += best / N; } }
    // flexible T2: maximise sum_b P(b) q4(NEED - b) with q4 = this pK table (T4 is a fresh lock, same window and spread)
    const q4 = b => (b <= 2 ? 1 : b > KMAX ? 0 : pK[b]);
    let flex = 0, eb = 0, meanp = 0;
    for (const big of bigs) { const ds = distsOf(big, W, PD); let best = -1, bm = 0, me = -1, mv = 0;
      for (const d of ds) { let v = 0, m = 0; for (let b = 0; b <= KMAX + 1; b++) if (d[b]) { v += d[b] * q4(NEED - b); m += d[b] * b; } if (v > best) { best = v; bm = m; } if (m > me + 1e-9) { me = m; mv = v; } }
      flex += best / N; eb += bm / N; meanp += mv / N; }
    OUT[sp][w] = { p8: pK[8], p9: pK[9], p10: pK[10], p11: pK[11], strict: pK[10] * pK[9], flex, meanThenCap: meanp };
    console.log('  ' + String(w).padStart(4) + ' s | ' + [8, 9, 10, 11].map(K => fmt(pK[K]).padStart(6)).join(' | ') + ' | ' + fmt(pK[10] * pK[9]).padStart(16) + ' | ' + fmt(flex).padStart(14) + ' | ' + fmt(meanp).padStart(10) + ' | ' + eb.toFixed(2));
  }
  console.log('');
}
console.log('(No plan, any frame: 9+ 2.4%, 10+ 0.49% per frame (rngtool/high_caps/README.md): 10 then 9 blind is about 0.012%.)');
if (process.env.JSON) console.log(JSON.stringify(OUT));
