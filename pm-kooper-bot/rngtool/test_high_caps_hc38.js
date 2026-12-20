/* High Caps v38: the 12-19 console session (fixtures/hc38_console_1219.json: Lakilester 15:57 - it holds all of 15:56 -, Blooper 15:59 /
 * 16:02 / 16:05, Final Bowser phase 2 Super Charge 16:09 / 16:11).
 *  1. Lakilester's press clock: on the four true locks the read frame never gives the bounce's count; one shift of +1.84..+2.43 frames
 *     puts all four on a frame that does (0 fits none); HC_PRESS_SHIFT.laki is inside it. Lock 4 re-found from its 10 flowers (one
 *     state, its counts = the page's to a frame). Blooper's two reads with the same clock rules sit on their counts' frames.
 *  2. The lock gate replayed on the log's own events (flower checks, coin shines, beeps): the two false locks (6 flowers / 90 states and
 *     7 flowers / 3 states) are dropped before the beeps they got in v37; the four true ones confirmed before theirs; the 12-17 locks too.
 *     Then hc_live.js itself: unconfirmed -> confirmed by two later flowers / a later coin shine, a false lock dropped, doubt = no beeps.
 *  3. Blooper's offset: the two presses this session (err 0, -1.12) against the old +1.41 / +1.19 - the recent ones count.
 *  4. Max: the realistic spread (hc_core.js hcRealSd / hcPDFor), the one-frame window's real chance, plain words, Best chance skipping
 *     one-frame windows; the 16:02 press 14 s before its beep was never read.
 *  5. Phase 2 Super Charge: why there were no beeps (16:09 no read, 16:11 locked but waiting for the turn), in words (hc_max noPlanWhy).
 *  6. The page (TOT_OUT): header v38, the gate and the shift in the page.
 * usage: node test_high_caps_hc38.js */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname, HC = path.join(H, 'high_caps');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const FX = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'hc38_console_1219.json'), 'utf8')).logs;
const store = {}; globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, clear: () => { for (const k in store) delete store[k]; } };
const G = globalThis; require(path.join(HC, 'hc_ext.js')); const LM = require(path.join(HC, 'laki_model.js')); G.LAKI_MODEL = LM;
const MAX = require(path.join(HC, 'hc_max.js'));
const LE = FX.laki_1557.events, ev = (E, n) => E.filter(e => e.ev === n);

