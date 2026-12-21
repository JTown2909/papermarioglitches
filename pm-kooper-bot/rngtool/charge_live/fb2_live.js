//@ Final Bowser phase 2, T6 -> T7, live (charge_live/README.md, FB2 section; fb2_route/README.md section 2). Inlined into
//@ page_template.html after charge_live.js; //@ lines are dropped. Needs the page globals R, FRAME, $, num, slog, sample,
//@ chgMap, CHG, beepAt, cancelBeeps, PRESS_ERR, render, st and the charge lock (chgSearch's FB2 profile).
/* ---------- FB2: the T6 Super Charge lock -> the popup A (Close Call) -> the T7 Power Bounce ----------
 * The T6 Charge's rays give the seed at the end of the rays (confirm + 61) up to the lightning: the rays window only
 * shows where the bolt draws shifted the stream, so the lock keeps every (lightning pattern, first coin q) whose score
 * is within FB2_TOL of the best, each with every lightning phase pair (p130, p220) that gives that pattern
 * (p130 = p220 mod 5), and console lag 0/1 after the rays. From there the stretch to the T7 bounces is closed
 * (fb2_route/t6model.py, 229/229 runs): only the A that closes the "+3" popup (confirm + K, K = 77..136; no press = 137)
 * moves Bowser's AI (K + 40: RandInt 100, 80, maybe 60), and the Close Call roll (rand_int(100) < 30) comes 52/62/55
 * frames later (Body Slam / Claw / Fire Breath); then the T7 menu, and the Power Bounce rolls from the target-screen A
 * (d): stars d + 45 + 27k, rolls d + 71 + 27k (powerbounce/fb2model.py, first hit 15). Same-frame order: bolts, script
 * draws, coin, step.
 * v97: on the runner's route (T4's wave blocked) Lakilester is up on T6 and his Do Nothing is the lever (fb2PlanP /
 * fb2Confirm / fb2SetP below; Bowser's AI on P + 13); the popup plan (fb2PlanK / fb2SetK) is kept for tests only.
 * 1. Lock -> plan K: the frame in the rest of the popup window that is best over the kept states (press 25/50/25 over
 *    -1/0/+1), with the T7 bounce windows as tie-breaker; 3 beeps 0.3 s apart, the last on the press.
 * 2. The popup closing (first picture without it = K + 2; the status bar comes back on K + 5) gives the K that happened.
 * 3. The status bar is up through Bowser's turn and the T7 menu: its coin shines prune the states.
 * 4. On the T7 Power Bounce target screen: the best target-A frame for 7+ bounces (the kill at Bowser 80 HP), as the
 *    page's other plans (lead, window, beeps). */
/* an outside planner's override of the T7 Power Bounce plan (window.__fb2Override: { dmg0(), goal(), hp(), win(), active(), standDown(),
 * auto(SP, from, W, force), dist(SP, d, tot), shown() }); none on this page (another page built on this engine may set it) */
const fb2Ovr = () => (typeof window !== 'undefined' && window.__fb2Override) || null;
const FB2_TOL = 0.002, FB2_P130 = [78, 83, 113, 118], FB2_P220 = [18, 78, 88, 178];
const FB2_DELTA = { slam: 52, claw: 62, fire: 55 }, FB2_MENU = { slam: 101, claw: 83, fire: 134 }, FB2_KMIN = 77, FB2_KMAX = 137;
const FB2_KEY_S = 3;     // v124: the Do Nothing's look-ahead past the base window (s)
const FB2_LAGS = [[0, 0.75], [1, 0.25]], FB2_BEEPS = 3, FB2_GAP = 300, FB2_DMG0 = 15, FB2_HP = 80, FB2_MAXH = 4000;
const FB2_TH = (() => { const t = []; let c = 200; for (let i = 0; i < 64; i++) { c = Math.floor(c * 60 / 100); t.push(c); } return t; })();
var FB2 = { on: false };      // var: charge_live.js calls fb2Reset (via chgReset) before this file has run
/* v114: the runner's backup ending after a failed T6 Close Call (console fb1810): T6 "Close Call failed, Life Shroom", T7 "Charge;
 * Do Nothing - No Wave or Shield" (v133), T8 "Bounce x5". FB2B lives outside FB2 (chgReset -> fb2Reset clears FB2 for the T7 Charge's
 * lock); the route shows the backup lines while it is on (fb2BackupOn), its T7 / T8 steps carry b7 / b8. */
var FB2B = { on: false };
const fb2BackupOn = () => !!(FB2B && FB2B.on);
/* fb2_route/t6hit_log.py (emulator, JP): after the T7 Super Charge Mario has 15 charges; the T8 Power Bounce's first hit is 18 in
 * Danger (6 / 6 roll sequences exact with fb2model.py dmg0 18), so 18 + 17 + 16 + 15 + 14 = 80: 5 bounces end the fight */
const FB2B_DMG0 = 18, FB2B_GOAL = 5;
// (FB2 is reset when the backup starts, so every FB2 lock / plan while it is on belongs to the backup T7 / T8)
/* v224: the blind chance of a goal turn (fb2NbgGoal on Bowser's choice alone), from his AI over 4000 seeds, per (turn, goal, wave, flags) */
function fb2NbgBlind(z) {
  const v = NBG.vars(z.nbg, null, fb2NbgWave()), k = z.nbg + ':' + fb2NbgGoalKey(z) + ':' + fb2NbgWave(); fb2NbgBlind.c = fb2NbgBlind.c || {};
  if (fb2NbgBlind.c[k] == null) { let ok = 0, s = 0x9e3779b9; for (let i = 0; i < 4000; i++) { s = R.adv(s ^ (i * 2654435761)) >>> 0; if (fb2NbgGoal(z, R.fbnbAi(s, v).atk)) ok++; } fb2NbgBlind.c[k] = ok / 4000; }
  return fb2NbgBlind.c[k];
}
const fb2NbgTxt = z => { if (z.nbgGoal) { const b = fb2NbgBlind(z), gk = fb2NbgGoalKey(z), g = gk === 'noshieldwave' ? 'no Star Shield, no wave' : gk === 'wave6' ? 'the wave (no Star Shield)' : 'no Star Shield'; return { turn: 'T' + z.nbg, goal: g, blind: g + ' about ' + Math.round(100 * b) + '%', b }; }
  if (z.nbg === 9) { let b = 1; for (let k = 0; k < FB2_NBG_GOAL - 2; k++) b *= Math.min(1, (FB2_TH[k] + 1) / 100); return { turn: 'T9', goal: FB2_NBG_GOAL + ' bounces', blind: FB2_NBG_GOAL + '+ bounces about ' + Math.round(100 * b) + '%', b }; }     // v225: the Power Bounce (every roll so far passed)
  if (z.nbg === 5) { const P = k => Math.min(100, k) * 10 / 1010, b = (1 - P(75)) * P(75) * P(30); return { turn: 'T5', goal: 'the wave\'s Close Call (no Star Shield)', blind: 'the wave\'s Close Call about ' + Math.round(100 * b) + '%', b }; }     // v208: T5 wants the wave
  if (!fb2NbgDz(z)) { const v = NBG.vars(z.nbg), k = 'out:' + z.nbg; fb2NbgBlind.c = fb2NbgBlind.c || {};     // v235: out of Danger (a KO's Life Shroom): his attack, guarded
    if (fb2NbgBlind.c[k] == null) { let ok = 0, s = 0x9e3779b9; for (let i = 0; i < 4000; i++) { s = R.adv(s ^ (i * 2654435761)) >>> 0; if (fb2NbgOutOk(z, R.fbnbAi(s, v).atk)) ok++; } fb2NbgBlind.c[k] = ok / 4000; }
    const b = fb2NbgBlind.c[k], g = 'Bowser\'s attack, guard it (Mario on ' + fb2NbgHpNow(z) + ' HP: no Close Call out of Danger; a guarded hit puts him on 3 or 1)'; return { turn: 'T' + z.nbg, goal: g, blind: 'his attack about ' + Math.round(100 * b) + '%', b, out: true }; }
  const b = R.fbnbTurnBlind(z.nbg, NBG.vars(z.nbg)); return { turn: 'T' + z.nbg, goal: 'Close Call (no Star Shield)', blind: 'Close Call about ' + Math.round(100 * b) + '%', b }; };
const fb2Dmg0 = () => (fb2BackupOn() ? FB2B_DMG0 : fb2Ovr() ? fb2Ovr().dmg0() : FB2_DMG0), fb2Goal = () => (fb2Nbg() ? FB2_NBG_GOAL : fb2BackupOn() ? FB2B_GOAL : FB2_GOAL7());     /* v123 (the runner: "need 6 or 7 bounce"): the main T7 plans for 6+ (6 or 7 both win on the route), the backup T8 for 5 */
/* the runner: "if we get a 5 cap in phase 1, we need a 6 cap in phase 2, if we get a 3/4 cap in phase 1, we need a 7 cap" (route row: P1 bounce) */
const FB2_GOAL7 = () => fb2Ovr() ? fb2Ovr().goal() : ((typeof $ === 'function' && $('s-fbp1cap') && $('s-fbp1cap').value === '34') ? 7 : 6);
/* the step's words (T6 main / the backup T7) */
const fb2Txt = () => (fb2Nbg() ? fb2NbgTxt(fb2Nbg()) : fb2BackupOn() ? { turn: 'T7', goal: 'a Body Slam / Claw (no wave, Mario in Danger)', blind: 'a Body Slam / Claw about 8%', b: 0.08 } : { turn: 'T6', goal: 'Close Call', blind: 'Close Call about 30%', b: 0.3 });
const fb2Leg = () => { const s = typeof isRoute === 'function' && isRoute() && RT()[routeStep]; return s && s.b7 ? 'b7' : s && s.b8 ? 'b8' : 'main'; };
function fb2Reset() { if (!FB2) return; if (typeof FB2SJ !== 'undefined') fb2SetPSync();     /* v338 */ if (typeof FB2PJ !== 'undefined') { FB2PJ.job = null; FB2PJ.rows = null; FB2AI.m = new Map(); FB2AI.hy = null; FB2AI.fill = null; } Object.assign(FB2, { rate: typeof chgRate === 'function' && typeof consoleRate === 'function' ? chgRate() : null, on: false, hyps: null, plan: null, plans: [], pObs: null, lateC: null, kObs: null, kSeen: null, kHow: null, t7: null, popup: null, why: null, taps: [], vis: [], visFrom: null, pT: null, hpw: null }); fb2Show(); }
/* v327 (the 08:55 replay: a T6 confirm's 18000 T7 states 609 ms in one task, 345 of it here and in R.randInt's [s, v] arrays): the bolt
 * slots as tables (the same counts: a frame that is not an integer, or NaN, has none, as before) and rand_int without its array (fb2Ri: the
 * same draws as pmrng_core.js's randInt, the value in fb2RV). window.__fb2SlowRng is not offered: the old code is git's. */
const FB2_NB130 = new Uint8Array(130), FB2_NB220 = new Uint8Array(220); for (const x of FB2_P130) FB2_NB130[x] = 1; for (const x of FB2_P220) FB2_NB220[x] = 1;
const fb2nb = (f, p1, p2) => (FB2_NB130[((f + p1) % 130 + 130) % 130] | 0) + (FB2_NB220[((f + p2) % 220 + 220) % 220] | 0);
let fb2RV = 0; const FB2_RID = new Float64Array(1011);
function fb2Ri(s, mx) {
  const m = mx === 1 ? 1000 : mx === 100 ? 1009 : mx; let d = m <= 1010 ? FB2_RID[m] : 0; if (!d) { d = Math.floor(4294967295 / (m + 1)) || 1; if (m <= 1010) FB2_RID[m] = d; } let v;
  do { s = (Math.imul(s, 0x5D588B65) + 1) >>> 0; v = Math.floor(s / d); } while (v > m);
  fb2RV = mx === 1 ? (v >= 501 ? 1 : 0) : mx === 100 ? Math.floor(v / 10) : v; return s;
}     // (v142: negative frames)
/* the window patterns (bolt counts on rays frames 0..47 = confirm + 13..60) and the phase pairs behind each */
/* v179 (console log v109b, Nov 15, T6 -> T7: with the dodge seen, only states on the pair 58 / 73 fit Bowser's coin - doubt 0.02 on
 * v118's mod-5 pairs; v143's mod 10 dropped them and every state missed the coin, doubt 0.73): on console T6's pair can be
 * p130 = p220 mod 5 but not mod 10 (the emulator's are mod 10 at every turn). T6 / the backup T7 (the 'fb2' read) take the mod-5
 * pairs again, those off mod 10 at FB2_PH5_W (0.5: the console log fits at both of test_v110 5's times, 0.488 / 0.042; 0.25 gave 0.55); T1-T4 and Phase 1 keep mod 10. */
let FB2_PH5_W = 0.5;
function fb2Patterns(m) {
  m = m || 10; fb2Patterns.c = fb2Patterns.c || {}; if (fb2Patterns.c[m]) return fb2Patterns.c[m];
  const idx = new Map(), list = [];
  for (let p2 = 0; p2 < 220; p2++) for (let p1 = p2 % m; p1 < 130; p1 += m) {     // v143: both loops start with the battle (p130 = p220 mod 10)
    const r = []; for (let n = 0; n < 48; n++) r.push(fb2nb(n + 13, p1, p2));
    const k = r.join(''); let i = idx.get(k); if (i == null) { i = list.length; idx.set(k, i); list.push({ r, ph: [] }); } list[i].ph.push([p1, p2]);
  }
  const bytes = new Uint8Array(list.length * 52); list.forEach((x, i) => x.r.forEach((v, n) => { bytes[i * 52 + n] = v; }));
  return (fb2Patterns.c[m] = { list, bytes });
}
/* ---- the model (t6pay.c / t6model.py) ---- */
function fb2Frame1(S, f, ph) {      // the idle draws of frame f: bolts, coin, step
  for (let i = fb2nb(f, ph[0], ph[1]); i; i--) S.s = fb2Ri(S.s, 359);
  if (f === S.nc) { S.s = fb2Ri(S.s, 100); const v = fb2RV; S.nc += v >= 70 ? 48 : 24; if (S.coins) S.coins.push([f, v >= 70]); }
  S.s = R.adv(S.s);
}
function fb2Idle(S, f0, f1, ph) {
  // v327: fb2Frame1's loop with the seed and the coin in locals and the bolt slots stepped along (the same draws); not on integer frames: as before
  if (window.__fb2IdleSlow || !Number.isInteger(f0) || !Number.isInteger(ph[0]) || !Number.isInteger(ph[1])) { for (let f = f0; f < f1; f++) fb2Frame1(S, f, ph); return; }
  let s = S.s, nc = S.nc, m1 = ((f0 + ph[0]) % 130 + 130) % 130, m2 = ((f0 + ph[1]) % 220 + 220) % 220, v; const co = S.coins;
  for (let f = f0; f < f1; f++) {
    for (let i = FB2_NB130[m1] + FB2_NB220[m2]; i; i--) { do { s = (Math.imul(s, 0x5D588B65) + 1) >>> 0; v = Math.floor(s / 11930464); } while (v > 359); }
    if (f === nc) { do { s = (Math.imul(s, 0x5D588B65) + 1) >>> 0; v = Math.floor(s / 4252442); } while (v > 1009); v = Math.floor(v / 10); nc += v >= 70 ? 48 : 24; if (co) co.push([f, v >= 70]); }
    s = (Math.imul(s, 0x5D588B65) + 1) >>> 0;
    if (++m1 === 130) m1 = 0; if (++m2 === 220) m2 = 0;
  }
  S.s = s; S.nc = nc;
}
/* Bowser's T6 turn from state S at the start of frame E = K + 40: { lucky, atk, T, menu, S (start of frame T + 1) } */
/* v97 (fb2_route/t6dn_log.py, the runner's T6 "Charge; Do Nothing - Close Call": T4's wave blocked, so Lakilester is not
 * KO'd): Lakilester's Do Nothing confirm on frame P is the lever, Bowser's AI on E = P + 13 (as on T2-T4), the Close Call
 * test FB2_DNDELTA after it, the T7 menu FB2_DNMENU after the test. The popup A draws nothing and moves no draw once P is
 * fixed (the same seed at P for K = 77 / 100 / 130 / none). */
/* v179 (11-27 guarded test fights c7000003 / d7000004: a T6 Claw tested Close Call 7 frames after the page's frame): v97's "Claw" runs
 * all followed a T5 Claw, so Bowser could not Claw on T6 and they were Fire Breaths. A real T6 Claw (after a T5 Body Slam or Fire
 * Breath) tests 62 after the AI and opens the T7 menu 83 after the test (as fb2_route/t6model.py's Claw with Lakilester KO'd). */
const FB2_T7_AHEAD = 600, FB2_DNAI = 13, FB2_PMIN = 130, FB2_DNDELTA = { slam: 52, claw: 62, fire: 55 }, FB2_DNMENU = { slam: 101, claw: 83, fire: 134 };
function fb2AI(S0, E, ph, slamOk, clawOk, dn) {
  const DL = dn ? FB2_DNDELTA : FB2_DELTA, MN = dn ? FB2_DNMENU : FB2_MENU;
  const S = { s: S0.s, nc: S0.nc, coins: S0.coins ? S0.coins.slice() : null };
  for (let i = fb2nb(E, ph[0], ph[1]); i; i--) S.s = fb2Ri(S.s, 359);
  S.s = fb2Ri(S.s, 100); S.s = fb2Ri(S.s, 80); let atk;
  if (fb2RV < 20 && slamOk) atk = 'slam'; else { S.s = fb2Ri(S.s, 60); atk = fb2RV < 20 && clawOk ? 'claw' : 'fire'; }
  if (E === S.nc) { S.s = fb2Ri(S.s, 100); const v = fb2RV; S.nc += v >= 70 ? 48 : 24; if (S.coins) S.coins.push([E, v >= 70]); }
  S.s = R.adv(S.s);
  const T = E + DL[atk]; fb2Idle(S, E + 1, T, ph);
  for (let i = fb2nb(T, ph[0], ph[1]); i; i--) S.s = fb2Ri(S.s, 359);
  S.s = fb2Ri(S.s, 100); const cc = [S.s, fb2RV];
  if (T === S.nc) { S.s = fb2Ri(S.s, 100); const v = fb2RV; S.nc += v >= 70 ? 48 : 24; if (S.coins) S.coins.push([T, v >= 70]); }
  S.s = R.adv(S.s);
  return { lucky: cc[1] < 30, cc: cc[1], atk, T, menu: T + MN[atk], S };
}
/* v327: fb2AI for every flag of F at once (the same results, in F's order): the draws up to the attack are the same for all of them, and
 * flags that give the same attack on the same draws share one run of Bowser's turn (the 08:55 replay: 3 flags, 1-2 runs) */
function fb2AIAll(S0, E, ph, F, dn) {
  if (F.length === 1 || window.__fb2AIOne) return F.map(([so, co]) => fb2AI(S0, E, ph, so, co, dn));
  const DL = dn ? FB2_DNDELTA : FB2_DELTA, MN = dn ? FB2_DNMENU : FB2_MENU;
  let s = S0.s; for (let i = fb2nb(E, ph[0], ph[1]); i; i--) s = fb2Ri(s, 359);
  s = fb2Ri(s, 100); s = fb2Ri(s, 80); const v80 = fb2RV; let sB = null, v60 = 0; const memo = {};
  const fin = (s1, atk) => { const S = { s: s1, nc: S0.nc, coins: S0.coins ? S0.coins.slice() : null };
    if (E === S.nc) { S.s = fb2Ri(S.s, 100); const v = fb2RV; S.nc += v >= 70 ? 48 : 24; if (S.coins) S.coins.push([E, v >= 70]); }
    S.s = R.adv(S.s);
    const T = E + DL[atk]; fb2Idle(S, E + 1, T, ph);
    for (let i = fb2nb(T, ph[0], ph[1]); i; i--) S.s = fb2Ri(S.s, 359);
    S.s = fb2Ri(S.s, 100); const cc = fb2RV;
    if (T === S.nc) { S.s = fb2Ri(S.s, 100); const v = fb2RV; S.nc += v >= 70 ? 48 : 24; if (S.coins) S.coins.push([T, v >= 70]); }
    S.s = R.adv(S.s);
    return { lucky: cc < 30, cc, atk, T, menu: T + MN[atk], S }; };
  return F.map(([so, co]) => { let atk, s1;
    if (v80 < 20 && so) { atk = 'slam'; s1 = s; } else { if (sB === null) { sB = fb2Ri(s, 60); v60 = fb2RV; } s1 = sB; atk = v60 < 20 && co ? 'claw' : 'fire'; }
    return memo[atk] || (memo[atk] = fin(s1, atk)); });
}
/* v208, the Normal Boots Goombario route's Close Call turns (route steps with nbg = the phase-2 turn and nbgMove; charge_live/nbg_model.js,
 * test_nbg_model.js: 10 emulator turns exact from the rays to the Close Call roll). Each turn's Super Charge locks the seed as T6's does
 * (this module's lock); the lever is Goombario's confirm on frame P: Do Nothing (Bowser's AI on P + 13, as Lakilester's) or his Charge
 * (his sparkles on P + 14 / P + 17, his box left to run out: the AI on P + 149). Bowser's choice is fbnbAi with the turn's vars: a
 * Close Call needs an attack (not the Star Rod's shield, not the wave) and the roll under 30. */
const fb2Nbg = () => { const s = typeof isRoute === 'function' && isRoute() && RT()[routeStep]; return s && s.nbg ? s : null; };
const fb2NbgGoal = (z, atk) => (z.nbgGoal ? NBG_GOALS[fb2NbgGoalKey(z)](atk) : z.nbg === 5 ? atk === 'wave' : atk !== 'wave');     // v208: T5 wants the wave dodged (it resets Bowser's wave counter for T6 / T7); every other turn a normal attack
/* v224, the runner's v223 phase 2 (T7 "Charge; Do Nothing - No Star Shield", T8 "... - No Star Shield, No Wave"): Mario's fate does not
 * matter on these turns (he guards, the Life Shrooms pick him up), only Bowser's choice: the goal is his attack, no Close Call roll needed
 * (fb2NbgOk). His heal (recover) counts as a miss too: it puts back HP the T9 bounce has to take. */
const NBG_GOALS = { noshield: atk => atk != null && atk !== 'starrod' && atk !== 'recover', noshieldwave: atk => atk != null && atk !== 'starrod' && atk !== 'recover' && atk !== 'wave', wave6: atk => atk === 'wave' };
/* v257 (the runner, 16:01: "t8 good wave dodge, but i dont think this is part of the plan, he should have waved on turn 6"): the route wants
 * Bowser's wave on T5 or T6 (T6 better: no wave on T8 then; page_template v223), but T6's goal was only "no Star Shield", so a T5 miss
 * left the wave to chance: he used Fire / Claw on T6, the Star Rod on T7 and the wave on T8. With the wave still to come (Settings
 * "Bowser's wave" on T6, which a T5 miss sets) T6 now plans the wave itself (wave6: his choice is the wave, so no Star Shield either);
 * no frame good enough for it (no edge) -> the plain "no Star Shield" goal again (FB2.nbgWaveOff, for the turn) */
const fb2NbgGoalKey = z => (z && z.nbgGoal === 'noshield' && z.nbg === 6 && z.nbgCarry && fb2NbgWave() === 6 && !(FB2 && FB2.nbgWaveOff) ? 'wave6' : z && z.nbgGoal);
/* v257 (the runner, 16:01: "t7 bad because he shielded ... t8 ... wave ... t9 life shroom ... t10 good, t11 i had to yolo the bounce since it
 * did not count down"): Bowser's vars came from the route's plan (NBG.vars: no Star Rod after T1's Peach Beam, the wave on T5 / T6), so after
 * a deviation (T7's Star Rod: enchanted, no Star Rod again; T8's wave: its counter reset) every later turn planned on the wrong vars. From T7
 * on they are chained: T7 starts on the route's, each Do Nothing / popup close applies the likeliest attack of its states (fbnbAi's own
 * counter rules, fb2NbgApplyAtk) and the next T8-type turn starts there (FB2N.vc). The extra turns (the runner's own Super Charge turns after
 * T8, before the bounce: fb2TrigHook) run T8's step again on those vars, and the bounce plans on the last one's carried states. */
var FB2N = { vc: null, extra: 0 };
const fb2NbgApplyAtk = (v0, atk) => { const v = Object.assign({}, v0); v.turn++; v.sinceClaw++; v.sinceSlam++; v.sinceShock++; v.sinceStar++; v.sinceRecover++;
  if (atk === 'slam') v.sinceSlam = 0; if (atk === 'claw') v.sinceClaw = 0; if (atk === 'wave') v.sinceShock = 0; if (atk === 'starrod') v.enchanted = true; if (atk === 'recover') { v.sinceRecover = 0; v.recovers = Math.max(0, (v.recovers || 0) - 1); } return v; };
const fb2NbgVarsBase = z => (z && z.nbg === 8 && FB2N.vc && FB2N.vc.ready ? Object.assign({}, FB2N.vc.v) : NBG.vars(z.nbg, null, z.nbgGoal ? fb2NbgWave() : undefined));
function fb2NbgChain(z, atkDist) {
  if (!z || !(z.nbg === 7 || z.nbg === 8) || !atkDist) return;
  let top = null, tw = -1; for (const [a, w] of Object.entries(atkDist)) if (w > tw) { tw = w; top = a; } if (!top) return;
  const base = fb2NbgVarsBase(z); FB2N.vc = { v: fb2NbgApplyAtk(base, top), ready: true, after: z.nbg, extra: FB2N.extra, atk: top, share: +tw.toFixed(3) };
  slog('fb2NbgVarsChain', { after: z.nbg, extra: FB2N.extra, atk: top, share: FB2N.vc.share, v: FB2N.vc.v });
}
/* a Super Charge on the bounce step (T9) is an extra turn: T8's step again (its read kept), on the chained vars */
/* v322 (console 12-19 08:55 on v320, T6: the Charge triggered at 750.3 s, locked 752.8 s, and the plan went out at once - its best frame
 * was the first beepable one (fb2DnHoldLast, 1.52 s to the press), so the first of the three beeps came 0.5 s after the lock. The Close
 * Call worked; the runner: "the turn 6 close call happened very fast which i like, but it caught me off guard since im used to waiting for
 * a while"). The fast plan stays; the warning comes first: on the T6 (or backup T7) Super Charge's trigger the page plays a lead-in cue
 * (FB2_LEAD_CUE: two short low tones, unlike the 880 / 1320 Hz countdown) and the strip banner says "GET READY: Do Nothing beeps in about
 * X s" (fb2LeadBanner, every frame: the trigger + FB2_LEAD_EST_MS until the lock, then the lock's own wait), and a plan whose first beep
 * comes under FB2_LEAD_SOON_MS after it is made says so in the headline and plays the cue again if the trigger's was long ago. */
const FB2_LEAD_CUE = { f: 494, dur: 0.07, gap: 140, n: 2 }, FB2_LEAD_EST_MS = 3200, FB2_LEAD_SOON_MS = 1500, FB2_LEAD_REPEAT_MS = 6000, FB2_LEAD_SHOW_MS = 15000;
var FB2LEAD = { t: null, cue: null, step: null };     // outside FB2: the trigger resets FB2 (fb2Reset) just before fb2TrigHook
const fb2LeadStep = () => { const s = typeof isRoute === 'function' && isRoute() && typeof RT === 'function' && RT()[routeStep]; return s && s.turn === 'fb2_k' && !s.nbg ? s : null; };
/* v331 (console 12-20 09:06, Ultra Boots, won; the runner: "what's with the annoying and random beeping in between turns? does not belong"):
 * the run's video has 15 countdown beeps (T2, T3, T4, T6, T7: three each, on their plans) and one other sound, this cue's two 494 Hz tones
 * on T6's Super Charge trigger, 4.2 s before T6's first beep. The page makes no sound between turns: the cue is silent (its GET READY banner
 * and NOW headline stay). window.__v331BeepsOff: v330's tones. */
function fb2LeadCue(why, msToFirst) {
  const now = performance.now(), C = FB2_LEAD_CUE, snd = !!window.__v331BeepsOff; if (snd && typeof beepAt === 'function') for (let i = 0; i < C.n; i++) beepAt(now + 15 + i * C.gap, C.f, C.dur, true);     // noTrack: not a countdown series (beepsInFlight / cancelBeeps' guard)
  FB2LEAD.cue = now; slog('fb2LeadIn', { why, step: typeof routeStep !== 'undefined' ? routeStep : null, msToFirst: msToFirst != null ? Math.round(msToFirst) : undefined, silent: snd ? undefined : true });
}
function fb2LeadTrig() {
  const s = fb2LeadStep(); if (!s || window.__fb2NoLead) return false;
  FB2LEAD.t = performance.now(); FB2LEAD.step = routeStep; fb2LeadCue('trigger');     // (the headline is makePlan's FB2_WAIT, which says the beeps come at once)
  return true;
}
/* the strip banner while a T6 / backup T7 Do Nothing is coming (page_template.html stripState): null when nothing to say */
function fb2LeadBanner(now, P) {
  const L = FB2LEAD; if (L.t == null || window.__fb2NoLead || now - L.t > FB2_LEAD_SHOW_MS || (typeof routeStep !== 'undefined' && L.step !== routeStep) || !fb2LeadStep()) return null;
  if (P) return null;     // a plan: its own countdown ("Beeping: ...", the seconds to the press)
  if (FB2.on && FB2.plan && FB2.plan.unsure) return { cls: 'stale', text: 'GET READY on Do Nothing: the beeps wait for the lightning (up to ' + Math.max(1, Math.round((FB2_DN_WAITMS - (now - (FB2.tLock || now))) / 1000)) + ' s), then come at once' };
  if (FB2.on && FB2.plan && FB2.plan.none) return null;     // no edge / no plan: the headline says so
  const left = (L.t + FB2_LEAD_EST_MS - now) / 1000;
  return { cls: 'stale', text: 'GET READY on Do Nothing: beeps in ' + (left > 0.4 ? 'about ' + left.toFixed(0) + ' s' : 'a moment') + ' (as soon as the Charge locks) · press A on the 3rd' };
}
function fb2TrigHook() {
  fb2LeadTrig();
  const s = typeof isRoute === 'function' && isRoute() && RT()[routeStep]; if (!s || s.nbg !== 9) return;
  const j = RT().findIndex(x => x.nbg === 8 && x.turn === 'fb2_k'); if (j < 0) return;
  FB2N.extra++; FB2.keepRead = true; slog('fb2NbgExtraTurn', { n: FB2N.extra, vars: FB2N.vc ? FB2N.vc.v : null }); setStep(j);
}
const fb2NbgOk = (z, r, dz) => (z && z.nbgGoal ? fb2NbgGoal(z, r.atk) : dz === false ? fb2NbgOutOk(z, r.atk) : !!r.lucky && fb2NbgGoal(z, r.atk));
/* v235 (console 2026-12-03 19:30: Bowser's T3 attack KO'd Mario, the Life Shroom put him on 10 HP, and T4's Close Call could not happen:
 * no roll out of Danger, the plan said 0%): a Close Call turn (T2-T4) with Mario on 6+ HP read since the route came onto it (FB2HP5: a
 * steady 0 then a number = the Life Shroom's 10, or 6-9) plays for his attack instead (Body Slam / Claw / Fire Breath, guarded: 7 / 7 / 9
 * from 10 leaves 3 or 1, back in Danger for the next turn). T4's states carry through the hit to T5's menu (NBG.after), FB2_NBG_GD of
 * the weight guarded. */
const fb2NbgOutOk = (z, atk) => !!NBG.HIT.g[atk];
var FB2NBG_IN = {};     // v235: route index -> when the route came onto that Normal Boots Goombario step (fb2NbgEnter)
function fb2NbgHpNow(z) {      // Mario's HP read on this Close Call turn (6+: out of Danger), or null (none read: as planned, in Danger)
  if (!z || z.nbgGoal || !(z.nbg >= 2 && z.nbg <= 4) || typeof FB2HP5 === 'undefined') return null;
  if (window.__nbgHpNow != null) return window.__nbgHpNow;      // (tests)
  if (typeof FB2SJ !== 'undefined' && FB2SJ.busy && FB2SJ.hpZ === z) return FB2SJ.hpV;     // v338: a sliced confirm's turn reads the HP of its confirm
  const i = RT().indexOf(z), t0 = FB2NBG_IN[i] != null ? FB2NBG_IN[i] : -1e9, H = FB2HP5;     // since the route came onto this turn (a late lock reads it from T5)
  if (H.koT != null && H.koT > t0 && H.v === 10 && H.vT != null && H.vT > H.koT) return 10;
  if (H.v != null && H.v >= 6 && H.v <= 9 && H.vT != null && H.vT > t0) return H.v;
  return null;
}
const fb2NbgDz = z => { const h = fb2NbgHpNow(z); return !(h != null && h >= 6); };     // true: in Danger (the Close Call plays)
const fb2NbgCarryNext = z => { const L = RT(), i = L.indexOf(z); return i >= 0 && !!(L[i + 1] && L[i + 1].nbgCarry); };
/* v224: the wave's turn on the v223 route (Settings "Bowser's wave": 6 on T6, 5 on T5, 0 not yet), for Bowser's vars on T7 / T8 */
/* v224 (emulator, nbg_route_log.py: the route's T6 wave KOs Goombario for 3 turns, koStatus 13 / duration 3; T7 / T8 get no partner turn):
 * with the wave behind (Settings: T5 / T6) the T7 / T8 lever is Mario's "+3" popup A, as the Ultra Boots T6 with Lakilester KO'd (fb2PlanK /
 * fb2SetK, FB2_KMIN 77 .. FB2_KMAX 137 = the popup running out): Bowser's AI on K + 40 (K 90: +131; K 60 and 62-72, before the window: +177) */
const fb2NbgPopup = z => !!(z && z.nbgPopup && fb2NbgWave() !== 0);
function fb2AInbgK(S0, E, ph, so, co, z) {      // the popup-lever turn's AI frame E from state S0 (start of E; no sparkles alive): as fb2AI, Bowser's NB AI and the goal
  const S = { s: S0.s, nc: S0.nc, coins: S0.coins ? S0.coins.slice() : null };
  for (let i = fb2nb(E, ph[0], ph[1]); i; i--) S.s = fb2Ri(S.s, 359);
  const A = R.fbnbAi(S.s, fb2NbgVars(z, so, co)); S.s = A.s;
  if (E === S.nc) { const c = R.randInt(S.s, 100); S.s = c[0]; S.nc += c[1] >= 70 ? 48 : 24; if (S.coins) S.coins.push([E, c[1] >= 70]); }
  S.s = R.adv(S.s);
  return { lucky: fb2NbgGoal(z, A.atk), atk: A.atk, T: E, menu: null, S, v: A.v };
}
/* v225 (the runner: "complete phase 2 with normal boots"): T8's states go on through Bowser's attack to T9's menu (NBG.after: emulator,
 * fb2_route/nbg_after_check.js, every frame to the menu on 24 turns: Close Call dodges, guarded hits, KOs and the Life Shroom), so T9's
 * Power Bounce plans on them (fb2PlanT7 / fb2PBnb). Mario's HP sets the Close Call roll (Danger: 5 or less) and what a hit does: T7 starts
 * on 1 after the wave (10 with none yet), T8 on T7's outcomes (FB2.nbgHp: a dodge keeps 1, a KO is the Life Shroom's 10, a guarded hit
 * from 10 leaves 3 or 1). The runner guards each hit: FB2_NBG_GD of the weight guarded, the rest not. */
const FB2_NBG_GD = 0.7;
const fb2NbgCarries = z => !!(z && (z.nbg === 8 || (z.nbg === 5 && z.nbgCarry)));     // v225: T5's states go on to T6's menu too (Repel Gel)
/* v225, the runner's T5 Repel Gel / T6 Jammin' Jelly (fb2_route/nbg_route_log.py ITEM=, nbg_item_check.js: 27 item turns exact to Bowser's
 * choice, 14 T5 turns on to T6's menu): no Super Charge to read on either, so T5 starts from T4's dodge states (FB2.t7) carried to the Repel
 * Gel's A (read off the bar: FB14_HIDE.jelly), Goombario's Do Nothing the lever; Repel Gel makes Mario transparent through Bowser's T5 and T6
 * turns (no Close Call roll, his attacks miss: NBG.after repel), so T5's states go on to T6's menu. T6: Goombario up (no wave on T5) -> the
 * Jelly's A read, his Do Nothing the lever, as T5; Goombario KO'd by T5's wave (Settings "Bowser's wave" on T5, set from T5's carry) -> no
 * partner turn, the Jelly's own A is the lever (Bowser's AI on J + 177), planned on T5's states as T9's bounce is (fb2PlanT7, fb2PB) */
const fb2NbgRepel = z => !!(z && z.nbgCarry && (z.nbg === 5 || z.nbg === 6));
const fb2NbgJLever = () => { const z = fb2Nbg(); return !!(z && z.nbg === 6 && z.nbgCarry && fb2NbgWave() === 5); };
/* v257 (the runner, 16:01: "it beeps when it shouldn't on the repel and jammin jelly turns"): T5 / T6 planned Goombario's Do Nothing from
 * the item's A on (74 / 70 frames after it), but his menu is not up until the item's animation is over: both first plans' targets
 * passed with the runner still watching the item and were planned again 2-4 s later. The seed watch and the input display (16:01):
 * after the Repel Gel's A his menu's first input came at A + 104 and his Do Nothing at A + 211; after the Jelly's, + 170 and + 262;
 * the earliest Do Nothing in the uploaded logs, 170 frames after the Jelly. The first Do Nothing frame planned: A + FB2_NBG_JMIN */
