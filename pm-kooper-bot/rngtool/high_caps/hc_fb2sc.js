/* High Caps, Final Bowser phase 2 strat "T1 Peach Beam + Do Nothing / T2 Super Charge + Do Nothing / T3 Power Bounce" (boss "fb2sc").
 * Pure parts (node: module.exports; the page and its worker: HCFB2SC). The page part (the lock off the Super Charge's rays with the engine's
 * fb2 profile, the carry through Bowser's turn 2, the coin re-check, the plan) is in hc_fb2sc_page.js.
 * Frame 0 = Mario's Super Charge confirm (as charge_live/nbg_model.js). The page's fb2 lock gives states at the rays' end (f0 = 61:
 * the seed before frame 61, the coin's next draw nc, the lightning phases ph = [p130, p220]). From there:
 *  - the partner's Do Nothing on frame G (the Strategies list's A): nbg_model.js turn() (Bowser's AI on G + 13 with turn 2's vars,
 *    his Close Call roll when Mario is in Danger) and after() (the attack to the turn 3 menu: a dodge, a guarded or unguarded hit, a
 *    KO and the Life Shroom's revive), then the menu's idle frames (lightning, coin, step);
 *  - the Power Bounce with the target A on frame d: the first hit on d + 45, one every P frames (the boots: Normal 26), the cap roll
 *    one frame before each next hit (rand_int(100) <= 120, 72, 43, 25, 15, 9, 5, 3, 1, 0 ...), each hit's stars by its damage.
 * Damage on Final Bowser phase 2 (emulator, sc_t3_log.py: 7 runs, Normal Boots, Super Charge +3, Bowser 89 HP): the first hit does 2,
 * then 1, 1, ... - after a Close Call dodge and after a KO with the Life Shroom alike (the charge is kept through the revive): the jump's
 * base (Normal Boots 1) + the charge (3) - Bowser's defence (2), at least 1, one less a bounce. */
