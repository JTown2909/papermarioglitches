//@ Charge rays -> gRandSeed, live (charge_live/README.md). Inlined into page_template.html by shared/inline.py; //@ lines
//@ are dropped. Needs the page globals R, FRAME, $, num, slog, st, zw, V, sample, isRoute, RT, routeStep, render and the
//@ zw* tracker. Build fills CHG_CAMS, CHG_MARIO, CHG_CAMS_FB2, CHG_MARIO_FB2 and CHG_WASM (build_page.py).
/* ---------- Charge lock: the seed from Mario's (Super) Charge rays on Hallway Bowser T1 ----------
 * Turn 1 of Hallway Bowser starts with Mario's Charge: two energy_in_out effects (10 rays each) whose angles, speeds
 * and start phases are random draws. The page keeps the capture frames from the Charge's burst onset (the screen
 * brightens 3 game frames after frame 0 = Charge confirm + 13), maps the rays (a ridge filter along every integer
 * angle from Mario, the radial burst removed by subtracting each angle's median), and searches all 2^32 seeds in
 * workers (charge_live/kernel.c as WebAssembly; exact top-K by base angle with branch and bound, then the full
 * simulation over the first-coin frame q). A clear winner seeds the zero-wait tracker (zw*) with
 * seed x q x console lag particles at frame 0; the Spiny Flip, Bowser's attack and the coin on the menus are carried
 * as before, and Time Out's target screen beeps the best frame or says No edge. */
const CHG_CAMS = /*CHG_CAMS*/null, CHG_MARIO = /*CHG_MARIO*/null, CHG_WASM = '/*CHG_WASM*/';
const CHG_CAMS_FB2 = /*CHG_CAMS_FB2*/null, CHG_MARIO_FB2 = /*CHG_MARIO_FB2*/null;
const CHG_N = 48, CHG_ND = 96, CHG_MAP0 = [3.2637, 272.82, 3.3221, -31.09];  // capture 1280x720 = S*x + O (x in 320 space), fitted on the route clips' OBS layout
/* the runner's adjustment (Settings: Charge area size / shift), applied about the game picture's centre: the purple frame
 * on the camera preview is the 320x240 game raster this map gives, so it can be lined up with the real game picture */
function chgMap() {
  const k = (num('chgsc') || 100) / 100, dx = num('chgdx'), dy = num('chgdy'), [SX, OX, SY, OY] = CHG_MAP0;
  return [SX * k, OX + 160 * SX * (1 - k) + dx, SY * k, OY + 120 * SY * (1 - k) + dy];
}
/* the game area the burst trigger averages (320-space x 23.5..299.2, y 39.5..220: the old fixed box), in 0..1 capture units */
function chgGame() { const [SX, OX, SY, OY] = chgMap(); return { x: (OX + 23.5 * SX) / 1280, y: (OY + 39.5 * SY) / 720, w: 275.7 * SX / 1280, h: 180.5 * SY / 720 }; }
/* the purple frame on the preview: the game picture's edges as the route clips show them (320-space x 11.4..308.6,
 * y 9.4..219.8; in the clips' layout the top and right edges are the capture's own, the left and bottom edges are the
 * picture's), in 0..1 capture units. Lined up with the real picture, the Charge rays land where the page looks. */
function chgFrameBox() { const [SX, OX, SY, OY] = chgMap(); return { x: (OX + 11.4 * SX) / 1280, y: (OY + 9.4 * SY) / 720, w: 297.2 * SX / 1280, h: 210.4 * SY / 720 }; }
const CHG_BRIGHT = [7.2, 12.5, 19.4, 28, 35.9, 42.1, 47.6, 49.2, 50.4, 53.9, 56.4, 56.9, 58.8, 61.2, 61.2, 61.7, 60.7, 62.1, 59.9, 57.1, 55.5, 50, 45.4,
  40.7, 29.8, 20.3, 14.7, 8.3, 3.4, 2.2, 4.2, 6.5, 7.3, 6.9, 6.8, 6.6, 6.5, 6.3, 6.2, 6, 6, 6, 5.9];   // game area brightness above the menu, frames 3..45
/* Per-fight profiles. The search, the maps and the trigger are the same; what differs per fight is the camera table, Mario's
 * reference patch, the burst's brightness curve over the fight's background, the nuisance draws interleaved with the
 * ray draws (Final Bowser: the stage lightning, one rand_int(359) per bolt before everything else on its frame;
 * fb2_route/t6_raycheck.py, 3 emulator runs exact incl. bolts on frames 0 and 3), and what the lock starts.
 * hw: Hallway Bowser T1 (unchanged). fb2: Final Bowser phase 2 T6, the route step whose turn is fb2_pb (its pre is
 * the T6 Charge); the lock starts the FB2 tracker (fb2_live.js), stage 1 starts on frames 0..22 while the capture goes on
 * (the initial rays live there; the K window closes 76 frames after the rays), and stage 2 scores every lightning
 * pattern (phases p130 = p220 mod 5) x q. offs: LCG steps from A's base-angle draw to B's (24 + a coin on frames 0-2
 * + bolts on frames 1-3). */
// FB2: the burst over the arena (emulator T6 render through the capture simulation, fb2_route/t6_capsim.py; frames 0-2
// read 1.6, 3.5, 6.0, so the trigger is 7.5 above the menu: frame 3; the one real FB2 clip, 14-47-09 with the aura,
// reads 5.2, 9.4, 15.8, 24 on frames 2-5). The tail goes below the menu: the default camera is darker there.
const CHG_BRIGHT_FB2 = [11, 16.2, 22.4, 28.4, 33.8, 38.7, 42.2, 42.8, 43.7, 46.3, 47.6, 47.7, 49.4, 50.3, 50, 49.9, 47.6, 48.1, 46.1, 44.2, 43.2, 39.9,
  37.8, 34.7, 27.5, 20.7, 14, 9.6, 5.4, 1.5, 2.4, -1.4, -5.2, -6.9, -7.1, -7, -7.1, -7.1, -7, -6.9, -6.9, -7, -6.9];   // frames 3..45
/* Duplighosts T1 (dup_charge/README.md): Mario's Super Charge first, then Bombette's Do Nothing. The battle camera is
 * bit-identical to the Hallway's on all 48 frames (readouts/data/charge_cams_mario_dup.json = charge_cams_mario_route.json),
 * so the Hallway table is used; Mario's Hallway capture patch scores NCC 0.90 on this arena's emulator render (the
 * Hallway's own 0.92). The burst over this room: the page's Hallway curve on frames 0-33 (within 0.7 levels in the
 * emulator), then 1.6-2.8 darker once the camera swings back (charge_dup_reader.json CHG_BRIGHT_dup_suggested: unverified
 * on console). No nuisance draws in the rays (the torches of kpa_01 draw nothing). */
const CHG_BRIGHT_DUP = [7.0, 12.3, 18.8, 27.3, 35.2, 41.8, 47.3, 49.0, 50.6, 54.2, 56.5, 57.3, 59.2, 61.6, 61.4, 61.6, 60.5, 61.7, 59.9, 57.5, 56.0, 50.7, 45.9,
  41.1, 30.3, 20.7, 14.7, 8.2, 3.2, 2.2, 4.2, 4.3, 4.5, 4.8, 4.8, 4.5, 4.4, 4.3, 4.1, 4.0, 4.1, 4.2, 4.3];   // frames 3..45
/* Jr. Troopa T1 / T3 / T5 (jr_charge/README.md section 5): the battle camera is bit-identical to the Hallway's (all 48
 * frames, any turn, any seed; readouts/data/charge_cams_mario_jr.json), so the Hallway table is used; the Hallway capture
 * Mario patch matches the Jr. render at NCC 0.88 (dy -3). The burst over this arena: the page's Hallway curve plus the
 * emulator's Jr. - Hallway difference until v81. v82: measured on the console (log 1794169121337, 9 Jr. Charges, one picture per
 * game frame from the trigger, the median per frame; the two Charges with a frame of no picture of their own cut there).
 * The emulator curve was 2-4 levels darker on frames 7-26, so the placement moved a skip into the rise and back out at
 * frame ~21 (13 frames one off): 4 of 9 first reads no-locked (ratio 1.0x) and locked only on a re-read 1.4-1.6 s later.
 * No nuisance draws in the rays. */
const CHG_BRIGHT_JR = [7.1, 12.9, 19.5, 28.0, 36.5, 43.6, 48.6, 50.0, 51.5, 54.4, 57.2, 58.0, 60.0, 62.2, 61.7, 61.3, 61.6, 64.2, 60.8, 60.1, 58.4, 53.2, 47.8,
  42.2, 31.0, 21.3, 15.4, 8.9, 3.6, 1.9, 4.1, 2.4, 2.7, 3.7, 1.8, 1.6, 1.6, 1.4, 1.4, 1.3, 1.4, 1.2, 1.1];   // frames 3..45   // frames 3..45
/* Final Bowser phase 2, T1-T4 (Bowser's star aura up; fb14_live.js): the burst over the arena with Lakilester beside Mario.
 * v74-v81: the emulator T1 render through the capture simulation (fb2_route/t14_log.py SHOTS + t6_capsim.py), never seen
 * on a console. v82: the console (log 1794169517521, the T1 Charge as its lock placed it, frame 10 and 44 interpolated)
 * reads the same shape about 1.2x as bright (plateau 55 against 46.6): the T2 Charge of that fight peaked at +58, more
 * than 10 over the emulator curve on 4 pictures, so the shape check called it a false trigger and the T2 lock never ran. */
const CHG_BRIGHT_FB1 = [9.6, 15.4, 24.6, 32.1, 39.0, 44.7, 45.4, 45.5, 45.7, 47.7, 49.9, 50.1, 53.0, 55.0, 55.2, 54.9, 53.9, 55.8, 51.2, 49.2, 46.9,
  42.2, 37.8, 33.9, 24.1, 15.9, 11.5, 5.2, 1.9, 3.5, 6.7, 3.7, -1.3, -2.5, -2.7, -2.5, -3.1, -2.9, -3.8, -3.6, -4.3, -4.6, -4.9];   // frames 3..45
/* v109 (console fb0722 T5: Peach Beam's flash triggered the T6 reader at base 29.6 / m 39.5, its read moved the route to T7): a
 * Final Bowser Charge starts from a lit arena, base 81-85 (fb1) / 81-96 (fb2) at every console lock of Nov 9-15; false triggers
 * read 30-63. Under CHG_FB_BASEMIN it is no Charge */
const CHG_FB_BASEMIN = 70;
/* v114 (console fb1810, the backup T7 Charge after the Life Shroom): FB2's search found nothing clear on 2 of 3 replays of the clip
 * (ratio 1.03-1.15); the same pictures placed one frame earlier lock 5f018a3e (3531, 2.73x), as T1-T4's fb1 read of them does
 * (4826, 1.98x). On the backup T7 a no-lock is searched again on the pictures shifted by -1, +1, -2, +2 frames (chgSolve), the
 * clock moved with the shift. window.__fb2Wide (tests): force the backup's search either way. */
const chgFb2Wide = () => (window.__fb2Wide != null ? !!window.__fb2Wide : typeof fb2BackupOn === 'function' && fb2BackupOn());
/* v247 (the 8 Final Bowser T1 reads no placement locked, true seeds from the next lock: each scores 3700-7100 in stage 2, far over
 * any wrong seed (3546 over 404 reads), but stage 1 ranked A's initial rays past 16384 on 4 of them at every placement). Stage 1's
 * tables drop the frames where the game holds the master alpha at 255 (t 16..19, the brightest of A's initial rays); scored at 192 of
 * 255 they put the true A rays of those 4 at ranks 189-3434 (joint 0-58), but they lose others (1f95a61f T2: 16169th -> past 16384;
 * three re-reads that lock only on the wide search: 15924-58482th -> lost). So the held tables are a second stage-1 pass (chgSearch
 * rank, CHG_K_HOLD / CHG_HOLD_OWN_A) whose candidates join the first pass's. kernel.c setHold */
const CHG_FB1_HOLD = 192;
const CHG_PROF = {
  hw: { id: 'hw', turn: 'hw_spiny', cams: () => CHG_CAMS, mario: () => CHG_MARIO, bright: () => CHG_BRIGHT, bolts: false, early: false, offs: [24, 25], effects: [0, 1], trigLo: 5, trigHi: 25, trigN: true, tol: () => 1.5, trigMin: 250, trigMax: 1000, baseMin: 30, shape: true },
  fb2: { id: 'fb2', turn: 'fb2_pb', cams: () => CHG_CAMS_FB2 || CHG_CAMS, mario: () => CHG_MARIO_FB2 || CHG_MARIO, bright: () => CHG_BRIGHT_FB2 || CHG_BRIGHT, bolts: true, early: true, offs: [24, 25, 26, 27], effects: [0], baseMin: CHG_FB_BASEMIN, trigLo: 7.5, trigHi: 20, tol: tb => 1.5 + 0.08 * Math.abs(tb), trigMin: 0, trigMax: 4000 },
  // dup: the route step with chg 'dup' (Duplighosts, Charge-lock route). The lock starts the zero-wait tracker as on the
  // Hallway; its plan is Bombette's Do Nothing (profile dup3: 3+ copies, 4 as tie-break). altMs (v76; v77: CHG_PRESS): retries only while the
  // runner would still be waiting on Do Nothing (the natural confirm is ~2-3 s after the rays).
  // fb1: Final Bowser phase 2 T1, T2, T4 (route steps with chg 'fb1'): the aura's draws between the rays' (kernel.c fb1score);
  // both effects in stage 1 (A's initial rays alone ranked the true seed below 65536 on the T1 render: Lakilester and the
  // stars cover part of them), B's base draw 24 .. 38 steps after A's (the aura's draws on frames 0-2); the lock starts the
  // T1-T4 tracker (fb14_live.js). A real bar hide arms it, as on the Hallway.
  // v88: dxK, cenAlts: this read only finds the seed within ~0.5 world units of the rays' true centre (stage 1 drops it
  // further off: console 4bc65351 T1 locks at dx 0 and -0.5, not at +0.5; the true seed still scores 5255 there in stage 2),
  // and Mario's patch places the centre only that well: 0.35 world units per raster px of his shift (the projection: 17 raster
  // px = 5.7, the console c565d268 T1 locks at 6.0 for his 17.1 px, at 5 or 7 it reads noise; 0.37 put it at 6.3), and the
  // re-reads try the centre half a unit to either side before the frame shifts.
  fb1: { id: 'fb1', turn: null, cams: () => CHG_CAMS_FB2 || CHG_CAMS, mario: () => CHG_MARIO_FB2 || CHG_MARIO, bright: () => CHG_BRIGHT_FB1, bolts: false, aura: true, early: false, offs: Array.from({ length: 15 }, (_, i) => 24 + i), effects: [0, 1], s1hold: CHG_FB1_HOLD, trigLo: 6, trigHi: 27, trigN: true, trigCut: [12.5, 20.0], shapeUp: 0.2, shiftAlts: [-1, 1], shiftWide: true, dxK: 0.35, cenAlts: [[0.5, 0], [-0.5, 0]], tol: tb => 4 + 0.3 * Math.abs(tb), trigMin: 250, trigMax: 1000, baseMin: CHG_FB_BASEMIN, shape: true, altMs: 12000 },
  dup: { id: 'dup', turn: null, cams: () => CHG_CAMS, mario: () => CHG_MARIO, bright: () => CHG_BRIGHT_DUP, bolts: false, early: false, offs: [24, 25], effects: [0, 1], trigLo: 5, trigHi: 25, trigN: true, tol: () => 1.5, trigMin: 250, trigMax: 1000, baseMin: 30, shape: true, altMs: 6000 },
  // jr: the Jr. Troopa steps (chg 'jr'). The lock goes to jrLock (jr_live.js): the T1 lock starts the tracker that carries it
  // through the fight; the T3 / T5 locks check the carry or start it again.
  jr: { id: 'jr', turn: null, cams: () => CHG_CAMS, mario: () => CHG_MARIO, bright: () => CHG_BRIGHT_JR, bolts: false, early: false, offs: [24, 25], effects: [0, 1], trigLo: 5, trigHi: 25, trigN: true, tol: () => 1.5, trigMin: 250, trigMax: 1000, baseMin: 30, shape: true } };
/* v328 (Glitchless): Huff N. Puff (flo_21, battle 0x1900), the route's Charges (T1-T3 Normal, T1-T2 Risky; glpb_live.js gbHuff*). The battle
 * camera and Mario's home are the Hallway's (emulator: every camera of the 48 frames bit-identical to charge_cams_mario_route.json; the
 * runner's console clip 12-19 16:15 has Mario at the Hallway's place, the patch's dx 0). What differs (that clip; README v328):
 *  - the rays are yellow-white over a cream cloud floor and a blue sky: in luma they barely show over the clouds. The read takes each
 *    pixel's darkest channel (chan 'min': white rays lift it over both the cream (low blue) and the sky (low red)): the true seeds of the
 *    clip's two Charges score 2719 / 2382 against ~1000 for the best wrong ones (luma: 1653 / 1889 against ~750);
 *  - the console drops every third picture of the rays (the effect's overdraw): stage 1 keeps the true seed only in a 65536 heap, at
 *    joint ranks 397-1406 - k 65536, m2 5000 (native: 3.5 s stage 1, 1.8 s stage 2);
 *  - the camera zooms in at the bar's hide (+17 levels over the cream: the Hallway trigger would fire on the zoom, 12 frames early) and the
 *    burst adds only +17 on the zoomed plateau: the trigger is the bar's hide (hideTrig: frame 3 is 13 game frames after it, as on the
 *    Hallway: both of the clip's Charges), the placement weighs the first picture by that time, the burst curve is the clip's own;
 *  - no Mario patch (none for the min channel; the camera table's centre is his place): no notseen / dxw. */
const CHG_BRIGHT_HUFF = [0.9, 1.7, 2.7, 5.0, 9.1, 10.5, 12.2, 13.2, 13.4, 13.9, 14.2, 14.6, 15.5, 16.5, 17.1, 17.4, 15.6, 15.8, 15.9, 14.1, 13.0, 13.0, 10.4,
  9.8, 9.8, 5.7, 4.4, 1.8, 1.3, 0.9, -3.7, -11.6, -17.9, -20.7, -21.2, -21.5, -21.9, -22.4, -22.6, -22.7, -22.8, -22.9, -23.0];   // frames 3..45, over the zoomed plateau (the clip's two Charges)
CHG_PROF.huff = { id: 'huff', turn: null, cams: () => CHG_CAMS, mario: () => null, bright: () => CHG_BRIGHT_HUFF, bolts: false, early: false, offs: [24, 25], effects: [0, 1],
  trigLo: 5, trigHi: 25, tol: () => 5, trigMin: 0, trigMax: 3000, k: 65536, m2: 5000, chan: 'min', hideTrig: 13, noFalse: true, freshMin: 1.8 };     // (freshMin: a repeated picture differs by up to 1.3 in the min channel on the clip, a new one by 2.4+)
// v85, Normal Boots Hallway T1 (route step chg 'nbhw'): the Hallway's reader (hw), the lock handed to jrLock (jr_live.js, HW_SEQ_NB)
/* v252 (console 12-06 14:20 Hallway T1: a lock on the 5th placement, 7.5 s after the rays; over the 24 uploaded Normal Boots Hallway
 * reads 15 first placements failed, 14 of them the same way: a skip put at game frame 8, the locking placement had none). With Goombario
 * out the burst runs 2-3 levels above CHG_BRIGHT on frames 7-19 (the 24 locked placements' mean, sd 0.4-1.4 there), so the DP met the
 * brighter pictures by placing them a frame later. Its own curve: the mean of the 24 locked placements, frames 3..45 */
const CHG_BRIGHT_NBHW = [7.5, 13.1, 20, 29, 37.6, 45.1, 50.1, 51.6, 52.7, 55.7, 58.2, 59.1, 61.1, 63.7, 63.7, 64.1, 63.2, 63, 60.1, 57.9, 54, 48, 42.7,
  34.6, 25.7, 18.3, 14.2, 8.4, 3.4, 2.2, 4.9, 8.1, 8.7, 7.7, 6.1, 5.9, 5.8, 5.7, 5.7, 5.5, 5.4, 5.2, 5.1];
CHG_PROF.nbhw = Object.assign({}, CHG_PROF.hw, { id: 'nbhw', turn: null, bright: () => (window.__nbhwOldBright ? CHG_BRIGHT : CHG_BRIGHT_NBHW) });     // (__nbhwOldBright: tests)
/* the burst's first picture (frame 3) comes 13 game frames after the bar hides for the Charge confirm: 433-478 ms on the
 * 7 route clips and the first live attempt. hw: the trigger only counts trigMin..trigMax ms after a hide that ended a
 * real bar-up (600+ ms, as hudWatch's barHide); a flicker of the coin box never arms it, and a hide with no burst in
 * that window says "Charge not seen" and waits for the next real hide (live log 1793736599276: armed on the hallway's
 * hide, triggered 2 s later on something else, re-armed on a flicker and captured the battle intro 10 s later while
 * the real Charge went by). */
const CHG_NCC_MIN = 0.5;     // Mario on frame 0 (route clips and live 0.94, FB2 0.85; a capture with no Charge 0.09)
const CHG_EARLY_N = 23;      // stage 1 and the joint stage need frames 0..21 (A's initial rays on 0..18, B's on 3..21)
const CHG_M2_OWN = 64;     // v116: the aura profile's extra stage-2 candidates per effect, by stage 1's own score (chgSearch)
/* v246 (the 8 uploaded Final Bowser T1 reads that no placement locked, each's true seed found back from its next lock: every one scores
 * 4600-7100 in stage 2 - far above any wrong seed's best, 3546 - but its initial rays sit near the noise top of all 2^32, so stage 1 or the
 * joint rank dropped it. Two (the 10:26 read, ee4290fe) had A's initial rays 51st-135th by their own score, just past the 64 sent on):
 * A's own picks for the aura profile go to CHG_M2_OWN_A (the extra ~190 cost ~0.3 s of stage 2) */
const CHG_M2_OWN_A = 256;
const FBH_TWINK_S = 180;     // v251: a Phase 1 -> Phase 2 gap under this skipped Twink (13:59: 115 s; with Twink 198-300 s in the gap history)
/* v247: the aura profile's second stage-1 pass (CHG_FB1_HOLD): K per effect and A's own picks (the true A rays of the 8 T1 reads: 49-3434th) */
const CHG_K_HOLD = 4096, CHG_HOLD_OWN_A = 256, CHG_K_ALT = 1024, CHG_ALT_B = true;     // v274: the second placement's stage-1 heaps (per effect, per worker)
const chgHoldW = P => (window.__chgHold != null ? window.__chgHold : P.s1hold || 0);
const chgHoldFuse = () => window.__chgFuse == null ? true : !!window.__chgFuse;     // v248: the held pass in the first scan (__chgFuse = false: the v247 order, tests)     // (__chgHold: tests; 0 turns the held pass off)
const CHG_K = 16384, CHG_K_FB2 = 65536, CHG_M2 = 300, CHG_K_WIDE = 65536, CHG_M2_WIDE = 1000, CHG_IMPS = Array.from({ length: 136 }, (_, i) => 40 + i);   // Spiny Flip thrown with A: impact +40..+175
/* v235 (the true seed's rank on the 30 kept fb2 reads that locked live on a full search, window.__chgTrue: stage 1 median 1362, 90% 16129,
 * max 47261, one beyond 65536; the 19:30 T4's 26085th; f0b4baf8's 27572nd and 463rd after the joint stage, past the 300 sent on): Final
 * Bowser keeps CHG_K_FB2V stage-1 seeds and sends CHG_M2_FB2 on. Replayed: 28 / 30 true locks (27 before), no wrong lock, median search
 * 3.3 -> 3.7 s (a miss runs longer) */
const CHG_K_FB2V = 196608, CHG_M2_FB2 = 1000;
const chgKfb2 = () => (typeof window !== 'undefined' && window.__chgKfb2) || CHG_K_FB2V;     // (tests: window.__chgKfb2)
const chgM2fb2 = () => (typeof window !== 'undefined' && window.__chgM2fb2) || CHG_M2_FB2;     // (tests: window.__chgM2fb2)
const CHG_LAGS = [[0, 0.75], [1, 0.25]], CHG_QMAX = 10, CHG_QTOL = 0.02;   // console lag frames after the rays (weights); most q kept, within 2% of the best q
const CHG_SHIFTS = [[-2, 0.15], [-1, 0.25], [0, 0.4], [1, 0.2]];     // Spiny Flip confirm vs the bar's hiding (a dropped picture reads it late)
const CHG = { state: 'idle', ring: [], frames: [], res: null };
function chgEnabled() { const el = $('s-chg'); return !el || el.checked; }
/* any Hallway Bowser step arms the Hallway Charge (the runner is often on T2 after a retry; a burst seen there sets the
 * route back to T1, chgFrame) */
const chgHallStep = s => !!(s && s.t && /^Hallway Bowser/.test(s.t));
function chgProfNow() { if (typeof gbChgProf === 'function') { const g = gbChgProf(); if (g !== undefined) return g; }     /* v317: the Glitchless category reads only what its route asks (glpb_live.js) */ const s = isRoute() && RT()[routeStep]; if (!s) return null; if (s.fb14 && s.fb14role === 'lever' && !s.chg && !s.nb) return CHG_PROF.fb1;     /* v109 (fb0722: T3's Do Nothing unread after a hit, the route sat on T3 and T4's Charge was never read): T3's step reads T4's Charge, whose burst moves the route (fb14StepByBurst) */ if (s.nb) return (s.chg && CHG_PROF[s.chg]) || null;     /* v84: a Normal Boots step reads only its own chg (v85: the Duplighosts', Jr. Troopa's, Hallway T1's) */ if (chgHallStep(s)) return CHG_PROF.hw; if (s.turn === 'fb2_k') return CHG_PROF.fb2;     /* v93: T6's own step reads the T6 Charge too */ if (s.chg && CHG_PROF[s.chg]) return CHG_PROF[s.chg]; for (const k in CHG_PROF) if (CHG_PROF[k].turn && CHG_PROF[k].turn === s.turn) return CHG_PROF[k]; return null; }
function chgStepActive() { return !!chgProfNow(); }
/* Which arena the capture shows, read at a real bar hide (the menu just closed, battle camera): the band under the
 * battle floor (320-space y 165-190) is the dark bushes in the Hallway (luma 45-67 at all 43 bar hides of the 14
 * Hallway clips) and the lit stone floor in Final Bowser's arena (114-116 on the FB2 clip); the top of the picture
 * (y 40-100) is the blue windows in the Hallway (B - R +27..+64) and the dark sky in Final Bowser's (+4..+11). Mario's
 * reference patch does not tell them apart (at the hide he is not in the Charge pose: NCC 0.08 with either patch).
 * The Duplighost room (kpa_01): that band is the purple floor, B - R +5..+18 on the console clip of the Duplighost fight
 * (aad978a3, the Surge route: luma 47-73 with the battle camera) and +10..+20 at the emulator's Charge hide, where the
 * Hallway's bushes are -25..-50 and Final Bowser's floor is lit (luma > 95). Checked over every 6th frame of 4 Hallway
 * clips and the FB2 clip: this rule never fires there (0 of 1610 frames), and on 167 of 252 frames of the Duplighost
 * clip. It is tested first: the Duplighost room's top band can read like the Hallway's (B - R up to +21). */
const CHG_ARENA_LOW = [30, 165, 300, 190], CHG_ARENA_TOP = [30, 40, 300, 100];
function chgArenaBox(b) { const [SX, OX, SY, OY] = chgMap(); return { x: (OX + b[0] * SX) / 1280, y: (OY + b[1] * SY) / 720, w: (b[2] - b[0]) * SX / 1280, h: (b[3] - b[1]) * SY / 720 }; }
function chgArena() {
  if (typeof window !== 'undefined' && window.__chgArenaTest) return window.__chgArenaTest();      // (tests: { a, L, br, lbr })
  const rgb = b => { const g = sample(chgArenaBox(b), 32, 8), n = g.length / 4; let r = 0, gr = 0, bl = 0; for (let i = 0; i < g.length; i += 4) { r += g[i]; gr += g[i + 1]; bl += g[i + 2]; } return [r / n, gr / n, bl / n]; };
  const lo = rgb(CHG_ARENA_LOW), tp = rgb(CHG_ARENA_TOP), L = 0.299 * lo[0] + 0.587 * lo[1] + 0.114 * lo[2], br = tp[2] - tp[0], lbr = lo[2] - lo[0];
  // v87: Final Bowser's lit floor reads L 95-125 (console 114, emulator renders ~100); a near-white picture (a flash, a fade:
  // console log bf4fbf04, L 245) is no arena
  return { a: chgArenaClass(L, br, lbr), L: +L.toFixed(1), br: +br.toFixed(1), lbr: +lbr.toFixed(1) };
}
function chgArenaClass(L, br, lbr) { return lbr > 2 && L > 30 && L < 95 && br < 30 ? 'dup' : L < 85 && br > 18 ? 'hw' : L > 95 && L < 170 && br < 18 && br > -15 ? 'fb' : chgArenaJr(L, br, lbr) ? 'jr' : null; }
/* Jr. Troopa's arena (Bowser's Castle) at a Charge hide: the grey stone floor (luma 59-68, B - R -1.5 .. -5.4) under grey
 * walls with the dark Bowser doors (top B - R +11 .. +15): the capture-simulated emulator renders and the one console
 * clip of the fight (8526dcdd, 2026-11-02 14:16:56: a T1 Super Charge). Tested after the other three. It moves no route
 * (the castle's corridors are grey stone too); the page logs it (chargeArenaJrSeen). */
const JR_ARENA = { L: [55, 75], br: [8, 17], lbr: [-7, -0.8] };
function chgArenaJr(L, br, lbr) { const A = JR_ARENA; return L > A.L[0] && L < A.L[1] && br > A.br[0] && br < A.br[1] && lbr > A.lbr[0] && lbr < A.lbr[1]; }
/* the profile for a Charge armed on this hide: the step's, unless the picture is the other arena (a black or faded picture
 * is neither). Final Bowser's arena is taken only at a real bar hide (the menu just closed): the Hallway's battle intro
 * flashes white (luma 120) and reads like its lit floor. The Hallway is taken at any arming, as the FB2 profile arms on
 * any hide (its dark bushes and blue windows do not occur in Final Bowser's arena). On the FB2 step
 * (or past it) a Hallway picture is a Hallway retry: the Hallway profile, and the burst sets the route to Hallway T1
 * (chgPendResolve). On a Hallway step a Final Bowser picture is that battle reached: the route goes to the FB2 step. */