const FB2_NBG_JMIN = { repel: 110, jelly: 165 };
const fb2ItemKMin = () => { const z = fb2Nbg(); return z && z.nbgCarry && FB2.nbgJ != null && !fb2NbgJLever() ? Math.ceil(FB2.nbgJ + (FB2_NBG_JMIN[z.nbgItem] || FB2_NBG_JMIN.jelly)) : null; };
function fb2NbgJGoal(S0, f0, d, ph) {     // T6, Goombario KO'd: the Jelly's A on frame d (state S0 at the start of f0) -> FB2_NBG_GOAL if Bowser's choice is the goal, else 0
  const z = fb2Nbg(), S = { s: S0.s, nc: S0.nc }; fb2Idle(S, f0, d, ph);
  const r = NBG.turn({ s: S.s, nc: S.nc, inst: [] }, d, { move: 'none', J: d, mario: false, vars: fb2NbgVars(z, true, true), ph, transparent: true });
  return z && fb2NbgGoal(z, r.atk) ? FB2_NBG_GOAL : 0;
}
/* the Settings "Bowser's wave" from what the carry says (the runner sees it too and can set it back): T5's states FB2_NBG_WSURE the wave
 * -> on T5; T6 (Goombario up) that sure of the wave -> on T6, of no wave -> not yet; a share in between (the read's shifts disagree)
 * leaves the setting to the runner (test_v225b: a 0.53 share was a Body Slam) */
const FB2_NBG_WSURE = 0.8;
function fb2NbgWaveSet(v, why, share) {
  const el = typeof $ === 'function' && $('s-nbgwave'); if (!el || el.value === String(v)) return;
  slog('fb2NbgWaveAuto', { from: el.value, to: String(v), why, share: share != null ? +share.toFixed(3) : null }); el.value = String(v); if (typeof saveSettings === 'function') saveSettings();
}
function fb2NbgHp(z) {      // [[Mario's HP at the menu of turn z.nbg, weight], ...]
  if (z && z.nbg === 8 && FB2.nbgHp && (FB2.nbgHp.t === 7 || FB2.nbgHp.t === 8) && FB2.nbgHp.hp.length) return FB2.nbgHp.hp;
  return [[fb2NbgWave() ? 1 : 10, 1]];
}
/* one T7 / T8 turn from state S0 (start of frame f0; mv: { move: 'popup', P } or { move: 'donothing', G }) with Mario on hp: Bowser's NB AI,
 * the Close Call roll in Danger, and on T8 the attack carried to T9's menu. -> [{ a, w }]: a = { lucky, atk, cc, T, S (start of T + 1), hp } */
function fb2NbgTurnK(S0, f0, mv, ph, so, co, z, hp) {
  const rep = fb2NbgRepel(z), r = NBG.turn({ s: S0.s, nc: S0.nc, inst: [] }, f0, Object.assign({ vars: fb2NbgVars(z, so, co), ph, danger: hp <= 5, transparent: rep, mario: rep ? false : undefined }, mv));
  const coins = (S0.coins || []).concat(r.coins || []), goal = fb2NbgGoal(z, r.atk), hit = !rep && !!NBG.HIT.g[r.atk] && !(r.cc != null && r.cc < 30);
  const S = r.S || { s: S0.s, nc: S0.nc }, T = (r.f != null ? r.f : f0 + 1) - 1, out = [];
  for (const [gd, wg] of hit ? [[true, FB2_NBG_GD], [false, 1 - FB2_NBG_GD]] : [[true, 1]]) {
    if (goal && fb2NbgCarries(z)) {
      const c = NBG.after(S, T + 1, { atk: r.atk, aiAt: r.aiAt, cc: r.cc, hp, gd, ph, repel: rep });
      if (c) { out.push({ a: { lucky: true, atk: r.atk, cc: r.cc, T: c.f - 1, S: { s: c.S.s, nc: c.S.nc, coins: coins.concat(c.coins) }, hp: c.hp, ko: c.ko, dodge: c.dodge, wave: !!c.wave, gd }, w: wg }); continue; }
    }
    out.push({ a: { lucky: goal && !fb2NbgCarries(z), atk: r.atk, cc: r.cc, T, S: { s: S.s, nc: S.nc, coins }, hp: NBG.hpAfter(r.atk, r.cc, hp, gd), gd }, w: wg });
  }
  return out;
}
/* v330 (console 12-17 17:16: T4's states gave Bowser's Star Rod power-up 90%, so none carried - the page follows only a dodged attack, or
 * a hit out of Danger, to the next menu - and T5 / T6 said only "no states carried"): why a turn whose next step plans on its carry
 * (T4 -> T5, T5 -> T6, T8 -> T9) left it none, for the next steps' no-plan lines (fb2NbgNoCarryMsg, fb2PlanT7). window.__fb2NbgNoCarryWhy: off */
const FB2_NBG_ATKW = { starrod: 'his Star Rod power-up', recover: 'his heal', wave: 'the wave', lightning: 'the Lightning Blast', slam: 'a Body Slam that hit', claw: 'a Claw that hit', fire: 'a Fire Breath that hit' };
function fb2NbgNoCarrySet(z, whyArg) {
  if (window.__fb2NbgNoCarryWhy || !z) return;
  const L = RT(), i = L.indexOf(z), nx = i >= 0 ? L[i + 1] : null; if (!nx || !(nx.nbgCarry || nx.turn === 'fb2_pb')) return;
  const T = FB2.t7; if (T && T.states && T.states.length) { FB2.nbgNoCarry = null; return; }
  let why = whyArg;
  if (!why) { const A = Object.entries((T && T.atk) || {}).filter(([k, w]) => w >= 0.05).sort((x, y) => y[1] - x[1]).slice(0, 3);
    why = 'none of T' + z.nbg + '\'s states carried to T' + (z.nbg + 1) + (A.length ? ' (they gave ' + A.map(([k, w]) => (FB2_NBG_ATKW[k] || k) + ' ' + Math.round(100 * w) + '%').join(', ') + '; the page follows only ' + (z.nbgGoal ? 'the goal\'s attacks' : 'a dodged attack') + ' to the next menu)' : ''); }
  FB2.nbgNoCarry = { t: z.nbg, why }; slog('fb2NbgNoCarry', FB2.nbgNoCarry);
}
/* after a T7 / T8 close: T7's HP shares for T8 (FB2.nbgHp), T8's coin watch from T9's menu on (the revive's flashes read as shines) */
function fb2NbgAfterSet(out, z) {
  if (z.nbg === 7 || z.nbg === 8) { const m = new Map(); let tw = 0; for (const o of out) { const h = o.a.hp == null ? 1 : o.a.hp; m.set(h, (m.get(h) || 0) + o.w); tw += o.w; }     // v257: T8's too (an extra turn's HP)
    FB2.nbgHp = { t: z.nbg, hp: [...m].map(([h, w]) => [h, w / (tw || 1)]).filter(x => x[1] > 0.005) }; slog('fb2NbgHp', { hp: FB2.nbgHp.hp.map(([h, w]) => [h, +w.toFixed(3)]) }); }
  if (fb2NbgCarries(z) && FB2.t7 && FB2.t7.states.length) { let mn = Infinity; for (const o of FB2.t7.states) mn = Math.min(mn, o.a.T + 1 + (o.l || 0)); FB2.t7.cutF = mn;
    const hs = {}; for (const o of FB2.t7.states) hs[o.a.hp] = (hs[o.a.hp] || 0) + o.w; slog(z.nbg === 5 ? 'fb2NbgT6States' : 'fb2NbgT9States', { n: FB2.t7.states.length, cutF: mn, hp: hs }); }
  if (z.nbg === 5 && z.nbgCarry) {     // v225: T5's wave (Goombario KO'd for T6-T8) or a miss: the share of the carried states
    const S7 = FB2.t7 ? FB2.t7.states : [], tw = S7.reduce((a, o) => a + o.w, 0), ws = tw ? S7.reduce((a, o) => a + (o.a.wave ? o.w : 0), 0) / tw : null;
    if (FB2.t7) FB2.t7.wave = ws; if (ws != null && ws >= FB2_NBG_WSURE) fb2NbgWaveSet(5, 'T5 carry: the wave', ws); else if (ws != null && ws <= 1 - FB2_NBG_WSURE && fb2NbgWave() === 5) fb2NbgWaveSet(6, 'T5 carry: a miss', ws); else if (ws != null) slog('fb2NbgWaveUnsure', { t: 5, share: +ws.toFixed(3) }); }
  if (z.nbg === 6 && z.nbgCarry && fb2NbgWave() !== 5) {     // T6 with Goombario up: his Do Nothing's outcome sets T7 / T8's lever
    let tw = 0, ws = 0; for (const o of out) { tw += o.w; if (o.a.atk === 'wave') ws += o.w; } const q = tw ? ws / tw : null;
    if (q != null && (q >= FB2_NBG_WSURE || q <= 1 - FB2_NBG_WSURE)) fb2NbgWaveSet(q >= FB2_NBG_WSURE ? 6 : 0, 'T6 Do Nothing', q); else if (q != null) slog('fb2NbgWaveUnsure', { t: 6, share: +q.toFixed(3) }); }
}
const fb2AIK = (S, E, ph, so, co) => { const z = fb2Nbg(); return fb2NbgPopup(z) ? fb2AInbgK(S, E, ph, so, co, z) : fb2AI(S, E, ph, so, co); };
const fb2NbgWave = () => { const el = typeof $ === 'function' && $('s-nbgwave'); const v = el ? el.value : '6'; return v === '5' ? 5 : v === '0' ? 0 : 6; };
const FB2_NBG_AI = { donothing: 13, charge: 149, headbonk: 125 };     // (T5's Do Nothing too: its states carried, fb2NbgJelly)
/* the state at the start of lever frame P (no sparkles alive) -> { lucky, atk, cc, T, menu, S } as fb2AI (S at the start of frame T + 1) */
function fb2AInbg(S0, P, ph, slamOk, clawOk, z, Pbox, gd) {
  const v = fb2NbgVars(z, slamOk, clawOk), hpN = fb2NbgHpNow(z), dz = !(hpN != null && hpN >= 6);      // (tests: window.__nbgVars, the emulator state's own vars)
  const r = NBG.turn({ s: S0.s, nc: S0.nc, inst: [] }, P, { move: z.nbgMove || 'donothing', G: P, P: fb2BoxIn(P, Pbox), vars: v, ph, danger: dz });     // v214: Pbox, his box A (Press A)
  const S = r.S || { s: S0.s, nc: S0.nc }; S.coins = (S0.coins || []).concat(r.coins || []);
  const lucky = fb2NbgOk(z, r, dz);
  if (!dz && lucky && fb2NbgCarryNext(z)) {     // v235: out of Danger, T4's hit carried to T5's menu (guarded or not)
    const c = NBG.after({ s: S.s, nc: S.nc }, r.f, { atk: r.atk, aiAt: r.aiAt, cc: null, hp: hpN, gd: gd !== false, ph });
    if (c) return { lucky, cc: null, atk: r.atk, T: c.f - 1, menu: c.f, S: { s: c.S.s, nc: c.S.nc, coins: S.coins.concat(c.coins) }, hp: c.hp, ko: c.ko, gd: gd !== false, out: true };
  }
  return { lucky, cc: r.cc, atk: r.atk, T: r.ccAt != null ? r.ccAt : !dz && r.f != null ? r.f - 1 : r.aiAt, menu: r.menu, S, out: !dz || undefined };
}
/* v330 (console 12-17 17:16 T4: the Headbonk confirm's states took 460-650 ms in one task, replayed; his turn run for each of the 18 read-shift x lag
 * combos and each of the 3 flags, though the combos land on 10 frames and the flags differ only from Bowser's AI on): fb2AInbg for every flag
 * of F at once, the frames to the AI run once (NBG.turnMulti, as fb2NbgLucky / fb2BoxLucky); fb2SetP takes it once per lever frame. The same
 * results (test_v330_nbp2.js compares the states). window.__fb2SetPOld: one run per combo and flag */
function fb2AInbgF(S0, P, ph, F, z, Pbox, gds) {     // gds (out of Danger, carried): [flag][i] for each guard of gds; else [flag]
  const hpN = fb2NbgHpNow(z), dz = !(hpN != null && hpN >= 6), vl = F.map(([so, co]) => fb2NbgVars(z, so, co));
  const rs = NBG.turnMulti({ s: S0.s, nc: S0.nc, inst: [] }, P, { move: z.nbgMove || 'donothing', G: P, P: fb2BoxIn(P, Pbox), ph, danger: dz }, vl);
  const one = (r, gd) => { const S = r.S || { s: S0.s, nc: S0.nc }; S.coins = (S0.coins || []).concat(r.coins || []);
    const lucky = fb2NbgOk(z, r, dz);
    if (!dz && lucky && fb2NbgCarryNext(z)) { const c = NBG.after({ s: S.s, nc: S.nc }, r.f, { atk: r.atk, aiAt: r.aiAt, cc: null, hp: hpN, gd: gd !== false, ph });
      if (c) return { lucky, cc: null, atk: r.atk, T: c.f - 1, menu: c.f, S: { s: c.S.s, nc: c.S.nc, coins: S.coins.concat(c.coins) }, hp: c.hp, ko: c.ko, gd: gd !== false, out: true }; }
    return { lucky, cc: r.cc, atk: r.atk, T: r.ccAt != null ? r.ccAt : !dz && r.f != null ? r.f - 1 : r.aiAt, menu: r.menu, S, out: !dz || undefined }; };
  return rs.map(r => (gds ? gds.map(gd => one(r, gd)) : one(r)));
}
/* v208 (e2e: a Goombario Charge plan took ~2 s on 400 hypotheses x 3 flags, each frame P re-running his 149-frame Charge; the plans came
 * 0.01-1.2 s before their press): every flag from one run (NBG.turnMulti), each (hypothesis, P) kept for the replans, the Charge's plans
 * on FB2_NBG_HMAX hypotheses sampled by weight */
const FB2_NBG_HMAX = 150;
/* v214 (the runner: "yes add press A to final bowser too"): Press A on the Normal Boots Goombario Charge turns (T2 / T3), as Jr. Troopa's
 * (nbccMode 'cancel'): his Charge confirmed whenever (read off the bar hiding, G), then his box A planned on frames G + 73 .. G + 132
 * (NBG K.boxLo / boxHi; an A before does nothing, after it the box ran out: G + 133) and beeped; the A read off the bar coming back
 * (NB_BACK_H frames after it, as Jr. Troopa's). The model: Bowser's AI on the A + 16 (nbg_log.py: 2 turns closed with A, exact to the roll). */
const fb2BoxMode = z => !!(z && z.nbgMove === 'charge' && typeof nbccMode === 'function' && nbccMode() === 'cancel');
const fb2BoxIn = (G, Pb) => (Pb == null || Pb < G + NBG.K.boxLo || Pb > G + NBG.K.boxHi ? null : Pb);     // null: the box ran out
const FB2_BOX_HMAX = 40, FB2_BOX_SLICE_MS = 6, FB2_BOX_WMIN = 0.01, FB2_BOX_SH = [[-1, 0.2], [0, 0.6], [1, 0.2]];
/* lucky per flag of F for each box A frame P0..P1 (game frames), hypothesis h, his confirm on game frame G: his Charge run once, then a
 * frame at a time (the box A only moves Bowser's AI), cached per (h, G) for the replans */
function fb2BoxLucky(h, G, P0, P1, F, z) {
  const C = FB2.boxC || (FB2.boxC = new WeakMap()); let m = C.get(h); if (!m) { m = new Map(); C.set(h, m); }
  const dz = fb2NbgDz(z), key = G + ':' + z.nbg + ':' + dz, K = NBG.K; let r = m.get(key);
  if (!r) {
    const S0 = { s: h.s, nc: h.nc }; fb2Idle(S0, h.f0 || 61, G, h.ph);
    const vl = F.map(([so, co]) => fb2NbgVars(z, so, co)), A0 = G + K.boxLo + K.boxAI, A1 = G + K.boxNone + K.boxAI, far = 1e9;
    let S = NBG.turn({ s: S0.s, nc: S0.nc, inst: [] }, G, { move: 'charge', G, P: far, ph: h.ph, stopAt: A0 }).S;
    const L = F.map(() => new Uint8Array(A1 - A0 + 1));
    for (let A = A0; A <= A1; A++) {
      const rs = NBG.turnMulti(S, A, { move: 'charge', G, P: A - K.boxAI, ph: h.ph, danger: dz }, vl);
      rs.forEach((x, i) => { L[i][A - A0] = fb2NbgOk(z, x, dz) ? 1 : 0; });
      if (A < A1) S = NBG.turn(S, A, { move: 'charge', G, P: far, ph: h.ph, stopAt: A + 1 }).S;
    }
    r = { A0, L }; m.set(key, r);
  }
  return F.map((f, i) => { const out = new Uint8Array(P1 - P0 + 1); for (let P = P0; P <= P1; P++) { const Pb = fb2BoxIn(G, P), A = (Pb == null ? G + K.boxNone : Pb) + K.boxAI; out[P - P0] = r.L[i][A - r.A0]; } return out; });
}
function fb2NbgVars(z, so, co) { const v = fb2NbgVarsBase(z);     // v257: T8 (and the extra turns) on the chained vars
  if (!so) v.sinceSlam = 0; if (!co) v.sinceClaw = 0; if (typeof window !== 'undefined' && window.__nbgVars) Object.assign(v, window.__nbgVars); return v; }
const fb2NbgKey = (z, P, dz) => P + ':' + (z.nbgMove || 'donothing') + ':' + z.nbg + ':' + dz + ':' + fb2NbgGoalKey(z);
const fb2NbgKx = z => { const dz = fb2NbgDz(z); return { dz, sfx: fb2NbgKey(z, '', dz) }; };     // v330: the turn's part of the key, once per pass (fb2NbgHpNow looks the route up)
// v330: the cache per state and turn key (sfx), the frames in an array (was a string key per frame: 50k of them for the long shot's rows)
const fb2NbgCArr = (h, sfx) => { const C = FB2.nbgC || (FB2.nbgC = new WeakMap()); let m = C.get(h); if (!m) { m = new Map(); C.set(h, m); } let a = m.get(sfx); if (!a) { a = []; m.set(sfx, a); } return a; };
function fb2NbgLucky(h, S0, P, F, z, kx) {      // lucky (1 / 0) per flag of F, for hypothesis h with the state S0 at the start of frame P (kx: fb2NbgKx(z), made by the caller)
  if (!kx) kx = fb2NbgKx(z); const dz = kx.dz, A = fb2NbgCArr(h, kx.sfx); let r = A[P]; if (r) return r;
  const rs = NBG.turnMulti({ s: S0.s, nc: S0.nc, inst: [] }, P, { move: z.nbgMove || 'donothing', G: P, ph: h.ph, transparent: fb2NbgRepel(z), mario: fb2NbgRepel(z) ? false : undefined, danger: dz }, F.map(([so, co]) => fb2NbgVars(z, so, co)));
  r = rs.map(x => (fb2NbgOk(z, x, dz) ? 1 : 0)); r.atk = rs.map(x => x.atk); A[P] = r; return r;     // v237: his move per flag (the no-plan message)
}
/* v330: fb2PlanP's Normal Boots Goombario rows in slices (console 12-17 17:16 T4: 555 ms in one task after the lock; replayed 130-375 ms, the
 * Headbonk's 125 frames to Bowser's AI run for every state and lever frame): fb2NbgPlanJob asks fb2PlanP (FB2PJ.collect, FB2PJ.nbg) which
 * frames it needs, fills fb2NbgLucky's cache for them FB2_PJ_MS at a time, then asks again on the clock as it is then (the plan's first beep
 * TL_LEAD_MS after it shows, as a plan made at once); FB2_NBG_PJ_PAD frames past the window are made too, for the time the slices take.
 * window.__fb2NbgPlanSync: one task (v329) */
const FB2_NBG_PJ_PAD = 45, FB2_NBG_PJ_EST_MS = 1500, FB2_NBG_PJ_PASSES = 8, FB2_NBG_FAR_S = 3;     // FB2_NBG_PJ_EST_MS: the slices' time the rows are made for ahead (the plan itself on the clock when they are in)     // FB2_NBG_FAR_S: the long shot's look past the window and its 3 s look-ahead (s; Goombario's menus have no time limit: the Hallway's battle menus look 6 s ahead, KEY_LATER_S); FB2_NBG_PJ_PAD: frames made past what is asked (the clock moves while they are made)
function fb2NbgHas(HN, F, z, a, b) {
  const C = FB2.nbgC; if (!C) return a > b; const { sfx } = fb2NbgKx(z);
  for (const h0 of HN) { const m = C.get(h0._h || h0), A = m && m.get(sfx); if (!A) return false; for (let P = a; P <= b; P++) if (!A[P]) return false; }
  return true;
}
function* fb2NbgRowsGen(N) {
  const kx = fb2NbgKx(N.zN);
  for (const h0 of N.HN) { const h = h0._h || h0, S = { s: h.s, nc: h.nc }, A = fb2NbgCArr(h, kx.sfx); fb2Idle(S, h.f0 || 61, N.P0, h.ph);
    for (let P = N.P0; P <= N.P1; P++) { if (!A[P]) { fb2NbgLucky(h, S, P, N.F, N.zN, kx); if ((P & 7) === 0) yield; } fb2Frame1(S, P, h.ph); }
    yield; }
}
function fb2NbgPlanJob() {
  if (window.__fb2NbgPlanSync || typeof chgYield !== 'function' || fb2BoxMode(fb2Nbg())) return fb2PlanP();     // (Press A's box plans: fb2BoxPrep's own slices)
  fb2Sync(); const J = { nbg: true, hyps: FB2.hyps, step: typeof routeStep !== 'undefined' ? routeStep : null, t0: performance.now(), cbs: [], g: null, passes: 0, work: 0, slices: 0 };
  // ask: probe (the rows a plan made FB2_NBG_PJ_EST_MS on will need) or the plan itself, on the clock as it is ('pending' when rows are missing)
  const ask = probe => { const n0 = typeof SLOG !== 'undefined' ? SLOG.length : 0; FB2PJ.collect = true; FB2PJ.nbg = true; FB2PJ.probe = probe; FB2PJ.need = null; FB2PJ.busy = true; let r;
    try { r = fb2PlanP(); } finally { FB2PJ.collect = false; FB2PJ.nbg = false; FB2PJ.probe = false; FB2PJ.busy = false; if (probe && typeof SLOG !== 'undefined' && SLOG.length > n0) SLOG.length = n0; } return r; };     // (a probe's lines - widerWindow - are not the plan's)
  const end = why => { if (FB2PJ.job === J) FB2PJ.job = null; slog('fb2NbgPlanJob', { why, passes: J.passes, slices: J.slices, workMs: Math.round(J.work), wall: Math.round(performance.now() - J.t0) }); for (const cb of J.cbs) cb(); };
  const next = () => {     // (true: rows to make, in J.g)
    for (;;) { const t = performance.now(), r = ask(J.probed ? false : true); J.work += performance.now() - t;
      if (r === 'pending' && FB2PJ.need) { if (++J.passes > FB2_NBG_PJ_PASSES) { FB2PJ.need = null; FB2PJ.job = null; fb2PlanP(); end('passes'); return false; } J.g = fb2NbgRowsGen(FB2PJ.need); FB2PJ.need = null; return true; }
      if (r === 'ready' && !J.probed) { J.probed = true; continue; }     // every row there: now the plan, on the clock
      end('plan'); return false; } };
  const step = () => {
    if (FB2PJ.job !== J) return;
    if (FB2.hyps !== J.hyps || !FB2.on || (J.step != null && routeStep !== J.step)) { end('stale'); if (FB2.on && FB2.pObs == null && J.step != null && routeStep === J.step && !(FB2.plan && FB2.plan.k != null)) fb2NbgPlanJob(); return; }
    if (!J.g && !next()) return;
    const t = performance.now(); let x; do { x = J.g.next(); } while (!x.done && performance.now() - t < FB2_PJ_MS); J.work += performance.now() - t; J.slices++;
    if (x.done) { J.g = null; J.probed = false; } chgYield(step); };
  FB2PJ.job = J;
  if (!next()) return FB2.plan;     // (every row made already: the plan at once)
  chgYield(step); return 'pending';
}
/* v330: the lever's word in the no-plan lines (it said "Do Nothing" on T4's Headbonk) */
const fb2NbgLeverWord = z => (!z || window.__fb2NbgOldWords ? 'Do Nothing' : z.nbgMove === 'headbonk' ? 'Headbonk' : z.nbgMove === 'charge' ? 'Charge' : 'Do Nothing');
const fb2NbgActWord = z => (z && z.nbgMove === 'headbonk' ? 'Goombario: Headbonk' : z && z.nbgMove === 'charge' ? 'Goombario: Charge' : 'Do Nothing');
function fb2TopHypsN(n) {     // fb2TopHyps with a cap of n
  const H = FB2.hyps || []; if (H.length <= n) return H.map(h => ({ h, w: h.w }));      // ({ h, w } either way)
  if (FB2.topHN && FB2.topHN.src === H && FB2.topHN.n === n) return FB2.topHN.list;
  const tot = H.reduce((a, h) => a + h.w, 0), step = tot / n, out = []; let acc = 0, next = step / 2;
  for (const h of H) { acc += h.w; while (acc >= next && out.length < n) { out.push(h); next += step; } }
  const list = [...new Set(out)].map(h => Object.assign(Object.create(null), { h, w: out.filter(x => x === h).length * step }));
  FB2.topHN = { src: H, n, list }; return list;
}
/* Bowser's attack flags (Body Slam / Claw allowed): T2 after his unknown T1 attack, T6 after T5's wave (both allowed), T3 / T7 after
 * the attack this module's last turn carried (FB2.nbgLast: the dodge states' attack shares) */
function fb2NbgFlags(z) {
  if (z.nbg === 6 && !(FB2.nbgLast && FB2.nbgLast.t === 5)) return [[true, true, 1]];     // (v225: T5's carried attack when there is one)
  const L = FB2.nbgLast && FB2.nbgLast.t === z.nbg - 1 ? FB2.nbgLast.atk : null;
  if (L) { const out = []; for (const [a, w] of Object.entries(L)) if (w > 0) out.push([a !== 'slam', a !== 'claw', w]); if (out.length) return out; }
  return [[true, true, 1 / 3], [false, true, 1 / 3], [true, false, 1 / 3]];
}
/* v114: Bowser's turn after the backup T7's Do Nothing (fb2_route/t6hit_log.py sweep7; Mario 10 HP after the Life Shroom, Lakilester up,
 * 15 charges). AI on P + 13: RandInt(100) < FB2B_RECAST (13 cast, 15 not, in 90 runs): the Star Rod's power cast again (no attack, Mario stays at 10: no Danger);
 * else RandInt(100) < 75: the Draining Shockwave (Mario 10 -> 4, the charges gone); else RandInt(110) < 20: the wave too, < FB2B_X3:
 * an attack that KOs Mario (no Life Shroom left); else RandInt(80) < 20 (Body Slam allowed): Body Slam, 8 (Mario at 2: Danger, charges kept); else
 * RandInt(60) < 20 (Claw allowed): Claw, 9 (Mario at 1); else Fire Breath, a KO. The aim: Body Slam or Claw. Their draws on to the
 * T8 menu are fixed (FB2B_HIT, frames after the AI; FB2B_MENU: the T8 menu), so the carry runs on to the T8 Power Bounce. */
const FB2B_RECAST = 15, FB2B_X3 = 30, FB2B_HIT = { claw: { 64: [100].concat(new Array(10).fill(359)), 223: new Array(6).fill(359) },
  slam: { 69: new Array(10).fill(359), 74: [2, 2], 127: new Array(6).fill(359), 133: new Array(6).fill(359), 139: new Array(6).fill(359) } }, FB2B_MENU = { claw: 279, slam: 212 };
/* v134: the same attack guarded (an A on the hit's frame - 3 .. - 1; the runner's clips show "ナイス" on Bowser's hits): Phase 1's
 * guarded tables (fb2_route/p1model.py, 28 emulator logs exact: these unguarded ones are its claw_u / slam_u) and phase 2's T3
 * slam (t14_log.py with the A, test_v134): only the 10 sparks on the hit, the T8 menu sooner. A Body Slam / Claw carry splits:
 * FB2B_GUARD of the weight guarded. */
// v164 (console 11-26 11:16: the backup T7 gave Fire Breath, guarded, Mario at 1; no state followed it and T8 had no beep): Phase 1's
// guarded Fire Breath (p1_extra.json fire_g: no draw of its own, the next menu on the AI + 160); unguarded it KOs Mario (no Life Shroom left)
// v179 (emulator, the backup T7 itself: det/b7meas.py on the 11-27 c7 / d7 T6 states, Mario 10 after the Life Shroom, 15 charges, the runner's
// guard): guarded Body Slam 10 sparks on +69 and the T8 menu on +145 (6 runs), guarded Fire Breath no draw and +161 (41 runs; Mario at 1), guarded Claw 10 sparks on +64 and +127 (6 runs; Mario at 3);
// a guarded Lightning leaves 1 too (+172, its draws vary: not carried):
// Phase 1's menus were a frame early here (the unguarded Body Slam's 212 and its draws matched exactly, 4 runs)
const FB2B_HIT_G = { claw: { 64: new Array(10).fill(359) }, slam: { 69: new Array(10).fill(359) }, fire: {} }, FB2B_MENU_G = { claw: 127, slam: 145, fire: 161 }, FB2B_GUARD = 0.7;
/* v181 (emulator, the backup T7: det/b7rows.py, every frame's seed matched from the AI to the T8 menu): a guarded Lightning Blast
 * (Mario at 1) carries to T8: its effect made on AI + 19 (rand_int 360, then 10 x (10, 20 = p)), each of the 10 respawned (a 359,
 * after the coin) on +19 + 19 + p and every 20 frames after while before +19 + 50 (fb2_route/lb_model.py), rand_int(7) on +69, the
 * strike's 3 x rand_int(359) on +99 with no dodge test; the T8 menu on +172 (fixtures/fb2_b7_lightning.json, test_v181.js). Unguarded it is a KO (no Life Shroom left). */
const FB2B_LB = { e: 19, r7: 69, bolt: 99, menu: 172 };
function fb2AI7(S0, E, ph, slamOk, clawOk, gd) {
  const S = { s: S0.s, nc: S0.nc, coins: S0.coins ? S0.coins.slice() : null }, ri = m => { const r = R.randInt(S.s, m); S.s = r[0]; return r[1]; };
  for (let i = fb2nb(E, ph[0], ph[1]); i; i--) S.s = fb2Ri(S.s, 359);
  let atk;
  if (ri(100) < FB2B_RECAST) atk = 'recast';
  else if (ri(100) < 75) atk = 'wave';
  else { const v3 = ri(110); if (v3 < 20) atk = 'wave'; else if (v3 < FB2B_X3) atk = 'ko'; else if (ri(80) < 20 && slamOk) atk = 'slam'; else atk = ri(60) < 20 && clawOk ? 'claw' : 'fire'; }
  if (E === S.nc) { const c = ri(100); S.nc += c >= 70 ? 48 : 24; if (S.coins) S.coins.push([E, c >= 70]); }
  S.s = R.adv(S.s);
  const good = atk === 'slam' || atk === 'claw' || ((atk === 'fire' || atk === 'ko') && !!gd); let T = E;     // v164: a guarded Fire Breath carries to T8 too; v181: a guarded Lightning as well
  if (atk === 'ko' && gd) { T = E + FB2B_LB.menu; const resp = {};
    for (let f = E + 1; f <= T; f++) { for (let i = fb2nb(f, ph[0], ph[1]); i; i--) S.s = fb2Ri(S.s, 359);
      if (f === E + FB2B_LB.e) { ri(360); for (let i = 0; i < 10; i++) { ri(10); const p = ri(20); for (let k = f + 19 + p; k < f + 50; k += 20) resp[k] = (resp[k] || 0) + 1; } }
      if (f === E + FB2B_LB.r7) ri(7);
      if (f === E + FB2B_LB.bolt) for (let i = 0; i < 3; i++) ri(359);     // the blast's strike (3 x 359; no dodge test when guarded)
      if (f === S.nc) { const c = ri(100); S.nc += c >= 70 ? 48 : 24; if (S.coins) S.coins.push([f, c >= 70]); }
      for (let i = resp[f] || 0; i; i--) ri(359);
      S.s = R.adv(S.s); } }
  else if (good) { const H = (gd ? FB2B_HIT_G : FB2B_HIT)[atk]; T = E + (gd ? FB2B_MENU_G : FB2B_MENU)[atk];
    for (let f = E + 1; f <= T; f++) { for (let i = fb2nb(f, ph[0], ph[1]); i; i--) S.s = fb2Ri(S.s, 359); for (const m of H[f - E] || []) ri(m);
      if (f === S.nc) { const c = ri(100); S.nc += c >= 70 ? 48 : 24; if (S.coins) S.coins.push([f, c >= 70]); } S.s = R.adv(S.s); } }
  return { lucky: good, ok7: atk !== 'wave' && atk !== 'recast',     /* v154 (the runner: "turn 7 shield is a failure"); v155 ("fire or lightning ... both work, you survive one HP"): only the wave and the shield fail; the carry to T8 (lucky) follows Body Slam / Claw only (their draws are measured) */ cc: null, atk, T, menu: T, S, gd: good ? !!gd : undefined };     // v133 (the runner: the backup T7 is "No Wave or Shield"): the Star Rod recast (his shield) is a success too; the carry follows only Body Slam / Claw
}
const fb2Edge = b => (b < 0.15 ? Math.min(num('zwedge'), Math.max(b + 0.15, 2 * b)) : num('zwedge'));     // v122: the edge against low blind odds (the backup T7); else Best chance
/* Power Bounce from state S at the start of frame f0 (<= d), target-screen A on frame d: the number of bounces (the
 * 7th ends the fight at 80 HP: 15 + 14 + ... + 9 = 84) */
/* v208, the Normal Boots Goombario T8 (the runner: Mario's charges survive T5's wave when Close Call dodges it, so T8 has all five Super
 * Charges, 15): Normal Boots Power Bounce on Final Bowser (test_fbnb_turn.js, 8 emulator runs): the first hit on d + 45, the cap rolls on
 * d + 70 + 26 k (rand_int(100) <= 120, 72, 43, 25, 15 ...), each passing roll's hit one frame after it; a hit's 359-draws by its damage
 * (1 + 15 - defence 1 = 15, one less a bounce: 11 draws on every hit to the 7th) as fb2PB's. The goal is 6 (Bounce x6). */
const FB2_NBG_DMG0 = 15, FB2_NBG_GOAL = 6;
function fb2PBnb(S0, f0, d, ph) {
  const S = { s: S0.s, nc: S0.nc }; fb2Idle(S, f0, d, ph);
  let k = 0, hit = 0, nextHit = d + 45;
  for (let f = d; f < d + 70 + 26 * 20; f++) {
    for (let i = fb2nb(f, ph[0], ph[1]); i; i--) S.s = fb2Ri(S.s, 359);
    if (f === d + 70 + 26 * k && k === hit - 1) { S.s = fb2Ri(S.s, 100); if (fb2RV > FB2_TH[k]) return k + 2; k++; nextHit = f + 1; }
    if (f === nextHit) { const dm = Math.max(1, FB2_NBG_DMG0 - hit); for (let i = dm >= 9 ? 11 : dm >= 5 ? 10 : dm >= 3 ? 8 : 6; i; i--) S.s = fb2Ri(S.s, 359); hit++; nextHit = -1; }
    if (f === S.nc) { S.s = fb2Ri(S.s, 100); S.nc += fb2RV >= 70 ? 48 : 24; }
    S.s = R.adv(S.s);
  }
  return k + 2;
}
function fb2PB(S0, f0, d, ph) {
  if (fb2Nbg()) return fb2NbgJLever() ? fb2NbgJGoal(S0, f0, d, ph) : fb2PBnb(S0, f0, d, ph);      // v208 (v225: T6's Jelly lever, its goal as 6 "bounces")
  const S = { s: S0.s, nc: S0.nc }; fb2Idle(S, f0, d, ph);
  let k = 0, hit = 0, dmg = 0;
  const KM = fb2Ovr() ? 60 : 20, HP = fb2Ovr() ? fb2Ovr().hp() : FB2_HP;     // an override: up to 60 bounces, its HP cap (Infinity = none)
  for (let f = d; f < d + 71 + 27 * KM; f++) {
    for (let i = fb2nb(f, ph[0], ph[1]); i; i--) S.s = fb2Ri(S.s, 359);
    if (f === d + 71 + 27 * k && k === hit - 1) { S.s = fb2Ri(S.s, 100); if (fb2RV > FB2_TH[k]) return k + 2; k++; }
    if (f === d + 45 + 27 * hit) { const dm = Math.max(1, fb2Dmg0() - hit); for (let i = dm >= 9 ? 11 : dm >= 5 ? 10 : dm >= 3 ? 8 : 6; i; i--) S.s = fb2Ri(S.s, 359); hit++; dmg += dm; if (dmg >= HP) return hit; }
    if (f === S.nc) { S.s = fb2Ri(S.s, 100); S.nc += fb2RV >= 70 ? 48 : 24; }
    S.s = R.adv(S.s);
  }
  return k + 2;
}
/* v122: the bounces for target A frames d0..d1 of state o (as fb2PB(o.a.S, o.a.T + 1, d, o.h.ph) each), from a window kept on the
 * state's AI result and computed once FB2_PB_AHEAD frames past what is asked, so the replans as the screen runs reuse it */
