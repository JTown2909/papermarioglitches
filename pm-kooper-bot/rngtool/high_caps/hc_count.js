/* High Caps v17: the visual countdown and the after-press readout (the runner, 12-12: "high caps does not have a countdown yet. only
 * the audio beeps. add it"). Loaded on the High Caps page after hc_max.js; node tests load the pure parts as a module.
 *
 * One schedule: the beeps are played by __hcPage.playBeeps (hc_core.js), which records the series it scheduled in
 * window.__hcBeepSeries = { tPress, n, g, t1 } (the press time and the beep times tPress - (n - 1 - i) * g, the engine's own n and gap)
 * and clears it when the beeps are cancelled. The countdown only reads that object, so what it shows is what plays: the same press
 * time (with the Beep offset and the boss's learned press offset already in it, as for the beeps), the same beats. No series, no
 * countdown: it says NOT LOCKED, or locked and waiting for the plan, never a number of its own.
 *
 * After a press (hc_ext.js reads the bar hide after the beeps: G.hcOnPress) the readout says how many frames late or early it was
 * against the plan (the bar hide's error minus the offset the beeps were moved by), the frame that is, its bounce count on the locked
 * states, and whether it was inside the plan's window (the frames around the target that still give the cap). It stays until the next
 * series starts or the read is reset. */