// ---- 1. the press clock
const truths = ev(LE, 'hcPressTruth'), reads = ev(LE, 'hcPressRead');
const good = truths.filter(t => !t.none).map(t => { const r = reads.filter(x => x.d === t.d && x.t < t.t).pop(); return { d: t.d, c: t.c, off: r.off, read: r.frame, frames: t.frames }; });
ok(good.length === 4 && good.every(g => !g.frames.includes(g.read)), '1. four true-lock presses (d ' + good.map(g => g.d).join(', ') + '): the read frame never gives the bounce\'s count (' + good.map(g => g.read + ' vs ' + g.c + ' on ' + g.frames.join('/')).join('; ') + ')');
const fits = s => good.every(g => g.frames.includes(g.d + Math.round(g.off + s)));
const grid = []; for (let s = -4; s <= 4.0001; s += 0.01) if (fits(s)) grid.push(+s.toFixed(2));
ok(!fits(0) && grid.length && grid[0] > 1.8 && grid[grid.length - 1] < 2.5 && grid.every((x, i) => !i || x - grid[i - 1] < 0.011), '1. one shift fits all four: +' + grid[0] + '..+' + grid[grid.length - 1] + ' frames (none other in -4..+4; 0 fits none)');
// v39 (test_hc39_laki_clock.js): each of these counts also fits a frame group ~2 before the read, and the 12-20 presses (videos) take that one;
// the page's shift is now -1.9 (window.__hcLakiShift38: v38's 2.1, checked here)
ok(2.1 >= grid[0] && 2.1 <= grid[grid.length - 1] && G.HC_PRESS_SHIFT.laki === -1.9, '1. v38\'s shift 2.1 is inside it: the reads land on ' + good.map(g => g.d + Math.round(g.off + 2.1)).join(', ') + ' (superseded in v39 by -1.9)');
const bl = [['blooper_1559', 335], ['blooper_1605', 550]].map(([k, d]) => { const E = FX[k].events, r = ev(E, 'hcPressRead').find(x => x.d === d), t = ev(E, 'hcPressTruth').find(x => x.d === d); return { d, off: r.off, frames: t.frames }; });
ok(bl.every(b => b.frames.some(f => Math.abs(f - (b.d + b.off)) <= 1)), '1. Blooper (same shine clock, same 250 ms): the reads ' + bl.map(b => (b.d + b.off).toFixed(2) + ' -> ' + b.frames.join('/')).join(', ') + ' sit on their counts\' frames (no shift)');
{ // the clock itself: frameNow / pressT move together by the shift, Blooper's do not
  G.hcxSetLock('laki', { t0: 1000, rate: 33.43, cands: [{ s: 1, nf: 0, nc: 0, f0: 0 }] }); G.hcxSetLock('blooper', { t0: 1000, rate: 33.43, cands: [{ s: 1, nc: 0, f0: 0 }] }); G.__hcNoPressBias = true; G.__hcLakiShift38 = true;
  const B = G.HCX_BOSSES, t = B.laki.pressT(100);
  ok(Math.abs(t - (1000 + (100 - 2.1) * 33.43)) < 1e-6 && Math.abs(B.laki.frameNow(t) - 100) < 1e-9 && Math.abs(B.blooper.pressT(100) - (1000 + 100 * 33.43)) < 1e-6, '1. Lakilester\'s beeps for frame d come 2.1 frames earlier (frameNow / pressT inverse), Blooper\'s unchanged');
  G.__hcNoPressBias = false; delete G.__hcLakiShift38; G.hcxSetLock('laki', null); G.hcxSetLock('blooper', null); }
if (!process.env.HC38_FAST) { // lock 4 (281373, 10 flowers, 1 state) re-found from its flowers: the page's counts, to a frame
  const S = require(path.join(HC, 'laki_search.js')), T0 = 266729, rate = 33.43;
  const obs = [[84, 27], [117, 185], [140, 117], [180, 119], [219, 172], [241, 9], [265, 93], [300, 52], [338, 189], [375, 60]].map(([f, x]) => ({ f, x, z: null }));
  const coins = ev(LE, 'shine').filter(e => e.at > 266728 && e.at < 281373).map(e => Math.round((e.at - T0) / rate) - 6);
  const r = S.lakiFastSearch(obs, { coins }), c = r.cands[0];
  const cnt = c ? [1062, 1063, 1064, 1065, 1066].map(f => LM.bounces({ s: c.s, nf: c.nf, nc: c.nc }, c.f0, f, 1, Infinity, 26)) : [];
  ok(r.cands.length === 1 && cnt.slice(0, 3).join() === '4,11,5', '1. lock 4 re-found from its 10 flowers: one state; its counts on 1062..1066 = ' + cnt.join(', ') + ' (the page\'s 1063..1065 = 4, 11, 5: the same state, one frame apart in numbering)'); }

