//@ Shared by both pages (v284): the coin's spin phase. Every picture of the status-bar coin says where the coin is in its
//@ 24-frame spin, so the page knows the frame of every coin draw (rand_int(100) at the end of a normal spin), not only the
//@ shines. Inlined into the page scope (shared/inline.py); called from shared/coin_detect.frag.js with the coin box's
//@ 32x32 sample. Templates: charge_live/tools/coin_phase_train.py (console clips 12-12 / 12-13, the runner's box).
/* ---------- Coin spin phase (v284) ----------
 * HES_StatusCoin (decomp src/global_hud_scripts.c): a normal spin shows pictures 0,1,4,5,6,7,8,9 for 3 frames each, then
 * hs_RandomRestart(100, 70) draws rand_int(100): < 70 another normal spin, >= 70 a shine spin (0x3, 1x2, 2x1, 3x1, 4x2,
 * 5..9 x3; pictures 2 / 3 are the white flash) followed by hs_Restart (no draw). So a spin starts on a draw exactly when the
 * spin before it was normal, and that draw was a shine when this spin is a shine spin.
 * 1. Each picture of the coin box (the detector's 32x32 sample) is matched against 10 learned pictures (NCC over a 12x12
 *    grid of the box's centre, colour, mean and gain removed; the alignment and size within the box are found from the
 *    pictures themselves, so the templates scale with the box).
 * 2. The spin phase: every picture votes for the spin-start offsets (0.25-frame bins over 24 frames) it fits, decayed over
 *    CPH_TAU ms; a clear best (CPH_LOCK nats over any offset 2+ frames away) is a phase lock.
 * 3. Each spin start the phase passes is an event once the spin's frames 5-6 are seen: draw (the spin before was normal),
 *    no draw (it was a shine spin) or unknown (it was hidden), and whether this spin shines (the flash or pictures 2 / 3).
 *    Events carry t = the time the spin's flash would show (spin start + CPH_FLASH frames), on the clock of the shine taps,
 *    so the models read them as they read a tap. */
