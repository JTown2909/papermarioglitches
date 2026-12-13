//@ Jr. Troopa on the Charge-lock route (jr_charge/README.md; charge_live/README.md v73). Inlined into page_template.html
//@ after fb2_live.js by shared/inline.py (//@ lines are dropped). Needs the page globals (R, FRAME, $, num, slog, st, zw, V,
//@ isRoute, RT, routeStep, setStep, render, PROF) and charge_live.js (CHG, CHG_PROF, chgReset, chgStartTracker, chgArena).
/* ---------- Jr. Troopa: one Charge lock carried through the fight ----------
 * The route (jr_charge/README.md): T1 Charge; Bomb - T2 Bomb; Whacka - T3 Charge; Bomb (Close Call) - T4 Bomb; Maple Syrup
 * (Close Call) - T5 Charge; Do Nothing (Close Call) - T6 Power Bounce (6+, Bomb if 5). Mario's T1 Super Charge rays lock
 * the seed (profile jr); the zero-wait tracker then carries it frame-exactly through every later confirm (emulator: every
 * frame from the T1 Charge to the T3/T4 Close Calls in 10 runs, from T3 to T6's cap rolls in 17; the page's own core
 * jr_charge/jc_check_core.js: 64/64 Charge segments, 110/110 outcomes). The levers are the confirms that decide a roll:
 * the T3 Bomb target A (Close Call at +179), the T4 Maple Syrup A (+163), the T5 Do Nothing A (+26) and the T6 Power
 * Bounce A (cap rolls at +78/+105/+132/+159); each is beeped on its target screen with the Hallway's machinery (zwPlan:
 * window types, beeps, offsets, the v72 weighting and doubt, the beeps stopped on a bad plan).
 *
 * Turn tracking: every confirm on this route but Bombette's Do Nothing hides the status bar a fixed number of frames
 * after the A (emulator: Mario's actions 3, Bombette's Bomb 4); Do Nothing is read from its Strategies screen closing
 * (or the bar hiding when Jr. Troopa's turn starts, JRS()). The page counts the hides after a menu (bar up 0.3 s+) in
 * route order (JRS()), each one an input to the tracker with its frame -2..+1 (JR_SHIFTS: the coin settles them). The
 * Charge bursts anchor the count (T1, T3, T5).
 *
 * Deaths: a Close Call that fails kills Mario and the Life Shroom revives him at 10 HP: 933-939 RNG steps nobody
 * models, so the carry ends there. The status bar is up through Jr. Troopa's turn (emulator: back ~134 frames after the
 * Bomb, up through the hit, the death and the revive), so the page reads Mario's HP from it: at 2 HP the tens place left
 * of the units is empty, after the revive it shows the "1" of 10 (jrTens; the revive comes before the next menu, which
 * opens 246 / 230 / 93 frames after the Bomb / Syrup / Do Nothing confirm with a dodge and 359 frames later with a death,
 * every emulator run). A dodge (the next confirm, or that time passing, with no 10 HP seen) drops the states that would
 * have died; a death turns the tracker off (the next turn has no roll at 10 HP: Syrup / Do Nothing whenever you like),
 * and the next Charge locks again.
 * Each later Charge (T3, T5) is also read: its lock checks the carry (the carried states stepped to its frame 0); if
 * none fits, the tracker starts again from the new lock and the confirms since its Charge. */
const JR_SEQ = [
  { id: 'jr_charge', t: 'T1', charge: true, hide: 3 },
  { id: 'jr_bomb_t1', t: 'T1', hide: 4 },
  { id: 'jr_bomb', t: 'T2', hide: 4 },
  { id: 'jr_whacka', t: 'T2', hide: 3, rearm: true },
  { id: 'jr_charge', t: 'T3', charge: true, hide: 3 },
  // v113 (x1803 T3: read 191.15 on the window 192-193, "failing", dodged; the v112 fit of 5 Bomb presses best at +1.5, x1441 one more):
  // the T3 Bomb's bar-hide read is taken 1 frame later (hide 3, was 4); the carry's -2..+1 shifts are unchanged
  { id: 'jr_bomb_cc', t: 'T3', hide: 3, prof: 'jrcc_bomb', cc: 179, next: 246, what: 'Bomb', revive: 7 },
  { id: 'jr_bomb', t: 'T4', hide: 4 },
  { id: 'jr_syrup_cc', t: 'T4', hide: 3, prof: 'jrcc_syrup', cc: 163, hit: 'jr_syrup_hit', next: 230, what: 'Maple Syrup', rearm: true, revive: 9 },
  { id: 'jr_charge', t: 'T5', charge: true, hide: 3 },
  { id: 'jr_nothing_cc', t: 'T5', hide: 3, prof: 'jrcc_nothing', cc: 26, hit: 'jr_nothing_hit', next: 93, what: 'Do Nothing', strat: true },
  { id: 'jr_pb', t: 'T6', hide: 3, prof: 'jrpb5', what: 'Power Bounce' } ];
/* v85, the Normal Boots route (charge_live/README.md v85): Goombario instead of Bombette, Mario's Super Charge every turn but
 * T3 (Maple Syrup) and T6/T7. A Goombario Charge (nb_gch, hide 4: its target-screen A, gStatusBar off 3 frames later as
 * Bombette's Bomb) is followed by the A that closes its "attack power up" box (cancel: P = +73..+132, or +133 untouched):
 * the Close Call hangs off P (cancel id, ccP frames after P; Hallway: Bowser's AI at P + 16, ai). The page reads P from the
 * status bar coming back (P + 5, emulator: every run; nbCancelSeen). cancel entries: the route moves on after P, not G.
 * menu: frames from the confirm before the next lever can be planned (jrPlanFloor; after a Super Charge Goombario's menu opens
 * 154 frames later without the popup A, emulator; 150 leaves the runner time to reach his Charge's target screen).
 * The Headbonk (T5) is a plain target-screen lever (Close Call +143). T6 Whacka (10 HP after it: Jr. Troopa's hit, no roll)
 * and Goombario's Do Nothing (Strategies, as Bombette's), T7 Power Bounce 5+ (jrpb5n) from the carry. */
const JR_SEQ_NB = [
  { id: 'jr_charge', t: 'T1', charge: true, hide: 3, menu: 110 },
  { id: 'nb_gch', t: 'T1', hide: 4, cancel: 'nb_jrhit', what: 'A on Goombario\'s box', rearm: true },
  { id: 'jr_charge', t: 'T2', charge: true, hide: 3, menu: 150 },
  { id: 'nb_gch', t: 'T2', hide: 4, cancel: 'nb_jrcc', ccP: 29, hit: 'nb_jrhit', next: 97, prof: 'jrcc_gch', profW: 'jrcc_gchw', what: 'A on Goombario\'s box', revive: 5 },
  { id: 'nb_syrup', t: 'T3', hide: 3, menu: 160, rearm: true },
  { id: 'nb_gch', t: 'T3', hide: 4, cancel: 'nb_jrcc', ccP: 29, hit: 'nb_jrhit', next: 97, prof: 'jrcc_gch', profW: 'jrcc_gchw', what: 'A on Goombario\'s box', revive: 7 },
  { id: 'jr_charge', t: 'T4', charge: true, hide: 3, menu: 150 },
  { id: 'nb_gch', t: 'T4', hide: 4, cancel: 'nb_jrcc', ccP: 29, hit: 'nb_jrhit', next: 97, prof: 'jrcc_gch', profW: 'jrcc_gchw', what: 'A on Goombario\'s box', rearm: true, revive: 9 },
  { id: 'jr_charge', t: 'T5', charge: true, hide: 3, menu: 150 },
  { id: 'nb_hb', t: 'T5', hide: 4, prof: 'jrcc_hb', cc: 143, hit: 'nb_hb_hit', next: 210, what: 'Headbonk' },
  { id: 'nb_whacka', t: 'T6', hide: 3 },
  { id: 'jr_nothing_hit', t: 'T6', hide: 3, strat: true, what: 'Do Nothing' },
  { id: 'jr_pb_nb', t: 'T7', hide: 3, prof: 'jrpb5n', what: 'Power Bounce' } ];
const HW_SEQ_NB = [
  { id: 'hw_charge', t: 'T1', charge: true, hide: 3, menu: 150 },
  { id: 'nb_gch', t: 'T1', hide: 4, cancel: 'nb_hwhit', what: 'A on Goombario\'s box' },     // v220: no Close Call on T1: Mario out of Danger takes Bowser's hit (nb_hwhit: the Ultra Boots T1's hit model), the carry goes on
  { id: 'to_nb', t: 'T2', hide: 3, prof: 'timeout', what: 'Time Out' },
  // v208: T3 / T4 carried (Bowser STOPped: Goombario's Charges and his box As draw nothing more; T4's Super Charge counted from the bar,
  // not read: the T5 step keeps its shine lock), T5's Power Bounce 6+ planned from the carry (nb_cc/hw_route_log.py; README v208)
  { id: 'nb_gch', t: 'T2', hide: 4, cancel: 'nb_hwstop', next: 62, what: 'A on Goombario\'s box' },
  { id: 'nb_syrup', t: 'T3', hide: 3, menu: 160 },
  { id: 'nb_gch', t: 'T3', hide: 4, cancel: 'nb_hwstop', next: 62, what: 'A on Goombario\'s box', rearm: true },
  { id: 'hw_charge', t: 'T4', charge: true, hide: 3, menu: 150 },
  { id: 'nb_gch', t: 'T4', hide: 4, cancel: 'nb_hwstop', next: 62, what: 'A on Goombario\'s box' },
  { id: 'hw_pb_nb', t: 'T5', hide: 3, prof: 'hwpb6n', what: 'Power Bounce' } ];
/* v109, the partnerless route (ENDGAME_JR_PL): Mario's action, then Do Nothing; the Close Calls on T2-T5's Do Nothing (+26, taken
 * as Bombette's: not checked), Jr. Troopa's hit with no roll on T1 / T6 (Mario over 5 HP), a death's revive leaves the next turn
 * at 10 HP (no roll). */
/* v111 (logs jr1126 / jr1128 / x1024: the T2 / T4 / T5 Charges were never read, CHG stayed 'locked' from T1, so a carry lost to a
 * death (zwInconsistent in the revive) had no new lock and T3-T7 planned nothing): rearm on the confirm before each later Charge.
 * T7: Bounce x6 is the goal (no Bomb after it on this route): the route step's six6 aims at the 6+ run whatever it costs on 5+
 * (ppPick 'six6'; v110 took the 6 run only within PP_SIX_TOL of the 5+ pick, as the Bombette route's T6 where a 5 is finished by the Bomb). */
/* v112 (logs x1027 / x1420: the coin fit no state after T6, zwInconsistent at 776 / 1891, T7 planned nothing): T6's Whacka was the
 * Bombette route's jr_whacka, whose Jr. Troopa hit on +190 belongs to a turn where Whacka is the last action. Here Bombette's Do
 * Nothing follows it and the hit hangs off that (jr_nothing_hit, +53): the hit was counted twice. Emulator (pl_route_log.py, 4
 * seeds, Bombette out doing nothing, Ultra Boots, Power Bounce / Charge / Power Rush / Close Call): T6 draws = Whacka's 22 x
 * [359, 10, 10] on +118 and the hit's 10 x 359 on Do Nothing + 53, nothing else; the page core matched every frame from the T1
 * Charge to the T7 Power Bounce confirm with nb_whacka (the same draws, no hit) and broke at Whacka + 191 with jr_whacka. The bar
 * hides 3 frames after the Whacka A (as every Mario action); Bombette's menu opens 153 frames after it. */
const JR_SEQ_PL = [
  { id: 'jr_charge', t: 'T1', charge: true, hide: 3 },
  { id: 'jr_nothing_hit', t: 'T1', hide: 3, strat: true, what: 'Do Nothing', rearm: true },
  { id: 'jr_charge', t: 'T2', charge: true, hide: 3 },
  { id: 'jr_nothing_cc', t: 'T2', hide: 3, prof: 'jrcc_nothing', cc: 26, hit: 'jr_nothing_hit', next: 93, what: 'Do Nothing', strat: true, revive: 5 },
  { id: 'nb_syrup', t: 'T3', hide: 3, menu: 160 },
  { id: 'jr_nothing_cc', t: 'T3', hide: 3, prof: 'jrcc_nothing', cc: 26, hit: 'jr_nothing_hit', next: 93, what: 'Do Nothing', strat: true, revive: 7, rearm: true },
  { id: 'jr_charge', t: 'T4', charge: true, hide: 3 },
  { id: 'jr_nothing_cc', t: 'T4', hide: 3, prof: 'jrcc_nothing', cc: 26, hit: 'jr_nothing_hit', next: 93, what: 'Do Nothing', strat: true, revive: 9, rearm: true },
  { id: 'jr_charge', t: 'T5', charge: true, hide: 3 },
  { id: 'jr_nothing_cc', t: 'T5', hide: 3, prof: 'jrcc_nothing', cc: 26, hit: 'jr_nothing_hit', next: 93, what: 'Do Nothing', strat: true },
  { id: 'nb_whacka', t: 'T6', hide: 3, rearm: true },     // v112: Whacka's sparkles only (jr_whacka adds Jr. Troopa's hit on +190: Whacka is T2's last action on the Bombette route)
  { id: 'jr_nothing_hit', t: 'T6', hide: 3, strat: true, what: 'Do Nothing' },
  { id: 'jr_pb', t: 'T7', hide: 3, prof: 'jrpb5p', what: 'Power Bounce' } ];     // v117: the first hit 13 (jrpb5p), not the Bombette route's 10
