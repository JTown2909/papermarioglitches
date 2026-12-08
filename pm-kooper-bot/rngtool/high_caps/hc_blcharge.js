/* High Caps, Blooper "Charge read": the Charge reader's Blooper profile and its hooks (inside the page's scope; the glue that uses
 * them is high_caps/bl_charge.js, loaded by the High Caps build after hc_live.js). Only on the High Caps page.
 * Emulator (high_caps/README.md, "Blooper Charge read"): Mario's Charge (badge 0x10A) makes the same two energy_in_out(6) rays as
 * the Super Charge (confirm + 13 / + 16); nothing else draws in this arena while they run; the battle camera is the Hallway's
 * (readouts/data/charge_cams_mario_route.json, max abs difference 0) but Mario's home is 6 units to the right (centre x -79, not
 * -85: charge_cams_mario_bl.json); the burst is about half the Hallway's (charge_bl_reader.json). */
if (HC_PAGE) {
  const BL_CAMS = /*BL_CAMS*/null, BL_MARIO = /*BL_MARIO*/null;
  // page burst curve for this arena, frames 3..45: the Hallway capture curve + (emulator Blooper - emulator Hallway); unverified on a
  // capture (setup_check.js's learned gain corrects a constant scale per profile once 5 locks agree)
  const CHG_BRIGHT_BL = [-2.0, -0.2, 3.1, 8.6, 13.8, 17.1, 18.8, 17.7, 16.0, 17.4, 20.0, 22.6, 25.9, 29.3, 30.4, 31.4, 31.0, 33.3, 31.4, 28.9,
    27.3, 24.4, 21.2, 18.4, 12.1, 7.3, 6.5, 2.2, -0.2, 1.5, 4.0, 1.8, 1.4, 0.0, 0.5, 0.4, 0.4, 0.3, 0.2, 0.0, 0.0, 0.1, 0.1];
  // the Duplighosts' reader (same rays, same camera) with this arena's centre, Mario patch and curve; trigger cuts for this curve's
  // frames 3-5 (8.6 / 13.8 / 17.1), a wider shape tolerance (the curve is from the emulator)
  // 12-08 console (15:29 capture, the runner's Super Charge, 4 FP, +3): the burst on console is the Duplighosts' / Hallway's curve to
  // within ~1.5 levels on frames 3-27 (+7.0 / 12.5 / 20 / 29 / 36.6 / 42 / 48 ... peak ~+62 on frames 16-19), not the emulator Charge
  // badge's half-height curve above: with that curve's cuts every picture past frame 5 sat 20-30 over its band (shapeBad 4, three
  // false triggers, 'no burst'). The Super Charge (the default) reads with the Duplighosts' curve and trigger; the Charge badge
  // (+2) keeps the emulator curve until a console capture of it exists
  const SUPER = () => !(typeof window !== 'undefined' && window.BLX && window.BLX.chg === 'charge');
  const BL_CHARGE = { bright: () => CHG_BRIGHT_BL, trigLo: 4, trigHi: 45, trigCut: [11.2, 15.5], tol: tb => 2.5 + 0.12 * Math.abs(tb) };
  CHG_PROF.bl = Object.assign({}, CHG_PROF.dup, { id: 'bl', turn: null, cams: () => BL_CAMS || CHG_CAMS, mario: () => BL_MARIO || CHG_MARIO, baseMin: 20, altMs: 8000 });
  for (const k of ['bright', 'trigLo', 'trigHi', 'trigCut', 'tol']) { const sup = CHG_PROF.dup[k];
    Object.defineProperty(CHG_PROF.bl, k, { configurable: true, enumerable: true, get: () => (SUPER() ? sup : BL_CHARGE[k]) }); }
  // the glue (window.__hcBl, set by high_caps/bl_charge.js): wants() -> read with this profile; onLock(seed, qs, t0, rate)
  const HB = () => (typeof window !== 'undefined' ? window.__hcBl : null);
  const oProf = chgProfNow, oArena = chgArenaProf, oStart = chgStartTracker;
  // 12-08 console (15:30 Lakilester capture): with Lakilester (flowers) or the coin-only reads picked, the Charge reader still armed on
  // the timer's route step and triggered on the Super Charge there (shapeBad, 'no burst'): only the Blooper Charge read and phase 2's
  // Super Charge read use it on High Caps
  chgProfNow = function () { const h = HB(); if (h && h.wants()) return CHG_PROF.bl; if (typeof hcBoss === 'function' && hcBoss() !== 'fb2') return null; return oProf.apply(this, arguments); };
  chgArenaProf = function (P0, real) { if (P0 && P0.id === 'bl') return P0; return oArena.apply(this, arguments); };
  chgStartTracker = function (seed, qs, qw) {
    const h = HB();
    if (CHG.prof && CHG.prof.id === 'bl' && h) {    // the rays' frame 0 on the zero-wait tracker's clock (a coin flash at its draw + 6)
      const rate = chgRate(), t0 = CHG.trig.t - 3 * rate - 1.2 * rate - num('vlag');
      return h.onLock(seed >>> 0, qs, t0, rate);
    }
    return oStart.apply(this, arguments);
  };
  if (typeof window !== 'undefined') window.__hcBlCore = { CHG: () => CHG, reset: why => chgReset(why), PROF: CHG_PROF.bl, CHG_BRIGHT_BL };
}
