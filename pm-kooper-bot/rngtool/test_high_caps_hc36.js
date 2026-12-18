/* High Caps v36: the 12-17 console runs (HighCaps v35 logs, fixtures/hc36_console_1217.json; the seed watch read off the videos).
 *  1. the truth from the seed watch: 16:53 Blooper's true place is 18303 (its coin gives the battle's shines SSSS........S; the live lock
 *     18401 is the same stream, 2 shines on); 16:54's 12938 is the only place in the window that fits SS.S.S.S
 *  2. the carry replayed (as test_high_caps_hc32) under v35's rules and v36's (the battle start's silence counted from the coin back,
 *     bl_charge.js BL_START_SETTLE_MS): 16:53 v35 loses the true place at the first shine (S / SS / SSS -> 0, then 18401 from a fresh
 *     start, as live); v36 keeps it and locks the same stream sooner; 16:54 and the six 12-13 carries (fixtures/hc32_console_1213e.json)
 *     lock only true places and no later than before
 *  3. the press read (hc_count.js pressBand / pressTruth): the lock's counts around the planned frame on the true stream; 16:53's read
 *     (-0.42 on a one-frame 22) is unsure and claims no count; the bounce's 10 puts the press on frame 87 or 89 (a tie: not learned);
 *     16:54's 21 is frame 246 as read; a unique other frame is learned in the read's place (hc_ext.js hcPressRelearn)
 *  4. Lakilester (5 saves of one session): every press read and the series Max beeped 1.3 s after a press while Mario was bouncing
 *  5. Final Bowser phase 2 (boss fb2): the 17:07 lock is on the true stream (the video's seed watch 48-56 steps after 37f12fc7)
 *  6. the page: the readout's "?" and the bounce's verdict, hcPressRead got null, hcPressTruth, no Max series between a press and the
 *     coin's return, the fb2 countdown under an old aura note after a fresh lock, the header v36
 * usage: node test_high_caps_hc36.js (TOT_OUT: the build folder with high_caps_standalone.html) */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname, HC = path.join(H, 'high_caps');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const FX = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'hc36_console_1217.json'), 'utf8'));
const F32 = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'hc32_console_1213e.json'), 'utf8'));
const R = require(path.join(H, 'pmrng_core.js')); require(path.join(HC, 'bl_charge.js')); const B = globalThis.__blCharge;
const CNT = require(path.join(HC, 'hc_count.js')), { blBounces } = require(path.join(H, 'powerbounce', 'blmodel.js'));
const stream = (hex, n) => { let s = parseInt(hex, 16) >>> 0; const S = [s]; for (let i = 0; i < n; i++) { s = R.adv(s); S.push(s); } return S; };
const pat = (S, k, n) => { let x = S[k], o = ''; for (let i = 0; i < n; i++) { x = R.adv(x); const sh = x >= R.SHINE_MIN; o += sh ? 'S' : '.'; for (let q = 0; q < (sh ? 48 : 24); q++) x = R.adv(x); } return o; };
const BL = FX.blooper, HO = k => BL[k].find(e => e.ev === 'blMsgHandOver');
const S1 = stream(HO('1653').seed, 20000), S2 = stream(HO('1654').seed, 20000);
// ---- 1. the truth from the seed watch
{ for (const [k, S] of [['1653', S1], ['1654', S2]]) { const W = FX.watch[k].seeds;
    ok(W.length >= 30 && W.every(([, hex, n]) => S[n] === parseInt(hex, 16) >>> 0) && W.every((w, i) => !i || (w[2] > W[i - 1][2] && w[0] > W[i - 1][0])),
      '1. ' + k + ': ' + W.length + ' seed-watch reads are on the hand-over seed\'s stream (places ' + W[0][2] + '..' + W[W.length - 1][2] + '), in order'); }
  const sh = BL['1653'].filter(e => e.ev === 'shine' && e.t > 77000 && e.t < 92000).map(e => e.at), g = sh.slice(1).map((t, i) => Math.round((t - sh[i]) / 33.43));
  const lo = 18248, hi = 18380, fit = []; for (let k = lo; k <= hi; k++) if (pat(S1, k, 13) === 'SSSS........S') fit.push(k);
  ok(g.length === 4 && [48, 48, 48, 240].every((x, i) => Math.abs(g[i] - x) <= 2) && fit.join() === '18303' && B.tapPlace(18303, 'SSS') === 18401,
    '1. 16:53: the battle\'s shines ' + g.join(' / ') + ' frames apart = SSSS........S; in the carry window ' + lo + '..' + hi + ' only 18303 gives it, and the live lock 18401 is its third shine (same stream)');
  const w = FX.watch['1653'].seeds.find(x => Math.abs(x[0] / 60 + FX.watch['1653'].videoToPage - 78.55) < 0.3);
  ok(w && Math.abs(w[2] - 18304) <= 12, '1. 16:53: the seed watch at the first shine\'s draw (page ~78.5 s) reads place ' + (w && w[2]) + ' (the draw 18303 -> 18304)');
  const f2 = []; for (let k = 12880; k <= 13011; k++) if (pat(S2, k, 8) === 'SS.S.S.S') f2.push(k);
  ok(f2.join() === '12938' && BL['1654'].find(e => e.ev === 'blChLock').n === 12938, '1. 16:54: 12938 is the only place in 12880..13011 with SS.S.S.S, the live lock'); }
