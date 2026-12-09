/* High Caps boss models for Blooper and Lakilester, in charge_live/high_caps.js's interface (HC_BOSSES[id]:
 * states(now), bounces(o, d), frameNow(now), pressT(d)). Load after high_caps.js, laki_model.js, laki_flowers.js and
 * powerbounce/blmodel.js. The lock pipelines hand their result to hcxSetLock(id, lock):
 *   lock = { t0: page ms of game frame 0, rate: ms per game frame, cands: [{ w, s, nf?, nc, f0 }] }  (s = seed at the start of frame f0)
 * Lakilester: the flower tracker + lakiFlowerSearch (laki_flowers.js) give cands with f0 = the first seen spawn, nf = f0, nc.
 * Blooper: the High Power Bounce Manipulator's coin lock (powerbounce/hpbm_template.html: st.lock / st.base) gives one seed at
 * frame 0 with its next coin frame; blBounces counts from frame 0 (blmodel.js, emulator-matched; threshold 90, 97 with Dodge Master). */
(function (G) {
  const HCX = G.HCX = G.HCX || { laki: null, blooper: null };
  G.hcxSetLock = (id, lock) => { HCX[id] = lock; };
  const H = () => (typeof hcDmg0 === 'function' ? { hcDmg0, hcHp } : (G.__hc || {}));
  const dmg0 = () => (H().hcDmg0 ? H().hcDmg0() : 1), hp = () => (H().hcHp ? H().hcHp() : Infinity);
  /* Press offset learned from the runner's own presses (12-08 console: Blooper 16:13 planned 164, pressed 165; 16:56 planned 170,
   * pressed 172 - both found from the bounce count on the true seed, about 1.75 frames late). After each beeped plan the target-A
   * bar hide is read (V.hudGone); it comes HC_PRESS_LAT ms after the beep's target time on an on-time press (fitted on those two:
   * 297 / 306 ms at +1.4 / +1.7 frames). The mean of the last 8 errors (each clipped to +-3) moves the beeps earlier. */
  const HC_PRESS_LAT = 250, PB_KEY = 'hc-pressbias-v1', PB_SEED = [1.4, 1.7, 0.96];     // + 12-09 14:35 (bar hide 282 ms after the beep target: +0.96; pressed 153 for 154 with the 1.55 offset)
  const pbLoad = () => { try { const a = JSON.parse(localStorage.getItem(PB_KEY) || 'null'); return Array.isArray(a) ? a : PB_SEED.slice(); } catch (e) { return PB_SEED.slice(); } };
  const pbBias = () => { if (G.__hcNoPressBias) return 0; const a = pbLoad().slice(-8); return a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0; };
  G.hcPressBias = pbBias;
  G.hcPressErr = (hideT, tBeep, rate) => ((hideT - tBeep) - HC_PRESS_LAT) / (rate || 33.43);
  G.hcPressLearn = err => { const a = pbLoad(); a.push(Math.max(-3, Math.min(3, err))); try { localStorage.setItem(PB_KEY, JSON.stringify(a.slice(-8))); } catch (e) {} return pbBias(); };
  const clock = id => ({ frameNow: now => (HCX[id] ? (now - HCX[id].t0) / HCX[id].rate : -1e9), pressT: d => (HCX[id] ? HCX[id].t0 + (d - pbBias()) * HCX[id].rate : 0) });
  // watch the beeps and the following bar hide (page only)
  if (typeof window !== 'undefined' && typeof document !== 'undefined' && !window.__hcPbWatch) {
    window.__hcPbWatch = true; let last = null, hide0 = 0;
    const wrap = () => { const P = window.__hcPage; if (!P || P.__pbWrapped || typeof P.playBeeps !== 'function') return; const pb0 = P.playBeeps; P.__pbWrapped = true; window.__hcPbWrapped = true;     // (High Caps' beeps all go through __hcPage)
      P.playBeeps = function (t) { const r = pb0.apply(this, arguments); if (r !== false && typeof t === 'number') last = { t, rate: (HCX.blooper || HCX.laki || {}).rate || 33.43 }; return r; }; };
    // v258 console 12-09 14:35: no hcPress line was ever logged - the page's V and slog live in the page script's own scope, not on the
    // window, so `typeof V` was 'undefined' here and nothing was learned; read them through window.__tot / __hcPage
    const PV = () => (window.__tot && window.__tot.V) || null;
    const plog = (e, d) => { const P = window.__hcPage; if (P && typeof P.slog === 'function') P.slog(e, d); else if (window.__tot && window.__tot.v106) window.__tot.v106.SLOG.push(Object.assign({ t: Math.round(performance.now()), ev: e }, d)); };
    setInterval(() => { try { wrap(); const V = PV(); if (!V || !V.hudGone || V.hudGone === hide0) return; hide0 = V.hudGone; if (!last || !(V.hudWasUp > 600)) return;
      const dt = V.hudGone - last.t; if (dt < -400 || dt > 1500) return; const err = G.hcPressErr(V.hudGone, last.t, last.rate), b0 = pbBias(), b1 = G.hcPressLearn(err); last = null;
      plog('hcPress', { err: +err.toFixed(2), bias: +b0.toFixed(2), biasNext: +b1.toFixed(2), dt: Math.round(dt) }); } catch (e) {} }, 50);
  }
  const laki = Object.assign({ name: 'Lakilester', supported: true, live: true,
    states: () => (HCX.laki ? HCX.laki.cands : []),
    bounces: (o, d) => G.LAKI_MODEL.bounces({ s: o.s, nf: o.nf, nc: o.nc }, o.f0, d, dmg0(), hp()) }, clock('laki'));
  const blooper = Object.assign({ name: 'Blooper', supported: true, live: true,
    states: () => (HCX.blooper ? HCX.blooper.cands : []),
    bounces: (o, d) => { const kill = (() => { let n = 0, s = 0; const h = hp(), d0 = dmg0(); while (s < h && n < 200) { s += Math.max(1, d0 - n); n++; } return n; })();
      return G.blBounces(o.s, d, { coinNext: o.nc, dm: !!(o.dm || G.hcxDM), dmg0: dmg0(), kmax: Math.max(1, kill - 2) }); } }, clock('blooper'));
  const HB = typeof HC_BOSSES !== 'undefined' ? HC_BOSSES : (G.__hc && G.__hc.HC_BOSSES);
  if (HB) { HB.laki = Object.assign(HB.laki || {}, laki); HB.blooper = Object.assign(HB.blooper || {}, blooper); }
  G.HCX_BOSSES = { laki, blooper };
})(typeof window !== 'undefined' ? window : globalThis);
