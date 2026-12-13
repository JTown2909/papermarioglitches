//@ v116: Final Bowser Phase 1 on the Ultra Boots Laki route (charge_live/README.md v116, v132). Included by page_template.html
//@ after fb14_live.js.
/* Phase 1's T1 Super Charge is read with the aura profile (Bowser's Star Rod aura is up in Phase 1 too: console clip 16-06-01,
 * log 484e3220, the Phase 1 Charge locks 9bb456e7 at 6776 / 2.44x on the first placement with it).
 * v132 (the runner: "i can not do phase 1 because the bounce is still not tracked"): Phase 1 is tracked to the T2 Power Bounce
 * (fb2_route/p1model.py, p1g_log.py; test_v132 replays 12 emulator logs exactly on the page's model):
 *   - Bowser is Star Rod enchanted from Phase 1's start: his T1 attack (Body Slam / Claw 16, Fire Breath 20; a guard takes 1)
 *     kills Mario at 10 HP, the Life Shroom revives him (the same draws as phase 2's revive, fbStep 'p1hit'); his AI is on
 *     Lakilester's Do Nothing confirm P + 13 (RandInt 80, maybe 60); a guarded Body Slam drops a few draws (S.gd);
 *   - the T2 Power Bounce does no damage (Bowser is enchanted) but its continue rolls run: roll n on D + 71 + 27n (D = the
 *     target-screen A), as phase 2's; the runner wants a 5 cap (route row: a 5 cap needs 6+ on Phase 2 T7, 3 / 4 need 7).
 * Steps: T1 Charge (hand on Mario: its rays lock the seed -> FBP1.states, the fits of fb14Lock's fresh path), T1 Do Nothing
 * (Lakilester's Strategies screen: its close gives P), T2 Power Bounce (hand on Bowser: the plan beeps the target A for 5+).
 * The status-bar coin weighs the states all the way (the menu before the Charge, Mario's T2 menu). Phase 2 T1's Charge still
 * locks afresh (the Star Beam, a whole Peach battle and the Star Spirits come between): after the Power Bounce the route
 * moves to it and holds for FBP1_HOLD. */
var FBP1_HOLD = 90000, FBP1_GIVEUP = 0.5, FBP1_MANIP = true,     /* v175: the T2 beep for 4+ (the runner's route), no coin wait (the runner: no long waits) */ FBP1_OFF_MSG = 'Phase 1: no beep yet - Power Bounce for 4+ (then Spiny Flip; T3 Star Beam), and set P1 bounce to the cap you got (a 3 cap needs 7 on Phase 2 T7). The T2 beep needs T1\'s Spiny Flip modelled first.';     // v151: no Phase 1 manipulation     // (var: chgShow runs before this file is evaluated)
var FBP1 = { t: null, seed: null, outcome: null, score: null, ratio: null };
var FBP1V = { taps: [], vis: [], visFrom: null };      // the coin's shines and the bar's stretches, kept from before the lock
CHG_PROF.fbp1 = Object.assign({}, CHG_PROF.fb1, { id: 'fbp1' });
CHG_PRESS.fbp1 = () => 20000;      // nothing waits on the lock: re-reads for 20 s
const FBP1_AI = 12;     // v133: Bowser's AI on Lakilester's Do Nothing confirm + 12 (battle 2303; v132's + 13 was phase 2's battle)
const FBP1_GOAL = 4,     /* v175: 4+ (99 - 2 - 6 - 5 - 4 - 3 - 2 = 77) */ FBP1_MAXS = 6000, FBP1_PLANS = 1500, FBP1_BUDGET = 60, FBP1_GUARD = 0.7, FBP1_PF_MS = 4, FBP1_TICK = 250;
function fbp1Reset() { Object.assign(FBP1, { t: null, seed: null, outcome: null, score: null, ratio: null, states: null, t0: null, rate: null, lockT: null, pT: null, P: null, plan: null, pbT: null, wGone: 0, doubt: 0, n0: 0, why: null, tickT: 0, pfI: 0, nPlans: 0, ended: false, allOut: false, kept: null, edgeLogged: null, whyLogged: null, lastW: null, spiny: false, pre: null, spinF: null, resplit: false, trk: null, unt: null, uAll: 0, qaltMade: false, cap: null, prior: 0 }); }
fbp1Reset();
function fbp1T1I() { return RT().findIndex(x => x.fb14 === 1 && x.fb14role === 'charge'); }
const fbp1StepI = k => RT().findIndex(x => x[k]);
/* v263 (console 12-09 17:24, Ultra Boots: phase 1's Power Bounce missed its cap, the runner loaded a phase 2 save 59 s later, Super Charged T1
 * and T2 and neither was read: the hold below ran 90 s from the Power Bounce and kept the reader disarmed on Phase 2 T1's step). The status
 * bar's breaks (no bar for FBB_GAP_MS or more, then the bar back) are counted here for every route (FBBRK, from fbp1BarHide's top, the page's
 * barHide): every console log has the phase change as one break of 81-190 s and no phase 1 gap after the Power Bounce over 6 s, so a break
 * after the hold began is phase 2 (the phase change, or a save loaded) and ends the hold. window.__fbp1NoBrk restores the plain 90 s. */
var FBB_GAP_MS = 20000, FBBRK = { last: null, at: [] };
function fbBarBreak(t, upMs) {
  const back = t - (upMs || 0);
  if (FBBRK.last != null && back - FBBRK.last >= FBB_GAP_MS) { FBBRK.at.push(back); if (FBBRK.at.length > 50) FBBRK.at.shift(); slog('barBreak', { at: Math.round(back), gapMs: Math.round(back - FBBRK.last) }); if (typeof fb14BreakNew === 'function') fb14BreakNew(back, back - FBBRK.last); }     // v265: a new Final Bowser attempt (fb14_live.js)
  FBBRK.last = t;
}
/* the breaks whose bar came back after t0 (and by t) */
const fbBreaksSince = (t0, t) => FBBRK.at.filter(x => x > t0 && (t == null || x <= t)).length;
function fbp1Hold(t) {
  const t0 = Math.max(FBP1.t || 0, FBP1.burstT || 0, FBP1.pbT || 0), tt = t != null ? t : performance.now();
  if (!(FBP1 && t0 > 0 && tt - t0 < FBP1_HOLD)) return false;
  if (!window.__fbp1NoBrk && fbBreaksSince(t0, tt)) { if (FBP1.holdEndLog !== t0) { FBP1.holdEndLog = t0; slog('fbP1HoldEnd', { at: Math.round(tt), sinceMs: Math.round(tt - t0), brk: Math.round(FBBRK.at[FBBRK.at.length - 1]), why: 'a status-bar break since phase 1 (the phase change or a save loaded): phase 2 T1\'s Charge is read' }); } return false; }
  return true;
}     // v174 (13:33: FBP1.t the last attempt's; the Power Bounce's close moved Phase 2 T1's step on to Cloud Nine's): from this attempt's burst / Power Bounce
const fbp1Pic = t => (t - FBP1.t0) / FBP1.rate;
const fbp1PressT = d => FBP1.t0 + (d + 3 - 4.7 + num('off')) * FBP1.rate - num('vlag');     // (fb2PressT with t0 = the burst - 16 frames)
/* v137 (console 17:28, log b87c9527: a retry with the route left on the Do Nothing step: the reader never armed (fbp1ArmOk held it for
 * the earlier attempt's read) and Lakilester's confirm went to that attempt's states): a Phase 1 read is this attempt's for
 * FBP1_STALE ms after its lock (the Charge -> Power Bounce takes ~25 s) */
