/* High Caps v32: the coin spin-phase read (shared/coin_phase.js, Charge Timer v284) in Blooper's coin lock, the late shine at the coin's
 * return, the boots from the bounce's rhythm, Max's aim logged at the lock, the Caps table's Next column always a time.
 * Fixture fixtures/hc32_console_1213e.json: the farm logs 12-13 10:52 / 10:56 (v28), 14:56 / 15:07 (v30), 15:34 / 15:36 (v31, Normal
 * Boots), and the 10:51 clip's spin starts (no read in the v28 logs).
 *  1. the read against the places: each run's true place fits every spin start the read reported (0 misses); the others do not
 *  2. the carry replayed (hand-over -> the first lock, shines / coin back / the read with its live lag of 18.8 frames, ticks every
 *     250 ms) under v31's rules and v32's: lock time, place, and whether it is the true one
 *  3. synthetic carries with read errors: the read's lock is never wrong, and how often it comes before the shines' lock
 *  4. the boots from the bounce (bootsCheck): no warning on the fixtures' bounces; 14:56 (Ultra) read with Normal selected warns
 *  5. the page: the status line's coin read, the Caps table (no "dies first", a time on every row; screenshot), hcMaxPlan at the
 *     lock, the boots warning's Switch button
 * usage: node test_high_caps_hc32.js (TOT_OUT: the build folder; SHOT: the screenshot path) */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname, HC = path.join(H, 'high_caps');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const FX = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'hc32_console_1213e.json'), 'utf8')), LG = FX.logs;
const R = require(path.join(H, 'pmrng_core.js')); require(path.join(HC, 'bl_charge.js')); const B = globalThis.__blCharge;
const BPL = require(path.join(HC, 'bl_plan.js'));
const LAG_F = 18.8;
const startsOf = (L, extra) => { const o = []; for (const e of L.events) if (e.ev === 'coinPhaseDraws') for (const [t, d, s] of e.starts) o.push({ t, draw: d < 0 ? null : !!d, shine: s < 0 ? null : !!s, c: e.conf });
  if (extra) for (const [t, d, s, c] of extra) o.push({ t, draw: d < 0 ? null : !!d, shine: s < 0 ? null : !!s, c }); return o; };
const seedAt = (L, n) => { let s = parseInt(L.events.find(e => e.ev === 'blMsgHandOver').seed, 16) >>> 0; for (let i = 0; i < n; i++) s = R.adv(s); return s; };
// ---- 1. the read against the places (from the first tap to tEnd: before the next action)
{ const rows = [['1456', 95271, 111600, 24682, [24648, 24711, 24666]], ['1507', 750670, 826000, 16340, [16305]], ['1534', 37268, 52600, 6647, [6664, 6721, 6617]],
    ['1536', 122982, 138000, 8688, [8625]], ['1052', 58457, 67177, 11800, [11741, 11773]]];
  for (const [k, tap1, tEnd, nT, nO] of rows) { const L = LG[k], st = startsOf(L, k === '1052' ? FX.s1051 : null).filter(x => x.t >= tap1 - 30 && x.t <= tEnd), rate = 33.43;
    const E = st.map(x => ({ f: (x.t - tap1) / rate, d: x.draw, s: x.shine, c: x.c })), fT = B.blCphFit(R, seedAt(L, nT), E), fO = nO.map(n => B.blCphFit(R, seedAt(L, n), E).miss);
    ok(fT.miss === 0 && fT.off === 0 && fT.n >= 10 && fO.every(m => m >= 2), '1. ' + k + ': the true place ' + nT + ' fits all ' + fT.n + ' spin-start reads (0 misses, none off the grid); the other places ' + nO.join(', ') + ' miss ' + fO.join(', ')); } }