const CPH_TB64 = '1LBR17FO2rNF5r9H8clH99FF+9VI+9VJ9s9L7cdP47xQ2LJQ1rFP27JI6MBC9s9H+tRF+9dE/NdE/NhF/NdF+9RM9c1R5LxR1bBK4LhG9dNP/NxS+dZM4744+thX/OBi/eRm/d9f+9te8tBd2LRD7MdK/N1Y/uBb9dNRy6Qs99dp/OeA/vKJ++dx/eRm+ttf2rc/99NQ/NpQ/dtR9dBKyaAl9dJh++F4/vCD+uJn+91Y+9tX3LU/9ctJ+89G+85G88M9zp0h8cVT+NZu/up+99Za+dJN+NBM3LI+8sRF+cVA+sU/9Lw5zZcd775N9s5n/ud8989X9shG9MdI27BB57g+8rw59Lw577Qy0JYd6rVG88hh/uN58shS9MRG7b5C1K1J2a0/4Kwx67Q26LA7z59F8c2D9tqW/OSJ7sNT67pE3K8+1K1O1KlF16U04Koy5q434rFN9s5299J7981l6LdG26s70aU/0KxN1KxL1qlA16c34q4157As7bUt7rUq57Ey364+0aQ806pJ0a1P0axO0qxL06xJ1axF2a5B27BC3LBD161G1K1K061M0atN07BS1bBS1rFM27RG6L5G7sI998o/+cc+8L0/3q8+1KlC1q5P1LFT1bBQ27RG68RH989G+9JB+9I//dBA+81G67xB06U40qhG07BQ1bFN3rlD99VT/dxW+NRS6cVJ/d9m/dte8spP0KMyz6M91bBN2LNG5sJF+9tX/uFf9NNl07NS/euJ/OVw+NVa4rY+0aI11K9K2rVC8MtF/NhN/dxW89Be27lV/uqF+99m/dlX88hJ0qQ11bBK27NA7cI8+s1C+89J8sVU37ZS/uaB+dRb+89M88RE0aIy1K5J3LE/6ro4+MQ9+sZD771N4bRS/uN/9sxV+cdH8Lw/06Iy1a5L2a9C5LM377o487w867ZI4LFQ/uCA8cRQ77o+4aw00J8z0q1N1q5K3K895LE27bY45bBD3rBS/t+A771M6LE61J4sz6A30q5Q06xM161F26w64q4z6bI26bI5+clR8Lk+460306Ay0KQ+0KxO0q1O1KxK16xC26s146wr7bMu67It5K403a0+0qU806pJ0a1Q0KxO0axO0qxL06tG1qo/3K9C3K9E06lE06xK061N0atO07BS1LBS1bFO2bVH5sNJ+dlV/dtV+M5N4bRC1qtE1q5N1bBS1LBT1LBR1bFM3btH9NRV/eNc/uNb/t5Z8cdO0qc506pF065P069R1LBO17VJ6clQ/OFe/ORb+eFc++Rg+NVW2rA80KU71KxM07BR07BN2rlH+Ntc/eNd++JV89tY+OR2/OaG68ptz6RC0qhH0a5P07BM2rpG+Ntb/uRe+t9j8tl5+uqr/vO89d2bzKNMzaJC0q9Q069M2blG99tc/eNg+d9w89yT/fDM/vTP9N6jy6NMzKJA0K1O069N2LlG9ttd/ORg+OFv9eCX/fDN/vTO9N+jyqNMy6FA0a5Q0q5O17hH9dte/OVo++eB9eGf/fDD/fDC8deTyqNIzqRC0a1P0q5O0LNV5s52+uiY/Oyr8uKr/PG8++ii27lfy6NC0qlI0a5R0K1PzK1l07mI+ObE++/N9efB/O698tWNzKZLzqVE0apKz6xO0a1Qzq1c07R78dey8t67++i7+eGb27lgzadJ0KlK0atO0a1P0KxP0K1P0K1N0a5K1rFJ479U3rtOzahE0KtL0atO0axP069S1LBS0rFU0rFW2rpc99py89Bh0qY50qhD1q5N1K9Q1bBS1LBT07BSzrFd07dw6dCM/u2j9dp+2axCz6I40qhE1K5O1K9R069R07BQzLFl1byL+unJ/vPS/Oq27chzz6E6z6M+1KxM1K9R0q9S0a9RzLBi0ryN+evW/fTm/fPa+OOtz6JEzqI+1KxL065Q0a5R0bBQzLBh0byN+OvX/PXn/fTb9+OuzqJEzqE+06tK061Q0q9R0q9RzK9f0ryC+OrG+fDX/fPR9+OszKJFzaE91KtL0q1O0K1Q0q5TzK9d07x3+emt9uqx/PCw9uCVzKI/zKE706pJ0qxO0a5R0a1TzK9d1Lx0+umi+OiX/OuN9dhyzqE1zaA606pJ06xO0K1P0q1QzK5c1rtt++mS++d3++Bm8slPzp8wzaA50qlJ0qtN0a5Q0KxQzq1U1LVb8dZ3/OFw+dZd3K44zJ4zz6Q/0qpK0KtPz6xO0a1Q0K1O0K5M17VN8tFc9c9Z0KMyzqI80qlH0KtM0axT0K1P0KxO0KxN0a1M0q1J3LZK471T0alE0apK0axN0K1P0KxR07BS1bBS1bFR17FL3LND6rxC7LxC06Q006hE1q5O1a9R1bBT1LFT1LBR1bFP27VI68RJ+c9L88RD16Yw0KI60qhG1a5P1K9R07BR1bFP1bFM3bpJ99de+95m+tto579N0KE10aQ+1KxN1K9T07BS07BQ07FL3LtO+Npt/eeB/+yJ99Zv0KI2z6I71a1L065S0q5Q07BP07FK3LpH99db++Jl/eVt99Jc0KAyz6I61KtK065S069R1K9O1bBJ3rdB8stI+tdM/dpU9MlK0qAvz6E51axK061P0a1P1K9O1q9I37Q+8MNB+c9E/tVP8sJD0Z8uz6A51KpJ061Q0q5R065P1a5I3bI/6Lw79sg//dFM770/0Z4uz6A51KtK06xP0a1P1K5O1a5I27JA678/+MxE/M9J67c40J4tzqA606pJ06xO0q5Q0q1O065L2bBD5rpA+s1J9sRD4Kszz54y0KRA06tL0axP0KxO0q1P0q1M1a5G3K896LY67bk/06Au0KI806pI0KtN0a1U0a1Q0KxP0a1O0q1M0qtH1apB27BH0qhD0apL0axO0a1Qz6xS07BS1LBS1bFR1rFN3rdJ8sZO5LU/0aIz0qdD1a5P1K9S1bBS1LFT1LBS1LBR1bFM37pI/NVY6rxB0aEu0KM91axN1bBS1K9R069R1LBQ07BR1LFO3bpR+ttw8Mxkz6E5z6I91axM1K9R1LBS07BS069R0rBQ0bFR1rhb+eGJ+N2GzqJHzqI/1KxL1K9Q069R0q5Q069Q0bBQ0LBR1rhc+OCI+N6GzqJHzaE/1KxL061P069S0q9R069P0a9Q0LBR1Ldb+eCJ+d6GzqJIzKE/06tK065P0q5Q0a1P065Q0a9Q0LBR1LZa+N+H+d6GzaJHzKA+06tK0q1O0q5Q0q5R0q5Q0a5Q0K9R1bZa+N6H+d6HzqJHzKA+06pK061P0q1P0a1P065O0a5P0a9P17ZY+N2D+t2E0KFGzJ890qpK0q1P061O0a5Q0a1P0a5P0q5L2rRL+NFj9ctf0aE3y5860alI0q1P0axNz6xO0a1P0a1O065K2rBD6rlC5LE7zp0uzqI+0apJ0KxN0a1P0a1Q0KxO0a1N0q1M1K1J2a5I0aU+z6RB0KpL0KxO0K1Rz6xP07BS1bBT1LFS1bFR2bFL3rBB3q4+3K5A2K9M1rBR1LBS1bFT1LFT1LBS1LBS1bFR1rFK4bdB7sNJ68FN2bNM1bBQ1LFT07BS07BS1LBR1LBS1LFS07FW2rtn992K9NiF1rRY1bFS1LBS1LBT07BS069R07BR07BS0bBW271o/OSQ+OGK1LVa07FS1LBS069S0q5Q069Q069R0rBR0rFN2btL+N1p9tpo1bRQ07BQ0q9Q069S069R069Q069Q0q9Q0rBK2rpH9tZh9dNg17NN1LBP069R0q5R0a1P065Q0q5P0q9O07BJ27VB8cpT7sdS2LJL1K9O0q5Q0q5Q0q5R0q5Q0q5P0q5O1K5J3bRC7MFN6sFP2LBK1K5O0q5Q0q1P0a1P065P0q5O0q5O1K5K2K5E269F2q5F1a1K061O0q1Q061P0q5Q0q1P0q1O0q1O06xK06lDyp03y5450qpI0qxN0q1P0axO0KxO0q1P0a1O0q1O1K1M0aVCxZczxJYy0KhI0qxN0KxN0q1Q0a5Q0axP0a1P0a1P0qtN0qlJyJ09yZ4+0KpM0KxO0a5Qz6xP07BS1bBT1bFR17FN3LFH47BD1KA3rnwdvZA206xQ1K9T1LBT1LFT1LBS1bFQ17FI3rRE7LlLzJYxqXUar4Eo0ahO1K9T069S07BS1LBR0rBb17Zn7dCF8Mh9toM1pXAcrn4o0ahO065S1K9T07BS069S0bBY3Lto/eSS9dKErXwvpW4erX0oz6ZN065S065S0q5Q07BQ0rFL2rtM+txp88pjr3shpG0brHwnz6ZN0q1R065T069R069O1LBI3bhJ+dRh88RcsHoepW0bq3wnzqVM061S0q5R0a1P1K9O1a9H3rRD9cdS7rlRsHgdpGwaq3smzaRL0qxQ0q1R0q5Q065O1q5I3rJF8MBP67ROsHccpWwaqnolzaRL0qxR061Q0a1P061O1q1K2KtG2KZB1p08r3UbpWsYqnkkzaNL0axQ0q1Q0q5Q0q1O1axN1alIz5w7yI8ysngfpWwYqHgjzKNK0atQ0axQ0KxO0q1P06xO1KtM1qhIzZk6u4Yqp3MbuYszzqZLz6pO0a1R0a1P0axP0a1O0a1O0atM0qlKyJ9BwJg8z6hL0atO0axP0KxP1LBS1bBR2LFL3bFG5LJE3aU3yZEnwIooyps91a1P1K9R1bBS1bFS1bBQ3bNE6rpD87xD7rE8x4shv4Ulw5Ay1apM1a9R1K9R1LBR1bFO4LZD88ZN+MVL36EwyIokw4cpwIstzJ9B1KxP1K9R1LBR1LBM37dC98xS9cNLyosex4chzIwqvoYlwZAx1KlL061Q0q9P1LBK3rZB98tR9sRLyIkcyIchzYwpv4UkwY8w06dJ061Q069Q1a9K3rRA9cdN9L9HyoodyIYfzowpv4UkwY8v1KhK06xP0a5O1a9K3rM+8r9H87pDyYcbyIUfzYsov4UjwI4u0qdI06xO0q5P1K5K3bE+7LhC7bM+y4kdyIUfzosovoUjwI4u06dJ06tO0a1P1K1M261A3qg43aEyy4shx4cgyoonvokpyZs90alM0qxP0q5Q06xN1atG06I60Zgu0JEpxYYhxIckv40s0aVH0qtO0axP0KxO0q1O06tJ1alF1J85zpMsxYomvYUkxZY20adJ0KtN0a1Q0a1P0axO0qxN0qtL0qlI0KNAzJ8+yJ4+0KlJ0atN0a1O0KxP1LBR17BO3rFD4rNB5bI93Kcy2aUy16Y21ac/1KlF1a5N1K9R1rBO27FH5rI86rM64akw3aYt3acv3Kgy16Q10aI406lF061O1rBK3bRE7rxD460z3aUq36gs5q0y5Kwz3KYx1KEz0KI71a1M2bRB7cRJ9cdK3qsu3aYq4Kcr5Kov6rA14Kgx2KIw0qE20aVC27U/9s1P98lL4a8x3qgs26Mn3qQp6K4y4acv2aIv0JwwzaE93bM/78FF8b9B4q0w3aYq3KIo3KIo6a4z4acv2aIu0JwvzJ463K8+57U76bE336Ys3aMq2J4l3KEo56wy3aMr2KAtzpsuzZ862q5D3q473KUw2aAr2J4o15wl258n56wy26Er1Jwr0J0z0aM/1KxN1KhGyZQpzZMl1Jcm1pgk254o5qoz2J8s0Jotx5Yw0qhG061P06hIzJc0wogiyo0j05Um1pgo258v0ZgtyJQuyZw70KhK0axO1KtN1KZGyZc1yJEsyY4lzJEozZMqyJEsyJg30adI0atP0a1P0axO0qtN0qpM0adHyps6yJo5zJ49yJ0+z6hK0atO0KtP';
const CPH_NB = 96, CPH_TAU = 4000, CPH_LOCK = 12, CPH_GAP = 1500, CPH_FLASH = 5.2, CPH_KAPPA = 30, CPH_FLOOR = -4, CPH_MINNCC = 0.85;
const CPH_N = [0, 0, 0, 1, 1, 1, 4, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 7, 8, 8, 8, 9, 9, 9];     // picture on each frame of a normal spin
const CPH_S = [0, 0, 0, 1, 1, 2, 3, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 7, 8, 8, 8, 9, 9, 9];     // ... of a shine spin
const CPH = { T: null, A: new Float64Array(CPH_NB), n: 0, lastT: null, seenT: null, al: null, alV: {}, alN: 0, obs: [], phi: null, conf: 0, locked: false,
  ev: [], k: null, types: {}, cov: [], covFrom: null, flashes: [], logQ: [], nEv: 0, lockT: null, fr: 0 };
