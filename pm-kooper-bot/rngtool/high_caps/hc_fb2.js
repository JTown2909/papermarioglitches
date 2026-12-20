/* High Caps, Final Bowser phase 2 without the Charge Timer's route ("fb2c": coin + lightning lock). Loaded by the High Caps page
 * (high_caps/build_hc.py) after hc_ext.js, hc_live.js and powerbounce/fb2model.js (window.fb2mBounces / fb2mLightAt); node tests
 * load it as a module (module.exports: the pure parts).
 *
 * The runner stands in any phase 2 menu (or on the Power Bounce target screen) without inputs. In phase 2's menus the RNG draws only
 * the stage lightning (two periodic sources: 130- and 220-frame cycles, the 220 one visible as purple bolts), the HUD coin and the
 * per-frame step (powerbounce/README.md, "Final Bowser phase 2"; the High Power Bounce Manipulator's lock). So the coin's shine
 * pattern, with the bolts fixing the 220 phase (the 130 phase on the same 5-frame grid: 26 values), identifies the seed: the
 * coin chain search over the phase hypotheses (a trie of step counts between coin draws), as powerbounce/hpbm_template.html does.
 * About 38 bits of coin plus ~5 for the 130 phase: roughly 40-45 s in a menu. Then the Power Bounce is planned (Route test / Max /
 * Caps) with fb2model.js (emulator-matched 113/113: lightning, then the roll or the stars, then the coin, then the step).
 * Assumes Mario is not charged (no Charge aura draws): lock and bounce without a Charge / Super Charge in between; first-hit damage
 * is the boots' (Normal 1, Super 2, Ultra 3). The kill: Enemy HP left (0 = no limit; Bowser starts phase 2 with 99).
 * Lock -> hcxSetLock('fb2c', { t0, rate, cands: [{ w, s, nc, f0, p130, p220 }] }): s = the seed at the start of frame f0 (0 = the
 * last tapped shine's draw frame), nc = the next coin-draw frame (absolute), p130 / p220 = the lightning phases for absolute frames
 * (frame f draws lightAt(f, p130, p220)). Every later shine re-checks the candidates; an action (the coin hidden) starts over. */
