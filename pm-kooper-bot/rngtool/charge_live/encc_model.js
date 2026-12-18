//@ ChargeTime v307 (Any% English, Crooked Cartridge, US version): the two kzn_03 Spike Top fights - the model. Pure: node (module.exports)
//@ and the page (window.ECM). The US First Strike banner's read (absolute bits off the template), the carry from the banner's last frame to the
//@ Fright Jar's rolls, and the planner. README "v307".
/* The banner: MSG_Menus_PlayerFirstStrike (US 0x1D00AC) "[Shake]You made the First Strike!!": 23 shaking glyphs, 2 draws each (x, then y:
 * rand_int(10000) % 2) on every frame it is drawn. It is up 40 frames: 3 slide-in frames draw the glyphs right of the screen's left edge
 * (13, 17, 21: msg_draw's clip, charPosX + width > 0), then 37 frames of all 23 (the first of them still 40 game px left, then 36 at rest).
 * A banner frame draws [coin (its 24 / 48 tick schedule)] [step: rand_int(1)] [the 46 shake draws]; on console other world draws come and go
 * during the banner (0-5 a banner, the gaps take them), none after it.
 * After the banner's last frame L, tick by tick (one pass of step_game_loop; the console runs one a frame after the load):
 *   [battle scripts: the jump's 6 x rand_int(359) hit stars on tick STAR] [the HUD coin: rand_int(100) on its tick, next in 24 or 48 (>= 70)]
 *   [step]. The Fright Jar's final A (the target screen) on tick a: ItemSpookEnemy's rand_int(99) for each target, in target order, on tick
 *   a + 122, before that tick's coin and step. A target flees on roll < its spook chance (Spike Top 60, Lava Bubble 50).
 * Console (12-17 22:55 / 22:57 clips, the seed watch): tick T shows on the picture L + T + D (D 2 after the jump, 3 after the hammer). The
 * emulator (debug core) runs two double ticks in the load instead: STAR 30 and D -2 there (opt.env 'emu'). */
