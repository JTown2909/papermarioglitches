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
  /* v37 (12-17 Lakilester videos 16:54-17:00, the five presses of v36: the beep's onset in the recording's audio, the input display's A,
   * the name tag and the status bar on each video frame): the bar itself vanishes in one game frame, one frame after the name tag goes,
   * the same on all five (tag +98 / +74 / +125 / +141 / +106 ms after the last beep, the bar +33 later). The page's bar hide is the coin
   * box's gold fraction falling under 0.3 - over the flowers the bar uncovers the arena's tan wooden beam, which reads as gold until the
   * camera has panned it out of the box: 3-9 frames later, a different number each press (the read 0.9 / 1.1 / 2.2 / 3.3 / 4.2 frames
   * late, mean 2.35). So Lakilester's press is read from the bar's own vanish (hcBarVanishStep: the bar band against its last steady
   * picture, 40+ on a 0-255 scale at the vanish, under 3 otherwise), with Blooper's 250 ms (the same game frame: over Blooper's dark wall
   * the gold goes with the bar), good to a frame (PRESS_U); with no vanish seen, the bar hide with 395 + 79 ms and +-2 frames, and that
   * read is not learned (only the bounce's count teaches the offset then, hc_count.js hcOnBounce) */
  const HC_PRESS_LAT_VANISH = 250, LAKI_HIDE_LAT = 474, LAKI_HIDE_U = 2, VANISH_U = 1, VANISH_THR = 15, VANISH_STILL = 4, VANISH_STILL_N = 6;
  /* v37: Lakilester's learned offsets were the bar hide's (2.35 frames late on average): kept under a new key, moved by that much */
  const PB_V3 = { laki: { key: 'hc-pressbias-v3-', out: 'hc-pressout-v3-', from: 'hc-pressbias-v2-', shift: -2.35 } };
  const kBias = id => (PB_V3[id] ? PB_V3[id].key : PB_V2) + id, kOut = id => (PB_V3[id] ? PB_V3[id].out : PB_OUT) + id;
  const bossId = b => b || (typeof document !== 'undefined' && document.getElementById('hc-boss') ? document.getElementById('hc-boss').value : (G.__hcBossForBias || 'blooper'));
  const lsGet = k => { try { const a = JSON.parse(localStorage.getItem(k) || 'null'); return Array.isArray(a) ? a : null; } catch (e) { return null; } };
  const lsSet = (k, a) => { try { localStorage.setItem(k, JSON.stringify(a)); } catch (e) {} };
  /* v31: 'blrel' = Blooper's message release (bl_msg_live.js): its own offset, learned from the release row against the BEEP (not the
   * plan), and not seeded from the battle presses (v28-v30: the release beeps took the battle seed's ~+1.35 rows, so they came early and
   * the runner released 1-2 rows early; the -2s were then rejected as outliers against that seed's median) */
  const NO_SEED = { blrel: true };
  const pbLoad = b => { const id = bossId(b), a = lsGet(kBias(id)); if (a) return a;
    const m = PB_V3[id], o = m ? lsGet(m.from + id) : null; if (o && o.length) return o.map(x => Math.round(Math.max(-3, Math.min(3, x + m.shift)) * 100) / 100);
    if (NO_SEED[id]) return []; const v1 = lsGet(PB_KEY); const s = v1 ? v1.filter(x => Math.abs(x) < 2.999) : null; return s && s.length ? s : PB_SEED.slice(); };
  /* v38 (12-19 Blooper 15:59 / 16:05: the battle presses read err 0 and -1.12 against the beeps - the read right both times, the bounce's
   * count on frames 333 and 547/548 - while the offset, the mean of the last 8 errors, was +1.41 / +1.19 from earlier sessions (entries of
   * +2.32 and +1.2 among them): the beeps came 1.2-1.4 frames early and both presses landed 2 frames before the one-frame windows). Each
   * entry now carries its time (kTime): with 2+ from the last PB_RECENT_MS only those count; with one, it and the older entries' mean
   * share equally; with none, the last 8 as before */
  const PB_RECENT_MS = 3 * 3600 * 1000;
  const kTime = id => kBias(id) + '-t', nowMs = () => (typeof G.__hcNowMs === 'function' ? G.__hcNowMs() : Date.now());
  const pbTimes = (id, n) => { const t = lsGet(kTime(id)) || []; const o = t.slice(-n); while (o.length < n) o.unshift(0); return o; };
  const pbSave = (id, a, tm) => { const n = Math.min(8, a.length); lsSet(kBias(id), a.slice(-n)); lsSet(kTime(id), tm.slice(-n)); };
  const pbBias = b => { if (G.__hcNoPressBias) return 0; const id = bossId(b), a = pbLoad(id).slice(-8); if (!a.length) return 0;
    const tm = G.__hcPbNoRecency ? a.map(() => 0) : pbTimes(id, a.length), now = nowMs(), rec = a.filter((x, i) => tm[i] > 0 && now - tm[i] < PB_RECENT_MS), old = a.filter((x, i) => !(tm[i] > 0 && now - tm[i] < PB_RECENT_MS));
    const mean = v => v.reduce((s, x) => s + x, 0) / v.length;
    if (rec.length >= 2) return mean(rec);
    if (rec.length === 1) return old.length ? (rec[0] + mean(old.slice(-4))) / 2 : rec[0];
    return mean(a); };
  G.hcPressBiasInfo = b => { const id = bossId(b), a = pbLoad(id).slice(-8), tm = pbTimes(id, a.length), now = nowMs();
    const rec = a.filter((x, i) => tm[i] > 0 && now - tm[i] < PB_RECENT_MS); return { n: a.length, recent: rec.length, errs: a.slice(), recentErrs: rec, bias: pbBias(id) }; };
  const median = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
  G.hcPressBias = pbBias;
  G.hcPressLat = b => HC_PRESS_LAT_BOSS[bossId(b)] || HC_PRESS_LAT;
  G.hcPressErr = (hideT, tBeep, rate, b) => ((hideT - tBeep) - G.hcPressLat(b)) / (rate || 33.43);
  /* -> the boss's offset after this press; G.hcPressLastOutlier says whether this one was left out */
  G.hcPressLearn = (err, b) => {
    const id = bossId(b), a = pbLoad(id), tm = pbTimes(id, a.length), out = lsGet(kOut(id)) || [];
    const isOut = Math.abs(err) > 4 || (a.length >= 3 && Math.abs(err - median(a.slice(-8))) > 3);
    G.hcPressLastOutlier = isOut;
    if (!isOut) { a.push(Math.max(-3, Math.min(3, err))); tm.push(nowMs()); lsSet(kOut(id), []); }
    else { out.push(err); const o3 = out.slice(-3);
      if (o3.length === 3 && o3.every(x => Math.sign(x) === Math.sign(o3[0])) && Math.max(...o3) - Math.min(...o3) <= 2) { o3.forEach(x => { a.push(Math.max(-4, Math.min(4, x))); tm.push(nowMs()); }); lsSet(kOut(id), []); G.hcPressLastOutlier = 'learned'; }
      else lsSet(kOut(id), out.slice(-3)); }
    pbSave(id, a, tm); return pbBias(id);
  };
  /* v36: the bounce's count put the press on another frame than the bar hide read (hc_count.js hcOnBounce): that press is learned as the
   * count says (its entry replaced; an outlier left out is learned now if it is no outlier any more) -> the boss's offset after it */
  G.hcPressRelearn = (b, errOld, errNew, wasOut) => {
    const id = bossId(b), a = pbLoad(id), tm = pbTimes(id, a.length), cl = x => Math.max(-3, Math.min(3, x)), o = cl(errOld);
    let i = -1; if (!wasOut) for (let j = a.length - 1; j >= 0; j--) if (Math.abs(a[j] - o) < 1e-6) { i = j; break; }
    const isOut = Math.abs(errNew) > 4 || (a.length >= 3 && Math.abs(errNew - median(a.filter((x, j) => j !== i).slice(-8))) > 3);
    const v = Math.round(cl(errNew) * 100) / 100; if (i >= 0) { if (isOut) { a.splice(i, 1); tm.splice(i, 1); } else a[i] = v; } else if (!isOut) { a.push(v); tm.push(nowMs()); }
    pbSave(id, a, tm); return +pbBias(id).toFixed(2);
  };
  /* v37: the bar's vanish. st (kept by the caller) = { ref, n, tPrev }; px = RGBA w x h of the bar band (the game raster's x 20..300,
   * y 6..38); -> { t, tPrev, diff } on the first picture that differs from the band's last steady picture by VANISH_THR (mean luma) after
   * VANISH_STILL_N steady pictures (each within VANISH_STILL of the last), else null */
  G.hcBarVanishStep = (st, t, px, w, h) => {
    const n = w * h, y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = 0.299 * px[4 * i] + 0.587 * px[4 * i + 1] + 0.114 * px[4 * i + 2];
    let ev = null;
    if (st.ref && st.ref.length === n) { let d = 0; for (let i = 0; i < n; i++) d += Math.abs(y[i] - st.ref[i]); d /= n;
      if (d <= VANISH_STILL) { st.n = (st.n || 0) + 1; st.ref = y; }
      else { if (d >= VANISH_THR && st.n >= VANISH_STILL_N) ev = { t, tPrev: st.tPrev, diff: Math.round(d * 10) / 10 }; st.n = 0; st.ref = y; } }
    else { st.ref = y; st.n = 0; }
    st.tPrev = t; return ev;
  };
  G.HC_VANISH = { LAT: HC_PRESS_LAT_VANISH, U: VANISH_U, THR: VANISH_THR, LAKI_HIDE_LAT, LAKI_HIDE_U };
  /* v37: what a press is read from: Lakilester's bar vanish (hc_live.js keeps G.__hcLakiVanish) when one came between the beep's
   * window and the bar hide, else the bar hide -> { t, lat, cue, u, gapMs } (u: the read's own error in frames, null = the default) */
  G.hcPressCue = (b, hideT, tBeep, v) => {
    const id = bossId(b);
    if (id !== 'laki') return { t: hideT, lat: G.hcPressLat(id), cue: 'hide', u: null };
    v = v !== undefined ? v : G.__hcLakiVanish;
    if (v && v.t <= hideT + 1 && v.t >= hideT - 900 && v.t >= tBeep - 400) return { t: v.t, lat: HC_PRESS_LAT_VANISH, cue: 'vanish', u: VANISH_U, gapMs: v.tPrev != null ? Math.round(v.t - v.tPrev) : null };
    return { t: hideT, lat: LAKI_HIDE_LAT, cue: 'hide', u: LAKI_HIDE_U };
  };
  /* v38 (12-19 15:56 / 15:57 console, Lakilester, four true locks - 10-flower and anchored ones confirmed by 6-15 coin shines - and four
   * presses read from the vanish): on every one the read frame gives a different count than the bounce's (the coin hide), and the frames
   * that do give it sit 2 frames after the read on all four (d848: 852, d1064: 1066, d1436: 1440, d944: 947; one offset fits all four for
   * +1.84..+2.43 frames, none fits 0). Blooper's two reads with the same shine clock (-6 frames) and the same 250 ms were on their counts'
   * frames (-0.6 and within one). So the console is ~2.1 frames ahead of Lakilester's shine-fitted clock when Mario presses: the frame
   * clock the beeps and the press read use (frameNow / pressT) is moved by LAKI_PRESS_SHIFT; the lock's own frames (flowers, shines)
   * are not. The runner's learned offsets keep their meaning (errors against the beeps). */
  /* v39 (12-20 08:51 / 08:52 console + videos, Lakilester): v38's +2.1 took the wrong one of two fits. Each 12-19 count is given by two
   * frame groups (d848's 5 on 849 and 852, d1064's 4 on 1062 and 1066, d1436's 6 on 1435 and 1440, d944's 6 on 942-943 and 947-948); v38
   * took the later group. The 12-20 presses settle it: 08:51 read 3024 with v38's clock, its 5 is frame 3019 only (3014 / 3015 are no
   * nearer), 08:52 read 995, its 10 is 992 only (on the video the A against the coin shines puts both presses on 3019 and 992 with one
   * constant: the shine seen 8.5 frames after its draw). The earlier group fits all six presses within a frame, the later none of the two
   * new ones (5 and 3 frames off): the Lakilester press clock is 1.9 frames BEHIND the shine-fitted clock (v37 - 1.9, v38 - 4.0).
   * window.__hcLakiShift38: back to v38's +2.1 */
  const PRESS_SHIFT = { laki: -1.9 };
  G.HC_PRESS_SHIFT = PRESS_SHIFT;
  const clock = id => { const sh = () => (G.__hcNoPressShift ? 0 : id === 'laki' && G.__hcLakiShift38 ? 2.1 : PRESS_SHIFT[id] || 0);
    return { frameNow: now => (HCX[id] ? (now - HCX[id].t0) / HCX[id].rate + sh() : -1e9), pressT: d => (HCX[id] ? HCX[id].t0 + (d - sh() - pbBias(id)) * HCX[id].rate : 0) }; };
  /* v38 (12-19 15:56 Lakilester: a 6-flower lock whose 90 states all missed the next flowers, kept as "doubtful", was planned and beeped
   * (d580: the bounce gave 4, which no frame of that state gives); a 7-flower lock whose 3 states missed flowers 208 / 235 / 306 beeped too):
   * no beeps while a lock is doubtful or not yet confirmed -> { ok, why, msg } */
  G.hcLockReady = id => { const L = HCX[id]; if (!L || !L.cands || !L.cands.length) return { ok: false, why: 'none', msg: '' };
    if (id === 'laki') {
      if (L.doubt > 0) return { ok: false, why: 'doubt', msg: 'Lock lost: the held state missed ' + ((L.cands[0] && L.cands[0].miss) || 'several') + ' flowers in a row - re-reading the flowers. No beeps until a flower or a coin shine fits again.' };
      if (L.unconf) return { ok: false, why: 'unconfirmed', msg: 'New lock (' + L.cands.length + ' state' + (L.cands.length > 1 ? 's' : '') + '): checking it on the next flowers or a coin shine before any beep.' }; }
    return { ok: true, why: '', msg: '' }; };
  /* the press after a beeped series: lt = { t: the beep's target time, rate, boss, bias }, hideT = the bar hide (V.hudGone); logs hcPress,
   * learns the offset (unless the read can't be trusted for it) and hands the read to hc_count.js (G.hcOnPress) -> G.__hcLastPress */
  G.hcReadPress = (lt, hideT, plog) => {
    plog = plog || (() => {}); const id = lt.boss, b0 = pbBias(id), dt = hideT - lt.t;
    // v37: Lakilester's press from the bar's vanish (hcPressCue); the bar hide elsewhere
    const cue = G.hcPressCue(id, hideT, lt.t), err = ((cue.t - lt.t) - cue.lat) / (lt.rate || 33.43);
    // v20 (Charge Timer v268's rule): a bar hide read across a picture gap over 45 ms can be anywhere in that gap - not learned
    const unc = cue.cue === 'vanish' ? (cue.gapMs > 45 ? { gapMs: cue.gapMs } : null) : typeof G.hcPressGap === 'function' ? G.hcPressGap(hideT) : null;
    // v37: Lakilester's bar hide (no vanish seen) is good to +-2 frames: not learned from the read, only from the bounce's count
    const noLearn = id === 'laki' && cue.cue === 'hide';
    const b1 = unc || noLearn ? b0 : G.hcPressLearn(err, id); if (unc || noLearn) { G.hcPressLastOutlier = false; plog('pressBiasSkipped', { boss: id, err: +err.toFixed(2), gapMs: unc ? unc.gapMs : null, why: unc ? 'gap' : 'lakiHide' }); }
    G.__hcLastPress = { at: cue.t, hideAt: hideT, tBeep: lt.t, err, bias: lt.bias, boss: id, outlier: G.hcPressLastOutlier, rate: lt.rate, unc, cue: cue.cue, u: cue.u, learned: !(unc || noLearn || G.hcPressLastOutlier === true) };
    if (typeof G.hcOnPress === 'function') G.hcOnPress(G.__hcLastPress);
    plog('hcPress', { err: +err.toFixed(2), bias: +b0.toFixed(2), biasNext: +b1.toFixed(2), dt: Math.round(dt), boss: id, lat: cue.lat, cue: cue.cue, vanishMs: cue.cue === 'vanish' ? Math.round(cue.t - lt.t) : null, outlier: G.hcPressLastOutlier || false, gapMs: unc ? unc.gapMs : null });
    return G.__hcLastPress;
  };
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
      const dt = V.hudGone - last.t; if (dt < -400 || dt > 1500) return; const lt = last; last = null; G.hcReadPress(lt, V.hudGone, plog); } catch (e) {} }, 50);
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
