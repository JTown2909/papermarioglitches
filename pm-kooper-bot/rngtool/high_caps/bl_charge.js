/* High Caps, Blooper "Charge read (fast)": turn 1 Mario's Charge (badge 0x10A, 1 FP, jump attack +2) is read from its rays by the
 * page's Charge reader with the Blooper profile (charge_live/hc_blcharge.js), turn 2's coin finds the seed again a few steps further
 * on, and the Power Bounce is planned with first-hit damage 1 + 2 = 3 (Normal Boots). High Caps page only (build_page.py), after
 * hc_ext.js and hc_live.js. Emulator facts (high_caps/README.md, "Blooper Charge read"):
 *  - from the rays' frame 0 to turn 2's menu the coin keeps drawing on its 24 / 48 schedule (also while the HUD is hidden) and the
 *    per-frame step runs; the other draws are the rays' 114 and 10-20 from the partner's and Blooper's turns. Over 5 logged turns
 *    (partner Headbonk or none, guarded or not) a turn-2 coin draw sat F + 136..148 steps after frame 0 (F = its frame), so turn 2's
 *    first tapped shine is searched for along the stream at F + 95 .. F + 205 (PMRNG.resync); with one place left the lock is the
 *    coin-only lock's (hc_live.js hcxBlooperLock), so the plan, beeps and later pruning are the coin-only mode's.
 *  - Charge + Power Bounce on Normal Boots: hits do 3, 2, 1, 1, ...; star counts and roll values matched blmodel.js on 3 runs. */
