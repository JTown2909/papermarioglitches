/* v196 (console 11-29 17:37, a run from the Duplighosts: no beep in Phase 2 - T6's and the backup T7's plans were made and their beeps
 * stopped 0.1 s later as 'late': the Hallway's tracker, still on in Final Bowser, re-scored them on its own states): the tracker leaves
 * Final Bowser's plans alone, and the move to Phase 1 turns it off. usage: PAGE=... node test_v196.js */
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when neither is given (it was file://undefined)
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE); const E = src => p.evaluate(s => window.__tot.v111.ev(s), src);
  ok(await E('VERSION') >= 'v196', 'page version v196+');
  const r = JSON.parse(await E(`(() => { const T = window.__tot, R = T.RT(), k6 = R.findIndex(s => s.turn === 'fb2_k'); T.setStep(k6); const now = performance.now();
    zw.on = true; zw.fight = 'hw'; const n0 = SLOG.filter(e => e.ev === 'beepsStopped').length;
    st.plan = { prof: 'fb2', tMade: now - 100, tPress: now + 3000, target: 234, zwAbs: 234, w: { start: 233, end: 234, length: 2 }, mix: { zw: true, p: 0.68, pp: 0.86 } };
    let err = null; try { T.v106.zwTick(now); } catch (e) { err = String(e); }
    const out = { stopped: !!st.plan.stopped, logged: SLOG.filter(e => e.ev === 'beepsStopped').length - n0, err };
    // T1-T4's plans too (console 17:37: all of Phase 2's were stopped, 'late' / 'no new plan')
    for (const turn of [1, 2, 3, 4]) { const k = R.findIndex(s => s.fb14 === turn && s.fb14role === 'lever'); T.setStep(k); zw.on = true; zw.fight = 'hw';
      st.plan = { prof: 'fb14', fb14: turn, tMade: now - 100, tPress: now + 3000, target: 400, zwAbs: 400, w: { start: 399, end: 401, length: 3 }, mix: { zw: true, p: 0.8, pp: 0.9, fb14: turn } };
      try { ZWD.t = 0; T.v106.zwTick(performance.now()); } catch (e) { out.err = String(e); } if (st.plan.stopped) out.stopped = true; }
    out.logged = SLOG.filter(e => e.ev === 'beepsStopped').length - n0;
    // the Hallway's last press: the tracker off
    const hw3 = R.findIndex(s => /^Hallway Bowser T3/.test(s.t)); T.setStep(hw3); zw.on = true; zw.fight = 'hw'; st.plan = null; T.checkPress(performance.now()); out.zwAfter = zw.on; out.step = T.step(); out.p1 = R.findIndex(s => s.fbp1);
    st.plan = null; zw.on = false; return JSON.stringify(out); })()`));
  console.log('     ' + JSON.stringify(r));
  ok(!r.stopped && r.logged === 0 && !r.err, "Final Bowser's plans (T6 and T1-T4) are not stopped by the Hallway's tracker");
  ok(r.step === r.p1 && r.zwAfter === false, "the move to Phase 1 turns the Hallway's tracker off");
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
