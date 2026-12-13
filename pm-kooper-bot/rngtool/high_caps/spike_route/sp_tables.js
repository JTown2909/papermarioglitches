/* Spike (Lakilester) Power Bounce outcome tables for the route study (high_caps/README.md "Spike route study"): laki_model.js,
 * Normal Boots (1 damage a hit), N random battle states, press spread SPREAD (fit: 7/23/38/27/5% on -2..+2; perfect).
 *   blind: the count on a random frame (no read)
 *   aim[K]: after a lock, the soonest frame (from the lead on) whose exact count is >= K within 60 s (else the best frame there):
 *           mean wait (s) and the count landed under the spread
 * usage: node sp_tables.js [N=1500] [spread fit|perfect] > tables.json */
'use strict';
const path = require('path'), L = require(path.join(__dirname, '..', 'laki_model.js'));
const N = +process.argv[2] || 1500, SPN = process.argv[3] || 'fit';
const SP = SPN === 'perfect' ? [[0, 1]] : SPN === '45' ? [[-2, 0.04], [-1, 0.22], [0, 0.45], [1, 0.24], [2, 0.05]] : [[-2, 0.07], [-1, 0.23], [0, 0.38], [1, 0.27], [2, 0.05]];
let x = 0x9e3779b9; const r32 = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; return x >>>= 0; };
const W = 1800, KS = [5, 6, 7, 8, 9, 10, 11, 12], CM = 20;
const blind = new Array(CM + 1).fill(0), aim = {}; for (const K of KS) aim[K] = { wait: 0, found: 0, dist: new Array(CM + 1).fill(0) };
for (let n = 0; n < N; n++) {
  const S = { s: r32(), nf: r32() % 41, nc: r32() % 48 }, r = new Int8Array(W + 5);
  for (let i = 0; i < r.length; i++) { r[i] = Math.min(CM, L.bounces(S, i, i, 1, Infinity, 26)); L.idle(S, i); }
  blind[r[2]]++;
  for (const K of KS) { let d = -1, bd = 2, bc = -1; for (let k = 2; k < W + 2; k++) { if (r[k] >= K) { d = k; break; } if (r[k] > bc) { bc = r[k]; bd = k; } }
    const A = aim[K]; if (d >= 0) A.found++; else d = bd; A.wait += (d - 2) / 30; for (const [e, q] of SP) A.dist[r[d + e]] += q; }
}
for (let c = 0; c <= CM; c++) blind[c] /= N;
for (const K of KS) { const A = aim[K]; A.wait /= N; A.found /= N; A.dist = A.dist.map(v => +(v / N).toFixed(5)); }
console.log(JSON.stringify({ N, spread: SPN, blind: blind.map(v => +v.toFixed(5)), aim }));
