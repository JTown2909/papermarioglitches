/* High Caps v22: Blooper's intro message ("ゲッソーッ!", tik_01) - the shake read, the message -> battle model and the hold planner.
 * Pure parts (node: module.exports; page: window.BLMSG). The page glue is bl_msg_live.js.
 *
 * Facts (emulator, debug core, rngtool/ff_map/msg_trace.py traces; console clip 12-12 16:38 with the seed overlay):
 *  - Each shaking character draws rand_int(10000) % 2 for x, then for y (msg_draw.c MSG_FX_FLAG_SHAKE), characters left to right:
 *    12 draws a frame once the 6 characters are up (printing: 2, 4, ... 12), then the frame's other draws (a drip RandInt(200), the
 *    status-bar coin), then the main-loop step. The shake moves a character by 1 game pixel (3 capture px at 1280x720).
 *  - The release A on row A: rows A..A+5 still shake 12, 12, 12, 12, 10, 8 (66 draws), then the world goes on (step, coin, drips)
 *    until the battle loads on row L = A + 99..101 (the first row >= A + 99 on a fixed phase mod 3 of the console's frame count: one
 *    of 3, unknown to the page until the battle's coin confirms it). Rows L and L + 1 draw the step twice; the coin's next row moves 2
 *    earlier at L; row L + 5 starts with Blooper's stage set-up (RandInt 100, 200, 100, 200, 100, 200, 100, 200, 100); from L + 66 the
 *    battle intro text prints 85 characters (rand_int(15) each: 7 on page 1 at one a frame, then pages 2 and 3 after an A each);
 *    then the menu: only the coin and the step.
 *  - Sewer drips (area_tik DripVolumes): RandInt(200) = v, next draw of that drop v + 122 rows later (fitted: 13 of 13 pairs).
 *  - Coin: rand_int(100) every 24 rows, 48 after a value >= 70 (as in battle). */
