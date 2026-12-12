/* High Caps, Lakilester "Super Charge read": turn 1 Mario's Super Charge (badge 0x10C, +3) is read from its rays by the page's Charge
 * reader with the Lakilester profile (high_caps/hc_lkcharge.js: the background flowers' draws are part of the kernel's stage 2,
 * kernel.c lkfull), and turn 2's flowers find the seed again a known distance further on the same stream, from 3 flowers instead of
 * the 8 the flowers alone need; the Power Bounce is then planned as the flowers-only lock's (hc_live.js), first hit 4 (Normal Boots
 * 1 + Super Charge 3; emulator: 4, 3, 2, 1, 1, ... and laki_model.bounces matched 14 of 14 runs, laki_charge/lc_pb.py).
 * Emulator facts (high_caps/README.md, "Lakilester Super Charge read"; laki_charge/lc_turn.py, 16 turns):
 *  - after the rays, the popup, the partner's Do Nothing and Lakilester's turn draw: flowers (4 per spawn), the coin, the step, and
 *    31-38 draws of Lakilester's attack (an effect and the hit's shards) at partner confirm + 47 .. + 102; Mario's menu at + 147.
 *  - so turn 2's first tracked spawn (rays frame F) starts n steps after the rays' end state (frame 48) with
 *    n - (F - 48) = 74 .. 96 on 16 turns, ~35 + (F - 48) / 6 (the attack plus the flowers' and the coin's draws): searched over
 *    n = 35 + (F - 48) * 7 / 6 +- LK_WIN and every coin phase with laki_search.js's check (x +-8, frames +-4, the coin's shines). */