/* The Duplighost step (Charge-lock route): a Hallway picture is a Hallway retry (the Hallway profile; its burst sets
 * Hallway T1), a Final Bowser picture at a real hide moves the route there. On a Hallway or Final Bowser step, the
 * Duplighost room at a real hide is that fight (a reset to an earlier save): the route goes to the Duplighost step, but
 * only on the Charge-lock route (on the RTA route the Duplighosts have no Charge to read). */
/* v87: the arena moves are gated by the run's order and its clock (log bf4fbf04: a near-white picture on the Duplighosts' step
 * read as Final Bowser's arena and moved the route there). Fights go Duplighosts -> Jr. Troopa -> Hallway -> Final Bowser; an
 * automatic move forward is one fight at a time and only after that fight's minimum time since the fight before it was last
 * active (its steps, its Charges), from the runner's console sessions (2026-11-09: Duplighosts -> Jr. Troopa 190-440 s, Jr.
 * Troopa -> Hallway ~140 s, Hallway -> Final Bowser 173 s; Duplighosts -> Final Bowser ~20 min) with a margin; Final Bowser
 * also needs 5 minutes after the Duplighosts. A move back (a retry or a reset to an earlier save) is allowed as before. A
 * skipped fight is never automatic. Manual step changes always go and restart that fight's clock (setStep). Every refused
 * move is logged (arenaRejected). */
const ARENA_ORDER = { dup: 0, jr: 1, hw: 2, fb: 3 }, ARENA_MIN = { jr: 90000, hw: 60000, fb: 80000 }, ARENA_FB_AFTER_DUP = 300000;
const ARENA = { seen: {} };
function arenaFightOf(i) {
  const s = RT()[i]; if (!s) return null;
  if (s.chg === 'dup') return 'dup'; if (s.chg === 'jr' || s.jr != null) return 'jr'; if (s.fb14 || s.fbp1 || s.chg === 'fb1' || s.turn === CHG_PROF.fb2.turn || s.turn === 'fb2_k') return 'fb';
  if (/^Hallway Bowser/.test(s.t || '') || s.turn === 'hw_spiny' || s.chg === 'nbhw') return 'hw'; return null;
}
function arenaNote(i, t) { const f = arenaFightOf(i); if (f) ARENA.seen[f] = t != null ? t : performance.now(); }
function arenaReset(t) { ARENA.seen = {}; arenaNote(routeStep, t); }
function arenaMoveOk(toI, A, t) {
  const now = t != null ? t : performance.now(), from = arenaFightOf(routeStep), to = arenaFightOf(toI);
  if (!from || !to || ARENA_ORDER[to] <= ARENA_ORDER[from]) return true;
  let why = null;
  if (ARENA_ORDER[to] - ARENA_ORDER[from] > 1) why = 'skips a fight (' + from + ' -> ' + to + ')';
  else { const last = ARENA.seen[from]; if (last == null || now - last < ARENA_MIN[to]) why = to + ' only ' + Math.round((now - (last == null ? now : last)) / 1000) + ' s after ' + from + ' (min ' + ARENA_MIN[to] / 1000 + ' s)'; }
  if (!why && to === 'fb' && ARENA.seen.dup != null && now - ARENA.seen.dup < ARENA_FB_AFTER_DUP) why = 'final bowser only ' + Math.round((now - ARENA.seen.dup) / 1000) + ' s after the Duplighosts (min ' + ARENA_FB_AFTER_DUP / 1000 + ' s)';
  if (why) { slog('arenaRejected', { from, to, step: routeStep, toStep: toI, why, L: A && A.L, br: A && A.br, lbr: A && A.lbr }); return false; }
  return true;
}
function chgArenaProf(P0, real) {
  if (typeof gbChgProf === 'function' && gbChgProf() !== undefined) return P0;     // v317: Glitchless: no arena moves (its route says the fight)
  const A = chgArena(); CHG.arenaSeen = { a: A.a, L: A.L, br: A.br, lbr: A.lbr, real: !!real };
  // v85, Normal Boots: a Hallway picture on a Jr. Troopa step is the Hallway (its T1 reads with nbhw); the other moves as v84 (none)
  if (typeof bootsNow === 'function' && bootsNow() === 'normal') {
    const hwI = RT().findIndex(x => x.chg === 'nbhw');
    if (P0 === CHG_PROF.jr && A.a === 'hw' && hwI >= 0 && arenaMoveOk(hwI, A)) { slog('chargeArena', { arena: 'hallway', step: routeStep, L: A.L, br: A.br, lbr: A.lbr, nb: true }); setStep(hwI); return CHG_PROF.nbhw; }
    return P0;
  } const fb1I = RT().findIndex(x => x.chg === 'fb1'), fbI = fb1I >= 0 ? fb1I : RT().findIndex(x => x.turn === CHG_PROF.fb2.turn), dupI = RT().findIndex(x => x.chg === 'dup'), jrI = RT().findIndex(x => x.chg === 'jr');
  // Jr. Troopa (jr_live.js): on his steps a Hallway picture is the Hallway (its burst sets Hallway T1), Final Bowser's arena at
  // a real hide that fight. His arena does not move the route from another fight's step: the castle corridors on the walk
  // after the fight are grey stone too, and no console clip of the fight exists to rule that out (jrI: the log only).
  if (P0 !== CHG_PROF.jr && real && A.a === 'jr' && jrI >= 0) slog('chargeArenaJrSeen', { step: routeStep, L: A.L, br: A.br, lbr: A.lbr });
  if (P0 === CHG_PROF.jr && A.a === 'hw') { slog('chargeArena', { arena: 'hallway', step: routeStep, L: A.L, br: A.br, lbr: A.lbr }); return CHG_PROF.hw; }
  // v76: a Duplighost retry. After Do Nothing the route moves on to Jr. Troopa by itself, and the runner often resets to the
  // Duplighosts (console session 2026-11-07: two Duplighost Charges on the Jr. Troopa step were locked as Jr. Troopa's T1,
  // jrFight / jrStart, and no Do Nothing was planned). The Duplighost room at a real bar hide is that fight; Jr. Troopa's
  // arena never reads as it (grey floor, B - R below 0; the rule needs B - R above +2 and is tested first).
  // v90 (log 1c4d37ef): a bar hide in the Duplighost room right after their fight was won (the route already on Jr. Troopa T1)
  // moved the route back to Duplighosts T1 and the runner had to click forward. A move back now waits for a real Charge burst
  // in that arena (chgBackResolve, at the end of the capture); no burst (chargeNotSeen), the route stays. A click always goes.
  if (P0 === CHG_PROF.jr && real && A.a === 'dup' && dupI >= 0) { slog('chargeArena', { arena: 'duplighosts', step: routeStep, L: A.L, br: A.br, lbr: A.lbr, held: true }); chgPendDrop('arena'); CHG.backTo = dupI; return CHG_PROF.dup; }
  if (P0 === CHG_PROF.jr && real && A.a === 'fb' && fbI >= 0 && arenaMoveOk(fbI, A)) { slog('chargeArena', { arena: 'final bowser', step: routeStep, L: A.L, br: A.br, lbr: A.lbr }); setStep(fbI); return fb1I >= 0 ? CHG_PROF.fb1 : CHG_PROF.fb2; }
  if ((P0 === CHG_PROF.fb2 || P0 === CHG_PROF.dup || P0 === CHG_PROF.fb1 || (P0 && P0.id === 'fbp1')) && A.a === 'hw') { slog('chargeArena', { arena: 'hallway', step: routeStep, L: A.L, br: A.br, lbr: A.lbr }); return CHG_PROF.hw; }
  // v116: from the Hallway, Final Bowser starts with Phase 1 (its step when the route has one: fbp1_live.js)
  const p1I = CHG_PROF.fbp1 ? RT().findIndex(x => x.fbp1) : -1, fbIn = P0 === CHG_PROF.hw && p1I >= 0 ? p1I : fbI;
  if ((P0 === CHG_PROF.hw || P0 === CHG_PROF.dup) && real && A.a === 'fb' && fbIn >= 0 && arenaMoveOk(fbIn, A)) { slog('chargeArena', { arena: 'final bowser', step: routeStep, L: A.L, br: A.br, lbr: A.lbr, phase1: fbIn === p1I || undefined }); chgPendDrop('arena'); setStep(fbIn); return fbIn === p1I ? CHG_PROF.fbp1 : fb1I >= 0 ? CHG_PROF.fb1 : CHG_PROF.fb2; }
  if ((P0 === CHG_PROF.hw || P0 === CHG_PROF.fb2 || P0 === CHG_PROF.fb1 || (P0 && P0.id === 'fbp1')) && real && A.a === 'dup' && dupI >= 0) { slog('chargeArena', { arena: 'duplighosts', step: routeStep, L: A.L, br: A.br, lbr: A.lbr, held: true }); chgPendDrop('arena'); CHG.backTo = dupI; return CHG_PROF.dup; }
  return P0;
}
const chgP = () => CHG.prof || CHG_PROF.hw;
/* The Hallway Charge confirm is anchored on the burst: the bar hide that would count as the hw_charge pre is held
 * (CHG.pend) until the capture shows a real Charge (shape and Mario); otherwise it is dropped and the pre stays open, so a
 * battle-entry hide (bar up while walking, then the fade from black) never shifts the route's confirms by one. A burst seen
 * on another Hallway step sets the route to T1 (chargeStepSet). The confirm time is the bar hide when it fits the burst
 * (the burst's frame 3 shows 13-15 game frames after the hide), else the trigger minus 14 frames. */
function chgPend(pr, tObs, key) {
  if (!chgEnabled() || !CHG_WASM || CHG_WASM.length < 100 || pr.id !== 'hw_charge' || chgProfNow() !== CHG_PROF.hw || !['idle', 'notseen', 'armed'].includes(CHG.state)) return false;
  CHG.pend = { pr, tObs, key }; return true;
}
function chgPendDrop(why) {
  const P = CHG.pend; if (!P) return; CHG.pend = null;
  if (V.preDone) delete V.preDone[P.key]; slog('chargePreDropped', { at: Math.round(P.tObs), why });
}
function chgPendResolve() {
  const hi = RT().findIndex(x => x.turn === 'hw_spiny'); if (hi < 0) return;
  const hidePre = RT()[hi].pre.findIndex(q => q.id === 'hw_charge'), hwPre = RT()[hi].pre[hidePre];
  const tBack = CHG.trig.t - 14 * FRAME - (3 - VAN.M()) * FRAME;      // HUD_HIDE.hw_charge 3, the confirm as hudWatch reads it
  let P = CHG.pend; CHG.pend = null;
  if (routeStep !== hi) { const from = routeStep; setStep(hi); slog('chargeStepSet', { from, to: hi }); P = null; }
  const tObs = P && Math.abs(P.tObs - tBack) < 4 * FRAME ? P.tObs : tBack;
  if (V.preDone && V.preDone[hi + ':' + hidePre] && !P && CHG.preUsed === CHG.trig.t) return;
  CHG.preUsed = CHG.trig.t; V.preDone = V.preDone || {}; V.preDone[hi + ':' + hidePre] = true;
  slog('chargeConfirm', { at: Math.round(tObs), from: P ? 'bar' : 'burst' }); preConfirm(hwPre, tObs);
}
/* v90: a held move back to the Duplighosts (chgArenaProf) goes once the capture has run a whole Charge burst in their arena */
function chgBackResolve() {
  const i = CHG.backTo; CHG.backTo = null; if (i == null || CHG.replay) return;
  if (routeStep !== i) { slog('chargeArenaBack', { from: routeStep, to: i }); setStep(i); }
}
let CHG_RESETS = 0;     // v332: chgReset's count (a search making its workers one a task stops at a reset)
function chgReset(why) { CHG_RESETS++; if (['capture', 'maps', 'search'].includes(CHG.state) && typeof slog === 'function') slog('chargeAbandoned', { state: CHG.state, why: why || null, prof: CHG.prof && CHG.prof.id, afterMs: CHG.trig ? Math.round(performance.now() - CHG.trig.t) : null });     /* v237 (console 12-04 17:11: T7's read, still searching at Goombario's confirm, was reset by T8's entry with no line in the log) */ if (CHG.pend) chgPendDrop('reset'); if (CHG.rec && CHG.rec.attempts.length && typeof chgRecEnd === 'function') chgRecEnd('reset'); if (CHG.workers) CHG.workers.forEach(w => w.terminate()); Object.assign(CHG, { state: 'idle', ring: [], frames: [], res: null, workers: null, means: [], trig: null, why: why || null, taps: [], pres: [], spiny: null, prof: null, early: null, info: null, armP: null, G: null, F0: null, skips: null, alt: 0, forced: 0, trigT0: null, rec: null, Gfix: null, seenG: null, attShift: 0, sweep: 0, gshift: 0, backTo: null, weakBest: null }); if (typeof fb2Reset === 'function') fb2Reset(); chgShow(); }
chgReset();
let chgCv = null, chgCtx = null;
function chgCanvas() { if (!chgCv) { chgCv = document.createElement('canvas'); chgCv.width = 640; chgCv.height = 480; chgCtx = chgCv.getContext('2d', { willReadFrequently: true }); } return chgCtx; }
/* the capture frame -> the 640x480 game raster (2 px per 320-space unit), luma */
function chgGrab() {
  const c = chgCanvas(), [vw, vh] = dims(), [SX, OX, SY, OY] = chgMap(), kx = 1280 / vw, ky = 720 / vh;
  c.setTransform(2 / SX * kx, 0, 0, 2 / SY * ky, 0.5 - 2 / SX * (0.5 + OX), 0.5 - 2 / SY * (0.5 + OY));
  c.fillStyle = '#000'; c.fillRect(-1e4, -1e4, 3e4, 3e4); c.drawImage(V.src || V.video, 0, 0, vw, vh); c.setTransform(1, 0, 0, 1, 0, 0);
  const d = c.getImageData(0, 0, 640, 480).data, Y = new Uint8Array(640 * 480);
  if (chgP().chan === 'min') { for (let i = 0, j = 0; j < Y.length; i += 4, j++) Y[j] = Math.min(d[i], d[i + 1], d[i + 2]); return Y; }     // v328: Huff's darkest channel
  for (let i = 0, j = 0; j < Y.length; i += 4, j++) Y[j] = (77 * d[i] + 150 * d[i + 1] + 29 * d[i + 2] + 128) >> 8;
  return Y;
}
/* per video frame (onFrame): arm on Hallway T1 while the status bar is hidden (the Charge confirm hides it 10 game
 * frames before frame 0), trigger on the burst, keep ~110 capture frames */
// v126: per picture while armed or capturing: the whole onFrame and its parts (coin box, Charge, Jr., HP/FB, the rest)
function chgCostAdd(a, b, m) {
  if (CHG.replay || (CHG.state !== 'armed' && CHG.state !== 'capture')) return;
  const C = CHG.cost || (CHG.cost = { n: 0, tot: 0, over: 0, max: 0, p: [0, 0, 0, 0, 0] }), d = b - a; C.n++; C.tot += d; if (d > 16) C.over++; C.max = Math.max(C.max, d);
  const pts = m.concat([b]); for (let k = 0; k < 5 && k + 1 < pts.length; k++) C.p[k] += pts[k + 1] - pts[k];
}
function chgCostSum() { const C = CHG.cost; if (!C || !C.n) return null; const f = x => +(x / C.n).toFixed(1); return { n: C.n, ms: f(C.tot), over16: +(C.over / C.n).toFixed(2), max: Math.round(C.max), coin: f(C.p[0]), chg: f(C.p[1]), jr: f(C.p[2]), hpfb: f(C.p[3]), rest: f(C.p[4]) }; }
/* v226 (console 2026-12-03 15:15, Normal Boots Goombario: Hallway T4's lock left the reader 'locked' (the coin tracker only) through the
 * Hallway's T5 Power Bounce, Phase 1's holding step and phase 2 T2: no Super Charge was triggered until the route was stepped by hand to T3
 * (whose step change resets the reader). On a Normal Boots Final Bowser step the lock of an earlier fight (Duplighosts, Jr. Troopa,
 * Hallway) is stale: the reader watches again */
function chgNbFbStale() {
  const s = isRoute() && RT()[routeStep]; if (!s || !s.nb || s.chg !== 'fb2' || !CHG.prof) return false;
  return ['hw', 'nbhw', 'jr', 'dup'].includes(CHG.prof.id);
}
function chgFrame(t, present) {
  if (typeof gchFrame === 'function') gchFrame(t);     // v209: Goombario's Charge rays (gch_live.js), whatever the reader does
  if (V.frames % 15 === 0) chgShow();
  if (!chgEnabled() || !CHG_WASM || CHG_WASM.length < 100) return;
  const glc = typeof gbChgProf === 'function' && gbChgProf() !== undefined;     // v317: Glitchless (glpb_live.js): none of Any%'s Final Bowser trackers
  if (!glc && CHG.trig && chgP().id === 'fb2' && typeof fb2Frame === 'function') fb2Frame(t, present);   // FB2: the popup and the coin from the trigger on
  if (!glc && typeof fb2T5Watch === 'function') fb2T5Watch(t, present);
  if (!glc && typeof fb2AtkWatch === 'function') fb2AtkWatch(t, present);     // v167: Bowser's T6 attack (Fire Breath or not) on the main T7 step     // v156: Mario's HP after Bowser's T5 attack, on T6's step before its Charge
  // v188 (console 11-29 14:54, a run from the Duplighosts: Hallway T3's Power Bounce, hallwayDone, then the route stayed on Hallway T3 through
  // Phase 1 - the Hallway lock kept the reader 'locked' (the coin tracker only), so no bar hide reached chgArenaProf and Phase 1's arena and
  // Charge were never seen): once the Hallway is done, the reader watches again (a retry's Charge, or Final Bowser's arena -> Phase 1)
  // v194 (console 11-29 16:59, on v193: v192's move to Phase 1 at the Hallway's last press left the Hallway's lock in the reader on Phase 1's
  // step, where this check did not run: Phase 1's Charge was never read, no beep): a Hallway lock on Phase 1's step is reset too
  if (!glc && ['locked', 'nolock', 'failed'].includes(CHG.state) && isRoute() && ((st.hwDone && chgHallStep(RT()[routeStep])) || (RT()[routeStep] && RT()[routeStep].fbp1 && CHG.prof && CHG.prof.id === 'hw') || chgNbFbStale())) { slog('chargeRearmAfterHallway', { from: CHG.state, step: routeStep, prof: CHG.prof && CHG.prof.id }); chgReset(); }
  if (CHG.state !== 'idle' && CHG.state !== 'notseen' && CHG.state !== 'armed' && CHG.state !== 'capture') { chgCoin(t, present); return; }
  if (!chgStepActive()) { if (CHG.state !== 'idle') chgReset(); return; }
  if (present && V.presentSince) CHG.menuSince = V.presentSince;            // the turn-1 menu's coin (for the q check)
  CHG.presN = present ? (CHG.presN || 0) + 1 : 0;
  if (present && CHG.state !== 'capture' && (CHG.state !== 'armed' || CHG.presN > 15)) { if (CHG.state === 'armed') { CHG.state = 'idle'; CHG.ring = []; CHG.means = []; } CHG.hideT = null; CHG.armP = null; return; }   // the burst can flicker the coin box: only a bar back for 1/4 s disarms
  // v327.1 (HighCaps 16:09, read ...lmy6aw: the Jump menu opening triggered a capture 1.1 s before the menu was confirmed; the bar hid at
  // +0.95 s inside it, the Super Charge's burst came at +1.45 s, and the reader, still on the false capture, read "no Mario" and never saw
  // it): a confirm's bar hide in the middle of a capture means the capture was the menu: the reader arms again from that hide, the
  // capture's pictures from it fed again (as after a false trigger). A Charge's own capture starts after its bar hide. __chgNoHideRestart
  if (CHG.state === 'capture' && !present && V.hudGone === t && V.hudWasUp > 600 && CHG.trig && t > CHG.trig.tRaw + 100 && !CHG.replay && !chgP().hideTrig && !window.__chgNoHideRestart) chgHideRestart(t);     // (v328's hide-triggered reads start at the hide: not them)
  if (CHG.hideT == null && !present) {
    CHG.backTo = null; const real = V.hudGone === t && V.hudWasUp > 600, P = chgArenaProf(chgProfNow(), real);
    // a capture the other arena's profile started (the FB2 profile arms on any hide) is not this Charge: drop it
    if (CHG.state === 'capture' && CHG.prof && CHG.prof !== P) { slog('chargeArenaDrop', { prof: CHG.prof.id }); CHG.state = 'idle'; CHG.frames = []; CHG.ring = []; CHG.means = []; CHG.trig = null; CHG.early = null; if (CHG.workers) { CHG.workers.forEach(w => w.terminate()); CHG.workers = null; } if (typeof fb2Reset === 'function') fb2Reset(); }
    if (P.trigMin && !real) { CHG.hideT = -1e12; CHG.armP = null; return; }   // not a confirm: the bar was not up
    CHG.hideT = t; CHG.armP = P; CHG.menu = CHG.menuSince ? { from: CHG.menuSince + 1000, to: t - 4 * FRAME, taps: (V.hist || []).filter(x => x > CHG.menuSince + 1000 && x < t) } : null;
  }
  if (CHG.state === 'idle' || CHG.state === 'notseen') { const P = CHG.armP || chgProfNow(); if (t - CHG.hideT > P.trigMax) return; if (typeof fb14ArmOk === 'function' && !fb14ArmOk(P, t)) return; if (typeof fbp1ArmOk === 'function' && !fbp1ArmOk(P, t)) return; CHG.state = 'armed'; CHG.ring = []; CHG.means = []; CHG.prof = P; CHG.cost = null; }
  if (chgWkSync()) return;      // v126: the worker reads this Charge's pictures (chgWkPic)
  const g = sample(chgGame(), 32, 24); let m = 0; for (let i = 0; i < g.length; i += 4) m += 0.299 * g[i] + 0.587 * g[i + 1] + 0.114 * g[i + 2]; m /= 768;
  chgPic(t, m, null, 0);
}
/* v126: the frame worker (capture.js) while a Charge is armed or read: every picture, in order, from its own thread; the
 * page's video callbacks then grab nothing for the Charge. On from the frame after the arming one, off once the read is in
 * (or disarmed). A picture within 8 ms of the last one taken is the same frame seen twice at the switch. */
function chgWkWant() { return !!(V.bgWorker && !CHG.replay && !window.__noBgWorker && (CHG.state === 'armed' || CHG.state === 'capture')); }
function chgWkSync() {
  const w = chgWkWant();
  if (w !== !!CHG.wkOn) { CHG.wkOn = w; CHG.wkArmed = false; V.wkFeed = false; if (w) { const [SX, OX, SY, OY] = chgMap(), G = chgGame(); bgWorkerGrab({ SX, OX, SY, OY, gx: G.x, gy: G.y, gw: G.w, gh: G.h, min: chgP().chan === 'min' }); } else bgWorkerGrab(null); }
  return w && CHG.wkArmed;
}
function chgWkPic(t, m, Y, ms) {
  if (!CHG.wkOn) return;
  if (!chgWkWant()) { chgWkSync(); return; }     // the read is in (or disarmed): the worker stops grabbing
  CHG.wkArmed = true; V.wkFeed = true;
  const last = CHG.state === 'capture' ? CHG.frames[CHG.frames.length - 1] : CHG.ring[CHG.ring.length - 1];
  if (last && t < last.t + 8) return;
  chgPic(t, m, Y, ms);
  if (!chgWkWant()) chgWkSync();
}
/* v253 (emulator e2e with the true seed, 51ed270b T2, both runs: a sky bolt flashed ~0.2 s before the Super Charge's burst and set off the
 * trigger; the burst came while that false capture ran (the shape check needs ~0.3 s to reject it), so when it was rejected the burst was
 * already past the trigger band (+6..+27 over the menu) and the read ended "Charge not seen: no burst" - no T2 lock, a blind press, a hit).
 * On a false trigger the pictures it held are fed again from the first one where the flash has faded back under the band, against the
 * menu's brightness from before it: a burst that started inside the false capture triggers on its own first frame */