// ---- 2. the carry replayed
function replay(L, mode, extra) {
  const E = L.events, ho = E.findIndex(e => e.ev === 'blMsgHandOver'), h = E[ho], end = E.findIndex((e, i) => i > ho && (e.ev === 'chargeLock' || e.ev === 'blMsgHandOver')), E2 = E.slice(ho + 1, end < 0 ? E.length : end);
  const cr = E.filter(e => e.ev === 'consoleRate').pop(), rate = cr ? cr.est : 33.43, rs = E2.find(e => e.ev === 'blChResync'), sh0 = E2.find(e => e.ev === 'shine' && e.t >= rs.t);
  const ch = { seed: parseInt(h.seed, 16) >>> 0, t0: sh0.at - (rs.F + 6) * rate, rate, msg: true }, anchor = { F: h.F, n: h.n, hide: false, span: h.span, msg: true }, items = [];
  for (const e of E2) { if (e.ev === 'shine') items.push({ arr: e.t, k: 'shine', at: e.at }); else if (e.ev === 'hcxCoinBack') items.push({ arr: e.t - 0.5, k: 'back', ms: e.ms }); else if (e.ev === 'blChQuietOff') items.push({ arr: e.t, k: 'qoff' }); }
  const starts = startsOf(L, extra).map(s => Object.assign({ arr: s.t + LAG_F * rate }, s)), locks = E.filter(e => e.ev === 'coinPhaseLock').map(e => e.at);
  for (let t = h.t; t < E2[E2.length - 1].t; t += 250) items.push({ arr: t + 0.25, k: 'tick' });
  items.sort((a, b) => a.arr - b.arr);
  const X = { taps: [], cands: null, visFrom: null, readFrom: null, qOff: null, lock: null, vetoes: 0, reads: 0 };
  const restart = t => { X.taps = t == null ? [] : [t]; X.cands = null; X.visFrom = null; X.readFrom = t == null ? null : t - 2 * rate; };
  const readE = (now, taps) => { if (mode !== 'v32' || !taps.length) return null; let lt = null; for (const a of locks) if (a <= now) lt = a; const from = Math.max(X.readFrom != null ? X.readFrom : taps[0] - 2 * rate, lt != null ? lt - 60 * rate : -Infinity);
    const o = starts.filter(s => s.arr <= now && s.t >= from && s.c >= 0.8).map(s => ({ f: (s.t - taps[0]) / rate, d: s.draw, s: s.shine, c: s.c })); return o.length ? o : null; };
  const lock = (now, r, by) => { if (mode === 'v32' && by !== 'read' && r.seeds.length === 1 && X.taps.length <= 3) { const Ev = readE(now, X.taps); if (Ev && B.blCphFit(R, r.seeds[0], Ev).miss >= 3) { X.vetoes++; X.cands = { taps: X.taps.slice(), r }; return; } }
    X.lock = { t: now, n: r.ns[0], taps: X.taps.length, by }; };
  const tryRead = now => { const c = X.cands; if (!c) return; const Ev = readE(now, c.taps); if (!Ev) return; const pk = B.blCphPick(R, c.r, Ev, c.taps.length); X.reads++; if (pk && pk.ok) lock(now, { seeds: [pk.seed], ns: [pk.n] }, 'read'); };
  for (const it of items) {
    if (X.lock) break; const now = it.arr;
    if (it.k === 'back') { if (it.ms == null || it.ms >= 800) { const keep = mode === 'v32' ? X.taps.filter(x => x >= now - B.BL_BACK_KEEP_MS && x <= now) : []; X.taps = keep; X.cands = null; X.visFrom = now - 900; X.readFrom = X.visFrom; if (keep.length) X.readFrom = Math.min(X.readFrom, keep[0] - 2 * rate); } continue; }
    if (it.k === 'qoff') { if (X.taps.length) X.qOff = X.taps[X.taps.length - 1]; continue; }
    if (it.k === 'tick') { const c = X.cands; if (!c) continue;
      if (!(X.qOff != null && X.qOff === X.taps[X.taps.length - 1])) { const el = (now - c.taps[c.taps.length - 1]) / rate, keep = [], ns = []; c.r.seeds.forEach((s, i) => { if (B.blQuietOk(R, s, c.r.pattern, el)) { keep.push(s); ns.push(c.r.ns[i]); } });
        if (keep.length !== c.r.seeds.length) { if (!keep.length) { restart(null); continue; } c.r = Object.assign({}, c.r, { seeds: keep, ns }); if (keep.length === 1 && X.taps.length >= 3) { lock(now, c.r, 'quiet'); if (X.lock) break; } } }
      tryRead(now); continue; }
    const t = it.at;
    if (X.taps.length) { const g = (t - X.taps[X.taps.length - 1]) / rate, k = Math.round((g - 48) / 24); if (k < 0 || Math.abs(g - (48 + 24 * k)) > Math.max(3, 0.01 * g)) continue; }
    X.taps.push(t); let r = B.blChargeResync(R, ch, X.taps, X.visFrom, anchor);
    if (r.error) { restart(t); continue; } 
    if (!r.seeds.length) { restart(t); continue; }
    if (r.seeds.length > 1 || X.taps.length < 3) { X.cands = { taps: X.taps.slice(), r }; tryRead(now); continue; }
    lock(now, r, 'shines');
  }
  // the lock's place on the stream at its last tap (tapPlace), to compare places found from different first shines
  if (X.lock) { X.lock.pattern = R.patternFromTaps(X.taps).pattern; X.lock.nLast = B.tapPlace(X.lock.n, X.lock.pattern); X.lock.ho = h.t; }
  return X;
}
{ // the true places' lineage, as the stream place of a shine draw seen in that run (n before the draw at the tap t)
  const TRUE = { '1052': [58457, 11800], '1056': [214052, 11651], '1456': [95271, 24682], '1507': [750670, 16340], '1534': [37268, 6647], '1536': [122982, 8688] };
  const onLine = (k, X) => { const [, n0] = TRUE[k]; let n = n0; const L = LG[k], s0 = seedAt(L, 0); // walk the true lineage's draws and see if X's lock place is one of its shine draws
    let s = seedAt(L, n0), f = 0; const shines = new Set(); for (let i = 0; i < 4000; i++) { const before = n; s = R.adv(s); n++; const sh = s >= R.SHINE_MIN; if (sh) shines.add(before); const st = sh ? 48 : 24; for (let j = 0; j < st; j++) s = R.adv(s); n += st; } void s0; void f;
    return X.lock && (X.lock.n === n0 || shines.has(X.lock.n)); };
  const res = {};
  for (const k of ['1052', '1056', '1456', '1507', '1534', '1536']) { const L = LG[k], ex = k === '1052' ? FX.s1051 : null; res[k] = {};
    for (const m of ['v31', 'v32']) { const X = replay(L, m, ex); res[k][m] = X.lock ? { s: +((X.lock.t - X.lock.ho) / 1000).toFixed(1), n: X.lock.n, by: X.lock.by, taps: X.lock.taps, right: onLine(k, X), vetoes: X.vetoes } : null; }
    console.log('   ' + k + ': ' + JSON.stringify(res[k])); }
  const logLock = k => { const L = LG[k], e = L.events.find(x => x.ev === 'blChLock'), h = L.events.find(x => x.ev === 'blMsgHandOver'); return e ? { s: +((e.t - h.t) / 1000).toFixed(1), n: e.n } : null; };
  ok(res['1507'].v31.n === 16340 && res['1507'].v31.s === logLock('1507').s && res['1534'].v31.n === 6869 && res['1536'].v31.n === 8688 && !res['1456'].v31, '2. the replay reproduces the live v31 / v30 carries: 15:07 16340 at ' + res['1507'].v31.s + ' s, 15:34 6869, 15:36 8688, 14:56 no lock');
  ok(['1052', '1056', '1456', '1507', '1534', '1536'].every(k => !res[k].v32 || res[k].v32.right), '2. v32 locks only true places (every lock on the true stream: 10:51 11800 by the clip\'s read, 10:56 11651, 14:56 24682, 15:07 16340, 15:34 6647, 15:36 8688)');
  ok(res['1456'].v32 && res['1456'].v32.n === 24682 && res['1456'].v32.s < 15, '2. 14:56: v32 locks the carry (24682, ' + (res['1456'].v32 && res['1456'].v32.s) + ' s after the hand-over); v30/v31 never did (the late shine at the coin back was dropped and its draw counted as silence)');
  ok(res['1534'].v32 && res['1534'].v32.n === 6647 && res['1534'].v32.right && res['1534'].v32.s < res['1534'].v31.s - 6, '2. 15:34: v32 locks 6647 at ' + res['1534'].v32.s + ' s (the same stream as v31\'s 6869, found ' + (res['1534'].v31.s - res['1534'].v32.s).toFixed(1) + ' s sooner)');
  ok(['1052', '1056', '1507', '1536'].every(k => res[k].v32 && res[k].v31 && res[k].v32.s <= res[k].v31.s && res[k].v32.n === res[k].v31.n && !res[k].v32.vetoes), '2. 10:51 / 10:56 / 15:07 / 15:36: the same lock and time as v31 (the read agrees: no veto; it holds no more than the shines and their silence did)'); }
