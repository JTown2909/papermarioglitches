/* High Caps live glue for Lakilester and Blooper (loaded by the High Caps page only, after laki_model.js, laki_flowers.js,
 * laki_search.js, powerbounce/blmodel.js and hc_ext.js; build_page.py appends them). The page calls:
 *   window.hcxFrame(t, present)  every capture frame (Lakilester: the game picture goes to the flower tracker)
 *   window.hcxShine(t)           every coin shine onset the page reads (Blooper: the coin lock; Lakilester: coin phases)
 *   window.hcxCoinBack(ms)       the coin came back after being hidden (an action: every read starts over)
 *   window.hcxStatus()           the status line's HTML
 * Lakilester: the background flowers (4 draws per spawn) -> lakiFastSearch in workers -> hcxSetLock('laki'). Blooper: the
 * coin's shine pattern (as the High Power Bounce Manipulator) -> PMRNG.searchShineStart in workers -> hcxSetLock('blooper').
 * Either lock is planned by hcxPlan (the target cap or Auto at Best chance, the learned press spread, the look-ahead) on the
 * Plan & beep button / Space, or by itself while the page sees the target screen. Pure parts (hcxPlanRows, hcxBlooperLock,
 * hcxLakiObs) take their inputs as arguments so node tests can run them. */
