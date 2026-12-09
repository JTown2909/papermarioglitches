/* v217 (console 2026-12-01 17:20, Normal Boots, v215):
 * 1. Press A: a box-A plan is not cancelled by the target-screen rule (planScreenLost): Jr. T2 / T4 and Hallway T1 had no beeps.
 * 2. Normal Boots Hallway T5 (hwpb6n) plans from the carry (it never could live: not in zwPlan's list).
 * 3. Normal Boots Jr. T7 (jrpb5n) aims at 5+ (not a 6).
 * 4. Normal Boots Goombario Final Bowser: a Phase 1 holding step after the Hallway; a Super Charge read with Mario where Phase 1 has him
 *    (0.15) holds it; one with Mario where phase 2 has him (0.89) moves the route to phase 2 T2 with the read kept; Goombario's bar
 *    hides on the holding step move nothing.
 * usage: node test_v217.js [PAGE] */
'use strict';
const { chromium } = require('playwright'), fs = require('fs');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => localStorage.clear()); await p.goto('file://' + PAGE);
  const r = await p.evaluate(() => {
    const T = window.__tot, ev = T.v111.ev, out = {};
    for (const [id, v] of [['s-boots', 'normal'], ['s-fbnbroute', 'goomba']]) { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change')); }
    // 1
    const jr2 = T.RT().findIndex(s => s.seq === 'nbjr' && /T2$/.test(s.t)); T.setStep(jr2);
    ev(`V.lostSince = performance.now() - 5000; V.onAt = 0; st.plan = { tMade: performance.now() - 100, tPress: performance.now() + 3000, target: 200, prof: PROF().id, nbK: 3, early: false };`);
    out.boxKept = !ev('planScreenLost(performance.now())') && !!T.st.plan;
    ev(`st.plan = { tMade: performance.now() - 100, tPress: performance.now() + 3000, target: 200, prof: 'timeout', early: false };`);
    const to = T.RT().findIndex(s => s.seq === 'nbhw' && /T2$/.test(s.t)); T.setStep(to); ev(`V.lostSince = performance.now() - 5000; st.plan = { tMade: performance.now() - 100, tPress: performance.now() + 3000, target: 200, prof: 'timeout', early: false };`);
    out.otherLost = ev('planScreenLost(performance.now())');
    // 2 / 3 (the source: hwpb6n in zwPlan's list; jrpb5n's goal)
    out.hw = /PROF\(\)\.id === 'hwpb6n' \|\| dupZw\(\)/.test(document.documentElement.innerHTML) ;
    out.jrGoal = /prof\.id === 'jrpb5n' \? 'safe3'/.test(document.documentElement.innerHTML);
    // 4
    const L = T.RT(), hold = L.findIndex(s => s.fbnbP1), hwLast = L.findIndex(s => s.seq === 'nbhw' && /T5$/.test(s.t)), t2 = L.findIndex(s => s.nbg === 2);
    out.order = { hwLast, hold, t2 };
    T.setStep(hold); out.prof = (T.chgProfNow() || {}).id;
    ev(`CHG.trig = { t: performance.now() - 3000 }; fb2NbgHide(performance.now(), 3000)`); out.hideHeld = T.step() === hold;
    if (ev("typeof fbnbReset") === 'function') ev('fbnbReset()');     // v262: each read on a fresh count (a Super Charge counts only right after a hide)
    out.p1 = ev('fbnbHold(0.15)'); out.afterP1 = T.step() === hold;
    if (ev("typeof fbnbReset") === 'function') ev('fbnbReset(); fbnbBar(performance.now() - 2500, 8000)');
    ev(`CHG.trig = { t: performance.now() - 2000, mark: 'T2' }; CHG.state = 'search';`);
    out.p2 = ev('fbnbHold(0.89)'); out.afterP2 = T.RT()[T.step()].nbg; out.readKept = ev("!!(CHG.trig && CHG.trig.mark === 'T2')");
    return out; });
  console.log(JSON.stringify(r));
  ok(r.boxKept && r.otherLost, '1. a box-A plan survives the target-screen rule (another plan off its screen is still cancelled)');
  ok(r.hw, '2. Normal Boots Hallway T5 (hwpb6n) plans from the carried seed');
  ok(r.jrGoal, '3. Normal Boots Jr. T7 aims at the widest 5+ window');
  ok(r.order.hold === r.order.hwLast + 1 && r.order.t2 > r.order.hold && r.prof === 'fb2', '4. after the Hallway: Phase 1\'s holding step (reading Super Charges), then phase 2 T2 (' + JSON.stringify(r.order) + ')');
  ok(r.hideHeld && r.p1 === 'p1' && r.afterP1, '4. Phase 1: Goombario\'s bar hides and a Super Charge with Mario at Phase 1\'s place move nothing');
  ok(r.p2 === 'p2' && r.afterP2 === 2 && r.readKept, '4. a Super Charge with Mario at phase 2\'s place moves the route to phase 2 T2 with its read kept');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
