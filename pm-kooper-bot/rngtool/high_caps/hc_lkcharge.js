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
  // page burst curve, frames 3..45: the Hallway capture curve + (emulator Lakilester - emulator Hallway), 6 renders (sd < 0.6 a frame);
  // the camera pulls back from frame ~34 (the arena's dark border comes in: -14)
  const CHG_BRIGHT_LK = [-1.0, 1.0, 3.8, 8.7, 13.5, 17.2, 20.4, 21.5, 22.0, 23.9, 24.8, 25.3, 26.8, 28.1, 27.7, 28.0, 26.9, 27.5, 26.4, 24.9, 23.8, 21.1,
    18.6, 16.1, 9.7, 5.0, 4.1, 0.6, -1.2, 0.8, 1.1, -7.2, -11.4, -13.7, -13.6, -13.8, -14.1, -14.4, -14.5, -14.6, -14.5, -14.3, -14.3];
  // as the Blooper Charge profile (its frames 3-5 are 8.6 / 13.8 / 17.1, this one's 8.7 / 13.5 / 17.2): trigger cuts and a wider shape
  // tolerance (the curve is from the emulator); m2: stage 2 here costs ~0.5 ms a candidate's bound, and on 1 of 9 renders the true seed
  // ranked 552nd by the joint initial rays (B's faint), so 3000 go on
  CHG_PROF.lk = Object.assign({}, CHG_PROF.dup, { id: 'lk', turn: null, cams: () => CHG_CAMS, mario: () => LK_MARIO || CHG_MARIO, bright: () => CHG_BRIGHT_LK,
    trigLo: 5, trigHi: 45, trigCut: [11.2, 15.5], tol: tb => 2.5 + 0.12 * Math.abs(tb), baseMin: 20, altMs: 8000, flowers: true, offs: [24, 25, 28, 29], m2: 3000 });
  const HL = () => (typeof window !== 'undefined' ? window.__hcLk : null);
  const oProf = chgProfNow, oArena = chgArenaProf, oStart = chgStartTracker;
  chgProfNow = function () { const h = HL(); if (h && h.wants()) return CHG_PROF.lk; return oProf.apply(this, arguments); };
  chgArenaProf = function (P0, real) { if (P0 && P0.id === 'lk') return P0; return oArena.apply(this, arguments); };
  chgStartTracker = function (seed, qs, qw) {
    const h = HL();
    if (CHG.prof && CHG.prof.id === 'lk' && h) {    // the rays' frame 0 on the page clock, as the Blooper profile's
      const rate = chgRate(), t0 = CHG.trig.t - 3 * rate - 1.2 * rate - num('vlag');
      return h.onLock(seed >>> 0, CHG.res && CHG.res.lk ? CHG.res.lk.hyps : null, t0, rate);
    }
    return oStart.apply(this, arguments);
  };
  if (typeof window !== 'undefined') window.__hcLkCore = { CHG: () => CHG, reset: why => chgReset(why), PROF: CHG_PROF.lk, CHG_BRIGHT_LK };
}
