/* High Caps, Final Bowser phase 2 with the runner's strat: T1 Peach Beam + Do Nothing, T2 Super Charge + Do Nothing, T3 Power Bounce
 * (boss "Final Bowser phase 2", Phase 2 read = "Super Charge on T2", the default). Loaded by build_hc.py after hc_fb2.js and hc_fb2sc.js.
 *  1. T2: the Super Charge's rays lock the seed (the engine's fb2 profile, hc_fb2sc_core.js; the Star Rod aura is gone after T1's Peach Beam).
 *  2. The partner's Do Nothing and Bowser's turn 2 are carried (HCFB2SC.Tracker: every Do Nothing frame a hypothesis, Bowser's AI with turn
 *     2's vars, the Close Call roll / the hit / the KO and Life Shroom to the T3 menu: nbg_model.js, emulator-exact), checked against every
 *     coin shine from the lock on (the coin stays in view through the partner's menu, Bowser's turn and the T3 menu).
 *  3. T3: the turn-3 states go to the coin + lightning lock's slot (hcxSetLock('fb2c')), so Route test / Max / Caps / the strip plan the
 *     Power Bounce from them (hc_fb2.js's model: the boots' rhythm, first-hit damage 2 with Normal Boots + Super Charge on Bowser's defence 2).
 * Other turn orders: "Coin + lightning" (hc_fb2.js, Mario not charged). */