const FB2_PB_AHEAD = 60, FB2_T7_MAXS = 400, FB2_T7_BUDGET = 25, FB2_T7_GOOD = 0.8, FB2_T7_LATER = 600;
/* v249 (console 12-05 17:38 T7: 6+ on 44% with the press spread, 47% perfect, beeped at zwedge 0.4; 3 bounces. 10:26: 39% / 70%, 3
 * bounces): a plan whose states still disagree on the bounces (perfect-press share under FB2_T7_SURE) and that the spread leaves under
 * FB2_T7_GOOD is held while the bolts (every 1-2 s) can still tell the states apart: up to FB2_T7_WAITMS after T6's outcome was seen,
 * then the edge rule as before */
const FB2_T7_SURE = 0.85, FB2_T7_WAITMS = 35000;
const FB2_DN_SURE = 0.85, FB2_DN_GOOD = 0.8, FB2_DN_WAITMS = 12000, FB2_DN_STALLMS = 5000, FB2_DN_RECHECK = 700, FB2_DN_LASTMS = 1000;     // v253: the T6 / backup T7 Do Nothing waits as T7 does (fb2PlanP)
const FB2_T7_HMIN = 0.5, FB2_T7_HGAIN = 0.3;     // v266: a later pick's horizon holds while a frame inside it reaches HMIN with the spread and none past it beats that by HGAIN
const fb2T7HorOn = end => !window.__fb2T7Slide && typeof FB2 !== 'undefined' && FB2.t7 && FB2.t7.laterH != null && FB2.t7.laterH > end;
const FB2_T7_KEEP = 1500, FB2_T7_PAST = 12;     // v258: frames before now on the T7 strip
function fb2Resample(S, n) {     // systematic by weight; a state drawn c times keeps c shares (the total weight unchanged)
  const tot = S.reduce((a, o) => a + o.w, 0), step = tot / n, c = new Map(); let acc = 0, next = step / 2;
  for (const o of S) { acc += o.w; while (acc >= next && next <= tot) { c.set(o, (c.get(o) || 0) + 1); next += step; } }
  return [...c].map(([o, k]) => Object.assign(o, { w: k * step }));
}
function fb2T7Sample(S) {
  const tot = S.reduce((a, o) => a + o.w, 0), step = tot / FB2_T7_MAXS, n = new Map(); let acc = 0, next = step / 2;
  for (const o of S) { acc += o.w; while (acc >= next && next <= tot) { n.set(o, (n.get(o) || 0) + 1); next += step; } }
  return [...n].map(([o, c]) => { const x = Object.create(o); x.w = c * step; return x; });
}
/* v207 (console 11-30 17:14 T8: 'working out the bounces' ran 120 ms a replan, with the rest 166-236 ms page stalls, ten of them in the
 * 2 s before the beeps): FB2_T7_BUDGET ms inline, and the rest in fb2T7Work's own 25 ms slices with a yield between, then the plan */
function fb2T7Work() {      // each slice is a replan's own FB2_T7_BUDGET pass on the window as it is now (the frames move on with the clock)
  if (FB2.t7Work) return;
  FB2.t7Work = setTimeout(() => { FB2.t7Work = null; if (!FB2.on || !FB2.t7 || FB2.t7.hit) return; try { fb2PlanT7(); } catch (e) { slog('fb2T7WorkError', { msg: String(e && e.message || e).slice(0, 120) }); } }, 4);
}
/* v264 (console 12-10 16:15 T7: the plan made at T6's confirm, before Bowser's turn ended, ran 7.0 s with the page frozen through Bowser's Fire
 * Breath - no T6 attack read, no bolts, the plan's press already 5.9 s past): a row starting before the state's T6 turn ended (d0 < T + 2) was
 * taken as cheap, and fb2PBRow then ran every frame of it from T + 1 on (quadratic: v245's 600 later frames x 378 states). Now only the
 * frames before T + 2 go one by one; the rest of the row is the kept, growing row (the same numbers), under the replan budget */
const fb2PBHas = (o, d0, d1) => { const C = o.a._pbc, lo = Math.max(d0, o.a.T + 2); return d1 < lo || (window.__fb2RowOld && d0 < o.a.T + 2) || (!!C && C.ph === o.h.ph && lo >= C.lo && d1 <= C.lo + C.arr.length - 1 + FB2_PB_CHEAP); };
const FB2_PB_CHEAP = 0;     // v216: a row short of the window grows on from its end, under the replan budget like a new one
function fb2PBRow(o, d0, d1) {
  const a = o.a, ph = o.h.ph; if (d0 < a.T + 2) { const r = [], dm = window.__fb2RowOld ? d1 : Math.min(d1, a.T + 1); for (let d = d0; d <= dm; d++) r.push(fb2PB(a.S, a.T + 1, d, ph)); return dm < d1 ? r.concat(fb2PBRow(o, dm + 1, d1)) : r; }     // (__fb2RowOld: tests, v263)
  // v216 (console 2026-12-01 17:01 T7: 6734 states after the T6 dodge, 'working' from 816.7 to 845.0, the runner pressed unbeeped at 836.7 and
  // got 3; the page lagged): a row covered FB2_PB_AHEAD frames past the window and was rebuilt from Bowser's T6 turn (~1000 idle frames) once
  // the clock passed it, so with the page busy the first rows ran out before the last were made and the work never ended. Now each row
  // keeps its state at its end and grows a frame at a time as the window moves (the idle frames from T6 run once per state)
  let C = a._pbc;
  if (!C || C.ph !== ph || d0 < C.lo) { const S = { s: a.S.s, nc: a.S.nc }; fb2Idle(S, a.T + 1, d0, ph); C = a._pbc = { ph, lo: d0, arr: [], S }; }
  if (d0 - C.lo > 600) { C.arr = C.arr.slice(d0 - C.lo); C.lo = d0; }
  if (C.lo + C.arr.length - 1 < d1) { const to = d1 + FB2_PB_AHEAD; for (let d = C.lo + C.arr.length; d <= to; d++) { C.arr.push(fb2PB(C.S, d, d, ph)); fb2Frame1(C.S, d, ph); } }
  return C.arr.slice(d0 - C.lo, d1 - C.lo + 1);
}
/* the same for every d in [D0 - 1, D0 + W + 1] (the idle frames up to D0 - 1 simulated once) */
function fb2PBWin(S0, f0, D0, W, ph) {
  const S = { s: S0.s, nc: S0.nc }; fb2Idle(S, f0, D0 - 1, ph); const out = [];
  for (let d = D0 - 1; d <= D0 + W + 1; d++) { out.push(fb2PB(S, d, d, ph)); fb2Frame1(S, d, ph); }
  return out;
}
/* Bowser's attack flags at T6: a Body Slam or a Claw on T5 forbids that attack on T6 (fb2_route README section 4) */
/* v156 (e2e d4000001: the T6 lock was the true seed, pressed on its frame, Bowser hit on it and both neighbours: Bowser's T5 Claw had
 * left Mario at 1 HP, so T6 could not be a Claw, but the setting "not set" weighed the three T5 cases equally): Mario's HP number on
 * T6's step before its Charge (after the Peach Beam's turn) tells T5's attack when the setting is "not set": 3 = Body Slam guarded,
 * 2 = Body Slam or Claw guarded, 1 = Claw (or Fire Breath / Lightning guarded), 10 = no damage (or a revive). Read like the backup
 * T7's number (fb2OnesDigit), held FB2_T5HP_N pictures. */
const FB2_T5HP_N = 15, FB2_T5_TRUST10 = false; var FB2HP5 = { v: null, d: null, run: 0 };
function fb2T5Watch(t, present) {
  const s = typeof isRoute === 'function' && isRoute() && RT()[routeStep]; if (!s) return;
  if (s.fb5 || (s.fb14 && s.fb14 <= 4)) { if (FB2HP5.v != null || FB2HP5.run || FB2HP5.t5ko) FB2HP5 = { v: null, d: null, run: 0 }; return; }     // T5's start / a new attempt: read again
  if (s.turn !== 'fb2_k' || s.b7 || (CHG.trig && chgP().id === 'fb2')) return;     // (T6's Charge: the last steady number stands)
  // the route is on T6's step from the Peach Beam's end, before Lakilester's T5 turn and Bowser's T5 attack: the last steady number
  // before T6's Charge is the one after the attack; a steady 0 on the way is a KO (the Life Shroom revived Mario)
  const B = window.__fb2OnesTest ? { since: -1e9 } : (typeof JRT !== 'undefined' ? JRT.bar : null); if (!present || !B || !B.since || t - B.since < 6 * FRAME) return;
  const tens = window.__fb2OnesTest ? (window.__fb2TensVal != null ? window.__fb2TensVal : 0) : (typeof jrTens === 'function' ? jrTens() : 1);
  // v181: the first picture under 10 after T5's Do Nothing is Bowser's hit: its frame tells a Body Slam (+82) from a Claw (+77)
  if (tens >= JR_TENS_MIN) FB2HP5.seen10 = t;
  else if (FB2HP5.c5 != null && FB2HP5.tHit == null && FB2HP5.seen10 != null && t - FB2HP5.seen10 < 4 * FRAME && t > FB2HP5.c5 && t - FB2HP5.c5 < 8000) {
    FB2HP5.tHit = t; FB2HP5.dt = (t - FB2HP5.c5) / fb2Rate() + (typeof fb14Van === 'function' ? fb14Van('S') : 2); slog('fb2T5Hit', { dt: +FB2HP5.dt.toFixed(2), w: fb2T5HitW() }); }
  const d = tens >= JR_TENS_MIN ? 10 : fb2OnesDigit(fb2OnesMask()); if (d == null) { FB2HP5.run = 0; return; }
  if (d === FB2HP5.d) FB2HP5.run++; else { FB2HP5.d = d; FB2HP5.run = 1; }
  if (FB2HP5.run === FB2_T5HP_N) {
    if (d === 0 && (!FB2HP5.t5ko || (FB2HP5.vT != null && FB2HP5.vT > FB2HP5.koT))) { FB2HP5.t5ko = true; FB2HP5.koT = t; slog('fb2T5Ko', { why: 'HP 0 after T5: the Life Shroom' }); }     // v235: koT, each KO's time (the Normal Boots route: a KO on any turn)
    if (d !== 0 && (d !== FB2HP5.v || (FB2HP5.koT != null && FB2HP5.vT < FB2HP5.koT))) { FB2HP5.v = d; FB2HP5.vT = t; slog('fb2T5Hp', { hp: d, ko: !!FB2HP5.t5ko, flags: JSON.stringify(fb2T5Flags(d)) }); } }
}
/* v167 (console 11-26 12:09 and 11:57: after the T6 dodge 20318 / 28 states, T7 at 32% on 1 frame or no beep): Bowser's T6 attack read
 * as T1-T4's (fb14_live.js fbAtkFrame: Fire Breath fills a third of the game box with saturated orange for ~2.5 s; a watched stretch with
 * none is a Body Slam / Claw): from the T6 Do Nothing confirm, on the main T7 step; the T7 states whose own T6 attack differs keep FB2_ATKW */
const FB2_ATKW = 0.01, FB2_ATK_MS = 12000, FB2_ATK_GAP_MS = 1000;
/* v242 (diagnostic: T6's Close Call came 0.47 where the odds at the press said 0.58; in 4 of the 10 logged T6 attack reads most states had
 * called another attack): after a T6 hit the T6 attack is read too (Fire Breath or not, fb14's picture test) and logged against the
 * prediction at the confirm (fb2P's atk), so a wrong locked state shows apart from a missed press. Changes no state. */
function fb2AtkDiag(t, present) {
  const T7 = FB2.t7; if (!T7 || T7.leg !== 'main' || !T7.atk || T7.atkDiag != null || !fb2BackupOn() || FB2.pT == null || !present || t < FB2.pT || t - FB2.pT > FB2_ATK_MS) return;
  if (typeof fbVisGrid !== 'function' || typeof FB14_FIRE === 'undefined') return;
  const A = T7.atkD || (T7.atkD = { seen: 0, run: 0, best: 0, mx: 0 });
  const g = window.__fbVisTest ? window.__fbVisTest('game') : fbVisGrid(chgGame(), 32, 24); if (!g) return;
  let nf = 0; const n = g.length / 4; for (let i = 0; i < g.length; i += 4) { const R = g[i], G = g[i + 1], B = g[i + 2]; if (R > 190 && R - G > 90 && B < 90) nf++; }
  const fs = nf / n; A.seen++; A.mx = Math.max(A.mx, fs); A.run = fs >= FB14_FIRE.px ? A.run + 1 : 0; A.best = Math.max(A.best, A.run);
  let fire = null; if (A.best >= FB14_FIRE.run) fire = true; else if (A.seen >= FB14_FIRE.seen && A.mx < FB14_FIRE.none) fire = false;
  if (fire == null) return;
  T7.atkDiag = fire; const pF = T7.hitAtk ? T7.hitAtk.fire || 0 : 0;
  slog('fb2T6AtkDiag', { fire, pFireHit: +pF.toFixed(3), pFireAll: +((T7.atk.fire || 0)).toFixed(3), agree: +(fire ? pF : 1 - pF).toFixed(3), pLucky: +T7.pLucky.toFixed(3), afterMs: Math.round(t - FB2.pT), fireRun: A.best, fireMax: +A.mx.toFixed(3) });
}
function fb2AtkWatch(t, present) {
  fb2AtkDiag(t, present);     // v242
  const gT = FB2.atkFrameT; FB2.atkFrameT = t;     // v264: the page's own gaps between pictures since the T6 confirm (any picture, the coin shown or not)
  if (FB2.pT != null && gT != null && gT >= FB2.pT && t - gT >= FB2_ATK_GAP_MS && !(FB2.atkGap && FB2.atkGap.pT === FB2.pT)) FB2.atkGap = { pT: FB2.pT, ms: Math.round(t - gT), afterMs: Math.round(gT - FB2.pT) };
  const s = typeof isRoute === 'function' && isRoute() && RT()[routeStep]; if (!s || s.turn !== 'fb2_pb' || s.b8 || fb2BackupOn()) return;
  const T7 = FB2.t7; if (!T7 || !T7.states || FB2.pT == null || T7.atkSeen != null || !present || t < FB2.pT || t - FB2.pT > FB2_ATK_MS) return;
  if (typeof fbVisGrid !== 'function' || typeof FB14_FIRE === 'undefined') return;
  const A = T7.atkW || (T7.atkW = { seen: 0, run: 0, best: 0, mx: 0 });
  // v264 (console 12-10 16:15: the page froze 7 s through Bowser's T6 Fire Breath - the T7 plan, fixed in fb2PBRow): a watch with a gap of
  // FB2_ATK_GAP_MS or more between its pictures may have missed the fire, so it never says "no Fire Breath" (fire is still read)
  if (!A.gap && FB2.atkGap && FB2.atkGap.pT === FB2.pT) { A.gap = FB2.atkGap.ms; slog('fb2T6AttackGap', { gapMs: A.gap, afterMs: FB2.atkGap.afterMs }); }
  const g = window.__fbVisTest ? window.__fbVisTest('game') : fbVisGrid(chgGame(), 32, 24); if (!g) return;
  let nf = 0; const n = g.length / 4; for (let i = 0; i < g.length; i += 4) { const R = g[i], G = g[i + 1], B = g[i + 2]; if (R > 190 && R - G > 90 && B < 90) nf++; }
  const fs = nf / n; A.seen++; A.mx = Math.max(A.mx, fs); A.run = fs >= FB14_FIRE.px ? A.run + 1 : 0; A.best = Math.max(A.best, A.run);
  let fire = null; if (A.best >= FB14_FIRE.run) fire = true; else if (A.seen >= FB14_FIRE.seen && A.mx < FB14_FIRE.none && !A.gap) fire = false;
  if (fire == null) return;
  T7.atkSeen = fire; let tot = 0, keep = 0;
  for (const o of T7.states) { tot += o.w; if ((o.a.atk === 'fire') === fire) keep += o.w; else o.w *= FB2_ATKW; }
  slog('fb2T6Attack', { fire, kept: tot ? +(keep / tot).toFixed(3) : 0, states: T7.states.length, afterMs: Math.round(t - FB2.pT), fireRun: A.best, fireMax: +A.mx.toFixed(3) }); fb2Truth('atk6');
  if (!(typeof seriesHold === 'function' && seriesHold('fb2')) && typeof makePlan === 'function') { if (st.plan && st.plan.prof === 'fb2' && st.plan.tPress - performance.now() > 1500) { cancelBeeps(); st.plan = null; } makePlan(); }
}
/* T6's (slamOk, clawOk, weight) from the HP after T5 (null: not read) */
/* v179 (emulator, the 11-27 T5 states at 10 HP, as the console's v136 note): Body Slam leaves 2 unguarded, 3 guarded; Claw 1 and
 * poisoned unguarded (he dies at T7's start whatever T6 does), 3 guarded; Fire Breath guarded leaves 1 (no poison). The runner
 * guards: 3 = Body Slam or Claw (Bowser's odds 1/4 each: half / half), 2 = Body Slam, 1 = Fire Breath (v156 read a 3 as a Body
 * Slam only, and its T6 "Claw" timing was a Fire Breath's: FB2_DNDELTA). [slam allowed on T6, claw allowed on T6, weight] */
/* v181: the hit's frame after T5's Do Nothing (emulator, c7000003's T5 guarded: Body Slam +82, Claw +77, Fire Breath +70 on Mario's HP;
 * FB2_T5HIT.lag: the first picture under 10 after that, calibrated live), weighed as N(dt; mean, sd) and held to [lo, 1 - lo] */
// calibrated live (e2e b7000002 v181: a guarded Fire Breath hit on +70, the page read 72.7): lag 2.7; held to 20 / 80 (one sample)
const FB2_T5HIT = { slam: 82, claw: 77, lag: 2.7, sd: 2.5, lo: 0.2, on: true };
function fb2T5HitW() { const H = FB2_T5HIT; if (!H.on || FB2HP5.dt == null) return null; const g = m => Math.exp(-0.5 * Math.pow((FB2HP5.dt - m - H.lag) / H.sd, 2));
  const a = g(H.slam), b = g(H.claw); if (!(a + b > 1e-6)) return null; return Math.min(1 - H.lo, Math.max(H.lo, a / (a + b))); }
function fb2T5Flags(hp) {
  if (hp === 3) { const w = fb2T5HitW(); return w == null ? [[false, true, 0.5], [true, false, 0.5]] : [[false, true, w], [true, false, 1 - w]]; }
  if (hp === 2) return null;     // v241: the runner always guards T5 (3 or 1 only); a 2 is a misread, as a 4
  if (hp === 1) return [[true, true, 1]];
  if (hp === 10) return [[true, true, 1]];
  return null;
}
function fb2Flags() { { const z = fb2Nbg(); if (z) return fb2NbgFlags(z); }     // v208
  if (fb2BackupOn() && FB2B.atk6) { const A = FB2B.atk6, out = []; for (const [a, w] of Object.entries(A)) if (w > 0) out.push([a !== 'slam', a !== 'claw', w]); if (out.length) return out; }     // v114: the backup T7: Bowser's T6 attack (the hit's) forbids that one
  const v = ($('s-fb2t5') || {}).value || 'any'; if (v === 'any' && FB2HP5.v != null && (FB2HP5.v !== 10 || FB2_T5_TRUST10)) { const f5 = fb2T5Flags(FB2HP5.v); if (f5) return f5; }     // v162: a 10 is not trusted     // v156
  return v === 'slam' ? [[false, true, 1]] : v === 'claw' ? [[true, false, 1]] : v === 'fire' ? [[true, true, 1]] : [[true, true, 1 / 3], [false, true, 1 / 3], [true, false, 1 / 3]]; }
/* ---- clock: confirm-relative logic frames from the Charge trigger (the picture of rays frame 3 = confirm + 16) ---- */
/* v72: on the console's frame time (consoleRate, as the Hallway tracker since v70; 33.427 ms until the shines measure it),
 * fixed for the fight at the trigger (FB2.rate, fb2Reset). v71 ran this clock on 33.367 ms (59.94 Hz): ~0.25 frame late at
 * the popup and ~0.9 at the T7 target A on a real N64. Emulator renders run at 33.367: tests set Settings > Console frame
 * time to that. */
const fb2Rate = () => (FB2 && FB2.rate) || (typeof chgRate === 'function' ? chgRate() : FRAME);
/* v257 (console 2026-12-07 16:01, Normal Boots Goombario phase 2 with the fp seed watch on screen: every lock was the true seed, yet the
 * page read every Goombario press 2.8-4.1 frames early and beeped 3-4 frames late against its own model, so the presses it scored "on
 * time" were late in the game: T7's Do Nothing on the beep (read +0.8) was +3.75 against the model's frame and drew the Star Rod, T4's
 * "early" press (-3.4) was on the model's frame and dodged). The cause is the clock's anchor: the trigger picture is taken as rays
 * frame 3 (confirm + 16), but on the console capture the burst crosses the trigger 3-4 frames later. True frames from the seeds (the
 * Super Charge's two sparkle creations, 22 draws each on confirm + 13 / + 16) and the input display (its A 3-4 frames before the game's
 * confirm): the trigger fired on confirm + 18.7 / 18.7 / 20.3 / 19.7 (T2 / T3 / T4 / T7) while the status bar hid on confirm + 3.4
 * every turn; the trigger came 15.3-16.4 frames after the bar hide on all 5 phase 2 locks of the 16:01 log and on the Ultra Boots T6
 * locks of 12-05 17:38 / 12-06 13:59 (15.5, 16.1) - the same capture lateness. The clock now anchors on the bar hide that armed the
 * trigger: frame 16 = that hide + FB2_HIDE16 frames (12.3, fitted to the four 16:01 presses: residual sd 0.8 frame), the offset
 * clamped to FB2_D0_LIM; no bar hide (replays, tests) or a gap off 9-21 frames: the trigger as before. window.__fb2NoHideAnchor: off.
 * Normal Boots Goombario only: re-scoring the 79 logged Ultra Boots T6 Do Nothing presses with a seen dodge / hit, the trigger's clock
 * told them apart (inside the planned window 60% dodged, outside 32%) and the bar-hide clock did not (29% / 57%) - unlike the 16:01
 * Goombario presses, checked frame by frame on the true seeds. The Ultra Boots T6 / T7 clock stays on the trigger until a seed-watch
 * run checks it (window.__fb2HideAnchorAll: on there too). */
const FB2_HIDE16 = 12.3, FB2_D0_LIM = [-1, 6];
/* v258 (console 2026-12-07 17:09, Ultra Boots phase 2 with the fp seed watch on screen, Bowser at 80 HP): the T6 lock was the true seed
 * (cb984ebb, the first sparkle creation's seed), and the true T6 Do Nothing frame comes straight from the stream: the AI's 4 draws start on
 * the seed that begins frame 224 of the true state, so P = 211; the page read 209.93 (planned 210). The true T7 target A is d = 598 (the
 * first hit's 11 draws on d + 45 start on the step that begins frame 643; the idle model matches the watch frame for frame from the T6 test
 * to there); the page read 595.53 (planned 597, the 2-frame window 597-598, 6 hits). The four coin shines seen in T6-T7 (pic - 4.8) sit
 * 0.13 / 1.32 / 0.94 / 0.36 frames before the true coin draws. So the trigger's clock runs ~1 frame late on Ultra Boots (reads early, beeps
 * late), not the Goombario capture's 3-4; the bar-hide anchor would move it 1.67 here (the trigger came 13.97 frames after the hide) but
 * 3.2-3.8 on the older Ultra Boots logs (15.5-16.1), where the 80 logged T6 outcomes reject it. Ultra Boots T6 / T7 take a fixed
 * FB2_UB_D0 = 1 frame (re-scoring those 80 outcomes: in-window dodges 60% -> 62% at +1, 66% at +1.5; -1 drops to 46%). Live only (a
 * trigger with its bar hide; replays and tests as before). window.__fb2UbD0 sets it (0 = the v257 clock). */
const FB2_UB_D0 = 1;
const fb2D0 = () => {
  const T = typeof CHG !== 'undefined' && CHG.trig; if (!T || T.hideT == null || (typeof window !== 'undefined' && window.__fb2NoHideAnchor)) return 0;
  if (!(typeof window !== 'undefined' && window.__fb2HideAnchorAll) && !fb2Nbg()) return typeof window !== 'undefined' && window.__fb2UbD0 != null ? +window.__fb2UbD0 : FB2_UB_D0;     // NBG only (see FB2_HIDE16's note: the Ultra Boots T6 logs do not support it); Ultra Boots: FB2_UB_D0
  const g = (T.t - T.hideT) / fb2Rate(); if (!(g >= 9 && g <= 21)) return 0;
  return Math.min(FB2_D0_LIM[1], Math.max(FB2_D0_LIM[0], g - FB2_HIDE16));
};
/* v264 (console 12-10 16:15 T7: 4 bounces on a press the video puts at 984.46 - the page read 985.96 off a close seen 50 ms late across a 167 ms
 * gap - on the 2-frame window 983-984; the T6 capture replayed, the states that give 6+ on both 983 and 984 give 4 on 985 (all) and 986 (86%)):
 * the Ultra Boots Power Bounce lands later in the game than the page's clock says. v258's seed-watch fight measured it exactly (T7 true d 598,
 * read 595.53 + FB2_UB_D0 = 596.53: +1.47), 12-09 17:26's capped T7 (read 896.18 on 895-896, 4 bounces) fits 897 / 898, and this one 985 /
 * 986: the T7 / backup T8 target A is planned and read FB2_UB_PB frames later on the page's clock (its beeps that much sooner, the read that
 * much later), on top of FB2_UB_D0, which T6's Do Nothing (exact on the 17:09 seed watch) keeps alone. Ultra Boots, live (a trigger with its
 * bar hide, as FB2_UB_D0), not under an override (__fb2Override). window.__fb2UbPb sets it (0 = v263).
 * v269 (console 12-12 15:43, a second seed-watch fight: T6 exact (true P 258, read 257.81 with FB2_UB_D0), T7 true d 808 against a read of
 * 810.45 with this frame = 809.45 without it: -1.45, the other side of v258's +1.47; the true state gives 5 on 808, 6 on 809 / 810, so the
 * beeps one frame sooner put the press on the 5): back to 0. The eight logged T7s weigh k = -1 (no frame) over k = 0 (this frame)
 * (test_t7_cases.js); the offset moves +-1.5 frames from fight to fight, around 0. */
const FB2_UB_PB = 0;
const fb2PbD = () => { const T = typeof CHG !== 'undefined' && CHG.trig; if (!T || T.hideT == null || fb2Nbg() || fb2Ovr()) return 0; return typeof window !== 'undefined' && window.__fb2UbPb != null ? +window.__fb2UbPb : FB2_UB_PB; };
const fb2Pic = t => 16 + fb2D0() + (t - CHG.trig.t) / fb2Rate();                  // logic frame shown by a picture at time t (lag 0)
// the press for logic frame k: as Time Out's (zwPlan: 4.7 frames before the picture of that frame, minus the capture
// delay, plus the runner's offset)
const fb2PressT = k => CHG.trig.t + (k - fb2D0() - 13 - 4.7 + num('off')) * fb2Rate() - num('vlag');
/* v120 (console 18:47, the backup T7's Charge: 6.7 s to lock, then no edge): the backup T7 Charge was searched on the T6
 * candidates (the Peach Beam carry, FB14.t6), which held no T7 seed. Between the T6 and T7 Charges the RNG runs 56.9 steps a
 * second plus 99-117 (3 console pairs, Nov 17-19: 1329 / 21.29 s, 1345 / 21.90 s, 1344 / 21.67 s; the v119 gap rule, its
 * 98-138 family): the T6 lock's seed and trigger are kept, and the backup T7 searches FB2_T7_OFF steps around that first. */
const FB2_T7_OFF = [40, 180], FB2_T7_SEC = [8, 60], FB2_T7_FIT = [655, 31.9], FB2_T7_FITPAD = 80;
var FB2_T6 = null;
function fb2T7CandsFrom(seed, sec) {
  if (!(sec >= FB2_T7_SEC[0] && sec <= FB2_T7_SEC[1])) return null;
  // v157 (console 11-26 10:13: the backup T7 seed 1451 steps after T6's at 24.92 s, under the window's 1458): 21 console T6 -> T7 pairs
  // (Nov 20-26) fit 655 + 31.9 s within +-9.4 (the RNG runs slower in a longer wait); the fit +-FB2_T7_FITPAD, with the old window
  const f = FB2_T7_FIT[0] + FB2_T7_FIT[1] * sec;
  const lo = Math.max(1, Math.min(Math.round(f - FB2_T7_FITPAD), Math.round(FBH_RATE * sec + FB2_T7_OFF[0]))), hi = Math.max(Math.round(f + FB2_T7_FITPAD), Math.round(FBH_RATE * sec + FB2_T7_OFF[1])), out = [];
  let x = seed >>> 0; for (let i = 0; i < lo; i++) x = fbAdv(x);
  for (let n = lo; n <= hi; n++) { out.push(x >>> 0); x = fbAdv(x); }
  return out;
}
function fb2T7Cands() {
  if (!FB2_T6 || !CHG.trig) return null;
  const sec = (CHG.trig.t - FB2_T6.t) / 1000, out = fb2T7CandsFrom(FB2_T6.seed, sec);
  slog('fb2T7Cands', { from: (FB2_T6.seed >>> 0).toString(16).padStart(8, '0'), sec: +sec.toFixed(2), cands: out ? out.length : 0 });
  return out;
}
/* the lock: hypotheses from the worker's (pattern, q) pairs */
function fb2Lock(res) {
  if (typeof FB2SJ !== 'undefined') fb2SetPSync();     // v338: a sliced confirm's states first
  if (FB2PJ.job && !FB2PJ.busy && FB2PJ.now == null) fb2Sync();     // v327: a pending plan job first
  const P = fb2Patterns(5), hy = res.fb2 && res.fb2.hyps; if (!hy || !hy.pairs.length) { FB2.why = 'no hypotheses'; fb2Show(); return; }
  const seen = new Map(), H = [];
  for (const [p, q, sc, s48, nc48] of hy.pairs) for (const ph of P.list[p].ph) {
    const key = s48 + ':' + nc48 + ':' + ph[0] + ':' + ph[1]; if (seen.has(key)) continue;
    const h = { s: s48 >>> 0, nc: nc48 + 13, ph, w: (ph[0] - ph[1]) % 10 === 0 ? 1 : FB2_PH5_W }; seen.set(key, h); H.push(h);
  }
  const wsum = H.reduce((a, h) => a + h.w, 0); H.forEach(h => { h.w /= wsum; });
  const Hk = H.length > FB2_MAXH ? H.filter((h, i) => i % Math.ceil(H.length / FB2_MAXH) === 0) : H;   // too many: an even sample
  { const ws = Hk.reduce((a, h) => a + h.w, 0); Hk.forEach(h => { h.w /= ws; }); }
  FB2.d14 = (typeof FB14 !== 'undefined' && FB14.t0 != null && typeof CHG !== 'undefined' && CHG.trig && typeof fbPic === 'function') ? Math.round(fbPic(CHG.trig.t) - 16) : null;     // v182 (diagnostic): this clock's frame 0 on fb14's, for fb2Truth
  Object.assign(FB2, { on: true, hyps: Hk, pairs: hy.pairs.length, best: hy.best, kObs: null, plan: null, plans: [], t7: null, taps: [], vis: [], visFrom: null, tLock: performance.now() });
  if (!fb2BackupOn() && res.top && res.top[0] && typeof CHG !== 'undefined' && CHG.trig) FB2_T6 = { seed: res.top[0].seed >>> 0, t: CHG.trig.t };
  fb2Truth('lock6');     // v120: the backup T7's search starts from it
  slog('fb2Lock', { pairs: hy.pairs.length, hyps: H.length, states: new Set(H.map(h => h.s + ':' + h.nc)).size, kSeen: FB2.kSeen, d0: +fb2D0().toFixed(2) });     // v257: d0, the clock's offset from the trigger (fb2D0)
  // v97: the lever is Lakilester's Do Nothing (the popup A plays no part): a confirm seen before the lock is applied now
  if (fb2NbgPopup(fb2Nbg())) { if (FB2.kSeen != null && FB2.kSeen >= 0) { FB2.plan = { none: 'the lock came after the popup closed' }; fb2NbgSeenK(FB2.kSeen, FB2.kHow, FB2.kFrom); } else fb2PlanK(); return; }     // v224: Goombario KO'd, the popup A
  if (FB2.boxPend) { const b = FB2.boxPend; FB2.boxPend = null; if (fb2BoxMode(fb2Nbg()) && (typeof routeStep === 'undefined' || routeStep === b.step)) { slog('fb2BoxPendOpen', { c: +b.c.toFixed(2) }); fb2BoxOpen(b.t, b.c); return; } }     // v255
  if (fb2LateLock()) return;
  if (FB2.pObs != null) { FB2.plan = { none: 'the lock came after the Do Nothing confirm' }; fb2SetP(FB2.pObs); } else fb2PlanJob();     // v327: in slices
}
/* v234 (console 12-03 19:30, Normal Boots phase 2 T4 after the Life Shroom: Goombario's confirm came 1 s into the Super Charge read, the
 * route went on to T5 (its states carried from T4's), and the read finished after it): a lock whose turn the route has left applies that
 * turn's confirm (FB2.lateC) as that turn, so the next turn's carry has its states */
function fb2LateLock() {
  const L = FB2.lateC; FB2.lateC = null;
  if (!L || !CHG.trig || L.trigT !== CHG.trig.t || L.step === routeStep) return false;
  const z0 = RT()[L.step], z1 = RT()[routeStep]; if (!z0 || !z0.nbg) return false;
  slog('fb2LateLock', { c: +L.c.toFixed(2), from: L.step, now: routeStep, nbg: z0.nbg, carry: !!(z1 && z1.nbgCarry) });
  FB2.plan = { none: 'the lock came after this turn' }; const box0 = FB2.box; FB2.box = { gch: true };     // (no box A, no Goombario rays read: that turn is over)
  try { fb2SetP(L.c, z0); } finally { FB2.box = box0 || null; }
  if (z1 && z1.nbgCarry && z1.turn === 'fb2_k') fb2NbgEnter(L.step, routeStep);     // the carry step entered with no states: entered again with these
  fb2Show(); return true;
}
/* ---- v97: the T6 lever, Lakilester's Do Nothing (fb2_route/t6dn_log.py) ----
 * The press is read as T2-T4's Do Nothing (fb14_live.js): the Strategies box closing, FB14_VAN.S minus v94's +3.4
 * (fb14Van('S')), the beeps moved by the learned per-lever correction (fb14Bias, the same store: the same lever and
 * runner), the confirm carried on FB14_SHIFTS_S. Game frame = clock frame - console lag (FB2_LAGS), as the popup was. */
const fb2Bias = () => (typeof fb14Bias === 'function' ? fb14Bias() : 0);
/* v240 (the runner's T6 Close Calls: plans 70%, 47% came off over 74 Ultra T6 presses; at the press the page's own odds were 58%):
 * T6's plans spread the press over PRESS_ERR (+-1 frame, sd ~0.7) while the runner's Do Nothing presses spread sd ~1.15 (12-04 logs:
 * 62% within a frame); T1-T4 plan on pressDist(), the measured spread. The Close Call's runs are short (30% a frame), so the narrow
 * spread overrated 1-2 frame windows and picked them over wider runs. Now the Do Nothing lever's own presses (leverList('fb14'),
 * T2-T4 and T6, after the learned correction) set the spread (sd 0.7-3, -4..+4 as pressDist); under FB2_PRESS_MINN presses,
 * pressDist() (a fresh page: PRESS_ERR). */