function chgRefeedAfterFalse() {
  const F = CHG.frames, T0 = CHG.trig, P = CHG.prof || CHG_PROF.hw; if (!T0 || !F || F.length < 3 || CHG.refeeding) return false;
  let k = -1; for (let i = (T0.i || 0) + 1; i < F.length; i++) if (F[i].m < T0.base + P.trigLo) { k = i; break; }     // (F starts with the ring before the trigger: from the picture after the trigger's)
  if (k < 0 || k >= F.length - 1) return false;
  const pre = F.slice(0, k), rest = F.slice(k); CHG.state = 'armed'; CHG.ring = pre.slice(-16); CHG.frames = [];
  slog('chargeRefeed', { frames: rest.length, from: Math.round(rest[0].t - T0.t) });
  CHG.refeeding = true; try { for (const fr of rest) chgPic(fr.t, fr.m, fr.Y, 0); } finally { CHG.refeeding = false; }
  return true;
}
function chgHideRestart(t) {
  const F = CHG.frames, T = CHG.trig;
  slog('chargeHideRestart', { afterTrigMs: Math.round(t - T.tRaw), frames: F.length });
  T.fal = true; if (typeof fb14FalseBurst === 'function') fb14FalseBurst();
  if (CHG.workers) { CHG.workers.forEach(w => w.terminate()); CHG.workers = null; } CHG.early = null; CHG.searchP = null;
  const pre = F.filter(f => f.t < t), rest = F.filter(f => f.t >= t);
  CHG.state = 'armed'; CHG.hideT = t; CHG.ring = pre.slice(-16); CHG.means = []; CHG.frames = []; CHG.trig = null;
  CHG.refeeding = true; try { for (const fr of rest) chgPic(fr.t, fr.m, fr.Y, 0); } finally { CHG.refeeding = false; }
}
function chgPic(t, m, Yw, msW) {
  if (window.__chgTrace) window.__chgTrace.push([+t.toFixed(1), +m.toFixed(2), CHG.state]);     // (diagnostic: every picture's brightness and the reader's state)
  const tg = performance.now(), last = CHG.state === 'capture' ? CHG.frames[CHG.frames.length - 1] : CHG.ring[CHG.ring.length - 1];
  // FB2: a repeated picture (same coarse brightness) reuses the raster: half the grabs. v75: only right after a fresh grab
  // (each game frame shows on 2 captures): two game frames in a row with the same coarse brightness made the second a
  // copy of the first, a skipped frame in the placement, and the T6 Charge of an end-to-end run never locked
  const rep = chgP().id === 'fb2' && last && !last.rep && Math.abs(last.m - m) < 0.02;
  const fr = { t, m, Y: rep ? last.Y : (Yw || chgGrab()), rep, wk: !!Yw }; if (!rep) CHG.grabMs = (CHG.grabMs || 0) * 0.9 + 0.1 * (Yw ? msW : performance.now() - tg);
  if (CHG.state === 'armed') {
    CHG.ring.push(fr); if (CHG.ring.length > 16) CHG.ring.shift(); CHG.means.push(m); if (CHG.means.length > 12) CHG.means.shift();
    const P0 = CHG.prof || CHG_PROF.hw;
    if (t - CHG.hideT > P0.trigMax) { CHG.state = P0.trigMin ? 'notseen' : 'idle'; CHG.ring = []; CHG.frames = []; if (P0.trigMin) { CHG.why = 'Charge not seen: no burst ' + P0.trigMin + '-' + P0.trigMax + ' ms after the bar hid'; slog('chargeNotSeen', { hideAt: Math.round(CHG.hideT), why: 'no burst' }); chgPendDrop('no burst'); chgShow(); } return; }
    // v328 (Huff): frame 3 is 13 game frames after the bar's hide; the first picture from ~frame 2.4 on starts the placement (its frame by time)
    if (P0.hideTrig && CHG.hideT > 0 && t - CHG.hideT >= (P0.hideTrig - 0.6) * FRAME && CHG.means.length >= 4) {
      const base = CHG.means.slice(0, -1).sort((a, b) => a - b)[(CHG.means.length - 1) >> 1], t3 = CHG.hideT + P0.hideTrig * FRAME;
      CHG.state = 'capture'; CHG.trig = { t: t3, tRaw: t, n: 3, base, baseShape: base, i: CHG.ring.length - 1, d0: m - base, hideT: CHG.hideT, t3 }; CHG.trig0 = Object.assign({}, CHG.trig); CHG.Fm = null; CHG.shapeBad = 0;
      CHG.frames = CHG.ring.slice(); CHG.ring = []; slog('chargeTrigger', { prof: P0.id, base: +base.toFixed(1), m: +m.toFixed(1), byHide: true, afterHideMs: Math.round(t - CHG.hideT) });
      chgShow(); return;
    }
    if (CHG.means.length >= 8 && t - CHG.hideT >= P0.trigMin && !P0.hideTrig) {
      const base = CHG.means.slice(0, -1).sort((a, b) => a - b)[CHG.means.length >> 1];
      const P = CHG.prof || CHG_PROF.hw;
      if (m > base + P.trigLo && m < base + P.trigHi && !(P.baseMin && base < P.baseMin)) {   // baseMin: a fade from black (battle entry) is no Charge
        // which burst frame the trigger picture is (hw): frame 3 reads +7.0..7.8 on every clip and live trigger; when the
        // browser dropped frame 3's pictures the first one above the menu is frame 4 (+12.5) or 5 (+19.4), and v69 took it
        // as frame 3 (or, at +19.4, did not trigger at all): every frame after it one or two off, no lock
        if (P.id === 'fb2' && typeof fbnbTrigOk === 'function' && !fbnbTrigOk(t)) return;     // v262: on the Normal Boots Goombario Final Bowser steps a burst long after the bar hid is no Super Charge (the Peach / Star Beam)
        const d0 = m - base, cut = P.trigCut || [9.85, 15.95], n0 = P.trigN ? (d0 < cut[0] ? 3 : d0 < cut[1] ? 4 : 5) : 3;
        CHG.state = 'capture'; CHG.trig = { t: t - (n0 - 3) * FRAME, tRaw: t, n: n0, base, baseShape: Math.min(base, CHG.means.slice(0, -1).sort((a, b) => a - b)[(CHG.means.length - 1) >> 2]), i: CHG.ring.length - 1, d0, cut, hideT: CHG.hideT > 0 ? CHG.hideT : null /* v257: the bar hide that armed it (fb2D0: the clock's anchor) */ }; CHG.trig0 = Object.assign({}, CHG.trig); CHG.Fm = null; CHG.shapeBad = 0; if (P.id === 'fb2' && typeof fb2Reset === 'function') fb2Reset(); if (P.id === 'fb2' && typeof fb2TrigHook === 'function') fb2TrigHook(); CHG.frames = CHG.ring.slice(); CHG.ring = []; slog('chargeTrigger', { base: +base.toFixed(1), m: +m.toFixed(1) }); arenaNote(routeStep, t); if (P.id === 'fb1' && typeof fb14Trigger === 'function') fb14Trigger(); if (P.id === 'fbp1' && typeof fbp1Trigger === 'function') fbp1Trigger(); }
    }
    return;
  }
  // capture: until game frame ~50; the burst must keep rising (a real Charge: +30 within ~0.4 s)
  CHG.frames.push(fr);
  const dt = t - CHG.trig.t;   // from frame 3 (CHG.trig.t is frame 3's time even when the trigger picture was a later frame)
  // hw: every picture of the burst (game frames 5..27 by time) must sit on CHG_BRIGHT, within +-1.5 frames and 10 levels
  if (chgP().shape) { const n = 3 + (t - CHG.trig.t) / FRAME, BRS = chgBrightUse();
    if (n >= 5 && n <= 27) { let lo = 1e9, hi = -1e9; for (let k = Math.max(3, Math.floor(n - 1.5)); k <= Math.min(45, Math.ceil(n + 1.5)); k++) { lo = Math.min(lo, BRS[k - 3]); hi = Math.max(hi, BRS[k - 3]); }
      // v254 (emulator e2e with the true seed, 51ed270b T2 in every run: the camera brightened 75 -> 84 in the quarter second before the
      // burst, the median base read 80 where the menu was ~75, the real burst sat 10-14 under the curve on frames 17-19 and was thrown out
      // as a false trigger: no T2 read, a blind press, a hit). The shape is measured from the lower quartile of the menu's levels before
      // the trigger (baseShape); the trigger's own base (its frame number, the false-trigger floor) is unchanged
      const d = m - (CHG.trig.baseShape != null ? CHG.trig.baseShape : CHG.trig.base); if (d < lo - 10 || d > hi + 10 + (chgP().shapeUp || 0) * Math.abs(hi)) CHG.shapeBad++; } }
  if (((dt > 330 && dt < 400 && m < CHG.trig.base + 15) || CHG.shapeBad > 3) && !chgP().noFalse) { slog('chargeFalseTrigger', { m: +m.toFixed(1), shapeBad: CHG.shapeBad || 0 }); if (CHG.trig) CHG.trig.fal = true; if (!window.__chgNoFalseRearm && !chgP().hideTrig && CHG.hideT != null && CHG.hideT > 0 && !CHG.replay) CHG.hideT = Math.max(CHG.hideT, CHG.trig.tRaw);     /* v327.1: a menu's own flash (HighCaps 16:09: three Super Charges lost after one) is no reason to stop waiting: the burst window counts from it */ if (typeof fb14FalseBurst === 'function') fb14FalseBurst(); if (chgRefeedAfterFalse()) return; CHG.state = 'armed'; CHG.ring = CHG.frames.slice(-16); CHG.frames = []; return; }
  if (chgP().early && !CHG.early && dt > (CHG_EARLY_N - 3 + 1.5) * FRAME) { if (typeof FB14 !== 'undefined' && FB14.t6 && chgP().id === 'fb2') CHG.early = { narrow: true }; else if (chgP().id === 'fb2' && typeof fb2NbgCarryOn === 'function' && fb2NbgCarryOn()) CHG.early = { narrow: true };     /* v249: the NBG carried window first (fb2_nbg_carry.js) */ else { CHG.early = { t }; chgYield(chgEarly); } }   // stage 1 while the rays go on
  // v328 (Huff): no burst on the zoomed plateau by frames 10-16 (+9.1 .. +16.5 on the clip): the bar hid for something else (the enemy's turn, a
  // move that is no Charge) - not a Charge, wait for the next hide
  // and the camera's zoom back out on frames 34-36 - its own checks replace the +15 one above (its burst is +17 at most) (-20 under the plateau on both of the clip's Charges) - a Charge's own end: only then is it counted
  if (chgP().hideTrig) { const n = 3 + dt / FRAME; if (n >= 10 && n <= 16) CHG.huffHi = Math.max(CHG.huffHi == null ? -99 : CHG.huffHi, m - CHG.trig.base);
    if (n >= 35 && n <= 45) CHG.huffLo = Math.min(CHG.huffLo == null ? 99 : CHG.huffLo, m - CHG.trig.base);
    const bad = (n > 16 && !(CHG.huffHi > 5)) ? 'no burst' : (n > 46 && !(CHG.huffLo < -10)) ? 'no zoom out' : null;
    if (bad) { slog('chargeFalseTrigger', { prof: 'huff', why: bad, burst: CHG.huffHi == null ? null : +CHG.huffHi.toFixed(1), out: CHG.huffLo == null ? null : +CHG.huffLo.toFixed(1) }); CHG.huffHi = CHG.huffLo = null; CHG.state = 'notseen'; CHG.why = 'no Charge after the bar hid (' + bad + ')'; CHG.frames = []; CHG.ring = []; CHG.trig = null; chgShow(); return; } }
  if (dt > CHG_N * FRAME) { if (chgP().hideTrig) { CHG.huffHi = CHG.huffLo = null; if (typeof gbHuffTrig === 'function') gbHuffTrig(CHG.trig.t); } chgBackResolve(); CHG.state = 'maps'; CHG.tEnd = t; CHG.taps = []; CHG.pres = []; chgYield(chgSolve); }
}
/* the coin while the seed is searched: kept, so the tracker gets the Lakilester menu's shines once it is locked */
function chgCoin(t, present) { if (CHG.state === 'search' || CHG.state === 'maps') { CHG.pres.push([t, present]); if (CHG.pres.length > 4000) CHG.pres.shift(); } }
function chgTap(t) { if (CHG.state === 'search' || CHG.state === 'maps') CHG.taps.push(t); }
/* which capture pictures are new game frames (a picture that differs from the one before it). v77: a frame replayed from a
 * saved Charge read carries its flag (fresh), so the placement replays as it ran live whatever the compression did */
function chgFreshFlags(F, P) {
  const diff = (a, b) => { let s = 0; for (let y = 40; y < 440; y += 8) for (let x = 24; x < 616; x += 8) s += Math.abs(a[y * 640 + x] - b[y * 640 + x]); return s / (50 * 74); };
  const fm = (P || chgP()).freshMin || 0.8; return F.map((f, i) => (f.fresh != null ? !!f.fresh : i === 0 || diff(f.Y, F[i - 1].Y) > fm));
}
/* v88: the console's picture clock. In a busy scene the N64 often shows a game frame one vblank late (new pictures 3 then 1
 * vblank apart: every console read of 2026-11-09 has it, Jr. Troopa's included) and now and then a game frame takes 3
 * vblanks (from there on the pictures sit on the other vblank parity). On a clean vblank grid (capture times every 16.7 ms)
 * the placement counts in vblanks: between two pictures, 2 per game frame, plus one per frame that ran long, plus or minus
 * the one-vblank lateness of each picture (a state of the placement). Returns each picture's vblank index from the first,
 * or null (times off the grid: a browser that jitters) for the old time cost. */
function chgVbGrid(ts) {
  const VB = FRAME / 2; if (ts.length < 3) return null; let clean = 0;
  for (let j = 1; j < ts.length; j++) { const dt = ts[j] - ts[j - 1]; if (Math.abs(dt - VB * Math.round(dt / VB)) <= 4) clean++; }
  return clean >= 0.9 * (ts.length - 1) ? ts.map(t => Math.round((t - ts[0]) / VB)) : null;
}
const CHG_VB_COST = { lag: 2.5, late: 0.5, bad: 9 };
/* distinct game frames: frame 0 is 3 game frames before the first one 5 brighter than the menu (7 route clips);
 * out[CHG_N + 2], out[CHG_N + 3] = frames -2 and -1 (Mario's position) */
/* the profile's burst curve, scaled by the runner's own capture gain once their locked reads agree on one (setup_check.js) */
function chgBrightUse() { const B = chgP().bright(); return typeof scBrightAdj === 'function' ? scBrightAdj(B, chgP().id) : B; }
function chgGameFrames(ban) {     // ban: Set of j * 64 + n, assignments an earlier placement used for a skipped frame
  const F = CHG.frames, out = new Array(CHG_N + 4).fill(null), NN = CHG_N + 2;
  const diff = (a, b) => { let s = 0; for (let y = 40; y < 440; y += 8) for (let x = 24; x < 616; x += 8) s += Math.abs(a[y * 640 + x] - b[y * 640 + x]); return s / (50 * 74); };
  const fresh = chgFreshFlags(F);
  // v328 (Huff): the placement starts on the first new picture from frame 3's time on (by the hide; the clip's frames show one vblank late at
  // most: a picture before it is frame 2's), not on the trigger's picture (a repeat of frame 2 on both of the clip's Charges)
  let ti = CHG.trig.i; if (chgP().hideTrig && CHG.trig.t3 != null) { const j = F.findIndex((f, i) => i > 0 && fresh[i] && f.t >= CHG.trig.t3 - 0.3 * FRAME); if (j >= 0) ti = j; }
  const tT = F[ti].t;
  // from the trigger on, each new picture is a game frame; which one is set by the burst's brightness, which is the
  // same every Charge (CHG_BRIGHT, 7 route clips, sd < 0.7), and by the time between pictures (the browser's frame
  // times jitter by +-17 ms and it drops pictures), by dynamic programming over n
  const J = []; for (let i = ti; i < F.length; i++) if (i === ti || fresh[i]) J.push(i);
  const vb = chgVbGrid(J.map(i => F[i].t)), NL = vb ? 2 : 1, VC = CHG_VB_COST;     // v88: in vblanks, with each picture's lateness
  if (window.__chgDebug) CHG.J0 = F.map((f, i) => [Math.round(f.t - F[ti].t), +f.m.toFixed(1), i >= 1 && f.Y && F[i - 1].Y ? +diff(f.Y, F[i - 1].Y).toFixed(2) : null]);
  const base = CHG.trig.base, INF = 1e18, cost = [], from = [], BR = chgBrightUse(), TOL = chgP().tol, W = NN + 3;
  for (let j = 0; j < J.length; j++) { cost.push(new Float64Array(W * NL).fill(INF)); from.push(new Int16Array(W * NL)); }
  for (let L = 0; L < NL; L++) {
    if (chgP().trigN) { const d = F[ti].m - base; for (let n = 3; n <= 5; n++) cost[0][n * NL + L] = Math.min(25, ((d - BR[n - 3]) / TOL(BR[n - 3])) ** 2) + 3 * (n - 3) + L * VC.late; }
    else if (chgP().hideTrig && CHG.trig.t3 != null) { const dv = (F[ti].t - CHG.trig.t3) / (FRAME / 2), d = F[ti].m - base;     // v328: the first picture's frame by its time after the hide (in vblanks), and its level
      for (let n = 3; n <= 6; n++) cost[0][n * NL + L] = 2 * Math.abs(dv - (2 * (n - 3) + L)) + Math.min(25, ((d - BR[n - 3]) / TOL(BR[n - 3])) ** 2); }
    else cost[0][3 * NL + L] = L * VC.late;
  }
  for (let j = 1; j < J.length; j++) {
    const d = F[J[j]].m - base, dt = F[J[j]].t - F[J[j - 1]].t, dv = vb ? vb[j] - vb[j - 1] : 0;
    // v89: a gap in the capture (dropped capture frames: no picture for 100 ms and more) is that many game frames, not
    // up to 3 and the rest "ran long" (a 6-picture gap placed every later picture 3+ frames early: README v89)
    const SMAX = Math.min(16, Math.max(3, vb ? dv >> 1 : Math.round(dt / FRAME)));
    for (let n = 3; n < W; n++) {
      if (ban && ban.has(j * 64 + n)) continue;
      const tb = BR[n - 3], cb = (tb == null ? 0 : Math.min(25, ((d - tb) / TOL(tb)) ** 2));
      for (let L = 0; L < NL; L++) for (let st2 = 0; st2 <= SMAX; st2++) { const p = n - st2; if (p < 3) continue;
        for (let Lp = 0; Lp < NL; Lp++) { const c0 = cost[j - 1][p * NL + Lp]; if (c0 >= INF) continue;
          let tc; if (vb) { const e = dv - 2 * st2 - (L - Lp); tc = e === 0 ? 0 : e > 0 ? Math.min(VC.bad, VC.lag * e) : VC.bad; }
          else tc = Math.min(9, ((dt - FRAME * st2) / 12) ** 2);
          const c = c0 + cb + tc + (st2 < 4 ? [3, 0, 2, 4][st2] : 4) + L * VC.late;
          if (c < cost[j][n * NL + L]) { cost[j][n * NL + L] = c; from[j][n * NL + L] = p * NL + Lp; } } }
    }
  }
  const path = new Array(J.length);
  if (J.length) { const CL = cost[J.length - 1]; let k = 3 * NL; for (let x = 3 * NL + 1; x < W * NL; x++) if (CL[x] < CL[k]) k = x;
    for (let j = J.length - 1; j >= 0; j--) { const n = (k / NL) | 0; path[j] = n; const pk = j ? from[j][k] : -1; if (n < NN && (out[n] == null || j === 0 || ((pk / NL) | 0) !== n)) out[n] = J[j]; if (j) k = pk; } }
  // where this placement says a game frame had no picture of its own (or a picture was shown twice) inside the rays: the
  // assignments a retry bans so that the next-best placement puts it elsewhere (chgRetry)
  CHG.skips = []; for (let j = 1; j < J.length; j++) if (path[j] !== path[j - 1] + 1 && path[j] <= 36) CHG.skips.push(j * 64 + path[j]);
  CHG.placeD = J.map((ji, j) => [path[j], F[ji].m - base]);     // setup check: the burst's levels as placed (scLearnLock)
  // the trigger picture's frame as placed: frame 3's time (the clock's anchor) follows from it
  const n0 = J.length ? path[0] : 3; CHG.trig.n = n0; CHG.trig.t = (CHG.trig.tRaw != null && !(chgP().hideTrig && CHG.trig.t3 != null) ? CHG.trig.tRaw : tT) - (n0 - 3) * FRAME;
  // before it the picture barely changes: by time
  for (let n = -2; n <= 2; n++) { const want = tT + (n - n0) * FRAME; let bi = null;
    for (let i = 0; i < ti; i++) if (bi == null || Math.abs(F[i].t - want) < Math.abs(F[bi].t - want)) bi = i;
    if (bi != null && Math.abs(F[bi].t - want) < 0.75 * FRAME) out[n < 0 ? NN + 2 + n : n] = bi; }
  return out.map(i => (i == null ? null : F[i]));
}
/* Mario's horizontal offset from the reference capture (clips 15-14-09 and 15-19-21 had him 16.5 raster px / 6 world
 * units to the right): normalised cross-correlation of the high-passed patch around him on frame 0 */
function chgBlur(Y, W, H, sig) {
  const r = Math.ceil(3 * sig), k = []; let s = 0; for (let i = -r; i <= r; i++) { const v = Math.exp(-i * i / (2 * sig * sig)); k.push(v); s += v; } for (let i = 0; i < k.length; i++) k[i] /= s;
  const T = new Float32Array(W * H), O = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let a = 0; for (let i = -r; i <= r; i++) a += k[i + r] * Y[y * W + Math.min(W - 1, Math.max(0, x + i))]; T[y * W + x] = a; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let a = 0; for (let i = -r; i <= r; i++) a += k[i + r] * T[Math.min(H - 1, Math.max(0, y + i)) * W + x]; O[y * W + x] = a; }
  return O;
}
/* Mario's match on each new picture around the trigger (ms from it, NCC): what a "no Mario" read saw (the log, the kept read) */
function chgMarioScan() {
  const F = CHG.frames, T = CHG.trig; if (!F || !F.length || !T) return [];
  const t0 = F[T.i] ? F[T.i].t : T.t, out = [];
  for (let i = 0; i < F.length; i++) { const d = F[i].t - t0; if (d < -300 || d > 100 || !F[i].Y || (i && F[i].Y === F[i - 1].Y)) continue;
    out.push([Math.round(d), +chgMarioShift1(chgP().mario(), F[i].Y).ncc.toFixed(2)]); }
  return out;
}
/* v327.1 (HighCaps v37 Final Bowser phase 2 Super Charge, 12-19 16:09, read ...i8wcxi: the rays were plain on the pictures, but the brightness
 * crept up over three frames before it crossed the trigger band, so the trigger picture was frame 6-7, not 3: frames -2..1 had Mario in his
 * Charge pose (NCC 0.07-0.17) and the read ended "not seen: no Mario" - the scan's best was its first picture, -250 ms, NCC 0.86): before a
 * "no Mario", the pictures before the trigger are looked through for Mario standing (CHG_LATE_NCC); the last one is taken as frame -1 and the
 * read placed again from frame 3 = that + 4 frames (once a read, CHG_LATE_MAX frames at most). A read with Mario where the trigger has him
 * never comes here. window.__chgNoLateTrig: v327 */
const CHG_LATE_MAX = 9, CHG_LATE_NCC = 0.7;     // (standing: 0.85-0.94 on the reads; the crouch into the Charge pose 0.5-0.6)
function chgLateTrig() {
  const F = CHG.frames, T = CHG.trig; if (window.__chgNoLateTrig || !F || !T || T.late || CHG.Gfix || !F[T.i]) return false;
  const M = chgP().mario(); if (!M) return false;
  const t0 = F[T.i].t; let st = null;
  for (let i = 0; i < T.i; i++) { const f = F[i]; if (!f.Y || (i && f.Y === F[i - 1].Y)) continue; const r = chgMarioShift1(M, f.Y); if (r.ncc >= CHG_LATE_NCC) st = f; }
  if (!st) return false;
  const d = (st.t + 4 * FRAME - T.t) / FRAME; if (!(d <= -1.5) || d < -CHG_LATE_MAX) return false;     // (frame -1 within frames -2..1 already: not late)
  let j = 0; for (let i = 0; i < F.length; i++) if (Math.abs(F[i].t - (st.t + 4 * FRAME)) < Math.abs(F[j].t - (st.t + 4 * FRAME))) j = i;
  slog('chargeTrigLate', { frames: +(-d).toFixed(1), standMs: Math.round(st.t - t0), prof: chgP().id });
  CHG.trig = Object.assign({}, T, { t: F[j].t, tRaw: F[j].t, n: 3, i: j, late: +(-d).toFixed(1) });
  return true;
}
function chgMarioShift(Ys) {     // Ys: luma rasters of frames around 0; the best match of them counts
  const M = chgP().mario(), L = (Ys || []).filter(Boolean); if (!M || !L.length) return { dx: 0, ncc: 0 };
  return L.map(Y => chgMarioShift1(M, Y)).reduce((a, b) => (b.ncc > a.ncc ? b : a));
}
function chgMarioShift1(M, Y0) {
  const ref = M.ref || (M.ref = Uint8Array.from(atob(M.b64), c => c.charCodeAt(0))), W = M.w, H = M.h;
  const hp = (src, x0, y0) => { const P = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) P[y * W + x] = src(x0 + x, y0 + y); const B = chgBlur(P, W, H, 4); for (let i = 0; i < P.length; i++) P[i] -= B[i]; return P; };
  // the template: raster rows 248..343, cols 196..267 (inside the stored patch). v327: made once per reference (it was made again on
  // every picture: 4-9 a Charge read)
  const tw = 72, th = 96, tx = 196, ty = 248;
  const TP = M.tpl || (M.tpl = (() => { const R0 = hp((x, y) => ref[(y - M.y0) * W + (x - M.x0)], M.x0, M.y0); const T = new Float32Array(tw * th); let m = 0;
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { T[y * tw + x] = R0[(ty - M.y0 + y) * W + (tx - M.x0 + x)]; m += T[y * tw + x]; }
    m /= T.length; let sd = 0; for (let i = 0; i < T.length; i++) { T[i] -= m; sd += T[i] * T[i]; } sd = Math.sqrt(sd / T.length); return { T, sd }; })());
  const T = TP.T, sd = TP.sd;
  const L = hp((x, y) => Y0[Math.min(479, Math.max(0, y)) * 640 + Math.min(639, Math.max(0, x))], 140, 236);   // live: x 140..299, y 236..355
  const LW = W; let best = { c: -2, dx: 0, dy: 0 }; const cs = new Map();
  for (let dy = -4; dy <= 4; dy++) for (let dx = -36; dx <= 36; dx++) {
    const ox = tx + dx - 140, oy = ty + dy - 236; if (ox < 0 || ox + tw > LW || oy < 0 || oy + th > H) continue;
    let a = 0, b = 0, c = 0;
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { const v = L[(oy + y) * LW + ox + x]; a += v; b += v * v; c += v * T[y * tw + x]; }
    const n = tw * th, mu = a / n, s = Math.sqrt(Math.max(1e-9, b / n - mu * mu)), r = (c / n) / (s * sd);
    cs.set(dx + ',' + dy, r); if (r > best.c) best = { c: r, dx, dy };
  }
  const l = cs.get((best.dx - 1) + ',' + best.dy), h = cs.get((best.dx + 1) + ',' + best.dy);
  let sub = best.dx; if (l != null && h != null && l + h - 2 * best.c < 0) sub += 0.5 * (l - h) / (l + h - 2 * best.c);
  return { dx: sub, dy: best.dy, ncc: best.c };
}
/* ridge maps: for each game frame, each integer angle and each 4-unit step from the centre, the luma on the projected
 * ray minus beside it (+-2 px in 320 space); each angle's median over distance is subtracted (the radial burst);
 * prefix sums along distance. Same as readouts/charge_obs.py polar_ridge + the median step. */
function* chgMapsGen(G, cen, nf, prev, camsArg) {     // prev (FB2): the early maps; a frame on the same picture is copied from them; camsArg (v209): another camera table (Goombario's Charge)
  const N = nf || CHG_N, ND = CHG_ND, CAMS = camsArg || chgP().cams(), S = new Float32Array(N * 360 * (ND + 1)), C = new Float32Array(N * 360 * (ND + 1));
  const cs = new Float32Array(360), sn = new Float32Array(360); for (let a = 0; a < 360; a++) { cs[a] = Math.cos(a * Math.PI / 180); sn[a] = Math.sin(a * Math.PI / 180); }
  const Rv = new Float32Array(ND), ok = new Uint8Array(ND), tmp = new Float32Array(ND);
  for (let n = 0; n < N; n++) {
    const f = G[n]; if (!f || !f.Y) continue;     // v236: a placement shifted onto a picture-less frame (a kept read's repeat) leaves that frame out
    if (prev && prev.G[n] === f && n < prev.N) { const L = 360 * (ND + 1); S.set(prev.S.subarray(n * L, (n + 1) * L), n * L); C.set(prev.C.subarray(n * L, (n + 1) * L), n * L); continue; }
    const Y = f.Y, cam = CAMS.cams[Math.min(n, CAMS.cams.length - 1)], M = cam, Wv = cam[16], Hv = cam[17], X0 = cam[18], Y0 = cam[19];
    const pj = (x, y, z) => { const v0 = x * M[0] + y * M[4] + z * M[8] + M[12], v1 = x * M[1] + y * M[5] + z * M[9] + M[13], v3 = x * M[3] + y * M[7] + z * M[11] + M[15]; return [X0 + Wv / 2 * (1 + v0 / v3), Y0 + Hv / 2 * (1 - v1 / v3), v3]; };
    const c0 = pj(cen[0], cen[1], cen[2]);
    const smp = (x, y) => { const u = 2 * x, v = 2 * y; if (!(u >= 0 && v >= 0 && u <= 639 && v <= 479)) return NaN; const iu = Math.min(638, u | 0), iv = Math.min(478, v | 0), fu = u - iu, fv = v - iv, k = iv * 640 + iu;
      return (Y[k] * (1 - fu) + Y[k + 1] * fu) * (1 - fv) + (Y[k + 640] * (1 - fu) + Y[k + 641] * fu) * fv; };
    for (let a = 0; a < 360; a++) {
      let nv = 0;
      for (let d = 0; d < ND; d++) {
        const D = (d + 0.5) * 4, p = pj(cen[0] + D * cs[a], cen[1] + D * sn[a], cen[2]); ok[d] = 0;
        if (!(p[0] > X0 + 2 && p[0] < X0 + Wv - 2 && p[1] > Y0 + 2 && p[1] < Y0 + Hv - 2 && p[2] > 0)) continue;
        const dx = p[0] - c0[0], dy = p[1] - c0[1], nn = Math.hypot(dx, dy) + 1e-9, tx = -dy / nn * 2, ty = dx / nn * 2;
        const on = smp(p[0], p[1]), l = smp(p[0] + tx, p[1] + ty), r = smp(p[0] - tx, p[1] - ty);
        if (on !== on || l !== l || r !== r) continue;
        Rv[d] = on - 0.5 * (l + r); ok[d] = 1; tmp[nv++] = Rv[d];
      }
      let med = 0; if (nv) { const s = tmp.subarray(0, nv).sort(); med = nv & 1 ? s[nv >> 1] : 0.5 * (s[nv / 2 - 1] + s[nv / 2]); }
      const o = (n * 360 + a) * (ND + 1); let sa = 0, ca = 0;
      for (let d = 0; d < ND; d++) { if (ok[d]) { sa += Rv[d] - med; ca++; } S[o + d + 1] = sa; C[o + d + 1] = ca; }
    }
    yield n;
  }
  return { S, C };
}
// v129 (lag: ~0.3 s held after every Charge read): the maps frame by frame (chgMapsGen); chgMaps runs it through, chgMapsA in
// slices of CHG_MAPS_MS with the page free in between (the read's own maps and the retries' in chgSolve)
const CHG_MAPS_MS = 12;
function chgMaps(G, cen, nf, prev) { const g = chgMapsGen(G, cen, nf, prev); let r; do { r = g.next(); } while (!r.done); return r.value; }
/* v332 (the T1 replays: a Final Bowser lock made the same maps again after its search - the stream's in fb14Refine, the placement's -1 / +1
 * where the search's second placement had one, the kept 0 - ~200 ms of the page's thread each): the last CHG_MAPS_MEMO results are kept by
 * their pictures (the same frame objects in the same places), centre, frame count and camera table, and handed back (the maps are read-only
 * once made: every worker gets a copy). Not with prev (FB2's early maps). window.__chgMapsNoMemo: made each time (v331) */
const CHG_MAPS_MEMO = 3, CHGMM = [];
function chgMapsMemo(G, cen, N) {
  if (window.__chgMapsNoMemo) return null; const cams = chgP().cams();
  for (const m of CHGMM) { if (m.N !== N || m.cams !== cams || m.cen[0] !== cen[0] || m.cen[1] !== cen[1] || m.cen[2] !== cen[2]) continue; let same = true; for (let n = 0; n < N && same; n++) if ((G[n] || null) !== m.G[n]) same = false; if (same) return m; }
  return null;
}
async function chgMapsA(G, cen, nf, prev) {
  if (window.__chgMapsSync) return chgMaps(G, cen, nf, prev);
  const N = nf || CHG_N, hit = !prev ? chgMapsMemo(G, cen, N) : null; if (hit) { hit.hits = (hit.hits || 0) + 1; return hit.out; }
  const cams = chgP().cams(), Gk = Array.from({ length: N }, (_, n) => G[n] || null), ck = [cen[0], cen[1], cen[2]];
  const g = chgMapsGen(G, cen, nf, prev); let r, t0 = performance.now();
  for (;;) { r = g.next(); if (r.done) break; if (performance.now() - t0 > CHG_MAPS_MS) { await chgYieldP(); t0 = performance.now(); } }
  if (!prev && !window.__chgMapsNoMemo) { CHGMM.unshift({ G: Gk, cen: ck, N, cams, out: r.value }); if (CHGMM.length > CHG_MAPS_MEMO) CHGMM.length = CHG_MAPS_MEMO; }
  return r.value;
}
/* v236: the best K of the workers' stage-1 heaps (L: [{ s: scores, d: seeds }]), best first, ties in concatenation order (as
 * the old stable sort of [s, d] pairs): a histogram finds the K-th best's bucket, one native sort of (score bits, index) keys */
