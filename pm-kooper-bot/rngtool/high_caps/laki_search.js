/* High Caps: fast Lakilester seed search from the background flowers (needs laki_model.js). Used by the page's worker and the tests.
 * The four draws of one flower spawn are, after its x draw (state s1): z = s2 / d40, life = s3 / d30, wait = s4 / d20 with
 * s_{k+1} = s_k * MUL + 1 (rejections are ~1e-7 and ignored). x picks a contiguous s1 range (~13 x 17.1M seeds for x +-6);
 * wait (from the next spawn's frame, +-TW) picks a contiguous s4 range, and s4 = A3 s1 + C3. Splitting s1 = block + lo
 * (lo < 2^16) makes A3 lo a fixed sorted table: per block of 65536 seeds one binary search gives the lo's whose s4 lands in
 * the wait range, so only ~3/21 of the x range is visited (~32M cheap steps instead of 222M full checks). The survivors are
 * checked against the next flowers (x, z, wait), then exactly with laki_model.idle over the coin phases.
 * obs: [{ f, x, z }] spawn frames (game frames, any origin), x 0-250, z 0-40 (z may be null). opts: { TX 6, TZ 12, TW 1,
 * coins: [coin draw frames] or null, cap 4000 }. Returns { cands: [{ s, nf, nc, f0 }], tried, ms } with s = the seed at the
 * start of frame f0 = obs[0].f (before the first spawn's draws), nf = f0, nc = the next coin draw frame. */