const FB2_PRESS_MINN = 4;
function fb2PressErr() {
  const L = typeof leverList === 'function' ? leverList('fb14') : [];
  if (L.length < FB2_PRESS_MINN) return typeof pressDist === 'function' ? pressDist() : PRESS_ERR;
  const b = fb2Bias(), sd = Math.min(3, Math.max(0.7, Math.sqrt(L.reduce((a, x) => a + (x + b) * (x + b), 0) / L.length))), out = []; let t = 0;
  for (let d = -4; d <= 4; d++) { const w = Math.exp(-d * d / (2 * sd * sd)); out.push([d, w]); t += w; }
  return out.map(([d, w]) => [d, w / t]);
}
const fb2PressSd = PE => Math.sqrt(PE.reduce((a, [d, q]) => a + q * d * d, 0));
const fb2DnPressT = k => fb2PressT(k) + fb2Bias() * fb2Rate();
const FB2_NOATK = { starrod: 'his Star Rod power-up', recover: 'his heal' }, FB2_NOATK_MIN = 0.5;
/* v237: the share of moves that are no attack (nothing to dodge) over the plan window; a phrase when they are the most of it */
function fb2NoAtkNote(atkW) {
  let tot = 0, na = 0, top = null; for (const k in atkW) { tot += atkW[k]; if (FB2_NOATK[k]) { na += atkW[k]; if (!top || atkW[k] > atkW[top]) top = k; } }
  if (!tot || na / tot < FB2_NOATK_MIN) return null;
  return 'Bowser mostly does not attack this turn (' + FB2_NOATK[top] + ' ' + Math.round(100 * atkW[top] / tot) + '%' + (na - atkW[top] > 0.005 * tot ? ', no attack ' + Math.round(100 * na / tot) + '% in all' : '') + ')';
}
/* the run of working frames (tab, frame first + i) that holds k; w0 if k's frame does not work */
function fb2TabRun(tab, first, k, w0) {
  const i = k - first; if (!tab[i]) return w0; let lo = i, hi = i; while (lo > 0 && tab[lo - 1]) lo--; while (hi < tab.length - 1 && tab[hi + 1]) hi++;
  return { start: first + lo, end: first + hi, length: hi - lo + 1 };
}
/* v327 (console 12-19 08:55: the T6 Do Nothing confirm's T7 states, fb2SetP, a 210 ms task: 2222 seeds x 18 confirm frames x 3 flags, each
 * Bowser's turn): Bowser's turn for a seed and a Do Nothing frame P (fb2AIAll on the seed stepped from its first frame to P + 13) is the
 * same whichever lag and read shift give that P, so it is kept (FB2AI, per seed) and made ahead for the frames around the plan's k
 * (fb2AIFill, in slices while the runner waits for the beeps); fb2SetP takes those and makes the rest itself. The same states. */
const FB2AI = { hy: null, F: null, m: new Map(), fill: null }, FB2_AI_FILL = [-7, 6], FB2_AI_MS = 8;
function fb2AIC(h, Fk) {
  if (FB2AI.hy !== FB2.hyps || FB2AI.F !== Fk) { FB2AI.hy = FB2.hyps; FB2AI.F = Fk; FB2AI.m = new Map(); }
  const f0 = h.f0 || 61, hk = h.s + ':' + h.nc + ':' + h.ph[0] + ':' + h.ph[1] + ':' + f0; let C = FB2AI.m.get(hk);
  if (!C) { C = { f0, S: { s: h.s, nc: h.nc, coins: [] }, pos: f0, r: new Map() }; FB2AI.m.set(hk, C); } return C;
}
// fb2SetP's attacks on frame P (S stepped with its coins from f0; C.pos where it is)
function fb2AIAt(C, h, P, F) {
  let r = C.r.get(P); if (r) return r; const E = P + FB2_DNAI;
  if (C.pos > E) { C.S = { s: h.s, nc: h.nc, coins: [] }; C.pos = C.f0; }
  fb2Idle(C.S, C.pos, E, h.ph); C.pos = Math.max(C.pos, E);
  r = fb2AIAll(C.S, E, h.ph, F, true); C.r.set(P, r); return r;
}
function fb2AIFill(k) {
  if (window.__fb2AIFillOff || typeof chgYield !== 'function' || !FB2.hyps || fb2Nbg() || fb2BackupOn()) return;
  const F = fb2Flags(), Fk = JSON.stringify(F), H = FB2.hyps, J = FB2AI.fill = { k, H, Fk, i: 0, t0: performance.now(), ms: 0 };
  const step = () => { if (FB2AI.fill !== J) return; if (FB2.hyps !== H || FB2.pObs != null || !FB2.plan || FB2.plan.k !== k) { FB2AI.fill = null; return; }
    const t = performance.now();
    while (J.i < H.length && performance.now() - t < FB2_AI_MS) { const h = H[J.i++]; if ((h.f0 || 61) > k + FB2_AI_FILL[0] + FB2_DNAI) continue; const C = fb2AIC(h, Fk); for (let P = k + FB2_AI_FILL[0]; P <= k + FB2_AI_FILL[1]; P++) fb2AIAt(C, h, P, F); }
    J.ms += performance.now() - t; if (J.i < H.length) chgYield(step); else { FB2AI.fill = null; slog('fb2AIFill', { k, hyps: H.length, frames: FB2_AI_FILL[1] - FB2_AI_FILL[0] + 1, ms: Math.round(J.ms), wall: Math.round(performance.now() - J.t0) }); } };
  chgYield(step);
}
/* v327 (console 12-19 08:55: T6's lock and its first plan one task, on the replay 270-380 ms - each of 400 sampled seeds x 3 flags x ~220
 * frames runs Bowser's turn): the rows (fb2PlanP's lucky table per seed and flag) as a generator - one stepped state for every flag (the flags
 * only choose the attack), the attacks by fb2AIAll: the same rows in the same order - and the lock's plan as a job (fb2PlanJob): fb2PlanP's
 * frames from the time the lock came, the rows in slices (FB2_PJ_MS, chgYield between), then fb2PlanP again on that time with them: the plan
 * the one task made. A confirm, a bolt read, another lock or plan meanwhile finishes it first (fb2Sync). window.__fb2PlanSync: one task */
const FB2PJ = { now: null, collect: false, need: null, rows: null, job: null }, FB2_PJ_MS = 12;
const fbGenRun2 = g => { let r; do { r = g.next(); } while (!r.done); return r.value; };
function fb2RowsKey(H, F, P0, P1, b7) { return [JSON.stringify(F), P0, P1, !!b7, H.length].join('|'); }
function* fb2RowsGen(H, F, P0, P1, b7) {
  const rows = []; let n = 0;
  for (const h of H) {
    const Ls = F.map(() => new Uint8Array(P1 - P0 + 1)), S = { s: h.s, nc: h.nc }; fb2Idle(S, 61, P0 + FB2_DNAI, h.ph);
    for (let P = P0; P <= P1; P++) { const rs = b7 ? F.map(([so, co]) => fb2AI7(S, P + FB2_DNAI, h.ph, so, co)) : fb2AIAll(S, P + FB2_DNAI, h.ph, F, true); for (let i = 0; i < F.length; i++) Ls[i][P - P0] = (b7 ? rs[i].ok7 : rs[i].lucky) ? 1 : 0; fb2Frame1(S, P + FB2_DNAI, h.ph); }
    F.forEach(([so, co, wf], i) => rows.push({ h, w: h.w * wf, L: Ls[i] }));
    if ((++n & 7) === 0) yield;
  }
  return rows;
}
function fb2PlanJob(nowArg) {     // nowArg (tests): the time the plan is made on
  if (window.__fb2PlanSync || typeof chgYield !== 'function') return fb2PlanP();
  if (nowArg == null && fb2Nbg() && !window.__fb2NbgPlanSync) return fb2NbgPlanJob();     // v330: the Normal Boots Goombario plans' own job
  fb2Sync(); const now = nowArg != null ? nowArg : performance.now(); let r;
  FB2PJ.now = now; FB2PJ.collect = true; FB2PJ.need = null; FB2PJ.rows = null;
  try { r = fb2PlanP(); } finally { FB2PJ.collect = false; FB2PJ.now = null; }
  if (r !== 'pending' || !FB2PJ.need) return r;
  const N = FB2PJ.need, J = FB2PJ.job = { now, N, g: fb2RowsGen(N.H, N.F, N.P0, N.P1, N.b7), hyps: FB2.hyps, t0: now, cbs: [] }; FB2PJ.need = null;
  const step = () => { if (FB2PJ.job !== J) return; const t = performance.now(); let x; do { x = J.g.next(); } while (!x.done && performance.now() - t < FB2_PJ_MS); if (x.done) { J.rows = x.value; fb2PlanJobEnd(J); } else chgYield(step); };
  chgYield(step); return 'pending';
}
function fb2PlanJobEnd(J) {
  if (FB2PJ.job !== J) return; FB2PJ.job = null;
  if (!J.rows) J.rows = fbGenRun2(J.g);
  if (FB2.hyps !== J.hyps || !FB2.on) { slog('fb2PlanJobStale', {}); for (const cb of J.cbs) cb(); return; }
  FB2PJ.rows = { key: J.N.key, rows: J.rows, H: J.N.H }; FB2PJ.now = J.now;
  try { fb2PlanP(); } finally { FB2PJ.now = null; FB2PJ.rows = null; }
  slog('fb2PlanJob', { rows: J.rows.length, wall: Math.round(performance.now() - J.t0) });
  for (const cb of J.cbs) cb();
}
function fb2AfterPlan(cb) { const J = FB2PJ.job; if (J) J.cbs.push(cb); else cb(); }     // (the replays: done once the lock's plan is in)
// a pending plan job finished now (before anything that reads or moves the T6 states, the plan, or the T7 states)
function fb2Sync() { if (FB2PJ.job && !FB2PJ.busy) { const J = FB2PJ.job; FB2PJ.busy = true;
  try { if (J.nbg) { FB2PJ.job = null; if (FB2.on && FB2.hyps === J.hyps) fb2PlanP(); slog('fb2NbgPlanJob', { why: 'sync', passes: J.passes, slices: J.slices, wall: Math.round(performance.now() - J.t0) }); for (const cb of J.cbs) cb(); }     // v330: the rest of the Normal Boots plan's rows at once
    else fb2PlanJobEnd(J); } finally { FB2PJ.busy = false; } } }
/* v330: a Normal Boots plan job a press has made moot (the lever was pressed before its plan came) */
function fb2NbgPlanDrop(why) { const J = FB2PJ.job; if (!J || !J.nbg || FB2PJ.busy) return; FB2PJ.job = null; slog('fb2NbgPlanJob', { why, passes: J.passes, slices: J.slices, wall: Math.round(performance.now() - J.t0) }); for (const cb of J.cbs) cb(); }
function fb2PlanP(kAt) {      // kAt (tests): plan as if the earliest beepable frame were kAt, no beeps
  if (FB2PJ.job && !FB2PJ.busy && FB2PJ.now == null) fb2Sync();     // v327: a pending plan job first
  if (kAt == null && typeof seriesHold === 'function' && seriesHold('fb2')) return st.plan;      // v106: a begun series plays out
  // an outside planner that only wants the Power Bounce (window.__fb2Override.noDn()) gets no Do Nothing beeps: the turn is
  // still read (the confirm's frame carries the state through Bowser's attack), just not timed for the runner
  { const O = fb2Ovr(); if (kAt == null && O && O.active() && O.noDn && O.noDn()) { if (!(FB2.plan && FB2.plan.none === 'outside')) { FB2.plan = { none: 'outside', lever: 'nothing' }; cancelBeeps(); if (st.plan && st.plan.prof === 'fb2') st.plan = null; slog('fb2DnOutside', {}); } return true; } }
  const t0 = performance.now(), H = fb2TopHyps(), b7 = fb2BackupOn(), F = fb2Flags(), now = FB2PJ.now != null ? FB2PJ.now : performance.now(), bias = fb2Bias();     // v327: a plan finished by its job keeps the time it began on (fb2PlanJob)
  // v156: Close Call only works with Mario in Danger: at 10 HP after T5 (Bowser's T5 attack missed, or a KO the Life Shroom revived)
  // no T6 Do Nothing frame can dodge: no beep, the backup ending to come
  // v162 (console 11-26 11:07: the read stayed on 10 - Mario was at 3 after a guarded Body Slam - and this said "no Danger"; the runner's
  // Close Call worked unbeeped): a 10 is not trusted (a missed change reads the same); off unless FB2_T5_TRUST10
  if (!b7 && FB2HP5.v === 10 && FB2_T5_TRUST10) { const nl = { none: 'no Danger', lever: 'nothing' }; if (kAt != null) return nl; if (FB2.plan && FB2.plan.none === 'no Danger') return true;
    FB2.plan = nl; cancelBeeps(); if (st.plan && st.plan.prof === 'fb2') st.plan = null; slog('fb2NoEdge', { why: 'Mario at 10 HP after T5: no Danger, no Close Call' });
    st.msg = 'T6: Mario is at 10 HP (no Danger), so Close Call cannot make Bowser miss on any frame. Do Nothing whenever you like; the backup ending (T7 Charge, Do Nothing on its beep) follows.'; fb2Show(); if (typeof render === 'function') render(); return true; }
  // v102 (console log fb0449 T6: planned 1.6 s ahead, its 3 beeps 300 ms apart: "the beeps seemed to glitch by speeding up"): the
  // T6 countdown is the runner's own (Settings: Beeps, Beep spacing, Lead time; playBeeps, earliestPress), never squeezed: the
  // first frame is the first whose press time leaves the whole countdown ahead, as T1-T4 and T7
  const probe = !!(FB2PJ.probe && FB2PJ.nbg);     // v330: fb2NbgPlanJob asking which rows a plan a little later will need (no plan made, nothing shown or logged)
  let kFirst = kAt; if (kAt == null) { kFirst = Math.max(FB2_PMIN, Math.ceil(fb2Pic(now + num('vlag')))); const nA = probe ? now + FB2_NBG_PJ_EST_MS : now, eP = typeof earliestPressShow === 'function' ? earliestPressShow(nA, planShown(now)) : earliestPress(nA); for (let i = 0; i < 900 && fb2DnPressT(kFirst) < eP; i++) kFirst++; }     // v325: a new plan (none on screen) TL_LEAD_MS to its first beep
  { const km = kAt == null ? fb2ItemKMin() : null; if (km != null) kFirst = Math.max(kFirst, km); }     // v257: no Do Nothing before Goombario's menu is up
  // v260 (console 12-09 14:45 Ultra Boots T6, 14:52 Normal Boots T5 / T6 / T8: the plan 5 s ahead, its frames from kFirst - 1 only - a beep
  // lead past now - so the strip stayed empty until the window was 1.5 s off): the frames from just before now are worked out too (shown,
  // never beeped; not before the states' own start or Goombario's menu)
  const Pd = kAt != null || window.__noStripPast ? null : Math.max(FB2_PMIN, Math.floor(fb2Pic(now)) - FB2_T7_PAST, ...H.map(h => (h.f0 || 61) + 1), fb2ItemKMin() != null ? fb2ItemKMin() : -1e9);
  const W = Math.max(10, Math.round(Math.max(1, num('zwwin')) * 1000 / fb2Rate())), KL = kAt == null && !window.__noKeyLater ? Math.round(FB2_KEY_S * 1000 / fb2Rate()) : 0, P0 = Pd != null ? Math.min(kFirst - 4, Pd) : kFirst - 4, P1 = kFirst + W + KL + 4, rows = [];
  const zN = fb2Nbg();     // v208: the Normal Boots Goombario route (Goombario's lever, Bowser's AI by the turn's vars)
  const BX = fb2BoxMode(zN) ? FB2.box : null;
  // v214, Press A: before his Charge confirm no beep (confirm it whenever); after it, the box A over the box's frames
  if (fb2BoxMode(zN) && !BX) { const nl = { none: 'confirm Goombario\'s Charge first', box: 'wait', lever: 'boxA' }; if (kAt != null) return nl; FB2.plan = nl; cancelBeeps(); if (st.plan && st.plan.prof === 'fb2') st.plan = null;
    st.msg = 'T' + zN.nbg + ': locked. Confirm Goombario\'s Charge whenever you like; then press A on the last beep to close his box (' + (fb2NbgDz(zN) ? 'Close Call' : fb2Txt().goal) + ').'; fb2Show(); if (typeof render === 'function') render(); return nl; }
  if (BX && BX.prep && kAt == null) return null;     // its runs are being made (fb2BoxPrep plans when done)
  if (BX) { const Gs = BX.combos.map(x => x.P), K = NBG.K; kFirst = Math.max(kFirst, Math.min(...Gs) + K.boxLo - 1);
    const W2 = Math.max(...Gs) + K.boxHi + 1 - kFirst; if (W2 < 1) { const nl = { none: 'his box closed by itself', box: 'late', lever: 'boxA' }; if (kAt != null) return nl; FB2.plan = nl; cancelBeeps(); return nl; }
    const HB = fb2TopHypsN(FB2_BOX_HMAX), Q0 = kFirst - 4, Q1 = Math.max(...Gs) + K.boxHi + 6;
    for (const { h, w } of HB) for (const cb of BX.combos) { const Ls = fb2BoxLucky(h, cb.P, Q0, Q1, F, zN);
      F.forEach(([so, co, wf], i) => rows.push({ h, w: w * cb.w * wf, L: Ls[i], lags: [[cb.l, 1]], off: Q0 })); }
    const luckB = (row, P) => row.L[Math.max(0, Math.min(row.L.length - 1, P - row.off))], totB = rows.reduce((a, r) => a + r.w, 0);
    const PEb = fb2PressErr();
    const pccB = k => { let v = 0; for (const r of rows) for (const [l, wl] of r.lags) for (const [d, q] of PEb) v += r.w * wl * q * luckB(r, k + d - l); return v / totB; };
    const ppkB = k => { let v = 0; for (const r of rows) for (const [l, wl] of r.lags) v += r.w * wl * luckB(r, k - l); return v / totB; };
    const kLast = Math.max(...Gs) + K.boxHi, a = kFirst - 1, bb = kLast + 1, sh = []; for (let k = a; k <= bb; k++) sh.push(k >= kFirst && k <= kLast ? ppkB(k) : 0);
    let pk = ppPick(sh, null, a, bb, kFirst, kLast - kFirst, pccB, 'safe3'); let k = pk.target; if (k == null || !(k >= kFirst)) { k = kFirst; for (let x = kFirst; x <= kLast; x++) if (pccB(x) > pccB(k)) k = x; }
    const blindB = ppkB(Math.max(...Gs) + K.boxNone + 2);      // no A: the box runs out
    const pl = { k, p: pccB(k), pp: ppkB(k), win: pk.ok ? pk.run.length : 0, blind: blindB, kFirst, W: kLast - kFirst, bias: +bias.toFixed(2), lever: 'boxA', box: true, ms: Math.round(performance.now() - t0), states: rows.length };
    pl.tPress = fb2DnPressT(k);
    if (!(pl.pp >= fb2Edge(fb2Txt().b) && pl.p > fb2Txt().b)) { const nl = { none: 'no box A frame gives the Close Call for enough of the states (best ' + Math.round(100 * (pl.pp || 0)) + '% with a perfect press): close his box whenever', edge: true, box: true, blind: blindB, kFirst, pp: pl.pp, p: pl.p, lever: 'boxA' }; if (kAt != null) return nl; cancelBeeps(); FB2.plan = nl; if (st.plan && st.plan.prof === 'fb2') st.plan = null; slog('fb2PlanP', nl); st.msg = 'No edge: ' + nl.none + '.'; fb2Show(); if (typeof render === 'function') render(); return nl; }
    if (kAt != null) return pl;
    cancelBeeps(); playBeeps(pl.tPress); FB2.plan = pl; FB2.plans = (FB2.plans || []).concat([Object.assign({ tMade: now }, pl)]); slog('fb2PlanP', pl);
    // v237 (console 12-04 17:11 T3, out of Danger: every frame 246-261 worked but the window drawn was ppPick's 6 frames 253-258; the A on 252.79
    // was shown outside it, though it worked): the window drawn is the whole run of working frames around the target
    const r6 = fb2Rate(), tabB = sh.map(v => v >= Math.min(0.5, 0.8 * Math.max(...sh))), w6 = fb2TabRun(tabB, a, k, pk.ok ? pk.run : { start: k, end: k, length: 1 });
    st.msg = null; st.plan = { tMade: now, w: { start: w6.start, end: w6.end, length: w6.length }, target: k, tPress: pl.tPress, tLast: pl.tPress - (k - 0.5 + num('off')) * r6, rate: r6, carried: true, early: true, from: kFirst, to: kLast, first: a, prof: 'fb2', tab: tabB, tab4: null, chance: sh, beeps: nBeeps(), mix: { p: pl.p, pp: pl.pp, win: pl.win, blind: pl.blind, zw: true, groups: rows.length } };
    fb2Show(); if (typeof render === 'function') render(); return pl; }
  const atkW = {};     // v237: his move over the window's frames (weight), for the no-plan message
  // v330 (console 12-17 17:16 T4: the Headbonk plan's rows took 555 ms in one task, and its "No edge" left frames 20-40% likely - 12-25x blind -
  // unbeeped while the runner waited 23 s on Goombario's target screen): the rows are made in slices first (fb2NbgPlanJob: FB2PJ.collect asks
  // for the frames not in fb2NbgLucky's cache), and a plan with no edge takes the likeliest frame that has one, in the window or, these menus
  // having no time limit, up to FB2_NBG_FAR_S further on (the long shot, fb2NbgLongShot)
  const HN = zN ? ((zN.nbgMove === 'charge' || zN.nbgMove === 'headbonk') ? fb2TopHypsN(FB2_NBG_HMAX).map(x => Object.assign({}, x.h, { w: x.w, _h: x.h })) : H) : null;
  if (zN && FB2PJ.collect && FB2PJ.nbg && !fb2NbgHas(HN, F, zN, P0, P1)) { FB2PJ.need = { HN, F, zN, P0, P1: P1 + FB2_NBG_PJ_PAD }; return 'pending'; }
  let PX = P1;     // the rows' last frame (P1; past it the long shot's further frames)
  const MEMO = zN && !window.__fb2NbgNoMemo ? { c: new Map(), p: new Map() } : null;     // v330: each frame's shares once a plan (the long shot looks at every frame)
  const nbgSt = [];     // (per state: its run and rows so far; the long shot's further frames go on from them)
  const nbgRows = PL => { if (MEMO) { MEMO.c.clear(); MEMO.p.clear(); } const kx = fb2NbgKx(zN), from = nbgSt.length ? PX + 1 : P0;
    if (!nbgSt.length) for (const h0 of HN) { const h = h0._h || h0, S = { s: h.s, nc: h.nc }; fb2Idle(S, h.f0 || 61, P0, h.ph); nbgSt.push({ h0, h, S, Ls: F.map(() => new Uint8Array(PL - P0 + 1)) }); }
    else for (const X of nbgSt) X.Ls = X.Ls.map(L => { const M = new Uint8Array(PL - P0 + 1); M.set(L); return M; });
    for (const X of nbgSt) { const { h0, h, S, Ls } = X;
      for (let P = from; P <= PL; P++) { const r = fb2NbgLucky(h, S, P, F, zN, kx); for (let i = 0; i < F.length; i++) { Ls[i][P - P0] = r[i]; if (P >= kFirst && P <= kFirst + W && r.atk) { const k = r.atk[i] || 'none'; atkW[k] = (atkW[k] || 0) + h0.w * F[i][2]; } } fb2Frame1(S, P, h.ph); } }
    PX = PL; rows.length = 0;
    for (const { h0, h, Ls } of nbgSt) F.forEach(([so, co, wf], i) => rows.push({ h: h0, w: h0.w * wf, L: Ls[i], lags: h.lag != null ? [[h.lag, 1]] : null })); };     // v208: T5's carried states keep their own lag
  if (zN) nbgRows(P1);
  if (!zN) { const key = fb2RowsKey(H, F, P0, P1, b7), R = FB2PJ.rows && FB2PJ.rows.key === key && FB2PJ.rows.H === H ? FB2PJ.rows : null;
    if (!R && FB2PJ.collect) { FB2PJ.need = { H, F, P0, P1, b7, key }; return 'pending'; }     // (fb2PlanJob: the rows first, in slices; nothing done here yet)
    for (const r of R ? R.rows : fbGenRun2(fb2RowsGen(H, F, P0, P1, b7))) rows.push(r); if (R) FB2PJ.rows = null; }
  const luck = (row, P) => row.L[Math.max(0, Math.min(PX - P0, P - P0))];
  const tot = rows.reduce((a, r) => a + r.w, 0);
  const PE = fb2PressErr();
  const pcc0 = k => { let v = 0; for (const r of rows) for (const [l, wl] of (r.lags || FB2_LAGS)) for (const [d, q] of PE) v += r.w * wl * q * luck(r, k + d - l); return v / tot; };
  const ppk0 = k => { let v = 0; for (const r of rows) for (const [l, wl] of (r.lags || FB2_LAGS)) v += r.w * wl * luck(r, k - l); return v / tot; };
  const pcc = MEMO ? k => { let v = MEMO.c.get(k); if (v === undefined) { v = pcc0(k); MEMO.c.set(k, v); } return v; } : pcc0, ppk = MEMO ? k => { let v = MEMO.p.get(k); if (v === undefined) { v = ppk0(k); MEMO.p.set(k, v); } return v; } : ppk0;
  const a = kFirst - 1, b0 = kFirst + W + 1, sh = []; for (let k = a; k <= b0; k++) sh.push(k >= kFirst && k <= kFirst + W ? ppk(k) : 0);
  let pk = ppPick(sh, null, a, b0, kFirst, W, pcc, 'safe3'); pk = ppWiden(pk, sh, a, b0, kFirst, W, 'fb2dn');     // v139
  let k = pk.target; if (k == null || !(k >= kFirst)) { k = kFirst; for (let x = kFirst; x <= kFirst + W; x++) if (pcc(x) > pcc(k)) k = x; }
  // v124 (console 11:52: T6 beeped a 1-frame window at 47%, the Close Call missed; the backup T7 at 52%, the wave): on the Strategies
  // screen the Do Nothing can wait, so a plan under KEY_AIM looks FB2_KEY_S further for the first frame at KEY_AIM (else one KEY_GAIN likelier)
  let b = b0;
  if (KL && pcc(k) < KEY_AIM) { const p0 = pcc(k); let hit = null, best = null; for (let x = kFirst + W + 1; x <= kFirst + W + KL; x++) { if (ppk(x) < 0.5) continue; const v = pcc(x); if (v >= KEY_AIM) { hit = x; break; } if (best == null || v > pcc(best)) best = x; }
    const x = hit != null ? hit : best != null && pcc(best) >= p0 + KEY_GAIN ? best : null;
    if (x != null) { b = x + 2; for (let c = b0 + 1; c <= b; c++) sh.push(ppk(c)); let s0 = x, e0 = x; while (s0 - 1 >= kFirst && ppk(s0 - 1) >= 0.5) s0--; while (ppk(e0 + 1) >= 0.5 && e0 + 1 <= b) e0++;
      if (!probe) slog('keyLater', { prof: b7 ? 'fb2b7' : 'fb2', from: k, to: x, p0: +p0.toFixed(3), p1: +pcc(x).toFixed(3), waitF: x - k }); k = x; pk = { ok: true, target: x, run: { start: s0, end: e0, length: e0 - s0 + 1 } }; } }
  // v330: the long shot (see the rows above). The look-ahead skips frames under 0.5 with a perfect press, so on a turn where no frame works for
  // most states (T4: Close Call and no Star Shield, blind ~2%) the pick failed the edge though frames that pass it were in the window
  // (17:16 T4: 175, 21% / 13% with the spread); not for the wave6 goal (its fallback, the plain goal, comes first)
  if (zN && !window.__fb2NbgNoLongShot && fb2NbgGoalKey(zN) !== 'wave6') { const bl = fb2Txt().b, e = fb2Edge(bl), okE = x => ppk(x) >= e && pcc(x) > bl;
    if (!okE(k)) { const best = (x0, x1) => { let q = null; for (let x = x0; x <= x1; x++) if (okE(x) && (q == null || pcc(x) > pcc(q) + 1e-12)) q = x; return q; };
      let x = best(kFirst, kFirst + W + KL), far = false;
      const PF = P1 + (KL ? Math.round(FB2_NBG_FAR_S * 1000 / fb2Rate()) : 0);
      if (x == null && PF > P1 && (FB2PJ.collect && FB2PJ.nbg || window.__fb2NbgFarSync || fb2NbgHas(HN, F, zN, P1 + 1, PF))) {     // (a plan made in one task - a replan - uses the further frames only when they were made already; __fb2NbgFarSync: tests)
        if (FB2PJ.collect && FB2PJ.nbg && !fb2NbgHas(HN, F, zN, P1 + 1, PF)) { FB2PJ.need = { HN, F, zN, P0: P1 + 1, P1: PF + FB2_NBG_PJ_PAD, far: true }; return 'pending'; }
        nbgRows(PF); x = best(kFirst + W + KL + 1, PF - 4); far = x != null; }
      if (x != null) { const k0 = k; b = Math.max(b, x + 2); for (let c = a + sh.length; c <= b; c++) sh.push(ppk(c));
        if (!probe) slog('fb2NbgLongShot', { turn: zN.nbg, move: zN.nbgMove, from: k0, to: x, p0: +pcc(k0).toFixed(3), pp0: +ppk(k0).toFixed(3), p: +pcc(x).toFixed(3), pp: +ppk(x).toFixed(3), blind: +bl.toFixed(3), far, waitF: x - kFirst });
        k = x; pk = { ok: false, target: x, run: { start: x, end: x, length: 1 } }; } } }
  if (probe) return 'ready';
  const pl = { k, p: pcc(k), pp: ppk(k), win: pk.ok ? pk.run.length : 0, blind: fb2Txt().b, kFirst, W, bias: +bias.toFixed(2), lever: 'nothing', sd: +fb2PressSd(PE).toFixed(2), ms: Math.round(performance.now() - t0), states: rows.length };
  pl.tPress = fb2DnPressT(k);
  // the edge rule (zwedge), as every plan: a Close Call share under it is no plan (Do Nothing whenever you like)
  // v122 (console 21:08, the backup T7: best 28% with a perfect press against ~8% blind, no beeps, Do Nothing pressed blind): the
  // edge is measured against the blind odds: beeps when the plan is twice blind and 15 points over it (the main T6, 30% blind,
  // keeps zwedge), and its realistic chance still beats blind
  // v237 (console 12-04 17:11 T4, Mario on 3: no frame over 18%, Bowser used the Star Rod - 71% at the runner's press): when the states say he
  // mostly does not attack, the message says so (no Close Call to time this turn) instead of only "no frame"
  const noAtk = fb2NoAtkNote(atkW);
  if (!(pl.pp >= fb2Edge(fb2Txt().b) && pl.p > fb2Txt().b) && zN && fb2NbgGoalKey(zN) === 'wave6') { FB2.nbgWaveOff = true; FB2.nbgC = null; slog('fb2NbgWaveGoalOff', { pp: +(pl.pp || 0).toFixed(3) }); return fb2PlanP(kAt); }     // v257: no good wave frame on T6: plain no Star Shield
  if (!(pl.pp >= fb2Edge(fb2Txt().b) && pl.p > fb2Txt().b)) { const LV = fb2NbgLeverWord(zN), nl = { none: (noAtk ? noAtk + ': ' : '') + 'no ' + LV + ' frame gives ' + fb2Txt().goal + ' for enough of the states (best ' + Math.round(100 * (pl.pp || 0)) + '% with a perfect press)', noAtk: noAtk || undefined, edge: true, blind: fb2Txt().b, kFirst, pp: pl.pp, p: pl.p, lever: 'nothing' }; if (kAt != null) return nl; cancelBeeps(); FB2.plan = nl; if (st.plan && st.plan.prof === 'fb2') st.plan = null; st.msg = 'No edge: ' + nl.none + '. ' + (zN && !window.__fb2NbgOldWords ? fb2NbgActWord(zN) : 'Do Nothing') + ' whenever you like (' + fb2Txt().blind + ').'; slog('fb2PlanP', { none: 'edge', pp: +(pl.pp || 0).toFixed(3), kFirst }); fb2Show(); if (typeof render === 'function') render(); return nl; }     // v99: the No edge text at once (v98 left it to makePlan, which the T6 step never reached)
  if (kAt != null) return pl;
  // v253 (emulator e2e with the true seed, v252: d4000001 T6 beeped 2 frames at 55% (59% perfect press) and b2000002 at 60% (69%): both hit, the
  // backup ending; across the eight fights the T6 locks kept 380-400 hypotheses, the states disagreeing, and the T6 plan was made once, at the
  // lock, before the Strategies screen's lightning told them apart (the bolt reads there moved the true seed's share 0.80 -> 0.84 in 1234abcd).
  // The Strategies screen has no time limit: a plan whose states still disagree (perfect-press share under FB2_DN_SURE) and that the spread
  // leaves under FB2_DN_GOOD is held - "wait on the Strategies screen" - and made again every FB2_DN_RECHECK ms as the bolts come in, up to
  // FB2_DN_WAITMS after the lock (or until it stalls); then the edge rule as before. Not on the Normal Boots Goombario turns (their own menus)
  // (e5000001: 400 hypotheses, the bolts never narrowed them - 16 s held at 60-78% - so the hold stops after FB2_DN_WAITMS, or once the best
  // perfect-press share has not risen by 0.05 for FB2_DN_STALLMS: a run's seconds are not spent on a wait that does not pay)
  const DB = FB2.dnBest && FB2.dnBest.tLock === FB2.tLock ? FB2.dnBest : (FB2.dnBest = { tLock: FB2.tLock, pp: pl.pp, t: now });
  if (pl.pp >= DB.pp + 0.05) { DB.pp = pl.pp; DB.t = now; }
  const stalled = now - DB.t > FB2_DN_STALLMS;
  // v273 (console 12-12 17:18 / 18:04 Ultra Boots T6: the hold's best frame at the lock, 74% / 77%, passed while it waited - the bolt reads
  // there told nothing apart - and the plan came 5.5 s later at 55% / 64%): a held frame that may be out of reach by the next recheck (the
  // rechecks came 1-1.5 s apart on console) is planned now instead of held
  const lastCall = !window.__fb2DnHoldOld && pl.tPress != null && pl.tPress < (typeof earliestPressShow === 'function' ? earliestPressShow(now, planShown(now)) : earliestPress(now)) + FB2_DN_RECHECK + FB2_DN_LASTMS;     // v325: the reach a new plan has
  if (lastCall && FB2.tLock != null && now - FB2.tLock < FB2_DN_WAITMS && FB2.dnLastK !== k) { FB2.dnLastK = k; slog('fb2DnHoldLast', { k, p: +pl.p.toFixed(3), pp: +pl.pp.toFixed(3), msToPress: Math.round(pl.tPress - now) }); }
  if (!lastCall && !zN && !window.__noDnWait && !stalled && pl.pp < FB2_DN_SURE && pl.p < FB2_DN_GOOD && FB2.tLock != null && now - FB2.tLock < FB2_DN_WAITMS) {
    const was = st.plan && st.plan.prof === 'fb2'; cancelBeeps(); if (was) st.plan = null;
    FB2.plan = { none: 'unsure', unsure: true, k, p: pl.p, pp: pl.pp, lever: 'nothing' };
    // v260 (console 12-09 14:45 Ultra Boots T6: 5.4 s held, the strip still showing T4's press from 33 s before, no sign of the window the
    // page waited on): the held plan's frames are shown, dimmed, with no countdown and no beeps (stripData: st.planHold)
    if (!window.__noHoldStrip) { const thrH = Math.min(0.5, 0.8 * Math.max(...sh)), preH = []; if (Pd != null) for (let x = Math.max(Pd, P0); x < a; x++) preH.push(x); const rH = fb2Rate();
      st.planHold = { src: 'hold', step: typeof routeStep !== 'undefined' ? routeStep : null, tMade: now, first: a - preH.length, tab: preH.map(x => ppk(x) >= thrH).concat(sh.map(v => v >= thrH)), tab4: null, chance: null, rate: rH, tLast: pl.tPress - (k - 0.5 + num('off')) * rH, w: pk.ok ? Object.assign({}, pk.run) : null, target: k, stale: true, hold: true }; }
    if (FB2.dnUnsureK !== k || was) { FB2.dnUnsureK = k; slog('fb2DnUnsure', { k, p: +pl.p.toFixed(3), pp: +pl.pp.toFixed(3), states: rows.length, waitS: Math.round((FB2_DN_WAITMS - (now - FB2.tLock)) / 1000) }); }
    st.msg = (b7 ? 'Backup T7' : 'T6') + ': wait on Lakilester\'s Strategies screen (do not press Do Nothing yet): the states still disagree on Bowser\'s move (best ' + Math.round(100 * pl.pp) + '% with a perfect press, ' + Math.round(100 * pl.p) + '% with your spread). The lightning is telling them apart; beeps follow.';
    clearTimeout(FB2.dnRecheck); const step0 = typeof routeStep !== 'undefined' ? routeStep : null;
    FB2.dnRecheck = setTimeout(() => { if (FB2.on && FB2.pObs == null && FB2.plan && FB2.plan.unsure && (step0 == null || routeStep === step0)) fb2PlanP(); }, FB2_DN_RECHECK);
    fb2Show(); if (typeof render === 'function') render(); return FB2.plan; }
  cancelBeeps(); playBeeps(pl.tPress);
  // v322: a plan whose first beep comes under FB2_LEAD_SOON_MS after it is made (12-19 08:55 T6: 0.5 s) is a fast one: the headline says so,
  // and the lead-in cue plays again if the trigger's is not fresh (the read took long, or no trigger cue: a re-plan, a replay)
  { const toFirst = pl.tPress - (nBeeps() - 1) * num('gapms') - now; pl.fast = !zN && toFirst < FB2_LEAD_SOON_MS ? Math.round(toFirst) : undefined;
    if (pl.fast != null && !window.__fb2NoLead && toFirst > 2 * FB2_LEAD_CUE.gap + 80 && !(FB2LEAD.cue != null && now - FB2LEAD.cue < FB2_LEAD_REPEAT_MS)) fb2LeadCue('plan', toFirst); }
  FB2.plan = pl; FB2.plans = (FB2.plans || []).concat([Object.assign({ tMade: now }, pl)]); slog('fb2PlanP', pl);
  if (pl.k != null && !zN && (!FB2AI.fill || FB2AI.fill.k !== pl.k)) fb2AIFill(pl.k);     // v327: the confirm's attacks ahead
  // v99: early (made on the lock, before the Strategies screen opens): the screen-lost rule (planScreenLost) waits for that
  // v109 (console fb0709 T6, clip fb1153: "no track was shown but it beeped"): the plan carried no frames (tab: []), so the strip
  // drew nothing; now the perfect-press share per frame (>= 0.5 works), on a clock whose frame k reaches the now-line at its press
  const r6 = fb2Rate(), w6 = pk.ok ? pk.run : { start: k, end: k, length: 1 };
  const thr6 = Math.min(0.5, 0.8 * Math.max(...sh)), pre = []; if (Pd != null) for (let x = Math.max(Pd, P0); x < a; x++) pre.push(x);     // v260: the shown-only frames before a
  st.msg = null; st.plan = { tMade: now, w: { start: w6.start, end: w6.end, length: w6.length }, target: k, tPress: pl.tPress, tLast: pl.tPress - (k - 0.5 + num('off')) * r6, rate: r6, carried: true, early: true, from: kFirst, to: Math.max(kFirst + W, b - 1), first: a - pre.length, prof: 'fb2', fast: pl.fast, tab: pre.map(x => ppk(x) >= thr6).concat(sh.map(v => v >= thr6)), tab4: null, chance: pre.map(x => pcc(x)).concat(sh.map((v, i) => (a + i >= kFirst && a + i <= b ? pcc(a + i) : 0))), mix: { p: pl.p, pp: pl.pp, win: pl.win, blind: pl.blind, doubt: 0, groups: rows.length, zw: true } };
  fb2Show(); if (typeof render === 'function') render(); return pl;
}
/* the Do Nothing confirm (the Strategies box closing on T6's step): its frame into the states, the press into the learned
 * correction, the route on to T7 */