const FBP1_STALE = 60000;
const fbp1Fresh = t => FBP1.lockT == null || (t != null ? t : performance.now()) - FBP1.lockT < FBP1_STALE;     // (no lock time: tests, replays)
const fbp1On = () => !!(FBP1 && FBP1.states && FBP1.t0 != null && !FBP1.ended && fbp1Fresh());
const fbp1StepOn = () => { const s = isRoute() && RT()[routeStep]; return !!(s && (s.fbp1 || s.fbp1dn || s.fbp1pb)); };
/* the Phase 1 read is over (chgDecide / chgRetryStop) */
function fbp1Done(outcome, R) {      // R (v132): the read after fb14Refine (its placement and trigT)
  if (CHG.replay || chgP().id !== 'fbp1') return false;
  const I = CHG.info || {}, b = I.best || {}, trigT = R && R.trigT != null ? R.trigT : CHG.trig ? CHG.trig.t : performance.now();
  if (FBP1.pT != null && FBP1.pT < trigT) FBP1.pT = null;      // a confirm from an earlier attempt
  Object.assign(FBP1, { spiny: false, ended: false, allOut: false, P: null, plan: null, pbT: null, kept: null, edgeLogged: null, whyLogged: null, lastW: null, nPlans: 0, pre: null, resplit: false, seed: outcome === 'lock' ? b.seed || null : null, outcome, score: b.score != null ? b.score : null, ratio: b.ratio != null ? b.ratio : null, lockT: performance.now() });
  let n = 0; if (outcome === 'lock') { try { n = fbp1Build(R || CHG.res, trigT); } catch (e) { slog('fbP1BuildError', { msg: String(e && e.message || e).slice(0, 160) }); n = 0; } }
  slog('fbP1Read', { outcome, seed: FBP1.seed, score: FBP1.score, ratio: FBP1.ratio, alt: CHG.alt || 0, mario: I.mario, states: n, holdMs: FBP1_HOLD });
  // v168 (console 11-26 12:25: Phase 2 T1's full search missed on all three reads, no kept seed within reach - the last attempt 13 min back;
  // 10:16 / 10:39 likewise): Phase 1's T1 lock is the next Charge's window (fbStreamNote; Phase 2 T1 about a minute on, under FBS_HIMAX)
  if (outcome === 'lock' && FBP1.seed && typeof fbStreamNote === 'function') { const sd = parseInt(FBP1.seed, 16); if (sd >= 0) fbStreamNote(sd >>> 0, 'p1'); }
  if (CHG.rec && typeof chgRecEnd === 'function') chgRecEnd(outcome === 'lock' ? 'lock' : 'nolock');
  chgReset();
  if (!n) {      // no lock (or no states): as v116, on to Phase 2 T1's Charge step, held
    FBP1.t = trigT; FBP1.states = null; const j = fbp1T1I(); if (j >= 0 && isRoute() && RT()[routeStep] && (RT()[routeStep].fbp1 || RT()[routeStep].fbp1dn)) setStep(j);
  } else {
    { const s = isRoute() && RT()[routeStep]; if (s && s.fbp1) { const j = fbp1StepI('fbp1dn'); if (j >= 0) setStep(j); } }
    if (FBP1.pT != null) { if (FBP1_SPINY) { if (!FBP1.spiny) fbp1SpinyInput(FBP1.pT); } else fbp1Input(FBP1.pT); }      // Lakilester's confirm was read before the lock (v175: the Spiny Flip's)
  }
  chgShow(); return true;
}
/* v133 (console 20:20, log e284a73c: the Phase 1 read locked 1.2 s after Lakilester's Do Nothing; the route was still on the Charge
 * step (its Mario screen never seen closing), so the Strategies box was not watched, the confirm was lost and the route never
 * reached the Power Bounce): the Charge burst moves the route to the Do Nothing step, as fb14Trigger does on phase 2 (v76) */
function fbp1Trigger() {
  const s = isRoute() && RT()[routeStep]; if (!s || !s.fbp1) return;
  const j = fbp1StepI('fbp1dn'); if (j < 0) return;
  FBP1.pT = null; FBP1.pbT = null; FBP1.burstT = performance.now(); slog('fbP1StepByBurst', { from: routeStep, to: j }); setStep(j); st.lastStepClose = { t: performance.now(), to: j };     // v173: burstT, the Charge's own time (the lock can come after Lakilester's action)
}
/* the lock's fits -> model states (fb14Lock's fresh path, no carry and no joint read: Phase 1's first Charge) */
/* v285 (hotfix): v284's coin spin-phase read is not used by phase 1 (fbp1Build's cphPhaseKeep, fbp1Weigh's cphShineGridLog) unless
 * window.__fbp1Cph is set. On the 10:08 fixture with the menu coin read (8 starts on 19 mod 24) the read split the q 30 fits at once and
 * the doubt fell to 0.002 from frame 500 on with no state of the true lineage left (README "After v284"): a beep there would be planned on
 * wrong states. The read's missed shines still reach the phase 1 taps (addShine); phase 2 and the other pages keep the read.
 * v287: on again by default, with the coin-phase alternatives (fbp1QAlts) and the doubt's floor (fbp1Cap). */
const FBP1_CPH = true, fbp1Cph = () => window.__fbp1Cph != null ? !!window.__fbp1Cph : FBP1_CPH;     // v287: on again (the coin-phase alternatives and fbp1Cap's floor); window.__fbp1Cph = false: off
/* v287 (README "v287", console 12-13 10:08): the true state was the lock's best fit (ph [18, 88], seed index 167 on 61) with its coin on 67
 * (q 30), not 78 (q 17): a draw near 30 the fit gave the coin was something else. Each core fit's roots (FBP1.qsrc) are kept, and their coin is
 * moved onto another phase with the fit's own weight x FBP1_QALT_W (the back walk redone for the new phase): with the coin spin-phase read,
 * at the lock onto the read's phase (the starts' mean, FBP1_QALT_R); without it, at the first shine after the Spiny Flip onto the shine's
 * (FBP1_QALT_TAP, fbp1Resplit). They are split over the emulator's impacts only (FBP1_QALT_IMPS: 44 children, so ~900 roots fit FBP1_SPIN_MAX). */