(function (G) {
  const BL_CHG_PLUS = 2;               // Charge badge: jump attack +2 (emulator: BattleStatus jump charge 0 -> 2, FP 10 -> 9)
  const BL_SUPER_PLUS = 3;             // Super Charge (4 FP): +3 - what the runner used on console (12-08 15:29: FP 10 -> 6, 'ジャンプのこうげき力が 3アップ')
  const BL_WIN = [95, 205];            // turn 2's first shine's draw: F + 95 .. F + 205 steps after the rays' frame 0
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem('hc-bl-' + k); localStorage.setItem('hc-bl-' + k, v); } catch (e) { return null; } };
  const BLX = G.BLX = { mode: LS('mode') || 'charge', chg: LS('chg2') || 'charge', ch: null, taps: [], seeds: null, msg: '' };
  const el = id => (typeof document !== 'undefined' ? document.getElementById(id) : null);
  const bossNow = () => { const e = el('hc-boss'); return e ? e.value : ''; };
  const chargeMode = () => bossNow() === 'blooper' && BLX.mode === 'charge';
  const Pg = () => G.__hcPage || null, FR = () => (Pg() ? Pg().FRAME : 1000 / 30), Rr = () => (Pg() ? Pg().R : G.PMRNG);
  const vlag = () => { const e = el('s-vlag'); return e ? +e.value || 0 : 0; };
  const log = (ev, o) => { if (G.__tot && G.__tot.v106 && G.__tot.v106.SLOG) G.__tot.v106.SLOG.push(Object.assign({ t: Math.round(performance.now()), ev }, o)); };
  const show = () => { if (G.__hc && G.__hc.hcShow) G.__hc.hcShow(); };
  const core = () => G.__hcBlCore || null;
  function resetCh(why) {
    BLX.ch = null; BLX.taps = []; BLX.seeds = null; BLX.cands = null; BLX.msg = why || '';
    const c = core(); if (c) { const C = c.CHG(); if (C.prof && C.prof.id === 'bl' && C.state !== 'idle') c.reset('blooper ' + (why || 'reset')); }
  }
  /* turn 2: shines (taps, ms) -> the seeds before the first tapped shine's draw that fit the pattern, on the stream from the rays */
  /* visFrom (ms, optional): the coin in view since then, so every draw between it and the first tapped shine was not a shine; a
   * place whose earlier draws (each 24 frames back: 24 steps and the draw) would have shone is out */
  function blChargeResync(R, ch, taps, visFrom) {
    const pt = R.patternFromTaps(taps); if (pt.error) return { error: pt.error };
    const F = Math.round((taps[0] - ch.t0) / ch.rate) - 6, lo = Math.max(0, F + BL_WIN[0]), hi = F + BL_WIN[1];
    let out = R.resync(ch.seed, pt.pattern, hi, 64, lo);
    const kq = visFrom != null ? Math.floor((F - ((visFrom - ch.t0) / ch.rate - 6) - 3) / 24) : 0;
    if (kq > 0) out = out.filter(o => { let s = o.seed >>> 0; for (let j = 0; j < kq; j++) { for (let i = 0; i < 25; i++) s = R.back(s); if (R.adv(s) >= R.SHINE_MIN) return false; } return true; });
    return { F, pattern: pt.pattern, seeds: out.map(o => o.seed >>> 0), ns: out.map(o => o.n), kq };
  }
  /* no shine since the last tap: a seed whose coin would have shone by now (draw + 10 frames before now) is out. seed = before the
   * pattern's first draw; in a menu the stream moves only by the coin and the per-frame step, so draw k + 1 is 24 / 48 steps on */
  const stepN = (R, s, n) => { for (let i = 0; i < n; i++) s = R.adv(s); return s; };
  function blQuietOk(R, seed, pattern, framesSinceLast) {
    let s = seed >>> 0;
    for (let i = 0; i < pattern.length; i++) { s = R.adv(s); s = stepN(R, s, s >= R.SHINE_MIN ? 48 : 24); }
    for (let f = 48; f + 10 < framesSinceLast; f += 24) { s = R.adv(s); if (s >= R.SHINE_MIN) return false; s = stepN(R, s, 24); }
    return true;
  }
  // the page's Charge reader asks (charge_live/hc_blcharge.js)
  G.__hcBl = {
    wants: () => chargeMode() && !BLX.ch,
    onLock(seed, qs, t0, rate) {
      BLX.ch = { seed, qs, t0, rate, at: performance.now() }; BLX.taps = []; BLX.seeds = null; G.hcxSetLock('blooper', null);
      const d = el('hc-dmg0'); if (d) { const v = G.hcStratDmg0 ? G.hcStratDmg0('blooper') : 1 + (BLX.chg === 'charge' ? BL_CHG_PLUS : BL_SUPER_PLUS); if (+d.value !== v) { d.value = v; d.dispatchEvent(new Event('change')); } }
      BLX.msg = 'Charge read: seed ' + seed.toString(16).padStart(8, '0') + '.'; log('blChargeLock', { seed: seed.toString(16), qs }); show();
    }
  };
  function blChShine(t) {
    const fms = FR(), R = Rr();
    if (BLX.taps.length) { const g = (t - BLX.taps[BLX.taps.length - 1]) / fms, k = Math.round((g - 48) / 24);
      if (k < 0 || Math.abs(g - (48 + 24 * k)) > Math.max(3, 0.01 * g)) { log('blChReject', { at: Math.round(t) }); return; } }
    BLX.taps.push(t);
    if (BLX.seeds) {     // locked: keep the seeds the new shine still fits (as the coin-only lock does)
      const pat = R.patternFromTaps(BLX.taps).pattern, keep = BLX.seeds.filter(s => R.matches(s, pat));
      if (keep.length) { BLX.seeds = keep; const lk = G.hcxBlooperLock(R, BLX.taps, keep, fms, vlag()); lk.seeds = keep; G.hcxSetLock('blooper', lk); return; }
      BLX.seeds = null; G.hcxSetLock('blooper', null); BLX.msg = 'A new shine fit none of the seeds: finding it again.'; BLX.taps = [t];
    }
    const r = blChargeResync(R, BLX.ch, BLX.taps, BLX.visFrom);
    if (r.error) { BLX.taps = [t]; return; }
    log('blChResync', { F: r.F, pattern: r.pattern, n: r.seeds.length, ns: r.ns.slice(0, 8) });
    if (!r.seeds.length) { BLX.msg = 'Turn 2\'s shines fit nothing near the Charge\'s seed (a missed shine?): reading again.'; BLX.taps = [t]; show(); return; }
    if (r.seeds.length > 1) { BLX.cands = { taps: BLX.taps.slice(), r }; BLX.msg = r.seeds.length + ' places on the stream fit: waiting for more shines.'; show(); return; }
    blChLock(r);
  }
  function blChLock(r) {
    const fms = FR(), R = Rr(); BLX.cands = null;
    BLX.seeds = r.seeds; const lk = G.hcxBlooperLock(R, BLX.taps, r.seeds, fms, vlag()); lk.seeds = r.seeds; G.hcxSetLock('blooper', lk);
    BLX.msg = 'Locked: turn 2\'s coin found the seed ' + r.ns[0] + ' steps after the Charge (' + BLX.taps.length + ' shines).'; log('blChLock', { n: r.ns[0], taps: BLX.taps.length }); show();
  }
  // ambiguous places: the coin's silence since the last shine rules some out (checked a few times a second)
  function blChQuiet(now) {
    const c = BLX.cands; if (!c || BLX.taps.length !== c.taps.length) { BLX.cands = null; return; }
    const R = Rr(), el2 = (now - c.taps[c.taps.length - 1]) / FR(), keep = [], ns = [];
    c.r.seeds.forEach((s, i) => { if (blQuietOk(R, s, c.r.pattern, el2)) { keep.push(s); ns.push(c.r.ns[i]); } });
    if (keep.length === c.r.seeds.length) return;
    if (!keep.length) { BLX.cands = null; BLX.msg = 'The coin\'s silence fit no place: reading again.'; BLX.taps = []; show(); return; }
    c.r = Object.assign({}, c.r, { seeds: keep, ns }); log('blChQuiet', { left: keep.length });
    if (keep.length === 1) blChLock(c.r); else { BLX.msg = keep.length + ' places on the stream fit: waiting for more shines.'; show(); }
  }
  const oShine = G.hcxShine, oBack = G.hcxCoinBack, oStatus = G.hcxStatus, oFrame = G.hcxFrame;
  if (oFrame) G.hcxFrame = function (t) { if (chargeMode() && BLX.cands && (!BLX.qt || t - BLX.qt > 250)) { BLX.qt = t; blChQuiet(t); } return oFrame.apply(this, arguments); };
  if (oShine) G.hcxShine = function (t) { if (chargeMode() && BLX.ch) return blChShine(t); return oShine.apply(this, arguments); };
  // the coin hidden (the Charge, the partner's and Blooper's turns): turn 2's pattern starts again; the Charge's seed stays
  if (oBack) G.hcxCoinBack = function (ms) { if (chargeMode() && BLX.ch && (ms == null || ms >= 800)) { BLX.taps = []; BLX.seeds = null; BLX.cands = null; BLX.visFrom = ms == null ? null : performance.now() - 900; /* coinBack runs ~1 s after the coin is back */ } return oBack.apply(this, arguments); };
  if (oStatus) G.hcxStatus = function () {
    const s = oStatus.apply(this, arguments); if (!chargeMode()) return s;
    const parts = s.split('<br>'), head = parts[0], rest = parts.slice(2).join('<br>'), c = core(), C = c ? c.CHG() : null;
    let m;
    if (!BLX.ch) m = 'Charge read: on turn 1 use Mario\'s Charge (Jump, then Charge, hand on Mario) with the battle in view; the page reads its rays (a few seconds after them); turn 2\'s coin then finds the seed again (Blooper read: Coin only reads the coin alone, ~40 s). '
      + (C && C.prof && C.prof.id === 'bl' && C.state !== 'idle' ? 'Reader: ' + C.state + '. ' : '') + (BLX.msg || '');
    else if (!G.HCX.blooper) m = BLX.msg + ' Do the partner\'s turn and let Blooper act; on turn 2 stay on Mario\'s menu with the coin in view: 2-6 shines find the seed again. Set Enemy HP left to Blooper\'s HP now (30 minus your partner\'s damage).';
    else m = BLX.msg + ' Go to the Power Bounce target screen and press Plan &amp; beep (or Space); press A on the last beep. First-hit damage ' + (el('hc-dmg0') ? el('hc-dmg0').value : 3) + ' (' + (G.hcBoots ? G.hcBoots() : 'normal') + ' Boots + ' + (BLX.chg === 'charge' ? 'Charge 2' : 'Super Charge 3') + ').';
    return head + '<br>' + m + (rest ? '<br>' + rest : '');
  };
  if (typeof document !== 'undefined') setTimeout(function wire() {
    const dm = el('hc-dm'); if (!dm) return setTimeout(wire, 300);
    if (!el('hc-blmode')) {
      const lab = document.createElement('label'); lab.className = 'f'; lab.appendChild(document.createTextNode('Blooper read'));
      const sel = document.createElement('select'); sel.id = 'hc-blmode';
      for (const [v, txt] of [['charge', 'Charge read (fast)'], ['coin', 'Coin only (~40 s)']]) { const o = document.createElement('option'); o.value = v; o.textContent = txt; sel.appendChild(o); }
      sel.value = BLX.mode; lab.appendChild(sel); dm.parentNode.parentNode.insertBefore(lab, dm.parentNode);
      sel.addEventListener('change', () => { BLX.mode = sel.value; LS('mode', sel.value); resetCh(''); G.hcxSetLock('blooper', null); show(); });
    }
    if (!el('hc-blchg')) {     // which Charge the runner uses on turn 1: its burst and its damage bonus differ
      const lab = document.createElement('label'); lab.className = 'f'; lab.appendChild(document.createTextNode('Charge used'));
      const sel = document.createElement('select'); sel.id = 'hc-blchg';
      for (const [v, txt] of [['charge', 'Charge (1 FP, +2)'], ['super', 'Super Charge (4 FP, +3)']]) { const o = document.createElement('option'); o.value = v; o.textContent = txt; sel.appendChild(o); }
      sel.value = BLX.chg; lab.appendChild(sel); dm.parentNode.parentNode.insertBefore(lab, dm.parentNode);
      sel.addEventListener('change', () => { BLX.chg = sel.value; LS('chg2', sel.value); if (G.__hcStratSetDmg) G.__hcStratSetDmg(); resetCh(''); G.hcxSetLock('blooper', null); show(); });
    }
    const rs = el('hc-reset'); if (rs) rs.addEventListener('click', () => resetCh('Reset.'));
    const bs = el('hc-boss'); if (bs) bs.addEventListener('change', () => resetCh(''));
  }, 0);
  G.__blCharge = { blChargeResync, blQuietOk, resetCh, BL_WIN, BL_CHG_PLUS, BL_SUPER_PLUS };
})(typeof window !== 'undefined' ? window : globalThis);