async function chgTopK(L, K, yieldP) {
  let n = 0; for (const x of L) n += x.s.length;
  const S = new Float32Array(n), D = new Uint32Array(n); { let o = 0; for (const x of L) { S.set(x.s, o); D.set(x.d, o); o += x.s.length; } }
  const U = new Uint32Array(S.buffer.slice(0)); for (let i = 0; i < n; i++) { const b = U[i] === 0x80000000 ? 0 : U[i]; U[i] = b & 0x80000000 ? ~b >>> 0 : (b | 0x80000000) >>> 0; }   // sortable score bits (-0 as 0)
  K = Math.max(0, Math.min(K, n));
  // the bucket (top 16 key bits) the K-th best falls in, by a histogram: candidates are every score from that bucket up
  let lo = 0; if (K < n) { const H = new Uint32Array(65536); for (let i = 0; i < n; i++) H[U[i] >>> 16]++; let c = 0; for (let b = 65535; b >= 0; b--) { c += H[b]; if (c >= K) { lo = b; break; } } }
  if (yieldP) await yieldP();
  const ci = []; for (let i = 0; i < n; i++) if ((U[i] >>> 16) >= lo) ci.push(i);
  if (yieldP) await yieldP();
  const m = ci.length, R = 2097152;      // (score bits, local index) keys: 32 + 21 bits, exact in a double
  let ord;
  if (m < R) { const key = new Float64Array(m); for (let j = 0; j < m; j++) key[j] = U[ci[j]] * R + (R - 1 - j); key.sort(); ord = new Uint32Array(K); for (let j = 0; j < K; j++) ord[j] = R - 1 - (key[m - 1 - j] % R); }
  else ord = Uint32Array.from(Array.from({ length: m }, (_, j) => j).sort((a, b) => U[ci[b]] - U[ci[a]] || a - b).slice(0, K));
  const s = new Float32Array(K), d = new Uint32Array(K); for (let j = 0; j < K; j++) { const i = ci[ord[j]]; s[j] = S[i]; d[j] = D[i]; }
  return { s, d, n: K };
}
const CHG_INVN = 0x6A76AE6D | 0;   // inverse of the LCG multiplier 0x5D588B65 mod 2^32
function chgBack(s, n) { let x = s >>> 0; for (let i = 0; i < n; i++) x = Math.imul((x - 1) >>> 0, CHG_INVN) >>> 0; return x; }
function chgFwd(s, n) { let x = s >>> 0; for (let i = 0; i < n; i++) x = (Math.imul(x, 0x5D588B65) + 1) >>> 0; return x; }
const CHG_WORKER = `
let X = null, mem = null;
const F32 = new Float32Array(1), U32 = new Uint32Array(F32.buffer);
let YC = null; const yieldW = () => new Promise(r => { if (!YC) { YC = new MessageChannel(); YC.q = []; YC.port1.onmessage = () => { const f = YC.q.shift(); if (f) f(); }; } YC.q.push(r); YC.port2.postMessage(0); });     // v332: a task's end (the other workers' thresholds come in)
const fwd = (s, n) => { for (let i = 0; i < n; i++) s = (Math.imul(s, 0x5D588B65) + 1) >>> 0; return s; };
onmessage = async e => {
  const m = e.data;
  try {
    if (m.type === 'init') {
      const inst = await WebAssembly.instantiate(m.mod, {}); X = inst.exports;
      new Float32Array(X.memory.buffer, X.ptrS(), m.S.length).set(m.S); new Float32Array(X.memory.buffer, X.ptrC(), m.C.length).set(m.C);
      if (m.S2) { new Float32Array(X.memory.buffer, X.ptrS2(), m.S2.length).set(m.S2); new Float32Array(X.memory.buffer, X.ptrC2(), m.C2.length).set(m.C2); }     // v274: the second placement's maps
      if (X.setEvc) X.setEvc(m.noEvc ? 0 : 1);     // v332: the kernel's evscore cache (window.__chgEvcOff: off)
      X.setAlt(m.S2 ? (m.altB ? 2 : 1) : 0); X.setKA(m.KA || 4096); X.setMapSel(0); X.setHold(m.hold || 0); X.setHold2(m.hold2 || 0, m.K2 || 4096); X.prepare(m.N, m.ND); X.setK(m.K);
      if (m.pat) { new Uint8Array(X.memory.buffer, X.patPtr(), m.pat.length).set(m.pat); X.setPatterns(m.pat.length / 52); }
      const ub = []; for (let e2 = 0; e2 < (m.S2 ? 6 : m.hold2 ? 4 : 2); e2++) { const u = []; for (let b = 0; b < 361; b++) u.push(X.ub(e2, b)); ub.push(u); }
      postMessage({ type: 'ready', ub });
    } else if (m.type === 'mapsel') {     // v274: the maps the later stages read (0: as placed, 1: the second placement)
      X.setMapSel(m.k); postMessage({ type: 'mapselok' });
    } else if (m.type === 'rehold') {      // v247: the stage-1 tables again with the held master alpha weighted m.hold (kernel.c setHold)
      X.setHold(m.hold); X.setHold2(0, 0); X.prepare(m.N, m.ND); X.setK(m.K);
      const ub = []; for (let e2 = 0; e2 < 2; e2++) { const u = []; for (let b = 0; b < 361; b++) u.push(X.ub(e2, b)); ub.push(u); }
      postMessage({ type: 'ready', ub });
    } else if (m.type === 'tasks') {         // this worker's bases, in decreasing bound order, with no round trips
      let n = 0, skipped = 0;
      // v332: m.ports (one per other worker): every ~12 ms each worker sends the others a few rank scores of its heaps (m.sh: the plain 0 / 1, A's
      // held 2): "r seeds of mine score s or more". Their sum over the workers bounds the union's K-th best from below (v: the best s with at
      // least K seeds over all the workers; the heaps only get better, so an old report stays true) and a worker prunes on v too - just under
      // it (dn), so a seed tied with it is still scored. The page ranks those heaps with their own K, so the union's top K is the same seeds. A
      // base runs in pieces of its residues (kernel.c setR: the same order) so the reports come in during it; a base whose bounds fall under
      // every threshold is left (it can push nothing). window.__chgNoShare: no ports (v331's scan)
      const PT = m.ports && m.sh && X.setExt2 && X.setR ? m.ports : null, SH = m.sh || [0, 0, 0], Ks = m.Ks || [0, 0, 0];
      const dn = x => { if (!(x > -1e29)) return -1e30; F32[0] = x; if (x > 0) U32[0]--; else if (x < 0) U32[0]++; else return -1.401298464324817e-45; return F32[0]; };
      const dead = (e2, b, xp, xh) => X.ub(e2, b) <= Math.max(X.thr(e2), xp) && (!m.h2 || e2 === 1 || X.ub(e2 + 2, b) <= Math.max(X.thr(e2 + 2), xh)) && (!m.alt || (e2 === 1 && !m.altB) || X.ub(e2 + 4, b) <= X.thr(e2 + 4));
      if (!PT) { for (const [e2, b] of m.list) { if (dead(e2, b, -1e30, -1e30)) { skipped++; continue; } X.stage1g(e2, b, (b * 11897416) >>> 0, 11897416, -1e30); n++; } }
      else {
        const NR = 2 * (PT.length + 1), peer = PT.map(() => null), V = [-1e30, -1e30, -1e30]; let own = null, tRep = -1e9, sent = '', pieces = 0;
        PT.forEach((p, i) => { p.onmessage = ev => { peer[i] = ev.data; }; });
        const rep = () => [0, 1, 2].map(e => { if (!SH[e] || (e === 2 && !m.h2)) return null; const c = X.heapN(e); if (!c) return null; const a = new Float32Array(X.memory.buffer, X.heapS(e), c).slice().sort(), o = [];
          for (let j = 1; j <= NR; j++) { const r = Math.min(c, Math.ceil(Ks[e] * j / NR)); o.push(r, a[c - r]); } return o; });
        const comb = e => { const L = [own].concat(peer), cand = []; for (const x of L) if (x && x[e]) for (let i = 1; i < x[e].length; i += 2) cand.push(x[e][i]); cand.sort((p, q) => q - p);
          for (const v of cand) { let t = 0; for (const x of L) { if (!x || !x[e]) continue; let c = 0; const y = x[e]; for (let i = 0; i < y.length; i += 2) if (y[i + 1] >= v && y[i] > c) c = y[i]; t += c; } if (t >= Ks[e]) return v; } return -1e30; };
        const share = () => { own = rep(); const k = JSON.stringify(own); if (k !== sent) { sent = k; for (const p of PT) p.postMessage(own); } for (let e = 0; e < 3; e++) if (SH[e]) V[e] = Math.max(V[e], comb(e)); };
        let tY = performance.now();
        for (const [e2, b] of m.list) { let xp = SH[e2] ? dn(V[e2]) : -1e30, xh = SH[2] && m.h2 && e2 === 0 ? dn(V[2]) : -1e30;
          if (dead(e2, b, xp, xh)) { skipped++; continue; }
          n++; let r0 = 0, g = 0, ch = 1;
          for (;;) { X.setExt2(xh); X.setR(r0, r0 + ch); const t0 = performance.now(); X.stage1g(e2, b, (b * 11897416) >>> 0, 11897416, xp); const dt = performance.now() - t0; X.setR(0, 0xFFFFFFFF); X.setExt2(-1e30); pieces++;
            if (!g) g = X.lastG(); r0 += ch; if (r0 >= g || r0 >= 11897416) break;
            ch = Math.max(1, Math.min(g, Math.round(ch * Math.max(0.5, Math.min(4, 3 / Math.max(0.05, dt))))));     // ~3 ms a piece
            if (performance.now() - tY > 3) { if (performance.now() - tRep > 12) { share(); tRep = performance.now(); } await yieldW(); tY = performance.now();
              for (let e = 0; e < 3; e++) if (SH[e]) V[e] = Math.max(V[e], comb(e));
              xp = SH[e2] ? dn(V[e2]) : -1e30; xh = SH[2] && m.h2 && e2 === 0 ? dn(V[2]) : -1e30; if (dead(e2, b, xp, xh)) break; } } }
        for (const p of PT) { p.onmessage = null; try { p.close(); } catch (e3) {} }
        m.pieces = pieces; m.V = V; }
      postMessage({ type: 'done', thr: [X.thr(0), X.thr(1)], n, skipped, pieces: m.pieces, V: m.V });
    } else if (m.type === 'maps') {
      new Float32Array(X.memory.buffer, X.ptrS(), m.S.length).set(m.S); new Float32Array(X.memory.buffer, X.ptrC(), m.C.length).set(m.C); X.setN(m.N);
      postMessage({ type: 'mapsok' });
    } else if (m.type === 'heaps') {
      const out = [];
      for (let e2 = 0; e2 < (m.alt ? 6 : m.h2 ? 4 : 2); e2++) { const n = X.heapN(e2); out.push({ s: new Float32Array(X.memory.buffer, X.heapS(e2), n).slice(), d: new Uint32Array(X.memory.buffer, X.heapD(e2), n).slice() }); }
      postMessage({ type: 'heaps', out }, out.flatMap(o => [o.s.buffer, o.d.buffer]));     // v236: typed and moved (plain arrays cost the page ~45 ms to unpack)
    } else if (m.type === 'joint') {      // A's candidates get B's best initial rays over the offsets, B's get A's
      const sc = new Float32Array(m.e.length), vb = new Int16Array(m.e.length);
      for (let i = 0; i < m.e.length; i++) { const s0 = m.s0[i];
        const S1 = m.alt ? X.s1scoreA : m.held ? X.s1scoreH : X.s1score;     // v248: the held tables' pass (kernel.c setHold2); v274: the second placement's
        if (m.e[i] === 0) { let b = -1e30, bo = 0; for (const o of m.offs) { const x = S1(1, fwd(s0, o + 1)); if (x > b) { b = x; bo = o; } } sc[i] = m.sc[i] + b; vb[i] = bo; } else sc[i] = m.sc[i] + S1(0, fwd(s0, 1)); }
      postMessage({ type: 'joint', sc, vb });
    } else if (m.type === 'q') {
      const out = m.seeds.map(s => Array.from(new Float32Array(X.memory.buffer, X.qscores(s >>> 0), 48)));
      postMessage({ type: 'q', out });
    } else if (m.type === 'ub2') {
      postMessage({ type: 'ub2', out: m.seeds.map(s => ({ ub: X.fb2ub(fwd(s >>> 0, 1)) })) });
    } else if (m.type === 'q2') {
      let best = m.thr * 1.8; const out = m.seeds.map(s => { const sc = X.fb2cand(fwd(s >>> 0, 1), best / 1.8); if (sc > best) best = sc; return { sc, p: X.fb2bp(0), q: X.fb2bp(1) }; });
      postMessage({ type: 'q2', out });
    } else if (m.type === 'fb1') {        // FB2 T1-T4 (the aura): the relaxed path score of each candidate (kernel.c fb1score)
      postMessage({ type: 'fb1', out: m.seeds.map((s, i) => ({ sc: m.v ? X.fb1scorev(fwd(s >>> 0, 1), m.v[i] - 1, m.v[i] + 1) : X.fb1score(fwd(s >>> 0, 1)) })) });
    } else if (m.type === 'fb1h') {       // the structured fit of the best (fb1struct): every (pattern, q, second coin) within tol
      const tf0 = performance.now(), a = fwd(m.s0 >>> 0, 1), P = X.fb1path(a), v = new Int32Array(X.memory.buffer, P, 52)[0], best = X.fb1struct(a, v), n = X.fb2npat(), tf1 = performance.now();
      const S3 = new Float32Array(X.memory.buffer, X.sc3Ptr(), n * 96), out = [];
      for (let i = 0; i < n * 96; i++) if (S3[i] > -1e29 && S3[i] >= best * (1 - m.tol)) out.push(i);
      out.sort((x, y) => S3[y] - S3[x]);      // the best first (the list is cut at m.max)
      // v264: parts / part (fb14_live.js fb1Hyps): this worker builds every parts-th fit of the cut list only (the page merges them in order)
      const AU = [], AF = []; let nAlt = 0;
      const cut = out.slice(0, m.max || 4000), K = m.parts > 1 ? m.parts : 1, k0 = K > 1 ? m.part | 0 : 0, sel = K > 1 ? cut.filter((x, j) => j % K === k0) : cut;
      const hy = sel.map(i => { const p = (i / 96) | 0, q = ((i % 96) / 2) | 0, br = i % 2, sc = X.fb1aura(p, q, br), A = Array.from(new Uint8Array(X.memory.buffer, X.xaPtr(), 20));
        const XB = new Uint8Array(X.memory.buffer, X.xbPtr(), 60), XA = new Uint8Array(X.memory.buffer, X.xaPtr(), 60), PT = new Uint8Array(X.memory.buffer, X.patPtr() + p * 52, 52);
        for (let n2 = 0; n2 < 60; n2++) { XB[n2] = n2 < 48 ? PT[n2] : 0; XA[n2] = A[n2 % 20]; }
        X.fb1end(a, q, 48); const E = new Uint32Array(X.memory.buffer, X.endPtr(), 3), esc = new Float32Array(E.buffer, E.byteOffset + 8, 1)[0];
        if (m.light) return { p, q, br, sc, s48: E[0] >>> 0, nc48: E[1], esc };     // v92: the carried check needs only the end seeds
        const na = X.fb1alts(p, q, br, Math.max(1, best * m.tol - (best - sc)), 600);
        // v264: the alternatives as one flat byte / float run per message (moved, not cloned: the 12-10 T1 wide fit had 2.28 M of them, ~1 s
        // as arrays of arrays on each side); the page makes each h.alts[i] a 20-byte view (fb1hViews)
        AU.push(new Uint8Array(X.memory.buffer, X.altPtr(), na * 20).slice()); AF.push(new Float32Array(X.memory.buffer, X.altScPtr(), na).slice());
        const a0 = nAlt; nAlt += na;
        return { p, q, br, sc, aura: A, a0, na, s48: E[0] >>> 0, nc48: E[1], esc }; });
      let altU = null, altS = null;
      if (!m.light) { altU = new Uint8Array(nAlt * 20); altS = new Float32Array(nAlt); let o = 0; for (let i = 0; i < AU.length; i++) { altU.set(AU[i], o * 20); altS.set(AF[i], o); o += AF[i].length; } }
      postMessage({ type: 'fb1h', a, v, best, n: out.length, hy, altU, altS, light: !!m.light, parts: K, part: k0, nCut: cut.length, ms: [Math.round(tf1 - tf0), Math.round(performance.now() - tf1), nAlt] }, altU ? [altU.buffer, altS.buffer] : []);
    } else if (m.type === 'cscore') {     // fb14_live.js fb14Joint: each aura pattern's best score over the given fits
      const XA = new Uint8Array(X.memory.buffer, X.xaPtr(), 60), n = m.cands.length / 20, out = new Float32Array(n);
      for (let i = 0; i < n; i++) { for (let j = 0; j < 20; j++) XA[j] = m.cands[i * 20 + j]; let b = -1e30; for (const [p, q, br] of m.hyps) { const x = X.fb1cscore(m.a >>> 0, p, q, br); if (x > b) b = x; } out[i] = b; }
      postMessage({ type: 'cscore', out });
    } else if (m.type === 'lkub') {       // Lakilester's flowers (P.flowers, high_caps/hc_lkcharge.js): each candidate's bound over every flower / coin hypothesis (kernel.c lkub)
      postMessage({ type: 'lkub', out: m.seeds.map(s => ({ ub: X.lkub(fwd(s >>> 0, 1)) })) });
    } else if (m.type === 'lk') {         // ... and its best (first spawn frame f1, first coin q); qs[q] = the best over f1 (kernel.c lkfull)
      const out = m.seeds.map(s => { const sc = X.lkfull(fwd(s >>> 0, 1), m.f1[0], m.f1[1]), S4 = new Float32Array(X.memory.buffer, X.sc4Ptr(), 40 * 48), qs = [];
        for (let q = 0; q < 48; q++) { let b = -1e30; for (let f = m.f1[0]; f <= m.f1[1]; f++) if (S4[f * 48 + q] > b) b = S4[f * 48 + q]; qs.push(b); }
        return { sc, f1: X.lkbp(0), q: X.lkbp(1), qs }; });
      postMessage({ type: 'lk', out });
    } else if (m.type === 'lkhyps') {     // the best seed's hypotheses within tol, each with its state after the rays (kernel.c lkend)
      const a = fwd(m.s0 >>> 0, 1), best = X.lkfull(a, m.f1[0], m.f1[1]), S4 = new Float32Array(X.memory.buffer, X.sc4Ptr(), 40 * 48).slice(), out = [];
      for (let f = m.f1[0]; f <= m.f1[1]; f++) for (let q = 0; q < 48; q++) { const sc = S4[f * 48 + q]; if (sc >= best * (1 - m.tol)) { X.lkend(a, f, q, 48); const E = new Uint32Array(X.memory.buffer, X.lendPtr(), 3); out.push({ f1: f, q, sc, s48: E[0] >>> 0, nc48: E[1], nf48: E[2] }); } }
      out.sort((x, y) => y.sc - x.sc);
      postMessage({ type: 'lkhyps', a, best, hyps: out.slice(0, 64) });
    } else if (m.type === 'hyps') {
      const a = fwd(m.s0 >>> 0, 1), best = X.fb2best(a), n = X.fb2npat(), S2 = new Float32Array(X.memory.buffer, X.sc2Ptr(), n * 48), out = [];
      for (let i = 0; i < n * 48; i++) if (S2[i] >= best * (1 - m.tol)) out.push([(i / 48) | 0, i % 48, S2[i]]);
      for (const o of out) { X.fb2end(a, o[0], o[1], 48); const E = new Uint32Array(X.memory.buffer, X.endPtr(), 3); o.push(E[0], E[1]); }
      postMessage({ type: 'hyps', a, best, pairs: out });
    }
  } catch (err) { postMessage({ type: 'error', msg: String(err) }); }
};`;
/* v229 (console 2026-12-03 18:49, Hallway T1: the lock 6.8 s after the rays, the maps 3.8 s (0.17 s on every other read) and the search
 * 3.0 s (1.5 s)): the reader's yields were setTimeout(0), which Chrome stretches to 1 s when the page is hidden or its window covered
 * (another window on top, on Windows too); a MessageChannel message is not throttled */
const chgYield = (() => { let ch = null; const q = []; return f => { if (!ch) { try { ch = new MessageChannel(); ch.port1.onmessage = () => { const g = q.shift(); if (g) g(); }; } catch (e) { ch = false; } }
  if (!ch) { setTimeout(f, 0); return; } q.push(f); ch.port2.postMessage(0); }; })();
const chgYieldP = () => new Promise(r => chgYield(r));
/* v327 (console 12-19 08:55: 165-175 ms tasks right after every Final Bowser Charge's maps - chargeMaps, fb14ChgCands, fbStreamHistFirst,
 * fb14T6Cands, phase 1's entryWindow): each search worker got the maps (S and C, 48 x 360 x 97 floats each: 13.4 MB) in one task, one
 * structured clone per worker (hardwareConcurrency - 1 of them: ~12-15 ms each here, 11-15 workers on a desktop). Now those messages go
 * one a task (chgYield between): the same messages to the same workers in the same order. window.__chgPostSync: all in one task (v326) */
const CHGPQ = { q: [], on: false };
function chgPostSpaced(w, msg) {
  if (window.__chgEvcOff && msg && msg.type === 'init') msg = Object.assign({}, msg, { noEvc: true });     // v332: the kernel's evscore cache off (v331's stage 2)
  if (window.__chgPostSync) { w.postMessage(msg); return; }
  CHGPQ.q.push([w, msg]); if (CHGPQ.on) return; CHGPQ.on = true;
  const next = () => { const x = CHGPQ.q.shift(); if (!x) { CHGPQ.on = false; return; }
    try { let m = x[1]; const tr = [];     // the big maps as copies moved to the worker (a copy here, none in the clone: the same arrays there)
      if (!window.__chgPostClone) for (const k of ['S', 'C', 'S2', 'C2']) { const a = m[k]; if (a && ArrayBuffer.isView(a) && a.length > 65536) { if (m === x[1]) m = Object.assign({}, m); m[k] = a.slice(); tr.push(m[k].buffer); } }
      x[0].postMessage(m, tr); } catch (e) { if (x[0].onerror) try { x[0].onerror(e); } catch (e2) {} }
    if (CHGPQ.q.length) chgYield(next); else CHGPQ.on = false; };
  next();
}
function chgWorkerCount() { const n = num('chgcpu'); return Math.max(1, Math.min(16, n > 0 ? n : Math.max(1, (navigator.hardwareConcurrency || 4) - 1))); }
/* Mario before the Charge (the reference is frame -1, standing): frames -2..1 by time; when he is not there, every new
 * picture from 9 frames before the trigger picture to 1 after it (v80: console 2026-11-08 Jr. Troopa T5, clip 11-08-04:
 * he stood 0.93 up to 183 ms before the trigger picture and was in the Charge pose (0.40-0.48) from 167 ms, frames -2 / -1
 * by time; T1 / T3 of the same fight had frame -1 standing, 0.94) */
const CHG_MARIO_WIDE = [-9, 1], CHG_NCC_WEAK = 0.3;
function chgMarioWide(G) {
  const F = CHG.frames, T = CHG.trig, out = [];
  if (F && T && F[T.i]) { const t0 = F[T.i].t; for (let i = 0; i < F.length; i++) { const d = (F[i].t - t0) / FRAME; if (d >= CHG_MARIO_WIDE[0] - 0.25 && d <= CHG_MARIO_WIDE[1] + 0.25 && F[i].Y && (!i || F[i].Y !== F[i - 1].Y)) out.push(F[i].Y); } }
  return out.length ? out : G.filter(Boolean).map(f => f.Y);
}
function chgCentre(G) {
  let sh = chgMarioShift([G[CHG_N + 2], G[CHG_N + 3], G[0], G[1]].map(f => f && f.Y));
  if (!(sh.ncc >= CHG_NCC_MIN) && chgP().trigMin) { const w = chgMarioShift(chgMarioWide(G)); if (w.ncc > sh.ncc) sh = Object.assign(w, { wide: true }); }
  return chgCentreOf(sh);
}
/* v327 (the 08:55 replay: chgCentre 57-100 ms in one task, 10-15 ms a picture): the same, a picture a task (chgYield between); the
 * same pictures in the same order, the same best. window.__chgCentreSync: chgCentre */
async function chgMarioShiftA(Ys) {
  const M = chgP().mario(), L = (Ys || []).filter(Boolean); if (!M || !L.length) return { dx: 0, ncc: 0 };
  const R = []; for (let i = 0; i < L.length; i++) { if (i) await chgYieldP(); R.push(chgMarioShift1(M, L[i])); }
  return R.reduce((a, b) => (b.ncc > a.ncc ? b : a));
}
async function chgCentreA(G) {
  if (window.__chgCentreSync) return chgCentre(G);
  let sh = await chgMarioShiftA([G[CHG_N + 2], G[CHG_N + 3], G[0], G[1]].map(f => f && f.Y));
  if (!(sh.ncc >= CHG_NCC_MIN) && chgP().trigMin) { await chgYieldP(); const w = await chgMarioShiftA(chgMarioWide(G)); if (w.ncc > sh.ncc) sh = Object.assign(w, { wide: true }); }
  return chgCentreOf(sh);
}
function chgCentreOf(sh) {
  const dxw = window.__chgDxw != null ? window.__chgDxw : Math.abs(sh.dx) >= 3 && sh.ncc > 0.6 ? sh.dx * (chgP().dxK || 0.37) : 0;     // __chgDxw: tests / offline checks only
  const c = chgP().cams().centre; return { sh, dxw, cen: [c[0] + dxw, c[1], c[2]] };
}
/* v236 (logs Nov 29 - Dec 3: 8 of Final Bowser's 16 no-locks had Mario at NCC 0.10-0.17 on 19-36 pictures, all on the Normal
 * Boots Goombario turns after his T1, each a 2.4-8.6 s search beside Goombario's own read; no Final Bowser read under 0.37 ever
 * locked): Final Bowser's full search (the early stage: not T6's narrowed one, whose carried seeds locked a read at NCC 0.11 with
 * Mario 22 px off, 19:08 log) with no Mario where his Super Charge has him is not searched (not seen, as the other fights) */
const CHG_FB2_NCC_MIN = 0.25;
const chgFb2NoMario = sh => chgP().id === 'fb2' && !window.__chgFb2AnyMario && !(sh && sh.ncc >= CHG_FB2_NCC_MIN);   // (__chgFb2AnyMario: tests, the old search)
/* FB2: stage 1 from frames 0..22 while the rays go on (chgSearch waits for the full maps before the joint stage) */
function chgEarly() {
  try {
    if (CHG.state !== 'capture' || !CHG.early) return;
    // (tests: __chgEarlyCut ms - the pictures up to that long after the trigger picture only, as live when stage 1 starts while the rays go on)
    const cut = CHG.replay && window.__chgEarlyCut && CHG.trig && CHG.frames[CHG.trig.i] ? CHG.frames[CHG.trig.i].t + window.__chgEarlyCut : null, F0 = CHG.frames;
    if (cut != null) CHG.frames = F0.filter(f => f.t <= cut);
    let G; try { G = CHG.Gfix || chgGameFrames(); } finally { CHG.frames = F0; }
    // v236 (console logs: a ~190 ms stall at every chargeEarly, while the rays still play): the early maps are made in slices
    // (chgMapsA) as the full ones are; chgSolve waits for them (E0.pending) before it reads CHG.early
    const E0 = CHG.early, t0 = performance.now();
    E0.pending = (async () => {
      try {
        const c = await chgCentreA(G);     // v327: a picture a task (it was before the slices, in the capture's own task)
        if (chgFb2NoMario(c.sh)) { E0.noMario = true; return; }     // v236: not Mario's Super Charge (chgSolve calls it not seen)
        const maps = await chgMapsA(G, c.cen, CHG_EARLY_N);
        if (CHG.early !== E0) return;
        let give; const full = new Promise(r => { give = r; });
        Object.assign(E0, { c, give, mapsMs: Math.round(performance.now() - t0), t1: performance.now(), prev: { G, S: maps.S, C: maps.C, N: CHG_EARLY_N } });
        CHG.searchP = chgSearch(maps, { N: CHG_EARLY_N, full }); CHG.searchP.catch(() => {});
        if (!CHG.replay) slog('chargeEarly', { mapsMs: E0.mapsMs, frames: G.slice(0, CHG_EARLY_N).filter(Boolean).length });
      } catch (e) { slog('chargeError', { msg: 'early: ' + String(e && e.message || e) }); if (CHG.early === E0) CHG.early = { failed: true }; }
    })();
  } catch (e) { slog('chargeError', { msg: 'early: ' + String(e && e.message || e) }); CHG.early = { failed: true }; }
}
const fb2NarrowBestOn = () => !window.__noNarrowBest;     // v187 (tests: the old pick)
/* v201: the fight-to-fight gaps (task 28). Each fight's last Charge lock is a waypoint on one RNG stream: Hallway T1's seed lies
 * GAPF steps after Jr. Troopa's last lock (console, 9 runs: 3276-10150 steps over 77-304 s, ~37 a second), Phase 1's after
 * Hallway T1's (5 full runs v191-v198: 7217-7397 over 166-172 s, ~43 a second, within ~70 of that line). Before the full search the
 * Charge is searched on the window those gaps give (each past gap moved to this one's seconds at GAPF_RATE, padded 120 + 10 x the
 * seconds apart, weighted by its closeness, at most GAPF_MAXC seeds); a full search that does not lock tries the wide window
 * (GAPF_WIDE steps a second) once. Every lock with a known previous fight logs whether it is on that stream (gapfCheck) and adds its
 * gap to localStorage GAPF_KEY. */
const GAPF_BUILT = { jh: [[5988, 143.1], [5044, 129.74], [5247, 136.55], [5152, 133.47], [4277, 99.52], [3276, 91.95], [3338, 77.18], [5750, 152], [10150, 303.57]],
  hp: [[7329, 170.12], [7309, 168.98], [7217, 166.28], [7314, 169.58], [7397, 171.95]],
  // v202: Duplighosts -> Jr. Troopa T1 (the Partnerless route, 8 runs v120-v198: 3454-3660 steps over 65-71 s, 36.6 a second + 1076, within 15)
  dj: [[3660, 70.61], [3658, 70.59], [3470, 65.8], [3588, 68.37], [3612, 69.48], [3454, 64.98], [3595, 68.62], [3625, 69.32]] };
