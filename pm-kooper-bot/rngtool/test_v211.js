/* v211 (console 2026-12-01 16:17, Normal Boots Goombario Final Bowser: T4's Headbonk target A, read off the bar, moved the route to T5,
 * and that target screen's close 4 frames later was taken for T5's Do Nothing: the route skipped to T6):
 * 1. a second confirm within FB2_NBG_SAME_MS of the one that moved the route stays on T5; a later one (T5's own Do Nothing) moves on.
 * 2. Normal Boots Duplighosts aim at all 4 (dupNb4), Ultra Boots unchanged (the plan's goal flag).
 * 3. Press A is the Normal Boots Close Call default, and a saved "wait" moves to it once (tot-nbccA).
 * usage (from rngtool/, after python3 build_page.py): node test_v211.js [PAGE] */
'use strict';
const { chromium } = require('playwright');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify({ nbcc: 'wait' })); sessionStorage.setItem('seeded', '1'); } });
  await p.goto('file://' + PAGE);
  const r = await p.evaluate(() => {
    const T = window.__tot, ev = T.v111.ev, out = {};
    out.nbcc = { v: document.getElementById('s-nbcc').value, flag: localStorage.getItem('tot-nbccA') };
    for (const [id, v] of [['s-boots', 'normal'], ['s-fbnbroute', 'goomba']]) { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change')); }
    const step = t => T.RT().findIndex(s => s.nbg === t);
    T.setStep(step(4)); ev('FB2.on = false; FB2.hyps = null; FB2.pObs = null; FB2.t7 = null; FB2.nbgStepT = null; CHG.trig = { t: performance.now() - 8000 };');
    const t0 = ev('CHG.trig.t + (300 - 16) * fb2Rate()');
    ev(`fb2NbgHide(${t0} + FB2_NBG_HIDE * fb2Rate(), 2000)`); out.afterA = T.RT()[T.step()].nbg;
    ev(`fb2Confirm(${t0} + (FB2_NBG_HIDE + 4) * fb2Rate())`); out.afterClose = T.RT()[T.step()].nbg; out.same = T.SLOG.filter(e => e.ev === 'fb2ConfirmSame').length;
    ev(`fb2Confirm(${t0} + 3000)`); out.later = T.RT()[T.step()].nbg;
    return out; });
  console.log(JSON.stringify(r));
  ok(r.afterA === 5 && r.afterClose === 5 && r.same === 1, '1. T4 Headbonk A -> T5; the target close 4 frames later is ignored (on T' + r.afterClose + ')');
  ok(r.later === 6, '1. T5\'s own Do Nothing 3 s later moves on (T' + r.later + ')');
  ok(r.nbcc.v === 'cancel' && r.nbcc.flag === '1', '3. a saved "wait" became Press A once (' + JSON.stringify(r.nbcc) + ')');
  await p.reload();
  const r2 = await p.evaluate(() => document.getElementById('s-nbcc').value);
  await p.evaluate(() => { const e = document.getElementById('s-nbcc'); e.value = 'wait'; e.dispatchEvent(new Event('change')); }); await p.reload();
  const r3 = await p.evaluate(() => document.getElementById('s-nbcc').value);
  ok(r2 === 'cancel' && r3 === 'wait', '3. after that, the choice is the runner\'s own (wait kept across a reload: ' + r3 + ')');
  const g = await p.evaluate(() => { const T = window.__tot, sel = document.getElementById('s-duproute'); sel.value = 'charge'; sel.dispatchEvent(new Event('change')); const out = {};
    for (const boots of ['ultra', 'normal']) { const bs = document.getElementById('s-boots'); bs.value = boots; bs.dispatchEvent(new Event('change')); T.setStep(0); T.dupTrackerAt(0x2468ace1, [7], performance.now() - 2000); const pl = T.dupPlanAt(150, 1.5, 1); out[boots] = { t: pl.target, from: pl.from, p4: pl.p4, four: T.SLOG.filter(e => e.ev === 'dupNb4').length }; }
    return out; });
  console.log(JSON.stringify(g));
  ok(g.normal.four > 0 && g.ultra.four === 0, '2. Normal Boots Duplighosts aim at all 4 (dupNb4), Ultra Boots do not');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
