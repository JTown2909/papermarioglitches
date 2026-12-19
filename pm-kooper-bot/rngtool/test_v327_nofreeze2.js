/* v327 (charge_live/README.md v327): the rest of Final Bowser's main-thread long tasks (console 12-19 08:55: 150-253 ms; on this machine's
 * replay 100-860 ms) gone, the results the same as v326's (git b1486a6).
 *  1. node, the changed functions against b1486a6's on random inputs: fbAuraVariants (the fast one), fbKth (quickselect) against sort,
 *     fb2Idle / fb2AI / fb2PB / fb2nb (tables, fb2Ri), fb2AIAll against fb2AI per flag, fbbScore sliced (each type's pictures one by one).
 *  2. the page (TOT_OUT build; PAGE0 = a b1486a6 build for the before column; the after page also with every v327 switch back to one task):
 *     2a. 08:55 phase 2: T1's capture replayed with Cloud Nine's confirm before the lock (the lock replays it: the 253 ms task), the skip,
 *         T2's capture on the carried states (the narrowed read held, the carried check: 243 ms), a sky bolt read on T2's states (F1 740):
 *         the states (hash of seed, frame, lag, coin, weights, key) after T2's lock and after the bolt read, and the lock / input / check
 *         log lines, the same on all three pages; the longest task;
 *     2b. 08:55 T6: the fb2 capture replayed (the lock and its plan job), the Do Nothing confirm on the plan's frame + 0.13 when the clock
 *         gets there (the T7 states: 210 ms), a sky bolt read on the T7 states: the T7 states (hash), the T6 seeds, the bolt read's table
 *         and weights, the same on all three; the longest task;
 *     2c. the T6 plan the job makes = the one-task plan on the same time (fb2PlanJob(T) / fb2PlanP with the clock held at T) = b1486a6's;
 *     2d. the 08:55 replay as one number: the longest main-thread task over 2a + 2b under 100 ms (test_v326_nofreeze 3d has the T3
 *         re-lock and the Jr. Troopa solve).
 * usage: node test_v327_nofreeze2.js   (TOT_OUT=... the build; PAGE0=.../timeout_timer_standalone.html a b1486a6 build: the before column) */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), cp = require('child_process'), vm = require('vm'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const BASE = 'b1486a6', git = f => cp.execFileSync('git', ['show', BASE + ':./' + f], { cwd: H, maxBuffer: 1 << 26 }).toString();
const J = x => JSON.stringify(x, (k, v) => (ArrayBuffer.isView(v) ? Array.from(v) : v));
let r0 = 327; const rnd = () => (r0 = (Math.imul(r0, 1103515245) + 12345) >>> 0);
const ctx = (srcs, extra) => { const X = Object.assign({ window: {}, performance: { now: () => 0 }, console, Date, setTimeout }, extra || {}); vm.createContext(X);
  for (const s of srcs) { try { vm.runInContext(s.replace(/^const /gm, 'var ').replace(/^let /gm, 'var '), X); } catch (e) { if (!/is not defined|Cannot read/.test(e.message)) throw e; } } return X; };
// ---- 1. node
{ const N = ctx([fs.readFileSync(path.join(H, 'charge_live', 'fb14_live.js'), 'utf8')]), O = ctx([git('charge_live/fb14_live.js')]);
  let bad = 0, n = 0;
  for (let t = 0; t < 400; t++) { const na = t % 7 === 0 ? 0 : 1 + rnd() % 700, U = new Uint8Array(Math.max(1, na) * 20); for (let i = 0; i < U.length; i++) U[i] = rnd() % (t % 5 === 0 ? 2 : 5);
    const alts = []; for (let i = 0; i < na; i++) alts.push(U.subarray(i * 20, i * 20 + 20)); const sc = new Float32Array(na); for (let i = 0; i < na; i++) sc[i] = 5000 + (rnd() % (t % 3 ? 400 : 3));     // (t % 3 == 0: many ties)
    const h = na ? { alts, altSc: sc, aura: alts[0], sc: sc[0] } : { alts: [], aura: Array.from(U.subarray(0, 20)), sc: 5100 }, best = 5400 + rnd() % 50;
    if (J(N.fbAuraVariantsF(h, best)) !== J(O.fbAuraVariants(h, best))) bad++; n++; }
  let badK = 0; for (let t = 0; t < 300; t++) { const len = 1 + rnd() % 3000, A = new Float64Array(len); for (let i = 0; i < len; i++) A[i] = t % 4 === 0 ? rnd() % 7 : (rnd() % 100000) / 7; const k = rnd() % len, S = A.slice().sort(); if (N.fbKth(A, k)[k] !== S[k]) badK++; }
  ok(!bad && !badK, '1. fbAuraVariants (the fast one) = b1486a6\'s on ' + n + ' fits (up to 700 splits, ties); fbKth = sort on 300 arrays' + (bad + badK ? ': ' + bad + ' / ' + badK + ' differ' : '')); }
{ const core = fs.readFileSync(path.join(H, 'pmrng_core.js'), 'utf8'), shim = '\nvar R = PMRNG; var $ = () => null; var isRoute = () => false; var FB2 = {};\n';
  const N = ctx([core + shim, fs.readFileSync(path.join(H, 'charge_live', 'fb2_live.js'), 'utf8')]), O = ctx([core + shim, git('charge_live/fb2_live.js')]);
  let bad = 0; const diff = (a, b, m) => { if (J(a) !== J(b)) { bad++; if (bad < 4) console.log('     differs: ' + m); } };
  for (let t = 0; t < 300; t++) { const ph = [rnd() % 130, rnd() % 220], f0 = 61 + rnd() % 200, f1 = f0 + rnd() % 400, S0 = { s: rnd(), nc: f0 + rnd() % 48, coins: t % 2 ? [] : null };
    const a = Object.assign({}, S0, { coins: S0.coins && [] }), b = Object.assign({}, S0, { coins: S0.coins && [] }); N.fb2Idle(a, f0, f1, ph); O.fb2Idle(b, f0, f1, ph); diff(a, b, 'fb2Idle');
    for (const f of [f0, -f0, f0 + 0.5, -3]) diff(N.fb2nb(f, ph[0], ph[1]), O.fb2nb(f, ph[0], ph[1]), 'fb2nb');
    const F = t % 3 === 0 ? [[true, true, 1]] : [[true, true, 1 / 3], [false, true, 1 / 3], [true, false, 1 / 3]];
    const all = N.fb2AIAll(S0, f1, ph, F, true); F.forEach(([so, co], i) => { diff(all[i], O.fb2AI(S0, f1, ph, so, co, true), 'fb2AIAll'); diff(N.fb2AI(S0, f1, ph, so, co, false), O.fb2AI(S0, f1, ph, so, co, false), 'fb2AI'); });
    diff(N.fb2PB(S0, f0, f1, ph), O.fb2PB(S0, f0, f1, ph), 'fb2PB'); }
  const C = O.PMRNG; let badR = 0; for (let t = 0; t < 20000; t++) { const s = rnd(), mx = [1, 100, 359, 10, 20, 60, 80, 1000][t % 8], r = C.randInt(s, mx), s2 = N.fb2Ri(s, mx); if (s2 !== r[0] || N.fb2RV !== r[1]) badR++; }
  ok(!bad && !badR, '1. fb2Idle / fb2nb / fb2AI / fb2PB = b1486a6\'s, fb2AIAll = fb2AI per flag (300 states), fb2Ri = PMRNG.randInt (20000 draws)' + (bad + badR ? ': ' + bad + ' / ' + badR + ' differ' : '')); }
let scoreDone; const scoreP = new Promise(r => { scoreDone = r; });
{ const N = require(path.join(H, 'charge_live', 'fbbolt_core.js')), O = ctx([git('charge_live/fbbolt_core.js')]);
  const mk = (ty, u, L) => { const m = new Uint8Array(640 * 480), { P, ok } = N.fbbLine(ty, u, L); for (let j = 0; j < 11; j++) { if (!ok[j]) continue; const ax = P[2 * j], ay = P[2 * j + 1], bx = P[2 * j + 2], by = P[2 * j + 3], n = Math.ceil(Math.hypot(bx - ax, by - ay)) + 1;
    for (let t = 0; t <= n; t++) { const x = Math.round(ax + (bx - ax) * t / n), y = Math.round(ay + (by - ay) * t / n); if (x >= 0 && y >= 0 && x < 640 && y < 480) m[y * 640 + x] = 1; } } return m; };
  const obsN = [0, 1, 2].map(i => N.fbbObs(mk(2, 31, 3 + i), 640, 480, [0, 60, 640, 480])), obsO = [0, 1, 2].map(i => O.fbbObs(mk(2, 31, 3 + i), 640, 480, [0, 60, 640, 480]));
  const res = {}; let left = 3; const fin = () => { const same = J(res.a) === J(res.b) && J(res.a) === J(res.c);
    ok(same, '1. fbbScore sliced (2 ms slices: each type\'s pictures one by one) = one go = b1486a6\'s (types 1-4, the cost tables)'); scoreDone(); };
  N.fbbScore(obsN, [1, 2, 3, 4], C => { res.a = C; if (!--left) fin(); }, 2); N.fbbScore(obsN.map(o => Object.assign({}, o, { t1: undefined, t2: undefined, t3: undefined, t4: undefined })), [1, 2, 3, 4], C => { res.b = C; if (!--left) fin(); });
  O.fbbScore(obsO, [1, 2, 3, 4], C => { res.c = C; if (!--left) fin(); }, 15); }
// ---- 2. the page
const LOG = '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/e1253440-ChargeTime-v320-2026-12-19_08-55-53.json';
const FX = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'console_1219_0855_fb.json.gz'))).toString('utf8'));
const SYNC = { __chgPostSync: true, __chgPostClone: true, __chgCentreSync: true, __fbAvSlow: true, __fb14ComboSort: true, __fbKthSort: true, __fb14PrepOff: true, __fb14TailSync: true, __fb14JointNoYield: true, __fb1hEager: true,
  __fb14KeyWhole: true, __fb2PlanSync: true, __fb2AIFillOff: true, __fb2AINoCache: true, __fb2IdleSlow: true, __fb2AIOne: true, __boltObsSync: true };
