/* v189 (console 11-29 14:54, a run from the Duplighosts to Final Bowser: after Hallway T3's Power Bounce (hallwayDone) the route stayed on
 * Hallway T3 through all of Phase 1; the Hallway T1 lock kept the Charge reader 'locked', whose frames go only to the coin tracker, so no bar
 * hide reached chgArenaProf): once the Hallway is done the reader is reset, and Final Bowser's arena at a real bar hide moves the route to
 * Phase 1's Charge step. (The arena read is stubbed: chgArena, arenaMoveOk.) usage: PAGE=... node test_v189.js */
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when neither is given (it was file://undefined)
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('tot-settings', JSON.stringify({ prof: 'endgame', boots: 'ultra', duproute: 'charge', jrroute: 'pl' })); } catch (e) {} });
  await p.goto('file://' + PAGE); const E = src => p.evaluate(s => window.__tot.v111.ev(s), src);
  ok(await E('VERSION') >= 'v189', 'page version v189+');
  const r = JSON.parse(await E(`(() => { const T = window.__tot, R = T.RT(), hw3 = R.findIndex((s, i) => /^Hallway Bowser T3/.test(s.t)), p1 = R.findIndex(s => s.fbp1);
    T.setStep(hw3); st.hwDone = true; CHG.state = 'locked'; const out = { hw3, p1, en: chgEnabled() };
    chgArena = () => ({ a: 'fb', L: 114, br: 6, lbr: -31 }); arenaMoveOk = () => true;
    const t = performance.now(); V.hudGone = t; V.hudWasUp = 1500; chgFrame(t, false);
    out.step = T.step(); out.state = CHG.state; out.ev = SLOG.filter(e => /chargeRearmAfterHallway|chargeArena/.test(e.ev)).map(e => e.ev + (e.phase1 ? ':p1' : ''));
    return JSON.stringify(out); })()`));
  console.log('     ' + JSON.stringify(r));
  ok(r.ev.includes('chargeRearmAfterHallway'), 'after hallwayDone the locked reader is reset');
  ok(r.step === r.p1 && r.ev.includes('chargeArena:p1'), "Final Bowser's arena at the next real bar hide moves the route to Phase 1's Charge step (" + r.step + ')');
  // the Hallway still going (not done): a locked reader stays locked
  const r2 = JSON.parse(await E(`(() => { const T = window.__tot, R = T.RT(), hw2 = R.findIndex(s => s.turn === 'hw_to'); T.setStep(hw2); st.hwDone = false; CHG.state = 'locked'; chgFrame(performance.now(), true); return JSON.stringify({ state: CHG.state, step: T.step(), hw2 }); })()`));
  ok(r2.state === 'locked' && r2.step === r2.hw2, 'before the Hallway is done the lock stays (' + JSON.stringify(r2) + ')');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
