/* High Caps v22: Blooper's intro message live (page glue for bl_msg.js). Loaded after bl_charge.js and hc_count.js.
 * Every capture frame (hcxFrame) while Blooper is picked:
 *  1. sample the message's text region (game x 44..252, y 14..68) at 3 samples a game px; a new game frame when the picture changed
 *     (the capture shows each game frame twice at 60 fps); the message is up when the region matches the stored template (NCC >= 0.6)
 *  2. the 6 characters' 1-pixel shake against the first full frame (BLMSG.msgMeasure) -> each frame's 12 bits (shiftsToBits)
 *  3. seed search over all 2^32 (workers, WebAssembly kernel high_caps/shake_kernel; JS fallback) on 4 consecutive frames with >= 40
 *     known bits; a hit is checked exactly on every frame seen; one seed left -> locked
 *  4. tracking: each new frame's place on the stream (BLMSG.trackNext: the step, a coin, a drip, a skipped picture); the coin and
 *     the 4 drips are worked out from the extra draws (BLMSG.worldRow) - once known, the hold planner runs (BLMSG.holdScan) and the
 *     release A is beeped (the countdown says HOLD / RELEASE)
 *  5. the release: the frame with 10 characters drawn (the closing box) gives the A row; the battle's stream is carried to the
 *     Blooper read (bl_charge.js __hcBl.onMessage): the battle's coin shines confirm it (2 shines) instead of a cold search.
 * Window: G.BLMSGX (state), G.__blMsg (tests). Logs: blMsg* events. */
