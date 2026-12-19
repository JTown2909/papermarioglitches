//@ ChargeTime v302 (Glitchless): the Putrid Piranha miniboss (JP, Ch.5, jan_15) - the model. Pure: node (module.exports) and the page (window.GLP).
//@ The laugh MSG_CH5_00BB's read (absolute bits off the layout's own template), the carry to the battle's first menu (port of the
//@ research's carry15.py), the Spook rolls (spookmodel.py) and the planner (spookPlan). README "v302".
/* Frame 0 = the CLEAN frame: the first frame with all 9 glyphs of "ギャホホホホォーッ" printed (B held from before the box: the box's first
 * frame; B pressed as the box opens: the frame after the one-glyph frame). From it on both cases are the same:
 *   shake glyphs drawn per frame 9, 9, 9, 8, 7, 6 (the closing bubble skips glyphs 0, 1, 2 on frames 3, 4, 5), the box closed on frame 6;
 *   each frame: [chomp: 3 x RandInt(5)] [coin: rand_int(100) on its 24 / 48 tick schedule] [step: rand_int(1)] [shake: 2 x rand_int(10000) a glyph]
 *   (no speech blips after frame 0). The chomps come on frames 9 + 15 i while the frame <= A + 2 (A = G - 168, Mario stops: the
 *   AwaitPlayerApproach), 0-3 of them on the kill frame A + 2. G = the battle load's first frame; k = 1..3 single-step frames, then 2
 *   double-step frames; Mario's entry roll RandInt(100) on E = G + 5 + k (step, roll, step: run > 50, hop > 20, run with a shake <= 20);
 *   the first menu M = E + 43. Unknown: the coin's tick, k, the chomp count on the kill frame, M (read off the capture: the entry's fade).
 * The Spook (BTL_JAN2_FORMATION_03: Putrid Piranha x3, actors 0-2, White Magikoopa, actor 3), T1: Z -> Bow, Spook, all targets; the final
 * A on frame A (clean-relative): rand_int(99) < q for actors 0-3 on A + 159 + 5 i; two EFFECT_ENERGY_IN_OUT spawn on A + 144 (rint 360, then
 * per part rint(10) speed, rint(10) phase), each part rint(359) every 10 frames from A + 154 + phase through A + 188. From the menu to A
 * only the coin and the step draw. q = the mash meter's final % (the runner: 50-60, at most 78). */
