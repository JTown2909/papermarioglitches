/* High Caps "Max" mode: wait any amount of time for the highest bounce (high_caps/README.md, "Max mode"). Loaded by the High Caps
 * page after hc_live.js (build_page.py appends it); node tests load it as a module.
 *
 * Once a boss holds a lock, every state's bounce count is worked out for every target-A frame from now to a long horizon (Settings:
 * up to 60 minutes) in slices that keep the capture running, each state's RNG walked forward once (an incremental scanner per
 * state, not a replay from the lock per frame). For each frame:
 *   capP (best possible)       the highest K that half the states' weight reaches on that exact frame (one state: its count)
 *   capS (best with spread)    the highest K whose chance under the learned press spread (frames d-2 .. d+2) reaches Best chance
 * The candidates are the frames where the cap first reaches each K (the soonest frame for every cap): the list shows them by cap,
 * with the ETA and P(>= K) with the spread and with a perfect press. The target is the highest cap in the horizon (or the one the
 * runner clicks); "Skip" takes the highest cap after the current target. Beeps are played once the target is a few seconds away.
 * The kill caps each count (Enemy HP left, first-hit damage: the bosses' own bounce functions apply them).
 * Waiting: the RNG keeps running while the runner sits on the Power Bounce target screen without inputs; the lock is kept by the
 * boss's own reads (Lakilester: the flowers, with the clock re-fitted to them; Blooper: the coin shines, the clock fitted to all of
 * them; phase 2: fb2Prune on the coin), so the frame clock follows the console's real frame time. */
