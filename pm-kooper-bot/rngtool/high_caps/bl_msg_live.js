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
    const box = { x: gb.x + R.box.x / 320 * gb.w, y: gb.y + R.box.y / 240 * gb.h, w: R.box.w / 320 * gb.w, h: R.box.h / 240 * gb.h };
    const px = p.sample(box, W, H); return px && px.length >= W * H * 4 ? BM.toGray(px, W * H) : null;
  }
  function changed(a, b) { if (!b) return true; let s = 0, n = 0; for (let i = 0; i < a.length; i += 7) { s += Math.abs(a[i] - b[i]); n++; } return s / n >= 1.0; }
  /* one capture frame: g (gray region) at page time t.
   * v22.1: the frame list starts at the first picture with all 6 characters drawn (each matches the template's, NCC >= 0.85: the
   * printing is over) and that picture is every character's reference; a character fading or cut off by the closing box (its
   * template NCC under 0.6) is not read on that frame (the 17:38:49 clip: a faded ゲ read one pixel off) */
  const FULL = 0.85, GONE_AFTER = 6;
  function onFrame(t, g) {
    if (!g || !TMPL) return;
    if (!changed(g, X.last)) return; X.last = g;
    const det = BM.msgDetect(g, TMPL);
    const idle = X.st === 'off' || X.st === 'gone' || X.st === 'released' || X.st === 'carried';
    if (idle) { X.wBest = Math.max(X.wBest || -1, det.score);
      if (!X.wAt || t - X.wAt > 5000) { if (X.wAt) slog('blMsgWatch', { best: +X.wBest.toFixed(3), st: X.st }); X.wAt = t; X.wBest = -1; } }
    if (idle && det.score < 0.6) return;
    const pr = BM.charPresence(g, TMPL, det);
    if (idle) {
      if (pr.some(x => x < FULL)) return;
      Object.assign(X, { st: 'reading', ref: g, roff: det, seenAt: t, fr: [], tries: new Set(), lock: null, cands: null, world: null, wHist: [], plan: null, scan: null, release: null, down: 0, goneSearch: false });
      slog('blMsgSeen', { score: +det.score.toFixed(3), ox: det.ox, oy: det.oy, pres: pr });
    }
    const any = pr.filter(x => x >= BM.PRESENT).length;
    if (any < 2) { X.down = (X.down || 0) + 1; if (X.down >= GONE_AFTER) gone(t); return; }
    X.down = 0;
    const m = BM.msgMeasure(g, X.ref, det, X.roff);
    pr.forEach((q, k) => { if (q < BM.PRESENT) { m.rel[2 * k] = null; m.rel[2 * k + 1] = null; } });
    onRel(t, m.rel, pr);
  }
  /* one game frame's measured shifts (12: c0x, c0y, ... in game px against the first full picture, null = not read) - the
   * image-free entry (tests feed it directly) */
  function onRel(t, rel, pr) {
    if (X.st === 'gone' || X.st === 'released' || X.st === 'carried') return;     // (onFrame starts a new read on a new full picture)
    if (X.st === 'off') Object.assign(X, { st: 'reading', seenAt: t, fr: [], tries: new Set(), lock: null, cands: null, world: null, wHist: [], plan: null, scan: null, release: null, down: 0, goneSearch: false });
    X.fr.push({ t, rel, pr });
    if (X.st === 'reading') { if (X.cands) narrow(); else tryLock(); } else if (X.st === 'locked') track(t, X.fr.length - 1);
  }
  /* a frame's 12 bits fit the stream: 10+ bits read and no miss (12 read: one miss allowed) - with fewer bits a gap up to 48 draws
   * would fit by chance */
  const fits = (tn, nk) => nk >= 10 && tn.miss <= (nk >= 12 ? 1 : 0);
  const bitsFor = (refG, rel) => rel.map((v, i) => (v == null || refG[i] == null ? null : (refG[i] + v === 0 || refG[i] + v === 1 ? refG[i] + v : null)));
  /* the frames j0 .. j0 + J - 1 as a search window: shifts against frame j0, 12 draws each, no other draw between */
  function windowFr(j0, J) {
    const out = []; const r0 = X.fr[j0].rel;
    for (let j = j0; j < j0 + J && j < X.fr.length; j++) out.push({ n: 12, c0: 0, e: 0, rel: X.fr[j].rel.map((v, i) => { if (v == null || r0[i] == null) return null; const d = v - r0[i]; return Math.abs(d) > 1 ? null : d; }) });
    return out;
  }
  const CREF0 = [0, 0, 0, 0, 0, 0];

  /* ---------- 3. the search ---------- */
  /* held: 4 consecutive frames with enough information -> one search; a coin / drip draw inside the window fits nothing: the next
   * window. Box gone before a lock (no hold: A pressed or B held at once): every frame read, as 12-draw rows (the release row and
   * the 3 after it still shake 12), fewer frames if that fits nothing; several seeds left -> all carried to the battle */
  function tryLock() {
    const n = X.fr.length; if (n < 4 || X.searching) return;
    for (let j0 = n - 4; j0 >= Math.max(0, n - 8); j0--) {
      if (X.tries.has(j0)) continue;
      const fr = windowFr(j0, 4), cons = BM.relCons(fr, CREF0);
      if (cons.info < 36 || cons.abs.length < 4) continue;
      X.tries.add(j0); runSearch(fr, cons, j0, 'held');
      return;
    }
    X.msg = 'Message: reading the shake (' + n + ' frames)…';
  }
  function goneSearch(J) {
    if (X.searching || !X.fr.length) return; J = Math.min(J || X.fr.length, X.fr.length);
    const fr = windowFr(0, J), cons = BM.relCons(fr, CREF0);
    if (cons.abs.length + cons.pairs.length < 8) { X.st = 'gone'; X.msg = 'Message: closed after ' + X.fr.length + ' frames, too little shake read for a seed (hold it a moment: 4 frames are enough).'; slog('blMsgShort', { frames: X.fr.length, info: cons.info }); show(); return; }
    X.goneSearch = J; runSearch(fr, cons, 0, 'gone');
  }
  function runSearch(fr, cons, j0, why) {
    X.searching = true; const t1 = performance.now(), info = cons.info;
    X.msg = 'Message: searching the seed (' + fr.length + ' frames, ~' + info + ' bits)…'; show();
    search(cons).then(hits => {
      X.searching = false;
      const ok = hits.filter(s0 => BM.relCheck(s0, fr, CREF0).miss === 0);
      // every seed that fits: its bits at frame j0 give each axis's bit on the reference picture (frame 0)
      const cands = []; for (const s0 of ok) { const r = BM.relCheck(s0, fr, CREF0), rel0 = X.fr[j0].rel, refG = r.refBits.map((b, i) => (b == null || rel0[i] == null ? null : b - rel0[i]));
        // the box gone: the window is every frame read (closing frames have too few bits to follow one by one): its own rows
        if (why === 'gone') { cands.push({ s0, j0, refG, miss: 0, rows: r.seeds.map((sd, k) => ({ j: j0 + k, row: k, s: sd, ext: 0, t: X.fr[j0 + k].t })) }); continue; }
        const f = followFrom(s0, j0, refG); if (f && f.miss <= 1) cands.push(Object.assign(f, { refG })); }
      slog('blMsgSearch', { why, j0, frames: fr.length, info, abs: cons.abs.length, pairs: cons.pairs.length, hits: hits.length, fit: cands.length, ms: Math.round(performance.now() - t1), seen: X.fr.length });
      if (why === 'gone') {
        if (!cands.length) { if (X.goneSearch > 3) return goneSearch(X.goneSearch - 1); X.st = 'gone'; X.msg = 'Message: no seed fits the frames read.'; show(); return; }
        if (cands.length > 64) { X.st = 'gone'; X.msg = 'Message: ' + cands.length + ' seeds fit (too few frames): not carried.'; show(); return; }
        X.cands = cands; releasedMulti(); return;
      }
      if (X.st !== 'reading') return;
      if (cands.length === 1) lockOn(cands[0], j0);
      else if (cands.length) { X.cands = cands; X.msg = 'Message: ' + cands.length + ' seeds fit: the next frames pick one.'; narrow(); }
      else { X.msg = 'Message: no seed fit these 4 frames (a coin or drip draw between them?): trying the next ones.'; tryLock(); }
    });
  }
  // several seeds while the box is still up: each followed over the new frames, the misfits dropped
  function narrow() {
    const C = X.cands; if (!C || X.searching) return;
    const keep = []; for (const c of C) { const f = followFrom(c.s0, c.j0, c.refG); if (f && f.miss <= 1) keep.push(Object.assign(f, { refG: c.refG })); }
    X.cands = keep;
    if (keep.length === 1) { X.cands = null; lockOn(keep[0], keep[0].j0); }
    else if (!keep.length) { X.cands = null; X.msg = 'Message: the seeds left fit no new frame: reading again.'; tryLock(); }
  }
  /* a seed s0 before frame j0's shake, followed over every frame seen since -> { s0, j0, rows, miss } */
  function followFrom(s0, j0, refG) {
    let s = s0 >>> 0, miss = 0, row = 0; const rows = [{ j: j0, row: 0, s, ext: 0, t: X.fr[j0].t }];
    { const [b] = BM.shakeBits(s, 12); bitsFor(refG, X.fr[j0].rel).forEach((x, i) => { if (x != null && x !== b[i]) miss++; }); }
    for (let j = j0 + 1; j < X.fr.length; j++) {
      const bits = bitsFor(refG, X.fr[j].rel), nk = bits.filter(x => x != null).length; if (nk < 6) continue;
      const se = BM.shakeBits(s, 12)[1], tn = BM.trackNext(se, bits, 1);
      if (!fits(tn, nk)) return { s0, j0, rows, miss: miss + tn.miss + 2, bad: j };
      const adv = 1 + Math.floor(tn.extra / 13), ext = tn.extra % 13; row += adv; s = tn.s; miss += tn.miss; rows.push({ j, row, s, ext, skip: adv - 1, t: X.fr[j].t });
    }
    return { s0, j0, rows, miss };
  }
  function stopWorkers() { X.workers.forEach(w => { try { w.terminate(); } catch (e) {} }); X.workers = []; }
  const WSRC = 'let K=null;function inst(b64){const b=atob(b64),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);K=new WebAssembly.Instance(new WebAssembly.Module(u),{}).exports;}'
    + 'self.onmessage=e=>{const d=e.data;if(!K)inst(d.wasm);const M=new Uint32Array(K.memory.buffer),n=d.A.length,np=d.P1A.length;'
    + 'const put=(p,a)=>{const o=p/4;for(let i=0;i<a.length;i++)M[o+i]=a[i]>>>0;};put(K.ptrA(),d.A);put(K.ptrC(),d.C);put(K.ptrB(),d.B);put(K.ptrP1A(),d.P1A);put(K.ptrP1C(),d.P1C);put(K.ptrP2A(),d.P2A);put(K.ptrP2C(),d.P2C);'
    + 'const o=K.ptrOut()/4,hits=[];let lo=d.lo,left=d.count;'
    + 'while(left>0){const k=Math.min(left,1<<24),m=n>=4?K.scan(lo>>>0,k,n,np,1024):K.scanp(lo>>>0,k,n,np,1024);for(let i=0;i<m;i++)hits.push(M[o+i]>>>0);lo+=k;left-=k;}self.postMessage(hits);};';
  /* all 2^32 seeds over N workers (WebAssembly; without it, BLMSG.relSearch in this thread, slower) -> hits (unchecked) */
  function search(cons) {
    const A = cons.abs.map(x => x.a >>> 0), C = cons.abs.map(x => x.c >>> 0), B = cons.abs.map(x => x.b);
    const P1A = cons.pairs.map(x => x.a1 >>> 0), P1C = cons.pairs.map(x => x.c1 >>> 0), P2A = cons.pairs.map(x => x.a2 >>> 0), P2C = cons.pairs.map(x => x.c2 >>> 0);
    if (!G.BLMSG_WASM || typeof Worker === 'undefined' || typeof Blob === 'undefined') return Promise.resolve(BM.relSearch(cons, 0, 4294967296, 1024));
    const n = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 1)), span = Math.ceil(4294967296 / n);
    const url = URL.createObjectURL(new Blob([WSRC], { type: 'text/javascript' }));
    stopWorkers();
    return new Promise(res => { const out = []; let left = n;
      const fin = () => { if (--left === 0) { stopWorkers(); URL.revokeObjectURL(url); res(out); } };
      for (let i = 0; i < n; i++) { const w = new Worker(url); X.workers.push(w); w.onmessage = e => { out.push(...e.data); fin(); }; w.onerror = () => fin();
        const lo = i * span, count = Math.min(span, 4294967296 - lo); w.postMessage({ wasm: G.BLMSG_WASM, A, C, B, P1A, P1C, P2A, P2C, lo, count }); } });
  }

  /* ---------- 4. tracking, the world, the plan ---------- */
  function lockOn(r, j0) {
    X.st = 'locked'; X.lock = { s0: r.s0, j0, rows: r.rows, t0: X.fr[j0].t, refG: r.refG };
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
    const L = X.lock, last = L.rows[L.rows.length - 1], bits = bitsFor(L.refG, X.fr[j].rel), nk = bits.filter(x => x != null).length;
    if (nk < 6) return;     // an unreadable picture (the box fading or covered): no row
    if (bits[0] == null && bits[1] == null) { const rel = closing(last, bits); if (rel) { released(rel, t); return; } }     // ゲ not drawn: the closing box
    const se = BM.shakeBits(last.s, 12)[1], tn = BM.trackNext(se, bits, 1);
    if (fits(tn, nk)) {
      const adv = 1 + Math.floor(tn.extra / 13), ext = tn.extra % 13, row = { j, row: last.row + adv, s: tn.s, ext, skip: adv - 1, t };
      L.rows.push(row); worldStep(last, row); L.fails = 0; plan(t); return;
    }
    const rel = closing(last, bits);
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
        if (n >= 6 && miss === 0) { const row = last.row + 1 + k; return { row, A: row - back, nd }; }
      }
      s = BM.shakeBits(BM.adv(s), 12)[1];
    }
    return null;
  }
  // the hold plan: once the world (coin + 4 drips) is known; scanned in slices so the capture keeps running
  function plan(t) {
    const L = X.lock, last = L.rows[L.rows.length - 1], w = BM.worldReady(X.world || []);
    X.worldMsg = w ? 'coin and drips known' : worldMsg();
    if (G.BLPLAN && G.BLPLAN.noHold && G.BLPLAN.noHold()) { X.plan = null; return; }     // v24: the Blooper plan does not hold the message (bl_plan.js)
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
   * window (bl_charge.js __hcBl.onMessage). base: a tracked row at or before A0 (its seed before its shake); later rows full shakes */
  function carryOne(s0, base, A0, A1, w) {
    const n0 = place(s0, base.s); if (n0 == null) return null;
    const out = [];
    for (let A = A0; A <= A1; A++) {
      let sA = base.s, nA = n0; for (let r = base.row; r < A; r++) { const s2 = BM.adv(BM.shakeBits(sA, 12)[1]); nA += place(sA, s2, 64); sA = s2; }
      for (let ph = 0; ph < 3; ph++) { let Lr = A + BM.LOAD_MIN; while ((Lr - ph) % 3 !== 0) Lr++; const B0 = Lr + BM.TEXT_AT + BM.TEXT_SPAN;
        const st = { s: sA, A, cn: w ? w.cn : A + 1000000, drips: w ? w.dr.slice() : [] }, r = BM.msgRun(st, { L: Lr, speech: BM.fastSpeech(Lr), upto: B0 - 1 });
        const k = place(sA, r.s, 4000); if (k != null) out.push({ A, ph, Lr, B0, n: nA + k }); } }
    if (!out.length) return null;
    // every phase at the earliest B0: a later B0 is that many steps on
    const B0 = Math.min(...out.map(o => o.B0)), ns = out.map(o => o.n - (o.B0 - B0)), nMin = Math.min(...ns), nMax = Math.max(...ns);
    const span = nMax - nMin + (w ? 4 : 12 + Math.ceil((B0 - A0) / 24));     // without the world: the coin and the drips between A and B unknown
    return { seed: s0 >>> 0, F: B0, n: nMin - 1, span, phases: out };
  }
  function carry(A0, A1, last, w) {
    const L = X.lock, c = rowClock(), o = carryOne(L.s0, last, A0, A1, w); if (!o) return;
    Object.assign(o, { t0: c.t0, rate: c.rate }); X.carry = o;
    slog('blMsgCarry', { A0, A1, B0: o.F, n: o.n, span: o.span, world: !!w, phases: o.phases.map(x => [x.A, x.ph, x.Lr - x.A, x.n]) });
    if (G.__hcBl && typeof G.__hcBl.onMessage === 'function') G.__hcBl.onMessage(o);
  }
  /* v22.1: the box closed before one seed was left (no hold): every seed that fits is carried; its rows from the first full picture
   * are its own rows 0..; the release row is one of the last 4 read (rows A..A+3 still shake 12) */
  function releasedMulti() {
    const C = X.cands; X.cands = null; X.st = 'carried'; const t0 = X.fr[0].t, rate = RATE(), multi = [];
    for (const c of C) { const last = c.rows[c.rows.length - 1], base = c.rows[0]; const o = carryOne(c.s0, base, Math.max(0, last.row - 3), last.row, null); if (o) multi.push(Object.assign(o, { t0: t0 - c.rows[0].row * rate, rate })); }
    X.carry = { multi };
    slog('blMsgCarry', { multi: multi.length, seeds: multi.slice(0, 8).map(o => hex(o.seed)), B0: multi.length ? multi[0].F : null, span: multi.length ? multi[0].span : null, frames: X.fr.length });
    X.msg = 'Message read without a hold: ' + (multi.length === 1 ? 'seed ' + hex(multi[0].seed) : multi.length + ' seeds fit') + ', carried to the battle: the first coin shines on Mario\'s menu pick the place.';
    if (multi.length && G.__hcBl && typeof G.__hcBl.onMessage === 'function') G.__hcBl.onMessage(multi.length === 1 ? Object.assign({}, multi[0]) : { multi, t0, rate, seed: multi[0].seed, F: multi[0].F, n: multi[0].n, span: multi[0].span });
    show();
  }
  function place(s0, s1, max) { let s = s0 >>> 0, k = 0; const M = max || 200000; while (s !== (s1 >>> 0) && k < M) { s = BM.adv(s); k++; } return s === (s1 >>> 0) ? k : null; }
  function gone(t) {
    if (X.st === 'locked' && X.lock) { slog('blMsgGone', { rows: X.lock.rows.length }); const last = X.lock.rows[X.lock.rows.length - 1]; released({ A: last.row, est: true }, t); return; }
    if (X.st !== 'reading' || X.goneSearch) return;
    slog('blMsgGone', { frames: X.fr.length, cands: X.cands ? X.cands.length : null, searching: X.searching });
    if (X.cands && X.cands.length) { stopWorkers(); X.searching = false; releasedMulti(); return; }
    stopWorkers(); X.searching = false; X.st = 'reading'; goneSearch();
  }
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
    const noHold = !!(G.BLPLAN && G.BLPLAN.noHold && G.BLPLAN.noHold());     // v24: the Blooper plan (bl_plan.js) releases at once
    if (noHold && (X.st === 'off' || X.st === 'reading' || X.st === 'locked')) m = 'Message: <b>press A at once</b> (Blooper plan: holding costs more than it saves). ' + (X.st === 'off' ? '' : X.msg);
    else if (X.st === 'off' && !X.msg) m = 'Message: not visible. Walk into Blooper and <b>hold his message</b> (do not press A): the page reads its shake.';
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
      slog('blMsgCfg', { on: X.on, hold: X.holdS, win: X.winS, why: 'load', tmpl: !!TMPL, wasm: !!G.BLMSG_WASM });
      const save = () => { X.on = cb.checked; X.holdS = Math.max(5, Math.min(60, +hs.value || 20)); X.winS = Math.max(2, Math.min(60, +ws.value || 10)); LS('cfg', { on: X.on, hold: X.holdS, win: X.winS }); if (X.plan) X.plan.stale = true; slog('blMsgCfg', { on: X.on, hold: X.holdS, win: X.winS }); };
      cb.addEventListener('change', () => { save(); if (!X.on) reset(''); }); hs.addEventListener('change', save); ws.addEventListener('change', save);
      setInterval(() => { const b = boss() === 'blooper'; lab.hidden = h.hidden = w2.hidden = !b; }, 500);
    }
    const rs = document.getElementById('hc-reset'); if (rs) rs.addEventListener('click', () => reset('Reset.'));
    const bs = document.getElementById('hc-boss'); if (bs) bs.addEventListener('change', () => reset(''));
  }, 0);
  G.__blMsg = { X, onFrame, onRel, worldStep, reset, followFrom, closing, released, carry, sampleGray, search, plan, releaseT };
})(typeof window !== 'undefined' ? window : globalThis);
