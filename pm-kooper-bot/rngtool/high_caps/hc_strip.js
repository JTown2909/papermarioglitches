/* High Caps: the plan on the timeline strip (12-08 console: "when i bounced there was nothing visible on the timeline, only beeps").
 * The page's strip shows st.plan, which High Caps' own plans (Route test / Plan & beep for Lakilester, Blooper and phase 2's
 * coin + lightning lock; Max mode for every boss) never set: they schedule the beeps themselves. Two hooks the High Caps build
 * inserts (high_caps/build_hc.py; the timer's build has neither):
 *   window.hcxStripData()     at the start of stripData(): the cells - frame f good (green) when the plan's cap is likely on it,
 *                             its chance as the shading, the clock that puts the aimed frame on the now-line at its beep
 *   window.hcxStripOverlay()  after drawStrip(): the aimed frame's marker and cap, each cell's bounce count, and past the right
 *                             edge a gold arrow with "window in N s" (as the timer's T7 strip, v258)
 * A plan's cell f is the model frame f (the boss interface's frameNow / pressT clock). Phase 2's Super Charge read outside Max mode
 * plans through the page's own T7 planner (st.plan), so it is left to the page. */
(function (G) {
  'use strict';
  const P = () => G.__hcPage || null, HC = () => G.__hc || null;
  const num = k => (P() ? P().num(k) : 0);
  const SPAN_BACK = 20, SPAN_FWD = 70, MAXF = 2400;
  const S_ = G.HCXS = { key: null, data: null, view: null };
  /* the clock that puts frame d's centre on the now-line at pressT(d - 0.5) (the beep's press time without the press offset) */
  function tLastFor(pressT, d, rate) { const voff = num('voff') || 0; return pressT(d - 0.5) - (d + 0.5 - 1 + voff) * rate; }
  /* Route test / Plan & beep (Lakilester, Blooper, phase 2 coin + lightning): the weighted chance of the plan's cap per frame */
  function fromPlan() {
    const X = G.HCXL, pl = X && X.plan, h = HC(); if (!pl || pl.none || pl.d == null || !pl.id || !h) return null;
    if (h.hcBoss() !== pl.id) return null;
    const B = h.HC_BOSSES[pl.id], L = G.HCX && G.HCX[pl.id]; if (!B || !L || !L.rate) return null;
    const S = B.states(); if (!S || !S.length) return null;
    const now = performance.now(), fNow = Math.floor(B.frameNow(now)), g = pl.g || 2;
    if (now > pl.tPress + 3000) return null;     // the plan has passed: the page's own strip again
    const lo = Math.max(pl.d - 400, fNow - SPAN_BACK), hi = Math.min(lo + MAXF, Math.max(pl.d + 12, fNow + SPAN_FWD));
    const key = [pl.id, pl.made, pl.d, g, S.length, lo, hi].join('|');
    if (S_.key !== key) {
      const top = S.slice().sort((a, b) => (b.w || 1) - (a.w || 1)).slice(0, 32), tot = top.reduce((a, o) => a + (o.w || 1), 0);
      const n = hi - lo + 1, tab = new Array(n), chance = new Array(n), cap = new Array(n);
      for (let i = 0; i < n; i++) { const f = lo + i; let s = 0, best = -1, bw = -1;
        for (const o of top) { let b; try { b = B.bounces(o, f); } catch (e) { b = 0; } const w = o.w || 1; if (b >= g) s += w; if (w > bw) { bw = w; best = b; } }
        chance[i] = s / tot; tab[i] = chance[i] >= 0.5; cap[i] = best; }
      S_.key = key; S_.data = { src: 'hc', tab, chance, cap, first: lo, rate: L.rate, target: pl.d, K: g, n: pl.n != null ? pl.n : cap[pl.d - lo], pressT: d => B.pressT(d) };
    }
    return S_.data;
  }
  /* Max mode (every boss): the scanned caps per frame for the aim, green where they reach the aimed cap */
  function fromMax() {
    const MX = G.HCMAX; if (!MX || !MX.on || !MX.target || !MX.b) return null;
    const caps = (P() && document.getElementById('hc-max-mode') && document.getElementById('hc-max-mode').value === 'perfect') ? MX.capP : MX.capS; if (!caps) return null;
    const b = MX.b, T = MX.target, now = performance.now(), base = MX.base - 2, kNow = Math.floor(b.frameNow(now)) - base;
    const lo = Math.max(0, Math.min(T.d - base - 400, kNow - SPAN_BACK)), hi = Math.min(caps.length - 1, lo + MAXF, Math.max(T.d - base + 12, kNow + SPAN_FWD));
    const key = ['max', MX.key, T.d, T.K, lo, hi, MX.ranked].join('|');
    if (S_.key !== key) { const n = Math.max(0, hi - lo + 1), tab = new Array(n), cap = new Array(n);
      for (let i = 0; i < n; i++) { const c = caps[lo + i] || 0; cap[i] = c; tab[i] = c >= T.K; }
      S_.key = key; S_.data = { src: 'hc', tab, chance: null, cap, first: base + lo, rate: b.rate, target: T.d, K: T.K, n: T.n, pressT: d => b.pressT(d) }; }
    if (S_.data) S_.data.n = T.n;     // (the exact count comes a tick after the aim)
    return S_.data;
  }
  G.hcxStripData = function () {
    /* v39: after a press, ChargeTime's post-press review (hc_count.js reviewOf: the plan's frames, the aimed frame, the frame hit) until
     * the next series starts; the page draws it as its own pressShow */
    { const rv = typeof G.hcReviewNow === 'function' ? G.hcReviewNow() : null; if (rv) { S_.key = 'review:' + rv.t + ':' + rv.hit; S_.data = rv; return rv; } }
    let D = null; try { D = fromMax() || fromPlan(); } catch (e) { D = null; }
    if (!D) { S_.view = null; return null; }
    // the run of good frames holding the aim: the gold window bars
    const i0 = D.target - D.first; let a = i0, z = i0;
    if (D.tab[i0]) { while (a > 0 && D.tab[a - 1]) a--; while (z < D.tab.length - 1 && D.tab[z + 1]) z++; }
    return { src: 'hc', tab: D.tab, tab4: null, chance: D.chance, first: D.first, tLast: tLastFor(D.pressT, D.target, D.rate), rate: D.rate,
      w: { start: D.first + a, end: D.first + z, length: z - a + 1 }, target: D.target, stale: false };
  };
  /* v39: over the review: each cell's count (white where it reaches the plan's K), and the plan's exact count over the aimed frame */
  function reviewOverlay(D, gm) {
    const cv = document.getElementById('strip'); if (!cv) return; const ctx = cv.getContext('2d'), dpr = G.devicePixelRatio || 1, cw = gm.cw, X = f => (f - gm.v0) * cw, Y0 = 26, CH = 56;
    const mono = getComputedStyle(document.documentElement).getPropertyValue('--mono').trim() || 'monospace'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (cw >= 12) { ctx.font = '600 ' + (cw >= 18 ? 11 : 9) + 'px ' + mono; ctx.textAlign = 'center';
      for (let f = Math.floor(gm.v0); f <= gm.v0 + gm.span + 1; f++) { const i = f - D.first; if (i < 0 || i >= D.cap.length) continue; ctx.fillStyle = D.tab[i] ? '#ffffff' : '#ffd0d0'; ctx.fillText(String(D.cap[i]), X(f + 0.5), Y0 + CH - 6); }
      ctx.textAlign = 'left'; }
    S_.view = { review: true, frame: D.target, hit: +D.hit.toFixed(2), works: D.works, got: D.got, truth: D.truth };
  }
  /* drawn over the page's strip: the aim marker, the cap per cell, the arrow when the aim is past the right edge */
  G.hcxStripOverlay = function () {
    const VV = G.__tot && G.__tot.V, D = S_.data, gm = VV ? VV.stripGeom : null; S_.view = null;
    if (D && D.src === 'press' && gm && gm.target === D.target) return reviewOverlay(D, gm);
    if (!D || !gm || gm.nowD == null || !G.hcxStripData || S_.key == null || gm.target !== D.target) return;
    const cv = document.getElementById('strip'); if (!cv) return;
    const ctx = cv.getContext('2d'), dpr = G.devicePixelRatio || 1, W = gm.W, cw = gm.cw, X = f => (f - gm.v0) * cw, Y0 = 26, CH = 56;
    const cssv = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim(), gold = cssv('--gold') || '#d4a017', bg = cssv('--panel') || '#222', mono = cssv('--mono') || 'monospace';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // the bounce count in each cell wide enough for it
    if (cw >= 12) { ctx.font = '600 ' + (cw >= 18 ? 11 : 9) + 'px ' + mono; ctx.textAlign = 'center';
      for (let f = Math.floor(gm.v0); f <= gm.v0 + gm.span + 1; f++) { const i = f - D.first; if (i < 0 || i >= D.cap.length) continue;
        ctx.fillStyle = D.tab[i] ? '#ffffff' : '#ffd0d0'; ctx.fillText(String(D.cap[i]), X(f + 0.5), Y0 + CH - 6); } ctx.textAlign = 'left'; }
    const xm = X(D.target + 0.5), sec = Math.max(0, (D.target + 0.5 - gm.nowD) * D.rate / 1000), lab = (D.n != null ? D.n + ' bounces' : D.K + ' or more') + ' in ' + (sec >= 10 ? Math.round(sec) : sec.toFixed(1)) + ' s';
    if (xm <= W - 4) {
      ctx.fillStyle = bg; ctx.fillRect(xm - 3, Y0 - 2, 6, CH + 4); ctx.fillStyle = gold; ctx.fillRect(xm - 1.5, Y0 - 12, 3, CH + 24);
      ctx.beginPath(); ctx.moveTo(xm - 7, Y0 - 20); ctx.lineTo(xm + 7, Y0 - 20); ctx.lineTo(xm, Y0 - 11); ctx.closePath(); ctx.fill();
      ctx.font = '700 12px ' + mono; ctx.textAlign = 'center'; ctx.fillText(lab, Math.max(40, Math.min(W - 40, xm)), Y0 - 22); ctx.textAlign = 'left';
      S_.view = { aimX: +xm.toFixed(1), frame: D.target, K: D.K, sec: +sec.toFixed(1) };
    } else {
      const al = 'window in ' + (sec >= 10 ? Math.round(sec) : sec.toFixed(1)) + ' s ▶';
      ctx.fillStyle = gold; ctx.beginPath(); ctx.moveTo(W - 2, Y0 + CH / 2); ctx.lineTo(W - 14, Y0 + CH / 2 - 10); ctx.lineTo(W - 14, Y0 + CH / 2 + 10); ctx.closePath(); ctx.fill();
      ctx.font = '700 12px ' + mono; ctx.textAlign = 'right'; ctx.fillText((D.n != null ? D.n + ' bounces ' : D.K + ' or more ') + al, W - 4, Y0 - 4); ctx.textAlign = 'left';
      S_.view = { ahead: { sec: +sec.toFixed(1), label: al }, frame: D.target, K: D.K };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