(function (G) {
  'use strict';
  const MUL = 0x5D588B65, MSK = 0xFFFFFFFF;
  const adv = s => (Math.imul(s, MUL) + 1) >>> 0;
  function rint(s, mx) {
    if (!mx) return [s, 0];
    const m = mx === 1 ? 1000 : mx === 100 ? 1009 : mx, d = Math.floor(MSK / (m + 1)) || 1; let v;
    do { s = adv(s); v = Math.floor(s / d); } while (v > m);
    return [s, mx === 1 ? (v >= 501 ? 1 : 0) : mx === 100 ? Math.floor(v / 10) : v];
  }
  const step = s => rint(s, 1)[0];
  const BAN = { NG: 23, SLIDE: [13, 17, 21], N: 40, STATIC: 36 };
  const LAG = 122;           // the final A -> the rolls (ticks)
  const ENV = { console: { f1: { D: 2, star: 28 }, f2: { D: 3, star: null } }, emu: { f1: { D: -2, star: 30 }, f2: { D: -2, star: null } } };
  const FIGHTS = {
    f1: { id: 'f1', mode: 'jump', what: 'top-left Spike Top: jump First Strike → T1 Fright Jar', thr: [60, 50], names: ['Spike Top', 'Lava Bubble'], menu: 105, menuMin: 30 },
    f2: { id: 'f2', mode: 'hammer', what: 'top-right Spike Top: hammer First Strike → T1 Fright Jar', thr: [60, 60], names: ['Spike Top', 'Spike Top'], menu: 77, menuMin: 30 },
  };
  const envOf = (fight, env) => (ENV[env || 'console'] || ENV.console)[fight.id || fight];
  const DIV = Math.floor(MSK / 10001);
  function bitsEnd(s, n) { for (let i = 0; i < n; i++) { let v; do { s = adv(s); v = Math.floor(s / DIV); } while (v > 10000); } return s; }
  /* each glyph's offset against the template patch + 3 x the template's own bit = 3 x bit + c (the frame's common offset): two clusters
   * px apart (gl_putrid.js absBits, the same rule) -> [[bx, by] | null] */
  function absBits(pres, tb, px, thr, conf) {
    px = px || 3; thr = thr || 0.6; const n = tb.length, abs = Array.from({ length: n }, () => [null, null]);
    for (let a = 0; a < 2; a++) { const v = []; for (let k = 0; k < n; k++) if (pres.sc[k] >= thr) v.push([k, pres.loc[k][a] + px * tb[k][a]]);
      if (v.length < 3) continue; let lo = 1e9, hi = -1e9; for (const [, x] of v) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
      if (hi - lo < px - 1 || hi - lo > px + 1.5) continue; const mid = (lo + hi) / 2;
      // conf: how far from the clusters' middle (px / 2 = on its cluster); the two cluster centres are the axis' common offset c and c + px
      let c0 = 0, n0 = 0; for (const [, x] of v) if (x <= mid) { c0 += x; n0++; } c0 = n0 ? c0 / n0 : lo;
      for (const [k, x] of v) { abs[k][a] = x > mid ? 1 : 0; if (conf) conf[k][a] = px / 2 - Math.min(Math.abs(x - c0), Math.abs(x - c0 - px)); } }
    return abs;
  }
  /* the anchor: the chain frame whose sure bits (conf >= SURE: within a capture px of its cluster's centre) are the most, ties to the frame
   * with the better glyph scores; its sure bits only -> kernel constraints ({ A, abs, pairs, nAbs }, SHK.anchorCons' form) */
  const SURE = 0.6;
  function anchorCons(C, AC) {
    let A = -1, nb = -1;
    C.forEach((c, j) => { let n = 0; for (let k = 0; k < BAN.NG; k++) for (let a = 0; a < 2; a++) if (c.abs[k][a] != null && c.conf[k][a] >= SURE) n++; if (n > nb || (n === nb && c.sc > C[A].sc)) { nb = n; A = j; } });
    const c = C[A], abs = [];
    c.list.forEach((k, i) => { for (let a = 0; a < 2; a++) if (c.abs[k][a] != null && c.conf[k][a] >= SURE) { const [x, y] = AC(2 * i + a + 1); abs.push({ a: x, c: y, b: c.abs[k][a] }); } });
    return { A, abs, pairs: [], nAbs: nb };
  }
  const ALL = Array.from({ length: BAN.NG }, (_, k) => k);
  /* the read's chain: fr [{ pres, t }] = the banner's distinct pictures at rest in order (a game frame shows on 2-3 capture pictures; the
   * console's capture also blends two frames now and then), tb -> [{ f (banner frame: the first picture at rest is frame `first`, 4 unless
   * the page saw frame 3 more than a frame and a half before it), list, abs, nvis, sc }]. Pictures whose bits agree with the one before
   * (SAME of the bits both have) are one frame (the better kept). Frames are counted, not timed (the console's frames are not even: a
   * 3-VI frame now and then); verify()'s wide pass and the gaps then say where a frame was never seen (fixFrames). */
  const FIRST = 4, LAST = BAN.N - 1, SAME = 0.85;
  function chainOf(fr, tb, first) {
    const out = [];
    for (const x of fr) {
      const conf = Array.from({ length: BAN.NG }, () => [0, 0]), abs = absBits(x.pres, tb, 3, 0.6, conf), sc = x.pres.sc.reduce((a, v) => a + v, 0), p = out[out.length - 1];
      if (p) { let n = 0, e = 0; for (let k = 0; k < BAN.NG; k++) for (let a = 0; a < 2; a++) if (abs[k][a] != null && p.abs[k][a] != null) { n++; if (abs[k][a] === p.abs[k][a]) e++; }
        if (n >= 10 && e >= SAME * n) { if (sc > p.sc) Object.assign(p, { abs, conf, sc, nvis: x.pres.sc.filter(v => v >= 0.6).length, t: x.t }); continue; } }
      out.push({ f: 0, j: out.length, list: ALL, abs, conf, sc, t: x.t, nvis: x.pres.sc.filter(v => v >= 0.6).length });
    }
    out.forEach((c, j) => { c.f = (first || FIRST) + j; c.j = j; });
    return out;
  }
  /* after the search: a gap of a whole frame's draws (46 + 1 or more) between two chain frames is a frame never seen: the labels after it
   * move on by one (each such gap) -> a copy of the chain with the true frame labels, the gaps per frame */
  function fixFrames(C, sol) {
    const D = C.map(c => Object.assign({}, c)); let add = 0;
    for (let i = 0; i < sol.gaps.length; i++) { const extra = Math.floor(Math.max(0, sol.gaps[i] - 1) / (2 * BAN.NG + 1)); add += extra; D[i + 1].f += add; }
    return D;
  }
  /* per seed read: s = the seed after the last chain frame F's block, pre = L - F (banner frames left, drawn but not read: the last one can
   * be under the load's black), and the coin's next tick after F (F's next frame is tick 1): a gap of 2+ between adjacent frames may be the
   * coin (then its own roll gives the next one, kept if it falls after F), or another world draw; ticks no gap explains keep a small
   * weight (WU) unless the gaps rule them out (a gap of 1 where the coin would be) */
  const WU = 0.15;
  function seedsOf(sols, C) {
    const out = [], F = C[C.length - 1].f, f0 = C[0].f;
    for (const sol of sols) {
      const j = C.length - 1, sF = bitsEnd(sol.s[j], 2 * BAN.NG), gapAt = new Map(), cand = new Map();
      for (let i = 0; i < sol.gaps.length; i++) if (C[i + 1].f - C[i].f === 1) gapAt.set(C[i + 1].f, sol.gaps[i]);
      for (let i = 0; i < sol.gaps.length; i++) if (C[i + 1].f - C[i].f === 1 && sol.gaps[i] >= 2) {
        const p = C[i + 1].f, v = rint(bitsEnd(sol.s[i], 2 * BAN.NG), 100)[1], nc = p + (v >= 70 ? 48 : 24) - F;
        if (nc >= 1) cand.set(nc, Math.max(cand.get(nc) || 0, 1));
      }
      for (let nc = 1; nc <= 48; nc++) {
        if (cand.has(nc)) continue;
        const ok = [24, 48].some(I => { const p = F + nc - I; if (p <= f0) return true; const g = gapAt.get(p); return g == null || g >= 2; });
        if (ok) cand.set(nc, WU);
      }
      out.push({ base: sol.s[0] >>> 0, s: sF, F, pre: Math.max(0, LAST - F), ncs: [...cand.entries()].map(([nc, w]) => ({ nc, w })) });
    }
    return out;
  }
  /* the states: one per (seed read, next coin, other world draws in the banner frames not read: 0 / 1 / 2, weights EXW, on console clip
   * 22:57 the last frame had one), w = the candidate's weight / the seeds read */
  const EXW = [1, 0.3, 0.1];
  function statesOf(seeds) {
    const S = []; for (const x of seeds) for (const c of x.ncs) for (let ex = 0; ex <= (x.pre ? 2 : 0); ex++) { const w = c.w * EXW[ex] / seeds.length;
      S.push({ s: x.s, nc: c.nc, pre: x.pre, ex, w0: w, w, base: x.base, key: x.s + ':' + c.nc + ':' + x.pre + ':' + ex }); }
    return S;
  }
  /* ticks after L: [stars on tick star] [coin on tick nc] [step]. The outcome table: ok[a - from] = both rolls under the thresholds when the
   * final A is on tick a (the rolls on tick a + 122, before its coin and step), a in [from, from + N); also the coin ticks (for the coin read) */
  function table(x, fight, from, N, opt) {
    const F = FIGHTS[fight.id || fight], E = envOf(F, opt && opt.env), ok = new Uint8Array(N), r1 = new Uint8Array(N), r2 = new Uint8Array(N), coins = [];
    let s = x.s, nc = x.nc; const pre = x.pre || 0, T1 = pre + from + N - 1 + LAG;
    for (let u = 1; u <= T1; u++) {
      const T = u - pre;
      if (T <= 0) {          // a banner frame after the last one read: [other world draws (ex, the first of them)] [coin] [step] [the shake]
        if (u === 1) for (let i = 0; i < (x.ex || 0); i++) s = adv(s);
        if (u === nc) { const r = rint(s, 100); s = r[0]; nc = u + (r[1] >= 70 ? 48 : 24); }
        s = bitsEnd(step(s), 2 * BAN.NG); continue;
      }
      const a = T - LAG - from;
      if (a >= 0 && a < N) { const p = rint(s, 99), q = rint(p[0], 99); r1[a] = p[1]; r2[a] = q[1]; ok[a] = p[1] < F.thr[0] && q[1] < F.thr[1] ? 1 : 0; }
      if (E.star != null && T === E.star) for (let i = 0; i < 6; i++) s = rint(s, 359)[0];
      if (u === nc) { const r = rint(s, 100); s = r[0]; nc = u + (r[1] >= 70 ? 48 : 24); coins.push(T); }
      s = step(s);
    }
    return { ok, r1, r2, coins, from, N };
  }
  // the rolls for the final A on tick a (no table)
  function rollsAt(x, fight, a, opt) { const t = table(x, fight, a, 1, opt); return [t.r1[0], t.r2[0], t.ok[0]]; }
  /* the coin's spin phase (CPH events, pictures from L: { f, d (drew), c }) against each state's coin ticks (picture = tick + D): the
   * v302 rule (gl_putrid.js coinFactor) */
  function coinFactor(D, E, tol) {
    tol = tol || 1.5; if (!E.length) return 1; let w = 1; const lo = E[0].f, hi = E[E.length - 1].f;
    for (const e of E) { const near = D.some(f => Math.abs(f - e.f) <= tol); if ((e.d === true && !near) || (e.d === false && near)) w *= Math.max(0.1, 1 - e.c); }
    for (const f of D) if (f >= lo - 1 && f <= hi + 1 && !E.some(e => Math.abs(f - e.f) <= tol)) w *= Math.max(0.1, 1 - (E[0].c || 0.5));
    return w;
  }
  function weigh(S, T, E, fight, opt) {
    const D = envOf(FIGHTS[fight.id || fight], opt && opt.env).D;
    S.forEach((x, i) => { x.w = x.w0 * (E.length ? coinFactor(T[i].coins.map(t => t + D), E) : 1); });
  }
  // the weighted chance per A tick (before the press spread)
  function chances(S, T) {
    const N = T[0].N, p = new Float64Array(N); let W = 0; S.forEach(x => { W += x.w; }); if (!(W > 0)) return p;
    S.forEach((x, i) => { const w = x.w / W; if (!(w >= 1e-6)) return; const o = T[i].ok; for (let a = 0; a < N; a++) if (o[a]) p[a] += w; });
    return p;
  }
  // the press spread PD ([[frames, p]]) with the tick -> picture offset's own doubt (+-1: DSP)
  const DSP = [[-1, 0.15], [0, 0.7], [1, 0.15]];
  function withD(PD) { const m = new Map(); for (const [d, p] of PD) for (const [e, q] of DSP) m.set(d + e, (m.get(d + e) || 0) + p * q); return [...m.entries()].sort((a, b) => a[0] - b[0]); }
  function spread(arr, PD) { const N = arr.length, o = new Float64Array(N); for (let i = 0; i < N; i++) { let v = 0; for (const [d, q] of PD) { const j = i + d; v += q * (j >= 0 && j < N ? arr[j] : 0); } o[i] = v; } return o; }
  // the raw window around tick i: consecutive ticks with chance >= half of tick i's
  function windowAt(p, i) { if (!(p[i] > 0)) return [i, i]; let lo = i, hi = i; while (lo > 0 && p[lo - 1] >= 0.5 * p[i]) lo--; while (hi < p.length - 1 && p[hi + 1] >= 0.5 * p[i]) hi++; return [lo, hi]; }
  /* the plan: the earliest tick (from `earliest` on) whose chance with the spread reaches aim; then up to keyF ticks on, one gain better
   * (the likeliest; ties to the wider window). None reaches aim: the best in the whole range (aimed: false). -> { A, p, raw, aimed, wait,
   * win: [first, last] tick of the raw window } */
  function plan(p, from, earliest, PD, opt) {
    opt = opt || {}; const aim = opt.aim != null ? opt.aim : 0.95, gain = opt.gain != null ? opt.gain : 0.05, keyF = opt.keyF != null ? opt.keyF : 90;
    const s = spread(p, withD(PD)), i0 = Math.max(0, earliest - from), N = s.length;
    const wl = i => { const [a, b] = windowAt(p, i); return b - a + 1; };
    const pick = (i, extra) => { const [a, b] = windowAt(p, i); return Object.assign({ A: from + i, p: s[i], raw: p[i], win: [from + a, from + b], wait: i - i0 }, extra); };
    let hit = -1; for (let i = i0; i < N; i++) if (s[i] >= aim) { hit = i; break; }
    if (hit >= 0) {
      let b = hit; const lim = Math.min(N - 1, hit + keyF);
      for (let i = hit + 1; i <= lim; i++) if (s[i] >= s[hit] + gain && (s[i] > s[b] + 0.01 || (Math.abs(s[i] - s[b]) <= 0.01 && wl(i) > wl(b)))) b = i;
      return pick(b, { aimed: true, first: from + hit, later: b !== hit });
    }
    let b = -1; for (let i = i0; i < N; i++) if (b < 0 || s[i] > s[b] + 1e-9 || (Math.abs(s[i] - s[b]) <= 1e-9 && wl(i) > wl(b))) b = i;
    return b < 0 ? null : pick(b, { aimed: false });
  }
  const API = { EXW, SURE, anchorCons, SAME, fixFrames, FIRST, LAST, BAN, LAG, ENV, FIGHTS, envOf, adv, rint, bitsEnd, absBits, chainOf, seedsOf, statesOf, table, rollsAt, coinFactor, weigh, chances, withD, spread, windowAt, plan, WU };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else G.ECM = API;
})(typeof window !== 'undefined' ? window : globalThis);