const JR_SEQS = { ultra: JR_SEQ, nbjr: JR_SEQ_NB, nbhw: HW_SEQ_NB, ultrapl: JR_SEQ_PL };
const jrStepSeq = () => { const s = isRoute() && RT()[routeStep]; return (s && s.seq) || 'ultra'; };
/* v109 (logs 07-48-18 / 07-49-56: the picture loop died after a Normal Boots fight): after jrEnd (JRT.on false) the sequence fell back
 * to the route step's, while JRT.out / JRT.origin still held the finished fight's confirms; jrStatusLine (the Charge panel, every
 * picture) then read JR_SEQ[k] of a Normal Boots k and threw. The finished fight's own sequence stays until jrReset */
const JRS = () => JR_SEQS[(JRT && JRT.seq) || jrStepSeq()] || JR_SEQ;
// v85: what the beeped press is on a Goombario Charge turn (by the Settings mode)
const jrWhat = s => (!s ? null : s.cancel ? (jrSeqProf(s) === s.profW ? 'Goombario\'s Charge confirm' : 'A on Goombario\'s box') : s.what);
const jrSeqProf = s => (s && s.profW && (typeof nbccMode !== 'function' || nbccMode() === 'wait') ? s.profW : s && s.prof);
// the P read from the bar coming back: -2..+1 as the hides (a dropped picture reads it late)
const NB_SHIFTS = [[-2, 0.15], [-1, 0.25], [0, 0.4], [1, 0.2]];
const NB_SHIFTS_BLIND = [[-3, 0.05], [-2, 0.1], [-1, 0.2], [0, 0.3], [1, 0.2], [2, 0.1], [3, 0.05]];   // the bar's return not seen: the beeped frame, the runner's press spread
const JR_DEATH = 359;          // frames a death and the Life Shroom revive add before the next menu (emulator: every run)
// a confirm read from the bar hiding: -2..+1 frames, as the Spiny Flip's (CHG_SHIFTS): a dropped picture only ever reads it
// late (the frame-fed end to end under load read the T3 Bomb 2 frames late and the T3 Charge 1-2 late)
const JR_SHIFTS = [[-2, 0.15], [-1, 0.25], [0, 0.4], [1, 0.2]];
/* when the outcome seen (a dodge) fits none of the states, the Close Call confirm is tried again -4..+4 from the states
 * before it (jrRecover): the states left are a reconstruction, never beeped on until the coin confirms them (jrReconOk) */
const JR_SHIFTS_WIDE = [[-4, 0.03], [-3, 0.07], [-2, 0.15], [-1, 0.2], [0, 0.25], [1, 0.15], [2, 0.08], [3, 0.05], [4, 0.02]];
const JR_RECON_TAPS = 2;       // shines the heaviest reconstructed state must have matched (and none missed) before a beep
/* v86.1 (console 2026-11-09, logs 1794269702752 / 1794269850246, clips 19-14-36 / 19-17-03): a hide counts as a confirm
 * after 600+ ms of bar up (as hudWatch's barHide and the Charge's arming; v86 took 300). On battle entry the bar shows
 * 380-400 ms before Jr. Troopa's speech hides it; v86 counted that as the T1 Bomb. The fastest console confirm in every
 * log: 1133 ms (the T1 Charge right after the speech). */
const JR_UPMIN = 600;
/* v86.1: the bar gone this long is no turn of the fight (a reset, the walk back, the battle loading; the longest gap inside
 * the fight is a Power Bounce or a death + revive with the bar up): the bar's return after it may be a new battle */
const JR_ENTRY_GAP = 12000, JR_TO_GAP_MAX = 30000;
/* v86.1: a hide after this much bar up (an idle runner, or a reset after it: 104883 ms in log 1794269850246) counts only
 * once the bar is back within JR_ENTRY_GAP; a reset never brings it back that soon (a real confirm after a long idle does:
 * the T5 Charge 84016 ms after the T4 death, same log, is anchored by its burst at once) */
const JR_UPHOLD = 30000;
/* blind odds (jr_charge/README.md, jc_odds.py): Close Call 30%; Power Bounce 5+ 67.5%, 6+ 32.2% */
const JR_BLIND = { cc: 0.30, p5: 0.675, p6: 0.322 };
const JRT = { bar: {} };
function jrReset(why) {
  // v86.1: the Charge already seen stays seen (v86 set it null, and the next frame's jrTick started a "new fight" at the
  // PREVIOUS Charge's time: the restart consumed T1 with a stale burst)
  const seen = typeof CHG !== 'undefined' && CHG ? CHG.trig || null : null;
  if (JRT.bar) JRT.bar.held = null;
  Object.assign(JRT, { on: false, k: 0, anchor: null, chargeK: null, inputs: [], dead: null, hp10: {}, out: {}, ccPend: null, snap: null, lockK: null, cross: null, t0: null, trigSeen: null, hides: [], hist: [], why: why || null, ccSnap: null, recon: null, lost: null, lastLock: null, lostF: null, shineTry: 0, shineRec: null, seq: null, cancel: null, hpd: null, itemPick: {} });
  JRT.trigSeen = seen;
  if (zw.on && zw.fight === 'jr') zw.on = false;
}
jrReset();
var JR_READY = true;     // (var: charge_live.js's chgShow runs at load, before this file's consts exist)
const jrStepNow = () => isRoute() && !!RT()[routeStep] && RT()[routeStep].jr != null;
const jrZw = () => zw.on && zw.fight === 'jr' && jrStepNow() && PROF().group === 'jr' && !jrStepAt10() && jrReconOk();
/* the route step for the next confirm k: the first Jr. Troopa step whose confirm is k or later (past the last: the step
 * after the fight) */
function jrStepFor(k) {
  const L = RT(), sq = (JRT.on && JRT.seq) || jrStepSeq(); let last = -1;
  for (let i = 0; i < L.length; i++) if (L[i].jr != null && (L[i].seq || 'ultra') === sq) { if (L[i].jr >= k) return i; last = i; }
  return last >= 0 ? last + 1 : -1;
}
function jrGo(k) {
  JRT.k = k; const i = jrStepFor(k);
  if (i >= 0 && i < RT().length && i !== routeStep) { JRT.stepping = true; try { setStep(i); } finally { JRT.stepping = false; } }
}
// the step's roll does not happen: Mario at 10 HP after a revive (no Close Call), or the carry ended before it
function jrStepAt10() { const s = jrStepNow() && RT()[routeStep]; return !!(s && JRT.hp10[s.jr]); }
/* ---------- the status bar, per video frame (onFrame) ---------- */
function jrFrame(t, present) {
  const B = JRT.bar;
  if (present) {
    if (!B.since) B.since = t;
    // back for 3 frames: a gap shorter than 8 frames was a flicker (a shine's white flash, a dropped picture) and the bar's
    // up time goes on from before it
    if (B.gone && t - B.since >= 3 * FRAME) { if (!B.done) B.upFrom = B.prevUp; else jrBarBack(B, B.since - B.gone); B.gone = 0; }
    if (!B.gone && !B.upFrom) B.upFrom = B.since;
  } else {
    if (B.since && !B.gone) { B.gone = t; B.prevUp = B.upFrom; B.wasUp = B.upFrom ? t - B.upFrom : 0; B.upFrom = 0; B.done = false; }
    B.since = 0;
    if (B.gone && !B.done && t - B.gone >= 8 * FRAME) {
      B.done = true;
      if (B.wasUp >= JR_UPHOLD && JRT.on) { B.held = { t: B.gone, up: B.wasUp }; slog('jrHideHeld', { at: Math.round(B.gone), upMs: Math.round(B.wasUp) }); }
      else if (B.wasUp >= JR_UPMIN) jrHide(B.gone, B.wasUp);
      else if (B.entry && B.gone - B.entry.at < JR_UPMIN + 8 * FRAME) jrEntry(B.gone, B.entry.gap, B.wasUp);   // the bar's flash before Jr. Troopa's speech
      B.entry = null;
    }
  }
  nbCancelWatch(t, present);
  jrOutcomeWatch(t, present);
  jrHpDropWatch(t, present);
  jrTick(t);
  jrShineTry();
}
/* v86.1: the bar back after a gap (ms): a held long-idle hide counts now (a turn went on) or never (gone JR_ENTRY_GAP+:
 * a reset); a long gap is remembered (jrResyncK) and its bar-up may be a battle entry's flash (jrEntry) */
function jrBarBack(B, gap) {
  // v215 (console 2026-12-01 16:51, Normal Boots Hallway: Time Out after 40 s on its screen, the bar then gone 13.6 s through Time Out
  // and Bowser's stopped turn: the hide was dropped as a reset, every later confirm counted one step behind, T3 / T4 never matched):
  // a held hide counts whatever the gap when a target screen closed with it, or when the confirm it is for is Time Out
  if (B.held) { const h = B.held; B.held = null; const exp = JRT.on && JRT.k < JRS().length ? JRS()[JRT.k] : null;
    const closed = typeof V !== 'undefined' && V.lastClose && Math.abs(V.lastClose - h.t) < 400, timeOut = !!exp && (exp.prof === 'timeout' || /^to_/.test(exp.id)) && gap < JR_TO_GAP_MAX;     // v218 (console 18:09: a hide from the attempt before, 120 s back, kept as Time Out): Time Out's own gap is ~14 s
    if (gap < JR_ENTRY_GAP || closed || timeOut) { if (gap >= JR_ENTRY_GAP) slog('jrHideLongKept', { at: Math.round(h.t), goneMs: Math.round(gap), closed: !!closed, timeOut }); jrHide(h.t, h.up); }
    else slog('jrHideDropped', { at: Math.round(h.t), upMs: Math.round(h.up), goneMs: Math.round(gap) }); }
  if (gap >= JR_ENTRY_GAP) { (B.gaps = B.gaps || []).push({ from: B.gone, to: B.since }); if (B.gaps.length > 8) B.gaps.shift(); B.entry = { at: B.since, gap }; }
  else B.entry = null;
}
/* v86.1, battle entry (clips 19-14-36, 19-17-03: the runner reset and walked back in): after the bar was gone 12 s+, it
 * shows 380-400 ms, Jr. Troopa's speech hides it, then the T1 menu. The fight starts over: T1, waiting for its Charge. */
function jrEntry(tH, gap, upMs) {
  if (!jrStepNow()) return;
  slog('jrBattleEntry', { at: Math.round(tH), goneMs: Math.round(gap), upMs: Math.round(upMs), was: JRT.on ? JRT.k : null });
  if (JRT.on || JRT.k) jrReset('battle entry');
  if (typeof CHG !== 'undefined' && ['locked', 'nolock', 'failed', 'notseen'].includes(CHG.state)) chgReset();
  jrGo(0);
}
/* Mario's HP tens place in the status bar (320-space x 61..67, y 27..36: blank at 2 HP, the "1" of 10 after a revive;
 * emulator renders, jr_charge/README.md): the share of white glyph pixels there */
const JR_TENS = [61, 27, 67, 36];
function jrTens() {
  if (window.__jrTensTest) return window.__jrTensTest();     // (tests)
  const [SX, OX, SY, OY] = chgMap(), b = { x: (OX + JR_TENS[0] * SX) / 1280, y: (OY + JR_TENS[1] * SY) / 720, w: (JR_TENS[2] - JR_TENS[0]) * SX / 1280, h: (JR_TENS[3] - JR_TENS[1]) * SY / 720 };
  const g = sample(b, 12, 12); let n = 0;
  for (let i = 0; i < g.length; i += 4) if (g[i] > 150 && g[i + 1] > 150 && g[i + 2] > 150) n++;
  return n / (g.length / 4);
}
const JR_TENS_MIN = 0.12;
/* after a Close Call confirm: 10 HP on a steady bar for 6 frames = Mario died and was revived; no 10 HP by the next
 * confirm (or by the time a revive would long have shown) = a dodge */
function jrOutcomeWatch(t, present) {
  const P = JRT.ccPend; if (!P) return;
  const fr = (t - P.t) / jrRate(), B = JRT.bar;
  if (present && B.since && t - B.since > 5 * FRAME && fr > 150) {
    const v = jrTens(); P.n = v >= JR_TENS_MIN ? (P.n || 0) + 1 : 0; P.max = Math.max(P.max || 0, v);
    if (P.n >= 6) { JRT.ccPend = null; slog('jrOutcome', { k: P.k, frames: Math.round(fr), dodge: false, by: 'HP 10', tens: +v.toFixed(2) }); jrDeath(P.k, Math.round(fr)); jrPressOutcome(P.k, false); return; }
  }
  if (fr > JRS()[P.k].next + JR_DEATH + 60) jrSettle('time');
}
/* v111 (log x1133, Ultra Bombette T5 at 10 HP after the T4 revive: the Strategies box was up ~0.5 s while the T5 Charge's lock
 * search ran and its close was never read; the Power Bounce's hide was then taken with Do Nothing missed (jrStepGap) and T6's
 * bounce never planned): on a no-roll Do Nothing (10 HP: Jr. Troopa's hit cannot miss) still unread, Jr. Troopa's hit shows on the
 * status bar: Mario's HP leaves 10, its tens place goes blank. Clips (the Strategies close as the page read it -> the first blank
 * picture of the tens place, in frames of zw.rate, 33.4 ms): jr1126 T1 54.8 / T3 52.9 / T5 54.3 / T6 55.8, jr1128 T1 52.9 / T4 51.4,
 * x1024 T1 53.3 / T6 53.9, x1027 T1 53.2 / T6 51.9: mean 53.4, sd 1.3 (Jr. Troopa's hit draws on +53, jr_nothing_hit). The Do
 * Nothing goes in at that drop - 53.4 frames, its frame spread over -3..+3 (JR_HPDROP_SHIFTS): the coin on the next menu weighs them. */
