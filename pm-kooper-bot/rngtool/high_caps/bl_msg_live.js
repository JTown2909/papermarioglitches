/* High Caps v22 (v25: the rolling hold scan, Target cap, holds up to 600 s - see plan()): Blooper's intro message live (page glue for bl_msg.js). Loaded after bl_charge.js and hc_count.js.
 * Every capture frame (hcxFrame) while Blooper is picked:
 *  1. sample the message's text region (game x 44..252, y 14..68) at 3 samples a game px; a new game frame when the picture changed
 *     (the capture shows each game frame twice at 60 fps); the message is up when the region matches the stored template (NCC >= 0.6)
 *  2. the 6 characters' 1-pixel shake against the first full frame (BLMSG.msgMeasure) -> each frame's 12 bits (shiftsToBits)
 *  3. seed search over all 2^32 (workers, WebAssembly kernel shared/shake_kernel; JS fallback) on 4 consecutive frames with >= 40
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
    lock: null, world: null, plan: null, scan: null, roll: null, release: null, holdS: 120, winS: 10, target: 21 };
  function boss() { const h = HC(); return h ? h.hcBoss() : ''; }
  function reset(why) { stopWorkers(); Object.assign(X, { st: 'off', msg: why || '', last: null, ref: null, roff: null, seenAt: null, fr: [], tries: new Set(), searching: false, lock: null, world: null, plan: null, scan: null, roll: null, best: null, rollMore: false, release: null }); }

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
      Object.assign(X, { st: 'reading', ref: g, roff: det, seenAt: t, fr: [], tries: new Set(), lock: null, cands: null, world: null, wHist: [], plan: null, scan: null, roll: null, best: null, rollMore: false, release: null, down: 0, goneSearch: false });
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
    if (X.st === 'off') Object.assign(X, { st: 'reading', seenAt: t, fr: [], tries: new Set(), lock: null, cands: null, world: null, wHist: [], plan: null, scan: null, roll: null, best: null, rollMore: false, release: null, down: 0, goneSearch: false });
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
  /* all 2^32 seeds over the workers (WebAssembly; shared/shake_search.js since ChargeTime v275, the same search as ChargeTime's shaking-line
   * reader; without it, BLMSG.relSearch in this thread, slower) -> hits (unchecked) */
  function search(cons) {
    const R = G.BLMSG_WASM && G.SHKSEARCH ? G.SHKSEARCH.run(G.BLMSG_WASM, cons, {}) : null;
    if (!R) return Promise.resolve(BM.relSearch(cons, 0, 4294967296, 1024));
    stopWorkers(); X.workers = [{ terminate: R.stop }];
    return R.done.then(h => { if (h == null) return new Promise(() => {}); X.workers = []; return h; });     // (stopped: never settles, as before)
  }

  /* ---------- 4. tracking, the world, the plan ---------- */
  function lockOn(r, j0) {
    X.st = 'locked'; X.lock = { s0: r.s0, j0, rows: r.rows, t0: X.fr[j0].t, refG: r.refG };
    X.world = BM.worldNew(); X.wFrom = r.rows[0].row; X.wReadyLog = false;
    for (let k = 0; k + 1 < r.rows.length; k++) worldStep(r.rows[k], r.rows[k + 1]);
    X.msg = 'Message: seed found ' + hex(r.s0) + ' (frame ' + j0 + ', ' + X.fr.length + ' frames read).';
    slog('blMsgLock', { seed: hex(r.s0), j0, frames: X.fr.length, rows: r.rows[r.rows.length - 1].row, ms: Math.round(performance.now() - X.seenAt) });
    show();
  }
  const hex = s => (s >>> 0).toString(16).padStart(8, '0');
  /* the extra draws after row a's shake up to row b's (b.ext, over b.row - a.row rows: a skipped picture hides rows) -> the world's
   * hypotheses, every way the extras can split over those rows (each row: its shake, then its extras, then the step) */
  function worldStep(a, b) {
    if (!X.world) return; const R = b.row - a.row, e = b.ext, n0 = X.world.length; if (R < 1 || R > 4) { X.world = BM.worldNew(); X.wFrom = b.row; slog('blMsgWorldReset', { row: a.row, rows: R, why: 'gap' }); return; }
    const splits = []; const rec = (k, left, acc) => { if (k === R - 1) { splits.push(acc.concat([left])); return; } for (let x = 0; x <= left; x++) rec(k + 1, left - x, acc.concat([x])); }; rec(0, e, []);
    let out = [];
    for (const sp of splits) { let Hs = X.world, s = BM.shakeBits(a.s, 12)[1];
      for (let k = 0; k < R && Hs.length; k++) { Hs = BM.worldRow(Hs, a.row + k, sp[k], s); for (let i = 0; i < sp[k] + 1; i++) s = BM.adv(s); if (k + 1 < R) s = BM.shakeBits(s, 12)[1]; }
      out = out.concat(Hs); }
    const seen = new Set(); X.world = out.filter(h => { const k = h.cn + '|' + h.dr.join(',') + '|' + h.un; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 64);
    if (!X.world.length) { X.world = BM.worldNew(); X.wFrom = b.row; slog('blMsgWorldReset', { row: a.row, ext: e, rows: R, had: n0 }); }
    /* v27 (12-13 09:10 console, Bombette, a 34 s hold: "drips seen 3 of 4" for 860 rows, so no plan ever): a drop draws again
     * RandInt(200) + 122 <= 321 rows after its last draw, so a drop not seen in the 322+ rows since the world started is not
     * running (that console hold had 3): counted as none (logged once); one that does show up later breaks the world, which then
     * starts over (blMsgWorldReset) */
    if (X.wFrom != null && b.row - X.wFrom > BM.DRIP_K + 200 && X.world.some(h => h.un > 0)) {
      const un = X.world[0].un; X.world = X.world.map(h => Object.assign({}, h, { un: 0, off: (h.off || 0) + h.un }));
      const seen2 = new Set(); X.world = X.world.filter(h => { const k = h.cn + '|' + h.dr.join(','); if (seen2.has(k)) return false; seen2.add(k); return true; });
      slog('blMsgDripsOff', { row: b.row, from: X.wFrom, off: un, ways: X.world.length }); }
    if (!X.wReadyLog && BM.worldReady(X.world)) { X.wReadyLog = true; const w = BM.worldReady(X.world); slog('blMsgWorld', { row: b.row, from: X.wFrom, cn: w.cn, drips: w.dr, off: w.off || 0 }); }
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
  /* the hold plan (v25: a rolling scan). Once the world (coin + 4 drips) is known every release row from now + 4.8 s on is scanned ONCE,
   * ahead of now, in setTimeout slices of <= 10 ms (BM.rollStep: ~1-2 ms a row with a 10 s look-ahead; a held second is 30 rows, so the
   * scan runs ~15x faster than the hold and then ~5% of one core), never blocking the capture. Scanned to the hold limit ("Hold up to",
   * from the message's first picture; 0 = no limit: 120 s ahead of now). The pick, every tracked row: the earliest release whose cap
   * reaches the Target cap on all 3 load phases; none before the limit -> the best found (once scanned to the limit). The world is
   * checked every row (the roll's own walk must give the tracked row's seed; else it is rebuilt). */
  const LEAD_FARM_S = 9, LEAD_S = 3, AHEAD_S = 120, SLICE_MS = 10, SLICE_GAP = 15, INLINE_MS = 3, OVER_S = 30;
  const farm = () => !!(G.BLPLAN && typeof G.BLPLAN.farm === 'function' && G.BLPLAN.farm());
  const lastRow = () => X.lock.rows[X.lock.rows.length - 1];
  function limS() { return X.holdS > 0 ? X.holdS : (X.target > 0 ? Infinity : 600); }
  function limRow(c) { const L = limS(); return isFinite(L) ? Math.floor((X.seenAt + L * 1000 - c.t0) / c.rate) : Infinity; }
  function rollWalk(R, last) {     // the roll's world, walked to the tracked row: its seed must be the tracked one
    const k = R.walk; if (last.row < k.row) return true; let c = { s: k.s, cn: k.cn, drips: k.drips };
    for (let r = k.row; r < last.row; r++) c = BM.holdRow(c, r); R.walk = { row: last.row, s: c.s, cn: c.cn, drips: c.drips };
    return (c.s >>> 0) === (last.s >>> 0);
  }
  function plan(t) {
    const L = X.lock, last = lastRow(), w = BM.worldReady(X.world || []);
    X.worldMsg = w ? 'coin and drips known' : worldMsg();
    if (G.BLPLAN && G.BLPLAN.noHold && G.BLPLAN.noHold()) { X.plan = null; X.roll = null; X.scan = null; return; }     // v24: the Blooper plan (fastest kill) does not hold the message (bl_plan.js)
    if (!w || !L) return;
    const now = last.row, rate = RATE(), leadB = Math.round((farm() ? LEAD_FARM_S : LEAD_S) * 1000 / rate), W2 = Math.round(X.winS * 1000 / rate);
    let R = X.roll;
    const dk = dmgKey();     // v31 (14:56 console: Ultra Boots clicked after the hold plan was made on Normal Boots' first hit and rhythm): a Boots / first-hit change scans again
    if (R && (R.lead !== leadB || R.W !== W2 || R.dk !== dk || !rollWalk(R, last))) { slog('blMsgRollReset', { row: now, scanned: R.n, why: R.lead !== leadB || R.W !== W2 ? 'cfg' : R.dk !== dk ? 'boots ' + R.dk + ' -> ' + dk : 'world' }); R = X.roll = null; X.scan = null; if (X.plan && !X.plan.beeped) X.plan = null; }
    if (!R) { R = X.roll = BM.rollNew({ s: last.s, A: now, cn: w.cn, drips: w.dr.slice() }, now + Math.round(4800 / rate), leadB, W2);
      Object.assign(R, { walk: { row: now, s: last.s, cn: w.cn, drips: w.dr.slice() }, made: now, cpu: 0, t0: performance.now(), dk });
      slog('blMsgRoll', { row: now, a0: R.a0, lead: leadB, W: W2, farm: farm(), target: X.target, holdS: X.holdS }); }
    pick(t);
    /* v28 (12-13 09:40 console: the tab was in the background while the message was held, its timers ran ~once a second, the scan fell
     * behind the 20 s limit and no plan ever came): a few ms of scan on every tracked row too, so it keeps up without timers */
    if (X.rollMore) { scanStep(INLINE_MS); if (X.roll === R) pick(t); }
    if (!X.scan && X.rollMore) { X.scan = R; setTimeout(slice, 0); }
  }
  const dmg0Now = () => { const h = HC(); return h ? h.hcDmg0() : 1; }, bootsNow = () => (typeof G.hcBoots === 'function' ? G.hcBoots() : 'normal');
  const dmgKey = () => bootsNow() + ':' + dmg0Now() + ':' + (G.hcxDM ? 'dm' : '');
  function pick(t) {
    const R = X.roll; if (!R || !X.lock) return; const now = lastRow().row, rate = RATE(), c = rowClock();
    const lo = now + Math.round(4800 / rate), limRaw = limRow(c), T = X.target || 0;
    /* v28: the hold limit passed with no plan (or its plan passed): keep offering the best ahead, a window of 30 s at a time from the
     * soonest reachable release (the target's earliest release in it, or its best once scanned) - never nothing */
    const over = isFinite(limRaw) && limRaw < lo;
    if (!over) X.overFrom = null; else if (X.overFrom == null || X.overFrom + Math.round(OVER_S * 1000 / rate) < lo + 30 || (X.plan && X.plan.none)) { X.overFrom = lo; if (X.plan && X.plan.none) X.plan = null; slog('blMsgOver', { row: now, from: lo, limS: limS() }); }
    const lim = over ? X.overFrom + Math.round(OVER_S * 1000 / rate) : limRaw, hz = isFinite(lim) ? lim : now + Math.round(AHEAD_S * 1000 / rate);
    X.over = over;
    BM.rollPrune(R, now - 60);
    const pk = BM.rollPick(R, lo, lim, T), done = R.at > lim;
    X.best = pk.best; X.rollHit = !!pk.hit; X.rollHz = hz; X.rollLim = lim; X.rollMore = !pk.hit && R.at <= hz;
    const Pl = X.plan;
    if (Pl && !Pl.none && !Pl.stale && Pl.A > now - 30) { beep(t); return; }     // (a passed release: no new plan for 1 s - the closing box comes)
    const ch = pk.hit || (done ? pk.best : null);
    if (ch && ch.K > 2) { X.plan = { A: ch.A, K: ch.K, d: ch.d, hi: ch.hi, made: now, from: R.made, target: T, hit: !!pk.hit, over, dmg0: dmg0Now(), boots: bootsNow() };
      slog('blMsgPlan', { A: ch.A, K: ch.K, hi: ch.hi, rowNow: now, target: T, hit: !!pk.hit, over, holdS: +((ch.A - now) * rate / 1000).toFixed(1), scanned: R.n, cpuMs: Math.round(R.cpu), sliceMaxMs: Math.round(R.maxSlice || 0) });     // v38: cpuMs is the scan's total over the hold, in <= 10 ms slices; sliceMaxMs the longest
      show(); beep(performance.now()); }
    else X.plan = done ? { none: true, made: now } : null;
  }
  function slice() { try { slice1(); } catch (e) { X.scan = null; slog('blMsgError', { where: 'slice', msg: String(e && e.message || e).slice(0, 160) }); } }
  function slice1() {
    const R = X.roll; if (!R || X.st !== 'locked') { X.scan = null; return; }
    scanStep(SLICE_MS);
    if (X.roll !== R) { X.scan = null; return; }
    pick(performance.now()); show();
    if (X.rollMore) setTimeout(slice, SLICE_GAP); else X.scan = null;
  }
  function scanStep(budget) {
    const R = X.roll; if (!R || X.st !== 'locked') return;
    const t1 = performance.now(), h = HC(), dmg0 = h ? h.hcDmg0() : 1, dm = !!G.hcxDM, T = X.target || 0, lo = lastRow().row + Math.round(4800 / RATE());
    const bounces = (s, nc) => G.blBounces(s, 0, { coinNext: nc, dm, dmg0, kmax: 60 });
    if (R.at < lo) { const n = BM.rollSkip(R, lo); if (n > 30) slog('blMsgRollSkip', { rows: n, at: R.at }); }     // v27: behind the hold: skip what is out of reach
    while (R.at <= X.rollHz && performance.now() - t1 < budget) { const out = BM.rollStep(R, 2, bounces); if (T > 0 && out.some(o => o.K >= T && o.A >= lo)) break; }
    { const dt = performance.now() - t1; R.cpu += dt; R.maxSlice = Math.max(R.maxSlice || 0, dt); }
  }
  /* the live line while holding: the plan, or the best so far, and the odds of the target */
  function holdLine() {
    if (!X.lock || X.st !== 'locked') return null;
    if (!X.roll && !BM.worldReady(X.world || []) && !(G.BLPLAN && G.BLPLAN.noHold && G.BLPLAN.noHold())) return { l1: 'Holding — working out the coin and drips (the plan needs them)', l2: worldMsg() };
    const last = lastRow(), rate = RATE(), T = X.target || 0, Pl = X.plan, R = X.roll, b = X.best;
    const sIn = A => Math.max(0, (A - last.row) * rate / 1000).toFixed(1), heldS = Math.max(0, (performance.now() - X.seenAt) / 1000);
    const lim = limS(), scanS = R ? Math.max(0, (R.at - last.row) * rate / 1000) : 0;
    let l1, l2;
    const ov = X.over ? 'Hold limit (' + lim + ' s) passed — ' : '';
    if (Pl && !Pl.none) { l1 = ov + 'Hold… release (B or A) in ' + sIn(Pl.A) + ' s for ' + Pl.K + ' or more' + (T ? (Pl.hit ? ' (target ' + T + ' reached)' : Pl.over ? ' (the best in the next ' + OVER_S + ' s)' : ' (no ' + T + ' or more before the limit: the best found)') : Pl.over ? ' (the best in the next ' + OVER_S + ' s)' : ''); }
    else if (X.over && b) l1 = ov + 'best ahead ' + b.K + ' at release in ' + sIn(b.A) + ' s' + (T ? ' (target ' + T + ')' : '');
    else if (b) l1 = 'Holding — best so far ' + b.K + ' at release in ' + sIn(b.A) + ' s' + (T ? ' (target ' + T + ')' : '');
    else l1 = R ? 'Holding — scanning the releases…' + (T ? ' (target ' + T + ')' : '') : null;
    if (R) l2 = 'held ' + heldS.toFixed(0) + ' s' + (isFinite(lim) ? ' of ' + lim + ' s' : ' (no limit)') + ' · scanned ' + scanS.toFixed(0) + ' s ahead (' + R.n + ' releases)';
    return { l1, l2 };
  }
  function oddsLine(T) { const o = T > 0 ? BM.capOdds(T) : null; if (!o) return '';
    const f = s => (s < 90 ? Math.round(s) + ' s' : s < 5400 ? Math.round(s / 60) + ' min' : (s / 3600).toFixed(1) + ' h');
    return T + ' or more is 1 in ' + o.n.toLocaleString('en-US') + ' frames (README table): about ' + f(o.holdS) + ' of hold for one (median, held ~390 draws/s; all 3 load phases need it: longer) vs ' + f(o.battleS) + ' waiting in battle.'; }
  function worldMsg() { const Hs = X.world || []; if (!Hs.length) return 'working out the coin and drips'; const h = Hs[0];
    const last = X.lock && X.lock.rows.length ? X.lock.rows[X.lock.rows.length - 1].row : null, left = last != null && X.wFrom != null ? Math.max(0, BM.DRIP_K + 201 - (last - X.wFrom)) : null;
    return (h.cn == null ? 'coin not seen yet' : 'coin seen') + ', drips seen ' + (BM.DROPS - h.un - (h.off || 0)) + ' of ' + BM.DROPS + (h.off ? ' (' + h.off + ' not running)' : '') + (Hs.length > 1 ? ' (' + Hs.length + ' ways)' : '')
      + (h.un && left != null ? ' - a drip not seen in ' + Math.round(left / 30) + ' s more counts as not running' : ''); }
  // the page time of row r: least squares over the tracked rows' times
  function rowClock() { const pts = X.lock.rows.filter(r => r.t != null).map(r => ({ fm: r.row, t: r.t })); pts.unshift({ fm: 0, t: X.lock.t0 });
    const k = typeof G.hcxFitClock === 'function' ? G.hcxFitClock(pts.slice(-300), RATE()) : null; return k || { t0: X.lock.t0, rate: RATE() }; }
  /* v31: the release's own offset ('blrel', hc_ext.js): the mean of the runner's last releases against the beep (rows, + = late) */
  const relBias = () => (typeof G.hcPressBias === 'function' ? G.hcPressBias('blrel') : 0);
  function releaseT(A, bias) { const c = rowClock(); if (bias == null) bias = relBias(); return c.t0 + (A - 0.5 + (num('off') || 0) - bias) * c.rate; }
  function beep(now) {
    const Pl = X.plan; if (!Pl || Pl.none || Pl.beeped) return; const bias = relBias(), tP = releaseT(Pl.A, bias); Pl.tPress = tP;
    if (tP - now < 4500 && tP > now) { const p = P(), S0 = G.__hcBeepSeries; if (S0 && S0.tPress > now - 50 && !S0.hold) p.cancelBeeps({ force: true });
      const ok = p.playBeeps(tP); if (ok) { Pl.beeped = true; Pl.bias = bias; if (G.__hcBeepSeries) G.__hcBeepSeries.hold = { A: Pl.A, K: Pl.K }; slog('blMsgBeep', { A: Pl.A, K: Pl.K, inMs: Math.round(tP - now), bias: +bias.toFixed(2), dmg0: Pl.dmg0, boots: Pl.boots }); } }
  }

  /* ---------- 5. the release and the carry ---------- */
  function released(rel, t) {
    const L = X.lock; X.st = 'released'; const Pl = X.plan, last = L.rows[L.rows.length - 1], w = BM.worldReady(X.world || []);
    const A0 = rel.est ? Math.max(last.row - 3, 0) : rel.A, A1 = rel.est ? last.row : rel.A;
    X.release = { A: rel.A, est: !!rel.est, planned: Pl && !Pl.none ? Pl.A : null, t };
    /* v27 (12-13 replay: released on row 903 with the plan on row 8661, "err -7758"): only a release near a beeped plan teaches the press
     * offset; any other release is the runner's own choice */
    /* v31 (v28-v30 farm runs released 2, 1, 2 rows early): the error that teaches is against the BEEP (the plan row less the offset the
     * beeps used), learned into the release's own offset 'blrel' (the old 'blmsg' one was seeded with the battle presses' +1.35 and
     * learned plan-relative errors, so it pushed the beeps early and rejected the -2s as outliers) */
    if (!rel.est && Pl && Pl.A != null) { const err = rel.A - Pl.A; X.release.err = err;
      if (Pl.beeped && Math.abs(err) <= 8 && typeof G.hcPressLearn === 'function') { const eb = err + (Pl.bias || 0), b0 = relBias(), b1 = G.hcPressLearn(eb, 'blrel');
        Object.assign(X.release, { errBeep: +eb.toFixed(2), bias: +b0.toFixed(2), biasNext: +b1.toFixed(2), outlier: G.hcPressLastOutlier || false }); }
      else X.release.notLearned = true; }
    slog('blMsgRelease', { A: rel.A, est: !!rel.est, planned: X.release.planned, err: X.release.err, errBeep: X.release.errBeep, bias: X.release.bias, biasNext: X.release.biasNext, outlier: X.release.outlier, nd: rel.nd, world: !!w });
    const base = L.rows.filter(r => r.row <= A0).pop() || L.rows[0];     // (the rows A..A+3 still shake 12: they were tracked)
    const wh = (X.wHist || []).filter(h => h.row <= base.row).pop(), wb = wh ? BM.worldReady(wh.W) : w;     // the world as of that row
    carry(A0, A1, base, wb);
    X.msg = (rel.est ? 'Message closed; the release was not seen, so rows ' + A0 + '-' + A1 + ' are all kept' : 'Message released on row ' + rel.A + (X.release.planned != null ? ' (planned ' + X.release.planned + ', ' + (X.release.err > 0 ? '+' : '') + X.release.err + ')' : ''))
      + '. In battle: mash A through the intro text, then stay on Mario\'s menu with the coin in view: 2-3 shines confirm the seed. <b>Do nothing else first</b> (no Goombario first, no Charge: an action before the confirm loses the carried seed).';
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
        // v35: Mario's battle-entry roll of this phase (logged only): the first draw of row Lr + 5's group of 9 (emulator: the group's first
        // RandInt(100) is EVS_MarioEnterStage's, and nothing of the row draws before it; README v35)
        const re = BM.msgRun(st, { L: Lr, speech: BM.fastSpeech(Lr), upto: Lr + 4 }), roll = BM.rint(re.s, 100)[1];
        const k = place(sA, r.s, 4000); if (k != null) out.push({ A, ph, Lr, B0, n: nA + k, roll }); } }
    if (!out.length) return null;
    // every phase at the earliest B0: a later B0 is that many steps on
    const B0 = Math.min(...out.map(o => o.B0)), ns = out.map(o => o.n - (o.B0 - B0)), nMin = Math.min(...ns), nMax = Math.max(...ns);
    const span = nMax - nMin + (w ? 4 : 12 + Math.ceil((B0 - A0) / 24));     // without the world: the coin and the drips between A and B unknown
    return { seed: s0 >>> 0, F: B0, n: nMin - 1, span, phases: out };
  }
  function carry(A0, A1, last, w) {
    const L = X.lock, c = rowClock(), o = carryOne(L.s0, last, A0, A1, w); if (!o) return;
    Object.assign(o, { t0: c.t0, rate: c.rate }); X.carry = o;
    slog('blMsgCarry', { A0, A1, B0: o.F, n: o.n, span: o.span, world: !!w, phases: o.phases.map(x => [x.A, x.ph, x.Lr - x.A, x.n, x.roll]) });     // (v35: + the entry roll)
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
    else if (X.st === 'locked') { const Pl = X.plan, hl = holdLine();
      m = X.msg + ' Tracking row ' + lastRow().row + ' · ' + (X.worldMsg || worldMsg()) + '.';
      if (hl && hl.l1) m += ' <b>' + hl.l1 + '</b>' + (X.roll ? ' <small>(planned for ' + bootsNow() + ' Boots, first hit ' + dmg0Now() + ', no Charge in this mode)</small>' : '') + (Pl && !Pl.none ? ' (in battle: mash A through the intro text, then stay on Mario\'s menu: 2 shines confirm, then the beep for the frame).' : '') + (hl.l2 ? ' <small>' + hl.l2 + '</small>' : '');
      else if (Pl && Pl.none) m += ' No release plan in the hold budget.';
      if (X.target > 0) m += ' <small>' + oddsLine(X.target) + '</small>'; }
    else if (X.st === 'reading' && X.target > 0 && !noHold) m = (X.msg || 'Message: reading the shake…') + ' <small>Farm: ' + oddsLine(X.target) + '</small>';
    else m = X.msg || ('Message: ' + X.st);
    const parts = s.split('<br>'); return parts[0] + '<br>' + m + (parts.length > 1 ? '<br>' + parts.slice(1).join('<br>') : '');
  };
  if (typeof document !== 'undefined') setTimeout(function wire() {
    const dm = document.getElementById('hc-dm'); if (!dm) return setTimeout(wire, 300);
    if (!document.getElementById('hc-blmsg')) {
      const lab = document.createElement('label'); lab.className = 'f'; lab.style.cssText = 'flex-direction:row;align-items:center;gap:6px';
      lab.innerHTML = '<input type="checkbox" id="hc-blmsg"> Message read (Blooper)'; dm.parentNode.parentNode.insertBefore(lab, dm.parentNode);
      const h = document.createElement('label'); h.className = 'f'; h.title = 'How long the message may be held, from its first picture (5-600 s; 0 = no limit, with a Target cap)'; h.innerHTML = 'Hold up to (s)<input id="hc-blmsg-hold" type="number" min="0" max="600" step="5" style="width:4.5em">'; dm.parentNode.parentNode.insertBefore(h, dm.parentNode);
      const tg = document.createElement('label'); tg.className = 'f'; tg.title = 'Beep the earliest release whose cap reaches this on all 3 load timings; none before the hold limit: the best found (0 = the best before the limit)'; tg.innerHTML = 'Target cap<input id="hc-blmsg-target" type="number" min="0" max="30" step="1" style="width:4em">'; dm.parentNode.parentNode.insertBefore(tg, dm.parentNode);
      const w2 = document.createElement('label'); w2.className = 'f'; w2.innerHTML = 'Battle look-ahead (s)<input id="hc-blmsg-win" type="number" min="2" max="60" step="1" style="width:4.5em">'; dm.parentNode.parentNode.insertBefore(w2, dm.parentNode);
      const cb = document.getElementById('hc-blmsg'), hs = document.getElementById('hc-blmsg-hold'), ws = document.getElementById('hc-blmsg-win'), ts = document.getElementById('hc-blmsg-target');
      const holdOf = v => { v = +v; return !isFinite(v) || v <= 0 ? 0 : Math.max(5, Math.min(600, v)); };
      const v = LS('cfg') || {};
      /* v28 (12-13 09:40 console: farm mode on the old defaults, Hold up to 20 s and no target - the limit passed before the scan did):
       * new defaults 120 s and 21+; a saved config still on the old defaults (20 s, no target) moves to them once */
      if (!v.m28 && (v.hold == null || +v.hold === 20) && !(+v.target)) { v.hold = 120; v.target = 21; v.m28 = true; LS('cfg', Object.assign({}, v)); slog('blMsgCfg', { hold: 120, target: 21, why: 'v28 defaults' }); }
      X.on = v.on !== false; X.holdS = v.hold != null ? holdOf(v.hold) : 120; X.winS = v.win || 10; X.target = v.target != null ? Math.max(0, Math.min(30, v.target | 0)) : 21; cb.checked = X.on; hs.value = X.holdS; ws.value = X.winS; ts.value = X.target;
      slog('blMsgCfg', { on: X.on, hold: X.holdS, win: X.winS, target: X.target, why: 'load', tmpl: !!TMPL, wasm: !!G.BLMSG_WASM });
      const save = () => { X.on = cb.checked; X.holdS = hs.value === '' ? 120 : holdOf(hs.value); X.winS = Math.max(2, Math.min(60, +ws.value || 10)); X.target = Math.max(0, Math.min(30, (+ts.value) | 0)); LS('cfg', { on: X.on, hold: X.holdS, win: X.winS, target: X.target, m28: true }); if (X.plan) X.plan.stale = true; slog('blMsgCfg', { on: X.on, hold: X.holdS, win: X.winS, target: X.target }); show(); };
      cb.addEventListener('change', () => { save(); if (!X.on) reset(''); }); hs.addEventListener('change', save); ws.addEventListener('change', save); ts.addEventListener('change', save);
      setInterval(() => { const b = boss() === 'blooper'; lab.hidden = h.hidden = w2.hidden = tg.hidden = !b; }, 500);
    }
    const rs = document.getElementById('hc-reset'); if (rs) rs.addEventListener('click', () => reset('Reset.'));
    const bs = document.getElementById('hc-boss'); if (bs) bs.addEventListener('change', () => reset(''));
  }, 0);
  G.__blMsg = { relBias, dmgKey, X, onFrame, onRel, worldStep, reset, followFrom, closing, released, carry, sampleGray, search, plan, pick, slice, holdLine, oddsLine, releaseT, LEAD_FARM_S, LEAD_S };
})(typeof window !== 'undefined' ? window : globalThis);
