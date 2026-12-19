/* v326 (charge_live/README.md v326): the page's thread freezes on the live paths, before / after, the results the same.
 *  1. node, Glitchless (gl_bounce.js, gl_putrid.js against v324's, git 53cffbd): every function's output the same on random states / turns;
 *     Lava Piranha's later-stretch relocks (lp3_starts' menu over [0, 20000], 100005 candidates: v324 narrows only the first) relock +
 *     rescore + plan per coin start: the same plans, the task's ms; the Spook's rows the same, ms a state.
 *  2. node, the shaking line's solve (shared/shake_core.js against 53cffbd's): a Jr. Troopa line with a 16-bit anchor (65k kernel hits, as
 *     08:55's 65673) solved the same.
 *  3. the page (TOT_OUT build; PAGE0 = a v324 / v325 build for the before numbers), with a 'longtask' PerformanceObserver:
 *     3a. 08:55's T3 re-lock: the T2 capture of the session log replayed (T2's lock, its 1500-state snapshot), T2's Do Nothing (807) and
 *         T3's Jelly (1334) put in, the carry gone: fb14Plan on T3 re-locks - in workers now: the same states (hash of seed, frame, lag, next
 *         coin, weight, coin weight, key) and log lines as the one-task re-lock (window.__fb14RlSync), the longest task before / after;
 *     3b. Jr. Troopa's line solve: SHKSEARCH.solveW = SHK.solve on the page (the 65k hits), the longest task;
 *     3c. the Spook's table (300 states x 1801 frames): the workers' rows = the sliced rows, the time to the table;
 *     3d. the 08:55 replay as one number: the longest main-thread task over 3a + 3b, before / after.
 * usage: node test_v326_nofreeze.js   (TOT_OUT=... the build; PAGE0=.../timeout_timer_standalone.html a v324 / v325 build: the before column) */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), cp = require('child_process'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const BASE = '53cffbd', git = f => cp.execFileSync('git', ['show', BASE + ':./' + f], { cwd: H, maxBuffer: 1 << 26 }).toString();
const modOf = src => { const m = { exports: {} }; new Function('module', 'window', 'globalThis', src)(m, undefined, {}); return m.exports; };
const J = x => JSON.stringify(x, (k, v) => (ArrayBuffer.isView(v) ? Array.from(v) : v));
const GLBn = require(path.join(H, 'charge_live', 'gl_bounce.js')), GLBo = modOf(git('charge_live/gl_bounce.js'));
const GLPn = require(path.join(H, 'charge_live', 'gl_putrid.js')), GLPo = modOf(git('charge_live/gl_putrid.js'));
const SHKn = require(path.join(H, 'shared', 'shake_core.js')), SHKo = modOf(git('shared/shake_core.js'));
const now = () => Number(process.hrtime.bigint()) / 1e6;
let r0 = 4242; const rnd = () => (r0 = (Math.imul(r0, 1103515245) + 12345) >>> 0);
// ---- 1. Glitchless
{ let bad = 0; const eq = (a, b, m) => { if (J(a) !== J(b)) { bad++; if (bad < 4) console.log('     differs: ' + m); } };
  const kinds = [{}, { lantern: true }, { bits: [0, 2, 5] }, { ph: [17, 99] }, { bits: [1, 1, 3], ph: [3, 200] }];
  const cs = [{ v: 70, H0: 48, P: 39, B: 6 }, { v: 75, H0: 41, P: 39, B: 6, hp: 20 }, { v: 70, H0: 49, P: 27, B: 9 }, { v: 50, H0: 45, P: 27, B: 6 }, { v: 70, H0: 52, P: 27, B: 12, hp: 60 }];
  for (let i = 0; i < 20; i++) { const kd = kinds[i % 5], c = cs[(i >> 1) % 5], S = []; for (let j = 0; j < 8; j++) S.push(Object.assign({ s: rnd(), nc: rnd() % 50 - 3, w: (rnd() % 1000) / 1000 + 0.001 }, kd));
    eq(GLBo.table(S, 10, 40 + i, 200, c), GLBn.table(S, 10, 40 + i, 200, c), 'table ' + i);
    for (const o of S.slice(0, 2)) { eq(GLBo.bounces(o, i, c), GLBn.bounces(o, i, c), 'bounces'); eq(GLBo.idle(o, 77 + i), GLBn.idle(o, 77 + i), 'idle'); eq(GLBo.coinDraws(o, 400), GLBn.coinDraws(o, 400), 'coinDraws');
      eq(GLBo.lpCarry(o, i + 3, c), GLBn.lpCarry(o, i + 3, c), 'lpCarry'); eq(GLBo.ccRoll(o, 5, c, 400, { T0: 26 }), GLBn.ccRoll(o, 5, c, 400, { T0: 26 }), 'ccRoll');
      eq(GLBo.ggSim(o, i, c, { eda: 300, a1: 600, h2: 610, a2: 700, h3: null }, 900, 60), GLBn.ggSim(o, i, c, { eda: 300, a1: 600, h2: 610, a2: 700, h3: null }, 900, 60), 'ggSim'); }
    const cc = { AI: 61, T: { slam: 52, claw: 62, fire: 55 }, ev: [[19, 58, 1, 'hold'], [9, 359, 8]], holds: [30, 50] };
    eq(GLBo.ccPlan(S, 10, cc, 50, 60, [[-1, 0.25], [0, 0.5], [1, 0.25]], 0.9), GLBn.ccPlan(S, 10, cc, 50, 60, [[-1, 0.25], [0, 0.5], [1, 0.25]], 0.9), 'ccPlan');
    eq(GLBo.merge(S), GLBn.merge(S), 'merge');
    const C = S.map((o, j) => ({ s: o.s, nc: o.nc, w: o.w, at: j * 3, ph: o.ph })), E = []; let f = 20; for (let k = 0; k < 9; k++) { E.push({ f: f + 0.4, d: k % 4 !== 3 ? true : k % 2 ? false : null, c: 0.8 }); f += 24 + (k % 2) * 24; }
    eq(GLBo.carryWeigh(C, E, 0.5), GLBn.carryWeigh(C, E, 0.5), 'carryWeigh');
    const opt = { keep: 400, sd: 0.5 }; if (kd.ph) opt.phs = [[1, 2], [50, 60], { ph: [3, 4], ppr: -0.5 }];
    const kind = kd.lantern ? 'lantern' : kd.bits ? 'bits' : kd.ph ? 'bolts' : null, RA = GLBo.relock(0xabcdef12 + i, 100, kind === 'bits' ? 160 : 700, E.slice(0, 4), kind, opt), RB = GLBn.relock(0xabcdef12 + i, 100, kind === 'bits' ? 160 : 700, E.slice(0, 4), kind, opt);
    eq(RA, RB, 'relock'); for (const k of [5, 7, 9, 6]) eq(GLBo.rescore(RA, E.slice(0, k), opt), GLBn.rescore(RB, E.slice(0, k), opt), 'rescore ' + k); }
  for (let i = 0; i < 12; i++) { const x = { s: rnd(), nc: (rnd() % 60) - 10, M: 300 + rnd() % 50, sh: (rnd() % 5) - 2 }, from = 280 + rnd() % 100;
    eq(GLPo.outcomes(x, from, 400), GLPn.outcomes(x, from, 400), 'outcomes'); eq(GLPo.rolls(x.s, x.nc), GLPn.rolls(x.s, x.nc), 'rolls'); eq(GLPo.advFrames(x.s, x.nc, 333), GLPn.advFrames(x.s, x.nc, 333), 'advFrames');
    for (let k = 0; k < 3; k++) eq(GLPo.carry(x.s, 20 + k, x.nc + 30, k + 1, 400 + k * 13, k, k % 2), GLPn.carry(x.s, 20 + k, x.nc + 30, k + 1, 400 + k * 13, k, k % 2), 'carry'); }
  ok(!bad, '1. Glitchless: gl_bounce.js / gl_putrid.js give v324\'s outputs (table, bounces, idle, coin draws, relock, rescore, merge, carries, Close Call, General Guy; the Spook\'s rows, rolls, carry)' + (bad ? ': ' + bad + ' differ' : ''));
  // Lava Piranha's later stretches (window [0, 20000]): per coin start the page's gbRelock + gbPlan
  const Z = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'console_v323', 'lp3_starts.json'))), rate = 1000 / (60000 / 1001 / 2), A = parseInt(Z.anchor, 16) >>> 0;
  const st = []; let cur = null; for (const [t, d] of Z.starts) { if (!cur || t - cur[cur.length - 1].t > 1800) { cur = []; st.push(cur); } cur.push({ t, d: d === 1 ? true : d === 0 ? false : null }); }
  const S1 = st[0], T0 = S1[0].t, E = S1.map(e => ({ f: (e.t - T0) / rate - 5.2, d: e.d, c: 0.9, t: e.t }));
  const run = G => { const ms = [], plans = []; let L = null;
    for (let k = 3; k <= E.length; k++) { const Ek = E.slice(0, k); if (Ek.filter(e => e.d === true).length < 3) continue; const t = now();
      L = !L ? G.relock(A, 0, 20000, Ek, null, { keep: 400, sd: 0.5 }) : Object.assign(G.rescore(L, Ek, { keep: 400, sd: 0.5 }), { n: L.n });
      const S = G.merge(L.states).slice(0, 48), from = L.g0 + Math.ceil(Ek[Ek.length - 1].f) + 60, Tb = G.table(S, L.g0, from, 900, { v: 70, H0: 48, P: 39, B: 6 }), C = G.chances(S, Tb, 4, [[-1, 0.25], [0, 0.5], [1, 0.25]]), P = G.plan(C, from, from, 0.9);
      ms.push(now() - t); plans.push(P && [P.A, P.p, P.pp, P.aimed, S.length, S[0].s, S[0].w]); }
    return { ms, plans }; };
  run(GLBn); const Ro = run(GLBo), Rn = run(GLBn), mx = a => Math.round(Math.max(...a)), first = a => Math.round(a[0]), rest = a => Math.round(Math.max(...a.slice(1)));
  const same = J(Ro.plans) === J(Rn.plans); if (!same) console.log('     ' + J(Ro.plans).slice(0, 300) + '\n     ' + J(Rn.plans).slice(0, 300));
  console.log('     ms a start, v324: ' + Ro.ms.map(Math.round).join(' ') + '; now: ' + Rn.ms.map(Math.round).join(' '));
  ok(same && rest(Rn.ms) < rest(Ro.ms) / 2, '1. Lava Piranha, a later stretch over [0, 20000] (' + Rn.plans.length + ' coin starts: relock, then rescore, merge, the 900-frame table, the plan each): the same plans (' + same + '); the first relock ' + first(Ro.ms) + ' -> ' + first(Rn.ms) + ' ms, each start after it at most ' + rest(Ro.ms) + ' -> ' + rest(Rn.ms) + ' ms');
  const X = []; for (let i = 0; i < 12; i++) X.push({ s: rnd(), nc: rnd() % 24, M: 300, sh: 0 }); for (const x of X.slice(0, 2)) { GLPo.outcomes(x, 390, 1801); GLPn.outcomes(x, 390, 1801); }
  let t = now(); for (const x of X) GLPo.outcomes(x, 390, 1801); const po = (now() - t) / X.length; t = now(); for (const x of X) GLPn.outcomes(x, 390, 1801); const pn = (now() - t) / X.length;
  ok(pn < po, '1. the Spook\'s rows (1801 frames): ' + po.toFixed(1) + ' -> ' + pn.toFixed(1) + ' ms a state on one thread (262-344 states on 12-19: ' + (po * 300 / 1000).toFixed(1) + ' -> ' + (pn * 300 / 1000).toFixed(1) + ' s, before the workers split them)');
}
// ---- 2. the shaking line's solve: Jr. Troopa's line, the anchor cut to 16 bits (65k kernel hits)
const K = new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(fs.readFileSync(path.join(H, 'shared', 'shake_kernel', 'shake_kernel.wasm.b64'), 'utf8').trim(), 'base64')), {}).exports;
const kscan = cons => { const M = new Uint32Array(K.memory.buffer), put = (p, a) => a.forEach((v, i) => { M[p / 4 + i] = v >>> 0; }); put(K.ptrA(), cons.abs.map(x => x.a)); put(K.ptrC(), cons.abs.map(x => x.c)); put(K.ptrB(), cons.abs.map(x => x.b));
  const hits = []; for (let k = 0; k < 256; k++) { const m = K.scan((k * 0x1000000) >>> 0, 0x1000000, cons.abs.length, 0, 1024); for (let i = 0; i < m; i++) hits.push(M[K.ptrOut() / 4 + i] >>> 0); } return hits; };