function cphTemplates() {
  if (CPH.T) return CPH.T;
  const bin = atob(CPH_TB64), T = [];
  for (let p = 0; p < 10; p++) { const v = new Float32Array(432); for (let i = 0; i < 432; i++) v[i] = bin.charCodeAt(p * 432 + i); T.push(cphNorm(v)); }
  return (CPH.T = T);
}
function cphNorm(v) {      // per channel zero mean, unit norm overall
  const m = [0, 0, 0]; for (let i = 0; i < v.length; i++) m[i % 3] += v[i]; for (let c = 0; c < 3; c++) m[c] /= v.length / 3;
  let s = 0; for (let i = 0; i < v.length; i++) { v[i] -= m[i % 3]; s += v[i] * v[i]; } s = Math.sqrt(s) || 1; for (let i = 0; i < v.length; i++) v[i] /= s; return v;
}
/* the 32x32 RGBA sample's summed-area table (33x33x3), for area averages over fractional cells */
function cphSAT(d) {
  const S = new Float64Array(33 * 33 * 3);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) for (let c = 0; c < 3; c++) { const i = ((y + 1) * 33 + x + 1) * 3 + c;
    S[i] = d[(y * 32 + x) * 4 + c] + S[i - 3] + S[i - 99] - S[i - 102]; }
  return S;
}
/* the 12x12 grid at origin (ox, oy) with cells of size c (box sample units: 32 = the box), normalised: the SAT on the 13x13
 * cell corners (bilinear between its points), then each cell's sum from its four corners */
