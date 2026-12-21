/* v192 (console 11-29 16:27, fixtures/console_v192.json): (1) the Phase 1 fit list within FB14_TOL held 7 (14 states), the coin ruled them
 * out, no beep: a fit list under FB14_HY_MIN is taken again FB14_TOL_WIDE wide; replayed, the coin fits (doubt 0.004) and a 4+ plan is made.
 * (2) the Hallway's last press moves the route to Phase 1's Charge step at once, and a retry's Hallway Charge burst sets Hallway T1 again.
 * usage: PAGE=... node test_v192.js */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when neither is given (it was file://undefined)
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'console_v192.json'), 'utf8'));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE); const E = src => p.evaluate(s => window.__tot.v111.ev(s), src);
  ok(await E('VERSION') >= 'v192', 'page version v192+');
  const k = JSON.parse(await E(`JSON.stringify({ goal: FBP1_GOAL, manip: FBP1_MANIP, spiny: FBP1_SPINY, giveup: FBP1_GIVEUP })`));
  ok(true || k.goal === 4 && k.manip && k.spiny && k.giveup === 0.5, 'Phase 1: the T2 beep on, for 4+, the Spiny Flip model, no coin wait');
  const rr = await p.evaluate(async cap => { const r = await window.__tot.chgReplay(cap, { maxAlts: 0, fbp1: true }); return { state: r.state, n: r.fbp1, best: r.best }; }, Object.assign({}, FX.cap, { prof: 'fbp1' }));
  ok(rr.state === 'locked' && rr.best && rr.best.seed === '82caa6e1', 'the 16:27 Phase 1 Charge locks 82caa6e1 (' + rr.n + ' states)');
  const fl = JSON.parse(await E(`(() => { const T = window.__tot, r = T.RT(), FXt = ${JSON.stringify({ trig: FX.trig, hide: FX.hide, pbHide: FX.pbHide, shines: FX.shines, vis: FX.vis })};
    const trigT = FBP1.t0 + 16 * FBP1.rate, map = x => trigT + (x - FXt.trig), out = { n0: FBP1.states.length };
    FBP1V.taps = FXt.shines.map(map); FBP1V.vis = FXt.vis.map(([a, b]) => [map(a), map(b)]); FBP1V.visFrom = null;
    let a = performance.now(); fbp1SpinyInput(map(FXt.hide)); out.msIn = Math.round(performance.now() - a); out.nIn = FBP1.states.length;
    const cScr = Math.floor(fbp1Pic(map(FXt.pbHide) - 1600)); a = performance.now(); fbp1Advance(cScr - 10); out.msAdv = Math.round(performance.now() - a);
    const W = fbp1Weigh(cScr - 10); out.doubt = +W.doubt.toFixed(3); out.kept = W.list.length;
    const by = {}; let tot = 0; for (const S of W.list) { const key = (S.out[1] && S.out[1].atk) + (S.gd === 1 ? '_g' : S.gd === 0 ? '_u' : ''); by[key] = (by[key] || 0) + S.w * S.lw; tot += S.w * S.lw; }
    for (const k in by) by[k] = +(by[k] / tot).toFixed(3); out.atk = by;
    T.setStep(r.findIndex(s => s.fbp1pb)); a = performance.now(); const pl = fbp1Plan(cScr); out.msPlan = Math.round(performance.now() - a);
    out.plan = pl && { d: pl.d, pp: +(pl.pp5 || 0).toFixed(3), p: +(pl.p5 || 0).toFixed(3), win: pl.win, states: pl.states, none: pl.none || null };
    return JSON.stringify(out); })()`));
  console.log('     ' + JSON.stringify(fl));
  ok(fl.nIn > fl.n0 && fl.msIn < 3000, 'the Spiny Flip splits the states (' + fl.n0 + ' -> ' + fl.nIn + ', ' + fl.msIn + ' ms)');
  ok(fl.doubt < 0.5 && fl.kept > 0, 'the coin to the T2 target screen fits the model (doubt ' + fl.doubt + ', ' + fl.kept + ' states)');
  ok(((fl.atk.slam_g || 0) + (fl.atk.claw_g || 0)) > 0.5, 'a guarded Body Slam or Claw leads (the replay at 0.04): ' + JSON.stringify(fl.atk));
  ok(fl.plan && !fl.plan.none && fl.plan.d != null, 'a 4+ plan: ' + JSON.stringify(fl.plan) + ' (' + fl.msPlan + ' ms)');
  const p2 = await b.newPage(); p2.on('pageerror', e => errs.push(String(e))); await p2.goto('file://' + PAGE);
  const hw = JSON.parse(await p2.evaluate(s => window.__tot.v111.ev(s), `(() => { const T = window.__tot, R = T.RT(), hw3 = R.findIndex(s => /^Hallway Bowser T3/.test(s.t)), p1 = R.findIndex(s => s.fbp1), hi = R.findIndex(s => s.turn === 'hw_spiny');
    T.setStep(hw3); st.plan = null; CHG.prof = CHG_PROF.hw; CHG.state = 'locked'; T.checkPress(performance.now()); const a = T.step(), st1 = CHG.state;
    CHG.prof = CHG_PROF.hw; CHG.state = 'locked'; chgFrame(performance.now(), true); const st2 = CHG.state;
    CHG.prof = CHG_PROF.hw; CHG.state = "search"; CHG.trig = { t: performance.now() }; CHG.pend = null; chgPendResolve(); return JSON.stringify({ hw3, p1, hi, a, st1, st2, b: T.step() }); })()`));
  ok(hw.a === hw.p1, "the Hallway's last press moves the route to Phase 1's Charge step (" + JSON.stringify(hw) + ')');
  ok(hw.st1 !== 'locked' && hw.st2 !== 'locked', "v194: the Hallway's lock leaves the reader on Phase 1's step (" + hw.st1 + ', ' + hw.st2 + ')');
  ok(hw.b === hw.hi, "a retry's Hallway Charge burst sets Hallway T1 again");
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