// ---- 2. the gate on the log's events
function gate(E) { const out = [];
  E.forEach((L, i) => { if (!(L.ev === 'hcxLakiSearch' && L.cands > 0 && L.cands <= 128 && !L.doubt)) return;
    const fl = E.filter(e => e.ev === 'hcxFlower' && e.t <= L.t - (L.ms || 0)); if (!fl.length) return;
    let k0 = fl.length - 1; while (k0 > 0 && fl[k0].n !== 1) k0--; const obsLast = Math.max(...fl.slice(k0).map(e => e.f));
    let runF = -1e9, runs = null, conf = null, drop = null, beep = null;
    for (const e of E.slice(i + 1)) {
      if ((e.ev === 'hcxLakiSearch' && e.cands > 0 && !e.doubt) || (e.ev === 'hcxCoinBack' && e.ms > 3000) || e.ev === 'hcxLakiSearchStale') break;
      if (e.ev === 'hcxLakiFlowerCheck' && !conf && !drop) { if (!runs || runs.length !== e.misses.length) runs = e.misses.map(() => 0);
        const post = e.f > obsLast + 3 && e.f > runF + 10; if (post) runF = e.f; e.misses.forEach((m, k) => { if (post) runs[k] = m === 0 ? runs[k] + 1 : 0; });
        if (post && runs.some(r => r >= 2)) conf = { dt: e.t - L.t, by: 'flowers' };
        const keep = e.misses.map((m, k) => (m < e.lim ? k : -1)).filter(k => k >= 0); if (!keep.length && !conf) drop = { dt: e.t - L.t }; else runs = keep.map(k => runs[k]); }
      if (e.ev === 'hcxLakiCoin' && e.t > L.t + 5 && Math.abs(e.fm - e.p) <= 1.5 && !conf && !drop) conf = { dt: e.t - L.t, by: 'coin' };
      if (e.ev === 'hcMaxBeep' && !beep) beep = { dt: e.t - L.t, d: e.d }; }
    out.push({ t: L.t, obs: L.obs, cands: L.cands, conf, drop, beep }); }); return out; }
