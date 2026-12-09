/* v232 (console 2026-12-03 19:30, Normal Boots Goombario):
 * 1. Hallway: after Time Out the route stays on T2 for Goombario's T2 Charge (its own step), then T3.
 * 2. Final Bowser: phase 1 T1's Charge with Mario on phase 2's spot (NCC 0.89) right after the arena's intro (one menu since the break)
 *    holds the Phase 1 step; after the phase change cutscene (a 20 s+ break) and three menus, the Super Charge is phase 2 T2's.
 * 3. A phase 2 turn with no Charge read yet: the first bar hide (Mario's own menu) is not Goombario's confirm, even with a trigger left
 *    by a false one. usage: node test_v232.js [PAGE] */
'use strict';
const { chromium } = require('playwright');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => localStorage.clear()); await p.goto('file://' + PAGE);
  const r = await p.evaluate(() => {
    const T = window.__tot, ev = T.v111.ev, out = { v: T.VERSION };
    for (const [id, v] of [['s-boots', 'normal'], ['s-fbnbroute', 'goomba']]) { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change')); }
    const L = T.RT(), to = L.findIndex(s => s.prof === 'timeout' && s.seq === 'nbhw');
    out.afterTO = { t: L[to + 1].t, label: L[to + 1].label, jr: L[to + 1].jr, next: L[to + 2].t, nextLabel: L[to + 2].label.slice(0, 30), nextJr: L[to + 2].jr };
    // 2
    window.__fbnbNoAuto = true;     // v261: the T2 read's move (the fallback) checked here; the move on phase 2 T1's 2nd hide in test_v261_nbg.js
    const hold = L.findIndex(s => s.fbnbP1); T.setStep(hold); const t0 = performance.now() - 200000;
    ev(`fbnbBar(${t0}, 2000); fbnbBar(${t0 + 45000}, 1700)`);     // the arena's intro, then Mario's T1 menu
    ev(`CHG.trig = { t: ${t0 + 45500} }; CHG.state = 'search';`);     // v262: the burst on the hides' clock (a Super Charge counts only right after a hide)
    out.p1 = ev('fbnbHold(0.89)'); out.p1Step = T.step() === hold; out.p1Msg = T.st.msg; ev(`FBNB.p1At = ${t0 + 46000}`);     // (on the test's clock)
    ev(`fbnbBar(${t0 + 60000}, 3000); fbnbBar(${t0 + 75000}, 2000); fbnbBar(${t0 + 130000}, 1700); fbnbBar(${t0 + 146000}, 2600); fbnbBar(${t0 + 156000}, 6500)`);     // phase 1 T2 / T3, the phase change, Peach Beam, Goombario, Mario's T2 menu
    out.breakMsg = T.st.msg;
    ev(`CHG.trig = { t: ${t0 + 156500} }`); out.p2 = ev('fbnbHold(0.89)'); out.p2Nbg = T.RT()[T.step()].nbg; window.__fbnbNoAuto = undefined;
    // 3
    const t3 = T.RT().findIndex(s => s.nbg === 3); T.setStep(t3);
    ev(`CHG.state = 'armed'; CHG.trig = { t: performance.now() - 6000, fal: true };`); const n0 = ev('SLOG.length');
    ev('fb2NbgHide(performance.now(), 6500)'); out.menuStep = T.RT()[T.step()].nbg; out.menuEv = ev(`SLOG.slice(${n0}).map(e => e.ev).join()`);
    return out; });
  console.log(JSON.stringify(r));
  ok(r.v >= 'v232', 'page version v232+');
  ok(/T2$/.test(r.afterTO.t) && /^Goombario: Charge/.test(r.afterTO.label) && r.afterTO.jr === 3 && /T3$/.test(r.afterTO.next) && /^Maple Syrup/.test(r.afterTO.nextLabel) && r.afterTO.nextJr === 5, '1. after Time Out: Goombario\'s T2 Charge on T2, then T3 (' + JSON.stringify(r.afterTO) + ')');
  ok(r.p1 === 'p1' && r.p1Step && /Phase 1/.test(r.p1Msg || ''), '2. phase 1 T1\'s Charge (NCC 0.89, one menu after the intro) holds the Phase 1 step');
  ok(/Phase 2 seen|Phase 2 T1.*no need to step/.test(r.breakMsg || ''), '2. the phase change cutscene is shown on the holding step (v257 / v261 words): ' + r.breakMsg);
  ok(r.p2 === 'p2' && r.p2Nbg === 2, '2. after the phase change and three menus: phase 2 T2');
  ok(r.menuStep === 3 && /fb2NbgMenuHide/.test(r.menuEv), '3. Mario\'s menu (no Charge read yet, a false trigger left) does not move phase 2 T3 on (' + r.menuEv + ')');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