const JR_HPDROP = 53.4, JR_HPDROP_SHIFTS = [-3, -2, -1, 0, 1, 2, 3].map(d => [d, Math.exp(-d * d / (2 * 1.3 * 1.3))]).map((x, i, a) => [x[0], x[1] / a.reduce((u, y) => u + y[1], 0)]);
function jrHpDropWatch(t, present) {
  const H = JRT.hpd || (JRT.hpd = { k: -1, lit: 0, low: 0, t0: 0 });
  const k = JRT.k, s = JRT.on && k < JRS().length ? JRS()[k] : null;
  if (!s || !s.strat || !(JRT.hp10[k] || s.id === 'jr_nothing_hit') || !jrStepNow() || RT()[routeStep].cat !== 'S' || JRT.ccPend) { H.k = -1; return; }
  if (H.k !== k) Object.assign(H, { k, lit: 0, low: 0, t0: 0 });
  const B = JRT.bar; if (!present || !B.since || t - B.since < 3 * FRAME) { H.low = 0; return; }
  const v = jrTens();
  if (v >= JR_TENS_MIN) { H.lit++; H.low = 0; return; }
  if (H.lit < 6) { H.lit = 0; return; }
  if (!H.low) H.t0 = t; H.low++;
  if (H.low < 2) return;
  const prev = JRT.inputs.filter(x => x.k < k && x.t != null).pop(), tc = H.t0 - JR_HPDROP * jrRate();
  H.k = -2;
  if (prev && tc < prev.t + 300) { slog('jrHpDropIgnored', { k, at: Math.round(H.t0), why: 'too close to the last confirm' }); return; }
  slog('jrHpDrop', { k, at: Math.round(H.t0), confirmAt: Math.round(tc) });
  JRT.stratAt = tc; jrConfirm(k, tc, R.PROFILES.jrcc_nothing.vanish, 'hpdrop', JR_HPDROP_SHIFTS);
}
/* v112 (d1423: "on time" and then a hit): the press check gets the outcome of the press it showed */
function jrPressOutcome(k, dodge) { const q = st.lastPress; if (!q || q.k !== k) return; if (!q.outcome && q.onBeeps && q.p != null && typeof calRecord === 'function') calRecord(q.p, dodge, 'jr' + k); q.outcome = dodge ? 'dodge' : 'hit'; if (st.plan && st.plan.measured && st.plan.measured.k === k) st.plan.measured.outcome = q.outcome; try { if (typeof showPresses === 'function') showPresses(); } catch (e) {} }
function jrSettle(by) {
  const P = JRT.ccPend; if (!P) return; JRT.ccPend = null;
  slog('jrOutcome', { k: P.k, dodge: true, by, tensMax: +(P.max || 0).toFixed(2) }); jrDodge(P.k); jrPressOutcome(P.k, true);
}
/* a confirm read from the bar hiding (or, for Do Nothing, from the Strategies screen closing: jrScreenClosed) */
function jrHide(tH, upMs) {
  JRT.hides.push(tH); if (JRT.hides.length > 8) JRT.hides.shift();
  if (!jrStepNow() || !JRT.on) return;                 // before the fight: the T1 Charge's burst starts it (jrBurst)
  if (JRT.k >= JRS().length) return;
  const s = JRS()[JRT.k];
  if (s.strat && JRT.stratAt != null && Math.abs(tH - JRT.stratAt) < 2000) { slog('jrHideAfterNothing', { at: Math.round(tH) }); return; }   // Do Nothing was read from its screen
  // v109: at 10 HP (after a revive) Do Nothing hides no bar and neither does Jr. Troopa's turn: a hide while Do Nothing is still
  // expected is the next confirm (the Power Bounce); the Do Nothing was missed (jrStepGap)
  if (s.strat && (JRT.hp10[JRT.k] || s.id === 'jr_nothing_hit') && JRT.k + 1 < JRS().length) jrStepGap(JRT.k + 1, 'bar hid with Do Nothing unread (no roll)');     // (jrg0744 NB T6 too: Do Nothing after Whacka, no roll)
  const s2 = JRS()[JRT.k];
  slog('jrHide', { k: JRT.k, id: s2.id, at: Math.round(tH), upMs: Math.round(upMs) });
  jrConfirm(JRT.k, tH, s2.hide, 'bar');
}
/* v109 (console jr0701 T5: Do Nothing at 10 HP, its Strategies box up 133 ms, not read; the runner stepped to the Power Bounce by
 * hand, and the page planned it from states without the Do Nothing: 98% 5+, a 3 cap): confirms the page did not read before
 * confirm kTo. A Do Nothing whose box closed too fast to count (V.shortClose, on that step since the previous confirm) goes in
 * at that close; any other missed confirm has no frame: the carry is marked lost (no plan from states that lack an input; the
 * coin search may find the seed again), never planned as if it had not happened. */
function jrStepGap(kTo, why) {
  if (!JRT.on || JRT.k >= kTo) return;
  const lost = [];
  while (JRT.k < kTo && JRT.k < JRS().length) {
    const k = JRT.k, s = JRS()[k], prev = JRT.inputs.filter(x => x.k < k && x.t != null).pop(), sc = V.shortClose;
    if (s.strat && sc && (!prev || sc.t > prev.t + 500) && sc.t < performance.now() && RT()[sc.step] && RT()[sc.step].cat === 'S') {
      V.shortClose = null; JRT.stratAt = sc.t; slog('jrShortClose', { k, at: Math.round(sc.t), onFor: sc.onFor, why });
      JRT.stepping = true; try { jrConfirm(k, sc.t, R.PROFILES.jrcc_nothing.vanish, 'short'); } finally { JRT.stepping = false; }
      continue;
    }
    JRT.inputs.push({ k, id: s.id, t: null, h: s.hide, src: 'missed', c: null }); lost.push(k); JRT.k = k + 1;
  }
  if (!lost.length) return;
  slog('jrStepGap', { missed: lost, why });
  if (zw.on && zw.fight === 'jr' && !zw.dead) {
    zw.parts = []; zw.dead = true; zw.deadAt = null; JRT.lostF = Math.floor(zwHorizon(performance.now()));
    JRT.lost = lost.map(k => JRS()[k].t + ' ' + (jrWhat(JRS()[k]) || 'confirm')).join(', ') + ' was not seen (' + why + '), so its frame and its random numbers are unknown';
    if (typeof chgShow === 'function') chgShow();
  }
}
/* Bombette's Do Nothing on its Strategies screen (cat S): the screen closing is the confirm (3 frames, VAN.S) */
function jrScreenClosed(tObs) {
  if (!jrStepNow() || !JRT.on || JRT.k >= JRS().length) return false;
  const s = JRS()[JRT.k]; if (!s.strat) return false;
  if (RT()[routeStep].cat !== 'S') { slog('jrCloseNotStrat', { k: JRT.k, step: routeStep, at: Math.round(tObs) }); return false; }     // v109 (jr0701: the Power Bounce's target screen closing was taken as the missed Do Nothing)
  JRT.stratAt = tObs; slog('jrStrategiesClosed', { k: JRT.k, at: Math.round(tObs) });
  jrConfirm(JRT.k, tObs, R.PROFILES.jrcc_nothing.vanish, 'screen'); return true;
}
function jrConfirm(k, t, h, src, shifts) {
  if (JRT.ccPend && JRT.ccPend.k < k) jrSettle('next confirm');
  if (JRT.cancel && !JRT.cancel.done && JRT.cancel.k < k) nbCancelSeen(null, 'next confirm');     // v85: the bar's return was missed
  const s = JRS()[k]; let id = s.id; if (s.hit && JRT.hp10[k] && !s.cancel) id = s.hit;
  const inp = { k, id, t, h, src }; if (shifts) inp.shifts = shifts;
  // v85: Goombario's Charge. Wait mode (or the T1 Charge, no roll): the box runs out (P = +133), so this confirm decides it
  // and both go in now; cancel mode: the box A comes later (nbCancelSeen), planned here (nbCancelPlan)
  const roll = !!(s.ccP || s.ai) && !JRT.hp10[k], pid = roll ? s.cancel : s.hit || s.cancel;
  const wait = !!s.cancel && roll && jrSeqProf(s) === s.profW;      // (no roll: T1, or 10 HP after a revive: the box A is read all the same)
  if (s.cancel) { inp.pid = pid; if (wait) inp.wait = true; }
  JRT.inputs.push(inp);
  jrPress(inp);
  if (id === 'nb_gch' && typeof gchArm === 'function') gchArm(k, t - h * jrRate(), jrRate());     // v247: his rays' pictures kept from now (gch_live.js)
  if (s.charge) JRT.chargeK = k;
  if (zw.on && zw.fight === 'jr') jrApply(inp);
  if (s.cc && id === s.id) JRT.ccPend = { k, t: t - h * jrRate() };
  if (s.cancel && wait && roll) JRT.ccPend = { k, t: t - (h - R.NB_K.none) * jrRate() };
  if (s.cancel && !wait) {
    JRT.cancel = { k, t, tA: t - h * jrRate(), pid, roll, done: false };
    if (JRS()[k].rearm && ['locked', 'nolock', 'failed', 'notseen'].includes(CHG.state)) chgReset();
    slog('nbCharge', { k, t: JRS()[k].t, roll });
    if (roll) nbCancelPlan('charge confirmed');
    else { jrGo(k + 1); render(); }     // v215 (console 16:51, the runner stepped Hallway T3 by hand before his box's A came back): no roll, the route moves at his confirm (the box A is still read: nbCancelSeen)
    return;                                       // the route moves on at the box A (nbCancelSeen)
  }
  // the Charge watcher arms again for the next Charge (its lock is in the tracker already)
  if (JRS()[k].rearm && ['locked', 'nolock', 'failed', 'notseen'].includes(CHG.state)) chgReset();
  jrGo(k + 1);
  if (k === JRS().length - 1) jrEnd((JRS()[k].what || 'the last confirm') + ' confirmed; the route ends here');     // v117: not "the fight is over": a short cap leaves Jr. Troopa standing (j1729: 5 bounces), the page does not see the fight end     // v109 (hwg0759: the Hallway's Time Out was logged as the Power Bounce)
}
const jrRate = () => (zw.on && zw.fight === 'jr' ? zw.rate : chgRate());
/* a dodge seen: the states whose roll hits are ruled out (likelihood 0), and the background ("none of the tracked states is
 * the game's", zwDoubt) is weighed by the chance a blind press dodges (likelihood 0.30), as v72 weighs the coin */
function jrDodge(k) {
  JRT.out[k] = 'dodge';
  if (!(zw.on && zw.fight === 'jr')) return;
  let gone = 0; const keep = [];
  for (const p of zw.parts) { if (p.cc && p.cc[k] === false) gone += p.w; else keep.push(p); }
  slog('jrDodge', { k, dropped: +gone.toFixed(4), left: keep.length });
  if (keep.length) { zw.parts = keep; zw.bg = (zw.bg || 0) * JR_BLIND.cc; return; }
  jrRecover(k);
}
/* the dodge fits none of the states (console 2026-11-08 T3: the merge bug, zwUpdate): rebuild them from the states before
 * that Close Call confirm with the confirm -4..+4, keep the ones that dodge, and apply the confirms since. The result is a
 * reconstruction: the background takes half the weight and no beep goes out until the coin confirms a state (jrReconOk).
 * Nothing dodges: no edge for the rest of the fight, until a Charge locks again (jrLock starts afresh on a dead tracker). */
function jrRecover(k) {
  const P = JRT.ccSnap, inp = P && P.k === k ? JRT.inputs.filter(x => x.k === k).pop() : null;
  if (inp && P.list.length) {
    const s = JRS()[k], out = [];
    for (const p of P.list) for (const q of jrSplit(p, inp, P.c, JR_SHIFTS_WIDE, s)) if (q.cc[k]) { q.err = 0; out.push(q); }
    if (out.length) {
      zw.parts = out; zw.dead = false; zw.deadAt = null;
      const since = JRT.inputs.filter(x => x.k > k);
      for (const x of since) jrApply(x);
      if (zw.parts.length && !zw.dead) {
        let sw = 0; for (const p of zw.parts) sw += p.w; zw.bg = Math.max(zw.bg || 0, sw);       // doubt 50%: the coin has to confirm
        JRT.recon = { k, taps0: zw.taps.length, at: performance.now() };
        slog('jrRecover', { k, c: P.c, particles: zw.parts.length, since: since.map(x => x.k), shifts: [...new Set(out.map(q => q.sh))].sort((a, b) => a - b) });
        if (typeof chgShow === 'function') chgShow(); return;
      }
    }
  }
  zw.parts = []; zw.dead = true; zw.deadAt = null; JRT.lostF = Math.floor(zwHorizon(performance.now()));
  JRT.lost = JRS()[k].t + ': the ' + (jrWhat(JRS()[k]) || 'press') + ' dodged, which none of the carried states allows';
  slog('jrLost', { k, why: 'outcome fits no state, even with the confirm -4..+4' });
  if (typeof chgShow === 'function') chgShow();
}
/* a reconstructed state beeps only once the coin confirms it: the heaviest state has matched JR_RECON_TAPS shines seen
 * after the reconstruction, with no shine missed or extra (its errors since then) */
function jrReconOk() {
  const R0 = JRT.recon; if (!R0) return true;
  if (!(zw.on && zw.fight === 'jr') || zw.dead || !zw.parts.length) return true;     // zwPlan says the seed is lost
  let top = null; for (const p of zw.parts) if (!top || p.w > top.w) top = p;
  let n = 0; for (const i of top.m) if (i >= R0.taps0) n++;
  return n >= JR_RECON_TAPS && !top.err;
}
/* v81 (the lock badge only; the beeps keep zwPlan's doubt / edge rules): a seed found again from the coin counts as
 * confirmed once its heaviest state has matched JR_RECON_TAPS shines seen after the restart, with none missed */
