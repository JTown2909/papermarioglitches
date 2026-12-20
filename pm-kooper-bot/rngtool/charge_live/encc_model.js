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
  /* v321: f2make - fight 2 after fight 1's make (the banner's gap floor 2+: world draws on every frame): D 0, with 2 frames of doubt (DSP2) -
   * 08:39's coin spin starts put it at -1.4 on the page's clock (D 3 there moved the plan to a fail), 18:29's pictures at 2-3 under v307's 3 */
  const ENV = { console: { f1: { D: 2, star: 28 }, f2: { D: 3, star: null }, f2make: { D: 0, star: null } }, emu: { f1: { D: -2, star: 30 }, f2: { D: -2, star: null } } };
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
  /* v320 (console 12-18 18:29, the seed watch): (1) fight 2's banner after fight 1's make had 4-11 world draws on EVERY frame (gaps 5-12, the
   * fled fight's leftovers in the room): a gap is a coin only above the chain's own floor (the least single-frame gap), and with a floor of 2+
   * no tick is ruled out; (2) fight 1's true battle-coin phase was one the gaps ruled out (no coin draw 24 / 48 ticks before it in the banner):
   * a ruled-out tick keeps WR instead of nothing (the coin read cannot part phases a tick apart, so this only keeps the true state on the list) */
  const WU = 0.15, WR = 0.03;
  function seedsOf(sols, C) {
    const out = [], F = C[C.length - 1].f, f0 = C[0].f;
    for (const sol of sols) {
      const j = C.length - 1, sF = bitsEnd(sol.s[j], 2 * BAN.NG), gapAt = new Map(), cand = new Map();
      for (let i = 0; i < sol.gaps.length; i++) if (C[i + 1].f - C[i].f === 1) gapAt.set(C[i + 1].f, sol.gaps[i]);
      const floor = gapAt.size ? Math.min(...gapAt.values()) : 1, cg = Math.max(2, floor + 1);
      for (let i = 0; i < sol.gaps.length; i++) if (C[i + 1].f - C[i].f === 1 && sol.gaps[i] >= cg) {
        const p = C[i + 1].f, v = rint(bitsEnd(sol.s[i], 2 * BAN.NG), 100)[1], nc = p + (v >= 70 ? 48 : 24) - F;
        if (nc >= 1) cand.set(nc, Math.max(cand.get(nc) || 0, 1));
      }
      for (let nc = 1; nc <= 48; nc++) {
        if (cand.has(nc)) continue;
        const ok = floor >= 2 || [24, 48].some(I => { const p = F + nc - I; if (p <= f0) return true; const g = gapAt.get(p); return g == null || g >= 2; });
        cand.set(nc, ok ? WU : WR);
      }
      /* v320: with world draws on every frame (floor 2+), the frames not read draw as many as the read ones did: their gaps' own spread (each
       * gap - 1 a frame, counted, +0.5), summed over the frames left (pre) */
      let wx = null; const pre = Math.max(0, LAST - F);
      /* v321: frame 39 not read (pre 1, the load's black): on console it draws 1 + two frames' world draws (5 / 5 clips: floor 1 -> 1 on
       * v307 b, 18:29 f1, 08:39 f1; floor 5 -> 9-10 on 18:29 f2, 8-9 on 08:39 f2), not 0-2 (v307) or one frame's (v320): the read frames'
       * world draws (gap - 1, counted + 0.5) convolved with themselves, + 1; ex - 1 and ex + 1 of every value keep 0.1 of it */
      if (pre === 1) { const h = new Map(); for (const g of gapAt.values()) h.set(g - 1, (h.get(g - 1) || 0) + 1);
        const lo = Math.max(0, floor - 1), hi = Math.max(lo, ...[...gapAt.values()].map(g => g - 1)), d = new Map();
        for (let a = lo; a <= hi; a++) for (let b = lo; b <= hi; b++) { const e = 1 + a + b; d.set(e, (d.get(e) || 0) + ((h.get(a) || 0) + 0.5) * ((h.get(b) || 0) + 0.5)); }
        const n = new Map(d); for (const [e, p] of d) for (const k of [e - 1, e + 1]) if (k >= 0) n.set(k, Math.max(n.get(k) || 0, 0.1 * p));
        const z = Math.max(...n.values()); wx = [...n.entries()].sort((x, y) => x[0] - y[0]).map(([e, p]) => [e, p / z]).filter(([, p]) => p >= 0.005); }
      else if (floor >= 2 && pre) { const h = new Map(); for (const g of gapAt.values()) h.set(g - 1, (h.get(g - 1) || 0) + 1);
        const lo = floor - 1, hi = Math.max(...gapAt.values()) - 1; let d = new Map([[0, 1]]);
        for (let f = 0; f < pre; f++) { const n = new Map(); for (const [a, p] of d) for (let e = lo; e <= hi; e++) n.set(a + e, (n.get(a + e) || 0) + p * ((h.get(e) || 0) + 0.5)); d = n; }
        const z = Math.max(...d.values()); wx = [...d.entries()].sort((x, y) => x[0] - y[0]).map(([e, p]) => [e, p / z]); }
      out.push({ base: sol.s[0] >>> 0, s: sF, F, pre, floor, wx, ncs: [...cand.entries()].map(([nc, w]) => ({ nc, w })) });
    }
    return out;
  }
  /* the states: one per (seed read, next coin, other world draws in the banner frames not read: 0 / 1 / 2, weights EXW, on console clip
   * 22:57 the last frame had one; v320: or the chain's own spread, wx, when every frame had world draws), w = the candidate's weight / the seeds read */
  const EXW = [1, 0.3, 0.1];
  function statesOf(seeds) {
    const S = []; for (const x of seeds) { const exs = !x.pre ? [[0, 1]] : x.wx || EXW.map((w, e) => [e, w]);
      for (const c of x.ncs) for (const [ex, we] of exs) { const w = c.w * we / seeds.length;
        S.push({ s: x.s, nc: c.nc, pre: x.pre, ex, w0: w, w, base: x.base, key: x.s + ':' + c.nc + ':' + x.pre + ':' + ex }); } }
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
    const D = opt && opt.D != null ? opt.D : envOf(FIGHTS[fight.id || fight], opt && opt.env).D;
    S.forEach((x, i) => { x.w = x.w0 * (E.length ? coinFactor(T[i].coins.map(t => t + D), E) : 1); });
  }
  /* v321 (console 12-19 08:35 / 08:39, the fp seed watch on 08:39): the tick -> picture offset D is not the fight's constant on console
   * (08:39 fight 2, hammer: the spin starts sat 1.2-1.5 pictures BEFORE the true coin ticks, model D 3; fight 1 +2.3..2.6, model 2), and a
   * coin read at the wrong D favours the coin phases D - D_true ticks off: there it moved the plan to tick 256, a fail on the true state
   * (68, 43), from 351 / 512 that made it. The coin's spin starts give coin tick + D, and the 24 / 48 turns tie them to the draws, so D is
   * fitted with the phase: every D in D0 - 5 .. D0 + 3 (a prior falling off from D0), each state at its best D; the D with the most weight
   * wins once DFIT_MIN drawn / not-drawn starts are in (else D0). Dhat: the fitted states' own mean offset of the drawn starts (the beep's
   * time base, fractional). -> { D, Dhat, n } */
  const DFIT = { lo: -5, hi: 3, MIN: 3, PRIOR: [1, 0.6, 0.35, 0.2, 0.12, 0.08] };
  function weighD(S, T, E, fight, opt) {
    const D0 = opt && opt.D0 != null && !isNaN(opt.D0) ? opt.D0 : envOf(FIGHTS[fight.id || fight], opt && opt.env).D, inf = E.filter(e => e.d === true || e.d === false).length;
    if (!E.length || inf < DFIT.MIN) { weigh(S, T, E, fight, Object.assign({}, opt, { D: D0 })); return { D: D0, Dhat: null, n: inf }; }
    let best = null;
    for (let D = D0 + DFIT.lo; D <= D0 + DFIT.hi; D++) { const pr = DFIT.PRIOR[Math.min(DFIT.PRIOR.length - 1, Math.abs(D - D0))]; let W = 0;
      const ws = S.map((x, i) => { const w = x.w0 * pr * coinFactor(T[i].coins.map(t => t + D), E); W += w; return w; });
      if (!best || W > best.W * 1.0001) best = { D, W, ws }; }
    S.forEach((x, i) => { x.w = best.ws[i]; });
    // Dhat: the drawn starts against the weighted states' nearest coin ticks
    let a = 0, z = 0; S.forEach((x, i) => { if (!(x.w > 0)) return; for (const e of E) { if (e.d !== true) continue; let m = null; for (const c of T[i].coins) { const o = e.f - c; if (Math.abs(o - best.D) <= 1.5 && (m == null || Math.abs(o - best.D) < Math.abs(m - best.D))) m = o; } if (m != null) { a += x.w * m; z += x.w; } } });
    return { D: best.D, Dhat: z ? a / z : best.D, n: inf };
  }
  // the weighted chance per A tick (before the press spread)
  function chances(S, T) {
    const N = T[0].N, p = new Float64Array(N); let W = 0; S.forEach(x => { W += x.w; }); if (!(W > 0)) return p;
    S.forEach((x, i) => { const w = x.w / W; if (!(w >= 1e-6)) return; const o = T[i].ok; for (let a = 0; a < N; a++) if (o[a]) p[a] += w; });
    return p;
  }
  // the press spread PD ([[frames, p]]) with the tick -> picture offset's own doubt (+-1: DSP)
  const DSP = [[-1, 0.15], [0, 0.7], [1, 0.15]], DSP2 = [[-2, 0.1], [-1, 0.2], [0, 0.4], [1, 0.2], [2, 0.1]];
  function withD(PD, dsp) { const m = new Map(); for (const [d, p] of PD) for (const [e, q] of (dsp || DSP)) m.set(d + e, (m.get(d + e) || 0) + p * q); return [...m.entries()].sort((a, b) => a[0] - b[0]); }
  function spread(arr, PD) { const N = arr.length, o = new Float64Array(N); for (let i = 0; i < N; i++) { let v = 0; for (const [d, q] of PD) { const j = i + d; v += q * (j >= 0 && j < N ? arr[j] : 0); } o[i] = v; } return o; }
  // the raw window around tick i: consecutive ticks with chance >= half of tick i's
  function windowAt(p, i) { if (!(p[i] > 0)) return [i, i]; let lo = i, hi = i; while (lo > 0 && p[lo - 1] >= 0.5 * p[i]) lo--; while (hi < p.length - 1 && p[hi + 1] >= 0.5 * p[i]) hi++; return [lo, hi]; }
  /* the plan: the earliest tick (from `earliest` on) whose chance with the spread reaches aim; then up to keyF ticks on, one gain better
   * (the likeliest; ties to the wider window). None reaches aim: the best in the whole range (aimed: false). -> { A, p, raw, aimed, wait,
   * win: [first, last] tick of the raw window } */
  function plan(p, from, earliest, PD, opt) {
    opt = opt || {}; const aim = opt.aim != null ? opt.aim : 0.95, gain = opt.gain != null ? opt.gain : 0.05, keyF = opt.keyF != null ? opt.keyF : 90;
    const s = spread(p, withD(PD, opt.dsp)), i0 = Math.max(0, earliest - from), N = s.length;
    const wl = i => { const [a, b] = windowAt(p, i); return b - a + 1; };
    const pick = (i, extra) => { const [a, b] = windowAt(p, i); return Object.assign({ A: from + i, p: s[i], raw: p[i], win: [from + a, from + b], wait: i - i0, s, from }, extra); };
    let hit = -1; for (let i = i0; i < N; i++) if (s[i] >= aim) { hit = i; break; }
    if (hit >= 0) {
      let b = hit; const lim = Math.min(N - 1, hit + keyF);
      for (let i = hit + 1; i <= lim; i++) if (s[i] >= s[hit] + gain && (s[i] > s[b] + 0.01 || (Math.abs(s[i] - s[b]) <= 0.01 && wl(i) > wl(b)))) b = i;
      return pick(b, { aimed: true, first: from + hit, later: b !== hit });
    }
    let b = -1; for (let i = i0; i < N; i++) if (b < 0 || s[i] > s[b] + 1e-9 || (Math.abs(s[i] - s[b]) <= 1e-9 && wl(i) > wl(b))) b = i;
    return b < 0 ? null : pick(b, { aimed: false });
  }
  /* ---------- v320: Kolorado's US line, the optional pre-lock (route row 1) ----------
   * kzn_02, MSG 0x1000EF page 1 "[Style right][Size 48,48][Shake][PrintRising]Yaaaah!!!": 9 shaking glyphs, 18 draws a frame (x, then y, each
   * glyph), on 5 frames with B held (the print frame: 9 blips + step + 18 = 28 draws; then 4 x [step][18] = 19: console 12-18 18:29 v1520-1528,
   * 28 19 19 19 19 as 22:55's). PrintRising raises the line through the bubble's top: whole on one picture only, but every glyph's BOTTOM edge
   * stays in the bubble on all 5 (the tops go first), and a glyph's bottom row is its y bit: two levels 3 capture px apart, 45 / 45 bits right
   * on 18:29. x is not read (the clipped glyphs' x centroids move with the clip). A frame whose 9 bottoms are level (all bits the same) gives
   * no bit but is still a frame. region: console capture px (as the banner's), sampled at half width (SW x SH). */
  const KOL = { NG: 9, PER: 19, region: [436, 20, 744, 210], SW: 372, SH: 210,
    cols: [[3, 36], [48, 82], [93, 126], [137, 170], [179, 213], [223, 247], [262, 286], [302, 325], [342, 366]], MINPX: 6, MINB: 7, SCORE: 0.97, WIN: 8000 };
  // one picture's sample (SW x SH gray) -> { ok, score, nb (glyphs measured), bots, bits (null: level or not two clusters), lv (the level) }
  function kolLook(g, W, H) {
    W = W || KOL.SW; H = H || KOL.SH; let y0 = -1, y1 = -1; const row = new Uint8Array(W);
    for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) row[x] = g[y * W + x]; const m = row.slice().sort()[W >> 1]; if (m > 200) { if (y0 < 0) y0 = y; y1 = y; } }
    if (y0 < 0 || y1 - y0 < 0.6 * H) return { ok: false, why: 'no bubble' };
    const C = KOL.cols, inb = new Uint8Array(W); C.forEach(([a, b]) => { for (let x = Math.max(0, a - 4); x <= Math.min(W - 1, b + 4); x++) inb[x] = 1; });
    const cnt = new Array(C.length).fill(0), bots = new Array(C.length).fill(-1); let inn = 0, out = 0;
    for (let y = y0 + 2; y < y1 - 1; y++) for (let x = 0; x < W; x++) { if (g[y * W + x] >= 130) continue;
      if (!inb[x]) { out++; continue; } inn++; for (let k = 0; k < C.length; k++) if (x >= C[k][0] - 4 && x <= C[k][1] + 4) { cnt[k]++; if (y > bots[k]) bots[k] = y; break; } }
    const score = inn + out ? inn / (inn + out) : 0, have = cnt.map(c => c >= KOL.MINPX), nb = have.filter(Boolean).length;
    const r = { ok: nb >= KOL.MINB && score >= KOL.SCORE, score, nb, bots: bots.map((b, k) => (have[k] ? b : null)), bits: null };
    if (!r.ok) return r;
    const v = r.bots.filter(b => b != null), lo = Math.min(...v), hi = Math.max(...v);
    if (hi === lo) { r.lv = lo; return r; }
    if (hi - lo < 2 || hi - lo > 4) { r.ok = false; r.why = 'bottoms ' + lo + '..' + hi; return r; }
    r.bits = r.bots.map(b => (b == null ? null : b > (lo + hi) / 2 ? 1 : 0)); return r;
  }
  // the line's pictures [{ t, r: kolLook }] in order -> its frames: a picture whose bottoms equal the frame before's is that frame again
  function kolFrames(P) {
    const F = [];
    for (const p of P) { if (!p.r || !p.r.ok) continue; const q = F[F.length - 1];
      if (q && q.r.bots.every((b, k) => b === p.r.bots[k])) continue;
      F.push({ t: p.t, r: p.r, j: F.length }); }
    return F;
  }
  // the frames' y bits -> kernel constraints on the seed before frame 0's 18 draws (frame j's glyph k: draw 19 j + 2 k + 2)
  function kolCons(F, AC) {
    const abs = []; F.forEach(f => { if (!f.r.bits) return; f.r.bits.forEach((b, k) => { if (b == null) return; const [a, c] = AC(KOL.PER * f.j + 2 * k + 2); abs.push({ a, c, b }); }); });
    return { A: 0, abs, pairs: [], nAbs: abs.length };
  }
  // a hit -> true when every frame's y bits come out of the draws (rand_int(10000)'s own redraws counted); the seed after the last frame
  function kolCheck(base, F) {
    let s = base >>> 0, j = 0;
    for (const f of F) { while (j < f.j) { s = step(bitsEnd(s, 2 * KOL.NG)); j++; }
      const bb = []; let x = s; for (let i = 0; i < 2 * KOL.NG; i++) { let v; do { x = adv(x); v = Math.floor(x / DIV); } while (v > 10000); bb.push(v & 1); }
      if (f.r.bits && f.r.bits.some((b, k) => b != null && b !== bb[2 * k + 1])) return null; }
    return bitsEnd(s, 2 * KOL.NG);
  }
  // draws from a to b (0..max), or -1
  function stepsTo(a, b, max) { let s = a >>> 0; b >>>= 0; for (let k = 0; k <= max; k++) { if (s === b) return k; s = adv(s); } return -1; }
  /* ---------- v334 (console 12-20 09:18: every seed search took 5.1-5.5 s after the frames were in, the whole 2^32 sweep in the page's
   * workers): the narrow first. kbit is the search kernel's own bit (shared/shake_kernel: floor(u * ceil(2^50 / 429453) / 2^50) & 1; its comment allows a
   * difference from floor(u / 429453) & 1 at u = k * 429453 - 1, none on 0..2^32 in fact) in exact float arithmetic: a window's hits are the kernel's;
   * scanWin tests n + 1 seeds in the RNG's own order from s (Kolorado's seed, the last banner's) against the anchor's constraints. */
  const MGH = 40004, MGL = 2621706932 - 40004 * 65536, P34 = 17179869184, P50 = 1125899906842624;
  function kbit(u) { const hi = u * MGH, q1 = Math.floor(hi / P34), r = (hi - q1 * P34) * 65536 + u * MGL; return (q1 + (r >= P50 ? 1 : 0)) & 1; }
  function scanWin(cons, s, n, cap) {
    const A = cons.abs, k = A.length, out = []; s >>>= 0; cap = cap || 64;
    for (let i = 0; i <= n; i++, s = adv(s)) { let j = 0; for (; j < k; j++) { const q = A[j]; if (kbit((Math.imul(q.a, s) + q.c) >>> 0) !== q.b) break; } if (j === k) { out.push(s); if (out.length >= cap) break; } }
    return out;
  }
  /* v334: table() without the [s, v] pairs rint returns (a 528-state table took 57 ms on the page's thread at 09:18): the same draws, the
   * same outcome; G.__ecTableRef = true runs v307's (tableRef) */
  const D1 = Math.floor(MSK / 1001), D100 = Math.floor(MSK / 1010), D99 = Math.floor(MSK / 100), D359 = Math.floor(MSK / 360);
  function tableFast(x, fight, from, N, opt) {
    const F = FIGHTS[fight.id || fight], E = envOf(F, opt && opt.env), ok = new Uint8Array(N), r1 = new Uint8Array(N), r2 = new Uint8Array(N), coins = [];
    const th0 = F.thr[0], th1 = F.thr[1], star = E.star, NG2 = 2 * BAN.NG;
    let s = x.s >>> 0, nc = x.nc, v; const pre = x.pre || 0, T1 = pre + from + N - 1 + LAG;
    for (let u = 1; u <= T1; u++) {
      const T = u - pre;
      if (T <= 0) {
        if (u === 1) for (let i = 0; i < (x.ex || 0); i++) s = adv(s);
        if (u === nc) { do { s = adv(s); v = Math.floor(s / D100); } while (v > 1009); nc = u + (Math.floor(v / 10) >= 70 ? 48 : 24); }
        do { s = adv(s); v = Math.floor(s / D1); } while (v > 1000);
        s = bitsEnd(s, NG2); continue;
      }
      const a = T - LAG - from;
      if (a >= 0 && a < N) { let t = s, p, q; do { t = adv(t); p = Math.floor(t / D99); } while (p > 99); do { t = adv(t); q = Math.floor(t / D99); } while (q > 99);
        r1[a] = p; r2[a] = q; ok[a] = p < th0 && q < th1 ? 1 : 0; }
      if (star != null && T === star) for (let i = 0; i < 6; i++) { do { s = adv(s); v = Math.floor(s / D359); } while (v > 359); }
      if (u === nc) { do { s = adv(s); v = Math.floor(s / D100); } while (v > 1009); nc = u + (Math.floor(v / 10) >= 70 ? 48 : 24); coins.push(T); }
      do { s = adv(s); v = Math.floor(s / D1); } while (v > 1000);
    }
    return { ok, r1, r2, coins, from, N };
  }
  const tableRef = table;
  function tableV334(x, fight, from, N, opt) { return G.__ecTableRef ? tableRef(x, fight, from, N, opt) : tableFast(x, fight, from, N, opt); }
  /* ---------- v337: Kolorado's jungle shout (US MSG 0x1000BC, held by the Spear Guys), the pre-lock before his "Yaaaah!!!" ----------
   * "[Down 8][Size 32,32][PrintRising][Shake]Yaaaaaaargh!![BR]..[Wait][Scroll 4]Yeeeeek![BR][Pause 10]H---E---L---P... HELP!![Wait]": page 1 13
   * shaking glyphs (26 draws a frame), page 2 8 + 22 (60); each frame [step][2 draws a glyph: x, then y, rand_int(10000) % 2]; a glyph not yet
   * printed (or scrolled out of the box) draws nothing. Read off each glyph's dark-px centroid (weights 150 - grey): per glyph two clusters a game
   * px apart (~3.2 capture px) in x and in y, the right / lower one bit 1 (v333's clip fits: page 1 54 frames, page 2 57, every bit). region:
   * console capture px (the banner's and his kzn_02 line's frame), sampled 1:1; the glyph boxes are region px. The runner's 12-20 09:16
   * attempt: page 1's end -> page 2's first frame 24836 draws (he sat on page 1 ~28 s), page 2's end -> his "Yaaaah!!!" (the kolCheck base)
   * 2739 (~69 s on the clocks: ~1.3 a frame), so WIN covers minutes either way. */
  const JUN = { region: [420, 30, 745, 130], SW: 745, SH: 130, PADX: 3, MINPX: 12, SCORE: 0.96, K: 12, G: 300, WIN: 65536, P12WIN: 65536, MARGIN: 0.9, SEP: [2.2, 4.2], OUT: 1.4,
    pages: {
      1: [[40, 130, [[15, 63], [74, 122], [133, 181], [192, 240], [250, 299], [309, 358], [368, 416], [427, 475], [486, 528], [538, 580], [590, 625], [642, 678], [695, 730]]]],
      2: [[6, 44, [[12, 37], [41, 63], [67, 89], [93, 115], [120, 142], [146, 168], [172, 194], [201, 220]]],
          [45, 84, [[12, 37], [41, 67], [71, 96], [100, 125], [129, 155], [159, 185], [188, 214], [217, 243], [247, 273], [276, 302], [306, 331], [335, 361], [365, 390],
                    [394, 406], [410, 423], [426, 439], [463, 488], [492, 518], [521, 547], [551, 576], [584, 602], [610, 628]]]] },
    text: { 1: 'Yaaaaaaargh!!', 2: 'Yeeeeek! / H---E---L---P... HELP!!' } };
  JUN.NG = { 1: 13, 2: 30 };
  const junBoxes = p => { const o = []; for (const [y0, y1, gl] of JUN.pages[p]) for (const [a, b] of gl) o.push([a - JUN.PADX, b + JUN.PADX + 1, y0, y1]); return o; };
  const JUN_BOX = { 1: junBoxes(1), 2: junBoxes(2) }, JUN_LAB = {};
  function junLab(p, W, H) { const k = p + ':' + W + 'x' + H; if (JUN_LAB[k]) return JUN_LAB[k]; const lab = new Uint8Array(W * H);
    for (const [x0, x1, y0, y1] of JUN_BOX[p]) for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) lab[y * W + x] = 1; return (JUN_LAB[k] = lab); }
  /* one picture (SW x SH grey) -> { ok, page, xs, ys, score, nb } | { ok: false, why }: the page whose glyph boxes hold SCORE of the region's ink
   * (grey < 120) with every glyph's box MINPX inked (a glyph not printed draws nothing: all of them or no frame) */
  function junLook(g, W, H) {
    W = W || JUN.SW; H = H || JUN.SH; let br = 0, n = 0;
    for (let i = 0; i < g.length; i += 13) { n++; if (g[i] > 200) br++; }
    if (br < 0.7 * n) return { ok: false, why: 'no bubble' };
    let ink = 0; for (let i = 0; i < g.length; i++) if (g[i] < 120) ink++;
    if (ink < 200) return { ok: false, why: 'no text' };
    let best = null;
    for (const p of [1, 2]) { const B = JUN_BOX[p], cnt = []; let inn = 0;
      const lab = junLab(p, W, H);
      for (let i = 0; i < g.length; i++) if (g[i] < 120 && lab[i]) inn++;
      for (const [x0, x1, y0, y1] of B) { let c = 0; for (let y = y0; y < y1; y++) for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) if (g[y * W + x] < 120) c++; cnt.push(c); }
      const score = inn / ink, nb = cnt.filter(c => c >= JUN.MINPX).length;
      if (!best || score > best.score) best = { p, score, nb, B }; }
    if (best.score < JUN.SCORE || best.nb < best.B.length) return { ok: false, why: 'layout', page: best.p, score: best.score, nb: best.nb };
    const xs = [], ys = [];
    for (const [x0, x1, y0, y1] of best.B) { let sw = 0, sx = 0, sy = 0;
      for (let y = y0; y < y1; y++) for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) { const w = 150 - g[y * W + x]; if (w > 0) { sw += w; sx += w * x; sy += w * y; } }
      xs.push(sx / sw); ys.push(sy / sw); }
    return { ok: true, page: best.p, score: best.score, nb: best.nb, xs, ys };
  }
  // a picture whose centroids all sit within 1 px of the frame before is that game frame again (each frame shows on 2-3 pictures)
  const junSame = (a, b) => !!b && a.xs.every((v, k) => Math.abs(v - b.xs[k]) < 1 && Math.abs(a.ys[k] - b.ys[k]) < 1);
  /* the frames' centroids -> per glyph and axis the two clusters (two-means; a split SEP px apart, else none) -> { mids, bad (frames off both
   * clusters by OUT px: PrintRising's rise, a blended picture) } */
  function junFit(F) {
    const ng = F[0].xs.length, mids = [];
    const two = v => { let lo = Math.min(...v), hi = Math.max(...v); for (let it = 0; it < 20; it++) { const m = (lo + hi) / 2, a = v.filter(x => x <= m), b = v.filter(x => x > m); if (!a.length || !b.length) break; lo = a.reduce((s, x) => s + x, 0) / a.length; hi = b.reduce((s, x) => s + x, 0) / b.length; } return [lo, hi]; };
    let use = F.map(() => true);
    for (let pass = 0; pass < 2; pass++) { mids.length = 0; const bad = F.map(() => false);
      for (let k = 0; k < ng; k++) for (const ax of ['xs', 'ys']) { const v = F.filter((f, j) => use[j]).map(f => f[ax][k]); if (v.length < 2) { mids.push(null); continue; }
        const [lo, hi] = two(v), sep = hi - lo; const m = sep >= JUN.SEP[0] && sep <= JUN.SEP[1] ? { lo, hi, mid: (lo + hi) / 2, sep } : null; mids.push(m);
        if (m) F.forEach((f, j) => { const x = f[ax][k]; if (Math.min(Math.abs(x - lo), Math.abs(x - hi)) > JUN.OUT) bad[j] = true; }); }
      use = bad.map(b => !b); }
    return { mids, use };
  }
  // one frame's bits (x, then y, per glyph; -1 not sure: near the middle, or off both clusters by OUT: the rise, a blended picture) against the fit
  function junBits(f, fit) { const out = []; for (let k = 0; k < f.xs.length; k++) for (const [i, ax] of [[0, 'xs'], [1, 'ys']]) { const m = fit.mids[2 * k + i], x = f[ax][k];
    out.push(!m || Math.abs(x - m.mid) < Math.min(JUN.MARGIN, 0.3 * m.sep) || Math.min(Math.abs(x - m.lo), Math.abs(x - m.hi)) > JUN.OUT ? -1 : x > m.mid ? 1 : 0); } return out; }
  // kernel constraints on the seed before a frame's draws (draw i + 1 for bit i)
  function junCons(bits, AC) { const abs = []; bits.forEach((b, i) => { if (b < 0) return; const [a, c] = AC(i + 1); abs.push({ a, c, b }); }); return { A: 0, abs, pairs: [], nAbs: abs.length }; }
  // the frame's draws from s (rand_int(10000)'s redraws counted) against its bits -> the seed after them, or null
  function junFrame(s, bits) { for (let i = 0; i < bits.length; i++) { let v; do { s = adv(s); v = Math.floor(s / DIV); } while (v > 10000); if (bits[i] >= 0 && (v & 1) !== bits[i]) return null; } return s; }
  // from a seed before frame 0: each next frame at its smallest gap 0..G that fits -> { end, gaps } | null
  function junChain(seed, R, G) {
    G = G == null ? JUN.G : G; let e = junFrame(seed >>> 0, R[0]); if (e == null) return null; const gaps = [];
    for (let j = 1; j < R.length; j++) { let t = e, hit = null, g = 0; for (; g <= G; g++) { const x = junFrame(t, R[j]); if (x != null) { hit = x; break; } t = adv(t); } if (hit == null) return null; gaps.push(g); e = hit; }
    return { end: e >>> 0, gaps };
  }
  // one more frame onto a chain's end (the page's frames after the read) -> the new end, or null
  function junExtend(end, bits, G) { let t = end >>> 0; for (let g = 0; g <= (G == null ? JUN.G : G); g++) { const x = junFrame(t, bits); if (x != null) return { end: x >>> 0, gap: g }; t = adv(t); } return null; }
  const API = { JUN, junLook, junSame, junFit, junBits, junCons, junFrame, junChain, junExtend, kbit, scanWin, tableRef, tableFast, DSP, DSP2, weighD, DFIT, KOL, kolLook, kolFrames, kolCons, kolCheck, stepsTo, WR, EXW, SURE, anchorCons, SAME, fixFrames, FIRST, LAST, BAN, LAG, ENV, FIGHTS, envOf, adv, rint, bitsEnd, absBits, chainOf, seedsOf, statesOf, table: tableV334, rollsAt, coinFactor, weigh, chances, withD, spread, windowAt, plan, WU };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else G.ECM = API;
})(typeof window !== 'undefined' ? window : globalThis);