(function GLPCORE(G) {
  'use strict';
  const MUL = 0x5D588B65, MSK = 0xFFFFFFFF;
  const adv = s => (Math.imul(s, MUL) + 1) >>> 0;
  function rint(s, mx) {
    if (!mx) return [s, 0];
    const m = mx === 1 ? 1000 : mx === 100 ? 1009 : mx, d = Math.floor(MSK / (m + 1)) || 1; let v;
    do { s = adv(s); v = Math.floor(s / d); } while (v > m);
    return [s, mx === 1 ? (v >= 501 ? 1 : 0) : mx === 100 ? Math.floor(v / 10) : v];
  }
  /* v326 (the Spook's table, 3-4 s): rint without the [s, v] array (ri: the value in RV) and the step on its own; the same draws */
  let RV = 0;
  function ri(s, mx) {
    if (!mx) { RV = 0; return s; }
    const m = mx === 1 ? 1000 : mx === 100 ? 1009 : mx, d = Math.floor(MSK / (m + 1)) || 1; let v;
    do { s = (Math.imul(s, MUL) + 1) >>> 0; v = Math.floor(s / d); } while (v > m);
    RV = mx === 1 ? (v >= 501 ? 1 : 0) : mx === 100 ? Math.floor(v / 10) : v; return s;
  }
  const D1 = Math.floor(MSK / 1001);
  const step = s => { let v; do { s = (Math.imul(s, MUL) + 1) >>> 0; v = Math.floor(s / D1); } while (v > 1000); return s; };
  const PUT = { NG: 9, SHK: [9, 9, 9, 8, 7, 6], CLOSED: 6, CH0: 9, CHT: 15, AG: 168, EM: 43, GE: 5, K: [1, 2, 3], BND: [0, 1, 2, 3], M_MIN: 200, M_MAX: 800,
    L0: 159, LI: 5, SP: 144, FXEND: 188, NLOOK: 190 };
  /* v309 (the laugh held: no B, the box stays open until A): R = the last open frame (clean-relative; 0 with B held, whose close starts on
   * frame 1). Frames 0..R+2 draw all 9 glyphs, R+3..R+5 draw 8, 7, 6 (the closing bubble), the box is closed on R+6 and the chomps start on
   * R+9 (jan_15 npc.c: EVS_PutridPiranhas_IdleChomping starts when ShowMessageAtScreenPos returns). Emulator (gl_hold_render.py, A on clean
   * + 50): 9 x 52 frames, 8 / 7 / 6 on 52-54, closed 55, chomps 58, 73, ... */
  const nShk = (f, R) => { R = R || 0; return f < 0 ? 0 : f <= R + 2 ? 9 : f <= R + 5 ? 9 - (f - R - 2) : 0; };
  // the glyphs a frame draws (clean-relative)
  function drawList(f, R) { const n = nShk(f, R), o = []; for (let k = PUT.NG - n; k < PUT.NG; k++) o.push(k); return o; }
  /* the carry: s = the seed after frame F's shake block (the read's last frame), nc = the tick of the next coin draw (walk frame f's step is
   * tick f), k, M (the menu frame), b (chomps on the kill frame) -> { s: seed before frame M's draws, nc: ticks from M's first step to the next
   * coin, e: the entry roll, e2: the value a roll one draw earlier would give (v305: console 12-17 22:49, the seed watch: Mario ran in on a
   * state whose e is a hop and whose e2 is a run; the emulator's 15 runs roll on e), cd: [frame] coin draws from G on } or null (M too early) */
  function carry(s, F, nc, k, M, b, R) {
    R = R || 0; const CH0 = PUT.CH0 + R;     // v309: the chomps start 9 frames after the last open frame
    const E = M - PUT.EM, Gf = E - PUT.GE - k, A = Gf - PUT.AG; if (Gf <= F + 1 || A + 2 < 0) return null;
    s >>>= 0; let T = F + 1, e = null, e2 = null; const cd = [];
    const coin = f => { if (T === nc) { const r = rint(s, 100); s = r[0]; nc = T + (r[1] >= 70 ? 48 : 24); if (f >= Gf) cd.push(f); } };
    for (let f = F + 1; f < M; f++) {
      if (f < Gf) {
        if (f >= CH0 && (f - CH0) % PUT.CHT === 0 && f <= A + 2) { const n = f === A + 2 ? b : 3; for (let i = 0; i < n; i++) s = rint(s, 5)[0]; }
        coin(f); s = step(s); T++;
        for (let i = 2 * nShk(f, R); i > 0; i--) s = rint(s, 10000)[0];
      } else {
        const o = f - Gf, n = (o === k || o === k + 1 || f === E) ? 2 : 1;
        for (let j = 0; j < n; j++) { if (j === 1 && f === E) { const r = rint(s, 100); s = r[0]; e = r[1]; } coin(f); if (j === 0 && f === E) e2 = rint(s, 100)[1]; s = step(s); T++; }
      }
    }
    return { s, nc: nc - T, e, e2, cd };
  }
  // after the menu: the coin and the step each frame. s, nc (frames to the next coin draw) -> after t frames
  function advFrames(s, nc, t) { for (let f = 0; f < t; f++) { if (f === nc) { s = ri(s, 100); nc = f + (RV >= 70 ? 48 : 24); } s = step(s); } return [s, nc - t]; }
  function advOne(s, nc) { if (nc === 0) { const r = rint(s, 100); s = r[0]; nc = r[1] >= 70 ? 48 : 24; } return [step(s), nc - 1]; }
  // the coin draws a state makes over the next n frames (frame offsets)
  function coinDraws(s, nc, n) { const o = []; for (let f = 0; f < n; f++) { if (f === nc) { const r = rint(s, 100); s = r[0]; o.push(f); nc = f + (r[1] >= 70 ? 48 : 24); } s = step(s); } return o; }
  /* the Spook's four rolls from the seed before the A frame's draws and the next coin (frames from A) */
  const _ph = new Int32Array(20);
  function rolls(s, nc) {
    for (let f = 0; f < PUT.SP; f++) { if (f === nc) { s = ri(s, 100); nc = f + (RV >= 70 ? 48 : 24); } s = step(s); }
    return rollsSP(s, nc);
  }
  // v326: rolls() from frame SP on (s: the seed before frame SP's draws, nc: the next coin's frame, rolls()' numbering): the frames before SP
  // draw only the coin and the step, so outcomes() keeps one stream SP frames ahead instead of running them again for every A
  function rollsSP(s, nc) {
    let np = 0; const out = [];
    for (let f = PUT.SP; f < PUT.NLOOK; f++) {
      if (f === PUT.SP) for (let eff = 0; eff < 2; eff++) { s = ri(s, 360); for (let p = 0; p < 10; p++) { s = ri(s, 10); s = ri(s, 10); _ph[np++] = -RV; } }
      if (f >= PUT.L0 && (f - PUT.L0) % PUT.LI === 0) { s = ri(s, 99); out.push(RV); if (out.length === 4) return out; }
      if (f === nc) { s = ri(s, 100); nc = f + (RV >= 70 ? 48 : 24); }
      if (f >= PUT.SP && f <= PUT.FXEND) for (let i = 0; i < np; i++) { if (++_ph[i] >= 10) { _ph[i] = 0; s = ri(s, 359); } }
      s = step(s);
    }
    return out;
  }
  /* the runner's final mash meter q (the runner: "I can hit 50-60%, the max is 78%"): weight 1 on 50..60, tails down to 0.2 at 40 and at 78 */
  function qWeights(lo, hi) {
    lo = lo || 40; hi = hi || 78; const w = new Float64Array(100); let z = 0;
    for (let q = lo; q <= hi; q++) { w[q] = q < 50 ? 0.2 + 0.8 * (q - lo) / (50 - lo) : q <= 60 ? 1 : 1 - 0.8 * (q - 60) / (hi - 60); z += w[q]; }
    for (let q = 0; q < 100; q++) w[q] /= z; return w;
  }
  /* v309 (the runner: "for the mash meter, we can assume that you always hit 50%"): the meter is at least qmin every time: all the weight on
   * qmin, so a target flees when its roll < qmin and the plan's chance is the press spread's alone */
  function qFloor(qmin) { const w = new Float64Array(100); w[Math.max(1, Math.min(99, Math.round(qmin || 50)))] = 1; return w; }
  // P(the roll max m < q) over the q weights: tail[m] = sum over q > m
  function qTail(w) { const t = new Float64Array(101); for (let m = 99; m >= 0; m--) t[m] = t[m + 1] + (w[m + 1] || 0); return t; }
  const band = v => v > 50 ? 'run' : v > 20 ? 'hop' : 'trip';
  /* the read: each glyph's offset against the layout's template patch (presence()'s loc, capture px) + 3 x the template's own bit = 3 x bit + c
   * (c: the frame's common offset); the two clusters 3 px apart are bits 0 / 1. An axis whose glyphs all sit in one cluster says nothing.
   * pres: SHK.presence(L, g, off, 6); tb: [[bx, by]] the template frame's bits; px: capture px a game px (3) -> [[bx, by] | null per glyph] */
  function absBits(pres, tb, px, thr) {
    px = px || 3; thr = thr || 0.6; const n = tb.length, abs = Array.from({ length: n }, () => [null, null]);
    for (let a = 0; a < 2; a++) { const v = []; for (let k = 0; k < n; k++) if (pres.sc[k] >= thr) v.push([k, pres.loc[k][a] + px * tb[k][a]]);
      if (v.length < 3) continue; let lo = 1e9, hi = -1e9; for (const [, x] of v) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
      if (hi - lo < px - 1 || hi - lo > px + 1.5) continue; const mid = (lo + hi) / 2; for (const [k, x] of v) abs[k][a] = x > mid ? 1 : 0; }
    return abs;
  }
  function spread(arr, from, PD) { const N = arr.length, o = new Float64Array(N); for (let i = 0; i < N; i++) { let v = 0; for (const [d, q] of PD) { const j = Math.min(N - 1, Math.max(0, i + d)); v += q * arr[j]; } o[i] = v; } return o; }
  /* spookPlan: the frame to beep. aim3 (0.9): the earliest frame (from `earliest` on) whose 3-plants chance with the spread reaches aim3;
   * then (keyLater, as Any%'s key levers) up to keyF frames on, a frame whose all-4 chance is gain (0.1) better (the likeliest such, earliest
   * of ties within 0.01) while it keeps aim3. No frame reaches aim3: the best 3-plants frame (then all 4) in the whole range, honestly
   * reported (aimed: false). Ties go to the robust one (more states work at q 45).
   * v306 Fast (opt.last): the best frame from `earliest` through opt.last (the 3 plants' chance, then all 4's); null when earliest > last. */
  function spookPlan(T, earliest, PD, opt) {
    opt = opt || {}; const aim3 = opt.aim3 != null ? opt.aim3 : 0.9, gain = opt.gain != null ? opt.gain : 0.1, keyF = opt.keyF != null ? opt.keyF : 90;
    const s3 = spread(T.p3, T.from, PD), s4 = spread(T.p4, T.from, PD), R3 = spread(T.r3, T.from, PD), i0 = Math.max(0, earliest - T.from), N = s3.length;
    const pick = i => ({ A: T.from + i, p3: s3[i], p4: s4[i], p3p: T.p3[i], p4p: T.p4[i], r3: R3[i] });
    if (opt.last != null) {     // v306 Fast: the best frame in [earliest, opt.last] by the 3 plants' chance, then all 4's; none reachable: null
      const lim = Math.min(N - 1, opt.last - T.from); if (i0 > lim) return null; let b = i0;
      for (let i = i0 + 1; i <= lim; i++) if (s3[i] > s3[b] + 1e-9 || (Math.abs(s3[i] - s3[b]) <= 1e-9 && s4[i] > s4[b] + 1e-9)) b = i;
      return Object.assign(pick(b), { aimed: true, fast: true, wait: b - i0 });
    }
    let hit = -1; for (let i = i0; i < N; i++) if (s3[i] >= aim3) { hit = i; break; }
    if (hit >= 0) {
      let b = hit; const lim = Math.min(N - 1, hit + keyF);
      for (let i = hit + 1; i <= lim; i++) if (s3[i] >= aim3 && s4[i] >= s4[hit] + gain && (s4[i] > s4[b] + 0.01 || (Math.abs(s4[i] - s4[b]) <= 0.01 && R3[i] > R3[b] + 0.02))) b = i;
      return Object.assign(pick(b), { aimed: true, first: T.from + hit, later: b !== hit, wait: b - i0 });
    }
    let b = i0; for (let i = i0; i < N; i++) if (s3[i] > s3[b] + 1e-9 || (Math.abs(s3[i] - s3[b]) <= 1e-9 && s4[i] > s4[b])) b = i;
    return Object.assign(pick(b), { aimed: false, wait: b - i0 });
  }
  /* the coin's spin phase against a state: D its coin-draw frames (clean-relative), E the spin starts read [{ f, d (drew: true / false), c }]
   * (frames on the same clock): a start that drew with no draw of the state within tol, one that did not draw with one, or a draw of the
   * state between the first and last start with no start near it: x max(0.1, 1 - c) each (shared/coin_phase.js's soft factors) */
  /* v309 (opt sd): a start that drew is also weighed by how far the state's nearest draw is, x max(0.1, exp(-d^2 / 2 sd^2)) (the menu tick's
   * +-1 frame: the same stream with its menu a frame earlier or later draws every coin a frame off; the console's starts sit within 0.3 frame
   * of the draws, v305) */
  function coinFactor(D, E, tol, sd) {
    tol = tol || 1.5; if (!E.length) return 1; let w = 1; const lo = E[0].f, hi = E[E.length - 1].f;
    for (const e of E) { let dn = 1e9; for (const f of D) dn = Math.min(dn, Math.abs(f - e.f)); const near = dn <= tol;
      if ((e.d === true && !near) || (e.d === false && near)) w *= Math.max(0.1, 1 - e.c); else if (sd && e.d === true) w *= Math.max(0.1, Math.exp(-dn * dn / (2 * sd * sd))); }
    for (const f of D) if (f >= lo - 1 && f <= hi + 1 && !E.some(e => Math.abs(f - e.f) <= tol)) w *= Math.max(0.1, 1 - (E[0].c || 0.5));
    return w;
  }
  /* the read's chain: fr [{ t, det: { score }, pres }] (the pictures the line was seen on), rate (ms a frame), tb (the template's bits) ->
   * [{ f (clean-relative: the first picture is frame 0 when clean, det score >= clean, else frame 1), list, abs, nvis }] */
  function chainOf(fr, rate, tb, clean, R) {
    clean = clean || 0.75; const out = [], f0 = fr[0].det.score >= clean ? 0 : 1;
    // v309: held (R null with opt): every picture's frame; R = the last labelled frame - 2 (the last open frame: its two closing frames still show)
    const fs = fr.map(x => f0 + Math.round((x.t - fr[0].t) / rate)); if (R === 'held') R = Math.max(0, Math.max(...fs) - 2); R = R || 0;
    fr.forEach((x, i) => { const f = fs[i]; if (f > R + 5 || out.some(c => c.f === f)) return; out.push({ f, j: out.length, list: drawList(f, R), abs: absBits(x.pres, tb), nvis: x.pres.sc.filter(v => v >= 0.6).length }); });
    out.R = R; return out;
  }
  const DIV = Math.floor(MSK / 10001);
  function bitsEnd(s, n) { for (let i = 0; i < n; i++) { let v; do { s = adv(s); v = Math.floor(s / DIV); } while (v > 10000); } return s; }
  /* per seed read ({ s: [block start a chain frame], gaps }): the seed after the last chain frame's block and the coin's next tick: a coin in
   * a gap between adjacent frames (gap 2 = the coin, then the step) fixes it from its own roll; none: every tick the gaps allow */
  /* v309 (held): the first coin seen fixes the tick; from it the field is walked frame by frame to the last chain frame (coin on its tick,
   * the step, the frame's shake draws), so a coin in a gap with a picture missing is followed too (checked: the walk must land on the
   * read's own seed, else the v302 rule). opt.R (the last open frame), opt.alt ([[dR, w]]: other R to carry as well, e.g. a closing
   * frame not seen) -> seeds with R and w */
  function seedsOf(sols, C, opt) {
    opt = opt || {}; const R = C.R || 0, out = [];
    for (const sol of sols) {
      const j = C.length - 1, F = C[j].f, sF = bitsEnd(sol.s[j], 2 * C[j].list.length); let ncs = null, i0 = -1, pin = null;
      for (let i = 0; i < sol.gaps.length; i++) if (sol.gaps[i] === 2 && C[i + 1].f - C[i].f === 1) { const v = rint(bitsEnd(sol.s[i], 2 * C[i].list.length), 100)[1]; ncs = [C[i + 1].f + (v >= 70 ? 48 : 24)]; if (i0 < 0) i0 = i; }
      if (i0 >= 0) {     // walk from the first coin seen
        let s = bitsEnd(sol.s[i0], 2 * C[i0].list.length), nc = C[i0 + 1].f, nCoin = 0;
        for (let f = C[i0].f + 1; f <= F; f++) { if (f === nc) { const r = rint(s, 100); s = r[0]; nc = f + (r[1] >= 70 ? 48 : 24); nCoin++; } s = step(s); s = bitsEnd(s, 2 * nShk(f, R)); }
        if ((s >>> 0) === (sF >>> 0)) { ncs = [nc]; pin = { nc, coins: nCoin, from: C[i0 + 1].f }; }
      }
      if (!ncs) { ncs = []; for (let nc = F + 1; nc <= C[0].f + 48; nc++) ncs.push(nc); }
      const alts = [[0, 1]].concat(opt.alt || []);
      for (const [dR, w] of alts) out.push({ base: sol.s[0] >>> 0, s: sF, F, ncs: ncs.filter(nc => nc > F), R: R + dR, w, pin });
    }
    return out;
  }
  /* every carry: each seed x M (Mest +-3, a Gaussian of sd mSd about Mest, at least mFloor) x k x the kill frame's chomps x the coin's tick;
   * a state whose entry roll is off the class read: x max(0.005, 1 - conf). Merged by (seed, next coin, M) -> { states [{ s, nc, M, w, w0, e,
   * k, b, base, cd, key }], n (carries), inE }. key: the trajectory (the state walked to the latest M: the same game state with two labels)
   * v305 (console 12-17 22:49, the seed watch): opt.dM (the window, default +-3), opt.alt (the entry class also passes on e2, the roll one draw
   * earlier: the console's), opt.Mr (the menu's real time in frames since the clean frame, as the entry's fade measured it: the battle's load
   * runs ~10 frames of real time without a tick, so the menu's tick M is not its time). With opt.Mr every state's menu is on the page's clock
   * g at Mr0 = round(Mr): x.sh = Mr0 - M (g = tick + sh), weigh / outcomes / spookPlan run on g, the press of g-frame A is at real A + frac,
   * and key is the state itself (s:nc at g = Mr0) */
  function carryAll(seeds, Mest, ent, rollOk, opt) {
    opt = opt || {}; const sd = opt.mSd || 0.6, fl = opt.mFloor || 0.03, DM = opt.dM || 3, M0 = Math.round(Mest), map = new Map(); let n = 0;
    const inCls = c => c.e != null && (rollOk(ent.cls, c.e) || (opt.alt && c.e2 != null && rollOk(ent.cls, c.e2)));
    // v309: opt.bW (the kill frame's chomp count prior, [4], learned per route), a seed's R (the last open frame) and w (its prior)
    const bW = opt.bW || [1, 1, 1, 1], bZ = bW.reduce((a, v) => a + v, 0) / 4;
    for (const x of seeds) for (let dM = -DM; dM <= DM; dM++) { const M = M0 + dM, d = M - Mest, wM = Math.max(fl, Math.exp(-d * d / (2 * sd * sd)));
      for (const k of PUT.K) for (const b of PUT.BND) for (const nc of x.ncs) {
        const c = carry(x.s, x.F, nc, k, M, b, x.R); if (!c) continue; n++;
        const wE = !ent || c.e == null ? 1 : inCls(c) ? 1 : Math.max(0.005, 1 - ent.conf), key = c.s + ':' + c.nc + ':' + M, o = map.get(key), w = wM * wE * (x.w != null ? x.w : 1) * (bW[b] / bZ) / (x.ncs.length * 12);
        if (o) { o.w += w; o.kb.push([k, b, x.R || 0]); } else map.set(key, { s: c.s, nc: c.nc, M, w, e: c.e, e2: c.e2, k, b, R: x.R || 0, kb: [[k, b, x.R || 0]], base: x.base, cd: c.cd }); } }
    const S = [...map.values()]; S.forEach(x => { x.w0 = x.w; });
    let Mr0 = null, frac = 0;
    if (opt.Mr != null) { Mr0 = Math.round(opt.Mr); frac = opt.Mr - Mr0; S.forEach(x => { x.sh = Mr0 - x.M; x.key = (x.s >>> 0) + ':' + x.nc; }); }
    else { const Mx = S.length ? Math.max(...S.map(x => x.M)) : 0; S.forEach(x => { const [a, b] = advFrames(x.s, x.nc, Mx - x.M); x.key = a + ':' + b; }); }
    return { states: S, n, inE: ent ? S.filter(inCls).length : S.length, M0, Mr0, frac };
  }
  /* the coin's spin starts weigh every state (from w0): E [{ f, d, c }] (clean-relative frames) */
  function weigh(S, E, sd) {
    if (!E.length) { S.forEach(x => { x.w = x.w0; }); return; }
    // v305: E on the page's clock g; a state's own frames are g - sh (sh: carryAll's opt.Mr, 0 without it)
    for (const x of S) { const sh = x.sh || 0, n = Math.ceil(E[E.length - 1].f - (x.M + sh)) + 4, D = x.cd.concat(coinDraws(x.s, x.nc, Math.max(0, n)).map(f => f + x.M)).map(f => f + sh); x.w = x.w0 * coinFactor(D, E, 1.5, sd); }
  }
  // trajectories: weight shares, sorted
  function trajectories(S) { const by = new Map(); S.forEach(x => by.set(x.key, (by.get(x.key) || 0) + x.w)); const tot = [...by.values()].reduce((a, w) => a + w, 0); return [...by.entries()].map(([k, w]) => ({ key: k, p: w / tot })).sort((a, b) => b.p - a.p); }
  /* the outcome table of S over A in [from, to]: per state Uint8Arrays m3 / m4 (the max roll; 100 before its menu) */
  function outcomes(x, from, N) {
    from -= x.sh || 0;     // v305: from on the page's clock g (a state's frames are g - sh)
    const m3 = new Uint8Array(N), m4 = new Uint8Array(N); let [s, nc] = advFrames(x.s, x.nc, Math.max(0, from - x.M) + PUT.SP);     // v326: the stream SP frames on (rollsSP)
    for (let a = 0; a < N; a++) { if (from + a < x.M) { m3[a] = m4[a] = 100; continue; } const r = rollsSP(s, nc + PUT.SP); m3[a] = Math.max(r[0], r[1], r[2]); m4[a] = Math.max(m3[a], r[3]);
      if (nc === 0) { s = ri(s, 100); nc = RV >= 70 ? 48 : 24; } s = step(s); nc--; }
    return [m3, m4];
  }
  // the weighted chances per frame from the outcome rows: { from, to, p3, p4, r3 }
  function chances(S, T, qw) {
    const N = T.to - T.from + 1, tail = qTail(qw || qWeights()), p3 = new Float64Array(N), p4 = new Float64Array(N), r3 = new Float64Array(N); let W = 0;
    S.forEach(x => { W += x.w; });
    S.forEach((x, i) => { const w = x.w / W, a3 = T.m3[i], a4 = T.m4[i]; if (!(w >= 1e-6)) return; for (let a = 0; a < N; a++) { p3[a] += w * tail[a3[a]]; p4[a] += w * tail[a4[a]]; if (a3[a] < 45) r3[a] += w; } });
    return { from: T.from, to: T.to, p3, p4, r3 };
  }
  const API = { chainOf, seedsOf, carryAll, weigh, trajectories, outcomes, chances, bitsEnd, coinFactor, adv, rint, PUT, drawList, nShk, carry, advFrames, advOne, coinDraws, rolls, qWeights, qFloor, qTail, band, absBits, spread, spookPlan };
  API.src = () => '(' + GLPCORE.toString() + ')(self);';     // v326: this module's text for the table's workers (gl_live.js glTable)
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else G.GLP = API;
})(typeof window !== 'undefined' ? window : globalThis);