const FBP1_QALT = true, FBP1_QALT_W = 0.05, FBP1_QALT_SRC = 4000, FBP1_QALT_R = [-0.2, 0.95], FBP1_QALT_TAP = [0, 2.5], FBP1_QALT_IMPS = Array.from({ length: 11 }, (_, i) => 68 + i), FBP1_QALT_IN = 1200, fbp1QAltOn = () => FBP1_QALT && !window.__fbp1NoQAlt;
const fbp1MeanPhase = P => { const a = P.map(x => x * Math.PI / 12); return ((Math.atan2(a.reduce((s, x) => s + Math.sin(x), 0), a.reduce((s, x) => s + Math.cos(x), 0)) * 12 / Math.PI) % 24 + 24) % 24; };     // the starts' mean place on the coin's 24-frame grid
function fbp1QAlts(onNc) {     // v287: the core fits' roots (FBP1.qsrc, frame M + 61) with the coin moved to each other phase onNc(nc, l) takes; the same seed, lightning and fit weight
  const out = [], seen = FBP1.keys || new Set();
  for (const R of FBP1.qsrc || []) for (let q2 = 0; q2 < 24; q2++) { let nc2 = R.M + 13 + q2; while (nc2 <= R.M + 61) nc2 += 24; if (nc2 === R.nc) continue;
    let Bq = null;
    for (const [l, wl] of FB14_LAGS) { if (!onNc(nc2, l)) continue;
      const key = R.s + ':' + nc2 + ':' + R.c.join('') + ':' + R.ph[0] + ':' + R.ph[1] + ':' + l; if (seen.has(key)) continue; seen.add(key);
      if (!Bq) { Bq = []; for (const q3 of [q2, q2 + 24]) if (q3 + 13 < 61) for (const B of fbBackShinesAll(R.y0, R.M + 13, R.M + 13 + q3, R.c, R.ph, R.menuF)) if (B.ok) Bq.push(B); }
      const fw = fb14FadeW(R.ph, l, true), n = Bq.length;
      Bq.forEach((B, bi) => out.push(fbNew({ s: R.s, nc: nc2, f: R.M + 61, c: R.c, ph: R.ph, l, rg: 0, w: wl * R.w0 * B.w * fw * FBP1_QALT_W / n, from: Math.min(R.menuF, R.M + 13), sh: B.sh.slice().sort((a, b) => a - b), key: key + ':a' + bi, tag: 'p1', qalt: nc2 }))); } }
  return out.sort((x, y) => y.w - x.w);
}
function fbp1Build(res, trigT) {
  const H = res && res.fb1 && res.fb1.hyps; if (!H || !H.hy || !H.hy.length) { FBP1.why = 'no hypotheses from the rays'; return 0; }
  const rate = chgRate(), P = fb2Patterns(), M = 0; FBP1.rate = rate; FBP1.t0 = trigT - 16 * rate;
  const menuT = CHG.menuSince || null, menuF = menuT != null ? Math.min(M, Math.max(M - 450, Math.ceil(fbp1Pic(menuT) + 30))) : M;
  const back = x => Math.imul((x - 1) >>> 0, 0x6A76AE6D) >>> 0, x0a = back(H.a >>> 0), combos = [];
  // v133: battle 2303 has no Star Rod aura (emulator: the aura address draws only the Charge's own respawns, which 'chg' models; fbEnd48
  // with c = 0 lands on the logged seed at M + 61): one aura variant, all zero
  for (const h of H.hy) combos.push([h, { aura: new Uint8Array(20), w: Math.exp((h.sc - H.best) / Math.max(1, FB14_SIG * H.best)) }]);
  combos.sort((x, y) => y[1].w - x[1].w);
  const src = [], paOf = ph => [(((ph[0] - M) % 130) + 130) % 130, (((ph[1] - M) % 220) + 220) % 220], fresh = [], seen = new Set(); let nOk = 0;
  const core = H.best - FB14_TOL * Math.abs(H.best);     // v282: the fits within phase 2's tolerance; the wider ones (FBP1_FIT_TOL) only wait in FBP1.pre (fbp1Resplit)
  for (const [h, AV] of combos) {
    if (nOk >= FB14_COMBOS) break;
    const c = new Uint8Array(20); for (let j = 0; j < 20; j++) c[mod20(M + 13 + j)] = AV.aura[j];
    const pa0 = paOf(P.list[h.p].ph[0]); let x0 = x0a; for (let i = fbBolts(M + 13, pa0); i; i--) x0 = back(x0);
    const E = fbEnd48(x0, M, h.q, c, pa0); if (!(h.br ? !E.shq : (h.q + 24 >= 48 || E.shq))) continue; nOk++;
    for (const ph of P.list[h.p].ph) {
      const pa = paOf(ph); let y0 = x0a; for (let i = fbBolts(M + 13, pa); i; i--) y0 = back(y0);
      const Bs = fbBackShinesAll(y0, M + 13, M + 13 + h.q, c, pa, menuF);     // v140: every coin history the RNG allows
      for (const [l, wl] of FB14_LAGS) {
        const key = E.s + ':' + E.nc + ':' + c.join('') + ':' + pa[0] + ':' + pa[1] + ':' + l; if (seen.has(key)) continue; seen.add(key);
        const fw = fb14FadeW(pa, l, true);     // v144: the battle's fade-in
        Bs.forEach((B, bi) => fresh.push(fbNew({ s: E.s >>> 0, nc: E.nc, f: M + 61, c, ph: pa, l, rg: 0, w: wl * AV.w * B.w * (B.ok ? 1 : 1e-3) * fw, from: Math.min(menuF, M + 13), sh: B.sh.slice().sort((a, b) => a - b).concat(E.sh), key: key + (bi ? ':h' + bi : ''), tag: 'p1', wide: h.sc < core || undefined })));
      }
      if (h.sc >= core) src.push({ s: E.s >>> 0, nc: E.nc, c, ph: pa, y0, w0: AV.w, M, menuF });     // v287: the coin-phase alternatives' roots (fbp1QAlts)
    }
  }
  FBP1.qsrc = src.slice(0, FBP1_QALT_SRC); FBP1.keys = seen; let nAlt = 0; FBP1.qaltMade = false; FBP1.uAll = 0;
  FBP1.prior = fresh.reduce((a, S) => a + S.w, 0) + (fbp1QAltOn() ? FBP1.qsrc.reduce((a, R) => a + R.w0 * FBP1_QALT_W * 23, 0) : 0);     // fbp1Cap's model floor
  if (fbp1Cph() && typeof cphKeepStarts === 'function' && fbp1QAltOn()) { const K = cphKeepStarts(t => fbp1Pic(t) - 4.8, trigT);     // v287: the read's phase: the roots' coin moved onto it, weighed as their fits
    if (K) { const m = fbp1MeanPhase(K.P), A = fbp1QAlts((nc, l) => { const r = (((m - nc - l) % 24) + 24) % 24; return r <= FBP1_QALT_R[1] || r >= 24 + FBP1_QALT_R[0]; }); nAlt = A.length; for (const S of A) fresh.push(S); FBP1.qaltMade = true; } }
  if (!FBP1.qaltMade && fbp1QAltOn()) for (const R of FBP1.qsrc) FBP1.uAll += R.w0 * FBP1_QALT_W * 23;     // the alternatives not made yet (fbp1Cap)
  FBP1.priorRead = null;
  if (fbp1Cph() && typeof cphPhaseKeep === 'function') { const KP = cphPhaseKeep(fresh, t => fbp1Pic(t) - 4.8, 'fbp1', trigT);     // v284: the menu coin's spin phase picks the q at the lock (shared/coin_phase.js)
    // v292: with the coin-phase alternatives made on the read's phase, the read is evidence the model can follow: the floor's prior is the
    // one left after the read (fbp1Cap). Console 12-13 15:27: the lock 7b49d877 right (seed watch), 48 of its 352 states on the read's
    // phase, the states the coin kept on the watch's stream, but the floor against the whole prior held the doubt at 0.886: no plan
    if (KP && KP.on && nAlt > 0 && !window.__fbp1FloorAll) FBP1.priorRead = fresh.reduce((a, S) => a + S.w, 0); }
  fresh.sort((x, y) => (x.wide ? 1 : 0) - (y.wide ? 1 : 0) || y.w - x.w); FBP1.states = fresh.slice(0, FBP1_MAXS + nAlt); FBP1.n0 = fresh.length; FBP1.wGone = 0;
  slog('fbP1States', { fits: H.hy.length, combos: nOk, states: FBP1.states.length, wide: FBP1.states.filter(S => S.wide).length, qalt: nAlt, of: fresh.length, menuF, fadeD: (D => D == null ? null : +D.toFixed(1))(fb14FadeD(0, true)) });
  return FBP1.states.length;
}
/* Lakilester's Do Nothing confirm (its Strategies screen closing, read at tObs): Bowser's AI on P + 13 in every state, the shifts
 * of phase 2's Do Nothing reads (FB14_SHIFTS_S) */
function fbp1Input(tObs) {
  if (!fbp1On()) return; const c = fbp1Pic(tObs) - fb14Van('S', 'screen'), F = Math.round(c), out = [];
  fbp1Advance(F - 3);
  for (const S of FBP1.states) for (const [d, wd] of FB14_SHIFTS_S) {
    const Fd = F + d - S.l; if (S.f > Fd + FBP1_AI) continue;
    const T = fbClone(S); T.w = S.w * wd; T.p1m = 1; T.gd = null; T.aiF = Fd + FBP1_AI; fbEv(T, { k: 'ai', f: Fd + FBP1_AI, turn: 1 }); out.push(T);
  }
  out.sort((x, y) => y.w * (y.lw || 1) - x.w * (x.lw || 1)); FBP1.states = out.slice(0, FBP1_MAXS); FBP1.P = F;
  slog('fbP1DoNothing', { F, c: +c.toFixed(2), states: FBP1.states.length, of: out.length });
}
/* v175 (the runner's route: T1 Charge; Lakilester Spiny Flip; the runner, 11-26: "it might be possible to recycle the hallway bowser turn 1 for
 * phase 1 since it uses the same moves"): Lakilester's Spiny Flip, confirmed on the bar's hide (tObs; as Hallway's, VAN.B), thrown with A on the
 * aim: its energy effect on the confirm + 39 (fbStep 'spin'), the impact's 6 x rand(359) on + imp (the runner's A throws, "ナイス": impact
 * ~ + 60..72 in the 13:33 clip; FBP1_IMPS), Bowser's AI on the impact + 43 (fb2_route/p1spiny_log.py: 13 emulator runs, every draw replayed
 * through fbStep to Mario's T2 menu, 648 frames exact). The FBP1_SPIN_IN heaviest states split by the confirm's shift and the impact. */