// ---- 2. the carry replayed (test_high_caps_hc32's replay; mode 'v35' = v32's rules, 'v36' = + the battle start's settle)
const LAG_F = 18.8;
const startsOf = L => { const o = []; for (const e of L.events) if (e.ev === 'coinPhaseDraws') for (const [t, d, s] of e.starts) o.push({ t, draw: d < 0 ? null : !!d, shine: s < 0 ? null : !!s, c: e.conf }); return o; };
function replay(L, mode, extra) {
  const E = L.events, ho = E.findIndex(e => e.ev === 'blMsgHandOver'), h = E[ho], end = E.findIndex((e, i) => i > ho && (e.ev === 'chargeLock' || e.ev === 'blMsgHandOver')), E2 = E.slice(ho + 1, end < 0 ? E.length : end);
  const cr = E.filter(e => e.ev === 'consoleRate').pop(), rate = cr ? cr.est : 33.43, rs = E2.find(e => e.ev === 'blChResync'), sh0 = E2.find(e => e.ev === 'shine' && e.t >= rs.t);
  const ch = { seed: parseInt(h.seed, 16) >>> 0, t0: sh0.at - (rs.F + 6) * rate, rate, msg: true }, anchor = { F: h.F, n: h.n, hide: false, span: h.span, msg: true }, items = [];
  for (const e of E2) { if (e.ev === 'shine') items.push({ arr: e.t, k: 'shine', at: e.at }); else if (e.ev === 'hcxCoinBack') items.push({ arr: e.t - 0.5, k: 'back', ms: e.ms }); else if (e.ev === 'blChQuietOff') items.push({ arr: e.t, k: 'qoff' }); }
  const ex = extra ? extra.map(([t, d, s, c]) => ({ t, draw: d < 0 ? null : !!d, shine: s < 0 ? null : !!s, c })) : [];
  const starts = startsOf(L).concat(ex).map(s => Object.assign({ arr: s.t + LAG_F * rate }, s)), locks = E.filter(e => e.ev === 'coinPhaseLock').map(e => e.at);
  for (let t = h.t; t < E2[E2.length - 1].t; t += 250) items.push({ arr: t + 0.25, k: 'tick' });
  items.sort((a, b) => a.arr - b.arr);
  const X = { taps: [], cands: null, visFrom: null, readFrom: null, qOff: null, lock: null, vetoes: 0, first: null, startBack: true };
  const restart = t => { X.taps = t == null ? [] : [t]; X.cands = null; X.visFrom = null; X.readFrom = t == null ? null : t - 2 * rate; };
  const readE = (now, taps) => { if (!taps.length) return null; let lt = null; for (const a of locks) if (a <= now) lt = a; const from = Math.max(X.readFrom != null ? X.readFrom : taps[0] - 2 * rate, lt != null ? lt - 60 * rate : -Infinity);
    const o = starts.filter(s => s.arr <= now && s.t >= from && s.c >= 0.8).map(s => ({ f: (s.t - taps[0]) / rate, d: s.draw, s: s.shine, c: s.c })); return o.length ? o : null; };
  const lock = (now, r, by) => { if (by !== 'read' && r.seeds.length === 1 && X.taps.length <= 3) { const Ev = readE(now, X.taps); if (Ev && B.blCphFit(R, r.seeds[0], Ev).miss >= 3) { X.vetoes++; X.cands = { taps: X.taps.slice(), r }; return; } }
    X.lock = { t: now, n: r.ns[0], taps: X.taps.length, by }; };
  const tryRead = now => { const c = X.cands; if (!c) return; const Ev = readE(now, c.taps); if (!Ev) return; const pk = B.blCphPick(R, c.r, Ev, c.taps.length); if (pk && pk.ok) lock(now, { seeds: [pk.seed], ns: [pk.n] }, 'read'); };
  for (const it of items) {
    if (X.lock) break; const now = it.arr;
    if (it.k === 'back') { if (it.ms == null || it.ms >= 800) { const keep = X.taps.filter(x => x >= now - B.BL_BACK_KEEP_MS && x <= now); X.taps = keep; X.cands = null;
      X.visFrom = mode === 'v36' ? B.blVisFrom(now, X.startBack) : now - 900; X.startBack = false; X.readFrom = X.visFrom; if (keep.length) X.readFrom = Math.min(X.readFrom, keep[0] - 2 * rate); } continue; }
    if (it.k === 'qoff') { if (X.taps.length) X.qOff = X.taps[X.taps.length - 1]; continue; }
    if (it.k === 'tick') { const c = X.cands; if (!c) continue;
      if (!(X.qOff != null && X.qOff === X.taps[X.taps.length - 1])) { const el = (now - c.taps[c.taps.length - 1]) / rate, keep = [], ns = []; c.r.seeds.forEach((s, i) => { if (B.blQuietOk(R, s, c.r.pattern, el)) { keep.push(s); ns.push(c.r.ns[i]); } });
        if (keep.length !== c.r.seeds.length) { if (!keep.length) { restart(null); continue; } c.r = Object.assign({}, c.r, { seeds: keep, ns }); if (keep.length === 1 && X.taps.length >= 3) { lock(now, c.r, 'quiet'); if (X.lock) break; } } }
      tryRead(now); continue; }
    const t = it.at;
    if (X.taps.length) { const g = (t - X.taps[X.taps.length - 1]) / rate, k = Math.round((g - 48) / 24); if (k < 0 || Math.abs(g - (48 + 24 * k)) > Math.max(3, 0.01 * g)) continue; }
    X.taps.push(t); const r = B.blChargeResync(R, ch, X.taps, X.visFrom, anchor);
    if (X.first == null && !r.error) X.first = { ns: r.ns.slice(), kq: r.kq };
    if (r.error || !r.seeds.length) { restart(t); continue; }
    if (r.seeds.length > 1 || X.taps.length < 3) { X.cands = { taps: X.taps.slice(), r }; tryRead(now); continue; }
    lock(now, r, 'shines');
  }
  if (X.lock) { X.lock.pattern = R.patternFromTaps(X.taps).pattern; X.lock.nLast = B.tapPlace(X.lock.n, X.lock.pattern); X.lock.s = +((X.lock.t - h.t) / 1000).toFixed(1); }
  return X;
}
// a lock is right when its place is a shine draw on the true place's lineage (the coin from the true place on)
const lineage = (S, n0) => { const set = new Set([n0]); let s = S[n0], n = n0; for (let i = 0; i < 600; i++) { s = R.adv(s); n++; const sh = s >= R.SHINE_MIN; if (sh) set.add(n - 1); for (let j = 0; j < (sh ? 48 : 24); j++) { s = R.adv(s); n++; } } return set; };
{ const L1 = { events: BL['1653'] }, L2 = { events: BL['1654'] }, T1 = lineage(S1, 18303), T2 = lineage(S2, 12938);
  const a = replay(L1, 'v35'), b = replay(L1, 'v36'), c = replay(L2, 'v35'), d = replay(L2, 'v36');
  console.log('   16:53 v35 ' + JSON.stringify(a.lock) + ' first ' + JSON.stringify(a.first) + '\n   16:53 v36 ' + JSON.stringify(b.lock) + ' first kq ' + (b.first && b.first.kq) + '\n   16:54 v35 ' + JSON.stringify(c.lock) + ' / v36 ' + JSON.stringify(d.lock));
  ok(a.first && !a.first.ns.includes(18303) && a.first.kq === 2 && a.lock && a.lock.n === 18401 && a.lock.s === 21, '2. 16:53 under v35: the first shine\'s silence (2 draws back, kq ' + (a.first && a.first.kq) + ') rules out 18303; the replay locks 18401 at ' + (a.lock && a.lock.s) + ' s after the hand-over, as live (21.0 s)');
  ok(b.first && b.first.ns.includes(18303) && b.first.kq === 1 && b.lock && T1.has(b.lock.n) && b.lock.s < a.lock.s - 3, '2. 16:53 under v36: 18303 kept (kq 1); locks ' + (b.lock && b.lock.n) + ' (the true stream) at ' + (b.lock && b.lock.s) + ' s, ' + (a.lock.s - (b.lock ? b.lock.s : 0)).toFixed(1) + ' s sooner');
  ok(c.lock && d.lock && c.lock.n === 12938 && d.lock.n === 12938 && d.lock.s <= c.lock.s, '2. 16:54: 12938 under both (' + c.lock.s + ' / ' + d.lock.s + ' s)');
  const TRUE = { '1052': 11800, '1056': 11651, '1456': 24682, '1507': 16340, '1534': 6647, '1536': 8688 }, res = [];
  for (const k in TRUE) { const L = F32.logs[k], S = stream(L.events.find(e => e.ev === 'blMsgHandOver').seed, TRUE[k] + 6000), T = lineage(S, TRUE[k]), ex = k === '1052' ? F32.s1051 : null;
    const p = replay(L, 'v35', ex), q = replay(L, 'v36', ex); res.push([k, p.lock, q.lock, !q.lock || T.has(q.lock.n), !p.lock || (q.lock && q.lock.s <= p.lock.s + 0.05)]); }
  console.log('   12-13 carries (v35 / v36): ' + res.map(r => r[0] + ' ' + (r[1] ? r[1].n + '@' + r[1].s : '-') + ' / ' + (r[2] ? r[2].n + '@' + r[2].s : '-')).join(', '));
  ok(res.every(r => r[3] && r[4] && r[2]), '2. the six 12-13 carries under v36: every lock on the true stream, none later than v35 (' + res.map(r => r[0] + (r[2] && r[1] && r[2].s < r[1].s - 0.05 ? ' sooner' : ' same')).join(', ') + ')'); }