function jrShineRecOk() {
  const R0 = JRT.shineRec; if (!R0 || R0.taps0 == null) return true;
  if (!(zw.on && zw.fight === 'jr') || zw.dead || !zw.parts.length) return true;
  let top = null; for (const p of zw.parts) if (!top || p.w > top.w) top = p;
  let n = 0; for (const i of top.m) if (i >= R0.taps0) n++;
  return n >= JR_RECON_TAPS && !top.err;
}
function jrDeath(k, fr) {
  JRT.out[k] = 'death'; if (JRT.ccPend && JRT.ccPend.k <= k) JRT.ccPend = null;     // v111: the outcome is in (jrHoldTo holds no more)
  // the next turn's Close Call turn is at 10 HP (the revive): no roll there, its 10-HP draws instead
  const nx = JRS()[k].revive; if (nx != null) JRT.hp10[nx] = true;
  JRT.dead = JRS()[k].t + ': Mario was hit (10 HP after the Life Shroom, read ' + fr + ' frames after the confirm): the revive breaks the carry';
  if (zw.on && zw.fight === 'jr' && jrReviveCarry(k)) { JRT.dead = null; if (typeof chgShow === 'function') chgShow(); if (st.plan && st.plan.mix && st.plan.mix.zw) { cancelBeeps(); st.plan = null; } render(); return; }
  if (zw.on && zw.fight === 'jr') { zw.on = false; slog('jrCarryEnds', { k, why: 'death' }); }
  if (typeof chgShow === 'function') chgShow(); render();
}
/* v109 (console jr0706: Mario died on the T5 Close Call; the Power Bounce step then had no plan and no beeps, the runner pressed
 * blind, 4 bounces): carry the seed through the Life Shroom revive. lifeshroom/README.md (emulator, 27 deaths): death = the roll
 * + 27 frames, the next menu 399 frames after it, and 933-939 RNG steps in between (935 most often; the knockout and sparkle
 * bursts' counts vary). The states whose roll killed Mario are stepped to the death, then each of those 7 step counts x the 48
 * coin phases at the menu (the coin draws in the revive are in the count; which phase it ends on is not known) starts a state
 * on the menu. The coin on the menu weighs them as any carry; the background starts at JR_REVIVE_BG. Only where nothing else
 * follows the death but menus (T5 -> T6's Power Bounce; T3 / T4 deaths need no carry: the next Charge locks again). */
const JR_REVIVE_D = [[932, 0.02], [933, 0.1], [934, 0.14], [935, 0.38], [936, 0.14], [937, 0.1], [938, 0.05], [939, 0.05], [940, 0.02]];
const JR_REVIVE_DEATH = 27, JR_REVIVE_MENU = 399, JR_REVIVE_BG = 0.15;
/* v117 (console partnerless revives, fixtures/console_1118_revive.json: 8 deaths on T2 / T3 / T4 with a later Charge lock; the true
 * pre-death state is among the carried ones in all 8, and the lock seed lies 941-948 draws past it (counted as the emulator table
 * counts them: death -> death + 399, the menu idle after it at 1 a frame + the coin). Centres per death 941, 942, 944, 944.5,
 * 944.5, 945, 946, 947.5: about 9 more than the emulator's 932-940 (a Bombette-route T3 death), with no tie to the turn. v116's
 * table reached them only at the cross-check's d = +2 edge (3 of 8, weight ~0) or not at all (5 of 8): the next lock disagreed,
 * or, with no Charge after a T5 death, the T7 Power Bounce had the wrong states). Partnerless: the console table, 938-950. The
 * other routes have no console revive followed by a lock: the emulator table and the console one together, 932-950. */
const JR_REVIVE_D_PL = [[938, 0.03], [939, 0.05], [940, 0.07], [941, 0.09], [942, 0.11], [943, 0.12], [944, 0.13], [945, 0.12], [946, 0.1], [947, 0.08], [948, 0.05], [949, 0.03], [950, 0.02]];
const JR_REVIVE_D_ANY = (() => { const m = new Map(); for (const [D, w] of JR_REVIVE_D) m.set(D, w / 2); for (const [D, w] of JR_REVIVE_D_PL) m.set(D, (m.get(D) || 0) + w / 2); return [...m].sort((a, b) => a[0] - b[0]); })();
const JR_SNAP_MAX = 2000;
function jrReviveD() { return JRS() === JR_SEQ_PL ? JR_REVIVE_D_PL : JR_REVIVE_D_ANY; }
/* v111 (logs x1024 T5, jr1126 T4, jr1128 T3: Mario died on the Close Call; the shines of the death and the revive, read before the
 * "1" of 10 HP showed, fit none of the carried states (they model a dodge), zwInconsistent emptied the carry and the revive had
 * nothing to start from: jrReviveNone / a revive from the wrong states). While a Close Call's outcome is pending, a state whose roll
 * kills Mario is held at its death frame (the roll + 27): the coin after it says nothing about it; a dodge drops it, a death
 * revives it from there (jrReviveCarry steps it to that frame anyway). On every Jr. route a Close Call roll happens only in Danger
 * (Ultra Bombette 2 HP, partnerless 3 HP, Normal Boots 3 HP) and Jr. Troopa's hit (7) is a KO there: the status bar reads n/10 ->
 * 0/10 -> the Life Shroom's 10/10 in every clip (jr1126 T2 / T4, jr1128 T3, x1024 T5, x1133 T4), so a hit is a death; a turn at
 * 10 HP has no roll (hp10). */
function jrDeathF(p, k) {
  const s = JRS()[k], inp = JRT.inputs.filter(x => x.k === k && x.c != null).pop();
  if (!s || !inp || !p.cc || p.cc[k] !== false) return null;
  const nbw = JRS() === JR_SEQ_NB && !!inp.wait && s.ccP != null;
  if (!nbw && !s.cc) return null;
  return (nbw ? inp.c + (p.sh || 0) + R.NB_K.none + s.ccP : inp.c + (p.sh || 0) + s.cc) + JR_REVIVE_DEATH;
}
function jrHoldTo(p) { const P = JRT.ccPend; if (!P || zw.fight !== 'jr') return Infinity; const f = jrDeathF(p, P.k); return f == null ? Infinity : f; }
function jrReviveCarry(k) {
  const s = JRS()[k], inp = JRT.inputs.filter(x => x.k === k && x.c != null).pop();
  // v109 (jrg0744, Normal Boots: T2 / T4 deaths, the carry ended, T3 / T5 had nothing to plan from): also the Normal Boots route in
  // wait mode (the roll on P + 29, P = the Charge confirm + 133) and the partnerless route; the Bombette route only after T5 (its
  // T3 / T4 deaths: the next Charge locks again, as before)
  const nbw = JRS() === JR_SEQ_NB && !!inp && !!inp.wait && s && s.ccP != null;
  if (!s || !inp || !(nbw || (s.cc && ((JRS() === JR_SEQ && s.revive == null) || JRS() === JR_SEQ_PL)))) return false;
  // v110 (jj, log jr1012 T5: the Do Nothing read 2 frames early, every state's roll at the read frame -2..+1 dodged, Mario died:
  // jrReviveNone, the carry ended and the bounce planned before the outcome was never replanned): no state that dies at the read
  // frames means the press was further off than they reach; the death is seen, so every state goes through the revive (the menu's
  // coin then weighs them)
  let dead = zw.parts.filter(p => p.cc && p.cc[k] === false); if (!dead.length) { if (!zw.parts.length) { slog('jrReviveNone', { k }); return false; } slog('jrReviveAll', { k, states: zw.parts.length }); dead = zw.parts.slice(); }
  const out = [], seen = new Map(), RD = jrReviveD(); let n0 = 0;
  for (const p of dead) {
    const fd0 = jrDeathF(p, k), fd = fd0 != null ? fd0 : (nbw ? inp.c + (p.sh || 0) + R.NB_K.none + s.ccP : inp.c + (p.sh || 0) + s.cc) + JR_REVIVE_DEATH, fm = fd + JR_REVIVE_MENU;
    const q = zwClone(p); while (q.g < fd) { if (q.pause && q.g === q.pauseAt) { q.S.nc += q.pause; q.g += q.pause; continue; } R.frameEv(q.S, q.g, q.ev); q.g++; }
    n0++;
    const mAll = new Set(zw.taps.map((t, i) => i).filter(i => zw.taps[i] < fm));
    let x = q.S.s >>> 0, n = 0;
    for (const [D, wD] of RD) { while (n < D) { x = R.adv(x); n++; }
      for (let ph = 0; ph < 48; ph++) { const key = x + ':' + (fm + ph), w = p.w * wD / 48, o = seen.get(key); if (o) { o.w += w; continue; }
        const np = { S: { s: x, nc: fm + ph, inst: [] }, g: fm, ev: new Map(), evMax: fm, pauseAt: null, pause: 0, w, m: new Set(mAll), fx: new Set(p.fx || []), err: p.err || 0, cc: p.cc ? Object.assign({}, p.cc) : null, rev: D };
        if (JR_ITEM.has(p)) JR_ITEM.set(np, JR_ITEM.get(p)); seen.set(key, np); out.push(np); } }
  }
  zw.parts = out; zw.dead = false; zw.deadAt = null; zw.bg = 0; zwBgAdd(JR_REVIVE_BG);
  const lastM = Math.max(...out.map(p => p.g)); if (zw.visFrom != null && zw.visFrom < lastM) zw.visFrom = lastM;      // the coin watched from the menu on
  JRT.revive = { k, fm: lastM, states: out.length }; JRT.lost = null;
  slog('jrReviveCarry', { k, from: n0, states: out.length, menu: lastM, d: [RD[0][0], RD[RD.length - 1][0]] });
  return true;
}
/* an input in the tracker: like zwInput, with the confirm frame -2..+1 (JR_SHIFTS) and, on a Close Call confirm, whether
 * each state's roll dodges (p.cc[k]), so the outcome seen later can drop the ones that would have died */
function jrApply(inp, re) {
  const s = JRS()[inp.k];
  if (inp.cancel) { const g = JRT.inputs.find(x => x.k === inp.k && !x.cancel && x.c != null); inp.G = g ? g.c : null; }
  const c = inp.cancel && inp.rel != null && inp.G != null ? inp.G + inp.rel : Math.round(zwF(inp.t, inp.h + num('pfix') + jrFix()));
  inp.c = c;
  zwSeen(performance.now());
  if (zw.visFrom != null && (zw.visTo == null || zw.visTo < c - 4)) zw.visTo = c - 4;
  zw.visLocked = true;
  zwUpdate(Math.min(c - 3, zwHorizon(performance.now())));
  if (s.charge) JRT.snap = { k: inp.k, c, list: zw.parts.slice().sort((a, b) => b.w - a.w).slice(0, JR_SNAP_MAX).map(zwClone) };      // v117: the heaviest JR_SNAP_MAX (v116: the first 400 in list order; a revive carry holds 2000+)      // the carried states before this Charge (jrLock checks its lock on them)
  const cc = (s.cc && inp.id === s.id) || ((inp.cancel || inp.wait) && !!(s.ccP || s.ai) && inp.pid === s.cancel);
  // a Close Call confirm: the states before it are kept, in case the outcome seen fits none of the split (jrRecover)
  if (cc) JRT.ccSnap = { k: inp.k, c, list: zw.parts.map(p => Object.assign(zwClone(p), { cc: p.cc ? Object.assign({}, p.cc) : null })) };
  const out = [];
  const shifts = inp.shifts || (inp.cancel ? NB_SHIFTS : JR_SHIFTS);
  for (const p of zw.parts) out.push(...jrSplit(p, inp, c, shifts, s));
  zw.parts = out;
  if (zw.parts.length > ZW_MAXP) { slog('zwTooMany', { n: zw.parts.length }); zw.parts = []; zw.dead = true; }
  else zwBgAdd(ZW_BGIN);
  slog('jrInput', { k: inp.k, id: inp.id, c, src: inp.src, particles: zw.parts.length, re: re || undefined });
  // v247: also replayed onto a new lock (re: jrStartFrom, in its clock and on its states): the read starts again on the pictures kept since the confirm (gchArm)
  if (inp.id === 'nb_gch' && !inp.cancel && (!re || (typeof gchKept === 'function' && gchKept(inp.k)))) jrGchStart(inp, c);
}
// one state x the confirm frame c + sh for each shift: the input's events in, and on a Close Call confirm the roll's
// outcome (q.cc[k]); the outcome is part of the state (zwUpdate merges only states with the same outcomes)
/* v209: Goombario's Charge rays (gch_live.js) on the Normal Boots Jr. Troopa and Hallway routes. Each state split on his confirm
 * frame f is tagged with its seed before the rays' first draw (the state stepped to the start of f + 14: his effects are that frame's
 * first draws); the tag goes with every later split of it (jrSplit). The read, ~3 s later, reweighs the states by its likelihood of
 * (f, seed): the carried states (Jr. T3's Maple turn, the Hallway's Time Out and T5 Power Bounce) narrow to the confirm frame and
 * seed his rays show. */
const JR_GCH = new WeakMap();
const JR_GCH_MINW = 12;     // v247: the box frames a plan waiting on Goombario's read keeps at the least (nbCancelPlan)
const JR_GCH_BGSHARE = 0.01;     // v247: the share of the states' weight the read's answer must have held for the read to lower the background
/* v247 (the uploaded logs' Goombario reads: 16 of 46 found their answer at 'bestShare 0' among the states, the next Charge's lock agreeing with
 * the carry all the same, e.g. 12-01 18:10 T2 / T3): two states with his confirm a frame apart and the same seed at his rays draw the same
 * numbers a frame apart, so once his effects are over they are the same RNG state and zwUpdate merges them (the same s, nc, g), keeping one
 * of their tags: the read's (P, seed) then had no state of its own, and the merged state was weighed by the other P's likelihood. A merge
 * keeps every tag it joins with its share of the weight (zwUpdate -> jrGchMerge); the read weighs a state by its tags' likelihoods so shared */