const FBP1_SPINY = true, FBP1_IMPS = Array.from({ length: 29 }, (_, i) => 58 + i), FBP1_SPIN_SH = [[-2, 0.15], [-1, 0.25], [0, 0.4], [1, 0.2]], FBP1_SPIN_IN = 500, FBP1_SPIN_MAX = 40000, FBP1_HITMASK = [30, 100];     /* v185: 500 (was 150) of the lock states through the split (11-29 11:24: the true one was past the 150th of 388) */
function fbp1Take(A) {     // v287: the parents to split, in A's order: the FBP1_SPIN_IN first states and the FBP1_QALT_IN first coin-phase alternatives
  let a = 0, b = 0; const n = FBP1_SPIN_IN; return A.filter(S => S.qalt ? b++ < FBP1_QALT_IN : a++ < n);
}
function fbp1SpinSplit(L, F, out) {      // each state of L by the confirm's shift and the impact (the children in L's order); the parents with no child kept under FBP1_SPIN_MAX
  const X6 = [359, 359, 359, 359, 359, 359], left = [];
  for (const S of L) { if (out.length >= FBP1_SPIN_MAX) { left.push(S); continue; }
    const IM = S.qalt ? FBP1_QALT_IMPS : FBP1_IMPS, wi = 1 / IM.length;     // v287: a coin-phase alternative over the emulator's impacts (fb2_route/p1watch_log.py: A on confirm + 44..54, impact A + 24)
    for (const [d, wd] of FBP1_SPIN_SH) { const Fd = F + d - S.l; if (S.f > Fd + 39) continue;
      for (const imp of IM) { const T = fbClone(S); T.w = S.w * wd * wi; T.p1m = 1; T.gd = null; T.aiF = Fd + imp + 43;
        fbEv(T, { k: 'spin', f: Fd + 39, end: Fd + 119 }); fbEv(T, { k: 'p1d', f: Fd + imp, m: X6 }); fbEv(T, { k: 'ai', f: Fd + imp + 43, turn: 1 }); out.push(T); } } }
  return left;
}
function fbp1SpinyInput(tObs) {
  if (!fbp1On()) return; const c = fbp1Pic(tObs) - VAN.B(), F = Math.round(c), out = [];
  fbp1Advance(F - 3);
  const A = FBP1.states.filter(S => !S.wide).sort((x, y) => y.w * (y.lw || 1) - x.w * (x.lw || 1)), L = fbp1Take(A), Wd = FBP1.states.filter(S => S.wide).sort((x, y) => y.w - x.w);
  const left = fbp1SpinSplit(L, F, out), Lset = new Set(L);
  { let g = 0; for (const S of A) if (!Lset.has(S)) g += S.w; for (const S of left) g += S.w; for (let i = FBP1_SPIN_MAX; i < out.length; i++) g += out[i].w; FBP1.wGone = (FBP1.wGone || 0) + g; }     // v279: the states left out keep their prior in the background (fbp1Weigh)
  // v282: the states not split are kept (FBP1.pre) for fbp1Resplit: the coin's first shine after the Spiny Flip can pick a phase none of the split ones has
  FBP1.pre = left.concat(A.filter(S => !Lset.has(S)), Wd).slice(0, FBP1_PRE_MAX); FBP1.spinF = F; FBP1.resplit = false;
  FBP1.trk = []; FBP1.unt = new Map(); { const Ls = new Set(left); for (const S of L) { if (Ls.has(S)) fbp1Unt(S); else FBP1.trk.push([S.nc, S.l, S.w]); } } for (const S of A) if (!Lset.has(S)) fbp1Unt(S); for (const S of Wd) fbp1Unt(S);     // v287: fbp1Cap's books
  FBP1.states = out.slice(0, FBP1_SPIN_MAX); FBP1.P = F; FBP1.spiny = true;
  slog('fbP1Spiny', { F, c: +c.toFixed(2), from: L.length - left.length, states: FBP1.states.length, kept: FBP1.pre.length, imps: [FBP1_IMPS[0], FBP1_IMPS[FBP1_IMPS.length - 1]] });
}
/* v282 (console 12-13 10:08, seed watch: the lock eff17da7 was right, but its fits within FB14_TOL all drew the coin on M + 13 + 17 (q 17, the coin
 * on 30 / 54 / 78 ...); the clip's coin drew on 43 / 67 / 91 ... (q 30: a fit at -23.5, just outside the tolerance's 22; its window has bolts on 30 and
 * 60 where q 17's has the coin, the same draw count) and every shine after the Spiny Flip (240, 481, 602, 674, 769, 937) is on that phase.
 * q 17's states were 2049 of 2942, so the Spiny Flip's 500 heaviest held no state on the true phase and the coin ruled every state out by 939).
 * The coin draws every 24 frames from its phase whatever it rolls, so a shine fixes the phase (mod 24) on its own. On the first shines after the
 * Spiny Flip, when fewer than FBP1_RESPLIT_MIN of the split states are on the phase they show, the kept unsplit states on that phase (FBP1.pre)
 * are split too (once) and join the list; fbp1Weigh then drops the off-phase ones. */
const FBP1_FIT_TOL = 0.02, FBP1_PRE_MAX = 20000, FBP1_RESPLIT_MIN = 200;
const fbp1OnTaps = (S, Ts) => Ts.every(x => { const r = (((x - S.nc - S.l) % 24) + 24) % 24; return r <= 4.5 || r >= 22; });
function fbp1Resplit(h) {
  if (!FBP1.spiny || FBP1.resplit || !FBP1.pre || !FBP1.pre.length || window.__fbp1NoResplit) return 0;
  const Ts = FBP1V.taps.map(t => fbp1Pic(t) - 4.8).filter(x => x > FBP1.P && x < h - 4); if (!Ts.length) return 0;
  FBP1.resplit = true; let m = 0; for (const S of FBP1.states) if (fbp1OnTaps(S, Ts) && ++m >= FBP1_RESPLIT_MIN) break;
  if (m >= FBP1_RESPLIT_MIN) { FBP1.pre = null; return 0; }
  // v287: with them the core roots' coin moved onto the shine's phase (fbp1QAlts; the read's phase was tried at the lock)
  const A = fbp1QAltOn() ? fbp1QAlts((nc, l) => Ts.every(x => { const r = (((x - nc - l) % 24) + 24) % 24; return r <= FBP1_QALT_TAP[1] || r >= 24 + FBP1_QALT_TAP[0]; })) : [], C = FBP1.pre.filter(S => fbp1OnTaps(S, Ts)).concat(A).sort((x, y) => y.w - x.w), L = fbp1Take(C), out = []; FBP1.pre = null;
  { const inL = new Set(L); for (const S of C) if (S.qalt && !inL.has(S)) FBP1.wGone = (FBP1.wGone || 0) + S.w; }
  if (!L.length) { slog('fbP1Resplit', { taps: Ts.map(x => +x.toFixed(1)), on: m, from: 0 }); return 0; }
  const left = fbp1SpinSplit(L, FBP1.spinF, out); let g = 0; for (const S of L) if (!S.wide && !S.qalt) g += S.w; for (const S of left) if (!S.wide && !S.qalt) g -= S.w; for (const S of left) if (S.qalt) FBP1.wGone = (FBP1.wGone || 0) + S.w; FBP1.wGone = Math.max(0, (FBP1.wGone || 0) - g);
  FBP1.qaltMade = FBP1.qaltMade || A.length > 0; { const Ls = new Set(left), Lin = new Set(L); for (const S of C) { if (Lin.has(S) && !Ls.has(S)) { FBP1.unt.delete(S.key); FBP1.trk.push([S.nc, S.l, S.w]); } else fbp1Unt(S); } }
  for (const T of out) FBP1.states.push(T);
  slog('fbP1Resplit', { taps: Ts.map(x => +x.toFixed(1)), on: m, qalt: A.length, from: L.length - left.length, states: out.length, n: FBP1.states.length });
  return out.length;
}
/* a state past Bowser's AI splits into guarded (FBP1_GUARD) and not: v133, every attack draws differently with the guard (battle 2303) */
function fbp1Split(S, out) {
  if (S.gd !== null || S.aiF == null || S.f <= S.aiF) return;
  S.gd = 1; const T = fbClone(S); T.gd = 0; T.w = S.w * (1 - FBP1_GUARD); S.w *= FBP1_GUARD; out.push(T);
}
/* every state to logic frame h (- its lag), at most FBP1_PF_MS of work when budgeted */
function fbp1Advance(h, budget) {
  const L = FBP1.states; if (!L || !L.length) return true; const t0 = performance.now(), add = []; let i = budget && FBP1.pfRef === L ? FBP1.pfI || 0 : 0, done = true; if (!(i < L.length)) i = 0; FBP1.pfRef = L;     // v136 (console 17:09: the Do Nothing input cut 42000 states to 6000 and a stale pfI past the new list's end threw on every picture: no plan)
  for (let n = 0; n < L.length; n++) { const S = L[i]; i = i + 1 < L.length ? i + 1 : 0;
    if (S.aiF != null && S.gd === null && S.f < h - S.l) { fbRun(S, Math.min(h - S.l, S.aiF + 1)); fbp1Split(S, add); }
    if (S.f < h - S.l) fbRun(S, h - S.l);
    if (budget && (n & 31) === 31 && performance.now() - t0 > budget) { done = false; break; } }
  FBP1.pfI = i; if (add.length) for (const T of add) { if (T.f < h - T.l) fbRun(T, h - T.l); L.push(T); }
  return done;
}
/* v287 (README "v287"): the doubt's floor from the states the Spiny Flip split could not take. After the split the shines are matched by
 * chance by many lineages (10:08: ~120 lineages fit all six shines at 939, the true one among them), so a fit does not say the true state was
 * split: the states left out (unsplit lock states, coin-phase alternatives past the room, alternatives not made) on the shines' phase would fit
 * as often as the split ones. Floor = U / (U + T) x E / (E + 1): U, T the prior of the left-out and split states on the taps' phase (T with
 * the pruned ones), E the lineages fitting beyond one (the effective count of distinct roots kept). One lineage left: no floor. */