(function (G) {
  'use strict';
  const MUL = 0x5D588B65, M = 0xFFFFFFFF;
  const adv = s => (Math.imul(s, MUL) + 1) >>> 0;
  function rint(s, mx) {     // rand_int (src/43F0.c): [s after, value]
    mx = Math.abs(mx); if (!mx) return [s, 0];
    const m = mx === 1 ? 1000 : mx === 100 ? 1009 : mx, d = Math.floor(M / (m + 1)) || 1; let v;
    do { s = adv(s); v = Math.floor(s / d); } while (v > m);
    return [s, mx === 1 ? (v >= 501 ? 1 : 0) : mx === 100 ? Math.floor(v / 10) : v];
  }
  const SHAKE_DIV = Math.floor(M / 10001);     // 429453
  const SHAKE_AFTER_A = [12, 12, 12, 12, 10, 8], BURST = [100, 200, 100, 200, 100, 200, 100, 200, 100], DRIP_K = 122;
  const LOAD_MIN = 99, TEXT_AT = 66, TEXT_N = 85, TEXT_P1 = 7;
  /* 12 shake bits from seed s (the seed before the frame's first shake draw) -> [bits, s after]; n draws (12 when all 6 are up) */
  function shakeBits(s, n) { const b = []; n = n || 12; for (let i = 0; i < n; i++) { const r = rint(s, 10000); s = r[0]; b.push(r[1] & 1); } return [b, s]; }

  /* ---------- the world from the release on ----------
   * st: { s: seed at the start of row A (before its shake), A, cn: the coin's next row, drips: [rows of the next drip draws] }
   * o: { L: load row, speech: row -> count (rand_int(15) draws on that row), upto: last row, rows: true to return every row's seed after }
   * -> { s, cn, row: upto + 1 (the state at the start of that row), seeds: [...] } */
  function msgRun(st, o) {
    let s = st.s >>> 0, cn = st.cn; const dr = (st.drips || []).slice(), L = o.L, out = [];
    const sp = typeof o.speech === 'function' ? o.speech : (r => (o.speech && o.speech[r]) || 0);
    for (let r = st.A; r <= o.upto; r++) {
      const k = r - st.A;
      if (r < L) {
        for (let i = 0; i < (SHAKE_AFTER_A[k] || 0); i++) s = rint(s, 10000)[0];
        for (let j = 0; j < dr.length; j++) if (dr[j] === r) { const x = rint(s, 200); s = x[0]; dr[j] = r + x[1] + DRIP_K; }
        if (r === cn) { const x = rint(s, 100); s = x[0]; cn += x[1] >= 70 ? 48 : 24; }
        s = rint(s, 1)[0];
      } else if (r === L || r === L + 1) {
        // the load rows draw the step twice. Row L: the drips, the coin, step, step (emulator 'C . .'); row L + 1: step, the coin, step
        // ('. C .'). The coin's interval over the load is 2 rows short (a coin on row L itself: the next one 22 / 46 rows on)
        if (r === L) { for (let j = 0; j < dr.length; j++) if (dr[j] === r) { const x = rint(s, 200); s = x[0]; dr[j] = r + x[1] + DRIP_K; }
          for (let j = 0; j < dr.length; j++) dr[j] -= 2;     // v29: the drips' timers lose 2 rows over the load too, as the coin's
          if (r === cn) { const x = rint(s, 100); s = x[0]; cn += x[1] >= 70 ? 48 : 24; } s = rint(s, 1)[0]; s = rint(s, 1)[0]; cn -= 2; }
        else { s = rint(s, 1)[0];     // v29: a drip due here (2 rows short: due on L + 3 before the load) draws between the two steps (emulator '. d .', 9abcdef0 hold 300)
          for (let j = 0; j < dr.length; j++) if (dr[j] === r) { const x = rint(s, 200); s = x[0]; dr[j] = r + x[1] + DRIP_K; }
          if (r === cn) { const x = rint(s, 100); s = x[0]; cn += x[1] >= 70 ? 48 : 24; } s = rint(s, 1)[0]; }
      } else {
        if (r === L + 5) for (const m of BURST) s = rint(s, m)[0];     // Blooper's stage set-up: the start of row L + 5 (logged at the end of L + 4 or here)
        for (let i = sp(r); i > 0; i--) s = rint(s, 15)[0];
        if (r === cn) { const x = rint(s, 100); s = x[0]; cn += x[1] >= 70 ? 48 : 24; }
        s = rint(s, 1)[0];
      }
      if (o.rows) out.push(s);
    }
    return { s, cn, row: o.upto + 1, seeds: out };
  }
  /* the text printed fast (A mashed): all 85 draws on row L + 66 + 7 (page 1 printed by then); fine for the bounce plan as long as no
   * coin draw falls between the text's start and its end (textSafe) */
  const fastSpeech = L => r => (r >= L + TEXT_AT && r < L + TEXT_AT + TEXT_P1 ? 1 : r === L + TEXT_AT + TEXT_P1 ? TEXT_N - TEXT_P1 : 0);
  /* the battle state for the bounce model: blBounces(seed at the start of frame 0, d, { coinNext }) with frame 0 = row B0 */
  function battleState(st, L, B0) { const r = msgRun(st, { L, speech: fastSpeech(L), upto: B0 - 1 }); return { s: r.s, nc: r.cn - B0, row: B0 }; }
  /* is the battle state independent of how the runner pages through the text? true when the coin draws nothing while pages 2 and 3
   * print (from L + 73 to L + 66 + TEXT_SPAN: the runner mashes A through it; page 1's 7 characters print one a row by themselves) */
  const TEXT_SPAN = 27;     // the text mashed (A every 2-5 frames) ends by L + 92 in every trace
  function textSafe(st, L) {     // no coin draw while the mashed text's pages 2 and 3 print (rows L + 73 .. L + 92); page 1 prints one a row, fixed
    const r = msgRun(st, { L, speech: fastSpeech(L), upto: L + TEXT_AT + TEXT_P1 - 1 }); let cn = r.cn;
    while (cn < L + TEXT_AT + TEXT_P1) cn += 24;     // (not reached: msgRun's cn is already past)
    return !(cn >= L + TEXT_AT + TEXT_P1 && cn < L + TEXT_AT + TEXT_SPAN); }

  /* ---------- the shake read ----------
   * obs: [{ j, bits: [12 x (0 | 1 | null)] }] absolute bits per observed frame j (frames counted from the first, consecutive game
   * frames; a frame with a coin / drip draw between it and the next is handled by gaps), eqs: [{ j, i, k }] bit i of frame j equals
   * bit i of frame k (relative shifts only). The search runs over seeds s0 = the seed before frame 0's first shake draw.
   * gaps[j] = draws from the end of frame j's shake to frame j+1's (1 = the step only; 2 or 3 with a coin / drip). */
  function shakeCons(obs, gaps) {
    // place of frame j's first draw from s0 (in draws), then each constraint as (A, C) with s_i = A * s0 + C, wanted bit
    const start = [0]; for (let j = 1; j <= Math.max(...obs.map(o => o.j)); j++) start[j] = start[j - 1] + 12 + ((gaps && gaps[j - 1]) || 1);
    const AC = n => { let a = 1, c = 0; for (let i = 0; i < n; i++) { a = Math.imul(a, MUL) >>> 0; c = (Math.imul(c, MUL) + 1) >>> 0; } return [a, c]; };
    const abs = [], eqs = [];
    for (const o of obs) o.bits.forEach((b, i) => { if (b === 0 || b === 1) { const [a, c] = AC(start[o.j] + i + 1); abs.push({ a, c, b }); } });
    for (const e of (G.__blmEq || [])) void e;
    return { abs, start, AC };
  }
  /* brute force over s0 in [lo, hi): every absolute bit (fast filter, no reject redraw), then the exact check. -> seeds */
  /* brute force over s0 in [lo, hi): every absolute bit, cheapest first; v = u / 429453 by a float multiply (a seed within 1e-9 of a
   * step could read the wrong side: every hit is checked exactly by shakeCheck). Kept small and monomorphic for the JIT (~2 ns a seed). */
  function shakeScan(A, C, Bt, n, lo, hi, out, cap) {
    // the first 4 bits without branches (a mispredicted branch costs more than the arithmetic), then the rest
    const INV = 1 / 429453, a0 = A[0], c0 = C[0], a1 = A[1], c1 = C[1], a2 = A[2], c2 = C[2], a3 = A[3], c3 = C[3];
    const want = Bt[0] | (Bt[1] << 1) | (Bt[2] << 2) | (Bt[3] << 3);
    for (let x = lo; x < hi; x++) {
      const m = ((((Math.imul(a0, x) + c0) >>> 0) * INV | 0) & 1) | (((((Math.imul(a1, x) + c1) >>> 0) * INV | 0) & 1) << 1)
        | (((((Math.imul(a2, x) + c2) >>> 0) * INV | 0) & 1) << 2) | (((((Math.imul(a3, x) + c3) >>> 0) * INV | 0) & 1) << 3);
      if (m !== want) continue;
      let i = 4; for (; i < n; i++) if (((((Math.imul(A[i], x) + C[i]) >>> 0) * INV | 0) & 1) !== Bt[i]) break;
      if (i === n) { out.push(x >>> 0); if (out.length >= cap) return; }
    }
  }
  function shakeSearch(cons, lo, hi, cap) {
    const n = cons.abs.length, A = new Int32Array(n), C = new Int32Array(n), Bt = new Int32Array(n), out = [];
    cons.abs.forEach((x, i) => { A[i] = x.a | 0; C[i] = x.c | 0; Bt[i] = x.b; });
    if (n < 4) return out;
    // in chunks below 2^31 so the loop index stays a small integer
    for (let a = lo; a < hi && out.length < (cap || 64); a += 1 << 28) { const b = Math.min(hi, a + (1 << 28));
      if (a >= 2147483648) { const o2 = []; shakeScan(A, C, Bt, n, a - 4294967296, b - 4294967296, o2, (cap || 64) - out.length); out.push(...o2); }
      else shakeScan(A, C, Bt, n, a, b, out, cap || 64); }
    return out;
  }
  /* exact check of a seed against observations (rejection redraws included); obs as above, gaps -> misses */
  function shakeCheck(s0, obs, gaps) {
    let s = s0 >>> 0, miss = 0, n = 0; const J = Math.max(...obs.map(o => o.j)), byJ = {}; for (const o of obs) byJ[o.j] = o;
    for (let j = 0; j <= J; j++) { const [b, s1] = shakeBits(s, 12); s = s1; const o = byJ[j];
      if (o) o.bits.forEach((x, i) => { if (x === 0 || x === 1) { n++; if (x !== b[i]) miss++; } });
      for (let g = (gaps && gaps[j]) || 1; g > 0; g--) s = adv(s); }
    return { miss, n };
  }
  /* relative shifts (game px, per frame, 12 per frame: null = not measured) -> absolute bits where a char axis showed both levels:
   * the lower level is 0. Each axis's shifts are against one reference frame, so levels are {0, 1} or {-1, 0} (or one value). */
  function shiftsToBits(rel) {
    const n = rel.length, bits = rel.map(() => new Array(12).fill(null));
    for (let i = 0; i < 12; i++) { const v = rel.map(r => r[i]).filter(x => x != null); if (!v.length) continue;
      const lo = Math.min(...v), hi = Math.max(...v); if (hi - lo !== 1) continue;
      for (let j = 0; j < n; j++) if (rel[j][i] != null) bits[j][i] = rel[j][i] - lo; }
    return bits;
  }
  /* tracking: from a locked seed at frame j0 (seed before its shake), which gap (1 = step only, 2, 3: a coin / drip between) fits the
   * next observed frame's bits best. -> { gap, miss, n, s (seed before that frame's shake) } */
  /* tracking: from the seed after frame j's shake (sPrevEnd), the next observed frame dj game frames on: the draws between are dj steps,
   * dj - 1 frames' shakes and any other draws (a coin, a drip, the partner, ...). The smallest gap (draws between the shakes, not
   * counting the skipped frames' shakes) whose 12 bits match -> { gap, miss, n, s (seed before that frame's shake), extra: gap - dj } */
  const TRACK_MAX = 48;
  function trackNext(sPrevEnd, bits, dj, maxGap) {
    let best = null, s = sPrevEnd; const n = bits.filter(x => x === 0 || x === 1).length;
    for (let k = 0; k < dj - 1; k++) { s = adv(s); s = shakeBits(s, 12)[1]; }     // (approximate for skipped frames: step then shake)
    for (let g = 1; g <= (maxGap || TRACK_MAX); g++) {
      s = adv(s); const [b] = shakeBits(s, 12); let miss = 0; bits.forEach((x, i) => { if ((x === 0 || x === 1) && x !== b[i]) miss++; });
      if (!best || miss < best.miss) best = { gap: g + (dj - 1), miss, n, s, extra: g - 1 };
      if (!miss && n >= 10) break;
    }
    return best;
  }
  /* one held-message row r: 12 shake draws, the drips due, the coin due, the step. c = { s, cn, drips } at the start of row r */
  function holdRow(c, r) { let s = c.s; for (let i = 0; i < 12; i++) s = rint(s, 10000)[0]; const dr = c.drips.slice(); let cn = c.cn;
    for (let j = 0; j < dr.length; j++) if (dr[j] === r) { const x = rint(s, 200); s = x[0]; dr[j] = r + x[1] + DRIP_K; }
    if (r === cn) { const x = rint(s, 100); s = x[0]; cn += x[1] >= 70 ? 48 : 24; } s = rint(s, 1)[0]; return { s, cn, drips: dr }; }

  /* ---------- the hold planner ----------
   * From the tracked state at row now (st: { s (seed at the start of row R0, before its shake), A: R0, cn, drips }), for every release
   * row A in [a0, a1] and each load phase (L = the first row >= A + 99 with (L - ph0) % 3 == 0, ph0 = 0, 1, 2), the battle state at
   * B0 = L + 66 + TEXT_SPAN, then the bounces for press frames d in [B0 + lead, B0 + lead + W): bounces(s, nc) = the count for a press on
 * the frame whose start seed is s, the coin due nc frames later (the page's blBounces(s, 0, { coinNext: nc, ... })).
   * -> per release row: { A, hi: [best cap per phase], d: [its frame per phase], safe } */
  function holdScan(st, a0, a1, lead, W, bounces, opt) {
    opt = opt || {}; const out = [], step = opt.step || 1;
    // walk the held message row by row (12 shake + extras + step), keeping the state at the start of each row
    let cur = { s: st.s >>> 0, cn: st.cn, drips: (st.drips || []).slice() };
    for (let r = st.A; r < a0; r++) cur = holdRow(cur, r);
    for (let A = a0; A <= a1; A++) {
      if ((A - a0) % step === 0) {
        const o = { A, hi: [], d: [], safe: [] };
        for (let ph = 0; ph < 3; ph++) {
          let L = A + LOAD_MIN; while ((L - ph) % 3 !== 0) L++;
          const S = { s: cur.s, A, cn: cur.cn, drips: cur.drips }, B0 = L + TEXT_AT + TEXT_SPAN, bs = battleState(S, L, B0);
          // walk the battle frames (menu / target screen: only the coin and the step) and count each press frame's bounces from there
          let s = bs.s, nc = bs.nc, hi = 0, dh = null;
          for (let d = 0; d < lead + W; d++) {
            if (d >= lead) { const v = bounces(s, nc - d); if (v > hi) { hi = v; dh = d; } }
            if (d === nc) { const x = rint(s, 100); s = x[0]; nc += x[1] >= 70 ? 48 : 24; } s = adv(s);
          }
          o.hi.push(hi); o.d.push(dh == null ? null : B0 + dh); o.safe.push(textSafe(S, L));
        }
        out.push(o);
      }
      cur = holdRow(cur, A);
    }
    return out;
  }
  /* pick the release: the soonest row whose cap K holds on at least `need` of the 3 load phases (text-safe ones only) -> { A, K, phases } */
  function holdPick(scan, K, need) {
    for (const o of scan) { const n = o.hi.filter((h, i) => h >= K && o.safe[i]).length; if (n >= (need || 1)) return { A: o.A, K, n, hi: o.hi, d: o.d }; }
    return null;
  }
  function holdBest(scan, need) { let best = null; for (const o of scan) { const hs = o.hi.map((h, i) => (o.safe[i] ? h : 0)).sort((a, b) => b - a), k = hs[(need || 1) - 1]; if (!best || k > best.K) best = { A: o.A, K: k, hi: o.hi, d: o.d }; } return best; }

  /* ---------- v25: the rolling hold scan (farm a high cap) ----------
   * The held message's rows are fixed once the world (coin + 4 drips) is known, so each release row is scanned once, ahead of now, in
   * small steps (the page runs them in setTimeout slices) and kept compact: { A, K (the cap on all 3 load phases, text-safe ones only:
   * holdBest / holdPick's need 3), hi, d }. R = { st (the state at the start of row at), at (the next row to scan), lead, W, rows }. */
  function rollNew(st, a0, lead, W) { let cur = { s: st.s >>> 0, cn: st.cn, drips: (st.drips || []).slice() }; for (let r = st.A; r < a0; r++) cur = holdRow(cur, r);
    return { st: { s: cur.s, A: a0, cn: cur.cn, drips: cur.drips }, at: a0, a0, lead, W, rows: [], n: 0 }; }
  function rollStep(R, n, bounces) {
    const b = R.at + Math.max(1, n) - 1, part = holdScan(R.st, R.at, b, R.lead, R.W, bounces), out = [];
    for (const o of part) { const x = { A: o.A, K: Math.min(...o.hi.map((h, i) => (o.safe[i] ? h : 0))), hi: o.hi, d: o.d }; R.rows.push(x); out.push(x); }
    let c = { s: R.st.s, cn: R.st.cn, drips: R.st.drips }; for (let r = R.at; r <= b; r++) c = holdRow(c, r);
    R.st = { s: c.s, A: b + 1, cn: c.cn, drips: c.drips }; R.at = b + 1; R.n += out.length; return out;
  }
  /* the scanned rows in [lo, hi]: the earliest whose cap reaches T on all 3 phases (hit), and the best (highest K, its earliest row) */
  function rollPick(R, lo, hi, T) { let hit = null, best = null;
    for (const o of R.rows) { if (o.A < lo || o.A > hi) continue; if (T > 0 && !hit && o.K >= T) hit = o; if (!best || o.K > best.K) best = o; }
    return { hit, best }; }
  /* v27: rows that are already too close to release (under now + 4.8 s) are skipped, not scanned (a slow machine fell behind the hold
   * on the 12-13 replay and never caught up: every row it scanned was already out of reach) */
  function rollSkip(R, to) { if (to <= R.at) return 0; let c = { s: R.st.s, cn: R.st.cn, drips: R.st.drips }; for (let r = R.at; r < to; r++) c = holdRow(c, r);
    const n = to - R.at; R.st = { s: c.s, A: to, cn: c.cn, drips: c.drips }; R.at = to; R.skipped = (R.skipped || 0) + n; return n; }
  function rollPrune(R, lo) { let i = 0; while (i < R.rows.length && R.rows[i].A < lo) i++; if (i) R.rows.splice(0, i); }
  /* the odds of a T+ cap (README "Tables", Blooper value 90: one exact frame in battle, 1 in N) and the median hold for one: a held
   * second runs ~390 draws (13 a row) where the battle runs ~31, so ~390 new stream places a second; one phase only (the plan needs
   * all 3 load phases: slower) */
  const CAP_N = { 15: 17, 16: 33, 17: 100, 18: 268, 19: 873, 20: 3151, 21: 13000, 22: 58000, 23: 311000, 24: 1.8e6, 25: 12e6, 26: 97e6, 27: 886e6, 28: 9e9 };
  function capOdds(T) { const n = CAP_N[Math.max(15, Math.min(28, T | 0))]; if (!n) return null; return { n, holdS: Math.LN2 * n / 390, battleS: Math.LN2 * n / 30 }; }

  /* ---------- the world while the message is held: the coin and the 4 sewer drips (tik_01) ----------
   * Tracking gives, per row r, the extra draws between that row's shake and the next row's (after its 12 shake draws: the drips due,
   * then the coin due, then the step). A hypothesis { cn: the coin's next row or null (not seen yet), dr: the known drops' next rows,
   * un: drops not seen yet (4 at the start), r: rows done } explains each row's count: the due ones, plus new ones (a first coin,
   * a first drop) when there are more; values come from the stream (s = the seed after row r's shake). */
  const DROPS = 4;
  function worldNew() { return [{ cn: null, dr: [], un: DROPS }]; }
  function worldRow(Hs, r, e, s) {
    const out = [];
    for (const h of Hs) {
      const due = h.dr.filter(x => x === r).length, cdue = h.cn === r ? 1 : 0, x = due + cdue;
      if (e < x) continue;
      const opts = [];     // [new drops, first coin]
      const u = e - x;
      for (let nd = 0; nd <= Math.min(u, h.un); nd++) { const fc = u - nd; if (fc === 0 || (fc === 1 && h.cn == null)) opts.push([nd, fc]); }
      for (const [nd, fc] of opts) {
        let t = s; const dr = h.dr.filter(y => y !== r);
        for (let i = 0; i < due + nd; i++) { const q = rint(t, 200); t = q[0]; dr.push(r + q[1] + DRIP_K); }
        let cn = h.cn; if (cdue || fc) { const q = rint(t, 100); t = q[0]; cn = r + (q[1] >= 70 ? 48 : 24); }
        out.push({ cn, dr: dr.sort((a, b) => a - b), un: h.un - nd, off: h.off || 0 });     // (v27: off = drips not running)
      }
    }
    const seen = new Set(), u = []; for (const h of out) { const k = h.cn + '|' + h.dr.join(',') + '|' + h.un; if (!seen.has(k)) { seen.add(k); u.push(h); } }
    return u.slice(0, 64);
  }
  // one world for the plan: every hypothesis left agrees and nothing is unseen
  function worldReady(Hs) { if (!Hs.length) return null; const h = Hs[0]; if (h.cn == null || h.un) return null;
    for (const g of Hs) if (g.cn !== h.cn || g.un || g.dr.join(',') !== h.dr.join(',')) return null; return h; }

  /* ---------- the picture: the text region and the 6 characters ----------
   * The page samples game x 44..252, y 14..68 (the message's text; ShowMessageAtScreenPos 160, 40) at S = 3 samples per game pixel
   * (624 x 162, gray). Character boxes in that region (game px, from the 16:38 / 16:54 console clips): ゲ ッ ソ ー ッ ! */
  /* v22.1 (12-12 17:36 console, "did it read": no blMsg event at all): the region is sampled through the page's game-raster map
   * (chgMap: capture x = 3.2637 x + 272.82, y = 3.3221 y - 31.09 in its 320 x 240 space, fitted on the route clips), not the
   * 3.031 x + 310 / 3.0 y map the clip template was cut with, so v22 sampled 27 px off and 8% too large and the template never
   * matched (NCC 0.52 at the edge of its +-4 search). box: the same region in the page's raster space; the sample grid stays
   * 208 x 54 (x 3) template units */
  const RG = { gx: 44, gy: 14, gw: 208, gh: 54, S: 3, box: { x: (310 + 44 * 3.031 - 272.82) / 3.2637, y: (14 * 3 + 31.09) / 3.3221, w: 208 * 3.031 / 3.2637, h: 54 * 3 / 3.3221 } };
  const CHARS = [[9, 43], [44, 71], [73, 106], [109, 143], [145, 172], [177, 198]], CY = [8, 46];
  function toGray(px, n) { const g = new Uint8Array(n); for (let i = 0; i < n; i++) g[i] = (px[4 * i] * 77 + px[4 * i + 1] * 150 + px[4 * i + 2] * 29) >> 8; return g; }
  function ncc(a, aw, ax, ay, b, bw, bx, by, w, h) {
    let sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0; const n = w * h;
    for (let y = 0; y < h; y++) { let ia = (ay + y) * aw + ax, ib = (by + y) * bw + bx;
      for (let x = 0; x < w; x++, ia++, ib++) { const p = a[ia], q = b[ib]; sa += p; sb += q; saa += p * p; sbb += q * q; sab += p * q; } }
    const va = saa - sa * sa / n, vb = sbb - sb * sb / n; return va > 0 && vb > 0 ? (sab - sa * sb / n) / Math.sqrt(va * vb) : 0;
  }
  /* is the message up? the region (gray, S = 3) at 1 sample a game px against the stored template (tmpl: 208 x 54), offsets +-4 game px
   * -> { score, ox, oy } (the box's offset in game px against the template's: a slightly different capture calibration) */
  function msgDetect(g, tmpl) {
    const W = RG.gw, H = RG.gh, S = RG.S, d = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let t = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) t += g[(y * S + j) * W * S + x * S + i]; d[y * W + x] = t / (S * S); }
    let best = { score: -1, ox: 0, oy: 0 }; const M = 4;
    for (let oy = -M; oy <= M; oy++) for (let ox = -M; ox <= M; ox++) { const c = ncc(tmpl, W, M, M, d, W, M + ox, M + oy, W - 2 * M, H - 2 * M); if (c > best.score) best = { score: c, ox, oy }; }
    return best;
  }
  /* each character's shift against the reference picture: NCC over the 9 shifts (-1, 0, +1 game px in x and y) -> per axis the best
   * shift when it wins by MARGIN and the best NCC >= MINS, else null. roff: the reference's box offset (game px) from msgDetect.
   * -> { rel: [12: c0x, c0y, c1x, ...], score: [6], ok: number of chars measured } */
  const MINS = 0.6, MARGIN = 0.02;
  function msgMeasure(g, ref, off, roff, refs) {
    const S = RG.S, W = RG.gw * S, rel = [], score = []; let ok = 0; const dX = 0, dY = 0;     // the box does not move while it is up: the detection's per-frame offset follows the shake itself (16:54 clip), so only the reference's is used
    for (let ci = 0; ci < 6; ci++) { const [x0, x1] = CHARS[ci]; const R0 = refs && refs[ci] ? refs[ci] : ref; if (!R0) { rel.push(null, null); score.push(0); continue; }
      const ax = (x0 + (roff ? roff.ox : 0)) * S + S, ay = (CY[0] + (roff ? roff.oy : 0)) * S + S, w = (x1 - x0) * S - 2 * S, h = (CY[1] - CY[0]) * S - 2 * S;
      const c = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const bx = ax + dX + i * S, by = ay + dY + j * S;
        c.push(bx < 0 || by < 0 || bx + w > W || by + h > RG.gh * S || ax < 0 || ay < 0 ? -1 : ncc(R0, W, ax, ay, g, W, bx, by, w, h)); }
      const mx = Math.max(...c); score.push(+mx.toFixed(3));
      const pick = arr => { const o = arr.map((v, k) => [v, k]).sort((a, b) => b[0] - a[0]); return o[0][0] >= MINS && o[0][0] - o[1][0] >= MARGIN ? o[0][1] - 1 : null; };
      const bx = pick([0, 1, 2].map(i => Math.max(c[i], c[3 + i], c[6 + i]))), by = pick([0, 1, 2].map(j => Math.max(c[3 * j], c[3 * j + 1], c[3 * j + 2])));
      rel.push(bx, by); if (bx != null && by != null) ok++;
    }
    return { rel, score, ok };
  }

  /* v22.1: which characters are drawn (printing: the first k; closing: the last k): each character's window against the template's
   * (x3, nearest) over the 9 one-pixel shifts -> [6 NCC]; drawn when >= PRESENT */
  const PRESENT = 0.6;
  let TUP = null;
  function charPresence(g, tmpl, roff) {
    const S = RG.S, W = RG.gw * S, Hh = RG.gh * S;
    if (!TUP || TUP.src !== tmpl) { const u = new Uint8Array(W * Hh); for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) u[y * W + x] = tmpl[Math.floor(y / S) * RG.gw + Math.floor(x / S)]; TUP = { src: tmpl, u }; }
    const out = [];
    for (const [x0, x1] of CHARS) {
      const ax = (x0) * S + S, ay = CY[0] * S + S, w = (x1 - x0) * S - 2 * S, h = (CY[1] - CY[0]) * S - 2 * S; let mx = -1;
      const ox = (roff ? roff.ox : 0) * S, oy = (roff ? roff.oy : 0) * S;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const bx = ax + ox + i * S, by = ay + oy + j * S; if (bx < 0 || by < 0 || bx + w > W || by + h > Hh) continue; const c = ncc(TUP.u, W, ax, ay, g, W, bx, by, w, h); if (c > mx) mx = c; }
      out.push(+mx.toFixed(3));
    }
    return out;
  }

  /* ---------- v22.1: frames with their own draw counts, shifts against each character's own reference frame ----------
   * fr: [{ n: shake draws (12, or 10 / 8 while closing: characters 2-6 / 3-6), c0: first drawn character (0, 1, 2), e: other draws
   * after its shake before the step (0), rel: [12] the shift of each character axis against that character's reference frame
   * (null = not read) }], cref: [6] the reference frame of each character (its rel is 0 there).
   * Positions: frame j's first shake draw is P_j + 1 draws after s0 (the seed before frame 0's shake), P_{j+1} = P_j + n_j + e_j + 1. */
  function relPos(fr) { const P = [0]; for (let j = 0; j + 1 < fr.length; j++) P.push(P[j] + fr[j].n + (fr[j].e || 0) + 1); return P; }
  const drawIdx = (f, P, j, c, a) => (c < f.c0 || c >= f.c0 + f.n / 2 ? -1 : P[j] + 2 * (c - f.c0) + a + 1);
  function AC(n) { let a = 1, c = 0; for (let i = 0; i < n; i++) { a = Math.imul(a, MUL) >>> 0; c = (Math.imul(c, MUL) + 1) >>> 0; } return [a, c]; }
  /* -> { abs: [{ a, c, b }], pairs: [{ a1, c1, a2, c2 }], bits: info estimate } */
  function relCons(fr, cref) {
    const P = relPos(fr), abs = [], pairs = []; let info = 0;
    for (let c = 0; c < 6; c++) for (let a = 0; a < 2; a++) {
      const i = 2 * c + a, r = cref[c]; if (r == null || r >= fr.length) continue; const ir = drawIdx(fr[r], P, r, c, a); if (ir < 0) continue;
      const obs = []; for (let j = 0; j < fr.length; j++) { if (j === r) continue; const v = fr[j].rel[i]; const ij = drawIdx(fr[j], P, j, c, a); if (v == null || ij < 0) continue; obs.push([ij, v]); }
      if (!obs.length) continue;
      const up = obs.some(o => o[1] === 1), dn = obs.some(o => o[1] === -1); if (up && dn) continue;     // both ways: a misread, the axis is dropped
      if (up || dn) { const br = up ? 0 : 1; { const [x, y] = AC(ir); abs.push({ a: x, c: y, b: br }); } for (const [ij, v] of obs) { const [x, y] = AC(ij); abs.push({ a: x, c: y, b: br + v }); } info += 1 + obs.length; }
      else { const [x1, y1] = AC(ir); for (const [ij] of obs) { const [x2, y2] = AC(ij); pairs.push({ a1: x1, c1: y1, a2: x2, c2: y2 }); info += 1; } }
    }
    return { abs, pairs, info };
  }
  /* exact: s0 through the frames (rejection redraws included) -> { miss, n, seeds: [seed before each frame's shake], refBits } */
  function relCheck(s0, fr, cref) {
    let s = s0 >>> 0; const bits = [], seeds = [];
    for (let j = 0; j < fr.length; j++) { seeds.push(s); const [b, se] = shakeBits(s, fr[j].n); bits.push(b); s = se; for (let k = 0; k <= (fr[j].e || 0); k++) s = adv(s); }
    const bitAt = (j, c, a) => { const f = fr[j]; if (c < f.c0 || c >= f.c0 + f.n / 2) return null; return bits[j][2 * (c - f.c0) + a]; };
    let miss = 0, n = 0; const refBits = new Array(12).fill(null);
    for (let c = 0; c < 6; c++) for (let a = 0; a < 2; a++) { const r = cref[c]; if (r == null || r >= fr.length) continue; const br = bitAt(r, c, a); if (br == null) continue; refBits[2 * c + a] = br;
      for (let j = 0; j < fr.length; j++) { const v = fr[j].rel[2 * c + a], bj = bitAt(j, c, a); if (j === r || v == null || bj == null) continue; n++; if (bj - br !== v) miss++; } }
    return { miss, n, seeds, end: s, refBits };
  }
  /* JS fallback search (the page uses the WebAssembly kernel) */
  function relSearch(cons, lo, hi, cap) {
    const A = cons.abs, Pp = cons.pairs, out = [], INV = 1 / SHAKE_DIV, bit = u => ((u * INV) | 0) & 1;
    for (let x = lo; x < hi; x++) { const s0 = x >>> 0; let ok = true;
      for (const q of A) if (bit((Math.imul(q.a, s0) + q.c) >>> 0) !== q.b) { ok = false; break; }
      if (ok) for (const q of Pp) if (bit((Math.imul(q.a1, s0) + q.c1) >>> 0) !== bit((Math.imul(q.a2, s0) + q.c2) >>> 0)) { ok = false; break; }
      if (ok) { out.push(s0); if (out.length >= (cap || 256)) break; } }
    return out;
  }

  const API = { relPos, relCons, relCheck, relSearch, charPresence, PRESENT, worldNew, worldRow, worldReady, DROPS, RG, CHARS, CY, toGray, ncc, msgDetect, msgMeasure, adv, rint, shakeBits, holdRow, msgRun, fastSpeech, battleState, textSafe, shakeCons, shakeSearch, shakeCheck, shiftsToBits, trackNext, holdScan, holdPick, holdBest, rollNew, rollStep, rollSkip, rollPick, rollPrune, capOdds, CAP_N,
    SHAKE_DIV, SHAKE_AFTER_A, BURST, DRIP_K, LOAD_MIN, TEXT_AT, TEXT_N, TEXT_P1, TEXT_SPAN };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else G.BLMSG = API;
})(typeof window !== 'undefined' ? window : globalThis);