// ---- 3. the press read against the bounce count
const coinNext = (S, p0, k) => { let j = p0; while (j < k) j += 1 + (R.adv(S[j]) >= R.SHINE_MIN ? 48 : 24); return j - k; };
const countAt = (S, p0, k) => blBounces(S[k], 0, { coinNext: coinNext(S, p0, k), dmg0: 1, kmax: 28, per: 26 });
const around = (S, p0, k) => { const o = []; for (let e = -4; e <= 4; e++) o.push(countAt(S, p0, k + e)); return o; };
{ const P1 = BL['1653'].find(e => e.ev === 'hcPressRead'), P2 = BL['1654'].find(e => e.ev === 'hcPressRead');
  // the planned frame on the true stream: the only place near the press time with the planned cap
  const near = (S, p0, w, K) => { const o = []; for (let k = w - 40; k <= w + 40; k++) if (countAt(S, p0, k) === K) o.push(k); return o; };
  const wAt = (k, t) => { const W = FX.watch[k]; let best = null; for (const x of W.seeds) { const tp = x[0] / 60 + W.videoToPage; if (!best || Math.abs(tp - t) < Math.abs(best[0] / 60 + W.videoToPage - t)) best = x; } return best[2]; };
  const k1 = near(S1, 18303, wAt('1653', 94.1), 22), k2 = near(S2, 12938, wAt('1654', 175.6), 21);
  ok(k1.join() === '18790' && k2.join() === '13464', '3. the planned frames on the true streams: 16:53 d88 = place ' + k1 + ' (the only 22 within 40 of the press), 16:54 d246 = ' + k2 + ' (the only 21)');
  const c1 = around(S1, 18303, 18790), c2 = around(S2, 12938, 13464), b1 = CNT.pressBand(c1, 4, 22, P1.off), t1 = CNT.pressTruth(c1, 4, 10, P1.off), b2 = CNT.pressBand(c2, 4, 21, P2.off), t2 = CNT.pressTruth(c2, 4, 21, P2.off);
  console.log('   16:53 counts d84..92 ' + c1.join(' ') + ' · 16:54 d242..250 ' + c2.join(' '));
  ok(P1.got === 22 && P1.frame === 88 && !b1.sure && b1.vals.join() === '10,22,10', '3. 16:53: v35 logged "frame 88: got 22" (off ' + P1.off + '); v36\'s band 87..89 gives ' + b1.vals.join(' / ') + ': unsure, no count claimed');
  ok(!t1.agrees && t1.e == null && t1.near.join() === '-1,1' && !t1.none, '3. 16:53: the bounce did 10 (the hide; HP 30 -> 20): frames 87 or 89 on the lock (a tie: said, not learned); the lock was right (1.), the press was a frame off');
  ok(!b2.sure && t2.agrees && t2.e === 0, '3. 16:54: the read ' + P2.off + ' -> frame 246; unsure before the bounce (245 / 247 give ' + c2[3] + ' / ' + c2[5] + '), the bounce\'s 21 confirms 246 (the learned +2.19 stands)');
  const tA = CNT.pressTruth(c2, 4, 17, -1.2), tB = CNT.pressTruth(c2, 4, 11, -0.2);
  ok(tA.e === -2 && !tA.agrees && tB.e == null && tB.near.join() === '-1,1', '3. 16:54\'s counts: a read of 244.8 with a bounce of 17 is frame 244 (one frame within the read\'s error: learned); a read of 245.8 with 11 is 245 or 247 (a tie: not learned)');
  // hc_ext.js hcPressRelearn on a stand-in localStorage
  const store = {}; globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  require(path.join(HC, 'hc_ext.js')); store['hc-pressbias-v2-blooper'] = JSON.stringify([1.2, 1.9, 1.25]);
  const nb = globalThis.hcPressRelearn('blooper', 1.25, 2.77, false), arr = JSON.parse(store['hc-pressbias-v2-blooper']);
  ok(arr.join() === '1.2,1.9,2.77' && Math.abs(nb - (1.2 + 1.9 + 2.77) / 3) < 0.01, '3. hcPressRelearn: the read\'s entry 1.25 replaced by the count\'s 2.77 (offset ' + nb + ')'); }
