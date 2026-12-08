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
  function lakiFastSearch(obs, opts) {
    const t0 = Date.now(); opts = opts || {};
    const TX = opts.TX == null ? 6 : opts.TX, TZ = opts.TZ == null ? 12 : opts.TZ, TW = opts.TW == null ? 1 : opts.TW, cap = opts.cap || 4000;
    if (!obs || obs.length < 2) return { cands: [], tried: 0, ms: 0, why: 'need 2+ flowers' };
    // the first consecutive pair (spawn gap 20-40 +-TW): its first flower anchors the search
    let a = -1; for (let i = 0; i + 1 < obs.length; i++) { const g = obs[i + 1].f - obs[i].f; if (g >= 20 - TW && g <= 40 + TW) { a = i; break; } }
    if (a < 0) return { cands: [], tried: 0, ms: 0, why: 'no two consecutive flowers' };
    const O = obs.slice(a), o0 = O[0], w0 = O[1].f - o0.f - 20;
    let s1lo = Math.max(0, o0.x - TX) * D250, s1hi = Math.min(251, o0.x + TX + 1) * D250;
    if (opts.part) { const [pi, pn] = opts.part, span = Math.ceil((s1hi - s1lo) / pn / 65536) * 65536, a0 = s1lo; s1lo = Math.min(s1hi, a0 + pi * span); s1hi = Math.min(s1hi, a0 + (pi + 1) * span); }   // worker pi of pn
    const lo4 = Math.max(0, w0 - TW) * D20, hi4 = Math.min(21, w0 + TW + 1) * D20;
    if (hi4 <= lo4) return { cands: [], tried: 0, ms: 0, why: 'wait out of range' };
    // the later flowers: flower k+1's x draw comes n = gap + c + 1 advances after flower k's wait draw (gap frames of steps,
    // c = 0-2 coins between, the x draw), the gap read +-TW
    const NX = [], XR = [], WR = [];
    for (let k = 0; k + 1 < O.length; k++) { const g = O[k + 1].f - O[k].f, l = []; for (let dg = -TW; dg <= TW; dg++) for (let c = 0; c <= 2; c++) l.push(aff(g + dg + c + 1)); NX.push(l);
      const o = O[k + 1]; XR.push([Math.max(0, o.x - TX) * D250, Math.min(251, o.x + TX + 1) * D250]);
      if (k + 2 < O.length) { const w = O[k + 2].f - o.f - 20; WR.push([Math.max(0, w - TW) * D20, Math.min(21, w + TW + 1) * D20]); } else WR.push(null); }
    // does the chain from flower k's wait-draw state s4 reach every later flower's x (and z, and its wait if a flower follows)?
    function chain(s4, k) {
      if (k >= NX.length) return true;
      const [xl, xh] = XR[k], o = O[k + 1];
      for (const [An, Cn] of NX[k]) { const x1 = (mul(An, s4) + Cn) >>> 0; if (x1 < xl || x1 >= xh) continue;
        const z2 = adv(x1); if (o.z != null && Math.abs(Math.floor(z2 / D40) - o.z) > TZ) continue;
        const w4 = adv(adv(z2)); if (WR[k] && (w4 < WR[k][0] || w4 >= WR[k][1])) continue;
        if (chain(w4, k + 1)) return true; }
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
          const s2 = adv(s1 >>> 0); if (o0.z != null && Math.abs(Math.floor(s2 / D40) - o0.z) > TZ) continue;
          if (chain(adv(adv(s2)), 0)) surv.push(back(s1 >>> 0));
        }
      }
    }
    // exact check over the coin phases
    const phases = coinPhases(o0.f, opts.coins), out = [];
    for (const s0 of surv) for (const nc of phases) { if (check(s0, nc, O, TX, TZ, TW)) { out.push({ s: s0, nf: o0.f, nc, f0: o0.f }); if (out.length >= cap) break; } }
    return { cands: out, tried, surv: surv.length, ms: Date.now() - t0, anchor: a };
  }
  function coinPhases(f0, coins) {
    if (coins && coins.length) { const set = new Set(); for (const c of coins) for (let j = -1; j <= 1; j++) { let p = c + j; while (p > f0 + 47) p -= 24; while (p < f0) p += 24; set.add(p); if (p + 24 <= f0 + 47) set.add(p + 24); } return [...set].sort((x, y) => x - y); }
    return Array.from({ length: 48 }, (_, i) => f0 + i);
  }
  function check(s0, nc, O, TX, TZ, TW) {
    const S = { s: s0, nf: O[0].f, nc }; let k = 0, fPrev = O[0].f;
    for (let f = O[0].f; k < O.length && f <= O[O.length - 1].f + TW + 1; f++) { const fl = L.idle(S, f); if (!fl) continue; const o = O[k];
      if (Math.abs(fl.f - o.f) > (k ? TW : 0) || Math.abs(fl.x - o.x) > TX || (o.z != null && Math.abs(fl.z - o.z) > TZ)) return false;
      // keep the model's frame for the next spawn (the read may be off by TW): re-anchor nothing, just move on
      fPrev = fl.f; k++; }
    return k === O.length;
  }
  const API = { lakiFastSearch, back };
  if (typeof module !== 'undefined') module.exports = API; else Object.assign(G, API);
})(typeof self !== 'undefined' ? self : typeof window !== 'undefined' ? window : globalThis);
