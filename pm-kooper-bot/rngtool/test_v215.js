/* v215 (console 2026-12-01 16:51, v214):
 * 1. a browser that ran v211-v214 (tot-nbccA set, "wait" still saved: the switch was never saved) moves to Press A, and it is saved.
 * 2. Normal Boots Hallway: Time Out's hide held after a long wait on its screen and the bar gone 13.6 s (Time Out, Bowser stopped) counts
 *    (it was dropped as a reset: every later confirm counted one behind), with its target screen's close or as the expected Time Out.
 * 3. a no-roll Goombario Charge (Hallway T3) moves the route at his confirm, not at his box's A.
 * 4. Normal Boots Duplighosts with 10 first-coin frames held still aim at all 4.
 * usage: node test_v215.js [PAGE] */
'use strict';
const { chromium } = require('playwright');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify({ nbcc: 'wait', boots: 'normal' })); localStorage.setItem('tot-nbccA', '1'); sessionStorage.setItem('seeded', '1'); } });
  await p.goto('file://' + PAGE);
  const m1 = await p.evaluate(() => ({ v: document.getElementById('s-nbcc').value, saved: JSON.parse(localStorage.getItem('tot-settings') || '{}').nbcc }));
  await p.reload(); const m2 = await p.evaluate(() => document.getElementById('s-nbcc').value);
  ok(m1.v === 'cancel' && m1.saved === 'cancel' && m2 === 'cancel', '1. v211-v214 browsers: Press A, saved, kept across a reload (' + JSON.stringify(m1) + ', after reload ' + m2 + ')');
  const r = await p.evaluate(() => {
    const T = window.__tot, ev = T.v111.ev, out = {};
    const bs = document.getElementById('s-boots'); bs.value = 'normal'; bs.dispatchEvent(new Event('change'));
    const L = T.RT(), at = t => L.findIndex(s => s.seq === 'nbhw' && s.t.endsWith(t)), seq = T.HW_SEQ_NB, idx = (id, t) => seq.findIndex(q => q.id === id && q.t === t);
    // 2
    T.setStep(at('T2')); ev(`JRT.on = true; JRT.seq = 'nbhw'; JRT.k = ${idx('to_nb', 'T2')}; JRT.inputs = []; JRT.cancel = null; JRT.ccPend = null;`);
    const k0 = ev('JRT.k'), tH = performance.now() - 14000;
    ev(`V.lastClose = ${tH - 34}; JRT.bar.held = { t: ${tH}, up: 40650 }; jrBarBack(JRT.bar, 13600)`);
    out.timeOut = { k0, k1: ev('JRT.k'), kept: T.SLOG.filter(e => e.ev === 'jrHideLongKept').length, step: T.RT()[T.step()].t };
    ev(`V.lastClose = 0; JRT.k = ${idx('to_nb', 'T2')}; JRT.bar.held = { t: ${tH}, up: 40650 }; jrBarBack(JRT.bar, 13600)`); out.timeOutNoClose = ev('JRT.k');
    ev(`JRT.k = ${idx('nb_syrup', 'T3')}; JRT.bar.held = { t: ${tH}, up: 40650 }; jrBarBack(JRT.bar, 13600)`); out.otherDropped = ev('JRT.k') === idx('nb_syrup', 'T3');
    // 3
    T.setStep(at('T3')); ev(`JRT.k = ${idx('nb_gch', 'T3')}; JRT.cancel = null; jrConfirm(${idx('nb_gch', 'T3')}, performance.now(), 4, 'bar')`);
    out.noRoll = { step: T.RT()[T.step()].t, k: ev('JRT.k'), cancelOpen: ev('!!(JRT.cancel && !JRT.cancel.done)') };
    out.want = { afterTO: idx('to_nb', 'T2') + 1 };
    ev('JRT.on = false;');
    // 4
    const sel = document.getElementById('s-duproute'); sel.value = 'charge'; sel.dispatchEvent(new Event('change')); T.setStep(0);
    T.dupTrackerAt(0x2468ace1, [3, 4, 5, 6, 7, 8, 9, 10, 11, 12], performance.now() - 2000); const pl = T.dupPlanAt(150, 1.5, 1);
    out.dup = { p4: pl.p4, four: T.SLOG.filter(e => e.ev === 'dupNb4').length };
    return out; });
  console.log(JSON.stringify(r));
  ok(r.timeOut.k1 === r.want.afterTO && r.timeOut.kept === 1 && /T3$/.test(r.timeOut.step), '2. Time Out\'s held hide with a 13.6 s gap counts (its screen closed with it): the next confirm is Goombario\'s T2 Charge, the route on ' + r.timeOut.step);
  ok(r.timeOutNoClose === r.want.afterTO, '2. without the screen close too: Time Out is the expected confirm');
  ok(r.otherDropped, '2. another confirm\'s hide with a 13.6 s gap is still dropped (a reset)');
  ok(/T4$/.test(r.noRoll.step) && r.noRoll.cancelOpen, '3. Hallway T3: Goombario\'s Charge confirm moves the route to ' + r.noRoll.step + ' at once (his box A still read later)');
  ok(r.dup.four > 0, '4. Normal Boots Duplighosts with 10 first-coin frames: aims at all 4 (' + JSON.stringify(r.dup) + ')');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