// ---- 3. synthetic carries: a true place in a window of 135, the read with a 3% chance of reading a spin wrong
{ let rs = 12345; const rnd = () => (rs = (Math.imul(rs, 1103515245) + 12345) >>> 0) / 4294967296;
  let runs = 0, readLocks = 0, wrong = 0, wrongShines = 0, sooner = 0, gain = 0, nolock = 0;
  for (let trial = 0; trial < 120; trial++) {
    const seed0 = (rnd() * 4294967296) >>> 0, n0 = 300 + Math.floor(rnd() * 200); let s = seed0; for (let i = 0; i < n0; i++) s = R.adv(s);
    // the coin from frame 0 (a draw), 90 spin starts: types and draws, the stream place before each draw
    const sp = []; let next = 0, st = s, n = n0; for (let j = 0; j < 90; j++) { if (j === next) { const before = st, nb = n; st = R.adv(st); n++; const sh = st >= R.SHINE_MIN; sp.push({ j, draw: true, sh, before, nb }); next = j + (sh ? 2 : 1); const k = sh ? 48 : 24; for (let i = 0; i < k; i++) st = R.adv(st); n += k; } else sp.push({ j, draw: false, sh: false }); }
    const first = sp.find(x => x.j >= 4 && x.sh); if (!first) continue; runs++;
    const rate = 33.43, T = j => 10000 + j * 24 * rate, tap1 = T(first.j), lo = first.nb - 60 - Math.floor(rnd() * 60), hi = lo + 135;
    const reads = sp.map(x => ({ t: T(x.j), d: x.j === 0 ? null : sp[x.j - 1].draw ? !sp[x.j - 1].sh : false, s: x.sh, c: 0.95 }));
    for (const r of reads) if (rnd() < 0.03) { if (r.s != null) r.s = !r.s; }     // a wrong read of a spin (its shine; the next start's draw follows the truth)
    let taps = [], cands = null, lockAt = null, lockBy = null, lockN = null; const shineLock = { t: null, n: null };
    for (let j = first.j; j < 90 && !(lockAt && shineLock.t); j++) {
      const now = T(j) + 10 * rate; const x = sp[j];
      if (x.sh) { taps.push(T(j)); const pat = R.patternFromTaps(taps).pattern, out = R.resync(seed0, pat, hi, 512, lo).filter(o => true); cands = { seeds: out.map(o => o.seed >>> 0), ns: out.map(o => o.n), lo, hi };
        if (cands.seeds.length === 1 && taps.length >= 3 && shineLock.t == null) { shineLock.t = now; shineLock.n = cands.ns[0]; } }
      if (!cands || lockAt) continue;
      const E = reads.filter(r => r.t + LAG_F * rate <= now + 24 * rate && r.t >= T(Math.max(0, first.j - 6))).map(r => ({ f: (r.t - tap1) / rate, d: r.d, s: r.s, c: r.c }));
      const pk = B.blCphPick(R, cands, E, taps.length); if (pk && pk.ok) { lockAt = now; lockBy = 'read'; lockN = pk.n; }
    }
    if (shineLock.t != null && shineLock.n !== first.nb) wrongShines++;
    if (lockAt) { readLocks++; if (lockN !== first.nb) wrong++; if (shineLock.t == null || lockAt < shineLock.t) { sooner++; gain += ((shineLock.t || lockAt) - lockAt) / 1000; } }
    else if (shineLock.t == null) nolock++;
  }
  ok(runs >= 100 && wrong === 0, '3. ' + runs + ' synthetic carries (window 135, 3% of spins read wrong): ' + readLocks + ' read locks, ' + wrong + ' wrong; ' + sooner + ' before the 3-shine lock (' + (sooner ? (gain / sooner).toFixed(1) : 0) + ' s sooner on average); shines-only wrong ' + wrongShines + ', neither locked ' + nolock); }