const FBP1_MODEL_EPS = 0.01;
function fbp1Unt(S) { if (FBP1.unt) FBP1.unt.set(S.key, [S.nc, S.l, S.w]); }
function fbp1Cap(keep, h) {
  if (!FBP1.spiny || !FBP1.trk || window.__fbp1NoCap) return 0;
  const Ts = FBP1V.taps.map(t => fbp1Pic(t) - 4.8).filter(x => x > FBP1.P && x < h - 4), on = (nc, l) => !Ts.length || fbp1OnTaps({ nc, l }, Ts);
  let T = 0, U = FBP1.qaltMade ? 0 : FBP1.uAll * (Ts.length ? (FBP1_QALT_TAP[1] - FBP1_QALT_TAP[0] + 1) / 24 : 1);
  for (const [nc, l, w] of FBP1.trk) if (on(nc, l)) T += w; for (const [nc, l, w] of FBP1.unt.values()) if (on(nc, l)) U += w;
  const m = new Map(); for (const S of keep) m.set(S.key, (m.get(S.key) || 0) + S.w * S.lw); let a = 0, b = 0; for (const v of m.values()) { a += v; b += v * v; }
  const E = b > 0 ? Math.max(0, a * a / b - 1) : 0, cap1 = U + T > 0 ? U / (U + T) * E / (E + 1) : 0;
  // the model floor: the share of the lock's prior still on the taps' (and the read's) phase; when the evidence leaves only a corner of
  // it (10:08 with the read and no alternatives: the q 30 wide fits, 1e-5 of the prior, fit while the true kind was not modelled), the
  // chance that the page's model lacks the true state (FBP1_MODEL_EPS) outweighs it
  const P0 = FBP1.priorRead || FBP1.prior, r = P0 > 0 ? Math.min(1, (U + T) / P0) : 1, cap = FBP1_MODEL_EPS / (FBP1_MODEL_EPS + r);     // v292: priorRead (fbp1Build)
  FBP1.cap = { U: +U.toExponential(2), T: +T.toExponential(2), E: +E.toFixed(1), left: +cap1.toFixed(3), r: +r.toExponential(2), cap: +cap.toFixed(3) }; return cap;
}
/* the states' weights from the coin since their lock (fb14Weigh without the attack / bolt evidence) */
function fbp1Weigh(h) {
  const V = FBP1V, vis = V.vis.concat(V.visFrom != null ? [[V.visFrom, null]] : []).map(([a, b]) => [fbp1Pic(a) + 30, Math.min(b == null ? h - 4 : fbp1Pic(b) - 4, h - 4)]).filter(([a, b]) => b > a);
  const tapF = V.taps.map(t => fbp1Pic(t) - 4.8), Wd = 6.5 * (ZW_RHO + ZW_FALSE), Lm = (1 - FB_PMISS) / Wd, Lf = ZW_FALSE / (ZW_RHO + ZW_FALSE), near = (x, f) => x - f >= -2 && x - f <= 4.5;
  let mx = 0, tot0 = FBP1.wGone || 0; const out = [], Ts = tapF.filter(x => x < h).sort((a, b) => a - b), visS = vis.slice().sort((a, b) => a[0] - b[0]), lLm = Math.log(Lm), lLf = Math.log(Lf), lPm = Math.log(FB_PMISS);
  const PH = fbp1Cph() && typeof cphFrames === 'function' ? cphFrames(t => fbp1Pic(t) - 4.8, -1e9, h - 6) : null;
  for (const S of FBP1.states) {
    // v185 (console 11-29 11:24: a guarded Fire Breath; the guard's star and the fire read as a shine on its hit, AI + ~45): the coin is not read
    // while Bowser's T1 attack lands (FBP1_HITMASK frames from his AI), either way
    const m0 = S.aiF != null ? S.aiF + S.l + FBP1_HITMASK[0] : null, m1 = m0 != null ? S.aiF + S.l + FBP1_HITMASK[1] : null, inM = x => m0 != null && x >= m0 && x <= m1;
    tot0 += S.w; const [na, nb, nc] = fbCoinCount(S.sh, S.l, S.from, Ts, h, visS, null, m0, m1, -2, 4.5); let lw = Math.exp(na * lLm + nb * lLf + nc * lPm + (PH ? cphShineGridLog(PH, S.sh, S.l, S.from + S.l, h - 6) : 0)), err = nb + nc;     // v282: + the coin's spin phase     // v200: one pass (fb14_live.js fbCoinCount)
    S.lw = lw; S.err = err; if (err > FB_MAXERR) continue; out.push(S); mx = Math.max(mx, S.w * lw);
  }
  const keep = out.filter(S => S.w * S.lw >= mx * ZW_CUT), sum = keep.reduce((a, S) => a + S.w * S.lw, 0);
  let nVis = 0; for (const [a, b] of vis) nVis += Math.max(0, b - Math.max(a, 0));
  const bg = tot0 * ZW_BG0 * Math.exp(-ZW_RHO * nVis);
  const d0 = keep.length ? bg / (bg + sum) : 1; return { list: keep, doubt: keep.length ? Math.max(d0, fbp1Cap(keep, h)) : 1, d0, n: FBP1.states.length };
}
const fbp1Horizon = now => Math.floor(fbp1Pic(now - num('vlag')) - 10);
/* the pictures: the bar's stretches, the states stepped toward the horizon, the plan kept current on the Power Bounce step */
function fbp1Frame(t, present) {
  const V = FBP1V;
  if (present && V.visFrom == null) V.visFrom = t;
  if (!present && V.visFrom != null) { V.vis.push([V.visFrom, t]); if (V.vis.length > 200) V.vis.shift(); V.visFrom = null; }
  if (!fbp1On()) return;
  if (!fbp1StepOn()) { FBP1.ended = true; slog('fbP1Ended', { states: FBP1.states.length, plans: FBP1.nPlans || 0 }); return; }     // the route left Phase 1 (the press, a retry, a reset): no more stepping
  if (t - (FBP1.tickT || 0) > FBP1_TICK) {
    FBP1.tickT = t; const h = fbp1Horizon(performance.now()); fbp1Resplit(h);
    if (fbp1Advance(h, FBP1_PF_MS * 3)) {
      const W = fbp1Weigh(h); FBP1.doubt = W.doubt; FBP1.kept = W.list.length;
      // v279 (console 12-13 09:34, seed watch: Phase 1 T2 planned 4+ at 0.91, doubt 0.05; Bowser capped the bounce at 3): the prune took the
      // dropped states' prior out of the background's mass too (tot0 in fbp1Weigh), so each prune lowered the doubt by itself: 0.60 with
      // 47982 states, 0.05 with the 963 the 553 shine left. The dropped prior stays in the background (FBP1.wGone), as phase 2's fb14Weigh keeps it.
      if (W.list.length && W.list.length < FBP1.states.length && FBP1.states.length > 64) { const keep = new Set(W.list); let g = 0; for (const S of FBP1.states) if (!keep.has(S)) g += S.w; FBP1.wGone = (FBP1.wGone || 0) + g; FBP1.states = W.list; }     // the coin's misfits go
      if (!W.list.length && !FBP1.allOut) { FBP1.allOut = true; slog('fbP1AllOut', { h, taps: V.taps.map(x => +fbp1Pic(x).toFixed(1)).filter(x => x < h).slice(-12) }); }
    }
  } else fbp1Advance(fbp1Horizon(performance.now()), FBP1_PF_MS);
}
function fbp1Tap(t) { FBP1V.taps.push(t); if (FBP1V.taps.length > 400) FBP1V.taps.shift(); }
/* the bounces for target-A frames d0..d1 (logic) of state S: each value the bounce count, FBP1_GOAL meaning that many or more
 * (v133: hits from D + 45 with their damage stars; a cap is the first failed roll + 2, so once rolls 0..GOAL-3 pass, 5+ is certain) */