const gt = gate(LE), fmt = g => g.t + ' (' + g.obs + ' flowers, ' + g.cands + ' states): ' + (g.conf ? 'confirmed by ' + g.conf.by + ' +' + g.conf.dt + ' ms' : g.drop ? 'dropped +' + g.drop.dt + ' ms' : 'unconfirmed') + (g.beep ? ', v37 beeped +' + g.beep.dt + ' ms' : '');
console.log('   ' + gt.map(fmt).join('\n   '));
const F1 = gt.find(g => g.t === 241867), F2 = gt.find(g => g.t === 262491);
ok(F1 && F2 && F1.drop && F2.drop && F1.drop.dt < F1.beep.dt && F2.drop.dt < F2.beep.dt, '2. the false locks are dropped before the beeps v37 gave them (d' + F1.beep.d + ' +' + F1.drop.dt + ' < +' + F1.beep.dt + ' ms; d' + F2.beep.d + ' +' + F2.drop.dt + ' < +' + F2.beep.dt + ' ms)');
const TL = gt.filter(g => [206226, 281373, 319264, 383219].includes(g.t));
ok(TL.length === 4 && TL.every(g => g.conf && g.conf.dt < g.beep.dt), '2. the four true locks are confirmed before their beeps (+' + TL.map(g => g.conf.dt).join(' / +') + ' ms)');
{ const U = '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/', fn = ['3e668554-HighCaps-v35-laki-2026-12-17_16-55-52.json', '1960a707-HighCaps-v35-laki-2026-12-17_16-58-33.json'];
  if (fn.every(f => fs.existsSync(U + f))) { const g = fn.map(f => gate(JSON.parse(fs.readFileSync(U + f, 'utf8')).events)), all = [].concat(...g);
    console.log('   12-17: ' + all.map(fmt).join(' | '));
    const hit = all.find(x => x.t === 416143);     // d233: the 11, a hit
    ok(all.length >= 3 && all.every(x => x.conf) && hit && hit.conf.dt < 1500, '2. 12-17 (true locks): all confirmed (+' + all.map(x => x.conf.dt).join(' / +') + ' ms); the d233 11 lock by its coin +' + (hit && hit.conf.dt) + ' ms, its series ~1.1 s shorter, still before the press'); }
  else console.log('(12-17 logs not here: skipped)'); }
{ // hc_live.js's own gate (a true state's flowers, and a state that misses them)
  let lockNow = null; const setLock = G.hcxSetLock; G.hcxSetLock = (id, l) => { lockNow = l; setLock(id, l); };
  const API = require(path.join(HC, 'hc_live.js'));
  const c0 = { s: 0x1234abcd, nf: 0, nc: 7, f0: 0, w: 1, run: 0 }, S = { s: c0.s, nf: 0, nc: 7 }, fl = []; for (let f = 0; f < 900; f++) { const x = LM.idle(S, f); if (x) fl.push({ f: x.f, x: x.x }); }
  const rate = 33.43, T0 = 1000, mk = () => { const L = { t0: T0, rate, cands: [Object.assign({}, c0)], anch: [], canch: [], unconf: true, obsLast: fl[5].f }; G.hcxSetLock('laki', L); return L; };
  let L = mk(); API.hcxLakiPrune1(L, Object.assign({ lifeSeen: 60 }, fl[4]), T0, rate);
  ok(L.unconf && G.hcLockReady('laki').why === 'unconfirmed', '2. a fresh lock: not ready (' + G.hcLockReady('laki').msg.slice(0, 60) + '…); its own flowers do not confirm it');
  API.hcxLakiPrune1(L, Object.assign({ lifeSeen: 60 }, fl[6]), T0, rate); const one = L.unconf;
  API.hcxLakiPrune1(L, Object.assign({ lifeSeen: 60 }, fl[7]), T0, rate);
  ok(one && !L.unconf && G.hcLockReady('laki').ok, '2. two later flowers on its state confirm it (ready)');
  L = mk(); const bad = o => ({ f: o.f, x: (o.x + 120) % 250, lifeSeen: 60 }); for (let i = 6; i < 9; i++) API.hcxLakiPrune1(L, bad(fl[i]), T0, rate);
  ok(lockNow === null && !G.HCX.laki, '2. an unconfirmed lock whose states miss 3 later flowers is dropped (not kept doubtful)');
  L = mk(); L.unconf = false; for (let i = 6; i < 9; i++) API.hcxLakiPrune1(L, bad(fl[i]), T0, rate);
  ok(L.doubt > 0 && G.hcLockReady('laki').why === 'doubt' && /Lock lost/.test(G.hcLockReady('laki').msg), '2. a confirmed lock that misses 3 is kept doubtful - and not ready: "' + G.hcLockReady('laki').msg.slice(0, 70) + '…"');
  L = mk(); const sh = API.lakiShines(c0, 400); const t = T0 + (sh[2] + 6) * rate;
  API.hcxLakiCoinAnchor(sh[2], false, T0, rate); const before = G.HCX.laki.unconf; API.hcxLakiCoinAnchor(sh[3], true, T0, rate);
  ok(before && !G.HCX.laki.unconf, '2. a coin shine the search used does not confirm; one seen after the lock on its frame does (frames ' + sh[2] + ', ' + sh[3] + ')');
  // the anchored re-find after the first bounce: attempt 1's state (re-found from its 7 flowers: d848's counts 9 / 5 / 4 / 5 as the page's)
  // and the 238695 window 132 / 171 / 193 / 231 / 268 - its head flower (x 91, seen 35) misread
  G.lakiCheck = require(path.join(HC, 'laki_search.js')).lakiCheck; require(path.join(HC, 'laki_charge.js'));
  const A1 = { s: 1156784178, nf: 19, nc: 34, f0: 19 }, row = [847, 848, 849, 850].map(f => LM.bounces(A1, A1.f0, f, 1, Infinity, 26));
  const w5 = [[132, 91], [171, 204], [193, 27], [231, 154], [268, 108]].map(([f, x]) => ({ f, x, z: null })), A = { s: A1.s, nf: A1.nf, nc: A1.nc, f: A1.f0, t: (171 - 1200) * rate, rate, at: 0 };
  const lg = []; G.__hcPage = { slog: (e, d) => lg.push(Object.assign({ ev: e }, d)), num: () => 0 };
  const an = API.lakiAnchorSearch(A, w5, null, 0, rate, 0), whole = G.__lkCharge.lkResync([{ s: A.s }], 0, w5, null, { lo: 900, hi: 3000 });
  ok(row.join() === '9,5,4,5' && whole.cands.length === 0 && an && an.cands.length > 0 && lg.some(e => e.ev === 'hcxLakiAnchorDrop' && e.drop === 1), '2. the anchored re-find: the 5-flower window fits nothing (as v37\'s 0s), without its misread head it finds the stream (' + (an && an.cands.length) + ' states, place ' + lg.filter(e => e.ev === 'hcxLakiAnchor').map(e => e.ns[0]).filter(x => x).join() + ') - v38 locks there instead of the 90 false states 3 s later');
  delete G.__hcPage;
  G.hcxSetLock = setLock; G.hcxSetLock('laki', null); void t; }