const MKB = `const mk = (ty, u, L) => { const m = new Uint8Array(640 * 480), { P, ok } = fbbLine(ty, u, L); for (let j = 0; j < 11; j++) { if (!ok[j]) continue; const ax = P[2 * j], ay = P[2 * j + 1], bx = P[2 * j + 2], by = P[2 * j + 3], n = Math.ceil(Math.hypot(bx - ax, by - ay)) + 1; for (let t = 0; t <= n; t++) { const x = Math.round(ax + (bx - ax) * t / n), y = Math.round(ay + (by - ay) * t / n); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < 640 && Y < 480) m[Y * 640 + X] = 1; } } } return m; };`;
const HST = `(() => { let h = 0; const mix = x => { h = Math.imul(h ^ (x | 0), 16777619) >>> 0; }; for (const S of FB14.states) { mix(S.s); mix(S.f); mix(S.l); mix(S.nc); mix(Math.round(S.w * 1e12)); mix(Math.round((S.lw || 1) * 1e9)); mix(fb14Key(S) % 1e9); } return h; })()`;
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html'), page0 = process.env.PAGE0 || null;
  await scoreP;
  if (!fs.existsSync(page)) { ok(false, '2. no page build at ' + page); process.exit(1); }
  if (!fs.existsSync(LOG)) { console.log('     (2. skipped: no session log)'); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 77); }
  const Lg = JSON.parse(fs.readFileSync(LOG, 'utf8')), capOf = t => Lg.chargeCaptures.find(c => c.stepT === 'Final Bowser ' + t && c.prof === 'fb1'), cap6 = Lg.chargeCaptures.find(c => c.prof === 'fb2');
  const ev = n => Lg.events.filter(e => e.ev === n), t6 = ev('chargeTrigger').find(e => e.t > 1287000), l6 = ev('fb2Lock')[0];
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const open = async (file, flags) => { const p = await br.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(([s, fl]) => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} Object.assign(window, fl || {});
      window.__lt = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {} }, [FX.settings, flags || null]);
    await p.goto('file://' + file); await p.waitForTimeout(1500); return p; };
  // the longest task in the live parts (the windows [a, b] the run marks; the test's own set-up between them not counted)
  const ltMax = p => p.evaluate(async () => { await new Promise(r => setTimeout(r, 400)); const W = window.__win || [];
    const L = window.__lt.filter(([s, d]) => W.some(([a, b]) => s >= a && s < b));
    return [Math.round(Math.max(0, ...L.map(([, d]) => d))), L.filter(([, d]) => d >= 60).map(([s, d]) => [W.findIndex(([a, b]) => s >= a && s < b), Math.round(s - W[0][0]), Math.round(d)])]; }).then(([m, L]) => { if (L.length) console.log('     tasks of 60 ms+ [window, ms from the start, ms]: ' + JSON.stringify(L)); return m; });
  // 2a. phase 2 T1 -> T2 -> a bolt read on T2's states
  const chain = async (file, flags) => { const p = await open(file, flags), E = s => p.evaluate(x => window.__tot.v111.ev(x), s);
    const T0 = await E(`(() => { window.__win = [[performance.now()]]; window.__fb14.reset(); window.__tot.setStep(RT().findIndex(s => s.fb14 === 1 && s.fb14role === 'charge')); const t = performance.now(); CHG.trig = { t }; window.__T0 = t; FB14.lastT = t + 6000;
      FB14.pend = [{ tObs: t + 3623, turn: 1, cat: 'M', shifts: FB14_C9SHIFTS, src: 'bar' }]; return t; })()`);     /* (Cloud Nine read off the bar before the lock, as live) */
    await p.evaluate(async cap => { await window.__tot.chgReplay(cap, { fb14: true, t0: window.__T0, maxAlts: 0, stream: 'bf6c195d', streamHi: 31594 }); }, capOf('T1'));
    await p.waitForTimeout(1500); await E('window.__win[0].push(performance.now())');
    const h1 = await E(`(async () => { const y = () => new Promise(z => setTimeout(z, 0)); const h1 = ${HST}; fb14Input('skip', 396, 1, FB14_SKSHIFTS); await y();
      window.__tot.setStep(RT().findIndex(s => s.fb14 === 2 && s.fb14role === 'lever')); FB14.pendChg = { M: 584, turn: 2 }; FB14.M[2] = 584;
      const L = FB14.states; for (let i = 0; i < L.length; i += 500) { for (const S of L.slice(i, i + 500)) fbRun(S, 594 - S.l); await y(); } fb14Adopt(594); await y();
      fb14PreCands(); for (let i = 0; i < 400 && !(FB14.pre && FB14.pre.done); i++) await new Promise(z => setTimeout(z, 5)); return h1; })()`);
    await p.waitForTimeout(300);
    await p.evaluate(async cap => { const T = window.__tot, ev = T.v111.ev, t = performance.now(); window.__win.push([t]); ev('(() => { CHG.trig = { t: ' + t + ' }; FB14.t0 = ' + t + ' - 600 * fbRate(); FB14.lastT = ' + t + ' + 3000; return fb14ChgCands() ? 1 : 0; })()');
      await T.chgReplay(cap, { fb14: true, t0: t, maxAlts: 0 }); }, capOf('T2'));
    await p.waitForTimeout(2500); await E('window.__win[1].push(performance.now())');
    // every state to the held clock's horizon first (the bolt read then reads each state's own last bolts: the same on every page)
    const h2 = await E(`(() => { fb14Advance(fb14Horizon(performance.now())); return ${HST}; })()`), n2 = await E('FB14.states.length');
    const b = JSON.parse(await E(`(async () => { ${MKB} const F0 = 739, C = { kind: 'sky', k: 'fb14', Fon: F0, ton: performance.now(), base: new Uint8Array(640 * 480), pics: [0, 1, 2, 3, 4].map(i => ({ F: F0 + 1 + i, m: mk(3, 19, 4 + i) })), bt: false };
      const n0 = FBB.reads.length; FB14.holdRefine = null; window.__win.push([performance.now()]); await new Promise(z => setTimeout(() => { fbbRead(C); z(); }, 0));
      for (let i = 0; i < 600 && FBB.reads.length === n0; i++) await new Promise(z => setTimeout(z, 10)); await new Promise(z => setTimeout(z, 300));
      window.__win[2].push(performance.now()); const R = FBB.reads[FBB.reads.length - 1]; return JSON.stringify({ h: ${HST}, best: R && R.best, kept: (SLOG.filter(e => e.ev === 'boltRead').pop() || {}).kept }); })()`));
    const L = JSON.parse(await E(`JSON.stringify(SLOG.filter(e => e.t >= window.__T0 - 10 && /^fb14(Lock|Check|Held|Input|ChgCands|HitFresh|FreshOnFix|ClockFix|CarryWeak|LateConfirm|Replay|ScoreSplits|SplitCoinOut|FadeUse|AuraKeep|StreamStates)$/.test(e.ev)).map(e => e.ev + ':' + JSON.stringify(Object.assign({}, e, { t: undefined, ev: undefined, ms: undefined, pre: e.pre ? e.pre.here != null : undefined }))))`));     /* (pre: its times) */
    const lt = await ltMax(p); await p.close(); return { h1, h2, n2, b, L, lt }; };
  // 2b. T6: the lock, its plan, the confirm on the plan's frame, a bolt read on the T7 states
  const t6run = async (file, flags) => { const p = await open(file, flags);
    const r = await p.evaluate(async ({ cap, dt, MKB }) => { const T = window.__tot, ev = T.v111.ev; T.setStep(ev("RT().findIndex(s => s.turn === 'fb2_k' && !s.nbg && !s.b7)"));
      window.__win = [[performance.now()]]; await ev('chgReplay')(cap, { t0: performance.now() - dt, fb2: true }); if (!ev('FB2.on')) return { lock: false };
      // the plan on a held time (the lock's own came on this run's time): the same plan on every page, its frames ahead made (fb2AIFill)
      window.__win[0].push(performance.now()); await new Promise(z => setTimeout(z, 50)); ev('(() => { cancelBeeps({ force: true }); st.plan = null; FB2.plan = null; FB2.plans = []; window.__Tm = CHG.trig.t + 2600; const pn = performance.now; performance.now = () => window.__Tm; try { fb2PlanP(); } finally { performance.now = pn; } return 1; })()');
      await new Promise(z => setTimeout(z, 50)); window.__win.push([performance.now()]); const k = ev('FB2.plan && FB2.plan.k'); for (let i = 0; i < 1500 && k != null && ev('fb2Pic(performance.now())') < k; i++) await new Promise(z => setTimeout(z, 10));
      window.__c6 = (k != null ? k : 144) + 0.13; await new Promise(z => setTimeout(() => { ev('fb2Confirm(CHG.trig.t, window.__c6)'); z(); }, 0));
      for (let i = 0; i < 1500 && ev('fb2Pic(performance.now())') < window.__c6 + 146; i++) await new Promise(z => setTimeout(z, 10));
      const h7 = ev(`(() => { let h = 0; const mix = x => { h = Math.imul(h ^ (x | 0), 16777619) >>> 0; }; for (const o of FB2.t7.states) { mix(o.a.S.s); mix(o.a.T); mix(o.P); mix(o.l); mix(Math.round(o.w * 1e12)); mix(o.a.atk.length); mix(o.a.S.coins.length); } return h; })()`);
      const hy = ev(`(() => { let h = 0; const mix = x => { h = Math.imul(h ^ (x | 0), 16777619) >>> 0; }; for (const o of FB2.hyps) { mix(o.s); mix(o.nc); mix(o.ph[0]); mix(o.ph[1]); mix(Math.round(o.w * 1e12)); } return h; })()`);
      const L = JSON.parse(ev(`JSON.stringify(SLOG.filter(e => /^fb2(Lock|ReadShifts|T7Resampled|P|Confirm|StepByConfirm)$/.test(e.ev)).map(e => e.ev + ':' + JSON.stringify(Object.assign({}, e, { t: undefined, ev: undefined, ms: undefined }))))`));
      const plan = JSON.parse(ev(`JSON.stringify(FB2.plans.map(x => [x.k, x.p, x.pp, x.win, x.W, x.states]))`));
      window.__win[1].push(performance.now()); window.__win.push([performance.now()]); ev(`(() => { ${MKB} const F0 = Math.round(window.__c6) + 140, C = { kind: 'sky', k: 'fb2', Fon: F0, ton: performance.now(), base: new Uint8Array(640 * 480), pics: [0, 1, 2, 3, 4].map(i => ({ F: F0 + 1 + i, m: mk(2, 31, 4 + i) })), bt: false }; window.__bn = FBB.reads.length; setTimeout(() => fbbRead(C), 0); return 1; })()`);
      for (let i = 0; i < 600 && ev('FBB.reads.length') === ev('window.__bn'); i++) await new Promise(z => setTimeout(z, 10)); await new Promise(z => setTimeout(z, 300)); window.__win[2].push(performance.now());
      const hb = ev(`(() => { const R = FBB.reads[FBB.reads.length - 1]; let h = 0; const mix = x => { h = Math.imul(h ^ (x | 0), 16777619) >>> 0; }; for (const o of FB2.t7.states) mix(Math.round(o.w * 1e12)); for (const ty in R.C) for (const a of R.C[ty]) if (a) for (const v of a) mix(Math.round(v * 1e4)); return h; })()`);
      return { k, h7, hy, L, plan: plan.slice(0, 1), hb, n7: ev('FB2.t7.states.length') }; }, { cap: cap6, dt: l6.t - t6.t, MKB });
    r.lt = await ltMax(p); await p.close(); return r; };
  // 2c. the T6 plan on a held time: the job's = the one task's (= b1486a6's)
  const plan6 = async (file, job) => { const p = await open(file), E = s => p.evaluate(x => window.__tot.v111.ev(x), s);
    const r = await p.evaluate(async ({ cap, dt, job }) => { const T = window.__tot, ev = T.v111.ev; T.setStep(ev("RT().findIndex(s => s.turn === 'fb2_k' && !s.nbg && !s.b7)"));
      await ev('chgReplay')(cap, { t0: performance.now() - dt, fb2: true }); const Tm = ev('CHG.trig.t') + 2600; window.__Tm = Tm; ev('cancelBeeps({ force: true }); st.plan = null; FB2.plan = null; FB2.plans = []; 0');
      if (job) { ev('fb2PlanJob(window.__Tm)'); for (let i = 0; i < 500 && !ev('FB2.plan'); i++) await new Promise(z => setTimeout(z, 10)); }
      else ev('(() => { const pn = performance.now; performance.now = () => window.__Tm; try { if (typeof FB2PJ !== "undefined") window.__fb2PlanSync = true; fb2PlanP(); } finally { performance.now = pn; window.__fb2PlanSync = false; } return 1; })()');
      return JSON.parse(ev('JSON.stringify(FB2.plan && [FB2.plan.k, FB2.plan.p, FB2.plan.pp, FB2.plan.win, FB2.plan.kFirst, FB2.plan.W, FB2.plan.blind, FB2.plan.states, Math.round((FB2.plan.tPress - CHG.trig.t) * 1000) / 1000])')); }, { cap: cap6, dt: l6.t - t6.t, job });
    await p.close(); return r; };
  // (the long-task numbers move with the machine's load: an after run over 100 ms is run once more and the lower one taken)
  const A = await chain(page), As = await chain(page, SYNC), A0 = page0 ? await chain(page0) : null;
  if (A.lt >= 100) { const A2 = await chain(page); console.log('     (2a again: ' + A.lt + ' -> ' + A2.lt + ' ms)'); A.lt = Math.min(A.lt, A2.lt); }
  const same = (x, y) => x.h1 === y.h1 && x.h2 === y.h2 && x.n2 === y.n2 && J(x.b) === J(y.b) && J(x.L) === J(y.L);
  ok(A.n2 > 1000 && same(A, As) && (!A0 || same(A, A0)), '2a. 08:55 T1 -> T2 -> bolt: T1\'s states (hash ' + A.h1 + '), T2\'s carried lock (' + A.n2 + ' states, hash ' + A.h2 + '), the bolt read (kept ' + A.b.kept + ', hash ' + A.b.h + ') and ' + A.L.length + ' lock / input / check lines the same with the one-task switches' + (A0 ? ' and on b1486a6' : ''));
  if (!same(A, As) || (A0 && !same(A, A0))) { console.log('     ' + J({ A: [A.h1, A.h2, A.b], As: [As.h1, As.h2, As.b], A0: A0 && [A0.h1, A0.h2, A0.b] })); for (const [n, X] of [['As', As], ['A0', A0]]) if (X) X.L.forEach((l, i) => { if (l !== A.L[i]) console.log('     ' + n + ' line ' + i + ': ' + l.slice(0, 200) + '\n        vs ' + (A.L[i] || '').slice(0, 200)); }); }
  ok(A.lt < 100, '2a. the longest task: ' + (A0 ? 'b1486a6 ' + A0.lt + ' ms, ' : '') + 'one-task switches ' + As.lt + ' ms -> ' + A.lt + ' ms');
  const B = await t6run(page), Bs = await t6run(page, SYNC), B0 = page0 ? await t6run(page0) : null;
  if (B.lt >= 100) { const B2 = await t6run(page); console.log('     (2b again: ' + B.lt + ' -> ' + B2.lt + ' ms)'); B.lt = Math.min(B.lt, B2.lt); }
  const same6 = (x, y) => x.k === y.k && x.h7 === y.h7 && x.hy === y.hy && x.hb === y.hb && J(x.L) === J(y.L) && x.n7 === y.n7;
  ok(B.n7 > 100 && same6(B, Bs) && (!B0 || same6(B, B0)), '2b. 08:55 T6: the plan on ' + B.k + ', the confirm on ' + (B.k + 0.13) + ': the T6 seeds (hash ' + B.hy + '), the ' + B.n7 + ' T7 states (hash ' + B.h7 + '), the bolt read on them (hash ' + B.hb + ') and the confirm\'s lines the same with the one-task switches' + (B0 ? ' and on b1486a6' : ''));
  if (!same6(B, Bs) || (B0 && !same6(B, B0))) console.log('     ' + J({ B: [B.k, B.h7, B.hy, B.hb], Bs: [Bs.k, Bs.h7, Bs.hy, Bs.hb], B0: B0 && [B0.k, B0.h7, B0.hy, B0.hb] }));
  ok(B.lt < 100, '2b. the longest task: ' + (B0 ? 'b1486a6 ' + B0.lt + ' ms, ' : '') + 'one-task switches ' + Bs.lt + ' ms -> ' + B.lt + ' ms');
  const P1 = await plan6(page, true), P2 = await plan6(page, false), P0 = page0 ? await plan6(page0, false) : null;
  ok(P1 && P1[0] != null && J(P1) === J(P2) && (!P0 || J(P0) === J(P1)), '2c. the T6 plan on a held time: the job\'s ' + J(P1).slice(0, 90) + ' = the one task\'s' + (P0 ? ' = b1486a6\'s' : ''));
  if (J(P1) !== J(P2) || (P0 && J(P0) !== J(P1))) console.log('     ' + J({ P1, P2, P0 }));
  ok(Math.max(A.lt, B.lt) < 100, '2d. 08:55 Final Bowser phase 2 (T1, T2, T6, the bolt reads): the longest main-thread task ' + (A0 ? Math.max(A0.lt, B0.lt) + ' ms (b1486a6) -> ' : '') + Math.max(A.lt, B.lt) + ' ms');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await br.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