const JR_GCH_LIST = 8;
const jrGchList = T => T.list || [{ P: T.P, seed: T.seed, w: 1 }];
function jrGchMerge(q, p, wq) {
  const A = JR_GCH.get(q), B = JR_GCH.get(p); if (!A || !B || A.k !== B.k || !(wq + p.w > 0)) return;
  const m = new Map();
  for (const [T, W] of [[A, wq], [B, p.w]]) { const L = jrGchList(T); let sw = 0; for (const x of L) sw += x.w; if (!(sw > 0)) continue;
    for (const x of L) { const key = x.P + ':' + x.seed, o = m.get(key), w = W * x.w / sw; if (o) o.w += w; else m.set(key, { P: x.P, seed: x.seed, w }); } }
  const list = [...m.values()].sort((a, b) => b.w - a.w).slice(0, JR_GCH_LIST);
  JR_GCH.set(q, { k: A.k, P: list[0].P, seed: list[0].seed, list });
}
/* a state's tag: its likelihood under the read, and the share of it on the read's answer */
function jrGchLike(T, res, b) {
  const L = jrGchList(T); let sw = 0, sl = 0, sb = 0;
  for (const x of L) { sw += x.w; sl += x.w * res.like(x.P, x.seed); if (x.P === b.P && x.seed === b.seed) sb += x.w; }
  return sw > 0 ? { like: sl / sw, onBest: sb / sw } : { like: res.like(T.P, T.seed), onBest: T.P === b.P && T.seed === b.seed ? 1 : 0 };
}
function jrGchSeed(q, f) {
  const S = { s: q.S.s, nc: q.S.nc, inst: q.S.inst.map(I => ({ rm: I.rm, per: I.per, p: I.p.slice() })), extra: q.S.extra ? new Map(q.S.extra) : undefined, ccAt: q.S.ccAt };
  let g = q.g;
  for (let n = 0; n < 400 && g < f + 14; n++) { if (q.pause && g === q.pauseAt) { S.nc += q.pause; g += q.pause; continue; } R.frameEv(S, g, q.ev); g++; }
  return g === f + 14 ? S.s >>> 0 : null;
}
function jrGchStart(inp, c) {
  if (typeof gchStart !== 'function' || !zw.on) return;
  const k = inp.k, PW = new Map(), seeds = new Map(); let tot = 0;
  for (const p of zw.parts) { const T = JR_GCH.get(p); if (!T || T.k !== k || T.seed == null) continue; const L = jrGchList(T); let sw = 0; for (const x of L) sw += x.w;
    for (const x of L) { if (x.seed == null) continue; const w = sw > 0 ? p.w * x.w / sw : p.w / L.length; PW.set(x.P, (PW.get(x.P) || 0) + w); tot += w; if (!seeds.has(x.P)) seeds.set(x.P, new Set()); seeds.get(x.P).add(x.seed); } }
  if (!tot) return;
  const T0 = zw.t0, rate = zw.rate, lat = num('pfix') + jrFix(), vl = num('vlag');     // the clock as it is now (zwF with the confirm's own corrections)
  // v247: a box A planned after this Charge (Press-A mode, a roll: jrInput's JRT.cancel) waits on the read: its short form (GCH_NR frames)
  const s = JRS()[k] || {}, box = !!s.cancel && !inp.wait && !!(s.ccP || s.ai) && !JRT.hp10[k];
  gchStart(c, { tag: (s.t) + ' ' + (zw.fight || ''), k, box, n: box && typeof GCH_NR !== 'undefined' ? GCH_NR : undefined, clock: t => (t - vl - T0) / rate - lat, Ps: [...PW].map(([P, w]) => [P, w / tot]),
    pre: typeof gchKept === 'function' ? gchKept(k) : null,
    cands: P => [...(seeds.get(P) || [])],
    done: res => {
      if (!zw.on || zw.t0 !== T0) { slog('jrGch', { k, skipped: 'the clock moved' }); return; }
      const b = res.best; let w0 = 0, w1 = 0, wb0 = 0, wb1 = 0, n = 0;
      for (const p of zw.parts) { const T = JR_GCH.get(p); if (!T || T.k !== k) continue; const g = jrGchLike(T, res, b); n++; w0 += p.w; wb0 += p.w * g.onBest; p.w *= g.like; w1 += p.w; wb1 += p.w * g.onBest; }
      // v247 (console 12-05 10:38: Jr. T2 doubt 0.08 -> 0.67, T3 0.32 -> 0.99, Hallway T4 0.96 for 3 s, each right after a confident read): the
      // read reweighed the states but not the background (zwDoubt: 'none of them is the game's'), so a read that found its state among them
      // raised the doubt by the weight it took off the others. A game outside the tracked states shows a seed of their noise: the background
      // takes the likelihood of the best seed other than the read's (its score ratio), as a tracked state with that seed does
      // v247: only when the read's answer was among the states the tracker held likely (JR_GCH_BGSHARE of their weight before it): an
      // answer the tracker had all but ruled out (bestShare 0: the coin or the outcomes went against it) is two readings that disagree,
      // and the doubt stays up (the states lose weight, the background does not)
      const bg0 = zw.bg || 0, rOther = res.ratio || (res.best.sc / GCH_MINSC), held = w0 > 0 && wb0 / w0 >= JR_GCH_BGSHARE;
      if (held && bg0 > 0 && rOther > 1) zw.bg = bg0 * Math.exp(GCH_KAPPA * (1 / rOther - 1));
      slog('jrGch', { k, turn: JRS()[k] && JRS()[k].t, bar: c, rays: b.P, ratio: res.ratio, ratioP: res.ratioP, states: n, bestShare: w0 ? [+(wb0 / w0).toFixed(3), +(wb1 / (w1 || 1)).toFixed(3)] : null, held, doubt: +zwDoubt().toFixed(3) });
      // v247: the box A planned before the read is planned again on the read's states while all its beeps are still ahead
      const C = JRT.cancel, P0 = st.plan;
      if (box && C && C.k === k && !C.done && C.roll && P0 && P0.nbK === k && !P0.stopped && beepsFit(P0.tPress) && !(typeof beepsInFlight === 'function' && beepsInFlight(performance.now()))) {
        const old = { at: P0.zwAbs, p: P0.mix ? P0.mix.p : null };
        nbCancelPlan('goombario read');
        const P1 = st.plan; if (P1 && P1 !== P0) { P1.gchDone = true; slog('jrGchReplan', { k, from: old.at, to: P1.zwAbs, pOld: old.p != null ? +old.p.toFixed(3) : null, pNew: P1.mix ? +P1.mix.p.toFixed(3) : null }); }
      }
      if (typeof render === 'function') render();
    } });
}
/* v288 (console 12-13 12:58, log f9511490: "i used a maple instead of a whacka due to my hp being full. that threw it off"): Mario's
 * item turns (T3 Maple Syrup, T6 Whacka's Bump on the partnerless route) took the route's item as given. Every healing item draws
 * only its sparkles on +118 and opens Bombette's menu on +154 (pmrng_core.js TURNS.item_*, emulator), so the item used changes only
 * how many draws: Whacka 22 sparkles, Maple / Honey Syrup 10, Mushroom 12, Super / Life Shroom 15, Ultra Shroom 35. On an item
 * step the carry splits into one state per item, weighed by jrItemPrior (the route's item first; after a death the runner is at
 * full HP and takes a Syrup for Whacka: 0.8), and the coin then weighs them like any other state. The runner can say which
 * item he used with one tap on the Charge panel (jrItemPick): the other items' states go. */
const JR_HEAL = [['nb_whacka', "Whacka's Bump", 'Whacka'], ['nb_syrup', 'Maple / Honey Syrup', 'Syrup'], ['item_mush', 'Mushroom', 'Mushroom'], ['item_super', 'Super / Life Shroom', 'Super / Life'], ['item_ultra', 'Ultra Shroom', 'Ultra']];
const JR_HEAL_IDS = JR_HEAL.map(x => x[0]);
const JR_ITEM = new WeakMap();     // state -> { k, id }: the item its split took (for the shares shown and the tap)
const jrItemStep = s => !!s && !s.cancel && JR_HEAL_IDS.includes(s.id);
function jrItemPrior(k) {
  const s = JRS()[k], pick = JRT.itemPick && JRT.itemPick[k];
  if (pick) return [[pick, 1]];
  const full = Object.keys(JRT.out).some(x => +x < k && +x >= k - 2 && JRT.out[x] === 'death');     // revived on the turn before: 10 HP
  // the route's item 0.95, the rest 0.05 shared (test_v279 A: a 0.2 share for the others spread T7's bounce classes on a run that took
  // the route's items); Whacka after a death (full HP): Syrup 0.8, Whacka 0.15 (12-13 12:58 and 13:02: both T5 deaths, then a Syrup
  // at T6; the 13:02 seed watch shows its 30 draws)
  const m = new Map(JR_HEAL_IDS.map(id => [id, 0.05 / (JR_HEAL_IDS.length - 1)]));
  if (s.id === 'nb_whacka' && full) { for (const id of JR_HEAL_IDS) m.set(id, 0.05 / 3); m.set('nb_whacka', 0.15); m.set('nb_syrup', 0.8); }
  else m.set(s.id, 0.95);
  const tot = [...m.values()].reduce((a, b) => a + b, 0);
  return [...m].map(([id, w]) => [id, w / tot]);
}
function jrItemAlts(inp, s) {
  if (!jrItemStep(s) || inp.id !== s.id || JRS() === HW_SEQ_NB || (typeof window !== 'undefined' && window.__jrItemOff)) return [[null, 1]];     // (the Hallway's Maple: not changed)     // __jrItemOff (tests): v287, the route's item only
  return jrItemPrior(inp.k);
}
function jrItemShares(k) {
  if (!(zw.on && zw.fight === 'jr') || !zw.parts.length) return null;
  const m = new Map(); let tot = 0;
  for (const p of zw.parts) { const T = JR_ITEM.get(p); if (!T || T.k !== k) continue; m.set(T.id, (m.get(T.id) || 0) + p.w); tot += p.w; }
  if (!tot) return null; for (const [id, w] of m) m.set(id, w / tot); return m;
}
function jrItemPick(k, id) {
  if (!JR_HEAL_IDS.includes(id) || !jrItemStep(JRS()[k])) return false;
  JRT.itemPick = Object.assign({}, JRT.itemPick, { [k]: id });
  let left = null;
  if (zw.on && zw.fight === 'jr' && !zw.dead && JRT.inputs.some(x => x.k === k && x.c != null)) {
    const keep = zw.parts.filter(p => { const T = JR_ITEM.get(p); return !T || T.k !== k || T.id === id; });
    if (keep.length && keep.length < zw.parts.length) { zw.parts = keep; if (st.plan && st.plan.mix && st.plan.mix.zw) { cancelBeeps(); st.plan = null; } }
    left = keep.length;
  }
  slog('jrItemPick', { k, id, states: left });
  try { if (typeof chgShow === 'function') chgShow(); render(); } catch (e) {}
  return true;
}
function jrItemLine() {
  if (!JRT.on) return '';
  let k = -1; for (let i = Math.min(JRT.k, JRS().length - 1); i >= Math.max(0, JRT.k - 3); i--) if (jrItemStep(JRS()[i])) { k = i; break; }
  if (k < 0) return '';
  // (no shares on the buttons: the items differ only in their draw count, which the revive's spread of draws (JR_REVIVE_D_PL, 13
  // steps) also covers, so the coin cannot tell a Syrup from a Mushroom after a death: 12:58 replayed, its states put 98% on the Mushroom)
  const pick = JRT.itemPick && JRT.itemPick[k];
  const b = JR_HEAL.map(([id, , short]) => '<button type="button" class="jritem' + (pick === id ? ' on' : '') + '" data-jritem="' + id + '" data-k="' + k + '">' + short + '</button>').join(' ');
  return '<br><span class="note">' + JRS()[k].t + ' item used' + (pick ? '' : ' (tap it; untapped: ' + jrItemPrior(k).filter(x => x[1] >= 0.5).map(x => (JR_HEAL.find(y => y[0] === x[0]) || [, x[0]])[1]).join('') + ' likeliest)') + ':</span> ' + b;
}
if (typeof document !== 'undefined') document.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('[data-jritem]'); if (b) jrItemPick(+b.dataset.k, b.dataset.jritem); });
function jrSplit(p, inp, c, shifts, s) {
  const K = R.NB_K, nbRoll = (inp.cancel || inp.wait) && !!(s.ccP || s.ai) && inp.pid === s.cancel, cc = (s.cc && inp.id === s.id) || nbRoll;
  const alts = jrItemAlts(inp, s);     // v288: a healing item step: one state per item the runner may have used (its own sparkles)
  for (var out = [], i = 0; i < shifts.length; i++) for (const [aid, wa] of alts) {
    const [sh, ws0] = shifts[i], ws = ws0 * wa; let f = c + sh;
    // v85: the box A only counts on +73..+132 after Goombario's Charge confirm (before: nothing; after: the box ran out)
    if (inp.cancel && inp.G != null) { if (f < inp.G + K.lo) continue; if (f > inp.G + K.hi) f = inp.G + K.none; }
    const q = zwClone(p); q.w = p.w * ws; q.cc = p.cc ? Object.assign({}, p.cc) : null; q.sh = sh;
    if (JR_GCH.has(p)) JR_GCH.set(q, JR_GCH.get(p));     // v209: the state's seed at Goombario's rays goes with it
    if (JR_ITEM.has(p)) JR_ITEM.set(q, JR_ITEM.get(p)); if (aid) JR_ITEM.set(q, { k: inp.k, id: aid });
    const P = inp.wait ? f + K.none : f, list = inp.wait ? [{ f, id: inp.id }, { f: P, id: inp.pid }] : [{ f, id: aid || inp.id }];
    const ev = R.buildEv(list);
    zwMerge(q.ev, ev); q.evMax = Math.max(q.evMax, ...ev.keys(), ...[...ev.values()].flatMap(e => e.eio.map(x => x[0])), s.ai && (inp.cancel || inp.wait) ? P + K.hwai + 72 : 0);
    if (inp.id === 'nb_gch' && !inp.cancel) JR_GCH.set(q, { k: inp.k, P: f, seed: jrGchSeed(q, f) });
    if (cc) (q.cc = q.cc || {})[inp.k] = nbRoll ? (s.ai ? nbAiRollOk(q) : jrRollOk(q, P + s.ccP)) : jrRollOk(q, f + s.cc);
    out.push(q);
  }
  return out;
}
// v85, Hallway Bowser after Goombario's Charge: his AI picks the attack, the Close Call comes 54 / 70 / 55 frames later (S.cc)
function nbAiRollOk(q) {
  const S = { s: q.S.s, nc: q.S.nc, inst: q.S.inst.map(I => ({ rm: I.rm, per: I.per, p: I.p.slice() })), extra: q.S.extra ? new Map(q.S.extra) : undefined, ccAt: q.S.ccAt };
  let g = q.g;
  for (let n = 0; n < 800 && !S.cc; n++) { if (q.pause && g === q.pauseAt) { S.nc += q.pause; g += q.pause; continue; } R.frameEv(S, g, q.ev); g++; }
  return !!(S.cc && S.cc.lucky);
}
/* ---------- v85: Goombario's Charge, the box A (Normal Boots) ----------
 * The plan: as soon as his Charge confirm is read (the bar hiding, 4 frames after its A), the frame of the A that closes his
 * "attack power up" box: zwPlan over the tracker's states stepped to the box (his Charge's sparkles end on +62), in the box
 * window (+73..+132, never past the lead), the perfect press (ppPick: a working frame, the centre of the widest run). */