ok(ev(LE, 'hcxCoinBack').some(e => e.ms < 3000 && LE.some(x => x.ev === 'hcLakiBounce' && x.t === e.t) && LE.some(x => x.ev === 'hcPress' && x.t < e.t && e.t - x.t < e.ms + 4000)), '2. the log has a 4-bounce coin hide under 3 s right after a press (2717 ms at 251265): v38 counts it as an action (hcxLakiBounceReset)');

// ---- 3. Blooper's offset
{ localStorage.clear(); let now = 1e12; G.__hcNowMs = () => now;
  store['hc-pressbias-v2-blooper'] = JSON.stringify([1.2, 2.32, 1.3, 1.25, 1.2, 1.35, 1.32, 1.34]);     // old entries (no time), mean 1.41
  const b0 = G.hcPressBias('blooper'); const b1 = G.hcPressLearn(0, 'blooper'); now += 6 * 60000; const b2 = G.hcPressLearn(-1.12, 'blooper');
  ok(Math.abs(b0 - 1.41) < 0.01 && b2 < 0 && Math.abs(b2 + 0.56) < 0.01, '3. Blooper: old offset +' + b0.toFixed(2) + ' (the 15:59 / 16:05 presses read err 0 and -1.12, v37 then +1.26 / +0.76); v38 +' + b1.toFixed(2) + ' after one, ' + b2.toFixed(2) + ' after both (this session\'s mean)');
  const fr = 550 + (-1.12) - b1;     // 16:05 with v38's offset at that point: the beep later by 1.19 - b1
  ok(fr > 547.69, '3. 16:05 with v38\'s offset (+' + b1.toFixed(2) + ' not +1.19): the press would read ' + fr.toFixed(2) + ' (548: 11, the 18+ is 550 alone) - the next press is centred on this session\'s timing');
  now += 4 * 3600 * 1000; ok(Math.abs(G.hcPressBias('blooper') - (1.32 + 1.34 + 0 - 1.12 + 1.2 + 1.35 + 1.3 + 1.25) / 8) < 0.01, '3. hours later (a new session) all 8 count again');
  delete G.__hcNowMs; }