const CPH_Q = new Float64Array(13 * 13 * 3);
function cphGrid(S, ox, oy, c) {
  const Q = CPH_Q;
  for (let j = 0; j < 13; j++) { const y = Math.max(0, Math.min(32, oy + j * c)), y0 = Math.min(31, Math.floor(y)), fy = y - y0;
    for (let i = 0; i < 13; i++) { const x = Math.max(0, Math.min(32, ox + i * c)), x0 = Math.min(31, Math.floor(x)), fx = x - x0, o = (y0 * 33 + x0) * 3;
      const w00 = (1 - fx) * (1 - fy), w01 = fx * (1 - fy), w10 = (1 - fx) * fy, w11 = fx * fy, q = (j * 13 + i) * 3;
      for (let k = 0; k < 3; k++) Q[q + k] = S[o + k] * w00 + S[o + 3 + k] * w01 + S[o + 99 + k] * w10 + S[o + 102 + k] * w11; } }
  const v = new Float32Array(432), a = 1 / (c * c);
  for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) { const q = (j * 13 + i) * 3;
    for (let k = 0; k < 3; k++) v[(j * 12 + i) * 3 + k] = (Q[q + 42 + k] - Q[q + 39 + k] - Q[q + 3 + k] + Q[q + k]) * a; }
  return cphNorm(v);
}
function cphScores(v) { const T = cphTemplates(), s = new Float32Array(10); for (let p = 0; p < 10; p++) { let x = 0; const t = T[p]; for (let i = 0; i < 432; i++) x += v[i] * t[i]; s[p] = x; } return s; }
/* the alignment: the templates are the runner's box (cells of 2 from 4, 4); another box is searched over sizes and shifts
 * on the pictures themselves (every 8th steady picture until 40 have voted, then every 64th), the best mean NCC wins */
