/* v332 (charge_live/README.md v332): the speed job - "t1 did not lock again. go through all of the code and make it more optimized, more
 * efficient, and fast" (console 12-20 09:06 / 09:10 on v330: T1's lock 12.0 / 7.4 s after its maps, the T1 press at about +2.1 s; frame gaps
 * 19-33 ms; 152-293 ms tasks). The same locks, states, plans and beeps as v330 (git 5a9e70f), sooner and with less work.
 *  1. node, the search kernel (charge_live/kernel.c) against 5a9e70f's on random maps: every stage-2 / fit / flower export bit for bit (the
 *     evscore cache on and off, after N and the maps change), stage 1's piece-wise scan (setR) = the whole scan; fb1score ms a candidate.
 *  2. node, fb14KeyPre (fb14_live.js) = v331's fb14KeyPre0 on random states; its ms for 12000 states.
 *  3. the page (TOT_OUT build; PAGE0 = a 5a9e70f build for the before column), the two session logs' T1 captures (uploads):
 *     3a. replayed into the tracker on a frozen clock: the lock (seed, score), its fits (hash), the 12000 states (hash) and the T1 plans
 *         after Cloud Nine (hash) - the same on the before page, the after page and the after page with every v332 switch off;
 *     3b. on the real clock: the maps -> lock time (09:10: the gap-history stream window, 1108 seeds; 09:06: the full search), before / after;
 *     3c. stage 1 of 09:06's read, 11 workers emulated in one thread: the union's top K the same with the shared thresholds, the work less;
 *     3d. T1's skip input on the 12000 states (fb14Input): before / after ms, the same states;
 *     3e. (with the 09:10 clip: CLIP=... or /dev/shm) the clip as the OBS camera through T1's lock and 15 s of the fight: the page thread's
 *         CPU per picture (a trace's thread times), the picture gaps, the longest task's CPU - before / after; no task over 100 ms of CPU.
 * usage: node test_v332_speed.js   (TOT_OUT=... the build; PAGE0=.../timeout_timer_standalone.html a 5a9e70f build; CPU=3 the workers) */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), vm = require('vm'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const BASE = '5a9e70f', git = f => cp.execFileSync('git', ['show', BASE + ':./' + f], { cwd: H, maxBuffer: 1 << 27 }).toString();
const UP = '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/';
const LOGS = { '09:10': UP + '49076194-ChargeTime-v330-2026-12-20_09-10-48.json', '09:06': UP + 'a83d2936-ChargeTime-v330-2026-12-20_09-06-52.json', '08:55': UP + 'e1253440-ChargeTime-v320-2026-12-19_08-55-53.json' }, CN = { '09:10': 126, '09:06': 131, '08:55': 125 };     // (08:55: T1 on Phase 1's stream)
const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html'), page0 = process.env.PAGE0 || null, CPU = process.env.CPU || '3';
const now = () => Number(process.hrtime.bigint()) / 1e6;
// ---- 1. the kernel
{ const inst = b64 => new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(b64.trim(), 'base64')), {}).exports;
  const A = inst(git('charge_live/kernel.wasm.b64')), B = inst(fs.readFileSync(path.join(H, 'charge_live', 'kernel.wasm.b64'), 'utf8')), B0 = inst(fs.readFileSync(path.join(H, 'charge_live', 'kernel.wasm.b64'), 'utf8'));
  let r = 332; const rnd = () => (r = (Math.imul(r, 1103515245) + 12345) >>> 0);
  const N = 48, ND = 96, L = 52 * 360 * (ND + 1), S = new Float32Array(L), C = new Float32Array(L);
  for (let n = 0; n < 52; n++) for (let t = 0; t < 360; t++) { let s = 0, c = 0; const o = (n * 360 + t) * (ND + 1); for (let d = 1; d <= ND; d++) { const w = 1 + (rnd() % 3); s += ((rnd() % 2001) - 1000) / 10 * w + Math.sin(t * 0.1 + n) * 30 * w; c += w; S[o + d] = s; C[o + d] = c; } }
  const pat = new Uint8Array(40 * 52); for (let p = 0; p < 40; p++) for (let n = 0; n < 48; n++) pat[p * 52 + n] = rnd() % 7 === 0 ? 1 : 0;
  for (const X of [A, B, B0]) { new Float32Array(X.memory.buffer, X.ptrS(), L).set(S); new Float32Array(X.memory.buffer, X.ptrC(), L).set(C); X.setAlt(0); X.setKA(4096); X.setMapSel(0); X.setHold(192); X.setHold2(0, 4096); X.prepare(N, ND); X.setK(2048); new Uint8Array(X.memory.buffer, X.patPtr(), pat.length).set(pat); X.setPatterns(40); }
  B0.setEvc(0);
  const fb = x => { const f = new Float32Array(1); f[0] = x; return new Uint32Array(f.buffer)[0]; };
  let bad = 0, n = 0; const eq = (a, b, c, m) => { n++; if (fb(a) !== fb(b) || fb(a) !== fb(c)) { bad++; if (bad < 4) console.log('     differs: ' + m, a, b, c); } };
  const seeds = []; for (let i = 0; i < 400; i++) seeds.push(rnd());
  const tm = X => { const t = now(); for (const s of seeds) X.fb1score(s ^ 0x55); return (now() - t) / seeds.length; }, tA = tm(A), tB = tm(B);
  const all = (fn, m) => eq(fn(A), fn(B), fn(B0), m);
  for (const s of seeds.slice(0, 120)) { all(X => X.fb1score(s), 'fb1score'); all(X => X.fb1scorev(s, 3, 5), 'fb1scorev');
    const v = new Int32Array(A.memory.buffer, A.fb1path(s), 52)[0]; for (const X of [B, B0]) X.fb1path(s);
    all(X => X.fb1struct(s, v), 'fb1struct'); for (let i = 0; i < 40 * 96; i += 13) all(X => new Float32Array(X.memory.buffer, X.sc3Ptr(), 40 * 96)[i], 'sc3');
    all(X => X.fb1aura(3, 5, 0), 'fb1aura'); all(X => X.fb1alts(3, 5, 0, 50, 100), 'fb1alts'); all(X => X.fb2best(s), 'fb2best'); all(X => X.fb2ub(s), 'fb2ub'); all(X => X.fb2cand(s, 10), 'fb2cand');
    all(X => X.lkfull(s, 0, 39), 'lkfull'); all(X => X.lkub(s), 'lkub'); all(X => { X.fb1end(s, 5, 48); return new Uint32Array(X.memory.buffer, X.endPtr(), 3)[2]; }, 'fb1end'); all(X => X.s1score(0, s), 's1score'); }
  for (const X of [A, B, B0]) X.setN(40); for (const s of seeds.slice(0, 20)) { all(X => X.fb2best(s ^ 1), 'N 40'); all(X => X.fb1score(s ^ 3), 'N 40 fb1'); }
  for (const X of [A, B, B0]) { const Sx = new Float32Array(X.memory.buffer, X.ptrS(), L); for (let i = 0; i < L; i += 3) Sx[i] *= 0.5; X.setN(48); }
  for (const s of seeds.slice(0, 20)) { all(X => X.fb2best(s ^ 5), 'new maps'); all(X => X.fb1score(s ^ 7), 'new maps fb1'); }
  ok(!bad, '1. the kernel: ' + n + ' outputs of every stage-2 / fit / flower export the same as 5a9e70f\'s, the cache on and off, after N and the maps change' + (bad ? ': ' + bad + ' differ' : ''));
  ok(tB < tA / 3, '1. fb1score (Final Bowser T1-T4 stage 2, a candidate): ' + tA.toFixed(1) + ' -> ' + tB.toFixed(1) + ' ms on one thread (400 candidates on the same maps)');
  // stage 1 in pieces of its residues = the whole scan (the same heap, the same order)
  const heap = (X, e) => { const c = X.heapN(e); return Array.from(new Float32Array(X.memory.buffer, X.heapS(e), c)).join() + '|' + Array.from(new Uint32Array(X.memory.buffer, X.heapD(e), c)).join(); };
  for (const X of [B, B0]) { X.setN(48); X.prepare(N, ND); X.setK(512); }
  let same = true; for (const [e, b] of [[0, 100], [1, 7], [0, 250]]) { B.stage1g(e, b, (b * 11897416) >>> 0, 11897416, -1e30); let r0 = 0, g = 0; B0.setR(0, 1); B0.stage1g(e, b, (b * 11897416) >>> 0, 11897416, -1e30); g = B0.lastG(); r0 = 1; while (r0 < g) { const ch = 1 + (r0 * 7) % 9000; B0.setR(r0, r0 + ch); B0.stage1g(e, b, (b * 11897416) >>> 0, 11897416, -1e30); r0 += ch; } B0.setR(0, 0xFFFFFFFF); if (heap(B, e) !== heap(B0, e)) same = false; }
  ok(same, '1. stage 1 scanned in pieces of its residues (setR, as the workers share their thresholds between them) = the whole scan: the same heaps');
}
// ---- 2. fb14KeyPre
{ const X = { window: {}, performance: { now: () => 0 }, console, Date }; vm.createContext(X);
  const src = fs.readFileSync(path.join(H, 'charge_live', 'fb14_live.js'), 'utf8'), end = src.split('\n').findIndex(l => l.startsWith('function fb14Cap('));
  vm.runInContext(src.split('\n').slice(0, end).join('\n').replace(/^const /gm, 'var ').replace(/^let /gm, 'var ') + '\nthis.K = { fb14KeyPre, fb14KeyPre0, fbNew };', X);
  let r = 7; const rnd = () => (r = (Math.imul(r, 1103515245) + 12345) >>> 0); const L = [];
  for (let i = 0; i < 12000; i++) { const resp = new Uint8Array(64); for (let k = 0; k < 6; k++) resp[rnd() % 64] = rnd() % 4; const out = {}; if (i % 3) out[1 + rnd() % 3] = { atk: ['fire', 'slam', 'claw', ''][rnd() % 4] };
    L.push(X.K.fbNew({ s: rnd(), nc: rnd() % 2000 - 30, f: rnd() % 3000, l: rnd() % 5, ph: [rnd() % 130, rnd() % 220], c: Array.from({ length: 20 }, () => rnd() % 3), wv: i % 5 ? -1e9 : rnd() % 900, lv: -1e9, rg: i % 2, wb: i % 7 === 0 ? 1 : undefined, gd2: i % 11 === 0 ? 1 : 0, resp, out })); }
  let bad = 0; for (const S of L) { const a = X.K.fb14KeyPre(S), b = X.K.fb14KeyPre0(S); if (a[0] !== b[0] || a[1] !== b[1]) bad++; }
  let t = now(); for (const S of L) X.K.fb14KeyPre0(S); const t0 = now() - t; t = now(); for (const S of L) X.K.fb14KeyPre(S); const t1 = now() - t;
  ok(!bad, '2. fb14KeyPre = v331\'s on 12000 random states (' + bad + ' differ); ' + t0.toFixed(1) + ' -> ' + t1.toFixed(1) + ' ms for the 12000');
}
// ---- 3. the page
(async () => {
  if (!fs.existsSync(page)) { ok(false, '3. no page build at ' + page); process.exit(1); }
  const have = ['09:10', '09:06'].every(k => fs.existsSync(LOGS[k])); if (!fs.existsSync(LOGS['08:55'])) delete LOGS['08:55']; if (!have) { console.log('     (3 skipped: the 12-20 session logs are not in the uploads)'); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
  const { chromium } = require('playwright'), br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), errs = [];
  const D = {}; for (const k in LOGS) D[k] = JSON.parse(fs.readFileSync(LOGS[k], 'utf8'));
  const optsOf = k => { const d = D[k], cap = d.chargeCaptures.find(c => c.prof === 'fb1'), p1 = d.chargeCaptures.find(c => c.prof === 'fbp1'), tsec = parseInt(cap.id.slice(0, 15), 10) / 1000, o = { maxAlts: 0, fb14: true };
    if (cap.stream) Object.assign(o, { stream: cap.stream.seed, streamHi: cap.stream.hi, hist: d.more.fbGaps.filter(g => g[2] < tsec - 5).map(g => [g[0], g[1]]), histSec: cap.info.stream.histWin.sec, lateStream: true }, p1 && p1.result.seed === cap.stream.seed ? { streamHow: 'p1' } : {}); return { cap, o }; };
  const open = async (file, k, flags, frozen) => { const p = await br.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(([s, fl, fz]) => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} Object.assign(window, fl || {}); const rn = performance.now.bind(performance); window.__rn = rn; if (fz) performance.now = () => (window.__clk != null ? window.__clk : rn());
      window.__lt = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {} }, [Object.assign({}, D[k].settings, { chgcpu: CPU }), flags, !!frozen]);
    await p.goto('file://' + file); await p.waitForTimeout(1200); return p; };
  // 3a. frozen clock: the lock, fits, states, plans
  const frozen = async (file, k, flags) => { const p = await open(file, k, flags, true), { cap, o } = optsOf(k);
    const r = JSON.parse(await p.evaluate(([cap, o, F]) => window.__tot.v111.ev(`(async () => { const mix = (h, x) => Math.imul(h ^ (x | 0), 16777619) >>> 0; const cap = ${JSON.stringify(cap)}, o = ${JSON.stringify(o)};
      window.__fb14.reset(); window.__tot.setStep(RT().findIndex(s => s.fb14 === 1)); const T0 = 100000; window.__clk = T0; o.t0 = T0 - 1850; const r = await window.__tot.chgReplay(cap, o);
      let h = 0; for (const S of FB14.states) { h = mix(h, S.s); h = mix(h, S.f); h = mix(h, S.l); h = mix(h, S.nc); h = mix(h, Math.round(S.w * 1e12)); h = mix(h, Math.round((S.lw || 1) * 1e9)); h = mix(h, S.err); h = mix(h, fb14Key(S) % 1e9); }
      let hy = 0; const Y = CHG.res && CHG.res.fb1 && CHG.res.fb1.hyps; if (Y && Y.hy) for (const x of Y.hy) { hy = mix(hy, x.p); hy = mix(hy, x.q); hy = mix(hy, x.br); hy = mix(hy, Math.round(x.sc * 100)); hy = mix(hy, x.s48); }
      window.__clk = T0 + 3000; fb14Input('cn', ${F}, 1, [[-1, 0.25], [0, 0.5], [1, 0.25]]); const pl = []; for (const c of [${F} + 40, ${F} + 90, ${F} + 150]) { fb14Plan(c); pl.push(JSON.stringify(FB14.plan, (k, v) => (k === 't' || k === 'ms' || k === 'tMade' || k === 'tPress' ? undefined : v))); }
      let ph = 0; for (const c of pl.join('|')) ph = mix(ph, c.charCodeAt(0));
      return JSON.stringify({ state: r.state, best: r.best && (r.best.seed + ' ' + r.best.score), n: FB14.states.length, h, hy, nHy: Y && Y.hy ? Y.hy.length : null, ph, plan: FB14.plan && (FB14.plan.target != null ? FB14.plan.target + ' ' + (FB14.plan.p || 0).toFixed(3) : FB14.plan.none) }); })()`), [cap, o, CN[k]]));
    await p.close(); return r; };
  const OFF = { __chgEvcOff: true, __chgNoShare: true, __chgMapsNoMemo: true, __fb14KeyOld: true, __cssNoCache: true, __readoutsEvery: true, __chgWorkersSync: true };
  for (const k of Object.keys(LOGS)) { const a = await frozen(page, k), z = await frozen(page, k, OFF), b = page0 ? await frozen(page0, k) : null, J = x => JSON.stringify(x);
    ok(a.state === 'locked' && a.n > 1000 && J(a) === J(z) && (!b || J(a) === J(b)), '3a. ' + k + ' T1 (frozen clock): the lock ' + a.best + ', ' + a.nHy + ' fits (hash ' + a.hy + '), ' + a.n + ' states (hash ' + a.h + '), the plans after Cloud Nine (hash ' + a.ph + ', ' + a.plan + ') - the same with every v332 switch off' + (b ? ' and on 5a9e70f' : '') + (J(a) === J(z) ? '' : ' | off: ' + J(z)) + (b && J(a) !== J(b) ? ' | before: ' + J(b) : '')); }
  // 3b. the real clock: maps -> lock
  const timed = async (file, k) => { const p = await open(file, k, null, false), { cap, o } = optsOf(k);
    const r = JSON.parse(await p.evaluate(([cap, o]) => window.__tot.v111.ev(`(async () => { const cap = ${JSON.stringify(cap)}, o = ${JSON.stringify(o)}; window.__fb14.reset(); window.__tot.setStep(RT().findIndex(s => s.fb14 === 1));
      o.t0 = performance.now() - 1850; const n0 = SLOG.length; const r = await window.__tot.chgReplay(cap, o); const L = SLOG.slice(n0), tM = (L.find(e => e.ev === 'fbStreamHistFirst' || e.ev === 'fbStreamSkipped') || {}).t, tL = (L.find(e => e.ev === 'fb14Lock') || {}).t;
      return JSON.stringify({ best: r.best && r.best.seed, search: CHG.info && CHG.info.searchMs, lockMs: tL != null && CHG.tSearch ? Math.round(tL - CHG.tSearch) : null, stage: CHG.info && CHG.info.stage }); })()`), [cap, o]));
    await p.close(); return r; };
  const T = {}; for (const k of ['09:10', '09:06']) { const a = await timed(page, k), b = page0 ? await timed(page0, k) : null; T[k] = { a, b };
    console.log('     ' + k + ' ' + JSON.stringify({ after: a, before: b }));
    ok(a.best && (!b || (a.best === b.best && a.lockMs < b.lockMs)), '3b. ' + k + ' T1 on the real clock (' + CPU + ' workers): the search -> fb14Lock ' + (b ? (b.lockMs / 1000).toFixed(1) + ' -> ' : '') + (a.lockMs / 1000).toFixed(1) + ' s (search ' + (b ? (b.search / 1000).toFixed(1) + ' -> ' : '') + (a.search / 1000).toFixed(1) + ' s)'); }
  // 3c. stage 1, 11 workers emulated: the shared thresholds
  { const p = await open(page, '09:06', null, false), { cap } = optsOf('09:06');
    await p.addInitScript(() => {}); await p.evaluate(() => { window.__msgs = []; const pm = Worker.prototype.postMessage; Worker.prototype.postMessage = function (m, t) { if (m && (m.type === 'init' || m.type === 'tasks') && window.__msgs.length < 64) { const c = Object.assign({}, m); delete c.ports; if (m.type === 'init') for (const k of ['S', 'C', 'S2', 'C2']) if (m[k]) c[k] = m[k].slice(); window.__msgs.push(c); } return pm.call(this, m, t); }; });
    const r = await p.evaluate(async cap => { await window.__tot.chgReplay(cap, { maxAlts: 0 }); const W = 11, M = window.__msgs, init = M.find(m => m.type === 'init'), T0 = M.filter(m => m.type === 'tasks'), all = [].concat(...T0.map(t => t.list));
      const tasks = Array.from({ length: W }, (_, k) => ({ list: all.filter((x, i) => i % W === k), h2: T0[0].h2, alt: T0[0].alt, altB: T0[0].altB }));     // (the page's deal: the bound order round-robin)
      const mk = async () => { const X = (await WebAssembly.instantiate(init.mod, {})).exports, m = init; new Float32Array(X.memory.buffer, X.ptrS(), m.S.length).set(m.S); new Float32Array(X.memory.buffer, X.ptrC(), m.C.length).set(m.C);
        if (m.S2) { new Float32Array(X.memory.buffer, X.ptrS2(), m.S2.length).set(m.S2); new Float32Array(X.memory.buffer, X.ptrC2(), m.C2.length).set(m.C2); }
        X.setAlt(m.S2 ? (m.altB ? 2 : 1) : 0); X.setKA(m.KA || 4096); X.setMapSel(0); X.setHold(m.hold || 0); X.setHold2(m.hold2 || 0, m.K2 || 4096); X.prepare(m.N, m.ND); X.setK(m.K); return X; };
      const F32 = new Float32Array(1), U32 = new Uint32Array(F32.buffer), dn = x => { if (!(x > -1e29)) return -1e30; F32[0] = x; if (x > 0) U32[0]--; else if (x < 0) U32[0]++; else return -1.4e-45; return F32[0]; };
      const run = async share => { const Xs = []; for (let k = 0; k < W; k++) Xs.push(await mk()); let ms = 0; const h2 = tasks[0].h2, alt = tasks[0].alt, altB = tasks[0].altB, Ks = [init.K, init.K, init.K2 || 4096], NR = 2 * W;
        const rep = X => [0, 1, 2].map(e => { const c = X.heapN(e); if (!c) return null; const a = new Float32Array(X.memory.buffer, X.heapS(e), c).slice().sort(); const o = []; for (let j = 1; j <= NR; j++) { const r = Math.min(c, Math.ceil(Ks[e] * j / NR)); o.push([r, a[c - r]]); } return o; });
        const comb = (R, e) => { const cand = []; for (const x of R) if (x && x[e]) for (const [, v] of x[e]) cand.push(v); cand.sort((a, b) => b - a); for (const v of cand) { let t = 0; for (const x of R) { if (!x || !x[e]) continue; let c = 0; for (const [r, s] of x[e]) if (s >= v && r > c) c = r; t += c; } if (t >= Ks[e]) return v; } return -1e30; };
        const st = Xs.map(() => ({ i: 0, r0: 0, g: 0 })); let V = [-1e30, -1e30, -1e30], turn = 0;
        for (let live = true; live;) { live = false; if (share && turn++ % W === 0) { const R = Xs.map(rep); V = [0, 1, 2].map(e => comb(R, e)); }
          for (let k = 0; k < W; k++) { const L = tasks[k].list, q = st[k]; if (q.i >= L.length) continue; live = true; const [e2, b] = L[q.i], X = Xs[k], xp = share ? dn(V[e2]) : -1e30, xh = share && h2 && e2 === 0 ? dn(V[2]) : -1e30, t0 = performance.now();
            if (q.r0 === 0 && X.ub(e2, b) <= Math.max(X.thr(e2), xp) && (!h2 || e2 === 1 || X.ub(e2 + 2, b) <= Math.max(X.thr(e2 + 2), xh)) && (!alt || (e2 === 1 && !altB) || X.ub(e2 + 4, b) <= X.thr(e2 + 4))) { q.i++; ms += performance.now() - t0; continue; }
            X.setExt2(xh); if (!share) { X.stage1g(e2, b, (b * 11897416) >>> 0, 11897416, xp); q.i++; }
            else { if (q.r0 === 0) { X.setR(0, 1); X.stage1g(e2, b, (b * 11897416) >>> 0, 11897416, xp); q.g = X.lastG(); q.r0 = 1; } const ch = Math.max(1, Math.ceil(q.g / 16)); X.setR(q.r0, q.r0 + ch); X.stage1g(e2, b, (b * 11897416) >>> 0, 11897416, xp); X.setR(0, 0xFFFFFFFF); q.r0 += ch; if (q.r0 >= q.g) { q.i++; q.r0 = 0; } }
            X.setExt2(-1e30); ms += performance.now() - t0; } }
        const top = []; for (const e of [0, 1, 2, 4, 5]) { const A = []; for (const X of Xs) { const c = X.heapN(e), s = new Float32Array(X.memory.buffer, X.heapS(e), c), d = new Uint32Array(X.memory.buffer, X.heapD(e), c); for (let i = 0; i < c; i++) A.push([s[i], d[i]]); }
          A.sort((a, b) => b[0] - a[0] || a[1] - b[1]); top.push(A.slice(0, e >= 4 ? 16384 : e >= 2 ? 4096 : init.K).map(x => x[1]).join()); }
        return { ms: Math.round(ms), top }; };
      const A = await run(false), B = await run(true); return { a: A.ms, b: B.ms, same: A.top.every((x, i) => x === B.top[i]), K: init.K };
    }, cap);
    ok(r.same && r.b < r.a, '3c. 09:06 T1 stage 1, 11 workers emulated on one thread: the union\'s top ' + r.K + ' (plain, held, second placement) the same with the shared thresholds; the work ' + (r.a / 1000).toFixed(1) + ' -> ' + (r.b / 1000).toFixed(1) + ' s of CPU');
    await p.close(); }
  // 3d. T1's skip input on 12000 states
  const skip = async file => { const p = await open(file, '09:10', null, true), { cap, o } = optsOf('09:10');
    const r = JSON.parse(await p.evaluate(([cap, o]) => window.__tot.v111.ev(`(async () => { const mix = (h, x) => Math.imul(h ^ (x | 0), 16777619) >>> 0; const cap = ${JSON.stringify(cap)}, o = ${JSON.stringify(o)}; window.__fb14.reset(); window.__tot.setStep(RT().findIndex(s => s.fb14 === 1));
      const T0 = 100000; window.__clk = T0; o.t0 = T0 - 1850; await window.__tot.chgReplay(cap, o); window.__clk = T0 + 3000; fb14Input('cn', 126, 1, [[-1, 0.25], [0, 0.5], [1, 0.25]]); window.__clk = T0 + 13000;
      const L0 = FB14.states.slice(), ms = []; let h = 0; for (let k = 0; k < 3; k++) { FB14.states = L0.map(fbClone); const t = window.__rn(); fb14Input('skip', 422, 1, FB14_SKSHIFTS); ms.push(window.__rn() - t); }
      for (const S of FB14.states) { h = mix(h, S.s); h = mix(h, S.f); h = mix(h, Math.round(S.w * 1e12)); h = mix(h, fb14Key(S) % 1e9); }
      return JSON.stringify({ ms: Math.round(ms.slice().sort((a, b) => a - b)[1]), n: FB14.states.length, h }); })()`), [cap, o]));
    await p.close(); return r; };
  { const a = await skip(page), b = page0 ? await skip(page0) : null;
    ok(a.n > 1000 && (!b || (a.h === b.h && a.ms < b.ms)), '3d. T1\'s skip input (fb14Input, ' + a.n + ' states x 7 shifts): ' + (b ? b.ms + ' -> ' : '') + a.ms + ' ms on this machine, the same states (hash ' + a.h + ')'); }
  // 3e. the clip as the camera
  const CLIP = process.env.CLIP || '/dev/shm/ct330b.cPkQ/2026-12-20 09-08-11.mkv';
  if (fs.existsSync(CLIP)) {
    const dir = fs.mkdtempSync('/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/v332clip-'), vid = path.join(dir, 'clip.webm');
    try { cp.execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', '3', '-t', '14', '-i', CLIP, '-an', '-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '16', '-b:v', '2500k', '-threads', '3', '-r', '60', vid], { timeout: 1500000 }); } catch (e) { console.log('     (3e: the clip did not transcode: ' + String(e.message).slice(0, 80) + ')'); }
    if (fs.existsSync(vid)) {
      const http = require('http');
      const cam = async (file, secs) => { const srv = http.createServer((q, r) => { const f = q.url.startsWith('/vid') ? vid : file, st = fs.statSync(f); r.writeHead(200, { 'Content-Type': f.endsWith('.webm') ? 'video/webm' : 'text/html', 'Content-Length': st.size }); fs.createReadStream(f).pipe(r); });
        await new Promise(z => srv.listen(0, '127.0.0.1', z)); const base = 'http://127.0.0.1:' + srv.address().port, d = D['09:10'], { cap, o } = optsOf('09:10');
        const ctx = await br.newContext({ viewport: { width: 1280, height: 900 } }), p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
        const ref = Array.from({ length: 24 * 16 }, (_, i) => ((i + (i / 24 | 0)) & 1) * 255), TG = {}; for (const c of ['M', 'S', 'B', 'L', 'K', 'G', 'P', 'W']) TG['jr_' + c] = { box: { x: 0.3, y: 0.26, w: 0.27, h: 0.25 }, ref };
        await p.addInitScript(([s, boxes, TG, src]) => { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); localStorage.setItem('tot-boxes', JSON.stringify(boxes)); localStorage.setItem('tot-targets', JSON.stringify(TG)); localStorage.setItem('tot-camauto', '1');
          const md = navigator.mediaDevices; md.enumerateDevices = async () => [{ kind: 'videoinput', label: 'OBS Virtual Camera', deviceId: 'obs1', groupId: 'g' }];
          md.getUserMedia = async () => { const v = document.createElement('video'); v.src = src; v.muted = true; v.loop = true; v.style.cssText = 'position:fixed;left:-2000px;width:64px'; document.documentElement.appendChild(v); await v.play(); const st = v.captureStream(), t = st.getVideoTracks()[0]; Object.defineProperty(t, 'label', { value: 'OBS Virtual Camera' }); return st; };
          navigator.permissions.query = async () => ({ state: 'granted' }); }, [Object.assign({}, d.settings, { chgcpu: CPU }), d.more.boxes, TG, base + '/vid.webm']);
        await p.goto(base + '/page.html'); await p.waitForTimeout(2500);
        if (!(await p.evaluate(() => window.__tot.v111.ev('!!V.camOn')))) { await p.evaluate(() => { const b = document.getElementById('cam-start'); if (b) b.click(); }); await p.waitForTimeout(2000); }
        await p.evaluate(([cap, o]) => window.__tot.v111.ev(`(async () => { const cap = ${JSON.stringify(cap)}, o = ${JSON.stringify(o)}; chgReset(); window.__fb14.reset(); window.__tot.setStep(RT().findIndex(s => s.fb14 === 1)); chgReset(); o.t0 = performance.now() - 1850; await window.__tot.chgReplay(cap, o); return 1; })()`), [cap, o]);
        await p.waitForTimeout(1000); await p.evaluate(() => window.__tot.v111.ev(`(() => { V.fstat = { t0: performance.now(), n: {}, gaps: [], last: null }; return 1; })()`));
        await br.startTracing(p, { categories: ['toplevel', 'disabled-by-default-devtools.timeline'] }); await p.waitForTimeout(secs * 1000); const buf = await br.stopTracing();
        const R = JSON.parse(await p.evaluate(() => window.__tot.v111.ev(`(() => { const G = V.fstat.gaps, m = G.reduce((a, x) => a + x, 0) / (G.length || 1); return JSON.stringify({ n: G.length, gap: +m.toFixed(1), on: !!V.camOn, fb14: FB14.on }); })()`)));
        const tr = JSON.parse(buf.toString()), E = tr.traceEvents || tr, names = {}; for (const e of E) if (e.ph === 'M' && e.name === 'thread_name') names[e.pid + ':' + e.tid] = e.args.name;
        const main = new Set(Object.keys(names).filter(x => names[x] === 'CrRendererMain')); let cpu = 0, mx = 0; for (const e of E) if (e.ph === 'X' && main.has(e.pid + ':' + e.tid) && e.name === 'ThreadControllerImpl::RunTask') { cpu += e.tdur || 0; mx = Math.max(mx, e.tdur || 0); }
        await ctx.close(); srv.close(); return Object.assign(R, { cpuPic: R.n ? +(cpu / 1000 / R.n).toFixed(1) : null, maxCpu: Math.round(mx / 1000) }); };
      const a = await cam(page, 15), b = page0 ? await cam(page0, 15) : null;
      console.log('     ' + JSON.stringify({ after: a, before: b }));
      ok(a.on && a.fb14 && a.n > 50 && a.maxCpu < 100 && (!b || a.cpuPic < b.cpuPic), '3e. the 09:10 clip as the camera, T1 locked, 15 s of the fight: the page thread\'s CPU a picture ' + (b ? b.cpuPic + ' -> ' : '') + a.cpuPic + ' ms, gaps ' + (b ? b.gap + ' -> ' : '') + a.gap + ' ms (headless, software video), the longest task ' + (b ? b.maxCpu + ' -> ' : '') + a.maxCpu + ' ms of CPU');
    }
  } else console.log('     (3e skipped: no 09:10 clip)');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await br.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