(function (G) {
  'use strict';
  const NODE = typeof module !== 'undefined' && module.exports;
  let NBG_, RC_;
  const NBG = () => NBG_ || (NBG_ = NODE ? require('../charge_live/nbg_model.js') : G.NBG);
  const Rc = () => RC_ || (RC_ = NODE ? require('../pmrng_core.js') : (G.PMRNG || (typeof R !== 'undefined' ? R : null)));
  const MUL = 0x5D588B65, adv = s => (Math.imul(s, MUL) + 1) >>> 0;
  function randInt(st, mx) { const m = mx === 100 ? 1009 : mx, dv = Math.floor(0xFFFFFFFF / (m + 1)); let v; do { st.s = adv(st.s); v = Math.floor(st.s / dv); } while (v > m); return mx === 100 ? Math.floor(v / 10) : v; }
  const A130 = [78, 83, 113, 118], A220 = [18, 78, 88, 178];
  const lightAt = (f, ph) => { const a = ((f + ph[0]) % 130 + 130) % 130, b = ((f + ph[1]) % 220 + 220) % 220; let n = 0; for (const x of A130) if (x === a) n++; for (const x of A220) if (x === b) n++; return n; };
  /* one menu frame F of S = { s, nc }: lightning, the coin if due, the step. Returns true / false for a coin draw (shine or not), else null */
  function idle(S, F, ph) { for (let i = lightAt(F, ph); i > 0; i--) randInt(S, 359); let c = null; if (F === S.nc) { c = randInt(S, 100) >= 70; S.nc += c ? 48 : 24; } S.s = adv(S.s); return c; }
  const TH = (() => { const t = []; let c = 200; for (let i = 0; i < 64; i++) { c = Math.floor(c * 60 / 100); t.push(c); } return t; })();
  const nstars = dm => (dm >= 9 ? 11 : dm >= 5 ? 10 : dm >= 3 ? 8 : 6);
  const per = () => (typeof G.hcBootsPer === 'function' ? G.hcBootsPer() : 26);
  const killHits = (hp, dmg0) => { if (!(hp < Infinity)) return 200; let n = 0, s = 0; while (s < hp && n < 200) { s += Math.max(1, dmg0 - n); n++; } return n; };
  /* the bounces with the target A on frame d, S = the state at the start of d */
  function bounces(S0, d, ph, dmg0, hp) {
    const st = { s: S0.s >>> 0 }, kill = killHits(hp, dmg0), P = per(); let nc = S0.nc, k = 0, hit = 0;
    for (let f = d; f < d + 45 + P * 63; f++) {
      for (let i = lightAt(f, ph); i > 0; i--) randInt(st, 359);
      if (f === d + 44 + P * (k + 1) && k === hit - 1) { if (randInt(st, 100) > TH[k]) return k + 2; k++; }
      if (f === d + 45 + P * hit) { if (hit >= kill) return hit; for (let i = nstars(Math.max(1, dmg0 - hit)); i > 0; i--) randInt(st, 359); hit++; if (hit >= kill) return hit; }
      if (f === nc) nc += randInt(st, 100) >= 70 ? 48 : 24;
      st.s = adv(st.s);
    }
    return k + 2;
  }
  /* Bowser's vars before turn 2 (T1's Peach Beam: no Star Rod; T1's own attack unknown -> the Body Slam / Claw flags) */
  const FLAGS = [[true, true, 1 / 3], [false, true, 1 / 3], [true, false, 1 / 3]];
  function vars2(so, co) { const v = Rc().fbnbVars(2); if (!so) v.sinceSlam = 0; if (!co) v.sinceClaw = 0; return v; }
  /* the base damage: Normal Boots 1 (Super 2, Ultra 3) + the charge - Bowser's defence 2 (phase 2 after the Peach Beam; measured above) */
  const DEF = 2;
  function dmg0Of(boots, charge) { const b = boots === 'ultra' ? 3 : boots === 'super' ? 2 : 1; return Math.max(1, b + charge - DEF); }
  /* the carry from the lock state st = { s, nc, ph, f0 = 61 } with the Do Nothing on frame G, to the turn 3 menu. o = { hp (Mario's HP
   * before Bowser's turn), vars (else each of FLAGS), gd (guard share of a hit, default 0.7), shroom (a Life Shroom left, default true),
   * boots, charge (default 3) }. Returns [{ S (the state before frame f), f (the menu frame), atk, cc, ko, hp, dmg0, w }] */
  function carry(st, G0, o) {
    o = o || {}; const N = NBG(), out = [], hp = o.hp != null ? o.hp : 2, gdW = o.gd != null ? o.gd : 0.7, ch = o.charge != null ? o.charge : 3;
    const flags = o.vars ? [[null, null, 1]] : FLAGS;
    for (const [so, co, wf] of flags) {
      const v = o.vars || vars2(so, co), f0 = st.f0 || 61;
      if (G0 + N.K.dnAI < f0) continue;
      const r = N.turn({ s: st.s >>> 0, nc: st.nc, inst: [] }, f0, { move: 'donothing', G: G0, vars: v, ph: st.ph, danger: hp <= 5 });
      if (!r.S) continue;
      const hit = !!N.HIT.g[r.atk] && !(r.cc != null && r.cc < 30);
      for (const [gd, wg] of hit ? [[true, gdW], [false, 1 - gdW]] : [[true, 1]]) {
        const c = N.after(r.S, r.f, { atk: r.atk, aiAt: r.aiAt, cc: r.cc, hp, gd, ph: st.ph, shroom: o.shroom !== false });
        if (!c) continue;
        out.push({ S: { s: c.S.s >>> 0, nc: c.S.nc }, f: c.f, atk: r.atk, cc: r.cc, ko: c.ko, hp: c.hp, gd: hit ? gd : null, dmg0: dmg0Of(o.boots, ch), w: wf * wg });
      }
    }
    return out;
  }
  /* ---------- the tracker: the lock's states through the partner's Do Nothing (frame G unknown) and Bowser's turn to the T3 menu ----------
   * The Do Nothing is not seen on the page (the Strategies list's close needs the target screen saved, which High Caps keeps for the Power
   * Bounce; the status bar stays up through Bowser's turn), so every frame G from GMIN on is a hypothesis: each lock state runs idle
   * (lightning, coin, step) and on each frame G spawns the turn (Bowser's AI on G + 13, the Close Call roll in Danger, the attack to the
   * T3 menu: carry()). The coin stays in view through the partner's menu, Bowser's turn and the T3 menu (emulator renders), so every coin
   * draw of a hypothesis is checked against the shines seen: a predicted shine with a tap near it (tap's draw frame - draw in TOL) x
   * (1 - PMISS), without one x PMISS; a predicted plain draw with a tap near it x PFALSE, else x (1 - PFALSE). Hypotheses that reach the
   * same seed and coin at the same frame are one from there (most G inside one coin interval do: the same extra draws), so they merge.
   * Mario's HP before Bowser's turn: Danger (Close Call roll; a hit is a KO and the Life Shroom) or 6+ (no roll; a guarded hit leaves 3),
   * half each unless set. The Do Nothing's prior: a hazard HZ a frame from GMIN on (the idle state's weight x (1 - HZ) a frame, a turn
   * spawned on G x HZ), so the turn hypotheses outweigh the idle ones once the coin shows Bowser's draws.
   * The lock leaves the lightning phases open (447-5502 hypotheses on the renders) and its next coin frame is loose (one page run of the
   * first render had the true seed with coin frames 64-70 against the true 81: nothing after frame 61 shapes the rays), so each lock seed
   * and phase is tried with every next-coin frame 61..108 (Tracker opts.ncAll; the prior halves every 8 frames from the lock's). Evidence: the purple bolts seen (the 220-frame source,
   * hc_fb2.js's onsets, on picture frames: BOLT_LAG) weigh the 220 phase (a bolt no phase explains x BOLT_MISS); a shine seen with no
   * coin draw of the hypothesis near it x PTAP. Only the HMAX likeliest lock states spawn turns; one that becomes likely later spawns
   * the Do Nothing frames it missed (re-run from its start, its evidence from G on taken back, the turn's own coin draws judged instead). */
  const TOL = [-2.5, 5.5], HZ = 1 / 150, L1H = Math.log(1 - 1 / 150), PMISS = 0.08, PFALSE = 0.04, PTAP = Math.log(0.05), GMIN = 100, KEEP = 1e-4, KEEP_IDLE = Math.log(1e-2), HMAX = 12, HMAX2 = 48, BF_MAX = 2, PMAX = 20000, BOLT_MISS = Math.log(0.1);
  const A220B = [18, 78, 88, 178], BOLT_LAG = [1, 10];     // a bolt drawn on frame F shows on picture frame F + 1 .. F + 10 (the capture simulation: + 6.3 .. + 8.2 on 3 page runs; hc_fb2.js took + 2)
  function Tracker(hyps, o) {
    o = o || {}; const T = { idle: [], kids: [], fObs: 61, hp: o.hp || [[2, 0.5], [10, 0.5]], gd: o.gd != null ? o.gd : 0.7, boots: o.boots, charge: o.charge != null ? o.charge : 3, spawned: 0, merged: 0, hmax: o.hmax || HMAX, keep: Math.log(o.keep || KEEP), bfMax: o.bfMax || BF_MAX };
    let H = hyps;
    if (o.ncAll) { const seen = new Map(); for (const h of hyps) { const k = h.s + ':' + h.ph[0] + ':' + h.ph[1]; const g = seen.get(k); if (!g || g.w < h.w) seen.set(k, h); }
      H = []; for (const h of seen.values()) for (let nc = 61; nc <= 108; nc++) H.push({ s: h.s, nc, ph: h.ph, w: h.w * Math.pow(0.5, Math.abs(nc - h.nc) / 8), f0: h.f0 }); }     // (the lock's own coin frame first: half the prior every 8 frames off)
    const tot = H.reduce((a, h) => a + h.w, 0);
    T.idle = H.map(h => ({ S: { s: h.s >>> 0, nc: h.nc }, s0: h.s >>> 0, nc0: h.nc, f: h.f0 || 61, f0: h.f0 || 61, ph: h.ph, lw: Math.log(h.w / tot), pend: [], df: [], tj: 0, jl: [], gNext: GMIN, blw: 0 }));
    return T;
  }
  const amax = a => { let m = -Infinity; for (const x of a) if (x > m) m = x; return m; };     // (no spread: tens of thousands of lock states)
  const lse = a => { const m = amax(a); return m + Math.log(a.reduce((s, x) => s + Math.exp(x - m), 0)); };
  /* evidence up to frame fObs: obs = { near(f) -> a tap's draw frame within TOL of f, vis(f) -> the coin in view for a draw on f, taps:
   * the taps' draw frames in order }. Each predicted coin draw: a shine with / without a tap near it, a plain draw with a tap near it; each
   * tap: no draw of the hypothesis near it (its frame key d - TOL[1]) */
  function judge(p, fObs, obs) {
    let k = 0; for (; k < p.pend.length && p.pend[k][0] <= fObs; k++) { const [f, sh] = p.pend[k]; if (!obs.vis(f)) continue; const n = obs.near(f), d = Math.log(sh ? (n ? 1 - PMISS : PMISS) : (n ? PFALSE : 1 - PFALSE)); p.lw += d; if (p.jl) p.jl.push([f, d]); }
    if (k) p.pend = p.pend.slice(k);
    const tp = obs.taps; if (!tp) return;
    for (; p.tj < tp.length && tp[p.tj] <= fObs; p.tj++) { const d = tp[p.tj]; let ok = false; for (let i = p.df.length - 1; i >= 0; i--) { const e = d - p.df[i]; if (e > TOL[1]) break; if (e >= TOL[0]) { ok = true; break; } } if (!ok) { p.lw += PTAP; if (p.jl) p.jl.push([d - TOL[1], PTAP]); } }
    if (p.df.length > 40) p.df = p.df.slice(-20);
  }
  /* the bolts seen (picture frames) against a lightning phase: log weight */
  function boltLw(ph, bolts) { let l = 0; for (const b of bolts) { const d = ((b + ph[1]) % 220 + 220) % 220; let ok = false; for (const a of A220B) { const e = ((d - a) % 220 + 220) % 220; if (e >= BOLT_LAG[0] && e <= BOLT_LAG[1]) { ok = true; break; } } if (!ok) l += BOLT_MISS; } return l; }
  /* one idle frame of a particle, its coin draw queued */
  function step1(p) { const c = idle(p.S, p.f, p.ph); if (c !== null) { p.pend.push([p.f, c]); p.df.push(p.f); } p.f++; }
  /* spawn the turn for Do Nothing on frame G0 from lock state p, S0 = its state at the start of G0, pre = its unjudged coin draws before
   * G0, df = its coin draw frames before G0. The Body Slam / Claw flags (T1's attack unknown) change Bowser's turn only when his AI draws
   * take another branch: flags whose AI gives the same attack and seed run once */
  function spawn(T, p, G0, S0, pre, df, taps) {
    const N = NBG(), C = Rc(), lp = Math.log(HZ), dnAI = N.K.dnAI;
    let lw0 = p.lw - L1H * Math.max(0, p.f - Math.max(G0, GMIN)); for (const [f, d] of p.jl) if (f >= G0) lw0 -= d;     // (the idle state's 'not yet' factors from G0 on taken back too)
    let tj = 0; if (taps) while (tj < taps.length && taps[tj] - TOL[1] < G0 && tj < p.tj) tj++;
    const Sa = { s: S0.s, nc: S0.nc }; for (let f = G0; f < G0 + dnAI; f++) idle(Sa, f, p.ph);
    const grp = new Map(); for (const [so, co, wf] of FLAGS) { const v = vars2(so, co), A = C.fbnbAi(Sa.s, v), k = A.atk + ':' + A.s; const g = grp.get(k); if (g) g.w += wf; else grp.set(k, { v, w: wf }); }
    for (const { v, w: wf } of grp.values()) for (const [hp, wh] of T.hp) {
      const r = N.turn({ s: S0.s, nc: S0.nc, inst: [] }, G0, { move: 'donothing', G: G0, vars: v, ph: p.ph, danger: hp <= 5 });
      if (!r.S) continue;
      const hit = !!N.HIT.g[r.atk] && !(r.cc != null && r.cc < 30), koSame = hit && hp - N.DMG.u[r.atk] <= 0 && hp - N.DMG.g[r.atk] <= 0 && r.atk !== 'claw';
      if (!N.HIT.g[r.atk]) continue;     // (turn 2: always an attack; the Star Rod / wave are not carried)
      const own = (r.coins || []).map(x => [x[0], x[1]]);
      for (const [gd, wg] of hit && !koSame ? [[true, T.gd], [false, 1 - T.gd]] : [[true, 1]]) {
        // the attack to the T3 menu (after()) runs only when the frames reach the turn's end and the hypothesis is still alive
        T.kids.push({ S: { s: r.S.s >>> 0, nc: r.S.nc }, f: r.f, turn: { atk: r.atk, aiAt: r.aiAt, cc: r.cc, hp, gd }, ph: p.ph, lw: lw0 + lp + Math.log(wf * wh * wg), pend: pre.concat(own), df: df.concat(own.map(x => x[0])), tj, G: G0, atk: r.atk, cc: r.cc, blw: p.blw });
        T.spawned++;
      }
    }
  }
  /* a turn hypothesis whose frames reached its turn's end: Bowser's attack to the T3 menu */
  function finish(k) {
    const N = NBG(), o = k.turn, c = N.after(k.S, k.f, { atk: o.atk, aiAt: o.aiAt, cc: o.cc, hp: o.hp, gd: o.gd, ph: k.ph }); k.turn = null;
    if (!c) return false;
    const own = (c.coins || []).map(x => [x[0], x[1]]);
    k.S = { s: c.S.s >>> 0, nc: c.S.nc }; k.f = c.f; k.ko = c.ko; k.hpAfter = c.hp; k.pend = k.pend.concat(own); for (const x of own) k.df.push(x[0]);
    return true;
  }
  /* the Do Nothing frames G0 .. p.f - 1 a lock state missed: re-run from its start */
  function backfill(T, p, G1, taps) {
    const S = { s: p.s0, nc: p.nc0 }, pend = [], df = []; T.bf = (T.bf || 0) + 1; T.bfG = (T.bfG || 0) + Math.max(0, p.f - G1);
    for (let f = p.f0; f < p.f; f++) {
      if (f >= G1) spawn(T, p, f, S, pend.filter(x => x[0] > T.fObs), df.slice(-20), taps);
      const c = idle(S, f, p.ph); if (c !== null) { pend.push([f, c]); df.push(f); }
    }
  }
  /* process to frame fNow (the page's frame now; G up to fNow) with the evidence up to fObs (obs.bolts: the bolts' picture frames) */
  function advance(T, fNow, fObs, obs) {
    const F = Math.floor(fNow), bl = obs.bolts || [], bc = new Map(), bw = ph => { const k = ph[0] * 256 + ph[1]; let v = bc.get(k); if (v == null) { v = boltLw(ph, bl); bc.set(k, v); } return v; };
    // the HMAX likeliest lock states spawn; one that was not spawning joins only BF_MAX a call (its missed frames are re-run). Once the
    // Do Nothing has likely come (the likeliest turn hypothesis' G), the lock states are ranked on their evidence before its AI only
    // (after it every lock state's idle prediction is wrong, the true one's too), and the spawning set grows by BF_MAX a call to HMAX2
    const gTop = T.gTop, rk = p => { if (gTop == null) return p.lw; let l = p.lw; for (const [f, d] of p.jl) if (f >= gTop + 13) l -= d; return l; };
    const hm = gTop == null ? T.hmax : Math.min(HMAX2, T.hmax + (T.grow = (T.grow || 0) + T.bfMax));
    const srt = T.idle.map(p => [rk(p), p]).sort((a, b) => b[0] - a[0]).map(x => x[1]), top = new Set(); let nb = 0;
    for (const p of srt) { if (top.size >= hm) break; const late = Math.max(p.gNext, GMIN, p.f0) < p.f; if (late && nb >= T.bfMax) continue; if (late) nb++; top.add(p); }
    for (const p of T.idle) {
      const on = top.has(p), G1 = Math.max(p.gNext, GMIN, p.f0);
      if (on && G1 < p.f) backfill(T, p, G1, obs.taps);
      while (p.f <= F) { if (on && p.f >= G1) spawn(T, p, p.f, p.S, p.pend.slice(), p.df.slice(-20), obs.taps); if (p.f >= GMIN) p.lw += L1H; step1(p); }
      if (on) p.gNext = p.f;
      judge(p, fObs, obs); const b = bw(p.ph); p.lw += b - p.blw; p.blw = b;
    }
    const m = new Map(), keep = [];
    for (const k of T.kids) {
      const b = bw(k.ph); k.lw += b - k.blw; k.blw = b;
      if (k.turn && k.f <= F && !finish(k)) continue;
      if (!k.turn && k.f <= F) while (k.f < F) step1(k);
      judge(k, fObs, obs);
      if (!k.turn && k.f <= F) { const key = k.S.s + ':' + k.S.nc + ':' + k.f + ':' + k.ph[0] + ':' + k.ph[1], j = m.get(key);     // (the same seed and coin on the same frame: the same future; their few unjudged draws may differ)
        if (j) { j.lw = lse([j.lw, k.lw]); j.n = (j.n || 1) + 1; T.merged++; continue; } m.set(key, k); }
      keep.push(k);
    }
    if (keep.length && T.idle.length) { let b = null; for (const k of keep) if (!b || k.lw > b.lw) b = k; if (lse(keep.map(k => k.lw)) > lse(T.idle.map(p => p.lw))) T.gTop = b.G; }
    // pruning: the turn hypotheses against the best of them (an idle lock state carries no Do Nothing prior and is not comparable), the
    // lock states against the best by the ranking above
    let mk = -Infinity; for (const k of keep) if (k.lw > mk) mk = k.lw;
    T.kids = keep.filter(k => k.lw > mk + T.keep);
    { const r = T.idle.map(p => [rk(p), p]), mr = r.length ? amax(r.map(x => x[0])) : 0; T.idle = r.filter(x => x[0] > mr + T.keep + KEEP_IDLE).map(x => x[1]); }
    if (T.kids.length > PMAX) { T.kids.sort((a, b) => b.lw - a.lw); T.kids = T.kids.slice(0, PMAX); }
    T.fObs = fObs; return T;
  }
  /* the turn-3 states: the turn hypotheses whose menu has come by fNow, weights normalised among them; pIdle = the share of the
   * hypotheses where the Do Nothing has not come (or Bowser's turn is still on) */
  function states(T, fNow) {
    const done = T.kids.filter(k => !k.turn && k.f <= fNow), rest = T.kids.filter(k => k.turn || k.f > fNow).map(k => k.lw).concat(T.idle.map(p => p.lw));
    if (!done.length) return { S: [], pDone: 0 };
    const all = done.map(k => k.lw).concat(rest), Z = lse(all), zd = lse(done.map(k => k.lw));
    return { S: done.map(k => ({ w: Math.exp(k.lw - zd), s: k.S.s, nc: k.S.nc, f0: k.f, ph: k.ph, G: k.G, atk: k.atk, ko: k.ko })), pDone: Math.exp(zd - Z) };
  }
  const API = { lightAt, idle, bounces, carry, vars2, dmg0Of, killHits, FLAGS, randInt, adv, Tracker, advance, states, boltLw, TOL, GMIN };
  if (NODE) module.exports = API; else G.HCFB2SC = API;
})(typeof window !== 'undefined' ? window : globalThis);