(function (G) {
  'use strict';
  const MUL = 0x5D588B65, adv = s => (Math.imul(s, MUL) + 1) >>> 0;
  function randInt(st, mx) { const m = mx === 100 ? 1009 : mx, dv = Math.floor(0xFFFFFFFF / (m + 1)); let v; do { st.s = adv(st.s); v = Math.floor(st.s / dv); } while (v > m); return mx === 100 ? Math.floor(v / 10) : v; }
  const A130 = [78, 83, 113, 118], A220 = [18, 78, 88, 178];
  const lightAt = (f, p130, p220) => { const a = ((f + p130) % 130 + 130) % 130, b = ((f + p220) % 220 + 220) % 220; let n = 0; for (const x of A130) if (x === a) n++; for (const x of A220) if (x === b) n++; return n; };
  /* one menu frame f of st = { s, nc } (absolute frames): lightning, the coin if due, the step */
  function idle(st, f, p130, p220) { for (let i = lightAt(f, p130, p220); i > 0; i--) randInt(st, 359); if (f === st.nc) st.nc += randInt(st, 100) >= 70 ? 48 : 24; st.s = adv(st.s); }
  const TH = (() => { const t = []; let c = 200; for (let i = 0; i < 64; i++) { c = Math.floor(c * 60 / 100); t.push(c); } return t; })();
  const nstars = dm => (dm >= 9 ? 11 : dm >= 5 ? 10 : dm >= 3 ? 8 : 6);
  const killHits = (hp, dmg0) => { if (!(hp < Infinity)) return 200; let n = 0, s = 0; while (s < hp && n < 200) { s += Math.max(1, dmg0 - n); n++; } return n; };
  /* the bounces with the target A on frame d, from st = the state at the start of d (fb2model.js's fb2Bounces, the kill applied) */
  function bouncesFrom(st0, d, p130, p220, dmg0, hp) {
    const st = { s: st0.s >>> 0 }, kill = killHits(hp, dmg0), P = typeof G.hcBootsPer === 'function' ? G.hcBootsPer() : 27; let nc = st0.nc, k = 0, hit = 0;
    for (let f = d; f < d + 45 + P * 63; f++) {     // P: frames between hits by boots (Normal 26, Super 39, Ultra 27; fb2model.js)
      for (let i = lightAt(f, p130, p220); i > 0; i--) randInt(st, 359);
      if (f === d + 44 + P * (k + 1) && k === hit - 1) { if (randInt(st, 100) > TH[k]) return k + 2; k++; }
      if (f === d + 45 + P * hit) { if (hit >= kill) return hit; for (let i = nstars(Math.max(1, dmg0 - hit)); i > 0; i--) randInt(st, 359); hit++; if (hit >= kill) return hit; }
      if (f === nc) nc += randInt(st, 100) >= 70 ? 48 : 24;
      st.s = adv(st.s);
    }
    return k + 2;
  }
  /* a candidate's bounces on frame d (walks from its f0) */
  function bouncesAt(o, d, dmg0, hp) { const st = { s: o.s >>> 0, nc: o.nc }; for (let f = o.f0 || 0; f < d; f++) idle(st, f, o.p130, o.p220); return bouncesFrom(st, d, o.p130, o.p220, dmg0, hp); }

  /* ---------- the lock (as powerbounce/hpbm_template.html) ---------- */
  const SHINE_MIN = () => (G.PMRNG_CORE ? G.PMRNG_CORE.SHINE_MIN : 0);
  /* shine pattern from tap times: 'S' a shine draw, 'N' a non-shine draw (48 / 24 frames apart) */
  /* bolts (page ms of onsets) -> 220-phase hypotheses relative to the first tap's draw frame (tap - 6 frames); 130 phase on the grid */
  function fbHyps(taps, bolts, FRAME) {
    if (!taps.length) return null;
    const t0 = taps[0] - 6 * FRAME, B = bolts.filter(b => b > taps[0] - 9000).map(b => Math.round((b - t0) / FRAME) - 2);
    if (B.length < 2) return null;
    const ok = []; for (let p = 0; p < 220; p++) if (B.every(F => A220.some(a => Math.abs(((F + p) % 220 + 220) % 220 - a) <= 1))) ok.push(p);
    if (!ok.length || ok.length > 12) return null;
    const hyps = []; ok.forEach(p220 => { for (let q = 0; q < 130; q++) if (((q - p220) % 5 + 5) % 5 === 0) hyps.push({ p130: q, p220 }); });
    return hyps;
  }
  /* the seed's coin chain matches the pattern with these phases (seed = the state before the first draw, frame 0 = that draw) */
  function matchesPh(R, seed, pattern, ph) {
    let s = seed >>> 0, f = 0;
    for (let i = 0; i < pattern.length; i++) {
      s = R.adv(s); const sh = s >= R.SHINE_MIN; if (sh !== (pattern.charCodeAt(i) === 83)) return false;
      const g = sh ? 48 : 24; let c = 0; for (let k = f + 1; k <= f + g; k++) c += lightAt(k, ph.p130, ph.p220);
      for (let k = 0; k < g + c; k++) s = R.adv(s); f += g;
    }
    return true;
  }
  /* the state at the start of the last tapped draw's frame, and that frame (frame 0 = the first draw); the lightning of that frame
   * comes before the coin, so the walk backs over it */
  function frame0(R, seed, pattern, ph) {
    let s = seed >>> 0, f = 0;
    for (let i = 0; i < pattern.length - 1; i++) { s = R.adv(s); const g = s >= R.SHINE_MIN ? 48 : 24; let c = 0; for (let k = f + 1; k <= f + g; k++) c += lightAt(k, ph.p130, ph.p220); for (let k = 0; k < g + c; k++) s = R.adv(s); f += g; }
    let n = lightAt(f, ph.p130, ph.p220); while (n-- > 0) s = R.back(s);
    return { s, fLast: f };
  }
  /* the worker source: the coin chain over the phase hypotheses (powerbounce/hpbm_template.html FBSEARCH) */
  const FBSEARCH = `
  const A130 = [78, 83, 113, 118], A220 = [18, 78, 88, 178];
  function lightAt(f, p130, p220) { const a = ((f + p130) % 130 + 130) % 130, b = ((f + p220) % 220 + 220) % 220; return A130.filter(x => x === a).length + A220.filter(x => x === b).length; }
  function fbTrie(pattern, hyps) {
    const fr = [0]; for (let i = 0; i < pattern.length - 1; i++) fr.push(fr[i] + (pattern.charCodeAt(i) === 83 ? 48 : 24));
    const root = { kids: new Map(), hyps: [] };
    hyps.forEach((h, hi) => { let n = root; for (let i = 1; i < pattern.length; i++) { let c = 0; for (let f = fr[i - 1] + 1; f <= fr[i]; f++) c += lightAt(f, h.p130, h.p220); const g = fr[i] - fr[i - 1] + c; if (!n.kids.has(g)) n.kids.set(g, { kids: new Map(), hyps: [] }); n = n.kids.get(g); } n.hyps.push(hi); });
    return root;
  }
  function searchFb(pattern, hyps, lo, hi, cap) {
    const R = self.PMRNG, MUL = R.MUL, SH = R.SHINE_MIN; const JA = new Uint32Array(64), JC = new Uint32Array(64); JA[0] = 1;
    for (let i = 1; i < 64; i++) { JA[i] = Math.imul(JA[i - 1], MUL) >>> 0; JC[i] = (Math.imul(JC[i - 1], MUL) + 1) >>> 0; }
    const root = fbTrie(pattern, hyps), out = [], want = []; for (let i = 0; i < pattern.length; i++) want.push(pattern.charCodeAt(i) === 83);
    function rec(v, n, i) { if (i === pattern.length) return n.hyps; let found = null;
      for (const [g, m] of n.kids) { const s = (Math.imul(v, JA[g]) + JC[g]) >>> 0, d = (Math.imul(s, MUL) + 1) >>> 0;
        if ((d >= SH) === want[i]) { const r = rec(d, m, i + 1); if (r && r.length) found = (found || []).concat(r); } }
      return found; }
    lo = Math.max(lo, SH); hi = Math.min(hi, 4294967296);
    for (let t = lo; t < hi; t++) { const r = rec(t >>> 0, root, 1); if (r) { out.push({ seed: R.back(t >>> 0), hyps: r }); if (out.length >= cap) break; } }
    return out;
  }`;
  const API = { lightAt, idle, bouncesFrom, bouncesAt, killHits, fbHyps, matchesPh, frame0, FBSEARCH };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  G.HCFB2 = API;

  /* ---------- the page ---------- */
  const P = () => G.__hcPage || null, HC = () => G.__hc || null;
  const slog = (e, d) => { const p = P(); if (p) p.slog(e, d); };
  const num = k => (P() ? P().num(k) : 0);
  const FRAME = () => (P() ? P().FRAME : 1000 / 30);
  const RATE = () => { const p = P(); const r = p && typeof p.consoleRate === 'function' ? p.consoleRate() : 0; return r > 30 && r < 36 ? r : FRAME(); };
  const X = G.HCFB2X = { taps: [], bolts: [], F0t: null, searching: false, workers: [], found: null, msg: '', key: null };
  const BITS_S = -Math.log2(310 / 1010), BITS_N = -Math.log2(700 / 1010), NEED = 43;
  const R = () => (P() ? P().R : null);
  const pattern = taps => (taps.length && R() ? R().patternFromTaps(taps).pattern || '' : '');
  const bits = p => { let b = 0; for (const c of (p || '')) b += c === 'S' ? BITS_S : BITS_N; return b; };
  function stopWorkers() { X.workers.forEach(w => w.terminate()); X.workers = []; }
  function reset(why) { X.taps = []; X.bolts = []; X.found = null; X.searching = false; stopWorkers(); G.hcxSetLock('fb2c', null); X.msg = why || ''; }
  /* lock from the search's hits: every (seed, phase) that still matches the taps; the clock fitted to the shines */
  function setLock() {
    const r = R(), p = pattern(X.taps); if (!X.found || !p) return;
    const keep = []; for (const h of X.found) for (const ph of h.ph) if (matchesPh(r, h.seed, p, ph)) keep.push({ seed: h.seed, ph });
    if (!keep.length) { slog('hcFb2LockLost', { taps: X.taps.length }); reset('the lock no longer fits the coin: reading again'); return; }
    const sf = []; { let t = 0; for (const c of p) { if (c === 'S') { sf.push(t); t += 48; } else t += 24; } }
    const rate = RATE(); let sum = 0; for (let i = 0; i < X.taps.length; i++) sum += X.taps[i] - sf[i] * rate;
    const t0 = sum / X.taps.length - 6 * rate - (num('vlag') || 0);
    const cands = keep.map(({ seed, ph }) => { const z = frame0(r, seed, p, ph); return { w: 1 / keep.length, s: z.s, nc: z.fLast, f0: z.fLast, p130: ph.p130, p220: ph.p220 }; });
    G.hcxSetLock('fb2c', { t0, rate, cands });
    slog('hcFb2Lock', { cands: cands.length, taps: X.taps.length, bits: +bits(p).toFixed(1) });
  }
  function search() {
    const r = R(), p = pattern(X.taps), hyps = fbHyps(X.taps, X.bolts, RATE());
    if (!r || !p || !hyps || bits(p) < NEED || X.searching || X.found) return;
    X.searching = true; X.msg = 'searching ' + hyps.length + ' lightning phases…'; slog('hcFb2Search', { taps: X.taps.length, hyps: hyps.length, bits: +bits(p).toFixed(1) });
    const core = P().coreText, n = Math.max(1, Math.min(4, Math.floor((navigator.hardwareConcurrency || 4) / 2)));
    const RG = G.__hcFb2Range || null;     // (tests: a narrow seed range instead of all 2^32)
    const lo = RG ? Math.max(r.SHINE_MIN, RG[0]) : r.SHINE_MIN, top = RG ? RG[1] : 4294967296, span = Math.ceil((top - lo) / n), out = []; let done = 0;
    const src = core + FBSEARCH + `
    self.onmessage = e => { const { pattern, hyps, lo, hi } = e.data; const out = []; const CH = 1 << 23;
      for (let a = lo; a < hi; a += CH) out.push(...searchFb(pattern, hyps, a, Math.min(hi, a + CH), 64));
      self.postMessage({ done: out }); };`;
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    for (let i = 0; i < n; i++) { const w = new Worker(url); X.workers.push(w);
      w.onmessage = e => { out.push(...e.data.done); if (++done === n) { stopWorkers(); URL.revokeObjectURL(url); X.searching = false;
        X.found = out.map(h => ({ seed: h.seed >>> 0, ph: h.hyps.map(k => hyps[k]) }));
        slog('hcFb2Found', { n: X.found.length }); if (!X.found.length) { X.found = null; X.msg = 'no seed fits the coin and lightning: keep standing in the menu'; X.taps = X.taps.slice(-4); } else setLock(); } };
      w.postMessage({ pattern: p, hyps, lo: lo + i * span, hi: Math.min(top, lo + (i + 1) * span) }); }
  }
  /* page hooks (hc_live.js defines them; phase 2 coin mode takes them over while its boss is picked) */
  const boss = () => { const h = HC(); return h ? h.hcBoss() : ''; };
  const on = () => boss() === 'fb2c';
  const oShine = G.hcxShine, oFrame = G.hcxFrame, oBack = G.hcxCoinBack, oStatus = G.hcxStatus;
  G.hcxShine = function (t) { if (!on()) return oShine && oShine.apply(this, arguments);
    X.taps.push(t); if (X.found) setLock(); else search(); };
  G.hcxFrame = function (t, present) { if (!on()) return oFrame && oFrame.apply(this, arguments);
    const p = P(); if (!p || !p.boltOnset) return;
    if (X.F0t == null) X.F0t = t; const F = Math.round((t - X.F0t) / RATE());
    if (present && p.boltOnset('sky', F)) { X.bolts.push(t); if (X.bolts.length > 40) X.bolts.shift(); slog('hcFb2Bolt', { F }); if (!X.found) search(); }
    if (oFrame) oFrame.apply(this, arguments); };     // hc_live.js: plans by itself on the target screen once locked
  G.hcxCoinBack = function (ms) { if (!on()) return oBack && oBack.apply(this, arguments); if (ms != null && ms > 400) reset('the coin was hidden (an action): reading again'); };
  G.hcxStatus = function () { if (!on()) return oStatus ? oStatus.apply(this, arguments) : '';
    const h = HC(), L = G.HCX && G.HCX.fb2c, p = pattern(X.taps), b = bits(p);
    let s = '<b>Final Bowser phase 2 (coin + lightning)</b> · ' + (h && h.hcMode() === 'max' ? 'Max mode' : 'Route test') + ' · ' + (h && h.hcHp() < Infinity ? 'kill at ' + h.hcHp() + ' HP' : 'no HP limit') + ', first hit ' + (h ? h.hcDmg0() : 3) + '.<br>';
    if (!L) s += 'Stand in a phase 2 menu (or on the Power Bounce target screen) without inputs, Mario not charged, coin and the lightning box in view: about 40-45 s. Coin ' + b.toFixed(0) + ' of ~' + NEED + ' bits, ' + X.bolts.length + ' bolt' + (X.bolts.length === 1 ? '' : 's') + ' seen (2+ needed).' + (X.msg ? ' ' + X.msg : '');
    else s += 'Locked: ' + L.cands.length + ' candidate' + (L.cands.length === 1 ? '' : 's') + '. Go to the Power Bounce target screen; ' + (h && h.hcMode() === 'max' ? 'Max mode lists the frames below.' : 'press Plan & beep (Space), or wait on the target screen.');
    const pl = G.HCXL && G.HCXL.plan; if (L && pl && pl.id === 'fb2c' && !pl.none) s += '<br>Target A on frame ' + pl.d + ': ' + (pl.n != null ? pl.n + ' bounces on that frame, ' : '') + pl.g + ' or more ' + Math.round(100 * pl.p) + '% (perfect ' + Math.round(100 * pl.pp) + '%).';
    return s; };
  /* the boss model in the interface (charge_live/high_caps.js -> high_caps/hc_core.js: HC_BOSSES) */
  const H = () => (G.__hc || {});
  const fb2c = { name: 'Final Bowser phase 2 (coin + lightning)', supported: true, live: true,
    states: () => (G.HCX && G.HCX.fb2c ? G.HCX.fb2c.cands : []),
    bounces: (o, d) => bouncesAt(o, d, H().hcDmg0 ? H().hcDmg0() : 3, H().hcHp ? H().hcHp() : Infinity),
    frameNow: now => (G.HCX && G.HCX.fb2c ? (now - G.HCX.fb2c.t0) / G.HCX.fb2c.rate : -1e9),
    pressT: d => (G.HCX && G.HCX.fb2c ? G.HCX.fb2c.t0 + d * G.HCX.fb2c.rate : 0) };
  const HB = G.__hc && G.__hc.HC_BOSSES; if (HB) HB.fb2c = Object.assign(HB.fb2c || {}, fb2c);
  if (G.HCX) G.HCX.fb2c = G.HCX.fb2c || null;
  G.HCFB2X.reset = reset;
})(typeof window !== 'undefined' ? window : globalThis);