(function (G) {
  'use strict';
  /* ---------- pure parts ---------- */
  // the countdown at `now` for a series: seconds to the press, which beats have sounded, the beat times
  function countState(S, now) {
    if (!S) return null;
    const beats = []; for (let i = 0; i < S.n; i++) beats.push(S.tPress - (S.n - 1 - i) * S.g);
    return { left: (S.tPress - now) / 1000, beats, done: beats.filter(t => t <= now).length, over: now > S.tPress + 1500 };
  }
  // the press against the plan: frames off (+ = late) from the bar hide's error and the offset the beeps were moved by
  function pressOff(err, bias) { return err - (bias || 0); }
  /* counts[e] for e = -R..R around the target (index e + R): the frame pressed, its count, the plan's window (frames whose count >= K) */
  function pressRead(counts, R, K, off) {
    const e = Math.max(-R, Math.min(R, Math.round(off))), got = counts[e + R];
    let lo = 0, hi = 0; while (lo - 1 >= -R && counts[lo - 1 + R] >= K) lo--; while (hi + 1 <= R && counts[hi + 1 + R] >= K) hi++;
    const inWin = counts[R] >= K && e >= lo && e <= hi;
    return { e, got, lo, hi, inWin, clipped: Math.abs(Math.round(off)) > R };
  }
  /* v19 (14:26 console video, the runner: "the beep is not off, but the prompt on screen definitely is"): the countdown drew the beeps'
   * scheduled times on performance.now, but a beep is heard later by the audio output's latency (beeps.js schedules the context time
   * perfMs / 1000 + beepOff; the speaker plays it outputLatency later): the dots lit 101-110 ms before each beep on the video, PRESS A
   * ~110 ms before the last one. The lag of a beep scheduled at perfMs: the output timestamp maps context time c to performance time
   * pT + 1000 (c - cT), so heard = perfMs + pT - 1000 cT + 1000 off (off = the engine's beepOff: context minus page clock). Without an
   * output timestamp: outputLatency + baseLatency. Clamped to 0..400 ms. */
  function audioLagFrom(c) {
    if (!c || c.state !== 'running') return null; let L = null;
    if (c.ts && c.ts.performanceTime > 0 && c.ts.contextTime > 0 && c.off != null) L = c.ts.performanceTime - 1000 * c.ts.contextTime + 1000 * c.off;
    else if (c.out != null || c.base != null) L = 1000 * ((+c.out || 0) + (+c.base || 0));
    return L == null || !Number.isFinite(L) ? null : Math.max(0, Math.min(400, L));
  }
  // the countdown for a series as heard: the beats and the press moved by the lag the series was started with
  function heardState(S, now) { const lag = (S && S.lag) || 0; return S ? countState(Object.assign({}, S, { tPress: S.tPress + lag }), now) : null; }
  /* v20 (Charge Timer v268's rule): a press read across a picture gap (> 45 ms) can be anywhere within half the gap of its read; if
   * the counts in that range do not all agree on reaching K, the readout is "uncertain" (shown as ?), not a verdict.
   * counts[e + R] for e = -R..R; off and h (half the gap) in frames -> { unc: bool, lo, hi } */
  function pressGapUnc(counts, R, K, off, h) {
    const lo = Math.max(-R, Math.round(off - h)), hi = Math.min(R, Math.round(off + h)); let yes = 0, no = 0;
    for (let e = lo; e <= hi; e++) { if (counts[e + R] >= K) yes++; else no++; }
    return { unc: yes > 0 && no > 0, lo, hi };
  }
  /* v36 (12-17 16:53 console, the seed watch on the video: the read said "frame 88 (-0.42): got 22", the bounce did 10): the bar hide puts
   * the press within about a frame (that run: frame 87 or 89, read -0.42; 16:54: frame 246 exactly, read +0.42), so a count is only told
   * when every frame within PRESS_U of the read gives the same verdict on K; else the read is unsure and says the frames it can't split.
   * counts[e + R] for e = -R..R -> { lo, hi, vals, sure } */
  /* v36: Lakilester's bar hide over the flowers: the videos put two reads of +1.0 and +3.5 on the planned frames (3).
   * v37: the five videos put that read 0.9-4.2 frames late (the tan beam behind the coin box); with its lag taken out (hc_ext.js
   * LAKI_HIDE_LAT) it is within 1.9 of the press: 2. Lakilester's press is now read from the bar's vanish (pr.cue 'vanish', pr.u 1) */
  const PRESS_U = 1, PRESS_U_BOSS = { laki: 2 };
  const pressU = pr => (pr && pr.u != null ? pr.u : PRESS_U_BOSS[pr && pr.boss] || 0);
  function pressBand(counts, R, K, off, u) {
    u = Math.max(PRESS_U, u || 0); const lo = Math.max(-R, Math.round(off - u)), hi = Math.min(R, Math.round(off + u)), vals = [];
    for (let e = lo; e <= hi; e++) vals.push(counts[e + R]);
    const yes = vals.filter(v => v >= K).length; return { lo, hi, vals, sure: yes === 0 || yes === vals.length };
  }
  /* v36: the bounce's own count c (Blooper: the hide, bl_plan.js) against the lock's counts around the plan: the frames that give c, the
   * nearest to the read (e when only one is within the read's own error PRESS_U of the nearest, else null: 16:53's -0.42 with 10 on 87 and
   * 89 is such a tie), whether the read's frame gives c, none = no frame within R gives c (the lock or the first hit was wrong, not the press) */
  /* v37: u = the read's own error (Lakilester's bar hide 2): frames giving c within u of the nearest are a tie too (d233's 11 is frames 233
   * and 234: a bar-hide read of +1.1 can't say which, the vanish's +0.17 can't either) */
  function pressTruth(counts, R, c, off, u) {
    const frames = []; for (let e = -R; e <= R; e++) if (counts[e + R] === c) frames.push(e);
    const eRead = Math.max(-R, Math.min(R, Math.round(off)));
    if (!frames.length) return { frames, near: [], e: null, agrees: false, none: true };
    const dmin = Math.min(...frames.map(e => Math.abs(e - off))), near = frames.filter(e => Math.abs(e - off) - dmin < Math.max(PRESS_U, u || 0) - 1e-9);
    return { frames, near, e: near.length === 1 ? near[0] : null, agrees: counts[eRead + R] === c, none: false };
  }
  /* v39 (the runner: "there is no 'post press review' ... that is seen in no ace on this page"): ChargeTime's post-press review is its
   * pressShow (page_template.html): after a press the strip freezes on the plan's frames with the aimed frame (gold) and the frame hit
   * ("you ✓" green / "you ✗" red / "you ≈ edge"), the % box says the hit frame's chance and the aimed one's, and the strip's line says
   * "your last press is in the boxes". High Caps builds the same object from its own read: rows = the frames' counts around the plan
   * (first .. first + n - 1) for the plan's states with weights w; d / K / n the plan; off the read (frames from d); sure = the read's band
   * agrees on K; truth (the bounce's count, a single frame) moves the hit there. -> the pressShow object the page draws */
  function reviewOf(o) {
    const { rows, w, first, d, K, off, rate } = o; if (!rows || !rows.length || d == null) return null;
    let top = 0; for (let i = 1; i < w.length; i++) if (w[i] > w[top]) top = i; const tw = w.reduce((a, x) => a + x, 0) || 1, n = rows[top].length;
    const tab = new Array(n), chance = new Array(n), cap = new Array(n);
    for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < rows.length; j++) if (rows[j][i] >= K) s += w[j]; chance[i] = +(s / tw).toFixed(3); tab[i] = chance[i] >= 0.5; cap[i] = rows[top][i]; }
    const i0 = d - first; let a = i0, z = i0; if (tab[i0]) { while (a > 0 && tab[a - 1]) a--; while (z < n - 1 && tab[z + 1]) z++; }
    const hit = o.truthE != null ? d + o.truthE : d + off, fi = Math.round(hit) - first, works = fi >= 0 && fi < n ? !!tab[fi] : false;
    let dEdge = 9; for (let g = Math.floor(hit) - 3; g <= Math.ceil(hit) + 3; g++) { const x = g - first; if (x >= 0 && x + 1 < n && tab[x] !== tab[x + 1]) dEdge = Math.min(dEdge, Math.abs(hit - (g + 0.5))); }
    const edge = o.truthE == null && o.sure === false;
    return { src: 'press', hc: true, tab, tab4: null, chance, frameP: chance, first, tLast: null, rate: rate || 33.43, w: tab[i0] ? { start: first + a, end: first + z, length: z - a + 1 } : { start: d, end: d, length: 1 },
      target: d, hit, works, edge, dEdge: +dEdge.toFixed(2), label: 'Power Bounce', p: null, pFrame: fi >= 0 && fi < n ? chance[fi] : null, cap, K, n: o.n != null ? o.n : null, got: fi >= 0 && fi < n ? cap[fi] : null,
      truth: o.truthC != null ? o.truthC : null, boss: o.boss || null, t: o.t != null ? o.t : 0 }; }
  const API = { countState, heardState, audioLagFrom, pressOff, pressRead, pressGapUnc, pressBand, pressTruth, pressU, PRESS_U, PRESS_U_BOSS, reviewOf };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  G.HCCOUNT = API;

  /* ---------- the page ---------- */
  const $ = id => document.getElementById(id), HC = () => G.__hc, P = () => G.__hcPage;
  const slog = (e, d) => { const p = P(); if (p) p.slog(e, d); };
  const R = 4;
  const C = G.HCCNT = { read: null, seriesSeen: null, lags: [], lag: 0 };
  // the audio lag, sampled 4 times a second (median of the last 20): what each new series is drawn with
  /* v21: what the browser reports is short of what is heard on the runner's setup (videos 14:26 / 14:59 / 15:13: the beeps heard
   * 108 / 113 / 119 ms after their scheduled times, the browser reporting 45-50 ms): a countdown offset (ms) on top, default 65,
   * kept in hc-countoff */
  const COUNT_OFF_DEFAULT = 65;
  const countOff = () => { try { const v = parseFloat(G.localStorage.getItem('hc-countoff')); return Number.isFinite(v) ? Math.max(-200, Math.min(300, v)) : COUNT_OFF_DEFAULT; } catch (e) { return COUNT_OFF_DEFAULT; } };
  function sampleLag() { const p = P(); const L = p && p.audioClock ? audioLagFrom(p.audioClock()) : null; if (L == null) return; C.lags.push(L); if (C.lags.length > 20) C.lags.shift(); const s = C.lags.slice().sort((a, b) => a - b); C.lag = s[s.length >> 1]; }
  function boss() { const h = HC(); return h ? h.hcBoss() : ''; }
  /* v31 (15:07 console: the Blooper coin lock held for 68 s while the badge beside the Hit Line said NOT LOCKED - the engine's badge knows
   * only ChargeTime's own trackers - so "it never locked"): the badge shows High Caps' lock (and the held message's seed) */
  G.hcxLockBadge = () => { const h = HC(); if (!h) return null; const id = h.hcBoss(), nm = { blooper: 'Blooper', laki: 'Lakilester', fb2: 'Bowser', fb2c: 'Bowser' }[id] || id;
    const X = G.BLMSGX; if (id === 'blooper' && X && X.on && X.st === 'locked') return { state: 'ok', why: 'message seed · holding' };
    if (!locked(id)) return null; const M = G.HCMAX, T = M && M.on ? M.target : null;
    return { state: 'ok', why: nm + ' lock' + (T ? ' · ' + capTxt(T.n != null ? T.n : null, T.K) + ' in ' + mmss(T.eta) : '') }; };
  function locked(id) { const L = G.HCX && G.HCX[id]; return !!(L && L.cands && L.cands.length) || (id === 'fb2' && typeof FB2 !== 'undefined' && FB2.t7); }
  // the plan the beeps are for: Max's target, else Route test's plan (hc_live.js)
  function planNow() {
    { const S = G.__hcBeepSeries; if (S && S.hold) return { d: S.hold.A, K: S.hold.K, src: 'hold' }; }     // v22: the message release (bl_msg_live.js)
    const M = G.HCMAX; if (M && M.on && M.target && M.beeped === M.target.d) return { d: M.target.d, K: M.target.K, n: M.target.n != null ? M.target.n : null, src: 'max' };
    const pl = G.HCXL && G.HCXL.plan; if (pl && !pl.none && pl.g != null && pl.d != null) return { d: pl.d, K: pl.g, n: pl.n != null ? pl.n : null, src: 'route' };
    return null;
  }
  // the bounce counts on frames d - R .. d + R for the plan's states (Max: its rows, in its numbering; Route test: the boss's model)
  function countsAround(pl) {
    const id = boss(), M = G.HCMAX, out = [];
    if (pl.src === 'max' && M && M.rows && M.rows.length) { const k0 = pl.d - (M.base - 2); let top = 0; M.w.forEach((w, i) => { if (w > M.w[top]) top = i; });
      for (let e = -R; e <= R; e++) { const v = M.rows[top][k0 + e]; out.push(v === undefined ? null : v); } return out; }
    const h = HC(), B = h && h.HC_BOSSES[id], S = B && B.states ? B.states() : null; if (!S || !S.length) return null;
    const top = S.reduce((a, o) => ((o.w || 1) > (a.w || 1) ? o : a), S[0]);
    for (let e = -R; e <= R; e++) { try { out.push(B.bounces(top, pl.d + e)); } catch (x) { out.push(null); } } return out;
  }
  /* v39: the post-press review (pure part reviewOf): the plan's rows +-REV_SPAN frames (Max: its rows; Route test: the boss's model),
   * handed to the page as st.pressShow - the same strip picture, % box and strip line as ChargeTime - and to the strip hook (hc_strip.js
   * HCXS.review) until the next series starts (2 min at most). window.__hcNoReview: off */
  const REV_SPAN = 40;
  function reviewRows(pl) {
    const id = boss(), M = G.HCMAX, rows = [], w = [];
    if (pl.src === 'max' && M && M.rows && M.rows.length) { const k0 = pl.d - (M.base - 2), lo = Math.max(0, k0 - REV_SPAN);
      M.rows.forEach((r, i) => { const hi = Math.min(r.length, k0 + REV_SPAN + 1); rows.push(Array.from(r.subarray ? r.subarray(lo, hi) : r.slice(lo, hi))); w.push(M.w[i] || 1); });
      return { rows, w, first: (M.base - 2) + lo }; }
    const h = HC(), B = h && h.HC_BOSSES[id], S = B && B.states ? B.states() : null; if (!S || !S.length) return null;
    const top = S.slice().sort((a, b) => (b.w || 1) - (a.w || 1)).slice(0, 8);
    for (const o of top) { const r = []; for (let f = pl.d - REV_SPAN; f <= pl.d + REV_SPAN; f++) { let b; try { b = B.bounces(o, f); } catch (x) { b = 0; } r.push(b); } rows.push(r); w.push(o.w || 1); }
    return { rows, w, first: pl.d - REV_SPAN };
  }
  const tstate = () => { const T = G.__tot; return T ? (T.st || (T.v106 && typeof T.v106.st === 'function' ? T.v106.st() : null)) : null; };
  function reviewSet(rd) {
    if (G.__hcNoReview || !rd || !rd.pl || rd.pl.src === 'hold') return;
    const src = rd.__rows || reviewRows(rd.pl); if (!src) return; rd.__rows = src; if (rd.__revT == null) rd.__revT = performance.now();
    const T = rd.truth, L = G.HCX && G.HCX[boss()];
    const rv = reviewOf({ rows: src.rows, w: src.w, first: src.first, d: rd.pl.d, K: rd.pl.K, n: rd.pl.n, off: rd.off, sure: rd.r ? rd.r.sure : null, truthE: T && T.e != null ? T.e : null, truthC: T ? T.c : null, rate: (L && L.rate) || (rd.pr.rate) || 33.43, boss: rd.pr.boss, t: rd.__revT });
    if (!rv) return; C.review = rv; G.HCXS && (G.HCXS.review = rv);
    const st = tstate(); if (st) st.pressShow = rv;
    slog('hcReview', { d: rv.target, K: rv.K, n: rv.n, hit: +rv.hit.toFixed(2), works: rv.works, edge: rv.edge, got: rv.got, truth: rv.truth, first: rv.first, span: rv.tab.length });
  }
  // the review lasts until the next beep series starts (as ChargeTime's: until the next plan), 2 min at most
  function reviewLive(now) { const rv = C.review; if (!rv) return null;
    if (now - rv.t > 120000 || (C.seriesAt != null && C.seriesAt > rv.t) || G.__hcNoReview) { C.review = null; if (G.HCXS) G.HCXS.review = null; const st = tstate(); if (st && st.pressShow === rv) st.pressShow = null; return null; }
    return rv; }
  G.hcReviewNow = () => reviewLive(performance.now());
  G.hcOnPress = function (pr) {
    const pl = C.plan || planNow(); if (!pl) { C.read = { pr, none: true }; return; }
    const off = pressOff(pr.err, pr.bias), counts = countsAround(pl);
    const r = counts && counts.every(v => v != null) ? pressRead(counts, R, pl.K, off) : null;
    const gu = pr.unc && r ? pressGapUnc(counts, R, pl.K, off, pr.unc.gapMs / 2 / (pr.rate || 33.43)) : null;
    // v36: never a count the read can't know: the frames within its own error (and half a picture gap) must agree on K
    const band = r ? pressBand(counts, R, pl.K, off, Math.max(pressU(pr), pr.unc ? pr.unc.gapMs / 2 / (pr.rate || 33.43) : 0)) : null;
    if (r) r.sure = !!band.sure && !(gu && gu.unc);
    C.read = { pr, pl, off, r, counts, gu, band, truth: null };
    try { reviewSet(C.read); } catch (x) {}     // v39: the post-press review (strip, % box), as ChargeTime's
    slog('hcPressRead', { boss: pr.boss, cue: pr.cue || 'hide', u: pressU(pr), d: pl.d, K: pl.K, off: +off.toFixed(2), frame: r ? pl.d + r.e : null, got: r && r.sure ? r.got : null, gotIfExact: r ? r.got : null, band: band ? [pl.d + band.lo, pl.d + band.hi] : null, bandCounts: band ? band.vals : null, sure: r ? r.sure : null, win: r ? [pl.d + r.lo, pl.d + r.hi] : null, inWin: r ? r.inWin : null, outlier: pr.outlier || false, gapMs: pr.unc ? pr.unc.gapMs : null, uncertain: !!(gu && gu.unc) || !!(r && !r.sure) });
  };
  /* v36: the bounce's count (bl_plan.js marioBounce, from the hide) checks the last read: which frame it was on the lock. A single
   * nearest frame other than the read's is learned in the read's place (hc_ext.js hcPressRelearn); a tie (one frame early or late) is
   * only said; no frame giving c says the lock or the first hit was wrong */
  G.hcOnBounce = function (c, o) {
    const rd = C.read; if (!rd || !rd.r || !rd.counts || rd.truth || c == null) return null;
    if (rd.pr.at != null && performance.now() - rd.pr.at > ((o && o.ms) || 0) + 8000) return null;
    const T = pressTruth(rd.counts, R, c, rd.off, pressU(rd.pr)); rd.truth = Object.assign({ c }, T);
    let relearn = null;
    // v37: a read that was not learned (Lakilester's bar hide, an outlier) is learned here only when the count names one frame
    const learnIt = T.e != null && (!T.agrees || rd.pr.learned === false) && Math.abs(T.e - rd.off) <= Math.max(2.5, pressU(rd.pr) + 0.5) && !rd.pr.unc;
    if (learnIt && typeof G.hcPressRelearn === 'function') {
      const errTrue = T.e + (rd.pr.bias || 0); relearn = G.hcPressRelearn(rd.pr.boss, rd.pr.err, errTrue, rd.pr.outlier || rd.pr.learned === false); rd.truth.errTrue = errTrue; rd.truth.relearn = relearn; }
    try { reviewSet(rd); } catch (x) {}
    slog('hcPressTruth', { boss: rd.pr.boss, cue: rd.pr.cue || 'hide', d: rd.pl.d, K: rd.pl.K, c, read: rd.pl.d + rd.r.e, off: +rd.off.toFixed(2), frames: T.frames.map(e => rd.pl.d + e), frame: T.e != null ? rd.pl.d + T.e : null, agrees: T.agrees, none: T.none, errRead: +(+rd.pr.err).toFixed(2), errTrue: rd.truth.errTrue != null ? +rd.truth.errTrue.toFixed(2) : null, biasNext: relearn });
    return rd.truth;
  };
  function css() {
    if ($('hc-count-css')) return; const st = document.createElement('style'); st.id = 'hc-count-css';
    st.textContent = '#hc-count { display: grid; grid-template-columns: auto 1fr; gap: 4px 16px; align-items: center; min-height: 92px; margin: 8px 0 6px; padding: 8px 12px; border-radius: 10px; border: 2px solid var(--line); background: color-mix(in srgb, var(--ink) 5%, transparent); }\n'
      + '#hc-count.on { border-color: var(--gold); background: color-mix(in srgb, var(--gold) 14%, transparent); }\n'
      + '#hc-count.now { border-color: var(--good); background: color-mix(in srgb, var(--good) 22%, transparent); }\n'
      + '#hc-count .big { font-family: var(--display); font-variant-numeric: tabular-nums; font-weight: 700; font-size: clamp(2.6rem, 11vw, 4.2rem); line-height: 1; min-width: 3.3ch; text-align: right; color: var(--ink); }\n'
      + '#hc-count.on .big { color: var(--gold); } #hc-count.now .big { color: var(--good); } #hc-count.off .big { color: var(--muted); font-size: clamp(1.4rem, 5vw, 1.9rem); }\n'
      + '#hc-count .beats { display: flex; gap: 10px; align-items: center; margin: 2px 0 4px; }\n'
      + '#hc-count .beats i { width: 18px; height: 18px; border-radius: 50%; border: 2px solid var(--gold); display: inline-block; }\n'
      + '#hc-count .beats i.last { width: 28px; height: 28px; } #hc-count .beats i.done { background: var(--gold); }\n'
      + '#hc-count .l1 { font-weight: 700; font-size: 1.05rem; } #hc-count .l2 { color: var(--muted); font-size: .9rem; font-variant-numeric: tabular-nums; }\n'
      + '#hc-count .rd { grid-column: 1 / -1; font-size: .95rem; font-variant-numeric: tabular-nums; } #hc-count .rd b.bad { color: var(--warn); } #hc-count .rd b.ok { color: var(--good); }\n'
      /* v39: the press readout and the bounce landings share one fixed line (ellipsis, the whole in its tooltip), and the box keeps one
       * height (v38's 92 px + this line): neither a lock nor a press moves anything */
      + '#hc-count { min-height: 101px; } #hc-count #hc-count-rd { height: 17px; line-height: 17px; font-size: .85rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n'
      + '@media (max-width: 520px) { #hc-count { grid-template-columns: 1fr; } #hc-count .big { text-align: left; } }\n';
    document.head.appendChild(st);
  }
  function el() {
    let e = $('hc-count'); if (e) return e;
    const strip = $('strip'); const wrap = strip ? strip.closest('.strip-wrap') : null; if (!wrap) return null;
    css(); e = document.createElement('div'); e.id = 'hc-count'; e.className = 'off'; e.setAttribute('role', 'timer'); e.setAttribute('aria-live', 'off');
    e.innerHTML = '<div class="big" id="hc-count-big">–</div><div><div class="beats" id="hc-count-beats"></div><div class="l1" id="hc-count-l1"></div><div class="l2" id="hc-count-l2"></div></div><div class="rd" id="hc-count-rd"></div>'
      + '<div class="rd" id="hc-count-dmgrow"><span id="hc-count-dmg"></span> <button type="button" id="hc-count-dmgm" title="First hit one less">−</button> <button type="button" id="hc-count-dmgp" title="First hit one more">+</button>'
      + ' · <label title="Moves the dots and PRESS A later (ms) on top of the audio delay the browser reports, so they land on the beep you hear">countdown offset <input id="hc-count-off" type="number" step="5" min="-200" max="300" style="width:4.5em"> ms</label></div>';
    const bump = k => { const d = $('hc-dmg0'); if (!d) return; const was = +d.value || 1, v = Math.max(1, was + k); d.value = v; d.dispatchEvent(new Event('change')); slog('hcDmg0Set', { from: was, to: v, why: 'tap' }); tick(); };
    { const o = e.querySelector('#hc-count-off'); o.value = countOff(); o.addEventListener('change', () => { const v = parseFloat(o.value); try { G.localStorage.setItem('hc-countoff', String(Number.isFinite(v) ? v : COUNT_OFF_DEFAULT)); } catch (x) {} slog('hcCountOff', { ms: countOff() }); }); }
    e.querySelector('#hc-count-dmgm').addEventListener('click', () => bump(-1)); e.querySelector('#hc-count-dmgp').addEventListener('click', () => bump(1));
    wrap.parentNode.insertBefore(e, wrap); return e;
  }
  /* v20 (12-12 14:37: planned with first hit 4, the bounce started at 7 - two Super Charges): the damage the plan assumes, next to it,
   * one tap to correct (each hit's damage sets how many random numbers its firework draws: show_damage_fx -> fx_firework, 6 / 8 / 10 / 11
   * for < 3 / < 5 / < 9 / 9+, so a wrong first hit moves every later roll) */
  const dmg0Now = () => { const h = HC(); return h && h.hcDmg0 ? h.hcDmg0() : null; };
  function dmgHtml() { const h = HC(); if (!h) return ''; const d0 = h.hcDmg0(), hp = h.hcHp(), seq = []; for (let i = 0; i < 4; i++) seq.push(Math.max(1, d0 - i));
    const ch = G.BLX && boss() === 'blooper' && G.BLX.plus && G.BLX.plus.length ? ' (' + G.BLX.plus.length + ' Charge' + (G.BLX.plus.length > 1 ? 's' : '') + ' read)' : '';
    const ab = typeof G.hcAtkBonus === 'function' ? G.hcAtkBonus() : null, abT = ab && ab.parts.length ? ' (' + ab.text + ')' : '';
    return 'Plan assumes first hit <b>' + d0 + '</b>' + ch + abT + ': ' + seq.join(', ') + ', … · ' + (hp === Infinity ? 'no HP limit' : 'kill at ' + hp + ' HP') + ' · wrong? fix it here:'; }
  const set = (id, h) => { const x = $(id); if (x && x.__h !== h) { x.innerHTML = h; x.__h = h; } };
  const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  /* v39 (the runner: "it should not say '47+' for anything"): a plan is its exact count on the aimed frame; "K or more" only without one */
  function capTxt(n, K) { return n != null ? n + (n === 1 ? ' bounce' : ' bounces') : K + ' or more'; }
  function readHtml() {
    const c = C.read; if (!c) return '';
    if (c.none) return 'Last press: ' + Math.abs(c.pr.err).toFixed(1) + ' frames ' + (c.pr.err >= 0 ? 'after' : 'before') + ' the last beep (no plan to compare).';
    const lateTxt = Math.abs(c.off) < 0.5 ? 'on time (' + (c.off >= 0 ? '+' : '') + c.off.toFixed(1) + ' frames)' : Math.abs(c.off).toFixed(1) + ' frames ' + (c.off > 0 ? 'late' : 'early');
    let s = 'Last press: <b class="' + (Math.abs(c.off) < 1.5 ? 'ok' : 'bad') + '">' + lateTxt + '</b> for ' + capTxt(c.pl.n, c.pl.K) + ' on frame ' + c.pl.d;
    if (c.gu && c.gu.unc) return 'Last press: <b>?</b> uncertain: a ' + c.pr.unc.gapMs + ' ms picture gap - read ' + (c.off >= 0 ? '+' : '') + c.off.toFixed(1) + ' frames, anywhere from frame ' + (c.pl.d + c.gu.lo) + ' to ' + (c.pl.d + c.gu.hi) + ', and the window for ' + c.pl.K + ' or more ends inside that (not learned).';
    if (c.r) { const w = c.r.lo === c.r.hi ? 'frame ' + (c.pl.d + c.r.lo) + ' only' : 'frames ' + (c.pl.d + c.r.lo) + '..' + (c.pl.d + c.r.hi);
      if (c.r.sure === false && c.band) {     // v36: the read can't split these frames: no count claimed
        const fr = []; for (let i = 0; i < c.band.vals.length; i++) fr.push((c.pl.d + c.band.lo + i) + ': ' + c.band.vals[i]);
        s += ' → about frame ' + (c.pl.d + c.r.e) + ' (±' + Math.max(1, Math.round((c.band.hi - c.band.lo) / 2)) + '): <b>?</b> the lock gives ' + fr.join(', ') + ' - the bar hide can\'t tell these frames apart, so the count is not known from the press (' + c.pl.K + ' or more on ' + w + ')' + (c.pr.unc ? ' (a ' + c.pr.unc.gapMs + ' ms picture gap, not learned)' : '');
      } else s += ' → frame ' + (c.pl.d + c.r.e) + (c.r.clipped ? ' (or further)' : '') + ': <b class="' + (c.r.got >= c.pl.K ? 'ok' : 'bad') + '">' + c.r.got + '</b> on the lock (the frames either side give the same)' + ' · ' + c.pl.K + ' or more on ' + w + ' · ' + (c.r.inWin ? 'inside it' : 'outside the planned window') + (c.pr.unc ? ' (a ' + c.pr.unc.gapMs + ' ms picture gap, not learned)' : '');
      const T = c.truth; if (T) { const f = e => c.pl.d + e;     // (one line in place of the read's: the box keeps its height)
        s = 'Last press for ' + capTxt(c.pl.n, c.pl.K) + ' on frame ' + c.pl.d + ' (read ' + (c.off >= 0 ? '+' : '') + c.off.toFixed(1) + '): the bounce did <b class="' + (T.c >= c.pl.K ? 'ok' : 'bad') + '">' + T.c + '</b> - ' + (T.none ? 'no frame within ' + R + ' of ' + c.pl.d + ' gives ' + T.c + ' on the lock - the lock (or the first hit) was wrong, not the press.'
          : T.agrees ? 'frame ' + f(c.r.e) + ' gives ' + T.c + ' on the lock, as read.'
          : 'on the lock that is frame ' + T.near.map(f).join(' or ') + ', not ' + f(c.r.e) + (T.e != null ? ' (learned as the press: ' + (T.errTrue >= 0 ? '+' : '') + (+T.errTrue).toFixed(1) + ' frames against the beep)' : ' (one frame either side: the press is not learned from it)') + '.'); } }
    if (c.pr.outlier === true) s += ' <small>(far from your usual timing: not learned)</small>';
    const hp = HC() && HC().hcHp(); if (hp === Infinity) s += ' <small>· Enemy HP left is not set: a kill ends the bounce early.</small>';
    return s;
  }
  function tick() {
    const e = el(); if (!e) return;
    const id = boss(), now = performance.now(), S = G.__hcBeepSeries || null;
    if (S && S !== C.seriesSeen) { C.seriesSeen = S; C.seriesAt = now; if (S.lag == null) { S.lagBrowser = Math.round(C.lag || 0); S.off = countOff(); S.lag = S.lagBrowser + S.off; } C.read = null; C.plan = planNow(); slog('hcCount', { tPress: Math.round(S.tPress), n: S.n, g: S.g, d: C.plan ? C.plan.d : null, K: C.plan ? C.plan.K : null, lag: S.lag, lagBrowser: S.lagBrowser, countOff: S.off, lags: C.lags.length, dmg0: dmg0Now() }); }
    const cs = heardState(S, now);
    let cls, big, beats = '', l1, l2;
    if (cs && !cs.over) {
      cls = cs.left <= 0.05 ? 'now' : 'on'; big = cs.left > 0 ? cs.left.toFixed(1) : 'A';
      beats = cs.beats.map((t, i) => '<i class="' + (i === cs.beats.length - 1 ? 'last ' : '') + (i < cs.done ? 'done' : '') + '"></i>').join('');
      const pl = C.plan; l1 = pl && pl.src === 'hold' ? (cls === 'now' ? 'RELEASE (B)' : 'Release the message (B or A) on the last beep') + ' · for ' + pl.K + ' or more (row ' + pl.d + ')'
        : (cls === 'now' ? 'PRESS A' : 'Press A on the last beep') + (pl ? ' · ' + capTxt(pl.n, pl.K) + ' on frame ' + pl.d : '');
      l2 = 'Beat ' + Math.min(cs.done, cs.beats.length) + ' of ' + cs.beats.length + ' · ' + (S.g / 1000).toFixed(2) + ' s apart · drawn as heard (audio +' + (S.lag || 0) + ' ms)';
    } else if (id === 'blooper' && G.BLMSGX && G.BLMSGX.on && (G.BLMSGX.st === 'reading' || G.BLMSGX.st === 'locked')) {     // v22: Blooper's message held
      const Mx = G.BLMSGX, Pl = Mx.plan, last = Mx.lock && Mx.lock.rows[Mx.lock.rows.length - 1]; cls = 'on'; big = 'HOLD';
      if (Mx.st === 'reading') { l1 = 'Keep holding the message: reading its shake'; l2 = Mx.msg || ''; }
      else if (Pl && !Pl.none && last) { const sec = Math.max(0, (Pl.tPress != null ? Pl.tPress - now : (Pl.A - last.row) * 33.43) / 1000); big = sec.toFixed(1); l1 = 'Hold… release (B or A) in ' + sec.toFixed(1) + ' s for ' + Pl.K + ' or more'; l2 = 'The beeps start about 4 s before the release · then mash A through the intro text'; }
      else { const hl = G.__blMsg && G.__blMsg.holdLine ? G.__blMsg.holdLine() : null;     // v25: the rolling scan's best so far
        if (hl && hl.l1) { l1 = hl.l1; l2 = hl.l2 || ''; } else { l1 = 'Seed found: keep holding'; l2 = Mx.scan ? 'Planning the release…' : (Mx.worldMsg ? 'Waiting: ' + Mx.worldMsg : ''); } }
    } else if (!locked(id)) { cls = 'off'; big = 'NOT LOCKED'; l1 = 'No countdown: no seed held for this boss.'; l2 = 'The status below says how to read it.';
      // v17 (12-12 13:06 phase 2: "no lock, 4 cap, 2 charges"): Bowser's aura read locked, the plain Super Charge read did not - say so here
      if (id === 'laki' && G.LAKIR && G.LAKIR.on && G.LAKIR.deadline && G.LAKIR.reread && typeof G.lakiParseRoute === 'function' && (G.lakiParseRoute(G.LAKIR.text)[G.LAKIR.turn - 1] || {}).m === 'B') { big = 'RE-READ'; l1 = 'New bounce turn: re-read the flowers now (stay on Mario\'s menu).'; l2 = 'Nothing carries from the last bounce turn.'; }
      /* v36 (12-17 17:07 console, boss 'fb2'): the Super Charge locked on the true seed (37f12fc7, on the video's seed watch), yet this box
       * said "NO PLAN: Bowser's aura is up" for a minute - the aura note of the attempt before (within 2 min) outlived the new lock; and the
       * engine's T7 plan never came because Lakilester had moved before Mario (its turn model needs the Do Nothing after the Super Charge) */
      const F2 = typeof FB2 !== 'undefined' ? FB2 : null, f2Lock = id === 'fb2' && F2 && F2.on && F2.tLock != null && !F2.t7 ? F2.tLock : null;
      const A = G.__hcAura && G.__hcAura.st; if (A && A.msg && /aura is up/.test(A.msg) && (id === 'fb2' || id === 'fb2c') && performance.now() - A.t < 120000 && !(f2Lock != null && f2Lock > A.t)) { big = 'NO PLAN'; l1 = 'Bowser\'s aura is up: no bounce can be planned now.'; l2 = 'Do not bounce on a guess: the cap is luck. See the status.'; }
      else if (id === 'fb2' && typeof CHG !== 'undefined' && CHG && (CHG.state === 'notseen' || (CHG.state === 'armed' && CHG.trig && CHG.trig.fal)) && !(F2 && F2.on)) {     // v38 (12-19 16:09: "why no beeps")
        big = 'NO READ'; l1 = CHG.state === 'notseen' ? 'Charge not read: ' + (CHG.why || 'Mario not found on the captured frames') + '.' : 'Charge not read: the burst looked like a false trigger.';
        l2 = 'No seed, so no plan and no beeps this turn. Super Charge again with the whole battle in view.'; }
      else if (f2Lock != null) { big = 'WAIT'; l1 = 'Super Charge read: waiting for Lakilester\'s Do Nothing and Bowser\'s turn; the plan comes on the next target screen.';
        l2 = 'Only this order is carried: Mario\'s Super Charge first, then Lakilester\'s Do Nothing. If Lakilester moved first, no plan comes this turn (read ' + Math.round((performance.now() - f2Lock) / 1000) + ' s ago).'; } }
    else if (typeof G.hcLockReady === 'function' && !G.hcLockReady(id).ok) { const R = G.hcLockReady(id); cls = 'off';     // v38: no beeps on a doubtful / unconfirmed lock
      big = R.why === 'doubt' ? 'LOCK LOST' : 'CHECKING'; l1 = R.msg; l2 = R.why === 'doubt' ? 'Stay on the menu: the flowers are read again; a coin shine or a fitting flower brings the lock back.' : 'A fresh lock needs two more flowers or one coin shine to fit (about 1-3 s).'; }
    else { const M = G.HCMAX, T = M && M.on ? M.target : null; cls = 'off'; big = 'LOCKED';
      l1 = T ? 'Next: ' + capTxt(T.n != null ? T.n : null, T.K) + ' in ' + mmss(T.eta) + ' (frame ' + T.d + ')' : M && M.on && M.msg ? M.msg : 'Waiting for the plan.';
      const ot = M && M.on && typeof M.optsText === 'function' ? M.optsText().replace(/^ · /, '') : '';     // v31: the waits it knows, however long
      l2 = (ot ? ot.charAt(0).toUpperCase() + ot.slice(1) + '. ' : '') + 'The countdown starts with the beeps (about 4 s before the press).'; }
    if (e.className !== cls) e.className = cls;
    set('hc-count-big', big); set('hc-count-beats', beats); set('hc-count-l1', l1); set('hc-count-l2', l2); { const rh = readHtml(), tl = timeline(id, now); set('hc-count-rd', rh || tl || '&nbsp;'); const x = $('hc-count-rd'), tt = [rh.replace(/<[^>]+>/g, ''), tl].filter(Boolean).join(' — '); if (x && x.title !== tt) x.title = tt; }     // v39: the readout, or the bounces' landings, on one fixed line
    { const row = $('hc-count-dmgrow'), show = locked(id) || !!(cs && !cs.over); if (row) row.hidden = !show; if (show) set('hc-count-dmg', dmgHtml()); }
  }
  /* v39 (the runner: "the page should specify when each bounce should land"): the plan's exact count on its frame and when each bounce
   * lands (hc_max.js timesText: the models' own hit frames, the Boots' rhythm); after a press, the frame the bounce's count put it on */
  function timeline(id, now) {
    if (G.__hcNoTimeline || !G.HCBT) return '';
    const per = typeof G.hcBootsPer === 'function' ? G.hcBootsPer() : 26, L = G.HCX && G.HCX[id], rate = (L && L.rate) || 33.43;
    const rv = reviewLive(now); if (rv && rv.boss === id) { const n = rv.truth != null ? rv.truth : rv.got; if (n == null) return '';
      return 'Last press (frame ' + Math.round(rv.hit) + (rv.truth != null ? ', the bounce did ' + rv.truth : '') + '): ' + G.HCBT.timesText(id, Math.round(rv.hit), n, rate, per); }
    let pl = C.plan && heardState(G.__hcBeepSeries, now) && !heardState(G.__hcBeepSeries, now).over ? C.plan : null;
    if (!pl) { const M = G.HCMAX, T = M && M.on ? M.target : null; if (T && T.n != null) pl = { d: T.d, n: T.n, src: 'max' };
      else { const p = G.HCXL && G.HCXL.plan; if (p && !p.none && p.id === id && p.n != null) pl = { d: p.d, n: p.n, src: 'route' }; } }
    if (!pl || pl.src === 'hold' || pl.n == null) return '';
    return 'Plan: ' + G.HCBT.timesText(id, pl.d, pl.n, rate, per); }
  function reset() { C.read = null; C.plan = null; G.__hcBeepSeries = null; }
  // the capture's frame times (every hcxFrame), for the gap before the bar hide; the engine's own target-close note (V.closeUnc) too
  const FT = []; { const o = G.hcxFrame; G.hcxFrame = function (t) { FT.push(t); if (FT.length > 240) FT.shift(); return o ? o.apply(this, arguments) : undefined; }; }
  G.hcPressGap = tHide => { let prev = null; for (let i = FT.length - 1; i >= 0; i--) if (FT[i] < tHide - 0.5) { prev = FT[i]; break; }
    let gap = prev != null ? tHide - prev : 0; const V = G.__tot && G.__tot.V; if (V && V.closeUnc && Math.abs(V.closeUnc.t - tHide) < 1500 && performance.now() - V.closeUnc.at < 5000) gap = Math.max(gap, V.closeUnc.gap || 0);
    return gap > 45 ? { gapMs: Math.round(gap) } : null; };
  /* v17: each saved log says what it is: top-level tool / boss / mode (+ every boss used this session), the boss in the file name
   * (HighCaps-v17-<boss>-<time>.json: build_hc.py hooks the engine's log writer), and an 'attempt' event at each new fight / lock */
  const BOSS_NAME = { blooper: 'blooper', laki: 'laki', fb2c: 'final-bowser-p2', fb2: 'final-bowser-p2-sc' };
  const used = [];
  const bossName = id => BOSS_NAME[id] || id || 'none';
  function noteBoss(id) { const n = bossName(id); const i = used.indexOf(n); if (i >= 0) used.splice(i, 1); used.push(n); }
  G.__hcLogMeta = () => { const id = boss(), h = HC(); noteBoss(id); return { boss: bossName(id), mode: h && h.hcMode ? h.hcMode() : null, bosses: used.slice() }; };
  // HighCaps-v17-<boss>-<date>_<time>.json (local time, as OBS names its clips)
  G.__hcLogName = d => { const z = n => String(n).padStart(2, '0'); return 'HighCaps-' + (G.__hcVersion || 'v') + '-' + bossName(boss()) + '-' + d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + '_' + z(d.getHours()) + '-' + z(d.getMinutes()) + '-' + z(d.getSeconds()) + '.json'; };
  function attempt(why, extra) { const id = boss(), h = HC(); noteBoss(id); slog('attempt', Object.assign({ boss: bossName(id), mode: h && h.hcMode ? h.hcMode() : null, why }, extra || {})); }
  { const o = G.hcxSetLock; if (typeof o === 'function') G.hcxSetLock = function (id, lock) { const was = G.HCX && G.HCX[id]; const r = o.apply(this, arguments); if (lock && !was) attempt('lock', { lockBoss: bossName(id), states: lock.cands ? lock.cands.length : null }); return r; }; }
  if (typeof document !== 'undefined') setTimeout(function wire() {
    if (!G.__hc || !G.__hcPage || !$('strip')) return setTimeout(wire, 200);
    const rs = $('hc-reset'); if (rs) rs.addEventListener('click', reset);
    const bs = $('hc-boss'); if (bs) bs.addEventListener('change', () => { reset(); attempt('boss'); });
    attempt('open');
    const loop = () => { try { tick(); } catch (x) {} (G.requestAnimationFrame || (f => setTimeout(f, 33)))(loop); }; loop();
    setInterval(() => { try { tick(); } catch (x) {} }, 100);     // (a hidden tab stops requestAnimationFrame)
    setInterval(() => { try { sampleLag(); } catch (x) {} }, 250);
  }, 0);
})(typeof window !== 'undefined' ? window : globalThis);
