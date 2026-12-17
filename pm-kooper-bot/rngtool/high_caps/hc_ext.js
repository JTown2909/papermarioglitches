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
  /* v17 (12-12 console, Lakilester 12:50 / 12:51 / 12:53: hcPress +10.8 / +9.03 / +8.65 frames, which pulled the one shared offset from
   * 1.14 to 1.92 and so moved every later Blooper beep ~0.8 frame early):
   *  - the bar hide is read later in Lakilester's arena: on the 12:51 video the target screen's name tag goes 314 ms before the page's
   *    barHide there, 169 ms at Blooper (12:44 video) - the HUD slides off over the bright flowers instead of vanishing over the dark
   *    wall - so Lakilester's latency is 250 + 145 = 395 ms (HC_PRESS_LAT_BOSS); the three Laki presses read +4.5 / +2.7 / +2.3 then
   *  - each boss learns its own offset (hc-pressbias-v2-<boss>, seeded from v1's entries that were not clipped at +-3)
   *  - an outlier (|err| > 4, or > 3 from the boss's median once it has 3) is logged but not learned, unless the last 3 outliers agree
   *    (same side, within 2 frames: a real change in the runner's timing), then they are learned together */
  const HC_PRESS_LAT_BOSS = { blooper: 250, laki: 395, fb2c: 250, fb2: 250 }, PB_V2 = 'hc-pressbias-v2-', PB_OUT = 'hc-pressout-v2-';
  const bossId = b => b || (typeof document !== 'undefined' && document.getElementById('hc-boss') ? document.getElementById('hc-boss').value : (G.__hcBossForBias || 'blooper'));
  const lsGet = k => { try { const a = JSON.parse(localStorage.getItem(k) || 'null'); return Array.isArray(a) ? a : null; } catch (e) { return null; } };
  const lsSet = (k, a) => { try { localStorage.setItem(k, JSON.stringify(a)); } catch (e) {} };
  /* v31: 'blrel' = Blooper's message release (bl_msg_live.js): its own offset, learned from the release row against the BEEP (not the
   * plan), and not seeded from the battle presses (v28-v30: the release beeps took the battle seed's ~+1.35 rows, so they came early and
   * the runner released 1-2 rows early; the -2s were then rejected as outliers against that seed's median) */
  const NO_SEED = { blrel: true };
  const pbLoad = b => { const a = lsGet(PB_V2 + bossId(b)); if (a) return a; if (NO_SEED[bossId(b)]) return []; const v1 = lsGet(PB_KEY); const s = v1 ? v1.filter(x => Math.abs(x) < 2.999) : null; return s && s.length ? s : PB_SEED.slice(); };
  const pbBias = b => { if (G.__hcNoPressBias) return 0; const a = pbLoad(b).slice(-8); return a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0; };
  const median = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
  G.hcPressBias = pbBias;
  G.hcPressLat = b => HC_PRESS_LAT_BOSS[bossId(b)] || HC_PRESS_LAT;
  G.hcPressErr = (hideT, tBeep, rate, b) => ((hideT - tBeep) - G.hcPressLat(b)) / (rate || 33.43);
  /* -> the boss's offset after this press; G.hcPressLastOutlier says whether this one was left out */
  G.hcPressLearn = (err, b) => {
    const id = bossId(b), a = pbLoad(id), out = lsGet(PB_OUT + id) || [];
    const isOut = Math.abs(err) > 4 || (a.length >= 3 && Math.abs(err - median(a.slice(-8))) > 3);
    G.hcPressLastOutlier = isOut;
    if (!isOut) { a.push(Math.max(-3, Math.min(3, err))); lsSet(PB_OUT + id, []); }
    else { out.push(err); const o3 = out.slice(-3);
      if (o3.length === 3 && o3.every(x => Math.sign(x) === Math.sign(o3[0])) && Math.max(...o3) - Math.min(...o3) <= 2) { o3.forEach(x => a.push(Math.max(-4, Math.min(4, x)))); lsSet(PB_OUT + id, []); G.hcPressLastOutlier = 'learned'; }
      else lsSet(PB_OUT + id, out.slice(-3)); }
    lsSet(PB_V2 + id, a.slice(-8)); return pbBias(id);
  };
  /* v36: the bounce's count put the press on another frame than the bar hide read (hc_count.js hcOnBounce): that press is learned as the
   * count says (its entry replaced; an outlier left out is learned now if it is no outlier any more) -> the boss's offset after it */
  G.hcPressRelearn = (b, errOld, errNew, wasOut) => {
    const id = bossId(b), a = pbLoad(id), cl = x => Math.max(-3, Math.min(3, x)), o = cl(errOld);
    let i = -1; if (!wasOut) for (let j = a.length - 1; j >= 0; j--) if (Math.abs(a[j] - o) < 1e-6) { i = j; break; }
    const isOut = Math.abs(errNew) > 4 || (a.length >= 3 && Math.abs(errNew - median(a.filter((x, j) => j !== i).slice(-8))) > 3);
    const v = Math.round(cl(errNew) * 100) / 100; if (i >= 0) { if (isOut) a.splice(i, 1); else a[i] = v; } else if (!isOut) a.push(v);
    lsSet(PB_V2 + id, a.slice(-8)); return +pbBias(id).toFixed(2);
  };
  const clock = id => ({ frameNow: now => (HCX[id] ? (now - HCX[id].t0) / HCX[id].rate : -1e9), pressT: d => (HCX[id] ? HCX[id].t0 + (d - pbBias(id)) * HCX[id].rate : 0) });
  // watch the beeps and the following bar hide (page only)
  if (typeof window !== 'undefined' && typeof document !== 'undefined' && !window.__hcPbWatch) {
    window.__hcPbWatch = true; let last = null, hide0 = 0;
    const wrap = () => { const P = window.__hcPage; if (!P || P.__pbWrapped || typeof P.playBeeps !== 'function') return; const pb0 = P.playBeeps; P.__pbWrapped = true; window.__hcPbWrapped = true;     // (High Caps' beeps all go through __hcPage)
      P.playBeeps = function (t) { const r = pb0.apply(this, arguments); if (r !== false && typeof t === 'number') { const id = bossId(); last = { t, rate: (HCX[id] || HCX.blooper || HCX.laki || {}).rate || 33.43, boss: id, bias: pbBias(id) }; } return r; }; };
    // v258 console 12-09 14:35: no hcPress line was ever logged - the page's V and slog live in the page script's own scope, not on the
    // window, so `typeof V` was 'undefined' here and nothing was learned; read them through window.__tot / __hcPage
    const PV = () => (window.__tot && window.__tot.V) || null;
    const plog = (e, d) => { const P = window.__hcPage; if (P && typeof P.slog === 'function') P.slog(e, d); else if (window.__tot && window.__tot.v106) window.__tot.v106.SLOG.push(Object.assign({ t: Math.round(performance.now()), ev: e }, d)); };
    setInterval(() => { try { wrap(); const V = PV(); if (!V || !V.hudGone || V.hudGone === hide0) return; hide0 = V.hudGone; if (!last || !(V.hudWasUp > 600)) return;
      const dt = V.hudGone - last.t; if (dt < -400 || dt > 1500) return; const id = last.boss, err = G.hcPressErr(V.hudGone, last.t, last.rate, id), b0 = pbBias(id), lt = last; last = null;
      // v20 (Charge Timer v268's rule): a bar hide read across a picture gap over 45 ms can be anywhere in that gap - not learned
      const unc = typeof G.hcPressGap === 'function' ? G.hcPressGap(V.hudGone) : null;
      const b1 = unc ? b0 : G.hcPressLearn(err, id); if (unc) { G.hcPressLastOutlier = false; plog('pressBiasSkipped', { boss: id, err: +err.toFixed(2), gapMs: unc.gapMs }); }
      G.__hcLastPress = { at: V.hudGone, tBeep: lt.t, err, bias: lt.bias, boss: id, outlier: G.hcPressLastOutlier, rate: lt.rate, unc };
      if (typeof G.hcOnPress === 'function') G.hcOnPress(G.__hcLastPress);
      plog('hcPress', { err: +err.toFixed(2), bias: +b0.toFixed(2), biasNext: +b1.toFixed(2), dt: Math.round(dt), boss: id, lat: G.hcPressLat(id), outlier: G.hcPressLastOutlier || false, gapMs: unc ? unc.gapMs : null }); } catch (e) {} }, 50);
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