const CPH_JIT = [[0, 0], [-0.5, 0], [0.5, 0], [0, -0.5], [0, 0.5]];
const CPH_SIZES = [1.6, 1.8, 2, 2.25, 2.5];
function cphAlignAt(S, c, ox, oy) {
  const s = cphScores(cphGrid(S, ox, oy, c)); let b = -1; for (let p = 0; p < 10; p++) if (s[p] > b) b = s[p];
  const k = c + ':' + ox + ':' + oy; CPH.alV[k] = (CPH.alV[k] || 0) * 0.97 + b;
}
function cphAlign(S) {
  if (CPH.alN < 50) {      // the search: one size a picture, every shift of up to 4 (box units) about the centre
    const c = CPH_SIZES[CPH.alN % CPH_SIZES.length], span = 12 * c, lo = Math.max(0, Math.round(16 - span / 2 - 4)), hi = Math.min(Math.floor(32 - span), Math.round(16 - span / 2 + 4));
    for (let oy = lo; oy <= hi; oy++) for (let ox = lo; ox <= hi; ox++) cphAlignAt(S, c, ox, oy);
  } else {                 // then a local check: the neighbours of the current alignment
    const A = CPH.al, ci = CPH_SIZES.indexOf(A.c);
    for (let i = Math.max(0, ci - 1); i <= Math.min(CPH_SIZES.length - 1, ci + 1); i++) { const c = CPH_SIZES[i];
      for (let oy = A.oy - 1; oy <= A.oy + 1; oy++) for (let ox = A.ox - 1; ox <= A.ox + 1; ox++) if (ox >= 0 && oy >= 0 && ox + 12 * c <= 32 && oy + 12 * c <= 32) cphAlignAt(S, c, ox, oy); }
  }
  CPH.alN++; let best = null, bv = -1e9;
  // until every size has been tried a few times the runner's box (cells of 2 from 4, 4) is kept: the templates are its pictures
  if (CPH.alN < 3 * CPH_SIZES.length) { CPH.al = CPH.al || { c: 2, ox: 4, oy: 4 }; return; }
  for (const k in CPH.alV) if (CPH.alV[k] > bv) { bv = CPH.alV[k]; best = k; }
  const [c, ox, oy] = best.split(':').map(Number); CPH.al = { c, ox, oy };
}
/* one picture: the picture's log-probabilities over the 10 coin pictures, or null (no coin: too unlike every picture) */
function cphClassify(d) {
  const S = cphSAT(d);
  if (!CPH.al || (CPH.alN < 50 ? (CPH.fr++ & 3) === 0 : (CPH.fr++ & 63) === 0)) cphAlign(S);
  const A = CPH.al; let s = null, best = -1;
  for (const [dx, dy] of CPH_JIT) {     // a half-unit jitter, when the centre does not fit clearly
    if (best >= 0.95) break;
    const t = cphScores(cphGrid(S, A.ox + dx, A.oy + dy, A.c)); let b = -1; for (let p = 0; p < 10; p++) if (t[p] > b) b = t[p]; if (b > best) { best = b; s = t; } }
  if (best < CPH_MINNCC) return null;
  let z = 0; const lp = new Float32Array(10); for (let p = 0; p < 10; p++) z += Math.exp(CPH_KAPPA * (s[p] - best)); z = Math.log(z);
  let pic = 0; for (let p = 0; p < 10; p++) { lp[p] = Math.max(CPH_FLOOR, CPH_KAPPA * (s[p] - best) - z); if (s[p] === best) pic = p; }
  return { lp, pic, ncc: best };
}
const cphRate = () => (typeof consoleRate === 'function' ? consoleRate() : FRAME);
const cphMod = (x, m) => ((x % m) + m) % m;
/* every picture of the coin box (from the coin detector): t its time, d the 32x32 sample, present the detector's coin */
function cphFrame(t, d, present, flash, white, gold) {
  const F = cphRate(), u = t / F;
  if (flash) { CPH.flashes.push(t); if (CPH.flashes.length > 40) CPH.flashes.shift(); }
  if (CPH.lastT != null) { const k = Math.exp(-(t - CPH.lastT) / CPH_TAU); for (let b = 0; b < CPH_NB; b++) CPH.A[b] *= k; CPH.n *= k; }
  CPH.lastT = t;
  const c = present || gold > 0.1 ? cphClassify(d) : null;     // the classifier is its own gate (CPH_MINNCC): a bar the gold test misses (a brighter capture) still reads
  if (!c) { if (CPH.seenT != null && t - CPH.seenT > CPH_GAP) cphLost(t); cphTick(t, F); return; }
  if (CPH.seenT == null || t - CPH.seenT > CPH_GAP) { CPH.A.fill(0); CPH.n = 0; }
  CPH.seenT = t; CPH.n++;
  for (let b = 0; b < CPH_NB; b++) { const j = Math.floor(cphMod(u - b * 24 / CPH_NB, 24)); CPH.A[b] += Math.max(c.lp[CPH_N[j]], c.lp[CPH_S[j]]); }
  CPH.obs.push({ t, lp: c.lp, pic: c.pic, w: white || 0 }); while (CPH.obs.length && CPH.obs[0].t < t - 4000) CPH.obs.shift();
  // the best offset: the middle of the top plateau; the confidence: its lead over every offset 2+ frames away
  let mx = -1e18; for (let b = 0; b < CPH_NB; b++) if (CPH.A[b] > mx) mx = CPH.A[b];
  let b0 = -1, run = 0, bestRun = 0, bestMid = 0;
  for (let i = 0; i < 2 * CPH_NB; i++) { const b = i % CPH_NB; if (CPH.A[b] >= mx - 1e-6) { run++; if (run > bestRun && run <= CPH_NB) { bestRun = run; bestMid = i - (run - 1) / 2; } } else run = 0; }
  const phiB = cphMod(bestMid, CPH_NB); let sec = -1e18;
  for (let b = 0; b < CPH_NB; b++) { const dd = Math.abs(cphMod(b - phiB + CPH_NB / 2, CPH_NB) - CPH_NB / 2) * 24 / CPH_NB; if (dd >= 2 && CPH.A[b] > sec) sec = CPH.A[b]; }
  const lead = mx - sec, phi = phiB * 24 / CPH_NB, wasLocked = CPH.locked;
  CPH.locked = lead >= CPH_LOCK && CPH.n >= 20; CPH.conf = CPH.locked ? Math.min(0.95, 1 - Math.exp(-lead / 6)) : 0;
  if (CPH.locked && CPH.phi != null && wasLocked) { const sh = cphMod(phi - CPH.phi + 12, 24) - 12; if (Math.abs(sh) >= 1.5) cphLog('coinPhaseShift', { at: Math.round(t), by: +sh.toFixed(2) }); }
  CPH.phi = phi; CPH.F = F;
  if (CPH.locked && !wasLocked) { CPH.lockT = t; cphLog('coinPhaseLock', { at: Math.round(t), lead: +lead.toFixed(1), n: Math.round(CPH.n), al: CPH.al }); }
  if (CPH.locked) { if (CPH.covFrom == null) CPH.covFrom = t; CPH.covTo = t; }
  else if (wasLocked) cphCovEnd();
  cphTick(t, F);
}
function cphCovEnd() { if (CPH.covFrom != null && CPH.covTo > CPH.covFrom) { CPH.cov.push([CPH.covFrom, CPH.covTo]); if (CPH.cov.length > 400) CPH.cov.shift(); } CPH.covFrom = null; }
function cphLost(t) { if (CPH.locked) cphLog('coinPhaseLost', { at: Math.round(t) }); CPH.locked = false; CPH.conf = 0; cphCovEnd(); CPH.k = null; CPH.seenT = null; }
/* spin starts the phase has passed: spin k starts at (phi + 24 k) F; its type is read once its frame 9 has shown */
function cphTick(t, F) {
  if (!CPH.locked || CPH.phi == null) return;
  const kNow = Math.floor((t / F - CPH.phi) / 24);
  if (CPH.k == null || CPH.k < kNow - 3 || CPH.k > kNow) CPH.k = kNow - 1;
  while (CPH.k < kNow) {
    const k = CPH.k, b = (CPH.phi + 24 * k) * F;      // spin k's start
    if (t < b + 10 * F) break;
    CPH.types[k] = cphType(b, F); CPH.k = k + 1;
    const pv = CPH.types[k - 1], ty = CPH.types[k];
    // every spin start is an event (a model's draw away from all of them is off the phase); draw / shine null = not read
    const e = { t: b + CPH_FLASH * F, b, draw: pv === 'N' ? true : pv === 'S' ? false : null, shine: ty === '?' ? null : ty === 'S', c: +CPH.conf.toFixed(3) };
    CPH.ev.push(e); CPH.nEv++; if (CPH.ev.length > 3000) CPH.ev.shift();
    CPH.logQ.push([Math.round(e.t), e.draw == null ? -1 : +e.draw, e.shine == null ? -1 : +e.shine]);
    if (CPH.logQ.length >= 16) cphFlushLog();
    if (ty === 'S' && !CPH.flashes.some(x => Math.abs(x - e.t) < 4 * F) && typeof cphMissedShine === 'function') cphMissedShine(e);
    for (const x in CPH.types) if (+x < k - 4) delete CPH.types[x];
  }
}
/* a spin's type from its frames 5 and 6: the flash (the detector's onset), else pictures 2 / 3 against 1 / 4 */
function cphType(b, F) {
  if (CPH.flashes.some(x => x >= b + 3.5 * F && x <= b + 8.5 * F)) return 'S';
  let ev = 0, n = 0, w = 0;
  for (const o of CPH.obs) { const j = (o.t - b) / F; if (j < 5 || j >= 7) continue; n++; w = Math.max(w, o.w); ev += Math.max(o.lp[2], o.lp[3]) - Math.max(o.lp[1], o.lp[4]); }
  if (!n) return '?';
  // pictures 2 / 3 without the flash's white (a dark or faded picture) are not trusted alone
  return ev > 3 && (w > 0.01 || ev > 12) ? 'S' : ev < -3 ? 'N' : '?';
}
/* v290: the starts go under 'starts' (v284-v289 put them under 'ev', which overwrote the event's name in the log: those logs show the list as the event) */
function cphFlushLog() { if (CPH.logQ.length) { cphLog('coinPhaseDraws', { starts: CPH.logQ, phi: CPH.phi != null ? +CPH.phi.toFixed(2) : null, conf: +CPH.conf.toFixed(3) }); CPH.logQ = []; } }
function cphLog(k, o) { if (typeof slog === 'function') slog(k, o); }
/* the events (spin starts) with t in [a, b] */
function cphEvents(a, b) { return CPH.ev.filter(e => e.t >= a && e.t <= b); }
/* was the phase locked (and the coin read) at time t? The current stretch counts up to its last picture */
function cphCovered(t) {
  // only up to the spin starts already read (one is read 10 frames after it starts): past the last, a start may still come
  const L = CPH.ev.length ? CPH.ev[CPH.ev.length - 1] : null, F = CPH.F || cphRate(); if (!L || t > L.t + 22 * F) return false;
  if (CPH.covFrom != null && t >= CPH.covFrom && t <= CPH.covTo) return true; return CPH.cov.some(([a, b]) => t >= a && t <= b);
}
/* the next draw's time (ms; its spin start), when locked: the spin after a normal one starts on a draw */
function cphNextDraw(now) {
  if (!CPH.locked || CPH.phi == null) return null; const F = CPH.F || cphRate(), k = Math.floor((now / F - CPH.phi) / 24), end = (CPH.phi + 24 * (k + 1)) * F;
  return CPH.types[k] === 'S' ? end + 24 * F : end;     // the running spin ends on a draw unless it is a shine spin (known from its frame 10)
}
function cphLabel(now) { if (!CPH.locked) return ''; const n = cphNextDraw(now); return ' · phase locked' + (n != null ? ' · next draw ' + Math.max(0, (n - now) / 1000).toFixed(1) + ' s' : ''); }
/* ---------- the reads' side: measured spin starts in a model's own frames ----------
 * Each model maps a shine tap's time to its draw frame (toF: zwF(t, 6), fbPic(t) - 4.8, ...); an event's t is on the
 * taps' clock, so the same map gives the frame of every spin start. A model's draw on frame f is weighed:
 *  - a spin start within CPH_TOL of f that drew (the spin before was normal): as it was (the shine itself is the taps' work);
 *  - a spin start within CPH_TOL that did not draw (the spin before shone), or no spin start within CPH_TOL while the phase
 *    was locked there: the state's coin is off the phase, x max(CPH_MIS, 1 - c);
 *  - a measured draw the state has no draw near: the same.
 * Only factors against states (none for): a state whose coin fits keeps its weight, so the phase never favours a state
 * the taps had ruled out, and a wrong phase read (c capped at 0.95) costs a true state at most CPH_MIS per draw. */