const un4 = (b, n) => { const r = Buffer.from(b, 'base64'), o = new Uint8Array(n); for (let i = 0; i < n; i++) { const v = r[i >> 1]; o[i] = (i & 1 ? v & 15 : v >> 4) * 16 + 8; } return o; };
const JR = (() => { const D = require(path.join(H, 'charge_live', 'shake_data.js')), L = SHKn.lineOf(D.lines.jr), FX = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'shake_jr_4a.json.gz')))), N = FX.W * FX.H, fr = [];
  for (const f of FX.frames) { const g = un4(f.g4, N), off = SHKn.detect(L, g); if (off.score < 0.4) continue; const pres = SHKn.presence(L, g, off); if (pres.sc.filter(v => v >= 0.6).length >= 3) fr.push({ f: f.f, g, off, pres }); }
  const P = SHKn.plan(L, fr, { clip: 'skip' }); P.cons = { abs: P.cons.abs.slice(0, 16), pairs: [], nAbs: 16, A: P.cons.A };
  return { P, hits: kscan(P.cons), NG: L.n, seed0: FX.truth.seed0 }; })();
const plainP = P => ({ chain: P.chain.map(c => ({ f: c.f, list: c.list, abs: c.abs, meas: c.meas })), A: P.A, ref: P.ref, eq: P.eq });
{ const a = plainP(JR.P), b = plainP(JR.P); let t = now(); const Ro = SHKo.solve(JR.hits, a, 1, 40, 4, JR.NG); const mo = now() - t; t = now(); const Rn = SHKn.solve(JR.hits, b, 1, 40, 4, JR.NG); const mn = now() - t;
  ok(JR.hits.length > 50000 && J(Ro) === J(Rn) && J(a.chain) === J(b.chain) && Rn.sols.length === 1, '2. Jr. Troopa\'s line, 16 anchor bits: ' + JR.hits.length + ' kernel hits, SHK.solve as 53cffbd\'s (' + Rn.sols.length + ' seed ' + (Rn.sols[0] ? (Rn.sols[0].s[0] >>> 0).toString(16) : '-') + ', pass ' + Rn.pass + '): ' + Math.round(mo) + ' / ' + Math.round(mn) + ' ms on one thread'); }