(function (G) {
  'use strict';
  const BM = G.BLMSG; if (!BM) return;
  const P = () => G.__hcPage || null, HC = () => G.__hc || null;
  const slog = (e, d) => { const p = P(); if (p) p.slog(e, d); };
  const num = k => (P() ? P().num(k) : 0);
  const RATE = () => { const p = P(); const r = p && typeof p.consoleRate === 'function' ? p.consoleRate() : 0; return r > 30 && r < 36 ? r : 33.427; };
  const W = BM.RG.gw * BM.RG.S, H = BM.RG.gh * BM.RG.S;
  const TMPL = (() => { try { const b = typeof atob === 'function' ? atob(G.BLMSG_TMPL || '') : Buffer.from(G.BLMSG_TMPL || '', 'base64').toString('binary'); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.length === BM.RG.gw * BM.RG.gh ? a : null; } catch (e) { return null; } })();
  const LS = (k, v) => { try { if (v === undefined) return JSON.parse(G.localStorage.getItem('hc-blmsg-' + k) || 'null'); G.localStorage.setItem('hc-blmsg-' + k, JSON.stringify(v)); } catch (e) { return null; } };
  const X = G.BLMSGX = { on: true, st: 'off', msg: '', last: null, ref: null, roff: null, seenAt: null, fr: [], tries: new Set(), searching: false, workers: [],
    lock: null, world: null, plan: null, scan: null, release: null, holdS: 20, winS: 10 };
  function boss() { const h = HC(); return h ? h.hcBoss() : ''; }
  function reset(why) { stopWorkers(); Object.assign(X, { st: 'off', msg: why || '', last: null, ref: null, roff: null, seenAt: null, fr: [], tries: new Set(), searching: false, lock: null, world: null, plan: null, scan: null, release: null }); }

  /* ---------- 2. per game frame ---------- */
  function sampleGray() {
    const p = P(); if (!p || !p.gameBox) return null; const gb = p.gameBox(), R = BM.RG;
    const box = { x: gb.x + R.gx / 320 * gb.w, y: gb.y + R.gy / 240 * gb.h, w: R.gw / 320 * gb.w, h: R.gh / 240 * gb.h };
    const px = p.sample(box, W, H); return px && px.length >= W * H * 4 ? BM.toGray(px, W * H) : null;
  }
  function changed(a, b) { if (!b) return true; let s = 0, n = 0; for (let i = 0; i < a.length; i += 7) { s += Math.abs(a[i] - b[i]); n++; } return s / n >= 1.0; }
  /* one capture frame: g (gray region) at page time t */
  function onFrame(t, g) {
    if (!g || !TMPL) return;
    if (!changed(g, X.last)) return; X.last = g;
    const det = BM.msgDetect(g, TMPL), up = det.score >= 0.6;
    if (X.st === 'off' || X.st === 'gone' || X.st === 'released') {
      if (det.score < 0.8) return;
      Object.assign(X, { st: 'reading', ref: g, roff: det, seenAt: t, fr: [], tries: new Set(), lock: null, world: null, wHist: [], plan: null, scan: null, release: null, down: 0 });
      slog('blMsgSeen', { score: +det.score.toFixed(3), ox: det.ox, oy: det.oy });
    }
    // while locked the closing box is still read (it fades and narrows: the release shows as 10 then 8 characters drawn)
    if (!up) { X.down = (X.down || 0) + 1; if (X.st === 'reading' || X.down > 10) { gone(t); return; } if (X.st !== 'locked') return; } else X.down = 0;
    const m = BM.msgMeasure(g, X.ref, det, X.roff); onRel(t, m.rel, m.ok);
  }
  /* one game frame's measured shifts (12: c0x, c0y, ... in game px against the reference, null = not read) - the image-free entry */
  function onRel(t, rel, ok) {
    if (X.st === 'off') Object.assign(X, { st: 'reading', seenAt: t, fr: [], tries: new Set(), lock: null, world: null, wHist: [], plan: null, scan: null, release: null, down: 0 });
    X.fr.push({ t, rel, ok });
    if (X.st === 'reading') tryLock(); else if (X.st === 'locked') track(t, X.fr.length - 1);
  }
  /* a frame's 12 bits fit the stream: 10+ bits read and no miss (12 read: one miss allowed) - with fewer bits a gap up to 48 draws
   * would fit by chance */
  const fits = (tn, nk) => nk >= 10 && tn.miss <= (nk >= 12 ? 1 : 0);
  function bitsAll() { return BM.shiftsToBits(X.fr.map(f => f.rel)); }

  /* ---------- 3. the search ---------- */
  function tryLock() {
    const n = X.fr.length; if (n < 4 || X.searching) return;
    const bits = bitsAll();
    for (let j0 = n - 4; j0 >= Math.max(0, n - 8); j0--) {
      if (X.tries.has(j0)) continue;
      const obs = [0, 1, 2, 3].map(k => ({ j: k, bits: bits[j0 + k] })), nb = obs.reduce((a, o) => a + o.bits.filter(x => x != null).length, 0);
      if (nb < 40) continue;
      X.tries.add(j0); X.searching = true; const t1 = performance.now();
      X.msg = 'Message: searching the seed (' + nb + ' bits from 4 frames)…';
      search(obs).then(hits => {
        X.searching = false; if (X.st !== 'reading') return;
        const bitsNow = bitsAll(), ok = [];
        for (const s0 of hits) { const r = followFrom(s0, j0, bitsNow); if (r && r.miss <= 1) ok.push(r); }
        slog('blMsgSearch', { j0, bits: nb, hits: hits.length, fit: ok.length, ms: Math.round(performance.now() - t1), frames: X.fr.length });
        if (ok.length === 1) lockOn(ok[0], j0);
        else { X.msg = ok.length ? 'Message: ' + ok.length + ' seeds fit: reading on.' : 'Message: no seed fit these 4 frames (a coin or drip draw between them?): trying the next ones.'; tryLock(); }
      });
      return;
    }
    X.msg = 'Message: reading the shake (' + n + ' frames)…';
  }
  /* a seed s0 before frame j0's shake, followed over every frame seen since (BLMSG.trackNext) -> { s0, j0, rows, miss } */
  function followFrom(s0, j0, bits) {
    let s = s0 >>> 0, miss = 0, row = 0; const rows = [{ j: j0, row: 0, s, ext: 0 }];
    { const [b] = BM.shakeBits(s, 12); bits[j0].forEach((x, i) => { if (x != null && x !== b[i]) miss++; }); }
    for (let j = j0 + 1; j < bits.length; j++) {
      const nk = bits[j].filter(x => x != null).length; if (nk < 6) continue;
      const se = BM.shakeBits(s, 12)[1], tn = BM.trackNext(se, bits[j], 1);
      if (!fits(tn, nk)) return { s0, j0, rows, miss: miss + tn.miss + 2, bad: j };
      const adv = 1 + Math.floor(tn.extra / 13), ext = tn.extra % 13; row += adv; s = tn.s; miss += tn.miss; rows.push({ j, row, s, ext, skip: adv - 1 });
    }
    return { s0, j0, rows, miss };
  }
  function stopWorkers() { X.workers.forEach(w => { try { w.terminate(); } catch (e) {} }); X.workers = []; }
  const WSRC = 'let K=null;function inst(b64){const b=atob(b64),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);K=new WebAssembly.Instance(new WebAssembly.Module(u),{}).exports;}'
    + 'self.onmessage=e=>{const d=e.data;if(!K)inst(d.wasm);const M=new Uint32Array(K.memory.buffer),n=d.A.length,a=K.ptrA()/4,c=K.ptrC()/4,bb=K.ptrB()/4,o=K.ptrOut()/4;'
    + 'for(let i=0;i<n;i++){M[a+i]=d.A[i]>>>0;M[c+i]=d.C[i]>>>0;M[bb+i]=d.B[i];}const hits=[];let lo=d.lo,left=d.count;'
    + 'while(left>0){const k=Math.min(left,1<<24),m=K.scan(lo>>>0,k,n,1024);for(let i=0;i<m;i++)hits.push(M[o+i]>>>0);lo+=k;left-=k;}self.postMessage(hits);};';
  /* all 2^32 seeds over N workers (WebAssembly; without it, BLMSG.shakeSearch in this thread, slower) -> hits (unchecked) */
  function search(obs) {
    const cons = BM.shakeCons(obs, null), A = cons.abs.map(x => x.a >>> 0), C = cons.abs.map(x => x.c >>> 0), B = cons.abs.map(x => x.b);
    if (!G.BLMSG_WASM || typeof Worker === 'undefined' || typeof Blob === 'undefined') return Promise.resolve(BM.shakeSearch(cons, 0, 4294967296, 256));
    const n = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 1)), span = Math.ceil(4294967296 / n);
    const url = URL.createObjectURL(new Blob([WSRC], { type: 'text/javascript' }));
    stopWorkers();
    return new Promise(res => { const out = []; let left = n;
      const fin = () => { if (--left === 0) { stopWorkers(); URL.revokeObjectURL(url); res(out); } };
      for (let i = 0; i < n; i++) { const w = new Worker(url); X.workers.push(w); w.onmessage = e => { out.push(...e.data); fin(); }; w.onerror = () => fin();
        const lo = i * span, count = Math.min(span, 4294967296 - lo); w.postMessage({ wasm: G.BLMSG_WASM, A, C, B, lo, count }); } });
  }

  /* ---------- 4. tracking, the world, the plan ---------- */
  function lockOn(r, j0) {
    X.st = 'locked'; X.lock = { s0: r.s0, j0, rows: r.rows, t0: X.fr[j0].t };
    X.world = BM.worldNew();
    for (let k = 0; k + 1 < r.rows.length; k++) worldStep(r.rows[k], r.rows[k + 1]);
    X.msg = 'Message: seed found ' + hex(r.s0) + ' (frame ' + j0 + ', ' + X.fr.length + ' frames read).';
    slog('blMsgLock', { seed: hex(r.s0), j0, frames: X.fr.length, rows: r.rows[r.rows.length - 1].row, ms: Math.round(performance.now() - X.seenAt) });
    show();
  }
  const hex = s => (s >>> 0).toString(16).padStart(8, '0');
  /* the extra draws after row a's shake up to row b's (b.ext, over b.row - a.row rows: a skipped picture hides rows) -> the world's
   * hypotheses, every way the extras can split over those rows (each row: its shake, then its extras, then the step) */
  function worldStep(a, b) {
    if (!X.world) return; const R = b.row - a.row, e = b.ext, n0 = X.world.length; if (R < 1 || R > 4) { X.world = BM.worldNew(); return; }
    const splits = []; const rec = (k, left, acc) => { if (k === R - 1) { splits.push(acc.concat([left])); return; } for (let x = 0; x <= left; x++) rec(k + 1, left - x, acc.concat([x])); }; rec(0, e, []);
    let out = [];
    for (const sp of splits) { let Hs = X.world, s = BM.shakeBits(a.s, 12)[1];
      for (let k = 0; k < R && Hs.length; k++) { Hs = BM.worldRow(Hs, a.row + k, sp[k], s); for (let i = 0; i < sp[k] + 1; i++) s = BM.adv(s); if (k + 1 < R) s = BM.shakeBits(s, 12)[1]; }
      out = out.concat(Hs); }
    const seen = new Set(); X.world = out.filter(h => { const k = h.cn + '|' + h.dr.join(',') + '|' + h.un; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 64);
    if (!X.world.length) { X.world = BM.worldNew(); slog('blMsgWorldReset', { row: a.row, ext: e, rows: R, had: n0 }); }
    (X.wHist = X.wHist || []).push({ row: b.row, W: X.world }); if (X.wHist.length > 40) X.wHist.shift();     // the world at the start of row b
  }
  function track(t, j) {
    const L = X.lock, last = L.rows[L.rows.length - 1], bits = bitsAll(), nk = bits[j].filter(x => x != null).length;
    if (nk < 6) return;     // an unreadable picture (the box gone or covered): no row
    if (bits[j][0] == null && bits[j][1] == null) { const rel = closing(last, bits[j]); if (rel) { released(rel, t); return; } }     // ゲ not drawn: the closing box
    const se = BM.shakeBits(last.s, 12)[1], tn = BM.trackNext(se, bits[j], 1);
    if (fits(tn, nk)) {
      const adv = 1 + Math.floor(tn.extra / 13), ext = tn.extra % 13, row = { j, row: last.row + adv, s: tn.s, ext, skip: adv - 1, t };
      L.rows.push(row); worldStep(last, row); L.fails = 0; plan(t); return;
    }
    // the closing box: 10 characters drawn (2..6) 4 rows after the release, 8 (3..6) 5 rows after
    const rel = closing(last, bits[j]);
    if (rel) { released(rel, t); return; }
    L.fails = (L.fails || 0) + 1; slog('blMsgTrackMiss', { j, miss: tn.miss, fails: L.fails });
    if (L.fails >= 3) { reset('Message: lost the shake (3 frames fit nothing): reading again.'); X.st = 'off'; }
  }
  function closing(last, b) {
    let s = BM.shakeBits(last.s, 12)[1];
    for (let k = 0; k < 8; k++) {     // up to 8 rows on (skipped pictures), each: the step, then that row's shake
      for (const [nd, c0, back] of [[10, 1, 4], [8, 2, 5]]) for (let e = 0; e <= 2; e++) {     // (e: a coin / drip draw before the step)
        let t = s; for (let i = 0; i <= e; i++) t = BM.adv(t); const [bb] = BM.shakeBits(t, nd); let miss = 0, n = 0;
        for (let i = 0; i < nd; i++) { const x = b[2 * c0 + i]; if (x != null) { n++; if (x !== bb[i]) miss++; } }
        if (n >= 8 && miss === 0) { const row = last.row + 1 + k; return { row, A: row - back, nd }; }
      }
      s = BM.shakeBits(BM.adv(s), 12)[1];
    }
    return null;
  }
  // the hold plan: once the world (coin + 4 drips) is known; scanned in slices so the capture keeps running
  function plan(t) {
    const L = X.lock, last = L.rows[L.rows.length - 1], w = BM.worldReady(X.world || []);
    X.worldMsg = w ? 'coin and drips known' : worldMsg();
    if (!w) return;
    const now = last.row, rate = RATE();
    if (X.plan && !X.plan.stale && (X.plan.none ? now - X.plan.made < 300 : X.plan.A > now - 30)) { beep(t); return; }     // (a passed release: no new plan for 1 s - the closing box comes)
    if (X.scan) return;
    const lead = Math.round(4800 / rate), a0 = now + lead, a1 = now + Math.round(X.holdS * 1000 / rate), st = { s: last.s, A: now, cn: w.cn, drips: w.dr.slice() };
    const h = HC(), dmg0 = h ? h.hcDmg0() : 1, dm = !!G.hcxDM, kmax = 60;
    const bounces = (s, nc) => G.blBounces(s, 0, { coinNext: nc, dm, dmg0, kmax });
    const W2 = Math.round(X.winS * 1000 / rate), leadB = Math.round(3000 / rate);
    X.scan = { a0, a1, rows: [], at: a0, st, made: now };
    const slice = () => {
      const S = X.scan; if (!S || X.st !== 'locked') { X.scan = null; return; }
      const b = Math.min(S.a1, S.at + 20); const part = BM.holdScan(S.st, S.at, b, leadB, W2, bounces);
      S.rows.push(...part);
      let c = { s: S.st.s, cn: S.st.cn, drips: S.st.drips }; for (let r = S.st.A; r <= b; r++) c = BM.holdRow(c, r);
      S.st = { s: c.s, A: b + 1, cn: c.cn, drips: c.drips }; S.at = b + 1;
      if (S.at <= S.a1) { setTimeout(slice, 0); return; }
      const best = BM.holdBest(S.rows, 3), pick = best && best.K > 2 ? BM.holdPick(S.rows, best.K, 3) : null;
      X.scan = null; if (!pick) { X.plan = { none: true, made: X.lock.rows[X.lock.rows.length - 1].row }; return; }
      const rowNow = X.lock.rows[X.lock.rows.length - 1].row;
      X.plan = { A: pick.A, K: pick.K, d: pick.d, hi: pick.hi, made: rowNow, from: S.made };
      slog('blMsgPlan', { A: pick.A, K: pick.K, hi: pick.hi, rowNow, holdS: +((pick.A - rowNow) * rate / 1000).toFixed(1), scanned: S.rows.length });
      show(); beep(performance.now());
    };
    setTimeout(slice, 0);
  }
  function worldMsg() { const Hs = X.world || []; if (!Hs.length) return 'working out the coin and drips'; const h = Hs[0];
    return (h.cn == null ? 'coin not seen yet' : 'coin seen') + ', drips seen ' + (BM.DROPS - h.un) + ' of ' + BM.DROPS + (Hs.length > 1 ? ' (' + Hs.length + ' ways)' : ''); }
  // the page time of row r: least squares over the tracked rows' times
  function rowClock() { const pts = X.lock.rows.filter(r => r.t != null).map(r => ({ fm: r.row, t: r.t })); pts.unshift({ fm: 0, t: X.lock.t0 });
    const k = typeof G.hcxFitClock === 'function' ? G.hcxFitClock(pts.slice(-300), RATE()) : null; return k || { t0: X.lock.t0, rate: RATE() }; }
  function releaseT(A) { const c = rowClock(), bias = typeof G.hcPressBias === 'function' ? G.hcPressBias('blmsg') : 0; return c.t0 + (A - 0.5 + (num('off') || 0) - bias) * c.rate; }
  function beep(now) {
    const Pl = X.plan; if (!Pl || Pl.none || Pl.beeped) return; const tP = releaseT(Pl.A); Pl.tPress = tP;
    if (tP - now < 4500 && tP > now) { const p = P(), S0 = G.__hcBeepSeries; if (S0 && S0.tPress > now - 50 && !S0.hold) p.cancelBeeps({ force: true });
      const ok = p.playBeeps(tP); if (ok) { Pl.beeped = true; if (G.__hcBeepSeries) G.__hcBeepSeries.hold = { A: Pl.A, K: Pl.K }; slog('blMsgBeep', { A: Pl.A, K: Pl.K, inMs: Math.round(tP - now) }); } }
  }

  /* ---------- 5. the release and the carry ---------- */
  function released(rel, t) {
    const L = X.lock; X.st = 'released'; const Pl = X.plan, last = L.rows[L.rows.length - 1], w = BM.worldReady(X.world || []);
    const A0 = rel.est ? Math.max(last.row - 3, 0) : rel.A, A1 = rel.est ? last.row : rel.A;
    X.release = { A: rel.A, est: !!rel.est, planned: Pl && !Pl.none ? Pl.A : null, t };
    if (!rel.est && Pl && Pl.A != null && typeof G.hcPressLearn === 'function') { const err = rel.A - Pl.A; G.hcPressLearn(err, 'blmsg'); X.release.err = err; }
    slog('blMsgRelease', { A: rel.A, est: !!rel.est, planned: X.release.planned, err: X.release.err, nd: rel.nd, world: !!w });
    const base = L.rows.filter(r => r.row <= A0).pop() || L.rows[0];     // (the rows A..A+3 still shake 12: they were tracked)
    const wh = (X.wHist || []).filter(h => h.row <= base.row).pop(), wb = wh ? BM.worldReady(wh.W) : w;     // the world as of that row
    carry(A0, A1, base, wb);
    X.msg = (rel.est ? 'Message closed; the release was not seen, so rows ' + A0 + '-' + A1 + ' are all kept' : 'Message released on row ' + rel.A + (X.release.planned != null ? ' (planned ' + X.release.planned + ', ' + (X.release.err > 0 ? '+' : '') + X.release.err + ')' : ''))
      + '. In battle: mash A through the intro text, then stay on Mario\'s menu with the coin in view: 2 shines confirm the seed.';
    show();
  }
  /* the battle's stream place at row B (after the intro text) for each release row A0..A1 and load phase -> the Blooper read's anchor
   * window (bl_charge.js __hcBl.onMessage). last: the last tracked row (its seed before its shake); rows after it are full shakes */
  function carry(A0, A1, last, w) {
    const L = X.lock, n0 = place(L.s0, last.s); if (n0 == null) return;
    const out = [];
    for (let A = A0; A <= A1; A++) {
      let sA = last.s, nA = n0; for (let r = last.row; r < A; r++) { const s2 = BM.adv(BM.shakeBits(sA, 12)[1]); nA += place(sA, s2, 64); sA = s2; }
      for (let ph = 0; ph < 3; ph++) { let Lr = A + BM.LOAD_MIN; while ((Lr - ph) % 3 !== 0) Lr++; const B0 = Lr + BM.TEXT_AT + BM.TEXT_SPAN;
        const st = { s: sA, A, cn: w ? w.cn : A + 1000000, drips: w ? w.dr.slice() : [] }, r = BM.msgRun(st, { L: Lr, speech: BM.fastSpeech(Lr), upto: B0 - 1 });
        const k = place(sA, r.s, 4000); if (k != null) out.push({ A, ph, Lr, B0, n: nA + k }); } }
    if (!out.length) return;
    // every phase at the earliest B0: a later B0 is that many steps on
    const B0 = Math.min(...out.map(o => o.B0)), ns = out.map(o => o.n - (o.B0 - B0)), nMin = Math.min(...ns), nMax = Math.max(...ns);
    const span = nMax - nMin + (w ? 4 : 12 + Math.ceil((B0 - A0) / 24));     // without the world: the coin and the drips between A and B unknown
    const c = rowClock(), o = { seed: L.s0 >>> 0, t0: c.t0, rate: c.rate, F: B0, n: nMin - 1, span, phases: out };
    X.carry = o; slog('blMsgCarry', { A0, A1, B0, nMin, nMax, span, world: !!w, phases: out.map(x => [x.A, x.ph, x.Lr - x.A, x.n]) });
    if (G.__hcBl && typeof G.__hcBl.onMessage === 'function') G.__hcBl.onMessage(o);
  }
  function place(s0, s1, max) { let s = s0 >>> 0, k = 0; const M = max || 200000; while (s !== (s1 >>> 0) && k < M) { s = BM.adv(s); k++; } return s === (s1 >>> 0) ? k : null; }
  function gone(t) { if (X.st === 'locked' && X.lock) { slog('blMsgGone', { rows: X.lock.rows.length }); const last = X.lock.rows[X.lock.rows.length - 1]; released({ A: last.row, est: true }, t); } else if (X.st === 'reading') { X.st = 'off'; X.msg = 'Message: gone before a seed was found (hold it longer: about 1 s is enough).'; } }
  function show() { const h = HC(); if (h && h.hcShow) h.hcShow(); }

  /* ---------- page hooks ---------- */
  const oFrame = G.hcxFrame;
  G.hcxFrame = function (t, present) {
    try { if (X.on && boss() === 'blooper') onFrame(t, sampleGray()); } catch (e) { slog('blMsgError', { msg: String(e && e.message || e).slice(0, 160) }); }
    return oFrame ? oFrame.apply(this, arguments) : undefined;
  };
  const oStatus = G.hcxStatus;
  G.hcxStatus = function () {
    const s = oStatus ? oStatus.apply(this, arguments) : ''; if (boss() !== 'blooper' || !X.on) return s;
    let m;
    if (X.st === 'off' && !X.msg) m = 'Message: not visible. Walk into Blooper and <b>hold his message</b> (do not press A): the page reads its shake.';
    else if (X.st === 'locked') { const Pl = X.plan, last = X.lock.rows[X.lock.rows.length - 1], rate = RATE();
      m = X.msg + ' Tracking row ' + last.row + ' · ' + (X.worldMsg || worldMsg()) + '.';
      if (Pl && !Pl.none) m += ' <b>Hold… release (A) on row ' + Pl.A + ' in ' + Math.max(0, (Pl.A - last.row) * rate / 1000).toFixed(1) + ' s for ' + Pl.K + '+</b> (in battle: mash A through the intro text, then the Power Bounce plan).';
      else if (Pl && Pl.none) m += ' No release plan in the hold budget.'; else if (X.scan) m += ' Planning the release…'; }
    else m = X.msg || ('Message: ' + X.st);
    const parts = s.split('<br>'); return parts[0] + '<br>' + m + (parts.length > 1 ? '<br>' + parts.slice(1).join('<br>') : '');
  };
  if (typeof document !== 'undefined') setTimeout(function wire() {
    const dm = document.getElementById('hc-dm'); if (!dm) return setTimeout(wire, 300);
    if (!document.getElementById('hc-blmsg')) {
      const lab = document.createElement('label'); lab.className = 'f'; lab.style.cssText = 'flex-direction:row;align-items:center;gap:6px';
      lab.innerHTML = '<input type="checkbox" id="hc-blmsg"> Message read (Blooper)'; dm.parentNode.parentNode.insertBefore(lab, dm.parentNode);
      const h = document.createElement('label'); h.className = 'f'; h.innerHTML = 'Hold up to (s)<input id="hc-blmsg-hold" type="number" min="5" max="60" step="1" style="width:4.5em">'; dm.parentNode.parentNode.insertBefore(h, dm.parentNode);
      const w2 = document.createElement('label'); w2.className = 'f'; w2.innerHTML = 'Battle look-ahead (s)<input id="hc-blmsg-win" type="number" min="2" max="60" step="1" style="width:4.5em">'; dm.parentNode.parentNode.insertBefore(w2, dm.parentNode);
      const cb = document.getElementById('hc-blmsg'), hs = document.getElementById('hc-blmsg-hold'), ws = document.getElementById('hc-blmsg-win');
      const v = LS('cfg') || {}; X.on = v.on !== false; X.holdS = v.hold || 20; X.winS = v.win || 10; cb.checked = X.on; hs.value = X.holdS; ws.value = X.winS;
      const save = () => { X.on = cb.checked; X.holdS = Math.max(5, Math.min(60, +hs.value || 20)); X.winS = Math.max(2, Math.min(60, +ws.value || 10)); LS('cfg', { on: X.on, hold: X.holdS, win: X.winS }); if (X.plan) X.plan.stale = true; slog('blMsgCfg', { on: X.on, hold: X.holdS, win: X.winS }); };
      cb.addEventListener('change', () => { save(); if (!X.on) reset(''); }); hs.addEventListener('change', save); ws.addEventListener('change', save);
      setInterval(() => { const b = boss() === 'blooper'; lab.hidden = h.hidden = w2.hidden = !b; }, 500);
    }
    const rs = document.getElementById('hc-reset'); if (rs) rs.addEventListener('click', () => reset('Reset.'));
    const bs = document.getElementById('hc-boss'); if (bs) bs.addEventListener('change', () => reset(''));
  }, 0);
  G.__blMsg = { X, onFrame, onRel, worldStep, reset, followFrom, closing, released, carry, sampleGray, search, plan, releaseT };
})(typeof window !== 'undefined' ? window : globalThis);