// ---- 4. Lakilester
{ const E = FX.laki, P = E.filter(e => e.ev === 'hcPressRead'), Pr = E.filter(e => e.ev === 'hcPress');
  console.log('   presses: ' + P.map(p => 'd' + p.d + ' K' + p.K + ' off ' + p.off + ' -> ' + p.frame + ' (' + p.got + ') win ' + p.win.join('..')).join(' | '));
  ok(P.length === 5 && P.every(p => !p.inWin) && P.filter(p => p.win[0] === p.win[1]).length === 4, '4. five beeped presses, none in its window; four windows one frame wide (pS 0.47), the fifth two (0.71)');
  ok(Pr.map(p => p.err).join() === '4.75,0.77,2.48,5.14,2.95' && Pr.filter(p => p.outlier).length === 2, '4. errors against the beep +4.75 / +0.77 / +2.48 / +5.14 / +2.95 (2 outliers): late on all five (offset ' + Pr[0].bias + ' -> ' + Pr[Pr.length - 1].biasNext + ')');
  const pr = E.find(e => e.ev === 'hcPress' && e.t > 360000 && e.t < 361000), bp = E.find(e => e.ev === 'hcMaxBeep' && e.d === 981), back = E.find(e => e.ev === 'hcxCoinBack' && e.t > 361000);
  ok(pr && bp && back && bp.t - pr.t < 2000 && bp.t < back.t, '4. 16:57: Max beeped d981 K11 ' + (bp.t - pr.t) + ' ms after the press\'s read, ' + ((back.t - bp.t) / 1000).toFixed(1) + ' s before the coin was back (Mario still bouncing): v36 holds new series until the coin is back');
  // the bounce from the coin's hide (hc_live.js): the hits counted on the five videos (16:54:58 / 16:56:15 / 16:57:11 / 16:58:17 / 16:59:41)
  require(path.join(HC, 'hc_live.js')); const HCnt = globalThis.__hcLakiHideCount, VIDEO = [6, 6, 10, 11, 9];
  const hides = P.map(p => E.find(e => e.ev === 'hcxCoinBack' && e.t > p.t && e.t - p.t < 20000)), got = hides.map(h => h && HCnt(h.ms));
  ok(got.every((g, i) => g && g.c === VIDEO[i]), '4. the coin\'s hide after each press (' + hides.map(h => h && h.ms).join(' / ') + ' ms) gives ' + got.map(g => g && g.c).join(' / ') + ' hits = the videos\' ' + VIDEO.join(' / ') + ' (res ' + got.map(g => g && g.res).join(' / ') + ')');
  ok(P.map(p => p.got).join() === '5,5,5,7,7' && VIDEO[2] === 10 && VIDEO[3] === 11, '4. v35 read 5 / 5 / 5 / 7 / 7: d806 (10+) and d233 (11+) were hits the read called misses (reads +1.0 and +3.48 late); v36 claims no count from a Laki read (±' + CNT.PRESS_U_BOSS.laki + ' frames) and checks it on the coin\'s hide');
  const L = E.filter(e => e.ev === 'attempt' && e.why === 'lock').map(e => e.t / 1000), backs = E.filter(e => e.ev === 'hcxCoinBack').map(e => e.t / 1000);
  const relock = backs.map(b => { const l = L.find(x => x > b); return l ? +(l - b).toFixed(1) : null; }).filter(x => x != null);
  ok(relock.length >= 3, '4. after each bounce the coin\'s return was followed by a new lock in ' + relock.join(' / ') + ' s (the turns are tracked; the 25 s one spans a 15 s hidden tab)'); }
