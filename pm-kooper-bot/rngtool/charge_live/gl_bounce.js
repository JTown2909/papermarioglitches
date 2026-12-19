//@ ChargeTime v312 (Glitchless): the Power Bounce fights - Big Lantern Ghost (omo_12), General Guy (omo_15), Lava Piranha (kzn_19), Crystal
//@ King (pra_32). The model, the coin relock and the planner. Pure: node (module.exports) and the page (window.GLB). README "v312".
/* Frame 0 = the frame whose start seed is o.s; o.nc = frames to the next coin draw (0: on frame 0); o.lantern / o.bits: the boss's own draws.
 * Per frame, in this order (emulator, charge_live/tools/glpb: every draw of 120+ chains matched, gbm.py the twin):
 *   [the Power Bounce roll k: rand_int(100) on A + H0 + P(k+1) - 1] [hit k's sparks: rand_int(359) x 6 / 8 / 10 / 11 for damage
 *   < 3 / 3-4 / 5-8 / 9+, on A + H0 + Pk] [the boss's extra draws (X)] [the status-bar coin: rand_int(100) on its tick, the next one 24
 *   frames on, 48 after a value >= 70] [the step: rand_int(1)].
 * The chain: hit 0 always lands; before hit k (k >= 1) the roll k-1 is drawn; a roll > c_(k-1) (c_0 = 2v, c_k = floor(c_(k-1) v / 100),
 *   power_bounce.c GetHitChance) still lets hit k land and ends the chain after it; the kill (the damage reaching hp) ends it too.
 *   Damage: hit k = max(1, B - k), B = the first hit's damage after defense (boots + Mega Rush 4 + P-Up D-Down 1 + Turbo Charge 1 +
 *   the jump charge, minus the defense; dmg_player.c). The A presses (the action command) are the runner's: a missed press ends the
 *   chain too (not modelled). */