function fbp1Row(S, d0, d1) {
  const B = fbClone(S); if (B.f > d0 + 45) return null; fbRun(B, d0 + 45); const out = new Int8Array(d1 - d0 + 1), end = 71 + 27 * (FBP1_GOAL - 3) + 1;
  for (let d = d0; d <= d1; d++) {
    const T = fbClone(B); T.pbn = 0; T.pbgo = true; T.pbk = -1; fbEv(T, { k: 'pbh', f: d + 45, n: 0 });
    while (T.f < d + end && T.pbgo !== false) fbStep(T);
    out[d - d0] = T.pbgo === false ? Math.min(FBP1_GOAL, T.pbk + 2) : FBP1_GOAL; fbStep(B);
  }
  return out;
}
function fbp1RowC(S, d0, d1) { const C = S._pb; if (C && d0 >= C.lo && d1 <= C.lo + C.arr.length - 1) return C.arr.subarray(d0 - C.lo, d1 - C.lo + 1); const W = d1 - d0 + 40, arr = fbp1Row(S, d0, d0 + W); if (!arr) return null; S._pb = { lo: d0, arr }; return arr.subarray(0, d1 - d0 + 1); }
const fbp1HasRow = (S, d0, d1) => !!(S._pb && d0 >= S._pb.lo && d1 <= S._pb.lo + S._pb.arr.length - 1);
/* v185 (console 11-29 10:48, and every console Phase 1 since v170: "the bounce timer never started"; 11014 states, fbP1NoPlan 'working' for
 * 10 s, no plan): the rows were worked out on the page's thread, 60 ms each 300 ms tick, ~6 us a state-frame here, and a row reached 40 frames
 * past the plan's first frame, so with 1500 states (the weight is flat: the heaviest 1500 of 8439 hold 71%) the first rows went stale before
 * the last were done and the plan never came. The rows now come from workers (the model's own functions, fbsSrc), for a span that starts
 * FBP1W.lead ahead (the last answer's time and some) and runs FBP1W_PAD past the plan's window: the plan waits for the answer, then beeps
 * inside the span; an answer for other states (a retry, another read) is dropped. window.__fbsSync or no Worker: the old way */
const FBP1W_PAD = 120, FBP1W_MAXW = 4, FBP1W_LEAD0 = 1500;
const FBP1W = { w: null, ok: null, job: null, seq: 0, span: null, lead: FBP1W_LEAD0, ms: null };
function fbp1wSrc() { return fbsSrc() + '\nconst FBP1_GOAL = ' + FBP1_GOAL + ';\n' + fbp1Row.toString()
  + '\nonmessage = e => { const d = e.data, out = d.L.map(([S, d0, d1]) => fbp1Row(S, d0, d1)); postMessage({ id: d.id, k: d.k, out }, out.filter(Boolean).map(x => x.buffer)); };'; }
function fbp1wOn() {
  if (window.__fbsSync || typeof Worker === 'undefined' || FBP1W.ok === false) return false;
  if (!FBP1W.w) { try { const url = URL.createObjectURL(new Blob([fbp1wSrc()], { type: 'text/javascript' })), n = Math.max(1, Math.min(FBP1W_MAXW, ((navigator.hardwareConcurrency || 2) - 1) | 0));
    FBP1W.w = []; for (let i = 0; i < n; i++) { const w = new Worker(url); w.onmessage = fbp1wDone; w.onerror = e => { slog('fbP1WorkerError', { msg: String(e.message || e).slice(0, 160) }); FBP1W.ok = false; FBP1W.job = null; }; FBP1W.w.push(w); } FBP1W.ok = true; }
    catch (e) { FBP1W.ok = false; FBP1W.w = null; return false; } }
  return true;
}
const fbp1wGen = () => FBP1.t0 + ':' + FBP1.P + ':' + (FBP1.lockT || 0);
/* rows for states L over the page frames a .. b (each state's own logic frames: minus its lag) */
function fbp1wSend(L, a, b) {
  const id = ++FBP1W.seq, W = FBP1W.w, parts = W.map(() => []);
  L.forEach((S, i) => parts[i % W.length].push(S));
  FBP1W.job = { id, a, b, L: parts, left: 0, t0: performance.now(), gen: fbp1wGen(), n: L.length };
  parts.forEach((P, k) => { if (!P.length) return; FBP1W.job.left++; W[k].postMessage({ id, k, L: P.map(S => [fbClone(S), a - S.l, b - S.l]) }); });
  slog('fbP1WorkerJob', { id, states: L.length, a, b, workers: FBP1W.job.left, lead: Math.round(FBP1W.lead) });
}
function fbp1wDone(e) {
  const d = e.data, J = FBP1W.job; if (!J || J.id !== d.id) return;
  if (J.gen === fbp1wGen()) J.L[d.k].forEach((S, i) => { const arr = d.out[i]; if (arr) S._pb = { lo: J.a - S.l, arr }; });
  if (--J.left > 0) return;
  FBP1W.job = null; const ms = performance.now() - J.t0; FBP1W.ms = ms;
  if (J.gen !== fbp1wGen()) { slog('fbP1WorkerStale', { id: J.id, ms: Math.round(ms) }); return; }
  FBP1W.span = { a: J.a, b: J.b, gen: J.gen }; FBP1W.lead = Math.max(600, Math.min(4000, 1.5 * ms + 400));
  slog('fbP1WorkerRows', { id: J.id, states: J.n, ms: Math.round(ms), a: J.a, b: J.b });
  const s = isRoute() && RT()[routeStep]; if (s && s.fbp1pb && !(st.plan && st.plan.prof === 'fbp1') && typeof makePlan === 'function') { st.planTry = performance.now(); makePlan(); }
}
/* the T2 Power Bounce plan (makePlan, on the Power Bounce step while its target screen is up): the target-A frame with the best
 * 5+ share (fb2PlanT7's rule: the perfect-press share must reach Settings > Best chance) */