(function (G) {
  'use strict';
  const LS = (k, v) => { try { if (v === undefined) return JSON.parse(G.localStorage.getItem('hc-' + k) || 'null'); G.localStorage.setItem('hc-' + k, JSON.stringify(v)); } catch (e) { return null; } };
  const P = () => G.__hcPage || null, HC = () => G.__hc || null;
  const slog = (e, d) => { const p = P(); if (p) p.slog(e, d); };
  const FRAME = () => (P() ? P().FRAME : 1000 / 30);
  /* the console's frame time (the page's consoleRate, measured from the session's coin shines; a real N64's 33.427 ms until then):
   * the frame clock of a long wait (Max mode) must run at the console's rate, not the 59.94 Hz field pair's 33.367 */
  const RATE = () => { const p = P(); const r = p && typeof p.consoleRate === 'function' ? p.consoleRate() : 0; return r > 30 && r < 36 ? r : FRAME(); };
  /* clock fit: the lock's game frames fm seen at page times t -> t0 + rate * fm (least squares once they span 600+ frames, the rate
   * kept within 0.5% of the start rate; else the start rate and the mean offset) */
  function hcxFitClock(pts, rate0) {
    const n = pts.length; if (!n) return null; let mf = 0, mt = 0; for (const p of pts) { mf += p.fm; mt += p.t; } mf /= n; mt /= n;
    let rate = rate0; if (n >= 4 && pts[n - 1].fm - pts[0].fm >= 600) { let sff = 0, sft = 0; for (const p of pts) { sff += (p.fm - mf) ** 2; sft += (p.fm - mf) * (p.t - mt); } const k = sft / sff; if (Math.abs(k / rate0 - 1) < 0.005) rate = k; }
    return { t0: mt - rate * mf, rate };
  }
  const num = k => (P() ? P().num(k) : 0);
  const BITS_S = -Math.log2(310 / 1010), BITS_N = -Math.log2(700 / 1010);
  const X = G.HCXL = { T0: null, fLast: -1, tracker: null, coins: [], taps: [], searching: false, searchedAt: -1, lakiMsg: '', blMsg: '', plan: null, workers: [] };

  /* ---------- settings ---------- */
  const CFG_IDS = { r: 'hc-fr', rg: 'hc-frg', b: 'hc-fb', min: 'hc-fmin', n: 'hc-fn' };
  function cfg() { const o = { r: 200, rg: 40, b: 140, min: 6, n: 6 };     // v17.1: 6 flowers (console videos: 34-44 seeds, the true one always among them; 7 leave 1-2) if (typeof document === 'undefined') return o;
    for (const k in CFG_IDS) { const e = document.getElementById(CFG_IDS[k]); if (e && e.value !== '') o[k] = +e.value; } return o; }
  function boss() { const h = HC(); return h ? h.hcBoss() : 'fb2'; }

  /* ---------- the plan: every state's bounce count on frames from-2 .. from+W+2, then the frame for the cap ---------- */
  function hcxPlanRows(B, S, from, W) { return S.map(o => { const r = new Int16Array(W + 5); for (let k = 0; k < W + 5; k++) r[k] = B.bounces(o, from - 2 + k); return r; }); }
  /* rows from hcxPlanRows; PD the press spread [[e, q]]; G the cap or 'auto' (edge = Best chance). -> { d, g, p, pp, dist } */
  function hcxPlanPick(S, rows, from, W, PD, G, edge) {
    const tot = S.reduce((a, o) => a + (o.w || 1), 0);
    const pAt = (k, g) => { let s = 0, sp = 0; rows.forEach((r, i) => { const w = (S[i].w || 1); if (r[k + 2] >= g) sp += w; for (const [e, q] of PD) if (r[k + 2 + e] >= g) s += w * q; }); return [s / tot, sp / tot]; };
    let mx = 2; for (const r of rows) for (const v of r) if (v > mx) mx = v;
    const best = g => { let b = null; for (let k = 0; k <= W; k++) { const [p, pp] = pAt(k, g); if (!b || p > b.p + 1e-9) b = { k, p, pp }; } return b; };
    let g = G, b;
    if (G === 'mean') { // the most bounces on average under the press spread (Lakilester route mode, bounce turns still to come)
      const eAt = k => { let s = 0; rows.forEach((r, i) => { const w = (S[i].w || 1); for (const [e, q] of PD) s += w * q * r[k + 2 + e]; }); return s / tot; };
      let bk = 0, be = -1; for (let k = 0; k <= W; k++) { const e = eAt(k); if (e > be + 1e-9) { be = e; bk = k; } }
      g = Math.max(2, Math.floor(be)); const [p, pp] = pAt(bk, g); b = { k: bk, p, pp, mean: be };
    } else if (G === 'auto') { g = 2; b = best(2); for (let h = mx; h > 2; h--) { const c = best(h); if (c.p >= edge) { g = h; b = c; break; } } }
    else b = best(g);
    const dist = {}; for (let K = 2; K <= mx; K++) dist[K] = +pAt(b.k, K)[0].toFixed(3);
    return { d: from + b.k, g, p: b.p, pp: b.pp, dist, hi: mx, mean: b.mean != null ? +b.mean.toFixed(2) : undefined, goal: G };
  }
  function hcxPlan(why) {
    const h = HC(), p = P(), id = boss(); if (!h || !p || (id !== 'laki' && id !== 'blooper' && id !== 'fb2c')) return null;
    const B = h.HC_BOSSES[id], S = B.states(); if (!S || !S.length) { X.plan = { none: 'no seed yet' }; h.hcShow(); return null; }
    const now = performance.now(), lead = Math.max(0.6, num('lead') || 1) * 1000, rate = G.HCX[id].rate;
    if (h.hcMode && h.hcMode() === 'max') { X.plan = { none: 'Max mode plans in the panel below' }; h.hcShow(); return null; }
    let pk;
    if (h.hcTarget() !== 'auto' && typeof G.hcRoutePlan === 'function') pk = G.hcRoutePlan(id, B, S, now, rate);     // Route test (hc_route.js)
    else { const from = Math.ceil(B.frameNow(now + lead)) + 1, W = Math.round(h.hcWin() * 1000 / rate);
      pk = hcxPlanPick(S, hcxPlanRows(B, S, from, W), from, W, p.hcPD(), h.hcTarget(), num('zwedge') || 0.4); }
    if (id === 'laki' && G.LAKIR && G.LAKIR.on && typeof document !== 'undefined') { const gi = document.getElementById('hc-lr-got'); if (gi) { const top = S.reduce((a, o, i) => ((o.w || 1) > (S[a].w || 1) ? i : a), 0); gi.value = B.bounces(S[top], pk.d); } }
    { const top = S.reduce((a, o, i) => ((o.w || 1) > (S[a].w || 1) ? i : a), 0); try { pk.n = B.bounces(S[top], pk.d); } catch (e) { pk.n = null; } }     // v39: the exact count on the planned frame
    const tPress = B.pressT(pk.d - 0.5 + (num('off') || 0));
    p.cancelBeeps({ force: true });
    const rdy = typeof G.hcLockReady === 'function' ? G.hcLockReady(id) : { ok: true };     // v38: no beeps on a doubtful or unconfirmed lock
    const ok = rdy.ok ? p.playBeeps(tPress) : false; if (!rdy.ok) slog('hcxPlanNotReady', { id, why: rdy.why });
    X.plan = Object.assign({ id, tPress, beeped: ok, made: now, why, states: S.length }, pk);
    slog('hcxPlan', { id, why, goal: pk.goal, how: pk.how, wait: pk.wait != null ? +pk.wait.toFixed(2) : undefined, mean: pk.mean, d: pk.d, g: pk.g, p: +pk.p.toFixed(3), pp: +pk.pp.toFixed(3), hi: pk.hi, states: S.length, firstIn: Math.round(tPress - now), beeped: ok });
    h.hcShow(); return X.plan;
  }

  /* ---------- Lakilester: flowers -> seed ---------- */
  /* a coin hide longer than this is an action (attack, enemy turn): the flower chain is broken. v23 (12-12 17:45-17:52: Lakilester's
   * Spiny Toss and the bounce hid the coin 3.3-3.5 s, under v17's 4 s, so the held state ran on through his turn and was pruned to
   * nothing 9 times, beeping on a wrong state meanwhile); the partner's menu hid it 2.7 s (12-08) */
  const LAKI_ACTION_MS = 3000;
  function resetLaki(why) { X.T0 = null; X.fLast = -1; X.tracker = null; X.coins = []; X.searching = false; X.searchedAt = -1; G.hcxSetLock('laki', null); X.lakiMsg = why || ''; stopWorkers(); }
  /* the observations for the search: the tracked flowers (frames in the tracker's numbering), the last cfg().n .. 6 */
  /* 12-08 console: a flower the tracker missed breaks the chain (the search walks every spawn), so only the latest run of
   * consecutive spawns (20-40 frames apart, +-1) counts */
  /* 12-08 console 16:15 (true seed e11298a0 known): the tracker's spawns are +-2 frames off, so a gap reads 16-44; six flowers
   * left ~200 states at the search's tolerances, eight left the true one alone (the flowers ~1 s apart: ~9 s on the menu) */
  function hcxLakiObs(fl, n) { const f = fl.filter(o => o.x >= 0 && o.x <= 250).sort((a, b) => a.f - b.f); let i = f.length - 1;
    while (i > 0) { const g = f[i].f - f[i - 1].f; if (g < 16 || g > 44) break; i--; }
    const run = f.slice(i); return run.length >= n ? run.slice(-Math.max(n, Math.min(10, run.length))).map(o => ({ f: o.f, x: o.x, z: o.zSure === false ? null : o.z })) : null; }
  function lakiFrame(t) {
    const p = P(), c = cfg();
    if (X.T0 == null) { X.T0 = t; X.rate = RATE(); X.tracker = G.lakiFlowerTracker(c); X.fLast = -1; }
    const f = Math.round((t - X.T0) / X.rate); if (f <= X.fLast) return; X.fLast = f;
    const px = p.sample(p.gameBox(), 160, 120), n0 = X.tracker.done.length;
    X.tracker.feed(px, 160, 120, f);
    if (X.tracker.done.length > n0) { const o = X.tracker.done[X.tracker.done.length - 1]; slog('hcxFlower', { f: o.f, x: o.x, z: o.z, seen: o.lifeSeen, n: X.tracker.done.length }); maybeSearch(); }
    if (G.HCX.laki) prune();
  }
  function maybeSearch() {
    const lk = G.__hcLk && G.__hcLk.need ? G.__hcLk.need() : null;     // (laki_charge.js: after a Super Charge lock, turn 2 needs fewer flowers)
    if (!X.tracker) return;
    const anOk = !!(X.anch && performance.now() - X.anch.at < 150000), fl = X.tracker.flowers(), obs = hcxLakiObs(fl, lk || (anOk ? LAKI_ANCHOR_NEED : cfg().n));
    const doubt = !!(G.HCX.laki && G.HCX.laki.doubt);
    if (!obs || X.searching || (G.HCX.laki && !doubt)) return;
    if (obs[obs.length - 1].f === X.searchedAt) return;
    X.searching = true; X.searchedAt = obs[obs.length - 1].f;
    const coins = X.coins.slice(), t0 = performance.now();
    // v17: from the last lock's state first (after a lost lock or the bounce), then the Super Charge's turn 2 or the full search
    const an = lakiAnchorSearch(obs, coins);
    const p0 = an && an.cands.length ? Promise.resolve(an) : ((lk && G.__hcLk.search(obs, coins, X.T0, X.rate)) || (doubt || obs.length < cfg().n ? Promise.resolve({ cands: [] }) : runSearch(obs, coins)));
    const tr = X.tracker;
    p0.then(res => {
      X.searching = false; const C = res.cands;
      // v23 (12-12 17:50 console: "Cannot read properties of null (reading 'done')" twice): the coin hid (an action) while the search ran
      // and reset the tracker; that search's result belongs to the old read
      if (X.tracker !== tr || !X.tracker) { slog('hcxLakiSearchStale', { cands: C.length }); return; }
      slog('hcxLakiSearch', { obs: obs.length, cands: C.length, ms: Math.round(performance.now() - t0), coins: coins.length, anchored: !!(an && an.cands.length), doubt });
      if (!C.length) { X.lakiMsg = doubt ? 'The held state missed several flowers; the new flowers fit nothing else, so it is kept (doubtful).' : 'The flowers fit no seed (a misread flower?): reading on.'; if (X.tracker.done.length > 7) X.tracker.done.shift(); if (!doubt) setTimeout(maybeSearch, 0); return; }
      if (C.length > 128) { X.lakiMsg = C.length + ' seeds still fit: waiting for another flower.'; setTimeout(maybeSearch, 0); return; }
      if (doubt) slog('hcxLakiReplace', { from: G.HCX.laki.cands.length, to: C.length });
      // v38: every new lock starts unconfirmed (no beeps) until a flower after the search's own (two in a row on one state) or a coin
      // shine seen after the lock (within 1.5 frames) fits it; one that misses its next flowers before that is dropped, not kept doubtful
      G.hcxSetLock('laki', { t0: X.T0 - (num('vlag') || 0), rate: X.rate, rate0: X.rate, anch: [], canch: [], cands: C.map(o => Object.assign({ w: 1, run: 0 }, o)), unconf: true, obsLast: obs[obs.length - 1].f, obsN: obs.length, at: performance.now() });
      for (const fc of X.coins) lakiCoinAnchor(fc, false);
      lakiKeepAnchor(G.HCX.laki);
      X.lakiMsg = 'Locked from ' + obs.length + ' flowers (' + C.length + ' state' + (C.length > 1 ? 's' : '') + ').';
      const h = HC(); if (h) h.hcShow();
    });
  }
  /* v17 (12-12 console 12:54 / 12:55): after the bounce, or after a lost lock, the Super Charge read kept searching turn 2's window on
   * its stream (35 + (F - 48) * 7 / 6 +- 26 steps), which cannot hold a later turn: ~20 tries over 30 s, 0 every time. The page now
   * keeps the last held state as an anchor (its seed at its frame and that frame's page time) and searches the new flowers from it
   * first: every place from the anchor's frames on (1 step a frame at least) to the idle model's place there + LAKI_ANCHOR_EXTRA
   * (the bounce's shards and rolls, Lakilester's attack 31-38, the partner), each with every coin phase (laki_charge.js lkResync) */
  const LAKI_ANCHOR_EXTRA = 900, LAKI_ANCHOR_MAXF = 4500, LAKI_ANCHOR_NEED = 4;
  function lakiKeepAnchor(L) { if (!L || !L.cands || !L.cands.length) return; const c = L.cands.reduce((a, o) => ((o.miss || 0) < (a.miss || 0) ? o : a), L.cands[0]);
    if (L.cands.length > 4 || (c.miss || 0) > 0) return; X.anch = { s: c.s >>> 0, nf: c.nf, nc: c.nc, f: c.f0, t: L.t0 + c.f0 * L.rate, rate: L.rate, at: performance.now() }; }
  /* v38 (12-19 15:56: after the first bounce the anchored re-find found nothing on 4 tries and the cold search then locked 90 false states;
   * the head flower of every window, f 132 x 91 seen 35 frames, was misread - without it 171 / 193 / 231 / 268 fit the anchor's stream at
   * 1433 draws, inside the window): a window that fits nothing is tried again without its first flower(s), down to LAKI_ANCHOR_NEED */
  function lakiAnchorSearch(obs, coins) { let r = null;
    for (let i = 0; obs && obs.length - i >= LAKI_ANCHOR_NEED; i++) { const q = lakiAnchorSearch1(obs.slice(i), coins); if (q) r = q; if (q && q.cands.length) { if (i) slog('hcxLakiAnchorDrop', { drop: i, obs: obs.length - i }); return q; } }
    return r; }
  function lakiAnchorSearch1(obs, coins) {
    const A = X.anch; if (!A || obs.length < LAKI_ANCHOR_NEED || !G.__lkCharge || !G.LAKI_MODEL) return null;
    const tObs = X.T0 + obs[0].f * X.rate - (num('vlag') || 0), Fd = Math.round((tObs - A.t) / A.rate); if (Fd < 30 || Fd > LAKI_ANCHOR_MAXF) return null;
    const M = G.LAKI_MODEL, S = { s: A.s, nf: A.nf, nc: A.nc }; for (let f = A.f; f < A.f + Fd; f++) M.idle(S, f);
    let n = 0, s = A.s; while (s !== S.s && n < 40000) { s = M.adv(s); n++; } if (s !== S.s) return null;
    const t1 = performance.now(), cs = coins && coins.length ? coins : null;
    const r = G.__lkCharge.lkResync([{ s: A.s }], 0, obs, cs, { lo: Fd - 10, hi: n + LAKI_ANCHOR_EXTRA });
    slog('hcxLakiAnchor', { Fd, nIdle: n, lo: r.lo, hi: r.hi, n: r.cands.length, ns: r.cands.slice(0, 6).map(c => c.n), ms: Math.round(performance.now() - t1) });
    return { cands: r.cands.map(c => ({ s: c.s, nf: c.nf, nc: c.nc, f0: c.f0, err: c.err, coinHits: c.coinHits })) };
  }
  /* a later flower that a locked state does not predict rules that state out */
  /* 12-08 console 16:57 ("never locked and kept resetting"): the lock's one state matched 12 coin shines in a row, then a single
   * flower ruled it out and the read started over - 6 times. Those flowers were mostly short tracks (seen 16-41 frames: rise not
   * fully seen, so the spawn frame and x are off) or a flower finishing late. A flower is now evidence: only tracks seen >= 30
   * frames count, each state keeps a miss count (a hit clears it), and a state goes only after LAKI_MISS misses in a row (one more
   * once coin shines confirm the lock); the lock is never thrown away while a state is left */
  /* v17.1 (12:53 console video, the true seed 920ddf3b found from the video's own flowers and checked on 31 of its 33 flowers): the
   * tracker's spawn frames sit -2..+4 frames from the true ones around the fit (x within +-5), so +-3.5 missed the +4s: +-4.5 */
  const LAKI_MISS = 3, LAKI_SEEN = 30, LAKI_MISS_LAST = 7, LAKI_FTOL = 4.5, LAKI_CONFIRM_RUN = 2;
  /* v38: a lock turning doubtful (or dropped as false) cancels a beep series still to come for it (Max re-checks every 250 ms too) */
  function cancelLakiBeeps(why) { const p = P(), S = G.__hcBeepSeries; if (!p || !S || S.hold || !(S.tPress > performance.now() - 50)) return; p.cancelBeeps({ force: true }); slog('hcxLakiBeepsCancelled', { why }); }
  function prune() {
    const L = G.HCX.laki, fl = X.tracker.flowers(); if (!L || !fl.length) return;
    L.done = L.done || new Set(); const fresh = fl.filter(o => !L.done.has(o.f + ':' + o.x)); if (!fresh.length) return;
    for (const o of fresh) { L.done.add(o.f + ':' + o.x); if ((o.lifeSeen || 0) >= LAKI_SEEN) prune1(L, o); }
  }
  function prune1(L, last) {
    // the flower's frame on the lock's clock (re-fitted to the flowers seen: the console's real frame time over a long wait). 12-08
    // console: the tracker's spawn is +-2 frames and x +-6 off, so +-1.5 / 8 pruned the true state (16:16 log: 'from 1 to 0')
    const tObs = X.T0 + last.f * X.rate - (num('vlag') || 0), fm = (tObs - L.t0) / L.rate; let fmHit = null;
    if (fm < Math.min(...L.cands.map(o => o.f0 || 0)) - 2) return;     // a flower from before the lock's first frame says nothing
    const hit = o => { const S = { s: o.s, nf: o.nf, nc: o.nc }; for (let f = o.f0; f <= fm + 5; f++) { const x = G.LAKI_MODEL.idle(S, f); if (x && Math.abs(x.f - fm) <= LAKI_FTOL) { const ok = Math.abs(x.x - last.x) <= 10; if (ok && fmHit == null) fmHit = x.f; return ok; } } return false; };
    // v38: a flower the search did not use, and not the same flower read twice (12-17 16:58: 91 / 93, x 204 / 202)
    const post = L.unconf && L.obsLast != null && last.f > L.obsLast + 3 && last.f > (L.runF != null ? L.runF : -1e9) + 10; if (post) L.runF = last.f;
    for (const o of L.cands) { const h = hit(o); if (h) o.miss = 0; else o.miss = (o.miss || 0) + 1; if (post) o.run = h ? (o.run || 0) + 1 : 0; }
    if (post && L.cands.some(o => o.run >= LAKI_CONFIRM_RUN)) { L.unconf = false; slog('hcxLakiConfirm', { by: 'flowers', f: last.f, states: L.cands.length, ms: L.at ? Math.round(performance.now() - L.at) : null }); }
    if (fmHit != null && L.anch && !(L.canch && L.canch.length)) { L.anch.push({ fm: fmHit, t: tObs }); if (L.anch.length > 200) L.anch.shift(); const k = hcxFitClock(L.anch, L.rate0 || L.rate); if (k) { L.t0 = k.t0; L.rate = k.rate; } }
    const lim = LAKI_MISS + ((L.canch && L.canch.length >= 3) ? 1 : 0), keep = L.cands.filter(o => (o.miss || 0) < lim);
    slog('hcxLakiFlowerCheck', { f: last.f, x: last.x, seen: last.lifeSeen, misses: L.cands.map(o => o.miss || 0), lim });
    if (keep.length !== L.cands.length) slog('hcxLakiPrune', { from: L.cands.length, to: keep.length });
    /* v17 (12-12 console 12:50 and 12:53: the one held state was dropped on flower misses, and the next search found the same stream
     * again - 257 at F 243 and 318 at F 294, 444 at F 405 and 944 at F 831 - so the misses were the reads, not the state): the last
     * state is kept (doubtful) and the new flowers are searched again; it goes only after LAKI_MISS_LAST misses in a row */
    if (!keep.length && L.unconf) {     // v38: never confirmed and every state missed: a false lock (12-19 15:56: 90 states, then 3) - dropped, the read goes on
      slog('hcxLakiFalseLock', { states: L.cands.length, obs: L.obsN || null, f: last.f, ms: L.at ? Math.round(performance.now() - L.at) : null });
      G.hcxSetLock('laki', null); X.lakiMsg = 'The new lock missed its next flowers (a misread flower in the search): dropped before any beep; reading on.'; cancelLakiBeeps('falseLock'); maybeSearch(); return; }
    if (!keep.length) { const b = L.cands.reduce((a, o) => ((o.miss || 0) < (a.miss || 0) ? o : a), L.cands[0]);
      if ((b.miss || 0) >= LAKI_MISS_LAST) { resetLaki('Several new flowers in a row fit none of the locked states: reading again.'); return; }
      L.cands = [b]; L.doubt = (L.doubt || 0) + 1; slog('hcxLakiKeepLast', { misses: b.miss, doubt: L.doubt }); cancelLakiBeeps('doubt'); X.lakiMsg = 'The held state missed ' + b.miss + ' flowers in a row: kept (doubtful) while the new flowers are searched again.'; maybeSearch(); return; }
    if (fmHit != null && L.doubt) L.doubt = 0;
    L.cands = keep; lakiKeepAnchor(L);
  }
  /* 12-08 console 16:15 (true seed known): the tracker's spawns sit ~1-2.5 frames early, so a clock fitted to the flowers beeps
   * that early; the coin's shine (the page's draw frame, as the Blooper lock) is exact. Each shine seen while locked anchors the
   * clock on the nearest shine draw the top state predicts (within 4 frames); once one has, the flowers no longer move it */
  function lakiShines(c, f1) { const M = G.LAKI_MODEL, S = { s: c.s, nf: c.nf, nc: c.nc }, out = [];
    for (let f = c.f0; f <= f1; f++) { const s = S.s, nc = S.nc, fl = M.idle(S, f);
      if (f === nc) { let t = s; if (fl) { let r = M.rint(t, 250); r = M.rint(r[0], 40); r = M.rint(r[0], 30); r = M.rint(r[0], 20); t = r[0]; } if (M.rint(t, 100)[1] >= 70) out.push(f); } }
    return out; }
  function lakiCoinAnchor(fc, live) {
    const L = G.HCX.laki; if (!L || X.T0 == null) return;
    const t = X.T0 + fc * X.rate - (num('vlag') || 0), fm = (t - L.t0) / L.rate;
    const c = L.cands.reduce((a, o) => ((o.w || 1) > (a.w || 1) ? o : a), L.cands[0]); if (!c) return;
    const p = lakiShines(c, Math.ceil(fm) + 5).reduce((a, q) => (a == null || Math.abs(q - fm) < Math.abs(a - fm) ? q : a), null);
    if (p == null || Math.abs(p - fm) > 4) return;
    L.canch = L.canch || []; L.canch.push({ fm: p, t }); if (L.canch.length > 200) L.canch.shift();
    const k = hcxFitClock(L.canch, L.rate0 || L.rate); if (k) { L.t0 = k.t0; L.rate = k.rate; }
    if (Math.abs(p - fm) <= 1.5 && live !== false) { c.miss = 0; if (L.doubt || L.unconf) { L.doubt = 0; L.unconf = false; slog('hcxLakiConfirm', { by: 'coin', fm: +fm.toFixed(1), ms: L.at ? Math.round(performance.now() - L.at) : null }); } lakiKeepAnchor(L); }     // v17: a shine on its predicted frame confirms the state (v38: a shine after the lock only - the search used the earlier ones)
    slog('hcxLakiCoin', { fm: +fm.toFixed(1), p, n: L.canch.length });
  }
  function stopWorkers() { X.workers.forEach(w => { try { w.terminate(); } catch (e) {} }); X.workers = []; }
  function runSearch(obs, coins) {
    const src = G.HCX_WORKER_SRC;
    if (!src || typeof Worker === 'undefined') return Promise.resolve(G.lakiFastSearch(obs, { coins }));
    const n = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1)), url = URL.createObjectURL(new Blob([src + '\nself.onmessage = e => { self.postMessage(self.lakiFastSearch(e.data.obs, e.data.opts)); };'], { type: 'text/javascript' }));
    stopWorkers();
    return new Promise(res => { const out = []; let left = n;
      for (let i = 0; i < n; i++) { const w = new Worker(url); X.workers.push(w);
        w.onmessage = e => { out.push(...e.data.cands); if (--left === 0) { stopWorkers(); URL.revokeObjectURL(url); res({ cands: out }); } };
        w.onerror = () => { if (--left === 0) { stopWorkers(); URL.revokeObjectURL(url); res({ cands: out }); } };
        w.postMessage({ obs, opts: { coins, part: [i, n] } }); } });
  }

  /* ---------- Blooper: the coin's shines -> seed (the High Power Bounce Manipulator's lock) ---------- */
  function resetBlooper(why) { X.taps = []; G.hcxSetLock('blooper', null); X.blMsg = why || ''; stopWorkers(); X.searching = false; }
  /* taps (ms) and the found seeds -> the lock: frame 0 = the last tapped shine's draw frame; each seed's state at its start, coin due */
  function hcxBlooperLock(R, taps, seeds, fms, vlag) {
    const pt = R.patternFromTaps(taps); if (pt.error) return null; const p = pt.pattern;
    const fr = []; let t = 0; for (const c of p) { if (c === 'S') fr.push(t); t += c === 'S' ? 48 : 24; }
    // every shine on one clock: least squares over a long run (the console's frame time), else fms and the mean offset
    const k = hcxFitClock(taps.map((x, i) => ({ fm: fr[i], t: x })), fms), rate = k.rate;
    const t0 = k.t0 - 6 * rate - (vlag || 0), fLast = fr[fr.length - 1];
    const cands = seeds.map(seed => ({ w: 1, s: R.seedBeforeLastDraw(seed >>> 0, p), nc: 0, f0: 0 }));
    return { t0: t0 + fLast * rate, rate, cands, pattern: p };
  }
  function blShine(t) {
    const fms = RATE();
    if (X.taps.length) { const g = (t - X.taps[X.taps.length - 1]) / fms, k = Math.round((g - 48) / 24);
      if (k < 0 || Math.abs(g - (48 + 24 * k)) > Math.max(3, 0.01 * g)) { slog('hcxBlReject', { at: Math.round(t) }); return; } }
    X.taps.push(t);
    const R = P().R, L = G.HCX.blooper;
    if (L) { const lk = hcxBlooperLock(R, X.taps, L.seeds, fms, num('vlag')); const keep = []; L.seeds.forEach((s, i) => { if (R.matches(s, lk.pattern)) keep.push(i); });
      if (!keep.length) { resetBlooper('A new shine fit none of the locked seeds: reading again.'); X.taps = [t]; return; }
      const seeds = keep.map(i => L.seeds[i]), nl = hcxBlooperLock(R, X.taps, seeds, fms, num('vlag')); nl.seeds = seeds; G.hcxSetLock('blooper', nl); return; }
    const p = R.patternFromTaps(X.taps).pattern; let b = 0; for (const c of p) b += c === 'S' ? BITS_S : BITS_N;
    X.blMsg = 'Coin: ' + X.taps.length + ' shines, ' + b.toFixed(0) + ' of ~36 bits.';
    if (b < 36 || X.searching) return;
    X.searching = true; const taps = X.taps.slice(), key = taps[0], t1 = performance.now();
    blSearch(p).then(seeds => {
      X.searching = false; if (X.taps[0] !== key) return;
      slog('hcxBlSearch', { pattern: p, seeds: seeds.length, ms: Math.round(performance.now() - t1) });
      if (!seeds.length) { X.blMsg = 'The shines fit no seed (a missed or extra shine?): reading again.'; X.taps = []; return; }
      if (seeds.length > 16) { X.blMsg = seeds.length + ' seeds fit: waiting for more shines.'; return; }
      const lk = hcxBlooperLock(R, X.taps, seeds, fms, num('vlag')); lk.seeds = seeds; G.hcxSetLock('blooper', lk);
      X.blMsg = 'Locked from ' + X.taps.length + ' shines (' + seeds.length + ' seed' + (seeds.length > 1 ? 's' : '') + ').'; const h = HC(); if (h) h.hcShow();
    });
  }
  function blSearch(pattern) {
    const p = P(), R = p.R;
    if (typeof Worker === 'undefined') return Promise.resolve(R.searchShineStart(pattern, R.SHINE_MIN, 4294967296, 64));
    const n = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1)), lo = R.SHINE_MIN, span = Math.ceil((4294967296 - lo) / n);
    const url = URL.createObjectURL(new Blob([p.coreText + '\nself.onmessage = e => { self.postMessage(self.PMRNG.searchShineStart(e.data.p, e.data.lo, e.data.hi, 64)); };'], { type: 'text/javascript' }));
    stopWorkers();
    return new Promise(res => { const out = []; let left = n;
      for (let i = 0; i < n; i++) { const w = new Worker(url); X.workers.push(w);
        w.onmessage = e => { out.push(...e.data); if (--left === 0) { stopWorkers(); URL.revokeObjectURL(url); res(out); } };
        w.postMessage({ p: pattern, lo: lo + i * span, hi: Math.min(4294967296, lo + (i + 1) * span) }); } });
  }

  /* ---------- page hooks ---------- */
  /* v37: Lakilester's press read from the bar's vanish (hc_ext.js hcBarVanishStep / hcPressCue): while a beep series is near (2.5 s
   * before its press to 1.5 s after), the bar band of every capture picture (the game raster's x 20..300, y 6..38, 40x6) against its last
   * steady picture; the first big change is the bar vanishing, one game frame after the target screen's name tag */
  const LV = { st: null, S: null };
  function lakiVanish(t) {
    const S = G.__hcBeepSeries; if (!S || S.hold || t < S.tPress - 2500 || t > S.tPress + 1500 || typeof G.hcBarVanishStep !== 'function') { LV.st = null; return; }
    if (LV.S !== S) { LV.S = S; LV.st = null; }
    const p = P(), gb = p.gameBox(), px = p.sample({ x: gb.x + gb.w * 20 / 320, y: gb.y + gb.h * 6 / 240, w: gb.w * 280 / 320, h: gb.h * 32 / 240 }, 40, 6);
    if (!px || px.length < 40 * 6 * 4) return; LV.st = LV.st || {};
    const ev = G.hcBarVanishStep(LV.st, t, px, 40, 6);
    if (ev) { G.__hcLakiVanish = ev; slog('hcLakiVanish', { at: Math.round(ev.t), diff: ev.diff, gapMs: ev.tPrev != null ? Math.round(ev.t - ev.tPrev) : null, fromPress: Math.round(ev.t - S.tPress) }); }
  }
  G.hcxFrame = function (t) {
    const id = boss(); if (id === 'laki') { try { lakiVanish(t); } catch (e) {} lakiFrame(t); }
    // while the target screen shows, plan by itself once a lock is there (the button replans any time)
    if ((id === 'laki' || id === 'blooper' || id === 'fb2c') && G.HCX[id] && P().onTarget() && !(G.HCMAX && G.HCMAX.on)) { const now = performance.now(); if (!X.plan || X.plan.id !== id || (X.plan.tPress && now > X.plan.tPress + 1500) || X.plan.none) hcxPlan('target'); }
  };
  G.hcxShine = function (t) {
    const id = boss();
    if (id === 'blooper') blShine(t);
    else if (id === 'laki' && X.T0 != null) { const f = Math.round((t - X.T0) / (X.rate || FRAME())) - 6; X.coins.push(f); if (X.coins.length > 12) X.coins.shift(); if (G.HCX.laki) lakiCoinAnchor(f, true); }
  };
  // 12-08 console (Lakilester, 15:30): opening the partner's menu hid the coin for 2.7 s and reset the flower read mid-stretch; the
  // flowers keep spawning through menus (no draws but theirs, the coin's and the step), so only a long hide (an action) restarts it
  /* v36 (12-17 Lakilester, the five videos 16:54-17:00): the coin's hide around Mario's Power Bounce is 26 frames a hit less 25 frames
   * (Normal Boots): 4367 / 4400 / 7850 / 8717 / 7000 ms for the 6 / 6 / 10 / 11 / 9 hits counted on the videos (every one within 0.03 of a
   * hit), so the coin back says the bounce's count, which checks the press read (hc_count.js hcOnBounce): 2 of those 5 reads (the 10 and
   * the 11) said 5 and 7 */
  const LAKI_HIDE0 = -25, LAKI_HIDE_RES = 0.2;
  const lakiHideCount = (ms, rate, per) => { const x = (ms / (rate || 33.43) - LAKI_HIDE0) / (per || 26), c = Math.round(x); return c >= 2 && Math.abs(x - c) <= LAKI_HIDE_RES ? { c, res: +(x - c).toFixed(2) } : null; };
  G.__hcLakiHideCount = lakiHideCount;
  G.hcxCoinBack = function (ms) { if (ms != null && ms < 800) return; G.__hcCoinBackAt = performance.now(); slog('hcxCoinBack', { ms: ms == null ? null : Math.round(ms) });
    if (ms != null && boss() === 'laki' && (typeof G.hcBoots !== 'function' || G.hcBoots() === 'normal') && typeof G.hcOnBounce === 'function') { try { const lb = lakiHideCount(ms, (G.HCX.laki || {}).rate);
      if (lb) { slog('hcLakiBounce', { ms: Math.round(ms), c: lb.c, res: lb.res }); G.hcOnBounce(lb.c, { ms, src: 'lakiHide' });
        /* v38 (12-19 15:56: a 4-bounce Power Bounce hides the coin 2.6-2.7 s, under the 3 s action line, so the held state ran on through the
         * bounce): a hide that counts as a bounce right after a press read is an action too */
        const LP = G.__hcLastPress; if (ms <= LAKI_ACTION_MS && LP && LP.at != null && performance.now() - LP.at < ms + 4000) { slog('hcxLakiBounceReset', { ms: Math.round(ms), c: lb.c }); ms = LAKI_ACTION_MS + 1; } } } catch (e) {} } if (ms == null || ms > LAKI_ACTION_MS) resetLaki('The coin was hidden (an action): reading the flowers again.'); resetBlooper('The coin was hidden (an action): reading the shines again.'); X.plan = null; };
  G.hcxStatus = function () {
    const id = boss(), h = HC(), L = G.HCX[id], pc = x => Math.round(100 * x) + '%';
    const mode = h && h.hcMode ? h.hcMode() : 'route', nd = mode === 'route' && h && h.hcTarget() !== 'auto' && typeof G.hcRouteNeed === 'function' ? G.hcRouteNeed(id) : null;
    const tg = h && h.hcTarget() === 'auto' ? 'Auto (highest at Best chance)' : nd ? nd.K + ' or more (' + ({ set: 'set', kill: 'the kill', route: 'the route plan', default: 'default' })[nd.why] + ')' : '', hp = h && h.hcHp() !== Infinity ? 'kill at ' + h.hcHp() + ' HP' : 'no HP limit';
    let s = '<b>' + (id === 'laki' ? 'Lakilester' : 'Blooper') + '</b> · ' + (mode === 'max' ? 'Max mode' : 'needs ' + tg) + ' · ' + hp + ', first hit ' + (h ? h.hcDmg0() : 1) + '.<br>';
    if (id === 'laki') {
      const n = X.tracker ? X.tracker.done.length : 0;
      s += !L ? 'Open Mario\'s battle menu and stay on it (or on the Power Bounce target screen) with the whole battle in view: the page reads the pink flowers rising in the background. Flowers read: ' + n + ' (needs ' + cfg().n + '; one every 1-2 s).' + (X.searching ? ' Searching…' : '') + (X.lakiMsg ? ' ' + X.lakiMsg : '')
        : (() => { const r = typeof G.hcLockReady === 'function' ? G.hcLockReady('laki') : { ok: true }; return r.ok ? X.lakiMsg + ' Go to the Power Bounce target screen and press Plan &amp; beep (or Space); press A on the last beep.' : '<b>' + r.msg + '</b> ' + X.lakiMsg; })();
    } else {
      s += !L ? 'Stay on Mario\'s battle menu or the Power Bounce target screen with the coin in view: the page reads the coin\'s shines (about 30-60 s).' + (X.blMsg ? ' ' + X.blMsg : '') + (X.searching ? ' Searching…' : '')
        : X.blMsg + ' Go to the Power Bounce target screen and press Plan &amp; beep (or Space); press A on the last beep.';
    }
    const Pl = X.plan;
    if (Pl && Pl.id === id && !Pl.none && Pl.route && Pl.how === 'spike') s += '<br><b>Spike plan: target A on frame ' + Pl.d + ' in ' + Pl.wait.toFixed(1) + ' s - P(kill by the last turn) from this bounce ' + pc(Pl.p) + '</b> (' + (Pl.spike.later ? Pl.spike.R + ' to go over ' + (Pl.spike.later + 1) + ' bounce turns' : 'this bounce needs ' + Pl.spike.R + (Pl.spike.cap6 ? '; short of it, a 6th turn finishes up to ' + Pl.spike.cap6 + ' more' : '')) + ').' + (Pl.beeped ? '' : ' (the beeps did not fit: press Plan again)');
    else     if (Pl && Pl.id === id && !Pl.none && Pl.route) s += '<br><b>Needs ' + Pl.g + ' bounces this turn — ' + (Pl.how === 'soon' ? 'soonest good frame' : 'no frame reaches Best chance soon; best trade-off') + ' in ' + Pl.wait.toFixed(1) + ' s (' + pc(Pl.p) + ' with your spread, perfect ' + pc(Pl.pp) + ').</b>' + (Pl.beeped ? '' : ' (the beeps did not fit: press Plan again)');
    else if (Pl && Pl.id === id && !Pl.none) { const ds = Object.keys(Pl.dist).map(Number).filter(k => k >= Pl.g - 1 && k <= Pl.g + 2).map(k => k + ' or more ' + pc(Pl.dist[k])).join(' · ');
      s += '<br>Plan: target A on frame ' + Pl.d + ' for ' + (Pl.n != null ? Pl.n + ' bounces (' + Pl.g + ' or more)' : Pl.g + ' or more bounces') + ': ' + pc(Pl.p) + ' with your press spread (perfect press ' + pc(Pl.pp) + '). ' + ds + '. Highest in view ' + Pl.hi + '.' + (Pl.beeped ? '' : ' (the beeps did not fit: press Plan again)'); }
    else if (Pl && Pl.none) s += '<br>No plan: ' + Pl.none + '.';
    if (Pl && Pl.id === id && Pl.goal === 'mean') s += ' (the most bounces on average, ' + Pl.mean + ' expected.)';
    if (id === 'laki' && typeof G.lakiRouteStatus === 'function') s += G.lakiRouteStatus();
    return s;
  };
  if (typeof document !== 'undefined') setTimeout(function wire() {
    if (!G.__hc || !G.__hcPage) return setTimeout(wire, 200);
    const $ = id => document.getElementById(id);
    if ($('hc-plan')) $('hc-plan').addEventListener('click', () => hcxPlan('button'));
    if ($('hc-reset')) $('hc-reset').addEventListener('click', () => { X.anch = null; resetLaki('Reset.'); resetBlooper('Reset.'); if (G.HCFB2X && G.HCFB2X.reset) G.HCFB2X.reset('Reset.'); X.plan = null; G.__hc.hcShow(); });
    document.addEventListener('keydown', e => { if (e.code === 'Space' && (boss() === 'laki' || boss() === 'blooper' || boss() === 'fb2c') && !/INPUT|SELECT|TEXTAREA|BUTTON/.test((e.target && e.target.tagName) || '')) { e.preventDefault(); hcxPlan('space'); } });
    const dm = $('hc-dm'); if (dm) { const v = LS('dm'); dm.checked = !!v; G.hcxDM = dm.checked; dm.addEventListener('change', () => { G.hcxDM = dm.checked; LS('dm', dm.checked); }); }
    for (const k in CFG_IDS) { const e = $(CFG_IDS[k]); if (!e) continue; const v = LS('f-' + k); if (v != null) e.value = v; e.addEventListener('change', () => { LS('f-' + k, e.value); resetLaki('Detection settings changed.'); }); }
    // Enemy HP stays as set (0 = no limit: High Caps is about the pure caps); the first-hit damage default follows the boss (hc_caps.js)
    const bs = $('hc-boss'); if (bs) bs.addEventListener('change', () => { X.anch = null; resetLaki(''); resetBlooper(''); if (G.HCFB2X && G.HCFB2X.reset) G.HCFB2X.reset(''); X.plan = null; });
  }, 0);
  const API = { lakiAnchorSearch: (A, obs, coins, T0, rate, vlag) => { X.anch = A; X.T0 = T0; X.rate = rate; return lakiAnchorSearch(obs, coins); }, hcxPlanRows, hcxPlanPick, hcxBlooperLock, hcxLakiObs, hcxPlan, hcxFitClock, lakiShines, hcxLakiPrune1: (L, o, T0, rate) => { X.T0 = T0; X.rate = rate; prune1(L, o); return L; }, hcxLakiCoinAnchor: (fc, live, T0, rate) => { X.T0 = T0; X.rate = rate; lakiCoinAnchor(fc, live); return G.HCX.laki; }, LAKI_CONFIRM_RUN };
  if (typeof module !== 'undefined') module.exports = API; else Object.assign(G, API);
})(typeof window !== 'undefined' ? window : globalThis);