const CPH_TOL = 1.5, CPH_MIS = 0.1;
const cphMisW = c => Math.max(CPH_MIS, 1 - c);
/* the events in a model's frames: [{ f, d (drew), s (shone), c }], sorted; covered(f): the phase was locked there */
function cphFrames(toF, lo, hi) {
  if (typeof CPH === 'undefined' || !CPH.ev.length) return null;
  const E = []; for (const e of CPH.ev) { const f = toF(e.t); if (f >= lo && f <= hi) E.push({ f, d: e.draw, s: e.shine, c: e.c }); }
  return E.length ? E : null;
}
function cphNear(E, f) { let lo = 0, hi = E.length; while (lo < hi) { const m = (lo + hi) >> 1; if (E[m].f < f - CPH_TOL) lo = m + 1; else hi = m; } return lo < E.length && E[lo].f <= f + CPH_TOL ? lo : -1; }
/* the log-factor for a state given only its shine draws sh (+ l) (Final Bowser's states): its draws are each shine, then 48
 * after it and every 24 to the next; a measured draw (d true) in from..to off that grid is off the phase */
function cphShineGridLog(E, sh, l, from, to, early) {     // early (v293, Final Bowser phase 2): how far before a state's draw a start may read (default CPH_TOL)
  if (!E || !sh) return 0; let lg = 0, j = 0; const n = sh.length, eT = early != null ? early : CPH_TOL;
  for (let k = 1; k < n; k++) if (sh[k] < sh[k - 1]) { sh = sh.slice().sort((x, y) => x - y); break; }
  for (const e of E) { if (e.d !== true || e.f < from || e.f > to) continue;     // E is sorted by f: one pass over sh
    while (j < n && sh[j] + l <= e.f + eT) j++;
    const prev = j > 0 ? sh[j - 1] + l : null, next = j < n ? sh[j] + l : null; let ok = true;
    if (prev != null) { const d = e.f - prev, r = d - 24 * Math.round(d / 24); ok = (d >= -eT && d <= CPH_TOL) || (d >= 48 - eT && r >= -eT && r <= CPH_TOL); }
    else if (next != null) { const d = next - e.f, r = d - 24 * Math.round(d / 24); ok = d >= 24 - CPH_TOL && r >= -CPH_TOL && r <= eT; }
    if (!ok) lg += Math.log(cphMisW(e.c)); }
  return lg;
}
/* the ChargeTime / High Caps hook: a shine the phase read (pictures 2 / 3) that the flash detector did not (a fade, a dim
 * capture): fed as a shine tap when the phase is sure */