/* v208: Goombario's Charge confirm is read off the status bar hiding (G + FB2_NBG_HIDE on the page's clock, as the Normal Boots Jr.
 * Troopa route's nb_gch: the bar goes 4 frames after his target-screen A); his target screen is not the saved Strategies screen. A
 * hide before the Super Charge's trigger (Mario's own confirm) or under FB2_PMIN frames after it is not his. */
const FB2_NBG_HIDE = 4, FB2_NBG_CMAX = 450, FB2_NBG_CLATE = 1800;     // v330: FB2_NBG_CLATE, the latest of his own hides (60 s; fbnbTrack's fbnbLateOwn)
const fb2LeverName = z => 'Final Bowser ' + (z ? 'T' + z.nbg + ', ' + (fb2NbgJLever() ? 'the Jammin\' Jelly A' : fb2NbgPopup(z) ? 'the +3 popup A' : z.nbgMove === 'charge' ? 'Goombario\'s Charge' : z.nbgMove === 'headbonk' ? 'Goombario\'s Headbonk' : 'Do Nothing') : 'T6, Do Nothing');
/* v208, T5 (Jammin' Jelly; Goombario's Do Nothing on the beep -> the wave's Close Call; nbg_t5_log.py): no Super Charge to read, so the
 * states are T4's dodge states (FB2.t7, T4's clock) carried through the arena to the Jelly's target A (read off the bar: FB14_HIDE.jelly
 * frames later), its 10 sparkles of (359, 10, 10) on J + 118; then Goombario's Do Nothing plans as T6's, with T5's vars: the wave needs
 * Bowser to skip the Star Rod (< 75 of 100 shields him) and pick the wave (charged: 75 of 100), then its roll on AI + 72 under 30. */
function fb2NbgJelly(J) {
  const T = FB2.t7; if (!T || !T.states || !T.states.length) { slog('fb2NbgJelly', { J: +J.toFixed(2), none: 'no T4 states' }); { const z0 = fb2Nbg(); if (z0 && typeof fb2NbgCarryMsg === 'function' && !window.__fb2NbgOldWords) { st.msg = fb2NbgCarryMsg(z0); if (typeof render === 'function') render(); } } return; }     // v330: the item's A with nothing carried: why
  const Jr = Math.round(J), H = [], z = fb2Nbg();
  if (z && z.nbgItem === 'repel') {     // v225, T5: Repel Gel draws nothing of its own (nbg_item_check.js): the states idle on from the A
    for (const o of T.states) { const Jg = Jr - o.l, S = { s: o.a.S.s, nc: o.a.S.nc }; if (Jg + 1 < o.a.T + 1) continue; fb2Idle(S, o.a.T + 1, Jg + 1, o.h.ph); H.push({ s: S.s, nc: S.nc, ph: o.h.ph, w: o.w, f0: Jg + 1, lag: o.l }); } }
  else for (const o of T.states) { const Jg = Jr - o.l, S = { s: o.a.S.s, nc: o.a.S.nc }; if (Jg + 118 < o.a.T + 1) continue;
    fb2Idle(S, o.a.T + 1, Jg + 118, o.h.ph); const f = Jg + 118;
    for (let i = fb2nb(f, o.h.ph[0], o.h.ph[1]); i; i--) S.s = fb2Ri(S.s, 359);
    for (let i = 0; i < 10; i++) { S.s = fb2Ri(S.s, 359); S.s = fb2Ri(S.s, 10); S.s = fb2Ri(S.s, 10); }
    if (f === S.nc) { S.s = fb2Ri(S.s, 100); S.nc += fb2RV >= 70 ? 48 : 24; }
    S.s = R.adv(S.s); H.push({ s: S.s, nc: S.nc, ph: o.h.ph, w: o.w, f0: f + 1, lag: o.l }); }
  // v225: states that differ only in when Bowser's choice fell (the read's shifts, the same attack) reach the same seed later on (one
  // sequence, the same number of draws): merged, their weights summed
  { const m = new Map(); for (const h of H) { const k = h.s + ':' + h.nc + ':' + h.f0 + ':' + h.lag + ':' + h.ph; const x = m.get(k); if (x) x.w += h.w; else m.set(k, h); } H.length = 0; for (const h of m.values()) H.push(h); }     // v235: no spread (a big set overflows the stack)
  const tot = H.reduce((a, h) => a + h.w, 0); H.forEach(h => { h.w /= tot || 1; });
  Object.assign(FB2, { on: H.length > 0, hyps: H, nbgJ: J, plan: null, plans: [], pObs: null, t7: null, nbgC: null, topHN: null, topH: null });
  slog('fb2NbgJelly', { J: +J.toFixed(2), states: H.length, item: z && z.nbgItem || 'jelly' }); if (H.length) { if (window.__fb2NbgPlanSync) fb2PlanP(); else fb2PlanJob(); }     // v330: in slices
}
/* v225, T6 with Goombario KO'd: the Jelly's A read (J, clock) is the lever pressed: Bowser's choice on each kept state (the read's shifts), the
 * press shown against the beep, the route on to T7 (T6 has no partner turn) */
function fb2NbgJRead(J) {
  const z = fb2Nbg(), T = FB2.t7; FB2.nbgJ = J; const atk = {}; let tw = 0;
  if (T && T.states) { const P = typeof fb2Prune === 'function' ? fb2Prune(J) : T.states, Sx = P.length ? P : T.states;
    for (const o of Sx) for (const [d, wd] of FB14_JSHIFTS) { const Jg = Math.round(J) + d - (o.l || 0); if (Jg < o.a.T + 1) continue;
      const S = { s: o.a.S.s, nc: o.a.S.nc }; fb2Idle(S, o.a.T + 1, Jg, o.h.ph);
      const r = NBG.turn({ s: S.s, nc: S.nc, inst: [] }, Jg, { move: 'none', J: Jg, mario: false, vars: fb2NbgVars(z, true, true), ph: o.h.ph, transparent: true });
      atk[r.atk] = (atk[r.atk] || 0) + o.w * wd; tw += o.w * wd; } }
  for (const k in atk) atk[k] = +(atk[k] / (tw || 1)).toFixed(3);
  const P = FB2.t7 && FB2.t7.plan && FB2.t7.plan.d != null ? FB2.t7.plan : null;
  slog('fb2NbgJA', { J: +J.toFixed(2), planned: P ? P.d : null, err: P ? +(J - P.d).toFixed(2) : null, atk });
  if (P && typeof pressShow === 'function') { const SP = st.plan && st.plan.prof === 'fb2' && st.plan.target === P.d ? st.plan : null; if (SP) pressShow(SP, J, fb2LeverName(z)); }
  const la = {}; let lw = 0; for (const [k, w] of Object.entries(atk)) if (fb2NbgGoal(z, k)) { la[k] = w; lw += w; } for (const k in la) la[k] /= lw || 1;
  FB2.nbgLast = { t: 6, atk: la }; cancelBeeps(); if (st.plan && st.plan.prof === 'fb2') st.plan = null;
  if (typeof isRoute === 'function' && isRoute() && RT()[routeStep] === z && RT()[routeStep + 1]) { slog('fb2StepByJelly', { from: routeStep, to: routeStep + 1 }); setStep(routeStep + 1); }
}
function fb2NbgHide(t, upMs) {
  if (typeof FBNB !== 'undefined' && FBNB.moveT === t) return;     // v261: the hide that moved the route from the holding step is phase 2 T1's (Goombario's Charge)
  { const z = fb2Nbg(); if (z && z.nbgCarry) { if (CHG.trig && FB2.nbgJ == null) { const J = fb2Pic(t) - FB14_HIDE.jelly; slog('fb2NbgHide', { at: Math.round(t), J: +J.toFixed(2), jelly: true, item: z.nbgItem || 'jelly' }); if (fb2NbgJLever()) fb2NbgJRead(J); else fb2NbgJelly(J); } return; } }
  const z = fb2Nbg(); if (!z || !(z.nbgMove === 'charge' || z.nbgMove === 'headbonk')) return;
  // v232 (console 12-03 19:30, phase 2 T2 with no lock: a false trigger (Bowser's attack) left a trigger, Mario's own menu closing for the
  // Super Charge was taken for Goombario's confirm and the route went to T3 before the Super Charge): with no Charge read on this turn
  // yet (no trigger, or only a false one: CHG.trig.fal), the turn's first bar hide is Mario's menu; a second one is taken as Goombario's
  if ((!CHG.trig || CHG.trig.fal) && !['capture', 'maps', 'search', 'locked', 'nolock', 'failed'].includes(CHG.state) && !FB2.nbgMenuSeen) { FB2.nbgMenuSeen = true; slog('fb2NbgMenuHide', { at: Math.round(t), upMs: Math.round(upMs || 0), step: routeStep, state: CHG.state }); return; }
  if (!CHG.trig || FB2.pObs != null) return;     // v208: his Headbonk too (its target A, bar off 4 frames later)
  const c = fb2Pic(t) - FB2_NBG_HIDE; if (c < FB2_PMIN - 20) { slog('fb2NbgHideEarly', { c: +c.toFixed(2) }); return; }
  // v221 (console 18:29: the route left on T2 from the attempt before, a bar hide 543 frames after a Super Charge moved it to T3): his confirm
  // comes ~120-350 frames after the turn's Super Charge; a hide past FB2_NBG_CMAX is not this turn's
  // v249 (console 12-05 17:56: stepped to T2 by hand during T1, its Peach Beam menu was taken as Mario's T2 menu, Goombario's T1 Charge hide
  // came late on a false trigger, and Mario's real T2 menu hide - his Super Charge read 0.5 s after it - was taken for Goombario's confirm:
  // the route a turn ahead): a hide that is not this turn's, with no lock on it, starts the turn's menu count over
  if (c > FB2_NBG_CMAX && FB2.nbgLateOk !== t) { slog('fb2NbgHideLate', { c: +c.toFixed(2) }); if (CHG.state !== 'locked') FB2.nbgMenuSeen = false; return; }     // (v330: unless fbnbTrack took it as his: FB2.nbgLateOk)
  if (FB2.box || FB2.boxPend) return;      // v214: his box is open (the A comes back on the bar); v255: or his confirm is held for the lock
  slog('fb2NbgHide', { at: Math.round(t), c: +c.toFixed(2), upMs: Math.round(upMs || 0) });
  if (fb2BoxMode(z) && FB2.on) { fb2BoxOpen(t, c); return; }
  // v255 (emulator e2e, the Normal Boots Goombario harness in Press-A mode under load: Goombario's Charge was confirmed while the Super Charge
  // read was still searching; with no lock the hide was taken for the turn's lever confirm, the route went to T3 and the read was thrown
  // away - no lock, no box beep). In Press-A mode the confirm is not the lever: it is held (FB2.boxPend) until the read ends - a lock opens
  // the box on it (fb2Lock), a no-lock passes it on as a confirm (fb2BoxPendFail)
  if (fb2BoxMode(z) && !FB2.on && CHG.trig && ['capture', 'maps', 'search'].includes(CHG.state) && !window.__noBoxPend) { FB2.boxPend = { t, c, step: routeStep }; slog('fb2BoxPend', { c: +c.toFixed(2), state: CHG.state }); return; }
  fb2Confirm(t, c);
}
function fb2BoxPendFail() { const b = FB2.boxPend; if (!b) return; FB2.boxPend = null; if (typeof routeStep !== 'undefined' && routeStep !== b.step) return; slog('fb2BoxPendFail', { c: +b.c.toFixed(2) }); fb2Confirm(b.t, b.c); }
/* v214, Press A: his Charge confirm read (G = c): the confirm frames it may be (the read's shifts x the lag), then the box A plan */
function fb2BoxOpen(t, c) {
  const shifts = typeof FB14_SHIFTS_S !== 'undefined' ? FB14_SHIFTS_S : [[0, 1]], F0 = Math.round(c), combos = [];
  for (const [l, wl] of FB2_LAGS) for (const [d, wd] of fb2ReadShifts(c, shifts)) if (wl * wd >= FB2_BOX_WMIN) combos.push({ P: F0 + d - l, l, w: wl * wd });
  const tot = combos.reduce((a, x) => a + x.w, 0); combos.forEach(x => { x.w /= tot; });
  FB2.box = { c, t, combos, T0: CHG.trig.t }; FB2.plan = null; cancelBeeps(); if (st.plan && st.plan.prof === 'fb2') st.plan = null;
  slog('fb2BoxOpen', { c: +c.toFixed(2), combos: combos.length });
  { const z = fb2Nbg(), pseudo = []; for (const { h, w } of fb2TopHypsN(FB2_BOX_HMAX)) for (const cb of combos) pseudo.push({ h, P: cb.P, w: w * cb.w }); if (z && pseudo.length) { fb2GchStart(c, z, pseudo); FB2.box.gch = true; } }     // his rays come before the box A
  fb2BoxPrep();
}
/* his box's runs for every (hypothesis, confirm frame), a few ms at a time between pictures (his rays are being captured), then the plan */
async function fb2BoxPrep() {
  const B = FB2.box, z = fb2Nbg(); if (!B || !z) return; B.prep = true; const t0 = performance.now(), F = fb2NbgFlags(z), Gs = [...new Set(B.combos.map(x => x.P))];
  const jobs = []; for (const { h } of fb2TopHypsN(FB2_BOX_HMAX)) for (const G of Gs) jobs.push([h, G]);
  let ts = performance.now();
  for (const [h, G] of jobs) { if (FB2.box !== B) return; fb2BoxLucky(h, G, G + 100, G + 100, F, z);
    if (performance.now() - ts > FB2_BOX_SLICE_MS) { await (typeof chgYieldP === 'function' ? chgYieldP() : new Promise(r => setTimeout(r, 0))); ts = performance.now(); } }
  if (FB2.box !== B) return; B.prep = false; slog('fb2BoxPrep', { jobs: jobs.length, ms: Math.round(performance.now() - t0) }); fb2PlanP();
}
/* the bar back on frame f (clock): his box A on f - NB_BACK_H; not seen by the box's end + 60: the plan's frame (beeps not stopped), else the box ran out */
function fb2BoxBack(t, why) {
  const B = FB2.box; if (!B || B.done) return; B.done = true;
  const P = FB2.plan && FB2.plan.box && FB2.plan.k != null ? FB2.plan : null;
  const f = t != null ? fb2Pic(t) - (typeof NB_BACK_H !== 'undefined' ? NB_BACK_H : 6) : P && !(st.plan && st.plan.stopped) ? P.k : null;
  B.A = f; B.how = t != null ? 'bar' : why;
  slog('fb2BoxA', { c: +B.c.toFixed(2), A: f != null ? +f.toFixed(2) : null, K: f != null ? +(f - B.c).toFixed(2) : null, how: B.how, planned: P ? P.k : null, err: P && f != null ? +(f - P.k).toFixed(2) : null });
  if (P && f != null && typeof pressShow === 'function') { const SP = st.plan && st.plan.prof === 'fb2' && st.plan.target === P.k ? st.plan : null; if (SP) { const lb = fb2LeverName(fb2Nbg()) + ' (box A)', wk = pressShow(SP, f, lb); if (typeof leverPressNote === 'function') leverPressNote(lb, f - P.k, 'fb14', wk); } }     // v237: the Press check row shows the box A (it kept an older press)
  FB2.plan = null; fb2Confirm(B.t, B.c);
}
/* per picture while his box is open: the bar back for 3 frames after the box's first frame */
function fb2BoxTick(t, present) {
  const B = FB2.box; if (!B || B.done || !CHG.trig) return;
  const f = fb2Pic(t);
  if (present) { if (B.upAt == null) B.upAt = t; if (t - B.upAt >= 3 * fb2Rate() && fb2Pic(B.upAt) > B.c + NBG.K.boxLo) { fb2BoxBack(B.upAt, 'bar'); return; } }
  else B.upAt = null;
  if (f > B.c + NBG.K.boxNone + 60) fb2BoxBack(null, 'not seen');
}
/* v217: the Normal Boots Goombario route's Phase 1 holding step: a Super Charge read there with Mario where phase 2 has him is phase 2 T2's
 * (the route moves on with the read); else Phase 1's (the read dropped, the step held). Returns 'p2' | 'p1' | null (not that step) */
const FBNB_P2_NCC = 0.6;
/* v232 (console 12-03 19:30: phase 1 T1's Charge, Mario on the spot phase 2 has him (NCC 0.89; the 0.15 / 0.17 of 12-01 were another
 * camera), moved the route to phase 2 T2 at the start of phase 1; every phase 2 read after it was phase 1's turns): Mario's spot does
 * not tell the phases apart. The battle does: phase 2 T2's Super Charge comes after a long break with no status bar (the phase change
 * cutscene, or a save loaded into it) and at least FBNB_P2_HIDES menus closed since (Peach Beam, Goombario's T1 Charge, Mario's T2
 * menu); phase 1 T1's Charge comes after one (Mario's T1 menu, right after the arena's intro cutscene). FBNB counts the status bar's
 * hides since the last break of FBNB_GAP_MS or more (fbnbBar, from the page's barHide). Mario off the phase 2 spot is phase 1 as before. */
/* v257 (console 16:01 and 12-05 17:56: the runner stepped to phase 2 T2 by hand before its Super Charge both times, unsure the page would):
 * the read that moves the route needs FBNB_P2_HIDES hides since the break; a hide the page misses (a dropped picture) left it at 2 and
 * the T2 read would have been taken as phase 1's and dropped. 2 still tells the phases apart (phase 1's T1 Charge comes after 1), and
 * the holding step now says plainly that phase 2 T1 needs nothing and the page moves on by itself. */
/* v261 (console 12-09 14:52 and every Normal Boots Goombario log since v232 - 12-04 17:18, 12-05 17:56, 12-06 14:20, 12-07 16:01: the runner
 * stepped to phase 2 T2 by hand each time, "it doesnt work unless i click it"): the holding step only moved on with T2's own Super Charge
 * read, ~1.5 s after its menu closed, so through phase 1 and phase 2 T1 the page sat on "Phase 1" and the runner clicked before the Super
 * Charge. The bar's hides tell every turn, the same on all 5 logs (and the 14:52 video):
 *   phase 1: the arena's break, T1's menu hide (Mario's Charge, its read the 1st hide after the break: FBNB.t1At), T2's menu hide with the
 *   bar up 6.8-7.8 s (through Bowser's T1 attack; Goombario's T1 Do Nothing gives no hide), Goombario's T2 Do Nothing (up ~2 s), T3's
 *   Star Beam menu (up 9.3-9.5 s, Bowser's T2 turn): a hide with the bar up FBNB_TURN_UP_MS or more starts Mario's next turn;
 *   the phase change: a break (60-189 s; 41 s with the practice ROM's warp) after T1's read;
 *   phase 2 T1: Peach Beam's menu hide, Goombario's Charge hide (up ~2.5 s), then T2's Super Charge menu hide (up 6-10 s).
 * On the 2nd hide after the phase change (Goombario's T1 Charge) the route moves to phase 2 T2 by itself (fbnbTrack), 8-12 s before T2's
 * menu, which the T2 step then reads as Mario's menu (fb2NbgMenuHide) as after the click. That hide itself is not T2's (FBNB.moveT:
 * fb2NbgHide skips it). A click still moves the route either way; the T2 read's move (fbnbHold) stays as the fallback (T1's read missed).
 * window.__fbnbNoAuto turns the move off (v260: the T2 read's move only); the turns are still followed. */
/* v262 (console 12-09 16:00, page v260; the runner: "it is completely broken. TRACK EVERY TURN"; the video 15-57-59 checked turn by
 * turn, README v262): the holding step's count of hides since the last break was stale (a save loaded into phase 1 with no 20 s break),
 * so phase 1 T1's Super Charge moved the route to phase 2 T2; Mario's phase 1 T2 menu was taken for Goombario's confirm (his "box A"
 * judged 15 frames late was the bar back after Mario's Multibounce), Goombario's Do Nothing for Mario's T3 menu and the Star Beam for
 * Goombario's T3 confirm; then a Peach Beam flash 10 s after the menu was read as a Super Charge, its no-lock left the reader stuck, and
 * the real T2 Super Charge of the next attempt was never read. Now the page counts every turn of the fight off the bar's hides and
 * the Super Charge reads and re-synchronises the route when they say the game is on another turn:
 *  - a Super Charge burst counts only FBNB_SC_MS or less after a bar hide (Mario's menu closing: 0.14-0.55 s on every logged one);
 *    a later burst on a Normal Boots Goombario Final Bowser step is not a Super Charge (the Peach / Star Beam, Goombario's glow) and
 *    does not start a read (fbnbTrigOk);
 *  - a break (no bar for FBNB_GAP_MS) is the phase change after phase 1's turns, else a save loaded (or the fight's start): the route
 *    goes back to the holding step, T1 of the phase the next hides tell (a Super Charge right after the 1st hide: phase 1 T1; none:
 *    phase 2 T1, its Peach Beam);
 *  - phase 1: a hide with the bar up FBNB_TURN_UP_MS or more (Bowser's turn before it) starts Mario's next turn, extra turns included;
 *    a shorter one is Goombario's;
 *  - phase 2 T1: the 2nd hide (Goombario's Charge) moves the route to T2 (v261), the reader cleared for T2's own Super Charge;
 *  - a Super Charge read that moved the route to T2 with no phase 2 seen first (no break, or a stale count) is tentative: when the next
 *    hide comes after Bowser's turn with no Goombario hide between, it was phase 1 T1 - the route goes back (phase 1 T2);
 *  - T2-T4 (Goombario's Charge / Headbonk): Mario's menu then Goombario's hide is the turn, read or not: with no read on the turn the
 *    route moves on Goombario's hide (fbnbTurnNoRead); a hide past his confirm window after the turn's read ends the turn too
 *    (fbnbTurnLate), and a Super Charge right after it marks it as the next turn's menu; T7 / T8 (no Goombario hide: his Do Nothing or
 *    the popup) the same for a hide after Bowser's turn (bar up FBNB_TURN_UP_MS+); T5 / T6 (items) and T9 keep their own moves;
 *  - a click moves the route and the count takes the clicked turn; evidence after the click goes on from there.
 * The turn the page is on is shown above the route (fbnbShow) and highlighted in the route list, phase 1 and phase 2.
 * window.__fbnbNoResync turns the re-synchronising moves off (the count still runs). */
const FBNB_GAP_MS = 20000, FBNB_P2_HIDES = 2, FBNB_TURN_UP_MS = 5000, FBNB_MOVE_HIDES = 2, FBNB_SC_MS = 1500, FBNB_DUE_MS = 2000,
  FBNB = {};
const FBNB0 = () => ({ last: null, hides: 0, gapAt: null, p1At: null, t1At: null, turn: 0, p2At: null, moveT: null, ph: 0, mh: null, pt: null, sc: null, scHide: null, scStep: null, tent: false, moved: false, resync: null, lastUp: null, pend: false });
/* v270 (console 12-12 16:01 on v268, the practice ROM: the bar came back for phase 2 and the runner opened the practice menu 0.6 s later to set
 * HP / FP; that hide was counted as phase 2 T1's 1st (the Peach Beam's), the Peach Beam's as Goombario's T1 Charge, and the route went to T2
 * a hide early - T2's Super Charge then read as T3's, T3's as T4's, T4's menu as the Jelly's): a hide with the bar up under FBNB_MENU_MIN_MS
 * while phase 2 T1 is counted (the 1st after a break, or the holding step waiting for its 2nd) is no menu of a turn (fbnbShortHide; every
 * logged menu after a break had the bar up 1.6 s or more). window.__fbnbNoShortHide (or __fbnbV268) counts it as v268. */
const FBNB_MENU_MIN_MS = 1000;
function fbnbReset() { for (const k of Object.keys(FBNB)) delete FBNB[k]; Object.assign(FBNB, FBNB0()); fbnbShow(); }
Object.assign(FBNB, FBNB0());
const FBNB_TURNS = { 1: ['T1: Charge; Do Nothing', 'T2: Bounce x3; Do Nothing', 'T3: Star Beam'],
  2: ['T1: Peach Beam; Charge', 'T2: Charge; Charge', 'T3: Charge; Charge', 'T4: Charge; Headbonk', 'T5: Repel Gel; Do Nothing', 'T6: Jammin\' Jelly; Do Nothing', 'T7: Charge; Do Nothing', 'T8: Charge; Do Nothing', 'T9: Bounce x6'] };
const fbnbS = () => (typeof isRoute === 'function' && isRoute() && RT()[routeStep]) || null;
const fbnbHoldIdx = () => (typeof isRoute === 'function' && isRoute() ? RT().findIndex(x => x.fbnbP1) : -1);
/* v263: the Normal Boots Goombario Final Bowser route is the one in use (Settings boots normal, Final Bowser route goomba) */
const fbnbRouteOn = () => (typeof bootsNow !== 'function' || bootsNow() === 'normal') && (typeof fbnbRoute !== 'function' || fbnbRoute() === 'goomba');
const fbnbOnStep = s => !!(s && (s.fbnbP1 || (s.nbg && s.nb)));
/* the turn the page is on: { ph, n, tent } (ph 0: after a break, T1 of phase 1 or 2 not told yet) */
function fbnbNow() {
  const s = fbnbS(); if (!fbnbOnStep(s)) return null;
  if (s.nbg) return { ph: 2, n: s.nbg, tent: !!FBNB.tent };
  return { ph: FBNB.ph || 0, n: Math.max(1, FBNB.turn || 1), tent: false };
}
function fbnbTurnText(o) {
  if (!o) return '';
  if (o.ph === 0) return 'T1 (after a break: phase 1 or phase 2, the next hides tell)';
  const L = FBNB_TURNS[o.ph] || [], tx = L[o.n - 1];
  return 'Phase ' + o.ph + ' ' + (tx || 'T' + o.n + ' (an extra turn)') + (o.tent ? ' ? (no phase 2 seen first: phase 1 T1 if Bowser moves next with no Goombario turn)' : '');
}
/* v262: the turn shown above the route (and its line highlighted in the route list) */
function fbnbShow() {
  if (typeof document === 'undefined') return; const el = document.getElementById('fbnb-turn'); if (!el) return;
  // v297 (nothing may move the page, no reserved room): the line sits beside the route's title, one line (the whole text in its
  // tooltip), so the route list never moves when it comes, goes or re-syncs
  const o = fbnbNow(); if (!o) { if (!el.hidden) { el.hidden = true; el.textContent = ''; el.title = ''; } return; }
  const R = FBNB.resync && typeof performance !== 'undefined' && performance.now() - FBNB.resync.t < 20000 ? ' Re-synced: ' + FBNB.resync.why + '.' : '';
  const tx = 'Final Bowser now: ' + fbnbTurnText(o) + '.' + R, key = o.ph + '.' + o.n;
  const sh = 'Now: ' + fbnbTurnText(o) + (R ? ' · re-synced' : ''); if (el.textContent !== sh) el.textContent = sh; if (el.title !== tx) el.title = tx; el.hidden = false;
  if (fbnbShow.key !== key) { fbnbShow.key = key; if (typeof applyProfile === 'function' && typeof $ === 'function' && $('route-list')) applyProfile(); }
}
const fbnbKey = () => { const o = fbnbNow(); return o ? o.ph + '.' + o.n : null; };
/* a beep series for Goombario's own input due near t (a wait-mode confirm / Headbonk target A waited on: his hide, not Bowser's turn) */
const fbnbPlanDue = t => !!(st.plan && st.plan.prof === 'fb2' && st.plan.tPress != null && Math.abs(t - st.plan.tPress) < FBNB_DUE_MS);
/* a re-synchronising route move: the reads and plans of the step left are dropped (the reader re-arms for the next menu) */
function fbnbGo(j, why, t, keepRead) {
  if (j < 0 || j === routeStep) return false;
  slog('fbnbResync', { at: t != null ? Math.round(t) : null, from: routeStep, to: j, why, ph: FBNB.ph, turn: FBNB.turn, moved: !window.__fbnbNoResync });
  if (window.__fbnbNoResync) return false;
  cancelBeeps(); if (st.plan && st.plan.prof === 'fb2') st.plan = null;
  if (typeof FB2 !== 'undefined' && FB2) Object.assign(FB2, { box: null, boxPend: null, boxC: null, nbgMenuSeen: false, lateC: null });
  FBNB.resync = { t: typeof performance !== 'undefined' ? performance.now() : 0, why, at: t };
  setStep(j);
  if (!keepRead) { if (typeof chgReset === 'function' && typeof CHG !== 'undefined' && CHG.state !== 'idle' && CHG.state !== 'armed') chgReset('turn re-sync: ' + why); if (typeof fb2Reset === 'function') fb2Reset(); }
  st.msg = 'Re-synced to ' + fbnbTurnText(fbnbNow()) + ': ' + why + '.'; fbnbShow(); if (typeof render === 'function') render(); return true;
}
function fbnbBar(t, upMs) {
  if (!fbnbRouteOn()) return;     // v263: only on the Normal Boots Goombario route (12-09 17:24 / 17:25 Ultra Boots logs: fbnbBreak / fbnbTurn on the Ultra Boots route, harmless there but noise)
  const from = t - (upMs || 0); let brk = false;
  const gapMs = FBNB.last != null ? from - FBNB.last : 0;
  if (FBNB.last != null && gapMs >= FBNB_GAP_MS) { FBNB.hides = 0; FBNB.gapAt = from; brk = true; slog('fbnbBreak', { at: Math.round(from), gapMs: Math.round(gapMs) }); }
  FBNB.last = t; FBNB.lastUp = upMs || 0;
  const s = fbnbS(), p2t1 = brk || (s && s.fbnbP1 && (FBNB.ph === 0 || FBNB.ph === 2) && FBNB.turn === 1 && FBNB.gapAt != null && !FBNB.moved);
  if (p2t1 && (upMs || 0) < FBNB_MENU_MIN_MS && !window.__fbnbNoShortHide && !window.__fbnbV268) {     // v270: not a turn's menu (the practice menu, a flicker)
    slog('fbnbShortHide', { at: Math.round(t), upMs: Math.round(upMs || 0), hides: FBNB.hides, brk });
    if (brk) fbnbTrack(t, upMs || 0, brk, gapMs);     // (the break itself still counts: the phase change / T1 again)
    fbnbMsg(); fbnbShow(); return; }
  FBNB.hides++;
  fbnbTrack(t, upMs || 0, brk, gapMs);
  fbnbMsg(); fbnbShow();
}
/* v261 / v262: the turn the fight is on, off the bar's hides (above); the route moved when they say it is on another turn */
function fbnbTrack(t, upMs, brk, gapMs) {
  const s = fbnbS(), jh = fbnbHoldIdx(), j2 = typeof isRoute === 'function' && isRoute() ? RT().findIndex(x => x.nbg === 2) : -1;
  const z = s && s.nbg && s.nb ? s : null, hold = !!(s && s.fbnbP1);
  if (brk) {
    const was = FBNB.ph;
    Object.assign(FBNB, { mh: t, pt: null, sc: null, tent: false, moved: false, moveT: null, turn: 1, pend: false });
    if (was === 1) { FBNB.ph = 2; FBNB.p2At = FBNB.gapAt; slog('fbnbTurn', { phase: 2, turn: 1, at: Math.round(FBNB.gapAt), sinceT1Ms: FBNB.t1At != null ? Math.round(FBNB.gapAt - FBNB.t1At) : null }); }
    else { FBNB.ph = 0; FBNB.p2At = FBNB.gapAt; slog('fbnbTurn', { phase: 0, turn: 1, at: Math.round(FBNB.gapAt), why: was === 2 ? 'a break in phase 2: a save loaded' : 'a break: the fight starts (or a save loaded)' }); }
    if (z && jh >= 0) fbnbGo(jh, was === 1 ? 'the phase change' : 'no status bar for ' + Math.round((gapMs || 0) / 1000) + ' s (a save loaded): T1 again', t);
    return; }
  // after a break (or the phase change), phase 2 T1 on the holding step: the 2nd hide
  if (hold && (FBNB.ph === 0 || FBNB.ph === 2) && FBNB.turn === 1 && FBNB.gapAt != null && !FBNB.moved) {
    if (FBNB.hides <= 1) { FBNB.mh = t; return; }
    FBNB.moved = true; const gw = FBNB.ph; FBNB.ph = 2; const partner = upMs < FBNB_TURN_UP_MS;
    if (gw === 0) slog('fbnbTurn', { phase: 2, turn: 1, at: Math.round(FBNB.gapAt), why: 'no Super Charge after the 1st menu: the Peach Beam' });
    const mv = j2 >= 0 && !window.__fbnbNoAuto;
    slog('fbnbPhase2Move', { at: Math.round(t), upMs: Math.round(upMs), hides: FBNB.hides, to: j2, from: routeStep, moved: mv, partner });
    if (mv) { FBNB.moveT = partner ? t : null; FBNB.turn = 2; FBNB.pt = null; FBNB.sc = null; FBNB.tent = false; setStep(j2);
      if (typeof chgReset === 'function' && typeof CHG !== 'undefined' && !['idle', 'armed'].includes(CHG.state)) chgReset('phase 2 T2: the reader for its own Super Charge');
      st.msg = partner ? 'Phase 2 T2: the page moved here by itself after phase 2 T1 (Peach Beam, Goombario\'s Charge). Super Charge whenever you like.'
        : 'Phase 2 T2: the page moved here by itself (this menu came after Bowser\'s turn: Goombario\'s T1 hide was not seen).';
      if (typeof render === 'function') render(); }
    return; }
  if (FBNB.ph === 1) {
    // v270: a phase 1 turn picked by hand with the bar up: the next hide is still that turn's (its menu, or Goombario's after it)
    if (FBNB.pend) { FBNB.pend = false; if (upMs >= FBNB_TURN_UP_MS || FBNB.turn <= 1) FBNB.mh = t; else FBNB.pt = t; slog('fbnbPickHide', { at: Math.round(t), upMs: Math.round(upMs), phase: 1, turn: FBNB.turn }); return; }
    if (upMs >= FBNB_TURN_UP_MS) { FBNB.turn++; FBNB.mh = t; FBNB.pt = null; FBNB.sc = null; slog('fbnbTurn', { phase: 1, turn: FBNB.turn, at: Math.round(t), upMs: Math.round(upMs) }); }
    else FBNB.pt = t;
    return; }
  if (!z) return;
  FBNB.ph = 2; FBNB.turn = z.nbg;
  const scHere = FBNB.sc != null && FBNB.scStep === routeStep && t > FBNB.sc;
  // a tentative T2 (no phase 2 seen first) refuted: after its Super Charge, Bowser's turn and Mario's next menu with no Goombario hide
  if (FBNB.tent && z.nbg === 2 && scHere && FBNB.pt == null && upMs >= FBNB_TURN_UP_MS && !fbnbPlanDue(t) && jh >= 0) {
    FBNB.ph = 1; FBNB.turn = 2; FBNB.mh = t; FBNB.pt = null; FBNB.tent = false; FBNB.t1At = FBNB.scHide; FBNB.sc = null;
    slog('fbnbTurn', { phase: 1, turn: 1, at: Math.round(FBNB.scHide || 0), retro: true }); slog('fbnbTurn', { phase: 1, turn: 2, at: Math.round(t), upMs: Math.round(upMs) });
    fbnbGo(jh, 'phase 1 after all (Bowser moved after the Super Charge with no Goombario turn: that was phase 1 T1; this is T2\'s menu)', t);
    return; }
  if (scHere && upMs < FBNB_TURN_UP_MS) { FBNB.pt = t; if (FBNB.tent) { FBNB.tent = false; slog('fbnbTentOk', { at: Math.round(t) }); } }
  const gch = (z.nbgMove === 'charge' || z.nbgMove === 'headbonk') && !z.nbgCarry, dn = z.nbgMove === 'donothing' && !z.nbgCarry, nxt = routeStep + 1;
  if (!(gch || dn) || !RT()[nxt] || typeof FB2 === 'undefined' || typeof CHG === 'undefined' || FB2.box || FB2.boxPend || FB2.pObs != null) return;
  // v270 (console 12-12 16:01: the route moved to T2 a hide early - on the Peach Beam's - so Goombario's T1 Charge hide was taken for Mario's
  // T2 menu and Mario's real T2 menu, after Bowser's turn, for Goombario's T2 Charge: T2's Super Charge then read as T3's): Goombario acts right
  // after Mario, before Bowser, so a hide after Bowser's turn (bar up FBNB_TURN_UP_MS+) with no read on the turn is Mario's menu, not his: the
  // "menu" seen before it was not this turn's. The route stays and this hide is the turn's menu (fbnbMenuAgain). window.__fbnbNoMenuAgain:
  // v268 (the turn moved on).
  if (gch && FB2.nbgMenuSeen && (!CHG.trig || CHG.trig.fal) && !['capture', 'maps', 'search', 'locked', 'nolock', 'failed'].includes(CHG.state) && upMs >= FBNB_TURN_UP_MS && !fbnbPlanDue(t) && !window.__fbnbNoMenuAgain && !window.__fbnbV268) {
    slog('fbnbMenuAgain', { at: Math.round(t), upMs: Math.round(upMs), step: routeStep, turn: z.nbg });
    FBNB.moveT = null; FBNB.pt = null; st.msg = 'Phase 2 T' + z.nbg + ': this menu came after Bowser\'s turn, so it is T' + z.nbg + '\'s (the hide before it was Goombario\'s last turn).'; if (typeof render === 'function') render(); return; }
  // T2-T4 with no read on the turn: Mario's menu was seen (fb2NbgMenuHide), so this hide is Goombario's: the turn is done
  if (gch && FB2.nbgMenuSeen && (!CHG.trig || CHG.trig.fal) && !['capture', 'maps', 'search', 'locked', 'nolock', 'failed'].includes(CHG.state)) {
    slog('fbnbTurnNoRead', { at: Math.round(t), upMs: Math.round(upMs), from: routeStep, to: nxt, turn: z.nbg });
    if (window.__fbnbNoResync) return;
    FBNB.moveT = t; cancelBeeps(); if (st.plan && st.plan.prof === 'fb2') st.plan = null; setStep(nxt);
    st.msg = 'T' + z.nbg + ' done (Goombario\'s hide; its Super Charge was not read): now T' + (z.nbg + 1) + '.'; if (typeof render === 'function') render(); return; }
  // v330 (console 12-17 17:16 T4: no plan, the runner waited 23 s on Goombario's Headbonk target screen; the Headbonk's hide, 778 frames after
  // the Super Charge, ended the turn here with no confirm, so T4's states never went on to T5): on a locked T2-T4 the first hide after the
  // turn's Super Charge with no Goombario hide since is his, however late (up to FB2_NBG_CLATE): it is read as his confirm (fb2NbgHide). His
  // turn comes right after Mario's and before Bowser's, and every one of his T2-T4 moves hides the bar. window.__fbnbLateOld: v329
  // (not Press A's Charge turns: there nothing is planned before his confirm, so nothing makes the runner wait; a late hide there stays the turn's end)
  if (gch && !window.__fbnbLateOld && !fb2BoxMode(z) && CHG.trig && CHG.state === 'locked' && FB2.on && scHere && (FBNB.pt == null || FBNB.pt < FBNB.sc) && typeof fb2Pic === 'function') {
    const c = fb2Pic(t) - FB2_NBG_HIDE;
    if (c > FB2_NBG_CMAX && c <= FB2_NBG_CLATE) { FBNB.pt = t; FB2.nbgLateOk = t; slog('fbnbLateOwn', { at: Math.round(t), upMs: Math.round(upMs), c: +c.toFixed(1), step: routeStep, turn: z.nbg, due: fbnbPlanDue(t) }); return; } }
  // a hide past Goombario's confirm window after the turn's read: the turn is over (his very late input, or the next menu)
  // (T7 / T8: Goombario's Do Nothing / the popup close gives no hide, so a hide after Bowser's turn past that window is the next menu)
  if (CHG.trig && ['locked', 'nolock', 'failed'].includes(CHG.state) && typeof fb2Pic === 'function' && fb2Pic(t) - FB2_NBG_HIDE > FB2_NBG_CMAX && !fbnbPlanDue(t) && (gch || upMs >= FBNB_TURN_UP_MS)) {
    slog('fbnbTurnLate', { at: Math.round(t), upMs: Math.round(upMs), c: +(fb2Pic(t) - FB2_NBG_HIDE).toFixed(1), from: routeStep, to: nxt, state: CHG.state });
    if (window.__fbnbNoResync) return;
    // v304 (console 12-17 17:16 T4: this hide moved the route to T5 and the same hide, read as a confirm 50 ms on, moved it to T6): the hide
    // that moved the route is not the next turn's confirm (fb2Confirm's FB2_NBG_SAME_MS guard)
    FB2.nbgStepT = t;
    FBNB.moveT = t; cancelBeeps(); if (st.plan && st.plan.prof === 'fb2') st.plan = null; setStep(nxt);
    if (typeof chgReset === 'function' && !RT()[nxt].nbgCarry) chgReset('the turn is over (a late hide)');
    if (typeof render === 'function') render(); }
}
/* v262: a Super Charge burst counts only right after a bar hide (Mario's menu); false: not a Super Charge (no read started) */
function fbnbTrigOk(t) {
  const s = fbnbS(); if (!fbnbRouteOn() || !fbnbOnStep(s) || window.__fbnbNoGate) return true;
  if (FBNB.last == null || t - FBNB.last <= FBNB_SC_MS) return true;
  if (fbnbTrigOk.lastLog == null || t - fbnbTrigOk.lastLog > 1000) { fbnbTrigOk.lastLog = t; slog('fbnbNotSC', { at: Math.round(t), afterHideMs: Math.round(t - FBNB.last), step: routeStep }); }
  return false;
}
/* v262: a Super Charge read (its burst kept the shape): which turn it is. Returns 'p1' (drop it: phase 1, or not a Super Charge),
 * 'p2' (the route moved to phase 2 T2 with it) or null (not the holding step) */
