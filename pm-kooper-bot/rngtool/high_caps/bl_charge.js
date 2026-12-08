/* High Caps, Blooper "Charge read (fast)": turn 1 Mario's Charge (badge 0x10A, 1 FP, jump attack +2) is read from its rays with
 * the page's Charge reader (a Blooper profile: this arena's camera centre, Mario patch and burst brightness), then turn 2's coin
 * finds the seed again a few steps further on, and the Power Bounce is planned with first-hit damage 1 + 2 = 3 (Normal Boots).
 * Loaded by the High Caps page only (build_page.py), after hc_ext.js and hc_live.js. Emulator facts (high_caps/README.md,
 * "Blooper Charge read"):
 *  - the rays: two energy_in_out(6) at Charge confirm + 13 / + 16, as everywhere; nothing else draws in this arena while they
 *    run (2 seeds logged); the battle camera is the Hallway's (charge_cams_mario_route.json, max abs difference 0) but Mario's
 *    home is 6 units to the right (centre x -79, not -85); the burst is about half as bright in this dark arena.
 *  - from the rays' frame 0 to turn 2's menu the coin keeps drawing on its 24 / 48 schedule (also while the HUD is hidden) and
 *    the per-frame step runs; the extra draws are the rays' 114, the coin's and 10-20 from the partner / Blooper's turn: over
 *    5 logged turns (partner Headbonk or none, guard or not) a turn-2 coin draw sat F + 136..148 steps after frame 0
 *    (F = its frame). So turn 2's shines are searched for along the stream at F + 95 .. F + 205 (PMRNG.resync), and once one
 *    seed is left the lock is the coin-only lock's (hc_live.js hcxBlooperLock), so the plan, beeps and pruning are the same.
 *  - Charge + Power Bounce, Normal Boots: hits 3, 2, 1, 1, ... damage; star counts and roll values matched blmodel.js on 3
 *    emulator runs (with blmodel's d = the logged A frame + 2, the convention it was verified with). */