(function (G) {
  const L = typeof module !== 'undefined' ? require('./laki_model.js') : G.LAKI_MODEL;
  const MUL = 0x5D588B65, M = 0xFFFFFFFF, D250 = Math.floor(M / 251), D40 = Math.floor(M / 41), D30 = Math.floor(M / 31), D20 = Math.floor(M / 21);
  const mul = (a, b) => Math.imul(a, b) >>> 0, adv = s => (Math.imul(s, MUL) + 1) >>> 0;
  const INV = (function () { let x = MUL; for (let i = 0; i < 5; i++) x = Math.imul(x, (2 - Math.imul(MUL, x)) >>> 0) >>> 0; return x; })();
  const back = s => Math.imul((s - 1) >>> 0, INV) >>> 0;
  // affine power: s -> A_n s + C_n
  function aff(n) { let A = 1, C = 0; for (let i = 0; i < n; i++) { A = mul(A, MUL); C = (mul(C, MUL) + 1) >>> 0; } return [A, C]; }
  const [A3, C3] = aff(3);
  let TAB = null;     // sorted A3 * lo (lo < 65536) and the lo for each
  function table() {
    if (TAB) return TAB;
    const v = new Float64Array(65536); for (let lo = 0; lo < 65536; lo++) v[lo] = mul(A3, lo) * 65536 + lo;   // value and index packed
    v.sort(); const val = new Uint32Array(65536), idx = new Uint16Array(65536);
    for (let i = 0; i < 65536; i++) { val[i] = Math.floor(v[i] / 65536); idx[i] = v[i] - val[i] * 65536; }
    return (TAB = { val, idx });
  }
  function lb(a, x) { let l = 0, h = a.length; while (l < h) { const m = (l + h) >> 1; if (a[m] < x) l = m + 1; else h = m; } return l; }
  /* 12-08 console (16:15 Lakilester capture): the tracker's spawn frames are +-2 off (z hides the first frames of a low flower)
   * and x +-6, so the old search (each gap read +-1, exact relative frames in the check) found nothing on 30+ searches. Now the
   * model's own gaps (20 + its wait draw) drive the chain and each flower's frame is only compared, relative to the first, within
   * TR; the lock's frame 0 is then fitted to all the flowers (and the coin shines, when seen). */
  function lakiFastSearch(obs, opts) {
    const t0 = Date.now(); opts = opts || {};
    const TX = opts.TX == null ? 8 : opts.TX, TR = opts.TR == null ? 4 : opts.TR, cap = opts.cap || 4000;
    if (!obs || obs.length < 2) return { cands: [], tried: 0, ms: 0, why: 'need 2+ flowers' };
    let a = -1; for (let i = 0; i + 1 < obs.length; i++) { const g = obs[i + 1].f - obs[i].f; if (g >= 20 - TR && g <= 40 + TR) { a = i; break; } }
    if (a < 0) return { cands: [], tried: 0, ms: 0, why: 'no two consecutive flowers' };
    const O = obs.slice(a), o0 = O[0], R = O.map(o => o.f - o0.f);
    let s1lo = Math.max(0, o0.x - TX) * D250, s1hi = Math.min(251, o0.x + TX + 1) * D250;
    if (opts.part) { const [pi, pn] = opts.part, span = Math.ceil((s1hi - s1lo) / pn / 65536) * 65536, a0 = s1lo; s1lo = Math.min(s1hi, a0 + pi * span); s1hi = Math.min(s1hi, a0 + (pi + 1) * span); }
    const w0lo = Math.max(0, R[1] - 20 - TR), w0hi = Math.min(20, R[1] - 20 + TR);
    if (w0hi < w0lo) return { cands: [], tried: 0, ms: 0, why: 'wait out of range' };
    const lo4 = w0lo * D20, hi4 = (w0hi + 1) * D20;
    const AFF = []; for (let n = 0; n < 48; n++) AFF.push(aff(n));
    const XR = O.map(o => [Math.max(0, o.x - TX) * D250, Math.min(251, o.x + TX + 1) * D250]);
    // from flower k's wait-draw state s4 (its wait w, its model frame P relative to the first): the later flowers' x and frames
    function chain(s4, w, k, P) {
      if (k + 1 >= O.length) return true;
      const g = 20 + w, P1 = P + g; if (Math.abs(P1 - R[k + 1]) > TR) return false;
      const [xl, xh] = XR[k + 1];
      for (let c = 0; c <= 2; c++) { const [An, Cn] = AFF[g + c + 1], x1 = (mul(An, s4) + Cn) >>> 0; if (x1 < xl || x1 >= xh) continue;
        const w4 = adv(adv(adv(x1))), w1 = Math.floor(w4 / D20); if (w1 > 20) continue;
        if (chain(w4, w1, k + 1, P1)) return true; }
      return false;
    }
    const T = table(), surv = []; let tried = 0;
    const b0 = Math.floor(s1lo / 65536) * 65536;
    for (let b = b0; b < s1hi; b += 65536) {
      const K = (mul(A3, b >>> 0) + C3) >>> 0, r0 = (lo4 - K + 4294967296) % 4294967296, len = hi4 - lo4;
      const ranges = r0 + len <= 4294967296 ? [[r0, r0 + len]] : [[r0, 4294967296], [0, r0 + len - 4294967296]];
      for (const [u, v] of ranges) {
        for (let i = lb(T.val, u), e = lb(T.val, v); i < e; i++) {
          const s1 = b + T.idx[i]; if (s1 < s1lo || s1 >= s1hi) continue; tried++;
          const s4 = adv(adv(adv(s1 >>> 0))); if (chain(s4, Math.floor(s4 / D20), 0, 0)) surv.push(back(s1 >>> 0));
        }
      }
    }
    // exact check over the coin phases; frame 0 fitted to the flowers (and coins)
    const out = [];
    for (const s0 of surv) for (let ph = 0; ph < 48; ph++) { const c = check(s0, ph, O, R, TX, TR, opts.coins); if (c) { out.push(c); if (out.length >= cap) break; } }
    return { cands: out, tried, surv: surv.length, ms: Date.now() - t0, anchor: a };
  }
  /* the model from s0 (start of the first flower's spawn frame, model frame 0; next coin draw on ph) against the flowers: each
   * within TR frames (after the best common shift) and TX in x. -> { s, nf, nc, f0, err } in the tracker's frame numbering */
  function check(s0, ph, O, R, TX, TR, coins) {
    const S = { s: s0, nf: 0, nc: ph }, P = [], sh = []; let k = 0;
    for (let f = 0; k < O.length && f <= R[R.length - 1] + TR + 2; f++) {
      const fl = idleC(S, f, sh); if (!fl) continue;
      if (Math.abs(fl.f - R[k]) > TR || Math.abs(fl.x - O[k].x) > TX) return null; P.push(fl.f); k++; }
    if (k < O.length) return null;
    let d = 0; for (let i = 0; i < P.length; i++) d += R[i] - P[i]; d /= P.length;
    let bestD = Math.round(d), best = -1;
    if (coins && coins.length) { const base = O[0].f; for (let dd = Math.round(d) - 4; dd <= Math.round(d) + 4; dd++) { let m = 0;
        const S2 = { s: s0, nf: 0, nc: ph }, sh2 = []; for (let f = 0; f <= coins[coins.length - 1] - base - dd + 3; f++) idleC(S2, f, sh2);
        for (const c of coins) if (sh2.some(q => Math.abs(q + base + dd - c) <= 1)) m++;
        if (m > best || (m === best && Math.abs(dd - d) < Math.abs(bestD - d))) { best = m; bestD = dd; } } }
    // 12-08 console 16:15: the tracker's spawns sit ~1-2.5 frames early on average, so the flowers alone put frame 0 up to ~2
    // frames early; the coin's shines (the page's draw frames) pin it: up to +-4 from the flowers' fit, by the most shines hit
    for (let i = 0; i < P.length; i++) if (Math.abs(R[i] - P[i] - bestD) > TR + 2) return null;
    const F0 = O[0].f + bestD;
    return { s: s0, nf: F0, nc: F0 + ph, f0: F0, err: +(d - bestD).toFixed(2), coinHits: best };
  }
  // laki_model.idle that also records the coin's shine draws (the frame replayed up to the coin draw to read its value)
  function idleC(S, f, sh) { const nc = S.nc, s = S.s, fl = L.idle(S, f); if (sh && f === nc && shineAt(s, fl)) sh.push(f); return fl; }
  function shineAt(s, fl) { if (fl) { let r = L.rint(s, 250); r = L.rint(r[0], 40); r = L.rint(r[0], 30); r = L.rint(r[0], 20); s = r[0]; } return L.rint(s, 100)[1] >= 70; }
  const API = { lakiFastSearch, back, lakiCheck: check };     // (lakiCheck: laki_charge.js, the turn-2 re-find on the Super Charge's stream)
  if (typeof module !== 'undefined') module.exports = API; else Object.assign(G, API);
})(typeof self !== 'undefined' ? self : typeof window !== 'undefined' ? window : globalThis);