const GAPF_RATE = { jh: 37, hp: 43, dj: 36.6 }, GAPF_WIDE = { jh: [20, 55], hp: [25, 60], dj: [25, 75] }, GAPF_MAXC = 2500, GAPF_KEY = 'tot-fightgaps', GAPF_KEEP = 40, GAPF_RATIO = 1.5, GAPF_RATIO_FB = 1.35;     // v202: Phase 1's window (~360 seeds): its runner-up a near seed of the stream (v195 17:08: the true seed at 1.38 / 1.42); the controls from wrong seeds 1.01-1.12
const GAPF = { dup: null, jr: null, hw: null, p1: null }, GAPF_LAST = 'tot-gapf-last';
// v202: the waypoints survive a reload (localStorage GAPF_LAST, on the wall clock): a page reloaded between fights still searches from them
function gapfSave() { try { const o = {}; for (const k in GAPF) if (GAPF[k]) o[k] = { seed: GAPF[k].seed, wall: Math.round(Date.now() - (performance.now() - GAPF[k].tt)) }; localStorage.setItem(GAPF_LAST, JSON.stringify(o)); } catch (e) {} }
function gapfRestore() { if (gapfRestore.done) return; gapfRestore.done = true; try { const o = JSON.parse(localStorage.getItem(GAPF_LAST) || '{}'); for (const k in GAPF) { const x = o && o[k]; if (!GAPF[k] && x && x.seed != null && x.wall > 0 && Date.now() - x.wall < 600000) GAPF[k] = { seed: x.seed >>> 0, tt: performance.now() - (Date.now() - x.wall), restored: true }; } } catch (e) {} }
function gapfLoad() { try { const o = JSON.parse(localStorage.getItem(GAPF_KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
function gapfAll(kind) { const o = gapfLoad(); return GAPF_BUILT[kind].concat(Array.isArray(o[kind]) ? o[kind].filter(x => Array.isArray(x) && x[0] > 0 && x[1] > 0) : []); }
// the previous fight's lock this Charge is searched from (null: none, or this fight already locked since)
function gapfFrom(pid, now) {
  if (!CHG.replay) gapfRestore();
  const t = now != null ? now : CHG.trig ? CHG.trig.t : performance.now(); let kind = null, F = null;
  if (pid === 'jr' && GAPF.dup && !(GAPF.jr && GAPF.jr.tt > GAPF.dup.tt)) { kind = 'dj'; F = GAPF.dup; }
  else if (pid === 'hw' && GAPF.jr && !(GAPF.hw && GAPF.hw.tt > GAPF.jr.tt)) { kind = 'jh'; F = GAPF.jr; }
  else if (pid === 'fbp1' && GAPF.hw && !(GAPF.p1 && GAPF.p1.tt > GAPF.hw.tt)) { kind = 'hp'; F = GAPF.hw; }
  if (!F) return null; const sec = (t - F.tt) / 1000; if (!(sec >= 20 && sec <= 600)) return null;
  return { kind, seed: F.seed >>> 0, sec };
}
function gapfRanges(kind, sec, H) {
  const sc = Math.max(5, 0.1 * sec), iv = (H || gapfAll(kind)).map(([st, s0]) => { const d = Math.abs(sec - s0), c = st + GAPF_RATE[kind] * (sec - s0), pad = 120 + 10 * d; return [Math.max(1, Math.round(c - pad)), Math.round(c + pad), Math.exp(-d / sc)]; }).sort((a, b) => a[0] - b[0]), R = [];
  for (const r of iv) { const L = R[R.length - 1]; if (L && r[0] <= L[1] + 1) { L[1] = Math.max(L[1], r[1]); L[2] += r[2]; } else R.push(r.slice()); }
  let keep = R, tot = R.reduce((t, r) => t + r[1] - r[0] + 1, 0);
  if (tot > GAPF_MAXC) { keep = []; tot = 0; for (const r of R.slice().sort((a, b) => b[2] - a[2])) { const n = r[1] - r[0] + 1; if (tot + n > GAPF_MAXC) { if (!keep.length) { const c = (r[0] + r[1]) >> 1, h = GAPF_MAXC >> 1; keep.push([c - h, c + h, r[2]]); tot = GAPF_MAXC; } continue; } keep.push(r); tot += n; } keep.sort((a, b) => a[0] - b[0]); }
  return keep;
}
function gapfCands(seed, ranges) { const out = []; for (const [lo, hi] of ranges) { let x = chgFwd(seed, lo); for (let i = lo; i <= hi; i++) { out.push(x); x = (Math.imul(x, 0x5D588B65) + 1) >>> 0; } } return out; }
function gapfSteps(a, b, max) { let x = a >>> 0; const t = b >>> 0; for (let i = 0; i <= max; i++) { if (x === t) return i; x = (Math.imul(x, 0x5D588B65) + 1) >>> 0; } return -1; }
// a lock: kept as its fight's waypoint; with a previous fight's lock, checked against its stream and its gap learned
function gapfNote(pid, seed, tt, GW) {
  const k = pid === 'dup' ? 'dup' : pid === 'jr' ? 'jr' : pid === 'hw' ? 'hw' : pid === 'fbp1' ? 'p1' : null; if (!k || CHG.replay) return; gapfRestore();
  const W = GW || gapfFrom(pid, tt); if (k === 'hw' && GAPF.hw && tt - GAPF.hw.tt < 60000 && !(GAPF.jr && GAPF.jr.tt > GAPF.hw.tt)) return;     // (Hallway T1's lock: a later Hallway Charge is not the waypoint)
  GAPF[k] = { seed: seed >>> 0, tt }; gapfSave();
  if (!W) return; const st = gapfSteps(W.seed, seed, Math.round(GAPF_WIDE[W.kind][1] * W.sec + 3000));
  slog('gapfCheck', { kind: W.kind, sec: +W.sec.toFixed(2), steps: st, onStream: st >= 0, off: st >= 0 ? Math.round(st - GAPF_RATE[W.kind] * W.sec) : null });
  // v203: a full-search lock off the previous fight's stream is likely a false lock (or the game was reset / a save reloaded since): said on the panel
  if (CHG.info) CHG.info.offStream = st < 0 ? { kind: W.kind, sec: Math.round(W.sec) } : null;
  if (st > 0) { const o = gapfLoad(); const a = Array.isArray(o[W.kind]) ? o[W.kind] : []; a.push([st, +W.sec.toFixed(2)]); while (a.length > GAPF_KEEP) a.shift(); o[W.kind] = a; try { localStorage.setItem(GAPF_KEY, JSON.stringify(o)); } catch (e) {} }
}
function gapfNear(a) { const S = new Set(); let x = a >>> 0, y = a >>> 0; for (let k = 0; k <= 48; k++) { S.add(x); S.add(y); x = chgFwd(x, 1); y = chgBack(y, 1); } return S; }
async function gapfTryM(maps, GW, wide) {
  const near = gapfNear;
  const t0g = performance.now(), ranges = wide ? [[Math.max(1, Math.round(GAPF_WIDE[GW.kind][0] * GW.sec - 500)), Math.round(GAPF_WIDE[GW.kind][1] * GW.sec + 1500)]] : gapfRanges(GW.kind, GW.sec, GW.hist), wc = gapfCands(GW.seed, ranges); if (!wc.length) return null;
  const r = await chgSearch(maps, wide ? { cands: wc, stream: true } : { cands: wc, stream: true, m2: wc.length }), T = r.top, T0 = T && T[0]; let q = 0;
  if (T0) { const N0 = near(T0.seed), b = T.slice(1).find(x => x.sc > -1e29 && !N0.has(x.seed >>> 0)); q = T0.sc / (b && b.sc > 0 ? b.sc : 1); }
  const min = r.fb1 && typeof FBS_MIN === 'number' ? FBS_MIN : CHG_MIN, ok = !!T0 && T0.sc >= min && q >= (wide ? CHG_RATIO : r.fb1 ? GAPF_RATIO_FB : GAPF_RATIO);
  const info = { kind: GW.kind, sec: +GW.sec.toFixed(2), wide: !!wide, seeds: wc.length, ranges: ranges.length, ms: Math.round(performance.now() - t0g), locked: ok, best: T0 ? Math.round(T0.sc) : null, ratio: +q.toFixed(2), seed: T0 ? (T0.seed >>> 0).toString(16).padStart(8, '0') : null };
  (CHG.info.gapf = CHG.info.gapf || []).push(info); if (!CHG.replay) slog('gapfSearch', info);
  if (!ok) return null;
  const N0 = near(T0.seed); r.top = [T0].concat(T.slice(1).filter(x => !N0.has(x.seed >>> 0)));
  r.stream = { steps: gapfSteps(GW.seed, T0.seed, ranges[ranges.length - 1][1] + 5), ratio: +q.toFixed(2), shift: 0, gap: GW.kind }; return r;
}

async function chgSolve() {
  try {
    if (CHG.early && CHG.early.pending) await CHG.early.pending;     // v236: the early maps are made in slices
    CHGMM.length = 0;     // v332: an earlier read's kept maps go (their pictures with them)
    const t0 = performance.now(), G = CHG.Gfix || chgGameFrames(window.__chgBan0 ? new Set(window.__chgBan0) : null);   // __chgBan0: tests only; Gfix: a replayed v1 capture
    const E = CHG.early && CHG.early.give ? CHG.early : null, c = E ? E.c : await chgCentreA(G), sh = c.sh, dxw = c.dxw, cen = c.cen;
    // v80: Mario only faintly there (CHG_NCC_WEAK..CHG_NCC_MIN, even on the wider frames) after a burst that kept the Charge's
    // shape all the way: searched anyway, centred as the camera table has him; the lock thresholds (score, ratio) are the same
    // v217: the Normal Boots Goombario Phase 1 holding step (fb2_live.js fbnbHold): Mario where Phase 1 has him -> Phase 1's Charge, dropped
    if (!CHG.replay && typeof fbnbHold === 'function' && fbnbHold(sh.ncc) === 'p1') { chgReset('Phase 1 Super Charge'); chgShow(); return; }
    const weak = !E && chgP().trigMin && !(sh.ncc >= CHG_NCC_MIN) && sh.ncc >= CHG_NCC_WEAK && (CHG.shapeBad || 0) <= 3;
    /* High Caps v39 (12-20 08:59, read ...gesbqp: "not seen: no Mario" at NCC 0.89 - the early stage, on the first pictures only, had no
     * Mario and its noMario outlived the full read that found him; replayed without it the read locks cdbbea55): on the High Caps page a
     * full read with Mario where the Charge has him is searched. window.__chgEarlyNoMarioWins: as before */
    const earlyNo = CHG.early && CHG.early.noMario && !(typeof window !== 'undefined' && window.__hcPage && !window.__chgEarlyNoMarioWins && sh.ncc >= CHG_NCC_MIN);
    if (CHG.early && CHG.early.noMario && !earlyNo && !CHG.replay) slog('chargeEarlyNoMarioOverruled', { marioNcc: +(+sh.ncc).toFixed(2) });
    if ((!E && chgP().trigMin && !(sh.ncc >= CHG_NCC_MIN) && !weak) || earlyNo) {     // no Mario where the Charge has him: not the Charge, do not search it
      if (chgLateTrig()) { CHG.early = null; return chgSolve(); }     // v327.1: Mario stood earlier than the trigger had him: the trigger was late, placed again
      const scan = chgMarioScan();
      CHG.info = { raw: CHG.frames.length, marioNcc: +(+sh.ncc).toFixed(2), mario: +(+sh.dx).toFixed(1), scan };
      // v80: a "not seen" read is kept too (charge_reads.js), with its pictures, so it can be watched and replayed
      if (!CHG.replay) { CHG.F0 = CHG.frames; try { chgRecStart(); chgRecEnd('notseen'); } catch (e) { slog('chargeError', { msg: 'keep notseen: ' + String(e && e.message || e) }); } }
      CHG.frames = []; CHG.state = 'notseen'; CHG.why = 'Charge not seen: Mario not found on the captured frames (NCC ' + (+sh.ncc).toFixed(2) + ')';
      if (CHG.replay) { chgReplayDone({ state: 'notseen', marioNcc: +(+sh.ncc).toFixed(2), scan }); return; }
      slog('chargeNotSeen', { why: 'no Mario', mario: +(+sh.dx).toFixed(1), marioNcc: +(+sh.ncc).toFixed(2), scan }); chgPendDrop('no Mario'); chgShow(); return;
    }
    if (chgP().id === 'hw' && !CHG.replay) { st.hwBurstT = CHG.trig.t; chgPendResolve(); }      // the Charge is real: its confirm counts now (and the route is on Hallway T1)
    const maps = await chgMapsA(G, cen, CHG_N, E && E.prev), t1 = performance.now();
if (window.__chgDebug) {
    CHG.dbg = G.map(f => { if (!f) return null; const a = []; for (let y = 4; y < 480; y += 8) for (let x = 4; x < 640; x += 8) a.push(f.Y[y * 640 + x]); return [Math.round(f.t - CHG.trig.t), a]; });
    CHG.dbgRaw = CHG.frames.map(f => { const a = []; for (let y = 4; y < 480; y += 8) for (let x = 4; x < 640; x += 8) a.push(f.Y[y * 640 + x]); return [Math.round(f.t - CHG.trig.t), a]; });
    }
    if (window.__chgDebug) CHG.G0 = G.map(f => (f ? Math.round(f.t - CHG.trig.t) : null));
    const raw = CHG.frames; CHG.info = { raw: raw.length, spanMs: Math.round(raw[raw.length - 1].t - raw[0].t), grabMs: +(CHG.grabMs || 0).toFixed(1), gaps: raw.slice(1).map((f, i) => Math.round(f.t - raw[i].t)).join(','), frames: G.slice(0, CHG_N).filter(Boolean).length, mario: +sh.dx.toFixed(1), marioNcc: +sh.ncc.toFixed(2), dxWorld: +dxw.toFixed(2), mapsMs: Math.round(t1 - t0), cost: chgCostSum(), wk: +(raw.filter(f => f.wk).length / raw.length).toFixed(2) }; CHG.cost = null;
    if (sh.wide) CHG.info.marioWide = true;
    // v106 (console logs Nov 14: dropped pictures, gaps of 30 ms or more, 1-67% of a read; fb1001's T1 Charge had 64% and did
    // not lock): over CHG_DROP_WARN of the read's pictures dropped is said on the page (and logged)
    { const gs = CHG.info.gaps ? CHG.info.gaps.split(',').map(Number) : [], nd = gs.filter(g => g >= 30).length, sh = gs.length ? nd / gs.length : 0; CHG.info.drops = +sh.toFixed(2);
      if (sh > CHG_DROP_WARN) { CHG.dropWarn = { t: performance.now(), share: sh }; if (!CHG.replay) slog('captureDrops', { share: +sh.toFixed(2), n: gs.length, prof: chgP().id }); } else CHG.dropWarn = null; }
    if (weak) { CHG.info.marioWeak = true; slog('chargeMarioWeak', { marioNcc: +sh.ncc.toFixed(2), scan: chgMarioScan() }); }
    if (E) { CHG.info.early = { mapsMs: E.mapsMs, startedBeforeRaysEndMs: Math.round(CHG.tEnd - E.t1) }; CHG.info.prof = chgP().id; }
    CHG.F0 = CHG.frames; CHG.Fm = CHG.frames.map(f => ({ t: f.t, m: f.m, rep: f.rep }));   // v95: the burst levels for fb14TrigPhase (F0 is dropped before the lock)
    CHG.cen = cen; CHG.cen0 = cen; CHG.cenAlt = 0; CHG.shNet = 0; CHG.alt = 0; CHG.forced = 0; CHG.ban = new Set(); CHG.attShift = 0; CHG.sweep = 0; CHG.gshift = 0; CHG.seenG = new Set([chgGKey(G)]);
    if (!CHG.replay) chgRecStart();
    CHG.frames = []; CHG.G = G; CHG.state = 'search'; CHG.tSearch = E ? E.t1 : t1; chgShow();
    if (typeof document !== 'undefined' && document.hidden) CHG.info.hidden = true;     // v229: the page hidden / its window covered while the rays came
    if (!CHG.replay) slog('chargeMaps', CHG.info);
    let res;
    let cands = CHG.replay ? CHG.replay.cands : !E && chgP().id === 'fb2' && chgFb2Wide() && typeof fb2T7Cands === 'function' && (CHG.c7 = fb2T7Cands()) ? CHG.c7 : !E && chgP().id === 'fb2' && typeof fb2NbgCands === 'function' && (CHG.cN = fb2NbgCands()) ? CHG.cN : !E && chgP().id === 'fb2' && typeof fb14T6Cands === 'function' ? fb14T6Cands() : !E && chgP().id === 'fb1' && typeof fb14ChgCands === 'function' ? fb14ChgCands() : null;   // v87: T2 / T4 on the carried stream too
    // v89: no carried stream: the window after this attempt's last Charge lock (fb14_live.js fbStreamCands), on its own threshold
    let SW = !E && chgP().id === 'fb1' && typeof fbStreamCands === 'function' ? (CHG.replay ? CHG.replay.stream : typeof fbStreamWin === 'function' ? fbStreamWin() : fbStreamOk() ? FB14.stream : null) : null;   // v91: the window scaled with the time since the kept lock
    // v131 (log 15:31: T1's window ran 117 s back to the last attempt's T4 lock, 17177 steps; the stream search took 9.2 s and the lock
    // came after Cloud Nine's message window): past the in-fight window (FBS_HI) the full search (~4 s) goes first
    let SWlate = null;     // v157 (console 11-26 10:15: T1 and T2 no lock, the full search's best at noise; the stream skipped here held T1's seed, 1335
    // steps before T2's, and locks it at 2.23 in 2.2 s over 28k steps): a skipped window is searched after a full search that does not lock
    /* v195 (console 11-29 17:08, a teleport to Phase 2: the gap-history window missed and the 17308-step window took 7.8 s; T1's lock 10 s after its Charge): Phase 1's stream - its history window only first, then the full search, then the whole window.
     * v251 (log 12-06 13:59, Phase 2 T1 after a skipped Twink: the history window missed in 5.5 s - 13114 steps over 127.6 s, no Phase 1 -> Phase 2 gap
     * that short in the history (198-300 s with Twink fought) - and the full search locked 4.9 s after it, 12.3 s after the Charge: no T1 beep): when the time
     * since Phase 1's lock is under FBH_TWINK_S (Twink skipped, a teleport) or unknown, the full search goes first (13:59 4.7 s, 11-29 18:17 5.8 s in replay); with
     * Twink fought the history window stays first (its hits 2.3-9.2 s; the full search first cost 3-6 s on two of three such reads) */
    if (SW && SW.how === 'p1' && !SW.histOnly && typeof FBS_HI === 'number' && (SW.hi || 0) > FBS_HI) {
      const R = CHG.replay, hs = R ? R.histSec : SW.tt != null && CHG.trig ? (CHG.trig.t - SW.tt) / 1000 : null;
      // v263 (console 12-09 17:25: Phase 1's lock 183 s back with two saves loaded since, two status-bar breaks; the history window - Phase 1 ->
      // Phase 2 gaps with Twink fought - missed in 4.7 s, the full search locked 5.0 s after it, 11.5 s after the Charge, past Cloud Nine's skip
      // window): a real phase change is one break (every console log); two or more since Phase 1's lock are saves loaded, the gap no Phase 1 ->
      // Phase 2 one, so the full search goes first as with Twink skipped (window.__fbsNoBrk: the v262 order)
      const nb = R ? (R.brks || 0) : SW.tt != null && CHG.trig && typeof fbBreaksSince === 'function' && !window.__fbsNoBrk ? fbBreaksSince(SW.tt, CHG.trig.t) : 0;
      if (!(R && R.histFirst) && (hs == null || hs < FBH_TWINK_S || nb >= 2)) { if (!R) slog('fbStreamSkipped', { hi: SW.hi, sec: hs != null ? +hs.toFixed(1) : null, brks: nb, why: nb >= 2 ? nb + ' status-bar breaks since Phase 1\'s lock (saves loaded): the full search first (the history window, then the whole window, after it if it does not lock)' : 'Phase 1 to Phase 2 in under ' + FBH_TWINK_S + ' s (Twink skipped?): the full search first (the history window, then the whole window, after it if it does not lock)' }); SWlate = SW; SW = null; }
      else { SWlate = SW; SW = Object.assign({}, SW, { histOnly: true }); } }
    // v265 (console 12-12 12:34 / 12:39, Ultra Boots T4 after T2's / T3's KO and Life Shroom: the window skipped - after a hit, and on 12:39 past
    // FBS_HI too (T2 -> T4 57 s, hi 10169) - so the full search, 5.1 s, then the placement / fit / joint, 2.4 s: the lock 9.2 / 9.4 s after the
    // Charge. A hit breaks the carry, not the RNG's stream: the window's gap-history pass (v119, ~1000 seeds) locks both T4 reads, 19a866ac in
    // ~4 s and 22c0b73b in ~2 s on this machine against 5.4 / 7.0 s for the v264 order, and a stream lock skips the placement re-read): an
    // in-fight window (T2 / T4) that would be skipped for either reason has its history pass first (histOnly, as Phase 1's v195), then the full
    // search, then the whole window (SWlate) as before. window.__fbsNoHist265: v264 (skipped)
    const histFirst = SW0 => { if (window.__fbsNoHist265 || !SW0 || SW0.how === 'p1' || typeof fbHistCands !== 'function') return null; const R = CHG.replay, hs = R ? R.histSec : SW0.tt != null && CHG.trig ? (CHG.trig.t - SW0.tt) / 1000 : null;
      const HW = hs != null && !(R && R.hist === false) ? fbHistCands(SW0, hs, R && Array.isArray(R.hist) ? R.hist : null) : null; return HW ? Object.assign({}, SW0, { histOnly: true }) : null; };
    if (SW && SW.how !== 'p1' && (CHG.replay ? CHG.replay.lateStream : !CHG.replay) && typeof FBS_HI === 'number' && (SW.hi || 0) > FBS_HI && histFirst(SW)) { slog('fbStreamHistFirst', { hi: SW.hi, why: 'past the in-fight window: its gap-history pass first, then the full search, then the whole window' }); SWlate = SW; SW = histFirst(SW); }
    if (SW && !SW.histOnly && SW.how !== 'p1' && (CHG.replay ? CHG.replay.lateStream : !CHG.replay) && typeof FBS_HI === 'number' && (SW.hi || 0) > FBS_HI) {     /* v187: Phase 1's stream goes first on Phase 2 T1 (11-29 14:39: the full search failed, the window locks in ~3 s) */ slog('fbStreamSkipped', { hi: SW.hi, why: 'past the in-fight window: the full search is sooner (the window after it if it does not lock)' }); SWlate = SW; SW = null; }
    // v153 (console 11-25 17:14 T4 after T3's hit: the stream from T2's lock took 7.3 s, the full search ~3 s): after a hit with no fresh lock
    // since, the stream is not searched (nor the weak window below)
    const noStream = chgP().id === 'fb1' && (CHG.replay ? !!CHG.replay.afterHit : typeof fb14AfterHitFull === 'function' && fb14AfterHitFull());     // (v265: replays may say afterHit)
    if (SW && noStream && !SW.histOnly && histFirst(SW)) { slog('fbStreamHistFirst', { hi: SW.hi, why: 'after a hit: the window\'s gap-history pass first (a hit breaks the carry, not the stream), then the full search, then the whole window' }); SWlate = SW; SW = histFirst(SW); }
    else if (SW && noStream && !SW.histOnly) { slog('fbStreamSkipped', { hi: SW.hi, why: 'after a hit: the full search is sooner (the window after it if it does not lock)' }); SWlate = SW; SW = null; }
    if (CHG.rec && cands) CHG.rec.cands = cands;
    if (CHG.rec && SW) CHG.rec.stream = { seed: (SW.seed >>> 0).toString(16).padStart(8, '0'), lo: FBS_LO, hi: SW.hi || FBS_HI };
    const near = a => { const S = new Set(); let x = a >>> 0, y = a >>> 0; for (let k = 0; k <= 48; k++) { S.add(x); S.add(y); x = chgFwd(x, 1); y = chgBack(y, 1); } return S; };
    // the window's search: the pictures as placed, then one frame later / earlier (on console the whole Charge read one
    // frame off on both noise reads of 2026-11-09: README v89); null when it does not clear FBS_MIN / FBS_RATIO
    const streamTry = async (SW, weak, fast) => {     // v158 fast: the plain window once, as placed (no gap-history pass, no shift)     // v118: weak (a no-lock's best, fbWeakWin): locks only on FBS_MIN and CHG_RATIO
      const rOf = r => { const T = r.top; if (!T[0]) return 0; const N0 = near(T[0].seed), b = T.slice(1).find(x => x.sc > -1e29 && !N0.has(x.seed >>> 0)); return T[0].sc / (b ? b.sc : 1); };
      const wc = fbStreamCands(SW), t0s = performance.now(), RQ = weak ? CHG_RATIO : FBS_RATIO; let res0 = null, rat = 0, sh = 0, hist = null; const tries = [];
      // v119: the gap history's window first (fb14_live.js fbHistCands): every seed there fully scored
      const R = CHG.replay, hsec = R ? R.histSec : SW.tt != null && CHG.trig ? (CHG.trig.t - SW.tt) / 1000 : null;
      const HW = !fast && typeof fbHistCands === 'function' && hsec != null && !(R && R.hist === false) ? fbHistCands(SW, hsec, R && Array.isArray(R.hist) ? R.hist : null) : null;
      if (HW) { const RH = weak ? CHG_RATIO : FBH_RATIO;
        for (const d of [0, -1]) { if (d && typeof fbShiftG !== 'function') break;
          chgSearch.joint = null;
          const r2 = await chgSearch(d ? await chgMapsA(fbShiftG(G, d), cen, CHG_N) : maps, { cands: HW.cands, stream: true, m2: HW.cands.length, keepJoint: true }), q = rOf(r2);
          const T0 = r2.top[0], tr = { d, hist: true, best: T0 && Math.round(T0.sc), ratio: +q.toFixed(2), seed: T0 && (T0.seed >>> 0).toString(16) }; tries.push(tr);
          // every seed here is fully scored, so one a few steps from the true one on its stream (it shares B's rays and every
          // respawn) can score best: console replays, 3 of 42 (9-52 steps off). Their initial rays (A's) tell them apart: the
          // lock stands only when its seed's initial rays are the best of the 64 seeds either side of it, else the wide window
          const J = chgSearch.joint, i0 = T0 ? HW.cands.indexOf(T0.seed >>> 0) : -1;
          if (T0 && J && i0 >= 0) { let bj = i0; for (let i = Math.max(0, i0 - 64); i <= Math.min(HW.cands.length - 1, i0 + 64); i++) if (J[i] > J[bj]) bj = i;
            if (bj !== i0) { tr.near = (HW.cands[bj] >>> 0).toString(16); break; } }
          if (T0 && T0.sc >= FBS_MIN && q >= RH) { res0 = r2; rat = q; sh = d; hist = HW; break; }
          // (the pictures one frame early only after a strong miss: replays, the one shifted lock had 4405 / 1.47x as placed;
          // a weak or a same-stream miss goes straight to the wide window, ~2 s sooner)
          if (!(T0 && T0.sc >= FBS_MIN)) break; } }
      if (!hist && SW.histOnly) { CHG.info.stream = { from: (SW.seed >>> 0).toString(16).padStart(8, '0'), hi: SW.hi, ms: Math.round(performance.now() - t0s), locked: false, histOnly: true, tries }; if (HW) CHG.info.stream.histWin = { sec: HW.sec, n: HW.n, seeds: HW.cands.length, ranges: HW.ranges.length, locked: false }; if (!CHG.replay) slog('chargeStream', CHG.info.stream); return null; }     // v195
      if (!hist) for (const d of fast ? [0] : [0, -1]) { if (d && typeof fbShiftG !== 'function') break;
        const r2 = await chgSearch(d ? await chgMapsA(fbShiftG(G, d), cen, CHG_N) : maps, { cands: wc, stream: true }), q = rOf(r2);
        tries.push({ d, best: r2.top[0] && Math.round(r2.top[0].sc), ratio: +q.toFixed(2), seed: r2.top[0] && (r2.top[0].seed >>> 0).toString(16) });
        if (r2.top[0] && (!res0 || r2.top[0].sc > res0.top[0].sc)) { res0 = r2; rat = q; sh = d; }
        if (r2.top[0] && r2.top[0].sc >= FBS_MIN && q >= RQ) break; }
      const ok = res0 && res0.top[0].sc >= FBS_MIN && (hist || rat >= RQ);
      CHG.info.stream = { from: (SW.seed >>> 0).toString(16).padStart(8, '0'), hi: SW.hi || FBS_HI, ms: Math.round(performance.now() - t0s), locked: !!ok, tries };
      if (HW) CHG.info.stream.histWin = { sec: HW.sec, n: HW.n, seeds: HW.cands.length, ranges: HW.ranges.length, locked: !!hist };
      if (weak) CHG.info.stream.weak = { ratio: SW.ratio, score: SW.score, alt: SW.alt };
      if (!CHG.replay) slog('chargeStream', CHG.info.stream);
      if (!ok) return null;
      const N0 = near(res0.top[0].seed); res0.top = [res0.top[0]].concat(res0.top.slice(1).filter(x => !N0.has(x.seed >>> 0)));
      res0.stream = { steps: fbStreamSteps(res0.top[0].seed, SW), ratio: +rat.toFixed(2), shift: sh }; CHG.info.stream.steps = res0.stream.steps;
      if (hist) { res0.stream.hist = true; if (hsec != null) CHG.info.stream.off = Math.round(res0.stream.steps - FBH_RATE * hsec); }
      if (weak) { res0.stream.weak = (SW.seed >>> 0).toString(16).padStart(8, '0'); if (!CHG.replay) slog('fbWeakProven', { weak: res0.stream.weak, seed: (res0.top[0].seed >>> 0).toString(16).padStart(8, '0'), steps: res0.stream.steps, ratio: res0.stream.ratio }); }
      if (sh) { CHG.trig.t += sh * FRAME; CHG.trig.n -= sh; CHG.G = fbShiftG(G, sh); }    // (as a shift re-read: the fit and the clock on the shifted pictures)
      return res0;
    };
    // v118: no kept lock: the window after the last no-lock's best (fb14_live.js fbWeakNote), on the full lock ratio
    const SWK = !SW && !cands && !E && !noStream && chgP().id === 'fb1' && typeof fbWeakWin === 'function' ? (CHG.replay ? CHG.replay.weak : fbWeakWin()) : null;
    // v201: Hallway T1 / Phase 1's Charge: the window after the previous fight's last lock (gapfFrom)
    const GW = !E && !SW && !SWK && !cands && !SWlate && typeof gapfFrom === 'function' ? (CHG.replay ? CHG.replay.gap || null : gapfFrom(chgP().id)) : null; CHG.gapW = GW;
    const gapfTry = (GW, wide) => gapfTryM(maps, GW, wide);
    if (CHG.rec && SWK) CHG.rec.weak = { seed: (SWK.seed >>> 0).toString(16).padStart(8, '0'), lo: FBS_LO, hi: SWK.hi || FBS_HI };
    // v275: the shaking line's carried states (shake_live.js): the Charge searched on their stream first; no lock there = the searches below, as before
    let SKR = null;
    if (!E && !cands && !SW && !SWK && typeof shkChargeWin === 'function') { if (!CHG.replay && typeof shkDupWait === 'function' && chgP().id === 'dup') await shkDupWait(SHK_DUPWAIT); const SKW = CHG.replay ? (CHG.replay.shake || null) : shkChargeWin(chgP().id, CHG.trig ? CHG.trig.t : performance.now()); if (SKW) { CHG.tSearch = performance.now(); SKR = await shkTry(maps, SKW); if (!SKR && SKW.rest) SKR = await shkTry(maps, SKW.rest); if (!SKR) CHG.tSearch = performance.now(); } }     // v303: SKW.rest = the states Mario's entry weighed down, searched next
    if (SKR) res = SKR;
    else if (SWK) {
      res = await streamTry(SWK, true);
      if (!res && CHG.replay && CHG.replay.streamOnly) { CHG.state = 'nolock'; CHG.F0 = null; chgReplayDone({ state: 'nolock', streamOnly: true }); return; }
      if (!res) { CHG.tSearch = performance.now(); res = await chgSearch(maps); }
    } else if (SW && !cands) {
      res = await streamTry(SW);
      if (!res && CHG.replay && CHG.replay.streamOnly) { CHG.state = 'nolock'; CHG.F0 = null; chgReplayDone({ state: 'nolock', streamOnly: true }); return; }   // (tests: the window alone)
      if (!res) { CHG.tSearch = performance.now(); res = await chgSearch(maps); }
    } else if (cands) {        // T6 with the seed carried from T1-T4: only the carried stream's stretch (fb14_live.js); the full search if it does not lock
      // the runner-up off the best one's stream: the candidates here are runs of consecutive seeds, and one a few steps away
      // shares B's rays and every respawn (the true T6 seed of the end-to-end run, 4753, against its neighbour's ~4700)
      const near = a => { const S = new Set(); let x = a >>> 0, y = a >>> 0; for (let k = 0; k <= 48; k++) { S.add(x); S.add(y); x = chgFwd(x, 1); y = chgBack(y, 1); } return S; };
      // v125 (the Nov 20-21 logs: 11 T6 "locks" with no runner-up off the best one's stream - ratio logged as 1.8 - gave 2 dodges, blind
      // odds; the 7 with a real runner-up gave 4; replayed, the full search agreed with the narrow pick only where the run won): with no
      // runner-up the narrow pick stands only if the full search's best is on its stream (chargeNarrowCheck)
      let lone = null, nOk = 0;
      const okOf = r => { const first = nOk++ === 0; const T = r.top; if (!T[0] || T[0].sc < CHG_MIN) return false; const N0 = near(T[0].seed); const b = T.slice(1).find(x => x.sc > -1e29 && !N0.has(x.seed >>> 0));
        if (!b) { if (chgP().id === 'fb1' && T[0].sc >= CHG_LONE_FB1 && !window.__noLoneFb1) return true;     // v190 (console 11-29 14:54 T2: 82573f0d topped every placement, 5690 at +1, with no seed off its stream among the 64 carried candidates: no lock, then the stream window found it 2 s later): far over noise (full searches' best 2500-2900) the carried pick stands; fb14Check still checks it against the carry
          if (!first) return false; if (chgP().id === 'fb2' && typeof chgFb2Wide === 'function' && chgFb2Wide()) return true;
          if (chgP().id === 'fb2' && (cands === CHG.cN || (CHG.replay && window.__nbgCarryReplay)) && typeof FB2_NBG_LONE === 'number' && T[0].sc >= FB2_NBG_LONE) return true;     // v249: the NBG carried window (fb2_nbg_carry.js)
          lone = r; return false; } return T[0].sc / b.sc >= CHG_RATIO; };     // the backup T7's candidates come from the T6 lock by the gap rule (README v120): not checked again     // (the unshifted pictures' pick only: a shifted one would need its trigger moved)
      res = await chgSearch(maps, { cands }); let ok = okOf(res), sh = 0; const tries = [[0, res]];
      // (a second's work each: the pictures one frame earlier / later, before the full search)
      for (const d of [1, -1]) { if (ok || typeof fbShiftG !== 'function') break; const r2 = await chgSearch(await chgMapsA(fbShiftG(G, d), cen, CHG_N), { cands }); tries.push([d, r2]); slog('chargeNarrowShift', { d, best: r2.top[0] && Math.round(r2.top[0].sc), seed: r2.top[0] && (r2.top[0].seed >>> 0).toString(16) }); if (okOf(r2)) { res = r2; ok = true; sh = d; if (chgP().id !== 'fb2') CHG.trig.t += d * FRAME; } }
      // v187 (console 11-29 14:00 T6: +1 scored a62e5405 4606 with no runner-up, -1 the same seed 3842 with one: the lock took -1, its states 2
      // frames off - the plan's T6 attack Fire Breath 97%, Bowser's was a Body Slam / Claw - and the backup T7 had no state): the runner-up
      // test proves the seed; the pictures' placement is the one where that seed scores best
      if (ok && sh !== 0 && fb2NarrowBestOn()) { const sd = res.top[0].seed >>> 0; let bd = sh, br = res; for (const [d, r] of tries) if (r.top[0] && (r.top[0].seed >>> 0) === sd && r.top[0].sc > br.top[0].sc) { bd = d; br = r; }
        if (bd !== sh) { slog('chargeNarrowBestShift', { from: sh, to: bd, seed: sd.toString(16), sc: [Math.round(res.top[0].sc), Math.round(br.top[0].sc)] }); if (chgP().id !== 'fb2') CHG.trig.t += (bd - sh) * FRAME; res = br; sh = bd; } }     /* v183 (e2e: 8 T6 locks on the shifted pictures, the harness pressing on the planned frame: the Do Nothing read 1-2 frames late on 7, the ones not shifted -0.5 +- 0.3; the true seeds on their frames, fb2TruthOff 0): T6's clock stays on the trigger as seen (moved, its beeps would come a frame early on console) */
      CHG.info.narrow = { cands: cands.length, ms: Math.round(performance.now() - CHG.tSearch), locked: !!ok, shift: sh };
      if (ok) { const N0 = near(res.top[0].seed); res.top = [res.top[0]].concat(res.top.slice(1).filter(x => !N0.has(x.seed >>> 0))); }
      slog('chargeNarrow', CHG.info.narrow);
      if (CHG.narrow14) { CHG.narrow14.done = true; CHG.narrow14.ok = !!ok; if (ok) res.narrow14 = true; }
      if (!ok && SW) { const r3 = await streamTry(SW); if (r3) { res = r3; ok = true; } }      // v89: the carry missed (Bowser's hit): the stream window next
      if (!ok) { CHG.tSearch = performance.now(); const full = await chgSearch(maps);
        if (lone && lone.top[0] && full.top[0]) { const N1 = near(lone.top[0].seed), agree = N1.has(full.top[0].seed >>> 0);
          slog('chargeNarrowCheck', { narrow: (lone.top[0].seed >>> 0).toString(16), full: (full.top[0].seed >>> 0).toString(16), agree, nScore: Math.round(lone.top[0].sc), fScore: Math.round(full.top[0].sc) });
          // v254 (emulator e2e with the true seed, 7beafe22 T6: the carried window's lone pick de8f16a0 scored 7007 and the full search's best
          // 12cc871a 1518 - noise, under CHG_MIN - so the check disagreed and the T6 read ended in no lock: no T6 / T7 plan, a blind T7, lost).
          // A full search that found nothing cannot contradict the window: a lone pick of 2 CHG_MIN or more, 3x the full search's noise, stands
          const weakFull = !agree && full.top[0].sc < CHG_MIN && lone.top[0].sc >= 2 * CHG_MIN && lone.top[0].sc >= 3 * full.top[0].sc && !window.__noNarrowWeakFull;
          if (weakFull) slog('chargeNarrowWeakFull', { narrow: (lone.top[0].seed >>> 0).toString(16), nScore: Math.round(lone.top[0].sc), fScore: Math.round(full.top[0].sc) });
          if (agree || weakFull) { res = lone; ok = true; CHG.info.narrow.locked = true; CHG.info.narrow.checked = true; res.top = [res.top[0]].concat(res.top.slice(1).filter(x => !N1.has(x.seed >>> 0))); } else res = full; } else res = full; }
    } else if (E) { E.give(maps); res = await CHG.searchP;
      // v228 (console 12-03 16:22, Normal Boots Phase 2 T2: stage 1 began on the pictures 0.7 s in, placed before the rest came; its 14
      // hypotheses missed the seed (best 1317, 1.0x) that the whole read locks at 5518, 3.7x): an early search that does not lock is
      // searched again on the full maps (~1.5 s)
      if (!chgLockOk(res, !!res.fb1)) { const b0 = res.top && res.top[0], t2 = performance.now(), r2 = await chgSearch(maps), b2 = r2.top && r2.top[0], ok2 = chgLockOk(r2, !!r2.fb1);
        CHG.info.earlyRedo = { ms: Math.round(performance.now() - t2), locked: ok2, early: b0 ? Math.round(b0.sc) : null, full: b2 ? Math.round(b2.sc) : null };
        if (!CHG.replay) slog('chargeEarlyRedo', CHG.info.earlyRedo); if (ok2 || (b2 && (!b0 || b2.sc > b0.sc))) res = r2; } } else if (GW) {     // v201: the previous fight's stream (gapfFrom): its gaps' window, the full search, the wide window
      // Jr. Troopa -> Hallway: the gaps spread too far for their window (offsets -1080 .. +690 steps on 37 a second), and the wide window
      // (~7000 seeds) costs 0.2 s on the Hallway's reader: it goes first. Hallway -> Phase 1: the gaps' window (~400 seeds), the wide one last
      const wideFirst = GW.kind === 'jh'; res = await gapfTry(GW, wideFirst);     // (dj, hp: the gaps' window first)
      if (!res) { const h0 = CHG.info.gapf && CHG.info.gapf[CHG.info.gapf.length - 1], strong = h0 && !h0.wide && h0.best != null && h0.best >= (chgP().aura && typeof FBS_MIN === 'number' ? FBS_MIN : CHG_MIN);     // v202: a strong best in the gaps' window (the seed there, its runner-up close): the wide window cannot help (v195 17:08 Phase 1: 1.5 s more)
        CHG.tSearch = performance.now(); res = await chgSearch(maps); if (!wideFirst && !strong && !chgLockOk(res, !!res.fb1)) { const r3 = await gapfTry(GW, true); if (r3) res = r3; } }
    } else res = await chgSearch(maps);
    // v157: the stream window skipped above, after a full search that did not lock (before the re-reads: ~2 s, where a re-read is 2-4 s and misses the same way)
    // v158 (console 11-26 10:39 T1: the full search's best was the true seed at 1.8, the late window took 8.7 s and the re-read that locked
    // it came after Bowser's hit): only when the full search has no near-lock (its best under FBS_LATE_Q), and the window once (~2 s)
    const fullQ = (() => { const T = res.top; if (!T || !T[0]) return 0; const b = res.fb1 ? T[1] : chgRunnerUp(T); return b && b.sc > 0 ? T[0].sc / b.sc : 99; })();
    if (SWlate && !chgLockOk(res, !!res.fb1) && fullQ < FBS_LATE_Q) { const fullBest = res.top && res.top[0] ? { seed: (res.top[0].seed >>> 0).toString(16).padStart(8, '0'), score: Math.round(res.top[0].sc) } : null; const r3 = await streamTry(SWlate, false, SWlate.how !== 'p1');     /* v251: Phase 1's window keeps its history pass */
      if (!CHG.replay) slog('fbStreamLate', { hi: SWlate.hi, fullQ: +fullQ.toFixed(2), locked: !!r3, full: fullBest, seed: r3 && r3.top[0] ? (r3.top[0].seed >>> 0).toString(16).padStart(8, '0') : null }); if (r3) res = r3; }
    // v114 (console fb1810): on the backup T7 a no-lock is searched again on the pictures one / two frames off (chgFb2Wide)
    if (chgP().id === 'fb2' && chgFb2Wide() && !chgLockOk(res)) {
      const A = { tries: [] }, t1a = performance.now();
      for (const d of [-1, 1, -2, 2]) { if (typeof fbShiftG !== 'function') break; const r2 = await chgSearch(await chgMapsA(fbShiftG(G, d), cen, CHG_N)), a2 = r2.top[0];
        A.tries.push({ d, seed: a2 ? (a2.seed >>> 0).toString(16).padStart(8, '0') : null, score: a2 ? Math.round(a2.sc) : null, ok: chgLockOk(r2) });
        if (chgLockOk(r2)) { res = r2; A.shift = d; CHG.trig.n -= d; CHG.G = fbShiftG(G, d); break; } }     /* v184: the clock not moved, as T6's narrow shift (v183) */
      A.ms = Math.round(performance.now() - t1a); CHG.info.shiftAssist = A; if (!CHG.replay) slog('chargeShiftAssist', A);
    }
    // v234 (console 12-03 19:30, Normal Boots phase 2 T4 after the Life Shroom: the live search's best was 1688, 1.18x; the same read's
    // kept copy - its pictures stored as WebP - locks ff8f02e0 at 5291, 4.1x, the true seed 1603 steps after T3's): a Final Bowser read that
    // does not lock is searched once more on its pictures passed through the kept copy's format (chgCompactG), centred on them
    if (chgP().id === 'fb2' && window.__fb2ForceMiss) res = { top: [], fb2: res.fb2 };     // (tests: the live miss)
    if (chgP().id === 'fb2' && !chgLockOk(res) && !window.__noCompactRedo && typeof chgCompactG === 'function') {
      const t4 = performance.now(), b0 = res.top && res.top[0]; let G2 = null; try { G2 = await chgCompactG(G); } catch (e) { G2 = null; }
      if (G2) { const c2 = await chgCentreA(G2), r4 = await chgSearch(await chgMapsA(G2, c2.cen, CHG_N)), b4 = r4.top && r4.top[0], ok4 = chgLockOk(r4);
        CHG.info.compactRedo = { ms: Math.round(performance.now() - t4), locked: ok4, before: b0 ? Math.round(b0.sc) : null, score: b4 ? Math.round(b4.sc) : null, seed: b4 ? (b4.seed >>> 0).toString(16).padStart(8, '0') : null };
        if (!CHG.replay) slog('chargeCompactRedo', CHG.info.compactRedo); if (ok4) res = r4; } }
    if (typeof shkAfterSolve === 'function' && !CHG.replay) try { shkAfterSolve(res); } catch (e) { slog('shakeError', { msg: String(e && e.message || e).slice(0, 160) }); }
    CHG.res = res; CHG.tLock = performance.now(); CHG.attMs = CHG.tLock - t0; CHG.attStreamMs = CHG.info.stream && CHG.info.stream.ms ? CHG.info.stream.ms : 0; CHG.info.searchMs = Math.round(CHG.tLock - CHG.tSearch); CHG.info.lockAfterRaysMs = Math.round(CHG.tLock - CHG.tEnd);
    if (res.fb2) CHG.info.stage = res.fb2.times;
    chgDecide();
  } catch (e) { if (CHG.replay) { CHG.state = 'failed'; chgReplayDone({ state: 'error', msg: String(e && e.message || e) }); return; } slog('chargeError', { msg: String(e && e.message || e) }); CHG.state = 'failed'; CHG.why = 'error: ' + (e && e.message || e); chgShow(); }
}
/* opts (FB2): N = frames in these maps (early stage 1), full = a promise of the full maps, awaited before the joint stage */
/* v274 (console 12-12 17:57 / 18:04, Ultra Boots T1: the first placement one game frame late both times - the burst's pictures blend two game
 * frames, so no level tells the two apart (18:04's levels are 16:35's, where that placement was right) - and the one-frame re-read locked
 * 5 s later, after Cloud Nine's skip window: T1 blind, hit): a first full search of the aura profile (fb1) also places every picture one
 * frame over (the shift the re-read would try first, chgShiftOrder) and scores both placements in one stage-1 scan (kernel.c ALT, heaps
 * 4 / 5). Stage 2 runs on the placement as read first; when it does not lock, on the second placement's best (its own maps, setMapSel),
 * and a lock there takes that placement (chgAltAdopt). window.__chgNoAlt274: v273. */
function chgAltOk(opts) { const P = chgP(); return !window.__chgNoAlt274 && !!(P && P.aura && P.shiftWide && !P.bolts && !opts.cands && !opts.holdOnly && !opts.wide && !opts.full && !opts.hold && CHG.G && !CHG.alt && !CHG.attShift && typeof fbShiftG === 'function' && P.shiftAlts && P.shiftAlts.length); }
async function chgSearch(maps, opts) {
  opts = opts || {}; let alt = null;
  if (chgAltOk(opts)) { const t0 = performance.now(), SA = chgShiftOrder(chgP().shiftAlts, CHG.trig), sh = SA[0], G0 = CHG.G, G = fbShiftG(G0, sh), M = await chgMapsA(G, CHG.cen, CHG_N);
    if (CHG.G === G0) alt = { sh, G, S: M.S, C: M.C, mapsMs: Math.round(performance.now() - t0) }; }
  const res = await chgSearch0(maps, opts, alt);
  if (alt) { res.altTried = { sh: alt.sh, mapsMs: alt.mapsMs }; if (res.altShift) chgAltAdopt(alt); }
  return res;
}
function chgAltAdopt(alt) {      // the second placement locked: the read is that placement from here on (as chgNextG's shift)
  const sh = alt.sh; CHG.trig.t += sh * FRAME; CHG.trig.n -= sh; CHG.shNet = (CHG.shNet || 0) + sh; CHG.G = alt.G; CHG.attShift = sh;
  if (CHG.seenG) CHG.seenG.add(chgGKey(alt.G)); if (CHG.info) CHG.info.altPlacement = sh;
}
function chgSearch0(maps, opts, alt) {
  return new Promise((resolve, reject) => {
    const mod = chgSearch.mod || (chgSearch.mod = new WebAssembly.Module(Uint8Array.from(atob(CHG_WASM), c => c.charCodeAt(0))));
    const url = chgSearch.url || (chgSearch.url = URL.createObjectURL(new Blob([CHG_WORKER], { type: 'text/javascript' })));
    const P = chgP(), nw = chgWorkerCount(), W = [], tS = performance.now(), times = {};
    // v248: the aura profile's held tables (CHG_FB1_HOLD) scored in the same stage-1 scan as the plain ones, on every full search
    const fuse = !!(P.aura && !P.bolts && !opts.cands && !opts.holdOnly && chgHoldW(P) > 0 && chgHoldFuse());
    CHG.workers = W; let ready = 0, ub = null, queue = [], busy = 0; const gthr = [-1e30, -1e30];
    const stats = { tasks: 0, skipped: 0 };
    let dead = false;
    const fail = msg => { dead = true; W.forEach(w => w.terminate()); CHG.workers = null; reject(new Error(msg)); };
    // stage 1: the bases dealt round-robin in decreasing bound order, each worker runs its own list (a worker's heap is
    // the exact top K of its bases, so the union's top K is the exact top K of all 2^32)
    // v332 (12-20 09:06 T1: stage 1 7.3 s; this machine's replay 6.3 s on 1 worker, 6.7 s on 3): each worker kept its own top K of its bases, so W
    // workers did ~W x the top-K work; now they share their K-th bests while they scan (the worker's 'tasks', m.ports): on the heaps the page ranks
    // with their own K (the plain ones and A's held ones, not the second placement's: ranked deeper than a worker keeps), so the same top K.
    // window.__chgNoShare: each on its own (v331)
    const shareK = P.bolts ? chgKfb2() : opts.holdOnly ? CHG_K_HOLD : opts.wide ? CHG_K_WIDE : P.k || CHG_K, shOn = W.length > 1 && !window.__chgNoShare && typeof MessageChannel === 'function';
    const deal = () => { times.init = Math.round(performance.now() - tS); const lists = W.map(() => []); queue.forEach((q, i) => lists[i % W.length].push([q.e, q.b])); busy = W.length;
      const PT = W.map(() => []); if (shOn) for (let i = 0; i < W.length; i++) for (let j = i + 1; j < W.length; j++) { const c = new MessageChannel(); PT[i].push(c.port1); PT[j].push(c.port2); }
      const sh = [shareK <= 65536 ? 1 : 0, shareK <= 65536 ? 1 : 0, fuse && CHG_K_HOLD <= 65536 ? 1 : 0], Ks = [shareK, shareK, CHG_K_HOLD];
      W.forEach((w, k) => { if (shOn) w.postMessage({ type: 'tasks', list: lists[k], h2: fuse, alt: !!alt, altB: CHG_ALT_B, ports: PT[k], sh, Ks }, PT[k]); else w.postMessage({ type: 'tasks', list: lists[k], h2: fuse, alt: !!alt, altB: CHG_ALT_B }); }); };
    let finishing = false, holdMore = null, hsKeep = null;
    // a narrowed search (FB2 T6 after a carried seed, fb14_live.js): no stage 1; the candidates (seeds before A's base-angle
    // draw) go straight to stage 2
    // they are ranked by their initial rays first (A's, and B's at each offset), as the full search ranks its stage-1 bests:
    // the upper bound alone (any lightning, any insertion count) ranks hundreds of wrong ones above the true one
    const finishN = async () => { finishing = true; times.stage1 = 0; const tj = performance.now();
      try {
        const cs = opts.cands, per = Math.ceil(cs.length / W.length), sc = new Float32Array(cs.length), parts = [];
        for (let k = 0; k < W.length; k++) { const idx = [], s0 = []; for (let i = k * per; i < Math.min(cs.length, (k + 1) * per); i++) { idx.push(i); s0.push(cs[i]); } if (!idx.length) continue;
          // e 0: B's best initial rays over the offsets; e 1: A's (the worker adds the given score: 0 here), summed
          const e = new Uint8Array(2 * idx.length); e.fill(1, idx.length); const S0 = Uint32Array.from(s0.concat(s0));
          parts.push(call(W[k], { type: 'joint', e, s0: S0, sc: new Float32Array(2 * idx.length), offs: P.offs }, 'joint').then(r => r.sc.forEach((v, i) => { sc[idx[i % idx.length]] += v; }))); }
        await Promise.all(parts);
        const order = cs.map((x, i) => i).sort((a, b) => sc[b] - sc[a]); times.joint = Math.round(performance.now() - tj);
        if (opts.keepJoint) chgSearch.joint = sc;     // v119: the history window's initial-ray scores (streamTry's same-stream check)
        stage2(order.slice(0, opts.m2 || CHG_M2).map(i => cs[i]));
      } catch (err) { fail(String(err && err.message || err)); } };
    // one stage-1 pass's ranking (v247: a function, run once per pass): each effect's top K1 of all 2^32, the joint items (A's with B's
    // best initial rays over the offsets, B's with A's), the best M2 by the joint score, then the aura profile's own picks per effect
    const rank = async (hs, K1, M2, ownA, ownB, tag, held, altR) => {
      // v136 (console 17:10: a 233 ms stall here, 3.3 s after the burst, hid Lakilester's Strategies box (up ~150 ms): the Do Nothing
      // confirm was never read, no Phase 1 plan): the page's part of the end of stage 1 runs in slices, the page draws between them
      const yieldP = chgYieldP;
      // v236 (console logs: a ~200 ms stall after every read's maps, the v235 FB2 list is 196608 long): stage 1's lists and the
      // joint items are typed arrays (one small JS array per candidate before), same order and ties as the old stable sorts
      const lists = [];
      for (const e of [0, 1]) { lists.push(await chgTopK(hs.map(h => h.out[altR ? e + 4 : held ? e + 2 : e]), K1, yieldP)); await yieldP(); }
      const nA = lists[0].n, nO = P.offs.length, oMin = Math.min(...P.offs), oMax = Math.max(...P.offs), nI = nA + lists[1].n * nO;
      const IE = new Uint8Array(nI), IS1 = new Uint32Array(nI), IS0 = new Uint32Array(nI), ISC = new Float32Array(nI), IJ = new Float32Array(nI), IV = new Float32Array(nI).fill(NaN);
      for (let i = 0; i < nA; i++) { IS1[i] = lists[0].d[i]; IS0[i] = chgBack(lists[0].d[i], 1); ISC[i] = lists[0].s[i]; }
      // (B's candidates: the seed P.offs + 1 steps back, stepped back once per offset instead of from B each time)
      { let tY = performance.now(), j = nA; const L = lists[1];
        for (let i = 0; i < L.n; i++) { const sb = L.d[i]; let x = chgBack(sb, oMin + 1); for (let o = oMin; o <= oMax; o++) { if (P.offs.includes(o)) { IE[j] = 1; IS1[j] = sb; IS0[j] = x; ISC[j] = L.s[i]; j++; } x = Math.imul((x - 1) >>> 0, CHG_INVN) >>> 0; } if (performance.now() - tY > 25) { await yieldP(); tY = performance.now(); } } }
      await yieldP();
      const per = Math.ceil(nI / W.length), parts = [];
      for (let k = 0; k < W.length; k++) { const o0 = k * per, o1 = Math.min(nI, o0 + per); if (o1 <= o0) continue;
        parts.push(call(W[k], { type: 'joint', e: IE.slice(o0, o1), s0: IS0.slice(o0, o1), sc: ISC.slice(o0, o1), offs: P.offs, held: !!held, alt: !!altR }, 'joint').then(r => { IJ.set(r.sc, o0); for (let i = 0; i < r.sc.length; i++) if (IE[o0 + i] === 0 && r.vb[i] != null) IV[o0 + i] = r.vb[i]; })); }
      await Promise.all(parts); await yieldP();
      // the best few thousand by a typed-array threshold, then sorted
      let pool; if (nI > 20000) { const v = IJ.slice().sort(), thr = v[v.length - 8000]; pool = []; for (let i = 0; i < nI; i++) if (IJ[i] >= thr) pool.push(i); await yieldP(); } else pool = Array.from({ length: nI }, (_, i) => i);
      pool.sort((a, b) => IJ[b] - IJ[a]); const seen = new Set(), top = [];
      const topV = [], vOf = i => (Number.isNaN(IV[i]) ? null : IV[i] - 24);
      for (const i of pool) { if (seen.has(IS0[i])) continue; seen.add(IS0[i]); top.push(IS0[i]); topV.push(vOf(i)); if (top.length >= M2) break; }
      // v116 (console 484e3220, Final Bowser T1 after a real Phase 1): the true seed's A rays ranked 10th of stage 1 (943) but B's
      // were faint (380), so its joint score ranked 479th and the 300 sent on missed it. The aura profile also sends each
      // effect's best CHG_M2_OWN of stage 1 by its own score (A: with B's best offset; B: its best offset), stage 2 decides.
      const own = [], ownV = [];
      if (P.aura) { const n0 = IE.indexOf(1), nAi = n0 < 0 ? nI : n0;
        const add = i => { if (seen.has(IS0[i])) return; seen.add(IS0[i]); own.push(IS0[i]); ownV.push(vOf(i)); };
        for (let i = 0; i < Math.min(nAi, ownA); i++) add(i);
        for (let i = nAi, k = 0; i < nI && k < ownB; k++) { let bi = i, j = i; for (; j < nI && IS1[j] === IS1[i]; j++) if (IJ[j] > IJ[bi]) bi = j; add(bi); i = j; } }
      if (window.__chgTrue != null) { const T0 = window.__chgTrue >>> 0, first = f => { for (let i = 0; i < nI; i++) if (f(i)) return i; return -1; };     // (diagnostic: where a known seed stands at each stage)
        let rA = -1; for (let i = 0; i < nA; i++) if (IS0[i] === T0) { rA = i; break; }
        const iT = first(i => IS0[i] === T0);
        stats[tag] = { A: rA, nA, B: first(i => IE[i] === 1 && IS0[i] === T0), items: iT, nItems: nI,
          pool: pool.findIndex(i => IS0[i] === T0), nPool: pool.length, top: top.indexOf(T0), own: own.indexOf(T0), nTop: top.length + own.length, sc: iT >= 0 ? IJ[iT] : undefined }; }
      return { top, topV, own, ownV, lists };
    };
    const finish = async () => {
      if (finishing) return; finishing = true; times.stage1 = Math.round(performance.now() - tS);
      const t2 = performance.now();
      const hs = await Promise.all(W.map(w => call(w, { type: 'heaps', h2: fuse, alt: !!alt }, 'heaps'))); hsKeep = hs;
      const K1 = P.bolts ? chgKfb2() : opts.holdOnly ? CHG_K_HOLD : opts.wide ? CHG_K_WIDE : P.k || CHG_K;
      const R1 = await rank(hs, K1, opts.wide ? CHG_M2_WIDE : P.bolts ? chgM2fb2() : P.m2 || CHG_M2, opts.holdOnly ? CHG_HOLD_OWN_A : window.__chgOwnA != null ? window.__chgOwnA : CHG_M2_OWN_A, opts.holdOnly ? 0 : CHG_M2_OWN, 'truth');     // (__chgOwnA: tests)
      times.joint = Math.round(performance.now() - t2);
      // v247: the aura profile's second pass, on stage-1 tables that score the frames where the game holds A's master alpha (kernel.c
      // setHold, CHG_FB1_HOLD): the same maps, CHG_K_HOLD per effect, its joint best and A's own picks. On a re-read only (opts.hold,
      // chgRetry), and only when the first pass's stage 2 does not lock (stage2 below): a read that locked without it keeps its time (24 of
      // 134 sampled fb1 reads lock on the first shifted re-read's first pass; run on the first read too, it put them 2.5 s later)
      const hold = fuse ? chgHoldW(P) : !opts.hold || opts.holdOnly ? 0 : chgHoldW(P);
      holdMore = hold > 0 ? async seen0 => { const t5 = performance.now(); let R2;
        // v248: the held tables were scored in stage 1's own scan (fuse, kernel.c setHold2): their heaps are ranked here, no second scan
        if (fuse) R2 = await rank(hs, CHG_K_HOLD, CHG_M2, CHG_HOLD_OWN_A, 0, 'truth2', true); else {
        const rd = await Promise.all(W.map(w => call(w, { type: 'rehold', hold, N: opts.N || CHG_N, ND: CHG_ND, K: CHG_K_HOLD }, 'ready')));
        const ub2 = rd[0].ub, order = []; for (const e2 of P.effects) for (let b = 0; b <= 360; b++) order.push({ e: e2, b, u: ub2[e2][b] });
        order.sort((x, y) => y.u - x.u); const L2 = W.map(() => []); order.forEach((q, i) => L2[i % W.length].push([q.e, q.b]));
        await Promise.all(W.map((w, k) => call(w, { type: 'tasks', list: L2[k] }, 'done')));
        const hs2 = await Promise.all(W.map(w => call(w, { type: 'heaps' }, 'heaps')));
        R2 = await rank(hs2, CHG_K_HOLD, CHG_M2, CHG_HOLD_OWN_A, 0, 'truth2'); }     // (no B picks: B's rays were never what a held pass found)
        const t2l = [], v2 = []; let n2 = 0; const put = (L, V, own) => L.forEach((x, i) => { if (seen0.has(x)) return; seen0.add(x); t2l.push(x); v2.push(V[i]); if (own) n2++; });
        put(R2.top, R2.topV, false); put(R2.own, R2.ownV, true); t2l.own = n2; t2l.v = v2; times.hold = Math.round(performance.now() - t5); return t2l; } : null;
      const top = R1.top.concat(R1.own), topV = R1.topV.concat(R1.ownV);
      stats.own = R1.own.length;
      top.own = R1.own.length;     // v239: the per-effect picks sit at the end (fb1Stage2 scores them in its first batch)
      top.v = topV;      // the aura profile: B's offset the joint stage found best for each (fb1Stage2 scores v +-1 around it)
      stage2(top, R1.lists);
    };
    const call = (w, msg, type) => new Promise(r => { w.onmessage = e => { if (e.data.type === type) r(e.data); else if (e.data.type === 'error') fail(e.data.msg); }; w.postMessage(msg); });
    const callS = (w, msg, type) => new Promise(r => { w.onmessage = e => { if (e.data.type === type) r(e.data); else if (e.data.type === 'error') fail(e.data.msg); }; chgPostSpaced(w, msg); });     // v327: the maps, one worker a task
    const stage2 = async (top, lists) => {
      try {
      // stage 1 per effect: the best base score and the K-th (a no-lock with a clear stage-1 best for one effect read its
      // rays right and missed on the other effect or the draws between; both at the noise level: the rays were misread)
      const s1 = lists ? lists.map(l => (l.n ? [Math.round(l.s[0]), Math.round(l.s[l.n - 1])] : null)) : null;
      if (opts.full) { const tw = performance.now(), M = await opts.full; times.waitMaps = Math.round(performance.now() - tw); await Promise.all(W.map(w => callS(w, { type: 'maps', S: M.S, C: M.C, N: CHG_N }, 'mapsok'))); }   // stage 2 needs all 48 frames
      const t3 = performance.now();
      const per2 = Math.ceil(top.length / W.length), qs = [];
      if (P.aura) { const nar = !!opts.cands && !opts.stream; let r = await fb1Stage2(W, call, top, times, t3, nar, !!holdMore);     // v248: with a held pass to come, the fit waits for the winner
        // v247: no lock on the first pass: the held pass's new candidates, scored alone, then both passes' bests as one list
        if (holdMore && !chgLockOk(r, true)) { const t5h = performance.now(), t2l = await holdMore(new Set(top)), T2 = {};
          if (t2l.length) { const r2 = await fb1Stage2(W, call, t2l, T2, performance.now(), false, true); times.stage2b = T2.stage2; times.n2 = t2l.length; times.holdMs = Math.round(performance.now() - t5h);
            const all = r.top.concat(r2.top).sort((x, y) => y.sc - x.sc); r = Object.assign({}, all[0] === r2.top[0] ? r2 : r, { top: all.slice(0, 5) }); r.fb1 = Object.assign({}, r.fb1, { times }); if (all[0] === r2.top[0]) times.holdBest = true; } }
        if (holdMore) { r.fb1 = Object.assign({}, r.fb1, { times }); r.fb1.hyps = r.top[0] ? await fb1Hyps(W, call, r.top[0], times, nar) : null; }     // v248: the winner's fit
        // v274: no lock as placed: the second placement's own best from the same scan (heaps 4 / 5), scored on its maps
        if (alt && hsKeep && !chgLockOk(r, true)) { const tA = performance.now(); await Promise.all(W.map(w => call(w, { type: 'mapsel', k: 1 }, 'mapselok')));
          const RA = await rank(hsKeep, P.k || CHG_K, P.m2 || CHG_M2, window.__chgOwnA != null ? window.__chgOwnA : CHG_M2_OWN_A, CHG_M2_OWN, 'truthA', false, true), tJ = performance.now();
          const topA = RA.top.concat(RA.own); topA.own = RA.own.length; topA.v = RA.topV.concat(RA.ownV); const TA = {};
          let rA = await fb1Stage2(W, call, topA, TA, performance.now(), false, true); times.alt = { sh: alt.sh, joint: Math.round(tJ - tA), stage2: TA.stage2 };
          if (chgLockOk(rA, true)) { rA.fb1 = Object.assign({}, rA.fb1, { times }); rA.fb1.hyps = rA.top[0] ? await fb1Hyps(W, call, rA.top[0], times, nar) : null; rA.altShift = alt.sh; r = rA; times.altLocked = true; }
          else if (r.top && rA.top && rA.top[0] && (!r.top[0] || rA.top[0].sc > r.top[0].sc)) times.altBest = +(rA.top[0].sc || 0).toFixed(0);
          times.altMs = Math.round(performance.now() - tA); }
        W.forEach(w => w.terminate()); CHG.workers = null; resolve(Object.assign(r, { stats, workers: W.length, thr: gthr.slice(), s1 })); return; }
      // Lakilester's flowers (P.flowers, high_caps/hc_lkcharge.js): the background flowers draw 4 per spawn during the rays (kernel.c lkfull): every candidate's
      // bound, then the full scores in decreasing bound order until the next bound is under 1/CHG_RATIO of the best (as FB2's)
      if (P.flowers) {
        const f1 = P.f1 ? P.f1() : [0, 39], split = async (list, type) => { const ps = []; for (let k = 0; k < W.length; k++) { const sd = list.filter((x, i) => i % W.length === k); if (sd.length) ps.push(call(W[k], { type, seeds: sd, f1 }, type).then(r => r.out.map((o, i) => Object.assign({ seed: sd[i] }, o)))); } return [].concat(...(await Promise.all(ps))); };
        const ubs = (await split(top, 'lkub')).sort((a, b) => b.ub - a.ub), all = []; let best = -1e30, i0 = 0;
        while (i0 < ubs.length && ubs[i0].ub > best / CHG_RATIO) { const batch = ubs.slice(i0, i0 + W.length).filter(o => o.ub > best / CHG_RATIO); i0 += W.length;
          for (const o of await split(batch.map(o => o.seed), 'lk')) { all.push(o); best = Math.max(best, o.sc); } }
        all.sort((a, b) => b.sc - a.sc); times.stage2 = Math.round(performance.now() - t3); const t4 = performance.now();
        const hy = all[0] ? await call(W[0], { type: 'lkhyps', s0: all[0].seed, tol: CHG_QTOL, f1 }, 'lkhyps') : null; times.hyps = Math.round(performance.now() - t4);
        W.forEach(w => w.terminate()); CHG.workers = null;
        resolve({ top: all.slice(0, 5), stats, workers: W.length, thr: gthr.slice(), s1, lk: { hyps: hy, times, scored: all.length, cands: top.length } });
        return;
      }
      if (!P.bolts) {
        for (let k = 0; k < W.length; k++) { const sd = top.slice(k * per2, (k + 1) * per2); qs.push(call(W[k], { type: 'q', seeds: sd }, 'q').then(r => r.out.map((q, i) => ({ seed: sd[i], q })))); }
        const all = [].concat(...(await Promise.all(qs))).map(o => { let b = 0; for (let q = 1; q < 48; q++) if (o.q[q] > o.q[b]) b = q; return { seed: o.seed, q: b, sc: o.q[b], qs: o.q }; }).sort((a, b) => b.sc - a.sc);
        W.forEach(w => w.terminate()); CHG.workers = null;
        resolve({ top: all.slice(0, 5), stats, workers: W.length, thr: gthr.slice(), s1 });
        return;
      }
      // FB2: every lightning pattern x q per candidate; candidates are dealt round-robin so each worker starts on the
      // best joint ones (a candidate whose best case cannot reach 1/CHG_RATIO of its worker's best so far is skipped)
      // every candidate's upper bound (any pattern, the best insertion count on every frame), then the full scores in
      // decreasing bound order until the next bound is below 1/CHG_RATIO of the best score (the rest stay -1e30)
      const split = async (list, type, extra) => { const ps = []; for (let k = 0; k < W.length; k++) { const sd = list.filter((x, i) => i % W.length === k); if (sd.length) ps.push(call(W[k], Object.assign({ type, seeds: sd }, extra), type).then(r => r.out.map((o, i) => Object.assign({ seed: sd[i] }, o)))); } return [].concat(...(await Promise.all(ps))); };
      const ubs = (await split(top, 'ub2')).sort((a, b) => b.ub - a.ub), all = [];
      let best = -1e30, i0 = 0;
      const cap2 = opts.cands ? 160 : 1e9;      // the narrowed T6 search: its best bounds only (a wrong carry must not delay the full search)
      while (i0 < ubs.length && i0 < cap2 && ubs[i0].ub > best / CHG_RATIO) { const batch = ubs.slice(i0, i0 + W.length).filter(o => o.ub > best / CHG_RATIO); i0 += W.length;
        for (const o of await split(batch.map(o => o.seed), 'q2', { thr: -1e30 })) { all.push(o); best = Math.max(best, o.sc); } }
      for (const o of ubs.slice(i0)) if (!all.some(x => x.seed === o.seed)) all.push({ seed: o.seed, sc: -1e30, p: 0, q: 0 });
      all.sort((a, b) => b.sc - a.sc);
      times.stage2 = Math.round(performance.now() - t3); const t4 = performance.now();
      const top1 = all[0], hy = top1 && top1.sc > -1e29 ? await call(W[0], { type: 'hyps', s0: top1.seed, tol: FB2_TOL }, 'hyps') : null;
      times.hyps = Math.round(performance.now() - t4);
      W.forEach(w => w.terminate()); CHG.workers = null;
      resolve({ top: all.slice(0, opts.cands ? 40 : 5), stats, workers: W.length, thr: gthr.slice(), s1, fb2: { hyps: hy, times, scored: all.filter(x => x.sc > -1e29).length } });
      } catch (err) { fail(String(err && err.message || err)); }
    };
    // v332 (09:06: a 171 ms task right after chargeMaps): the workers made one a task (chgYield between; a reset or a failure meanwhile stops
    // it), each handed its maps as before. window.__chgWorkersSync: all in one task (v331)
    const mkW = k => {
      const w = new Worker(url); W.push(w);
      w.onerror = e => fail('worker: ' + (e.message || 'error'));
      w.onmessage = e => {
        const m = e.data;
        if (m.type === 'error') return fail(m.msg);
        if (m.type === 'ready') {
          if (opts.cands) { if (++ready === nw) { times.narrow = opts.cands.length; finishN(); } return; }
          if (!ub) { ub = m.ub; const order = []; for (const e2 of P.effects) for (let b = 0; b <= 360; b++) order.push({ e: e2, b, u: ub[e2][b], h: fuse && e2 === 0 ? ub[2][b] : -1e30, a: alt && (e2 === 0 || CHG_ALT_B) ? ub[e2 + 4][b] : -1e30 });
            order.sort((a, b) => b.u - a.u);
            if (fuse || alt) { const rkOf = key => { const r = order.map((o, i) => [i, o[key]]).sort((x, y) => y[1] - x[1]), rk = new Int32Array(order.length).fill(1 << 30); r.forEach(([i, v], k) => { if (v > -1e29) rk[i] = k; }); return rk; };
              const rk = fuse ? rkOf('h') : null, ra = alt ? rkOf('a') : null, m = i => Math.min(i, rk ? rk[i] : i, ra ? ra[i] : i);
              const ix = order.map((o, i) => i).sort((x, y) => m(x) - m(y) || x - y); const o2 = ix.map(i => order[i]); order.length = 0; order.push(...o2); }     // v248: the better of the two bound ranks first (v274: of the three, with the second placement's)
            for (const o of order) queue.push({ e: o.e, b: o.b }); }
          if (++ready === nw) deal();
        } else if (m.type === 'done') { busy--; stats.tasks += m.n; stats.skipped += m.skipped; gthr[0] = Math.max(gthr[0], m.thr[0]); gthr[1] = Math.max(gthr[1], m.thr[1]); if (!busy) finish(); }
      };
      chgPostSpaced(w, { type: 'init', mod, S: maps.S, C: maps.C, S2: alt ? alt.S : undefined, C2: alt ? alt.C : undefined, KA: window.__chgKA || CHG_K_ALT, altB: CHG_ALT_B, N: opts.N || CHG_N, ND: CHG_ND, K: P.bolts ? chgKfb2() : opts.holdOnly ? CHG_K_HOLD : opts.wide ? CHG_K_WIDE : P.k || CHG_K, hold: opts.holdOnly ? chgHoldW(P) : 0, hold2: fuse ? chgHoldW(P) : 0, K2: CHG_K_HOLD, pat: P.bolts || P.aura ? fb2Patterns(P.bolts ? 5 : 10).bytes : null });     /* v179: T6 / backup T7 on the mod-5 pairs (fb2Lock) */
    };
    if (window.__chgWorkersSync) for (let k = 0; k < nw; k++) mkW(k);
    else { let k = 0; const r0 = CHG_RESETS; const nx = () => { if (dead) return; if (CHG_RESETS !== r0) { W.forEach(w => w.terminate()); return; } mkW(k++); if (k < nw) chgYield(nx); }; nx(); }
  });
}
/* A real Charge (Mario seen) with no clear seed: the placement of the pictures on game frames is the likely culprit. The
 * N64 sometimes runs a game frame with no picture of its own (or shows one twice) inside the rays; the brightness
 * places that well on most Charges (clip 2026-11-03_20-54-59: 7.2k with the skip where the brightness puts it, 6.0k with
 * one picture per game frame), but where the curve is flat (frames 9-17) it can put the skip a few frames off, and
 * then every later frame is off by one: best 1.6-2.0k at 1.0x, exactly the live session's 5 no-locks of 11 (Mario 0.99,
 * 45-48 frames, clean capture). Retry with the next-best placement: the assignments around each skip of the last one
 * are banned (the skip moves or goes), at most CHG_ALTS times (a search is 1.2-3.5 s live; Time Out's target screen comes
 * ~12 s after the rays). */
/* v70: up to 4 alternatives while there is time (a lock up to ~9 s after the rays still reaches Time Out: the Spiny Flip
 * confirm is held, CHG.spiny, and the turn-2 menu prunes). A placement with no skip in the rays gets alternatives too:
 * one picture per game frame is the commonest placement, and a game frame with no picture of its own in the flat part
 * of the burst (frames 9-17) leaves it with no skip to move. Those alternatives force a skip at frame 13, then 9, then
 * 17 (the identity assignment of that frame's picture banned). */
/* v77: no fixed count of alternatives: the re-read keeps trying placements until one locks or a lock would come too late
 * for the press it is for (chgLockBy: CHG_PRESS minus the beep lead), each in a task of its own. CHG_PRESS, ms after the
 * rays: the latest press the lock serves. hw: Time Out's target screen shows 11.8-12.6 s after the rays on every clip,
 * and the press is the lead plus at most the max extra wait after it; dup / jr / fb1: the v76 retry limits (6 / 9 / 12 s
 * to start one) plus a search and the default lead. */
const CHG_FORCE = [13, 9, 17, 21, 11, 15, 7, 19, 23, 25, 5, 27, 29, 31, 33, 35], CHG_ALT_MAX = 40, CHG_FB1_LATE = 16000;
// v213 (console 2026-12-01 16:06, Normal Boots Hallway T1: no lock, best 1.02x; the page's re-reads never ran: nbhw had no entry here,
// so its lock-by was 0 ms; replayed, the first re-read locks at 3.92x): nbhw as Jr. Troopa (Super Charge, then Goombario's turn)
const CHG_PRESS = { hw: () => 11800 + 1000 * (num('lead') + num('zwwin')), dup: () => 9000, jr: () => 12000, nbhw: () => 12000, fb1: () => 15000,
  // v213 (console 16:17, Normal Boots Goombario Final Bowser T4: no lock, no re-read: fb2 had no entry; replayed, it locks at 3.47x):
  // the Goombario turns' press (his Charge confirm or his box A) comes as late as Jr. Troopa's; Ultra Boots T6 keeps none
  fb2: () => (typeof fb2Nbg === 'function' && fb2Nbg() ? 12000 : 0) };
/* the shift retries in the order the trigger level suggests: a level under a cut by < 1.5 may be the next frame (shift -1:
 * every picture one frame later), over a cut by < 1.5 the frame before (+1) */
function chgShiftOrder(SA, T) {
  if (!SA || !T || T.d0 == null || !T.cut) return SA;
  let best = null; for (const c of T.cut) { const d = T.d0 - c; if (Math.abs(d) < 1.5 && (best == null || Math.abs(d) < Math.abs(best))) best = d; }
  if (best == null) return SA;
  const first = best < 0 ? -1 : 1; return SA.includes(first) ? [first].concat(SA.filter(x => x !== first)) : SA;
}
async function chgRetry() {
  try {
    if (CHG.state !== 'nolock' || !CHG.F0) return;      // reset (or a new Charge) since the no-lock
    const t1 = performance.now(); CHG.frames = CHG.F0; const nx = chgNextG(); CHG.frames = [];
    if (!nx) { chgRetryStop('no other placement'); return; }
    const G = nx.G; CHG.alt++; CHG.attShift = nx.info.shift || 0;
    // v236: the retry's maps in slices too (a ~190 ms stall at every chargeRetry); a reset or new Charge meanwhile ends the retry
    const F0 = CHG.F0; CHG.state = 'search'; const maps = await chgMapsA(G, CHG.cen, CHG_N); if (CHG.F0 !== F0 || CHG.state !== 'search') return;
    CHG.G = G; CHG.tSearch = performance.now(); chgShow();
    const nf = G.slice(0, CHG_N).filter(Boolean).length;
    if (!CHG.replay) slog('chargeRetry', Object.assign({ alt: CHG.alt }, nx.info, { frames: nf, mapsMs: Math.round(CHG.tSearch - t1), atMs: Math.round(t1 - CHG.tEnd), lockByMs: Math.round(chgLockBy(chgP())) }));
    // v89: Final Bowser's whole-Charge shifts search stage 1 4x wider (the initial rays of a read one frame off rank 20k-60k)
    const wide = !!(chgP().shiftWide && nx.info.shift); if (wide) CHG.info.wide = true;
    // v202: a re-read of a Charge with a previous fight's waypoint searches its window on the new placement first
    let res = CHG.gapW && typeof gapfTryM === 'function' ? await gapfTryM(maps, CHG.gapW, CHG.gapW.kind === 'jh') : null; if (CHG.state !== 'search' || CHG.G !== G) return;
    if (!res) res = await chgSearch(maps, nx.info.hold0 ? { holdOnly: true } : Object.assign({ hold: true }, wide ? { wide: true } : null)); if (CHG.state !== 'search' || CHG.G !== G) return;   // reset meanwhile (v247: hold: the held stage-1 pass if this one does not lock; hold0: that pass alone)
    CHG.res = res; CHG.tLock = performance.now(); CHG.attMs = CHG.tLock - t1;
    Object.assign(CHG.info, { alt: CHG.alt, shift: CHG.attShift, searchMs: Math.round(CHG.tLock - CHG.tSearch), lockAfterRaysMs: Math.round(CHG.tLock - CHG.tEnd), frames: nf });
    chgDecide();
  } catch (e) { if (CHG.replay) { CHG.state = 'failed'; CHG.F0 = null; chgReplayDone({ state: 'error', msg: 'retry: ' + String(e && e.message || e) }); return; } slog('chargeError', { msg: 'retry: ' + String(e && e.message || e) }); CHG.state = 'failed'; CHG.why = 'error: ' + (e && e.message || e); chgShow(); if (CHG.rec) chgRecEnd('error'); }
}
/* v77: the placements a re-read tries, in order, each one new (a placement already searched is skipped at no cost):
 * the profile's shift alternatives (fb1: every picture one frame earlier / later), the skips of the last placement banned
 * (the skip moves or goes), then a skip forced at each frame of CHG_FORCE in turn (the flat part of the burst first),
 * then every picture one frame earlier / later for the other profiles. null: none left. */
function chgGKey(G) { return G.map(f => (f ? Math.round(f.t * 10) : '-')).join(','); }
function chgNextG() {
  // v213: a first search that began on the early maps (pictures still coming) is re-read once on the same placement with every picture
  if (CHG.early && CHG.early.give && CHG.earlyRedo !== CHG.trig) { CHG.earlyRedo = CHG.trig; return { G: chgGameFrames(null), info: { full: true } }; }
  const SA = chgShiftOrder(chgP().shiftAlts, CHG.trig), GS = [-1, 1], CA = chgP().cenAlts;
  // v88: the centre half a world unit to either side first (the same placement), then back to the measured centre
  // v245 (console 12-05 10:26 T1: no lock; replayed, the centre +0.5 locks the true seed, the 4th re-read, after the 13.5 s limit): with
  // shiftWide the first shift (35 T1 re-reads locked on it, none on the second) comes first, then the centre to either side (+0.5 first)
  // at the unshifted frames, then the other shift
  // v247 (6b0ea0f2 T1: the true seed found only by the held stage-1 pass on the first read's own placement and centre): after the first
  // shift, that placement once more with the held pass alone (the first read ran the plain pass on it)
  if (chgHoldW(chgP()) > 0 && !chgHoldFuse() && SA && CHG.sweep >= 1 && CHG.cen0 && CHG.trig && !CHG.trig.hold0) { CHG.trig.hold0 = true; if (CHG.shNet) { CHG.trig.t -= CHG.shNet * FRAME; CHG.trig.n += CHG.shNet; CHG.shNet = 0; } CHG.cen = CHG.cen0; return { G: chgGameFrames(null), info: { hold0: true } }; }
  if (CA && CHG.cen0 && (CHG.cenAlt || 0) < CA.length && !(chgP().shiftWide && SA && CHG.sweep < Math.min(1, SA.length))) { if (CHG.shNet) { CHG.trig.t -= CHG.shNet * FRAME; CHG.trig.n += CHG.shNet; CHG.shNet = 0; } const [dx, dy] = CA[CHG.cenAlt++], c = CHG.cen0; CHG.cen = [c[0] + dx, c[1] + dy, c[2]]; return { G: chgGameFrames(null), info: { cen: [dx, dy] } }; }
  if (CHG.cen0) CHG.cen = CHG.cen0;
  for (let guard = 0; guard < 200; guard++) {
    let G, info;
    if (SA && CHG.sweep < SA.length) {
      const sh = SA[CHG.sweep++]; if (typeof fbShiftG !== 'function') continue;
      const G0 = chgGameFrames(null); CHG.trig.t += sh * FRAME; CHG.trig.n -= sh; CHG.shNet = (CHG.shNet || 0) + sh; G = fbShiftG(G0, sh); info = { shift: sh };
    } else {
      const path0 = (CHG.skips || []).slice(), n0 = CHG.ban.size;
      for (const k of path0) for (let d = 0; d <= 2; d++) CHG.ban.add(k + d * 65);   // the skip's picture and the next two, at their frames
      if (path0.length && CHG.ban.size > n0) { G = chgGameFrames(CHG.ban); info = { banned: CHG.ban.size, skips: path0.map(k => k & 63) }; }
      else if (CHG.forced < CHG_FORCE.length) { const m = CHG_FORCE[CHG.forced++]; CHG.ban.add((m - 3) * 64 + m); G = chgGameFrames(CHG.ban); info = { banned: CHG.ban.size, forced: m }; }
      else if (!SA && (CHG.gshift || 0) < GS.length && typeof fbShiftG === 'function') { const sh = GS[CHG.gshift++]; const G0 = chgGameFrames(null); CHG.trig.t += sh * FRAME; CHG.trig.n -= sh; G = fbShiftG(G0, sh); info = { shift: sh }; }
      else return null;
    }
    const key = chgGKey(G); if (CHG.seenG.has(key)) continue;
    CHG.seenG.add(key); return { G, info };
  }
  return null;
}
/* ms after the rays: the last moment a lock still leaves the beep lead before the press it is for (CHG_PRESS) */
function chgLockBy(P) { const f = CHG_PRESS[P.id]; return f ? f() - (earliestPress(0) - 0) : 0; }
/* another placement only while its search (as long as the last one took) ends before chgLockBy; replays: no clock */
function chgRetryTime() {
  if (CHG.replay && !CHG.replay.clock) return CHG.alt < (CHG.replay.maxAlts != null ? CHG.replay.maxAlts : CHG_ALT_MAX);
  // v123 (console 09:14, Final Bowser T1: a 7.3 s stream search failed, the attempt took 9.3 s and the re-read was judged too slow;
  // replayed, the first re-read locks): a re-read runs no stream search, so its time is the attempt's without it
  const est = Math.max(1200, (CHG.attMs || 2500) - (CHG.alt === 0 ? CHG.attStreamMs || 0 : 0));
  // v245: Final Bowser T1 once Cloud Nine is confirmed: a late lock still carries into T2 (fb14LateConfirm), so the re-reads go on to
  // CHG_FB1_LATE ms after the rays (T2's bar hides 18.5-19 s after T1's trigger; a search running then would not see it)
  const T1late = chgP().id === 'fb1' && typeof FB14 !== 'undefined' && FB14.pT && FB14.pT[1] != null && !(FB14.M && FB14.M[2] != null) && !FB14.on;
  return CHG.alt < CHG_ALT_MAX && performance.now() - CHG.tEnd + est <= (T1late ? Math.max(chgLockBy(chgP()), CHG_FB1_LATE) : chgLockBy(chgP()));
}
/* v118: a Final Bowser read that ends with no lock leaves its best placement's seed as a weak stream (fb14_live.js) */
function chgWeakEnd() { const W = CHG.weakBest; if (!W) return; if (CHG.info) CHG.info.weak = W; if (!CHG.replay && typeof fbWeakNote === 'function') fbWeakNote(W); }
function chgRetryStop(why) {
  if (!CHG.replay) slog('chargeRetryStop', { why, alt: CHG.alt, atMs: Math.round(performance.now() - CHG.tEnd), lockByMs: Math.round(chgLockBy(chgP())), lastMs: Math.round(CHG.attMs || 0) });
  CHG.F0 = null; if (CHG.state === 'search') CHG.state = 'nolock'; chgShow();
  chgWeakEnd();
  if (CHG.replay) chgReplayDone({ state: 'nolock', stop: why }); else { chgRecEnd('nolock'); if (typeof fbp1Done === 'function') fbp1Done('nolock'); }
}
/* lock: the best seed's score must be clearly above the rest (true seeds 2900-8300 at 2.1-5.4x the runner-up on the
 * route clips, live under load included; no-lock bests 750-1500 at 1.0-1.2x) */
const CHG_MIN = 2000, CHG_RATIO = 1.8, CHG_LONE_FB1 = 4500;
const chgMinOf = () => (CHG.prof && CHG.prof.min) || CHG_MIN;     // (the Lakilester profile, high_caps/hc_lkcharge.js: its dim burst over a bright arena scores lower)
/* v246 (the same 8 T1 reads: two had their true seed best at 4194 / 4743, 1.76x a runner-up at the noise level, on every re-read): a
 * Final Bowser phase 2 full search whose best clears CHG_FB1_STRONG locks at CHG_FB1_STRONG_Q. Over the 404 kept fb1 reads no wrong
 * seed's best reached 3600 (the noise's best 3546 at 1.02x), and the 25 bests of 4000+ under 1.8x were each that read's true seed */
const CHG_FB1_STRONG = 4000, CHG_FB1_STRONG_Q = 1.5;
const chgFb1Strong = (r, a, b) => !!(r && r.fb1 && a && b && chgP() && chgP().id === 'fb1' && !window.__noFb1Strong && a.sc >= CHG_FB1_STRONG && a.sc / b.sc >= CHG_FB1_STRONG_Q);     // (__noFb1Strong: tests)
/* v115 (the runner's Duplighosts T1 no-locks of 11-17, both on the best seed in every placement): the runner-up was the
 * best seed one RNG step back (2aa59bf8 6387 / e25f4a2b 3680 = 1.74x; the next other seed 2150, 2.97x). A seed on the
 * best one's own stream (48 steps either way, as the Final Bowser reads already count it) is the same answer read one
 * draw off, not a rival: the ratio is taken against the best seed off that stream, and the best must still beat its
 * stream neighbour by CHG_NEAR_RATIO. */
const CHG_NEAR_RATIO = 1.4;
/* v246 (the T1 reads that did not lock: seeds 49-62 steps after the true one score 2000-3600, a runner-up just past the 48 steps: ee4290fe's
 * true seed at 1.59x on it): the stream is CHG_NEAR_STEPS either way, and a Final Bowser phase 2 full search (fb1, which took its plain
 * runner-up T[1]) takes its runner-up off the best one's stream too (chgFb1Rival). Either can only raise a best's ratio */
const CHG_NEAR_STEPS = 64;
function chgFb1Rival(T) { if (window.__noFb1Rival) return T[1] || { sc: 1 }; const N = chgNearSet(T[0].seed); return T.slice(1).find(x => !N.has(x.seed >>> 0)) || { sc: 1 }; }     // (__noFb1Rival: tests)
function chgNearSet(a) { const S = new Set(), n = window.__chgNear != null ? window.__chgNear : CHG_NEAR_STEPS; let x = a >>> 0, y = a >>> 0; for (let k = 0; k <= n; k++) { S.add(x); S.add(y); x = chgFwd(x, 1); y = chgBack(y, 1); } return S; }     // (__chgNear: tests)
function chgRunnerUp(T) {
  const a = T[0]; if (!a) return { sc: 1 };
  const N0 = chgNearSet(a.seed), nb = T.slice(1).find(x => N0.has(x.seed >>> 0)), b = T.slice(1).find(x => !N0.has(x.seed >>> 0)) || { sc: 1 };
  if (nb && a.sc / nb.sc < CHG_NEAR_RATIO) return nb;
  return nb && b.sc < nb.sc ? Object.assign({ near: true }, b) : b;
}
/* would chgDecide lock on this result (v114: the backup T7's fb1 assist; fb1: its own result, with no FB2 skipping) */
function chgLockOk(r, plain) {
  const T = r && r.top, a = T && T[0]; if (!a) return false;
  const b = !plain && r.fb2 ? (T.slice(1).find(x => x.sc > -1e29) || { sc: a.sc / (CHG_RATIO * 1.0001) }) : plain ? (r.fb1 ? chgFb1Rival(T) : (T[1] || { sc: 1 })) : chgRunnerUp(T);
  return !!r.stream || (a.sc >= chgMinOf() && a.sc / b.sc >= CHG_RATIO) || (plain && chgFb1Strong(r, a, b));
}
function chgDecide() {
  const T = CHG.res.top, a = T[0], fb2 = !!CHG.res.fb2;
  // FB2: candidates whose best case could not reach 1/CHG_RATIO of the best were skipped (score -1e30): below that ratio
  const b = fb2 ? (T.slice(1).find(x => x.sc > -1e29) || { sc: a ? a.sc / (CHG_RATIO * 1.0001) : 1, skipped: true }) : CHG.res.fb1 ? (a ? chgFb1Rival(T) : { sc: 1 }) : chgRunnerUp(T);
  CHG.info.best = a && { seed: (a.seed >>> 0).toString(16).padStart(8, '0'), q: a.q, score: Math.round(a.sc), ratio: +(a.sc / b.sc).toFixed(2) };
  if (CHG.res.s1) CHG.info.s1 = CHG.res.s1;
  if (CHG.res.stats && CHG.res.stats.truth) CHG.info.truth = CHG.res.stats.truth;     // (diagnostic: window.__chgTrue)
  if (CHG.res.fb1 && CHG.res.fb1.times) CHG.info.stage = CHG.res.fb1.times;
  const G = CHG.G; CHG.G = null;
  const strong = !CHG.res.stream && !!a && !(a.sc >= chgMinOf() && a.sc / b.sc >= CHG_RATIO) && chgFb1Strong(CHG.res, a, b);     // v246
  const locked = CHG.res.stream ? true : (!!a && a.sc >= chgMinOf() && a.sc / b.sc >= CHG_RATIO) || strong;   // v89: a stream lock passed its own threshold (chgSolve)
  if (strong) CHG.info.strong = true;
  if (CHG.res.stream) CHG.info.best.stream = CHG.res.stream;
  chgRecAttempt(G, locked);
  if (locked && typeof scLearnLock === 'function') try { scLearnLock(chgP() && chgP().id, CHG.placeD, !!(CHG.shNet || (CHG.ban && CHG.ban.size) || CHG.res.stream)); } catch (e) {}     // setup check: per-setup burst gain
  if (!locked) {
    // v118: the Final Bowser no-lock's best placement by ratio (fbWeakNote keeps it as a weak stream at the read's end)
    if (CHG.res.fb1 && chgP().id === 'fb1' && CHG.info.best && !CHG.res.stream && (!CHG.weakBest || CHG.info.best.ratio > CHG.weakBest.ratio)) CHG.weakBest = Object.assign({ alt: CHG.alt || 0 }, CHG.info.best);
    CHG.state = 'nolock'; CHG.why = a ? 'no clear seed (best ' + Math.round(a.sc) + ', ' + (a.sc / b.sc).toFixed(2) + 'x the next)' : 'no candidates';
    if (!CHG.replay) slog('chargeNoLock', CHG.info);
    if (fb2 && !CHG.replay && typeof gbChgProf === 'function' && gbChgProf() !== undefined && typeof gbChgNoLock === 'function') gbChgNoLock(CHG.why);     // v317
    if (chgP().id === 'huff' && !CHG.replay && typeof gbHuffNoLock === 'function') gbHuffNoLock(CHG.why);     // v328
    else if (fb2 && !CHG.replay && typeof fb2BoxPendFail === 'function') fb2BoxPendFail();     // v255: Goombario's confirm held for the lock goes on as a confirm
    if (!fb2 && (CHG.info.marioNcc >= CHG_NCC_MIN || chgP().id === 'huff') && CHG.F0 && !CHG.Gfix) {     // (v328: Huff has no Mario patch: its re-reads go on)
      if (chgRetryTime()) { CHG.why += '; re-reading (placement ' + (CHG.alt + 2) + ')'; chgShow(); chgYield(chgRetry); return; }   // a task of its own: the page stays responsive
      chgRetryStop('time'); return;
    }
    CHG.F0 = null; chgShow(); chgWeakEnd(); if (CHG.replay) chgReplayDone({ state: 'nolock' }); else { chgRecEnd('nolock'); if (typeof fbp1Done === 'function') fbp1Done('nolock'); } return;
  }
  CHG.F0 = null;
  if (typeof gapfNote === 'function' && a) gapfNote(chgP().id, a.seed, CHG.trig ? CHG.trig.t : performance.now(), CHG.gapW);     // v201: this fight's waypoint
  // v82 (tests): a Final Bowser read replayed into the tracker, as live (fb14Refine, fb14Lock), for the log replays
  // v329 (tests): a Final Bowser read replayed and then taken as a live one (the narrowed carried lock, its background read, the quiet rule)
  if (CHG.replay && CHG.replay.asLive && CHG.res.fb1) { const R = CHG.replay; CHG.replay = null; R.resolve({ state: 'asLive', best: CHG.info && CHG.info.best || null }); }
  if (CHG.replay && CHG.replay.fb14 && CHG.res.fb1) { CHG.state = 'locked'; if (CHG.replay.menuRel != null) CHG.menuSince = CHG.trig.t + CHG.replay.menuRel; fb14Refine(CHG.res, G).then(r => typeof fb14LockPrep === 'function' ? fb14LockPrep(r) : r).then(r => { fb14Lock(r); fb14AfterTail(() => chgReplayDone({ state: 'locked', fb14: FB14.states.length })); }); return; }     // v327: fb14LockPrep (the lock's long parts in slices first)
  if (CHG.replay && CHG.replay.fbp1 && CHG.res.fb1 && typeof fbp1Build === 'function') { CHG.state = 'locked'; if (CHG.replay.menuRel != null) CHG.menuSince = CHG.trig.t + CHG.replay.menuRel; fb14Refine(CHG.res, G).then(r => { const n = fbp1Build(r, r.trigT != null ? r.trigT : CHG.trig.t); chgReplayDone({ state: 'locked', fbp1: n, trigT: r.trigT, trig0: CHG.trig ? CHG.trig.t - (CHG.info.placementShift || 0) * FRAME : null, place: CHG.info.placementShift || 0 }); }); return; }     // v132 (tests): a Phase 1 read replayed into the Phase 1 states
  if (CHG.replay && CHG.replay.fb2 && fb2) { CHG.state = 'locked'; fb2Lock(CHG.res); const done = () => chgReplayDone({ state: 'locked', fb2: FB2.hyps ? FB2.hyps.length : 0 }); if (typeof fb2AfterPlan === 'function') fb2AfterPlan(done); else done(); return; }     // (v327: once the lock's plan job is done)     // v108 (tests): an FB2 read replayed into the T6 tracker, as live
  if (CHG.replay) { const qs = []; if (a.qs) a.qs.forEach((s, q) => { if (s >= a.sc * (1 - CHG_QTOL)) qs.push(q); }); CHG.state = 'locked'; chgReplayDone({ state: 'locked', qsRays: qs }); return; }
  if (fb2 && typeof gbChgProf === 'function' && gbChgProf() !== undefined) { CHG.state = 'locked'; CHG.qs = [a.q]; slog('chargeLock', Object.assign({ fb2: true, glitchless: true, scored: CHG.res.fb2.scored }, CHG.info)); chgRecEnd('lock'); gbChgLock(CHG.res); chgShow(); return; }     // v317: Glitchless phase 2's T2
  if (fb2) { CHG.state = 'locked'; CHG.qs = [a.q]; slog('chargeLock', Object.assign({ fb2: true, scored: CHG.res.fb2.scored }, CHG.info)); chgRecEnd('lock'); fb2Lock(CHG.res); chgShow(); return; }
  // v132: Phase 1's read takes phase 2's placement too (fb14Refine: the burst's frame, the rays re-read a frame either side; no joint
  // fit), then its fits become the Phase 1 states (fbp1_live.js)
  if (CHG.res.fb1 && chgP().id === 'fbp1' && typeof fbp1Done === 'function') { CHG.state = 'locked'; CHG.qs = []; slog('chargeLock', Object.assign({ fbp1: true }, CHG.info)); if (typeof fb14Refine === 'function') fb14Refine(CHG.res, G).then(r => fbp1Done('lock', r)); else fbp1Done('lock'); return; }     // v116: Final Bowser Phase 1 (fbp1_live.js)
  if (CHG.res.fb1) { CHG.state = 'locked'; CHG.qs = []; if (CHG.res.fb1.times) CHG.info.stage = CHG.res.fb1.times; slog('chargeLock', Object.assign({ fb1: true, hyps: CHG.res.fb1.hyps ? CHG.res.fb1.hyps.n : 0 }, CHG.info)); chgRecEnd('lock');
    // v87: a lock on the carried stream (T2 / T4 narrowed) goes to the carried states at once; the placement and the joint
    // fit (5-7 s) only when none of them drew these rays
    if (CHG.res.narrow14) { CHG.res.trigT = typeof fb14TrigT === 'function' ? fb14TrigT() : CHG.trig.t; const res0 = CHG.res;     /* v179: res0 before the lock (it can reset CHG.res: 'carry fresh: trigT of null') */
      // v327: the lock's long parts first, in slices (fb14LockPrep: the held states run through the rays), then the lock as before
      const go = () => { const how = fb14Lock(res0); fb14AfterTail(() => { if (how === 'carried') { if (typeof fb14AfterLock === 'function') fb14AfterLock(); chgShow();
      // v177: a narrowed carried lock: the whole read in the background, its fresh fits added when it is in (fb14Lock's FB14_CARRY_FRESH)
      if (typeof FB14_CARRY_FRESH !== 'undefined' && FB14_CARRY_FRESH && res0) { fb14Refine(res0, G, { carryFresh: true }).then(r => r && r.fb1 && typeof fb14LockPrep === 'function' ? fb14LockPrep(r) : r).then(r => { if (r && r.fb1 && typeof fb14Step === 'function' && fb14Step()) { const q = typeof fb14FreshQuiet === 'function' ? fb14FreshQuiet() : null; if (q != null) { slog('fb14CarryFreshHeld', { turn: FB14.turn, at: 'in', msToPress: Math.round(q), doubt: +(FB14.doubt || 0).toFixed(4) }); if (typeof fb14RescueQueue === 'function') fb14RescueQueue(res0, G, 'in', r); return; }     /* v329: kept for T3's re-lock */ slog('fb14CarryFreshIn', { turn: FB14.turn }); fb14Lock(r); } })     /* v205: held near the press (fb14FreshQuiet) */.catch(e => slog('chargeError', { msg: 'carry fresh: ' + String(e && e.message || e).slice(0, 120) })); }
      return; }
      fb14Refine(CHG.res, G).then(r => typeof fb14LockPrep === 'function' ? fb14LockPrep(r) : r).then(r => { fb14Lock(r); fb14AfterTail(() => { if (typeof fb14AfterLock === 'function') fb14AfterLock(); }); }); chgShow(); }); };     /* v327: after the lock's tail (fb14AfterTail) */
      if (typeof fb14LockPrep === 'function' && !window.__fb14PrepOff) fb14LockPrep(res0).then(go); else go();
      return; }
    fb14Refine(CHG.res, G).then(r => typeof fb14LockPrep === 'function' ? fb14LockPrep(r) : r).then(r => { fb14Lock(r); fb14AfterTail(() => { if (typeof fb14AfterLock === 'function') fb14AfterLock(); }); }); chgShow(); return; }
  // q hypotheses: every first-coin frame whose score is within CHG_QTOL of the best (late coins barely move the rays: v71
  // kept 0.5% and 6 at most, and on the Duplighost render 1234abcd the true q 42 was not among them), best first; the
  // turn-1 menu's coin then weighs them (chgQBack: a likelihood, not a filter) and the tracker's shines settle them
  let qs = []; a.qs.forEach((s, q) => { if (s >= a.sc * (1 - CHG_QTOL)) qs.push(q); });
  qs = qs.sort((x, y) => a.qs[y] - a.qs[x]).slice(0, CHG_QMAX).sort((x, y) => x - y);
  const qb = CHG.res.lk ? {} : chgQBack(a.seed >>> 0, qs); CHG.qsRays = qs.slice(); CHG.qw = qb.w;     // (the Lakilester profile: the menu before the Charge drew flowers too; its own glue reads CHG.res.lk)
  if (qb.w) { qs = qs.filter(q => qb.w[q] > 0); }
  CHG.info.qBack = qb.w ? qs.map(q => q + ':' + qb.w[q].toFixed(3)).join(' ') : CHG.menu ? 'menu too short' : 'no menu coin seen';
  CHG.info.qRays = CHG.qsRays.map(q => q + ':' + (a.qs[q] / a.sc).toFixed(4)).join(' ');
  CHG.qs = qs; CHG.state = 'locked'; slog('chargeLock', Object.assign({ qs }, CHG.info)); chgRecEnd('lock');
  if (chgP().id === 'huff' && typeof gbHuffLock === 'function') { gbHuffLock(a.seed >>> 0, CHG.qsRays.slice(), qb.w, CHG.trig ? CHG.trig.t - 3 * FRAME : performance.now()); chgShow(); return; }     // v328: Glitchless Huff N. Puff (glpb_live.js), not Any%'s tracker
  chgStartTracker(a.seed >>> 0, qs, qb.w);
  chgShow();
  if (typeof jrLateRearm === 'function') jrLateRearm();     // v112
}
/* v77: every Charge read is kept: charge_reads.js (chgRec*, the session's reads, the browser store, the replay) */
/* the first-coin frame q, weighed by the turn-1 menu's coin before the Charge: frames before frame 0 draw only the coin
 * and the per-frame step, so for each q the coins before it follow from the seed stepped back (gap 48 after a roll >= 70,
 * else 24; readouts/charge_qback.py). v71 kept only the q for which every predicted shine on the steady menu coin was seen
 * and every seen shine was predicted (+-1.5 frames): on the Duplighost render 1234abcd the true q was not offered and the
 * check kept two wrong ones, and the simulated capture reads the menu's flashes 2.3-3.3 frames later than the console
 * calibration (4.8 after the draw). v72: each q gets the tracker's likelihood (zwLR: a seen shine it has, a missed one, a
 * false one) in a window of -1.5 .. +4 frames (the console reads at 0, the simulated capture at +2.2 .. +3.5); a q whose chain cannot be built (neither gap fits the seed) gets
 * 1e-3; the weights are normalised, and a q below 1e-4 of the best is dropped. Returns { w: { q: weight } } or {} when
 * no menu stretch of a second or more was seen. */
function chgQBack(seed, qs) {
  const M = CHG.menu; if (!M || !CHG.trig) return {};
  const rt = chgRate(), f0t = CHG.trig.t - 3 * FRAME, clk = t => (t - f0t) / rt - 4.8;   // shine seen at t -> its draw frame (the flash shows 4.8 frames after)
  const a = clk(M.from), b = clk(M.to) - 1, seen = M.taps.map(clk);
  if (b - a < 24) return {};
  const W = 1.5 + 4, d = W * (ZW_RHO + ZW_FALSE), Lm = (1 - ZW_PMISS) / d, Lmiss = ZW_PMISS, Lf = ZW_FALSE / (ZW_RHO + ZW_FALSE);
  const w = {}; let mx = 0, phN = 0;
  // v284: the menu coin's spin phase (shared/coin_phase.js): every draw, not only the shines, is where the phase says
  const PH = typeof cphFrames === 'function' ? cphFrames(clk, a, b) : null, covF = x => cphCovered((x + 4.8) * rt + f0t);
  for (const q of qs) {
    let f = q, coins = 0, good = true, lw = 1; const shines = [], drs = [];
    while (f - 24 > a - 48) {
      let next = null, n = 0;
      for (const gap of [24, 48]) {
        const f1 = f - gap; if (f1 > -1) continue;
        const X = chgBack(seed, -f1 + 1 + coins), v = R.randInt(X, 100)[1];
        if ((v >= 70) === (gap === 48)) { next = [f1, v]; n++; }
      }
      if (n !== 1) { if (!n) good = false; break; }
      f = next[0]; coins++; drs.push(f); if (next[1] >= 70) shines.push(f);
    }
    if (PH) { const pl = lw;
      for (const e of PH) if (e.d === true && !drs.some(x => Math.abs(x - e.f) <= CPH_TOL)) lw *= cphMisW(e.c);
      for (const x of drs) { if (x < a + 2 || x > b - 2) continue; const i = cphNear(PH, x); if (i >= 0 ? PH[i].d === false : covF(x)) lw *= cphMisW(i >= 0 ? PH[i].c : 0.9); }
      if (lw < pl) phN++; }
    if (!good) lw *= 1e-3;
    const inWin = x => x >= a && x <= b, near = (y, x) => y - x >= -1.5 && y - x <= 4;
    for (const x of shines) if (inWin(x)) lw *= seen.some(y => near(y, x)) ? Lm : Lmiss;
    for (const y of seen) if (inWin(y) && f <= y - 2 && !shines.some(x => near(y, x))) lw *= Lf;
    w[q] = lw; mx = Math.max(mx, lw);
  }
  let tot = 0; for (const q of qs) { if (w[q] < mx * ZW_CUT) w[q] = 0; tot += w[q]; }
  for (const q of qs) w[q] /= tot;
  if (PH) CHG.info && (CHG.info.qPhase = PH.filter(e => e.d === true).length + ' draws, ' + phN + '/' + qs.length + ' q off');
  return { w };
}
/* the zero-wait tracker from the Charge: clock frame 0 = the Charge's frame 0 (confirm + 13). The coin flash shows
 * 4.8 game frames after its draw on this clock (route clips), the tracker's coin reads assume 6, so its clock starts
 * 1.2 frames earlier. */
// the tracker's clock: the console's frame time (consoleRate: measured from the session's shines, else a real N64's)
function chgRate() { return typeof consoleRate === 'function' ? consoleRate() : FRAME; }
function chgStartTracker(seed, qs, qw) {
  if (CHG.prof && (CHG.prof.id === 'jr' || CHG.prof.id === 'nbhw') && !CHG.jrInner && typeof jrLock === 'function') return jrLock(seed, qs, qw);   // Jr. Troopa (v85: and Normal Boots Hallway T1): jr_live.js
  const dup = !!CHG.prof && CHG.prof.id === 'dup';     // (CHG.prof, not chgP(): the replay tests run this function alone)
  // v84: on Normal Boots only the Duplighosts' Charge has a model (a Hallway picture at the Duplighosts' Charge is a retry)
  if (!dup && !CHG.jrInner && typeof bootsNow === 'function' && bootsNow() === 'normal') { slog('nbNoTracker', { prof: CHG.prof ? CHG.prof.id : null, step: routeStep }); return; }
  // the Duplighost lock came after the route left that step (the runner confirmed Do Nothing before it landed): nothing to plan
  if (dup && !(isRoute() && RT()[routeStep] && RT()[routeStep].chg === 'dup')) { slog('dupLockAfterStep', { step: routeStep }); return; }
  const rate = chgRate(), t0 = CHG.trig.t - 3 * rate - 1.2 * rate - num('vlag'), parts = [];
  for (const q of qs) for (const [l, wl] of CHG_LAGS) {
    const ev = R.buildEv([{ f: -13, id: 'hw_charge' }]);
    parts.push({ S: { s: seed, nc: q, inst: [] }, g: 0, ev, evMax: 46, pauseAt: CHG_N + 2, pause: l, w: wl * (qw && qw[q] != null ? qw[q] : 1 / qs.length), m: new Set(), fx: new Set(), err: 0 });
  }
  // the background ("the lock or the model is wrong", zwDoubt): ZW_BG0 of the prior mass
  Object.assign(zw, { on: true, dead: false, t0, rate, taps: [], vis: [], visFrom: null, visTo: null, parts, nBase: 1, f0: 0, tapLate: dup ? 4 : 3.5, imps: dup ? null : CHG_IMPS, shifts: dup ? null : CHG_SHIFTS, src: 'charge', fight: dup ? 'dup' : CHG.prof && (CHG.prof.id === 'jr' || CHG.prof.id === 'nbhw') ? 'jr' : 'hw', bg: ZW_BG0 / (1 - ZW_BG0), bgTo: null });
  // what the coin did while the seed was searched
  for (const t of CHG.taps) zwTap(t);
  let up = null;
  // a stretch ends 6 frames before the coin went: a shine drawn on frame f flashes at about f + 6 on this clock (zwTap),
  // so one drawn later never showed. The same end as zwInput's (c - 4, c = the bar hiding - 2). With - 4, a lock that
  // landed after the Spiny Flip confirm killed the true seed on a shine drawn 5 frames before the bar hid (live log
  // 1793735643131, charge_live/test_fix_proposal.js).
  for (const [t, p] of CHG.pres) {
    if (p && up == null) up = t;
    else if (!p && up != null) { const a = zwF(up + 1000, 0), b = zwF(t, 0) - 6; if (b > a) zw.vis.push([a, b]); up = null; }
  }
  if (up != null) { zw.visFrom = zwF(up + 1000, 0); zw.visTo = null; }
  slog('zwStart', { bases: 1, particles: parts.length, from: 'charge', qs, fight: zw.fight });
  if (!dup && CHG.spiny != null) { const c = CHG.spiny; CHG.spiny = null; zwInput('hw_spiny', c, VAN.B(), CHG_IMPS); }
}
function chgHyps() { return zw.on && zw.src === 'charge' ? zw.parts.length : CHG.prof && CHG.prof.id === 'fb1' && typeof FB14 !== 'undefined' && FB14.on ? FB14.states.length : typeof FB2 !== 'undefined' && FB2.on ? FB2.hyps.length : null; }
const CHG_DROP_WARN = 0.3, CHG_DROP_TEXT = '% of the pictures during this Charge read (the rays need every one): try OBS\'s hardware encoder and keep this page\'s window visible (not minimised or covered).';
// v112 (x1425 / x1428: drops 0.43-0.62 on every Charge, lock scores ~6200 against ~7300, the warning at the end of the detail unseen):
// the short line goes first in the detail on every step (chgDropShort), the long one stays on the Charge panel
function chgDropShort() { const D = typeof CHG !== 'undefined' && CHG.dropWarn; return D && performance.now() - D.t < 90000 ? 'Capture dropping ' + Math.round(100 * D.share) + '% of frames: check OBS.' : ''; }
function chgDropNote() { const D = typeof CHG !== 'undefined' && CHG.dropWarn; return D && performance.now() - D.t < 90000 ? 'Warning: the capture dropped ' + Math.round(100 * D.share) + CHG_DROP_TEXT : ''; }
function chgShow() {
  const el = $('chg-status'); if (!el) return;
  const s = CHG.state, I = CHG.info || {};
  const lost = s === 'locked' && zw.on && zw.src === 'charge' && zw.dead;
  // v72: the tracker weighs its states (zwDoubt: the share left for "none of them is the game's"); 50%+ = doubtful, no beeps
  const dz = s === 'locked' && zw.on && zw.src === 'charge' && !zw.dead ? zwDoubt() : 0, doubt = dz >= 0.5, errs = zw.on && zw.parts && zw.parts.length ? Math.min(...zw.parts.map(p => p.err || 0)) : 0;
  const lock = lost ? 'LOST' : doubt ? 'DOUBTFUL' : s === 'locked' ? 'yes' : s === 'search' || s === 'maps' ? 'searching…' : s === 'capture' ? 'reading the rays…' : s === 'nolock' || s === 'failed' || s === 'notseen' ? 'no' : '–';
  const t = I.lockAfterRaysMs != null ? (I.lockAfterRaysMs / 1000).toFixed(1) + ' s after the rays' : s === 'search' && CHG.tSearch ? (Math.round((performance.now() - CHG.tSearch) / 100) / 10) + ' s so far' : '–';
  const h = chgHyps();
  el.innerHTML = '<b>Charge lock: ' + lock + '</b>' + (s === 'nolock' || s === 'failed' || s === 'notseen' ? ' (' + (CHG.why || '') + ')' : '') + (chgDropNote() ? '<br><b style="color:#c62828">' + chgDropNote() + '</b>' : '') +
    '<br>Time to lock: ' + t + (I.searchMs != null ? ' (search ' + (I.searchMs / 1000).toFixed(1) + ' s, ' + (CHG.res ? CHG.res.workers : '?') + ' threads)' : '') +
    '<br>Hypotheses left: ' + (h != null ? h + (zw.dead ? ' (none fit: No edge)' : '') : '–') +
    (s === 'locked' && zw.on && zw.src === 'charge' && !zw.dead ? ' · seed confidence ' + Math.round(100 * (1 - dz)) + '%' + (errs ? ' (best state: ' + errs + ' shine' + (errs > 1 ? 's' : '') + ' did not fit)' : '') : '') +
    (doubt ? '<br><b style="color:var(--warn)">Lock doubtful: the coin fits the tracked states badly (' + errs + ' missed or extra shines on the best one). No beeps; press normally.</b>' : '') +
    (lost ? '<br><b style="color:var(--warn)">Seed lost ' + (zw.deadAt != null ? Math.round((zw.deadAt - zw.f0) * zw.rate / 100) / 10 + ' s after the Charge' : '') + ': the coin did something none of the tracked states fit (a missed or extra shine, an unseen input' + (zw.fight === 'hw' ? ', or something off the route: a missed Spiny Flip action command, Time Out failing, an item or a turn the route does not have' : '') + '). Press normally; the next Charge reads it again.</b>' : '') +
    (CHG.prof && CHG.prof.id === 'dup' ? dupStatusLine(s, lost || doubt) : '') +
    (typeof JR_READY !== 'undefined' && JR_READY && ((CHG.prof && (CHG.prof.id === 'jr' || CHG.prof.id === 'nbhw')) || jrStepNow()) ? jrStatusLine(s, lost || doubt) : '') +
    (typeof fbp1Line === 'function' ? fbp1Line() : '') + (typeof shkStatus === 'function' ? shkStatus() : '') + (typeof hwPoisonText === 'function' ? hwPoisonText() : '') +
    (s === 'locked' && I.offStream ? '<br><b style="color:var(--warn)">Check this lock: its seed is not on the RNG stream from ' + ({ dj: 'the Duplighosts\' lock', jh: 'Jr. Troopa\'s last lock', hp: 'Hallway T1\'s lock' }[I.offStream.kind] || 'the last fight\'s lock') + ' (' + I.offStream.sec + ' s ago). Unless you reset or reloaded a save since, it is probably wrong: trust its beeps less.</b>' : '') +
    (I.best ? '<br><span class="note">seed ' + I.best.seed + ', q ' + (CHG.qs || [I.best.q]).join('/') + ', score ' + I.best.score + ' (' + I.best.ratio + 'x)' + (I.dxWorld ? ', Mario +' + I.dxWorld + ' units' : '') + '</span>' : '');
}
/* the Duplighost line of the Charge panel: the plan's chances, or what to do without a lock (dup_charge/odds.json:
 * blind 3+ 47.2%, 4 12.9%; the Surge route without a lock is the same per-frame draw, 47.5% / 12.9%) */
const DUP_BLIND = { p3: 0.47, p4: 0.13 };
function dupStatusLine(s, lost) {
  const P = st.plan, pc = x => Math.round(100 * x) + '%';
  if (s === 'nolock' || s === 'failed' || s === 'notseen' || lost) return '<br><b>Duplighosts: play it blind.</b> Do Nothing whenever you like: 3+ copies about ' + pc(DUP_BLIND.p3) + ', all 4 about ' + pc(DUP_BLIND.p4) + ' (the same as the RTA Surge route with no lock).';
  if (P && P.mix && P.mix.p4 != null) return '<br><b>Do Nothing on the beep:</b> ' + likelyText(P.mix, 'all 4') + ' · ' + ppText(P.mix, 'dup3') + ' (blind: ' + pc(DUP_BLIND.p3) + ' / ' + pc(DUP_BLIND.p4) + '; with your press spread 3+ ' + pc(P.mix.p) + ', all 4 ' + pc(P.mix.p4) + ')';
  if (s === 'locked') return '<br>Duplighosts: locked. The beeps start on the Partner’s Strategies screen (hand on Do Nothing).';
  return '';
}
/* for tests and the session log: the weighted share of the tracker's states for which confirming Time Out on clock
 * frame c works (c = zwF(confirm time, 0)) */
function chgEvalAt(c) {
  zwUpdate(Math.min(c, Math.floor(zwF(performance.now(), 0))));
  let w = 0, ok = 0; for (const p of zw.parts) { if (p.S.inst.length || (p.S.extra && p.S.extra.size) || p.g > c) continue; w += p.w; if (R.works(p.S.s, p.S.nc, c, p.g, R.PROFILES.timeout)) ok += p.w; }
  return { p: w ? ok / w : null, n: zw.parts.length };
}
/* for tests: what zwPlan would beep if Time Out's target screen showed on clock frame cScr (the menu's coin counted up
 * to 4 frames before it): the best confirm frame in the next winS seconds after leadS, with zwPlan's press spread */
function chgPlanAt(cScr, leadS, winS) {
  zw.visTo = cScr - 4; zwUpdate(cScr);
  const parts = zw.parts.filter(p => !p.S.inst.length && !(p.S.extra && p.S.extra.size));
  if (!parts.length) return { noEdge: 'nothing fits', parts: 0 };
  const tot = parts.reduce((a, p) => a + p.w, 0), from = Math.ceil(cScr + leadS * 1000 / zw.rate + 1), W = Math.max(0, Math.round(winS * 1000 / zw.rate));
  const sc = new Array(W + 1).fill(0);
  const PD = typeof pressDist === 'function' ? pressDist() : PRESS_ERR, D = Math.max(...PD.map(x => Math.abs(x[0])));
  for (const p of parts) { const tab = []; for (let c = from - D; c <= from + W + D; c++) tab.push(R.works(p.S.s, p.S.nc, c, p.g, R.PROFILES.timeout) ? 1 : 0);
    for (let k = 0; k <= W; k++) for (const [d, q] of PD) sc[k] += p.w * q * tab[k + D + d]; }
  let k = 0; for (let i = 1; i <= W; i++) if (sc[i] > sc[k] + 1e-12) k = i;
  const states = new Set(parts.map(p => p.S.s + ':' + p.S.nc + ':' + p.g)).size;
  return { target: from + k, p: sc[k] / tot, parts: parts.length, states, from, W };
}