function fbnbSC(tTrig, ncc) {
  const s = fbnbS(); if (!fbnbOnStep(s)) return null;
  const h = FBNB.last;
  if (h != null && tTrig - h > FBNB_SC_MS) { slog('fbnbNotSC', { at: Math.round(tTrig), afterHideMs: Math.round(tTrig - h), step: routeStep, read: true }); return s.fbnbP1 ? 'p1' : null; }
  FBNB.sc = tTrig; FBNB.scHide = h; FBNB.scStep = routeStep;
  if (s.nbg) { if (FBNB.moveT != null && h === FBNB.moveT && typeof FB2 !== 'undefined') { FB2.nbgMenuSeen = true; slog('fbnbMenuAfterMove', { at: Math.round(h) }); } return null; }
  const n = FBNB.hides, gap = FBNB.gapAt != null, okN = ncc == null || ncc >= FBNB_P2_NCC;
  let p2 = false, tent = false;
  if (FBNB.ph === 0) { if (gap && n <= 1) p2 = false; else { p2 = okN; tent = true; } }     // v232 / v262: no break seen (or hides since one) - Mario's spot as before, tentative
  else if (FBNB.ph === 1) { if (FBNB.turn >= 2) { p2 = okN; tent = true; } }     // phase 1 T1 again (dropped); after T1 a Super Charge is phase 2's (a save loaded with no break), tentative
  else { p2 = okN; tent = FBNB.turn !== 1; }     // phase 2 T1 seen: T2's Super Charge
  if (p2) { const j = RT().findIndex(x => x.nbg === 2); slog('fbnbPhase2', { ncc: ncc != null ? +(+ncc).toFixed(2) : null, to: j, hides: n, gap, tent });
    if (j >= 0) { FBNB.ph = 2; FBNB.turn = 2; FBNB.pt = null; FBNB.tent = tent; FBNB.moved = true; setStep(j); FBNB.scStep = routeStep; fbnbShow(); } return 'p2'; }
  FBNB.p1At = typeof performance !== 'undefined' ? performance.now() : 0; slog('fbnbPhase1Charge', { ncc: ncc != null ? +(+ncc).toFixed(2) : null, hides: n, gap, ph: FBNB.ph, turn: FBNB.turn });
  if (FBNB.ph === 0 || (FBNB.ph === 1 && FBNB.turn <= 1)) { FBNB.t1At = h != null ? h : FBNB.p1At; FBNB.ph = 1; FBNB.turn = 1; FBNB.p2At = null; slog('fbnbTurn', { phase: 1, turn: 1, at: Math.round(FBNB.t1At) }); }     // v261: phase 1 T1's Charge (the 1st menu after the arena's break)
  fbnbMsg(); fbnbShow(); return 'p1';
}
function fbnbMsg() {
  const s = fbnbS(); if (!s || !s.fbnbP1) return;
  const o = fbnbNow();
  if (o && o.ph === 2) st.msg = 'Phase 2 ' + fbnbTurnText(o).replace(/^Phase 2 /, '') + ' (nothing beeped): no need to step. The page moves to T2 by itself after Goombario\'s Charge.';
  else if (o && o.ph === 1) st.msg = fbnbTurnText(o) + ' (nothing beeped in phase 1): no need to step. The page follows the turns and moves to phase 2 by itself.';
  else if (FBNB.gapAt != null) st.msg = 'Final Bowser T1 (after a break): your Super Charge now is phase 1 T1, a Peach Beam phase 2 T1. No need to step.';
  else return;
  if (typeof render === 'function') render();
}
/* v217 / v232 / v262: a Super Charge read on the holding step (charge_live.js chgSolve); on the phase 2 steps it marks the turn's Super Charge */
function fbnbHold(ncc) {
  const s = fbnbS(); if (!fbnbOnStep(s)) return null;
  if (s.nbg) { if (typeof chgP === 'function' && chgP().id === 'fb2' && typeof CHG !== 'undefined' && CHG.trig) fbnbSC(CHG.trig.t, ncc); return null; }
  return fbnbSC(typeof CHG !== 'undefined' && CHG.trig ? CHG.trig.t : (FBNB.last != null ? FBNB.last + 500 : 0), ncc);
}
/* v304 (console 12-17 17:16: the runner picked phase 1 T1 in the field before the fight; the fight's own start, a break, was then taken for
 * the phase change (phase 2 T1), and phase 1's T1 Super Charge for phase 2 T2's: the route moved to T2 and that Charge was read as phase 2's): Bowser's
 * shaking line plays right before phase 1, so seen on this route it puts the count before the fight (phase 0): the next break is the fight's start */
function fbnbLineSeen() {
  if (typeof FBNB === 'undefined' || !fbnbRouteOn()) return;
  const was = { ph: FBNB.ph, turn: FBNB.turn }; Object.assign(FBNB, { ph: 0, turn: 1, t1At: null, p2At: null, tent: false, moved: false, pt: null, sc: null });
  slog('fbnbLineSeen', { was, why: 'phase 1\'s shaking line: the fight starts next' });
}
/* v262: a click: the count takes the clicked turn (a click to the holding step in phase 2: T1 again, a save loaded) */
function fbnbClick(i) {
  const z = typeof isRoute === 'function' && isRoute() && RT()[i]; if (!z) return;
  if (z.nbg && z.nb) { Object.assign(FBNB, { ph: 2, turn: z.nbg, tent: false, pt: null, moved: true }); slog('fbnbClick', { to: i, ph: 2, turn: z.nbg }); }
  else if (z.fbnbP1) { if (FBNB.ph === 2) Object.assign(FBNB, { turn: 1, moved: false, tent: false, hides: Math.min(FBNB.hides, 1) }); slog('fbnbClick', { to: i, ph: FBNB.ph, turn: FBNB.turn }); }
}
/* v270 (the runner: "why can i not select t2, t3 of phase 1, and t1 of phase 2?"): phase 1 T1-T3 and phase 2 T1 share the holding step, so
 * their route lines had nothing to click. Each is a chip now (page_template.html, data-fbnbt '1.1' / '1.2' / '1.3' / '2.1'): a pick puts the
 * route on the holding step and the count on that turn. Picked with the status bar up (a menu open, or Bowser's turn before it), the next
 * hide is still the picked turn's (its menu, or Goombario's hide after it: FBNB.pend; phase 2 T1: its 2 hides to come); picked with the bar
 * hidden (the turn's action playing), the next menu is the next turn's (phase 2 T1: the Peach Beam's hide done, Goombario's next moves to T2). */
function fbnbPick(key) {
  const m = /^([12])\.(\d+)$/.exec(String(key || '')); if (!m || !(typeof isRoute === 'function' && isRoute())) return false;
  const ph = +m[1], n = +m[2], jh = fbnbHoldIdx(); if (jh < 0) return false;
  const up = typeof V !== 'undefined' && !!V.hudUp;
  if (routeStep !== jh) { if (typeof userStep === 'function') userStep(jh); else setStep(jh); }
  Object.assign(FBNB, { ph, turn: n, tent: false, pt: null, sc: null, moved: false, moveT: null, mh: null, resync: null, pend: ph === 1 && up });
  if (ph === 1) { FBNB.p2At = null; if (n === 1) FBNB.t1At = null; }
  else { FBNB.hides = up ? 0 : 1; if (FBNB.gapAt == null) FBNB.gapAt = FBNB.last != null ? FBNB.last : 0; }
  cancelBeeps(); if (st.plan && st.plan.prof === 'fb2') st.plan = null;
  if (typeof chgReset === 'function' && typeof CHG !== 'undefined' && !['idle', 'armed', 'capture', 'maps', 'search'].includes(CHG.state)) chgReset('turn picked by hand');
  slog('fbnbPick', { key: ph + '.' + n, up, step: routeStep });
  st.msg = 'Picked ' + fbnbTurnText(fbnbNow()) + ': the page follows the turns from here (no need to click again).';
  fbnbShow(); if (typeof applyProfile === 'function') applyProfile(); else if (typeof render === 'function') render(); return true;
}
/* v208: a new Normal Boots Goombario Close Call turn: a fresh Super Charge read (the last turn's attack shares stay for the flags) */
function fb2NbgEnter(was, now) {
  const a = RT()[was], b = RT()[now]; if (!b || !b.nbg || b.turn !== 'fb2_k' || was === now || (a && a.nbg === b.nbg)) return;
  FB2.nbgWaveOff = false;     // v257 (fb2NbgGoalKey)
  if (b.nbg === 2) { FB2N = { vc: null, extra: 0 }; FB2.nbgNoCarry = null; }     // v257: a new phase 2 (v330: no carry reason)
  FB2NBG_IN[now] = performance.now();     // v235
  if (b.nbgCarry) { Object.assign(FB2, { nbgJ: null, on: false, hyps: null, plan: null, plans: [], topH: null, topHN: null });     // T5: T4's states go on (no read)
    const T = FB2.t7; let jl = false;
    if (b.nbg === 6 && T && T.states && T.states.length) {      // v225: T5's carried states split by its wave (Goombario KO'd or up)
      const ko = fb2NbgWave() === 5, keep = T.states.filter(o => !!o.a.wave === ko); if (keep.length) T.states = keep;
      if (ko) { jl = true; Object.assign(FB2, { on: true, hyps: [] }); Object.assign(T, { plan: null, next: null, edgeLogged: null, workLogged: null, pLucky: 1 }); } }     // (Goombario KO'd: the wave happened, its states are all there is: no background for the rest)
    slog('fb2NbgTurn', { from: a && a.nbg, to: b.nbg, carry: T && T.states ? T.states.length : 0, jelly: jl }); return; }
  FB2.box = null; FB2.boxC = null; FB2.boxPend = null; FB2.nbgMenuSeen = false;     // v214; v232; v255
  slog('fb2NbgTurn', { from: a && a.nbg, to: b.nbg, move: b.nbgMove }); if (FB2.keepRead) FB2.keepRead = false; else if (typeof chgReset === 'function' && !(a && a.fbnbP1)) chgReset('Normal Boots Goombario T' + b.nbg);     // v249: a read kept over a step back by hand (userStep)     // v217: from Phase 1's holding step the read in hand is T2's
}
const FB2_NBG_SAME_MS = 1500;
function fb2Confirm(tObs, cRead) {
  fb2SetPSync();     // v338: the last confirm's states first
  if (FB2PJ.job && !FB2PJ.busy && FB2PJ.now == null && !FB2PJ.job.nbg) fb2Sync();     // v327: a pending plan job first (v330: a Normal Boots one is dropped below, once this is the lever)
  const zc = fb2Nbg(); if (zc && (zc.nbgMove === 'charge' || zc.nbgMove === 'headbonk') && cRead == null) return;      // v208: his Charge is read off the bar (fb2NbgHide)
  // v211 (console 2026-12-01 16:17: T4's Headbonk target A, read off the bar, moved the route to T5, and the same target screen's close,
  // 4 frames later, was taken for T5's Do Nothing: the route skipped to T6): a Normal Boots Goombario step ignores a confirm within
  // FB2_NBG_SAME_MS of the confirm that moved the route onto it (each turn's own inputs are seconds apart)
  if (zc && FB2.nbgStepT != null && tObs - FB2.nbgStepT < FB2_NBG_SAME_MS) { slog('fb2ConfirmSame', { at: Math.round(tObs), afterMs: Math.round(tObs - FB2.nbgStepT), step: routeStep }); return; }
  if (!CHG.trig) { slog('fb2ConfirmNoTrig', { at: Math.round(tObs) }); if (typeof FB2HP5 !== 'undefined' && !fb2BackupOn()) { FB2HP5.c5 = tObs; FB2HP5.tHit = null; FB2HP5.dt = null; } return; }     // v181: T5's Do Nothing, for the hit's time
  const c = cRead != null ? cRead : fb2Pic(tObs) - (typeof fb14Van === 'function' ? fb14Van('S') : -1.4), P = FB2.plan && FB2.plan.k != null && !FB2.plan.unsure ? FB2.plan : null;     // v253: a held (unsure) plan was never beeped: no press error from it
  // v109 (console fb0722 T5: a Strategies-like close 87 frames after a false trigger moved the route to T7): without a T6 lock, a
  // close before FB2_PMIN - 20 frames after the trigger is not the Do Nothing (console Do Nothing confirms: 149-392)
  if (!FB2.on && c < FB2_PMIN - 20) { slog('fb2ConfirmTooEarly', { c: +c.toFixed(2) }); return; }
  fb2NbgPlanDrop('the lever pressed');
  slog('fb2Confirm', { c: +c.toFixed(2), planned: P ? P.k : null, err: P ? +(c - P.k).toFixed(2) : null });
  if (P && Math.abs(c - P.k) <= 5 && typeof calNote === 'function') { const SP = st.plan && st.plan.prof === 'fb2' && !st.plan.stopped ? st.plan : null; if (SP && SP.mix) calNote('fb2', SP.mix.p); }     // v203
  if (P && Math.abs(c - P.k) <= 5 && typeof fb14PressAdd === 'function') { const L = fb14PressAdd(c - P.k - (P.bias || 0)); slog('fb2PressBias', { n: L.length, bias: +fb2Bias().toFixed(2) }); const SP = st.plan && st.plan.prof === 'fb2' && st.plan.target === P.k ? st.plan : null, wk = typeof pressShow === 'function' ? pressShow(SP, c, fb2LeverName(zc)) : null; if (typeof leverPressNote === 'function') leverPressNote(fb2LeverName(zc), c - P.k, 'fb14', wk); }
  FB2.lastPlanK = P ? P.k : null;     // v209 (fb2Gch: the rays' confirm frame against the plan's)
  FB2.pObs = c; FB2.pT = tObs; FB2.hpw = null; cancelBeeps(); if (st.plan && st.plan.prof === 'fb2') st.plan = null;
  // v146 (console 11-24 20:56: T6's Charge did not lock, Bowser's Fire Breath took the Life Shroom, and the page never knew: the HP watch
  // and the outcome hang on T7's states): without a lock T6's outcome is still read off the HP, on no states (a hit -> the backup ending)
  if (!FB2.on && !FB2.t7) { FB2.t7 = { states: [], pLucky: 0, noLock: true }; slog('fb2NoLockWatch', { at: Math.round(tObs) }); if (zc) fb2NbgNoCarrySet(zc, 'T' + zc.nbg + '\'s Super Charge did not lock'); }
  if (zc && !FB2.on && CHG.trig && ['capture', 'maps', 'search'].includes(CHG.state)) { FB2.lateC = { c, step: routeStep, trigT: CHG.trig.t }; slog('fb2ConfirmBeforeLock', { c: +c.toFixed(2), step: routeStep, state: CHG.state }); }     // v234 (fb2LateLock)
  if (zc) FB2.nbgStepT = tObs;     // v211
  const fb2Move = () => {
  if (typeof isRoute === 'function' && isRoute() && RT()[routeStep] && RT()[routeStep].turn === 'fb2_k') { const i = RT()[routeStep].nbg ? routeStep + 1 : RT().findIndex((x, j) => j > routeStep && x.turn === 'fb2_pb'); /* v114: the next one (T7 main / T8 backup); v208: Normal Boots Goombario, the next turn */ if (i >= 0) { slog('fb2StepByConfirm', { from: routeStep, to: i }); setStep(i); } }
  };
  if (zc && FB2.on && fb2SetPSliced(zc)) { fb2SetPJob(c, zc, fb2Move); return; }     // v338: in slices, the route moved on after the last (fb2SetPJob)
  if (zc && FB2.on) fb2SetP(c, zc);     // v208: before the route moves on (the next turn's entry re-arms the reader and clears this one)
  fb2Move();
  if (FB2.on && !zc) fb2SetP(c);
}
/* v125 (console 13:37: a T6 lock on 2370 hypotheses - each T6 plan took 2.1 s, its own press time passed before it was out ("beepsNoFit",
 * "target passed"), and the confirm's states, 60866 of them, held the page 1.5 s, so the HP watch saw no picture before the Close Call
 * test and the hit - Mario's Life Shroom - was never read): the T6 / backup T7 Do Nothing plans run on FB2_HMAX hypotheses sampled by weight (the confirm's states keep every one, faster) */
const FB2_HMAX = 400;
function fb2TopHyps() {     // a systematic sample by weight (each kept one standing for an equal share), so the odds stay those of the whole set
  const H = FB2.hyps || []; if (H.length <= FB2_HMAX) return H;
  if (FB2.topH && FB2.topH.src === H) return FB2.topH.list;
  const tot = H.reduce((a, h) => a + h.w, 0), step = tot / FB2_HMAX, out = []; let acc = 0, next = step / 2;
  for (const h of H) { acc += h.w; while (acc >= next && out.length < FB2_HMAX) { out.push(Object.assign({}, h, { w: step })); next += step; } }
  FB2.topH = { src: H, list: out }; return out;
}
/* v182 (diagnostic, the e2e's true seeds only, window.__fb14seeds): how many of the T6 seeds / T7 states are the game's, and their weight share */
function fb2Truth(at) {
  const T = window.__fb14seeds; if (!T || (FB2.d14 == null && T.off2 == null)) return;
  const base = f => (T.off2 != null ? f - T.off2 : f + FB2.d14 - T.off), ix = f => { const i = base(f); return i >= 0 && i < T.s.length ? T.s[i] >>> 0 : null; };
  if (at === 'lock6' && FB2.hyps) { const pos = new Map(); T.s.forEach((v, i) => { if (!pos.has(v >>> 0)) pos.set(v >>> 0, []); pos.get(v >>> 0).push(i); }); const dh = {};
    for (const h of FB2.hyps.slice(0, 400)) for (const i of pos.get(h.s >>> 0) || []) { const d = i - base(61); if (Math.abs(d) <= 400) dh[d] = (dh[d] || 0) + 1; }
    slog('fb2TruthOff', { deltas: dh, off2: T.off2, d14: FB2.d14 }); }     // a seed of the lock found in the truth: its frame against the one expected
  let n = 0, nt = 0, w = 0, wt = 0;
  if (FB2.t7 && FB2.t7.states && FB2.t7.states.length) for (const o of FB2.t7.states) { n++; w += o.w; if ((o.a.S.s >>> 0) === ix(o.a.T + 1 + (o.l || 0))) { nt++; wt += o.w; } }
  else if (FB2.hyps) for (const h of FB2.hyps) { n++; w += h.w; if (FB2_LAGS.some(([l]) => (h.s >>> 0) === ix(61 + l))) { nt++; wt += h.w; } }
  slog('fb2Truth', { at, n, trueN: nt, trueShare: w ? +(wt / w).toFixed(4) : 0 });
  // v183 (diagnostic, e2e b7000002: the true seed 81% at the T6 lock, 15% at T7's plan with no bolt read): where the T7 states' weight
  // sits against the true ones', by lag, press shift and T6 attack (the seed true, its frame wrong: "seedOnly")
  if (FB2.t7 && FB2.t7.states && FB2.t7.states.length && (at === 'planT7' || at === 'atk6' || at === 'set7')) {
    const by = {}, add = (k, v, o, t) => { const b = by[k] || (by[k] = {}), c = b[v] || (b[v] = [0, 0]); c[0] += o.w; if (t) c[1] += o.w; };
    const seeds = new Set(); for (const o of FB2.t7.states) if ((o.a.S.s >>> 0) === ix(o.a.T + 1 + (o.l || 0))) seeds.add(o.h);
    let so = 0; for (const o of FB2.t7.states) { const t = (o.a.S.s >>> 0) === ix(o.a.T + 1 + (o.l || 0)); if (!t && seeds.has(o.h)) so += o.w;
      if (seeds.has(o.h)) { add('l', o.l, o, t); add('d', o.P - Math.round(FB2.pc || 0) + o.l, o, t); add('atk', o.a.atk, o, t); } }
    const r = b => Object.fromEntries(Object.entries(b).map(([k, [a, t]]) => [k, [+(a / w).toFixed(4), +(t / w).toFixed(4)]]));
    slog('fb2TruthWhy', { at, seedOnly: +(so / w).toFixed(4), trueHyps: seeds.size, l: r(by.l || {}), d: r(by.d || {}), atk: r(by.atk || {}) }); }
}
/* v253 (diagnostic, the e2e's true seeds only): at a T7 plan, the true states after the coin prune - kept or cut, their coin errors,
 * their share of the kept weight - against the doubt; logged when the doubt moves by 0.2 or more, or on a "No edge" */
function fb2TruthPrune(S, cNow) {
  const T = window.__fb14seeds; if (!T || !FB2.t7 || !FB2.t7.states) return;
  const base = f => (T.off2 != null ? f - T.off2 : f + FB2.d14 - T.off), ix = f => { const i = base(f); return i >= 0 && i < T.s.length ? T.s[i] >>> 0 : null; };
  const isT = o => (o.a.S.s >>> 0) === ix(o.a.T + 1 + (o.l || 0));
  const all = FB2.t7.states.filter(isT), kept = S.filter(isT), sw = S.reduce((a, o) => a + o.w, 0), kw = kept.reduce((a, o) => a + o.w, 0);
  const d = S.doubt != null ? S.doubt : 1, last = FB2.t7._tpD;
  if (last != null && Math.abs(d - last) < 0.2 && d < 0.5) return; FB2.t7._tpD = d;
  const errs = {}; for (const o of S) if (isT(o)) errs[o.err] = (errs[o.err] || 0) + 1;
  // the heaviest true state's predicted shines since the coin's cut (its own idle run, as fb2Prune keeps it) against the taps: which shine was missed, which tap is false
  let tb = null; for (const o of FB2.t7.states) if (isT(o) && (!tb || o.w > tb.w)) tb = o;
  const tsh = tb && tb._idle ? tb._idle.S.coins.filter(c => c[1]).map(c => +(c[0] + tb.l).toFixed(1)).slice(-10) : null;
  slog('fb2TruthPrune', { c: +cNow.toFixed(1), doubt: +d.toFixed(3), states: S.length, trueAll: all.length, trueKept: kept.length, trueShare: sw ? +(kw / sw).toFixed(4) : 0, errs,
    taps: FB2.taps.slice(-8).map(x => +x.toFixed(1)), vis: FB2.vis.slice(-4).map(([a, b]) => [Math.round(a), Math.round(b)]), visFrom: FB2.visFrom != null ? Math.round(FB2.visFrom) : null, cut: FB2.t7.cutF != null ? FB2.t7.cutF : FB2.t7.outT != null ? +fb2Pic(FB2.t7.outT).toFixed(1) : null, trueShines: tsh, trueErr: tb ? tb.err : null });
}
/* v253 (diagnostic, the e2e's true seeds only): the bounces each kept true state gives on the plan's frame d-3..d+3, against the
 * kept false states' (are the true ones kept, and does the model give them the planned window) */
function fb2TruthRows(S, d) {
  const T = window.__fb14seeds; if (!T) return;
  const base = f => (T.off2 != null ? f - T.off2 : f + FB2.d14 - T.off), ix = f => { const i = base(f); return i >= 0 && i < T.s.length ? T.s[i] >>> 0 : null; };
  const isT = o => (o.a.S.s >>> 0) === ix(o.a.T + 1 + (o.l || 0)), rows = o => fb2PBRow(o, d - 3 - o.l, d + 3 - o.l).join('');
  const tr = S.filter(isT), fa = S.filter(o => !isT(o)), tot = S.reduce((a, o) => a + o.w, 0);
  const key = tr.length + '/' + S.length + '/' + d; if (FB2.t7._trK === key) return; FB2.t7._trK = key;
  slog('fb2TruthRows', { d, states: S.length, trueKept: tr.length, trueShare: tot ? +(tr.reduce((a, o) => a + o.w, 0) / tot).toFixed(4) : 0,
    true: tr.slice(0, 6).map(o => [rows(o), o.l, +(o.w / tot).toFixed(3)]), false: fa.slice(0, 6).map(o => [rows(o), o.l, +(o.w / tot).toFixed(3)]) });
}
/* v184 (e2e, 31 Do Nothing reads with the harness on the planned frame: T6 read -0.55 +- 0.15 off a lock not shifted, the backup T7
 * -0.25 .. -1.57; rounded, the true frame got 16 % of the press weight): the read's own fraction (FB2_READB on) places the shift table
 * (FB14_SHIFTS_S, interpolated), and a beeped plan's frame weighs in as the runner's press around its beeps (PRESS_ERR, over a floor
 * FB2_PLANW_FLOOR: a press off the beeps stays possible). Shifts are relative to round(c), as before. */
const FB2_READB = 0.55, FB2_PLANW_FLOOR = 0.25;
function fb2ReadShifts(c, shifts) {
  const F0 = Math.round(c), cc = c + FB2_READB, tab = new Map(shifts), at = x => { const a = Math.floor(x), f = x - a; return (tab.get(a) || 0.005) * (1 - f) + (tab.get(a + 1) || 0.005) * f; };
  const P = FB2.plan && FB2.plan.k != null && !FB2.plan.unsure && Math.abs(c - FB2.plan.k) <= 4 ? FB2.plan.k : null, PE = new Map(fb2PressErr());      // v240: the runner's spread around the beeps
  const out = []; let tot = 0; for (let d = -4; d <= 4; d++) { let w = at(F0 + d - cc); if (P != null) w *= FB2_PLANW_FLOOR + (PE.get(F0 + d - P) || 0); out.push([d, w]); tot += w; }
  const r = out.filter(([, w]) => w / tot >= 0.002).map(([d, w]) => [d, w / tot]); slog('fb2ReadShifts', { c: +c.toFixed(2), plan: P, w: Object.fromEntries(r.map(([d, w]) => [F0 + d, +w.toFixed(3)])) }); return r;
}
/* v209: Goombario's Charge rays (gch_live.js) after his confirm on a Normal Boots Goombario Charge turn: every state's seed before
 * the rays' first draw (the model to G + 14, then that frame's bolts), per confirm frame P the page holds; the read reweighs the
 * dodge states (FB2.t7) by its likelihood of (P, seed) and logs the confirm frame the rays give against the status bar's. */
function fb2GchSeed(h, P) {
  const r = NBG.turn({ s: h.s, nc: h.nc, inst: [] }, h.f0 || 61, { move: 'charge', G: P, vars: {}, ph: h.ph, stopAt: P + 14 });
  let s = r && r.S ? r.S.s : null; if (s == null) return null;
  for (let i = NBG.bolts(P + 14, h.ph[0], h.ph[1]); i; i--) s = R.randInt(s, 359)[0];
  return s >>> 0;
}
function fb2GchStart(c, z, out) {
  if (typeof gchStart !== 'function' || !out.length || !CHG.trig) return;
  const PW = new Map(), hs = new Map(); let tot = 0;
  for (const o of out) { PW.set(o.P, (PW.get(o.P) || 0) + o.w); tot += o.w; if (!hs.has(o.P)) hs.set(o.P, new Set()); hs.get(o.P).add(o.h); }
  const memo = new Map(), seedOf = (h, P) => { let m = memo.get(h); if (!m) memo.set(h, m = new Map()); if (!m.has(P)) m.set(P, fb2GchSeed(h, P)); return m.get(P); };
  const planK = FB2.lastPlanK, t7 = FB2.t7, T0 = CHG.trig.t, rate = fb2Rate(), D0 = fb2D0();     // the clock as it is now (the next turn's entry resets the reader)
  gchStart(c, { tag: 'fb2 T' + z.nbg, clock: t => 16 + D0 + (t - T0) / rate, Ps: [...PW].map(([P, w]) => [P, w / tot]),
    cands: P => [...(hs.get(P) || [])].map(h => seedOf(h, P)).filter(s => s != null),
    done: res => {
      const b = res.best; let w0 = 0, w1 = 0, wb0 = 0, wb1 = 0;
      const T7 = FB2.t7 === t7 ? t7 : FB2.t7 && FB2.t7.gchC === c ? FB2.t7 : null;     // v214, Press A: the read began at his confirm, the states came at his box A
      if (T7 && T7.states) { for (const o of T7.states) { const L = res.like(o.P, seedOf(o.h, o.P)); w0 += o.w; if (o.P === b.P) wb0 += o.w; o.w *= L; w1 += o.w; if (o.P === b.P) wb1 += o.w; } }
      slog('fb2Gch', { turn: z.nbg, bar: +(c - (planK != null ? planK : c)).toFixed(2), rays: b.P - (planK != null ? planK : Math.round(c)), planned: planK, ratio: res.ratio, ratioP: res.ratioP, bestPShare: w0 ? [+(wb0 / w0).toFixed(3), +(wb1 / (w1 || 1)).toFixed(3)] : null });
    } });
}
/* v338 (v330's open item: Normal Boots Goombario T4's Headbonk confirm held the page 140-160 ms in one task, 340-500 ms out of Danger):
 * fb2SetP is a generator (fb2SetPGen) that yields between hypotheses; fb2SetP runs it to the end (one task, as before), and fb2Confirm runs
 * a Normal Boots confirm with no box A (T4's Headbonk, T5-T8's Do Nothing) in slices of FB2_SETP_SLICE_MS (fb2SetPJob), the route moved on
 * only after the last slice. Every input the turn reads is the one at the confirm: the hypotheses, combos and flags are taken in the first
 * slice and Mario's HP (fb2NbgHpNow, the only live read inside) is held at the confirm's value; anything that would see the states first
 * (another confirm, a step, a lock, a reset) finishes the job at once (fb2SetPSync), and makePlan waits for it. The same states as one task
 * (test_v330_nbp2 7). window.__fb2SetPOneTask: one task, as v337. */