function fbp1Plan(cScr) {
  const s = isRoute() && RT()[routeStep]; if (!s || !s.fbp1pb) return false;
  if (!FBP1_MANIP) { FBP1.plan = { none: 'off' }; if (cScr != null) return FBP1.plan; if (st.msg !== FBP1_OFF_MSG) { st.msg = FBP1_OFF_MSG; render(); } return true; }     // v151: no Phase 1 manipulation
  if (cScr == null && typeof seriesHold === 'function' && seriesHold('fbp1')) return true;
  const why1 = w => { if (FBP1.whyLogged !== w) { FBP1.whyLogged = w; slog('fbP1NoPlan', Object.assign({ why: w, states: FBP1.states ? FBP1.states.length : null, ended: FBP1.ended, fresh: fbp1Fresh(), P: FBP1.P }, FBP1.lastW || {})); } };     // v146 (console 11-24 20:54: a lock, Lakilester read, no plan and no word why): each silent no-plan is logged once
  if (!fbp1On()) { why1(FBP1.outcome === 'lock' ? 'states gone' : 'no lock'); st.msg = FBP1.outcome === 'lock' ? 'No edge: the Phase 1 states are gone. Power Bounce normally (aim for 4+).' : 'No beeps: Phase 1\'s Charge did not lock. Power Bounce normally (aim for 4+).'; if (cScr == null) render(); return true; }
  if (FBP1.P == null) { why1('no Do Nothing confirm'); st.msg = 'No edge: Lakilester\'s Spiny Flip was not read (the bar hiding as it starts). Power Bounce normally (aim for 4+).'; if (cScr == null) render(); return true; }
  const now = performance.now(), rate = FBP1.rate, cNow = cScr != null ? cScr : fbp1Pic(now + num('vlag')), h = Math.floor(cNow) - 10;
  fbp1Advance(h); const Wt = fbp1Weigh(h), L = Wt.list, dz = Wt.doubt; FBP1.lastW = { h, kept: L.length, doubt: +dz.toFixed(3), taps: FBP1V.taps.map(x => +fbp1Pic(x).toFixed(1)).filter(x => x > 0 && x < h).slice(-8) };
  // v150 (console 11-25 16:43: "it said no lock and then suddenly tried to lock": doubt 0.68 at the target screen read "Power Bounce
  // normally", the coin settled it to 0.22 4 s later and the plan beeped after the runner had pressed): while states are left and the
  // doubt is under FBP1_GIVEUP the page says to wait on the target screen; "Power Bounce normally" only past it or with no state left
  if (L.length && dz >= 0.5 && dz < FBP1_GIVEUP) { why1('coin-wait'); FBP1.plan = { none: 'coin wait' }; st.msg = 'WAIT on the target screen: the coin is still deciding between the Phase 1 seeds (' + Math.round(100 * dz) + '% doubt). The beeps come if it settles; it says "Power Bounce normally" if it does not.'; if (cScr == null) { if (st.plan && st.plan.prof === 'fbp1') st.plan = null; cancelBeeps(); render(); } return true; }
  if (!L.length || dz >= 0.5) { why1('coin'); FBP1.plan = { none: 'no state fits' }; st.msg = 'No edge: the coin does not fit the Phase 1 states the page kept. Power Bounce normally (aim for 4+).'; if (cScr == null) { if (st.plan && st.plan.prof === 'fbp1') st.plan = null; cancelBeeps(); render(); } return true; }
  const G = FBP1_GOAL; let W = Math.max(0, Math.round(Math.max(1, num('zwwin')) * 1000 / rate));
  let from = Math.ceil(cNow + num('lead') * 1000 / rate + 1);
  if (cScr == null) for (let i = 0; i < 300 && fbp1PressT(from) < earliestPress(now); i++) from++;
  const SP = L.length > FBP1_PLANS ? L.slice().sort((x, y) => y.w * y.lw - x.w * x.lw).slice(0, FBP1_PLANS) : L, tot = SP.reduce((a, S) => a + S.w * S.lw, 0);
  if (cScr == null && fbp1wOn()) {     // v185: the rows from the workers (FBP1W)
    const sp = FBP1W.span && FBP1W.span.gen === fbp1wGen() ? FBP1W.span : null;
    if (sp && from - 1 < sp.a) from = sp.a + 1;     // (the span starts ahead of the clock: the plan's first frame is its first)
    const Wn = sp ? Math.min(W, sp.b - 1 - from) : -1, wt = x => x.w * x.lw;
    let have = 0; if (Wn >= 0) for (const S of SP) if (fbp1HasRow(S, from - 1 - S.l, from + Wn + 1 - S.l)) have += wt(S);
    // (the heaviest FBP1_PLANS move a little with the coin tick to tick: the job takes a quarter more, and a plan stands on 90% of them)
    if (Wn < Math.min(W, 20) || have < 0.9 * tot) {
      if (!FBP1W.job || FBP1W.job.gen !== fbp1wGen() || performance.now() - FBP1W.job.t0 > 15000) { const a = Math.ceil(cNow + (num('lead') * 1000 + FBP1W.lead) / rate), n = Math.round(1.25 * FBP1_PLANS);
        fbp1wSend(L.length > n ? L.slice().sort((x, y) => y.w * y.lw - x.w * x.lw).slice(0, n) : L, a - 1, a + W + FBP1W_PAD + 1); }
      why1('working'); if (st.plan && st.plan.prof === 'fbp1') { st.plan = null; cancelBeeps(); } FBP1.plan = { none: 'working' };
      st.msg = 'Phase 1 Power Bounce: working out the bounces for ' + SP.length + ' seeds (about ' + Math.max(1, Math.round((FBP1W.ms || FBP1W.lead) / 1000)) + ' s). Stay on the target screen.'; render(); return true; }
    W = Wn; }
  else if (cScr == null) { const tb = performance.now(); let left = 0;
    for (const S of SP) { if (fbp1HasRow(S, from - 1 - S.l, from + W + 1 - S.l)) continue; if (performance.now() - tb > FBP1_BUDGET) { left++; continue; } fbp1RowC(S, from - 1 - S.l, from + W + 1 - S.l); }
    if (left) { why1('working'); if (st.plan && st.plan.prof === 'fbp1') { st.plan = null; cancelBeeps(); } FBP1.plan = { none: 'working' }; st.msg = 'Phase 1 Power Bounce: working out the bounces for ' + SP.length + ' seeds (' + Math.round(100 * (1 - left / SP.length)) + '%). Stay on the target screen.'; render(); return true; } }
  const s5 = new Array(W + 1).fill(0), e5 = new Array(W + 3).fill(0), e4 = new Array(W + 3).fill(0);
  const viaW = cScr == null && FBP1W.ok === true && !window.__fbsSync; let totU = tot;     // v185: with the workers only their rows (no row worked out here); the weight of the states that have one
  if (viaW) { totU = 0; for (const S of SP) if (fbp1HasRow(S, from - 1 - S.l, from + W + 1 - S.l)) totU += S.w * S.lw; }
  for (const S of SP) { const b = viaW && !fbp1HasRow(S, from - 1 - S.l, from + W + 1 - S.l) ? null : fbp1RowC(S, from - 1 - S.l, from + W + 1 - S.l); if (!b) continue; const w = S.w * S.lw / totU;
    for (let k = 0; k <= W; k++) for (const [d, q] of (typeof psPD === 'function' ? psPD() : PRESS_ERR)) s5[k] += w * q * (b[k + 1 + d] >= G ? 1 : 0);
    for (let i = 0; i < W + 3; i++) { if (b[i] >= G) e5[i] += w; if (b[i] >= G - 1) e4[i] += w; } }
  let k = 0; for (let i = 1; i <= W; i++) if (s5[i] > s5[k] + 1e-12) k = i;
  const pk = ppWiden(ppPick(e5, e4, from - 1, from + W + 1, from, W, x => s5[x - from] || 0, 'safe3'), e5, from - 1, from + W + 1, from, W, 'fbp1'); if (pk.ok) k = pk.target - from;     // v139: ppWiden
  const d = from + k, plan = { d, p5: (1 - dz) * s5[k], pp5: (1 - dz) * e5[k + 1], win: pk.ok ? pk.run.length : 0, doubt: +dz.toFixed(3), states: L.length, planned: SP.length, tPress: fbp1PressT(d) };
  FBP1.plan = plan; if (cScr != null) return plan;
  if (!(plan.pp5 >= num('zwedge'))) {
    plan.none = 'edge'; if (st.plan && st.plan.prof === 'fbp1') st.plan = null; cancelBeeps();
    if (FBP1.edgeLogged !== d) { FBP1.edgeLogged = d; slog('fbP1NoEdge', { d, pp5: +plan.pp5.toFixed(3), p5: +plan.p5.toFixed(3), doubt: plan.doubt, states: plan.states }); }
    st.msg = 'No edge yet: no target-A frame in the next ' + num('zwwin') + ' s gives 5 bounces for enough of the ' + L.length + ' Phase 1 states (best ' + Math.round(100 * plan.pp5) + '% with a perfect press). Stay on the target screen: the page keeps looking (or Power Bounce normally, about 32%).';
    render(); return true;
  }
  cancelBeeps(); playBeeps(plan.tPress);
  const w5 = pk.ok ? pk.run : { start: d, end: d, length: 1 };
  st.msg = null; st.plan = { tMade: now, w: { start: w5.start, end: w5.end, length: w5.length }, target: d, tPress: plan.tPress, tLast: plan.tPress - (d - 0.5 + num('off')) * rate, rate, carried: true, from, to: from + W, first: from - 1, prof: 'fbp1', tab: e5.map(v => (1 - dz) * v >= Math.min(0.5, 0.8 * (1 - dz) * Math.max(...e5))), chance: e5.map(v => +((1 - dz) * v).toFixed(3)), tab4: null, type: 'fbp1', beeps: nBeeps() };
  FBP1.nPlans++; slog('fbP1Plan', plan); render(); return true;
}
/* Phase 2 T1's Charge step during the hold: no arming (chgFrame); Phase 1's Do Nothing step after the read: no second read */
function fbp1ArmOk(P, t) {
  const s = isRoute() && RT()[routeStep];
  if (P && P.id === 'fbp1' && s && s.fbp1dn && FBP1.outcome != null && FBP1.lockT != null && fbp1Fresh(t)) return false;     // v137: an earlier attempt's read does not hold it
  if (!P || P.id !== 'fb1' || !fbp1Hold(t)) return true; return !(s && s.fb14 === 1 && s.fb14role === 'charge');
}
/* a screen close on a Phase 1 step (checkPress): the Charge's moves on to the Do Nothing step; the Do Nothing's gives P; the
 * Power Bounce's is the press (its readout), then Phase 2 T1's Charge step, held. On Phase 2 T1's Charge step during the hold
 * the route stays. Returns true when the route is not to move by the usual next step. */
