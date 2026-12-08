/* High Caps, phase 2 "Super Charge on T2" read (high_caps/hc_fb2sc.js, hc_fb2sc_page.js): the page-scope hooks. Inlined by
 * build_hc.py after hc_blcharge.js (High Caps only). While the glue (window.__hcSc) wants a read, the Charge reader takes the engine's
 * fb2 profile (the Super Charge's rays in the phase 2 arena; no Star Rod aura after the Peach Beam), and its lock goes to the glue
 * instead of the timer's phase 2 route (fb2Lock): the same hypotheses (seed and coin at the rays' end, frame 61 from the confirm; the
 * lightning phases), with High Caps' clock t0 (page ms of frame 0 such that a coin drawn on frame f flashes at t0 + (f + 6) rate, as
 * the Blooper read; from the trigger, which shows frame 16 + d0: d0 off the bar hide as the timer's Normal Boots Goombario read, FB2_HIDE16). */
if (HC_PAGE) {
  const SCH = () => (typeof window !== 'undefined' ? window.__hcSc : null);
  const oProfSc = chgProfNow;
  chgProfNow = function () { const h = SCH(); if (h && h.wants()) return CHG_PROF.fb2; return oProfSc.apply(this, arguments); };
  const oLockSc = fb2Lock;
  fb2Lock = function (res) {
    const h = SCH(); if (!h || !h.on()) return oLockSc.apply(this, arguments);
    const P = fb2Patterns(5), hy = res.fb2 && res.fb2.hyps; if (!hy || !hy.pairs.length) { h.noLock('no hypotheses'); return; }
    const seen = new Set(), H = [];
    for (const [p, q, sc, s48, nc48] of hy.pairs) for (const ph of P.list[p].ph) {
      const key = s48 + ':' + nc48 + ':' + ph[0] + ':' + ph[1]; if (seen.has(key)) continue; seen.add(key);
      H.push({ s: s48 >>> 0, nc: nc48 + 13, ph: [ph[0], ph[1]], f0: 61, w: (ph[0] - ph[1]) % 10 === 0 ? 1 : FB2_PH5_W });
    }
    const T = CHG.trig, rate = fb2Rate(); let d0 = 0;
    if (T.hideT != null) { const g = (T.t - T.hideT) / rate; if (g >= 9 && g <= 21) d0 = Math.min(FB2_D0_LIM[1], Math.max(FB2_D0_LIM[0], g - FB2_HIDE16)); }
    slog('hcScLock', { pairs: hy.pairs.length, hyps: H.length, d0: +d0.toFixed(2), seed: res.top && res.top[0] ? (res.top[0].seed >>> 0).toString(16).padStart(8, '0') : null });
    h.onLock({ hyps: H, t0: T.t - (17.2 + d0) * rate - num('vlag'), rate, d0, seed: res.top && res.top[0] ? res.top[0].seed >>> 0 : null });
  };
}