// ---- 4. Max
const core = fs.readFileSync(path.join(HC, 'hc_core.js'), 'utf8'), grab = n => { const s = core.slice(core.indexOf('function ' + n + '(')); return s.slice(0, 1 + s.slice(1).search(/\n(function |\/\*|const |if \()/)); };
const hcPDFor = new Function(grab('hcPDFor') + '\nreturn hcPDFor;')();
const hcRealSd = new Function('psSd', grab('hcRealSd') + '\nreturn hcRealSd;')(undefined);
{ const P1 = sd => hcPDFor(sd).find(x => x[0] === 0)[1], sds = [0, 1, 2, 8].map(n => { G.hcPressBiasInfo = () => ({ recent: n }); return hcRealSd('laki').sd; }); delete G.hcPressBiasInfo;
  const w = (sd, k) => { const pd = hcPDFor(sd); return pd.filter(([e]) => e >= 0 && e < k).reduce((a, [, q]) => a + q, 0); };
  console.log('   spread with 0 / 1 / 2 / 8 presses this session: ' + sds.map(x => x.toFixed(2)).join(' / ') + ' frames; 1-frame window ' + sds.map(x => Math.round(100 * P1(x)) + '%').join(' / ') + '; 2-frame ' + sds.map(x => Math.round(100 * w(x, 2)) + '%').join(' / ') + '; 3-frame ' + sds.map(x => Math.round(100 * (hcPDFor(x).filter(([e]) => Math.abs(e) <= 1).reduce((a, [, q]) => a + q, 0))) + '%').join(' / '));
  ok(sds.every(x => P1(x) < 0.4) && P1(sds[3]) > 0.35 && P1(sds[0]) < 0.26, '4. a one-frame window is ' + Math.round(100 * P1(sds[0])) + '-' + Math.round(100 * P1(sds[3])) + '% with the real spread (v37 said 45%): under Best chance 40%, so Max\'s "with spread" aim skips them');
  const pdOld = [[-1, 0.27], [0, 0.454], [1, 0.27]];
  const rows = [Int8Array.from([5, 5, 5, 20, 5, 5, 5, 5, 18, 18, 18, 5, 5, 5])], wt = [1];
  const old = MAX.capsAt(rows, wt, 3, pdOld, 0.4), neu = MAX.capsAt(rows, wt, 3, hcPDFor(sds[2]), 0.4), wide = MAX.capsAt(rows, wt, 9, hcPDFor(sds[2]), 0.4);
  ok(old.capS === 20 && neu.capS < 20 && wide.capS === 18 && MAX.winAt(rows, wt, 3, 20) === 1 && MAX.winAt(rows, wt, 9, 18) === 3, '4. capsAt: a one-frame 20 was "' + Math.round(100 * old.pS) + '%" (v37), now ' + Math.round(100 * MAX.pAtLeast(rows, wt, 3, 20, hcPDFor(sds[2]))) + '% - not aimed; the 3-frame 18 window ' + Math.round(100 * wide.pS) + '%');
  ok(MAX.chanceWords(0.34) === 'about 1 in 3' && MAX.chanceWords(0.79) === 'about 3 in 4' && MAX.chanceWords(0.5) === 'about a coin flip', '4. plain words: 34% "' + MAX.chanceWords(0.34) + '", 56% "' + MAX.chanceWords(0.56) + '", 79% "' + MAX.chanceWords(0.79) + '"'); }
{ const E = FX.blooper_1602.events, hide = E.find(e => e.ev === 'barHide' && e.at === 678590), beep = E.find(e => e.ev === 'hcCount' && e.d === 605);
  ok(hide && beep && beep.tPress - hide.at > 13000 && !E.some(e => (e.ev === 'hcPress' || e.ev === 'hcPressRead' || e.ev === 'hcPressTruth') && e.t > 677000), '4. 16:02: the press ' + ((beep.tPress - hide.at) / 1000).toFixed(1) + ' s before the K19 beep was never read, learned or checked (no hcPress / hcPressTruth after it)');
  const fb = E.filter(e => e.ev === 'hcMaxBeep' && e.fallback);
  ok(fb.length === 4 && fb.every(e => e.kill === 15 && e.K === 15), '4. 16:02: the four kill-aim beeps (pick 20, Blooper at 15 HP: the 15th bounce kills) d ' + fb.map(e => e.d).join(' / ') + ' - each a one-frame window, none pressed'); }
{ const E = FX.blooper_1602.events.concat(FX.blooper_1605.events), P = E.filter(e => e.ev === 'blMsgPlan' && e.cpuMs > 2000);
  ok(P.length === 2 && P.every(e => e.cpuMs > 2000 && e.scanned > 800 && e.cpuMs / e.scanned < 3), '4. blMsgPlan cpuMs ' + P.map(e => e.cpuMs + ' over ' + e.scanned + ' rows (' + e.holdS + ' s held)').join(', ') + ': the rolling scan\'s total, run in <= 10 ms slices (bl_msg_live.js), not one block; v38 logs the longest slice too'); }

// ---- 5. phase 2 Super Charge: why no beeps
{ const W = MAX.noPlanWhy, a = FX.fb2sc_1609, b = FX.fb2sc_1611;
  const ns = a.events.filter(e => e.ev === 'chargeNotSeen'), lk = b.events.find(e => e.ev === 'fb2Lock');
  const w1 = W('fb2', { FB2: { on: false }, CHG: { state: 'notseen', why: 'Charge not seen: Mario not found on the captured frames (NCC ' + ns[1].marioNcc.toFixed(2) + ')' } });
  const w2 = W('fb2', { FB2: { on: true, t7: null } }), w3 = W('fb2', { FB2: { on: true, t7: {} }, S0: Object.assign([1], { doubt: 0.7 }) });
  console.log('   16:09: "' + w1 + '"\n   16:11: "' + w2 + '"');
  ok(ns.length === 2 && /not read/.test(w1) && /NCC 0.59/.test(w1), '5. 16:09 (no lock: ' + ns.length + ' Charges not seen, Mario NCC ' + ns.map(e => e.marioNcc).join(' / ') + '): Max and the countdown say the Charge was not read');
  ok(lk && !b.events.some(e => e.ev === 'hcMaxPlan') && /Do Nothing/.test(w2) && /doubt 70%/.test(w3), '5. 16:11 (locked, ' + lk.states + ' states, no T7 turn before the log ends): "waiting for Lakilester\'s Do Nothing and Bowser\'s turn", and a doubtful turn says so');
  ok(W('laki', { ready: { ok: false, msg: 'Lock lost: x' } }) === 'Lock lost: x' && W('blooper', {}) === null, '5. noPlanWhy: Lakilester\'s gate message; nothing in the way -> null'); }

// ---- 6. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('(6 skipped: no playwright)'); return done(); }
  if (!fs.existsSync(page)) { console.log('(6 skipped: no page at ' + page + ')'); return done(); }
  const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 1440, height: 900 } }), errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) {} });
  await pg.goto('file://' + page); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(async () => {
    const $ = id => document.getElementById(id), set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('change')); }, wait = ms => new Promise(z => setTimeout(z, ms));
    const o = { ver: $('ver') && $('ver').textContent }; set('hc-boss', 'laki'); await wait(300);
    window.hcxSetLock('laki', { t0: performance.now() - 5000, rate: 33.43, rate0: 33.43, anch: [], canch: [], cands: [{ w: 1, s: 0x1234abcd, nf: 0, nc: 7, f0: 0 }], unconf: true });
    await wait(400); o.ready = window.hcLockReady('laki'); o.count = ($('hc-count-big') || {}).textContent; o.l1 = ($('hc-count-l1') || {}).textContent;
    o.shift = window.HC_PRESS_SHIFT && window.HC_PRESS_SHIFT.laki; o.sd = window.__hcPage.hcRealSd ? window.__hcPage.hcRealSd('laki') : null;
    window.hcxSetLock('laki', null); return o; });
  console.log('   page: ' + JSON.stringify(r).slice(0, 500));
  ok(+String(r.ver).slice(1) >= 38, '6. the header says ' + r.ver + ' (v38+)');
  ok(r.ready && r.ready.why === 'unconfirmed' && r.count === 'CHECKING' && r.shift === -1.9 && r.sd && r.sd.sd > 1.5, '6. the page: an unconfirmed lock shows CHECKING ("' + r.l1 + '"), the shift and the real spread are in');
  ok(!errs.length, '6. no page errors ' + errs.join(' | '));
  await br.close(); done();
})();
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