// ---- 5. Final Bowser phase 2 (boss fb2)
{ const E = FX.fb2['1709'], k = E.find(e => e.ev === 'chargeReadKept'), lk = E.find(e => e.ev === 'chargeLock'), s0 = parseInt(lk.best.seed, 16) >>> 0, at = {};
  let s = s0; for (let i = 0; i < 400; i++) { at[s] = i; s = R.adv(s); }
  const pos = FX.fb2.video1709.map(([f, h]) => at[parseInt(h, 16) >>> 0]);
  ok(k && k.outcome === 'lock' && pos.join() === '48,50,52,56', '5. 17:07: the Super Charge lock ' + lk.best.seed + ' (ratio ' + lk.best.ratio + ') is the console\'s stream: the seed watch on video frames ' + FX.fb2.video1709.map(x => x[0]).join(' / ') + ' sits ' + pos.join(' / ') + ' steps on');
  const E2 = FX.fb2['1712'], nl = E2.find(e => e.ev === 'chargeNoLock'), au = E2.find(e => e.ev === 'hcAuraRead');
  ok(nl && nl.drops >= 0.2 && nl.marioNcc < 0.5 && au && au.state === 'nolock', '5. 17:10: no lock (drops ' + nl.drops + ', Mario\'s match ' + nl.marioNcc + ', best ratio ' + nl.best.ratio + '), nor with the aura (' + au.ratio + ')'); }
