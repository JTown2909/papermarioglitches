//@ Final Bowser phase 2, T1 -> T4 (and the carry to T6), live (charge_live/README.md, v74; fb2_route/README.md section 7).
//@ Inlined into page_template.html after fb2_live.js; //@ lines are dropped. Needs the page globals R, FRAME, $, num, slog,
//@ st, V, CHG, chgRate, beepAt, cancelBeeps, playBeeps, nBeeps, earliestPress, pressDist, PRESS_ERR, zwChoose, render,
//@ isRoute, RT, routeStep, setStep, fb2Patterns, FB2_P130, FB2_P220, the ZW_* constants and chgSearch.
/* ---------- Final Bowser phase 2, T1-T4: the aura Charge lock, Bowser's misses, and the carry into T6 ----------
 * The route: T1 Super Charge, Cloud Nine; T2 Super Charge, Lakilester Do Nothing; T3 Jammin' Jelly, Do Nothing; T4 Super
 * Charge, Do Nothing (the Draining Shockwave, blocked); T5 Peach Beam; T6 Super Charge, the popup A; T7 Power Bounce.
 * Bowser's star aura draws 16 rand_int(359) per 20 frames, so the Hallway's Charge model does not fit these Charges:
 * the profile 'fb1' (charge_live.js) scores the rays with the aura, the lightning and the coin as unknown extra draws
 * (kernel.c fb1score: the best monotone path), then fits the fight's 20-frame aura pattern, the lightning pattern and
 * the first coin (fb1struct) and keeps every fit within FB14_TOL of the best. Each fit, with every lightning phase pair
 * behind its pattern and console lag 0 / 1 after the rays, is a state of the tracker below.
 * From the lock the turn is a closed model (fb2_route/t14model.py, emulator logs exact to the dodge test 64 / 64, and
 * through the next menu after every miss): per frame the bolts, the script draws (the Charge rays' creations on Mario's
 * confirm M + 13 / + 16, the Jelly's sparkles on M + 118, Cloud Nine's puffs on P + 200 .. 209, Bowser's AI on P + 13
 * after Do Nothing / P + 332 after Cloud Nine, the dodge test on AI + 52 / 62 / 55 / 72 by attack, the wave's own draws),
 * the coin, the aura, the rays' respawns, the wave's particles, the step. The lever is the partner's confirm P (the
 * runner waits on that screen): Bowser misses when the test is < 50 (Cloud Nine); on T4 the wave must also come.
 * The coin on every menu weighs the states (the v72 tracker's likelihood, ZW_*); each later Charge (T2, T4) is locked
 * again and checked against the carried states. The states are carried through T4 into T5's menu up to the Peach Beam
 * confirm; the beam itself is not modelled, but it takes 8654-9351 more random numbers than frames to T6's Charge
 * (fb2_route/t5_steps.py, 120 emulator runs), so the T6 Charge is searched only on that stretch of the carried stream
 * (charge_live.js chgSearch opts.cands) instead of all 2^32 seeds: no slow fresh lock at T6. */
/* v139 (console 17:39 clip against log 7a42652c: the page caught 30 of 37 coin shines - 81%; Phase 2's pictures come every 20-26 ms,
 * and a shine is ~4 frames of a faint flash): the Final Bowser trackers' coin miss rate is the measured one, not ZW_PMISS's 2%,
 * and a state is dropped after FB_MAXERR coin errors (a 40-60 s carry sees 2-3 missed shines: ZW_MAXERR's 3 dropped the true one) */
var FB_PMISS = 0.2, FB_MAXERR = 6;
const FB14_TOL = 0.008, FB14_TOL_WIDE = 0.04, FB14_HY_MIN = 60, FB14_SIG = 0.004, FB14_COMBOS = 1200, FB14_MAXH = 12000, FB14_LAGS = [[0, 0.75], [1, 0.25]];
// v110 (diagnostic: tests / offline budget runs): window.__fb14cfg overrides a lock budget (combos, maxh = the lock's cap, maxc = the input cap, av)
const fb14K = (k, d) => (typeof window !== 'undefined' && window.__fb14cfg && window.__fb14cfg[k] != null ? window.__fb14cfg[k] : d);
// v129: Mario's death and the Life Shroom revive after a hit on T1-T4 (emulator, revive_log.py): draws at fixed offsets from
// the hit's test frame: the claw's or slam's sparks (rvclaw, rvslam*), the energy effect (rv205), two bursts (rvburst) with the frame's events; the sparkles after the aura.
const FB14_REVIVE_SP = (() => { const o = {}; [[360,1],[362,1],[363,1],[364,1],[365,1],[390,1],[391,1],[392,1],[393,1],[395,1]].forEach(([d, n]) => { o[d] = n; }); for (let d = 366; d < 390; d++) o[d] = (d - 366) % 3 === 1 ? 1 : 2; return o; })();     // sets of 6 sparkle draws
/* v134 (console 20:36 T3, clip 20:33: Mario guarded Bowser's Body Slam ("ナイス", 15) and died; emulator t14_log.py T3 with an A on
 * the hit's frame - 3 .. - 1 (the 11 sparks' frame = test + 17): the guarded slam draws no rand_int(2) x 2 (test + 22) and none of
 * the three 6-spark bursts (+ 75 / 81 / 87), 20 numbers fewer; the revive is the same. A guarded claw or fire draws the same as an
 * unguarded one (tried on every frame of the window). A state whose T1-T3 slam hits Mario splits there (fbStep S.kids, adopted by
 * fb14Adopt): FB14_SLAMGUARD of its weight guarded (S.gd2 = 1), the rest not. */
const FB14_SLAMGUARD = 0.7;
const FB14_DELTA = { slam: 52, claw: 62, fire: 55, wave: 72, lightning: 99 }, FB14_AIAFTER = { cn: 332, nothing: 13 }, FB14_JELLY = 118;
// v132: the Power Bounce's continue thresholds (powerbounce/fb2model.py TH: 120, 72, 43, ...), for the Phase 1 T2 rolls (fbp1_live.js)
const FB14_PBTH = (() => { const t = []; let c = 200; for (let i = 0; i < 30; i++) { c = Math.floor(c * 60 / 100); t.push(c); } return t; })();
// v133: Phase 1 Bowser (battle 2303) has power-bounce chance 50, not phase 2's 60: 100, 50, 25, 12, 6, ... (fb2_route/p1model.py TH1)
const FB14_PBTH1 = (() => { const t = []; let c = 200; for (let i = 0; i < 30; i++) { c = Math.floor(c * 50 / 100); t.push(c); } return t; })();
const FB14_WAVE_POST = (() => { const o = { 66: 1, 68: 2, 70: 3, 72: 4, 74: 5, 76: 6, 78: 7, 80: 8, 126: 8, 128: 7, 130: 6, 132: 5, 134: 4, 136: 3, 138: 2, 140: 1 }; for (let d = 82; d <= 124; d += 2) o[d] = 9; return o; })();
// blind chances per lever frame (fb2_route/README.md section 3: route_build miss strings and the 20000-window study)
/* v87 (debug-core chain log of e2e 13579bdf, T4 popup left alone): 1 of 13 T4 waves split its e00742fc particles over odd
 * and even frames, which changes T4's test. Carried as a second hypothesis (FB14_WAVEB_P of the weight) from T4's Charge on. */
const FB14_WAVE_POST_B = { 67: 1, 68: 1, 69: 1, 70: 2, 71: 1, 72: 2, 73: 2, 74: 3, 75: 2, 76: 4, 77: 2, 78: 5, 79: 2, 80: 6, 81: 2, 82: 7, 83: 2, 84: 8, 85: 1, 86: 8, 87: 1, 88: 7, 89: 2, 90: 8, 91: 1, 92: 8, 93: 1, 94: 7, 95: 2, 96: 7, 97: 2, 98: 7, 99: 2, 100: 7, 101: 2, 102: 7, 103: 2, 104: 7, 105: 2, 106: 8, 107: 1, 108: 8, 109: 1, 110: 7, 111: 2, 112: 8, 113: 1, 114: 8, 115: 1, 116: 7, 117: 2, 118: 7, 119: 2, 120: 7, 121: 2, 122: 7, 123: 2, 124: 7, 125: 2, 126: 6, 127: 2, 128: 6, 129: 1, 130: 5, 131: 1, 132: 4, 133: 1, 134: 4, 136: 3, 138: 2, 140: 1 };
const FB14_WAVEB_P = 0.08;
/* v87: a T2 / T4 Charge's frame on the clock, read off its burst: -2 .. +2 (the e2e T2 Charge read 2 frames off), and the
 * narrowed search's fit tolerance on the carried stream (fb1Stage2) */
// v178 (e2e a7000001 live: T2's Charge read at 754, the true frame 757 outside +-2; the carried lock held no true state and beeped 94%): +-3
// v179 (d7000004 T2: the Charge read on 826, the true frame 830; v178's a7000001 T2 757 for 754: both late of the read): -4 .. +5
const fb14RefineW = () => Math.max(1, Math.min(3, typeof chgWorkerCount === 'function' ? chgWorkerCount() : 3));     // v265: fb14Refine1's fit split
const FB14_CHGD = [[-4, 0.015], [-3, 0.035], [-2, 0.075], [-1, 0.19], [0, 0.34], [1, 0.19], [2, 0.08], [3, 0.045], [4, 0.02], [5, 0.01]], FB14_NTOL = 0.03;
const FB14_BLIND = { 1: 0.495, 2: 0.495, 3: 0.495, 4: 0.39 };
// the Peach Beam confirm -> the T6 Charge's rays frame 0: random numbers drawn = frames + this (t5_steps.py: Close Call
// 8654-8764, Bowser's hit 9116-9351; with margin for lag frames)
const FB14_T5 = [8540, 9420];
// the bar hiding after a confirm: the first picture without it shows confirm + 2 (Glide64 renders of the Charge and the
// Jelly, fb2_route/t14_log.py with SHOTS; the Peach Beam assumed the same); read to +-1 frame (FB14_JSHIFTS)
// the lever's screen: the first picture without its box shows the confirm + 1 (Cloud Nine's target, the マリオ name box) /
// + 2 (Lakilester's Strategies panel) in the same renders (the page's VAN, from console clips of other fights, says 2 / 3)
const FB14_VAN = { M: 1, S: 2, K: 3, Kon: 0 };     // v101: K the skip (Cloud Nine's message gone: the A + 3), Kon the message's first picture (P + 255 + Kon)
// a Charge burst this long after the last one, on that turn's lever step, is the next turn's Charge (Bowser's turn alone
// takes 15 s+ on console: T1 Cloud Nine -> T2 menu 18 s in the 2026-11-07 clip)
const FB14_NEXTCHG = 8000, FB14_NEWATTEMPT = 120000, FB14_HIT_N = 10, FB14_REVIVE_F = 450, FB14_FEWMIN = 200;
const FB14_MISSW = 0.01;     // v86: a state whose Bowser hit Mario on a turn the bar showed a miss (the HP read can be wrong: not 0)
const FB14_HIDE = { jelly: 2, peach: 2 }, FB14_JSHIFTS = [[-1, 0.25], [0, 0.5], [1, 0.25]];
var FB14 = { on: false };
function fb14Reset(why) { if (typeof FB14 !== 'undefined' && FB14.lockTail) fb14Sync(); Object.assign(FB14, { lockTail: null, lockPrep: null, prepBusy: null, fireIv: [], earlyT2: null, on: false, why: why || null, states: [], t0: null, rate: null, taps: [], vis: [], visFrom: null, turn: 0, M: {}, P: {}, plan: null, lockN: 0, log: [], pb: null, t6: null, hideWatch: null, doubt: 0, bg: 0, p4t: null, pend: [], pT: {}, charges: [], inputs: [], lastBurst: null, gone: false, allOutLogged: false, prevPlan: null, hit: null, hitT: null, hitTs: null, rescue: null, hp: null, hpw: null, missed: null, hits: null, prior: null, earlyMsg: null, stream: why === 'boots' ? null : FB14.stream || null, trigStep: null, noEdge: {}, anchor: {}, hitLogged: null, routeOff: null, plans: [], decide: null, afterConf: null, pre: null, snap2: null, relock: null, relockTried: false, wide: false, atk: {}, atkW: {}, bolts: [], boltW: null, evLog: {}, sk: null, box: null, boxW: null, skTry: null, fresh: null, weak: null, cu: null, cuPlan: false }); }
fb14Reset();
/* ---- the random numbers (fast, no arrays) ---- */
let FBV = 0;
const fbAdv = s => (Math.imul(s, 0x5D588B65) + 1) >>> 0;
const FB_RID = new Float64Array(1011);     // v110: the divisor per range, computed once (fbRi is the model's innermost call)
function fbRi(s, mx) {
  const m = mx === 1 ? 1000 : mx === 100 ? 1009 : mx; let d = m <= 1010 ? FB_RID[m] : 0; if (!d) { d = Math.floor(0xFFFFFFFF / (m + 1)) || 1; if (m <= 1010) FB_RID[m] = d; } let v;
  do { s = fbAdv(s); v = Math.floor(s / d); } while (v > m);
  FBV = mx === 1 ? (v >= 501 ? 1 : 0) : mx === 100 ? Math.floor(v / 10) : v; return s;
}
// v142 (e2e f6000002 T2: the T1 menu's frames before the Charge are negative; JS % kept them negative, so no bolt there, a draw short
// at the bolt on -56: the true coin history read as inconsistent, x 1e-3, a look-alike aura 290x ahead planned T2 into a hit)
const fbBolts = (f, ph) => { let m1 = (f + ph[0]) % 130, m2 = (f + ph[1]) % 220; if (m1 < 0) m1 += 130; if (m2 < 0) m2 += 220; return (m1 === 78 || m1 === 83 || m1 === 113 || m1 === 118 ? 1 : 0) + (m2 === 18 || m2 === 78 || m2 === 88 || m2 === 178 ? 1 : 0); };
/* v144: Phase 2's fade-in from black fixes the stage lightning's phases. Both loops start with the battle: in the emulator the
 * bolts fall on battle frames 7, 12, 42, 47, 67, 77, 137, ... counted from the battle's load whatever the cutscene's timing (three
 * runs of the Star Spirits cutscene with different text presses), and six battle states (Phase 1 and 2, three ways in) all sit on
 * phases (71 + D, 11 + D) for one battle start D (so p130 = p220 mod 10, v143). The battle's first picture is battle frame 13
 * (emulator); on console the 11-17 16:06 clip's fade-in edge put its 23 Phase 2 sky bolts on the best of all 2860 phase pairs
 * within one frame. So the T1 lock weighs each fit's phases by how far their battle start lies from the fade's (FB14_FADE_TOL
 * frames; outside it FB14_FADE_OUT, not 0: a fade misread must not empty the lock). */
const FB14_STREAM_PATS = 6, FB14_STREAM_FOREIGN = 0.25;     // v247: buildStream's carried aura patterns x lightning phases; the rays' fits on other patterns
const FB14_HOLD_MS = 20000, FB14_HIT_FRESH = 0.5, FB14_FADE_E = 13.5, FB14_FADE_TOL = 2.5, FB14_FADE_OUT = 0.03, FB14_FADE_DARK = 2.5, FB14_FADE_UP = 3.2, FB14_FADE_MIN = 20, FB14_FADE_AGE = 30000;
var FBFADE = { t: null, n: 0 }; const FB14_FADE_P1MS = 15000, FB14_FADE_P1MAX = 150000;
function fb14FadeWatch(t) {
  // watched from the Hallway (the route moves to Phase 1 only at its Charge, after the battle's fade-in) to Phase 2's T1 Charge
  if (!(typeof isRoute === 'function' && isRoute())) { FBFADE.n = 0; return; }
  if (FBFADE.rt !== RT()) { const R = RT(); FBFADE.rt = R; FBFADE.lo = R.findIndex(x => x.turn === 'hw_spiny'); FBFADE.hi = R.findIndex(x => x.fb14 === 1 && x.fb14role === 'charge'); if (FBFADE.lo < 0) FBFADE.lo = R.findIndex(x => x.fbp1); }
  if (FBFADE.hi < 0 || FBFADE.lo < 0 || routeStep < FBFADE.lo || routeStep > FBFADE.hi) { FBFADE.n = 0; return; }
  const g = sample(chgGame(), 32, 24); let m = 0; for (let i = 0; i < g.length; i += 4) m += 0.299 * g[i] + 0.587 * g[i + 1] + 0.114 * g[i + 2]; m /= 768;
  if (m < FB14_FADE_DARK) { FBFADE.n++; return; }
  if (m > FB14_FADE_UP && FBFADE.n >= FB14_FADE_MIN) { FBFADE.t = t; slog('fb14Fade', { at: Math.round(t), dark: FBFADE.n, m: +m.toFixed(1) });
    // v170 (console 11-26 12:59: the route stayed on Phase 1's T2 Power Bounce step - its screen close not read - through T3's Star Beam; Phase 2's
    // T1 Charge is read only on its own step): the fade into Phase 2 (well after Phase 1's Charge) moves a Phase 1 step on to Phase 2's T1 Charge
    const z = RT()[routeStep], j = typeof fbp1T1I === 'function' ? fbp1T1I() : -1;
    if (z && (z.fbp1dn || z.fbp1pb) && j > routeStep && typeof FBP1 !== 'undefined' && (FBP1.burstT || FBP1.t) != null && t - (FBP1.burstT || FBP1.t) > FB14_FADE_P1MS && t - (FBP1.burstT || FBP1.t) < FB14_FADE_P1MAX)     /* v173: from this attempt's Charge burst */     /* (past Phase 1's Charge step, within this attempt: a retry's fight-start fade is not Phase 2's) */ { slog('fbP1ToPhase2', { from: routeStep, to: j, sinceP1Ms: Math.round(t - FBP1.t) }); setStep(j); } }
  FBFADE.n = 0;
}
// the battle start the fade gives (battle frame = logic frame + D), for a state of lag l; null when no fade fits this T1
// (Phase 1 too: its battle's first picture is battle frame 15 and its bolts come 2 frames later, so from the fade-in they match)
function fb14FadeD(l, p1, t0x) {     // t0x (v327): phase 2's clock as it will be (fb14LockPrep: before the lock sets it)
  const F = p1 ? window.__fbp1fadeF : window.__fb14fadeF; if (F != null) return FB14_FADE_E - F + l;      // (tests: the e2e's true fade, as a clock frame)
  const T = FBFADE.t, t0 = p1 ? FBP1.t0 : t0x != null ? t0x : FB14.t0; if (T == null || t0 == null || !(t0 - T > 0 && t0 - T < FB14_FADE_AGE)) return null;
  return FB14_FADE_E - (p1 ? fbp1Pic(T) : t0x != null ? (T - t0x) / fbRate() : fbPic(T)) + l;
}
function fb14FadeW(pa, l, p1, t0x) {
  const D0 = fb14FadeD(l, p1, t0x); if (D0 == null) return 1;
  const a = ((pa[0] - 71) % 130 + 130) % 130, b = ((pa[1] - 11) % 220 + 220) % 220;
  for (let k = 0; k < 22; k++) { const D = a + 130 * k; if (D % 220 === b) { let d = ((D - D0) % 2860 + 2860) % 2860; if (d > 1430) d -= 2860; return Math.abs(d) <= FB14_FADE_TOL ? 1 : FB14_FADE_OUT; } }
  return FB14_FADE_OUT;
}
/* ---- one state: { s, nc, f (the next logic frame to run), c (aura counts by f mod 20), ph (lightning phases, absolute,
 * 0 <= ph), l (console lag: logic frame = clock frame - l), w, resp (ray respawns, a 64-frame ring), ev (script events,
 * sorted by frame), wv (the frame of Bowser's AI when it chose the wave), prev (Bowser's last attack), out (per turn:
 * attack, test value, miss, ok), sh (logic frames of the predicted shines), from (the state's first frame) } ---- */
// v149 (console 11-24 20:56: Life Shrooms revived Mario on T1, T2 and T6; 21:00 on T2 and T3): the route carries FB14_SHROOMS Life
// Shrooms. v129-v148 modelled one: a second hit on T1-T3 was read as Mario down for good (no plans until a fresh lock; T4's wave hit
// went unread) and the states drew no revive for it. S.shroom: the Life Shrooms left (null: all FB14_SHROOMS)
const FB14_SHROOMS = 3;
const fbShroomLeft = S => S.shroom == null || S.shroom > 0;
const fbShroomUse = S => { S.shroom = (S.shroom == null ? FB14_SHROOMS : S.shroom) - 1; };
function fbClone(S) { return { rv: S.rv, shroom: S.shroom, b0: S.b0 || 0, b1: S.b1 || 0, b2: S.b2 || 0, b3: S.b3 || 0, mk: S.mk, s: S.s, nc: S.nc, f: S.f, c: S.c, ph: S.ph, l: S.l, w: S.w, resp: S.resp.slice(), ev: S.ev.slice(), wv: S.wv, prev: S.prev, lv: S.lv, rg: S.rg, out: Object.assign({}, S.out), sh: S.sh.slice(), from: S.from, key: S.key, lw: S.lw, err: S.err, tag: S.tag, ca: S.ca && Object.assign({}, S.ca), id: S.id, wb: S.wb, p1: S.p1, p1m: S.p1m, gd: S.gd, pbn: S.pbn, dm0: S.dm0, pbgo: S.pbgo, pbk: S.pbk, aiF: S.aiF, gd2: S.gd2 }; }
function fbNew(o) { return Object.assign({ resp: new Uint8Array(64), ev: [], wv: -1e9, lv: -1e9, rg: 0, prev: null, out: {}, sh: [], lw: 1, err: 0, b0: 0, b1: 0, b2: 0, b3: 0 }, o); }
function fbEv(S, e) { let i = S.ev.length; while (i > 0 && S.ev[i - 1].f > e.f) i--; S.ev.splice(i, 0, e); }
const mod20 = f => ((f % 20) + 20) % 20;
const FB14_P1X = { claw_g: { 64: new Array(10).fill(359) }, slam_g: { 69: new Array(10).fill(359) },     // v133: Phase 1's draws after the AI (p1hit)
  claw_u: { 64: [100].concat(new Array(10).fill(359)), 223: new Array(6).fill(359) }, slam_u: { 69: new Array(10).fill(359), 74: [2, 2], 127: new Array(6).fill(359), 133: new Array(6).fill(359), 139: new Array(6).fill(359) } };
/* v86: Bowser's actor vars before his turn `turn` (TurnCount after the increment), from the attacks the state already
 * has on turns 1 .. turn - 1 (the phase-2 start: TurnCount 0, TurnsSinceShockwave / StarBeam / Recover 0, ClawSwipe /
 * BodySlam 3, RecoversLeft 3; final_bowser_2.c EVS_Init). The Star Rod aura is up from the start to the Peach Beam
 * (T5), and Mario has a jump charge from T1's Super Charge on (the wave would drain it: off the route then). */
function fbVars(S, turn) {
  const last = k => { let u = 0; for (let i = 1; i < turn; i++) if (S.out[i] && S.out[i].atk === k) u = i; return u; };
  const since = (k, base) => { const u = last(k); return u ? turn - u : base + turn; };
  let rec = 0; for (let i = 1; i < turn; i++) if (S.out[i] && S.out[i].atk === 'recover') rec++;
  return { turn, sinceShock: since('wave', 0), sinceStar: since('starrod', 0), sinceClaw: since('claw', 3), sinceSlam: since('slam', 3), sinceRecover: since('recover', 0), recovers: 3 - rec, enchanted: true, charged: true };
}
/* v86: the Recover check (Settings: Bowser's HP entering phase 2; Mario at 10 HP on T1-T4): 'hi' = never, 'lo' = always,
 * 'any' = both, half each (the coin and the turns' outcomes tell them apart) */
function fb14RgList() { const v = typeof $ === 'function' && $('s-fbhp') ? $('s-fbhp').value : 'hi'; return v === 'lo' ? [[1, 1]] : v === 'any' ? [[0, 0.5], [1, 0.5]] : [[0, 1]]; }
/* run frame S.f */
function fbStep(S) {
  const f = S.f; let s = S.s;
  // v87: the seed and coin on the frame after this Charge's rays (its M + 61), kept for a lock that lands after the state
  // has run past them (a late T2 lock: v86 skipped every carried state then, "matched 0 of 8000")
  if (S.ca && S.ca.s61 == null && f === S.ca.f61) { S.ca.s61 = s >>> 0; S.ca.nc61 = S.nc; }
  let m1 = (f + S.ph[0]) % 130, m2 = (f + S.ph[1]) % 220; if (m1 < 0) m1 += 130; if (m2 < 0) m2 += 220;     // (v142: negative frames)
  if (m1 === 78 || m1 === 83 || m1 === 113 || m1 === 118) { s = fbRi(s, 359); if (m1 === 113) { S.b3 = S.b2; S.b2 = S.b1; S.b1 = S.b0; S.b0 = f * 4096 + 5 * 512 + FBV; } }     // v128: the front-right bolt's value too (fbbolt_live.js)
  if (m2 === 18 || m2 === 78 || m2 === 88 || m2 === 178) { s = fbRi(s, 359); { const e = f * 4096 + (m2 === 18 ? 1 : m2 === 78 ? 2 : m2 === 88 ? 3 : 4) * 512 + FBV; S.b3 = S.b2; S.b2 = S.b1; S.b1 = S.b0; S.b0 = e; } }     // v127: the last 4 sky bolts' values (fbbolt_live.js; plain fields: a typed array per state slowed the Charge reads' state builds)
  while (S.ev.length && S.ev[0].f <= f) {
    const e = S.ev.shift(); if (e.f !== f) continue;
    if (e.k === 'chg') { if (!S.ca || S.ca.mk !== S.mk) S.ca = { mk: S.mk, a: fbAdv(s) >>> 0, f61: f + 48, s61: null, nc61: null };
      s = fbRi(s, 360); for (let i = 0; i < 10; i++) { s = fbRi(s, 10); s = fbRi(s, 10); for (let n = f + 9 + FBV; n < f + 45; n += 10) S.resp[n & 63]++; } }
    else if (e.k === 'jelly') { for (let i = 0; i < 10; i++) { s = fbRi(s, 359); s = fbRi(s, 10); s = fbRi(s, 10); } }
    else if (e.k === 'puff') { s = fbRi(s, 40); s = fbRi(s, 30); }
    // v133: Final Bowser Phase 1 is battle 2303 (fb2_route/p1model.py, p1g_log.py on states/boss_2303_p1r_menu.st; v132 modelled
    // phase 2's battle by mistake): Bowser is not enchanted, Mario (10 HP) survives every T1 attack but an unguarded Fire Breath (10:
    // the Life Shroom, phase 2's revive draws). Per attack and guard (S.gd) the draws after the AI are fixed (offsets from the AI):
    // fire guarded none; claw guarded / slam guarded 10 sparks on the hit (AI + 64 / 69); claw unguarded rand_int(100) + 10 sparks on
    // AI + 64, 6 on + 223 (his second swipe); slam unguarded 10 on + 69, rand_int(2) x 2 on + 74, 6 on + 127 / 133 / 139 (as the
    // backup T7's FB2B_HIT). No dodge test draw (no Cloud Nine). The Power Bounce's first hit: 6 with T1's Charge, 4 after a KO.
    else if (e.k === 'p1hit') { const o = S.out[e.turn]; o.v = null; o.miss = false; o.ok = false; const ai = o.ai, X = FB14_P1X[o.atk + (S.gd ? '_g' : '_u')] || {};
      S.dm0 = o.atk === 'fire' && !S.gd ? 4 : 6;
      for (const k in X) fbEv(S, { k: 'p1d', f: ai + +k, m: X[k] });
      if (o.atk === 'fire' && !S.gd && fbShroomLeft(S)) { const r0 = f; S.rv = r0; fbShroomUse(S); fbEv(S, { k: 'rv205', f: r0 + 205 }); fbEv(S, { k: 'rvburst', f: r0 + 265 }); fbEv(S, { k: 'rvburst', f: r0 + 305 }); } }
    else if (e.k === 'p1d') { for (const m of e.m) s = fbRi(s, m); }
    // v175: Lakilester's Spiny Flip (Phase 1 T1; fb2_route/p1spiny_log.py, 13 emulator runs; as Hallway's pmrng_core.js hw_spiny): its energy
    // effect on the confirm + 39 (1 x 360, 10 x (10, 20)), each part respawning on + 19 + p and every 20 frames while under the confirm + 119
    // (e.end); the respawns past + 60 are booked on + 60 (the 64-frame ring); the impact's 6 x rand(359) and Bowser's AI 43 frames on are
    // separate events (fbp1SpinyInput)
    else if (e.k === 'spin') { s = fbRi(s, 360); const qs = []; for (let i = 0; i < 10; i++) { s = fbRi(s, 10); s = fbRi(s, 20); qs.push(FBV); for (let n = f + 19 + FBV; n < e.end && n < f + 60; n += 20) S.resp[n & 63]++; } fbEv(S, { k: 'spinb', f: f + 60, qs, f0: f, end: e.end }); }
    else if (e.k === 'spinb') { for (const q of e.qs) for (let n = e.f0 + 19 + q; n < e.end; n += 20) if (n >= e.f0 + 60) S.resp[n & 63]++; }
    // v133: the Phase 1 T2 Power Bounce (D = the target-screen A): hit n lands on D + 45 + 27n and draws its damage stars (as phase 2's
    // fb2PB); roll n on D + 71 + 27n (only while every roll so far passed); a failed roll still lets the bounce in the air land
    else if (e.k === 'pbh') { const dm = Math.max(1, (S.dm0 || 6) - e.n); for (let i = dm >= 9 ? 11 : dm >= 5 ? 10 : dm >= 3 ? 8 : 6; i; i--) s = fbRi(s, 359);
      S.pbn = e.n + 1; if (S.pbgo !== false && e.n < 29) fbEv(S, { k: 'pbr', f: f + 26, n: e.n }); }
    else if (e.k === 'pbr') { s = fbRi(s, 100); S.pbgo = FBV <= FB14_PBTH1[e.n]; S.pbk = e.n; fbEv(S, { k: 'pbh', f: f + 1, n: e.n + 1 }); }
    else if (e.k === 'ai') {
      // v86: Bowser's whole EVS_TakeTurn_Inner (final_bowser_2.c; as pmrng_core.js fbnbAi, emulator-checked), from the
      // state's own history: the Recover check (S.rg: Mario's HP % more than 25 over Bowser's), the Star Rod (not while
      // the aura is up: T1-T4), the wave / Lightning Blast branches, the normal attacks
      const V = fbVars(S, e.turn); let atk = null;
      if (S.rg && V.recovers) { s = fbRi(s, 100); if (FBV < 75) { if (V.sinceRecover > 1) atk = 'recover'; else s = fbRi(s, 100); } }
      if (!atk && V.turn > 1 && !V.enchanted) { s = fbRi(s, 100); if (FBV < (V.sinceStar === 1 || V.sinceStar === 2 ? 0 : V.sinceStar === 3 ? 15 : 75)) atk = 'starrod'; }
      if (!atk && !(V.sinceShock < 3 || V.turn <= 3)) {
        if (V.sinceShock >= 6) { s = fbRi(s, 30); atk = FBV < 20 ? 'wave' : 'lightning'; }
        else { s = fbRi(s, 100); if (FBV < 75 && V.charged) atk = 'wave'; else { s = fbRi(s, 110); if (FBV < 30) atk = FBV < 20 ? 'wave' : 'lightning'; } }
      }
      if (!atk) { s = fbRi(s, 80); if (FBV < 20 && V.sinceSlam >= 2) atk = 'slam'; else { s = fbRi(s, 60); atk = FBV < 20 && V.sinceClaw >= 2 ? 'claw' : 'fire'; } }
      S.out[e.turn] = { atk, ai: f }; S.prev = atk;
      if (FB14_DELTA[atk] != null) fbEv(S, { k: S.p1m ? 'p1hit' : 'test', f: f + FB14_DELTA[atk], turn: e.turn });     // v132: Phase 1 (no dodge test)
      else Object.assign(S.out[e.turn], { v: null, miss: false, ok: false, off: true });     // Recover / Star Rod: off the route (not modelled further)
      if (atk === 'wave') S.wv = f; else if (atk === 'lightning') S.lv = f;
    }
    else if (e.k === 'rvclaw') { for (let i = 0; i < 11; i++) s = fbRi(s, 359); }     // v129: the claw hit's sparks (2 frames after the test)
    else if (e.k === 'rvslam2') { s = fbRi(s, 2); s = fbRi(s, 2); }     // v129: the slam hit (17 frames on, the same 11 sparks; then these)
    else if (e.k === 'rvslam6') { for (let i = 0; i < 6; i++) s = fbRi(s, 359); }
    else if (e.k === 'rv205') { s = fbRi(s, 360); for (let i = 0; i < 10; i++) { s = fbRi(s, 10); s = fbRi(s, 20); for (let n = f + 19 + FBV; n < f + 40; n += 20) S.resp[n & 63]++; } }   // v129: the revive's energy effect (as the Lightning Blast's, 40 frames long: each part respawns on + 19 + p, again 20 on while under + 40)
    else if (e.k === 'rvburst') { for (let i = 0; i < 32; i++) { s = fbRi(s, 359); s = fbRi(s, 10); s = fbRi(s, 10); } }
    else if (e.k === 'test') { s = fbRi(s, 100); const o = S.out[e.turn]; o.v = FBV; o.miss = FBV < 50; o.ok = o.miss && (e.turn !== 4 || o.atk === 'wave');
      // v129: on T1-T4 a hit kills Mario (10 HP) and the Life Shroom revives him (fb2_route/revive_log.py: the draws at fixed
      // offsets from the test whatever A cadence advances the text; 3 seeds replayed exactly through fbStep, test_v129)
      if (!o.miss && o.atk !== 'lightning' && FB14_DELTA[o.atk] != null) { if (o.atk === 'claw') fbEv(S, { k: 'rvclaw', f: f + 2 }); else if (o.atk === 'slam') { fbEv(S, { k: 'rvclaw', f: f + 17 }); if (S.gd2 !== 1) { fbEv(S, { k: 'rvslam2', f: f + 22 }); for (const d of [75, 81, 87]) fbEv(S, { k: 'rvslam6', f: f + d }); if (S.gd2 == null && e.turn <= 3) S.spawnG = true; } }
        if (fbShroomLeft(S)) { const r0 = f + (o.atk === 'slam' ? 15 : 0); S.rv = r0; fbShroomUse(S); fbEv(S, { k: 'rv205', f: r0 + 205 }); fbEv(S, { k: 'rvburst', f: r0 + 265 }); fbEv(S, { k: 'rvburst', f: r0 + 305 }); } }     // (the slam's death plays 15 frames later)
      if (o.atk === 'lightning') for (let i = 0; i < 3; i++) s = fbRi(s, 359); }   // v86: the blast's bolt, 3 x rand_int(359) right after the test
  }
  // v86: the Lightning Blast (fb2_route/lb_log.py, lb_model.py: 12 + 20 emulator runs exact): its energy effect on AI + 19
  // (1 x 360, 10 x (10, 20); each part respawns on + 19 + p, then every 20 frames while under + 50), rand_int(7) on AI + 69
  const dl = f - S.lv;
  if (dl === 19) { s = fbRi(s, 360); for (let i = 0; i < 10; i++) { s = fbRi(s, 10); s = fbRi(s, 20); for (let n = f + 19 + FBV; n < f + 50; n += 20) S.resp[n & 63]++; } }
  else if (dl === 69) s = fbRi(s, 7);
  const dw = f - S.wv;
  if (dw === 29) s = fbRi(s, 7); else if (dw === 76) for (let i = 0; i < 8; i++) s = fbRi(s, 359);
  if (f === S.nc) { s = fbRi(s, 100); if (FBV >= 70) S.sh.push(f); S.nc = f + (FBV >= 70 ? 48 : 24); }
  for (let i = S.c[mod20(f)]; i; i--) s = fbRi(s, 359);
  if (S.rv != null) { const n = FB14_REVIVE_SP[f - S.rv]; if (n) for (let i = 0; i < n; i++) { s = fbRi(s, 20); s = fbRi(s, 20); s = fbRi(s, 20); s = fbRi(s, 20); s = fbRi(s, 15); s = fbRi(s, 15); } }     // v129: the revive's sparkles (after the aura)
  const r = S.resp[f & 63]; if (r) { for (let i = r; i; i--) s = fbRi(s, 359); S.resp[f & 63] = 0; }
  if (dw > 0 && dw <= 160) { const k = (S.wb ? FB14_WAVE_POST_B : FB14_WAVE_POST)[dw] || 0; for (let i = 0; i < k; i++) { s = fbRi(s, 359); s = fbRi(s, 359); s = fbRi(s, 10); s = fbRi(s, 15); s = fbRi(s, 15); } }
  S.s = fbRi(s, 1); S.f = f + 1;
  if (S.spawnG) { S.spawnG = false; const G = fbClone(S); G.ev = G.ev.filter(x => x.k !== 'rvslam2' && x.k !== 'rvslam6'); G.gd2 = 1; G.w = S.w * FB14_SLAMGUARD; G.key = (S.key || '') + ':g'; S.w *= 1 - FB14_SLAMGUARD; S.gd2 = 0; (S.kids || (S.kids = [])).push(G); }     // v134: the guarded slam
}
function fbRun(S, to) { while (S.f < to) fbStep(S); return S; }
/* v105: a Charge's window M + 13 .. M + 60 run on the model from x0 (gRandSeed before frame M + 13's bolts) with aura split c,
 * lightning phases pa (any pair of the fit's pattern: the window's bolts are the pattern's) and the first coin on M + 13 + q:
 * the seed on M + 61, the next coin frame, the window's shines and whether the coin on q shone */
function fbEnd48(x0, M, q, c, pa) { const S = fbNew({ s: x0 >>> 0, nc: M + 13 + q, f: M + 13, c, ph: pa, l: 0, w: 1 }); fbEv(S, { k: 'chg', f: M + 13 }); fbEv(S, { k: 'chg', f: M + 16 }); S.mk = M; fbRun(S, M + 61);
  return { s: S.s >>> 0, nc: S.nc, sh: S.sh.slice(), shq: S.sh.includes(M + 13 + q) }; }
/* ---- the clock: logic frame 0 = T1's Mario confirm; FB14.t0 = the time the picture of frame 0 would show ---- */
const fbRate = () => FB14.rate || (typeof chgRate === 'function' ? chgRate() : FRAME);
const fbPic = t => (t - FB14.t0) / fbRate();
// the press for clock frame F: as Time Out's and the FB2 popup's (1.7 frames before that frame's picture, the runner's
// beep offset, the capture delay)
/* v86: the lever presses on console came 2.2 and 2.5 frames before the beeped frame (logs 1794169517521 / 1794170840652, T2's
 * Do Nothing, both read from the Strategies panel vanishing; the input display in the clips confirms the panel read: the
 * panel goes 11 video frames after the A shows there, as the Charge bar does 13 and the Cloud Nine list 10, i.e. the read
 * matches the emulator's P + 2). The runner's other presses (Jr. Troopa, Hallway) are near 0 on the same offset setting,
 * so this one is the Final Bowser lever's own: the beeps come later by minus the mean of the last 8 lever presses (these two
 * to start with; clamped to 3 frames). Kept in this browser (tot-fb14press). */
/* v87: one of the per-lever corrections (page_template.html leverBias: Final Bowser, Duplighosts); each press is kept as the
 * runner's own error against the beep (the measured error minus the correction the beeps had), so the correction does not
 * decay to 0 as the presses come in on time (v86 kept the error against the target) */
function fb14PressList() { return typeof leverList === 'function' ? leverList('fb14') : []; }
// v101: T1's skip A has its own store (page_template.html LEVER_STORE.fb14sk); the beeps of a skip plan use its correction
function fb14Bias(id) { return typeof leverBias === 'function' ? leverBias(id || fb14CurLever()) : 0; }
function fb14PressAdd(err, id) { return typeof leverAdd === 'function' ? leverAdd(id || 'fb14', err) : []; }
const fbPressT = (F, id) => FB14.t0 + (F - 1.7 + num('off') + fb14Bias(id)) * fbRate() - num('vlag');
/* v133 (console 20:29 T2: the plan and its beeps were made before T2's lock; the lock's clock fix 0.56 s before the press moved
 * FB14.t0 by 2 frames, the beeps (in flight) stayed, and the press read +3.03 against the old frame number, fed into the press
 * bias): the frame a plan's beeps marked, on the clock as it is now (its target while the clock has not moved) */
const fb14BeepF = (P, id) => fbPic(P.tPress + num('vlag')) + 1.7 - num('off') - (P.bias != null ? P.bias : fb14Bias(id));
function fb14AimF(P, id, turn) {
  if (!P || P.tPress == null || FB14.t0 == null) return P ? P.target : null;
  const b = fb14BeepF(P, id); if (Math.abs(b - P.target) < 0.5) return P.target;
  slog('fb14ClockMoved', { turn, target: P.target, beepF: +b.toFixed(2) }); return b;
}
/* v101: Settings "Final Bowser T1: Confirm Cloud Nine on the beep" (s-fbc9): 'bar' keeps the v100 lever (the Cloud Nine press,
 * read from the bar, its message plays out); the default 'skip' makes the A that skips the message T1's lever. The skip phase:
 * Cloud Nine is in the states (its confirm read), the skip not read yet, the message window not over, T2's Charge not seen. */
const fb14SkipMode = () => !(typeof $ === 'function' && $('s-fbc9') && $('s-fbc9').value === 'bar');
function fb14SkipPhase() {
  if (!fb14SkipMode() || !FB14.on || !FB14.pT || FB14.pT[1] == null || !FB14.P || FB14.P[1] == null || FB14.sk != null || (FB14.M && FB14.M[2] != null) || FB14.hit) return false;
  return FB14.skTestNow != null || FB14.t0 == null || fbPic(performance.now()) < fb14SkipBase() + FB14_SKIP.hi + 40;
}
const fb14SkipBase = () => (FB14.box && FB14.box.P != null ? FB14.box.P : FB14.P[1]);
/* the frames a skip plan may target: FB14_SKIP_M in from each end of the message; before the box is seen its P is Cloud Nine's
 * reading, which comes late when the T1 search loads the page (the runner now confirms Cloud Nine during it: e2e 9e3779b9
 * read +6, 1234abcd +3; the box onset read -1.5 .. -2 raw on both): the top end FB14_SKIP_LATE more in until the box shows */
const FB14_SKIP_LATE = 6, FB14_DNMIN = 176;
function fb14SkipWin() { const b = FB14.box && FB14.box.P != null, B0 = fb14SkipBase(); return [B0 + FB14_SKIP.lo + FB14_SKIP_M, B0 + FB14_SKIP.hi - FB14_SKIP_M - (b ? FB14.box.gap || 0 : FB14_SKIP_LATE)]; }
const fb14CurLever = () => (fb14SkipPhase() ? 'fb14sk' : 'fb14');
/* ---- the route: the Final Bowser steps (page_template.html ENDGAME) ---- */
const fb14Step = () => { const s = isRoute() && RT()[routeStep]; return s && s.fb14 ? s : null; };
/* ---- the lock (a Charge read with the aura profile): hypotheses -> states ---- */
/* v82: the doubt a lock starts with. A read that only just clears the lock (ratio under 3.5: the Final Bowser locks of these
 * logs read 2.3-2.6, the Jr. Troopa / Hallway ones 3-5), whose placement one frame off scores almost as well (within 10%),
 * or that contradicts the carried states (none of them drew its rays: one of the two reads is wrong, or the turn went off
 * the model) starts doubtful; the coin then confirms it (or not) as for any lock. 50%+ = no beeps until it has. */
function fb14Prior(res, contra) {
  const top = res && res.top, a = top && top[0], b = top && top[1], ratio = a && b && b.sc > 0 ? a.sc / b.sc : (CHG.info && CHG.info.best ? CHG.info.best.ratio : 9);
  const ps = res && res.placeScores, sc = ps ? [ps[0], ps[-1], ps[1]].filter(x => x != null).sort((x, y) => y - x) : null, close = sc && sc.length > 1 && sc[1] / sc[0] > 0.9;
  // v89: a lock on the RNG stream after this attempt's last lock (searched there, or found by the full search and on it)
  const sst = res && res.stream ? res.stream.steps : res && a && FB14.stream ? fbStreamSteps(a.seed) : -1;
  if (sst >= FBS_LO - 48) return { d: ZW_BG0, ratio: +(+ratio).toFixed(2), stream: sst, contra: !!contra };
  let d = ZW_BG0; if (ratio < 3.5) d = Math.max(d, Math.min(0.42, 0.05 + (3.5 - ratio) * 0.3)); if (close) d = Math.min(0.49, d + 0.1); if (contra) d = Math.max(d, 0.5);
  return { d: +d.toFixed(3), ratio: +(+ratio).toFixed(2), close: !!close, contra: !!contra };
}
/* v327: the lock's tail in a task of its own (fb14Lock); fb14Sync finishes it now, fb14AfterTail runs a callback once it is done */
function fb14TailDefer(tail) { const J = FB14.lockTail = { tail, busy: false, cbs: [], t: performance.now() }; chgYield(() => fb14TailRun(J)); }
function fb14TailRun(J) {
  if (FB14.lockTail !== J || J.busy) return; J.busy = true; let ok = false;
  try { J.tail(); ok = true; } catch (e) { slog('chargeError', { msg: 'lock tail: ' + String(e && e.message || e).slice(0, 160) }); } finally { if (FB14.lockTail === J) FB14.lockTail = null; }
  if (ok) for (const cb of J.cbs) cb();
}
function fb14Sync() { const J = FB14.lockTail; if (J && !J.busy) fb14TailRun(J); }
function fb14AfterTail(cb) { const J = FB14.lockTail; if (J && !J.busy) J.cbs.push(cb); else cb(); }
/* v327: the carried states a narrowed T2 / T4 read holds for its Charge (fb14Lock's mkHeld): copies with the Charge's input, at the shifts
 * whose stream drew these rays (filt: the burst's precompute) */
function fb14MkHeld(pc, a, dsel, filt, noLog) { let h = [];
  FB14.states.forEach((S, i) => { for (const [d, wd] of dsel) { const F = pc.M + d - S.l; if (S.f > F + 13) continue;
    if (filt) { const k = filt.ds.indexOf(d), j = i * filt.ds.length + k; if (!filt.ok[j] || (fbAdv(filt.xs[j]) >>> 0) !== a) continue; }
    const T = fbClone(S); T.w = S.w * wd; T.mk = pc.M + d; fbInputEv(T, 'chg', F, pc.turn); h.push(T); } });
  if (pc.turn === 4) h = fb14WaveSplit(h);
  const lg = { turn: pc.turn, M: pc.M, d: dsel.map(x => x[0]), states: h.length, pre: !!filt }; if (!noLog) slog('fb14Held', lg); return { h, lg }; }
/* v327 (console 12-19 08:55: T1's fresh lock 253 ms, its build 238; T2's carried check 210 ms, a 243 ms task - one task each, the page frozen):
 * the lock's long parts run before it, in slices (FB14_PREP_MS, chgYield between), on what the lock will see: the held states run through
 * the rays as matchAll runs them (a narrowed read), the fresh states built (fb14FreshCore). The lock uses them when nothing they depend on
 * changed meanwhile (the carried states field by field, fb14StSig; the clock, the menu, the turn, the fits, the joint patterns, the bolt
 * reads, the fade, the settings), else does that part itself as before: the same lock either way. Meanwhile the read counts as still
 * refining (FB14.prepBusy: no plan on the held Charge, the reader not re-armed). window.__fb14PrepOff: the lock as v326 */
const FB14_PREP_MS = 12, FB14_SIGF = new Float64Array(1), FB14_SIGU = new Uint32Array(FB14_SIGF.buffer);
function fb14StSig(L) {
  let a = 2166136261, b = 0x9747b28c; const mix = x => { x |= 0; a = Math.imul(a ^ x, 16777619); b = Math.imul(b ^ x, 0x5bd1e995); b ^= b >>> 13; };
  const mixF = v => { FB14_SIGF[0] = v == null ? -1.5e300 : v; mix(FB14_SIGU[0]); mix(FB14_SIGU[1]); }, mixN = (v, z) => mix(v == null ? z : typeof v === 'number' ? v : String(v).length * 7919 + z);
  mix(L.length);
  for (const S of L) { mix(S.s); mix(S.f); mix(S.nc); mix(S.l); mixN(S.mk, -1); mixF(S.w); mixF(S.lw); mixF(S.err); mixN(S.p1, -3); mixN(S.wb, -5); mixN(S.gd2, -7); mixN(S.id, -11); mixN(S.rv, -13); mixN(S.shroom, -17);
    mix(S.kids ? S.kids.length : -1); mix(S.sh.length); mix(S.sh.length ? S.sh[S.sh.length - 1] : -19); const E = S.ev; let ef = E.length; for (let i = 0; i < E.length; i++) ef = (Math.imul(ef, 31) + E[i].f * 8 + E[i].k.length) | 0; mix(ef);
    mix(S.ca ? (S.ca.s61 == null ? 1 : S.ca.s61) : 0); }
  return (a >>> 0) + ':' + (b >>> 0);
}
function fb14PrepCtx(res, H, first) {
  const stp = fb14Step(), userMoved = stp && FB14.trigStep != null && routeStep !== FB14.trigStep && st.userStepT != null && FB14.tTrig != null && st.userStepT >= FB14.tTrig;
  const turn = userMoved ? stp.fb14 : FB14.trigTurn || (stp ? stp.fb14 : 1), trigT = res.trigT != null ? res.trigT : CHG.trig && CHG.trig.t; if (trigT == null) return null;
  const rateX = first ? chgRate() : fbRate(), M = first ? 0 : Math.round((trigT - FB14.t0) / fbRate() - 16) + (res.joint && res.joint.dM ? res.joint.dM : 0);
  const t0x = trigT - (M + 16) * rateX, pic = t => (t - t0x) / rateX, menuT = CHG.menuSince || null;
  let menuF = menuT != null ? Math.min(M, Math.max(M - 450, Math.ceil(pic(menuT) + 30))) : M;
  const hitF = FB14.hitT != null && FB14.hitT < trigT ? Math.ceil(pic(FB14.hitT) + FB14_REVIVE_F) : null; if (hitF != null && hitF > menuF && menuF < M) menuF = M;
  const J = res.joint && res.joint.keep && res.joint.keep.size ? res.joint : null;
  return { H, M, P: fb2Patterns(), J, first, turn, menuF, seen: new Set(), t0f: t0x, rg: fb14RgList(), logs: [], rate: rateX };
}
// what the fresh states depend on besides the context's own objects
function fb14FreshKey(X) { const R = typeof FBB !== 'undefined' && FBB.reads ? FBB.reads : [];
  return [X.M, X.J && X.J.MJ, X.menuF, X.turn, X.first, X.t0f, X.rate, JSON.stringify(X.rg), typeof FBFADE !== 'undefined' ? FBFADE.t : null, window.__fb14fadeF, !!window.__fb14NoAvs, !!window.__fbAvSlow, !!window.__fb14ComboSort, window.__fb14SigAlt, R.length].join('|'); }
function fb14FreshObjs(X) { const R = typeof FBB !== 'undefined' && FBB.reads ? FBB.reads : []; return [X.H, X.J, X.P, window.__fb14cfg, R, R[0], R[R.length - 1]]; }
function fb14PrepFresh(X) {
  const R = FB14.lockPrep && FB14.lockPrep.fresh; if (!R || R.used || window.__fb14PrepOff) return null;
  const Y = Object.assign({}, X, { rate: fbRate() }), o = fb14FreshObjs(Y);
  if (R.key !== fb14FreshKey(Y) || o.length !== R.objs.length || o.some((x, i) => x !== R.objs[i])) { slog('fb14PrepMiss', { part: 'fresh' }); return null; }
  R.used = true; return R;
}
function fb14PrepHeldGet(pc, N14, a, dsel, Pp) {
  const R = FB14.lockPrep && FB14.lockPrep.held; if (!R || !R.done || R.used || window.__fb14PrepOff || window.__fb14seeds || window.__fb14verifyHeld) return null;
  if (R.pc !== pc || R.N14 !== N14 || R.a !== a || R.Pp !== Pp || R.dk !== dsel.map(x => x[0]).join() || R.ref !== FB14.states || R.n !== FB14.states.length || R.sig !== fb14StSig(FB14.states)) { slog('fb14PrepMiss', { part: 'held' }); return null; }
  R.used = true; return R;
}
async function fb14LockPrep(res) {
  if (window.__fb14PrepOff || window.__fb14seeds || window.__fb14verifyHeld || typeof chgYieldP !== 'function') return res;
  const H = res && res.fb1 && res.fb1.hyps; if (!H || !H.hy || !H.hy.length) return res;
  const R = FB14.lockPrep = { t0: performance.now() }; FB14.prepBusy = R; let ms = 0, slices = 0;
  const slice = async () => { slices++; await chgYieldP(); return FB14.lockPrep === R; };
  try {
    const first = !FB14.on || FB14.t0 == null, N14 = typeof CHG !== 'undefined' ? CHG.narrow14 : null;
    if (!first && FB14.pendChg && N14 && N14.M === FB14.pendChg.M) {     // the held states, as fb14Lock's held block and matchAll
      const pc = FB14.pendChg, a = H.a >>> 0, ds = new Set(); for (const [x, set] of N14.dmap) if ((fbAdv(x) >>> 0) === a) for (const d of set) ds.add(d);
      const dsel = ds.size ? FB14_CHGD.filter(([d]) => ds.has(d)) : FB14_CHGD;
      const Pp = N14.pre && N14.pre.ref === FB14.states && N14.pre.n === FB14.states.length && N14.pre.i >= N14.pre.n ? N14.pre : null;
      let t = performance.now(); const ref = FB14.states, sig = fb14StSig(ref), { h, lg } = fb14MkHeld(pc, a, dsel, Pp, true), map = new Map();
      const HP = { ref, n: ref.length, sig, pc, N14, a, Pp, dk: dsel.map(x => x[0]).join(), h, lg, map, done: false, used: false };
      for (let i = 0; i < h.length; i++) { const S = h[i], m = (S.mk != null ? S.mk : 0) - S.l;
        if (S.f <= m + 13) { fbRun(S, m + 13); let x = S.s; for (let j = fbBolts(m + 13, S.ph); j; j--) x = fbRi(x, 359); if ((fbAdv(x) >>> 0) !== a) map.set(S, false); else { fbRun(S, m + 61); map.set(S, true); } }
        if ((i & 15) === 15 && performance.now() - t > FB14_PREP_MS) { ms += performance.now() - t; if (!(await slice())) return res; t = performance.now(); } }
      ms += performance.now() - t; HP.done = true; R.held = HP;
    }
    if (!H.light) {     // the fresh states (a fresh lock; a carried one adds them too)
      let X = fb14PrepCtx(res, H, first);
      // v329 (the 08:55 replay with T3 re-locked: T4's carried lock after the hit moved the clock 1846 -> 1848, fb14FreshOnFix, and built its
      // fresh fits again in the lock, a 110-130 ms task): the clock fix the held states will vote for, as fb14Lock's (the rays drawn, the end
      // seed among the fits, the coin's weights at M + 61, 60% of the weight on one Charge frame), and the fresh states built on it
      const jKeep = X && X.J && X.J.MJ != null && X.J.MJ === X.M && !window.__fb14ClockOverJoint;     // v339: the lock keeps the joint's frame (fb14ClockJointKept)
      if (X && R.held && !window.__fb14PrepNoFix && !jKeep) { const Mt = fb14PrepFixM(R.held, H, X.M); if (Mt != null) { const rt = X.rate, tT = res.trigT != null ? res.trigT : CHG.trig && CHG.trig.t; X = Object.assign({}, X, { M: Mt, menuF: Math.min(X.menuF, Mt), t0f: tT - (Mt + 16) * rt, seen: new Set(), logs: [] }); R.fixM = Mt; } }
      if (X) { const g = fb14FreshCore(X); let r;
        for (;;) { const t = performance.now(); do { r = g.next(); } while (!r.done && performance.now() - t < FB14_PREP_MS); ms += performance.now() - t; if (r.done) break; if (!(await slice())) return res; }
        R.fresh = { key: fb14FreshKey(X), objs: fb14FreshObjs(X), fresh: r.value, seen: X.seen, logs: X.logs, combos: X.combos, used: false }; }
    }
    if (R.held || R.fresh) slog('fb14LockPrep', { held: R.held ? R.held.h.length : null, fresh: R.fresh ? R.fresh.fresh.length : null, ms: Math.round(ms), slices, wall: Math.round(performance.now() - R.t0) });
  } catch (e) { slog('fb14PrepError', { msg: String(e && e.message || e).slice(0, 160) }); if (FB14.lockPrep === R) FB14.lockPrep = null; }
  finally { if (FB14.prepBusy === R) FB14.prepBusy = null; }
  return res;
}
function fb14PrepFixM(HP, H, M) {
  const ends = new Set(H.hy.map(h => String(h.s48 >>> 0))), match = HP.h.filter(S => HP.map.get(S) === true && ends.has(String(S.s >>> 0))); if (!match.length) return null;
  const keepF = match.map(S => [S.lw, S.err, S.pc, S.pm, S.pv, S.pb]), sv = [FB14.states, FB14.gone, FB14.allOutLogged, FB14.lostT]; let W;
  FB14.states = match; FB14.allOutLogged = true; try { W = fb14Weigh(M + 61); } finally { [FB14.states, FB14.gone, FB14.allOutLogged, FB14.lostT] = sv; match.forEach((S, i) => { [S.lw, S.err, S.pc, S.pm, S.pv, S.pb] = keepF[i]; }); }
  if (!W || !W.list.length) return null;
  const by = {}; let tot = 0; for (const T of match) { const v = T.w * (T.lw == null ? 1 : T.lw); by[T.mk] = (by[T.mk] || 0) + v; tot += v; }
  const Mt = +Object.keys(by).sort((x, y) => by[y] - by[x])[0], share = tot > 0 ? by[Mt] / tot : 0;
  return Mt !== M && Number.isFinite(Mt) && share >= 0.6 ? Mt : null;
}
/* v327 (the 08:55 replay: T1's fresh lock 180-236 ms in one task, 140 of it here): the fits x their aura splits -> the fresh states, as a
 * generator. fb14LockPrep runs it in slices before the lock (the refine's end, the narrowed read's) on the inputs the lock will have; the
 * lock takes those states when every input is still the same (fb14PrepFresh), else runs it here in one go. The same states either way. */
function* fb14FreshCore(X) {
  const { H, M, P, J, first, turn, menuF, seen, t0f } = X, RG = X.rg, logs = X.logs, fresh = [];
  const back0 = (x0, F0, q, c, pa) => fbBackShinesAll(x0, F0, q, c, pa, menuF).map(r => ({ ok: r.ok, sh: r.sh.slice().sort((a, b) => a - b), from: Math.min(menuF, F0), cf: r.cf, end: r.end, w: r.w }));     // v140: every history
  // the fits x their aura splits, the likeliest FB14_COMBOS by weight (0.8% of the best keeps thousands of fits)
  const combos = [];
  // with the joint patterns: every kept pattern on its share of this Charge's best fits (a pattern the coin may still
  // prefer must not be crowded out by the joint score's favourite)
  // (v105: four times the fits, cut to the first jLim that have a split whose coins run as the fit says, below)
  const jLim = J ? Math.max(4, Math.ceil(fb14K('combos', FB14_COMBOS) / J.keep.size)) : 0, hyJ = J ? H.hy.slice().sort((x, y) => y.sc - x.sc).slice(0, 4 * jLim) : null;
  // v339 (console 12-21 17:01 T2): the joint's patterns are read on the frame the joint scored this Charge on (J.MJ), not the lock's: a carried
  // clock fix moved the lock to 604 after the joint had scored the rays on 605, and every fresh fit took its pattern a frame off its own rays
  const MJ = J && J.MJ != null && !window.__fb14JointMOld ? J.MJ : M;
  if (J) for (const h of hyJ) { const sig = Math.max(1, FB14_SIG * H.best), wf = Math.exp((h.sc - H.best) / sig);
    for (const [k, d] of J.keep) { const aura = new Array(20); for (let j = 0; j < 20; j++) aura[j] = +k[mod20(MJ + 13 + j)]; combos.push([h, { aura, w: wf * Math.exp(d / Math.max(1, FB14_JSIG * J.tot)) }]); } }
  { let n = 0; for (const h of (J ? [] : H.hy)) { for (const AV of fbAuraVariants(h, H.best)) combos.push([h, AV]); if ((++n & 255) === 0) yield; } }
  yield;
  // v105: the seed and the next coin after the rays are each split's own (fbEnd48): the kernel's s48 / nc48 are its best split's,
  // and a split that moves a count between the window's once- and twice-seen residues (or across a coin) ends elsewhere
  // (e2e 1234abcd T1: the true split tied the best, its seed after the rays differed: no state of the lock followed the game).
  // A split whose coins do not run as its fit assumes (q, the second coin) is out (the kernel's esc check, per split now).
  const x0a = Math.imul(((H.a >>> 0) - 1) >>> 0, 0x6A76AE6D) >>> 0, endC = new Map();
  const endOf = (h, c) => { const k = h.p + ':' + h.q + ':' + h.br + ':' + c.join(''); let E = endC.get(k); if (E) return E; const pa = (() => { const ph = P.list[h.p].ph[0]; return [(((ph[0] - M) % 130) + 130) % 130, (((ph[1] - M) % 220) + 220) % 220]; })();
    let x0 = x0a; for (let i = fbBolts(M + 13, pa); i; i--) x0 = Math.imul((x0 - 1) >>> 0, 0x6A76AE6D) >>> 0;   // before frame M + 13's bolts
    E = fbEnd48(x0, M, h.q, c, pa); E.ok = h.br ? !E.shq : (h.q + 24 >= 48 || E.shq); endC.set(k, E); return E; };
  // v327 (the 08:55 replay: 25 ms sorting T1's 91000 combos for the first ~2000): the stable sort's first part only - the combos at or above
  // the FB14_COMBO_PRE-th weight, in their order, sorted the same way; the whole list sorted when the scan runs past that part (as before)
  const scan = function* (Lc) { const ok = []; let no = 0, all = true, n = 0; for (const cb of Lc) { if (!J && ok.length >= fb14K('combos', FB14_COMBOS)) { all = false; break; } const [h, AV] = cb, c = new Uint8Array(20); for (let j = 0; j < 20; j++) c[mod20(M + 13 + j)] = AV.aura[j]; AV.E = endOf(h, c); if (AV.E.ok) ok.push(cb); else no++; if ((++n & 255) === 0) yield; } return { ok, no, all }; };
  let okC, nOut, part = null;
  if (!J && !window.__fb14seeds && !window.__fb14ComboSort && combos.length > FB14_COMBO_PRE) { const Z = Float64Array.from(combos, x => x[1].w).sort(), thr = Z[combos.length - FB14_COMBO_PRE];
    if (Number.isFinite(Z[0]) && Number.isFinite(Z[combos.length - 1])) { part = combos.filter(x => x[1].w >= thr); part.sort((x, y) => y[1].w - x[1].w); } }
  yield; { let r = part ? yield* scan(part) : null; if (!r || r.all) { combos.sort((x, y) => y[1].w - x[1].w); yield; r = yield* scan(combos); } okC = r.ok; nOut = r.no; }
  // v293: the first lock also takes its FB14_AVS_FITS best fits' FB14_AVS best splits by score (fb1alts) that the prior cut (fbAuraVariants)
  if (!J && first && !window.__fb14NoAvs) { const have = new Set(okC.map(([h, AV]) => h.p + ':' + h.q + ':' + h.br + ':' + AV.aura.join(''))), wRef = okC.length ? okC[Math.min(okC.length - 1, FB14_AVS_REF)][1].w : 1; let nA = 0;
    for (const h of H.hy.slice().sort((x, y) => y.sc - x.sc).slice(0, FB14_AVS_FITS)) { if (!h.alts || !h.alts.length) continue; const L = h.alts.map((a, i) => [a, h.altSc[i]]).sort((x, y) => y[1] - x[1]).slice(0, FB14_AVS);
      for (const [a] of L) { const aura = Array.from(a), k = h.p + ':' + h.q + ':' + h.br + ':' + aura.join(''); if (have.has(k)) continue; have.add(k); const AV = { aura, w: wRef }, c = new Uint8Array(20); for (let j = 0; j < 20; j++) c[mod20(M + 13 + j)] = aura[j]; AV.E = endOf(h, c); if (AV.E.ok) { okC.push([h, AV]); nA++; } } }
    if (nA) logs.push(['fb14ScoreSplits', { turn, added: nA, combos: okC.length }]); }
  if (J) { const hs = []; for (const h of hyJ) if (okC.some(cb => cb[0] === h)) { hs.push(h); if (hs.length >= jLim) break; } const hk = new Set(hs); for (let i = okC.length - 1; i >= 0; i--) if (!hk.has(okC[i][0])) okC.splice(i, 1); }
  if (nOut) logs.push(['fb14SplitCoinOut', { turn, out: nOut, kept: okC.length, of: combos.length }]);
  yield; let nb = 0;
  const wTop = okC.length ? okC[0][1].w : 1;
  for (const [h, AV0] of okC) {
    { const AV = { aura: AV0.aura, w: AV0.w / wTop }, E = AV0.E, s48 = E.s, nc48 = E.nc - (M + 13);
    const c = new Uint8Array(20); for (let j = 0; j < 20; j++) c[mod20(M + 13 + j)] = AV.aura[j];
    for (const ph of P.list[h.p].ph) {
      const pa = [(((ph[0] - M) % 130) + 130) % 130, (((ph[1] - M) % 220) + 220) % 220];
      for (const [l, wl] of FB14_LAGS) {
        const key = s48 + ':' + nc48 + ':' + c.join('') + ':' + pa[0] + ':' + pa[1] + ':' + l; if (seen.has(key)) continue; seen.add(key);
        const F0 = M + 13; let x0 = Math.imul(((H.a >>> 0) - 1) >>> 0, 0x6A76AE6D) >>> 0;   // the seed before A's base-angle draw
        for (let i = fbBolts(F0, pa); i; i--) x0 = Math.imul((x0 - 1) >>> 0, 0x6A76AE6D) >>> 0;   // before frame 0's bolts
        const Bs = back0(x0, F0, F0 + h.q, c, pa);
        const fw = turn === 1 ? fb14FadeW(pa, l, false, t0f) : 1;     // v144: Phase 2's fade-in
        Bs.forEach((B, bi) => { const bw = typeof fbbPreLock === 'function' ? fbbPreLock(x0, F0, B, c, pa, l, menuF) : 1;     // v128: bolts read in the menu before this Charge
          for (const [rg, wr] of RG) fresh.push(fbNew({ s: s48 >>> 0, nc: M + 13 + nc48, f: M + 61, c, ph: pa, l, rg, w: wr * wl * AV.w * B.w * (B.ok ? 1 : 1e-3) * bw * fw, from: B.from, sh: B.sh.concat(E.sh), key: key + ':' + rg + (bi ? ':h' + bi : ''), tag: turn })); });
      }
    }
    }
    if ((++nb & 63) === 0) yield;
  }
  X.combos = combos;
  return fresh;
}
const fbGenRun = g => { let r; do { r = g.next(); } while (!r.done); return r.value; };
function fb14Lock(res) {
  fb14Sync();     // v327: a pending lock tail first
  const tL0 = performance.now(), H = res.fb1 && res.fb1.hyps, stp = fb14Step(), trig0 = [FB14.trigTurn, FB14.trigStep];
  // v91 (A 153.4 s): the runner moved the route while the rays were read: the turn is theirs
  // v92 (e2e 5eed0fb2: the route moved by a screen during T1's read, and the T1 lock was taken as T2's): only a move of the
  // runner's own (a click after the burst) is theirs; one by a screen or a burst is not
  const userMoved = stp && FB14.trigStep != null && routeStep !== FB14.trigStep && st.userStepT != null && FB14.tTrig != null && st.userStepT >= FB14.tTrig;
  if (stp && FB14.trigStep != null && routeStep !== FB14.trigStep && !userMoved) slog('fb14TurnKept', { turn: FB14.trigTurn, step: routeStep, trigStep: FB14.trigStep });
  const turn = userMoved ? stp.fb14 : FB14.trigTurn || (stp ? stp.fb14 : 1); FB14.trigTurn = null; FB14.trigStep = null;
  if (!H || !H.hy.length) { FB14.why = 'no hypotheses from the rays'; fb14Show(); return; }
  const rate = chgRate(), P = fb2Patterns(), first = !FB14.on || FB14.t0 == null;
  FB14.menuT = CHG.menuSince || null;      // the bar up in Mario's menu before this Charge (charge_live.js chgFrame)
  const trigT = res.trigT != null ? res.trigT : CHG.trig.t;     // (the reader may have been reset for the next Charge meanwhile)
  if (first) { FB14.rate = rate; FB14.t0 = trigT - 16 * rate; }
  if (first && window.__fb14seeds) fb14TruthZero(FB14.t0);     // (diagnostic: tests)
  let Mfix = null; let M = first ? 0 : Math.round((trigT - FB14.t0) / fbRate() - 16) + (res.joint && res.joint.dM ? res.joint.dM : 0);   // (fb14Joint: the frame the Charges' rays agree on)
  FB14.t0 = trigT - (M + 16) * fbRate();            // the burst fixes the clock again (drift)
  const seen = new Set(); const hadCarry = !first && FB14.states.length > 0;
  // the menu's coin before the Charge: back to 1 s after the bar came up for that menu (at most 15 s)
  let menuF = FB14.menuT != null ? Math.min(M, Math.max(M - 450, Math.ceil(fbPic(FB14.menuT) + 30))) : M;
  // v108 (v105's post-hit fresh lock: the menu coin's window took in Bowser's hit and the revive, which no menu draw explains,
  // left 48 of the fits and dropped the true one; logs1114 fb1516 / fb1203: the bar stays up 14 s after the hit read, with
  // shine-like flashes every 48 frames to 13 s): a window that reaches back to within FB14_REVIVE_F of the hit is not used
  const hitF = FB14.hitT != null && FB14.hitT < trigT ? Math.ceil(fbPic(FB14.hitT) + FB14_REVIVE_F) : null;
  if (hitF != null && hitF > menuF && menuF < M) { slog('fb14MenuAfterHit', { M, menuF, hitF }); menuF = M; }
  // v158 (console 11-26 10:39: T1 hit before its late lock, then T2 / T4's carried locks - T4's at 3.91 - each replaced by a full refine,
  // T4's at doubt 0.75, no beep): a hit before the last fresh lock is in that lock already
  const afterHit = hitF != null && !(FB14.freshT != null && FB14.freshT > FB14.hitT);
  const back0 = (x0, F0, q, c, pa) => fbBackShinesAll(x0, F0, q, c, pa, menuF).map(r => ({ ok: r.ok, sh: r.sh.slice().sort((a, b) => a - b), from: Math.min(menuF, F0), cf: r.cf, end: r.end, w: r.w }));     // v140: every history
  // v87: the fresh fits are built only when no carried state drew these rays (about 1 s on the page's thread)
  const buildFresh = () => {
  const X = { H, M, P, J, first, turn, menuF, seen, t0f: FB14.t0, rg: fb14RgList(), logs: [] }; let fresh;
  const Pr = seen.size === 0 ? fb14PrepFresh(X) : null;
  if (Pr) { fresh = Pr.fresh; for (const k of Pr.seen) seen.add(k); X.logs = Pr.logs; X.combos = Pr.combos; FB14.prepUsed = (FB14.prepUsed || 0) + 1; } else fresh = fbGenRun(fb14FreshCore(X));
  for (const [e, o] of X.logs) slog(e, o);
  const combos = X.combos;
  // the aura pattern is the fight's: a fresh fit after an earlier lock keeps only the patterns the carried states still
  // hold (when any is among them)
  if (!J && !first && FB14.states.length) { const cs = new Set(FB14.states.map(S => S.c.join(''))), f2 = fresh.filter(S => cs.has(S.c.join(''))); if (f2.length) fresh = f2; slog('fb14AuraKeep', { turn, fits: fresh.length, of: seen.size }); }
  if (window.__fb14seeds) FB14.tCombos = combos;     // (diagnostic: v105 fb14TruthLock)
  if (turn === 1) { const D0 = fb14FadeD(0); let wi = 0, wa = 0; for (const S of fresh) { wa += S.w; if (fb14FadeW(S.ph, S.l) === 1) wi += S.w; }
    slog('fb14FadeUse', { D0: D0 == null ? null : +D0.toFixed(1), fadeT: FBFADE.t == null ? null : Math.round(FBFADE.t), n: fresh.length, shareIn: wa ? +(wi / wa).toFixed(4) : 0 }); }     // v144
  if (typeof cphPhaseKeep === 'function' && FB14.t0 != null) cphPhaseKeep(fresh, t => fbPic(t) - 4.8, 'fb14 T' + turn, CHG.trig && CHG.trig.t, window.__fb14Early92 ? 1 : fb14Early());     // v284: the menu coin's spin phase (shared/coin_phase.js)
  return fresh; };
  const J = res.joint && res.joint.keep && res.joint.keep.size ? res.joint : null;
  /* v247 (console 12-05 10:21 T4 after T3's KO: the rays' seed was 3182 steps on from T2's lock, the carry drew them, but none of T4's 12000
   * fresh fits had the fight's aura pattern - the closest 8 draws off - and the carried states' coin offsets had not followed the KO and the
   * revive): after a hit, a Charge whose rays the carry drew also takes states built on its own seed with each carried aura pattern and
   * lightning phase (FB14_STREAM_PATS likeliest), every coin offset 0..47 (each fit's (q, br) at its own score, the rest at the weakest's),
   * both lags; the rays' fits on other patterns keep FB14_STREAM_FOREIGN of the weight (none of them when some fit is on a carried pattern) */
  const buildStream = src => {
    const pats = new Map(); for (const S of src) { if (!S.c || !S.ph) continue; const k = Array.from(S.c).join('') + '|' + S.ph[0] + ',' + S.ph[1]; const o = pats.get(k); const v = S.w * (S.lw == null ? 1 : S.lw); if (o) o.w += v; else pats.set(k, { c: Uint8Array.from(S.c), ph: [S.ph[0], S.ph[1]], w: v }); }
    const PL = [...pats.values()].sort((x, y) => y.w - x.w).slice(0, FB14_STREAM_PATS); if (!PL.length) return [];
    const sig = Math.max(1, FB14_SIG * H.best), byQ = new Map(); let wMin = 1;
    for (const h of H.hy) { const k = h.q + ':' + h.br, w = Math.exp((h.sc - H.best) / sig); if (w < wMin) wMin = w; if (!byQ.has(k) || byQ.get(k) < w) byQ.set(k, w); }
    for (let q = 0; q < 48; q++) for (const br of [0, 1]) if (!byQ.has(q + ':' + br)) byQ.set(q + ':' + br, wMin);
    const out = [], x0a = Math.imul(((H.a >>> 0) - 1) >>> 0, 0x6A76AE6D) >>> 0, F0 = M + 13, pw0 = PL[0].w || 1;
    for (const pt of PL) { const c = pt.c, pa = pt.ph, wp = (pt.w || pw0) / pw0;
      let x0 = x0a; for (let i = fbBolts(F0, pa); i; i--) x0 = Math.imul((x0 - 1) >>> 0, 0x6A76AE6D) >>> 0;
      for (const [k, wq] of byQ) { const [q, br] = k.split(':').map(Number), E = fbEnd48(x0, M, q, c, pa); if (!(br ? !E.shq : (q + 24 >= 48 || E.shq))) continue;
        const s48 = E.s, nc48 = E.nc - F0;
        for (const [l, wl] of FB14_LAGS) { const key = s48 + ':' + nc48 + ':' + c.join('') + ':' + pa[0] + ':' + pa[1] + ':' + l; if (seen.has(key)) continue; seen.add(key);
          const Bs = back0(x0, F0, F0 + q, c, pa);
          Bs.forEach((B, bi) => { const bw = typeof fbbPreLock === 'function' ? fbbPreLock(x0, F0, B, c, pa, l, menuF) : 1;
            for (const [rg, wr] of fb14RgList()) out.push(fbNew({ s: s48 >>> 0, nc: F0 + nc48, f: M + 61, c, ph: pa, l, rg, w: wr * wl * wq * wp * B.w * (B.ok ? 1 : 1e-3) * bw, from: B.from, sh: B.sh.concat(E.sh), key: key + ':' + rg + (bi ? ':h' + bi : '') + ':st', tag: turn, st: 1 })); }); } } }
    return out; };
  const withStream = (fr, src) => { if (!streamHit || !afterHit || H.light || !src || !src.length) return fr; const sl = buildStream(src); if (!sl.length) return fr;
    const cs = new Set(sl.map(S => S.c.join(''))), f2 = fr.filter(S => cs.has(S.c.join(''))), sf = fr.reduce((x, S) => x + S.w, 0), ss = sl.reduce((x, S) => x + S.w, 0);
    slog('fb14StreamStates', { turn, M, stream: sl.length, fits: fr.length, kept: f2.length, pats: cs.size });
    // the rays' own fits keep a share: those on a carried pattern stay as they are; when none is, the foreign ones together keep
    // FB14_STREAM_FOREIGN of the weight (the carried patterns may be wrong: the coin then picks the fits)
    if (f2.length) return f2.concat(sl);
    const k = sf > 0 ? FB14_STREAM_FOREIGN / (1 - FB14_STREAM_FOREIGN) * ss / sf : 0; fr.forEach(S => { S.w *= k; }); return fr.concat(sl); };
  let streamHit = false, streamSrc = null;
  // v87: a T2 / T4 Charge held for the narrowed search (fb14ChgCands): the carried states get it now, at the shifts whose
  // stream drew these very rays (all of FB14_CHGD when none did)
  let held = null, mkHeld = null, heldPre = false, prepMap = null; const N14 = typeof CHG !== 'undefined' ? CHG.narrow14 : null;
  if (!first && FB14.pendChg && N14 && N14.M === FB14.pendChg.M) {
    const pc = FB14.pendChg, a = H.a >>> 0; N14.used = true; FB14.pendChg = null;
    const ds = new Set(); for (const [x, set] of N14.dmap) if ((fbAdv(x) >>> 0) === a) for (const d of set) ds.add(d);
    const dsel = ds.size ? FB14_CHGD.filter(([d]) => ds.has(d)) : FB14_CHGD;
    // v92: with the burst's precompute only the states whose stream drew these rays at that shift are held (the rest
    // cannot match: 60000 held states took 1.6 s to check on D T2); every one again if none of those matches
    const Pp = N14.pre && N14.pre.ref === FB14.states && N14.pre.n === FB14.states.length && N14.pre.i >= N14.pre.n ? N14.pre : null;
    mkHeld = filt => fb14MkHeld(pc, a, dsel, filt).h;
    if (window.__fb14seeds) fb14Truth('preheld' + pc.turn);     // (diagnostic: v105)
    const HP = fb14PrepHeldGet(pc, N14, a, dsel, Pp);     // v327: held and run through the rays before the lock (fb14LockPrep), when nothing changed since
    if (HP) { held = HP.h; slog('fb14Held', HP.lg); prepMap = HP.map; FB14.prepUsed = (FB14.prepUsed || 0) + 1; } else held = mkHeld(Pp);
    heldPre = !!Pp;
  }
  let keep = null, how = 'fresh', fresh = [];
  let carriedL = held || FB14.states;
  const t0Lock = FB14.t0;      // (v141: the clock before a carry's fix, for a carry the late check rules out)
  if (!first && carriedL.length) {      // the carried states: those that drew these very rays
    const a = H.a >>> 0; let match = [];
    const matchAll = () => {
    // v87: the seed on the frame after the rays only (v86 also asked for the coin's phase: the game's state was among the
    // fits with its coin 11 frames off, and the first v87 build dropped it and planned T2 at 99.85% on a frame Bowser hit)
    const ends = new Set(H.hy.map(h => String(h.s48 >>> 0)));
    for (const S of carriedL) {
      const m = (S.mk != null ? S.mk : M) - S.l;      // (v91: a held state is already its own copy: not cloned again)
      const pp = prepMap ? prepMap.get(S) : undefined;     // v327: run to M + 13 (and on to M + 61 when it drew these rays) before the lock
      if (pp !== undefined) { if (!pp) continue; if (!ends.has(String(S.s >>> 0))) { if (window.__fb14seeds) { FB14.tEnds = (FB14.tEnds || 0) + 1; if (fb14IsTrueS(S)) FB14.tEndsTrue = (FB14.tEndsTrue || 0) + 1; } continue; } match.push(S); continue; }
      if (S.f > m + 13) {       // v87: a lock that landed after the state ran past the rays: the seeds it kept then
        const ca = S.ca; if (!ca || ca.mk !== S.mk || ca.a !== a) continue;
        if (ca.s61 != null) { if (ends.has(String(ca.s61))) match.push(S); continue; }
        continue;
      }
      const T = held ? S : fbClone(S);
      fbRun(T, m + 13); let x = T.s; for (let i = fbBolts(m + 13, T.ph); i; i--) x = fbRi(x, 359);
      if ((fbAdv(x) >>> 0) !== a) continue;
      fbRun(T, m + 61); if (!ends.has(String(T.s >>> 0))) { if (window.__fb14seeds) { FB14.tEnds = (FB14.tEnds || 0) + 1; if (fb14IsTrueS(T)) FB14.tEndsTrue = (FB14.tEndsTrue || 0) + 1; } continue; }
      match.push(T);       // (v87: the matched states keep their coin history)
    } };
    matchAll();
    if (!match.length && heldPre) { held = carriedL = mkHeld(null); heldPre = false; match = []; matchAll(); }     // v92: the prefilter's fallback
    if (window.__fb14verifyHeld && heldPre) { const m0 = match; held = carriedL = mkHeld(null); match = []; matchAll(); slog('fb14HeldVerify', { pre: m0.length, all: match.length, same: m0.length === match.length }); }   // (diagnostic: tests)
    if (match.length) { streamHit = true; streamSrc = carriedL; }     // v247: the carry drew these rays (buildStream)
    if (match.length) { keep = match; how = 'carried';
      // v87: the clock follows the Charge frame the matched states vote for, weighed by the coin so far, and only when
      // 60%+ of that weight agrees
      const sv = [FB14.states, FB14.gone, FB14.allOutLogged]; FB14.states = match; const wgM = fb14Weigh(M + 61); [FB14.states, FB14.gone, FB14.allOutLogged] = sv;
      // v93 (log 00700c7e T4: 16 of 1388 carried states drew the rays, the coin then ruled out all 16: "carried", then
      // fb14CarryGone, no plan): a carry the coin already rules out is no carry. The lock goes on as a fresh one on these rays
      // (on the narrowed read, the refine's whole fit list: the stream after the last lock), with the turn's inputs replayed
      if (!wgM.list.length) { slog('fb14CarryWeak', { turn, M, matched: match.length, carried: carriedL.length }); match = []; keep = null; how = 'fresh'; }
    }
    if (match.length) {
      const by = {}; let tot = 0; for (const T of match) { const v = T.w * (T.lw == null ? 1 : T.lw); by[T.mk] = (by[T.mk] || 0) + v; tot += v; }
      const Mt = +Object.keys(by).sort((x, y) => by[y] - by[x])[0], share = tot > 0 ? by[Mt] / tot : 0;
      // v339 (console 12-21 17:01 T2: the carried states voted 607, then 604 two seconds later, the read's own frame and the joint fit of T1's and
      // T2's rays both 605; the states the game was in were T2's own fits on 605, none of the carried ones): a read whose joint fit scored this
      // Charge's rays against the earlier Charges' on this very frame keeps it; the carried states that vote elsewhere keep their own frames
      const JM = res.joint && res.joint.keep && res.joint.keep.size && res.joint.MJ != null && res.joint.MJ === M && !window.__fb14ClockOverJoint;
      if (Mt !== M && Number.isFinite(Mt)) { if (share >= 0.6 && JM) slog('fb14ClockJointKept', { turn, M, Mt, share: +share.toFixed(3) }); else if (share >= 0.6) { slog('fb14ClockFix', { turn, M, Mt, share: +share.toFixed(3) }); FB14.t0 = trigT - (Mt + 16) * fbRate(); Mfix = Mt; } else slog('fb14ClockKept', { turn, M, Mt, share: +share.toFixed(3) }); }
    }
    // v141 (e2e c3000002 T2 after T1's hit: 909 of 1047 carried states drew the rays and passed at M + 61, but the lock landed
    // ~280 frames after the Charge and the coin seen by then, on the clock the carry itself fixed, ruled out all 909 within
    // 0.3 s: fb14CarryGone, T2 and T3 blind): the carry is weighed again on copies up to the newest frame seen, after the clock
    // fix; one the coin has already ruled out is no carry (the clock goes back and the lock goes on as a fresh one)
    if (match.length) { const hN = fb14Horizon(performance.now()); if (hN > M + 61 + FB14_CARRY_LATE) { const pc0 = FB14.pendChg, sv2 = [FB14.states, FB14.gone, FB14.allOutLogged]; FB14.pendChg = null; FB14.states = match.map(fbClone);
      let w2 = null; try { fb14Advance(hN); w2 = fb14Weigh(hN); } finally { [FB14.states, FB14.gone, FB14.allOutLogged] = sv2; FB14.pendChg = pc0; }
      if (!w2.list.length) { slog('fb14CarryWeakLate', { turn, M, h: hN, matched: match.length, carried: carriedL.length }); match = []; keep = null; how = 'fresh'; FB14.t0 = t0Lock; } } }
    slog('fb14Check', { turn, M, carried: carriedL.length, matched: match.length, held: held ? held.length : null, endsMiss: FB14.tEnds, endsMissTrue: FB14.tEndsTrue }); FB14.tEnds = FB14.tEndsTrue = undefined;
    if (!match.length && held) FB14.states = fb14Cap(held);
  }
  const tL1 = performance.now();
  // v92: the light fits of a narrowed read (end seeds only) cannot build fresh states: the placement / joint refine
  // (fb14Refine) fetches the whole list and locks again; the turn is decided then, as before this call
  if (!keep && H.light) { [FB14.trigTurn, FB14.trigStep] = trig0; slog('fb14LightNoMatch', { turn, M, ms: Math.round(tL1 - tL0) }); return 'light'; }
  if (!keep) { fresh = withStream(buildFresh(), streamSrc); keep = fresh; if (window.__fb14seeds) FB14.tLockCtx = { H, M, P, J: !!J }; }
  // v145 (e2e d4000001 T2 after T1's hit: all 241 carried states drew T2's rays, "carried", but none followed the game: the T1 lock
  // had kept only look-alikes, and the hit said so): after a hit, a carried lock also takes this Charge's fresh fits, together
  // FB14_HIT_FRESH of the weight; the coin from here on picks between them
  // v146 (console 11-24 20:56 T2 after T1's hit: the narrowed read matched the carry and buildFresh threw on its light fits, no
  // H.hy: chargeError, the lock half done): a narrowed read goes on to the refine (the whole fit list), which locks again here
  if (keep && how === 'carried' && afterHit && H.light) { [FB14.trigTurn, FB14.trigStep] = trig0; slog('fb14HitFreshLight', { turn, M, carried: keep.length }); FB14.holdRefine = { turn, t: performance.now() }; return 'light'; }
  // v177 (console 11-26 18:49 / 18:53 T2, 19:08 / 19:14 T4: the true seed, its carried matches ruled out by the coin, no beep or a wrong one;
  // 18:59 T2 after T1's hit, carried + fresh, 88% and a miss): every carried lock takes this Charge's fresh fits too (FB14_CARRY_FRESH)
  // v245 (console 12-05 10:21 T4 after T3's KO: the carry moved the clock 1903 -> 1904, the fresh fits were still built on 1903, one frame off
  // the clock their plans are timed on: T4 planned 100% on 11 states and Bowser breathed fire; 10:26 T4 the same move): fresh fits added to a
  // carry whose clock fix moved the Charge's frame are built on that frame
  if (keep && how === 'carried' && Mfix != null && Mfix !== M && (afterHit || FB14_CARRY_FRESH) && !H.light) { slog('fb14FreshOnFix', { turn, M, Mt: Mfix }); M = Mfix; if (menuF > M) menuF = M; seen.clear(); }
  if (keep && how === 'carried' && (afterHit || FB14_CARRY_FRESH) && !H.light) { const fr = withStream(buildFresh(), streamSrc); if (fr.length) { const sc = keep.reduce((x, S) => x + S.w, 0) || 1, sf = fr.reduce((x, S) => x + S.w, 0) || 1;
    fr.forEach(S => { S.w *= FB14_HIT_FRESH / (1 - FB14_HIT_FRESH) * sc / sf; }); slog('fb14HitFresh', { turn, M, carried: keep.length, fresh: fr.length }); keep = keep.concat(fr); fresh = fr; if (window.__fb14seeds) FB14.tLockCtx = { H, M, P, J: !!J }; } }
  const sum = keep.reduce((x, S) => x + S.w, 0); keep.forEach(S => { S.w /= sum; S.lw = 1; S.err = 0; });
  // the menu's coin before the Charge weighs the fits now (fbBackShines), before any are dropped for the cap: with the
  // weights all equal an even sample would lose the true one (T2 render: 1605 fits x their lightning phases x 2 lags)
  if (window.__fb14dbg) { const T = window.__fb14truth; window.__fb14dbg.push({ pre: true, turn, M, n: keep.length, truth: T ? keep.filter(S => S.s === T.s && (T.nc == null || S.nc === T.nc)).map(S => ({ c: Array.from(S.c).join(''), ph: S.ph, l: S.l, w: S.w, sh: S.sh })) : null }); }
  FB14.states = keep; let n0 = keep.length; FB14.holdRefine = null; if (fresh && fresh.length) FB14.freshT = performance.now();
  if (how === 'fresh' && keep.length > 1) { let Wg = fb14Weigh(M + 61);
    // v92 (e2e 5eed0fb2 T2 after T1's hit: the bar stayed up through Bowser's attack and the Life Shroom, 18 s; the
    // menu's coin window took in the revive's shines, which no menu draw explains, and every fit died: no T2 plan): when
    // the menu's coin leaves no fit, the fits are built again without it (the coin after the Charge still weighs them)
    // v108: after a hit, also when very few fits survive it (FB14_FEWMIN; v105: 48 left, the truth not among them)
    if ((!Wg.list.length || (afterHit && Wg.list.length < FB14_FEWMIN)) && menuF < M) { slog('fb14MenuCoinDropped', { turn, M, menuF, fits: keep.length, left: Wg.list.length }); menuF = M; seen.clear(); FB14.gone = false; FB14.allOutLogged = false;
      keep = withStream(buildFresh(), streamSrc); const sum2 = keep.reduce((x, S) => x + S.w, 0); keep.forEach(S => { S.w /= sum2; S.lw = 1; S.err = 0; }); FB14.states = keep; n0 = keep.length; Wg = fb14Weigh(M + 61); }
    if (Wg.list.length) keep = Wg.list; }
  keep.sort((x, y) => y.w * y.lw - x.w * x.lw);
  const MAXL = fb14K('maxh', FB14_MAXH);
  if (keep.length > MAXL) { const top = keep[0].w * keep[0].lw, eq = keep.filter(S => S.w * S.lw >= top * 0.999);
    keep = eq.length >= MAXL ? eq.filter((S, i) => i % Math.ceil(eq.length / MAXL) === 0) : keep.slice(0, MAXL); }
  FB14.states = keep; FB14.n0 = n0;
  // v82: the prior doubt of a lock (the background's share before the coin has spoken). v81 started every lock at 5%: log
  // 1794170840652's T2 lock (2.5x) replaced a carry that matched none of its rays and planned at doubt 0.7% (70%, wrong)
  const d0 = how === 'carried' ? { d: ZW_BG0, carried: true } : fb14Prior(res, hadCarry); FB14.prior = d0;
  FB14.anchor = {};      // v96: a new lock is new evidence: its first plan sets the turn's frame again
  Object.assign(FB14, { on: true, why: null, turn, relock: null, wide: false, lockN: FB14.lockN + 1, plan: null, bg: d0.d / (1 - d0.d), bgFrom: Math.min(M + 61, menuF), how });
  FB14.doubt = d0.d; if (d0.d > ZW_BG0) slog('fb14Prior', d0);
  if (res.top && res.top[0]) fbStreamNote(res.top[0].seed, res.stream ? 'stream' : how || 'fresh', !!(res.stream && !res.stream.hist && res.stream.ratio >= CHG_RATIO));     // v89: the next Charge's window starts here
  FB14.M[turn] = M; FB14.fresh = how === 'fresh' ? { turn, F: M + 61 } : null;     // v102: an unconfirmed fresh lock (fb14DoubtFloor)
  if (res.joint && res.joint.cur) { res.joint.cur.M = M; FB14.charges = (FB14.charges || []).filter(c => c.M !== M).concat([res.joint.cur]).slice(-2); }
  // confirms the page saw before this lock landed (a slow lock): their frames from the clock the lock has just fixed
  // the inputs of this turn the page saw before this lock landed (a slow lock: the partner's confirm, T3's Jelly), onto
  // fresh states (carried ones have them already)
  // v327 (console 12-19 08:55 T1: the late lock replayed Cloud Nine's confirm onto its 12000 fresh states in the lock's own task, 253 ms):
  // the confirms seen before the lock go on in the next task (fb14TailDefer), the lock's tail with them; until then every Final Bowser
  // call that reads or moves the states (fb14Sync: a picture, an input, a plan, a bolt read, another lock...) finishes it first, and the
  // lock's callers go on after it (fb14AfterTail): the same order as one task. window.__fb14TailSync: one task (v326)
  const ins = how === 'fresh' ? (FB14.inputs || []).map(x => Object.assign({}, x, { F: x.t != null ? Math.round(fbPic(x.t) - x.off) : x.F })).filter(x => x.F > M + 13 && x.turn >= turn).sort((a, b) => a.F - b.F) : [];
  const pend = (FB14.pend || []).filter(x => x.turn >= turn); FB14.pend = [];
  const tail = () => {
  for (const x of ins) { fb14Input(x.kind, x.F, x.turn, x.shifts, x.t, x.off); slog('fb14Replay', { kind: x.kind, F: x.F, turn: x.turn }); }
  // v110 (hh, log v109b T4: a T3 close taken as T4's Do Nothing before the lock, replayed at F -507 on the new clock, dropped every
  // state: "fresh, fits 6134, states 0"): a confirm from before this lock's Charge is not this turn's; and a lock never ends empty
  const kept0 = FB14.states.slice();
  for (const x of pend) { const c = fbPic(x.tObs) - fb14VanT(x.turn, x.cat, x.src), F = Math.round(c); if (F <= M + 13) { slog('fb14PendDropped', { turn: x.turn, F, M }); continue; } FB14.P[x.turn] = F; fb14Input(fb14Kind(x.turn), F, x.turn, x.shifts || (x.cat === 'S' ? FB14_SHIFTS_S : FB14_SHIFTS), x.tObs, fb14Van(x.cat, x.src)); slog('fb14LateConfirm', { turn: x.turn, F }); }
  if (window.__fb14dbg) { const T = window.__fb14truth; window.__fb14dbg.push({ turn, M, how, n: FB14.states.length, truth: T ? FB14.states.filter(S => S.s === T.s && (T.nc == null || S.nc === T.nc)).map(S => ({ c: Array.from(S.c).join(''), ph: S.ph, l: S.l, w: S.w, lw: S.lw })) : null }); }
  if (false) window.__fb14dbg.push({ turn, M, how, states: FB14.states.slice(0, 3000).map(S => ({ s: S.s >>> 0, nc: S.nc, f: S.f, l: S.l, c: Array.from(S.c).join(''), ph: S.ph, w: S.w, lw: S.lw, sh: S.sh })) });
  if (!FB14.states.length && kept0.length) { slog('fb14LockKeptFits', { turn, fits: kept0.length }); FB14.states = kept0; }
  if (turn === 4) FB14.states = fb14Cap(fb14WaveSplit(FB14.states));     // v87: the T4 wave's second particle order (v153: capped: 17:14's 21620 states took 3.4 s to catch up)
  // v91 (B, log a53781d5: the hit of an earlier attempt kept every later plan at "hit", no log line): a fresh lock after a
  // hit (the Life Shroom revive) is this fight's seed again; its turns are planned
  if (FB14.hit && FB14.hit !== 4) { slog('fb14HitCleared', { hit: FB14.hit, turn, how }); FB14.hit = null; FB14.hitT = null; FB14.hpw = FB14.hpw ? { seen10: FB14.hpw.seen10, tenRun: 0, blankRun: 0, ok: {}, done: Object.assign({}, FB14.hpw.done) } : null; FB14.hitLogged = null; }
  // (v92, e2e 5eed0fb2 attempt 2: T4's lock landed after T4's confirm; the watch built anew then never saw the "10" before an
  // open turn, so T4's wave hit was never read, no "Route off", and the Peach Beam was taken: the watch keeps what it saw)
  // v98: the T2 lock's states kept (T3's re-lock on the stream from here when the carry dies or is contradicted on T3)
  if (turn === 2) { FB14.snap2 = { states: FB14.states.slice().sort((x, y) => y.w * (y.lw || 1) - x.w * (x.lw || 1)).slice(0, FB14_SNAP).map(fbClone), M }; FB14.relock = null; FB14.relockTried = false; FB14.wide = false; }
  if (typeof fb14IdAll === 'function') fb14IdAll(turn);     // v271: lineage ids for the state records (fb14_dump.js)
  slog('fb14Lock', { turn, M, how, hyps: H.hy.length, n: H.n, fits: FB14.n0, states: FB14.states.length, best: Math.round(H.best), a: (H.a >>> 0).toString(16), ms: { check: Math.round(tL1 - tL0), build: Math.round(performance.now() - tL1) }, stream: res.stream ? res.stream.steps : undefined });
  FB14.decide = { t: performance.now(), turn };      // v91 (logs B, E, F): every lock ends in a plan or a logged "No edge" (fb14Frame's watchdog)
  { const s1 = fb14Step(); if (s1 && s1.fb14 === 1 && s1.fb14role === 'charge') { const c1l = RT().findIndex(x => x.fb14 === 1 && x.fb14role === 'lever'); if (c1l >= 0) { slog('fb14StepByLock', { from: routeStep, to: c1l }); setStep(c1l); } } }
  if (window.__fb14seeds) { fb14Truth('lock' + turn); if (how === 'fresh' && FB14.tLockCtx) fb14TruthLock(turn, fresh); FB14.tLockCtx = null; }
  fb14Show(); };
  FB14.lockPrep = null;
  if ((ins.length || pend.length) && !window.__fb14TailSync && typeof chgYield === 'function') fb14TailDefer(tail); else tail();
  return how;
}
/* The aura's split the rays cannot see: where a residue's frames have only faded or offscreen respawns (or none), the
 * counts of neighbouring residues trade with no change in the score, and the fit returns just one split (the end-to-end
 * render 1234abcd: '10110101201010201040' for the true '01110101021010201310'). The kernel lists every split of a fit
 * within the lock's tolerance (fb1alts); they are weighed by a star's chance to restart on a given frame (16 stars, 1/20
 * each: binomial) and the likeliest FB14_AV kept, each with its prior share. */
const FB14_COMBO_PRE = 9600;     // v327: buildFresh's combos sorted in part first (8 x FB14_COMBOS)
const FB14_AV = 48, FB14_BIN = [0.440, 0.371, 0.146, 0.036, 0.0061];
// each split weighed by its prior and by its score: exp((score - best) / (FB14_SIG x best)). The true fit scores within a
// few tenths of a percent of the best but not always inside 0.2% (render e2e 1234abcd: 7316 against 7354, the noise of
// one frame's respawns is ~200), so the lock keeps every fit within FB14_TOL (0.8%) and lets the score weigh them.
/* v258 (12-07 15:39 console, fp seed watch: the true split 21120000021010130110 and its sibling ...21111... - one aura draw a frame
 * later - fit T1's rays to 33.4 apart in the sibling's favour, 1.3 FB14_SIG: x3.6 on top of the binomial's x2.14, 7.6 in all; the two
 * differ only in the respawns of one residue class, and the sibling's window had no hole where the true one hit Mario at T4. The
 * kept e2e truth locks (71, exact pictures) put the true split up to 23 below its fit's best split, the render 1234abcd 38): within a
 * fit, a split's score against the fit's best split is the noise of a few respawns, not the seed-level evidence FB14_SIG is set for.
 * The fit's own score still weighs it at FB14_SIG; its splits against the fit's best at FB14_SIG_ALT x that. */
const FB14_SIG_ALT = 4;
/* v293 (console 12-13 15:27, log 9b38104f, with the seed watch; README v293): phase 2 T1-T4 run on the model from the watch matched every
 * frame (T1's Cloud Nine and its skip, the three missed Fire Breaths, the Jelly, the Charges) on the true aura split
 * 20001110202100201030 (by f mod 20), the same the whole fight. T1's two best fits listed it (fb1alts) 49th / 141st of 600 by score,
 * 6-10 under each fit's best split, but 180th-194th by the binomial prior x score: none of the FB14_AV kept had it, so no T1 state did
 * and no later joint had it as a candidate. Every T2-T4 state ran one draw off in two residues; by T4 the ones that fit the coin had
 * made up for it with attacks other than the Fire Breaths. The first lock now also takes its FB14_AVS_FITS best fits' FB14_AVS best
 * splits by score that the prior cut, each at the weight of the prior's FB14_AVS_REF-th combo (past the FB14_COMBOS cut); the coin
 * then picks. window.__fb14NoAvs: v292. */
const FB14_AVS_FITS = 4, FB14_AVS = 160, FB14_AVS_REF = 47;
function fbAuraVariants(h, best) {
  if (!window.__fbAvSlow) return fbAuraVariantsF(h, best);
  const sig = Math.max(1, FB14_SIG * best), sa = sig * (window.__fb14SigAlt != null ? window.__fb14SigAlt : FB14_SIG_ALT),
    L0 = (h.alts && h.alts.length ? h.alts.map((aura, i) => [aura, h.altSc[i]]) : [[h.aura, h.sc]]), top = Math.max(...L0.map(x => x[1])),
    L = L0.map(([aura, sc]) => ({ aura, w: aura.reduce((x, c) => x * (FB14_BIN[c] || 1e-4), 1) * Math.exp((top - best) / sig + (sc - top) / sa) }));     // (__fb14SigAlt: tests; 1 = v257)
  L.sort((x, y) => y.w - x.w); return L.slice(0, fb14K('av', FB14_AV));
}
/* v327 (the 08:55 replay: fbAuraVariants 70 ms of T1's 236 ms lock build, 231 ms of a 443 ms joint task - 600 splits a fit, each an object
 * and a reduce, all sorted for the best 48): the same weights (the same products in the same order, the same exp), then the best K of
 * the stable sort taken from the splits at or above the K-th weight, those in their order, sorted the same way: the same list.
 * window.__fbAvSlow: the v326 code */
function fbAuraVariantsF(h, best) {
  const sig = Math.max(1, FB14_SIG * best), sa = sig * (window.__fb14SigAlt != null ? window.__fb14SigAlt : FB14_SIG_ALT), K = fb14K('av', FB14_AV);
  const many = !!(h.alts && h.alts.length), A = many ? h.alts : [h.aura], n = A.length; let top = -Infinity;
  if (many) { for (let i = 0; i < n; i++) { const v = h.altSc[i]; top = Math.max(top, v); } } else top = Math.max(top, h.sc);     // (Math.max of every score, as before: NaN stays NaN)
  const W = new Float64Array(n);
  for (let i = 0; i < n; i++) { const aura = A[i], sc = many ? h.altSc[i] : h.sc; let p = 1; for (let j = 0; j < aura.length; j++) p = p * (FB14_BIN[aura[j]] || 1e-4); W[i] = p * Math.exp((top - best) / sig + (sc - top) / sa); }
  let thr = -Infinity;
  if (n > K) { const Z = W.slice().sort(); if (!Number.isFinite(Z[0]) || !Number.isFinite(Z[n - 1])) thr = null; else thr = Z[n - K]; }     // (a NaN / infinite weight: every split sorted, as before)
  const L = []; for (let i = 0; i < n; i++) if (thr === null || W[i] >= thr) L.push({ aura: A[i], w: W[i] });
  L.sort((x, y) => y.w - x.w); return L.length > K ? L.slice(0, K) : L;
}
/* The coin before the Charge (Mario's menu): from a hypothesis' seed at the rays' frame 0 the earlier coin draws follow
 * backwards, as chgQBack does on the Hallway, now with the aura's and the lightning's draws of each frame known from the
 * hypothesis: the coin before the first one (q) came 24 frames earlier after a value < 70, 48 after one >= 70, and only
 * one of the two fits the stream (both: stop there). The rays leave the aura's split between neighbouring frames and the
 * first coin's frame partly open (T2 render 9e3779b9: 1600 states within 0.2%, the true coin frame in a minority); the
 * shines of the menu before the Charge then tell them apart. Returns the shine frames from fromF on, and whether the
 * walk was consistent. */
/* v140 (e2e b2000001 T1: the true fit's walk stopped on its first coin, where a 24- and a 48-frame gap both fit the RNG
 * (about one coin in five): it kept no menu shines, the two the page saw counted against it ~700x each and the coin cut
 * it (1e-5 of the best) with 4056 fits to choose from; the carry then died on T2): every history the RNG allows, each on
 * an equal share (given both fit, either is as likely), up to FB14_BACK_BR of them (past that a walk stops as before) */
const FB14_BACK_BR = 8;
function fbBackShinesAll(sR0, F0, q, c, ph, fromF, maxN) {
  const back = (x, n) => { for (let i = 0; i < n; i++) x = Math.imul((x - 1) >>> 0, 0x6A76AE6D) >>> 0; return x; };
  const per = f => fbBolts(f, ph) + c[mod20(f)] + 1, MX = maxN || FB14_BACK_BR, out = []; let leaves = 1;
  const walk = (X, f, nc, isR0, sh, cf, w, k) => {
    for (; k < 40; k++) {
      const found = [];
      for (const gap of [24, 48]) {
        const f1 = nc - gap; if (f1 >= F0 || f1 < fromF) continue;
        let d = 1 + c[mod20(f1)] + 1; for (let g = f1 + 1; g < f; g++) d += per(g); if (!isR0) d += fbBolts(f, ph);
        const Y = back(X, d); fbRi(Y, 100); if ((FBV >= 70) === (gap === 48)) found.push([f1, Y, FBV]);
      }
      if (found.length === 2 && leaves < MX) { leaves++; for (const [f1, Y, v] of found) walk(Y, f1, f1, false, v >= 70 ? sh.concat([f1]) : sh.slice(), cf.concat([f1]), w / 2, k + 1); return; }
      if (found.length !== 1) { out.push({ sh, cf, ok: found.length === 2 || nc - 24 < fromF, end: f, w }); return; }
      const [f1, Y, v] = found[0]; f = f1; X = Y; nc = f1; isR0 = false; cf = cf.concat([f1]); if (v >= 70) sh = sh.concat([f1]);
    }
    out.push({ sh, cf, ok: true, end: null, w });
  };
  walk(sR0, F0, q, true, [], [], 1, 0);
  return out;
}
function fbBackShines(sR0, F0, q, c, ph, fromF) {
  const back = (x, n) => { for (let i = 0; i < n; i++) x = Math.imul((x - 1) >>> 0, 0x6A76AE6D) >>> 0; return x; };
  const per = f => fbBolts(f, ph) + c[mod20(f)] + 1;     // a menu frame's draws besides the coin
  let X = sR0, f = F0, nc = q, isR0 = true; const sh = [], cf = [];     // cf (v128): every coin frame found (fbbolt_live.js fbbPreLock)
  for (let k = 0; k < 40; k++) {
    let found = null, n = 0;
    for (const gap of [24, 48]) {
      const f1 = nc - gap; if (f1 >= F0 || f1 < fromF) continue;
      // draws from just before the coin on f1 to X: the coin, f1's aura and step, the frames between, and (X just
      // before a coin draw) that frame's bolts
      let d = 1 + c[mod20(f1)] + 1; for (let g = f1 + 1; g < f; g++) d += per(g); if (!isR0) d += fbBolts(f, ph);
      const Y = back(X, d); fbRi(Y, 100); if ((FBV >= 70) === (gap === 48)) { found = [f1, Y, FBV]; n++; }
    }
    if (n !== 1) return { sh, cf, ok: n === 2 || nc - 24 < fromF, end: f };     // end: the earliest frame whose coins are known
    f = found[0]; X = found[1]; nc = f; isR0 = false; cf.push(f); if (found[2] >= 70) sh.push(f);
  }
  return { sh, cf, ok: true, end: null };
}
/* a Charge's trigger with the tracker on (T2, T4): the carried states get that Charge's rays (their creations), so the
 * new lock can be checked against them; T3's Jelly and the partner confirms come in the same way */
function fb14Input(kind, Fc, turn, shifts, tRef, off) {
  fb14Sync();     // v327: a pending lock tail first
  if (FB14.rlJob && !FB14.rlJob.busy && typeof fb14RlFlush === 'function') fb14RlFlush();     // v326: a re-lock in the workers is finished here first (as the one-task re-lock was over before any input)
  if (kind !== 'chg') { FB14.inputs = (FB14.inputs || []).filter(x => !(x.kind === kind && x.turn === turn)).concat([{ kind, F: Fc, turn, shifts, t: tRef, off }]); }   // (replayed onto a lock that lands later)
  if (!FB14.on) return;
  const out = [];
  // v110: only the (state, shift) pairs the cap can keep are cloned (the cap keeps the likeliest by w x lw; 12000 states x 7
  // shifts were all cloned and keyed, then 72000 of them dropped)
  // (shifts that change nothing for a state make copies the cap merges: the threshold is lowered until the cap is full)
  // v178 (e2e a7000001 live: the box's onset and its end both read a frame late, the skip's k = 265 exact; the AI placed at the
  // absolute 469, the true state's (Cloud Nine +1, skip -1) pair capped out, T2's 94% beep on states without the truth): the skip
  // is placed on each state's own Cloud Nine frame + k (the box's two reads share their offset), its own spread narrower
  const skRel = kind === 'skip' && FB14_SKIP_REL && FB14.box && FB14.box.P != null ? Fc - FB14.box.P : null;
  if (skRel != null) shifts = FB14_SKSHIFTS_REL;
  const SH = shifts || [[0, 1]], MX = fb14K('maxc', FB14_MAXH); let vMin = 0, vs = null, K = MX;
  if (shifts && FB14.states.length * SH.length > MX) { vs = new Float64Array(FB14.states.length * SH.length); let i = 0; for (const S of FB14.states) { const v = S.w * (S.lw == null ? 1 : S.lw); for (let j = 0; j < SH.length; j++) vs[i++] = v * SH[j][1]; } vs = fbKth(vs, vs.length - MX); vMin = vs[vs.length - MX]; }
  // v203 (console 11-30 18:57: a 500 ms stall after T3's Do Nothing): a round that left the cap short (copies the cap merges) widened the
  // threshold and cloned everything again (up to 3 rounds of 12000-84000 clones); now each round adds only the pairs the last one did not
  // take, and the keys are computed once (fb14CapK merges without touching the states until the last round)
  let vPrev = Infinity; const kc = new Map(), kp = new Map();
  for (;;) { if (!shifts) out.length = 0;
  for (const S of FB14.states) for (let j = 0; j < SH.length; j++) { const d = SH[j][0], wd = SH[j][1];     // (v332: index loops)
    const vv = S.w * (S.lw == null ? 1 : S.lw) * wd; if (vMin > 0 && vv < vMin) continue; if (shifts && vv >= vPrev) continue;
    const F = (skRel != null && S.p1 != null ? S.p1 + skRel : Fc - S.l) + d; if (S.f > F + (kind === 'chg' ? 13 : kind === 'jelly' ? FB14_JELLY : kind === 'skip' ? FB14_SKIP.ai : 13)) continue;   // too late for this state (should not happen: the horizon trails the inputs)
    const T = shifts ? fbClone(S) : S; T.w = S.w * wd; if (kind === 'chg') T.mk = Fc + d;
    fbInputEv(T, kind, F, turn);
    if (shifts && !window.__fb14KeyWhole && !(kind === 'chg' && turn === 4)) { let P = kp.get(S); if (!P) kp.set(S, P = fb14KeyPre(S)); kc.set(T, fb14KeyFin(P, T.ev)); }     // v327: the copy's key from its state's (fb14KeyPre once a state)
    out.push(T);
  }
  if (window.__fb14seeds && kind === 'skip') { const v = T => T.w * (T.lw == null ? 1 : T.lw), tr = out.filter(T => fb14IsTrue(T)), trS = tr.filter(fb14IsTrueS), srt = out.map(v).sort((a, b) => b - a), rk = T => srt.findIndex(x => x <= v(T));     // (diagnostic: v178)
    slog('fb14TruthSkipIn', { out: out.length, skRel, tr: tr.length, trS: trS.length, rkS: trS.slice(0, 5).map(rk), p1S: trS.slice(0, 5).map(T => T.p1), p1T: [...new Set(tr.map(T => T.p1))].slice(0, 8), rkT: tr.slice(0, 200).map(rk).sort((a, b) => a - b).slice(0, 5) }); }
  if (!shifts) break; const capd = kind === 'chg' && turn === 4 ? fb14Cap(fb14WaveSplit(out)) : fb14CapK(out, kc);
  if (vMin > 0 && capd.length < MX && K < vs.length) { vPrev = vMin; K = Math.min(vs.length, 2 * K); if (K < vs.length) vs = fbKth(vs, vs.length - K); vMin = K >= vs.length ? 0 : vs[vs.length - K]; if (kind === 'chg' && turn === 4) { out.length = 0; vPrev = Infinity; } continue; }
  FB14.states = kind === 'chg' && turn === 4 ? capd : capd.map(([S, w]) => { S.w = w; return S; }); break; }
  slog('fb14Input', { kind, F: Fc, turn, states: FB14.states.length });
  if (window.__fb14seeds) fb14Truth('input-' + kind + turn);     // (diagnostic: v105)
}
/* v327 (fb14Input: 8 ms sorting 84000 weights for the one at the cap): the k-th smallest put at index k (quickselect, the array reordered),
 * the same value vs.sort() puts there; with a NaN in it (sorted last) the whole array is sorted, as before. Returns the array. */
function fbKth(A, k) {
  if (window.__fbKthSort || !(k >= 0 && k < A.length)) { A.sort(); return A; }
  for (let i = 0; i < A.length; i++) if (A[i] !== A[i]) { A.sort(); return A; }
  let lo = 0, hi = A.length - 1;
  while (hi > lo) { const m = (lo + hi) >> 1, a = A[lo], b = A[m], c = A[hi], p = a < b ? (b < c ? b : a < c ? c : a) : (a < c ? a : b < c ? c : b);
    let i = lo, j = hi; while (i <= j) { while (A[i] < p) i++; while (A[j] > p) j--; if (i <= j) { const t = A[i]; A[i] = A[j]; A[j] = t; i++; j--; } }
    if (k <= j) hi = j; else if (k >= i) lo = i; else break; }
  return A;
}
function fbInputEv(T, kind, F, turn) {
  if (kind === 'chg') { fbEv(T, { k: 'chg', f: F + 13 }); fbEv(T, { k: 'chg', f: F + 16 }); }
  else if (kind === 'jelly') fbEv(T, { k: 'jelly', f: F + FB14_JELLY });
  else if (kind === 'cn') { T.p1 = F; for (let i = 200; i < 210; i++) fbEv(T, { k: 'puff', f: F + i }); fbEv(T, { k: 'ai', f: F + FB14_AIAFTER.cn, turn }); }
  else if (kind === 'nothing') fbEv(T, { k: 'ai', f: F + FB14_AIAFTER.nothing, turn });
  else if (kind === 'skip') fbSkipEv(T, F, turn);
}
/* v101 (fb2_route/cn_skip.py, emulator, 3 seeds x 2 W x 3 three-chances patterns): an A on Cloud Nine's confirm P + k closes its
 * message ("てきのこうげきが はずれやすくなったぞ!", on screen from P + 255) for k in 255 .. 314, and Bowser's AI then draws on the
 * A's frame + 17 (else on P + 332: the message closes itself on + 315); no draw in between but the aura, bolts, coin and step, no
 * speech blip on the one A. So the skip moves the AI one frame per frame across a 60-frame window: a lever. */
const FB14_SKIP = { lo: 255, hi: 314, ai: 17, nat: 332 };
function fbSkipEv(T, F, turn) {
  // the window: the box's own onset once read (the same reading chain as the skip: a common offset cancels), else the state's P
  const B = FB14.box && FB14.box.P != null ? FB14.box.P : T.p1;
  if (B == null || F < B + FB14_SKIP.lo || F > B + FB14_SKIP.hi) return;      // before the box: ignored; after it closed: nothing to skip
  const i = T.ev.findIndex(e => e.k === 'ai' && e.turn === turn); if (i < 0) return;
  T.ev.splice(i, 1); fbEv(T, { k: 'ai', f: F + FB14_SKIP.ai, turn });
}
/* v87: the true state ranked 3000-7000 by prior and was cut after the x5 Do Nothing shifts: the cap keeps the likeliest by
 * prior and coin together (w x lw), FB14_MAXH 12000 */
/* v110 (fb0718 T2 / T3: fb14Input 230-330 ms on 12000 states, most of it this key as a long string): the same fields hashed
 * into one 53-bit number (two 32-bit FNV-1a lanes) */
function fb14Key(S) { return fb14KeyFin(fb14KeyPre(S), S.ev); }
// v327: the key in two parts - everything but the events (the same for a state's copies an input makes: fb14Input keeps it a state), then
// the events - the same mixes in the same order
/* v332 (fb14Input: 100 ms of its 300 for 12000 states here - the mix closure over a / b put them in a context): the same mixes in the same order
 * on local variables (fb14KeyPre0: v331's). window.__fb14KeyOld: v331's */
function fb14KeyPre(S) {
  if (window.__fb14KeyOld) return fb14KeyPre0(S);
  let a = 2166136261, b = 0x9747b28c, x;
  x = (S.s) | 0; a = Math.imul(a ^ x, 16777619); b = Math.imul(b ^ x, 0x5bd1e995); b ^= b >>> 13; x = (S.nc) | 0; a = Math.imul(a ^ x, 16777619); b = Math.imul(b ^ x, 0x5bd1e995); b ^= b >>> 13; x = (S.f) | 0; a = Math.imul(a ^ x, 16777619); b = Math.imul(b ^ x, 0x5bd1e995); b ^= b >>> 13; x = (S.l) | 0; a = Math.imul(a ^ x, 16777619); b = Math.imul(b ^ x, 0x5bd1e995); b ^= b >>> 13; x = (S.ph[0]) | 0; a = Math.imul(a ^ x, 16777619); b = Math.imul(b ^ x, 0x5bd1e995); b ^= b >>> 13; x = (S.ph[1]) | 0; a = Math.imul(a ^ x, 16777619); b = Math.imul(b ^ x, 0x5bd1e995); b ^= b >>> 13;
  const c = S.c; for (let i = 0; i < 20; i++) { x = (c[i] || 0) | 0; a = Math.imul(a ^ x, 16777619); b = Math.imul(b ^ x, 0x5bd1e995); b ^= b >>> 13; }
  x = (S.wv) | 0; a = Math.imul(a ^ x, 16777619); b = Math.imul(b ^ x, 0x5bd1e995); b ^= b >>> 13; x = (S.lv) | 0; a = Math.imul(a ^ x, 16777619); b = Math.imul(b ^ x, 0x5bd1e995); b ^= b >>> 13; x = (S.rg) | 0; a = Math.imul(a ^ x, 16777619); b = Math.imul(b ^ x, 0x5bd1e995); b ^= b >>> 13; x = (S.wb ? 1 : 0) | 0; a = Math.imul(a ^ x, 16777619); b = Math.imul(b ^ x, 0x5bd1e995); b ^= b >>> 13; x = (S.gd2 ? 7 : 0) | 0; a = Math.imul(a ^ x, 16777619); b = Math.imul(b ^ x, 0x5bd1e995); b ^= b >>> 13;
  for (const k in S.out) { x = (+k + 1000) | 0; a = Math.imul(a ^ x, 16777619); b = Math.imul(b ^ x, 0x5bd1e995); b ^= b >>> 13; const t = S.out[k].atk || ''; x = (t.length * 131 + (t.charCodeAt(0) || 0)) | 0; a = Math.imul(a ^ x, 16777619); b = Math.imul(b ^ x, 0x5bd1e995); b ^= b >>> 13; }
  x = (-7) | 0; a = Math.imul(a ^ x, 16777619); b = Math.imul(b ^ x, 0x5bd1e995); b ^= b >>> 13; const R = S.resp; for (let i = 0; i < 64; i++) if (R[i]) { x = (i * 256 + R[i]) | 0; a = Math.imul(a ^ x, 16777619); b = Math.imul(b ^ x, 0x5bd1e995); b ^= b >>> 13; }
  x = (-9) | 0; a = Math.imul(a ^ x, 16777619); b = Math.imul(b ^ x, 0x5bd1e995); b ^= b >>> 13; return [a, b];
}
function fb14KeyPre0(S) {
  let a = 2166136261, b = 0x9747b28c; const mix = x => { x |= 0; a = Math.imul(a ^ x, 16777619); b = Math.imul(b ^ x, 0x5bd1e995); b ^= b >>> 13; };
  mix(S.s); mix(S.nc); mix(S.f); mix(S.l); mix(S.ph[0]); mix(S.ph[1]); for (let i = 0; i < 20; i++) mix(S.c[i] || 0);
  mix(S.wv); mix(S.lv); mix(S.rg); mix(S.wb ? 1 : 0); mix(S.gd2 ? 7 : 0); for (const k in S.out) { mix(+k + 1000); const t = S.out[k].atk || ''; mix(t.length * 131 + (t.charCodeAt(0) || 0)); }
  mix(-7); const R = S.resp; for (let i = 0; i < 64; i++) if (R[i]) mix(i * 256 + R[i]);
  mix(-9); return [a, b];
}
function fb14KeyFin(P, ev) {
  let a = P[0], b = P[1]; for (const e of ev) { const x = (e.f * 64 + e.k.length * 4 + (e.k.charCodeAt(0) & 3)) | 0; a = Math.imul(a ^ x, 16777619); b = Math.imul(b ^ x, 0x5bd1e995); b ^= b >>> 13; }
  return (a >>> 0) * 2097152 + (b >>> 11);
}
function fb14Cap(L) {
  const by = new Map(); for (const S of L) { const k = fb14Key(S); const o = by.get(k); if (o) o.w += S.w; else by.set(k, S); }
  const A = [...by.values()].sort((x, y) => y.w * (y.lw || 1) - x.w * (x.lw || 1)); const MX = fb14K('maxc', FB14_MAXH); return A.length > MX ? A.slice(0, MX) : A;
}
// v203: fb14Cap without touching the states (the input's rounds add to the same list): [state, merged weight] pairs, the likeliest first;
// kc keeps each state's key across rounds
function fb14CapK(L, kc) {
  const by = new Map(); for (const S of L) { let k = kc.get(S); if (k === undefined) { k = fb14Key(S); kc.set(S, k); } const o = by.get(k); if (o) o[1] += S.w; else by.set(k, [S, S.w]); }
  const A = [...by.values()].sort((x, y) => y[1] * (y[0].lw || 1) - x[1] * (x[0].lw || 1)); const MX = fb14K('maxc', FB14_MAXH); return A.length > MX ? A.slice(0, MX) : A;
}
/* v87: T4's wave in its second particle order (FB14_WAVE_POST_B): each state not yet split becomes both */
function fb14WaveSplit(L) {
  const out = [];
  for (const S of L) { if (S.wb != null) { out.push(S); continue; } const B = fbClone(S); S.wb = 0; S.w *= 1 - FB14_WAVEB_P; B.wb = 1; B.w *= FB14_WAVEB_P; out.push(S, B); }
  return out;
}
/* v87 (e2e 1234abcd / 9e3779b9): the T2 full search took 4-9 s and landed after the Do Nothing confirm. With the seed carried
 * the T2 / T4 Charge is searched on the carried stream instead (charge_live.js chgSearch opts.cands, as T6): every carried
 * state at each Charge frame FB14_CHGD gives the seed before A's base-angle draw (14-22 distinct seeds in the runs). The
 * Charge's input is held meanwhile (fb14Held), so the states have not run past it when the narrowed lock lands. */
// v153: a hit since the last fresh lock (the carry is not narrowed on, nor its stream searched: the full search, ~3 s, is sooner)
// v156 (console 11-26 09:50: T2's stream lock off T1's doubtful one, ruled out by the coin within a second: "No edge" to the end of T2; T4 then
// streamed again off a history seed at 1.62x and planned 84% on it): a carry the coin has ruled out (fb14CarryGone / all out) counts as a hit
const FB14_HIT_NARROW = 4000;     // v280: the most carried candidates narrowed on after a hit (T2 / T6 reads: 55-1775 in 0.4-1.5 s)
const fb14AfterHitFull = () => typeof FB14 !== 'undefined' && ((FB14.hitT != null && FB14.hitT > (FB14.freshT || 0)) || (FB14.lostT != null && FB14.lostT > (FB14.freshT || 0)));
function fb14ChgCands() {
  fb14Sync();     // v327: a pending lock tail first
  const pc = FB14.pendChg; if (!pc || !FB14.on || !FB14.states.length || typeof CHG === 'undefined') return null;
  // v148 (the runner: "we can't afford to wait 15-20 seconds"): after a hit with no fresh lock since, the carry is not narrowed on (the
  // narrowed read only matches the carry, which v147 then holds for the whole fit list anyway): the full search starts at once
  // v280 (console 12-13 09:48 T4 after T3's KO: skipped, the history window missed in 5.6 s and the full search locked 41813e6a 13.7 s after the
  // rays, while 149 carried states held that seed - the hit is modelled since v129): after a hit (not a carry the coin ruled out) the carry is
  // narrowed on when it gives at most FB14_HIT_NARROW candidates; a miss goes on to the history window and the full search as before
  const hitOnly = fb14AfterHitFull() && FB14.hitT != null && FB14.hitT > (FB14.freshT || 0) && !(FB14.lostT != null && FB14.lostT > (FB14.freshT || 0)) && !window.__fb14NoHitNarrow;
  if (fb14AfterHitFull() && !hitOnly) { slog('fb14NarrowSkipped', { turn: pc.turn, why: FB14.hitT != null && FB14.hitT > (FB14.freshT || 0) ? 'hit since the last fresh lock' : 'the carry was ruled out since the last fresh lock' }); FB14.holdRefine = { turn: pc.turn, t: performance.now() }; return null; }
  const dmap = new Map(), ds = FB14_CHGD.map(x => x[0]).sort((a, b) => a - b), P = FB14.pre, tc = performance.now();
  if (P && P.M === pc.M && P.ref === FB14.states && P.n === FB14.states.length) {      // v92: built during the burst
    while (P.i < P.n) { const S = P.ref[P.i], B = fbClone(S), nd = P.ds.length;       // (the rest of it, if the burst was short)
      for (let k = 0; k < nd; k++) { const m = pc.M + P.ds[k] - S.l; if (B.f > m + 13) continue; fbRun(B, m + 13); let x = B.s; for (let j = fbBolts(m + 13, B.ph); j; j--) x = fbRi(x, 359); P.xs[P.i * nd + k] = x >>> 0; P.ok[P.i * nd + k] = 1; }
      P.i++; }
    for (let i = 0, nd = P.ds.length; i < P.n * nd; i++) if (P.ok[i]) { const x = P.xs[i]; let st = dmap.get(x); if (!st) dmap.set(x, st = new Set()); st.add(P.ds[i % nd]); }
    if (hitOnly && dmap.size > FB14_HIT_NARROW) { slog('fb14NarrowSkipped', { turn: pc.turn, why: 'hit since the last fresh lock', cands: dmap.size }); FB14.holdRefine = { turn: pc.turn, t: performance.now() }; return null; }
    CHG.narrow14 = { M: pc.M, turn: pc.turn, done: false, n: dmap.size, dmap, pre: P, hit: hitOnly || undefined };
    slog('fb14ChgCands', { M: pc.M, turn: pc.turn, states: FB14.states.length, cands: dmap.size, pre: { ms: Math.round(P.ms), wall: P.wall != null ? P.wall : null, here: Math.round(performance.now() - tc) } });
    return dmap.size ? [...dmap.keys()] : null;
  }
  for (const S of FB14.states) {
    const B = fbClone(S);       // (no Charge in the state yet: one stream for every shift)
    for (const d of ds) { const m = pc.M + d - S.l; if (B.f > m + 13) continue; fbRun(B, m + 13); let x = B.s; for (let i = fbBolts(m + 13, B.ph); i; i--) x = fbRi(x, 359); x >>>= 0; let st = dmap.get(x); if (!st) dmap.set(x, st = new Set()); st.add(d); }
  }
  if (hitOnly && dmap.size > FB14_HIT_NARROW) { slog('fb14NarrowSkipped', { turn: pc.turn, why: 'hit since the last fresh lock', cands: dmap.size }); FB14.holdRefine = { turn: pc.turn, t: performance.now() }; return null; }
  CHG.narrow14 = { M: pc.M, turn: pc.turn, done: false, n: dmap.size, dmap, hit: hitOnly || undefined };
  slog('fb14ChgCands', { M: pc.M, turn: pc.turn, states: FB14.states.length, cands: dmap.size, hit: hitOnly || undefined });
  return dmap.size ? [...dmap.keys()] : null;
}
/* v89: the stream prior. Every Final Bowser Charge lock of this attempt (T1's, a carried one, a stream one) is kept as the
 * seed its rays start from (FB14.stream); a later Charge of the same attempt draws its rays FBS_LO..FBS_HI LCG steps after it
 * on one RNG stream (console 2026-11-09: T1 -> T2 2369 and 2376; a turn draws 1100-1250 per 100 frames, the T1 -> T2
 * stretch with Bowser's hit, Cloud Nine and the menus 2300-2500; FBS_HI leaves room for T1 -> T4 when T2 / T3 were not
 * read). So when the carry is gone (Bowser's hit is not modelled) or there is none, that window is searched first, on its
 * own threshold (FBS_RATIO, measured on wrong windows: README v89), before the full search. Kept across fb14CarryGone, reset
 * with the attempt (fb14Reset) and after FBS_MAXMS. */
const FBS_LATE_Q = 1.5, FBS_LO = 500, FBS_HI = 9000, FBS_RATIO = 1.5, FBS_MIN = 3000, FBS_MAXMS = 8 * 60000;
/* v91 (logs 032af46e / a53781d5 / 28b4ae32 / 8576a774): the console streams between Charges ran 77-89 LCG steps a second
 * (2442 / 2443 steps in 31.5 s, T1 -> T2 with a death and the Life Shroom; 7409 in 83.7 s across a retry; 3745 T2 -> T4).
 * The window reaches FBS_PERS steps a second since the kept lock (x 1.3, + 2500 for a turn's draws and Bowser's hit
 * path), never under FBS_HI, at most FBS_HIMAX (beyond it, ~3.5 min, no window: the full search) */
const FBS_PERS = 100, FBS_HIMAX = 40000;     /* v187 (console 11-29 14:39: Phase 1 -> Phase 2 T1 was 23480 steps in 246 s, the window 34480: past 30000, none; T1 no lock) */
function fbStreamHi(S, now) { S = S || FB14.stream; if (!S) return FBS_HI; const sec = Math.max(0, ((now != null ? now : performance.now()) - S.t) / 1000); return Math.max(FBS_HI, Math.round(1.3 * FBS_PERS * sec + 2500)); }
const FBS_P1KEY = 'tot-p1-stream';
// v202: no kept lock (a reload between Phase 1 and Phase 2): Phase 1's seed from localStorage, while it is within FBS_MAXMS
function fbStreamRestore() { if (FB14.stream || (typeof CHG === 'object' && CHG.replay)) return; try { const o = JSON.parse(localStorage.getItem(FBS_P1KEY) || 'null'); if (!o || o.seed == null || !(o.wall > 0)) return; const age = Date.now() - o.wall; if (age < 0 || age > FBS_MAXMS) return; const tt = performance.now() - age; FB14.stream = { seed: o.seed >>> 0, t: tt, tt, how: 'p1', n: 1, restored: true }; slog('fbStreamRestored', { seed: (o.seed >>> 0).toString(16).padStart(8, '0'), ageS: Math.round(age / 1000) }); } catch (e) {} }
function fbStreamWin(now) { fbStreamRestore(); const S = FB14.stream; if (!S) return null; const hi = fbStreamHi(S, now); if (performance.now() - S.t > FBS_MAXMS || hi > FBS_HIMAX) return null; return Object.assign({}, S, { hi }); }
function fbStreamNote(seed, how, proven) {
  const prev = FB14.stream || FB14.weak, tt = CHG.trig && CHG.trig.t != null ? CHG.trig.t : performance.now();
  // v119: a gap to the previous kept seed (or a weak one) goes into the history when this lock does not rest on that window
  // alone (a fresh lock, or a window lock that also clears the full lock ratio)
  if (prev && prev.tt != null && (how === 'fresh' || how === 'carried' || proven)) { const k = fbStreamSteps(seed, Object.assign({}, prev, { hi: FBS_HIMAX })); if (k > 0) fbHistAdd(k, (tt - prev.tt) / 1000, how); }
  FB14.stream = { seed: seed >>> 0, t: performance.now(), tt, how, n: ((FB14.stream && FB14.stream.n) || 0) + 1 };
  if (how === 'p1' && !CHG.replay) { try { localStorage.setItem(FBS_P1KEY, JSON.stringify({ seed: seed >>> 0, wall: Math.round(Date.now() - (performance.now() - tt)) })); } catch (e) {} }     // v202: Phase 1's seed survives a reload (fbStreamRestore)
  FB14.weak = null;     // v118: a lock replaces a weak stream
  slog('fbStreamNote', { seed: (seed >>> 0).toString(16).padStart(8, '0'), how });
}
/* v118 (console 6b0ea0f2, practice from a save: T1 and T2 no-locked, T4 locked 3ecf87c7): T2's seed 92e644c9 is 2818 steps
 * before T4's on one stream (5949, 2.50x the best other of 12000 seeds there) and T1's 380824d5 1212 before T2's: T1's own
 * no-lock had it as its best (3313, 1.5x on its third placement), T2's initial rays were too faint for stage 1 (A 414 / B 263
 * under the K-th 518 / 567). A Final Bowser no-lock whose best placement read FBW_RATIO+ (and CHG_MIN) is kept as a weak
 * stream (FB14.weak); the next Charge with no kept lock searches its window first (as placed, then one frame early) and
 * locks there only on FBS_MIN and the full lock ratio CHG_RATIO (wrong windows: README v118). Such a lock proves the
 * no-lock's best too (two reads on one stream). Cleared with the attempt (fb14Reset) and by any lock (fbStreamNote). */
const FBW_RATIO = 1.3;
function fbWeakNote(b) {
  if (!b || !(b.score >= CHG_MIN) || !(b.ratio >= FBW_RATIO)) return;
  FB14.weak = { seed: parseInt(b.seed, 16) >>> 0, t: performance.now(), tt: CHG.trig && CHG.trig.t != null ? CHG.trig.t : performance.now(), how: 'weak', ratio: b.ratio, score: b.score, alt: b.alt };
  slog('fbWeakNote', { seed: b.seed, score: b.score, ratio: b.ratio, alt: b.alt });
}
function fbWeakWin(now) { const S = FB14.weak; if (!S) return null; const hi = fbStreamHi(S, now); if (performance.now() - S.t > FBS_MAXMS || hi > FBS_HIMAX) return null; return Object.assign({}, S, { hi }); }
function fbStreamOk() { const S = FB14.stream; return !!S && performance.now() - S.t < FBS_MAXMS; }
/* the window's seeds (before A's base-angle draw) after the kept lock */
function fbStreamCands(S) { S = S || FB14.stream; const out = new Array((S.hi || FBS_HI) - FBS_LO); let x = chgFwd(S.seed, FBS_LO); for (let i = 0; i < out.length; i++) { out[i] = x; x = (Math.imul(x, 0x5D588B65) + 1) >>> 0; } return out; }
/* v119: the gap history. Between two Final Bowser Charges of one attempt the RNG runs FBH_RATE LCG steps a second (one draw
 * a frame) plus a fixed amount for what happened in between: of 81 console gaps (logs Nov 9-15, trigger to trigger), 33 are
 * 56.9 x seconds + 98..138 and 30 + 634..676 (Bowser's turn kinds), the rest + 1153..1174 and single ones. FBH_BUILT holds those
 * gaps ([steps, seconds], numbers only); each new proven gap of this browser is added to localStorage 'tot-fbgaps' (FBH_KEEP
 * newest). Before the wide window a kept stream (or a weak one) is searched on the history's window only: every offset seen
 * (gaps up to FBH_MAXS s and 1.5x this one's seconds) at FBH_RATE x seconds, FBH_PAD steps either side, merged, at most
 * FBH_MAXC seeds. Each one is fully scored (the wide window ranks 8500 seeds by their faint initial rays and scores 300), so a
 * faint Charge on a known gap still locks; it locks only on FBS_MIN and its own ratio (FBH_RATIO for a kept lock, CHG_RATIO
 * for a weak one: wrong windows, README v119). A gap off the history is left to the wide window as before. */
const FBH_RATE = 56.9, FBH_PAD = 40, FBH_PADS = 0.6, FBH_MAXC = 1200, FBH_MAXS = 300,     /* v187: Phase 1 -> Phase 2 gaps (230-246 s) count */ FBH_KEEP = 300, FBH_RATIO = 1.5, FBH_KEY = 'tot-fbgaps';
const FBH_BUILT = [[22381,230.4],[23480,246.02],[1212,19.12],[1221,19.34],[1243,19.8],[1250,19.77],[1269,20.58],[1274,20.08],[1275,20.35],[1287,20.67],[1290,20.41],[1294,20.65],[1297,20.62],[1320,20.92],[1325,21.18],[1334,21.23],[1340,21.3],[1342,21.42],[1365,21.86],[1372,21.77],[1381,22],[1635,26.67],[1665,27.09],[1667,27.17],[1677,27.33],[1709,27.65],[1728,27.95],[1772,28.87],[1815,29.63],[1821,30.05],[1828,29.96],[1882,30.82],[1892,31.06],[1926,31.62],[2004,33.2],[2341,29.78],[2370,30.17],[2370,30.28],[2382,30.66],[2430,31.25],[2442,31.55],[2443,31.53],[2570,34],[2613,34.62],[2657,35.36],[2674,35.67],[2717,36.33],[2747,37.12],[2784,37.63],[2838,38.67],[2846,38.35],[2857,38.93],[2860,38.86],[2868,39.18],[2898,39.05],[2923,40.05],[2931,40.17],[2962,40.62],[2974,40.83],[2979,40.77],[3014,41.52],[3033,41.9],[3147,43.9],[3315,46.76],[3745,54.67],[3809,46.67],[3919,48.25],[4020,50.01],[5130,52.63],[7375,89.98],[7409,83.65],[8106,97.37],[9855,127.2],[12807,126.58],[14437,193.82],[14444,73.17],[15516,212.92],[15877,207.79],[21533,198.6],[21792,238.8],[26689,266.15],[28518,441.98],[30074,300.08]];
function fbHistLoad() { try { const a = JSON.parse(localStorage.getItem(FBH_KEY) || '[]'); return Array.isArray(a) ? a.filter(x => Array.isArray(x) && x[0] > 0 && x[1] > 0) : []; } catch (e) { return []; } }
function fbHistAll() { return FBH_BUILT.concat(fbHistLoad()); }
/* a proven gap (steps, seconds trigger to trigger) into the browser's history; how: what proved it (logged) */
function fbHistAdd(steps, sec, how) {
  if (!(steps > 0) || !(sec > 0) || CHG.replay) return;
  const a = fbHistLoad(); a.push([steps, +sec.toFixed(2), Math.round(Date.now() / 1000)]); while (a.length > FBH_KEEP) a.shift();
  try { localStorage.setItem(FBH_KEY, JSON.stringify(a)); } catch (e) {}
  slog('fbHistAdd', { steps, sec: +sec.toFixed(2), off: Math.round(steps - FBH_RATE * sec), how, n: a.length });
}
/* the history's window for a Charge sec seconds after the kept seed's trigger: { cands, ranges, n } or null. H: the gaps
 * to use (tests: leave one out), else the built-in and this browser's */
function fbHistCands(S, sec, H) {
  if (!S || !(sec > 0)) return null;
  const lim = Math.max(30, 1.5 * sec), G = (H || fbHistAll()).filter(x => x[1] <= Math.min(FBH_MAXS, lim)), offs = G.map(x => x[0] - FBH_RATE * x[1]),
    sc = Math.max(5, 0.1 * sec), wOf = G.map(x => Math.exp(-Math.abs(x[1] - sec) / sc));     /* v199: a gap's weight by how close its length is to this one's */
  if (!offs.length) return null;
  const pad = Math.max(FBH_PAD, Math.round(FBH_PADS * sec)), c = FBH_RATE * sec, iv = offs.map((o, i) => [Math.max(FBS_LO, Math.round(c + o - pad)), Math.round(c + o + pad), wOf[i]])     /* v195: the pad grows with the gap (11-29 14:39 Phase 1 -> Phase 2: 52 steps past a 40 pad at 227 s) */.filter(r => r[1] > r[0]).sort((a, b) => a[0] - b[0]), R = [];
  for (const r of iv) { const L = R[R.length - 1]; if (L && r[0] <= L[1] + 1) { L[1] = Math.max(L[1], r[1]); L[2] += r[2]; } else R.push([r[0], r[1], r[2]]); }
  // too wide: the ranges with the most weight behind them first (v199, console 11-30 18:57 T1: the count alone dropped the
  // Phase 1 -> Phase 2 range, two 230-246 s gaps, for ranges of many short gaps; the lock came 9 s after the Charge)
  let keep = R, tot = R.reduce((t, r) => t + r[1] - r[0] + 1, 0);
  if (tot > FBH_MAXC) { keep = []; tot = 0; for (const r of R.slice().sort((a, b) => b[2] - a[2])) { if (tot + r[1] - r[0] + 1 > FBH_MAXC) continue; keep.push(r); tot += r[1] - r[0] + 1; } keep.sort((a, b) => a[0] - b[0]); }
  if (!keep.length) return null;
  const cands = []; for (const [lo, hi] of keep) { let x = chgFwd(S.seed, lo); for (let i = lo; i <= hi; i++) { cands.push(x); x = (Math.imul(x, 0x5D588B65) + 1) >>> 0; } }
  return { cands, ranges: keep.map(r => [r[0], r[1]]), n: offs.length, sec: +sec.toFixed(2) };
}
/* LCG steps from the kept lock to seed (within FBS_HI + 48), or -1 */
function fbStreamSteps(seed, S) { S = S || FB14.stream; if (!S) return -1; let x = S.seed >>> 0; const t = seed >>> 0; for (let i = 0, n = Math.max(S.hi || 0, FBS_HI, FBS_HIMAX) + 48; i <= n; i++) { if (x === t) return i; x = (Math.imul(x, 0x5D588B65) + 1) >>> 0; } return -1; }
/* v87: hold the pending Charge's input while its narrowed search may still lock on the carried stream */
function fb14Held() {
  const pc = FB14.pendChg; if (!pc || !FB14.on || typeof CHG === 'undefined' || typeof chgP !== 'function' || chgP().id !== 'fb1') return false;
  const N = CHG.narrow14;
  if (!N || N.M !== pc.M) return CHG.state === 'maps';
  if (!N.done) return CHG.state === 'maps' || CHG.state === 'search';
  return !!(N.ok && !N.used && (CHG.state === 'search' || FB14.refining || FB14.prepBusy));
}
/* v87 (tests only: window.__fb14seeds = { off, s: [true seeds], ... }): whether the game's state is among the states */
function fb14IsTrue(S) { const T = window.__fb14seeds; if (!T) return false; const i = S.f + S.l - T.off; return i >= 0 && i < T.s.length && (S.s >>> 0) === (T.s[i] >>> 0); }
// v104 (diagnostic): the seed alone on one frame is shared by many states (1095 of the carried states at once in the e2e: the
// same seed with another coin timer or lightning phase; the seed only counts the draws): a state is the truth when a copy of
// it meets the true seed on every frame of the next 90 (as far as the trace reaches)
function fb14TruthScore(S, dd) { const T = window.__fb14seeds, C = fbClone(S); let n = 0, m = 0, first = null;
  while (C.f < S.f + 90) { const i = C.f + C.l - T.off + (dd || 0); if (i < 0 || i >= T.s.length) break; n++; if ((C.s >>> 0) === (T.s[i] >>> 0)) m++; else if (first == null) first = C.f - S.f; fbStep(C); } return { r: n ? m / n : 0, n, first, dd: dd || 0 }; }
function fb14TruthTop(L) { const sc = (L.length > 1500 ? L.slice(0, 1500) : L).map(S => [fb14TruthScore(S, 0), S]).sort((a, b) => b[0].r - a[0].r); return sc.slice(0, 3).map(([x, S]) => [+x.r.toFixed(2), x.first, x.dd, S.l, S.p1, +(S.w * (S.lw || 1)).toExponential(1)]); }
function fb14IsTrueS(S) { if (!fb14IsTrue(S)) return false; const T = window.__fb14seeds, C = fbClone(S);
  while (C.f < S.f + 90) { fbStep(C); const i = C.f + C.l - T.off; if (i >= T.s.length) break; if ((C.s >>> 0) !== (T.s[i] >>> 0)) return false; } return true; }
// v102 (tests only): a fresh lock restarts the clock on its own turn's Mario confirm; the truth offset follows (the harness's
// zt: each turn's confirm on the page's time and its global step). v101's trace kept T1's offset after a hit: "no true state"
function fb14TruthZero(t0) { const T = window.__fb14seeds; if (!T || !T.zt || !T.zt.length) return; let b = null; for (const z of T.zt) if (!b || Math.abs(z[0] - t0) < Math.abs(b[0] - t0)) b = z; if (Math.abs(b[0] - t0) > 3000) return; T.off = -b[1]; slog('fb14TruthZero', { off: T.off, dtMs: Math.round(b[0] - t0) }); }
// v147 (diagnostic, tests only): when the strictly true states die out between two checkpoints, the last one kept is run on against
// the true seeds: the first frame it leaves them and its events around there (fb14TruthLost)
function fb14TruthLost(at) { const T = window.__fb14seeds, K = FB14.tTrue; if (!K) return; FB14.tTrue = null; const C = fbClone(K.S); let first = null;
  for (let k = 0; k < 6000; k++) { const i = C.f + C.l - T.off; if (i < 0 || i >= T.s.length) break; if ((C.s >>> 0) !== (T.s[i] >>> 0)) { first = C.f; break; } fbStep(C); }
  slog('fb14TruthLost', { at, from: K.at, f0: K.S.f, first, out: JSON.stringify(C.out).slice(0, 300), shroom: C.shroom, rv: C.rv, gd: C.gd, ev: first == null ? null : K.S.ev.concat(C.ev).filter(e => Math.abs(e.f - first) < 400).map(e => e.k + '@' + e.f + (e.turn ? '/t' + e.turn : '')).filter((x, j, a) => a.indexOf(x) === j).slice(0, 30) }); }
// v178 (diagnostic): the true state kept at Cloud Nine's confirm, replayed with the skip at each k once the trace holds the skip
function fb14TruthSkipCheck() { const K = FB14.tCn; if (!K || !window.__fb14seeds) return null; const rows = [];
  for (let k = FB14_SKIP.lo - 5; k <= FB14_SKIP.hi + 5; k++) { const C = fbClone(K); fbSkipEv(C, C.p1 + k, 1); while (C.f < C.p1 + k - 3) fbStep(C); const x = fb14TruthScore(C, 0); if (x.r > 0.98 || rows.length < 3) rows.push([k, +x.r.toFixed(3), x.first]); }
  const best = rows.filter(r => r[1] > 0.98).map(r => r[0]), none = (() => { const C = fbClone(K); while (C.f < (FB14.sk || C.p1 + 265) - 3) fbStep(C); return fb14TruthScore(C, 0); })();
  let far = null; if (best.length) { const C = fbClone(K); fbSkipEv(C, C.p1 + best[0], 1); const T = window.__fb14seeds; let bad = null;
    const runs = []; let evb = null; for (;;) { const i = C.f + C.l - T.off; if (i < 0 || i >= T.s.length) break; const okF = (C.s >>> 0) === (T.s[i] >>> 0); if (!okF) { if (bad == null) { bad = C.f; evb = C.ev.filter(e => Math.abs(e.f - bad) < 120).map(e => e.k + '@' + e.f).slice(0, 30); } const r = runs[runs.length - 1]; if (r && r[1] === C.f - 1) r[1] = C.f; else if (runs.length < 40) runs.push([C.f, C.f]); } fbStep(C); }
    far = { bad, end: C.f, runs, ev: evb, out: JSON.stringify(C.out).slice(0, 200), gd: C.gd }; }
  let mOk = null; if (best.length) { mOk = []; const T = window.__fb14seeds; for (let M = 745; M <= 765; M++) { const C = fbClone(K); fbSkipEv(C, C.p1 + best[0], 1); fbInputEv(C, 'chg', M, 2); let n = 0, m = 0; while (true) { const i = C.f + C.l - T.off; if (i < 0 || i >= T.s.length) break; if (C.f > 740) { n++; if ((C.s >>> 0) === (T.s[i] >>> 0)) m++; } fbStep(C); } mOk.push([M, n ? +(m / n).toFixed(3) : null]); } mOk = mOk.filter(x => x[1] > 0.5); }
  const out = { mOk, far, p1: K.p1, f: K.f, kOk: best.slice(0, 12), noSkip: [+none.r.toFixed(3), none.first], box: FB14.box ? FB14.box.P : null, sk: FB14.sk }; slog('fb14TruthSkipCheck', out); return out; }
function fb14Truth(at) { if (!window.__fb14seeds) return; if (at === 'input-cn1') { const c = FB14.states.filter(fb14IsTrue).slice(0, 50).find(fb14IsTrueS); if (c) FB14.tCn = fbClone(c); } { const sT = FB14.states.filter(fb14IsTrue).slice(0, 50).find(fb14IsTrueS);     /* v150: the seed-matching ones only (the full find ran 12000 x 90 frames, slowing the e2e's page) */ if (sT) FB14.tTrue = { S: fbClone(sT), at }; else fb14TruthLost(at); }
  const L = FB14.states, n = L.filter(fb14IsTrue).length; let tot = 0, tw = 0; for (const S of L) { const v = S.w * (S.lw || 1); tot += v; if (fb14IsTrue(S)) tw += v; } slog('fb14Truth', { at, states: L.length, trueStates: n, strict: L.filter(fb14IsTrueS).length, trueShare: tot ? +(tw / tot).toFixed(4) : 0 }); fb14TruthPh(at); }
/* ---- the coin: shines (clock frame of the draw) and the stretches the coin was watched ---- */
// the coin is kept in page time (ms) and read on the clock when the states are weighed: a lock re-anchors the clock, and
// the shines of the menu the lock was searched in still count
function fb14Tap(t) { FB14.taps.push(t); if (FB14.taps.length > 400) FB14.taps.shift(); }
/* v91 (logs 032af46e / a53781d5 / 28b4ae32, clips 18-42-33 / 18-44-28 / 18-51-42): the runner retried phase 2 three times
 * and the page never saw a new attempt (FB14_NEWATTEMPT counts 120 s between Charges; these were 74-84 s apart): the old
 * attempt's T1 confirm time (pT), its hit (FB14.hit) and its clock stayed, so the next T1 Cloud Nine was never read
 * (pT[1] set), every plan said "hit" without a log line, and a T1 Charge was taken as T2 / T4. In the fight the bar is
 * never gone longer than ~25 s (Bowser's turn with a Life Shroom revive, the Peach Beam); between attempts it was gone
 * 44-75 s. The bar coming back after FB14_GAPNEW on a Final Bowser step = a new attempt: the route goes to T1's Charge
 * (the reader arms with the T1 profile) and the attempt's state is dropped (the RNG stream is kept: it runs on). */
const FB14_GAPNEW = 35000; let fb14BarGone = 0;
function fb14GapCheck(t, present) {
  if (!present) { if (!fb14BarGone) fb14BarGone = t; return; }
  const g = fb14BarGone ? t - fb14BarGone : 0; fb14BarGone = 0;
  fb14GapNew(g, 'bar gone');
}
function fb14GapNew(g, why) {
  if (g < FB14_GAPNEW || !isRoute()) return false;
  const s = RT()[routeStep], c1 = RT().findIndex(x => x.fb14 === 1 && x.fb14role === 'charge');
  if (!s || c1 < 0 || !(s.fb14 || s.fb5 || s.turn === 'fb2_pb' || s.turn === 'fb2_k')) return false;
  if (!(FB14.lastBurst || FB14.t0 != null || FB14.stream)) return false;      // nothing of a Final Bowser attempt yet
  if (routeStep === c1 && !FB14.on && FB14.t0 == null && !FB14.lastBurst) return false;
  slog('fb14NewAttempt', { from: routeStep, why, gapMs: Math.round(g) }); fb14Reset('new attempt'); setStep(c1);
  if (typeof CHG !== 'undefined' && !['search', 'maps', 'armed', 'capture', 'idle'].includes(CHG.state)) chgReset();
  return true;
}
/* v265 (console 12-12 12:34, Ultra Boots, phase 1 not followed by the page: the Star Beam's flash 0.25-1 s after its menu closed read as Phase 2
 * T1's Super Charge on T1's Charge step, the route moved to Cloud Nine's with a T1 burst kept; the phase change then hid the status bar 45.4 s,
 * but the coin box - fb14GapCheck's "bar" - was seen inside it, so no new attempt: the real T1 Super Charge's menu hide was taken for Cloud
 * Nine's confirm (fb14CloudNineByBar) and its burst for T2's Charge - T1's lock read as T2's, no Cloud Nine skip beep, "T2" beeps during
 * Bowser's T1 turn, T2's own Charge "the same turn"): the status bar's own break (fbp1_live.js fbBarBreak, every route, v263) of FB14_GAPNEW or
 * more is a new attempt too. It comes on the bar's next hide - the Charge menu's, before its burst - so that burst is T1's.
 * window.__fb14NoBrkNew: the coin box only, as v264 */
function fb14BreakNew(back, gapMs) { if (window.__fb14NoBrkNew) return false; return fb14GapNew(gapMs, 'status-bar break'); }
/* v110 (gg): a burst that moved the route from a lever step and is then judged no Charge (charge_live.js chargeFalseTrigger) moves
 * it back, with the last burst as it was */
const FB14_NEWATTEMPT1 = 60000, FB14_JELLY_MS = 3000;
function fb14FalseBurst() {
  const B = FB14.burstMove; FB14.burstMove = null; if (!B || routeStep !== B.to || performance.now() - B.t > 3000) return;
  slog('fb14BurstRolledBack', { from: B.to, to: B.from }); FB14.lastBurst = B.lb || null; FB14.trigTurn = null; FB14.trigStep = null; setStep(B.from);
}
function fb14T3Hides(t, present) {
  const s = isRoute() && RT()[routeStep]; if (!s || s.fb14 !== 3 || s.fb14role !== 'lever') { FB14.t3h = null; return; }
  const H = FB14.t3h && FB14.t3h.step === routeStep ? FB14.t3h : (FB14.t3h = { step: routeStep, t0: t, up: present, hide: null });
  if (H.up && !present && H.hide == null && t - H.t0 >= 3000) H.hide = t; H.up = present;
}
/* v110 (cc): the T5 step (Peach Beam, nothing to time). The T6 reader is not armed on it (no chg: chgProfNow gives none; the
 * v109 base-70 guard stays). The route goes on to T6 once the bar, after a hide at least FB14_T5_HIDE ms into the step (the Peach
 * Beam's confirm: the bar stays up from T4's confirm through Bowser's T4 turn into the Peach Beam menu, 16 s in fb0731), has
 * been back for FB14_T5_BACK frames (Bowser's T5 turn after the beam, then the T6 menu). Bowser's T5 action cannot narrow the
 * carry: from the Peach Beam confirm to the T6 Charge the page models only a count of random numbers (FB14_T5, 8540-9420 wide:
 * t5_steps.py), not the frame of his T5 AI draw, and the T6 lock pins the seed exactly anyway (README v110 (dd)). */
const FB14_T5_HIDE = 3000, FB14_T5_BACK = 30;
function fb14T5Watch(t, present) {
  const s = isRoute() && RT()[routeStep]; if (!s || !s.fb5) { FB14.t5w = null; return; }
  const W = FB14.t5w && FB14.t5w.step === routeStep ? FB14.t5w : (FB14.t5w = { step: routeStep, t0: t, hidden: false, back: 0, wasUp: present });
  if (W.wasUp && !present && t - W.t0 >= FB14_T5_HIDE) { W.hidden = true; slog('fb14T5Hide', { afterMs: Math.round(t - W.t0) }); }
  W.wasUp = present;
  if (W.hidden) { W.back = present ? W.back + 1 : 0; if (W.back >= FB14_T5_BACK) { const i6 = RT().findIndex(x => x.turn === 'fb2_k'); slog('fb14T5Done', { to: i6, afterMs: Math.round(t - W.t0) }); FB14.t5w = null; if (i6 > routeStep) setStep(i6); } }
}
function fb14Frame(t, present) {
  fb14Sync();     // v327: a pending lock tail first
  fb14FadeWatch(t);     // v144
  fb14T5Watch(t, present); fb14T3Hides(t, present);
  if (FB14.lastT !== t) { FB14.picPrev = FB14.lastT; } FB14.lastT = t; fb14GapCheck(t, present);
  if (FB14.pendChg && !['armed', 'capture'].includes(CHG.state) && !fb14Held()) { const { M, turn } = FB14.pendChg; FB14.pendChg = null; fb14Advance(Math.min(fb14Horizon(performance.now()), M + 10)); fb14Input('chg', M, turn, FB14_CHGD); if (window.__fb14seeds) fb14Truth('chg' + turn); }
  if (FB14.rearm && !FB14.refining && !FB14.prepBusy && ['locked', 'nolock', 'failed'].includes(CHG.state)) { const n = fb14Step(); if (n && n.fb14 === FB14.rearm && n.chg === 'fb1') { slog('fb14ReaderRearmed', { turn: n.fb14 }); chgReset(); } FB14.rearm = null; }
  // v90 (log 8cc2055f): a T1 Charge that read no lock left the reader 'nolock' on the Cloud Nine step, so T2's Charge (its bar
  // hide 25 s later) was never captured and the route stayed on T1 until the runner clicked. Once a read has given up (no
  // re-read pending), the reader arms again for the next turn's Charge, as after a lock (fb14AfterLock).
  if (fb14Step() && ['nolock', 'failed'].includes(CHG.state) && !CHG.F0 && !CHG.replay && !FB14.refining && !FB14.prepBusy) { slog('fb14ReaderRearmed', { turn: fb14Step().fb14, why: 'after a no-lock' }); chgReset('the last Charge read gave no clear seed'); }
  if (!FB14.on && !fb14Step()) { if (FB14.p4t != null && !FB14.pb) fb14HideWatch(t, present); return; }     // v99: the T5 mark (the Peach Beam's hide) on T6's step with no carry
  fbAtkFrame(t, present); if (FB14_BOLT_D != null) fbBoltFrame(t, present);     // v100; v129 (lag): the coarse bolt onsets only feed fb14BoltLik, which needs FB14_BOLT_D (never set): not sampled (fbbolt_live.js reads the bolts)
  fb14BoxFrame(t); fb14SkipTick();     // v101: Cloud Nine's message on screen, the skip plan
  if (present && FB14.visFrom == null) FB14.visFrom = t;
  if (!present && FB14.visFrom != null) { FB14.vis.push([FB14.visFrom, t]); if (FB14.vis.length > 200) FB14.vis.shift(); FB14.visFrom = null; }
  fb14HideWatch(t, present);
  fb14HpWatch(t, present);
  fb14EarlyPlan(t);
  if (FB14.cu) { fb14Prefetch(FB14_CATCH_MS); if (!fb14Behind(performance.now()) && FB14.cuPlan) { FB14.cuPlan = false; fb14Plan(); } }     // v134: catching up, then the plan that waited
  else if (FB14.on && (!FB14.tickT || t - FB14.tickT > 250)) { FB14.tickT = t; if (fb14Tick(t) === 'behind') fb14Prefetch(FB14_CATCH_MS); }
  else fb14Prefetch();     // v110: the states stepped toward the horizon a few ms a picture, so a plan / confirm finds them there
  // v91 (logs B, E, F: a stream / carried lock, then no plan and no "No edge" for 3-25 s: an earlier attempt's or turn's
  // hit kept every plan at "hit" without a word): a lock with no decision 0.5 s after the partner's menu can be up
  { const D = FB14.decide, s = fb14Step(); if (D && s && s.fb14role === 'lever' && !V.wasOn && performance.now() - D.t > 500 && !(FB14.pT && FB14.pT[s.fb14] != null)) {
    const M = FB14.M[s.fb14]; if (M == null && (s.chg || s.fb14 === 3)) { FB14.decide = null; fb14Plan(); }     // v92: this turn's Charge not seen yet: the plan waits for it (fb14WaitCharge), a decision
    else if (M == null || fbPic(performance.now()) >= M + 90) { slog('fb14NoDecision', { turn: s.fb14, lockTurn: D.turn, on: FB14.on, hit: FB14.hit, plan: !!st.plan, doubt: +(FB14.doubt || 0).toFixed(3) }); FB14.decide = null; fb14Plan(); } } }
}
/* v82 (logs 1794169517521 and 1794170840652, clips 15-24-14 / 15-46-32): Bowser's fire hit Mario after the lever (T2 of
 * the first, T1 of the second), HP 10 -> 0 and the Life Shroom. Neither the hit nor the revive is modelled, and the revive
 * ends the route (the first fight's carry died at T3; the second planned T2 at doubt 0.7% from a fresh lock and Bowser hit
 * again). Mario's HP tens place (jrTens, the Hallway's read, console-checked there): the "1" of 10 on the steady bar
 * before the lever, blank on the steady bar for 10 frames after it = a hit. From then on: no edge for this attempt. */
/* v123 (the runner: "on turn 2 the software really takes its time changing from turn 1 to turn 2"; console 09:05: Mario hit on T1
 * at 1303.2 s, the route still on T1 until T2's Charge burst at 1318.0 s): the route moves to T2 once T1 is over: the hit read, or
 * Mario's 10 HP held through Bowser's turn (FB14_T1_OVER_MS after Cloud Nine's confirm, 30+ steady pictures). T2's Charge is then
 * read on T2's own step (its burst moves nothing); a burst more than FB14_NEWATTEMPT1 after T1's Charge is still a new attempt. */
const FB14_T1_OVER_MS = 16000;
function fb14EarlyT2(t) {
  if (typeof isRoute !== 'function' || !isRoute()) return; const s = fb14Step(); if (!s || s.fb14 !== 1 || s.fb14role !== 'lever' || !FB14.pT || FB14.pT[1] == null) return;
  const W = FB14.hpw, hit = !!W && W.done[1] === 'hit', quiet = !!W && W.seen10 && (W.ok[1] || 0) >= 30 && t - FB14.pT[1] > FB14_T1_OVER_MS && !(FB14.pT[1] > t);
  if (!hit && !quiet) return;
  const j = RT().findIndex((x, i) => i > routeStep && x.fb14 === 2); if (j < 0) return;
  slog('fb14StepByOutcome', { from: routeStep, to: j, why: hit ? 'T1 hit read' : 'T1 over (10 HP held through Bowser\'s turn)', afterMs: Math.round(t - FB14.pT[1]) });
  FB14.earlyT2 = { t, lb: FB14.lastBurst ? Object.assign({}, FB14.lastBurst) : null }; setStep(j);
}
const FB14_KEY_S = 6, FB14_KEY_S4 = 6;     // v227 (console 12-03 16:11 T4: a 9.3 s wait on the Charge menu, the runner: "almost making me wait 10 seconds"): T4 looks 6 s on, as T2 / T3
//     // v169 (today's 44 T1-T3 beeps: the stated chance held - 75-85% plans missed 73% - so a 0.8 beep is a 1-in-5 hit; T4's 10 s look-ahead gave its 92-100% beeps): T2 / T3 look up to 6 s on (was 3) for a 90% frame (or 10 points more)     // v149 (the runner: "Turn 4 is non-negotiable"): T4 looks up to 10 s on for a 90% frame
function fb14HpWatch(t, present) {
  /* v86: the watch follows the last lever confirmed (T1-T3), not the route's step: the step moves on at the confirm, so v82-v85
   * watched the next turn instead and never saw a hit on the turn just played (the hit is read 2-25 s after the confirm). It
   * also reads the miss: the "1" of 10 HP steady on the bar through Bowser's turn (30+ frames from 2 s after the confirm)
   * and no hit by the next turn's own action (its Charge or the Jelly) = Bowser missed. Each state's attack and test value
   * for that turn are then checked against it (fb14Weigh): on log 1794169517521's T1 (Bowser's fire breath missed) only
   * 36% of the weight predicted that, and with it the T2 shares are 93-99% or under 7% on almost every frame. */
  if (typeof jrTens !== 'function') return;
  fb14EarlyT2(t);
  if (FB14.hit) return;
  // v245 (console 12-05 10:21: Bowser's T4 fire breath KO'd Mario, the Life Shroom revived him, the page read no hit): the step is
  // T5's (fb5) from T4's confirm on, and the watch stopped there, so a T4 hit was never read; it goes on there while T4 is open
  const stp = fb14Step(), s5 = !stp && isRoute() && RT()[routeStep] && RT()[routeStep].fb5 && FB14.pT && FB14.pT[4] != null; if (!s5 && (!stp || !stp.fb14)) return;
  const W = FB14.hpw || (FB14.hpw = { seen10: false, tenRun: 0, blankRun: 0, ok: {}, done: {} });
  const B = JRT.bar; if (!present || !B.since || t - B.since < 6 * FRAME) { W.tenRun = 0; W.blankRun = 0; return; }
  const v = jrTens(), one = v >= JR_TENS_MIN;
  W.tenRun = one ? W.tenRun + 1 : 0; W.blankRun = one ? 0 : W.blankRun + 1;
  const open = [4, 3, 2, 1].find(k => FB14.pT && FB14.pT[k] != null && !W.done[k]);
  if (open == null || FB14.pT[open] > t) { if (W.tenRun >= 6) W.seen10 = true; return; }
  const pT = FB14.pT[open]; if (t < pT + 2000) { if (W.tenRun >= 6) W.seen10 = true; return; } if (!W.seen10) return;     // (v92: a watch begun after the confirm reads the 10 HP there)
  if (t - pT > 25000) { W.done[open] = 'late'; return; }
  if (one) W.ok[open] = (W.ok[open] || 0) + 1;
  // v129: a hit on T1-T3 is modelled (the Life Shroom revive, fbStep): the states that hit Mario that turn carry on, the
  // others are weighed down (fb14Weigh, FB14.hits); only T4's hit (the route needs the wave blocked) stops the plans
  if (W.blankRun >= FB14_HIT_N && open <= 3 && Object.keys(FB14.hits || {}).length < FB14_SHROOMS) { W.done[open] = 'hit'; if (typeof calOutcome === 'function') calOutcome('fb14:' + open, false); (FB14.hits = FB14.hits || {})[open] = true; FB14.hitT = t - FB14_HIT_N * FRAME; (FB14.hitTs = FB14.hitTs || {})[open] = FB14.hitT; slog('fb14Hit', { turn: open, afterMs: Math.round(t - pT), tens: +v.toFixed(2), revive: true }); cancelBeeps(); if (st.plan && st.plan.fb14) st.plan = null; fb14Show(); render(); return; }     // v134: hitT too (a fresh lock's menu coin skips the revive: v108)
  if (W.blankRun >= FB14_HIT_N) { W.done[open] = 'hit'; if (typeof calOutcome === 'function') calOutcome('fb14:' + open, false); FB14.hit = open; FB14.hitT = t - FB14_HIT_N * FRAME; (FB14.hitTs = FB14.hitTs || {})[open] = FB14.hitT; if (open === 4) FB14.routeOff = 'Bowser\'s T4 attack hit Mario (the route needs the wave, blocked)'; slog('fb14Hit', { turn: open, afterMs: Math.round(t - pT), tens: +v.toFixed(2) }); cancelBeeps(); if (st.plan && st.plan.fb14) st.plan = null; fb14CarryGone(); fb14Show(); render(); }
}
/* v86: the turn before `turn` is over (this turn's Charge burst, or the Jelly): Bowser missed it if the bar showed Mario's
 * 10 HP through his turn and no hit was read. Weighs the states from then on (fb14Weigh). */
function fb14TurnOver(turn) {
  fbAtkDecide(turn - 1);
  const k = turn - 1, W = FB14.hpw; if (k < 1 || k > 3 || !W || W.done[k] || FB14.hit || !FB14.pT || FB14.pT[k] == null) return;
  if (W.seen10 && (W.ok[k] || 0) >= 30) { W.done[k] = 'miss'; FB14.missed = FB14.missed || {}; FB14.missed[k] = true; slog('fb14Missed', { turn: k, frames10: W.ok[k] }); if (typeof calOutcome === 'function') calOutcome('fb14:' + k, true); }
  else { W.done[k] = 'unread'; slog('fb14MissUnread', { turn: k, seen10: W.seen10, frames10: W.ok[k] || 0 }); }
}
/* ---- v100: the picture's evidence beyond the coin (Bowser's attack each turn, the stage lightning) ----
 * Bowser's attack: the fire breath fills a third of the game box with saturated orange for ~2.5 s (console clips of Nov 12:
 * every fire turn 0.13-0.34 of the 32x24 grid for 2.5-3 s, every other picture of those clips at most 0.012; the emulator's
 * T1 fire 0.26-0.34). A turn whose Bowser stretch was watched with no fire is a claw, a body slam or (T4) the wave. Claw or
 * slam from where Bowser's warm colours go (their x-centroid on the game box, 0..1): the slam lands on Mario (console
 * 18-41 / 17-47 slams 0.20-0.21), the claw stays a step off (15-33, 04-35, 17-33: 0.32-0.34); a hit turn's death and revive
 * move the camera, so only read on a turn with no hit, and only outside a margin. Each state's own attack that turn
 * (S.out[k].atk) is checked against it in fb14Weigh: a state whose AI picked a different attack keeps FB14_ATKW (fire / not
 * fire) or FB14_CLSW (claw / slam) of its weight. */
const FB14_FIRE = { px: 0.08, run: 20, seen: 240, none: 0.05 }, FB14_ATKW = 0.003, FB14_CLSW = 0.15, FB14_CLS = { slam: 0.24, claw: 0.30 };
function fbVisGrid(box, w, h) { try { return sample(box, w, h); } catch (e) { return null; } }
/* v186: the share of the game picture in Fire Breath colours now (addShine: a shine onset over fire is not the coin) */
const FB_SHINE_FIRE = 0.08, FB14_FIRE_PAD = 8;
function fbFireFrac() { const g = window.__fbVisTest ? window.__fbVisTest('game') : fbVisGrid(chgGame(), 32, 24); if (!g) return 0; let nf = 0; const n = g.length / 4;
  for (let i = 0; i < g.length; i += 4) { const R = g[i], G = g[i + 1], B = g[i + 2]; if (R > 190 && R - G > 90 && B < 90) nf++; } return nf / n; }
function fbAtkFrame(t, present) {
  if (!FB14.pT || !present) return;
  const k = [4, 3, 2, 1].find(j => FB14.pT[j] != null && !(FB14.atk && FB14.atk[j]) && t > FB14.pT[j] && t - FB14.pT[j] < 25000);
  if (k == null) return;
  const A = FB14.atkW[k] || (FB14.atkW[k] = { seen: 0, run: 0, best: 0, mx: 0, cs: [], minC: null });
  const g = window.__fbVisTest ? window.__fbVisTest('game') : fbVisGrid(chgGame(), 32, 24); if (!g) return;
  let nf = 0, nw = 0, sx = 0; const n = g.length / 4;
  for (let i = 0, j = 0; i < g.length; i += 4, j++) { const R = g[i], G = g[i + 1], B = g[i + 2];
    if (R > 190 && R - G > 90 && B < 90) nf++;
    if (R > 150 && G > 90 && R - B > 70) { nw++; sx += (j % 32) + 0.5; } }
  const fs = nf / n;
  // v187: the stretches with fire on the picture (fb14Weigh: no coin read there either way: a shine under the fire is not seen)
  if (fs >= FB_SHINE_FIRE) { const L = FB14.fireIv || (FB14.fireIv = []), z = L[L.length - 1]; if (z && t - z[1] < 200) z[1] = t; else { L.push([t, t]); if (L.length > 20) L.shift(); } }
  A.seen++; A.mx = Math.max(A.mx, fs); A.run = fs >= FB14_FIRE.px ? A.run + 1 : 0; A.best = Math.max(A.best, A.run);
  if (nw > 8 && fs < FB14_FIRE.none) { A.cs.push(sx / nw / 32); if (A.cs.length > 8) A.cs.shift(); if (A.cs.length >= 6) { const m = A.cs.reduce((a, x) => a + x, 0) / A.cs.length; A.minC = A.minC == null ? m : Math.min(A.minC, m); } }
}
// the turn's Bowser stretch is over (the next turn's Charge burst or the Jelly; T4: the Peach Beam): what he did
function fbAtkDecide(k) {
  if (!FB14.atk || FB14.atk[k] || !FB14.pT || FB14.pT[k] == null) return;
  const A = FB14.atkW[k]; let fire = null, cls = null;
  if (A && A.best >= FB14_FIRE.run) fire = true;
  else if (A && A.seen >= FB14_FIRE.seen && A.mx < FB14_FIRE.none) fire = false;
  if (fire === false && k <= 3 && FB14.hit !== k && A.minC != null) cls = A.minC <= FB14_CLS.slam ? 'slam' : A.minC >= FB14_CLS.claw ? 'claw' : null;
  FB14.atk[k] = { fire, cls };
  // v245 (console 12-05 10:21: T4 planned 100% on 11 states, all the wave; Bowser breathed fire, and the T6 carry kept the 11 at doubt 0): the
  // wave shows no fire, so fire on T4 says every state that chose the wave was wrong: the route is off (as a T4 hit) and the carry goes
  if (k === 4 && fire === true && !FB14.routeOff) { const wv = FB14.states.reduce((x, S) => x + (S.out && S.out[4] && S.out[4].atk === 'wave' ? S.w : 0), 0), tot = FB14.states.reduce((x, S) => x + S.w, 0);
    slog('fb14T4NotWave', { states: FB14.states.length, waveShare: tot ? +(wv / tot).toFixed(3) : null }); FB14.routeOff = 'Bowser used Fire Breath on T4, not the wave (the page\'s states were wrong)'; if (typeof calOutcome === 'function') calOutcome('fb14:4', false); cancelBeeps(); fb14CarryGone(); }
  slog('fb14Attack', { turn: k, fire, cls, seen: A ? A.seen : 0, fireRun: A ? A.best : 0, fireMax: A ? +A.mx.toFixed(3) : 0, minC: A && A.minC != null ? +A.minC.toFixed(3) : null, hit: FB14.hit === k });
}
/* the stage lightning: each bolt is a rand_int(359) on the frames the phases give (fbBolts); a bolt shows as a thin violet
 * streak in the sky. Read in Mario's and the partner's menus (no Bowser stretch, no Charge burst), on the sky under the bar
 * (320-space x 25..215, y 42..105; Bowser's head is right of it): violet grid points that were not violet in the running
 * baseline; an onset is 4+ new points after 6 quiet pictures. The clock frame of the draw is the onset's picture minus
 * FB14_BOLT_D (calibrated on the emulator, fb14BoltCal); null: logged only. */
const FB14_BOLT = { x0: 25, x1: 215, y0: 42, y1: 105, gw: 64, gh: 21, on: 4, quiet: 6, ev: 6, c9: 120 }, FB14_BOLT_W = 0.05, FB14_BOLT_TOL = 2;
let FB14_BOLT_D = null;
/* v103: what decides a bolt (pmdecomp battle/common/stage/area_kkj/kkj_02.inc.c, effects/lightning_bolt.c): the stage's two
 * looping scripts, EVS_CirculatingBolts (waits 5, 30, 5, 90: the 130 loop) and EVS_RandomBolts (60, 10, 90, 60: the 220 loop),
 * each bolt at a FIXED place of its loop. No random number decides when or where a bolt shows; its one rand_int(359) (the
 * effect's unk_110) only sets the zigzag's phase. So an onset tells the states' phases and their lag after the rays (l), not
 * the seed: a soft factor per onset (FB14_BOLT_SIG, a floor FB14_BOLT_FLOOR for a picture that was not a bolt), never a cut. */
const FB14_BOLT_SIG = 0.4, FB14_BOLT_FLOOR = 0.15, FB14_BOLT_REACH = 3, FB14_BOLT_Q = 0.05;
function fbBoltBox() { const [SX, OX, SY, OY] = chgMap(), B = FB14_BOLT; return { x: (OX + B.x0 * SX) / 1280, y: (OY + B.y0 * SY) / 720, w: (B.x1 - B.x0) * SX / 1280, h: (B.y1 - B.y0) * SY / 720 }; }
function fbBoltFrame(t, present) {
  const W = FB14.boltW || (FB14.boltW = { base: null, quiet: 99 });
  // v103: T1 in skip mode reads on from Cloud Nine's confirm to P + FB14_BOLT.c9 (the battle camera; Cloud Nine's own camera
  // from ~P + 133 pans over the arena's violet frame and its action-command icons are blue: not read)
  const c9 = fb14SkipMode() && FB14.pT && FB14.pT[1] != null && FB14.pT[2] == null && t < FB14.pT[1] + FB14_BOLT.c9 * fbRate();
  const busy = !present || (FB14.pT && [1, 2, 3, 4].some(j => FB14.pT[j] != null && t > FB14.pT[j] - 200 && !(FB14.atk && FB14.atk[j]) && !(j === 1 && c9))) || (FB14.lastBurst && t - FB14.lastBurst.t < 3000) || (typeof CHG !== 'undefined' && CHG.state === 'capture');
  if (busy) { W.base = null; W.quiet = 0; return; }
  const g = window.__fbVisTest ? window.__fbVisTest('sky') : fbVisGrid(fbBoltBox(), FB14_BOLT.gw, FB14_BOLT.gh); if (!g) return;
  const n = g.length / 4; if (!W.base || W.base.length !== n) { W.base = new Float32Array(n); for (let i = 0, j = 0; i < g.length; i += 4, j++) W.base[j] = fbVio(g, i) ? 1 : 0; W.quiet = 0; return; }
  let nw = 0; for (let i = 0, j = 0; i < g.length; i += 4, j++) { const v = fbVio(g, i) ? 1 : 0; if (v && W.base[j] < 0.3) nw++; W.base[j] = 0.9 * W.base[j] + 0.1 * v; }
  if (nw >= FB14_BOLT.on && W.quiet >= FB14_BOLT.quiet) { if (nw >= FB14_BOLT.ev) FB14.bolts.push(t); if (FB14.bolts.length > 200) FB14.bolts.shift(); slog('fb14Bolt', { at: Math.round(t), F: FB14.t0 != null ? +fbPic(t).toFixed(1) : null, n: nw }); }
  W.quiet = nw < 2 ? W.quiet + 1 : 0;
}
const fbVio = (g, i) => { const R = g[i], G = g[i + 1], B = g[i + 2]; return B > 110 && B - G > 45 && R > 70 && B > R + 15; };
// v100 (diagnostic, the e2e's truth trace only): the true states' lightning phases and lag, for fb14BoltCal
// v104 (diagnostic, the e2e's truth trace only): why the true states are not in a plan's kept states: their best weight against
// the kept maximum, their errors, and for the best of them the taps it does not explain and the shines it predicted unseen
function fb14TruthWhy(at) { const C = FB14.wctx; if (!window.__fb14seeds || !C) return null; const Tl0 = FB14.states.filter(fb14IsTrue), Tl = Tl0.filter(fb14IsTrueS); if (!Tl.length) return { at, trueAll: 0, aliases: Tl0.length };
  let b = null; for (const S of Tl) if (!b || S.w * S.lw > b.w * b.lw) b = S; const sh = b.sh.map(f => f + b.l), near = (x, f) => x - f >= C.nlo && x - f <= C.nhi, taps = C.tapF.filter(x => x < C.h && x >= b.from + b.l);
  const fl = taps.filter(x => !sh.some(f => near(x, f))).map(x => +x.toFixed(1)), ms = sh.filter(f => f < C.h - 6 && C.vis.some(([a, z]) => f >= a && f <= z) && !taps.some(x => near(x, f)));
  const ns = f => { let d = 1e9; for (const x of taps) if (Math.abs(x - f) < Math.abs(d)) d = x - f; return +d.toFixed(1); };
  return { at, trueAll: Tl.length, best: +(b.w * b.lw / (C.mx || 1)).toExponential(2), err: b.err, l: b.l, p1: b.p1, falseTaps: fl.slice(-6), missed: ms.slice(-6).map(f => [f, ns(f), ((f - b.l + b.ph[0]) % 130 + 130) % 130, ((f - b.l + b.ph[1]) % 220 + 220) % 220, b.c[mod20(f - b.l)] || 0]), ph: b.ph, c: Array.from(b.c).join(''), shines: sh.filter(f => f > C.h - 200 && f < C.h).slice(-8), top: (() => { let k = null; for (const S of FB14.states) if (S.err <= ZW_MAXERR && (!k || S.w * S.lw > k.w * k.lw)) k = S; return k ? { l: k.l, p1: k.p1, err: k.err, shines: k.sh.map(f => f + k.l).filter(f => f > C.h - 200 && f < C.h).slice(-8) } : null; })(), taps: taps.filter(x => x > C.h - 200).map(x => +x.toFixed(1)).slice(-8), vis: C.vis.map(v => v.map(x => +x.toFixed(1))).slice(-4) }; }
// v104 (diagnostic): no state holds the truth any more: run the last true state seen on, frame by frame, against the trace;
// the frame it leaves the truth on (the model, not the coin, lost it) or none (the states lost it)
function fb14TruthDiv(h) { const T = window.__fb14seeds, C = fbClone(FB14.tRef), f0 = C.f; let div = null;
  while (C.f < h + 90) { const i = C.f + C.l - T.off; if (i >= T.s.length) break; if ((C.s >>> 0) !== (T.s[i] >>> 0)) { div = C.f + C.l; break; } fbStep(C); }
  slog('fb14TruthDiv', { h, from: f0 + C.l, div, l: C.l, p1: C.p1, ev: C.ev.map(e => e.k + e.f).slice(0, 6), w: +(FB14.tRef.w || 0).toExponential(2) }); FB14.tRef = null; }
// v140 (diagnostic, the e2e only): the game's aura split (each residue's fewest draws over frames M + 61 .. M + 200, less the
// frame's one) against a true-seed fit's listed splits: listed or not, the nearest one's distance, and how many there are
function fb14TrueCNote(out, h, M, sOf, dd) { const T = window.__fb14seeds;
  if (!out.trueC) { const mn = new Array(20).fill(99); for (let f = M + 61; f < M + 200; f++) { const i = f - T.off; if (i < 0 || i + 1 >= T.s.length) break; const d = dd(T.s[i] >>> 0, T.s[i + 1] >>> 0) - 1; const k = mod20(f); if (d >= 0 && d < mn[k]) mn[k] = d; } out.trueC = mn.join(''); out.cRows = []; }
  if (out.cRows.length >= 12) return; const L = h.alts && h.alts.length ? h.alts : [h.aura]; let best = 99, hit = false;
  for (const a of L) { let dist = 0; for (let j = 0; j < 20; j++) dist += Math.abs(a[j] - +out.trueC[mod20(M + 13 + j)]); if (dist === 0) hit = true; if (dist < best) best = dist; }
  out.cRows.push({ hyp: h.p + '/' + h.q + '/' + h.br, n: L.length, hit, near: best }); }
// v140 (diagnostic, the e2e only): where a fit on the true seed after the rays leaves the game (e2e b2000002 T1: 365076 built,
// none followed it 90 frames): per frame offset from M + 61 the count of fits, with the model's and the game's draws there
function fb14DivNote(out, S) { const T = window.__fb14seeds, C = fbClone(S), dd = (x, y) => { for (let i = 0; i < 400; i++) { if (x === y) return i; x = fbAdv(x); } return -1; };
  while (C.f < S.f + 90) { const i = C.f + C.l - T.off; if (i < 0 || i + 1 >= T.s.length) return; const s0 = C.s >>> 0; fbStep(C); if ((C.s >>> 0) !== (T.s[i + 1] >>> 0)) { const k = C.f - 1 - S.f, D = out.div || (out.div = {});
      const r = D[k] || (D[k] = { n: 0, m: dd(s0, C.s >>> 0), g: dd(s0, T.s[i + 1] >>> 0), nc: C.nc - S.f, ph: [((C.f - 1 + S.ph[0]) % 130 + 130) % 130, ((C.f - 1 + S.ph[1]) % 220 + 220) % 220], c: S.c[mod20(C.f - 1)] }); r.n++; return; } } }
// v140 (diagnostic, the e2e only): fb14TruthWhy for one state (a fresh lock's true fit the coin cut)
function fb14TruthWhyOf(S) { const L = FB14.states; FB14.states = [S]; let r = null; try { r = fb14TruthWhy('lockcut'); } finally { FB14.states = L; } return r; }
function fb14TruthPh(at) { if (!window.__fb14seeds) return; const ph = new Set(); for (const S of FB14.states) if (fb14IsTrue(S)) ph.add(S.ph[0] + ',' + S.ph[1] + ',' + S.l); slog('fb14TruthPh', { at, ph: [...ph].slice(0, 8) }); }
/* the v100 factors of one state (1: nothing against it), and per evidence the count of states it cut */
// v105 (diagnostic, the e2e only): where a fresh lock loses the truth. Every fit whose seed after the rays is the game's (lag 0 / 1)
// is built again with every aura split the kernel listed and every lightning phase pair of its pattern (no FB14_AV / FB14_COMBOS /
// FB14_MAXH cut), each checked frame by frame against the trace (fb14IsTrueS); logged: the true splits' prior rank among the fit's
// splits, and the best true state's rank by weight in the fresh fits and in the kept states
function fb14TruthLock(turn, fresh) { const T = window.__fb14seeds, X = FB14.tLockCtx; if (!T || !X) return; const { H, M, P } = X, out = { turn, M, hy: H.hy.length, hyTrue: 0, splitsTrue: 0, built: 0, strict: 0, rows: [] };
  const sOf = l => { const i = M + 61 + l - T.off; return i >= 0 && i < T.s.length ? T.s[i] >>> 0 : null; };
  const dd = (x, y) => { for (let i = 0; i < 400; i++) { if (x === y) return i; x = fbAdv(x); } return -1; }; out.v = H.v; out.d03 = [0, 1].map(l => { const i = M + 13 + l - T.off; return i >= 0 && i + 3 < T.s.length ? dd(T.s[i] >>> 0, T.s[i + 3] >>> 0) : null; });
  const x0a = Math.imul(((H.a >>> 0) - 1) >>> 0, 0x6A76AE6D) >>> 0;
  for (const h of H.hy.slice().sort((x, y) => y.sc - x.sc).slice(0, 400)) { const ph0 = P.list[h.p].ph[0], pa0 = [(((ph0[0] - M) % 130) + 130) % 130, (((ph0[1] - M) % 220) + 220) % 220]; let x0 = x0a; for (let i = fbBolts(M + 13, pa0); i; i--) x0 = Math.imul((x0 - 1) >>> 0, 0x6A76AE6D) >>> 0;
    if ([0, 1].some(l => sOf(l) === (h.s48 >>> 0))) { out.hyTrue++; fb14TrueCNote(out, h, M, sOf, dd); }
    const L = (h.alts && h.alts.length ? h.alts.map((a, i) => [a, h.altSc[i]]) : [[h.aura, h.sc]]).map(([a, sc]) => ({ a, sc, pr: a.reduce((x, c) => x * (FB14_BIN[c] || 1e-4), 1) })), byPr = L.slice().sort((x, y) => y.pr - x.pr);
    for (const V of L) { const c = new Uint8Array(20); for (let j = 0; j < 20; j++) c[mod20(M + 13 + j)] = V.a[j]; const E = fbEnd48(x0, M, h.q, c, pa0), ls = [0, 1].filter(l => sOf(l) === E.s); if (!ls.length) continue; out.splitsTrue++;
      for (const ph of P.list[h.p].ph) { const pa = [(((ph[0] - M) % 130) + 130) % 130, (((ph[1] - M) % 220) + 220) % 220];
        for (const l of ls) { out.built++; const S = fbNew({ s: E.s, nc: E.nc, f: M + 61, c, ph: pa, l, rg: 0, w: 1 }); if (!fb14IsTrueS(S)) { fb14DivNote(out, S); continue; } out.strict++;
          if (out.rows.length < 4) { const key = E.s + ':' + (E.nc - M - 13) + ':' + c.join('') + ':' + pa[0] + ':' + pa[1] + ':' + l;
            const fi = fresh.findIndex(x => x.key && x.key.startsWith(key)), ki = FB14.states.findIndex(x => x.key && x.key.startsWith(key)), fs = fresh.slice().sort((x, y) => y.w - x.w), fr = fi >= 0 ? fs.indexOf(fresh[fi]) : -1;
            out.rows.push({ hyp: h.p + '/' + h.q + '/' + h.br, c: c.join(''), ph: pa, l, nc: E.nc - M - 13, sc: +(V.sc - H.best).toFixed(1), prRank: byPr.indexOf(V), alts: L.length, maxC: Math.max(...V.a), coinOk: h.br ? !E.shq : (h.q + 24 >= 48 || E.shq), comboRank: (FB14.tCombos || []).findIndex(([hh, AV]) => hh === h && AV.aura.every((x, j) => x === V.a[j])), combos: (FB14.tCombos || []).length, inFresh: fi >= 0, freshRank: fr, freshN: fresh.length, wRel: fi >= 0 ? +(fresh[fi].w / fs[0].w).toExponential(2) : null, kept: ki >= 0, keptN: FB14.states.length, err: fi >= 0 ? fresh[fi].err : null, lwRel: fi >= 0 && FB14.wctx && FB14.wctx.mx ? +(fresh[fi].w * fresh[fi].lw / FB14.wctx.mx).toExponential(2) : null, why: fi >= 0 ? fb14TruthWhyOf(fresh[fi]) : null }); } } } } }
  if (window.__v105t && window.__v105t[String(turn)] && window.__v105t[String(turn)].hyp) { const V = window.__v105t[String(turn)], hs = H.hy.filter(h => h.p === V.hyp[0] && h.q === V.hyp[1] && h.br === V.hyp[2]), c = new Uint8Array(20); for (let k = 0; k < 20; k++) c[k] = +V.c[k];
    out.v105 = hs.map(h => ({ s48: (h.s48 >>> 0).toString(16), nc48: h.nc48, inAlts: (h.alts || []).some(a => a.every((x, j) => x === c[mod20(M + 13 + j)])), sc: (P.list[h.p].ph.map(ph => { const pa = [(((ph[0] - M) % 130) + 130) % 130, (((ph[1] - M) % 220) + 220) % 220]; const S = fbNew({ s: h.s48 >>> 0, nc: M + 13 + h.nc48, f: M + 61, c, ph: pa, l: 0, rg: 0, w: 1 }); const x = fb14TruthScore(S, 0); return pa.join(',') + ':' + x.r.toFixed(2) + ':' + x.first; })).join(' '), true61: (sOf(0) || 0).toString(16) })); }
  if (window.__v105t && window.__v105t[String(turn)] && window.__v105t[String(turn)].ph) { const V = window.__v105t[String(turn)], tp = V.ph.join(','); out.v140ph = H.hy.filter(h => [0, 1].some(l => sOf(l) === (h.s48 >>> 0))).slice(0, 400).map(h => ({ hyp: h.p + '/' + h.q + '/' + h.br, has: P.list[h.p].ph.some(ph => [(((ph[0] - M) % 130) + 130) % 130, (((ph[1] - M) % 220) + 220) % 220].join(',') === tp), n: P.list[h.p].ph.length })).filter((x, i) => x.has || i < 6); }     // (diagnostic, v140: the true lightning phase among the true-seed fits' patterns)
  if (window.__v105t && window.__v105t[String(turn)] && window.__v105t[String(turn)].p != null) { const V = window.__v105t[String(turn)], c = new Uint8Array(20); for (let k = 0; k < 20; k++) c[k] = +V.c[k]; const rk = H.hy.slice().sort((x, y) => y.sc - x.sc);
    out.v140p = { nHy: H.hy.length, best: H.best, tol: +(H.best * FB14_TOL).toFixed(1), hyps: rk.map((h, i) => [h, i]).filter(([h]) => h.p === V.p).slice(0, 12).map(([h, i]) => ({ q: h.q, br: h.br, rank: i, sc: +(h.sc - H.best).toFixed(1), s48true: [0, 1].filter(l => sOf(l) === (h.s48 >>> 0)), nAlts: (h.alts || []).length, inAlts: (h.alts || []).some(a => a.every((x, j) => x === c[mod20(M + 13 + j)])) })) }; }     // (diagnostic, v140: the true lightning pattern's fits)
  slog('fb14TruthLock', out); }
function fb14V100(S, h, bolts, cnt) {
  let f = 1;
  for (const k in FB14.atk) { const a = FB14.atk[k], o = S.out[k]; if (!a || !o || !o.atk) continue;
    if (a.fire != null && (o.atk === 'fire') !== a.fire) { f *= FB14_ATKW; cnt.fire++; }
    else if (a.cls && (o.atk === 'claw' || o.atk === 'slam') && o.atk !== a.cls) { f *= FB14_CLSW; cnt.cls++; } }
  if (bolts) { let miss = 0; for (const x of bolts) { if (x < S.from + S.l || x >= h) continue; let ok = false; for (let d = -FB14_BOLT_TOL; d <= FB14_BOLT_TOL && !ok; d++) if (fbBolts(Math.round(x) + d - S.l, S.ph)) ok = true; if (!ok) { f *= FB14_BOLT_W; miss++; } } if (miss) cnt.bolt++; }
  return f;
}
/* v103: one state's factor for the onsets (page frames of the draws: the onset's picture - FB14_BOLT_D): per onset after the
 * state's rays, the nearest draw of its phases (on its own frames, lag l) within FB14_BOLT_REACH: floor + (1 - floor) x a
 * Gaussian of the distance (sigma FB14_BOLT_SIG frames) */
function fb14BoltLik(S, h, bolts, cnt) {
  let f = 1, miss = 0;
  for (const x of bolts) { if (x < S.from + S.l + 2 || x >= h) continue; const y = x - S.l, r0 = Math.round(y); let best = 99;
    for (let d = r0 - FB14_BOLT_REACH; d <= r0 + FB14_BOLT_REACH; d++) if (fbBolts(d, S.ph)) best = Math.min(best, Math.abs(y - d));
    const L = FB14_BOLT_FLOOR + (1 - FB14_BOLT_FLOOR) * Math.exp(-best * best / (2 * FB14_BOLT_SIG * FB14_BOLT_SIG)); f *= L; if (L < 0.5) miss++; }
  if (miss && cnt) cnt.bolt++; return f;
}
/* v82 (log 1794170840652: the T1 lock landed, then nothing for 21 s): on a lever step the plan is made as soon as the turn's
 * lock is in, without waiting for the target screen (whose picture may never have been saved: no plan and no confirm on
 * T1 in either log), and "No edge" / "being read" says so at once. Not before the partner's menu can be up (the Charge's
 * frame + 90), and not again once this lever was confirmed. */
function fb14EarlyPlan(t) {
  const stp = fb14Step(); if (!stp || stp.fb14role !== 'lever' || V.wasOn) return;
  const turn = stp.fb14, now = performance.now();
  if (FB14.pT && FB14.pT[turn] != null) { if (turn === 1 && fb14SkipMode()) return; if (FB14.earlyMsg !== turn && !FB14.hit) { FB14.earlyMsg = turn; if (!(st.plan && st.plan.fb14 === turn)) { st.msg = 'T' + turn + ': ' + (turn === 1 ? 'Cloud Nine' : 'Do Nothing') + ' was confirmed' + (FB14.on ? '' : ' before the seed was read (blind)') + '. Next time wait on its screen for the beeps (they come about 4-5 s after the Charge), or "No edge".'; render(); } } return; }
  if (turn === 3 || (turn !== 1 && FB14.on && FB14.M[turn] == null && !['capture', 'maps', 'search'].includes(CHG.state))) return;   // T3: on its screen (no Charge to time it)
  if (FB14.on && FB14.M[turn] != null && fbPic(now) < FB14.M[turn] + 90) return;
  if (st.plan && now < st.plan.tPress + 600) return;
  if (st.planTry && now - st.planTry < 500) return; st.planTry = now;
  st.planEarly = true; try { makePlan(); } finally { st.planEarly = false; }
  if (st.plan && st.plan.fb14 === turn && st.plan.tMade >= now) st.plan.early = true;
}
/* the bar hiding: T3's Jelly confirm (Mario's turn of T3), T5's Peach Beam confirm (after T4's Do Nothing) */
/* v91 (log a53781d5 at 266.1 s, clip 18-44-28 8.05 s): the T1 lock's work held the page's thread 1.5 s and the bar's hide
 * was seen 1.07 s late (the first picture after the stall). A hide seen after a gap of g ms between pictures happened
 * anywhere in that gap: the confirm's shifts are spread back over it (uniform), at most 40 frames */
const FB14_CLOSE_GAP = 45;
function fb14Widen(base, k) { const m = new Map(); for (let j = -k; j <= k; j++) for (const [d, w] of base) m.set(d + j, (m.get(d + j) || 0) + w / (2 * k + 1)); return [...m.entries()].sort((a, b) => a[0] - b[0]); }
function fb14GapShifts(base, gap) {
  const K = Math.min(40, Math.floor((gap || 0) / FRAME)); if (K < 3) return base;
  const m = new Map(); for (let k = 0; k <= K; k++) for (const [d, w] of base) m.set(d - k, (m.get(d - k) || 0) + w / (K + 1));
  return [...m.entries()].sort((a, b) => a[0] - b[0]);
}
function fb14HideWatch(t, present) {
  const W = FB14.hideWatch || (FB14.hideWatch = { up: 0, gone: 0 });
  if (present) { if (!W.up) W.up = t; W.gone = 0; W.lp = t; return; }
  if (!W.gone) { W.gone = t; W.gap = W.lp ? t - W.lp : 0; } if (t - W.gone < 8 * FRAME) return;              // gone for 8 frames: not a flicker
  if (!W.up) return; const upMs = W.gone - W.up; W.up = 0; t = W.gone; if (upMs < 600) return;
  // v82 (log 1794169517521, clip 15-24-14): T1's Cloud Nine confirm from the bar hiding when its target screen was not
  // read (the runner confirmed 0.27 s after the target hand showed, 0.25 s before the T1 lock; the screen never matched).
  // v81 then carried T1 without Cloud Nine (its puffs and Bowser's AI): T2's doubt 63% where the same states with it read
  // 1.5% (that lock replayed with the log's coin, test_console_1108b). The bar goes FB14_C9HIDE frames after the A, as
  // Lakilester's Spiny Flip in the Hallway (route clips, not measured for Cloud Nine): -2..+2 carried, the coin settles it
  // v86 (end-to-end run 1234abcd): with Mario's target screen saved (cat M: Cloud Nine's is the same screen) the T1 Super
  // Charge's own confirm closes it and moves the route to the Cloud Nine step before the Charge's bar hide: v82-v85 took that
  // hide as Cloud Nine's confirm (frame 0: before the rays, every state dropped, "No edge" for all of T1). Cloud Nine's bar
  // hide comes after the T1 Charge's burst (its partner menu opens 3 s later): only then.
  { const s1 = fb14Step(), lb = FB14.lastBurst; if (s1 && s1.fb14 === 1 && s1.fb14role === 'lever' && !(FB14.pT && FB14.pT[1] != null) && lb && lb.turn === 1 && t - lb.t > FB14_C9AFTER) { const gs = fb14GapShifts(FB14_C9SHIFTS, W.gap); slog('fb14CloudNineByBar', { at: Math.round(t), upMs: Math.round(upMs), gapMs: Math.round(W.gap || 0), shifts: gs.length }); fb14Confirm(t - (FB14_C9HIDE - FB14_VAN.M) * FRAME, s1, gs, 'bar'); return; } }
  // v99 (7483f3b1: T4's carry gone at 196.9 s, then the Peach Beam's hide at 207.65 s set no mark, and fb14ArmOk held the T6
  // Charge's hide at 229.29 s for p4t + 45 s: no trigger): the Peach Beam's hide marks T5 with or without a carry
  if (FB14.t0 == null) { if (FB14.p4t != null && !FB14.pb && !FB14.routeOff && t - FB14.p4t > 5000) { FB14.pb = { F: null, t }; slog('fb14Peach', { F: null, why: 'no carry' }); if (!['search', 'maps', 'idle'].includes(CHG.state)) chgReset(); } return; }
  const stp = fb14Step(), F = fbPic(t);
  if (stp && stp.fb14 === 3 && FB14.M[3] == null && FB14.pT && FB14.pT[2] != null && t - FB14.pT[2] > 3000) { fb14TurnOver(3); FB14.M[3] = Math.round(F - FB14_HIDE.jelly); fb14Input('jelly', FB14.M[3], 3, FB14_JSHIFTS, t, FB14_HIDE.jelly); slog('fb14Jelly', { M: FB14.M[3] }); }
  else if (FB14.p4t != null && !FB14.pb && !FB14.routeOff && t - FB14.p4t > 5000) { fbAtkDecide(4); FB14.pb = { F: Math.round(F - FB14_HIDE.peach), t }; slog('fb14Peach', { F: FB14.pb.F }); if (!['search', 'maps', 'idle'].includes(CHG.state)) chgReset(); fb14Peach(); }   // nothing before the T6 menu is the T6 Charge
}
/* the states' weights from the coin since their lock (as fb2Prune / zwUpdate): a seen shine a state has, a predicted
 * shine inside a watched stretch that was not seen (missed), a seen shine it does not have (false) */
/* v200 (console 11-30 18:57: Phase 1's coin weigh over 40000 states stalled the page 440 ms, a picture gap with it): the coin's counts for one
 * state in one pass over the sorted shines and taps, as fb14Weigh / fbp1Weigh counted them with filters: a = taps near a shine, b = taps near
 * none, c = shines in a bar stretch (before h - 6, not skipped) no tap was near. Ts: the taps' frames, sorted, under h; vis: [a, b] sorted by a;
 * skip(f): a shine not read (fire, Bowser's hit); m0 / m1: taps (and shines) masked for this state (null: none) */
function fbLB(A, x) { let lo = 0, hi = A.length; while (lo < hi) { const m = (lo + hi) >> 1; if (A[m] < x) lo = m + 1; else hi = m; } return lo; }
function fbCoinCount(sh, l, from, Ts, h, vis, skip, m0, m1, nlo, nhi) {
  let a = 0, b = 0, c = 0; const i0 = fbLB(Ts, from + l), n = sh.length, inM = x => m0 != null && x >= m0 && x <= m1;
  let sorted = true; for (let k = 1; k < n; k++) if (sh[k] < sh[k - 1]) { sorted = false; break; }
  const S = sorted ? sh : sh.slice().sort((x, y) => x - y);
  for (let i = i0, j = 0; i < Ts.length; i++) { const x = Ts[i]; if (inM(x)) continue; while (j < n && S[j] + l < x - nhi) j++; if (j < n && S[j] + l <= x - nlo) a++; else b++; }
  for (let j = 0, k = i0, v = 0; j < n; j++) { const f = S[j] + l; if (!(f < h - 6) || inM(f) || (skip && skip(f))) continue;
    while (v < vis.length && vis[v][1] < f) v++; let inV = false; for (let q = v; q < vis.length && vis[q][0] <= f; q++) if (f >= vis[q][0] && f <= vis[q][1]) { inV = true; break; } if (!inV) continue;
    while (k < Ts.length && Ts[k] < f + nlo) k++; let hit = false; for (let q = k; q < Ts.length && Ts[q] <= f + nhi; q++) if (!inM(Ts[q])) { hit = true; break; } if (!hit) c++; }
  return [a, b, c];
}
/* v293 (15:27, the seed watch): on T1's clock every coin read (the taps and the spin starts) came 1.8-2.4 frames before the true
 * state's coin draw (T2's clock fix took a frame of it; the Do Nothing / Jelly confirms read 1-3 frames early as well): the clock's
 * anchor was that far off. The tap window began at -2 and a spin start counted on the grid within 1.5 (1 at the lock), so the true
 * lineage paid a miss and an unexplained tap per shine and was cut at the lock. A read may now come FB14_EARLY frames before the draw
 * (taps from -3, the spin starts 2.5 at the lock and after); the late side is as before. window.__fb14Early92: v292's -2 / 1.5 / 1. */
const FB14_EARLY = 2.5;
const fb14Early = () => (window.__fb14Early92 ? 1.5 : FB14_EARLY);
/* v329, tried and left off (window.__fb14ReviveCut: on): no coin read over a death and its Life Shroom revive (FB14_RV_PRE frames before each hit
 * read to FB14_REVIVE_F after it: no shine, no missed shine, no spin phase). On the 08:55 replay (T2's Body Slam hit, the HUD up from T2's
 * menu to T3's Jelly with 4 shines, none in the 257 frames after the hit) it let T3's carry reach T4's Charge (48 of 136 matched; v328 0) but
 * gave no T3 plan, and with T2's own fits in the re-lock (fb14Rescue) it spread T3's weight: the lineages that reach T4's lock seed after the
 * runner's press 9% of it, against 13-23% with the coin read there (v108's shine-like flashes after a hit read not seen to matter here). */
const FB14_RV_PRE = 30;
function fb14ReviveSpans() { const H = FB14.hitTs; if (!H || !window.__fb14ReviveCut || FB14.t0 == null) return []; const out = [];
  for (const k in H) { const t = H[k]; if (t == null) continue; const f = fbPic(t); out.push([f - FB14_RV_PRE, f + FB14_REVIVE_F]); } return out; }
function fb14CutSpans(V, R) { if (!R.length) return V; let L = V; for (const [c, d] of R) { const N = []; for (const [a, b] of L) { if (b <= c || a >= d) { N.push([a, b]); continue; } if (a < c) N.push([a, c]); if (b > d) N.push([d, b]); } L = N; } return L; }
function fb14Weigh(h, noV) {     // noV (v100): without the picture's evidence (the before / after log)
  fb14Sync();     // v327: a pending lock tail first
  // a stretch counts from 1 s after the bar came up to 4 frames before it went (a shine drawn later never showed)
  const RVS = fb14ReviveSpans(), inRv = x => RVS.some(([a, b]) => x >= a && x <= b);     // v329: no coin read over a death and its Life Shroom revive
  const vis = fb14CutSpans(FB14.vis.concat(FB14.visFrom != null ? [[FB14.visFrom, null]] : []).map(([a, b]) => [fbPic(a) + 30, Math.min(b == null ? h - 4 : fbPic(b) - 4, h - 4)]).filter(([a, b]) => b > a), RVS);
  const fireF = (FB14.fireIv || []).map(([a, b]) => [fbPic(a) - FB14_FIRE_PAD, fbPic(b) + FB14_FIRE_PAD]), inFire = x => fireF.some(([a, b]) => x >= a && x <= b);     // v187
  const tapF = FB14.taps.map(t => fbPic(t) - 4.8).filter(x => !inFire(x) && !inRv(x));
  // the match window: -2 .. +4.5 frames (the capture shows a flash up to ~3 frames after the console calibration in the
  // emulator renders, and a dropped picture reads it later still; v72's Duplighost tracker takes 4)
  const Wd = 6.5 * (ZW_RHO + ZW_FALSE), Lm = (1 - FB_PMISS) / Wd, Lf = ZW_FALSE / (ZW_RHO + ZW_FALSE), nlo = FB14.wide ? FB14_WIDE[0] : -fb14Early() - 0.5, nhi = FB14.wide ? FB14_WIDE[1] : 4.5, near = (x, f) => x - f >= nlo && x - f <= nhi;
  let mx = 0, tot0 = 0; const out = [], cnt = { fire: 0, cls: 0, bolt: 0 }, bolts = !noV && FB14_BOLT_D != null && FB14.bolts.length ? FB14.bolts.map(t => fbPic(t) - FB14_BOLT_D) : null, useV = !noV && (bolts || Object.keys(FB14.atk || {}).length);
  const Ts = tapF.filter(x => x < h).sort((a, b) => a - b), visS = vis.slice().sort((a, b) => a[0] - b[0]), lLm = Math.log(Lm), lLf = Math.log(Lf), lPm = Math.log(FB_PMISS);
  let PH = !noV && typeof cphFrames === 'function' ? cphFrames(t => fbPic(t) - 4.8, -1e9, h - 6) : null;     // v284: the coin's spin phase (shared/coin_phase.js)
  if (PH && RVS.length) { PH = PH.filter(e => !inRv(e.f)); if (!PH.length) PH = null; }     // v329
  for (const S of FB14.states) {
    tot0 += S.w; const [na, nb, nc] = fbCoinCount(S.sh, S.l, S.from, Ts, h, visS, fireF.length ? inFire : null, null, null, nlo, nhi); const lc = na * lLm + nb * lLf + nc * lPm + (PH ? cphShineGridLog(PH, S.sh, S.l, S.from + S.l, h - 6, fb14Early()) : 0); let lw = Math.exp(lc), err = nb + nc, mh = 0;
    if (FB14.missed) for (const k in FB14.missed) { const o = S.out[k]; if (o && (o.off || (o.v != null && !o.miss))) { lw *= FB14_MISSW; err++; mh++; } }
    if (FB14.hits) for (const k in FB14.hits) { const o = S.out[k]; if (o && (o.off || (o.v != null && o.miss))) { lw *= FB14_MISSW; err++; mh++; } }   // v129: Bowser was seen to hit that turn   // v86: Bowser was seen to miss that turn
    // v271 (logging only, fb14_dump.js): each factor kept on the state for the stop records (S.pc coin log, S.pm miss / hit count, S.pv / S.pb)
    let pv = 1, pb = 1; if (useV) { pv = fb14V100(S, h, null, cnt); pb = bolts ? fb14BoltLik(S, h, bolts, cnt) : 1; lw *= pv * pb; }     // v100: Bowser's attacks; v103: the lightning (soft)
    S.pc = lc; S.pm = mh; S.pv = pv; S.pb = pb;
    S.lw = lw; S.err = err; if (err > FB_MAXERR) continue; out.push(S); mx = Math.max(mx, S.w * lw);
  }
  const keep = out.filter(S => S.w * S.lw >= mx * ZW_CUT), sum = keep.reduce((a, S) => a + S.w * S.lw, 0);
  if (window.__fb14seeds) FB14.wctx = { vis, tapF, nlo, nhi, mx, h };     // (diagnostic: the truth trace, fb14TruthWhy)
  if (!keep.length && FB14.states.length && !FB14.allOutLogged) { FB14.allOutLogged = true; FB14.gone = true; FB14.lostT = performance.now(); slog('fb14AllOut', { h, taps: tapF.filter(x => x < h).map(x => +x.toFixed(1)).slice(-20), vis: vis.map(v => v.map(x => +x.toFixed(1))).slice(-8), sample: FB14.states.slice(0, 4).map(S => ({ f: S.f, l: S.l, from: S.from, sh: S.sh.slice(-12), err: S.err })) }); }
  let nVis = 0; for (const [a, b] of vis) nVis += Math.max(0, b - Math.max(a, FB14.bgFrom || 0));
  let bg = tot0 * FB14.bg * Math.exp(-ZW_RHO * nVis);
  if (FB14.missed) for (const k in FB14.missed) bg *= fb14Blind(+k);
  if (FB14.hits) for (const k in FB14.hits) bg *= 1 - fb14Blind(+k);     // v86: a state off the model would have missed as often as blind
  // v100: off the model, the attack seen is as likely as Bowser's own odds (fire about half; claw or slam a quarter each), a bolt
  // falls near a random phase's draw about a quarter of the time (counted at most 4 times)
  if (useV) { for (const k in FB14.atk) { const a = FB14.atk[k]; if (a && a.fire != null) bg *= 0.5; if (a && a.cls) bg *= 0.5; } if (bolts) { const f0 = FB14.states.reduce((a, S) => Math.min(a, S.from + S.l + 2), 1e9); bg *= Math.pow(FB14_BOLT_FLOOR + (1 - FB14_BOLT_FLOOR) * FB14_BOLT_Q, bolts.filter(x => x >= f0 && x < h).length); } }
  return { list: keep, doubt: keep.length ? bg / (bg + sum) : 1, sum, cnt: useV ? cnt : null, kept: keep.length, n: FB14.states.length };
}
/* every state to the horizon (frames whose shines have had time to be read) */
// (from the newest picture's time: the same as now live; a capture that lags must not move the states past inputs not yet seen)
function fb14Horizon(now) { return Math.floor(fbPic(Math.min(now, FB14.lastT || now) - num('vlag')) - 10); }
// v86 (end-to-end run 1234abcd, T2): the Charge's input waits for the rays' capture (FB14.pendChg); a plan made meanwhile ran
// the states past the Charge's frame, its input then found none to take it (every state dropped, "No edge" for T2), and
// the plan beeped without the Charge's draws. No state runs past a pending Charge, and no plan is made before it is in.
/* v110 (fb0718: each plan 140-160 ms, each confirm 230-330 ms on the page's thread, the strip and the screen reads stalled):
 * between ticks the states are stepped to the same horizon the next tick / confirm would use (fb14Horizon, the held Charge's
 * M + 10), at most FB14_PF_MS a picture, from where the last picture stopped */
const FB14_PF_MS = 4, FB14_CARRY_LATE = 24;     // (v141: a carry checked again at the newest frame once it is this far past M + 61)
function fb14Prefetch(ms) {
  fb14Sync();     // v327: a pending lock tail first
  const L = FB14.states; if (!FB14.on || !L.length || FB14.t0 == null) return;
  let h = fb14Horizon(performance.now()); if (FB14.pendChg) h = Math.min(h, FB14.pendChg.M + 10);
  if (!(h > 0)) return; const t0 = performance.now(); let i = FB14.pfRef === L ? FB14.pfI || 0 : 0; FB14.pfRef = L;
  for (let n = 0; n < L.length; n++) { const S = L[i]; i = i + 1 < L.length ? i + 1 : 0; if (S.f < h - S.l) fbRun(S, h - S.l); if ((n & 31) === 31 && performance.now() - t0 > (ms || FB14_PF_MS)) break; }
  FB14.pfI = i; fb14Adopt(h);
}
function fb14Advance(h) { fb14Sync(); if (FB14.pendChg) h = Math.min(h, FB14.pendChg.M + 10); for (const S of FB14.states) fbRun(S, h - S.l); fb14Adopt(h); }
// v134: the guarded copies a slam hit split off (fbStep S.kids) join the states, stepped to where their parent got
function fb14Adopt(h) { let n = 0; const L = FB14.states, n0 = L.length; for (let i = 0; i < n0; i++) { const S = L[i]; if (!S.kids) continue; for (const G of S.kids) { fbRun(G, S.f); L.push(G); n++; } S.kids = null; } if (n) slog('fb14SlamGuardSplit', { n, states: L.length }); return n; }
/* v134 (console 20:36 T1-T2: 300-630 ms page stalls after the lock and the T2 Charge's input: the plan / tick stepped every
 * state ~200 frames up to the horizon at once, ~1 ms a frame for 12000 states): a live plan or tick that finds the states
 * more than FB14_CATCH_F frames behind leaves them to the prefetch, at FB14_CATCH_MS a picture, and plans once they are
 * there (at most FB14_CATCH_MAX ms later: then it steps them itself as before) */
const FB14_CATCH_F = 24, FB14_CATCH_MS = 10, FB14_CATCH_MAX = 1200, FB14_CATCH_WORK = 80000;     // (work: frames behind x states; below it the plan steps them itself)
/* v206 (console 11-30 15:12 Phase 2 T3: plans stalled 169-284 ms; profiled with 24000 states: a plan 154 ms, 73 of it stepping
 * the states up to the clock): states behind by more than ~10 ms of stepping (FB14_CATCH_WORK state-frames, ~0.13 us each) go
 * to the catch-up loop's 12 ms slices whatever the frames behind (it was: more than FB14_CATCH_F frames AND that much work) */
const FB14_CATCH_MINF = 2;
/* v204 (test_v131: 24000 states 139 frames behind and no pictures coming; the catch-up only ran in the plan loop's 30 ms tries, 2 a
 * second, until FB14_CATCH_MAX stepped the rest at once, a 222 ms stall, the first plan at 2.5 s): while catching up the page steps
 * the states itself, FB14_CU_SLICE ms then a yield (pictures, input and the clock go between), and plans the moment they are there */
const FB14_CU_SLICE = 12;
function fb14CatchLoop() {
  if (FB14.cuLoop) return;
  const run = () => { FB14.cuLoop = null; if (!FB14.cu || !FB14.on) return; fb14Prefetch(FB14_CU_SLICE);
    if (!fb14Behind(performance.now())) { if (FB14.cuPlan) { FB14.cuPlan = false; try { if (!fb14Plan()) { if (typeof makePlan === 'function') makePlan(); } else if (typeof render === 'function') { fb14Show(); render(); } } catch (e) { slog('fb14CatchPlanError', { msg: String(e).slice(0, 160) }); } } return; }
    FB14.cuLoop = setTimeout(run, 4); };
  FB14.cuLoop = setTimeout(run, 4);
}
function fb14Lag(h) { if (FB14.pendChg) h = Math.min(h, FB14.pendChg.M + 10); let m = 0; for (const S of FB14.states) { const d = h - S.l - S.f; if (d > m) m = d; } return m; }
function fb14Behind(now) {
  if (!FB14.on || !FB14.states.length || FB14.t0 == null) return false;
  const lag = fb14Lag(fb14Horizon(now));
  if (lag <= FB14_CATCH_MINF || lag * FB14.states.length <= FB14_CATCH_WORK) { if (FB14.cu) { slog('fb14CaughtUp', { ms: Math.round(now - FB14.cu.t), lag0: FB14.cu.lag }); FB14.cu = null; } return false; }
  if (!FB14.cu) { FB14.cu = { t: now, lag, plan: false }; slog('fb14CatchUp', { lag, states: FB14.states.length }); }
  if (now - FB14.cu.t > FB14_CATCH_MAX) { slog('fb14CatchUpLate', { lag, ms: Math.round(now - FB14.cu.t) }); FB14.cu = null; return false; }
  return true;
}
/* ---- the plan: the partner's confirm frame (the lever) ---- */
// share[F - a] = the weighted share of the states for which a confirm on clock frame F gives Bowser's miss (T4: the wave,
// missed). The states are stepped once along the window; each frame's outcome is simulated from its own state.
/* v129 (the runner's 09:45 log: plans held the page 0.5-1 s, frames every 20-24 ms, "it also lagged a lot"): on a live plan the
 * shares are computed in a worker (fbs*, charge_live/fb14_sharew.js): a share the cache has is used, one it has not is
 * recorded and the plan waits for the worker (fbsEnd); the tests' plans (cAt) and a page without workers run them here. */
function fb14Share(L, a, b, turn, kind) {
  if (typeof fbsLookup === 'function') { const r = fbsLookup(L, a, b, turn, kind); if (r) return r; }
  return fb14ShareSync(L, a, b, turn, kind);
}
function fb14ShareSync(L, a, b, turn, kind) {
  const sh = new Float64Array(Math.max(0, b - a + 1)), tot = L.reduce((x, S) => x + S.w * S.lw, 0) || 1, lead = kind === 'cn' ? 200 : kind === 'skip' ? FB14_SKIP.ai - 1 : 0;
  for (const S0 of L) {
    // the frames before the first event of a confirm on F draw the same whatever F is: one state is stepped along them
    // and each F's outcome is simulated from its own copy (T1: from F + 200, the first puff)
    const B = fbClone(S0); fbRun(B, a - B.l + lead); const wt = S0.w * S0.lw / tot;
    for (let F = a; F <= b; F++) {
      const T = fbClone(B), P = F - T.l; fbInputEv(T, kind, P, turn);
      const end = kind === 'skip' ? Math.max(P + FB14_SKIP.ai, T.p1 != null ? T.p1 + FB14_SKIP.nat : 0) + 120 : P + (kind === 'cn' ? FB14_AIAFTER.cn : FB14_AIAFTER.nothing) + 80;
      while (T.f < end && !(T.out[turn] && T.out[turn].v != null)) fbStep(T);
      if (T.out[turn] && T.out[turn].ok) sh[F - a] += wt;
      fbStep(B);
    }
  }
  return sh;
}
/* v98 (logs c6469b35 / 7483f3b1 T4: plans at 0.81-0.93 stopped 1-2 s later at 0.14-0.56 with the doubt at 0.002-0.04, eight
 * times in a row on 7483f3b1): the sample was every k-th state by list position, unweighted, k from the list's length. A
 * state cut by the coin moved k and swapped the whole sample, the plan's best-of-60-frames share then fell back on the next
 * tick (the replayed T4 states: frame 212 reads 0.42-0.71 on samples of one list, 0.50 on all of it). Now each state is in
 * the sample by its own fixed draw u (hashed once from its content), with a chance proportional to its weight (capped at 1),
 * and stands in for weight / that chance (Horvitz-Thompson): the same states stay in while the weights move, and the heavy
 * states are always in. The tick re-scores the plan's own sample (fb14Resample). */
function fb14U(S) {
  if (S.u == null) { let h = 2166136261 >>> 0; const mix = x => { h = Math.imul(h ^ (x >>> 0), 16777619) >>> 0; };
    mix(S.s); mix(S.nc); mix(S.f); mix(S.l + 7); mix(S.ph[0]); mix(S.ph[1]); mix(S.wv); mix(S.lv); mix(S.rg); mix(S.wb ? 3 : 1);
    for (let i = 0; i < 20; i++) mix(S.c[i] || 0); for (const e of S.ev) mix(e.f * 31 + e.k.length);
    for (const k in S.out) mix(k.charCodeAt(0) * 131 + (S.out[k].atk || '').length + (S.out[k].v || 0));
    S.u = ((Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) % 1000003) / 1000003; }
  return S.u;
}
function fb14Wrap(S, pi, noLw) { const W = Object.create(S); W.w = S.w * (noLw ? 1 : (S.lw || 1)) / pi; W.lw = 1; W.pi = pi; W.base = S; return W; }
/* noLw (v206): weigh by the prior alone (the broad check: every state the coin has not ruled out). It was done by wrapping all of
 * them (Object.create, lw 1) on every plan, so each wrapper hashed its state again (fb14U's cache sat on the wrapper): a 12000-state
 * plan spent ~76 ms here (console 15:12 Phase 2 T3, 169-284 ms plans). The real states are sampled now, their hash kept. */
function fb14Sample(L, n, noLw) {
  const wt = S => S.w * (noLw ? 1 : (S.lw || 1));
  if (L.length <= n) return noLw ? L.map(S => { const X = Object.create(S); X.lw = 1; return X; }) : L;
  const tot = L.reduce((a, S) => a + wt(S), 0) || 1, out = [];
  for (const S of L) { const pi = Math.min(1, n * wt(S) / tot); if (pi > 0 && fb14U(S) < pi) out.push(fb14Wrap(S, pi, noLw)); }
  return out.length ? out : (noLw ? L.slice(0, n).map(S => { const X = Object.create(S); X.lw = 1; return X; }) : L.slice(0, n));
}
// the plan's sample again, with the states' weights now (those the coin has cut are out); null: none left, sample afresh
function fb14Resample(Ls, list) {
  if (!Ls || !Ls.length) return null; const live = new Set(list), out = [];
  for (const W of Ls) { const S = W.base || W; if (live.has(S)) out.push(W.base ? fb14Wrap(S, W.pi) : S); }
  return out.length >= Math.min(30, Ls.length) ? out : null;
}
/* v95: the share the plan uses: Cloud Nine's (T1) averaged over the unpinned offset FB14_C9UNC (the press lands u frames
 * from the frame the beeps aim at), the Do Nothing turns as they are */
function fb14ShareU(L, a, b, turn) {
  if (fb14Kind(turn) !== 'cn') return fb14Share(L, a, b, turn, 'nothing');
  // v101: T1's lever is the skip A once Cloud Nine is in (Settings: not "Confirm Cloud Nine on the beep"), averaged over FB14_SKUNC
  // (its reading is transferred from the emulator, not borne out on console yet)
  const kind = fb14SkipPhase() ? 'skip' : 'cn', U = kind === 'skip' ? FB14_SKUNC : FB14_C9UNC;
  const lo = Math.min(...U.map(x => x[0])), hi = Math.max(...U.map(x => x[0])), raw = fb14Share(L, a + lo, b + hi, turn, kind), out = new Float64Array(b - a + 1);
  for (let F = a; F <= b; F++) { let v = 0; for (const [u, w] of U) v += w * raw[F + u - (a + lo)]; out[F - a] = v; }
  return out;
}
// v100: per plan, what the picture's evidence did: per evidence the states it cut, the doubt and the plan's chance without / with it
const fb14HasV = () => !!((FB14_BOLT_D != null && FB14.bolts && FB14.bolts.length) || Object.keys(FB14.atk || {}).length);
function fb14EvLog(turn, W0, Wg, L0, C, from, W, X, D, PD) {
  let pp0 = null;
  if (L0 && typeof FBS === 'object' && FBS.ok === true && FBS.w && !fbsLookup(L0, from - D, from + W + X + D, turn, fb14Kind(turn) === 'cn' ? (fb14SkipPhase() ? 'skip' : 'cn') : 'nothing')) L0 = null;     // v200: the log's share only from the worker's answers
  if (L0) { const sh0 = fb14ShareU(L0, from - D, from + W + X + D, turn), pr0 = { id: 'fb14', share: (a, b) => (a === from - D ? sh0 : sh0.slice(a - (from - D), b - (from - D) + 1)) };
    const C0 = zwChoose(L0, from, W, PD, pr0, { d: fb14DoubtFloor(turn, W0.doubt), b3: fb14Blind(turn), b4: 0 }); pp0 = C0.none ? +(C0.pp || 0).toFixed(3) : +C0.pp.toFixed(3); }
  const e = { turn, cut: Wg.cnt, states0: W0.kept, states: Wg.kept, doubt0: +W0.doubt.toFixed(4), doubt: +Wg.doubt.toFixed(4), pp0, pp: C.pp != null ? +C.pp.toFixed(3) : null, atk: FB14.atk, bolts: FB14_BOLT_D != null ? FB14.bolts.length : undefined };
  const key = JSON.stringify([e.cut, e.states0, e.states, e.pp0, e.pp]); if (FB14.evLog[turn] === key) return; FB14.evLog[turn] = key;
  slog('fb14Evidence', e);
}
function fb14Kind(turn) { return turn === 1 ? 'cn' : 'nothing'; }
function fb14Blind(turn) { return FB14_BLIND[turn] || 0.5; }
function fb14Goal(turn) { return turn === 4 ? 'the wave, and it misses Mario' : 'Bowser misses'; }
// v329: T3 with no lock after its re-lock (the carry and T2's Charge read again both off what was seen): said plainly, with the blind odds
function fb14T3NoLockText(Wg) { const R = FB14.rescue, rd = R && R.state === 'in' && FB14.snap2 && FB14.snap2.rescued ? ' and T2\'s own Charge read' : '';
  return 'No T3 plan: the states from T2 do not fit what was seen since' + (FB14.hits && FB14.hits[2] ? ' (Bowser hit on T2)' : '') + ', and re-locking T3 from T2\'s lock' + rd + ' did not fit either (' + Math.round(100 * Math.min(1, Wg.doubt)) + '% off). ' + fb14BlindText(3)[0].toUpperCase() + fb14BlindText(3).slice(1) + '. T4\'s Charge locks again.'; }
function fb14BlindText(turn) { return 'play it blind: ' + (turn === 1 ? (fb14SkipMode() ? 'skip Cloud Nine\'s message (A)' : 'Cloud Nine') : 'Do Nothing') + ' whenever you like (' + fb14Goal(turn) + ' about ' + Math.round(100 * fb14Blind(turn)) + '%; T1-T4 all blind about 5%)'; }
/* v246 (10:21 log T4: planned +2364 at 100% wave; the true state (M 1903, seed exact on the stream from T2) has a 1-frame Fire Breath gap on
 * 2360, 4 frames early, and the runner's press landed there: the beeps were 1.5 early from a press bias learned off late panel reads,
 * FB14_READX): T4 (one wrong press is a KO) scores each frame over a press spread of sd FB14_T4_SD or more, -4 .. +4, so a frame with
 * fire 3-4 frames away is never claimed 100% (the runner's own spread, pressDist, wins when wider) */
const FB14_T4_SD = 1.5;
function fb14PD(PD, turn, skp) {
  if (turn !== 4 || skp || window.__fb14NoT4Sd) return PD;     // (__fb14NoT4Sd: tests)
  const m = PD.reduce((a, [d, q]) => a + d * q, 0), v = PD.reduce((a, [d, q]) => a + q * (d - m) * (d - m), 0); if (v >= FB14_T4_SD * FB14_T4_SD) return PD;
  const out = []; let s = 0; for (let d = -4; d <= 4; d++) { const w = Math.exp(-d * d / (2 * FB14_T4_SD * FB14_T4_SD)); out.push([d, w]); s += w; }
  return out.map(([d, w]) => [d, w / s]);
}
function fb14Plan(cAt) {      // cAt (tests): plan as if the screen showed on clock frame cAt, no beeps
  fb14Sync();     // v327: a pending lock tail first
  if (cAt == null) fb14PlanMark();     // v339: autoPlan's second plan in the same task (fb14PlanRan)
  // v101: in T1's skip phase the plan is T1's skip whatever step the route shows (Cloud Nine's screen closing moves it to T2's Charge)
  const skp = fb14SkipPhase(), stp0 = fb14Step(), stp = skp ? (RT().find(x => x.fb14 === 1 && x.fb14role === 'lever') || stp0) : stp0, turn = stp && stp.fb14;
  if (!turn || stp.fb14role !== 'lever') return false;
  if (cAt == null) FB14.decide = null;
  if (cAt == null && typeof seriesHold === 'function' && seriesHold('fb14')) return true;
  // v165 (console 11-26 11:22 T4: a 92% plan on 2061; 0.5 s after v163 kept it in reach, a replan with its first beep ~0.3 s off moved it to
  // 2082, 2 s before the press: "jumped in and out"): within FB14_FREEZE_MS of a plan's first beep no replan moves it (fb14Tick's STOP still can)
  { const SP = st.plan, tf = SP && SP.prof === 'fb14' && !SP.stopped && SP.tPress ? SP.tPress - (nBeeps() - 1) * Math.min(num('gapms') || 500, 500) : null;
    if (cAt == null && tf != null && SP.fb14 === (fb14Step() || {}).fb14 && tf > performance.now() - 50 && tf - performance.now() < FB14_FREEZE_MS) { if (FB14.freezeLog !== SP.tPress) { FB14.freezeLog = SP.tPress; slog('fb14PlanFrozen', { turn: SP.fb14, target: SP.target, msToFirst: Math.round(tf - performance.now()) }); } return true; } }      // (v108: also with st.plan dropped: the series' plan comes back)      // v106: a begun series plays out (fb14Tick's STOP alone cuts it)
  if (FB14.hit && FB14.hitLogged !== turn) { FB14.hitLogged = turn; slog('fb14NoEdge', { turn, why: 'hit', hit: FB14.hit }); }
  if (FB14.hit === 4 || FB14.routeOff) { st.msg = 'Route off: ' + (FB14.routeOff || 'Mario was hit on T4') + '. The page plans no Final Bowser lever from this attempt (the next attempt\'s T1 Charge locks again).'; FB14.plan = { none: 'route off', turn }; fb14Show(); if (cAt == null) { cancelBeeps(); render(); } return true; }
  if (FB14.hit) { st.msg = 'No edge: Mario was hit on T' + FB14.hit + '. ' + fb14BlindText(turn)[0].toUpperCase() + fb14BlindText(turn).slice(1) + '.'; FB14.plan = { none: 'hit', turn }; fb14Show(); if (cAt == null) { cancelBeeps(); render(); } return true; }
  // v91 (logs E 1511.16 s, F): no plan once this turn's lever was confirmed
  if (cAt == null && FB14.pT && FB14.pT[turn] != null && !(turn === 1 && skp)) { if (FB14.afterConf !== turn) { FB14.afterConf = turn; slog('fb14PlanAfterConfirm', { turn }); } cancelBeeps(); return true; }
  // v131 (log 15:27 T4: a 330 ms page stall every 500 ms while the plan waited on the worker: each plan-loop try weighed all 24000
  // states, sampled and copied them again): a plan this turn already waits on is left to the worker's answer (fbsDone plans again)
  if (cAt == null && typeof fbsWaiting === 'function' && fbsWaiting(turn)) return true;
  if (cAt == null && FB14.rlJob) return true;     // v326: T3's re-lock is in the workers (fbrlDone plans again)
  // v93 (log a87486a0 attempt 2 T1, 259.67 s: a second plan, target 273, 0.34 s after the bar hid on Cloud Nine's confirm and
  // 0.03 s before that hide was taken as the confirm): the plan's beeps had played, the page's own plan loop asked again. The
  // bar gone on a lever step is a confirm being read: no plan until the hide watch has decided (FB14_C9WAIT)
  if (cAt == null && FB14.hideWatch && FB14.hideWatch.gone && performance.now() - FB14.hideWatch.gone < FB14_C9WAIT) { if (FB14.heldLogged !== FB14.hideWatch.gone) { FB14.heldLogged = FB14.hideWatch.gone; slog('fb14PlanHeld', { turn, goneMs: Math.round(performance.now() - FB14.hideWatch.gone) }); } return true; }
  if (turn === 1 && fb14SkipMode() && !(FB14.pT && FB14.pT[1] != null) && cAt == null) { if (FB14.c9Msg !== FB14.lockN) { FB14.c9Msg = FB14.lockN; slog('fb14SkipFirst', { on: FB14.on }); }
    st.msg = 'T1: Cloud Nine now, no beep for it (hand on Mario, A). Then keep your thumb on A: ' + (FB14.on ? 'the beep says when to press A to skip its message (that A is the lever).' : 'once the seed is read (3-5 s after the Charge) the beep says when to press A to skip its message.'); FB14.plan = { none: 'Cloud Nine first', turn }; cancelBeeps(); fb14Show(); render(); return true; }
  if (!FB14.on && cAt == null && (['capture', 'maps', 'search'].includes(CHG.state) || FB14.refining || FB14.prepBusy)) { st.msg = 'WAIT, searching… The Charge rays are being read (about 3-5 s after the Charge; console Cloud Nine confirms came 4 s after it). Wait on ' + (turn === 1 ? 'Cloud Nine\'s target (hand on Mario)' : 'Lakilester\'s Do Nothing') + ': the beeps, or "No edge", come as soon as the seed is read.'; FB14.plan = { none: 'reading', turn }; fb14Show(); render(); return true; }
  // v147 (e2e FORCE_HIT=1.1, 4 seeds: after T1's hit T2's narrowed read matched the carry, went for the whole fit list (v146), and the
  // page beeped meanwhile on the carry: the true seed was in none of the 4 carries, doubt 0, 8-9 s before the full read's lock): after a
  // hit the carry is not planned on until this Charge's full read has locked (FB14_HOLD_MS at most)
  if (cAt == null && FB14.holdRefine && FB14.holdRefine.turn === turn && performance.now() - FB14.holdRefine.t < FB14_HOLD_MS) { if (FB14.holdLogged !== FB14.holdRefine.t) { FB14.holdLogged = FB14.holdRefine.t; slog('fb14HoldForFull', { turn }); }
    st.msg = 'WAIT on Lakilester\'s Do Nothing: ' + (FB14.hitT != null && FB14.hitT > (FB14.freshT || 0) ? 'Bowser hit last turn' : 'the last lock was ruled out by the coin') + ', so the page waits for this Charge\'s full read (about 5-10 s) before the beep.'; FB14.plan = { none: 'full read', turn }; if (st.plan && st.plan.fb14) { st.plan = null; cancelBeeps(); } fb14Show(); render(); return true; }
  // v322: the carried lock's own full read first (fb14Refine, FB14_FRESH_WAIT_MS at most): no beep on T1's aura splits alone
  { const FP = FB14.freshPend; if (cAt == null && FP && FP.turn === turn && FB14.on && !window.__fb14NoFreshWait) { const age = performance.now() - FP.t;
    if (age < FB14_FRESH_WAIT_MS) { if (FB14.freshLogged !== FP.t) { FB14.freshLogged = FP.t; slog('fb14HoldForFresh', { turn, ms: Math.round(age) }); }
      st.msg = 'WAIT on Lakilester\'s Do Nothing: T' + turn + '\'s Charge is being checked against T1\'s (its full read, about 1-3 s), then the beeps.'; FB14.plan = { none: 'fresh read', turn }; if (st.plan && st.plan.fb14) { st.plan = null; cancelBeeps(); } fb14Show(); render(); return true; }
    if (FB14.freshOver !== FP.t) { FB14.freshOver = FP.t; slog('fb14FreshWaitOver', { turn, ms: Math.round(age) }); } } }
  if (!FB14.on) { st.msg = 'No Final Bowser lock: ' + fb14BlindText(turn) + '.'; FB14.plan = { none: 'no lock', turn }; fb14Show(); if (cAt == null) render(); return true; }
  // v92 (e2e 5eed0fb2: T2's Do Nothing beeped during Bowser's T1 attack, 25 s before T2's Charge, at 95%; e2e 9e3779b9 /
  // 1234abcd: fb14NoDecision on T3 before its Jelly): a lever turn (T3: its Jelly)
  // with a Charge is planned only once that Charge was seen (its frame is in the states); before it the beeps could only be wrong
  if ((stp.chg || turn === 3) && FB14.M[turn] == null && cAt == null) { if (FB14.waitChg !== turn) { FB14.waitChg = turn; slog('fb14WaitCharge', { turn }); } st.msg = 'T' + turn + ': waiting for this turn\'s ' + (turn === 3 ? 'Jammin\' Jelly' : 'Super Charge (its rays are read') + ', then the beeps or "No edge"' + (turn === 3 ? '.' : ').'); FB14.plan = { none: 'charge', turn }; cancelBeeps(); fb14Show(); render(); return true; }
  if (FB14.pendChg && cAt == null) { st.msg = 'WAIT, searching… this turn\'s Charge rays are being read. Wait on ' + (turn === 1 ? 'Cloud Nine\'s target (hand on Mario)' : 'Lakilester\'s Do Nothing') + '.'; FB14.plan = { none: 'reading', turn }; fb14Show(); render(); return true; }
  if (cAt == null && fb14Behind(performance.now())) { FB14.cuPlan = true; fb14CatchLoop(); return true; }     // v134: the prefetch catches the states up first (v204: fb14CatchLoop steps them between pictures too: a frame-less stretch, a slow page, still catches up, not one 300-500 ms step after FB14_CATCH_MAX)
  const now = performance.now(), h = cAt != null ? cAt : fb14Horizon(now); fb14Advance(h);
  const EV0 = cAt == null && !window.__fb14WeighTest && fb14HasV() ? fb14Weigh(h, true) : null, L0 = EV0 && EV0.list.length ? fb14Sample(EV0.list, FB14_NSAMPLE) : null;     // v100: the same plan without the picture's evidence (logged)
  const Wg = (window.__fb14WeighTest || fb14Weigh)(h); FB14.doubt = Wg.doubt;     // (__fb14WeighTest: tests only, v91 hysteresis)
  // v76: every state ruled out = the carried seed is gone (an off-route turn: an item instead of Charge / Cloud Nine, an
  // unblocked attack, a Life Shroom; or a carry from an earlier attempt). Say so once and let the next Charge lock afresh
  // (log 1794071163309, attempt A: no edge at doubt 1 for the rest of the fight).
  if (turn === 3 && cAt == null && (!Wg.list.length || Wg.doubt >= FB14_EDGE_ON) && !FB14.relockTried && fb14RescueBusy()) { const R = FB14.rescue;     // v329: T2's own read first (fb14RescueRun), FB14_RESCUE_WAIT_MS at most
    if (R.needT == null) { R.needT = performance.now(); slog('fb14RescueWait', { turn, state: R.state, doubt: +Wg.doubt.toFixed(3), states: Wg.list.length }); }
    if (performance.now() - R.needT < FB14_RESCUE_WAIT_MS) { st.msg = 'WAIT on T3\'s Do Nothing: the states from T2 do not fit what was seen since' + (FB14.hits && FB14.hits[2] ? ' (Bowser hit on T2)' : '') + ', so the page is reading T2\'s Charge again to re-lock T3 (a few seconds).'; FB14.plan = { none: 'rescue', turn }; if (st.plan && st.plan.fb14) { st.plan = null; cancelBeeps(); } fb14Show(); render(); return true; }
    if (!R.waitOver) { R.waitOver = true; slog('fb14RescueWaitOver', { turn, ms: Math.round(performance.now() - R.needT), state: R.state }); } }
  if (turn === 3 && cAt == null && (!Wg.list.length || Wg.doubt >= FB14_EDGE_ON)) { const rl = typeof fb14RlBegin === 'function' ? fb14RlBegin(h) : fb14Relock3(h);     // v326: 'pending' = in the workers (fb14_relockw.js: the plan again when it is in)
    if (rl === 'pending') { st.msg = 'WAIT on T3\'s Do Nothing: the carry did not fit, the page is re-locking T3 from T2\'s lock (under a second).'; FB14.plan = { none: 'relock', turn }; fb14Show(); render(); return true; }
    if (rl) { const W2 = fb14Weigh(h); Wg.list = W2.list; Wg.doubt = W2.doubt; Wg.sum = W2.sum; FB14.doubt = W2.doubt; } }
  if (!Wg.list.length && FB14.gone) { fb14CarryGone(); st.msg = 'The carried seed is gone: what the page saw since the last lock does not fit the route (an item or Life Shroom instead of Charge / Cloud Nine, an unblocked attack, or a lock from an earlier attempt). The next Super Charge locks again. ' + fb14BlindText(turn)[0].toUpperCase() + fb14BlindText(turn).slice(1) + '.'; FB14.plan = { none: 'gone', turn }; fb14Show(); if (cAt == null) render(); return true; }
  // v91 (log 28b4ae32 T2: 13 s at doubt 0.47-0.78, three plans and three cancels, "No edge" every 0.5 s): hysteresis. After
  // "No edge" a plan needs the doubt under FB14_EDGE_ON; a running plan (a replan) holds to FB14_EDGE_OFF
  const offNow = FB14.noEdge && FB14.noEdge[turn], lim = FB14.prevPlan && FB14.prevPlan.fb14 === turn ? FB14_EDGE_OFF : offNow ? FB14_EDGE_ON : 0.5;
  // v106 (console fb1010 T2: the Charge locked carried, 5443 of the 6994 carried states drew its rays, then the coin's doubt
  // 0.82 gave "No edge" and nothing else; the runner went blind and was hit): when this turn's Charge agreed with the carry,
  // a coin that disagrees no longer removes the plan. The plan is made on the states as weighed, its claim carrying the
  // whole doubt ((1 - d) x share + d x blind: about blind plus the states' edge), with a visible warning; under blind + 3%
  // it is a visible "No edge (the coin disagrees)"
  const coinWarn = Wg.list.length > 0 && Wg.doubt >= lim && FB14.how === 'carried' && FB14.M[turn] != null && stp.chg && !skp;
  if (coinWarn && cAt == null && FB14.coinWarnLog !== turn) { FB14.coinWarnLog = turn; slog('fb14CoinWarn', { turn, doubt: +Wg.doubt.toFixed(3), states: Wg.list.length, lim }); }
  if (!coinWarn && (!Wg.list.length || Wg.doubt >= lim)) { st.msg = turn === 3 && FB14.relockTried && !window.__fb14NoT3Rescue ? fb14T3NoLockText(Wg) : 'No edge yet: the coin does not confirm the Final Bowser lock (the beeps come if it does). ' + fb14BlindText(turn)[0].toUpperCase() + fb14BlindText(turn).slice(1) + '.'; FB14.plan = { none: 'doubt', turn, doubt: Wg.doubt }; if (!offNow) slog('fb14NoEdge', { turn, doubt: +Wg.doubt.toFixed(3), states: Wg.list.length, lim }); FB14.noEdge = FB14.noEdge || {}; FB14.noEdge[turn] = true; fb14Show(); if (cAt == null) { cancelBeeps(); render(); } return true; }
  const rate = fbRate(); let W = Math.max(0, Math.round(num('zwwin') * 1000 / rate));
  let from = cAt != null ? Math.ceil(cAt + num('lead') * 1000 / rate + 1) : Math.max(h + 1, Math.ceil(fbPic(now) + 1));
  if (cAt == null) for (let i = 0; i < 600 && fbPressT(from) < (typeof earliestPressShow === 'function' ? earliestPressShow(now + FB14_PLAN_MS, planShown(now)) : earliestPress(now + FB14_PLAN_MS)); i++) from++;     // v325: a new plan (none on screen) TL_LEAD_MS to its first beep     // v106: + the plan's own time (fb1006 T3: the first beep was past when scheduled)
  // v163 (console 11-26 11:13 T4: a 95% plan on 2199, 1.8 s ahead; a replan's window began past it - a new plan's lead - and moved the beep
  // a second later to 2229): the anchor's frame stays in reach while its beeps can still all play (first beep after the plan's own time)
  { const A0 = FB14.anchor && FB14.anchor[turn]; if (cAt == null && !skp && A0 != null && A0 < from && fbPressT(A0) - (nBeeps() - 1) * Math.min(num('gapms') || 500, 500) > now + FB14_PLAN_MS + 60) { if (FB14.anchorReachLog !== turn + ':' + A0) { FB14.anchorReachLog = turn + ':' + A0; slog('fb14AnchorInReach', { turn, anchor: A0, from }); } from = A0; } }
  // v101 (e2e 9e3779b9 T2: the carried lock in 3.5 s planned M + 166, 3 frames before the runner could be on Do Nothing; Bowser
  // hit on M + 169): a Charge turn's Do Nothing is not planned before FB14_DNMIN after its Charge (the e2e's partner menus with
  // the popup closed on + 78 .. + 100: the earliest confirm M + 157 .. + 174; console confirms with no beep 5.2-5.9 s after the hide)
  if (!skp && stp.chg && FB14.M[turn] != null && from < FB14.M[turn] + FB14_DNMIN) { from = FB14.M[turn] + FB14_DNMIN; if (FB14.dnMinLog !== turn) { FB14.dnMinLog = turn; slog('fb14DnMin', { turn, from }); } }
  // v101: the skip's frames are the message's (P + 258 .. P + 311 of the box onset's P, else of Cloud Nine's reading): the
  // whole window, FB14_SKIP_M frames in from each end
  if (skp) { const [w0, w1] = fb14SkipWin(); from = Math.max(from, w0); W = w1 - from;
    // v176 (console 11-26 18:59 T1: the lock came 8 s in, the plan aimed 441 of 437-442; the box's onset put the window's end at 440 and the
    // replan, starting a new plan's lead on, called the window over with 440 still 1.85 s off): a replan (FB14.prevPlan) may start as soon as
    // a whole beep series still fits
    if (W < 0 && cAt == null && FB14.prevPlan) { let f2 = Math.max(w0, Math.ceil(fbPic(now) + 1)); const g = Math.min(num('gapms') || 500, 500); for (let i = 0; i < 300 && fbPressT(f2) - (nBeeps() - 1) * g <= now + FB14_PLAN_MS + 60; i++) f2++;
      if (f2 <= w1) { slog('fb14SkipReach', { from, to: f2, end: w1 }); from = f2; W = w1 - from; } }
    if (W < 0) { const pl = { none: 'the message window is over', turn, sk: true }; FB14.plan = pl; if (cAt != null) return pl; st.msg = 'No edge: Cloud Nine\'s message window is over. ' + fb14BlindText(1)[0].toUpperCase() + fb14BlindText(1).slice(1) + '.'; slog('fb14NoEdge', { turn, why: 'skip window over' }); cancelBeeps(); fb14Show(); render(); return true; } }
  const L = fb14Sample(Wg.list, FB14_NSAMPLE), PD = fb14PD(cAt != null ? PRESS_ERR : pressDist(), turn, skp), D = Math.max(...PD.map(x => Math.abs(x[0]))), X = 10;
  const keyT = turn >= 2 && turn <= 4 && !skp && cAt == null && !window.__noKeyLater, keyS = turn === 4 ? FB14_KEY_S4 : FB14_KEY_S, KF = keyT ? Math.round(keyS * 1000 / fbRate()) : 0;     // v124: T4 (the wave must miss Mario) may wait FB14_KEY_S more for a 90% frame (zwChoose's key look-ahead); v126: T2 and T3 too (the runner: T2-T7 menus can wait; T1's Lakilester menu closes by itself, so not T1)
  const live = cAt == null && typeof fbsOn === 'function' && fbsOn(); if (live) fbsBegin();
  // v260 (console 12-09 14:45 Ultra Boots T1-T4 and T6, the runner: "the timer didnt show for some of them"): the plan's frames began at
  // from, the beeps' lead (1.5-2 s) ahead of now and later still on a key-later frame, while the strip shows now to now + its zoom, so it
  // stayed empty (or a few cells at its right end) for the 2-6 s from the plan to the window's first second. As v258's T7: the shares are
  // worked out from just before now (a0; shown on the strip, never beeped: zwChoose still starts at from), not before the states' horizon,
  // the turn's Do Nothing minimum or the skip's message window
  const a0 = cAt != null || window.__noStripPast ? from - D : Math.min(from - D, Math.max(h + 1, Math.floor(fbPic(now)) - FB14_PAST, skp ? fb14SkipWin()[0] : -1e9, !skp && stp.chg && FB14.M[turn] != null ? FB14.M[turn] + FB14_DNMIN : -1e9));
  const t1 = performance.now(), share = fb14ShareU(L, a0, from + W + KF + X + D, turn), ms = Math.round(performance.now() - t1);
  if (live) {     // v129: the anchor's / broad check's states and the plan-without-the-picture's, over the same frames, in the same round
    const B = FB14.states.filter(S => S.err == null || S.err <= FB_MAXERR); if (B.length > Wg.list.length && !window.__fb14NoBroad) fb14ShareU(fb14Sample(B, FB14_NSAMPLE, true), a0, from + W + KF + X + D, turn);
    if (L0) fb14ShareU(L0, a0, from + W + KF + X + D, turn);
    if (fbsEnd(turn)) { st.msg = 'Planning T' + turn + ' (in the background)…'; fb14Show(); render(); return true; } }
  const prof = { id: 'fb14', key: keyT ? keyS : 0, share: (a, b) => (a === a0 && b === from + W + KF + X + D ? share : share.slice(a - a0, b - a0 + 1)) };
  // v101 (e2e 2b7e1516 T1: zwChoose's "later" reach picked + 315, past the message: a skip that does nothing): a skip plan's frames
  // are held inside the message's window (zwChoose lim)
  const dEff = fb14DoubtFloor(turn, Wg.doubt), C = zwChoose(L, from, W, PD, prof, { d: dEff, b3: fb14Blind(turn), b4: 0 }, undefined, skp ? { lo: from, hi: from + W } : undefined);
  if (EV0) fb14EvLog(turn, EV0, Wg, L0, C, from, W, X, D, PD);
  if (cAt == null || window.__fb14ReplanTest) fb14Anchor(C, from, W, turn, PD, Wg.list.length);
  if (!window.__fb14WeighTest) fb14Broad(C, Wg, turn, dEff, PD);     // v104: the claim no higher than every state the coin has not ruled out supports
  // v109 (console fb0727 T3: Bowser's attack cut the states 132 -> 6, a 5-frame window for them, but every state the coin had not
  // ruled out gave 0.435 there, under blind 0.495; pressed on it, hit): a plan whose claim is under blind is no plan
  // v110 (hh, log v109b T2: "No edge" at 0.48 / 0.40, then a replan 0.7 s later beeped 808, 1 frame, pp 0.506 just over blind
  // 0.495 but 0.41 with the press spread; pressed on 808, Bowser hit): the realistic chance must clear blind too
  if (!C.none && C.target != null && C.p != null && C.p < fb14Blind(turn) && !coinWarn) { if (cAt == null) slog('fb14UnderBlind', { turn, target: C.target, p: +C.p.toFixed(3), blind: fb14Blind(turn), realistic: true }); C.none = 'edge'; }
  if (!C.none && C.target != null && C.pp != null && C.pp < fb14Blind(turn) && !coinWarn) { if (cAt == null) slog('fb14UnderBlind', { turn, target: C.target, pp: +C.pp.toFixed(3), blind: fb14Blind(turn), kept: Wg.list.length }); C.none = 'edge'; }
  // v101 (diagnostic, the e2e's truth trace only): the true states' own share around the planned frame (v102: after the anchor,
  // the frame the beeps aim at; pp the plan's claim there)
  if (window.__fb14seeds && !C.none && C.target != null) { const Tl = Wg.list.filter(S => fb14IsTrue(S)), TlS = Tl.filter(fb14IsTrueS), nS = TlS.length, allS = FB14.states.filter(fb14IsTrueS), nAll = allS.length; if (allS.length) FB14.tRef = fbClone(allS[0]); else if (FB14.tRef) fb14TruthDiv(h); if (Tl.length) { const sh = fb14Share(Tl, C.target - 2, C.target + 2, turn, skp ? 'skip' : fb14Kind(turn)); const by = {}; for (const S of Tl) { const k = S.p1 + '/' + S.l; (by[k] = by[k] || []).push(S); } const per = {}; for (const k in by) per[k] = Array.from(fb14Share(by[k], C.target - 2, C.target + 2, turn, skp ? 'skip' : fb14Kind(turn))).map(x => +x.toFixed(2));
    slog('fb14TruthPlan', { turn, target: C.target, pp: +C.pp.toFixed(3), fresh: FB14.how !== 'carried', n: Tl.length, nS, nAll, topK: fb14TruthTop(Wg.list), topA: fb14TruthTop(FB14.states), why: nS ? undefined : fb14TruthWhy(h), shS: nS ? Array.from(fb14ShareSync(TlS, C.target - 2, C.target + 2, turn, skp ? 'skip' : fb14Kind(turn))).map(x => +x.toFixed(2)) : undefined, sh: Array.from(sh).map(x => +x.toFixed(2)), p1: [...new Set(Tl.map(S => S.p1))].slice(0, 8), per }); } else slog('fb14TruthPlan', { turn, target: C.target, pp: +C.pp.toFixed(3), fresh: FB14.how !== 'carried', n: 0, nS: 0, nAll, topA: fb14TruthTop(FB14.states), why: fb14TruthWhy(h) }); }
  if (coinWarn && !C.none && C.pp < fb14Blind(turn) + FB14_COINWARN_GAIN) C.none = 'coin';
  if (coinWarn && !C.none && turn === 4) C.none = 'coin';     // v177 (console 11-26 19:14: T4 beeped with the coin disagreeing, 0.80, and no wave came): T4 does not beep on a disputed lock
  if (C.none === 'coin') { const pl = { none: 'coin', turn, best: C.pp, doubt: +Wg.doubt.toFixed(3), coinWarn: true }; FB14.plan = pl; if (cAt != null) return pl;
    st.msg = 'No edge (the coin disagrees): this turn\'s Charge agreed with the carried seed, but the coin since does not (' + Math.round(100 * Wg.doubt) + '% that the states are off). The best frame would be ' + Math.round(100 * (C.pp || 0)) + '%, no better than blind. ' + fb14BlindText(turn)[0].toUpperCase() + fb14BlindText(turn).slice(1) + '.'; slog('fb14NoEdge', { turn, why: 'coin', best: +(C.pp || 0).toFixed(3), doubt: +Wg.doubt.toFixed(3) }); cancelBeeps(); fb14Show(); render(); return true; }
  if (C.none) { const pl = { none: C.none, turn, best: C.pp, spread: C.p }; FB14.plan = pl; if (cAt != null) return pl;
    st.msg = 'No edge: ' + Wg.list.length + ' possible states and no frame in the next ' + num('zwwin') + ' s works for enough of them with a perfect press (best ' + Math.round(100 * (C.pp || 0)) + '%). ' + fb14BlindText(turn)[0].toUpperCase() + fb14BlindText(turn).slice(1) + '.'; slog('fb14NoEdge', { turn, best: C.pp, spread: C.p }); cancelBeeps(); fb14Show(); render(); return true; }
  const pl = { turn, sk: skp || undefined, target: C.target, p: C.p, pp: C.pp, win: C.w.length, pStates: C.pStates, doubt: +Wg.doubt.toFixed(3), floor: dEff > Wg.doubt ? +dEff.toFixed(3) : undefined, fresh: FB14.fresh ? true : undefined, relock: FB14.relock || undefined, states: Wg.list.length, broad: C.broad, ms, from, W, w: C.w, tPress: fbPressT(C.target), blind: fb14Blind(turn), coinWarn: coinWarn || undefined };
  const plan0 = FB14.plan; FB14.plan = pl; if (cAt != null) return pl;
  if (FB14.noEdge) FB14.noEdge[turn] = false;
  // v227 (console 12-03 16:11 T3: four replans on new bolts kept 1943 / 1942 at the same press time, yet each cut and restarted the beeps):
  // a replan outside a refine (no prevPlan) compares with the plan now beeping
  const prev = FB14.prevPlan || (st.plan && st.plan.fb14 === turn && !st.plan.stopped ? st.plan : null), same = prev && prev.target === C.target && Math.abs(prev.tPress - pl.tPress) < 5;   // v76: a replan on the same frame keeps the beeps already scheduled
  // v106 (fb1006 T3: a plan's first beep fell before it was scheduled, two beeps, then a new series): a series plays whole or
  // not at all; one that has begun is never replaced (the plan stays the old one)
  if (!same && typeof beepsInFlight === 'function' && beepsInFlight() && st.plan && st.plan.fb14) { slog('fb14ReplanHeld', { turn, target: C.target, kept: st.plan.target }); FB14.plan = plan0; return true; }
  if (!same) { cancelBeeps(); if (playBeeps(pl.tPress) === false) { slog('fb14PlanNoBeeps', { turn, target: C.target }); FB14.plan = { none: 'countdown', turn }; st.plan = null; return true; } } else slog('fb14SameTarget', { target: C.target });
  const tLast = FB14.t0 + (fb14Bias() - 1.2) * rate - num('vlag');      // pressTime(tLast, rate, F) = fbPressT(F)
  // v159 (console 11-26 10:43 T2: keyLater's 1324, past the window's 1249..1279 + 30: the strip went blank before the beep, the press
  // at 1321.8 - inside the plan's 1316..1341 - was read "2.2 frames early" with a chance of 0): the strip and the tables reach the target
  const Wv = Math.max(W, C.w && C.w.end != null ? C.w.end - from : 0, C.target - from);
  const a = C.a, F0 = Math.min(from - 30, a0), sv = F => (F >= a && F <= C.b ? C.share[F - a] : F < a && F >= a0 ? share[F - a0] : null);     // v260: before a, the shown-only frames from a0
  const tab = []; for (let F = F0; F <= from + Wv + 30; F++) { const v = sv(F); tab.push(v != null && v >= 0.5); }
  const chance = []; for (let F = F0; F <= from + Wv + 30; F++) { let v = 0; if (sv(F) != null) for (const [dd, q] of PD) v += q * (sv(F + dd) || 0); chance.push((1 - dEff) * v + dEff * (pl.blind || 0.3)); }
  const frameP = []; for (let F = F0; F <= from + Wv + 30; F++) frameP.push((1 - dEff) * (sv(F) || 0) + dEff * (pl.blind || 0.3));     // v156: each frame's own chance (the % box after a press)     // v130 (11:21 run, T3: the % box said 100% for the frame hit; the plan's 82%): the floored doubt, as the plan's own odds     // v112 (4): the strip's shading
  st.plan = { tMade: now, w: C.w, target: C.target, tPress: pl.tPress, tLast, rate, carried: true, from, to: from + Wv, first: F0, prof: 'fb14', tab, tab4: null, chance, frameP, type: C.type, beeps: nBeeps(),
    mix: { p: C.p, pStates: C.pStates, pp: C.pp, ppStates: C.ppStates, win: C.w.length, doubt: pl.doubt, floor: pl.floor, groups: Wg.list.length, zw: true, fb14: turn, warn: coinWarn ? 'the coin disagrees with the carried seed (' + Math.round(100 * Wg.doubt) + '% off): a lower chance, about blind plus the states\' edge.' : undefined }, PD, zwAbs: C.target, fb14: turn, bias: fb14Bias(), sk: skp, lever: skp ? 'fb14sk' : 'fb14', freshCap: !!pl.fresh, coinWarn };
  Object.defineProperty(st.plan, 'L', { value: L, enumerable: false });      // v98: the tick re-scores this sample
  FB14.plans = (FB14.plans || []).concat([{ turn, target: C.target, tMade: now, tPress: pl.tPress, bias: fb14Bias(), sk: skp || undefined }]).slice(-20);
  st.msg = null; slog('fb14Plan', pl); fb14Show(); render(); return true;
}
/* v96 (log 0dfd444d T2: plans 205 -> 214 -> 227 within 0.7 s of the stream lock; the runner pressed 229 on the last): after
 * this turn's first plan the target does not chase later frames. A replan keeps the frame the runner is already counting on
 * while it still works (perfect press at the edge and within FB14_ANCHOR_TOL of the best frame in reach); otherwise it takes
 * the workable frame nearest to it (ties: the earlier), not the best of the whole next second. FB14.anchor[turn] holds the
 * first planned frame of the turn. */
const FB14_ANCHOR_TOL = 0.1, FB14_NSAMPLE = 300, FB14_PLAN_MS = 250, FB14_COINWARN_GAIN = 0.03;
const FB14_PAST = 12;     // v260: frames before now on the strip (fb14Plan's a0)
/* v98 (logs c6469b35, 7483f3b1 and the v89 e2e 1234abcd): T3 has failed on every console attempt that reached it with a
 * carry: the coin dropped every carried state between T2's confirm and T3's lever (c6469b35: shines 4-7 frames after the
 * frames the states give), or the states all agreed and T3 planned at 100% on a frame Bowser hit (7483f3b1: 1434, window 4,
 * doubt 0, pressed -0.37). The model replays the emulator exactly from T2's confirm to T3's lever (chain logs, also with the
 * Jelly at the first Mario menu: fb2_route/chain_log.py KMIN), so what differs on console is not pinned yet. Until it is, T3's
 * claim keeps at least FB14_T3_FLOOR of the blind chance (at most about 82%; a re-lock FB14_T3_RELOCK, about 77%): never a
 * 100% T3 beep. */
const FB14_T3_FLOOR = 0.35, FB14_T3_RELOCK = 0.45, FB14_SNAP = 1500, FB14_WIDE = [-3, 7];
const FB14_RL_N = [[-4, 0.03], [-3, 0.06], [-2, 0.12], [-1, 0.18], [0, 0.22], [1, 0.18], [2, 0.12], [3, 0.06], [4, 0.03]], FB14_RL_J = [[-2, 0.1], [-1, 0.2], [0, 0.4], [1, 0.2], [2, 0.1]];
/* v102 (the user: "never beep a confident wrong answer"): a fresh lock (no carried state drew its rays: T1, a lock after a hit
 * or a dropped carry) rests on one Charge read alone until a coin shine after its rays is seen (the states that survive it
 * explain it: an unexplained shine costs a state ZW_FALSE). Until then its doubt is at least FB14_FRESH_D, so its claim stays
 * under 95% (1 - 0.1 x (1 - blind): T2 0.95, T4 0.94) and the plan is made again (fb14Refine, under FB14_UP) once the coin
 * confirms it. A carried lock (two reads agreeing on one stream) is not capped. */
// v104: 0.12 (was 0.1: T2's cap 0.9495 shows as "95%" on the page; now 0.939, T4 0.927)
const FB14_FRESH_D = 0.12;
function fb14FreshOpen(h) { const Fr = FB14.fresh; if (!Fr) return false; const hh = h != null ? h : fb14Horizon(performance.now()); for (const t of FB14.taps) { const x = fbPic(t) - 4.8; if (x > Fr.F && x < hh) { FB14.fresh = null; slog('fb14FreshConfirmed', { turn: Fr.turn, F: Fr.F, shine: +x.toFixed(1) }); return false; } } return true; }
/* v104 (e2e PLANCHECK, 9e3779b9 T2 after the hit: a fresh lock of 22 states, none of them the truth on the per-frame check,
 * the coin "confirmed" it on its first shine and it planned at 100% on a frame Bowser hit): one shine cannot tell the truth
 * from a state a coin check apart. A fresh lock after T1 keeps FB14_FRESH_D until a later Charge locks carried (two reads on
 * one stream); T1 as v102 (capped until the coin, its claims stay under 95% anyway). */
function fb14DoubtFloor(turn, d) { if (fb14FreshOpen() || (turn > 1 && FB14.how === 'fresh')) d = Math.max(d, FB14_FRESH_D); return turn === 3 ? Math.max(d, FB14.relock === 3 ? FB14_T3_RELOCK : FB14_T3_FLOOR) : d; }
/* v98: T3 has no Charge to lock on. When the carry is gone or contradicted there (the coin), the states of T2's lock
 * (FB14.snap2: on the stream from that lock) are taken again with T2's Do Nothing confirm and T3's Jelly at wider shifts and
 * the coin matched in a wider window (FB14_WIDE): a coin-based re-lock on the stream, planned under FB14_T3_RELOCK, or the
 * carry is dropped as before. Once per attempt's T2 lock. */
function fb14Relock3(h) { const J = fb14Relock3Prep(h); if (!J) return false; fb14Relock3Run(J); return fb14Relock3Fin(J); }
// v326 (console 12-19 08:55: a 1.9 s task here, 1.64 s of it stepping the re-locked 12000 states ~850 frames): the re-lock in three parts,
// the middle one (fb14Relock3Run: the states to the horizon, then the slam guard's copies) also in workers (fb14_relockw.js fb14RlBegin)
function fb14Relock3Prep(h) { const J = fb14Relock3Start(h); if (!J) return null; for (let i = 0; i < J.xs.length; i++) fb14Relock3Input(J, i); return J; }
// the stream from T2's lock: its states (weights summed to 1), then each input at the wide shifts (fb14Relock3Input), on J.L
function fb14Relock3Start(h) {
  fb14Sync();     // v327: a pending lock tail first
  const S2 = FB14.snap2; if (!S2 || FB14.relockTried || !S2.states.length) return null;
  FB14.relockTried = true;
  const xs = (FB14.inputs || []).filter(x => (x.turn === 2 && x.kind === 'nothing') || (x.turn === 3 && x.kind === 'jelly')).map(x => Object.assign({}, x, { F: x.t != null && FB14.t0 != null ? Math.round(fbPic(x.t) - (x.off || 0)) : x.F })).sort((a, b) => a.F - b.F);
  if (!xs.some(x => x.turn === 2)) { slog('fb14RelockNone', { turn: 3, why: 'no T2 confirm' }); return null; }
  const sum0 = S2.states.reduce((a, S) => a + S.w, 0) || 1, L = S2.states.map(S => { const T = fbClone(S); T.w = S.w / sum0; T.lw = 1; T.err = 0; return T; });
  return { h, hh: FB14.pendChg ? Math.min(h, FB14.pendChg.M + 10) : h, L, keepSt: FB14.states, wasOn: FB14.on, S2, xs, nIn: 0 };     // (hh: fb14Advance's horizon)
}
function fb14Relock3Input(J, i) {
  const x = J.xs[i], sh = x.kind === 'nothing' ? FB14_RL_N : FB14_RL_J, sv = FB14.states, on = FB14.on, before = FB14.inputs;
  FB14.states = J.L; FB14.on = true; fb14Input(x.kind, x.F, x.turn, sh, x.t, x.off); FB14.inputs = before; J.L = FB14.states; FB14.states = sv; FB14.on = on; J.nIn = i + 1;
}
function fb14Relock3Run(J) { const sv = FB14.states; FB14.states = J.L; for (const S of J.L) fbRun(S, J.hh - S.l); fb14Adopt(J.hh); FB14.states = sv; }
function fb14Relock3Fin(J) {
  const h = J.h, keepSt = J.keepSt; FB14.on = true; FB14.states = J.L;
  FB14.wide = true; FB14.gone = false; FB14.allOutLogged = false;
  const W = fb14Weigh(h);
  if (!W.list.length) { slog('fb14RelockNone', { turn: 3, states: FB14.states.length, why: 'the coin' }); FB14.wide = false; FB14.states = keepSt; FB14.on = J.wasOn; FB14.gone = !keepSt.length || FB14.gone; return false; }
  FB14.states = W.list; FB14.relock = 3; FB14.bg = FB14_T3_RELOCK / (1 - FB14_T3_RELOCK); FB14.bgFrom = h; FB14.anchor = {};
  slog('fb14Relock', { turn: 3, from: J.S2.M, states: W.list.length, doubt: +W.doubt.toFixed(3), inputs: J.xs.map(x => x.kind + x.F) });
  return true;
}
/* v329 (console 12-19 08:55: "work on the T3 plan when T2 goes wrong"): T3 has no Charge of its own, so when the states carried into it do
 * not fit (fb14Plan: doubt FB14_EDGE_ON or more) its only lock is the re-lock from T2's lock (fb14Relock3, FB14.snap2). On 08:55 T2's lock
 * was the narrowed carried one: T1's aura splits only. Its own full read (this Charge's fits and the joint aura fit over T1's and T2's rays,
 * FB14_CARRY_FRESH) was held 2.0 s before the press (v205's quiet rule, fb14FreshQuiet) and dropped, so the re-lock had only the states
 * carried from T1 (T1's aura splits); the coin after the hit ruled them out: doubt 0.997, no plan, T4's carry 0 of 526. Replayed on the log's
 * clock with T2's own fits added the re-lock fits (253 states, doubt 0) and T4's Charge matches 500 of the 516 states carried from T3.
 * Now a carried T2 read the quiet rule holds is queued (fb14RescueQueue)
 * and run again once T2's press is in (its own workers, the fits, the joint; the fresh states built in FB14_PREP_MS slices), off the plans:
 * the fits go only into T2's snapshot (the same share as a carried lock's fresh fits, FB14_HIT_FRESH; the likeliest FB14_SNAP kept), which
 * only T3's re-lock reads. T3's re-lock waits for it (FB14_RESCUE_WAIT_MS at most) and runs again when it lands after a re-lock that
 * found nothing. Nothing else reads it: a T3 whose carried states fit plans exactly as before. window.__fb14NoT3Rescue: v328's. */
const FB14_RESCUE_WAIT_MS = 8000, FB14_RESCUE_POLL_MS = 250, FB14_RESCUE_MAX_MS = 40000;
function fb14RescueQueue(res, G, at, done) {
  if (window.__fb14NoT3Rescue) return; const s = fb14Step(), turn = s && s.fb14; if (turn !== 2 || !FB14.on || FB14.M[2] == null) return;
  if (FB14.rescue && FB14.rescue.M === FB14.M[2] && FB14.rescue.lockN === FB14.lockN) return;
  const R = FB14.rescue = { turn, M: FB14.M[2], lockN: FB14.lockN, res, G, cen: CHG.cen, menuT: FB14.menuT, trigT: CHG.trig ? CHG.trig.t : res.trigT, at, out: done || null, t: performance.now(), state: 'queued' };
  slog('fb14RescueQueued', { turn, M: R.M, at }); setTimeout(() => fb14RescueTick(R), FB14_RESCUE_POLL_MS);
}
const fb14RescueLive = R => !!R && FB14.rescue === R && FB14.on && FB14.lockN === R.lockN && FB14.M[2] === R.M;
const fb14RescueBusy = () => { const R = FB14.rescue; return !!R && fb14RescueLive(R) && (R.state === 'queued' || R.state === 'running'); };
function fb14RescueTick(R) {
  if (!fb14RescueLive(R) || R.state !== 'queued') { if (FB14.rescue === R && R.state === 'queued') { R.state = 'dropped'; slog('fb14RescueDropped', { turn: R.turn, why: 'a new lock' }); } return; }
  const now = performance.now(), pressed = FB14.pT && FB14.pT[R.turn] != null && FB14.pT[R.turn] > R.t - 3000, s = fb14Step(), past = s && s.fb14 > R.turn;
  if ((pressed || past) && fb14FreshQuiet() == null) { fb14RescueRun(R); return; }
  if (now - R.t > FB14_RESCUE_MAX_MS) { R.state = 'dropped'; slog('fb14RescueDropped', { turn: R.turn, why: 'no press' }); return; }
  setTimeout(() => fb14RescueTick(R), FB14_RESCUE_POLL_MS);
}
async function fb14RescueRun(R) {
  R.state = 'running'; const t0 = performance.now(); let ms = 0, slices = 0;
  try {
    const out = R.out || await fb14Refine1(Object.assign({}, R.res), R.G, { late: true, cen: R.cen, src: FB14.snap2 && FB14.snap2.states.length ? FB14.snap2.states : null }); R.out = null;     // (the joint's candidate patterns: T2's lock's, as when the read is not held)
    if (!fb14RescueLive(R)) { R.state = 'dropped'; slog('fb14RescueDropped', { turn: R.turn, why: 'a new lock' }); return; }
    const H = out && out.fb1 && out.fb1.hyps; if (!H || !H.hy || !H.hy.length || H.light) { R.state = 'none'; slog('fb14RescueNone', { turn: R.turn, why: 'no fits' }); return; }
    const J = out.joint && out.joint.keep && out.joint.keep.size ? out.joint : null, trigT = out.trigT != null ? out.trigT : R.res.trigT;
    const M = Math.round((trigT - FB14.t0) / fbRate() - 16) + (out.joint && out.joint.dM ? out.joint.dM : 0);
    let menuF = R.menuT != null ? Math.min(M, Math.max(M - 450, Math.ceil(fbPic(R.menuT) + 30))) : M;
    const hitF = FB14.hitT != null && FB14.hitT < trigT ? Math.ceil(fbPic(FB14.hitT) + FB14_REVIVE_F) : null; if (hitF != null && hitF > menuF && menuF < M) menuF = M;
    const X = { H, M, P: fb2Patterns(), J, first: false, turn: R.turn, menuF, seen: new Set(), t0f: FB14.t0, rg: fb14RgList(), logs: [] }, g = fb14FreshCore(X); let r;
    for (;;) { const t = performance.now(); do { r = g.next(); } while (!r.done && performance.now() - t < FB14_PREP_MS); ms += performance.now() - t; if (r.done) break; slices++; await chgYieldP(); if (!fb14RescueLive(R)) { R.state = 'dropped'; slog('fb14RescueDropped', { turn: R.turn, why: 'a new lock' }); return; } }
    let fresh = r.value; const S2 = FB14.snap2;
    if (!S2 || !S2.states.length) { R.state = 'none'; slog('fb14RescueNone', { turn: R.turn, why: 'no T2 snapshot' }); return; }
    if (!J) { const cs = new Set(S2.states.map(S => S.c.join(''))), f2 = fresh.filter(S => cs.has(S.c.join(''))); if (f2.length) fresh = f2; }     // (fb14Lock's aura keep)
    if (typeof cphPhaseKeep === 'function') cphPhaseKeep(fresh, t => fbPic(t) - 4.8, 'fb14 T2 rescue', R.trigT, fb14Early());
    const t1 = performance.now(), sf = fresh.reduce((a, S) => a + S.w, 0); if (!fresh.length || !(sf > 0)) { R.state = 'none'; slog('fb14RescueNone', { turn: R.turn, why: 'no fresh states' }); return; }
    // as a carried lock's fresh fits (fb14Lock, FB14_HIT_FRESH of the weight), against the snapshot's carried states; the likeliest FB14_SNAP kept
    const sc = S2.states.reduce((a, S) => a + S.w * (S.lw || 1), 0) || 1, k = FB14_HIT_FRESH / (1 - FB14_HIT_FRESH) * sc / sf;
    fresh.sort((x, y) => y.w - x.w); if (fresh.length > FB14_SNAP) fresh.length = FB14_SNAP;
    for (const S of fresh) { S.w *= k; S.lw = 1; S.err = 0; S.rsc = 1; if (typeof fb14LineId === 'function') S.id = fb14LineId(S); }
    const L = S2.states.concat(fresh).sort((x, y) => y.w * (y.lw || 1) - x.w * (x.lw || 1)).slice(0, FB14_SNAP), nF = L.filter(S => S.rsc).length;
    FB14.snap2 = { states: L, M: S2.M, rescued: nF }; R.state = 'in'; R.tIn = performance.now();
    slog('fb14RescueIn', { turn: R.turn, M, fits: H.hy.length, joint: J ? J.keep.size : 0, fresh: fresh.length, snap: L.length, fromRead: nF, ms: Math.round(ms + performance.now() - t1), slices, wall: Math.round(performance.now() - t0) });
    // a T3 re-lock that ran without it and found nothing: once more on the new snapshot (T3 not pressed yet)
    if (FB14.relockTried && !(FB14.pT && FB14.pT[3] != null) && FB14.plan && FB14.plan.turn === 3 && FB14.plan.none) { FB14.relockTried = false; slog('fb14RescueRelock', { turn: 3, was: FB14.plan.none }); }
    { const s = fb14Step(); if (s && s.fb14 === 3 && FB14.M[3] != null && !(FB14.pT && FB14.pT[3] != null)) setTimeout(() => fb14Plan(), 0); }
  } catch (e) { R.state = 'none'; slog('fb14RescueError', { msg: String(e && e.message || e).slice(0, 160) }); }
}
/* v104 (e2e v103: 3 of 25 plans at 96-100% kept no true state; README v104): the coin's soft weighting (a matched shine x15, a
 * shine read outside a state's -2 .. +4.5 window x0.02) picks among states whose shines come a frame or a coin check apart,
 * and the e2e showed it picking wrong ones (2b7e1516 T2: 117 -> 48 -> 18 kept, then 151 again; 9e3779b9 T2 after the hit: 20
 * -> 8): the claim then rose to 100% on the narrowed set while the doubt, which only counts "off the model", stayed 0. Now
 * the claim is re-scored on every state the coin has not ruled out (ZW_MAXERR errors or fewer, by their prior weight, the
 * coin's soft factors left out) and the plan claims the lower of the two: narrowing never raises a claim above what all the
 * states still possible support. The target is the kept states' (the coin still picks the frame). */
function fb14Broad(C, Wg, turn, d, PD) {
  if (C.none || C.target == null) return C;
  const B = FB14.states.filter(S => S.err <= FB_MAXERR); if (B.length <= Wg.list.length) return C;
  const L = fb14Sample(B, FB14_NSAMPLE, true), Dm = Math.max(...(PD || [[0, 1]]).map(x => Math.abs(x[0])));
  const sh = fb14ShareU(L, C.target - Dm, C.target + Dm, turn), at0 = sh[Dm] || 0, bl = fb14Blind(turn); let v = 0; for (const [dd, q] of (PD || [[0, 1]])) v += q * (sh[dd + Dm] || 0);
  const pp = (1 - d) * at0 + d * bl, p = (1 - d) * v + d * bl; C.broad = { states: B.length, kept: Wg.list.length, pp: +pp.toFixed(3), ppKept: +C.pp.toFixed(3) };
  if (window.__fb14NoBroad) return C;     // (diagnostic: the e2e's before run, NOBROAD=1)
  if (pp < C.pp - 1e-9) { slog('fb14Broad', { turn, target: C.target, pp: +C.pp.toFixed(3), broad: +pp.toFixed(3), states: B.length, kept: Wg.list.length }); C.pp = pp; C.ppStates = at0;
    if (pp < num('zwedge')) C.none = 'broad'; }
  if (p < C.p) { C.p = p; C.pStates = v; }
  return C;
}
/* v106 (console fb1006 T2: a replan moved from a 5-frame window, 0.59 with the press spread, to the nearest frame that cleared
 * pp - tol, a 1-frame window at 0.41, broad 0.49): a replan picks by the realistic chance (the press spread over the kept
 * states' share, no higher than the same over every state the coin has not ruled out, fb14Broad's states) among frames that
 * clear the perfect-press bar; nearness to the turn's first frame only breaks ties within FB14_ANCHOR_RTOL. */
/* v205 (console 11-30 15:12 Phase 2 T2 / T4: a carried lock's background fresh read came in 1.7 / 1.9 s before the press, with the
 * carry at doubt 0.002 / 0: 12000 states rebuilt and caught up (stalls 150-890 ms in the countdown) and, on T2, the clock moved a frame
 * under the beeps): while a plan of this turn is due within FB14_FRESH_QUIET_MS and the carry's doubt is under FB14_FRESH_QUIET_DOUBT,
 * the carry-fresh read stops at its next step and its fits are not added (a doubtful carry still takes them: v200's T4). */
const FB14_FRESH_QUIET_MS = 3000, FB14_FRESH_QUIET_DOUBT = 0.1;
function fb14FreshQuiet() {
  const SP = st.plan; if (!SP || SP.prof !== 'fb14' || SP.stopped || !SP.tPress || SP.fb14 !== (fb14Step() || {}).fb14) return null;
  const dt = SP.tPress - performance.now(); return dt > -300 && dt < FB14_FRESH_QUIET_MS && (FB14.doubt || 0) < FB14_FRESH_QUIET_DOUBT ? dt : null;
}
const FB14_KEEP_SLACK = 0.02, FB14_KEEP_GAIN = 0.06, FB14_KEEP_SOLID = 0.75, FB14_KEEP_GAIN_SOLID = 0.15, FB14_CARRY_FRESH = true, FB14_ANCHOR_RTOL = 0.03, FB14_NARROW_GAIN = 0.1, FB14_FREEZE_MS = 1200;
function fb14Anchor(C, from, W, turn, PD, nKept) {
  FB14.anchor = FB14.anchor || {}; const A = FB14.anchor[turn];
  if (C.none || C.target == null) return C;
  if (A == null) { FB14.anchor[turn] = C.target; return C; }
  // v158 (console 11-26 10:39 T3: keyLater's 1761, 51 frames past the window's end, scored 0.17 here - the broad share stopped at the
  // window's end - and the plan moved 1.9 s before the press to a 1-frame 1710): the window reaches a later target
  W = Math.max(W, C.target - from);
  // v185 (console 11-29 10:55 T2: six plans in 9 s, 1281 -> 1439 -> 1352 -> 1482 -> 1439 -> 1448, each within 0.09 of the last's realistic
  // chance, the runner's countdown jumping 2 s <-> 5 s): a replan keeps the frame now beeping (st.plan) while it works, unless another
  // gains FB14_KEEP_GAIN; that frame stays in the window as long as the shares reach it (keyLater's frames are past W)
  const Pk = st.plan && st.plan.fb14 === turn ? st.plan : FB14.prevPlan && FB14.prevPlan.fb14 === turn ? FB14.prevPlan : null;     // v197 (console 11-29 18:04 T2: a refine clears st.plan first; 1302 -> 1278 -> 1302 in 1.1 s): the refined plan counts
  const K = Pk && Pk.target != null ? Pk.target : null, Dk = Math.max(...(PD || [[0, 1]]).map(x => Math.abs(x[0])));
  if (K != null && K >= from && C.b != null && K + Dk <= C.b) W = Math.max(W, K - from);
  PD = PD || [[0, 1]];
  const bl = fb14Blind(turn), at = c => C.share[c - C.a] || 0, honest = c => (1 - C.doubt) * at(c) + C.doubt * bl, thr = Math.max(num('zwedge'), C.pp - FB14_ANCHOR_TOL);
  const Dm = Math.max(...PD.map(x => Math.abs(x[0])));
  let bsh = null; { const B = FB14.states.filter(S => S.err == null || S.err <= FB_MAXERR); if (B.length > (nKept || 0) && !window.__fb14WeighTest && !window.__fb14NoBroad) { const L = fb14Sample(B, FB14_NSAMPLE, true); bsh = fb14ShareU(L, from - Dm, from + W + Dm, turn); } }
  const real = c => { let v = 0, vb = 0; for (const [d, q] of PD) { v += q * at(c + d); if (bsh) vb += q * (bsh[c + d - (from - Dm)] || 0); } const r = (1 - C.doubt) * v + C.doubt * bl; return bsh ? Math.min(r, (1 - C.doubt) * vb + C.doubt * bl) : r; };
  const cands = []; for (let c = from; c <= from + W; c++) if (honest(c) >= thr - 1e-12) cands.push([c, real(c)]);
  if (C.target >= from && C.target <= from + W && !cands.some(x => x[0] === C.target)) cands.push([C.target, real(C.target)]);
  if (!cands.length) { slog('fb14ReplanMoved', { turn, anchor: A, target: C.target, pp: +C.pp.toFixed(3) }); return C; }
  const rmax = Math.max(...cands.map(x => x[1])); let pick = null;
  // v109 (fb0727 / fb0731: 1-frame coin flips picked where a wider window was as likely): within FB14_ANCHOR_RTOL of the best
  // realistic chance a 1-frame pick gives way to the nearest frame of a 2+ run
  const okA = c => honest(c) >= thr - 1e-12, runL = c => { let s0 = c, e0 = c; while (s0 - 1 >= from && okA(s0 - 1)) s0--; while (e0 + 1 <= from + W && okA(e0 + 1)) e0++; return e0 - s0 + 1; };
  const near = (c, p) => p == null || Math.abs(c - A) < Math.abs(p - A) || (Math.abs(c - A) === Math.abs(p - A) && c < p);
  for (const [c, r] of cands) { if (r < rmax - FB14_ANCHOR_RTOL - 1e-12) continue; if (near(c, pick)) pick = c; }
  if (pick != null && runL(pick) === 1) { let p2 = null; for (const [c, r] of cands) if (r >= rmax - FB14_ANCHOR_RTOL - 1e-12 && runL(c) >= 2 && near(c, p2)) p2 = c; if (p2 != null) pick = p2; }     // a 1-frame pick only when no 2+ run is as likely
  // v160 (console 11-26 10:52 T3: 2.2 s before the press a replan left the runner's 3-frame 1486 for a 1-frame 1464, 0.67 against 0.62 for
  // the best 2+ run; pressed 1 late, hit): a replan keeps the anchor's frame over a narrower pick unless it gains FB14_NARROW_GAIN
  if (pick != null && A !== pick && A >= from && A <= from + W && okA(A) && runL(pick) < runL(A) && real(pick) < real(A) + FB14_NARROW_GAIN) { slog('fb14ReplanKeptWide', { turn, anchor: A, runA: runL(A), realA: +real(A).toFixed(3), pick, runP: runL(pick), realP: +real(pick).toFixed(3) }); pick = A; }
  // v227 (console 12-03 16:11 T3: 1817 -> 1943 -> 1817 -> 1943, the beeping 1943 left for the anchor's 1817 on a 0.04 lower chance, the
  // runner hearing the countdown restart each time): a beeping frame whose perfect-press share fell under the cut still stays while
  // its realistic chance is within FB14_KEEP_SLACK of the pick's
  const Kin = K != null && K >= from && K <= from + W && (C.b == null || K + Dk <= C.b);
  // v304 (console 12-17 16:35 T2: the beeping 1365 at 0.81 left for 1475 at 0.90 2.7 s before its first beep, then back to 1365 2 s later: the
  // runner's countdown jumped 1365 -> 1475 -> 1365): a beeping frame that still holds FB14_KEEP_SOLID gives way only to a gain of
  // FB14_KEEP_GAIN_SOLID; a frame that is now clearly bad (under the cut, or under FB14_KEEP_SOLID) moves as before
  const gainK = Pk && !Pk.stopped && okA(K) && real(K) >= FB14_KEEP_SOLID ? FB14_KEEP_GAIN_SOLID : FB14_KEEP_GAIN;
  if (pick != null && K != null && pick !== K && Kin && (okA(K) ? real(pick) < real(K) + gainK : real(K) >= real(pick) - FB14_KEEP_SLACK)) { slog('fb14ReplanKeptCurrent', { turn, kept: K, realK: +real(K).toFixed(3), pick, realP: +real(pick).toFixed(3), cut: okA(K) ? undefined : true, solid: gainK !== FB14_KEEP_GAIN || undefined }); pick = K; }
  if (pick === C.target) { if (C.target !== A) slog('fb14ReplanMoved', { turn, anchor: A, target: C.target, pp: +C.pp.toFixed(3), real: +real(pick).toFixed(3) }); return C; }
  const okR = c => honest(c) >= thr - 1e-12; let s0 = pick, e0 = pick; while (s0 - 1 >= from && okR(s0 - 1)) s0--; while (e0 + 1 <= from + W && okR(e0 + 1)) e0++;
  slog('fb14ReplanNear', { turn, anchor: A, best: C.target, bestPP: +C.pp.toFixed(3), bestReal: +real(C.target).toFixed(3), target: pick, pp: +honest(pick).toFixed(3), real: +real(pick).toFixed(3), win: e0 - s0 + 1 });
  C.target = pick; C.w = { start: s0, end: e0, length: e0 - s0 + 1 }; C.pp = honest(pick); C.ppStates = at(pick);
  let v = 0; for (const [d, q] of PD) v += q * at(pick + d); C.pStates = v; C.p = (1 - C.doubt) * v + C.doubt * bl;
  return C;
}
/* about 4 times a second with a plan running: the coin may have moved the weights; a planned frame that no longer works
 * for enough of the states stops its beeps (and replans while the beeps still fit) */
/* v108 (console fb1548 T4: fb14Refine dropped the plan, the replan returned early on a "WAIT, searching" path and left the old
 * plan's beeps scheduled with no plan: the next replans made targets 231 and 255): a replan that leaves no plan while the old
 * plan's beeps are still scheduled keeps the old plan (its beeps are what the runner hears) */
/* v339 (console 12-21 17:01 T2: a 173 ms task - the tick's refine replanned on 12000 states, "No edge", and the same picture's target screen
 * then ran autoPlan, which made the same plan again, "No edge" a second time): a Final Bowser plan already made in this task is not made again
 * by autoPlan (nothing it reads has changed). window.__fb14AutoPlanTwice: v338 */
function fb14PlanMark() { if (FB14.planTask) return; FB14.planTask = true; (typeof queueMicrotask === 'function' ? queueMicrotask : f => Promise.resolve().then(f))(() => { FB14.planTask = false; }); }
const fb14PlanRan = () => !!(FB14.planTask && !window.__fb14AutoPlanTwice);
function fb14KeepIfOrphan(P, why) {
  if (st.plan || !P || typeof beepT === 'undefined' || !beepT.some(t => Math.abs(t - P.tPress) < 2)) return;
  st.plan = P; slog('fb14PlanKept', { why, target: P.target, msToPress: Math.round(P.tPress - performance.now()) });
}
function fb14Tick(t) {
  fb14Sync();     // v327: a pending lock tail first
  const P = st.plan; if (!P || !P.fb14 || P.stopped || P.tPress < performance.now() - 300) return;
  if (FB14.pendChg) return;
  { const HW = FB14.hideWatch; if (HW && HW.gone && performance.now() - HW.gone < 600) return; }     // v91 (log E 1510.8 s): the bar just hid: maybe the confirm, no replan
  if (fb14Behind(performance.now())) { fb14CatchLoop(); return 'behind'; }     // v134; v206: the re-score starts the catch-up loop too (it only came from a plan: with a plan up, nothing stepped them until FB14_CATCH_MAX, then all at once)
  const h = fb14Horizon(performance.now()); if (FB14.tickH === h) return; FB14.tickH = h;
  // v76: re-score exactly as the plan scored (log 1794071163309, Final Bowser T2: 37 plans in 9 s). The tick summed the press
  // spread over -1..+1 only, while the plan's pressDist() reaches -4..+4 (the runner's spread, sd ~1.5): every re-score read
  // ~0.6 of the plan's 0.93 and replanned the same frame every 250 ms, so the beeps never played through. Same states sample
  // (150), same press spread.
  fb14Advance(h); const Wg = fb14Weigh(h); FB14.doubt = Wg.doubt; const PDt = P.PD || PRESS_ERR, D = Math.max(...PDt.map(x => Math.abs(x[0]))), sh = fb14ShareU(fb14Resample(P.L, Wg.list) || fb14Sample(Wg.list, FB14_NSAMPLE), P.target - D, P.target + D, P.fb14);
  let v = 0; for (const [d, q] of PDt) v += q * (sh[d + D] || 0);
  // v83: the plan is a perfect press: re-scored on the planned frame itself (the spread-weighted chance only logged)
  const dT = fb14DoubtFloor(P.fb14, Wg.doubt), pS = (1 - dT) * v + dT * fb14Blind(P.fb14), p = P.mix.pp != null ? (1 - dT) * (sh[D] || 0) + dT * fb14Blind(P.fb14) : pS; P.mix.pNow = +p.toFixed(3); P.mix.pSpreadNow = +pS.toFixed(3);
  if ((Wg.doubt < FB14_EDGE_OFF || P.coinWarn) && p >= num('zwedge') && p >= (P.mix.pp != null ? P.mix.pp : P.mix.p) - FB14_TICK_DROP) {     // (v106: a coin-warned plan's claim already carries the doubt)
    // v100: the states narrowed after the plan (the coin, Bowser's attack, a bolt): refine it while its beeps have not begun. The
    // replan keeps the anchored frame unless a frame FB14_ANCHOR_TOL better is in reach (fb14Anchor): no jumping
    const now = performance.now(), narrowed = Wg.list.length < 0.9 * (P.mix.groups || 1e9) || Wg.doubt < (P.mix.doubt || 0) - 0.02 || (P.freshCap && !FB14.fresh);     // v102: the fresh lock's cap lifted by the coin
    // v109 (console fb0709 T2: the refine dropped 770, its pNow 0.994 with the narrowed states, but its first beep was 0.15 s away,
    // inside a new plan's own lead: the replan could not reach 770 and moved to 792, 0.51; the runner pressed 794, hit): a refine
    // runs only while a new plan can still aim at the planned frame (its whole series ahead of now + FB14_PLAN_MS); otherwise the
    // plan, which still holds, keeps its frame and its beeps
    const reach = fbPressT(P.target) >= earliestPress(now + FB14_PLAN_MS);
    if (narrowed && !reach && P.refineSkip !== h) { P.refineSkip = h; if (!P.refineSkipLogged) { P.refineSkipLogged = true; slog('fb14RefineKept', { target: P.target, pNow: +p.toFixed(3), msToPress: Math.round(P.tPress - now) }); } }
    if (narrowed && reach && (P.mix.pp || 0) < FB14_UP && P.tPress - (nBeeps() - 1) * num('gapms') > now + 300 && now - (P.upT || P.tMade) > 700) {
      slog('fb14Refine', { from: P.target, pp: +(P.mix.pp || 0).toFixed(3), pNow: +p.toFixed(3), states: Wg.list.length, was: P.mix.groups, doubt: +Wg.doubt.toFixed(3) });
      FB14.prevPlan = P; st.plan = null; fb14Plan(); FB14.prevPlan = null; fb14KeepIfOrphan(P, 'refine'); if (st.plan) st.plan.upT = now; }
    return; }     // v96: 0.25 (was 0.15: 0dfd444d T2's second replan at 0.775 of 0.989)
  if (P.tPress - (nBeeps() - 1) * num('gapms') > performance.now() + 200) { slog('fb14Replan', { from: P.target, p: +p.toFixed(3) }); FB14.prevPlan = P; st.plan = null; fb14Plan(); FB14.prevPlan = null; fb14KeepIfOrphan(P, 'replan'); return; }
  // v109 (console fb0709 T4: the fresh lock's first shine raised the doubt to 0.554, just over FB14_EDGE_OFF, the re-scored frame
  // 0.626 against 0.887; 7 ms too late to replan, so the beeps were stopped 0.19 s before the first one; the runner pressed 229
  // anyway and Bowser missed): too late to move, a planned frame still FB14_KEEP_EDGE over blind (and over the edge setting)
  // keeps its beeps - pressing blind is worse than pressing on it
  if (p >= Math.max(num('zwedge'), fb14Blind(P.fb14) + FB14_KEEP_EDGE)) { if (P.keptLow !== h) { if (P.keptLow == null) slog('fb14KeptLower', { target: P.target, p: +p.toFixed(3), pp: +(P.mix.pp || 0).toFixed(3), doubt: +Wg.doubt.toFixed(3), blind: fb14Blind(P.fb14) }); P.keptLow = h; } return; }
  // v106: a begun series is never cut silently: STOP (visible) with 0.4 s or more left, else it plays out (stopBeeps)
  const r = typeof stopBeeps === 'function' ? stopBeeps('fb14', p, P) : (cancelBeeps(), 'cancelled'); P.stopped = true;
  if (r === 'kept') return;
  slog('beepsStopped', { from: P.target, why: 'fb14', p: +p.toFixed(3), doubt: +Wg.doubt.toFixed(3) });
  if (r !== 'stop') st.msg = 'Beeps stopped: the coin no longer supports the planned frame. ' + fb14BlindText(P.fb14)[0].toUpperCase() + fb14BlindText(P.fb14).slice(1) + '.';
  else st.msg += ' ' + fb14BlindText(P.fb14)[0].toUpperCase() + fb14BlindText(P.fb14).slice(1) + '.';
  render();
}
/* the step's screen closed: the partner's confirm (the lever), read off the video to about +-2 frames */
const FB14_EDGE_ON = 0.4, FB14_EDGE_OFF = 0.55, FB14_TICK_DROP = 0.25, FB14_UP = 0.95, FB14_KEEP_EDGE = 0.05;
const FB14_SHIFTS = [[-2, 0.1], [-1, 0.25], [0, 0.4], [1, 0.2], [2, 0.05]];
const FB14_C9WAIT = 1200;
/* v93 (console logs 00700c7e / a87486a0): the Do Nothing readings on console sit 1-4 frames before the frames the model gave the
 * outcomes seen (-3.54 / -3.76 against one-frame windows Bowser missed on; -1.02 against a two-frame window the wave missed
 * on; -1.03 off a one-frame window, hit): the carried states take the confirm on -2 .. +5 of the reading so that the true
 * one stays in the carry whichever it is (v92's -2 .. +2 cut it: the T4 carried check matched 16 wrong states, then none) */
// v94: the reading moved +3.4 (FB14_READX): the -2 .. +5 hedge of v93 (peak +3 / +4) is now centred on 0, -3 .. +3
// v233 (emulator replay of console 2026-12-03 16:11, Ultra Boots phase 2: the seeds and the T2 / T3 / T3->T4 model exact to the frame in
// the emulator; the true Do Nothing presses were 938 / 1940 against readings 940.58 / 1941.67, -2.6 / -1.7: -3 carried at 0.03 and -2 at
// 0.06, the true lineage was crowded out and the page called hits misses): more weight early, down to -4 (the reading itself is kept:
// v94's input-display clips put it the other way)
// v246: the reading 2.4 earlier (FB14_READX.S 1.0): v233's early lean is no longer needed, -4 .. +4 about the reading
const FB14_SHIFTS_S = [[-4, 0.03], [-3, 0.06], [-2, 0.12], [-1, 0.19], [0, 0.26], [1, 0.17], [2, 0.1], [3, 0.05], [4, 0.02]];
/* v94 (README v94; fixtures/console_v94.json): the Final Bowser lever readings against the true press.
 * The practice ROM's own input display (11-09 clips) shows the A 8 vblanks after the external overlay; the Strategies panel
 * closes (the page's grey read) 2 vblanks after it on Final Bowser as on Jr. Troopa / Duplighosts, Cloud Nine's bar hides
 * 6-7 vblanks after it (a Charge's 4). The four Nov 12 Do Nothing outcomes fit one offset, true = reading + 3.26 .. 3.51,
 * once T4's clock is anchored on its burst (fb14TrigPhase): S 3.4. Cloud Nine's bar is 2.25 frames later after the same
 * press than the panel is: 3.4 - 2.25. The beeps do not move (the runner on the beep landed on the frame: 00700c7e T2 / T3). */
/* v96 (README v96): Cloud Nine's bar 2.5, pinned from the clips' overlay A against the same beeps: the reading minus the A's
 * lag after the beep is 0.87 frame later on Cloud Nine (4 presses with full beeps, -4.37 on v92 readings) than on Do Nothing
 * (11 presses, -5.24), so with both levers on one press chain x = 3.4 - 0.87 = 2.53; the six Cloud Nine outcomes leave only
 * x >= 2.25 (or x < -1) and the Do Nothing outcomes cap 3.4 at ~3.5, so 2.25 .. 2.65. The carry (906bfb29 T1 -> T2's
 * narrowed lock) does not pin it: a Charge seed fixes the number of draws, and Cloud Nine on 20 of 21 frames 260-280 reaches it. */
/* v101: K, Cloud Nine's message box (its onset and the skip), transferred from the panel as v96 did the bar: in the emulator
 * renders through the capture simulation and the page (fb14_e2e.py, SKIP=1) the box's readings sit 2.0 frames before the
 * truth (raw, VAN.K 3 / Kon 0) where the panel's sit 0.72 before; the console's panel needs 3.4, so the box 3.4 + 2.0 - 0.72 */
/* v102 (console skip clips fb0443 / fb0447 / fb0449, frame by frame against the in-game A icon): the page sees the message box and the
 * Strategies panel with the same delay (to 1 ms), and on console the box goes 2 game frames after the A icon, the panel 1 (VAN.K 3 -
 * VAN.S 2): the emulator's "box 2.0 early against the panel's 0.72" does not carry over, so K is the panel's 3.4 (v101: 4.7) */
/* v246 (the true presses where the seed is exact: console 12-03 16:11 T2 / T3 in the emulator, 938 / 1940 against readings 940.58 / 1941.67;
 * 12-05 10:21 T4, M 1903 seed exact on the stream from T2, the Fire Breath it got only on 2360 (lag 0) / 2361 (lag 1), read 2363.12; its
 * clip: the panel gone 24 frames after the coin flash before it, read 27): the panel reading sat 2.6 / 1.7 / 3.1 (2.1) frames late, on
 * average 2.4: S 3.4 -> 1.0. The beeps were never timed off the reading (fbPressT), but the learned press bias was (the stored errors
 * +0.6 .. +2.7, capped -1.5: the beeps moved 1.5 early, the 10:21 T4 press 4 early): its store starts over (LEVER_STORE.fb14 below).
 * The Normal Boots Goombario / no-ACE phase 2 (fb2) and Phase 1 (fbp1) read the same panel with the same fb14Van('S') and feed the
 * same store, so they move with it. K (Cloud Nine's message box) and the bar keep their own fits (v96 / v102). */
const FB14_READX = { S: 1.0, bar: 2.5, K: 3.4 };
if (typeof LEVER_STORE === 'object' && LEVER_STORE) LEVER_STORE.fb14 = 'tot-fb14press-v246';     // v246: the bias learned off the late reading (above) is not reused
const fb14ReadX = (cat, src) => src === 'bar' ? FB14_READX.bar : (FB14_READX[cat] || 0);
const fb14Van = (cat, src) => (FB14_VAN[cat] || 2) + num('pfix') - fb14ReadX(cat, src);
/* v254 (emulator e2e with the true seed, 14 fights with the press exactly on the plan's frame: T2 / T4's Strategies close read +0.02 ..
 * +0.13, T3's - the same panel, after the Jammin' Jelly - -0.83 .. -1.25 every time; v233's emulator check had T3 0.9 frames earlier than
 * T2 too): on T3 the panel goes a frame sooner after the A, so its reading is moved a frame later (FB14_T3_READ) */
const FB14_T3_READ = 1.0;
const fb14VanT = (turn, cat, src) => fb14Van(cat, src) - (turn === 3 && cat === 'S' && src !== 'bar' && !window.__noT3Read ? FB14_T3_READ : 0);
/* v94: which burst frame the fb1 trigger picture is. The page takes it as frame 3; the console's levels (base-relative) by
 * burst frame, the median of 26 console fb1 captures of 11-09 .. 11-12: a trigger picture a whole frame early (a87486a0 T4:
 * +6.2 where frame 3 reads +9.8; its curve is the others' one picture later) put that turn's clock a frame early. Fitted on
 * the new pictures -1.5 .. +3.5 frames around the trigger; a fit at -0.5 or below (or +0.5 and up) moves the anchor a frame. */
const FB14_PHASE_TPL = [[1, 1.5], [2, 4.8], [3, 9.8], [4, 15.8], [5, 23.9], [6, 32.0], [7, 38.6]];
function fb14PhaseFit(pts) {      // pts: [frames from the trigger, level - base] of new pictures
  const T = n => { const K = FB14_PHASE_TPL; if (n <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (n <= K[i][0]) { const [a, va] = K[i - 1], [b, vb] = K[i]; return va + (vb - va) * (n - a) / (b - a); } return K[K.length - 1][1]; };
  const P = pts.filter(([t]) => t >= -1.5 && t <= 3.5); if (P.length < 4) return null;
  let best = null; for (let d = -1.5; d <= 1.5001; d += 0.05) { let e = 0; for (const [t, v] of P) e += (v - T(3 + t + d)) ** 2; if (!best || e < best.e) best = { d: +d.toFixed(2), e }; }
  return best.d;
}
/* v95 (logs 906bfb29 / 1509e942: every fb14TrigPhase read n 0): CHG.frames is emptied once the maps are made and CHG.F0
 * dropped at the lock; the levels are kept in CHG.Fm (charge_live.js); v94 read CHG.frames only (its test filled CHG.frames by hand), so the anchor never ran live
 * (906bfb29 T4's capture fits -1.0: its clock stayed a frame off). */
function fb14TrigPhase() {
  const tr = CHG.trig, P = CHG.prof; if (!tr || !P || (P.id !== 'fb1' && P.id !== 'fbp1') || tr.base == null) return 0;     // v132: Phase 1's Charge too
  const pts = ((CHG.frames && CHG.frames.length ? CHG.frames : CHG.Fm) || []).filter(f => f && !f.rep && Number.isFinite(f.m)).map(f => [(f.t - tr.t) / FRAME, f.m - tr.base]);
  const d = fb14PhaseFit(pts); const shift = d == null ? 0 : d <= -0.5 ? -1 : d >= 0.5 ? 1 : 0;
  slog('fb14TrigPhase', { fit: d, shift, n: pts.length });
  return shift;
}
const fb14TrigT = () => CHG.trig ? CHG.trig.t - fb14TrigPhase() * FRAME : null;   // the frame-3 picture's time
/* v95 (log 1509e942 T1: a 97.6% Cloud Nine plan, read inside its window, and Bowser hit; on the true seed: T1's fresh lock
 * lies 21792 steps on the stream of the attempt before, T2's stream lock 2657 after it): Cloud Nine's +1.15 is not borne out.
 * Of the 5 planned Cloud Nines on console 4 were hit where the plans expected 0.9; on these windows the outcomes leave the
 * offset anywhere outside -0.85 .. +2.15 (README v95). Until it is pinned: the T1 share is the mean over the offsets
 * FB14_C9UNC frames from the reading (so a plan needs a long run of frames to claim much), and the Cloud Nine confirm goes into
 * the carried states on -3 .. +4 (FB14_C9SHIFTS). */
// v96: pinned to 2.25 .. 2.65 (FB14_READX): the T1 share is the mean over -1 .. +1 (0.2 / 0.6 / 0.2), the confirm carried on -3 .. +3
const FB14_C9UNC = [[-1, 0.2], [0, 0.6], [1, 0.2]];
const FB14_C9AFTER = 2500, FB14_C9HIDE = 2, FB14_C9SHIFTS = [[-3, 0.03], [-2, 0.07], [-1, 0.18], [0, 0.44], [1, 0.18], [2, 0.07], [3, 0.03]];
/* v92 (e2e 5eed0fb2 T1: Mario's action wheel matched the saved Mario target screen, the screen "closed" when the submenu
 * opened and moved the route to Cloud Nine's step; the Charge's own target screen then closed 0.06 s after its burst and
 * was taken as Cloud Nine's confirm, the route went to T2 and T1's lock was read as T2's). A lever screen closing within
 * FB14_OWNCLOSE of this turn's Charge burst is that Charge's own: the partner's screen is up 4.5 s after the burst at the
 * earliest (every console clip 5.2-5.9 s after the hide). Not a confirm, the route stays. */
const FB14_OWNCLOSE = 2500;
function fb14OwnClose(tObs, stp) {
  const lb = FB14.lastBurst; if (!stp || !stp.fb14 || stp.fb14role !== 'lever' || !lb || lb.turn !== stp.fb14) return false;
  const dt = tObs - lb.t; if (dt < -200 || dt > FB14_OWNCLOSE) return false;
  slog('fb14OwnClose', { turn: stp.fb14, afterMs: Math.round(dt), step: routeStep }); return true;
}
/* v124 (the runner: the wave on T4 "would not be blocked but it would miss mario, meanwhile blocked by laki, which does matter for
 * the purpose of tracking the do nothing turns"; V87_RECOVERY.md (2), fb2_route/guard_scan.py: a single A on P + 86..88 after T4's
 * Do Nothing confirm P makes Lakilester block the wave, so he is not KO'd and does T6's Do Nothing; the model from P + 89 on is
 * the blocked one): after T4's confirm three beeps, the last on P + FB14_BLOCK (the window's middle), timed from the confirm
 * itself as the lever beeps are (the reading's vanish, the console's 1.7, the runner's offset and Do Nothing correction) */
const FB14_BLOCK = 87, FB14_BLOCK_BEEPS = false;
function fb14BlockBeeps(tObs, stp, src) {
  // v162 (the runner, 11-26 10:39 and 11:07: "after i select do nothing on turn 4 it still beeps"; the T4 wave misses Mario on the Do
  // Nothing beep): no block beeps (FB14_BLOCK_BEEPS)
  if (!FB14_BLOCK_BEEPS) { slog('fb14BlockOff', {}); return; }
  if (typeof beepAt !== 'function') return; const r = fbRate(), van = fb14Van(stp.cat, src), g = Math.min(num('gapms') || 500, 500), n = 3;
  const tPress = tObs + (FB14_BLOCK - van - 1.7 + num('off') + fb14Bias('fb14')) * r - num('vlag');
  setTimeout(() => {     // after the confirm's own step change (its cancel) has run
    const now = performance.now(), t1 = tPress - (n - 1) * g; if (t1 < now + 20) { slog('fb14BlockLate', { firstIn: Math.round(t1 - now) }); return; }
    // the series is made 150 ms before its first beep (a plan's cancel before then would stop it; once it sounds, BEEP_GUARD keeps it)
    setTimeout(() => { for (let i = 0; i < n; i++) beepAt(tPress - (n - 1 - i) * g, i === n - 1 ? 1320 : 880, i === n - 1 ? 0.12 : 0.06); slog('fb14BlockSeries', {}); }, Math.max(0, t1 - now - 150));
    FB14.block = { tPress, tObs }; slog('fb14BlockBeeps', { inMs: Math.round(tPress - now), at: FB14_BLOCK });
    st.msg = 'T4 wave: press A on the last beep so Lakilester blocks it (he must stay up for the Do Nothing turns).'; if (typeof render === 'function') render();
  }, 0);
}
function fb14Confirm(tObs, stp, shifts, src) {
  fb14Sync();     // v327: a pending lock tail first
  if (!stp || !stp.fb14) return;
  const turn = stp.fb14;
  if (stp.fb14role !== 'lever') return;
  if (turn === 4) FB14.p4t = tObs; FB14.pT = FB14.pT || {}; FB14.pT[turn] = tObs;
  if (turn === 4) fb14BlockBeeps(tObs, stp, src);     // v124: Lakilester's block of the wave
  // v101 (e2e 1234abcd / 9e3779b9: Cloud Nine read 3-7 frames late): in skip mode the runner confirms Cloud Nine while the T1
  // search loads the page and pictures are dropped; a screen-read Cloud Nine seen after a gap between pictures happened anywhere
  // in it (as the bar's hide, fb14GapShifts)
  if (turn === 1 && fb14SkipMode() && src !== 'bar' && !shifts) { const pv = FB14.lastT != null && FB14.lastT < tObs ? FB14.lastT : FB14.picPrev, gap = pv != null ? tObs - pv : 0; shifts = fb14GapShifts(FB14_SHIFTS, gap); if (shifts !== FB14_SHIFTS) slog('fb14C9Gap', { gapMs: Math.round(gap), shifts: shifts.length }); }
  // v200 (console 11-30 18:57 T2: the Strategies panel's close came after a 133 ms gap between pictures, read 1415 (+3.05); the clip's input
  // display puts the press ~4.6 frames earlier, outside the carry's -3 .. +3, so the true states were cut there and T4's carried lock held only
  // look-alikes the coin then ruled out): a close seen across a gap (the panel last seen more than FB14_CLOSE_GAP ms before) happened anywhere
  // in it, as the skip's and the bar's (fb14GapShifts); a backup-feed picture widens the reading 2 frames either way
  if (!shifts && src !== 'bar' && !(turn === 1 && fb14SkipMode())) { const on = typeof V === 'object' && V ? V.onAt : null, gap = on && tObs > on ? tObs - on : 0, bg = typeof V === 'object' && V && (V.curSrc === 'bg' || V.onSrc === 'bg'), base = stp.cat === 'S' ? FB14_SHIFTS_S : FB14_SHIFTS;
    if ((gap > FB14_CLOSE_GAP && gap <= 600) || bg) { shifts = gap > FB14_CLOSE_GAP && gap <= 600 ? fb14GapShifts(base, gap) : base; if (bg) shifts = fb14Widen(shifts, 2); slog('fb14ConfirmGap', { turn, gapMs: Math.round(gap), bg: !!bg, shifts: [shifts[0][0], shifts[shifts.length - 1][0]] }); } }
  if (FB14.t0 == null || !FB14.on) { FB14.pend = (FB14.pend || []).concat([{ tObs, turn, cat: stp.cat, shifts, src }]); slog('fb14ConfirmBeforeLock', { turn, src }); return; }   // the lock comes later: applied then
  const c = fbPic(tObs) - fb14VanT(turn, stp.cat, src), F = Math.round(c);
  FB14.P[turn] = F; if (turn === 4) FB14.p4t = tObs; const P0 = st.plan && st.plan.fb14 === turn && !st.plan.sk ? st.plan : null;
  // v91 (logs E, F: the confirm logged at err -91 / -63 against a replan made after the press): the plan up at the press
  const Ph = (FB14.plans || []).filter(x => x.turn === turn && !x.sk && x.tMade <= tObs).pop(), P = Ph && (!P0 || P0.tMade > tObs) ? Object.assign({}, P0 || {}, { target: Ph.target, tMade: Ph.tMade, tPress: Ph.tPress, bias: Ph.bias, stopped: false }) : P0;
  const A = P ? fb14AimF(P, 'fb14', turn) : null;      // v133: the beeped frame on today's clock
  slog('fb14Confirm', { turn, F, c: +c.toFixed(2), planned: P ? P.target : null, err: P ? +(c - P.target).toFixed(2) : null, aim: P && A !== P.target ? +A.toFixed(2) : undefined, errBeep: P && A !== P.target ? +(c - A).toFixed(2) : undefined, src, lever: turn === 1 && fb14SkipMode() ? 'cloud nine (not the lever: the skip is)' : undefined });
  if (P && !P.stopped && Math.abs(c - A) <= 5 && P.mix && typeof calNote === 'function') calNote('fb14:' + turn, P.mix.p);     // v203: the track record
  if (P && !P.stopped && src !== 'bar' && Math.abs(c - A) <= 5) { const L = fb14PressAdd(c - A - (P.bias || 0), 'fb14'); slog('fb14PressBias', { n: L.length, bias: +fb14Bias().toFixed(2) }); const lb = 'Final Bowser T' + turn + ', ' + (turn === 1 ? 'Cloud Nine' : 'Do Nothing'), P1 = P0 && P0.target === P.target ? (A !== P.target ? Object.assign({}, P0, { target: A }) : P0) : null, wk = typeof pressShow === 'function' ? pressShow(P1, c, lb) : null; if (typeof leverPressNote === 'function') leverPressNote(lb + (A !== P.target ? ' (the clock moved ' + (A - P.target).toFixed(1) + ' frames after the beeps: read against the beeped frame)' : ''), c - A, 'fb14', wk); }
  if (FB14.on) { const h = fb14Horizon(performance.now()); fb14Advance(Math.min(h, F - 3)); fb14Input(fb14Kind(turn), F, turn, shifts || (stp.cat === 'S' ? FB14_SHIFTS_S : FB14_SHIFTS), tObs, fb14VanT(turn, stp.cat, src)); }
  fb14Show();
}
/* v101: Cloud Nine's message box on screen. The box (320-space x 47..272, y 82..105; opaque beige 200,191,164 in the Glide64
 * renders, dark text) shows from P + 255 to the skip + 2 (or + 317 left alone). Read on a 22 x 4 grid inside it (x 50..270,
 * y 84..103): the box is up when FB14_BOX.frac of the cells are its beige. Watched only in T1's skip phase window
 * (P + 200 .. P + 400). The onset gives P again (the box's own frame, to a frame); its first picture gone is the skip. */
const FB14_BOX = { x0: 50, x1: 270, y0: 84, y1: 103, gw: 22, gh: 4, frac: 0.55, need: 2 };
// the skip into the carried states on the panel's -3 .. +3 (the same press chain, the offset transferred: not borne out on console);
// the plan keeps FB14_SKIP_M frames off each end of the message (a transfer off by up to ~2.7 frames still lands inside)
const FB14_SKIP_REL = true, FB14_SKSHIFTS_REL = [[-2, 0.05], [-1, 0.2], [0, 0.5], [1, 0.2], [2, 0.05]];
const FB14_SKSHIFTS = [[-3, 0.03], [-2, 0.06], [-1, 0.16], [0, 0.44], [1, 0.19], [2, 0.08], [3, 0.04]], FB14_SKUNC = [[-1, 0.2], [0, 0.6], [1, 0.2]], FB14_SKIP_M = 3;
function fb14BoxBox() { const [SX, OX, SY, OY] = chgMap(), B = FB14_BOX; return { x: (OX + B.x0 * SX) / 1280, y: (OY + B.y0 * SY) / 720, w: (B.x1 - B.x0) * SX / 1280, h: (B.y1 - B.y0) * SY / 720 }; }
const fbBoxPx = (g, i) => { const R = g[i], G = g[i + 1], B = g[i + 2]; return R > 140 && G > 128 && B > 95 && R - B > 8 && R - B < 85 && Math.abs(R - G) < 35; };
function fb14BoxShare(g) { let n = 0; for (let i = 0; i < g.length; i += 4) if (fbBoxPx(g, i)) n++; return n / (g.length / 4); }
function fb14BoxFrame(t) {
  if (!fb14SkipMode() || !FB14.pT || FB14.pT[1] == null || FB14.sk != null || FB14.t0 == null) return;
  const F = fbPic(t), P1 = FB14.P && FB14.P[1] != null ? FB14.P[1] : fbPic(FB14.pT[1]); if (F < P1 + 200 || F > P1 + 400) return;
  const g = window.__fbVisTest ? window.__fbVisTest('box') : fbVisGrid(fb14BoxBox(), FB14_BOX.gw, FB14_BOX.gh); if (!g) return;
  const fr = fb14BoxShare(g), up = fr >= FB14_BOX.frac, W = FB14.boxW || (FB14.boxW = { run: 0, off: 0, t1: null, gone: null, seen: 0, mx: 0 });
  W.mx = Math.max(W.mx, fr);
  if (!FB14.box) {
    // v102 (console fb0449: the onset read ~1.5 frames late after dropped pictures): the frames between the last picture without
    // the box and its first picture are where it may have shown; the window's top end comes in by them (fb14SkipWin)
    if (up) { if (!W.run) { W.t1 = t; W.gap1 = W.lastT != null ? Math.max(0, Math.min(10, Math.round((t - W.lastT) / fbRate()) - 1)) : 0; } W.run++; } else W.run = 0;
    W.lastT = t;
    if (W.run >= FB14_BOX.need) { const c = fbPic(W.t1) - (FB14_VAN.Kon + num('pfix') - FB14_READX.K); FB14.box = { t: W.t1, c: +c.toFixed(2), P: Math.round(c) - FB14_SKIP.lo, P1, gap: W.gap1 || 0 }; W.seen = W.run;
      slog('fb14BoxOn', { at: Math.round(W.t1), c: FB14.box.c, P: FB14.box.P, P1, frac: +fr.toFixed(2), gap: FB14.box.gap || undefined });
      // a skip plan made on Cloud Nine's reading whose frame is outside the box's own window: planned again
      const SP = st.plan && st.plan.sk ? st.plan : null, w = fb14SkipWin();
      if (SP && !SP.stopped && SP.tPress > performance.now() && (SP.target < w[0] || SP.target > w[1])) { slog('fb14SkipReplan', { from: SP.target, win: w }); cancelBeeps(); FB14.prevPlan = SP; st.plan = null; fb14Plan(); FB14.prevPlan = null; } }
    return;
  }
  if (up) { W.seen++; W.gone = null; W.off = 0; W.upT = t; return; }
  if (W.gone == null) { W.gone = t; W.goneGap = W.upT != null ? t - W.upT : 0; } W.off++;
  if (W.off >= FB14_BOX.need && W.seen >= 3) fb14SkipConfirm(W.gone, W.goneGap);
}
// the skip read (its box's first picture gone): the T1 lever's frame
/* v260 (console 12-09 14:45 Ultra Boots T1: read 425.23, +7.23 on a 2-frame window, so no press check at all; the video has the box gone 12 video
 * frames after the input display's A, the page's first picture without it 6.4 game frames later - a bolt read's long task held the pictures
 * back - so the press was about +0.9): a box gone across a gap between pictures (its last picture up more than FB14_CLOSE_GAP before the
 * first without it) went anywhere in the gap: the carry takes the skip on the gap's frames too (fb14GapShifts, as the Strategies panel's
 * v200 read), and the press check reads the gap's middle, marked uncertain (not into the learned press bias, the label gives the range) */
function fb14SkipConfirm(tObs, gapMs) {
  const van = fb14Van('K'), F0 = fbPic(tObs) - van, gp = gapMs > FB14_CLOSE_GAP && gapMs <= 600 && !window.__noSkipGap ? gapMs : 0, rgF = gp ? gp / fbRate() - 1 : 0;
  const c = F0, F = Math.round(c), B0 = fb14SkipBase(), nat = F > B0 + FB14_SKIP.hi;
  const cJ = gp ? c - rgF / 2 : c;     // the press check's reading (the gap's middle)
  if (gp) { slog('fb14SkipGap', { gapMs: Math.round(gp), late: +c.toFixed(2), early: +(c - rgF).toFixed(2) }); if (typeof V === 'object' && V) V.closeUnc = { at: performance.now(), t: tObs, gap: Math.round(gp), src: V.curSrc || null, srcOn: null }; }
  const P = st.plan && st.plan.sk ? st.plan : (FB14.plans || []).filter(x => x.sk && x.tMade <= tObs).pop() || null;
  FB14.sk = F;
  const A = P ? fb14AimF(P, 'fb14sk', 1) : null;      // v133
  slog('fb14Confirm', { turn: 1, lever: 'skip', F, c: +c.toFixed(2), planned: P ? P.target : null, err: P ? +(c - P.target).toFixed(2) : null, errBeep: P && A !== P.target ? +(c - A).toFixed(2) : undefined, base: B0, k: F - B0, natural: nat || undefined, src: 'box', gapMs: gp ? Math.round(gp) : undefined, errMid: gp && P ? +(cJ - P.target).toFixed(2) : undefined });
  if (P && !P.stopped && !nat && Math.abs(cJ - A) <= 5) { const L = fb14PressAdd(cJ - A - (P.bias || 0), 'fb14sk'); slog('fb14PressBias', { lever: 'fb14sk', n: L.length, bias: +fb14Bias('fb14sk').toFixed(2) }); const lb = 'Final Bowser T1, the A that skips Cloud Nine\'s message' + (gp ? ' (read across a ' + Math.round(gp) + ' ms gap in the pictures: ' + (c - rgF - A).toFixed(1) + ' to ' + (c - A).toFixed(1) + ' frames, uncertain)' : ''), wk = typeof pressShow === 'function' ? pressShow(P.tab ? P : null, cJ, 'Final Bowser T1, the skip A') : null; if (typeof leverPressNote === 'function') leverPressNote(lb, cJ - A, 'fb14sk', wk); }
  if (FB14.on) { fb14Advance(Math.min(fb14Horizon(performance.now()), F - 3)); fb14Input('skip', F, 1, gp ? fb14GapShifts(FB14_SKSHIFTS, gp) : FB14_SKSHIFTS, tObs, van); }
  if (st.plan && st.plan.sk) { if (st.plan.tPress > performance.now()) cancelBeeps(); st.plan = null; }
  fb14Show();
}
// T1's skip plan, made as soon as Cloud Nine is in (the route may already show T2's Charge step); fb14Tick keeps it
function fb14SkipTick() {
  if (!fb14SkipPhase()) return; const now = performance.now();
  if (st.plan && st.plan.sk) return;
  if (FB14.plan && FB14.plan.none && FB14.plan.sk) return;
  if (FB14.skTry && now - FB14.skTry < 500) return; FB14.skTry = now;
  FB14.decide = null; fb14Plan();
}
/* ---- T5: the Peach Beam confirm; T6: the Charge searched on the carried stream ---- */
function fb14Peach() {
  if (!FB14.on || !FB14.pb || FB14.pb.F == null) return;
  const F = FB14.pb.F, out = []; fb14Advance(Math.min(fb14Horizon(performance.now()), F));
  const Wg = fb14Weigh(F); if (!Wg.list.length) { FB14.why = 'no state left at the Peach Beam'; slog('fb14T6None', { F, why: 'no state left at the Peach Beam' }); fb14Show(); return; }     // v124: logged (console 11:38)
  for (const S of Wg.list.slice(0, 200)) { const T = fbClone(S); fbRun(T, F - T.l); out.push({ s: T.s >>> 0, w: T.w * T.lw, l: T.l, F: F - T.l }); }
  FB14.t6 = { at: F, bases: out, doubt: Wg.doubt };
  slog('fb14T6Ready', { F, bases: out.length, doubt: +Wg.doubt.toFixed(3) });
  fb14Show();
}
/* the T6 Charge's candidates: every seed FB14_T5 random numbers (plus the frames) after a carried Peach Beam seed. The
 * bases are merged where their stretches overlap (they are points on the same LCG stream a few steps apart). Returns
 * the seeds before A's base-angle draw, or null (no carry). */
function fb14T6Cands() {
  fb14Sync();     // v327: a pending lock tail first
  const T6 = FB14.t6; if (!T6 || !CHG.trig || T6.doubt >= 0.5) return null;
  // v156 (e2e b2000002: Bowser KO'd Mario on T5, the Life Shroom revived him; the carry knows no T5 revive, so its T6 candidates were
  // all off the game and the narrowed read locked one of them at 3.2x - a wrong T6 lock, a 94% plan, a hit): after a T5 KO the full search
  if (typeof FB2HP5 !== 'undefined' && FB2HP5.t5ko) { slog('fb14T6CandsSkipped', { why: 'Mario KO on T5 (the revive is not in the carry)' }); return null; }
  const M6 = Math.round(fbPic(CHG.trig.t) - 16), out = new Set();
  const groups = [];
  for (const b of T6.bases) {
    const n0 = (M6 - b.l) + 13 - b.F, lo = n0 + FB14_T5[0], hi = n0 + FB14_T5[1];
    if (lo < 0) continue;
    let g = groups.find(G => { let x = G.s; for (let i = 0; i < 400; i++) { if (x === b.s) { G.lo = Math.min(G.lo, lo + i); G.hi = Math.max(G.hi, hi + i); return true; } x = fbAdv(x); } return false; });
    if (!g) groups.push({ s: b.s, lo, hi });
  }
  for (const G of groups) { let x = G.s; for (let i = 0; i < G.lo; i++) x = fbAdv(x); for (let n = G.lo; n <= G.hi; n++) { out.add(x >>> 0); x = fbAdv(x); } }
  if (window.__fb14truthT6 != null) { let x = window.__fb14truthT6 >>> 0, hit = -1; for (let k = 0; k < 3; k++) { if (out.has(x >>> 0)) hit = k; x = fbAdv(x); } slog('fb14T6Truth', { inCands: hit >= 0, bolts: hit }); }
  slog('fb14T6Cands', { M6, groups: groups.length, cands: out.size });
  return out.size ? [...out] : null;
}
/* ---- route glue ---- */
/* a T2 / T4 Charge's burst: its Mario confirm on the fight's clock, and its rays' creations into the carried states */
const t0Trig = () => (typeof CHG !== 'undefined' && CHG.trig ? CHG.trig.t : performance.now());
function fb14Trigger() {
  fb14Sync();     // v327: a pending lock tail first
  // v76 (console 2026-11-07 11:55, log 1794070564756): the route waited on T1's Charge step for the Mario target screen to
  // close, and that screen was never saved, so the step never moved: no Cloud Nine step, and the reader stayed 'locked'
  // through T2's Charge (no T2 lock, no Do Nothing plan). A Charge burst is proof enough of where the fight is: on T1's
  // Charge step it is that Charge (the route goes to the Cloud Nine step); on a lever step after that turn's lock it is
  // the next Charge (T2 / T4: the lever went by unseen, the route goes to that turn's step).
  { let s = fb14Step(); const t = CHG.trig ? CHG.trig.t : performance.now(), lb = FB14.lastBurst, c1 = RT().findIndex(x => x.fb14 === 1 && x.fb14role === 'charge');
    // a Charge this long after the last one is a new attempt (T1-T4's Charges are 20-60 s apart): the old carry goes
    // (log 1794071163309, attempt A: a T1 lock from the attempt 5 minutes before was still carried and every state died)
    if (s && lb && t - lb.t > FB14_NEWATTEMPT && c1 >= 0) { slog('fb14NewAttempt', { from: routeStep, after: Math.round(t - lb.t) }); fb14Reset('new attempt'); setStep(c1); s = fb14Step(); }
    // v110 (gg, log v109a: the log erased with the route left on T1's Cloud Nine step by the attempt before; the new attempt's T1
    // Charge was taken as T2's): on T1's lever step a burst more than FB14_NEWATTEMPT1 after T1's Charge is not T2's Charge (T1's
    // Charge -> T2's is about 30 s: Cloud Nine, its message, Bowser's turn) but the next attempt's T1 Charge
    else if (s && (s.fb14 === 1 || (s.fb14 === 2 && FB14.earlyT2)) && s.fb14role === 'lever' && lb && lb.turn === 1 && t - lb.t > FB14_NEWATTEMPT1 && c1 >= 0) { slog('fb14NewAttempt', { from: routeStep, after: Math.round(t - lb.t), why: 'a burst on T1\'s lever long after T1\'s Charge' }); fb14Reset('new attempt'); setStep(c1); s = fb14Step(); }
    // v110 (gg, log v109a 1025744: Jammin' Jelly's flash, 0.77 s after its bar hide, triggered the reader on T3's step and moved
    // the route to T4; T3's Do Nothing was then taken as T4's): on T3 the first bar hide of the step (3 s or more after the step
    // began: T3 starts at T2's Do Nothing) is the Jelly's; a burst within FB14_JELLY_MS of it moves nothing
    if (s && s.fb14 === 3 && s.fb14role === 'lever' && FB14.t3h && FB14.t3h.step === routeStep && FB14.t3h.hide != null && t - FB14.t3h.hide < FB14_JELLY_MS && t >= FB14.t3h.hide) { slog('fb14BurstJelly', { step: routeStep, afterHideMs: Math.round(t - FB14.t3h.hide) }); FB14.trigTurn = 3; FB14.trigStep = routeStep; FB14.tTrig = t0Trig(); return; }
    // v86 (clip 15-24-14 fed to the page): a saved Mario target screen matched twice in T1's menus before the Charge, the
    // route ran on to T2's Do Nothing step, the T1 lock was taken as T2's and T2's Charge as T4's. The first burst of an
    // attempt with no lock yet is T1's Charge whatever step the screens moved the route to: back to Cloud Nine's step, and
    // the confirms read before it dropped (Cloud Nine comes after the Charge)
    const c1l = RT().findIndex(x => x.fb14 === 1 && x.fb14role === 'lever');
    if (s && s.fb14 > 1 && !FB14.on && FB14.t0 == null && !FB14.lastBurst && c1l >= 0) { slog('fb14StepToT1', { from: routeStep, pend: (FB14.pend || []).length }); FB14.pend = []; FB14.pT = {}; setStep(c1l); s = fb14Step(); }
    const lb2 = FB14.lastBurst;
    const from0 = routeStep;
    if (s && s.fb14role === 'charge') { slog('fb14StepByBurst', { from: routeStep, turn: s.fb14 }); setStep(routeStep + 1); }
    else if (s && s.fb14role === 'lever' && s.fb14 === 2 && s.chg && lb2 && lb2.turn === 2 && !(FB14.pT && FB14.pT[2] != null) && FB14.M[3] == null) slog('fb14BurstSameTurn', { step: routeStep, turn: 2, why: 'no T2 confirm or Jelly since its Charge' });   // v91 (A 176.1 s): not T4's
    else if (s && s.fb14role === 'lever' && (!s.chg || (lb2 && lb2.turn === s.fb14 && t - lb2.t > FB14_NEXTCHG))) {
      const j = RT().findIndex((x, i) => i > routeStep && x.fb14 && x.fb14 > s.fb14 && x.chg === 'fb1');
      if (j >= 0) { slog('fb14StepByBurst', { from: routeStep, to: j, turn: RT()[j].fb14 }); setStep(j); FB14.burstMove = { from: from0, to: j, t, lb: lb2 }; }
    }
    const s2 = fb14Step(); if (s2) FB14.lastBurst = { turn: s2.fb14, t }; }
  const stp0 = fb14Step(); FB14.trigTurn = stp0 ? stp0.fb14 : null; FB14.trigStep = routeStep; FB14.tTrig = t0Trig();
  if (FB14.t0 == null || !CHG.trig) return;
  const M = Math.round(fbPic(CHG.trig.t) - 16), stp = stp0, turn = stp ? stp.fb14 : null;
  if (turn === 2 || turn === 4) fb14TurnOver(turn);
  if (!FB14.on || turn == null || turn === 1 || FB14.M[turn] != null) return;
  // the burst places the confirm on the clock to about a frame (the trigger picture's time, dropped pictures): every
  // carried state gets the Charge at M - 1, M and M + 1; the lock keeps the ones that drew these rays
  // (applied once the pictures of the rays are captured: tripling thousands of states at the trigger stalled the page's
  // thread and dropped half the rays' pictures in the end-to-end run)
  FB14.M[turn] = M; FB14.pendChg = { M, turn };
  fb14PreCands();
}
/* v92 (D T2: trigger -> plan 6.6 s, the runner confirms 5.2-5.9 s after the bar hide): the carried candidates are built
 * while the burst's pictures are still coming (in slices of FB14_PRESLICE states, so no picture is late), not after the
 * maps; each state's seed before A's base draw is kept per shift (the held states are then only those whose stream drew
 * the locked rays). Used by fb14ChgCands when the states have not changed since. */
const FB14_PRESLICE = 400;
function fb14PreCands() {
  fb14Sync();     // v327: a pending lock tail first
  const pc = FB14.pendChg; FB14.pre = null; if (!pc || !FB14.on || !FB14.states.length) return;
  const L = FB14.states, ds = FB14_CHGD.map(x => x[0]).sort((a, b) => a - b), nd = ds.length, xs = new Uint32Array(L.length * nd), ok = new Uint8Array(L.length * nd);
  const P = FB14.pre = { M: pc.M, turn: pc.turn, ref: L, n: L.length, ds, xs, ok, i: 0, done: false, t0: performance.now(), ms: 0 };
  const slice = () => {
    if (FB14.pre !== P) return; const ta = performance.now();
    for (const e = Math.min(P.n, P.i + FB14_PRESLICE); P.i < e; P.i++) { const S = L[P.i], B = fbClone(S);
      for (let k = 0; k < nd; k++) { const m = pc.M + ds[k] - S.l; if (B.f > m + 13) continue; fbRun(B, m + 13); let x = B.s; for (let j = fbBolts(m + 13, B.ph); j; j--) x = fbRi(x, 359); xs[P.i * nd + k] = x >>> 0; ok[P.i * nd + k] = 1; } }
    P.ms += performance.now() - ta;
    if (P.i < P.n) setTimeout(slice, 0); else { P.done = true; P.wall = Math.round(performance.now() - P.t0); }
  };
  setTimeout(slice, 0);
}
/* the FB2 profile (T6) arms on any bar hide: not during T4's Bowser turn and T5's Peach Beam turn (the wave and the beam
 * flash the arena), only from the T6 menu on: 20 s after the Peach Beam confirm (its turn takes 22 s+), or 45 s after
 * T4's confirm when the Peach Beam was not seen */
function fb14ArmOk(P, t) {
  if (!P || P.id !== 'fb2' || FB14.p4t == null) return true;
  if (FB14.pb) return t - FB14.pb.t > 20000;
  return t - FB14.p4t > 45000;
}
/* v76: the carry is gone (every state ruled out): the tracker off and its clock dropped, so the next Charge's lock is a
 * fresh one (the reader is armed again if a lock left it 'locked') */
function fb14CarryGone() {
  fb14Sync();     // v327: a pending lock tail first
  if (!FB14.on && FB14.t0 == null) return;
  slog('fb14CarryGone', { turn: (fb14Step() || {}).fb14 || null });
  FB14.lostT = performance.now();     // v156: the next Charge searches in full (fb14AfterHitFull)
  Object.assign(FB14, { on: false, t0: null, states: [], M: {}, P: {}, fresh: null, charges: [], gone: false, allOutLogged: false, why: 'the carried seed is gone (an off-route turn); the next Super Charge locks again' });
  if (typeof CHG !== 'undefined' && ['locked', 'nolock', 'failed'].includes(CHG.state)) chgReset();
}
/* v76: after a T1-T4 lock the reader arms again at once, so the next turn's Charge is read even when no target screen moved
 * the route (the burst then moves it, fb14Trigger). Only real bar hides arm it (bar up 0.6 s+), so Bowser's turn does not. */
function fb14AfterLock() {
  const s = fb14Step(); if (!s || FB14.refining || FB14.prepBusy || typeof CHG === 'undefined' || CHG.state !== 'locked') return;
  slog('fb14ReaderRearmed', { turn: s.fb14, why: 'after the lock' }); chgReset();
}
/* a step change: the next turn's Charge needs the Charge reader armed again (it stays 'locked' after T1's) */
function fb14StepChange(was) {
  const W = RT()[was], N = RT()[routeStep];
  if (N && N.fb14 && N.chg === 'fb1' && (!W || W.fb14 !== N.fb14) && typeof CHG !== 'undefined' && !['search', 'maps', 'armed', 'capture'].includes(CHG.state) && CHG.state !== 'idle') chgReset();
  // a search still running for the last turn's Charge (a slow lock): the reader is armed again once it has finished
  if (N && N.fb14 && N.chg === 'fb1' && (!W || W.fb14 !== N.fb14) && typeof CHG !== 'undefined' && ['search', 'maps'].includes(CHG.state)) FB14.rearm = N.fb14;
  if (N && N.fb14 === 1 && N.fb14role === 'charge' && (!W || !W.fb14)) fb14Reset();      // a new attempt at the fight
  // v91 (B 249.3 s, A 153.4 s: the runner's clicks): T1's Charge set from a later turn = a new attempt too (B tracked the
  // retry as the old attempt's turns, M 3448 / 4391). A read in flight then is this attempt's T1 Charge.
  else if (N && N.fb14 === 1 && N.fb14role === 'charge' && W && (W.fb14 || W.turn === 'fb2_pb' || W.turn === 'fb2_k') && !(W.fb14 === 1 && W.fb14role === 'charge')) {
    const fly = typeof CHG !== 'undefined' && ['search', 'maps', 'capture'].includes(CHG.state);
    slog('fb14NewAttempt', { from: was, why: 'route set to T1', readInFlight: fly }); fb14Reset('new attempt');
    if (fly) { FB14.trigTurn = 1; FB14.trigStep = routeStep; FB14.lastBurst = { turn: 1, t: CHG.trig ? CHG.trig.t : performance.now() }; } }
  // from T4 on to the T6 Charge (the FB2 step): a reader left 'locked' / 'nolock' by T4's Charge must arm again
  if (W && (W.fb14 || W.fb5) && N && (N.turn === 'fb2_pb' || N.turn === 'fb2_k') && typeof CHG !== 'undefined' && !['search', 'maps', 'armed', 'capture', 'idle'].includes(CHG.state)) chgReset();
}
function fb14Show() {
  const el = $('fb14-status'); if (!el) return;
  const stp = fb14Step(), turn = stp ? stp.fb14 : null, P = FB14.plan, pc = x => Math.round(100 * x) + '%';
  if (!FB14.on) { el.innerHTML = '<b>FB2 T1 → T4:</b> ' + (FB14.why ? FB14.why : 'waiting for the T1 Super Charge lock') + (turn ? '<br>No lock: ' + fb14BlindText(turn) + '.' : ''); return; }
  el.innerHTML = '<b>FB2 T1 → T4</b> (' + FB14.states.length + ' RNG states, ' + (FB14.how === 'carried' ? 'the carried seed fits the last Charge' : FB14.prior && FB14.prior.stream >= 0 ? 'locked on the RNG stream, ' + FB14.prior.stream + ' steps after the last lock' : 'from the last Charge') + ', seed confidence ' + pc(1 - (FB14.doubt || 0)) + ')' +
    (P && !P.none && P.turn ? '<br>T' + P.turn + ': ' + (P.turn === 1 ? (P.sk ? 'skip Cloud Nine\'s message (A)' : 'Cloud Nine') : 'Do Nothing') + ' on the beep (+' + P.target + '): ' + fb14Goal(P.turn) + '. ' + likelyText({ p: P.p, win: P.win }) + ' · ' + ppText({ pp: P.pp, ppStates: P.pp != null ? (P.pp - P.doubt * P.blind) / Math.max(1e-9, 1 - P.doubt) : null, win: P.win, p: P.p, doubt: P.doubt }, 'fb14') + ' (blind ' + pc(P.blind) + '; with your press spread ' + pc(P.p) + ')' + (P.coinWarn ? ' <b>Warning: the coin disagrees with the carried seed (a lower chance).</b>' : '') : P && P.none ? '<br>T' + P.turn + ': no edge (' + P.none + '): ' + fb14BlindText(P.turn) : '') +
    (st.lastLever ? '<br><b>Last press · ' + (Math.abs(st.lastLever.err) < 0.5 ? 'on time' : (Math.round(Math.abs(st.lastLever.err) * 10) / 10) + (Math.round(Math.abs(st.lastLever.err) * 10) === 10 ? ' frame ' : ' frames ') + (st.lastLever.err > 0 ? 'late' : 'early')) + (st.lastLever.edge ? ' ≈ on the edge' : st.lastLever.works === true ? ' ✓' : st.lastLever.works === false ? ' ✗' : '') + '</b>' : '') +
    '<br>Lever beeps ' + (fb14Bias('fb14') >= 0 ? 'later' : 'earlier') + ' by ' + Math.abs(fb14Bias('fb14')).toFixed(1) + ' frames: your Final Bowser lever presses so far came ' + (-fb14Bias('fb14')).toFixed(1) + ' frames off on average (last ' + fb14PressList().length + ').' + (fb14SkipMode() ? ' T1 skip beeps ' + (fb14Bias('fb14sk') >= 0 ? 'later' : 'earlier') + ' by ' + Math.abs(fb14Bias('fb14sk')).toFixed(1) + ' (last ' + (typeof leverList === 'function' ? leverList('fb14sk').length : 0) + ' skips).' : '') + (FB14.t6 ? '<br>T6: the Charge is searched on the carried stream (' + FB14.t6.bases.length + ' seeds at the Peach Beam)' : '');
}
/* The burst places its pictures on game frames by brightness (CHG_BRIGHT_FB1), but over this arena it varies from run to
 * run by a few levels (the stars, the lightning, Lakilester): on the end-to-end render 1234abcd frame 2 read +6.5 above
 * the menu where the curve has 3.4, so the trigger picture (6.1) was taken as frame 3 and every picture sat one frame
 * late. The seed still locked (7101 at 2.7x), but the aura fit bent to absorb the frame (the true pattern was in none of
 * the 21312 states) and the clock ran a frame off. With the seed known, the pictures one frame earlier and later are
 * scored too (the same seed, every aura / lightning / coin path: fb1score); the best of the three placements is kept, its
 * fit redone, and the trigger time moved with it. */
/* the pictures of a placement one frame earlier (d = -1) or later (d = +1): game frame n gets the picture placed on n + d
 * (G: frames 0 .. CHG_N + 1, then frames -2, -1) */
function fbShiftG(G, d) {
  const N = CHG_N, at = m => (m >= 0 && m < N + 2 ? G[m] : m === -1 ? G[N + 3] : m === -2 ? G[N + 2] : null), out = new Array(G.length).fill(null);
  for (let n = 0; n < N + 2; n++) out[n] = at(n + d); out[N + 2] = at(-2 + d); out[N + 3] = at(-1 + d); return out;
}
/* The fight's aura pattern from every Charge so far: the rays of one Charge leave it open where its respawns are faint or
 * missing and a frame's noise (~200) can outscore the true split (the end-to-end render: the true pattern 0.5% below the
 * best fit of T1, outside every T1 fit kept). Each Charge sees the pattern at another rotation (its confirm's frame mod
 * 20), so a pattern scored on the earlier Charges' rays and this one's together is far better pinned. The candidates: the
 * carried states' patterns and this Charge's fits' splits; each is scored as the best over the top fits of every Charge
 * (kernel fb1cscore); returned: the patterns within FB14_JTOL of the best sum, with their joint score. */
const FB14_JTOL = 0.025, FB14_JSIG = 0.01, FB14_JC = 600, FB14_JH = 20;
async function fb14Joint(res, maps, one, src) {     // src (v329, fb14RescueRun): the states whose aura patterns are the candidates (T2's snapshot), else FB14.states
  fb14Sync();     // v327: a pending lock tail first
  const H = res.fb1 && res.fb1.hyps; if (!H || !H.hy.length || res.trigT == null) return null;
  const M = FB14.t0 == null ? 0 : Math.round((res.trigT - FB14.t0) / fbRate() - 16);
  const cur = { maps, a: H.a >>> 0, M, hyps: H.hy.slice().sort((x, y) => y.sc - x.sc).slice(0, FB14_JH).map(h => [h.p, h.q, h.br]), best: H.best };
  const prev = (FB14.charges || []).filter(c => c.M !== M).slice(-2);
  const V105 = window.__v105t && window.__v105t[String(FB14.trigTurn || 1)]; if (V105 && (FB14.t0 == null || FB14.hit || !FB14.states.length)) { const V = V105, B = new Uint8Array(20); for (let j = 0; j < 20; j++) B[j] = +V.c[mod20(M + 13 + j)];     // (diagnostic, v105)
    const h0 = H.hy.find(h => h.p === V.hyp[0] && h.q === V.hyp[1] && h.br === V.hyp[2]);
    const r = await one(maps, [{ type: 'cscore', a: H.a >>> 0, hyps: [V.hyp], cands: B }]); slog('fb14V105Score', { truth: +(r[0].out[0] - H.best).toFixed(1), hypBest: h0 ? +(h0.sc - H.best).toFixed(1) : null, best: H.best, tol: +(H.best * FB14_TOL).toFixed(1) }); }
  if (!FB14.on || !prev.length) return { cur };
  const cand = new Map(), add = (k, w) => { if (!cand.has(k) || cand.get(k) < w) cand.set(k, w); };
  if (src) { for (const S of src.slice().sort((x, y) => y.w * (y.lw == null ? 1 : y.lw) - x.w * (x.lw == null ? 1 : x.lw)).slice(0, FB14_JC)) add(S.c.join(''), S.w * (S.lw == null ? 1 : S.lw)); }
  else for (const S of FB14.states.slice().sort((x, y) => y.w * y.lw - x.w * x.lw).slice(0, FB14_JC)) add(S.c.join(''), S.w * S.lw);
  // (this Charge's fits at each of the three frames its confirm may be on: M - 1, M, M + 1)
  const AVs = H.hy.slice(0, 200).map(h => fbAuraVariants(h, H.best));     // v327: once a fit (the same list for each dM; it was made three times)
  if (!window.__fb14JointNoYield && typeof chgYieldP === 'function') await chgYieldP();
  for (const dM of [0, -1, 1]) for (const AVh of AVs) for (const AV of AVh) { const c = new Array(20); for (let j = 0; j < 20; j++) c[mod20(M + dM + 13 + j)] = AV.aura[j]; add(c.join(''), AV.w); }
  // and their neighbours: one count moved to a residue 1-2 frames away (all), two moves (the likeliest few): the true pattern
  // sat 2-3 such moves from every T1 fit in the end-to-end run
  const base = [...cand.entries()].sort((x, y) => y[1] - x[1]).map(([k]) => k);
  const moves = k => { const out = [], p = k.split('').map(Number); for (let j = 0; j < 20; j++) if (p[j] > 0) for (const dj of [-2, -1, 1, 2]) { const i = (j + dj + 20) % 20; if (p[i] >= 4) continue; const q = p.slice(); q[j]--; q[i]++; out.push(q.join('')); } return out; };
  const all = new Set(base); for (const k of base) for (const k2 of moves(k)) all.add(k2);
  for (const k of base.slice(0, 4)) for (const k2 of moves(k)) for (const k3 of moves(k2)) all.add(k3);
  const keys = [...all], tot = prev.concat([cur]).reduce((x, c) => x + c.best, 0);
  const scoreOf = async (ch, dM) => { const B = new Uint8Array(keys.length * 20); keys.forEach((k, i) => { for (let j = 0; j < 20; j++) B[i * 20 + j] = +k[mod20(ch.M + dM + 13 + j)]; });
    const r = await one(ch.maps, [{ type: 'cscore', a: ch.a, hyps: ch.hyps, cands: B }]); return Array.from(r[0].out, x => x - ch.best); };
  const sp = new Float64Array(keys.length);
  // v265: the earlier Charges' scores and this one's three frames in parallel workers (each its own; v264 and before one after another, 1.7-2.3 s
  // on the 12-12 T4 locks); the same sums, taken in the same order
  const DM = [0, -1, 1], par = !window.__fb14JointSeq, tj = performance.now();
  const prevSc = par ? await Promise.all(prev.map(ch => scoreOf(ch, 0))) : null, curSc = par ? await Promise.all(DM.map(dM => scoreOf(cur, dM))) : null;
  for (let j = 0; j < prev.length; j++) (par ? prevSc[j] : await scoreOf(prev[j], 0)).forEach((x, i) => { sp[i] += x; });
  // this Charge's confirm on the clock is good to a frame (the trigger picture): each of M - 1, M, M + 1 is tried
  let bestD = 0, bestMx = -1e30, bestS = null;
  for (let jd = 0; jd < DM.length; jd++) { const dM = DM[jd], sc = par ? curSc[jd] : await scoreOf(cur, dM), S = sc.map((x, i) => x + sp[i]); let mx = -Infinity; for (let i = 0; i < S.length; i++) if (S[i] > mx) mx = S[i];     // v235: no spread (19:21 log: 'Maximum call stack size exceeded' on a big key set)
     if (mx > bestMx + 1e-6) { bestMx = mx; bestD = dM; bestS = S; } }
  const keep = new Map(); keys.forEach((k, i) => { if (bestS[i] >= bestMx - FB14_JTOL * tot) keep.set(k, bestS[i] - bestMx); });
  if (keep.size > 64) { const top = [...keep.entries()].sort((x, y) => y[1] - x[1]).slice(0, 64); keep.clear(); for (const [k, v] of top) keep.set(k, v); }
  slog('fb14Joint', { charges: prev.length + 1, cands: keys.length, kept: keep.size, best: Math.round(bestMx), dM: bestD, ms: Math.round(performance.now() - tj), par });
  if (window.__fb14truthAura) { const i = keys.indexOf(window.__fb14truthAura); slog('fb14JointTruth', { inCands: i >= 0, rel: i >= 0 ? Math.round(bestS[i] - bestMx) : null, tot: Math.round(tot), perCharge: i >= 0 ? Math.round(bestS[i] - sp[i]) + ' / ' + Math.round(sp[i]) : null }); }
  return { cur, keep, tot, dM: bestD, MJ: M + bestD };     // v339: MJ, the frame this Charge's rays were scored on (fb14FreshCore reads the patterns there)
}
/* v322 (console 12-19 08:55 on v320, T2: the narrowed carried lock at 670.28 s, the plan 1.1 s later on 808 at 88% (pp 0.91, doubt 0.06), the
 * press on time - the input display puts it where T1 / T4 / T6 / T7's were, within a frame - and Bowser's Body Slam hit: Mario died, the Life
 * Shroom. The carried lock's own full read (this Charge's fits and the aura pattern scored over T1's and T2's rays together, fb14Joint: the
 * one check of T1's aura split, v293) was stopped 2.0 s before the press by v205's quiet rule, so the plan stood on T1's splits alone; after
 * the hit T3's re-lock fit nothing (doubt 0.997) and T4's Charge matched none of the 526 states carried, on the same RNG stream (T2 ->
 * T4: 3058 steps): the stream was right, the states' other parts were not. Earlier runs pressed T2 13-14 s after its Charge, so the read
 * was in; this one 6.7 s.) Now a T2 / T4 plan waits for that read (FB14.freshPend, set here) up to FB14_FRESH_WAIT_MS after it began:
 * on 08:55 that is about a second more on the Strategies screen. window.__fb14NoFreshWait: v320's. */
const FB14_FRESH_WAIT_MS = 4000;
async function fb14Refine(res, G, o) {
  fb14Sync();     // v327: a pending lock tail first
  FB14.refining = true; let pend = null;
  if (o && o.carryFresh) { const s = typeof fb14Step === 'function' ? fb14Step() : null; pend = FB14.freshPend = { turn: s && s.fb14, t: performance.now() }; }
  try { return await fb14Refine1(res, G, o); } finally { FB14.refining = false; if (pend && FB14.freshPend === pend) { FB14.freshPend = null; slog('fb14FreshPendEnd', { turn: pend.turn, ms: Math.round(performance.now() - pend.t) }); } }
}
async function fb14Refine1(res, G, o) {
  // v329: o.late (fb14RescueRun): the same read again after the press, on the capture's own centre (o.cen), the reader's clock and info untouched
  const late = !!(o && o.late), cen = late ? o.cen : CHG.cen; let res00 = null;
  const quiet = at => { const q = o && o.carryFresh ? fb14FreshQuiet() : null; if (q != null) { slog('fb14CarryFreshHeld', { turn: FB14.turn, at, msToPress: Math.round(q), doubt: +(FB14.doubt || 0).toFixed(4) }); if (res00) fb14RescueQueue(res00, G, at); } return q != null; };
  if (!late) { const tt = fb14TrigT(); if (tt != null || res.trigT == null) res.trigT = tt; }      // v94: on the burst's frame 3 (fb14TrigPhase). v179: a carry-fresh read keeps the lock's (the reader re-armed after the lock: 'carry fresh: reading t of null', d7000004 T2)
  if (o && o.carryFresh) res00 = Object.assign({}, res);     // v329: the read as it starts (the placement below moves res.trigT)
  try {
    const top = res.top && res.top[0]; if (!top || !G || !cen || !chgSearch.mod) return res;
    const shifted = d => fbShiftG(G, d);
    const one = (maps, msgs) => new Promise((resolve, reject) => {
      const w = new Worker(chgSearch.url), out = []; let k = -1;
      const next = () => { k++; if (k >= msgs.length) { w.terminate(); resolve(out); return; } w.postMessage(msgs[k]); };
      w.onmessage = e => { if (e.data.type === 'error') { w.terminate(); reject(new Error(e.data.msg)); return; } if (e.data.type !== 'ready') out.push(fb1hViews(e.data)); next(); };
      w.onerror = e => { w.terminate(); reject(new Error(e.message || 'worker')); };
      if (typeof chgPostSpaced === 'function') chgPostSpaced(w, { type: 'init', mod: chgSearch.mod, S: maps.S, C: maps.C, N: CHG_N, ND: CHG_ND, K: 16, pat: fb2Patterns().bytes }); else w.postMessage({ type: 'init', mod: chgSearch.mod, S: maps.S, C: maps.C, N: CHG_N, ND: CHG_ND, K: 16, pat: fb2Patterns().bytes });     // v327: one a task
    });
    // v265 (console 12-12 12:39 T2: the carried lock's background fresh read - FB14_CARRY_FRESH - ran its 20000-fit list on one worker, ~12 s
    // under the plans' load, and came in 1.4 s before the press, held; T4's fresh locks 1.7-2.3 s of placement / fit / joint after the search):
    // a fit message here is split over fb14RefineW() workers as the search's (v264 fb1hSplit: the same list), the joint's scores in parallel
    const oneFit = async (maps, msg) => { const K = window.__fb14RefineOne ? 1 : fb14RefineW(); if (K === 1) return (await one(maps, [msg]))[0];
      const rs = await Promise.all(Array.from({ length: K }, (_, k) => one(maps, [Object.assign({}, msg, { parts: K, part: k })]).then(r => r[0]))); return fb1hMerge(rs, K); };
    const t0 = performance.now(), sc = { 0: top.sc }, alt = {};
    // v92 (e2e 5eed0fb2 T2 on the stream: trigger -> plan 9 s, 2.8 s of it this re-read): a stream lock chose its placement
    // in the window's own search (as placed, then one frame early: no console read was late), so it is not re-read here
    if (res.stream) { if (!late) slog('fb14Placement', { kept: res.stream.shift || 0, skipped: 'stream' }); res.placeScores = sc; const maps = await chgMapsA(G, cen, CHG_N); let out = res;
      if (out.fb1 && out.fb1.hyps && out.fb1.hyps.light) { const r = await oneFit(maps, { type: 'fb1h', s0: top.seed, tol: FB14_NTOL, max: 20000 }); out = Object.assign({}, out, { fb1: Object.assign({}, out.fb1, { hyps: r }) }); }
      if (quiet('joint')) return null;
      out.maps0 = maps; out.joint = await fb14Joint(out, maps, one, late ? o.src : undefined).catch(e => { slog('fb14JointError', { msg: String(e && e.message || e) }); return null; }); return out; }
    // v99 (e2e 1234abcd T1 on this machine: the placement 3.05 s, the plan 0.1 s after the patient runner's 12 s): the two
    // shifted reads in parallel workers
    if (quiet('placement')) return null;
    for (const d of [-1, 1]) alt[d] = await chgMapsA(shifted(d), cen, CHG_N);     // v136: in slices (the page stalled 230-320 ms here)
    const rs = await Promise.all([-1, 1].map(d => one(alt[d], [{ type: 'fb1', seeds: [top.seed], v: null }]))); [-1, 1].forEach((d, i) => { sc[d] = rs[i][0].out[0].sc; });
    let best = 0; for (const d of [-1, 1]) if (sc[d] > sc[best] * 1.03) best = d;
    slog(late ? 'fb14RescuePlacement' : 'fb14Placement', { scores: { '-1': Math.round(sc[-1]), 0: Math.round(sc[0]), '+1': Math.round(sc[1]) }, kept: best, ms: Math.round(performance.now() - t0) });
    res.placeScores = sc;
    let out = res, maps = best ? alt[best] : await chgMapsA(G, cen, CHG_N);
    if (best) {
      const r = [await oneFit(alt[best], { type: 'fb1h', s0: top.seed, tol: FB14_TOL, max: 4000 })];
      if (CHG.trig && !late) { CHG.trig.t += best * FRAME; CHG.trig.n = (CHG.trig.n || 3) - best; }     // the trigger picture was frame 3 - best
      res.trigT += best * FRAME;
      if (CHG.info && !late) CHG.info.placementShift = best;     // v134 (console 20:36 T4: the reader was reset for the next Charge during this re-read; the TypeError dropped the placement and the full fit list, no T4 lock)
      out = Object.assign({}, res, { fb1: Object.assign({}, res.fb1, { hyps: r[0] }) }); out.trigT = res.trigT;
    }
    // v92: a narrowed (carried) read sent only the fits' end seeds (fb1h light: 0.6 s, not 4 s); its rays matched none of
    // the carried states, so the fresh fits need the whole list now
    if (out.fb1 && out.fb1.hyps && out.fb1.hyps.light) { const r = await oneFit(maps, { type: 'fb1h', s0: top.seed, tol: FB14_NTOL, max: 20000 }); out = Object.assign({}, out, { fb1: Object.assign({}, out.fb1, { hyps: r }) }); }
    if (quiet('joint')) return null;
    out.maps0 = maps; out.joint = CHG.prof && CHG.prof.id === 'fbp1' && !late ? null : await fb14Joint(out, maps, one, late ? o.src : undefined).catch(e => { slog('fb14JointError', { msg: String(e && e.message || e) }); return null; });     // v132: no joint fit for Phase 1 (phase 2's Charges are another fight)
    return out;
  } catch (e) { slog('fb14PlacementError', { msg: String(e && e.message || e) }); return res; }
}
/* FB2 profile 'fb1' stage 2 (charge_live.js chgSearch): the relaxed score of every candidate, then the structured fit of
 * the best one */
/* v239 (console 12-04 17:27, T1: the shift -1 re-read took 6.6 s, 3.4 s of it stage 2 on 1122 candidates; the lock came after Cloud Nine and
 * T1 had no plan): a wide re-read scores its first FB1_S2_FIRST by joint rank (and the per-effect picks) first, and stops there when the best
 * is a clear lock (FB1_EARLY_MIN, FB1_EARLY_RATIO over the best off its stream, stricter than the lock's 1.8); else the rest as before. On the
 * 9 kept T1 re-reads measured, the true seed ranked 0-486 of the joint order (README v239) */
const FB1_S2_FIRST = 320, FB1_EARLY_MIN = 3500, FB1_EARLY_RATIO = 2.0;
function fb1OffStream(all) {
  if (all.length < 2) return all;
  const b0 = all[0].seed >>> 0, near = new Set(); let x = b0, y = b0; for (let k = 0; k <= 48; k++) { near.add(x >>> 0); near.add(y >>> 0); x = fbAdv(x); y = Math.imul((y - 1) >>> 0, 0x6A76AE6D) >>> 0; }
  return [all[0]].concat(all.slice(1).filter(o => !near.has(o.seed >>> 0)));
}
async function fb1Stage2(W, call, top, times, t3, narrow, noHy) {     // noHy (v248): no fit here (chgSearch fits the winner of its two passes, fb1Hyps)
  const V = top.v && top.v.every(x => x != null) ? top.v : null;
  const score = async idxAll => { const ps = []; for (let k = 0; k < W.length; k++) { const idx = idxAll.filter((i, j) => j % W.length === k), sd = idx.map(i => top[i]); if (sd.length) ps.push(call(W[k], { type: 'fb1', seeds: sd, v: V ? idx.map(i => V[i]) : null }, 'fb1').then(r => r.out.map((o, i) => ({ seed: sd[i], sc: o.sc })))); } return [].concat(...(await Promise.all(ps))); };
  const nOwn = top.own || 0, early = !narrow && top.length - nOwn > 2 * FB1_S2_FIRST && !window.__fb1NoEarly;
  let all;
  if (early) {
    const first = []; for (let i = 0; i < FB1_S2_FIRST; i++) first.push(i); for (let i = top.length - nOwn; i < top.length; i++) first.push(i);
    all = (await score(first)).sort((a, b) => b.sc - a.sc); const off = fb1OffStream(all), b = off[0], r = off[1];
    const ok = b && b.sc >= FB1_EARLY_MIN && (!r || b.sc >= FB1_EARLY_RATIO * Math.max(1, r.sc));
    times.early = { n: first.length, of: top.length, best: b ? Math.round(b.sc) : null, ratio: b && r ? +(b.sc / Math.max(1, r.sc)).toFixed(2) : null, stop: !!ok };
    if (window.__fb1EarlyLog) window.__fb1EarlyLog.push(Object.assign({ seed: b ? (b.seed >>> 0).toString(16) : null }, times.early));     // (tests)
    if (!ok) { const fs = new Set(first), rest = []; for (let i = 0; i < top.length; i++) if (!fs.has(i)) rest.push(i); all = all.concat(await score(rest)).sort((a, b) => b.sc - a.sc); }
  } else { const idx = []; for (let i = 0; i < top.length; i++) idx.push(i); all = (await score(idx)).sort((a, b) => b.sc - a.sc); }
  // a candidate on the best one's stream a few steps away shares B's rays and every respawn (B's creation is 24 + v steps
  // after A's base draw for any v), so it scores all but A's initial rays: the same seed, not a rival (T1 render: the true
  // seed 5853, the one 1 step off 4645). The runner-up for the lock's ratio is the best candidate off that stream.
  if (all.length > 1) { const b0 = all[0].seed >>> 0, near = new Set(); let x = b0, y = b0; for (let k = 0; k <= 48; k++) { near.add(x >>> 0); near.add(y >>> 0); x = fbAdv(x); y = Math.imul((y - 1) >>> 0, 0x6A76AE6D) >>> 0; }
    const same = all.filter((o, i) => i > 0 && near.has(o.seed >>> 0)); all = [all[0]].concat(all.slice(1).filter(o => !near.has(o.seed >>> 0))); times.sameStream = same.length; }
  times.stage2 = Math.round(performance.now() - t3);
  if (noHy) return { top: all.slice(0, 5), fb1: { hyps: null, times } };
  return { top: all.slice(0, 5), fb1: { hyps: await fb1Hyps(W, call, all[0], times, narrow), times } };
}
/* v264 (console 12-10 16:15, Ultra Boots Phase 2 T1: the full search's fit took 4.3 s of its 11.3 - 29 fits within FB14_TOL, so the v192 wide
 * fit, 4000 of 7033, each with its aura alternatives, on one worker while the others sat idle - and T1 locked 13.9 s after the Charge, past
 * Cloud Nine's skip window): every fit message is split over all the search's workers (each builds every K-th fit of the same sorted list,
 * merged back in order: the same list). window.__fb1hOne: one worker, as v263 */
function fb1hViews(r) {     // v264: a fit message's flat alternatives (charge_live.js worker 'fb1h') as each fit's alts / altSc, as before
  if (!r || r.type !== 'fb1h' || !r.hy) return r;
  const U = r.altU, S = r.altS;
  // v327 (the 08:55 replay: 20-36 ms of each fit message's task, 6000 fits x ~60 views): each fit's alts made the first time they are read
  // (fbAuraVariants: the lock's slices; the joint: its 200 best), the same views. window.__fb1hEager: all at once
  for (const h of r.hy) { if (h.a0 == null) continue; const a0 = h.a0, na = h.na, mk = () => { const L = new Array(na); for (let i = 0; i < na; i++) L[i] = U.subarray((a0 + i) * 20, (a0 + i + 1) * 20); return L; };
    if (window.__fb1hEager) h.alts = mk();
    else Object.defineProperty(h, 'alts', { configurable: true, enumerable: true, get() { const L = mk(); Object.defineProperty(h, 'alts', { value: L, writable: true, configurable: true, enumerable: true }); return L; }, set(v) { Object.defineProperty(h, 'alts', { value: v, writable: true, configurable: true, enumerable: true }); } });
    h.altSc = S.subarray(a0, a0 + na); delete h.a0; delete h.na; }
  delete r.altU; delete r.altS; return r;
}
function fb1hMerge(rs, K) {     // v265: the K parts' fits back in their order (fb1hSplit, fb14Refine1's oneFit)
  const n = rs[0].nCut || 0, hy = new Array(n);
  rs.forEach((r, k) => r.hy.forEach((h, i) => { hy[k + K * i] = h; }));
  return Object.assign({}, rs[0], { hy: hy.filter(Boolean), parts: K, ms: rs.map(r => r.ms) });
}
async function fb1hSplit(W, call, msg) {
  const K = window.__fb1hOne ? 1 : Math.max(1, W.length);
  if (K === 1) return fb1hViews(await call(W[0], msg, 'fb1h'));
  const rs = (await Promise.all(W.slice(0, K).map((w, k) => call(w, Object.assign({}, msg, { parts: K, part: k }), 'fb1h')))).map(fb1hViews);
  return fb1hMerge(rs, K);
}
const fbp1FitTol = () => typeof FBP1_FIT_TOL !== 'undefined' && typeof chgP === 'function' && chgP() && chgP().id === 'fbp1' && !window.__fbp1NarrowFit ? FBP1_FIT_TOL : FB14_TOL;     // v282: Phase 1's fits are taken wider (fbp1_live.js FBP1_FIT_TOL)
async function fb1Hyps(W, call, best, times, narrow) {
  const t4 = performance.now(), all = best ? [best] : [];
  // v87: on the carried stream (T2 / T4 narrowed) the fits are kept wider: the carried states pick among them
  let hy = all.length ? await fb1hSplit(W, call, { type: 'fb1h', s0: all[0].seed, tol: narrow ? FB14_NTOL : fbp1FitTol(), max: narrow ? 20000 : 4000, light: narrow && !window.__fb14full }) : null;
  // v192 (console 11-29 16:27, Phase 1: the fit within FB14_TOL of the best held 7 (other Phase 1 locks 120-200), 14 states, the coin ruled
  // them out (doubt 0.59 live, 1 replayed), no beep; replayed at 0.04 the true one is in: 1242 states, doubt 0.004, a 0.96 plan): a fit list
  // that thin is taken again FB14_TOL_WIDE wide
  // v338 (test_v192 since v282: 11-29 16:27's Phase 1 lock replayed at doubt 0.37 and a 55% plan, v192-v281 doubt 0.004 and 0.96): v282 takes
  // Phase 1's fits FBP1_FIT_TOL (0.02) wide, so its list was no longer thin by count and v192's wide retake never came, and the fits past
  // FB14_TOL waited unsplit (FBP1.pre). Phase 1's list is thin when its fits within FB14_TOL are (v192's measure), and a widened list is all
  // split at the Spiny Flip as v192-v281 did (H.p1Wide: fbp1Build). A Phase 1 list that is not thin is v282's, unchanged. __fbp1ThinOld: v337.
  const p1w = fbp1FitTol() !== FB14_TOL && !window.__fbp1ThinOld, thin = H => { if (!p1w || !H || !H.hy) return (H.n || 0) < FB14_HY_MIN; const c = H.best - FB14_TOL * Math.abs(H.best); let k = 0; for (const h of H.hy) if (h.sc >= c && ++k >= FB14_HY_MIN) return false; return true; };
  if (hy && !narrow && !window.__noWideFit && thin(hy)) { const h2 = await fb1hSplit(W, call, { type: 'fb1h', s0: all[0].seed, tol: FB14_TOL_WIDE, max: 4000 }); if (h2 && (h2.n || 0) > (hy.n || 0)) { slog('fb14FitsWidened', { n: hy.n, to: h2.n, tol: FB14_TOL_WIDE, ms: h2.ms, ms0: hy.ms, p1: p1w || undefined }); hy = h2; if (p1w) hy.p1Wide = true; } }
  times.hyps = Math.round(performance.now() - t4);
  return hy;
}
window.__fb14 = { v103: { boltLik: (S, h, b, c) => fb14BoltLik(S, h, b, c), SIG: FB14_BOLT_SIG, FLOOR: FB14_BOLT_FLOOR, Q: FB14_BOLT_Q, BOLT: FB14_BOLT }, v100: { atkFrame: (t, p) => fbAtkFrame(t, p), atkDecide: k => fbAtkDecide(k), boltFrame: (t, p) => fbBoltFrame(t, p), V: (S, h, b, c) => fb14V100(S, h, b, c), setBoltD: d => { FB14_BOLT_D = d; }, boltD: () => FB14_BOLT_D, FIRE: FB14_FIRE, CLS: FB14_CLS, ATKW: FB14_ATKW, CLSW: FB14_CLSW, BOLT: FB14_BOLT, BOLT_W: FB14_BOLT_W, UP: FB14_UP, hasV: () => fb14HasV(), weigh0: h => fb14Weigh(h, true) }, FB14_READX, armOk: (P, t) => fb14ArmOk(P, t), shareRaw: (L, a, b, turn) => fb14ShareU(L, a, b, turn), stSample: (L, n) => fb14Sample(L, n), resample: (Ls, l) => fb14Resample(Ls, l), doubtFloor: (t, d) => fb14DoubtFloor(t, d), relock3: h => fb14Relock3(h), T3: { FLOOR: FB14_T3_FLOOR, RELOCK: FB14_T3_RELOCK, WIDE: FB14_WIDE, NSAMPLE: FB14_NSAMPLE }, readX: (c, s) => fb14ReadX(c, s), van: (c, s) => fb14Van(c, s), phaseFit: pts => fb14PhaseFit(pts), trigPhase: () => fb14TrigPhase(), trigT: () => fb14TrigT(), SHIFTS_S: FB14_SHIFTS_S, FB14, FB14_DELTA, FB14_JELLY, FB14_MAXH, FB14_CHGD, cap: L => fb14Cap(L), held: () => fb14Held(), chgCands: () => fb14ChgCands(), preCands: () => fb14PreCands(), ownClose: (t, s) => fb14OwnClose(t, s), streamCands: S => fbStreamCands(S), streamSteps: (x, S) => fbStreamSteps(x, S), streamNote: (x, h) => fbStreamNote(x, h), slogTail: n => SLOG.slice(-n), frame: (t, pr) => fb14Frame(t, pr), chgState: v => { if (v != null) CHG.state = v; return CHG.state; }, msg: () => st.msg, FBS: () => ({ FBS_LO, FBS_HI, FBS_RATIO, FBS_MIN, FBS_HIMAX }), streamHi: (S, now) => fbStreamHi(S, now), streamWin: now => fbStreamWin(now), gapShifts: (b, g) => fb14GapShifts(b, g), gapCheck: (t, p) => fb14GapCheck(t, p), waveSplit: L => fb14WaveSplit(L), fbVars, trigger: () => fb14Trigger(), advance: h => fb14Advance(h), turnOver: k => fb14TurnOver(k), hpWatch: (t, pr) => fb14HpWatch(t, pr), fbStep, fbRun, fbClone, fbRi, fbAdv, plan: c => fb14Plan(c), weigh: h => fb14Weigh(h), input: (k, F, turn, sh) => fb14Input(k, F, turn, sh), lock: r => { const h = fb14Lock(r); fb14Sync(); return h; }, reset: () => fb14Reset(), confirm: (t, s) => fb14Confirm(t, s), pic: t => fbPic(t), pressT: F => fbPressT(F), bias: () => fb14Bias(), pressAdd: e => fb14PressAdd(e), t6cands: () => fb14T6Cands(), peach: () => fb14Peach(), fbNew: o => fbNew(o),
  v101: { SKIP: FB14_SKIP, BOX: FB14_BOX, VAN: FB14_VAN, win: () => fb14SkipWin(), LATE: FB14_SKIP_LATE, M: FB14_SKIP_M, SKSHIFTS: FB14_SKSHIFTS, SKUNC: FB14_SKUNC, skipMode: () => fb14SkipMode(), skipPhase: () => fb14SkipPhase(), skipBase: () => fb14SkipBase(), boxShare: g => fb14BoxShare(g), boxFrame: t => fb14BoxFrame(t), skipConfirm: t => fb14SkipConfirm(t), skipEv: (T, F, turn) => fbSkipEv(T, F, turn), leverId: () => fb14CurLever(), bias: id => fb14Bias(id), pressT: (F, id) => fbPressT(F, id) },
  shareU: (h, a, b, turn) => { fb14Advance(h); const W = fb14Weigh(h); return Array.from(fb14ShareU(fb14Sample(W.list, 300), a, b, turn)); }, C9UNC: FB14_C9UNC, C9SHIFTS: FB14_C9SHIFTS, anchor: (C, from, W, turn, PD, n) => fb14Anchor(C, from, W, turn, PD, n), ANCHOR_RTOL: FB14_ANCHOR_RTOL, TICK_DROP: FB14_TICK_DROP, ANCHOR_TOL: FB14_ANCHOR_TOL,
  share: (h, a, b, turn) => { fb14Advance(h); const W = fb14Weigh(h); return { doubt: W.doubt, n: W.list.length, share: Array.from(fb14Share(fb14Sample(W.list, 300), a, b, turn, fb14Kind(turn))) }; },
  sample: (b, w, h) => sample(b, w, h), tick: t => { FB14.tickH = null; fb14Tick(t); }, carryGone: () => fb14CarryGone(), reloadTargets: () => { targets = JSON.parse(localStorage.getItem('tot-targets') || '{}'); useTarget(); } };   // for tests
window.__fb14.v105 = { end48: (x0, M, q, c, pa) => fbEnd48(x0, M, q, c, pa), BIN: FB14_BIN, AV: FB14_AV, COMBOS: FB14_COMBOS };   // for tests (v105)
window.__fb14.v104 = { broad: (C, Wg, t, d, PD) => fb14Broad(C, Wg, t, d, PD), blind: t => fb14Blind(t), truthScore: (S, d) => fb14TruthScore(S, d), isTrueS: S => fb14IsTrueS(S) };
window.__fb14.truthSkipCheck = () => fb14TruthSkipCheck();
window.__fb14.v102 = { truthZero: t => fb14TruthZero(t), freshOpen: h => fb14FreshOpen(h), FRESH_D: FB14_FRESH_D, isTrue: S => fb14IsTrue(S) };   // for tests (v102)
window.__fb14.v108 = { keepIfOrphan: (P, w) => fb14KeepIfOrphan(P, w) };
window.__fb14.v110 = { t5Watch: (t, pr) => fb14T5Watch(t, pr), t3Hides: (t, pr) => fb14T3Hides(t, pr), falseBurst: () => fb14FalseBurst(), trigger: () => fb14Trigger(), T5_HIDE: FB14_T5_HIDE, T5_BACK: FB14_T5_BACK, key: S => fb14Key(S), prefetch: () => fb14Prefetch(), K: (k, d) => fb14K(k, d) };
window.__fb14.v134 = { behind: now => fb14Behind(now), lag: h => fb14Lag(h), CATCH_F: FB14_CATCH_F, CATCH_MS: FB14_CATCH_MS, CATCH_MAX: FB14_CATCH_MAX, prefetch: ms => fb14Prefetch(ms), horizon: now => fb14Horizon(now) };
