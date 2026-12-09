/* High Caps, Lakilester "Super Charge read": the Charge reader's Lakilester profile and its hooks (inside the page's scope; the glue is
 * high_caps/laki_charge.js, loaded after hc_live.js). Only on the High Caps page. Emulator (high_caps/README.md, "Lakilester Super
 * Charge read"; scripts in high_caps/laki_charge/): Mario's Super Charge (badge 0x10C) makes the two energy_in_out(6) rays at
 * confirm + 13 / + 16; the background flowers keep spawning (4 draws each, first on their frame: lc_model.py matched 80 of 80 logged
 * Super Charges to the draw), so stage 2 is kernel.c lkfull (every first-spawn frame x first coin) and B's offsets are 24 / 25 / 28 / 29
 * (a coin on frames 0-2, a spawn on frames 1-3); the battle camera and the rays' centre are the Hallway route's (max abs difference 0,
 * centre -85, 18, 0); the burst over this bright arena is ~0.42x the Hallway's (peak +24 vs +58 in the emulator: charge_lk_reader.json).
 * Mario's patch: an emulator render with Sushie out (charge_mario_ref_lk.json). Unverified on a console capture. */
if (HC_PAGE) {
  const LK_MARIO = /*LK_MARIO*/null;
  // page burst curve, frames 3..45: the Hallway capture curve x (emulator Lakilester / emulator Hallway) frame by frame - a steady 0.40-0.45
  // over frames 3..30 on 6 renders (sd < 0.6 a frame), so the bright arena scales the burst rather than shifting it - and + (Lakilester -
  // Hallway) from frame 31, where the camera pulls back (the arena's dark border comes in: -14). (An additive curve, as Blooper's, put
  // the rise ~2 frames late against the capture simulation and no placement locked.)
  const CHG_BRIGHT_LK = [3.1, 5.5, 8.5, 12.3, 15.9, 18.9, 21.3, 21.9, 22.1, 23.4, 23.9, 24.1, 25.2, 26.0, 25.4, 25.9, 24.6, 25.0, 23.8, 22.8, 22.2, 20.6,
    19.0, 17.1, 12.2, 8.4, 6.1, 3.3, -1.2, 0.8, 1.1, -7.2, -11.4, -13.7, -13.6, -13.8, -14.1, -14.4, -14.5, -14.6, -14.5, -14.3, -14.3];
  // trigger: frames 3-5 read 3.1 / 5.5 / 8.5, cuts between them; a wider shape tolerance (the curve is from the emulator); m2: stage 2 here costs ~0.5 ms a candidate's bound, and on 1 of 9 renders the true seed
  // ranked 552nd by the joint initial rays (B's faint), so 3000 go on; k: on another (blur + noise) A's initial rays ranked
  // past stage 1's 16384, so it keeps 65536 a effect (~1 s more single-threaded); min: the true seed scored 1745 (2.28x the next) through the capture simulation, under
  // the reader's 2000 (the burst here is ~0.42x the Hallway's); wrong seeds' bests over 15 renders: 920-1500 (the ratio still decides)
  CHG_PROF.lk = Object.assign({}, CHG_PROF.dup, { id: 'lk', turn: null, cams: () => CHG_CAMS, mario: () => LK_MARIO || CHG_MARIO, bright: () => CHG_BRIGHT_LK,
    trigLo: 2.5, trigHi: 45, trigCut: [4.3, 7.0], tol: tb => 2.5 + 0.12 * Math.abs(tb), baseMin: 20, altMs: 8000, flowers: true, offs: [24, 25, 28, 29], k: 65536, m2: 3000, min: 1200 });
  // re-reads (other placements, frame shifts) while a lock still helps: turn 2's menu opens ~10+ s after the rays (the popup, the partner's
  // menu, Lakilester's turn: partner confirm + 147 frames), and its flowers need the lock; without an entry the reader gave up after the
  // first placement (chgLockBy 0)
  CHG_PRESS.lk = () => 12000;
  const HL = () => (typeof window !== 'undefined' ? window.__hcLk : null);
  const oProf = chgProfNow, oArena = chgArenaProf, oStart = chgStartTracker;
  chgProfNow = function () { const h = HL(); if (h && h.wants()) return CHG_PROF.lk; return oProf.apply(this, arguments); };
  chgArenaProf = function (P0, real) { if (P0 && P0.id === 'lk') return P0; return oArena.apply(this, arguments); };
  chgStartTracker = function (seed, qs, qw) {
    const h = HL();
    if (CHG.prof && CHG.prof.id === 'lk' && h) {    // the rays' frame 0 on the page clock, as the Blooper profile's
      const rate = chgRate(), t0 = CHG.trig.t - 3 * rate - 1.2 * rate - num('vlag');
      const H = CHG.res && CHG.res.lk && CHG.res.lk.hyps; return h.onLock(seed >>> 0, H ? H.hyps : null, t0, rate);     // (the worker's lkhyps reply: { a, best, hyps })
    }
    return oStart.apply(this, arguments);
  };
  if (typeof window !== 'undefined') window.__hcLkCore = { CHG: () => CHG, reset: why => chgReset(why), PROF: CHG_PROF.lk, CHG_BRIGHT_LK };
}