// ---- 6. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('(6 skipped: no playwright)'); return done(); }
  if (!fs.existsSync(page)) { console.log('(6 skipped: no page at ' + page + ')'); return done(); }
  const c1 = around(S1, 18303, 18790);
  // a lock whose frame 0 is place 18700: Blooper's counts from it match the true stream's
  const k0 = 18700, nc0 = coinNext(S1, 18303, k0);
  const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 1440, height: 900 } }), errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('hc-blplan-cfg', JSON.stringify({ on: true, hb: 2, mode: 'farm' })); } catch (e) {} });
  await pg.goto('file://' + page); await pg.waitForTimeout(2000);
  const r = await pg.evaluate(async ([s0, nc0, c1]) => {
    const $ = id => document.getElementById(id), set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('change')); }, wait = ms => new Promise(z => setTimeout(z, ms)), SL = () => window.__tot.v106.SLOG;
    const o = { ver: $('ver') && $('ver').textContent }; set('hc-boss', 'blooper'); await wait(300); set('hc-boots', 'normal'); await wait(200); window.__blPlan.newFight('test'); await wait(200);
    const P = window.__hcPage; P.playBeeps = () => true; P.cancelBeeps = () => true;
    window.hcxSetLock('blooper', { t0: performance.now() - 3000, rate: 33.43, cands: [{ w: 1, s: s0, nc: nc0, f0: 0 }] }); await wait(300);
    // the frame with 22 near 90 on this lock (the place 18790)
    const Bb = window.__hc.HC_BOSSES.blooper, st = Bb.states()[0]; let d = null; for (let x = 60; x < 120; x++) if (Bb.bounces(st, x) === 22) { d = x; break; }
    o.d = d; o.cnt = []; for (let e = -4; e <= 4; e++) o.cnt.push(Bb.bounces(st, d + e));
    // the 16:53 press: err 1.25 against the beep, offset 1.67 -> read -0.42
    window.HCCNT.plan = { d, K: 22, src: 'route' }; window.__hcBeepSeries = null;
    window.hcOnPress({ at: performance.now(), tBeep: performance.now() - 300, err: 1.25, bias: 1.67, boss: 'blooper', outlier: false, rate: 33.43, unc: null });
    await wait(300); o.read = SL().filter(e => e.ev === 'hcPressRead').pop(); o.rd1 = ($('hc-count-rd') || {}).textContent || '';
    window.__blPlan.marioBounce(10, 'hide', { ms: 10250 }); await wait(300);
    o.truth = SL().filter(e => e.ev === 'hcPressTruth').pop(); o.rd2 = ($('hc-count-rd') || {}).textContent || '';
    // a unique other frame: read on d (+0.2) but the bounce gives d - 2's count (when it is unique)
    localStorage.setItem('hc-pressbias-v2-blooper', JSON.stringify([1.5, 1.6, 1.87]));
    window.HCCNT.read = null; window.HCCNT.plan = { d: d + 3, K: 22, src: 'route' };
    window.hcOnPress({ at: performance.now(), tBeep: performance.now() - 300, err: 1.87, bias: 1.67, boss: 'blooper', outlier: false, rate: 33.43, unc: null }); await wait(200);
    o.c3 = window.HCCNT.read.counts.slice(); window.__blPlan.newFight('test'); await wait(100);
    window.__blPlan.marioBounce(14, 'hide', { ms: 14000 }); await wait(300); o.truth3 = SL().filter(e => e.ev === 'hcPressTruth').pop(); o.bias3 = JSON.parse(localStorage.getItem('hc-pressbias-v2-blooper'));
    // Max holds a new series between a press and the coin's return (16:57 Lakilester)
    window.__blPlan.newFight('test'); set('hc-mode', 'max'); await wait(200);
    window.hcxSetLock('blooper', { t0: performance.now() - 3000, rate: 33.43, cands: [{ w: 1, s: s0, nc: nc0, f0: 0 }] });
    window.__hcLastPress = { at: performance.now() - 500, err: 1, bias: 1, boss: 'blooper' }; window.__hcCoinBackAt = 0; const n0 = SL().length;
    for (let i = 0; i < 80 && !SL().slice(n0).some(e => e.ev === 'hcMaxAfterPress'); i++) await wait(100);
    o.after = SL().slice(n0).filter(e => /hcMax(AfterPress|Beep)/.test(e.ev)).map(e => e.ev);
    // the fb2 countdown: an "aura is up" note from before, then a fresh lock (the engine's FB2 locked, no T7)
    set('hc-boss', 'fb2'); await wait(300); window.hcxSetLock('blooper', null);
    window.__hcAura.st.msg = 'Bowser\'s blue Star Rod aura is up: (old)'; window.__hcAura.st.t = performance.now() - 30000;
    await wait(300); o.fbOld = ($('hc-count-big') || {}).textContent;
    window.__hcAura.onKept({ prof: 'fb2', result: { outcome: 'lock' } }); await wait(400);
    o.auraAfter = window.__hcAura.st.msg; o.fbNew = ($('hc-count-big') || {}).textContent; o.fbL1 = ($('hc-count-l1') || {}).textContent;
    return o; }, [S1[k0], nc0, c1]);
  console.log('   page: ' + JSON.stringify(Object.assign({}, r, { rd1: r.rd1.slice(0, 260), rd2: r.rd2.slice(0, 400) })).slice(0, 2600));
  ok(+String(r.ver).slice(1) >= 36, '6. the header says ' + r.ver + ' (v36+)');
  ok(r.cnt.join() === c1.join(), '6. the page\'s lock at place 18700 gives the true stream\'s counts around frame ' + r.d + ': ' + r.cnt.join(' '));
  ok(r.read && r.read.got === null && r.read.gotIfExact === 22 && r.read.sure === false && r.read.uncertain === true, '6. hcPressRead: got null (gotIfExact 22, band ' + (r.read && r.read.band) + ' counts ' + (r.read && r.read.bandCounts) + ')');
  ok(/\?/.test(r.rd1) && !/22<\/b> on the lock|: 22 on the lock/.test(r.rd1) && /can't tell these frames apart/.test(r.rd1), '6. the readout claims no count: "' + r.rd1.slice(0, 200) + '"');
  ok(r.truth && r.truth.c === 10 && r.truth.frame === null && r.truth.frames.includes(r.d - 1) && r.truth.frames.includes(r.d + 1) && /the bounce did 10/.test(r.rd2) && new RegExp('frame ' + (r.d - 1) + ' or ' + (r.d + 1) + ', not ' + r.d).test(r.rd2), '6. after the bounce: "' + (r.rd2.match(/the bounce did[^.]*\./) || [''])[0] + '" (hcPressTruth, not learned)');
  ok(r.truth3 && r.truth3.frame === r.d + 2 && r.truth3.errTrue === 0.67 && r.bias3.join() === '1.5,1.6,0.67', '6. a unique other frame relearns the press (' + JSON.stringify(r.truth3) + ' -> offsets ' + JSON.stringify(r.bias3) + ')');
  ok(r.after.includes('hcMaxAfterPress') && !r.after.includes('hcMaxBeep'), '6. Max between a press and the coin\'s return: ' + r.after.join(', '));
  ok(r.fbOld === 'NO PLAN' && r.auraAfter === '' && r.fbNew !== 'NO PLAN', '6. fb2: the old aura note said ' + r.fbOld + '; a fresh fb2 lock clears it (now ' + r.fbNew + ': ' + (r.fbL1 || '').slice(0, 90) + ')');
  ok(!errs.length, '6. no page errors ' + errs.join(' | '));
  await br.close(); done();
})();
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