(function (G) {
  const LK_WIN = 26, LK_NEED = 3, LK_GIVEUP = 7;
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem('hc-lk-' + k); localStorage.setItem('hc-lk-' + k, v); } catch (e) { return null; } };
  const LKX = G.LKX = { mode: LS('mode') || 'charge', ch: null, msg: '', tries: 0 };
  const el = id => (typeof document !== 'undefined' ? document.getElementById(id) : null);
  const bossNow = () => { const e = el('hc-boss'); return e ? e.value : (G.__lkBoss || ''); };
  const chargeMode = () => bossNow() === 'laki' && LKX.mode === 'charge';
  const vlag = () => { const e = el('s-vlag'); return e ? +e.value || 0 : 0; };
  const log = (ev, o) => { if (G.__tot && G.__tot.v106 && G.__tot.v106.SLOG) G.__tot.v106.SLOG.push(Object.assign({ t: Math.round(performance.now()), ev }, o)); };
  const show = () => { if (G.__hc && G.__hc.hcShow) G.__hc.hcShow(); };
  const adv = s => (Math.imul(s, 0x5D588B65) + 1) >>> 0;
  const fwd = (s, n) => { for (let i = 0; i < n; i++) s = adv(s); return s; };
  /* the rays' end states: the best hypotheses' seeds at the start of rays frame 48 (kernel.c lkend), the same state once */
  function ends(hyps, seed) {
    const out = []; for (const h of hyps || []) { const s = h.s48 >>> 0; if (!out.some(o => o.s === s)) out.push({ s, nc48: h.nc48, sc: h.sc, f1: h.f1, q: h.q }); if (out.length >= 6) break; }
    return out;
  }
  /* turn 2: obs (tracked spawns, frames in the tracker's numbering, a run of consecutive spawns), coins (shine draw frames, same
   * numbering), F = obs[0]'s rays frame. Every place n on each end state's stream x every coin phase that fits all the flowers. */
  /* the coin draws every 24 or 48 frames all through the turn (also while the HUD is hidden, as at Blooper; 16 of 16 logged turns kept
   * one residue mod 24), so a state's next coin frame (on the rays' clock) must sit on the rays' end state's residue, +-LK_COIN_TOL
   * (the page clock): of the 48 coin phases ~2-4 stay */
  const LK_COIN_TOL = 1;
  function coinOk(e, ncRays) { if (e.nc48 == null) return true; const d = (((ncRays - e.nc48) % 24) + 24) % 24; return Math.min(d, 24 - d) <= LK_COIN_TOL + 0.5; }
  function lkResync(E, F, obs, coins, opts) {
    opts = opts || {}; const W = opts.win || LK_WIN, TX = opts.TX || 8, TR = opts.TR || 4, chk = G.lakiCheck || (typeof require === 'function' ? require('./laki_search.js').lakiCheck : null);
    const O = obs, R = O.map(o => o.f - O[0].f), c0 = Math.round(35 + (F - 48) * 7 / 6), c1 = Math.round((F - 48) * 7 / 6), lo = opts.lo != null ? Math.max(0, opts.lo) : Math.max(0, c1 - W), hi = opts.hi != null ? opts.hi : c0 + W, out = [], seen = new Set();     // (v17: opts.lo / hi: the anchored re-find, hc_live.js)     // (c1: flowers still before Lakilester's turn - the popup, the partner's menu: no attack draws yet)
    for (const e of E) { let s = fwd(e.s, lo);
      for (let n = lo; n <= hi; n++, s = adv(s)) for (let ph = 0; ph < 48; ph++) { const c = chk(s, ph, O, R, TX, TR, coins && coins.length ? coins : null);
        if (c && coinOk(e, c.nc + F - O[0].f)) { const k = c.s + ':' + c.nc; if (!seen.has(k)) { seen.add(k); out.push(Object.assign(c, { n, ph })); } } } }
    if (out.some(c => c.coinHits != null)) { const b = Math.max(...out.map(c => c.coinHits || 0)); return { cands: out.filter(c => (c.coinHits || 0) >= b), lo, hi, all: out.length }; }
    return { cands: out, lo, hi, all: out.length };
  }
  G.__hcLk = {
    wants: () => chargeMode() && !LKX.ch,
    onLock(seed, hyps, t0, rate) {
      const E = ends(hyps, seed); if (!E.length) { LKX.msg = 'Super Charge read: seed ' + seed.toString(16).padStart(8, '0') + ' but no end state (reading the flowers alone).'; show(); return; }
      LKX.ch = { seed, E, t0, rate, at: performance.now() }; LKX.tries = 0; LKX.back = false;
      const d = el('hc-dmg0'); if (d) { const v = G.hcStratDmg0 ? G.hcStratDmg0('laki') : 4; if (+d.value !== v) { d.value = v; d.dispatchEvent(new Event('change')); } }
      LKX.msg = 'Super Charge read: seed ' + seed.toString(16).padStart(8, '0') + '.'; log('lkChargeLock', { seed: seed.toString(16), ends: E.length, f1: E[0].f1, q: E[0].q }); show();
    },
    need: () => (chargeMode() && LKX.ch ? LK_NEED : null),
    search(obs, coins, T0, rate) {
      if (!(chargeMode() && LKX.ch)) return null;
      // the longest run of the latest flowers that fits (a run that straddles Lakilester's attack fits neither place: page test 12-09, the
      // re-find waited ~10 s for the run's head to pass the attack)
      const ch = LKX.ch, t1 = performance.now(); let r = null, F = 0, i0 = 0;
      for (let i = 0; i + LK_NEED <= obs.length; i++) { F = (T0 + obs[i].f * rate - vlag() - ch.t0) / ch.rate; r = lkResync(ch.E, F, obs.slice(i), coins); i0 = i; if (r.cands.length) break; }
      const nObs = obs.length; obs = obs.slice(i0); LKX.tries++;
      log('lkResync', { F: Math.round(F), obs: obs.length, n: r.cands.length, lo: r.lo, hi: r.hi, ns: r.cands.slice(0, 6).map(c => c.n), ms: Math.round(performance.now() - t1) });
      if (r.cands.length) LKX.msg = 'Turn 2\'s flowers found the Super Charge\'s stream (' + r.cands.length + ' state' + (r.cands.length > 1 ? 's' : '') + ', ' + obs.length + ' flowers).';
      else if (nObs >= LK_GIVEUP && LKX.back) { LKX.ch = null; LKX.msg = 'Turn 2\'s flowers fit nothing near the Super Charge\'s stream: reading the flowers alone.'; }
      else LKX.msg = 'Turn 2\'s flowers fit nothing near the Super Charge\'s stream yet (a misread flower?): reading on.';
      return Promise.resolve({ cands: r.cands.map(c => ({ s: c.s, nf: c.nf, nc: c.nc, f0: c.f0, err: c.err, coinHits: c.coinHits })) });
    }
  };
  function resetCh(why) {
    LKX.ch = null; LKX.msg = why || ''; LKX.tries = 0;
    const c = G.__hcLkCore; if (c) { const C = c.CHG(); if (C.prof && C.prof.id === 'lk' && C.state !== 'idle') c.reset('lakilester ' + (why || 'reset')); }
  }
  /* 12-09 page test (a whole Super Charge -> turn 2 render through the capture simulation): the tracker keeps reading flowers through the
   * popup, the partner's menu and Lakilester's turn (the coin hidden: the read restarts only when it comes back), so runs of flowers that
   * straddle the attack fit neither place and the 7-flower give-up fired before turn 2's menu. Give up only on turn 2's own flowers: after
   * the coin came back from an action (> 4 s hidden, hc_live.js resets the tracker then) */
  const oBack = G.hcxCoinBack;
  if (oBack) G.hcxCoinBack = function (ms) { if (LKX.ch && (ms == null || ms > 4000)) LKX.back = true; return oBack.apply(this, arguments); };
  const oStatus = G.hcxStatus;
  if (oStatus) G.hcxStatus = function () {
    const s = oStatus.apply(this, arguments); if (!chargeMode()) return s;
    const parts = s.split('<br>'), head = parts[0], rest = parts.slice(2).join('<br>'), c = G.__hcLkCore, C = c ? c.CHG() : null;
    let m;
    if (!LKX.ch && !(G.HCX && G.HCX.laki)) m = 'Super Charge read: on turn 1 use Mario\'s Super Charge (Jump, then Super Charge) with the battle in view; the page reads its rays (a few seconds after them); on turn 2 stay on Mario\'s menu: 3 flowers (~3 s) find the seed again (Lakilester read: Flowers only needs ~8). '
      + (C && C.prof && C.prof.id === 'lk' && C.state !== 'idle' ? 'Reader: ' + C.state + (C.why ? ' (' + C.why + ')' : '') + '. ' : '') + (LKX.msg || '');
    else if (!(G.HCX && G.HCX.laki)) m = LKX.msg + ' Do the partner\'s turn and let Lakilester act; on turn 2 stay on Mario\'s menu with the battle in view: 3 flowers find the seed again.';
    else m = (LKX.msg || '') + ' Go to the Power Bounce target screen and press Plan &amp; beep (or Space); press A on the last beep. First-hit damage ' + (el('hc-dmg0') ? el('hc-dmg0').value : 4) + ' (' + (G.hcBoots ? G.hcBoots() : 'normal') + ' Boots + Super Charge 3).';
    return head + '<br>' + m + (rest ? '<br>' + rest : '');
  };
  if (typeof document !== 'undefined') setTimeout(function wire() {
    const dm = el('hc-dm'); if (!dm) return setTimeout(wire, 300);
    if (!el('hc-lkmode')) {
      const lab = document.createElement('label'); lab.className = 'f'; lab.appendChild(document.createTextNode('Lakilester read'));
      const sel = document.createElement('select'); sel.id = 'hc-lkmode';
      for (const [v, txt] of [['charge', 'Super Charge read (T1, fast)'], ['flowers', 'Flowers only (~8 flowers)']]) { const o = document.createElement('option'); o.value = v; o.textContent = txt; sel.appendChild(o); }
      sel.value = LKX.mode; lab.appendChild(sel); dm.parentNode.parentNode.insertBefore(lab, dm.parentNode);
      sel.addEventListener('change', () => { LKX.mode = sel.value; LS('mode', sel.value); resetCh(''); G.hcxSetLock('laki', null); show(); });
    }
    const rs = el('hc-reset'); if (rs) rs.addEventListener('click', () => resetCh('Reset.'));
    const bs = el('hc-boss'); if (bs) bs.addEventListener('change', () => resetCh(''));
  }, 0);
  G.__lkCharge = { lkResync, ends, resetCh, LK_WIN, LK_NEED };
})(typeof window !== 'undefined' ? window : globalThis);