// ---- 4. the boots from the bounce
{ const all = []; for (const k in LG) for (const e of LG[k].events) if (e.ev === 'blPlanBounce' && e.ms) { const pr = LG[k].events.filter(x => x.ev === 'hcPressRead' && x.t < e.t && e.t - x.t < 30000).pop(); all.push([k, e.ms, pr ? pr.got : null]); }
  const sel = k => (k === '1456' ? 'ultra' : 'normal'), r = all.map(([k, ms, got]) => [k, ms, BPL.bootsCheck(ms, 33.43, sel(k), got)]);
  ok(all.length >= 4 && r.every(x => x[2].ok), '4. no boots warning on the fixtures\' ' + all.length + ' bounces (' + r.map(x => x[0] + ' ' + x[2].c + ' hits res ' + x[2].res).join(', ') + ')');
  const w = BPL.bootsCheck(9634, 33.43, 'normal', null), w2 = BPL.bootsCheck(11417, 33.43, 'normal', 11);
  ok(!w.ok && w.to === 'ultra' && w.cTo === 9 && w2.ok, '4. 14:56\'s 9-hit bounce (Ultra) read with Normal selected warns "Ultra" (' + w.res + ' vs ' + w.resTo + '); a press read agreeing with the selected count keeps it quiet'); }
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('(5 skipped: no playwright)'); return done(); }
  if (!fs.existsSync(page)) { console.log('(5 skipped: no page at ' + page + ')'); return done(); }
  const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 1440, height: 900 } }), errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('hc-blplan-cfg', JSON.stringify({ on: true, hb: 2, mode: 'farm' })); } catch (e) {} });
  await pg.goto('file://' + page); await pg.waitForTimeout(2000);
  const r = await pg.evaluate(async () => {
    const $ = id => document.getElementById(id), set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('change')); }, wait = ms => new Promise(z => setTimeout(z, ms));
    const o = {}; set('hc-boss', 'blooper'); await wait(300); set('hc-boots', 'ultra'); await wait(200); window.__blPlan.newFight('test'); await wait(300);
    const P = window.__hcPage; P.playBeeps = () => true; const SL = () => window.__tot.v106.SLOG;
    o.ver = $('ver') && $('ver').textContent;
    // the Super Charge (first hit 6: Blooper dies at bounce 15) and a lock: every Caps row shows a time, none "dies first"
    window.BLX.plus = [3]; window.__hcStratSetDmg(); const t0 = performance.now();
    window.hcxSetLock('blooper', { t0: performance.now() - 3000, rate: 33.427, cands: [{ w: 1, s: 0x82a40b2c, nc: 5, f0: 0 }] });
    for (let i = 0; i < 40 && !SL().some(e => e.ev === 'hcMaxPlan'); i++) await wait(100);
    const pl = SL().find(e => e.ev === 'hcMaxPlan'); o.plan = pl && { K: pl.K, from: pl.from, ms: Math.round(pl.t - t0) };
    for (let i = 0; i < 60 && !window.HCMAX.done; i++) await wait(100); await wait(800); try { window.hcCapsRender(); } catch (e) {}
    o.rows = [...document.querySelectorAll('#hc-caps tbody tr[data-cap]')].map(tr => [+tr.dataset.cap, tr.cells[4].textContent]); o.caps = $('hc-caps').textContent;
    return o; });
  if (process.env.SHOT !== '0') { const el = await pg.$('#hc-side'); const shot = process.env.SHOT || path.join(path.dirname(page), 'hc32_caps.png'); if (el) await el.screenshot({ path: shot }); console.log('   screenshot (locked, Super Charge: the kill at 15): ' + shot); }
  Object.assign(r, await pg.evaluate(async () => {
    const $ = id => document.getElementById(id), set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('change')); }, wait = ms => new Promise(z => setTimeout(z, ms));
    const o = {}, SL = () => window.__tot.v106.SLOG;
    // the status line with the coin read (a read lock as bl_charge.js leaves it)
    window.__hcCph().locked = true; window.BLX.ch = { seed: 1, t0: 0, rate: 33.43, msg: true }; window.BLX.cph = { reads: 14, m: 9, places: 3, lead: 6647, ok: false, others: [4, 1], bound: 0.3 };
    o.status = window.hcxStatus ? window.hcxStatus().replace(/<[^>]+>/g, '') : '';
    // the boots warning: a 9-hit bounce on Ultra's rhythm with Normal selected
    window.hcxSetLock('blooper', null); window.BLX.ch = null; window.BLX.cph = null; window.BLX.plus = []; set('hc-boots', 'normal'); await wait(200); window.__blPlan.newFight('test'); await wait(200);
    window.__blPlan.marioBounce(9, 'hide', { ms: 9634 }); window.__blPlan.BP.bootsWarn = Object.assign({ ms: 9634 }, window.__blPlan.bootsCheck(9634, 33.43, 'normal', null)); window.__hc.hcShow(); await wait(300);
    o.warn = ($('hc-boots-warn') || {}).textContent || ''; const btn = document.querySelector('[data-hc-boots-switch]'); if (btn) btn.click(); await wait(300);
    o.after = { boots: $('hc-boots').value, hp: window.BLPLAN.hp, log: SL().filter(e => e.ev === 'blBootsSwitch').map(e => [e.from, e.to, e.c, e.hp]) };
    return o; }));
  console.log('   page: ' + JSON.stringify(Object.assign({}, r, { caps: undefined })).slice(0, 1800));
  ok(+String(r.ver).slice(1) >= 32, '5. the header says ' + r.ver + ' (v32+)');
  ok(r.plan && r.plan.ms < 1500, '5. Max\'s aim is logged (hcMaxPlan) ' + (r.plan && r.plan.ms) + ' ms after the lock (' + JSON.stringify(r.plan) + ')');
  ok(!/dies first/.test(r.caps) && r.rows.length >= 10 && r.rows.every(x => /\d/.test(x[1])), '5. the Caps table: no "dies first", every row has a time: ' + r.rows.map(x => x[0] + ' ' + x[1]).join(' | '));
  ok(r.rows.filter(x => x[0] > 15).every(x => /\d+:\d\d · \d+%|~/.test(x[1])) && /kills/.test(r.caps), '5. rows past the kill (15) show the time and odds with a "kills" note (or the expected wait past the scan)');
  ok(/coin: phase locked - 14 spin starts read \(9 sure draws\); 1 of 2 other places ruled unlikely; waiting for shines to confirm/.test(r.status), '5. the status line: ' + (r.status.match(/coin:[^.]*/) || [''])[0]);
  ok(/looked like Ultra Boots/.test(r.warn) && r.after.boots === 'ultra' && r.after.log.length === 1 && r.after.log[0][3] === 30 - 12, '5. the boots warning: "' + r.warn.slice(0, 120) + '"; Switch -> Ultra, the 9-hit bounce booked again from first hit 3 (12 damage, not 9) (Blooper ' + r.after.hp + ' HP)');
  ok(!errs.length, '5. no page errors ' + errs.join(' | '));
  await br.close(); done();
})();
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