function nbCancelPlan(why) {
  const C = JRT.cancel; if (!C || C.done || !C.roll || !jrZw()) return false;
  const g = JRT.inputs.find(x => x.k === C.k && !x.cancel && x.c != null); if (!g) return false;
  const K = R.NB_K, P0 = st.plan;
  // v247: while Goombario's read for this Charge is under way, the plan takes only frames a plan made on its answer (gchEta) still
  // could (the lead from then on), so it can be made again on the read (jrGchStart); when that leaves under JR_GCH_MINW frames of the box, the whole box as before
  let lo = g.c + K.lo; const eta = typeof gchEta === 'function' && GCH.on && GCH.src && GCH.src.box && GCH.src.k === C.k ? gchEta() : null;
  if (eta != null) { const now = performance.now(), lo2 = Math.ceil(eta + (earliestPress(now) - now) / zw.rate + 1); if (lo2 > lo && lo2 <= g.c + K.hi - JR_GCH_MINW) lo = lo2; }
  zwPlan(why || 'box', { lo, hi: g.c + K.hi, h: g.c + 63 });
  if (st.plan && st.plan !== P0) st.plan.nbK = C.k;
  return true;
}
/* the box A, read from the status bar coming back (his turn ends 5 frames after it, the picture one frame later: NB_BACK_H;
 * -2..+1). Not seen: the planned frame with the press spread (the beeps not stopped), else the box ran out (+133). */
const NB_BACK_H = 6;
function nbCancelSeen(tBack, why) {
  const C = JRT.cancel; if (!C || C.done) return; C.done = true;
  const inp = { k: C.k, id: C.pid, pid: C.pid, h: NB_BACK_H, src: tBack != null ? 'bar' : why, cancel: true };
  if (tBack != null) inp.t = tBack;
  else {
    const g = JRT.inputs.find(x => x.k === C.k && !x.cancel), P = st.plan && st.plan.nbK === C.k && !st.plan.stopped && g && g.c != null ? st.plan.zwAbs - g.c : null;
    inp.rel = P != null ? P : R.NB_K.none; inp.shifts = P != null ? NB_SHIFTS_BLIND : [[0, 1]];
    inp.t = C.tA + (inp.rel + inp.h) * jrRate();
  }
  JRT.inputs.push(inp); jrPress(inp);
  if (zw.on && zw.fight === 'jr') jrApply(inp);
  if (JRS()[C.k] && JRS()[C.k].endCarry && zw.on && zw.fight === 'jr') { zw.on = false; slog('jrCarryEnds', { k: C.k, why: 'the turn after it is not modelled (Normal Boots Hallway T1: Bowser\'s hit)' }); }     // v220
  slog('nbBoxA', { k: C.k, how: inp.src, c: inp.c, G: inp.G, K: inp.G != null && inp.c != null ? inp.c - inp.G : null });
  if (C.roll) JRT.ccPend = { k: C.k, t: inp.t - inp.h * jrRate() };
  jrGo(C.k + 1);
  if (C.k === JRS().length - 1) jrEnd('the last box A confirmed; the route ends here');
}
// makePlan on a box-A step (cancel mode): no lock / no roll -> the usual texts; before the Charge confirm -> what to do
function nbCancelMake() {
  const s = RT()[routeStep], C = JRT.cancel;
  if (jrStepAt10() || !jrZw()) { st.msg = jrNoLockMsg(); render(); if (typeof chgShow === 'function') chgShow(); return; }
  if (!C || C.k !== s.jr || C.done) { st.msg = 'Locked: confirm Goombario\'s Charge whenever you like. The beeps start as soon as the status bar hides: press A on the last beep to close his "attack power up" box → Close Call.'; render(); return; }
  if (st.plan && st.plan.nbK === C.k) return;
  nbCancelPlan('screen');
}
function nbCancelWatch(t, present) {
  const C = JRT.cancel; if (!C || C.done) return; const B = JRT.bar, r = jrRate();
  if (present && B.since && t - B.since >= 3 * FRAME && B.since > C.tA + (R.NB_K.lo + 3) * r) { nbCancelSeen(B.since, 'bar'); return; }
  if (t > C.tA + (R.NB_K.none + 60) * r) nbCancelSeen(null, 'not seen');
}
// does this state's Close Call roll (the first draw on frame f) dodge? (simulated on a copy, the particle's clock)
function jrRollOk(q, f) {
  const S = { s: q.S.s, nc: q.S.nc, inst: q.S.inst.map(I => ({ rm: I.rm, per: I.per, p: I.p.slice() })), extra: q.S.extra ? new Map(q.S.extra) : undefined };
  let g = q.g;
  while (g < f) { if (q.pause && g === q.pauseAt) { S.nc += q.pause; g += q.pause; continue; } R.frameEv(S, g, q.ev); g++; }
  return R.randInt(S.s, 100)[1] < 30;
}
/* ---------- the seed found again from the coin (v80) ----------
 * The tracker is dead (an outcome that fits no state, or the coin ruled every state out) but this fight had a good Charge
 * lock: the game's RNG is still that seed stepped on some number of times, bounded by the frames since the lock (one step
 * a frame, a coin draw every 24-48 frames, the modelled inputs' draws, plus a margin). Every position in that range x the
 * first shine's coin frame x the confirms' shifts in the stretch is simulated over the shines seen since the tracker died
 * (R.frameEv, the inputs' events); a position must explain every shine and show none where the coin was watched. Exactly
 * one cluster of such positions (a few steps apart, at most JR_SHINE_MAXSTATES states), from JR_SHINE_MIN shines or more
 * and with few wrong clusters expected (JR_SHINE_P): the tracker starts again from its states (zwPlan's doubt and edge
 * rules decide the beeps). Otherwise: no
 * edge, and the next Charge locks again.
 * Console 2026-11-08 (log 1794154120837): the T3 tracker died; the T4 menu (252 s) showed 78 shines and the T5 / T6 menus 8. */
const JR_SHINE_MIN = 5, JR_SHINE_USE = 12, JR_SHINE_MARGIN = 300, JR_SHINE_CLUSTER = 8, JR_SHINE_MAXSTATES = 12;
/* the evidence: a wrong position explains n shines about JR_SHINE_P^n of the time (this log: 5 wrong of 28352 positions x
 * frames x shifts at 5 shines, none at 6), so tried x JR_SHINE_P^n wrong clusters are expected. The tracker starts again
 * only below JR_SHINE_EMAX, with that share as its doubt (at least 10%) */
const JR_SHINE_P = 0.18, JR_SHINE_EMAX = 0.5;
function jrShineTry() {
  if (!(zw.on && zw.fight === 'jr' && zw.dead) || !JRT.on || !JRT.lastLock || JRT.lastLock.t0 !== zw.t0) return;
  if (zw.taps.length === JRT.shineTry) return;
  JRT.shineTry = zw.taps.length;
  try { jrShineSearch(zwHorizon(performance.now())); } catch (e) { slog('jrShineError', { msg: String(e && e.message || e) }); }
}
function jrShineSearch(hor) {
  const L = JRT.lastLock, now = performance.now(), late = zw.tapLate || 3.5;
  // the stretch: shines after the tracker died and after the rays of any Charge since (their parts draw on their own)
  const ins = JRT.inputs.filter(x => x.c != null && x.k > L.k), chg = ins.filter(x => JRS()[x.k].charge).map(x => x.c + 75);
  const lo = Math.max(JRT.lostF != null ? JRT.lostF : (zw.deadAt || 0), ...chg);
  const idx = zw.taps.map((f, i) => i).filter(i => zw.taps[i] > lo && zw.taps[i] < hor - late).sort((a, b) => zw.taps[a] - zw.taps[b]).slice(0, JR_SHINE_USE);
  if (idx.length < JR_SHINE_MIN) return;
  const T = idx.map(i => zw.taps[i]), Fref = Math.floor(T[0] - late - 1), Fend = Math.ceil(T[T.length - 1] + 2);
  // the inputs whose events fall in the stretch, each with its confirm shifts (the outcome: a dodge, as the tracker assumes)
  const near = ins.filter(x => { const e = R.buildEv([{ f: x.c, id: x.id }]); return [...e.keys()].some(f => f >= Fref - 2 && f <= Fend + 2); });
  let combos = [[]]; for (const x of near) { const nx = []; for (const cmb of combos) for (const [sh] of JR_SHIFTS) nx.push(cmb.concat([{ f: x.c + sh, id: x.id }])); combos = nx; if (combos.length > 64) return; }
  const evs = combos.map(cmb => (cmb.length ? R.buildEv(cmb) : new Map()));
  if (evs.some(ev => [...ev.entries()].some(([f, e]) => f >= Fref && f < Fend && e.eio.length))) return;
  // the range of positions: frames since the lock's frame 0, the coin's draws, the modelled draws since (x1.5), a margin
  let D = 0; for (const x of ins) for (const e of R.buildEv([{ f: x.c, id: x.id }]).values()) D += e.pre.length + e.post.length + e.eio.length * 100;
  const nLo = Math.max(0, Fref + Math.floor(Fref / 48) - 20), nHi = Fref + Math.ceil(Fref / 24) + Math.ceil(1.5 * D) + JR_SHINE_MARGIN;
  const groups = new Map(); let s = L.seed >>> 0, tried = 0;
  for (let n = 0; n <= nHi; n++, s = R.adv(s)) {
    if (n < nLo) continue;
    for (let nc0 = Math.floor(T[0] - late); nc0 <= Math.ceil(T[0] + 1.5); nc0++) for (let v = 0; v < evs.length; v++) {
      tried++;
      const S = { s, nc: nc0, inst: [] }, m = []; let j = 0, ok = true;
      for (let f = Fref; f < Fend && ok; f++) {
        const r = R.frameEv(S, f, evs[v]);
        if (r === true) { if (j < T.length && T[j] - f >= -1.5 && T[j] - f <= late) { m.push(idx[j]); j++; } else if (zwVisible(f)) ok = false; }
        if (j < T.length && T[j] < f - 2) ok = false;        // a shine seen that this position does not have
      }
      if (!ok || j < T.length) continue;
      const key = (S.s >>> 0) + ':' + S.nc, G = groups.get(key);
      if (G) G.n++; else groups.set(key, { S, n: 1, pos: n, nc0, v, m });
    }
  }
  // positions a few steps apart explain the same shines (a step more is a coin frame later): one cluster of them is one
  // place in the sequence, carried as the tracker's states (zwPlan beeps only a frame that works for enough of them)
  const G = [...groups.values()].sort((a, b) => a.pos - b.pos), C = [];
  for (const g of G) { const c = C[C.length - 1]; if (c && g.pos - c[c.length - 1].pos <= JR_SHINE_CLUSTER) c.push(g); else C.push([g]); }
  slog('jrShineSearch', { taps: T.length, from: Fref, to: Fend, nLo, nHi, tried, groups: G.length, clusters: C.map(c => c[0].pos + (c.length > 1 ? '..' + c[c.length - 1].pos : '')).slice(0, 6), expectWrong: +(tried * Math.pow(JR_SHINE_P, T.length)).toFixed(3) });
  const E = tried * Math.pow(JR_SHINE_P, T.length);
  if (C.length !== 1 || C[0].length > JR_SHINE_MAXSTATES || E >= JR_SHINE_EMAX) return;
  const mAll = new Set(zw.taps.map((f, i) => i).filter(i => zw.taps[i] < Fend));
  zw.parts = C[0].map(g => { const ev = new Map(); for (const [f, e] of evs[g.v]) if (f >= Fend) ev.set(f, e);
    return { S: { s: g.S.s, nc: g.S.nc, inst: [] }, g: Fend, ev, evMax: Math.max(Fend, ...ev.keys()), pauseAt: null, pause: 0, w: g.n, m: new Set(mAll), fx: new Set(), err: 0 }; });
  let sw = 0; for (const q of zw.parts) sw += q.w;
  const d = Math.max(0.1, E / (1 + E));
  zw.dead = false; zw.deadAt = null; zw.bg = sw * d / (1 - d); zw.bgTo = Fend;      // zwPlan's rules (doubt < 0.5, zwedge) decide the beeps
  const g = C[0][0];
  JRT.recon = null; JRT.lost = null; JRT.lostF = null; JRT.shineRec = { pos: g.pos, n: C[0].length, taps: T.length, at: now, taps0: zw.taps.length };
  // the confirms after the stretch (none, usually: the search runs on the menu after them) go in as live
  for (const x of JRT.inputs.filter(x => x.c != null && x.c >= Fend)) jrApply(x);
  slog('jrShineRecover', { pos: C[0].map(x => x.pos), states: zw.parts.map(q => (q.S.s >>> 0).toString(16) + ':' + q.S.nc), g: Fend, taps: T.length, nLo, nHi, expectWrong: +E.toFixed(3), doubt: +d.toFixed(3) });
  if (typeof chgShow === 'function') chgShow();
}
/* ---------- the Charges ---------- */
// a Charge with the jr profile, once its capture showed Mario in the Charge (the search started; a false trigger or a
// burst with no Mario never gets there): the fight starts on the first one; later ones anchor the count
function jrTick(t) {
  const T = CHG.trig;
  if (T && CHG.prof && (CHG.prof.id === 'jr' || CHG.prof.id === 'nbhw') && ['search', 'locked', 'nolock', 'failed'].includes(CHG.state) && JRT.trigSeen !== T) { JRT.trigSeen = T; jrBurst(T); }
}
function jrBurst(T) {
  const tH = CHG.hideT, tC = tH != null && tH > 0 ? tH : T.t - 13 * FRAME, B = JRT.bar;
  // v86.1: this Charge's own hide, held after a long idle (JR_UPHOLD), counts now
  if (B.held && Math.abs(B.held.t - tC) < 200) { const h = B.held; B.held = null; if (JRT.on && JRT.k < JRS().length) jrHide(h.t, h.up); }
  if (!JRT.on || JRT.k >= JRS().length || (JRT.t0 && T.t - JRT.t0 > 6 * 60000)) { jrNewFight(T, tC); return; }
  const last = JRT.inputs[JRT.inputs.length - 1];
  if (last && JRS()[last.k].charge && Math.abs(last.t - tC) < 200) { JRT.anchor = { k: last.k, t: last.t }; slog('jrChargeBurst', { k: last.k }); return; }    // the hide counted as this Charge
  // the count is off (a missed or an extra hide, a restart): this burst is the Charge that fits the confirms since the last
  // Charge burst best (jrResyncK)
  if (last && Math.abs(last.t - tC) < 200) JRT.inputs.pop();
  const R0 = jrResyncK(tC);
  slog('jrResync', { from: JRT.k, to: R0.k, last: last ? last.k : null, confirms: R0.n, why: R0.why });
  if (R0.k === 0) { jrNewFight(T, tC); return; }
  if (zw.on && zw.fight === 'jr') { zw.on = false; slog('jrCarryEnds', { k: R0.k, why: 'count off' }); }
  JRT.k = R0.k; JRT.anchor = { k: R0.k, t: tC }; jrConfirm(R0.k, tC, 3, 'burst');
}
// the first Charge on a Jr. Troopa step: T1 (a new attempt after a finished, stale or restarted fight, too)
function jrNewFight(T, tC) {
  jrReset(); Object.assign(JRT, { on: true, t0: T.t, seq: jrStepSeq(), trigSeen: T, anchor: { k: 0, t: tC } });
  jrGo(0); jrConfirm(0, tC, 3, 'burst'); slog('jrFight', { at: Math.round(T.t) });
}
/* v86.1: which Charge a burst is when the count is off (v86: the Charge index nearest the count, never back to T1; log
 * 1794269850246: a stale restart and two non-confirm hides put the real T1 Charge at T3, "jrResync from 4 to 4", and the
 * T1 Bomb was planned as T3's Close Call). From the last Charge burst (the anchor: k, t), n confirms were counted before
 * this one: a later Charge c fits with |c - k - 1 - n| confirms off. T1 (a new fight) fits when the bar was gone
 * JR_ENTRY_GAP+ since the anchor (a reset, a battle entry), off by the confirms counted after that gap; ties go to the
 * later Charge. No later Charge on the route: a new fight. */