(function GLBCORE(G) {
  'use strict';
  const MUL = 0x5D588B65, MSK = 0xFFFFFFFF;
  const adv = s => (Math.imul(s, MUL) + 1) >>> 0;
  function rint(s, mx) {
    if (!mx) return [s, 0];
    const m = mx === 1 ? 1000 : mx === 100 ? 1009 : mx, d = Math.floor(MSK / (m + 1)) || 1; let v;
    do { s = adv(s); v = Math.floor(s / d); } while (v > m);
    return [s, mx === 1 ? (v >= 501 ? 1 : 0) : mx === 100 ? Math.floor(v / 10) : v];
  }
  /* v326 (the plans' tables and the relocks on the page's thread: 150-340 ms tasks on the 12-19 Lava Piranha logs): rint without the
   * [s, v] array (ri: the value in RV), the step on its own, the table's rows from the first hit's frame (bounces before it is idle) and
   * the rescore's coin draws carried on from the last rescore (cdUpTo); the same draws and numbers */
  let RV = 0;
  function ri(s, mx) {
    if (!mx) { RV = 0; return s; }
    const m = mx === 1 ? 1000 : mx === 100 ? 1009 : mx, d = Math.floor(MSK / (m + 1)) || 1; let v;
    do { s = (Math.imul(s, MUL) + 1) >>> 0; v = Math.floor(s / d); } while (v > m);
    RV = mx === 1 ? (v >= 501 ? 1 : 0) : mx === 100 ? Math.floor(v / 10) : v; return s;
  }
  const D1 = Math.floor(MSK / 1001);
  const step = s => { let v; do { s = (Math.imul(s, MUL) + 1) >>> 0; v = Math.floor(s / D1); } while (v > 1000); return s; };
  /* the boss's own draws, after the bounce's and before the coin (emulator: the menu, the target screen and the bounce alike):
   *   o.lantern: Big Lantern Ghost's lantern flicker, rand_int(16384) every frame (0x802182EC);
   *   o.bits [p...]: Crystal King's Crystal Bits, each its sparkle rand_int(24) x 2 + rand_int(10) x 2 (0xE00E4478..4584) on the frames
   *   f = p (mod 6); 3 bits after a summon, none once they have attacked (the summons' phases differ: the 12-17 emulator runs saw all
   *   three on one frame and on three frames in a row) */
  const mod6 = v => ((v % 6) + 6) % 6;
  function extra(s, o, f) {
    if (o.lantern) s = ri(s, 16384);
    if (o.bits) for (let i = 0; i < o.bits.length; i++) if (mod6(f - o.bits[i]) === 0) { s = ri(s, 24); s = ri(s, 24); s = ri(s, 10); s = ri(s, 10); }
    return s;
  }
  /* v317: Final Bowser's stage lightning, rand_int(359) per bolt first in its frame (before everything else): o.ph = [p130, p220] the
   * phases at the state's frame 0 - a bolt on f when (f + p130) mod 130 is in P130, another when (f + p220) mod 220 is in P220 (as
   * fb2_live.js fb2nb, tools/gl_end/cc_model.py bolts) */
  const P130 = [78, 83, 113, 118], P220 = [18, 78, 88, 178];
  const nbolts = (o, f) => (o.ph ? (P130.includes((f + o.ph[0]) % 130) ? 1 : 0) + (P220.includes((f + o.ph[1]) % 220) ? 1 : 0) : 0);
  function bolt(s, o, f) { for (let i = nbolts(o, f); i > 0; i--) s = ri(s, 359); return s; }
  const shift = (o, t, s, nc) => ({ s, nc, lantern: o.lantern, bits: o.bits ? o.bits.map(p => mod6(p - t)) : undefined, ph: o.ph ? [(o.ph[0] + t) % 130, (o.ph[1] + t) % 220] : undefined });
  // every Crystal Bit set the relock tries: none, or 3 bits (phases as a multiset: the draws do not tell the bits apart)
  const BITSETS = (() => { const o = [null]; for (let a = 0; a < 6; a++) for (let b = a; b < 6; b++) for (let c = b; c < 6; c++) o.push([a, b, c]); return o; })();
  const nsparks = d => d >= 9 ? 11 : d >= 5 ? 10 : d >= 3 ? 8 : 6;
  const TH = {}; function thresholds(v) { if (TH[v]) return TH[v]; const o = []; let c = 200; for (let i = 0; i < 64; i++) { c = Math.floor(c * v / 100); o.push(c); } return (TH[v] = o); }
  const dmgOf = (n, B) => { let t = 0; for (let k = 0; k < n; k++) t += Math.max(1, B - k); return t; };
  /* v328: Huff N. Puff (flo_21; battle/area/flo2/actor/huff_n_puff.c EVS_TrySpawningRuffPuff): every hit that does not kill him summons
   * Tuff Puffs - min(d, 8) with the action command's Nice (Power Bounce's hits: 4 summons for d >= 7; min(d, 4) without), one a frame on
   * the hit + 3, + 4, ...; each picks its slot: rand_int(7 - p) while p < 8 puffs are placed (slots 1 3 5 7 9 0 2 4), rand_int(9 - p) for
   * the last two (8 6), then RandInt(200) (no slot: it hops off). Emulator (tools/glpb/huff): every draw of the route's chains. c.tuff:
   * the puffs already out (0 on the route: Huff is not hit before the bounce turn) */
  const tuffN = d => d >= 7 ? 4 : d >= 5 ? 3 : d >= 3 ? 2 : 1;
  function tuffMax(p) { return p < 8 ? 7 - p : p < 10 ? 9 - p : 200; }
  /* the hits with the target A on frame A (from frame 0 of o); c: { v, H0, P, B, hp (null: no kill), x (X key), tuff (Huff: the puffs out) } */
  function bounces(o, A, c, tr) {
    if (tr || c.tuff != null) return bouncesH(o, A, c, tr);     // v328: Huff's Tuff Puffs / a trace (the other fights keep v326's loop)
    const th = thresholds(c.v), H0 = c.H0, P = c.P, B = c.B, hp = c.hp == null ? Infinity : c.hp;
    let s = o.s >>> 0, nc = o.nc, n = 0, last = false, dealt = 0;
    const end = A + H0 + P * 64, ph = !!o.ph, ex = !!(o.lantern || o.bits);
    let fh = A + H0;     // v326: hit n's frame (A + H0 + P n), its roll the frame before (n >= 1)
    for (let f = 0; f < end; f++) {
      if (ph) s = bolt(s, o, f);
      if (n >= 1 && !last && f === fh - 1) { s = ri(s, 100); if (RV > th[n - 1]) last = true; }
      if (f === fh) {
        const d = Math.max(1, B - n); for (let i = nsparks(d); i > 0; i--) s = ri(s, 359);
        dealt += d; n++; if (last || dealt >= hp) return n; fh = A + H0 + P * n;
      }
      if (ex) s = extra(s, o, f);
      if (f === nc) { s = ri(s, 100); nc = f + (RV >= 70 ? 48 : 24); }
      let v; do { s = (Math.imul(s, MUL) + 1) >>> 0; v = Math.floor(s / D1); } while (v > 1000);
    }
    return n;
  }
  function bouncesH(o, A, c, tr) {
    const th = thresholds(c.v), H0 = c.H0, P = c.P, B = c.B, hp = c.hp == null ? Infinity : c.hp;
    let s = o.s >>> 0, nc = o.nc, n = 0, last = false, dealt = 0;
    const end = A + H0 + P * 64, ph = !!o.ph, ex = !!(o.lantern || o.bits), tf = c.tuff != null;
    let fh = A + H0, tp = tf ? c.tuff : 0, tq = 0, tf0 = 0;     // v326: hit n's frame (A + H0 + P n), its roll the frame before (n >= 1); v328: tq summons from frame tf0
    for (let f = 0; f < end; f++) {
      if (tr) tr.push(s);
      if (ph) s = bolt(s, o, f);
      if (n >= 1 && !last && f === fh - 1) { s = ri(s, 100); if (RV > th[n - 1]) last = true; }
      if (f === fh) {
        const d = Math.max(1, B - n); for (let i = nsparks(d); i > 0; i--) s = ri(s, 359);
        dealt += d; n++; if ((last && !tr) || dealt >= hp) return n; fh = A + H0 + P * n;
        if (tf) { tq = tuffN(d); tf0 = f + 3; }
        if (last) fh = end;
      }
      if (tq > 0 && f >= tf0) { s = ri(s, tuffMax(tp)); tp++; tq--; }
      if (ex) s = extra(s, o, f);
      if (f === nc) { s = ri(s, 100); nc = f + (RV >= 70 ? 48 : 24); }
      let v; do { s = (Math.imul(s, MUL) + 1) >>> 0; v = Math.floor(s / D1); } while (v > 1000);
    }
    return n;
  }
  /* idle (a menu, the target screen): t frames of [extra] [coin] [step] -> the state t frames on */
  function idle(o, t) {
    let s = o.s >>> 0, nc = o.nc;
    for (let f = 0; f < t; f++) { if (o.ph) s = bolt(s, o, f); s = extra(s, o, f); if (f === nc) { s = ri(s, 100); nc = f + (RV >= 70 ? 48 : 24); } s = step(s); }
    return shift(o, t, s, nc - t);
  }
  // the coin draws a state makes over the next n frames (frame offsets)
  function coinDraws(o, n) {
    const out = []; let s = o.s >>> 0, nc = o.nc;
    for (let f = 0; f < n; f++) { if (o.ph) s = bolt(s, o, f); s = extra(s, o, f); if (f === nc) { s = ri(s, 100); out.push(f); nc = f + (RV >= 70 ? 48 : 24); } s = step(s); }
    return out;
  }
  // v326: coinDraws(o, n) for a pool candidate the rescores weigh again on every start (n grows): the stream carried on from the last call
  const CDC = new WeakMap();
  function cdUpTo(o, n) {
    let c = CDC.get(o); if (!c) { c = { f: 0, s: o.s >>> 0, nc: o.nc, out: [] }; CDC.set(o, c); }
    if (c.f < n) { let s = c.s, nc = c.nc; const out = c.out;
      for (let f = c.f; f < n; f++) { if (o.ph) s = bolt(s, o, f); s = extra(s, o, f); if (f === nc) { s = ri(s, 100); out.push(f); nc = f + (RV >= 70 ? 48 : 24); } s = step(s); }
      c.f = n; c.s = s; c.nc = nc; }
    if (!c.out.length || c.out[c.out.length - 1] < n) return c.out;
    let k = c.out.length; while (k > 0 && c.out[k - 1] >= n) k--; return c.out.slice(0, k);
  }
  /* the coin's spin starts against a state's draws (as gl_putrid.js coinFactor, v309 timing weight): log weight */
  function coinLog(D, E, tol, sd) {
    if (!E.length) return 0;
    const nE = E.length, nD = D.length; let srt = true; for (let i = 1; i < nE && srt; i++) if (E[i].f < E[i - 1].f) srt = false; for (let i = 1; i < nD && srt; i++) if (D[i] < D[i - 1]) srt = false;
    if (srt) {     // v326: both in order (always, from coinDraws and the page's starts): the nearest by two pointers, the same sums
      let w = 0, j = 0; const lo = E[0].f, hi = E[nE - 1].f;
      for (let i = 0; i < nE; i++) { const e = E[i], x = e.f; while (j + 1 < nD && D[j + 1] <= x) j++;
        let dn = 1e9; if (nD) { dn = Math.abs(D[j] - x); if (j + 1 < nD) { const a = Math.abs(D[j + 1] - x); if (a < dn) dn = a; } }
        const near = dn <= tol;
        if ((e.d === true && !near) || (e.d === false && near)) w += Math.log(Math.max(0.1, 1 - e.c));
        else if (sd && e.d === true) w += Math.log(Math.max(0.1, Math.exp(-dn * dn / (2 * sd * sd)))); }
      let i = 0;
      for (let k = 0; k < nD; k++) { const f = D[k]; if (!(f >= lo - 1 && f <= hi + 1)) continue; while (i + 1 < nE && E[i + 1].f <= f) i++;
        if (!(Math.abs(f - E[i].f) <= tol || (i + 1 < nE && Math.abs(f - E[i + 1].f) <= tol))) w += Math.log(Math.max(0.1, 1 - (E[0].c || 0.5))); }
      return w;
    }
    let w = 0; const lo = E[0].f, hi = E[E.length - 1].f;
    for (const e of E) { let dn = 1e9; for (const f of D) { const a = Math.abs(f - e.f); if (a < dn) dn = a; }
      const near = dn <= tol;
      if ((e.d === true && !near) || (e.d === false && near)) w += Math.log(Math.max(0.1, 1 - e.c));
      else if (sd && e.d === true) w += Math.log(Math.max(0.1, Math.exp(-dn * dn / (2 * sd * sd)))); }
    for (const f of D) if (f >= lo - 1 && f <= hi + 1 && !E.some(e => Math.abs(f - e.f) <= tol)) w += Math.log(Math.max(0.1, 1 - (E[0].c || 0.5)));
    return w;
  }
  // v326: coinLog's sorted path with E's terms made once (a rescore weighs 10^4-10^5 candidates on one E): the same terms, the same sums
  function coinPrep(E, tol, sd) {
    const nE = E.length; for (let i = 1; i < nE; i++) if (E[i].f < E[i - 1].f) return null;
    return { E, nE, tol, sd, lo: nE ? E[0].f : 0, hi: nE ? E[nE - 1].f : 0, lm: E.map(e => Math.log(Math.max(0.1, 1 - e.c))), tm: E.map(() => new Map()), lf: nE ? Math.log(Math.max(0.1, 1 - (E[0].c || 0.5))) : 0 };
  }
  function coinLogP(D, Q) {
    const E = Q.E, nE = Q.nE, nD = D.length, tol = Q.tol, sd = Q.sd; if (!nE) return 0;
    for (let i = 1; i < nD; i++) if (D[i] < D[i - 1]) return coinLog(D, E, tol, sd);
    let w = 0, j = 0; const lo = Q.lo, hi = Q.hi;
    for (let i = 0; i < nE; i++) { const e = E[i], x = e.f; while (j + 1 < nD && D[j + 1] <= x) j++;
      let dn = 1e9, Dn = null; if (nD) { dn = Math.abs(D[j] - x); Dn = D[j]; if (j + 1 < nD) { const a = Math.abs(D[j + 1] - x); if (a < dn) { dn = a; Dn = D[j + 1]; } } }
      const near = dn <= tol;
      if ((e.d === true && !near) || (e.d === false && near)) w += Q.lm[i];
      else if (sd && e.d === true) { const M = Q.tm[i]; let v = M.get(Dn); if (v === undefined) { v = Math.log(Math.max(0.1, Math.exp(-dn * dn / (2 * sd * sd)))); M.set(Dn, v); } w += v; } }
    let i = 0;
    for (let k = 0; k < nD; k++) { const f = D[k]; if (!(f >= lo - 1 && f <= hi + 1)) continue; while (i + 1 < nE && E[i + 1].f <= f) i++;
      if (!(Math.abs(f - E[i].f) <= tol || (i + 1 < nE && Math.abs(f - E[i + 1].f) <= tol))) w += Q.lf; }
    return w;
  }
  /* the relock: the stream from an anchor seed, n in [lo, hi] draws on, is the state at the start of page frame g0 (2 frames before the
   * first coin start read: E's first drawing start); its coin tick nc within +-1.5 of that start; kind: 'lantern' (Big Lantern Ghost),
   * 'bits' (Crystal King: no bits or 3 at any phases), null. Every candidate is weighed by the coin starts E [{ f (page frames), d (drew),
   * c }] (coinLog, sd the v309 timing weight). Two passes: the first 3 starts on every candidate, then all of them on those within 4 nats
   * of the best. opt: { prior(n) (log weight), keep (400), drop (9) } -> { states [{ s, nc, lantern, bits, n, lw, w }], g0, n, top } */
  function relock(anchor, lo, hi, E, kind, opt) {
    opt = opt || {}; const sd = opt.sd != null ? opt.sd : 0.5, drop = opt.drop || 9;
    const Ed = E.filter(e => e.d != null); if (!Ed.length) return null;
    const first = Ed.find(e => e.d === true) || Ed[0], g0 = Math.floor(first.f) - 2;
    const ncs = []; for (let k = Math.max(0, Math.floor(first.f - 1.5 - g0)); k <= Math.ceil(first.f + 1.5 - g0); k++) ncs.push(k);
    const E0 = Ed.map(e => ({ f: e.f - g0, d: e.d, c: e.c })), E3 = E0.slice(0, 3);
    const span = Math.ceil(E0[E0.length - 1].f) + 4, span3 = Math.ceil(E3[E3.length - 1].f) + 4;
    const kinds = kind === 'lantern' ? [{ lantern: true }] : kind === 'bits' ? BITSETS.map(b => (b ? { bits: b } : {})) : kind === 'bolts' ? (opt.phs || []).map(ph => (Array.isArray(ph) ? { ph } : ph)) : [{}];
    let s = anchor >>> 0; for (let i = 0; i < lo; i++) s = adv(s);
    const pass1 = []; let best1 = -Infinity, n = 0; const scr = kinds.map(kd => Object.assign({ s: 0, nc: 0 }, kd)), Q3 = coinPrep(E3, 1.5, sd);
    for (let k = lo; k <= hi; k++, s = adv(s)) {
      const pr = opt.prior ? opt.prior(k) : 0; if (pr === -Infinity) continue;
      for (const nc of ncs) for (let q = 0; q < kinds.length; q++) {
        const kd = kinds[q], z = scr[q]; z.s = s; z.nc = nc;     // (v326: the candidate's copy made only when it is kept)
        n++; const p0 = pr + (kd.ppr || 0), D3 = coinDraws(z, span3), lw = p0 + (Q3 ? coinLogP(D3, Q3) : coinLog(D3, E3, 1.5, sd));     // v317: kd.ppr, a kind's own prior (the lightning's phase)
        if (lw < best1 - 4) continue; if (lw > best1) best1 = lw; const o = Object.assign({ s, nc, n: k }, kd, { pr: p0 }); o.lw = lw; pass1.push(o);
      }
    }
    const pool = pass1.filter(o => o.lw >= best1 - 4);
    return Object.assign(rescore({ pool, g0, n }, E, opt), { n });
  }
  /* the survivors of the first 3 starts (R.pool) weighed again on every start read so far (E on the same clock; g0 kept) */
  function rescore(R, E, opt) {
    opt = opt || {}; const sd = opt.sd != null ? opt.sd : 0.5, drop = opt.drop || 9, g0 = R.g0;
    const E0 = E.filter(e => e.d != null).map(e => ({ f: e.f - g0, d: e.d, c: e.c })), span = Math.ceil(E0[E0.length - 1].f) + 4;
    let best = -Infinity; const pool = R.pool, LW = new Float64Array(pool.length);
    const Q = coinPrep(E0, 1.5, sd);
    for (let i = 0; i < pool.length; i++) { const o = pool[i], D = cdUpTo(o, span), lw = o.pr + (Q ? coinLogP(D, Q) : coinLog(D, E0, 1.5, sd)); LW[i] = lw; if (lw > best) best = lw; }
    // (v326: the kept ones' copies only, in the stable sort's order: the K best by lw, ties in the pool's order)
    const K = opt.keep || 400; let ix = []; for (let i = 0; i < pool.length; i++) if (LW[i] >= best - drop) ix.push(i);
    if (ix.length > K) { const v = Float64Array.from(ix, i => LW[i]).sort(), cut = v[v.length - K]; let nEq = 0; for (let k = v.length - K; k < v.length && v[k] === cut; k++) nEq++;
      const top = []; for (const i of ix) { if (LW[i] > cut) top.push(i); else if (LW[i] === cut && nEq > 0) { top.push(i); nEq--; } } ix = top; }
    ix.sort((a, b) => LW[b] - LW[a]); const keep = ix.slice(0, K).map(i => Object.assign({}, pool[i], { lw: LW[i] }));
    let z = 0; keep.forEach(c => { c.w = Math.exp(c.lw - best); z += c.w; }); keep.forEach(c => { c.w /= z; });
    return { states: keep, g0, n: R.n, best, top: keep[0] ? keep[0].w : 0, pool: R.pool, nE: E0.length };
  }
  // the same game state reached by two candidates: merged by the state 8 frames on
  function merge(S) {
    const by = new Map(); for (const c of S) { const q = idle(c, 8), key = q.s + ':' + q.nc + ':' + (q.bits || []).join('') + (q.lantern ? 'L' : '') + (q.ph ? ':' + q.ph.join(',') : ''); const o = by.get(key); if (o) o.w += c.w; else by.set(key, Object.assign({}, c)); }
    return [...by.values()].sort((a, b) => b.w - a.w);
  }
  /* the hits table: per state (at page frame g0), the hits for the target A on each page frame from - 1 .. from + N (row[i]: frame
   * from - 1 + i); c the turn: { v, H0, P, B, hp } (an H0 list: every H0 weighed alike, the row its mean is not taken: the lowest) */
  function table(S, g0, from, N, c) {
    const H0 = c.H0, k0 = typeof H0 === 'number' && H0 > 0 ? H0 : 0;     // v326: the frames before the first hit are idle (bounces from there on: A = -H0)
    return S.map(o => { let q = idle(o, Math.max(0, from - 1 - g0) + k0); const row = new Uint8Array(N + 2);
      for (let i = 0; i < N + 2; i++) { row[i] = bounces(q, -k0, c); q = idle(q, 1); }
      return row; });
  }
  /* P(hits >= need) for the A on each frame, with the press spread PD [[e, q]] (e in -1..+1 read off the row's neighbours) */
  function chances(S, T, need, PD) {
    const N = T[0] ? T[0].length - 2 : 0, p = new Float64Array(N), pp = new Float64Array(N); let W = 0; S.forEach(o => { W += o.w; });
    S.forEach((o, j) => { const r = T[j], w = o.w / W; for (let i = 0; i < N; i++) { if (r[i + 1] >= need) pp[i] += w;
      for (const [e, q] of PD) { const k = Math.max(0, Math.min(N + 1, i + 1 + e)); if (r[k] >= need) p[i] += w * q; } } });
    return { p, pp };
  }
  /* the plan: the earliest frame from `earliest` whose chance reaches aim; none: the best one (honestly not aimed). -> { A, p, pp, aimed, wait } */
  function plan(C, from, earliest, aim, last) {
    const N = C.p.length, i0 = Math.max(0, earliest - from), lim = last != null ? Math.min(N - 1, last - from) : N - 1; if (i0 > lim) return null;
    for (let i = i0; i <= lim; i++) if (C.p[i] >= aim) return { A: from + i, p: C.p[i], pp: C.pp[i], aimed: true, wait: i - i0 };
    let b = i0; for (let i = i0; i <= lim; i++) if (C.p[i] > C.p[b] + 1e-9) b = i;
    return { A: from + b, p: C.p[b], pp: C.pp[b], aimed: false, wait: b - i0 };
  }
  /* Crystal King: the bounces a turn needs so that the HP left can still go with `later` turns of `m` bounces each at the later B */
  function ckNeed(hpLeft, B, later, Blater, m) {
    const rest = later * dmgOf(m, Blater);
    for (let n = 1; n <= 40; n++) if (dmgOf(n, B) + rest >= hpLeft) return n;
    return 40;
  }
  /* the 'fewest bounces' plans for the turns left: every split (n per turn, B per turn) reaching hpLeft with the fewest total bounces,
   * then the most even (the likeliest) first -> [[n1, n2, ...], total damage] */
  function ckSplits(hpLeft, Bs, maxN) {
    maxN = maxN || 10; const out = []; const rec = (i, acc, dmg) => { if (i === Bs.length) { if (dmg >= hpLeft) out.push([acc.slice(), dmg]); return; }
      for (let n = 1; n <= maxN; n++) { acc.push(n); rec(i + 1, acc, dmg + dmgOf(n, Bs[i])); acc.pop(); } };
    rec(0, [], 0);
    const tot = a => a.reduce((x, y) => x + y, 0), spread = a => Math.max(...a) - Math.min(...a);
    out.sort((a, b) => tot(a[0]) - tot(b[0]) || spread(a[0]) - spread(b[0]) || b[1] - a[1]);
    const t0 = out.length ? tot(out[0][0]) : 0; return out.filter(r => tot(r[0]) <= t0 + 1);
  }
  /* the line read's anchor for a short line (General Guy: 7 glyphs, 14 bits a frame): two frames in a row, the second's bits 2n + 1 draws
   * after the first's block start (its n glyphs' pairs, then the step); a coin between them breaks the pair (the next pair is tried).
   * S: shake_core (SHK.AC); C: SHK.plan's chain (full glyph lists) -> [cons] (24+ bits each, at most 4) */
  function linePairs(S, C) {
    const out = [];
    for (let j = 0; j + 1 < C.length && out.length < 4; j += 2) { const a = C[j], b = C[j + 1]; if (b.f !== a.f + 1) continue; const abs = [], nA = 2 * a.list.length;
      a.list.forEach((k, i) => { for (let x = 0; x < 2; x++) if (a.abs[k][x] != null) { const [p, q] = S.AC(2 * i + x + 1); abs.push({ a: p, c: q, b: a.abs[k][x] }); } });
      b.list.forEach((k, i) => { for (let x = 0; x < 2; x++) if (b.abs[k][x] != null) { const [p, q] = S.AC(nA + 1 + 2 * i + x + 1); abs.push({ a: p, c: q, b: b.abs[k][x] }); } });
      if (abs.length >= 24) out.push({ A: j, abs, pairs: [], nAbs: abs.length }); }
    return out;
  }
  /* v313: Lava Piranha's phase 1 kill (the Bow route's T2) carried to T3's menu, exactly (emulator: 5 seeds, kill on the chain's last hit and
   * before it, the menu's seed and frame right every time). The kill does not stop a chain still going: the next roll and one more hit
   * (no damage), then the end. After the chain's last hit: the phase change's own draws (LPT: [frame after the last hit, maxes]: lava,
   * smoke; after the coin), the coin and the step every frame; T3's menu opens 613 frames after the last hit, no input on the way.
   * o: the state at frame 0 (T2's), A: the target A, c: T2's turn (hp: the HP left) -> { s, nc, f }: the state at the menu frame f. */
  const LPT = new Map(JSON.parse('[[174,"10000.60.2000"],[175,"10000.60.2000"],[176,"10000.60.2000"],[177,"10000.60.2000"],[178,"10000.60.2000"],[179,"10000.60.2000"],[180,"10000.60.2000"],[181,"10000.60.2000"],[182,"10000.60.2000"],[183,"10000.60.2000"],[184,"10000.60.2000"],[185,"10000.60.2000"],[186,"10000.60.2000"],[187,"10000.60.2000"],[188,"10000.60.2000"],[189,"10000.60.2000"],[190,"10000.60.2000"],[191,"10000.60.2000"],[192,"10000.60.2000"],[193,"10000.60.2000"],[194,"10000.60.2000"],[195,"10000.60.2000"],[492,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[493,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[494,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[495,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[496,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[497,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[498,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[499,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[500,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[501,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[502,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[503,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[504,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[505,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[506,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[507,"70.80.20.40.20.30.15.15"],[522,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[523,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[524,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[525,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[526,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[527,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[528,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[529,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[530,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[531,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[532,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[533,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[534,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[535,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[536,"70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15.70.80.20.40.20.30.15.15"],[537,"70.80.20.40.20.30.15.15"]]').map(([f, m]) => [f, m.split('.').map(Number)]));
  function lpCarry(o, A, c) {
    const th = thresholds(c.v), H0 = c.H0, P = c.P, B = c.B, hp = c.hp == null ? Infinity : c.hp;
    let s = o.s >>> 0, nc = o.nc, n = 0, last = false, dealt = 0, killed = false, end = null;
    for (let f = 0; f < A + H0 + P * 64 + 700; f++) {
      if (end != null && f === end + 613) return { s, nc: nc - f, f, kill: dealt >= hp };
      if (end == null && n >= 1 && !last && f === A + H0 + P * n - 1) { const r = rint(s, 100); s = r[0]; if (r[1] > th[n - 1] || killed) last = true; }
      if (end == null && f === A + H0 + P * n) { const d = Math.max(1, B - n); for (let i = nsparks(d); i > 0; i--) s = ri(s, 359); dealt += d; n++; if (last) end = f; else if (dealt >= hp) killed = true; }
      if (f === nc) { s = ri(s, 100); nc = f + (RV >= 70 ? 48 : 24); }
      if (end != null) { const m = LPT.get(f - end); if (m) for (let i = 0; i < m.length; i++) s = ri(s, m[i]); }
      s = step(s);
    }
    return null;
  }
  /* carried candidates [{ s, nc, w, at }] (at: the frame of their menu on the stretch's clock, the state's frame 0) weighed by the stretch's
   * starts E (that clock); every one is then brought to the latest menu frame g0 (a menu's frames draw the coin and the step only)
   * -> { g0, best, states [{ s, nc, w, lw }] } */
  function carryWeigh(C, E, sd) {
    const g0 = Math.max(...C.map(c => c.at)), Ed = E.filter(e => e.d != null), lastF = Ed.length ? Ed[Ed.length - 1].f : g0;
    const out = C.map(c => { const o = { s: c.s >>> 0, nc: c.nc, ph: c.ph }, D = coinDraws(o, Math.max(0, Math.ceil(lastF - c.at) + 4)).map(f => f + c.at);
      const lw = Math.log(c.w) + coinLog(D, Ed, 1.5, sd == null ? 0.5 : sd), q = idle(o, g0 - c.at); return { s: q.s, nc: q.nc, ph: q.ph, lw, at: c.at, tag: c.tag }; });
    const best = Math.max(...out.map(x => x.lw)); let z = 0; out.forEach(x => { x.w = Math.exp(x.lw - best); z += x.w; }); out.forEach(x => { x.w /= z; });
    return { g0, best, states: out.sort((a, b) => b.w - a.w) };
  }
  /* v315: General Guy's T5 roll (bomb on 60+). From Mario's Power Bounce on the tank to General Guy's roll nothing draws but the step, the
   * coin and the text's printing (rand_int(15) a glyph): "ムキィー!!" (6) on Electro Dash's A + 215.., his complaint page 1 (38) from the
   * A closing it + 8, one a frame (an A while it prints draws the rest that frame), page 2 (35: 5 from its A + 13, 30 from + 28) the same;
   * the roll 27 frames after the A that closes page 2, first in its frame (emulator, glpb gg_roll.py). The text's frames move the coin only
   * when a coin draw falls among them (its value, then maybe its next tick). sc: { eda (Electro Dash's target A), a1 (closes the first box),
   * h2 (an A while page 1 prints, or null), a2 (closes page 1), h3 } (frames from frame 0 of o); A: Mario's target A; c: the tank turn.
   * -> { v: Int16Array (the roll's value if drawn on frame F0 + i), F0, end3 (page 2 printed) } */
  function ggSim(o, A, c, sc, F0, N) {
    const th = thresholds(c.v), H0 = c.H0, P = c.P, B = c.B; let s = o.s >>> 0, nc = o.nc, n = 0, last = false, end = null;
    const bl = new Map(), add = (f, k) => bl.set(f, (bl.get(f) || 0) + k);
    for (let i = 0; i < 6; i++) add(sc.eda + 215 + i, 1);
    // a page: segments [start offset, glyphs] one a frame; an A while it prints (h, from fast0 on) prints 12 a frame from max(h, fast0), a
    // segment's end ending the frame (emulator: page 1 hurried on its A + 6, page 2 from its A + 8 however early the A)
    const page = (a, segs, fast0, h) => { let endF = a; const fs = h != null ? Math.max(h, a + fast0) : Infinity; let f = null, inFrame = 0;
      for (const [o, k] of segs) { let base = a + o, i = 0;
        while (i < k) { if (f == null || f < base) { f = base; inFrame = 0; }
          if (f >= fs) { const take = Math.min(12 - inFrame, k - i); add(f, take); i += take; inFrame += take; endF = f; if (inFrame >= 12 && i < k) { f++; inFrame = 0; } }
          else { add(f, 1); i++; endF = f; f++; inFrame = 0; } }
        if (f != null && f >= fs) { f = endF + 1; inFrame = 0; } }
      return endF; };
    page(sc.a1, [[8, 38]], 6, sc.h2);
    const end3 = page(sc.a2, [[13, 5], [28, 30]], 8, sc.h3);
    const v = new Int16Array(N).fill(-1);
    for (let f = 0; f < F0 + N; f++) {
      if (f >= F0) v[f - F0] = rint(s, 100)[1];
      if (end == null && n >= 1 && !last && f === A + H0 + P * n - 1) { const r = rint(s, 100); s = r[0]; if (r[1] > th[n - 1]) last = true; }
      if (end == null && f === A + H0 + P * n) { const d = Math.max(1, B - n); for (let i = nsparks(d); i > 0; i--) s = ri(s, 359); n++; if (last || f === sc.end) end = f; }     // (sc.end: a chain ended by a missed press, tests)
      const k = bl.get(f); if (k) for (let i = 0; i < k; i++) s = ri(s, 15);
      if (f === nc) { s = ri(s, 100); nc = f + (RV >= 70 ? 48 : 24); }
      s = step(s);
    }
    return { v, F0, end3, chainEnd: end };
  }
  /* v315: the beep for the A that closes General Guy's last box. Every kept T5 state x Mario's press spread x NS sampled paces of the presses
   * the runner makes at will (pace: Electro Dash's target A d1 after Watt's menu, the A closing "ムキィー!!" r1 after it printed, page 1
   * hurried with h2, page 2's A r2 after page 1, page 2 hurried with h3) -> P(bomb) per closing frame with the press spread; the first
   * closing frame from the 85th percentile of page 2's end reaching aim, else the best in W frames.
   * -> { c (closing frame, the states' clock), p, cmin, pBlind } */
  const GG_PACE = { d1: [45, 210], r1: [10, 90], hurry: 0.5, h2: [3, 30], r2: [10, 90], h3: [3, 50], mash: 0.3, k: [4, 10] };
  function ggChainEnd(o, A, c) { const th = thresholds(c.v); let s = o.s >>> 0, nc = o.nc, n = 0, last = false;
    for (let f = 0; f < A + c.H0 + c.P * 64; f++) {
      if (n >= 1 && !last && f === A + c.H0 + c.P * n - 1) { const r = rint(s, 100); s = r[0]; if (r[1] > th[n - 1]) last = true; }
      if (f === A + c.H0 + c.P * n) { const d = Math.max(1, c.B - n); for (let i = nsparks(d); i > 0; i--) s = ri(s, 359); n++; if (last) return f; }
      if (f === nc) { s = ri(s, 100); nc = f + (RV >= 70 ? 48 : 24); } s = step(s); }
    return null; }
  /* a pace: a reader (an A after reading each box, page 1 / 2 hurried or not) or a masher (A every k frames through the text) -> the
   * presses and page 2's end (end3: the first frame the closing A works) */
  function ggScen(end, R, pace) {
    pace = pace || GG_PACE; const U = ([a, b]) => a + Math.floor(R() * (b - a + 1)), eda = end + 52 + U(pace.d1), b1 = eda + 220;
    if (R() < pace.mash) { const k = U(pace.k), ph = U([1, k]); let f = b1 + ph; const a1 = f, h2 = a1 + k, e1 = Math.max(h2, a1 + 6) + 3; while (f < e1 + 1) f += k;
      const a2 = f, h3 = a2 + k, e3 = Math.max(h3, a2 + 8) + 3; return { eda, a1, h2, a2, h3, end3: e3, mash: k }; }
    const a1 = b1 + U(pace.r1), p1 = a1 + 8, h2 = R() < pace.hurry ? a1 + 6 + U(pace.h2) : null, e1 = h2 != null && h2 < p1 + 37 ? h2 + 3 : p1 + 37;
    const a2 = e1 + U(pace.r2), h3 = R() < pace.hurry ? a2 + 8 + U(pace.h3) : null, e3 = h3 != null && h3 < a2 + 85 ? h3 + 3 : a2 + 85;
    return { eda, a1, h2: h2 != null && h2 < p1 + 37 ? h2 : null, a2, h3: h3 != null && h3 < a2 + 85 ? h3 : null, end3: e3 };
  }
  function ggPlan(S, g0, A, c, PD, opt) {
    opt = opt || {}; const NS = opt.ns || 24, W = opt.w || 300, aim = opt.aim || 0.85, K = opt.k || 24;
    let seed = opt.seed || 12345; const R = () => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed / 4294967296; };
    const runs = [], ends3 = [];
    for (const o of S.slice(0, K)) for (const [e, we] of PD) { const end = ggChainEnd(o, A - g0 + e, c); if (end == null) continue;
      for (let k = 0; k < NS; k++) { const sc = ggScen(end, R, opt.pace); ends3.push(sc.end3); runs.push({ o, e, w: o.w * we / NS, sc }); } }
    if (!runs.length) return null;
    ends3.sort((a, b) => a - b); const cmin = ends3[Math.floor(0.85 * (ends3.length - 1))] + 1, N = W + 8, F0 = cmin + 27 - 4;
    const P = new Float64Array(W); let tot = 0;
    for (const r of runs) { tot += r.w; const v = ggSim(r.o, A - g0 + r.e, c, r.sc, F0, N).v;
      for (let i = 0; i < W; i++) { const cl = cmin + i; let q = 0; for (const [ec, wc] of PD) { const F = cl + ec + 27 - F0; if (F < 0 || F >= N) continue;
        q += wc * (cl + ec <= r.sc.end3 ? 0.4 : v[F] >= 60 ? 1 : 0); } P[i] += r.w * q; } }
    for (let i = 0; i < W; i++) P[i] /= tot;
    let b = 0; for (let i = 0; i < W; i++) { if (P[i] >= aim) { b = i; break; } if (P[i] > P[b]) b = i; }
    return { c: g0 + cmin + b, p: P[b], cmin: g0 + cmin, wait: b, P };
  }
  /* v316: the Close Call after a turn (charge_live/tools/gl_end REPORT.md, emulator). From frame 0 of o: Mario's chain (target A on A, c;
   * null: no chain), then only the step and the coin until the lever K (the turn's last confirm: Bow's do-nothing, ...), then the enemy:
   * spec.T0 (no AI draw: Jr. Troopa's Leap): the Close Call roll rand_int(100) on K + T0; else the AI on K + spec.AI: [recover: RandInt(100),
   * a 2nd if < 75] [starrod: RandInt(100) < srChance: he recasts, no attack] RandInt(80) < 20 Body Slam (if slamOk) else RandInt(60) < 20
   * Claw (if clawOk) else Fire Breath; the roll on AI + spec.T[attack]. Each draw first in its frame. -> { atk, v (the roll; < 30 dodges) } */
  /* v325 spec.rolls (Lava Piranha's triple Close Call, emulator tools/glpb/lp3cc): one Close Call roll per attack on K + rolls[i], each first
   * in its frame, the next only after a dodge -> { atk: 'lp3', v, k: the roll that ended it } (v < 30: all dodged); spec.post [[rel, mx...]]:
   * the attacks' own draws on K + rel after the coin (before the step) */
  function ccRoll(o, A, c, K, spec) {
    const th = c ? thresholds(c.v) : null, hp = c && c.hp != null ? c.hp : Infinity; let s = o.s >>> 0, nc = o.nc, n = 0, last = false, dealt = 0, done = !c, atk = null, tcc = null;
    const EV = new Map(); for (const [rel, mx, cnt] of spec.ev || []) { const k = K + rel; EV.set(k, (EV.get(k) || []).concat(Array(cnt || 1).fill(mx))); }     // v317: the turn's own draws on lever + rel (bolts first)
    const R3 = spec.rolls || null, POST = spec.post ? new Map(spec.post.map(([rel, ...m]) => [K + rel, m])) : null; let ri = 0;
    let tm = null, vcc = null;     // v317 spec.menu: a dodge carried on to the next menu (tm = the roll + menu[attack]): the state at its start
    for (let f = 0; f < K + 800; f++) {
      if (tm != null && f === tm) return { atk, v: vcc, hits: n, f: tm, s, nc: nc - tm, ph: o.ph ? [(o.ph[0] + tm) % 130, (o.ph[1] + tm) % 220] : undefined };
      if (o.ph) s = bolt(s, o, f);
      { const m = EV.get(f); if (m) for (const x of m) s = rint(s, x)[0]; }
      if (!done && n >= 1 && !last && f === A + c.H0 + c.P * n - 1) { const r = rint(s, 100); s = r[0]; if (r[1] > th[n - 1]) last = true; }
      if (!done && f === A + c.H0 + c.P * n) { const d = Math.max(1, c.B - n); for (let i = nsparks(d); i > 0; i--) s = rint(s, 359)[0]; dealt += d; n++; if (last || dealt >= hp) done = true; }
      if (spec.T0 != null && f === K + spec.T0) return { atk: 'leap', v: rint(s, 100)[1], hits: n };
      if (spec.T0 == null && f === K + spec.AI) {
        if (spec.recover) { let r = rint(s, 100); s = r[0]; if (r[1] < 75) s = rint(s, 100)[0]; }
        if (spec.starrod) { const r = rint(s, 100); s = r[0]; if (r[1] < (spec.srChance || 0)) return { atk: 'starrod', v: null, hits: n }; }
        let r = rint(s, 80); s = r[0];
        if (r[1] < 20 && spec.slamOk !== false) atk = 'slam'; else { r = rint(s, 60); s = r[0]; atk = r[1] < 20 && spec.clawOk !== false ? 'claw' : 'fire'; }
        tcc = f + spec.T[atk];
      }
      if (R3 && f === K + R3[ri]) { const r = rint(s, 100); if (r[1] >= 30 || ri === R3.length - 1) return { atk: 'lp3', v: r[1], k: ri, hits: n }; s = r[0]; ri++; }
      if (tcc != null && f === tcc && tm == null) { const r = rint(s, 100); if (!spec.menu || r[1] >= 30) return { atk, v: r[1], hits: n }; s = r[0]; vcc = r[1]; tm = f + spec.menu[atk]; }
      if (f === nc) { const r = rint(s, 100); s = r[0]; nc = f + (r[1] >= 70 ? 48 : 24); }
      if (POST) { const m = POST.get(f); if (m) for (let i = 0; i < m.length; i++) s = rint(s, m[i])[0]; }
      s = step(s);
    }
    return null;
  }
  /* the lever's outcome on frames from - 1 .. from + N (the chain done: only the coin and the step before the lever) for one state at g0:
   * 1 = the Close Call dodges (and spec.need passes) -> Uint8Array(N + 2). Incremental: the state on the lever frame, then the turn. */
  // v317: spec.ev's draws before the lever (a Shell Shot's reticle on the target A + 19): the state from that frame on; spec.holds (the
  // target A this many frames before the lever, each alike) -> the row holds the share of holds that dodge
  function ccRows(o, g0, from, N, spec) {
    const H = spec.holds || [null], row = new Float32Array(N + 2);
    for (const h of H) {
      const sp = h == null ? spec : Object.assign({}, spec, { ev: (spec.ev || []).map(e => (e[3] === 'hold' ? [e[0] - h, e[1], e[2]] : e)) });
      const m = Math.min(0, ...(sp.ev || []).map(e => e[0])); let q = idle(o, Math.max(0, from - 1 + m - g0));
      for (let i = 0; i < N + 2; i++) {
        const r = ccRoll(q, -1e9, null, -m, sp); if (r && r.v != null && r.v < 30 && (!sp.need || sp.need(r))) row[i] += 1 / H.length;
        q = idle(q, 1);
      }
    }
    return row;
  }
  /* the lever's plan: P(dodge) per lever frame K in [from, from + N) over the states (at g0) with the press spread PD -> { K, p, aimed,
   * wait, P } (the first frame reaching aim, else the best) */
  function ccPlan(S, g0, spec, from, N, PD, aim) {
    const p = new Float64Array(N); let W = 0; S.forEach(o => { W += o.w; });
    for (const o of S) { const w = o.w / W, row = ccRows(o, g0, from, N, spec);
      for (let i = 0; i < N; i++) for (const [e, q] of PD) { const j = i + 1 + e; if (j >= 0 && j < N + 2 && row[j]) p[i] += w * q * row[j]; } }
    let b = 0; for (let i = 0; i < N; i++) { if (p[i] >= aim) { b = i; break; } if (p[i] > p[b]) b = i; }
    return { A: from + b, p: p[b], aimed: p[b] >= aim, wait: b, P: p };
  }
    // v325: Lava Piranha phase 1's enemy phase after Mario's T1 (Lava Piranha's Spit Fire, then each Lava Bud's Petit Piranha: all three on
  // Mario, no AI draw) from the partner's Do Nothing A on K (Watt or Bow alike; tools/glpb/lp3cc: 40 + 12 forced-dodge runs, 7 natural triples)
  const LP3 = { rolls: [72, 182, 326], post: [[307, 64, 64], [325, 360].concat(Array(16).fill(64))] };
  /* v328: Mario's (Super) Jump Charge rays as the reader's kernel models them (kernel.c full: energy_in_out(6) A on frame 0, B on frame 3,
   * each rand_int(360) + 10 x [rand_int(10), rand_int(10)], a part's rand_int(359) each time its 10-frame counter wraps; the coin on q, then
   * 24 / 48 frames on; the step): from the read's seed (frame 0) and first coin frame q -> the state `upto` frames on ({ s, nc }) */
  function chgAfter(seed, q, upto) {
    let s = seed >>> 0, cn = q; const E = [];
    const init = () => { s = ri(s, 360); const p = []; for (let i = 1; i <= 10; i++) { s = ri(s, 10); const sp = RV; s = ri(s, 10); p.push({ u: -RV }); } E.push({ life: 45, p }); };
    const upd = e => { e.life--; if (e.life < 0) return; for (const p of e.p) { p.u++; if (p.u >= 10) { p.u = 0; s = ri(s, 359); } } };
    for (let n = 0; n < upto; n++) {
      if (n === 0) init(); if (n === 3) init();
      if (n === cn) { s = ri(s, 100); cn = n + (RV >= 70 ? 48 : 24); }
      if (E[0]) upd(E[0]); if (n >= 3 && E[1]) upd(E[1]);
      s = step(s);
    }
    return { s, nc: cn - upto };
  }
  const API = { tuffN, tuffMax, chgAfter, LP3, nbolts, P130, P220, ccRoll, ccRows, ccPlan, ggPlan, ggScen, ggChainEnd, GG_PACE, ggSim, lpCarry, carryWeigh, linePairs, adv, rint, BITSETS, extra, nsparks, thresholds, dmgOf, bounces, idle, coinDraws, coinLog, relock, rescore, merge, table, chances, plan, ckNeed, ckSplits };
  API.src = () => '(' + GLBCORE.toString() + ')(self);';     // v326: this module's text for the relocks' workers (glpb_relockw.js)
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else G.GLB = API;
})(typeof window !== 'undefined' ? window : globalThis);