(function (G) {
  'use strict';
  const SC = G.HCFB2SC; if (!SC || typeof document === 'undefined') return;
  const P = () => G.__hcPage || null, HC = () => G.__hc || null;
  const slog = (e, d) => { const p = P(); if (p) p.slog(e, d); };
  const num = k => (P() ? P().num(k) : 0);
  const el = id => document.getElementById(id);
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem('hc-' + k); localStorage.setItem('hc-' + k, v); } catch (e) { return null; } return null; };
  const X = G.HCSCX = { lock: null, T: null, taps: [], hid: [], hidFrom: null, msg: '', tick: 0, set: 0, best: null, fNow: null };
  /* v39 (the runner: "why are there two final bowser reads. shouldnt it just be one on the page"): one entry, "Final Bowser phase 2", runs
   * every read at once - the coin + lightning read (hc_fb2.js) while no Super Charge is locked, the Super Charge read (its rays) and its
   * carry through the partner's Do Nothing and Bowser's turn (this file) once one is - and plans from whichever holds the 'fb2c' slot.
   * The two never hold it together: a Super Charge hides the coin (an action), which starts the coin read over, and the coin read takes
   * no shines while the Super Charge's carry runs. The old 'Super Charge read (Lakilester out)' entry (the timer's T6 flow) needed
   * Lakilester's Do Nothing read off a saved Strategies screen, which the High Caps page never had: none of its six phase 2 logs
   * (12-17 .. 12-20) has a screen close, so its T7 plan never came (12-20 09:01: locked, 36 s on the target screen, no plan).
   * window.__hcFb2Split: the two entries and the Phase 2 read select as in v38 */
  const merged = () => !G.__hcFb2Split;
  const mode = () => { if (merged()) return 'both'; const e = el('hc-p2read'); return e && e.value === 'coin' ? 'coin' : 'sc'; };
  const on = () => { const h = HC(); return !!h && h.hcBoss() === 'fb2c' && mode() !== 'coin'; };
  const LAGS = [[0, 0.75], [1, 0.25]], MAXC = 160, RELOCK_MS = 90000;
  const frameOf = t => (t - X.lock.t0) / X.lock.rate;
  const drawOf = t => frameOf(t) - 6 - (num('vlag') || 0) / X.lock.rate;
  function reset(why) {
    X.lock = null; X.T = null; X.kids = 0; X.taps = []; X.hid = []; X.hidFrom = null; X.best = null; X.msg = why || '';
    if (G.hcxSetLock && on()) G.hcxSetLock('fb2c', null);
    G.__hcChargeSeen = false;
  }
  G.__hcSc = {
    on, wants: () => on() && (!X.lock || performance.now() - X.lock.at > RELOCK_MS),     // a later Super Charge (the next attempt) reads afresh
    onLock(L) {
      reset(''); X.lock = Object.assign({ at: performance.now() }, L); X.T = true; X.wBusy = false; G.__hcChargeSeen = true;
      const d = el('hc-dmg0'), v = SC.dmg0Of(G.hcBoots ? G.hcBoots() : 'normal', 3); if (d && +d.value !== v) { d.value = v; d.dispatchEvent(new Event('change')); }
      X.msg = 'Super Charge read: ' + L.hyps.length + ' state' + (L.hyps.length === 1 ? '' : 's') + (L.seed != null ? ' (seed ' + L.seed.toString(16).padStart(8, '0') + ')' : '') + '.';
      slog('hcScStart', { hyps: L.hyps.length, t0: Math.round(L.t0), rate: +L.rate.toFixed(3) });
    },
    noLock(why) { X.msg = 'The Super Charge read gave no states (' + why + ').'; },
    reset, X, SC
  };
  /* the coin in view for a draw on frame f: no hidden picture over its flash (pictures f + 2 .. f + 10 on the lock's clock) */
  const vis = f => { if (X.hidFrom != null && f + 10 >= X.hidFrom) return false; for (const [a, b] of X.hid) if (f + 10 >= a && f + 2 <= b) return false; return true; };
  const near = f => { for (const d of X.taps) if (d - f >= SC.TOL[0] && d - f <= SC.TOL[1]) return true; return false; };
  /* the tracker runs in a worker (its turn hypotheses take 10-40% of a core in the first seconds after the Do Nothing; on the page's own
   * thread it dropped pictures): each tick posts the evidence so far and the frame, the reply carries the T3 states */
  const WSRC = `
  let T = null;
  self.onmessage = e => { const m = e.data;
    if (m.init) { T = HCFB2SC.Tracker(m.hyps, m.opts); self.postMessage({ init: true }); return; }
    if (!T) return;
    const t1 = Date.now(), hid = m.hid, hf = m.hidFrom, taps = m.taps, TOL = HCFB2SC.TOL;
    const vis = f => { if (hf != null && f + 10 >= hf) return false; for (const [a, b] of hid) if (f + 10 >= a && f + 2 <= b) return false; return true; };
    const near = f => { for (const d of taps) if (d - f >= TOL[0] && d - f <= TOL[1]) return true; return false; };
    HCFB2SC.advance(T, m.fNow, m.fObs, { vis, near, bolts: m.bolts, taps });
    const r = HCFB2SC.states(T, m.fNow), S = r.S.slice().sort((a, b) => b.w - a.w).slice(0, m.max), atk = {};
    for (const o of r.S) { const k = o.atk + (o.ko ? ' (KO)' : ''); atk[k] = (atk[k] || 0) + o.w; }
    self.postMessage({ id: m.id, fNow: m.fNow, S, n: r.S.length, pDone: r.pDone, atk, kids: T.kids.length, idle: T.idle.length, spawned: T.spawned, merged: T.merged, ms: Date.now() - t1 });
  };`;
  function worker() {
    if (X.w) return X.w;
    const p = P(); if (!p || typeof G.HCSC_WORKER_SRC !== 'string' || typeof Worker === 'undefined') return null;
    const url = URL.createObjectURL(new Blob([p.coreText + '\n' + G.HCSC_WORKER_SRC + '\n' + WSRC], { type: 'text/javascript' }));
    X.w = new Worker(url); X.wBusy = false; X.wId = 0;
    X.w.onmessage = e => { const m = e.data; if (m.init) return; X.wBusy = false; if (m.id === X.wLock) got(m); };
    X.w.onerror = e => { X.wBusy = false; slog('hcScError', { msg: 'worker: ' + String(e && e.message || e).slice(0, 160) }); };
    return X.w;
  }
  function got(m) {
    const S = m.S;
    if (S.length && m.pDone >= 0.5) {
      const cands = [];
      for (const o of S) for (const [l, wl] of LAGS) cands.push({ w: o.w * wl, s: o.s, nc: o.nc + l, f0: o.f0 + l, p130: o.ph[0] - l, p220: o.ph[1] - l });
      const key = cands.length + ':' + S[0].s + ':' + S[0].w.toFixed(3);
      if (key !== X.set) { X.set = key; G.hcxSetLock('fb2c', { t0: X.lock.t0, rate: X.lock.rate, cands, sc: true }); }
      X.best = { n: m.n, top: S[0].w, pDone: m.pDone, atk: m.atk };
    } else if (X.best) { X.best = null; X.set = 0; G.hcxSetLock('fb2c', null); }
    X.kids = m.kids;
    if (++X.tick % 10 === 0) slog('hcScTick', { fNow: m.fNow, kids: m.kids, idle: m.idle, spawned: m.spawned, merged: m.merged, done: m.n, pDone: +m.pDone.toFixed(3), top: X.best ? +X.best.top.toFixed(3) : null, ms: m.ms, taps: X.taps.length });
  }
  function tick(t) {
    if (!X.lock) return;
    const W = worker(); if (!W || X.wBusy) return;
    if (X.wLock !== X.lock.at) { X.wLock = X.lock.at; W.postMessage({ init: true, hyps: X.lock.hyps, opts: { ncAll: true } }); }
    const fNow = Math.floor(frameOf(t)), fObs = Math.floor(frameOf(t) - 6 - SC.TOL[1] - 2); X.fNow = fNow;
    const bolts = ((G.HCFB2X && G.HCFB2X.bolts) || []).map(b => frameOf(b));     // (hc_fb2.js's purple-bolt onsets, on the lock's picture frames)
    X.wBusy = true; W.postMessage({ id: X.wLock, fNow, fObs, taps: X.taps, hid: X.hid, hidFrom: X.hidFrom, bolts, max: Math.floor(MAXC / LAGS.length) });
  }
  const oShine = G.hcxShine, oFrame = G.hcxFrame, oBack = G.hcxCoinBack, oStatus = G.hcxStatus;
  G.hcxShine = function (t) { if (!on()) return oShine && oShine.apply(this, arguments); if (X.lock) { X.taps.push(drawOf(t)); if (X.taps.length > 400) X.taps.shift(); }
    else if (mode() === 'both') return oShine && oShine.apply(this, arguments); };     // v39: no Super Charge lock: the coin + lightning read
  G.hcxFrame = function (t, present) {
    if (on() && X.lock) {
      const f = frameOf(t);
      if (!present && X.hidFrom == null) X.hidFrom = f; else if (present && X.hidFrom != null) { X.hid.push([X.hidFrom, f]); if (X.hid.length > 200) X.hid.shift(); X.hidFrom = null; }
      if (!X.lastT || t - X.lastT > 150) { X.lastT = t; try { tick(t); } catch (e) { slog('hcScError', { msg: String(e && e.message || e).slice(0, 160) }); } }
    }
    if (oFrame) return oFrame.apply(this, arguments);     // (hc_fb2.js -> hc_live.js: the plan on the target screen)
  };
  G.hcxCoinBack = function (ms) { if (on() && !(mode() === 'both' && !X.lock)) return; return oBack && oBack.apply(this, arguments); };
  G.hcxStatus = function () {
    if (!on()) return oStatus ? oStatus.apply(this, arguments) : '';
    if (mode() === 'both' && !X.lock) { const cs = oStatus ? oStatus.apply(this, arguments) : '';     // v39: both reads run: the coin + lightning one's progress, then how a Super Charge locks
      const C = typeof window.__tot !== 'undefined' && window.__tot.v106 ? window.__tot.v106.CHG() : null;
      return cs.replace('<b>Final Bowser phase 2 (coin + lightning)</b>', '<b>Final Bowser phase 2</b> (every read on: coin + lightning, Super Charge)') + '<br>Or the strat: T1 Peach Beam + the partner\'s Do Nothing, T2 Super Charge with the battle in view (its rays lock the seed; the Do Nothing and Bowser\'s turn are carried on the coin, no beep), T3 Power Bounce.' + (C && C.state && C.state !== 'idle' ? ' Super Charge reader: ' + C.state + '.' : '') + (X.msg ? ' ' + X.msg : ''); }
    const h = HC(), pc = x => Math.round(100 * x) + '%', L = G.HCX && G.HCX.fb2c;
    let s = '<b>Final Bowser phase 2 (Super Charge on T2)</b> · ' + (h && h.hcMode() === 'max' ? 'Max mode' : 'Route test') + ' · ' + (h && h.hcHp() < Infinity ? 'kill at ' + h.hcHp() + ' HP' : 'no HP limit') + ', first hit ' + (h ? h.hcDmg0() : 2) + '.<br>';
    if (!X.lock) { const C = typeof window.__tot !== 'undefined' && window.__tot.v106 ? window.__tot.v106.CHG() : null;
      s += 'T1: Peach Beam (it removes Bowser\'s Star Rod aura) and the partner\'s Do Nothing. T2: Super Charge with the battle in view: its rays lock the seed. ' + (C && C.state && C.state !== 'idle' ? 'Reader: ' + C.state + '. ' : '') + (X.msg || '') + (G.__hcAura && G.__hcAura.st.msg ? ' <b>' + G.__hcAura.st.msg + '</b>' : ''); }
    else if (!L) s += X.msg + ' Now the partner\'s Do Nothing whenever you like (no beep) and let Bowser act; keep the coin in view. ' + (X.kids ? 'Following ' + X.kids + ' turn hypotheses.' : 'Waiting for the Do Nothing.');
    else { const B = X.best || {}, atk = Object.entries(B.atk || {}).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, w]) => k + ' ' + pc(w)).join(', ');
      s += 'Turn 3: ' + (B.n || 0) + ' state' + (B.n === 1 ? '' : 's') + ' (the likeliest ' + pc(B.top || 0) + '; Bowser\'s turn 2: ' + atk + '). Go to the Power Bounce target screen; ' + (h && h.hcMode() === 'max' ? 'Max mode lists the frames below.' : 'the plan and its beeps come there (or press Plan & beep).'); }
    const pl = G.HCXL && G.HCXL.plan; if (L && pl && pl.id === 'fb2c' && !pl.none) s += '<br>Target A on frame ' + pl.d + ': ' + (pl.n != null ? pl.n + ' bounces on that frame, ' : '') + pl.g + ' or more ' + pc(pl.p) + ' (perfect ' + pc(pl.pp) + ').';
    return s;
  };
  setTimeout(function wire() {
    const bs = el('hc-boss'); if (!bs) return setTimeout(wire, 300);
    let sel = el('hc-p2read');
    if (!sel) { const lab = document.createElement('label'); lab.className = 'f'; lab.appendChild(document.createTextNode('Phase 2 read')); sel = document.createElement('select'); sel.id = 'hc-p2read';
      for (const [v, txt] of [['sc', 'Super Charge on T2 (the strat)'], ['coin', 'Coin + lightning (Mario not charged)']]) { const o = document.createElement('option'); o.value = v; o.textContent = txt; sel.appendChild(o); }
      lab.appendChild(sel); bs.parentNode.parentNode.insertBefore(lab, bs.parentNode.nextSibling); }
    const sv = LS('p2read-v1'); if (sv === 'coin' || sv === 'sc') sel.value = sv;
    const show = () => { const lab = sel.parentNode; if (lab) lab.hidden = merged() || bs.value !== 'fb2c'; };
    sel.addEventListener('change', () => { LS('p2read-v1', sel.value); reset(''); if (G.HCFB2X && G.HCFB2X.reset) G.HCFB2X.reset(''); if (G.HCXL) G.HCXL.plan = null; if (HC()) HC().hcShow(); });
    bs.addEventListener('change', () => { reset(''); show(); });
    const rs = el('hc-reset'); if (rs) rs.addEventListener('click', () => reset('Reset.'));
    show();
  }, 0);
})(typeof window !== 'undefined' ? window : globalThis);