(function (G) {
  'use strict';
  /* ---------- pure parts (node tests) ---------- */
  const MUL = 0x5D588B65, adv = s => (Math.imul(s, MUL) + 1) >>> 0;
  function randInt(st, mx) { const m = mx === 100 ? 1009 : mx, dv = Math.floor(0xFFFFFFFF / (m + 1)); let v; do { st.s = adv(st.s); v = Math.floor(st.s / dv); } while (v > m); return mx === 100 ? Math.floor(v / 10) : v; }
  const TH = v => { const t = []; let c = 200; for (let i = 0; i < 60; i++) { c = Math.floor(c * v / 100); t.push(c); } return t; };
  const TH90 = TH(90), TH97 = TH(97), nstars = dm => (dm >= 9 ? 11 : dm >= 5 ? 10 : dm >= 3 ? 8 : 6);
  /* Blooper (powerbounce/blmodel.js): one idle frame f of { s, nc }, and the bounces with the target A on frame d from the state at the
   * start of d (blBounces(seed, d, o) gives the same from frame 0) */
  function blIdle(st, f) { if (f === st.nc) st.nc += randInt(st, 100) >= 70 ? 48 : 24; st.s = adv(st.s); }
  function blFrom(st0, d, o) {
    const st = { s: st0.s }, T = o.dm ? TH97 : TH90, dmg0 = o.dmg0 || 1, kmax = o.kmax || 60, P = o.per || (typeof G.hcBootsPer === 'function' ? G.hcBootsPer() : 26); let nc = st0.nc, k = 0, hit = 0;
    for (let f = d; f < d + 51 + P * (kmax + 1); f++) {     // P: frames between hits by boots (Normal 26, Super 39, Ultra 27; blmodel.js)
      if (f === d + 51 + P * hit && hit === k) { for (let i = nstars(Math.max(1, dmg0 - hit)); i > 0; i--) randInt(st, 359); hit++; }
      if (f === d + 50 + P * (k + 1)) { if (randInt(st, 100) > T[k]) return k + 2; k++; if (k >= kmax) return k + 2; }
      if (f === nc) nc += randInt(st, 100) >= 70 ? 48 : 24;
      st.s = adv(st.s);
    }
    return k + 2;
  }
  const killHits = (hp, dmg0) => { if (!(hp < Infinity)) return 200; let n = 0, s = 0; while (s < hp && n < 200) { s += Math.max(1, dmg0 - n); n++; } return n; };
  /* a scanner walks one state forward a frame at a time: next() = the bounces with the target A on the current frame, then a frame on */
  function scanner(kind, o, d0, ctx) {
    if (kind === 'blooper') { const st = { s: o.s >>> 0, nc: o.nc }; let f = o.f0 || 0; for (; f < d0; f++) blIdle(st, f);
      const opt = { dm: !!ctx.dm, dmg0: ctx.dmg0, kmax: Math.max(1, killHits(ctx.hp, ctx.dmg0) - 2) };
      return { d: d0, st, next() { const b = blFrom(st, this.d, opt); blIdle(st, this.d); this.d++; return b; } }; }
    if (kind === 'laki') { const L = ctx.LAKI || G.LAKI_MODEL, S = { s: o.s >>> 0, nf: o.nf, nc: o.nc }; for (let f = o.f0; f < d0; f++) L.idle(S, f);
      return { d: d0, next() { const b = L.bounces(S, this.d, this.d, ctx.dmg0, ctx.hp); L.idle(S, this.d); this.d++; return b; } }; }
    if (kind === 'fb2') { const F = ctx.FB2F, a = o.a, ph = o.h.ph, l = o.l || 0, S = { s: a.S.s, nc: a.S.nc }; F.idle(S, a.T + 1, d0 - l, ph);
      return { d: d0, next() { const m = this.d - l, b = F.pb(S, m, m, ph); F.frame1(S, m, ph); this.d++; return b; } }; }
    if (kind === 'fb2c') { const F = ctx.FB2C || G.HCFB2, st = { s: o.s >>> 0, nc: o.nc }; for (let f = o.f0 || 0; f < d0; f++) F.idle(st, f, o.p130, o.p220);
      return { d: d0, next() { const b = F.bouncesFrom(st, this.d, o.p130, o.p220, ctx.dmg0, ctx.hp); F.idle(st, this.d, o.p130, o.p220); this.d++; return b; } }; }     // high_caps/hc_fb2.js
    throw new Error('hc_max: no scanner for ' + kind);
  }
  /* the caps at index k of rows (Int8Array per state, rows[i][k] = bounces on frame base + k): capP / pP (perfect press, half the weight)
   * and capS / pS (the spread PD [[e, q]], Best chance `edge`) */
  function capsAt(rows, w, k, PD, edge) {
    const vp = [], vs = []; for (let i = 0; i < rows.length; i++) { const r = rows[i]; vp.push([r[k], w[i]]); for (const [e, q] of PD) { const v = r[k + e]; vs.push([v === undefined ? 0 : v, w[i] * q]); } }
    const top = (v, need) => { v.sort((a, b) => b[0] - a[0]); let c = 0; for (const [b, x] of v) { c += x; if (c >= need - 1e-12) return b; } return 0; };
    const capP = top(vp, 0.5), capS = top(vs, edge);
    const p = (v, K) => v.reduce((a, [b, x]) => a + (b >= K ? x : 0), 0);
    return { capP, pP: p(vp, capP), capS, pS: p(vs, capS), pPs: p(vs, capP), pSp: p(vp, capS) };
  }
  /* P(>= K) on frame index k: the spread PD [[e, q]] (or [[0, 1]] for a perfect press) over the states' weights */
  function pAtLeast(rows, w, k, K, PD) { let s = 0; for (let i = 0; i < rows.length; i++) for (const [e, q] of PD) { const v = rows[i][k + e]; if (v !== undefined && v >= K) s += w[i] * q; } return s; }
  /* the soonest frame for every cap from index i0 (cap = capS or capP per frame): [{ k, K }] by cap, highest first */
  function soonest(caps, i0, i1) { const best = new Map(); for (let k = i0; k < i1; k++) { const K = caps[k]; if (K > 0 && !best.has(K)) best.set(K, k); }
    let out = [...best].map(([K, k]) => ({ K, k })).sort((a, b) => b.K - a.K); const r = []; let lastK = Infinity;
    for (const c of out) if (c.K < lastK) { if (!r.length || c.k < r[r.length - 1].k) { r.push(c); lastK = c.K; } } return r; }
  const API = { blIdle, blFrom, scanner, capsAt, soonest, killHits, pAtLeast };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  G.HCMAXCORE = API;

  /* ---------- the page ---------- */
  const MX = G.HCMAX = { on: false, key: null, rows: [], sc: [], st: [], w: [], base: 0, H: 0, filled: 0, capS: null, capP: null, pS: null, pP: null, cand: [], target: null, skipFrom: null, beeped: null, msg: '', t: 0 };
  const $ = id => document.getElementById(id), P = () => G.__hcPage, HC = () => G.__hc;
  const slog = (e, d) => { const p = P(); if (p) p.slog(e, d); };
  const num = k => (P() ? P().num(k) : 0);
  /* Max mode is on when the page's mode switch says 'max' (hc-mode); 'with spread' uses Best chance, 'exact frame' is the pure highest */
  /* v27 (12-13 09:10 console, farm mode: after the carried lock Max aimed at a 23 on frame 54718, 30 min away, and beeps only once the
   * 60 min horizon is worked out - "waiting for a coin check that never came"): Blooper's farm mode looks 1 min ahead (the hold plan's
   * frame is ~9-19 s after the intro text), so the scan is done in a moment and the beep comes on the target screen */
  const farmMin = () => !!(G.BLPLAN && typeof G.BLPLAN.farm === 'function' && G.BLPLAN.farm());
  function cfg() { const m = $('hc-mode'); return { on: !!(m ? m.value === 'max' : ($('hc-max') && $('hc-max').checked)), min: farmMin() ? 1 : Math.min(60, Math.max(1, +(($('hc-max-min') || {}).value) || 60)), mode: (($('hc-max-mode') || {}).value) || 'spread', farm: farmMin() }; }
  function PD() { const p = P(); return p ? p.hcPD() : [[-1, 0.25], [0, 0.5], [1, 0.25]]; }
  /* the boss's states, clock and scanner kind now */
  function bossNow() {
    const h = HC(), id = h.hcBoss(), ctx = { dmg0: h.hcDmg0(), hp: h.hcHp(), dm: !!G.hcxDM };
    if (id === 'fb2') { if (typeof FB2 === 'undefined' || !FB2.on || !FB2.t7 || FB2.t7.hit || typeof fb2Prune !== 'function') return null;
      const now = performance.now(), S0 = fb2Prune(fb2Pic(now + num('vlag'))); if (!S0.length || S0.doubt >= 0.5) return null;
      const S = S0.length > 32 ? S0.slice().sort((a, b) => b.w - a.w).slice(0, 32) : S0;
      ctx.FB2F = { idle: fb2Idle, pb: fb2PB, frame1: fb2Frame1 };
      return { id, kind: 'fb2', S, ctx, frameNow: t => fb2Pic(t + num('vlag')), pressT: d => fb2PressT(d), rate: fb2Rate(), lockKey: 'fb2:' + FB2.t7.made + ':' + S0.length };
    }
    const L = G.HCX && G.HCX[id]; if (!L || !L.cands || !L.cands.length) return null;
    const B = h.HC_BOSSES[id];
    if (id === 'blooper') { // frame 0 moves to the last shine on every shine: keep the first lock's numbering (sh frames on)
      if (MX.bl0 == null) MX.bl0 = L.t0; const sh = Math.round((L.t0 - MX.bl0) / L.rate);
      return { id, kind: id, S: L.cands.map(o => ({ w: o.w, s: o.s, nc: o.nc + sh, f0: (o.f0 || 0) + sh })), ctx, frameNow: t => B.frameNow(t) + sh, pressT: d => B.pressT(d - sh), rate: L.rate }; }
    return { id, kind: id, S: L.cands, ctx, frameNow: t => B.frameNow(t), pressT: d => B.pressT(d), rate: L.rate };
  }
  const stKey = (kind, o) => (kind === 'fb2' ? o : (o.s >>> 0) + ':' + o.f0 + ':' + o.nc + ':' + (o.nf == null ? '' : o.nf) + (o.p130 == null ? '' : ':' + o.p130 + ':' + o.p220));
  function reset(msg) { Object.assign(MX, { bl0: null, keys: null, key: null, rows: [], sc: [], st: [], w: [], filled: 0, capS: null, capP: null, cand: [], soonK: null, done: false, target: null, skipFrom: null, beeped: null, msg: msg || '' }); }
  /* (re)build when the boss, the settings or the lock's states change; states kept from the last build keep their rows */
  function sync(b, c) {
    const key = [b.id, c.min, b.ctx.dmg0, b.ctx.hp, b.ctx.dm].join('|');
    const keys = b.S.map(o => stKey(b.kind, o));
    if (MX.key !== key || MX.kind !== b.kind) { const bl0 = MX.bl0; reset(); MX.bl0 = bl0; MX.key = key; MX.kind = b.kind; MX.base = Math.ceil(b.frameNow(performance.now())) + 1; MX.H = Math.round(c.min * 60000 / b.rate); }
    let old = new Map(MX.keys ? MX.keys.map((k, i) => [k, i]) : []);
    // a Blooper lock whose seeds match none of the scanned ones and start after the scan's first frame: start over from now
    if (b.kind === 'blooper' && MX.sc.length && b.S.some(o => o.f0 > MX.base - 2 && sameAs(o) === undefined)) { const bl0 = MX.bl0; reset(); MX.bl0 = bl0; MX.key = key; MX.kind = b.kind; MX.base = Math.ceil(b.frameNow(performance.now())) + 1; MX.H = Math.round(c.min * 60000 / b.rate); old = new Map(); }
    const rows = [], sc = [], st = [], w = [];
    b.S.forEach((o, i) => { let j = old.get(keys[i]);
      if (j === undefined && b.kind === 'blooper') j = sameAs(o);
      if (j !== undefined && MX.rows[j]) { rows.push(MX.rows[j]); sc.push(MX.sc[j]); }
      else { rows.push(new Int8Array(MX.H + 3)); sc.push(scanner(b.kind, o, MX.base - 2, b.ctx)); }
      st.push(o); w.push(o.w || 1); });
    const tot = w.reduce((a, x) => a + x, 0); MX.w = w.map(x => x / tot);
    const changed = rows.length !== MX.rows.length || rows.some((r, i) => r !== MX.rows[i]);
    MX.rows = rows; MX.sc = sc; MX.st = st; MX.keys = keys;
    if (changed) { MX.filled = Math.min(...sc.map(s => s.d - (MX.base - 2))); MX.capS = null; }
  }
  /* a Blooper state from a later shine's lock: the same seed if, walked to an old scanner's frame, it matches that scanner's state */
  function sameAs(o) {
    for (let j = 0; j < MX.sc.length; j++) { const sc = MX.sc[j]; if (!sc || !sc.st || o.f0 > sc.d) continue;
      const s = { s: o.s >>> 0, nc: o.nc }; for (let f = o.f0; f < sc.d; f++) blIdle(s, f);
      if (s.s === sc.st.s && s.nc === sc.st.nc) return j; }
    return undefined;
  }
  /* fill the rows in slices (lockstep, so every frame up to `filled` has all states) */
  function fill(budgetMs) {
    const t0 = performance.now(), n = MX.H + 3; let stepped = false;
    while (MX.filled < n && performance.now() - t0 < budgetMs) {
      const to = Math.min(n, MX.filled + 400);
      for (let i = 0; i < MX.sc.length; i++) { const s = MX.sc[i], r = MX.rows[i]; while (s.d - (MX.base - 2) < to) { const k = s.d - (MX.base - 2), b = s.next(); if (k >= 0) r[k] = Math.min(127, b); } }
      MX.filled = to; stepped = true;
    }
    return stepped;
  }
  /* the caps per frame over what is filled, then the candidates from now */
  function rank(b, c) {
    const n = Math.max(0, MX.filled - 4), pd = PD(), edge = num('zwedge') || 0.4;
    if (!MX.capS || MX.capS.length !== MX.H + 3) { MX.capS = new Int8Array(MX.H + 3); MX.capP = new Int8Array(MX.H + 3); MX.pS = new Float32Array(MX.H + 3); MX.pP = new Float32Array(MX.H + 3); MX.ranked = 2; }
    for (let k = MX.ranked; k < n; k++) { const r = capsAt(MX.rows, MX.w, k, pd, edge); MX.capS[k] = r.capS; MX.capP[k] = r.capP; MX.pS[k] = r.pS; MX.pP[k] = r.pP; }
    MX.ranked = Math.max(MX.ranked, n);
    const now = performance.now(), lead = Math.max(1.2, num('lead') || 1) * 1000 + 600;
    const iNow = Math.max(2, Math.ceil(b.frameNow(now + lead)) - (MX.base - 2)), iFrom = MX.skipFrom != null ? Math.max(iNow, MX.skipFrom) : iNow;
    const caps = c.mode === 'perfect' ? MX.capP : MX.capS;
    MX.cand = soonest(caps, iFrom, n).slice(0, 10).map(x => { const d = MX.base - 2 + x.k, r = capsAt(MX.rows, MX.w, x.k, pd, edge);
      return { d, K: x.K, eta: (b.pressT(d) - now) / 1000, pS: r.pS, pSK: c.mode === 'perfect' ? r.pPs : r.pS, pPK: c.mode === 'perfect' ? r.pP : r.pSp }; });
    /* hc16: the soonest frame for every cap (the table's Next column) and its chance with the spread (perfect press in 'perfect') */
    { const sk = {}; let top = 0; for (let i = iFrom; i < n; i++) { const cc = caps[i]; if (cc > top) { for (let K = top + 1; K <= cc; K++) sk[K] = i; top = cc; } }
      MX.soonK = {}; for (const K in sk) { const i = sk[K], d = MX.base - 2 + i; MX.soonK[K] = { d, eta: (b.pressT(d) - now) / 1000, p: pAtLeast(MX.rows, MX.w, i, +K, c.mode === 'perfect' ? [[0, 1]] : pd) }; }
      MX.done = MX.filled >= MX.H + 3; MX.horizonS = c.min * 60; }
    /* hc16 (12-09 15:34 console): once the beeps are on, the aim stays on that frame until it passes (or a click / Skip / the lock
     * lost): the scan kept going and moved the target to a higher cap minutes away while the beeps for the first one still played,
     * so the strip and the list showed a different frame from the one being beeped */
    if (MX.target && MX.beeped === MX.target.d) { MX.target.eta = (b.pressT(MX.target.d) - now) / 1000; return; }
    const pick = G.hcCapPick;
    if (pick) { // the Caps panel's pick: the soonest frame whose cap (this aim) reaches it
      let k = -1; for (let i = iFrom; i < n; i++) if (caps[i] >= pick) { k = i; break; }
      if (k < 0) { MX.target = null; MX.msg = 'No ' + pick + '+ frame in what is worked out yet.'; return; }
      const d = MX.base - 2 + k, r = capsAt(MX.rows, MX.w, k, pd, edge);
      MX.target = { auto: false, picked: true, d, K: caps[k], eta: (b.pressT(d) - now) / 1000, pS: r.pS, pSK: c.mode === 'perfect' ? r.pPs : r.pS, pPK: c.mode === 'perfect' ? r.pP : r.pSp };
      if (!MX.cand.some(x => x.d === d)) MX.cand.push(Object.assign({}, MX.target)); return; }
    const keep = MX.target && MX.cand.find(x => x.d === MX.target.d);
    if (!keep || MX.target.auto || MX.target.picked) MX.target = MX.cand.length ? Object.assign({ auto: true }, MX.cand[0]) : null;
    else Object.assign(MX.target, keep);
  }
  function beepTick(b) {
    const T = MX.target; if (!T) return; const now = performance.now(), tP = b.pressT(T.d - 0.5 + (num('off') || 0));
    if (tP < now - 1500) { slog('hcMaxPassed', { d: T.d, K: T.K }); MX.skipFrom = T.d - (MX.base - 2) + 1; MX.target = null; MX.beeped = null; return; }
    if (MX.beeped === T.d) return;
    if (T.auto && !MX.done) return;     // hc16: the highest cap is only known once the whole horizon is worked out (no early beep for a lower one)
    /* v22.1 (12-12 17:41 console, a 22 cap: 1.5 s after the bounce's bar hide Max beeped a new series for d 3376 while Mario was still
     * bouncing): with the status bar hidden (the bounce or another action under way) no new series starts; the coin's return after the
     * action starts the read over anyway */
    { const V = G.__tot && G.__tot.V; if (V && V.hudGone && !V.hudUp && now - V.hudGone > 0) { if (!MX.hidLog || MX.hidLog !== V.hudGone) { MX.hidLog = V.hudGone; slog('hcMaxHidden', { d: T.d, K: T.K, hidMs: Math.round(now - V.hudGone) }); } return; } }
    /* v17: 'beepsCancelled n 3' before each new series was only the last series' three beeps, already played (shared/beeps.js keeps
     * them in its list): cancel only a series still to come */
    if (tP - now < 4500) { const p = P(), S0 = G.__hcBeepSeries; if (S0 && S0.tPress > now - 50) p.cancelBeeps({ force: true }); const ok = p.playBeeps(tP); if (ok) { MX.beeped = T.d; slog('hcMaxBeep', { d: T.d, K: T.K, pS: +T.pSK.toFixed(3), pP: +T.pPK.toFixed(3), inMs: Math.round(tP - now), dmg0: b.ctx.dmg0, hp: b.ctx.hp === Infinity ? 0 : b.ctx.hp }); } }
  }
  const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  /* hc16: the short target / plan line above the Caps table (#hc-max-out, two lines of fixed height); the table itself (one row per
   * cap, with Max's soonest frame per cap in its Next column) is high_caps/hc_caps.js */
  function show(b, c) {
    const el = $('hc-max-out'); if (!el) return; el.hidden = false;
    const pc = x => Math.round(100 * x) + '%', esc = x => String(x).replace(/</g, '&lt;');
    let l1 = '', l2 = '';
    if (!c.on) {     // Route test: the plan (Plan & beep / Space)
      const pl = G.HCXL && G.HCXL.plan, now = performance.now();
      if (pl && !pl.none && pl.g != null && pl.tPress > now - 1500) l1 = '<b>Plan: ' + pl.g + '+ in ' + Math.max(0, (pl.tPress - now) / 1000).toFixed(1) + ' s</b> (frame ' + pl.d + ')' + (pl.beeped ? ' · <b>press A on the last beep</b>' : '');
      else l1 = '<b>Route test</b> · ' + (pl && pl.none ? esc(pl.none) : 'Plan &amp; beep (Space) on the target screen');
      l2 = 'Click a row to set Bounces needed.';
    } else if (!b) { l1 = '<b>Max</b> · ' + esc(MX.msg || 'Waiting for a lock: do the boss\'s read first (the status says how).'); l2 = c.min + ' min ahead, ' + (c.mode === 'perfect' ? 'best possible (exact frame)' : 'best with your press spread') + '.'; }
    else {
      const T = MX.target, sc = MX.H ? Math.min(1, MX.filled / (MX.H + 3)) : 0, kh = killHits(b.ctx.hp, b.ctx.dmg0);
      const bp = !!(T && MX.beeped === T.d);
      if (T) l1 = '<b>' + (bp ? 'BEEPING · ' : '') + 'Target ' + T.K + '+ in ' + mmss(T.eta) + '</b> · ' + pc(T.pSK) + ' spread · ' + pc(T.pPK) + ' perfect' + (!bp && T.auto && !MX.done ? ' · beeps once the scan is done' : '');
      else l1 = '<b>Max</b> · ' + (G.hcCapPick && MX.msg ? esc(MX.msg) : 'no target yet');
      l2 = (bp ? '<b>Press A on the last beep.</b> ' : '') + (G.hcCapPick ? 'Aiming at ' + G.hcCapPick + '+ (click it again or Highest for the highest)' : 'Aiming at the highest cap') + ' · worked out ' + mmss(sc * c.min * 60) + ' of ' + mmss(c.min * 60) + ' · ' + MX.st.length + ' state' + (MX.st.length > 1 ? 's' : '') + (kh < 200 ? ' · kill at ' + kh : '');
    }
    const h = '<div class="l">' + l1 + '</div><div class="l"><small>' + l2 + '</small></div>';
    if (el.innerHTML !== h) el.innerHTML = h;
  }
  function tick() {
    const c = cfg(); MX.on = c.on;
    try {
      if (!c.on || !HC()) { show(null, c); return; }
      const b = bossNow();
      if (!b) { if (MX.key) { const beeping = MX.beeped != null && MX.target && MX.target.d === MX.beeped;
          if (beeping) { P().cancelBeeps({ force: true }); slog('hcMaxLost', { d: MX.target.d, K: MX.target.K }); }     // hc16: a plan from a lost lock is not played on
          reset(beeping ? 'The lock was lost: the beeps are cancelled. Reading again; the scan restarts once it is back.' : 'The lock was lost: reading again, the scan restarts once it is back.'); }
        show(null, c); return; }
      MX.b = b; sync(b, c); fill(18); rank(b, c); beepTick(b); show(b, c);
    } catch (e) { slog('hcMaxError', { msg: String(e && e.message || e).slice(0, 160) }); }
  }
  if (typeof document !== 'undefined') setTimeout(function wire() {
    if (!G.__hc || !G.__hcPage || !$('hc-max-min')) return setTimeout(wire, 200);
    const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('hc-' + k) || 'null'); localStorage.setItem('hc-' + k, JSON.stringify(v)); } catch (e) { return null; } };
    const s = LS('max2') || {}; if (s.min) $('hc-max-min').value = s.min; if (s.mode) $('hc-max-mode').value = s.mode;
    for (const id of ['hc-mode', 'hc-max-min', 'hc-max-mode'].filter($)) $(id).addEventListener('change', () => { LS('max2', { min: $('hc-max-min').value, mode: $('hc-max-mode').value }); MX.target = null; MX.skipFrom = null; MX.beeped = null; MX.key = null; });
    $('hc-max-skip').addEventListener('click', () => { if (MX.target) { slog('hcMaxSkip', { d: MX.target.d, K: MX.target.K }); MX.skipFrom = MX.target.d - (MX.base - 2) + 1; P().cancelBeeps({ force: true }); } MX.target = null; MX.beeped = null; });
    setInterval(tick, 250);
  }, 0);
})(typeof window !== 'undefined' ? window : globalThis);