function cphMissedShine(e) {
  if (e.c < 0.9 || typeof addShine !== 'function') return;
  cphLog('coinPhaseShine', { at: Math.round(e.t), c: e.c }); addShine(e.t, true);
}
/* v284 (the 10:08 phase 1: the menu coin before the Charge drew on 19 mod 24, q 6 or 30; the fits kept all drew on q 17): a lock's fresh
 * states (Final Bowser: s, nc, l) weighed at the lock by the spin starts the phase read in the last CPH_KEEP_MS (every spin start is on
 * the coin's 24-frame grid, a draw or not). A state off the grid x cphMisW per start read (at most down to CPH_OFF); one on it that waited as a wide fit (fbp1Build) joins the
 * kept ones. Nothing changes when fewer than 2 starts were read or no state is on the grid (the read or the lag is off: never worse). */
const CPH_KEEP_MS = 8000, CPH_OFF = 1e-6;     // an off-grid state: x cphMisW(c) per start read (as the tracker weighs each draw), at most down to CPH_OFF
function cphKeepStarts(toPic, tRef) {     // v287: the spin starts cphPhaseKeep weighs by (E) and their frames (P); null under 2
  if (typeof CPH === 'undefined' || tRef == null) return null;
  const E = CPH.ev.filter(e => e.c >= 0.8 && e.t <= tRef && e.t >= tRef - CPH_KEEP_MS).slice(-8), P = E.map(e => toPic(e.t)); return P.length < 2 ? null : { E, P };
}
function cphPhaseKeep(L, toPic, tag, tRef, early) {     // tRef: the Charge's time (its trigger): the spin starts in the CPH_KEEP_MS before it; early (v293): frames a start may read before the draw (default 1)
  if (!L || !L.length) return null; const K = cphKeepStarts(toPic, tRef); if (!K) return null; const { E, P } = K;
  let off = 1; for (const e of E) off *= cphMisW(e.c); off = Math.max(CPH_OFF, off);
  const eT = early != null ? early : 1, on = S => P.every(x => { const r = (((x - S.nc - S.l) % 24) + 24) % 24; return r <= 2 || r >= 24 - eT; });     // -1 .. +2: a start reads ~0.1 after the draw on the taps' clock (the 10:08 shines: +0.6)
  let n = 0; const ok = L.map(S => { const o = on(S); if (o) n++; return o; });
  if (n) L.forEach((S, i) => { if (ok[i]) { if (S.wide) { S.wide = undefined; S.cphWide = 1; } } else S.w *= off; });
  cphLog('coinPhaseKeep', { tag, starts: P.length, on: n, of: L.length, grid: +(((P[P.length - 1] % 24) + 24) % 24).toFixed(1), used: n > 0 });
  return { on: n, of: L.length };
}