/* v171 (console 11-26 12:59 and 13:09: the route stayed on Phase 1's T2 Power Bounce step - its target screen's close not read - through the Power
 * Bounce, Spiny Flip and Star Beam): on that step the bar's first hide after Mario's T2 menu (the action begins; the bar is up ~1.5 s on that menu,
 * Bowser's T1 turn runs with it hidden) moves the route to Phase 2's T1 Charge, as the target screen's close would */
function fbp1BarHide(t, upMs) {
  fbBarBreak(t, upMs);     // v263: the bar's breaks, every route
  // v173 (console 11-26 13:24: Lakilester's Spiny Flip began 3.3 s after the Charge, 3 s before its lock; FBP1.t was still the last attempt's):
  // timed from this attempt's Charge burst
  const s = isRoute() && RT()[routeStep], t0 = FBP1.burstT != null ? FBP1.burstT : FBP1.t; if (!s || t0 == null || t - t0 > 150000) return;
  // v172 (console 11-26 13:14: Spiny Flip is picked from the abilities menu, not the Strategies box, so T1's partner confirm was never read; the
  // route stayed a step behind and took T2's Power Bounce for it): on the Spiny Flip step the bar's first hide 1.5 s past the Charge's burst
  // (Lakilester's T1 action) is that confirm and moves the route to T2's Power Bounce step
  if (s.fbp1dn) { if (t - t0 < 1500 || (FBP1.pT != null && FBP1.pT > t0)) return;
    FBP1.pT = t; slog('fbP1PartnerByHide', { at: Math.round(t), upMs: Math.round(upMs), sinceChargeMs: Math.round(t - t0) }); if (FBP1_SPINY && fbp1On() && !FBP1.spiny) { try { fbp1SpinyInput(t); } catch (e) { slog('fbP1SpinyError', { msg: String(e && e.message || e).slice(0, 160) }); } }
    const j = RT().findIndex(x => x.fbp1pb); if (j >= 0) { setStep(j); st.lastStepClose = { t, to: j }; } if (typeof render === 'function') render(); return; }
  if (!s.fbp1pb || FBP1.pT == null) return;
  if (t - FBP1.pT < 2000 || FBP1.pbT != null && FBP1.pbT > FBP1.pT) return;
  slog('fbP1PbByHide', { at: Math.round(t), upMs: Math.round(upMs), to: fbp1T1I(), sinceConfirmMs: Math.round(t - FBP1.pT) });
  fbp1KeepStep(s, t); return;     // v175: as the target screen's close (the press read against the beep, the route on to Phase 2 T1)
  st.msg = 'Phase 1 Power Bounce started: the route waits on Phase 2\'s T1 Charge. Set "P1 bounce" (top of the route) to the cap you got: a 4 / 5 cap needs 6+ on Phase 2 T7 (then Spiny Flip), a 3 cap needs 7.'; if (typeof render === 'function') render();
}
function fbp1KeepStep(stp, tObs) {
  if (stp && stp.fbp1) return false;      // v132: on to the Do Nothing step
  if (stp && stp.fbp1dn) {
    if (FBP1.pT != null && FBP1.pT > (FBP1.burstT || FBP1.t || 0) && tObs - FBP1.pT < 1500) return true;     // v172: the bar's hide already took this confirm
    FBP1.pT = tObs; slog('fbP1Confirm', { at: Math.round(tObs), locked: fbp1On() });
    if (fbp1On() && !FBP1_SPINY) fbp1Input(tObs); else if (fbp1On() && !FBP1.spiny) fbp1SpinyInput(tObs); return false;     // v175: the Spiny Flip input (once)
  }
  if (stp && stp.fbp1pb) {
    FBP1.pbT = tObs; FBP1.t = tObs; const P = st.plan && st.plan.prof === 'fbp1' ? st.plan : null;
    if (P && fbp1On()) { const c = (tObs - P.tLast - num('vlag')) / P.rate - VAN.B() - num('pfix');     // (as fb2PbPress reads T7's)
      slog('fbP1Press', { target: P.target, c: +c.toFixed(2), err: +(c - P.target).toFixed(2) }); try { const wk = pressShow(P, c, 'Final Bowser Phase 1, Power Bounce'); if (typeof leverPressNote === 'function') leverPressNote('Final Bowser Phase 1, Power Bounce', c - P.target, 'fbp1', wk); } catch (e) {} }
    const j = fbp1T1I(); if (j >= 0) { setStep(j); st.lastStepClose = { t: tObs, to: j }; }
    st.msg = 'Phase 1 Power Bounce pressed. Set "P1 bounce" (top of the route) to the cap you got: a 4 / 5 cap needs 6+ on Phase 2 T7 (then Spiny Flip), a 3 cap needs 7.'; if (typeof render === 'function') render(); return true;
  }
  if (stp && stp.fb14 === 1 && stp.fb14role === 'charge' && fbp1Hold(tObs)) { slog('fbP1StepKept', { at: Math.round(tObs), why: 'Phase 1 T2 / T3 or the cutscenes', sinceMs: Math.round(tObs - FBP1.t) }); return true; }
  return false;
}
function fbp1Line() {
  if (!FBP1) return '';
  const s = isRoute() && RT()[routeStep], on = s && (s.fbp1 || s.fbp1dn || s.fbp1pb);
  if (FBP1.outcome == null && !on) return '';
  const tail = ' Phase 2 T1\'s Charge locks afresh (the Peach battle comes between).';
  if (FBP1.outcome == null) return '<br><span class="note">Final Bowser Phase 1: its T1 Super Charge is read here; then Lakilester\'s Do Nothing (just confirm it) and the T2 Power Bounce on the beep (5 bounces).' + tail + '</span>';
  if (FBP1.outcome !== 'lock' || !FBP1.states) return '<br><span class="note">Final Bowser Phase 1: ' + (FBP1.outcome === 'lock' ? 'seed ' + FBP1.seed + ' read, but no model state came of it' : 'no clear seed') + ': no Power Bounce beep this time.' + tail + '</span>';
  const pc = x => Math.round(100 * x) + '%', P = FBP1.plan;
  return '<br><span class="note">Final Bowser Phase 1: seed ' + FBP1.seed + ' (' + FBP1.score + ', ' + FBP1.ratio + 'x), ' + FBP1.states.length + ' states' + (FBP1.doubt ? ', doubt ' + pc(FBP1.doubt) : '') +
    (FBP1.P != null ? '; Do Nothing read' : '; waiting for Lakilester\'s Do Nothing') + (P ? '; T2 Power Bounce: ' + (P.none ? 'no plan (' + P.none + (P.pp5 != null ? ', best 5+ ' + pc(P.pp5) : '') + ')' : 'target A on +' + P.d + ': 5+ bounces ' + pc(P.pp5) + ' with a perfect press (window ' + P.win + '), ' + pc(P.p5) + ' with your press spread') : '') + '.' + tail + '</span>';
}
window.__fbp1 = { v132: { build: (res, t) => fbp1Build(res, t), input: t => fbp1Input(t), advance: h => fbp1Advance(h), weigh: h => fbp1Weigh(h), row: (S, a, b) => fbp1Row(S, a, b), plan: c => fbp1Plan(c), S: () => FBP1, V: () => FBP1V, pic: t => fbp1Pic(t), GOAL: FBP1_GOAL } };