function jrResyncK(tC) {
  const S = JRS(), A = JRT.anchor || { k: 0, t: JRT.t0 != null ? JRT.t0 : -Infinity };
  const conf = JRT.inputs.filter(x => !x.cancel && x.t > A.t + 200 && x.t < tC - 200), n = conf.length;
  let best = null;
  for (let c = A.k + 1; c < S.length; c++) if (S[c].charge) { const off = Math.abs(c - A.k - 1 - n); if (!best || off < best.off) best = { k: c, off, n, why: 'count' }; }
  const gap = (JRT.bar.gaps || []).filter(g => g.to > A.t && g.to < tC).pop();
  if (gap) { const off = conf.filter(x => x.t > gap.to).length; if (!best || off < best.off) best = { k: 0, off, n, why: 'bar gone ' + Math.round((gap.to - gap.from) / 1000) + ' s: new fight' }; }
  return best || { k: 0, off: 0, n, why: 'no later Charge: new fight' };
}
/* the lock from a Jr. Troopa Charge (chgStartTracker hands it here): start the tracker from it, or, with a carry from an
 * earlier Charge, check the carry against it (the carried states stepped coin-only to this Charge's frame 0, -2..+2) */
/* v112 (x1425 / x1436 partnerless: the T1 Charge's lock landed after T1's Do Nothing, whose rearm found the reader still searching
 * and did nothing; the reader then stayed 'locked' and the T2 Charge was never read: T2 planned from the T1 carry alone): a lock that
 * lands after a rearm confirm has passed arms the reader for the next Charge at once */
function jrLateRearm() {
  if (!JRT.on || !(CHG.prof && CHG.prof.id === 'jr') || CHG.state !== 'locked') return;
  const k0 = JRT.lockK != null ? JRT.lockK : 0, S = JRS();
  for (let j = k0; j < Math.min(JRT.k, S.length); j++) if (S[j].rearm) {
    if (S.slice(j + 1, JRT.k).some(x => x.charge)) return;     // that Charge has gone by already (unread)
    slog('jrLateRearm', { k: j, lockK: k0, at: JRT.k }); chgReset(); return; }
}
function jrLock(seed, qs, qw) {
  if (JRT.trigSeen !== CHG.trig && CHG.trig) { JRT.trigSeen = CHG.trig; jrBurst(CHG.trig); }
  if (!JRT.on) { slog('jrLockIgnored', { why: 'the fight was restarted after this Charge' }); return; }      // v86.1
  const k = JRT.chargeK != null ? JRT.chargeK : 0;
  JRT.lockK = k;
  if (zw.on && zw.fight === 'jr' && !zw.dead && JRT.snap && JRT.snap.k === k) {
    const c = JRT.snap.c, hits = [];
    for (const q of JRT.snap.list) {
      const S = { s: q.S.s, nc: q.S.nc, inst: q.S.inst.map(I => ({ rm: I.rm, per: I.per, p: I.p.slice() })), extra: q.S.extra ? new Map(q.S.extra) : undefined };
      let g = q.g;
      for (let d = -2; d <= 2; d++) {
        const F0 = c + 13 + d;
        while (g < F0) { if (q.pause && g === q.pauseAt) { S.nc += q.pause; g += q.pause; continue; } R.frameEv(S, g, q.ev); g++; }
        // the seed is the evidence (32 bits); the first coin frame is the carry's: the rays barely tell late coins apart, and
        // the 10 q kept can miss the true one (e2e: T5 lock 0cbf505c with q 31-42 kept, the true q 44)
        if (g === F0 && !S.inst.length && (S.s >>> 0) === (seed >>> 0) && S.nc - F0 >= 0 && S.nc - F0 < 48) hits.push({ d, q: S.nc - F0, w: q.w });
      }
    }
    JRT.cross = { k, agree: hits.length > 0, d: hits.map(h => h.d) };
    slog('jrCrossCheck', { k, agree: hits.length > 0, hits: hits.slice(0, 4), states: JRT.snap.list.length });
    // agreed: go on from the new lock (its frame 0 is exact; the carry's Charge confirm is only known to -2..+1), with the
    // first coin frames the carry agrees on (test_jr_plan.js: T3 from its own lock 85% vs the carry 78% with no coin seen)
    // v117 (console 4ae62de1 T4 death -> T5 lock: the carry agreed on the seed, but through the revive it holds every coin phase, 56
    // first coin frames at tiny weights; the coin then fit none of them well, doubt 58%, no T7 plan): after a revive since the last
    // lock the carry says nothing about the coin phase; the lock's own first coin frames (and weights) that the carry also has,
    // else the lock's alone
    const rev = JRT.revive && (!JRT.lastLock || JRT.revive.k > JRT.lastLock.k);
    if (hits.length && rev) { const hq = new Set(hits.map(h => h.q)), both = (qs || []).filter(q0 => hq.has(q0)); jrStartFrom(k, seed, both.length ? both : qs, qw); return; }
    if (hits.length) { jrStartFrom(k, seed, [...new Set(hits.map(h => h.q))], null); return; }
  }
  jrStartFrom(k, seed, qs, qw);
}
function jrStartFrom(k, seed, qs, qw) {
  const old = zw.on && zw.fight === 'jr' ? { t0: zw.t0, rate: zw.rate } : null;
  CHG.jrInner = true; try { chgStartTracker(seed, qs, qw); } finally { CHG.jrInner = false; }
  Object.assign(zw, { fight: 'jr', imps: null, shifts: null, tapLate: 4 });
  // a plan beeping from the old tracker: its frame in the new clock (zwTick checks it against the new states)
  const P = st.plan; if (old && P && P.mix && P.mix.zw && P.zwAbs != null) { P.zwAbs = Math.round(P.zwAbs + (old.t0 - zw.t0) / zw.rate); P.zwKey = null; P.relock = true; P.seedNote = false; P.relockDone = false; }     // v106: zwTick may replan it (relock). v112 (x1434 / x1420 / x1425 T2: a "Seed changed" too late to move the beeps set seedNote, and zwTick then never looked at the plan again: the T2 Charge's relock kept beeping a frame the new states gave 14%): a relock scores the plan again
  // v85: this Charge's own confirm is frame -13 of the new clock (the rays' frame 0 = confirm + 13): jrPlanFloor counts from it
  // v87 (console log 2f22d4dc, T3): on Ultra Boots too. v85-v86.1 left Ultra Boots' Charge confirm in the old clock: after the T3
  // lock (cross-check agreed, a new clock) jrPlanFloor counted the Bomb's earliest frame from 872 old-clock frames, i.e. ~1050
  // in the new one, and the replan beeped 30 s later. The confirms before this Charge move into the new clock with it.
  if (old) for (const x of JRT.inputs) if (x.k < k && x.c != null) x.c = Math.round(x.c + (old.t0 - zw.t0) / zw.rate);
  { const ci = JRT.inputs.filter(x => x.k === k && !x.cancel).pop(); if (ci) ci.c = -13; }
  // the confirms since this Charge (the runner may have gone on before the lock landed): in order, in the new clock
  const since = JRT.inputs.filter(x => x.k > k);
  for (const inp of since) jrApply(inp, true);
  JRT.dead = null; JRT.recon = null; JRT.shineRec = null; JRT.lost = null; JRT.lostF = null; JRT.origin = k; JRT.lastLock = { k, seed: seed >>> 0, t0: zw.t0 }; JRT.hist.push({ k, t0: zw.t0, at: performance.now() });   // (the tests map plans by the tracker that made them)
  slog('jrStart', { k, since: since.map(x => x.k), particles: zw.parts.length });
  if (JRT.cancel && !JRT.cancel.done && JRT.cancel.roll) nbCancelPlan('lock');
}
/* v82 (log 1794169121337, the middle fight's T3): the plan from the tracker as soon as its states allow, before the target
 * screen shows. v81 planned only once that screen had been up 0.3 s; the runner confirmed the Bomb 0.4 s after the menu
 * opened, before any plan (it came 175 ms after the bar hid). The plan's frame is never earlier than a plan made on the
 * screen would allow: the previous confirm + the frames until the menu opens (the bar back: Charge 110-113 frames, the
 * T4 Bomb 160-162, both on every fight of that log; after a Close Call the menu after a dodge, JRS() next) + the beep
 * lead + 10. The doubt and edge rules are zwPlan's; a lock that lands later re-scores it (zwTick, "Seed changed"). */
const JR_MENU_CHG = 110, JR_MENU_BOMB = 160;
/* v120 (console 18:55, the runner: "i pressed early because there was a huge 6 frame + purple window"): the floor was the
 * menu gap + the beeps' 1.5 s lead + 10 frames, so a plan made before the screen (whose beeps already have their lead) never took
 * the frames the screen's first 1.8 s offer. T2 / T3 Close Calls on that log: the runner confirmed on a 5+ run at 165 frames after
 * the Charge (the floor 165) and 206 after the Syrup (the floor 215); the plans beeped 1.6 / 1.4 s later windows. The lead is now
 * left to the beeps (earliestFrame); the floor keeps JR_FLOOR_PAD (1 s) for reaching the screen. */
const JR_FLOOR_PAD = 30;
function jrPlanFloor() {
  if (!(zw.on && zw.fight === 'jr') || JRT.k < 1 || JRT.k >= JRS().length || !jrSeqProf(JRS()[JRT.k])) return null;
  const k = JRT.k, ps = JRS()[k - 1], prev = JRT.inputs.filter(x => x.k === k - 1).pop();
  if (!prev || prev.c == null || !ps) return null;
  const gap = ps.menu ? ps.menu : ps.charge ? JR_MENU_CHG : ps.next ? ps.next : ps.id === 'jr_bomb' ? JR_MENU_BOMB : null;
  return gap == null ? null : prev.c + gap + JR_FLOOR_PAD;
}
function jrEarlyPlan(t) {
  if (V.wasOn || !jrZw() || JRT.k >= JRS().length || PROF().id !== jrSeqProf(JRS()[JRT.k]) || PROF().lever === 'cancel' || jrPlanFloor() == null) return;   // the screen up: autoPlan as before
  if (st.plan && performance.now() < st.plan.tPress + 600) return;
  if (st.planTry && performance.now() - st.planTry < 500) return;
  st.planEarly = true; try { autoPlan(); } finally { st.planEarly = false; }
}
/* v82: every beeped Jr. Troopa confirm is measured against its plan at the confirm the tracker reads (the bar hiding, or
 * Do Nothing's Strategies screen closing): v81 measured only on a target screen closing, before the route moved, so the
 * T3 Bomb (its screen not watched) and T5 Do Nothing (the step moved before the measure) had none. The tracker's frame is
 * the one the Close Call outcomes have fitted; the target screen read ran ~3 frames later on T4 / T6 in that log. A press
 * more than 5 frames off the beeps (or after the beeps were stopped) is logged but kept out of the press spread. */