const FB2SJ = { job: null, busy: false, hpZ: null, hpV: null }, FB2_SETP_SLICE_MS = 30;
function fb2SetP(c, zArg) { const g = fb2SetPGen(c, zArg); while (!g.next().done); }
const fb2SetPSliced = z => !!(z && !window.__fb2SetPOneTask && !(FB2.box && FB2.box.A != null) && typeof setTimeout === 'function');
function fb2SetPRun(J, budget) {     // one slice (budget ms; Infinity: the rest); true when the turn's states are done
  const t0 = performance.now(); FB2SJ.busy = true; FB2SJ.hpZ = J.z; FB2SJ.hpV = J.hp; let done = false;
  try { do { done = J.g.next().done; } while (!done && performance.now() - t0 < budget); }
  finally { FB2SJ.busy = false; FB2SJ.hpZ = null; FB2SJ.hpV = null; }
  J.slices++; J.maxMs = Math.max(J.maxMs, performance.now() - t0); return done;
}
function fb2SetPEnd(J, why) { if (FB2SJ.job !== J) return; FB2SJ.job = null; slog('fb2SetPJob', { c: +J.c.toFixed(2), why, slices: J.slices, maxMs: Math.round(J.maxMs), wall: Math.round(performance.now() - J.t0) }); J.then(); }
function fb2SetPJob(c, z, then) {
  const J = { g: fb2SetPGen(c, z), z, hp: fb2NbgHpNow(z), c, then, t0: performance.now(), slices: 0, maxMs: 0 }; FB2SJ.job = J;
  const step = () => { if (FB2SJ.job !== J || FB2SJ.busy) return; let done = false; try { done = fb2SetPRun(J, FB2_SETP_SLICE_MS); } catch (e) { FB2SJ.job = null; throw e; } if (done) fb2SetPEnd(J, 'slices'); else setTimeout(step, 0); };
  step();
}
function fb2SetPSync() { const J = FB2SJ.job; if (!J || FB2SJ.busy) return; let done = false; try { done = fb2SetPRun(J, Infinity); } catch (e) { FB2SJ.job = null; throw e; } if (done) fb2SetPEnd(J, 'sync'); }
function* fb2SetPGen(c, zArg) {
  if (FB2PJ.job && !FB2PJ.busy && FB2PJ.now == null) fb2Sync();     // v327: a pending plan job first
  const zN = zArg !== undefined ? zArg : fb2Nbg(), b7 = !zN && fb2BackupOn(), F = zN ? fb2NbgFlags(zN) : fb2Flags(), out = [], shifts = typeof FB14_SHIFTS_S !== 'undefined' ? FB14_SHIFTS_S : [[0, 1]], F0 = Math.round(c);
  // every hypothesis (not fb2TopHyps' sample: a seed dropped here is gone for T7), its idle frames run once up to the earliest P and
  // stepped on from there (they were re-run from frame 61 for every lag / shift / flag: 60866 states held the page 1.5 s)
  const combos = []; for (const [l, wl] of FB2_LAGS) for (const [d, wd] of fb2ReadShifts(c, shifts)) combos.push({ P: F0 + d - l, l, w: wl * wd });
  combos.sort((x, y) => x.P - y.P);
  const Fk = JSON.stringify(F); FB2AI.fill = null;
  // v221 (console 18:29: the box A's states on 1182 seeds x the read's shifts x the lag x the box A's -1..+1 = 75302, the page held 6.5 s):
  // a box-A turn builds them on FB2_BOX_HMAX seeds drawn by weight and the confirm frames the box plan held
  const outC = !!(zN && !zN.nbgGoal && !fb2NbgDz(zN) && fb2NbgCarryNext(zN)); if (zN && !zN.nbgGoal && !fb2NbgDz(zN)) slog('fb2NbgOutOfDanger', { turn: zN.nbg, hp: fb2NbgHpNow(zN), carry: outC });
  const BXS = zN && FB2.box && FB2.box.A != null, HL = BXS ? fb2TopHypsN(FB2_BOX_HMAX).map(x => Object.assign(Object.create(x.h), { w: x.w, _h: x.h })) : FB2.hyps;
  for (const h of HL) { yield;     // v338: a slice may end here (fb2SetPJob)
    const S = { s: h.s, nc: h.nc, coins: [] }; let at = h.f0 || 61;
    if (zN) { let mP = null, mA = null; const cbs = BXS ? FB2.box.combos.slice().sort((x, y) => x.P - y.P) : h.lag != null ? fb2ReadShifts(c, shifts).map(([d, wd]) => ({ P: F0 + d - h.lag, l: h.lag, w: wd })).sort((x, y) => x.P - y.P) : combos;     // v208: T5's carried states, their own lag
      const BXA = FB2.box && FB2.box.A != null ? FB2.box.A : null;      // v214: his box A (clock), read with -1..+1
      for (const cb of cbs) { fb2Idle(S, at, cb.P, h.ph); at = Math.max(at, cb.P);
        if (BXA != null) { for (const [e, we] of FB2_BOX_SH) { const Pb = Math.round(BXA) + e - cb.l; for (const [so, co, wf] of F) out.push({ h, l: cb.l, P: cb.P, Pb, a: fb2AInbg(S, cb.P, h.ph, so, co, zN, Pb), w: h.w * cb.w * wf * we }); } continue; }
        if (zN.nbgGoal) { for (const [so, co, wf] of F) for (const [hp, wh] of fb2NbgHp(zN)) for (const x of fb2NbgTurnK(S, cb.P, { move: 'donothing', G: cb.P }, h.ph, so, co, zN, hp)) out.push({ h, l: cb.l, P: cb.P, a: x.a, w: h.w * cb.w * wf * wh * x.w }); continue; }     // v225: T7 / T8 with Goombario up
        if (outC && !window.__fb2SetPOld) { if (mP !== cb.P) { mP = cb.P; mA = fb2AInbgF(S, cb.P, h.ph, F, zN, null, [true, false]); } F.forEach(([so, co, wf], i) => [[true, FB2_NBG_GD], [false, 1 - FB2_NBG_GD]].forEach(([gd, wg], j) => out.push({ h, l: cb.l, P: cb.P, a: Object.assign({}, mA[i][j]), w: h.w * cb.w * wf * wg }))); continue; }     // v330 (fb2AInbgF)
        if (outC) { for (const [so, co, wf] of F) for (const [gd, wg] of [[true, FB2_NBG_GD], [false, 1 - FB2_NBG_GD]]) out.push({ h, l: cb.l, P: cb.P, a: fb2AInbg(S, cb.P, h.ph, so, co, zN, null, gd), w: h.w * cb.w * wf * wg }); continue; }     // v235
        if (!window.__fb2SetPOld) { if (mP !== cb.P) { mP = cb.P; mA = fb2AInbgF(S, cb.P, h.ph, F, zN); } F.forEach(([so, co, wf], i) => out.push({ h, l: cb.l, P: cb.P, a: Object.assign({}, mA[i]), w: h.w * cb.w * wf })); continue; }     // v330: a lever frame's turn once for every combo on it and every flag (fb2AInbgF)
        for (const [so, co, wf] of F) out.push({ h, l: cb.l, P: cb.P, a: fb2AInbg(S, cb.P, h.ph, so, co, zN), w: h.w * cb.w * wf }); } continue; }
    // v327: the combos on one frame P (another lag and shift) share its attacks, all flags at once (fb2AIAll); the T7 states each get their own
    // copy of it below (o.a: fb2PBRow keeps the state's rows on it), its run a.S shared (only read: fb2PB, fb2PBWin, fb2Prune0 copy it)
    let mP = null, mA = null; const AC = !b7 && combos.length && at <= combos[0].P + FB2_DNAI && !window.__fb2AINoCache ? fb2AIC(h, Fk) : null;     // (FB2AI: made ahead)
    for (const cb of combos) { if (!AC) { fb2Idle(S, at, cb.P + FB2_DNAI, h.ph); at = Math.max(at, cb.P + FB2_DNAI); }
      const As = b7 ? null : mP === cb.P ? mA : (mP = cb.P, mA = AC ? fb2AIAt(AC, h, cb.P, F) : fb2AIAll(S, cb.P + FB2_DNAI, h.ph, F, true));
      for (let fi = 0; fi < F.length; fi++) { const [so, co, wf] = F[fi], a = b7 ? fb2AI7(S, cb.P + FB2_DNAI, h.ph, so, co) : As[fi], w = h.w * cb.w * wf;
        if (b7 && (a.lucky || a.atk === 'fire' || a.atk === 'ko')) {     // v164: Fire Breath guarded carries (unguarded: a KO); v181: the Lightning too
          out.push({ h, l: cb.l, P: cb.P, a, w: w * (1 - FB2B_GUARD) }); out.push({ h, l: cb.l, P: cb.P, a: fb2AI7(S, cb.P + FB2_DNAI, h.ph, so, co, true), w: w * FB2B_GUARD }); }     // v134: guarded or not
        else out.push({ h, l: cb.l, P: cb.P, a, w }); } } }
  const tot = out.reduce((x, o) => x + o.w, 0), luck = out.reduce((x, o) => x + ((b7 ? o.a.ok7 : o.a.lucky) ? o.w : 0), 0) / tot;
  const atk = {}; out.forEach(o => { atk[o.a.atk] = (atk[o.a.atk] || 0) + o.w / tot; });
  const hitAtk = {}, hw = out.reduce((x, o) => x + (o.a.lucky ? 0 : o.w), 0); out.forEach(o => { if (!o.a.lucky) hitAtk[o.a.atk] = (hitAtk[o.a.atk] || 0) + o.w / (hw || 1); });
  // v216 (console 17:01: 1321 seeds at the T6 lock x the read's shifts x the lag = 19953 states, 6734 after the dodge; each T7 replan's coin
  // check took ~100 ms of them, 4 a second, and the page lagged): the dodge states drawn by weight down to FB2_T7_KEEP (each an equal share)
  let st7 = out.filter(o => o.a.lucky); if (st7.length > FB2_T7_KEEP) { const n0 = st7.length; st7 = fb2Resample(st7, FB2_T7_KEEP); slog('fb2T7Resampled', { from: n0, to: st7.length }); }
  if (!zN && !b7) for (const o of st7) o.a = Object.assign({}, o.a);     // v327: a T7 state's attack its own (as when each was made apart)
  FB2.t7 = { states: st7, pLucky: luck, atk, hitAtk, leg: zN ? 'nbg' : b7 ? 'b7' : 'main' };
  if (zN && zN.nbgGoal) fb2NbgAfterSet(out, zN);     // v225
  if (zN) fb2NbgNoCarrySet(zN);     // v330
  if (zN && zN.nbgGoal) fb2NbgChain(zN, atk);     // v257
  if (zN) { const la = {}, lw = out.reduce((x, o) => x + (o.a.lucky ? o.w : 0), 0); out.forEach(o => { if (o.a.lucky) la[o.a.atk] = (la[o.a.atk] || 0) + o.w / (lw || 1); }); FB2.nbgLast = { t: zN.nbg, atk: la }; slog('fb2NbgLast', FB2.nbgLast); }     // v208: the next turn's flags
  if (zN && zN.nbgMove === 'charge' && !(FB2.box && FB2.box.gch)) fb2GchStart(c, zN, out);     // v209: Goombario's rays, read after his confirm (v214: Press A started it at the confirm)
  if (FB2.box && FB2.box.gch) FB2.t7.gchC = c;
  slog('fb2P', { c: +c.toFixed(2), pLucky: +luck.toFixed(3), atk, planned: FB2.plan && FB2.plan.k }); fb2Show();
  FB2.pc = c; fb2Truth('set7');     /* v183 (diagnostic) */
}
/* the K plan: lucky per hypothesis x flags for every logic K, then the best time frame k in the rest of the window */
function fb2PlanK(kAt) {      // kAt (tests): plan as if the earliest beepable frame were kAt, no beeps
  if (FB2PJ.job && !FB2PJ.busy && FB2PJ.now == null) fb2Sync();     // v327: a pending plan job first
  if (kAt == null && typeof seriesHold === 'function' && seriesHold('fb2')) return st.plan;      // v106: a begun series plays out
  const t0 = performance.now(), H = FB2.hyps, F = fb2Flags(), now = performance.now();
  const kFirst = kAt != null ? kAt : Math.max(FB2_KMIN + 1, Math.ceil(fb2Pic(now + num('vlag')) + (FB2_BEEPS - 1) * FB2_GAP / fb2Rate() + 0.15 * 1000 / fb2Rate() + 2));
  const rows = [], K0 = Math.max(FB2_KMIN, Math.min(FB2_KMAX, kFirst - 3));   // per (h, flag): lucky for K = K0..137 and the AI result
  for (const h of H) for (const [so, co, wf] of F) {
    const S = { s: h.s, nc: h.nc }; fb2Idle(S, 61, K0 + 40, h.ph);
    const L = new Uint8Array(FB2_KMAX - FB2_KMIN + 1), A = [];
    for (let K = K0; K <= FB2_KMAX; K++) { const r = fb2AIK(S, K + 40, h.ph, so, co); L[K - FB2_KMIN] = r.lucky ? 1 : 0; A[K - FB2_KMIN] = r; fb2Frame1(S, K + 40, h.ph); }
    rows.push({ h, w: h.w * wf, L, A });
  }
  const luck = (row, K) => row.L[(K < FB2_KMIN || K > FB2_KMAX ? FB2_KMAX : K) - FB2_KMIN];
  const pcc = k => { let v = 0; for (const r of rows) for (const [l, wl] of FB2_LAGS) for (const [d, q] of PRESS_ERR) v += r.w * wl * q * luck(r, k + d - l); return v; };
  const tot = rows.reduce((a, r) => a + r.w, 0), cand = [];
  for (let k = kFirst; k <= FB2_KMAX - 1; k++) cand.push({ k, p: pcc(k) / tot });
  const blind = pcc(FB2_KMAX + 5) / tot;                         // no press: the popup closes by itself (K = 137)
  if (!cand.length) { const pl = { none: 'the lock came too late for the popup window (closes on +136)', blind, kFirst }; if (kAt != null) return pl; FB2.plan = pl; slog('fb2PlanK', { none: true, kFirst }); fb2Show(); return pl; }
  cand.sort((a, b) => b.p - a.p);
  // tie-break on the T7 windows: P(Close Call and 7+ with the best target-A frame in 1 s from the earliest), on a
  // sample of the states, for the k within 3 points of the best
  const top = cand.filter(c => c.p >= cand[0].p - 0.03).slice(0, 3), sub = rows.length > 24 ? rows.filter((r, i) => i % Math.ceil(rows.length / 24) === 0) : rows;
  const p7Of = c => {
    let v = 0, w = 0;
    for (const r of sub) for (const [l, wl] of FB2_LAGS) for (const [d, q] of PRESS_ERR) {
      const K = Math.min(FB2_KMAX, Math.max(FB2_KMIN, c.k + d - l)), K2 = c.k + d - l < FB2_KMIN ? FB2_KMAX : K, a = r.A[K2 - FB2_KMIN]; w += r.w * wl * q;
      if (!a || !a.lucky) continue; const D0 = a.menu + 45, b = fb2PBWin(a.S, a.T + 1, D0, 30, r.h.ph).map(x => (x >= fb2Goal() ? 1 : 0));
      let best = 0; for (let i = 1; i <= 30; i++) best = Math.max(best, 0.25 * b[i - 1] + 0.5 * b[i] + 0.25 * b[i + 1]); v += r.w * wl * q * best;
    }
    c.p7 = w ? v / w : 0;
  };
  const zP = fb2NbgPopup(fb2Nbg());     // v224: the Normal Boots popup lever: no T7 bounce tie-break (a.menu is not modelled)
  if (zP) for (const c of cand) c.p7 = 0; else for (const c of top) p7Of(c);
  top.sort((a, b) => (b.p + b.p7) - (a.p + a.p7)); let c = top[0];
  // v83, the perfect press (zwChoose's ppPick): a frame the Close Call works on for the states (the console lag 0 / 1
  // unseen, so weighed in), the centre of the widest run of such frames; the spread-weighted p kept for the log
  { const ppk = k => { let v = 0; for (const r of rows) for (const [l, wl] of FB2_LAGS) v += r.w * wl * luck(r, k - l); return v / tot; };
    const a = kFirst - 1, b = FB2_KMAX - 1, sh = []; for (let k = a; k <= b; k++) sh.push(k >= kFirst ? ppk(k) : 0);
    const pk = ppPick(sh, null, a, b, kFirst, b - kFirst, k => pcc(k) / tot, 'safe3'), q = cand.find(x => x.k === pk.target) || c;
    if (q.p7 == null) { if (zP) q.p7 = 0; else p7Of(q); } c = Object.assign({}, q, { pp: ppk(pk.target), win: pk.run.length }); }
  const tPress = fb2PressT(c.k), pl = { k: c.k, p: c.p, pp: c.pp, win: c.win, p7: c.p7, blind, tPress, kFirst, ms: Math.round(performance.now() - t0), states: rows.length,
    alt: cand.slice(0, 5).map(x => [x.k, +x.p.toFixed(3)]) };
  // v95: the edge rule (zwedge) on the popup beep too: a Close Call share under it is no plan (close the popup normally)
  if (zP ? !(pl.pp >= fb2Edge(fb2Txt().b) && pl.p > fb2Txt().b) : !(pl.pp >= num('zwedge'))) { const nl = { none: 'no popup frame gives ' + (zP ? fb2Txt().goal : 'Close Call') + ' for enough of the states (best ' + Math.round(100 * (pl.pp || 0)) + '% with a perfect press)', edge: true, blind, kFirst, pp: pl.pp, p: pl.p }; if (kAt != null) return nl; cancelBeeps(); FB2.plan = nl; slog('fb2PlanK', { none: 'edge', pp: +(pl.pp || 0).toFixed(3), p: +pl.p.toFixed(3), k: pl.k }); fb2Show(); return nl; }
  if (kAt != null) return pl;
  cancelBeeps(); if (typeof BEEP_STOP_MS !== 'undefined') playBeeps(tPress, FB2_BEEPS, FB2_GAP); else for (let i = 0; i < FB2_BEEPS; i++) beepAt(tPress - (FB2_BEEPS - 1 - i) * FB2_GAP, i === FB2_BEEPS - 1 ? 1320 : 880, i === FB2_BEEPS - 1 ? 0.12 : 0.06);     // v106: whole series only
  FB2.plan = pl; slog('fb2PlanK', FB2.plan); fb2Show(); return pl;
}
/* per picture after the lock: the popup ("+3", a bright box across the top middle: 320-space x 70..250, y 65..100) */
function fb2PopupBox() { const [SX, OX, SY, OY] = chgMap(); return { x: (OX + 80 * SX) / 1280, y: (OY + 70 * SY) / 720, w: 160 * SX / 1280, h: 25 * SY / 720 }; }
function fb2Frame(t, present) {
  if (!CHG.trig) return;
  fb2BoxTick(t, present);     // v214: Press A, his box A off the bar coming back
  if (!CHG.trig) return;      // v221 (console 18:29 frameError): the box A moved the route on and reset the reader
  if (FB2.kSeen == null) {
    const g = sample(fb2PopupBox(), 32, 8); let m = 0; for (let i = 0; i < g.length; i += 4) m += 0.299 * g[i] + 0.587 * g[i + 1] + 0.114 * g[i + 2]; m /= 256;
    const P = FB2.popup || (FB2.popup = { seen: false }), f = fb2Pic(t);     // the popup is up on frames 76 .. K + 1 (K <= 137)
    if (f > 145) { fb2SeenK(P.seen ? FB2_KMAX : null, P.seen ? 'popup (to the end)' : 'not seen'); return; }
    if (m > 85 && f > 70) { P.seen = true; P.lastOn = t; }
    else if (P.seen && t - P.lastOn < 400) fb2SeenK(Math.round(f - 2), 'popup', Math.min(Math.round(f - 2), Math.round(fb2Pic(P.lastOn)) - 1));   // pictures dropped in between: K from the last one with the popup on
    else if (!P.seen && present && f > 80) fb2SeenK(Math.round(f - 5), 'bar');   // the popup was missed: the bar comes back on K + 5
    return;
  }
  // the coin through Bowser's turn and the T7 menu
  fb2HpWatch(t, present); fb2B7Watch(t, present);
  if (!CHG.trig) return;      // v114: a hit read just now started the backup (chgReset)
  if (present && FB2.visFrom == null) FB2.visFrom = fb2Pic(t) + 30;
  if (!present && FB2.visFrom != null) { FB2.vis.push([FB2.visFrom, fb2Pic(t) - 4]); FB2.visFrom = null; }
}
function fb2SeenK(k, how, k0) {
  // v97: the popup A is no lever on the runner's route (Lakilester's Do Nothing is, fb2Confirm): its closing is logged and
  // starts the coin watch only; the route stays on T6 until the Do Nothing confirm (v93-v96 moved it to T7 here)
  FB2.kHow = how; FB2.kFrom = k0 != null ? k0 : k; slog('fb2Seen', { k, how }); if (k == null) { FB2.kSeen = -1; if (fb2NbgPopup(fb2Nbg())) fb2NbgSeenK(null, how); return; } FB2.kSeen = k;
  if (fb2NbgPopup(fb2Nbg()) && FB2.on) fb2NbgSeenK(k, how, k0); }
/* v224: the Normal Boots popup lever's close (T7 / T8, Goombario KO'd): the states as fb2SetK (Bowser's NB AI, the turn's goal), the next
 * turn's Body Slam / Claw flags, the press into the log, the route on (T7 -> T8 -> T9) */
function fb2NbgSeenK(k, how, k0) {
  const z = fb2Nbg(); if (!z) return; const P = FB2.plan && FB2.plan.k != null ? FB2.plan : null;
  if (k != null && FB2.on) {
    fb2SetK(k, how, k0);
    const la = {}, st7 = (FB2.t7 && FB2.t7.states) || [], lw = st7.reduce((x, o) => x + o.w, 0); st7.forEach(o => { la[o.a.atk] = (la[o.a.atk] || 0) + o.w / (lw || 1); }); FB2.nbgLast = { t: z.nbg, atk: la };
    slog('fb2NbgPopupK', { k, how, planned: P ? P.k : null, err: P ? +(k - P.k).toFixed(2) : null, pLucky: FB2.t7 ? +FB2.t7.pLucky.toFixed(3) : null });
  } else slog('fb2NbgPopupK', { k: null, how });
  cancelBeeps(); if (st.plan && st.plan.prof === 'fb2') st.plan = null;
  if (typeof isRoute === 'function' && isRoute() && RT()[routeStep] === z) { const i = routeStep + 1; if (RT()[i]) { slog('fb2StepByPopup', { from: routeStep, to: i }); setStep(i); } }
}
function fb2Tap(t) { if (CHG.trig && FB2.kSeen != null && FB2.kSeen >= 0) FB2.taps.push(fb2Pic(t) - 4.8); }      // the flash shows ~4.8 frames after the draw
function fb2SetK(k, how, k0) {      // the popup A on frame k (k0..k when pictures were dropped around the closing)
  FB2.kObs = k; FB2.kHow = how; const F = fb2Flags(), out = [], ks = [], zK0 = fb2Nbg(), zK = zK0 && zK0.nbgGoal && fb2NbgPopup(zK0) ? zK0 : null; for (let x = Math.min(k, k0 != null ? k0 : k); x <= k; x++) ks.push(x);
  for (const h of FB2.hyps) for (const [l, wl] of FB2_LAGS) for (const kk of ks) for (const [so, co, wf] of F) {
    const K = kk - l < FB2_KMIN ? FB2_KMAX : Math.min(FB2_KMAX, kk - l), S = { s: h.s, nc: h.nc, coins: [] }; fb2Idle(S, 61, K + 40, h.ph);
    if (zK) { for (const [hp, wh] of fb2NbgHp(zK)) for (const x of fb2NbgTurnK(S, K + 40, { move: 'popup', P: K }, h.ph, so, co, zK, hp)) out.push({ h, l, K, a: x.a, w: h.w * wl * wf / ks.length * wh * x.w }); continue; }     // v225
    const a = fb2AIK(S, K + 40, h.ph, so, co); out.push({ h, l, K, a, w: h.w * wl * wf / ks.length });
  }
  const tot = out.reduce((x, o) => x + o.w, 0), luck = out.reduce((x, o) => x + (o.a.lucky ? o.w : 0), 0) / tot;
  const atk = {}; out.forEach(o => { atk[o.a.atk] = (atk[o.a.atk] || 0) + o.w / tot; });
  FB2.t7 = { states: out.filter(o => o.a.lucky), pLucky: luck, atk };
  if (zK) fb2NbgAfterSet(out, zK);     // v225
  if (zK) fb2NbgNoCarrySet(zK);     // v330
  if (zK) fb2NbgChain(zK, atk);     // v257
  slog('fb2K', { k, k0: ks[0], how, pLucky: +luck.toFixed(3), atk, planned: FB2.plan && FB2.plan.k }); fb2Show();
}
/* the states left after the coin seen since K, weighed as the zero-wait tracker weighs its states (v72, zwLR): a seen
 * shine a state has (+-2 frames, a dropped picture reads it up to 3.5 late), a predicted shine inside a stretch with the
 * bar up that was not seen (a missed shine), a seen shine it does not have (a false one). v71 dropped a state on any one
 * of them. Returns the states with their weights (w) and the background's share (doubt, as zwDoubt). */
/* v123 (console 09:05, the backup T8 Power Bounce: "still no lock for the t8 bounce backup"; T7's Do Nothing beeped at 33%, pLucky
 * 0.21, then 13 s of "No edge" at doubt 0.96): the backup T7's outcome is not read (no HP watch there), so the wave / Star Rod
 * share stayed in the doubt. The T8 Power Bounce is only the route when Bowser used a Body Slam or a Claw (Mario in Danger, the
 * charges kept): on the T8 step the page plans on that branch, and says so. */
/* v123, withdrawn the same day (clip + log 09:26-09:28: Bowser's T7 Claw, Mario 1 HP, the T8 plan 69% at doubt 0.31 on 13 states
 * that gave 5 bounces on the pressed frame, ~0.4 frame early inside the 3-frame window; the bounce stopped at 4): the doubt the
 * unread T7 branch kept was the only thing between a wrong T8 state set and a beep at ~100%. Kept for the status line only. */
function fb2T8Assume() { return typeof fb2BackupOn === 'function' && fb2BackupOn() && typeof RT === 'function' && !!(RT()[routeStep] || {}).b8; }
/* v272 (console 12-12 17:18, Ultra Boots, Mario on 3 HP after T5: T6's Close Call dodged Bowser's Claw; the seed watch follows the Claw lineage
 * through Bowser's turn to the T7 hit, but the four coin shines in his turn and on the target screen (every 48 frames) fit none of the 1002
 * T7 states - the coin in Bowser's Claw / Body Slam turn is not modelled to the frame (v110's note: the turn after the Close Call test) -
 * so the doubt went 0.74 -> 0.99 and T7 said "No edge" for 32 s; without that coin the plan reached 63% 16 s on): after a dodge with the
 * attack seen not to be a Fire Breath, a coin that no state fits (doubt FB2_COINOFF_D or more, while the same states without the coin since
 * the cut sit under 0.5) is left out of T7's weighing (fb2T7CoinOff, once a turn; the plan says so). The Fire Breath branch (emulator-exact)
 * keeps the coin. window.__fb2CoinOffNo = true: as v271. */
const FB2_COINOFF_D = 0.5;
function fb2Prune(upto) {
  const K = fb2Prune0(upto), T7 = FB2.t7; if (!T7 || window.__fb2CoinOffNo || !(K.doubt >= FB2_COINOFF_D) || T7.atkSeen !== false || T7.outcome !== 'dodge' || fb2BackupOn()) { if (T7) T7.coinOff = false; return K; }
  const K0 = fb2Prune0(upto, true); if (!(K0.doubt < 0.5)) { T7.coinOff = false; return K; }
  T7.coinOff = true; K0.coinOff = true; if (!T7.coinOffLogged) { T7.coinOffLogged = true; slog('fb2T7CoinOff', { doubt: +K.doubt.toFixed(3), doubtNoCoin: +K0.doubt.toFixed(3), states: K0.length, taps: FB2.taps.filter(x => x < upto && x >= (T7.cutF != null ? T7.cutF : -1e9)).length }); }
  return K0;
}
function fb2Prune0(upto, noCoin) {
  const T7 = FB2.t7; if (!T7) return [];
  // v110 (hh, log v109b: the T6 Close Call dodged, then about 55 T7 replans at doubt 1 and no plan): the bar stays up through
  // Bowser's T6 turn after the Do Nothing (24 s there) and the coin seen in it (3 shines) fits no state: the turn after the Close
  // Call test is not in the model's coin (or its flashes read as shines). The coin counts from the T6 outcome read (the dodge seen,
  // 16 s after the confirm there), else FB2_T7_COIN_MS after the confirm; replayed: 93 states, doubt 0.02-0.37
  const okC = typeof CHG !== 'undefined' && CHG.trig, cut = T7.cutF != null ? T7.cutF : okC && T7.outT != null ? fb2Pic(T7.outT) : okC && FB2.pT != null ? fb2Pic(FB2.pT + (fb2BackupOn() ? 0 : FB2_T7_COIN_MS)) : -1e9;     // v114: the backup T7's turn is modelled to the T8 menu (fb2AI7): its coin counts from the confirm
  const vis = noCoin ? [] : FB2.vis.concat(FB2.visFrom != null ? [[FB2.visFrom, upto - 4]] : []).map(([a, b]) => [Math.max(a, cut), Math.min(b, upto - 4)]).filter(([a, b]) => b > a), taps = noCoin ? [] : FB2.taps.filter(x => x < upto && x >= cut);
  const Wd = 5.5 * (ZW_RHO + ZW_FALSE), Lm = (1 - FB_PMISS) / Wd, Lmiss = FB_PMISS, Lf = ZW_FALSE / (ZW_RHO + ZW_FALSE);
  const near = (x, f) => x - f >= -2 && x - f <= 3.5, out = []; let mx = 0, tot0 = 0;
  for (const o of T7.states) {
    tot0 += o.w;
    // v122: each state's idle run is kept and stepped on from where the last call stopped (it was re-run from the T7 menu for
    // every state on every replan: 8454 states held the page ~10 s, console 21:12)
    const uf = Math.floor(upto); let C = o._idle; if (!C || C.f > uf || C.ph !== o.h.ph) C = o._idle = { f: o.a.T + 1, ph: o.h.ph, S: { s: o.a.S.s, nc: o.a.S.nc, coins: o.a.S.coins.slice() } };
    if (uf > C.f) { fb2Idle(C.S, C.f, uf, o.h.ph); C.f = uf; } const S = C.S;
    const sh = S.coins.filter(c => c[1]).map(c => c[0] + o.l); let lw = 1, err = 0;
    for (const x of taps) if (sh.some(f => near(x, f))) lw *= Lm; else { lw *= Lf; err++; }
    for (const f of sh) if (vis.some(([a, b]) => f >= a && f <= b) && !taps.some(x => near(x, f))) { lw *= Lmiss; err++; }
    if (err > FB_MAXERR) continue;
    const w = o.w * lw; out.push(Object.assign({}, o, { w, err })); mx = Math.max(mx, w);
  }
  const nVis = vis.reduce((a, [x, y]) => a + (y - x), 0), keep = out.filter(o => o.w >= mx * ZW_CUT), sum = keep.reduce((a, o) => a + o.w, 0), pL = T7.outcome === 'dodge' ? 1 : T7.pLucky != null ? Math.max(1e-3, T7.pLucky) : 1, bg = tot0 * (ZW_BG0 / (1 - ZW_BG0) + (1 - pL) / pL) * Math.exp(-ZW_RHO * nVis);
  keep.doubt = keep.length ? bg / (bg + sum) : 1;
  return keep;
}
/* v108 (console fb1548 T6 -> T7: the Close Call worked, pLucky 0.531, and the T7 plan said "No edge" at doubt 0.29-0.38, then
 * 0.9): the page never learned the T6 outcome. Its T7 states were already the dodge branch (fb2SetP keeps the lucky states at
 * the measured confirm, its read spread and console lag), but fb2Prune kept the hit branch's share ((1 - pLucky) / pLucky,
 * 0.88 here) as background on every plan: most of the doubt. Now the outcome is read as on T1-T4 (fb14HpWatch): Mario's HP
 * tens place on the steady bar, the "1" of 10 before the confirm; blank for 10 frames after it = a hit; the "1" steady for
 * FB2_DODGE_N frames from FB2_DODGE_MS after the confirm (past the Close Call test, P + 68, and the attack's damage) = a dodge.
 * A dodge drops the hit branch from the background (the states are conditioned on it); a hit leaves no modelled T7 state. */
const FB2_DODGE_MS = 3800, FB2_DODGE_N = 30, FB2_HIT_N = 8, FB2_T7_COIN_MS = 15000, FB2_HP_CHG = 0.15, FB2_HP_SAME = 0.08, FB2_LATE_MS = 22000;
/* v114 (console fb1810 T6: the Close Call failed at 1/10 HP, Fire Breath's 9 took Mario to 0, the Life Shroom revived him to 10/10
 * 15.4 s after the confirm, and v108's watch called it a dodge 16 s after the confirm: it waited for the "1" of 10, which Mario at
 * Danger never shows before the confirm; the revive's 10 was that "1"). The Close Call is a Danger turn (1-5 HP: the tens place is
 * blank), so the watch now compares Mario's whole HP number with the picture before the confirm: the tens place (JR_TENS) and the
 * units place's three columns (FB2_HPBOX, 320-space; fb1810's clip: the units "1" reads 0.08 / 0.71 / 0.59, the "0" after the hit
 * 0.40 / 0.70 / 0.59, the revive's "10" lights the tens place 0.48). A change (any part by FB2_HP_CHG) on FB2_HIT_N steady
 * pictures = a hit (fb1810: 2.65 s after the confirm); the same number (every part within FB2_HP_SAME) on FB2_DODGE_N steady
 * pictures from FB2_DODGE_MS on, with no change seen since the confirm = a dodge. A dodge is withdrawn when the number changes
 * within FB2_LATE_MS of the confirm (fb2HitLate): a hit is never kept as a dodge. */
const FB2_HPBOX = [[61, 27, 67, 36], [68, 27, 70, 36], [70, 27, 72, 36], [72, 27, 74, 36]];
function fb2HpVec(t) {
  if (window.__fb2HpTest) return window.__fb2HpTest(t);           // (tests: the 4 shares)
  if (window.__fb2TensTest) return [window.__fb2TensTest(t), 0, 0, 0];      // (v108 tests: the tens place only)
  const [SX, OX, SY, OY] = chgMap();
  return FB2_HPBOX.map(([x0, y0, x1, y1]) => { const g = sample({ x: (OX + x0 * SX) / 1280, y: (OY + y0 * SY) / 720, w: (x1 - x0) * SX / 1280, h: (y1 - y0) * SY / 720 }, 6, 12); let n = 0;
    for (let i = 0; i < g.length; i += 4) if (g[i] > 150 && g[i + 1] > 150 && g[i + 2] > 150) n++; return n / (g.length / 4); });
}
const fb2HpDiff = (v, r) => Math.max(...v.map((x, i) => Math.abs(x - r[i])));
function fb2HpWatch(t, present) {
  if (fb2BackupOn()) return;      // v114: the backup T7's attack is meant to hit (Danger); the coin tells its branch
  if (typeof JRT === 'undefined' && !window.__fb2HpTest && !window.__fb2TensTest) return;
  const TT = window.__fb2HpTest || window.__fb2TensTest, B = TT ? { since: -1e9 } : JRT.bar;
  const W = FB2.hpw || (FB2.hpw = { pre: [], ref: null, chg: 0, ok: 0, changed: false });
  if (!present || !B || !B.since || t - B.since < 6 * FRAME) { W.chg = 0; return; }
  const v = fb2HpVec(t);
  if (FB2.pT == null) { W.pre.push(v); if (W.pre.length > 10) W.pre.shift(); return; }      // before the confirm: the number to compare with
  const T7 = FB2.t7; if (!T7) return;
  const late = T7.outcome === 'dodge' && t - FB2.pT < FB2_LATE_MS;
  if (T7.outcome && !late) return;
  if (!W.ref) {      // the median of the pictures before the confirm, else of the first ones after it (before the test, P + 68)
    if (W.pre.length < 3 && t < FB2.pT + 2100) { W.pre.push(v); return; }     // v125: 2.1 s (the Close Call test is on P + 68, 2.3 s; a slow confirm left none in 1.5 s)
    if (W.pre.length < 3) { fb2Outcome('unread', { why: 'no HP picture before the test' }); return; }
    W.ref = [0, 1, 2, 3].map(i => W.pre.map(x => x[i]).sort((a, b) => a - b)[W.pre.length >> 1]);
  }
  if (t - FB2.pT > 25000 && !T7.outcome) { fb2Outcome('unread', { ok: W.ok }); return; }
  const d = fb2HpDiff(v, W.ref);
  if (d > FB2_HP_CHG) { W.chg++; if (W.chg >= 2) W.ok = 0; } else W.chg = 0;
  if (W.chg >= FB2_HIT_N) {
    const info = { afterMs: Math.round(t - FB2.pT), hp: v.map(x => +x.toFixed(2)), ref: W.ref.map(x => +x.toFixed(2)) };
    if (late) fb2HitLate(info); else fb2Outcome('hit', info);
    return;
  }
  if (late) return;
  if (d <= FB2_HP_SAME && t >= FB2.pT + FB2_DODGE_MS) { W.ok++; if (W.ok >= FB2_DODGE_N) fb2Outcome('dodge', { afterMs: Math.round(t - FB2.pT), frames: W.ok }); }
}
/* v134: the backup T7's hit read off the HP number. Mario is at 10 after the revive; Body Slam leaves 2 (guarded 3), Claw 1
 * (guarded 2), the Draining Shockwave 4. The ones digit (320-space x 68..76, y 27..36, beside JR_TENS; 8 x 9 white cells, the
 * templates from the 20:33 clip's HP countdown 10 -> 0, the closest two digits 13 cells apart) once the tens is blank and the digit
 * has held FB2_B7HP_N pictures: each carried state whose attack and guard give another number keeps FB2_B7HP_W of its weight.
 * Also: no change for FB2_B7HP_SAME ms = the shield (v133's message: the HP watch is off on the backup leg, so it never came). */