(function (G) {
  if (typeof CHG_PROF === 'undefined' || typeof HC_PAGE === 'undefined' || !HC_PAGE) return;
  const BL_CAMS = /*BL_CAMS*/null, BL_MARIO = /*BL_MARIO*/null;
  // page burst curve for this arena, frames 3..45: the Hallway capture curve + (emulator Blooper - emulator Hallway); unverified on a
  // capture (the setup check's learned gain, setup_check.js, corrects a constant scale per profile once 5 locks agree)
  const CHG_BRIGHT_BL = [-2.0, -0.2, 3.1, 8.6, 13.8, 17.1, 18.8, 17.7, 16.0, 17.4, 20.0, 22.6, 25.9, 29.3, 30.4, 31.4, 31.0, 33.3, 31.4, 28.9,
    27.3, 24.4, 21.2, 18.4, 12.1, 7.3, 6.5, 2.2, -0.2, 1.5, 4.0, 1.8, 1.4, 0.0, 0.5, 0.4, 0.4, 0.3, 0.2, 0.0, 0.0, 0.1, 0.1];
  const BL_CHG_PLUS = 2;               // Charge badge: jump attack +2 (emulator: BattleStatus jump charge 0 -> 2, FP 10 -> 9)
  const BL_WIN = [95, 205];            // turn 2's first shine: F + 95 .. F + 205 steps after the rays' frame 0
  CHG_PROF.bl = Object.assign({}, CHG_PROF.dup, { id: 'bl', turn: null, cams: () => BL_CAMS || CHG_CAMS, mario: () => BL_MARIO || CHG_MARIO,
    bright: () => CHG_BRIGHT_BL, trigLo: 4, trigHi: 45, trigCut: [11.2, 15.5], tol: tb => 2.5 + 0.12 * Math.abs(tb), baseMin: 20, altMs: 8000 });
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem('hc-bl-' + k); localStorage.setItem('hc-bl-' + k, v); } catch (e) { return null; } };
  const BLX = G.BLX = { mode: LS('mode') || 'charge', ch: null, taps: [], seeds: null, msg: '' };
  const el = id => (typeof document !== 'undefined' ? document.getElementById(id) : null);
  const bossNow = () => { const e = el('hc-boss'); return e ? e.value : ''; };
  const chargeMode = () => bossNow() === 'blooper' && BLX.mode === 'charge';
  const Pg = () => G.__hcPage || null, FR = () => (Pg() ? Pg().FRAME : 1000 / 30), Rr = () => (Pg() ? Pg().R : G.PMRNG);
  const vlag = () => (typeof num === 'function' ? num('vlag') || 0 : 0);
  const log = (ev, o) => { if (typeof slog === 'function') slog(ev, o); };
  const show = () => { if (G.__hc && G.__hc.hcShow) G.__hc.hcShow(); };
  function resetCh(why) { BLX.ch = null; BLX.taps = []; BLX.seeds = null; BLX.msg = why || ''; if (typeof CHG !== 'undefined' && CHG.prof && CHG.prof.id === 'bl' && typeof chgReset === 'function') chgReset('blooper ' + (why || 'reset')); }
  // the reader reads with the Blooper profile while this mode waits for its Charge; the arena check is not asked (it knows 4 arenas)
  const oProf = G.chgProfNow, oArena = G.chgArenaProf, oStart = G.chgStartTracker;
  G.chgProfNow = function () { if (chargeMode() && !BLX.ch) return CHG_PROF.bl; return oProf.apply(this, arguments); };
  G.chgArenaProf = function (P0, real) { if (P0 && P0.id === 'bl') return P0; return oArena.apply(this, arguments); };
  G.chgStartTracker = function (seed, qs, qw) { if (CHG.prof && CHG.prof.id === 'bl') return blChargeLock(seed >>> 0, qs, qw); return oStart.apply(this, arguments); };
  // the lock: the rays' frame 0 on the zero-wait tracker's clock (charge_live.js chgStartTracker: a coin flash at its draw + 6)
  function blChargeLock(seed, qs) {
    const rate = typeof chgRate === 'function' ? chgRate() : FR(), t0 = CHG.trig.t - 3 * rate - 1.2 * rate - vlag();
    BLX.ch = { seed, qs, t0, rate, at: performance.now() }; BLX.taps = []; BLX.seeds = null; G.hcxSetLock('blooper', null);
    const d = el('hc-dmg0'); if (d && +d.value === 1) { d.value = 1 + BL_CHG_PLUS; d.dispatchEvent(new Event('change')); }
    BLX.msg = 'Charge read: seed ' + seed.toString(16).padStart(8, '0') + '.';
    log('blChargeLock', { seed: seed.toString(16), qs }); show();
  }
  /* turn 2: shines (taps, ms) -> the seeds before the first tapped shine's draw that fit the pattern, on the stream from the rays */
  function blChargeResync(R, ch, taps, fms) {
    const pt = R.patternFromTaps(taps); if (pt.error) return { error: pt.error };
    const F = Math.round((taps[0] - ch.t0) / ch.rate) - 6, lo = Math.max(0, F + BL_WIN[0]), hi = F + BL_WIN[1];
    const out = R.resync(ch.seed, pt.pattern, hi, 64, lo);
    return { F, pattern: pt.pattern, seeds: out.map(o => o.seed >>> 0), ns: out.map(o => o.n) };
  }
  function blChShine(t) {
    const fms = FR(), R = Rr();
    if (BLX.taps.length) { const g = (t - BLX.taps[BLX.taps.length - 1]) / fms, k = Math.round((g - 48) / 24);
      if (k < 0 || Math.abs(g - (48 + 24 * k)) > Math.max(3, 0.01 * g)) { log('blChReject', { at: Math.round(t) }); return; } }
    BLX.taps.push(t);
    if (BLX.seeds) {     // locked: keep the seeds the new shine still fits (as the coin-only lock does)
      const keep = BLX.seeds.filter(s => R.matches(s, R.patternFromTaps(BLX.taps).pattern));
      if (keep.length) { BLX.seeds = keep; const lk = G.hcxBlooperLock(R, BLX.taps, keep, fms, vlag()); lk.seeds = keep; G.hcxSetLock('blooper', lk); return; }
      BLX.seeds = null; G.hcxSetLock('blooper', null); BLX.msg = 'A new shine fit none of the seeds: finding it again.'; BLX.taps = [t];
    }
    const r = blChargeResync(R, BLX.ch, BLX.taps, fms);
    if (r.error) { BLX.taps = [t]; return; }
    log('blChResync', { F: r.F, pattern: r.pattern, n: r.seeds.length, ns: r.ns.slice(0, 8) });
    if (!r.seeds.length) { BLX.msg = 'Turn 2\'s shines fit nothing near the Charge\'s seed (a missed shine?): reading again.'; BLX.taps = [t]; show(); return; }
    if (r.seeds.length > 1) { BLX.msg = r.seeds.length + ' places on the stream fit: waiting for more shines.'; show(); return; }
    BLX.seeds = r.seeds; const lk = G.hcxBlooperLock(R, BLX.taps, r.seeds, fms, vlag()); lk.seeds = r.seeds; G.hcxSetLock('blooper', lk);
    BLX.msg = 'Locked: turn 2\'s coin found the seed ' + r.ns[0] + ' steps after the Charge (' + BLX.taps.length + ' shines).'; log('blChLock', { n: r.ns[0], taps: BLX.taps.length }); show();
  }
  const oShine = G.hcxShine, oBack = G.hcxCoinBack, oStatus = G.hcxStatus;
  G.hcxShine = function (t) { if (chargeMode() && BLX.ch) return blChShine(t); return oShine.apply(this, arguments); };
  // the coin hidden (the Charge, the partner's and Blooper's turns): turn 2's pattern starts again; the Charge's seed stays
  G.hcxCoinBack = function (ms) { if (chargeMode() && BLX.ch && (ms == null || ms >= 800)) { BLX.taps = []; if (BLX.seeds) { BLX.seeds = null; } } return oBack.apply(this, arguments); };
  G.hcxStatus = function () {
    const s = oStatus.apply(this, arguments); if (!chargeMode()) return s;
    const parts = s.split('<br>'), head = parts[0], rest = parts.slice(2).join('<br>');
    let m;
    if (!BLX.ch) m = 'Charge read: on turn 1 use Mario\'s Charge (Jump, then Charge, hand on Mario) with the battle in view; the page reads its rays (a few seconds after them). '
      + (typeof CHG !== 'undefined' && CHG.prof && CHG.prof.id === 'bl' ? 'Reader: ' + CHG.state + '. ' : '') + (BLX.msg || '');
    else if (!G.HCX.blooper) m = BLX.msg + ' Do the partner\'s turn and let Blooper act; on turn 2 stay on Mario\'s menu with the coin in view: 2-4 shines find the seed again. Set Enemy HP left to Blooper\'s HP now (30 minus your partner\'s damage).';
    else m = BLX.msg + ' Go to the Power Bounce target screen and press Plan &amp; beep (or Space); press A on the last beep. First-hit damage ' + (el('hc-dmg0') ? el('hc-dmg0').value : 3) + ' (Normal Boots 1 + Charge 2).';
    return head + '<br>' + m + (rest ? '<br>' + rest : '');
  };
  if (typeof document !== 'undefined') setTimeout(function wire() {
    const dm = el('hc-dm'); if (!dm) return setTimeout(wire, 300);
    if (!el('hc-blmode')) {
      const lab = document.createElement('label'); lab.className = 'f'; lab.textContent = 'Blooper read';
      const sel = document.createElement('select'); sel.id = 'hc-blmode';
      for (const [v, txt] of [['charge', 'Charge read (fast)'], ['coin', 'Coin only (~40 s)']]) { const o = document.createElement('option'); o.value = v; o.textContent = txt; sel.appendChild(o); }
      sel.value = BLX.mode; lab.appendChild(sel); dm.parentNode.parentNode.insertBefore(lab, dm.parentNode);
      sel.addEventListener('change', () => { BLX.mode = sel.value; LS('mode', sel.value); resetCh(''); G.hcxSetLock('blooper', null); show(); });
    }
    const rs = el('hc-reset'); if (rs) rs.addEventListener('click', () => resetCh('Reset.'));
    const bs = el('hc-boss'); if (bs) bs.addEventListener('change', () => resetCh(''));
  }, 0);
  G.__blCharge = { blChargeResync, resetCh, BL_WIN, CHG_BRIGHT_BL };
})(typeof window !== 'undefined' ? window : globalThis);