/* v110: the Jr. Troopa press-read correction = the built-in value (page_template.html BUILTIN_FIX.jr, -0.5: logs1115) + the
 * Settings fine-tune (jrfix, default 0); the Normal Boots Hallway (seq nbhw, Goombario's Close Call and Time Out) has its own
 * (BUILTIN_FIX.hw, 0) */
function jrFix() { const hw = JRS() === (typeof HW_SEQ_NB !== 'undefined' ? HW_SEQ_NB : null); return (typeof builtinFix === 'function' ? builtinFix(hw ? 'hw' : 'jr') : 0) + num('jrfix'); }
function jrPress(inp) {
  const P = st.plan, s = JRS()[inp.k];
  if (!P || !P.mix || !P.mix.zw || P.zwAbs == null || P.measured || !s || !jrSeqProf(s) || PROF().id !== jrSeqProf(s) || !(zw.on && zw.fight === 'jr')) return;
  if (s.cancel && PROF().lever === 'cancel' && !inp.cancel) return;      // v85: Goombario's Charge confirm is not the beeped press (its box A is)
  const rate = zw.rate; if (inp.t - inp.h * rate < (P.tMade || 0)) return;      // the plan came after the press
  const c = zwF(inp.t, inp.h + num('pfix') + jrFix()), f = Math.round(c), err = c - P.zwAbs, onBeeps = Math.abs(err) <= 5 && !P.stopped;
  const d = f - P.zwAbs, inWin = P.target + d >= P.w.start && P.target + d <= P.w.end;
  // v90 (log 1c4d37ef T5: read 212.6 on the one-frame window 213, "works", and Mario was hit): a reading within PRESS_EDGE of
  // a window edge cannot tell the two frames apart (the picture's vblank; the console reading's own spread): logged as edge
  const g = P.target + d + (c >= f ? 1 : -1), inG = g >= P.w.start && g <= P.w.end, edge = inG !== inWin && Math.abs(c - f) > 0.5 - PRESS_EDGE;
  // v110: the lever's own record (its learned correction), not the global Beep offset's
  { const lk = typeof leverKey === 'function' ? leverKey(PROF().id) : null; if (onBeeps && lk) leverAdd(lk, err - (P.bias || 0)); else if (onBeeps) { presses.push(err); while (presses.length > 8) presses.shift(); try { localStorage.setItem('tot-presses', JSON.stringify(presses)); } catch (e) {} } }
  // v112 (x1434 / x1439 / x1441 / x1425: the verdict came from a plan made before a Charge relock): 'works' is the newest states'
  // share on the frame read (half or more), not the old plan's window; pNow the chance there (the frame read, its neighbours)
  // v114 (x1820): judged on the newest states' snapshot taken while the frames were ahead (P.shSnap, zwTick), not on the states at
  // the read (stepped past the press: every earlier frame counted 0, the chance one frame late); no snapshot: the plan's window
  let works = inWin, pNow = null; const SS = P.shSnap;
  if (SS && f - 1 >= SS.a && f + 1 < SS.a + SS.sh.length) { const g = x => SS.sh[x - SS.a] || 0; works = g(f) >= 0.5; pNow = +(0.25 * g(f - 1) + 0.5 * g(f) + 0.25 * g(f + 1)).toFixed(3); }
  V.pressNote = null; P.measured = { frame: f, c, err, inWin, works, likely: false, tObs: inp.t, onBeeps, edge, p: P.mix.p, pNow, k: inp.k, fr: P.target + d, w: { start: P.w.start, end: P.w.end } };     // v113: the plan's frame and window for the press table
  slog('press', { prof: PROF().id, step: routeStep, err: +err.toFixed(2), inWin, works, likely: false, near: [], onBeeps, src: inp.src, k: inp.k, edge: edge || undefined, pNow: pNow != null ? pNow : undefined });
  st.lastPress = Object.assign({ target: P.target, seedBL: P.seedBL, rate: P.rate }, P.measured);
  try { if (typeof pressShow === 'function') pressShow(P, P.target + (c - P.zwAbs), PROF().name || PROF().short); } catch (e) {}     // v114: the strip shows where the press landed (as Final Bowser's)
  if (typeof showPresses === 'function') showPresses();
}
/* the route's last confirm, or the steps left: the tracker off (the Hallway's walk tracker can start) */
function jrEnd(why) { if (zw.on && zw.fight === 'jr') zw.on = false; JRT.on = false; slog('jrEnd', { why }); }
/* the route moved: leaving the Jr. Troopa steps ends the fight; a step back by hand (not the page's own) starts it over */
function jrStepChange(was) {
  const W = RT()[was], N = RT()[routeStep];
  if (JRT.stepping) return;
  // v109: a step forward by hand past confirms the page did not read (jrStepGap)
  if (W && N && W.jr != null && N.jr != null && (N.seq || 'ultra') === (W.seq || 'ultra') && JRT.on && routeStep > was) { const k1 = (RT()[routeStep - 1] && RT()[routeStep - 1].jr != null ? RT()[routeStep - 1].jr : N.jr - 1) + 1; if (k1 > JRT.k) jrStepGap(k1, 'stepped on by hand'); }
  if (W && W.jr != null && !(N && N.jr != null && (N.seq || 'ultra') === (W.seq || 'ultra'))) { if (JRT.on || (zw.on && zw.fight === 'jr')) jrEnd('left the Jr. Troopa steps'); if (N && N.jr != null) jrReset('another fight'); return; }
  if (N && N.jr != null && JRT.on && N.jr < JRT.k - 1) {
    jrReset('route moved back by hand'); slog('jrRestart', { to: routeStep });
    // v86.1: the Charge watcher ready for the new fight's T1 Charge (the restart keeps the old burst seen: jrReset)
    if (typeof CHG !== 'undefined' && ['locked', 'nolock', 'failed', 'notseen'].includes(CHG.state)) chgReset();
  }
  if (N && N.jr != null && zw.on && zw.fight !== 'jr') { zw.on = false; slog('trackerOffForJr', { from: was }); }
}
/* ---------- what the page says ---------- */
function jrBlindText(prof) {
  if (R.PROFILES[prof] && R.PROFILES[prof].lever === 'cancel') return 'close Goombario\'s box whenever you like: Close Call about ' + Math.round(100 * JR_BLIND.cc) + '%';
  if (R.PROFILES[prof] && R.PROFILES[prof].lever === 'wait') return 'confirm Goombario\'s Charge whenever you like and leave his box: Close Call about ' + Math.round(100 * JR_BLIND.cc) + '%';
  return /^jrpb5[np]?$/.test(prof) ? 'Power Bounce whenever you like: 5+ bounces about 67.5%, 6+ about ' + Math.round(100 * JR_BLIND.p6) + '%'
    : 'press whenever you like: Close Call about ' + Math.round(100 * JR_BLIND.cc) + '%';
}
function jrFight() {
  const p = PROF().id, what = jrWhat(JRS().find(s => jrSeqProf(s) === p)) || 'the press';
  const bl = jrBlindText(p);
  return { blind: /^jrpb5[np]?$/.test(p) ? 'blind 5+ about 67.5%, 6+ about 32%' : 'a blind ' + what + ' dodges 30%', normal: 'Play it blind: ' + bl,
    busy: 'the turn is still being simulated. It plans in a moment; or play it blind (' + bl + ').' };
}
function jrNoLockMsg() {
  const p = PROF().id, s = RT()[routeStep], bl = jrBlindText(p), cs = CHG.state;
  if (jrStepAt10()) return 'No roll this turn: Mario is at 10 HP after the Life Shroom, so Jr. Troopa\'s hit has no Close Call. ' + (jrWhat(JRS()[s.jr]) || 'Press') + ' whenever you like; ' + (JRS() === JR_SEQ ? 'the T5 Charge locks the seed again.' : 'the next Super Charge locks the seed again.');
  if (JRT.recon && !jrReconOk()) return 'No edge yet: the ' + JRS()[JRT.recon.k].t + ' ' + (jrWhat(JRS()[JRT.recon.k]) || 'press') + ' outcome fit none of the carried states, so the page rebuilt them (its confirm read again, -4..+4 frames). No beep until the coin confirms them (' + JR_RECON_TAPS + ' shines on the menu). Play it blind: ' + bl + '.';
  if (JRT.dead) return 'No beeps: ' + JRT.dead + '. Play it blind: ' + bl + '. The next Charge locks again.';
  if (cs === 'capture' || cs === 'maps' || cs === 'search') return 'No beeps yet: the Charge rays are still being read. Stay on the target screen; the beeps start when the seed locks (or play it blind: ' + bl + ').';
  if (cs === 'nolock' || cs === 'failed' || cs === 'notseen') return 'No Charge lock (' + (CHG.why || 'no clear seed') + '): play it blind. ' + bl[0].toUpperCase() + bl.slice(1) + '.';
  if (zw.on && zw.fight === 'jr' && zw.dead) return 'No edge: the seed was lost. Play it blind: ' + bl + '.';
  if (JRS() !== JR_SEQ) return 'No Charge lock: the page did not read a Super Charge in this fight (Mario first: Super Charge on himself, then Goombario). Play it blind: ' + bl + '.';
  return 'No Charge lock: the page did not read a Super Charge in this fight (Mario first on T1, T3 and T5: Super Charge on himself). Play it blind: ' + bl + '.';
}
// the Charge panel's line
function jrStatusLine(s, lost) {
  const P = st.plan, pc = x => Math.round(100 * x) + '%', stp = jrStepNow() && RT()[routeStep];
  const outs = Object.keys(JRT.out).map(k => ((JRS()[k] || {}).t || 'k' + k) + ' ' + (JRT.out[k] === 'dodge' ? 'dodged' : 'hit (Life Shroom)')).join(', ');
  const head = '<br><b>' + (JRS() === HW_SEQ_NB ? 'Hallway Bowser (Normal Boots)' : JRS() === JR_SEQ_NB ? 'Jr. Troopa (Normal Boots)' : 'Jr. Troopa') + (JRT.on ? ' ' + (JRS()[Math.min(JRT.k, JRS().length - 1)] || {}).t : '') + ':</b> ';
  let body = '';
  if (JRT.dead) body = JRT.dead + '. ';
  if (JRT.lost && zw.dead) body += 'No edge: ' + JRT.lost + ' (until the next Charge locks, or the coin finds the seed again). ';
  if (JRT.shineRec && !zw.dead) body += 'seed found again from ' + JRT.shineRec.taps + ' shines. ';
  if (JRT.cross) body += 'the ' + ((JRS()[JRT.cross.k] || {}).t || '') + ' Charge ' + (JRT.cross.agree ? 'confirmed the carried seed. ' : 'did not fit the carry: tracking from its lock. ');
  if (P && P.mix && stp && PROF().group === 'jr') body += (/^jrpb5[np]?$/.test(PROF().id) ? 'Power Bounce on the beep: ' + likelyText(P.mix, '6+') + ' · ' + ppText(P.mix, PROF().id) + ' (blind 67.5% / ' + pc(JR_BLIND.p6) + '; with your press spread 5+ ' + pc(P.mix.p) + ', 6+ ' + pc(P.mix.p4 || 0) + ')' : jrWhat(JRS()[stp.jr]) + ' on the beep: Close Call. ' + likelyText(P.mix) + ' · ' + ppText(P.mix, PROF().id) + ' (blind ' + pc(JR_BLIND.cc) + '; with your press spread ' + pc(P.mix.p) + ')');
  else if ((s === 'nolock' || s === 'failed' || s === 'notseen' || lost) && !(zw.on && zw.fight === 'jr' && !zw.dead)) body += 'play it blind (Close Call ' + pc(JR_BLIND.cc) + '; Power Bounce 5+ 67.5%, 6+ ' + pc(JR_BLIND.p6) + ').';
  else if (zw.on && zw.fight === 'jr') body += 'carried from the ' + ((JRS()[JRT.origin || 0] || {}).t || 'last') + ' Charge; the beeps start on each Close Call / Power Bounce target screen.';
  return head + body + (outs ? ' <span class="note">(' + outs + ')</span>' : '') + jrItemLine();
}
/* for tests: the plan if the step's target screen showed on clock frame cScr (zwChoose over the tracker's states, the
 * 25/50/25 press spread), the states, the outcome classes per frame, and a tracker started as a lock starts it */
function jrPlanAt(cScr, leadS, winS, profId) {
  if (zw.visFrom != null && !zw.visLocked) zw.visTo = cScr - 4;
  const S = zwStatesAt(cScr);
  if (!S.list.length) return { none: 'nothing fits', states: 0 };
  const prof = R.PROFILES[profId || PROF().id], from = Math.ceil(cScr + leadS * 1000 / zw.rate + 1), W = Math.max(0, Math.round(winS * 1000 / zw.rate));
  const top = R.TOP[prof.id], C = zwChoose(S.list, from, W, typeof psPD === 'function' ? psPD() : PRESS_ERR, prof, { d: S.doubt, b3: jrBlind(prof.id), b4: top ? jrBlind(top) : 0 });
  return { target: C.target, p: C.p, p6: C.p4, pp: C.pp, pp6: C.pp4, w4: C.w4, pStates: C.pStates, doubt: S.doubt, w: C.w, none: C.none, from, W, states: S.list.map(q => ({ s: q.s >>> 0, nc: q.nc, g: q.g, w: q.w })) };
}
const jrBlind = id => (/^jrpb5[np]?$/.test(id) ? JR_BLIND.p5 : /^jrpb6[np]?$/.test(id) ? JR_BLIND.p6 : JR_BLIND.cc);