const FB2_ONES = [68, 27, 76, 36], FB2_ONES_T = {"0": "000000000011110000111110011111100110011001100010111001100111111000111100", "9": "011111001111111011000110111001001111110000111100000110000011100000111000", "8": "011111001111110011000110111011100111110011111110111001111111111001111100", "7": "001111100111111111100110010001100000110000011000000110000001100000111000", "6": "000110000011100000110000011110000111110011100110110001100111111001111100", "5": "000111100111111001110000011111001111111011100111000011100001110000111000", "4": "000110000011100001110000011110001110110011001110111111101111110000011000", "3": "001110000111111011111110000011000001100000001100010011101111111001111100", "2": "000110000111110011111110111111100001110000111000011100001111111011111110", "1": "000011000011110001111100001111000001100000011000000110000011100000110000"};
// v136 (the runner: a guarded Body Slam and a guarded Claw both leave 3, a guarded Fire Breath 1 - v135's table was a guess from code
// comments and dropped the right states after a guarded Claw): the HP is logged, it weighs nothing (FB2_B7HP_ON) until measured
const FB2_B7HP_ON = false, FB2_B7HP_N = 20, FB2_B7HP_W = 0.02, FB2_B7HP_SAME = 12000, FB2_B7HP_EXP = { slam: [2, 3], claw: [1, 3], fire: [0, 1], ko: [0, 1] };     // v179: a guarded Claw leaves 3 (emulator)
function fb2OnesMask() {
  if (window.__fb2OnesTest) return window.__fb2OnesTest();     // (tests: a mask string)
  const [SX, OX, SY, OY] = chgMap(), [x0, y0, x1, y1] = FB2_ONES, g = sample({ x: (OX + x0 * SX) / 1280, y: (OY + y0 * SY) / 720, w: (x1 - x0) * SX / 1280, h: (y1 - y0) * SY / 720 }, 8, 9);
  let m = ''; for (let i = 0; i < g.length; i += 4) m += g[i] > 150 && g[i + 1] > 150 && g[i + 2] > 150 ? '1' : '0'; return m;
}
/* v166 (console 11-26 11:07 and 11:57: Mario at 3/10 after T5's guarded Body Slam for 3 s, the read stayed on 10): the console's 3 is 9-10
 * pixels off the stored one (the next digit 19 off), past the cut of 8: FB2_ONES_ALT holds that 3 (11:57 clip), and the cut is 10 with a
 * margin of 6 (each digit's best distance over its references; the runner-up is the best other digit) */
const FB2_ONES_ALT = { 3: ['011111001111110011011100000110000001100000001100111011101111111001111100', '011111001111110011111100000110000001100000001100111011101111111001111100'] }, FB2_ONES_CUT = 10, FB2_ONES_GAP = 6;
function fb2OnesDigit(m) {
  const dist = T => { let h = 0; for (let i = 0; i < T.length; i++) if (T[i] !== m[i]) h++; return h; };
  let best = null, b = 99, b2 = 99;
  for (const d in FB2_ONES_T) { let h = dist(FB2_ONES_T[d]); for (const A of FB2_ONES_ALT[d] || []) h = Math.min(h, dist(A)); if (h < b) { b2 = b; b = h; best = +d; } else if (h < b2) b2 = h; }
  return b <= FB2_ONES_CUT && b2 - b >= FB2_ONES_GAP ? best : null;
}
function fb2B7Watch(t, present) {
  if (!fb2BackupOn() || fb2Leg() === 'main' || FB2.pT == null) return; const T7 = FB2.t7; if (!T7 || T7.hpRead != null || T7.shield) return;     // (the T7 confirm moves the route to T8's step)
  const B = window.__fb2OnesTest ? { since: -1e9 } : (typeof JRT !== 'undefined' ? JRT.bar : null); if (!present || !B || !B.since || t - B.since < 6 * FRAME) return;
  const W = T7.b7w || (T7.b7w = { d: null, run: 0, ten: 0, pT: FB2.pT }); if (W.pT !== FB2.pT) Object.assign(W, { d: null, run: 0, ten: 0, pT: FB2.pT });
  const tens = window.__fb2OnesTest ? (window.__fb2TensVal != null ? window.__fb2TensVal : 0) : (typeof jrTens === 'function' ? jrTens() : 1);
  if (tens >= JR_TENS_MIN) { W.ten++; W.d = null; W.run = 0; if (t - FB2.pT > FB2_B7HP_SAME && W.ten > 60) { T7.hpRead = 10; fb2Outcome('dodge', { why: 'HP 10 held', afterMs: Math.round(t - FB2.pT) }); } return; }
  const d = fb2OnesDigit(fb2OnesMask()); if (d == null) { W.run = 0; return; }
  if (d === W.d) W.run++; else { W.d = d; W.run = 1; } if (W.run < FB2_B7HP_N || t < FB2.pT + 1500) return;
  T7.hpRead = d; let keep = 0, tot = 0;
  for (const o of T7.states) { const e = FB2_B7HP_EXP[o.a.atk], want = e ? e[o.a.gd ? 1 : 0] : null; tot += o.w; if (want === d) keep += o.w; else if (FB2_B7HP_ON) o.w *= FB2_B7HP_W; }
  slog('fb2B7Hp', { hp: d, kept: tot ? +(keep / tot).toFixed(3) : 0, states: T7.states.length, afterMs: Math.round(t - FB2.pT), means: d === 3 ? 'Body Slam guarded' : d === 2 ? 'Body Slam, or Claw guarded' : d === 1 ? 'Claw, Fire Breath or Lightning (v155: all a success; v164 / v181: Claw, guarded Fire Breath and guarded Lightning carry to T8)' : d === 4 ? 'the wave' : 'off the model' });
  // v253 (emulator e2e c3000004 with the true seed: the backup T7's Do Nothing, then Mario at 5 - a value no kept state's attack leaves (kept 0):
  // the true state was in none of the 1311 states, and T8 still beeped 74-76% at doubt 0 on them; the bounce stopped short). The HP weighs the
  // states only with FB2_B7HP_ON (v136), but a read that fits none of them says the states are not the game's: no T8 beep then
  if (tot > 0 && keep === 0) { T7.offModel = d; slog('fb2B7OffModel', { hp: d, states: T7.states.length });
    st.msg = 'Backup T7: Mario at ' + d + ' HP after Bowser\'s attack, which none of the page\'s states gives: no T8 beep (the states are not the game\'s). Press Power Bounce normally.'; }
  if (FB2_B7HP_ON && (d === 4 || !(d >= 1 && d <= 3))) { st.msg = 'T7: HP ' + d + ' after Bowser\'s attack (' + (d === 4 ? 'the wave: the route is off' : 'not a Body Slam / Claw') + '). T8\'s beep, if any, is off the model.'; }
  fb2Show(); if (typeof render === 'function') render();
}
/* v114: the HP number changed after a dodge was read (within FB2_LATE_MS of the confirm): it was a hit */
function fb2HitLate(info) {
  const T7 = FB2.t7; if (!T7) return; T7.outcome = null; slog('fb2HitLate', info); fb2Outcome('hit', info);
}
/* the T6 outcome seen (the HP watch, or tests / the runner): 'dodge' | 'hit' | 'unread' */
function fb2Outcome(o, info) {
  const T7 = FB2.t7; if (!T7 || T7.outcome) return; T7.outcome = o; T7.outT = performance.now();
  if ((o === 'dodge' || o === 'hit') && typeof calOutcome === 'function') calOutcome('fb2', o === 'dodge');
  slog(o === 'dodge' ? 'fb2Dodged' : o === 'hit' ? 'fb2HitSeen' : 'fb2OutcomeUnread', Object.assign({ pLucky: +(T7.pLucky || 0).toFixed(3), states: T7.states.length }, info || {}));
  if (o === 'hit') { T7.hit = true; if (st.plan && st.plan.prof === 'fb2') { cancelBeeps(); st.plan = null; } }
  // v133: on the backup T7 no HP change is Bowser's shield (the Star Rod recast: no attack); the carried states are Body Slam / Claw only,
  // so T8 has no modelled states after it (no beep: the shield's draws to the T8 menu are not measured)
  if (o === 'dodge' && fb2BackupOn() && fb2Leg() !== 'main') { T7.shield = true; T7.states = []; slog('fb2Shield', { why: 'no HP change on the backup T7: the shield (a failure for the route); T8 not modelled' }); st.msg = 'Bowser shielded on T7: the route needs a Body Slam or Claw there (the shield fails it). T8 is not modelled after the shield: no beep.'; }
  fb2Show();
  if (o === 'hit' && !fb2BackupOn() && fb2Leg() === 'main' && typeof isRoute === 'function' && isRoute() && RT()[routeStep] && /^fb2_(k|pb)$/.test(RT()[routeStep].turn || '')) fb2Backup(info);     // on the main T6 / T7 steps only
}
/* v114: the T6 Close Call failed: the route switches to the backup ending (its T7 step: the T7 Super Charge locks the seed again).
 * The T6 states are dropped (chgReset -> fb2Reset): the T7 Charge is read from scratch, as T6's was. */
function fb2Backup(info) {
  if (FB2B.on || typeof RT !== 'function') return; const i7 = RT().findIndex(x => x.b7); if (i7 < 0) return;
  Object.assign(FB2B, { on: true, tHit: performance.now(), info: info || null, atk6: FB2.t7 && FB2.t7.hitAtk ? Object.assign({}, FB2.t7.hitAtk) : null });
  slog('fb2Backup', Object.assign({ to: i7 }, info || {}));
  if (typeof chgReset === 'function') chgReset('backup T7');
  setStep(i7);
  st.msg = 'Close Call failed on T6 (Mario was hit): backup ending. After the Life Shroom: T7 Super Charge, then wait on Lakilester\'s Strategies screen for the Do Nothing beep.'; if (typeof render === 'function') render();
}
/* v95 (log 906bfb29: Close Call not equipped, popup closed on k 77 with pLucky 0.134, and the T7 plan went on with the 13%
 * as if Mario had dodged): the T7 states are the dodge branch only. A hit (no roll when Close Call is not equipped:
 * 1A5830.c:192 tests the badge before rand_int(100), so no draw; or a roll of 30+) is not modelled after the test (the hit
 * animation and the T7 menu frames), so its share (1 - pLucky) is counted as background in fb2Prune: the coin must show the
 * dodge branch before a T7 beep. */
/* the T7 plan on the Power Bounce target screen (or at clock frame cScr in tests): the best target-A frame for 7+ */
/* v239 (console 12-04 17:33: the T7 bounce read 1.32 frames early, the bounce failed; the five bounce presses since v225 read 0.08-1.32
 * early, mean 0.87): the final Power Bounce's beeps never took the runner's learned press correction (T1-T6 do). They now do, from
 * the bounce's own record ('fb2pb', page_template.html LEVER_STORE); the read stays on the unmoved beeps (tLast), as T6's */
const fb2PbBias = () => (typeof leverBias === 'function' ? leverBias('fb2pb') : 0);
function fb2PlanT7(cScr) {
  if (FB2PJ.job && !FB2PJ.busy && FB2PJ.now == null) fb2Sync();     // v327: a pending plan job first
  if (cScr == null && typeof seriesHold === 'function' && seriesHold('fb2')) return st.plan;      // v106: a begun series plays out
  if (!FB2.on || !FB2.t7) return false;
  if (fb2Ovr() && !fb2Ovr().active()) return false;     // an override that plans something else now
  if (fb2Ovr() && fb2Ovr().standDown()) { FB2.t7.plan = { none: 'Max mode' }; if (cScr != null) return FB2.t7.plan; if (st.plan && st.plan.prof === 'fb2') st.plan = null; return true; }     // the override plans and beeps by itself now
  if (FB2.t7.offModel != null) { FB2.t7.plan = { none: 'off the model' }; if (cScr != null) return FB2.t7.plan; if (FB2.t7.offMsg !== true) { FB2.t7.offMsg = true; slog('fb2NoEdge', { why: 'backup T7 HP ' + FB2.t7.offModel + ' fits no state' }); } if (st.plan && st.plan.prof === 'fb2') { st.plan = null; cancelBeeps(); } st.msg = 'No edge: Mario\'s HP after Bowser\'s T7 attack (' + FB2.t7.offModel + ') fits none of the page\'s states. Press Power Bounce normally.'; if (typeof render === 'function') render(); return false; }     // v253
  if (FB2.t7.hit) { FB2.t7.plan = { none: 'hit' }; if (cScr != null) return FB2.t7.plan; if (FB2.t7.hitMsg !== true) { FB2.t7.hitMsg = true; slog('fb2NoEdge', { why: 'hit' }); } st.msg = 'No edge: Bowser hit Mario on T6 (the Close Call missed). Press Power Bounce normally.'; fb2Show(); render(); return true; }
  const JL = fb2NbgJLever(), PBN = JL ? 'Use the Jammin\' Jelly normally.' : 'Press Power Bounce normally.';     // v225: T6's Jelly lever on the same plan
  let G = fb2Goal(); const TN = fb2Nbg() ? 'T' + fb2Nbg().nbg : fb2BackupOn() ? 'T8' : 'T7', now = performance.now(), cNow = cScr != null ? cScr : fb2Pic(now + num('vlag')), S = fb2Prune(cNow);
  if (window.__fb14seeds) fb2TruthPrune(S, cNow);     // v253 (diagnostic)
  // v330: T9 (or T6's Jelly) with nothing carried, and why (fb2NbgNoCarrySet): said as such, not as states that stopped fitting
  if (!FB2.t7.states.length && fb2Nbg() && FB2.nbgNoCarry && !window.__fb2NbgNoCarryWhy) { const z9 = fb2Nbg(); st.msg = 'No ' + TN + ' plan: ' + FB2.nbgNoCarry.why + '. ' + (JL ? PBN : 'Press Power Bounce normally, or Super Charge again first (an extra turn): its rays lock the seed and the bounce after it is planned.'); FB2.t7.plan = { none: 'nothing carried' };
    if (FB2.t7.ncLogged !== true) { FB2.t7.ncLogged = true; slog('fb2NoEdge', { why: 'nothing carried', turn: z9.nbg, from: FB2.nbgNoCarry.t }); } fb2Show(); render(); return true; }
  if (!S.length || S.doubt >= 0.5) { st.msg = 'No edge: the FB2 states the page kept do not fit what it saw in Bowser\'s turn (the coin' + (fb2BackupOn() ? ', or not a Body Slam / Claw / guarded Fire Breath or Lightning' : ', or the popup frame') + '). ' + PBN; FB2.t7.plan = { none: 'no state fits' }; { const dq = S.doubt != null ? Math.round(S.doubt * 20) : null; if (FB2.t7.nsLogged !== dq) { FB2.t7.nsLogged = dq; slog('fb2NoEdge', { doubt: S.doubt != null ? +S.doubt.toFixed(3) : null, states: S.length }); } }     /* v123: logged when the doubt moves 5 points (console 09:05: 314 lines in 5 s) */ fb2Show(); render(); return true; }
  const tot = S.reduce((a, o) => a + o.w, 0), W = Math.max(0, Math.round(Math.max(1, fb2Ovr() ? fb2Ovr().win() : num('zwwin')) * 1000 / fb2Rate()));     // an override's own look-ahead
  let from = Math.ceil(cNow + num('lead') * 1000 / fb2Rate() + 1);
  if (cScr == null) { const eP = typeof earliestPressShow === 'function' ? earliestPressShow(now, planShown(now)) : earliestPress(now); for (let i = 0; i < 300 && fb2PressT(from) - fb2PbD() * fb2Rate() < eP; i++) from++; }     // v325: a new plan TL_LEAD_MS to its first beep   // every beep still ahead (v264: FB2_UB_PB's sooner beeps)
  // v245 (console 12-05 10:26 T7: a 1-frame window, 70% with a perfect press, 39% with the press spread, beeped; read 0.93 early, 3 bounces):
  // when no frame of the next zwwin seconds gives FB2_T7_GOOD with the spread, the frames FB2_T7_LATER on are worked out too and a later,
  // better window is taken (ppPick's look-ahead, as T4's 10 s key; the runner waits on the target screen)
  let L = 0, s7, s6, e7, e6; const t0 = performance.now();
  // v258 (console 12-07 17:09: "the timeline did not show anything on T7"): the plan's frames began at from (the beeps' lead, ~1.5 s
  // ahead) and the strip shows now to now + its zoom, so a 1.5 s strip stayed empty while the runner waited on the target screen. The
  // frames from just before now to from are worked out too (rows from fromD; shown only, never beeped)
  const fromD = cScr != null ? from : Math.min(from, Math.floor(cNow) - FB2_T7_PAST), nD = from - fromD; let eD = [];
  const SP = S.length > FB2_T7_MAXS ? fb2T7Sample(S) : S;
  if (fb2Ovr()) { fb2Ovr().auto(SP, from, W, cScr != null); G = fb2Goal(); }     // an override's own goal (e.g. the highest cap at Best chance)
  for (let pass = 0; pass < 2; pass++) { const Wt = W + L; s7 = new Array(Wt + 1).fill(0); s6 = new Array(Wt + 1).fill(0); e7 = new Array(Wt + 3).fill(0); e6 = new Array(Wt + 3).fill(0);
  // v122 (console 21:12: 8454 states after the T6 dodge, each replan ~10 s with the page frozen, the capture restarted twice and
  // the coins that narrow the states were never seen): the heaviest FB2_T7_MAXS states are planned on (the rest count as no 7,
  // as the background does), and their Power Bounce windows are worked out FB2_T7_BUDGET ms per replan, so the capture keeps running
  // v216: FB2_T7_MAXS states drawn by weight (systematic: each stands for an equal share, the odds those of the whole set; the heaviest
  // 1500 of 19953 near-equal states left most of the weight out), so the rows stay few enough to keep up with the clock
  if (cScr == null) { const tb = performance.now(); let left = 0;
    for (const o of SP) { if (fb2PBHas(o, fromD - 1 - o.l, from + Wt + 1 - o.l)) continue; if (performance.now() - tb > FB2_T7_BUDGET) { left++; continue; } fb2PBRow(o, fromD - 1 - o.l, from + Wt + 1 - o.l); }
    if (left) { fb2T7Work(); if (st.plan && st.plan.prof === 'fb2') { st.plan = null; cancelBeeps(); } FB2.t7.plan = { none: 'working' }; st.msg = TN + (JL ? ' Jammin\' Jelly: working out Bowser\'s choice for ' : ' Power Bounce: working out the bounces for ') + SP.length + ' seeds (' + Math.round(100 * (1 - left / SP.length)) + '%)'; if (FB2.t7.workLogged !== true) { FB2.t7.workLogged = true; slog('fb2T7Working', { states: S.length, planned: SP.length, left }); } fb2Show(); render(); return true; } }
  // press_spread.js: the runner's learned press spread (sd ~0.96) instead of PRESS_ERR's +-1; kept to +-2 frames (the rows reach a frame past
  // the window, so a press 2 off an edge frame counts as a miss: edge frames are slightly undervalued, never overvalued)
  const PDT7 = (() => { const P0 = typeof psPD === 'function' ? psPD() : PRESS_ERR, P1 = P0.filter(([d]) => Math.abs(d) <= 2), z = P1.reduce((a, [, q]) => a + q, 0); return P1.map(([d, q]) => [d, q / z]); })();
  if (pass === 0) eD = new Array(nD).fill(0);
  for (const o of SP) { const b0 = fb2PBRow(o, fromD - 1 - o.l, from + Wt + 1 - o.l), b = b0.slice(nD);
    if (pass === 0) for (let i = 0; i < nD; i++) if (b0[i] >= G) eD[i] += o.w / tot;
    for (let k = 0; k <= Wt; k++) for (const [d, q] of PDT7) { s7[k] += o.w * q * (b[k + 1 + d] >= G ? 1 : 0); s6[k] += o.w * q * (b[k + 1 + d] >= G - 1 ? 1 : 0); }
    for (let i = 0; i < Wt + 3; i++) { if (b[i] >= G) e7[i] += o.w / tot; if (b[i] >= G - 1) e6[i] += o.w / tot; } }
    if (pass === 0 && (cScr == null || window.__t7WaitTest) && !JL && Math.max(...s7.slice(0, W + 1)) / tot < FB2_T7_GOOD && (Math.max(...e7) >= num('zwedge') || fb2T7HorOn(from + W))) { L = FB2_T7_LATER; continue; } break; }     // v266: and while a later pick's horizon is ahead (a near window with nothing in it no longer drops that plan)     // (only when a weak window would beep: with none, the No edge search looks on)
  FB2.t7.planMs = Math.round(performance.now() - t0);
  // v83, the perfect press: the 7-bounce share on each frame itself (no spread), the centre of the widest run of frames
  // that give 7 for the states (ppPick); with no such frame, the best 7 frame as before. Spread-weighted p7 / p6 logged.
  let k = 0; for (let i = 1; i <= W; i++) if (s7[i] + 0.1 * s6[i] > s7[k] + 0.1 * s6[k] + 1e-12) k = i;
  if (FB2.t7.laterH != null && FB2.t7.laterH <= from + W) FB2.t7.laterH = null;     // (a passed horizon: the next later pick sets a new one)
  const Hc = fb2T7HorOn(from + W) ? FB2.t7.laterH - from : null, iMax = Hc != null ? Math.min(W + L, Hc) : W + L, Lc = Math.max(0, iMax - W);     // v266 (below)
  let pk = ppWiden(ppPick(e7, e6, from - 1, from + W + Lc + 1, from, W, x => (s7[x - from] || 0) / tot, 'safe3', Lc), e7, from - 1, from + W + Lc + 1, from, W, 'fb2pb'); if (pk.ok) k = pk.target - from;
  // v249 (17:38 T7: ppPick never looks past W when it is given the 6-bounce shares too, so v245's look-ahead never moved a pick; there the
  // true states' 1-frame 915 (50% with the spread) was beeped over 2-frame windows 4.6 s later, 75%): the likeliest frame with the spread
  // in the later frames, when it beats the pick by PP_SC_GAIN (the earliest within 0.01 of it)
  // v266 (console 12-12 13:33 T7: the first later pick, 1445 at 65-68% with the spread, was shown 20 s ahead; as the clock ran the look-ahead
  // slid with it, a bolt read's replan found nothing in the near second and dropped the plan, and the next took 1781 (92%), 11 s past the
  // first pick's horizon: 31.5 s on the target screen in all, "soooo slow"): the first later pick fixes the look-ahead's end (from + W + L
  // then, FB2.t7.laterH): later picks stay inside it, unless nothing there reaches FB2_T7_HMIN with the spread or a frame past it beats the best inside by
  // FB2_T7_HGAIN (a 1781 at +0.24 does not: the press 11 s sooner at 68% against 92%, the runner's call: "soooo slow"). window.__fb2T7Slide: v265
  if (L && !window.__noT7Later) { const m = i => s7[i] + 0.1 * s6[i], best = lim => { let b = -1; for (let i = W + 1; i <= lim; i++) if (b < 0 || m(i) > m(b) + 1e-12) b = i; return b; }; let bc = best(iMax);
    if (iMax < W + L) { const ba = best(W + L); let bi = 0; for (let i = 1; i <= iMax; i++) if (s7[i] > s7[bi]) bi = i;     // bi: the best inside, the near second too (the kept pick may be in it by now)
      if (s7[bi] / tot < FB2_T7_HMIN || (ba > 0 && s7[ba] / tot >= s7[bi] / tot + FB2_T7_HGAIN)) { slog('fb2T7HorizonOff', { horizon: FB2.t7.laterH, pIn: +(s7[bi] / tot).toFixed(3), pPast: ba > 0 ? +(s7[ba] / tot).toFixed(3) : null }); FB2.t7.laterH = null; bc = ba; }
      else if (ba > bc && s7[ba] > s7[bc] + 0.01 * tot && FB2.t7.horLog !== from + ba) { FB2.t7.horLog = from + ba; slog('fb2T7HorizonKept', { horizon: FB2.t7.laterH, kept: from + bc, pKept: +(s7[bc] / tot).toFixed(3), past: from + ba, pPast: +(s7[ba] / tot).toFixed(3), savedS: +((ba - bc) * fb2Rate() / 1000).toFixed(1) }); } }
    if (bc > 0) { for (let i = W + 1; i < bc; i++) if (s7[i] >= s7[bc] - 0.01 * tot) { bc = i; break; }
      if (s7[bc] / tot > s7[k] / tot + PP_SC_GAIN) { const c = from + bc, okE = x => (e7[x - from + 1] || 0) >= 0.5; let a0 = c, b0 = c; if (okE(c)) { while (a0 - 1 > from + W && okE(a0 - 1)) a0--; while (b0 + 1 <= from + W + L && okE(b0 + 1)) b0++; }
        slog('fb2T7LaterPick', { from: from + k, pFrom: +(s7[k] / tot).toFixed(3), to: c, pTo: +(s7[bc] / tot).toFixed(3), run: b0 - a0 + 1, waitS: +((c - from) * fb2Rate() / 1000).toFixed(1) });
        k = bc; pk = { ok: okE(c), target: c, run: { start: a0, end: b0, length: b0 - a0 + 1 }, later: true }; if (FB2.t7.laterH == null && !window.__fb2T7Slide) { FB2.t7.laterH = from + W + L; slog('fb2T7Horizon', { at: c, horizon: FB2.t7.laterH }); } } } }
  if (L) slog('fb2T7Later', { from, L, best1: +(Math.max(...s7.slice(0, W + 1)) / tot).toFixed(3), pick: from + k, pPick: +((s7[k] || 0) / tot).toFixed(3), later: !!pk.later });     // v139: ppWiden
  const d = from + k, dz = S.doubt || 0, plan = { d, p7: (1 - dz) * s7[k] / tot, p6: (1 - dz) * s6[k] / tot, pp7: (1 - dz) * e7[k + 1], pp6: (1 - dz) * e6[k + 1], win: pk.ok ? pk.run.length : 0, doubt: +dz.toFixed(3), states: S.length, planned: SP.length, bias: +fb2PbBias().toFixed(2), tPress: fb2PressT(d) + (fb2PbBias() - fb2PbD()) * fb2Rate(), pbD: fb2PbD() || undefined };   // the background's share counts as no 7 (blind 7 is ~7%)
  if (fb2Ovr()) { plan.capDist = fb2Ovr().dist(SP, d, tot); plan.g = G; setTimeout(() => fb2Ovr() && fb2Ovr().shown(), 0); }     // an override: the cap distribution on the planned frame
  // v95 (log 906bfb29 T7: p7 0, p6 0, win 0 at doubt 0.44 on 3 states, and the countdown played; the runner got 3): the
  // page's edge rule as every other plan (zwChoose): beeps only when the perfect-press 7 share, the background counted as
  // no 7, reaches Settings > Best chance (zwedge). Below it: "No edge", no countdown.
  { const waited = FB2.t7.outT != null ? now - FB2.t7.outT : null;
    if ((cScr == null || window.__t7WaitTest) && !window.__noT7Wait && !JL && plan.pp7 >= num('zwedge') && plan.pp7 < FB2_T7_SURE && plan.p7 < FB2_T7_GOOD && waited != null && waited < FB2_T7_WAITMS) {
      plan.none = 'unsure'; plan.waitS = Math.ceil((FB2_T7_WAITMS - waited) / 1000); FB2.t7.plan = plan; if (cScr != null) return plan;
      const was = st.plan && st.plan.prof === 'fb2'; if (was || FB2.t7.unsureLogged !== d) { slog('fb2T7Unsure', { d, p7: +plan.p7.toFixed(3), pp7: +plan.pp7.toFixed(3), doubt: plan.doubt, states: plan.states, waitS: plan.waitS }); FB2.t7.unsureLogged = d; }
      if (was) st.plan = null; cancelBeeps();
      st.msg = 'Wait on the target screen: the ' + S.length + ' FB2 states still disagree on the bounces (best ' + G + '+ ' + Math.round(100 * plan.pp7) + '% with a perfect press, ' + Math.round(100 * plan.p7) + '% with your spread). The lightning is telling them apart; beeps when a frame is sure (at most ' + plan.waitS + ' s more).';
      fb2Show(); render(); return true; } }
  if (!(plan.pp7 >= num('zwedge'))) {
    plan.none = 'edge'; FB2.t7.plan = plan; if (cScr != null) return plan;
    const was = st.plan && st.plan.prof === 'fb2'; if (was || FB2.t7.edgeLogged !== d) { slog('fb2NoEdge', { why: 'edge', d, ms: FB2.t7.planMs, p7: +plan.p7.toFixed(3), pp7: +plan.pp7.toFixed(3), p6: +plan.p6.toFixed(3), win: plan.win, doubt: plan.doubt, states: plan.states }); FB2.t7.edgeLogged = d; }
    if (was) st.plan = null; cancelBeeps();
    // v109 (console fb0731 T7: 9 s of "No edge" before a 7 window, the runner did not know whether the page was waiting or broken):
    // the next frame where 7 bounces work for most states, looked for up to FB2_T7_AHEAD frames on
    if (!FB2.t7.next || FB2.t7.next.from > from || (FB2.t7.next.at != null && FB2.t7.next.at < from + W) || (FB2.t7.next.at == null && from - FB2.t7.next.from > 60)) { let at = null; if (S.length <= 64 && !JL) for (let x = from + W + 1; x <= from + W + FB2_T7_AHEAD && at == null; x++) { let v = 0; for (const o of S) if (fb2PB(o.a.S, o.a.T + 1, x - o.l, o.h.ph) >= G) v += o.w / tot; if ((1 - dz) * v >= num('zwedge')) at = x; } FB2.t7.next = { from, at }; }
    const nx = FB2.t7.next && FB2.t7.next.at != null ? ' Waiting for the next ' + G + '-bounce window, in about ' + Math.max(0, (FB2.t7.next.at - W - from) * fb2Rate() / 1000).toFixed(0) + ' s: stay on the target screen for its beeps.' : '';
    st.msg = JL ? 'No edge, use the Jammin\' Jelly whenever you like: no Jelly A frame in the next ' + num('zwwin') + ' s gives no Star Shield for enough of the ' + S.length + ' states carried from T5 (best ' + Math.round(100 * plan.pp7) + '% with a perfect press' + (dz ? '; ' + Math.round(100 * dz) + '% that none of them is the game\'s' : '') + ').'
      : 'No edge, press normally' + (nx ? ' or wait' : '') + ': no target-A frame in the next ' + num('zwwin') + ' s gives ' + G + ' bounces for enough of the ' + S.length + ' FB2 states (best ' + Math.round(100 * plan.pp7) + '% with a perfect press, ' + (G - 1) + '+ ' + Math.round(100 * plan.pp6) + '%' + (dz ? '; ' + Math.round(100 * dz) + '% that none of them is the game\'s' : '') + ').' + (nx || ' Press Power Bounce normally.');
    fb2Show(); render(); return true;
  }
  FB2.t7.plan = plan;
  if (cScr != null) return plan;
  if (cScr == null) { cancelBeeps(); playBeeps(plan.tPress);
    const r7 = fb2Rate(), w7 = pk.ok ? pk.run : { start: d, end: d, length: 1 };      // v109: the strip's frames (7 bounces for most states), as T6
    st.msg = null; st.plan = { tMade: now, w: { start: w7.start, end: w7.end, length: w7.length }, target: d, tPress: plan.tPress, pbD: plan.pbD, tLast: fb2PressT(d) - (d - 0.5 + num('off') + fb2PbD()) * r7, bias: plan.bias, rate: r7, carried: true, from, to: from + W, first: fromD - 1, prof: 'fb2', later: pk.later ? { waitS: +((plan.tPress - now) / 1000).toFixed(1), pFrom: +(Math.max(...s7.slice(0, W + 1)) / tot).toFixed(2) } : null,     /* v251 (log 12-06 13:59: the look-ahead's 91% window 11.8 s on read as a 13 s load): the header says it waits */ tab: eD.concat(e7).map(v => (1 - dz) * v >= Math.min(0.5, 0.8 * (1 - dz) * Math.max(...e7))), chance: eD.concat(e7).map(v => +((1 - dz) * v).toFixed(3)), tab4: null,     /* v123 (console 09:16: a 42% plan with no frame at 50% showed no colours): the best frames are coloured, dimmed by their chance */ mix: { p: plan.p7, pp: plan.pp7, win: plan.win, doubt: dz, groups: S.length, zw: true, coinOff: S.coinOff || undefined } }; if (S.coinOff) st.msg = TN + ': planned without the coin since Bowser\'s turn (after a Claw / Body Slam it fits none of the states).'; }
  slog('fb2PlanT7', plan); fb2Truth('planT7');
  if (window.__fb14seeds && plan.d != null) fb2TruthRows(S, plan.d);     // v253 (diagnostic)
  // v273 (the runner: "t7 does not show a timer countdown still"): since v253 the line above ended in a comment that also took in these
  // three calls, so a T7 / T8 plan with its beeps never re-rendered the page (the countdown stayed hidden) and returned nothing
  if (window.__fb2T7NoRender) return; fb2Show(); if (cScr == null) render(); return true;
}
/* v238 (12-04 trials; 43 T6 Do Nothing presses on target, replayed on this page): 17 Close Calls (40%) against the plans' 70-80%, blind 30%.
 * No fixed offset of the confirm frame (-24..+24) nor any spread of it fits better than a flat 40%, and the attack type misses too, so the
 * RNG state at Bowser's AI is off on console, not only the press; the odds shown are the model's, this line says what console gave */
const FB2_DN_REAL = 'On console these phase 2 Do Nothing plans have worked about 40% of the time so far (17 of 43; blind 30%), not the % above: phase 2 is not solved yet';
function fb2Show() {
  const el = $('fb2-status'); if (!el) return;
  if (!FB2.on) { el.innerHTML = '<b>FB2 T6 → T7:</b> ' + (FB2.why ? FB2.why : 'waiting for the T6 Super Charge lock'); return; }
  const P = FB2.plan, T = FB2.t7, pc = x => Math.round(100 * x) + '%';
  el.innerHTML = '<b>FB2 T6 → T7</b> (' + FB2.hyps.length + ' RNG states after the rays)' +
    '<br>Do Nothing (Lakilester): ' + (!P ? '…' : P.none ? 'no plan (' + P.none + '; blind about ' + pc(P.blind) + ')' : 'beep on +' + P.k + ': Close Call, ' + likelyText({ p: P.p, win: P.win }) + ' · perfect press ' + pc(P.pp != null ? P.pp : P.p) + (P.win ? ' (window ' + P.win + ')' : '') + ' (with your press spread ' + pc(P.p) + ')') +
    (P && !P.none ? '<br><i>' + FB2_DN_REAL + '</i>' : '') +
    (FB2.pObs != null && T ? '<br>Seen: Do Nothing on +' + FB2.pObs.toFixed(1) + '; Close Call ' + (T.outcome === 'dodge' ? 'worked (seen)' : T.outcome === 'hit' ? 'missed: Bowser hit (seen)' : pc(T.pLucky)) + '; Bowser ' + Object.entries(T.atk).map(([a, w]) => a + ' ' + pc(w)).join(', ') : '') +
    (T && T.plan ? '<br>T7: ' + (T.plan.none ? 'no edge (' + (T.plan.none === 'edge' ? 'best ' + fb2Goal() + '+ ' + pc(T.plan.pp7) + ' with a perfect press' : T.plan.none) + ')' : 'target A on +' + T.plan.d + ': perfect press ' + fb2Goal() + '+ bounces ' + pc(T.plan.pp7 != null ? T.plan.pp7 : T.plan.p7) + (T.plan.win ? ' (window ' + T.plan.win + ')' : '') + ', 6+ ' + pc(T.plan.pp6 != null ? T.plan.pp6 : T.plan.p6) + '; with your press spread 7 ' + pc(T.plan.p7) + ', 6+ ' + pc(T.plan.p6) + ' (' + T.plan.states + ' states)') : '');
}
fb2Reset();
window.__fb2 = { v136: { hpOn: () => FB2_B7HP_ON }, v134: { onesDigit: m => fb2OnesDigit(m), T: FB2_ONES_T, watch: (t, p) => fb2B7Watch(t, p), EXP: FB2_B7HP_EXP }, v123: { assume: () => fb2T8Assume() }, v122: { planT7: () => fb2PlanT7(), maxS: FB2_T7_MAXS, budget: FB2_T7_BUDGET }, v114: { ai7: (s, nc, ph, P, so, co) => { const S = { s: s >>> 0, nc }; fb2Idle(S, P, P + FB2_DNAI, ph); const a = fb2AI7(S, P + FB2_DNAI, ph, so !== false, co !== false); return { atk: a.atk, lucky: a.lucky, T: a.T, s: a.S.s >>> 0, nc: a.S.nc }; }, pb: (s, nc, ph, f0, d) => fb2PB({ s: s >>> 0, nc }, f0, d, ph), backupOn: () => fb2BackupOn(), FB2B, backup: i => fb2Backup(i), hpVec: t => fb2HpVec(t), txt: () => fb2Txt() }, v108: { outcome: (o, i) => fb2Outcome(o, i), prune: c => fb2Prune(c), hpWatch: (t, pr) => fb2HpWatch(t, pr) }, FB2, ai: (s, nc, ph, E, so, co) => { const S = { s: s >>> 0, nc }; fb2Idle(S, 61, E, ph); const a = fb2AI(S, E, ph, so !== false, co !== false, true); return { atk: a.atk, cc: a.cc, lucky: a.lucky, T: a.T, menu: a.menu }; }, van: () => (typeof fb14Van === 'function' ? fb14Van('S') : null), bias: () => fb2Bias(), planPAt: k => fb2PlanP(k), planP: () => fb2PlanP(), confirm: t => fb2Confirm(t), setP: c => fb2SetP(c), dnPressT: k => fb2DnPressT(k), seenK: (k, how) => fb2SeenK(k, how || 'test'), planKAt: k => fb2PlanK(k), setK: (k, how, k0) => fb2SetK(k, how || 'test', k0), planT7At: c => fb2PlanT7(c), pic: t => fb2Pic(t), pressT: k => fb2PressT(k), prune: c => fb2Prune(c).length };   // for tests
