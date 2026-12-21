/* v185 (console 11-29 10:48: "the bounce timer never started"; every console Phase 1 since v170 ended with no plan): the Phase 1 T2 rows
 * come from workers. The 11-26 13:33 Phase 1 (fixtures/console_v175.json) is replayed with the page's clock at the T2 target screen and
 * the live plan (fbp1Plan with no screen frame, as autoPlan calls it every 300 ms) must beep within 6 s, with no call over 150 ms on the
 * page's thread (the old way: 60 ms slices each 300 ms, the rows stale before the last state's was done: no plan in 10 s).
 * usage: PAGE=... node test_v185.js */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when neither is given (it was file://undefined)
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'console_v175.json'), 'utf8'));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE); const E = src => p.evaluate(s => window.__tot.v111.ev(s), src);
  ok(await E('VERSION') >= 'v185', 'page version v185+');
  const rr = await p.evaluate(async cap => { const r = await window.__tot.chgReplay(cap, { maxAlts: 0, fbp1: true }); return { state: r.state, best: r.best }; }, Object.assign({}, FX.cap, { prof: 'fbp1' }));
  ok(rr.state === 'locked' && rr.best && rr.best.seed === '6c284f85', 'the 13:33 Phase 1 Charge locks 6c284f85');
  const set = JSON.parse(await E(`(() => { const T = window.__tot, r = T.RT(), FXt = ${JSON.stringify({ trig: FX.trig, hide: FX.hide, pbHide: FX.pbHide, shines: FX.shines, vis: FX.vis })};
    // the page's now is the target screen 1.6 s before the Power Bounce's hide (the clip's): the clock moved back so
    const scr = FXt.pbHide - 1600, trigT0 = FBP1.t0 + 16 * FBP1.rate, off = trigT0 + (scr - FXt.trig) - performance.now(); FBP1.t0 -= off; FBP1.lockT = performance.now() - 20000;
    const trigT = FBP1.t0 + 16 * FBP1.rate, map = x => trigT + (x - FXt.trig);
    FBP1V.taps = FXt.shines.map(map); FBP1V.vis = FXt.vis.map(([a, b]) => [map(a), map(b)]); FBP1V.visFrom = null;
    fbp1SpinyInput(map(FXt.hide)); fbp1Advance(Math.floor(fbp1Pic(performance.now())) - 10); { const W = fbp1Weigh(Math.floor(fbp1Pic(performance.now())) - 10); if (W.list.length) FBP1.states = W.list; }     // (as fbp1Frame does on the way)
    T.setStep(r.findIndex(s => s.fbp1pb)); window.__t185 = { max: 0, calls: 0, t0: performance.now() };
    return JSON.stringify({ n: FBP1.states.length, wk: fbp1wOn() }); })()`));
  ok(set.wk, 'the Phase 1 row workers start (' + set.n + ' states)');
  const run = await p.evaluate(() => new Promise(res => { const Z = window.__t185, T = window.__tot;
    const tick = () => { const a = performance.now(); T.v111.ev('fbp1Plan()'); const ms = performance.now() - a; Z.max = Math.max(Z.max, ms); Z.calls++;
      const s = T.v106.st(); if (s.plan && s.plan.prof === 'fbp1') return res({ ms: Math.round(performance.now() - Z.t0), max: Math.round(Z.max), calls: Z.calls, plan: T.v111.ev('JSON.stringify(FBP1.plan)'), aheadMs: Math.round(s.plan.tPress - performance.now()) });
      if (performance.now() - Z.t0 > 12000) return res({ ms: null, max: Math.round(Z.max), calls: Z.calls, msg: s.msg, plan: T.v111.ev('JSON.stringify(FBP1.plan)') });
      setTimeout(tick, 300); };
    tick(); }));
  console.log('     ' + JSON.stringify(run));
  ok(run.ms != null && run.ms < 6000, 'the live plan beeps ' + run.ms + ' ms after the target screen');
  ok(run.ms != null && run.aheadMs > 500, 'its press is ahead of the clock (' + run.aheadMs + ' ms)');
  ok(run.max < 150, 'no plan call over 150 ms on the page (' + run.max + ' ms)');
  const pl = run.plan ? JSON.parse(run.plan) : null; ok(pl && pl.pp5 > 0.5, 'its 4+ share with a perfect press ' + (pl && pl.pp5 && pl.pp5.toFixed(3)));
  const eq = JSON.parse(await E(`(() => { const L = FBP1.states.filter(S => S._pb).slice(0, 40); let bad = 0, n = 0; for (const S of L) { const r = fbp1Row(S, S._pb.lo, S._pb.lo + S._pb.arr.length - 1); n++; if (!r || r.length !== S._pb.arr.length || r.some((v, i) => v !== S._pb.arr[i])) bad++; } return JSON.stringify({ n, bad }); })()`));
  ok(eq.n >= 20 && eq.bad === 0, "the workers' rows are the page's own (" + eq.n + ' states, ' + eq.bad + ' differ)');
  const lg = JSON.parse(await E(`JSON.stringify(SLOG.filter(e => /^fbP1Worker/.test(e.ev)))`)); console.log('     ' + JSON.stringify(lg).slice(0, 400));
  ok(!lg.some(e => e.ev === 'fbP1WorkerError'), 'no worker errors');
  // (2) Phase 2 T2 (console 11-29 10:55: six plans in 9 s, the countdown jumping 2 s <-> 5 s): a replan keeps the beeping frame unless another gains FB14_KEEP_GAIN
  const keep = async v1482 => JSON.parse(await E(`(() => { const a = 1300, share = []; for (let c = a; c <= 1520; c++) share.push(c >= 1438 && c <= 1440 ? 0.75 : c >= 1481 && c <= 1483 ? ${v1482} : 0.05);
    FB14.anchor = { 2: 1281 }; const S0 = FB14.states; FB14.states = []; window.__fb14NoBroad = true; const P0 = st.plan; st.plan = { fb14: 2, target: 1439 };
    const C = { a, b: 1520, share, target: 1482, pp: ${v1482}, doubt: 0, p: ${v1482} }; const R = fb14Anchor(C, 1350, 60, 2, [[0, 1]], 0);
    FB14.states = S0; window.__fb14NoBroad = false; st.plan = P0; return JSON.stringify({ target: R.target }); })()`));
  const k1 = await keep(0.79), k2 = await keep(0.9);
  // v197: during a refine st.plan is null and the refined plan is FB14.prevPlan: it counts the same
  const k3 = JSON.parse(await E(`(() => { const a = 1300, share = []; for (let c = a; c <= 1520; c++) share.push(c >= 1301 && c <= 1304 ? 0.71 : c >= 1277 && c <= 1278 ? 0.69 : 0.05);
    FB14.anchor = { 2: 1302 }; const S0 = FB14.states; FB14.states = []; window.__fb14NoBroad = true; const P0 = st.plan; st.plan = null; FB14.prevPlan = { fb14: 2, target: 1302 };
    const C = { a, b: 1520, share, target: 1277, pp: 0.693, doubt: 0, p: 0.69 }; const R = fb14Anchor(C, 1255, 30, 2, [[0, 1]], 0);
    FB14.states = S0; window.__fb14NoBroad = false; st.plan = P0; FB14.prevPlan = null; return JSON.stringify({ target: R.target }); })()`));
  ok(k3.target >= 1301 && k3.target <= 1304, 'v197: a refine keeps the refined plan 1302 against 1277 (' + k3.target + ')');
  ok(k1.target === 1439, 'T2: the beeping 1439 (0.75) stays against 1482 at 0.79 (' + k1.target + ')');
  ok(k2.target >= 1481 && k2.target <= 1483, 'T2: it gives way to the 1481-1483 run at 0.90 (' + k2.target + ')');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