// ---- 3. the page
const FX = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'console_1219_0855_fb.json.gz'))).toString('utf8'));
const LOG = '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/e1253440-ChargeTime-v320-2026-12-19_08-55-53.json';
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html'), page0 = process.env.PAGE0 || null;
  if (!fs.existsSync(page)) { ok(false, '3. no page build at ' + page); process.exit(1); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const open = async (file, settings) => { const p = await br.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(s => { try { localStorage.clear(); if (s) localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {}
      window.__lt = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {} }, settings || null);
    await p.goto('file://' + file); await p.waitForTimeout(1200); return p; };
  const ltMax = (p, t0) => p.evaluate(async t0 => { await new Promise(r => setTimeout(r, 400)); return Math.round(Math.max(0, ...window.__lt.filter(([s]) => s >= t0).map(([, d]) => d))); }, t0);
  const hasLog = fs.existsSync(LOG), cap = hasLog ? JSON.parse(fs.readFileSync(LOG, 'utf8')).chargeCaptures.find(c => c.stepT === 'Final Bowser T2') : null;
  // 3a. T3's re-lock through fb14Plan (the 08:55 path)
  const relock = async (file, sync, conf) => { const p = await open(file, FX.settings), E = s => p.evaluate(x => window.__tot.v111.ev(x), s);
    await E(`(() => { window.__fb14.reset(); window.__tot.setStep(RT().findIndex(s => s.fb14 === 2 && s.fb14role === 'lever')); const t = performance.now(); CHG.trig = { t }; FB14.M[2] = 584; FB14.pendChg = { M: 584, turn: 2 }; fb14ChgCands(); window.__T0 = t; return 1; })()`);
    const st = await p.evaluate(async cap => (await window.__tot.chgReplay(cap, { fb14: true, t0: window.__T0, maxAlts: 0 })).state, cap);
    await p.waitForTimeout(600);
    const r = JSON.parse(await p.evaluate(([sync, conf]) => window.__tot.v111.ev(`(async () => {
      window.__fb14RlSync = ${sync}; const CONF = ${conf}; const i3 = RT().findIndex(s => s.fb14 === 3 && s.fb14role === 'lever'); window.__tot.setStep(i3);
      const rate = FB14.rate, H = 800; FB14.inputs = [{ kind: 'nothing', F: 223, turn: 2 }, { kind: 'jelly', F: 750, turn: 3 }]; FB14.M[3] = 750; FB14.pendChg = null; FB14.pT = { 1: 1, 2: 223 };
      FB14.states = []; FB14.gone = false; FB14.relockTried = false; FB14.hit = null; FB14.freshPend = null; FB14.holdRefine = null; FB14.hideWatch = null; st.plan = null;
      FB14.t0 = performance.now() - (H + 10) * rate - num('vlag'); FB14.lastT = performance.now();
      const n0 = SLOG.length, t0 = performance.now(); let tPlan = 0; await new Promise(z => setTimeout(() => { const a = performance.now(); fb14Plan(); tPlan = performance.now() - a; z(); }, 0));     /* (a task of its own: the longtask observer sees it) */
      if (CONF) { await new Promise(z => setTimeout(z, 0)); fb14Input('nothing', 1000, 3, [[-1, 0.25], [0, 0.5], [1, 0.25]]); }     /* T3's confirm while the re-lock is pending: it is finished first */
      for (let i = 0; i < 400 && FB14.rlJob; i++) await new Promise(z => setTimeout(z, 10));
      const tAll = performance.now() - t0; let h = 0; const mix = x => { h = Math.imul(h ^ (x | 0), 16777619) >>> 0; };
      for (const S of FB14.states) { mix(S.s); mix(S.f); mix(S.l); mix(S.nc); mix(Math.round(S.w * 1e12)); mix(Math.round(S.lw * 1e9)); mix(S.err); mix(fb14Key(S) % 1e9); }
      const L = SLOG.slice(n0).filter(e => /^fb14(Input|SlamGuardSplit|Relock|RelockNone|RelockFlushed)$/.test(e.ev)).map(e => e.ev + ':' + (e.states != null ? e.states : '') + ':' + (e.n != null ? e.n : '') + ':' + (e.doubt != null ? e.doubt : ''));
      return JSON.stringify({ t0, tPlan: Math.round(tPlan), tAll: Math.round(tAll), n: FB14.states.length, h, L, relock: FB14.relock, plan: FB14.plan && (FB14.plan.none || FB14.plan.target), workers: SLOG.slice(n0).some(e => e.ev === 'fb14RelockBegin') }); })()`), [sync, !!conf]));
    r.lt = await ltMax(p, r.t0); r.st = st; await p.close(); return r; };
  let A0 = null, A1 = null, A2 = null, A3 = null, A4 = null;
  if (cap) { A1 = await relock(page, true); A2 = await relock(page, false); if (page0) A0 = await relock(page0, true);
    A3 = await relock(page, true, true); A4 = await relock(page, false, true);
    ok(A3.h === A4.h && J(A3.L) === J(A4.L.filter(x => !/^fb14RelockFlushed/.test(x))) && A4.L.some(x => /^fb14RelockFlushed/.test(x)) && A3.h !== A1.h, '3a. T3\'s confirm while the re-lock is pending: the re-lock is finished first (fb14RelockFlushed), then the input - the states as the one-task re-lock and the input (hash ' + A4.h + ')');
    console.log('     ' + JSON.stringify({ sync: A1, workers: A2, before: A0 && { tPlan: A0.tPlan, lt: A0.lt, n: A0.n, h: A0.h } }));
    ok(A1.st === 'locked' && A1.relock === 3 && A2.workers && A1.h === A2.h && A1.n === A2.n && J(A1.L) === J(A2.L) && (!A0 || (A0.h === A1.h && J(A0.L) === J(A1.L))),
      '3a. 08:55 T3\'s re-lock (T2\'s capture replayed, 1500 states x the Do Nothing / Jelly shifts, ' + A1.n + ' states after): the workers\' states and log lines = the one-task re-lock\'s' + (A0 ? ' = the before page\'s' : '') + ' (hash ' + A2.h + ')');
    ok(A2.lt < 100 && A2.tPlan < 100, '3a. the longest task: ' + (A0 ? 'before ' + A0.lt + ' ms, ' : '') + 'one-task ' + A1.lt + ' ms -> workers ' + A2.lt + ' ms (fb14Plan returned in ' + A2.tPlan + ' ms, the re-lock in ' + A2.tAll + ' ms)');
  } else console.log('     (3a skipped: no session log)');
  // 3b. Jr. Troopa's line solve on the page
  const solve = async (file, useW) => { const p = await open(file); const r = await p.evaluate(async ([P, hits, NG, useW]) => {
      const t0 = performance.now(), plain = () => JSON.parse(JSON.stringify(P)); let R, P1 = plain();
      R = await new Promise(z => setTimeout(() => z(useW ? window.SHKSEARCH.solveW(window.SHK, hits, P1, 1, 40, 4, NG) : window.SHK.solve(hits, P1, 1, 40, 4, NG)), 0));
      return { t0, ms: Math.round(performance.now() - t0), R: JSON.stringify(R), chain: JSON.stringify(P1.chain.map(c => c.f)) }; }, [plainP(JR.P), JR.hits, JR.NG, useW]);
    r.lt = await ltMax(p, r.t0); await p.close(); return r; };
  const B1 = await solve(page, false), B2 = await solve(page, true), B0 = page0 ? await solve(page0, false) : null;
  ok(B1.R === B2.R && B1.chain === B2.chain && JSON.parse(B2.R).sols.length === 1, '3b. Jr. Troopa\'s solve: SHKSEARCH.solveW = SHK.solve (' + JR.hits.length + ' hits, the same seed and labels)');
  ok(B2.lt < 100, '3b. the longest task: ' + (B0 ? 'before ' + B0.lt + ' ms, ' : '') + 'on the thread ' + B1.lt + ' ms -> workers ' + B2.lt + ' ms (the solve ' + B2.ms + ' ms)');
  // 3c. the Spook's table
  const table = async (file, sync) => { const p = await open(file); const r = await p.evaluate(async sync => window.__tot.v111.ev(`(async () => {
      window.__glTableSync = ${sync}; let q = 99; const rnd = () => (q = (Math.imul(q, 1103515245) + 12345) >>> 0); const S = []; for (let i = 0; i < 300; i++) S.push({ s: rnd(), nc: rnd() % 24, M: 250 + (i % 9), sh: i % 3 - 1, w: 1, key: 'k' + i });
      GL.states = S; GL.Mr0 = 258; const pl = glPlan; let got = 0; glPlan = () => { got = performance.now(); }; const sel = document.getElementById('gl-aim'); if (sel) sel.value = '0.9';
      const t0 = performance.now(); await new Promise(z => setTimeout(() => { glTable(); z(); }, 0)); for (let i = 0; i < 2000 && !GL.tabDone; i++) await new Promise(z => setTimeout(z, 5)); glPlan = pl;
      let h = 0; for (const a of GL.tab.m3.concat(GL.tab.m4)) for (let i = 0; i < a.length; i++) h = (Math.imul(h, 31) + a[i]) >>> 0;
      return JSON.stringify({ t0, ms: Math.round(got - t0), h, rows: GL.tab.m3.length, fast: GL.tab.fast, nw: GL.tab.nw || 0 }); })()`), sync); const o = JSON.parse(r); o.lt = await ltMax(p, o.t0); await p.close(); return o; };
  const C1 = await table(page, true), C2 = await table(page, false), C0 = page0 ? await table(page0, true) : null;
  ok(C1.h === C2.h && C1.rows === 300 && !C1.fast && C2.nw > 0 && (!C0 || C0.h === C1.h), '3c. the Spook\'s Consistent table (300 states x 1801 frames): the workers\' rows = the sliced rows' + (C0 ? ' = the before page\'s' : '') + ' (' + C2.nw + ' workers)');
  ok(C2.ms < C1.ms && C2.lt < 100, '3c. the table in ' + (C0 ? 'before ' + C0.ms + ' ms, ' : '') + 'sliced ' + C1.ms + ' ms -> workers ' + C2.ms + ' ms; the longest task ' + C2.lt + ' ms');
  // 3e. Lava Piranha's later stretch through the page's gbRelock (the window [0, 20000]): a coin start a task, the plans and the longest task
  const Z = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'console_v323', 'lp3_starts.json'))), ZA = parseInt(Z.anchor, 16) >>> 0;
  const lpRun = async (file, sync) => { const p = await open(file); const r = JSON.parse(await p.evaluate(([starts, A, sync]) => window.__tot.v111.ev(`(async () => {
      window.__gbRelockSync = ${sync}; const pb = playBeeps; playBeeps = () => false; GBR.cur = 'lp'; const G = GB.lp = gbNew('lp'), rate = 1000 / (60000 / 1001 / 2), S = ${JSON.stringify(starts)}, T0 = S[0][0];
      Object.assign(G, { anchors: [${A}], anchorT: 0, anchorF: null, ax: null, turn: 0, stretch: 2, lead: 0, st: 'locked', rate, T0, ev0: T0 });
      const E = S.map(([t, d]) => ({ f: (t - T0) / rate - GBX.LAT, d: d === 1 ? true : d === 0 ? false : null, c: 0.9, t })), out = [], ts = [], t0 = performance.now();
      for (let k = 3; k <= E.length; k++) { const Ek = E.slice(0, k); if (Ek.filter(e => e.d === true).length < 3) continue; GB_NOW = Ek[k - 1].t + 100; const a = performance.now();
        await new Promise(z => setTimeout(() => { gbRelock(G, Ek); z(); }, 0)); for (let i = 0; i < 500 && G.rw; i++) await new Promise(z => setTimeout(z, 5));
        ts.push(Math.round(performance.now() - a)); out.push(G.plan ? [G.plan.A, G.plan.p, G.plan.pp, G.S[0].s, G.S[0].w, G.L.n, G.L.best] : null); }
      GB_NOW = null; playBeeps = pb; return JSON.stringify({ t0, out, ts }); })()`), [Z.starts.slice(0, 18), ZA, sync]));
    r.lt = await ltMax(p, r.t0); await p.close(); return r; };
  const D1 = await lpRun(page, true), D2 = await lpRun(page, false), D0 = page0 ? await lpRun(page0, true) : null;
  console.log('     ms a start (page): ' + (D0 ? 'before ' + D0.ts.join(' ') + '; ' : '') + 'thread ' + D1.ts.join(' ') + '; workers ' + D2.ts.join(' '));
  ok(D1.out.length >= 8 && D1.out.every(Boolean) && J(D1.out) === J(D2.out) && (!D0 || J(D0.out) === J(D1.out)), '3e. Lava Piranha, a later stretch on the page (' + D1.out.length + ' coin starts, [0, 20000]): the workers\' plans = the thread\'s' + (D0 ? ' = the before page\'s' : '') + ' (last ' + J(D2.out[D2.out.length - 1]).slice(0, 60) + ')');
  ok(D2.lt < 100, '3e. the longest task: ' + (D0 ? 'before ' + D0.lt + ' ms, ' : '') + 'thread ' + D1.lt + ' ms -> workers ' + D2.lt + ' ms');
  // 3d. the 08:55 replay's longest task
  if (A2) ok(Math.max(A2.lt, B2.lt) < 100, '3d. 08:55 (the T3 re-lock + the Jr. Troopa solve): the longest main-thread task ' + (A0 ? Math.max(A0.lt, B0.lt) + ' ms (before) -> ' : '') + Math.max(A2.lt, B2.lt) + ' ms');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await br.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
